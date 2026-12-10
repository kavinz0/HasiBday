import { useCallback, useEffect, useRef, useState } from "react";
import { birthdayConfig as C, type Memory } from "../config";
import { reducedMotion } from "../lib/quality";
import { Bug, Sprig, SunflowerMark } from "./Bits";

const M: Memory[] = C.memories;
const tilt = (i: number) => [-4, 3, -2, 5, -3, 2, -5, 4][i % 8];

export default function Journal() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="journal" className="band journal">
      <div className="wrap">
        <header className="sec-head">
          <Bug className="head-bug" />
          <h2>13 years of being you</h2>
          <p>Every picture has a little story.</p>
        </header>
        {M.length === 0 ? <Empty /> : (
          <>
            {M.some((m) => m.cutout) && <Stickers onOpen={setOpen} />}
            <Board onOpen={setOpen} />
            {M.length >= 2 && <Wheel onOpen={setOpen} />}
          </>
        )}
      </div>
      {open !== null && <Lightbox index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
}

function Empty() {
  return (
    <div className="empty-journal">
      {[0, 1, 2].map((i) => (
        <figure key={i} className="polaroid blank" style={{ ["--r" as string]: `${tilt(i)}deg` }}>
          <div className="ph"><Sprig className="blank-sprig" /></div>
          <figcaption className="hand">Photo coming soon</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Polaroids: swipeable row on phones; on desktop they can be dragged around and tilt as they move. */
function Board({ onOpen }: { onOpen: (i: number) => void }) {
  const [pos, setPos] = useState(() => M.map(() => ({ x: 0, y: 0, r: 0 })));
  const drag = useRef<{ i: number; sx: number; sy: number; ox: number; oy: number; moved: number } | null>(null);
  const down = (i: number) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return; // touch scrolls and swipes instead
    drag.current = { i, sx: e.clientX, sy: e.clientY, ox: pos[i].x, oy: pos[i].y, moved: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
    setPos((p) => p.map((q, k) => (k === d.i ? { x: d.ox + dx, y: d.oy + dy, r: Math.max(-8, Math.min(8, (e.movementX || 0) * 0.6)) } : q)));
  };
  const up = (i: number) => () => {
    const d = drag.current;
    drag.current = null;
    setPos((p) => p.map((q, k) => (k === i ? { ...q, r: 0 } : q)));
    if (!d || d.moved < 6) onOpen(i);
  };
  return (
    <div className="board" role="list">
      {M.map((m, i) => (
        <figure key={m.src} role="listitem" className={`polaroid ${drag.current?.i === i ? "lifted" : ""}`} data-perch={m.ladybug ? "tr" : undefined}
          style={{ ["--r" as string]: `${tilt(i) + pos[i].r}deg`, translate: `${pos[i].x}px ${pos[i].y}px` }}
          onPointerDown={down(i)} onPointerMove={move} onPointerUp={up(i)}>
          <button className="ph" aria-label={`Open photo: ${m.caption}`} onClick={(e) => { if (e.detail === 0) onOpen(i); }}>
            <img src={m.src} alt={m.caption} loading="lazy" draggable={false} />
          </button>
          <figcaption><span className="hand">{m.caption}</span>{m.date && <small>{m.date}</small>}</figcaption>
          {m.ladybug && <Bug className="photo-bug" />}
        </figure>
      ))}
    </div>
  );
}

function Lightbox({ index, onIndex, onClose }: { index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const go = useCallback((d: number) => onIndex((index + d + M.length) % M.length), [index, onIndex]);
  const sx = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); if (e.key === "Escape") onClose(); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [go, onClose]);
  const m = M[index];
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={m.caption} onClick={onClose}
      onPointerDown={(e) => { sx.current = e.clientX; }}
      onPointerUp={(e) => { if (sx.current !== null && Math.abs(e.clientX - sx.current) > 50) { e.stopPropagation(); go(e.clientX < sx.current ? 1 : -1); } sx.current = null; }}>
      <figure className="lb-card" onClick={(e) => e.stopPropagation()}>
        <img src={m.src} alt={m.caption} draggable={false} />
        <figcaption><span className="hand">{m.caption}</span>{m.date && <small>{m.date}</small>}<span className="count">{index + 1} of {M.length}</span></figcaption>
      </figure>
      <div className="lb-nav" onClick={(e) => e.stopPropagation()}>
        <button className="round" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
        <button ref={closeRef} className="btn ghost light" onClick={onClose}>Close</button>
        <button className="round" onClick={() => go(1)} aria-label="Next photo">›</button>
      </div>
    </div>
  );
}

/** Circular memory wheel: drag around it, tap a stop or use the arrows; a ladybug walks the rim. */
function Wheel({ onOpen }: { onOpen: (i: number) => void }) {
  const n = M.length, step = 360 / n;
  const [sel, setSel] = useState(0);
  const [ang, setAng] = useState(0);
  const [head, setHead] = useState(90);
  const svg = useRef<SVGSVGElement>(null);
  const anim = useRef(0);
  const pt = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [200 + r * Math.sin(a), 200 - r * Math.cos(a)]; };
  const walkTo = (i: number) => {
    i = (i + n) % n;
    setSel(i);
    const target = i * step;
    setAng((from) => {
      const d = ((((target - from) % 360) + 540) % 360) - 180;
      setHead(d >= 0 ? 90 : -90);
      cancelAnimationFrame(anim.current);
      if (reducedMotion) return target;
      const t0 = performance.now(), dur = Math.min(900, 300 + Math.abs(d) * 4);
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / dur), e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
        setAng(from + d * e);
        if (p < 1) anim.current = requestAnimationFrame(tick);
      };
      anim.current = requestAnimationFrame(tick);
      return from;
    });
  };
  const angAt = (e: React.PointerEvent) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return ((Math.atan2(p.x - 200, 200 - p.y) * 180) / Math.PI + 360) % 360;
  };
  const dragging = useRef(false);
  const m = M[sel];
  const [bx, by] = pt(ang, 124);
  return (
    <div className="wheel-wrap" data-perch="tl">
      <div className="wheel-box">
        <svg ref={svg} viewBox="0 0 400 400" className="wheel" tabIndex={0} role="slider" aria-label="Memory wheel"
          aria-valuemin={1} aria-valuemax={n} aria-valuenow={sel + 1} aria-valuetext={m.caption}
          onKeyDown={(e) => { if (["ArrowRight", "ArrowDown"].includes(e.key)) { e.preventDefault(); walkTo(sel + 1); } if (["ArrowLeft", "ArrowUp"].includes(e.key)) { e.preventDefault(); walkTo(sel - 1); } }}
          onPointerDown={(e) => { if ((e.target as Element).closest(".stop")) return; dragging.current = true; (e.currentTarget as Element).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (!dragging.current) return; cancelAnimationFrame(anim.current); const a = angAt(e); setHead(a > ang ? 90 : -90); setAng(a); setSel(Math.round(a / step) % n); }}
          onPointerUp={() => { if (dragging.current) { dragging.current = false; walkTo(sel); } }}>
          <circle cx="200" cy="200" r="150" className="ring" />
          <circle cx="200" cy="200" r="58" className="hub" />
          <text x="200" y="198" className="num" textAnchor="middle">{sel + 1}</text>
          <text x="200" y="226" className="of" textAnchor="middle">of {n}</text>
          {M.map((mm, i) => {
            const [x, y] = pt(i * step, 150);
            return (
              <g key={mm.src} className={`stop ${i === sel ? "sel" : ""}`} onClick={() => walkTo(i)}>
                <circle className="hit" cx={x} cy={y} r="20" />
                <circle cx={x} cy={y} r={i === sel ? 10 : 7} />
              </g>
            );
          })}
          <g transform={`translate(${bx} ${by}) rotate(${ang + head})`}>
            <g transform="translate(-13 -13)"><Bug size={26} /></g>
          </g>
        </svg>
        <div className="wheel-btns">
          <button className="btn ghost" onClick={() => walkTo(sel - 1)}>Previous</button>
          <button className="btn ghost" onClick={() => walkTo(sel + 1)}>Next</button>
        </div>
      </div>
      <button className="wheel-preview" onClick={() => onOpen(sel)} aria-label={`Open photo: ${m.caption}`}>
        <img src={m.src} alt="" />
        <span className="hand">{m.caption}</span>
        {m.date && <small>{m.date}</small>}
      </button>
    </div>
  );
}

/**
 * Background-removed cut-outs floating like stickers. They bob gently, drift with the pointer
 * (nearer ones move more), can be dragged with a mouse, and open the full photo when tapped.
 */
function Stickers({ onOpen }: { onOpen: (i: number) => void }) {
  const items = M.map((m, i) => ({ m, i })).filter((x) => x.m.cutout).slice(0, 4);
  const field = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState<Record<number, { x: number; y: number }>>({});
  const drag = useRef<{ i: number; sx: number; sy: number; ox: number; oy: number; moved: number } | null>(null);
  const [top, setTop] = useState(-1);

  useEffect(() => {
    const el = field.current;
    if (!el || reducedMotion) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      el.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    };
    const scroll = () => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sy", ((r.top + r.height / 2 - innerHeight / 2) / innerHeight).toFixed(3));
    };
    el.addEventListener("pointermove", move);
    addEventListener("scroll", scroll, { passive: true });
    scroll();
    return () => { el.removeEventListener("pointermove", move); removeEventListener("scroll", scroll); };
  }, []);

  const down = (i: number) => (e: React.PointerEvent) => {
    setTop(i);
    if (e.pointerType === "touch") { drag.current = { i, sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, moved: 0 }; return; }
    const o = off[i] ?? { x: 0, y: 0 };
    drag.current = { i, sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, moved: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
    if (e.pointerType !== "touch") setOff((o) => ({ ...o, [d.i]: { x: d.ox + dx, y: d.oy + dy } }));
  };
  const up = (i: number) => () => {
    const d = drag.current;
    drag.current = null;
    if (d && d.moved < 8) onOpen(i);
  };

  return (
    <div className="stickers" ref={field}>
      <SunflowerMark className="st-sf a" /><SunflowerMark className="st-sf b" /><SunflowerMark className="st-sf c" />
      {items.map(({ m, i }, k) => (
        <button key={m.src} className={`sticker s${k} ${top === i ? "front" : ""} ${drag.current?.i === i ? "held" : ""}`}
          style={{ translate: off[i] ? `${off[i].x}px ${off[i].y}px` : undefined }}
          aria-label={`Open photo: ${m.caption}`} data-perch={k === 1 ? "tr" : undefined}
          onPointerDown={down(i)} onPointerMove={move} onPointerUp={up(i)} onPointerCancel={() => { drag.current = null; }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(i); } }}>
          <span className="st-float"><img src={m.cutout} alt="" draggable={false} /></span>
          <span className="hand st-cap">{m.caption}</span>
        </button>
      ))}
      <p className="st-hint hand">Tap a sticker to see the photo</p>
    </div>
  );
}
