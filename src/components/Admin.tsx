import { useState } from "react";
import { birthdayConfig as C } from "../config";

type Row = { name: string; attending: "yes" | "no"; attendees: number; message: string; receivedAt: string; path: string };

/** Private reply list at /admin. Needs the ADMIN_KEY set in Vercel. */
export default function Admin() {
  const [key, setKey] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const load = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const res = await fetch("/api/rsvps", { headers: { "x-admin-key": key } }).catch(() => null);
    if (!res) return setErr("Couldn't reach the server. Try again.");
    if (res.status === 401) return setErr("That key doesn't match. Check ADMIN_KEY in Vercel.");
    if (!res.ok) return setErr("Something went wrong loading replies.");
    setRows((await res.json()).rsvps);
  };
  const remove = async (r: Row) => {
    if (!window.confirm(`Remove the reply from ${r.name}? This can't be undone.`)) return;
    const res = await fetch(`/api/rsvps?path=${encodeURIComponent(r.path)}`, { method: "DELETE", headers: { "x-admin-key": key } }).catch(() => null);
    if (res?.ok) setRows((rs) => rs!.filter((x) => x.path !== r.path));
    else setErr("Couldn't remove that reply. Try again.");
  };
  // Keep each guest's latest reply.
  const latest = rows ? Object.values(rows.reduce<Record<string, Row>>((m, r) => { m[r.name.toLowerCase()] = r; return m; }, {})) : [];
  const coming = latest.filter((r) => r.attending === "yes");
  return (
    <main className="admin">
      <h1>{C.firstName}'s RSVPs</h1>
      {!rows ? (
        <form onSubmit={load} className="admin-form">
          <label htmlFor="k">Admin key</label>
          <input id="k" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="current-password" />
          <button className="btn">Show replies</button>
          <p className="err" role="alert">{err}</p>
        </form>
      ) : (
        <>
          <p className="admin-sum"><b>{coming.reduce((s, r) => s + (r.attendees || 1), 0)}</b> people coming from <b>{coming.length}</b> replies. {latest.length - coming.length} can't make it.</p>
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Coming</th><th>People</th><th>Message</th><th>When</th><th></th></tr></thead>
            <tbody>
              {latest.map((r) => (
                <tr key={r.name + r.receivedAt}>
                  <td>{r.name}</td><td>{r.attending === "yes" ? "Yes" : "No"}</td><td className="num">{r.attending === "yes" ? r.attendees : ""}</td>
                  <td>{r.message}</td><td className="when">{new Date(r.receivedAt).toLocaleString("en-US", { timeZone: C.timezone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td>
                  <td><button className="link-btn" onClick={() => remove(r)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > latest.length && <p className="admin-note">Guests who changed their reply are shown with their latest answer.</p>}
          <p className="err" role="alert">{err}</p>
        </>
      )}
    </main>
  );
}
