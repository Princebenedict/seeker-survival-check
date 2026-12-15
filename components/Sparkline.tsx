export function Sparkline({ values }: { values: number[] }) {
  const W = 300;
  const H = 84;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 6 - ((v - min) / span) * (H - 12)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="spark" role="img" aria-label="Price over the last 90 days">
      <path d={`${d} L${W} ${H} L0 ${H} Z`} fill="var(--tier)" opacity="0.12" />
      <path d={d} pathLength={1} fill="none" stroke="var(--tier)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
