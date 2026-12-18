const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

function getDmKey(a, b) {
  return [String(a || "").trim(), String(b || "").trim()].sort().join("::");
}

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const fromId = String(b.fromId || "").trim();
    const fromName = String(b.fromName || "Herói").slice(0, 24) || "Herói";
    const toId = String(b.toId || "").trim();
    const text = String(b.text || "").trim().slice(0, 240);
    if (!fromId || !toId || !text) {
      return new Response(
        JSON.stringify({ ok: false, error: "Mensagem inválida." }),
        { status: 400, headers: HEADERS }
      );
    }
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS dm_messages (seq INTEGER PRIMARY KEY AUTOINCREMENT, dm_key TEXT NOT NULL, msg_id TEXT NOT NULL, from_id TEXT NOT NULL, from_name TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL)"
    ).run();
    const key = getDmKey(fromId, toId);
    const msgId = "DM-" + Date.now() + "-" + Math.floor(100 + Math.random() * 900);
    const ts = Date.now();
    await env.DB.prepare(
      "INSERT INTO dm_messages (dm_key, msg_id, from_id, from_name, text, ts) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(key, msgId, fromId, fromName, text, ts).run();
    await env.DB.prepare(
      "DELETE FROM dm_messages WHERE dm_key = ? AND seq NOT IN (SELECT seq FROM dm_messages WHERE dm_key = ? ORDER BY seq DESC LIMIT 50)"
    ).bind(key, key).run();
    const { results } = await env.DB.prepare(
      "SELECT msg_id AS id, from_id AS fromId, from_name AS fromName, text, ts FROM dm_messages WHERE dm_key = ? ORDER BY seq DESC LIMIT 50"
    ).bind(key).all();
    return new Response(
      JSON.stringify({ ok: true, messages: (results || []).reverse() }),
      { headers: HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err.message || err) }),
      { status: 500, headers: HEADERS }
    );
  }
}
