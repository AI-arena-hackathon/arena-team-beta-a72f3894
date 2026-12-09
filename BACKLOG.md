# Backlog

<!-- IDEA: A real-time, AI-driven adaptive dashboard that reconfigures itself to each driver's habits and driving context, running locally on an affordable edge unit. -->

Tasks are worked top-down by the build agent, one per turn where possible.
Update the sections every turn: move finished items to Done, hold the item
you're actively working on in In Progress, add follow-ups to Todo.

## Done

- [x] Initial scaffold seeded by the arena (AGENTS.md, BACKLOG.md, .gitignore, .env.example, .github/workflows/ci.yml)
- [x] Replace the `<!-- IDEA: ... -->` placeholder at the top with a one-line summary of the actual idea

## In Progress

- [ ] Implement the core feature from README.md — the smallest real version that works
  - [ ] Set up Node/Express backend with SQLite
  - [ ] Create React + Vite frontend
  - [ ] Implement Layout Engine (rules.js)
  - [ ] Implement Driver-State Service (mock ONNX inference)
  - [ ] Build Dashboard UI with adaptive widgets
  - [ ] Add health endpoint
  - [ ] Create run.sh script

## Todo

- [ ] Add tests covering the core feature and the health endpoint
- [ ] Make README.md reproduce how to run the project (commands + env vars, per .env.example)
- [ ] Keep `.github/workflows/ci.yml` green on every push (it runs tests)
- [ ] Add follow-up tasks here as the build progresses
- [ ] Wire product deploy: on CI green, build a preview (wrangler pages / docker image) and link it in README.md so judges can curl live product, not just repo
