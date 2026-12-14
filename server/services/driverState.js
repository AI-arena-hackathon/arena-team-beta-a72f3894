const STATES = ['attentive', 'distracted', 'hands-off'];

let currentState = 'attentive';
let stateHistory = [];
let frameCounter = 0;
let stateCandidate = null;
let candidateFrames = 0;
let lastStateChangeFrame = 0;
let forcedRawState = null;

const HYSTERESIS_FRAMES = 10;
const MIN_STATE_DURATION = 30;

function computeStateFromFrame(frameCounter) {
  if (forcedRawState !== null) {
    return forcedRawState;
  }
  const random = Math.random();
  if (random < 0.7) {
    return 'attentive';
  } else if (random < 0.9) {
    return 'distracted';
  } else {
    return 'hands-off';
  }
}

export function analyzeFrame(base64Frame) {
  frameCounter++;
  
  const rawState = computeStateFromFrame(frameCounter);
  const baseConfidence = 0.75 + Math.random() * 0.2;
  
  let confidence = baseConfidence;
  let finalState = currentState;
  
  if (rawState === currentState) {
    stateCandidate = null;
    candidateFrames = 0;
    confidence = Math.min(0.95, baseConfidence + 0.1);
  } else {
    if (stateCandidate === rawState) {
      candidateFrames++;
    } else {
      stateCandidate = rawState;
      candidateFrames = 1;
    }
    
    const framesSinceLastChange = frameCounter - lastStateChangeFrame;
    if (candidateFrames >= HYSTERESIS_FRAMES && framesSinceLastChange >= MIN_STATE_DURATION) {
      finalState = rawState;
      currentState = rawState;
      stateCandidate = null;
      candidateFrames = 0;
      lastStateChangeFrame = frameCounter;
      confidence = baseConfidence;
    } else {
      confidence = baseConfidence * 0.7;
    }
  }
  
  const result = {
    state: finalState,
    confidence: Math.round(confidence * 100) / 100,
    timestamp: new Date().toISOString(),
    frameId: frameCounter,
    rawState,
    candidateFrames,
    hysteresisActive: stateCandidate !== null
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
    stateCandidate = null;
    candidateFrames = 0;
    lastStateChangeFrame = frameCounter;
    return true;
  }
  return false;
}

export function resetState() {
  currentState = 'attentive';
  stateHistory = [];
  frameCounter = 0;
  stateCandidate = null;
  candidateFrames = 0;
  lastStateChangeFrame = 0;
}

export function getSmoothingConfig() {
  return {
    hysteresisFrames: HYSTERESIS_FRAMES,
    minStateDuration: MIN_STATE_DURATION
  };
}

export function setRawStateForTesting(state) {
  if (STATES.includes(state) || state === null) {
    forcedRawState = state;
    return true;
  }
  return false;
}

export function clearRawStateForTesting() {
  forcedRawState = null;
}