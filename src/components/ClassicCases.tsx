import React, { useState, useEffect, useRef, useMemo } from "react";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Activity, 
  Sparkles, 
  Compass, 
  ArrowUpRight, 
  Gauge, 
  Waves, 
  Boxes, 
  Zap,
  Info
} from "lucide-react";

interface ClassicCasesProps {
  onLoadField: (fx: string, fy: string, name: string) => void;
}

interface CaseDefinition {
  id: string;
  name: string;
  englishName: string;
  description: string;
  governingEquations: {
    fx: string;
    fy: string;
    div: string;
    curl: string;
  };
  details: string;
}

const CASES: CaseDefinition[] = [
  {
    id: "karman",
    name: "卡门涡街 (Kármán Vortex Street)",
    englishName: "Vortex Shedding Behind Cylinder",
    description: "当均匀流体绕过非流线型钝体（如圆柱）时，剪切层失稳并在圆柱后方两侧交替脱落方向相反、规则排列的涡旋列。",
    governingEquations: {
      fx: "1.0 - 0.5 * exp(-(x+1.5)^2-y^2) - 0.4 * y * sin(2*x - 3)",
      fy: "0.4 * (x+1.5) * exp(-(x+1.5)^2-y^2) + 0.3 * cos(2*x - 3)",
      div: "基于钝体剪切边界差分实测",
      curl: "交替振荡对称涡强: ±2.4 [周期振荡]"
    },
    details: "流体绕流中极其经典的不稳定涡脱落现象。脱落频率由无量纲数斯特劳哈尔数 (Strouhal Number) 控制，广泛应用于桥梁工程、海洋管线颤振及航空航天工程设计。"
  },
  {
    id: "cavity",
    name: "盖板驱动流 (Lid-Driven Cavity Flow)",
    englishName: "Shear-Driven Cavity Recirculation",
    description: "封闭正方形空腔内，底面和侧壁静止，顶盖以恒定速度沿切向水平向右运动，靠壁面粘性剪切力带动腔内流体作环流运动。",
    governingEquations: {
      fx: "1.5 * (y - 0.5) * (1.0 - x^2/9)",
      fy: "-1.5 * x * (1.0 - y^2/9)",
      div: "局部零膨胀 ∇·F = 0",
      curl: "中心主涡核强: ~3.0 (高剪切区)"
    },
    details: "计算流体力学 (CFD) 中最著名的标准验证算例。腔内会演化出居中的主环流大涡旋，并在高雷诺数下于底角演化出多个大小不一的次级微弱角涡。"
  },
  {
    id: "taylor",
    name: "泰勒-格林涡 (Taylor Green Vortex)",
    englishName: "Periodic Decaying Vortex Grid",
    description: "Navier-Stokes 方程在周期性边界条件下的经典解析解，表现为在空间呈棋盘格状规则交替排列的旋转涡旋胞。",
    governingEquations: {
      fx: "sin(x) * cos(y)",
      fy: "-cos(x) * sin(y)",
      div: "完美不可压缩场 ∇·F = 0",
      curl: "交替旋度棋盘: 2 * sin(x) * sin(y)"
    },
    details: "理论流体力学中研究涡旋相互作用、流体能量级联衰减和向湍流过渡的最基本物理模型，常被用作验证三维数值格式精度与守恒性的首选基准。"
  },
  {
    id: "cylinder",
    name: "圆柱无旋势流 (Potential Flow Past a Cylinder)",
    englishName: "Inviscid Irrotational Flow Around a Cylinder",
    description: "理想流体（无粘、无旋、不可压缩）均匀绕过二维无限长圆柱体的经典解析流场。其流线在前、后驻点分叉，在圆柱两侧收缩加速，压力和速度呈完美对称分布。",
    governingEquations: {
      fx: "U * (1 - R^2 * (x^2 - y^2) / (x^2 + y^2)^2)",
      fy: "-U * (2 * R^2 * x * y) / (x^2 + y^2)^2",
      div: "完美不可压缩 ∇·F = 0",
      curl: "完美无旋势流 ∇×F = 0"
    },
    details: "理论势流分析的奠基石，通过复变函数解析方法完美解决二维无界绕流。尽管实际高雷诺数流动（如卡门涡街算例）存在边界层分离，势流解依然是流体力学理论的核心参照。"
  }
];

export const ClassicCases: React.FC<ClassicCasesProps> = ({ onLoadField }) => {
  const [selectedCaseId, setSelectedCaseId] = useState<string>("karman");
  const [isPlaying, setIsPlaying] = useState(true);
  
  // Parameter sliders for physics tuning
  const [reynolds, setReynolds] = useState(150); // Karman Re
  const [sheddingFreq, setSheddingFreq] = useState(2.0); // Karman St frequency
  
  const [lidSpeed, setLidSpeed] = useState(3.0); // Cavity lid speed
  const [decayRate, setDecayRate] = useState(0.05); // Taylor decay rate
  
  const [cylinderR, setCylinderR] = useState(45); // Potential cylinder radius
  const [freeStreamU, setFreeStreamU] = useState(2.5); // Potential cylinder free stream speed
  
  // Ref for the canvases
  const canvasRefKarman = useRef<HTMLCanvasElement | null>(null);
  const canvasRefCavity = useRef<HTMLCanvasElement | null>(null);
  const canvasRefTaylor = useRef<HTMLCanvasElement | null>(null);
  const canvasRefCylinder = useRef<HTMLCanvasElement | null>(null);
  
  const currentCase = useMemo(() => {
    return CASES.find((c) => c.id === selectedCaseId) || CASES[0];
  }, [selectedCaseId]);

  // Handle Inject Formula to Sandbox
  const handleInject = () => {
    if (currentCase.id === "karman") {
      // Formulate a beautiful oscillating vortex street approximation
      // Strouhal shedding frequency affects the oscillation
      const freq = sheddingFreq.toFixed(1);
      onLoadField(
        `1.1 - 0.6*exp(-(x+1.5)^2-y^2) - 0.4*y*sin(2.5*x - ${freq}*t)`,
        `0.4*(x+1.5)*exp(-(x+1.5)^2-y^2) + 0.3*cos(2.5*x - ${freq}*t)`,
        "卡门绕流振荡场 (Kármán Street)"
      );
    } else if (currentCase.id === "cavity") {
      const scale = (lidSpeed / 2.0).toFixed(2);
      onLoadField(
        `${scale} * (y - 0.2) * (1.0 - x^2/12)`,
        `-0.6 * x`,
        "盖板驱动剪切空腔场 (Cavity Flow)"
      );
    } else if (currentCase.id === "cylinder") {
      const uInf = freeStreamU.toFixed(1);
      const rVal = (cylinderR / 15).toFixed(1); // normalized radius value for equations
      onLoadField(
        `${uInf} * (1 - (${rVal}^2 * (x^2 - y^2)) / (x^2 + y^2 + 0.01)^2)`,
        `-${uInf} * (2 * ${rVal}^2 * x * y) / (x^2 + y^2 + 0.01)^2`,
        "圆柱无旋势场 (Potential Flow Around Cylinder)"
      );
    } else {
      onLoadField(
        "sin(x) * cos(y)",
        "-cos(x) * sin(y)",
        "经典泰勒-格林涡胞 (Taylor-Green Vortex)"
      );
    }
  };

  // --- KARMAN VORTEX STREET CANVAS SIMULATION ---
  useEffect(() => {
    if (selectedCaseId !== "karman" || !canvasRefKarman.current) return;
    const canvas = canvasRefKarman.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let t = 0;
    
    // Create particles
    const numParticles = 120;
    const particles: Array<{ x: number; y: number; age: number; speed: number; id: number }> = [];
    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        age: Math.random() * 200,
        speed: 1 + Math.random() * 1.5,
        id: i
      });
    }

    const draw = () => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.2)"; // Dark cosmic trail background
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Obstacle (Cylinder)
      const cx = 90;
      const cy = canvas.height / 2;
      const radius = 24;
      
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#475569";
      ctx.fill();
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Draw wake separation lines
      ctx.beginPath();
      ctx.moveTo(cx, cy - radius);
      ctx.bezierCurveTo(cx + 40, cy - 35, cx + 80, cy - 10, cx + 120, cy - 15);
      ctx.strokeStyle = "rgba(108, 179, 250, 0.2)";
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + radius);
      ctx.bezierCurveTo(cx + 40, cy + 35, cx + 80, cy + 10, cx + 120, cy + 15);
      ctx.stroke();
      ctx.setLineDash([]);

      // Wave physics parameters based on Reynolds & Frequency
      const waveFreq = sheddingFreq * 0.05;
      const waveAmp = 18 + (reynolds / 40);
      const flowSpeed = 2.5 + (reynolds / 200);

      // Update and Draw Particles
      particles.forEach((p) => {
        if (isPlaying) {
          p.x += p.speed * flowSpeed;
          p.age += 1;

          // If particle goes off right or ages out, re-spawn on the left
          if (p.x > canvas.width || p.age > 200) {
            p.x = 0;
            p.y = Math.random() * canvas.height;
            p.age = 0;
          }

          // Compute vortex street disturbance downstream of the cylinder
          if (p.x > cx - 10) {
            const distToCylinder = p.x - cx;
            // Decay envelop of disturbance
            const envelope = Math.min(1.0, distToCylinder / 120) * Math.exp(-distToCylinder / 380);
            
            // Alternating Karman vortex pattern
            const waveY = Math.sin(p.x * 0.035 - t * waveFreq) * waveAmp * envelope;
            
            // Apply y displacement
            p.y += (cy + waveY - p.y) * 0.08;
            
            // Small rotational swirl around vortex centers
            const vortexSpacing = 95;
            const nearestVortexX = Math.round((p.x - cx - t * 1.2) / vortexSpacing) * vortexSpacing + cx + t * 1.2;
            const dx = p.x - nearestVortexX;
            if (Math.abs(dx) < 35) {
              const sign = Math.sin(nearestVortexX * 0.035) > 0 ? 1 : -1;
              const swirlStrength = (35 - Math.abs(dx)) * 0.12 * sign;
              p.y += swirlStrength;
            }
          } else {
            // Flow around cylinder upstream
            const dx = p.x - cx;
            const dy = p.y - cy;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < radius + 15) {
              // Push particles outward
              const force = (radius + 15 - dist) * 0.15;
              p.y += dy > 0 ? force : -force;
            }
          }
        }

        // Draw particle with speed-based color gradients (Teal to Cyan)
        const speedRatio = Math.min(1, p.speed / 2.5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${170 + speedRatio * 40}, 90%, 65%, ${0.35 + (1 - p.age/200) * 0.65})`;
        ctx.fill();
      });

      // Draw alternating vortices as glowing hubs
      const spacing = 110;
      const startVortexX = cx + 50 + ((t * 1.2) % spacing);
      for (let vx = startVortexX; vx < canvas.width; vx += spacing) {
        const offsetIdx = Math.round((vx - cx) / spacing);
        const sign = offsetIdx % 2 === 0 ? 1 : -1;
        const vy = cy + Math.sin(vx * 0.035) * waveAmp * 0.5 * sign;

        ctx.beginPath();
        ctx.arc(vx, vy, 12, 0, Math.PI * 2);
        ctx.fillStyle = sign > 0 ? "rgba(244, 63, 94, 0.08)" : "rgba(14, 165, 233, 0.08)";
        ctx.fill();
        ctx.strokeStyle = sign > 0 ? "rgba(244, 63, 94, 0.35)" : "rgba(14, 165, 233, 0.35)";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Draw spiral core indicator
        ctx.beginPath();
        ctx.arc(vx, vy, 2, 0, Math.PI * 2);
        ctx.fillStyle = sign > 0 ? "#f43f5e" : "#0ea5e9";
        ctx.fill();
      }

      if (isPlaying) {
        t += 1;
      }
      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [selectedCaseId, isPlaying, reynolds, sheddingFreq]);

  // --- LID-DRIVEN CAVITY CANVAS SIMULATION ---
  useEffect(() => {
    if (selectedCaseId !== "cavity" || !canvasRefCavity.current) return;
    const canvas = canvasRefCavity.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let t = 0;

    // Create particles trapped in cavity
    const numParticles = 160;
    const particles: Array<{ x: number; y: number; speed: number; theta: number; r: number }> = [];
    
    // Cavity dimensions
    const pad = 20;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2 + 10;

    for (let i = 0; i < numParticles; i++) {
      // Pick random positions inside cavity
      particles.push({
        x: pad + Math.random() * w,
        y: pad + Math.random() * h,
        speed: 0.5 + Math.random() * 1.5,
        theta: Math.random() * Math.PI * 2,
        r: Math.random() * (w / 2)
      });
    }

    const draw = () => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw boundary wall
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 3;
      ctx.strokeRect(pad, pad, w, h);

      // Draw Moving Lid Indicator on the top
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pad, pad);
      ctx.lineTo(pad + w, pad);
      ctx.stroke();

      // Top arrow
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.moveTo(pad + w - 10, pad - 6);
      ctx.lineTo(pad + w, pad);
      ctx.lineTo(pad + w - 10, pad + 6);
      ctx.fill();

      // Lid label text
      ctx.font = "bold 9px monospace";
      ctx.fillStyle = "#f43f5e";
      ctx.fillText(`MOVING LID (U0 = ${lidSpeed.toFixed(1)} m/s)`, pad + 15, pad - 6);

      // Shift primary vortex center based on lidSpeed (higher speed shifts vortex center right/up slightly)
      const centerX = cx + (lidSpeed * 5);
      const centerY = cy - (lidSpeed * 2);

      // Draw primary vortex center indicator
      ctx.beginPath();
      ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(108, 179, 250, 0.2)";
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Update particles
      particles.forEach((p) => {
        if (isPlaying) {
          // Circular recirculating stream functions centered at vortex center
          const dx = p.x - centerX;
          const dy = p.y - centerY;
          const r = Math.sqrt(dx*dx + dy*dy);
          
          // Tangential recirculating velocity
          // V_theta depends on distance from center (vortex profile)
          // Near boundary it slows down due to wall friction (viscous boundary layers)
          const maxRadius = w / 2;
          const speedFactor = lidSpeed * p.speed * 0.8;
          const vTheta = speedFactor * Math.sin((r / maxRadius) * Math.PI) * (1.2 - r / maxRadius);
          
          // Clockwise rotation
          const theta = Math.atan2(dy, dx) + (vTheta / (r + 5));
          
          // Update particle coordinate
          p.x = centerX + Math.cos(theta) * r;
          p.y = centerY + Math.sin(theta) * r;

          // Boundary friction correction & clamping
          if (p.x < pad + 3) { p.x = pad + 3; p.y += 1; }
          if (p.x > pad + w - 3) { p.x = pad + w - 3; p.y -= 1; }
          if (p.y < pad + 3) { p.y = pad + 3; p.x += 1.5; }
          if (p.y > pad + h - 3) { p.y = pad + h - 3; p.x -= 1.5; }

          // Occasional random drift to simulate secondary eddies
          if (Math.random() < 0.01) {
            p.x += (Math.random() - 0.5) * 8;
            p.y += (Math.random() - 0.5) * 8;
          }
        }

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(45, 212, 191, 0.8)"; // Teal particles
        ctx.fill();
      });

      // Draw secondary corner eddies (Bottom left, bottom right)
      ctx.beginPath();
      ctx.arc(pad + 15, pad + h - 15, 8, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(100, 116, 139, 0.15)";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pad + w - 15, pad + h - 15, 8, 0, Math.PI * 2);
      ctx.stroke();

      if (isPlaying) {
        t += 1;
      }
      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [selectedCaseId, isPlaying, lidSpeed]);

  // --- TAYLOR-GREEN CANVAS SIMULATION ---
  useEffect(() => {
    if (selectedCaseId !== "taylor" || !canvasRefTaylor.current) return;
    const canvas = canvasRefTaylor.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let t = 0;
    
    // Grid cells parameters (2x2 rotating cells)
    const cellSize = canvas.width / 2;

    const numParticles = 160;
    const particles: Array<{ x: number; y: number; speed: number; life: number }> = [];
    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        speed: 0.8 + Math.random() * 1.2,
        life: Math.random() * 150
      });
    }

    const draw = () => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Energy Decay Factor based on decayRate and time
      const energy = Math.max(0.1, Math.exp(-t * decayRate * 0.015));

      // Draw checkerboard cells boundaries
      ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cellSize, 0); ctx.lineTo(cellSize, canvas.height);
      ctx.moveTo(0, cellSize); ctx.lineTo(canvas.width, cellSize);
      ctx.stroke();

      // Label rotation directions in cells
      ctx.font = "9px monospace";
      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      ctx.fillText("↺ CCW CELL", 15, 20);
      ctx.fillText("↻ CW CELL", cellSize + 15, 20);
      ctx.fillText("↻ CW CELL", 15, cellSize + 20);
      ctx.fillText("↺ CCW CELL", cellSize + 15, cellSize + 20);

      // Update particles
      particles.forEach((p) => {
        if (isPlaying) {
          p.life += 1;
          
          // Analytical Taylor-Green Vector values
          // Rescale x, y to range [0, 2*PI] for period representation
          const rx = (p.x / canvas.width) * Math.PI * 2;
          const ry = (p.y / canvas.height) * Math.PI * 2;

          const vx = Math.sin(rx) * Math.cos(ry) * energy * p.speed * 1.8;
          const vy = -Math.cos(rx) * Math.sin(ry) * energy * p.speed * 1.8;

          p.x += vx;
          p.y += vy;

          // Out of bounds check
          if (p.x < 0 || p.x > canvas.width || p.y < 0 || p.y > canvas.height || p.life > 150) {
            p.x = Math.random() * canvas.width;
            p.y = Math.random() * canvas.height;
            p.life = 0;
          }
        }

        // Draw particle
        const ratio = p.life / 150;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        
        // Gradient color from vibrant violet-pink to emerald based on energy decay
        ctx.fillStyle = `hsla(${270 - energy * 110}, 90%, 65%, ${0.3 + (1-ratio)*0.7})`;
        ctx.fill();
      });

      // Energy tracker text
      ctx.font = "bold 10px monospace";
      ctx.fillStyle = "#14b8a6";
      ctx.fillText(`KINETIC ENERGY (E/E0): ${(energy * 100).toFixed(1)}%`, 15, canvas.height - 15);
      
      // Energy gauge bar
      ctx.fillStyle = "rgba(148, 163, 184, 0.15)";
      ctx.fillRect(15, canvas.height - 10, canvas.width - 30, 4);
      ctx.fillStyle = "#14b8a6";
      ctx.fillRect(15, canvas.height - 10, (canvas.width - 30) * energy, 4);

      if (isPlaying) {
        t += 1;
      }
      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [selectedCaseId, isPlaying, decayRate]);

  // --- POTENTIAL FLOW PAST CYLINDER CANVAS SIMULATION ---
  useEffect(() => {
    if (selectedCaseId !== "cylinder" || !canvasRefCylinder.current) return;
    const canvas = canvasRefCylinder.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let t = 0;

    const numParticles = 180;
    const particles: Array<{ x: number; y: number; speed: number; age: number }> = [];
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    // Initialize particles across the canvas width (starting from left to middle/right)
    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        speed: 0.8 + Math.random() * 0.6,
        age: Math.random() * 150
      });
    }

    const draw = () => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw cylinder solid core
      ctx.save();
      // Draw cylinder body
      ctx.beginPath();
      ctx.arc(cx, cy, cylinderR, 0, Math.PI * 2);
      
      // Radial gradient for 3D sphere look
      const grad = ctx.createRadialGradient(cx - cylinderR*0.3, cy - cylinderR*0.3, cylinderR * 0.1, cx, cy, cylinderR);
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(0.4, "#0284c7");
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.fill();

      // Outer glowing edge
      ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Draw Stagnation Points Label
      ctx.font = "8.5px monospace";
      ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
      ctx.fillText("驻点 (Stagnation Point)", cx - cylinderR - 95, cy + 3);
      ctx.fillText("驻点 (Stagnation Point)", cx + cylinderR + 10, cy + 3);

      // Highlight stagnation points with small circles
      ctx.beginPath();
      ctx.arc(cx - cylinderR, cy, 4, 0, Math.PI * 2);
      ctx.arc(cx + cylinderR, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#38bdf8";
      ctx.fill();

      // Update particles
      particles.forEach((p) => {
        if (isPlaying) {
          p.age += 1;
          
          // Compute position relative to cylinder center
          const x = p.x - cx;
          const y = p.y - cy;
          const rSq = x * x + y * y;
          const r = Math.sqrt(rSq) || 0.1;

          // Potential flow past cylinder equations:
          // u = U * (1 - R^2 * (x^2 - y^2) / r^4)
          // v = -U * (2 * R^2 * x * y) / r^4
          let u = freeStreamU;
          let v = 0;

          if (rSq > cylinderR * cylinderR) {
            const r2 = cylinderR * cylinderR;
            u = freeStreamU * (1 - (r2 * (x*x - y*y)) / (rSq * rSq));
            v = -freeStreamU * ((2 * r2 * x * y) / (rSq * rSq));
          } else {
            // inside cylinder, repel or push out smoothly
            const angle = Math.atan2(y, x);
            p.x = cx + Math.cos(angle) * (cylinderR + 2);
            p.y = cy + Math.sin(angle) * (cylinderR + 2);
            p.age = 0;
            return;
          }

          p.x += u * p.speed * 2.2;
          p.y += v * p.speed * 2.2;

          // Re-spawn if particle gets too far right, goes off screen, or gets inside cylinder
          const checkRSq = (p.x - cx)*(p.x - cx) + (p.y - cy)*(p.y - cy);
          if (p.x > canvas.width + 10 || p.y < -10 || p.y > canvas.height + 10 || checkRSq < cylinderR * cylinderR || p.age > 150) {
            p.x = -10;
            p.y = Math.random() * canvas.height;
            p.age = 0;
            p.speed = 0.8 + Math.random() * 0.6;
          }
        }

        // Color based on local speed (speed is higher on top/bottom, stagnation on sides)
        const x = p.x - cx;
        const y = p.y - cy;
        const rSq = x * x + y * y;
        let speedFactor = 1.0;
        if (rSq > cylinderR * cylinderR) {
          const r2 = cylinderR * cylinderR;
          const u = freeStreamU * (1 - (r2 * (x*x - y*y)) / (rSq * rSq));
          const v = -freeStreamU * ((2 * r2 * x * y) / (rSq * rSq));
          const actualSpeed = Math.sqrt(u*u + v*v);
          speedFactor = actualSpeed / (freeStreamU * 1.5);
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        // speedFactor goes from near 0 (stagnation) to ~1.3 (top/bottom acceleration)
        ctx.fillStyle = `hsla(${200 + speedFactor * 40}, 95%, 65%, ${0.35 + (1 - p.age/150) * 0.65})`;
        ctx.fill();
      });

      if (isPlaying) {
        t += 1;
      }
      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [selectedCaseId, isPlaying, cylinderR, freeStreamU]);

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm flex flex-col gap-6" id="classic-cases-workspace">
      
      {/* Tab Header Description */}
      <div className="flex flex-col gap-1.5 border-b border-stone-100 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-800">
            <Waves className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-medium tracking-tight font-sans text-stone-800">
              07. 经典物理流场案例与动画演示 (Classic CFD Benchmarks)
            </h2>
          </div>
          <span className="text-[10px] bg-teal-50 text-teal-700 border border-teal-100 px-2 py-0.5 rounded font-mono font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            VORTEX SIMULATOR
          </span>
        </div>
        <p className="text-xs text-stone-500 font-sans">
          深度剖析流体力学中最著名的四大数理解析/数值仿真算例。配备高精度粒子追踪微元动画，支持物理参数动态反演调谐。
        </p>
      </div>

      {/* Grid structure */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Selector list & Equations details (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold">
            选择流体力学经典基准 (Select Benchmark)
          </span>

          <div className="flex flex-col gap-2.5">
            {CASES.map((c) => {
              const isSelected = selectedCaseId === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCaseId(c.id);
                  }}
                  className={`p-3.5 rounded-xl text-left border transition-all duration-200 relative overflow-hidden group cursor-pointer ${
                    isSelected
                      ? "bg-slate-900 border-slate-900 text-white shadow-md"
                      : "bg-stone-50 border-stone-200 hover:border-stone-300 hover:bg-stone-100/60 text-stone-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs font-sans tracking-tight">
                      {c.name}
                    </span>
                    <ArrowUpRight className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${isSelected ? "text-teal-400" : "text-stone-400"}`} />
                  </div>
                  <span className={`text-[10px] block font-mono mt-0.5 opacity-60`}>
                    {c.englishName}
                  </span>
                  <p className={`text-[11px] mt-2 leading-relaxed ${isSelected ? "text-slate-300" : "text-stone-500"}`}>
                    {c.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Load to Main Sandbox button */}
          <div className="bg-teal-50 border border-teal-100 p-4 rounded-xl flex flex-col gap-3 mt-1">
            <div className="flex items-start gap-2">
              <Zap className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div className="text-xs font-sans">
                <span className="font-bold text-teal-950">沙盘数据联动机制:</span>
                <p className="text-teal-800 text-[11px] mt-0.5 leading-relaxed">
                  点击下方按钮可将该案例的偏微分偏导控制方程一键注入到左侧的主矢量沙盘中，以便利用高分辨率 Quiver 网格、自由粒子、定理积分进行全功能测量。
                </p>
              </div>
            </div>
            
            <button
              onClick={handleInject}
              className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-xs py-2 px-3 rounded-lg font-bold font-sans transition shadow cursor-pointer"
            >
              <Boxes className="w-4 h-4" />
              一键载入该控制方程至主沙盘
            </button>
          </div>
        </div>

        {/* Right Column: Dynamic active canvas & interactive stats parameters (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-5 border border-stone-200 p-5 rounded-xl bg-stone-50/20">
          
          {/* Canvas Wrapper */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] text-stone-500 font-sans font-bold flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-indigo-500 animate-pulse" />
                高分辨率粒子追踪流线动态演示 (Live Flow Visualization)
              </span>

              {/* Play / Pause button */}
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="flex items-center gap-1 bg-white border border-stone-250 hover:bg-stone-50 px-3 py-1 rounded text-[11px] font-semibold text-stone-700 transition cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3 h-3 text-amber-600 fill-amber-600" />
                    <span>暂停动画</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 text-emerald-600 fill-emerald-600" />
                    <span>播放动画</span>
                  </>
                )}
              </button>
            </div>

            {/* Simulated Active Canvas Box */}
            <div className="w-full aspect-[4/3] max-w-[500px] mx-auto bg-slate-950 rounded-xl overflow-hidden shadow-lg border border-slate-800 relative flex items-center justify-center">
              {selectedCaseId === "karman" && (
                <canvas 
                  ref={canvasRefKarman} 
                  width={460} 
                  height={320}
                  className="w-full h-full object-cover"
                />
              )}
              {selectedCaseId === "cavity" && (
                <canvas 
                  ref={canvasRefCavity} 
                  width={460} 
                  height={320}
                  className="w-full h-full object-cover"
                />
              )}
              {selectedCaseId === "taylor" && (
                <canvas 
                  ref={canvasRefTaylor} 
                  width={460} 
                  height={320}
                  className="w-full h-full object-cover"
                />
              )}
              {selectedCaseId === "cylinder" && (
                <canvas 
                  ref={canvasRefCylinder} 
                  width={460} 
                  height={320}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>

          {/* Case Parameter Tuning sliders */}
          <div className="bg-white border border-stone-200 p-4 rounded-xl flex flex-col gap-4 text-xs font-sans shadow-sm">
            <div className="font-bold text-stone-700 flex items-center gap-1 border-b border-stone-100 pb-2">
              <Gauge className="w-3.5 h-3.5 text-cyan-600" />
              <span>仿真物理参数反演调谐 (Physics Parameter Tuning)</span>
            </div>

            {selectedCaseId === "karman" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between font-medium">
                    <span className="text-stone-500">雷诺数 Reynolds (Re):</span>
                    <span className="font-mono font-bold text-cyan-700">{reynolds}</span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="300"
                    value={reynolds}
                    onChange={(e) => setReynolds(Number(e.target.value))}
                    className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                  />
                  <span className="text-[10px] text-stone-400">
                    控制惯性力与粘性力之比。高 Re 下脱落周期增强，涡核尺度扩大。
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between font-medium">
                    <span className="text-stone-500">涡脱落斯特劳哈尔数 (St):</span>
                    <span className="font-mono font-bold text-cyan-700">{sheddingFreq.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="4.0"
                    step="0.2"
                    value={sheddingFreq}
                    onChange={(e) => setSheddingFreq(Number(e.target.value))}
                    className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                  />
                  <span className="text-[10px] text-stone-400">
                    控制涡旋的周期性脱落频率，增加该值将加快涡流交替产生周期。
                  </span>
                </div>
              </div>
            )}

            {selectedCaseId === "cavity" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between font-medium">
                    <span className="text-stone-500">顶盖驱动速度 (U0):</span>
                    <span className="font-mono font-bold text-cyan-700">{lidSpeed.toFixed(1)} m/s</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="6.0"
                    step="0.2"
                    value={lidSpeed}
                    onChange={(e) => setLidSpeed(Number(e.target.value))}
                    className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                  />
                  <span className="text-[10px] text-stone-400">
                    顶盖剪切驱动流速度。速度越高，主回流环量强度越强，涡核中心越右移。
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 justify-center">
                  <div className="bg-slate-50 border border-slate-100 p-2.5 rounded text-[10.5px] leading-relaxed text-stone-500">
                    <span className="font-semibold text-stone-700">💡 流态科普:</span>
                    {" "}在真实高 Re (如 Re &gt; 1000) 下，底角处会出现二次逆向涡旋 (Secondary Eddies)。
                  </div>
                </div>
              </div>
            )}

            {selectedCaseId === "taylor" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between font-medium">
                    <span className="text-stone-500">动能衰减粘度 (Viscous Decay):</span>
                    <span className="font-mono font-bold text-cyan-700">{decayRate.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.005"
                    max="0.150"
                    step="0.005"
                    value={decayRate}
                    onChange={(e) => setDecayRate(Number(e.target.value))}
                    className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                  />
                  <span className="text-[10px] text-stone-400">
                    控制由于粘性剪切耗散引起的系统动能指数衰减速率。
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 justify-center">
                  <div className="bg-slate-50 border border-slate-100 p-2.5 rounded text-[10.5px] leading-relaxed text-stone-500">
                    <span className="font-semibold text-stone-700">💡 衰减规律:</span>
                    {" "}系统动能按照 E(t) = E₀ · e^(-2νt) 指数规律不可逆单调衰减。
                  </div>
                </div>
              </div>
            )}

            {selectedCaseId === "cylinder" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between font-medium">
                    <span className="text-stone-500">阻流圆柱半径 (Cylinder Radius R):</span>
                    <span className="font-mono font-bold text-cyan-700">{cylinderR} px</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="90"
                    value={cylinderR}
                    onChange={(e) => setCylinderR(Number(e.target.value))}
                    className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                  />
                  <span className="text-[10px] text-stone-400">
                    阻流体的物理半径。半径越大，势流线绕流弯曲变形越剧烈。
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between font-medium">
                    <span className="text-stone-500">来流风速/流速 (Free-stream Speed U):</span>
                    <span className="font-mono font-bold text-cyan-700">{freeStreamU.toFixed(1)} m/s</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="5.0"
                    step="0.2"
                    value={freeStreamU}
                    onChange={(e) => setFreeStreamU(Number(e.target.value))}
                    className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                  />
                  <span className="text-[10px] text-stone-400">
                    无穷远处的均匀流入速度，控制整体绕流的速度比例和粒子流过速度。
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Academic analysis formulas card */}
          <div className="bg-stone-100 p-4 rounded-xl border border-stone-200 flex flex-col gap-3 font-sans text-xs">
            <span className="font-bold text-stone-800 flex items-center gap-1">
              <Compass className="w-4 h-4 text-teal-600" />
              <span>算例数学算子解析 (Governing Navier-Stokes Exact Values)</span>
            </span>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[11px] font-mono">
              <div className="bg-white p-2.5 rounded border border-stone-200 flex flex-col gap-1">
                <span className="text-stone-400 text-[10px] font-sans font-semibold">X向流速控制 Fx(x,y):</span>
                <span className="text-stone-800 font-bold break-all select-all">{currentCase.governingEquations.fx}</span>
              </div>

              <div className="bg-white p-2.5 rounded border border-stone-200 flex flex-col gap-1">
                <span className="text-stone-400 text-[10px] font-sans font-semibold">Y向流速控制 Fy(x,y):</span>
                <span className="text-stone-800 font-bold break-all select-all">{currentCase.governingEquations.fy}</span>
              </div>

              <div className="bg-white p-2.5 rounded border border-stone-200 flex flex-col gap-1">
                <span className="text-stone-400 text-[10px] font-sans font-semibold">流场微元散度 (Divergence ∇·F):</span>
                <span className="text-rose-600 font-bold">{currentCase.governingEquations.div}</span>
              </div>

              <div className="bg-white p-2.5 rounded border border-stone-200 flex flex-col gap-1">
                <span className="text-stone-400 text-[10px] font-sans font-semibold">流场微元涡旋度 (Curl (∇×F)_z):</span>
                <span className="text-indigo-600 font-bold">{currentCase.governingEquations.curl}</span>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200/50 p-2.5 rounded text-[10px] leading-relaxed text-stone-600 flex gap-1.5">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="font-sans">
                {currentCase.details}
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
