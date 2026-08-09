/**
 * Credentials for the seeded demo admin account.
 *
 * This is a public portfolio demo running against a disposable seeded database,
 * so the sign-in form is pre-filled to let visitors get straight into the
 * dashboard. These values must match `apps/api/src/db/seed.ts`.
 *
 * If this ever becomes a real deployment, delete this file and the
 * `useState(DEMO_ADMIN.email)` initialisers in the login route.
 */
export const DEMO_ADMIN = {
	email: "admin@chirp.test",
	password: "admin123",
} as const;

/**
 * The dashboard also admits moderators, who see a reduced set of actions.
 * Offered alongside the admin account so the role difference can be shown.
 */
export const DEMO_MODERATOR = {
	email: "moderator@chirp.test",
	password: "mod123",
} as const;
