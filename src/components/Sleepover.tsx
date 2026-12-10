import { useState } from "react";
import { birthdayConfig as C } from "../config";
import { Bug } from "./Bits";

type Spot = "gift" | "pillow" | "sunflower" | null;

/** A cozy illustrated bedroom. The light switch turns sunset into night; the gift, pillow and sunflower hide notes. */
export default function Sleepover() {
  const [night, setNight] = useState(false);
  const [note, setNote] = useState<Spot>(null);
  const text = note ? C.sleepover[note] : "";
  const tap = (s: Exclude<Spot, null>) => () => setNote((n) => (n === s ? null : s));
  const key = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } };
  const hot = (s: Exclude<Spot, null>, label: string) => ({
    role: "button", tabIndex: 0, "aria-label": label, "aria-pressed": note === s, className: `hot ${note === s ? "on" : ""}`,
    onClick: tap(s), onKeyDown: key(tap(s)),
  });
  return (
    <section id="sleepover" className={`band sleep ${night ? "night" : ""}`}>
      <div className="wrap">
        <header className="sec-head">
          <Bug className="head-bug" />
          <h2>One night, endless memories.</h2>
          <p>Movies, snacks, sunflowers and far too little sleep. Tap around the room.</p>
        </header>
        <div className="room" data-perch="tr">
          <svg viewBox="0 0 900 520" className="room-svg" aria-label="Illustrated bedroom set up for the sleepover">
            <defs>
              <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="sky1" /><stop offset="1" className="sky2" />
              </linearGradient>
              <radialGradient id="lamp"><stop offset="0" stopColor="#ffd98a" stopOpacity=".9" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
              <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3" fill="#C94C48" opacity=".55" /><circle cx="19" cy="19" r="2" fill="#E8BE4D" /></pattern>
            </defs>
            <rect width="900" height="520" className="wall" />
            <rect y="420" width="900" height="100" className="floor" />
            {/* window */}
            <rect x="560" y="50" width="230" height="190" rx="6" fill="url(#sky)" />
            <circle className="sunball" cx="700" cy="200" r="30" />
            <g className="stars">{[[590, 80], [640, 120], [720, 70], [760, 130], [610, 170], [690, 105]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1.6 : 2.2} fill="#fff7dc" />)}</g>
            <path d="M675 50v190M560 145h230" stroke="#fffaf0" strokeWidth="8" />
            <rect x="560" y="50" width="230" height="190" rx="6" fill="none" stroke="#fffaf0" strokeWidth="10" />
            {/* fairy lights */}
            <path d="M30 40Q230 110 450 50T880 40" fill="none" stroke="#6b604b" strokeWidth="1.5" />
            <g className="fairy">{Array.from({ length: 16 }, (_, i) => { const x = 40 + i * 54, y = 40 + Math.sin((i / 15) * Math.PI * 2) * -18 + 30 * Math.sin((i / 15) * Math.PI) * 0.6; return <circle key={i} cx={x} cy={y + 8} r="6" />; })}</g>
            {/* balloons */}
            <g className="balloons">
              <path d="M120 230C125 300 110 340 130 420" stroke="#8a7d66" fill="none" /><ellipse cx="118" cy="190" rx="34" ry="42" fill="#E8BE4D" />
              <path d="M175 250C178 320 160 360 170 420" stroke="#8a7d66" fill="none" /><ellipse cx="172" cy="212" rx="30" ry="38" fill="#EAC9C6" />
              <path d="M75 260C80 330 70 370 90 420" stroke="#8a7d66" fill="none" /><ellipse cx="74" cy="226" rx="28" ry="35" fill="#fffaf0" stroke="#e5dccb" />
            </g>
            {/* bed */}
            <rect x="250" y="250" width="420" height="34" rx="12" fill="#c9ab83" />
            <rect x="260" y="300" width="400" height="120" rx="16" fill="#fbf6ec" />
            <path d="M260 330q200-30 400 0v80q0 14-14 14H274q-14 0-14-14z" fill="url(#dots)" className="blanket" />
            <path d="M260 330q200-30 400 0v80q0 14-14 14H274q-14 0-14-14z" fill="#EAC9C6" opacity=".55" />
            <g {...hot("pillow", "Decorative pillow. Tap for a note")}>
              <rect x="290" y="268" width="120" height="58" rx="26" fill="#E8BE4D" />
              <circle cx="350" cy="297" r="12" fill="#C94C48" /><circle cx="345" cy="292" r="2.6" fill="#27251F" /><circle cx="355" cy="301" r="2.2" fill="#27251F" />
            </g>
            <rect x="420" y="272" width="110" height="52" rx="24" fill="#fffaf0" stroke="#eadfcd" />
            {/* nightstand with sunflowers */}
            <rect x="700" y="330" width="120" height="90" rx="6" fill="#d7bf9a" />
            <g {...hot("sunflower", "Sunflowers in a vase. Tap for a birthday wish")}>
              <path d="M738 330h44l-6-42h-32z" fill="#cfd8c6" />
              {[[745, 250], [770, 236], [790, 258]].map(([x, y], i) => (
                <g key={i}>
                  <path d={`M760 290L${x} ${y}`} stroke="#536348" strokeWidth="3" />
                  {Array.from({ length: 12 }, (_, k) => <ellipse key={k} cx={x} cy={y - 11} rx="4" ry="9" fill={k % 2 ? "#E8BE4D" : "#D9A832"} transform={`rotate(${k * 30} ${x} ${y})`} />)}
                  <circle cx={x} cy={y} r="7" fill="#4a2c12" />
                </g>
              ))}
            </g>
            {/* gift */}
            <g {...hot("gift", "Gift box. Tap to open")}>
              <rect x="40" y="350" width="90" height="70" rx="4" fill="#C94C48" />
              <rect x="32" y="336" width="106" height="20" rx="3" fill="#A93635" className="lid" />
              <rect x="78" y="336" width="14" height="84" fill="#E8BE4D" />
              <path d="M85 336c-20-26-36-8-20 0M85 336c20-26 36-8 20 0" stroke="#E8BE4D" strokeWidth="6" fill="none" />
            </g>
            <ellipse className="lampglow" cx="450" cy="300" rx="420" ry="260" fill="url(#lamp)" />
            <rect className="dim" width="900" height="520" />
          </svg>
          <button className={`switch ${night ? "off" : ""}`} onClick={() => setNight((n) => !n)} aria-pressed={night}>
            <span className="plate"><i /></span>
            {night ? "Turn the lights on" : "Turn the lights off"}
          </button>
          {note && (
            <div className="room-note" role="status">
              <p className="hand">{text}</p>
              <button className="close-x" onClick={() => setNote(null)} aria-label="Close note">×</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
