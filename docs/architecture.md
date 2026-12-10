# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep React components presentation-focused. Reuse `src/api/client.ts` for relative `/api` URL construction and fetch behavior, and implement loading, success, empty, and accessible error states for every capability route. Keep routing in `App.tsx` and render data through focused activity, team, leaderboard, and workout components.
- Logic tier decision: Keep Express routes under `/api/` thin and delegate validation and business behavior to explicit functions in `octofitService.ts`. Validate request payloads and IDs before querying or creating Mongoose documents, and return deliberate `4xx` status codes for client errors rather than cast or server errors.
- Data tier decision: Define required fields and references in Mongoose schemas. Preserve the shared database configuration and seed stable demo records with upserts; do not clear existing application data or leave demo-user team memberships inconsistent.
- Activity tracking approach: Define required `user`, `team`, `type`, `minutes`, `points`, and `occurredAt` fields in the Mongoose model. Validate that `userId` and `teamId` are well-formed ObjectIds and exist before creating an activity; compute positive `points` and set `occurredAt` for each creation.
- Team management approach: Require a team `name` and `mascot`, default `members` to an empty array, and maintain member ObjectIds. Reject team creation without a name with `400`; expose `name`, `mascot`, and `members` in list and create responses.
- Leaderboard approach: Aggregate activity points by team, sort descending by `totalPoints`, and assign 1-based ranks. Return only `teamName`, `totalPoints`, and `rank` for the API contract.
- Workout suggestions approach: Find the seeded or existing user by email and choose workouts based on that user's fitness goal or recent activity pattern. Return the first matching suggestion with a user-relevant `reason`, and return a deliberate `4xx` for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Baseline: 4 of 5 tests fail. The User, Team, Activity, and Workout schemas do not yet provide the required validation or defaults. The idempotent seed test passes.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Baseline: 4 of 4 tests fail. Activity and team creation use `501` placeholders, leaderboard data is unimplemented, and workout suggestions do not match a user's goal or activity pattern.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Baseline: 15 of 15 tests fail. Capability components are placeholders and do not fetch or render API data or implement loading, empty, and accessible error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Use after API implementation to verify that route and service TypeScript compiles.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Use after presentation implementation to verify React/TypeScript and Vite production compilation.
