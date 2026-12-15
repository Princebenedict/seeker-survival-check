"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Analysis } from "@/lib/types";
import { price, signed } from "@/lib/format";
import { saveRecent } from "@/lib/recent";
import { buzz, copyLink, shareCard } from "@/lib/share";
import { SurvivalGrid } from "./SurvivalGrid";
import { Sparkline } from "./Sparkline";

function useCountUp(target: number, ms = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(target);
    let raf = 0;
    const start = performance.now() + 120;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - start) / ms));
      setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

const Icon = {
  back: <path d="M15 5l-7 7 7 7" />,
  share: <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5" />,
  link: <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0010 18.7l1-1" />,
  chev: <path d="M6 9l6 6 6-6" />,
};

function Svg({ d }: { d: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

export function Result({ a }: { a: Analysis }) {
  const shown = useCountUp(a.percentile ?? 0);
  const [open, setOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    saveRecent({ id: a.id, name: a.name, symbol: a.symbol, image: a.image, percentile: a.percentile, tier: a.tier?.key ?? null, at: Date.now() });
    if (a.percentile !== null) {
      const t = setTimeout(() => buzz(18), 120 + a.percentile * 9 + 200);
      return () => clearTimeout(t);
    }
  }, [a]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const onShare = async () => {
    buzz();
    setBusy(true);
    try {
      const out = await shareCard(a);
      if (out === "downloaded") setToast("Card saved to your downloads");
    } catch {
      setToast("Could not build the card. Try again.");
    }
    setBusy(false);
  };

  const onCopy = async () => {
    buzz();
    try {
      await copyLink(a.id);
      setToast("Link copied");
    } catch {
      setToast("Copy was blocked by the browser");
    }
  };

  const move =
    a.sparkline.length > 9 && a.sparkline[0] > 0
      ? ((a.sparkline[a.sparkline.length - 1] - a.sparkline[0]) / a.sparkline[0]) * 100
      : null;

  return (
    <main className="shell res" data-tier={a.tier?.key}>
      <header className="rtop">
        <Link href="/" className="iconbtn" aria-label="Back to search" onClick={() => buzz(8)}>
          <Svg d={Icon.back} />
        </Link>
        <div className="who">
          {a.image ? <img src={a.image} alt="" width={36} height={36} /> : <span className="ph" />}
          <div style={{ minWidth: 0 }}>
            <b>{a.name}</b>
            <small>
              {a.symbol}
              {a.rank ? `  Rank ${a.rank}` : ""}
              {a.launched ? `  Since ${a.launched}` : ""}
            </small>
          </div>
        </div>
        <div className="px">{price(a.price)}</div>
      </header>

      {a.percentile !== null && a.tier ? (
        <section className="verdict">
          <span className="tier">
            <i className="dot" style={{ ["--c" as string]: "var(--tier)" }} />
            {a.tier.label}
          </span>
          <div className="score" aria-live="polite">
            <span className="num">{shown}</span>
            <span className="of">
              out of
              <br />
              100 tokens
              <br />
              outlasted
            </span>
          </div>
          <SurvivalGrid p={a.percentile} />
          <p className="legend">
            <span><i className="sw beh" />Tokens it outlasts</span>
            <span><i className="sw you" />This token</span>
            <span><i className="sw" />Ahead of it</span>
          </p>
          <p className="blurb">{a.tier.blurb}</p>
        </section>
      ) : (
        <section className="verdict">
          <h1 className="plain">{a.pegged ? "This looks like a pegged asset" : "Not enough data to rank this token"}</h1>
          <p className="blurb">
            {a.pegged
              ? "Pegged tokens are left out of the ranking. For these, how well the peg holds matters more than price survival."
              : "CoinGecko does not report enough market figures for this token yet, so any percentile would be a guess."}
          </p>
        </section>
      )}

      {a.sparkline.length > 9 && (
        <section className="card">
          <div className="between">
            <h2 className="h3">Last 90 days</h2>
            {move !== null && <b className="mv">{signed(move)}</b>}
          </div>
          <Sparkline values={a.sparkline} />
        </section>
      )}

      {a.signals.length > 0 && (
        <section>
          <h2 className="h2">Signals</h2>
          <ul className="sigs">
            {a.signals.map((s) => (
              <li key={s.key} className="sig" data-tone={s.tone} data-open={open === s.key}>
                <button
                  aria-expanded={open === s.key}
                  onClick={() => {
                    buzz(6);
                    setOpen(open === s.key ? null : s.key);
                  }}
                >
                  <i className="dot" />
                  <span className="lab">{s.label}</span>
                  <svg className="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    {Icon.chev}
                  </svg>
                  <span className="val">{s.value}</span>
                  <span className="rel">Better than {s.pct}%</span>
                </button>
                <div className="meter"><b style={{ ["--w" as string]: `${Math.max(3, s.pct)}%` }} /></div>
                <div className="more">
                  <div>
                    <p>{s.note}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="h2">Share card</h2>
        <img className="preview" src={`/api/card/${encodeURIComponent(a.id)}`} alt={`Share card for ${a.name}`} loading="lazy" />
        <p className="fine">
          Compared with {a.cohortSize.toLocaleString("en-US")} ranked tokens. Market data by{" "}
          <a href="https://www.coingecko.com" target="_blank" rel="noreferrer">CoinGecko</a>. A snapshot, not advice.
        </p>
      </section>

      <div className="actions">
        <button className="btn primary" onClick={onShare} disabled={busy}>
          <Svg d={Icon.share} />
          {busy ? "Building card" : "Share card"}
        </button>
        <button className="btn sec" onClick={onCopy}>
          <Svg d={Icon.link} />
          Copy link
        </button>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
