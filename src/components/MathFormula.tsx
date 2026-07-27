import React, { useMemo } from "react";
import katex from "katex";
import { Sigma, BookOpen, Sparkles, Compass } from "lucide-react";

interface MathFormulaProps {
  fx: string;
  fy: string;
  divFormula: string;
  curlFormula: string;
  title?: string;
  isCompact?: boolean;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  fx,
  fy,
  divFormula,
  curlFormula,
  title = "流体动力学偏微分场控制方程 (Field Governing Equations)",
  isCompact = false,
}) => {
  // Safe formula builder
  const renderFormula = (tex: string, displayMode = false) => {
    try {
      return katex.renderToString(tex, {
        throwOnError: false,
        displayMode,
      });
    } catch (e) {
      return `<span class="text-rose-600 font-mono text-xs">${tex}</span>`;
    }
  };

  // Format formulas nicely for LaTeX
  const formattedFx = useMemo(() => {
    // Escape standard symbols or simplify for display
    return fx.replace(/\*/g, "\\cdot ");
  }, [fx]);

  const formattedFy = useMemo(() => {
    return fy.replace(/\*/g, "\\cdot ");
  }, [fy]);

  const formattedDiv = useMemo(() => {
    return divFormula.replace(/\*/g, "\\cdot ");
  }, [divFormula]);

  const formattedCurl = useMemo(() => {
    return curlFormula.replace(/\*/g, "\\cdot ");
  }, [curlFormula]);

  // Generate specific LaTeX equations
  const vectorFieldTex = `\\mathbf{F}(x, y) = \\left( ${formattedFx} \\right) \\mathbf{i} + \\left( ${formattedFy} \\right) \\mathbf{j}`;
  const divergenceTex = `\\nabla \\cdot \\mathbf{F} = \\frac{\\partial F_x}{\\partial x} + \\frac{\\partial F_y}{\\partial y} = ${formattedDiv}`;
  const curlTex = `(\\nabla \\times \\mathbf{F})_z = \\frac{\\partial F_y}{\\partial x} - \\frac{\\partial F_x}{\\partial y} = ${formattedCurl}`;

  // Gauss and Stokes theorem analogies
  const gaussTex = `\\iint_D (\\nabla \\cdot \\mathbf{F}) \\, dA = \\oint_{\\partial D} (\\mathbf{F} \\cdot \\mathbf{n}) \\, ds`;
  const stokesTex = `\\iint_D (\\nabla \\times \\mathbf{F})_z \\, dA = \\oint_{\\partial D} (\\mathbf{F} \\cdot \\mathbf{t}) \\, ds`;

  if (isCompact) {
    return (
      <div className="bg-slate-900 text-teal-400 border border-slate-800 p-3 rounded-lg flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[10px] font-mono shadow-sm">
        <div className="flex items-center gap-1.5 shrink-0 text-slate-300">
          <Sigma className="w-3.5 h-3.5 text-teal-400" />
          <span className="font-bold">实时场流方程 (Live Field Math):</span>
        </div>
        
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-slate-400">控制方程:</span>
          <span 
            className="text-white font-medium"
            dangerouslySetInnerHTML={{ __html: renderFormula(vectorFieldTex, false) }}
          />
        </div>

        <div className="flex items-center gap-1 shrink-0 border-l border-slate-800 pl-4">
          <span className="text-slate-400">散度算子:</span>
          <span 
            className="text-rose-300 font-medium"
            dangerouslySetInnerHTML={{ __html: renderFormula(divergenceTex, false) }}
          />
        </div>

        <div className="flex items-center gap-1 shrink-0 border-l border-slate-800 pl-4">
          <span className="text-slate-400">旋度算子:</span>
          <span 
            className="text-indigo-300 font-medium"
            dangerouslySetInnerHTML={{ __html: renderFormula(curlTex, false) }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col gap-4 animate-fade-in" id="math-formula-governing-card">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div className="flex items-center gap-2 text-slate-800">
          <Sigma className="w-4 h-4 text-teal-600" />
          <h3 className="text-xs font-bold tracking-tight uppercase text-slate-700">
            {title}
          </h3>
        </div>
        <span className="text-[9px] bg-teal-50 text-teal-600 px-1.5 py-0.5 rounded font-mono font-medium flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5" />
          KATEX DYNAMIC
        </span>
      </div>

      {/* Governing Equations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Field control */}
        <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold font-sans uppercase">
            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
            矢量速度场方程 (Velocity Field)
          </div>
          <div className="flex-1 flex items-center justify-center py-2.5 overflow-x-auto">
            <div 
              className="text-slate-900 font-serif text-sm select-all"
              dangerouslySetInnerHTML={{ __html: renderFormula(vectorFieldTex, true) }}
            />
          </div>
          <div className="text-[10px] text-slate-400 leading-normal border-t border-slate-100/50 pt-1.5">
            描述空间任意位置 <code className="font-mono bg-slate-100 px-0.5 rounded">(x,y)</code> 的流体宏观流速向量 F。
          </div>
        </div>

        {/* Divergence */}
        <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] text-rose-500 font-bold font-sans uppercase">
            <span className="w-1.5 h-1.5 bg-rose-400 rounded-full" />
            散度控制方程 (Divergence ∇·F)
          </div>
          <div className="flex-1 flex items-center justify-center py-2.5 overflow-x-auto">
            <div 
              className="text-rose-800 font-serif text-sm select-all"
              dangerouslySetInnerHTML={{ __html: renderFormula(divergenceTex, true) }}
            />
          </div>
          <div className="text-[10px] text-slate-400 leading-normal border-t border-slate-100/50 pt-1.5">
            刻画流体元体积微观膨胀或收缩的速率，是物理源头 (Source) 或汇聚点 (Sink) 的宏观量度。
          </div>
        </div>

        {/* Curl */}
        <div className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] text-indigo-500 font-bold font-sans uppercase">
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" />
            旋度控制方程 (Curl ∇×F)
          </div>
          <div className="flex-1 flex items-center justify-center py-2.5 overflow-x-auto">
            <div 
              className="text-indigo-800 font-serif text-sm select-all"
              dangerouslySetInnerHTML={{ __html: renderFormula(curlTex, true) }}
            />
          </div>
          <div className="text-[10px] text-slate-400 leading-normal border-t border-slate-100/50 pt-1.5">
            表征流体微元围绕轴线的自转角速度和剪切强度，反映流场中的涡量中心分布。
          </div>
        </div>
      </div>

      {/* Field Theory Dual Proof block */}
      <div className="bg-teal-50/30 border border-teal-100/60 p-3 rounded-lg text-[10px] leading-relaxed text-slate-600 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-start gap-1.5">
          <Compass className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-700">高维偏微分几何守恒类比：</span>
            本二维矢量场还严格服从微积分基本定理的二维拓扑变体：
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-serif font-semibold text-teal-950">
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-teal-600 font-sans">高斯定理:</span>
            <span dangerouslySetInnerHTML={{ __html: renderFormula(gaussTex, false) }} />
          </div>
          <div className="flex items-center gap-1 border-l border-teal-100 pl-4">
            <span className="text-[10px] text-teal-600 font-sans">斯托克斯定理:</span>
            <span dangerouslySetInnerHTML={{ __html: renderFormula(stokesTex, false) }} />
          </div>
        </div>
      </div>
    </div>
  );
};
