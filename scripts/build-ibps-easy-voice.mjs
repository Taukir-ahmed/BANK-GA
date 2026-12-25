import fs from "node:fs";
import path from "node:path";
import { ibpsClerkMocks } from "../src/data/mocks/index.js";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

function loadApiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = /^\s*GEMINI_API_KEY\s*=\s*(.+?)\s*$/.exec(line);
      if (m) return m[1].replace(/^['"]|['"]$/g, "");
    }
  }
  throw new Error("GEMINI_API_KEY not found in .env.local");
}

/**
 * Keep ONLY simple, text-based, single-fact rememberable questions from the 5 IBPS Clerk papers:
 * - Skip 2-mark complex / multi-statement questions (index >= 30)
 * - Skip percentages, currency amounts, dates/years-only, ranks/sections/buckets/ratios-only
 * - Skip semicolon multi-part answers or long sentence options
 */
function isEasyRememberable(q, idx) {
  if (idx >= 30) return false;
  if (q.type === "statements") return false;

  const opts = q.options || [];
  if (opts.some((o) => /%/.test(o))) return false;
  if (opts.some((o) => /[₹$]/.test(o))) return false;
  if (opts.some((o) => o.includes(";"))) return false;
  if (opts.some((o) => /^\s*\d+\s*:\s*\d+/.test(o))) return false;

  const dateOrYearCount = opts.filter((o) =>
    /\b(19|20)\d{2}\b|\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/i.test(o)
  ).length;
  if (dateOrYearCount >= 3) return false;

  const numericOnlyCount = opts.filter((o) =>
    /^\s*(Section\s+\d+|Bucket\s+\d+|\d+(st|nd|rd|th)?(\s|$)|[\d.,\s\-–—]+(days|years|months|million|billion|crore|lakh|medals)?)/i.test(o)
  ).length;
  if (numericOnlyCount >= 3) return false;

  const avgLen = opts.reduce((s, o) => s + o.length, 0) / opts.length;
  if (avgLen > 32) return false;

  return true;
}

async function generateOne(apiKey, q) {
  const answerText = q.options[q.answer];
  const prompt = `You are a friendly banking exam tutor helping a student memorize simple, high-yield Current Affairs right before IBPS Clerk Mains.
Return ONLY valid JSON with two keys: "en" and "hinglish".

Rules for BOTH "en" and "hinglish":
- 45 to 65 words ONLY (super short, easy to listen to in 15-20 seconds).
- Plain spoken sentences ONLY. No markdown, no bullet points, no asterisks, no quotes around everything.
- Beat 1: State the simple direct answer clearly.
- Beat 2: Explain what it is in 1 super simple sentence (no heavy jargon, no confusing numbers).
- Beat 3: Give 1 tiny sticky memory hook so it stays in the brain in the exam hall.
- For "hinglish": natural everyday Indian Hinglish in clean Roman script (e.g. "Yaad rakhna...").
- Stay 100% faithful to the provided answer and note.

Question: ${q.q}
Correct Answer: ${answerText}
Note: ${q.note || ""}`;

  const res = await fetch(`${API_BASE}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 350,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Gemini error ${res.status}: ${t.slice(0, 200)}`);
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const parsed = JSON.parse(raw);
  if (!parsed?.en || !parsed?.hinglish) {
    throw new Error("Missing en/hinglish in response");
  }
  return {
    en: String(parsed.en).replace(/\s+/g, " ").trim(),
    hinglish: String(parsed.hinglish).replace(/\s+/g, " ").trim(),
  };
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

async function main() {
  const apiKey = loadApiKey();
  const tasks = [];

  for (const paper of ibpsClerkMocks) {
    paper.questions.forEach((q, idx) => {
      if (isEasyRememberable(q, idx)) {
        tasks.push({ key: `${paper.id}:${idx}`, paperId: paper.id, idx, q });
      }
    });
  }

  console.log(`Selected ${tasks.length} easy text-based questions across 5 IBPS Clerk papers.`);

  let done = 0;
  const entries = await runPool(tasks, 6, async (item) => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await generateOne(apiKey, item.q);
        done++;
        if (done % 10 === 0 || done === tasks.length) {
          console.log(`Progress: ${done}/${tasks.length}`);
        }
        return [item.key, res];
      } catch (err) {
        if (attempt === 3) throw err;
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
  });

  const mapObj = Object.fromEntries(entries);
  const outPath = path.resolve(process.cwd(), "src/data/mocks/ibpsEasyVoice.js");
  const content = `// Auto-generated local voice explanations for easy, text-based rememberable questions
// across the 5 IBPS Clerk Mains 2026 practice papers (skips %/numbers/dates/complex statements).
// Zero API calls at runtime — played locally via browser SpeechSynthesis.

export const IBPS_EASY_VOICE = ${JSON.stringify(mapObj, null, 2)};

export function getLocalVoiceNote(sheetId, questionIndex) {
  return IBPS_EASY_VOICE[\`${"${sheetId}:${questionIndex}"}\`] || null;
}
`;

  fs.writeFileSync(outPath, content, "utf8");
  console.log(`Wrote ${Object.keys(mapObj).length} local voice explanations to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
