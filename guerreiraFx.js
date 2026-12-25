// Efeitos leves da guerreira (sem luzes, so formas simples)
let T, cena, mapa, lista = [], rodando = false;
export function iniciar(three, scene, conv) { T = three; cena = scene; mapa = conv; }
function mat(cor, op, add) {
  return new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending });
}
function malha(g, geo, cor, op, add = true) { const m = new T.Mesh(geo, mat(cor, op, add)); m.renderOrder = 30; g.add(m); return m; }
function chao(g, geo, cor, op, add) { const m = malha(g, geo, cor, op, add); m.rotation.x = -Math.PI / 2; m.position.y = 0.06; return m; }
function raio(r) { const a = mapa(0, 0), b = mapa(r, 0), c = mapa(0, r); return { x: Math.abs(b.wx - a.wx), z: Math.abs(c.wz - a.wz) }; }
function novo(dur, passo) {
  const g = new T.Group(); cena.add(g);
  lista.push({ g, dur, passo, t0: performance.now() });
  if (!rodando) { rodando = true; requestAnimationFrame(girar); }
  return g;
}
function girar() {
  const agora = performance.now();
  lista = lista.filter(e => {
    const t = (agora - e.t0) / 1000;
    if (t < e.dur && e.g.parent && e.passo(t) !== false) return true;
    if (e.g.parent) e.g.parent.remove(e.g);
    e.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return false;
  });
  if (lista.length) requestAnimationFrame(girar); else rodando = false;
}
export function escudo(u, dur = 3) {
  if (!cena || !u) return;
  let bolha, rede, anel;
  const g = novo(dur, t => {
    if (u.hp <= 0) return false;
    const p = mapa(u.x, u.y); g.position.set(p.wx, 0, p.wz);
    const bateu = performance.now() - (u._lastImmuneFloat || 0) < 160;
    const some = Math.min(1, t * 6, (dur - t) * 3);
    bolha.material.opacity = (bateu ? 0.5 : 0.13) * some;
    rede.material.opacity = (bateu ? 0.9 : 0.4) * some;
    anel.material.opacity = 0.7 * some;
    rede.rotation.y = t * 1.6; anel.rotation.z = -t * 2.5;
  });
  bolha = malha(g, new T.SphereGeometry(1.15, 18, 12), 0xfde047, 0.13);
  rede = malha(g, new T.IcosahedronGeometry(1.2, 1), 0xfff3b0, 0.4); rede.material.wireframe = true;
  bolha.position.y = rede.position.y = 1.0;
  anel = chao(g, new T.RingGeometry(0.9, 1.15, 6), 0xf59e0b, 0.7, true);
}
export function puxao(u, alvos, r = 270) {
  if (!cena || !u) return;
  const R = raio(r), cima = new T.Vector3(0, 1, 0);
  let onda; const cordas = [];
  const g = novo(0.5, t => {
    const p = mapa(u.x, u.y), k = Math.min(1, t / 0.35);
    onda.position.set(p.wx, 0.06, p.wz);
    onda.scale.set(R.x * (1 - 0.85 * k), R.z * (1 - 0.85 * k), 1);
    onda.material.opacity = 0.8 * (1 - t / 0.5);
    for (const c of cordas) {
      const q = mapa(c.alvo.x, c.alvo.y), v = new T.Vector3(q.wx - p.wx, 0, q.wz - p.wz), n = v.length() || 0.01;
      c.m.position.set(p.wx + v.x / 2, 0.9, p.wz + v.z / 2);
      c.m.scale.set(1, n, 1);
      c.m.quaternion.setFromUnitVectors(cima, v.normalize());
      c.m.material.opacity = 0.9 * (1 - t / 0.5);
    }
  });
  onda = chao(g, new T.RingGeometry(0.9, 1, 40), 0x38bdf8, 0.8, true);
  for (const alvo of alvos || []) cordas.push({ alvo, m: malha(g, new T.CylinderGeometry(0.05, 0.05, 1, 6, 1, true), 0x7dd3fc, 0.9) });
}
export function ult(x, y, r = 195, aviso = 1) {
  if (!cena) return;
  const R = raio(r), queda = 0.28;
  let fundo, borda, cheio, espada, onda;
  const g = novo(aviso + 0.6, t => {
    const antes = t < aviso, k = Math.min(1, t / aviso), d = Math.max(0, t - aviso) / 0.6;
    fundo.visible = borda.visible = cheio.visible = antes;
    cheio.scale.set(R.x * k, R.z * k, 1);
    borda.material.opacity = 0.7 + 0.3 * Math.sin(t * 18);
    espada.visible = t > aviso - queda;
    const f = Math.min(1, Math.max(0, (t - (aviso - queda)) / queda));
    espada.position.y = 9 * (1 - f * f);
    espada.children.forEach(c => { c.material.opacity = 0.95 * (1 - d * d); });
    onda.visible = !antes;
    onda.scale.set(R.x * (0.3 + 0.9 * d), R.z * (0.3 + 0.9 * d), 1);
    onda.material.opacity = 1 - d;
  });
  const p = mapa(x, y); g.position.set(p.wx, 0, p.wz);
  const disco = (cor, op) => { const m = chao(g, new T.CircleGeometry(1, 40), cor, op, false); m.scale.set(R.x, R.z, 1); return m; };
  fundo = disco(0xdc2626, 0.22); cheio = disco(0xef4444, 0.35);
  borda = chao(g, new T.RingGeometry(0.93, 1, 48), 0xff2d2d, 0.9, false); borda.scale.set(R.x, R.z, 1);
  onda = chao(g, new T.RingGeometry(0.82, 1, 48), 0xfbbf24, 1, true);
  espada = new T.Group(); g.add(espada);
  const parte = (geo, cor, py) => { const m = malha(espada, geo, cor, 0.95, false); m.position.y = py; return m; };
  parte(new T.BoxGeometry(0.55, 2.6, 0.14), 0xfde68a, 2.0);
  parte(new T.BoxGeometry(0.12, 2.5, 0.18), 0xffffff, 2.0);
  parte(new T.ConeGeometry(0.39, 0.7, 4), 0xfde68a, 0.35).rotation.x = Math.PI;
  parte(new T.BoxGeometry(1.4, 0.22, 0.3), 0xf59e0b, 3.4);
  parte(new T.CylinderGeometry(0.1, 0.1, 0.8, 8), 0x7c2d12, 3.9);
  parte(new T.SphereGeometry(0.18, 10, 8), 0xf59e0b, 4.4);
}
