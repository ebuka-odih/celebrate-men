"use client";
import { useEffect, useRef, useState } from "react";

type Series = { name: string; colour: string; values: number[] };

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/* Line chart with series names at the line ends and a hover readout. */
export function LineChart({ labels, series, unit = "" }: { labels: string[]; series: Series[]; unit?: string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const narrow = w < 520;
  const m = { t: 16, r: narrow ? 16 : 104, b: 30, l: 36 };
  const iw = Math.max(0, w - m.l - m.r);
  const ih = Math.max(0, h - m.t - m.b);
  const max = Math.ceil(Math.max(...series.flatMap((s) => s.values)) / 10) * 10;
  const x = (i: number) => m.l + (iw * i) / (labels.length - 1);
  const y = (v: number) => m.t + ih - (ih * v) / max;
  const ticks = [0, max / 2, max];
  const step = narrow ? 4 : 2;

  return (
    <div className="chart" ref={ref}>
      {w > 0 && (
        <svg
          width={w}
          height={h}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left - m.l) / iw) * (labels.length - 1));
            setHover(i >= 0 && i < labels.length ? i : null);
          }}
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label={`Weekly views by chapter, ${labels[0]} to ${labels[labels.length - 1]}`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={m.l + iw} y1={y(t)} y2={y(t)} className="grid" />
              <text x={m.l - 8} y={y(t) + 4} textAnchor="end" className="ax">{t}{unit}</text>
            </g>
          ))}
          {labels.map((l, i) =>
            (i % step === 0 && i <= labels.length - 1 - step) || i === labels.length - 1 ? (
              <text key={l} x={x(i)} y={h - 8} textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"} className="ax">{l}</text>
            ) : null
          )}
          {series.map((s) => {
            const d = s.values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
            const last = s.values[s.values.length - 1];
            return (
              <g key={s.name}>
                <path d={`${d}L${x(s.values.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill={s.colour} opacity=".07" />
                <path d={d} fill="none" stroke={s.colour} strokeWidth="2.2" strokeLinejoin="round" />
                <circle cx={x(s.values.length - 1)} cy={y(last)} r="4" fill={s.colour} />
                {!narrow && (
                  <text x={x(s.values.length - 1) + 10} y={y(last) + 4} className="lbl" fill={s.colour}>
                    {s.name.replace("The ", "")} {last}{unit}
                  </text>
                )}
              </g>
            );
          })}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={m.t + ih} className="hl" />
              {series.map((s) => <circle key={s.name} cx={x(hover)} cy={y(s.values[hover])} r="4" fill={s.colour} stroke="#2a1013" strokeWidth="2" />)}
            </g>
          )}
        </svg>
      )}
      {hover !== null && (
        <div className="tip" style={{ left: Math.min(Math.max(x(hover) - 80, 0), w - 170), top: 0 }}>
          <b>Week of {labels[hover]}</b>
          {series.map((s) => (
            <span key={s.name}><i style={{ background: s.colour }} />{s.name}<em>{s.values[hover]}{unit}</em></span>
          ))}
        </div>
      )}
    </div>
  );
}

export function Spark({ values, colour = "#c9a35b" }: { values: number[]; colour?: string }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const min = Math.min(...values), max = Math.max(...values);
  const x = (i: number) => 2 + ((w - 4) * i) / (values.length - 1);
  const y = (v: number) => 4 + (h - 8) * (1 - (v - min) / (max - min || 1));
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
  return (
    <div className="spark" ref={ref}>
      {w > 0 && (
        <svg width={w} height={h} aria-hidden="true">
          <path d={`${d}L${x(values.length - 1)},${h}L${x(0)},${h}Z`} fill={colour} opacity=".12" />
          <path d={d} fill="none" stroke={colour} strokeWidth="2" />
        </svg>
      )}
    </div>
  );
}
