import { explainQuestionWithVoice } from "../server/explainVoiceCore.js";

export const maxDuration = 60;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: "Invalid JSON body" });
      return;
    }
  }

  const apiKey = process.env.GEMINI_API_KEY || "";
  const { status, payload } = await explainQuestionWithVoice(apiKey, body || {});
  res.status(status).json(payload);
}
