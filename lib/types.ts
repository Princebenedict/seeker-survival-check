export type SignalKey = "drawdown" | "liquidity" | "month" | "week" | "float" | "size";
export type Tone = "good" | "ok" | "risk";
export type TierKey = "lasting" | "steady" | "shaky" | "fading";

export type Hit = {
  id: string;
  name: string;
  symbol: string;
  thumb: string | null;
  rank: number | null;
};

export type Signal = {
  key: SignalKey;
  label: string;
  value: string;
  note: string;
  /** Share of the cohort this token beats on this signal, 0 to 100. */
  pct: number;
  tone: Tone;
};

export type Tier = { key: TierKey; label: string; blurb: string };

export type Analysis = {
  id: string;
  name: string;
  symbol: string;
  image: string | null;
  price: number | null;
  rank: number | null;
  marketCap: number | null;
  /** 1 to 99, or null when the token cannot be scored. */
  percentile: number | null;
  tier: Tier | null;
  pegged: boolean;
  signals: Signal[];
  cohortSize: number;
  sparkline: number[];
  launched: string | null;
  asOf: string;
};
