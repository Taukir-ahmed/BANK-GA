import { loadEnv } from "vite";

const LETTERS = ["A", "B", "C", "D", "E"];
const TEXT_MODEL = "gemini-2.5-flash";
const TTS_MODEL = "gemini-2.5-flash-preview-tts";
const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// In-memory cache so re-clicking the same question during a study session costs $0
const responseCache = new Map();

function pcmToWavBuffer(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRate(mimeType) {
  const match = /rate=(\d+)/i.exec(mimeType || "");
  return match ? Number(match[1]) : 24000;
}

function buildPrompt({ question, options, answerIndex, note, news, mustKnow, lang }) {
  const correctLetter = LETTERS[answerIndex] ?? "";
  const correctOption = options?.[answerIndex] ?? "";
  const optionsText = (options || [])
    .map((opt, idx) => `${LETTERS[idx]}. ${opt}`)
    .join("\n");

  const newsText =
    typeof news === "string"
      ? news
      : news
        ? `${news.headline || ""} ${news.reason || ""}`.trim()
        : "";

  const langRule =
    lang === "hinglish"
      ? "Speak in super natural, everyday Hinglish (simple English banking/GK terms mixed with easy Hindi connectors, written in clean Roman script like 'Yaad rakhna...')."
      : "Speak in super simple, clear, everyday Indian English — like a friendly topper explaining to a friend right before the exam.";

  return `You are a concise, friendly banking exam Current Affairs tutor (SBI/IBPS Clerk & PO Mains).
Explain this single question so it sticks in the student's brain permanently before the exam.

Rules:
- ${langRule}
- Keep it SHORT: 65 to 95 words total (about 25–35 seconds spoken).
- Plain spoken sentences ONLY. No markdown, no bullet points, no asterisks, no emojis.
- Structure smoothly in 3 quick beats:
  1. Direct answer in plain words (what the correct answer is).
  2. Simple 1–2 sentence explanation of the key must-know fact from the note (no fluff).
  3. One sticky Memory Hook at the end (a simple association, contrast, or trick so they never confuse it in the exam hall).
- Stay strictly accurate to the provided answer and note. Do not invent facts or numbers.

Question${mustKnow ? " (MUST-KNOW)" : ""}:
${question}

Options:
${optionsText}

Correct Answer: ${correctLetter}. ${correctOption}
Study Note: ${note || "None"}
${newsText ? `Context: ${newsText}` : ""}`;
}

async function generateSimpleScript(apiKey, payload) {
  const res = await fetch(`${API_BASE}/${TEXT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt(payload) }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 260,
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini text error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const script = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (!script) {
    throw new Error("Gemini returned an empty explanation.");
  }
  return script;
}

async function synthesizeVoice(apiKey, script, lang) {
  const styleCue =
    lang === "hinglish"
      ? "Speak warmly and clearly like a friendly Indian tutor revising with a student before an exam:"
      : "Speak warmly, clearly, and concisely like a friendly tutor helping a student remember a key exam fact:";

  const res = await fetch(`${API_BASE}/${TTS_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: `${styleCue}\n\n${script}` }],
        },
      ],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini TTS error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
  const inline = audioPart?.inlineData || audioPart?.inline_data;

  if (!inline?.data) {
    throw new Error("Gemini TTS returned no audio data.");
  }

  const mimeType = inline.mimeType || inline.mime_type || "audio/L16;codec=pcm;rate=24000";
  const rawBuf = Buffer.from(inline.data, "base64");

  if (/pcm|L16/i.test(mimeType)) {
    const sampleRate = parseSampleRate(mimeType);
    const wavBuf = pcmToWavBuffer(rawBuf, sampleRate);
    return {
      audioBase64: wavBuf.toString("base64"),
      audioMimeType: "audio/wav",
    };
  }

  return {
    audioBase64: inline.data,
    audioMimeType: mimeType,
  };
}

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

    if (!apiKey) {
      return sendJson(res, 500, {
        error: "GEMINI_API_KEY is missing in .env.local",
      });
    }

    try {
      const body = await readJsonBody(req);
      const lang = body.lang === "hinglish" ? "hinglish" : "en";
      const cacheKey = `${lang}::${body.question || ""}::${body.answerIndex ?? ""}`;

      if (responseCache.has(cacheKey)) {
        return sendJson(res, 200, { ...responseCache.get(cacheKey), cached: true });
      }

      const script = await generateSimpleScript(apiKey, { ...body, lang });

      let audioBase64 = null;
      let audioMimeType = null;
      let ttsFallback = false;
      let ttsError = null;

      try {
        const audio = await synthesizeVoice(apiKey, script, lang);
        audioBase64 = audio.audioBase64;
        audioMimeType = audio.audioMimeType;
      } catch (err) {
        ttsFallback = true;
        ttsError = err.message;
      }

      const result = {
        script,
        audioBase64,
        audioMimeType,
        ttsFallback,
        ttsError,
      };

      // Cache successful voice generations (and text-only if TTS failed? Only cache when audio succeeded so retry can get voice)
      if (audioBase64) {
        responseCache.set(cacheKey, result);
      }

      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, {
        error: err?.message || "Failed to generate voice explanation",
      });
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
