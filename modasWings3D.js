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
  if (spine2 || spine1 || spine) return spine2 || spine1 || spine;
  let fallback = null;
  root.traverse((obj) => {
    if (!fallback && obj.isBone && /chest|torso|back|hips|pelvis/i.test(obj.name || '')) {
      fallback = obj;
    }
  });
  if (fallback) return fallback;
  let neckOrMesh = null;
  root.traverse((obj) => {
    if (neckOrMesh) return;
    if (obj.isBone && /neck|head|shoulder|clavicle|root/i.test(obj.name || '')) {
      neckOrMesh = obj;
    } else if (obj.isSkinnedMesh && obj.skeleton && obj.skeleton.bones && obj.skeleton.bones.length) {
      neckOrMesh = obj.skeleton.bones[Math.min(2, obj.skeleton.bones.length - 1)];
    }
  });
  return neckOrMesh;
}

async function extractEmbeddedPngTexture() {
  const res = await fetch(WING_URL);
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf);
  const jsonLen = dv.getUint32(12, true);
  const jsonText = new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen));
  const gltfJson = JSON.parse(jsonText);
  const binStart = 20 + jsonLen + 8;

  const imgDef = (gltfJson.images || [])[0];
  if (!imgDef || imgDef.bufferView === undefined) return null;
  const bv = gltfJson.bufferViews[imgDef.bufferView];
  const bytes = new Uint8Array(buf, binStart + (bv.byteOffset || 0), bv.byteLength);
  const blob = new Blob([bytes], { type: imgDef.mimeType || 'image/png' });
  const url = URL.createObjectURL(blob);

  return new Promise((resolve) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        URL.revokeObjectURL(url);
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    );
  });
}

function prepareOriginalMaterials(model, embeddedTex) {
  model.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((m) => {
      if (embeddedTex && !m.map) {
        m.map = embeddedTex;
      }
      m.transparent = true;
      m.alphaTest = 0.08;
      m.depthWrite = false;
      m.side = THREE.DoubleSide;
      m.needsUpdate = true;
    });
    child.castShadow = false;
    child.receiveShadow = false;
  });
}

function attachToSpine(spine) {
  if (!wingTemplate || !spine) return;
  if (spine.userData.__wingsAttached && spine.children.some((c) => c.userData && c.userData.__isModasWing)) return;
  spine.userData.__wingsAttached = true;

  const wrapper = new THREE.Group();
  wrapper.userData.__isModasWing = true;
  const pivot = new THREE.Group();
  pivot.add(wingTemplate.clone(true));
  wrapper.add(pivot);

  spine.add(wrapper);
  instances.push({ spine, wrapper, pivot });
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

function loadWings() {
  const loader = new GLTFLoader();
  if (MeshoptDecoder && loader.setMeshoptDecoder) {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
  loader.load(
    WING_URL,
    async (gltf) => {
      const embeddedTex = await extractEmbeddedPngTexture();
      const model = gltf.scene || (gltf.scenes && gltf.scenes[0]);
      if (!model) return;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const norm = 1.45 / maxDim;

      model.scale.setScalar(norm);
      model.position.set(-center.x * norm, -center.y * norm, -center.z * norm);
      prepareOriginalMaterials(model, embeddedTex);
      wingTemplate = model;

      knownRoots.forEach((r) => {
        const sp = findMixamoSpine(r);
        if (sp) attachToSpine(sp);
      });
    },
    undefined,
    (err) => console.error('Erro ao carregar GLB de moda:', err)
  );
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
      '<div><strong>🦋 Asa de Borboleta (Moda GLB)</strong><div style="font-size:10.5px;opacity:0.8;">Liberada para teste apenas na Guerreira</div></div>' +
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

  const cls = detectClass();
  const fit = fits[cls] || DEFAULT_FIT.warrior;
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

    item.pivot.rotation.y = flap * 0.45;
    item.pivot.rotation.x = Math.cos(t * 3.8) * 0.09;
    item.pivot.position.y = Math.sin(t * 2.4) * 0.035;
  }
}

createToggleBtn();
injectShopCard();
loadWings();
requestAnimationFrame(tick);
