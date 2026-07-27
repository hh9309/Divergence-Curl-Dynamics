import React, { useState, useEffect, useRef } from "react";
import Markdown from "react-markdown";
import { 
  Cpu, 
  Sparkles, 
  AlertCircle, 
  RefreshCw, 
  HelpCircle, 
  FileText, 
  Settings, 
  Send, 
  Trash2, 
  Eye, 
  EyeOff, 
  Bot, 
  User, 
  Check, 
  MessageSquare,
  Loader2,
  ChevronDown,
  ChevronUp
} from "lucide-react";

interface AIInsightsProps {
  fx: string;
  fy: string;
  customName: string;
  divFormula: string;
  curlFormula: string;
  isZeroDiv: boolean | "variable";
  isZeroCurl: boolean | "variable";
}

export const AIInsights: React.FC<AIInsightsProps> = ({
  fx,
  fy,
  customName,
  divFormula,
  curlFormula,
  isZeroDiv,
  isZeroCurl,
}) => {
  // LocalStorage Persisted States
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("fluid_ai_key") || "");
  const [selectedModel, setSelectedModel] = useState(() => {
    const saved = localStorage.getItem("fluid_ai_model");
    if (saved === "deepseek-reasoner") return "deepseek-v4-pro";
    return saved || "gemini-2.5-flash";
  });
  const [customBaseUrl, setCustomBaseUrl] = useState(() => localStorage.getItem("fluid_custom_url") || "");
  
  // UI States
  const [showSettings, setShowSettings] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Core Diagnostics States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState<string>("");

  // Chatbot States
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{
    role: "user" | "assistant" | "system";
    content: string;
    reasoning?: string;
  }>>(() => {
    return [
      {
        role: "assistant",
        content: "👋 您好！我是您的流体力学 AI 智能物理学导师。我已经对您当前设计的矢量流场建立了物性感知！您可以问我任何相关问题，例如：\n\n1. *“为什么当前的场存在漏旋/涌汇现象？”*\n2. *“能否帮我推导当前散度在边界上的 Stokes 闭合面积分？”*\n3. *“在实际流体动力学（如层流、涡漩）中有什么对应？”*"
      }
    ];
  });
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  // Handle Save settings
  const handleSaveSettings = () => {
    localStorage.setItem("fluid_ai_key", apiKey);
    localStorage.setItem("fluid_ai_model", selectedModel);
    localStorage.setItem("fluid_custom_url", customBaseUrl);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setShowSettings(false);
    }, 1200);
  };

  // Safe direct client-side API helper
  const callAIModelDirectly = async (
    prompt: string,
    systemInstruction: string,
    historyMessages?: Array<{ role: string; content: string }>
  ): Promise<{ text: string; reasoning?: string }> => {
    if (!apiKey) {
      throw new Error("⚠️ 未配置大模型 API Key！请点击右上角 ⚙️ 设置图标进行配置。");
    }

    if (selectedModel === "gemini-2.5-flash") {
      // Build API query for Gemini
      const baseUrl = customBaseUrl.trim() || "https://generativelanguage.googleapis.com";
      const cleanBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      const url = `${cleanBase}/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

      // Compile formatted messages matching Gemini API spec
      const apiContents: any[] = [];
      
      // Inject system instruction if present in standard system-prompt form or as a user message
      if (systemInstruction) {
        apiContents.push({
          role: "user",
          parts: [{ text: `[系统背景设定]\n${systemInstruction}\n请在此背景规则下，以下面的对话或要求做出解答。` }]
        });
        apiContents.push({
          role: "model",
          parts: [{ text: "收到！我已理解我的物理学专家和导师背景设定，我会结合当前矢量场 [F = (" + fx + ")i + (" + fy + ")j] 及偏微分特征，严格、淡雅、严谨地为您服务。" }]
        });
      }

      // Append conversational history if any
      if (historyMessages && historyMessages.length > 0) {
        historyMessages.forEach(msg => {
          apiContents.push({
            role: msg.role === "assistant" ? "model" : "user",
            parts: [{ text: msg.content }]
          });
        });
      }

      // Add actual input prompt
      apiContents.push({
        role: "user",
        parts: [{ text: prompt }]
      });

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: apiContents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${errText || "Request failed"}`);
      }

      const data = await response.json();
      const txt = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!txt) {
        throw new Error("Gemini API 未能返回有效文本，请检查您的 Key。");
      }
      return { text: txt };

    } else {
      // DeepSeek Model (Compatible with official OpenRouter or SiliconFlow OpenAI-style format)
      const baseUrl = customBaseUrl.trim() || "https://api.deepseek.com/v1";
      const cleanBase = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
      const url = `${cleanBase}/chat/completions`;

      const apiMessages = [
        { role: "system", content: systemInstruction }
      ];

      if (historyMessages && historyMessages.length > 0) {
        historyMessages.forEach(msg => {
          apiMessages.push({
            role: msg.role === "assistant" ? "assistant" : "user",
            content: msg.content
          });
        });
      }

      apiMessages.push({ role: "user", content: prompt });

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: selectedModel === "deepseek-v4-pro" ? "deepseek-v4-pro" : selectedModel,
          messages: apiMessages,
          temperature: 0.6
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`DeepSeek API error (${response.status}): ${errText || "Request failed"}`);
      }

      const data = await response.json();
      const txt = data.choices?.[0]?.message?.content;
      const reasoning = data.choices?.[0]?.message?.reasoning_content;
      if (!txt) {
        throw new Error("DeepSeek API 未能返回有效文本，请检查 API Key 和账户额度。");
      }
      return { text: txt, reasoning };
    }
  };

  // Run full field analysis diagnostics
  const handleGenerateDiagnostics = async () => {
    setLoading(true);
    setError(null);
    setAnalysis(null);

    const steps = [
      "🔍 正在解析哈密顿算子 ∇ 偏微分系数...",
      "🧮 正在计算局部通量散度 div 与环流旋度 curl 分布...",
      "📡 正在直连您配置的大模型客户端 (Web Direct Client)...",
      "🌿 正在推导高斯公式及斯托克斯流线微元积分面...",
      "🎨 精美物理场诊断分析报告排版排布中..."
    ];

    let currentStep = 0;
    setLoadingStep(steps[0]);

    const interval = setInterval(() => {
      if (currentStep < steps.length - 1) {
        currentStep++;
        setLoadingStep(steps[currentStep]);
      }
    }, 1000);

    const systemPrompt = "你是一个资深的流体力学和物理学教授。请结合所提供流体的数学模型公式及其偏微导特征进行学术诊断。";
    const userPrompt = `目前设计了一个二维矢量流体场：
- 场名称/类型: ${customName || "自定义矢量场"}
- 矢量场公式: F(x, y) = (${fx}) * i + (${fy}) * j
- 微分算子求解值:
  * 散度 (Divergence): ${divFormula}
  * 旋度 (Curl): ${curlFormula}
  * 散度是否为恒零 (不可压缩/无源): ${isZeroDiv === true ? "是" : "否"}
  * 旋度是否为恒零 (无旋/保守势场): ${isZeroCurl === true ? "是" : "否"}

请帮我对该流场进行以下 3 块全面而有深度的诊断分析：
1. **场物理性质精确诊断 (Physical Field Diagnostics)**: 详细解释由于当前的散度/旋度非零/零所导致的通量涌流（源/汇）、旋转漩涡的流动状态、宏观势能的存在。
2. **自然界与流体动力学工程映射 (Engineering Mapping)**: 这个矢量函数在真实生活里像什么？（如龙卷风流动、排水口旋涡、高低压气旋流、剪切边界层流等）
3. **高斯散度定理与斯托克斯闭合积分推演 (Advanced Calculus Deduction)**: 写出与此对应的精美 LaTeX 数学公式（如散度定理积分，旋度 Stokes 环流等），进行高水平数理推导。

请用淡雅、专业的中文简体和 Markdown 格式呈现，公式请使用规范的 LaTeX 风格。`;

    try {
      if (apiKey) {
        // Direct browser access using custom key
        const result = await callAIModelDirectly(userPrompt, systemPrompt);
        setAnalysis(result.text);
      } else {
        // Fallback to local server API (if running in dev and server key is present)
        const response = await fetch("/api/gemini/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fx,
            fy,
            div: divFormula,
            curl: curlFormula,
            customName,
            isZeroDiv: isZeroDiv === true,
            isZeroCurl: isZeroCurl === true,
          }),
        });

        if (!response.ok) {
          throw new Error("⚠️ 未配置大模型 API Key 且本地开发代理无响应。请点击右上角 ⚙️ 配置您自己的 API 密钥。");
        }

        const data = await response.json();
        setAnalysis(data.analysis);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "生成诊断时发生未知错误。请尝试配置您的 API Key。");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  // Chat message sending implementation
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMessage = chatInput.trim();
    setChatInput("");
    
    // Append user message immediately
    setChatMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setChatLoading(true);

    const systemPrompt = `你是一个资深的物理学与流体力学教授，正在做学术辅导。用户当前在我们的“矢量场流体动力学”中设计了一个二维矢量场：
- 场名称: ${customName || "自定义矢量场"}
- 矢量场公式: F(x, y) = (${fx}) * i + (${fy}) * j
- 计算得到的数据或特征:
  * 散度 (Divergence): ${divFormula}
  * 旋度 (Curl): ${curlFormula}
  * 散度为零: ${isZeroDiv === true ? "是" : "否"}
  * 旋度为零: ${isZeroCurl === true ? "是" : "否"}

请基于这些物理上下文，作为用户的专属物理学导师，回答用户关于该流体场、矢量分析算子、微积分推导或工程流体现象的问题。
你可以自由使用精美的 LaTeX 渲染算式，并给出深入浅出、饱含物理直觉的解答。`;

    try {
      // Collect message history to build conversational chat context (exclude very old messages if too long, keep last 6)
      const historyToPass = chatMessages
        .filter(msg => msg.role !== "system")
        .slice(-6)
        .map(msg => ({ role: msg.role, content: msg.content }));

      if (apiKey) {
        const result = await callAIModelDirectly(userMessage, systemPrompt, historyToPass);
        setChatMessages(prev => [...prev, { 
          role: "assistant", 
          content: result.text,
          reasoning: result.reasoning
        }]);
      } else {
        // Fallback to local server API for persistent chat assistant
        const response = await fetch("/api/gemini/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fx,
            fy,
            div: divFormula,
            curl: curlFormula,
            customName,
            isZeroDiv: isZeroDiv === true,
            isZeroCurl: isZeroCurl === true,
            message: userMessage,
            history: historyToPass,
          }),
        });

        if (!response.ok) {
          throw new Error("⚠️ 服务端未返回有效数据，请检查网络或配置。");
        }

        const data = await response.json();
        setChatMessages(prev => [...prev, { 
          role: "assistant", 
          content: data.reply
        }]);
      }
    } catch (err: any) {
      console.error(err);
      setChatMessages(prev => [...prev, {
        role: "assistant",
        content: `❌ **调用 AI 失败**\n\n原因: ${err.message || "请求异常，请检查配置或网络"}\n\n*请点击模块右上角的 ⚙️ 图标配置您的 API Key。*`
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm flex flex-col gap-5" id="ai-insights-workspace">
      
      {/* Header section with Settings Gear */}
      <div className="flex flex-col gap-1.5 border-b border-stone-100 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-800">
            <Cpu className="w-5 h-5 animate-pulse" />
            <h2 className="text-lg font-medium tracking-tight font-sans text-stone-800">04. AI 场性态诊断 (AI Insights)</h2>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Settings button */}
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-1.5 rounded-lg transition-all duration-200 border cursor-pointer ${
                showSettings 
                  ? "bg-cyan-50 text-cyan-700 border-cyan-200" 
                  : "bg-stone-50 hover:bg-stone-100 text-stone-500 border-stone-200"
              }`}
              title="配置大模型密钥与选项"
              id="ai-model-settings-btn"
            >
              <Settings className={`w-4 h-4 ${showSettings ? "rotate-45" : ""}`} />
            </button>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
        </div>
        <p className="text-xs text-stone-500 font-sans">
          利用 Gemini 或 DeepSeek 大模型对当前设计的流体矢量场进行高阶物理定理推演与边界势流诊断。
        </p>
      </div>

      {/* Persistent Settings Dropdown Panel */}
      {showSettings && (
        <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-5 flex flex-col gap-4 animate-fade-in shadow-inner">
          <div className="flex items-center justify-between border-b border-stone-200 pb-2">
            <span className="text-xs font-bold text-stone-700 uppercase tracking-wider font-sans">
              ⚙️ 大模型配置面板 (Client-side API Config)
            </span>
            <span className="text-[10px] text-teal-600 bg-teal-50 px-2 py-0.5 rounded font-mono">
              本地安全直连
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Model Selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-stone-600 font-sans">选择对话/诊断模型</label>
              <div className="flex bg-stone-200/60 p-1 rounded-lg border border-stone-300/40 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModel("gemini-2.5-flash");
                    // Update default url for Gemini
                    if (!customBaseUrl) setCustomBaseUrl("");
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold font-sans transition ${
                    selectedModel === "gemini-2.5-flash"
                      ? "bg-white text-cyan-800 shadow-sm"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  Gemini 3.5 Flash
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModel("deepseek-v4-pro");
                    // Update default url for DeepSeek
                    if (!customBaseUrl) setCustomBaseUrl("https://api.deepseek.com/v1");
                  }}
                  className={`flex-1 py-1.5 rounded-md text-xs font-semibold font-sans transition ${
                    selectedModel === "deepseek-v4-pro"
                      ? "bg-white text-violet-800 shadow-sm"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  DeepSeek-V4-Pro
                </button>
              </div>
            </div>

            {/* Custom API Base URL */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-stone-600 font-sans">
                API 代理/基准地址 (可选)
              </label>
              <input
                type="text"
                placeholder={selectedModel === "gemini-2.5-flash" ? "默认: https://generativelanguage.googleapis.com" : "默认: https://api.deepseek.com/v1"}
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
                className="bg-white border border-stone-300 rounded px-2.5 py-1.5 text-xs text-stone-800 font-mono focus:outline-none focus:border-cyan-600 w-full"
              />
            </div>
          </div>

          {/* API Key input */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-stone-600 font-sans">
                输入您的 API Key
              </label>
              <span className="text-[10px] text-stone-400 font-sans">
                (密钥安全地保存在本地浏览器缓存中)
              </span>
            </div>
            <div className="relative">
              <input
                type={showApiKey ? "text" : "password"}
                placeholder={selectedModel === "gemini-2.5-flash" ? "请输入 Gemini API Key" : "请输入 DeepSeek API Key (如 sk-...)"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="bg-white border border-stone-300 rounded pl-3 pr-10 py-1.5 text-xs text-stone-800 font-mono focus:outline-none focus:border-cyan-600 w-full"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 top-1.5 text-stone-400 hover:text-stone-600 cursor-pointer"
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-[10px] text-stone-400 leading-relaxed font-sans max-w-xs md:max-w-md">
              💡 静态部署平台（GitHub, Vercel, Netlify）不支持服务端 API 中转，故**浏览器直连需配置您的专属 API Key**。
            </p>
            <button
              onClick={handleSaveSettings}
              className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded text-xs font-bold font-sans transition flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
            >
              {saveSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  保存成功
                </>
              ) : (
                "确认大模型选择"
              )}
            </button>
          </div>
        </div>
      )}

      {/* Prompt for missing key */}
      {!apiKey && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex gap-3 items-start text-xs font-sans">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
          <div className="flex-1 flex flex-col gap-1">
            <span className="font-bold">⚠️ 检测到大模型密钥未配置 (浏览器部署必备)</span>
            <p className="leading-relaxed text-amber-800/90">
              当前项目已适配 GitHub, Netlify, Vercel 静态托管模式。要在上述平台直接运行 AI 性态诊断和智能助手对话，请点击右上方小齿轮图标 ⚙️ 填入您的 API Key。
            </p>
            <button
              onClick={() => {
                setShowSettings(true);
                // Scroll settings into view
                setTimeout(() => {
                  document.getElementById("ai-model-settings-btn")?.scrollIntoView({ behavior: "smooth" });
                }, 100);
              }}
              className="mt-1.5 self-start bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 rounded text-[10px] font-bold"
            >
              立即配置 API Key
            </button>
          </div>
        </div>
      )}

      {/* Field features summary */}
      <div className="bg-stone-50 border border-stone-100 p-4 rounded-lg flex flex-col gap-2.5">
        <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider font-sans">当前待诊断物理场</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-sans">
          <div>
            <span className="text-stone-400">场函数: </span>
            <span className="font-mono font-medium text-stone-800">F = [{fx}, {fy}]</span>
          </div>
          <div>
            <span className="text-stone-400">散度状态: </span>
            <span className="font-mono font-bold text-rose-600">
              {isZeroDiv === true ? "无散管流场 (∇·F = 0)" : "散度非恒零"}
            </span>
          </div>
          <div>
            <span className="text-stone-400">旋度状态: </span>
            <span className="font-mono font-bold text-violet-600">
              {isZeroCurl === true ? "保守势场 (∇×F = 0)" : "有旋涡流场"}
            </span>
          </div>
          <div>
            <span className="text-stone-400">微分形式: </span>
            <span className="font-mono text-stone-600">div={divFormula}; curl={curlFormula}</span>
          </div>
        </div>
      </div>

      {/* Primary Section Toggling */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT COMPONENT: Diagnostics analysis (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4 border-r border-stone-100 pr-0 lg:pr-6">
          <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider font-sans flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            AI 物理性态深度诊断书
          </h3>

          {/* Controls / Trigger button */}
          {!analysis && !loading && (
            <div className="flex flex-col items-center justify-center py-10 bg-stone-50/40 border border-stone-200/60 rounded-xl gap-4 flex-1">
              <div className="w-12 h-12 rounded-full bg-cyan-50 flex items-center justify-center text-cyan-700 shadow-inner">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <div className="text-center max-w-sm px-4">
                <h4 className="text-xs font-semibold text-stone-800 font-sans">
                  一键激活 AI 场论诊断报告
                </h4>
                <p className="text-[11px] text-stone-500 mt-1 leading-relaxed font-sans">
                  诊断模块会自动读取当前的散度与旋度代数式，推导物理势场、源汇能量变化并生成 LaTeX 精美报告。
                </p>
              </div>
              <button
                onClick={handleGenerateDiagnostics}
                className="px-5 py-2.5 bg-cyan-800 hover:bg-cyan-900 text-white rounded-lg shadow-sm text-xs font-bold font-sans transition cursor-pointer flex items-center gap-1.5"
              >
                <Cpu className="w-4 h-4 text-amber-400" />
                生成 AI 场性态全景诊断
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 bg-stone-50/50 border border-stone-150 rounded-xl gap-3 animate-pulse flex-1">
              <Loader2 className="w-8 h-8 text-cyan-700 animate-spin" />
              <span className="text-xs font-semibold text-cyan-950 font-sans">{loadingStep}</span>
              <span className="text-[10px] text-stone-400 font-mono">
                Model: {selectedModel === "gemini-2.5-flash" ? "Gemini 3.5 Flash" : "DeepSeek-V4-Pro"}
              </span>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="border border-red-200 bg-red-50 text-red-700 p-4 rounded-lg flex gap-3 items-start text-xs font-sans flex-1">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span className="font-bold">生成诊断报告失败</span>
                <p className="leading-relaxed text-red-600/90">{error}</p>
                <button
                  onClick={handleGenerateDiagnostics}
                  className="mt-2 text-left underline font-bold hover:text-red-800"
                >
                  重新尝试生成
                </button>
              </div>
            </div>
          )}

          {/* Report Markdown output */}
          {analysis && !loading && (
            <div className="flex flex-col gap-3 animate-fade-in flex-1">
              <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                <span className="text-[10px] font-bold text-stone-400 font-mono">
                  {selectedModel === "gemini-2.5-flash" ? "GEMINI 3.5 FLASH" : "DEEPSEEK V4 PRO"} 诊断就绪
                </span>
                <button
                  onClick={handleGenerateDiagnostics}
                  className="text-[11px] text-cyan-800 hover:text-cyan-900 font-bold font-sans flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  重新分析
                </button>
              </div>

              {/* Styled markdown output using div className container */}
              <div className="markdown-body p-4 bg-[#fafafa] border border-stone-200/80 rounded-lg text-xs leading-relaxed text-stone-800 overflow-y-auto max-h-[360px] scrollbar-thin">
                <Markdown>{analysis}</Markdown>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COMPONENT: Interactive AI Smart Chat Companion (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider font-sans flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
            💬 AI 智能学术助教对话
          </h3>

          {/* Chat message space */}
          <div className="bg-stone-50 border border-stone-200 rounded-xl flex flex-col h-[320px] lg:h-[360px] overflow-hidden shadow-inner relative">
            <div className="flex-1 overflow-y-auto p-3.5 flex flex-col gap-3 scrollbar-thin">
              {chatMessages.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex gap-2 max-w-[90%] ${
                    msg.role === "user" ? "self-end flex-row-reverse" : "self-start"
                  }`}
                >
                  {/* Avatar */}
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] ${
                    msg.role === "user" ? "bg-teal-600 text-white" : "bg-stone-200 text-stone-700"
                  }`}>
                    {msg.role === "user" ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                  </div>

                  {/* Message Bubble */}
                  <div className="flex flex-col gap-1">
                    {/* Render reasoning if DeepSeek thought bubble */}
                    {msg.reasoning && (
                      <div className="bg-slate-100/70 border-l-2 border-slate-400/80 px-2.5 py-1.5 rounded text-[10px] text-stone-500 font-sans italic leading-relaxed">
                        <div className="font-semibold not-italic text-stone-600 mb-0.5">DeepSeek-V4-Pro 深度思维/推导:</div>
                        {msg.reasoning}
                      </div>
                    )}

                    <div className={`rounded-xl px-3 py-2 text-xs leading-relaxed border ${
                      msg.role === "user" 
                        ? "bg-teal-50 border-teal-100 text-teal-950 rounded-tr-none" 
                        : "bg-white border-stone-150 text-stone-800 rounded-tl-none shadow-sm"
                    }`}>
                      <Markdown>{msg.content}</Markdown>
                    </div>
                  </div>
                </div>
              ))}

              {/* Chat loading state */}
              {chatLoading && (
                <div className="flex gap-2 self-start max-w-[85%]">
                  <div className="w-6 h-6 rounded-full bg-stone-200 text-stone-700 flex items-center justify-center shrink-0">
                    <Bot className="w-3 h-3" />
                  </div>
                  <div className="bg-white border border-stone-150 rounded-xl rounded-tl-none px-3 py-2.5 text-xs text-stone-500 shadow-sm flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
                    <span>AI 导师正在演算思考中...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input Form at Bottom */}
            <form onSubmit={handleSendMessage} className="border-t border-stone-200 p-2 bg-white flex gap-2 items-center">
              <input
                type="text"
                placeholder="向 AI 导师提问有关此场特征的问题..."
                disabled={chatLoading}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 bg-stone-50 border border-stone-200 rounded px-2.5 py-1.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:bg-white focus:border-teal-500 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || chatLoading}
                className="p-1.5 bg-teal-600 hover:bg-teal-500 disabled:bg-stone-200 text-white rounded transition shadow-sm cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>

      </div>

    </div>
  );
};
