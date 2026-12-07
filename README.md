# CA Drill — Current Affairs question bank

Fact-recall drilling and General/Financial Awareness mocks for bank mains exams.

## Bank mains mocks

The home page includes **Sets 1-4**, fixed 50-question mocks based on the five PDFs
in `pdfs/` (May–September 2026). It uses five choices, 35 minutes, +1/−0.25 marking,
change/clear responses, review flags and automatic submission when time expires.
Answers, explanations and source page references appear after submission.
Mock results use separate versioned IDs and mocks stay outside random monthly drills.

This uses the SBI Clerk GA section length. It provides shared topic preparation
for IBPS Clerk and RRB PO; their section layouts differ. These are original
practice questions grounded in the uploaded PDFs, not official exam questions.

The complete extracted text, PDF hashes and news index are preserved in
`docs/pdf-extractions/`. Each mock has a ledger at `docs/mock-set-N-source.md`.
Keep these records for source checks and planned revision in future sets.
Authored questions live in `scripts/build-mock-set1.mjs`; regenerate with
`node scripts/build-mock-set1.mjs`. Validate with `node --test scripts/test-mock.mjs`.

Sets 2-4 contain **150 questions** from 75 source families. Each family returns
in a different set with another recall target: report publisher versus finding,
scheme benefit versus institution, exercise partner versus venue, and related
static facts. Repetition and rewording are intentional, as requested. Each new set
also contains statement or matching formats. Explanations connect the tested fact
to its surrounding details. `docs/mock-revision-links.md` records these links.

Each of Sets 2-4 also has eight questions that open with a familiar fact and ask
for a different supporting detail after the comma. The actual target is kept
unambiguous; review notes explain the reading trap after submission. The same
approach should be included in future sets alongside other question formats.

Edit `scripts/mock-families.mjs` to author Sets 2-4, then regenerate them with
`node scripts/build-mocks-2-4.mjs`. Saved scores remain separate for all four sets.

## Run it

```bash
npm install
npm run dev
```

## Adding a month

**Drop `sheetN.js` into `src/data/`. That's it.** Sheets are auto-discovered and
grouped by their `month` field — no index file to edit, no imports to add. If
the dev server is running it hot-reloads; your saved scores are untouched.

**Building a month from weekly PDFs:** create the four sheets once, then append
each new week's questions at the end of every sheet's `questions` array. Keep
question numbers stable while the weekly set is in use.

**Replacing weeklies with a monthly PDF:** archive the weekly sheets under
`docs/`, rebuild the month from the monthly source, and assign new versioned
`id` values so weekly scores cannot appear on replacement questions. Use
numeric `baseId` and `order` fields to preserve sheet labels and ordering.
Curate `mustKnow` inline instead of reusing weekly question-number references.

September, October and November 2026 use the monthly Smart Points sources: **175 questions across
four sheets** each (44, 44, 44 and 43), matching the size of the other monthly sets.
Answer notes cite PDF pages and news-item numbers. See [September source and coverage](docs/september-2026-source.md),
[October source and coverage](docs/october-2026-source.md) and [November source and coverage](docs/november-2026-source.md).

Sheet file shape:

```js
export default {
  id: 5,                    // must be unique; controls ordering
  month: "May 2026",        // groups the sheet on the home screen
  title: "Sheet 5",
  subtitle: "Banking, schemes, appointments",
  questions: [
    {
      type: "mcq",          // or "statements"
      q: "Question text",   // \n works for multi-line statement questions
      options: ["A", "B", "C", "D"],
      answer: 2,            // zero-indexed
      note: "Linked facts to fix in memory.",
      mustKnow: true,       // optional: shows ★ and enters starred-only drills
    },
  ],
};
```

For two-statement questions keep options as
`["Only I", "Only II", "Both I and II", "Neither I nor II"]` — the `S` constant
at the top of each sheet file does this.

## How it works

### The repetition

High-value facts appear in more than one sheet, never in the same wording. The
PFBR at Kalpakkam, for example:

- two statements, one of which wrongly says *third* stage
- which fuel does it use
- reversed: Thorium-232 produces which fissile material
- two statements on BHAVINI and how breeder reactors work

If you memorised the sentence rather than the fact, one of those catches you.

### Question formats

- **Single correct** — including reversed framings (given the work, name the
  person; given the person, name the work) and "which is NOT" questions.
- **Two statements** — Only I / Only II / Both / Neither. These punish
  half-knowledge, which is where you lose marks on topics you actually know.

Pure number trivia is left out. Figures appear only where the number *is* the
fact worth knowing.

### Two modes

- **Practice** — answer revealed immediately, with a "Remember with it" note
  carrying the surrounding facts: HQs, heads, full forms, related schemes.
- **Test** — no feedback until submit.

Before either mode, switch on **Only ★ must-know questions** to run just the
curated high-priority subset. Stars are shown in the question header, answer
sheet and review screen. The home page also has a cross-month must-know drill.

### Mixed drill

Pulls 50 questions at random across every month loaded, reshuffled each run,
with no month labels. Take this once several months are in — the exam doesn't
tell you which month a fact came from either.

The starred mixed drill includes every starred question, without the normal
mixed drill's 50-question limit.

### Monthly static

Each May–August section contains a Monthly static sheet. Every item must have
a `news` object with a month, concrete headline, relevance explanation, and
either an exact source-sheet/question reference or a dated official news URL.
Relevant heads, capitals, full forms, organisational facts and related systems
can produce several questions from one story. A broad topic match alone is
insufficient. No invented acronym expansions or money/percentage recall.

News links and context appear after an answer in Practice and after submission
in Test. Monthly static sets use versioned IDs so attempts on the previous
question lists are not displayed as scores on the replacements. Old static
sets are recoverable under `docs/static-archive/` and are not loaded by the app.

Scores save to localStorage. The review screen defaults to **Got wrong**.

## Keyboard

`1`–`4` mark an answer · `←` `→` move between questions.
