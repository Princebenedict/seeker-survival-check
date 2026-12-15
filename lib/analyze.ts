import { cg } from "./coingecko";
import { buildCohort, buildSignals, isPegged, rate, tierFor, type Cohort, type Raw } from "./survival";
import type { Analysis } from "./types";

const PAGES = 5; // 5 pages of 250 = the top 1,250 tokens by market cap
const COHORT_TTL = 15 * 60_000;
const RESULT_TTL = 5 * 60_000;

type MarketRow = {
  current_price: number | null;
  market_cap: number | null;
  total_volume: number | null;
  circulating_supply: number | null;
  total_supply: number | null;
  max_supply: number | null;
  ath_change_percentage: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
};

type Detail = {
  id: string;
  name: string;
  symbol: string;
  image?: { small?: string; large?: string };
  market_cap_rank: number | null;
  genesis_date: string | null;
  market_data?: {
    current_price?: Record<string, number>;
    market_cap?: Record<string, number>;
    total_volume?: Record<string, number>;
    ath_change_percentage?: Record<string, number>;
    price_change_percentage_7d?: number | null;
    price_change_percentage_30d?: number | null;
    circulating_supply?: number | null;
    total_supply?: number | null;
    max_supply?: number | null;
  };
};

let cohortCache: { at: number; cohort: Cohort } | null = null;
let inflight: Promise<Cohort> | null = null;

async function loadCohort(): Promise<Cohort> {
  const pages = await Promise.all(
    Array.from({ length: PAGES }, (_, i) =>
      cg<MarketRow[]>(
        `/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=${i + 1}&sparkline=false&price_change_percentage=7d,30d`,
        900
      )
    )
  );
  const rows: Raw[] = pages.flat().map((m) => ({
    price: m.current_price,
    mcap: m.market_cap,
    vol: m.total_volume,
    circ: m.circulating_supply,
    total: m.total_supply ?? m.max_supply,
    athChg: m.ath_change_percentage,
    d7: m.price_change_percentage_7d_in_currency ?? null,
    d30: m.price_change_percentage_30d_in_currency ?? null,
  }));
  return buildCohort(rows);
}

async function getCohort(): Promise<Cohort> {
  if (cohortCache && Date.now() - cohortCache.at < COHORT_TTL) return cohortCache.cohort;
  inflight ??= loadCohort()
    .then((cohort) => {
      cohortCache = { at: Date.now(), cohort };
      return cohort;
    })
    .finally(() => {
      inflight = null;
    });
  try {
    return await inflight;
  } catch (e) {
    if (cohortCache) return cohortCache.cohort;
    throw e;
  }
}

async function sparkline(id: string): Promise<number[]> {
  try {
    const d = await cg<{ prices: [number, number][] }>(
      `/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=90&interval=daily`,
      600
    );
    return d.prices.map((p) => p[1]).filter((n) => Number.isFinite(n));
  } catch {
    return [];
  }
}

const results = new Map<string, { at: number; a: Analysis }>();

export async function analyze(rawId: string): Promise<Analysis> {
  const id = rawId.toLowerCase();
  const hit = results.get(id);
  if (hit && Date.now() - hit.at < RESULT_TTL) return hit.a;

  const [d, cohort, spark] = await Promise.all([
    cg<Detail>(
      `/coins/${encodeURIComponent(id)}?localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false`,
      300
    ),
    getCohort(),
    sparkline(id),
  ]);

  const md = d.market_data ?? {};
  const raw: Raw = {
    price: md.current_price?.usd ?? null,
    mcap: md.market_cap?.usd ?? null,
    vol: md.total_volume?.usd ?? null,
    circ: md.circulating_supply ?? null,
    total: md.total_supply ?? md.max_supply ?? null,
    athChg: md.ath_change_percentage?.usd ?? null,
    d7: md.price_change_percentage_7d ?? null,
    d30: md.price_change_percentage_30d ?? null,
  };

  const pegged = isPegged(raw);
  const scored = pegged ? null : rate(raw, cohort);
  const launched = d.genesis_date
    ? new Date(d.genesis_date).toLocaleDateString("en-US", { month: "short", year: "numeric" })
    : null;

  const a: Analysis = {
    id: d.id,
    name: d.name,
    symbol: d.symbol.toUpperCase(),
    image: d.image?.small ?? d.image?.large ?? null,
    price: raw.price,
    rank: d.market_cap_rank,
    marketCap: raw.mcap,
    percentile: scored?.percentile ?? null,
    tier: scored ? tierFor(scored.percentile) : null,
    pegged,
    signals: scored ? buildSignals(raw, scored.parts, d.market_cap_rank) : [],
    cohortSize: cohort.n,
    sparkline: spark,
    launched: launched && launched !== "Invalid Date" ? launched : null,
    asOf: new Date().toISOString(),
  };

  if (results.size > 200) results.delete(results.keys().next().value as string);
  results.set(id, { at: Date.now(), a });
  return a;
}
