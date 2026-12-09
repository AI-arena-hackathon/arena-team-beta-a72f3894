import { useMemo } from 'react';

const STATUS_ITEMS = [
  { key: 'battery', label: 'BATTERY', unit: '%', baseValue: 87, variance: 2 },
  { key: 'range', label: 'RANGE', unit: 'km', baseValue: 342, variance: 5 },
  { key: 'temp', label: 'MOTOR TEMP', unit: '°C', baseValue: 42, variance: 3 },
  { key: 'tire', label: 'TIRE PRESS', unit: 'bar', baseValue: 2.4, variance: 0.1 },
];

export default function VehicleStatus({ vehicleSpeed }) {
  const statusData = useMemo(() => {
    const speedFactor = vehicleSpeed / 100;
    return STATUS_ITEMS.map(item => {
      let value = item.baseValue;
      if (item.key === 'battery') {
        value -= speedFactor * 15 + Math.sin(Date.now() / 10000) * item.variance;
      } else if (item.key === 'range') {
        value -= speedFactor * 120 + Math.sin(Date.now() / 10000) * item.variance;
      } else if (item.key === 'temp') {
        value += speedFactor * 25 + Math.sin(Date.now() / 10000) * item.variance;
      } else if (item.key === 'tire') {
        value += Math.sin(Date.now() / 20000) * item.variance;
      }
      return { ...item, value: Math.max(0, value) };
    });
  }, [vehicleSpeed]);

  return (
    <div className="widget">
      <div className="widget-header">
        <span className="widget-title">VEHICLE STATUS</span>
      </div>
      <div className="widget-content">
        <div className="status-grid">
          {statusData.map(item => (
            <div key={item.key} className="status-card">
              <span className="status-card-label">{item.label}</span>
              <span className="status-card-value">
                {item.unit === 'bar' ? item.value.toFixed(1) : Math.round(item.value)}
                <span style={{ fontSize: '0.75rem', fontWeight: 400, color: '#64748b', marginLeft: 4 }}>{item.unit}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}