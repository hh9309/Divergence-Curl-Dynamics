import { useState, useEffect, useMemo, useTransition } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PRESET_FIELDS } from "./utils/presets";
import { compileFormula, evaluateFieldDynamics } from "./utils/mathEvaluator";
import { ProbeData, SelectionRegion } from "./types";
import { VectorFieldCanvas } from "./components/VectorFieldCanvas";
import { ConceptualGuide } from "./components/ConceptualGuide";
import { IntegralTheorems } from "./components/IntegralTheorems";
import { CodeSandbox } from "./components/CodeSandbox";
import { AIInsights } from "./components/AIInsights";
import { ExportReport } from "./components/ExportReport";
import { OpenEcosystem } from "./components/OpenEcosystem";
import { MathFormula } from "./components/MathFormula";
import { ClassicCases } from "./components/ClassicCases";
import {
  Sliders,
  Palette,
  Settings,
  Activity,
  ChevronRight,
  ChevronDown,
  BarChart3,
  Compass
} from "lucide-react";

export default function App() {
  // Current active field variables
  const [selectedPresetId, setSelectedPresetId] = useState<string>("tornado");
  const [customName, setCustomName] = useState("龙卷风涡旋场 (Vortex Field)");
  const [fx, setFx] = useState("-y");
  const [fy, setFy] = useState("x");

  const [divFormula, setDivFormula] = useState("0");
  const [curlFormula, setCurlFormula] = useState("2");
  const [isZeroDiv, setIsZeroDiv] = useState<boolean | "variable">(true);
  const [isZeroCurl, setIsZeroCurl] = useState<boolean | "variable">(false);

  // Simulation visuals controls
  const [showArrows, setShowArrows] = useState(true);
  const [showParticles, setShowParticles] = useState(true);
  const [particleSpeed, setParticleSpeed] = useState(5);
  const [viscosity, setViscosity] = useState<number>(10);
  const [themeStyle, setThemeStyle] = useState<"teal_crimson" | "blue_amber" | "cyber_purple" | "mono_slate">("teal_crimson");

  // Selection for theorem integrations
  const [selection, setSelection] = useState<SelectionRegion>({
    type: "none",
    startX: 0,
    startY: 0,
    endX: 0,
    endY: 0,
    centerX: 0,
    centerY: 0,
    radius: 0,
  });

  // Probe state
  const [probe, setProbe] = useState<ProbeData | null>(null);

  // Active right-side tab
  const [activeTab, setActiveTab] = useState<"guide" | "theorems" | "python" | "ai" | "export" | "share" | "cases">("guide");

  // Dynamic colors matching selected theme
  const colors = useMemo(() => {
    switch (themeStyle) {
      case "teal_crimson":
        return { arrow: "#0f766e", particle: "#be123c" }; // beautiful teal & rose
      case "blue_amber":
        return { arrow: "#1d4ed8", particle: "#b45309" }; // deep blue & amber
      case "cyber_purple":
        return { arrow: "#6d28d9", particle: "#047857" }; // purple & deep green
      case "mono_slate":
      default:
        return { arrow: "#475569", particle: "#334155" }; // graphite slate
    }
  }, [themeStyle]);

  // Compile math formulas using our safe compilers
  const [isPending, startTransition] = useTransition();
  const compiledFx = useMemo(() => {
    try {
      return compileFormula(fx);
    } catch (e) {
      return () => 0;
    }
  }, [fx]);

  const compiledFy = useMemo(() => {
    try {
      return compileFormula(fy);
    } catch (e) {
      return () => 0;
    }
  }, [fy]);

  // Calculate average divergence and curl across the entire viewport [-3.0, 3.0]
  const globalStats = useMemo(() => {
    let totalDiv = 0;
    let totalCurl = 0;
    let totalMag = 0;
    let maxDiv = -Infinity;
    let minDiv = Infinity;
    let maxCurl = -Infinity;
    let minCurl = Infinity;
    let maxMag = -Infinity;
    let maxMagX = 0;
    let maxMagY = 0;
    let totalAbsDiv = 0;
    let totalAbsCurl = 0;
    
    const samples = 15;
    const minCoord = -3.0;
    const maxCoord = 3.0;
    const step = (maxCoord - minCoord) / (samples - 1);
    
    let count = 0;
    for (let i = 0; i < samples; i++) {
      const x = minCoord + i * step;
      for (let j = 0; j < samples; j++) {
        const y = minCoord + j * step;
        const data = evaluateFieldDynamics(x, y, compiledFx, compiledFy);
        
        const d = isNaN(data.divVal) || !isFinite(data.divVal) ? 0 : data.divVal;
        const c = isNaN(data.curlVal) || !isFinite(data.curlVal) ? 0 : data.curlVal;
        const m = isNaN(data.magnitude) || !isFinite(data.magnitude) ? 0 : data.magnitude;
        
        totalDiv += d;
        totalCurl += c;
        totalMag += m;
        totalAbsDiv += Math.abs(d);
        totalAbsCurl += Math.abs(c);
        
        if (d > maxDiv) maxDiv = d;
        if (d < minDiv) minDiv = d;
        if (c > maxCurl) maxCurl = c;
        if (c < minCurl) minCurl = c;
        if (m > maxMag) {
          maxMag = m;
          maxMagX = x;
          maxMagY = y;
        }
        
        count++;
      }
    }
    
    const avgDiv = count > 0 ? totalDiv / count : 0;
    const avgCurl = count > 0 ? totalCurl / count : 0;
    const avgMag = count > 0 ? totalMag / count : 0;
    const avgAbsDiv = count > 0 ? totalAbsDiv / count : 0;
    const avgAbsC = count > 0 ? totalAbsCurl / count : 0;
    
    return {
      avgDivergence: avgDiv,
      avgCurl: avgCurl,
      avgMagnitude: avgMag,
      maxDiv,
      minDiv,
      maxCurl,
      minCurl,
      maxMag: maxMag === -Infinity ? 0 : maxMag,
      maxMagX,
      maxMagY,
      avgAbsDivergence: avgAbsDiv,
      avgAbsCurl: avgAbsC
    };
  }, [compiledFx, compiledFy]);

  // Load custom field presets
  const handleLoadPreset = (presetId: string) => {
    const preset = PRESET_FIELDS.find((p) => p.id === presetId);
    if (!preset) return;

    setSelectedPresetId(presetId);
    setCustomName(preset.name);
    setFx(preset.fx);
    setFy(preset.fy);
    setDivFormula(preset.divFormula);
    setCurlFormula(preset.curlFormula);
    setIsZeroDiv(preset.isZeroDiv);
    setIsZeroCurl(preset.isZeroCurl);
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

  // Safe handler to load completely custom fields
  const handleLoadCustomField = (customFx: string, customFy: string, name: string) => {
    setSelectedPresetId("custom");
    setCustomName(name);
    setFx(customFx);
    setFy(customFy);
    setDivFormula("基于偏导数值实测中");
    setCurlFormula("基于偏导数值实测中");
    setIsZeroDiv("variable");
    setIsZeroCurl("variable");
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

  // Look for shared links in the URL hash on boot-up
  useEffect(() => {
    const checkHashShare = () => {
      const hash = window.location.hash;
      if (hash && hash.startsWith("#share=")) {
        try {
          const base64Str = hash.replace("#share=", "");
          const decodedJson = decodeURIComponent(atob(base64Str));
          const config = JSON.parse(decodedJson);

          if (config && config.fx && config.fy) {
            handleLoadCustomField(config.fx, config.fy, `[共享加载] ${config.name}`);
            setActiveTab("guide");
          }
        } catch (e) {
          console.error("Failed to parse shared preset URL configuration:", e);
        }
      }
    };

    checkHashShare();
    window.addEventListener("hashchange", checkHashShare);
    return () => window.removeEventListener("hashchange", checkHashShare);
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F7F6] text-slate-800 flex flex-col font-sans overflow-hidden h-screen" id="workbench-root">
      {/* Technical Dashboard Header */}
      <header className="bg-white border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between px-6 py-3 md:py-0 md:h-16 shrink-0 z-40 gap-3 md:gap-4 shadow-sm" id="main-header">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-teal-600 rounded flex items-center justify-center text-white shadow-sm shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </div>
          <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 font-sans whitespace-nowrap">
              矢量场流体动力学
            </h1>
            <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-mono border border-slate-200 uppercase tracking-widest self-start md:self-auto">
              v4.2.0-STABLE
            </span>
          </div>
        </div>

        {/* Slices / Segmented Tabs in Header */}
        <div className="flex items-center bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 shadow-inner overflow-x-auto max-w-full scrollbar-none gap-0.5" id="header-segmented-slices">
          {[
            { id: "guide", label: "01 知识导引" },
            { id: "theorems", label: "02 定理桥梁分析" },
            { id: "python", label: "03 Python 代码验证" },
            { id: "ai", label: "04 AI 场性态诊断" },
            { id: "export", label: "05 报告导出" },
            { id: "share", label: "06 开放共享生态" },
            { id: "cases", label: "07 经典案例" },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-200 shrink-0 ${
                  isActive
                    ? "bg-white text-teal-700 shadow-sm border border-slate-200/10 font-bold"
                    : "text-slate-500 hover:text-slate-800 hover:bg-white/50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="hidden xl:flex items-center gap-4 text-xs font-semibold shrink-0">
          <div className="flex items-center gap-2 text-teal-600 bg-teal-50 px-3 py-1 rounded-full border border-teal-100">
            <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
            <span>AI 实时场诊断中</span>
          </div>
          <div className="w-8 h-8 bg-slate-200 rounded-full border border-white shadow-sm flex items-center justify-center text-[10px] font-bold text-slate-600 uppercase">
            FD
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="flex flex-1 overflow-hidden">
        {/* Main interactive viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-6 bg-[#F4F7F6]">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Controls & Sandboxes (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Preset Case Selector */}
              <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2 text-slate-800 border-b border-slate-100 pb-3">
                  <Settings className="w-4 h-4 text-teal-600" />
                  <h2 className="text-xs font-bold uppercase tracking-wider font-sans text-slate-900">
                    内置物理场案例 (Field Presets)
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-sans">
                  {PRESET_FIELDS.map((field) => (
                    <button
                      key={field.id}
                      onClick={() => handleLoadPreset(field.id)}
                      className={`p-2.5 rounded-lg text-left border transition-all leading-relaxed ${
                        selectedPresetId === field.id
                          ? "border-teal-600 bg-teal-5/40 text-teal-950 font-semibold shadow-sm"
                          : "border-slate-200 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      <div className="font-semibold truncate text-slate-800">{field.name.split(" (")[0]}</div>
                      <div className="text-[10px] text-slate-400 mt-1 font-mono">
                        [{field.fx}, {field.fy}]
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Custom Equation Editor */}
              <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-slate-800">
                    <Sliders className="w-4 h-4 text-teal-600" />
                    <h2 className="text-xs font-bold uppercase tracking-wider font-sans text-slate-900">
                      矢量公式编辑器 (Formula Composer)
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedPresetId("custom");
                      setCustomName("自定义矢量场");
                      setFx("x * y");
                      setFy("x - y");
                      setDivFormula("基于微元实测计算");
                      setCurlFormula("基于微元实测计算");
                      setIsZeroDiv("variable");
                      setIsZeroCurl("variable");
                    }}
                    className="text-[10px] text-teal-600 font-bold hover:underline font-sans"
                  >
                    重置为自定义
                  </button>
                </div>

                <div className="flex flex-col gap-3 font-sans text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-slate-400 font-medium flex items-center justify-between">
                        Fx(x, y) - X 分量流速
                        <span className="text-[9px] font-mono text-slate-400">Math syntax</span>
                      </label>
                      <input
                        type="text"
                        value={fx}
                        onChange={(e) => {
                          setSelectedPresetId("custom");
                          setFx(e.target.value);
                          setCustomName("自定义流体场");
                        }}
                        className="border border-slate-200 p-2 font-mono text-xs rounded bg-slate-50 focus:border-teal-600 focus:outline-none focus:bg-white transition-colors"
                        placeholder="例如: -y"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-slate-400 font-medium flex items-center justify-between">
                        Fy(x, y) - Y 分量流速
                        <span className="text-[9px] font-mono text-slate-400">Math syntax</span>
                      </label>
                      <input
                        type="text"
                        value={fy}
                        onChange={(e) => {
                          setSelectedPresetId("custom");
                          setFy(e.target.value);
                          setCustomName("自定义流体场");
                        }}
                        className="border border-slate-200 p-2 font-mono text-xs rounded bg-slate-50 focus:border-teal-600 focus:outline-none focus:bg-white transition-colors"
                        placeholder="例如: x"
                      />
                    </div>
                  </div>

                  {/* Advanced Controls Palette */}
                  <div className="border-t border-slate-100 pt-3 mt-1 flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400 flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5 text-teal-600" />
                          调色风格配色
                        </label>
                        <select
                          value={themeStyle}
                          onChange={(e) => setThemeStyle(e.target.value as any)}
                          className="border border-slate-200 p-1.5 rounded text-xs bg-white text-slate-700 focus:border-teal-600 focus:outline-none"
                        >
                          <option value="teal_crimson">碧水/丹霞 (Teal & Crimson)</option>
                          <option value="blue_amber">深海/琥珀 (Blue & Amber)</option>
                          <option value="cyber_purple">极光紫/翡翠 (Cyber Purple)</option>
                          <option value="mono_slate">石墨黑/石板灰 (Slate Mono)</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-slate-400 flex items-center justify-between">
                          流线流速因子 (Speed)
                          <span className="font-mono text-[10px] text-slate-800 font-semibold">{particleSpeed}x</span>
                        </label>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={particleSpeed}
                          onChange={(e) => setParticleSpeed(Number(e.target.value))}
                          className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer mt-2 accent-teal-600"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/50">
                      <label className="text-slate-500 font-semibold flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 text-slate-700">
                          <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-teal-600 shrink-0">
                            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                          </svg>
                          流体粘度 / 阻尼系数 (Viscosity)
                        </span>
                        <span className="font-mono text-[9px] bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded border border-teal-100 font-bold">
                          {viscosity === 10 ? "无惯性追踪 (∞ Viscosity)" : `${viscosity.toFixed(1)} (Damped)`}
                        </span>
                      </label>
                      <input
                        type="range"
                        min="0.5"
                        max="10"
                        step="0.1"
                        value={viscosity}
                        onChange={(e) => setViscosity(Number(e.target.value))}
                        className="h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer mt-1.5 accent-teal-600 w-full"
                      />
                      <p className="text-[10px] text-slate-400 leading-normal">
                        粘度越低阻尼越小，流体粒子惯性越大。在涡旋中可清晰观察到惯性离心、螺旋扩散等流动形态的物理突变。
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4 text-[11px] text-slate-500 font-sans mt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showArrows}
                        onChange={(e) => setShowArrows(e.target.checked)}
                        className="rounded text-teal-600 focus:ring-teal-500 border-slate-300"
                      />
                      绘制 Quiver 矢量箭头
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showParticles}
                        onChange={(e) => setShowParticles(e.target.checked)}
                        className="rounded text-teal-600 focus:ring-teal-500 border-slate-300"
                      />
                      开启流体粒子流动 (Streamlines)
                    </label>
                  </div>
                </div>
              </section>

              {/* Core Sandbox Interactive Canvas */}
              <div className="flex flex-col gap-2">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold px-1 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-teal-600" />
                  二维动态矢量场沙盘 (Fluid Canvas)
                </span>
                <VectorFieldCanvas
                  evalFx={compiledFx}
                  evalFy={compiledFy}
                  onProbeUpdate={(data) => setProbe(data)}
                  selection={selection}
                  setSelection={setSelection}
                  arrowColor={colors.arrow}
                  particleColor={colors.particle}
                  showArrows={showArrows}
                  showParticles={showParticles}
                  particleSpeed={particleSpeed}
                  viscosity={viscosity}
                />
              </div>


            </div>

            {/* RIGHT COLUMN: Functional Slice Workspace Tabs (7 cols) */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              {/* Tab Header breadcrumb */}
              <div className="flex items-center justify-between bg-white border border-slate-200 px-4 py-3 rounded-xl shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 text-xs">
                  <span className="font-medium text-slate-400 font-mono">WORKSPACE</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-800 font-sans">
                    {activeTab === "guide" && "01. 知识导引 (Nabla)"}
                    {activeTab === "theorems" && "02. 定理桥梁分析 (Integral)"}
                    {activeTab === "python" && "03. Python 代码验证"}
                    {activeTab === "ai" && "04. AI 场性态诊断 (Gemini 3.5)"}
                    {activeTab === "export" && "05. 智能实验报告导出"}
                    {activeTab === "share" && "06. 开放公共案例生态"}
                    {activeTab === "cases" && "07. 经典流场案例学术研讨与动态演示"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono uppercase">
                  <span>{customName || "Custom field"}</span>
                </div>
              </div>

              {/* Tab Content Display Area */}
              <div className="flex-1 overflow-hidden" id="tab-content-container">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="w-full h-full flex flex-col"
                  >
                    {activeTab === "guide" && <ConceptualGuide />}

                    {activeTab === "theorems" && (
                      <IntegralTheorems
                        selection={selection}
                        setSelection={setSelection}
                        evalFx={compiledFx}
                        evalFy={compiledFy}
                      />
                    )}

                    {activeTab === "python" && (
                      <CodeSandbox
                        fx={fx}
                        fy={fy}
                        customName={customName}
                        divFormula={divFormula}
                        curlFormula={curlFormula}
                      />
                    )}

                    {activeTab === "ai" && (
                      <AIInsights
                        fx={fx}
                        fy={fy}
                        customName={customName}
                        divFormula={divFormula}
                        curlFormula={curlFormula}
                        isZeroDiv={isZeroDiv}
                        isZeroCurl={isZeroCurl}
                      />
                    )}

                    {activeTab === "export" && (
                      <ExportReport
                        fx={fx}
                        fy={fy}
                        customName={customName}
                        divFormula={divFormula}
                        curlFormula={curlFormula}
                        probe={probe}
                        selection={selection}
                      />
                    )}

                    {activeTab === "share" && (
                      <OpenEcosystem
                        fx={fx}
                        fy={fy}
                        customName={customName}
                        onLoadField={handleLoadCustomField}
                      />
                    )}

                    {activeTab === "cases" && (
                      <ClassicCases
                        onLoadField={handleLoadCustomField}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Microscopic Prober Panel at the very bottom of the right column */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col gap-3" id="microscopic-prober-panel">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2 text-slate-800">
                    <Compass className="w-4 h-4 text-teal-600 animate-spin" style={{ animationDuration: '8s' }} />
                    <h3 className="text-xs font-bold tracking-tight uppercase text-slate-700">
                      微观流体瞬时动力学分析 (Microscopic Instantaneous Dynamics)
                    </h3>
                  </div>
                  <span className="text-[9px] bg-teal-50 text-teal-600 px-1.5 py-0.5 rounded font-mono font-medium animate-pulse">
                    LIVE PROBE
                  </span>
                </div>

                {!probe ? (
                  <div className="py-6 flex flex-col items-center justify-center text-center bg-slate-50/50 rounded-lg border border-dashed border-slate-200 p-4">
                    <Compass className="w-8 h-8 text-slate-300 mb-2" />
                    <span className="text-xs font-semibold text-slate-500">
                      鼠标悬停在左侧流体沙盘上，即可在此处激活高分辨率微观状态探测
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1 max-w-md">
                      该探测器会实时捕捉鼠标位置的瞬时速度横向分量 $u(x,y)$、纵向分量 $v(x,y)$、总流速模长 $|v|$，并结合偏微分差分法计算该微元处的散度源流属性与旋度涡流状态。
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {/* Position & Speed Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Stats 1: Coords & Speed */}
                      <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[10px] text-slate-400 font-semibold font-sans">探测位置 & 流速</span>
                        <div className="mt-1 font-mono text-[11px] text-slate-800 flex flex-col">
                          <div>x = {probe.x.toFixed(4)}</div>
                          <div>y = {probe.y.toFixed(4)}</div>
                        </div>
                        <div className="mt-1.5 flex items-baseline gap-1 text-emerald-600 font-mono">
                          <span className="text-sm font-bold">{probe.magnitude.toFixed(4)}</span>
                          <span className="text-[9px]">m/s</span>
                        </div>
                      </div>

                      {/* Stats 2: Horizontal Component u */}
                      <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[10px] text-slate-400 font-semibold font-sans">横向流速 u (Fx)</span>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div 
                            className="bg-sky-500 h-full rounded-full transition-all duration-100" 
                            style={{ width: `${Math.min(Math.abs(probe.fxVal) * 33, 100)}%`, marginLeft: probe.fxVal < 0 ? 'auto' : '0' }}
                          />
                        </div>
                        <div className="mt-1.5 font-mono text-[11px] text-slate-800 flex justify-between">
                          <span>{probe.fxVal > 0 ? "向右" : probe.fxVal < 0 ? "向左" : "静止"}</span>
                          <span className="font-bold">{probe.fxVal.toFixed(4)} m/s</span>
                        </div>
                      </div>

                      {/* Stats 3: Vertical Component v */}
                      <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col justify-between">
                        <span className="text-[10px] text-slate-400 font-semibold font-sans">纵向流速 v (Fy)</span>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full mt-1.5 overflow-hidden">
                          <div 
                            className="bg-emerald-500 h-full rounded-full transition-all duration-100" 
                            style={{ width: `${Math.min(Math.abs(probe.fyVal) * 33, 100)}%`, marginLeft: probe.fyVal < 0 ? 'auto' : '0' }}
                          />
                        </div>
                        <div className="mt-1.5 font-mono text-[11px] text-slate-800 flex justify-between">
                          <span>{probe.fyVal > 0 ? "向上" : probe.fyVal < 0 ? "向下" : "静止"}</span>
                          <span className="font-bold">{probe.fyVal.toFixed(4)} m/s</span>
                        </div>
                      </div>
                    </div>

                    {/* Div & Curl micro stats */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Micro Div */}
                      <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col gap-1.5">
                        <div className="flex justify-between items-center text-[10px] text-slate-500">
                          <span className="font-semibold flex items-center gap-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${probe.divVal > 0.02 ? 'bg-rose-500' : probe.divVal < -0.02 ? 'bg-cyan-500' : 'bg-slate-400'}`} />
                            局部微元散度 (Div)
                          </span>
                          <span className="font-mono bg-slate-100 px-1 py-0.2 rounded font-semibold text-[9px]">
                            div = {probe.divVal.toFixed(4)}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          {probe.divVal > 0.05 ? (
                            `此处存在“流体源头”(Source)，流体体积膨胀向外辐散，辐散通量强度为 ${probe.divVal.toFixed(3)}。`
                          ) : probe.divVal < -0.05 ? (
                            `此处存在“流体汇聚”(Sink)，流体体积向内塌陷汇聚，流入负通量为 ${Math.abs(probe.divVal).toFixed(3)}。`
                          ) : (
                            "此处流体密度保持守恒，流线无发散或收敛（无源场状态）。"
                          )}
                        </p>
                      </div>

                      {/* Micro Curl */}
                      <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col gap-1.5">
                        <div className="flex justify-between items-center text-[10px] text-slate-500">
                          <span className="font-semibold flex items-center gap-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${Math.abs(probe.curlVal) > 0.02 ? 'bg-violet-500' : 'bg-slate-400'}`} />
                            局部微元旋度 (Curl)
                          </span>
                          <span className="font-mono bg-slate-100 px-1 py-0.2 rounded font-semibold text-[9px]">
                            curl = {probe.curlVal.toFixed(4)}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-normal">
                          {probe.curlVal > 0.05 ? (
                            `此处流体发生“逆时针旋转”(CCW Vortex)，微观涡流强度为 ${probe.curlVal.toFixed(3)} m/s²。`
                          ) : probe.curlVal < -0.05 ? (
                            `此处流体发生“顺时针旋转”(CW Vortex)，微观涡流强度为 ${Math.abs(probe.curlVal).toFixed(3)} m/s²。`
                          ) : (
                            "此处流体状态完全保守无旋，流体微团在此处没有发生自转。"
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Dynamic CFD trajectory predictor */}
                    <div className="bg-teal-50/40 rounded-lg p-2.5 border border-teal-100 text-[10px] text-slate-600 leading-relaxed">
                      <span className="font-semibold text-teal-800">微观轨道流线预测 (CFD Vector Analysis): </span>
                      若在该点置入一个虚拟无质量粒子，它会立刻以{" "}
                      <strong className="text-teal-900">{probe.magnitude.toFixed(3)} m/s</strong> 的初速度朝着{" "}
                      <strong className="text-teal-900">
                        {((Math.atan2(probe.fyVal, probe.fxVal) * 180) / Math.PI).toFixed(1)}°
                      </strong>{" "}
                      方向漂移。
                      {Math.abs(probe.divVal) > 0.05 || Math.abs(probe.curlVal) > 0.05 ? (
                        <span>
                          由于该点存在强烈的
                          {Math.abs(probe.divVal) > 0.05 && ` 散度通量 (${probe.divVal > 0 ? "辐散" : "辐合"})`}
                          {Math.abs(probe.divVal) > 0.05 && Math.abs(probe.curlVal) > 0.05 && " 和"}
                          {Math.abs(probe.curlVal) > 0.05 && ` 旋涡剪切 (${probe.curlVal > 0 ? "逆时针" : "顺时针"})`}
                          ，粒子在流动的同时还会经受明显的
                          {Math.abs(probe.divVal) > 0.05 && (probe.divVal > 0 ? "体积膨胀排斥" : "径向吸入挤压")}
                          {Math.abs(probe.divVal) > 0.05 && Math.abs(probe.curlVal) > 0.05 && "以及"}
                          {Math.abs(probe.curlVal) > 0.05 && "圆周切向涡旋偏转"}
                          ，在其下游偏转成一条美丽的螺旋流线路径。
                        </span>
                      ) : (
                        <span>在该点附近，流体运动极其平稳，粒子流线将沿着直线或平缓的层流曲线平滑滑行。</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Global Field Statistics Panel */}
              <motion.div
                key={selectedPresetId}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col gap-3"
                id="global-field-statistics-panel"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2 text-slate-800">
                    <BarChart3 className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-xs font-bold tracking-tight uppercase text-slate-700">
                      全域矢量场统计 (Global Field Statistics)
                    </h3>
                  </div>
                  <span className="text-[9px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded font-mono font-medium">
                    225 SAMPLES
                  </span>
                </div>

                {/* Classification Banner */}
                {(() => {
                  const div = globalStats.avgAbsDivergence;
                  const curl = globalStats.avgAbsCurl;
                  let name = "渐变剪切流场 (Gradual Shear Flow)";
                  let color = "text-slate-700 bg-slate-50/70 border-slate-100";
                  let desc = "流速、散度及旋度空间分布变化平缓，呈现出层级过渡的剪切滑行流体性质。";

                  if (div < 0.08 && curl < 0.08) {
                    name = "理想守恒层流场 (Solenoidal / Solitary)";
                    color = "text-emerald-700 bg-emerald-50/70 border-emerald-100";
                    desc = "全域散度与旋度极低。该流体满足无源、无旋理想层流分布，遵守经典流体守恒律。";
                  } else if (curl > div * 1.5 && curl > 0.15) {
                    name = "强涡度旋转流场 (Rotational / Vortex)";
                    color = "text-indigo-700 bg-indigo-50/70 border-indigo-100";
                    desc = "全域由气旋与剪切旋转度主导。流线产生环绕流动，形成显著的局域或全局涡量中心。";
                  } else if (div > curl * 1.5 && div > 0.15) {
                    name = "压缩膨胀流场 (Compressible / Source-Sink)";
                    color = "text-rose-700 bg-rose-50/70 border-rose-100";
                    desc = "流场具有显著的散度活跃度，表现为大范围的气流辐散或收缩会聚（源汇机制）。";
                  } else if (div > 0.15 && curl > 0.15) {
                    name = "复杂湍旋混合流场 (Turbulent / Mixed Complex)";
                    color = "text-amber-700 bg-amber-50/70 border-amber-100";
                    desc = "散度与旋度在域内交织共存，呈现复杂的剪切形变及局域涡流，动力学特征丰富。";
                  }

                  return (
                    <div className={`p-2.5 rounded-lg border text-[10px] leading-relaxed ${color}`}>
                      <div className="font-bold flex items-center gap-1.5 mb-1 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        流态诊断: {name}
                      </div>
                      <p className="opacity-90">{desc}</p>
                    </div>
                  );
                })()}

                {/* Global Metrics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Metric 1: Mean & Peak Velocity */}
                  <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-slate-400 font-semibold">流场速度特性</span>
                      <div className="text-[11px] font-mono text-slate-700 flex flex-col mt-1 gap-1">
                        <div className="flex justify-between border-b border-slate-100 pb-1">
                          <span className="text-slate-400">平均流速:</span>
                          <span className="font-bold text-slate-800">{globalStats.avgMagnitude.toFixed(3)} m/s</span>
                        </div>
                        <div className="flex flex-col pt-0.5">
                          <div className="flex justify-between text-amber-600">
                            <span>峰值极速:</span>
                            <span className="font-bold">{globalStats.maxMag.toFixed(3)} m/s</span>
                          </div>
                          <span className="text-[9px] text-slate-400 text-right font-sans">
                            坐标: ({globalStats.maxMagX.toFixed(1)}, {globalStats.maxMagY.toFixed(1)})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Metric 2: Global Divergence */}
                  <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-slate-400 font-semibold">散度活跃度 (Div)</span>
                      <div className="text-[11px] font-mono text-slate-700 flex flex-col mt-1 gap-1">
                        <div className="flex justify-between border-b border-slate-100 pb-1">
                          <span className="text-slate-400">平均绝对散度:</span>
                          <span className="font-bold text-slate-800">{globalStats.avgAbsDivergence.toFixed(3)}</span>
                        </div>
                        <div className="flex flex-col pt-0.5">
                          <div className="flex justify-between text-rose-500">
                            <span>源汇范围:</span>
                            <span className="font-bold">[{globalStats.minDiv.toFixed(1)}, {globalStats.maxDiv.toFixed(1)}]</span>
                          </div>
                          <span className="text-[9px] text-slate-400 text-right font-sans">
                            {globalStats.maxDiv > 0.1 ? "存在明显源头" : "源流运动微弱"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Metric 3: Global Curl */}
                  <div className="bg-slate-50/50 rounded-lg p-2.5 border border-slate-100 flex flex-col justify-between">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-slate-400 font-semibold">旋度旋转度 (Curl)</span>
                      <div className="text-[11px] font-mono text-slate-700 flex flex-col mt-1 gap-1">
                        <div className="flex justify-between border-b border-slate-100 pb-1">
                          <span className="text-slate-400">平均绝对旋度:</span>
                          <span className="font-bold text-slate-800">{globalStats.avgAbsCurl.toFixed(3)}</span>
                        </div>
                        <div className="flex flex-col pt-0.5">
                          <div className="flex justify-between text-violet-500">
                            <span>旋涡极值:</span>
                            <span className="font-bold">[{globalStats.minCurl.toFixed(1)}, {globalStats.maxCurl.toFixed(1)}]</span>
                          </div>
                          <span className="text-[9px] text-slate-400 text-right font-sans">
                            {Math.max(Math.abs(globalStats.minCurl), Math.abs(globalStats.maxCurl)) > 0.1 ? "含有明显涡流" : "基本无旋流动"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Numerical Integration Tip */}
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-2 text-[10px] text-slate-500 flex items-start gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-700">全域高斯/格林积分拟合：</span>
                    当前流场在二维区间 <code className="font-mono bg-slate-100 px-0.5 rounded text-[9px]">[-3, 3]²</code> 内，其通量散度均值为 <strong className="text-slate-700 font-mono">{globalStats.avgDivergence.toFixed(4)}</strong>，流体环流旋度净积分为 <strong className="text-slate-700 font-mono">{globalStats.avgCurl.toFixed(4)}</strong>。这反映了全域内的流体净流入量和宏观自转净趋势。
                  </div>
                </div>
              </motion.div>

              {/* Dynamic mathematical governing equations with KaTeX (Global Field Statistics 正下方) */}
              <MathFormula
                fx={fx}
                fy={fy}
                divFormula={divFormula}
                curlFormula={curlFormula}
              />
            </div>
          </div>
        </main>
      </div>

      {/* Compact dynamic mathematical formula bar persistently fixed at the bottom interface boundary */}
      <div className="bg-white border-t border-slate-200 px-6 py-2 shrink-0 z-20">
        <MathFormula 
          fx={fx} 
          fy={fy} 
          divFormula={divFormula} 
          curlFormula={curlFormula} 
          isCompact={true} 
        />
      </div>

      {/* Elegant minimalist Footer */}
      <footer className="border-t border-slate-200 bg-white py-3 px-6 shrink-0 text-center text-[10px] text-slate-400 font-sans flex flex-col sm:flex-row justify-between items-center gap-2 z-10 select-none">
        <div>
          矢量场流体动力学 | <span className="font-mono">流体力学高级仿真工作站</span>
        </div>
        <div className="flex gap-4">
          <span className="flex items-center gap-1 text-teal-600 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
            Vite Engine Active
          </span>
          <span>© 2026 AI Studio. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
