import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const ASSET_BASE = './assets/arqueira/';
const BASE_MODEL_FILE = 'Erika Archer.fbx';
const MAGE_BASE = './assets/mago/';
const MAGE_MODEL_FILE = 'Demon T Wiezzorek.fbx';
const MAGE_FIREBALL_FILE = 'mago_bola_fogo_mao.glb';
const MAGE_ANIM_FILES = {
  idle: '../arqueira/Standing Idle 01.fbx',
  aimIdle: '../arqueira/Standing Idle 01.fbx',
  mountIdle: '../arqueira/Standing Idle 01.fbx',
  walk: '../arqueira/Running.fbx',
  run: '../arqueira/Running.fbx',
  draw: 'Standing 1H Magic Attack 01.fbx',
  shoot: 'Standing 1H Magic Attack 01.fbx',
  recoil: 'Standing 1H Magic Attack 01.fbx',
  hit: '../arqueira/Standing React Small From Front 02.fbx',
  death: '../arqueira/Standing Death Left 02.fbx',
};
const WARRIOR_BASE = './assets/guerreira/';
const WARRIOR_MODEL_FILE = 'Maria J J Ong.fbx';
const WARRIOR_SWORD_FILE = 'espada_grande_guerreira.glb';
const WARRIOR_ANIM_FILES = {
  idle: 'Great Sword Idle.fbx',
  aimIdle: 'Great Sword Idle.fbx',
  mountIdle: '../arqueira/Standing Idle 01.fbx',
  walk: 'Great Sword Run.fbx',
  run: 'Great Sword Run.fbx',
  draw: 'Great Sword Slash.fbx',
  shoot: 'Great Sword Slash.fbx',
  recoil: 'Great Sword Slash.fbx',
  hit: '../arqueira/Standing React Small From Front 02.fbx',
  death: '../arqueira/Standing Death Left 02.fbx',
};
const ANIM_FILES = {
  idle: 'Standing Idle 01.fbx',
  aimIdle: 'Standing Idle 01.fbx',
  mountIdle: 'Standing Idle 01.fbx',
  walk: 'Running.fbx',
  run: 'Running.fbx',
  draw: 'Standing Draw Arrow.fbx',
  shoot: 'Standing Draw Arrow.fbx',
  recoil: 'Standing Aim Recoil.fbx',
  hit: 'Standing React Small From Front 02.fbx',
  death: 'Standing Death Left 02.fbx',
};

const TARGET_HEIGHT = 1.85;
const TARGET_BOW_LENGTH = 1.32;
const TARGET_ARROW_LENGTH = 1.45;

// Cache global compartilhado entre Lobby, Batalha e Perfil para não baixar os FBX múltiplas vezes
const _shared = {
  loader: new FBXLoader(),
  basePromise: null,
  baseScene: null,
  baseScale: 1,
  skinModelPromises: {},
  skinModelScenes: {},
  bowPromise: null,
  bowScene: null,
  bowNormScale: 1,
  arrowPromise: null,
  arrowScene: null,
  arrowNormScale: 1,
  clips: {},
  clipPromises: {},
  warriorBasePromise: null,
  warriorBaseScene: null,
  warriorBaseScale: 1,
  warriorClips: {},
  warriorClipPromises: {},
  swordPromise: null,
  swordScene: null,
  swordNormScale: 1,
  mageBasePromise: null,
  mageBaseScene: null,
  mageBaseScale: 1,
  mageClips: {},
  mageClipPromises: {},
  mageFireballPromise: null,
  mageFireballScene: null,
  mageFireballNormScale: 1,
  gltfLoader: new GLTFLoader(),
  mountIdlePromise: null,
  mountIdleScene: null,
  mountIdleClip: null,
  mountRunPromise: null,
  mountRunScene: null,
  mountRunClip: null,
  mountSeatY: 0.79,
  mountSeatOffsetY: -0.15,
  mountThumbPromise: null,
  mountThumbUrl: null,
};

const _dracoLoader = new DRACOLoader();
_dracoLoader.setDecoderPath('https://unpkg.com/three@0.170.0/examples/jsm/libs/draco/gltf/');
_dracoLoader.setDecoderConfig({ type: 'js' });
_shared.gltfLoader.setDRACOLoader(_dracoLoader);
function _loadGLB(url) {
  return new Promise((res, rej) => { _shared.gltfLoader.load(url, res, undefined, rej); });
}
function _findClip(anims, name) {
  const n = name.toLowerCase();
  for (const a of (anims ? anims : [])) {
    if (String(a.name ? a.name : '').toLowerCase() === n) return a;
  }
  for (const a of (anims ? anims : [])) {
    if (String(a.name ? a.name : '').toLowerCase().includes(n)) return a;
  }
  return null;
}

const UPPER_BODY_RE = /spine|neck|head|shoulder|arm|hand|thumb|index|middle|ring|pinky/i;

function normalizeBoneTrackName(tName) {
  const dotIdx = tName.indexOf('.');
  if (dotIdx <= 0) return tName;
  const rawBone = tName.slice(0, dotIdx);
  const prop = tName.slice(dotIdx);
  const cleanBone = rawBone
    .replace(/^mixamorig\d*:/i, 'mixamorig')
    .replace(/^.*:/, '');
  return cleanBone + prop;
}

function retargetClipToModel(clip, targetRoot) {
  if (!clip || !targetRoot) return clip;
  const boneMap = new Map();
  const canon = (s) => String(s || '')
    .replace(/^mixamorig\d*:?/i, '')
    .replace(/^.*:/, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
  targetRoot.traverse((obj) => {
    if ((obj.isBone || obj.type === 'Bone') && obj.name) {
      boneMap.set(obj.name, obj.name);
      boneMap.set(obj.name.toLowerCase(), obj.name);
      const c = canon(obj.name);
      if (c && !boneMap.has(c)) boneMap.set(c, obj.name);
    }
  });
  if (boneMap.size === 0) return clip;
  const tracks = [];
  for (const track of clip.tracks) {
    const tName = track.name || '';
    const dotIdx = tName.indexOf('.');
    if (dotIdx <= 0) {
      tracks.push(track.clone());
      continue;
    }
    const rawBone = tName.slice(0, dotIdx);
    const prop = tName.slice(dotIdx);
    const c = canon(rawBone);
    const matchedName = boneMap.get(rawBone) || boneMap.get(rawBone.toLowerCase()) || (c && boneMap.get(c)) || rawBone;
    const cloned = track.clone();
    cloned.name = matchedName + prop;
    tracks.push(cloned);
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

function sanitizeClip(rawClip, name, upperBodyOnly = false) {
  if (!rawClip) return null;
  const tracks = [];
  for (const track of rawClip.tracks) {
    const tName = normalizeBoneTrackName(track.name || '');
    if (upperBodyOnly && !UPPER_BODY_RE.test(tName)) continue;
    // Remove root motion horizontal (X e Z) do Hips para o personagem não sair do centro
    if (/Hips\.position$/i.test(tName)) {
      const values = Float32Array.from(track.values);
      if (values.length >= 3) {
        const _zH = Math.abs(values[2]) > Math.abs(values[1]) * 3;
        for (let i = 0; i < values.length; i += 3) {
          values[i] = 0;
          if (_zH) values[i + 1] = 0; else values[i + 2] = 0;
        }
      }
      tracks.push(new THREE.VectorKeyframeTrack(tName, track.times, values));
    } else {
      const cloned = track.clone();
      cloned.name = tName;
      tracks.push(cloned);
    }
  }
  return new THREE.AnimationClip(name, rawClip.duration, tracks);
}

// Extrai apenas a pose final sentada do clipe (ex: Sits_down_on_a_chair.fbx) para não ficar levantando em loop
function extractSeatedPoseClip(rawClip, name) {
  if (!rawClip) return null;
  const tracks = [];
  for (const track of rawClip.tracks) {
    const tName = track.name || '';
    const vSize = track.getValueSize ? track.getValueSize() : 3;
    const values = track.values;
    if (!values || values.length < vSize) continue;
    const lastOffset = values.length - vSize;
    const poseVals = new Float32Array(vSize * 2);
    for (let i = 0; i < vSize; i++) {
      let val = values[lastOffset + i];
      if (/Hips\.position$/i.test(tName) && (i === 0 || i === 2)) {
        val = 0;
      }
      poseVals[i] = val;
      poseVals[vSize + i] = val;
    }
    const TrackCtor = track.constructor || THREE.KeyframeTrack;
    tracks.push(new TrackCtor(tName, [0, 1], poseVals));
  }
  return new THREE.AnimationClip(name, 1, tracks);
}

function fixMeshMaterials(root) {
  root.traverse((obj) => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.frustumCulled = false;
      obj.castShadow = false;
      obj.receiveShadow = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        if (m.emissiveMap) m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        // Evita silhueta preta quando FBX vem com color/diffuse preto ou metalness=1 sem envMap
        if (m.color) {
          const lum = m.color.r * 0.299 + m.color.g * 0.587 + m.color.b * 0.114;
          if (lum < 0.08) m.color.setHex(0xffffff);
        }
        if (typeof m.metalness === 'number' && m.metalness > 0.35 && !m.envMap) {
          m.metalness = 0.12;
        }
        if (typeof m.roughness === 'number' && m.roughness > 0.92) {
          m.roughness = 0.72;
        }
        if (m.emissive && (!m.emissiveIntensity || m.emissiveIntensity <= 0)) {
          m.emissive.setHex(0x161822);
          m.emissiveIntensity = 0.28;
        }
        m.needsUpdate = true;
      });
    }
  });
}

const MODEL_CACHE_NAME = 'epicos-3d-models-v2';
try{caches.delete('epicos-3d-models-v1')}catch(e){}
const _3dLoadTracker = { total: 0, done: 0, failed: 0, cached: 0 };
const _3dTrackedUrls = new Set();

function _notify3DProgress() {
  try {
    if (typeof window !== 'undefined' && typeof window._on3DAssetProgress === 'function') {
      window._on3DAssetProgress({ ..._3dLoadTracker });
    }
  } catch (e) {}
}

export function get3DDownloadStats() {
  return { ..._3dLoadTracker };
}

async function fetchWithTimeout(absUrl, timeoutMs = 15000) {
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(absUrl, ctrl ? { signal: ctrl.signal } : undefined);
    if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 'ERR') + ' ao baixar ' + absUrl);
    return res;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchCachedArrayBuffer(url) {
  const absUrl = new URL(url, (typeof location !== 'undefined' && location.href) ? location.href : 'https://localhost/').href;
  const isNewUrl = !_3dTrackedUrls.has(absUrl);
  if (isNewUrl) {
    _3dTrackedUrls.add(absUrl);
    _3dLoadTracker.total += 1;
    _notify3DProgress();
  }

  let cache = null;
  if (typeof caches !== 'undefined') {
    try {
      cache = await caches.open(MODEL_CACHE_NAME);
      const cached = await cache.match(absUrl);
      if (cached && cached.ok) {
        const buf = await cached.arrayBuffer();
        if (buf && buf.byteLength > 0) {
          if (isNewUrl) {
            _3dLoadTracker.done += 1;
            _3dLoadTracker.cached += 1;
            _notify3DProgress();
          }
          return buf;
        }
      }
    } catch (e) {}
  }

  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const netRes = await fetchWithTimeout(absUrl, 15000);
      const buf = await netRes.clone().arrayBuffer();
      if (buf && buf.byteLength > 0) {
        if (cache) {
          try { await cache.put(absUrl, netRes); } catch (e) {}
        }
        if (isNewUrl) {
          _3dLoadTracker.done += 1;
          _notify3DProgress();
        }
        return buf;
      }
      throw new Error('Arquivo vazio: ' + absUrl);
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 500 * attempt));
      }
    }
  }
  if (isNewUrl) {
    _3dLoadTracker.failed += 1;
    _3dTrackedUrls.delete(absUrl);
    _notify3DProgress();
  }
  throw lastErr || new Error('Falha ao baixar ' + url);
}

function loadFBXRaw(filename, baseDir = ASSET_BASE) {
  const absUrl = new URL(encodeURI(baseDir + filename), (typeof location !== 'undefined' && location.href) ? location.href : 'https://localhost/').href;
  return fetchCachedArrayBuffer(absUrl).then((buf) => {
    const resourcePath = absUrl.slice(0, absUrl.lastIndexOf('/') + 1);
    return _shared.loader.parse(buf, resourcePath);
  });
}

function normalizeHorseGLB(gltf) {
  const raw = gltf.scene || (gltf.scenes && gltf.scenes[0]);
  if (!raw) return null;
  fixMeshMaterials(raw);
  raw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Garante que o eixo longo do cavalo fique ao longo de Z (cabeça para frente +Z)
  const wrapper = new THREE.Group();
  const inner = new THREE.Group();
  raw.position.set(-center.x, -box.min.y, -center.z);
  inner.add(raw);
  if (size.x > size.z * 1.15) {
    inner.rotation.y = Math.PI * 0.5;
  }

  inner.updateMatrixWorld(true);
  const normBox = new THREE.Box3().setFromObject(inner);
  const normSize = new THREE.Vector3();
  normBox.getSize(normSize);
  const targetLen = 2.05;
  const maxHoriz = Math.max(normSize.x, normSize.z, 0.01);
  const scale = targetLen / maxHoriz;
  wrapper.scale.setScalar(scale);
  wrapper.add(inner);
  wrapper.updateMatrixWorld(true);

  const finalBox = new THREE.Box3().setFromObject(wrapper);
  const finalCenter = new THREE.Vector3();
  finalBox.getCenter(finalCenter);
  wrapper.position.set(-finalCenter.x, -finalBox.min.y, -finalCenter.z);
  const horseHeight = Math.max(0.8, finalBox.max.y - finalBox.min.y);
  _shared.mountSeatY = Math.max(0.74, Math.min(1.02, horseHeight * 0.60));
  _shared.mountSeatOffsetY = _shared.mountSeatY - 0.92;
  return { scene: wrapper, clip: (gltf.animations && gltf.animations[0]) || null };
}

function ensureMountModels() {
  if (!_shared.mountIdlePromise) {
    _shared.mountIdlePromise = new Promise((resolve) => {
      _shared.gltfLoader.load(
        encodeURI('./assets/Montarias/cavalo_idle.glb'),
        (gltf) => {
          const norm = normalizeHorseGLB(gltf);
          if (norm) {
            _shared.mountIdleScene = norm.scene;
            _shared.mountIdleClip = norm.clip;
          }
          resolve(norm);
        },
        undefined,
        (err) => { console.warn('[Archer3D] Erro ao carregar cavalo_idle.glb:', err); resolve(null); }
      );
    });
  }
  if (!_shared.mountRunPromise) {
    _shared.mountRunPromise = new Promise((resolve) => {
      _shared.gltfLoader.load(
        encodeURI('./assets/Montarias/cavalo_run.glb'),
        (gltf) => {
          const norm = normalizeHorseGLB(gltf);
          if (norm) {
            _shared.mountRunScene = norm.scene;
            _shared.mountRunClip = norm.clip;
          }
          resolve(norm);
        },
        undefined,
        (err) => { console.warn('[Archer3D] Erro ao carregar cavalo_run.glb:', err); resolve(null); }
      );
    });
  }
  return Promise.all([_shared.mountIdlePromise, _shared.mountRunPromise]);
}

export function createMountThumbnailDataURL() {
  if (_shared.mountThumbUrl) return Promise.resolve(_shared.mountThumbUrl);
  if (_shared.mountThumbPromise) return _shared.mountThumbPromise;
  _shared.mountThumbPromise = ensureMountModels().then(([idleData]) => {
    if (!idleData || !idleData.scene) return null;
    try {
      const size = 160;
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false }); renderer.debug.checkShaderErrors = false;
      renderer.setSize(size, size, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.6));
      const dir = new THREE.DirectionalLight(0xfff5dc, 2.0);
      dir.position.set(3, 5, 4);
      scene.add(dir);
      const clone = SkeletonUtils.clone(idleData.scene);
      clone.rotation.y = Math.PI * 0.34;
      scene.add(clone);
      if (idleData.clip) {
        const tm = new THREE.AnimationMixer(clone);
        tm.clipAction(idleData.clip).play();
        tm.update(0.05);
      }
      const box = new THREE.Box3().setFromObject(clone);
      const center = new THREE.Vector3();
      const bSize = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(bSize);
      const maxDim = Math.max(bSize.x, bSize.y, bSize.z, 1);
      const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
      cam.position.set(0, center.y + maxDim * 0.15, maxDim * 2.15);
      cam.lookAt(center.x, center.y, center.z);
      renderer.render(scene, cam);
      const url = renderer.domElement.toDataURL('image/png');
      renderer.dispose();
      _shared.mountThumbUrl = url;
      return url;
    } catch (e) {
      console.warn('[Archer3D] Erro ao gerar foto da montaria:', e);
      return null;
    }
  });
  return _shared.mountThumbPromise;
}

function loadGLBRaw(file, baseDir = ASSET_BASE) {
  const absUrl = new URL(baseDir + encodeURIComponent(file), (typeof location !== 'undefined' && location.href) ? location.href : 'https://localhost/').href;
  return fetchCachedArrayBuffer(absUrl).then((buf) => new Promise((resolve, reject) => {
    const resourcePath = absUrl.slice(0, absUrl.lastIndexOf('/') + 1);
    _shared.gltfLoader.parse(buf, resourcePath, (gltf) => resolve(gltf.scene), reject);
  }));
}



function ensureBowModel() {
  if (_shared.bowPromise) return _shared.bowPromise;
  _shared.bowPromise = loadGLBRaw('arco_elfico.glb','./assets/weapons/')
    .then((glb) => {
      glb.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(glb);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.01);
      _shared.bowNormScale = TARGET_BOW_LENGTH / maxDim;

      const wrapper = new THREE.Group();
      const centerGroup = new THREE.Group();
      // Empunhadura do arco_realista.glb já está centrada em (0,0,0), eixo longo em +Y e corda em -X
      glb.position.set(0, -center.y, -center.z);
      centerGroup.add(glb);
      wrapper.add(centerGroup);
      _shared.bowScene = wrapper;
      return wrapper;
    })
    .catch((err) => {
      console.warn('[Archer3D] Erro ao carregar arco_realista.glb:', err); try{window.toast('Erro no arco: '+err.message,'#ff5252')}catch(e){}
      _shared.bowPromise = null;
      return null;
    });
  return _shared.bowPromise;
}

function ensureArrowModel() {
  if (_shared.arrowPromise) return _shared.arrowPromise;
  _shared.arrowPromise = loadGLBRaw('flecha_realista.glb')
    .then((glb) => {
      glb.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(glb);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z, 0.01);
      _shared.arrowNormScale = TARGET_ARROW_LENGTH / maxDim;

      const wrapper = new THREE.Group();
      const centerGroup = new THREE.Group();
      glb.position.sub(center);
      centerGroup.add(glb);
      // flecha_realista.glb já tem eixo longo em +Y e ponta apontando para +Y
      wrapper.add(centerGroup);
      wrapper.scale.setScalar(_shared.arrowNormScale);
      _shared.arrowScene = wrapper;
      return wrapper;
    })
    .catch((err) => {
      console.warn('[Archer3D] Erro ao carregar flecha_realista.glb:', err);
      _shared.arrowPromise = null;
      return null;
    });
  return _shared.arrowPromise;
}

export function createArrow3DModel(isMulti = false) {
  if (!_shared.arrowScene) {
    ensureArrowModel();
    return null;
  }
  const grp = new THREE.Group();
  const model = _shared.arrowScene.clone(true);
  grp.add(model);

  return grp;
}

function ensureSwordModel() {
  if (_shared.swordPromise) return _shared.swordPromise;
  _shared.swordPromise = loadGLBRaw(WARRIOR_SWORD_FILE, WARRIOR_BASE)
    .then((glb) => {
      glb.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(glb);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.01);
      _shared.swordNormScale = 1.58 / maxDim;
      const wrapper = new THREE.Group();
      wrapper.add(glb);
      _shared.swordScene = wrapper;
      return wrapper;
    })
    .catch((err) => {
      console.warn('[Warrior3D] Erro ao carregar espada_grande_guerreira.glb:', err);
      _shared.swordPromise = null;
      return null;
    });
  return _shared.swordPromise;
}

const _cinzas = new WeakMap();
function emCinza(tex) {
  if (_cinzas.has(tex)) return _cinzas.get(tex);
  let nova = tex;
  try {
    const cv = document.createElement('canvas');
    cv.width = tex.image.width; cv.height = tex.image.height;
    const cx = cv.getContext('2d');
    cx.drawImage(tex.image, 0, 0);
    const d = cx.getImageData(0, 0, cv.width, cv.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = Math.min(255, (p[i] * 0.3 + p[i + 1] * 0.6 + p[i + 2] * 0.1) * 1.6);
    cx.putImageData(d, 0, 0);
    nova = tex.clone();
    nova.source = new THREE.CanvasTexture(cv).source;
    nova.needsUpdate = true;
  } catch (e) { console.warn('espada sem textura cinza', e); }
  _cinzas.set(tex, nova);
  return nova;
}

export function createGreatSword3DModel() {
  if (!_shared.swordScene) {
    ensureSwordModel();
    return null;
  }
  const grp = new THREE.Group();
  const model = _shared.swordScene.clone(true);
  model.scale.setScalar(_shared.swordNormScale);
  grp.add(model);
  return grp;
}

function normalizeCharacterFBX(fbx, saveBaseScale = false) {
  fbx.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(fbx);
  const size = new THREE.Vector3();
  box.getSize(size);
  const h = size.y > 0.01 ? size.y : 100;
  const scale = TARGET_HEIGHT / h;
  if (saveBaseScale) _shared.baseScale = scale;

  fbx.scale.setScalar(scale);
  fbx.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(fbx);
  fbx.position.y -= scaledBox.min.y;
  fbx.position.x -= (scaledBox.min.x + scaledBox.max.x) * 0.5;
  fbx.position.z -= (scaledBox.min.z + scaledBox.max.z) * 0.5;
  fixMeshMaterials(fbx);
  return fbx;
}

function ensureSkinModel(filename) {
  if (!filename || filename === BASE_MODEL_FILE) return ensureBaseModel();
  if (_shared.skinModelScenes[filename]) return Promise.resolve(_shared.skinModelScenes[filename]);
  if (_shared.skinModelPromises[filename]) return _shared.skinModelPromises[filename];
  const url = (/^(\.\.?\/|https?:)/i.test(filename)) ? encodeURI(filename) : encodeURI(ASSET_BASE + filename);
  _shared.skinModelPromises[filename] = new Promise((resolve, reject) => {
    _shared.loader.load(url, resolve, undefined, reject);
  })
    .then((fbx) => {
      normalizeCharacterFBX(fbx, false);
      _shared.skinModelScenes[filename] = fbx;
      return fbx;
    })
    .catch((err) => {
      console.warn(`[Archer3D] Erro ao carregar skin FBX "${filename}":`, err);
      _shared.skinModelPromises[filename] = null;
      return null;
    });
  return _shared.skinModelPromises[filename];
}

function ensureBaseModel() {
  if (_shared.basePromise) return _shared.basePromise;
  ensureBowModel();
  _shared.basePromise = _loadGLB(encodeURI(ASSET_BASE + 'erika_archer.glb'))
    .then((gltf) => {
      const fbx = gltf.scene;
      normalizeCharacterFBX(fbx, true);
      _shared.baseScene = fbx;
      _shared.skinModelScenes[BASE_MODEL_FILE] = fbx;
      const a = gltf.animations;
      const cIdle = _findClip(a, 'idle');
      if (cIdle) {
        _shared.clips.idle = sanitizeClip(cIdle, 'idle');
        _shared.clips.aimIdle = _shared.clips.idle;
        _shared.clips.mountIdle = extractSeatedPoseClip(cIdle, 'mountIdle');
      }
      const cRun = _findClip(a, 'run');
      if (cRun) {
        _shared.clips.run = sanitizeClip(cRun, 'run');
        _shared.clips.walk = _shared.clips.run;
      }
      const cDraw = _findClip(a, 'draw');
      if (cDraw) {
        _shared.clips.draw = sanitizeClip(cDraw, 'draw');
        _shared.clips.shoot = _shared.clips.draw;
        _shared.clips.shootUpper = sanitizeClip(cDraw, 'shootUpper', true);
      }
      const cRec = _findClip(a, 'recoil');
      if (cRec) _shared.clips.recoil = sanitizeClip(cRec, 'recoil');
      const cHit = _findClip(a, 'hit');
      if (cHit) _shared.clips.hit = sanitizeClip(cHit, 'hit');
      const cDeath = _findClip(a, 'death');
      if (cDeath) _shared.clips.death = sanitizeClip(cDeath, 'death');
      ensureArrowModel();
      return fbx;
    })
    .catch((err) => {
      console.warn('[Archer3D] Erro ao carregar erika_archer.glb:', err);
      _shared.basePromise = null;
      return null;
    });
  return _shared.basePromise;
}

export function preloadArcherBase() {
  try { return ensureBaseModel(); } catch (e) { return Promise.resolve(null); }
}

function ensureMageFireballModel() { return Promise.resolve(null);
  if (_shared.mageFireballPromise) return _shared.mageFireballPromise;
  _shared.mageFireballPromise = loadGLBRaw(MAGE_FIREBALL_FILE, MAGE_BASE)
    .then((glb) => {
      glb.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (o.name === 'FlameShellA' || o.name === 'FlameShellB' || o.name === 'FlameTendrils' || o.name === 'EmberSparks') {
              m.transparent = true;
              m.blending = THREE.AdditiveBlending;
              m.depthWrite = false;
              m.side = THREE.DoubleSide;
              m.emissiveIntensity = 1.65;
            } else if (o.name === 'MagmaShell') {
              m.transparent = true;
              m.depthWrite = false;
              m.emissiveIntensity = 1.45;
            } else if (o.name === 'PlasmaCore') {
              m.emissiveIntensity = 1.8;
            }
          });
        }
      });
      glb.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(glb);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.01);
      _shared.mageFireballNormScale = 0.34 / maxDim;
      const wrapper = new THREE.Group();
      wrapper.add(glb);
      _shared.mageFireballScene = wrapper;
      return wrapper;
    })
    .catch((err) => {
      console.warn('[Mage3D] Erro ao carregar mago_bola_fogo_mao.glb:', err);
      _shared.mageFireballPromise = null;
      return null;
    });
  return _shared.mageFireballPromise;
}

function fbxHasMesh(obj) {
  let found = false;
  if (!obj) return false;
  obj.traverse((o) => {
    if (o.isMesh || o.isSkinnedMesh) found = true;
  });
  return found;
}

function ensureMageBaseModel() { return Promise.resolve(null);
  if (_shared.mageBasePromise) return _shared.mageBasePromise;
  const idleP = ensureMageClip('idle');
  ensureMageFireballModel();
  _shared.mageBasePromise = loadFBXRaw(MAGE_MODEL_FILE, MAGE_BASE)
    .then(async (fbx) => {
      let modelFbx = (fbx && fbxHasMesh(fbx)) ? fbx : null;
      if (!modelFbx) {
        const atkFbx = await loadFBXRaw('Standing 1H Magic Attack 01.fbx', MAGE_BASE).catch(() => null);
        if (atkFbx && fbxHasMesh(atkFbx)) modelFbx = atkFbx;
      }
      if (!modelFbx) {
        console.warn('[Mage3D] FBX em assets/mago/ veio sem malha (Without Skin). Baixe o personagem do Mago com "With Skin" no Mixamo.');
        return null;
      }
      if (fbx && fbx.animations && fbx.animations.length > 0 && !_shared.mageClips.idle) {
        _shared.mageClips.idle = sanitizeClip(fbx.animations[0], 'idle');
        _shared.mageClips.aimIdle = _shared.mageClips.idle;
      }
      normalizeCharacterFBX(modelFbx, false);
      _shared.mageBaseScale = modelFbx.scale.x || 1;
      _shared.mageBaseScene = modelFbx;
      _shared.skinModelScenes[MAGE_MODEL_FILE] = modelFbx;
      return idleP.then(() => {
        ensureMageFireballModel();
        setTimeout(() => {
          ['run', 'walk', 'shoot'].forEach((k) => ensureMageClip(k));
          setTimeout(() => {
            ['hit', 'death', 'mountIdle'].forEach((k) => ensureMageClip(k));
          }, 250);
        }, 80);
        return modelFbx;
      }).catch(() => modelFbx);
    })
    .catch((err) => {
      console.warn('[Mage3D] Erro ao carregar Standing Idle 04.fbx:', err);
      _shared.mageBasePromise = null;
      return null;
    });
  return _shared.mageBasePromise;
}

export function preloadMageBase() {
  try { return ensureMageBaseModel(); } catch (e) { return Promise.resolve(null); }
}

function ensureMageClip(key) {
  if (_shared.mageClips[key]) return Promise.resolve(_shared.mageClips[key]);
  if (_shared.mageClipPromises[key]) return _shared.mageClipPromises[key];
  const filename = MAGE_ANIM_FILES[key];
  if (!filename) return Promise.resolve(null);
  const alias = Object.keys(MAGE_ANIM_FILES).find((k) => k !== key && MAGE_ANIM_FILES[k] === filename && (_shared.mageClips[k] || _shared.mageClipPromises[k]));
  if (alias) {
    if (_shared.mageClips[alias]) {
      _shared.mageClips[key] = _shared.mageClips[alias];
      return Promise.resolve(_shared.mageClips[key]);
    }
    return ensureMageClip(alias);
  }
  _shared.mageClipPromises[key] = loadFBXRaw(filename, MAGE_BASE)
    .then((fbx) => {
      if (fbx && fbx.animations && fbx.animations.length > 0) {
        if (key === 'mountIdle') {
          _shared.mageClips[key] = extractSeatedPoseClip(fbx.animations[0], key);
        } else {
          _shared.mageClips[key] = sanitizeClip(fbx.animations[0], key);
          if (key === 'idle') _shared.mageClips.aimIdle = _shared.mageClips[key];
          if (key === 'run') _shared.mageClips.walk = _shared.mageClips[key];
          if (key === 'shoot') {
            _shared.mageClips.shootUpper = sanitizeClip(fbx.animations[0], 'shootUpper', true);
            _shared.mageClips.draw = _shared.mageClips[key];
            _shared.mageClips.recoil = _shared.mageClips[key];
          }
        }
      }
      return _shared.mageClips[key] || null;
    })
    .catch((err) => {
      console.warn(`[Mage3D] Erro ao carregar animacao "${filename}":`, err);
      _shared.mageClipPromises[key] = null;
      if (key === 'run' || key === 'walk') {
        return loadFBXRaw('../arqueira/Running.fbx', MAGE_BASE).then((fbx2) => {
          if (fbx2 && fbx2.animations && fbx2.animations.length > 0) {
            const c2 = sanitizeClip(fbx2.animations[0], key);
            _shared.mageClips.run = c2;
            _shared.mageClips.walk = c2;
            return c2;
          }
          return null;
        }).catch(() => null);
      }
      return null;
    });
  return _shared.mageClipPromises[key];
}

function ensureWarriorBaseModel() {
  if (_shared.warriorBasePromise) return _shared.warriorBasePromise;
  ensureSwordModel();
  _shared.warriorBasePromise = _loadGLB(encodeURI(WARRIOR_BASE + 'maria_guerreira.glb'))
    .then((gltf) => {
      const fbx = gltf.scene;
      normalizeCharacterFBX(fbx, false);
      _shared.warriorBaseScale = fbx.scale.x ? fbx.scale.x : 1;
      _shared.warriorBaseScene = fbx;
      _shared.skinModelScenes[WARRIOR_MODEL_FILE] = fbx;
      const a = gltf.animations;
      const cIdle = _findClip(a, 'idle');
      if (cIdle) {
        _shared.warriorClips.idle = sanitizeClip(cIdle, 'idle');
        _shared.warriorClips.aimIdle = _shared.warriorClips.idle;
        _shared.warriorClips.mountIdle = extractSeatedPoseClip(cIdle, 'mountIdle');
      }
      const cRun = _findClip(a, 'run');
      if (cRun) {
        _shared.warriorClips.run = sanitizeClip(cRun, 'run');
        _shared.warriorClips.walk = _shared.warriorClips.run;
      }
      const cSlash = _findClip(a, 'slash');
      if (cSlash) {
        _shared.warriorClips.draw = sanitizeClip(cSlash, 'draw');
        _shared.warriorClips.shoot = _shared.warriorClips.draw;
        _shared.warriorClips.recoil = _shared.warriorClips.draw;
        _shared.warriorClips.shootUpper = sanitizeClip(cSlash, 'shootUpper', true);
      }
      const cHit = _findClip(a, 'hit');
      if (cHit) _shared.warriorClips.hit = sanitizeClip(cHit, 'hit');
      const cDeath = _findClip(a, 'death');
      if (cDeath) _shared.warriorClips.death = sanitizeClip(cDeath, 'death');
      return fbx;
    })
    .catch((err) => {
      console.warn('[Warrior3D] Erro ao carregar maria_guerreira.glb:', err);
      _shared.warriorBasePromise = null;
      return null;
    });
  return _shared.warriorBasePromise;
}

export function preloadWarriorBase() {
  try { return ensureWarriorBaseModel(); } catch (e) { return Promise.resolve(null); }
}

export function areCore3DModelsReady() {
  return !!(
    _shared.baseScene &&
    _shared.clips.idle &&
    _shared.warriorBaseScene &&
    _shared.warriorClips.idle &&
    _shared.mageBaseScene &&
    _shared.mageClips.idle
  );
}

export function isClassAssetsReady(cls) {
  if (cls === 'mage') {
    return !!(_shared.mageBaseScene && _shared.mageClips.idle && _shared.mageClips.run && _shared.mageClips.shoot && _shared.mageClips.hit && _shared.mageClips.death);
  }
  if (cls === 'warrior') {
    return !!(_shared.warriorBaseScene && _shared.warriorClips.idle && _shared.warriorClips.run && _shared.warriorClips.shoot && _shared.warriorClips.hit && _shared.warriorClips.death && _shared.swordScene);
  }
  if (cls === 'archer') {
    return !!(_shared.baseScene && _shared.clips.idle && _shared.clips.run && _shared.clips.shoot && _shared.clips.hit && _shared.clips.death && _shared.arrowScene);
  }
  return isClassAssetsReady('archer') && isClassAssetsReady('warrior') && !!(_shared.mountIdleScene && _shared.mountRunScene);
}

export function preloadClassAssets(cls) {
  try {
    if (cls === 'mage') {
      return Promise.allSettled([
        ensureMageBaseModel(),
        ensureMageClip('idle'),
        ensureMageClip('run'),
        ensureMageClip('shoot'),
        ensureMageClip('hit'),
        ensureMageClip('death'),
        ensureMageClip('mountIdle'),
      ]);
    }
    if (cls === 'warrior') {
      return Promise.allSettled([
        ensureWarriorBaseModel(),
        ensureWarriorClip('idle'),
        ensureWarriorClip('run'),
        ensureWarriorClip('shoot'),
        ensureWarriorClip('hit'),
        ensureWarriorClip('death'),
        ensureWarriorClip('mountIdle'),
        ensureSwordModel(),
      ]);
    }
    if (cls === 'archer') {
      return Promise.allSettled([
        ensureBaseModel(),
        ensureClip('idle'),
        ensureClip('run'),
        ensureClip('shoot'),
        ensureClip('hit'),
        ensureClip('death'),
        ensureClip('mountIdle'),
        ensureBowModel(),
        ensureArrowModel(),
      ]);
    }
    return Promise.allSettled([
      ensureBaseModel(),
      ensureClip('idle'),
      ensureBowModel(),
      ensureWarriorBaseModel(),
      ensureWarriorClip('idle'),
      ensureSwordModel(),
      ensureMageBaseModel(),
      ensureMageClip('idle'),
    ]).then((res) => {
      setTimeout(() => {
        preloadClassAssets('archer');
        preloadClassAssets('warrior');
        preloadClassAssets('mage');
      }, 150);
      return res;
    });
  } catch (e) {
    return Promise.resolve([]);
  }
}

function ensureWarriorClip(key) {
  if (_shared.warriorClips[key]) return Promise.resolve(_shared.warriorClips[key]);
  return ensureWarriorBaseModel().then(() => _shared.warriorClips[key] ? _shared.warriorClips[key] : null);
  if (_shared.warriorClipPromises[key]) return _shared.warriorClipPromises[key];
  const filename = WARRIOR_ANIM_FILES[key];
  if (!filename) return Promise.resolve(null);
  if (key === 'aimIdle' || key === 'walk') {
    const alias = key === 'aimIdle' ? 'idle' : 'run';
    return ensureWarriorClip(alias);
  }
  _shared.warriorClipPromises[key] = loadFBXRaw(filename, WARRIOR_BASE)
    .then((fbx) => {
      if (fbx && fbx.animations && fbx.animations.length > 0) {
        if (key === 'mountIdle') {
          _shared.warriorClips[key] = extractSeatedPoseClip(fbx.animations[0], key);
        } else {
          _shared.warriorClips[key] = sanitizeClip(fbx.animations[0], key);
          if (key === 'idle') _shared.warriorClips.aimIdle = _shared.warriorClips[key];
          if (key === 'run') _shared.warriorClips.walk = _shared.warriorClips[key];
          if (key === 'shoot') {
            _shared.warriorClips.shootUpper = sanitizeClip(fbx.animations[0], 'shootUpper', true);
            _shared.warriorClips.draw = _shared.warriorClips[key];
            _shared.warriorClips.recoil = _shared.warriorClips[key];
          }
        }
      }
      return _shared.warriorClips[key] || null;
    })
    .catch((err) => {
      console.warn(`[Warrior3D] Erro ao carregar animação "${key}":`, err);
      return null;
    });
  return _shared.warriorClipPromises[key];
}

function ensureClip(key) {
  if (_shared.clips[key]) return Promise.resolve(_shared.clips[key]);
  return ensureBaseModel().then(() => _shared.clips[key] ? _shared.clips[key] : null);
  if (_shared.clipPromises[key]) return _shared.clipPromises[key];
  const filename = ANIM_FILES[key];
  if (!filename) return Promise.resolve(null);

  if (key === 'aimIdle') {
    return ensureClip('idle');
  }

  _shared.clipPromises[key] = loadFBXRaw(filename)
    .then((fbx) => {
      if (fbx && fbx.animations && fbx.animations.length > 0) {
        if (key === 'mountIdle') {
          _shared.clips[key] = extractSeatedPoseClip(fbx.animations[0], key);
        } else {
          _shared.clips[key] = sanitizeClip(fbx.animations[0], key);
          if (key === 'idle') {
            _shared.clips.aimIdle = _shared.clips[key];
          }
          if (key === 'shoot') {
            _shared.clips.shootUpper = sanitizeClip(fbx.animations[0], 'shootUpper', true);
          }
        }
      }
      return _shared.clips[key] || null;
    })
    .catch((err) => {
      console.warn(`[Archer3D] Erro ao carregar animação "${key}":`, err);
      return null;
    });
  return _shared.clipPromises[key];
}

function findBone(root, candidates) {
  let found = null;
  root.traverse((obj) => {
    if (found) return;
    if (obj.isBone || obj.type === 'Bone') {
      const n = (obj.name || '').toLowerCase();
      for (const c of candidates) {
        if (n === c || n.endsWith(':' + c) || n.endsWith(c)) {
          found = obj;
          break;
        }
      }
    }
  });
  return found;
}

export function createArcher(options = {}) {
  let charClass = (options && options.characterClass === 'warrior') ? 'warrior' : (options && options.characterClass === 'mage' ? 'mage' : 'archer');
  const mesh = new THREE.Group();
  const rigWrapper = new THREE.Group();
  mesh.add(rigWrapper);

  // Placeholder discreto enquanto o FBX carrega pela primeira vez
  const loaderGroup = new THREE.Group();
  const loaderRingGeo = new THREE.RingGeometry(0.32, 0.42, 24);
  const loaderRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const loaderRing = new THREE.Mesh(loaderRingGeo, loaderRingMat);
  loaderRing.rotation.x = -Math.PI * 0.5;
  loaderRing.position.y = 0.04;
  loaderGroup.add(loaderRing);
  mesh.add(loaderGroup);

  // Aura de chão
  const groundAuraGeo = new THREE.RingGeometry(0.42, 0.58, 32);
  const groundAuraMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const groundAuraRing = new THREE.Mesh(groundAuraGeo, groundAuraMat);
  groundAuraRing.rotation.x = -Math.PI * 0.5;
  groundAuraRing.position.y = 0.03;
  groundAuraRing.visible = false;
  mesh.add(groundAuraRing);

  // Anel de impacto do Dash 3D programático
  const dashRingGeo = new THREE.RingGeometry(0.30, 0.58, 28);
  const dashRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dashRing = new THREE.Mesh(dashRingGeo, dashRingMat);
  dashRing.rotation.x = -Math.PI * 0.5;
  dashRing.position.y = 0.06;
  dashRing.visible = false;
  mesh.add(dashRing);

  // Grupo de Asas 3D
  const wingsGroup = new THREE.Group();
  wingsGroup.visible = false;
  const wingGeo = new THREE.PlaneGeometry(0.68, 0.95);
  const wingMatCore = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wingMatOuter = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const leftWing = new THREE.Group();
  const rightWing = new THREE.Group();
  const lw1 = new THREE.Mesh(wingGeo, wingMatCore);
  lw1.position.set(-0.36, 0.12, -0.05);
  lw1.rotation.z = 0.42;
  const lw2 = new THREE.Mesh(wingGeo, wingMatOuter);
  lw2.scale.set(1.18, 1.18, 1);
  lw2.position.set(-0.42, 0.16, -0.07);
  lw2.rotation.z = 0.48;
  leftWing.add(lw1, lw2);

  const rw1 = new THREE.Mesh(wingGeo, wingMatCore);
  rw1.position.set(0.36, 0.12, -0.05);
  rw1.rotation.z = -0.42;
  const rw2 = new THREE.Mesh(wingGeo, wingMatOuter);
  rw2.scale.set(1.18, 1.18, 1);
  rw2.position.set(0.42, 0.16, -0.07);
  rw2.rotation.z = -0.48;
  rightWing.add(rw1, rw2);

  const asasPlanas = new THREE.Group();
  asasPlanas.add(leftWing, rightWing);
  wingsGroup.add(asasPlanas);
  wingsGroup.position.set(0, 1.25, -0.18);
  rigWrapper.add(wingsGroup);
  ajusteAsaG(wingsGroup, () => charClass, () => _hellGlbGroup, () => _butterflyGlbGroup, () => _ensureButterflyGlb());

  // Auréola / Coroa / Halo Traseiro
  const haloGroup = new THREE.Group();
  haloGroup.visible = false;
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });
  const haloMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 28), haloMat);
  haloMesh.rotation.x = Math.PI * 0.5;
  haloGroup.add(haloMesh);
  haloGroup.position.set(0, 1.98, 0);
  rigWrapper.add(haloGroup);

  const backHaloGroup = new THREE.Group();
  backHaloGroup.visible = false;
  const backHaloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  const backHaloMesh = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.56, 28), backHaloMat);
  backHaloGroup.add(backHaloMesh);
  backHaloGroup.position.set(0, 1.22, -0.22);
  rigWrapper.add(backHaloGroup);

  const crownGroup = new THREE.Group();
  crownGroup.visible = false;
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.25 });
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.07, 12, 1, true), crownMat);
  crownGroup.add(crownBase);
  crownGroup.position.set(0, 1.88, 0);
  rigWrapper.add(crownGroup);

  // Partículas de rastro (Asa / Dash)
  const backParticles = [];
  const particleGeo = new THREE.OctahedronGeometry(0.055, 0);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 14; i++) {
    const pm = new THREE.Mesh(particleGeo, particleMat);
    pm.visible = false;
    mesh.add(pm);
    backParticles.push({
      mesh: pm,
      life: 1 + i * 0.1,
      maxLife: 0.45 + (i % 4) * 0.08,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 0.4 + Math.random() * 0.5,
      vz: -0.9 - Math.random() * 0.6,
    });
  }

  // Estado do modelo FBX & AnimationMixer
  let modelRoot = null;
  let mixer = null;
  let actions = {};
  let activeAction = null;
  let activeState = 'idle';
  let upperAttackAction = null;
  let isCurrentlyMoving = false;
  let isCurrentlyMounted = false;
  let handBone = null;
  let leftHandBone = null;
  let leftHandMiddle1Bone = null;
  let rightHandBone = null;
  let rightHandMiddle1Bone = null;
  let hipsBone = null;
  let spineLowerBone = null;
  let spineMidBone = null;
  let spineUpperBone = null;
  let spineBone = null;
  let headBone = null;
  let currentAimTwist = 0;
  let targetAimTwist = 0;
  let leftUpLegBone = null;
  let rightUpLegBone = null;
  let leftLegBone = null;
  let rightLegBone = null;

  let bowGroup = null;
  let nockedArrow = null;
  let swordGroup = null;
  let mageFireballGroup = null;

  // Grupo da montaria 3D (cavalo_idle.glb / cavalo_run.glb)
  const mountGroup = new THREE.Group();
  mountGroup.visible = false;
  mesh.add(mountGroup);
  let mountIdleModel = null;
  let mountRunModel = null;
  let mountIdleMixer = null;
  let mountRunMixer = null;
  let mountIdleSaddleBone = null;
  let mountRunSaddleBone = null;
  let mountBaseSaddleY = null;
  let mountInitStarted = false;

  // Materiais originais para aplicar tint sutil de skin sem quebrar texturas
  const clonedMaterials = [];
  let currentSkin = { key: 'default' };
  let currentWing = null;
  let currentGender = 'female';
  let trailEnabled = false;

  // Timers de ação e combate
  let idleTime = 0;
  let combatTimer = 0;
  let attackTimer = 0;
  let attackDuration = 0.34;
  let attackReleaseTime = 0.11;
  let attackReleased = false;
  let pendingReleaseCb = null;
  let attackSkillType = 'basic';
  let dashAnimTimer = 0;
  let hitAnimTimer = 0;
  let isDead = false;
  let disposed = false;

  function bindAction(key, clip) {
    if (!mixer || !clip || actions[key]) return actions[key];
    const matchedClip = modelRoot ? retargetClipToModel(clip, modelRoot) : clip;
    const act = mixer.clipAction(matchedClip);
    if (key === 'shoot' || key === 'shootUpper' || key === 'draw' || key === 'recoil' || key === 'hit' || key === 'death') {
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = (key === 'death');
    } else if (key === 'idle' || key === 'aimIdle') {
      act.setLoop(THREE.LoopPingPong, Infinity);
    } else if (key === 'mountIdle') {
      act.setLoop(THREE.LoopRepeat, Infinity);
    } else {
      act.setLoop(THREE.LoopRepeat, Infinity);
    }
    actions[key] = act;
    return act;
  }

  function playState(key, fade = 0.14, timeScale = 1, forceRestart = false) {
    if (!mixer) return false;
    const clipPool = charClass === 'warrior' ? _shared.warriorClips : (charClass === 'mage' ? _shared.mageClips : _shared.clips);
    const clipLoader = charClass === 'warrior' ? ensureWarriorClip : (charClass === 'mage' ? ensureMageClip : ensureClip);
    if (!actions[key]) {
      if (clipPool[key]) {
        bindAction(key, clipPool[key]);
      } else {
        clipLoader(key).then((clip) => {
          if (!disposed && clip && mixer) {
            bindAction(key, clip);
            if (!activeAction && (key === 'idle' || key === activeState)) {
              playState(key, 0, timeScale, true);
              mixer.update(0.016);
              if (modelRoot) modelRoot.updateMatrixWorld(true);
            }
          }
        });
        return false;
      }
    }
    const next = actions[key];
    if (!next) return false;

    if (activeAction === next && !forceRestart) {
      next.setEffectiveTimeScale(timeScale);
      return true;
    }

      next.enabled = true;
  next.reset();
  if (key === 'shoot' || key === 'draw' || key === 'recoil') next.clampWhenFinished = true;
  next.setEffectiveTimeScale(timeScale);
  next.setEffectiveWeight(1);
  if (activeAction && activeAction !== next) {
    if (fade > 0.001) {
      activeAction.enabled = true;
      activeAction.crossFadeTo(next, fade, false);
    } else {
      activeAction.stop();
    }
  }
  next.play();
    activeAction = next;
    activeState = key;
    return true;
  }

  function applySkinToMaterials() {
    if (!clonedMaterials.length) return;
    clonedMaterials.forEach((rec) => {
      const { mat, origColor, origEmissive, origEmissiveInt, origRoughness, origMetalness, origEmissiveMap } = rec;
      mat.color.copy(origColor);
      if (typeof origRoughness === 'number') mat.roughness = origRoughness;
      if (typeof origMetalness === 'number') mat.metalness = origMetalness;
      if (mat.emissive) {
        mat.emissive.copy(origEmissive);
        mat.emissiveIntensity = origEmissiveInt;
        mat.emissiveMap = origEmissiveMap || null;
      }
      const sk = currentSkin || {};
      const key = sk.key || 'default';
      const label = ((mat.name || '') + ' ' + (rec.meshName || '')).toLowerCase();
      const isFaceOrBody = /(skin|face|head|body|flesh|eye|iris|pupil|cornea|sclera|brow|lash|mouth|lip|teeth|tongue|hair|scalp|pele|rosto|olho|cabelo)/.test(label);
      if (key !== 'default' && !isFaceOrBody) {
        if (sk.theme) mat.color.lerp(new THREE.Color(sk.theme), typeof sk.pbrTint === 'number' ? sk.pbrTint : 0.62);
        if (typeof origMetalness === 'number') mat.metalness = typeof sk.metalness === 'number' ? sk.metalness : Math.min(0.92, Math.max(0.55, origMetalness + 0.35));
        if (typeof origRoughness === 'number') mat.roughness = typeof sk.roughness === 'number' ? sk.roughness : Math.max(0.18, Math.min(0.42, origRoughness * 0.55));
        if (typeof mat.envMapIntensity === 'number') mat.envMapIntensity = 1.45;
        if (mat.emissive && (sk.accent || sk.hasAura)) {
          if (sk.pbrTint !== 0) mat.emissive.set(sk.accent || sk.theme);
          mat.emissiveIntensity = typeof sk.emissiveIntensity === 'number' ? sk.emissiveIntensity : (sk.hasAura ? 0.42 : 0.16);
        }
      }
      mat.needsUpdate = true;
    });
    pintarEspada();
    if (bowGroup) {
      const sk = currentSkin || {}, key = sk.key || 'default';
      bowGroup.traverse((o) => {
        if (o.isMesh && o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((bm) => {
            if (bm._origBowColor && bm.color) bm.color.copy(bm._origBowColor);
            bm.metalness = 0; // sem mapa de ambiente, metal fica preto
            if (bm.emissive) {
              bm.emissive.set(bm.map ? '#ffffff' : bm.color);
              bm.emissiveMap = bm.map || null;
              bm.emissiveIntensity = (bm.map ? 0.75 : 0.35) * (key !== 'default' ? 1.5 : 1);
              bm.needsUpdate = true;
            }
          });
        }
      });
    }
  }

  function carregaArco(n){_shared.arcos=_shared.arcos||{};return _shared.arcos[n]||(_shared.arcos[n]=loadGLBRaw(n+'.glb','./assets/weapons/').then(g=>{g.updateMatrixWorld(true);const V=THREE.Vector3,bx=new THREE.Box3().setFromObject(g),s=bx.getSize(new V()),c=bx.getCenter(new V());g.position.sub(c);const giro=new THREE.Group();giro.add(g);
    const [L,M,T]=[0,1,2].sort((a,b)=>s.getComponent(b)-s.getComponent(a)),img=[];img[M]=new V(1,0,0);img[L]=new V(0,1,0);img[T]=new V(0,0,1);const m=new THREE.Matrix4().makeBasis(img[0],img[1],img[2]);if(m.determinant()<0){img[T].negate();m.makeBasis(img[0],img[1],img[2])}
    giro.quaternion.setFromRotationMatrix(m);giro.scale.setScalar(1/s.getComponent(L));
    const meio=(f=y=>Math.abs(y)<.1)=>{giro.updateMatrixWorld(true);let soma=0,q=0;const p=new V();giro.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);if(f(p.y)){soma+=p.x;q++}}});return q?soma/q:0};
    let x=meio();if(meio(y=>Math.abs(y)>.47)>x){giro.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0,1,0),Math.PI));x=meio()}
    if(n==='arco_abismo'){giro.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V(0,1,0),Math.PI));x=meio()}
    const meioG=new THREE.Group();meioG.position.x=-x;meioG.add(giro);const fora=new THREE.Group();fora.add(meioG);return fora}))}
  function brilhoArco(c,cor){if(!_shared.halo){const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,'#ffffff88');gr.addColorStop(1,'#ffffff00');x.fillStyle=gr;x.fillRect(0,0,64,64);_shared.halo=new THREE.CanvasTexture(cv)}
    c.updateMatrixWorld(true);const inv=c.matrixWorld.clone().invert(),pts=[];c.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position,m=inv.clone().multiply(o.matrixWorld);for(let i=0;i<a.count;i++)pts.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(m))});if(!pts.length)return;pts.sort((a,b)=>a.y-b.y);
    for(let i=0;i<12;i++){const mat=new THREE.SpriteMaterial({map:_shared.halo,color:cor,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false}),s=new THREE.Sprite(mat);s.position.copy(pts[Math.floor((i+.5)*pts.length/12)]);s.scale.setScalar(i%3?.13:.22);s.onBeforeRender=()=>{mat.opacity=.3+.45*Math.abs(Math.sin(performance.now()/220+i*1.7))};c.add(s)}}
  function trocaArco(){const sk=currentSkin||{},r=/weapons\/(arco_\w+)\.png/.exec(sk.icon||''),n=r?r[1]:(/^arco_/.test(sk.key||'')?sk.key:'arco_elfico'),g=bowGroup;if(!g||g._nome===n)return;g._nome=n;
    carregaArco(n).then(t=>{if(bowGroup!==g||g._nome!==n)return;const velho=g._clone||g.children[0];if(velho)g.remove(velho);const c=t.clone(true),ib=_shared.baseScale>0?1/_shared.baseScale:100;c.scale.setScalar(TARGET_BOW_LENGTH*ib);c.traverse(o=>{if(o.isMesh&&o.material){o.frustumCulled=false;o.material=Array.isArray(o.material)?o.material.map(q=>q.clone()):o.material.clone()}});g.add(c);g._clone=c;if(n!=='arco_elfico')brilhoArco(c,sk.theme||'#ffffff');applySkinToMaterials()}).catch(e=>{delete _shared.arcos[n];try{window.toast('Erro no arco '+n+': '+e.message,'#ff5252')}catch(_){}})}

  function pintarEspada() {
    if (!swordGroup) return;
    swordGroup._pintada = (currentSkin && currentSkin.key) || 'default';
    const sk = currentSkin || {}, normal = !sk.key || sk.key === 'default' || !sk.theme;
    (swordGroup._baseClone || swordGroup).traverse((o) => {
      if (!o.isMesh || !o.material) return;
      if (!o._orig) o._orig = o.material;
      if (normal) { o.material = o._orig; return; }
      const pinta = (base) => {
        const m = base.clone();
        if (m.map) m.map = emCinza(m.map);
        if (m.color) m.color.set(sk.theme);
        if (m.emissive) { m.emissive.set(sk.theme); m.emissiveMap = m.map; m.emissiveIntensity = 0.55; }
        return m;
      };
      o.material = Array.isArray(o._orig) ? o._orig.map(pinta) : pinta(o._orig);
    });
  }

  function attachBowToHand() {
    if (disposed || !modelRoot) return;
    if (charClass === 'mage') {
      if (mageFireballGroup && mageFireballGroup.parent) mageFireballGroup.parent.remove(mageFireballGroup);
      mageFireballGroup = null;
      return;
    }
    if (charClass === 'warrior') {
      if (!rightHandBone) return;
      ensureSwordModel().then((swordTemplate) => {
        if (disposed || !swordTemplate || !rightHandBone || charClass !== 'warrior') return;
        if (swordGroup && swordGroup.parent) swordGroup.parent.remove(swordGroup);
        swordGroup = new THREE.Group();
        const swordClone = swordTemplate.clone(true);
        swordClone.scale.setScalar(_shared.swordNormScale);
        swordGroup.add(swordClone);
        rigWrapper.add(swordGroup); swordGroup._normScale = _shared.swordNormScale; swordGroup._baseClone = swordClone; rigWrapper._swordGroup = swordGroup; window._lastWarriorSwordGroup = swordGroup; (window._swordGroups || (window._swordGroups = new Set())).add(swordGroup);
        applySkinToMaterials();
      });
      return;
    }
    if (!leftHandBone) return;
    ensureBowModel().then((bowTemplate) => {
      if (!bowTemplate) return;
      if (disposed || !bowTemplate || !leftHandBone) return;
      if (bowGroup && bowGroup.parent) bowGroup.parent.remove(bowGroup);

      const invBase = _shared.baseScale > 0 ? (1 / _shared.baseScale) : 100;
      bowGroup = new THREE.Group();
      // Orientação inicial; no update() é estabilizada em relação ao torso para nunca ficar torta na mão
      bowGroup.rotation.set(0, -Math.PI * 0.5, 0);
      bowGroup.position.set(0, 0.03 * invBase, 0);

      const bowClone = bowTemplate.clone(true);
      bowClone.scale.setScalar(_shared.bowNormScale * invBase);
      bowClone.rotation.set(0, 0, 0);
      bowClone.scale.z *= 1.8; // um pouco mais grosso para aparecer de longe
      bowClone.traverse((o) => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone(); });
      // Desloca o arco levemente para trás no eixo X para a empunhadura de madeira ficar no centro da palma
      bowClone.position.set(-0.035 * invBase, 0, 0);
      bowGroup.add(bowClone);

      // Flecha encaixada no arco ao mirar/atirar (ponta em +X, saindo pela frente do arco)
      ensureArrowModel().then((arrowTemplate) => {
        if (disposed || !arrowTemplate || !bowGroup) return;
        nockedArrow = arrowTemplate.clone(true);
        nockedArrow.scale.setScalar(_shared.arrowNormScale * invBase);
        nockedArrow.rotation.set(0, 0, -Math.PI * 0.5);
        nockedArrow.position.set(0.14 * invBase, 0, 0);
        nockedArrow.visible = false;
        bowGroup.add(nockedArrow);
      });

      leftHandBone.add(bowGroup);
      applySkinToMaterials();
    });
  }

  let activeModelKey = BASE_MODEL_FILE;
  let requestedModelKey = BASE_MODEL_FILE;

  function mountModelScene(base, modelKey) {
      if (disposed || !base) return;
      if (mixer) {
        mixer.stopAllAction();
        mixer = null;
      }
      actions = {};
      activeAction = null;
      upperAttackAction = null;
      if (bowGroup && bowGroup.parent) bowGroup.parent.remove(bowGroup);
      bowGroup = null;
      swordGroup = null;
      if (mageFireballGroup && mageFireballGroup.parent) mageFireballGroup.parent.remove(mageFireballGroup);
      mageFireballGroup = null;
      nockedArrow = null;
      if (modelRoot && modelRoot.parent) modelRoot.parent.remove(modelRoot);
      clonedMaterials.length = 0;

      activeModelKey = modelKey;
      const clone = SkeletonUtils.clone(base);
      clone.traverse((obj) => {
        if (obj.isMesh || obj.isSkinnedMesh) {
          obj.frustumCulled = false;
          if (Array.isArray(obj.material)) {
            obj.material = obj.material.map((m) => {
              const cm = m.clone();
              clonedMaterials.push({
                mat: cm,
                meshName: (obj.name || '').toLowerCase(),
                matName: (cm.name || '').toLowerCase(),
                origColor: cm.color ? cm.color.clone() : new THREE.Color(0xffffff),
                origEmissive: cm.emissive ? cm.emissive.clone() : new THREE.Color(0x000000),
                origEmissiveInt: cm.emissiveIntensity || 0,
                origRoughness: typeof cm.roughness === 'number' ? cm.roughness : 0.7,
                origMetalness: typeof cm.metalness === 'number' ? cm.metalness : 0.1,
                origEmissiveMap: cm.emissiveMap || null,
              });
              return cm;
            });
          } else if (obj.material) {
            const cm = obj.material.clone();
            clonedMaterials.push({
              mat: cm,
              meshName: (obj.name || '').toLowerCase(),
              matName: (cm.name || '').toLowerCase(),
              origColor: cm.color ? cm.color.clone() : new THREE.Color(0xffffff),
              origEmissive: cm.emissive ? cm.emissive.clone() : new THREE.Color(0x000000),
              origEmissiveInt: cm.emissiveIntensity || 0,
              origRoughness: typeof cm.roughness === 'number' ? cm.roughness : 0.7,
              origMetalness: typeof cm.metalness === 'number' ? cm.metalness : 0.1,
              origEmissiveMap: cm.emissiveMap || null,
            });
            obj.material = cm;
          }
        }
      });

      modelRoot = clone;
      rigWrapper.add(modelRoot);
      loaderGroup.visible = false;

      hipsBone = findBone(modelRoot, ['hips', 'pelvis', 'root']);
      spineLowerBone = findBone(modelRoot, ['spine']);
      spineMidBone = findBone(modelRoot, ['spine1']);
      spineUpperBone = findBone(modelRoot, ['spine2']);
      spineBone = spineUpperBone || spineMidBone || spineLowerBone;
    headBone = findBone(modelRoot, ['head']);
    leftHandBone = findBone(modelRoot, ['lefthand', 'left_hand']);
    leftHandMiddle1Bone = findBone(modelRoot, ['lefthandmiddle1', 'left_hand_middle1', 'lefthandindex1']);
    rightHandBone = findBone(modelRoot, ['righthand', 'right_hand']);
    rightHandMiddle1Bone = findBone(modelRoot, ['righthandmiddle1', 'right_hand_middle1', 'righthandindex1']);
    handBone = (charClass === 'warrior' || charClass === 'mage') ? (rightHandBone || leftHandBone) : (leftHandBone || rightHandBone);
    leftUpLegBone = findBone(modelRoot, ['leftupleg', 'left_up_leg']);
    rightUpLegBone = findBone(modelRoot, ['rightupleg', 'right_up_leg']);
    leftLegBone = findBone(modelRoot, ['leftleg', 'left_leg']);
    rightLegBone = findBone(modelRoot, ['rightleg', 'right_leg']);

    mixer = new THREE.AnimationMixer(modelRoot);
    const activeClipPool = charClass === 'warrior' ? _shared.warriorClips : (charClass === 'mage' ? _shared.mageClips : _shared.clips);
    Object.keys(activeClipPool).forEach((k) => {
      if (activeClipPool[k]) bindAction(k, activeClipPool[k]);
    });

      attachBowToHand();
      applySkinToMaterials();
      const initKey = activeState || 'idle';
      if (playState(initKey, 0, 1, true) || playState('idle', 0, 1, true)) {
        mixer.update(0.016);
        modelRoot.updateMatrixWorld(true);
      }
  }

  // Inicializa carregamento do modelo FBX garantindo que o clip 'idle' já esteja pronto antes de montar (sem T-pose)
  function loadBaseIntoInstance() {
    if (disposed || modelRoot) return;
    const expectedClass = charClass;
    const modelPromise = expectedClass === 'warrior' ? ensureWarriorBaseModel() : (expectedClass === 'mage' ? ensureMageBaseModel() : ensureSkinModel(requestedModelKey));
    const idlePromise = expectedClass === 'warrior' ? ensureWarriorClip('idle') : (expectedClass === 'mage' ? ensureMageClip('idle') : ensureClip('idle'));
    Promise.all([modelPromise, idlePromise]).then(([base]) => {
      if (disposed || modelRoot || charClass !== expectedClass) return;
      if (!base) {
        setTimeout(loadBaseIntoInstance, 1200);
        return;
      }
      mountModelScene(base, expectedClass === 'warrior' ? WARRIOR_MODEL_FILE : (expectedClass === 'mage' ? MAGE_MODEL_FILE : requestedModelKey));
    });
  }

  function setCharacterClass(nextCls) {
    const norm = nextCls === 'warrior' ? 'warrior' : (nextCls === 'mage' ? 'mage' : 'archer');
    if (norm === charClass) return;
    charClass = norm;
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    actions = {};
    activeAction = null;
    upperAttackAction = null;
    if (modelRoot && modelRoot.parent) modelRoot.parent.remove(modelRoot);
    modelRoot = null;
    bowGroup = null;
    swordGroup = null;
    mageFireballGroup = null;
    nockedArrow = null;
    loaderGroup.visible = true;
    loadBaseIntoInstance();
  }
  loadBaseIntoInstance();

  function setGender(g) {
    currentGender = g === 'male' ? 'male' : 'female';
  }

  function applySkin(skinObj) {
    currentSkin = skinObj || { key: 'default' };
    const skKey = currentSkin.key || 'default';
    const accent = currentSkin.accent || '#38bdf8';
    const theme = currentSkin.theme || '#fbbf24';

    trailEnabled = skKey !== 'default';
    particleMat.color.set(accent);

    const hasLegendAura = Boolean(currentSkin && currentSkin.hasAura);
    groundAuraRing.visible = hasLegendAura;
    groundAuraMat.color.set(accent);

    haloGroup.visible = Boolean(currentSkin && currentSkin.hasHalo);
    haloMat.color.set(accent);

    backHaloGroup.visible = Boolean(currentSkin && currentSkin.hasBackHalo);
    backHaloMat.color.set(theme);

    crownGroup.visible = Boolean(currentSkin && currentSkin.hasCrown);
    crownMat.color.set(accent);

    const desiredModelKey = charClass === 'warrior'
      ? WARRIOR_MODEL_FILE
      : (charClass === 'mage' ? MAGE_MODEL_FILE : ((currentSkin && (currentSkin.fbx || currentSkin.modelFile)) || BASE_MODEL_FILE));
    requestedModelKey = desiredModelKey;
    if (desiredModelKey !== activeModelKey && modelRoot) {
      Promise.all([ensureSkinModel(desiredModelKey), ensureClip('idle')]).then(([skinScene]) => {
        if (disposed || !skinScene || requestedModelKey !== desiredModelKey) return;
        mountModelScene(skinScene, desiredModelKey);
      });
    } else {
      applySkinToMaterials();
    }
  }

  let _hellGlbGroup = null;
  let _hellGlbLoading = false;
  let _hellMixer = null;
  let _hellLastTime = performance.now();
  function _tickHellMixer() {
    requestAnimationFrame(_tickHellMixer);
    const now = performance.now();
    const dt = Math.min(0.05, (now - _hellLastTime) * 0.001);
    _hellLastTime = now;
    if (_hellMixer && _hellGlbGroup && _hellGlbGroup.visible) {
      _hellMixer.update(dt);
    }
  }
  _tickHellMixer();
  function _ensureHellGlb() {
    if (_hellGlbGroup || _hellGlbLoading) return;
    _hellGlbLoading = true;
    (async () => {
      try {
        const res = await fetch('./assets/modas/hell_wings.glb');
        const buf = await res.arrayBuffer();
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
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        const loader = new GLTFLoader();
        loader.parse(buf, '', (gltf) => {
          const m = gltf.scene || (gltf.scenes && gltf.scenes[0]);
          if (!m) return;
          const box = new THREE.Box3().setFromObject(m);
          const sz = box.getSize(new THREE.Vector3());
          const ct = box.getCenter(new THREE.Vector3());
          const k = 1.65 / (Math.max(sz.x, sz.y, sz.z) || 1);
          m.scale.setScalar(k);
          m.position.set(-ct.x * k, -ct.y * k, -ct.z * k);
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
          if (gltf.animations && gltf.animations.length) {
            _hellMixer = new THREE.AnimationMixer(m);
            gltf.animations.forEach((clip) => _hellMixer.clipAction(clip).play());
            _hellMixer.update(0.05);
            m.updateMatrixWorld(true);
          }
          _hellGlbGroup = new THREE.Group();
          _hellGlbGroup.name = 'hellGlbNode';
          const _clsInit = String(typeof charClass !== 'undefined' ? charClass : '').toLowerCase();
          _hellGlbGroup.position.set(_clsInit.includes('warr') ? 0.22 : 0.31, _clsInit.includes('warr') ? 0.36 : 0.39, _clsInit.includes('warr') ? 0.03 : 0.01);
          m.scale.z = -Math.abs(m.scale.z);
m.position.z = -m.position.z;
_hellGlbGroup.scale.setScalar(1.65);
_hellGlbGroup.add(m);
          wingsGroup.add(_hellGlbGroup);
          if (currentWing && currentWing.key === 'hell_glb') {
            applyWing(currentWing);
          } else {
            _hellGlbGroup.visible = false;
          }
        });
      } catch (e) {
        _hellGlbLoading = false;
        console.error('Erro hell_wings.glb:', e);
      }
    })();
  }
  let _butterflyGlbGroup = null;
  let _butterflyGlbLoading = false;
  function _ensureButterflyGlb() {
    if (_butterflyGlbGroup || _butterflyGlbLoading) return;
    _butterflyGlbLoading = true;
    (async () => {
      try {
        const res = await fetch('./assets/modas/butterfly_wings.glb');
        const buf = await res.arrayBuffer();
        const len = new DataView(buf).getUint32(12, true);
        const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
        const img = (json.images || [])[0];
        let tex = null;
        if (img && img.bufferView !== undefined) {
          const bv = json.bufferViews[img.bufferView];
          const bytes = new Uint8Array(buf, 28 + len + (bv.byteOffset || 0), bv.byteLength);
          const bmp = await createImageBitmap(new Blob([bytes], { type: img.mimeType || 'image/png' }));
          const cv = document.createElement('canvas');
          cv.width = bmp.width;
          cv.height = bmp.height;
          const cx = cv.getContext('2d');
          cx.drawImage(bmp, 0, 0);
          tex = new THREE.CanvasTexture(cv);
          tex.flipY = false;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
        }
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        const loader = new GLTFLoader();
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
            c.material = new THREE.MeshBasicMaterial({
              map: tex,
              transparent: true,
              alphaTest: 0.12,
              depthWrite: false,
              side: THREE.DoubleSide,
            });
          });
          _butterflyGlbGroup = new THREE.Group();
          _butterflyGlbGroup.name = 'butterflyGlbNode';
          _butterflyGlbGroup.position.set(0, 0.08, 0);
          _butterflyGlbGroup.rotation.set(0, 0, 0);
          _butterflyGlbGroup.add(m);
          wingsGroup.add(_butterflyGlbGroup);
          if (currentWing && currentWing.key === 'butterfly_glb') {
            applyWing(currentWing);
          } else {
            _butterflyGlbGroup.visible = false;
          }
        });
      } catch (e) {
        _butterflyGlbLoading = false;
        console.error('Erro butterfly_wings.glb:', e);
      }
    })();
  }
  const _extraWingUrls = {
  wing_extra_1: './assets/modas/wing_extra_1.glb',
  wing_extra_2: './assets/modas/wing_extra_2.glb',
  wing_extra_3: './assets/modas/wing_extra_3.glb',
  wing_extra_4: './assets/modas/wing_extra_4.glb',
  wing_extra_5: './assets/modas/wing_extra_5.glb'
};
const _extraWingGroups = {};
const _extraWingLoading = {};
function _ensureExtraWingGlb(wKey) {
  const url = _extraWingUrls[wKey];
  if (!url || _extraWingGroups[wKey] || _extraWingLoading[wKey]) return;
  _extraWingLoading[wKey] = true;
  (async () => {
    try {
      const res = await fetch(url);
      const buf = await res.arrayBuffer();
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
        cx.drawImage(bmp, 0, 0);
        tex = new THREE.CanvasTexture(cv);
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
      }
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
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
          c.material = new THREE.MeshBasicMaterial({
            map: tex || (c.material && c.material.map) || null,
            transparent: true,
            alphaTest: 0.12,
            depthWrite: false,
            side: THREE.DoubleSide
          });
        });
        const grp = new THREE.Group();
        grp.name = 'extraWing_' + wKey;
        grp.position.set(0, 0.08, 0);
        grp.rotation.set(0, 0, 0);
        grp.add(m);
        wingsGroup.add(grp);
        _extraWingGroups[wKey] = grp;
        if (currentWing && currentWing.key === wKey) {
          applyWing(currentWing);
        } else {
          grp.visible = false;
        }
      });
    } catch (e) {
      _extraWingLoading[wKey] = false;
      console.error('Erro extraWing:', wKey, e);
    }
  })();
}
const _epicas = {};
function _brilharAsa(m, wing) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv), cor = new THREE.Color(wing.edge);
  const halos = [], luzes = [], faiscas = [], extras = [], pecas = [];
  m.traverse((c) => { if (c.isMesh) pecas.push(c); });
  pecas.forEach((c) => {
    const mat = c.material;
    mat.toneMapped = false;
    if (/^(g_|chama_)/.test(c.name)) {
      mat.emissive.copy(cor); mat.emissiveIntensity = 2.2;
      const x = new THREE.Mesh(c.geometry, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      x.frustumCulled = false; x.scale.set(1.015, 1.03, 1); c.add(x); extras.push(x);
    } else { mat.emissive.copy(cor); mat.emissiveIntensity = 0.18; }
  });
  for (const lado of ['dir', 'esq']) for (let k = 0; k < 2; k++) {
    const osso = m.getObjectByName('asa_' + lado + '_' + k); if (!osso) continue;
    const s = lado === 'dir' ? 1 : -1;
    const pontos = k === 0 ? [[0.3, 0.1], [0.55, -0.15]] : [[0.3, 0.05], [0.8, -0.05]];
    pontos.forEach(([px, py]) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: cor, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      sp.position.set(s * px, py, -0.04); sp.scale.setScalar(1.05); osso.add(sp); halos.push(sp);
    });
    const n = 28, pos = new Float32Array(n * 3), base = [];
    for (let j = 0; j < n; j++) base.push([s * Math.random() * 1.15, -0.55 + Math.random() * 0.9, Math.random()]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: tex, color: cor.clone().lerp(new THREE.Color(0xffffff), 0.35), size: 0.09, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    pts.frustumCulled = false; osso.add(pts); faiscas.push({ geo, base });
    if (k === 0) { const l = new THREE.PointLight(cor, 0.8, 2.2); l.position.set(s * 0.45, 0, 0.25); osso.add(l); luzes.push(l); }
  }
  return (t) => {
    const p = 0.5 + 0.5 * Math.sin(t * 4);
    halos.forEach((h, j) => { h.material.opacity = 0.24 + 0.2 * (0.5 + 0.5 * Math.sin(t * 4 + j)); });
    extras.forEach((x) => { x.material.opacity = 0.35 + 0.4 * p; });
    luzes.forEach((l) => { l.intensity = 0.6 + 0.8 * p; });
    faiscas.forEach(({ geo, base }) => {
      const v = geo.attributes.position.array;
      base.forEach(([x, y, f], j) => { const u = (t * 0.45 + f) % 1; v[j * 3] = x + Math.sin(t * 2 + j) * 0.04; v[j * 3 + 1] = y + u * 0.55; v[j * 3 + 2] = 0.1; });
      geo.attributes.position.needsUpdate = true;
    });
  };
}
function _mostrarEpica(wing) {
  const k = wing.key;
  if (!_epicas[k]) {
    const e = _epicas[k] = { g: new THREE.Group(), mixer: null };
    e.g.userData.epic = true;
    // mesma posição das asas borboleta extras em cada classe
    if (wing.cls === 'warrior') { e.g.position.set(0.06,0.14,0.07); e.g.rotation.set(0.30,-1.00,0.22); }
    else { e.g.position.set(0.08, 0.16, 0.08); e.g.rotation.set(0.50, -1.00, 0.40); }
    wingsGroup.add(e.g);
    new GLTFLoader().load(wing.glbUrl, (gltf) => {
      const m = gltf.scene;
      m.scale.setScalar(0.5);
      m.traverse((c) => { if (!c.isMesh) return; c.frustumCulled = false; if (c.material.transparent) c.material.depthWrite = false; });
      e.g.add(m);
      const brilhar = _brilharAsa(m, wing);
      e.mixer = new THREE.AnimationMixer(m);
      gltf.animations.forEach((cl) => e.mixer.clipAction(cl).play());
      let antes = performance.now();
      (function tick(agora) {
        requestAnimationFrame(tick);
        const dt = Math.max(0, Math.min(0.05, ((agora || antes) - antes) * 0.001));
        antes = agora || antes;
        if (e.g.visible && wingsGroup.visible) { e.mixer.update(dt); brilhar(antes * 0.001); }
      })();
    }, undefined, (err) => { console.error('Erro asa:', k, err); wingsGroup.remove(e.g); delete _epicas[k]; });
  }
  _epicas[k].g.visible = true;
}
function applyWing(wingObj) {
    Object.values(_epicas).forEach((e) => { e.g.visible = false; });
    if (wingObj && wingObj.epic) {
      currentWing = wingObj;
      wingsGroup.visible = true;
      wingsGroup.children.forEach((c) => { c.visible = false; });
      _mostrarEpica(wingObj);
      return;
    }
    currentWing = wingObj || null;
    if (!currentWing) {
      wingsGroup.visible = false;
      if (_butterflyGlbGroup) _butterflyGlbGroup.visible = false;
      if (_hellGlbGroup) _hellGlbGroup.visible = false;
    Object.values(_extraWingGroups).forEach((g) => { if (g) g.visible = false; });
      return;
    }
    const isHell = currentWing.key === 'hell_glb';
    const isExtraWing = Boolean(_extraWingUrls[currentWing.key]);
  const isGlb = currentWing.key === 'butterfly_glb' || isHell || isExtraWing;
    wingsGroup.visible = true;
    for (const ch of wingsGroup.children) {
      if (ch.userData.epic || ch === _butterflyGlbGroup || ch === _hellGlbGroup || Object.values(_extraWingGroups).includes(ch)) continue;
      ch.visible = !isGlb;
    }
    Object.entries(_extraWingGroups).forEach(([k, g]) => { if (g && k !== currentWing.key) g.visible = false; });
  if (isExtraWing) {
    if (_butterflyGlbGroup) _butterflyGlbGroup.visible = false;
    if (_hellGlbGroup) _hellGlbGroup.visible = false;
    _ensureExtraWingGlb(currentWing.key);
    const eg = _extraWingGroups[currentWing.key];
    if (eg) {
      eg.visible = true;
      const _c = String(typeof charClass !== 'undefined' ? charClass : '').toLowerCase();
      if(_c.includes('warr')){eg.position.set(0.06,0.14,0.07);eg.rotation.set(0.30,-1.00,0.22);}else{eg.position.set(0.08,0.16,0.08);eg.rotation.set(0.50,-1.00,0.40);}
    }
    return;
  }
  if (isHell) {
      if (_butterflyGlbGroup) _butterflyGlbGroup.visible = false;
      _ensureHellGlb();
      if (_hellGlbGroup) {
        _hellGlbGroup.visible = true;
        const _c = String(typeof charClass !== 'undefined' ? charClass : '').toLowerCase();
        if(_c.includes('warr')){_hellGlbGroup.position.set(0.22,0.36,0.03);_hellGlbGroup.rotation.set(0.56,-0.94,0.42);_hellGlbGroup.scale.setScalar(1.65);}else{_hellGlbGroup.position.set(0.31,0.39,0.01);_hellGlbGroup.rotation.set(0.50,-1.00,0.40);_hellGlbGroup.scale.setScalar(1.65);}
      }
      return;
    }
    if (_hellGlbGroup) _hellGlbGroup.visible = false;
    if (isGlb) {
      _ensureButterflyGlb();
      if (_butterflyGlbGroup) {
      _butterflyGlbGroup.visible = true;
      const _c = String(typeof charClass !== 'undefined' ? charClass : '').toLowerCase();
      if(_c.includes('warr')){_butterflyGlbGroup.position.set(0.06,0.14,0.07);_butterflyGlbGroup.rotation.set(0.30,-1.00,0.22);_butterflyGlbGroup.scale.setScalar(1.00);}else{_butterflyGlbGroup.position.set(0.08,0.16,0.08);_butterflyGlbGroup.rotation.set(0.50,-1.00,0.40);_butterflyGlbGroup.scale.setScalar(1);}
    }
      return;
    }
    if (_butterflyGlbGroup) _butterflyGlbGroup.visible = false;
    if (String(charClass).toLowerCase().includes('warr')) { asasPlanas.position.set(0.06,0.14,0.07); asasPlanas.rotation.set(0.30,-1.00,0.22); } else { asasPlanas.position.set(0, 0, 0); asasPlanas.rotation.set(0, 0, 0); }
    wingMatCore.color.set(currentWing.core || '#ffffff');
    wingMatOuter.color.set(currentWing.mid || currentWing.outer || '#38bdf8');
    if (currentWing.edge) particleMat.color.set(currentWing.edge);
  }

  function getArrowOrigin() {
    mesh.updateMatrixWorld(true);
    const origin = new THREE.Vector3();
    if (nockedArrow) {
      nockedArrow.getWorldPosition(origin);
    } else if (bowGroup) {
      bowGroup.getWorldPosition(origin);
    } else if (leftHandBone || handBone) {
      (leftHandBone || handBone).getWorldPosition(origin);
    } else {
      const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
      mesh.getWorldPosition(origin);
      origin.y += 1.28;
      origin.addScaledVector(forward, 0.55);
    }
    return origin;
  }

  function triggerAttack(onReleaseCallback, skillType = 'basic', vel = 1) {
    if (isDead) return;
    attackSkillType = skillType;
    const _isArc = (charClass !== 'warrior' && charClass !== 'mage');
    const _atkScale = (_isArc ? 1.8 : 2.2) * vel;
    attackDuration = _isArc
      ? (skillType === 'multiShot' ? 0.88 : 0.78)
      : (skillType === 'multiShot' ? 0.42 : 0.32);
    attackReleaseTime = _isArc
      ? (skillType === 'multiShot' ? 0.46 : 0.40)
      : (skillType === 'multiShot' ? 0.14 : 0.10);
    attackDuration /= vel; attackReleaseTime /= vel;
    attackTimer = attackDuration;
    attackReleased = false;
    pendingReleaseCb = typeof onReleaseCallback === 'function' ? onReleaseCallback : null;
    combatTimer = 3.5;

    if ((isCurrentlyMoving || isCurrentlyMounted) && mixer) {
      if (!actions.shootUpper && _shared.clips.shootUpper) {
        bindAction('shootUpper', _shared.clips.shootUpper);
      }
      if (actions.shootUpper) {
        upperAttackAction = actions.shootUpper;
        upperAttackAction.reset();
      if (_isArc) upperAttackAction.time = 0.35;
        upperAttackAction.setEffectiveTimeScale(_atkScale);
        upperAttackAction.setEffectiveWeight(1);
        upperAttackAction.fadeIn(0.05);
        upperAttackAction.play();
        return;
      }
    }
    if (upperAttackAction) {
      upperAttackAction.fadeOut(0.06);
      upperAttackAction = null;
    }
    const _okS = playState('shoot', 0.08, _atkScale, true);
  if (_okS && _isArc && actions.shoot) actions.shoot.time = 0.35;
  if (!_okS) {
      if (charClass === 'warrior') ensureWarriorClip('shoot'); else if (charClass === 'mage') ensureMageClip('shoot'); else ensureClip('shoot');
    }
  }

  function triggerDash() {
    if (isDead) return;
    dashAnimTimer = 0.28;
    combatTimer = Math.max(combatTimer, 1.5);
    dashRing.visible = true;
    dashRing.scale.setScalar(0.5);
    dashRingMat.opacity = 0.9;
    dashRingMat.color.set((currentSkin && currentSkin.accent) || '#38bdf8');

    for (let i = 0; i < backParticles.length; i++) {
      const bp = backParticles[i];
      bp.life = 0;
      bp.mesh.position.set((Math.random() - 0.5) * 0.45, 0.5 + Math.random() * 0.9, -0.15 - Math.random() * 0.2);
      bp.mesh.visible = true;
    }

    if (!playState('run', 0.05, 2.2, false)) {
      if (charClass === 'warrior') ensureWarriorClip('run'); else if (charClass === 'mage') ensureMageClip('run'); else ensureClip('run');
    }
  }

  function triggerHit() {
    if (isDead || attackTimer > 0 || dashAnimTimer > 0) return;
    hitAnimTimer = 0.26;
    combatTimer = 3.0;
    playState('hit', 0.05, 1.6, true);
  }

  function triggerDeath() {
    if (isDead) return;
    isDead = true;
    attackTimer = 0;
    dashAnimTimer = 0;
    hitAnimTimer = 0;
    playState('death', 0.12, 1.0, true);
  }

  function resetDeath() {
    isDead = false;
    attackTimer = 0;
    dashAnimTimer = 0;
    hitAnimTimer = 0;
    playState('idle', 0.1, 1.0, true);
  }

  function ensureMountAttached() {
    if (mountInitStarted) return;
    mountInitStarted = true;
    ensureMountModels().then(([idleData, runData]) => {
      if (disposed) return;
      const findSaddleBone = (root) => findBone(root, ['saddle', 'spine2', 'spine1', 'spine', 'chest', 'hips', 'pelvis', 'root']);
      if (idleData && idleData.scene) {
        mountIdleModel = SkeletonUtils.clone(idleData.scene);
        mountIdleModel.visible = true;
        mountGroup.add(mountIdleModel);
        mountIdleSaddleBone = findSaddleBone(mountIdleModel);
        if (idleData.clip) {
          mountIdleMixer = new THREE.AnimationMixer(mountIdleModel);
          const act = mountIdleMixer.clipAction(idleData.clip);
          act.setLoop(THREE.LoopRepeat, Infinity);
          act.play();
        }
      }
      if (runData && runData.scene) {
        mountRunModel = SkeletonUtils.clone(runData.scene);
        mountRunModel.visible = false;
        mountGroup.add(mountRunModel);
        mountRunSaddleBone = findSaddleBone(mountRunModel);
        if (runData.clip) {
          mountRunMixer = new THREE.AnimationMixer(mountRunModel);
          const actRun = mountRunMixer.clipAction(runData.clip);
          actRun.setLoop(THREE.LoopRepeat, Infinity);
          actRun.play();
        }
      }
    });
  }

  function setAimYawOffset(offsetRad = 0, snap = false) {
    const clamped = Math.max(-2.15, Math.min(2.15, Number(offsetRad) || 0));
    targetAimTwist = clamped;
    if (snap) currentAimTwist = clamped;
  }

  function update(dt, isMoving = false, isMounted = false, moveIntensity = 1, aimYawOffset = undefined) {
    const safeDt = Math.min(0.08, Math.max(0.001, dt || 0.016));
    // Montarias temporariamente desativadas
    isMounted = false;
    isCurrentlyMoving = !!isMoving;
    isCurrentlyMounted = false;
    idleTime += safeDt;
    if (combatTimer > 0) combatTimer = Math.max(0, combatTimer - safeDt);

    if (loaderGroup.visible) {
      loaderRing.rotation.z += safeDt * 3.2;
      const pulse = 0.9 + Math.sin(idleTime * 5) * 0.12;
      loaderRing.scale.setScalar(pulse);
    }

    // Mostra flecha encaixada no arco enquanto mira ou prepara o tiro
    if (nockedArrow) {
      nockedArrow.visible = !isDead && ((attackTimer > 0 && !attackReleased) || (attackTimer <= 0 && combatTimer > 0 && !isCurrentlyMoving));
    }

    // Disparo da flecha sincronizado com o ataque
    if (attackTimer > 0) {
      attackTimer = Math.max(0, attackTimer - safeDt);
      if (isMoving && activeState === 'shoot' && !isDead) {
        playState('run', 0.08, 1.15);
      }
      const elapsed = attackDuration - attackTimer;
      if (!attackReleased && elapsed >= attackReleaseTime) {
        attackReleased = true;
        if (pendingReleaseCb) {
          const cb = pendingReleaseCb;
          pendingReleaseCb = null;
          cb(getArrowOrigin());
        }
      }
      if (attackTimer <= 0 && !isDead) {
        if (upperAttackAction) {
          upperAttackAction.fadeOut(0.12);
          upperAttackAction = null;
        }
        if (isMounted) {
          if (!playState('mountIdle', 0.14, 0.9)) {
            playState('idle', 0.14, 1);
          }
        } else if (isMoving) {
          playState('run', 0.12, 1.15);
        } else {
          playState('idle', 0.14, 1);
        }
      }
    }

    // Dash 3D programático
    if (dashAnimTimer > 0) {
      dashAnimTimer = Math.max(0, dashAnimTimer - safeDt);
      const p = dashAnimTimer / 0.28;
      const ease = Math.sin(p * Math.PI);
      rigWrapper.rotation.x = 0.42 * ease;
      rigWrapper.position.y = -0.14 * ease;

      const ringScale = 0.65 + (1 - p) * 2.2;
      dashRing.scale.setScalar(ringScale);
      dashRingMat.opacity = p * 0.85;
      if (dashAnimTimer <= 0) {
        dashRing.visible = false;
        rigWrapper.rotation.x = 0;
        rigWrapper.position.y = 0;
      }
    } else {
      rigWrapper.rotation.x += (0 - rigWrapper.rotation.x) * Math.min(1, safeDt * 14);
      const targetRigZ = isMounted ? 0.06 : 0;
      rigWrapper.position.z += (targetRigZ - rigWrapper.position.z) * Math.min(1, safeDt * 14);
      if (!isMounted) {
        rigWrapper.position.y += (0 - rigWrapper.position.y) * Math.min(1, safeDt * 14);
      }
    }

    if (hitAnimTimer > 0) {
      hitAnimTimer = Math.max(0, hitAnimTimer - safeDt);
    }

    const fullBodyBusy = (attackTimer > 0 && !upperAttackAction);
    if (!isDead && !fullBodyBusy && hitAnimTimer <= 0 && mixer) {
      if (dashAnimTimer > 0) {
        playState('run', 0.06, 2.2);
      } else if (isMounted) {
        if (!playState('mountIdle', 0.16, 0.9)) {
          playState('idle', 0.18, 0.85);
        }
      } else if (isMoving) {
        const speedMag = Math.max(0.35, Math.min(1.5, Number(moveIntensity) || 1));
        const activeClipPool = charClass === 'warrior' ? _shared.warriorClips : (charClass === 'mage' ? _shared.mageClips : _shared.clips);
        if (speedMag < 0.55 && activeClipPool.walk) {
          playState('walk', 0.14, 1.15);
        } else {
          if (!playState('run', 0.12, 0.95 + speedMag * 0.25)) {
            playState('walk', 0.12, 1.15);
          }
        }
      } else {
        playState('idle', 0.18, 0.85);
      }
    }

    if (mixer) {
      if (!activeAction && !isDead) {
        playState(isMoving ? 'run' : 'idle', 0.05, 1, true);
      }
      if (activeAction && activeAction.paused && !isDead) {
        activeAction.paused = false;
      }
      mixer.update(safeDt);
    }
    if (!isMounted && !isDead) {
      const hasBoundTracks = activeAction && activeAction._propertyBindings && activeAction._propertyBindings.some((b) => b && b.binding && b.binding.targetObject);
      if (isMoving && (activeState !== 'run' && activeState !== 'walk' || !hasBoundTracks)) {
        const stride = Math.sin(idleTime * 13.0) * 0.72;
        if (leftUpLegBone) leftUpLegBone.rotation.x += stride;
        if (rightUpLegBone) rightUpLegBone.rotation.x -= stride;
        if (leftLegBone) leftLegBone.rotation.x += Math.max(0, -stride) * 0.9;
        if (rightLegBone) rightLegBone.rotation.x += Math.max(0, stride) * 0.9;
        rigWrapper.position.y = Math.abs(Math.cos(idleTime * 13.0)) * 0.055;
      } else if (!isMoving && !hasBoundTracks) {
        const br = Math.sin(idleTime * 2.8);
        if (spineUpperBone) spineUpperBone.rotation.x += br * 0.04;
        if (headBone) headBone.rotation.y += Math.sin(idleTime * 1.4) * 0.06;
        rigWrapper.position.y = br * 0.015;
      }
    }

    // Montaria 3D: o cavalo guia o movimento/balanço do selim e a arqueira permanece sentada nele
    if (isMounted) {
      ensureMountAttached();
      mountGroup.visible = true;
      const horseMoving = !!isMoving;
      if (mountIdleModel) mountIdleModel.visible = !horseMoving || !mountRunModel;
      if (mountRunModel) mountRunModel.visible = horseMoving;
      if (mountIdleMixer && (!horseMoving || !mountRunModel)) mountIdleMixer.update(safeDt);
      if (mountRunMixer && horseMoving) {
        const spd = Math.max(0.85, Math.min(1.5, Number(moveIntensity) || 1));
        mountRunMixer.update(safeDt * spd);
      }

      // Mede a posição do selim/dorso do cavalo ativo para que o cavalo guie o personagem
      mesh.updateMatrixWorld(true);
      let seatY = typeof _shared.mountSeatY === 'number' ? _shared.mountSeatY : 0.80;
      let seatZ = 0.04;
      const activeHorseModel = horseMoving && mountRunModel ? mountRunModel : mountIdleModel;
      const activeSaddleBone = horseMoving && mountRunModel ? mountRunSaddleBone : mountIdleSaddleBone;
      if (activeSaddleBone && activeHorseModel) {
        const sPos = new THREE.Vector3();
        activeSaddleBone.getWorldPosition(sPos);
        mesh.worldToLocal(sPos);
        if (mountBaseSaddleY === null) mountBaseSaddleY = sPos.y;
        const bobDelta = Math.max(-0.14, Math.min(0.14, sPos.y - mountBaseSaddleY));
        seatY += bobDelta;
        seatZ = Math.max(-0.12, Math.min(0.18, sPos.z));
      }

      // Posiciona o quadril (hipsBone) exatamente sobre o selim do cavalo
      if (hipsBone && dashAnimTimer <= 0) {
        const hipWorld = new THREE.Vector3();
        hipsBone.getWorldPosition(hipWorld);
        mesh.worldToLocal(hipWorld);
        const animHipY = hipWorld.y - rigWrapper.position.y;
        rigWrapper.position.y = seatY - animHipY;
        rigWrapper.position.z = seatZ;
      }

      // Abre suavemente as coxas no espaço do personagem para abraçar o dorso do cavalo mantendo a pose sentada
      const applyRigDeltaToBone = (bone, eulerX, eulerY, eulerZ) => {
        if (!bone || !bone.parent) return;
        bone.parent.updateWorldMatrix(true, false);
        rigWrapper.updateWorldMatrix(true, false);
        const rigQuat = new THREE.Quaternion();
        rigWrapper.getWorldQuaternion(rigQuat);
        const parentQuat = new THREE.Quaternion();
        bone.parent.getWorldQuaternion(parentQuat);
        const worldDelta = new THREE.Quaternion().setFromEuler(new THREE.Euler(eulerX, eulerY, eulerZ, 'XYZ'));
        const rigInParent = parentQuat.clone().invert().multiply(rigQuat);
        const localDelta = rigInParent.clone().multiply(worldDelta).multiply(rigInParent.clone().invert());
        bone.quaternion.premultiply(localDelta);
      };

      const isSeatedClip = activeState === 'mountIdle';
      const thighPitch = isSeatedClip ? 0.06 : 0.62;
      const thighSpread = isSeatedClip ? 0.38 : 0.52;
      const kneeBend = isSeatedClip ? 0.08 : 0.86;
      applyRigDeltaToBone(leftUpLegBone, -thighPitch, 0, thighSpread);
      applyRigDeltaToBone(rightUpLegBone, -thighPitch, 0, -thighSpread);
      applyRigDeltaToBone(leftLegBone, kneeBend, 0, 0);
      applyRigDeltaToBone(rightLegBone, kneeBend, 0, 0);

      if (aimYawOffset !== undefined) {
        targetAimTwist = Math.max(-2.15, Math.min(2.15, Number(aimYawOffset) || 0));
      }
    } else {
      mountGroup.visible = false;
      targetAimTwist = 0;
    }

    currentAimTwist += (targetAimTwist - currentAimTwist) * Math.min(1, safeDt * 18);
    if (isMounted && Math.abs(currentAimTwist) > 0.002) {
      const spines = [spineLowerBone, spineMidBone, spineUpperBone].filter((b, idx, arr) => b && arr.indexOf(b) === idx);
      if (spines.length === 3) {
        spines[0].rotation.y += currentAimTwist * 0.36;
        spines[1].rotation.y += currentAimTwist * 0.34;
        spines[2].rotation.y += currentAimTwist * 0.30;
      } else if (spines.length === 2) {
        spines[0].rotation.y += currentAimTwist * 0.52;
        spines[1].rotation.y += currentAimTwist * 0.48;
      } else if (spines.length === 1) {
        spines[0].rotation.y += currentAimTwist;
      }
      if (headBone && Math.abs(currentAimTwist) > 1.4) {
        headBone.rotation.y += (currentAimTwist - Math.sign(currentAimTwist) * 1.4) * 0.25;
      }
    }

    if (modelRoot) mesh.updateMatrixWorld(true);
    if (charClass === 'mage' && mageFireballGroup && rightHandBone && modelRoot) {
      const pRight = new THREE.Vector3();
      (rightHandMiddle1Bone || rightHandBone).getWorldPosition(pRight);
      const pLeft = new THREE.Vector3();
      if (leftHandMiddle1Bone || leftHandBone) {
        (leftHandMiddle1Bone || leftHandBone).getWorldPosition(pLeft);
      } else {
        pLeft.copy(pRight);
      }
      const targetWorld = pRight.clone();
      targetWorld.y += 0.08;
      if (typeof window !== 'undefined' && window._usingLobbyPreview && !isCurrentlyMoving && !isCurrentlyMounted) {
        const cycle = (idleTime * 1.45) % 1;
        const arc = Math.sin(cycle * Math.PI);
        targetWorld.lerp(pLeft, arc * 0.42);
        targetWorld.y += arc * 0.28;
      } else {
        targetWorld.y += Math.sin(idleTime * 4.2) * 0.025;
      }
      rigWrapper.worldToLocal(targetWorld);
      mageFireballGroup.position.copy(targetWorld);
      mageFireballGroup.rotation.y += dt * 2.1;
      mageFireballGroup.traverse((part) => {
        if (part.name === 'MagmaShell') {
          part.rotation.y -= dt * 2.6;
          part.rotation.x += dt * 1.1;
        } else if (part.name === 'FlameShellA') {
          part.rotation.y += dt * 4.2;
          part.rotation.z -= dt * 1.8;
        } else if (part.name === 'FlameShellB') {
          part.rotation.y -= dt * 3.5;
          part.rotation.x -= dt * 2.2;
        } else if (part.name === 'FlameTendrils') {
          part.rotation.y += dt * 5.2;
        } else if (part.name === 'EmberSparks') {
          part.rotation.y -= dt * 3.8;
          part.rotation.z += dt * 2.4;
        } else if (part.name === 'MageFireLight') {
          part.intensity = 2.0 + Math.sin(idleTime * 14.0) * 0.45 + Math.cos(idleTime * 23.0) * 0.25;
        }
      });
      const pulse = 1.0 + Math.sin(idleTime * 6.5) * 0.085;
      mageFireballGroup.scale.setScalar(pulse);
    }
    if (charClass === 'warrior' && swordGroup && swordGroup._pintada !== ((currentSkin && currentSkin.key) || 'default')) pintarEspada();
    if (charClass === 'warrior' && swordGroup && rightHandBone && modelRoot) {
      const pRight = new THREE.Vector3();
      (rightHandMiddle1Bone || rightHandBone).getWorldPosition(pRight);
      const pLeft = new THREE.Vector3();
      if (leftHandMiddle1Bone || leftHandBone) {
        (leftHandMiddle1Bone || leftHandBone).getWorldPosition(pLeft);
      } else {
        pLeft.copy(pRight).add(new THREE.Vector3(0, -0.18, 0));
      }
      const handVec = pRight.clone().sub(pLeft);
      if (handVec.lengthSq() > 0.002) {
        const dir = handVec.normalize();
        const midWorld = pLeft.clone().lerp(pRight, 0.52);
        rigWrapper.worldToLocal(midWorld);
        swordGroup.position.copy(midWorld);

        const rigWorldQuat = new THREE.Quaternion();
        rigWrapper.getWorldQuaternion(rigWorldQuat);
        const worldQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const localQ = rigWorldQuat.clone().invert().multiply(worldQ);
        swordGroup.quaternion.copy(localQ);
      } else {
        rigWrapper.worldToLocal(pRight);
        swordGroup.position.copy(pRight);
      }
    }
    // Acopla o arco exatamente na palma da mão esquerda e mantém a orientação firme em qualquer animação
    if (charClass === 'archer' && bowGroup && leftHandBone && modelRoot) {
      if (leftHandMiddle1Bone) {
        const palmWorld = new THREE.Vector3();
        leftHandMiddle1Bone.getWorldPosition(palmWorld);
        leftHandBone.worldToLocal(palmWorld);
        bowGroup.position.copy(palmWorld);
      } else {
        const invBase = _shared.baseScale > 0 ? (1 / _shared.baseScale) : 100;
        bowGroup.position.set(0, 0.075 * invBase, 0);
      }
      const rigWorldQuat = new THREE.Quaternion();
      rigWrapper.getWorldQuaternion(rigWorldQuat);
      const handWorldQuat = new THREE.Quaternion();
      leftHandBone.getWorldQuaternion(handWorldQuat);
      const cant = attackTimer > 0 ? -0.06 : -0.18;
      const desiredLocalToRig = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(cant, -Math.PI * 0.5, 0.04, 'YXZ')
      );
      const desiredWorldQuat = rigWorldQuat.clone().multiply(desiredLocalToRig);
      bowGroup.quaternion.copy(handWorldQuat).invert().multiply(desiredWorldQuat);
      {const hs=new THREE.Vector3(),rs=new THREE.Vector3();leftHandBone.getWorldScale(hs);rigWrapper.getWorldScale(rs);const ib=_shared.baseScale>0?1/_shared.baseScale:100;if(hs.x>0)bowGroup.scale.setScalar(rs.x/hs.x/ib);
      trocaArco();}
    }

    if (spineBone && modelRoot) {
      const spPos = new THREE.Vector3();
      spineBone.getWorldPosition(spPos);
      const wgPos = rigWrapper.worldToLocal(spPos.clone());
      mesh.worldToLocal(spPos);
      if (charClass === 'warrior') { wingsGroup.position.set(spPos.x - 0.11, spPos.y + 0.11, spPos.z - 0.04); wingsGroup.scale.setScalar(1.20); wingsGroup.rotation.set(0.06, 0.82, 0.10); } else { wingsGroup.position.set(wgPos.x, wgPos.y + 0.04, wgPos.z - 0.16); wingsGroup.scale.setScalar(1); wingsGroup.rotation.set(0, 0, 0); }
      backHaloGroup.position.set(spPos.x, spPos.y + 0.06, spPos.z - 0.22);
      if (charClass !== 'warrior' || (wingsGroup.userData.quadros = (wingsGroup.userData.quadros || 0) + 1) > 30) {
        rigWrapper.updateWorldMatrix(true, false);
        spineBone.updateWorldMatrix(true, false);
        const rel = rigWrapper.matrixWorld.clone().invert().multiply(spineBone.matrixWorld);
        const u = wingsGroup.userData;
        if (u.boneId !== spineBone.uuid) {
          wingsGroup.updateMatrix();
          u.offset = rel.clone().invert().multiply(wingsGroup.matrix);
          u.boneId = spineBone.uuid;
        }
        rel.multiply(u.offset).decompose(wingsGroup.position, wingsGroup.quaternion, new THREE.Vector3());
      }
    }
    if (headBone && modelRoot) {
      const hdPos = new THREE.Vector3();
      headBone.getWorldPosition(hdPos);
      mesh.worldToLocal(hdPos);
      haloGroup.position.set(hdPos.x, hdPos.y + 0.30, hdPos.z);
      crownGroup.position.set(hdPos.x, hdPos.y + 0.20, hdPos.z);
    }

    if (wingsGroup.visible) {
      const flap = Math.sin(idleTime * 4.5) * 0.20;
      leftWing.rotation.y = 0.26 + flap;
      rightWing.rotation.y = -0.26 - flap;
    }
    if (haloGroup.visible) {
      haloGroup.position.y += Math.sin(idleTime * 3.0) * 0.015;
      haloGroup.rotation.z = Math.sin(idleTime * 1.8) * 0.06;
    }
    if (backHaloGroup.visible) {
      backHaloGroup.rotation.z = idleTime * 1.1;
    }
    if (groundAuraRing.visible) {
      groundAuraRing.scale.setScalar(0.95 + Math.sin(idleTime * 3.5) * 0.07);
    }

    const showTrail = (dashAnimTimer > 0) || ((isMoving && !isMounted) && (trailEnabled || wingsGroup.visible));
    for (let i = 0; i < backParticles.length; i++) {
      const bp = backParticles[i];
      if (!showTrail && bp.life >= bp.maxLife) {
        bp.mesh.visible = false;
        continue;
      }
      bp.life += safeDt;
      if (bp.life >= bp.maxLife) {
        if (showTrail) {
          bp.life = 0;
          bp.mesh.position.set((Math.random() - 0.5) * 0.32, 0.72 + Math.random() * 0.45, -0.22);
          bp.mesh.visible = true;
        } else {
          bp.mesh.visible = false;
        }
      } else {
        bp.mesh.visible = true;
        bp.mesh.position.x += bp.vx * safeDt;
        bp.mesh.position.y += bp.vy * safeDt;
        bp.mesh.position.z += bp.vz * safeDt;
        bp.mesh.rotation.y += safeDt * 4;
        bp.mesh.scale.setScalar(Math.max(0.01, 1 - bp.life / bp.maxLife));
      }
    }
  }

  function dispose() {
    disposed = true;
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    loaderRingGeo.dispose();
    loaderRingMat.dispose();
    groundAuraGeo.dispose();
    groundAuraMat.dispose();
    dashRingGeo.dispose();
    dashRingMat.dispose();
    wingGeo.dispose();
    wingMatCore.dispose();
    wingMatOuter.dispose();
    haloMesh.geometry.dispose();
    haloMat.dispose();
    backHaloMesh.geometry.dispose();
    backHaloMat.dispose();
    crownBase.geometry.dispose();
    crownMat.dispose();
    particleGeo.dispose();
    particleMat.dispose();
    clonedMaterials.forEach(({ mat }) => mat.dispose());
  }

  function getHeadWorldPosition(outVec) {
    const v = outVec || new THREE.Vector3();
    if (headBone && modelRoot) {
      mesh.updateMatrixWorld(true);
      headBone.getWorldPosition(v);
      return v;
    }
    v.set(0, 1.56, 0);
    return v;
  }

  return {
    mesh,
    isLoaded: () => Boolean(modelRoot && clonedMaterials.length > 0),
    getHeadWorldPosition,
    setCharacterClass,
    setGender,
    applySkin,
    applyWing,
    setAimYawOffset,
    getArrowOrigin,
    triggerAttack,
    triggerDash,
    triggerHit,
    triggerDeath,
    resetDeath,
    update,
    dispose,
  };
}

function ajusteAsaG(g, classe, infernal) {
  const original = g.updateMatrixWorld;
  g.updateMatrixWorld = function (force) {
    const v = window.ASA_G && window.ASA_G.borboleta;
    const h = infernal();
    if (classe() !== 'warrior' || (h && h.visible) || !v) return original.call(this, force);
    window.ASA_G_ATIVA = Date.now();
    const p = this.position.clone(), q = this.quaternion.clone();
    this.position.x += v.x; this.position.y += v.y; this.position.z += v.z;
    this.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.giro * Math.PI / 180));
    original.call(this, true);
    this.position.copy(p); this.quaternion.copy(q);
  };
}

(function painelAsa() {
  try { window.ASA_G = JSON.parse(localStorage.getItem('asa_g4')) || {}; } catch (e) { window.ASA_G = {}; }
  for (const k of ['borboleta', 'outras']) window.ASA_G[k] = window.ASA_G[k] || { giro: -25, x: 0.04, y: 0.04, z: -0.06 };
  if (!/[?&]asa=1/.test(location.search)) return;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:6px;bottom:6px;width:230px;background:rgba(0,0,0,.88);color:#fff;font:12px sans-serif;padding:8px;border-radius:8px;z-index:99999;touch-action:none';
  box.innerHTML = '<div class="st"></div><select style="width:100%"><option>borboleta</option><option>outras</option></select>' +
    [['giro', 'Giro', 180, 5], ['x', 'Lado', 0.8, 0.02], ['y', 'Altura', 0.8, 0.02], ['z', 'Frente/trás', 0.8, 0.02]]
      .map(([k, n, m, s]) => '<div>' + n + ': <b></b><input data-k="' + k + '" type="range" min="-' + m + '" max="' + m + '" step="' + s + '" style="width:100%"></div>').join('');
  document.body.appendChild(box);
  const sel = box.querySelector('select');
  const mostrar = () => box.querySelectorAll('input').forEach(i => { i.value = window.ASA_G[sel.value][i.dataset.k]; i.previousElementSibling.textContent = i.value; });
  box.addEventListener('input', e => {
    const k = e.target.dataset.k;
    if (k) {
      window.ASA_G[sel.value][k] = Number(e.target.value);
      e.target.previousElementSibling.textContent = e.target.value;
      try { localStorage.setItem('asa_g4', JSON.stringify(window.ASA_G)); } catch (err) {}
    } else mostrar();
  });
  setInterval(() => { box.querySelector('.st').textContent = Date.now() - (window.ASA_G_ATIVA || 0) < 1500 ? 'ASA CONECTADA' : 'sem asa conectada'; }, 700);
  mostrar();
})();
