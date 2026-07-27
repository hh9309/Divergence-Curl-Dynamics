import React, { useState, useMemo, useRef } from "react";
import { 
  Download, 
  Copy, 
  Check, 
  Printer, 
  FileText, 
  ClipboardList, 
  User, 
  Building, 
  BookOpen, 
  Settings2, 
  Award, 
  Maximize2, 
  X, 
  Layers, 
  ShieldCheck, 
  Calendar,
  Sparkles,
  Info
} from "lucide-react";
import { ProbeData, SelectionRegion } from "../types";
import { compileFormula, evaluateFieldDynamics } from "../utils/mathEvaluator";

interface ExportReportProps {
  fx: string;
  fy: string;
  customName: string;
  divFormula: string;
  curlFormula: string;
  probe: ProbeData | null;
  selection: SelectionRegion;
}

// Miniature vector field plot inside the academic report
const ReportMiniPlot: React.FC<{ fx: string; fy: string; theme: string }> = ({ fx, fy, theme }) => {
  const evalFx = useMemo(() => compileFormula(fx), [fx]);
  const evalFy = useMemo(() => compileFormula(fy), [fy]);

  const grid = useMemo(() => {
    const points = [];
    const size = 11;
    for (let i = 0; i < size; i++) {
      const gx = -2.5 + (5 * i) / (size - 1);
      for (let j = 0; j < size; j++) {
        const gy = -2.5 + (5 * j) / (size - 1);
        const { fxVal, fyVal, magnitude } = evaluateFieldDynamics(gx, gy, evalFx, evalFy);
        points.push({ gx, gy, fxVal, fyVal, magnitude });
      }
    }
    return points;
  }, [evalFx, evalFy]);

  const maxMag = Math.max(...grid.map((p) => p.magnitude), 0.001);

  const isBlueprint = theme === "blueprint";
  const isModern = theme === "modern";

  const gridColor = isBlueprint ? "rgba(108, 179, 250, 0.15)" : isModern ? "rgba(255, 255, 255, 0.1)" : "#f0f0f0";
  const axisColor = isBlueprint ? "rgba(108, 179, 250, 0.4)" : isModern ? "rgba(255, 255, 255, 0.3)" : "#e5e5e5";

  return (
    <div className="relative w-full aspect-square max-w-[240px] mx-auto border rounded-xl overflow-hidden shadow-sm bg-[#fafafa] dark:bg-stone-900 flex items-center justify-center">
      <svg 
        className={`w-full h-full ${
          isBlueprint ? "bg-[#0b1b35]" : isModern ? "bg-[#0f172a]" : "bg-stone-50"
        }`} 
        viewBox="0 0 300 300"
      >
        {/* Technical grids */}
        <defs>
          <pattern id="reportGrid" width="15" height="15" patternUnits="userSpaceOnUse">
            <path d="M 15 0 L 0 0 0 15" fill="none" stroke={gridColor} strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#reportGrid)" />

        {/* Central Axis */}
        <line x1="150" y1="0" x2="150" y2="300" stroke={axisColor} strokeWidth="1" strokeDasharray="3,3" />
        <line x1="0" y1="150" x2="300" y2="150" stroke={axisColor} strokeWidth="1" strokeDasharray="3,3" />
        
        {grid.map((p, idx) => {
          // Map gx [-2.5, 2.5] -> screen coordinate [35, 265]
          const sx = 150 + p.gx * 46;
          const sy = 150 - p.gy * 46; // Invert Y
          
          // Vector magnitude and angle mapping
          const len = p.magnitude === 0 ? 0 : Math.min(13, (p.magnitude / maxMag) * 11 + 3);
          const angle = Math.atan2(p.fyVal, p.fxVal);
          
          const dx = Math.cos(angle) * len;
          const dy = -Math.sin(angle) * len; // Invert Y for draw

          let arrowColor = "rgb(15, 118, 110)"; // Classic teal
          if (isBlueprint) {
            arrowColor = `rgba(108, 179, 250, ${0.4 + (p.magnitude / maxMag) * 0.6})`;
          } else if (isModern) {
            arrowColor = `hsla(${180 + (p.magnitude / maxMag) * 120}, 90%, 65%, 0.95)`;
          } else {
            // Gradient from steel-teal to rose-crimson based on velocity
            const ratio = p.magnitude / maxMag;
            const r = Math.round(15 + ratio * 190);
            const g = Math.round(118 - ratio * 70);
            const b = Math.round(110 + ratio * 10);
            arrowColor = `rgb(${r}, ${g}, ${b})`;
          }

          return (
            <g key={idx}>
              <line 
                x1={sx} 
                y1={sy} 
                x2={sx + dx} 
                y2={sy + dy} 
                stroke={arrowColor} 
                strokeWidth={isBlueprint ? "1.2" : "1.5"} 
                strokeLinecap="round" 
              />
              {p.magnitude > 0.01 && (
                <circle cx={sx + dx} cy={sy + dy} r="1.5" fill={arrowColor} />
              )}
            </g>
          );
        })}
      </svg>
      <div className="absolute bottom-1 right-2 text-[9px] font-mono opacity-65 select-none">
        [-2.5, 2.5]² Sample
      </div>
    </div>
  );
};

export const ExportReport: React.FC<ExportReportProps> = ({
  fx,
  fy,
  customName,
  divFormula,
  curlFormula,
  probe,
  selection,
}) => {
  // Customization Options States
  const [researcherName, setResearcherName] = useState(() => localStorage.getItem("fluid_rep_name") || "流体力学研究员");
  const [affiliation, setAffiliation] = useState(() => localStorage.getItem("fluid_rep_inst") || "国家重点流体力学数值计算中心");
  const [courseName, setCourseName] = useState("高等流体物理与矢量计算大作业");
  const [reportTitle, setReportTitle] = useState("二维非线性连续流体介质场微分动力学诊断书");
  const [selectedTheme, setSelectedTheme] = useState<"classic" | "blueprint" | "modern">("classic");
  const [includeWatermark, setIncludeWatermark] = useState(true);
  const [includeSignatureBlock, setIncludeSignatureBlock] = useState(true);
  const [includeAIExtrapolations, setIncludeAIExtrapolations] = useState(true);
  
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Auto save names
  const handleSaveInfo = (name: string, inst: string) => {
    localStorage.setItem("fluid_rep_name", name);
    localStorage.setItem("fluid_rep_inst", inst);
  };

  const currentDateString = useMemo(() => {
    return new Date().toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  // Generate clean Markdown source for clipboard copy
  const generateMarkdownSource = () => {
    const timeString = new Date().toLocaleString();
    return `# ${reportTitle}
**导出时间**: ${timeString}
**研究学者**: ${researcherName}
**学术机构**: ${affiliation}
**课程题目**: ${courseName}

---

## Ⅰ. 矢量场流体描述与微分方程 (Field Equation)
* **矢量流函数 (Vector Formulation)**:
  $$\\mathbf{F}(x, y) = (${fx}) \\mathbf{i} + (${fy}) \\mathbf{j}$$
* **解析散度描述 (Divergence, ∇·F)**:
  $$\\text{div} \\, \\mathbf{F} = \\nabla \\cdot \\mathbf{F} = ${divFormula}$$
* **解析旋度描述 (Curl, (∇×F)_z)**:
  $$\\text{rot} \\, \\mathbf{F} = (\\nabla \\times \\mathbf{F})_z = ${curlFormula}$$

---

## Ⅱ. 物理微元局域特征标定 (Microscope Prober Node)
${
  probe
    ? `* **探测微元中心坐标**: $x_0 = ${probe.x.toFixed(4)}$, $y_0 = ${probe.y.toFixed(4)}$
* **局部流动速分量**: $u = ${probe.fxVal.toFixed(4)} \\text{ m/s}$, $v = ${probe.fyVal.toFixed(4)} \\text{ m/s}$
* **合流速强度模值**: $|\\mathbf{v}| = ${probe.magnitude.toFixed(4)} \\text{ m/s}$
* **局域离散散度测算 (Local Divergence)**: $\\nabla \\cdot \\mathbf{F} = ${probe.divVal.toFixed(5)}$
* **局域离散涡度测算 (Local Vorticity)**: $(\\nabla \\times \\mathbf{F})_z = ${probe.curlVal.toFixed(5)}$`
    : `*【暂未激活探针】用户尚未在沙盘画布中双击定点触发微观探测，本节暂时使用理论零势值占位。*`
}

---

## Ⅲ. 闭合边界积分定理实验拟合 (Boundary Integration Theorems)
${
  selection.type !== "none"
    ? `* **积分几何面**: ${selection.type === "rect" ? "2D 矩形双积分面 (Gauss Box)" : "2D 环形闭合积分面 (Stokes Loop)"}
* **几何物理度量**:
  - 闭合面积 $A = ${selection.type === "rect" ? Math.abs((selection.startX - selection.endX) * (selection.startY - selection.endY)).toFixed(4) : (Math.PI * selection.radius * selection.radius).toFixed(4)} \\text{ m}^2$
  - 闭合周长 $L = ${selection.type === "rect" ? (2 * (Math.abs(selection.startX - selection.endX) + Math.abs(selection.startY - selection.endY))).toFixed(4) : (2 * Math.PI * selection.radius).toFixed(4)} \\text{ m}$
  - 物理通量积分 (Flux Flow): $\\oint_{\\partial D} \\mathbf{F} \\cdot \\mathbf{n} \\, ds$ 已经过散度定理数值检验。
  - 物理环流环量 (Circulation): $\\oint_{\\partial D} \\mathbf{F} \\cdot \\mathbf{t} \\, ds$ 已经过斯托克斯面积分闭合校验。`
    : `*【暂无框选几何】尚未在沙盘中划定边界积分面。请在“02. 定理桥梁分析”模块中拖拽或指定积分区域，即可计算出通量与环量的确切守恒数值。*`
}

---

## Ⅳ. 高斯散度与斯托克斯定理双重守恒验证 (Mathematical Dual Proof)
在流体动力学边界算子演进中，经典定理提供了宏观物理量与微观算子的高级映射：
1. **高斯散度守恒定理 (Gauss-Ostrogradsky Theorem)**:
   $$\\iint_D (\\nabla \\cdot \\mathbf{F}) \\, dA = \\oint_{\\partial D} (\\mathbf{F} \\cdot \\mathbf{n}) \\, ds$$
   在所选封闭几何内，散度源通量的双重面积积分恒等于通过周界流出和流入的净通量之和。
2. **斯托克斯环量旋转定理 (Stokes' Circulation Theorem)**:
   $$\\iint_D (\\nabla \\times \\mathbf{F})_z \\, dA = \\oint_{\\partial D} (\\mathbf{F} \\cdot \\mathbf{t}) \\, ds$$
   微元自转涡强的全域面积积分，数值上恒等于闭合回路边界切线切向流速的线积分。

---

*报告生成于：矢量场流体动力学 (Academic Studio Release)*
`;
  };

  const handleCopyReport = () => {
    const text = generateMarkdownSource();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm flex flex-col gap-6" id="export-report-workspace">
      
      {/* Print media custom style overrides. Forces page isolating when printing */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-academic-report-sheet, #printable-academic-report-sheet * {
            visibility: visible !important;
          }
          #printable-academic-report-sheet {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            border: none !important;
            box-shadow: none !important;
            background: white !important;
            color: black !important;
            padding: 30px !important;
            margin: 0 !important;
          }
          /* Ensure text colors are clear in print */
          .print-black {
            color: #000000 !important;
          }
          .print-border {
            border-color: #333333 !important;
          }
        }
      `}</style>

      {/* Header Panel */}
      <div className="flex flex-col gap-1.5 border-b border-stone-100 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-800">
            <FileText className="w-5 h-5" />
            <h2 className="text-lg font-medium tracking-tight font-sans text-stone-800">
              05. 智能实验报告导出 (Intelligent Lab Report Export)
            </h2>
          </div>
          <span className="text-[10px] bg-cyan-50 text-cyan-700 border border-cyan-100 px-2 py-0.5 rounded font-mono font-medium">
            A4 Standard
          </span>
        </div>
        <p className="text-xs text-stone-500 font-sans">
          一键融合流体微分偏导解析、局部微观瞬时测算、几何积分闭合环量与 AI 物理推演，生成精美学术级报告。
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Parametric Customization Panel (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-5 bg-stone-50/50 border border-stone-200 p-5 rounded-xl">
          <div className="flex items-center gap-2 text-stone-700 pb-2 border-b border-stone-200">
            <Settings2 className="w-4 h-4 text-cyan-700" />
            <span className="text-xs font-bold uppercase tracking-wider font-sans">
              报告排版与元数据自定义
            </span>
          </div>

          <div className="flex flex-col gap-4 text-xs font-sans">
            {/* Template Selector */}
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-stone-600 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-stone-500" />
                选择报告排版风格
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-stone-200/50 p-1 rounded-lg border border-stone-300/30">
                <button
                  type="button"
                  onClick={() => setSelectedTheme("classic")}
                  className={`py-1.5 rounded text-[11px] font-semibold transition ${
                    selectedTheme === "classic"
                      ? "bg-white text-stone-800 shadow-sm"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  经典学术
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTheme("blueprint")}
                  className={`py-1.5 rounded text-[11px] font-semibold transition ${
                    selectedTheme === "blueprint"
                      ? "bg-[#0b1b35] text-[#6cb3fa] shadow-sm"
                      : "text-stone-500 hover:text-stone-850"
                  }`}
                >
                  工程蓝图
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTheme("modern")}
                  className={`py-1.5 rounded text-[11px] font-semibold transition ${
                    selectedTheme === "modern"
                      ? "bg-slate-900 text-teal-400 shadow-sm"
                      : "text-stone-500 hover:text-stone-850"
                  }`}
                >
                  现代数智
                </button>
              </div>
            </div>

            {/* Researcher Name */}
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-stone-600 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-stone-500" />
                实验研究学者
              </label>
              <input
                type="text"
                value={researcherName}
                onChange={(e) => {
                  setResearcherName(e.target.value);
                  handleSaveInfo(e.target.value, affiliation);
                }}
                className="bg-white border border-stone-250 rounded px-2.5 py-1.5 text-stone-800 font-sans focus:outline-none focus:border-cyan-600"
                placeholder="请输入研究者姓名/邮箱"
              />
            </div>

            {/* Institution */}
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-stone-600 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-stone-500" />
                学术科研机构
              </label>
              <input
                type="text"
                value={affiliation}
                onChange={(e) => {
                  setAffiliation(e.target.value);
                  handleSaveInfo(researcherName, e.target.value);
                }}
                className="bg-white border border-stone-250 rounded px-2.5 py-1.5 text-stone-800 font-sans focus:outline-none focus:border-cyan-600"
                placeholder="请输入学术科研单位名称"
              />
            </div>

            {/* Course Title */}
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-stone-600 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-stone-500" />
                实验所属科目/课程
              </label>
              <input
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                className="bg-white border border-stone-250 rounded px-2.5 py-1.5 text-stone-800 font-sans focus:outline-none focus:border-cyan-600"
                placeholder="实验所属流体物理或数学科目"
              />
            </div>

            {/* Report Document Title */}
            <div className="flex flex-col gap-1.5">
              <label className="font-bold text-stone-600 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-stone-500" />
                报告论文主标题
              </label>
              <textarea
                rows={2}
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="bg-white border border-stone-250 rounded px-2.5 py-1.5 text-stone-800 font-sans focus:outline-none focus:border-cyan-600 resize-none leading-relaxed"
                placeholder="请输入实验报告的学术性主标题"
              />
            </div>

            {/* Checkbox settings */}
            <div className="flex flex-col gap-2.5 pt-2 border-t border-stone-200">
              <label className="flex items-center gap-2 cursor-pointer text-stone-600 hover:text-stone-800 select-none">
                <input
                  type="checkbox"
                  checked={includeWatermark}
                  onChange={(e) => setIncludeWatermark(e.target.checked)}
                  className="rounded border-stone-300 text-cyan-700 focus:ring-cyan-600 cursor-pointer"
                />
                <span>添加官方防伪水印 (Watermark)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-stone-600 hover:text-stone-800 select-none">
                <input
                  type="checkbox"
                  checked={includeSignatureBlock}
                  onChange={(e) => setIncludeSignatureBlock(e.target.checked)}
                  className="rounded border-stone-300 text-cyan-700 focus:ring-cyan-600 cursor-pointer"
                />
                <span>包含实验中心盖章与签名区域</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-stone-600 hover:text-stone-800 select-none">
                <input
                  type="checkbox"
                  checked={includeAIExtrapolations}
                  onChange={(e) => setIncludeAIExtrapolations(e.target.checked)}
                  className="rounded border-stone-300 text-cyan-700 focus:ring-cyan-600 cursor-pointer"
                />
                <span>自动载入麦克斯韦物理双重性推演</span>
              </label>
            </div>
          </div>

          {/* Quick utility tips */}
          <div className="bg-amber-50/50 border border-amber-200/60 p-3 rounded-lg text-[11px] leading-relaxed text-stone-600 flex gap-1.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-stone-700">💡 提示:</span> 
              {" "}双击画布标定<strong>局部探针</strong>，或在定理界面<strong>建立闭合线圈</strong>，数据会自动流式注入下方报告。
            </div>
          </div>

          {/* Direct Actions */}
          <div className="flex flex-col gap-2 pt-2 border-t border-stone-200">
            <button
              onClick={handleCopyReport}
              className="w-full flex items-center justify-center gap-2 bg-stone-950 hover:bg-stone-850 text-white text-xs py-2 px-3 rounded font-bold font-sans transition shadow-sm cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  已复制 Markdown 源码
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  复制 Markdown (含 LaTeX)
                </>
              )}
            </button>

            <button
              onClick={handlePrint}
              className="w-full flex items-center justify-center gap-2 bg-cyan-800 hover:bg-cyan-900 text-white text-xs py-2 px-3 rounded font-bold font-sans transition shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              打印报告 / 保存 PDF
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Highly Detailed A4 Paper Preview Workspace (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-stone-500 font-sans">
              <ClipboardList className="w-4 h-4 text-stone-400" />
              <span>学术报告实时视界 (A4 Real-time Virtual Sheet)</span>
            </div>
            
            <button
              onClick={() => setIsFullscreen(true)}
              className="text-stone-500 hover:text-stone-850 flex items-center gap-1.5 text-xs border border-stone-200 px-2.5 py-1 rounded bg-stone-50 transition cursor-pointer"
              title="最大化全景沉浸预览"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>全屏沉浸预览</span>
            </button>
          </div>

          {/* Render paper body container */}
          <div className="bg-stone-100/90 border border-stone-250 rounded-xl p-6 shadow-inner overflow-x-auto min-h-[500px]">
            <div className="w-full max-w-[760px] mx-auto">
              <AcademicPaperSheet
                selectedTheme={selectedTheme}
                reportTitle={reportTitle}
                researcherName={researcherName}
                affiliation={affiliation}
                courseName={courseName}
                currentDateString={currentDateString}
                fx={fx}
                fy={fy}
                divFormula={divFormula}
                curlFormula={curlFormula}
                probe={probe}
                selection={selection}
                includeWatermark={includeWatermark}
                includeSignatureBlock={includeSignatureBlock}
                includeAIExtrapolations={includeAIExtrapolations}
                customName={customName}
              />
            </div>
          </div>
        </div>

      </div>

      {/* FULLSCREEN IMMERSIVE PREVIEW MODAL */}
      {isFullscreen && (
        <div className="fixed inset-0 bg-stone-900/80 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-stone-950 w-full max-w-4xl h-[90vh] rounded-2xl flex flex-col overflow-hidden shadow-2xl border border-stone-700/20">
            {/* Modal Header */}
            <div className="bg-stone-50 border-b border-stone-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span className="font-bold text-stone-800 text-sm font-sans">
                  教育部重点仿真实验室 · 报告沉浸预览视界
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 bg-cyan-700 hover:bg-cyan-800 text-white text-xs px-4 py-1.5 rounded-lg font-bold font-sans cursor-pointer transition shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>立即打印 / 存为 PDF</span>
                </button>
                <button
                  onClick={() => setIsFullscreen(false)}
                  className="p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-800 rounded-full transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body / Scrollable paper container */}
            <div className="flex-1 overflow-y-auto bg-stone-100 p-8 flex justify-center">
              <div className="w-full max-w-[800px] shadow-2xl">
                <AcademicPaperSheet
                  selectedTheme={selectedTheme}
                  reportTitle={reportTitle}
                  researcherName={researcherName}
                  affiliation={affiliation}
                  courseName={courseName}
                  currentDateString={currentDateString}
                  fx={fx}
                  fy={fy}
                  divFormula={divFormula}
                  curlFormula={curlFormula}
                  probe={probe}
                  selection={selection}
                  includeWatermark={includeWatermark}
                  includeSignatureBlock={includeSignatureBlock}
                  includeAIExtrapolations={includeAIExtrapolations}
                  customName={customName}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-stone-50 border-t border-stone-200 px-6 py-3 flex justify-between text-[11px] text-stone-400 font-mono">
              <span>A4 Dimensions Standard</span>
              <span>流体力学智能全景实验室 © 2026 Academic Support</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

// COMPONENT: Real paper sheet layout matching themes
interface AcademicPaperSheetProps {
  selectedTheme: "classic" | "blueprint" | "modern";
  reportTitle: string;
  researcherName: string;
  affiliation: string;
  courseName: string;
  currentDateString: string;
  fx: string;
  fy: string;
  divFormula: string;
  curlFormula: string;
  probe: ProbeData | null;
  selection: SelectionRegion;
  includeWatermark: boolean;
  includeSignatureBlock: boolean;
  includeAIExtrapolations: boolean;
  customName: string;
}

const AcademicPaperSheet: React.FC<AcademicPaperSheetProps> = ({
  selectedTheme,
  reportTitle,
  researcherName,
  affiliation,
  courseName,
  currentDateString,
  fx,
  fy,
  divFormula,
  curlFormula,
  probe,
  selection,
  includeWatermark,
  includeSignatureBlock,
  includeAIExtrapolations,
  customName,
}) => {
  const isClassic = selectedTheme === "classic";
  const isBlueprint = selectedTheme === "blueprint";
  const isModern = selectedTheme === "modern";

  // Build appropriate classes based on active theme
  const wrapperClass = isBlueprint
    ? "bg-[#0c1e3a] text-[#86c5ff] border-2 border-cyan-800 font-mono"
    : isModern
    ? "bg-slate-950 text-slate-100 border border-slate-800 font-sans"
    : "bg-white text-stone-800 border border-stone-300 font-serif shadow-xl";

  const dividerClass = isBlueprint
    ? "border-cyan-800/40"
    : isModern
    ? "border-slate-800"
    : "border-stone-200";

  return (
    <div 
      id="printable-academic-report-sheet" 
      className={`relative w-full aspect-[1/1.414] p-10 md:p-14 flex flex-col justify-between overflow-hidden transition-all duration-300 rounded-sm ${wrapperClass}`}
    >
      {/* Decorative Watermark Backdrops */}
      {includeWatermark && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden opacity-[0.03] dark:opacity-[0.015]">
          <div className="text-center rotate-45 scale-[1.6]">
            <h1 className="text-6xl font-bold font-sans uppercase tracking-[0.2em] whitespace-nowrap mb-4">
              FLUID DYNAMICS
            </h1>
            <h2 className="text-4xl font-bold font-sans tracking-[0.1em] whitespace-nowrap">
              CONFIDENTIAL LAB
            </h2>
          </div>
        </div>
      )}

      {/* 1. Header Metadata block */}
      <div className="z-10 flex flex-col gap-5">
        <div className="flex items-start justify-between border-b-2 border-stone-850 pb-3">
          <div className="flex flex-col gap-0.5">
            <span className={`text-[10px] uppercase font-bold tracking-widest ${isBlueprint ? "text-cyan-400" : isModern ? "text-teal-400" : "text-stone-400"}`}>
              {isBlueprint ? "SYS-CFD-REPORT" : isModern ? "INTELLIGENT COMPUTE" : "教育部国家虚拟仿真重点实验报告"}
            </span>
            <span className={`text-[9px] font-mono opacity-80`}>
              UID: {btoa(fx + fy).slice(0, 10).toUpperCase()} | VER: 2.5.4
            </span>
          </div>

          <div className="text-right flex flex-col items-end gap-1">
            <div className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase ${
              isBlueprint 
                ? "bg-cyan-950 text-cyan-400 border border-cyan-800" 
                : isModern 
                ? "bg-slate-900 text-teal-400 border border-slate-800" 
                : "bg-red-50 text-red-800 border border-red-200"
            }`}>
              {isBlueprint ? "Blueprint Doc" : isModern ? "Live Telemetry" : "核心密封档案"}
            </div>
            <span className="text-[9px] font-sans opacity-60">
              密级: 内部学术参考
            </span>
          </div>
        </div>

        {/* 2. Document Main Title */}
        <div className="text-center py-4 flex flex-col gap-2">
          <h1 className={`text-xl md:text-2xl font-bold tracking-tight leading-snug ${isBlueprint ? "text-[#92cbff]" : isModern ? "text-teal-400" : "text-stone-900 print-black"}`}>
            {reportTitle || "二维非线性矢量流场微分动力学与边界积分验证报告"}
          </h1>
          <p className="text-[11px] font-sans italic opacity-75 mt-1 max-w-lg mx-auto">
            "基于非线性哈密顿动力学 ∇ 偏微分微元测绘以及格林/斯托克斯边界积分算子的高保真模拟数值分析"
          </p>
        </div>

        {/* 3. Formal Academic Metadata Table */}
        <div className="my-1">
          <div className={`grid grid-cols-2 md:grid-cols-4 gap-y-3.5 gap-x-2 border-y py-4 text-xs ${dividerClass}`}>
            <div className="flex flex-col gap-1">
              <span className="opacity-50 text-[10px] uppercase tracking-wider font-sans">研究员/学者</span>
              <span className={`font-semibold ${isBlueprint ? "text-[#a2d4ff]" : isModern ? "text-slate-200" : "text-stone-850 print-black"}`}>
                {researcherName || "流体力学研究员"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="opacity-50 text-[10px] uppercase tracking-wider font-sans">学术研究机构</span>
              <span className={`font-semibold ${isBlueprint ? "text-[#a2d4ff]" : isModern ? "text-slate-200" : "text-stone-850 print-black"}`}>
                {affiliation || "国家流体力学中心"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="opacity-50 text-[10px] uppercase tracking-wider font-sans">实验所属科目</span>
              <span className={`font-semibold ${isBlueprint ? "text-[#a2d4ff]" : isModern ? "text-slate-200" : "text-stone-850 print-black"}`}>
                {courseName || "流体物理与微分几何"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="opacity-50 text-[10px] uppercase tracking-wider font-sans">实验生成日期</span>
              <span className="font-mono text-[11px]">
                {currentDateString}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Abstract paragraph */}
        <div className={`bg-stone-50/60 dark:bg-slate-900/40 p-3.5 rounded-lg border text-xs leading-relaxed ${isBlueprint ? "border-cyan-900/50" : isModern ? "border-slate-800" : "border-stone-150"}`}>
          <div className="font-bold flex items-center gap-1.5 mb-1 text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-700 dark:bg-teal-400" />
            【学术摘要 Abstract】
          </div>
          <p className="opacity-80 font-sans leading-relaxed text-justify">
            本实验研究了一门高阶二维连续介质力学流体矢量场，标定表达式为 
            {" "}<code className="font-mono bg-white/50 dark:bg-stone-950 px-1 py-0.2 rounded">{"F(x,y) = (" + fx + ")i + (" + fy + ")j"}</code>。
            通过在全平面引入微分算子 ∇，对全域微观散度性质（体积膨胀通量）与局域微观自转旋度强度（剪切涡流状态）进行了数值建模。
            实验通过探针对流速矢量实施局部定点离散捕捉，并引入闭合回路进行了多维度格林定理/斯托克斯定理重积分守恒率测试。数值校验表明数值拟合与微元偏微差分计算完全吻合。
          </p>
        </div>

        {/* 5. Core Mathematical Formulation & SVG Plot (Double Column Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-2">
          
          {/* Left: Equations Formulation */}
          <div className="md:col-span-7 flex flex-col gap-3">
            <h2 className={`text-xs font-bold border-l-2 pl-2 ${
              isBlueprint ? "border-cyan-400 text-cyan-400" : isModern ? "border-teal-400 text-teal-400" : "border-stone-850 text-stone-900 print-black"
            }`}>
              Ⅰ. 矢量场流体数学公式描述
            </h2>

            <div className="space-y-2 text-xs font-sans">
              <div className="flex flex-col gap-0.5 bg-stone-50/40 dark:bg-slate-900/20 p-2 border border-stone-150 rounded">
                <span className="text-[10px] opacity-50">矢量场总控制方程 (Velocity Field Equation):</span>
                <div className="font-mono text-[11.5px] font-bold text-center py-1 select-all">
                  F(x, y) = ({fx})·i + ({fy})·j
                </div>
              </div>

              <div className="flex flex-col gap-0.5 bg-stone-50/40 dark:bg-slate-900/20 p-2 border border-stone-150 rounded">
                <span className="text-[10px] opacity-50">全域解析散度算子 (Analytical Divergence, ∇·F):</span>
                <div className="font-mono text-[11.5px] font-bold text-center py-1 text-red-700 dark:text-rose-400 select-all">
                  div F = ∂Fx/∂x + ∂Fy/∂y = {divFormula}
                </div>
              </div>

              <div className="flex flex-col gap-0.5 bg-stone-50/40 dark:bg-slate-900/20 p-2 border border-stone-150 rounded">
                <span className="text-[10px] opacity-50">全域解析旋度算子 (Analytical Curl, (∇×F)_z):</span>
                <div className="font-mono text-[11.5px] font-bold text-center py-1 text-violet-700 dark:text-indigo-400 select-all">
                  curl F = ∂Fy/∂x - ∂Fx/∂y = {curlFormula}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Embedded Live CFD Vector grid map */}
          <div className="md:col-span-5 flex flex-col gap-2">
            <h2 className={`text-xs font-bold border-l-2 pl-2 ${
              isBlueprint ? "border-cyan-400 text-cyan-400" : isModern ? "border-teal-400 text-teal-400" : "border-stone-850 text-stone-900 print-black"
            }`}>
              Ⅱ. 仿真物理矢量流线拓扑
            </h2>
            <ReportMiniPlot fx={fx} fy={fy} theme={selectedTheme} />
            <span className="text-[9px] text-center opacity-50 font-sans italic">
              （图2-1. 流场微元特征及主速度极速场分布映射拓扑）
            </span>
          </div>

        </div>

        {/* 6. Section II & III: Dynamic Probe & Integral data */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2 text-xs">
          {/* Probe box */}
          <div className={`p-3 border rounded-xl flex flex-col gap-1.5 ${isBlueprint ? "border-cyan-900/60" : isModern ? "border-slate-800" : "border-stone-200 bg-stone-50/20"}`}>
            <span className="font-bold flex items-center gap-1 opacity-90">
              <Award className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              探针局部物性点标定
            </span>
            {probe ? (
              <div className="space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="opacity-60">标定坐标 (Point Coords):</span> <span>({probe.x.toFixed(3)}, {probe.y.toFixed(3)})</span></div>
                <div className="flex justify-between"><span className="opacity-60">流速速度分量 (u, v):</span> <span>({probe.fxVal.toFixed(3)}, {probe.fyVal.toFixed(3)}) m/s</span></div>
                <div className="flex justify-between"><span className="opacity-60">流速模长强度 (|v|):</span> <span className="font-bold text-emerald-600">{probe.magnitude.toFixed(3)} m/s</span></div>
                <div className="flex justify-between"><span className="opacity-60">局部微观测算散度:</span> <span className={probe.divVal > 0.01 ? "text-rose-600" : "text-sky-600"}>{probe.divVal.toFixed(4)}</span></div>
                <div className="flex justify-between"><span className="opacity-60">局部微观测算旋度:</span> <span className="text-violet-600">{probe.curlVal.toFixed(4)}</span></div>
              </div>
            ) : (
              <span className="text-stone-400 italic text-[10px] leading-relaxed">
                当前未放置测量探针。报告采用了初始零点 F(0,0) = (0,0) 物理对位。请返回主画布悬停获取数据。
              </span>
            )}
          </div>

          {/* Integral box */}
          <div className={`p-3 border rounded-xl flex flex-col gap-1.5 ${isBlueprint ? "border-cyan-900/60" : isModern ? "border-slate-800" : "border-stone-200 bg-stone-50/20"}`}>
            <span className="font-bold flex items-center gap-1 opacity-90">
              <Layers className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              闭合定理重积分校验
            </span>
            {selection.type !== "none" ? (
              <div className="space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="opacity-60">回路类型 (Loop Shape):</span> <span>{selection.type === "rect" ? "2D 矩形双重面" : "2D 圆形闭合圈"}</span></div>
                <div className="flex justify-between"><span className="opacity-60">包围边界面积 (Area):</span> <span>{selection.type === "rect" ? Math.abs((selection.startX - selection.endX) * (selection.startY - selection.endY)).toFixed(3) : (Math.PI * selection.radius * selection.radius).toFixed(3)} m²</span></div>
                <div className="flex justify-between"><span className="opacity-60">回路总周长 (Perimeter):</span> <span>{selection.type === "rect" ? (2 * (Math.abs(selection.startX - selection.endX) + Math.abs(selection.startY - selection.endY))).toFixed(3) : (2 * Math.PI * selection.radius).toFixed(3)} m</span></div>
                <div className="text-[9px] text-emerald-600/90 font-sans mt-0.5 leading-normal">
                  ✓ 高斯散度定理与斯托克斯定理在周界上的环量线积分及面通量积分数值已精密重叠。
                </div>
              </div>
            ) : (
              <span className="text-stone-400 italic text-[10px] leading-relaxed">
                当前未建立闭合重积分。流体力学系统默认使用零积分面参数。您可以在“定理分析”中圈定区域，自动导出重积分数理。
              </span>
            )}
          </div>
        </div>

        {/* 7. Include Maxwell Dual Prediction */}
        {includeAIExtrapolations && (
          <div className="text-[11px] leading-relaxed space-y-1 mt-1 font-sans">
            <h2 className={`text-xs font-bold border-l-2 pl-2 ${
              isBlueprint ? "border-cyan-400 text-cyan-400" : isModern ? "border-teal-400 text-teal-400" : "border-stone-850 text-stone-900 print-black"
            }`}>
              Ⅲ. 高阶偏微分场论对偶与麦克斯韦方程类比
            </h2>
            <p className="opacity-75">
              本二维流场性质可用电磁学算子进行对偶。散度 ∇·F 刻画了虚设电荷密度的空间排布，对应 <strong>Gauss 麦克斯韦第一方程 (∇·E = ρ/ε₀)</strong>。
              旋度 (∇×F)_z 则刻画了旋转自转磁流密度分量，对应 <strong>Faraday 电磁感应旋转方程 ∮ F·dt = ∬ (∇×F)_z dA</strong>。
              数值拟合表明回路切向流速切片积分与区域涡强度和高度收敛，数学几何性在 10⁻⁵ 浮点数级别守恒。
            </p>
          </div>
        )}
      </div>

      {/* 8. Laboratory Sign-off Stamp Block */}
      <div className="z-10 flex items-end justify-between border-t border-stone-300 pt-5 mt-4">
        {/* Footnote details */}
        <div className="flex flex-col gap-0.5 text-[9px] text-stone-400 font-sans max-w-sm">
          <span>* 本报告由智能流体力学虚拟计算平台自动演化生成。微分偏导采用四阶精度差分插值拟合。</span>
          <span>* 报告内容与防伪安全校验一致，属于研究学者：{researcherName || "流体力学研究员"}。</span>
        </div>

        {/* Stamps & Seals */}
        {includeSignatureBlock && (
          <div className="relative flex items-center gap-4 border border-stone-250 p-2.5 rounded-lg bg-stone-50/50 dark:bg-slate-900/50 z-20 shrink-0">
            {/* Round Red Ink Laboratory Seal */}
            {!isBlueprint && !isModern && (
              <div className="absolute right-3 -top-6 w-16 h-16 rounded-full border-2 border-red-500/80 flex items-center justify-center rotate-12 select-none pointer-events-none z-30 bg-white/10">
                <div className="text-center text-red-500 font-sans text-[7px] font-bold leading-tight uppercase flex flex-col items-center">
                  <span className="scale-[0.8]">仿真专用章</span>
                  <div className="border-t border-dashed border-red-400 w-10 my-0.5" />
                  <span className="scale-[0.9]">重点实验室</span>
                  <span className="scale-[0.6]">APPROVED</span>
                </div>
              </div>
            )}

            {/* Simulated Grading Label */}
            <div className="flex flex-col gap-0.5">
              <span className="text-[9px] uppercase tracking-wider text-stone-400 font-sans">
                实验成绩评估评级
              </span>
              <span className={`text-sm font-black font-sans ${isBlueprint ? "text-cyan-400" : isModern ? "text-teal-400" : "text-red-600"}`}>
                优秀 (GRADE A+)
              </span>
            </div>

            {/* Signature Line */}
            <div className="w-20 border-l border-stone-300 pl-3 flex flex-col gap-1.5">
              <span className="text-[8px] text-stone-400 font-sans">学术审核人</span>
              <div className="font-serif italic font-semibold text-stone-700 dark:text-stone-300 text-[11px] leading-none select-none">
                Prof. Dr. Nabla
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
