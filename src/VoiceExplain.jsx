import { useState, useEffect } from "react";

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

function pickBestVoice(lang) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const preferred =
    lang === "hinglish"
      ? [
          (v) => /en[-_]IN/i.test(v.lang) && /natural|google|neerja|prabhat|rishi/i.test(v.name),
          (v) => /en[-_]IN/i.test(v.lang),
          (v) => /hi[-_]IN/i.test(v.lang),
          (v) => /^en/i.test(v.lang),
        ]
      : [
          (v) => /en[-_]IN/i.test(v.lang) && /natural|google|neerja|prabhat|rishi/i.test(v.name),
          (v) => /en[-_](GB|US)/i.test(v.lang) && /natural|google/i.test(v.name),
          (v) => /en[-_]IN/i.test(v.lang),
          (v) => /^en/i.test(v.lang),
        ];

  for (const matcher of preferred) {
    const found = voices.find(matcher);
    if (found) return found;
  }
  return voices[0];
}

const SPEEDS = [1, 1.25, 1.5];

export default function VoiceExplain({ localNote, lang, onLangChange }) {
  const [playing, setPlaying] = useState(false);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState("");
  const [speedIdx, setSpeedIdx] = useState(0);

  const speed = SPEEDS[speedIdx];
  const script = localNote ? (localNote[lang] || localNote.en || "") : "";

  useEffect(() => {
    return () => {
      stopAnyPlayback();
    };
  }, []);

  if (!script) return null;

  function speakText(rateOverride) {
    stopAnyPlayback();
    setError("");
    setOpened(true);

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Your browser does not support local speech synthesis.");
      return;
    }

    const utter = new SpeechSynthesisUtterance(script);
    const voice = pickBestVoice(lang);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = "en-IN";
    }
    utter.rate = rateOverride ?? speed;

    const stop = () => {
      window.speechSynthesis.cancel();
      setPlaying(false);
    };
    activeStopper = stop;

    utter.onend = () => {
      if (activeStopper === stop) activeStopper = null;
      setPlaying(false);
    };
    utter.onerror = (e) => {
      if (activeStopper === stop) activeStopper = null;
      setPlaying(false);
      if (e?.error && e.error !== "canceled" && e.error !== "interrupted") {
        setError("Could not play local voice on this device.");
      }
    };

    setPlaying(true);
    window.speechSynthesis.speak(utter);
  }

  function handleTrigger() {
    if (playing) {
      stopAnyPlayback();
      return;
    }
    speakText();
  }

  function handleSpeedCycle() {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    if (playing) {
      speakText(SPEEDS[nextIdx]);
    }
  }

  return (
    <div className="voice-box">
      <div className="voice-bar">
        <button
          type="button"
          className={`voice-btn${playing ? " voice-btn--playing" : ""}`}
          onClick={handleTrigger}
        >
          {playing
            ? "■ Stop voice"
            : opened
              ? "▶ Replay (Local Voice)"
              : "▶ Explain simply (Local Voice)"}
        </button>

        <div className="voice-controls">
          <div className="voice-lang" role="group" aria-label="Explanation language">
            <button
              type="button"
              className={`voice-lang__opt${lang === "en" ? " voice-lang__opt--on" : ""}`}
              onClick={() => onLangChange("en")}
            >
              English
            </button>
            <button
              type="button"
              className={`voice-lang__opt${lang === "hinglish" ? " voice-lang__opt--on" : ""}`}
              onClick={() => onLangChange("hinglish")}
            >
              Hinglish
            </button>
          </div>

          <button
            type="button"
            className="voice-speed"
            onClick={handleSpeedCycle}
            title="Change playback speed"
          >
            {speed}×
          </button>
        </div>
      </div>

      {error && <p className="voice-error">{error}</p>}

      {opened && (
        <div className="voice-script">
          <span className="voice-script__label">
            Easy memory explanation · local voice
          </span>
          <p>{script}</p>
        </div>
      )}
    </div>
  );
}
