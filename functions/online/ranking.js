const HEADERS = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

export async function onRequestGet({ env }) {
  try {
    await env.DB.prepare(
      "CREATE TABLE IF NOT EXISTS players_rank (id TEXT PRIMARY KEY, name TEXT NOT NULL, cls TEXT NOT NULL, gender TEXT NOT NULL, level INTEGER NOT NULL, xp INTEGER NOT NULL, power INTEGER NOT NULL, duel_wins INTEGER NOT NULL, equipped_skin TEXT NOT NULL, equipped_wing TEXT, equipped_mount TEXT, updated_at INTEGER NOT NULL)"
    ).run();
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
