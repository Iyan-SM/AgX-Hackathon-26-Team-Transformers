# Demo: the spray record (about 40 seconds)

This is the "show the log" part of the 3-minute demo. It comes **right after**
the team shows the Hidden inversion STOP alert on the **Check now** tab.

Important: readings are **not** saved automatically. After each result, press
**Save decision to record**.

---

## Before the demo (2 minutes, do it right before you present)

1. Go to **Records** and click **Clear** (confirm), to remove all test rows.
2. Go to **Check now**. In **Step 1 – Identify this application**, fill in:
   - Applicator: your name
   - Orchard block: `Block 4 – Almonds`
   - Product: `Example product` (or whatever the team agreed on)
3. Open **Hackathon demo scenarios**, click **Good afternoon**, then
   **Save decision to record**. That puts one GO row in the log.
4. During the live demo, after the team clicks **Hidden inversion (dawn)**,
   make sure someone presses **Save decision to record** so the STOP row is there.

Now **Records** shows `2` and you're ready.

---

## The script

| Do | Say |
|---|---|
| Click the **Records** tab | "Every decision can be saved to a spray record, with who sprayed, where, and what." |
| Click **Stop (1)** | "Here's that dawn reading we just saw." |
| Point at the red **missed** next to the green GO | "A single ground station would have said *Go*. Our two heights caught the inversion above the trees." |
| Click the row's time to open it | "And it records *why*, in plain words, with the temperature and wind at both heights." |
| Point at the **Source** column | "It also says where the reading came from: on-site field sensors, the forecast, or a demo." |
| Click **Download CSV** | "The applicator can download this as a spreadsheet for their records or to share with their PCA." |

Hand back to the next speaker: *"So the decision isn't just made, it's documented."*

---

## If something goes wrong

- **Forecast doesn't load (bad Wi-Fi):** ignore it. **Check now**, the demo
  scenarios and **Records** work without internet.
- **The STOP row isn't in Records:** go back to **Check now**, click
  **Hidden inversion (dawn)** again, then **Save decision to record**.
- **Log is messy from testing:** click **Clear** and redo the setup above. It takes about 30 seconds.
- **CSV doesn't open:** skip that line and say: "It also exports to a spreadsheet."

---

## Likely judge questions

**"Where is the data stored?"**
In the browser on that device, so it works in the field without an account or
internet. The CSV is how it leaves the device.

**"Why does the record matter?"**
Applicators have to keep records of what they sprayed. This one also captures
the weather and the reason for each decision, which helps if drift is ever
questioned later.

**"What does 'missed' mean?"**
The tool's answer was stricter than what a single ground-level station would
have said, so a one-height setup would have missed the risk.

**"Why isn't every reading saved automatically?"**
The applicator decides which checks become part of the record, like signing off
on a decision. (Automatic saving during spraying would be a good next step.)

**"Could it be tampered with?"**
In this prototype, yes, since it's local and editable. A real version would sync
to a server and lock entries once saved. Say so honestly.
