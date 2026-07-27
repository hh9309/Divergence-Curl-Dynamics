export interface VectorField {
  id: string;
  name: string;
  fx: string; // formula string for x component
  fy: string; // formula string for y component
  description: string;
  category: "流体动力学" | "电磁学" | "经典基础场" | "自定义";
  divFormula: string; // mathematical representation of divergence
  curlFormula: string; // mathematical representation of curl
  isZeroDiv: boolean | "variable"; // Is divergence zero everywhere?
  isZeroCurl: boolean | "variable"; // Is curl zero everywhere?
}

export interface Particle {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  history: { x: number; y: number }[];
  color?: string;
  vx?: number;
  vy?: number;
}

export interface ProbeData {
  x: number;
  y: number;
  fxVal: number;
  fyVal: number;
  magnitude: number;
  divVal: number;
  curlVal: number;
}

export interface SelectionRegion {
  type: "rect" | "circle" | "none";
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  centerX: number;
  centerY: number;
  radius: number;
}

export interface SharedPreset {
  id: string;
  name: string;
  fx: string;
  fy: string;
  creator: string;
  likes: number;
  timestamp: string;
}
