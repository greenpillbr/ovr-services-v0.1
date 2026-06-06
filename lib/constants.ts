/**
 * Single source of truth for the primary admin e-mail.
 * Referenced by both lib/auth.ts (role assignment on signup) and
 * app/actions/admin.ts (protection against demotion/banning/deletion).
 */
export const ADMIN_EMAIL = "caue.mtomaz@gmail.com"
