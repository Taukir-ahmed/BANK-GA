# IBPS Clerk Mains 2026 (Dec 27) — 7-Day High-Probability GA Sprint Ledger

## 1. Forensic Paper Basis (Why These 350 Questions Were Selected)
- **Exam Pattern (Revised CRP CSA-XV 2025 → CRP CSA-XVI Dec 27, 2026):** **40 GA questions = 50 marks (20 minutes, −0.25 penalty)** — a split of 1-mark and 2-mark questions (typically 30×1 + 10×2). The 2-mark questions cluster disproportionately in RBI/SEBI/PFRDA circulars, Union Cabinet scheme parameters, economic numbers, and multi-statement report questions.
- **IBPS Clerk Mains 2025 (Nov 29, 2025) Actual Composition:**
  - **~70% Current Affairs (28/40):** Heavily front-loaded into **T−1 to T−3 months** prior to the exam, with T−4 to T−5 months contributing flagship awards, national records, and major statutory launches.
  - **~17.5% Static GK (7/40):** Overwhelmingly news-anchored (e.g., Cabinet dual portfolio of Nirmala Sitharaman, UDID digit count, Betla NP, IUCN Congress interval, GI tags).
  - **~10–12.5% Static Banking & Financial Awareness (4–5/40):** Direct repeats of core banking/scheme rules (PMJJBY age eligibility, Gold Monetisation Scheme tenures, UTI 1963 first mutual fund, SEBI SCORES, Jeevan Pramaan, EPFO auto-settlement limit).
- **2026 SBI/IBPS Mains Confirmation (IBPS PO Oct 4, SBI PO Sep 12, SBI Clerk Backlog Oct 29, SBI Clerk Mains Nov 26–27):**
  - Heavy testing of **RBI platform ownership** (`ULI`, `NDS-OM`, `PRAVAAH`, `DAKSH`, `FIRMS`, `TReDS`), **NPCI subsidiaries & exact acronym letters** (`NTSL`, `NBBL`, `NBSL`, `SWAGAT-FI`, `RoDTEP`, `VISTAR`), **financial/civic ID digit counts** (`Bhu-Aadhaar 14`, `GSTIN 15`, `PRAN 12`, `UDID 18`, `LEI 20`), **revised regulatory thresholds** (`MPC 6.00%`, `Daily CRR 90%`, `Wilful Defaulter ₹50L`, `UCB on-tap ₹10k Cr / ₹300 Cr`, `WLAO 1:2:3`, `PSL 40/75/60%`, `PoS cash ₹2k/₹10k`), **flagship indices** (`HDR 2026: 127th / 0.700`), and **PM-JAY hospitalisation windows (`3 days pre / 15 days post`)**.

## 2. Filtering, Month Weighting & Supersede Deduplication
Filtered down from **1,009 August–December 2026 questions** (`sheet17`–`20`, `28`, `29`–`45`) to **350 unique, zero-overlap questions** (`sheet46.js`–`sheet52.js`, 50/day):

| Source Window | Questions | Share of 300 CA / Total | Role |
|---|---:|---:|---|
| **November 2026 (T−1 mo)** | 91 | 30.3% of CA | Primary peak window |
| **December 2026 W1–W2 (T−0.5 mo)** | 79 | 26.3% of CA | Fresh cut-off hits & latest superseding updates |
| **October 2026 (T−2 mo)** | 71 | 23.7% of CA | Secondary peak (Nobels, GST 57th, GHI/Henley/WJP) |
| **September 2026 (T−3 mo)** | 35 | 11.7% of CA | Major awards, BRICS, Coastal LAB, NPS Swasthya, Bhu-Aadhaar |
| **August 2026 (T−4 mo)** | 24 | 8.0% of CA | Blockbusters (UPI 10 yrs, Maldives Favara, CWG Glasgow, BAS-1, KCC ₹2L) |
| **Static Banking Core (`sheet45`)** | 40 | 11.4% of total | Non-overlapping RBI/Statute/Committee/Platform/Multilateral anchors |
| **IBPS Clerk 2025/26 Gap-Fillers** | 10 | 2.9% of total | Direct repeats: PMJJBY/PMSBY, MUDRA Tarun Plus, APY, GMS, Digits, SCORES/RB-IOS, UTI/AIFIs, Jeevan Pramaan/DEAF, PM-JAY 3d/15d, Cabinet Dual Portfolios |
| **Total** | **350** | **100%** | **164 marked `★ mustKnow` ("Red-Alert") for Dec 26 rapid pass** |

### Critical Supersedes Enforced (Stale Earlier-Month Versions Dropped)
- **Repo Rate:** Kept Dec 64th MPC (`6.00%`, SDF `5.75%`, MSF `6.25%`) — dropped Aug (`5.25%`) and Oct (`5.50%`).
- **Daily CRR Maintenance:** Kept Nov (`90%` from Dec 1) — dropped Oct (`99%`).
- **UCB On-Tap Licensing:** Kept Dec final guidelines (`₹10,000 Cr` deposits / `₹300 Cr` net worth) — dropped Aug & Nov drafts.
- **FERR Reserve:** Kept Dec MSE exemption (`A.P. DIR Circular No. 30`, covering Oct's 20% FERR) — dropped Oct standalone.
- **NSE Global Rank:** Kept Dec (`#3` in Corporate Bond Index Futures note) — dropped Nov (`#5`).
- **SRO-FT (UFF):** Kept Dec (`GIFT City + UFF 2nd + FACE 1st`) — dropped Sep standalone.
- **ISP Base 2024–25:** Kept Dec (`22` sub-sectors, `78.4%` GVA) — dropped Oct (`19` sub-sectors).
- **Constitution 132nd Amendment:** Kept Dec Lok Sabha passed (`850` / `650` seats) — dropped Nov Cabinet version.
- **UCF / PM-SETU / AB PM-JAY / PM-KISAN / 57th IFFI / ITU PP-26 / CBD COP-17 / IBBI / GSI / ONGC / ECB / Bhargavastra / Matsya-6000 / KIYG / Esha Singh / NQM:** All resolved strictly to their latest verified update.

## 3. Day-by-Day Sheet Architecture (50 Qs/Day · Target 20+ Safe Marks)

| Day | File | Focus Bucket | Qs | ★ Red-Alert | Realistic Exam Yield |
|---|---|---|---:|---:|---|
| **Day 1** | `src/data/sheet46.js` | RBI Circulars, Monetary Policy, Payments & NPCI | 50 | 24 | 6–9 marks (heavy 2-mark Qs) |
| **Day 2** | `src/data/sheet47.js` | SEBI, IRDAI, PFRDA, EPFO, Economy, GST & Multilateral Loans | 50 | 23 | 5–7 marks (high 2-mark share) |
| **Day 3** | `src/data/sheet48.js` | Central Schemes, Bills, Cabinet Approvals & National Firsts | 50 | 24 | 5–7 marks |
| **Day 4** | `src/data/sheet49.js` | Global Indices, Reports, Summits & International Affairs | 50 | 23 | 4–6 marks |
| **Day 5** | `src/data/sheet50.js` | VIP Appointments, Nobel/Booker/Film Awards & Words of 2026 | 50 | 23 | 3–5 marks |
| **Day 6** | `src/data/sheet51.js` | Defence Exercises, ISRO/Space, Science & Major Sports Titles | 50 | 23 | 3–5 marks |
| **Day 7** | `src/data/sheet52.js` | Static Banking Core & IBPS Clerk 2025/26 Repeat Traps | 50 | 24 | 4–6 marks |
| **Total** | **7 Sheets** | **Full High-Probability Envelope** | **350** | **164** | **30–45 marks envelope (20+ safe net)** |
