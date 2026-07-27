import React, { useRef, useEffect, useState } from "react";
import { Particle, ProbeData, SelectionRegion } from "../types";
import { evaluateFieldDynamics } from "../utils/mathEvaluator";
import { Sliders, Eye, Wind, Zap, Layers, Palette, Grid } from "lucide-react";

const COLORMAPS = {
  viridis: [
    [68, 1, 84],     // purple
    [59, 82, 139],   // blue
    [33, 145, 140],  // teal
    [94, 201, 98],   // green
    [253, 231, 37]   // yellow
  ],
  inferno: [
    [0, 0, 4],       // dark purple/black
    [87, 16, 110],   // purple
    [187, 55, 84],   // crimson
    [249, 142, 9],   // orange
    [252, 253, 191]  // pale yellow
  ],
  magma: [
    [0, 0, 4],       // dark magenta/black
    [81, 18, 124],   // dark violet
    [182, 54, 121],  // pinkish magenta
    [251, 136, 97],  // light orange
    [252, 253, 191]  // pale yellow
  ],
  plasma: [
    [13, 8, 135],    // dark blue
    [126, 3, 168],   // violet
    [204, 71, 120],  // magenta
    [248, 149, 64],  // orange
    [240, 249, 33]   // neon yellow
  ],
  rainbow: [
    [0, 0, 255],     // blue
    [0, 255, 255],   // cyan
    [0, 255, 0],     // green
    [255, 255, 0],   // yellow
    [255, 0, 0]      // red
  ],
  warm: [
    [13, 148, 136], // deep teal
    [234, 113, 46], // vibrant orange
    [220, 38, 38]   // crimson red
  ]
};

interface VectorFieldCanvasProps {
  evalFx: (x: number, y: number) => number;
  evalFy: (x: number, y: number) => number;
  onProbeUpdate: (data: ProbeData | null) => void;
  selection: SelectionRegion;
  setSelection: React.Dispatch<React.SetStateAction<SelectionRegion>>;
  particleColor: string;
  arrowColor: string;
  showArrows: boolean;
  showParticles: boolean;
  particleSpeed: number;
  viscosity: number;
}

export const VectorFieldCanvas: React.FC<VectorFieldCanvasProps> = ({
  evalFx,
  evalFy,
  onProbeUpdate,
  selection,
  setSelection,
  particleColor,
  arrowColor,
  showArrows,
  showParticles,
  particleSpeed,
  viscosity,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [mousePos, setMousePos] = useState<{ px: number; py: number } | null>(null);
  const [isDrawingSelection, setIsDrawingSelection] = useState(false);
  const [dragStart, setDragStart] = useState<{ px: number; py: number } | null>(null);
  const [probe, setProbe] = useState<ProbeData | null>(null);
  const [balloonWobble, setBalloonWobble] = useState(0);

  // Streamline customization local states (for premium interactive flow analysis)
  const [streamlineMode, setStreamlineMode] = useState<"streamlines" | "dots" | "none">("streamlines");
  const [streamlineDensity, setStreamlineDensity] = useState<"low" | "medium" | "high">("medium");
  const [trailLength, setTrailLength] = useState<number>(12);
  const [colorMode, setColorMode] = useState<"theme" | "velocity">("theme");
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [colormap, setColormap] = useState<"viridis" | "inferno" | "magma" | "plasma" | "rainbow" | "warm">("viridis");
  const [colorArrowsBySpeed, setColorArrowsBySpeed] = useState<boolean>(true);
  const [maxSpeedScale, setMaxSpeedScale] = useState<number>(3.0);
  const [trailMode, setTrailMode] = useState<"classic" | "phosphor">("classic");
  const [phosphorFade, setPhosphorFade] = useState<number>(0.08);

  // Pressure gradient scalar field states
  const [showPressureHeatmap, setShowPressureHeatmap] = useState<boolean>(false);
  const [heatmapType, setHeatmapType] = useState<"pressure" | "gradP">("pressure");
  const [heatmapOpacity, setHeatmapOpacity] = useState<number>(0.35);

  // Line Integral Convolution (LIC) states and refs
  const [showLIC, setShowLIC] = useState<boolean>(false);
  const [licLength, setLicLength] = useState<number>(10);
  const [licOpacity, setLicOpacity] = useState<number>(0.65);
  const [licContrast, setLicContrast] = useState<number>(1.2);
  const [licAnimate, setLicAnimate] = useState<boolean>(true);
  const [licSpeed, setLicSpeed] = useState<number>(1.5);
  const [licColorMode, setLicColorMode] = useState<"gray" | "colormap" | "neon">("colormap");
  const [showGridlines, setShowGridlines] = useState<boolean>(true);

  const licNoiseRef = useRef<Float32Array | null>(null);
  const licCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const LIC_SIZE = 120; // grid size for real-time performance

  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Field coordinate mapping constants
  const FIELD_SIZE = 6.0; // From -3.0 to 3.0 in both axes
  const [dimensions, setDimensions] = useState({ width: 500, height: 500 });

  const { width, height } = dimensions;

  // Initialize or resize offscreen trail canvas
  useEffect(() => {
    if (!width || !height) return;
    if (!trailCanvasRef.current) {
      trailCanvasRef.current = document.createElement("canvas");
    }
    trailCanvasRef.current.width = width;
    trailCanvasRef.current.height = height;
    const ctx = trailCanvasRef.current.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, width, height);
  }, [width, height, trailMode, colormap, colorMode]);

  // Handle Resize using ResizeObserver as instructed in standard guidelines
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      // Maintain square aspect ratio for math field sanity
      const size = Math.max(300, Math.min(width, height || width, 600));
      setDimensions({ width: size, height: size });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const scale = width / FIELD_SIZE; // pixels per field unit

  // Coordinate Conversion
  const toFieldCoords = (px: number, py: number) => {
    const x = (px - width / 2) / scale;
    const y = -(py - height / 2) / scale;
    return { x, y };
  };

  const toPixelCoords = (x: number, y: number) => {
    const px = x * scale + width / 2;
    const py = -y * scale + height / 2;
    return { px, py };
  };

  // Particles state initialization
  const particlesRef = useRef<Particle[]>([]);
  useEffect(() => {
    const targetCount = streamlineDensity === "low" ? 70 : streamlineDensity === "medium" ? 170 : 300;
    const currentCount = particlesRef.current.length;
    if (currentCount < targetCount) {
      const pArr = [...particlesRef.current];
      for (let i = currentCount; i < targetCount; i++) {
        pArr.push(createRandomParticle());
      }
      particlesRef.current = pArr;
    } else if (currentCount > targetCount) {
      particlesRef.current = particlesRef.current.slice(0, targetCount);
    }
  }, [streamlineDensity, width, height]);

  const createRandomParticle = (): Particle => {
    const x = (Math.random() - 0.5) * FIELD_SIZE;
    const y = (Math.random() - 0.5) * FIELD_SIZE;
    const maxLife = 50 + Math.random() * 100;
    return {
      x,
      y,
      life: 0,
      maxLife,
      history: [],
    };
  };

  const interpolateColor = (colors: number[][], t: number): string => {
    t = Math.max(0, Math.min(1, t));
    const segmentCount = colors.length - 1;
    const position = t * segmentCount;
    const index = Math.floor(position);
    const nextIndex = Math.min(index + 1, segmentCount);
    const localT = position - index;
    
    const c1 = colors[index];
    const c2 = colors[nextIndex];
    
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * localT);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * localT);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * localT);
    return `rgb(${r}, ${g}, ${b})`;
  };

  const interpolateColorRGB = (colors: number[][], t: number): [number, number, number] => {
    t = Math.max(0, Math.min(1, t));
    const segmentCount = colors.length - 1;
    const position = t * segmentCount;
    const index = Math.floor(position);
    const nextIndex = Math.min(index + 1, segmentCount);
    const localT = position - index;
    
    const c1 = colors[index];
    const c2 = colors[nextIndex];
    
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * localT);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * localT);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * localT);
    return [r, g, b];
  };

  const getLICNoise = () => {
    if (!licNoiseRef.current) {
      const size = LIC_SIZE * LIC_SIZE;
      const noise = new Float32Array(size);
      for (let i = 0; i < size; i++) {
        noise[i] = Math.random() * 255;
      }
      licNoiseRef.current = noise;
    }
    return licNoiseRef.current;
  };

  // Line Integral Convolution (LIC) core rendering method
  const drawLIC = (ctx: CanvasRenderingContext2D, now: number) => {
    const size = LIC_SIZE;
    const noise = getLICNoise();
    
    if (!licCanvasRef.current) {
      licCanvasRef.current = document.createElement("canvas");
      licCanvasRef.current.width = size;
      licCanvasRef.current.height = size;
    }
    const offCanvas = licCanvasRef.current;
    const offCtx = offCanvas.getContext("2d");
    if (!offCtx) return;
    
    const imgData = offCtx.createImageData(size, size);
    const data = imgData.data;
    
    // Animation phase for the sliding window convolved waves
    const timePhase = licAnimate ? (now / 1000) * licSpeed * 8 : 0;
    
    // Step size in field coordinates (field size is 6.0 units from -3 to 3)
    const stepSizeField = (FIELD_SIZE / size) * 0.55;
    const halfL = licLength;
    const colors = COLORMAPS[colormap] || COLORMAPS.viridis;
    
    for (let gy = 0; gy < size; gy++) {
      const cy_field = 3.0 - (gy + 0.5) * (6.0 / size);
      
      for (let gx = 0; gx < size; gx++) {
        const cx_field = -3.0 + (gx + 0.5) * (6.0 / size);
        
        const forwardPath: {x: number, y: number}[] = [];
        const backwardPath: {x: number, y: number}[] = [];
        
        // 1. Trace Forward
        let tx = cx_field;
        let ty = cy_field;
        for (let s = 1; s <= halfL; s++) {
          const u = evalFx(tx, ty);
          const v = evalFy(tx, ty);
          const speed = Math.sqrt(u * u + v * v);
          if (speed < 0.001) break;
          
          tx += (u / speed) * stepSizeField;
          ty += (v / speed) * stepSizeField;
          
          const g_x = Math.floor((tx + 3.0) * (size / 6.0));
          const g_y = Math.floor((3.0 - ty) * (size / 6.0));
          
          if (g_x >= 0 && g_x < size && g_y >= 0 && g_y < size) {
            forwardPath.push({ x: g_x, y: g_y });
          } else {
            break;
          }
        }
        
        // 2. Trace Backward
        tx = cx_field;
        ty = cy_field;
        for (let s = 1; s <= halfL; s++) {
          const u = evalFx(tx, ty);
          const v = evalFy(tx, ty);
          const speed = Math.sqrt(u * u + v * v);
          if (speed < 0.001) break;
          
          tx -= (u / speed) * stepSizeField;
          ty -= (v / speed) * stepSizeField;
          
          const g_x = Math.floor((tx + 3.0) * (size / 6.0));
          const g_y = Math.floor((3.0 - ty) * (size / 6.0));
          
          if (g_x >= 0 && g_x < size && g_y >= 0 && g_y < size) {
            backwardPath.push({ x: g_x, y: g_y });
          } else {
            break;
          }
        }
        
        // 3. Convolve Noise values along the streamline path
        let totalNoise = 0;
        let totalWeight = 0;
        
        // Center point
        const centerNoise = noise[gy * size + gx];
        const centerEnv = 1.0;
        const centerWave = licAnimate ? (0.5 + 0.5 * Math.sin(-timePhase)) : 1.0;
        const centerW = centerEnv * centerWave;
        
        totalNoise += centerNoise * centerW;
        totalWeight += centerW;
        
        // Backward stream path convolve
        for (let i = 0; i < backwardPath.length; i++) {
          const pt = backwardPath[i];
          const idx = -(i + 1);
          const nVal = noise[pt.y * size + pt.x];
          
          const env = 1.0 - (Math.abs(idx) / (halfL + 1));
          const wave = licAnimate ? (0.5 + 0.5 * Math.sin(idx * 0.75 - timePhase)) : 1.0;
          const w = env * wave;
          
          totalNoise += nVal * w;
          totalWeight += w;
        }
        
        // Forward stream path convolve
        for (let i = 0; i < forwardPath.length; i++) {
          const pt = forwardPath[i];
          const idx = i + 1;
          const nVal = noise[pt.y * size + pt.x];
          
          const env = 1.0 - (Math.abs(idx) / (halfL + 1));
          const wave = licAnimate ? (0.5 + 0.5 * Math.sin(idx * 0.75 - timePhase)) : 1.0;
          const w = env * wave;
          
          totalNoise += nVal * w;
          totalWeight += w;
        }
        
        let intensity = totalWeight > 0.01 ? (totalNoise / totalWeight) : 128;
        
        // Contrast scaling
        intensity = 128 + (intensity - 128) * licContrast;
        intensity = Math.max(0, Math.min(255, intensity));
        
        const outIdx = (gy * size + gx) * 4;
        
        if (licColorMode === "gray") {
          data[outIdx] = intensity;
          data[outIdx + 1] = intensity;
          data[outIdx + 2] = intensity;
          data[outIdx + 3] = 255;
        } else if (licColorMode === "colormap") {
          const u = evalFx(cx_field, cy_field);
          const v = evalFy(cx_field, cy_field);
          const speed = Math.sqrt(u * u + v * v);
          const factor = Math.min(speed / maxSpeedScale, 1.0);
          const [r, g, b] = interpolateColorRGB(colors, factor);
          
          // Multiply color by dynamic intensity multiplier
          const normIntensity = 0.38 + (intensity / 255) * 1.0;
          
          data[outIdx] = Math.min(255, r * normIntensity);
          data[outIdx + 1] = Math.min(255, g * normIntensity);
          data[outIdx + 2] = Math.min(255, b * normIntensity);
          data[outIdx + 3] = 255;
        } else {
          // Glow Neon style
          const u = evalFx(cx_field, cy_field);
          const v = evalFy(cx_field, cy_field);
          const speed = Math.sqrt(u * u + v * v);
          const factor = Math.min(speed / maxSpeedScale, 1.0);
          
          const r = Math.round(15 + factor * 240);
          const g = Math.round(205 - factor * 185);
          const b = Math.round(235 + factor * 20);
          
          const normIntensity = 0.38 + (intensity / 255) * 1.0;
          
          data[outIdx] = Math.min(255, r * normIntensity);
          data[outIdx + 1] = Math.min(255, g * normIntensity);
          data[outIdx + 2] = Math.min(255, b * normIntensity);
          data[outIdx + 3] = 255;
        }
      }
    }
    
    offCtx.putImageData(imgData, 0, 0);
    
    ctx.save();
    ctx.globalAlpha = licOpacity;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(offCanvas, 0, 0, width, height);
    ctx.restore();
  };

  // Helper: Get local streamline velocity heatmap color
  const getVelocityColor = (vx: number, vy: number, baseColor: string) => {
    if (colorMode === "theme") return baseColor;
    const speed = Math.sqrt(vx * vx + vy * vy);
    const factor = Math.min(speed / maxSpeedScale, 1.0);
    const colors = COLORMAPS[colormap] || COLORMAPS.viridis;
    return interpolateColor(colors, factor);
  };

  // Keep track of fan rotation angle
  const fanAngleRef = useRef(0);

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Clear canvas with a very soft ivory elegant color
      ctx.fillStyle = "#faf9f6";
      ctx.fillRect(0, 0, width, height);

      // 0. Draw Line Integral Convolution (LIC) flow texture background
      if (showLIC) {
        drawLIC(ctx, now);
      }

      // 0.5. Draw Pressure / Pressure Gradient Heatmap
      if (showPressureHeatmap) {
        drawPressureHeatmap(ctx);
      }

      // Draw mathematical coordinate grid lines gently
      drawCoordinateGrid(ctx);

      // 1. Draw Vector Field Arrows (Quiver Plot)
      if (showArrows) {
        drawVectorArrows(ctx);
      }

      // 2. Animate and Draw Flowing Particles (Streamlines)
      if (showParticles && streamlineMode !== "none") {
        updateAndDrawParticles(ctx, dt);
      }

      // 3. Draw Selected Area for Theorems
      drawSelectionArea(ctx);

      // 4. Update and Draw Interactive Probes (Balloon & Fan)
      if (mousePos) {
        const fieldCoords = toFieldCoords(mousePos.px, mousePos.py);
        const data = evaluateFieldDynamics(fieldCoords.x, fieldCoords.y, evalFx, evalFy);

        // Notify parent about probe updates
        setProbe({ ...data, x: fieldCoords.x, y: fieldCoords.y });
        onProbeUpdate({ ...data, x: fieldCoords.x, y: fieldCoords.y });

        // Update spin angle based on Curl
        // curlVal can be positive (CCW) or negative (CW)
        fanAngleRef.current += data.curlVal * dt * 5;

        // Draw probe overlay visuals on canvas
        drawProbes(ctx, mousePos.px, mousePos.py, data);
      } else {
        setProbe(null);
        onProbeUpdate(null);
      }

      // 5. Draw Heatmap Legend
      if (showPressureHeatmap) {
        drawHeatmapLegend(ctx);
      }

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [width, height, evalFx, evalFy, mousePos, showArrows, showParticles, particleSpeed, selection, arrowColor, particleColor, viscosity, streamlineMode, streamlineDensity, trailLength, colorMode, colormap, colorArrowsBySpeed, maxSpeedScale, trailMode, phosphorFade, showPressureHeatmap, heatmapType, heatmapOpacity, showLIC, licLength, licOpacity, licContrast, licAnimate, licSpeed, licColorMode, showGridlines]);

  // Helper: Draw Pressure / Pressure Gradient Scalar Field Heatmap
  const drawPressureHeatmap = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    const gridSize = 40; // 40x40 cells is highly performant and looks beautifully smooth
    const cellW = width / gridSize;
    const cellH = height / gridSize;

    // Let's first collect values if we need self-calibration (for gradP)
    let maxGradP = 0.01;
    const values: number[][] = [];

    const delta = 0.015;

    for (let gy = 0; gy < gridSize; gy++) {
      const row: number[] = [];
      const py = (gy + 0.5) * cellH;
      
      for (let gx = 0; gx < gridSize; gx++) {
        const px = (gx + 0.5) * cellW;
        const { x, y } = toFieldCoords(px, py);

        const u = evalFx(x, y);
        const v = evalFy(x, y);

        if (heatmapType === "pressure") {
          // Relative pressure: P = max_v^2 - (u^2 + v^2)
          const pVal = Math.max(0, maxSpeedScale * maxSpeedScale - (u * u + v * v));
          row.push(pVal);
        } else {
          // Pressure gradient magnitude
          const du_dx = (evalFx(x + delta, y) - evalFx(x - delta, y)) / (2 * delta);
          const du_dy = (evalFx(x, y + delta) - evalFx(x, y - delta)) / (2 * delta);
          const dv_dx = (evalFy(x + delta, y) - evalFy(x - delta, y)) / (2 * delta);
          const dv_dy = (evalFy(x, y + delta) - evalFy(x, y - delta)) / (2 * delta);

          const dp_dx = -(u * du_dx + v * dv_dx);
          const dp_dy = -(u * du_dy + v * dv_dy);
          const gradP = Math.sqrt(dp_dx * dp_dx + dp_dy * dp_dy);
          
          if (gradP > maxGradP) maxGradP = gradP;
          row.push(gradP);
        }
      }
      values.push(row);
    }

    // Draw cells
    for (let gy = 0; gy < gridSize; gy++) {
      const py = gy * cellH;
      for (let gx = 0; gx < gridSize; gx++) {
        const px = gx * cellW;
        const val = values[gy][gx];
        
        let factor = 0;
        if (heatmapType === "pressure") {
          const maxP = maxSpeedScale * maxSpeedScale;
          factor = maxP > 0 ? val / maxP : 0;
        } else {
          factor = val / maxGradP;
        }
        factor = Math.max(0, Math.min(1, factor));

        const colors = COLORMAPS[colormap] || COLORMAPS.viridis;
        const rgbStr = interpolateColor(colors, factor);

        ctx.fillStyle = rgbStr;
        ctx.globalAlpha = heatmapOpacity;
        ctx.fillRect(px - 0.5, py - 0.5, cellW + 1, cellH + 1); // overlap slightly to prevent gaps
      }
    }

    ctx.restore();
  };

  // Helper: Draw legend for the pressure heatmap
  const drawHeatmapLegend = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.globalAlpha = 0.9;
    
    // Position of legend box
    const legW = 125;
    const legH = 35;
    const legX = width - legW - 10;
    const legY = height - legH - 10;

    // Draw background panel
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = "rgba(100, 116, 139, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(legX, legY, legW, legH, 4) : ctx.rect(legX, legY, legW, legH);
    ctx.fill();
    ctx.stroke();

    // Draw Legend Title
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 8px Inter, sans-serif";
    ctx.fillText(
      heatmapType === "pressure" ? "压力标量场 P (Pa)" : "压力梯度 |∇P|",
      legX + 8,
      legY + 11
    );

    // Draw colorbar gradient
    const barX = legX + 8;
    const barY = legY + 16;
    const barW = legW - 16;
    const barH = 6;

    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    const colors = COLORMAPS[colormap] || COLORMAPS.viridis;
    colors.forEach((c, idx) => {
      grad.addColorStop(idx / (colors.length - 1), `rgb(${c[0]}, ${c[1]}, ${c[2]})`);
    });

    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, barW, barH);

    // Labels: Low / High
    ctx.fillStyle = "#94a3b8";
    ctx.font = "7px JetBrains Mono, monospace";
    ctx.fillText(heatmapType === "pressure" ? "低压 (High Speed)" : "低梯度", barX, barY + 14);
    
    const highText = heatmapType === "pressure" ? "高压 (Stagnation)" : "高梯度";
    ctx.fillText(highText, barX + barW - ctx.measureText(highText).width, barY + 14);

    ctx.restore();
  };

  // Helper: Draw Cartesian axes & grid lines
  const drawCoordinateGrid = (ctx: CanvasRenderingContext2D) => {
    ctx.save();

    if (showGridlines) {
      // 1. Draw ultra-faint sub-grid lines (every 0.25 units) for precise boundaries
      ctx.strokeStyle = "rgba(229, 229, 224, 0.4)";
      ctx.lineWidth = 0.5;
      for (let val = -3.0; val <= 3.0; val += 0.25) {
        if (Number.isInteger(val * 2)) continue; // Let 0.5 grid lines handle half integers
        // Vertical
        const pX = toPixelCoords(val, 0).px;
        ctx.beginPath();
        ctx.moveTo(pX, 0);
        ctx.lineTo(pX, height);
        ctx.stroke();

        // Horizontal
        const pY = toPixelCoords(0, val).py;
        ctx.beginPath();
        ctx.moveTo(0, pY);
        ctx.lineTo(width, pY);
        ctx.stroke();
      }

      // 2. Draw faint secondary grid lines (every 0.5 units)
      ctx.strokeStyle = "rgba(229, 229, 224, 0.85)";
      ctx.lineWidth = 0.75;
      for (let val = -3.0; val <= 3.0; val += 0.5) {
        if (Number.isInteger(val) || val === 0) continue; // Let integer grid lines handle integers
        // Vertical
        const pX = toPixelCoords(val, 0).px;
        ctx.beginPath();
        ctx.moveTo(pX, 0);
        ctx.lineTo(pX, height);
        ctx.stroke();

        // Horizontal
        const pY = toPixelCoords(0, val).py;
        ctx.beginPath();
        ctx.moveTo(0, pY);
        ctx.lineTo(width, pY);
        ctx.stroke();
      }

      // 3. Draw main grid lines every 1 unit in field coordinates
      ctx.strokeStyle = "#e5e5e0";
      ctx.lineWidth = 1;
      for (let val = -3; val <= 3; val++) {
        if (val === 0) continue;
        // Vertical grid
        const pX = toPixelCoords(val, 0).px;
        ctx.beginPath();
        ctx.moveTo(pX, 0);
        ctx.lineTo(pX, height);
        ctx.stroke();

        // Horizontal grid
        const pY = toPixelCoords(0, val).py;
        ctx.beginPath();
        ctx.moveTo(0, pY);
        ctx.lineTo(width, pY);
        ctx.stroke();

        // Label coordinate axes
        ctx.fillStyle = "#a1a19a";
        ctx.font = "10px JetBrains Mono, monospace";
        ctx.fillText(val.toString(), pX + 4, height / 2 - 4);
        ctx.fillText(val.toString(), width / 2 + 6, pY + 12);
      }
    }

    // Main Axes (always draw main axes to maintain coordinate system reference)
    ctx.strokeStyle = "#c2c2b8";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = "#787870";
    ctx.font = "11px Inter, sans-serif";
    ctx.fillText("x", width - 12, height / 2 - 8);
    ctx.fillText("y", width / 2 + 8, 12);
    ctx.restore();
  };

  // Helper: Render vector arrow grid (Quiver)
  const drawVectorArrows = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    const gridPoints = 16;
    const step = FIELD_SIZE / (gridPoints - 1);

    for (let i = 0; i < gridPoints; i++) {
      for (let j = 0; j < gridPoints; j++) {
        const x = -FIELD_SIZE / 2 + i * step;
        const y = -FIELD_SIZE / 2 + j * step;

        const fxVal = evalFx(x, y);
        const fyVal = evalFy(x, y);
        const len = Math.sqrt(fxVal * fxVal + fyVal * fyVal);

        if (len < 1e-4) continue;

        // Draw arrow mapping
        const { px, py } = toPixelCoords(x, y);

        // Normalize arrow length for uniform look, but scale a bit based on strength
        const maxArrowLen = (width / gridPoints) * 0.9;
        const arrowScale = Math.min(len * 0.25, 1.2);
        const drawLen = maxArrowLen * arrowScale;

        const dx = (fxVal / len) * drawLen;
        const dy = -(fyVal / len) * drawLen; // Flip Y since canvas y grows downwards

        // Arrow color based on intensity for high visual polish
        const opacity = Math.min(0.2 + len * 0.3, 0.7);
        let currentArrowColor = arrowColor;
        if (colorArrowsBySpeed) {
          const factor = Math.min(len / maxSpeedScale, 1.0);
          currentArrowColor = interpolateColor(COLORMAPS[colormap] || COLORMAPS.viridis, factor);
        }
        ctx.strokeStyle = currentArrowColor;
        ctx.fillStyle = currentArrowColor;
        ctx.globalAlpha = opacity;
        ctx.lineWidth = 1.2;

        // Line
        ctx.beginPath();
        ctx.moveTo(px - dx / 2, py - dy / 2);
        ctx.lineTo(px + dx / 2, py + dy / 2);
        ctx.stroke();

        // Arrowhead
        const angle = Math.atan2(dy, dx);
        const headSize = Math.max(3, drawLen * 0.25);
        ctx.beginPath();
        ctx.moveTo(px + dx / 2, py + dy / 2);
        ctx.lineTo(
          px + dx / 2 - headSize * Math.cos(angle - Math.PI / 6),
          py + dy / 2 - headSize * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
          px + dx / 2 - headSize * Math.cos(angle + Math.PI / 6),
          py + dy / 2 - headSize * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  };

  // Helper: Update particles and draw traces (Streamplot simulation)
  const updateAndDrawParticles = (ctx: CanvasRenderingContext2D, dt: number) => {
    if (!trailCanvasRef.current) return;
    const trailCtx = trailCanvasRef.current.getContext("2d");
    if (!trailCtx) return;

    ctx.save();
    const particles = particlesRef.current;

    if (trailMode === "classic") {
      trailCtx.clearRect(0, 0, width, height);
    } else {
      // Phosphor flow: apply destination-out fading
      trailCtx.save();
      trailCtx.globalCompositeOperation = "destination-out";
      trailCtx.fillStyle = `rgba(0, 0, 0, ${phosphorFade})`;
      trailCtx.fillRect(0, 0, width, height);
      trailCtx.restore();
    }

    particles.forEach((p) => {
      // Streamline Euler Integration with Damping/Viscosity
      const u = evalFx(p.x, p.y);
      const v = evalFy(p.x, p.y);

      // Initialize vx and vy if undefined
      if (p.vx === undefined || p.vy === undefined) {
        p.vx = u;
        p.vy = v;
      }

      // If viscosity is maximum (10), we behave as a perfect zero-inertia fluid tracer
      if (viscosity >= 10.0) {
        p.vx = u;
        p.vy = v;
      } else {
        // Lower viscosity -> lower drag force -> higher inertia (overshooting flow lines)
        // We map viscosity to drag coefficient.
        const dragFactor = viscosity * 3.0;
        p.vx += (u - p.vx) * dt * dragFactor;
        p.vy += (v - p.vy) * dt * dragFactor;
      }

      // Save previous position
      const prevPxPy = toPixelCoords(p.x, p.y);

      // Move particle
      const stepSpeed = particleSpeed * 0.15;
      p.x += p.vx * dt * stepSpeed;
      p.y += p.vy * dt * stepSpeed;
      p.life += 1;

      // Keep a trail of recent locations
      p.history.push({ x: p.x, y: p.y });
      if (p.history.length > trailLength) {
        p.history.shift();
      }

      const currentPxPy = toPixelCoords(p.x, p.y);

      // Re-seed if out of bounds or expired
      const outOfBounds =
        Math.abs(p.x) > FIELD_SIZE / 2 + 0.5 || Math.abs(p.y) > FIELD_SIZE / 2 + 0.5;
      if (p.life > p.maxLife || outOfBounds) {
        const replacement = createRandomParticle();
        p.x = replacement.x;
        p.y = replacement.y;
        p.vx = undefined;
        p.vy = undefined;
        p.life = 0;
        p.maxLife = replacement.maxLife;
        p.history = [];
      } else {
        // Classic mode: Draw the entire polyline history
        if (trailMode === "classic") {
          if (streamlineMode === "streamlines" && p.history.length > 1) {
            trailCtx.lineWidth = 1.5;
            trailCtx.lineCap = "round";

            if (colorMode === "theme") {
              trailCtx.beginPath();
              trailCtx.strokeStyle = particleColor;
              for (let k = 1; k < p.history.length; k++) {
                const ptPrev = toPixelCoords(p.history[k - 1].x, p.history[k - 1].y);
                const ptCurr = toPixelCoords(p.history[k].x, p.history[k].y);
                const alpha = (k / p.history.length) * 0.4;
                trailCtx.globalAlpha = alpha;
                trailCtx.moveTo(ptPrev.px, ptPrev.py);
                trailCtx.lineTo(ptCurr.px, ptCurr.py);
              }
              trailCtx.stroke();
            } else {
              // Velocity mapped multi-color gradient trace
              for (let k = 1; k < p.history.length; k++) {
                trailCtx.beginPath();
                const ptPrev = toPixelCoords(p.history[k - 1].x, p.history[k - 1].y);
                const ptCurr = toPixelCoords(p.history[k].x, p.history[k].y);
                
                const localU = evalFx(p.history[k].x, p.history[k].y);
                const localV = evalFy(p.history[k].x, p.history[k].y);
                trailCtx.strokeStyle = getVelocityColor(localU, localV, particleColor);
                
                const alpha = (k / p.history.length) * 0.55;
                trailCtx.globalAlpha = alpha;
                trailCtx.moveTo(ptPrev.px, ptPrev.py);
                trailCtx.lineTo(ptCurr.px, ptCurr.py);
                trailCtx.stroke();
              }
            }
          }

          // Draw particle head
          trailCtx.beginPath();
          trailCtx.arc(currentPxPy.px, currentPxPy.py, streamlineMode === "dots" ? 2.5 : 1.8, 0, 2 * Math.PI);
          trailCtx.fillStyle = colorMode === "theme" ? particleColor : getVelocityColor(p.vx, p.vy, particleColor);
          trailCtx.globalAlpha = streamlineMode === "dots" ? 0.9 : 0.8;
          trailCtx.fill();
        } else {
          // Phosphor mode: Draw only the most recent segment and head to accumulate beautiful fading trails
          if (streamlineMode === "streamlines" && p.history.length > 1) {
            trailCtx.lineWidth = 1.5;
            trailCtx.lineCap = "round";

            const ptPrev = toPixelCoords(p.history[p.history.length - 2].x, p.history[p.history.length - 2].y);
            const ptCurr = toPixelCoords(p.x, p.y);

            trailCtx.beginPath();
            if (colorMode === "theme") {
              trailCtx.strokeStyle = particleColor;
              trailCtx.globalAlpha = 0.5;
            } else {
              trailCtx.strokeStyle = getVelocityColor(p.vx, p.vy, particleColor);
              trailCtx.globalAlpha = 0.65;
            }
            trailCtx.moveTo(ptPrev.px, ptPrev.py);
            trailCtx.lineTo(ptCurr.px, ptCurr.py);
            trailCtx.stroke();
          }

          // Draw particle head
          trailCtx.beginPath();
          trailCtx.arc(currentPxPy.px, currentPxPy.py, streamlineMode === "dots" ? 2.5 : 1.8, 0, 2 * Math.PI);
          trailCtx.fillStyle = colorMode === "theme" ? particleColor : getVelocityColor(p.vx, p.vy, particleColor);
          trailCtx.globalAlpha = streamlineMode === "dots" ? 0.9 : 0.8;
          trailCtx.fill();
        }
      }
    });

    // Blit the offscreen trail canvas onto the main visible canvas
    ctx.drawImage(trailCanvasRef.current, 0, 0);
    ctx.restore();
  };

  // Helper: Draw region selection overlays
  const drawSelectionArea = (ctx: CanvasRenderingContext2D) => {
    if (selection.type === "none") return;

    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;

    if (selection.type === "rect") {
      const pStart = toPixelCoords(selection.startX, selection.startY);
      const pEnd = toPixelCoords(selection.endX, selection.endY);

      const xMin = Math.min(pStart.px, pEnd.px);
      const yMin = Math.min(pStart.py, pEnd.py);
      const w = Math.abs(pStart.px - pEnd.px);
      const h = Math.abs(pStart.py - pEnd.py);

      if (w > 5 && h > 5) {
        // Shaded region
        ctx.fillStyle = "rgba(12, 74, 96, 0.04)";
        ctx.fillRect(xMin, yMin, w, h);

        // Border with directional arrows representing outer normal vectors
        ctx.strokeStyle = "#0891b2";
        ctx.strokeRect(xMin, yMin, w, h);

        // Render normal arrows pointing OUTWARDS (for Gauss Divergence Theorem integration)
        drawNormalArrowsRect(ctx, xMin, yMin, w, h);
      }
    } else if (selection.type === "circle") {
      const pCenter = toPixelCoords(selection.centerX, selection.centerY);
      const pRadius = selection.radius * scale;

      if (pRadius > 5) {
        // Shaded region
        ctx.fillStyle = "rgba(12, 74, 96, 0.04)";
        ctx.beginPath();
        ctx.arc(pCenter.px, pCenter.py, pRadius, 0, 2 * Math.PI);
        ctx.fill();

        // Border
        ctx.strokeStyle = "#0891b2";
        ctx.stroke();

        // Render tangential boundary indicators (for Stokes circulation integration)
        drawTangentialArrowsCircle(ctx, pCenter.px, pCenter.py, pRadius);
      }
    }

    ctx.restore();
  };

  const drawNormalArrowsRect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    ctx.save();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(8, 145, 178, 0.6)";
    ctx.fillStyle = "rgba(8, 145, 178, 0.6)";
    ctx.lineWidth = 1.2;

    const arrowCount = 4;
    const arrowLen = 12;

    // Top border (normal points UPwards, dy = -arrowLen)
    for (let i = 1; i < arrowCount; i++) {
      const ax = x + (i * w) / arrowCount;
      const ay = y;
      drawArrow(ctx, ax, ay, ax, ay - arrowLen);
    }
    // Bottom border (normal points DOWNwards, dy = +arrowLen)
    for (let i = 1; i < arrowCount; i++) {
      const ax = x + (i * w) / arrowCount;
      const ay = y + h;
      drawArrow(ctx, ax, ay, ax, ay + arrowLen);
    }
    // Left border (normal points LEFTwards, dx = -arrowLen)
    for (let j = 1; j < arrowCount; j++) {
      const ax = x;
      const ay = y + (j * h) / arrowCount;
      drawArrow(ctx, ax, ay, ax - arrowLen, ay);
    }
    // Right border (normal points RIGHTwards, dx = +arrowLen)
    for (let j = 1; j < arrowCount; j++) {
      const ax = x + w;
      const ay = y + (j * h) / arrowCount;
      drawArrow(ctx, ax, ay, ax + arrowLen, ay);
    }
    ctx.restore();
  };

  const drawTangentialArrowsCircle = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number
  ) => {
    ctx.save();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(8, 145, 178, 0.6)";
    ctx.fillStyle = "rgba(8, 145, 178, 0.6)";
    ctx.lineWidth = 1.2;

    const arrowCount = 8;
    for (let i = 0; i < arrowCount; i++) {
      const angle = (i * 2 * Math.PI) / arrowCount;
      const ax = cx + r * Math.cos(angle);
      const ay = cy + r * Math.sin(angle);

      // Tangent direction is counter-clockwise (dx = -sin, dy = cos)
      const tx = -Math.sin(angle);
      const ty = Math.cos(angle);

      drawArrow(ctx, ax, ay, ax + tx * 12, ay + ty * 12);
    }
    ctx.restore();
  };

  const drawArrow = (
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = 4;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  };

  // 4. Helper: Render Interactive Probe Widgets (Balloon and Fan)
  const drawProbes = (
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    data: any
  ) => {
    ctx.save();

    // Core central probe marker
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, 2 * Math.PI);
    ctx.fillStyle = "#0c4a6e";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Live Local Velocity Vector Arrow & Concentric Dotted Speed Circle
    const localSpeed = data.magnitude;
    if (localSpeed > 1e-4) {
      const arrowScale = 15; // Visual scaling factor
      const vx = (data.fxVal / localSpeed) * Math.min(localSpeed * arrowScale, 40);
      const vy = -(data.fyVal / localSpeed) * Math.min(localSpeed * arrowScale, 40); // canvas Y coordinates grow downwards

      ctx.save();
      ctx.strokeStyle = "#0d9488"; // Teal-600
      ctx.fillStyle = "#0d9488";
      ctx.lineWidth = 2;
      drawArrow(ctx, px, py, px + vx, py + vy);
      ctx.restore();

      // Dotted Speed Ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, Math.min(localSpeed * arrowScale, 40), 0, 2 * Math.PI);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = "rgba(13, 148, 136, 0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // (A) DIVERGENCE BALLOON
    // Div is source (>0, swells) or sink (<0, shrinks)
    // Map divVal to a visual multiplier
    const baseBalloonRadius = 24;
    const divFactor = Math.tanh(data.divVal * 0.5); // Bound between -1 and 1
    const balloonRadius = Math.max(10, baseBalloonRadius * (1.0 + divFactor * 0.6));

    // Dynamic balloon color: crimson red for source, cyan blue for sink, amber/grey for neutral
    let balloonColor = "rgba(161, 161, 154, 0.25)"; // Neutral gray
    let balloonStroke = "rgba(161, 161, 154, 0.6)";

    if (data.divVal > 0.02) {
      balloonColor = `rgba(244, 63, 94, ${0.15 + Math.min(0.3, data.divVal * 0.05)})`; // Soft crimson
      balloonStroke = "#f43f5e";
    } else if (data.divVal < -0.02) {
      balloonColor = `rgba(6, 182, 212, ${0.15 + Math.min(0.3, Math.abs(data.divVal) * 0.05)})`; // Soft cyan
      balloonStroke = "#06b6d4";
    }

    ctx.beginPath();
    // Offset the balloon above the mouse coordinate slightly to make it look floating, but anchor with string
    const balloonCy = py - 36;
    ctx.arc(px, balloonCy, balloonRadius, 0, 2 * Math.PI);
    ctx.fillStyle = balloonColor;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = balloonStroke;
    ctx.stroke();

    // Balloon string connecting balloon bottom to cursor anchor
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.bezierCurveTo(px - 6, py - 12, px + 6, py - 24, px, balloonCy + balloonRadius);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(120, 120, 110, 0.4)";
    ctx.stroke();

    // Visual label for Divergence value
    ctx.fillStyle = data.divVal > 0.02 ? "#e11d48" : data.divVal < -0.02 ? "#0891b2" : "#6b7280";
    ctx.font = "bold 9px JetBrains Mono, monospace";
    const divText = `div = ${data.divVal.toFixed(2)}`;
    ctx.fillText(divText, px - ctx.measureText(divText).width / 2, balloonCy + 3);

    // (B) CURL SPINNING FAN
    // Display fan at a distance to the left/right of probe
    const fanCx = px + 44;
    const fanCy = py + 30;
    const fanRadius = 20;

    // Fan cage/dashed border
    ctx.beginPath();
    ctx.arc(fanCx, fanCy, fanRadius, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgba(120, 120, 110, 0.25)";
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw blades spinning at fanAngleRef.current
    ctx.strokeStyle = "#4b5563";
    ctx.lineWidth = 2.5;
    const bladeCount = 4;
    for (let i = 0; i < bladeCount; i++) {
      const bAngle = fanAngleRef.current + (i * 2 * Math.PI) / bladeCount;
      ctx.beginPath();
      ctx.moveTo(fanCx, fanCy);
      ctx.lineTo(fanCx + fanRadius * Math.cos(bAngle), fanCy + fanRadius * Math.sin(bAngle));
      ctx.stroke();

      // Blade tiny wings representing spin direction
      ctx.beginPath();
      ctx.arc(fanCx + fanRadius * Math.cos(bAngle), fanCy + fanRadius * Math.sin(bAngle), 3, 0, 2 * Math.PI);
      ctx.fillStyle = "#4b5563";
      ctx.fill();
    }

    // Fan center nut
    ctx.beginPath();
    ctx.arc(fanCx, fanCy, 4, 0, 2 * Math.PI);
    ctx.fillStyle = "#111827";
    ctx.fill();

    // Curl arrow indicator (circular arrow showing sign)
    if (Math.abs(data.curlVal) > 0.02) {
      ctx.beginPath();
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + (data.curlVal > 0 ? 1 : -1) * 1.5 * Math.PI;
      ctx.arc(fanCx, fanCy, fanRadius + 4, startAngle, endAngle, data.curlVal < 0);
      ctx.strokeStyle = "#8b5cf6"; // Violet for curl/vortex
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Mini arrowhead on circular indicator
      const curlDirectionAngle = endAngle + (data.curlVal > 0 ? Math.PI / 2 : -Math.PI / 2);
      const tipX = fanCx + (fanRadius + 4) * Math.cos(endAngle);
      const tipY = fanCy + (fanRadius + 4) * Math.sin(endAngle);
      ctx.fillStyle = "#8b5cf6";
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(
        tipX - 4 * Math.cos(curlDirectionAngle - Math.PI / 6),
        tipY - 4 * Math.sin(curlDirectionAngle - Math.PI / 6)
      );
      ctx.lineTo(
        tipX - 4 * Math.cos(curlDirectionAngle + Math.PI / 6),
        tipY - 4 * Math.sin(curlDirectionAngle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    }

    // Visual label for Curl value
    ctx.fillStyle = "#7c3aed";
    ctx.font = "bold 9px JetBrains Mono, monospace";
    const curlText = `curl = ${data.curlVal.toFixed(2)}`;
    ctx.fillText(curlText, fanCx - ctx.measureText(curlText).width / 2, fanCy + fanRadius + 14);

    ctx.restore();
  };

  // Mouse Interaction Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (selection.type !== "none") {
      setIsDrawingSelection(true);
      const fieldCoords = toFieldCoords(px, py);
      setDragStart({ px, py });

      if (selection.type === "rect") {
        setSelection((prev) => ({
          ...prev,
          startX: fieldCoords.x,
          startY: fieldCoords.y,
          endX: fieldCoords.x,
          endY: fieldCoords.y,
        }));
      } else if (selection.type === "circle") {
        setSelection((prev) => ({
          ...prev,
          centerX: fieldCoords.x,
          centerY: fieldCoords.y,
          radius: 0,
        }));
      }
    } else {
      setMousePos({ px, py });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (isDrawingSelection && dragStart) {
      const fieldCoords = toFieldCoords(px, py);
      if (selection.type === "rect") {
        setSelection((prev) => ({
          ...prev,
          endX: fieldCoords.x,
          endY: fieldCoords.y,
        }));
      } else if (selection.type === "circle") {
        // Radius based on euclidean field coordinates
        const startCoords = toFieldCoords(dragStart.px, dragStart.py);
        const r = Math.sqrt(
          Math.pow(fieldCoords.x - startCoords.x, 2) + Math.pow(fieldCoords.y - startCoords.y, 2)
        );
        setSelection((prev) => ({
          ...prev,
          radius: r,
        }));
      }
    } else if (selection.type === "none") {
      setMousePos({ px, py });
    }
  };

  const handleMouseUp = () => {
    setIsDrawingSelection(false);
    setDragStart(null);
  };

  const handleMouseLeave = () => {
    setMousePos(null);
    setIsDrawingSelection(false);
    setDragStart(null);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full bg-stone-50 border border-stone-200 rounded-xl p-4 shadow-sm" id="sandbox-canvas-container">
      <div className="relative w-full flex items-center justify-center overflow-hidden" ref={containerRef} style={{ minHeight: "350px" }}>
        
        {/* Streamline Controls Floating Widget */}
        <div className="absolute top-2 left-2 flex flex-col gap-1.5 z-10 select-none">
          <button
            onClick={() => setIsControlsOpen(!isControlsOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900/90 text-white text-[11px] rounded-lg font-medium backdrop-blur-md shadow-lg border border-slate-700/50 hover:bg-slate-800 transition-all duration-200"
            title="流线动力学配置"
          >
            <Wind className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
            <span>流线控制板</span>
            <Sliders className="w-3 h-3 text-slate-400 ml-1" />
          </button>

          {isControlsOpen && (
            <div className="flex flex-col gap-2.5 p-3 w-56 bg-slate-950/95 text-slate-200 rounded-xl backdrop-blur-lg border border-slate-800 shadow-2xl animate-fade-in text-[11px] font-sans">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-teal-400" />
                  流线运动参数
                </span>
                <button 
                  onClick={() => setIsControlsOpen(false)}
                  className="text-slate-500 hover:text-slate-300 font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Streamline Mode Select */}
              <div className="flex flex-col gap-1">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Eye className="w-3 h-3 text-teal-400" />
                  流体流线模式
                </span>
                <div className="grid grid-cols-3 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800 text-[10px]">
                  <button
                    onClick={() => setStreamlineMode("streamlines")}
                    className={`py-1 rounded font-medium transition-colors ${streamlineMode === "streamlines" ? "bg-teal-600 text-white" : "text-slate-400 hover:text-slate-200"}`}
                  >
                    流线图
                  </button>
                  <button
                    onClick={() => setStreamlineMode("dots")}
                    className={`py-1 rounded font-medium transition-colors ${streamlineMode === "dots" ? "bg-teal-600 text-white" : "text-slate-400 hover:text-slate-200"}`}
                  >
                    粒子
                  </button>
                  <button
                    onClick={() => setStreamlineMode("none")}
                    className={`py-1 rounded font-medium transition-colors ${streamlineMode === "none" ? "bg-teal-600 text-white" : "text-slate-400 hover:text-slate-200"}`}
                  >
                    隐藏
                  </button>
                </div>
              </div>

              {/* Particle Density */}
              <div className="flex flex-col gap-1">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Layers className="w-3 h-3 text-teal-400" />
                  流体微粒密度 (Count)
                </span>
                <div className="grid grid-cols-3 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800 text-[10px]">
                  <button
                    onClick={() => setStreamlineDensity("low")}
                    className={`py-1 rounded font-medium transition-colors ${streamlineDensity === "low" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    低 (70)
                  </button>
                  <button
                    onClick={() => setStreamlineDensity("medium")}
                    className={`py-1 rounded font-medium transition-colors ${streamlineDensity === "medium" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    中 (170)
                  </button>
                  <button
                    onClick={() => setStreamlineDensity("high")}
                    className={`py-1 rounded font-medium transition-colors ${streamlineDensity === "high" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    高 (300)
                  </button>
                </div>
              </div>

              {/* Trail Length */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-slate-400 font-semibold">
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-teal-400" />
                    流线尾迹长度 (Trail)
                  </span>
                  <span className="font-mono text-teal-400 text-[10px]">{trailLength}</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="35"
                  value={trailLength}
                  onChange={(e) => setTrailLength(Number(e.target.value))}
                  className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-1 accent-teal-500 w-full"
                />
              </div>

              {/* Trail Mode Option */}
              <div className="flex flex-col gap-1 border-t border-slate-800 pt-2">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Wind className="w-3 h-3 text-teal-400" />
                  轨迹流线模式 (Trail Mode)
                </span>
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800 text-[10px]">
                  <button
                    onClick={() => setTrailMode("classic")}
                    className={`py-1 rounded font-medium transition-colors ${trailMode === "classic" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    几何折线 (Classic)
                  </button>
                  <button
                    onClick={() => setTrailMode("phosphor")}
                    className={`py-1 rounded font-medium transition-colors ${trailMode === "phosphor" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    荧光余晖 (Phosphor)
                  </button>
                </div>
                <p className="text-[9px] text-slate-500 mt-0.5 leading-normal">
                  {trailMode === "classic" 
                    ? "经典模式：粒子保留有限长度的历史，运动轨迹在流线变长时逐步更新。" 
                    : "余晖模式：通过半透明差值计算持续保留粒子漂移全轨迹，余晖消融过程平滑渐变。"}
                </p>
              </div>

              {/* Phosphor Fade Rate Slider */}
              {trailMode === "phosphor" && (
                <div className="flex flex-col gap-1 border-t border-slate-800 pt-2">
                  <div className="flex justify-between items-center text-slate-400 font-semibold">
                    <span className="flex items-center gap-1">
                      <Sliders className="w-3 h-3 text-teal-400" />
                      余晖滞留时长 (Retention)
                    </span>
                    <span className="font-mono text-teal-400 text-[10px]">{((1 - phosphorFade) * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.01"
                    max="0.25"
                    step="0.01"
                    value={phosphorFade}
                    onChange={(e) => setPhosphorFade(parseFloat(e.target.value))}
                    className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-1 accent-teal-500 w-full"
                  />
                  <p className="text-[8px] text-slate-500 leading-normal">
                    比率越高轨迹越长、荧光留存越久。
                  </p>
                </div>
              )}

              {/* Color Mode Select */}
              <div className="flex flex-col gap-1 border-t border-slate-800 pt-2">
                <span className="text-slate-400 font-semibold">流线渲染模式 (CFD Color)</span>
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800 text-[10px]">
                  <button
                    onClick={() => setColorMode("theme")}
                    className={`py-1 rounded font-medium transition-colors ${colorMode === "theme" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    主题静态色
                  </button>
                  <button
                    onClick={() => setColorMode("velocity")}
                    className={`py-1 rounded font-medium transition-colors ${colorMode === "velocity" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                  >
                    速度场热力色
                  </button>
                </div>
                <p className="text-[9px] text-slate-500 mt-0.5 leading-normal">
                  热力色基于流速大小通过科学配色方案渲染，实现高精度计算流体力学(CFD)流场可视化效果。
                </p>
              </div>

              {/* Scientific Colormap Picker */}
              <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-2">
                <span className="text-slate-400 font-semibold flex items-center gap-1">
                  <Palette className="w-3 h-3 text-teal-400" />
                  科学配色 (Colormaps)
                </span>
                <div className="grid grid-cols-2 gap-1 bg-slate-900/50 p-1 rounded border border-slate-800 text-[9px]">
                  {Object.keys(COLORMAPS).map((key) => {
                    const isSelected = colormap === key;
                    const gradientStyle = {
                      background: `linear-gradient(to right, ${COLORMAPS[key as keyof typeof COLORMAPS].map(c => `rgb(${c[0]},${c[1]},${c[2]})`).join(', ')})`
                    };
                    return (
                      <button
                        key={key}
                        onClick={() => setColormap(key as any)}
                        className={`flex flex-col gap-0.5 p-1 rounded border transition-colors ${
                          isSelected 
                            ? "bg-teal-600/20 border-teal-500 text-teal-300 font-bold" 
                            : "bg-slate-950 border-slate-900 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <span className="capitalize">{key}</span>
                        <div className="w-full h-1 rounded" style={gradientStyle} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Speed scale range slider */}
              <div className="flex flex-col gap-1 border-t border-slate-800 pt-2">
                <div className="flex justify-between items-center text-slate-400 font-semibold">
                  <span className="flex items-center gap-1">
                    <Sliders className="w-3 h-3 text-teal-400" />
                    标定速度上限 (Speed Scale)
                  </span>
                  <span className="font-mono text-teal-400 text-[10px]">{maxSpeedScale.toFixed(1)} m/s</span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="5.0"
                  step="0.2"
                  value={maxSpeedScale}
                  onChange={(e) => setMaxSpeedScale(parseFloat(e.target.value))}
                  className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-1 accent-teal-500 w-full"
                />
              </div>

              {/* CFD Pressure and Potential Energy Analysis */}
              <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                  <span>流场压力/势能分析热力图</span>
                  <button
                    onClick={() => setShowPressureHeatmap(!showPressureHeatmap)}
                    className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none ${
                      showPressureHeatmap ? "bg-teal-500" : "bg-slate-800"
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.25 transition-transform duration-200 ${
                        showPressureHeatmap ? "translate-x-4" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {showPressureHeatmap && (
                  <div className="flex flex-col gap-1.5 pl-1.5 border-l border-slate-800 mt-1">
                    {/* Heatmap Type select */}
                    <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800 text-[9px]">
                      <button
                        onClick={() => setHeatmapType("pressure")}
                        className={`py-0.5 rounded font-medium transition-colors ${heatmapType === "pressure" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                        title="伯努利无粘流体压力分布 P = C - 0.5 * rho * v^2"
                      >
                        压力标量场 P
                      </button>
                      <button
                        onClick={() => setHeatmapType("gradP")}
                        className={`py-0.5 rounded font-medium transition-colors ${heatmapType === "gradP" ? "bg-teal-600/80 text-white" : "text-slate-500 hover:text-slate-300"}`}
                        title="压力空间梯度变化率 |∇P|"
                      >
                        压力梯度 |∇P|
                      </button>
                    </div>

                    {/* Heatmap Opacity slider */}
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between items-center text-slate-400 font-semibold">
                        <span>热力图不透明度</span>
                        <span className="font-mono text-teal-400 text-[10px]">{Math.round(heatmapOpacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="0.8"
                        step="0.05"
                        value={heatmapOpacity}
                        onChange={(e) => setHeatmapOpacity(parseFloat(e.target.value))}
                        className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-0.5 accent-teal-500 w-full"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* LIC (Line Integral Convolution) Flow Texture Controls */}
              <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                  <span className="flex items-center gap-1">
                    <Grid className="w-3 h-3 text-cyan-400" />
                    线积分卷积 (LIC 纹理)
                  </span>
                  <button
                    onClick={() => setShowLIC(!showLIC)}
                    className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none ${
                      showLIC ? "bg-cyan-500" : "bg-slate-800"
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.25 transition-transform duration-200 ${
                        showLIC ? "translate-x-4" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {showLIC && (
                  <div className="flex flex-col gap-1.5 pl-1.5 border-l border-slate-800 mt-1 text-[10px]">
                    {/* LIC Color Mode selection */}
                    <div className="grid grid-cols-3 gap-1 bg-slate-900 p-0.5 rounded border border-slate-800 text-[8px] font-sans">
                      <button
                        onClick={() => setLicColorMode("gray")}
                        className={`py-0.5 rounded transition-colors ${licColorMode === "gray" ? "bg-cyan-600/80 text-white font-bold" : "text-slate-500 hover:text-slate-300"}`}
                      >
                        黑白丝
                      </button>
                      <button
                        onClick={() => setLicColorMode("colormap")}
                        className={`py-0.5 rounded transition-colors ${licColorMode === "colormap" ? "bg-cyan-600/80 text-white font-bold" : "text-slate-500 hover:text-slate-300"}`}
                      >
                        速度色
                      </button>
                      <button
                        onClick={() => setLicColorMode("neon")}
                        className={`py-0.5 rounded transition-colors ${licColorMode === "neon" ? "bg-cyan-600/80 text-white font-bold" : "text-slate-500 hover:text-slate-300"}`}
                      >
                        霓虹色
                      </button>
                    </div>

                    {/* LIC Length Slider */}
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between items-center text-slate-400">
                        <span>卷积步长 (L)</span>
                        <span className="font-mono text-cyan-400">{licLength}</span>
                      </div>
                      <input
                        type="range"
                        min="4"
                        max="24"
                        value={licLength}
                        onChange={(e) => setLicLength(Number(e.target.value))}
                        className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-0.5 accent-cyan-500 w-full"
                      />
                    </div>

                    {/* LIC Opacity Slider */}
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between items-center text-slate-400">
                        <span>纹理不透明度</span>
                        <span className="font-mono text-cyan-400">{Math.round(licOpacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.05"
                        value={licOpacity}
                        onChange={(e) => setLicOpacity(parseFloat(e.target.value))}
                        className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-0.5 accent-cyan-500 w-full"
                      />
                    </div>

                    {/* LIC Contrast Slider */}
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between items-center text-slate-400">
                        <span>纹理对比度</span>
                        <span className="font-mono text-cyan-400">{licContrast.toFixed(1)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.1"
                        value={licContrast}
                        onChange={(e) => setLicContrast(parseFloat(e.target.value))}
                        className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-0.5 accent-cyan-500 w-full"
                      />
                    </div>

                    {/* LIC Animation toggle & speed */}
                    <div className="flex items-center justify-between text-slate-400">
                      <span>流线动态流动</span>
                      <button
                        onClick={() => setLicAnimate(!licAnimate)}
                        className={`text-[8px] px-1.5 py-0.5 rounded font-medium border transition-colors ${
                          licAnimate ? "bg-cyan-500/10 border-cyan-500 text-cyan-400" : "bg-slate-900 border-slate-800 text-slate-500"
                        }`}
                      >
                        {licAnimate ? "ON" : "OFF"}
                      </button>
                    </div>

                    {licAnimate && (
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between items-center text-slate-400">
                          <span>流速比例</span>
                          <span className="font-mono text-cyan-400">{licSpeed.toFixed(1)}x</span>
                        </div>
                        <input
                          type="range"
                          min="0.5"
                          max="4.0"
                          step="0.2"
                          value={licSpeed}
                          onChange={(e) => setLicSpeed(parseFloat(e.target.value))}
                          className="h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-0.5 accent-cyan-500 w-full"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Sync arrows checkbox toggle */}
              <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-[10px] text-slate-400 font-semibold">
                <span>矢量箭头同步着色 (Quiver)</span>
                <button
                  onClick={() => setColorArrowsBySpeed(!colorArrowsBySpeed)}
                  className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none ${
                    colorArrowsBySpeed ? "bg-teal-500" : "bg-slate-800"
                  }`}
                >
                  <div
                    className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.25 transition-transform duration-200 ${
                      colorArrowsBySpeed ? "translate-x-4" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              {/* Show coordinate gridlines toggle */}
              <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-[10px] text-slate-400 font-semibold">
                <span className="flex items-center gap-1">
                  <Grid className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  显示正交坐标网格线
                </span>
                <button
                  onClick={() => setShowGridlines(!showGridlines)}
                  className={`w-8 h-4 rounded-full relative transition-colors duration-200 focus:outline-none ${
                    showGridlines ? "bg-teal-500" : "bg-slate-800"
                  }`}
                  title="在画布上显示高精度正交坐标网格，帮助准确定位积分边界"
                >
                  <div
                    className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.25 transition-transform duration-200 ${
                      showGridlines ? "translate-x-4" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative" style={{ width, height }}>
          <canvas
            id="vector-sandbox-canvas"
            ref={canvasRef}
            width={width}
            height={height}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            className="rounded-lg shadow-inner cursor-crosshair bg-[#faf9f6] border border-stone-100"
          />

          {/* Floating Live Velocity Tooltip */}
          {mousePos && probe && (
            <div 
              className="absolute pointer-events-none bg-slate-900/95 text-white p-2.5 rounded-lg shadow-xl border border-slate-700/50 flex flex-col gap-1 z-20 text-[11px] font-sans backdrop-blur-sm transition-all duration-75 select-none"
              style={{
                left: `${mousePos.px + 15}px`,
                top: `${mousePos.py + 15}px`,
                transform: (mousePos.px > width - 150) ? "translateX(-110%)" : "none",
              }}
            >
              <div className="flex items-center gap-1.5 border-b border-slate-800 pb-1 text-slate-300 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                <span>局部瞬时流动 (Local Velocity)</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[10px] mt-0.5">
                <span className="text-slate-400">坐标 (Coords):</span>
                <span className="text-slate-100 text-right">({probe.x.toFixed(2)}, {probe.y.toFixed(2)})</span>
                
                <span className="text-slate-400">横向分量 u (Fx):</span>
                <span className="text-teal-400 text-right font-semibold">{probe.fxVal.toFixed(3)} m/s</span>
                
                <span className="text-slate-400">纵向分量 v (Fy):</span>
                <span className="text-teal-400 text-right font-semibold">{probe.fyVal.toFixed(3)} m/s</span>
                
                <span className="text-slate-300 border-t border-slate-800 pt-0.5 mt-0.5 font-bold">总速度 |v|:</span>
                <span className="text-emerald-400 text-right border-t border-slate-800 pt-0.5 mt-0.5 font-bold">
                  {probe.magnitude.toFixed(3)} m/s
                </span>
              </div>
            </div>
          )}
        </div>

        {selection.type !== "none" && (
          <div className="absolute top-2 right-2 bg-stone-900/90 text-white text-xs px-2.5 py-1.5 rounded-md font-sans flex items-center gap-1.5 backdrop-blur-sm shadow">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            在画布上拖拽以框选积分区域
          </div>
        )}
      </div>

      {probe && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 w-full bg-white p-3 rounded-lg border border-stone-100 text-xs shadow-sm">
          <div className="flex flex-col">
            <span className="text-stone-400 font-sans">探测位置 (Probe Node)</span>
            <span className="font-mono font-medium text-stone-800">
              x: {probe.x.toFixed(3)}, y: {probe.y.toFixed(3)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-stone-400 font-sans">流速矢量 (Velocity)</span>
            <span className="font-mono font-medium text-stone-800">
              ({probe.fxVal.toFixed(2)}, {probe.fyVal.toFixed(2)}) m/s
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-stone-400 font-sans">散度通量 (Divergence)</span>
            <span className={`font-mono font-bold ${probe.divVal > 0.05 ? "text-rose-600" : probe.divVal < -0.05 ? "text-cyan-600" : "text-stone-800"}`}>
              {probe.divVal.toFixed(3)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-stone-400 font-sans">旋涡涡强 (Curl / Rot)</span>
            <span className={`font-mono font-bold ${Math.abs(probe.curlVal) > 0.05 ? "text-violet-600" : "text-stone-800"}`}>
              {probe.curlVal.toFixed(3)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
