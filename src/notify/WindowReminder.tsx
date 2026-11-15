import { useEffect, useState } from "react";
import type { SafeWindow } from "../log/openMeteo";
import {
  addReminder, askPermission, cancelReminder, findReminder, fmtTime, notificationState,
  onRemindersChange, reminderId, testAlert, unlockSound, upcomingAlerts, type NotifyState,
} from "./reminders";
import "./notify.css";

const BLOCKED_NOTE = "Browser notifications are blocked, so the alert will show on this page with a sound instead.";

export function WindowReminder({ window: w, place }: { window: SafeWindow; place: string }) {
  const id = reminderId(place, w);
  const [saved, setSaved] = useState(() => findReminder(id));
  const [permission, setPermission] = useState<NotifyState>(notificationState);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    setSaved(findReminder(id));
    return onRemindersChange(() => setSaved(findReminder(id)));
  }, [id]);

  async function remind() {
    unlockSound();
    setPermission(await askPermission());
    addReminder(place, w);
  }

  async function test() {
    unlockSound();
    setPermission(await askPermission());
    setTesting(true);
    testAlert(place, w);
    window.setTimeout(() => setTesting(false), 5000);
  }

  const alerts = saved ? upcomingAlerts(saved) : [];

  return (
    <div className="window-reminder">
      {saved ? (
        <div className="reminder-set" role="status">
          <span className="reminder-badge">Reminder on</span>
          {alerts.length ? (
            <ul>
              {alerts.map((a) => (
                <li key={a.at}>{fmtTime(a.at)}: {a.title.replace(/^Spray window /, "window ")}</li>
              ))}
            </ul>
          ) : (
            <span>All alerts for this window have gone off.</span>
          )}
          <button type="button" className="link-button" onClick={() => cancelReminder(id)}>Cancel</button>
        </div>
      ) : (
        <button type="button" className="reminder-button" onClick={remind}>Remind me before this window</button>
      )}
      <button type="button" className="link-button" onClick={test} disabled={testing}>
        {testing ? "Test alert in 5 seconds…" : "Send a test alert"}
      </button>
      {(permission === "denied" || permission === "unsupported") && <p className="reminder-note">{BLOCKED_NOTE}</p>}
      {saved && permission !== "denied" && permission !== "unsupported" && (
        <p className="reminder-note">Keep this app open in a tab (it can be minimised) for the alert to arrive.</p>
      )}
    </div>
  );
}
