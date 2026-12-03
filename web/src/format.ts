import type { Category } from "./data";

/** 0 -> "midnight", 12 -> "noon", 14 -> "2 pm" */
export function hourLabel(h: number): string {
  const hh = ((h % 24) + 24) % 24;
  if (hh === 0) return "midnight";
  if (hh === 12) return "noon";
  return `${hh % 12} ${hh < 12 ? "am" : "pm"}`;
}

/** 12, 14 -> "noon to 2 pm" */
export function windowLabel(start: number, end: number): string {
  return `${hourLabel(start)} to ${hourLabel(end)}`;
}

export type Level = "good" | "warning" | "serious" | "critical";

/** India's AQI categories grouped into four plain levels, each shown with an icon and words. */
export function levelOf(category: Category): Level {
  switch (category) {
    case "Good":
    case "Satisfactory":
      return "good";
    case "Moderate":
      return "warning";
    case "Poor":
      return "serious";
    default:
      return "critical";
  }
}

export function cigarettesText(n: number): string {
  if (n < 0.5) return "less than half a cigarette";
  const rounded = Math.round(n * 10) / 10;
  return `about ${rounded} cigarette${rounded === 1 ? "" : "s"}`;
}

/** "2026-11-29" -> "Sunday 29 November" */
export function dayLabel(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
}

/** How old a timestamp is, in plain words. */
export function ago(iso: string, now: Date = new Date()): string {
  const then = new Date(iso.includes("T") ? iso : iso.replace(" ", "T"));
  const hours = Math.round((now.getTime() - then.getTime()) / 3_600_000);
  if (hours < 1) return "less than an hour ago";
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export const WHO_DAILY = 15;
export const INDIA_DAILY = 60;

const IST_OFFSET_MS = 330 * 60 * 1000; // India is UTC+5:30 all year

/** Today's date in India, as "2026-12-03", whatever time zone the device is in. */
export function istToday(now: Date = new Date()): string {
  return new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * How to refer to a forecast's day, from India's clock: "Today" after midnight
 * (until the 7 pm run makes the next day's forecast), "Tomorrow" before then,
 * otherwise null, meaning the forecast is older and should be shown by its date.
 */
export function relativeDay(isoDate: string, now: Date = new Date()): "Today" | "Tomorrow" | null {
  const today = istToday(now);
  if (isoDate === today) return "Today";
  const next = new Date(`${today}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  if (isoDate === next.toISOString().slice(0, 10)) return "Tomorrow";
  return null;
}
