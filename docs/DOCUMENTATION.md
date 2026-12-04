# US Degree DB — Repository Documentation

This document describes the architecture, database schema, and — in detail — the admin/superadmin role system, active-session tracking, and force-logout mechanism.

## 1. Stack

- **Framework**: Next.js 15.5 (App Router, `src/app`), React 19, TypeScript 5. Dev server runs with `next dev --turbopack`.
- **Database**: PostgreSQL (Supabase in practice), accessed with raw SQL via `pg` (`node-postgres`) — **no ORM**. Schema changes for CMS-specific tables live as hand-written, manually-applied migration files in `db/migrations/`. The rest of the database (institutional/program statistics) is a large pre-existing dataset with no central schema file — each table's shape is defined per-route in `src/app/api/<table>/config.ts`.
- **Auth**: fully custom JWT-in-cookie auth (`jose` for Edge-safe signing/verification, `bcrypt` for password hashing). `next-auth` is listed as a dependency but is unused.
- **UI**: Bootstrap 5 / `react-bootstrap`, `@iconify/react`, ApexCharts, `@tanstack/react-table`, `gridjs`/`react-data-table-component`, `sweetalert2`, `react-toastify`, `reactflow` (schema ERD), `react-hook-form` + `yup`.
- **Firebase**: used only as an auxiliary path for superadmin password recovery (see §3.4), not as the primary auth system.

### Key directories

| Path | Contents |
|---|---|
| `db/migrations/` | 6 manually-applied `.sql` files — the schema history for CMS auth/audit tables |
| `src/app/(admin)/` | Authenticated admin/CMS pages, one folder per data table (`schools`, `programs`, `cms-users`, `administration/roles`, `administration/permissions`, `login-history`, `cms-audit-logs`, `dashboard`, `usd-apply-clicks`, ...) |
| `src/app/api/` | ~65 route folders, mostly one per DB table: `route.ts` (list/create), `[key]/route.ts` (update/delete), `config.ts` (`CrudTableConfig`) |
| `src/lib/` | `auth.ts`, `jwt.ts`, `db.ts`, `crud.ts`, `audit.ts`, `cms-tables.ts`, `firebase.ts`, `firebase-sync.ts`, `rate-limit.ts`, `table-name.ts` |
| `src/middleware.ts` | Edge middleware — route-level auth/RBAC gate |
| `src/components/SessionGuard.tsx` | Client-side heartbeat + forced-logout interceptor |
| `src/hooks/useCurrentUser.ts` | Client hook wrapping `GET /api/auth/me` |
| `src/config/tableSearchConfig.ts` | `TABLE_SEARCH` — static index powering the in-app quick search |
| `src/app/(admin)/dashboard/components/schema/` | Interactive schema ERD (reactflow-based) |
| `scripts/create-superadmin.js` | One-off bootstrap script for the first superadmin account |

## 2. Database schema

### 2.1 CMS auth & security tables

These are the tables that back the admin panel itself (accounts, permissions, sessions, audit). Defined in `db/migrations/`.

| Table | Purpose | Key columns |
|---|---|---|
| `cms_users` | CMS admin accounts | `id`, `email` (unique), `password_hash`, `role` (text — see §3.1), `is_active`, `created_at`, `updated_at`, `session_version` (int, default 1), `firebase_uid` |
| `cms_editor_table_permissions` | Per-editor grant of write access to one DB table | `id`, `editor_user_id → cms_users`, `table_name`, `granted_by → cms_users`, `granted_at`; unique on `(editor_user_id, table_name)` |
| `cms_login_history` | One row per login session — doubles as both the historical login log and the "active sessions" source of truth | `id`, `user_id → cms_users`, `email`, `role`, `login_at`, `logout_at`, `session_duration_seconds`, `device`, `ip_address`, `session_version`, `last_seen_at` |
| `cms_audit_logs` | Audit trail of mutating admin actions (including force-logout) | `id`, `user_id → cms_users`, `email`, `table_name`, `action`, `record_id`, `changed_permissions` (jsonb), `created_at` |
| `roles` | Custom role names beyond the three built-ins | `id`, `role_name` |

**Note on the `cms_user_role` enum**: migration `0001` originally created a Postgres enum `cms_user_role` ('superadmin', 'editor', 'viewer'). Migration `0005` converted `cms_users.role` to plain `TEXT` and dropped the enum, so arbitrary custom role strings (from `roles`) can be stored — role validity is now enforced in the application layer, not the database.

**Note on force-logout column history**: migration `0003` originally added `cms_users.force_logout_after TIMESTAMPTZ`. Migration `0004` **replaced** that approach with `cms_users.session_version INTEGER NOT NULL DEFAULT 1` (dropping `force_logout_after`) and added `cms_login_history.session_version` to record which version each login was issued under. See §4 for how this is used.

### 2.2 Domain / business data tables

Enumerated in `src/lib/cms-tables.ts` (`KNOWN_CRUD_TABLES`) — the manifest of every table an editor can be granted write access to.

Generic, config-driven (`crud.ts`-backed):

| Table | Contents |
|---|---|
| `admin` | Admin/CMS-adjacent config records |
| `admission_disclosure_categories` | Admissions disclosure category metadata |
| `athletic_content_blocks`, `athletic_division_benchmarks`, `athletic_sports`, `athletic_summary` | Athletics program content and stats |
| `audit_logs` | Legacy/general audit log table (distinct from `cms_audit_logs`) |
| `authentication` | Auth-related reference/config data |
| `cip_mapping` | CIP (Classification of Instructional Programs) code mapping |
| `costs_fetched` | Externally fetched cost data |
| `earnings_against_courses_merged` | Merged earnings-vs-course dataset |
| `faculty_import` | Imported faculty data |
| `generated_missing_earnings` | Generated/imputed earnings data |
| `program_debt` | Student debt by program |
| `program_descriptions` | Program description text/content |
| `pseo_entities`, `pseo_institute_level`, `pseo_state_level` | Post-Secondary Employment Outcomes datasets |
| `school_descriptions` | School description content |
| `staging_admissions_categories` | Staging table for admissions categories |
| `states` | US states reference table |
| `temp_sat` | Temporary/staging SAT data |
| `usd_apply_clicks` | Click-tracking for "Apply" actions on the public site. Columns: `id` (pk), `user_id`, `university_id`, `university_name`, `cip_code`, `degree`, `credential_level`, `credential_title`, `school_url`, `clicked_at`; joins to `usdusers` for `display_name AS user_name`. Most recently added table (also wired into permissions, quick search, and the schema diagram). |
| `usdreport_colleges`, `usdreports` | USD report generation and college linkage |
| `usduser_deactivations` | End-user (public site) deactivation records |
| `usdusers` | End users of the public site (distinct from `cms_users`) |
| `usdusers_preferred_programs`, `usdusers_preferred_states` | End-user preferences |
| `user_compare_history`, `user_saved_colleges`, `user_saved_programs` | End-user activity / saved items |

Legacy hand-rolled routes (real tables, not using the generic CRUD factory) — core IPEDS/College Scorecard-style institutional statistics, largely keyed by `unitid`:

`academics`, `admissions`, `aid`, `completion`, `costs`, `debt_income_ratio`, `earnings`, `earnings_against_courses`, `net_price_private_income`, `net_price_public_income`, `programs`, `repayment`, `roi`, `schools`, `students`, `users`.

## 3. Admin & superadmin role system

### 3.1 Roles

- Built-in roles, special-cased throughout the code: **`superadmin`**, **`editor`**, **`viewer`**.
- Any other string is a **custom role**, created via Administration → Roles (`src/app/(admin)/administration/roles/`) and stored in the `roles` table. Custom roles are treated identically to `editor` for permission purposes.
- The type is deliberately loose — `export type CmsRole = string` (`src/lib/jwt.ts`, `src/hooks/useCurrentUser.ts`) — since roles are no longer a fixed enum.
- On account creation (`src/app/api/cms-users/route.ts`), the role is validated against the 3 built-ins ∪ the normalized `role_name` values currently in `roles`.

### 3.2 Permission model

`cms_editor_table_permissions` maps an editor to the tables they may write to. Enforcement is centralized in `assertTableWritable()` (`src/lib/auth.ts`):

- `superadmin` → always writable, no exceptions.
- `viewer` → never writable (read-only role).
- table `'roles'` → never writable through this generic check; role management is gated separately and requires `superadmin`.
- any other role (`editor` or a custom role) → requires a matching `(editor_user_id, table_name)` row in `cms_editor_table_permissions`.

List/read access to CRUD tables is open to any authenticated role; only writes are permission-checked.

### 3.3 Managing admins — `CmsUserFormModal`

`src/app/(admin)/cms-users/components/CmsUserFormModal.tsx` is the create/edit form for `cms_users` accounts and the central place superadmins configure other admins:

- Role options come from `GET /api/roles/all` (built-ins + custom roles merged).
- The full grantable-table manifest comes from `GET /api/cms-users/available-tables` (superadmin-only; backed by `KNOWN_CRUD_TABLES`, excluding `audit_logs` and `roles`).
- For permissionable roles (not `superadmin`/`viewer`), the modal renders a checkbox grid of tables under "Content Management." It also has "User Management" and "Security" sections in the UI — these are currently **display-only stubs, not persisted or enforced anywhere** (explicitly commented in the source).
- Saving permissions calls `PUT /api/cms-users/permissions` (superadmin-only), which runs a transaction that deletes and re-inserts the editor's rows in `cms_editor_table_permissions` (`src/app/api/cms-users/permissions/route.ts`).
- **Editors** (`role === 'editor'`) have restricted management rights: they may only create `viewer` accounts, and may only toggle active-status for `viewer` accounts.

### 3.4 Route-level RBAC — `middleware.ts`

`src/middleware.ts` runs on the Edge and gates every route purely from the verified JWT (no DB round-trip at this layer):

- Verifies the `cms_session` cookie. Unauthenticated → `401` for API routes, redirect to `/login` for pages.
- `superadmin`-only: `/api/cms-users/permissions`, `/api/cms-users/available-tables`.
- `editor`-or-above: `/cms-users`, `/api/cms-users*`, `/login-history`, `/api/cms-login-history`.
- Similarly gated: `/cms-audit-logs`, `/api/cms-audit-logs*`.
- Three pages (`/cms-users`, `/login-history`, `/cms-audit-logs`) are **soft-gated** — a denied user still gets the page shell with an access-denied alert rather than a hard redirect; their corresponding API routes remain hard-gated.
- On success, middleware injects identity into downstream request headers — `x-cms-user-id`, `x-cms-email`, `x-cms-role`, `x-cms-session-version` — which route handlers read to build an `AuthContext` without re-verifying the JWT themselves.

### 3.5 Firebase for superadmin password recovery

When a `superadmin` account is created, it is mirrored into Firebase Auth via REST calls (`src/lib/firebase-sync.ts`, no Firebase Admin SDK), storing the returned `firebase_uid` on `cms_users`. This exists solely so superadmins can use Firebase's hosted "forgot password" email flow. On login, if the local bcrypt check fails for a superadmin, the app retries against Firebase's `signInWithPassword` endpoint; on success it re-hashes the password back into Postgres and bumps `session_version` (see §4).

## 4. Active sessions & how they work

Sessions are **stateless JWTs**, not server-side session objects — but session *state* (for the active-users UI and force-logout) is tracked in Postgres via `cms_login_history` and `cms_users.session_version`.

### 4.1 Login (`POST /api/auth/login`)

1. Rate-limited: 10 requests / 15 min / IP (`src/lib/rate-limit.ts`, in-memory).
2. Password checked with bcrypt against `cms_users.password_hash`.
3. **Firebase fallback**: if bcrypt fails and the account is `superadmin`, retries via Firebase Auth (handles a password reset done through Firebase's email flow), and on success syncs the new hash back to Postgres and increments `session_version`.
4. Closes any previously-open session for that user: `UPDATE cms_login_history SET logout_at = NOW() ... WHERE user_id = $1 AND logout_at IS NULL` — this gives effectively one tracked active session per user (though a still-valid old JWT could keep working until it expires or `session_version` changes).
5. Inserts a new `cms_login_history` row and issues the `cms_session` cookie — httpOnly, `secure` in production, `sameSite: 'lax'`, signed HS256 via `jose` using `JWT_SECRET`.
6. JWT payload: `{ userId, email, role, sessionVersion, iat }`. Expiry: 8h normally, 30 days with "remember me".

### 4.2 Heartbeat

`src/components/SessionGuard.tsx` (mounted globally) posts `POST /api/auth/heartbeat` immediately and then every 45 seconds. The handler updates `last_seen_at = NOW()` on the user's most recent open, version-matching `cms_login_history` row.

### 4.3 Active sessions UI

`GET /api/auth/active-users` (superadmin-only):

1. Self-heals stale rows first: any open session (`logout_at IS NULL`) whose `last_seen_at`/`login_at` is older than 1 day gets closed out.
2. Selects `DISTINCT ON (user_id)` the most recent open session per user where `last_seen_at` is within the last 5 minutes **and** `cms_login_history.session_version` still matches the live `cms_users.session_version`.

That version match is what makes a force-logged-out user disappear from "Active Users" immediately, even before their next request. This backs the Active Users panel in the Topbar/dashboard.

### 4.4 Logout

`POST /api/auth/logout` closes the user's most recent open `cms_login_history` row (`logout_at = NOW()`, `session_duration_seconds` computed) and clears the cookie.

### 4.5 `GET /api/auth/me`

Returns `{ userId, email, role, permittedTables }` — `permittedTables` is `null` for `superadmin`/`viewer`, otherwise the list of tables from `cms_editor_table_permissions`. Backs the `useCurrentUser()` hook used throughout the admin UI.

## 5. Force logout

Force logout is implemented by **incrementing a version counter**, not by deleting sessions or setting a boolean — this is why it works instantly without needing to track/kill individual JWTs server-side.

### 5.1 How it works end-to-end

1. **Trigger**: a superadmin clicks "Force Logout" on a user in `CmsUserFormModal.tsx` (button only shown when editing a non-superadmin, non-self account).
2. **API**: `POST /api/cms-users/[id]/force-logout`
   - Superadmin-only (`403` otherwise).
   - Refuses to force-logout yourself (`400`) or another superadmin (`403`).
   - Runs `UPDATE cms_users SET session_version = session_version + 1 ... WHERE id = $1`.
   - Writes a `cms_audit_logs` row with `action: 'force_logout'`.
3. **Invalidation**: every outstanding JWT for that user embeds the *old* `sessionVersion`, which no longer matches the DB value. The JWT itself stays cryptographically valid (middleware's stateless check still passes it), but...
4. **Enforcement point**: `getAuthContext()` (`src/lib/auth.ts`) — called by every API route handler — re-reads `cms_users.session_version` from the DB and compares it against the `x-cms-session-version` header middleware injected from the JWT. A mismatch (or `is_active === false`) makes `getAuthContext()` return `null`, and the route responds with `sessionExpiredResponse()` → `401 { success: false, message: 'Session expired' }`. This is the first DB-backed checkpoint any request passes through — middleware itself never touches the database.
5. **Client detection**: `SessionGuard.tsx` installs a global `window.fetch` interceptor. Any response with `status === 401` and `message === 'Session expired'` (ignored for `/api/auth/login|logout|heartbeat`) triggers: call `/api/auth/logout` to clear the cookie, show a toast ("Your session has been terminated by a Superadmin."), and redirect to `/login`.
6. Combined with the 45s heartbeat, a forced-out user is caught either on their very next real API call, or within ~45 seconds via the heartbeat cycle itself.

### 5.2 Important caveat surfaced in the UI

Force-logout only invalidates the *session* — the account and password are untouched, so the user can simply log back in and get a fresh, valid session immediately. After a successful force-logout, the modal shows a warning reminding the superadmin to also disable the account and/or change the password if a harder lockout is intended.

## 6. Other notable architecture

- **CRUD route factory**: nearly every table's `route.ts` / `[key]/route.ts` is a thin wrapper around `src/lib/crud.ts`'s `makeList/makeCreate/makeUpdate/makeRemove`, driven by a `CrudTableConfig` (`table, pk, columns, searchColumns, joins?, selectExtra?, autoUpdatedAt?, listColumns?`) in each table's `config.ts`. Composite primary keys are encoded in the `[key]` URL segment joined by `~`.
- **Audit logging**: every mutation calls `logAudit()` (`src/lib/audit.ts`), which inserts into `cms_audit_logs` and swallows its own errors so a logging failure never breaks the underlying request.
- **DB connection**: `src/lib/db.ts` uses a global-scoped singleton `pg.Pool` to survive Next.js dev hot-reload, with SSL controlled by `DB_SSL_REJECT_UNAUTHORIZED`. It also exposes `ensureSessionSchema()`, a lazy idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS last_seen_at`, called defensively from login/heartbeat/active-users routes in case migration `0006` hasn't been applied yet in a given environment.
- **Schema ERD**: `src/app/(admin)/dashboard/components/schema/` — an interactive diagram built on `reactflow` (`SchemaERD.tsx`, `TableNode.tsx`, `TableInspector.tsx`, `SidebarControls.tsx`, `domainData.ts` groups tables into domains, `layoutUtils.ts` auto-layout).
- **Quick search**: `src/config/tableSearchConfig.ts` exports `TABLE_SEARCH`, a static list of `{ name, keywords[], route }` grouped by domain, powering the in-app search box.
- **Permissions matrix UI**: `src/app/(admin)/administration/permissions/` — a read-only view of the full permissions matrix, separate from per-user editing in `CmsUserFormModal`.
- **Environment variables** (no `.env.example` in repo; found in `.env.local`): `DATABASE_URL` (or discrete `DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD`), `DB_SSL_REJECT_UNAUTHORIZED`, `JWT_SECRET`, `NEXT_PUBLIC_FIREBASE_API_KEY/AUTH_DOMAIN/PROJECT_ID/STORAGE_BUCKET/MESSAGING_SENDER_ID/APP_ID`.
- **Bootstrap**: `scripts/create-superadmin.js` creates the first `superadmin` account directly against the database, for initial setup before any admin UI is usable.
