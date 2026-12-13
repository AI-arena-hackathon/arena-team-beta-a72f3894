import { describe, it, expect, beforeEach } from 'vitest';
import {
  getRetentionPolicy,
  getConsentTypes,
  getDefaultConsent,
  getDisclaimers,
  getConsent,
  setConsent,
  hasConsent,
  requireConsent,
  getComplianceInfo,
  getAuditLog,
  clearAuditLog,
} from '../server/services/compliance.js';

describe('Compliance Service (compliance.js)', () => {
  const TEST_DRIVER = 'test-driver-001';

  beforeEach(() => {
    setConsent(TEST_DRIVER, {
      biometric_processing: false,
      location_tracking: true,
      analytics: false,
      camera_feed: true,
      driver_monitoring: true,
    });
  });

  describe('getRetentionPolicy', () => {
    it('returns retention days for all data types', () => {
      const policy = getRetentionPolicy();
      expect(policy).toHaveProperty('driver_states');
      expect(policy).toHaveProperty('layout_events');
      expect(policy).toHaveProperty('sessions');
      expect(policy).toHaveProperty('consent_records');
      expect(typeof policy.driver_states).toBe('number');
      expect(policy.driver_states).toBeGreaterThan(0);
    });

    it('returns a copy, not the original object', () => {
      const policy1 = getRetentionPolicy();
      const policy2 = getRetentionPolicy();
      expect(policy1).not.toBe(policy2);
    });
  });

  describe('getConsentTypes', () => {
    it('returns all defined consent types', () => {
      const types = getConsentTypes();
      expect(types).toContain('biometric_processing');
      expect(types).toContain('location_tracking');
      expect(types).toContain('analytics');
      expect(types).toContain('camera_feed');
      expect(types).toContain('driver_monitoring');
      expect(types.length).toBe(5);
    });

    it('returns a copy of the array', () => {
      const types1 = getConsentTypes();
      const types2 = getConsentTypes();
      expect(types1).not.toBe(types2);
    });
  });

  describe('getDefaultConsent', () => {
    it('returns default consent values', () => {
      const defaults = getDefaultConsent();
      expect(defaults.biometric_processing).toBe(false);
      expect(defaults.location_tracking).toBe(true);
      expect(defaults.analytics).toBe(false);
      expect(defaults.camera_feed).toBe(true);
      expect(defaults.driver_monitoring).toBe(true);
    });
  });

  describe('getDisclaimers', () => {
    it('returns all required disclaimers', () => {
      const disclaimers = getDisclaimers();
      expect(disclaimers).toHaveProperty('data_processing');
      expect(disclaimers).toHaveProperty('retention');
      expect(disclaimers).toHaveProperty('autonomy');
      expect(disclaimers).toHaveProperty('camera');
      expect(disclaimers.data_processing.length).toBeGreaterThan(0);
      expect(disclaimers.retention.length).toBeGreaterThan(0);
      expect(disclaimers.autonomy.length).toBeGreaterThan(0);
      expect(disclaimers.camera.length).toBeGreaterThan(0);
    });
  });

  describe('Consent Management', () => {
    it('returns default consent for unknown driver', () => {
      const consent = getConsent('unknown-driver');
      expect(consent.biometric_processing).toBe(false);
      expect(consent.location_tracking).toBe(true);
    });

    it('sets and retrieves consent for a driver', () => {
      const newConsent = {
        biometric_processing: true,
        location_tracking: true,
        analytics: true,
        camera_feed: true,
        driver_monitoring: true,
      };
      const result = setConsent(TEST_DRIVER, newConsent);
      expect(result.biometric_processing).toBe(true);
      expect(result.analytics).toBe(true);
      expect(result.updatedAt).toBeDefined();
      expect(result.version).toBe('1.0');

      const retrieved = getConsent(TEST_DRIVER);
      expect(retrieved.biometric_processing).toBe(true);
    });

    it('only accepts known consent types', () => {
      const result = setConsent(TEST_DRIVER, {
        biometric_processing: true,
        unknown_type: true,
      });
      expect(result.biometric_processing).toBe(true);
      expect(result.unknown_type).toBeUndefined();
    });

    it('coerces values to boolean', () => {
      const result = setConsent(TEST_DRIVER, {
        biometric_processing: 'true',
        location_tracking: 1,
        analytics: 'false',
        camera_feed: 0,
        driver_monitoring: 'true',
      });
      expect(result.biometric_processing).toBe(true);
      expect(result.location_tracking).toBe(true);
      expect(result.analytics).toBe(false);
      expect(result.camera_feed).toBe(false);
      expect(result.driver_monitoring).toBe(true);
    });

    it('hasConsent returns correct boolean', () => {
      setConsent(TEST_DRIVER, { biometric_processing: true });
      expect(hasConsent(TEST_DRIVER, 'biometric_processing')).toBe(true);
      expect(hasConsent(TEST_DRIVER, 'analytics')).toBe(false);
    });
  });

  describe('requireConsent', () => {
    it('throws when consent not granted', () => {
      setConsent(TEST_DRIVER, { biometric_processing: false });
      expect(() => requireConsent(TEST_DRIVER, 'biometric_processing')).toThrow('Consent required for biometric_processing');
    });

    it('does not throw when consent granted', () => {
      setConsent(TEST_DRIVER, { biometric_processing: true });
      expect(() => requireConsent(TEST_DRIVER, 'biometric_processing')).not.toThrow();
    });

    it('throws error with correct code and consentType', () => {
      setConsent(TEST_DRIVER, { biometric_processing: false });
      try {
        requireConsent(TEST_DRIVER, 'biometric_processing');
      } catch (err) {
        expect(err.code).toBe('CONSENT_REQUIRED');
        expect(err.consentType).toBe('biometric_processing');
      }
    });
  });

  describe('getComplianceInfo', () => {
    it('returns complete compliance information', () => {
      const info = getComplianceInfo();
      expect(info).toHaveProperty('retentionPolicy');
      expect(info).toHaveProperty('consentTypes');
      expect(info).toHaveProperty('defaultConsent');
      expect(info).toHaveProperty('disclaimers');
      expect(info).toHaveProperty('dataController');
      expect(info).toHaveProperty('dataProcessor');
      expect(info).toHaveProperty('legalBasis');
      expect(info).toHaveProperty('jurisdiction');
    });
  });

  describe('Audit Log', () => {
    it('returns empty array for driver with no audit entries', () => {
      const driverId = 'audit-empty-' + Date.now();
      const logs = getAuditLog(driverId);
      expect(logs).toEqual([]);
    });

    it('logs consent changes when setConsent is called', () => {
      const driverId = 'audit-change-' + Date.now();
      clearAuditLog(driverId);
      
      setConsent(driverId, {
        biometric_processing: false,
        location_tracking: true,
        analytics: false,
        camera_feed: true,
        driver_monitoring: true,
      });
      
      setConsent(driverId, {
        biometric_processing: true,
        location_tracking: true,
        analytics: false,
        camera_feed: true,
        driver_monitoring: true,
      });

      const logs = getAuditLog(driverId);
      expect(logs.length).toBe(1);
      expect(logs[0].driverId).toBe(driverId);
      expect(logs[0].changes).toHaveProperty('biometric_processing');
      expect(logs[0].changes.biometric_processing).toEqual({ from: false, to: true });
      expect(logs[0].previousConsent.biometric_processing).toBe(false);
      expect(logs[0].newConsent.biometric_processing).toEqual({ from: false, to: true });
      expect(logs[0].timestamp).toBeDefined();
    });

    it('logs multiple consent changes separately', () => {
      const driverId = 'audit-multi-' + Date.now();
      clearAuditLog(driverId);
      
      setConsent(driverId, {
        biometric_processing: false,
        location_tracking: true,
        analytics: false,
        camera_feed: true,
        driver_monitoring: true,
      });
      
      setConsent(driverId, {
        biometric_processing: true,
        location_tracking: true,
        analytics: false,
        camera_feed: true,
        driver_monitoring: true,
      });
      setConsent(driverId, {
        biometric_processing: true,
        location_tracking: true,
        analytics: true,
        camera_feed: true,
        driver_monitoring: true,
      });
      setConsent(driverId, {
        biometric_processing: true,
        location_tracking: true,
        analytics: true,
        camera_feed: false,
        driver_monitoring: true,
      });

      const logs = getAuditLog(driverId);
      expect(logs.length).toBe(3);
      expect(logs[0].changes).toHaveProperty('biometric_processing');
      expect(logs[1].changes).toHaveProperty('analytics');
      expect(logs[2].changes).toHaveProperty('camera_feed');
    });

    it('does not log when consent values are unchanged', () => {
      const driverId = 'audit-unchanged-' + Date.now();
      clearAuditLog(driverId);
      
      setConsent(driverId, { biometric_processing: false });
      const logsBefore = getAuditLog(driverId).length;
      
      setConsent(driverId, { biometric_processing: false });
      const logsAfter = getAuditLog(driverId).length;

      expect(logsAfter).toBe(logsBefore);
    });

    it('respects limit parameter', () => {
      const driverId = 'audit-limit-' + Date.now();
      clearAuditLog(driverId);
      
      setConsent(driverId, {
        biometric_processing: false,
        location_tracking: true,
        analytics: false,
        camera_feed: true,
        driver_monitoring: true,
      });
      
      for (let i = 0; i < 10; i++) {
        setConsent(driverId, { 
          biometric_processing: i % 2 === 0,
          location_tracking: true,
          analytics: false,
          camera_feed: true,
          driver_monitoring: true,
        });
      }

      const logs = getAuditLog(driverId, 3);
      expect(logs.length).toBe(3);
    });

    it('returns logs in chronological order', () => {
      const driverId = 'audit-chrono-' + Date.now();
      clearAuditLog(driverId);
      
      setConsent(driverId, {
        biometric_processing: false,
        location_tracking: true,
        analytics: false,
        camera_feed: true,
        driver_monitoring: true,
      });
      
      setConsent(driverId, {
        biometric_processing: true,
        location_tracking: true,
        analytics: false,
        camera_feed: true,
        driver_monitoring: true,
      });
      setConsent(driverId, {
        biometric_processing: true,
        location_tracking: true,
        analytics: true,
        camera_feed: true,
        driver_monitoring: true,
      });
      setConsent(driverId, {
        biometric_processing: true,
        location_tracking: true,
        analytics: true,
        camera_feed: false,
        driver_monitoring: true,
      });

      const logs = getAuditLog(driverId);
      expect(new Date(logs[0].timestamp) <= new Date(logs[1].timestamp)).toBe(true);
      expect(new Date(logs[1].timestamp) <= new Date(logs[2].timestamp)).toBe(true);
    });

    it('clearAuditLog removes all entries for a driver', () => {
      const driverId = 'audit-clear-' + Date.now();
      clearAuditLog(driverId);
      
      setConsent(driverId, { biometric_processing: true });
      expect(getAuditLog(driverId).length).toBe(1);

      clearAuditLog(driverId);
      expect(getAuditLog(driverId)).toEqual([]);
    });

    it('audit logs are isolated per driver', () => {
      const driverA = 'driver-a-audit-' + Date.now();
      const driverB = 'driver-b-audit-' + Date.now();
      clearAuditLog(driverA);
      clearAuditLog(driverB);

      setConsent(driverA, { biometric_processing: true });
      setConsent(driverB, { analytics: true });

      expect(getAuditLog(driverA).length).toBe(1);
      expect(getAuditLog(driverB).length).toBe(1);
      expect(getAuditLog(driverA)[0].driverId).toBe(driverA);
      expect(getAuditLog(driverB)[0].driverId).toBe(driverB);
    });
  });
});
