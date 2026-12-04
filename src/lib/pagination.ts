// Shared bounds for list endpoints' `?limit=` param. Without a cap any
// authenticated user could request e.g. limit=1000000 against a 600k-row
// table and pull it in one response.
export const MAX_PAGE_LIMIT = 500;

export function clampLimit(raw: string | null, fallback: number): number {
  const n = Math.floor(Number(raw));
  if (!raw || !Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, MAX_PAGE_LIMIT);
}
