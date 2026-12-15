import type { Signal, SignalKey, Tier, Tone } from "./types";
import { signed, usd } from "./format";

/** Raw market figures for one token, in USD. */
export type Raw = {
  price: number | null;
  mcap: number | null;
  vol: number | null;
  circ: number | null;
  total: number | null;
  athChg: number | null;
  d7: number | null;
  d30: number | null;
};

export const WEIGHTS: Record<SignalKey, number> = {
  drawdown: 0.2,
  liquidity: 0.2,
  month: 0.15,
  week: 0.1,
  float: 0.15,
  size: 0.2,
};

export const LABELS: Record<SignalKey, string> = {
  drawdown: "Distance from peak",
  liquidity: "Daily trading",
  month: "30 day move",
  week: "7 day move",
  float: "Supply released",
  size: "Market cap",
};

export const KEYS = Object.keys(WEIGHTS) as SignalKey[];

type Feat = Record<SignalKey, number | null>;
type Parts = Record<SignalKey, number | null>;

const ok = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n);

/** Every feature is oriented so that a higher number is healthier. */
export function features(r: Raw): Feat {
  return {
    drawdown: ok(r.athChg) ? r.athChg : null,
    liquidity: ok(r.vol) && ok(r.mcap) && r.vol > 0 && r.mcap > 0 ? Math.log10(r.vol / r.mcap) : null,
    month: ok(r.d30) ? r.d30 : null,
    week: ok(r.d7) ? r.d7 : null,
    float: ok(r.circ) && ok(r.total) && r.total > 0 && r.circ > 0 ? Math.min(r.circ / r.total, 1) : null,
    size: ok(r.mcap) && r.mcap > 0 ? Math.log10(r.mcap) : null,
  };
}

/** Price survival is the wrong question for a pegged asset, so those are kept out. */
export function isPegged(r: Raw): boolean {
  return (
    ok(r.price) &&
    r.price >= 0.95 &&
    r.price <= 1.05 &&
    ok(r.athChg) &&
    r.athChg > -40 &&
    (!ok(r.d30) || Math.abs(r.d30) < 5)
  );
}

function bound(sorted: number[], v: number, upper: boolean): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (upper ? sorted[m] <= v : sorted[m] < v) lo = m + 1;
    else hi = m;
  }
  return lo;
}

/** Percent of the sorted values below v, with ties counted as half. */
function pct(sorted: number[], v: number): number | null {
  if (!sorted.length) return null;
  const lo = bound(sorted, v, false);
  const hi = bound(sorted, v, true);
  return ((lo + (hi - lo) / 2) / sorted.length) * 100;
}

export type Cohort = {
  n: number;
  sorted: Record<SignalKey, number[]>;
  composites: number[];
};

function blend(f: Feat, sorted: Record<SignalKey, number[]>) {
  const parts = {} as Parts;
  let sum = 0;
  let wsum = 0;
  let used = 0;
  for (const k of KEYS) {
    const v = f[k];
    const p = v === null ? null : pct(sorted[k], v);
    parts[k] = p;
    if (p !== null) {
      sum += p * WEIGHTS[k];
      wsum += WEIGHTS[k];
      used += 1;
    }
  }
  return { parts, composite: wsum > 0 ? sum / wsum : null, used };
}

export function buildCohort(rows: Raw[]): Cohort {
  const feats = rows.filter((r) => !isPegged(r)).map(features);
  const sorted = {} as Record<SignalKey, number[]>;
  for (const k of KEYS) {
    sorted[k] = feats.map((f) => f[k]).filter(ok).sort((a, b) => a - b);
  }
  const composites = feats
    .map((f) => blend(f, sorted).composite)
    .filter(ok)
    .sort((a, b) => a - b);
  return { n: feats.length, sorted, composites };
}

export function rate(r: Raw, c: Cohort): { percentile: number; parts: Parts } | null {
  const b = blend(features(r), c.sorted);
  if (b.used < 3 || b.composite === null) return null;
  const p = pct(c.composites, b.composite);
  if (p === null) return null;
  return { percentile: Math.min(99, Math.max(1, Math.round(p))), parts: b.parts };
}

export function tierFor(p: number): Tier {
  if (p >= 80) return { key: "lasting", label: "Built to last", blurb: "Healthy readings next to most of the tokens it was compared with." };
  if (p >= 55) return { key: "steady", label: "Holding steady", blurb: "Holding up better than most, with a few soft spots." };
  if (p >= 30) return { key: "shaky", label: "Shaky", blurb: "Weaker than most of the cohort. Read the signals below." };
  return { key: "fading", label: "Fading", blurb: "Among the weakest readings in the cohort right now." };
}

const toneOf = (p: number): Tone => (p >= 60 ? "good" : p >= 35 ? "ok" : "risk");

export function buildSignals(r: Raw, parts: Parts, rank: number | null): Signal[] {
  const out: Signal[] = [];
  const add = (key: SignalKey, value: string, note: string) => {
    const p = parts[key];
    if (p === null) return;
    out.push({ key, label: LABELS[key], value, note, pct: Math.round(p), tone: toneOf(p) });
  };

  if (ok(r.athChg)) {
    const a = r.athChg;
    add(
      "drawdown",
      `${a.toFixed(0)}% from peak`,
      a > -25
        ? "Still trading near its all-time high."
        : a > -60
          ? "Down a lot from its peak, but not collapsed."
          : a > -85
            ? "Most of the peak value is gone."
            : "More than 85% below its peak."
    );
  }
  if (ok(r.vol) && ok(r.mcap) && r.mcap > 0) {
    const t = (r.vol / r.mcap) * 100;
    add(
      "liquidity",
      `${t.toFixed(1)}% of market cap`,
      t < 0.5
        ? "Very thin trading. Selling a position could move the price."
        : t < 3
          ? "Light trading for its size."
          : t <= 30
            ? "Healthy trading for its size."
            : "Very heavy trading for its size, which can mean hype driven activity."
    );
  }
  if (ok(r.d30)) {
    add(
      "month",
      signed(r.d30),
      r.d30 >= 15 ? "Rising over the past month." : r.d30 <= -30 ? "Falling hard over the past month." : r.d30 <= -10 ? "Drifting lower over the month." : "A mild move over the month."
    );
  }
  if (ok(r.d7)) {
    add(
      "week",
      signed(r.d7),
      r.d7 >= 10 ? "Rising this week." : r.d7 <= -15 ? "Sliding this week." : "No big move this week."
    );
  }
  if (ok(r.circ) && ok(r.total) && r.total > 0) {
    const f = Math.min(r.circ / r.total, 1) * 100;
    add(
      "float",
      `${f.toFixed(0)}% released`,
      f < 30
        ? "Most supply is still locked. Future unlocks could add selling pressure."
        : f < 70
          ? "A good share of supply is still to be released."
          : "Most supply is already out, so there is less unlock pressure."
    );
  }
  if (ok(r.mcap)) {
    add(
      "size",
      usd(r.mcap),
      rank
        ? `Rank #${rank} by market cap. Smaller tokens have less depth to absorb selling.`
        : "Not ranked by CoinGecko. Smaller tokens have less depth to absorb selling."
    );
  }
  return out;
}

