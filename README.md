# Seeker Survival Check

A phone-first token survival check for the CoinGecko Long Tail Hackathon, Seeker Mobile track.
Paste a token name, contract address, or CoinGecko link. Get one big percentile, six plain-language signals, and a share card.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and add a CoinGecko key if you have one (optional)
3. `npm run dev`
4. Open `http://localhost:3000` on your phone (same Wi-Fi, use your computer's local IP)

## Deploy

1. Push the folder to GitHub and import it in Vercel
2. Add `COINGECKO_API_KEY`, `COINGECKO_PLAN` and `NEXT_PUBLIC_SITE_URL` (your Vercel URL) as environment variables
3. Deploy, then open the URL in Chrome on the Seeker and choose Install app

Once installed, the app shows up in the Android share sheet. Share a CoinGecko link, a contract address, or a message containing one from any app and it opens already checking.

## How the score works

- Cohort: the top 1,250 tokens by CoinGecko market cap, pegged assets removed, refreshed every 15 minutes.
- Signals: distance from all-time high (20%), daily volume vs market cap (20%), market cap (20%), 30 day move (15%), share of supply released (15%), 7 day move (10%).
- Each signal is ranked against the cohort. The weighted blend is ranked again to give one percentile from 1 to 99.
- Missing figures are skipped and the weights renormalise. Fewer than three signals means the token is not scored.
- It is a snapshot of today's data, not a price prediction.

## Where things live

- `lib/survival.ts` scoring and plain-language signal notes
- `lib/analyze.ts` CoinGecko fetch, cohort cache, result assembly
- `lib/card.tsx` share card image (portrait for sharing, landscape for link previews)
- `components/Home.tsx` input dock, suggestions, trending, recent, method
- `components/Result.tsx` result screen and share actions

## CoinGecko endpoints used

`/coins/markets`, `/coins/{id}`, `/coins/{platform}/contract/{address}`, `/coins/{id}/market_chart`, `/search`, `/search/trending`.
The free demo plan is rate limited. A result needs 3 calls, and the cohort (5 calls) is cached, so a demo key is enough for judging.
