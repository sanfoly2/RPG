export class GameRoom {
  constructor(state) { this.sessions = new Map(); this.profiles = new Map(); }
  async fetch(req) {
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
    const url = new URL(req.url);
    const room = url.searchParams.get('room') || 'sanctuary';
    const stub = env.GAME_ROOM.get(env.GAME_ROOM.idFromName(room));
    return stub.fetch(req);
  }
};
