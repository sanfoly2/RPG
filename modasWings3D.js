import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const WING_URL = './assets/modas/butterfly_wings.glb';
const OWNED_KEY = 'rpg_modas_wings_owned';
const EQUIPPED_KEY = 'rpg_modas_wings_equipped';
const PRICE_DIA = 150;
const FITS = {
  archer:  { scale: 1.05, y: 0.14, z: -0.15, rotX: 0.08 },
  warrior: { scale: 1.18, y: 0.16, z: -0.18, rotX: 0.06 },
  mage:    { scale: 1.15, y: 0.16, z: -0.22, rotX: 0.06 },
};

let owned = localStorage.getItem(OWNED_KEY) === '1';
let equipped = owned && localStorage.getItem(EQUIPPED_KEY) === '1';
let wingTemplate = null;
let thumbUrl = '';
const pending = new Set();
const rigs = [];

const origAdd = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (...objs) {
  const res = origAdd.apply(this, objs);
  for (const o of objs) {
    if (o && o.isObject3D && !o.userData.__isModasWing && !o.userData.__wingChecked) {
      pending.add(o);
    }
  }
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

async function initAssets() {
  try {
    const buf = await (await fetch(WING_URL)).arrayBuffer();
    const len = new DataView(buf).getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
    const img = (json.images || [])[0];
    let tex = null;
    if (img && img.bufferView !== undefined) {
      const bv = json.bufferViews[img.bufferView];
      const bytes = new Uint8Array(buf, 28 + len + (bv.byteOffset || 0), bv.byteLength);
      thumbUrl = URL.createObjectURL(new Blob([bytes], { type: img.mimeType || 'image/png' }));
      tex = await new Promise((res) => new THREE.TextureLoader().load(thumbUrl, (t) => {
        t.flipY = false;
        t.colorSpace = THREE.SRGBColorSpace;
        res(t);
      }, undefined, () => res(null)));
    }
    const loader = new GLTFLoader();
    if (MeshoptDecoder && loader.setMeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
    loader.parse(buf, '', (gltf) => {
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
          mt.needsUpdate = true;
        });
      });
      wingTemplate = m;
    });
  } catch (err) {
    console.error('Erro ao carregar asa:', err);
  }
}

function handleAction(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  if (!owned) {
    const s = window.state;
    const key = s && typeof s.diamonds === 'number' ? 'diamonds' : s && typeof s.gems === 'number' ? 'gems' : null;
    if (key) {
      if (s[key] < PRICE_DIA) {
        if (window.toast) window.toast('Diamantes insuficientes (150)', '#f87171');
        return;
      }
      s[key] -= PRICE_DIA;
      const wd = document.getElementById('wingDiamonds');
      if (wd) wd.textContent = String(s[key]);
      if (window.updateHUD) window.updateHUD();
    }
    owned = true;
    equipped = true;
    localStorage.setItem(OWNED_KEY, '1');
    localStorage.setItem(EQUIPPED_KEY, '1');
  } else {
    equipped = !equipped;
    localStorage.setItem(EQUIPPED_KEY, equipped ? '1' : '0');
  }
  syncCards();
}

function makeCard(id) {
  const c = document.createElement('div');
  c.id = id;
  c.style.cssText = 'padding:10px;border-radius:10px;border:1px solid #38bdf8;background:rgba(15,23,42,.92);color:#e0f2fe;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;';
  const img = document.createElement('img');
  img.className = 'mw-thumb';
  img.alt = 'Asa de Borboleta';
  img.style.cssText = 'width:64px;height:64px;object-fit:contain;border-radius:8px;background:rgba(2,6,23,.55);padding:3px;';
  const title = document.createElement('strong');
  title.textContent = 'Asa de Borboleta';
  const st = document.createElement('div');
  st.className = 'mw-st';
  st.style.cssText = 'font-size:10.5px;opacity:.88;';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mw-btn';
  btn.style.cssText = 'padding:7px 12px;border-radius:8px;border:1px solid #38bdf8;background:#0284c7;color:#fff;font-weight:800;font-size:11px;cursor:pointer;position:relative;z-index:30;pointer-events:auto;';
  btn.addEventListener('click', handleAction);
  c.append(img, title, st, btn);
  return c;
}

function syncCards() {
  const shop = document.getElementById('wingShopList');
  if (shop && !document.getElementById('mwShopCard')) shop.prepend(makeCard('mwShopCard'));
  const qsw = document.getElementById('qswList');
  const qswTab = document.getElementById('qswTabWings');
  const qswCard = document.getElementById('mwQswCard');
  if (qsw && qswTab && qswTab.classList.contains('active')) {
    if (!qswCard) qsw.prepend(makeCard('mwQswCard'));
  } else if (qswCard) {
    qswCard.remove();
  }
  const stText = !owned ? '150 Diamantes' : equipped ? 'Equipada' : 'Guardada';
  const btnText = !owned ? 'Comprar (150)' : equipped ? 'Desequipar' : 'Equipar';
  document.querySelectorAll('#mwShopCard,#mwQswCard').forEach((c) => {
    const im = c.querySelector('.mw-thumb');
    if (im && thumbUrl && im.src !== thumbUrl) im.src = thumbUrl;
    c.querySelector('.mw-st').textContent = stText;
    c.querySelector('.mw-btn').textContent = btnText;
  });
}

const sc = new THREE.Vector3();
function tick(now) {
  requestAnimationFrame(tick);
  syncCards();
  if (wingTemplate && pending.size) {
    let n = 0;
    for (const o of pending) {
      if (++n > 12) break;
      pending.delete(o);
      if (!o.parent || o.userData.__wingChecked) continue;
      const sp = findSpine(o);
      if (!sp || sp.userData.__wingsAttached) continue;
      o.userData.__wingChecked = true;
      sp.userData.__wingsAttached = true;
      const wrapper = new THREE.Group(), pivot = new THREE.Group();
      wrapper.userData.__isModasWing = true;
      pivot.add(wingTemplate.clone(true));
      wrapper.add(pivot);
      origAdd.call(sp, wrapper);
      rigs.push({ hero: o, spine: sp, wrapper, pivot });
    }
  }
  const fit = FITS[detectClass()], t = (now || 0) * 0.001;
  for (let i = rigs.length - 1; i >= 0; i--) {
    const r = rigs[i];
    if (!r.spine.parent) { rigs.splice(i, 1); continue; }
    r.wrapper.visible = owned && equipped && r.hero.visible;
    if (!r.wrapper.visible) continue;
    r.spine.getWorldScale(sc);
    const inv = 1 / (sc.y || 1);
    r.wrapper.scale.setScalar(fit.scale * inv);
    r.wrapper.position.set(0, fit.y * inv, fit.z * inv);
    r.wrapper.rotation.set(fit.rotX, Math.PI, 0);
    r.pivot.rotation.y = Math.sin(t * 3.8) * 0.1;
    r.pivot.position.y = Math.sin(t * 2.4) * 0.035;
  }
}

initAssets();
requestAnimationFrame(tick);
  syncCards();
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
    r.spine.getWorldScale(sc);
    const inv = 1 / (sc.y || 1);
    const unit = (sc.y || 1) * inv;
    r.spine.getWorldPosition(wp);
    r.hero.getWorldQuaternion(wq);
    off.set(0, fit.y * unit, fit.z * unit).applyQuaternion(wq);
    r.host.worldToLocal(wp.add(off));
    r.wrapper.position.copy(wp);
    r.wrapper.scale.setScalar(fit.scale * unit);
    r.wrapper.quaternion.copy(wq);
    r.wrapper.rotateY(Math.PI);
    r.wrapper.rotateX(fit.rotX);
    r.pivot.rotation.y = Math.sin(t * 3.8) * 0.1;
    r.pivot.position.y = Math.sin(t * 2.4) * 0.035;
  });
}

initAssets();
requestAnimationFrame(tick);
  syncCards();
  if (wingTemplate) pending.forEach((o) => {
    const sp = o.parent && !o.userData.__wingChecked && findSpine(o);
    if (!o.parent || sp) pending.delete(o);
    if (!sp) return;
    o.userData.__wingChecked = true;
    const wrapper = new THREE.Group(), pivot = new THREE.Group();
    wrapper.userData.__isModasWing = true;
    pivot.add(wingTemplate.clone(true));
    wrapper.add(pivot);
    sp.add(wrapper);
    rigs.push({ hero: o, spine: sp, wrapper, pivot });
  });
  const fit = FITS[detectClass()], t = (now || 0) * 0.001;
  rigs.forEach((r) => {
    r.wrapper.visible = owned && equipped && Boolean(r.spine.parent) && r.hero.visible;
    if (!r.wrapper.visible) return;
    r.spine.getWorldScale(sc);
    const inv = 1 / (sc.y || 1);
    r.wrapper.scale.setScalar(fit.scale * inv);
    r.wrapper.position.set(0, fit.y * inv, fit.z * inv);
    r.wrapper.rotation.set(fit.rotX, Math.PI, 0);
    r.pivot.rotation.y = Math.sin(t * 3.8) * 0.1;
    r.pivot.position.y = Math.sin(t * 2.4) * 0.035;
  });
}

initAssets();
requestAnimationFrame(tick);
  syncCards();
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

initAssets();
requestAnimationFrame(tick);
