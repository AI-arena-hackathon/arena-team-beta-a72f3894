export default function LayoutDebug({ layout, driverState, vehicleSpeed, speedThreshold }) {
  if (!layout) return null;

  const { widgets, gridCols, rowHeight } = layout;
  const visibleWidgets = widgets.filter(w => w.visible).sort((a, b) => a.priority - b.priority);

  return (
    <div className="debug-panel">
      <h3>Layout Debug</h3>
      <div className="debug-row">
        <span className="debug-label">Driver State:</span>
        <span className={`debug-value ${driverState.state}`}>{driverState.state} ({Math.round(driverState.confidence * 100)}%)</span>
      </div>
      <div className="debug-row">
        <span className="debug-label">Vehicle Speed:</span>
        <span className="debug-value">{vehicleSpeed} km/h</span>
      </div>
      <div className="debug-row">
        <span className="debug-label">Speed Band:</span>
        <span className="debug-value">{vehicleSpeed >= speedThreshold ? 'HIGH' : 'LOW'}</span>
      </div>
      <div className="debug-row">
        <span className="debug-label">Grid:</span>
        <span className="debug-value">{gridCols} cols × {rowHeight}px rows</span>
      </div>
      <div className="debug-row">
        <span className="debug-label">Visible Widgets:</span>
        <span className="debug-value">{visibleWidgets.length}</span>
      </div>
      
      <div className="debug-layout-widgets">
        {visibleWidgets.map(w => (
          <div key={w.id} className="debug-widget">
            <span>{w.id} ({w.type})</span>
            <span>pos: {w.position.x},{w.position.y} size: {w.position.w}×{w.position.h} priority: {w.priority}</span>
          </div>
        ))}
      </div>
    </div>
  );
}