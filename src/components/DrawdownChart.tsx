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
    <figure className="rounded-xl border border-line bg-paper p-4 sm:p-6">
      {/* The two numbers that matter, as text, so they stay readable on a phone. */}
      <div className="mb-4 flex flex-wrap gap-x-8 gap-y-1 font-body text-base text-ink-2">
        <p>
          Record: <b className="font-semibold tabular-nums text-brand-950">${RECORD.price.toLocaleString()}</b> on Jan 28
        </p>
        <p>
          Now: <b className="font-semibold tabular-nums text-brand-950">${last[1].toLocaleString()}</b>, {dd}% from the record
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Gold price from December 2025 to ${last[0]}: record $${RECORD.price.toLocaleString()} on January 28, 2026, now $${last[1].toLocaleString()}, ${dd}% from the record.`}>
        {[3500, 4000, 4500, 5000, 5500].map((v) => (
          <g key={v}>
            <line x1={l} x2={W - r} y1={y(v)} y2={y(v)} stroke="#E9EAEB" />
            <text x={l - 8} y={y(v) + 5} fill="#535862" fontSize="16" textAnchor="end" className="hidden sm:block">${v / 1000}k</text>
          </g>
        ))}
        <polygon points={`${l},${y(lo)} ${line} ${x(pts.length - 1)},${y(lo)}`} fill="#25364D" opacity="0.08" />
        <polyline points={line} fill="none" stroke="#25364D" strokeWidth="2.4" />
        <circle cx={x(recIdx)} cy={y(RECORD.price)} r="5" fill="#0E1A2B" />
        <text x={x(recIdx) + 10} y={y(RECORD.price) + 5} fill="#181D27" fontSize="16" className="hidden sm:block">Record</text>
        <circle cx={x(pts.length - 1)} cy={y(last[1])} r="5" fill="#0E1A2B" />
        <text x={x(pts.length - 1)} y={y(last[1]) + 26} fill="#181D27" fontSize="16" textAnchor="end" className="hidden sm:block">Now</text>
        {[[0, "Dec 2025"], [7, "Mar"], [13, "Jul"], [17, "Oct"]].map(([i, lab]) => (
          <text key={String(lab)} x={x(Number(i))} y={H - 6} fill="#535862" fontSize="16" textAnchor={i === 0 ? "start" : "middle"} className="hidden sm:block">{lab}</text>
        ))}
      </svg>
      <figcaption className="mt-3 font-body text-sm text-ink-2">
        Gold spot, US dollars per troy ounce, December 2025 to today. History: Royal Canadian Mint spot series. Latest point: our daily snapshot, {last[0]}.
      </figcaption>
    </figure>
  );
}
