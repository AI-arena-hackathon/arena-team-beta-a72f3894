import { useState, useEffect, useCallback } from 'react';
import GridLayout from './components/GridLayout';
import Speedometer from './widgets/Speedometer';
import Navigation from './widgets/Navigation';
import Alerts from './widgets/Alerts';
import CameraFeed from './widgets/CameraFeed';
import VehicleStatus from './widgets/VehicleStatus';
import AutonomyLevel from './widgets/AutonomyLevel';
import Header from './components/Header';
import LayoutDebug from './components/LayoutDebug';

const WIDGET_COMPONENTS = {
  speedometer: Speedometer,
  map: Navigation,
  alerts: Alerts,
  camera_feed: CameraFeed,
  vehicle_status: VehicleStatus,
  autonomy_level: AutonomyLevel
};

const MOCK_SPEEDS = [0, 15, 30, 45, 60, 75, 90, 60, 45, 30, 15, 0];
let speedIndex = 0;

function getMockSpeed() {
  const speed = MOCK_SPEEDS[speedIndex];
  speedIndex = (speedIndex + 1) % MOCK_SPEEDS.length;
  return speed;
}

export default function Dashboard() {
  const [layout, setLayout] = useState(null);
  const [driverState, setDriverState] = useState({ state: 'attentive', confidence: 0.9 });
  const [vehicleSpeed, setVehicleSpeed] = useState(0);
  const [speedThreshold] = useState(60);
  const [isConnected, setIsConnected] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualStateIndex, setManualStateIndex] = useState(0);
  const STATES = ['attentive', 'distracted', 'hands-off'];

  const fetchState = useCallback(async () => {
    try {
      const speed = manualMode ? vehicleSpeed : getMockSpeed();
      if (!manualMode) setVehicleSpeed(speed);
      
      const res = await fetch(`/api/state?speed=${speed}`);
      if (!res.ok) throw new Error('Failed to fetch state');
      const data = await res.json();
      
      setLayout(data.layout);
      setDriverState(data.driverState);
      setVehicleSpeed(data.vehicleSpeed);
      setIsConnected(true);
    } catch (err) {
      console.error('State fetch error:', err);
      setIsConnected(false);
    }
  }, [manualMode, vehicleSpeed]);

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 500);
    return () => clearInterval(interval);
  }, [fetchState]);

  const handleManualStateChange = async () => {
    const nextIndex = (manualStateIndex + 1) % STATES.length;
    const nextState = STATES[nextIndex];
    setManualStateIndex(nextIndex);
    
    try {
      await fetch('/api/state/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: nextState })
      });
    } catch (err) {
      console.error('Manual state change failed:', err);
    }
  };

  const handleSpeedChange = (newSpeed) => {
    setVehicleSpeed(newSpeed);
  };

  return (
    <div className="dashboard">
      <Header 
        driverState={driverState} 
        vehicleSpeed={vehicleSpeed}
        speedThreshold={speedThreshold}
        isConnected={isConnected}
        manualMode={manualMode}
        onToggleManual={() => setManualMode(!manualMode)}
        onManualStateChange={handleManualStateChange}
        onToggleDebug={() => setShowDebug(!showDebug)}
      />
      
      <main className="dashboard-main">
        {layout && (
          <GridLayout
            layout={layout}
            widgets={WIDGET_COMPONENTS}
            vehicleSpeed={vehicleSpeed}
            driverState={driverState.state}
            onSpeedChange={handleSpeedChange}
          />
        )}
        
        {showDebug && (
          <LayoutDebug
            layout={layout}
            driverState={driverState}
            vehicleSpeed={vehicleSpeed}
            speedThreshold={speedThreshold}
          />
        )}
      </main>
    </div>
  );
}