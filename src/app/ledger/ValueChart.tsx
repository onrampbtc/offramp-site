"use client";

import { useMemo, useState } from "react";
import { day, usd } from "./format";

/*
  Value over time: the total gold content of the person's pieces at each
  day's recorded gold price. Plain SVG, no chart library. It draws the past
  only: no trend line, no projection.
*/

const RANGES = [
  { key: "30", label: "30D", days: 30 },
  { key: "90", label: "90D", days: 90 },
  { key: "all", label: "All", days: 0 },
] as const;

const W = 640;
const H = 170;
const PAD = { top: 10, right: 8, bottom: 10, left: 8 };

export function ValueChart({ series }: { series: { d: string; v: number }[] }) {
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("90");

  const pts = useMemo(() => {
    const n = RANGES.find((r) => r.key === range)?.days ?? 0;
    return n > 0 ? series.slice(-n) : series;
  }, [series, range]);

  if (series.length < 2) {
    return (
      <div className="lg-chart">
        <p className="lg-cap">The line appears once there are two days of gold prices to draw.</p>
      </div>
    );
  }

  const lo = Math.min(...pts.map((p) => p.v));
  const hi = Math.max(...pts.map((p) => p.v));
  const span = hi - lo || 1;
  const x = (i: number) => PAD.left + (i / Math.max(pts.length - 1, 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - lo) / span) * (H - PAD.top - PAD.bottom);
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const first = pts[0];
  const last = pts[pts.length - 1];

  return (
    <div className="lg-chart">
      <div className="lg-chart-top">
        <p>Value over time</p>
        <div className="lg-seg" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r.key} type="button" aria-pressed={range === r.key} onClick={() => setRange(r.key)}>
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Gold content of your pieces from ${day(first.d, true)} to ${day(last.d, true)}: ${usd(first.v)} then, ${usd(last.v)} now. Lowest ${usd(lo)}, highest ${usd(hi)}.`}
      >
        <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(hi)} y2={y(hi)} />
        <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(lo)} y2={y(lo)} />
        <path className="line" d={path} />
        <circle className="dot" cx={x(pts.length - 1)} cy={y(last.v)} r={4.5} />
      </svg>
      <div className="lg-ax" aria-hidden="true">
        <span>{day(first.d, true)}</span>
        <span>{day(last.d, true)}</span>
      </div>
      <p className="lg-cap">
        High {usd(hi)}, low {usd(lo)} in this range. Your pieces as they are now, at each day&apos;s recorded gold
        price. It shows the past only. Source: Offramp&apos;s daily gold price record.
      </p>
    </div>
  );
}
