import { useState, useEffect, useMemo } from "react";
import { sheets, groupByMonth, buildMix, buildStarredMix } from "./data";
import MockExam from "./MockExam";
import VoiceExplain from "./VoiceExplain";
import { mockSets, ibpsClerkMocks } from "./data/mocks";
import { getLocalVoiceNote, IBPS_EASY_VOICE } from "./data/mocks/ibpsEasyVoice";
import { gradeMock } from "./mock-scoring";

function buildIbpsEasySheet() {
  const questions = [];
  for (const paper of ibpsClerkMocks) {
    paper.questions.forEach((q, idx) => {
      const voiceNote = getLocalVoiceNote(paper.id, idx);
      if (voiceNote) {
        questions.push({
          ...q,
          from: paper.subtitle,
          voiceNote,
        });
      }
    });
  }
  return {
    id: "ibps-clerk-easy-voice",
    eyebrow: "IBPS Clerk Mains 2026 · Easy Recall",
    title: "Easy Recall Voice Drill",
    subtitle: "Simple Text-Based Qs (All 5 Papers)",
    isIbpsClerkMock: false,
    questions,
  };
}

const LETTERS = ["A", "B", "C", "D", "E"];
const STORE_KEY = "ca-drill-results";
const VOICE_LANG_KEY = "ca-drill-voice-lang";

function loadVoiceLang() {
  try {
    return localStorage.getItem(VOICE_LANG_KEY) === "hinglish" ? "hinglish" : "en";
  } catch {
    return "en";
  }
}

function loadResults() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveResult(key, payload) {
  const all = loadResults();
  all[key] = payload;
  localStorage.setItem(STORE_KEY, JSON.stringify(all));
}

function fmtTime(s) {
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function sheetEyebrow(sheet) {
  if (sheet.eyebrow) return sheet.eyebrow;
  if (sheet.isMock) return "Bank mains · General / Financial Awareness";
  if (sheet.isMonthlyStatic) return `Monthly static · ${sheet.month}`;
  if (sheet.id === "mix") return "Cross-month";
  if (sheet.id === "starred") return "Every month";
  const id = sheet.baseId ?? sheet.id;
  return `Sheet ${String(id).padStart(2, "0")} · ${sheet.month}`;
}

function onlyStarred(sheet) {
  if (sheet.starredOnly) return sheet;
  const questions = sheet.questions.filter((q) => q.mustKnow);
  return {
    ...sheet,
    id: `starred-${sheet.id}`,
    baseId: sheet.baseId ?? sheet.id,
    subtitle: `${sheet.subtitle} · ★ only`,
    starredOnly: true,
    questions,
  };
}

export default function App() {
  const [view, setView] = useState({ name: "home" });
  const [results, setResults] = useState(loadResults);
  const [voiceLang, setVoiceLang] = useState(loadVoiceLang);

  function handleVoiceLangChange(next) {
    setVoiceLang(next);
    try {
      localStorage.setItem(VOICE_LANG_KEY, next);
    } catch {
      // ignore storage errors
    }
  }

  return (
    <div className="shell">
      <header className="masthead">
        <h1 className="masthead__title">Current Affairs Drill</h1>
        <div className="masthead__meta">
          SBI Clerk · IBPS Clerk · RRB PO Mains
        </div>
      </header>

      {view.name === "home" && (
        <Home
          results={results}
          onPick={(sheet) => {
            if (sheet.isIbpsClerkMock || sheet.id === "ibps-clerk-easy-voice") {
              setView({ name: "drill", sheet, sourceSheet: sheet, mode: "practice" });
            } else {
              setView({ name: sheet.isMock ? "mock" : "mode", sheet });
            }
          }}
          onReview={(sheet) => setView({ name: "review", sheet })}
        />
      )}

      {view.name === "mock" && (
        <MockExam key={view.sheet.id} sheet={view.sheet}
          onBack={() => setView({name: "home"})}
          onFinish={(payload) => {
            saveResult(view.sheet.id, payload);
            setResults(loadResults());
            setView({name: "review", sheet: view.sheet});
          }}
        />
      )}

      {view.name === "mode" && (
        <ModePicker
          sheet={view.sheet}
          onStart={(mode, starredOnly) => {
            const activeSheet = starredOnly
              ? onlyStarred(view.sheet)
              : view.sheet;
            setView({
              name: "drill",
              sheet: activeSheet,
              sourceSheet: view.sheet,
              mode,
            });
          }}
          onBack={() => setView({ name: "home" })}
        />
      )}

      {view.name === "drill" && (
        <Drill
          sheet={view.sheet}
          mode={view.mode}
          voiceLang={voiceLang}
          onVoiceLangChange={handleVoiceLangChange}
          onFinish={(payload) => {
            saveResult(view.sheet.id, payload);
            setResults(loadResults());
            setView({
              name: "review",
              sheet: view.sheet,
              sourceSheet: view.sourceSheet,
            });
          }}
          onQuit={() => setView({ name: "home" })}
        />
      )}

      {view.name === "review" && (
        <Review
          sheet={view.sheet}
          result={results[view.sheet.id]}
          voiceLang={voiceLang}
          onVoiceLangChange={handleVoiceLangChange}
          onBack={() => setView({ name: "home" })}
          onRetake={() => {
            const target = view.sourceSheet ?? view.sheet;
            if (target.isIbpsClerkMock || target.id === "ibps-clerk-easy-voice") {
              setView({ name: "drill", sheet: target, sourceSheet: target, mode: "practice" });
            } else {
              setView({
                name: view.sheet.isMock ? "mock" : "mode",
                sheet: target,
              });
            }
          }}
        />
      )}
    </div>
  );
}

/* ---------------- home ---------------- */

function Home({ results, onPick, onReview }) {
  const sprintSheets = sheets.filter((s) => s.isSprint);
  const regularSheets = sheets.filter((s) => !s.isSprint);
  const months = groupByMonth(regularSheets);
  const totalQ = regularSheets.reduce((n, s) => n + s.questions.length, 0);
  const starredQ = regularSheets.reduce(
    (n, s) => n + s.questions.filter((q) => q.mustKnow).length,
    0
  );
  const sprintTotalQ = sprintSheets.reduce((n, s) => n + s.questions.length, 0);
  const sprintStarQ = sprintSheets.reduce(
    (n, s) => n + s.questions.filter((q) => q.mustKnow).length,
    0
  );
  const sprintDone = sprintSheets.filter((s) => results[s.id]).length;
  const sprintScored = sprintSheets.filter((s) => results[s.id]);
  const sprintAvg = sprintScored.length
    ? Math.round(
        (sprintScored.reduce(
          (n, s) => n + results[s.id].score / results[s.id].total,
          0
        ) /
          sprintScored.length) *
          100
      )
    : null;
  const mixResult = results["mix"];

  return (
    <>
      {ibpsClerkMocks.length > 0 && (
        <section
          className="mock-section"
          aria-label="IBPS Clerk Mains 2026 exam-level practice papers"
        >
          <div className="month__band">
            <h2 className="month__name">IBPS Clerk Mains 2026 · 5 Practice Papers</h2>
            <span className="month__stat">
              {ibpsClerkMocks.filter((m) => results[m.id]).length}/{ibpsClerkMocks.length} done · 40 Qs · 50 marks · Instant answers
            </span>
          </div>
          <p className="sheet-card__desc" style={{ marginBottom: 16 }}>
            Exam-level 5-option practice sheets (<b>30 × 1-mark</b> + <b>10 × 2-mark</b> = <b>50 marks</b>)
            with <b>instant answer &amp; explanation after every pick</b>. Strictly <b>Aug–Dec 14, 2026</b>{" "}
            weighted to the real IBPS peak curve (<b>Nov &amp; Oct heaviest</b>) + static banking &amp; Clerk repeats.
          </p>
          <div className="mix-card" style={{ marginBottom: 18 }}>
            <div>
              <div className="sheet-card__no">Local Voice · Zero API · Instant</div>
              <h3 className="sheet-card__name">Easy Recall Voice Drill (All 5 Papers)</h3>
              <p className="sheet-card__desc">
                Only the <b>{Object.keys(IBPS_EASY_VOICE).length} simple, text-based rememberable questions</b> from
                the 5 IBPS papers — skips percentages, rupee figures, dates, ranks &amp; complex statements.
                Every question has an instant <b>English / Hinglish local voice</b> memory explanation.
              </p>
            </div>
            <div className="mix-card__actions">
              <button
                className="btn"
                onClick={() => onPick(buildIbpsEasySheet())}
              >
                ▶ Start Easy Voice Drill ({Object.keys(IBPS_EASY_VOICE).length})
              </button>
            </div>
          </div>
          <div className="sheet-grid">
            {ibpsClerkMocks.map((mock) => {
              const r = results[mock.id];
              const maxM = mock.maxMarks ?? mock.questions.length;
              return (
                <div className="sheet-card ibps-mock-card" key={mock.id}>
                  <div className="sheet-card__no">
                    IBPS Clerk Mains · 40 Qs / {maxM} Marks
                  </div>
                  <h3 className="sheet-card__name">{mock.subtitle}</h3>
                  <p className="sheet-card__desc">
                    {mock.questions.length} questions · 30×1M + 10×2M · Five options (A–E)
                    <br />
                    Practice mode — answer &amp; explanation shown immediately
                  </p>
                  <div className="btn-row">
                    <button className="btn" onClick={() => onPick(mock)}>
                      {r ? "Practice again" : "Start practice"}
                    </button>
                    {r && (
                      <button
                        className="btn btn--ghost"
                        onClick={() => onReview(mock)}
                      >
                        Review
                      </button>
                    )}
                  </div>
                  <div className="sheet-card__stat">
                    {r ? (
                      <>
                        Last score: <b>{r.netScore ?? r.score}</b>/{r.maxMarks ?? maxM} ·{" "}
                        {r.correct ?? r.score}/{mock.questions.length} right
                      </>
                    ) : (
                      "Not attempted yet"
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {sprintSheets.length > 0 && (
        <section
          className="sprint-section"
          aria-label="IBPS Clerk Mains 7-day high-probability sprint"
        >
          <div className="month__band">
            <h2 className="month__name">IBPS Clerk Mains · 7-Day Sprint</h2>
            <span className="month__stat">
              {sprintDone}/{sprintSheets.length} days done · {sprintTotalQ} Qs
              {sprintAvg !== null && ` · ${sprintAvg}% average`}
            </span>
          </div>
          <p className="sheet-card__desc" style={{ marginBottom: 16 }}>
            Filtered from Aug–Dec 2026 ({sprintTotalQ} unique Qs, 50/day) weighted to
            IBPS Clerk Mains 2025 &amp; 2026 SBI/IBPS mains trends — targeting 20+ safe
            marks. Use <b>Only ★ must-know ({sprintStarQ} Qs)</b> on the final evening
            for rapid revision.
          </p>
          <div className="sheet-grid">
            {sprintSheets.map((s) => {
              const r = results[s.id];
              const starCount = s.questions.filter((q) => q.mustKnow).length;
              return (
                <div className="sheet-card sprint-card" key={s.id}>
                  <div className="sheet-card__no">{s.badge}</div>
                  <h3 className="sheet-card__name">{s.subtitle}</h3>
                  <p className="sheet-card__desc">
                    {s.questions.length} questions ·{" "}
                    {s.questions.filter((q) => q.type === "statements").length}{" "}
                    two-statement ·{" "}
                    <span className="star-count">★ {starCount} red-alert</span>
                  </p>
                  {s.cardNote && <p className="sheet-card__desc">{s.cardNote}</p>}
                  <div className="btn-row">
                    <button className="btn" onClick={() => onPick(s)}>
                      {r ? "Take again" : "Start"}
                    </button>
                    {r && (
                      <button
                        className="btn btn--ghost"
                        onClick={() => onReview(s)}
                      >
                        Review
                      </button>
                    )}
                  </div>
                  <div className="sheet-card__stat">
                    {r ? (
                      <>
                        Last attempt: <b>{r.score}</b>/{r.total} ·{" "}
                        {fmtTime(r.time)}
                      </>
                    ) : (
                      "Not attempted yet"
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="mock-section" aria-label="Bank mains mock tests">
        <div className="month__band"><h2 className="month__name">Bank mains mock tests</h2><span className="month__stat">{mockSets.length} sets · 50 questions each</span></div>
        <p className="sheet-card__desc">May–September 2026 · Repeated topics, different angles. Practise the finding, publisher, institution and linked facts.</p>
        <div className="sheet-grid">
          {mockSets.map(mock => <div className="sheet-card mock-feature" key={mock.id}>
            <div className="sheet-card__no">General / Financial Awareness</div>
            <h3 className="sheet-card__name">{mock.subtitle}</h3>
            <p className="sheet-card__desc">{mock.questions.length} questions · {mock.timeLimitSeconds / 60} minutes · +1 / −0.25<br />Five options · Answers after submission</p>
            <div className="btn-row">
              <button className="btn" onClick={() => onPick(mock)}>{results[mock.id] ? 'Retake' : 'Start'} {mock.subtitle}</button>
              {results[mock.id] && <button className="btn btn--ghost" onClick={() => onReview(mock)}>Review {mock.subtitle}</button>}
            </div>
            <div className="sheet-card__stat">{results[mock.id] ? <>Last score: <b>{results[mock.id].netScore}</b>/{mock.questions.length}</> : 'Not attempted yet'}</div>
          </div>)}
        </div>
      </section>
      <p className="lede">
        {totalQ} questions across {regularSheets.length} sheets. The same high-value
        facts return in <em>different wording</em> — forward, reversed, and as
        two-statement questions — so you learn the fact, not the sentence.
      </p>

      <div className="mix-card">
        <div>
          <div className="sheet-card__no">Cross-month</div>
          <h2 className="sheet-card__name">Mixed drill</h2>
          <p className="sheet-card__desc">
            50 questions pulled at random from every month, reshuffled each
            time. No month labels — closest thing to the real paper.
            {mixResult && (
              <>
                {" "}
                Last run: <b>{mixResult.score}</b>/{mixResult.total}.
              </>
            )}
          </p>
        </div>
        <div className="mix-card__actions">
          <button
            className="btn"
            onClick={() => onPick(buildMix(regularSheets, 50))}
          >
            Start mixed drill
          </button>
          <button
            className="btn btn--star"
            onClick={() => onPick(buildStarredMix(regularSheets))}
          >
            ★ Must-know drill ({starredQ})
          </button>
        </div>
      </div>

      {months.map(([month, list]) => {
        const done = list.filter((s) => results[s.id]).length;
        const scored = list.filter((s) => results[s.id]);
        const avg = scored.length
          ? Math.round(
              (scored.reduce(
                (n, s) => n + results[s.id].score / results[s.id].total,
                0
              ) /
                scored.length) *
                100
            )
          : null;

        return (
          <section className="month" key={month}>
            <div className="month__band">
              <h2 className="month__name">{month}</h2>
              <span className="month__stat">
                {done}/{list.length} sheets done
                {avg !== null && ` · ${avg}% average`}
              </span>
            </div>

            <div className="sheet-grid">
              {list.map((s) => {
                const r = results[s.id];
                const starCount = s.questions.filter(
                  (q) => q.mustKnow
                ).length;
                return (
                  <div className="sheet-card" key={s.id}>
                    <div className="sheet-card__no">
                      {s.badge ??
                        (s.isMonthlyStatic
                          ? "Monthly static"
                          : `Sheet ${String(s.baseId ?? s.id).padStart(2, "0")}`)}
                    </div>
                    <h3 className="sheet-card__name">{s.subtitle}</h3>
                    <p className="sheet-card__desc">
                      {s.questions.length} questions ·{" "}
                      {
                        s.questions.filter((q) => q.type === "statements")
                          .length
                      }{" "}
                      two-statement · <span className="star-count">★ {starCount} must-know</span>
                    </p>
                    {(s.cardNote || s.isMonthlyStatic) && (
                      <p className="sheet-card__desc">
                        {s.cardNote ??
                          "Each question links to this month's news. See the connection after answering."}
                      </p>
                    )}
                    <div className="btn-row">
                      <button className="btn" onClick={() => onPick(s)}>
                        {r ? "Take again" : "Start"}
                      </button>
                      {r && (
                        <button
                          className="btn btn--ghost"
                          onClick={() => onReview(s)}
                        >
                          Review
                        </button>
                      )}
                    </div>
                    <div className="sheet-card__stat">
                      {r ? (
                        <>
                          Last attempt: <b>{r.score}</b>/{r.total} ·{" "}
                          {fmtTime(r.time)}
                        </>
                      ) : (
                        "Not attempted yet"
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ---------------- mode picker ---------------- */

function ModePicker({ sheet, onStart, onBack }) {
  const starCount = sheet.questions.filter((q) => q.mustKnow).length;
  const [starredOnly, setStarredOnly] = useState(Boolean(sheet.starredOnly));
  const runCount = starredOnly ? starCount : sheet.questions.length;

  return (
    <div className="modal">
      <div className="sheet-card__no">{sheetEyebrow(sheet)}</div>
      <h2 className="sheet-card__name" style={{ marginBottom: 18 }}>
        {sheet.subtitle}
      </h2>

      <label
        className={`star-filter${starredOnly ? " star-filter--on" : ""}`}
      >
        <input
          type="checkbox"
          checked={starredOnly}
          disabled={sheet.starredOnly || starCount === 0}
          onChange={(e) => setStarredOnly(e.target.checked)}
        />
        <span>
          <b>Only ★ must-know questions</b>
          <small>
            {starCount
              ? `${runCount} questions in this run`
              : "No starred questions in this set"}
          </small>
        </span>
        <strong>{starCount}</strong>
      </label>

      <button
        className="mode-opt"
        onClick={() => onStart("practice", starredOnly)}
      >
        <b>Practice</b>
        <span>
          Answer is revealed immediately with the linked facts. Use this on a
          first pass.
        </span>
      </button>

      <button
        className="mode-opt"
        onClick={() => onStart("test", starredOnly)}
      >
        <b>Test</b>
        <span>
          No feedback until you submit. Closer to the real thing — time
          yourself.
        </span>
      </button>

      <button className="btn btn--ghost btn--small" onClick={onBack}>
        Back
      </button>
    </div>
  );
}

/* ---------------- drill ---------------- */

function Drill({ sheet, mode, voiceLang, onVoiceLangChange, onFinish, onQuit }) {
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState({});
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (["1", "2", "3", "4", "5"].includes(e.key)) {
        const choice = Number(e.key) - 1;
        if (choice < sheet.questions[i].options.length) {
          setPicks((p) => (p[i] !== undefined ? p : { ...p, [i]: choice }));
        }
      } else if (e.key === "ArrowRight") {
        setI((v) => Math.min(v + 1, sheet.questions.length - 1));
      } else if (e.key === "ArrowLeft") {
        setI((v) => Math.max(v - 1, 0));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, sheet.questions]);

  const q = sheet.questions[i];
  const picked = picks[i];
  const answered = picked !== undefined;
  const showAnswer = mode === "practice" && answered;
  const isLast = i === sheet.questions.length - 1;

  function pick(idx) {
    if (picks[i] !== undefined) return;
    setPicks((p) => ({ ...p, [i]: idx }));
  }

  function submit() {
    if (sheet.isIbpsClerkMock) {
      const graded = gradeMock(sheet, picks, seconds, "submitted");
      onFinish({ ...graded, mode });
      return;
    }
    const score = sheet.questions.reduce(
      (n, qq, idx) => n + (picks[idx] === qq.answer ? 1 : 0),
      0
    );
    onFinish({
      score,
      total: sheet.questions.length,
      time: seconds,
      picks,
      mode,
      at: Date.now(),
    });
  }

  return (
    <div className="drill">
      <div className="qcard">
        <div className="qcard__head">
          <span>
            Q{String(i + 1).padStart(2, "0")} / {sheet.questions.length}
          </span>
          <div className="qcard__tags">
            {q.marks && q.marks > 1 && (
              <span className="mark-badge--two">2 Marks · +2 / −0.50</span>
            )}
            {sheet.isIbpsClerkMock && (q.marks ?? 1) === 1 && (
              <span className="tag">1 Mark · +1 / −0.25</span>
            )}
            {q.mustKnow && <span className="must-know">★ Must know</span>}
            <span className="tag">
              {q.type === "statements" ? "Statements" : "Single correct"}
            </span>
          </div>
        </div>

        <div className="qcard__body">
          <p className="qtext">{q.q}</p>

          <div className="opts">
            {q.options.map((opt, idx) => {
              let cls = "opt";
              if (showAnswer) {
                if (idx === q.answer) cls += " opt--right";
                else if (idx === picked) cls += " opt--wrong";
              } else if (idx === picked) {
                cls += " opt--picked";
              }
              return (
                <button
                  key={idx}
                  className={cls}
                  onClick={() => pick(idx)}
                  disabled={answered}
                >
                  <span className="bubble">{LETTERS[idx]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {showAnswer && (
            <div className="note">
              <span className="note__label">
                Remember with it{q.from ? ` · ${q.from}` : ""}
              </span>
              {q.note}
              <NewsContext question={q} />
            </div>
          )}

          {mode === "practice" && (q.voiceNote || getLocalVoiceNote(sheet.id, i)) && (
            <VoiceExplain
              key={`${sheet.id}-${i}-${voiceLang}`}
              localNote={q.voiceNote || getLocalVoiceNote(sheet.id, i)}
              lang={voiceLang}
              onLangChange={onVoiceLangChange}
            />
          )}
        </div>

        <div className="qcard__foot">
          <div>
            {showAnswer && (
              <span
                className={
                  picked === q.answer
                    ? "verdict verdict--right"
                    : "verdict verdict--wrong"
                }
              >
                {picked === q.answer ? "Correct" : "Wrong"}
              </span>
            )}
            {mode === "test" && answered && (
              <span className="verdict">Marked</span>
            )}
          </div>
          <div className="btn-row">
            <button
              className="btn btn--ghost btn--small"
              onClick={() => setI((v) => Math.max(v - 1, 0))}
              disabled={i === 0}
            >
              Previous
            </button>
            {isLast ? (
              <button className="btn btn--small" onClick={submit}>
                Submit sheet
              </button>
            ) : (
              <button
                className="btn btn--small"
                onClick={() => setI((v) => v + 1)}
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>

      <aside className="rail">
        <div className="rail__label">Answer sheet</div>
        <div className="rail__grid">
          {sheet.questions.map((qq, idx) => {
            let cls = "pip";
            const p = picks[idx];
            if (p !== undefined) {
              if (mode === "practice") {
                cls += p === qq.answer ? " pip--right" : " pip--wrong";
              } else {
                cls += " pip--done";
              }
            }
            if (idx === i) cls += " pip--here";
            if (qq.mustKnow) cls += " pip--star";
            if ((qq.marks ?? 1) > 1) cls += " pip--two";
            return (
              <button
                key={idx}
                className={cls}
                onClick={() => setI(idx)}
                aria-label={`Go to question ${idx + 1}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
        <div className="rail__foot">
          <span>Time {fmtTime(seconds)}</span>
          <span>
            Done {Object.keys(picks).length}/{sheet.questions.length}
          </span>
          <button
            className="btn btn--ghost btn--small"
            style={{ marginTop: 6 }}
            onClick={submit}
          >
            Submit now
          </button>
          <button
            className="btn btn--ghost btn--small"
            onClick={onQuit}
            style={{ borderColor: "transparent" }}
          >
            Leave sheet
          </button>
        </div>
      </aside>
    </div>
  );
}

/* ---------------- review ---------------- */

function NewsContext({ question }) {
  const news = question.news;
  if (!news) return null;
  if (typeof news === "string") {
    return (
      <div className="news-context">
        <span className="note__label">Exam link</span>
        <p>{news}</p>
      </div>
    );
  }
  return (
    <div className="news-context">
      <span className="note__label">Why this question · {news.month}</span>
      <p>{news.headline}</p>
      <p>{news.reason}</p>
      {news.sheetId && (
        <small>
          Linked question: Sheet {String(news.sheetId).padStart(2, "0")},
          Q{String(news.questionNumber).padStart(2, "0")}
        </small>
      )}
      {(news.url || question.sources?.length > 0) && (
        <div className="news-context__sources">
          {news.url && <a href={news.url} target="_blank" rel="noreferrer">News source</a>}
          {question.sources?.map((source) => (
            <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label}</a>
          ))}
        </div>
      )}
    </div>
  );
}

function Review({ sheet, result, voiceLang, onVoiceLangChange, onBack, onRetake }) {
  const [filter, setFilter] = useState("wrong");

  const rows = useMemo(() => {
    if (!result) return [];
    return sheet.questions
      .map((q, idx) => ({ q, idx, picked: result.picks?.[idx] }))
      .filter((r) => {
        if (filter === "all") return true;
        if (filter === "wrong") return r.picked !== r.q.answer;
        return r.picked === r.q.answer;
      });
  }, [sheet, result, filter]);

  if (!result) {
    return (
      <div className="modal">
        <p>No attempt saved for this sheet yet.</p>
        <button className="btn" onClick={onBack}>
          Back
        </button>
      </div>
    );
  }

  const displayScore = result.netScore ?? result.score;
  const maxTotal = sheet.isMock ? (result.maxMarks ?? result.total) : result.total;
  const pct = Math.round((displayScore / maxTotal) * 100);
  const penaltyDisplay =
    result.penaltyMarks !== undefined
      ? result.penaltyMarks
      : result.wrong * sheet.negativeMark;

  return (
    <>
      <div className="score">
        <div className="sheet-card__no">
          {sheetEyebrow(sheet)} · {sheet.subtitle}
        </div>
        <div className="score__figure">
          {displayScore}
          <span>/{maxTotal}</span>
        </div>
        <div className="score__line">
          {pct}% · {fmtTime(result.time)} · {result.mode} mode
        </div>
        {sheet.isMock && (
          <p className="mock-result-detail">
            {result.correct} correct · {result.wrong} wrong · {result.unattempted} unattempted
            <br />
            Penalty: {Number(penaltyDisplay).toFixed(2)} marks
            {result.reason === "time-expired"
              ? " · Time expired — automatically submitted"
              : ""}
          </p>
        )}
        <div className="btn-row" style={{ marginTop: 20 }}>
          <button className="btn" onClick={onRetake}>
            Take again
          </button>
          <button className="btn btn--ghost" onClick={onBack}>
            All sheets
          </button>
        </div>
      </div>

      <div className="filter-row">
        {[
          ["wrong", sheet.isMock ? "Wrong / blank" : "Got wrong"],
          ["right", "Got right"],
          ["all", "Everything"],
        ].map(([k, label]) => (
          <button
            key={k}
            className={filter === k ? "chip chip--on" : "chip"}
            onClick={() => setFilter(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {rows.length === 0 && (
        <p className="lede" style={{ fontSize: 17 }}>
          Nothing here. Clean sheet on this filter.
        </p>
      )}

      {rows.map(({ q, idx, picked }) => {
        const right = picked === q.answer;
        return (
          <div
            key={idx}
            className={`review-item review-item--${right ? "right" : "wrong"}`}
          >
            <div className="sheet-card__no">
              Q{String(idx + 1).padStart(2, "0")}
              {q.marks && q.marks > 1 ? ` · ${q.marks} Marks` : ""}
              {q.from ? ` · ${q.from}` : ""}
              {q.mustKnow ? " · ★ Must know" : ""}
            </div>
            <p className="review-item__q">{q.q}</p>
            <p className="review-item__ans">
              Correct:{" "}
              <b>
                {LETTERS[q.answer]}. {q.options[q.answer]}
              </b>
              {picked !== undefined && !right && (
                <>
                  {" "}
                  · You marked {LETTERS[picked]}. {q.options[picked]}
                </>
              )}
              {picked === undefined && <> · You left this blank</>}
            </p>
            <div className="note">
              <span className="note__label">Remember with it</span>
              {q.note}
              <NewsContext question={q} />
            </div>
            {(q.voiceNote || getLocalVoiceNote(sheet.id, idx)) && (
              <VoiceExplain
                key={`${sheet.id}-review-${idx}-${voiceLang}`}
                localNote={q.voiceNote || getLocalVoiceNote(sheet.id, idx)}
                lang={voiceLang}
                onLangChange={onVoiceLangChange}
              />
            )}
          </div>
        );
      })}
    </>
  );
}
