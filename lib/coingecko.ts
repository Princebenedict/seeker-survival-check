import type { Hit } from "./types";

const plan = process.env.COINGECKO_PLAN === "pro" ? "pro" : "demo";
const BASE =
  plan === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const KEY = process.env.COINGECKO_API_KEY;

export class CGError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export async function cg<T>(path: string, revalidate = 300): Promise<T> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (KEY) headers[plan === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = KEY;
  const res = await fetch(BASE + path, { headers, next: { revalidate } });
  if (!res.ok) {
    throw new CGError(
      res.status,
      res.status === 429
        ? "CoinGecko is limiting requests right now. Wait a few seconds and try again."
        : res.status === 404
          ? "CoinGecko has no token matching that."
          : `CoinGecko returned an error (${res.status}).`
    );
  }
  return (await res.json()) as T;
}

type RawHit = {
  id: string;
  name: string;
  symbol: string;
  thumb?: string | null;
  market_cap_rank?: number | null;
};

const toHit = (c: RawHit): Hit => ({
  id: c.id,
  name: c.name,
  symbol: c.symbol,
  thumb: c.thumb ?? null,
  rank: c.market_cap_rank ?? null,
});

export async function searchCoins(q: string): Promise<Hit[]> {
  const d = await cg<{ coins: RawHit[] }>(`/search?query=${encodeURIComponent(q)}`, 600);
  return d.coins.slice(0, 8).map(toHit);
}

export async function trending(): Promise<Hit[]> {
  const d = await cg<{ coins: { item: RawHit }[] }>("/search/trending", 600);
  return d.coins.map((c) => toHit(c.item)).slice(0, 10);
}

const EVM_PLATFORMS = [
  "ethereum",
  "base",
  "binance-smart-chain",
  "arbitrum-one",
  "polygon-pos",
  "optimistic-ethereum",
];

/** Looks a contract address up on CoinGecko and returns the coin id. */
export async function resolveAddress(kind: "evm" | "solana", address: string): Promise<string> {
  const platforms = kind === "solana" ? ["solana"] : EVM_PLATFORMS;
  const addr = kind === "evm" ? address.toLowerCase() : address;
  const tries = platforms.map((p) =>
    cg<{ id: string }>(`/coins/${p}/contract/${addr}`, 3600).then((d) => d.id)
  );
  try {
    return await Promise.any(tries);
  } catch (e) {
    const errs = (e as AggregateError).errors as unknown[];
    const limited = errs.find((x) => x instanceof CGError && x.status === 429);
    if (limited) throw limited;
    throw new CGError(404, "That address is not listed on CoinGecko yet. Try the token name instead.");
  }
}
