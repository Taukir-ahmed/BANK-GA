import { loadEnv } from "vite";
import { explainQuestionWithVoice } from "./explainVoiceCore.js";

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) {
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(obj));
}

function createMiddleware(apiKey) {
  return async (req, res, next) => {
    if (req.url !== "/api/explain-voice") return next();

    if (req.method !== "POST") {
      return sendJson(res, 405, { error: "Method not allowed" });
    }

    try {
      const body = await readJsonBody(req);
      const { status, payload } = await explainQuestionWithVoice(apiKey, body);
      return sendJson(res, status, payload);
    } catch (err) {
      return sendJson(res, 400, { error: err?.message || "Bad request" });
    }
  };
}

export function geminiVoicePlugin() {
  let apiKey = "";
  return {
    name: "gemini-voice-explain",
    configResolved(config) {
      const env = loadEnv(config.mode, config.root, "");
      apiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
    },
    configureServer(server) {
      server.middlewares.use(createMiddleware(apiKey));
    },
    configurePreviewServer(server) {
      server.middlewares.use(createMiddleware(apiKey));
    },
  };
}
