import { useMemo } from 'react';

const ALERT_TEMPLATES = {
  attentive: [
    { type: 'info', title: 'System Normal', message: 'All systems operating nominally' },
    { type: 'info', title: 'Route Updated', message: 'Traffic-free route calculated' },
  ],
  distracted: [
    { type: 'warning', title: 'Attention Required', message: 'Driver gaze deviation detected' },
    { type: 'warning', title: 'Lane Departure Risk', message: 'Vehicle drifting - corrective steering active' },
    { type: 'info', title: 'Haptic Feedback', message: 'Steering wheel vibration activated' },
  ],
  'hands-off': [
    { type: 'critical', title: 'HANDS OFF WHEEL', message: 'Immediate driver intervention required!' },
    { type: 'critical', title: 'Autonomy Override', message: 'Taking control - prepare to resume manual driving' },
    { type: 'warning', title: 'Audio Alert Active', message: 'Cabin warning tone engaged' },
  ]
};

function generateAlerts(state, speed) {
  const templates = ALERT_TEMPLATES[state] || ALERT_TEMPLATES.attentive;
  const now = new Date();
  
  return templates.map((t, i) => ({
    ...t,
    id: `${state}-${i}-${now.getTime()}`,
    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    speedContext: speed > 60 ? 'HIGH SPEED' : 'low speed'
  }));
}

export default function Alerts({ vehicleSpeed, driverState }) {
  const alerts = useMemo(() => generateAlerts(driverState, vehicleSpeed), [driverState, vehicleSpeed]);

  if (alerts.length === 0) {
    return (
      <div className="widget">
        <div className="widget-header">
          <span className="widget-title">ALERTS</span>
        </div>
        <div className="widget-content">
          <div className="alerts-list">
            <div className="no-alerts">No active alerts</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="widget">
      <div className="widget-header">
        <span className="widget-title">ALERTS</span>
        <span style={{ fontSize: '0.6875rem', color: '#64748b' }}>{alerts.length} active</span>
      </div>
      <div className="widget-content">
        <div className="alerts-list" role="log" aria-live="polite">
          {alerts.map(alert => (
            <div key={alert.id} className={`alert-item ${alert.type}`}>
              <div className="alert-icon">
                {alert.type === 'critical' ? '!' : alert.type === 'warning' ? '⚠' : 'ℹ'}
              </div>
              <div className="alert-content">
                <div className="alert-title">{alert.title}</div>
                <div className="alert-message">{alert.message}</div>
              </div>
              <div className="alert-time">{alert.time}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}