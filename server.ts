import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.post("/api/explain", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.status(503).json({
        error: "Gemini API key is not configured in Secrets. Using verified baseline narrative.",
      });
      return;
    }

    try {
      const {
        language = "en",
        projectName = "Alt-Credit Scoring — SME & B40 Inclusion",
        modelVersion = "AltScore v2.3.1",
        threshold = 0.5,
        metrics = [],
        suppressedCount = 1,
        topProxy = "postcode (AUC 0.74)",
      } = req.body ?? {};

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const langLabel = language === "bm" ? "Bahasa Melayu (clear, natural Malaysian Malay)" : "English (clear, plain-English)";

      const prompt = [
        `Generate a concise fairness & statistics explanation in ${langLabel} for:`,
        `Project: ${projectName}`,
        `Model: ${modelVersion}`,
        `Pass score cutoff (s): >= ${Number(threshold).toFixed(2)}`,
        `Top proxy feature: ${topProxy}`,
        `Suppressed small cells (n < 30): ${suppressedCount}`,
        `Measured metrics: ${JSON.stringify(metrics)}`,
        `Requirements:`,
        `- Cite ONLY the exact numerical values provided above (100% numeral fidelity).`,
        `- Reference MOSTI AIGE & BNM FEAT fairness principles without giving legal advice.`,
        `- Return a short headline (<= 14 words), a 2-3 sentence summary body, and 2 actionable remediation steps.`,
      ].join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are SamaGuard AI's statistical explainability engine. You explain algorithmic fairness metrics clearly for students, analysts, and compliance reviewers while preserving 100% numerical fidelity.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              body: { type: Type.STRING },
              remediations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    evidence: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to generate explanation";
      res.status(502).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SamaGuard AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
