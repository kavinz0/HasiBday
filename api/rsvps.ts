import { list, get, del } from "@vercel/blob";
import { timingSafeEqual } from "node:crypto";

/** Returns every RSVP, only to someone who sends the ADMIN_KEY. */
function authorized(request: Request) {
  const key = request.headers.get("x-admin-key") ?? "";
  const expected = process.env.ADMIN_KEY ?? "";
  return expected.length > 0 && key.length === expected.length && timingSafeEqual(Buffer.from(key), Buffer.from(expected));
}

/** Removes one reply (spam or a test). */
export async function DELETE(request: Request): Promise<Response> {
  if (!authorized(request)) return json({ error: "Wrong key." }, 401);
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!/^rsvps\/[\w.-]+\.json$/.test(path)) return json({ error: "Bad path." }, 400);
  await del(path);
  return json({ ok: true });
}

export async function GET(request: Request): Promise<Response> {
  if (!authorized(request)) return json({ error: "Wrong key." }, 401);

  const rows: unknown[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: "rsvps/", cursor, limit: 1000 });
    for (const b of page.blobs) {
      const r = await get(b.pathname, { access: "private" });
      if (r && r.statusCode === 200) rows.push({ ...JSON.parse(await new Response(r.stream).text()), path: b.pathname });
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  rows.sort((a, b) => String((a as { receivedAt: string }).receivedAt).localeCompare(String((b as { receivedAt: string }).receivedAt)));
  return json({ rsvps: rows });
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}
