const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

async function ensureTable(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS global_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL)"
  ).run();
}

export async function onRequestGet({ env }) {
  try {
    await ensureTable(env.DB);
    const { results } = await env.DB.prepare(
      "SELECT name, text, ts FROM global_chat ORDER BY id DESC LIMIT 50"
    ).all();
    return new Response(
      JSON.stringify({ messages: (results || []).reverse() }),
      { headers: HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ messages: [], error: String(err.message || err) }),
      { status: 500, headers: HEADERS }
    );
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const name = String(b.name || "Herói").trim().slice(0, 24) || "Herói";
    const text = String(b.text || "").trim().slice(0, 120);
    if (!text) {
      return new Response(
        JSON.stringify({ error: "Mensagem vazia" }),
        { status: 400, headers: HEADERS }
      );
    }
    await ensureTable(env.DB);
    await env.DB.prepare(
      "INSERT INTO global_chat (name, text, ts) VALUES (?, ?, ?)"
    ).bind(name, text, Date.now()).run();
    await env.DB.prepare(
      "DELETE FROM global_chat WHERE id NOT IN (SELECT id FROM global_chat ORDER BY id DESC LIMIT 50)"
    ).run();
    return new Response(JSON.stringify({ ok: true }), { headers: HEADERS });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err.message || err) }),
      { status: 500, headers: HEADERS }
    );
  }
}
