# Developer Setup

## Prerequisites

- Node 20+
- pnpm 9 (`npm i -g pnpm`)

## First-time setup

```bash
pnpm install
pnpm run proto:generate
pnpm run db:generate
pnpm run db:migrate
pnpm run db:seed
```

## Pre-commit hook

Nothing to do — `pnpm install` runs `husky`, which installs the hook from
`.husky/pre-commit`. It runs Biome over staged files plus a scoped typecheck,
and should finish in a couple of seconds.

## Run the app

```bash
pnpm run dev           # API + user app + admin app
pnpm run dev:api        # API only
pnpm run dev:user       # user app only
pnpm run dev:admin      # admin app only
```

## Before opening a PR

```bash
pnpm run typecheck
pnpm run lint
pnpm run test:unit
pnpm run build
```

(CI runs these automatically on every PR, scoped to changed packages and
their dependents via `turbo --filter=...[origin/main]`.)

## Reset your local DB

```bash
pnpm run clean
rm -f chirp.db chirp.db-shm chirp.db-wal
pnpm install
pnpm run proto:generate
pnpm run db:generate
pnpm run db:migrate
pnpm run db:seed
```

## Test accounts (after seeding)

- alice@test.com / password123 (user)
- admin@chirp.test / admin123 (admin)
- moderator@chirp.test / mod123 (moderator)

Both sign-in forms are pre-filled with the user and admin accounts.

Note that `pnpm run db:seed` clears every table before inserting, so it is safe
to re-run but will discard anything you created by hand.
