export class GameRoom {
  constructor(state) { this.sessions = new Map(); this.profiles = new Map(); this.rooms = new Map(); }
  async fetch(req) {
    if (new URL(req.url).pathname.startsWith('/online/arena/')) return arenaHttp(this.rooms, req);
    const url = new URL(req.url);
    const room = url.searchParams.get('room') || 'sanctuary';
    const id = url.searchParams.get('id') || crypto.randomUUID();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    this.sessions.set(id, server);
    const need = room === 'queue_1v1' ? 2 : (room === 'queue_3v3' ? 6 : 0);

    const bcast = (obj, skipId) => {
      const out = JSON.stringify(obj);
      for (const [oid, ws] of this.sessions) {
        if (oid !== skipId && ws.readyState === 1) ws.send(out);
      }
    };
    const sendQueue = () => {
      if (need > 0) bcast({ t: 'queue', room, count: this.sessions.size, need });
    };
    const tryMatch = () => {
      if (need <= 0 || this.sessions.size < need) return;
      const ids = Array.from(this.sessions.keys()).slice(0, need);
      const matchRoom = (room === 'queue_1v1' ? 'match_1v1_' : 'match_3v3_') + Date.now().toString(36);
      const players = ids.map((pid, i) => ({ id: pid, team: i < need / 2 ? 'blue' : 'red', ...(this.profiles.get(pid) || {}) }));
      for (const p of players) {
        const ws = this.sessions.get(p.id);
        if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'matched', room: matchRoom, team: p.team, players }));
        this.sessions.delete(p.id);
        this.profiles.delete(p.id);
      }
      sendQueue();
    };

    server.addEventListener('message', ev => {
      try {
        const msg = JSON.parse(ev.data);
        msg.id = id;
        if (need > 0) {
          if (msg.t === 'join') {
            this.profiles.set(id, { name: msg.name || 'Heroi', cls: msg.cls || 'archer' });
            sendQueue();
            tryMatch();
          }
          return;
        }
        bcast(msg, id);
      } catch (_) {}
    });

    const bye = () => {
      this.sessions.delete(id);
      this.profiles.delete(id);
      if (need > 0) sendQueue();
      else bcast({ t: 'leave', id });
    };
    server.addEventListener('close', bye);
    server.addEventListener('error', bye);
    sendQueue();
    return new Response(null, { status: 101, webSocket: client });
  }
}
export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname.startsWith('/online/arena/')) return env.GAME_ROOM.get(env.GAME_ROOM.idFromName('arena_rooms')).fetch(req);
    const url = new URL(req.url);
    const room = url.searchParams.get('room') || 'sanctuary';
    const stub = env.GAME_ROOM.get(env.GAME_ROOM.idFromName(room));
    return stub.fetch(req);
  }
};

function cleanupArenaRooms(rooms) {
  for (const [id, r] of rooms) if (Date.now() - r.updatedAt > 1800000) rooms.delete(id);
}
function arenaQueue(rooms) {
  let total = 0;
  for (const r of rooms.values()) if (r.status === 'searching' && Date.now() - r.updatedAt < 120000) total += r.members.length;
  return total;
}
function tryPairArena(rooms) {
  const now = Date.now();
  const searching = [...rooms.values()].filter(r => r.status === 'searching' && now - r.updatedAt < 120000)
    .sort((a, b) => (a.searchStartedAt || a.updatedAt) - (b.searchStartedAt || b.updatedAt));
  const newId = () => 'MATCH-' + now + '-' + Math.floor(100 + Math.random() * 900);
  const set = (r, matchId, blue, red) => { r.status = 'matched'; r.matchData = { matchId, blueTeam: blue, redTeam: red }; r.updatedAt = now; };
  const trios = searching.filter(r => r.members.length === 3);
  if (trios.length >= 2) {
    const [a, b] = trios, id = newId();
    set(a, id, a.members.slice(0, 3), b.members.slice(0, 3));
    set(b, id, b.members.slice(0, 3), a.members.slice(0, 3));
    return;
  }
  const pool = [], used = [];
  for (const r of searching) {
    if (pool.length >= 6) break;
    if (r.members.length <= 3 && pool.length + r.members.length <= 6) { pool.push(...r.members); used.push(r); }
  }
  if (pool.length !== 6) return;
  const a = pool.slice(0, 3), b = pool.slice(3, 6), id = newId();
  for (const r of used) {
    const inA = a.some(m => r.members.some(x => x.id === m.id));
    set(r, id, inA ? a : b, inA ? b : a);
  }
}
function arenaMember(p) {
  return { id: String(p.id), name: String(p.name || 'Herói').slice(0, 24),
    cls: ['tank', 'archer', 'mage'].includes(p.cls) ? p.cls : 'tank',
    level: Math.max(1, Number(p.level) || 1), power: Math.max(0, Number(p.power) || 0),
    equippedSkin: String(p.equippedSkin || 'default') };
}
async function arenaHttp(rooms, req) {
  const headers = {
    'Access-Control-Allow-Origin': req.headers.get('Origin') || '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': req.headers.get('Access-Control-Request-Headers') || 'Content-Type',
    'Cache-Control': 'no-store', 'Vary': 'Origin'
  };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const json = (o, status = 200) => Response.json(o, { status, headers });
  const fail = (error, status) => json({ ok: false, error }, status);
  const path = new URL(req.url).pathname.slice('/online/arena/'.length);
  cleanupArenaRooms(rooms);

  if (req.method === 'GET' && path.startsWith('room/')) {
    const room = rooms.get(decodeURIComponent(path.slice(5)).trim().toUpperCase());
    if (!room) return fail('Sala não encontrada ou expirada.', 404);
    if (room.status === 'searching') tryPairArena(rooms);
    return json({ ok: true, room, queueCount: arenaQueue(rooms) });
  }

  const b = (await req.json().catch(() => null)) || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  let room = rooms.get(roomId);
  const newRoom = (id, leaderId, members) => {
    const r = { id, leaderId, status: 'waiting', members, createdAt: Date.now(), updatedAt: Date.now() };
    rooms.set(id, r);
    return r;
  };
  const code = () => 'ARENA-' + Math.floor(1000 + Math.random() * 9000);
  const remove = (name) => {
    const who = room.members.find(m => m.id === playerId);
    room.members = room.members.filter(m => m.id !== playerId);
    if (room.readyIds) room.readyIds = room.readyIds.filter(i => i !== playerId);
    if (who) room.lastLeft = { id: playerId, name: who.name || name || 'Jogador', ts: Date.now() };
    if (!room.members.length) { rooms.delete(room.id); return null; }
    if (room.leaderId === playerId) room.leaderId = room.members[0].id;
    room.updatedAt = Date.now();
    return room;
  };

  if (path === 'create') {
    if (!b.player || !b.player.id) return fail('Jogador inválido.', 400);
    let id = code();
    while (rooms.has(id)) id = code();
    return json({ ok: true, room: newRoom(id, b.player.id, [arenaMember(b.player)]) });
  }
  if (path === 'join') {
    if (!roomId || !b.player || !b.player.id) return fail('Dados inválidos.', 400);
    if (!room) return fail('Sala ' + roomId + ' não encontrada.', 404);
    const entry = arenaMember(b.player);
    const i = room.members.findIndex(m => m.id === entry.id);
    if (i >= 0) room.members[i] = entry;
    else if (room.members.length >= 3) return fail('Sala já está cheia (3/3).', 409);
    else room.members.push(entry);
    room.updatedAt = Date.now();
    return json({ ok: true, room });
  }
  if (path === 'leave') {
    if (room && playerId) remove();
    return json({ ok: true });
  }
  if (path === 'ready') {
    if (!room) return json({ ok: true, allReady: true, activeCount: 1, totalCount: 1, goAt: Date.now() + 5000 });
    if (!room.readyIds) room.readyIds = [];
    if (playerId && !room.readyIds.includes(playerId)) room.readyIds.push(playerId);
    if (!room.gatherStartedAt) room.gatherStartedAt = Date.now();
    const totalCount = Math.max(1, room.members.length), activeCount = room.readyIds.length;
    const allReady = activeCount >= totalCount || Date.now() - room.gatherStartedAt >= 3000;
    if (allReady && !room.goAt) room.goAt = Date.now() + 5000;
    room.updatedAt = Date.now();
    return json({ ok: true, allReady, activeCount, totalCount, goAt: room.goAt || null });
  }
  if (path === 'rematch') {
    if (!room) return fail('Sala expirada.', 404);
    const fromName = String(b.playerName || 'Herói').trim().slice(0, 24);
    const action = String(b.action || 'invite').trim();
    if (action === 'leave') return json({ ok: true, room: remove(fromName) });
    if (action === 'invite') {
      room.readyIds = []; room.gatherStartedAt = null; room.goAt = null;
      room.rematch = { fromId: playerId, fromName, acceptedIds: [playerId], ts: Date.now(), ready: room.members.length <= 1 };
    } else if (action === 'accept' && room.rematch) {
      const ids = room.rematch.acceptedIds;
      if (!ids.includes(playerId)) ids.push(playerId);
      if (ids.length >= Math.min(2, room.members.length)) room.rematch.ready = true;
    }
    room.updatedAt = Date.now();
    return json({ ok: true, room, rematch: room.rematch || null });
  }
  if (path === 'chat') {
    if (!room) return fail('Sala não encontrada.', 404);
    const text = String(b.text || '').trim().slice(0, 220);
    if (!text) return json({ ok: true, chat: room.chat || [] });
    room.chat = [...(room.chat || []), { id: String(b.id || ''), name: String(b.name || 'Herói').slice(0, 24), text, ts: Date.now() }].slice(-40);
    room.updatedAt = Date.now();
    return json({ ok: true, chat: room.chat });
  }
  if (path === 'matchmake') {
    if (!room && Array.isArray(b.members) && b.members.length) room = newRoom(roomId || code(), b.members[0].id, b.members.slice(0, 3));
    if (!room) return fail('Sala inválida para pareamento.', 400);
    if (room.status !== 'matched') {
      room.status = 'searching';
      room.matchData = null;
      if (!room.searchStartedAt) room.searchStartedAt = Date.now();
      room.updatedAt = Date.now();
      tryPairArena(rooms);
    }
    return json({ ok: true, matched: room.status === 'matched' && !!room.matchData, room, matchData: room.matchData || null, queueCount: arenaQueue(rooms) });
  }
  if (path === 'cancel') {
    if (room && room.status === 'searching') {
      room.status = 'waiting';
      room.searchStartedAt = null;
      room.updatedAt = Date.now();
    }
    return json({ ok: true, room: room || null });
  }
  return fail('Rota não encontrada.', 404);
}
