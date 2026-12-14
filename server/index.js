import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { getLayout, getAllLayouts, SPEED_THRESHOLD } from './services/rules.js';
import { analyzeFrame, getCurrentState, getStateHistory, setStateForTesting, resetState } from './services/driverState.js';
import {
  getRetentionPolicy,
  getConsentTypes,
  getDefaultConsent,
  getDisclaimers,
  getConsent,
  setConsent,
  hasConsent,
  requireConsent,
  purgeExpiredData,
  getComplianceInfo,
  getAuditLog,
  getComplianceInfo as getComplianceInfoService,
} from './services/compliance.js';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const app = express();
const PORT = process.env.PORT || 3000;

const isTestEnv = process.env.NODE_ENV === 'test';

function complianceKeyGenerator(req) {
  return ipKeyGenerator(req) + ':' + (req.params.driverId || 'global');
}

const complianceRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 100 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests to compliance endpoints, please try again later' },
  keyGenerator: complianceKeyGenerator,
});

const consentRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isTestEnv ? 10 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many consent modification requests, please try again later' },
  keyGenerator: complianceKeyGenerator,
});

const dataDir = resolve(process.cwd(), 'data');
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}
const dbPath = resolve(dataDir, 'dashboard.sqlite');

let db;
let currentSessionId = null;

async function initDatabase() {
  const SQL = await initSqlJs({
    locateFile: () => 'sql-wasm.wasm'
  });
  
  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath);
    db = new SQL.Database(new Uint8Array(fileBuffer));
  } else {
    db = new SQL.Database();
    
    db.exec(`
      CREATE TABLE IF NOT EXISTS driver_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        driver_id TEXT NOT NULL,
        start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        end_time DATETIME,
        total_distance REAL DEFAULT 0,
        avg_speed REAL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS driver_states (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        state TEXT NOT NULL CHECK(state IN ('attentive', 'distracted', 'hands-off')),
        confidence REAL NOT NULL,
        vehicle_speed REAL NOT NULL,
        FOREIGN KEY (session_id) REFERENCES driver_sessions(id)
      );

      CREATE TABLE IF NOT EXISTS layout_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id INTEGER NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        layout_schema TEXT NOT NULL,
        trigger TEXT NOT NULL CHECK(trigger IN ('state_change', 'speed_change', 'manual')),
        FOREIGN KEY (session_id) REFERENCES driver_sessions(id)
      );

      CREATE INDEX IF NOT EXISTS idx_driver_states_session ON driver_states(session_id);
      CREATE INDEX IF NOT EXISTS idx_layout_events_session ON layout_events(session_id);
    `);
  }
  
  console.log('Database initialized at', dbPath);
  return db;
}

function saveDatabase() {
  if (db) {
    const data = db.export();
    writeFileSync(dbPath, Buffer.from(data));
  }
}

function initSession() {
  const stmt = db.prepare('INSERT INTO driver_sessions (driver_id) VALUES (?)');
  stmt.run(['driver-001']);
  stmt.free();
  
  const result = db.prepare('SELECT last_insert_rowid() as id').get();
  currentSessionId = result[0];
  return currentSessionId;
}

app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(resolve(__dirname, '../client/dist')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/compliance', complianceRateLimit);

app.get('/api/compliance/info', (req, res) => {
  res.json(getComplianceInfo());
});

app.get('/api/compliance/retention', (req, res) => {
  res.json(getRetentionPolicy());
});

app.get('/api/compliance/disclaimers', (req, res) => {
  res.json(getDisclaimers());
});

app.get('/api/compliance/consent/types', (req, res) => {
  res.json({ types: getConsentTypes(), defaults: getDefaultConsent() });
});

app.get('/api/compliance/consent/:driverId', (req, res) => {
  const { driverId } = req.params;
  res.json({ driverId, consent: getConsent(driverId) });
});

app.post('/api/compliance/consent/:driverId', consentRateLimit, (req, res) => {
  const { driverId } = req.params;
  const { consent } = req.body;
  if (!consent || typeof consent !== 'object') {
    return res.status(400).json({ error: 'Consent object required' });
  }
  const updated = setConsent(driverId, consent);
  res.json({ driverId, consent: updated });
});

app.post('/api/compliance/purge', complianceRateLimit, async (req, res) => {
  const { sessionId } = req.body;
  const targetSessionId = sessionId || currentSessionId;
  if (!targetSessionId) {
    return res.status(400).json({ error: 'No active session' });
  }
  try {
    const results = await purgeExpiredData(db, targetSessionId);
    saveDatabase();
    res.json({ success: true, purged: results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/compliance/audit/:driverId', (req, res) => {
  const { driverId } = req.params;
  const limit = parseInt(req.query.limit) || 50;
  const auditLog = getAuditLog(driverId, limit);
  res.json({ driverId, auditLog });
});

app.get('/api/compliance/export/:driverId', (req, res) => {
  const { driverId } = req.params;
  const consent = getConsent(driverId);
  const auditLog = getAuditLog(driverId, 1000);
  const exportData = {
    driverId,
    exportedAt: new Date().toISOString(),
    consent,
    auditLog,
    retentionPolicy: getRetentionPolicy(),
    disclaimers: getDisclaimers(),
  };
  res.json(exportData);
});

app.get('/api/layouts', (req, res) => {
  res.json({ layouts: getAllLayouts(), speedThreshold: SPEED_THRESHOLD });
});

app.get('/api/state', (req, res) => {
  const vehicleSpeed = parseFloat(req.query.speed) || 0;
  const driverState = getCurrentState();
  const layout = getLayout(driverState.state, vehicleSpeed, driverState.confidence);
  
  if (currentSessionId) {
    const stmt = db.prepare('INSERT INTO driver_states (session_id, state, confidence, vehicle_speed) VALUES (?, ?, ?, ?)');
    stmt.run([currentSessionId, driverState.state, driverState.confidence, vehicleSpeed]);
    stmt.free();
    
    const layoutStmt = db.prepare('INSERT INTO layout_events (session_id, layout_schema, trigger) VALUES (?, ?, ?)');
    layoutStmt.run([currentSessionId, JSON.stringify(layout), 'state_change']);
    layoutStmt.free();
    
    saveDatabase();
  }

  res.json({
    driverState,
    vehicleSpeed,
    layout,
    speedThreshold: SPEED_THRESHOLD
  });
});

app.post('/api/state/analyze', (req, res) => {
  const { frame, driverId = 'driver-001' } = req.body;
  if (!frame) {
    return res.status(400).json({ error: 'Frame data required' });
  }
  
  try {
    requireConsent(driverId, 'biometric_processing');
  } catch (err) {
    return res.status(403).json({ error: err.message, code: err.code, consentType: err.consentType });
  }
  
  const result = analyzeFrame(frame);
  res.json(result);
});

app.get('/api/state/history', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  res.json({ history: getStateHistory(limit) });
});

app.post('/api/state/manual', (req, res) => {
  const { state } = req.body;
  if (!state || !setStateForTesting(state)) {
    return res.status(400).json({ error: 'Invalid state. Must be: attentive, distracted, or hands-off' });
  }
  res.json({ success: true, state: getCurrentState() });
});

app.post('/api/session/start', (req, res) => {
  const sessionId = initSession();
  saveDatabase();
  res.json({ sessionId, message: 'Session started' });
});

app.post('/api/session/end', (req, res) => {
  if (currentSessionId) {
    db.prepare('UPDATE driver_sessions SET end_time = CURRENT_TIMESTAMP WHERE id = ?').run([currentSessionId]);
    currentSessionId = null;
    saveDatabase();
  }
  res.json({ success: true, message: 'Session ended' });
});

app.get('/api/session/current', (req, res) => {
  if (!currentSessionId) {
    return res.json({ sessionId: null });
  }
  const stmt = db.prepare('SELECT * FROM driver_sessions WHERE id = ?');
  const result = stmt.getAsObject([currentSessionId]);
  stmt.free();
  res.json({ sessionId: currentSessionId, ...result });
});

app.get('*', (req, res) => {
  res.sendFile(resolve(__dirname, '../client/dist/index.html'));
});

async function startServer() {
  await initDatabase();
  if (!currentSessionId) {
    initSession();
    saveDatabase();
  }
  
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  startServer().catch(console.error);
}

export { app, startServer, initDatabase, initSession, saveDatabase };