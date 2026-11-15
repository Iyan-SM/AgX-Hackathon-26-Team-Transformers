# Game plan for the last 3–4 hours

The must-haves are **done**. Everything from here is about scoring higher:
polish, one stretch feature each, and a rehearsed demo.

Times are counted down from when we start this plan.

---

## Where the points are (20 total)

| Rubric row | Points | Where we stand | What would raise it |
|---|---|---|---|
| Presentation | 5 | Not started | Clear story, rehearsed, **on time** |
| Drift-risk detection | 5 | Strong | Show the science is right (UC ANR thresholds) |
| Execution | 4 | Working | No bugs in the demo, looks finished |
| Alerts & records | 3 | Strong | Alert you can't miss, clean log |
| Real-world usefulness | 3 | Good | Works on a phone in the field, pesticide-specific limits |
| Tiebreaker | — | Good | "Missed" flag + next safe window already help |

**Presentation is the biggest row and we haven't touched it.** Protect the rehearsal time.

---

## Timeline

### 3:30 left: team sync (15 min)
- Everyone runs `git pull` on `main` and checks the app runs.
- Agree on the one feature each person builds (below).
- Agree on **code freeze at 1:45 left**. Nothing new after that, only fixes.
- **Submit the form early** with what we have (link is on the challenge page).
  We can usually update it later. Check whether resubmitting is allowed.

### 3:15 → 1:45 left: build block (90 min)
Each person on their own branch, one feature. Merge into `main` as soon as
it works, not at the end of the block.

| Person | Feature | Why it scores |
|---|---|---|
| **Iyan** (engine) | **Pesticide setting:** a dropdown for product volatility (low / medium / high) that tightens the limits. High volatility = stricter inversion and low-wind rules. | Stretch goal; "sound science" and usefulness |
| **Harsh** (UI) | **Phone check + slides:** test the app at phone width and fix anything broken, then make 3–4 slides. | Usefulness, execution, presentation |
| **Patrick** (log) | **Log summary + STOP alert:** a summary line at the top of the log ("4 checks · 2 Stop · 1 missed by a ground station") and a browser notification + sound when a reading turns STOP. | Alerts row, tiebreaker; touches the "notifications" stretch goal |

If someone finishes early: **Spanish toggle** for the main labels, or
**deploy to Vercel** so judges can open the app on their own phones.

### 1:45 left: code freeze + merge check (30 min)
- One person merges anything still outstanding into `main`.
- Everyone pulls `main` and clicks through the full demo once.
- Fix only what's broken. No new features.

### 1:15 left: build the 3-minute story (30 min)
Write who says what. Suggested shape:

| Time | Who | What |
|---|---|---|
| 0:00–0:25 | Speaker 1 | The problem: spray drifts; inversions are invisible from the ground. One slide. |
| 0:25–1:15 | Speaker 2 | Live: click **Hidden inversion (dawn)** → STOP, read the reason, show "a ground station would say GO". |
| 1:15–1:55 | **Patrick** | The spray record (see `docs/demo-log-segment.md`). |
| 1:55–2:35 | Speaker 3 | Live forecast + **next safe window**: "Don't spray now; the next safe window is 3–5 AM." |
| 2:35–3:00 | Speaker 1 | What's next: real two-height sensors, label-specific limits, texts. Thank the judges. |

### 0:45 left: rehearse (30 min)
- Run the full demo **three times** with a timer.
- One teammate plays judge and asks the questions from `docs/demo-log-segment.md`.
- Over 3:00? Cut words, not the demo clicks.

### 0:15 left: buffer
- Final submit / update the form.
- Set up clean demo data (see the log script).
- Charge laptops, close other tabs, turn off notifications (except ours!).

---

## Rules for the rest of the day
1. Small branches, merged fast. Pull `main` before starting anything.
2. Tell the group chat before touching `src/types.ts` or `src/App.tsx`.
3. After code freeze, only bug fixes.
4. The demo runs on **one** laptop. Pick it now and test on it.
