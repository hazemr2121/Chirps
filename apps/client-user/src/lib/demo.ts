/**
 * Credentials for the seeded demo account.
 *
 * This is a public portfolio demo running against a disposable seeded database,
 * so the sign-in form is pre-filled to let visitors get straight into the app.
 * These values must match `apps/api/src/db/seed.ts`.
 *
 * If this ever becomes a real deployment, delete this file and the
 * `useState(DEMO_USER.email)` initialisers in the auth routes.
 */
export const DEMO_USER = {
	email: "alice@test.com",
	password: "password123",
} as const;
