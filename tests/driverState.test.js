import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { 
  analyzeFrame, 
  getCurrentState, 
  getStateHistory, 
  setStateForTesting, 
  resetState,
  getSmoothingConfig,
  setRawStateForTesting,
  clearRawStateForTesting
} from '../server/services/driverState.js';

describe('Driver State Service (driverState.js)', () => {
  beforeEach(() => {
    resetState();
    clearRawStateForTesting();
  });

  afterEach(() => {
    clearRawStateForTesting();
  });

  describe('analyzeFrame', () => {
    it('returns state with confidence and metadata', () => {
      const result = analyzeFrame('base64frame');
      expect(result).toHaveProperty('state');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('frameId');
      expect(result).toHaveProperty('rawState');
      expect(result).toHaveProperty('candidateFrames');
      expect(result).toHaveProperty('hysteresisActive');
    });

    it('starts with attentive state', () => {
      const result = analyzeFrame('base64frame');
      expect(result.state).toBe('attentive');
    });

    it('increments frame counter', () => {
      analyzeFrame('frame1');
      const result = analyzeFrame('frame2');
      expect(result.frameId).toBe(2);
    });

    it('maintains state history', () => {
      analyzeFrame('frame1');
      analyzeFrame('frame2');
      const history = getStateHistory(10);
      expect(history.length).toBe(2);
    });
  });

  describe('State smoothing / hysteresis', () => {
    it('requires sustained evidence before state transition (hysteresis)', () => {
      setStateForTesting('attentive');
      setRawStateForTesting('distracted');
      
      for (let i = 0; i < 5; i++) {
        const result = analyzeFrame('frame');
        expect(result.state).toBe('attentive');
        expect(result.hysteresisActive).toBe(true);
        expect(result.candidateFrames).toBe(i + 1);
      }
    });

    it('transitions state after hysteresis frames threshold and min duration', () => {
      setStateForTesting('attentive');
      setRawStateForTesting('distracted');
      const minDuration = getSmoothingConfig().minStateDuration;
      
      for (let i = 0; i < minDuration - 1; i++) {
        const result = analyzeFrame('frame');
        expect(result.state).toBe('attentive');
        expect(result.hysteresisActive).toBe(true);
      }
      
      const result = analyzeFrame('frame');
      expect(result.state).toBe('distracted');
      expect(result.hysteresisActive).toBe(false);
    });

    it('respects minimum state duration before allowing new transition', () => {
      setStateForTesting('attentive');
      setRawStateForTesting('distracted');
      const minDuration = getSmoothingConfig().minStateDuration;
      
      for (let i = 0; i < minDuration - 1; i++) {
        analyzeFrame('frame');
      }
      let result = analyzeFrame('frame');
      expect(result.state).toBe('distracted');
      
      setRawStateForTesting('attentive');
      
      for (let i = 0; i < minDuration - 1; i++) {
        result = analyzeFrame('frame');
        expect(result.state).toBe('distracted');
      }
      
      result = analyzeFrame('frame');
      expect(result.state).toBe('attentive');
    });

    it('resets candidate when raw state matches current state', () => {
      setStateForTesting('attentive');
      setRawStateForTesting('distracted');
      
      analyzeFrame('frame');
      analyzeFrame('frame');
      
      setRawStateForTesting('attentive');
      const result = analyzeFrame('frame');
      expect(result.candidateFrames).toBe(0);
      expect(result.hysteresisActive).toBe(false);
      expect(result.state).toBe('attentive');
    });

    it('boosts confidence when raw state matches current state', () => {
      setStateForTesting('attentive');
      setRawStateForTesting('attentive');
      
      const result = analyzeFrame('frame');
      expect(result.confidence).toBeGreaterThan(0.85);
    });

    it('reduces confidence during hysteresis', () => {
      setStateForTesting('attentive');
      setRawStateForTesting('distracted');
      
      const result = analyzeFrame('frame');
      expect(result.confidence).toBeLessThan(0.85);
    });
  });

  describe('getSmoothingConfig', () => {
    it('returns hysteresis and min duration configuration', () => {
      const config = getSmoothingConfig();
      expect(config.hysteresisFrames).toBe(10);
      expect(config.minStateDuration).toBe(30);
    });
  });

  describe('getCurrentState', () => {
    it('returns current state with confidence', () => {
      setStateForTesting('distracted');
      const state = getCurrentState();
      expect(state.state).toBe('distracted');
      expect(state.confidence).toBe(0.9);
    });
  });

  describe('getStateHistory', () => {
    it('returns limited history', () => {
      for (let i = 0; i < 10; i++) {
        analyzeFrame(`frame${i}`);
      }
      const history = getStateHistory(5);
      expect(history.length).toBe(5);
    });

    it('returns all history if limit exceeds length', () => {
      for (let i = 0; i < 3; i++) {
        analyzeFrame(`frame${i}`);
      }
      const history = getStateHistory(10);
      expect(history.length).toBe(3);
    });
  });

  describe('setStateForTesting', () => {
    it('sets valid state', () => {
      expect(setStateForTesting('distracted')).toBe(true);
      expect(getCurrentState().state).toBe('distracted');
    });

    it('rejects invalid state', () => {
      expect(setStateForTesting('invalid')).toBe(false);
      expect(getCurrentState().state).toBe('attentive');
    });

    it('resets hysteresis candidate', () => {
      setStateForTesting('attentive');
      setRawStateForTesting('distracted');
      analyzeFrame('frame');
      setStateForTesting('hands-off');
      
      const result = analyzeFrame('frame');
      expect(result.candidateFrames).toBe(1);
    });
  });

  describe('setRawStateForTesting', () => {
    it('sets forced raw state', () => {
      expect(setRawStateForTesting('distracted')).toBe(true);
    });

    it('rejects invalid state', () => {
      expect(setRawStateForTesting('invalid')).toBe(false);
    });

    it('clears forced raw state', () => {
      setRawStateForTesting('distracted');
      clearRawStateForTesting();
      const states = [];
      for (let i = 0; i < 10; i++) {
        const result = analyzeFrame('frame');
        states.push(result.rawState);
      }
      expect(states.every(s => s === 'distracted')).toBe(false);
    });
  });

  describe('resetState', () => {
    it('resets to initial state', () => {
      setStateForTesting('distracted');
      for (let i = 0; i < 20; i++) {
        analyzeFrame('frame');
      }
      
      resetState();
      
      expect(getCurrentState().state).toBe('attentive');
      expect(getStateHistory().length).toBe(0);
      const result = analyzeFrame('frame');
      expect(result.frameId).toBe(1);
    });
  });
});