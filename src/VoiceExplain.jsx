import { useState, useEffect, useRef } from "react";

const clientCache = new Map();
let activeStopper = null;

function stopAnyPlayback() {
  if (activeStopper) {
    activeStopper();
    activeStopper = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function base64ToObjectUrl(base64, mimeType) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || "audio/wav" });
  return URL.createObjectURL(blob);
}

const SPEEDS = [1, 1.25, 1.5];

export default function VoiceExplain({ question, lang, onLangChange }) {
  const cacheKey = `${lang}::${question.q}::${question.answer}`;
  const cached = clientCache.get(cacheKey);

  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(cached || null);
  const [speedIdx, setSpeedIdx] = useState(0);

  const audioRef = useRef(null);
  const abortRef = useRef(null);

  const speed = SPEEDS[speedIdx];

  // Cleanup audio & in-flight requests on unmount (keyed by question+lang)
  useEffect(() => {
    return () => {
      stopAnyPlayback();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    };
  }, []);

  // Apply playback rate live if user changes speed while playing
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  function playResult(entry) {
    stopAnyPlayback();

    if (entry.audioUrl) {
      const audio = new Audio(entry.audioUrl);
      audio.playbackRate = speed;
      audioRef.current = audio;

      const stop = () => {
        audio.pause();
        audio.currentTime = 0;
        if (audioRef.current === audio) audioRef.current = null;
        setPlaying(false);
      };
      activeStopper = stop;

      audio.onended = () => {
        if (activeStopper === stop) activeStopper = null;
        if (audioRef.current === audio) audioRef.current = null;
        setPlaying(false);
      };
      audio.onerror = () => {
        if (activeStopper === stop) activeStopper = null;
        setPlaying(false);
        setError("Could not play audio.");
      };

      setPlaying(true);
      audio.play().catch((err) => {
        setPlaying(false);
        setError(err?.message || "Playback blocked by browser.");
      });
      return;
    }

    // Fallback to browser SpeechSynthesis if Gemini TTS was unavailable
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(entry.script);
      utter.rate = speed;
      utter.lang = lang === "hinglish" ? "en-IN" : "en-IN";

      const stop = () => {
        window.speechSynthesis.cancel();
        setPlaying(false);
      };
      activeStopper = stop;

      utter.onend = () => {
        if (activeStopper === stop) activeStopper = null;
        setPlaying(false);
      };
      utter.onerror = () => {
        if (activeStopper === stop) activeStopper = null;
        setPlaying(false);
      };

      setPlaying(true);
      window.speechSynthesis.speak(utter);
    }
  }

  async function handleTrigger() {
    if (playing) {
      stopAnyPlayback();
      return;
    }

    const existing = clientCache.get(cacheKey);
    if (existing) {
      setData(existing);
      playResult(existing);
      return;
    }

    stopAnyPlayback();
    setLoading(true);
    setError("");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/explain-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          question: question.q,
          options: question.options,
          answerIndex: question.answer,
          note: question.note || "",
          news: question.news || null,
          mustKnow: Boolean(question.mustKnow),
          lang,
        }),
      });

      const rawText = await res.text();
      let json = null;
      try {
        json = rawText ? JSON.parse(rawText) : null;
      } catch {
        throw new Error(
          res.status === 404
            ? "Voice API route (/api/explain-voice) not found on this host."
            : `Server returned non-JSON response (${res.status}): ${rawText.slice(0, 120)}`
        );
      }

      if (!res.ok) {
        throw new Error(json?.error || `Request failed (${res.status})`);
      }

      const audioUrl = json.audioBase64
        ? base64ToObjectUrl(json.audioBase64, json.audioMimeType)
        : null;

      const entry = {
        script: json.script,
        audioUrl,
        ttsFallback: Boolean(json.ttsFallback),
      };

      if (audioUrl) {
        clientCache.set(cacheKey, entry);
      }

      setData(entry);
      setLoading(false);
      playResult(entry);
    } catch (err) {
      if (err?.name === "AbortError") return;
      setLoading(false);
      setError(err?.message || "Something went wrong.");
    }
  }

  return (
    <div className="voice-box">
      <div className="voice-bar">
        <button
          type="button"
          className={`voice-btn${playing ? " voice-btn--playing" : ""}`}
          onClick={handleTrigger}
          disabled={loading}
        >
          {loading
            ? "Preparing voice…"
            : playing
              ? "■ Stop voice"
              : data
                ? "▶ Replay explanation"
                : "▶ Explain simply (Voice)"}
        </button>

        <div className="voice-controls">
          <div className="voice-lang" role="group" aria-label="Explanation language">
            <button
              type="button"
              className={`voice-lang__opt${lang === "en" ? " voice-lang__opt--on" : ""}`}
              onClick={() => onLangChange("en")}
              disabled={loading}
            >
              English
            </button>
            <button
              type="button"
              className={`voice-lang__opt${lang === "hinglish" ? " voice-lang__opt--on" : ""}`}
              onClick={() => onLangChange("hinglish")}
              disabled={loading}
            >
              Hinglish
            </button>
          </div>

          {data && (
            <button
              type="button"
              className="voice-speed"
              onClick={() => setSpeedIdx((idx) => (idx + 1) % SPEEDS.length)}
              title="Change playback speed"
            >
              {speed}×
            </button>
          )}
        </div>
      </div>

      {error && <p className="voice-error">{error}</p>}

      {data && (
        <div className="voice-script">
          <span className="voice-script__label">
            Simple memory explanation
            {data.ttsFallback ? " · browser voice fallback" : " · Gemini voice"}
          </span>
          <p>{data.script}</p>
        </div>
      )}
    </div>
  );
}
