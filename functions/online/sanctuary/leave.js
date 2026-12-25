const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const playerId = String(b.id || "").trim();
    if (playerId) {
      await env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS sanctuary_players (id TEXT PRIMARY KEY, data TEXT NOT NULL, ts INTEGER NOT NULL)"
      ).run();
      await env.DB.prepare("DELETE FROM sanctuary_players WHERE id = ?").bind(playerId).run();
    }
    return new Response(JSON.stringify({ ok: true }), { headers: HEADERS });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err.message || err) }),
      { status: 500, headers: HEADERS }
    );
  }
}
