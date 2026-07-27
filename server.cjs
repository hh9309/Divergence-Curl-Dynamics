var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
var ai = null;
function getGeminiClient() {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set.");
    }
    ai = new import_genai.GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return ai;
}
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const { fx, fy, div, curl, customName, isZeroDiv, isZeroCurl } = req.body;
    if (!fx || !fy) {
      return res.status(400).json({ error: "Missing vector field formulas." });
    }
    const client = getGeminiClient();
    const prompt = `\u4F60\u662F\u4E00\u4E2A\u8D44\u6DF1\u7684\u7269\u7406\u5B66\u4E0E\u6D41\u4F53\u529B\u5B66\u4E13\u5BB6\u3002
\u76EE\u524D\u7528\u6237\u5728\u6211\u4EEC\u7684\u201C\u77E2\u91CF\u573A\u6D41\u4F53\u52A8\u529B\u5B66\u667A\u80FD\u5168\u666F\u5DE5\u4F5C\u53F0\u201D\u4E2D\uFF0C\u8BBE\u8BA1/\u9009\u62E9\u4E86\u4E00\u4E2A\u4E8C\u7EF4\u77E2\u91CF\u573A\uFF1A
- \u573A\u540D\u79F0/\u7C7B\u578B: ${customName || "\u81EA\u5B9A\u4E49\u77E2\u91CF\u573A"}
- \u77E2\u91CF\u573A\u516C\u5F0F: F(x, y) = (${fx}) * i + (${fy}) * j
- \u8BA1\u7B97\u5F97\u5230\u7684\u6570\u636E\u6216\u7279\u5F81:
  * \u6563\u5EA6 (Divergence): ${div}
  * \u65CB\u5EA6 (Curl): ${curl}
  * \u6563\u5EA6\u4E3A\u96F6\uFF08\u65E0\u6563\u573A/\u7BA1\u6D41\u573A\uFF09: ${isZeroDiv ? "\u662F" : "\u5426"}
  * \u65CB\u5EA6\u4E3A\u96F6\uFF08\u65E0\u65CB\u573A/\u4FDD\u5B88\u573A/\u65E0\u6DA1\u6D41\uFF09: ${isZeroCurl ? "\u662F" : "\u5426"}

\u8BF7\u4F60\u9488\u5BF9\u8BE5\u77E2\u91CF\u573A\u8FDB\u884C\u4EE5\u4E0B\u4E13\u4E1A\u7684\u201CAI \u573A\u6027\u6001\u8BCA\u65AD\u201D\u4E0E\u201C\u9AD8\u9636\u5B9A\u7406\u63A8\u6F14\u201D\uFF1A
1. **\u573A\u6027\u6001\u7269\u7406\u8BCA\u65AD (Field Diagnostics)**: \u5206\u6790\u8BE5\u573A\u7684\u6563\u5EA6\u3001\u65CB\u5EA6\u5206\u5E03\u7279\u5F81\u3002\u89E3\u91CA\u5176\u7269\u7406\u76F4\u89C9\u3002\u4F8B\u5982\uFF0C\u82E5\u6563\u5EA6\u4E3A\u96F6\u8BF4\u660E\u5B83\u662F\u4E0D\u53EF\u538B\u7F29\u6D41\u4F53\u8FD8\u662F\u7BA1\u6D41\u573A\uFF1B\u82E5\u6563\u5EA6\u975E\u96F6\uFF0C\u54EA\u4E9B\u533A\u57DF\u662F\u6D8C\u51FA\u7684\u201C\u6E90\u201D\uFF08fountain\uFF09\u6216\u5438\u5165\u7684\u201C\u6C47\u201D\uFF08sink\uFF09\u3002\u82E5\u65CB\u5EA6\u4E3A\u96F6\u8BF4\u660E\u5B83\u662F\u65E0\u65CB\u4FDD\u5B88\u573A\uFF08\u5982\u9759\u7535\u573A\u3001\u91CD\u529B\u573A\uFF09\uFF0C\u53EF\u4EE5\u7528\u52BF\u51FD\u6570\u8868\u793A\uFF1B\u82E5\u65CB\u5EA6\u975E\u96F6\uFF0C\u6D41\u4F53\u5728\u54EA\u4E9B\u5730\u65B9\u505A\u600E\u6837\u7684\u65CB\u8F6C\uFF0C\u5176\u7269\u7406\u73AF\u6D41\u610F\u5473\u7740\u4EC0\u4E48\u3002
2. **\u7269\u7406\u573A\u666F\u5E94\u7528\u6620\u5C04 (Physical Mapping)**: \u8FD9\u79CD\u77E2\u91CF\u573A\u6A21\u578B\u5728\u81EA\u7136\u754C\u6216\u5DE5\u7A0B\u4E2D\u5BF9\u5E94\u4EC0\u4E48\u5B9E\u9645\u7269\u7406\u73B0\u8C61\uFF1F\uFF08\u4F8B\u5982\uFF1A\u9F99\u5377\u98CE\u3001\u70B9\u7535\u8377\u3001\u7535\u78C1\u6CE2\u3001\u7406\u60F3\u6D41\u4F53\u526A\u5207\u6D41\u52A8\u3001\u8D85\u6D41\u4F53\u6DA1\u65CB\u3001\u51B7\u70ED\u5BF9\u6D41\u7B49\uFF09\u3002
3. **\u9AD8\u9636\u7269\u7406\u5B9A\u7406\u63A8\u6F14 (Advanced Theorem Deduction)**: \u7ED3\u5408\u9EA6\u514B\u65AF\u97E6\u65B9\u7A0B\u7EC4\uFF08Maxwell's Equations\uFF09\u3001\u9AD8\u65AF\u6563\u5EA6\u5B9A\u7406\uFF08Gauss's Divergence Theorem\uFF09\u6216\u65AF\u6258\u514B\u65AF\u516C\u5F0F\uFF08Stokes' Theorem\uFF09\u5BF9\u8BE5\u573A\u8FDB\u884C\u9AD8\u9636\u7684\u6570\u5B66\u4E0E\u7269\u7406\u5B9A\u7406\u63A8\u5BFC\uFF0C\u5E76\u7ED9\u51FA\u5176\u5BF9\u5E94\u7684\u7CBE\u7F8E LaTeX \u516C\u5F0F\u3002

\u8BF7\u7528\u4E13\u4E1A\u3001\u6DE1\u96C5\u3001\u4E25\u8C28\u4E14\u5BCC\u6709\u7269\u7406\u76F4\u89C9\u7684\u4E2D\u6587\u7B80\u4F53\u8FDB\u884C\u56DE\u590D\u3002\u6392\u7248\u8981\u7CBE\u7F8E\u6E05\u6670\uFF0C\u4F7F\u7528 Markdown \u683C\u5F0F\uFF08\u542B LaTeX \u516C\u5F0F\uFF09\u3002`;
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });
    const analysisText = response.text || "\u672A\u80FD\u751F\u6210\u5206\u6790\u62A5\u544A\u3002";
    res.json({ analysis: analysisText });
  } catch (error) {
    console.error("Gemini API error:", error);
    res.status(500).json({ error: error.message || "\u5185\u90E8\u670D\u52A1\u5668\u9519\u8BEF" });
  }
});
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { fx, fy, div, curl, customName, isZeroDiv, isZeroCurl, message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Missing message content." });
    }
    const client = getGeminiClient();
    const systemInstruction = `\u4F60\u662F\u4E00\u4E2A\u8D44\u6DF1\u7684\u7269\u7406\u5B66\u4E0E\u6D41\u4F53\u529B\u5B66\u6559\u6388\uFF0C\u6B63\u5728\u505A\u5B66\u672F\u8F85\u5BFC\u3002
\u76EE\u524D\u7528\u6237\u6B63\u5728\u4F7F\u7528\u4E00\u4E2A\u540D\u4E3A\u201C\u77E2\u91CF\u573A\u6D41\u4F53\u52A8\u529B\u5B66\u667A\u80FD\u5168\u666F\u5DE5\u4F5C\u53F0\u201D\u7684\u5E73\u53F0\u3002
\u5F53\u524D\u7528\u6237\u6B63\u5728\u7814\u7A76\u7684\u901F\u5EA6\u573A/\u77E2\u91CF\u573A\u7279\u5F81\u5982\u4E0B\uFF1A
- \u901F\u5EA6\u573A\u540D\u79F0/\u7C7B\u578B: ${customName || "\u81EA\u5B9A\u4E49\u901F\u5EA6\u573A"}
- \u901F\u5EA6\u573A\u65B9\u7A0B: F(x, y) = (${fx || "\u672A\u5B9A\u4E49"}) * i + (${fy || "\u672A\u5B9A\u4E49"}) * j
- \u8BA1\u7B97\u5F97\u51FA\u7684\u5FAE\u5206\u7269\u7406\u6027\u8D28:
  * \u6563\u5EA6 (Divergence \u2207\xB7F): ${div || "\u672A\u5B9A\u4E49"}
  * \u65CB\u5EA6 (Curl \u2207\xD7F): ${curl || "\u672A\u5B9A\u4E49"}
  * \u6563\u5EA6\u6052\u4E3A\u96F6\uFF08\u4E0D\u53EF\u538B\u7F29\u6027/\u65E0\u6E90\u6C47\u6027\uFF09: ${isZeroDiv ? "\u662F" : "\u5426"}
  * \u65CB\u5EA6\u6052\u4E3A\u96F6\uFF08\u65E0\u65CB\u6027/\u4FDD\u5B88\u52BF\u6D41\uFF09: ${isZeroCurl ? "\u662F" : "\u5426"}

\u8BF7\u57FA\u4E8E\u8FD9\u4E9B\u7269\u7406\u4E0A\u4E0B\u6587\uFF0C\u4F5C\u4E3A\u7528\u6237\u7684\u4E13\u5C5E\u7269\u7406\u5B66\u5BFC\u5E08\uFF0C\u56DE\u7B54\u7528\u6237\u5173\u4E8E\u8BE5\u901F\u5EA6\u573A\u3001\u77E2\u91CF\u5206\u6790\u7B97\u5B50\u3001\u5FAE\u79EF\u5206\u63A8\u5BFC\u6216\u5DE5\u7A0B\u6D41\u4F53\u73B0\u8C61\u7684\u95EE\u9898\u3002
\u4F60\u53EF\u4EE5\u81EA\u7531\u4F7F\u7528\u7CBE\u7F8E\u7684 LaTeX \u6E32\u67D3\u7B97\u5F0F\uFF08\u7528 $$ \u6216 $ \u62EC\u8D77\u6765\uFF09\uFF0C\u5E76\u7ED9\u51FA\u6DF1\u5165\u6D45\u51FA\u3001\u9971\u542B\u7269\u7406\u76F4\u89C9\u7684\u89E3\u7B54\u3002
\u8BF7\u7528\u4E13\u4E1A\u3001\u6DE1\u96C5\u3001\u4E25\u8C28\u4E14\u5BCC\u6709\u7269\u7406\u76F4\u89C9\u7684\u4E2D\u6587\u7B80\u4F53\u8FDB\u884C\u56DE\u590D\u3002\u6392\u7248\u8981\u7CBE\u7F8E\u6E05\u6670\uFF0C\u4F7F\u7528 Markdown \u683C\u5F0F\u3002`;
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
        systemInstruction
      }
    });
    const reply = response.text || "\u672A\u80FD\u751F\u6210\u56DE\u590D\uFF0C\u8BF7\u91CD\u8BD5\u3002";
    res.json({ reply });
  } catch (error) {
    console.error("Gemini Chat API error:", error);
    res.status(500).json({ error: error.message || "\u5185\u90E8\u670D\u52A1\u5668\u9519\u8BEF" });
  }
});
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}
setupVite().catch((err) => {
  console.error("Failed to start server:", err);
});
//# sourceMappingURL=server.cjs.map
