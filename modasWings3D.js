import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const WING_URL = './assets/modas/butterfly_wings.glb';
const OWNED_KEY = 'rpg_modas_wings_owned';
const EQUIPPED_KEY = 'rpg_modas_wings_equipped';
const WING_PRICE_GOLD = 500;
const FITS = {
  archer:  { scale: 1.05, y: 0.14, z: -0.15, rotX: 0.08 },
  warrior: { scale: 1.18, y: 0.16, z: -0.18, rotX: 0.06 },
  mage:    { scale: 1.15, y: 0.16, z: -0.22, rotX: 0.06 },
};

let owned = localStorage.getItem(OWNED_KEY) === '1';
let equipped = owned && localStorage.getItem(EQUIPPED_KEY) === '1';
let wingTemplate = null;
const pending = new Set();
const rigs = [];

const origAdd = THREE.Scene.prototype.add;
THREE.Scene.prototype.add = function (...objs) {
  const res = origAdd.apply(this, objs);
  for (const o of objs) if (o && o.isObject3D && !o.userData.__isModasWing) pending.add(o);
  return res;
};

function detectClass() {
  const s = String((window.state && (window.state.heroClass || (window.state.player && (window.state.player.cls || window.state.player.classId)))) || window.selectedClass || 'warrior').toLowerCase();
  return s.includes('warr') || s.includes('guerr') ? 'warrior' : s.includes('mag') ? 'mage' : 'archer';
}

function findSpine(root) {
  let s2 = null, s1 = null, s0 = null, ch = null;
  root.traverse((o) => {
    if (!o.isBone) return;
    const n = o.name || '';
    if (!s2 && /spine2|upperchest/i.test(n)) s2 = o;
    else if (!s1 && /spine1/i.test(n)) s1 = o;
    else if (!s0 && /spine$/i.test(n)) s0 = o;
    else if (!ch && /chest|torso|upperbody/i.test(n)) ch = o;
  });
  return s2 || s1 || s0 || ch;
}
async function extractPng() {
  const buf = await (await fetch(WING_URL)).arrayBuffer();
  const len = new DataView(buf).getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
  const img = (j.images || [])[0];
  if (!img || img.bufferView === undefined) return null;
  const bv = j.bufferViews[img.bufferView];
  const url = URL.createObjectURL(new Blob([new Uint8Array(buf, 28 + len + (bv.byteOffset || 0), bv.byteLength)], { type: img.mimeType || 'image/png' }));
  return new Promise((res) => new THREE.TextureLoader().load(url, (t) => {
    URL.revokeObjectURL(url);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    res(t);
  }, undefined, () => { URL.revokeObjectURL(url); res(null); }));
}

function loadWings() {
  const loader = new GLTFLoader();
  if (MeshoptDecoder && loader.setMeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(WING_URL, async (gltf) => {
    const tex = await extractPng();
    const m = gltf.scene || (gltf.scenes && gltf.scenes[0]);
    if (!m) return;
    const box = new THREE.Box3().setFromObject(m);
    const sz = box.getSize(new THREE.Vector3());
    const ct = box.getCenter(new THREE.Vector3());
    const k = 1.45 / (Math.max(sz.x, sz.y, sz.z) || 1);
    m.scale.setScalar(k);
    m.position.set(-ct.x * k, -ct.y * k, -ct.z * k);
    m.traverse((c) => {
      if (!c.isMesh || !c.material) return;
      (Array.isArray(c.material) ? c.material : [c.material]).forEach((mt) => {
        if (tex && !mt.map) mt.map = tex;
        mt.transparent = true;
        mt.alphaTest = 0.08;
        mt.depthWrite = false;
        mt.side = THREE.DoubleSide;
      });
    });
    wingTemplate = m;
  });
}

function syncUI() {
  const q = document.getElementById('modasWingsBtn');
  if (q) q.textContent = !owned ? '🦋 Asa: Loja' : equipped ? '🦋 Asa: Equipada' : '🦋 Asa: Guardada';
  const b = document.getElementById('modasWingsShopAction');
  if (b) b.textContent = !owned ? `Comprar (${WING_PRICE_GOLD} Ouro)` : equipped ? 'Desequipar' : 'Equipar';
  const st = document.getElementById('modasWingsShopStatus');
  if (st) st.textContent = !owned ? 'Moda 3D (todas as classes)' : equipped ? 'Equipada' : 'Comprada (desequipada)';
}

function toggleEquip(val) {
  if (!owned) return;
  equipped = Boolean(val);
  localStorage.setItem(EQUIPPED_KEY, equipped ? '1' : '0');
  rigs.forEach((r) => { r.wrapper.visible = equipped && r.hero.visible; });
  syncUI();
}
function buyWings() {
  const h = window.state && typeof window.state.gold === 'number' ? window.state : window.state && window.state.player;
  if (h && typeof h.gold === 'number') {
    if (h.gold < WING_PRICE_GOLD) return window.toast && window.toast(`Ouro insuficiente (${WING_PRICE_GOLD})`, '#f87171');
    h.gold -= WING_PRICE_GOLD;
    if (window.updateHUD) window.updateHUD();
  }
  owned = true;
  localStorage.setItem(OWNED_KEY, '1');
  toggleEquip(true);
}


const WING_PRICE_DIA = 150;

let __mwThumbLoading = false;
async function ensureWingThumb() {
  if (wingThumbUrl || __mwThumbLoading) return;
  __mwThumbLoading = true;
  try {
    const buf = await (await fetch(WING_URL)).arrayBuffer();
    const len = new DataView(buf).getUint32(12, true);
    const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
    const img = (j.images || [])[0];
    if (img && img.bufferView !== undefined) {
      const bv = j.bufferViews[img.bufferView];
      const bytes = new Uint8Array(buf, 28 + len + (bv.byteOffset || 0), bv.byteLength);
      wingThumbUrl = URL.createObjectURL(new Blob([bytes], { type: img.mimeType || 'image/png' }));
    }
  } catch (_) {}
}
function updateMwCards() {
  ensureWingThumb();
  document.querySelectorAll('#mwShopCard,#mwQswCard').forEach((c) => {
    const th = c.querySelector('.mw-thumb');
    if (th && wingThumbUrl && th.getAttribute('data-loaded') !== '1') {
      th.src = wingThumbUrl;
      th.setAttribute('data-loaded', '1');
    }
    const st = c.querySelector('.mw-st');
    const btn = c.querySelector('.mw-btn');
    const labelSt = !owned ? '150 Diamantes' : equipped ? 'Equipada' : 'Guardada';
    const labelBtn = !owned ? 'Comprar (150)' : equipped ? 'Desequipar' : 'Equipar';
    if (st && st.textContent !== labelSt) st.textContent = labelSt;
    if (btn && btn.textContent !== labelBtn) btn.textContent = labelBtn;
  });
}

function buyWingsDia() {
  const s = window.state;
  const key = s && typeof s.diamonds === 'number' ? 'diamonds' : s && typeof s.gems === 'number' ? 'gems' : null;
  if (key) {
    if (s[key] < WING_PRICE_DIA) {
      if (window.toast) window.toast('Diamantes insuficientes (150)', '#f87171');
      return;
    }
    s[key] -= WING_PRICE_DIA;
    const wd = document.getElementById('wingDiamonds');
    if (wd) wd.textContent = String(s[key]);
    if (window.updateHUD) window.updateHUD();
  }
  owned = true;
  localStorage.setItem(OWNED_KEY, '1');
  toggleEquip(true);
}
function makeWingCard(id) {
  const c = document.createElement('div');
  c.id = id;
  c.style.cssText = 'padding:10px;border-radius:10px;border:1px solid #38bdf8;background:rgba(15,23,42,.92);color:#e0f2fe;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;';
  c.innerHTML = '<img class="mw-thumb" alt="Asa de Borboleta" style="width:64px;height:64px;object-fit:contain;border-radius:8px;background:rgba(2,6,23,.55);padding:3px"><strong>Asa de Borboleta</strong><div class="mw-st" style="font-size:10.5px;opacity:.85"></div><button type="button" class="mw-btn" style="padding:6px 12px;border-radius:8px;border:1px solid #38bdf8;background:#0284c7;color:#fff;font-weight:800;font-size:11px;cursor:pointer"></button>';
  const _b = c.querySelector('.mw-btn');
  _b.style.pointerEvents = 'auto';
  _b.style.position = 'relative';
  _b.style.zIndex = '20';
  _b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); if (!owned) buyWingsDia(); else toggleEquip(!equipped); updateMwCards(); };
  return c;
}
function injectShop() {
  const old = document.getElementById('modasWingsShopCard');
  if (old) old.remove();
  const shop = document.getElementById('wingShopList');
  if (shop && !document.getElementById('mwShopCard')) shop.prepend(makeWingCard('mwShopCard'));
  const qsw = document.getElementById('qswList');
  const qswTab = document.getElementById('qswTabWings');
  const qswCard = document.getElementById('mwQswCard');
  if (qsw && qswTab && qswTab.classList.contains('active')) {
    if (!qswCard) qsw.prepend(makeWingCard('mwQswCard'));
  } else if (qswCard) {
    qswCard.remove();
  }
  updateMwCards();
}


const p = new THREE.Vector3(), off = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
function tick(now) {
  requestAnimationFrame(tick);
  injectShop();
  if (wingTemplate) pending.forEach((o) => {
    const sp = o.parent && !o.userData.__wingChecked && findSpine(o);
    if (!o.parent || sp) pending.delete(o);
    if (!sp) return;
    o.userData.__wingChecked = true;
    const wrapper = new THREE.Group(), pivot = new THREE.Group();
    wrapper.userData.__isModasWing = true;
    pivot.add(wingTemplate.clone(true));
    wrapper.add(pivot);
    o.parent.add(wrapper);
    rigs.push({ hero: o, host: o.parent, spine: sp, wrapper, pivot });
  });
  const fit = FITS[detectClass()], t = (now || 0) * 0.001;
  rigs.forEach((r) => {
    r.wrapper.visible = owned && equipped && Boolean(r.hero.parent) && r.hero.visible;
    if (!r.wrapper.visible) return;
    const s = Math.max(0.05, Math.min(20, r.hero.getWorldScale(sc).y || 1));
    r.spine.getWorldPosition(p);
    r.hero.getWorldQuaternion(q);
    r.host.worldToLocal(p.add(off.set(0, fit.y * s, fit.z * s).applyQuaternion(q)));
    r.wrapper.position.copy(p);
    r.wrapper.scale.setScalar(fit.scale * s);
    r.wrapper.quaternion.copy(q);
    r.wrapper.rotateY(Math.PI);
    r.wrapper.rotateX(fit.rotX);
    r.pivot.rotation.y = Math.sin(t * 3.8) * 0.1;
    r.pivot.position.y = Math.sin(t * 2.4) * 0.035;
  });
}

loadWings();
requestAnimationFrame(tick);
