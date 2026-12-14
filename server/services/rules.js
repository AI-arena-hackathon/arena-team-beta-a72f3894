const SPEED_THRESHOLD = 60;
const CONFIDENCE_THRESHOLD_HIGH = 0.85;
const CONFIDENCE_THRESHOLD_LOW = 0.65;

const BASE_LAYOUTS = {
  attentive_low: {
    widgets: [
      { id: 'speed', type: 'speedometer', position: { x: 0, y: 0, w: 4, h: 4 }, visible: true, priority: 1 },
      { id: 'navigation', type: 'map', position: { x: 4, y: 0, w: 8, h: 6 }, visible: true, priority: 2 },
      { id: 'alerts', type: 'alerts', position: { x: 0, y: 4, w: 4, h: 4 }, visible: true, priority: 3 },
      { id: 'camera', type: 'camera_feed', position: { x: 12, y: 0, w: 4, h: 6 }, visible: true, priority: 4 },
      { id: 'vehicle_status', type: 'vehicle_status', position: { x: 0, y: 8, w: 6, h: 4 }, visible: true, priority: 5 },
      { id: 'autonomy', type: 'autonomy_level', position: { x: 6, y: 8, w: 6, h: 4 }, visible: true, priority: 6 }
    ],
    gridCols: 16,
    rowHeight: 60
  },
  attentive_high: {
    widgets: [
      { id: 'speed', type: 'speedometer', position: { x: 0, y: 0, w: 4, h: 4 }, visible: true, priority: 1 },
      { id: 'navigation', type: 'map', position: { x: 4, y: 0, w: 8, h: 6 }, visible: true, priority: 2 },
      { id: 'alerts', type: 'alerts', position: { x: 12, y: 0, w: 4, h: 4 }, visible: true, priority: 3 },
      { id: 'autonomy', type: 'autonomy_level', position: { x: 12, y: 4, w: 4, h: 4 }, visible: true, priority: 4 }
    ],
    gridCols: 16,
    rowHeight: 60
  },
  distracted_low: {
    widgets: [
      { id: 'speed', type: 'speedometer', position: { x: 0, y: 0, w: 4, h: 4 }, visible: true, priority: 1 },
      { id: 'alerts', type: 'alerts', position: { x: 4, y: 0, w: 8, h: 4 }, visible: true, priority: 2, emphasis: 'high' },
      { id: 'camera', type: 'camera_feed', position: { x: 12, y: 0, w: 4, h: 6 }, visible: true, priority: 3, emphasis: 'high' },
      { id: 'navigation', type: 'map', position: { x: 0, y: 4, w: 12, h: 6 }, visible: true, priority: 4 },
      { id: 'vehicle_status', type: 'vehicle_status', position: { x: 0, y: 10, w: 8, h: 4 }, visible: true, priority: 5 },
      { id: 'autonomy', type: 'autonomy_level', position: { x: 8, y: 10, w: 8, h: 4 }, visible: true, priority: 6 }
    ],
    gridCols: 16,
    rowHeight: 60
  },
  distracted_high: {
    widgets: [
      { id: 'speed', type: 'speedometer', position: { x: 0, y: 0, w: 4, h: 4 }, visible: true, priority: 1 },
      { id: 'alerts', type: 'alerts', position: { x: 4, y: 0, w: 8, h: 4 }, visible: true, priority: 2, emphasis: 'critical' },
      { id: 'camera', type: 'camera_feed', position: { x: 12, y: 0, w: 4, h: 6 }, visible: true, priority: 3, emphasis: 'critical' },
      { id: 'autonomy', type: 'autonomy_level', position: { x: 12, y: 6, w: 4, h: 4 }, visible: true, priority: 4 }
    ],
    gridCols: 16,
    rowHeight: 60
  },
  'hands-off_low': {
    widgets: [
      { id: 'speed', type: 'speedometer', position: { x: 0, y: 0, w: 4, h: 4 }, visible: true, priority: 1 },
      { id: 'alerts', type: 'alerts', position: { x: 4, y: 0, w: 8, h: 4 }, visible: true, priority: 2, emphasis: 'critical' },
      { id: 'camera', type: 'camera_feed', position: { x: 12, y: 0, w: 4, h: 6 }, visible: true, priority: 3, emphasis: 'critical' },
      { id: 'autonomy', type: 'autonomy_level', position: { x: 0, y: 4, w: 8, h: 4 }, visible: true, priority: 4, emphasis: 'high' },
      { id: 'navigation', type: 'map', position: { x: 8, y: 4, w: 8, h: 6 }, visible: true, priority: 5 },
      { id: 'vehicle_status', type: 'vehicle_status', position: { x: 0, y: 8, w: 8, h: 4 }, visible: true, priority: 6 }
    ],
    gridCols: 16,
    rowHeight: 60
  },
  'hands-off_high': {
    widgets: [
      { id: 'speed', type: 'speedometer', position: { x: 0, y: 0, w: 4, h: 4 }, visible: true, priority: 1 },
      { id: 'alerts', type: 'alerts', position: { x: 4, y: 0, w: 8, h: 4 }, visible: true, priority: 2, emphasis: 'critical' },
      { id: 'camera', type: 'camera_feed', position: { x: 12, y: 0, w: 4, h: 6 }, visible: true, priority: 3, emphasis: 'critical' },
      { id: 'autonomy', type: 'autonomy_level', position: { x: 0, y: 4, w: 8, h: 4 }, visible: true, priority: 4, emphasis: 'critical' },
      { id: 'navigation', type: 'map', position: { x: 8, y: 4, w: 8, h: 4 }, visible: true, priority: 5 }
    ],
    gridCols: 16,
    rowHeight: 60
  }
};

function applyConfidenceAdaptation(layout, confidence) {
  const adapted = JSON.parse(JSON.stringify(layout));
  
  if (confidence >= CONFIDENCE_THRESHOLD_HIGH) {
    adapted.confidenceLevel = 'high';
    adapted.widgets.forEach(w => {
      if (w.emphasis === 'high') w.emphasis = 'confirmed';
      if (w.emphasis === 'critical') w.emphasis = 'confirmed_critical';
    });
  } else if (confidence <= CONFIDENCE_THRESHOLD_LOW) {
    adapted.confidenceLevel = 'low';
    adapted.widgets.forEach(w => {
      if (w.emphasis === 'confirmed') w.emphasis = 'high';
      if (w.emphasis === 'confirmed_critical') w.emphasis = 'critical';
      if (!w.emphasis && (w.id === 'alerts' || w.id === 'camera')) {
        w.emphasis = 'uncertain';
      }
    });
    adapted.widgets.push({
      id: 'confidence_warning',
      type: 'confidence_indicator',
      position: { x: 0, y: 0, w: 4, h: 2 },
      visible: true,
      priority: 0,
      emphasis: 'low',
      confidence
    });
  } else {
    adapted.confidenceLevel = 'medium';
  }
  
  return adapted;
}

export function getLayout(driverState, vehicleSpeed, confidence = 0.75) {
  const speedBand = vehicleSpeed >= SPEED_THRESHOLD ? 'high' : 'low';
  const key = `${driverState}_${speedBand}`;
  const baseLayout = BASE_LAYOUTS[key] || BASE_LAYOUTS.attentive_low;
  return applyConfidenceAdaptation(baseLayout, confidence);
}

export function getBaseLayout(driverState, vehicleSpeed) {
  const speedBand = vehicleSpeed >= SPEED_THRESHOLD ? 'high' : 'low';
  const key = `${driverState}_${speedBand}`;
  return BASE_LAYOUTS[key] || BASE_LAYOUTS.attentive_low;
}

export function getAllLayouts() {
  return Object.keys(BASE_LAYOUTS);
}

export function getConfidenceThresholds() {
  return {
    high: CONFIDENCE_THRESHOLD_HIGH,
    low: CONFIDENCE_THRESHOLD_LOW
  };
}

export { SPEED_THRESHOLD };