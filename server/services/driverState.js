const STATES = ['attentive', 'distracted', 'hands-off'];

let currentState = 'attentive';
let stateHistory = [];
let frameCounter = 0;

export function analyzeFrame(base64Frame) {
  frameCounter++;
  
  if (frameCounter % 30 === 0) {
    const random = Math.random();
    if (random < 0.7) {
      currentState = 'attentive';
    } else if (random < 0.9) {
      currentState = 'distracted';
    } else {
      currentState = 'hands-off';
    }
  }

  const confidence = 0.85 + Math.random() * 0.1;
  
  const result = {
    state: currentState,
    confidence: Math.round(confidence * 100) / 100,
    timestamp: new Date().toISOString(),
    frameId: frameCounter
  };

  stateHistory.push(result);
  if (stateHistory.length > 100) {
    stateHistory.shift();
  }

  return result;
}

export function getCurrentState() {
  return {
    state: currentState,
    confidence: 0.9,
    timestamp: new Date().toISOString()
  };
}

export function getStateHistory(limit = 50) {
  return stateHistory.slice(-limit);
}

export function setStateForTesting(state) {
  if (STATES.includes(state)) {
    currentState = state;
    return true;
  }
  return false;
}

export function resetState() {
  currentState = 'attentive';
  stateHistory = [];
  frameCounter = 0;
}