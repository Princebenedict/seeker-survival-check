export type Parsed =
  | { kind: "id"; value: string }
  | { kind: "evm"; value: string }
  | { kind: "solana"; value: string }
  | { kind: "text"; value: string };

/**
 * Pulls a token reference out of whatever was pasted or shared:
 * a CoinGecko link, an EVM address, a Solana mint, or plain text.
 */
export function extractToken(raw: string): Parsed {
  const s = raw.trim();
  const cg = s.match(/coingecko\.com\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?coins\/([a-z0-9-]+)/i);
  if (cg) return { kind: "id", value: cg[1].toLowerCase() };
  const evm = s.match(/0x[a-fA-F0-9]{40}/);
  if (evm) return { kind: "evm", value: evm[0] };
  const sol = s.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/);
  if (sol) return { kind: "solana", value: sol[0] };
  return { kind: "text", value: s };
}
