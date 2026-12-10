import { birthdayConfig as C } from "../config";

/** Event start as an absolute instant (Phoenix has a fixed UTC offset). */
export const startsAt = new Date(`${C.startDate}T${C.startTime}:00${C.utcOffset}`);
export const endsAt = C.endTime ? new Date(`${C.endDate}T${C.endTime}:00${C.utcOffset}`) : null;

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: C.timezone, ...o }).format(d);

export const startDateLabel = fmt(startsAt, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const startTimeLabel = fmt(startsAt, { hour: "numeric", minute: "2-digit" });
export const endDateLabel = fmt(new Date(`${C.endDate}T12:00:00${C.utcOffset}`), { weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const departureLabel = endsAt
  ? `${fmt(endsAt, { hour: "numeric", minute: "2-digit" })}, ${endDateLabel}`
  : `Morning of ${endDateLabel}`;
export const shortDate = fmt(startsAt, { month: "long", day: "numeric" });

export const fullAddress = `${C.venue}, ${C.city}, ${C.state}`;

export function directionsUrl() {
  const q = encodeURIComponent(fullAddress);
  const apple = /iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && "ontouchend" in document;
  return apple ? `https://maps.apple.com/?daddr=${q}` : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

/** Milliseconds left until the party starts, never negative. */
export const msUntilStart = (now = Date.now()) => Math.max(0, startsAt.getTime() - now);

const pad = (n: number) => String(n).padStart(2, "0");
const icsLocal = (date: string, time: string) => date.replace(/-/g, "") + "T" + time.replace(":", "") + "00";
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** A valid iCalendar file. With no departure time set, the event has no end and the note says so. */
export function buildIcs(now = new Date()) {
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  const note = C.endTime
    ? `Sleepover until ${departureLabel}.`
    : `Overnight sleepover. Pick-up is the morning of ${endDateLabel}; the exact time will be shared soon.`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sunflower Slumber//Invitation//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE",
    "TZID:America/Phoenix",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:-0700",
    "TZOFFSETTO:-0700",
    "TZNAME:MST",
    "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    `UID:sunflower-slumber-${C.startDate}@invite`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${C.timezone}:${icsLocal(C.startDate, C.startTime)}`,
    ...(C.endTime ? [`DTEND;TZID=${C.timezone}:${icsLocal(C.endDate, C.endTime)}`] : []),
    `SUMMARY:${esc(`${C.firstName}'s 13th Birthday Slumber Party`)}`,
    `LOCATION:${esc(fullAddress)}`,
    `DESCRIPTION:${esc(note)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}

export function downloadIcs() {
  const blob = new Blob([buildIcs()], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "hasini-13th-birthday.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
