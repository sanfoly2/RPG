
// __rotatedTouchScroll
function bindRotatedScroll(id) {
  const el = document.getElementById(id);
  if (!el || el.dataset.rotScroll === '1') return;
  el.dataset.rotScroll = '1';
  let sx = 0, sy = 0, startTop = 0, active = false;
  el.addEventListener('touchstart', (e) => {
    if (!e.touches || !e.touches[0]) return;
    active = true;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    startTop = el.scrollTop;
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (!active || !e.touches || !e.touches[0]) return;
    const dx = e.touches[0].clientX - sx;
    const dy = e.touches[0].clientY - sy;
    const delta = Math.abs(dx) > Math.abs(dy) ? dx : -dy;
    el.scrollTop = startTop + delta;
  }, { passive: true });
  el.addEventListener('touchend', () => { active = false; }, { passive: true });
}

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const WING_KEY = 'butterfly_glb';
const WING_URL = './assets/modas/butterfly_wings.glb';
const FITS = {
  archer:  { scale: 1.05, y: 0.14, z: -0.15, rotX: 0.08 },
  warrior: { scale: 1.18, y: 0.16, z: -0.18, rotX: 0.06 },
  mage:    { scale: 1.15, y: 0.16, z: -0.22, rotX: 0.06 },
};

let wingTemplate = null;
let thumbUrl = '';
let hellThumbUrl = '';
(async () => {
  try {
    const buf = await (await fetch('./assets/modas/hell_wings.glb')).arrayBuffer();
    const hLen = new DataView(buf).getUint32(12, true);
    const hJson = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, hLen)));
    const hImg = (hJson.images || [])[0];
    let hTex = null;
    if (hImg && hImg.bufferView !== undefined) {
      const hBv = hJson.bufferViews[hImg.bufferView];
      const hBytes = new Uint8Array(buf, 28 + hLen + (hBv.byteOffset || 0), hBv.byteLength);
      const hBmp = await createImageBitmap(new Blob([hBytes], { type: hImg.mimeType || 'image/png' }));
      const hCv = document.createElement('canvas');
      hCv.width = hBmp.width;
      hCv.height = hBmp.height;
      hCv.getContext('2d').drawImage(hBmp, 0, 0);
      hTex = new THREE.CanvasTexture(hCv);
      hTex.flipY = false;
      hTex.colorSpace = THREE.SRGBColorSpace;
      hTex.magFilter = THREE.NearestFilter;
      hTex.minFilter = THREE.NearestFilter;
      hTex.needsUpdate = true;
    }
    const loader = new GLTFLoader();
    if (MeshoptDecoder && loader.setMeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
    loader.parse(buf, '', (gltf) => {
      const m = gltf.scene || (gltf.scenes && gltf.scenes[0]);
      if (!m) return;
      if (gltf.animations && gltf.animations.length) {
        const mx = new THREE.AnimationMixer(m);
        gltf.animations.forEach((cl) => mx.clipAction(cl).play());
        mx.update(0.05);
        m.updateMatrixWorld(true);
      }
      m.traverse((c) => {
        if (!c.isMesh) return;
        c.material = new THREE.MeshBasicMaterial({
          map: hTex,
          transparent: true,
          alphaTest: 0.1,
          depthWrite: true,
          side: THREE.DoubleSide,
        });
      });
      const box = new THREE.Box3().setFromObject(m);
      const sz = box.getSize(new THREE.Vector3());
      const ct = box.getCenter(new THREE.Vector3());
      const k = 1.6 / (Math.max(sz.x, sz.y, sz.z) || 1);
      m.scale.setScalar(k);
      m.position.set(-ct.x * k, -ct.y * k, -ct.z * k);
      const sc = new THREE.Scene();
      sc.add(new THREE.AmbientLight(0xffffff, 1.4));
      const dl = new THREE.DirectionalLight(0xffedd5, 1.2);
      dl.position.set(1, 2, 3);
      sc.add(dl);
      sc.add(m);
      const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
      cam.position.set(0, 0, 2.7);
      const rr = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      rr.setSize(128, 128);
      rr.render(sc, cam);
      hellThumbUrl = rr.domElement.toDataURL('image/png');
      rr.dispose();
    });
  } catch (_) {}
})();

const wrappedInsts = new WeakSet();
const activeRigs = new Map();

function findSpine(root) {
  if (!root || !root.traverse) return null;
  let s2 = null, s1 = null, s0 = null, ch = null;
  root.traverse((o) => {
    if (!o.isBone) return;
    const n = o.name || '';
    if (!s2 && /spine2|upperchest/i.test(n)) s2 = o;
    else if (!s1 && /spine1/i.test(n)) s1 = o;
    else if (!s0 && /spine$/i.test(n)) s0 = o;
    else if (!ch && /chest|torso|upperbody/i.test(n)) ch = o;
  });
  return s2 || s1 || s0 || ch || root;
}

function mountOnInst(inst, show) {
  const cur = activeRigs.get(inst);
  if (!show) {
    if (cur) cur.wrapper.visible = false;
    return;
  }
  if (!wingTemplate) return;
  const root = inst.root || inst.model || inst.mesh || inst.group;
  const sp = findSpine(root);
  if (!sp) return;
  if (!cur || cur.spine !== sp) {
    if (cur && cur.wrapper.parent) cur.wrapper.parent.remove(cur.wrapper);
    const wrapper = new THREE.Group();
    const pivot = new THREE.Group();
    pivot.add(wingTemplate.clone(true));
    wrapper.add(pivot);
    sp.add(wrapper);
    activeRigs.set(inst, { spine: sp, wrapper, pivot, cls: inst._cls || 'archer' });
  }
  activeRigs.get(inst).wrapper.visible = true;
}

function wrapInst(inst) {
  if (!inst || typeof inst.applyWing !== 'function' || wrappedInsts.has(inst)) return;
  wrappedInsts.add(inst);
  const origApply = inst.applyWing.bind(inst);
  const origCls = typeof inst.setCharacterClass === 'function' ? inst.setCharacterClass.bind(inst) : null;
  if (origCls) {
    inst.setCharacterClass = (c) => { inst._cls = c; return origCls(c); };
  }
  inst.applyWing = (wingObj) => {
    const isGlb = Boolean(wingObj && (wingObj.key === WING_KEY || wingObj.glbUrl === WING_URL));
    inst._wantButterflyGlb = isGlb;
    const res = origApply(isGlb ? null : wingObj);
    mountOnInst(inst, isGlb);
    return res;
  };
}

function cutCornersToAlpha(img) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data, w = c.width, h = c.height;
  const cs = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
  let br = 0, bg = 0, bb = 0;
  for (const i of cs) { br += d[i]; bg += d[i + 1]; bb += d[i + 2]; }
  br /= 4; bg /= 4; bb /= 4;
  for (let i = 0; i < d.length; i += 4) {
    const dist = Math.hypot(d[i] - br, d[i + 1] - bg, d[i + 2] - bb);
    if (dist < 26) d[i + 3] = 0;
    else if (dist < 60) d[i + 3] = Math.round(d[i + 3] * ((dist - 26) / 34));
  }
  ctx.putImageData(id, 0, 0);
  const out = new THREE.CanvasTexture(c);
  out.flipY = false;
  out.colorSpace = THREE.SRGBColorSpace;
  out.needsUpdate = true;
  return out;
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
      const bmp = await createImageBitmap(new Blob([bytes], { type: img.mimeType || 'image/png' }));
      const cv = document.createElement('canvas');
      cv.width = bmp.width;
      cv.height = bmp.height;
      const cx = cv.getContext('2d');
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.drawImage(bmp, 0, 0);
      const id = cx.getImageData(0, 0, cv.width, cv.height);
      const px = id.data;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 40) px[i + 3] = 0;
      }
      cx.putImageData(id, 0, 0);
      tex = new THREE.CanvasTexture(cv);
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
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
        if (!c.isMesh) return;
        const g = c.geometry;
        if (g && g.attributes && g.attributes.position) {
          g.computeBoundingBox();
          const bb = g.boundingBox;
          const uv = g.attributes.uv;
          let needUv = !uv;
          if (uv) {
            let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
            for (let i = 0; i < uv.count; i++) {
              const u = uv.getX(i), v = uv.getY(i);
              if (u < minU) minU = u;
              if (u > maxU) maxU = u;
              if (v < minV) minV = v;
              if (v > maxV) maxV = v;
            }
            if ((maxU - minU) < 0.05 || (maxV - minV) < 0.05) needUv = true;
          }
          if (needUv && bb) {
            const pos = g.attributes.position;
            const arr = new Float32Array(pos.count * 2);
            const dx = (bb.max.x - bb.min.x) || 1;
            const dy = (bb.max.y - bb.min.y) || 1;
            for (let i = 0; i < pos.count; i++) {
              arr[i * 2] = (pos.getX(i) - bb.min.x) / dx;
              arr[i * 2 + 1] = 1 - (pos.getY(i) - bb.min.y) / dy;
            }
            g.setAttribute('uv', new THREE.BufferAttribute(arr, 2));
          }
        }
        c.material = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.12,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
      });
      wingTemplate = m;
    });
  } catch (err) {
    console.error('Erro ao carregar butterfly_wings.glb:', err);
  }
}

function patchOfficialThumbs() {
  if (!thumbUrl) return;
  window._butterflyThumbUrl = thumbUrl;
  const frPrev = document.getElementById('frSkinPreview');
  if (frPrev) {
    const oldFr = frPrev.querySelector('img');
    if (!oldFr || oldFr.getAttribute('data-thumb-ok') !== '1') {
      frPrev.innerHTML = '<img src="' + thumbUrl + '" data-thumb-ok="1" alt="Asa de Borboleta" style="width:88px;height:88px;object-fit:contain;object-position:center;border-radius:10px;display:block;margin:0 auto;transform:translateY(-6px)">';
      frPrev.setAttribute('data-bf-ready', 'thumb');
    }
  }
  document.querySelectorAll('#wingShopList .shop-card, #qswList > *').forEach((card) => {
    if (card.textContent && card.textContent.includes('Asas Infernais') && hellThumbUrl) {
      const swH = card.querySelector('.swatch');
      const _oldH = swH && swH.querySelector("img"); if (swH && (!_oldH || _oldH.src !== hellThumbUrl)) {
        swH.innerHTML = '<img src="' + hellThumbUrl + '" alt="Asas Infernais" style="width:48px;height:48px;object-fit:contain">';
      }
      return;
    }
    if (!card.textContent || !card.textContent.includes('Asa de Borboleta')) return;
    const sw = card.querySelector('.swatch');
    if (sw && !sw.querySelector('img')) {
      sw.innerHTML = `<img src="${thumbUrl}" alt="Asa de Borboleta" style="width:48px;height:48px;object-fit:contain">`;
    }
  });
}

const sc = new THREE.Vector3();
function tick(now) {
  requestAnimationFrame(tick);
  if (window.archer3d && window.archer3d.archer) wrapInst(window.archer3d.archer);
  if (window.archerPreview3d) {
    if (window.archerPreview3d.archer) wrapInst(window.archerPreview3d.archer);
    if (window.archerPreview3d.actors) Object.values(window.archerPreview3d.actors).forEach(wrapInst);
  }
  patchOfficialThumbs();
  bindRotatedScroll("qswList");
  bindRotatedScroll("wingShopList");
  const t = (now || 0) * 0.001;
  activeRigs.forEach((r, inst) => {
    if (inst._wantButterflyGlb && !r.wrapper.visible) mountOnInst(inst, true);
    if (!r.wrapper.visible) return;
    const fit = FITS[r.cls] || FITS.archer;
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
