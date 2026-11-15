# AgX Hackathon chat: Spray or Wait?

Record of the Claude Code session from 15 November 2026. Replies are kept in
substance; the pasted challenge prompt and tool output are shortened.

---

## 1. Getting ready (45 minutes before the prompts)

**Me:** My team and I are in a hackathon that starts in about 45 minutes. We
are setting up our GitHub repo and thinking about solutions and roles. I
transferred from comp sci to ECE so I don't know how much I'll be able to
help. I've never used Claude Code inside VS Code. Help me prepare.

**Claude:** Checked the machine. VS Code, Git (name and email set), Node 22,
Python 3.11 and Claude Code were already installed. Only the GitHub CLI was
missing, and it is optional.

### Claude Code in VS Code
1. Extensions (`Ctrl+Shift+X`) → search "Claude Code" → install the one by Anthropic.
2. Click the Claude icon in the sidebar (or `Ctrl+Esc`) and sign in.
3. Open the team repo folder before chatting. Claude works on the open folder.
4. Select code to give it as context, or type `@filename`. Read diffs before
   accepting. Run `/init` once to create `CLAUDE.md` and commit it.

### GitHub repo
- One person creates the repo and adds everyone as collaborators.
- Everyone else clones it.
- Add a `README.md` and `.gitignore` right away.
- Each person works on their own branch, split by folder, and merges often.

### Roles where an ECE background helps
- Hardware/embedded lead, if there is a hardware track.
- Integration/demo owner: makes sure the pieces connect and the demo runs.
- Pitch and slides: judges mostly score the demo and the story.

### Before the prompts drop
- Everyone installs the extension and clones the repo.
- Agree on a stack in advance.
- Get API keys now and keep them in `.env` (never committed).
- Set up a group chat.
- Brainstorm two or three general idea shapes.

---

## 2. The challenge and the architecture

**Me:** This is our prompt. We want to make a website that is accessible to
farmers who are low-code/no-code. Help us make the architecture. We are
thinking of one main branch, then three branches, merged at the end.

**Challenge (shortened): Spray or Wait?** Build a decision-support tool that
uses weather readings from more than one height to tell a pesticide applicator
whether it is safe to spray right now, and why.

Must-haves:
1. Read temperature and wind from at least two heights (about 5 ft and 30 ft). Simulated data is fine.
2. Detect an inversion: upper temperature higher than lower.
3. Flag wind below 3 mph or above 10 mph, and large speed or direction differences between heights.
4. Give a clear status (Go, Caution, Stop) with the reason in plain language.
5. Keep a time-stamped log of readings and what triggered each alert.

Stretch goals: pesticide properties, NWS forecasts for the next safe window,
monitoring during and after spraying, text alerts, a physical sensor.

Demo (3 minutes): show a case where a single ground station says conditions
look fine but the tool catches the risk. Show the alert, the trigger and the log.

Judging (20 points): drift-risk detection 5, alerts and records 3, real-world
usefulness 3, execution 4, presentation 5. Tiebreaker: how much better than a
single weather station.

**Claude:** Build a frontend-only web app (Vite + React + TypeScript) with no
backend. Everything the must-haves need runs in the browser, and it deploys
free on Vercel or GitHub Pages.

```
Data source  ──►  Rules engine  ──►  Status screen
(simulator,       (pure function)    (Go / Caution / Stop + reasons)
 later NWS)              │
                         └────────►  Log (time-stamped, saved in browser, CSV export)
```

### Data contract (agree on `main` before branching)

```ts
type Reading = {
  time: string;
  lower: { heightFt: number; tempF: number; windMph: number; windDirDeg: number };
  upper: { heightFt: number; tempF: number; windMph: number; windDirDeg: number };
};

type Verdict = {
  status: "GO" | "CAUTION" | "STOP";
  reasons: { rule: string; message: string }[];
  groundOnlyStatus: "GO" | "CAUTION" | "STOP";   // what a single station would say
};
```

### Branches, split by folder

| Branch | Owns | Builds |
|---|---|---|
| `engine` | `src/engine/`, `src/data/` | Simulator with preset scenarios and the `evaluate(reading)` function |
| `ui` | `src/components/` | Status screen with reasons, both heights and the single-station comparison |
| `log` | `src/log/` | Time-stamped log, localStorage, CSV export, then the NWS stretch goal |

A fourth person owns the demo script and slides from the start.

### Rules (final status is the worst that triggers)
- Inversion: upper temp higher than lower → STOP.
- Wind below 3 mph or above 10 mph at either height → CAUTION or STOP.
- Speed shear between heights → CAUTION.
- Direction shear between heights → CAUTION (350° and 10° are 20° apart).

The 3 and 10 mph limits come from the prompt. The shear cutoffs (about 5 mph
and 45°) are Claude's suggestions and should be checked against the UC ANR links.

### Usability for applicators
- Phone-first layout.
- Status shown as colour plus icon plus word.
- Reasons written the way you would say them.
- A Spanish toggle is a cheap win.
- Keep the "always follow the label" disclaimer visible.

### Change to the branch plan
Don't merge at the end. Scaffold on `main` first, then merge each branch into
`main` every hour or two.

---

## 3. Scaffolding

**Me:** Yes, scaffold it.

**Claude:** Scaffolded the starter app; the production build passes. It was
not opened in a browser.

- `src/types.ts`: the shared contract.
- `src/engine/evaluate.ts`: inversion, wind-speed and shear rules.
- `src/data/scenarios.ts`: four simulated conditions, including "Hidden
  inversion (dawn)" for the demo (ground station says GO, tool says STOP).
- `src/components/StatusCard.tsx`: status banner, reasons, both heights,
  single-station comparison.
- `src/log/log.ts`, `src/log/LogTable.tsx`: time-stamped record with CSV download.
- `README.md`: who owns which folder.

It is a working skeleton: styling is plain and the shear limits are starting guesses.

**Me:** Why did you write a shell script?

**Claude:** It isn't part of the project. It was one long terminal command to
create all the files at once; it failed on a quoting error and nothing from it
was kept. The files were then written one by one.

---

## 4. Pushing to GitHub

**Me:** Can you push this into the git repo AgX-Hackathon-26-Team-Transformers?

**Claude:** The repo was not cloned on the computer, so asked for the URL.

**Me:** https://github.com/Iyan-SM/AgX-Hackathon-26-Team-Transformers

**Claude:** Pushed the scaffold to `main` as commit `d54d66c`. The repo's
one-line README was replaced with the project README. The three working
branches were not created.

Each teammate should:

```bash
git clone https://github.com/Iyan-SM/AgX-Hackathon-26-Team-Transformers.git
npm install
npm run dev
git checkout -b engine    # or ui, or log
```

---

## Still to do
- Click through the app in a browser.
- Check the shear limits against the UC ANR references.
- Create the `engine`, `ui` and `log` branches.
- Write the 3-minute demo script.
