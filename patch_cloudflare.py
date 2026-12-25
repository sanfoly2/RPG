import re
W='worker-online/index.js'
w=open(W).read(); s=open('server.js').read(); g=open('game.js').read()
def troca(t,a,b,n=1):
    assert t.count(a)==n, 'Nao achei (nada foi alterado): '+a
    return t.replace(a,b)
a=s.index('// === MASMORRA EM GRUPO'); b=s.index('// === AMIGOS SALVOS')
assert 'room.waiting' in s[a:b], 'server.js sem o patch_pronto'
assert 'buildDungeon' not in w, 'Worker ja foi alterado'
w=troca(w,"this.rooms = new Map(); this.storage","this.rooms = new Map(); this.dungeon = buildDungeon(); this.storage")
w=troca(w,"if (new URL(req.url).pathname.startsWith('/online/arena/')) return arenaHttp(this.rooms, req);",
 "if (new URL(req.url).pathname.startsWith('/online/dungeon/')) return dungeonHttp(this.dungeon, req);\n    if (new URL(req.url).pathname.startsWith('/online/arena/')) return arenaHttp(this.rooms, req);")
w=troca(w,"if (new URL(req.url).pathname.startsWith('/online/arena/')) return env.",
 "if (new URL(req.url).pathname.startsWith('/online/dungeon/')) return env.GAME_ROOM.get(env.GAME_ROOM.idFromName('dungeon_rooms')).fetch(req);\n    if (new URL(req.url).pathname.startsWith('/online/arena/')) return env.")
w+="""
function buildDungeon() {
  const rotas = [];
  const app = { get: (p, f) => rotas.push(['GET', p, f]), post: (p, f) => rotas.push(['POST', p, f]) };
"""+s[a:b]+"""  return rotas;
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
"""
n=g.count("PAYMENT_API_URL + '/online/dungeon/")
assert n>0, 'Nao achei as chamadas da masmorra no game.js'
g=g.replace("PAYMENT_API_URL + '/online/dungeon/","ARENA_API_URL + '/online/dungeon/")
g=troca(g,"setInterval(flushDungeonSync, 65)","setInterval(flushDungeonSync, 150)")
open(W,'w').write(w); open('game.js','w').write(g)
h=open('index.html').read()
h=re.sub(r'(game\.js\?v=)(\d+)', lambda m:m[1]+str(int(m[2])+1), h)
open('index.html','w').write(h)
c=open('sw.js').read()
c=re.sub(r'(epicos-core-v)(\d+)', lambda m:m[1]+str(int(m[2])+1), c)
open('sw.js','w').write(c)
print('OK', n, 'chamadas movidas')
