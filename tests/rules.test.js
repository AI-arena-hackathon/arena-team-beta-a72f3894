import { describe, it, expect } from 'vitest';
import { getLayout, getBaseLayout, getAllLayouts, SPEED_THRESHOLD, getConfidenceThresholds } from '../server/services/rules.js';

describe('Layout Engine (rules.js)', () => {
  describe('getLayout', () => {
    it('returns attentive_low layout for attentive state at low speed', () => {
      const layout = getLayout('attentive', 30);
      expect(layout).toBeDefined();
      expect(layout.widgets).toBeInstanceOf(Array);
      expect(layout.widgets.length).toBeGreaterThan(0);
      expect(layout.gridCols).toBe(16);
      expect(layout.rowHeight).toBe(60);
    });

    it('returns attentive_high layout for attentive state at high speed', () => {
      const layout = getLayout('attentive', 80);
      expect(layout).toBeDefined();
      expect(layout.widgets).toBeInstanceOf(Array);
    });

    it('returns distracted_low layout for distracted state at low speed', () => {
      const layout = getLayout('distracted', 30);
      expect(layout).toBeDefined();
      expect(layout.widgets.some(w => w.emphasis === 'high')).toBe(true);
    });

    it('returns distracted_high layout for distracted state at high speed', () => {
      const layout = getLayout('distracted', 80);
      expect(layout).toBeDefined();
      expect(layout.widgets.some(w => w.emphasis === 'critical')).toBe(true);
    });

    it('returns hands-off_low layout for hands-off state at low speed', () => {
      const layout = getLayout('hands-off', 30);
      expect(layout).toBeDefined();
      expect(layout.widgets.some(w => w.emphasis === 'critical')).toBe(true);
    });

    it('returns hands-off_high layout for hands-off state at high speed', () => {
      const layout = getLayout('hands-off', 80);
      expect(layout).toBeDefined();
      expect(layout.widgets.some(w => w.emphasis === 'critical')).toBe(true);
    });

    it('falls back to attentive_low for unknown state', () => {
      const layout = getLayout('unknown', 30);
      expect(layout).toBeDefined();
      expect(layout.widgets.length).toBeGreaterThan(0);
    });

    it('includes speed widget in all layouts', () => {
      const states = ['attentive', 'distracted', 'hands-off'];
      const speeds = [30, 80];
      
      for (const state of states) {
        for (const speed of speeds) {
          const layout = getLayout(state, speed);
          const speedWidget = layout.widgets.find(w => w.id === 'speed');
          expect(speedWidget).toBeDefined();
          expect(speedWidget.visible).toBe(true);
          expect(speedWidget.priority).toBe(1);
        }
      }
    });

    it('includes alerts widget with higher emphasis for distracted/hands-off states', () => {
      const attentiveLayout = getLayout('attentive', 30);
      const distractedLayout = getLayout('distracted', 30);
      const handsOffLayout = getLayout('hands-off', 30);
      
      const attentiveAlerts = attentiveLayout.widgets.find(w => w.id === 'alerts');
      const distractedAlerts = distractedLayout.widgets.find(w => w.id === 'alerts');
      const handsOffAlerts = handsOffLayout.widgets.find(w => w.id === 'alerts');
      
      expect(attentiveAlerts).toBeDefined();
      expect(distractedAlerts.emphasis).toBe('high');
      expect(handsOffAlerts.emphasis).toBe('critical');
    });
  });

  describe('Confidence-weighted adaptation', () => {
    it('adds confidenceLevel high for high confidence', () => {
      const layout = getLayout('distracted', 30, 0.9);
      expect(layout.confidenceLevel).toBe('high');
    });

    it('adds confidenceLevel low for low confidence', () => {
      const layout = getLayout('distracted', 30, 0.5);
      expect(layout.confidenceLevel).toBe('low');
    });

    it('adds confidenceLevel medium for medium confidence', () => {
      const layout = getLayout('distracted', 30, 0.75);
      expect(layout.confidenceLevel).toBe('medium');
    });

    it('upgrades emphasis to confirmed for high confidence distracted state', () => {
      const layout = getLayout('distracted', 30, 0.9);
      const alerts = layout.widgets.find(w => w.id === 'alerts');
      const camera = layout.widgets.find(w => w.id === 'camera');
      expect(alerts.emphasis).toBe('confirmed');
      expect(camera.emphasis).toBe('confirmed');
    });

    it('upgrades emphasis to confirmed_critical for high confidence hands-off state', () => {
      const layout = getLayout('hands-off', 80, 0.9);
      const alerts = layout.widgets.find(w => w.id === 'alerts');
      const camera = layout.widgets.find(w => w.id === 'camera');
      const autonomy = layout.widgets.find(w => w.id === 'autonomy');
      expect(alerts.emphasis).toBe('confirmed_critical');
      expect(camera.emphasis).toBe('confirmed_critical');
      expect(autonomy.emphasis).toBe('confirmed_critical');
    });

    it('downgrades emphasis for low confidence', () => {
      const layout = getLayout('distracted', 30, 0.5);
      const alerts = layout.widgets.find(w => w.id === 'alerts');
      const camera = layout.widgets.find(w => w.id === 'camera');
      expect(alerts.emphasis).toBe('high');
      expect(camera.emphasis).toBe('high');
    });

    it('adds confidence_warning widget for low confidence', () => {
      const layout = getLayout('distracted', 30, 0.5);
      const warning = layout.widgets.find(w => w.id === 'confidence_warning');
      expect(warning).toBeDefined();
      expect(warning.type).toBe('confidence_indicator');
      expect(warning.confidence).toBe(0.5);
    });

    it('does not add confidence_warning for high confidence', () => {
      const layout = getLayout('distracted', 30, 0.9);
      const warning = layout.widgets.find(w => w.id === 'confidence_warning');
      expect(warning).toBeUndefined();
    });

    it('returns confidence thresholds', () => {
      const thresholds = getConfidenceThresholds();
      expect(thresholds.high).toBe(0.85);
      expect(thresholds.low).toBe(0.65);
    });
  });

  describe('getBaseLayout', () => {
    it('returns base layout without confidence adaptation', () => {
      const layout = getBaseLayout('distracted', 30);
      expect(layout.confidenceLevel).toBeUndefined();
      const warning = layout.widgets.find(w => w.id === 'confidence_warning');
      expect(warning).toBeUndefined();
    });

    it('returns same base widgets as getLayout without confidence', () => {
      const baseLayout = getBaseLayout('distracted', 30);
      const adaptedLayout = getLayout('distracted', 30, 0.75);
      expect(baseLayout.widgets.length).toBe(adaptedLayout.widgets.length);
    });
  });

  describe('getAllLayouts', () => {
    it('returns all 6 layout keys', () => {
      const layouts = getAllLayouts();
      expect(layouts).toHaveLength(6);
      expect(layouts).toContain('attentive_low');
      expect(layouts).toContain('attentive_high');
      expect(layouts).toContain('distracted_low');
      expect(layouts).toContain('distracted_high');
      expect(layouts).toContain('hands-off_low');
      expect(layouts).toContain('hands-off_high');
    });
  });

  describe('SPEED_THRESHOLD', () => {
    it('is set to 60 km/h', () => {
      expect(SPEED_THRESHOLD).toBe(60);
    });
  });
});