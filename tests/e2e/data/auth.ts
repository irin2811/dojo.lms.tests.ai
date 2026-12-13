import path from 'node:path';

/** Saved admin session (cookies). Git-ignored; the session lives 7 days on the server. */
export const adminStorageState = path.resolve(
  import.meta.dirname,
  '../../../playwright/.auth/admin.json',
);
