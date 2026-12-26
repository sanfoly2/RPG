import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz));
const bola = new THREE.IcosahedronGeometry(1, 1), cil = new THREE.CylinderGeometry(1, 1, 1, 8), cubo = new THREE.BoxGeometry(1, 1, 1), cone = new THREE.ConeGeometry(1, 1, 7);
const osso = (a, b, r) => { const d = V3(...b).sub(V3(...a)), l = d.length(); return new THREE.Matrix4().compose(V3(...a).addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(r, l, r)); };
function junta(lista) {
  return mergeGeometries(lista.map(([geo, c, m]) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); g.deleteAttribute('uv');
    const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }));
}
const pele = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true });
const brilho = new THREE.MeshBasicMaterial({ vertexColors: true });
const moldes = {};
function molde(tipo, chefe) {
  const C = [], O = [], A = [], B = []; let ya = 0;
  if (tipo === 'morcego') {
    C.push([bola, 0x3a2e44, M(0, 0, 0, 0.28, 0.34, 0.26)], [bola, 0x46384f, M(0, 0.3, 0.12, 0.2)]);
    for (const k of [-1, 1]) { C.push([cone, 0x3a2e44, M(k * 0.12, 0.55, 0.1, 0.08, 0.26, 0.08)]); O.push([bola, 0xff5a36, M(k * 0.08, 0.34, 0.31, 0.045)]); const L = k < 0 ? A : B; for (const [x, z, w] of [[0.45, 0, 0.42], [0.95, -0.1, 0.3], [1.3, -0.22, 0.16]]) L.push([cubo, 0x2a2033, M(k * x, 0.05, z, 0.5, 0.035, w)]); L.push([cil, 0x5a4a66, osso([k * 0.2, 0.08, 0.15], [k * 1.4, 0.08, -0.15], 0.035)]); }
  } else if (tipo === 'sapo') {
    C.push([bola, 0x4f7a2a, M(0, 0.42, 0, 0.6, 0.42, 0.65)], [bola, 0xb8c46a, M(0, 0.3, 0.18, 0.45, 0.28, 0.5)]);
    for (const k of [-1, 1]) { C.push([bola, 0x5c8a35, M(k * 0.27, 0.8, 0.3, 0.19)]); O.push([bola, 0xffd23a, M(k * 0.28, 0.83, 0.44, 0.09)]); const L = k < 0 ? A : B; L.push([cil, 0x42691f, osso([k * 0.45, 0.4, -0.2], [k * 0.85, 0.5, -0.45], 0.14)], [cil, 0x42691f, osso([k * 0.85, 0.5, -0.45], [k * 0.75, 0.05, 0], 0.09)], [cil, 0x42691f, osso([k * 0.4, 0.35, 0.3], [k * 0.55, 0.03, 0.6], 0.09)]); }
  } else if (tipo === 'esqueleto') {
    const o = 0xd8d2bc; ya = 0.85;
    C.push([cil, o, osso([0, 0.85, 0], [0, 1.55, 0], 0.06)], [bola, o, M(0, 1.82, 0, 0.24, 0.26, 0.24)], [cubo, o, M(0, 1.62, 0.08, 0.22, 0.12, 0.18)], [cubo, o, M(0, 0.86, 0, 0.36, 0.14, 0.18)]);
    for (let i = 0; i < 4; i++) C.push([cubo, o, M(0, 1.1 + i * 0.13, 0, 0.36 + i * 0.05, 0.05, 0.24)]);
    for (const k of [-1, 1]) { O.push([bola, 0xff4a2a, M(k * 0.09, 1.84, 0.21, 0.05)]); C.push([cil, o, osso([k * 0.27, 1.45, 0], [k * 0.45, 1.1, 0.05], 0.05)], [cil, o, osso([k * 0.45, 1.1, 0.05], [k * 0.45, 0.95, 0.35], 0.045)]); (k < 0 ? A : B).push([cil, o, osso([k * 0.13, 0, 0], [k * 0.17, -0.45, 0.05], 0.065)], [cil, o, osso([k * 0.17, -0.45, 0.05], [k * 0.17, -0.82, 0], 0.055)], [cubo, o, M(k * 0.17, -0.82, 0.08, 0.15, 0.08, 0.26)]); }
    C.push([cubo, 0x9aa4ad, M(0.45, 1.3, 0.62, 0.08, 0.9, 0.03, 0, 0.7)], [cubo, 0x6b4a22, M(0.45, 0.98, 0.36, 0.28, 0.06, 0.08)]);
  } else {
    const p = chefe ? 0x4a1430 : 0x2c2140;
    C.push([bola, p, M(0, 0.55, -0.35, 0.5, 0.42, 0.6)], [bola, p, M(0, 0.45, 0.28, 0.3, 0.26, 0.32)], [bola, chefe ? 0xffb02e : 0x7a2b50, M(0, 0.94, -0.4, 0.16, 0.06, 0.28)]);
    for (const k of [-1, 1]) { O.push([bola, 0xff3b2a, M(k * 0.11, 0.53, 0.55, 0.07)], [bola, 0xff3b2a, M(k * 0.2, 0.58, 0.47, 0.04)]); C.push([cone, 0xe8dcc0, M(k * 0.1, 0.28, 0.55, 0.05, 0.2, 0.05, 0, 3.14)]);
      for (let i = 0; i < 4; i++) { const z = 0.35 - i * 0.22, j = [k * 0.75, 0.85, z * 1.9], f = [k * 1.15, 0.02, z * 2.6]; ((i + (k > 0)) % 2 ? A : B).push([cil, p, osso([k * 0.2, 0.45, z * 0.6], j, 0.055)], [cil, p, osso(j, f, 0.035)]); } }
  }
  return { ya, C: junta(C), O: junta(O), A: junta(A), B: junta(B) };
}
export function criarBicho(tipo, chefe) {
  const d = moldes[tipo + !!chefe] || (moldes[tipo + !!chefe] = molde(tipo, chefe));
  const g = new THREE.Group(), corpo = new THREE.Group(); g.add(corpo);
  const [c, , a, b] = [d.C, d.O, d.A, d.B].map((geo, i) => { const m = new THREE.Mesh(geo, i === 1 ? brilho : pele); m.castShadow = i !== 1; corpo.add(m); return m; });
  a.position.y = b.position.y = d.ya; g.scale.setScalar(chefe ? 2.4 : 1.05);
  const fase = Math.random() * 6;
  const anima = (t, anda, arma) => {
    const s = Math.sin(t * 11 + fase) * (anda ? 1 : 0.12);
    if (tipo === 'morcego') { const w = Math.sin(t * 15 + fase) * 0.65; a.rotation.z = -w; b.rotation.z = w; corpo.position.y = 1.1 + Math.sin(t * 4 + fase) * 0.15; }
    else if (tipo === 'esqueleto') { a.rotation.x = s * 0.6; b.rotation.x = -s * 0.6; }
    else if (tipo === 'sapo') corpo.position.y = anda ? Math.abs(Math.sin(t * 6 + fase)) * 0.55 : 0;
    else { a.rotation.y = s * 0.2; b.rotation.y = -s * 0.2; a.position.y = Math.max(0, s) * 0.07; b.position.y = Math.max(0, -s) * 0.07; }
    const bote = arma > 0 ? Math.sin((0.8 - arma) / 0.8 * Math.PI) : 0;
    corpo.position.z = bote * 0.45; corpo.rotation.x = -bote * 0.3;
  };
  return { g, anima };
}
const TEMAS = {
  floresta: { ceu: 0x1d2f22, chao: ['#3b5c24', '#2f4c1d', '#4a6d2c', '#55702a'], sol: 0xffe0b0, forca: 2.2, amb: 1.4 },
  caverna: { ceu: 0x0d1220, chao: ['#3c404c', '#30343f', '#4a4f5c', '#2a2d37'], sol: 0x9fc0ff, forca: 1.6, amb: 1.6 },
  pantano: { ceu: 0x2c3a2a, chao: ['#3d4426', '#31381f', '#4b5230', '#423a22'], sol: 0xd8e8a8, forca: 1.9, amb: 1.4 },
  ruinas: { ceu: 0x8a7b64, chao: ['#8a7a58', '#7a6b4c', '#9a8a66', '#6f6448'], sol: 0xffd9a0, forca: 2.5, amb: 1.4 }
};
export function criarMapa({ tipo, saidas }) {
  const T = TEMAS[tipo] || TEMAS.floresta, cena = new THREE.Scene(); cena.background = new THREE.Color(T.ceu); cena.fog = new THREE.Fog(T.ceu, 28, 70);
  cena.add(new THREE.HemisphereLight(0xdde9ff, 0x4a4030, T.amb));
  const sol = new THREE.DirectionalLight(T.sol, T.forca); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 90 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.05; cena.add(sol, sol.target);
  let n = tipo.length * 977 + 13; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = T.chao[0]; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { g.fillStyle = T.chao[i % 4]; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * 4, 0, 7); g.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(40, 40); tex.colorSpace = THREE.SRGBColorSpace;
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);
  const P = [], L = [], poe = (geo, cor, m) => P.push([geo, cor, m]), luz = (geo, cor, m) => L.push([geo, cor, m]);
  for (const s of saidas) {
    const len = Math.hypot(s.x, s.z), ry = Math.atan2(-s.z, s.x);
    poe(cubo, tipo === 'caverna' ? 0x565a66 : 0x7a5f3d, M(s.x / 2, 0.005, s.z / 2, len + 4, 0.03, 3.6, ry));
    const k = (len - 2.5) / len, px = s.x * k, pz = s.z * k, giro = Math.atan2(s.x, s.z);
    luz(new THREE.TorusGeometry(1.7, 0.14, 8, 32), 0xa46bff, M(px, 1.5, pz, 1, 1, 1, giro));
  }
  const perto = (x, z) => Math.hypot(x, z) < 5 || saidas.some(s => { const t = Math.max(0, Math.min(1.2, (x * s.x + z * s.z) / (s.x * s.x + s.z * s.z))); return Math.hypot(x - s.x * t, z - s.z * t) < 3; });
  const espalha = (q, r0, r1, f) => { for (let i = 0; i < q; i++) { const x = (rnd() * 2 - 1) * r1, z = (rnd() * 2 - 1) * r1 * 0.75; if (Math.hypot(x, z) >= r0 && !perto(x, z)) f(x, z, 0.7 + rnd() * 0.7, i); } };
  const pinheiro = (x, z, e) => { poe(cil, 0x3f2a17, M(x, e, z, 0.24 * e, 2 * e, 0.24 * e)); for (let k = 0; k < 3; k++) poe(cone, [0x1f4a2a, 0x265a30, 0x2f6a36][k], M(x, (1.8 + k * 0.85) * e, z, (1.5 - k * 0.35) * e, 1.6 * e, (1.5 - k * 0.35) * e, k)); };
  const copa = (x, z, e) => { poe(cil, 0x4a3018, M(x, e, z, 0.26 * e, 2 * e, 0.26 * e)); for (const [a, b, d, r] of [[0, 2.8, 0, 1.3], [0.8, 2.4, 0.3, 0.85], [-0.7, 2.5, -0.3, 0.9]]) poe(bola, rnd() < 0.5 ? 0x356b24 : 0x477f2c, M(x + a * e, b * e, z + d * e, r * e, r * e, r * e, rnd() * 6)); };
  const pedra = (x, z, e, cor) => poe(bola, cor, M(x, 0.15 * e, z, 0.7 * e, 0.45 * e, 0.6 * e, rnd() * 6));
  if (tipo === 'floresta') {
    espalha(300, 7, 42, (x, z, e, i) => (i % 2 ? pinheiro : copa)(x, z, e));
    espalha(90, 5, 34, (x, z, e) => pedra(x, z, e * 0.7, 0x6d6f64));
    espalha(120, 5, 32, (x, z, e) => { poe(cil, 0xe8e0cc, M(x, 0.12, z, 0.04, 0.24, 0.04)); poe(cone, 0xc0392b, M(x, 0.28, z, 0.14 * e, 0.14, 0.14 * e)); });
  } else if (tipo === 'caverna') {
    espalha(230, 6, 40, (x, z, e) => { poe(cone, 0x4b4f5c, M(x, 1.1 * e, z, 0.7 * e, 2.2 * e, 0.7 * e, rnd() * 6)); pedra(x + 0.7, z, e, 0x3a3e49); });
    espalha(70, 5, 34, (x, z, e, i) => { const cor = i % 2 ? 0x4fd8ff : 0x9a7bff; for (let k = 0; k < 3; k++) luz(cone, cor, M(x + k * 0.22 - 0.22, 0.4 * e, z, 0.13 * e, (0.9 - k * 0.2) * e, 0.13 * e, 0, 0, (k - 1) * 0.35)); });
  } else if (tipo === 'pantano') {
    espalha(90, 7, 40, (x, z, e) => { poe(cil, 0x3b3224, osso([x, 0, z], [x + 0.2, 3 * e, z], 0.2 * e)); for (const k of [-1, 1]) poe(cil, 0x3b3224, osso([x + 0.1, 1.8 * e, z], [x + k * 1.2 * e, 3 * e, z + 0.3 * k], 0.07)); });
    espalha(420, 4, 36, (x, z, e) => poe(cone, 0x6f7a35, M(x, 0.4 * e, z, 0.05, 0.9 * e, 0.05)));
    espalha(60, 5, 34, (x, z, e) => pedra(x, z, e, 0x4a4f38));
  } else {
    espalha(70, 6, 36, (x, z, e) => { const h = 1 + rnd() * 3; poe(cubo, 0xa89c80, M(x, 0.15, z, 1.2, 0.3, 1.2)); poe(cil, 0xc2b594, M(x, h / 2 + 0.3, z, 0.38, h, 0.38)); if (h > 2.8) poe(cubo, 0xb2a585, M(x, h + 0.45, z, 1, 0.3, 1)); });
    espalha(40, 8, 36, (x, z, e) => { const ry = rnd() < 0.5 ? 0 : 1.57; for (let k = 0; k < 4; k++) poe(cubo, 0x8f836a, M(x + (ry ? 0 : k * 1.05), 0.4 * (k % 2 + 1), z + (ry ? k * 1.05 : 0), 1, 0.8 * (k % 2 + 1), 0.7, ry)); });
    espalha(260, 4, 34, (x, z, e) => pedra(x, z, e * 0.4, 0x9c9078));
  }
  const fixo = new THREE.Mesh(junta(P), pele); fixo.castShadow = fixo.receiveShadow = true; cena.add(fixo);
  if (L.length) cena.add(new THREE.Mesh(junta(L), brilho));
  let agua = null, tempo = 0;
  if (tipo === 'pantano') {
    agua = new THREE.MeshStandardMaterial({ color: 0x4f6b45, roughness: 0.12, metalness: 0.4, transparent: true, opacity: 0.8 });
    espalha(34, 5, 32, (x, z, e) => { const p = new THREE.Mesh(new THREE.CircleGeometry(1.8 * e, 20), agua); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.05, z); p.receiveShadow = true; cena.add(p); });
  }
  const quadro = (dt, h) => { tempo += dt; sol.position.set(h.x + 18, 30, h.z + 12); sol.target.position.set(h.x, 0, h.z); if (agua) agua.opacity = 0.76 + Math.sin(tempo * 1.5) * 0.06; };
  return { cena, quadro, livre: () => true };
}
