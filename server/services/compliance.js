const RETENTION_DAYS = {
  driver_states: 30,
  layout_events: 30,
  sessions: 90,
  consent_records: 365,
};

const CONSENT_TYPES = [
  'biometric_processing',
  'location_tracking',
  'analytics',
  'camera_feed',
  'driver_monitoring',
];

const DEFAULT_CONSENT = {
  biometric_processing: false,
  location_tracking: true,
  analytics: false,
  camera_feed: true,
  driver_monitoring: true,
};

const DISCLAIMERS = {
  data_processing: `
    This dashboard processes driver biometric data (gaze, head pose) locally on the edge device.
    No raw video or biometric data leaves the vehicle. Derived state classifications
    (attentive/distracted/hands-off) are used solely for real-time UI adaptation.
  `.trim(),
  retention: `
    Driver state data is retained for ${RETENTION_DAYS.driver_states} days.
    Session metadata is retained for ${RETENTION_DAYS.sessions} days.
    Consent records are retained for ${RETENTION_DAYS.consent_records} days.
    You may request deletion at any time via the privacy endpoint.
  `.trim(),
  autonomy: `
    This system provides driver assistance and adaptive UI only.
    It does not replace driver responsibility. The driver must remain
    alert and ready to take control at all times. Autonomy levels
    displayed are informational and do not indicate vehicle capability.
  `.trim(),
  camera: `
    The driver-facing camera is used exclusively for local driver-state inference.
    Frames are processed in-memory and discarded immediately after classification.
    No images are stored, transmitted, or used for training.
  `.trim(),
};

let consentStore = new Map();
let auditLogStore = new Map();

function logConsentChange(driverId, changes, previousConsent) {
  const entry = {
    driverId,
    timestamp: new Date().toISOString(),
    changes,
    previousConsent: { ...previousConsent },
    newConsent: { ...changes },
  };
  
  if (!auditLogStore.has(driverId)) {
    auditLogStore.set(driverId, []);
  }
  auditLogStore.get(driverId).push(entry);
  
  if (auditLogStore.get(driverId).length > 1000) {
    auditLogStore.get(driverId).shift();
  }
}

export function getAuditLog(driverId, limit = 50) {
  const logs = auditLogStore.get(driverId) || [];
  return logs.slice(-limit);
}

export function clearAuditLog(driverId) {
  auditLogStore.delete(driverId);
}

export function getRetentionPolicy() {
  return { ...RETENTION_DAYS };
}

export function getConsentTypes() {
  return [...CONSENT_TYPES];
}

export function getDefaultConsent() {
  return { ...DEFAULT_CONSENT };
}

export function getDisclaimers() {
  return { ...DISCLAIMERS };
}

export function getConsent(driverId) {
  return consentStore.get(driverId) || { ...DEFAULT_CONSENT };
}

function coerceToBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  if (typeof value === 'number') return value !== 0;
  return Boolean(value);
}

export function setConsent(driverId, consent) {
  const previousConsent = getConsent(driverId);
  const validated = {};
  const changes = {};
  for (const type of CONSENT_TYPES) {
    const newValue = coerceToBoolean(consent[type]);
    validated[type] = newValue;
    if (previousConsent[type] !== newValue) {
      changes[type] = { from: previousConsent[type], to: newValue };
    }
  }
  validated.updatedAt = new Date().toISOString();
  validated.version = '1.0';
  consentStore.set(driverId, validated);
  
  if (Object.keys(changes).length > 0) {
    logConsentChange(driverId, changes, previousConsent);
  }
  
  return validated;
}

export function hasConsent(driverId, type) {
  const consent = getConsent(driverId);
  return consent[type] === true;
}

export function requireConsent(driverId, type) {
  if (!hasConsent(driverId, type)) {
    const error = new Error(`Consent required for ${type}`);
    error.code = 'CONSENT_REQUIRED';
    error.consentType = type;
    throw error;
  }
}

export async function purgeExpiredData(db, sessionId) {
  const now = new Date();
  const results = { driver_states: 0, layout_events: 0, sessions: 0 };

  for (const [table, days] of Object.entries(RETENTION_DAYS)) {
    if (table === 'consent_records') continue;
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
    let stmt;
    if (table === 'sessions') {
      stmt = db.prepare(`DELETE FROM driver_sessions WHERE id != ? AND end_time < ?`);
    } else if (table === 'driver_states') {
      stmt = db.prepare(`DELETE FROM driver_states WHERE session_id = ? AND timestamp < ?`);
    } else if (table === 'layout_events') {
      stmt = db.prepare(`DELETE FROM layout_events WHERE session_id = ? AND timestamp < ?`);
    }
    if (stmt) {
      stmt.run([sessionId, cutoff]);
      results[table] = stmt.changes || 0;
      stmt.free();
    }
  }
  return results;
}

export function getComplianceInfo() {
  return {
    retentionPolicy: getRetentionPolicy(),
    consentTypes: getConsentTypes(),
    defaultConsent: getDefaultConsent(),
    disclaimers: getDisclaimers(),
    dataController: 'Fleet Operator',
    dataProcessor: 'Adaptive Edge Dashboard (on-device)',
    legalBasis: 'Legitimate interest (safety) + Consent (biometric)',
    jurisdiction: 'EU/UK/US-CA',
  };
}
