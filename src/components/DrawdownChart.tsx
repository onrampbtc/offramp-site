/*
  Gold, Dec 2025 → today: the 2026 record and the drawdown since.
  History: Royal Canadian Mint gold spot series (USD/oz), retrieved
  2026-12-20. The final point is today's spot from our own daily snapshot.
  Pure SVG, server-rendered, no client JS.
*/

export const GOLD_2026: [string, number][] = [
  ["2025-12-01", 4232], ["2025-12-31", 4314], ["2026-01-15", 4615], ["2026-01-28", 5399],
  ["2026-02-02", 4665], ["2026-02-27", 5277], ["2026-03-02", 5327], ["2026-03-26", 4379],
  ["2026-04-14", 4840], ["2026-04-30", 4622], ["2026-05-29", 4536], ["2026-06-10", 4073],
  ["2026-06-30", 4007], ["2026-07-16", 3970], ["2026-08-25", 4657], ["2026-09-15", 4293],
  ["2026-10-15", 4170], ["2026-10-30", 3875], ["2026-11-09", 4139], ["2026-11-20", 3532],
  ["2026-12-09", 3835], ["2026-12-18", 3657],
];
export const RECORD = { date: "2026-01-28", price: 5399 };

export function DrawdownChart({ spot, asOf }: { spot: number; asOf: string }) {
  const pts: [string, number][] = spot > 0 ? [...GOLD_2026, [asOf.slice(0, 10), Math.round(spot)]] : GOLD_2026;
  const W = 720, H = 300, l = 52, r = 16, t = 20, b = 30, lo = 3300, hi = 5600;
  const x = (i: number) => l + (i * (W - l - r)) / (pts.length - 1);
  const y = (v: number) => t + ((hi - v) * (H - t - b)) / (hi - lo);
  const line = pts.map((p, i) => `${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  const dd = Math.round((last[1] / RECORD.price - 1) * 1000) / 10;
  const recIdx = pts.findIndex((p) => p[0] === RECORD.date);
  return (
    <figure className="rounded-xl border border-line bg-panel p-4 sm:p-6">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Gold price from December 2025 to ${last[0]}: record $${RECORD.price.toLocaleString()} on January 28, 2026, now $${last[1].toLocaleString()}, ${dd}% from the record.`}>
        {[3500, 4000, 4500, 5000, 5500].map((v) => (
          <g key={v}>
            <line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="#2a3a2e" />
            <text x={l - 8} y={y(v) + 4} fill="#8d8674" fontSize="12" textAnchor="end" fontFamily="var(--font-dm-mono), monospace">${v / 1000}k</text>
          </g>
        ))}
        <polygon points={`${l},${y(lo)} ${line} ${x(pts.length - 1)},${y(lo)}`} fill="#c9a84c" opacity="0.12" />
        <polyline points={line} fill="none" stroke="#c9a84c" strokeWidth="2.2" />
        <circle cx={x(recIdx)} cy={y(RECORD.price)} r="4.5" fill="#f39f41" />
        <text x={x(recIdx) + 9} y={y(RECORD.price) + 4} fill="#eae5d6" fontSize="13">Record ${RECORD.price.toLocaleString()} · Jan 28</text>
        <circle cx={x(pts.length - 1)} cy={y(last[1])} r="4.5" fill="#f39f41" />
        <text x={x(pts.length - 1) - 8} y={y(last[1]) - 12} fill="#eae5d6" fontSize="13" textAnchor="end">${last[1].toLocaleString()} · {dd}%</text>
        {[[0, "Dec 2025"], [7, "Mar"], [13, "Jul"], [17, "Oct"]].map(([i, lab]) => (
          <text key={String(lab)} x={x(Number(i))} y={H - 8} fill="#8d8674" fontSize="12" textAnchor={i === 0 ? "start" : "middle"}>{lab}</text>
        ))}
      </svg>
      <figcaption className="mt-3 font-body text-xs text-panel-mut">
        Gold spot, US dollars per troy ounce. History: Royal Canadian Mint spot series. Latest point: our daily snapshot, {last[0]}.
      </figcaption>
    </figure>
  );
}
