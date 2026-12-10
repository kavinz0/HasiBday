import { useEffect, useState } from "react";
import { birthdayConfig as C } from "../config";
import { msUntilStart, startDateLabel, startTimeLabel, departureLabel, directionsUrl, downloadIcs } from "../lib/event";
import { Bug, SunflowerMark, Sprig } from "./Bits";

export function Countdown() {
  const [ms, setMs] = useState(msUntilStart());
  useEffect(() => {
    if (ms === 0) return;
    const t = setInterval(() => setMs(msUntilStart()), 1000);
    return () => clearInterval(t);
  }, [ms === 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = Math.floor(ms / 1000);
  const parts = [["Days", Math.floor(s / 86400)], ["Hours", Math.floor(s / 3600) % 24], ["Minutes", Math.floor(s / 60) % 60], ["Seconds", s % 60]] as const;
  return (
    <section id="countdown" className="band countdown" aria-label="Countdown to the party">
      <div className="wrap">
        {ms === 0 ? (
          <h2 className="now">The slumber party starts now!</h2>
        ) : (
          <>
            <p className="hand cd-label">Until the sleepover begins</p>
            <div className="cd" role="timer" aria-live="off">
              {parts.map(([l, v]) => (
                <div key={l} className="cd-cell"><span className="cd-num">{String(v).padStart(2, "0")}</span><span className="cd-l">{l}</span></div>
              ))}
            </div>
            <p className="cd-when">{startDateLabel} at {startTimeLabel}, Arizona time</p>
          </>
        )}
      </div>
    </section>
  );
}

export function Invitation() {
  const [copied, setCopied] = useState("");
  const share = async () => {
    const url = `${location.origin}/#invitation`;
    const data = { title: `${C.firstName}'s 13th birthday`, text: `You're invited to ${C.firstName}'s 13th birthday slumber party!`, url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
    } catch (e) { if ((e as Error).name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); setCopied("Link copied. Paste it anywhere to share."); }
    catch { setCopied(`Copy this link: ${url}`); }
    setTimeout(() => setCopied(""), 5000);
  };
  return (
    <section id="invitation" className="band invite">
      <div className="wrap">
        <article className="card" data-perch="tr">
          <Sprig className="corner a" /><Sprig className="corner b" />
          <SunflowerMark className="card-sf" />
          <h2>You're invited!</h2>
          <p className="sub">Join us for {C.firstName}'s 13th birthday slumber party.</p>
          <dl>
            <div><dt>Birthday girl</dt><dd>{C.birthdayGirl}</dd></div>
            <div><dt>Celebration</dt><dd>13th Birthday Slumber Party</dd></div>
            <div><dt>Date</dt><dd><span className="with-bug"><Bug size={18} />{startDateLabel}</span></dd></div>
            <div className="two">
              <div><dt>Arrival</dt><dd>{startTimeLabel}</dd></div>
              <div><dt>Departure</dt><dd>{departureLabel}</dd></div>
            </div>
            <div><dt>Location</dt><dd>{C.venue}<br />{C.city}, {C.state}</dd></div>
          </dl>
          <div className="actions">
            <a className="btn" href="#rsvp">RSVP now</a>
            <a className="btn ghost" href={directionsUrl()} target="_blank" rel="noopener noreferrer">Get directions</a>
            <button className="btn ghost" onClick={downloadIcs}>Add to calendar</button>
          </div>
          <button className="link-btn" onClick={share}>Share the invitation</button>
          <p className="share-note" role="status">{copied}</p>
        </article>
      </div>
    </section>
  );
}
