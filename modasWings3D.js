import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const WING_URL = './assets/modas/butterfly_wings.glb';
const STORAGE_KEY = 'rpg_modas_wings_equipped';
const FIT_KEY = 'rpg_modas_wings_fit_v2';

const DEFAULT_FIT = {
  archer:  { scale: 1.05, y: 0.14, z: -0.14, rotX: 0.08 },
  warrior: { scale: 1.18, y: 0.16, z: -0.18, rotX: 0.06 },
  mage:    { scale: 1.08, y: 0.15, z: -0.15, rotX: 0.07 },
};

function loadFits() {
  try {
    const saved = JSON.parse(localStorage.getItem(FIT_KEY) || '{}');
    return {
      archer:  { ...DEFAULT_FIT.archer,  ...(saved.archer  || {}) },
      warrior: { ...DEFAULT_FIT.warrior, ...(saved.warrior || {}) },
      mage:    { ...DEFAULT_FIT.mage,    ...(saved.mage    || {}) },
    };
  } catch (_) {
    return JSON.parse(JSON.stringify(DEFAULT_FIT));
  }
}

const fits = loadFits();
let equipped = localStorage.getItem(STORAGE_KEY) !== '0';
let wingTemplate = null;
const instances = [];

function detectClass() {
  const cls = String(
    (window.state && (window.state.heroClass || (window.state.player && (window.state.player.cls || window.state.player.classId)))) ||
    window.selectedClass ||
    'warrior'
  ).toLowerCase();
  if (cls.includes('warr') || cls.includes('guerr')) return 'warrior';
  if (cls.includes('mag')) return 'mage';
  return 'archer';
}

function classLabel(cls) {
  if (cls === 'warrior') return 'Guerreira';
  if (cls === 'mage') return 'Mago';
  return 'Arqueira';
}

function findMixamoSpine(root) {
  let spine2 = null;
  let spine1 = null;
  let spine = null;
  root.traverse((obj) => {
    const n = obj.name || '';
    if (!spine2 && /spine2|upperchest/i.test(n)) spine2 = obj;
    else if (!spine1 && /spine1|chest/i.test(n)) spine1 = obj;
    else if (!spine && /mixamorig:?spine$/i.test(n)) spine = obj;
  });
  return spine2 || spine1 || spine || null;
}

function stripSolidBackground(tex) {
  const img = tex && tex.image;
  if (!img || !img.width || !img.height || tex.userData.__bgStripped) return tex;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  const w = c.width;
  const h = c.height;

  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  let br = 0, bg = 0, bb = 0;
  for (const i of corners) {
    br += d[i];
    bg += d[i + 1];
    bb += d[i + 2];
  }
  br /= 4; bg /= 4; bb /= 4;

  for (let i = 0; i < d.length; i += 4) {
    const dr = d[i] - br;
    const dg = d[i + 1] - bg;
    const db = d[i + 2] - bb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist < 14) {
      d[i + 3] = 0;
    } else if (dist < 36) {
      d[i + 3] = Math.round(d[i + 3] * ((dist - 14) / 22));
    }
  }
  ctx.putImageData(id, 0, 0);
  const out = new THREE.CanvasTexture(c);
  out.flipY = tex.flipY;
  out.colorSpace = tex.colorSpace || THREE.SRGBColorSpace;
  out.userData.__bgStripped = true;
  out.needsUpdate = true;
  return out;
}

function enhanceMaterials(model) {
  model.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((m) => {
      if (m.map) {
        m.map = stripSolidBackground(m.map);
        m.emissiveMap = m.map;
        m.emissive = new THREE.Color(0x7dd3fc);
        m.emissiveIntensity = 0.85;
      } else if (m.color) {
        const c = m.color;
        if (c.r > 0.85 && c.g > 0.85 && c.b > 0.85) {
          m.opacity = 0.85;
        }
        m.emissive = c.clone().multiplyScalar(0.18);
        m.emissiveIntensity = 0.25;
      }
      m.transparent = true;
      m.alphaTest = 0.03;
      m.depthWrite = false;
      if (typeof m.roughness === 'number') m.roughness = 0.35;
      if (typeof m.metalness === 'number') m.metalness = 0.15;
      if (typeof m.envMapIntensity === 'number') m.envMapIntensity = 1.1;
      m.side = THREE.DoubleSide;
      m.needsUpdate = true;
    });
    child.castShadow = false;
    child.receiveShadow = false;
  });
}

function attachToSpine(spine) {
  if (!wingTemplate || !spine || spine.userData.__wingsAttached) return;
  spine.userData.__wingsAttached = true;

  const wrapper = new THREE.Group();
  const pivot = new THREE.Group();
  const model = wingTemplate.clone(true);
  pivot.add(model);
  wrapper.add(pivot);

  const light = new THREE.PointLight(0x7dd3fc, 0.45, 3.0, 1.8);
  light.position.set(0, 0.1, -0.25);
  wrapper.add(light);

  spine.add(wrapper);
  instances.push({ spine, wrapper, pivot, light });
}

const origAdd = THREE.Object3D.prototype.add;
const knownRoots = new Set();
THREE.Object3D.prototype.add = function (...objs) {
  const res = origAdd.apply(this, objs);
  for (const obj of objs) {
    if (obj && obj.isObject3D) {
      knownRoots.add(obj);
      if (wingTemplate) {
        const sp = findMixamoSpine(obj);
        if (sp) attachToSpine(sp);
      }
    }
  }
  return res;
};

function makeButterflyWingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  // Asa superior
  const gradTop = ctx.createRadialGradient(40, 230, 12, 230, 140, 270);
  gradTop.addColorStop(0, 'rgba(255, 250, 220, 0.96)');
  gradTop.addColorStop(0.28, 'rgba(125, 211, 252, 0.92)');
  gradTop.addColorStop(0.72, 'rgba(56, 189, 248, 0.82)');
  gradTop.addColorStop(1, 'rgba(14, 116, 144, 0.95)');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(18, 252);
  ctx.bezierCurveTo(60, 75, 280, 10, 456, 54);
  ctx.bezierCurveTo(506, 98, 466, 208, 355, 244);
  ctx.bezierCurveTo(240, 266, 105, 265, 18, 252);
  ctx.closePath();
  ctx.fillStyle = gradTop;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.95)';
  ctx.stroke();

  // Nervuras asa superior
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.72)';
  [[425, 82], [435, 138], [392, 192], [308, 228]].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(28, 248);
    ctx.quadraticCurveTo(x * 0.52, (248 + y) * 0.44, x, y);
    ctx.stroke();
  });
  ctx.restore();

  // Asa inferior
  const gradBot = ctx.createRadialGradient(40, 268, 10, 190, 360, 220);
  gradBot.addColorStop(0, 'rgba(255, 250, 220, 0.92)');
  gradBot.addColorStop(0.42, 'rgba(96, 165, 250, 0.85)');
  gradBot.addColorStop(1, 'rgba(30, 64, 175, 0.92)');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(18, 260);
  ctx.bezierCurveTo(130, 258, 290, 268, 336, 330);
  ctx.bezierCurveTo(352, 405, 245, 482, 168, 468);
  ctx.bezierCurveTo(96, 444, 42, 356, 18, 260);
  ctx.closePath();
  ctx.fillStyle = gradBot;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.stroke();
  ctx.restore();

  // Pontos de luz nas bordas
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  [[415, 76, 9], [442, 114, 7], [432, 156, 6], [298, 344, 7], [268, 402, 6], [218, 438, 6]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildButterflyModel() {
  const tex = makeButterflyWingTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveIntensity: 0.78,
    roughness: 0.25,
    metalness: 0.15,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  const geoR = new THREE.PlaneGeometry(0.95, 1.05);
  geoR.translate(0.475, 0.02, 0);
  const rightWing = new THREE.Mesh(geoR, mat);
  rightWing.name = 'wingRight';

  const geoL = new THREE.PlaneGeometry(0.95, 1.05);
  geoL.scale(-1, 1, 1);
  geoL.translate(-0.475, 0.02, 0);
  const leftWing = new THREE.Mesh(geoL, mat);
  leftWing.name = 'wingLeft';

  group.add(rightWing, leftWing);
  return group;
}

function loadWings() {
  wingTemplate = buildButterflyModel();
  knownRoots.forEach((r) => {
    const sp = findMixamoSpine(r);
    if (sp) attachToSpine(sp);
  });
}

function setEquipped(val) {
  equipped = !!val;
  localStorage.setItem(STORAGE_KEY, equipped ? '1' : '0');
  syncUI();
}

function saveFit(cls, key, delta) {
  fits[cls][key] = Number((fits[cls][key] + delta).toFixed(3));
  localStorage.setItem(FIT_KEY, JSON.stringify(fits));
  syncUI();
}

function syncUI() {
  const cls = detectClass();
  const fit = fits[cls];
  const quick = document.getElementById('modasWingsBtn');
  if (quick) {
    quick.textContent = equipped ? '🦋 Asa: ON' : '🦋 Asa: OFF';
    quick.style.opacity = equipped ? '0.95' : '0.6';
  }
  const shopBtn = document.getElementById('modasWingsShopToggle');
  if (shopBtn) shopBtn.textContent = equipped ? 'Tirar Teste' : 'Testar Grátis';
  const info = document.getElementById('modasWingsFitInfo');
  if (info) {
    info.textContent = `${classLabel(cls)} · Escala ${fit.scale} · Alt ${fit.y} · Dist ${fit.z}`;
  }
}

function injectShopCard() {
  const modal = document.getElementById('shopModal');
  if (!modal || document.getElementById('modasWingsShopCard')) return;
  const host = modal.querySelector('.modal-body, .shop-list, .shop-grid') || modal;

  const card = document.createElement('div');
  card.id = 'modasWingsShopCard';
  card.style.cssText =
    'margin:10px 0;padding:10px 12px;border-radius:12px;' +
    'border:1px solid rgba(125,211,252,0.45);background:rgba(15,23,42,0.88);' +
    'color:#e0f2fe;font-size:12px;display:flex;flex-direction:column;gap:8px;';

  card.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
      '<div><strong>🦋 Asa de Borboleta (Moda 3D)</strong><div style="font-size:10.5px;opacity:0.8;">Liberada para teste em todas as classes</div></div>' +
      '<button id="modasWingsShopToggle" type="button" style="padding:6px 10px;border-radius:8px;border:1px solid #38bdf8;background:#0284c7;color:#fff;font-weight:800;font-size:11px;cursor:pointer;"></button>' +
    '</div>' +
    '<div id="modasWingsFitInfo" style="font-size:10.5px;opacity:0.85;"></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
      '<button type="button" data-fit="y:0.03">Subir</button>' +
      '<button type="button" data-fit="y:-0.03">Descer</button>' +
      '<button type="button" data-fit="z:-0.03">Afastar</button>' +
      '<button type="button" data-fit="z:0.03">Aproximar</button>' +
      '<button type="button" data-fit="scale:0.05">+ Escala</button>' +
      '<button type="button" data-fit="scale:-0.05">- Escala</button>' +
    '</div>';

  card.querySelectorAll('[data-fit]').forEach((b) => {
    b.style.cssText =
      'padding:4px 8px;border-radius:7px;border:1px solid rgba(148,163,184,0.45);' +
      'background:rgba(30,41,59,0.9);color:#e2e8f0;font-size:10.5px;cursor:pointer;';
    b.onclick = () => {
      const [k, d] = b.dataset.fit.split(':');
      saveFit(detectClass(), k, parseFloat(d));
    };
  });

  card.querySelector('#modasWingsShopToggle').onclick = () => setEquipped(!equipped);
  host.insertBefore(card, host.firstChild);
  syncUI();
}

function createToggleBtn() {
  if (document.getElementById('modasWingsBtn')) return;
  const btn = document.createElement('button');
  btn.id = 'modasWingsBtn';
  btn.type = 'button';
  btn.style.cssText =
    'position:fixed;top:150px;right:68px;left:auto;transform:rotate(90deg);transform-origin:center center;' +
    'z-index:9999;padding:5px 10px;border-radius:10px;border:1px solid rgba(155,231,255,0.6);' +
    'background:rgba(15,23,42,0.78);color:#e0f2fe;font-size:11px;font-weight:800;' +
    'cursor:pointer;pointer-events:auto;backdrop-filter:blur(4px);';
  btn.onclick = () => setEquipped(!equipped);
  document.body.appendChild(btn);
  syncUI();
}

const tmpScale = new THREE.Vector3();
function tick(now) {
  requestAnimationFrame(tick);
  injectShopCard();

  if (wingTemplate) {
    knownRoots.forEach((r) => {
      const sp = findMixamoSpine(r);
      if (sp) attachToSpine(sp);
    });
  }

  const fit = fits[detectClass()] || DEFAULT_FIT.warrior;
  const t = (now || performance.now()) * 0.001;
  const flap = Math.sin(t * 3.8) * 0.22 + Math.sin(t * 7.6) * 0.04;

  for (const item of instances) {
    item.wrapper.visible = equipped;
    if (!equipped) continue;

    item.spine.getWorldScale(tmpScale);
    const inv = 1 / (tmpScale.y || 1);
    item.wrapper.scale.setScalar(fit.scale * inv);
    item.wrapper.position.set(0, fit.y * inv, fit.z * inv);
    item.wrapper.rotation.set(fit.rotX, Math.PI, 0);

    const wr = item.pivot.getObjectByName('wingRight');
    const wl = item.pivot.getObjectByName('wingLeft');
    if (wr && wl) {
      wr.rotation.y = 0.28 + flap * 1.15;
      wl.rotation.y = -(0.28 + flap * 1.15);
    } else {
      item.pivot.rotation.y = flap * 0.45;
    }
    item.pivot.rotation.x = Math.cos(t * 3.8) * 0.09;
    item.pivot.position.y = Math.sin(t * 2.4) * 0.035;
    item.light.intensity = 0.72 + Math.sin(t * 4.2) * 0.22;
  }
}

createToggleBtn();
injectShopCard();
loadWings();
requestAnimationFrame(tick);
