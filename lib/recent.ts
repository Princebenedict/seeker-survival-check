import type { TierKey } from "./types";

export type RecentItem = {
  id: string;
  name: string;
  symbol: string;
  image: string | null;
  percentile: number | null;
  tier: TierKey | null;
  at: number;
};

const KEY = "ssc.recent.v1";

export function readRecent(): RecentItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveRecent(item: RecentItem) {
  try {
    const next = [item, ...readRecent().filter((r) => r.id !== item.id)].slice(0, 20);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage can be blocked in private mode */
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
