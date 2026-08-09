# Chirp

A full-stack social platform built as a Turborepo monorepo: two TanStack Start
React 19 front-ends talking to a gRPC API over Protocol Buffers, with Drizzle +
SQLite for persistence and StyleX for styling.

Both apps ship a light and a dark theme that follow the OS colour scheme with no
JavaScript and no theme provider - the design tokens carry both values and
switch via `prefers-color-scheme`.

## Screenshots

### User app

| Light | Dark |
| --- | --- |
| ![Home feed, light](docs/screenshots/user-feed-light.jpg) | ![Home feed, dark](docs/screenshots/user-feed-dark.jpg) |
| ![Post detail, light](docs/screenshots/user-post-light.jpg) | ![Post detail, dark](docs/screenshots/user-post-dark.jpg) |
| ![Profile, light](docs/screenshots/user-profile-light.jpg) | ![Profile, dark](docs/screenshots/user-profile-dark.jpg) |
| ![Sign in, light](docs/screenshots/user-login-light.jpg) | ![Sign in, dark](docs/screenshots/user-login-dark.jpg) |

### Admin app

| Light | Dark |
| --- | --- |
| ![Dashboard, light](docs/screenshots/admin-dashboard-light.jpg) | ![Dashboard, dark](docs/screenshots/admin-dashboard-dark.jpg) |
| ![User management, light](docs/screenshots/admin-users-light.jpg) | ![User management, dark](docs/screenshots/admin-users-dark.jpg) |

## Demo accounts

The sign-in forms are pre-filled with these so you can get straight in. The
database is disposable and reset by `pnpm run db:seed`.

| Role | Email | Password |
| --- | --- | --- |
| User | `alice@test.com` | `password123` |
| Admin | `admin@chirp.test` | `admin123` |
| Moderator | `moderator@chirp.test` | `mod123` |

`bob@test.com`, `charlie@test.com` and `diana@test.com` also exist with
`password123`.

> The pre-fill lives in `apps/client-*/src/lib/demo.ts`. Delete those files and
> the `useState` initialisers in the auth routes to turn it off.

## Architecture

- **User app** (`apps/client-user`, port 3000) - feed, posts, comments, likes,
  follows, bookmarks, notifications, mentions, search
- **Admin app** (`apps/client-admin`, port 3002) - dashboard, user management,
  content moderation, reports queue, audit log
- **API** (`apps/api`, port 3001 health / 50051 gRPC) - 11 gRPC services over
  Protocol Buffers, Drizzle ORM, SQLite

Both front-ends reach the API through TanStack server functions, so the gRPC
client and session token never touch the browser.

## Quick start

```bash
pnpm install
pnpm run proto:generate   # generated code is gitignored - this step is required
pnpm run db:migrate       # runs db:generate first
pnpm run db:seed          # destructive: resets to a known demo data set
pnpm run dev              # API + both apps
```

| Service | URL |
| --- | --- |
| User app | http://localhost:3000 |
| Admin app | http://localhost:3002 |
| API health check | http://localhost:3001/health |

## Features

### User Application

#### Core Features
- **Authentication** - Email/password registration, login, session management
- **Posts (Chirps)** - Create, edit (within 5 min), delete text posts (max 280 chars)
- **Comments** - Add/delete comments, nested threads (1 level deep)
- **Likes** - Like/unlike posts and comments
- **User Profiles** - View profiles, edit own profile (name, bio, avatar)
- **Follow System** - Follow/unfollow users, follower/following counts

#### Feed & Discovery
- **Home Feed** - Posts from followed users
- **Explore Feed** - All recent posts
- **Search** - Find posts by content, users by name/username

#### Engagement Features
- **Bookmarks** - Save posts for later, dedicated bookmarks page
- **Notifications** - Alerts for likes, comments, follows, and mentions
- **Mentions** - @username linking in posts and comments

### Admin Application

Every screen reads and writes through the gRPC API - there is no mock data.

- **Dashboard** - Platform statistics and overview
- **User Management** - View, search, suspend/unsuspend users
- **Post Management** - Moderate and delete posts
- **Comment Management** - Moderate and delete comments
- **Reports** - Handle user reports on content
- **Audit Logs** - Track all administrative actions

## Project Structure

```
chirp/
├── apps/
│   ├── api/                    # gRPC API server
│   │   ├── src/
│   │   │   ├── grpc/           # gRPC handlers and server
│   │   │   ├── services/       # Business logic services
│   │   │   └── db/             # Database connection and seed
│   │   └── package.json
│   │
│   ├── client-user/            # User-facing TanStack Start app
│   │   ├── src/
│   │   │   ├── components/     # React components
│   │   │   ├── routes/         # File-based routing
│   │   │   ├── server/         # Server functions
│   │   │   └── tokens.stylex.ts # Theme-aware design tokens
│   │   ├── tests/
│   │   │   ├── unit/           # Vitest unit tests
│   │   │   └── e2e/            # Playwright E2E tests
│   │   └── package.json
│   │
│   └── client-admin/           # Admin TanStack Start app
│       ├── src/
│       │   ├── components/     # Admin UI components
│       │   ├── routes/         # Admin routes
│       │   └── server/         # Admin server functions
│       ├── tests/
│       │   ├── unit/           # Vitest unit tests
│       │   └── e2e/            # Playwright E2E tests
│       └── package.json
│
├── packages/
│   ├── db-schema/              # Drizzle ORM schema definitions
│   ├── proto/                  # Protocol buffer definitions
│   ├── grpc-client/            # gRPC client library
│   ├── ui/                     # Shared StyleX components (not yet adopted by the apps)
│   └── shared-types/           # Shared TypeScript types
│
├── db/
│   └── migrations/             # Database migrations
│
├── docs/
│   └── screenshots/            # README imagery
│
├── tooling/
│   └── typescript/             # Shared TypeScript config
│
└── package.json                # Root monorepo config
```

## Available Scripts

### Root Level (Turborepo)

```bash
pnpm run dev              # Start all services
pnpm run dev:user         # Start only user app
pnpm run dev:admin        # Start only admin app
pnpm run dev:api          # Start only API server

pnpm run build            # Build all packages
pnpm run typecheck        # Type check all packages
pnpm run lint             # Lint all packages
pnpm run lint:fix         # Fix linting issues

pnpm run test             # Run all tests
pnpm run test:unit        # Run unit tests
pnpm run test:e2e         # Run E2E tests

pnpm run db:generate      # Generate database migrations
pnpm run db:migrate       # Run database migrations
pnpm run db:seed          # Seed database with test data

pnpm run proto:generate   # Generate TypeScript from proto files
pnpm run clean            # Clean all build artifacts
```

### Per-App Scripts

Each app (`apps/client-user`, `apps/client-admin`, `apps/api`) has:

```bash
pnpm run dev              # Start development server
pnpm run build            # Build for production
pnpm run typecheck        # Type check
pnpm run test             # Run tests
pnpm run test:unit        # Run unit tests only
pnpm run test:e2e         # Run E2E tests only (client apps)
```

## Tech Stack

| Category | Technology |
|----------|------------|
| **Monorepo** | Turborepo + pnpm workspaces |
| **Framework** | TanStack Start (React 19) |
| **Language** | TypeScript (strict mode) |
| **Styling** | StyleX |
| **API** | gRPC with Protocol Buffers |
| **Database** | SQLite with Drizzle ORM |
| **Linting** | Biome |
| **Testing** | Vitest (unit) + Playwright (E2E) |
| **Package Manager** | pnpm |

## Database Schema

### Core Tables
- `users` - User accounts and profiles
- `posts` - User posts/chirps
- `comments` - Post comments
- `likes` - Post and comment likes
- `follows` - User follow relationships

### Feature Tables
- `bookmarks` - Saved posts
- `notifications` - User notifications
- `reports` - Content reports
- `audit_logs` - Admin action logs

## Conventions

A few rules that are load-bearing rather than stylistic. Breaking them
reintroduces bugs the codebase has already been through once.

### Never enrich a list of posts in a loop

Fetching a page of posts and then looping to fetch each post's like count,
comment count and "did I like this" flag is an N+1: query count grows with page
size and takes the database down under load.

`apps/api/src/services/post-enrichment.util.ts` is the sanctioned way to do this:

- `getPostCountsBatch(postIds, userId?)` — counts for any number of posts in a
  constant 2–3 queries (`GROUP BY` + a single `IN (...)`).
- `getPostsByIds(postIds)` — hydrates post rows in one `IN (...)` query.

`getPosts`, `getUserPosts` and `getBookmarkedPosts` all go through these. Any new
feature that renders a list of posts (recommendations, search results, a new
tab) should too. `getPostCounts` exists for the genuine single-post case only —
do not call it inside `.map()`.

### Errors go through the shared taxonomy

Handlers throw the typed errors in `apps/api/src/errors/app-error.ts` rather than
raw strings or ad-hoc status codes. The interceptor maps them to gRPC status
codes and attaches the request's trace ID, so a failure is greppable end to end.
Adding a new failure mode means adding a case to the taxonomy, not a bespoke
`throw`.

### Style with semantic tokens, not palette entries

Both apps render in light or dark depending on the OS preference. The palette
(`colors.white`, `colors.gray900`, `colors.red50`, …) is a fixed set of
constants — anything built directly on it looks correct in exactly one theme.

Use `semanticColors` instead: `surfaceCard`, `textPrimary`, `borderSubtle`,
`bgHover`, and the `tint*` / `accent*` pairs for badges, chips and destructive
hover states. Each carries a light and a dark value and switches with no JS.

## Development

### Adding a New Feature

1. **Database**: Add schema in `packages/db-schema/src/schema.ts`
2. **Proto**: Define gRPC service in `packages/proto/protos/`
3. **API**: Implement service in `apps/api/src/services/`
4. **Handler**: Add gRPC handler in `apps/api/src/grpc/handlers/`
5. **Client**: Update `packages/grpc-client/src/client.ts`
6. **Server Functions**: Add in `apps/client-*/src/server/functions/`
7. **Components**: Create UI in `apps/client-*/src/components/`
8. **Routes**: Add pages in `apps/client-*/src/routes/`
9. **Tests**: Add unit tests and E2E tests

### Running Tests

```bash
# Run all tests
pnpm run test

# Run specific app tests
cd apps/client-user && pnpm run test:e2e

# Run with UI mode
cd apps/client-user && pnpm exec playwright test --ui
```

### Reset Environment

```bash
# Clean everything and start fresh
pnpm run clean
rm -f chirp.db chirp.db-shm chirp.db-wal
pnpm install
pnpm run proto:generate
pnpm run db:generate
pnpm run db:migrate
pnpm run db:seed
```

## API Services

The API uses gRPC with the following services:

- `AuthService` - Authentication (login, register, validate session)
- `UsersService` - User management and profiles
- `PostsService` - Post CRUD operations
- `CommentsService` - Comment operations
- `LikesService` - Like/unlike functionality
- `FollowsService` - Follow/unfollow users
- `BookmarksService` - Bookmark management
- `NotificationsService` - Notification handling
- `SearchService` - Search posts and users
- `AdminService` - Admin-only operations

Proto definitions are in `packages/proto/protos/`.

## Contributing

See [DEV_SETUP.md](./DEV_SETUP.md) for first-time setup.

Every PR is validated by `.github/workflows/ci.yml`, which runs typecheck, lint,
unit tests and build — scoped via `turbo --filter=...[origin/main]` so only
changed packages and their dependents rebuild. Steps are ordered cheapest-first
and fail fast.

A pre-commit hook (`.husky/pre-commit`) runs Biome over staged files plus a
scoped typecheck. It is deliberately kept to a few seconds; anything slower
belongs in CI.
