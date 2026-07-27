import React, { useState } from "react";
import { BookOpen, HelpCircle, Compass, Zap, HelpCircle as HelpIcon } from "lucide-react";

export const ConceptualGuide: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"divergence" | "curl" | "nabla">("nabla");

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm flex flex-col gap-6" id="conceptual-guide">
      <div className="flex flex-col gap-1.5 border-b border-stone-100 pb-4">
        <div className="flex items-center gap-2 text-teal-700">
          <BookOpen className="w-5 h-5" />
          <h2 className="text-lg font-medium tracking-tight font-sans text-stone-800">01. 知识导引 (Conceptual Guide)</h2>
        </div>
        <p className="text-xs text-stone-500 font-sans">
          建立哈密顿算子 $\nabla$ 与流体场强变化的直观映射。深入理解流体动力学的基石数学语言。
        </p>
        <p className="text-xs text-teal-800/85 font-sans bg-teal-50/40 border border-teal-100/50 rounded-lg p-3 mt-1 leading-relaxed">
          <strong>项目概览：</strong>本项目依托交互式矢量场可视化、实时物理探针与代码在线验证，旨在帮助学习者以直观且动态交互的方式，深刻掌握哈密顿算子下流体力学中散度、旋度以及场线动力学演化的数学本质与核心规律。
        </p>
      </div>

      {/* Guide Tabs */}
      <div className="grid grid-cols-3 gap-2 bg-stone-100/80 p-1 rounded-lg text-xs font-sans">
        <button
          onClick={() => setActiveTab("nabla")}
          className={`py-2 rounded-md transition font-medium ${
            activeTab === "nabla"
              ? "bg-white text-teal-900 shadow-sm"
              : "text-stone-600 hover:bg-stone-50"
          }`}
        >
          哈密顿算子 ∇
        </button>
        <button
          onClick={() => setActiveTab("divergence")}
          className={`py-2 rounded-md transition font-medium ${
            activeTab === "divergence"
              ? "bg-white text-teal-900 shadow-sm"
              : "text-stone-600 hover:bg-stone-50"
          }`}
        >
          散度 (Divergence)
        </button>
        <button
          onClick={() => setActiveTab("curl")}
          className={`py-2 rounded-md transition font-medium ${
            activeTab === "curl"
              ? "bg-white text-teal-900 shadow-sm"
              : "text-stone-600 hover:bg-stone-50"
          }`}
        >
          旋度 (Curl)
        </button>
      </div>

      {/* Tab Contents with premium visual layouts */}
      {activeTab === "nabla" && (
        <div className="flex flex-col gap-4 animate-fade-in text-stone-700">
          <div className="bg-teal-50/50 border border-teal-100 rounded-lg p-4 flex gap-4 items-start">
            <Compass className="w-8 h-8 text-teal-600 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-teal-950 font-sans">什么是哈密顿算子 ∇ (Nabla / Del)？</h3>
              <p className="text-xs text-stone-600 leading-relaxed font-sans">
                哈密顿算子，符号为 ∇，是多元微积分中极其核心的向量微分算子。
                在二维笛卡尔坐标系中，它被形式化定义为一个“向量算子”：
              </p>
              <div className="bg-white/80 border border-teal-100/50 p-2.5 rounded font-mono text-center text-xs text-stone-800 my-1 shadow-inner">
                ∇ = ( ∂/∂x ) i + ( ∂/∂y ) j
              </div>
              <p className="text-xs text-stone-600 leading-relaxed font-sans">
                它本身不代表任何数值，必须作用于物理场（标量场或矢量场）才有意义：
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-stone-150 rounded-lg p-4 flex flex-col gap-2">
              <span className="text-xs font-bold text-stone-400 font-mono">1. 梯度 (GRADIENT)</span>
              <h4 className="text-xs font-semibold text-stone-800 font-sans">∇φ (作用于标量场)</h4>
              <p className="text-xs text-stone-500 leading-relaxed font-sans">
                标量函数 φ（如温度、气压）的梯度是一个矢量，指向场变化率最大、最陡峭的方向。
              </p>
            </div>
            <div className="border border-stone-150 rounded-lg p-4 flex flex-col gap-2 bg-stone-50/30">
              <span className="text-xs font-bold text-stone-400 font-mono">2. 散度与旋度 (DIV & CURL)</span>
              <h4 className="text-xs font-semibold text-stone-800 font-sans">∇ · F 与 ∇ × F (作用于矢量场)</h4>
              <p className="text-xs text-stone-500 leading-relaxed font-sans">
                作用于流体流速或力场等矢量场。分别通过点乘和叉乘描述流场的“源性”和“旋性”。
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === "divergence" && (
        <div className="flex flex-col gap-4 animate-fade-in text-stone-700">
          <div className="bg-rose-50/40 border border-rose-100 rounded-lg p-4 flex gap-4 items-start">
            <Zap className="w-8 h-8 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-rose-950 font-sans">散度 (Divergence) — ∇ · F (通量源强)</h3>
              <p className="text-xs text-stone-600 leading-relaxed font-sans">
                散度衡量的是一个无穷小区域内，矢量场向外流出的“净通量”流量。
              </p>
              <div className="bg-white/80 border border-rose-100/50 p-2.5 rounded font-mono text-center text-xs text-stone-800 my-1 shadow-inner">
                div F = ∇ · F = ∂Fx/∂x + ∂Fy/∂y
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-rose-100 bg-rose-50/10 rounded-lg p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500 animate-pulse" />
                <h4 className="text-xs font-bold text-rose-800 font-sans">正散度 (div F &gt; 0) — “泉 (Source)”</h4>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed font-sans">
                流体向外喷薄涌出。在物理探针中，**虚拟气球会逐渐膨胀**。代表该位置有物料、能量或通量正在源源不断地生成。
              </p>
            </div>
            <div className="border border-teal-100 bg-teal-50/10 rounded-lg p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-teal-500 animate-pulse" />
                <h4 className="text-xs font-bold text-teal-700 font-sans">负散度 (div F &lt; 0) — “洞 (Sink)”</h4>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed font-sans">
                流体向内汇聚。在物理探针中，**气球会向内收缩塌陷**。代表该位置是吸收能量或流速汇集流入的汇（Sink）。
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === "curl" && (
        <div className="flex flex-col gap-4 animate-fade-in text-stone-700">
          <div className="bg-violet-50/40 border border-violet-100 rounded-lg p-4 flex gap-4 items-start">
            <HelpIcon className="w-8 h-8 text-violet-600 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-violet-950 font-sans">旋度 (Curl / Rot) — ∇ × F (环量涡强)</h3>
              <p className="text-xs text-stone-600 leading-relaxed font-sans">
                旋度衡量流体在一点附近的无穷小闭合曲线上的“自转旋转强度”和旋转轴的方向。
                在二维平面内，它退化为一个垂直于纸面的标量：
              </p>
              <div className="bg-white/80 border border-violet-100/50 p-2.5 rounded font-mono text-center text-xs text-stone-800 my-1 shadow-inner">
                curl F = ( ∇ × F )_z = ∂Fy/∂x - ∂Fx/∂y
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-violet-150 rounded-lg p-4 flex flex-col gap-1.5">
              <h4 className="text-xs font-bold text-violet-800 font-sans">右手螺旋定则 (Right-Hand Rule)</h4>
              <p className="text-xs text-stone-500 leading-relaxed font-sans">
                如果右手四指顺着流体自转的方向弯曲，大拇指指向的方向就是旋度的方向。在二维平面中，**逆时针旋转定义为正，顺时针旋转为负**。
              </p>
            </div>
            <div className="border border-violet-150 rounded-lg p-4 flex flex-col gap-1.5 bg-violet-50/5">
              <h4 className="text-xs font-bold text-violet-800 font-sans">物理探针演示 — “小风扇 (Mini-Fan)”</h4>
              <p className="text-xs text-stone-500 leading-relaxed font-sans">
                将一个小叶轮（风扇）放入矢量场中。在纯剪切或旋涡流场中，即使风扇中心位置不动，其叶片由于两端流速不同，也会**被冲刷得飞速旋转**。风扇转速直观反映旋度大小。
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
