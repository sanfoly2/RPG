const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

function getDmKey(a, b) {
  return [String(a || "").trim(), String(b || "").trim()].sort().join("::");
}

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const playerId = String(url.searchParams.get("playerId") || "").trim();
    const friendId = String(url.searchParams.get("friendId") || "").trim();
    if (!playerId || !friendId) {
      return new Response(
        JSON.stringify({ ok: true, messages: [] }),
        { headers: HEADERS }
      );
    }
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS dm_messages (seq INTEGER PRIMARY KEY AUTOINCREMENT, dm_key TEXT NOT NULL, msg_id TEXT NOT NULL, from_id TEXT NOT NULL, from_name TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL)"
    ).run();
    const key = getDmKey(playerId, friendId);
    const { results } = await env.DB.prepare(
      "SELECT msg_id AS id, from_id AS fromId, from_name AS fromName, text, ts FROM dm_messages WHERE dm_key = ? ORDER BY seq DESC LIMIT 50"
    ).bind(key).all();
    return new Response(
      JSON.stringify({ ok: true, messages: (results || []).reverse() }),
      { headers: HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, messages: [], error: String(err.message || err) }),
      { status: 500, headers: HEADERS }
    );
  }
}
