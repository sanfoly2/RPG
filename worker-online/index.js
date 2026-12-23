export class GameRoom {
  constructor(state) { this.sessions = new Map(); }
  async fetch(req) {
    const url = new URL(req.url);
    const id = url.searchParams.get('id') || crypto.randomUUID();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    this.sessions.set(id, server);
    server.addEventListener('message', ev => {
      try {
        const msg = JSON.parse(ev.data);
        msg.id = id;
        const out = JSON.stringify(msg);
        for (const [oid, ws] of this.sessions) {
          if (oid !== id && ws.readyState === 1) ws.send(out);
        }
      } catch(_) {}
    });
    const bye = () => {
      this.sessions.delete(id);
      const out = JSON.stringify({ t: 'leave', id });
      for (const [, ws] of this.sessions) if (ws.readyState === 1) ws.send(out);
    };
    server.addEventListener('close', bye);
    server.addEventListener('error', bye);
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
