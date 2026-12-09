# Adaptive Edge Dashboard for Autonomous Fleet Drivers

Team beta — spec §3.2 hackathon build.

**One-liner:** A real‑time, AI‑driven interface that reconfigures itself to each driver’s habits and the current driving context, all running locally on an affordable edge unit.

**Problem:** Fleet operators struggle with one‑size‑fits‑all dashboards that overload drivers with irrelevant data and cause safety distractions, especially as autonomous systems become more prevalent.

**Solution:** Leverage recent breakthroughs in low‑power, high‑throughput neural inference chips (costs now $50–$80 per unit) combined with real‑time driver‑behavior modeling to dynamically re‑layout and prioritize telemetry, alerts, and controls on the vehicle’s on‑board screen. The system runs offline, ensuring zero latency and no dependence on cloud connectivity.

**Build scope:** **Adaptive Edge Dashboard – Day 4‑5 Build Plan (≈ 190 words)**  

**Technical shift that enables it** – Sub‑$80, 10 TOPS low‑power inference chips (e.g., Jetson Nano/Orin Lite) now deliver on‑device CNN inference at >30 fps with <2 W, making continuous driver‑state sensing feasible inside a vehicle‑grade edge box.  

---

### Architecture (single‑repo, single‑command run)

**Tech stack** – Front‑end: React + Vite (static build). Back‑end: Node 14 + Express API. Persistence: SQLite file. Inference: ONNX Runtime (CPU‑only, model pre‑converted). All run on the host machine; the “edge board” is simulated locally.

**Three core components**

1. **Driver‑State Service** – loads `driver_state.onnx`, receives a base64 frame from the UI (mocked by a video loop), returns posture + focus label (`attentive|distracted|hands‑off`).  
2. **Layout Engine** – rule‑based mapper (`state + vehicleSpeed`) → JSON UI schema (which widgets visible, order, size). Rules are hard‑coded in `rules.js`.  
3. **Dashboard UI** – reads the schema, renders widgets (speed, map, alerts, camera feed) via a lightweight grid component; polls `/state` every 500 ms to re‑layout automatically.

**Top 2 Risks**

1. **Inference latency** on a typical laptop may exceed 200 ms, breaking “real‑time”. Mitigation: use a pre‑quantized Tiny‑CNN (≈ 3 MS on CPU).  
2. **Rule explosion** – too many driver‑state combos could make the mapper unwieldy. Mitigation: start with 3 states × 2 speed bands (low/high).

**Fallback Scope (if risk hits)**  
- Replace live video with pre‑generated state events from a JSON fixture.  
- Keep UI static; demonstrate a manual “Switch Layout” button that cycles through the three preset schemas, proving the layout engine works without inference.

**Out‑of‑Scope for the MVP**

- Real vehicle CAN‑bus integration.  
- On‑device hardware deployment (no Jetson board).  
- Cloud analytics, model training, multi‑user auth, OTA updates, compliance certifications.  

**Run**  

```bash
git clone <repo> && cd adaptive-dashboard && ./run.sh   # npm install, sqlite init, node server
```

Built entirely by an AI coding agent across discrete GitHub Actions build turns (spec §8) — no human-written code.
