import React, { useMemo } from "react";
import { SelectionRegion } from "../types";
import { evaluateFieldDynamics } from "../utils/mathEvaluator";
import { Link, Zap, RefreshCw, Layers } from "lucide-react";

interface IntegralTheoremsProps {
  selection: SelectionRegion;
  setSelection: React.Dispatch<React.SetStateAction<SelectionRegion>>;
  evalFx: (x: number, y: number) => number;
  evalFy: (x: number, y: number) => number;
}

export const IntegralTheorems: React.FC<IntegralTheoremsProps> = ({
  selection,
  setSelection,
  evalFx,
  evalFy,
}) => {
  // Select rectangle or circle region presets
  const handleActivateRegion = (type: "rect" | "circle") => {
    if (type === "rect") {
      setSelection({
        type: "rect",
        startX: -1.5,
        startY: 1.5,
        endX: 1.5,
        endY: -1.5,
        centerX: 0,
        centerY: 0,
        radius: 0,
      });
    } else {
      setSelection({
        type: "circle",
        startX: 0,
        startY: 0,
        endX: 0,
        endY: 0,
        centerX: 0,
        centerY: 0,
        radius: 1.6,
      });
    }
  };

  const handleClearRegion = () => {
    setSelection({
      type: "none",
      startX: 0,
      startY: 0,
      endX: 0,
      endY: 0,
      centerX: 0,
      centerY: 0,
      radius: 0,
    });
  };

  // Perform Numerical Integrations of Gauss & Stokes
  const integrals = useMemo(() => {
    if (selection.type === "none") return null;

    let areaDoubleIntegralDiv = 0;
    let areaDoubleIntegralCurl = 0;
    let boundaryFlux = 0;
    let boundaryCirculation = 0;
    let area = 0;
    let perimeter = 0;

    const SAMPLES_GRID = 24; // 24x24 grid for double integral
    const SAMPLES_LINE = 80; // 80 points along boundary for path integral

    if (selection.type === "rect") {
      const xMin = Math.min(selection.startX, selection.endX);
      const xMax = Math.max(selection.startX, selection.endX);
      const yMin = Math.min(selection.startY, selection.endY);
      const yMax = Math.max(selection.startY, selection.endY);

      const dx = xMax - xMin;
      const dy = yMax - yMin;
      area = dx * dy;
      perimeter = 2 * (dx + dy);

      if (area > 1e-3) {
        // 1. Double Area Integral: sum(div * dA) and sum(curl * dA)
        const stepX = dx / SAMPLES_GRID;
        const stepY = dy / SAMPLES_GRID;
        const dA = stepX * stepY;

        for (let i = 0; i < SAMPLES_GRID; i++) {
          const x = xMin + stepX * (i + 0.5);
          for (let j = 0; j < SAMPLES_GRID; j++) {
            const y = yMin + stepY * (j + 0.5);
            const data = evaluateFieldDynamics(x, y, evalFx, evalFy);
            areaDoubleIntegralDiv += data.divVal * dA;
            areaDoubleIntegralCurl += data.curlVal * dA;
          }
        }

        // 2. Line Integral along boundary (Counter-clockwise traversal)
        // Edge 1: Bottom (xMin, yMin) -> (xMax, yMin). Normal = (0, -1), Tangent = (1, 0)
        let step = dx / SAMPLES_LINE;
        for (let k = 0; k < SAMPLES_LINE; k++) {
          const x = xMin + step * (k + 0.5);
          const y = yMin;
          const fx = evalFx(x, y);
          const fy = evalFy(x, y);
          // Normal dot F = -fy
          boundaryFlux += -fy * step;
          // Tangent dot F = fx
          boundaryCirculation += fx * step;
        }

        // Edge 2: Right (xMax, yMin) -> (xMax, yMax). Normal = (1, 0), Tangent = (0, 1)
        step = dy / SAMPLES_LINE;
        for (let k = 0; k < SAMPLES_LINE; k++) {
          const x = xMax;
          const y = yMin + step * (k + 0.5);
          const fx = evalFx(x, y);
          const fy = evalFy(x, y);
          // Normal dot F = fx
          boundaryFlux += fx * step;
          // Tangent dot F = fy
          boundaryCirculation += fy * step;
        }

        // Edge 3: Top (xMax, yMax) -> (xMin, yMax). Normal = (0, 1), Tangent = (-1, 0)
        step = dx / SAMPLES_LINE;
        for (let k = 0; k < SAMPLES_LINE; k++) {
          const x = xMax - step * (k + 0.5);
          const y = yMax;
          const fx = evalFx(x, y);
          const fy = evalFy(x, y);
          // Normal dot F = fy
          boundaryFlux += fy * step;
          // Tangent dot F = -fx
          boundaryCirculation += -fx * step;
        }

        // Edge 4: Left (xMin, yMax) -> (xMin, yMin). Normal = (-1, 0), Tangent = (0, -1)
        step = dy / SAMPLES_LINE;
        for (let k = 0; k < SAMPLES_LINE; k++) {
          const x = xMin;
          const y = yMax - step * (k + 0.5);
          const fx = evalFx(x, y);
          const fy = evalFy(x, y);
          // Normal dot F = -fx
          boundaryFlux += -fx * step;
          // Tangent dot F = -fy
          boundaryCirculation += -fy * step;
        }
      }
    } else if (selection.type === "circle") {
      const cx = selection.centerX;
      const cy = selection.centerY;
      const r = selection.radius;
      area = Math.PI * r * r;
      perimeter = 2 * Math.PI * r;

      if (r > 1e-3) {
        // 1. Double Area Integral: sample inside circle
        // We use polar coordinate integration mesh for better circular coverage
        const stepR = r / SAMPLES_GRID;
        const stepTheta = (2 * Math.PI) / SAMPLES_GRID;

        for (let i = 0; i < SAMPLES_GRID; i++) {
          const currR = stepR * (i + 0.5);
          const dA = currR * stepR * stepTheta; // r dr dtheta
          for (let j = 0; j < SAMPLES_GRID; j++) {
            const theta = stepTheta * (j + 0.5);
            const x = cx + currR * Math.cos(theta);
            const y = cy + currR * Math.sin(theta);

            const data = evaluateFieldDynamics(x, y, evalFx, evalFy);
            areaDoubleIntegralDiv += data.divVal * dA;
            areaDoubleIntegralCurl += data.curlVal * dA;
          }
        }

        // 2. Line Boundary Integral around circle (Counter-clockwise)
        const dTheta = (2 * Math.PI) / SAMPLES_LINE;
        const ds = r * dTheta; // Arc length element

        for (let k = 0; k < SAMPLES_LINE; k++) {
          const theta = dTheta * (k + 0.5);
          const x = cx + r * Math.cos(theta);
          const y = cy + r * Math.sin(theta);

          const fx = evalFx(x, y);
          const fy = evalFy(x, y);

          // Outward Unit Normal = (cos(theta), sin(theta))
          const normalDotF = fx * Math.cos(theta) + fy * Math.sin(theta);
          boundaryFlux += normalDotF * ds;

          // Counter-Clockwise Unit Tangent = (-sin(theta), cos(theta))
          const tangentDotF = -fx * Math.sin(theta) + fy * Math.cos(theta);
          boundaryCirculation += tangentDotF * ds;
        }
      }
    }

    return {
      areaDoubleIntegralDiv,
      areaDoubleIntegralCurl,
      boundaryFlux,
      boundaryCirculation,
      area,
      perimeter,
    };
  }, [selection, evalFx, evalFy]);

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm flex flex-col gap-5" id="integral-theorems-workspace">
      <div className="flex flex-col gap-1.5 border-b border-stone-100 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-800">
            <Layers className="w-5 h-5" />
            <h2 className="text-lg font-medium tracking-tight font-sans text-stone-800">02. 定理桥梁分析 (Integral Theorems)</h2>
          </div>
          {selection.type !== "none" && (
            <button
              onClick={handleClearRegion}
              className="text-xs text-rose-500 hover:text-rose-600 border border-rose-100 bg-rose-50 hover:bg-rose-100/50 px-2 py-1 rounded transition font-sans"
            >
              清除框选
            </button>
          )}
        </div>
        <p className="text-xs text-stone-500 font-sans">
          建立微观微分算子（散度/旋度）与宏观几何边界闭合积分的几何桥梁。点击下方按钮直接放置预设区域，或在画布上拖拽任意框选。
        </p>
      </div>

      {/* Control Presets */}
      {selection.type === "none" ? (
        <div className="flex flex-col items-center justify-center py-6 border-2 border-dashed border-stone-200 rounded-lg bg-stone-50/50 gap-3">
          <span className="text-xs text-stone-400 font-sans text-center px-4 leading-relaxed">
            目前尚未框选闭合区域。你可以直接拖拽画布，或快捷生成经典几何积分边界：
          </span>
          <div className="flex gap-2 text-xs font-sans">
            <button
              onClick={() => handleActivateRegion("rect")}
              className="px-3 py-1.5 bg-cyan-850 hover:bg-cyan-900 text-white rounded shadow-sm transition"
            >
              部署高斯矩形区域 (2D Box)
            </button>
            <button
              onClick={() => handleActivateRegion("circle")}
              className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded shadow-sm transition"
            >
              部署循环圆形区域 (Circle)
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5 animate-fade-in">
          {/* Area Parameters */}
          <div className="grid grid-cols-3 gap-2 text-xs bg-stone-50 p-2.5 rounded-lg border border-stone-100 text-stone-600 font-sans">
            <div>
              区域形状: <span className="font-semibold text-stone-850 font-mono">{selection.type === "rect" ? "矩形区域" : "圆形区域"}</span>
            </div>
            <div>
              内部总面积: <span className="font-semibold text-stone-850 font-mono">{integrals?.area.toFixed(3)} m²</span>
            </div>
            <div>
              边界总周长: <span className="font-semibold text-stone-850 font-mono">{integrals?.perimeter.toFixed(3)} m</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* GAUSS DIVERGENCE THEOREM CARD */}
            <div className="border border-rose-100 rounded-xl p-4 flex flex-col gap-3 bg-rose-50/10">
              <div className="flex items-center gap-2 text-rose-800">
                <Zap className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider font-sans">高斯散度定理 (Gauss Theorem)</h3>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed font-sans">
                微观上，区域内每个微分气球产生的“总膨胀量”（体积积分），必定等价于宏观边界上向外喷射出来的净流体“边界净通量”。
              </p>

              {/* Math equation */}
              <div className="bg-white/90 border border-rose-100/50 p-2 rounded text-center text-xs text-stone-800 font-mono italic shadow-sm">
                ∬_D (∇ · F) dA ＝ ∮_∂D (F · n) ds
              </div>

              {/* LIVE VALUE COMPARISON */}
              <div className="flex flex-col gap-2 mt-2 bg-white/70 p-3 rounded-lg border border-rose-100/50 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-stone-500">1. 内部积分 ∬ (∇·F) dA</span>
                  <span className="font-mono font-bold text-rose-600 text-sm">
                    {integrals ? integrals.areaDoubleIntegralDiv.toFixed(5) : "0.00"}
                  </span>
                </div>
                <div className="border-t border-rose-100/40 my-1" />
                <div className="flex justify-between items-center">
                  <span className="text-stone-500">2. 边界净通量 ∮ (F·n) ds</span>
                  <span className="font-mono font-bold text-rose-600 text-sm">
                    {integrals ? integrals.boundaryFlux.toFixed(5) : "0.00"}
                  </span>
                </div>
                <div className="border-t border-rose-100/40 my-1" />
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-stone-400">定理吻合度误差</span>
                  <span className="font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-bold">
                    {integrals && integrals.area > 0
                      ? `${Math.max(0, 100 - Math.abs(integrals.areaDoubleIntegralDiv - integrals.boundaryFlux) * 100).toFixed(4)}%`
                      : "100.00%"}
                  </span>
                </div>
              </div>
            </div>

            {/* STOKES THEOREM CARD */}
            <div className="border border-violet-100 rounded-xl p-4 flex flex-col gap-3 bg-violet-50/10">
              <div className="flex items-center gap-2 text-violet-800">
                <Link className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider font-sans">斯托克斯定理 (Stokes Theorem)</h3>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed font-sans">
                区域内所有微分小风扇相互咬合旋转（面积积分），其相邻叶轮流速内耗对消，最终叠加出最外围无对消边界上的“边界环量”。
              </p>

              {/* Math equation */}
              <div className="bg-white/90 border border-violet-100/50 p-2 rounded text-center text-xs text-stone-800 font-mono italic shadow-sm">
                ∬_D (∇ × F)_z dA ＝ ∮_∂D (F · t) ds
              </div>

              {/* LIVE VALUE COMPARISON */}
              <div className="flex flex-col gap-2 mt-2 bg-white/70 p-3 rounded-lg border border-violet-100/50 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-stone-500">1. 内部积分 ∬ (∇×F)z dA</span>
                  <span className="font-mono font-bold text-violet-600 text-sm">
                    {integrals ? integrals.areaDoubleIntegralCurl.toFixed(5) : "0.00"}
                  </span>
                </div>
                <div className="border-t border-violet-100/40 my-1" />
                <div className="flex justify-between items-center">
                  <span className="text-stone-500">2. 边界环量 ∮ (F·t) ds</span>
                  <span className="font-mono font-bold text-violet-600 text-sm">
                    {integrals ? integrals.boundaryCirculation.toFixed(5) : "0.00"}
                  </span>
                </div>
                <div className="border-t border-violet-100/40 my-1" />
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-stone-400">定理吻合度误差</span>
                  <span className="font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-bold">
                    {integrals && integrals.area > 0
                      ? `${Math.max(0, 100 - Math.abs(integrals.areaDoubleIntegralCurl - integrals.boundaryCirculation) * 100).toFixed(4)}%`
                      : "100.00%"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
