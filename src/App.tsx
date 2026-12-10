import { lazy, Suspense, useEffect, useState } from "react";
import { birthdayConfig as C } from "./config";
import { store } from "./lib/quality";
import Hero from "./components/Hero";
import Journal from "./components/Journal";
import Sleepover from "./components/Sleepover";
import { Countdown, Invitation } from "./components/Invitation";
import Rsvp from "./components/Rsvp";
import Companion from "./components/Companion";
import { Bug } from "./components/Bits";

const Garden = lazy(() => import("./components/Garden"));
const Cake = lazy(() => import("./components/Cake"));

const LINKS = [["#journal", "Memories"], ["#garden", "Garden"], ["#sleepover", "Sleepover"], ["#cake", "Cake"], ["#invitation", "Invitation"], ["#rsvp", "RSVP"]];

export default function App() {
  /* A shared link (#invitation, #rsvp, …) or a returning visitor skips the intro. */
  const [skip] = useState(() => !!location.hash || !!store.get("ss-seen"));
  const [active, setActive] = useState("");
  const [unlocked, setUnlocked] = useState(skip);

  useEffect(() => {
    const mo = new MutationObserver(() => setUnlocked(!document.documentElement.classList.contains("locked")));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  useEffect(() => {
    if (!skip || !location.hash) return;
    const t = setTimeout(() => document.querySelector(location.hash)?.scrollIntoView(), 300);
    return () => clearTimeout(t);
  }, [skip]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive("#" + e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main > section[id]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <>
      <a className="skiplink" href="#invitation">Skip to the invitation</a>
      <header className={`nav ${unlocked ? "" : "hide"}`}>
        <a className="brand" href="#top"><Bug size={22} /><span>{C.theme}</span></a>
        <nav aria-label="Sections">
          {LINKS.map(([h, l]) => (
            <a key={h} href={h} className={active === h ? "on" : ""} aria-current={active === h ? "true" : undefined}>
              <Bug size={11} className="nav-bug" />{l}
            </a>
          ))}
        </nav>
      </header>
      <main>
        <Hero skipIntro={skip} />
        <Journal />
        <Suspense fallback={<div className="band lazy-gap" />}><Garden /></Suspense>
        <Sleepover />
        <Suspense fallback={<div className="band lazy-gap" />}><Cake /></Suspense>
        <Countdown />
        <Invitation />
        <Rsvp />
      </main>
      <footer className="foot">
        <Bug size={26} />
        <p>Made with love for {C.firstName}'s 13th.</p>
        <button className="link-btn" onClick={() => { store.set("ss-seen", null); location.hash = ""; location.reload(); }}>Replay the opening</button>
      </footer>
      <Companion active={unlocked} />
    </>
  );
}
