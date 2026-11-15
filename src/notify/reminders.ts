// Spray-window reminders: a browser notification shortly before a forecast
// GO window opens, and a warning shortly before it closes.
//
// Limits (say these if asked): timers only run while the app is open in a tab
// (it can be minimised). Notifications with the app fully closed, or texts,
// would need a server and a push service.

import type { SafeWindow } from "../log/openMeteo";

export const OPEN_LEAD_MIN = 15; // remind this long before the window opens
export const CLOSE_LEAD_MIN = 30; // warn this long before the window closes

export type Reminder = {
  id: string;
  place: string;
  start: string; // ISO
  end: string; // ISO
  hours: number;
};

type Alert = { at: number; title: string; body: string; tag: string };

const KEY = "spray-or-wait-reminders";
const timers = new Map<string, number[]>();
const listeners = new Set<() => void>();

// ---------- storage ----------

function readAll(): Reminder[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Reminder[];
  } catch {
    return [];
  }
}

function writeAll(list: Reminder[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage unavailable: reminders still work until the page is closed
  }
  listeners.forEach((fn) => fn());
}

export function onRemindersChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const reminderId = (place: string, w: SafeWindow) => `${place}|${w.start}`;

export function findReminder(id: string): Reminder | undefined {
  return readAll().find((r) => r.id === id);
}

// ---------- text ----------

export const fmtTime = (iso: string | number) =>
  new Date(iso).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });

function alertsFor(r: Reminder): Alert[] {
  const start = new Date(r.start).getTime();
  const end = new Date(r.end).getTime();
  const hrs = `${r.hours} hour${r.hours === 1 ? "" : "s"}`;
  return [
    {
      at: start - OPEN_LEAD_MIN * 60_000,
      tag: `${r.id}|open`,
      title: `Spray window opens at ${fmtTime(start)}`,
      body: `${r.place}: forecast shows a GO window of ${hrs}, until ${fmtTime(end)}. Take 5 ft and 30 ft readings before spraying.`,
    },
    {
      at: end - CLOSE_LEAD_MIN * 60_000,
      tag: `${r.id}|close`,
      title: `Spray window closes at ${fmtTime(end)}`,
      body: `${r.place}: conditions are forecast to turn risky in about ${CLOSE_LEAD_MIN} minutes. Plan to finish up.`,
    },
  ];
}

// When each alert of a reminder will fire (only the ones still in the future).
export function upcomingAlerts(r: Reminder): { at: number; title: string }[] {
  const now = Date.now();
  return alertsFor(r).filter((a) => a.at > now).map(({ at, title }) => ({ at, title }));
}

// ---------- showing an alert ----------

let audio: AudioContext | null = null;

// Call from a click so the browser allows sound later.
export function unlockSound(): void {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    audio = null;
  }
}

function beep(): void {
  if (!audio) return;
  try {
    const t = audio.currentTime;
    for (const [i, freq] of [880, 660].entries()) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + i * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.25, t + i * 0.25 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.25 + 0.22);
      osc.connect(gain).connect(audio.destination);
      osc.start(t + i * 0.25);
      osc.stop(t + i * 0.25 + 0.24);
    }
  } catch {
    // no sound is fine
  }
}

// On-page banner: always shown, so the alert is visible even when system
// notifications are blocked or unsupported.
function banner(title: string, body: string): void {
  const el = document.createElement("div");
  el.className = "reminder-toast";
  el.setAttribute("role", "alert");
  const strong = document.createElement("strong");
  strong.textContent = title;
  const p = document.createElement("p");
  p.textContent = body;
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Dismiss";
  close.onclick = () => el.remove();
  el.append(strong, p, close);
  document.body.append(el);
  window.setTimeout(() => el.remove(), 60_000);
}

export function showAlert(title: string, body: string, tag?: string): void {
  beep();
  banner(title, body);
  if (notificationState() === "granted") {
    try {
      new Notification(title, { body, tag });
    } catch {
      // some mobile browsers only allow notifications from a service worker
    }
  }
}

// ---------- permission ----------

export type NotifyState = "granted" | "denied" | "default" | "unsupported";

export function notificationState(): NotifyState {
  return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
}

export async function askPermission(): Promise<NotifyState> {
  if (notificationState() !== "default") return notificationState();
  try {
    return await Notification.requestPermission();
  } catch {
    return notificationState();
  }
}

// ---------- scheduling ----------

function arm(r: Reminder): void {
  disarm(r.id);
  const now = Date.now();
  const ids = alertsFor(r)
    .filter((a) => a.at > now)
    .map((a) => window.setTimeout(() => showAlert(a.title, a.body, a.tag), a.at - now));
  timers.set(r.id, ids);
}

function disarm(id: string): void {
  timers.get(id)?.forEach((t) => window.clearTimeout(t));
  timers.delete(id);
}

export function addReminder(place: string, w: SafeWindow): Reminder {
  const r: Reminder = { id: reminderId(place, w), place, start: w.start, end: w.end, hours: w.hours };
  writeAll([...readAll().filter((x) => x.id !== r.id), r]);
  arm(r);
  return r;
}

export function cancelReminder(id: string): void {
  disarm(id);
  writeAll(readAll().filter((r) => r.id !== id));
}

// Demo: fire a sample alert a few seconds from now.
export function testAlert(place: string, w: SafeWindow | undefined, delayMs = 5000): void {
  const title = w ? `Spray window opens at ${fmtTime(w.start)}` : "Spray or Wait? test alert";
  const body = w
    ? `${place}: forecast shows a GO window of ${w.hours} hour${w.hours === 1 ? "" : "s"}, until ${fmtTime(w.end)}. Take 5 ft and 30 ft readings before spraying.`
    : "Notifications are working.";
  window.setTimeout(() => showAlert(title, body, "test"), delayMs);
}

// Re-arm saved reminders when the app loads, and drop ones whose window is over.
function restore(): void {
  const now = Date.now();
  const live = readAll().filter((r) => new Date(r.end).getTime() > now);
  writeAll(live);
  live.forEach(arm);
}

if (typeof window !== "undefined") restore();
