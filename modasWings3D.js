import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const WING_URL = './assets/modas/butterfly_wings.glb';
const STORAGE_KEY = 'rpg_modas_wings_equipped';
const FIT_KEY = 'rpg_modas_wings_fit_v3';

const DEFAULT_FIT = {
  archer:  { scale: 1.05, y: 0.28, z: -0.15, rotX: 0.08 },
  warrior: { scale: 1.18, y: 0.30, z: -0.18, rotX: 0.06 },
  mage:    { scale: 1.15, y: 0.30, z: -0.22, rotX: 0.06 },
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
let wingRoot = null;
let wingPivot = null;
let attachedSpine = null;
let lastHero = null;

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

function findHeroRoot() {
  if (window.archer3d && (window.archer3d.archer || window.archer3d.mesh)) {
    return window.archer3d.archer || window.archer3d.mesh;
  }
  return null;
}

function findSpineOnce(hero) {
  let spine2 = null;
  let spine1 = null;
  let spine = null;
  hero.traverse((obj) => {
    if (!obj.isBone) return;
    const n = obj.name || '';
    if (!spine2 && /spine2|upperchest/i.test(n)) spine2 = obj;
    else if (!spine1 && /spine1|chest/i.test(n)) spine1 = obj;
    else if (!spine && /spine$/i.test(n)) spine = obj;
  });
  return spine2 || spine1 || spine || null;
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

function loadWings() {
  const loader = new GLTFLoader();
  if (MeshoptDecoder && loader.setMeshoptDecoder) {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
  loader.load(WING_URL, async (gltf) => {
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
    model.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (embeddedTex && !m.map) m.map = embeddedTex;
        m.transparent = true;
        m.alphaTest = 0.08;
        m.depthWrite = false;
        m.side = THREE.DoubleSide;
        m.needsUpdate = true;
      });
    });

    wingRoot = new THREE.Group();
    wingPivot = new THREE.Group();
    wingPivot.add(model);
    wingRoot.add(wingPivot);
  });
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
  const sync = () => {
    btn.textContent = equipped ? '🦋 Asa: ON' : '🦋 Asa: OFF';
    btn.style.opacity = equipped ? '0.95' : '0.6';
  };
  btn.onclick = () => {
    equipped = !equipped;
    localStorage.setItem(STORAGE_KEY, equipped ? '1' : '0');
    sync();
  };
  sync();
  document.body.appendChild(btn);
}

const tmpPos = new THREE.Vector3();
const tmpScale = new THREE.Vector3();
const tmpOffset = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();

function tick(now) {
  requestAnimationFrame(tick);
  if (!wingRoot) return;

  const hero = findHeroRoot();
  if (!hero) {
    wingRoot.visible = false;
    return;
  }

  const host = hero.parent || hero;
  if (hero !== lastHero || wingRoot.parent !== host) {
    lastHero = hero;
    attachedSpine = findSpineOnce(hero);
    host.add(wingRoot);
  }

  wingRoot.visible = equipped;
  if (!equipped) return;

  const fit = fits[detectClass()] || DEFAULT_FIT.warrior;
  hero.getWorldScale(tmpScale);
  const heroScale = Math.max(0.05, Math.min(20, tmpScale.y || 1));

  if (attachedSpine) {
    attachedSpine.getWorldPosition(tmpPos);
  } else {
    hero.getWorldPosition(tmpPos);
    tmpPos.y += 1.25 * heroScale;
  }

  hero.getWorldQuaternion(tmpQuat);
  tmpOffset.set(0, fit.y * heroScale, fit.z * heroScale).applyQuaternion(tmpQuat);
  tmpPos.add(tmpOffset);
  host.worldToLocal(tmpPos);

  wingRoot.position.copy(tmpPos);
  wingRoot.scale.setScalar(fit.scale * heroScale);
  wingRoot.rotation.set(fit.rotX, hero.rotation.y + Math.PI, 0);

  const t = (now || performance.now()) * 0.001;
  wingPivot.rotation.y = Math.sin(t * 3.8) * 0.1;
  wingPivot.position.y = Math.sin(t * 2.4) * 0.035;
}

createToggleBtn();
loadWings();
requestAnimationFrame(tick);
  if (!wingRoot) return;

  const hero = findHeroRoot();
  if (hero && hero !== lastHero) {
    lastHero = hero;
    attachedSpine = findSpineOnce(hero);
    if (hero.parent) {
      hero.parent.add(wingRoot);
    } else {
      hero.add(wingRoot);
    }
  }

  if (!lastHero || !wingRoot.parent) return;
  wingRoot.visible = equipped;
  if (!equipped) return;

  const fit = fits[detectClass()] || DEFAULT_FIT.warrior;
  if (attachedSpine) {
    attachedSpine.getWorldPosition(tmpPos);
    wingRoot.parent.worldToLocal(tmpPos);
    wingRoot.position.set(tmpPos.x, tmpPos.y + fit.y, tmpPos.z + fit.z);
  } else {
    wingRoot.position.set(lastHero.position.x, lastHero.position.y + 1.35 + fit.y, lastHero.position.z + fit.z);
  }

  wingRoot.scale.setScalar(fit.scale);
  wingRoot.rotation.set(fit.rotX, lastHero.rotation.y + Math.PI, 0);

  const t = (now || performance.now()) * 0.001;
  wingPivot.rotation.y = Math.sin(t * 3.8) * 0.1;
  wingPivot.position.y = Math.sin(t * 2.4) * 0.035;
}

createToggleBtn();
loadWings();
requestAnimationFrame(tick);
