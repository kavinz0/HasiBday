import { put } from "@vercel/blob";

/** Saves one RSVP as a private JSON file in the connected Vercel Blob store. */
export async function POST(request: Request): Promise<Response> {
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 4000) return json({ error: "Too long." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  // Honeypot: real people never fill the hidden field. Pretend success so bots move on.
  if (typeof body.website === "string" && body.website.trim()) return json({ ok: true });

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const attending = body.attending === "yes" || body.attending === "no" ? body.attending : null;
  const attendees = attending === "yes" ? Math.max(1, Math.min(4, Math.floor(Number(body.attendees) || 1))) : 0;
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 500) : "";
  if (!name || !attending) return json({ error: "Name and attendance are required." }, 400);

  const record = { name, attending, attendees, message, receivedAt: new Date().toISOString() };
  try {
    await put(`rsvps/${Date.now()}.json`, JSON.stringify(record), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: true,
    });
  } catch (e) {
    console.error("rsvp save failed", e);
    return json({ error: "Could not save." }, 500);
  }
  return json({ ok: true });
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
