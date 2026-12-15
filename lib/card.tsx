import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { Analysis } from "./types";

const TIER_COLOR = { lasting: "#5CE1C6", steady: "#8FA2FF", shaky: "#FFC857", fading: "#FF7A85" } as const;

async function fonts() {
  const [regular, bold] = await Promise.all([
    readFile(path.join(process.cwd(), "assets", "sora-400.woff")),
    readFile(path.join(process.cwd(), "assets", "sora-700.woff")),
  ]);
  return [
    { name: "Sora", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Sora", data: bold, weight: 700 as const, style: "normal" as const },
  ];
}

function Grid({ p, color, cell, gap }: { p: number; color: string; cell: number; gap: number }) {
  const rows = [];
  for (let row = 0; row < 10; row++) {
    const cells = [];
    for (let col = 0; col < 10; col++) {
      const rank = (9 - row) * 10 + col; // 0 is bottom left, 99 is top right
      const behind = rank < p;
      const you = rank === p;
      cells.push(
        <div
          key={col}
          style={{
            width: cell,
            height: cell,
            borderRadius: cell * 0.2,
            marginRight: col < 9 ? gap : 0,
            background: you ? "#EDF0FF" : behind ? color : "transparent",
            border: `${Math.max(2, cell * 0.04)}px solid ${you ? "#EDF0FF" : behind ? color : "#2A3260"}`,
            boxShadow: you ? `0 0 0 ${gap}px ${color}88` : "none",
          }}
        />
      );
    }
    rows.push(
      <div key={row} style={{ display: "flex", marginBottom: row < 9 ? gap : 0 }}>
        {cells}
      </div>
    );
  }
  return <div style={{ display: "flex", flexDirection: "column" }}>{rows}</div>;
}

export async function renderCard(a: Analysis, landscape: boolean): Promise<ImageResponse> {
  const W = landscape ? 1200 : 1080;
  const H = landscape ? 630 : 1350;
  const p = a.percentile;
  const color = a.tier ? TIER_COLOR[a.tier.key] : "#8FA2FF";
  const date = new Date(a.asOf).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

  const head = (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: landscape ? 28 : 34, color: "#9AA3CC" }}>Seeker Survival Check</div>
      <div style={{ display: "flex", alignItems: "baseline", marginTop: landscape ? 18 : 24 }}>
        <div style={{ display: "flex", fontSize: landscape ? 54 : 76, fontWeight: 700, color: "#EDF0FF" }}>
          {a.name.length > 18 ? a.name.slice(0, 17) + "." : a.name}
        </div>
        <div style={{ display: "flex", fontSize: landscape ? 28 : 38, color: "#9AA3CC", marginLeft: 18 }}>{a.symbol}</div>
      </div>
    </div>
  );

  const verdict =
    p !== null && a.tier ? (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: landscape ? 220 : 250,
            lineHeight: 0.9,
            fontWeight: 700,
            color,
            letterSpacing: -12,
          }}
        >
          {p}
        </div>
        <div style={{ display: "flex", fontSize: landscape ? 30 : 42, color: "#EDF0FF", marginTop: 14 }}>
          {`Outlasts ${p} of every 100 tokens`}
        </div>
        <div style={{ display: "flex", fontSize: landscape ? 26 : 36, color, fontWeight: 700, marginTop: 12 }}>
          {a.tier.label}
        </div>
      </div>
    ) : (
      <div style={{ display: "flex", fontSize: landscape ? 36 : 52, color: "#EDF0FF", maxWidth: 800 }}>
        {a.pegged ? "Pegged asset. Survival ranking does not apply." : "Not enough market data to rank this token."}
      </div>
    );

  const foot = (
    <div style={{ display: "flex", fontSize: landscape ? 22 : 28, color: "#6C759F" }}>
      {`Market data by CoinGecko, ${date}`}
    </div>
  );

  const grid =
    p !== null ? (
      <Grid p={p} color={color} cell={landscape ? 40 : 58} gap={landscape ? 6 : 8} />
    ) : null;

  const body = landscape ? (
    <div style={{ display: "flex", flex: 1, justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
        {head}
        {verdict}
        {foot}
      </div>
      {grid}
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
      {head}
      {verdict}
      {grid && <div style={{ display: "flex" }}>{grid}</div>}
      {foot}
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: landscape ? 56 : 68,
          background: "#0B0E1B",
          fontFamily: "Sora",
        }}
      >
        {body}
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: await fonts(),
      headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
    }
  );
}
