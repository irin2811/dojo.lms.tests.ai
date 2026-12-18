import path from 'node:path';

/** Saved admin session (cookies). Git-ignored; the session lives 7 days on the server. */
export const adminStorageState = path.resolve(
  import.meta.dirname,
  '../../../playwright/.auth/admin.json',
);

/** Name of the httpOnly session cookie set by POST /api/auth/sign-in and /sign-up. */
export const SESSION_COOKIE = 'dojo_session';
