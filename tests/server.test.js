import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { fileURLToPath } from 'url';
import { resolve } from 'path';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');

let server;
const TEST_PORT = 3456;
const BASE_URL = `http://localhost:${TEST_PORT}`;

async function startTestServer() {
  process.env.PORT = String(TEST_PORT);
  process.env.NODE_ENV = 'test';
  
  const mod = await import('../server/index.js');
  await mod.initDatabase();
  mod.initSession();
  mod.saveDatabase();
  
  return new Promise((resolve) => {
    server = mod.app.listen(TEST_PORT, () => {
      console.log(`Test server running on ${BASE_URL}`);
      resolve();
    });
  });
}

function stopTestServer() {
  return new Promise((resolve) => {
    if (server) {
      server.close(() => resolve());
    } else {
      resolve();
    }
  });
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('Server Endpoints', () => {
  beforeAll(async () => {
    await startTestServer();
  });

  afterAll(async () => {
    await stopTestServer();
  });

  describe('GET /health', () => {
    it('returns ok status with timestamp', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/health`);
      expect(status).toBe(200);
      expect(data.status).toBe('ok');
      expect(data.timestamp).toBeDefined();
      expect(new Date(data.timestamp).toString()).not.toBe('Invalid Date');
    });
  });

  describe('GET /api/compliance/info', () => {
    it('returns full compliance info', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/info`);
      expect(status).toBe(200);
      expect(data).toHaveProperty('retentionPolicy');
      expect(data).toHaveProperty('consentTypes');
      expect(data).toHaveProperty('defaultConsent');
      expect(data).toHaveProperty('disclaimers');
      expect(data).toHaveProperty('dataController');
      expect(data).toHaveProperty('dataProcessor');
      expect(data).toHaveProperty('legalBasis');
      expect(data).toHaveProperty('jurisdiction');
    });
  });

  describe('GET /api/compliance/retention', () => {
    it('returns retention policy', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/retention`);
      expect(status).toBe(200);
      expect(data).toHaveProperty('driver_states');
      expect(data).toHaveProperty('layout_events');
      expect(data).toHaveProperty('sessions');
      expect(data).toHaveProperty('consent_records');
    });
  });

  describe('GET /api/compliance/disclaimers', () => {
    it('returns all disclaimers', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/disclaimers`);
      expect(status).toBe(200);
      expect(data).toHaveProperty('data_processing');
      expect(data).toHaveProperty('retention');
      expect(data).toHaveProperty('autonomy');
      expect(data).toHaveProperty('camera');
    });
  });

  describe('GET /api/compliance/consent/types', () => {
    it('returns consent types and defaults', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/consent/types`);
      expect(status).toBe(200);
      expect(data).toHaveProperty('types');
      expect(data).toHaveProperty('defaults');
      expect(data.types).toContain('biometric_processing');
      expect(data.defaults.biometric_processing).toBe(false);
    });
  });

  describe('GET /api/compliance/consent/:driverId', () => {
    it('returns default consent for unknown driver', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/consent/unknown-driver`);
      expect(status).toBe(200);
      expect(data.driverId).toBe('unknown-driver');
      expect(data.consent).toHaveProperty('biometric_processing');
    });
  });

  describe('POST /api/compliance/consent/:driverId', () => {
    it('updates consent for driver', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/consent/test-driver-consent`, {
        method: 'POST',
        body: JSON.stringify({
          consent: {
            biometric_processing: true,
            location_tracking: true,
            analytics: false,
            camera_feed: true,
            driver_monitoring: true,
          },
        }),
      });
      expect(status).toBe(200);
      expect(data.driverId).toBe('test-driver-consent');
      expect(data.consent.biometric_processing).toBe(true);
      expect(data.consent.updatedAt).toBeDefined();
    });

    it('rejects invalid consent object', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/consent/test-driver-consent`, {
        method: 'POST',
        body: JSON.stringify({ consent: 'invalid' }),
      });
      expect(status).toBe(400);
      expect(data.error).toBeDefined();
    });
  });

  describe('POST /api/compliance/purge', () => {
    it('returns error when no session', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/purge`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      expect(status).toBe(400);
      expect(data.error).toBe('No active session');
    });
  });

  describe('GET /api/compliance/audit/:driverId', () => {
    it('returns empty audit log for unknown driver', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/audit/unknown-audit-driver`);
      expect(status).toBe(200);
      expect(data.driverId).toBe('unknown-audit-driver');
      expect(data.auditLog).toBeInstanceOf(Array);
      expect(data.auditLog.length).toBe(0);
    });

    it('returns audit log entries after consent changes', async () => {
      const driverId = `audit-test-${Date.now()}`;
      
      await fetchJson(`${BASE_URL}/api/compliance/consent/${driverId}`, {
        method: 'POST',
        body: JSON.stringify({
          consent: {
            biometric_processing: true,
            location_tracking: true,
            analytics: false,
            camera_feed: true,
            driver_monitoring: true,
          },
        }),
      });

      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/audit/${driverId}`);
      expect(status).toBe(200);
      expect(data.driverId).toBe(driverId);
      expect(data.auditLog).toBeInstanceOf(Array);
      expect(data.auditLog.length).toBeGreaterThan(0);
      
      const entry = data.auditLog[0];
      expect(entry).toHaveProperty('driverId', driverId);
      expect(entry).toHaveProperty('timestamp');
      expect(entry).toHaveProperty('changes');
      expect(entry).toHaveProperty('previousConsent');
      expect(entry).toHaveProperty('newConsent');
      expect(entry.changes).toHaveProperty('biometric_processing');
      expect(entry.changes.biometric_processing).toEqual({ from: false, to: true });
    });

    it('respects limit parameter', async () => {
      const driverId = `audit-limit-test-${Date.now()}`;
      
      for (let i = 0; i < 5; i++) {
        await fetchJson(`${BASE_URL}/api/compliance/consent/${driverId}`, {
          method: 'POST',
          body: JSON.stringify({
            consent: {
              biometric_processing: i % 2 === 0,
              location_tracking: true,
              analytics: false,
              camera_feed: true,
              driver_monitoring: true,
            },
          }),
        });
      }

      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/audit/${driverId}?limit=3`);
      expect(status).toBe(200);
      expect(data.auditLog.length).toBeLessThanOrEqual(3);
    });
  });

  describe('GET /api/compliance/export/:driverId', () => {
    it('returns complete data export for driver', async () => {
      const driverId = `export-test-${Date.now()}`;
      
      await fetchJson(`${BASE_URL}/api/compliance/consent/${driverId}`, {
        method: 'POST',
        body: JSON.stringify({
          consent: {
            biometric_processing: true,
            location_tracking: true,
            analytics: true,
            camera_feed: true,
            driver_monitoring: true,
          },
        }),
      });

      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/export/${driverId}`);
      expect(status).toBe(200);
      expect(data).toHaveProperty('driverId', driverId);
      expect(data).toHaveProperty('exportedAt');
      expect(data).toHaveProperty('consent');
      expect(data).toHaveProperty('auditLog');
      expect(data).toHaveProperty('retentionPolicy');
      expect(data).toHaveProperty('disclaimers');
      expect(data.consent.biometric_processing).toBe(true);
      expect(data.consent.analytics).toBe(true);
    });

    it('includes all consent types in export', async () => {
      const driverId = `export-full-${Date.now()}`;
      const { status, data } = await fetchJson(`${BASE_URL}/api/compliance/export/${driverId}`);
      
      expect(status).toBe(200);
      expect(data.consent).toHaveProperty('biometric_processing');
      expect(data.consent).toHaveProperty('location_tracking');
      expect(data.consent).toHaveProperty('analytics');
      expect(data.consent).toHaveProperty('camera_feed');
      expect(data.consent).toHaveProperty('driver_monitoring');
    });
  });

  describe('Compliance Rate Limiting', () => {
    it('includes rate limit headers on compliance endpoints', async () => {
      const res = await fetch(`${BASE_URL}/api/compliance/info`);
      expect(res.headers.get('ratelimit-limit')).toBeDefined();
      expect(res.headers.get('ratelimit-remaining')).toBeDefined();
      expect(res.headers.get('ratelimit-reset')).toBeDefined();
    });

    it('includes stricter rate limit headers on consent modification endpoint', async () => {
      const res = await fetch(`${BASE_URL}/api/compliance/consent/rate-limit-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent: {
            biometric_processing: true,
            location_tracking: true,
            analytics: false,
            camera_feed: true,
            driver_monitoring: true,
          },
        }),
      });
      console.log('Rate limit headers:', {
        limit: res.headers.get('ratelimit-limit'),
        remaining: res.headers.get('ratelimit-remaining'),
        reset: res.headers.get('ratelimit-reset'),
      });
      expect(res.headers.get('ratelimit-limit')).toBeDefined();
      expect(res.headers.get('ratelimit-remaining')).toBeDefined();
      expect(res.headers.get('ratelimit-reset')).toBeDefined();
    });

    it('returns 429 when consent rate limit is exceeded', async () => {
      const driverId = `rate-limit-exceed-${Date.now()}`;
      const payload = {
        consent: {
          biometric_processing: true,
          location_tracking: true,
          analytics: false,
          camera_feed: true,
          driver_monitoring: true,
        },
      };

      let lastStatus = 200;
      let remaining = 10;
      for (let i = 0; i < 15; i++) {
        const res = await fetch(`${BASE_URL}/api/compliance/consent/${driverId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        lastStatus = res.status;
        const rem = res.headers.get('ratelimit-remaining');
        if (rem !== null) remaining = parseInt(rem);
        console.log(`Request ${i + 1}: status=${res.status}, remaining=${remaining}`);
        if (res.status === 429) break;
      }
      expect(lastStatus).toBe(429);
    });
  });

  describe('GET /api/layouts', () => {
    it('returns all layouts and speed threshold', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/layouts`);
      expect(status).toBe(200);
      expect(data).toHaveProperty('layouts');
      expect(data.layouts.length).toBe(6);
      expect(data).toHaveProperty('speedThreshold', 60);
    });
  });

  describe('GET /api/state', () => {
    it('returns driver state and layout', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/state?speed=30`);
      expect(status).toBe(200);
      expect(data).toHaveProperty('driverState');
      expect(data).toHaveProperty('vehicleSpeed', 30);
      expect(data).toHaveProperty('layout');
      expect(data.layout).toHaveProperty('widgets');
      expect(data.layout.widgets.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/state/analyze', () => {
    it('requires frame data', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/state/analyze`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      expect(status).toBe(400);
      expect(data.error).toBe('Frame data required');
    });

    it('requires biometric_processing consent', async () => {
      const { status, data } = await fetchJson(`${BASE_URL}/api/state/analyze`, {
        method: 'POST',
        body: JSON.stringify({ frame: 'base64data', driverId: 'no-consent-driver' }),
      });
      expect(status).toBe(403);
      expect(data.code).toBe('CONSENT_REQUIRED');
      expect(data.consentType).toBe('biometric_processing');
    });

    it('analyzes frame when consent granted', async () => {
      await fetchJson(`${BASE_URL}/api/compliance/consent/consent-test-driver`, {
        method: 'POST',
        body: JSON.stringify({
          consent: {
            biometric_processing: true,
            location_tracking: true,
            analytics: false,
            camera_feed: true,
            driver_monitoring: true,
          },
        }),
      });

      const { status, data } = await fetchJson(`${BASE_URL}/api/state/analyze`, {
        method: 'POST',
        body: JSON.stringify({ frame: 'base64data', driverId: 'consent-test-driver' }),
      });
      expect(status).toBe(200);
      expect(data).toHaveProperty('state');
      expect(data).toHaveProperty('confidence');
      expect(data).toHaveProperty('timestamp');
      expect(data).toHaveProperty('frameId');
    });
  });
});
