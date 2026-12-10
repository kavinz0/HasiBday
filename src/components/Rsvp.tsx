import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { birthdayConfig as C } from "../config";
import { shortDate } from "../lib/event";
import { reducedMotion, store } from "../lib/quality";
import { Bug, SunflowerMark } from "./Bits";

type Stage = "envelope" | "form" | "sending" | "yes" | "no";
type Saved = { name: string; attending: "yes" | "no" };

export default function Rsvp() {
  const saved = store.get<Saved>("ss-rsvp");
  const [stage, setStage] = useState<Stage>(saved ? saved.attending : "envelope");
  const [name, setName] = useState(saved?.name ?? "");
  const [attending, setAttending] = useState<"yes" | "no" | "">("");
  const [count, setCount] = useState(1);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ name?: string; attending?: string; submit?: string }>({});
  const [devNote, setDevNote] = useState(false);
  const env = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const hp = useRef<HTMLInputElement>(null);

  const open = () => {
    if (reducedMotion) { setStage("form"); return; }
    const el = env.current!;
    gsap.timeline({ onComplete: () => setStage("form") })
      .to(el.querySelector(".seal"), { scale: 0.6, opacity: 0, duration: 0.35, ease: "back.in" })
      .to(el.querySelector(".flap"), { rotateX: 180, duration: 0.7, ease: "power2.inOut" }, "-=0.05")
      .to(el.querySelector(".letter"), { yPercent: -46, duration: 0.8, ease: "power3.out" }, "-=0.2")
      .to(el, { scale: 1.06, opacity: 0, duration: 0.45, ease: "power2.in" }, "+=0.15");
  };

  useEffect(() => {
    if (stage === "form") formRef.current?.querySelector<HTMLInputElement>("#g-name")?.focus({ preventScroll: true });
    if (stage === "form" || stage === "yes" || stage === "no") document.getElementById("rsvp")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [stage]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errors = {};
    if (!name.trim()) er.name = "We'd love to know who's coming. Add your name.";
    if (!attending) er.attending = "Pick one so we can save you a spot (or send you sunflower love).";
    setErrors(er);
    if (er.name || er.attending) return;
    setStage("sending");
    const body = {
      name: name.trim().slice(0, 80), attending,
      attendees: attending === "yes" && C.rsvp.allowPlusOnes ? count : attending === "yes" ? 1 : 0,
      message: message.trim().slice(0, 500), website: hp.current?.value ?? "",
    };
    try {
      const res = await fetch(C.rsvp.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(String(res.status));
    } catch (err) {
      /* Local development without the API: keep the reply in this browser and say so. Never in production. */
      if (import.meta.env.DEV) {
        const list = store.get<unknown[]>("ss-dev-rsvps") ?? [];
        store.set("ss-dev-rsvps", [...list, { ...body, at: new Date().toISOString() }]);
        setDevNote(true);
      } else {
        setStage("form");
        setErrors({ submit: "We couldn't save your RSVP just now. Check your connection and try again." });
        return;
      }
    }
    store.set("ss-rsvp", { name: body.name, attending });
    setStage(attending as "yes" | "no");
  };

  const again = () => { store.set("ss-rsvp", null); setAttending(""); setStage("form"); };

  return (
    <section id="rsvp" className={`band rsvp stage-${stage}`}>
      <div className="wrap">
        {stage === "envelope" && (
          <div className="env-scene">
            <p className="env-line">Your presence would make the night extra special.</p>
            <div className="envelope" ref={env}>
              <div className="env-back" />
              <div className="letter"><SunflowerMark className="letter-sf" /><span className="hand">For you</span></div>
              <div className="env-front"><SunflowerMark className="env-sf" /></div>
              <div className="flap" />
              <div className="seal" aria-hidden="true"><Bug size={30} /></div>
            </div>
            <button className="btn gold" onClick={open}>Open your invitation</button>
          </div>
        )}

        {(stage === "form" || stage === "sending") && (
          <form className="rsvp-card" ref={formRef} onSubmit={submit} noValidate data-perch="tl">
            <h2>So… are you coming?</h2>
            <p className="sub">We're saving a little spot for you.</p>
            <div className={`field ${errors.name ? "bad" : ""}`}>
              <label htmlFor="g-name">Your name</label>
              <input id="g-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} aria-invalid={!!errors.name} aria-describedby="e-name" />
              <span className="err" id="e-name">{errors.name}</span>
            </div>
            <fieldset className={`field choices ${errors.attending ? "bad" : ""}`} aria-describedby="e-att">
              <legend>Will you be joining us?</legend>
              {([["yes", "Yes! Count me in!"], ["no", "So sad, I can't make it."]] as const).map(([v, l]) => (
                <label key={v} className={`choice ${attending === v ? "on" : ""}`}>
                  <input type="radio" name="attending" value={v} checked={attending === v} onChange={() => setAttending(v)} />
                  <span className="choice-bug" aria-hidden="true"><Bug size={22} /></span>
                  <span>{l}</span>
                </label>
              ))}
              <span className="err" id="e-att">{errors.attending}</span>
            </fieldset>
            {attending === "yes" && C.rsvp.allowPlusOnes && (
              <div className="field">
                <label htmlFor="g-count">How many people are coming, including you?</label>
                <div className="stepper">
                  <button type="button" onClick={() => setCount((c) => Math.max(1, c - 1))} aria-label="One fewer">−</button>
                  <output id="g-count" aria-live="polite">{count}</output>
                  <button type="button" onClick={() => setCount((c) => Math.min(C.rsvp.maxAttendees, c + 1))} aria-label="One more">+</button>
                </div>
              </div>
            )}
            <div className="field">
              <label htmlFor="g-msg">A message for {C.firstName} <span className="opt">(optional)</span></label>
              <textarea id="g-msg" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} rows={3} />
            </div>
            <input ref={hp} className="hp" tabIndex={-1} autoComplete="off" name="website" aria-hidden="true" />
            <button className="btn gold send" type="submit" disabled={stage === "sending"}>{stage === "sending" ? "Sending…" : "Send my RSVP"}</button>
            <p className="err" role="alert">{errors.submit}</p>
            <p className="privacy">Only {C.firstName}'s family can see replies.</p>
          </form>
        )}

        {stage === "yes" && (
          <div className="done yes" role="status">
            <div className="bloom"><SunflowerMark className="bloom-sf" petals={22} /><Bug className="bloom-bug" size={34} /></div>
            <h2>It's going to be a night to remember!</h2>
            <p className="big">You're on the guest list{name ? `, ${name}` : ""}.</p>
            <p>Can't wait to celebrate with you! See you on {shortDate}!</p>
            {devNote && <p className="dev">Development mode: saved in this browser only, not sent.</p>}
            <button className="link-btn" onClick={again}>Change my RSVP</button>
          </div>
        )}
        {stage === "no" && (
          <div className="done no" role="status">
            <div className="bloom soft"><SunflowerMark className="bloom-sf" petals={14} /><Bug className="bloom-bug" size={30} /></div>
            <h2>You'll be missed!</h2>
            <p className="big">Thank you for letting us know{name ? `, ${name}` : ""}.</p>
            <p>Sending you lots of sunflower love.</p>
            {devNote && <p className="dev">Development mode: saved in this browser only, not sent.</p>}
            <button className="link-btn" onClick={again}>Change my RSVP</button>
          </div>
        )}
      </div>
    </section>
  );
}
