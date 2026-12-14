// Local compatibility shim — Firebase is intentionally not used.
// Authentication uses local Prisma SQLite + HTTP-only HMAC sessions (see src/lib/auth.ts).

export const isFirebaseConfigured = false;
export const auth = null;
export default null;
