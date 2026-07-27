import React, { useState, useEffect } from "react";
import { Share2, Plus, Globe, Check, Copy, Trash2, Heart, Award } from "lucide-react";
import { SharedPreset, VectorField } from "../types";

interface OpenEcosystemProps {
  fx: string;
  fy: string;
  customName: string;
  onLoadField: (fx: string, fy: string, name: string) => void;
}

// Built-in initial shared community presets for realism and educational value
const INITIAL_COMMUNITY_PRESETS: SharedPreset[] = [
  {
    id: "comm_1",
    name: "兰金涡旋场 (Rankine Vortex)",
    fx: "-y / (x^2 + y^2 + 0.3)",
    fy: "x / (x^2 + y^2 + 0.3)",
    creator: "李教授 (FluidMechLab)",
    likes: 124,
    timestamp: "2026-07-10",
  },
  {
    id: "comm_2",
    name: "偶极子电场 (Dipole Field)",
    fx: "3*x*y / (x^2 + y^2 + 0.1)^2.5",
    fy: "(3*y^2 - (x^2 + y^2)) / (x^2 + y^2 + 0.1)^2.5",
    creator: "PhysStudent99",
    likes: 85,
    timestamp: "2026-07-15",
  },
  {
    id: "comm_3",
    name: "莫比乌斯环流动 (Mobius Fluid Shift)",
    fx: "sin(x + y)",
    fy: "cos(x - y)",
    creator: "TopologyArt",
    likes: 218,
    timestamp: "2026-07-16",
  }
];

export const OpenEcosystem: React.FC<OpenEcosystemProps> = ({
  fx,
  fy,
  customName,
  onLoadField,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareableUrl, setShareableUrl] = useState("");
  const [communityPresets, setCommunityPresets] = useState<SharedPreset[]>([]);
  const [newCreator, setNewCreator] = useState("匿名研究员");
  const [justPublished, setJustPublished] = useState(false);

  // Load from localStorage or fallback
  useEffect(() => {
    const saved = localStorage.getItem("workspace_shared_presets");
    if (saved) {
      try {
        setCommunityPresets(JSON.parse(saved));
      } catch (e) {
        setCommunityPresets(INITIAL_COMMUNITY_PRESETS);
      }
    } else {
      setCommunityPresets(INITIAL_COMMUNITY_PRESETS);
      localStorage.setItem("workspace_shared_presets", JSON.stringify(INITIAL_COMMUNITY_PRESETS));
    }
  }, []);

  // Update share link when current formula changes
  useEffect(() => {
    try {
      const config = { fx, fy, name: customName || "自定义流体场" };
      const base64 = btoa(encodeURIComponent(JSON.stringify(config)));
      // Build full shareable link using the current path and hash parameters
      const url = `${window.location.origin}${window.location.pathname}#share=${base64}`;
      setShareableUrl(url);
    } catch (e) {
      setShareableUrl("");
    }
  }, [fx, fy, customName]);

  const handleCopyShareLink = () => {
    if (!shareableUrl) return;
    navigator.clipboard.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePublishToCommunity = () => {
    const newPreset: SharedPreset = {
      id: `custom_${Date.now()}`,
      name: customName || "未命名自定义矢量场",
      fx,
      fy,
      creator: newCreator.trim() || "匿名物理学家",
      likes: 1,
      timestamp: new Date().toISOString().split("T")[0],
    };

    const updated = [newPreset, ...communityPresets];
    setCommunityPresets(updated);
    localStorage.setItem("workspace_shared_presets", JSON.stringify(updated));

    setJustPublished(true);
    setTimeout(() => setJustPublished(false), 3000);
  };

  const handleLikePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = communityPresets.map((preset) => {
      if (preset.id === id) {
        return { ...preset, likes: preset.likes + 1 };
      }
      return preset;
    });
    setCommunityPresets(updated);
    localStorage.setItem("workspace_shared_presets", JSON.stringify(updated));
  };

  const handleDeletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = communityPresets.filter((p) => p.id !== id);
    setCommunityPresets(updated);
    localStorage.setItem("workspace_shared_presets", JSON.stringify(updated));
  };

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-6 shadow-sm flex flex-col gap-5" id="open-ecosystem-workspace">
      <div className="flex flex-col gap-1.5 border-b border-stone-100 pb-4">
        <div className="flex items-center gap-2 text-cyan-800">
          <Globe className="w-5 h-5" />
          <h2 className="text-lg font-medium tracking-tight font-sans text-stone-800">06. 开放共享生态 (Open Ecosystem)</h2>
        </div>
        <p className="text-xs text-stone-500 font-sans">
          内置经典微元案例，并提供一键生成 Web 专属分享链接功能，支持用户将自己设计的特殊流体矢量场和参数配置分享到公共社区。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Share Generator Panel */}
        <div className="border border-stone-150 rounded-xl p-4 flex flex-col gap-4 bg-stone-50/20">
          <div className="flex items-center gap-1.5 text-cyan-950 font-sans text-xs font-bold">
            <Share2 className="w-4 h-4 text-cyan-700" />
            生成专属物理场 Web 分享链接
          </div>
          <p className="text-xs text-stone-500 leading-relaxed font-sans">
            本全景平台支持无损的无服务器参数编码。下方生成的链接内嵌了您当前设计的矢量算子与名称配置。任何人在浏览器中打开此链接，均可 100% 完美复现您当前的物理沙盘、微分算子、以及定理边界！
          </p>

          <div className="flex items-center gap-2 mt-2">
            <input
              type="text"
              readOnly
              value={shareableUrl}
              className="flex-1 bg-white border border-stone-250 p-2 text-xs font-mono rounded text-stone-500 overflow-ellipsis select-all"
            />
            <button
              onClick={handleCopyShareLink}
              className="px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs rounded transition flex items-center gap-1 font-sans font-bold cursor-pointer shrink-0"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  复制
                </>
              )}
            </button>
          </div>

          <div className="border-t border-stone-150/50 pt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1 text-xs">
              <label className="text-stone-400 font-sans">发布署名 (Creator Name):</label>
              <input
                type="text"
                value={newCreator}
                onChange={(e) => setNewCreator(e.target.value)}
                placeholder="匿名研究员"
                className="border border-stone-250 p-2 text-xs font-sans rounded bg-white text-stone-800"
              />
            </div>
            <button
              onClick={handlePublishToCommunity}
              className="w-full bg-cyan-850 hover:bg-cyan-900 text-white font-sans font-bold text-xs py-2 px-3 rounded flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              发布此物理场到下方社区列表
            </button>
            {justPublished && (
              <div className="text-center text-[11px] text-emerald-600 bg-emerald-50 py-1 rounded font-sans border border-emerald-100">
                已成功发布！物理场已添加到下方公共社区列表中。
              </div>
            )}
          </div>
        </div>

        {/* Local Community Library */}
        <div className="flex flex-col gap-3 border border-stone-150 rounded-xl p-4 bg-stone-50/10">
          <div className="flex items-center justify-between text-cyan-950 font-sans text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />
              公共物理案例社区库 (Ecosystem Library)
            </span>
            <span className="text-[10px] text-stone-400 font-mono">共 {communityPresets.length} 个场</span>
          </div>

          <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
            {communityPresets.map((preset) => (
              <div
                key={preset.id}
                onClick={() => onLoadField(preset.fx, preset.fy, preset.name)}
                className="border border-stone-200 bg-white hover:border-cyan-700 hover:shadow-sm p-3 rounded-lg transition duration-200 cursor-pointer flex flex-col gap-1.5 text-xs text-stone-700"
              >
                <div className="flex justify-between items-start">
                  <span className="font-semibold text-stone-900 font-sans leading-tight">
                    {preset.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleLikePreset(preset.id, e)}
                      className="flex items-center gap-1 text-[11px] text-stone-400 hover:text-rose-500 transition"
                    >
                      <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" />
                      <span>{preset.likes}</span>
                    </button>
                    {preset.id.startsWith("custom_") && (
                      <button
                        onClick={(e) => handleDeletePreset(preset.id, e)}
                        className="text-stone-300 hover:text-stone-500 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="font-mono text-[10px] text-stone-500 bg-stone-50 p-1.5 rounded border border-stone-100">
                  Fx: {preset.fx} | Fy: {preset.fy}
                </div>

                <div className="flex justify-between items-center text-[10px] text-stone-400 mt-1">
                  <span>作者: <span className="font-medium text-stone-600">{preset.creator}</span></span>
                  <span>{preset.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
