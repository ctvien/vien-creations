import { useEffect, useRef, useState } from 'react';
import { money, pct } from '../lib/format';

function useTooltip() {
  const wrapRef = useRef(null);
  const [tip, setTip] = useState(null);
  const show = (e, content) => {
    const r = wrapRef.current?.getBoundingClientRect();
    if (!r) return;
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, content, w: r.width });
  };
  const hide = () => setTip(null);
  // Draw at the real pixel width so text stays 11–12px on any screen.
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(300, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const node = tip ? (
    <div
      className="chart-tip"
      style={{
        left: Math.min(Math.max(tip.x, 70), tip.w - 70),
        top: tip.y,
      }}
      role="status"
    >
      {tip.content}
    </div>
  ) : null;
  return { wrapRef, show, hide, node, width };
}

/** Segmented bar: where every euro of the price goes. */
export function CostBar({ segments, total, profit }) {
  const { wrapRef, show, hide, node, width } = useTooltip();
  const W = width;
  const H = 36;
  const all = [...segments.filter((s) => s.value > 0.0001)];
  if (profit > 0) all.push({ key: 'profit', label: 'Profit', value: profit, color: 'var(--good)' });
  const sum = all.reduce((s, x) => s + x.value, 0) || 1;
  const gap = 2;
  let x = 0;
  return (
    <div className="chart-wrap" ref={wrapRef} onMouseLeave={hide}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Breakdown of net price into costs and profit">
        {all.map((s, i) => {
          const w = Math.max(0, (s.value / sum) * W - (i < all.length - 1 ? gap : 0));
          const rect = (
            <rect
              key={s.key}
              x={x}
              y={0}
              width={w}
              height={H}
              rx={i === 0 || i === all.length - 1 ? 4 : 0}
              fill={s.color}
              className={s.key === 'profit' ? 'seg-profit' : undefined}
              onMouseMove={(e) =>
                show(
                  e,
                  <>
                    <strong>{s.label}</strong>
                    <br />
                    {money(s.value)} · {pct((s.value / (total || sum)) * 100)}
                  </>
                )
              }
            />
          );
          x += (s.value / sum) * W;
          return rect;
        })}
      </svg>
      <ul className="legend">
        {all.map((s) => (
          <li key={s.key}>
            <span className="swatch" style={{ background: s.color }} />
            {s.label} <span className="muted">{money(s.value)}</span>
          </li>
        ))}
      </ul>
      {node}
    </div>
  );
}

const PAD = { l: 56, r: 16, t: 16, b: 34 };

function niceTicks(min, max, count = 5) {
  const span = max - min || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || raw;
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

/**
 * Profit per unit as a function of price, with the market's middle-50%
 * band shaded and your price / break-even marked.
 */
export function ProfitCurve({ points, yourPrice, breakEven, band, targetPrice }) {
  const { wrapRef, show, hide, node, width } = useTooltip();
  const [hoverX, setHoverX] = useState(null);
  const W = width;
  const H = 260;
  if (!points.length) return null;
  const xs = points.map((p) => p.price);
  const ys = points.map((p) => p.profit);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(0, ...ys);
  const yMax = Math.max(0, ...ys);
  const sx = (v) => PAD.l + ((v - xMin) / (xMax - xMin || 1)) * (W - PAD.l - PAD.r);
  const sy = (v) => PAD.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - PAD.t - PAD.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.price).toFixed(1)},${sy(p.profit).toFixed(1)}`).join('');

  const onMove = (e) => {
    const svg = e.currentTarget;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const price = xMin + ((px - PAD.l) / (W - PAD.l - PAD.r)) * (xMax - xMin);
    const nearest = points.reduce((a, b) => (Math.abs(b.price - price) < Math.abs(a.price - price) ? b : a));
    setHoverX(nearest);
    show(
      e,
      <>
        Price <strong>{money(nearest.price)}</strong>
        <br />
        Profit {money(nearest.profit)} · margin {pct(nearest.margin)}
      </>
    );
  };

  const inRange = (v) => Number.isFinite(v) && v >= xMin && v <= xMax;

  return (
    <div className="chart-wrap" ref={wrapRef}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Profit per unit at different prices"
        onMouseMove={onMove}
        onMouseLeave={() => {
          hide();
          setHoverX(null);
        }}
      >
        {band && Number.isFinite(band[0]) && band[1] >= xMin && band[0] <= xMax ? (
          <rect
            x={sx(Math.max(band[0], xMin))}
            y={PAD.t}
            width={Math.max(0, sx(Math.min(band[1], xMax)) - sx(Math.max(band[0], xMin)))}
            height={H - PAD.t - PAD.b}
            className="band"
          />
        ) : null}
        {niceTicks(yMin, yMax).map((t) => (
          <g key={`y${t}`}>
            <line x1={PAD.l} x2={W - PAD.r} y1={sy(t)} y2={sy(t)} className={t === 0 ? 'axis' : 'grid'} />
            <text x={PAD.l - 6} y={sy(t) + 4} textAnchor="end" className="tick">
              €{t}
            </text>
          </g>
        ))}
        {niceTicks(xMin, xMax, 6).map((t) => (
          <text key={`x${t}`} x={sx(t)} y={H - PAD.b + 16} textAnchor="middle" className="tick">
            €{t}
          </text>
        ))}
        <text x={W - PAD.r} y={H - 4} textAnchor="end" className="tick">
          price incl. VAT →
        </text>
        <path d={path} className="line" />
        {inRange(breakEven) && (
          <g>
            <line x1={sx(breakEven)} x2={sx(breakEven)} y1={PAD.t} y2={H - PAD.b} className="marker-line muted-line" />
            <text x={sx(breakEven) + 4} y={PAD.t + 12} className="marker-label">
              break-even
            </text>
          </g>
        )}
        {inRange(targetPrice) && (
          <g>
            <line x1={sx(targetPrice)} x2={sx(targetPrice)} y1={PAD.t} y2={H - PAD.b} className="marker-line muted-line" />
            <text x={sx(targetPrice) + 4} y={PAD.t + 26} className="marker-label">
              target
            </text>
          </g>
        )}
        {inRange(yourPrice) && (
          <g>
            <line x1={sx(yourPrice)} x2={sx(yourPrice)} y1={PAD.t} y2={H - PAD.b} className="marker-line you-line" />
            <text x={sx(yourPrice) + 4} y={H - PAD.b - 6} className="marker-label strong">
              your price
            </text>
          </g>
        )}
        {hoverX && <circle cx={sx(hoverX.price)} cy={sy(hoverX.profit)} r={5} className="hover-dot" />}
      </svg>
      {band && (
        <ul className="legend">
          <li>
            <span className="swatch swatch-band" /> Market middle 50% (P25–P75)
          </li>
        </ul>
      )}
      {node}
    </div>
  );
}

/** Each comparable as a dot on a price axis, with your price marked. */
export function MarketStrip({ items, st, yourPrice, breakEven }) {
  const { wrapRef, show, hide, node, width } = useTooltip();
  const W = width;
  const H = 150;
  const values = items.map((i) => i.norm).concat([yourPrice, breakEven]).filter(Number.isFinite);
  if (!values.length) return null;
  const lo = Math.min(...values) * 0.92;
  const hi = Math.max(...values) * 1.05;
  const sx = (v) => PAD.l + ((v - lo) / (hi - lo || 1)) * (W - PAD.l - PAD.r);
  const midY = 70;

  // Simple vertical jitter for overlapping dots (deterministic by order).
  const placed = [];
  const dots = [...items]
    .sort((a, b) => a.norm - b.norm)
    .map((it) => {
      const x = sx(it.norm);
      let y = midY;
      let k = 0;
      while (placed.some((p) => Math.abs(p.x - x) < 11 && Math.abs(p.y - y) < 11) && k < 8) {
        k += 1;
        y = midY + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 12;
      }
      placed.push({ x, y });
      return { ...it, x, y };
    });

  return (
    <div className="chart-wrap" ref={wrapRef} onMouseLeave={hide}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Competitor prices compared with your price">
        {st && (
          <rect x={sx(st.p25)} y={22} width={Math.max(2, sx(st.p75) - sx(st.p25))} height={96} className="band" />
        )}
        <line x1={PAD.l} x2={W - PAD.r} y1={120} y2={120} className="axis" />
        {niceTicks(lo, hi, 7).map((t) => (
          <text key={t} x={sx(t)} y={136} textAnchor="middle" className="tick">
            €{t}
          </text>
        ))}
        {st && (
          <g>
            <line x1={sx(st.median)} x2={sx(st.median)} y1={22} y2={118} className="marker-line muted-line" />
            <text x={sx(st.median)} y={16} textAnchor="middle" className="marker-label">
              median {money(st.median)}
            </text>
          </g>
        )}
        {Number.isFinite(breakEven) && (
          <g>
            <line x1={sx(breakEven)} x2={sx(breakEven)} y1={30} y2={118} className="marker-line danger-line" />
          </g>
        )}
        {dots.map((d) => (
          <g key={d.id}>
            <circle cx={d.x} cy={d.y} r={14} fill="transparent" onMouseMove={(e) => show(e, tipFor(d))} />
            <circle cx={d.x} cy={d.y} r={5} className="dot" pointerEvents="none" />
          </g>
        ))}
        {Number.isFinite(yourPrice) && (
          <g
            onMouseMove={(e) =>
              show(
                e,
                <>
                  <strong>Your price</strong>
                  <br />
                  {money(yourPrice)}
                </>
              )
            }
          >
            <line x1={sx(yourPrice)} x2={sx(yourPrice)} y1={22} y2={118} className="marker-line you-line" />
            <path
              d={`M${sx(yourPrice)},${midY - 9} l9,9 l-9,9 l-9,-9 z`}
              className="you-diamond"
            />
          </g>
        )}
      </svg>
      <ul className="legend">
        <li>
          <span className="swatch swatch-dot" /> Comparable product
        </li>
        <li>
          <span className="swatch swatch-you" /> Your price
        </li>
        <li>
          <span className="swatch swatch-band" /> Middle 50% of market
        </li>
        {Number.isFinite(breakEven) && (
          <li>
            <span className="swatch swatch-breakeven" /> Your break-even {money(breakEven)}
          </li>
        )}
      </ul>
      {node}
    </div>
  );
}

function tipFor(d) {
  return (
    <>
      <strong>{d.seller}</strong>
      <br />
      {d.title}
      <br />
      {money(d.norm)}
      {d.qty > 1 ? ` (normalised from ${d.qty} pcs)` : ''}
    </>
  );
}

/** Horizontal bars of net margin per product (one series, one colour). */
export function MarginBars({ rows }) {
  const { wrapRef, show, hide, node, width } = useTooltip();
  const W = width;
  const rowH = 30;
  const labelW = 210;
  const H = rows.length * rowH + 24;
  const max = Math.max(60, ...rows.map((r) => r.value));
  const min = Math.min(0, ...rows.map((r) => r.value));
  const sx = (v) => labelW + ((v - min) / (max - min || 1)) * (W - labelW - 50);
  return (
    <div className="chart-wrap" ref={wrapRef} onMouseLeave={hide}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Net margin per product">
        {[0, 20, 40, 60].filter((t) => t <= max).map((t) => (
          <g key={t}>
            <line x1={sx(t)} x2={sx(t)} y1={0} y2={H - 20} className={t === 0 ? 'axis' : 'grid'} />
            <text x={sx(t)} y={H - 6} textAnchor="middle" className="tick">
              {t}%
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = i * rowH + 6;
          const x0 = sx(Math.min(0, r.value));
          const w = Math.abs(sx(r.value) - sx(0));
          return (
            <g key={r.id} onMouseMove={(e) => show(e, <><strong>{r.label}</strong><br />Margin {pct(r.value)} · profit {money(r.profit)}/unit</>)}>
              <rect x={0} y={y - 4} width={W} height={rowH} fill="transparent" />
              <text x={labelW - 8} y={y + 13} textAnchor="end" className="tick label">
                {r.label.length > 30 ? `${r.label.slice(0, 29)}…` : r.label}
              </text>
              <rect x={x0} y={y} width={Math.max(1, w)} height={18} rx={4} className={r.value < 0 ? 'bar bar-neg' : 'bar'} />
              <text x={sx(Math.max(0, r.value)) + 6} y={y + 13} className="tick">
                {pct(r.value, 0)}
              </text>
            </g>
          );
        })}
      </svg>
      {node}
    </div>
  );
}
