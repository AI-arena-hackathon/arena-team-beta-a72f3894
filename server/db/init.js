import initSqlJs from 'sql.js';
import { resolve } from 'path';
import { writeFileSync, mkdirSync, existsSync } from 'fs';

const dataDir = resolve(process.cwd(), 'data');
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const dbPath = resolve(dataDir, 'dashboard.sqlite');

async function initDb() {
  const SQL = await initSqlJs({
    locateFile: () => 'sql-wasm.wasm'
  });
  
  let db;
  if (existsSync(dbPath)) {
    const fileBuffer = await import('fs').then(fs => fs.promises.readFile(dbPath));
    db = new SQL.Database(new Uint8Array(fileBuffer));
  } else {
    db = new SQL.Database();
  }
  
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
  
  const data = db.export();
  writeFileSync(dbPath, Buffer.from(data));
  
  console.log('Database initialized at', dbPath);
}

initDb().catch(console.error);