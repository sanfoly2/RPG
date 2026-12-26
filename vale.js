// Vale das Cinzas: cenario 3D, sombras e monstros animados
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MONSTROS = /^(aranha|golem|cao|escorpiao|cavaleiro|ogro|colosso)/;
const JUNTO = /^(brasas|gelo)/; // efeitos que acompanham o monstro
const VEL = { aranha: 5, golem: 2.4, cao: 6, escorpiao: 4, cavaleiro: 3.6, ogro: 3, colosso: 2 };

export async function criarVale(url, aoProgredir) {
  const gltf = await new GLTFLoader().loadAsync(url, aoProgredir);
  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x2b2226);
  cena.fog = new THREE.Fog(0x2b2226, 38, 85);
  cena.add(new THREE.HemisphereLight(0xcdd6ff, 0x4a3628, 1.5));
  const sol = new THREE.DirectionalLight(0xffdcb0, 2.4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 90 });
  sol.shadow.bias = -0.0004;
  sol.shadow.normalBias = 0.05;
  cena.add(sol, sol.target);

  gltf.scene.updateMatrixWorld(true);
  const monstros = [], lotes = new Map(), juntos = [];
  const liso = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  let chao = null;
  const solidos = [];

  for (const no of [...gltf.scene.children]) {
    const nome = no.name || '';
    if (/^heroi/.test(nome)) continue; // sem bonecos na praca
    if (MONSTROS.test(nome)) { monstros.push(no); continue; }
    if (JUNTO.test(nome)) { juntos.push(no); continue; }
    no.traverse(m => {
      if (!m.isMesh) return;
      const mat = m.material;
      const simples = !mat.map && !mat.transparent && !mat.normalMap && mat.emissive.getHex() === 0;
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      geo.applyMatrix4(m.matrixWorld);
      if (simples) { // cores lisas viram um material so (muito menos desenho)
        const n = geo.attributes.position.count, cor = new Float32Array(n * 3);
        const antiga = geo.attributes.color;
        for (let i = 0; i < n; i++) {
          cor[i * 3] = mat.color.r * (antiga ? antiga.getX(i) : 1);
          cor[i * 3 + 1] = mat.color.g * (antiga ? antiga.getY(i) : 1);
          cor[i * 3 + 2] = mat.color.b * (antiga ? antiga.getZ(i) : 1);
        }
        geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
        for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(a)) geo.deleteAttribute(a);
      }
      if (!/^(terrain|praca|grass|agua|lava|texto|placa)/.test(nome) && !/leaf|grass/i.test(mat.name)) solidos.push(geo);
      geo.computeBoundingBox();
      const c = geo.boundingBox.getCenter(new THREE.Vector3());
      const grande = geo.boundingBox.getSize(new THREE.Vector3()).x > 60;
      const cel = grande ? 'g' : Math.floor(c.x / 30) + ',' + Math.floor(c.z / 30);
      const usar = simples ? liso : mat;
      const sombra = !/^(grass|terrain|praca|agua|lava)/.test(nome);
      const chave = [usar.uuid, cel, sombra, Object.keys(geo.attributes).sort()].join('|');
      if (!lotes.has(chave)) lotes.set(chave, { mat: usar, sombra, geos: [] });
      lotes.get(chave).geos.push(geo);
      if (nome === 'terrain') chao = geo;
    });
  }
  for (const l of lotes.values()) {
    const geo = mergeGeometries(l.geos);
    if (!geo) continue;
    const m = new THREE.Mesh(geo, l.mat);
    m.castShadow = l.sombra;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    cena.add(m);
  }

  // altura do terreno em grade, para ninguem afundar nem flutuar
  const P = 2, alturas = new Map();
  if (chao) {
    const p = chao.attributes.position;
    for (let i = 0; i < p.count; i++) alturas.set(Math.round(p.getX(i) / P) + ',' + Math.round(p.getZ(i) / P), p.getY(i));
  }
  const altura = (x, z) => alturas.get(Math.round(x / P) + ',' + Math.round(z / P)) || 0;

  // grade de colisao: marca tudo que fica entre o joelho e a cabeca
  const G = 0.5, N = 360, grade = new Uint8Array(N * N);
  const marca = (x, y, z) => {
    const h = y - altura(x, z);
    if (h < 0.7 || h > 2.2) return;
    const i = Math.floor((x + 90) / G), j = Math.floor((z + 90) / G);
    if (i >= 0 && j >= 0 && i < N && j < N) grade[j * N + i] = 1;
  };
  for (const geo of solidos) {
    const p = geo.attributes.position;
    for (let t = 0; t + 2 < p.count; t += 3) {
      const ax = p.getX(t), ay = p.getY(t), az = p.getZ(t);
      const bx = p.getX(t + 1) - ax, by = p.getY(t + 1) - ay, bz = p.getZ(t + 1) - az;
      const cx = p.getX(t + 2) - ax, cy = p.getY(t + 2) - ay, cz = p.getZ(t + 2) - az;
      const n = Math.min(40, Math.max(1, Math.ceil(Math.max(Math.hypot(bx, by, bz), Math.hypot(cx, cy, cz)) / 0.3)));
      for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++)
        marca(ax + (bx * u + cx * w) / n, ay + (by * u + cy * w) / n, az + (bz * u + cz * w) / n);
    }
  }
  const cheio = (x, z) => { const i = Math.floor((x + 90) / G), j = Math.floor((z + 90) / G); return i >= 0 && j >= 0 && i < N && j < N && grade[j * N + i] === 1; };
  const livre = (x, z, r = 0.35) => !(cheio(x, z) || cheio(x + r, z) || cheio(x - r, z) || cheio(x, z + r) || cheio(x, z - r));
  const tempo = { value: 0 };
  for (const no of monstros.slice()) {
    if (no.name.startsWith('colosso')) continue;
    const c = no.clone(true);
    c.position.x += 3.5; c.position.z += 3;
    for (const j of juntos.slice()) if (j.position.distanceTo(no.position) < 0.5) { const k = j.clone(true); k.position.x += 3.5; k.position.z += 3; juntos.push(k); }
    monstros.push(c);
  }
  const lista = monstros.map((no, i) => {
    const tipo = no.name.match(MONSTROS)[1];
    const base = no.position.clone();
    for (const j of juntos) if (j.position.distanceTo(base) < 0.5) { j.position.sub(base).divide(no.scale); j.rotation.set(0, 0, 0); no.add(j); }
    const caixa = new THREE.Box3();
    no.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); caixa.union(m.geometry.boundingBox); } });
    const h = Math.max(0.1, caixa.max.y - caixa.min.y);
    const anda = { value: 0 };
    no.traverse(m => {
      if (!m.isMesh) return;
      m.castShadow = true;
      m.material = m.material.clone();
      // passada: a parte de baixo do corpo alterna frente e tras
      m.material.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { uT: tempo, uAnda: anda, uH: { value: h }, uY: { value: caixa.min.y }, uF: { value: i * 1.7 } });
        sh.vertexShader = 'uniform float uT,uAnda,uH,uY,uF;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float perna = 1.0 - smoothstep(0.0, 0.42, (position.y - uY) / uH);
          float fase = uT * 9.0 + uF + step(0.0, position.x) * 3.14159 + step(0.0, position.z) * 1.6;
          transformed.z += sin(fase) * uH * 0.16 * perna * uAnda;
          transformed.y += max(0.0, cos(fase)) * uH * 0.09 * perna * uAnda;`);
      };
    });
    const corpo = new THREE.Group();
    corpo.add(no);
    no.position.set(0, -caixa.min.y * no.scale.y, 0);
    no.rotation.set(0, 0, 0);
    corpo.position.set(base.x, altura(base.x, base.z), base.z);
    const alto = { aranha: 1.2, cao: 1.3, golem: 2.4, escorpiao: 1.4, cavaleiro: 2.3, ogro: 2.8, colosso: 5 }[tipo];
    corpo.scale.setScalar(Math.min(1, alto / (h * no.scale.y)));
    cena.add(corpo);
    return { alto, tipo, corpo, no, anda, casa: base, alvo: base.clone(), ataque: 0, espera: i % 3, chefe: tipo === 'colosso' };
  });

  function atualizar(dt, heroi) {
    tempo.value += dt;
    sol.position.set(heroi.x + 18, 30, heroi.z + 12);
    sol.target.position.set(heroi.x, 0, heroi.z);
    for (const m of lista) {
      const p = m.corpo.position;
      const dist = Math.hypot(heroi.x - p.x, heroi.z - p.z);
      const caca = dist < 12 && Math.hypot(heroi.x, heroi.z) > 24; // a praca e segura
      const alcance = m.chefe ? 5 : 2;
      let dx = 0, dz = 0, v = 0;
      if (caca) { dx = heroi.x - p.x; dz = heroi.z - p.z; if (dist > alcance) v = VEL[m.tipo]; }
      else {
        m.espera -= dt;
        if (m.espera < 0) { m.espera = 3 + Math.random() * 4; m.alvo.set(m.casa.x + Math.random() * 8 - 4, 0, m.casa.z + Math.random() * 8 - 4); }
        dx = m.alvo.x - p.x; dz = m.alvo.z - p.z;
        if (Math.hypot(dx, dz) > 0.4) v = VEL[m.tipo] * 0.4;
      }
      const d = Math.hypot(dx, dz) || 1;
      p.x += dx / d * v * dt;
      p.z += dz / d * v * dt;
      p.y = altura(p.x, p.z);
      if (v || caca) {
        const giro = Math.atan2(dx, dz) - m.corpo.rotation.y;
        m.corpo.rotation.y += Math.atan2(Math.sin(giro), Math.cos(giro)) * Math.min(1, dt * 8);
      }
      m.anda.value += ((v ? 1 : 0) - m.anda.value) * Math.min(1, dt * 8);
      m.ataque = caca && dist <= alcance ? (m.ataque + dt) % 1.3 : 0;
      const bote = m.ataque < 0.45 ? Math.sin(m.ataque / 0.45 * Math.PI) : 0;
      m.no.position.z = bote * (m.chefe ? 1.6 : 0.8);
      m.no.rotation.x = bote * 0.3;
    }
  }
  function quadro(dt, heroi) {
    tempo.value += dt;
    sol.position.set(heroi.x + 18, 30, heroi.z + 12);
    sol.target.position.set(heroi.x, 0, heroi.z);
  }
  return { livre, cena, atualizar, quadro, altura, monstros: lista, THREE };
}
