// Where the app gets its numbers: small JSON files the daily job publishes every
// evening at 7 pm India time.

// Served through the app's own address (/data/...), which passes the files through
// from the dataset (see vercel.json, and vite.config.ts for local development).
export const DATA_BASE = import.meta.env.VITE_DATA_BASE ?? "/data";

export type Category = "Good" | "Satisfactory" | "Moderate" | "Poor" | "Very Poor" | "Severe";

export interface Hour {
  hour: number;
  low: number;
  mid: number;
  high: number;
  category: Category;
}

export interface Forecast {
  city: string;
  name: string;
  state: string;
  for_date: string;
  made_at: string;
  hours: Hour[];
  best_window: { start: number; end: number; pm25: number; category: Category; advice: string } | null;
  worst_hour: number;
  today: {
    pm25: number;
    cigarettes: number;
    aqi_category: Category;
    advice: string;
    label: string;
    until: string;
  } | null;
  based_on_air_up_to: string | null;
  smoke: { level: string; why: string } | null;
}

export interface CityEntry {
  city: string;
  name: string;
  state: string;
  best_window: Forecast["best_window"];
}

export interface Index {
  made_at: string;
  for_date: string;
  default_city: string;
  cities: CityEntry[];
}

export interface Status {
  started_at: string;
  finished_at: string;
  ok: boolean;
  steps: Record<string, string>;
  data_up_to: Record<string, string>;
}

/** How long to wait for one file before giving up and offering a retry. */
let requestTimeoutMs = 10_000;
export function setRequestTimeout(ms: number) {
  requestTimeoutMs = ms; // tests use a shorter wait
}

export class TimeoutError extends Error {
  constructor() {
    super("The forecast took too long to arrive.");
    this.name = "TimeoutError";
  }
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  // A cache-busting query keeps phones from showing yesterday's file.
  const day = new Date().toISOString().slice(0, 13);
  // Our own controller lets us give up after a timeout, and also stops if the
  // caller cancels (for example when the city changes mid-request).
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctl.abort();
  }, requestTimeoutMs);
  const forward = () => ctl.abort();
  signal?.addEventListener("abort", forward);
  try {
    const res = await fetch(`${DATA_BASE}/${path}?v=${day}`, { signal: ctl.signal });
    if (!res.ok) throw new Error(`Could not load ${path} (${res.status})`);
    return (await res.json()) as T;
  } catch (e) {
    if (timedOut) throw new TimeoutError();
    throw e;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", forward);
  }
}

export const loadIndex = (signal?: AbortSignal) => getJson<Index>("forecast/index.json", signal);
export const loadForecast = (city: string, signal?: AbortSignal) =>
  getJson<Forecast>(`forecast/${city}.json`, signal);
export const loadStatus = (signal?: AbortSignal) => getJson<Status>("status.json", signal);
