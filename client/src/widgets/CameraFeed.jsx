import { useEffect, useRef } from 'react';

const FACE_MESH_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16],
  [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 24], [24, 25], [25, 26], [26, 27],
  [28, 29], [29, 30], [30, 31], [31, 32], [32, 33], [33, 34], [34, 35], [35, 36],
  [37, 38], [38, 39], [39, 40], [40, 41], [41, 42], [42, 43], [43, 44], [44, 45], [45, 46],
  [0, 17], [16, 26], [17, 27], [27, 28], [36, 45], [45, 46], [46, 47], [47, 48], [48, 37],
  [31, 35], [32, 34], [39, 42], [40, 41]
];

export default function CameraFeed({ driverState }) {
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const timeRef = useRef(0);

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
      
      // Dark background
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
      
      // Simulated camera noise
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      for (let i = 0; i < 200; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        ctx.fillRect(x, y, 1, 1);
      }
      
      // Face mesh simulation
      const centerX = width / 2;
      const centerY = height / 2;
      const scale = Math.min(width, height) * 0.35;
      timeRef.current += 0.02;
      
      // Determine mesh color based on state
      let meshColor = '#22c55e';
      if (driverState === 'distracted') meshColor = '#f59e0b';
      if (driverState === 'hands-off') meshColor = '#ef4444';
      
      // Draw face mesh
      ctx.strokeStyle = meshColor;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.6;
      
      FACE_MESH_CONNECTIONS.forEach(([a, b]) => {
        const angleA = (a / 48) * Math.PI * 2 + timeRef.current * 0.1;
        const angleB = (b / 48) * Math.PI * 2 + timeRef.current * 0.1;
        const radiusA = scale * (0.3 + 0.4 * Math.sin(angleA * 2));
        const radiusB = scale * (0.3 + 0.4 * Math.sin(angleB * 2));
        
        const x1 = centerX + radiusA * Math.cos(angleA);
        const y1 = centerY + radiusA * Math.sin(angleA);
        const x2 = centerX + radiusB * Math.cos(angleB);
        const y2 = centerY + radiusB * Math.sin(angleB);
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
      
      ctx.globalAlpha = 1;
      
      // Face oval
      ctx.strokeStyle = meshColor;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.ellipse(centerX, centerY, scale * 0.6, scale * 0.75, 0, 0, Math.PI * 2);
      ctx.stroke();
      
      // Eyes
      const eyeOffsetX = scale * 0.22;
      const eyeOffsetY = scale * 0.15;
      const eyeSize = scale * 0.08;
      
      // Left eye
      ctx.beginPath();
      ctx.ellipse(centerX - eyeOffsetX, centerY - eyeOffsetY, eyeSize, eyeSize * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      
      // Right eye
      ctx.beginPath();
      ctx.ellipse(centerX + eyeOffsetX, centerY - eyeOffsetY, eyeSize, eyeSize * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      
      // Pupils - track based on state
      let pupilOffsetX = 0;
      let pupilOffsetY = 0;
      
      if (driverState === 'distracted') {
        pupilOffsetX = Math.sin(timeRef.current * 2) * eyeSize * 0.5;
        pupilOffsetY = Math.cos(timeRef.current * 1.5) * eyeSize * 0.3;
      } else if (driverState === 'hands-off') {
        pupilOffsetX = Math.sin(timeRef.current * 3) * eyeSize * 0.7;
        pupilOffsetY = Math.cos(timeRef.current * 2.5) * eyeSize * 0.5;
      }
      
      ctx.fillStyle = meshColor;
      ctx.globalAlpha = 0.9;
      
      // Left pupil
      ctx.beginPath();
      ctx.arc(centerX - eyeOffsetX + pupilOffsetX, centerY - eyeOffsetY + pupilOffsetY, eyeSize * 0.3, 0, Math.PI * 2);
      ctx.fill();
      
      // Right pupil
      ctx.beginPath();
      ctx.arc(centerX + eyeOffsetX + pupilOffsetX, centerY - eyeOffsetY + pupilOffsetY, eyeSize * 0.3, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.globalAlpha = 1;
      
      animationRef.current = requestAnimationFrame(draw);
    };
    
    animationRef.current = requestAnimationFrame(draw);
    
    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [driverState]);

  return (
    <div className="widget">
      <div className="widget-header">
        <span className="widget-title">DRIVER CAMERA</span>
      </div>
      <div className="widget-content">
        <div className="camera-container">
          <canvas ref={canvasRef} className="camera-feed" style={{ width: '100%', height: '100%' }} />
          <div className="camera-overlay">
            <div className="camera-status">
              <span className="camera-status-dot" />
              <span>LIVE - {driverState.toUpperCase()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}