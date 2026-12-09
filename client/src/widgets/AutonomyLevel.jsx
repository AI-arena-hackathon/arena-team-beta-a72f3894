import { useMemo } from 'react';

const AUTONOMY_LEVELS = [
  { id: 0, label: 'L0', icon: '👤', desc: 'Manual - Driver controls all aspects' },
  { id: 1, label: 'L1', icon: '🎯', desc: 'Assisted - Adaptive cruise / lane keep' },
  { id: 2, label: 'L2', icon: '✋', desc: 'Partial - Hands-on supervised autonomy' },
  { id: 3, label: 'L3', icon: '👀', desc: 'Conditional - Eyes-off in specific conditions' },
  { id: 4, label: 'L4', icon: '🤖', desc: 'High - Driverless in geo-fenced areas' },
  { id: 5, label: 'L5', icon: '🚀', desc: 'Full - Universal driverless operation' },
];

const STATE_TO_AUTONOMY = {
  attentive: 2,
  distracted: 1,
  'hands-off': 3,
};

const AUTONOMY_DESCRIPTIONS = {
  0: 'Full manual control required. Driver responsible for all driving tasks.',
  1: 'Driver assistance active. System controls speed and steering; driver must supervise.',
  2: 'Partial automation engaged. System handles steering, acceleration, braking; driver must keep hands on wheel.',
  3: 'Conditional automation. System drives in mapped areas; driver must be ready to take over.',
  4: 'High automation. No driver attention needed in operational domain.',
  5: 'Full automation. Vehicle handles all driving tasks in all conditions.'
};

export default function AutonomyLevel({ vehicleSpeed, driverState }) {
  const currentLevel = useMemo(() => STATE_TO_AUTONOMY[driverState] || 2, [driverState]);
  
  return (
    <div className="widget">
      <div className="widget-header">
        <span className="widget-title">AUTONOMY LEVEL</span>
      </div>
      <div className="widget-content">
        <div className="autonomy-display">
          <div className="autonomy-levels">
            {AUTONOMY_LEVELS.map(level => (
              <div 
                key={level.id} 
                className={`autonomy-level ${level.id === currentLevel ? 'active' : ''}`}
              >
                <div className="autonomy-level-icon">{level.icon}</div>
                <span className="autonomy-level-label">{level.label}</span>
              </div>
            ))}
          </div>
          <div className="autonomy-description">
            {AUTONOMY_DESCRIPTIONS[currentLevel]}
          </div>
        </div>
      </div>
    </div>
  );
}