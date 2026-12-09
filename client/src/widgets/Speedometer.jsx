export default function Speedometer({ vehicleSpeed }) {
  return (
    <div className="widget speedometer">
      <div className="widget-header">
        <span className="widget-title">SPEED</span>
      </div>
      <div className="widget-content">
        <span className="speedometer-value">{vehicleSpeed}</span>
        <span className="speedometer-label">km/h</span>
      </div>
    </div>
  );
}