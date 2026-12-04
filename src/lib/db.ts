import 'server-only'
import { Pool, types } from 'pg'

// Return DATE columns as their literal 'YYYY-MM-DD' text. node-pg's default
// turns them into a JS Date at *local* midnight, which serializes to the
// previous day in UTC on any machine east of UTC (e.g. 2026-11-16 ->
// "2026-11-15T18:30:00.000Z" in IST) — and an edit form would save that
// shifted day back. 1082 = DATE oid.
types.setTypeParser(1082, (value: string) => value)

declare global {
  var pgPool: Pool | undefined
}

// DB_SSL=false disables TLS entirely — used when connecting through an SSH
// tunnel (the tunnel already encrypts traffic and the server has no SSL).
const sslConfig =
  process.env.DB_SSL === 'false'
    ? false
    : { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' }

// Prefer a single connection string (e.g. Supabase pooler) when provided,
// otherwise fall back to discrete DB_* env vars.
export const pool =
  global.pgPool ||
  (process.env.DATABASE_URL
    ? new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: sslConfig,
      })
    : new Pool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 5432,
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: sslConfig,
      }))

if (process.env.NODE_ENV !== 'production') {
  global.pgPool = pool
}

let schemaEnsured = false
export async function ensureSessionSchema() {
  if (schemaEnsured) return
  // Run once per process, whatever the outcome — this is called from the
  // heartbeat, so retrying on failure would log a warning every 45s per user.
  schemaEnsured = true
  try {
    // Check first with a read-only query: ALTER TABLE ... IF NOT EXISTS still
    // requires table ownership, which a least-privilege CMS role lacks even
    // when the column (migration 0006) is already there.
    const { rowCount } = await pool.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'cms_login_history' AND column_name = 'last_seen_at'`
    )
    if (rowCount) return
    await pool.query(
      'ALTER TABLE cms_login_history ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT now()'
    )
  } catch (err) {
    console.warn(
      '[DB] cms_login_history.last_seen_at is missing and could not be added — apply db/migrations/0006_cms_session_last_seen.sql as the table owner.',
      err
    )
  }
}

