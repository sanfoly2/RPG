const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};
const RESET_EPOCH = "2026-12-18-v1";

async function ensureTable(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS players_rank (id TEXT PRIMARY KEY, name TEXT NOT NULL, cls TEXT NOT NULL, gender TEXT NOT NULL, level INTEGER NOT NULL, xp INTEGER NOT NULL, power INTEGER NOT NULL, duel_wins INTEGER NOT NULL, equipped_skin TEXT NOT NULL, equipped_wing TEXT, equipped_mount TEXT, updated_at INTEGER NOT NULL)"
  ).run();
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS meta_config (k TEXT PRIMARY KEY, v TEXT NOT NULL)"
  ).run();
  const row = await db.prepare("SELECT v FROM meta_config WHERE k = 'reset_epoch'").first();
  if (!row || row.v !== RESET_EPOCH) {
    await db.prepare("DELETE FROM players_rank").run();
    await db.prepare(
      "INSERT INTO meta_config (k, v) VALUES ('reset_epoch', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v"
    ).bind(RESET_EPOCH).run();
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const b = await request.json().catch(() => ({}));
    const p = b && typeof b.player === "object" && b.player ? b.player : b;
    const id = String(p.id || "").trim();
    if (!id || /^bot[_-]|^rival[_-]/i.test(id)) {
      return new Response(JSON.stringify({ ok: false, error: "ID inválido" }), { status: 400, headers: HEADERS });
    }
    const name = String(p.name || "Herói").trim().slice(0, 28) || "Herói";
    const cls = ["tank", "archer", "mage", "warrior"].includes(p.cls) ? p.cls : "tank";
    const gender = p.gender === "female" ? "female" : "male";
    const level = Math.max(1, Math.floor(Number(p.level) || 1));
    const xp = Math.max(0, Math.floor(Number(p.xp) || 0));
    const power = Math.max(0, Math.floor(Number(p.power) || 0));
    const duelWins = Math.max(0, Math.floor(Number(p.duelWins) || 0));
    const equippedSkin = String(p.equippedSkin || "default").slice(0, 48);
    const equippedWing = p.equippedWing ? String(p.equippedWing).slice(0, 48) : null;
    const equippedMount = p.equippedMount ? String(p.equippedMount).slice(0, 48) : null;
    const now = Date.now();

    await ensureTable(env.DB);
    await env.DB.prepare(
      `INSERT INTO players_rank (id, name, cls, gender, level, xp, power, duel_wins, equipped_skin, equipped_wing, equipped_mount, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         cls = excluded.cls,
         gender = excluded.gender,
         level = excluded.level,
         xp = excluded.xp,
         power = excluded.power,
         duel_wins = excluded.duel_wins,
         equipped_skin = excluded.equipped_skin,
         equipped_wing = excluded.equipped_wing,
         equipped_mount = excluded.equipped_mount,
         updated_at = excluded.updated_at`
    ).bind(id, name, cls, gender, level, xp, power, duelWins, equippedSkin, equippedWing, equippedMount, now).run();

    return new Response(JSON.stringify({ ok: true }), { headers: HEADERS });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err.message || err) }), { status: 500, headers: HEADERS });
  }
}
