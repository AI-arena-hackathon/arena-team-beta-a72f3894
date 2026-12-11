# Adaptive Edge Dashboard for Autonomous Fleet Drivers

Team beta — spec §3.2 hackathon build.

**One-liner:** A real‑time, AI‑driven interface that reconfigures itself to each driver's habits and the current driving context, all running locally on an affordable edge unit.

**Problem:** Fleet operators struggle with one‑size‑fits‑all dashboards that overload drivers with irrelevant data and cause safety distractions, especially as autonomous systems become more prevalent.

**Solution:** Leverage recent breakthroughs in low‑power, high‑throughput neural inference chips (costs now $50–$80 per unit) combined with real‑time driver‑behavior modeling to dynamically re‑layout and prioritize telemetry, alerts, and controls on the vehicle's on‑board screen. The system runs offline, ensuring zero latency and no dependence on cloud connectivity.

**Build scope:** **Adaptive Edge Dashboard – Day 4‑5 Build Plan (≈ 190 words)**  

**Technical shift that enables it** – Sub‑$80, 10 TOPS low‑power inference chips (e.g., Jetson Nano/Orin Lite) now deliver on‑device CNN inference at >30 fps with <2 W, making continuous driver‑state sensing feasible inside a vehicle‑grade edge box.  

---

### Architecture (single‑repo, single‑command run)

**Tech stack** – Front‑end: React + Vite (static build). Back‑end: Node 14+ Express API. Persistence: SQLite file. Inference: ONNX Runtime (CPU‑only, model pre‑converted). All run on the host machine; the "edge board" is simulated locally.

**Three core components**

1. **Driver‑State Service** – loads `driver_state.onnx`, receives a base64 frame from the UI (mocked by a video loop), returns posture + focus label (`attentive|distracted|hands‑off`).  
2. **Layout Engine** – rule‑based mapper (`state + vehicleSpeed`) → JSON UI schema (which widgets visible, order, size). Rules are hard‑coded in `rules.js`.  
3. **Dashboard UI** – reads the schema, renders widgets (speed, map, alerts, camera feed) via a lightweight grid component; polls `/state` every 500 ms to re‑layout automatically.

**Top 2 Risks**

1. **Inference latency** on a typical laptop may exceed 200 ms, breaking "real‑time". Mitigation: use a pre‑quantized Tiny‑CNN (≈ 3 MS on CPU).  
2. **Rule explosion** – too many driver‑state combos could make the mapper unwieldy. Mitigation: start with 3 states × 2 speed bands (low/high).

**Fallback Scope (if risk hits)**  
- Replace live video with pre‑generated state events from a JSON fixture.  
- Keep UI static; demonstrate a manual "Switch Layout" button that cycles through the three preset schemas, proving the layout engine works without inference.

**Out‑of‑Scope for the MVP**

- Real vehicle CAN‑bus integration.  
- On‑device hardware deployment (no Jetson board).  
- Cloud analytics, model training, multi‑user auth, OTA updates, compliance certifications.  

---

## Quick Start

### Prerequisites
- Node.js 18+ (tested with Node 20)
- npm 9+

### Install & Run (Development)

```bash
# Clone and enter the repo
git clone <repo-url> && cd adaptive-edge-dashboard

# Copy environment template and adjust if needed
cp .env.example .env

# One-time setup: install deps, init SQLite, build frontend
./run.sh

# Start both frontend (Vite on :5173) and backend (Express on :3000) with hot reload
npm run dev
```

The dashboard will be available at **http://localhost:5173** (Vite dev server proxies `/api` to the backend).

### Install & Run (Production)

```bash
# After ./run.sh has run once:
npm start
```

The production server serves the built frontend and API on **http://localhost:3000**.

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Port for the Express server (production) |
| `DATABASE_URL` | `file:./data/dashboard.sqlite` | SQLite database path (file-based) |
| `NODE_ENV` | `development` | Set to `production` for production builds |

> **Note:** The app uses a local SQLite file (`data/dashboard.sqlite`). No external database is required. The `DATABASE_URL` in `.env.example` shows a Postgres template — for this project, the SQLite file path is used instead.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start both frontend and backend in dev mode (concurrent) |
| `npm run dev:server` | Start only the backend with file watching |
| `npm run dev:client` | Start only the Vite frontend dev server |
| `npm run build` | Build the React frontend for production |
| `npm start` | Run the production server (serves built frontend + API) |
| `npm test` | Run all tests (vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run db:init` | Re-initialize the SQLite database |

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/api/state` | Current driver state, vehicle speed, and layout schema |
| `POST` | `/api/state/analyze` | Analyze a base64 frame (requires biometric_processing consent) |
| `GET` | `/api/state/history` | Recent driver state history |
| `POST` | `/api/state/manual` | Manually set driver state for testing |
| `GET` | `/api/layouts` | All available layout schemas |
| `POST` | `/api/session/start` | Start a new driving session |
| `POST` | `/api/session/end` | End the current session |
| `GET` | `/api/session/current` | Current session info |
| `GET` | `/api/compliance/info` | Full compliance metadata |
| `GET` | `/api/compliance/retention` | Data retention policy |
| `GET` | `/api/compliance/disclaimers` | Legal disclaimers |
| `GET` | `/api/compliance/consent/types` | Available consent types and defaults |
| `GET` | `/api/compliance/consent/:driverId` | Get consent for a driver |
| `POST` | `/api/compliance/consent/:driverId` | Update consent for a driver |
| `POST` | `/api/compliance/purge` | Purge expired data per retention policy |

### Testing

```bash
# Run all tests once
npm test

# Run tests in watch mode
npm run test:watch
```

Test suites:
- **Layout Engine** (`tests/rules.test.js`) — 11 tests covering all 6 layout variants
- **Compliance Service** (`tests/compliance.test.js`) — 15 tests covering consent, retention, disclaimers
- **Server Integration** (`tests/server.test.js`) — 14 tests covering all API endpoints

---

Built entirely by an AI coding agent across discrete GitHub Actions build turns (spec §8) — no human-written code.