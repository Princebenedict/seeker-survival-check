export function Ring({ p, tier }: { p: number | null; tier: string | null }) {
  return (
    <svg viewBox="0 0 44 44" width="44" height="44" data-tier={tier ?? undefined} aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="none" stroke="#2A3260" strokeWidth="5" />
      {p !== null && (
        <circle
          cx="22"
          cy="22"
          r="18"
          fill="none"
          stroke="var(--tier)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${p * 1.131} 200`}
          transform="rotate(-90 22 22)"
        />
      )}
      <text x="22" y="26.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">
        {p ?? "-"}
      </text>
    </svg>
  );
}
