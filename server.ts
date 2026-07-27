import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with safety checks and custom User-Agent
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set.");
    }
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ai;
}

// API endpoint for Vector Field AI analysis
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const { fx, fy, div, curl, customName, isZeroDiv, isZeroCurl } = req.body;

    if (!fx || !fy) {
      return res.status(400).json({ error: "Missing vector field formulas." });
    }

    const client = getGeminiClient();

    const prompt = `你是一个资深的物理学与流体力学专家。
目前用户在我们的“矢量场流体动力学智能全景工作台”中，设计/选择了一个二维矢量场：
- 场名称/类型: ${customName || "自定义矢量场"}
- 矢量场公式: F(x, y) = (${fx}) * i + (${fy}) * j
- 计算得到的数据或特征:
  * 散度 (Divergence): ${div}
  * 旋度 (Curl): ${curl}
  * 散度为零（无散场/管流场）: ${isZeroDiv ? "是" : "否"}
  * 旋度为零（无旋场/保守场/无涡流）: ${isZeroCurl ? "是" : "否"}

请你针对该矢量场进行以下专业的“AI 场性态诊断”与“高阶定理推演”：
1. **场性态物理诊断 (Field Diagnostics)**: 分析该场的散度、旋度分布特征。解释其物理直觉。例如，若散度为零说明它是不可压缩流体还是管流场；若散度非零，哪些区域是涌出的“源”（fountain）或吸入的“汇”（sink）。若旋度为零说明它是无旋保守场（如静电场、重力场），可以用势函数表示；若旋度非零，流体在哪些地方做怎样的旋转，其物理环流意味着什么。
2. **物理场景应用映射 (Physical Mapping)**: 这种矢量场模型在自然界或工程中对应什么实际物理现象？（例如：龙卷风、点电荷、电磁波、理想流体剪切流动、超流体涡旋、冷热对流等）。
3. **高阶物理定理推演 (Advanced Theorem Deduction)**: 结合麦克斯韦方程组（Maxwell's Equations）、高斯散度定理（Gauss's Divergence Theorem）或斯托克斯公式（Stokes' Theorem）对该场进行高阶的数学与物理定理推导，并给出其对应的精美 LaTeX 公式。

请用专业、淡雅、严谨且富有物理直觉的中文简体进行回复。排版要精美清晰，使用 Markdown 格式（含 LaTeX 公式）。`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const analysisText = response.text || "未能生成分析报告。";
    res.json({ analysis: analysisText });
  } catch (error: any) {
    console.error("Gemini API error:", error);
    res.status(500).json({ error: error.message || "内部服务器错误" });
  }
});

// API endpoint for Vector Field AI persistent chat assistant
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { fx, fy, div, curl, customName, isZeroDiv, isZeroCurl, message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Missing message content." });
    }

    const client = getGeminiClient();

    const systemInstruction = `你是一个资深的物理学与流体力学教授，正在做学术辅导。
目前用户正在使用一个名为“矢量场流体动力学智能全景工作台”的平台。
当前用户正在研究的速度场/矢量场特征如下：
- 速度场名称/类型: ${customName || "自定义速度场"}
- 速度场方程: F(x, y) = (${fx || "未定义"}) * i + (${fy || "未定义"}) * j
- 计算得出的微分物理性质:
  * 散度 (Divergence ∇·F): ${div || "未定义"}
  * 旋度 (Curl ∇×F): ${curl || "未定义"}
  * 散度恒为零（不可压缩性/无源汇性）: ${isZeroDiv ? "是" : "否"}
  * 旋度恒为零（无旋性/保守势流）: ${isZeroCurl ? "是" : "否"}

请基于这些物理上下文，作为用户的专属物理学导师，回答用户关于该速度场、矢量分析算子、微积分推导或工程流体现象的问题。
你可以自由使用精美的 LaTeX 渲染算式（用 $$ 或 $ 括起来），并给出深入浅出、饱含物理直觉的解答。
请用专业、淡雅、严谨且富有物理直觉的中文简体进行回复。排版要精美清晰，使用 Markdown 格式。`;

    const contents = [];

    if (history && Array.isArray(history)) {
      for (const msg of history) {
        if (msg.role === "user") {
          contents.push({ role: "user", parts: [{ text: msg.content }] });
        } else if (msg.role === "assistant" || msg.role === "model") {
          contents.push({ role: "model", parts: [{ text: msg.content }] });
        }
      }
    }

    contents.push({ role: "user", parts: [{ text: message }] });

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
      },
    });

    const reply = response.text || "未能生成回复，请重试。";
    res.json({ reply });
  } catch (error: any) {
    console.error("Gemini Chat API error:", error);
    res.status(500).json({ error: error.message || "内部服务器错误" });
  }
});

// Vite server implementation
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

setupVite().catch((err) => {
  console.error("Failed to start server:", err);
});
