import { useEffect, useRef, useState } from "react";
import { birthdayConfig as C } from "../config";
import { reducedMotion } from "../lib/quality";

/*
 * The ladybug that travels the page. It rests on elements marked [data-perch="tl|tr|bl|br"],
 * flies to a visible perch now and then, crawls when tapped (wings flick open), and after
 * five taps reveals the secret birthday message.
 */

const LOGO = "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><ellipse cx="16" cy="8" rx="5.5" ry="4" fill="#27251F"/><ellipse cx="16" cy="18.5" rx="11" ry="11.5" fill="#C94C48"/><path d="M16 8.5v21.5" stroke="#27251F" stroke-width="1.1"/><g fill="#27251F"><circle cx="11" cy="15" r="2.1"/><circle cx="21" cy="15" r="2.1"/><circle cx="10.6" cy="22.4" r="1.8"/><circle cx="21.4" cy="22.4" r="1.8"/></g></svg>`);
let SPR = { closed: LOGO, open: LOGO };
const listeners = new Set<() => void>();
export function setSprites(s: { closed: string; open: string }) { SPR = s; listeners.forEach((f) => f()); }

const LINES = [`Happy birthday, ${C.firstName}!`, "Thirteen looks good on you.", "See you at the sleepover!", "Tap me a few more times…", "Almost there…"];

export default function Companion({ active }: { active: boolean }) {
  const btn = useRef<HTMLButtonElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [bubble, setBubble] = useState<{ text: string; x: number; y: number } | null>(null);
  const [secret, setSecret] = useState(false);

  useEffect(() => {
    if (!active) return;
    const el = btn.current!, im = img.current!;
    const B = { x: -60, y: 160, a: 135, busy: false, perch: null as Element | null, next: performance.now() + 9000, taps: 0 };
    const sync = () => { im.src = B.busy ? SPR.open : SPR.closed; };
    listeners.add(sync);
    sync();
    const set = (x: number, y: number, a: number, sc = 1) => {
      Object.assign(B, { x, y, a });
      el.style.transform = `translate(${x - 26}px,${y - 26}px) rotate(${a}deg) scale(${sc})`;
    };
    const point = (p: Element) => {
      const r = p.getBoundingClientRect(), c = (p as HTMLElement).dataset.perch || "tr", o = 16;
      return [(c.includes("r") ? r.right - o : r.left + o) + scrollX, (c.includes("b") ? r.bottom - o : r.top + o) + scrollY];
    };
    const fly = (p: Element, instant = false) => {
      if (B.busy) return;
      const [tx, ty] = point(p);
      B.perch = p;
      if (reducedMotion || instant) { set(tx, ty, B.a); return; }
      let sx = B.x, sy = B.y;
      if (Math.abs(sy - (scrollY + innerHeight / 2)) > innerHeight * 1.6) { sx = tx < innerWidth / 2 ? innerWidth + 40 : -40; sy = scrollY + 90; }
      const dist = Math.hypot(tx - sx, ty - sy), dur = Math.min(2200, 700 + dist * 1.1);
      const mx = (sx + tx) / 2, my = Math.min(sy, ty) - Math.min(220, dist * 0.45);
      B.busy = true; im.src = SPR.open;
      const t0 = performance.now();
      let px = sx, py = sy;
      const step = (n: number) => {
        const q = Math.min(1, (n - t0) / dur), e = q < 0.5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2, u = 1 - e;
        const x = u * u * sx + 2 * u * e * mx + e * e * tx, y = u * u * sy + 2 * u * e * my + e * e * ty;
        const a = Math.hypot(x - px, y - py) > 0.3 ? (Math.atan2(y - py, x - px) * 180) / Math.PI + 90 : B.a;
        set(x, y, a, 1 + 0.35 * Math.sin(Math.PI * q));
        px = x; py = y;
        if (q < 1) requestAnimationFrame(step);
        else { B.busy = false; im.src = SPR.closed; set(tx, ty, B.a + (Math.random() * 60 - 30)); }
      };
      requestAnimationFrame(step);
    };
    const visiblePerches = () => [...document.querySelectorAll("[data-perch]")].filter((p) => {
      if (p === B.perch) return false;
      const r = p.getBoundingClientRect();
      return r.top > 90 && r.top < innerHeight - 80 && r.width > 0;
    });
    const tap = () => {
      if (B.busy) return;
      B.taps++;
      if (B.taps >= 5) { B.taps = 0; setSecret(true); return; }
      setBubble({ text: LINES[(B.taps - 1) % LINES.length], x: B.x, y: B.y });
      setTimeout(() => setBubble(null), 2600);
      if (reducedMotion) return;
      /* crawl a little with wings flicked open, then hop to a nearby surface */
      B.busy = true; im.src = SPR.open;
      setTimeout(() => { im.src = SPR.closed; }, 380);
      const a0 = B.a, rad = ((a0 - 90) * Math.PI) / 180, len = 40 + Math.random() * 30, sx = B.x, sy = B.y;
      const tx = Math.max(26, Math.min(document.documentElement.scrollWidth - 26, sx + Math.cos(rad) * len)), ty = sy + Math.sin(rad) * len;
      const t0 = performance.now();
      const step = (n: number) => {
        const q = Math.min(1, (n - t0) / 1300);
        set(sx + (tx - sx) * q, sy + (ty - sy) * q, a0 + Math.sin(q * Math.PI * 6) * 8);
        if (q < 1) requestAnimationFrame(step);
        else {
          B.busy = false;
          setTimeout(() => { const v = visiblePerches(); if (!B.busy) fly(v.length ? v[Math.floor(Math.random() * v.length)] : B.perch!); }, 2200);
        }
      };
      requestAnimationFrame(step);
    };
    el.addEventListener("click", tap);
    set(B.x, scrollY + 120, 135);
    el.style.display = "block";
    const first = document.querySelector("#top [data-perch]") || document.querySelector("[data-perch]");
    const t1 = setTimeout(() => first && fly(first), reducedMotion ? 0 : 400);
    const timer = setInterval(() => {
      if (document.hidden || B.busy || reducedMotion || performance.now() < B.next) return;
      B.next = performance.now() + 13000 + Math.random() * 9000;
      const v = visiblePerches();
      if (v.length) fly(v[Math.floor(Math.random() * v.length)]);
    }, 1000);
    const onNav = (e: Event) => {
      const a = (e.target as Element).closest('a[href^="#"]');
      if (!a) return;
      const sec = document.querySelector(a.getAttribute("href")!);
      setTimeout(() => { const p = sec?.querySelector("[data-perch]"); if (p) fly(p); }, reducedMotion ? 0 : 800);
    };
    document.addEventListener("click", onNav);
    const onResize = () => { if (B.perch && !B.busy) fly(B.perch, true); };
    addEventListener("resize", onResize);
    return () => { clearTimeout(t1); clearInterval(timer); el.removeEventListener("click", tap); document.removeEventListener("click", onNav); removeEventListener("resize", onResize); listeners.delete(sync); };
  }, [active]);

  return (
    <>
      <button ref={btn} className="companion" aria-label="Ladybug. Tap it." style={{ display: "none" }}>
        <img ref={img} alt="" />
      </button>
      {bubble && <div className="bubble" role="status" style={{ left: bubble.x, top: bubble.y - 64 }}>{bubble.text}</div>}
      {secret && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Secret message" onClick={() => setSecret(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <img src={SPR.open} alt="" className="modal-bug" />
            <h2>A secret, just for you</h2>
            <p>{C.secretMessage}</p>
            <button className="btn" autoFocus onClick={() => setSecret(false)}>Back to the party</button>
          </div>
        </div>
      )}
    </>
  );
}
