export class GameRoom {
  constructor(state) { this.sessions = new Map(); this.profiles = new Map(); this.rooms = new Map(); this.storage = state.storage; }
  async fetch(req) {
    if (new URL(req.url).pathname.startsWith('/online/arena/')) return arenaHttp(this.rooms, req);
    if (new URL(req.url).pathname.startsWith('/online/')) return socialHttp(this.storage, req);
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
    if (new URL(req.url).pathname.startsWith('/online/')) return env.GAME_ROOM.get(env.GAME_ROOM.idFromName('social')).fetch(req);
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
  const set = (r, matchId, blue, red) => { r.status = 'matched'; r.matchData = { matchId, ts: now, blueTeam: blue, redTeam: red }; r.updatedAt = now; };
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
function fillBots(r, rooms) {
  const now = Date.now();
  if (!r || r.status !== 'searching' || now - (r.searchStartedAt || now) < 12000) return;
  const red = [], used = [];
  for (const o of rooms.values()) {
    if (o !== r && o.status === 'searching' && now - o.searchStartedAt < 25000 && red.length + o.members.length <= 3) {
      red.push(...o.members); used.push(o);
    }
  }
  const blue = [...r.members];
  const forte = r.members.concat(red).reduce((a, m) => (m.power || 0) > (a.power || 0) ? m : a, r.members[0]);
  const power = forte.power || 5000;
  const level = forte.level || 1;
  let i = 0;
  const bot = () => { const k = i++; return { id: 'BOT-' + (1001 + k), name: ['Kael','Lyra','Doran','Nyx','Bram','Sera'][k],
    cls: ['archer','tank','mage'][k % 3], level, power: Math.round(power), equippedSkin: 'default' }; };
  while (blue.length < 3) blue.push(bot());
  while (red.length < 3) red.push(bot());
  const matchId = (used.length ? 'MATCH-' : 'BOTS-') + now + '-' + Math.floor(Math.random() * 900);
  const set = (room, a, b) => { room.status = 'matched'; room.matchData = { matchId, ts: now, blueTeam: a, redTeam: b }; room.updatedAt = now; };
  set(r, blue, red);
  for (const o of used) set(o, red, blue);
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
    if (room.status === 'searching') { tryPairArena(rooms); fillBots(room, rooms); }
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
  if (path === 'lobby-ready') {
    const who = room && room.members.find(m => m.id === playerId);
    if (!who) return json({ ok: false, error: 'Sala não encontrada.' });
    who.ready = !who.ready;
    room.updatedAt = Date.now();
    return json({ ok: true, room });
  }
  if (path === 'matchmake') {
    if (!room && Array.isArray(b.members) && b.members.length) room = newRoom(roomId || code(), b.members[0].id, b.members.slice(0, 3));
    if (!room) return fail('Sala inválida para pareamento.', 400);
    if (room.status === 'matched' && Date.now() - ((room.matchData || {}).ts || 0) > 10000) {
      room.status = 'waiting'; room.matchData = null; room.searchStartedAt = null;
    }
    if (room.status === 'waiting') {
      const rematch = room.rematch && room.rematch.ready;
      if (!rematch && room.members.some(m => m.id !== room.leaderId && !m.ready))
        return json({ ok: false, error: 'Aguarde todos apertarem Pronto.' });
      room.members.forEach(m => m.ready = false);
      room.rematch = null; room.readyIds = []; room.gatherStartedAt = null; room.goAt = null;
    }
    if (room.status !== 'matched') {
      room.status = 'searching';
      room.matchData = null;
      if (!room.searchStartedAt) room.searchStartedAt = Date.now();
      room.updatedAt = Date.now();
      tryPairArena(rooms);
      fillBots(room, rooms);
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
function getFriendsListForPlayer(playerId, onlinePlayers, friendUnread) {
  const me = onlinePlayers.get(playerId);
  const fids = Array.isArray(me && me.friends) ? me.friends : [];
  const now = Date.now();
  return fids.map(fid => {
    const p = onlinePlayers.get(fid);
    if (!p) return { id: fid, name: fid, cls: 'tank', level: 1, power: 0, equippedSkin: 'default', online: false };
    return {
      id: p.id,
      name: p.name || 'Herói',
      cls: p.cls || 'tank',
      level: p.level || 1,
      power: p.power || 0,
      equippedSkin: p.equippedSkin || 'default',
      equippedMount: p.equippedMount || null,
      equippedWing: p.equippedWing || null,
      gender: p.gender === 'female' ? 'female' : 'male',
      online: !p.isBot && (now - (p.lastSeen || 0) < 30000)
    };
  });
}

async function socialHttp(storage, req) {
  const headers = {
    'Access-Control-Allow-Origin': req.headers.get('Origin') || '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': req.headers.get('Access-Control-Request-Headers') || 'Content-Type',
    'Cache-Control': 'no-store', 'Vary': 'Origin'
  };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const json = (o, status = 200) => Response.json(o, { status, headers });
  const fail = (error, status = 400) => json({ ok: false, error }, status);
  const url = new URL(req.url), path = url.pathname.slice('/online/'.length);
  const b = req.method === 'POST' ? ((await req.json().catch(() => null)) || {}) : {};
  const str = v => String(v || '').trim().slice(0, 64);
  const q = k => str(url.searchParams.get(k));
  const get = id => storage.get('p:' + id);
  const put = p => storage.put('p:' + p.id, p);
  const all = async () => new Map([...(await storage.list({ prefix: 'p:' })).values()].map(p => [p.id, p]));
  const touch = async id => { const p = await get(id); if (p) { p.lastSeen = Date.now(); await put(p); } };
  const listas = async pid => {
    const players = await all();
    const unread = new Map(Object.entries((await storage.get('u:' + pid)) || {}));
    const friendRequests = ((players.get(pid) || {}).friendRequests || []).map(id => {
      const p = players.get(id) || { id, name: id };
      return { id, name: p.name, cls: p.cls || 'tank', level: p.level || 1, power: p.power || 0,
        equippedSkin: p.equippedSkin || 'default', equippedMount: p.equippedMount || null,
        equippedWing: p.equippedWing || null, gender: p.gender === 'female' ? 'female' : 'male',
        online: Date.now() - (p.lastSeen || 0) < 30000 };
    });
    return { friends: getFriendsListForPlayer(pid, players, new Map([[pid, unread]])), friendRequests };
  };

  if (path === 'sync') {
    const id = str(b.id);
    if (!id) return fail('id obrigatório');
    const old = await get(id);
    let name = String(b.name || 'Herói').replace(/\s+/g, ' ').trim().slice(0, 24);
    const owner = await storage.get('n:' + name.toLowerCase());
    if (owner && owner !== id) name = (old && old.name) || 'Herói_' + id.slice(-4);
    else if (name.length >= 3) await storage.put('n:' + name.toLowerCase(), id);
    const n = v => Math.max(0, Number(v) || 0);
    await put({ ...(old || {}), id, name,
      cls: ['tank', 'archer', 'mage'].includes(b.cls) ? b.cls : 'tank',
      level: Math.max(1, n(b.level)), xp: n(b.xp), power: n(b.power),
      towerFloor: Math.max(1, n(b.towerFloor)), duelWins: n(b.duelWins),
      equippedSkin: String(b.equippedSkin || 'default').slice(0, 32),
      equippedMount: b.equippedMount || null, equippedWing: b.equippedWing || null, gender: b.gender,
      inDuelLobby: Boolean(b.inDuelLobby),
      friends: old ? old.friends || [] : (Array.isArray(b.friends) ? b.friends.map(str).filter(Boolean) : []),
      friendRequests: (old && old.friendRequests) || [],
      lastSeen: Date.now(), updatedAt: Date.now() });
    return json({ ok: true });
  }
  if (path === 'ranking') {
    const players = [...(await all()).values()].filter(p => !p.id.startsWith('teste_'))
      .map(({ friends, friendRequests, ...p }) => p)
      .sort((a, c) => (c.power || 0) - (a.power || 0)).slice(0, 5000);
    return json({ players });
  }
  if (path === 'duel-lobby') {
    const players = [...(await all()).values()]
      .filter(p => p.inDuelLobby && Date.now() - (p.lastSeen || 0) < 90000)
      .map(({ friends, friendRequests, ...p }) => p);
    return json({ players });
  }
  if (path === 'invites' || path === 'invite/send' || path === 'invite/dismiss') {
    const who = path === 'invites' ? q('playerId') : str(path === 'invite/send' ? b.targetId : b.playerId);
    if (!who) return fail('ID inválido.');
    let list = ((await storage.get('i:' + who)) || []).filter(i => Date.now() - i.ts < 120000);
    if (path === 'invite/send') {
      const fromId = str(b.fromId), roomId = str(b.roomId).toUpperCase();
      if (!fromId || !roomId) return fail('Convite inválido.');
      const type = b.type === 'arena3v3' ? 'arena3v3' : 'dungeon';
      list = [...list.filter(i => !(i.roomId === roomId && i.type === type)), {
        id: 'INV-' + Date.now(), type, roomId, difficulty: b.difficulty === 'epic' ? 'epic' : 'normal',
        fromId, fromName: str(b.fromName).slice(0, 24) || 'Herói', fromPower: Number(b.fromPower) || 0, ts: Date.now() }].slice(-10);
      await storage.put('i:' + who, list);
      return json({ ok: true });
    }
    if (path === 'invite/dismiss') {
      await storage.put('i:' + who, list.filter(i => i.id !== b.inviteId));
      return json({ ok: true });
    }
    await touch(who);
    const unread = (await storage.get('u:' + who)) || {};
    return json({ ok: true, roomInvites: list, unreadFriendIds: Object.keys(unread),
      unreadMessageTotal: Object.values(unread).reduce((a, c) => a + c, 0),
      friendRequestCount: (((await get(who)) || {}).friendRequests || []).length });
  }
  if (path === 'friends') {
    const pid = q('playerId');
    if (!pid) return json({ ok: true, friends: [], friendRequests: [] });
    await touch(pid);
    return json({ ok: true, ...(await listas(pid)) });
  }
  if (path === 'friends/messages') {
    const pid = q('playerId'), fid = q('friendId');
    await touch(pid);
    const unread = (await storage.get('u:' + pid)) || {};
    if (unread[fid]) { delete unread[fid]; await storage.put('u:' + pid, unread); }
    return json({ ok: true, messages: (await storage.get('m:' + [pid, fid].sort().join('__'))) || [] });
  }
  if (path === 'friends/send') {
    const from = str(b.fromId), to = str(b.toId), text = String(b.text || '').trim().slice(0, 240);
    if (!from || !to || !text) return fail('Mensagem inválida.');
    const a = await get(from), t = await get(to);
    if (!(a && t && (a.friends || []).includes(to) && (t.friends || []).includes(from)))
      return json({ ok: false, notMutual: true, error: 'Vocês precisam se adicionar como amigos para conversar no PV.' });
    if (Date.now() - (t.lastSeen || 0) >= 30000)
      return json({ ok: false, offline: true, error: 'Usuário offline — mensagem não enviada.' });
    const key = 'm:' + [from, to].sort().join('__');
    const list = [...((await storage.get(key)) || []), { id: 'DM-' + Date.now(), fromId: from,
      fromName: String(b.fromName || 'Herói').slice(0, 24), text, ts: Date.now() }].slice(-50);
    await storage.put(key, list);
    const unread = (await storage.get('u:' + to)) || {};
    unread[from] = (unread[from] || 0) + 1;
    await storage.put('u:' + to, unread);
    return json({ ok: true, messages: list });
  }

  const pid = str(b.playerId), tid = str(b.targetId || b.requesterId);
  if (!pid || !tid || pid === tid) return fail('ID inválido.');
  const me = (await get(pid)) || { id: pid, name: 'Herói', cls: 'tank', level: 1, power: 0, lastSeen: Date.now() };
  const other = await get(tid);
  me.friends = me.friends || []; me.friendRequests = me.friendRequests || [];
  if (other) { other.friends = other.friends || []; other.friendRequests = other.friendRequests || []; }
  const unir = () => {
    if (!me.friends.includes(tid)) me.friends.push(tid);
    if (!other.friends.includes(pid)) other.friends.push(pid);
    me.friendRequests = me.friendRequests.filter(i => i !== tid);
  };
  let status = 'ok';
  if (path === 'friends/add') {
    if (!other) return fail('Jogador não encontrado. Peça para ele entrar no jogo primeiro.', 404);
    if (me.friends.includes(tid) && other.friends.includes(pid)) status = 'already_friends';
    else if (me.friendRequests.includes(tid)) { unir(); status = 'accepted'; }
    else { if (!other.friendRequests.includes(pid)) other.friendRequests.push(pid); status = 'requested'; }
  } else if (path === 'friends/respond') {
    if (b.accept && other && me.friendRequests.includes(tid)) unir();
    me.friendRequests = me.friendRequests.filter(i => i !== tid);
  } else if (path === 'friends/remove') {
    me.friends = me.friends.filter(i => i !== tid);
    if (other) other.friends = other.friends.filter(i => i !== pid);
  } else return fail('Rota não encontrada.', 404);
  await put(me);
  if (other) await put(other);
  return json({ ok: true, status, ...(await listas(pid)) });
}
