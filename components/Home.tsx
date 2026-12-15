"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Hit } from "@/lib/types";
import { extractToken } from "@/lib/input";
import { ago } from "@/lib/format";
import { clearRecent, readRecent, type RecentItem } from "@/lib/recent";
import { buzz } from "@/lib/share";
import { KEYS, LABELS, WEIGHTS } from "@/lib/survival";
import { Ring } from "./Ring";

type Tab = "check" | "recent" | "method";

const NAV: { id: Tab; label: string; d: React.ReactNode }[] = [
  { id: "check", label: "Check", d: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></> },
  { id: "recent", label: "Recent", d: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  { id: "method", label: "Method", d: <><path d="M5 20V10M12 20V4M19 20v-7" /></> },
];

function Logo({ hit }: { hit: Hit }) {
  return hit.thumb ? <img src={hit.thumb} alt="" width={36} height={36} /> : <span className="ph" />;
}

export function Home() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Tab>("check");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [trend, setTrend] = useState<Hit[]>([]);
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const open = (id: string) => {
    buzz();
    setBusy(true);
    router.push(`/t/${encodeURIComponent(id)}`);
  };

  const submit = async (text: string) => {
    setErr(null);
    const t = extractToken(text);
    if (!t.value) return;
    if (t.kind === "id") return open(t.value);
    setBusy(true);
    try {
      if (t.kind === "evm" || t.kind === "solana") {
        const r = await fetch(`/api/resolve?kind=${t.kind}&value=${encodeURIComponent(t.value)}`);
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        return open(j.id);
      }
      let list = hits;
      if (!list.length) {
        const r = await fetch(`/api/search?q=${encodeURIComponent(t.value)}`);
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        list = j.hits;
      }
      if (!list.length) throw new Error("No match. Try the full name, the ticker, or paste a contract address.");
      return open(list[0].id);
    } catch (e) {
      setErr((e as Error).message || "Something went wrong. Try again.");
      setBusy(false);
    }
  };

  // Trending tokens from CoinGecko. Hidden if the request fails.
  useEffect(() => {
    fetch("/api/trending")
      .then((r) => (r.ok ? r.json() : { hits: [] }))
      .then((j) => setTrend(j.hits ?? []))
      .catch(() => {});
  }, []);

  // Live suggestions while typing.
  useEffect(() => {
    const t = extractToken(q);
    if (t.kind !== "text" || t.value.length < 2) return setHits([]);
    const ctl = new AbortController();
    const h = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(t.value)}`, { signal: ctl.signal });
        const j = await r.json();
        setHits(r.ok ? j.hits : []);
      } catch {
        /* aborted */
      }
    }, 220);
    return () => {
      clearTimeout(h);
      ctl.abort();
    };
  }, [q]);

  // Android share sheet and installed app launches arrive as ?url=, ?text= or ?title=.
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const shared = [p.get("url"), p.get("text"), p.get("title"), p.get("q")].filter(Boolean).join(" ").trim();
    if (!shared) return;
    setQ(shared.slice(0, 200));
    if (extractToken(shared).kind !== "text") submit(shared);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab === "recent") setRecent(readRecent());
  }, [tab]);

  const paste = async () => {
    buzz();
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (!t) return setErr("Your clipboard is empty.");
      setQ(t.slice(0, 200));
      if (extractToken(t).kind !== "text") submit(t);
    } catch {
      inputRef.current?.focus();
      setErr("Clipboard access was blocked. Long press the field and choose paste.");
    }
  };

  return (
    <>
      <main className="shell">
        <div className="top">
          <svg className="mark" viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" rx="8" fill="#1A2142" />
            <circle cx="14" cy="14" r="7" fill="none" stroke="#2A3260" strokeWidth="3.5" />
            <circle cx="14" cy="14" r="7" fill="none" stroke="#5CE1C6" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="30 60" transform="rotate(-90 14 14)" />
          </svg>
          <span className="brand">Seeker Survival Check</span>
        </div>

        {tab === "check" && (
          <section className="pad">
            <h1>Is this token still standing?</h1>
            <p className="lede">
              Paste a name or contract address. See how it stacks up against the top 1,250 tokens on CoinGecko.
            </p>
            <div className="dots" aria-hidden="true">
              {Array.from({ length: 100 }, (_, i) => (
                <i key={i} className={i === 36 ? "me" : ""} />
              ))}
            </div>
            {trend.length > 0 && (
              <>
                <h2 className="h2">Trending on CoinGecko</h2>
                <div className="chips">
                  {trend.map((t) => (
                    <button key={t.id} className="chip" onClick={() => open(t.id)}>
                      <Logo hit={t} />
                      <span>{t.symbol.toUpperCase()}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <p className="fine">
              Market data by <a href="https://www.coingecko.com" target="_blank" rel="noreferrer">CoinGecko</a>. A snapshot of today, not advice.
            </p>
          </section>
        )}

        {tab === "recent" && (
          <section className="pad">
            <div className="between">
              <h1 className="h1s">Recent checks</h1>
              {recent.length > 0 && (
                <button
                  className="link"
                  onClick={() => {
                    clearRecent();
                    setRecent([]);
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            {recent.length === 0 ? (
              <p className="empty">Nothing checked yet. Your last 20 checks show up here, saved on this phone only.</p>
            ) : (
              <ul className="list">
                {recent.map((r) => (
                  <li key={r.id}>
                    <Link href={`/t/${encodeURIComponent(r.id)}`} className="row" onClick={() => buzz(8)}>
                      {r.image ? <img src={r.image} alt="" width={36} height={36} /> : <span className="ph" />}
                      <span className="grow">
                        <b>{r.name}</b>
                        <small>{r.symbol}  {ago(r.at)}</small>
                      </span>
                      <Ring p={r.percentile} tier={r.tier} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === "method" && (
          <section className="pad prose">
            <h1 className="h1s">How the score works</h1>
            <p>
              Survival here means how a token's current market health compares with the top 1,250 tokens on CoinGecko by market cap. Pegged assets are left out.
            </p>
            <p>Each token is ranked against that group on six signals. The blend is ranked again to give one percentile, from 1 to 99.</p>
            <ul className="weights">
              {KEYS.map((k) => (
                <li key={k}>
                  <span>{LABELS[k]}</span>
                  <b>{Math.round(WEIGHTS[k] * 100)}%</b>
                </li>
              ))}
            </ul>
            <p>
              A score of 73 means the token reads healthier than 73 of every 100 tokens it was compared with. It describes today's data. It does not predict price and it is not financial advice.
            </p>
            <p>
              Tokens missing a figure are scored on the signals CoinGecko does report, and tokens with fewer than three are not scored at all.
            </p>
          </section>
        )}
      </main>

      {tab === "check" && (
        <div className="dock">
          {hits.length > 0 && q.trim() && (
            <div className="sheet" role="listbox" aria-label="Matching tokens">
              {hits.map((h) => (
                <button key={h.id} className="row" role="option" aria-selected="false" onClick={() => open(h.id)}>
                  <Logo hit={h} />
                  <span className="grow">
                    <b>{h.name}</b>
                    <small>{h.symbol.toUpperCase()}{h.rank ? `  Rank ${h.rank}` : ""}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {err && <p className="err" role="alert">{err}</p>}
          <form
            className="field"
            onSubmit={(e) => {
              e.preventDefault();
              submit(q);
            }}
          >
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setErr(null);
              }}
              placeholder="Token name or address"
              aria-label="Token name or contract address"
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
            />
            {q ? (
              <button type="button" className="pill ghost" onClick={() => { setQ(""); setErr(null); inputRef.current?.focus(); }}>
                Clear
              </button>
            ) : (
              <button type="button" className="pill ghost" onClick={paste}>
                Paste
              </button>
            )}
            <button type="submit" className="pill go" disabled={busy || !q.trim()}>
              {busy ? "Opening" : "Check"}
            </button>
          </form>
        </div>
      )}

      <nav className="nav" aria-label="Sections">
        {NAV.map((n) => (
          <button
            key={n.id}
            aria-current={tab === n.id}
            onClick={() => {
              buzz(6);
              setTab(n.id);
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {n.d}
            </svg>
            {n.label}
          </button>
        ))}
      </nav>
    </>
  );
}
