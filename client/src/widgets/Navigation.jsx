import { useEffect, useRef } from 'react';

export default function Navigation({ vehicleSpeed }) {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    
    resize();
    window.addEventListener('resize', resize);
    
    const draw = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);
      
      // Grid
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.1)';
      ctx.lineWidth = 1;
      const gridSize = 40;
      for (let x = 0; x <= width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      
      // Route path
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(width * 0.1, height * 0.9);
      ctx.bezierCurveTo(
        width * 0.3, height * 0.2,
        width * 0.7, height * 0.2,
        width * 0.9, height * 0.1
      );
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Vehicle position along route
      progressRef.current = (progressRef.current + vehicleSpeed * 0.0005) % 1;
      const px = width * (0.1 + 0.8 * progressRef.current);
      const py = height * (0.9 - 0.8 * progressRef.current);
      
      // Vehicle marker
      ctx.fillStyle = '#60a5fa';
      ctx.shadowColor = '#60a5fa';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // Direction indicator
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(px, py - 12);
      ctx.lineTo(px - 6, py);
      ctx.lineTo(px + 6, py);
      ctx.closePath();
      ctx.fill();
      
      animationRef.current = requestAnimationFrame(draw);
    };
    
    animationRef.current = requestAnimationFrame(draw);
    
    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [vehicleSpeed]);

  return (
    <div className="widget">
      <div className="widget-header">
        <span className="widget-title">NAVIGATION</span>
      </div>
      <div className="widget-content">
        <canvas ref={canvasRef} className="map-canvas" style={{ width: '100%', height: '100%' }} />
        <div className="map-info">
          <span>Route: Highway A1 → Downtown</span>
          <span>ETA: {Math.max(5, Math.round(25 - vehicleSpeed * 0.2))} min</span>
          <span>Dist: {Math.max(2, (25 - vehicleSpeed * 0.2).toFixed(1))} km</span>
        </div>
      </div>
    </div>
  );
}