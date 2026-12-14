// Local compatibility shim — external cloud DB SDKs are intentionally not used.
// All persistent application data uses Prisma ORM + SQLite (see src/lib/db.ts).

export const isSupabaseConfigured = false;
export function disableSupabaseConfig() {}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabase: any = null;
