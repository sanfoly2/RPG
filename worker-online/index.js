export class GameRoom {
  entrarChat() {
    const [client, server] = Object.values(new WebSocketPair());
    const pid = crypto.randomUUID().slice(0, 8);
    this.state.acceptWebSocket(server, [pid]);
    server.serializeAttachment({ pid, ts: 0 });
    this.storage.get('chat').then(l => server.send(JSON.stringify({ t: 'hist', l: (l || []).filter(m => Date.now() - m.ts < 120000).map(m => ({ ...m, idade: Date.now() - m.ts })) })));
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, data) {
    try {
      const a = ws.deserializeAttachment(), d = JSON.parse(data);
      const x = String(d.x || '').trim().slice(0, 200), n = String(d.n || 'Heroi').slice(0, 20);
      if (!x || Date.now() - a.ts < 1500) return;
      ws.serializeAttachment({ pid: a.pid, ts: Date.now() });
      if (d.t === 'g') {
        const msg = { t: 'g', pid: a.pid, n, x, ts: Date.now() };
        for (const s of this.state.getWebSockets()) { try { s.send(JSON.stringify(msg)); } catch (_) {} }
        const l = (await this.storage.get('chat')) || [];
        l.push(msg);
        await this.storage.put('chat', l.slice(-30));
      } else if (d.t === 'pm') {
        const alvo = this.state.getWebSockets(String(d.para))[0];
        if (!alvo) return ws.send('{"t":"off"}');
        const outro = String(d.para);
        alvo.send(JSON.stringify({ t: 'pm', pid: a.pid, n, x }));
        ws.send(JSON.stringify({ t: 'pm', eu: true, outro: 'ele', x }));
      }
    } catch (_) {}
  }
  webSocketClose(ws) { try { ws.close(1000); } catch (_) {} }
  constructor(state) { this.state = state; this.sessions = new Map(); this.profiles = new Map(); this.rooms = new Map(); this.dungeon = buildDungeon(); this.storage = state.storage; }
  async fetch(req) {
    if (new URL(req.url).pathname.startsWith('/online/dungeon/')) return dungeonHttp(this.dungeon, req);
    if (new URL(req.url).pathname.startsWith('/online/arena/')) return arenaHttp(this.rooms, req);
    if (new URL(req.url).pathname.startsWith('/online/')) return socialHttp(this.storage, req);
    const url = new URL(req.url);
    const room = url.searchParams.get('room') || 'sanctuary';
    if (room === 'chat_global') return this.entrarChat();
    const id = url.searchParams.get('id') || crypto.randomUUID();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    if (room.startsWith('mundo_') && !this.sessions.has(id) && this.sessions.size >= 30) {
      server.send('{"t":"cheio"}'); server.close(1000, 'cheio');
      return new Response(null, { status: 101, webSocket: client });
    }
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
    if (new URL(req.url).pathname.startsWith('/online/dungeon/')) return env.GAME_ROOM.get(env.GAME_ROOM.idFromName('dungeon_rooms')).fetch(req);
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

// === CLAS ===
const MAX_CLAN = 80;
async function clanHttp(storage, rota, b, q, json, fail) {
  const s = v => String(v || '').trim().slice(0, 64);
  const players = new Map([...(await storage.list({ prefix: 's2:p:' })).values()].map(p => [p.id, p]));
  const clans = new Map([...(await storage.list({ prefix: 's2:c:' })).values()].map(c => [c.id, c]));
  const salvar = c => storage.put('s2:c:' + c.id, c);
  const doJogador = id => [...clans.values()].find(c => c.members.includes(id)) || null;
  const viceDe = c => c.viceLeaderIds || [];
  const gestor = (c, id) => c.leaderId === id || viceDe(c).includes(id);
  const detalhes = c => {
    const peso = r => r === 'leader' ? 2 : (r === 'vice' ? 1 : 0);
    const members = c.members.map(id => {
      const p = players.get(id) || {};
      return { id, name: p.name || 'Herói_' + id.slice(-4), level: p.level || 1, power: p.power || 0, cls: p.cls || 'tank',
        role: id === c.leaderId ? 'leader' : (viceDe(c).includes(id) ? 'vice' : 'member') };
    }).sort((x, y) => (peso(y.role) - peso(x.role)) || (y.power - x.power));
    const lider = members.find(m => m.id === c.leaderId);
    return { id: c.id, name: c.name, tag: c.tag, leaderId: c.leaderId, leaderName: lider ? lider.name : (c.leaderName || 'Líder'),
      viceLeaderIds: viceDe(c), memberCount: members.length, maxMembers: MAX_CLAN,
      totalPower: members.reduce((t, m) => t + m.power, 0), members, joinRequests: c.joinRequests || [], createdAt: c.createdAt };
  };
  const ranking = () => [...clans.values()].map(detalhes)
    .sort((x, y) => (y.totalPower - x.totalPower) || (y.memberCount - x.memberCount)).slice(0, 50);
  const pedidos = id => [...clans.values()].filter(c => (c.joinRequests || []).some(r => r.id === id)).map(c => c.id);
  const convites = async id => ((await storage.get('s2:ci:' + id)) || []).filter(i => clans.has(i.clanId));
  const resposta = c => json({ ok: true, clan: c ? detalhes(c) : null, ranking: ranking() });
  const novo = (id, name, tag, leaderId, leaderName, members) => {
    const c = { id, name, tag, leaderId, leaderName, members, createdAt: Date.now() };
    clans.set(id, c);
    return c;
  };
  const nomeOk = () => String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 22);
  const tagDe = n => (String(b.tag || n).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'CLAN');
  const repetido = n => [...clans.values()].some(c => c.name.toLowerCase() === n.toLowerCase());
  const tirar = async (c, id) => {
    c.members = c.members.filter(m => m !== id);
    c.viceLeaderIds = viceDe(c).filter(v => v !== id);
    if (!c.members.length) { clans.delete(c.id); await storage.delete('s2:c:' + c.id); return; }
    if (c.leaderId === id) {
      c.leaderId = c.viceLeaderIds[0] || c.members[0];
      c.viceLeaderIds = c.viceLeaderIds.filter(v => v !== c.leaderId);
    }
    await salvar(c);
  };

  if (rota === 'state') {
    const pid = q('playerId');
    const hoje = q('today') || new Date(Date.now() - 10800000).toISOString().slice(0, 10);
    const linhas = [...players.values()].map(p => {
      const dailyCoins = p.clanDailyDate === hoje ? (p.clanDailyKills || 0) : 0;
      const c = doJogador(p.id);
      return { id: p.id, name: p.name, level: p.level || 1, cls: p.cls || 'tank', clanName: c ? c.name : '',
        dailyCoins, totalCoins: Math.max(p.clanTotalCoinsEarned || 0, p.clanCoins || 0, dailyCoins) };
    }).filter(r => r.totalCoins > 0).sort((x, y) => (y.totalCoins - x.totalCoins) || (y.dailyCoins - x.dailyCoins));
    const meu = doJogador(pid);
    return json({ ok: true, clan: meu ? detalhes(meu) : null, invites: pid ? await convites(pid) : [],
      pendingRequests: pedidos(pid), ranking: ranking(),
      activity: { todayStr: hoje, totalDailyCoinsAll: linhas.reduce((t, r) => t + r.dailyCoins, 0),
        totalCoinsAll: linhas.reduce((t, r) => t + r.totalCoins, 0), coinRanking: linhas.slice(0, 50) } });
  }

  const pid = s(b.playerId), from = s(b.fromId), alvo = s(b.targetId), cid = s(b.clanId);

  if (rota === 'create') {
    const name = nomeOk();
    if (!pid) return fail('playerId obrigatório');
    if (name.length < 3) return fail('Nome do clã precisa ter ao menos 3 letras.');
    if (doJogador(pid)) return fail('Você já pertence a um clã.');
    if (repetido(name)) return fail('Já existe um clã com esse nome.', 409);
    const c = novo('CLAN-' + crypto.randomUUID().slice(0, 6).toUpperCase(), name, tagDe(name), pid, s(b.leaderName).slice(0, 24), [pid]);
    await salvar(c);
    return resposta(c);
  }
  if (rota === 'restore') {
    const name = nomeOk();
    if (!pid || !cid || name.length < 3) return fail('Dados inválidos.');
    let c = doJogador(pid);
    if (c) return resposta(c);
    if (clans.has(cid) || repetido(name)) return json({ ok: true, kicked: true, clan: null, ranking: ranking() });
    c = novo(cid, name, tagDe(name), pid, s(b.leaderName).slice(0, 24), [pid]);
    await salvar(c);
    return resposta(c);
  }
  if (rota === 'join') {
    const c = clans.get(cid);
    if (!pid || !c) return fail('Clã não encontrado.', 404);
    const meu = doJogador(pid);
    if (meu) return meu.id === cid ? resposta(meu) : fail('Você já pertence a um clã.');
    if (c.members.length >= MAX_CLAN) return fail('Este clã está lotado.');
    c.joinRequests = c.joinRequests || [];
    if (!c.joinRequests.some(r => r.id === pid)) {
      c.joinRequests = [...c.joinRequests, { id: pid, name: s(b.name).slice(0, 24) || 'Jogador',
        level: Number(b.level) || 1, power: Number(b.power) || 0, cls: s(b.cls) || 'tank', ts: Date.now() }].slice(-50);
      await salvar(c);
    }
    return json({ ok: true, status: 'requested', clanName: c.name, pendingRequests: pedidos(pid), ranking: ranking() });
  }
  if (rota === 'respond') {
    if (!pid || !cid) return fail('Dados inválidos.');
    const lista = (await convites(pid)).filter(i => i.clanId !== cid);
    await storage.put('s2:ci:' + pid, lista);
    if (b.accept) {
      const c = clans.get(cid);
      if (doJogador(pid)) return fail('Você já está em um clã.');
      if (!c) return fail('Clã não encontrado.', 404);
      if (c.members.length >= MAX_CLAN) return fail('Este clã está lotado.');
      c.members.push(pid);
      await salvar(c);
    }
    const meu = doJogador(pid);
    return json({ ok: true, clan: meu ? detalhes(meu) : null, invites: lista, ranking: ranking() });
  }
  if (rota === 'leave') {
    const c = doJogador(pid);
    if (c) await tirar(c, pid);
    return json({ ok: true, ranking: ranking() });
  }

  const c = doJogador(from);
  if (!c) return fail('Você não está em um clã.');
  if (!alvo || alvo === from) return fail('ID inválido.');
  if (rota === 'role') {
    if (c.leaderId !== from) return fail('Apenas o Líder pode nomear Vice-Líder.', 403);
    if (!c.members.includes(alvo)) return fail('Membro inválido.');
    c.viceLeaderIds = viceDe(c).filter(v => v !== alvo);
    if (b.role === 'vice') c.viceLeaderIds.push(alvo);
    await salvar(c);
    return resposta(c);
  }
  if (rota === 'invite') {
    if (c.members.length >= MAX_CLAN) return fail('Seu clã está lotado.');
    if (!players.has(alvo)) return fail('Jogador não encontrado. Peça para ele entrar no jogo.', 404);
    if (doJogador(alvo)) return fail('Esse jogador já está em um clã.');
    const lista = (await convites(alvo)).filter(i => i.clanId !== c.id);
    lista.push({ clanId: c.id, clanName: c.name, clanTag: c.tag, fromName: s(b.fromName).slice(0, 24) || 'Líder', ts: Date.now() });
    await storage.put('s2:ci:' + alvo, lista.slice(-10));
    return resposta(c);
  }
  if (!gestor(c, from)) return fail('Apenas o Líder ou Vice-Líder pode fazer isso.', 403);
  if (rota === 'kick') {
    if (alvo === c.leaderId || !c.members.includes(alvo)) return fail('Membro inválido.');
    if (c.leaderId !== from && viceDe(c).includes(alvo)) return fail('Vice não expulsa outro Vice.', 403);
    await tirar(c, alvo);
    return resposta(c);
  }
  if (rota === 'add' || rota === 'join-respond') {
    c.joinRequests = (c.joinRequests || []).filter(r => r.id !== alvo);
    if (rota === 'add' || b.accept) {
      if (doJogador(alvo)) { await salvar(c); return fail('Esse jogador já está em um clã.'); }
      if (!players.has(alvo)) return fail('Jogador não encontrado.', 404);
      if (c.members.length >= MAX_CLAN) return fail('Seu clã está lotado.');
      c.members.push(alvo);
    }
    await salvar(c);
    return resposta(c);
  }
  return fail('Rota não encontrada.', 404);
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
  const get = id => storage.get('s2:p:' + id);
  const put = p => storage.put('s2:p:' + p.id, p);
  const all = async () => new Map([...(await storage.list({ prefix: 's2:p:' })).values()].map(p => [p.id, p]));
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

  if (['friends/add','friends/respond','friends/remove','friends/send','friends/messages'].includes(path)) {
    const [u, s] = String(req.headers.get('Authorization') || '').replace('Bearer ', '').split(':');
    const quem = path === 'friends/messages' ? q('playerId') : str(path === 'friends/send' ? b.fromId : b.playerId);
    if (u !== quem || !s || (await storage.get('s2:s:' + u)) !== s) return fail('Entre com o Google de novo.', 401);
  }
  if (path === 'login') {
    const tk = String(b.token || '');
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(tk));
    const info = r.ok ? await r.json() : null;
    if (!info || !info.sub || info.aud !== '284078753071-vpqp5kf268i6cjg7oql7jkj40v52o4ni.apps.googleusercontent.com') return fail('Login Google inválido.', 401);
    const id = 'g_' + info.sub, session = crypto.randomUUID() + crypto.randomUUID();
    await storage.put('s2:s:' + id, session);
    return json({ ok: true, id, session });
  }
  if (path === 'save') {
    const [id, session] = String(req.headers.get('Authorization') || '').replace('Bearer ', '').split(':');
    if (!id || !session || (await storage.get('s2:s:' + id)) !== session) return fail('Sessão expirada.', 401);
    if (b.paymentId) {
      const pid = String(b.paymentId).replace(/\D/g, '');
      const r = await fetch('https://rpg-5fg.pages.dev/pix/' + pid);
      const pg = r.ok ? await r.json().catch(() => null) : null;
      if (!pg || pg.user !== id) return fail('Pagamento não encontrado nesta conta.');
      if (['cancelled', 'rejected', 'refunded', 'charged_back'].includes(pg.status)) return json({ ok: false, done: true });
      if (pg.status !== 'approved') return json({ ok: false });
      if (await storage.get('pay:' + pid)) return json({ ok: false, done: true });
      await storage.put('pay:' + pid, { id, item: pg.item, at: Date.now() });
      const QTD = { first_recharge_f: 5000, dia100: 500, dia250: 1250, dia500: 2500, dia1200: 6000, dia2800: 14000 };
      await storage.put('cred:' + id, (Number(await storage.get('cred:' + id)) || 0) + (QTD[pg.item] || 0));
      return json({ ok: true, item: pg.item });
    }
    const atual = await storage.get('s2:sv:' + id);
    if (req.method === 'GET') return json({ ok: true, save: atual || null });
    const sv = b.save;
    if (sv && sv.season !== 1) return fail('Atualize o jogo.', 409);
    if (b.id !== id || !sv || !sv.cls || JSON.stringify(sv).length > 500000) return fail('Dados inválidos.');
    if (atual && atual.createdAt !== sv.createdAt) return fail('Esta conta já tem personagem.', 409);
    const antes = Number(atual && atual.diamonds) || 0;
    const ganho = (Number(sv.diamonds) || 0) - antes;
    if (ganho > 0) {
      const cred = Number(await storage.get('cred:' + id)) || 0;
      const dia = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
      const reg = await storage.get('free:' + id);
      const usado = reg && reg.dia === dia ? reg.usado : 0;
      const pago = Math.min(ganho, cred);
      const gratis = Math.min(ganho - pago, 6000 - usado);
      sv.diamonds = antes + pago + gratis;
      await storage.put('cred:' + id, cred - pago);
      await storage.put('free:' + id, { dia, usado: usado + gratis });
    }
    await storage.put('s2:sv:' + id, sv);
    return json({ ok: true });
  }

  if (path === 'sync') {
    const id = str(b.id);
    if (!id) return fail('id obrigatório');
    const [uid, ses] = String(req.headers.get('Authorization') || '').replace('Bearer ', '').split(':');
    if (uid !== id || !ses || (await storage.get('s2:s:' + id)) !== ses) return fail('Sessão expirada.', 401);
    if (!(await storage.get('s2:sv:' + id))) return json({ ok: true });
    const old = await get(id);
    let name = String(b.name || 'Herói').replace(/\s+/g, ' ').trim().slice(0, 24);
    const owner = await storage.get('s2:n:' + name.toLowerCase());
    if (owner && owner !== id) name = (old && old.name) || 'Herói_' + id.slice(-4);
    else if (name.length >= 3) await storage.put('s2:n:' + name.toLowerCase(), id);
    const n = v => Math.max(0, Number(v) || 0);
    await put({ ...(old || {}), id, name,
      cls: ['tank', 'archer', 'mage'].includes(b.cls) ? b.cls : 'tank',
      level: Math.max(1, n(b.level)), xp: n(b.xp), power: n(b.power),
      towerFloor: Math.max(1, n(b.towerFloor)), duelWins: n(b.duelWins),
      equippedSkin: String(b.equippedSkin || 'default').slice(0, 32),
      equippedMount: b.equippedMount || null, equippedWing: b.equippedWing || null, gender: b.gender,
      inDuelLobby: Boolean(b.inDuelLobby),
      atrib: b.atrib ? { hp: n(b.atrib.hp), dmg: n(b.atrib.dmg), def: n(b.atrib.def), mp: n(b.atrib.mp) } : null,
      equip: (Array.isArray(b.equip) ? b.equip : []).slice(0, 6).filter(x => x && ['weapon','armor','ornament','helmet','necklace','ring'].includes(x.s) && /^b\d{1,2}$/.test(x.b)).map(x => ({ s: x.s, b: x.b, st: Math.min(5, n(x.st)), e: Math.min(99, n(x.e)) })),
      clanCoins: n(b.clanCoins),
      clanTotalCoinsEarned: Math.max(n(old && old.clanTotalCoinsEarned), n(b.clanTotalCoinsEarned), n(b.clanCoins)),
      clanDailyKills: n(b.clanDailyKills), clanDailyDate: String(b.clanDailyDate || '').slice(0, 16),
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

  if (path.startsWith('clan/')) return clanHttp(storage, path.slice(5), b, q, json, fail);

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

function buildDungeon() {
  const rotas = [];
  const app = { get: (p, f) => rotas.push(['GET', p, f]), post: (p, f) => rotas.push(['POST', p, f]) };
// === MASMORRA EM GRUPO (3 JOGADORES • 20 ONDAS • NORMAL E ÉPICA) ===
const dungeonRooms = new Map();

function cleanupDungeonRooms() {
  const now = Date.now();
  for (const [id, r] of dungeonRooms.entries()) {
    if (now - (r.updatedAt || r.createdAt || 0) > 1800000) dungeonRooms.delete(id);
  }
}

function getDungeonBossServerMaxHp(difficulty, wave) {
  const w = Math.max(1, Math.min(20, Number(wave) || 1));
  if (difficulty === 'epic') {
    return Math.round(150000 * Math.pow(1.50, w - 1));
  }
  return Math.round(40000 * Math.pow(1.18, w - 1));
}

function sanitizeDungeonMember(p) {
  return {
    id: String(p.id),
    name: String(p.name || 'Herói').slice(0, 24),
    cls: ['tank', 'archer', 'mage'].includes(p.cls) ? p.cls : 'tank',
    level: Math.max(1, Number(p.level) || 1),
    power: Math.max(0, Number(p.power) || 0),
    equippedSkin: String(p.equippedSkin || 'default'),
    equippedMount: p.equippedMount ? String(p.equippedMount) : null,
    equippedWing: p.equippedWing ? String(p.equippedWing) : null,
    gender: p.gender === 'female' ? 'female' : 'male'
  };
}

app.post('/online/dungeon/create', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const player = b.player;
  if (!player || !player.id) return res.status(400).json({ ok: false, error: 'Jogador inválido.' });
  const difficulty = b.difficulty === 'epic' ? 'epic' : 'normal';
  let roomId = '';
  for (let i = 0; i < 12; i++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const candidate = 'MASM-' + code;
    if (!dungeonRooms.has(candidate)) { roomId = candidate; break; }
  }
  if (!roomId) roomId = 'MASM-' + String(Date.now()).slice(-4);
  const room = {
    id: roomId,
    leaderId: String(player.id),
    difficulty,
    status: 'waiting',
    members: [sanitizeDungeonMember(player)],
    wave: 1,
    bossMaxHp: getDungeonBossServerMaxHp(difficulty, 1),
    bossHp: getDungeonBossServerMaxHp(difficulty, 1),
    readyIds: [],
    goAt: null,
    states: {},
    deadIds: [],
    actions: [],
    seq: 0,
    chestsEarned: 0,
    finished: false,
    victory: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  dungeonRooms.set(roomId, room);
  res.json({ ok: true, room });
});


app.post('/online/dungeon/pair', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const player = b.player;
  if (!player || !player.id) return res.status(400).json({ ok: false, error: 'Jogador inválido.' });
  const difficulty = b.difficulty === 'epic' ? 'epic' : 'normal';
  const entry = sanitizeDungeonMember(player);

  // If already in a waiting room, check if there's another waiting room with space to merge into
  let currentRoom = null;
  for (const r of dungeonRooms.values()) {
    if (r.status === 'waiting' && r.members.some(m => m.id === entry.id)) {
      currentRoom = r;
      break;
    }
  }

  let targetRoom = null;
  for (const r of dungeonRooms.values()) {
    if (r.status === 'waiting' && r.difficulty === difficulty && r.members.length < 3) {
      if (currentRoom && r.id === currentRoom.id) continue;
      targetRoom = r;
      break;
    }
  }

  if (targetRoom) {
    if (currentRoom) {
      currentRoom.members = currentRoom.members.filter(m => m.id !== entry.id);
      if (currentRoom.members.length === 0) dungeonRooms.delete(currentRoom.id);
      else if (currentRoom.leaderId === entry.id) currentRoom.leaderId = currentRoom.members[0].id;
    }
    const idx = targetRoom.members.findIndex(m => m.id === entry.id);
    if (idx >= 0) targetRoom.members[idx] = entry;
    else targetRoom.members.push(entry);
    targetRoom.updatedAt = Date.now();
    return res.json({ ok: true, room: targetRoom, paired: true });
  }

  if (currentRoom) {
    currentRoom.difficulty = difficulty;
    currentRoom.bossMaxHp = getDungeonBossServerMaxHp(difficulty, 1);
    currentRoom.bossHp = currentRoom.bossMaxHp;
    currentRoom.updatedAt = Date.now();
    return res.json({ ok: true, room: currentRoom, paired: false });
  }

  let roomId = '';
  for (let i = 0; i < 12; i++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const candidate = 'MASM-' + code;
    if (!dungeonRooms.has(candidate)) { roomId = candidate; break; }
  }
  if (!roomId) roomId = 'MASM-' + String(Date.now()).slice(-4);
  const room = {
    id: roomId,
    leaderId: entry.id,
    difficulty,
    status: 'waiting',
    members: [entry],
    wave: 1,
    bossMaxHp: getDungeonBossServerMaxHp(difficulty, 1),
    bossHp: getDungeonBossServerMaxHp(difficulty, 1),
    readyIds: [],
    goAt: null,
    states: {},
    deadIds: [],
    actions: [],
    seq: 0,
    chestsEarned: 0,
    finished: false,
    victory: false,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  dungeonRooms.set(roomId, room);
  res.json({ ok: true, room, paired: false });
});

app.get('/online/dungeon/room/:id', (req, res) => {
  cleanupDungeonRooms();
  const roomId = String(req.params.id || '').trim().toUpperCase();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo da Masmorra não encontrado ou expirado.' });
  res.json({ ok: true, room });
});

app.post('/online/dungeon/join', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const player = b.player;
  if (!roomId || !player || !player.id) return res.status(400).json({ ok: false, error: 'Dados inválidos.' });
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo ' + roomId + ' não encontrado.' });
  if (room.status === 'playing') {
    const isMember = room.members.some(m => m.id === String(player.id));
    if (!isMember) return res.status(409).json({ ok: false, error: 'Esta masmorra já começou!' });
  }
  const entry = sanitizeDungeonMember(player);
  const idx = room.members.findIndex(m => m.id === entry.id);
  if (idx >= 0) {
    room.members[idx] = entry;
  } else {
    if (room.members.length >= 3) return res.status(409).json({ ok: false, error: 'Grupo já está cheio (3/3).' });
    room.members.push(entry);
  }
  room.updatedAt = Date.now();
  res.json({ ok: true, room });
});

app.post('/online/dungeon/leave', (req, res) => {
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (room && playerId) {
    room.members = room.members.filter(m => m.id !== playerId);
    room.readyIds = (room.readyIds || []).filter(id => id !== playerId);
    if (room.states) delete room.states[playerId];
    if (room.members.length === 0) {
      dungeonRooms.delete(roomId);
    } else {
      if (room.leaderId === playerId) room.leaderId = room.members[0].id;
      room.updatedAt = Date.now();
    }
  }
  res.json({ ok: true });
});

app.post('/online/dungeon/difficulty', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const difficulty = b.difficulty === 'epic' ? 'epic' : 'normal';
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo não encontrado.' });
  if (room.leaderId !== playerId) return res.status(403).json({ ok: false, error: 'Apenas o líder pode mudar a dificuldade.' });
  if (room.status !== 'waiting') return res.status(400).json({ ok: false, error: 'A masmorra já está em andamento.' });
  room.difficulty = difficulty;
  room.bossMaxHp = getDungeonBossServerMaxHp(difficulty, 1);
  room.bossHp = room.bossMaxHp;
  room.updatedAt = Date.now();
  res.json({ ok: true, room });
});


app.post('/online/dungeon/chat', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo não encontrado.' });
  const text = String(b.text || '').trim().slice(0, 220);
  if (!text) return res.json({ ok: true, chat: room.chat || [] });
  if (!Array.isArray(room.chat)) room.chat = [];
  room.chat.push({
    id: String(b.id || ''),
    name: String(b.name || 'Herói').slice(0, 24),
    text,
    ts: Date.now()
  });
  if (room.chat.length > 40) room.chat = room.chat.slice(-40);
  room.updatedAt = Date.now();
  res.json({ ok: true, chat: room.chat });
});

app.post('/online/dungeon/start', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.status(404).json({ ok: false, error: 'Grupo não encontrado.' });
  if (room.leaderId !== playerId) return res.status(403).json({ ok: false, error: 'Apenas o líder pode iniciar a masmorra.' });
  if (room.members.length < 1) {
    return res.status(400).json({ ok: false, error: 'Grupo vazio.' });
  }
  room.status = 'playing';
  room.wave = 1;
  room.bossMaxHp = getDungeonBossServerMaxHp(room.difficulty, 1);
  room.bossHp = room.bossMaxHp;
  room.readyIds = [];
  room.goAt = null;
  room.states = {};
  room.deadIds = [];
  room.actions = [];
  room.seq = 0;
  room.chestsEarned = 0;
  room.waiting = false;
  room.finished = false;
  room.victory = false;
  room.updatedAt = Date.now();
  res.json({ ok: true, room });
});

app.post('/online/dungeon/ready', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (!room) return res.json({ ok: true, allReady: true, activeCount: 3, totalCount: 3, remainingMs: 0 });
  if (!Array.isArray(room.readyIds)) room.readyIds = [];
  if (playerId && !room.readyIds.includes(playerId)) room.readyIds.push(playerId);
  const totalCount = Math.max(1, (room.members || []).length);
  const activeCount = room.readyIds.length;
  const allReady = activeCount >= totalCount;
  if (allReady && !room.goAt) {
    room.goAt = Date.now() + 5000;
  }
  room.updatedAt = Date.now();
  res.json({
    ok: true,
    allReady,
    activeCount,
    totalCount,
    goAt: room.goAt || null,
    remainingMs: room.goAt ? Math.max(0, room.goAt - Date.now()) : 5000
  });
});

app.post('/online/dungeon/sync', (req, res) => {
  cleanupDungeonRooms();
  const b = req.body || {};
  const roomId = String(b.roomId || '').trim().toUpperCase();
  const playerId = String(b.playerId || '').trim();
  const room = dungeonRooms.get(roomId);
  if (!room || !playerId) return res.json({ ok: false });

  const isDead = !!b.dead || (Number(b.hp) <= 0);
  room.states[playerId] = {
    id: playerId,
    x: Number(b.x) || 0,
    y: Number(b.y) || 0,
    vx: Number(b.vx) || 0,
    vy: Number(b.vy) || 0,
    facing: Number(b.facing) || 0,
    walkAnim: Number(b.walkAnim) || 0,
    atkAnim: Number(b.atkAnim) || 0,
    hp: Math.max(0, Number(b.hp) || 0),
    maxHp: Math.max(1, Number(b.maxHp) || 1),
    dead: isDead,
    ts: Date.now()
  };

  if (!Array.isArray(room.deadIds)) room.deadIds = [];
  if (isDead && !room.deadIds.includes(playerId)) {
    room.deadIds.push(playerId);
  } else if (!isDead && room.deadIds.includes(playerId)) {
    room.deadIds = room.deadIds.filter(id => id !== playerId);
  }

  const dmg = Math.max(0, Number(b.damageDealt) || 0);
  const clientWave = Number(b.wave) || 1;
  if (playerId === room.leaderId && b.bossState && clientWave === room.wave && !room.finished) {
    room.bossState = {
      x: Number(b.bossState.x) || 0,
      y: Number(b.bossState.y) || 0,
      vx: Number(b.bossState.vx) || 0,
      vy: Number(b.bossState.vy) || 0,
      facing: Number(b.bossState.facing) || 0,
      ts: Date.now()
    };
  }
  if (!room.finished && dmg > 0 && !room.waiting && clientWave === room.wave) {
    room.bossHp = Math.max(0, room.bossHp - dmg);
    if (room.bossHp <= 0) {
      room.chestsEarned = Math.max(room.chestsEarned || 0, room.wave);
      room.bossState = null;
      if (room.wave >= 20) {
        room.finished = true;
        room.victory = true;
        room.status = 'finished';
      } else {
        room.wave += 1;
        room.waiting = true;
        room.nextReady = [];
        room.bossMaxHp = getDungeonBossServerMaxHp(room.difficulty, room.wave);
        room.bossHp = room.bossMaxHp;
      }
    }
  }

  const vivos = room.members.filter(m => !room.deadIds.includes(m.id) && room.states[m.id] && Date.now() - room.states[m.id].ts < 10000);
  if (room.waiting) {
    if (b.nextReady && clientWave === room.wave && !room.nextReady.includes(playerId)) room.nextReady.push(playerId);
    if (vivos.length && vivos.every(m => room.nextReady.includes(m.id))) room.waiting = false;
  }

  if (!room.finished && room.members.length > 0) {
    const allDead = room.members.every(m => room.deadIds.includes(m.id));
    if (allDead) {
      room.finished = true;
      room.victory = false;
      room.status = 'finished';
    }
  }

  if (Array.isArray(b.actions)) {
    for (const act of b.actions.slice(0, 10)) {
      room.seq += 1;
      room.actions.push(Object.assign({}, act, { seq: room.seq, fromId: playerId, ts: Date.now() }));
    }
    if (room.actions.length > 100) room.actions = room.actions.slice(-100);
  }

  const sinceSeq = Number(b.sinceSeq) || 0;
  const allies = {};
  for (const m of room.members) {
    if (m.id !== playerId && room.states[m.id]) allies[m.id] = room.states[m.id];
  }
  const allyActions = room.actions.filter(a => a.fromId !== playerId && a.seq > sinceSeq);
  room.updatedAt = Date.now();

  res.json({
    ok: true,
    isLeader: playerId === room.leaderId,
    leaderId: room.leaderId,
    wave: room.wave,
    waiting: !!room.waiting,
    readyCount: vivos.filter(m => (room.nextReady || []).includes(m.id)).length,
    readyTotal: vivos.length,
    bossHp: room.bossHp,
    bossMaxHp: room.bossMaxHp,
    bossState: room.bossState || null,
    chestsEarned: room.chestsEarned || 0,
    finished: !!room.finished,
    victory: !!room.victory,
    allDead: room.finished && !room.victory,
    deadIds: room.deadIds,
    allies,
    allyActions,
    lastSeq: room.seq
  });
});


  return rotas;
}
async function dungeonHttp(rotas, req) {
  const headers = {
    'Access-Control-Allow-Origin': req.headers.get('Origin') || '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': req.headers.get('Access-Control-Request-Headers') || 'Content-Type',
    'Cache-Control': 'no-store', 'Vary': 'Origin'
  };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const path = new URL(req.url).pathname;
  const body = req.method === 'POST' ? ((await req.json().catch(() => null)) || {}) : {};
  for (const [metodo, rota, fn] of rotas) {
    const base = rota.replace(':id', '');
    const temId = base !== rota;
    if (metodo !== req.method || (temId ? !path.startsWith(base) : path !== rota)) continue;
    let status = 200, saida = null;
    const res = { status(c) { status = c; return res; }, json(o) { saida = Response.json(o, { status, headers }); return saida; } };
    fn({ body, params: { id: temId ? decodeURIComponent(path.slice(base.length)) : '' }, query: {} }, res);
    return saida;
  }
  return Response.json({ ok: false, error: 'Rota nao encontrada.' }, { status: 404, headers });
}
