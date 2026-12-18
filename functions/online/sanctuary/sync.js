const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

async function ensureTables(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS sanctuary_players (id TEXT PRIMARY KEY, data TEXT NOT NULL, ts INTEGER NOT NULL)"
  ).run();
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS global_chat (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, ts INTEGER NOT NULL)"
  ).run();
}

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const playerId = String(b.id || "").trim();
    if (!playerId) {
      return new Response(JSON.stringify({ ok: false }), { status: 400, headers: HEADERS });
    }
    const now = Date.now();
    await ensureTables(env.DB);
    await env.DB.prepare("DELETE FROM sanctuary_players WHERE ts < ?").bind(now - 15000).run();

    const entry = {
      id: playerId,
      name: String(b.name || "Herói").slice(0, 24),
      cls: ["tank", "archer", "mage"].includes(b.cls) ? b.cls : "tank",
      level: Math.max(1, Number(b.level) || 1),
      power: Math.max(0, Number(b.power) || 0),
      equippedSkin: String(b.equippedSkin || "default"),
      equippedMount: b.equippedMount ? String(b.equippedMount) : null,
      equippedWing: b.equippedWing ? String(b.equippedWing) : null,
      gender: b.gender === "female" ? "female" : "male",
      x: Number(b.x) || 0,
      y: Number(b.y) || 0,
      vx: Number(b.vx) || 0,
      vy: Number(b.vy) || 0,
      facing: Number(b.facing) || 0,
      walkAnim: Number(b.walkAnim) || 0,
      atkAnim: Number(b.atkAnim) || 0,
      skillKey: String(b.skillKey || '').slice(0, 24),
      skillSeq: Number(b.skillSeq) || 0,
      ts: now
    };

    await env.DB.prepare(
      "INSERT OR REPLACE INTO sanctuary_players (id, data, ts) VALUES (?, ?, ?)"
    ).bind(playerId, JSON.stringify(entry), now).run();

    const { results: pRows } = await env.DB.prepare(
      "SELECT data FROM sanctuary_players WHERE id != ? AND ts >= ?"
    ).bind(playerId, now - 15000).all();

    const others = (pRows || [])
      .map((r) => {
        try {
          return JSON.parse(r.data);
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    const clientChatTs = Number(b.chatTs) || 0;
    const { results: cRows } = await env.DB.prepare(
      "SELECT name, text, ts FROM global_chat ORDER BY id DESC LIMIT 15"
    ).all();
    const recentChat = (cRows || []).reverse();
    const latestChatTs = recentChat.length ? recentChat[recentChat.length - 1].ts : 0;

    return new Response(
      JSON.stringify({
        ok: true,
        others,
        chatTs: latestChatTs,
        chat: latestChatTs > clientChatTs ? recentChat : null
      }),
      { headers: HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err.message || err) }),
      { status: 500, headers: HEADERS }
    );
  }
}
