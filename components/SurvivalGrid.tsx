/**
 * 100 cells, one per 100 tokens in the comparison. Cells fill from the bottom left
 * up to the token's position, so the token's own cell lands last.
 */
export function SurvivalGrid({ p }: { p: number }) {
  const cells = [];
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const rank = (9 - row) * 10 + col;
      const cls = rank < p ? "beh" : rank === p ? "you" : "";
      cells.push(<i key={rank} className={cls} style={{ ["--d" as string]: `${rank * 9 + 120}ms` }} />);
    }
  }
  return (
    <div className="grid" role="img" aria-label={`Outlasts ${p} of every 100 tokens in the comparison`}>
      {cells}
    </div>
  );
}
