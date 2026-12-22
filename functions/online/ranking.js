const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};
const RESET_EPOCH = "2026-12-18-v1";

export async function onRequestGet({ env }) {
  try {
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS players_rank (id TEXT PRIMARY KEY, name TEXT NOT NULL, cls TEXT NOT NULL, gender TEXT NOT NULL, level INTEGER NOT NULL, xp INTEGER NOT NULL, power INTEGER NOT NULL, duel_wins INTEGER NOT NULL, equipped_skin TEXT NOT NULL, equipped_wing TEXT, equipped_mount TEXT, updated_at INTEGER NOT NULL)"
    ).run();
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS meta_config (k TEXT PRIMARY KEY, v TEXT NOT NULL)"
    ).run();
    const row = await env.DB.prepare("SELECT v FROM meta_config WHERE k = 'reset_epoch'").first();
    if (!row || row.v !== RESET_EPOCH) {
      await env.DB.prepare("DELETE FROM players_rank").run();
      await env.DB.prepare(
        "INSERT INTO meta_config (k, v) VALUES ('reset_epoch', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v"
      ).bind(RESET_EPOCH).run();
    }
    const { results } = await env.DB.prepare(
      "SELECT id, name, cls, gender, level, xp, power, duel_wins AS duelWins, equipped_skin AS equippedSkin, equipped_wing AS equippedWing, equipped_mount AS equippedMount, updated_at AS updatedAt FROM players_rank ORDER BY power DESC, level DESC, xp DESC"
    ).all();
    return new Response(
      JSON.stringify({ ok: true, players: results || [] }),
      { headers: HEADERS }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, players: [], error: String(err.message || err) }),
      { status: 500, headers: HEADERS }
    );
  }
}
