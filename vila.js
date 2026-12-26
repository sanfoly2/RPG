import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function criarVila({ npcs, saida }) {
  const cena = new THREE.Scene(); cena.background = new THREE.Color(0x9cc3da); cena.fog = new THREE.Fog(0x9cc3da, 36, 85);
  cena.add(new THREE.HemisphereLight(0xdde9ff, 0x4a5a30, 1.5));
  const sol = new THREE.DirectionalLight(0xffe3b8, 2.4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 90 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.05; cena.add(sol, sol.target);
  let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const tex = (base, pinta, rx = 1, ry = rx) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 256, 256); pinta(g);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const manchas = (g, cores, q, r) => { for (let i = 0; i < q; i++) { g.fillStyle = cores[i % cores.length]; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * r, 0, 7); g.fill(); } };
  const pedras = g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 105 + rnd() * 70 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 22})`; g.beginPath(); g.ellipse(x * 32 + (y % 2) * 16 + rnd() * 4, y * 32 + 16, 13 + rnd() * 3, 12 + rnd() * 3, rnd(), 0, 7); g.fill(); } };
  const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, ...o });
  const cor = c => mat({ color: c, flatShading: true });
  const grama = mat({ map: tex('#4f7a2e', g => manchas(g, ['#446b27', '#5c8a35', '#6d9a3c', '#3d6123'], 2500, 4), 50) });
  const pedra = mat({ map: tex('#5d5346', pedras, 4) }), muro = mat({ map: tex('#6a6055', pedras, 2) });
  const terra = mat({ map: tex('#8a6a43', g => manchas(g, ['#775835', '#9a7a50', '#6d5232'], 900, 5), 10, 2) });
  const parede = mat({ map: tex('#e3d3b0', g => { manchas(g, ['#d6c49c', '#eadcbc'], 500, 6); g.strokeStyle = '#4a2f1b'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 120); g.lineTo(256, 120); g.moveTo(0, 256); g.lineTo(128, 120); g.lineTo(256, 256); g.stroke(); }) });
  const telha = c => mat({ map: tex(c, g => { for (let y = 0; y < 256; y += 32) for (let x = -16; x < 256; x += 32) { g.strokeStyle = '#0006'; g.lineWidth = 4; g.beginPath(); g.arc(x + (y / 32 % 2) * 16 + 16, y + 12, 16, 0, Math.PI); g.stroke(); } }, 0.7) });
  const telhados = [telha('#8e3b2b'), telha('#35556e'), telha('#6b4a2c')];
  const madeira = cor(0x5a3a20), folhas = [cor(0x3f7a2c), cor(0x568f32), cor(0x2f6233)], rocha = cor(0x8b877e), pano = cor(0xb23a3a), branco = cor(0xe8e2d0);
  const luz = new THREE.MeshStandardMaterial({ color: 0xffc56b, emissive: 0xffa53a, emissiveIntensity: 1.6 });
  const lotes = new Map();
  const M = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const poe = (geo, m, mt) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(mt); if (!lotes.has(m)) lotes.set(m, []); lotes.get(m).push(g); };
  const cubo = new THREE.BoxGeometry(1, 1, 1), cil = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), bola = new THREE.IcosahedronGeometry(1, 1), cone = new THREE.ConeGeometry(1, 1, 8);
  const circulos = [], caixas = [];
  const piso = (geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.rotation.set(-Math.PI / 2, 0, ry); o.position.set(x, y, z); o.receiveShadow = true; cena.add(o); };
  piso(new THREE.PlaneGeometry(220, 220), grama, 0, 0, 0);
  const dist = Math.hypot(saida.x, saida.z), ang = Math.atan2(-saida.z, saida.x);
  piso(new THREE.PlaneGeometry(dist + 30, 4), terra, Math.cos(ang) * (dist + 30) / 2, 0.02, -Math.sin(ang) * (dist + 30) / 2, ang);
  piso(new THREE.CircleGeometry(10, 48), pedra, 0, 0.04, 0);
  poe(new THREE.TorusGeometry(10, 0.22, 6, 60), muro, M(0, 0.05, 0, 0, 1, 1, 1, Math.PI / 2));
  const naEstrada = (x, z, r) => { const t = Math.max(0, (x * saida.x + z * saida.z) / (dist * dist)); return Math.hypot(x - saida.x * t, z - saida.z * t) < r; };
  [[-13, -9], [-4, -15], [7, -14], [14, -9], [-15, 4], [-9, 13], [4, 15], [13, 10]].forEach(([x, z], i) => {
    if (naEstrada(x, z, 4.5)) return;
    const ry = Math.atan2(-x, -z), base = M(x, 0, z, ry), w = 4.6, d = 3.8, P = (g, m, t) => poe(g, m, base.clone().multiply(t));
    P(cubo, muro, M(0, 0.3, 0, 0, w + 0.2, 0.6, d + 0.2)); P(cubo, parede, M(0, 1.9, 0, 0, w, 2.6, d));
    const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.5, 0); s.lineTo(w / 2 + 0.5, 0); s.lineTo(0, 2.1); s.closePath();
    const t = new THREE.ExtrudeGeometry(s, { depth: d + 0.7, bevelEnabled: false }); t.translate(0, 0, -(d + 0.7) / 2); P(t, telhados[i % 3], M(0, 3.2, 0));
    P(cubo, madeira, M(0, 1.1, d / 2 + 0.05, 0, 0.9, 1.7, 0.12));
    for (const lx of [-1.5, 1.5]) { P(cubo, madeira, M(lx, 2, d / 2 + 0.04, 0, 0.9, 0.9, 0.1)); P(cubo, luz, M(lx, 2, d / 2 + 0.08, 0, 0.66, 0.66, 0.1)); }
    P(cubo, muro, M(1.3, 4.4, -0.8, 0, 0.6, 1.8, 0.6));
    caixas.push([x, z, ry, w / 2 + 0.3, d / 2 + 0.3]);
  });
  const arvore = (x, z, e, tipo) => {
    poe(cil, madeira, M(x, e, z, 0, 0.45 * e, 2 * e, 0.45 * e));
    if (tipo === 2) for (let k = 0; k < 3; k++) poe(cone, folhas[2], M(x, (2 + k * 0.9) * e, z, rnd() * 6, (1.6 - k * 0.4) * e, 1.6 * e, (1.6 - k * 0.4) * e));
    else for (const [ox, oy, oz, r] of [[0, 3, 0, 1.4], [0.9, 2.5, 0.3, 0.9], [-0.8, 2.6, -0.4, 1], [0.1, 3.9, 0.2, 0.9]]) poe(bola, folhas[tipo], M(x + ox * e, oy * e, z + oz * e, rnd() * 6, r * e));
    circulos.push([x, z, 0.4 * e]);
  };
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = 19 + rnd() * 34, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!naEstrada(x, z, 4)) arvore(x, z, 0.8 + rnd() * 0.6, i % 3); }
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, r = 11 + rnd() * 30, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!naEstrada(x, z, 3)) poe(bola, rocha, M(x, 0.1, z, rnd() * 6, 0.2 + rnd() * 0.5, 0.2 + rnd() * 0.3)); }
  for (const [x, z] of [[-6.6, -0.6], [6.6, -0.6], [-4.3, 4.3], [4.3, 4.3]]) {
    poe(cil, madeira, M(x, 1.2, z, 0, 0.18, 2.4, 0.18)); poe(cubo, luz, M(x, 2.55, z, 0, 0.32)); poe(cone, madeira, M(x, 2.9, z, 0, 0.35)); circulos.push([x, z, 0.2]);
  }
  for (const [x, z, ry] of [[-3, 7.5, 0], [3, 7.5, 0], [-8, -4.5, 1.1], [8.3, -5, -1.1]]) { poe(cubo, madeira, M(x, 0.45, z, ry, 1.8, 0.14, 0.6)); poe(cubo, madeira, M(x, 0.22, z, ry, 1.6, 0.44, 0.14)); circulos.push([x, z, 0.7]); }
  const bx = 8, bz = 6;
  poe(cubo, madeira, M(bx, 0.5, bz, 0, 2.4, 1, 1.1)); circulos.push([bx, bz, 1.2]);
  for (const k of [-1.15, 1.15]) poe(cil, madeira, M(bx + k, 1.4, bz, 0, 0.12, 2.8, 0.12));
  for (let k = 0; k < 6; k++) poe(cubo, k % 2 ? branco : pano, M(bx - 1.1 + k * 0.44, 2.8, bz, 0, 0.44, 0.1, 1.7, 0.2));
  for (let k = 0; k < 14; k++) poe(bola, k % 2 ? pano : luz, M(bx - 0.9 + rnd() * 1.8, 1.1, bz - 0.3 + rnd() * 0.6, 0, 0.14));
  const fz = -6;
  poe(new THREE.TorusGeometry(2.3, 0.3, 8, 32), muro, M(0, 0.45, fz, 0, 1, 1, 1, Math.PI / 2));
  poe(new THREE.CylinderGeometry(2.3, 2.5, 0.4, 32), muro, M(0, 0.2, fz));
  poe(cil, muro, M(0, 1.2, fz, 0, 0.6, 1.8, 0.6)); poe(new THREE.CylinderGeometry(1, 0.4, 0.35, 20), muro, M(0, 2.1, fz));
  circulos.push([0, fz, 2.6]);
  const tAgua = tex('#2f8fc4', g => manchas(g, ['#57b4e0', '#9bdcf5', '#2578ab'], 260, 7), 2);
  const agua = mat({ map: tAgua, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.88 });
  piso(new THREE.CircleGeometry(2.2, 32), agua, 0, 0.5, fz);
  const gotas = new THREE.BufferGeometry(); gotas.setAttribute('position', new THREE.BufferAttribute(new Float32Array(720), 3));
  const jato = new THREE.Points(gotas, new THREE.PointsMaterial({ color: 0xcdefff, size: 0.13, transparent: true, opacity: 0.85 })); jato.frustumCulled = false; cena.add(jato);
  for (const [m, gs] of lotes) { const o = new THREE.Mesh(mergeGeometries(gs), m); o.castShadow = m !== luz; o.receiveShadow = true; cena.add(o); }
  const solto = (geo, m, q, r0, r1, sy, y) => {
    const im = new THREE.InstancedMesh(geo, m, q); im.receiveShadow = true;
    for (let i = 0; i < q; i++) { let x, z; do { const a = rnd() * 6.283, r = r0 + rnd() * r1; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (naEstrada(x, z, 2.3)); const e = 0.6 + rnd() * 0.8; im.setMatrixAt(i, M(x, y * e, z, rnd() * 6, e, e * sy, e)); }
    cena.add(im);
  };
  solto(new THREE.ConeGeometry(0.09, 0.4, 3), folhas[1], 3500, 10.6, 30, 1, 0.2);
  for (const c of [0xf4d03f, 0xe86a92, 0xf2f2f2]) solto(new THREE.IcosahedronGeometry(0.09, 0), cor(c), 120, 10.6, 22, 1, 0.22);
  const gente = npcs.map((p, i) => {
    const g = new THREE.Group(), roupa = cor(p.c), pele = cor(0xd9a982), cabelo = cor([0xe8e8e8, 0x6b3b1f, 0x8a8a8a][i % 3]);
    const P = (geo, m, x, y, z, sx, sy = sx, sz = sx, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.z = rz; o.castShadow = true; g.add(o); };
    P(new THREE.CylinderGeometry(0.26, 0.48, 1.1, 10), roupa, 0, 0.6, 0, 1);
    P(bola, roupa, 0, 1.2, 0, 0.34, 0.38, 0.26); P(cil, madeira, 0, 0.92, 0, 0.66, 0.1, 0.56);
    P(bola, pele, 0, 1.73, 0, 0.23); P(bola, cabelo, 0, 1.82, -0.05, 0.26, 0.22, 0.26);
    if (i !== 1) P(cone, cabelo, 0, 1.5, 0.18, 0.14, -0.34, 0.1);
    for (const k of [-1, 1]) { P(cil, roupa, k * 0.4, 1.1, 0, 0.17, 0.66, 0.17, k * 0.25); P(bola, pele, k * 0.49, 0.74, 0, 0.09); P(bola, madeira, k * 0.08, 1.75, 0.21, 0.03); }
    if (i === 0) { P(cil, madeira, 0.6, 1, 0.05, 0.08, 2, 0.08); P(bola, luz, 0.6, 2.1, 0.05, 0.14); }
    g.position.set(p.x, 0.05, p.z); g.rotation.y = Math.atan2(-p.x, 3 - p.z); g.scale.setScalar(1.2); cena.add(g); return g;
  });
  let tempo = 0;
  const livre = (x, z) => !circulos.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.3) && !caixas.some(([a, b, ry, w, d]) => { const X = x - a, Z = z - b, c = Math.cos(ry), s = Math.sin(ry); return Math.abs(X * c - Z * s) < w && Math.abs(X * s + Z * c) < d; });
  function quadro(dt, h) {
    tempo += dt; sol.position.set(h.x + 18, 30, h.z + 12); sol.target.position.set(h.x, 0, h.z);
    tAgua.offset.set(Math.sin(tempo * 0.4) * 0.1, tempo * 0.12);
    const p = gotas.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = (tempo * 0.9 + i / p.count * 7) % 1, a = (i % 12) * 0.5236; p.setXYZ(i, Math.cos(a) * t * 1.9, 2.3 + t * 1.8 - t * t * 3.6, fz + Math.sin(a) * t * 1.9); }
    p.needsUpdate = true; gente.forEach((g, i) => { g.scale.y = 1.2 + Math.sin(tempo * 2 + i * 2) * 0.012; });
  }
  return { cena, quadro, livre };
}
