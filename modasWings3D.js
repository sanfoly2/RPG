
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

const EXTRA_WING_URLS = {
  wing_extra_1: './assets/modas/wing_extra_1.glb',
  wing_extra_2: './assets/modas/wing_extra_2.glb',
  wing_extra_3: './assets/modas/wing_extra_3.glb',
  wing_extra_4: './assets/modas/wing_extra_4.glb',
  wing_extra_5: './assets/modas/wing_extra_5.glb'
};
const EXTRA_WING_NAMES = {
  wing_extra_1: 'Asa Borboleta I',
  wing_extra_2: 'Asa Borboleta II',
  wing_extra_3: 'Asa Borboleta III',
  wing_extra_4: 'Asa Borboleta IV',
  wing_extra_5: 'Asa Borboleta V'
};
const extraWingTemplates = {};
const extraWingThumbs = {};
const extraWingLoading = {};
function loadExtraWingGlb(wKey) {
  const url = EXTRA_WING_URLS[wKey];
  if (!url || extraWingTemplates[wKey] || extraWingLoading[wKey]) return;
  extraWingLoading[wKey] = (async () => {
    try {
      const buf = await (await fetch(url)).arrayBuffer();
      const len = new DataView(buf).getUint32(12, true);
      const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
      const img = (json.images || [])[0];
      let tex = null;
      if (img && img.bufferView !== undefined) {
        const bv = json.bufferViews[img.bufferView];
        const bytes = new Uint8Array(buf, 28 + len + (bv.byteOffset || 0), bv.byteLength);
        const bmp = await createImageBitmap(new Blob([bytes], { type: img.mimeType || 'image/png' }));
        const cv = document.createElement('canvas');
        cv.width = bmp.width; cv.height = bmp.height;
        const cx = cv.getContext('2d');
        cx.clearRect(0, 0, cv.width, cv.height);
        cx.drawImage(bmp, 0, 0);
        const id = cx.getImageData(0, 0, cv.width, cv.height);
        const px = id.data;
        for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 40) px[i + 3] = 0; }
        cx.putImageData(id, 0, 0);
        extraWingThumbs[wKey] = cv.toDataURL('image/png');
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
                if (u < minU) minU = u; if (u > maxU) maxU = u;
                if (v < minV) minV = v; if (v > maxV) maxV = v;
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
            map: tex || (c.material && c.material.map) || null,
            transparent: true,
            alphaTest: 0.08,
            side: THREE.DoubleSide,
            depthWrite: false
          });
          c.frustumCulled = false;
        });
        extraWingTemplates[wKey] = m;
      });
    } catch (_) {}
  })();
}
Object.keys(EXTRA_WING_URLS).forEach(loadExtraWingGlb);
const WING_KEY = 'butterfly_glb';
const WING_URL = './assets/modas/butterfly_wings.glb';
const FITS = window.WING_FITS = {
  archer: { scale: 1.05, y: 0.14, z: -0.15, rotX: 0.08 },
  warrior: { scale: 1.20, x: -0.11, y: 0.11, z: -0.04, rotX: 0.06, rotY: 0.82, rotZ: 0.10 },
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
      hellThumbUrl = rr.domElement.toDataURL('image/png'); window._hellThumbUrl = hellThumbUrl;
      rr.dispose();
    });
  } catch (_) {}
})();

const wrappedInsts = new WeakSet();
const activeRigs = window._wingRigs = new Map();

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
  if (!window._allBowInsts) window._allBowInsts = new Set();
  window._allBowInsts.add(inst);
  const origApply = inst.applyWing.bind(inst);
  const origCls = typeof inst.setCharacterClass === 'function' ? inst.setCharacterClass.bind(inst) : null;
  if (origCls) {
    inst.setCharacterClass = (c) => { inst._cls = c; const cur = activeRigs.get(inst); if (cur) cur.cls = c; return origCls(c); };
  }
  inst.applyWing = (wingObj, cls) => { if (cls) { inst._cls = cls; const cur = activeRigs.get(inst); if (cur) cur.cls = cls; }
    inst._wantButterflyGlb = false;
    mountOnInst(inst, false);
    return origApply(wingObj, cls);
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
  if (frPrev && hellThumbUrl) {
    const oldFr = frPrev.querySelector('img');
    if (!oldFr || oldFr.getAttribute('src') !== hellThumbUrl) {
      frPrev.innerHTML = '<img src="' + hellThumbUrl + '" data-thumb-ok="1" alt="Asas Infernais" style="width:96px;height:96px;object-fit:contain;object-position:center;border-radius:10px;display:block;margin:0 auto">';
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
  Object.keys(EXTRA_WING_NAMES).forEach((wk) => {
    const wName = EXTRA_WING_NAMES[wk];
    const tSrc = extraWingThumbs[wk] || ('./assets/modas/' + wk + '.png');
    document.querySelectorAll('[class*="card"], [class*="item"], [class*="wing"]').forEach((card) => {
      if (!(card.textContent || '').includes(wName)) return;
      const sw = card.querySelector('svg, .swatch, [class*="icon"], [class*="thumb"]');
      if (!sw) return;
      const cur = sw.tagName === 'IMG' ? sw : sw.querySelector('img');
      if (!cur || cur.getAttribute('src') !== tSrc) {
        const html = '<img src="' + tSrc + '" alt="' + wName + '" style="width:48px;height:48px;object-fit:contain;display:block;">';
        if (sw.tagName === 'SVG' || sw.tagName === 'svg') sw.outerHTML = html; else sw.innerHTML = html;
      }
    });
  });
  bindRotatedScroll("qswList");
  bindRotatedScroll("wingShopList");
  const t = (now || 0) * 0.001;
  activeRigs.forEach((r, inst) => {
    if (inst._wantButterflyGlb && !r.wrapper.visible) mountOnInst(inst, true);
    if (!r.wrapper.visible) return;
    const desiredKey = inst._glbWingKey || WING_KEY;
    const desiredTpl = (desiredKey === WING_KEY) ? wingTemplate : extraWingTemplates[desiredKey];
    if (desiredTpl && r.pivot && r._mountedKey !== desiredKey) {
      while (r.pivot.children.length) r.pivot.remove(r.pivot.children[0]);
      r.pivot.add(desiredTpl.clone(true));
      r._mountedKey = desiredKey;
    }
    const curCls = inst._cls ? inst._cls : r.cls; const fit = FITS[curCls] || FITS.archer;
    r.spine.getWorldScale(sc);
    const inv = 1 / (sc.y || 1);
    r.wrapper.scale.setScalar(fit.scale * inv);
      r.wrapper.position.set((fit.x ? fit.x : 0) * inv, fit.y * inv, fit.z * inv);
      r.wrapper.rotation.set(fit.rotX, fit.rotY == null ? Math.PI : fit.rotY, fit.rotZ ? fit.rotZ : 0);
    r.pivot.rotation.y = Math.sin(t * 3.8) * 0.1;
    r.pivot.position.y = Math.sin(t * 2.4) * 0.035;
  });
}

initAssets();
requestAnimationFrame(tick);



/* === ARCO ELFICO 3D (AUTO-ATTACH NA MAO ESQUERDA DA ARQUEIRA) === */
(function initArcherBow3D(){
  const M={arco_fenix:'./assets/weapons/arco_fenix.glb?v=1',arco_cristal:'./assets/weapons/arco_cristal.glb?v=1',arco_abismo:'./assets/weapons/arco_abismo.glb?v=1',arco_solar:'./assets/weapons/arco_solar.glb?v=1',arco_dragao:'./assets/weapons/arco_dragao.glb?v=1',arco_flamejante:'./assets/weapons/arco_flamejante.glb?v=2',arco_glacial:'./assets/weapons/arco_glacial.glb?v=2',arco_tempestade:'./assets/weapons/arco_tempestade.glb?v=2',arco_sombrio:'./assets/weapons/arco_sombrio.glb?v=2',arco_celestial:'./assets/weapons/arco_celestial.glb?v=2',default:'./assets/weapons/arco_elfico.glb?v=1'};
  window.BOW_CFG=window.BOW_CFG||{scale:0.82,rx:1.8,ry:-3.03,rz:-2.05,px:0.005,py:0.04,pz:0.01};
  const ld=new GLTFLoader(),tp={},ln={},mt=new WeakMap(),sc=new THREE.Vector3();const FX={arco_fenix:{c:0xff6a1a,c2:0xffb703,sp:1.6,spd:3.8},arco_cristal:{c:0x38bdf8,c2:0xff6ad5,sp:1.6,spd:3.8},arco_abismo:{c:0xff1f8f,c2:0x22e0d0,sp:1.6,spd:3.8},arco_solar:{c:0xffc328,c2:0x18c9c0,sp:1.6,spd:3.8},arco_dragao:{c:0x10b83a,c2:0xc6ff5a,sp:1.6,spd:3.8},arco_flamejante:{c:0xff6a1a,c2:0xffd166,sp:2.2,spd:5.0},arco_glacial:{c:0x38bdf8,c2:0xe0f2fe,sp:0.8,spd:2.4},arco_tempestade:{c:0x60a5fa,c2:0xfde047,sp:3.2,spd:7.5},arco_sombrio:{c:0xa855f7,c2:0xe879f9,sp:1.2,spd:3.2},arco_celestial:{c:0xfacc15,c2:0xfef08a,sp:1.0,spd:2.8}};const _cv=document.createElement('canvas');_cv.width=_cv.height=32;const _cx=_cv.getContext('2d');const _gr=_cx.createRadialGradient(16,16,1,16,16,15);_gr.addColorStop(0,'rgba(255,255,255,1)');_gr.addColorStop(0.4,'rgba(255,255,255,0.6)');_gr.addColorStop(1,'rgba(255,255,255,0)');_cx.fillStyle=_gr;_cx.fillRect(0,0,32,32);const _ptTex=new THREE.CanvasTexture(_cv);function mkFx(k){const cfg=FX[k];if(!cfg)return null;const g=new THREE.Group();const N=20,pos=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){ph[i]=Math.random();pos[i*3]=(Math.random()-0.5)*0.22;pos[i*3+1]=(Math.random()-0.5)*0.9;pos[i*3+2]=(Math.random()-0.5)*0.16;}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const mat=new THREE.PointsMaterial({map:_ptTex,color:cfg.c2,size:0.09,transparent:true,opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false});const pts=new THREE.Points(geo,mat);pts._ph=ph;pts._cfg=cfg;g.add(pts);const lgt=new THREE.PointLight(cfg.c,1.1,1.6);g.add(lgt);g._pts=pts;g._lgt=lgt;g._cfg=cfg;return g;}
  function get(k){if(tp[k]||ln[k]||!M[k])return;ln[k]=1;ld.load(M[k],g=>{const m=g.scene||(g.scenes&&g.scenes[0]);if(!m)return;m.traverse(c=>{if(c.isMesh&&c.material)(Array.isArray(c.material)?c.material:[c.material]).forEach(x=>{x.side=THREE.DoubleSide;if(x.transparent)x.depthWrite=false;if(x.emissive&&(x.emissive.r+x.emissive.g+x.emissive.b)>0.1)x.emissiveIntensity=1.5;});});tp[k]=m;},0,()=>{ln[k]=0;});}
  function handOf(r){let f=null,sp=null;r.traverse(o=>{if(!o.isBone)return;const n=(o.name||'').toLowerCase();if(!f&&(n.endsWith('lefthand')||n.includes('left_hand')||n.includes('hand_l')||n.includes('hand.l')||(n.includes('hand')&&(n.includes('left')||n.includes('_l')||n.endsWith('l')))))f=o;if(!sp&&n.includes('spine'))sp=o;});return f||sp;}
  function keyNow(){const p=window._lobbyPreviewSkin;if(p&&M[p])return p;try{const e=window.getEquippedSkin?window.getEquippedSkin():(window.save&&window.save.equippedSkin);if(e&&M[e])return e;}catch(x){}return 'default';}
  function allInsts(){const s=new Set();try{if(window._allBowInsts)window._allBowInsts.forEach(i=>s.add(i));}catch(e){}try{if(window.archer3d&&window.archer3d.archer)s.add(window.archer3d.archer);}catch(e){}try{if(window.archerPreview3d&&window.archerPreview3d.archer)s.add(window.archerPreview3d.archer);}catch(e){}try{if(window.archerPreview3d&&window.archerPreview3d.actors)Object.values(window.archerPreview3d.actors).forEach(i=>{if(i)s.add(i);});}catch(e){}try{if(typeof activeRigs!=='undefined')activeRigs.forEach((v,k)=>{if(k&&(k.root||k.model||k.mesh||k.group))s.add(k);});}catch(e){}return s;}
  let _bf=0;function tick(){requestAnimationFrame(tick);if((_bf++%2)!==0)return;const k=keyNow();get(k);const ak=tp[k]?k:'default';const t=tp[ak];if(!t)return;const c=window.BOW_CFG;allInsts().forEach(inst=>{const cls=inst._cls||(typeof activeRigs!=='undefined'&&activeRigs.get(inst)&&activeRigs.get(inst).cls)||'archer';if(cls!=='archer'){const o=mt.get(inst);if(o)o.w.visible=false;return;}const rt=inst.root||inst.model||inst.mesh||inst.group;if(!rt)return;let b=mt.get(inst);if(!b||b.k!==ak){const h=handOf(rt);if(!h)return;if(b&&b.w&&b.w.parent)b.w.parent.remove(b.w);const w=new THREE.Group();const _cl=t.clone(true);_cl.traverse(o=>{if(o.isMesh||o.isSkinnedMesh)o._isNewBow=true;});const _virar=/^arco_(fenix|cristal|abismo|solar|dragao)$/.test(ak);if(_virar)_cl.rotation.y=Math.PI;const _ml=[];rt.traverse(o=>{if((o.isMesh||o.isSkinnedMesh)&&!o._isNewBow)_ml.push(o);});if(_ml[3])_ml[3].visible=false;const _ems=[];_cl.traverse(o=>{if(o.isMesh&&o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(x=>{if(x.emissive&&(x.emissive.r+x.emissive.g+x.emissive.b)>0.08)_ems.push(x);});}});const _fx=mkFx(ak);if(_fx)w.add(_fx);w.add(_cl);h.add(w);b={h,w,k:ak,ems:_ems,fx:_fx};mt.set(inst,b);}b.w.visible=true;b.h.getWorldScale(sc);const v=1/(sc.y||1);b.w.scale.setScalar(c.scale*v);b.w.position.set(c.px*v,c.py*v,c.pz*v);b.w.rotation.set(c.rx,c.ry,c.rz);const _a=window.ajusteArma(ak);b.w.scale.multiplyScalar(_a.s);b.w.position.x+=_a.px*v;b.w.position.y+=_a.py*v;b.w.position.z+=_a.pz*v;b.w.rotation.x+=_a.rx;b.w.rotation.y+=_a.ry;b.w.rotation.z+=_a.rz;if(!b._fg){b._fg=[];rt.traverse(o=>{if(!o.isBone)return;const nm=(o.name||'');const isF=nm.includes('Index')?1:nm.includes('Middle')?1:nm.includes('Ring')?1:nm.includes('Pinky')?1:0;if(nm.includes('LeftHand')&&isF&&!nm.endsWith('4'))b._fg.push(o);});}if(b._fg.length)b._fg.forEach(o=>{o.rotation.z=-1.1;});const _tm=performance.now()*0.001;if(b.fx){const cfg=b.fx._cfg,pu=0.5+0.5*Math.sin(_tm*cfg.spd);if(b.ems)b.ems.forEach(x=>{x.emissiveIntensity=1.5+pu*1.6;});b.fx._lgt.intensity=0.7+pu*0.9;const pa=b.fx._pts.geometry.attributes.position.array,ph=b.fx._pts._ph;for(let i=0;i<ph.length;i++){const u=(_tm*cfg.sp*0.45+ph[i])%1;pa[i*3]=Math.sin(_tm*3+i*1.7)*0.12;pa[i*3+1]=-0.45+u*0.95;pa[i*3+2]=Math.cos(_tm*2.4+i*1.3)*0.08;}b.fx._pts.geometry.attributes.position.needsUpdate=true;}});}
  requestAnimationFrame(tick);
})();

/* --- ESPADAS ELEMENTAIS 3D (NO SWORDGROUP ORIGINAL DA GUERREIRA) --- */
(function initWarriorSword3D(){
  const M={espada_fenix:'./assets/weapons/espada_fenix.glb?v=1',espada_cristal:'./assets/weapons/espada_cristal.glb?v=1',espada_abismo:'./assets/weapons/espada_abismo.glb?v=1',espada_solar:'./assets/weapons/espada_solar.glb?v=1',espada_dragao:'./assets/weapons/espada_dragao.glb?v=1',espada_flamejante:'./assets/weapons/espada_flamejante.glb?v=1',espada_glacial:'./assets/weapons/espada_glacial.glb?v=1',espada_tempestade:'./assets/weapons/espada_tempestade.glb?v=1',espada_sombria:'./assets/weapons/espada_sombria.glb?v=1',espada_celestial:'./assets/weapons/espada_celestial.glb?v=1'};
  const FX={espada_fenix:{c:0xff6a1a,c2:0xffb703,sp:1.6,spd:3.8},espada_cristal:{c:0x38bdf8,c2:0xff6ad5,sp:1.6,spd:3.8},espada_abismo:{c:0xff1f8f,c2:0x22e0d0,sp:1.6,spd:3.8},espada_solar:{c:0xffc328,c2:0x18c9c0,sp:1.6,spd:3.8},espada_dragao:{c:0x10b83a,c2:0xc6ff5a,sp:1.6,spd:3.8},espada_flamejante:{c:0xff6a1a,c2:0xffd166,sp:2.2,spd:5.0},espada_glacial:{c:0x38bdf8,c2:0xe0f2fe,sp:0.8,spd:2.4},espada_tempestade:{c:0x0a85f7,c2:0xe879f9,sp:1.2,spd:3.2},espada_sombria:{c:0xd946ef,c2:0xc084fc,sp:1.5,spd:4.2},espada_celestial:{c:0xfacc15,c2:0xfef08a,sp:1.0,spd:2.8}};
  const ld=new GLTFLoader(),tp={},ln={},mt=new WeakMap();
  const _cv=document.createElement('canvas');_cv.width=_cv.height=32;
  const _cx=_cv.getContext('2d'),_gr=_cx.createRadialGradient(16,16,1,16,16,15);
  _gr.addColorStop(0,'rgba(255,255,255,1)');_gr.addColorStop(0.4,'rgba(255,255,255,0.6)');_gr.addColorStop(1,'rgba(255,255,255,0)');
  _cx.fillStyle=_gr;_cx.fillRect(0,0,32,32);const _ptTex=new THREE.CanvasTexture(_cv);
  function mkFx(k){const cfg=FX[k];if(!cfg)return null;const g=new THREE.Group();const N=20,pos=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){ph[i]=Math.random();pos[i*3]=(Math.random()-0.5)*0.14;pos[i*3+1]=Math.random()*1.1;pos[i*3+2]=(Math.random()-0.5)*0.10;}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const mat=new THREE.PointsMaterial({map:_ptTex,color:cfg.c2,size:0.08,transparent:true,opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false});const pts=new THREE.Points(geo,mat);pts._ph=ph;pts._cfg=cfg;g.add(pts);const lgt=new THREE.PointLight(cfg.c,0.16,0.55);g.add(lgt);g._pts=pts;g._lgt=lgt;g._cfg=cfg;return g;}
  function get(k){if(tp[k]||ln[k]||!M[k])return;ln[k]=1;ld.load(M[k],g=>{const m=g.scene||(g.scenes&&g.scenes[0]);if(!m)return;m.traverse(c=>{if(c.isMesh&&c.material)(Array.isArray(c.material)?c.material:[c.material]).forEach(x=>{x.side=THREE.DoubleSide;});});tp[k]=m;},0,()=>{ln[k]=0;});}
  function keyNow(){const p=window._lobbyPreviewSkin;if(p&&M[p])return p;try{const e=window.getEquippedSkin?window.getEquippedSkin():(window.save&&window.save.equippedSkin);if(e&&M[e])return e;}catch(e){}return null;}
  let _sf=0;function tick(){requestAnimationFrame(tick);if((_sf++%2)!==0)return;(window._swordGroups||new Set()).forEach(sg=>{if(!sg.parent){window._swordGroups.delete(sg);return;}const k=M[sg._pintada]?sg._pintada:null;const cur=mt.get(sg);if(!k){if(sg._baseClone)sg._baseClone.visible=true;if(cur)cur.w.visible=false;return;}get(k);const t=tp[k];if(!t)return;if(sg._baseClone)sg._baseClone.visible=false;let b=cur;if(!b||b.k!==k){if(b&&b.w&&b.w.parent)b.w.parent.remove(b.w);const w=new THREE.Group();const _cl=t.clone(true);_cl.scale.setScalar(sg._normScale||1);const _ems=[];_cl.traverse(o=>{if(o.isMesh&&o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(x=>{if(x.emissive&&(x.emissive.r+x.emissive.g+x.emissive.b)>0.08)_ems.push(x);});});const _fx=mkFx(k);if(_fx)w.add(_fx);w.add(_cl);sg.add(w);b={w,k,ems:_ems,fx:_fx};mt.set(sg,b);}const _a=window.ajusteArma(k);b.w.position.set(_a.px,_a.py,_a.pz);b.w.rotation.set(_a.rx,_a.ry,_a.rz);b.w.scale.setScalar(_a.s);b.w.visible=true;const _tm=performance.now()*0.001;if(b.fx){const cfg=b.fx._cfg,pu=0.5+0.5*Math.sin(_tm*cfg.spd);if(b.ems)b.ems.forEach(x=>{x.emissiveIntensity=1.2+pu*1.2;});b.fx._lgt.intensity=0.10+pu*0.14;const pa=b.fx._pts.geometry.attributes.position.array,ph=b.fx._pts._ph;for(let i=0;i<ph.length;i++){const u=(_tm*cfg.sp*0.45+ph[i])%1;pa[i*3]=Math.sin(_tm*3+i*1.7)*0.08;pa[i*3+1]=u*1.1;pa[i*3+2]=Math.cos(_tm*2.4+i*1.3)*0.06;}b.fx._pts.geometry.attributes.position.needsUpdate=true;}});}
  requestAnimationFrame(tick);
})();

/* === PAINEL DE AJUSTE DAS ARMAS (abrir o jogo com ?ajuste=1) === */
(function painelArmas(){
  const KEY='ajuste_armas', base={px:0,py:0,pz:0,rx:0,ry:0,rz:0,s:1};
  let all={}; try{ all=JSON.parse(localStorage.getItem(KEY))||{}; }catch(e){}
  window.ajusteArma=k=>Object.assign({},base,all[k]);
  if(!/[?&]ajuste=1/.test(location.search)) return;
  const nomes=['fenix','cristal','abismo','solar','dragao'], velhas=['flamejante','glacial','tempestade','sombrio','celestial'];
  const lista=nomes.map(n=>'arco_'+n).concat(velhas.map(n=>'arco_'+n),nomes.map(n=>'espada_'+n),velhas.map(n=>'espada_'+(n==='sombrio'?'sombria':n)));
  const box=document.createElement('div');
  box.style.cssText='position:fixed;right:6px;top:60px;width:230px;max-height:70vh;overflow:auto;background:rgba(10,10,20,.9);color:#fff;font:12px sans-serif;padding:8px;border-radius:8px;z-index:99999';
  box.innerHTML='<button id="ajMin">🔧 Arma</button><div id="ajCorpo"><select id="ajSel" style="width:100%">'+lista.map(k=>'<option>'+k+'</option>').join('')+'</select><div id="ajSl"></div><button id="ajZero">Zerar</button> <button id="ajCopia">Copiar valores</button><textarea id="ajTxt" style="width:100%;height:40px"></textarea></div>';
  document.body.appendChild(box);
  const $=id=>box.querySelector('#'+id), sel=$('ajSel'), rot={px:'Lado',py:'Altura',pz:'Frente',rx:'Girar X',ry:'Girar Y',rz:'Girar Z',s:'Tamanho'};
  function salvar(){ try{ localStorage.setItem(KEY,JSON.stringify(all)); }catch(e){} $('ajTxt').value=JSON.stringify(all); }
  function desenhar(){
    const a=window.ajusteArma(sel.value); $('ajSl').innerHTML='';
    for(const c in rot){
      const [mi,ma,st]=c==='s'?[0.3,2,0.01]:c[0]==='r'?[-3.15,3.15,0.05]:[-0.6,0.6,0.005];
      const l=document.createElement('label'); l.style.display='block';
      l.innerHTML=rot[c]+' <b>'+a[c]+'</b><input type="range" style="width:100%" min="'+mi+'" max="'+ma+'" step="'+st+'" value="'+a[c]+'">';
      l.querySelector('input').oninput=e=>{ (all[sel.value]=all[sel.value]||{})[c]=+e.target.value; l.querySelector('b').textContent=e.target.value; salvar(); };
      $('ajSl').appendChild(l);
    }
  }
  sel.onchange=()=>{ window._lobbyPreviewSkin=sel.value; desenhar(); };
  $('ajMin').onclick=()=>{ const c=$('ajCorpo'); c.style.display=c.style.display==='none'?'':'none'; };
  $('ajZero').onclick=()=>{ delete all[sel.value]; salvar(); desenhar(); };
  $('ajCopia').onclick=()=>{ $('ajTxt').select(); try{ document.execCommand('copy'); }catch(e){} };
  desenhar();
})();
