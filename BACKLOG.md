# Backlog

<!-- IDEA: A real-time, AI-driven adaptive dashboard that reconfigures itself to each driver's habits and driving context, running locally on an affordable edge unit. -->

Tasks are worked top-down by the build agent, one per turn where possible.
Update the sections every turn: move finished items to Done, hold the item
you're actively working on in In Progress, add follow-ups to Todo.

## Done

- [x] Initial scaffold seeded by the arena (AGENTS.md, BACKLOG.md, .gitignore, .env.example, .github/workflows/ci.yml)
- [x] Replace the `<!-- IDEA: ... -->` placeholder at the top with a one-line summary of the actual idea
- [x] Implement the core feature from README.md — the smallest real version that works
  - [x] Set up Node/Express backend with SQLite
  - [x] Create React + Vite frontend
  - [x] Implement Layout Engine (rules.js)
  - [x] Implement Driver-State Service (mock ONNX inference)
  - [x] Build Dashboard UI with adaptive widgets
  - [x] Add health endpoint
  - [x] Create run.sh script
- [x] Add compliance & data handling (consent, retention, disclaimers) — Blake's domain
  - [x] Add consent management endpoints (GET/POST /api/compliance/consent/:driverId)
  - [x] Add retention policy endpoint (GET /api/compliance/retention)
  - [x] Add disclaimers endpoint (GET /api/compliance/disclaimers)
  - [x] Add compliance info endpoint (GET /api/compliance/info)
  - [x] Add data purge endpoint (POST /api/compliance/purge)
  - [x] Enforce biometric_processing consent on /api/state/analyze
- [x] Add tests covering core features and health endpoint
  - [x] Layout engine tests (11 tests)
  - [x] Compliance service unit tests (15 tests)
  - [x] Server integration tests (14 tests)
- [x] Make README.md reproduce how to run the project (commands + env vars, per .env.example)
- [x] Fix rate limiting enforcement on compliance endpoints (per-driver key generator, test environment compatibility)
- [x] Add audit logging for consent changes (GET /api/compliance/audit/:driverId)
- [x] Add data export endpoint (GDPR Article 20) (GET /api/compliance/export/:driverId)
- [x] Add comprehensive audit log unit tests (8 tests) and integration tests (5 tests)

## In Progress

## Todo

- [ ] Keep `.github/workflows/ci.yml` green on every push (it runs tests)
- [ ] Wire product deploy: on CI green, build a preview (wrangler pages / docker image) and link it in README.md so judges can curl live product, not just repo
- [ ] Add UI for consent management in dashboard

(End of file - total 51 lines)