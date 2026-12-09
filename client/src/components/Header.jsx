export default function Header({ 
  driverState, 
  vehicleSpeed, 
  speedThreshold, 
  isConnected, 
  manualMode, 
  onToggleManual, 
  onManualStateChange, 
  onToggleDebug,
  showDebug
}) {
  return (
    <header className="dashboard-header">
      <div className="header-left">
        <div className="logo">
          <span className="logo-icon">🚗</span>
          Adaptive Edge Dashboard
        </div>
        <div className="status-indicators">
          <div className="status-item">
            <span className={`status-dot ${isConnected ? 'connected' : 'disconnected'}`} />
            <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
          </div>
          <div className="status-item">
            <span className={`status-dot ${driverState.state === 'attentive' ? 'connected' : driverState.state === 'distracted' ? 'disconnected' : 'disconnected'}`} />
            <span className={`driver-state-badge ${driverState.state}`}>
              {driverState.state.replace('-', ' ')}
              <span style={{ marginLeft: 8, opacity: 0.8 }}>({Math.round(driverState.confidence * 100)}%)</span>
            </span>
          </div>
        </div>
      </div>
      
      <div className="header-right">
        <div className="speed-display">
          <span className="speed-value">{vehicleSpeed}</span>
          <span className="speed-unit">km/h</span>
        </div>
        <div className="speed-threshold">
          Threshold: {speedThreshold} km/h
        </div>
        
        <button 
          className={`mode-toggle ${manualMode ? 'active' : ''}`}
          onClick={onToggleManual}
          aria-pressed={manualMode}
        >
          {manualMode ? '🎮 Manual' : '🤖 Auto'}
        </button>
        
        {manualMode && (
          <button 
            className="manual-state-btn"
            onClick={onManualStateChange}
            aria-label="Cycle driver state"
          >
            Next State
          </button>
        )}
        
        <button 
          className={`debug-toggle ${showDebug ? 'active' : ''}`}
          onClick={onToggleDebug}
          aria-pressed={showDebug}
        >
          🐛 Debug
        </button>
      </div>
    </header>
  );
}