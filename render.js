/* ============================================================
   RENDER.JS — Renderização 2D, 3D, Câmera, Partículas, HUD
   Parte 3/5 do game.js dividido
   ============================================================ */

/* ---------- IMPORTS ---------- */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createArcher, createArrow3DModel, createGreatSword3DModel } from './archer.js?v=85';
import { createArcherMobileController } from './archerMobileController.js';

/* ---------- CANVAS / LAYOUT ---------- */
const canvas = document.getElementById('c');
const ctx2d = canvas.getContext('2d');
let W = 0, H = 0, isRotated = false, _chatPortraitMode = false;

function layout() {
const vv = window.visualViewport;
const vw = Math.round((vv ? vv.width : 0) || document.documentElement.clientWidth || window.innerWidth);
const vh = Math.round((vv ? vv.height : 0) || document.documentElement.clientHeight || window.innerHeight);
const vtop = Math.round(vv ? vv.offsetTop : 0);
const vleft = Math.round(vv ? vv.offsetLeft : 0);
const g = document.getElementById('game');
const activeEl = document.activeElement;
const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
if (!isTyping) {
isRotated = vh > vw;
}
if (isRotated) {
W = vh; H = vw;
g.style.position = 'fixed'; g.style.top = vtop + 'px'; g.style.left = (vleft + vw) + 'px';
g.style.width = vh + 'px'; g.style.height = vw + 'px';
g.style.transform = 'rotate(90deg)';
} else {
W = vw; H = vh;
g.style.position = 'fixed'; g.style.top = vtop + 'px'; g.style.left = vleft + 'px';
g.style.width = vw + 'px'; g.style.height = vh + 'px';
g.style.transform = '';
}
canvas.width = W; canvas.height = H;
if (typeof syncArcher3DRendererSize === 'function') syncArcher3DRendererSize();
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 150));
if (window.visualViewport) {
window.visualViewport.addEventListener('resize', () => layout());
}
layout();

function tryFullscreen(){
const el = document.documentElement;
const rq = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
if(rq){ try { rq.call(el, {navigationUI:'hide'}).catch(()=>{}); } catch(e){} }
try { if(screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); } catch(e){}
}
tryFullscreen();

/* ---------- OVERLAY 3D DO ARQUEIRO (THREE.JS) ---------- */
const archer3d = {
canvas: document.getElementById('c3d'),
renderer: null,
scene: null,
camera: null,
archer: null,
controller: null,
ready: false,
failed: false,
isMoving: false,
ppu: 44,
camY: 14,
camZ: 11,
arrows: [],
effects: [],
arrowGeo: null,
arrowTipGeo: null,
arrowFinGeo: null,
arrowAuraGeo: null,
arrowMatBasic: null,
arrowMatMulti: null,
arrowTipMat: null,
arrowAuraBasic: null,
arrowAuraMulti: null,
attackAimAng: 0,
attackAimTimer: 0,
_prevHitFlash: 0,
remoteActors: new Map(),
campaignGroup: null,
campaignTreeMeshes: [],
campaignLeaves: [],
campaignTrapMeshes: [],
campaignReady: false,
campaignTime: 0,
};

function initArcher3D() {
if (archer3d.ready || archer3d.failed || !archer3d.canvas) return;
try {
const renderer = new THREE.WebGLRenderer({
canvas: archer3d.canvas,
alpha: true,
antialias: true,
powerPreference: 'high-performance',
});
renderer.setPixelRatio(archer3d._lowPerfMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
const scene = new THREE.Scene();
const hemi = new THREE.HemisphereLight(0xeef6ff, 0x1e291e, 1.35);
scene.add(hemi);
const keyLight = new THREE.DirectionalLight(0xfff3d6, 1.85);
keyLight.position.set(7, 15, 9);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
rimLight.position.set(-8, 8, -7);
scene.add(rimLight);
const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
camera.position.set(0, archer3d.camY, archer3d.camZ);
camera.lookAt(0, 0, 0);
const initBattleCls = (typeof save !== 'undefined' && save && (save.cls === 'warrior' || save.cls === 'mage')) ? save.cls : 'archer';
const archer = createArcher({ characterClass: initBattleCls });
archer.mesh.scale.setScalar(0.86);
scene.add(archer.mesh);
const controller = createArcherMobileController(archer, scene, { moveSpeed: 6, arrowSpeed: 22 });
archer3d.renderer = renderer;
archer3d.scene = scene;
archer3d.camera = camera;
archer3d.archer = archer;
archer3d.controller = controller;
archer3d.arrowGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.88, 6);
archer3d.arrowTipGeo = new THREE.ConeGeometry(0.068, 0.24, 6);
archer3d.arrowFinGeo = new THREE.BoxGeometry(0.11, 0.16, 0.014);
archer3d.arrowAuraGeo = new THREE.CylinderGeometry(0.055, 0.025, 0.85, 6);
archer3d.arrowMatBasic = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.75 });
archer3d.arrowMatMulti = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.9 });
archer3d.arrowTipMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.8, metalness: 0.7, roughness: 0.2 });
archer3d.arrowAuraBasic = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false });
archer3d.arrowAuraMulti = new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
archer3d.ready = true;
if (typeof SKILL_GLB_FILES !== 'undefined') Object.values(SKILL_GLB_FILES).forEach((u) => { if (u) requestCampaignGLB(u); });
if (typeof requestCampaignGLB === 'function') {
requestCampaignGLB('./assets/mobs%20e%20chefes/mob_guerreiro_sombrio.glb');
requestCampaignGLB('./assets/mobs%20e%20chefes/mob_atirador_arcano.glb');
}
syncArcher3DRendererSize();
} catch (err) {
console.warn('3D Archer fallback to 2D:', err);
archer3d.failed = true;
if (archer3d.canvas) archer3d.canvas.style.display = 'none';
}
}

function syncArcher3DRendererSize() {
if (!archer3d.ready || !archer3d.renderer || !archer3d.camera || !W || !H) return;
archer3d.renderer.setPixelRatio(archer3d._lowPerfMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
archer3d.renderer.setSize(W, H, false);
const hw = (W * 0.5) / archer3d.ppu;
const hh = (H * 0.5) / archer3d.ppu;
archer3d.camera.left = -hw;
archer3d.camera.right = hw;
archer3d.camera.top = hh;
archer3d.camera.bottom = -hh;
archer3d.camera.updateProjectionMatrix();
}

function is3DHeroClass(cls) {
return cls === 'archer' || cls === 'warrior' || cls === 'mage';
}

function shouldUseArcher3D(p) {
return !!(
p &&
is3DHeroClass(p.cls) &&
(p.hp > 0 || state.playerDying) &&
state.gameStarted &&
!state.gameOver &&
!archer3d.failed
);
}

function shouldRenderCampaign3D() {
return !!(
state.gameStarted &&
!state.gameOver &&
state.mode !== 'sanctuary' &&
!archer3d.failed
);
}

/* ---------- CAMPANHA 3D (ÁRVORES, ARMADILHAS, INIMIGOS) ---------- */
const CAMPAIGN_TREES = [
{ x: -320, y: -240, scale: 1.05, r: 24 },
{ x:  360, y: -260, scale: 0.95, r: 22 },
{ x: -410, y:  290, scale: 1.15, r: 26 },
{ x:  340, y:  310, scale: 1.00, r: 23 },
{ x: -780, y: -520, scale: 1.20, r: 28 },
{ x:  760, y: -560, scale: 1.10, r: 25 },
{ x: -820, y:  620, scale: 1.08, r: 25 },
{ x:  810, y:  590, scale: 1.18, r: 27 },
{ x:    0, y: -640, scale: 1.12, r: 26 },
{ x:  -40, y:  680, scale: 1.05, r: 24 },
{ x: -1250, y: -120, scale: 1.22, r: 28 },
{ x:  1240, y:  140, scale: 1.15, r: 26 },
{ x: -1320, y: -1150, scale: 1.18, r: 27 },
{ x:  1300, y: -1180, scale: 1.10, r: 25 },
{ x: -1280, y:  1220, scale: 1.14, r: 26 },
{ x:  1320, y:  1200, scale: 1.20, r: 28 },
];

function resolveCampaignTreeCollisions(entity) {
if (!entity || state.mode !== 'campaign') return;
for (let i = 0; i < CAMPAIGN_TREES.length; i++) {
const tr = CAMPAIGN_TREES[i];
const dx = entity.x - tr.x;
const dy = entity.y - tr.y;
const minD = tr.r + (entity.r || 20);
const d2 = dx * dx + dy * dy;
if (d2 < minD * minD) {
const d = Math.sqrt(d2) || 0.001;
const nx = dx / d;
const ny = dy / d;
entity.x = tr.x + nx * minD;
entity.y = tr.y + ny * minD;
}
}
}

function createCampaignBarkTex() {
const c = document.createElement('canvas');
c.width = 128; c.height = 128;
const x = c.getContext('2d');
x.fillStyle = '#4a3525';
x.fillRect(0, 0, 128, 128);
for (let i = 0; i < 160; i++) {
const px = Math.random() * 128;
const py = Math.random() * 128;
const w = 1 + Math.random() * 3;
const h = 10 + Math.random() * 26;
x.fillStyle = Math.random() > 0.5 ? 'rgba(30,20,12,0.45)' : 'rgba(110,82,58,0.28)';
x.fillRect(px, py, w, h);
}
const tex = new THREE.CanvasTexture(c);
tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
tex.colorSpace = THREE.SRGBColorSpace;
return tex;
}

function createCampaignLeafTex() {
const c = document.createElement('canvas');
c.width = 64; c.height = 64;
const x = c.getContext('2d');
x.clearRect(0, 0, 64, 64);
x.fillStyle = '#739e45';
x.beginPath();
x.ellipse(32, 32, 22, 10, 0.25, 0, Math.PI * 2);
x.fill();
x.strokeStyle = '#4d6e2a';
x.lineWidth = 2;
x.beginPath();
x.moveTo(12, 28); x.lineTo(52, 36);
x.stroke();
const tex = new THREE.CanvasTexture(c);
tex.colorSpace = THREE.SRGBColorSpace;
return tex;
}

function buildCampaignTree3D(scale, barkMat, leafMats) {
const grp = new THREE.Group();
const shadow = new THREE.Mesh(
new THREE.CircleGeometry(1.15 * scale, 20),
new THREE.MeshBasicMaterial({ color: 0x071006, transparent: true, opacity: 0.36, depthWrite: false })
);
shadow.rotation.x = -Math.PI * 0.5;
shadow.position.y = 0.02;
grp.add(shadow);
const trunkH = 2.6 * scale;
const trunk = new THREE.Mesh(
new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, trunkH, 10),
barkMat
);
trunk.position.y = trunkH * 0.5;
grp.add(trunk);
for (let r = 0; r < 4; r++) {
const ang = (r / 4) * Math.PI * 2 + 0.3;
const root = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.14 * scale, 0.7 * scale, 6), barkMat);
root.position.set(Math.cos(ang) * 0.26 * scale, 0.22 * scale, Math.sin(ang) * 0.26 * scale);
root.rotation.z = -Math.cos(ang) * 0.55;
root.rotation.x = Math.sin(ang) * 0.55;
grp.add(root);
}
const canopy = new THREE.Group();
canopy.position.y = trunkH * 0.92;
const clusters = [
{ x: 0, y: 0.45, z: 0, rad: 1.05, m: 0 },
{ x: -0.62, y: 0.12, z: 0.25, rad: 0.78, m: 1 },
{ x: 0.65, y: 0.18, z: -0.22, rad: 0.80, m: 2 },
{ x: 0.08, y: 0.22, z: 0.62, rad: 0.72, m: 1 },
];
for (const cl of clusters) {
const geo = new THREE.IcosahedronGeometry(cl.rad * scale, 1);
const pos = geo.attributes.position;
for (let i = 0; i < pos.count; i++) {
const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
const n = 0.86 + 0.24 * Math.sin(vx * 5.1 + vy * 3.7 + vz * 4.3);
pos.setXYZ(i, vx * n, vy * n * 0.82, vz * n);
}
geo.computeVertexNormals();
const mesh = new THREE.Mesh(geo, leafMats[cl.m % leafMats.length]);
mesh.position.set(cl.x * scale, cl.y * scale, cl.z * scale);
canopy.add(mesh);
}
grp.add(canopy);
grp.userData.canopy = canopy;
return grp;
}

function buildSpinningTrap3D() {
const grp = new THREE.Group();
const baseMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.75, roughness: 0.35 });
const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.88, roughness: 0.22 });
const coreMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.35, roughness: 0.3 });
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 8, 28), baseMat);
ring.rotation.x = Math.PI * 0.5;
ring.position.y = 0.08;
grp.add(ring);
const rotor = new THREE.Group();
rotor.position.y = 0.22;
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 12), baseMat);
rotor.add(hub);
const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), coreMat);
core.position.y = 0.14;
rotor.add(core);
for (let i = 0; i < 4; i++) {
const arm = new THREE.Group();
arm.rotation.y = (i / 4) * Math.PI * 2;
const blade = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.22), bladeMat);
blade.position.x = 0.48;
blade.rotation.y = 0.18;
const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), bladeMat);
tip.rotation.z = -Math.PI * 0.5;
tip.position.set(0.98, 0, 0.04);
arm.add(blade, tip);
rotor.add(arm);
}
grp.add(rotor);
grp.userData.rotor = rotor;
return grp;
}

function initCampaign3D() {
if (archer3d.campaignReady || !archer3d.scene) return;
const grp = new THREE.Group();
const barkMat = new THREE.MeshStandardMaterial({ map: createCampaignBarkTex(), roughness: 0.92, metalness: 0.02 });
const leafMats = [
new THREE.MeshStandardMaterial({ color: 0x2f5a28, roughness: 0.82 }),
new THREE.MeshStandardMaterial({ color: 0x3b6e32, roughness: 0.80 }),
new THREE.MeshStandardMaterial({ color: 0x24471e, roughness: 0.85 }),
];
archer3d.campaignTreeMeshes = CAMPAIGN_TREES.map((t, idx) => {
const mesh = buildCampaignTree3D(t.scale, barkMat, leafMats);
mesh.userData.seed = idx * 1.37;
grp.add(mesh);
return mesh;
});
const leafTex = createCampaignLeafTex();
const flyLeafGeo = new THREE.PlaneGeometry(0.24, 0.14);
const flyLeafColors = [0x84a946, 0xa3b84c, 0x6c8f3b, 0xc29b48];
const flyLeafMats = flyLeafColors.map((col) => new THREE.MeshBasicMaterial({
map: leafTex,
color: col,
transparent: true,
alphaTest: 0.2,
side: THREE.DoubleSide,
depthWrite: false,
}));
archer3d.campaignLeaves = [];
for (let i = 0; i < 42; i++) {
const m = new THREE.Mesh(flyLeafGeo, flyLeafMats[i % flyLeafMats.length]);
const lx = (Math.random() - 0.5) * 26;
const ly = 0.5 + Math.random() * 3.8;
const lz = (Math.random() - 0.5) * 20;
m.position.set(lx, ly, lz);
grp.add(m);
archer3d.campaignLeaves.push({
mesh: m,
ox: lx, oy: ly, oz: lz,
vx: 0.8 + Math.random() * 1.1,
vz: 0.25 + Math.random() * 0.55,
phase: Math.random() * Math.PI * 2,
spin: 1.5 + Math.random() * 2.5,
});
}
archer3d.campaignTrapMeshes = [];
archer3d.campaignGroup = grp;
archer3d.scene.add(grp);
archer3d.campaignReady = true;
}

/* ---------- CARREGAMENTO DE MODELOS GLB (BOSSES E MOB) ---------- */
const CAMPAIGN_BOSS_LIST = [
{ slug: 'boss_01_tita_obsidiana',      name: 'Titã de Obsidiana',        walk: 'stomp', ability: 'seismic_hybrid', homing: 1.75 },
{ slug: 'boss_02_senhor_ossos',        name: 'Senhor dos Ossos',         walk: 'hover', ability: 'homing_volley',  homing: 2.05 },
{ slug: 'boss_03_demonio_abissal',     name: 'Demônio Abissal',          walk: 'prowl', ability: 'charge_cleave',  homing: 0.0  },
{ slug: 'boss_04_colosso_ferro',       name: 'Colosso de Ferro Sangrento',walk:'stomp', ability: 'shockwave_slam', homing: 0.0  },
{ slug: 'boss_05_arcanjo_caido',       name: 'Arcanjo Caído',            walk: 'hover', ability: 'feather_homing', homing: 1.95 },
{ slug: 'boss_06_lich_necrotico',      name: 'Lich Necrótico',           walk: 'hover', ability: 'homing_volley',  homing: 2.15 },
{ slug: 'boss_07_fera_carniceira',     name: 'Fera Carniceira',          walk: 'prowl', ability: 'feral_lunge',    homing: 0.0  },
{ slug: 'boss_08_golem_magma',         name: 'Golem de Magma',           walk: 'stomp', ability: 'magma_eruption', homing: 1.80 },
{ slug: 'boss_09_espectro_vazio',      name: 'Espectro do Vazio',        walk: 'hover', ability: 'void_homing',    homing: 2.20 },
{ slug: 'boss_10_senhor_peste',        name: 'Senhor da Peste',          walk: 'march', ability: 'plague_homing',  homing: 1.95 },
{ slug: 'boss_11_cavaleiro_maldito',   name: 'Cavaleiro Maldito',        walk: 'march', ability: 'cursed_dash',    homing: 0.0  },
{ slug: 'boss_12_behemoth_glacial',    name: 'Behemoth Glacial',         walk: 'stomp', ability: 'frost_burst',    homing: 1.80 },
{ slug: 'boss_13_rei_escorpiao',       name: 'Rei Escorpião Sombrio',    walk: 'prowl', ability: 'venom_rush',     homing: 0.0  },
{ slug: 'boss_14_inquisidor_sangue',   name: 'Inquisidor de Sangue',     walk: 'march', ability: 'blood_homing',   homing: 2.10 },
{ slug: 'boss_15_kraken_terrestre',    name: 'Devastador Abissal',       walk: 'march', ability: 'abyss_slam',     homing: 1.85 },
{ slug: 'boss_16_arquidemonio_cinzas', name: 'Arquidemônio das Cinzas',  walk: 'prowl', ability: 'ash_nova',       homing: 1.95 },
{ slug: 'boss_17_colosso_runico',      name: 'Colosso Rúnico',           walk: 'stomp', ability: 'rune_homing',    homing: 2.05 },
{ slug: 'boss_18_ceifador_almas',      name: 'Ceifador de Almas',        walk: 'hover', ability: 'soul_homing',    homing: 2.25 },
{ slug: 'boss_19_dragao_humanoide',    name: 'Senhor Dracônico',         walk: 'prowl', ability: 'dragon_breath',  homing: 1.90 },
{ slug: 'boss_20_imperador_caos',      name: 'Imperador do Caos',        walk: 'march', ability: 'chaos_storm',    homing: 2.25 },
];

const _campaignDraco = new DRACOLoader();
_campaignDraco.setDecoderPath('https://unpkg.com/three@0.170.0/examples/jsm/libs/draco/gltf/');
_campaignDraco.setDecoderConfig({ type: 'js' });
const _campaignGltfLoader = new GLTFLoader();
_campaignGltfLoader.setDRACOLoader(_campaignDraco);
if (MeshoptDecoder) _campaignGltfLoader.setMeshoptDecoder(MeshoptDecoder);

const campaignGLB = {
loader: _campaignGltfLoader,
cache: new Map(),
loading: new Set(),
promises: new Map(),
instances: new Map(),
};

function preloadCampaignGLB(url) {
if (!url) return Promise.resolve(null);
if (campaignGLB.cache.has(url)) return Promise.resolve(campaignGLB.cache.get(url));
if (campaignGLB.promises.has(url)) return campaignGLB.promises.get(url);
campaignGLB.loading.add(url);
const p = new Promise((resolve) => {
campaignGLB.loader.load(
url,
(gltf) => {
campaignGLB.loading.delete(url);
campaignGLB.cache.set(url, gltf);
resolve(gltf);
},
undefined,
(err) => {
console.warn('[CampaignGLB] Erro ao carregar:', url, err);
if (url && url.indexOf('/skills/') !== -1 && typeof toast === 'function') {
toast('Erro ao carregar 3D: ' + url.split('/').pop(), '#ff6b6b');
}
campaignGLB.loading.delete(url);
campaignGLB.promises.delete(url);
resolve(null);
}
);
});
campaignGLB.promises.set(url, p);
return p;
}

function requestCampaignGLB(url) {
preloadCampaignGLB(url);
}

function getCampaignEnemyGLBUrl(e) {
if (!e) return null;
const base = './assets/mobs%20e%20chefes';
if (e.type === 'boss' && e.bossSpec) {
return `${base}/${e.bossSpec.slug}.glb`;
}
if (e.ranged) {
return `${base}/mob_atirador_arcano.glb`;
}
return `${base}/mob_guerreiro_sombrio.glb`;
}

function syncCampaignEnemies3D(dt, shakeX = 0, shakeY = 0) {
const grp = (state.mode === 'campaign' && archer3d.campaignGroup) ? archer3d.campaignGroup : archer3d.scene;
if (!grp) return;
const activeSet = new Set();
const enemies = state.enemies || [];
for (let i = 0; i < enemies.length; i++) {
const e = enemies[i];
if (!e || e.hp <= 0 || e.isDuelRival || e.isBrawlHero || e.isDungeonAlly) continue;
const url = getCampaignEnemyGLBUrl(e);
if (!url) continue;
if (!e._uid3d) e._uid3d = 'ce_' + Math.random().toString(36).slice(2) + '_' + i;
activeSet.add(e._uid3d);
let rec = campaignGLB.instances.get(e._uid3d);
if (!rec) {
requestCampaignGLB(url);
const gltf = campaignGLB.cache.get(url);
if (gltf && gltf.scene) {
const mesh = gltf.scene.clone(true);
const baseScale = e.type === 'boss' ? 0.92 : 0.78;
mesh.scale.multiplyScalar(baseScale);
const mixer = new THREE.AnimationMixer(mesh);
const idleClip = gltf.animations && gltf.animations.find(a => a.name === 'Idle');
const atkClip = gltf.animations && gltf.animations.find(a => a.name === 'Attack');
const idleAct = idleClip ? mixer.clipAction(idleClip) : null;
const atkAct = atkClip ? mixer.clipAction(atkClip) : null;
if (idleAct) idleAct.play();
if (atkAct) { atkAct.loop = THREE.LoopOnce; atkAct.clampWhenFinished = true; }
grp.add(mesh);
rec = { mesh, mixer, idleAct, atkAct, url };
campaignGLB.instances.set(e._uid3d, rec);
e._hasGLB3D = true;
}
}
if (rec) {
e._hasGLB3D = true;
const { wx, wz } = world2Dto3D(e.x + shakeX, e.y + shakeY);
const hoverY = (e.walkStyle === 'hover') ? (0.22 + Math.sin((state.time || 0) * 3.2 + (e.x * 0.02)) * 0.14) : 0;
rec.mesh.position.set(wx, hoverY, wz);
rec.mesh.rotation.y = Math.PI * 0.5 - (e.facing || 0);
if (e._triggerAtk3D) {
e._triggerAtk3D = false;
if (rec.atkAct) {
rec.atkAct.reset();
rec.atkAct.play();
}
}
if (dt > 0 && rec.mixer) rec.mixer.update(dt);
}
}
campaignGLB.instances.forEach((rec, key) => {
if (!activeSet.has(key)) {
if (rec.mesh && rec.mesh.parent) rec.mesh.parent.remove(rec.mesh);
campaignGLB.instances.delete(key);
}
});
}

function dispose3DObjectMaterials(obj) {
if (!obj) return;
obj.traverse((ch) => {
if (ch.material) {
if (Array.isArray(ch.material)) ch.material.forEach((m) => m && m.dispose && m.dispose());
else if (ch.material.dispose) ch.material.dispose();
}
});
}

function clearBattle3DScene() {
state._phaseSeq = (state._phaseSeq || 0) + 1;
campaignGLB.instances.forEach((rec) => {
if (rec && rec.mesh && rec.mesh.parent) rec.mesh.parent.remove(rec.mesh);
});
campaignGLB.instances.clear();
for (let i = activeSkillVFX3D.length - 1; i >= 0; i--) {
const fx = activeSkillVFX3D[i];
if (fx && fx.mesh && fx.mesh.parent) fx.mesh.parent.remove(fx.mesh);
}
activeSkillVFX3D.length = 0;
if (archer3d.arrows && archer3d.arrows.length > 0) {
for (let i = archer3d.arrows.length - 1; i >= 0; i--) {
const a = archer3d.arrows[i];
if (a && a.mesh && a.mesh.parent) a.mesh.parent.remove(a.mesh);
}
archer3d.arrows.length = 0;
}
if (archer3d.effects && archer3d.effects.length > 0) {
for (let i = archer3d.effects.length - 1; i >= 0; i--) {
const fx = archer3d.effects[i];
if (fx && fx.mesh) {
if (fx.mesh.parent) fx.mesh.parent.remove(fx.mesh);
dispose3DObjectMaterials(fx.mesh);
}
}
archer3d.effects.length = 0;
}
if (Array.isArray(archer3d.campaignTrapMeshes)) {
for (let i = 0; i < archer3d.campaignTrapMeshes.length; i++) {
if (archer3d.campaignTrapMeshes[i]) archer3d.campaignTrapMeshes[i].visible = false;
}
}
if (archer3d.campaignGroup) archer3d.campaignGroup.visible = false;
if (Array.isArray(state.projectiles)) {
for (let i = 0; i < state.projectiles.length; i++) removeProjectile3DMesh(state.projectiles[i]);
}
if (archer3d.remoteActors && archer3d.remoteActors.size > 0) {
archer3d.remoteActors.forEach((rec) => {
if (rec && rec.inst) {
if (rec.inst.mesh && rec.inst.mesh.parent) rec.inst.mesh.parent.remove(rec.inst.mesh);
if (typeof rec.inst.dispose === 'function') rec.inst.dispose();
}
});
archer3d.remoteActors.clear();
}
}

/* ---------- SKILL VFX 3D ---------- */
const SKILL_GLB_FILES = {
basic:  null,
aoe:    null,
rain:   null,
shield: null,
wbasic: null,
wshield:null,
wpull:  null,
wult:   null,
mbasic: null,
mfire:  null,
mnova:  null,
mmeteor:null,
};

const activeSkillVFX3D = [];

function spawnSkillVFX3D(kind, x2d, y2d, ang = 0, duration = 0.55, scale = 1.0, followEntity = null) {
if (!archer3d.ready && !archer3d.failed) initArcher3D();
if (!archer3d.ready || !archer3d.scene || archer3d.failed) return;
const url = SKILL_GLB_FILES[kind];
if (!url) return;
requestCampaignGLB(url);
activeSkillVFX3D.push({
url, mesh: null, mixer: null, ang, scale: scale * 1.35,
life: duration, maxLife: duration,
x: x2d, y: y2d, followEntity,
});
}

function updateSkillVFX3D(dt, shakeX = 0, shakeY = 0) {
if (!archer3d.ready || !archer3d.scene) return;
for (let i = activeSkillVFX3D.length - 1; i >= 0; i--) {
const fx = activeSkillVFX3D[i];
if (!fx.mesh) {
const gltf = campaignGLB.cache.get(fx.url);
if (gltf && gltf.scene) {
const clone = SkeletonUtils.clone(gltf.scene);
clone.traverse((o) => {
if (o.isMesh || o.isSkinnedMesh || o.isPoints || o.isLine) o.frustumCulled = false;
if (o.isMesh && o.material && o.name && o.name.startsWith('Additive')) {
const mats = Array.isArray(o.material) ? o.material : [o.material];
o.material = mats.map((m) => {
const cm = m.clone();
cm.transparent = true;
cm.blending = THREE.AdditiveBlending;
cm.depthWrite = false;
cm.side = THREE.DoubleSide;
cm.emissiveIntensity = 1.65;
return cm;
});
if (!Array.isArray(o.material) || o.material.length === 1) o.material = o.material[0];
}
});
let mesh = clone;
if (fx.url && fx.url.indexOf('spell_glyph.glb') !== -1) {
clone.updateMatrixWorld(true);
const mbox = new THREE.Box3();
clone.traverse((o) => {
if ((o.isMesh || o.isSkinnedMesh || o.isPoints) && o.geometry) {
mbox.expandByObject(o);
}
});
const msize = new THREE.Vector3();
const mcenter = new THREE.Vector3();
if (!mbox.isEmpty()) {
mbox.getSize(msize);
mbox.getCenter(mcenter);
}
const maxXZ = Math.max(msize.x, msize.z, msize.y, 0.01);
const normS = (3.4 * fx.scale) / maxXZ;
clone.traverse((o) => {
if (o.isMesh && o.material) {
const mats = Array.isArray(o.material) ? o.material : [o.material];
mats.forEach((m) => { m.side = THREE.DoubleSide; });
}
});
const wrap = new THREE.Group();
clone.scale.setScalar(normS);
clone.position.set(-mcenter.x * normS, -mbox.min.y * normS, -mcenter.z * normS);
wrap.add(clone);
wrap.add(new THREE.PointLight(0xffb703, 2.2, 5.5));
mesh = wrap;
fx.groundY = 0.25;
} else {
mesh.scale.multiplyScalar(fx.scale);
}
mesh.rotation.y = Math.PI * 0.5 - fx.ang;
const mixer = new THREE.AnimationMixer(clone);
if (gltf.animations && gltf.animations.length > 0) {
for (let ai = 0; ai < gltf.animations.length; ai++) {
const act = mixer.clipAction(gltf.animations[ai]);
act.setLoop(THREE.LoopRepeat, Infinity);
act.play();
}
}
archer3d.scene.add(mesh);
fx.mesh = mesh;
fx.mixer = mixer;
}
}
if (dt > 0) {
fx.life -= dt;
if (fx.mixer) fx.mixer.update(dt);
}
if (fx.life <= 0) {
if (fx.mesh) archer3d.scene.remove(fx.mesh);
activeSkillVFX3D.splice(i, 1);
continue;
}
if (fx.mesh) {
const tx = fx.followEntity ? fx.followEntity.x : fx.x;
const ty = fx.followEntity ? fx.followEntity.y : fx.y;
const { wx, wz } = world2Dto3D(tx + shakeX, ty + shakeY);
fx.mesh.position.set(wx, typeof fx.groundY === 'number' ? fx.groundY : 0.18, wz);
}
}
}

function updateCampaign3D(dt, shakeX = 0, shakeY = 0) {
if (!archer3d.ready || !archer3d.scene) return;
if (!archer3d.campaignReady) initCampaign3D();
const grp = archer3d.campaignGroup;
if (!grp) return;
const visible = shouldRenderCampaign3D();
grp.visible = visible;
if (!visible) return;
archer3d.campaignTime += dt;
const tNow = archer3d.campaignTime;
for (let i = 0; i < CAMPAIGN_TREES.length; i++) {
const tr = CAMPAIGN_TREES[i];
const mesh = archer3d.campaignTreeMeshes[i];
if (!mesh) continue;
const { wx, wz } = world2Dto3D(tr.x + shakeX, tr.y + shakeY);
mesh.position.set(wx, 0, wz);
const canopy = mesh.userData.canopy;
if (canopy) {
canopy.rotation.z = Math.sin(tNow * 1.35 + mesh.userData.seed) * 0.035;
canopy.rotation.x = Math.cos(tNow * 1.05 + mesh.userData.seed) * 0.025;
}
}
for (let i = 0; i < archer3d.campaignLeaves.length; i++) {
const lf = archer3d.campaignLeaves[i];
lf.ox += lf.vx * dt;
lf.oz += lf.vz * dt;
if (lf.ox > 14) lf.ox = -14;
if (lf.oz > 11) lf.oz = -11;
const flutter = Math.sin(tNow * 2.4 + lf.phase);
lf.mesh.position.set(lf.ox, lf.oy + flutter * 0.35, lf.oz);
lf.mesh.rotation.set(tNow * lf.spin, tNow * lf.spin * 0.7, flutter * 0.8);
}
syncCampaignEnemies3D(dt, shakeX, shakeY);
const traps = (state.traps || []).filter(tr => tr.isSpinningTrap);
while (archer3d.campaignTrapMeshes.length < traps.length) {
const tm = buildSpinningTrap3D();
grp.add(tm);
archer3d.campaignTrapMeshes.push(tm);
}
for (let i = 0; i < archer3d.campaignTrapMeshes.length; i++) {
const tm = archer3d.campaignTrapMeshes[i];
if (i < traps.length) {
const tr = traps[i];
tm.visible = true;
const { wx, wz } = world2Dto3D(tr.x + shakeX, tr.y + shakeY);
tm.position.set(wx, 0, wz);
if (tm.userData.rotor) tm.userData.rotor.rotation.y = tr.spinAngle || 0;
} else {
tm.visible = false;
}
}
}

/* ---------- FLECHAS 3D E VFX ---------- */
function build3DArrowGroup(isMulti) {
const grp = new THREE.Group();
const fbArrow = createArrow3DModel(isMulti);
if (fbArrow) {
fbArrow.scale.set(1.85, 1.35, 1.85);
grp.add(fbArrow);
} else {
const shaft = new THREE.Mesh(archer3d.arrowGeo, isMulti ? archer3d.arrowMatMulti : archer3d.arrowMatBasic);
shaft.scale.set(1.6, 1.35, 1.6);
const tip = new THREE.Mesh(archer3d.arrowTipGeo, archer3d.arrowTipMat);
tip.position.y = 0.65;
const finMat = isMulti ? archer3d.arrowMatMulti : archer3d.arrowMatBasic;
const fin1 = new THREE.Mesh(archer3d.arrowFinGeo, finMat);
fin1.position.y = -0.42;
const fin2 = fin1.clone();
fin2.rotation.y = Math.PI / 3;
const fin3 = fin1.clone();
fin3.rotation.y = -Math.PI / 3;
grp.add(shaft, tip, fin1, fin2, fin3);
}
const glowCol = isMulti ? 0x34d399 : 0xfde047;
if (!archer3d._arrowTrailGeo) archer3d._arrowTrailGeo = new THREE.CylinderGeometry(0.025, 0.14, 1.45, 8);
const trailMatKey = isMulti ? '_arrowTrailMatMulti' : '_arrowTrailMatBasic';
if (!archer3d[trailMatKey]) {
archer3d[trailMatKey] = new THREE.MeshBasicMaterial({
color: glowCol,
transparent: true,
opacity: 0.72,
blending: THREE.AdditiveBlending,
depthWrite: false
});
}
const trail = new THREE.Mesh(archer3d._arrowTrailGeo, archer3d[trailMatKey]);
trail.position.y = -0.36;
const tipMatKey = isMulti ? '_arrowTipGlowMulti' : '_arrowTipGlowBasic';
if (!archer3d[tipMatKey]) {
archer3d[tipMatKey] = new THREE.SpriteMaterial({
map: getVfxGlowTex(),
color: isMulti ? 0x6ee7b7 : 0xfef08a,
transparent: true,
opacity: 0.92,
blending: THREE.AdditiveBlending,
depthWrite: false
});
}
const tipGlow = new THREE.Sprite(archer3d[tipMatKey]);
tipGlow.scale.set(0.46, 0.46, 1);
tipGlow.position.y = 0.64;
grp.add(trail, tipGlow);
return grp;
}

let _vfxGlowTex = null;
function getVfxGlowTex() {
if (_vfxGlowTex) return _vfxGlowTex;
const c = document.createElement('canvas');
c.width = 128; c.height = 128;
const ctx = c.getContext('2d');
const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
g.addColorStop(0, 'rgba(255,255,255,1)');
g.addColorStop(0.22, 'rgba(255,255,255,0.85)');
g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
g.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = g;
ctx.fillRect(0, 0, 128, 128);
_vfxGlowTex = new THREE.CanvasTexture(c);
_vfxGlowTex.colorSpace = THREE.SRGBColorSpace;
return _vfxGlowTex;
}

const _vfxRuneCache = {};
function getVfxRuneTex(kind) {
if (_vfxRuneCache[kind]) return _vfxRuneCache[kind];
const c = document.createElement('canvas');
c.width = 256; c.height = 256;
const ctx = c.getContext('2d');
const isRain = kind === 'rain';
const mainCol = isRain ? '#34d399' : '#fb923c';
const hiCol = isRain ? '#a7f3d0' : '#fde047';
const bg = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
bg.addColorStop(0, isRain ? 'rgba(52,211,153,0.34)' : 'rgba(251,146,60,0.42)');
bg.addColorStop(0.65, isRain ? 'rgba(16,185,129,0.16)' : 'rgba(234,88,12,0.18)');
bg.addColorStop(1, 'rgba(0,0,0,0)');
ctx.fillStyle = bg;
ctx.fillRect(0, 0, 256, 256);
ctx.strokeStyle = hiCol;
ctx.lineWidth = 3.5;
ctx.beginPath(); ctx.arc(128, 128, 114, 0, Math.PI * 2); ctx.stroke();
ctx.strokeStyle = mainCol;
ctx.lineWidth = 2;
ctx.beginPath(); ctx.arc(128, 128, 96, 0, Math.PI * 2); ctx.stroke();
ctx.beginPath(); ctx.arc(128, 128, 62, 0, Math.PI * 2); ctx.stroke();
for (let i = 0; i < 12; i++) {
const a = (i / 12) * Math.PI * 2;
ctx.strokeStyle = i % 2 === 0 ? hiCol : mainCol;
ctx.lineWidth = i % 2 === 0 ? 2.6 : 1.5;
ctx.beginPath();
ctx.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
ctx.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114);
ctx.stroke();
}
const tex = new THREE.CanvasTexture(c);
tex.colorSpace = THREE.SRGBColorSpace;
_vfxRuneCache[kind] = tex;
return tex;
}

function spawn3DSparks(wx, wy, wz, colorHex, count = 10, speed = 3.6, gravity = 8.5, scale = 0.28) {
if (!archer3d.ready || !archer3d.scene) return;
const finalCount = archer3d._lowPerfMode ? Math.max(2, Math.ceil(count * 0.5)) : count;
const tex = getVfxGlowTex();
for (let i = 0; i < finalCount; i++) {
const sp = new THREE.Sprite(
new THREE.SpriteMaterial({
map: tex,
color: i % 3 === 0 ? 0xffffff : colorHex,
transparent: true,
opacity: 0.95,
blending: THREE.AdditiveBlending,
depthWrite: false
})
);
const sc = scale * (0.65 + Math.random() * 0.7);
sp.scale.set(sc, sc, 1);
sp.position.set(wx, wy, wz);
const ang = Math.random() * Math.PI * 2;
const hSpd = speed * (0.45 + Math.random() * 0.75);
const vSpd = speed * (0.35 + Math.random() * 0.85);
const life = 0.24 + Math.random() * 0.24;
archer3d.scene.add(sp);
archer3d.effects.push({
type: 'spark',
mesh: sp,
vx: Math.cos(ang) * hSpd,
vy: vSpd,
vz: Math.sin(ang) * hSpd,
gravity,
baseScale: sc,
life,
maxLife: life
});
}
}

function spawn3DVisualArrow(origin, dir, speed, isMulti) {
if (!archer3d.ready) return;
const mesh = build3DArrowGroup(isMulti);
mesh.position.copy(origin);
mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
archer3d.scene.add(mesh);
archer3d.arrows.push({ mesh, dir: dir.clone().normalize(), speed, life: 0.9 });
}

function world2Dto3D(x2d, y2d) {
const theta = Math.atan2(archer3d.camY, archer3d.camZ);
const sinTheta = Math.sin(theta) || 1;
return {
wx: (x2d - state.camera.x) / archer3d.ppu,
wz: (y2d - state.camera.y) / (archer3d.ppu * sinTheta)
};
}

function spawn3DMuzzleBurst(origin, isMulti) {
if (!archer3d.ready || !archer3d.scene) return;
const col = isMulti ? 0x34d399 : 0xfbbf24;
const flash = new THREE.Sprite(
new THREE.SpriteMaterial({
map: getVfxGlowTex(),
color: col,
transparent: true,
opacity: 0.95,
blending: THREE.AdditiveBlending,
depthWrite: false
})
);
flash.position.copy(origin);
flash.scale.set(isMulti ? 1.1 : 0.72, isMulti ? 1.1 : 0.72, 1);
archer3d.scene.add(flash);
archer3d.effects.push({ type: 'burst', mesh: flash, baseScale: flash.scale.x, grow: 1.5, life: 0.16, maxLife: 0.16 });
spawn3DSparks(origin.x, origin.y, origin.z, col, isMulti ? 8 : 5, 2.8, 5.0, 0.22);
}

function spawn3DTrapVFX(x2d, y2d) {
if (!archer3d.ready || !archer3d.scene) return;
const { wx, wz } = world2Dto3D(x2d, y2d);
const grp = new THREE.Group();
const rune = new THREE.Mesh(
archer3d._trapPlaneGeo || (archer3d._trapPlaneGeo = new THREE.PlaneGeometry(4.2, 4.2)),
new THREE.MeshBasicMaterial({
map: getVfxRuneTex('trap'),
transparent: true,
opacity: 0.92,
side: THREE.DoubleSide,
blending: THREE.AdditiveBlending,
depthWrite: false
})
);
rune.rotation.x = -Math.PI * 0.5;
const core = new THREE.Sprite(
new THREE.SpriteMaterial({
map: getVfxGlowTex(),
color: 0xfb923c,
transparent: true,
opacity: 0.85,
blending: THREE.AdditiveBlending,
depthWrite: false
})
);
core.scale.set(1.9, 1.9, 1);
core.position.y = 0.25;
grp.add(rune, core);
grp.position.set(wx, 0.05, wz);
archer3d.scene.add(grp);
archer3d.effects.push({ type: 'trap', mesh: grp, core, x2d, y2d, tick: 0, life: 8.0, maxLife: 8.0 });
spawn3DSparks(wx, 0.2, wz, 0xfb923c, 12, 3.8, 6.0, 0.34);
}

function spawn3DRainVFX(x2d, y2d) {
if (!archer3d.ready || !archer3d.scene) return;
const { wx, wz } = world2Dto3D(x2d, y2d);
const rune = new THREE.Mesh(
archer3d._rainPlaneGeo || (archer3d._rainPlaneGeo = new THREE.PlaneGeometry(7.6, 7.6)),
new THREE.MeshBasicMaterial({
map: getVfxRuneTex('rain'),
transparent: true,
opacity: 0.88,
side: THREE.DoubleSide,
blending: THREE.AdditiveBlending,
depthWrite: false
})
);
rune.rotation.x = -Math.PI * 0.5;
rune.position.set(wx, 0.06, wz);
archer3d.scene.add(rune);
archer3d.effects.push({ type: 'rain', mesh: rune, x2d, y2d, tick: 0, life: 4.0, maxLife: 4.0 });
}

function spawn3DImpactVFX(x2d, y2d, isMulti) {
if (!archer3d.ready || !archer3d.scene) return;
const { wx, wz } = world2Dto3D(x2d, y2d);
const col = isMulti ? 0x34d399 : 0xfbbf24;
const flash = new THREE.Sprite(
new THREE.SpriteMaterial({
map: getVfxGlowTex(),
color: col,
transparent: true,
opacity: 0.96,
blending: THREE.AdditiveBlending,
depthWrite: false
})
);
flash.position.set(wx, 0.64, wz);
const fScale = isMulti ? 1.45 : 1.05;
flash.scale.set(fScale, fScale, 1);
archer3d.scene.add(flash);
archer3d.effects.push({ type: 'burst', mesh: flash, baseScale: fScale, grow: 1.8, life: 0.16, maxLife: 0.16 });
const wave = new THREE.Mesh(
archer3d._waveRingGeo || (archer3d._waveRingGeo = new THREE.RingGeometry(0.16, 0.32, 20)),
new THREE.MeshBasicMaterial({
color: col,
transparent: true,
opacity: 0.85,
side: THREE.DoubleSide,
blending: THREE.AdditiveBlending,
depthWrite: false
})
);
wave.position.set(wx, 0.22, wz);
wave.rotation.x = -Math.PI * 0.5;
archer3d.scene.add(wave);
archer3d.effects.push({ type: 'shockwave', mesh: wave, life: 0.26, maxLife: 0.26 });
spawn3DSparks(wx, 0.62, wz, col, isMulti ? 12 : 8, isMulti ? 4.4 : 3.4, 9.5, 0.3);
}

function removeProjectile3DMesh(pr) {
if (pr && pr.mesh3d) {
if (archer3d.scene) archer3d.scene.remove(pr.mesh3d);
pr.mesh3d = null;
}
}

function attach3DArrowToProjectile(pr, isMulti) {
if (!pr || !archer3d.ready || !archer3d.scene) return;
const mesh = build3DArrowGroup(isMulti);
const pos2d = world2Dto3D(pr.x, pr.y);
let wy = 1.12;
if (archer3d.archer && typeof archer3d.archer.getArrowOrigin === 'function') {
const o = archer3d.archer.getArrowOrigin();
if (o && Number.isFinite(o.y)) wy = Math.max(0.75, Math.min(1.5, o.y));
}
mesh.position.set(pos2d.wx, wy, pos2d.wz);
const next2d = world2Dto3D(pr.x + pr.vx * 0.016, pr.y + pr.vy * 0.016);
const dir = new THREE.Vector3(next2d.wx - pos2d.wx, -0.04, next2d.wz - pos2d.wz).normalize();
mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
archer3d.scene.add(mesh);
pr.mesh3d = mesh;
pr.startWy = wy;
pr.targetWy = 0.58;
pr.maxLife = pr.life;
pr.isMulti = !!isMulti;
}

function spawnSimple3DCirclePulse(x2d, y2d, colorHex, maxRadiusWorld = 2.6, duration = 0.42) {
if (!archer3d.ready || !archer3d.scene) return;
const { wx, wz } = world2Dto3D(x2d, y2d);
const ringGeo = new THREE.RingGeometry(0.18, 0.34, 32);
const ringMat = new THREE.MeshBasicMaterial({
color: colorHex, transparent: true, opacity: 0.9,
side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
});
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = -Math.PI * 0.5;
ring.position.set(wx, 0.08, wz);
archer3d.scene.add(ring);
const discGeo = new THREE.CircleGeometry(0.32, 32);
const discMat = new THREE.MeshBasicMaterial({
color: colorHex, transparent: true, opacity: 0.38,
side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
});
const disc = new THREE.Mesh(discGeo, discMat);
disc.rotation.x = -Math.PI * 0.5;
disc.position.set(wx, 0.07, wz);
archer3d.scene.add(disc);
archer3d.effects.push({
type: 'simpleCircle', mesh: ring, discMesh: disc,
maxScale: maxRadiusWorld / 0.34, life: duration, maxLife: duration
});
}

function attach3DFireballToProjectile(pr) {
if (!pr || pr.mesh3d || !archer3d.ready || !archer3d.scene) return;
const group = new THREE.Group();
const coreGeo = new THREE.SphereGeometry(0.24, 18, 18);
const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
const core = new THREE.Mesh(coreGeo, coreMat);
group.add(core);
const auraGeo = new THREE.SphereGeometry(0.36, 18, 18);
const auraMat = new THREE.MeshBasicMaterial({
color: 0xff7b00, transparent: true, opacity: 0.62,
blending: THREE.AdditiveBlending, depthWrite: false
});
const aura = new THREE.Mesh(auraGeo, auraMat);
group.add(aura);
const tailGeo = new THREE.ConeGeometry(0.22, 0.95, 14, 1, true);
tailGeo.rotateX(-Math.PI * 0.5);
tailGeo.translate(0, 0, -0.55);
const tailMat = new THREE.MeshBasicMaterial({
color: 0xffb703, transparent: true, opacity: 0.55,
blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
});
const tail = new THREE.Mesh(tailGeo, tailMat);
group.add(tail);
group.add(new THREE.PointLight(0xff9e00, 1.8, 2.8));
const pos2d = world2Dto3D(pr.x, pr.y);
let wy = 1.05;
if (archer3d.archer && typeof archer3d.archer.getArrowOrigin === 'function') {
const o = archer3d.archer.getArrowOrigin();
if (o && Number.isFinite(o.y)) wy = Math.max(0.75, Math.min(1.45, o.y));
}
group.position.set(pos2d.wx, wy, pos2d.wz);
group.rotation.y = Math.PI * 0.5 - (pr.ang || 0);
archer3d.scene.add(group);
pr.mesh3d = group;
pr.isFireball3d = true;
pr.invisible = true;
pr.startWy = wy;
pr.targetWy = 0.88;
pr.maxLife = pr.life;
}

function triggerArcher3DAttack(ang, isMulti) {
if (!archer3d.ready || !archer3d.archer) return;
archer3d.attackAimAng = ang;
archer3d.attackAimTimer = isMulti ? 0.42 : 0.30;
const mounted = !!getActiveMount();
if (!mounted) {
const targetRotY = Math.PI * 0.5 - ang;
archer3d.archer.mesh.rotation.y = targetRotY;
} else if (typeof archer3d.archer.setAimYawOffset === 'function') {
const moveFacing = state.player ? (state.player.facing || 0) : 0;
let aimOff = moveFacing - ang;
while (aimOff > Math.PI) aimOff -= Math.PI * 2;
while (aimOff < -Math.PI) aimOff += Math.PI * 2;
archer3d.archer.setAimYawOffset(aimOff, true);
}
const skillType = isMulti ? 'multiShot' : 'basic';
archer3d.archer.triggerAttack((origin) => {
if (typeof save === 'undefined' || !save || save.cls !== 'mage') {
spawn3DMuzzleBurst(origin, isMulti);
}
}, skillType);
}

function syncArcher3DMeshPos(p, shakeX = 0, shakeY = 0) {
const theta = Math.atan2(archer3d.camY, archer3d.camZ);
const sinTheta = Math.sin(theta) || 1;
const mounted = !!getActiveMount();
const groundOffsetPx = mounted ? (p.r * 0.45) : (p.r * 0.85);
const wy = 0;
const wx = (p.x - state.camera.x + shakeX) / archer3d.ppu;
const wz = (p.y - state.camera.y + shakeY + groundOffsetPx) / (archer3d.ppu * sinTheta);
archer3d.archer.mesh.position.set(wx, wy, wz);
}

function spawn3DFallingSwordVFX(x2d, y2d) {
if (!archer3d.ready || !archer3d.scene) return;
const { wx, wz } = world2Dto3D(x2d, y2d);
const ultUrl = SKILL_GLB_FILES.wult;
requestCampaignGLB(ultUrl);
const cached = campaignGLB.cache.get(ultUrl);
let sword = null;
if (cached && cached.scene) {
sword = cached.scene.clone(true);
sword.scale.setScalar(2.4);
} else if (typeof createGreatSword3DModel === 'function') {
sword = createGreatSword3DModel();
if (sword) {
sword.scale.setScalar(3.2);
sword.rotation.x = Math.PI;
}
}
if (!sword) return;
sword.rotation.y = 0;
sword.position.set(wx, 12.0, wz);
archer3d.scene.add(sword);
archer3d.effects.push({
type: 'fallingSword',
mesh: sword,
wx, wz,
targetY: cached && cached.scene ? 3.8 : 0.28,
elapsed: 0,
impactDelay: 0.36,
impacted: false,
life: 1.35,
maxLife: 1.35
});
}

function syncArcher3DAppearance(inst, gender, skinKey, wingKey, clsOverride) {
if (!inst) return;
const _rawCls = clsOverride || (typeof save !== 'undefined' && save && save.cls) || 'archer';
const cls = _rawCls === 'warrior' ? 'warrior' : (_rawCls === 'mage' ? 'mage' : 'archer');
const g = gender === 'female' ? 'female' : 'male';
if (typeof save !== 'undefined' && save.equippedSkin && !SKINS[save.equippedSkin]) save.equippedSkin = 'default';
const skKey = (skinKey && typeof SKINS !== 'undefined' && SKINS[skinKey]) ? skinKey : 'default';
const wkKey = (wingKey && typeof WINGS !== 'undefined' && WINGS[wingKey]) ? wingKey : '';
const sig = `${cls}|${g}|${skKey}|${wkKey}`;
if (inst._lastSig === sig) return;
inst._lastSig = sig;
if (typeof inst.setCharacterClass === 'function') inst.setCharacterClass(cls);
if (typeof inst.setGender === 'function') inst.setGender(g);
if (typeof inst.applySkin === 'function') inst.applySkin({ ...getEffectiveSkin(cls, skKey, g), key: skKey });
if (typeof inst.applyWing === 'function') inst.applyWing(wkKey ? (WINGS[wkKey] || null) : null);
}
/* ============================================================
   PREVIEW 3D DO ARQUEIRO (LOBBY, MODAIS, PERFIS)
   ============================================================ */
const archerPreview3d = {
canvas: null,
renderer: null,
scene: null,
camera: null,
archer: null,
actors: {},
ready: false,
failed: false,
lastTime: 0
};
function initArcherPreview3D() {
if (archerPreview3d.ready || archerPreview3d.failed) return false;
try {
const cv = document.createElement('canvas');
cv.width = 360;
cv.height = 360;
const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(360, 360, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.45));
const keyL = new THREE.DirectionalLight(0xfff5dc, 1.9);
keyL.position.set(4, 8, 6);
scene.add(keyL);
const rimL = new THREE.DirectionalLight(0x60a5fa, 0.85);
rimL.position.set(-5, 4, -5);
scene.add(rimL);
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
camera.position.set(0, 0.98, 3.55);
camera.lookAt(0, 0.90, 0);
archerPreview3d.canvas = cv;
archerPreview3d.renderer = renderer;
archerPreview3d.scene = scene;
archerPreview3d.camera = camera;
['archer', 'warrior', 'mage'].forEach((cName) => {
const actor = createArcher({ characterClass: cName });
actor.mesh.visible = false;
scene.add(actor.mesh);
archerPreview3d.actors[cName] = actor;
});
const initCls = (typeof save !== 'undefined' && save && (save.cls === 'warrior' || save.cls === 'mage')) ? save.cls : 'archer';
archerPreview3d.archer = archerPreview3d.actors[initCls];
if (archerPreview3d.archer && archerPreview3d.archer.mesh) archerPreview3d.archer.mesh.visible = true;
archerPreview3d.ready = true;
archerPreview3d.lastTime = performance.now();
return true;
} catch (e) {
archerPreview3d.failed = true;
return false;
}
}
function drawArcher3DPreview(targetCtx, cx, cy, sizePx, opts = {}) {
if (!archerPreview3d.ready && !archerPreview3d.failed) initArcherPreview3D();
if (!archerPreview3d.ready || !archerPreview3d.scene) return false;
const now = performance.now();
const _rawTCls = opts.cls || (typeof save !== 'undefined' && save && save.cls) || 'archer';
const targetCls = _rawTCls === 'warrior' ? 'warrior' : (_rawTCls === 'mage' ? 'mage' : 'archer');
if (!archerPreview3d.clsLastTime) archerPreview3d.clsLastTime = {};
const prevT = archerPreview3d.clsLastTime[targetCls] || now;
const dt = Math.min(0.05, Math.max(0.008, (now - prevT) / 1000));
archerPreview3d.clsLastTime[targetCls] = now;
archerPreview3d.lastTime = now;
let inst = archerPreview3d.actors[targetCls];
if (!inst) {
inst = createArcher({ characterClass: targetCls });
archerPreview3d.scene.add(inst.mesh);
archerPreview3d.actors[targetCls] = inst;
}
for (const k in archerPreview3d.actors) {
const a = archerPreview3d.actors[k];
if (a && a.mesh) a.mesh.visible = (k === targetCls);
}
archerPreview3d.archer = inst;
syncArcher3DAppearance(inst, opts.gender || 'male', opts.skinKey || 'default', opts.wingKey || null, targetCls);
inst.mesh.rotation.y = Number.isFinite(opts.yaw) ? opts.yaw : 0;
inst.update(opts.isPortrait ? 0 : dt, false, !!opts.isMounted);
if (typeof inst.isLoaded === 'function' && !inst.isLoaded()) return false;
if (archerPreview3d.camera) {
let camZ = opts.isMounted ? 4.45 : (targetCls === 'warrior' ? 4.25 : 3.55);
let camY = opts.isMounted ? 1.26 : (targetCls === 'warrior' ? 1.15 : 0.98);
let lookX = 0;
let lookY = opts.isMounted ? 0.96 : (targetCls === 'warrior' ? 1.06 : 0.90);
let lookZ = 0;
if (opts.isPortrait) {
const hp = (typeof inst.getHeadWorldPosition === 'function') ? inst.getHeadWorldPosition() : { x: 0, y: 1.55, z: 0 };
camZ = hp.z + 0.72;
camY = hp.y + 0.02;
lookX = hp.x;
lookY = hp.y + 0.01;
lookZ = hp.z;
archerPreview3d.camera.position.set(hp.x, camY, camZ);
} else {
archerPreview3d.camera.position.set(0, camY, camZ);
}
archerPreview3d.camera.lookAt(lookX, lookY, lookZ);
}
archerPreview3d.renderer.render(archerPreview3d.scene, archerPreview3d.camera);
const offsetY = opts.isPortrait ? 0.5 : 0.52;
targetCtx.drawImage(archerPreview3d.canvas, cx - sizePx * 0.5, cy - sizePx * offsetY, sizePx, sizePx);
return true;
}

/* ============================================================
   UPDATE E RENDER DO ARQUEIRO 3D (BATALHA)
   ============================================================ */
function updateArcher3D(dt) {
const p = state.player;
const activeArcher = shouldUseArcher3D(p);
const activeCampaign = shouldRenderCampaign3D();
const activeBattle3D = !!(state.gameStarted && !state.gameOver && state.mode !== 'sanctuary' && !archer3d.failed);
const active = activeArcher || activeCampaign || activeBattle3D || activeSkillVFX3D.length > 0;
if (active && !archer3d.ready && !archer3d.failed) initArcher3D();
if (!archer3d.canvas) return;
if (!active || !archer3d.ready) {
archer3d.canvas.style.display = 'none';
if (Array.isArray(state.projectiles)) {
for (let i = 0; i < state.projectiles.length; i++) removeProjectile3DMesh(state.projectiles[i]);
}
if (archer3d.remoteActors && archer3d.remoteActors.size > 0 && archer3d.scene) {
archer3d.remoteActors.forEach((rec) => {
if (rec && rec.inst) {
archer3d.scene.remove(rec.inst.mesh);
if (typeof rec.inst.dispose === 'function') rec.inst.dispose();
}
});
archer3d.remoteActors.clear();
}
return;
}
archer3d.canvas.style.display = 'block';
if (archer3d.archer && archer3d.archer.mesh) archer3d.archer.mesh.visible = activeArcher;
if (activeArcher && archer3d.archer) {
syncArcher3DAppearance(archer3d.archer, save.gender || 'female', save.equippedSkin || 'default', save.equippedWing || null, p.cls || (save && save.cls) || 'archer');
syncArcher3DMeshPos(p, 0, 0);
}
try { updateCampaign3D(dt, 0, 0); } catch (e) { console.warn('[Campaign3D]', e); }
if (!activeCampaign && activeBattle3D) {
try { syncCampaignEnemies3D(dt, 0, 0); } catch (e) { console.warn('[BattleEnemies3D]', e); }
}
try { updateSkillVFX3D(dt, 0, 0); } catch (e) { console.warn('[SkillVFX3D]', e); }
if (!activeArcher) return;
syncArcher3DAppearance(archer3d.archer, save.gender || 'female', save.equippedSkin || 'default', save.equippedWing || null, p.cls || (save && save.cls) || 'archer');
syncArcher3DMeshPos(p, 0, 0);
if (p.hitFlash > 0 && (archer3d._prevHitFlash || 0) <= 0 && typeof archer3d.archer.triggerHit === 'function') {
archer3d.archer.triggerHit();
}
archer3d._prevHitFlash = p.hitFlash || 0;
if (archer3d.attackAimTimer > 0) archer3d.attackAimTimer = Math.max(0, archer3d.attackAimTimer - dt);
const mounted = !!getActiveMount();
const moveFacing = p.facing || 0;
const aimFacing = (!mounted && archer3d.attackAimTimer > 0) ? archer3d.attackAimAng : moveFacing;
const targetRotY = Math.PI * 0.5 - aimFacing;
let diff = (targetRotY - archer3d.archer.mesh.rotation.y) % (Math.PI * 2);
if (diff > Math.PI) diff -= Math.PI * 2;
if (diff < -Math.PI) diff += Math.PI * 2;
archer3d.archer.mesh.rotation.y += diff * Math.min(1, dt * 16);
let aimYawOffset = 0;
if (mounted && archer3d.attackAimTimer > 0) {
aimYawOffset = moveFacing - archer3d.attackAimAng;
while (aimYawOffset > Math.PI) aimYawOffset -= Math.PI * 2;
while (aimYawOffset < -Math.PI) aimYawOffset += Math.PI * 2;
}
const spdMag = Math.hypot(p.vx || 0, p.vy || 0);
const moveIntensity = p.dashing > 0 ? 1.45 : Math.min(1.25, Math.max(0.35, spdMag / 160));
archer3d.archer.update(dt, archer3d.isMoving, mounted, moveIntensity, aimYawOffset);
for (let i = archer3d.arrows.length - 1; i >= 0; i--) {
const a = archer3d.arrows[i];
a.mesh.position.addScaledVector(a.dir, a.speed * dt);
a.life -= dt;
if (a.life <= 0) {
if (a.isRainDrop) {
const w = new THREE.Mesh(
archer3d._rainRingGeo || (archer3d._rainRingGeo = new THREE.RingGeometry(0.12, 0.26, 14)),
new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
);
w.position.set(a.impactX, 0.08, a.impactZ);
w.rotation.x = -Math.PI * 0.5;
archer3d.scene.add(w);
archer3d.effects.push({ type: 'shockwave', mesh: w, life: 0.22, maxLife: 0.22 });
spawn3DSparks(a.impactX, 0.14, a.impactZ, 0x6ee7b7, 3, 2.4, 7.5, 0.22);
}
archer3d.scene.remove(a.mesh);
archer3d.arrows.splice(i, 1);
}
}
for (let i = archer3d.effects.length - 1; i >= 0; i--) {
const fx = archer3d.effects[i];
fx.life -= dt;
const p = Math.min(1, Math.max(0, 1 - fx.life / fx.maxLife));
if (fx.type === 'burst') {
const sc = (fx.baseScale || 1) * (1 + p * (fx.grow || 1.6));
fx.mesh.scale.set(sc, sc, 1);
fx.mesh.material.opacity = Math.max(0, (1 - p) * (1 - p) * 0.92);
} else if (fx.type === 'simpleCircle') {
const sc = 0.4 + p * (fx.maxScale || 6.0);
fx.mesh.scale.setScalar(sc);
fx.mesh.material.opacity = Math.max(0, (1 - p) * 0.9);
if (fx.discMesh) {
fx.discMesh.scale.setScalar(sc);
fx.discMesh.material.opacity = Math.max(0, (1 - p) * 0.36);
}
if (fx.life <= 0 && fx.discMesh) {
archer3d.scene.remove(fx.discMesh);
}
} else if (fx.type === 'shockwave') {
fx.mesh.scale.setScalar(1 + p * 3.4);
fx.mesh.material.opacity = Math.max(0, (1 - p) * (1 - p) * 0.85);
} else if (fx.type === 'spark') {
fx.vy -= (fx.gravity || 8.5) * dt;
fx.mesh.position.x += fx.vx * dt;
fx.mesh.position.y = Math.max(0.04, fx.mesh.position.y + fx.vy * dt);
fx.mesh.position.z += fx.vz * dt;
const sc = (fx.baseScale || 0.25) * (1 - p * 0.65);
fx.mesh.scale.set(sc, sc, 1);
fx.mesh.material.opacity = Math.max(0, 1 - p * p);
} else if (fx.type === 'trap') {
const { wx, wz } = world2Dto3D(fx.x2d, fx.y2d);
fx.mesh.position.set(wx, 0.05, wz);
fx.mesh.rotation.y += dt * 1.4;
if (fx.core) {
const pulse = 1.6 + Math.sin(performance.now() * 0.008) * 0.35;
fx.core.scale.set(pulse, pulse, 1);
}
fx.tick -= dt;
if (fx.tick <= 0) {
fx.tick = 0.14;
const a = Math.random() * Math.PI * 2;
const r = Math.random() * 1.6;
spawn3DSparks(wx + Math.cos(a) * r, 0.15, wz + Math.sin(a) * r, 0xfb923c, 1, 1.4, -1.8, 0.28);
}
} else if (fx.type === 'rain') {
const { wx, wz } = world2Dto3D(fx.x2d, fx.y2d);
fx.mesh.position.set(wx, 0.06, wz);
fx.mesh.rotation.z += dt * 1.1;
fx.tick -= dt;
if (fx.tick <= 0) {
fx.tick = 0.07;
const angR = Math.random() * Math.PI * 2;
const radR = Math.random() * 3.2;
const ox = wx + Math.cos(angR) * radR;
const oz = wz + Math.sin(angR) * radR;
const drop = build3DArrowGroup(true);
drop.position.set(ox, 7.8, oz);
drop.rotation.x = Math.PI;
archer3d.scene.add(drop);
archer3d.arrows.push({ mesh: drop, dir: new THREE.Vector3(0, -1, 0), speed: 24, life: 0.33, isRainDrop: true, impactX: ox, impactZ: oz });
}
} else if (fx.type === 'fallingSword') {
fx.elapsed = (fx.elapsed || 0) + dt;
const landY = Number.isFinite(fx.targetY) ? fx.targetY : 0.28;
if (fx.elapsed < fx.impactDelay) {
const k = Math.min(1, fx.elapsed / fx.impactDelay);
fx.mesh.position.y = 12.0 + (landY - 12.0) * (k * k);
} else {
fx.mesh.position.y = landY;
if (!fx.impacted) {
fx.impacted = true;
const w = new THREE.Mesh(
archer3d._swordRingGeo || (archer3d._swordRingGeo = new THREE.RingGeometry(0.28, 0.56, 20)),
new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
);
w.position.set(fx.wx, 0.1, fx.wz);
w.rotation.x = -Math.PI * 0.5;
archer3d.scene.add(w);
archer3d.effects.push({ type: 'shockwave', mesh: w, life: 0.45, maxLife: 0.45 });
spawn3DSparks(fx.wx, 0.35, fx.wz, 0xfbbf24, 14, 5.2, 10.0, 0.48);
}
if (fx.life < 0.35) {
const fade = Math.max(0, fx.life / 0.35);
fx.mesh.scale.setScalar(3.4 * (0.75 + 0.25 * fade));
}
}
}
if (fx.life <= 0) {
archer3d.scene.remove(fx.mesh);
dispose3DObjectMaterials(fx.mesh);
archer3d.effects.splice(i, 1);
}
}
// Sincroniza aliados da Masmorra e rivais 3D com suas skins, montarias e asas
if (archer3d.remoteActors && archer3d.scene && Array.isArray(state.enemies)) {
const activeKeys = new Set();
const thetaR = Math.atan2(archer3d.camY, archer3d.camZ);
const sinThetaR = Math.sin(thetaR) || 1;
state.enemies.forEach((e, idx) => {
if (!e || e.hp <= 0) return;
if (!(e.isDungeonAlly || e.isDuelRival || e.isBrawlHero)) return;
const rCls = (e.rivalCls || 'archer');
if (!is3DHeroClass(rCls)) return;
const rKey = e.allyId || e.duelId || e.brawlId || ('r_' + (e.name || 'ally'));
activeKeys.add(rKey);
let rec = archer3d.remoteActors.get(rKey);
if (!rec) {
const inst = createArcher({ characterClass: rCls === 'warrior' ? 'warrior' : 'archer' });
inst.mesh.scale.setScalar(0.86);
archer3d.scene.add(inst.mesh);
rec = { inst, prevX: e.x, prevY: e.y, prevAtkAnim: 0 };
archer3d.remoteActors.set(rKey, rec);
}
const inst = rec.inst;
syncArcher3DAppearance(inst, e.rivalGender || 'female', e.rivalSkin || 'default', e.rivalWing || null, rCls);
const rMounted = false;
const rGroundOffset = rMounted ? ((e.r || 22) * 0.45) : ((e.r || 22) * 0.85);
const wx = (e.x - state.camera.x) / archer3d.ppu;
const wz = (e.y - state.camera.y + rGroundOffset) / (archer3d.ppu * sinThetaR);
inst.mesh.position.set(wx, 0, wz);
const targetRotY = Math.PI * 0.5 - (e.facing || 0);
let rDiff = (targetRotY - inst.mesh.rotation.y) % (Math.PI * 2);
if (rDiff > Math.PI) rDiff -= Math.PI * 2;
if (rDiff < -Math.PI) rDiff += Math.PI * 2;
inst.mesh.rotation.y += rDiff * Math.min(1, dt * 16);
const moveDist = Math.hypot((e.x || 0) - (rec.prevX || 0), (e.y || 0) - (rec.prevY || 0));
rec.prevX = e.x;
rec.prevY = e.y;
const spdMag = Math.max(Math.hypot(e.vx || 0, e.vy || 0), moveDist / Math.max(0.008, dt));
const isMoving = spdMag > 10;
const curAtk = e.atkAnim || 0;
if (curAtk > (rec.prevAtkAnim || 0) + 0.02 && typeof inst.triggerAttack === 'function') {
inst.triggerAttack(null, 'basic');
}
rec.prevAtkAnim = curAtk;
const moveIntensity = Math.min(1.25, Math.max(0.35, spdMag / 160));
inst.update(dt, isMoving, rMounted, moveIntensity);
});
archer3d.remoteActors.forEach((rec, key) => {
if (!activeKeys.has(key)) {
if (rec && rec.inst) {
archer3d.scene.remove(rec.inst.mesh);
if (typeof rec.inst.dispose === 'function') rec.inst.dispose();
}
archer3d.remoteActors.delete(key);
}
});
}
}
function renderArcher3D(shakeX = 0, shakeY = 0) {
const activeArcher = shouldUseArcher3D(state.player);
const activeCampaign = shouldRenderCampaign3D();
const activeBattle3D = !!(state.gameStarted && !state.gameOver && state.mode !== 'sanctuary' && !archer3d.failed);
if (!archer3d.ready || (!activeArcher && !activeCampaign && !activeBattle3D && activeSkillVFX3D.length === 0)) {
if (archer3d.canvas) archer3d.canvas.style.display = 'none';
return;
}
if (activeArcher) syncArcher3DMeshPos(state.player, shakeX, shakeY);
if (activeCampaign) try { updateCampaign3D(0, shakeX, shakeY); } catch (e) {}
if (activeSkillVFX3D.length > 0) try { updateSkillVFX3D(0, shakeX, shakeY); } catch (e) {}
archer3d.renderer.render(archer3d.scene, archer3d.camera);
}

/* ============================================================
   LAYOUT / CANVAS 2D
   ============================================================ */
let W = 0, H = 0, isRotated = false, _chatPortraitMode = false;
function layout() {
const vv = window.visualViewport;
const vw = Math.round((vv ? vv.width : 0) || document.documentElement.clientWidth || window.innerWidth);
const vh = Math.round((vv ? vv.height : 0) || document.documentElement.clientHeight || window.innerHeight);
const vtop = Math.round(vv ? vv.offsetTop : 0);
const vleft = Math.round(vv ? vv.offsetLeft : 0);
const g = document.getElementById('game');
const activeEl = document.activeElement;
const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
if (!isTyping) {
isRotated = vh > vw;
}
if (isRotated) {
W = vh; H = vw;
g.style.position = 'fixed'; g.style.top = vtop + 'px'; g.style.left = (vleft + vw) + 'px';
g.style.width = vh + 'px'; g.style.height = vw + 'px';
g.style.transform = 'rotate(90deg)';
} else {
W = vw; H = vh;
g.style.position = 'fixed'; g.style.top = vtop + 'px'; g.style.left = vleft + 'px';
g.style.width = vw + 'px'; g.style.height = vh + 'px';
g.style.transform = '';
}
canvas.width = W; canvas.height = H;
if (typeof syncArcher3DRendererSize === 'function') syncArcher3DRendererSize();
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 150));
if (window.visualViewport) {
window.visualViewport.addEventListener('resize', () => layout());
}
layout();
function tryFullscreen(){
const el = document.documentElement;
const rq = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
if(rq){ try { rq.call(el, {navigationUI:'hide'}).catch(()=>{}); } catch(e){} }
try { if(screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); } catch(e){}
}
tryFullscreen();

/* ============================================================
   RENDERIZAÇÃO 2D DO MUNDO
   ============================================================ */
function w2s(x, y){ return {x: x - state.camera.x + W/2, y: y - state.camera.y + H/2}; }
const RIVERS = [{ x: -600, y: -2000, w: 200, len: 4000, seed: 1.3 },{ x: 900, y: -2000, w: 180, len: 4000, seed: 4.7 }];
const EDGE_MOUNTAIN_SPACING = 300;
let _campaignGroundPattern = null;
function getCampaignGroundPattern() {
if (_campaignGroundPattern) return _campaignGroundPattern;
const off = document.createElement('canvas');
off.width = 512; off.height = 512;
const octx = off.getContext('2d');
octx.fillStyle = '#18212b';
octx.fillRect(0, 0, 512, 512);
for (let i = 0; i < 420; i++) {
const px = hash2(i, 1, 71) * 512;
const py = hash2(i, 2, 73) * 512;
const rad = 14 + hash2(i, 3, 79) * 34;
const tone = hash2(i, 4, 83);
octx.fillStyle = tone < 0.4 ? 'rgba(15, 23, 34, 0.32)' : (tone < 0.75 ? 'rgba(30, 41, 56, 0.26)' : 'rgba(45, 58, 76, 0.18)');
octx.beginPath();
octx.ellipse(px, py, rad, rad * 0.78, tone * Math.PI, 0, Math.PI * 2);
octx.fill();
}
_campaignGroundPattern = ctx2d.createPattern(off, 'repeat');
return _campaignGroundPattern;
}
function drawCampaignWorld() {
ctx2d.fillStyle = '#0d160b';
ctx2d.fillRect(0, 0, W, H);
const camX = state.camera.x, camY = state.camera.y;
const pat = getCampaignGroundPattern();
ctx2d.save();
ctx2d.translate(-camX + W * 0.5, -camY + H * 0.5);
ctx2d.fillStyle = pat || '#2d3f26';
ctx2d.fillRect(MAP_BOUNDS.minX, MAP_BOUNDS.minY, MAP_BOUNDS.maxX - MAP_BOUNDS.minX, MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
ctx2d.strokeStyle = 'rgba(20, 32, 16, 0.85)';
ctx2d.lineWidth = 14;
ctx2d.strokeRect(MAP_BOUNDS.minX, MAP_BOUNDS.minY, MAP_BOUNDS.maxX - MAP_BOUNDS.minX, MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
ctx2d.restore();
if (!drawCampaignWorld._fog || drawCampaignWorld._fogW !== W || drawCampaignWorld._fogH !== H) {
const fg = ctx2d.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.44, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
fg.addColorStop(0, 'rgba(0,0,0,0)');
fg.addColorStop(1, 'rgba(5,12,6,0.48)');
drawCampaignWorld._fog = fg;
drawCampaignWorld._fogW = W;
drawCampaignWorld._fogH = H;
}
ctx2d.fillStyle = drawCampaignWorld._fog;
ctx2d.fillRect(0, 0, W, H);
}
function drawWorld(){
drawCampaignWorld();
}
function drawEdgeMountains(){
const camX = state.camera.x, camY = state.camera.y;
for(let x = MAP_BOUNDS.minX - 200; x <= MAP_BOUNDS.maxX + 200; x += EDGE_MOUNTAIN_SPACING){
const h = hash2(Math.floor(x/100), 0, 200); const sx = x - camX + W/2; if(sx < -200 || sx > W+200) continue; const sy = MAP_BOUNDS.minY - camY + H/2; if(sy > H + 100 || sy < -300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
}
for(let x = MAP_BOUNDS.minX - 200; x <= MAP_BOUNDS.maxX + 200; x += EDGE_MOUNTAIN_SPACING){
const h = hash2(Math.floor(x/100), 1, 201); const sx = x - camX + W/2; if(sx < -200 || sx > W+200) continue; const sy = MAP_BOUNDS.maxY - camY + H/2; if(sy < -100 || sy > H + 300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
}
for(let y = MAP_BOUNDS.minY - 200; y <= MAP_BOUNDS.maxY + 200; y += EDGE_MOUNTAIN_SPACING){
const h = hash2(0, Math.floor(y/100), 202); const sy = y - camY + H/2; if(sy < -200 || sy > H+200) continue; const sx = MAP_BOUNDS.minX - camX + W/2; if(sx > W + 100 || sx < -300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
}
for(let y = MAP_BOUNDS.minY - 200; y <= MAP_BOUNDS.maxY + 200; y += EDGE_MOUNTAIN_SPACING){
const h = hash2(1, Math.floor(y/100), 203); const sy = y - camY + H/2; if(sy < -200 || sy > H+200) continue; const sx = MAP_BOUNDS.maxX - camX + W/2; if(sx < -100 || sx > W + 300) continue; drawMountain(sx, sy, 140 + h*80, 100 + h*60);
}
}
function drawMountain(cx, cy, w, h){
ctx2d.fillStyle = 'rgba(0,0,0,.35)';
ctx2d.beginPath(); ctx2d.ellipse(cx, cy + 10, w*0.55, h*0.2, 0, 0, Math.PI*2); ctx2d.fill();
const grad = ctx2d.createLinearGradient(cx - w*0.3, cy - h, cx + w*0.3, cy + 20);
grad.addColorStop(0, '#78788c'); grad.addColorStop(0.5, '#4c4c5e'); grad.addColorStop(1, '#222230');
ctx2d.fillStyle = grad;
ctx2d.beginPath();
ctx2d.moveTo(cx - w/2, cy); ctx2d.lineTo(cx - w*0.3, cy - h*0.6); ctx2d.lineTo(cx - w*0.1, cy - h*0.4);
ctx2d.lineTo(cx, cy - h); ctx2d.lineTo(cx + w*0.15, cy - h*0.5); ctx2d.lineTo(cx + w*0.35, cy - h*0.65);
ctx2d.lineTo(cx + w/2, cy); ctx2d.closePath(); ctx2d.fill();
ctx2d.fillStyle = '#eef2fa';
ctx2d.beginPath();
ctx2d.moveTo(cx - w*0.1, cy - h*0.6); ctx2d.lineTo(cx, cy - h); ctx2d.lineTo(cx + w*0.1, cy - h*0.55);
ctx2d.lineTo(cx + w*0.05, cy - h*0.6); ctx2d.lineTo(cx - w*0.03, cy - h*0.55);
ctx2d.closePath(); ctx2d.fill();
}
function drawPalmTree(cx, cy, scale, seed){
ctx2d.fillStyle = 'rgba(0,0,0,.3)';
ctx2d.beginPath(); ctx2d.ellipse(cx + 10*scale, cy + 6*scale, 28*scale, 9*scale, 0, 0, Math.PI*2); ctx2d.fill();
const trunkGrad = ctx2d.createLinearGradient(cx - 5*scale, cy, cx + 5*scale, cy);
trunkGrad.addColorStop(0, '#5a3a18'); trunkGrad.addColorStop(0.5, '#96662c'); trunkGrad.addColorStop(1, '#4a2e10');
ctx2d.strokeStyle = trunkGrad; ctx2d.lineWidth = 7 * scale; ctx2d.lineCap = 'round';
ctx2d.beginPath(); ctx2d.moveTo(cx, cy);
const curveDir = (seed || 0.5) > 0.5 ? 1 : -1;
ctx2d.quadraticCurveTo(cx + curveDir * 4*scale, cy - 20*scale, cx + curveDir * 6*scale, cy - 42*scale);
ctx2d.stroke();
const topX = cx + curveDir * 6*scale, topY = cy - 42*scale;
for(let layer=0; layer<2; layer++){
const layerColor = layer === 0 ? '#185418' : '#32964e';
const layerOffset = layer === 0 ? 2 : 0;
for(let i=0; i<7; i++){
const ang = (i/7) * Math.PI * 2 + 0.3 + (seed || 0) * 0.5;
ctx2d.save(); ctx2d.translate(topX + layerOffset, topY + layerOffset); ctx2d.rotate(ang);
ctx2d.fillStyle = layerColor;
ctx2d.beginPath(); ctx2d.ellipse(14*scale, 0, 16*scale, 4.5*scale, 0, 0, Math.PI*2); ctx2d.fill();
ctx2d.restore();
}
}
}
function drawTrap(t){
const {x, y} = w2s(t.x, t.y);
if(t.isSpinningTrap){
const pulse = 0.92 + Math.sin(state.time * 6 + t.seed) * 0.08;
ctx2d.save();
ctx2d.fillStyle = 'rgba(0,0,0,0.32)';
ctx2d.beginPath(); ctx2d.ellipse(x, y + 4, t.r * 0.9, t.r * 0.42, 0, 0, Math.PI * 2); ctx2d.fill();
ctx2d.strokeStyle = 'rgba(239,68,68,0.68)';
ctx2d.lineWidth = 2.4;
ctx2d.setLineDash([7, 5]);
ctx2d.beginPath(); ctx2d.arc(x, y, t.r * pulse, 0, Math.PI * 2); ctx2d.stroke();
ctx2d.restore();
return;
}
const pulse = 0.85 + Math.sin(state.time*3 + t.seed) * 0.15;
ctx2d.fillStyle = 'rgba(0,0,0,.35)';
ctx2d.beginPath(); ctx2d.ellipse(x, y + 3, t.r * pulse, t.r * 0.3, 0, 0, Math.PI*2); ctx2d.fill();
ctx2d.fillStyle = 'rgba(90,15,15,.45)';
ctx2d.beginPath(); ctx2d.arc(x, y, t.r * pulse, 0, Math.PI*2); ctx2d.fill();
ctx2d.strokeStyle = 'rgba(255,80,80,.85)'; ctx2d.lineWidth = 3;
ctx2d.setLineDash([8, 6]);
ctx2d.beginPath(); ctx2d.arc(x, y, t.r * pulse, 0, Math.PI*2); ctx2d.stroke();
ctx2d.setLineDash([]);
const cg = ctx2d.createRadialGradient(x, y, 0, x, y, 10);
cg.addColorStop(0, '#ffaaaa'); cg.addColorStop(0.5, '#ff3030'); cg.addColorStop(1, 'rgba(255,48,48,0)');
ctx2d.fillStyle = cg;
ctx2d.beginPath(); ctx2d.arc(x, y, 10, 0, Math.PI*2); ctx2d.fill();
}
function drawHeroModel(c2, x, y, r, cls, skinKey, walkAnim, facing, time, eqWep, atkAnim, genderOverride, overrideOpts){
c2.save();
const shGrad = c2.createRadialGradient(x, y + r * 0.9, 2, x, y + r * 0.9, r * 1.1);
shGrad.addColorStop(0, 'rgba(0,0,0,0.48)');
shGrad.addColorStop(1, 'rgba(0,0,0,0)');
c2.fillStyle = shGrad;
c2.beginPath();
c2.ellipse(x, y + r * 0.9, r * 1.0, r * 0.36, 0, 0, Math.PI * 2);
c2.fill();
c2.restore();
}
function drawPlayerEntity(p){
const {x, y} = w2s(p.x, p.y);
const using3D = shouldUseArcher3D(p) && archer3d.ready && archer3d.archer && (!archer3d.archer.isLoaded || archer3d.archer.isLoaded());
const shY = y + p.r * (using3D ? 0.90 : 1.05);
const shRx = p.r * (using3D ? 0.95 : 1.2);
const shRy = p.r * (using3D ? 0.36 : 0.48);
const shGrad = ctx2d.createRadialGradient(x, shY, 2, x, shY, shRx * 1.1);
shGrad.addColorStop(0, 'rgba(0,0,0,.58)'); shGrad.addColorStop(1, 'rgba(0,0,0,0)');
ctx2d.fillStyle = shGrad;
ctx2d.beginPath(); ctx2d.ellipse(x, shY, shRx, shRy, 0, 0, Math.PI*2); ctx2d.fill();
if(p.buffs.shield > 0){
ctx2d.strokeStyle = 'rgba(200,220,255,.9)'; ctx2d.lineWidth = 3;
ctx2d.beginPath(); ctx2d.arc(x, y, p.r + 10, 0, Math.PI*2); ctx2d.stroke();
}
if(p.stun > 0){
ctx2d.strokeStyle = 'rgba(255,180,50,' + (0.5 + Math.sin(state.time*20)*0.3) + ')'; ctx2d.lineWidth = 4;
ctx2d.beginPath(); ctx2d.arc(x, y, p.r + 16, 0, Math.PI*2); ctx2d.stroke();
}
if(p.hitFlash > 0){
if(using3D){
ctx2d.save();
ctx2d.globalAlpha = Math.min(0.85, p.hitFlash * 3.5);
ctx2d.strokeStyle = '#ff6b6b';
ctx2d.lineWidth = 3;
ctx2d.beginPath(); ctx2d.ellipse(x, shY, shRx + 4, shRy + 2, 0, 0, Math.PI*2); ctx2d.stroke();
ctx2d.restore();
} else {
ctx2d.globalAlpha = Math.min(1, p.hitFlash * 4);
ctx2d.fillStyle = '#fff';
ctx2d.beginPath(); ctx2d.arc(x, y, p.r*0.95, 0, Math.PI*2); ctx2d.fill();
ctx2d.globalAlpha = 1;
}
}
if(p.hp < p.maxHp){
const bw = p.r*2.2;
ctx2d.fillStyle = 'rgba(0,0,0,.7)';
ctx2d.fillRect(x - bw/2 - 1, y - p.r - 20, bw + 2, 7);
ctx2d.fillStyle = '#4d88ff';
ctx2d.fillRect(x - bw/2, y - p.r - 19, bw*(p.hp/p.maxHp), 5);
}
}
function drawEnemy(e){
if(e.isDuelRival || e.isBrawlHero || e.isDungeonAlly){
const s = w2s(e.x, e.y);
if(s.x < -120 || s.x > W + 120 || s.y < -120 || s.y > H + 120) return;
const rKeyDraw = e.allyId || e.duelId || e.brawlId || ('r_' + (e.name || 'ally'));
const rRecDraw = archer3d.remoteActors ? archer3d.remoteActors.get(rKeyDraw) : null;
const useRemote3D = archer3d.ready && !archer3d.failed && state.gameStarted && !state.gameOver && is3DHeroClass(e.rivalCls || 'archer') && e.hp > 0 && rRecDraw && rRecDraw.inst && (!rRecDraw.inst.isLoaded || rRecDraw.inst.isLoaded());
if(useRemote3D){
const rMounted = false;
const shY = s.y + (e.r || 22) * (rMounted ? 0.85 : 0.96);
const shRx = (e.r || 22) * (rMounted ? 1.35 : 0.95);
const shRy = (e.r || 22) * (rMounted ? 0.50 : 0.36);
const shG = ctx2d.createRadialGradient(s.x, shY, 2, s.x, shY, shRx);
shG.addColorStop(0, 'rgba(0,0,0,0.48)');
shG.addColorStop(1, 'rgba(0,0,0,0)');
ctx2d.fillStyle = shG;
ctx2d.beginPath(); ctx2d.ellipse(s.x, shY, shRx, shRy, 0, 0, Math.PI * 2); ctx2d.fill();
} else if (!is3DHeroClass(e.rivalCls || 'archer') || archer3d.failed) {
drawHeroModel(ctx2d, s.x, s.y, e.r || 22, e.rivalCls || 'tank', e.rivalSkin || 'default', e.walkAnim || 0, e.facing || 0, state.time || 0, null, e.atkAnim || 0, e.rivalGender || 'male', e.isDungeonAlly ? { mountKey: e.rivalMount || null, wingKey: e.rivalWing || null } : undefined);
}
ctx2d.save();
ctx2d.font = 'bold 11px system-ui'; ctx2d.textAlign = 'center';
const isBlue = (e.isBrawlHero && e.team === 'blue') || e.isDungeonAlly;
ctx2d.fillStyle = (e.isBrawlHero || e.isDungeonAlly) ? (isBlue ? '#38bdf8' : '#f87171') : '#7ce8ff';
ctx2d.fillText((isBlue ? '🛡️ ' : '⚔️ ') + (e.name || 'Jogador'), s.x, s.y - 38);
const bw = 64, pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
ctx2d.fillStyle = 'rgba(0,0,0,0.7)'; ctx2d.fillRect(s.x - bw/2, s.y - 33, bw, 6);
ctx2d.fillStyle = isBlue ? '#38bdf8' : '#ef4444'; ctx2d.fillRect(s.x - bw/2, s.y - 33, bw * pct, 6);
ctx2d.restore();
return;
}
if(e.hp <= 0) return;
const {x, y} = w2s(e.x, e.y);
if(x < -100 || x > W+100 || y < -100 || y > H+100) return;
const shGrad = ctx2d.createRadialGradient(x, y + e.r*1.0, 1, x, y + e.r*1.0, e.r*1.1);
shGrad.addColorStop(0, 'rgba(0,0,0,.48)'); shGrad.addColorStop(1, 'rgba(0,0,0,0)');
ctx2d.fillStyle = shGrad;
ctx2d.beginPath(); ctx2d.ellipse(x, y + e.r*1.0, e.r*1.05, e.r*0.42, 0, 0, Math.PI*2); ctx2d.fill();
const grd = ctx2d.createRadialGradient(x, y, 0, x, y, e.r*2);
grd.addColorStop(0, e.color + '77'); grd.addColorStop(1, e.color + '00');
ctx2d.fillStyle = grd;
ctx2d.beginPath(); ctx2d.arc(x, y, e.r*2, 0, Math.PI*2); ctx2d.fill();
const walk = e.walkAnim || 0, bob = Math.sin(walk) * 2, baseY = y + bob;
if(e._hasGLB3D) {
// 3D GLB renderizado em #c3d; mantém sombra, aura e barra de vida em 2D
} else if(e.type === 'slime'){
const squash = 1 + Math.sin(walk*2) * 0.08;
const slimeGrad = ctx2d.createRadialGradient(x - e.r*0.35, baseY - e.r*0.05, 1, x, baseY + e.r*0.3, e.r);
slimeGrad.addColorStop(0, '#ffffff'); slimeGrad.addColorStop(0.25, lightenColor(e.body, 45)); slimeGrad.addColorStop(1, darkenColor(e.body, 25));
ctx2d.fillStyle = slimeGrad;
ctx2d.beginPath(); ctx2d.ellipse(x, baseY + e.r*0.3, e.r * squash, e.r * 0.75 / squash, 0, 0, Math.PI*2); ctx2d.fill();
ctx2d.fillStyle = '#222';
ctx2d.beginPath(); ctx2d.arc(x - e.r*0.25, baseY, 2.5, 0, Math.PI*2); ctx2d.fill();
ctx2d.beginPath(); ctx2d.arc(x + e.r*0.25, baseY, 2.5, 0, Math.PI*2); ctx2d.fill();
} else if(e.type === 'bat'){
const flap = Math.sin(state.time*10 + e.x*0.05) * 0.5;
ctx2d.fillStyle = e.body;
ctx2d.save(); ctx2d.translate(x, baseY); ctx2d.rotate(flap);
ctx2d.beginPath(); ctx2d.ellipse(-e.r*0.9, 0, e.r*0.8, e.r*0.35, 0, 0, Math.PI*2); ctx2d.fill(); ctx2d.restore();
ctx2d.save(); ctx2d.translate(x, baseY); ctx2d.rotate(-flap);
ctx2d.beginPath(); ctx2d.ellipse(e.r*0.9, 0, e.r*0.8, e.r*0.35, 0, 0, Math.PI*2); ctx2d.fill(); ctx2d.restore();
const bg = ctx2d.createRadialGradient(x - e.r*0.2, baseY - e.r*0.2, 1, x, baseY, e.r);
bg.addColorStop(0, lightenColor(e.body, 40)); bg.addColorStop(1, darkenColor(e.body, 25));
ctx2d.fillStyle = bg;
ctx2d.beginPath(); ctx2d.arc(x, baseY, e.r*0.7, 0, Math.PI*2); ctx2d.fill();
ctx2d.fillStyle = '#ff4444';
ctx2d.beginPath(); ctx2d.arc(x - 3, baseY - 2, 1.5, 0, Math.PI*2); ctx2d.fill();
ctx2d.beginPath(); ctx2d.arc(x + 3, baseY - 2, 1.5, 0, Math.PI*2); ctx2d.fill();
} else {
const col = e.body, acc = e.accent;
const bg = ctx2d.createRadialGradient(x - e.r*0.25, baseY - e.r*0.35, 2, x, baseY, e.r);
bg.addColorStop(0, lightenColor(col, 45)); bg.addColorStop(0.7, col); bg.addColorStop(1, darkenColor(col, 35));
ctx2d.fillStyle = bg;
ctx2d.beginPath(); ctx2d.ellipse(x, baseY, e.r*0.8, e.r*0.9, 0, 0, Math.PI*2); ctx2d.fill();
ctx2d.strokeStyle = 'rgba(255,255,255,.15)'; ctx2d.lineWidth = 1; ctx2d.stroke();
ctx2d.fillStyle = acc;
ctx2d.beginPath(); ctx2d.arc(x, baseY - e.r*0.6, e.r*0.5, 0, Math.PI*2); ctx2d.fill();
ctx2d.fillStyle = e.type === 'skeleton' ? '#000' : '#ff2020';
ctx2d.beginPath(); ctx2d.arc(x - e.r*0.2, baseY - e.r*0.65, 2.5, 0, Math.PI*2); ctx2d.fill();
ctx2d.beginPath(); ctx2d.arc(x + e.r*0.2, baseY - e.r*0.65, 2.5, 0, Math.PI*2); ctx2d.fill();
if(e.type === 'orc'){
ctx2d.fillStyle = '#fff';
ctx2d.beginPath(); ctx2d.moveTo(x - e.r*0.3, baseY - e.r*0.4); ctx2d.lineTo(x - e.r*0.15, baseY - e.r*0.25); ctx2d.lineTo(x - e.r*0.2, baseY - e.r*0.4); ctx2d.fill();
ctx2d.beginPath(); ctx2d.moveTo(x + e.r*0.3, baseY - e.r*0.4); ctx2d.lineTo(x + e.r*0.15, baseY - e.r*0.25); ctx2d.lineTo(x + e.r*0.2, baseY - e.r*0.4); ctx2d.fill();
}
if(e.type === 'puller'){
ctx2d.strokeStyle = '#a5f3fc'; ctx2d.lineWidth = 2.5;
ctx2d.beginPath(); ctx2d.moveTo(x - e.r*0.5, baseY - e.r*0.7); ctx2d.quadraticCurveTo(x - e.r*1.1, baseY - e.r*1.2, x - e.r*0.7, baseY - e.r*1.45); ctx2d.stroke();
ctx2d.beginPath(); ctx2d.moveTo(x + e.r*0.5, baseY - e.r*0.7); ctx2d.quadraticCurveTo(x + e.r*1.1, baseY - e.r*1.2, x + e.r*0.7, baseY - e.r*1.45); ctx2d.stroke();
}
if(e.type === 'boss'){
ctx2d.fillStyle = acc;
ctx2d.beginPath(); ctx2d.moveTo(x - e.r*0.6, baseY - e.r*0.9); ctx2d.lineTo(x - e.r*0.3, baseY - e.r*1.4); ctx2d.lineTo(x - e.r*0.1, baseY - e.r*0.9); ctx2d.fill();
ctx2d.beginPath(); ctx2d.moveTo(x + e.r*0.6, baseY - e.r*0.9); ctx2d.lineTo(x + e.r*0.3, baseY - e.r*1.4); ctx2d.lineTo(x + e.r*0.1, baseY - e.r*0.9); ctx2d.fill();
}
}
const bw = Math.max(38, e.r * 2.2);
const barY = y + e.r + 10;
const pctHp = Math.max(0, Math.min(1, e.hp / e.maxHp));
ctx2d.fillStyle = 'rgba(0,0,0,.85)';
ctx2d.fillRect(x - bw/2 - 1.5, barY - 1.5, bw + 3, 9);
ctx2d.fillStyle = 'rgba(40,12,14,.9)';
ctx2d.fillRect(x - bw/2, barY, bw, 6);
ctx2d.fillStyle = e.type === 'boss' ? '#ff1744' : '#ef4444';
ctx2d.fillRect(x - bw/2, barY, bw * pctHp, 6);
ctx2d.fillStyle = 'rgba(255,255,255,.28)';
ctx2d.fillRect(x - bw/2, barY, bw * pctHp, 2);
if(e.hitFlash > 0){
ctx2d.globalAlpha = Math.min(1, e.hitFlash * 4);
ctx2d.fillStyle = '#fff';
ctx2d.beginPath(); ctx2d.arc(x, y, e.r*0.9, 0, Math.PI*2); ctx2d.fill();
ctx2d.globalAlpha = 1;
}
}
function drawProjectile(pr){
if(pr.invisible) return;
const {x, y} = w2s(pr.x, pr.y);
if(x < -60 || x > W+60 || y < -60 || y > H+60) return;
if(pr.isArrow){
ctx2d.save();
ctx2d.translate(x, y);
ctx2d.rotate(pr.ang || Math.atan2(pr.vy, pr.vx));
ctx2d.strokeStyle = '#69f0ae'; ctx2d.lineWidth = 3;
ctx2d.beginPath(); ctx2d.moveTo(-16, 0); ctx2d.lineTo(10, 0); ctx2d.stroke();
ctx2d.fillStyle = '#ffd54f';
ctx2d.beginPath(); ctx2d.moveTo(14, 0); ctx2d.lineTo(5, -4.5); ctx2d.lineTo(5, 4.5); ctx2d.closePath(); ctx2d.fill();
ctx2d.restore();
return;
}
if(pr.isFireball){
return;
}
const grd = ctx2d.createRadialGradient(x, y, 0, x, y, pr.r*2.2);
grd.addColorStop(0, '#fff'); grd.addColorStop(0.35, pr.color); grd.addColorStop(1, pr.color + '00');
ctx2d.fillStyle = grd;
ctx2d.beginPath(); ctx2d.arc(x, y, pr.r*2.2, 0, Math.PI*2); ctx2d.fill();
}
function drawFX(fx){
const {x, y} = w2s(fx.x !== undefined ? fx.x : (fx.from ? fx.from.x : 0), fx.y !== undefined ? fx.y : (fx.from ? fx.from.y : 0));
const t = Math.min(1, Math.max(0, 1 - fx.life / fx.maxLife));
if(fx.type === 'ring'){
ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 4.5 * (1 - t * 0.5);
ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * t, 0, Math.PI*2); ctx2d.stroke();
ctx2d.globalAlpha = 1;
} else if(fx.type === 'tauntWave'){
ctx2d.save();
for(let k = 0; k < 2; k++){
const rt = Math.min(1, t * 1.15 - k * 0.15);
if(rt <= 0) continue;
ctx2d.strokeStyle = k === 0 ? '#ff5252' : '#ffd54f';
ctx2d.globalAlpha = (1 - rt) * 0.9;
ctx2d.lineWidth = 5 * (1 - rt);
ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * rt, 0, Math.PI * 2); ctx2d.stroke();
}
ctx2d.restore();
} else if(fx.type === 'quake'){
ctx2d.save();
const rays = 8;
for(let i = 0; i < rays; i++){
const a = (i / rays) * Math.PI * 2 + 0.2;
const len = fx.radius * Math.min(1, t * 1.5);
ctx2d.strokeStyle = i % 2 === 0 ? '#ff9800' : '#ffea00';
ctx2d.globalAlpha = 1 - t;
ctx2d.lineWidth = 4 * (1 - t);
ctx2d.beginPath();
ctx2d.moveTo(x, y);
ctx2d.lineTo(x + Math.cos(a + 0.08) * len * 0.5, y + Math.sin(a + 0.08) * len * 0.5);
ctx2d.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
ctx2d.stroke();
}
ctx2d.restore();
} else if(fx.type === 'nova'){
ctx2d.save();
ctx2d.translate(x, y);
ctx2d.rotate(t * 2.5);
ctx2d.strokeStyle = '#80d8ff'; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 3.5;
ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius * t, 0, Math.PI * 2); ctx2d.stroke();
for(let i = 0; i < 8; i++){
const a = (i / 8) * Math.PI * 2;
ctx2d.beginPath();
ctx2d.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
ctx2d.lineTo(Math.cos(a) * fx.radius * t, Math.sin(a) * fx.radius * t);
ctx2d.stroke();
}
ctx2d.restore();
} else if(fx.type === 'trap'){
ctx2d.save();
ctx2d.translate(x, y);
ctx2d.rotate(state.time * 1.8);
ctx2d.strokeStyle = '#ff8a65'; ctx2d.lineWidth = 2.5;
ctx2d.setLineDash([8, 5]);
ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius, 0, Math.PI * 2); ctx2d.stroke();
ctx2d.setLineDash([]);
ctx2d.fillStyle = 'rgba(255,82,82,.16)';
ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius, 0, Math.PI * 2); ctx2d.fill();
ctx2d.restore();
} else if(fx.type === 'meteorImpact'){
const mg = ctx2d.createRadialGradient(x, y, 5, x, y, fx.radius * (0.4 + t * 0.6));
mg.addColorStop(0, '#fff59d'); mg.addColorStop(0.4, fx.color); mg.addColorStop(1, 'rgba(255,60,0,0)');
ctx2d.fillStyle = mg; ctx2d.globalAlpha = (1 - t) * 0.85;
ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * (0.4 + t * 0.6), 0, Math.PI*2); ctx2d.fill();
ctx2d.globalAlpha = 1;
} else if(fx.type === 'trapPulse'){
ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 3.5;
ctx2d.beginPath(); ctx2d.arc(x, y, fx.radius * t, 0, Math.PI*2); ctx2d.stroke();
ctx2d.globalAlpha = 1;
} else if(fx.type === 'dash'){
const from = w2s(fx.from.x, fx.from.y);
const to = w2s(fx.to.x, fx.to.y);
ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 10 * (1-t);
ctx2d.beginPath(); ctx2d.moveTo(from.x, from.y); ctx2d.lineTo(to.x, to.y); ctx2d.stroke();
ctx2d.globalAlpha = 1;
} else if(fx.type === 'slash'){
ctx2d.save(); ctx2d.translate(x, y); ctx2d.rotate(fx.ang);
ctx2d.strokeStyle = fx.color; ctx2d.globalAlpha = 1 - t; ctx2d.lineWidth = 8 * (1-t);
ctx2d.beginPath(); ctx2d.arc(0, 0, fx.radius || 48, -0.75, 0.75); ctx2d.stroke();
ctx2d.restore(); ctx2d.globalAlpha = 1;
} else if(fx.type === 'wultSword'){
const target = w2s(fx.x, fx.y);
if(!fx.hit){
ctx2d.strokeStyle = '#f59e0b'; ctx2d.lineWidth = 2.5;
ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * (0.35 + 0.65 * t), 0, Math.PI * 2); ctx2d.stroke();
ctx2d.fillStyle = 'rgba(245,158,11,.22)';
ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * t, 0, Math.PI * 2); ctx2d.fill();
}
} else if(fx.type === 'meteor'){
const target = w2s(fx.x, fx.y);
if(!fx.hit){
const fallY = target.y - 420 * (1 - t);
ctx2d.strokeStyle = '#ff5722'; ctx2d.lineWidth = 2.5;
ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * (0.3 + 0.7 * t), 0, Math.PI * 2); ctx2d.stroke();
ctx2d.fillStyle = 'rgba(255,110,40,.25)';
ctx2d.beginPath(); ctx2d.arc(target.x, target.y, fx.radius * t, 0, Math.PI * 2); ctx2d.fill();
const fg = ctx2d.createRadialGradient(target.x, fallY, 4, target.x, fallY, 34);
fg.addColorStop(0, '#fff'); fg.addColorStop(0.4, '#ffab00'); fg.addColorStop(1, 'rgba(255,40,0,0)');
ctx2d.fillStyle = fg;
ctx2d.beginPath(); ctx2d.arc(target.x, fallY, 34, 0, Math.PI * 2); ctx2d.fill();
}
} else if(fx.type === 'towerDashWarn'){
const p1 = w2s(fx.x1, fx.y1), p2 = w2s(fx.x2, fx.y2);
const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
ctx2d.save();
ctx2d.translate(p1.x, p1.y);
ctx2d.rotate(fx.ang);
ctx2d.fillStyle = 'rgba(255,23,68,0.22)';
ctx2d.strokeStyle = '#ff5252'; ctx2d.lineWidth = 2.4;
ctx2d.beginPath(); ctx2d.roundRect(0, -34, len, 68, 12); ctx2d.fill(); ctx2d.stroke();
ctx2d.fillStyle = 'rgba(255,82,82,0.45)';
ctx2d.beginPath(); ctx2d.roundRect(0, -34, len * t, 68, 12); ctx2d.fill();
ctx2d.restore();
} else if(fx.type === 'towerBlastWarn'){
const c = w2s(fx.x, fx.y);
ctx2d.save();
ctx2d.strokeStyle = '#ff1744'; ctx2d.lineWidth = 2.8;
ctx2d.beginPath(); ctx2d.arc(c.x, c.y, fx.radius, 0, Math.PI * 2); ctx2d.stroke();
ctx2d.fillStyle = 'rgba(255,23,68,0.30)';
ctx2d.beginPath(); ctx2d.arc(c.x, c.y, fx.radius * t, 0, Math.PI * 2); ctx2d.fill();
ctx2d.restore();
} else if(fx.type === 'arrow'){
const ay = fx.y + (fx.targetY - fx.y) * t;
const screen = w2s(fx.x, ay);
ctx2d.strokeStyle = fx.color; ctx2d.lineWidth = 3.2;
ctx2d.beginPath(); ctx2d.moveTo(screen.x, screen.y - 14); ctx2d.lineTo(screen.x, screen.y + 12); ctx2d.stroke();
ctx2d.fillStyle = '#ffd54f';
ctx2d.beginPath(); ctx2d.moveTo(screen.x, screen.y + 15); ctx2d.lineTo(screen.x - 3.5, screen.y + 9); ctx2d.lineTo(screen.x + 3.5, screen.y + 9); ctx2d.closePath(); ctx2d.fill();
}
}
function drawParticles(){
for(const pa of state.particles){
const {x, y} = w2s(pa.x, pa.y);
ctx2d.globalAlpha = Math.max(0, pa.life / pa.maxLife);
ctx2d.fillStyle = pa.color;
ctx2d.beginPath(); ctx2d.arc(x, y, pa.r, 0, Math.PI*2); ctx2d.fill();
}
ctx2d.globalAlpha = 1;
}
function drawDamageNums(){
ctx2d.font = 'bold 14px system-ui'; ctx2d.textAlign = 'center';
for(const d of state.damageNums){
const {x, y} = w2s(d.x, d.y);
ctx2d.globalAlpha = Math.max(0, d.life / 0.9);
ctx2d.fillStyle = 'rgba(0,0,0,.7)'; ctx2d.fillText(d.val, x+1, y+1);
ctx2d.fillStyle = d.color; ctx2d.fillText(d.val, x, y);
}
ctx2d.globalAlpha = 1;
}
function drawFloatingTexts(){
ctx2d.font = 'bold 13px system-ui'; ctx2d.textAlign = 'center';
for(const ft of state.floatingTexts){
const {x, y} = w2s(ft.x, ft.y);
ctx2d.globalAlpha = Math.max(0, ft.life / 1.2);
ctx2d.fillStyle = 'rgba(0,0,0,.7)'; ctx2d.fillText(ft.text, x+1, y+1);
ctx2d.fillStyle = ft.color; ctx2d.fillText(ft.text, x, y);
}
ctx2d.globalAlpha = 1;
}
function drawAmbient(){
if(state.mode === 'campaign') return;
for(const ap of state.ambientParticles){
const {x, y} = w2s(ap.x, ap.y);
ctx2d.globalAlpha = Math.max(0, ap.life / ap.maxLife) * 0.7;
ctx2d.fillStyle = ap.color;
ctx2d.save(); ctx2d.translate(x, y); ctx2d.rotate(ap.rot);
if(ap.type === 'leaf'){ ctx2d.beginPath(); ctx2d.ellipse(0, 0, ap.size*1.5, ap.size*0.7, 0, 0, Math.PI*2); ctx2d.fill(); }
else { ctx2d.beginPath(); ctx2d.arc(0, 0, ap.size*0.5, 0, Math.PI*2); ctx2d.fill(); }
ctx2d.restore();
}
ctx2d.globalAlpha = 1;
}
function drawHeroGhosts(){
if(!state.ghosts || !state.ghosts.length) return;
for(const g of state.ghosts){
const {x, y} = w2s(g.x, g.y);
const a = Math.max(0, Math.min(0.42, (g.life / (g.maxLife || 0.22)) * 0.42));
ctx2d.save();
ctx2d.globalAlpha = a;
if(is3DHeroClass(g.cls) && !archer3d.failed){
const sk = getEffectiveSkin(g.cls, g.skinKey, save.gender || 'female');
ctx2d.strokeStyle = sk.accent || '#38bdf8';
ctx2d.lineWidth = 2.5;
ctx2d.beginPath(); ctx2d.ellipse(x, y + 6, 18, 9, 0, 0, Math.PI * 2); ctx2d.stroke();
} else {
drawHeroModel(ctx2d, x, y, 20, g.cls, g.skinKey, g.walkAnim, g.facing, state.time, null, 0);
}
ctx2d.restore();
}
}
function drawSkillAimIndicator(){
const aim = state.aim, p = state.player;
if(!aim || !aim.dragged || !p) return;
const meta = getAbilityAimMeta(aim.id);
const col = aim.cancel ? '#ff5252' : meta.color;
const {x: px, y: py} = w2s(p.x, p.y);
ctx2d.save();
if(meta.kind === 'self'){
ctx2d.strokeStyle = col;
ctx2d.lineWidth = 2.6;
ctx2d.fillStyle = col + '22';
ctx2d.beginPath(); ctx2d.arc(px, py, meta.radius, 0, Math.PI * 2); ctx2d.fill(); ctx2d.stroke();
} else if(meta.kind === 'point'){
ctx2d.setLineDash([7, 5]);
ctx2d.strokeStyle = col + '88';
ctx2d.lineWidth = 1.6;
ctx2d.beginPath(); ctx2d.arc(px, py, meta.range, 0, Math.PI * 2); ctx2d.stroke();
ctx2d.setLineDash([]);
const distP = 60 + (meta.range - 60) * Math.max(0.2, aim.distRatio || 0.7);
const tx = px + Math.cos(aim.ang) * distP;
const ty = py + Math.sin(aim.ang) * distP;
ctx2d.strokeStyle = col + '66'; ctx2d.lineWidth = 2;
ctx2d.beginPath(); ctx2d.moveTo(px, py); ctx2d.lineTo(tx, ty); ctx2d.stroke();
ctx2d.fillStyle = col + '2e'; ctx2d.strokeStyle = col; ctx2d.lineWidth = 2.6;
ctx2d.beginPath(); ctx2d.arc(tx, ty, meta.radius, 0, Math.PI * 2); ctx2d.fill(); ctx2d.stroke();
ctx2d.beginPath(); ctx2d.arc(tx, ty, 6, 0, Math.PI * 2); ctx2d.fillStyle = col; ctx2d.fill();
} else if(meta.kind === 'cone'){
const len = meta.range;
ctx2d.fillStyle = col + '28';
ctx2d.strokeStyle = col;
ctx2d.lineWidth = 2.2;
ctx2d.beginPath();
ctx2d.moveTo(px, py);
ctx2d.arc(px, py, len, aim.ang - 0.32, aim.ang + 0.32);
ctx2d.closePath();
ctx2d.fill(); ctx2d.stroke();
const ex = px + Math.cos(aim.ang) * len, ey = py + Math.sin(aim.ang) * len;
ctx2d.beginPath(); ctx2d.moveTo(px, py); ctx2d.lineTo(ex, ey); ctx2d.stroke();
} else {
const len = aim.id === 'bash' ? (90 + 150 * Math.max(0.25, aim.distRatio || 0.75)) : meta.range;
ctx2d.save();
ctx2d.translate(px, py);
ctx2d.rotate(aim.ang);
ctx2d.fillStyle = col + '28';
ctx2d.strokeStyle = col;
ctx2d.lineWidth = 2.4;
ctx2d.beginPath();
ctx2d.roundRect(0, -18, len, 36, 12);
ctx2d.fill(); ctx2d.stroke();
ctx2d.fillStyle = col;
ctx2d.beginPath();
ctx2d.moveTo(len + 14, 0); ctx2d.lineTo(len - 6, -15); ctx2d.lineTo(len - 6, 15);
ctx2d.closePath(); ctx2d.fill();
ctx2d.restore();
}
ctx2d.restore();
}
function drawArenaCountdownOverlay(){
const cw = canvas.width, ch = canvas.height;
ctx2d.save();
ctx2d.fillStyle = 'rgba(2, 6, 23, 0.55)';
ctx2d.fillRect(0, 0, cw, ch);
ctx2d.textAlign = 'center';
ctx2d.textBaseline = 'middle';
if(state.arenaGathering){
const info = state.arenaGatherInfo || { active: 1, total: 1 };
ctx2d.font = '900 24px system-ui, sans-serif';
ctx2d.fillStyle = '#7ce8ff';
ctx2d.fillText('⏳ AGUARDANDO JOGADORES...', cw / 2, ch / 2 - 18);
ctx2d.font = '800 15px system-ui, sans-serif';
ctx2d.fillStyle = '#e2e8f0';
ctx2d.fillText(`Jogadores ativos na arena: ${info.active}/${info.total}`, cw / 2, ch / 2 + 18);
} else if(state.arenaCountdown > 0){
const sec = Math.max(1, Math.ceil(state.arenaCountdown));
ctx2d.font = '900 72px system-ui, sans-serif';
ctx2d.fillStyle = '#fbbf24';
ctx2d.shadowColor = 'rgba(0,0,0,0.85)';
ctx2d.shadowBlur = 16;
ctx2d.fillText(String(sec), cw / 2, ch / 2 - 14);
ctx2d.shadowBlur = 0;
ctx2d.font = '900 16px system-ui, sans-serif';
ctx2d.fillStyle = '#ffffff';
ctx2d.fillText('PREPARE-SE! TODOS COMEÇAM JUNTOS', cw / 2, ch / 2 + 38);
}
ctx2d.restore();
}

/* ============================================================
   RENDER PRINCIPAL
   ============================================================ */
function render(){
const shakeX = state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0;
const shakeY = state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0;
ctx2d.save();
try {
ctx2d.translate(shakeX, shakeY);
renderArcher3D(shakeX, shakeY);
drawWorld();
drawAmbient();
for(const t of state.traps) drawTrap(t);
for(const fx of state.fx) if(fx.type === 'trap' || fx.type === 'rain') drawFX(fx);
drawSkillAimIndicator();
drawHeroGhosts();
const entities = [];
if(state.mode === 'sanctuary'){
drawSanctuaryZones();
for(const op of (state.sanctuaryOthers || [])){
entities.push({y: op.y || 0, draw: () => drawSingleSanctuaryOther(op)});
}
}
for(const e of state.enemies) entities.push({y: e.y, draw: () => drawEnemy(e)});
if(state.player && state.player.hp > 0) entities.push({y: state.player.y, draw: () => drawPlayerEntity(state.player)});
entities.sort((a,b) => a.y - b.y);
for(const en of entities) en.draw();
for(const pr of state.projectiles) drawProjectile(pr);
for(const pr of state.enemyProjectiles) drawProjectile(pr);
for(const fx of state.fx) if(fx.type !== 'trap' && fx.type !== 'rain') drawFX(fx);
drawParticles();
drawDamageNums();
drawFloatingTexts();
if(state.mode === 'sanctuary') drawSanctuaryMinimap();
} finally {
ctx2d.restore();
}
if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)){
drawArenaCountdownOverlay();
}
}
/* ============================================================
   GAME LOOP
   ============================================================ */
let _perfFpsFrames = 0, _perfFpsAcc = 0;
function gameLoop(t){
requestAnimationFrame(gameLoop);
const rawDt = (t - state.lastT) / 1000 || 0;
const dt = Math.min(0.05, rawDt);
state.lastT = t;
if (state.gameStarted && !state.gameOver && rawDt > 0 && rawDt < 0.25 && archer3d.ready && !archer3d._lowPerfMode) {
_perfFpsFrames++;
_perfFpsAcc += rawDt;
if (_perfFpsAcc >= 1.6) {
const avgFps = _perfFpsFrames / _perfFpsAcc;
if (avgFps < 38) {
archer3d._lowPerfMode = true;
if (archer3d.renderer) archer3d.renderer.setPixelRatio(1);
}
_perfFpsFrames = 0;
_perfFpsAcc = 0;
}
}
try {
if(state.gameStarted && !state.gameOver) update(dt);
} catch(err){ console.error('update err:', err); }
const inLobby = !state.gameStarted && document.getElementById('modePicker')?.classList.contains('show');
if(inLobby && archer3d.canvas) archer3d.canvas.style.display = 'none';
if(!inLobby){
try { render(); } catch(err){ console.error('render err:', err); }
}
}
requestAnimationFrame((t) => { state.lastT = t; requestAnimationFrame(gameLoop); });

/* ============================================================
   HUD / ABILITIES
   ============================================================ */
function refreshAllBalances(){
const sg = document.getElementById('shopGold'); if(sg) sg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const sd = document.getElementById('shopDiamonds'); if(sd) sd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const mg = document.getElementById('mountGold'); if(mg) mg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const md = document.getElementById('mountDiamonds'); if(md) md.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const bd = document.getElementById('buyDiaBalance'); if(bd) bd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const ssd = document.getElementById('stonesShopDia'); if(ssd) ssd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const fg = document.getElementById('forgeGold'); if(fg) fg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const gb = document.getElementById('gemBalance');
if(gb && save.gems) gb.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
updateCheckinDot();
updateEventsDot();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function updateHUD(){
refreshAllBalances();
if(!state.player) return;
const p = state.player;
document.getElementById('hpBar').style.width = (p.hp / p.maxHp * 100) + '%';
document.getElementById('hpTxt').textContent = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxHp);
document.getElementById('mpBar').style.width = (p.mp / p.maxMp * 100) + '%';
document.getElementById('mpTxt').textContent = Math.max(0, Math.round(p.mp)) + '/' + Math.round(p.maxMp);
const need = xpNeeded(save.level);
const isMaxLv = save.level >= MAX_PLAYER_LEVEL;
document.getElementById('xpBar').style.width = isMaxLv ? '100%' : (save.xp / need * 100) + '%';
document.getElementById('xpTxt').textContent = isMaxLv ? 'NÍVEL MÁX (80)' : (save.xp + '/' + need);
document.getElementById('levelBadge').textContent = 'Lv ' + save.level;
document.getElementById('powerBadge').textContent = '⚡ Poder: ' + calcPlayerPower().toLocaleString('pt-BR');
document.getElementById('diaBadge').innerHTML = diaIconSVG(14) + ' ' + (save.diamonds || 0);
document.getElementById('gemWhite').textContent = save.gems.white;
document.getElementById('gemGreen').textContent = save.gems.green;
document.getElementById('gemYellow').textContent = save.gems.yellow;
document.getElementById('gemRed').textContent = save.gems.red;
updateCheckinDot();
updateEventsDot();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function buildAbilities(){
if(!state.player) return;
const cont = document.getElementById('abilities');
cont.innerHTML = '';
const ab = CLASSES[state.player.cls].abilities;
const cancelEl = document.getElementById('aimCancelZone');
const knobEl = document.getElementById('aimKnob');
if(cancelEl){ cancelEl.classList.remove('show', 'hot'); }
if(knobEl){ knobEl.style.display = 'none'; knobEl.classList.remove('cancel'); }
state.aim = null;
ab.forEach((a, i) => {
const btn = document.createElement('button');
btn.className = 'ab' + (i === 2 ? ' ulti' : '');
btn.id = 'ab_' + a.id;
btn.innerHTML = `<span class="icon">${abilityIconSVG(a.id)}</span><span class="nm">${a.name.split(' ')[0]}</span><div class="cd" style="display:none"></div>`;
let lastCastTap = 0;
btn.addEventListener('pointerdown', (ev) => {
ev.preventDefault();
const now = Date.now();
if(now - lastCastTap < 90) return;
lastCastTap = now;
if(!state.player || state.gameOver) return;
const cd = state.player.cooldowns[a.id] || 0;
if(cd > 0 || state.player.mp < a.mp || state.player.stun > 0) return;
castAbility(state.player, a.id);
});
btn.addEventListener('click', (ev) => ev.preventDefault());
cont.appendChild(btn);
});
updateAbilityButtons();
}
function updateAbilityButtons(){
if(!state.player) return;
const cont = document.getElementById('abilities');
if(cont && cont.children.length === 0 && state.gameStarted && !state.gameOver && state.mode !== 'sanctuary'){
buildAbilities();
return;
}
const ab = CLASSES[state.player.cls].abilities;
for(const a of ab){
const btn = document.getElementById('ab_' + a.id);
if(!btn) continue;
const cd = state.player.cooldowns[a.id] || 0;
const cdEl = btn.querySelector('.cd');
const canUse = cd <= 0 && state.player.mp >= a.mp && state.player.stun <= 0;
btn.classList.toggle('disabled', !canUse);
if(cd > 0){ cdEl.style.display = 'flex'; cdEl.textContent = Math.ceil(cd); }
else { cdEl.style.display = 'none'; }
}
}

/* ============================================================
   JOYSTICK
   ============================================================ */
(function setupJoystick(){
const joy = document.getElementById('joy');
const knob = document.getElementById('joyKnob');
let active = false, pointerId = null, cx = 0, cy = 0;
const maxR = 50;
function computeCenter(){ const r = joy.getBoundingClientRect(); cx = r.left + r.width/2; cy = r.top + r.height/2; }
function start(e){ if(active) return; e.preventDefault(); active = true; pointerId = e.pointerId; try { joy.setPointerCapture(pointerId); } catch(err){} computeCenter(); move(e); }
function move(e){
if(!active || e.pointerId !== pointerId) return;
e.preventDefault();
const screenDx = e.clientX - cx, screenDy = e.clientY - cy;
let dx = screenDx, dy = screenDy;
if(isRotated){ dx = screenDy; dy = -screenDx; }
const d = Math.hypot(dx, dy), clamped = Math.min(d, maxR);
let nx = 0, ny = 0;
if(d > 0.1){ nx = dx / d * clamped; ny = dy / d * clamped; const mag = clamped / maxR; state.input.joy.x = dx / d * mag; state.input.joy.y = dy / d * mag; }
else { state.input.joy.x = 0; state.input.joy.y = 0; }
knob.style.transform = `translate(${nx}px, ${ny}px)`;
}
function end(e){
if(!active) return;
if(e && e.pointerId !== undefined && e.pointerId !== pointerId) return;
active = false;
if(pointerId !== null){ try { joy.releasePointerCapture(pointerId); } catch(err){} }
pointerId = null; knob.style.transform = 'translate(0,0)';
state.input.joy.x = 0; state.input.joy.y = 0;
}
joy.addEventListener('pointerdown', start);
joy.addEventListener('pointermove', move);
joy.addEventListener('pointerup', end);
joy.addEventListener('pointercancel', end);
})();

/* ============================================================
   BOTÕES ATK / DASH
   ============================================================ */
(function setupAtkBtn(){
const btn = document.getElementById('atkBtn');
let lastTap = 0;
function tap(e){ e.preventDefault(); const now = Date.now(); if(now - lastTap < 60) return; lastTap = now; tryBasicAttack(); }
btn.addEventListener('pointerdown', tap);
btn.addEventListener('click', (e) => e.preventDefault());
})();
(function setupDashBtn(){
const btn = document.getElementById('dashBtn');
btn.addEventListener('pointerdown', (e) => { e.preventDefault(); tryDash(); });
btn.addEventListener('click', (e) => e.preventDefault());
})();

/* ============================================================
   TECLADO FÍSICO
   ============================================================ */
window.addEventListener('keydown', (e) => {
if(vkbTarget){
if(e.key === 'Escape'){ closeVKB(); return; }
if(e.key === 'Enter'){
e.preventDefault();
closeVKB();
return;
}
if(e.key === 'Backspace'){ e.preventDefault(); vkbType('BACK'); return; }
if(e.key.length === 1 && !e.ctrlKey && !e.metaKey){ e.preventDefault(); vkbType(e.key); return; }
return;
}
const k = e.key.toLowerCase();
state.keys[k] = true;
if(k === 'j' || k === ' ') { e.preventDefault(); tryBasicAttack(); }
if(k === 'shift') { e.preventDefault(); tryDash(); }
if(state.player){
const ab = CLASSES[state.player.cls].abilities;
if(k === '1') castAbility(state.player, ab[0].id);
if(k === '2') castAbility(state.player, ab[1].id);
if(k === '3') castAbility(state.player, ab[2].id);
}
});
window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });

/* ============================================================
   MODAIS (ABRIR / FECHAR)
   ============================================================ */
function openModal(id){ if(id !== 'quickSkinWingModal' && id !== 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el) el.classList.add('show'); }
function closeModal(id){ if(id === 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el) el.classList.remove('show'); }

/* ============================================================
   TECLADO VIRTUAL HORIZONTAL (#vkb)
   ============================================================ */
let vkbTarget = null, vkbShift = false;
const VKB_ROWS = [
['1','2','3','4','5','6','7','8','9','0'],
['q','w','e','r','t','y','u','i','o','p'],
['a','s','d','f','g','h','j','k','l','BACK'],
['SHIFT','z','x','c','v','b','n','m','_','OK']
];
function renderVKBRows(){
const cont = document.getElementById('vkbRows');
if(!cont) return;
cont.innerHTML = '';
VKB_ROWS.forEach((row, rIdx) => {
const rDiv = document.createElement('div');
rDiv.className = 'vkb-row';
row.forEach(key => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'vkb-key';
if(key === 'BACK'){ btn.className += ' wide'; btn.textContent = '⌫'; }
else if(key === 'SHIFT'){ btn.className += ' wide' + (vkbShift ? ' shift-on' : ''); btn.textContent = '⇧'; }
else if(key === 'OK'){ btn.className += ' ok'; btn.textContent = '✓ OK'; }
else { btn.textContent = vkbShift ? key.toUpperCase() : key; }
btn.addEventListener('pointerdown', (ev) => {
ev.preventDefault();
ev.stopPropagation();
if(key === 'SHIFT'){ vkbShift = !vkbShift; renderVKBRows(); }
else if(key === 'OK'){
closeVKB();
} else if(key === 'BACK'){ vkbType('BACK'); }
else { vkbType(vkbShift ? key.toUpperCase() : key); }
});
rDiv.appendChild(btn);
});
if(rIdx === 3 && vkbTarget && (vkbTarget.id === 'charName' || vkbTarget.id === 'onlineChatInput' || vkbTarget.id === 'clanNameInput')){
const sp = document.createElement('button');
sp.type = 'button'; sp.className = 'vkb-key space'; sp.textContent = 'Espaço';
sp.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); vkbType(' '); });
rDiv.insertBefore(sp, rDiv.lastChild);
}
cont.appendChild(rDiv);
});
}
function updateVKBPreview(){
const prev = document.getElementById('vkbPreview');
if(!prev || !vkbTarget) return;
const val = vkbTarget.value || '';
prev.textContent = vkbTarget.type === 'password' ? '•'.repeat(val.length) : (val || '...');
prev.style.color = val ? '#fff' : '#777';
}
function vkbType(ch){
if(!vkbTarget) return;
const max = parseInt(vkbTarget.getAttribute('maxlength') || '20', 10);
if(ch === 'BACK'){
vkbTarget.value = vkbTarget.value.slice(0, -1);
} else if(vkbTarget.value.length < max){
vkbTarget.value += ch;
}
vkbTarget.dispatchEvent(new Event('input', { bubbles: true }));
updateVKBPreview();
}
let _vkbTarget = null, _vkbShift = false, _vkbMode = 'abc';
function isPortraitRotated(){ return window.innerHeight > window.innerWidth; }
function renderVKB(){
const box = document.getElementById('vkb');
if(!box || !_vkbTarget) return;
const rows = _vkbMode === '123'
? [
['1','2','3','4','5','6','7','8','9','0'],
['@','#','$','_','&','-','+','(',')','/'],
['ABC','.',',','!','?',':','*','⌫']
]
: [
['q','w','e','r','t','y','u','i','o','p'],
['a','s','d','f','g','h','j','k','l'],
['⇧','z','x','c','v','b','n','m','⌫'],
['123',' ','OK']
];
const val = _vkbTarget.value || '';
const ph = _vkbTarget.getAttribute('placeholder') || 'Digite aqui';
box.innerHTML = `
<div class="vkb-bar">
<span class="vkb-label">⌨️ ${ph}</span>
<div class="vkb-preview">${val ? val.replace(/</g,'&lt;') : '<span style="opacity:.45">...</span>'}</div>
<button type="button" class="vkb-close" id="vkbDoneBtn">Fechar</button>
</div>` + rows.map(r => `<div class="vkb-row">${r.map(k => {
let label = k, cls = 'vkb-key';
if(k === ' '){ label = 'ESPAÇO'; cls += ' space'; }
else if(k === 'OK'){ cls += ' ok'; }
else if(k === '⇧'){ cls += ' wide' + (_vkbShift ? ' shift-on' : ''); }
else if(k === '⌫' || k === '123' || k === 'ABC'){ cls += ' wide'; }
else if(_vkbShift && /^[a-z]$/.test(k)) label = k.toUpperCase();
return `<button type="button" class="${cls}" data-k="${k}">${label}</button>`;
}).join('')}</div>`).join('');
const doneBtn = document.getElementById('vkbDoneBtn');
if(doneBtn) doneBtn.onclick = (ev) => { ev.preventDefault(); closeVKB(); };
box.querySelectorAll('.vkb-key').forEach(btn => {
btn.onclick = (ev) => {
ev.preventDefault();
if(!_vkbTarget) return;
const k = btn.getAttribute('data-k');
const maxLen = parseInt(_vkbTarget.getAttribute('maxlength') || '64', 10);
if(k === 'OK'){ closeVKB(); return; }
if(k === '123'){ _vkbMode = '123'; renderVKB(); return; }
if(k === 'ABC'){ _vkbMode = 'abc'; renderVKB(); return; }
if(k === '⇧'){ _vkbShift = !_vkbShift; renderVKB(); return; }
let cur = _vkbTarget.value || '';
if(k === '⌫'){
cur = cur.slice(0, -1);
} else {
const ch = (_vkbShift && /^[a-z]$/.test(k)) ? k.toUpperCase() : k;
if(cur.length < maxLen) cur += ch;
if(_vkbShift && /^[a-z]$/.test(k)) _vkbShift = false;
}
_vkbTarget.value = cur;
_vkbTarget.dispatchEvent(new Event('input', { bubbles: true }));
renderVKB();
};
});
}
function openVKB(inputEl){
if(!inputEl) return;
if(!isPortraitRotated()){
inputEl.removeAttribute('readonly');
inputEl.removeAttribute('inputmode');
try { inputEl.focus(); } catch(e){}
return;
}
_vkbTarget = inputEl;
_vkbShift = (inputEl.value || '').length === 0;
_vkbMode = 'abc';
inputEl.setAttribute('readonly', 'readonly');
inputEl.setAttribute('inputmode', 'none');
const box = document.getElementById('vkb');
if(box) box.classList.add('show');
const mod = inputEl.closest('.modal');
if(mod) mod.classList.add('vkb-open');
renderVKB();
}
function closeVKB(){
const box = document.getElementById('vkb');
if(box) box.classList.remove('show');
document.querySelectorAll('.modal.vkb-open').forEach(m => m.classList.remove('vkb-open'));
_vkbTarget = null;
}
(function setupLandscapeKeyboardRouter(){
document.addEventListener('pointerdown', (e) => {
const t = e.target;
if(!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA')) return;
if(t.type === 'range' || t.type === 'checkbox' || t.type === 'radio') return;
if(isPortraitRotated()){
e.preventDefault();
openVKB(t);
}
});
document.addEventListener('focusin', (e) => {
const t = e.target;
if(!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA')) return;
if(t.type === 'range' || t.type === 'checkbox' || t.type === 'radio') return;
if(isPortraitRotated()){
t.setAttribute('readonly', 'readonly');
t.setAttribute('inputmode', 'none');
try { t.blur(); } catch(err){}
openVKB(t);
} else {
t.removeAttribute('readonly');
t.removeAttribute('inputmode');
document.body.classList.add('kb-active');
setTimeout(() => { layout(); }, 180);
}
});
document.addEventListener('focusout', () => {
setTimeout(() => {
const a = document.activeElement;
if(!a || (a.tagName !== 'INPUT' && a.tagName !== 'TEXTAREA')){
document.body.classList.remove('kb-active');
layout();
}
}, 120);
});
})();

/* ============================================================
   VERIFICAÇÃO DE NOMES DUPLICADOS
   ============================================================ */
function findAccountKey(username){
const accounts = loadAccounts();
const target = username.trim().toLowerCase();
return Object.keys(accounts).find(k => k.trim().toLowerCase() === target) || null;
}
function isCharNameTaken(name, currentOwner){
const target = name.trim().toLowerCase();
const accounts = loadAccounts();
for(const accKey of Object.keys(accounts)){
if(currentOwner && accKey.toLowerCase() === currentOwner.toLowerCase()) continue;
const s = loadUserSave(accKey);
if(s && s.charName && s.charName.trim().toLowerCase() === target) return true;
}
return false;
}

/* ============================================================
   SPLASH / LOADING SCREEN
   ============================================================ */
function loadLobbyBgFromGLBAsync(){
if(lobbyBgImg.ready) return Promise.resolve(true);
loadLobbyBgFromGLB();
return new Promise((resolve) => {
const start = performance.now();
const chk = () => {
if(lobbyBgImg.ready || (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) || (performance.now() - start) > 25000) resolve(true);
else {
if(!lobbyBgImg.loading && !lobbyBgImg.ready) loadLobbyBgFromGLB();
setTimeout(chk, 80);
}
};
chk();
});
}
function preloadGameAssetsForClass(cls, includeSkillsAndMobs = false){
const targetForPreload = includeSkillsAndMobs ? 'all' : cls;
const tasks = [preloadClassAssets(targetForPreload), loadLobbyBgFromGLBAsync()];
if(includeSkillsAndMobs || cls === 'all'){
setTimeout(() => {
try {
preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_guerreiro_sombrio.glb');
preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_atirador_arcano.glb');
} catch (e) {}
}, 400);
}
return Promise.allSettled(tasks);
}
let splashTimer = null, splashHideTimer = null;
function _ensureSplashRetryBtn(splash, onRetry){
let btn = document.getElementById('splashRetryBtn');
if(!btn && splash){
btn = document.createElement('button');
btn.id = 'splashRetryBtn';
btn.type = 'button';
btn.textContent = 'Tentar novamente';
btn.style.cssText = 'display:none;margin-top:14px;padding:10px 22px;border-radius:10px;border:1px solid #fbbf24;background:rgba(251,191,36,0.16);color:#fef3c7;font-weight:800;font-size:13px;cursor:pointer;';
splash.appendChild(btn);
}
if(btn) btn.onclick = onRetry;
return btn;
}
function runLoadingScreen(tagline, durationMs, onDone, opts = {}){
closeVKB();
if(splashHideTimer){ clearTimeout(splashHideTimer); splashHideTimer = null; }
const splash = document.getElementById('splash');
const bar = document.getElementById('splashBar');
const txt = document.getElementById('splashLoadTxt');
const tag = document.getElementById('splashTagline');
if(tag) tag.textContent = tagline || 'APRESENTA';
splash.classList.remove('hide');
splash.style.display = 'flex';
bar.style.width = '0%';
txt.textContent = 'Carregando... 0%';
const targetCls = opts.cls !== undefined ? opts.cls : ((typeof save !== 'undefined' && save && save.cls) ? save.cls : 'all');
const includeExtras = !!opts.includeSkillsAndMobs;
const requireCore = includeExtras || targetCls === 'all';
const maxWaitMs = opts.maxWaitMs || (requireCore ? 45000 : 25000);
let finished = false;
let lastRetryAt = 0;
const checkAllReady = () => {
if(requireCore) return areCore3DModelsReady() && lobbyBgImg.ready;
return isClassAssetsReady(targetCls);
};
let assetsReady = checkAllReady();
const retryBtn = _ensureSplashRetryBtn(splash, () => {
if(retryBtn) retryBtn.style.display = 'none';
lastRetryAt = performance.now();
lobbyBgImg.attempts = 0;
lobbyBgImg.failed = false;
txt.textContent = 'Reconectando e baixando arquivos 3D...';
preloadGameAssetsForClass(targetCls, includeExtras).catch(() => {});
});
if(retryBtn) retryBtn.style.display = 'none';
const triggerDownload = () => {
preloadGameAssetsForClass(targetCls, includeExtras)
.then(() => { if(checkAllReady()) assetsReady = true; })
.catch(() => {});
};
window._on3DAssetProgress = () => {
if(checkAllReady()) assetsReady = true;
};
if(!assetsReady) triggerDownload();
const start = performance.now();
if(splashTimer) cancelAnimationFrame(splashTimer);
function step(now){
if(finished) return;
const elapsed = now - start;
if(checkAllReady()) assetsReady = true;
const stats = (typeof get3DDownloadStats === 'function') ? get3DDownloadStats() : { total: 0, done: 0, failed: 0, cached: 0 };
const ratio3d = stats.total > 0 ? Math.min(1, stats.done / stats.total) : 0;
if(!assetsReady && !requireCore && elapsed >= maxWaitMs){
assetsReady = true;
}
let pct;
if(assetsReady){
pct = Math.min(100, (elapsed / Math.max(1, durationMs)) * 100);
txt.textContent = 'Carregando... ' + Math.round(pct) + '%';
if(retryBtn) retryBtn.style.display = 'none';
} else {
const timePct = Math.min(82, (elapsed / Math.max(1, durationMs)) * 55 + ratio3d * 40);
const modelPct = stats.total > 0 ? Math.min(96, ratio3d * 90 + (lobbyBgImg.ready ? 6 : 0)) : timePct;
pct = Math.max(Math.min(96, Math.max(timePct, modelPct)), 5);
const offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
if(offline){
txt.textContent = 'Sem internet • aguardando conexão para baixar 3D...';
if(retryBtn) retryBtn.style.display = 'inline-block';
} else if(stats.total > 0){
txt.textContent = `Baixando personagens e cenário (${stats.done}/${stats.total})... ${Math.round(pct)}%`;
} else {
txt.textContent = 'Preparando personagens e cenário 3D... ' + Math.round(pct) + '%';
}
if(requireCore && elapsed >= maxWaitMs && (now - lastRetryAt) > 12000){
if(retryBtn) retryBtn.style.display = 'inline-block';
txt.textContent = 'Conexão lenta ao baixar modelos 3D (' + stats.done + '/' + Math.max(1, stats.total) + ')';
} else if(requireCore && elapsed > 8000 && (now - lastRetryAt) > 10000 && !offline){
lastRetryAt = now;
if(!lobbyBgImg.ready && !lobbyBgImg.loading){ lobbyBgImg.attempts = 0; lobbyBgImg.failed = false; }
triggerDownload();
}
}
bar.style.width = pct.toFixed(1) + '%';
if(elapsed < durationMs || !assetsReady){
splashTimer = requestAnimationFrame(step);
} else {
finished = true;
bar.style.width = '100%';
txt.textContent = 'Carregando... 100%';
if(retryBtn) retryBtn.style.display = 'none';
splash.classList.add('hide');
splashHideTimer = setTimeout(() => { splash.style.display = 'none'; splashHideTimer = null; }, 500);
if(onDone) onDone();
}
}
splashTimer = requestAnimationFrame(step);
}

/* ============================================================
   CRIAÇÃO DE PERSONAGEM
   ============================================================ */
let pendingClass = null, pendingName = '', pendingGender = 'male';
function updateConfirmBtn(){ const btn = document.getElementById('confirmCharBtn'); if(btn) btn.disabled = !(pendingClass && pendingName.length >= 3); }
function setPendingGender(g){
pendingGender = g;
const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
if(mb) mb.classList.toggle('active', g === 'male');
if(fb) fb.classList.toggle('active', g === 'female');
Audio.sfx.click();
renderClassCards();
}
let _classPickerAnimId = null;
function stopClassPickerHeroAnim(){
if(_classPickerAnimId){ cancelAnimationFrame(_classPickerAnimId); _classPickerAnimId = null; }
}
function startClassPickerHeroAnim(){
stopClassPickerHeroAnim();
try { preloadClassAssets('all'); } catch(e){}
const modal = document.getElementById('classPicker');
if(!modal) return;
const canvases = [
{ cls: 'archer', cv: document.getElementById('classPickerCanvas_archer') },
{ cls: 'warrior', cv: document.getElementById('classPickerCanvas_warrior') },
{ cls: 'mage', cv: document.getElementById('classPickerCanvas_mage') }
].filter(x => x.cv);
if(!canvases.length) return;
function frame(now){
if(!modal.classList.contains('show') || !document.body.contains(canvases[0].cv)){ _classPickerAnimId = null; return; }
_classPickerAnimId = requestAnimationFrame(frame);
const t = now * 0.001;
const prevFlag = window._usingLobbyPreview;
window._usingLobbyPreview = true;
try {
for (let i = 0; i < canvases.length; i++) {
const item = canvases[i];
const c2 = item.cv.getContext('2d');
c2.setTransform(1, 0, 0, 1, 0, 0);
c2.clearRect(0, 0, item.cv.width, item.cv.height);
const drew = drawArcher3DPreview(c2, item.cv.width * 0.5, item.cv.height * 0.56, 134, {
cls: item.cls,
gender: item.cls === 'mage' ? 'male' : 'female',
skinKey: save.equippedSkin || 'default',
wingKey: null,
isMounted: false,
yaw: Math.sin(t * 1.1 + i * 0.7) * 0.25
});
if (!drew) {
c2.save();
const cx = item.cv.width * 0.5, cy = item.cv.height * 0.52;
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 3;
c2.beginPath();
c2.arc(cx, cy, 22, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.fillStyle = '#fde047';
c2.font = '700 11px sans-serif';
c2.textAlign = 'center';
c2.fillText('Carregando 3D...', cx, cy + 40);
c2.restore();
}
}
} finally {
window._usingLobbyPreview = prevFlag;
}
}
_classPickerAnimId = requestAnimationFrame(frame);
}
function renderClassCards(){
const list = document.getElementById('classList');
if(!list) return;
list.innerHTML = '';
const titles = { archer:'Arqueira Élfica', warrior:'Guerreira Real', mage:'Mago Arcano' };
const desc = {
archer:'Atiradora ágil de longo alcance com precisão letal',
warrior:'Espadachim poderosa com escudo imune, atração e espada gigante',
mage:'Feiticeiro de fogo com ataques e magias devastadoras em área'
};
for(const cls in CLASSES){
const c = CLASSES[cls];
const card = document.createElement('div');
card.className = 'classCard' + (pendingClass === cls ? ' selected' : '');
card.innerHTML = `
<div class="sprite"><canvas id="classPickerCanvas_${cls}" width="140" height="140" style="width:92px;height:92px;display:block;margin:0 auto"></canvas></div>
<h3>${titles[cls] || c.name}</h3>
<p>${desc[cls] || ''}</p>
<div class="stats">❤️ ${Math.round(c.hp)} • ⚔️ ${Math.round(c.dmg)}<br>🛡️ ${c.def} • 🎯 ${c.range}</div>`;
card.onclick = () => {
pendingClass = cls;
document.querySelectorAll('.classCard').forEach(x => x.classList.remove('selected'));
card.classList.add('selected');
Audio.sfx.click();
updateConfirmBtn();
};
list.appendChild(card);
}
startClassPickerHeroAnim();
}
function showClassPicker(){
closeVKB();
closeModal('authModal'); stopAuthHeroesAnim(); closeModal('modePicker');
if(save.cls){ showModePicker(); return; }
try { preloadWarriorBase(); } catch (e) {}
try { preloadMageBase(); } catch (e) {}
openModal('classPicker');
const cpId = document.getElementById('classPickerId');
if(cpId) cpId.style.display = 'none';
pendingClass = 'archer'; pendingName = ''; pendingGender = 'female';
const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
if(mb) mb.classList.remove('active'); if(fb) fb.classList.add('active');
const nameInput = document.getElementById('charName');
nameInput.value = '';
nameInput.oninput = () => { pendingName = nameInput.value.trim(); updateConfirmBtn(); };
renderClassCards();
updateConfirmBtn();
setTimeout(() => { if(!isPortraitRotated()){ nameInput.removeAttribute('readonly'); nameInput.focus(); } else { nameInput.setAttribute('readonly','readonly'); } }, 250);
}
document.getElementById('confirmCharBtn').addEventListener('click', async () => {
if(!pendingClass){ toast('Escolha uma classe', '#ff6b6b'); return; }
const cleanName = pendingName.replace(/\s+/g, ' ').trim();
if(cleanName.length < 3){ toast('Nome muito curto (mín. 3)', '#ff6b6b'); return; }
if(isCharNameTaken(cleanName, save.playerId || save.playerName)){
toast('Esse nome de personagem já está em uso!', '#ff6b6b');
return;
}
const btn = document.getElementById('confirmCharBtn');
if(btn){ btn.disabled = true; btn.textContent = '⏳ Verificando nome...'; }
try {
const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
const tm = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
const res = await fetch(PAYMENT_API_URL + '/online/register-name', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ id: getPlayerUniqueId(), name: cleanName }),
signal: ctrl ? ctrl.signal : undefined
});
if(tm) clearTimeout(tm);
const data = await res.json().catch(() => ({}));
if(res.status === 409 || data.ok === false){
toast(data.error || 'Esse nome já está em uso por outro jogador!', '#ff6b6b');
if(btn){ btn.disabled = false; btn.textContent = '✅ CONFIRMAR E ENTRAR'; }
return;
}
} catch(e) {
// Offline fallback: validação local já passou
}
if(btn){ btn.disabled = false; btn.textContent = '✅ CONFIRMAR E ENTRAR'; }
closeVKB();
save.charName = cleanName; save.cls = pendingClass; save.gender = pendingClass === 'mage' ? 'male' : 'female';
save.profileIcon = (pendingClass === 'warrior') ? 'warrior_face' : (pendingClass === 'mage' ? 'mage_face' : 'archer_face');
if(!save.createdAt) save.createdAt = Date.now();
persist(); syncCloudSave(true); Audio.sfx.click();
try {
fetchJsonTimeout(PAYMENT_API_URL + '/online/sync', {
method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(getMyOnlineProfile())
}).catch(()=>{});
} catch(e){}
closeModal('classPicker');
runLoadingScreen('CRIANDO PERSONAGEM...', 2200, () => {
showModePicker();
toast('Personagem criado: ' + cleanName, '#8bd48b');
});
});

/* ============================================================
   LOBBY ANIM / AUTH HEROES
   ============================================================ */
let lobbyAnimId = null;
function drawLobbyBg(bg, w, h, t){
const g = bg.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
g.addColorStop(0, '#1e293b');
g.addColorStop(0.55, '#0f172a');
g.addColorStop(1, '#060913');
bg.fillStyle = g;
bg.fillRect(0, 0, w, h);
}
let authHeroesAnimId = null;
function stopAuthHeroesAnim(){
if(authHeroesAnimId){ cancelAnimationFrame(authHeroesAnimId); authHeroesAnimId = null; }
}
function startAuthHeroesAnim(){
stopAuthHeroesAnim();
try { preloadClassAssets('all'); } catch(e){}
const canvas = document.getElementById('authHeroesCanvas');
if(!canvas) return;
const c2 = canvas.getContext('2d');
function frame(now){
if(!document.getElementById('authModal').classList.contains('show')){ authHeroesAnimId = null; return; }
const t = now * 0.001;
const w = canvas.width, h = canvas.height;
c2.clearRect(0, 0, w, h);
const bg = c2.createLinearGradient(0, 0, 0, h);
bg.addColorStop(0, '#0f172a');
bg.addColorStop(0.62, '#1e1b4b');
bg.addColorStop(1, '#090d16');
c2.fillStyle = bg;
c2.fillRect(0, 0, w, h);
const floorG = c2.createRadialGradient(w * 0.5, h * 0.80, 10, w * 0.5, h * 0.80, w * 0.36);
floorG.addColorStop(0, 'rgba(56,189,248,0.28)');
floorG.addColorStop(1, 'rgba(15,23,42,0)');
c2.fillStyle = floorG;
c2.fillRect(0, h * 0.50, w, h * 0.50);
const lineup = [
{ cls:'archer',  label:'🏹 Arqueira',  gender:'female', skin:'default', wing:null, yaw:  0.30, ox: -98, hy: h * 0.54, sz: 132 },
{ cls:'warrior', label:'⚔️ Guerreira', gender:'female', skin:'default', wing:null, yaw:  0.0,  ox:   0, hy: h * 0.52, sz: 144 },
{ cls:'mage',    label:'🔥 Mago',      gender:'male',   skin:'default', wing:null, yaw: -0.30, ox:  98, hy: h * 0.54, sz: 132 }
];
lineup.forEach((hero, i) => {
const hx = w * 0.5 + hero.ox;
const hy = hero.hy;
c2.fillStyle = 'rgba(0,0,0,0.55)';
c2.beginPath(); c2.ellipse(hx, hy + 34, 26, 6.5, 0, 0, Math.PI * 2); c2.fill();
const drew = drawArcher3DPreview(c2, hx, hy, hero.sz, {
cls: hero.cls,
gender: hero.gender,
skinKey: hero.skin,
wingKey: hero.wing,
isMounted: false,
yaw: hero.yaw + Math.sin(t * 0.9 + i * 0.6) * 0.16
});
if(!drew){
c2.save();
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 2.5;
c2.beginPath();
c2.arc(hx, hy - 4, 16, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.restore();
}
});
authHeroesAnimId = requestAnimationFrame(frame);
}
authHeroesAnimId = requestAnimationFrame(frame);
}
const lobbyBgImg = {
img: null,
ready: false,
loading: false,
failed: false,
attempts: 0
};
function loadLobbyBgFromGLB() {
if (lobbyBgImg.ready || lobbyBgImg.loading) return;
if (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) return;
lobbyBgImg.failed = false;
lobbyBgImg.loading = true;
lobbyBgImg.attempts = (lobbyBgImg.attempts || 0) + 1;
(async () => {
const urls = [
'./assets/cenarios/cenario_principal_jogo.glb',
'./cenarios/cenario_principal_jogo.glb',
'./assets/cenario_principal_jogo.glb'
];
for (const u of urls) {
try {
const absLobbyUrl = new URL(encodeURI(u), location.href).href;
let res = null;
if (typeof caches !== 'undefined') {
try {
const c3d = await caches.open('epicos-3d-models-v1');
res = await c3d.match(absLobbyUrl);
if (!res) {
const netR = await fetch(absLobbyUrl);
if (netR && netR.ok) { try { await c3d.put(absLobbyUrl, netR.clone()); } catch(e){} res = netR; }
}
} catch(e){}
}
if (!res) res = await fetch(absLobbyUrl);
if (!res.ok) continue;
const buf = await res.arrayBuffer();
if (buf.byteLength < 28) continue;
const dv = new DataView(buf);
if (dv.getUint32(0, true) !== 0x46546C67) continue;
const jsonLen = dv.getUint32(12, true);
const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
const binStart = 20 + jsonLen + 8;
const imgDef = gltf.images && gltf.images[0];
if (!imgDef || imgDef.bufferView === undefined) continue;
const bv = gltf.bufferViews[imgDef.bufferView];
const off = binStart + (bv.byteOffset || 0);
const imgBytes = new Uint8Array(buf, off, bv.byteLength);
const blob = new Blob([imgBytes], { type: imgDef.mimeType || 'image/jpeg' });
const blobUrl = URL.createObjectURL(blob);
const img = new Image();
await new Promise((resolve, reject) => {
img.onload = resolve;
img.onerror = reject;
img.src = blobUrl;
});
lobbyBgImg.img = img;
lobbyBgImg.ready = true;
lobbyBgImg.loading = false;
return;
} catch (e) {}
}
lobbyBgImg.loading = false;
lobbyBgImg.failed = true;
})();
}
function drawLobbyBgFromGLB(bgCtx, bw, bh, t) {
if (!lobbyBgImg.ready || !lobbyBgImg.img) return false;
const img = lobbyBgImg.img;
const iw = img.naturalWidth || img.width || 1344;
const ih = img.naturalHeight || img.height || 756;
const scale = Math.max(bw / iw, bh / ih) * 1.03;
const dw = iw * scale;
const dh = ih * scale;
const swayX = Math.sin(t * 0.35) * Math.min(10, (dw - bw) * 0.45 + 4);
const swayY = Math.sin(t * 0.25) * Math.min(6, (dh - bh) * 0.45 + 2);
const dx = (bw - dw) * 0.5 + swayX;
const dy = (bh - dh) * 0.5 + swayY;
bgCtx.drawImage(img, dx, dy, dw, dh);
return true;
}
// Pré-carrega imediatamente o modelo base 3D e cenário
try { preloadArcherBase(); } catch (e) {}
try { preloadWarriorBase(); } catch (e) {}
try { preloadMageBase(); } catch (e) {}
try { loadLobbyBgFromGLB(); } catch (e) {}
try { initArcherPreview3D(); } catch (e) {}
function startLobbyHeroAnim(){
if(lobbyAnimId) cancelAnimationFrame(lobbyAnimId);
const cv = document.getElementById('lobbyHeroCanvas');
const bgCv = document.getElementById('lobbyBgCanvas');
const mp = document.getElementById('modePicker');
if(!cv) return;
const c2 = cv.getContext('2d');
const bgCtx = bgCv ? bgCv.getContext('2d') : null;
loadLobbyBgFromGLB();
const embers = Array.from({length:14}, (_,i) => ({ x:(i*43)%cv.width, y:(i*61)%cv.height, sp:12+(i%5)*5, sz:1.4+(i%3)*0.8, ph:i*0.9 }));
let lastBgDraw = 0;
function drawFrame(now){
if(!mp || !mp.classList.contains('show')){ lobbyAnimId = null; return; }
lobbyAnimId = requestAnimationFrame(drawFrame);
const modalOpen = document.getElementById('shopModal')?.classList.contains('show') || document.getElementById('equipModal')?.classList.contains('show') || document.getElementById('forgeModal')?.classList.contains('show') || document.getElementById('pixModal')?.classList.contains('show') || document.getElementById('firstRechargeModal')?.classList.contains('show') || document.getElementById('myProfileModal')?.classList.contains('show');
if(modalOpen) return;
try {
const t = now * 0.001;
if(bgCv && bgCtx){
const bw = Math.max(320, mp.clientWidth || window.innerWidth || 800);
const bh = Math.max(240, mp.clientHeight || window.innerHeight || 450);
const resized = (bgCv.width !== bw || bgCv.height !== bh);
if(resized){ bgCv.width = bw; bgCv.height = bh; }
if(resized || (now - lastBgDraw) >= 45){
lastBgDraw = now;
bgCtx.setTransform(1, 0, 0, 1, 0, 0);
bgCtx.globalAlpha = 1;
if(!drawLobbyBgFromGLB(bgCtx, bw, bh, t)){
const g = bgCtx.createRadialGradient(bw * 0.5, bh * 0.42, 20, bw * 0.5, bh * 0.5, Math.max(bw, bh) * 0.72);
g.addColorStop(0, '#1e293b');
g.addColorStop(0.55, '#0f172a');
g.addColorStop(1, '#060913');
bgCtx.fillStyle = g;
bgCtx.fillRect(0, 0, bw, bh);
}
}
}
c2.setTransform(1, 0, 0, 1, 0, 0);
c2.globalAlpha = 1;
c2.clearRect(0, 0, cv.width, cv.height);
const cx = cv.width / 2, cy = cv.height * 0.52;
const cls = (save && save.cls) ? save.cls : 'archer';
const prevPreviewFlag = window._usingLobbyPreview;
window._usingLobbyPreview = true;
const activeLobbySkin = window._lobbyPreviewSkin || save.equippedSkin;
const sk = getEffectiveSkin(cls, activeLobbySkin, save.gender || 'female');
const mount = getActiveMount();
const shY = cy + (mount ? 82 : 95);
c2.save();
c2.translate(cx, shY);
c2.scale(1, 0.28);
const shGrad = c2.createRadialGradient(0, 0, 6, 0, 0, 82);
shGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
shGrad.addColorStop(0.6, 'rgba(0,0,0,0.18)');
shGrad.addColorStop(1, 'rgba(0,0,0,0)');
c2.fillStyle = shGrad;
c2.beginPath(); c2.arc(0, 0, 82, 0, Math.PI * 2); c2.fill();
c2.restore();
for(const em of embers){
const ey = (em.y - t * em.sp) % cv.height;
const py = ey < 0 ? ey + cv.height : ey;
const px = em.x + Math.sin(t * 1.8 + em.ph) * 9;
c2.globalAlpha = 0.25 + 0.35 * Math.sin(t * 3 + em.ph);
c2.fillStyle = '#fde68a';
c2.beginPath(); c2.arc(px, py, em.sz, 0, Math.PI * 2); c2.fill();
}
c2.globalAlpha = 1;
let drew3DLobby = false;
if(is3DHeroClass(cls)){
const yaw3d = Math.PI * 0.5 + Math.sin(t * 1.2) * 0.10 - Math.PI * 0.5;
const lobbyWing = (window._lobbyPreviewWing !== undefined) ? window._lobbyPreviewWing : (save.equippedWing || null);
drew3DLobby = drawArcher3DPreview(c2, cx, cy, 278, {
cls: cls,
gender: save.gender || 'female',
skinKey: activeLobbySkin,
wingKey: lobbyWing,
isMounted: !!mount,
yaw: yaw3d
});
}
if(!drew3DLobby){
c2.save();
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 3;
c2.beginPath();
c2.arc(cx, cy, 26, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.restore();
}
if(typeof renderLobbyAvatarPortrait === 'function') renderLobbyAvatarPortrait(false);
window._usingLobbyPreview = prevPreviewFlag;
} catch(err){ window._usingLobbyPreview = false; console.error('lobby draw err:', err); }
}
lobbyAnimId = requestAnimationFrame(drawFrame);
}

/* ============================================================
   MODE PICKER / PÁGINA INICIAL
   ============================================================ */
function updateLobbyUI(){
const name = save.charName || save.playerName || 'Herói';
const cls = save.cls || 'tank';
const sk = SKINS[save.equippedSkin] || SKINS.default;
const uName = document.getElementById('lobbyUserName');
if(uName){
uName.textContent = name;
}
const lvEl = document.getElementById('lobbyUserLevel');
if(lvEl) lvEl.textContent = `Lv ${save.level}`;
const el = document.getElementById('modeWelcome');
if(el) el.textContent = '';
const info = document.getElementById('modeCampaignInfo');
if(info) info.textContent = 'Continuar da FASE ' + save.phase;
const lg = document.getElementById('lobbyGold');
if(lg) lg.innerHTML = coinIconSVG(13) + ' ' + save.gold.toLocaleString('pt-BR');
const ld = document.getElementById('lobbyDia');
if(ld) ld.innerHTML = diaIconSVG(13) + ' ' + (save.diamonds || 0).toLocaleString('pt-BR');
const lge = document.getElementById('lobbyGems');
if(lge) lge.innerHTML = `${stoneDiamond('white',12)}${save.gems.white} ${stoneDiamond('green',12)}${save.gems.green} ${stoneDiamond('yellow',12)}${save.gems.yellow} ${stoneDiamond('red',12)}${save.gems.red}`;
const hc = document.getElementById('lobbyHeroClass');
const clsLabel = save.gender === 'female' ? ({tank:'Tanque (Mulher)', archer:'Arqueira', mage:'Maguinha'}[cls] || CLASSES[cls].name) : CLASSES[cls].name;
if(hc) hc.textContent = `${name} (${clsLabel})`;
const hpEl = document.getElementById('lobbyHeroPower');
if(hpEl){
const valEl = hpEl.querySelector('.lhp-val');
if(valEl) valEl.textContent = calcPlayerPower().toLocaleString('pt-BR');
}
const dot = document.getElementById('lobbyCheckinDot');
if(dot) dot.style.display = canClaimCheckinToday() ? 'block' : 'none';
const evDot = document.getElementById('lobbyEventsDot');
if(evDot) evDot.style.display = hasClaimableEvent() ? 'block' : 'none';
const giftBtn = document.getElementById('lobbyGiftBtn');
if(giftBtn) giftBtn.style.display = save.firstRechargeClaimed ? 'none' : 'flex';
const dbCard = document.getElementById('dailyBossLobbyCard');
const twSub = document.getElementById('towerLobbySub');
if(twSub) twSub.innerHTML = `Piso ${save.towerFloor || 1} • ${bossCoinSVG(12)} ${(save.bossCoins || 0).toLocaleString('pt-BR')}`;
const dbSub = document.getElementById('dailyBossLobbySub');
if(dbCard && dbSub){
const canPlay = canPlayDailyBossToday();
dbCard.classList.toggle('done', !canPlay);
if(canPlay){
const multTag = (save.dailyBoss && save.dailyBoss.kills > 0) ? ` • Vida x${Math.pow(2, save.dailyBoss.kills)}` : '';
const best = save.dailyBoss && save.dailyBoss.bestPct ? ` • Recorde: ${save.dailyBoss.bestPct}%` : '';
dbSub.innerHTML = `1 min • 1 ${stoneDiamond('red',12)} a cada 10%${multTag}${best}`;
} else {
dbSub.textContent = `✅ Concluído hoje (${save.dailyBoss.lastPct || 0}%)`;
}
}
}
function showModePicker(){
closeVKB();
document.getElementById('game').classList.remove('in-battle');
openModal('modePicker');
updateLobbyUI();
checkTodayOneMillionDiamondPromo();
if(save.clanId && save.clanName && typeof navigator !== 'undefined' && navigator.onLine){
setTimeout(() => { try{ refreshClanData(true); }catch(e){} }, 600);
}
startLobbyHeroAnim();
if(Audio.ready) Audio.startMusic('lobby');
}
function closeModePicker(){ closeModal('modePicker'); openModal('classPicker'); }
function openExitBattleModal(){
if(!state.gameStarted) return;
openModal('exitBattleModal');
}
function confirmExitBattle(){
closeModal('exitBattleModal');
exitBattleToLobby();
}
function exitBattleToLobby(){
if(!state.gameStarted && state.mode !== 'sanctuary') return;
clearBattle3DScene();
if(typeof leaveSanctuary === 'function') leaveSanctuary();
if(typeof stopDungeonTimers === 'function') stopDungeonTimers();
if(state.mode === 'dungeon' && typeof leaveDungeonRoom === 'function') leaveDungeonRoom();
if(typeof stopDuelTimers === 'function') stopDuelTimers();
if(typeof stopArenaReadySync === 'function') stopArenaReadySync();
persist();
Audio.stopMusic();
state.gameStarted = false;
state.transitioning = false;
state.phaseInProgress = false;
state.arenaSpectating = false;
state.dungeonSpectating = false;
state.sanctuaryOthers = [];
state.mode = 'campaign';
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = [];
const dbHud = document.getElementById('dailyBossHud');
if(dbHud) dbHud.style.display = 'none';
const gameEl = document.getElementById('game');
if(gameEl){ gameEl.classList.remove('in-battle'); gameEl.classList.remove('spectating'); }
showModePicker();
toast('Voltou ao Menu Principal', '#8bd48b');
}
function startCampaign(){
clearBattle3DScene();
closeModal('modePicker');
Audio.stopMusic();
const targetPhase = save.phase || 1;
runLoadingScreen(`CARREGANDO FASE ${targetPhase}...`, 1800, () => {
document.getElementById('game').classList.add('in-battle');
document.getElementById('dailyBossHud').style.display = 'none';
state.mode = 'campaign';
state.phase = targetPhase; state.gameOver = false; state.gameStarted = true; state.transitioning = false;
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
state.player = createPlayer(save.cls);
state.camera.x = 0; state.camera.y = 0;
buildAbilities(); updateHUD(); Audio.startMusic(); startPhase(state.phase);
try { if (!archer3d.ready && !archer3d.failed) initArcher3D(); updateArcher3D(0.016); } catch (e) {}
});
}

/* ============================================================
   DESAFIO DIÁRIO DO CHEFÃO
   ============================================================ */
function canPlayDailyBossToday(){
if(!save.dailyBoss) save.dailyBoss = { lastDate:null, bestPct:0, lastPct:0 };
return save.dailyBoss.lastDate !== getTodayStr();
}
function updateDailyBossHUD(){
const hud = document.getElementById('dailyBossHud');
if(!hud) return;
const pct = Math.min(100, (state.dailyBossDamage / Math.max(1, state.dailyBossMaxHp)) * 100);
const stones = Math.floor(pct / 10);
const secs = Math.ceil(state.dailyBossTimer);
const mm = String(Math.floor(secs / 60)).padStart(2, '0');
const ss = String(secs % 60).padStart(2, '0');
document.getElementById('dbTimer').textContent = `⏱️ ${mm}:${ss}`;
document.getElementById('dbBar').style.width = pct.toFixed(1) + '%';
document.getElementById('dbDmgText').textContent = `${Math.round(state.dailyBossDamage).toLocaleString('pt-BR')} / ${state.dailyBossMaxHp.toLocaleString('pt-BR')} (${pct.toFixed(1)}%)`;
document.getElementById('dbStonesText').innerHTML = `${stoneDiamond('red',13)} ${stones} Pedra${stones === 1 ? '' : 's'}`;
}
function startDailyBoss(){
clearBattle3DScene();
if(!canPlayDailyBossToday()){
toast('Você já enfrentou o Chefão Diário hoje! Volte amanhã.', '#ffd54f');
return;
}
closeModal('modePicker');
document.getElementById('game').classList.add('in-battle');
state.mode = 'dailyBoss';
const b = getBracketForLevel(save.level);
const dbKills = (save.dailyBoss && save.dailyBoss.kills) || 0;
const dbHpMult = Math.pow(2, dbKills);
state.dailyBossTimer = 60;
state.dailyBossDamage = 0;
state.dailyBossMaxHp = b.bossHp * dbHpMult;
state.gameOver = false; state.gameStarted = true; state.transitioning = false; state.phaseInProgress = false;
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
state.player = createPlayer(save.cls);
state.camera.x = 0; state.camera.y = 0;
const boss = createEnemy('boss', 220, 0, Math.max(5, save.level));
boss.hp = state.dailyBossMaxHp;
boss.maxHp = state.dailyBossMaxHp;
boss.speed = 0;
boss.dmg = 0;
boss.ranged = false;
boss.isDailyBoss = true;
boss.name = dbHpMult > 1 ? `CHEFÃO DIÁRIO (${b.label} • Vida x${dbHpMult})` : `CHEFÃO DIÁRIO (${b.label})`;
boss.r = 58;
state.enemies.push(boss);
document.getElementById('dailyBossHud').style.display = 'block';
updateDailyBossHUD();
buildAbilities(); updateHUD(); Audio.startMusic();
Audio.sfx.bossSpawn();
showWave('CHEFÃO DIÁRIO • 1 MIN!');
flashScreen();
}
function finishDailyBoss(){
if(state.transitioning) return;
clearBattle3DScene();
state.transitioning = true;
state.gameStarted = false;
Audio.stopMusic();
Audio.sfx.phaseComplete();
const pct = Math.min(100, (state.dailyBossDamage / Math.max(1, state.dailyBossMaxHp)) * 100);
const stones = Math.floor(pct / 10);
save.gems.red += stones;
if(!save.dailyBoss) save.dailyBoss = { lastDate:null, bestPct:0, lastPct:0, kills:0 };
save.dailyBoss.lastDate = getTodayStr();
save.dailyBoss.lastPct = Number(pct.toFixed(1));
save.dailyBoss.bestPct = Math.max(save.dailyBoss.bestPct || 0, save.dailyBoss.lastPct);
if(pct >= 100) save.dailyBoss.kills = (save.dailyBoss.kills || 0) + 1;
const nextMult = Math.pow(2, save.dailyBoss.kills || 0);
persist();
document.getElementById('dailyBossHud').style.display = 'none';
document.getElementById('dbResTitle').textContent = pct >= 100 ? '🏆 100% DE DANO NO CHEFÃO!' : '👹 TEMPO ESGOTADO!';
document.getElementById('dbResSub').textContent = pct >= 100
? `🔥 Chefão derrotado 100%! Na próxima vez ele renascerá com o DOBRO de vida (Vida x${nextMult})!`
: (stones > 0 ? 'Você garantiu Pedras Vermelhas gratuitas!' : 'Aumente seu Poder e equipamentos para causar mais dano amanhã!');
document.getElementById('dbResStats').innerHTML = `
<div>⚡ Seu Poder: <b>${calcPlayerPower().toLocaleString('pt-BR')}</b></div>
<div>💥 Dano Causado: <b>${Math.round(state.dailyBossDamage).toLocaleString('pt-BR')}</b> / ${state.dailyBossMaxHp.toLocaleString('pt-BR')} (<b>${pct.toFixed(1)}%</b>)</div>
<div style="margin-top:6px;font-size:16px;color:#ff8a80"><b>${stoneDiamond('red',15)} +${stones} Pedra${stones === 1 ? '' : 's'} Vermelha${stones === 1 ? '' : 's'}</b></div>`;
openModal('dailyBossResultModal');
}

/* ============================================================
   TORRE DOS CHEFÕES
   ============================================================ */
function getTowerBossStats(floor){
const f = Math.max(1, floor || 1);
return {
hp: Math.round(500000 * Math.pow(1.48, f - 1)),
recPower: Math.round(100000 * Math.pow(1.32, f - 1)),
dmg: Math.round(80000 * Math.pow(1.52, f - 1)),
speed: Math.round(195 + (f - 1) * 10),
yellow: 2 + Math.floor((f - 1) / 2),
red: 2 + Math.floor(f / 2),
coins: 10 + (f - 1) * 5,
xp: Math.round(4500 * Math.pow(1.24, f - 1))
};
}
function switchTowerTab(tab){
document.querySelectorAll('#towerModal .tab').forEach(t => t.classList.toggle('active', t.dataset.ttab === tab));
document.querySelectorAll('#towerModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'ttab-' + tab));
if(tab === 'shop') renderTowerShop();
}
function renderTowerShop(){
const list = document.getElementById('towerShopList');
if(!list) return;
const sub = document.getElementById('towerShopSub');
if(sub) sub.innerHTML = `Suas Moedas da Torre: <b>${bossCoinSVG(13)} ${(save.bossCoins || 0).toLocaleString('pt-BR')}</b>`;
list.innerHTML = '';
ensureMountThumbnailLoaded();
for(const key in MOUNTS){
const m = MOUNTS[key];
if(m.currency !== 'bossCoins') continue;
const owned = (save.ownedMounts || []).includes(key);
const equipped = save.equippedMount === key;
const card = document.createElement('div');
card.className = 'shop-card premium';
const btnLbl = equipped ? 'Desmontar' : owned ? 'Equipar' : 'Trocar';
card.innerHTML = `
<div>
<div class="swatch mount-thumb-slot" data-mount="${key}" style="color:${m.mane}">${window._mountThumbUrl && m.is3D ? `<img src="${window._mountThumbUrl}" alt="${m.name}" style="width:100%;height:100%;object-fit:contain">` : mountSprite(key)}</div>
<h4 style="color:${m.accent}">${m.name}</h4>
<div class="card-power">💨 +${Math.round(m.speedBonus*100)}% Vel. • ⚡ +${calcMountPower(m).toLocaleString('pt-BR')} Poder</div>
</div>
<div>
<div class="price">${bossCoinSVG(13)} ${m.price.toLocaleString('pt-BR')}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${btnLbl}</button>
</div>`;
const btn = card.querySelector('button');
if(equipped) btn.onclick = () => { unequipMount(); renderTowerShop(); };
else if(owned) btn.onclick = () => { equipMount(key); renderTowerShop(); };
else btn.onclick = () => buyTowerMount(key);
list.appendChild(card);
}
}
function buyTowerMount(key){
const m = MOUNTS[key];
if(!m || m.currency !== 'bossCoins') return;
if((save.ownedMounts || []).includes(key)){ equipMount(key); renderTowerShop(); return; }
if((save.bossCoins || 0) < m.price){ toast(`Moedas do Chefão insuficientes! Precisa de ${m.price.toLocaleString('pt-BR')}.`, '#ff6b6b'); return; }
openBuyConfirm(`Comprar <b style="color:#ffd740">${m.name}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${m.price.toLocaleString('pt-BR')} ${bossCoinSVG(13)}</span>`, () => {
if((save.ownedMounts || []).includes(key) || (save.bossCoins || 0) < m.price) return;
save.bossCoins -= m.price;
if(!Array.isArray(save.ownedMounts)) save.ownedMounts = [];
save.ownedMounts.push(key);
save.equippedMount = key;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.purchase();
toast(`${m.name} adquirida e equipada!`, '#ffd54f');
renderTowerModal(); renderTowerShop(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
});
}
function renderTowerModal(){
const floor = save.towerFloor || 1;
const st = getTowerBossStats(floor);
const badge = document.getElementById('towerCoinsBadge');
if(badge) badge.innerHTML = `${bossCoinSVG(14)} Moedas do Chefão: ${(save.bossCoins || 0).toLocaleString('pt-BR')}`;
const ft = document.getElementById('towerFloorTitle');
if(ft) ft.textContent = `🗼 PISO ${floor}`;
const bi = document.getElementById('towerBossInfo');
if(bi) bi.innerHTML = `👹 <b>Guardião do Piso ${floor}</b><br>❤️ Vida: <b>${st.hp.toLocaleString('pt-BR')}</b> • ⚡ Poder Rec.: <b>${st.recPower.toLocaleString('pt-BR')}+</b><br>⚔️ Ataque rápido de perto, de longe e habilidades`;
const rp = document.getElementById('towerRewardsPreview');
if(rp) rp.innerHTML = `🎁 Recompensas: <b>${st.yellow}</b>${stoneDiamond('yellow',13)} + <b>${st.red}</b>${stoneDiamond('red',13)} + <b>${bossCoinSVG(13)} ${st.coins} Moedas do Chefão</b> + <b style="color:#93c5fd">✨ ${st.xp.toLocaleString('pt-BR')} XP</b>`;
const fb = document.getElementById('towerFightBtn');
if(fb) fb.textContent = `⚔️ ENTRAR NO PISO ${floor}`;
renderTowerShop();
}
function openTowerModal(){
renderTowerModal();
switchTowerTab('floors');
openModal('towerModal');
}
function startTowerFloor(){
clearBattle3DScene();
closeModal('towerModal');
closeModal('modePicker');
closeModal('towerResultModal');
Audio.stopMusic();
const floor = save.towerFloor || 1;
const st = getTowerBossStats(floor);
runLoadingScreen(`TORRE DOS CHEFÕES • PISO ${floor}...`, 1600, () => {
document.getElementById('game').classList.add('in-battle');
document.getElementById('dailyBossHud').style.display = 'none';
state.mode = 'tower';
state.phase = floor;
state.gameOver = false; state.gameStarted = true; state.transitioning = false; state.phaseInProgress = true;
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
state.player = createPlayer(save.cls);
state.camera.x = 0; state.camera.y = 0;
const boss = createEnemy('boss', 280, 0, Math.max(20, floor * 10));
boss.hp = st.hp;
boss.maxHp = st.hp;
boss.speed = st.speed;
boss.dmg = st.dmg;
boss.r = 44;
boss.ranged = false;
boss.isTowerBoss = true;
boss.towerFloor = floor;
boss.skillCd = 1.6;
boss.rangedCd = 0.6;
boss.name = `GUARDIÃO • PISO ${floor}`;
boss.color = '#ff1744';
boss.body = '#4a0018';
boss.accent = '#ffd740';
state.enemies.push(boss);
buildAbilities(); updateHUD(); Audio.startMusic();
Audio.sfx.bossSpawn();
showWave(`TORRE PISO ${floor} 🗼`);
flashScreen();
});
}
function finishTowerFloor(floor){
if(state.transitioning) return;
clearBattle3DScene();
state.transitioning = true;
Audio.stopMusic();
Audio.sfx.phaseComplete();
const st = getTowerBossStats(floor);
save.gems.yellow = (save.gems.yellow || 0) + st.yellow;
save.gems.red = (save.gems.red || 0) + st.red;
save.bossCoins = (save.bossCoins || 0) + st.coins;
save.xp = (save.xp || 0) + st.xp;
processLevelUps();
save.towerFloor = floor + 1;
persist(); syncCloudSave(true);
showWave('🏆 PISO ' + floor + ' CONCLUÍDO!');
setTimeout(() => {
if(!state.gameStarted || state.gameOver || state.mode !== 'tower') return;
state.gameStarted = false;
const resEl = document.getElementById('twResRewards');
if(resEl) resEl.innerHTML = `<div>🏆 Piso ${floor} concluído!</div><div style="margin-top:6px;color:#ffd54f"><b>+${st.yellow}</b>${stoneDiamond('yellow',14)} • <b>+${st.red}</b>${stoneDiamond('red',14)} • <b>${bossCoinSVG(14)} +${st.coins} Moedas do Chefão</b> • <b style="color:#93c5fd">✨ +${st.xp.toLocaleString('pt-BR')} XP</b></div>`;
openModal('towerResultModal');
}, 5000);
}
function nextTowerFloor(){
closeModal('towerResultModal');
startTowerFloor();
}
function returnToTowerFromResult(){
clearBattle3DScene();
closeModal('towerResultModal');
state.transitioning = false;
state.mode = 'campaign';
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
state.player = null;
document.getElementById('game').classList.remove('in-battle');
showModePicker();
openTowerModal();
}
function returnToLobbyFromDailyBoss(){
clearBattle3DScene();
closeModal('dailyBossResultModal');
Audio.sfx.click();
state.mode = 'campaign';
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
state.player = null;
document.getElementById('game').classList.remove('in-battle');
showModePicker();
}

/* ============================================================
   LOGOUT / LOGIN SOCIAL
   ============================================================ */
function logout(){
closeVKB();
openModal('logoutModal');
}
function confirmLogout(){
syncCloudSave(true);
closeModal('logoutModal');
closeVKB();
Audio.stopMusic();
if(save.fbId && window.FB && window._fbReady){
try { FB.getLoginStatus(r => { if(r && r.status === 'connected') FB.logout(()=>{}); }); } catch(e){}
}
try { localStorage.removeItem(LAST_USER_KEY); } catch(e){}
save = JSON.parse(JSON.stringify(DEFAULT_SAVE));
state.gameStarted = false; state.gameOver = false; state.player = null;
document.getElementById('game').classList.remove('in-battle');
document.getElementById('modePicker').classList.remove('show');
document.getElementById('classPicker').classList.remove('show');
openModal('authModal'); startAuthHeroesAnim();
toast('Você saiu da conta', '#8bd48b');
}
async function completeSocialSession(provider, rawId, rawName, email){
const cleanId = String(rawId || '').trim();
const cleanName = String(rawName || ('Jogador_' + cleanId.slice(-4))).trim();
const isGoogle = provider === 'google';
if(!cleanId){
toast('Não foi possível obter seu ID da conta.', '#ff6b6b');
return;
}
const u = (isGoogle ? 'g_' : 'fb_') + cleanId;
const accounts = loadAccounts();
const isNewAccount = !accounts[u];
if(!accounts[u]){
accounts[u] = isGoogle
? { googleId: cleanId, name: cleanName, email: email || '', createdAt: Date.now() }
: { fbId: cleanId, name: cleanName, createdAt: Date.now() };
} else {
accounts[u].name = cleanName;
if(isGoogle && email) accounts[u].email = email;
}
saveAccounts(accounts);
try { localStorage.setItem(LAST_USER_KEY, u); } catch(e){}
save = loadUserSave(u);
if(!save.cls && cleanName){
const legacy = loadUserSave(cleanName);
if(legacy && legacy.cls) save = legacy;
}
const cloud = await loadCloudSave(u);
if(cloud && cloud.cls){
if(!save.cls || (cloud.updatedAt || 0) > (save.updatedAt || 0)){
save = cloud;
}
}
save.playerName = cleanName;
if(isGoogle){
save.googleId = cleanId;
} else {
save.fbId = cleanId;
}
save.playerId = u;
if(!save.createdAt) save.createdAt = Date.now();
if(!save.charName && save.cls) save.charName = cleanName.slice(0, 16);
persist();
Audio.sfx.purchase();
closeModal('authModal'); stopAuthHeroesAnim();
Audio.setMuted(!!save.muted);
Audio.setVolume(save.volume);
toast('Conectado via ' + (isGoogle ? 'Google' : 'Facebook') + ': ' + cleanName, '#8bd48b');
if(isNewAccount && !save.cls){
runLoadingScreen(isGoogle ? 'CONECTANDO VIA GOOGLE...' : 'CONECTANDO VIA FACEBOOK...', CONFIG.splashDuration, () => {
if(save.cls) showModePicker(); else showClassPicker();
}, { cls: 'all', includeSkillsAndMobs: true });
} else {
if(save.cls) showModePicker(); else showClassPicker();
}
}
async function completeFacebookSession(fbId, fbName){
return completeSocialSession('fb', fbId, fbName);
}
async function checkOAuthReturn(){
try {
const hash = window.location.hash || '';
const search = window.location.search || '';
if(hash.includes('access_token=')){
const params = new URLSearchParams(hash.slice(1));
const token = params.get('access_token');
const state = params.get('state') || '';
if(window.history && history.replaceState){
history.replaceState(null, '', window.location.pathname + window.location.search);
}
if(token){
if(state === 'google'){
const gbtn = document.getElementById('googleLoginBtn');
if(gbtn){ gbtn.disabled = true; gbtn.textContent = '⏳ Conectando Google...'; }
const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
headers: { 'Authorization': 'Bearer ' + token }
});
const profile = await res.json();
if(profile && profile.sub){
await completeSocialSession('google', profile.sub, profile.name || (profile.email ? profile.email.split('@')[0] : ''), profile.email);
return true;
}
} else {
const res = await fetch('https://graph.facebook.com/me?fields=id,name&access_token=' + encodeURIComponent(token));
const profile = await res.json();
if(profile && profile.id){
await completeSocialSession('fb', profile.id, profile.name);
return true;
}
}
}
}
if(search.includes('error=') || hash.includes('error=')){
const params = new URLSearchParams((hash.includes('error=') ? hash.slice(1) : search.slice(1)));
const errMsg = params.get('error_description') || params.get('error') || 'Login cancelado.';
if(window.history && history.replaceState){
history.replaceState(null, '', window.location.pathname);
}
toast('Login: ' + errMsg, '#ff6b6b');
}
} catch(e) {
toast('Erro ao validar login. Tente novamente.', '#ff6b6b');
}
return false;
}
const checkFacebookOAuthReturn = checkOAuthReturn;
function loginWithGoogle(){
closeVKB();
const btn = document.getElementById('googleLoginBtn');
if(btn){ btn.disabled = true; btn.textContent = '⏳ Abrindo Google...'; }
const redirectUri = (window.location.origin && window.location.origin.startsWith('http'))
? window.location.origin
: 'https://rpg-xi0v.onrender.com';
const oauthUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
+ '?client_id=' + encodeURIComponent(GOOGLE_CLIENT_ID)
+ '&redirect_uri=' + encodeURIComponent(redirectUri)
+ '&response_type=token'
+ '&scope=' + encodeURIComponent('openid profile email')
+ '&state=google'
+ '&prompt=select_account';
window.location.href = oauthUrl;
}
function loginWithFacebook(){
closeVKB();
const btn = document.getElementById('fbLoginBtn');
if(btn){ btn.disabled = true; btn.textContent = '⏳ Abrindo Facebook...'; }
const redirectUri = (window.location.origin && window.location.origin.startsWith('http'))
? (window.location.origin + '/')
: 'https://rpg-xi0v.onrender.com/';
const oauthUrl = 'https://www.facebook.com/v21.0/dialog/oauth'
+ '?client_id=' + encodeURIComponent(FB_APP_ID)
+ '&redirect_uri=' + encodeURIComponent(redirectUri)
+ '&response_type=token'
+ '&scope=public_profile';
window.location.href = oauthUrl;
}
/* ============================================================
   LOJA COMPLETA (EQUIPAMENTOS, SKINS, MONTARIAS, ASAS, PEDRAS)
   ============================================================ */
function switchShopTab(tab){
document.querySelectorAll('#shopModal .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
document.querySelectorAll('#shopModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
if(tab === 'equip') renderShop();
if(tab === 'skins') renderSkins();
if(tab === 'diamond') renderDiamondSkins();
if(tab === 'mounts') renderMounts();
if(tab === 'wings') renderWings();
if(tab === 'stones') renderStoneGemShop();
if(tab === 'buydia') renderBuyDiamonds();
}
const DIAMOND_PACKS = [
{ id:'dia100',  amount:500,   price:2.99,  badge:'Iniciante (5x)' },
{ id:'dia250',  amount:1250,  price:6.99,  badge:'Popular (5x)' },
{ id:'dia500',  amount:2500,  price:12.99, badge:'Econômico (5x)' },
{ id:'dia1200', amount:6000,  price:29.99, badge:'Bônus +20% (5x)' },
{ id:'dia2800', amount:14000, price:64.99, badge:'Melhor Valor (5x)' },
];
const STONE_DIA_PRICES = { white: 50, green: 75, yellow: 150, red: 300 };
const GEM_LEVEL_PRICES = [
{ level: 5,  price: 200 },
{ level: 6,  price: 500 },
{ level: 7,  price: 1000 },
{ level: 8,  price: 2500 },
{ level: 9,  price: 5000 },
{ level: 10, price: 10000 }
];
let selectedBuyGemLevel = null;
function renderStoneGemShop(){
const sd = document.getElementById('stonesShopDia');
if(sd) sd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const sb = document.getElementById('stonesShopBal');
if(sb && save.gems){
sb.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
}
const sList = document.getElementById('stoneBuyList');
if(sList){
sList.innerHTML = '';
const stones = [
{ key:'white',  name:'Pedra Branca',   col:'#f8fafc' },
{ key:'green',  name:'Pedra Verde',    col:'#4ade80' },
{ key:'yellow', name:'Pedra Amarela',  col:'#fde047' },
{ key:'red',    name:'Pedra Vermelha', col:'#ff5252' }
];
for(const st of stones){
const unitP = STONE_DIA_PRICES[st.key] || 50;
const bulkP = unitP * 5;
const card = document.createElement('div');
card.className = 'shop-card';
card.style.borderColor = st.col + '88';
card.innerHTML = `
<div>
<div class="swatch" style="color:${st.col}">${stoneDiamond(st.key, 38)}</div>
<h4 style="color:${st.col}">${st.name}</h4>
<div class="card-stats">Você tem: <b>${save.gems[st.key] || 0}</b></div>
</div>
<div style="display:flex;flex-direction:column;gap:4px">
<div class="price dia">${diaIconSVG(13)} ${unitP.toLocaleString('pt-BR')} cada</div>
<button class="dia-btn" onclick="buyStoneWithDia('${st.key}', 1)">Comprar 1 (${unitP.toLocaleString('pt-BR')} ${diaIconSVG(12)})</button>
<button class="dia-btn" style="opacity:0.9" onclick="buyStoneWithDia('${st.key}', 5)">Comprar 5 (${bulkP.toLocaleString('pt-BR')} ${diaIconSVG(12)})</button>
</div>`;
sList.appendChild(card);
}
}
const gList = document.getElementById('gemLevelBuyList');
if(gList){
gList.innerHTML = '';
for(const gp of GEM_LEVEL_PRICES){
const active = selectedBuyGemLevel === gp.level;
const card = document.createElement('div');
card.className = 'shop-card premium';
card.style.cursor = 'pointer';
card.style.borderColor = active ? '#7ce8ff' : '';
card.style.boxShadow = active ? '0 0 18px rgba(124,232,255,0.55)' : '';
card.onclick = () => selectGemLevelToBuy(gp.level);
card.innerHTML = `
<div>
<div class="swatch">${attrGemSVG('def', 34)}</div>
<h4 style="color:#ffd54f">Gema Nível ${gp.level}</h4>
<div class="card-stats">Escolha o atributo abaixo</div>
</div>
<div>
<div class="price dia">${diaIconSVG(13)} ${gp.price.toLocaleString('pt-BR')}</div>
<button type="button" class="${active ? 'equipped' : 'dia-btn'}">${active ? '✓ Selecionada' : 'Escolher'}</button>
</div>`;
gList.appendChild(card);
}
}
renderGemAttrPicker();
}
function selectGemLevelToBuy(lvl){
selectedBuyGemLevel = lvl;
renderStoneGemShop();
}
function renderGemAttrPicker(){
const box = document.getElementById('gemAttrPicker');
const title = document.getElementById('gemAttrPickerTitle');
const btns = document.getElementById('gemAttrPickerBtns');
if(!box || !title || !btns) return;
if(!selectedBuyGemLevel){ box.style.display = 'none'; return; }
const gp = GEM_LEVEL_PRICES.find(g => g.level === selectedBuyGemLevel);
if(!gp){ box.style.display = 'none'; return; }
box.style.display = 'block';
title.innerHTML = `Escolha o atributo da Gema Nível ${gp.level} (${diaIconSVG(13)} ${gp.price.toLocaleString('pt-BR')}):`;
btns.innerHTML = '';
for(const type of ATTR_GEM_ORDER){
const info = ATTR_GEMS[type];
const bonus = getAttrGemBonus(type, gp.level);
const b = document.createElement('button');
b.type = 'button';
b.className = 'cfg-pill active';
b.style.cssText = `padding:9px 6px;display:flex;flex-direction:column;align-items:center;gap:3px;border-color:${info.color};background:linear-gradient(180deg,rgba(30,52,36,.95),rgba(14,24,18,.98))`;
b.innerHTML = `<span style="font-size:15px">${info.icon}</span><span style="color:${info.color};font-size:11px;font-weight:900">${info.short}</span><span style="font-size:9px;color:#cbd5e1">+${bonus} ${info.stat==='atkSpd'?'%':''}</span>`;
b.onclick = () => buyAttrGemWithDia(gp.level, type);
btns.appendChild(b);
}
}
function buyStoneWithDia(stoneKey, qty){
const unitP = STONE_DIA_PRICES[stoneKey] || 50;
const cost = unitP * qty;
if((save.diamonds || 0) < cost){ toast(`Precisa de ${cost.toLocaleString('pt-BR')} ${diaIconSVG(13)}`, '#ff6b6b'); return; }
const names = { white:'Pedra Branca', green:'Pedra Verde', yellow:'Pedra Amarela', red:'Pedra Vermelha' };
openBuyConfirm(`Comprar <b style="color:#ffd740">${qty}x ${names[stoneKey]}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${cost.toLocaleString('pt-BR')} ${diaIconSVG(13)}</span>`, () => {
if((save.diamonds || 0) < cost) return;
spendDiamonds(cost);
save.gems[stoneKey] = (save.gems[stoneKey] || 0) + qty;
persist(); Audio.sfx.purchase();
toast(`+${qty}x ${names[stoneKey]} comprada!`, '#7ce8ff');
renderStoneGemShop(); updateHUD();
});
}
function buyAttrGemWithDia(level, type){
const gp = GEM_LEVEL_PRICES.find(g => g.level === level);
if(!gp) return;
if((save.diamonds || 0) < gp.price){ toast(`Precisa de ${gp.price.toLocaleString('pt-BR')} ${diaIconSVG(13)}`, '#ff6b6b'); return; }
const info = ATTR_GEMS[type];
openBuyConfirm(`Tem certeza que quer comprar <b style="color:#ffd740">${info.icon} Gema de ${info.name} (Nível ${level})</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Custo: ${gp.price.toLocaleString('pt-BR')} ${diaIconSVG(13)}</span>`, () => {
if((save.diamonds || 0) < gp.price) return;
spendDiamonds(gp.price);
addAttrGem(type, level, 1);
persist(); Audio.sfx.purchase();
toast(`${info.icon} ${info.name} Nv.${level} comprada!`, info.color);
renderStoneGemShop(); updateHUD();
});
}
function renderBuyDiamonds(){
const bal = document.getElementById('buyDiaBalance');
if(bal) bal.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const list = document.getElementById('buyDiaShopList');
if(!list) return;
list.innerHTML = '';
for(const pk of DIAMOND_PACKS){
const card = document.createElement('div');
card.className = 'shop-card premium';
card.innerHTML = `
<div>
<div style="margin:6px 0">${diaIconSVG(38)}</div>
<h4 style="color:#7ce8ff">${pk.amount.toLocaleString('pt-BR')} Diamantes</h4>
<div style="font-size:10px;color:#ffd54f;font-weight:800;margin-bottom:6px">${pk.badge}</div>
</div>
<div>
<div class="price dia" style="font-size:14px">R$ ${pk.price.toFixed(2).replace('.', ',')}</div>
<div style="display:flex;flex-direction:column;gap:4px">
<button class="dia-btn" onclick="buyDiamondPack('${pk.id}', false)">💳 Pagar com PIX</button>
</div>
</div>`;
list.appendChild(card);
}
}
async function buyDiamondPack(packId, isTest){
const pk = DIAMOND_PACKS.find(p => p.id === packId);
if(!pk) return;
if(!isTest){
await startPixCheckout(pk.id, `${pk.amount.toLocaleString('pt-BR')} Diamantes • R$ ${pk.price.toFixed(2).replace('.', ',')}`);
return;
}
grantPurchasedItem(pk.id);
}
function renderMounts(){
const mg = document.getElementById('mountGold'); if(mg) mg.textContent = save.gold.toLocaleString('pt-BR');
const md = document.getElementById('mountDiamonds'); if(md) md.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const banner = document.getElementById('mountUnlockBanner');
const levelUnlocked = true;
if(banner){
banner.textContent = '🐎 Montaria 3D disponível! Compre e monte para ganhar +30% de velocidade!';
banner.style.color = '#8bd48b';
}
const list = document.getElementById('mountShopList');
ensureMountThumbnailLoaded();
if(!list) return;
list.innerHTML = '';
for(const key in MOUNTS){
const m = MOUNTS[key];
if(m.currency === 'bossCoins' || m.currency === 'clanCoins') continue;
const owned = (save.ownedMounts || []).includes(key);
const isCheckin7 = m.currency === 'checkin7';
const isSpecial = m.currency === 'special' || isCheckin7;
const unlocked = levelUnlocked || (isCheckin7 && owned);
const isDia = m.currency === 'diamond' || isSpecial;
const equipped = save.equippedMount === key;
const card = document.createElement('div');
card.className = 'shop-card' + (isDia ? ' premium' : '') + (!unlocked ? ' locked' : '');
const priceTxt = isCheckin7 ? '📅 Prêmio 7º Dia (Check-in)' : (m.currency === 'special' ? '🔒 Limitada ao Evento (1ª Recarga)' : (isDia ? `${diaIconSVG(13)} ${m.price.toLocaleString('pt-BR')}` : `${coinIconSVG(13)} ${m.price.toLocaleString('pt-BR')}`));
const btnLbl = !unlocked ? (isCheckin7 ? '7º Dia' : 'Nv.40') : equipped ? 'Desmontar' : owned ? 'Montar' : (isCheckin7 ? '7º Dia (Check-in)' : m.currency === 'special' ? 'Limitada (Evento)' : 'Comprar');
const btnDisabled = !unlocked || (isSpecial && !owned);
card.innerHTML = `
<div>
<div class="swatch mount-thumb-slot" data-mount="${key}" style="color:${m.mane}">${window._mountThumbUrl && m.is3D ? `<img src="${window._mountThumbUrl}" alt="${m.name}" style="width:100%;height:100%;object-fit:contain">` : mountSprite(key)}</div>
<h4 style="color:${isDia ? m.accent : '#fff'}">${m.name}</h4>
<div class="card-power">💨 +${Math.round(m.speedBonus*100)}% Vel. • ⚡ +${calcMountPower(m).toLocaleString('pt-BR')} Poder</div>
${isDia ? '<div style="font-size:9px;color:#ffd54f;margin-bottom:4px">🔥 Efeito Épico em Movimento</div>' : ''}
</div>
<div>
<div class="price ${isDia ? 'dia' : ''}">${priceTxt}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : (isDia ? 'dia-btn' : '')}" ${btnDisabled ? 'disabled' : ''}>${btnLbl}</button>
</div>
${!unlocked ? '<div class="lock">🔒</div>' : ''}`;
const btn = card.querySelector('button');
if(unlocked){
if(equipped) btn.onclick = () => unequipMount();
else if(owned) btn.onclick = () => equipMount(key);
else if(!isSpecial) btn.onclick = () => buyMount(key);
}
list.appendChild(card);
}
}
function buyMount(key){
const m = MOUNTS[key]; if(!m) return;
if(m.currency === 'special'){ toast('Montaria limitada ao evento de 1ª Recarga!', '#ffd54f'); return; }
if(m.currency === 'diamond'){
if((save.diamonds || 0) < m.price){ toast('Diamantes insuficientes!', '#ff6b6b'); return; }
} else {
if(save.gold < m.price){ toast('Ouro insuficiente!', '#ff6b6b'); return; }
}
const costHtml = m.currency === 'diamond' ? `${m.price.toLocaleString('pt-BR')} ${diaIconSVG(13)}` : `${m.price.toLocaleString('pt-BR')} ${coinIconSVG(13)}`;
openBuyConfirm(`Comprar <b style="color:#ffd740">${m.name}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${costHtml}</span>`, () => {
if((save.ownedMounts || []).includes(key)) return;
if(m.currency === 'diamond'){
if((save.diamonds || 0) < m.price) return;
spendDiamonds(m.price);
} else {
if(save.gold < m.price) return;
save.gold -= m.price;
}
if(!Array.isArray(save.ownedMounts)) save.ownedMounts = [];
save.ownedMounts.push(key);
save.equippedMount = key;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.purchase();
toast('Montaria comprada e poder somado!', '#8bd48b');
renderMounts(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
});
}
function equipMount(key){
const m = MOUNTS[key]; if(!m) return;
if(!(save.ownedMounts || []).includes(key)) return;
save.equippedMount = key;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.equip();
toast('🐎 ' + m.name + ' equipada!', '#8bd48b');
renderMounts(); renderMyMounts(); updateHUD();
if(document.getElementById('modePicker')?.classList.contains('show')) updateLobbyUI();
}
function openMyMountsModal(){
renderMyMounts();
openModal('myMountsModal');
}
function ensureMountThumbnailLoaded(){
if(window._mountThumbUrl || typeof createMountThumbnailDataURL !== 'function') return;
createMountThumbnailDataURL().then((url) => {
if(!url) return;
window._mountThumbUrl = url;
document.querySelectorAll('.mount-thumb-slot[data-mount="cavalo"]').forEach((el) => {
el.innerHTML = `<img src="${url}" alt="Cavalo" style="width:100%;height:100%;object-fit:contain">`;
});
});
}
function renderMyMounts(){
ensureMountThumbnailLoaded();
const banner = document.getElementById('myMountsBanner');
const levelUnlocked = (save.level || 1) >= MOUNT_UNLOCK_LEVEL;
if(banner){
banner.textContent = levelUnlocked
? '✅ Nível 40+ atingido! O poder das suas montarias está ativo.'
: `🔒 Você pode montar, mas o poder das montarias só aumenta no Nível ${MOUNT_UNLOCK_LEVEL} (Você está no Nv.${save.level || 1}).`;
banner.style.color = levelUnlocked ? '#8bd48b' : '#ffab40';
}
const list = document.getElementById('myMountsList');
if(!list) return;
const ownedKeys = [...new Set(save.ownedMounts || [])].filter(k => MOUNTS[k]);
if(ownedKeys.length === 0){
list.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:24px 12px;color:#9cd4ff;font-size:13px;font-weight:700">Você ainda não possui nenhuma montaria.<br>Adquira montarias na Loja, Torre dos Chefões, Loja do Clã ou Check-in de 7 dias!</div>';
return;
}
list.innerHTML = '';
for(const key of ownedKeys){
const m = MOUNTS[key];
const equipped = save.equippedMount === key;
const pwr = calcMountPower(m);
const card = document.createElement('div');
card.className = 'shop-card' + (m.currency === 'diamond' || m.exclusive ? ' premium' : '');
card.innerHTML = `
<div>
<div class="swatch mount-thumb-slot" data-mount="${key}" style="color:${m.mane}">${window._mountThumbUrl && m.is3D ? `<img src="${window._mountThumbUrl}" alt="${m.name}" style="width:100%;height:100%;object-fit:contain">` : mountSprite(key)}</div>
<h4 style="color:${m.accent || '#fff'}">${m.name}</h4>
<div class="card-power">💨 +${Math.round(m.speedBonus*100)}% Vel. • ⚡ +${pwr.toLocaleString('pt-BR')} Poder${levelUnlocked ? '' : ' (Nv.40)'}</div>
</div>
<div>
<button class="${equipped ? 'equipped' : 'owned'}">${equipped ? 'Desmontar' : 'Montar'}</button>
</div>`;
card.querySelector('button').onclick = () => {
if(equipped) unequipMount();
else equipMount(key);
};
list.appendChild(card);
}
}
let _qswTab = 'skins';
function openQuickSkinWingModal(){
window._lobbyPreviewSkin = null;
window._lobbyPreviewWing = undefined;
renderQuickSkinWing();
const el = document.getElementById('quickSkinWingModal');
if(el) el.classList.add('show');
}
function closeQuickSkinWingModal(){
window._lobbyPreviewSkin = null;
window._lobbyPreviewWing = undefined;
const el = document.getElementById('quickSkinWingModal');
if(el) el.classList.remove('show');
}
function switchQuickSkinWingTab(tab){
_qswTab = (tab === 'wings') ? 'wings' : 'skins';
const ts = document.getElementById('qswTabSkins');
const tw = document.getElementById('qswTabWings');
if(ts) ts.classList.toggle('active', _qswTab === 'skins');
if(tw) tw.classList.toggle('active', _qswTab === 'wings');
renderQuickSkinWing();
}
function renderQuickSkinWing(){
const list = document.getElementById('qswList');
const banner = document.getElementById('qswPreviewBanner');
if(!list) return;
const previewMsgs = [];
if(window._lobbyPreviewSkin && SKINS[window._lobbyPreviewSkin]) previewMsgs.push('Skin: ' + SKINS[window._lobbyPreviewSkin].name);
if(window._lobbyPreviewWing !== undefined) previewMsgs.push('Asa: ' + (window._lobbyPreviewWing && WINGS[window._lobbyPreviewWing] ? WINGS[window._lobbyPreviewWing].name : 'Nenhuma'));
if(banner){
if(previewMsgs.length){
banner.style.display = 'block';
banner.innerHTML = '👁️ Prévia no personagem: ' + previewMsgs.join(' • ') + ' <button type="button" onclick="window._lobbyPreviewSkin=null;window._lobbyPreviewWing=undefined;renderQuickSkinWing()" style="margin-left:6px;background:rgba(255,255,255,0.15);border:none;color:#fff;border-radius:5px;padding:1px 6px;font-size:10px;cursor:pointer">Limpar</button>';
} else {
banner.style.display = 'none';
}
}
list.innerHTML = '';
const cls = save.cls || 'tank';
if(_qswTab === 'skins'){
const keys = Object.keys(SKINS).sort((a,b) => ((save.ownedSkins||[]).includes(b)?1:0) - ((save.ownedSkins||[]).includes(a)?1:0));
for(const key of keys){
const s = SKINS[key];
const owned = (save.ownedSkins || []).includes(key);
const equipped = save.equippedSkin === key;
const previewing = window._lobbyPreviewSkin === key;
const pwr = calcSkinPower(s);
const card = document.createElement('div');
card.className = 'shop-card' + (s.currency === 'diamond' ? ' premium' : '');
if(equipped || previewing) card.style.borderColor = previewing ? '#60a5fa' : '#4ade80';
card.innerHTML = `
<div>
<div class="swatch" style="color:${s.theme}"><canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas></div>
<h4 style="color:${s.accent || '#fff'}">${s.name}</h4>
<div class="card-power">${pwr > 0 ? '⚡ +' + pwr.toLocaleString('pt-BR') + ' Poder' : 'Skin Base'}</div>
</div>
<div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${equipped ? 'Equipada' : owned ? 'Equipar' : previewing ? 'Em Prévia' : 'Testar'}</button>
</div>`;
const btn = card.querySelector('button');
if(owned){
btn.onclick = () => {
window._lobbyPreviewSkin = null;
equipSkin(key);
renderQuickSkinWing();
};
} else {
btn.onclick = () => {
window._lobbyPreviewSkin = (window._lobbyPreviewSkin === key) ? null : key;
renderQuickSkinWing();
};
}
list.appendChild(card);
renderSkinThumbToCanvas(card.querySelector('canvas.skin-thumb-3d'), key);
}
} else {
const keys = Object.keys(WINGS).sort((a,b) => ((save.ownedWings||[]).includes(b)?1:0) - ((save.ownedWings||[]).includes(a)?1:0));
for(const key of keys){
const w = WINGS[key];
const owned = (save.ownedWings || []).includes(key);
const equipped = save.equippedWing === key;
const previewing = window._lobbyPreviewWing === key;
const pwr = calcWingPower(w);
const card = document.createElement('div');
card.className = 'shop-card premium';
card.style.borderColor = previewing ? '#60a5fa' : (equipped ? '#4ade80' : w.edge + '99');
card.innerHTML = `
<div>
<div class="swatch" style="color:${w.mid}">${wingSprite(key)}</div>
<h4 style="color:${w.edge}">${w.name}</h4>
<div class="card-power">⚡ +${pwr.toLocaleString('pt-BR')} Poder</div>
</div>
<div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${equipped ? 'Desequipar' : owned ? 'Equipar' : previewing ? 'Em Prévia' : 'Testar'}</button>
</div>`;
const btn = card.querySelector('button');
if(owned){
btn.onclick = () => {
window._lobbyPreviewWing = undefined;
if(equipped) unequipWing();
else equipWing(key);
renderQuickSkinWing();
};
} else {
btn.onclick = () => {
window._lobbyPreviewWing = (window._lobbyPreviewWing === key) ? undefined : key;
renderQuickSkinWing();
};
}
list.appendChild(card);
}
}
}
function renderWings(){
const wd = document.getElementById('wingDiamonds');
if(wd) wd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const wico = document.getElementById('wingDiaIco');
if(wico) wico.innerHTML = diaIconSVG(14);
const list = document.getElementById('wingShopList');
if(!list) return;
list.innerHTML = '';
const eventOn = isPurpleWingEventActive();
for(const key in WINGS){
const w = WINGS[key];
const owned = (save.ownedWings || []).includes(key);
const equipped = save.equippedWing === key;
const pwr = calcWingPower(w);
const isFreeToday = (key === 'flame_purple' && eventOn && !owned);
const card = document.createElement('div');
card.className = 'shop-card premium';
card.style.borderColor = w.edge + '99';
card.innerHTML = `
<div>
<div class="swatch" style="color:${w.mid}">${wingSprite(key)}</div>
<h4 style="color:${w.edge}">${w.name}</h4>
<div class="card-power">⚡ +${pwr.toLocaleString('pt-BR')} Poder</div>
<div class="card-stats">⚔️ +${w.statBonus.dmg} • ❤️ +${w.statBonus.hp.toLocaleString('pt-BR')} • 🛡️ +${w.statBonus.def} • ⚡ +${w.statBonus.atkSpd}%</div>
${isFreeToday ? '<div style="font-size:10px;color:#f0abfc;font-weight:900;margin-top:3px">🎁 Grátis Hoje na aba Eventos!</div>' : ''}
</div>
<div>
<div class="price dia">${isFreeToday ? '🎁 Grátis em Eventos (Hoje)' : `${diaIconSVG(13)} ${w.price.toLocaleString('pt-BR')}`}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${equipped ? 'Desequipar' : owned ? 'Equipar' : isFreeToday ? 'Ir p/ Eventos' : 'Comprar'}</button>
</div>`;
const btn = card.querySelector('button');
if(equipped) btn.onclick = () => unequipWing();
else if(owned) btn.onclick = () => equipWing(key);
else if(isFreeToday) btn.onclick = () => { closeModal('shopModal'); openEventsFromLobby(); };
else btn.onclick = () => buyWing(key);
list.appendChild(card);
}
}
function buyWing(key){
const w = WINGS[key]; if(!w) return;
if((save.ownedWings || []).includes(key)){ equipWing(key); return; }
if((save.diamonds || 0) < w.price){ toast('Diamantes insuficientes!', '#ff6b6b'); return; }
openBuyConfirm(`Comprar <b style="color:#ffd740">${w.name}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${w.price.toLocaleString('pt-BR')} ${diaIconSVG(13)}</span>`, () => {
if((save.ownedWings || []).includes(key) || (save.diamonds || 0) < w.price) return;
spendDiamonds(w.price);
if(!Array.isArray(save.ownedWings)) save.ownedWings = [];
save.ownedWings.push(key);
save.equippedWing = key;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.purchase();
toast('🔥 ' + w.name + ' comprada e poder somado!', w.edge);
renderWings(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
});
}
function equipWing(key){
const w = WINGS[key]; if(!w) return;
if(!(save.ownedWings || []).includes(key)) return;
save.equippedWing = key;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.equip();
renderWings(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
toast('🔥 ' + w.name + ' equipada!', w.edge);
}
function unequipWing(){
save.equippedWing = null;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.click();
renderWings(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
toast('Asa desequipada', '#cbd5e1');
}
function unequipMount(){
save.equippedMount = null;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.click();
renderMounts(); renderMyMounts(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
toast('Você desmontou', '#ffd54f');
}
function renderShop(){
const gemBal = document.getElementById('gemBalance');
if(gemBal) gemBal.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
const bTabs = document.getElementById('bracketTabs');
if(bTabs){
bTabs.innerHTML = '';
for(const br of LEVEL_BRACKETS){
const bt = document.createElement('div');
const isLockedB = save.level < br.levelMin;
bt.className = 'bracket-tab' + (state.bracketFilter === br.id ? ' active' : '') + (isLockedB ? ' locked-b' : '');
bt.textContent = (isLockedB ? '🔒 ' : '') + br.label;
bt.onclick = () => { state.bracketFilter = br.id; renderShop(); };
bTabs.appendChild(bt);
}
}
const tierTabs = document.getElementById('tierTabs');
tierTabs.innerHTML = '';
for(const t of TIER_ORDER){
const b = document.createElement('div');
b.className = 'tier-tab' + (state.tierFilter === t ? ' active' : '');
b.textContent = TIERS[t].name;
b.style.borderColor = state.tierFilter === t ? TIERS[t].color : '';
b.onclick = () => { state.tierFilter = t; renderShop(); };
tierTabs.appendChild(b);
}
const list = document.getElementById('equipShopList');
list.innerHTML = '';
const tier = state.tierFilter;
const bId = state.bracketFilter || 'b1';
const items = SHOP_CATALOG.filter(i => i.tier === tier && i.bracketId === bId);
for(const item of items){
const card = document.createElement('div');
card.className = 'shop-card';
card.style.borderColor = TIERS[tier].color + '88';
const owned = save.purchasedItems.includes(item.id);
const locked = save.level < item.levelMin;
if(locked) card.classList.add('locked');
const canAfford = canAffordGems(item.price);
const priceParts = [
['white', item.price.white],
['green', item.price.green],
['yellow', item.price.yellow],
['red', item.price.red]
].filter(([, amt]) => amt > 0).map(([c, amt]) => {
const ok = (save.gems[c] || 0) >= amt;
return `<span style="color:${ok ? '#8bd48b' : '#ff6b6b'}">${amt}${stoneDiamond(c,13)}</span>`;
});
const priceStr = priceParts.join(' ');
const pwr = calcItemPower(item);
const dispName = getItemDisplayName(item);
card.innerHTML = `
<div>
<div class="swatch" style="color:${TIERS[tier].color}">${equipSprite(item.slot, tier, null, item.bracketIdx)}</div>
<h4 style="color:${TIERS[tier].colorLight}">${dispName}</h4>
<div class="card-power">⚡ +${pwr} Poder</div>
<div class="card-stats">${statsToStr(item.stats)}</div>
</div>
<div>
<div class="price">${priceStr}</div>
<button class="" style="${owned ? 'opacity:0.6;background:#334155;border-color:#64748b' : (!locked && !canAfford ? 'opacity:0.65;filter:grayscale(0.35)' : '')}" ${(locked || owned) ? 'disabled' : ''}>${owned ? '✅ Já possui' : (locked ? 'Lv ' + item.levelMin : 'Comprar')}</button>
</div>
${locked ? '<div class="lock">🔒</div>' : ''}`;
if(!locked && !owned) card.querySelector('button').onclick = () => buyShopItem(item);
list.appendChild(card);
}
}
let _buyConfirmCallback = null;
function openBuyConfirm(msgHtml, onConfirm){
const msgEl = document.getElementById('buyConfirmMsg');
if(msgEl) msgEl.innerHTML = msgHtml;
_buyConfirmCallback = onConfirm;
const yesBtn = document.getElementById('buyConfirmYesBtn');
if(yesBtn){
yesBtn.onclick = () => {
const fn = _buyConfirmCallback;
_buyConfirmCallback = null;
closeModal('buyConfirmModal');
if(typeof fn === 'function') fn();
};
}
const modalEl = document.getElementById('buyConfirmModal');
if(modalEl) modalEl.style.zIndex = '260';
openModal('buyConfirmModal');
}
function buyShopItem(item){
if(!item) return;
if(save.purchasedItems && save.purchasedItems.includes(item.id)){ toast('Você já possui este equipamento!', '#fbbf24'); renderShop(); return; }
if(!canAffordGems(item.price)){
const names = { white:'Branca', green:'Verde', yellow:'Amarela', red:'Vermelha' };
const missing = ['white','green','yellow','red']
.filter(c => (item.price[c] || 0) > (save.gems[c] || 0))
.map(c => `${(item.price[c] || 0) - (save.gems[c] || 0)} ${names[c]}`);
toast('Falta: ' + missing.join(' • '), '#ff6b6b');
return;
}
const costHtml = [
['white', item.price.white],
['green', item.price.green],
['yellow', item.price.yellow],
['red', item.price.red]
].filter(([, amt]) => amt > 0).map(([c, amt]) => `${amt}${stoneDiamond(c,13)}`).join(' ');
openBuyConfirm(`Comprar <b style="color:#ffd740">${getItemDisplayName(item)}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${costHtml}</span>`, () => {
if(!canAffordGems(item.price)) return;
payGems(item.price);
const newItem = {
id: item.id + '_' + Date.now(), name: item.name, slot: item.slot, tier: item.tier,
bracketId: item.bracketId, bracketIdx: item.bracketIdx, bracketLabel: item.bracketLabel, bracketName: item.bracketName,
price: Object.assign({}, item.price),
stats: Object.assign({}, item.stats), sockets: {atk:0, def:0, hp:0, spd:0}, fromShop: true
};
save.inventory.push(newItem);
save.purchasedItems.push(item.id);
persist(); Audio.sfx.purchase();
toast('Comprado: ' + getItemDisplayName(newItem), '#8bd48b');
renderShop(); updateHUD();
});
}
const _skinThumbImgCache = {};
function renderSkinThumbToCanvas(cv, skinKey) {
if (!cv) return;
const ctx = cv.getContext('2d');
if (!ctx) return;
const cls = (save && save.cls) ? save.cls : 'archer';
const g = (save && save.gender) ? save.gender : 'female';
const sig = `${cls}|${g}|${skinKey || 'default'}`;
const cacheKey = 'epicos_skin_thumb_v2_' + sig;
let img = _skinThumbImgCache[sig];
if (!img) {
try {
const savedUrl = localStorage.getItem(cacheKey);
if (savedUrl) {
img = new Image();
img.src = savedUrl;
_skinThumbImgCache[sig] = img;
}
} catch (e) {}
}
if (img && img.complete && img.naturalWidth > 0) {
ctx.clearRect(0, 0, cv.width, cv.height);
ctx.drawImage(img, 0, 0, cv.width, cv.height);
return;
}
if (img) {
img.onload = () => {
ctx.clearRect(0, 0, cv.width, cv.height);
ctx.drawImage(img, 0, 0, cv.width, cv.height);
};
}
const off = document.createElement('canvas');
off.width = 144; off.height = 144;
const octx = off.getContext('2d');
const ok = drawArcher3DPreview(octx, 72, 76, 136, {
cls: cls,
gender: g,
skinKey: skinKey || 'default',
wingKey: null,
isMounted: false,
yaw: 0.14
});
if (ok) {
ctx.clearRect(0, 0, cv.width, cv.height);
ctx.drawImage(off, 0, 0, cv.width, cv.height);
try {
const dataUrl = off.toDataURL('image/png');
localStorage.setItem(cacheKey, dataUrl);
const im = new Image();
im.src = dataUrl;
_skinThumbImgCache[sig] = im;
} catch (e) {}
} else if (!cv._retryCount || cv._retryCount < 8) {
cv._retryCount = (cv._retryCount || 0) + 1;
setTimeout(() => {
if (document.body.contains(cv)) renderSkinThumbToCanvas(cv, skinKey);
}, 350);
}
}
function renderSkins(){
const goldEl = document.getElementById('shopGold');
if(goldEl) goldEl.textContent = save.gold.toLocaleString('pt-BR');
const list = document.getElementById('shopList');
list.innerHTML = '';
for(const key in SKINS){
const s = SKINS[key];
if(s.currency !== 'gold') continue;
const owned = save.ownedSkins.includes(key);
const equipped = save.equippedSkin === key;
const card = document.createElement('div');
card.className = 'shop-card';
card.innerHTML = `
<div class="swatch" style="color:${s.theme}"><canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas></div>
<h4>${s.name}</h4>
${s.statBonus ? `<div class="card-power">⚡ +${calcSkinPower(s).toLocaleString('pt-BR')} Poder</div><div class="card-stats">⚔️ +${s.statBonus.dmg} • ❤️ +${s.statBonus.hp}<br>🛡️ +${s.statBonus.def} • ⚡ +${s.statBonus.atkSpd}% Vel.Atk</div>` : '<div class="card-stats">Visual Inicial</div>'}
<div class="price">${coinIconSVG(13)} ${s.price.toLocaleString('pt-BR')}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : ''}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipada' : owned ? 'Equipar' : 'Comprar'}</button>`;
const btn = card.querySelector('button');
if(equipped) btn.disabled = true;
else if(owned) btn.onclick = () => equipSkin(key);
else btn.onclick = () => buySkin(key);
list.appendChild(card);
renderSkinThumbToCanvas(card.querySelector('canvas.skin-thumb-3d'), key);
}
}
function renderDiamondSkins(){
const diaEl = document.getElementById('shopDiamonds');
if(diaEl) diaEl.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const list = document.getElementById('diamondShopList');
list.innerHTML = '';
for(const key in SKINS){
const s = SKINS[key];
if(s.currency !== 'diamond') continue;
const owned = save.ownedSkins.includes(key);
const equipped = save.equippedSkin === key;
const card = document.createElement('div');
card.className = 'shop-card premium';
card.innerHTML = `
<div>
<div class="swatch" style="color:${s.theme}"><canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas></div>
<h4 style="color:${s.accent}">${s.name}</h4>
<div class="card-power">⚡ +${calcSkinPower(s).toLocaleString('pt-BR')} Poder</div>
<div class="card-stats">${s.statBonus ? `⚔️ +${s.statBonus.dmg} • ❤️ +${s.statBonus.hp}<br>🛡️ +${s.statBonus.def} • ⚡ +${s.statBonus.atkSpd}% Vel.Atk` : '✨ Aura &amp; Chamas Animadas'}</div>
</div>
<div>
<div class="price dia">${diaIconSVG(13)} ${s.price.toLocaleString('pt-BR')}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipada' : owned ? 'Equipar' : 'Comprar'}</button>
</div>`;
const btn = card.querySelector('button');
if(equipped) btn.disabled = true;
else if(owned) btn.onclick = () => equipSkin(key);
else btn.onclick = () => buyDiamondSkin(key);
list.appendChild(card);
renderSkinThumbToCanvas(card.querySelector('canvas.skin-thumb-3d'), key);
}
}
function buySkin(key){
const s = SKINS[key];
if(!s || save.ownedSkins.includes(key)) return;
if(save.gold < s.price){ toast('Ouro insuficiente', '#ff6b6b'); return; }
openBuyConfirm(`Comprar <b style="color:#ffd740">${s.name}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${s.price.toLocaleString('pt-BR')} ${coinIconSVG(13)}</span>`, () => {
if(save.ownedSkins.includes(key) || save.gold < s.price) return;
save.gold -= s.price;
save.ownedSkins.push(key);
save.equippedSkin = key;
if(state.player){ state.player.color = getPlayerColor(); recalcPlayerStats(); }
persist(); Audio.sfx.purchase();
toast('Skin comprada e poder somado!', '#8bd48b');
renderSkins(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
});
}
function buyDiamondSkin(key){
const s = SKINS[key];
if(!s || save.ownedSkins.includes(key)) return;
if((save.diamonds || 0) < s.price){ toast('Diamantes insuficientes! Precisa de ' + s.price.toLocaleString('pt-BR') + ' ' + diaIconSVG(13), '#ff6b6b'); return; }
openBuyConfirm(`Comprar <b style="color:#ffd740">${s.name}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${s.price.toLocaleString('pt-BR')} ${diaIconSVG(13)}</span>`, () => {
if(save.ownedSkins.includes(key) || (save.diamonds || 0) < s.price) return;
spendDiamonds(s.price);
save.ownedSkins.push(key);
save.equippedSkin = key;
if(state.player){ state.player.color = getPlayerColor(); recalcPlayerStats(); }
persist(); Audio.sfx.purchase();
toast('Skin Lendária comprada e poder somado!', '#7ce8ff');
renderDiamondSkins(); updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
});
}
function equipSkin(key){
if(!save.ownedSkins.includes(key)) return;
save.equippedSkin = key;
if(state.player){ state.player.color = getPlayerColor(); recalcPlayerStats(); }
persist(); Audio.sfx.equip();
renderSkins(); renderDiamondSkins(); updateHUD(); toast('Skin equipada!', '#8bd48b');
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
/* ============================================================
   SISTEMA DE CLÃS COMPLETO
   ============================================================ */
const MAX_CLAN_MEMBERS = 80;
const LOCAL_CLANS_KEY = 'epicos_clans_cache_v1';
let clanStateCache = { clan: null, invites: [], pendingRequests: [], ranking: [], activity: null };
let currentClanTab = 'myclan';

function loadLocalClans(){
try {
const arr = JSON.parse(localStorage.getItem(LOCAL_CLANS_KEY) || '[]');
return Array.isArray(arr) ? arr : [];
} catch(e){ return []; }
}

function saveLocalClans(list){
try { localStorage.setItem(LOCAL_CLANS_KEY, JSON.stringify((list || []).slice(0, 80))); } catch(e){}
}

function upsertLocalClan(clanObj){
if(!clanObj || !clanObj.id) return;
const list = loadLocalClans().filter(c => c && c.id !== clanObj.id);
list.unshift(clanObj);
saveLocalClans(list);
}

function getSavedClanSnapshot(){
if(save.clanSnapshot && save.clanSnapshot.id) return save.clanSnapshot;
if(save.clanId && save.clanName){
const me = getMyOnlineProfile();
return {
id: save.clanId,
name: save.clanName,
tag: save.clanName.replace(/[^a-zA-Z0-9]/g,'').toUpperCase().slice(0,4) || 'CLAN',
leaderId: me.id,
leaderName: me.name,
memberCount: 1,
maxMembers: MAX_CLAN_MEMBERS,
totalPower: me.power || 0,
members: [{ id: me.id, name: me.name, level: me.level || 1, power: me.power || 0, cls: me.cls || 'tank' }],
createdAt: Date.now()
};
}
return null;
}

function openClanModal(){
if(!requireInternetConnection()) return;
currentClanTab = 'myclan';
document.querySelectorAll('#clanTabs .online-tab').forEach(b => b.classList.toggle('active', b.dataset.ctab === 'myclan'));
document.querySelectorAll('.clan-tab-pane').forEach(p => p.classList.toggle('show', p.id === 'ctab-myclan'));
openModal('clanModal');
renderClanUI();
refreshClanData();
}

function closeClanModal(){
closeVKB();
closeModal('clanModal');
}

function switchClanTab(tab){
currentClanTab = tab;
document.querySelectorAll('#clanTabs .online-tab').forEach(b => b.classList.toggle('active', b.dataset.ctab === tab));
document.querySelectorAll('.clan-tab-pane').forEach(p => p.classList.toggle('show', p.id === 'ctab-' + tab));
renderClanUI();
}

function bindClanVKBInputs(){
['clanNameInput','clanInviteInput'].forEach(id => {
const el = document.getElementById(id);
if(el) el.removeAttribute('readonly');
});
}

async function refreshClanData(silent){
const me = getMyOnlineProfile();
let gotServer = false;
try {
await syncOnlineProfile();
let res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/state?playerId=' + encodeURIComponent(me.id) + '&today=' + encodeURIComponent(getTodayStr()), {}, 3500);
if(res && res.ok){
gotServer = true;
let wasKicked = false;
if(!res.clan && save.clanId && save.clanName){
const snap = getSavedClanSnapshot();
if(snap){
try{
const restRes = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/restore', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({
playerId: me.id,
clanId: snap.id,
name: snap.name,
tag: snap.tag,
leaderId: snap.leaderId || me.id,
leaderName: snap.leaderName || me.name,
createdAt: snap.createdAt || Date.now()
})
}, 3500);
if(restRes && restRes.ok){
if(restRes.kicked){
wasKicked = true;
} else if(restRes.clan){
res.clan = restRes.clan;
}
if(Array.isArray(restRes.ranking)) res.ranking = restRes.ranking;
}
}catch(e){}
}
}
const srvRanking = Array.isArray(res.ranking) ? res.ranking : [];
if(res.clan){
save.clanId = res.clan.id;
save.clanName = res.clan.name;
save.clanSnapshot = {
id: res.clan.id, name: res.clan.name, tag: res.clan.tag,
leaderId: res.clan.leaderId, leaderName: res.clan.leaderName,
createdAt: res.clan.createdAt
};
upsertLocalClan(res.clan);
persist();
} else if(wasKicked || save.clanId){
save.clanId = null;
save.clanName = '';
save.clanSnapshot = null;
persist();
updateHUD();
if(document.getElementById('modePicker') && document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
const cleanSrvRanking = srvRanking.filter(c => c && c.id && (c.memberCount || (c.members && c.members.length) || 0) > 0);
saveLocalClans(cleanSrvRanking);
const mergedRanking = cleanSrvRanking.slice().sort((a,b)=>((b.totalPower||0)-(a.totalPower||0))||((b.memberCount||1)-(a.memberCount||1)));
clanStateCache = {
clan: res.clan || null,
invites: Array.isArray(res.invites) ? res.invites : [],
pendingRequests: Array.isArray(res.pendingRequests) ? res.pendingRequests : [],
ranking: mergedRanking,
activity: res.activity || null
};
const dot = document.getElementById('lobbyClanDot');
const isMgr = res.clan && (res.clan.leaderId === me.id || (Array.isArray(res.clan.viceLeaderIds) && res.clan.viceLeaderIds.includes(me.id)));
const reqCount = isMgr && Array.isArray(res.clan.joinRequests) ? res.clan.joinRequests.length : 0;
if(dot) dot.style.display = (clanStateCache.invites.length > 0 || reqCount > 0) ? 'block' : 'none';
}
} catch(e){}
if(!gotServer){
const snap = getSavedClanSnapshot();
if(snap) upsertLocalClan(snap);
clanStateCache = {
clan: snap,
invites: clanStateCache.invites || [],
pendingRequests: clanStateCache.pendingRequests || [],
ranking: loadLocalClans().sort((a,b)=>((b.totalPower||0)-(a.totalPower||0))||((b.memberCount||1)-(a.memberCount||1))),
activity: clanStateCache.activity || null
};
}
if(!silent) renderClanUI();
}

async function createClan(){
const inp = document.getElementById('clanNameInput');
const name = inp ? inp.value.trim() : '';
if(name.length < 3){ toast('Nome do clã precisa de pelo menos 3 letras!', '#ff6b6b'); return; }
if(save.clanId){ toast('Você já pertence a um clã!', '#ff6b6b'); return; }
if((save.diamonds || 0) < 1000){ toast('São necessários 1.000 Diamantes para criar um clã!', '#ff6b6b'); return; }
openBuyConfirm(`Criar o clã <b style="color:#ffd740">${escapeHtml(name)}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: 1.000 ${diaIconSVG(13)}</span>`, async () => {
if(save.clanId || (save.diamonds || 0) < 1000) return;
const me = getMyOnlineProfile();
const tag = name.replace(/[^a-zA-Z0-9]/g,'').toUpperCase().slice(0,4) || 'CLAN';
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/create', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: me.id, name, tag, leaderName: me.name, power: me.power, level: me.level })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Não foi possível criar o clã', '#ff6b6b'); return; }
spendDiamonds(1000);
save.clanId = res.clan.id;
save.clanName = res.clan.name;
save.clanSnapshot = {
id: res.clan.id, name: res.clan.name, tag: res.clan.tag,
leaderId: res.clan.leaderId || me.id, leaderName: res.clan.leaderName || me.name,
createdAt: res.clan.createdAt || Date.now()
};
upsertLocalClan(res.clan);
persist(); syncCloudSave(true); updateHUD(); updateLobbyUI();
Audio.sfx.purchase();
toast('🛡️ Clã "' + res.clan.name + '" criado e salvo no ranking!', '#fbbf24');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
});
}

async function joinClan(clanId){
if(save.clanId){ toast('Saia do seu clã atual antes de solicitar entrada em outro!', '#ff6b6b'); return; }
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/join', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: me.id, clanId, name: me.name, level: me.level, power: me.power, cls: me.cls })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Não foi possível solicitar entrada no clã', '#ff6b6b'); return; }
if(res.status === 'requested'){
if(!Array.isArray(clanStateCache.pendingRequests)) clanStateCache.pendingRequests = [];
if(!clanStateCache.pendingRequests.includes(clanId)) clanStateCache.pendingRequests.push(clanId);
Audio.sfx.click();
toast('📩 Solicitação enviada para "' + (res.clanName || 'o clã') + '"!', '#38bdf8');
await refreshClanData();
return;
}
if(res.clan){
save.clanId = res.clan.id;
save.clanName = res.clan.name;
save.clanSnapshot = {
id: res.clan.id, name: res.clan.name, tag: res.clan.tag,
leaderId: res.clan.leaderId, leaderName: res.clan.leaderName,
createdAt: res.clan.createdAt || Date.now()
};
upsertLocalClan(res.clan);
persist(); syncCloudSave(true); updateHUD(); updateLobbyUI();
Audio.sfx.purchase();
toast('🛡️ Você entrou no clã "' + res.clan.name + '"!', '#8bd48b');
switchClanTab('myclan');
await refreshClanData();
}
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

async function respondClanJoinRequest(targetId, accept){
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/join-respond', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ fromId: me.id, targetId, accept })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Erro ao responder solicitação', '#ff6b6b'); return; }
toast(accept ? '✅ Jogador aceito no clã!' : 'Solicitação recusada.', accept ? '#8bd48b' : '#94a3b8');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

async function inviteToClan(){
const inp = document.getElementById('clanInviteInput');
const targetId = inp ? inp.value.trim() : '';
if(!targetId){ toast('Digite o ID do jogador!', '#ff6b6b'); return; }
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/invite', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ fromId: me.id, fromName: me.name, targetId })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Erro ao convidar jogador', '#ff6b6b'); return; }
if(inp) inp.value = '';
toast('📩 Convite enviado para ' + targetId + '!', '#38bdf8');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

async function addMemberToClan(){
const inp = document.getElementById('clanInviteInput');
const targetId = inp ? inp.value.trim() : '';
if(!targetId){ toast('Digite o ID do jogador!', '#ff6b6b'); return; }
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/add', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ fromId: me.id, targetId })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Não foi possível adicionar jogador', '#ff6b6b'); return; }
if(inp) inp.value = '';
toast('✅ Jogador adicionado ao clã!', '#8bd48b');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

async function setClanMemberRole(targetId, role){
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/role', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ fromId: me.id, targetId, role })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Erro ao alterar cargo', '#ff6b6b'); return; }
toast(role === 'vice' ? '🛡️ Membro nomeado Vice-Líder!' : 'Cargo alterado para Membro.', '#fbbf24');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

async function kickClanMember(targetId){
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/kick', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ fromId: me.id, targetId })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Erro ao expulsar membro', '#ff6b6b'); return; }
toast('🚫 Membro expulso do clã.', '#fca5a5');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

async function respondClanInvite(clanId, accept){
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/respond', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: me.id, clanId, accept })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Erro ao responder convite', '#ff6b6b'); return; }
toast(accept ? '🛡️ Você entrou no clã!' : 'Convite recusado.', accept ? '#8bd48b' : '#94a3b8');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

async function leaveClan(){
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/clan/leave', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: me.id })
}, 4000);
if(!res || !res.ok){ toast((res && res.error) || 'Erro ao sair do clã', '#ff6b6b'); return; }
const leftClanId = save.clanId;
save.clanId = null; save.clanName = ''; save.clanSnapshot = null; persist(); syncCloudSave(true);
if(Array.isArray(res.ranking)){
saveLocalClans(res.ranking.filter(c => c && c.id && (c.memberCount || (c.members && c.members.length) || 0) > 0));
} else if(leftClanId){
saveLocalClans(loadLocalClans().filter(c => c && c.id !== leftClanId));
}
toast('Você saiu do clã.', '#ffd54f');
await refreshClanData();
} catch(e){ toast('Erro de conexão com o servidor', '#ff6b6b'); }
}

function buyClanMount(key){
if(!save.clanId){ toast('Você precisa estar em um Clã!', '#ff6b6b'); return; }
const m = MOUNTS[key];
if(!m || m.currency !== 'clanCoins') return;
if((save.ownedMounts || []).includes(key)){ equipMount(key); renderClanUI(); return; }
if((save.clanCoins || 0) < m.price){ toast(`Moedas do Clã insuficientes! (Necessário: ${m.price.toLocaleString('pt-BR')})`, '#ff6b6b'); return; }
openBuyConfirm(`Comprar <b style="color:#ffd740">${m.name}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${m.price.toLocaleString('pt-BR')} Moedas do Clã</span>`, () => {
if(!save.clanId || (save.ownedMounts || []).includes(key) || (save.clanCoins || 0) < m.price) return;
save.clanCoins -= m.price;
if(!save.ownedMounts) save.ownedMounts = [];
save.ownedMounts.push(key);
save.equippedMount = key;
if(state.player) recalcPlayerStats();
persist(); Audio.sfx.purchase();
updateHUD();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
toast('🛡️ Montaria ' + m.name + ' comprada e equipada!', '#fbbf24');
renderClanUI();
});
}

function renderClanUI(){
const db = document.getElementById('clanDiamondsBal'); if(db) db.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const cb = document.getElementById('clanCoinsBal'); if(cb) cb.textContent = (save.clanCoins || 0).toLocaleString('pt-BR');
const me = getMyOnlineProfile();
const clan = clanStateCache.clan;
const myPane = document.getElementById('ctab-myclan');
if(myPane){
if(clan){
const viceList = Array.isArray(clan.viceLeaderIds) ? clan.viceLeaderIds : [];
const isLeader = clan.leaderId === me.id;
const isVice = !isLeader && viceList.includes(me.id);
const canManage = isLeader || isVice;
const joinReqs = canManage && Array.isArray(clan.joinRequests) ? clan.joinRequests : [];
const reqsHtml = canManage ? `
<div class="clan-req-box">
<div class="clan-section-title" style="color:#38bdf8;margin-bottom:6px">📩 Solicitações do Clã (${joinReqs.length})</div>
${joinReqs.length ? joinReqs.map(r => `
<div class="clan-member-row">
<div style="flex:1;min-width:0">
<strong style="color:#fff">${escapeHtml(r.name)}</strong>
<div style="font-size:10px;color:#94a3b8">Nv.${r.level || 1} • ${(r.power || 0).toLocaleString('pt-BR')} Poder</div>
</div>
<div style="display:flex;gap:5px">
<button type="button" class="btn-primary" style="padding:5px 9px;font-size:10.5px" onclick="respondClanJoinRequest('${escapeHtml(r.id)}', true)">Aceitar</button>
<button type="button" class="btn-secondary" style="padding:5px 9px;font-size:10.5px;border-color:#f87171;color:#fca5a5" onclick="respondClanJoinRequest('${escapeHtml(r.id)}', false)">Recusar</button>
</div>
</div>`).join('') : '<div style="font-size:11.5px;color:#94a3b8">Nenhuma solicitação pendente no momento.</div>'}
</div>` : '';
const membersHtml = (clan.members || []).map(m => {
const isMemLeader = m.id === clan.leaderId;
const isMemVice = !isMemLeader && (m.role === 'vice' || viceList.includes(m.id));
const roleTag = isMemLeader ? 'Líder' : (isMemVice ? 'Vice-Líder' : '');
const roleBtns = (isLeader && !isMemLeader)
? `<button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px;border-color:#38bdf8;color:#7ce8ff" onclick="setClanMemberRole('${escapeHtml(m.id)}','${isMemVice ? 'member' : 'vice'}')">${isMemVice ? 'Rebaixar' : 'Vice-Líder'}</button>
<button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px;border-color:#f87171;color:#fca5a5" onclick="kickClanMember('${escapeHtml(m.id)}')">Expulsar</button>`
: ((isVice && !isMemLeader && !isMemVice)
? `<button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px;border-color:#f87171;color:#fca5a5" onclick="kickClanMember('${escapeHtml(m.id)}')">Expulsar</button>`
: '');
return `
<div class="clan-member-row">
<div style="flex:1;min-width:0">
<strong style="color:${isMemLeader ? '#fbbf24' : (isMemVice ? '#38bdf8' : '#fff')}">${escapeHtml(m.name)}</strong>
${roleTag ? `<span class="clan-badge-role ${isMemLeader ? 'leader' : 'vice'}">${roleTag}</span>` : ''}
<div style="font-size:10px;color:#94a3b8">ID: ${escapeHtml(m.id)} • Nv.${m.level || 1}</div>
</div>
<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:flex-end">
<div style="font-weight:900;color:#7ce8ff;font-size:12px">${(m.power || 0).toLocaleString('pt-BR')} Poder</div>
<button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px" onclick="openPlayerProfile('${escapeHtml(m.id)}')">Perfil</button>
<button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px" onclick="copyPlayerId('${escapeHtml(m.id)}')">ID</button>
${roleBtns}
</div>
</div>`;
}).join('');
myPane.innerHTML = `
<div class="clan-card">
<div class="clan-header-banner">
<div>
<div style="font-family:'Cinzel','Exo 2',serif;font-size:17px;font-weight:900;color:#fbbf24;letter-spacing:.9px;text-shadow:0 2px 6px rgba(0,0,0,0.7)">🛡️ ${escapeHtml(clan.name)}</div>
<div style="font-size:11px;color:#cbd5e1;margin-top:2px">Líder: <b style="color:#fde68a">${escapeHtml(clan.leaderName || me.name)}</b> • ${clan.memberCount || 1}/${clan.maxMembers || MAX_CLAN_MEMBERS} membro(s)</div>
</div>
<div class="clan-stat-pill">
<div style="font-size:9.5px;color:#94a3b8;text-transform:uppercase;letter-spacing:.6px">Poder do Clã</div>
<div style="font-size:16px;font-weight:900;color:#7ce8ff">⚡ ${(clan.totalPower || 0).toLocaleString('pt-BR')}</div>
</div>
</div>
${canManage ? `
<div style="display:flex;gap:6px;align-items:center;margin-bottom:10px;flex-wrap:wrap">
<input id="clanInviteInput" type="text" maxlength="32" placeholder="ID do jogador..." style="flex:1;min-width:130px;padding:9px 10px;border-radius:10px;border:1.5px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.94);color:#fff;font-size:12px">
<button type="button" class="btn-primary" style="padding:9px 11px;font-size:11.5px" onclick="addMemberToClan()">Adicionar</button>
<button type="button" class="btn-secondary" style="padding:9px 11px;font-size:11.5px" onclick="inviteToClan()">Convidar</button>
</div>` : ''}
${reqsHtml}
<div class="clan-section-title">⚔️ Membros do Clã</div>
<div style="max-height:175px;overflow-y:auto">${membersHtml || '<div style="font-size:12px;color:#94a3b8">Nenhum membro encontrado.</div>'}</div>
<div style="margin-top:10px;text-align:right">
<button type="button" class="btn-secondary" style="border-color:rgba(248,113,113,0.5);color:#fca5a5;padding:7px 12px;font-size:11px" onclick="leaveClan()">Sair do Clã</button>
</div>
</div>`;
} else {
const invHtml = (clanStateCache.invites || []).map(inv => `
<div class="clan-member-row">
<div>
<strong style="color:#fbbf24">${escapeHtml(inv.clanName)}</strong>
<div style="font-size:10px;color:#94a3b8">Convite de ${escapeHtml(inv.fromName || 'Líder')}</div>
</div>
<div style="display:flex;gap:6px">
<button type="button" class="btn-primary" style="padding:6px 10px;font-size:11px" onclick="respondClanInvite('${escapeHtml(inv.clanId)}', true)">Aceitar</button>
<button type="button" class="btn-secondary" style="padding:6px 10px;font-size:11px" onclick="respondClanInvite('${escapeHtml(inv.clanId)}', false)">Recusar</button>
</div>
</div>`).join('');
myPane.innerHTML = `
<div class="clan-card">
<div class="clan-section-title" style="color:#fbbf24;font-size:15px">🛡️ Criar Novo Clã</div>
<div style="font-size:12px;color:#e2e8f0;margin-bottom:10px">Custo: <strong style="color:#7ce8ff">1.000 Diamantes</strong> • Junte membros para disputar o Top 1.</div>
<div style="display:flex;gap:6px;align-items:center">
<input id="clanNameInput" type="text" maxlength="22" placeholder="Toque para digitar o nome do clã..." style="flex:1;padding:10px 12px;border-radius:10px;border:1.5px solid rgba(251,191,36,0.65);background:rgba(15,23,42,0.94);color:#fff;font-size:13px">
<button type="button" class="btn-primary" style="padding:10px 14px;font-size:12px" onclick="createClan()">Criar (1.000 💎)</button>
</div>
</div>
<div class="clan-card">
<div class="clan-section-title">📩 Convites Recebidos</div>
${invHtml || '<div style="font-size:12px;color:#94a3b8">Nenhum convite pendente. Seu ID: <strong style="color:#fff">' + escapeHtml(me.id) + '</strong></div>'}
</div>`;
}
}
const rankPane = document.getElementById('ctab-ranking');
if(rankPane){
const rList = (clanStateCache.ranking || []).filter(c => c && (c.memberCount || (c.members && c.members.length) || 0) > 0);
const pendingList = Array.isArray(clanStateCache.pendingRequests) ? clanStateCache.pendingRequests : [];
rankPane.innerHTML = `<div class="clan-card">
<div class="clan-section-title" style="color:#fbbf24;font-size:14px">🏆 Ranking de Poder dos Clãs (Máx. ${MAX_CLAN_MEMBERS}/clã)</div>
${rList.length ? rList.map((c, idx) => {
const mc = c.memberCount || 1;
const maxM = c.maxMembers || MAX_CLAN_MEMBERS;
const isMyClan = clan && clan.id === c.id;
const isFull = mc >= maxM;
const isPending = pendingList.includes(c.id);
const joinBtn = isMyClan
? `<span style="font-size:10px;color:#8bd48b;font-weight:800">Seu Clã</span>`
: (!clan
? (isPending
? `<span style="font-size:10px;color:#38bdf8;font-weight:800;padding:4px 8px;border-radius:8px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.4)">Solicitado</span>`
: (isFull
? `<span style="font-size:10px;color:#fca5a5;font-weight:800">Lotado (${mc}/${maxM})</span>`
: `<button type="button" class="btn-primary" style="padding:5px 10px;font-size:11px" onclick="joinClan('${escapeHtml(c.id)}')">Solicitar</button>`))
: '');
return `
<div class="clan-member-row">
<div style="flex:1;min-width:0">
<strong style="color:${idx===0?'#fbbf24':idx===1?'#e2e8f0':idx===2?'#f59e0b':'#fff'}">#${idx+1} ${escapeHtml(c.name)}</strong>
<div style="font-size:10px;color:#94a3b8">${mc}/${maxM} membro(s) • Líder: ${escapeHtml(c.leaderName || '')}</div>
</div>
<div style="display:flex;align-items:center;gap:8px">
<div style="font-weight:900;color:#7ce8ff">⚡ ${(c.totalPower || 0).toLocaleString('pt-BR')}</div>
${joinBtn}
</div>
</div>`;
}).join('') : '<div style="font-size:12px;color:#94a3b8">Nenhum clã registrado ainda.</div>'}
</div>`;
}
const actPane = document.getElementById('ctab-activity');
if(actPane){
const _td = getTodayStr();
const killsToday = (save.clanDailyDate === _td) ? (save.clanDailyKills || 0) : 0;
const myTotalEarned = Math.max(save.clanTotalCoinsEarned || 0, save.clanCoins || 0, killsToday);
const act = clanStateCache.activity || null;
const totalDailyAll = act ? (act.totalDailyCoinsAll || 0) : killsToday;
const totalAll = act ? Math.max(act.totalCoinsAll || 0, myTotalEarned) : myTotalEarned;
const coinRank = (act && Array.isArray(act.coinRanking) && act.coinRanking.length)
? act.coinRanking
: (myTotalEarned > 0 ? [{ id: me.id, name: me.name, level: save.level || 1, clanName: save.clanName || '', dailyCoins: killsToday, totalCoins: myTotalEarned }] : []);
const rankRowsHtml = coinRank.length ? coinRank.map((r, idx) => {
const posColor = idx === 0 ? '#fbbf24' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#f59e0b' : '#fff';
const isMe = r.id === me.id;
return `<div class="clan-member-row" style="${isMe ? 'border-color:rgba(251,191,36,0.55);background:linear-gradient(180deg,rgba(45,68,36,0.6),rgba(15,28,16,0.85))' : ''}">
<div style="flex:1;min-width:0">
<strong style="color:${posColor}">#${idx + 1} ${escapeHtml(r.name)}</strong>${isMe ? ' <span style="font-size:9.5px;color:#8bd48b;font-weight:900">(Você)</span>' : ''}
<div style="font-size:10px;color:#94a3b8">Nv.${r.level || 1}${r.clanName ? ' • 🛡️ ' + escapeHtml(r.clanName) : ''} • Hoje: +${(r.dailyCoins || 0).toLocaleString('pt-BR')}</div>
</div>
<div style="text-align:right">
<div style="font-weight:900;color:#fde047;font-size:12.5px">🪙 ${(r.totalCoins || 0).toLocaleString('pt-BR')}</div>
<div style="font-size:9.5px;color:#94a3b8">coletadas</div>
</div>
</div>`;
}).join('') : '<div style="font-size:12px;color:#94a3b8">Nenhuma moeda coletada ainda. Derrote mobs para pontuar!</div>';
actPane.innerHTML = `
<div class="clan-card">
<div class="clan-section-title" style="color:#fbbf24;font-size:14px">📊 Atividade Geral de Moedas (Todos os Jogadores)</div>
<div style="font-size:11.5px;color:#cbd5e1;margin-bottom:9px">Cada mob derrotado em um clã concede <strong style="color:#fde047">+1 Moeda do Clã</strong>. Acompanhe o total diário e histórico do servidor:</div>
<div class="clan-member-row"><span>Moedas diárias ganhas hoje (Geral)</span><strong style="color:#8bd48b">+${totalDailyAll.toLocaleString('pt-BR')}</strong></div>
<div class="clan-member-row"><span>Total geral já obtido (Todos os jogadores)</span><strong style="color:#fde047">🪙 ${totalAll.toLocaleString('pt-BR')}</strong></div>
<div class="clan-member-row"><span>Suas moedas ganhas hoje / Seu total</span><strong style="color:#7ce8ff">+${killsToday.toLocaleString('pt-BR')} hoje • ${myTotalEarned.toLocaleString('pt-BR')} total</strong></div>
</div>
<div class="clan-card">
<div class="clan-section-title" style="color:#fbbf24;font-size:14px">🏆 Ranking de Moedas Coletadas</div>
<div style="max-height:210px;overflow-y:auto">${rankRowsHtml}</div>
</div>`;
}
const shopPane = document.getElementById('ctab-shop');
if(shopPane){
if(!clan){
shopPane.innerHTML = `<div class="clan-card" style="text-align:center;padding:20px">
<div class="clan-section-title" style="color:#fbbf24;font-size:15px;justify-content:center">🐴 Loja Exclusiva do Clã</div>
<div style="font-size:12.5px;color:#e2e8f0">Você precisa estar em um Clã para visualizar e comprar as montarias exclusivas da Loja do Clã.</div>
</div>`;
} else {
const clanMountKeys = Object.keys(MOUNTS).filter(k => MOUNTS[k].currency === 'clanCoins');
const cardsHtml = clanMountKeys.map(k => {
const m = MOUNTS[k];
const owned = (save.ownedMounts || []).includes(k);
const equipped = save.equippedMount === k;
const pwr = calcMountPower(m);
const btnHtml = equipped
? `<button type="button" class="btn-secondary" style="padding:7px 10px;font-size:11px;width:100%" onclick="unequipMount();renderClanUI()">Desmontar</button>`
: owned
? `<button type="button" class="btn-primary" style="padding:7px 10px;font-size:11px;width:100%" onclick="equipMount('${k}');renderClanUI()">Montar</button>`
: `<button type="button" class="btn-primary" style="padding:7px 10px;font-size:11px;width:100%" onclick="buyClanMount('${k}')">Comprar (${m.price.toLocaleString('pt-BR')} Moedas)</button>`;
return `<div class="shop-card" style="margin:0">
<div>
<div class="swatch mount-thumb-slot" data-mount="${k}" style="color:${m.mane}">${window._mountThumbUrl && m.is3D ? `<img src="${window._mountThumbUrl}" alt="${m.name}" style="width:100%;height:100%;object-fit:contain">` : mountSprite(k)}</div>
<h4 style="color:#fde047">${m.name}</h4>
<div class="card-power">+${Math.round(m.speedBonus*100)}% Vel. • +${pwr.toLocaleString('pt-BR')} Poder</div>
</div>
<div>
<div class="price" style="color:#fde047">${m.price.toLocaleString('pt-BR')} Moedas</div>
${btnHtml}
</div>
</div>`;
}).join('');
ensureMountThumbnailLoaded();
shopPane.innerHTML = `<div class="clan-card">
<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px">
<div class="clan-section-title" style="color:#fbbf24;font-size:14px;margin-bottom:0">🐴 Loja Exclusiva do Clã</div>
<div style="font-size:12px;color:#fde047;font-weight:900">${(save.clanCoins || 0).toLocaleString('pt-BR')} Moedas</div>
</div>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:8px">${cardsHtml}</div>
</div>`;
}
}
bindClanVKBInputs();
}

/* ============================================================
   ARENA 3V3 COMPLETA
   ============================================================ */
let _mlKillBannerTimer = null;
function triggerMLKillEffect(victimName){
const now = performance.now();
state.brawlTotalKills = (state.brawlTotalKills || 0) + 1;
state.brawlStreak = (state.brawlStreak || 0) + 1;
if(now - (state.brawlLastKillTime || 0) <= 6500){
state.brawlMultiKill = (state.brawlMultiKill || 0) + 1;
} else {
state.brawlMultiKill = 1;
}
state.brawlLastKillTime = now;
let title = '⚔️ ABATE!';
if(state.brawlTotalKills === 1 && state.brawlMultiKill === 1){
title = '🩸 FIRST BLOOD!';
} else if(state.brawlMultiKill >= 5){
title = '👑 SAVAGE!';
} else if(state.brawlMultiKill === 4){
title = '💀 MANIAC!';
} else if(state.brawlMultiKill === 3){
title = '🔥 TRIPLE KILL!';
} else if(state.brawlMultiKill === 2){
title = '⚡ DOUBLE KILL!';
} else if(state.brawlStreak >= 7){
title = '👑 LEGENDARY!';
} else if(state.brawlStreak >= 5){
title = '🌟 GODLIKE!';
} else if(state.brawlStreak >= 3){
title = '🔥 KILLING SPREE!';
}
const banner = document.getElementById('mlKillBanner');
const titleEl = document.getElementById('mlKillTitle');
const subEl = document.getElementById('mlKillSub');
if(banner && titleEl && subEl){
titleEl.textContent = title;
subEl.textContent = `Você eliminou ${victimName} • +1 🏆 Troféu (Total: ${save.duelWins || 0})`;
banner.classList.remove('show');
void banner.offsetWidth;
banner.classList.add('show');
if(_mlKillBannerTimer) clearTimeout(_mlKillBannerTimer);
_mlKillBannerTimer = setTimeout(() => banner.classList.remove('show'), 2500);
}
flashScreen();
state.camera.shake = Math.max(state.camera.shake, 12);
Audio.sfx.phaseComplete();
}

let currentArenaRoom = null;
let arenaRoomPollTimer = null;
let arenaQueueCount = 0;

function clsLabelShort(c){
return c === 'archer' ? '🏹 Arqueiro' : c === 'mage' ? '🔮 Mago' : '🛡️ Tanque';
}

function bindArenaVKBInput(){
const el = document.getElementById('arenaJoinCodeInput');
if(el) el.removeAttribute('readonly');
}

let _arenaPreviewRaf = null;
function startArenaHeroPreviews(){
if(_arenaPreviewRaf) cancelAnimationFrame(_arenaPreviewRaf);
const loop = () => {
const modal = document.getElementById('arenaRoomModal');
if(!modal || !modal.classList.contains('show')){
_arenaPreviewRaf = null;
return;
}
const t = performance.now() * 0.001;
const members = (currentArenaRoom && Array.isArray(currentArenaRoom.members)) ? currentArenaRoom.members : [getMyOnlineProfile()];
for(let idx = 0; idx < 3; idx++){
const m = members[idx];
const cv = document.getElementById('arenaHeroCanvas_' + idx);
if(!m || !cv) continue;
const c2 = cv.getContext('2d');
c2.clearRect(0, 0, cv.width, cv.height);
const cx = cv.width * 0.5;
const cy = cv.height * 0.56;
const mCls = m.cls || 'tank';
const mSkin = m.equippedSkin || 'default';
const mGen = m.gender || 'male';
const sk = getEffectiveSkin(mCls, mSkin, mGen);
const tOff = t + idx * 0.7;
const cycle = tOff % 2.8;
const isActing = cycle > 1.75 && cycle < 2.22;
const atkPhase = isActing ? (2.22 - cycle) * 0.72 : 0;
const lungeX = atkPhase > 0 ? Math.sin((atkPhase / 0.36) * Math.PI) * 7 : 0;
const hopY = atkPhase > 0 ? -Math.sin((atkPhase / 0.36) * Math.PI) * 4 : Math.sin(tOff * 4.2) * 1.5;
const swayFacing = Math.PI * 0.5 + Math.sin(tOff * 1.2) * 0.16;
c2.save();
const auraR = 46 + Math.sin(tOff * 3.5) * 4;
const auraG = c2.createRadialGradient(cx + lungeX, cy + hopY, 6, cx + lungeX, cy + hopY, auraR);
auraG.addColorStop(0, (sk.accent || '#38bdf8') + '44');
auraG.addColorStop(0.6, (sk.theme || '#0284c7') + '22');
auraG.addColorStop(1, 'rgba(0,0,0,0)');
c2.fillStyle = auraG;
c2.beginPath(); c2.arc(cx + lungeX, cy + hopY, auraR, 0, Math.PI * 2); c2.fill();
c2.restore();
let drew3D = false;
if(is3DHeroClass(mCls)){
drew3D = drawArcher3DPreview(c2, cx, cy + 4, 122, {
cls: mCls,
gender: mGen,
skinKey: mSkin,
wingKey: m.equippedWing || null,
isMounted: false,
yaw: swayFacing - Math.PI * 0.5
});
}
if(!drew3D && (!is3DHeroClass(mCls) || archerPreview3d.failed)){
drawHeroModel(c2, cx + lungeX, cy + hopY, 32, mCls, mSkin, tOff * 8.5, swayFacing, tOff, null, atkPhase, mGen, {
mountKey: null,
wingKey: m.equippedWing || null
});
}
}
_arenaPreviewRaf = requestAnimationFrame(loop);
};
_arenaPreviewRaf = requestAnimationFrame(loop);
}

function renderArenaRoomChat(chatList){
const box = document.getElementById('arenaRoomChatMsgs');
if(!box) return;
const list = Array.isArray(chatList) ? chatList : [];
const prevLen = Number(box.dataset.count || 0);
if(list.length === 0){
box.innerHTML = '<div style="color:#64748b;font-size:11px">Nenhuma mensagem na sala ainda.</div>';
} else {
box.innerHTML = list.map(m => `<div><b style="color:#7ce8ff">${String(m.name||'Herói').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('');
}
if(list.length !== prevLen){
box.dataset.count = String(list.length);
box.scrollTop = box.scrollHeight;
}
}

async function sendArenaRoomChat(){
if(!currentArenaRoom) return;
const inp = document.getElementById('arenaRoomChatInput');
if(!inp) return;
const text = inp.value.trim();
if(!text) return;
inp.value = '';
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/chat', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId: currentArenaRoom.id, id: me.id, name: me.name, text })
}, 3000);
if(res && res.ok){
currentArenaRoom.chat = res.chat || [];
renderArenaRoomChat(currentArenaRoom.chat);
}
} catch(e){}
}

function renderArenaRoomUI(){
bindArenaVKBInput();
const badge = document.getElementById('arenaRoomIdBadge');
const slotsBox = document.getElementById('arenaGroupSlots');
const balTxt = document.getElementById('arenaPowerBalanceTxt');
const matchBtn = document.getElementById('arenaMatchBtn');
const cancelBtn = document.getElementById('arenaCancelSearchBtn');
if(!badge || !slotsBox) return;
const isSearching = currentArenaRoom && currentArenaRoom.status === 'searching';
const members = (currentArenaRoom && Array.isArray(currentArenaRoom.members)) ? currentArenaRoom.members : [getMyOnlineProfile()];
const leaderId = (currentArenaRoom && currentArenaRoom.leaderId) ? currentArenaRoom.leaderId : members[0]?.id;
badge.textContent = 'ID: ' + (currentArenaRoom ? currentArenaRoom.id : 'ARENA-LOCAL') + ` (${members.length}/3)`;
slotsBox.innerHTML = buildDungeonSlotsHtml(members, leaderId, 'arenaHeroCanvas');
startArenaHeroPreviews();
renderArenaRoomChat(currentArenaRoom ? (currentArenaRoom.chat || []) : []);
if(matchBtn) matchBtn.style.display = isSearching ? 'none' : '';
if(cancelBtn) cancelBtn.style.display = isSearching ? '' : 'none';
if(balTxt){
if(isSearching){
balTxt.textContent = `🔍 Pareando 3x3 (${arenaQueueCount}/6 jogadores reais na fila)... A batalha começa automaticamente!`;
balTxt.style.color = '#7ce8ff';
} else {
balTxt.textContent = `⚔️ Pareamento aleatório 3x3 — jogue só ou em trio contra 3 oponentes reais`;
balTxt.style.color = '#fde047';
}
}
}

async function openArenaRoom(){
if(!requireInternetConnection()) return;
closeModal('onlineModal');
openModal('arenaRoomModal');
const me = getMyOnlineProfile();
currentArenaRoom = { id: 'ARENA-' + Math.floor(1000 + Math.random()*9000), leaderId: me.id, status: 'waiting', members: [me] };
arenaQueueCount = 0;
renderArenaRoomUI();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/create', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ player: me })
}, 3000);
if(res && res.ok && res.room){
currentArenaRoom = res.room;
renderArenaRoomUI();
}
} catch(e){}
if(arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
arenaRoomPollTimer = setInterval(pollArenaRoomState, 2000);
}

async function pollArenaRoomState(){
if(!currentArenaRoom || !document.getElementById('arenaRoomModal')?.classList.contains('show')) return;
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/room/' + encodeURIComponent(currentArenaRoom.id), {}, 2500);
if(res && res.ok && res.room){
currentArenaRoom = res.room;
arenaQueueCount = res.queueCount || 0;
renderArenaRoomUI();
if(res.room.status === 'matched' && res.room.matchData){
launchArena3v3Match(res.room.matchData, false);
}
}
} catch(e){}
}

async function joinArenaRoomByCode(code){
const cleanCode = String(code || '').trim().toUpperCase();
if(!cleanCode){ toast('Digite o ID da sala (ex: ARENA-1234)', '#ff6b6b'); return; }
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/join', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId: cleanCode, player: me })
}, 3000);
if(res && res.ok && res.room){
currentArenaRoom = res.room;
closeModal('onlineModal');
openModal('arenaRoomModal');
renderArenaRoomUI();
if(arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
arenaRoomPollTimer = setInterval(pollArenaRoomState, 2500);
toast('Entrou na sala ' + res.room.id + '!', '#8bd48b');
} else {
toast((res && res.error) || 'Não foi possível entrar na sala.', '#ff6b6b');
}
} catch(e){
toast('Erro ao conectar na sala.', '#ff6b6b');
}
}

function joinArenaRoomByInput(){
const inp = document.getElementById('arenaJoinCodeInput');
if(inp) joinArenaRoomByCode(inp.value);
}

function joinArenaRoomFromChat(roomId){
setOnlineChatKeyboardOpen(false);
setOnlineChatPortrait(false);
joinArenaRoomByCode(roomId);
}

async function inviteArenaInGlobalChat(){
if(!currentArenaRoom) return;
const me = getMyOnlineProfile();
const msg = `⚔️ [SALA ${currentArenaRoom.id}] ${me.name} convidou para formar Trio 3v3! (⚡${(me.power||0).toLocaleString('pt-BR')})`;
onlineChatCache.push({ name: me.name, text: msg, ts: Date.now() });
try {
await fetchJsonTimeout(PAYMENT_API_URL + '/online/chat', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ name: me.name, text: msg })
}, 2500);
} catch(e){}
toast('📢 Convite enviado no Chat Global com ID ' + currentArenaRoom.id + '!', '#7ce8ff');
}

async function leaveArenaRoom(){
if(arenaRoomPollTimer){ clearInterval(arenaRoomPollTimer); arenaRoomPollTimer = null; }
if(currentArenaRoom){
try {
await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/leave', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId: currentArenaRoom.id, playerId: getPlayerUniqueId() })
}, 2000);
} catch(e){}
currentArenaRoom = null;
}
closeModal('arenaRoomModal');
}

function spawnSingleBrawlHero(pick, team){
if(!pick) return;
const teamSide = team || 'red';
const baseX = teamSide === 'blue' ? -480 : 480;
const sx = baseX + rand(-140, 140);
const sy = rand(-340, 340);
const rCls = ['tank', 'archer', 'mage'].includes(pick.cls) ? pick.cls : 'tank';
const rSkin = pick.equippedSkin || 'default';
const pwr = Math.max(1000, Number(pick.power) || 5000);
const rv = createEnemy('orc', sx, sy, Math.max(1, pick.level || 1));
rv.hp = Math.round(pwr * 1.15);
rv.maxHp = rv.hp;
rv.dmg = Math.round(Math.max(40, pwr * 0.036));
rv.speed = 180;
rv.r = 23;
rv.ranged = (rCls === 'archer' || rCls === 'mage');
rv.isBrawlHero = true;
rv.team = teamSide;
rv.isAlly = (teamSide === 'blue');
rv.rivalCls = rCls;
rv.rivalSkin = rSkin;
rv.rivalGender = 'male';
rv.playerId = pick.id;
rv.name = pick.name || 'Herói';
rv.color = teamSide === 'blue' ? '#38bdf8' : '#ef4444';
rv._spawnCfg = Object.assign({}, pick);
state.enemies.push(rv);
}

async function cancelArena3v3Search(){
if(!currentArenaRoom) return;
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/cancel', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId: currentArenaRoom.id })
}, 2500);
if(res && res.room) currentArenaRoom = res.room;
else currentArenaRoom.status = 'waiting';
} catch(e){
currentArenaRoom.status = 'waiting';
}
renderArenaRoomUI();
toast('Busca cancelada.', '#ffd54f');
}

async function startArena3v3Matchmaking(silent){
if(!requireInternetConnection()) return;
const me = getMyOnlineProfile();
const members = (currentArenaRoom && Array.isArray(currentArenaRoom.members) && currentArenaRoom.members.length)
? currentArenaRoom.members : [me];
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/matchmake', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId: currentArenaRoom ? currentArenaRoom.id : '', members })
}, 3000);
if(!res || !res.ok){
toast((res && res.error) || 'Erro ao entrar na fila 3v3.', '#ff6b6b');
return;
}
if(res.room) currentArenaRoom = res.room;
arenaQueueCount = res.queueCount || members.length;
if(res.matched && res.matchData){
launchArena3v3Match(res.matchData, silent);
} else {
renderArenaRoomUI();
if(arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
arenaRoomPollTimer = setInterval(pollArenaRoomState, 2000);
toast(`🔍 Na fila 3v3 (${arenaQueueCount}/6 jogadores reais)...`, '#7ce8ff');
}
} catch(e){
toast('Sem conexão com o servidor para parear jogadores reais.', '#ff6b6b');
}
}

function launchArena3v3Match(matchData, silent){
if(arenaRoomPollTimer){ clearInterval(arenaRoomPollTimer); arenaRoomPollTimer = null; }
const me = getMyOnlineProfile();
const blueTeam = Array.isArray(matchData.blueTeam) ? matchData.blueTeam : [];
const redTeam = Array.isArray(matchData.redTeam) ? matchData.redTeam : [];
const blueAllies = blueTeam.filter(m => m.id !== me.id).slice(0, 2);
const redOpponents = redTeam.slice(0, 3);
closeModal('arenaRoomModal');
if(typeof stopDuel1v1RematchPoll === 'function') stopDuel1v1RematchPoll();
closeModal('onlineModal');
closeModal('modePicker');
closeModal('duelResultModal');
closeModal('gameOverModal');
setOnlineChatKeyboardOpen(false);
setOnlineChatPortrait(false);
Audio.stopMusic();
runLoadingScreen('PARTIDA 3V3 ENCONTRADA (PLAYERS REAIS)...', 1800, () => {
document.getElementById('game').classList.add('in-battle');
document.getElementById('game').classList.remove('spectating');
state.arenaSpectating = false;
document.getElementById('dailyBossHud').style.display = 'none';
state.mode = 'brawl';
state.phase = 1;
state.brawlStreak = 0;
state.brawlMultiKill = 0;
state.brawlTotalKills = 0;
state.arenaBlueKills = 0;
state.arenaRedKills = 0;
state.gameOver = false;
state.gameStarted = true;
state.transitioning = false;
state.phaseInProgress = true;
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
state.player = createPlayer(save.cls);
state.player.x = -500; state.player.y = 0;
state.camera.x = -500; state.camera.y = 0;
for(const ally of blueAllies) spawnSingleBrawlHero(ally, 'blue');
for(const opp of redOpponents) spawnSingleBrawlHero(opp, 'red');
state.arenaRoomId = (currentArenaRoom && currentArenaRoom.id) || state.arenaRoomId || '';
state.lastArenaMatchData = matchData;
state.arenaGathering = true;
state.arenaCountdown = 5.0;
const totalMembers = Math.max(1, (currentArenaRoom && Array.isArray(currentArenaRoom.members) && currentArenaRoom.members.length) ? currentArenaRoom.members.length : 1);
state.arenaGatherInfo = { active: 1, total: totalMembers };
buildAbilities();
updateHUD();
Audio.startMusic();
syncOnlineProfile();
startArenaReadySync();
if(!silent) toast('⏳ Aguardando jogadores na arena...', '#7ce8ff');
});
}

let arenaReadyTimer = null;
let arenaResultPollTimer = null;

function stopArenaReadySync(){
if(arenaReadyTimer){ clearInterval(arenaReadyTimer); arenaReadyTimer = null; }
}

function startArenaReadySync(){
stopArenaReadySync();
const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
const meId = getPlayerUniqueId();
const startedAt = Date.now();
const ping = async () => {
if(!state.gameStarted || state.mode !== 'brawl' || !state.arenaGathering){
stopArenaReadySync();
return;
}
try {
if(roomId){
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/ready', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId, playerId: meId })
}, 1800);
if(res && res.ok){
state.arenaGatherInfo = { active: res.activeCount || 1, total: res.totalCount || 1 };
if(res.allReady){
state.arenaGathering = false;
state.arenaCountdown = (typeof res.remainingMs === 'number') ? Math.max(0.2, Math.min(5.0, res.remainingMs / 1000)) : 5.0;
stopArenaReadySync();
return;
}
}
}
} catch(e){}
if(Date.now() - startedAt >= 3000){
state.arenaGathering = false;
state.arenaCountdown = 5.0;
stopArenaReadySync();
}
};
ping();
arenaReadyTimer = setInterval(ping, 600);
}

function stopArenaResultPoll(){
if(arenaResultPollTimer){ clearInterval(arenaResultPollTimer); arenaResultPollTimer = null; }
}

function startArenaResultPoll(){
stopArenaResultPoll();
const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
if(!roomId) return;
const me = getMyOnlineProfile();
arenaResultPollTimer = setInterval(async () => {
if(!document.getElementById('duelResultModal')?.classList.contains('show')){
stopArenaResultPoll();
return;
}
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/room/' + encodeURIComponent(roomId), {}, 2000);
if(!res || !res.ok || !res.room) return;
currentArenaRoom = res.room;
const rBox = document.getElementById('duelResultRematchBox');
if(res.room.lastLeft && res.room.lastLeft.id !== me.id && (Date.now() - res.room.lastLeft.ts < 15000)){
if(rBox){
rBox.style.display = 'block';
rBox.innerHTML = `🚪 <b>${escapeHtml(res.room.lastLeft.name)}</b> saiu da arena.`;
}
}
const rm = res.room.rematch;
if(rm){
if(rm.ready){
stopArenaResultPoll();
if(state.lastArenaMatchData){
launchArena3v3Match(state.lastArenaMatchData, false);
} else {
closeModal('duelResultModal');
startArena3v3Matchmaking(false);
}
return;
}
if(rm.fromId !== me.id && rBox){
rBox.style.display = 'block';
rBox.innerHTML = `⚔️ <b>${escapeHtml(rm.fromName)}</b> está convidando para uma <b>REVANCHE</b>!<div style="margin-top:6px"><button type="button" class="btn-primary" style="padding:5px 12px;font-size:11px" onclick="acceptArenaRematch()">✅ Aceitar Revanche</button></div>`;
}
}
} catch(e){}
}, 1500);
}

async function requestArenaRematch(){
const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
const me = getMyOnlineProfile();
const rBox = document.getElementById('duelResultRematchBox');
if(!roomId){
stopArenaResultPoll();
closeModal('duelResultModal');
if(state.lastArenaMatchData) launchArena3v3Match(state.lastArenaMatchData, false);
else startArena3v3Matchmaking(false);
return;
}
if(rBox){
rBox.style.display = 'block';
rBox.innerHTML = '⚔️ Convite de revanche enviado! Aguardando resposta...';
}
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/rematch', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId, playerId: me.id, playerName: me.name, action: 'invite' })
}, 2500);
if(res && res.rematch && res.rematch.ready){
stopArenaResultPoll();
if(state.lastArenaMatchData) launchArena3v3Match(state.lastArenaMatchData, false);
else startArena3v3Matchmaking(false);
}
} catch(e){
toast('Erro ao enviar convite de revanche.', '#ff6b6b');
}
}

async function acceptArenaRematch(){
const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/rematch', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId, playerId: me.id, playerName: me.name, action: 'accept' })
}, 2500);
if(res && res.rematch && res.rematch.ready){
stopArenaResultPoll();
if(state.lastArenaMatchData) launchArena3v3Match(state.lastArenaMatchData, false);
else startArena3v3Matchmaking(false);
}
} catch(e){
toast('Erro ao aceitar revanche.', '#ff6b6b');
}
}

async function leaveArenaFromResult(){
stopArenaResultPoll();
stopArenaReadySync();
const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
const me = getMyOnlineProfile();
if(roomId){
try {
await fetchJsonTimeout(PAYMENT_API_URL + '/online/arena/rematch', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId, playerId: me.id, playerName: me.name, action: 'leave' })
}, 2000);
} catch(e){}
}
currentArenaRoom = null;
state.arenaRoomId = '';
closeModal('duelResultModal');
returnToLobbyFromDeath();
}

function enterBattleArena(){
startArena3v3Matchmaking(false);
}

/* ============================================================
   DUELO 1V1 ONLINE
   ============================================================ */
let duelReadyTimer = null;
let duelSyncTimer = null;
let duelSyncInFlight = false;
let duelSyncActive = false;

function stopDuelTimers(){
duelSyncActive = false;
duelSyncInFlight = false;
if(duelReadyTimer){ clearInterval(duelReadyTimer); duelReadyTimer = null; }
if(duelSyncTimer){ clearTimeout(duelSyncTimer); duelSyncTimer = null; }
}

function flushDuelSync(){
if(duelSyncActive && !duelSyncInFlight && typeof window._runDuelSyncTick === 'function'){
if(duelSyncTimer){ clearTimeout(duelSyncTimer); duelSyncTimer = null; }
window._runDuelSyncTick();
}
}

function applyRemoteDuelAction(rv, act){
if(!rv || !act || !state.player || state.player.hp <= 0) return;
const ang = Number(act.ang) || 0;
rv.facing = ang;
rv.atkAnim = 0.28;
const dmg = Number(act.dmg) || rv.dmg || 80;
if(act.type === 'basic'){
if(act.ranged){
state.enemyProjectiles.push({
x: rv.x, y: rv.y, vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620,
r: 7, dmg, color: act.color || '#38bdf8', life: 1.3, isFire: true
});
Audio.sfx.shootMagic();
} else {
state.fx.push({ type: 'slash', x: rv.x + Math.cos(ang) * 42, y: rv.y + Math.sin(ang) * 42, ang, life: 0.2, maxLife: 0.2, color: '#38bdf8' });
Audio.sfx.shoot();
if(dist(rv, state.player) <= 105 && state.player.dashing <= 0){
dealDamage(state.player, dmg, rv);
}
}
} else if(act.type === 'skill'){
state.enemyProjectiles.push({
x: rv.x, y: rv.y, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520,
r: 12, dmg: dmg * 1.45, color: '#fbbf24', life: 1.6, isFire: true
});
state.fx.push({ type: 'ring', x: rv.x, y: rv.y, life: 0.35, maxLife: 0.35, radius: 75, color: '#fbbf24' });
Audio.sfx.cast();
}
}

function startOnlineDuel(rival, matchId){
if(!requireInternetConnection()) return;
clearBattle3DScene();
stopDuelTimers();
state.lastDuelRival = rival;
const me = getMyOnlineProfile();
const resolvedMatchId = matchId || ('DUEL-' + [me.id, rival.id].sort().join('_'));
state.duelMatchId = resolvedMatchId;
state.duelOutActions = [];
state.duelLastSeq = 0;
if(onlinePollTimer){ clearInterval(onlinePollTimer); onlinePollTimer = null; }
inDuelLobby = false;
setOnlineChatKeyboardOpen(false);
closeModal('onlineModal');
closeModal('modePicker');
closeModal('duelResultModal');
Audio.stopMusic();
runLoadingScreen(`DUELO 1V1 • ${rival.name.toUpperCase()}...`, 1100, () => {
document.getElementById('game').classList.add('in-battle');
document.getElementById('dailyBossHud').style.display = 'none';
state.mode = 'duel';
state.phase = 1;
state.gameOver = false; state.gameStarted = true; state.transitioning = false; state.phaseInProgress = true;
state.arenaGathering = true;
state.arenaCountdown = 5.0;
state.arenaGatherInfo = { active: 1, total: 2 };
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
const isLeft = String(me.id) < String(rival.id);
state.player = createPlayer(save.cls);
state.player.x = isLeft ? -180 : 180;
state.player.y = 0;
state.player.facing = isLeft ? 0 : Math.PI;
state.camera.x = 0; state.camera.y = 0;
const pwr = Math.max(5000, rival.power || 20000);
const rv = createEnemy('orc', isLeft ? 180 : -180, 0, Math.max(10, rival.level || 10));
rv.hp = Math.round(pwr * 1.4);
rv.maxHp = rv.hp;
rv.dmg = Math.round(Math.max(80, pwr * 0.045));
rv.speed = 165;
rv.r = 24;
rv.facing = isLeft ? Math.PI : 0;
rv.ranged = (rival.cls === 'archer' || rival.cls === 'mage');
rv.isDuelRival = true;
rv.rivalCls = rival.cls || 'tank';
rv.rivalSkin = rival.equippedSkin || 'default';
rv.rivalData = rival;
rv.name = rival.name;
state.enemies.push(rv);
buildAbilities(); updateHUD(); Audio.startMusic();
toast('⏳ Aguardando os 2 jogadores entrarem na partida...', '#7ce8ff');
const pingReady = async () => {
if(!state.gameStarted || state.mode !== 'duel' || !state.arenaGathering){
if(duelReadyTimer){ clearInterval(duelReadyTimer); duelReadyTimer = null; }
return;
}
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/ready', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ matchId: resolvedMatchId, playerId: me.id, rivalId: rival.id })
}, 1800);
if(res && res.ok){
state.arenaGatherInfo = { active: res.activeCount || 1, total: 2 };
if(res.allReady){
state.arenaGathering = false;
state.arenaCountdown = res.goAt ? Math.max(0.5, Math.min(5.0, (res.goAt - Date.now()) / 1000)) : 5.0;
if(duelReadyTimer){ clearInterval(duelReadyTimer); duelReadyTimer = null; }
}
}
} catch(e){}
};
pingReady();
duelReadyTimer = setInterval(pingReady, 450);
duelSyncActive = true;
const runDuelSyncTick = async () => {
if(!duelSyncActive || !state.gameStarted || state.mode !== 'duel' || state.gameOver){
stopDuelTimers();
return;
}
if(!state.player || duelSyncInFlight) return;
duelSyncInFlight = true;
const out = (state.duelOutActions || []).splice(0, 10);
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/sync', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
matchId: resolvedMatchId,
playerId: me.id,
rivalId: rival.id,
x: Math.round(state.player.x),
y: Math.round(state.player.y),
vx: Math.round(state.player.vx || 0),
vy: Math.round(state.player.vy || 0),
facing: Number((state.player.facing || 0).toFixed(3)),
walkAnim: Number((state.player.walkAnim || 0).toFixed(2)),
atkAnim: Number((state.player.atkAnim || 0).toFixed(2)),
hp: Math.max(0, Math.round(state.player.hp)),
maxHp: Math.round(state.player.maxHp),
actions: out,
sinceSeq: state.duelLastSeq || 0
})
}, 1200);
if(res && res.ok){
if(typeof res.lastSeq === 'number') state.duelLastSeq = Math.max(state.duelLastSeq || 0, res.lastSeq);
const rivalEnt = state.enemies.find(en => en.isDuelRival);
if(rivalEnt && res.opponent){
rivalEnt._remoteState = res.opponent;
rivalEnt._remoteRecvAt = Date.now();
}
if(rivalEnt && Array.isArray(res.oppActions) && !state.arenaGathering && !(state.arenaCountdown > 0)){
for(const act of res.oppActions) applyRemoteDuelAction(rivalEnt, act);
}
}
} catch(e){}
duelSyncInFlight = false;
if(duelSyncActive && state.gameStarted && state.mode === 'duel' && !state.gameOver){
const nextDelay = (state.duelOutActions && state.duelOutActions.length > 0) ? 10 : 45;
duelSyncTimer = setTimeout(runDuelSyncTick, nextDelay);
}
};
window._runDuelSyncTick = runDuelSyncTick;
runDuelSyncTick();
});
}

let duel1v1RematchTimer = null;

function stopDuel1v1RematchPoll(){
if(duel1v1RematchTimer){ clearInterval(duel1v1RematchTimer); duel1v1RematchTimer = null; }
}

function startDuel1v1RematchPoll(){
stopDuel1v1RematchPoll();
const me = getMyOnlineProfile();
duel1v1RematchTimer = setInterval(async () => {
const inResult = document.getElementById('duelResultModal')?.classList.contains('show');
const inGo = document.getElementById('gameOverModal')?.classList.contains('show');
if((!inResult && !inGo) || state.mode !== 'duel'){
stopDuel1v1RematchPoll();
return;
}
try {
const poll = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/poll?id=' + encodeURIComponent(me.id), {}, 2000);
if(poll && poll.accepted && poll.accepted.opponent){
stopDuel1v1RematchPoll();
toast('⚔️ Revanche aceita! Entrando na Arena...', '#69f0ae');
startOnlineDuel(poll.accepted.opponent, poll.accepted.matchId);
return;
}
const boxId = inResult ? 'duelResultRematchBox' : 'goRematchBox';
const box = document.getElementById(boxId);
if(poll && poll.declined && box){
box.style.display = 'block';
box.innerHTML = '❌ O oponente recusou o convite de revanche.';
return;
}
if(poll && poll.incoming && box){
const inv = poll.incoming;
if(box.dataset.invId !== inv.id){
box.dataset.invId = inv.id;
box.style.display = 'block';
box.innerHTML = `⚔️ <b>${escapeHtml(inv.fromName || 'Rival')}</b> convidou para uma <b>REVANCHE</b>!<div style="margin-top:6px;display:flex;gap:6px;justify-content:center"><button type="button" class="btn-primary" style="padding:5px 12px;font-size:11px;background:linear-gradient(180deg,#22c55e,#15803d)" onclick="stopDuel1v1RematchPoll();respondDuelInvite('${escapeHtml(inv.id)}', true)">✅ Aceitar</button><button type="button" class="btn-secondary" style="padding:5px 10px;font-size:11px" onclick="respondDuelInvite('${escapeHtml(inv.id)}', false);document.getElementById('${boxId}').style.display='none';document.getElementById('${boxId}').dataset.invId='';">❌ Recusar</button></div>`;
}
}
} catch(e){}
}, 1400);
}

async function request1v1DuelRematch(boxId){
const rival = state.lastDuelRival;
if(!rival || !rival.id){ toast('Rival não encontrado para revanche.', '#ff6b6b'); return; }
const me = getMyOnlineProfile();
const box = document.getElementById(boxId || 'goRematchBox');
if(box){
box.style.display = 'block';
box.innerHTML = `⏳ Convite de revanche enviado para <b>${escapeHtml(rival.name || 'Rival')}</b>! Aguardando ele aceitar...`;
}
startDuel1v1RematchPoll();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/challenge', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ fromId: me.id, fromName: me.name, fromPower: me.power, toId: rival.id })
}, 3000);
if(res && res.ok){
toast(`⚔️ Convite de revanche enviado para ${rival.name}!`, '#ffd54f');
} else if(box){
box.innerHTML = '❌ Não foi possível enviar o convite de revanche.';
}
} catch(e){
if(box) box.innerHTML = '❌ Erro de conexão ao enviar convite de revanche.';
}
}

function finishOnlineDuel(rival){
if(state.transitioning) return;
state.transitioning = true;
stopDuelTimers();
Audio.sfx.phaseComplete();
save.duelWins = (save.duelWins || 0) + 1;
save.gold = (save.gold || 0) + 250;
save.gems.yellow = (save.gems.yellow || 0) + 1;
persist();
syncCloudSave(true);
try {
fetchJsonTimeout(PAYMENT_API_URL + '/online/sync', {
method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(getMyOnlineProfile())
}).catch(()=>{});
} catch(e){}
updateHUD();
showWave('🏆 VITÓRIA NO DUELO 1V1!');
setTimeout(() => {
state.gameStarted = false;
Audio.stopMusic();
const title = document.getElementById('duelResultTitle');
const body = document.getElementById('duelResultBody');
const rBox = document.getElementById('duelResultRematchBox');
const acts = document.getElementById('duelResultActions');
if(title){ title.textContent = '⚔️ VITÓRIA NO DUELO!'; title.style.color = '#7ce8ff'; }
if(body){
body.innerHTML = `Você derrotou <b>${(rival && rival.name) || 'seu rival'}</b>!<br><br>${coinIconSVG(14)} <b>+250 Ouro</b> • ${stoneDiamond('yellow',14)} <b>+1 Pedra Amarela</b><br>🏆 Troféus / Vitórias no Perfil: <b>${save.duelWins}</b>`;
}
if(rBox){ rBox.style.display = 'none'; rBox.innerHTML = ''; rBox.dataset.invId = ''; }
if(acts){
acts.innerHTML = `<button type="button" class="btn-primary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();openOnlineModal();switchOnlineTab('duel');">Novo Duelo ⚔️</button><button type="button" class="btn-secondary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();">Lobby</button>`;
}
openModal('duelResultModal');
}, 3000);
}

/* ============================================================
   MASMORRA EM GRUPO (3 JOGADORES • 20 ONDAS)
   ============================================================ */
let myDungeonRoom = null;
let myDungeonDifficulty = 'normal';
let dungeonPollTimer = null;
let dungeonSyncTimer = null;
let dungeonReadyTimer = null;
let dungeonCountdownTimer = null;
let dungeonPendingActions = [];
let dungeonLastSeq = 0;

function isDungeonDailyRewardAvailable(){
return (save.dungeonDailyDate || null) !== getTodayStr();
}

function isDungeonXpBoostActive(){
return (save.dungeonXpBoostDate || null) === getTodayStr();
}

function buyDungeonXpBoost(){
if(isDungeonXpBoostActive()){
toast('⚡ XP 200% já está ativo hoje!', '#8bd48b');
return;
}
if((save.diamonds || 0) < 500){
toast('💎 Diamantes insuficientes! Precisa de 500 💎.', '#ff6b6b');
return;
}
save.diamonds -= 500;
save.spentDiamonds = (save.spentDiamonds || 0) + 500;
save.dungeonXpBoostDate = getTodayStr();
persist();
Audio.sfx.purchase();
updateHUD();
renderDungeonLobby();
toast('⚡ XP 200% ativado! Baú Normal = 20.000 XP • Baú Épico = 40.000 XP!', '#fbbf24');
}

function getDungeonBossStats(diff, wave){
const w = Math.max(1, Math.min(20, Number(wave) || 1));
if(diff === 'epic'){
return {
hp: Math.round(750000 * Math.pow(1.50, w - 1)),
dmg: Math.round(115000 * Math.pow(1.54, w - 1)),
speed: Math.round(235 + (w - 1) * 10),
recPower: Math.round(900000 * Math.pow(1.30, w - 1)),
xp: 20000,
hpPctMelee: 0.28, hpPctProj: 0.24, hpPctDash: 0.48, hpPctBlast: 0.55
};
}
return {
hp: Math.round(350000 * Math.pow(1.18, w - 1)),
dmg: Math.round(12000 * Math.pow(1.14, w - 1)),
speed: Math.round(175 + (w - 1) * 4),
recPower: Math.round(110000 * Math.pow(1.12, w - 1)),
xp: 10000,
hpPctMelee: 0.12, hpPctProj: 0.10, hpPctDash: 0.20, hpPctBlast: 0.24
};
}

function getDungeonAliveCount(){
const allies = state.enemies.filter(e => e.isDungeonAlly && e.hp > 0).length;
const selfAlive = (state.player && state.player.hp > 0) ? 1 : 0;
return allies + selfAlive;
}

function stopDungeonTimers(){
if(dungeonPollTimer){ clearInterval(dungeonPollTimer); dungeonPollTimer = null; }
if(dungeonSyncTimer){ clearInterval(dungeonSyncTimer); dungeonSyncTimer = null; }
if(dungeonReadyTimer){ clearInterval(dungeonReadyTimer); dungeonReadyTimer = null; }
if(dungeonCountdownTimer){ clearInterval(dungeonCountdownTimer); dungeonCountdownTimer = null; }
}

function openDungeonChest(diff, count){
if(!save.dungeonChests) save.dungeonChests = { normal:0, epic:0 };
const avail = save.dungeonChests[diff] || 0;
const n = Math.min(avail, Math.max(1, Number(count) || 1));
if(n <= 0) return;
save.dungeonChests[diff] -= n;
const mult = isDungeonXpBoostActive() ? 2 : 1;
const xpPerChest = (diff === 'epic' ? 20000 : 10000) * mult;
const totalXp = xpPerChest * n;
let totalDias = 0, totalGold = 0;
const st = { white:0, green:0, yellow:0, red:0 };
for(let i = 0; i < n; i++){
if(diff === 'epic'){
totalDias += Math.floor(100 + Math.random() * 41);
totalGold += Math.floor(450 + Math.random() * 451);
st.white += Math.floor(4 + Math.random() * 4);
st.green += Math.floor(3 + Math.random() * 3);
st.yellow += Math.floor(2 + Math.random() * 3);
st.red += Math.floor(1 + Math.random() * 2);
} else {
totalDias += Math.floor(45 + Math.random() * 16);
totalGold += Math.floor(150 + Math.random() * 201);
st.white += Math.floor(2 + Math.random() * 3);
st.green += Math.floor(1 + Math.random() * 3);
st.yellow += Math.floor(1 + Math.random() * 2);
if(Math.random() < 0.45) st.red += 1;
}
}
save.diamonds = (save.diamonds || 0) + totalDias;
save.gold = (save.gold || 0) + totalGold;
save.xp = (save.xp || 0) + totalXp;
addGems(st);
processLevelUps();
persist();
Audio.sfx.purchase();
updateHUD();
renderEquip();
toast(`🎁 Abriu ${n}x Baú ${diff === 'epic' ? 'Épico' : 'Normal'}: +${totalXp.toLocaleString('pt-BR')} XP • +${totalDias}💎 • +${totalGold}🪙 (${gemSummary(st)})`, '#fbbf24');
}

function buildDungeonSlotsHtml(members, leaderId, canvasPrefix = 'dungeonHeroCanvas'){
return [0,1,2].map(idx => {
const m = members[idx];
if(!m){
return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:178px;padding:10px 6px;border-radius:12px;border:1.5px dashed rgba(148,163,184,0.35);background:rgba(15,23,42,0.55);color:#64748b;text-align:center;gap:6px">
<div style="width:52px;height:52px;border-radius:50%;border:1.5px dashed rgba(148,163,184,0.35);display:flex;align-items:center;justify-content:center;font-size:22px;opacity:0.65">?</div>
<div style="font-size:10.5px;font-weight:800">Vaga ${idx+1}/3</div>
<div style="font-size:9.5px;opacity:0.8">Aguardando aliado...</div>
</div>`;
}
const isLdr = leaderId && m.id === leaderId;
const mCls = m.cls || 'tank';
const mSkin = m.equippedSkin || 'default';
const mGen = m.gender || 'male';
const skObj = getEffectiveSkin(mCls, mSkin, mGen);
const mntObj = m.equippedMount && MOUNTS[m.equippedMount] ? MOUNTS[m.equippedMount] : null;
return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:space-between;min-height:178px;padding:8px 6px;border-radius:12px;background:linear-gradient(180deg,rgba(30,41,59,0.92),rgba(15,23,42,0.96));border:1.5px solid ${isLdr?'rgba(251,191,36,0.75)':'rgba(56,189,248,0.45)'};text-align:center;position:relative">
<div style="font-size:11px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${isLdr?'👑 ':''}${String(m.name||'Herói').replace(/</g,'&lt;')}</div>
<canvas id="${canvasPrefix}_${idx}" width="160" height="140" style="width:108px;height:95px;display:block;margin:0 auto"></canvas>
<div style="font-size:9px;color:${skObj.accent||'#7ce8ff'};font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${skObj.name||'Padrão'}${mntObj?' • 🐎':''}</div>
<div style="font-size:9.5px;color:#94a3b8;font-weight:700">${CLASSES[mCls]?.name||'Herói'} • Lv ${m.level||1}</div>
<div style="font-size:10.5px;font-weight:900;color:#fbbf24">⚡ ${Number(m.power||0).toLocaleString('pt-BR')}</div>
</div>`;
}).join('');
}

function renderDungeonLobby(){
const wrap = document.getElementById('dungeonLobbyWrap');
if(!wrap) return;
const myId = getPlayerUniqueId();
if(!myDungeonRoom){
const nSt = getDungeonBossStats('normal', 1);
const eSt = getDungeonBossStats('epic', 1);
const meProf = getMyOnlineProfile();
const previewSlotsHtml = buildDungeonSlotsHtml([meProf], meProf.id);
wrap.innerHTML = `
<div style="background:rgba(15,23,42,0.88);border:1.5px solid rgba(56,189,248,0.4);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px">
<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
<div style="font-family:'Cinzel','Exo 2',serif;font-size:13.5px;font-weight:900;color:#7ce8ff;letter-spacing:.6px">MASMORRA EM GRUPO (3P • 20 ONDAS)</div>
<span style="font-size:10px;font-weight:800;color:${isDungeonDailyRewardAvailable()?'#86efac':'#fde68a'}">${isDungeonDailyRewardAvailable()?'🎁 Recompensa 1/1':'🤝 Modo Ajuda'}</span>
</div>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${previewSlotsHtml}</div>
<div style="display:flex;gap:6px">
<button type="button" class="cfg-pill ${myDungeonDifficulty==='normal'?'active':''}" style="flex:1" onclick="setDungeonDifficulty('normal')">🛡️ Normal (100k+)</button>
<button type="button" class="cfg-pill ${myDungeonDifficulty==='epic'?'active':''}" style="flex:1" onclick="setDungeonDifficulty('epic')">🔥 Épica (Torre+)</button>
</div>
<div style="font-size:10.5px;color:${myDungeonDifficulty==='epic'?'#fda4af':'#93c5fd'};font-weight:700">
${myDungeonDifficulty==='epic'
? `🔥 Épica • Onda 1: ${eSt.hp.toLocaleString('pt-BR')} HP • Baú Épico (~120 💎 + Pedras Raras)`
: `🛡️ Normal • Onda 1: ${nSt.hp.toLocaleString('pt-BR')} HP • Baú Normal (~50 💎 + Pedras)`}
</div>
</div>
<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(30,41,59,0.9);border:1.5px solid ${isDungeonXpBoostActive()?'#4ade80':'rgba(251,191,36,0.5)'};border-radius:10px;padding:7px 10px">
<div style="font-size:11px;line-height:1.35">
<b style="color:${isDungeonXpBoostActive()?'#86efac':'#fbbf24'}">⚡ Bônus XP 200% na Masmorra</b><br>
<span style="color:#cbd5e1">${isDungeonXpBoostActive()?'ATIVO hoje! Normal: 20k XP • Épica: 40k XP':'Dobra o XP dos baús hoje (Normal: 20k • Épica: 40k)'}</span>
</div>
${isDungeonXpBoostActive()
? '<span style="font-size:11px;font-weight:900;color:#86efac;padding:6px 10px;border-radius:8px;background:rgba(22,163,74,0.25)">✅ ATIVO</span>'
: '<button type="button" class="btn-primary" style="padding:7px 11px;font-size:11px;white-space:nowrap" onclick="buyDungeonXpBoost()">⚡ Ativar (500 💎)</button>'}
</div>
<div style="display:flex;gap:6px;flex-wrap:wrap">
<button type="button" class="btn-primary" style="flex:1.2;padding:10px 12px;font-size:12px" onclick="pairDungeonGroup()">🔍 Parear Grupo (3P)</button>
<button type="button" class="btn-secondary" style="flex:1;padding:10px 12px;font-size:12px;border-color:#4ade80;color:#86efac" onclick="openFriendsToInvite('dungeon')">👥 Chamar Amigo</button>
<button type="button" class="btn-secondary" style="flex:1;padding:10px 12px;font-size:12px" onclick="createDungeonRoom()">🏰 Criar Sala</button>
</div>
<div style="display:flex;gap:6px;align-items:center">
<input id="dungeonCodeInput" type="text" maxlength="12" placeholder="Código (ex: MASM-1234)" style="flex:1;padding:9px 11px;border-radius:10px;border:1.5px solid rgba(56,189,248,0.4);background:rgba(15,23,42,0.92);color:#fff;font-size:12.5px;text-transform:uppercase">
<button type="button" class="btn-secondary" style="padding:9px 14px;font-size:12px" onclick="joinDungeonRoomByInput()">Entrar</button>
</div>`;
startDungeonHeroPreviews();
return;
}
const r = myDungeonRoom;
const isLeader = r.leaderId === myId;
const members = r.members || [];
const count = members.length;
const slotsHtml = buildDungeonSlotsHtml(members, r.leaderId);
wrap.innerHTML = `
<div style="background:rgba(15,23,42,0.9);border:1.5px solid #38bdf8;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px">
<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
<div style="font-family:'Cinzel','Exo 2',serif;font-size:13px;font-weight:900;color:#7ce8ff">GRUPO: <span style="color:#fbbf24">${r.id}</span> (${count}/3)</div>
<div style="display:flex;gap:4px">
${isLeader ? `
<button type="button" class="cfg-pill ${r.difficulty==='normal'?'active':''}" style="padding:4px 8px;font-size:10.5px" onclick="setDungeonDifficulty('normal')">🛡️ Normal</button>
<button type="button" class="cfg-pill ${r.difficulty==='epic'?'active':''}" style="padding:4px 8px;font-size:10.5px" onclick="setDungeonDifficulty('epic')">🔥 Épica</button>
` : `<span style="font-size:11px;font-weight:900;color:${r.difficulty==='epic'?'#fda4af':'#7ce8ff'}">${r.difficulty==='epic'?'🔥 Modo Épico':'🛡️ Modo Normal'}</span>`}
</div>
</div>
<div style="padding:5px 8px;border-radius:8px;font-size:10.5px;font-weight:800;background:${isDungeonDailyRewardAvailable()?'rgba(22,163,74,0.2)':'rgba(217,119,6,0.2)'};color:${isDungeonDailyRewardAvailable()?'#86efac':'#fde68a'}">
${isDungeonDailyRewardAvailable() ? '🎁 Recompensa Diária: Disponível (Baús + 2× XP)' : '🤝 Modo Ajuda: Sem recompensas hoje (ajudando o grupo)'}
</div>
<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${slotsHtml}</div>
<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(30,41,59,0.75);border:1px solid ${isDungeonXpBoostActive()?'#4ade80':'rgba(251,191,36,0.45)'};border-radius:9px;padding:6px 9px">
<span style="font-size:10.5px;font-weight:800;color:${isDungeonXpBoostActive()?'#86efac':'#fde68a'}">${isDungeonXpBoostActive()?'⚡ XP 200% ATIVO (20k/40k por baú)':'⚡ Ativar XP 200% nos baús hoje?'}</span>
${isDungeonXpBoostActive()
? '<span style="font-size:10.5px;font-weight:900;color:#86efac">✅ ATIVO</span>'
: '<button type="button" class="btn-primary" style="padding:5px 9px;font-size:10.5px" onclick="buyDungeonXpBoost()">500 💎</button>'}
</div>
<div style="display:flex;gap:6px;flex-wrap:wrap">
${count < 3 ? `<button type="button" class="btn-secondary" style="flex:1;padding:8px 10px;font-size:11.5px;border-color:#38bdf8;color:#7ce8ff" onclick="pairDungeonGroup()">🔍 Parear</button>` : ''}
<button type="button" class="btn-secondary" style="flex:1;padding:8px 10px;font-size:11.5px" onclick="inviteDungeonInChat()">📢 Chat Global</button>
<button type="button" class="btn-secondary" style="flex:1;padding:8px 10px;font-size:11.5px;border-color:#4ade80;color:#86efac" onclick="openFriendsToInvite('dungeon')">👥 Chamar Amigo</button>
${isLeader ? `<button type="button" class="btn-primary" style="flex:1;padding:8px 10px;font-size:11.5px" onclick="startDungeonGroup()">⚔️ Iniciar (${count}/3)</button>` : `<div style="flex:1;text-align:center;font-size:11px;color:#cbd5e1;align-self:center">Aguardando líder iniciar...</div>`}
<button type="button" class="btn-secondary" style="padding:8px 10px;font-size:11.5px;border-color:#ef4444;color:#fca5a5" onclick="leaveDungeonRoom()">🚪 Sair</button>
</div>
<div style="background:rgba(2,6,23,0.62);border:1px solid rgba(56,189,248,0.28);border-radius:10px;padding:7px 9px;display:flex;flex-direction:column;gap:5px">
<div style="font-size:10.5px;font-weight:800;color:#7ce8ff">💬 Chat da Sala (só quem está no grupo vê)</div>
<div id="dungeonRoomChatMsgs" style="height:64px;overflow-y:auto;font-size:11.5px;color:#e2e8f0;display:flex;flex-direction:column;gap:3px">${(r.chat && r.chat.length) ? r.chat.map(m => `<div><b style="color:#7ce8ff">${String(m.name||'Herói').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('') : '<div style="color:#64748b;font-size:11px">Nenhuma mensagem no grupo ainda.</div>'}</div>
<div style="display:flex;gap:6px;align-items:center">
<input id="dungeonRoomChatInput" type="text" maxlength="200" placeholder="Conversar no grupo..." style="flex:1;padding:6px 9px;border-radius:8px;border:1px solid rgba(56,189,248,0.35);background:rgba(15,23,42,0.92);color:#fff;font-size:11.5px" onkeydown="if(event.key==='Enter')sendDungeonRoomChat()">
<button type="button" class="btn-primary" style="padding:6px 11px;font-size:11px" onclick="sendDungeonRoomChat()">Enviar</button>
</div>
</div>
</div>`;
const dBox = document.getElementById('dungeonRoomChatMsgs');
if(dBox) dBox.scrollTop = dBox.scrollHeight;
startDungeonHeroPreviews();
}

async function sendDungeonRoomChat(){
if(!myDungeonRoom) return;
const inp = document.getElementById('dungeonRoomChatInput');
if(!inp) return;
const text = inp.value.trim();
if(!text) return;
inp.value = '';
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/chat', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ roomId: myDungeonRoom.id, id: me.id, name: me.name, text })
}, 3000);
if(res && res.ok){
myDungeonRoom.chat = res.chat || [];
renderDungeonLobby();
}
} catch(e){}
}

let _dungeonPreviewRaf = null;
function startDungeonHeroPreviews(){
if(_dungeonPreviewRaf) cancelAnimationFrame(_dungeonPreviewRaf);
const loop = () => {
const modal = document.getElementById('onlineModal');
const pane = document.getElementById('otab-dungeon');
if(!modal || !modal.classList.contains('show') || !pane || !pane.classList.contains('active')){
_dungeonPreviewRaf = null;
return;
}
const t = performance.now() * 0.001;
const members = myDungeonRoom ? (myDungeonRoom.members || []) : [getMyOnlineProfile()];
for(let idx = 0; idx < 3; idx++){
const m = members[idx];
const cv = document.getElementById('dungeonHeroCanvas_' + idx);
if(!m || !cv) continue;
const c2 = cv.getContext('2d');
c2.clearRect(0, 0, cv.width, cv.height);
const cx = cv.width * 0.5;
const cy = cv.height * 0.56;
const mCls = m.cls || 'tank';
const mSkin = m.equippedSkin || 'default';
const mGen = m.gender || 'male';
const sk = getEffectiveSkin(mCls, mSkin, mGen);
const tOff = t + idx * 0.7;
const cycle = tOff % 2.8;
const isActing = cycle > 1.75 && cycle < 2.22;
const atkPhase = isActing ? (2.22 - cycle) * 0.72 : 0;
const lungeX = atkPhase > 0 ? Math.sin((atkPhase / 0.36) * Math.PI) * 7 : 0;
const hopY = atkPhase > 0 ? -Math.sin((atkPhase / 0.36) * Math.PI) * 4 : Math.sin(tOff * 4.2) * 1.5;
const swayFacing = Math.PI * 0.5 + Math.sin(tOff * 1.2) * 0.16;
c2.save();
const auraR = 46 + Math.sin(tOff * 3.5) * 4;
const auraG = c2.createRadialGradient(cx + lungeX, cy + hopY, 6, cx + lungeX, cy + hopY, auraR);
auraG.addColorStop(0, (sk.accent || '#38bdf8') + '44');
auraG.addColorStop(0.6, (sk.theme || '#0284c7') + '22');
auraG.addColorStop(1, 'rgba(0,0,0,0)');
c2.fillStyle = auraG;
c2.beginPath(); c2.arc(cx + lungeX, cy + hopY, auraR, 0, Math.PI * 2); c2.fill();
c2.restore();
let drew3D = false;
if(is3DHeroClass(mCls)){
drew3D = drawArcher3DPreview(c2, cx, cy + 4, 122, {
cls: mCls,
gender: mGen,
skinKey: mSkin,
wingKey: m.equippedWing || null,
isMounted: false,
yaw: swayFacing - Math.PI * 0.5
});
}
if(!drew3D && (!is3DHeroClass(mCls) || archerPreview3d.failed)){
drawHeroModel(c2, cx + lungeX, cy + hopY, 32, mCls, mSkin, tOff * 8.5, swayFacing, tOff, null, atkPhase, mGen, {
mountKey: null,
wingKey: m.equippedWing || null
});
}
}
_dungeonPreviewRaf = requestAnimationFrame(loop);
};
_dungeonPreviewRaf = requestAnimationFrame(loop);
}

async function pairDungeonGroup(){
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/pair', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ player: getMyOnlineProfile(), difficulty: myDungeonDifficulty })
}, 4000);
if(res && res.ok && res.room){
myDungeonRoom = res.room;
startDungeonRoomPoll();
renderDungeonLobby();
if(res.paired){
toast(`🔍 Pareado no grupo ${res.room.id} (${(res.room.members||[]).length}/3)!`, '#8bd48b');
} else {
toast(`🔍 Grupo ${res.room.id} aberto na fila! Aguardando aliados...`, '#7ce8ff');
}
}
} catch(e){ toast('Erro ao parear grupo da Masmorra.', '#ff6b6b'); }
}

async function createDungeonRoom(){
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/create', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ player: getMyOnlineProfile(), difficulty: myDungeonDifficulty })
}, 4000);
if(res && res.ok && res.room){
myDungeonRoom = res.room;
startDungeonRoomPoll();
renderDungeonLobby();
toast(`🏰 Grupo ${res.room.id} criado! Chame mais 2 jogadores.`, '#7ce8ff');
}
} catch(e){ toast('Erro ao criar grupo da Masmorra.', '#ff6b6b'); }
}

async function joinDungeonRoom(roomId){
const code = String(roomId || '').trim().toUpperCase();
if(!code){ toast('Digite o código do grupo!', '#ff6b6b'); return; }
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/join', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ roomId: code, player: getMyOnlineProfile() })
}, 4000);
if(res && res.ok && res.room){
myDungeonRoom = res.room;
startDungeonRoomPoll();
renderDungeonLobby();
toast(`🏰 Entrou no grupo ${res.room.id}!`, '#8bd48b');
} else {
toast((res && res.error) || 'Não foi possível entrar.', '#ff6b6b');
}
} catch(e){ toast('Grupo não encontrado ou cheio (3/3).', '#ff6b6b'); }
}

function joinDungeonRoomByInput(){
const inp = document.getElementById('dungeonCodeInput');
if(inp) joinDungeonRoom(inp.value);
}

async function joinDungeonFromChat(roomId){
switchOnlineTab('dungeon');
await joinDungeonRoom(roomId);
}

async function setDungeonDifficulty(diff){
if(!myDungeonRoom) return;
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/difficulty', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ roomId: myDungeonRoom.id, playerId: getPlayerUniqueId(), difficulty: diff })
}, 3500);
if(res && res.ok && res.room){ myDungeonRoom = res.room; renderDungeonLobby(); }
} catch(e){}
}

async function inviteDungeonInChat(){
if(!myDungeonRoom) return;
const diffTxt = myDungeonRoom.difficulty === 'epic' ? 'ÉPICA 🔥' : 'NORMAL 🛡️';
const msg = `Venha para a Masmorra ${diffTxt} (20 Ondas)! [MASMORRA ${myDungeonRoom.id}]`;
try {
await fetchJsonTimeout(PAYMENT_API_URL + '/online/chat', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ id: getPlayerUniqueId(), name: save.charName || save.playerName || 'Herói', text: msg })
}, 3500);
toast('📢 Convite enviado no Chat Global!', '#8bd48b');
} catch(e){ toast('Erro ao enviar convite.', '#ff6b6b'); }
}

async function leaveDungeonRoom(){
if(dungeonPollTimer){ clearInterval(dungeonPollTimer); dungeonPollTimer = null; }
if(myDungeonRoom){
const rid = myDungeonRoom.id;
myDungeonRoom = null;
fetch(PAYMENT_API_URL + '/online/dungeon/leave', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ roomId: rid, playerId: getPlayerUniqueId() })
}).catch(()=>{});
}
renderDungeonLobby();
}

function startDungeonRoomPoll(){
if(dungeonPollTimer) clearInterval(dungeonPollTimer);
dungeonPollTimer = setInterval(async () => {
if(!myDungeonRoom) return;
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/room/' + encodeURIComponent(myDungeonRoom.id), {}, 3000);
if(res && res.ok && res.room){
myDungeonRoom = res.room;
if(res.room.status === 'playing' && state.mode !== 'dungeon'){
clearInterval(dungeonPollTimer); dungeonPollTimer = null;
enterDungeonBattle(res.room);
return;
}
if(document.getElementById('otab-dungeon')?.classList.contains('active')){
if(document.activeElement && document.activeElement.id === 'dungeonRoomChatInput'){
const dBox = document.getElementById('dungeonRoomChatMsgs');
if(dBox && Array.isArray(res.room.chat)){
dBox.innerHTML = res.room.chat.length ? res.room.chat.map(m => `<div><b style="color:#7ce8ff">${String(m.name||'Herói').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('') : '<div style="color:#64748b;font-size:11px">Nenhuma mensagem no grupo ainda.</div>';
dBox.scrollTop = dBox.scrollHeight;
}
} else {
renderDungeonLobby();
}
}
}
} catch(e){}
}, 1500);
}

async function startDungeonGroup(){
if(!myDungeonRoom) return;
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/start', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ roomId: myDungeonRoom.id, playerId: getPlayerUniqueId() })
}, 4000);
if(res && res.ok && res.room){
myDungeonRoom = res.room;
if(dungeonPollTimer){ clearInterval(dungeonPollTimer); dungeonPollTimer = null; }
enterDungeonBattle(res.room);
} else {
toast((res && res.error) || 'Não foi possível iniciar.', '#ff6b6b');
}
} catch(e){ toast('Erro ao iniciar a Masmorra.', '#ff6b6b'); }
}

function spawnDungeonWaveBoss(wave, diff){
state.enemies = state.enemies.filter(e => e.isDungeonAlly);
state.enemyProjectiles = [];
const st = getDungeonBossStats(diff, wave);
const boss = createEnemy('boss', 260, 0, Math.max(25, wave * 12));
boss.hp = st.hp;
boss.maxHp = st.hp;
boss.speed = st.speed;
boss.dmg = st.dmg;
boss.r = 46;
boss.ranged = false;
boss.isTowerBoss = true;
boss.isDungeonBoss = true;
boss.towerFloor = diff === 'epic' ? (wave + 1) : Math.max(1, Math.floor(wave / 3));
boss.skillCd = diff === 'epic' ? 1.35 : 2.1;
boss.rangedCd = diff === 'epic' ? 0.55 : 0.9;
boss.name = `${diff === 'epic' ? '🔥 LORDE ÉPICO' : '🛡️ GUARDIÃO'} • ONDA ${wave}`;
boss.color = diff === 'epic' ? '#ff1744' : '#38bdf8';
boss.body = diff === 'epic' ? '#4a0018' : '#0f172a';
boss.accent = '#ffd740';
state.enemies.push(boss);
showWave(`MASMORRA ONDA ${wave}/20 ${diff === 'epic' ? '🔥' : '🛡️'}`);
Audio.sfx.bossSpawn();
}

function enterDungeonBattle(room){
clearBattle3DScene();
stopDungeonTimers();
closeModal('onlineModal');
closeModal('modePicker');
closeModal('duelResultModal');
Audio.stopMusic();
const diff = room.difficulty === 'epic' ? 'epic' : 'normal';
runLoadingScreen(`MASMORRA ${diff === 'epic' ? 'ÉPICA' : 'NORMAL'} • ONDA 1/20...`, 1200, () => {
document.getElementById('game').classList.add('in-battle');
document.getElementById('game').classList.remove('spectating');
document.getElementById('dailyBossHud').style.display = 'none';
state.mode = 'dungeon';
state.phase = 1;
state.dungeonRoomId = room.id;
state.dungeonIsLeader = (room.leaderId === getPlayerUniqueId());
state.dungeonDiff = diff;
state.dungeonWave = 1;
state.dungeonChestsGranted = 0;
state.dungeonXpEarned = 0;
state.dungeonRewardEligible = isDungeonDailyRewardAvailable();
state.dungeonPendingDamage = 0;
state.dungeonSpectating = false;
state.gameOver = false;
state.gameStarted = true;
state.transitioning = false;
state.phaseInProgress = true;
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
dungeonPendingActions = [];
dungeonLastSeq = 0;
state.player = createPlayer(save.cls);
const myId = getPlayerUniqueId();
const members = room.members || [];
const myIdx = Math.max(0, members.findIndex(m => m.id === myId));
state.player.x = -240;
state.player.y = (myIdx - 1) * 90;
state.camera.x = 0; state.camera.y = 0;
members.forEach((m, idx) => {
if(m.id === myId) return;
const ally = createEnemy('skeleton', -240, (idx - 1) * 90, m.level || 1);
ally.isDungeonAlly = true;
ally.allyId = m.id;
ally.name = m.name || 'Aliado';
ally.rivalCls = m.cls || 'tank';
ally.rivalSkin = m.equippedSkin || 'default';
ally.rivalGender = m.gender || 'male';
ally.rivalMount = m.equippedMount || null;
ally.rivalWing = m.equippedWing || null;
ally.hp = Math.max(5000, (m.power || 50000) * 1.2);
ally.maxHp = ally.hp;
ally.r = 22;
ally.facing = 0;
state.enemies.push(ally);
});
spawnDungeonWaveBoss(1, diff);
buildAbilities(); updateHUD(); Audio.startMusic();
startDungeonReadyFlow(room.id);
});
}

function startDungeonReadyFlow(roomId){
state.arenaGathering = true;
state.arenaCountdown = 5;
const ov = document.getElementById('arenaCountdownOverlay');
const titleEl = document.getElementById('arenaCdTitle');
const numEl = document.getElementById('arenaCdNum');
const subEl = document.getElementById('arenaCdSub');
if(ov) ov.classList.add('show');
if(titleEl) titleEl.textContent = 'AGUARDANDO JOGADORES...';
if(numEl) numEl.textContent = '⏳';
if(subEl) subEl.textContent = 'Sincronizando grupo na Masmorra...';
const pollReady = async () => {
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/ready', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ roomId, playerId: getPlayerUniqueId() })
}, 2500);
if(!res || !res.ok) return;
_unreadFriendIds = Array.isArray(res.unreadFriendIds) ? res.unreadFriendIds : [];
const totalUnread = Number(res.unreadMessageTotal || 0);
const fDot = document.getElementById('lobbyFriendsDot');
if(fDot) fDot.style.display = totalUnread > 0 ? 'block' : 'none';
if(totalUnread > _lastUnreadFriendMsgTotal){
try { if(Audio && Audio.sfx && Audio.sfx.message) Audio.sfx.message(); } catch(e){}
if(document.getElementById('friendsModal')?.classList.contains('show')){
if(_activeDmFriendId) loadFriendDm(_activeDmFriendId);
else renderOnlineFriends();
}
}
_lastUnreadFriendMsgTotal = totalUnread;
if(!res.allReady){
if(subEl) subEl.textContent = `Jogadores ativos: ${res.activeCount || 1}/${res.totalCount || 3}`;
return;
}
if(dungeonReadyTimer){ clearInterval(dungeonReadyTimer); dungeonReadyTimer = null; }
const goAt = Date.now() + Math.max(0, Math.min(5000, Number(res.remainingMs ?? 5000)));
if(titleEl) titleEl.textContent = 'MASMORRA COMEÇANDO EM...';
if(subEl) subEl.textContent = 'Desvie das habilidades do chefão!';
const tick = () => {
const rem = Math.max(0, goAt - Date.now());
const sec = Math.ceil(rem / 1000);
state.arenaCountdown = sec;
if(numEl) numEl.textContent = sec > 0 ? String(sec) : 'VAI!';
if(rem <= 0){
if(dungeonCountdownTimer){ clearInterval(dungeonCountdownTimer); dungeonCountdownTimer = null; }
state.arenaGathering = false;
state.arenaCountdown = 0;
if(ov) ov.classList.remove('show');
startDungeonSyncLoop(roomId);
}
};
tick();
dungeonCountdownTimer = setInterval(tick, 120);
} catch(e){}
};
pollReady();
dungeonReadyTimer = setInterval(pollReady, 550);
}

let _dungeonSyncBusy = false;
let _dungeonSyncQueued = false;

function flushDungeonSync(){
if(state.mode !== 'dungeon' || !state.dungeonRoomId) return;
if(_dungeonSyncBusy){ _dungeonSyncQueued = true; return; }
_dungeonSyncBusy = true;
_dungeonSyncQueued = false;
const p = state.player;
const dmgOut = Math.round(state.dungeonPendingDamage || 0);
state.dungeonPendingDamage = 0;
const acts = dungeonPendingActions.splice(0, 10);
const curBoss = state.enemies.find(e => e.isDungeonBoss);
const bossPayload = (state.dungeonIsLeader && curBoss)
? { x: curBoss.x, y: curBoss.y, vx: curBoss.vx || 0, vy: curBoss.vy || 0, facing: curBoss.facing || 0 }
: null;
fetchJsonTimeout(PAYMENT_API_URL + '/online/dungeon/sync', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({
roomId: state.dungeonRoomId,
playerId: getPlayerUniqueId(),
x: p ? p.x : 0, y: p ? p.y : 0,
vx: p ? (p.vx || 0) : 0, vy: p ? (p.vy || 0) : 0,
facing: p ? (p.facing || 0) : 0,
walkAnim: p ? (p.walkAnim || 0) : 0,
atkAnim: p ? (p.atkAnim || 0) : 0,
hp: p ? Math.max(0, p.hp) : 0,
maxHp: p ? p.hpMax : 1,
dead: !p || p.hp <= 0,
damageDealt: dmgOut,
wave: state.dungeonWave || 1,
bossState: bossPayload,
actions: acts,
sinceSeq: dungeonLastSeq
})
}, 2200).then(res => {
_dungeonSyncBusy = false;
if(!res || !res.ok || state.mode !== 'dungeon'){
if(_dungeonSyncQueued){ _dungeonSyncQueued = false; flushDungeonSync(); }
return;
}
if(typeof res.isLeader === 'boolean') state.dungeonIsLeader = res.isLeader;
if(res.lastSeq) dungeonLastSeq = res.lastSeq;
const alliesMap = res.allies || {};
for(const en of state.enemies){
if(en.isDungeonAlly && alliesMap[en.allyId]){
en._remoteState = alliesMap[en.allyId];
en._remoteRecvAt = Date.now();
}
}
const chestsEarned = Number(res.chestsEarned || 0);
if(chestsEarned > (state.dungeonChestsGranted || 0)){
const prev = state.dungeonChestsGranted || 0;
const gained = chestsEarned - prev;
state.dungeonChestsGranted = chestsEarned;
if(state.dungeonRewardEligible){
save.dungeonDailyDate = getTodayStr();
if(!save.dungeonChests) save.dungeonChests = { normal:0, epic:0 };
const key = state.dungeonDiff === 'epic' ? 'epic' : 'normal';
save.dungeonChests[key] = (save.dungeonChests[key] || 0) + gained;
const mult = isDungeonXpBoostActive() ? 2 : 1;
const xpPer = (key === 'epic' ? 20000 : 10000) * mult;
state.dungeonXpEarned = (state.dungeonXpEarned || 0) + xpPer * gained;
updateHUD();
persist();
toast(`🎁 +${gained} Baú ${key==='epic'?'Épico':'Normal'} (${chestsEarned}/20) na Mochila! (${xpPer.toLocaleString('pt-BR')} XP ao abrir)`, '#fbbf24');
} else {
toast('🤝 Boss derrotado! (Modo Ajuda — recompensa diária já resgatada hoje)', '#7ce8ff');
}
}
if(res.finished){
finishDungeonRun(!!res.victory);
return;
}
const srvWave = Number(res.wave || 1);
if(srvWave !== (state.dungeonWave || 1) || !state.enemies.find(e => e.isDungeonBoss)){
state.dungeonWave = srvWave;
spawnDungeonWaveBoss(state.dungeonWave, state.dungeonDiff);
}
const boss = state.enemies.find(e => e.isDungeonBoss);
if(boss){
if(typeof res.bossHp === 'number'){
boss.maxHp = Number(res.bossMaxHp || boss.maxHp);
boss.hp = Math.max(1, Number(res.bossHp));
}
if(!state.dungeonIsLeader && res.bossState){
boss._remoteBossState = res.bossState;
boss._remoteBossAt = Date.now();
}
}
if(_dungeonSyncQueued || (state.dungeonPendingDamage || 0) > 0){
_dungeonSyncQueued = false;
flushDungeonSync();
}
}).catch(() => {
_dungeonSyncBusy = false;
if(_dungeonSyncQueued){ _dungeonSyncQueued = false; }
});
}

function startDungeonSyncLoop(roomId){
if(dungeonSyncTimer) clearInterval(dungeonSyncTimer);
dungeonSyncTimer = setInterval(flushDungeonSync, 65);
}

function finishDungeonRun(victory){
if(state.transitioning) return;
state.transitioning = true;
stopDungeonTimers();
state.dungeonSpectating = false;
document.getElementById('game').classList.remove('spectating');
document.getElementById('stun-vignette').classList.remove('show');
if(victory){
Audio.sfx.phaseComplete();
showWave('🏆 MASMORRA 20/20 CONCLUÍDA!');
} else {
Audio.sfx.gameOver();
showWave('💀 GRUPO DERROTADO NA MASMORRA!');
}
const chests = state.dungeonChestsGranted || 0;
const waveReached = state.dungeonWave || 1;
const diffLabel = state.dungeonDiff === 'epic' ? 'Épica 🔥' : 'Normal 🛡️';
setTimeout(() => {
state.gameStarted = false;
state.gameOver = true;
Audio.stopMusic();
const title = document.getElementById('duelResultTitle');
const body = document.getElementById('duelResultBody');
const rBox = document.getElementById('duelResultRematchBox');
const acts = document.getElementById('duelResultActions');
if(title){
title.textContent = victory ? '🏆 MASMORRA CONCLUÍDA!' : '💀 FIM DA MASMORRA';
title.style.color = victory ? '#fbbf24' : '#f87171';
}
if(body){
const xpTot = state.dungeonXpEarned || 0;
const rewHtml = state.dungeonRewardEligible
? `🎁 Baús ganhos (já na Mochila): <b>${chests}x Baú ${state.dungeonDiff === 'epic' ? 'Épico' : 'Normal'}</b><br>✨ XP nos Baús (ganha ao abrir na Mochila): <b style="color:#93c5fd">+${xpTot.toLocaleString('pt-BR')} XP</b>`
: `🤝 <b>Modo Ajuda:</b> recompensa diária já resgatada hoje (nenhum baú ou XP ganho).`;
body.innerHTML = `${victory ? 'Parabéns! O grupo derrotou todos os <b>20 chefões</b>!' : `O grupo caiu na <b>Onda ${waveReached}/20</b>.`}<br>Modo: <b>${diffLabel}</b><br><br>${rewHtml}`;
}
if(rBox){ rBox.style.display = 'none'; rBox.innerHTML = ''; }
if(acts){
acts.innerHTML = `<button type="button" class="btn-primary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();openEquipFromLobby();">🎒 Abrir Mochila</button><button type="button" class="btn-secondary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();">Lobby</button>`;
}
myDungeonRoom = null;
openModal('duelResultModal');
}, 1500);
}

/* ============================================================
   SANTUÁRIO ONLINE (MINI MUNDO ABERTO)
   ============================================================ */
const SANCTUARY_ZONES = [
{ id:'green',  name:'Zona Verde (20k+)',    x:-1150, y:-1050, r:400, color:'#22c55e', hp:14000,   dmg:2250,   speed:95,  mobR:18, drop:1,  gem:'green',  count:30 },
{ id:'blue',   name:'Zona Azul (20k+)',     x: 1150, y:-1050, r:400, color:'#38bdf8', hp:14000,   dmg:2250,   speed:95,  mobR:18, drop:1,  gem:'white',  count:30 },
{ id:'orange', name:'Zona Laranja (100k+)', x:-1150, y: 1050, r:420, color:'#f97316', hp:115000,  dmg:16000,  speed:115, mobR:22, drop:3,  gem:'yellow', count:30 },
{ id:'purple', name:'Zona Roxa (400k+)',    x: 1150, y: 1050, r:420, color:'#a855f7', hp:580000,  dmg:72500,  speed:135, mobR:26, drop:5,  gem:'yellow', count:30 },
{ id:'red',    name:'Zona Vermelha (1M+)',  x:    0, y:-1450, r:440, color:'#ef4444', hp:1850000, dmg:210000, speed:155, mobR:30, drop:10, gem:'red',    count:30 }
];

let sanctuarySyncTimer = null;
let _sanctuarySyncBusy = false;

function getSanctuaryKillsToday(){
if(save.sanctuaryDailyDate !== getTodayStr()){
save.sanctuaryDailyDate = getTodayStr();
save.sanctuaryDailyKills = 0;
}
return save.sanctuaryDailyKills || 0;
}

let _sanctuaryRewardsOpen = false;

function toggleSanctuaryRewards(){
_sanctuaryRewardsOpen = !_sanctuaryRewardsOpen;
const panel = document.getElementById('sanctuaryRewardsPanel');
if(panel) panel.style.display = _sanctuaryRewardsOpen ? 'flex' : 'none';
}

function renderSanctuaryLobby(){
const wrap = document.getElementById('sanctuaryLobbyWrap');
if(!wrap) return;
const kills = getSanctuaryKillsToday();
wrap.innerHTML = `
<div style="background:rgba(15,23,42,0.88);border:1.5px solid rgba(56,189,248,0.4);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px">
<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
<div style="font-family:'Cinzel','Exo 2',serif;font-size:15px;font-weight:900;color:#7ce8ff;letter-spacing:1px">SANTUÁRIO</div>
<div style="padding:4px 10px;border-radius:8px;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.45);color:#fde68a;font-size:11px;font-weight:900">💀 ${kills}/50 hoje</div>
</div>
<div style="display:flex;gap:8px;flex-wrap:wrap">
<button type="button" class="btn-primary" style="flex:1.4;padding:11px;font-size:13px" onclick="enterSanctuary()">⛩️ Entrar no Santuário</button>
<button type="button" class="btn-secondary" style="flex:1;padding:11px;font-size:12.5px;border-color:#fbbf24;color:#fde047" onclick="toggleSanctuaryRewards()">🎁 Recompensas</button>
</div>
<div id="sanctuaryRewardsPanel" style="display:${_sanctuaryRewardsOpen?'flex':'none'};flex-direction:column;gap:6px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.1)">
<div style="font-size:11px;font-weight:800;color:#cbd5e1">Drop por abate em cada área (máx. 50 abates/dia):</div>
<div style="padding:6px 8px;border-radius:8px;background:rgba(34,197,94,0.16);border:1px solid #22c55e;color:#86efac;font-size:11px">🟢 <b>Mob Verde (20k+):</b> +1 💎 + 1 de cada pedra</div>
<div style="padding:6px 8px;border-radius:8px;background:rgba(56,189,248,0.16);border:1px solid #38bdf8;color:#7ce8ff;font-size:11px">🔵 <b>Mob Azul (20k+):</b> +1 💎 + 1 de cada pedra</div>
<div style="padding:6px 8px;border-radius:8px;background:rgba(249,115,22,0.16);border:1px solid #f97316;color:#fdba74;font-size:11px">🟠 <b>Mob Laranja (100k+):</b> +3 💎 + 3 de cada pedra</div>
<div style="padding:6px 8px;border-radius:8px;background:rgba(168,85,247,0.16);border:1px solid #a855f7;color:#d8b4fe;font-size:11px">🟣 <b>Mob Roxo (400k+):</b> +5 💎 + 5 de cada pedra</div>
<div style="padding:6px 8px;border-radius:8px;background:rgba(239,68,68,0.18);border:1px solid #ef4444;color:#fca5a5;font-size:11px">🔴 <b>Mob Vermelho (1M+):</b> +10 💎 + 10 de cada pedra</div>
</div>
</div>`;
}

function spawnSingleSanctuaryMob(zone){
const ang = Math.random() * Math.PI * 2;
const rad = 40 + Math.random() * (zone.r - 75);
const mx = zone.x + Math.cos(ang) * rad;
const my = zone.y + Math.sin(ang) * rad;
const type = zone.id === 'red' ? 'boss' : (zone.id === 'purple' ? 'orc' : 'skeleton');
const m = createEnemy(type, mx, my, 10);
m.isSanctuaryMob = true;
m.sancZone = zone;
m.sancTier = zone.id;
m.sancDrop = zone.drop;
m.sancGem = zone.gem;
m.homeX = mx;
m.homeY = my;
m.hp = zone.hp;
m.maxHp = zone.hp;
m.dmg = zone.dmg;
m.speed = zone.speed;
m.r = zone.mobR;
m.color = zone.color;
m.body = zone.color;
m.xp = 0;
m.ranged = false;
m.summonCd = 9999;
state.enemies.push(m);
}

function handleSanctuaryMobKill(e){
const kills = getSanctuaryKillsToday();
if(kills < 50){
save.sanctuaryDailyDate = getTodayStr();
save.sanctuaryDailyKills = kills + 1;
const qty = e.sancDrop || 1;
save.diamonds = (save.diamonds || 0) + qty;
const gObj = { white:qty, green:qty, yellow:qty, red:qty };
addGems(gObj);
persist();
updateHUD();
floatText(e.x, e.y - 44, `+${qty}💎 +${qty} de cada pedra`, '#fbbf24');
toast(`⛩️ Abate ${save.sanctuaryDailyKills}/50 hoje • +${qty}💎 e +${qty} de cada pedra!`, '#86efac');
} else {
toast('⚠️ Limite de 50 monstros/dia no Santuário atingido!', '#fbbf24');
}
const z = e.sancZone;
if(z){
setTimeout(() => {
if(state.mode === 'sanctuary' && state.gameStarted) spawnSingleSanctuaryMob(z);
}, 8000);
}
}

function enterSanctuary(){
clearBattle3DScene();
closeModal('onlineModal');
closeModal('modePicker');
Audio.stopMusic();
runLoadingScreen('ENTRANDO NO SANTUÁRIO...', 1000, () => {
document.getElementById('game').classList.add('in-battle');
document.getElementById('dailyBossHud').style.display = 'none';
const chatHud = document.getElementById('sanctuaryChatHud');
if(chatHud) chatHud.style.display = 'flex';
state.mode = 'sanctuary';
state.phase = 1;
state.sanctuaryOthers = [];
state.gameOver = false;
state.gameStarted = true;
state.transitioning = false;
state.phaseInProgress = true;
state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
state.player = createPlayer(save.cls);
state.player.x = 0; state.player.y = 0;
state.camera.x = 0; state.camera.y = 0;
for(const z of SANCTUARY_ZONES){
for(let i = 0; i < z.count; i++) spawnSingleSanctuaryMob(z);
}
buildAbilities(); updateHUD(); Audio.startMusic();
showWave('⛩️ SANTUÁRIO ONLINE');
startSanctuarySync();
});
}

function leaveSanctuary(){
if(sanctuarySyncTimer){ clearTimeout(sanctuarySyncTimer); sanctuarySyncTimer = null; }
const chatHud = document.getElementById('sanctuaryChatHud');
if(chatHud) chatHud.style.display = 'none';
if(state.mode === 'sanctuary'){
state.sanctuaryOthers = [];
fetch(PAYMENT_API_URL + '/online/sanctuary/leave', {
method:'POST', headers:{'Content-Type':'application/json'},
keepalive: true,
body: JSON.stringify({ id: getPlayerUniqueId() })
}).catch(()=>{});
}
}

let _sanctuaryChatTs = 0;

function startSanctuarySync(){
if(sanctuarySyncTimer){ clearTimeout(sanctuarySyncTimer); sanctuarySyncTimer = null; }
_sanctuaryChatTs = 0;
const doSync = () => {
if(state.mode !== 'sanctuary' || !state.gameStarted) return;
const tStart = Date.now();
const p = state.player;
fetchJsonTimeout(PAYMENT_API_URL + '/online/sanctuary/sync', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({
id: getPlayerUniqueId(),
name: save.charName || save.playerName || 'Herói',
cls: save.cls || 'tank',
level: save.level || 1,
power: calcPlayerPower(),
equippedSkin: save.equippedSkin || 'default',
equippedMount: save.equippedMount || null,
equippedWing: save.equippedWing || null,
gender: save.gender || 'male',
x: p ? Math.round(p.x) : 0, y: p ? Math.round(p.y) : 0,
vx: p ? Math.round(p.vx || 0) : 0, vy: p ? Math.round(p.vy || 0) : 0,
facing: p ? Number((p.facing || 0).toFixed(2)) : 0,
walkAnim: p ? Number((p.walkAnim || 0).toFixed(2)) : 0,
atkAnim: p ? Number((p.atkAnim || 0).toFixed(2)) : 0,
chatTs: _sanctuaryChatTs
})
}, 2500).then(res => {
if(state.mode !== 'sanctuary' || !state.gameStarted) return;
if(res && res.ok){
const prevMap = new Map((state.sanctuaryOthers || []).map(o => [o.id, o]));
const nowMs = Date.now();
state.sanctuaryOthers = (res.others || []).map(op => {
const old = prevMap.get(op.id);
if(old){ op._sx = old._sx; op._sy = old._sy; }
op._recvAt = nowMs;
return op;
});
if(res.chatTs) _sanctuaryChatTs = res.chatTs;
if(Array.isArray(res.chat)){
const msgBox = document.getElementById('sanctuaryChatMsgs');
if(msgBox){
msgBox.innerHTML = res.chat.slice(-10).map(m => `<div><b style="color:#7ce8ff">${String(m.name||'').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('');
msgBox.scrollTop = msgBox.scrollHeight;
}
}
}
const wait = Math.max(25, 65 - (Date.now() - tStart));
sanctuarySyncTimer = setTimeout(doSync, wait);
}).catch(() => {
if(state.mode === 'sanctuary' && state.gameStarted){
sanctuarySyncTimer = setTimeout(doSync, 150);
}
});
};
doSync();
}

let _sanctuaryChatHidden = false;

function toggleSanctuaryChat(){
_sanctuaryChatHidden = !_sanctuaryChatHidden;
const hud = document.getElementById('sanctuaryChatHud');
const body = document.getElementById('sanctuaryChatBody');
const btn = document.getElementById('sanctuaryChatToggleBtn');
if(body) body.style.display = _sanctuaryChatHidden ? 'none' : 'flex';
if(btn) btn.textContent = _sanctuaryChatHidden ? '💬 Mostrar Chat' : '🔽 Ocultar';
if(hud) hud.style.width = _sanctuaryChatHidden ? 'auto' : 'min(92vw,370px)';
}

async function sendSanctuaryChat(){
const inp = document.getElementById('sanctuaryChatInput');
if(!inp) return;
const txt = inp.value.trim();
if(!txt) return;
inp.value = '';
try {
await fetchJsonTimeout(PAYMENT_API_URL + '/online/chat', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ id: getPlayerUniqueId(), name: save.charName || save.playerName || 'Herói', text: txt })
}, 3000);
} catch(e){}
}

function drawSanctuaryZones(){
const cs = w2s(0, 0);
ctx2d.save();
ctx2d.beginPath(); ctx2d.arc(cs.x, cs.y, 240, 0, Math.PI * 2);
ctx2d.fillStyle = 'rgba(56,189,248,0.08)'; ctx2d.fill();
ctx2d.strokeStyle = 'rgba(56,189,248,0.45)'; ctx2d.lineWidth = 2.5; ctx2d.setLineDash([8,6]); ctx2d.stroke();
ctx2d.setLineDash([]);
ctx2d.font = 'bold 13px system-ui'; ctx2d.textAlign = 'center'; ctx2d.fillStyle = '#7ce8ff';
ctx2d.fillText('⛩️ PRAÇA SEGURA (ENCONTRO)', cs.x, cs.y - 248);
for(const z of SANCTUARY_ZONES){
const s = w2s(z.x, z.y);
if(s.x < -z.r - 100 || s.x > W + z.r + 100 || s.y < -z.r - 100 || s.y > H + z.r + 100) continue;
ctx2d.beginPath(); ctx2d.arc(s.x, s.y, z.r, 0, Math.PI * 2);
ctx2d.fillStyle = z.color + '18'; ctx2d.fill();
ctx2d.strokeStyle = z.color + 'aa'; ctx2d.lineWidth = 3; ctx2d.setLineDash([12,8]); ctx2d.stroke();
ctx2d.setLineDash([]);
ctx2d.font = 'bold 14px system-ui'; ctx2d.fillStyle = z.color;
ctx2d.fillText('⚠️ ' + z.name.toUpperCase() + ` (x${z.drop} 💎)`, s.x, s.y - z.r - 10);
}
ctx2d.restore();
}

function drawSingleSanctuaryOther(op){
const s = w2s(typeof op._sx === 'number' ? op._sx : (op.x || 0), typeof op._sy === 'number' ? op._sy : (op.y || 0));
if(s.x < -120 || s.x > W + 120 || s.y < -120 || s.y > H + 120) return;
drawHeroModel(ctx2d, s.x, s.y, 22, op.cls || 'tank', op.equippedSkin || 'default', op.walkAnim || 0, op.facing || 0, state.time || 0, null, op.atkAnim || 0, op.gender || 'male', {
mountKey: op.equippedMount || null,
wingKey: op.equippedWing || null
});
ctx2d.save();
ctx2d.font = 'bold 11px system-ui'; ctx2d.textAlign = 'center'; ctx2d.fillStyle = '#7ce8ff';
ctx2d.fillText(op.name || 'Herói', s.x, s.y - 36);
ctx2d.restore();
}

function drawSanctuaryMinimap(){
const size = Math.min(90, Math.max(72, Math.round(H * 0.21)));
const mx = W - size - 10;
const my = 44;
ctx2d.save();
ctx2d.fillStyle = 'rgba(2,6,23,0.78)';
ctx2d.strokeStyle = 'rgba(56,189,248,0.65)';
ctx2d.lineWidth = 1.5;
ctx2d.fillRect(mx, my, size, size);
ctx2d.strokeRect(mx, my, size, size);
const toMini = (wx, wy) => ({
x: mx + ((wx - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * size,
y: my + ((wy - MAP_BOUNDS.minY) / (MAP_BOUNDS.maxY - MAP_BOUNDS.minY)) * size
});
for(const z of SANCTUARY_ZONES){
const mp = toMini(z.x, z.y);
const mr = (z.r / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX)) * size;
ctx2d.beginPath(); ctx2d.arc(mp.x, mp.y, mr, 0, Math.PI * 2);
ctx2d.fillStyle = z.color + '44'; ctx2d.fill();
ctx2d.strokeStyle = z.color; ctx2d.lineWidth = 1; ctx2d.stroke();
}
for(const op of (state.sanctuaryOthers || [])){
const mp = toMini(op.x || 0, op.y || 0);
ctx2d.fillStyle = '#000000';
ctx2d.strokeStyle = '#ffffff';
ctx2d.lineWidth = 1;
ctx2d.beginPath(); ctx2d.arc(mp.x, mp.y, 3.2, 0, Math.PI * 2); ctx2d.fill(); ctx2d.stroke();
}
if(state.player){
const mp = toMini(state.player.x, state.player.y);
ctx2d.fillStyle = '#fbbf24';
ctx2d.beginPath(); ctx2d.arc(mp.x, mp.y, 3.6, 0, Math.PI * 2); ctx2d.fill();
}
ctx2d.font = 'bold 9px system-ui'; ctx2d.fillStyle = '#cbd5e1'; ctx2d.textAlign = 'center';
ctx2d.fillText('MAPA DO SANTUÁRIO', mx + size / 2, my + size + 11);
ctx2d.restore();
}

/* ============================================================
   SISTEMA DE AMIGOS
   ============================================================ */
let myFriendsCache = [];
let myFriendRequestsCache = [];
let pendingRoomInviteType = null;

async function fetchAndRenderFriends(){
const listEl = document.getElementById('onlineFriendsList');
if(listEl) listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:16px">Carregando amigos...</div>';
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/friends?playerId=' + encodeURIComponent(getPlayerUniqueId()), {}, 3500);
if(res && res.ok){
myFriendsCache = res.friends || [];
myFriendRequestsCache = res.friendRequests || [];
}
} catch(e){}
renderOnlineFriends();
}

let _unreadFriendIds = [];
let _lastUnreadFriendMsgTotal = 0;
let _lastFriendReqCount = 0;
let _activeDmFriendId = null;

function renderFriendRequests(){
const box = document.getElementById('friendRequestsBox');
if(!box) return;
if(!myFriendRequestsCache || myFriendRequestsCache.length === 0){
box.style.display = 'none';
box.innerHTML = '';
return;
}
box.style.display = 'block';
box.innerHTML = `
<div style="background:rgba(30,58,138,0.35);border:1.5px solid rgba(251,191,36,0.55);border-radius:11px;padding:8px 10px">
<div style="font-size:11.5px;font-weight:900;color:#fde68a;margin-bottom:6px">📩 Solicitações de Amizade (${myFriendRequestsCache.length})</div>
<div style="display:flex;flex-direction:column;gap:6px">
${myFriendRequestsCache.map(r => {
const safeName = String(r.name || 'Herói').replace(/</g,'&lt;');
const safeId = String(r.id || '').replace(/'/g, '');
return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:8px;background:rgba(15,23,42,0.86);border:1px solid rgba(148,163,184,0.28)">
<div style="flex:1;min-width:120px">
<div style="font-size:12px;font-weight:900;color:#fff">${safeName}</div>
<div style="font-size:10px;color:#cbd5e1">${CLASSES[r.cls]?.name||'Herói'} Lv ${r.level||1} • ⚡ ${Number(r.power||0).toLocaleString('pt-BR')}</div>
</div>
<div style="display:flex;gap:5px">
<button type="button" class="btn-primary" style="padding:5px 10px;font-size:10.5px" onclick="respondFriendRequest('${safeId}',true)">Aceitar</button>
<button type="button" class="btn-secondary" style="padding:5px 9px;font-size:10.5px;border-color:#ef4444;color:#fca5a5" onclick="respondFriendRequest('${safeId}',false)">Recusar</button>
</div>
</div>`;
}).join('')}
</div>
</div>`;
}

async function respondFriendRequest(requesterId, accept){
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/friends/respond', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: getPlayerUniqueId(), requesterId, accept: !!accept })
}, 3500);
if(res && res.ok){
myFriendsCache = res.friends || [];
myFriendRequestsCache = res.friendRequests || [];
save.friends = myFriendsCache.map(f => f.id);
persist();
renderOnlineFriends();
const dot = document.getElementById('lobbyFriendsDot');
if(dot) dot.style.display = (_unreadFriendIds.length > 0 || myFriendRequestsCache.length > 0) ? 'block' : 'none';
toast(accept ? '✅ Amizade aceita!' : 'Solicitação recusada.', accept ? '#8bd48b' : '#cbd5e1');
}
} catch(e){ toast('Erro ao responder solicitação.', '#ff6b6b'); }
}

function renderOnlineFriends(){
renderFriendRequests();
const listEl = document.getElementById('onlineFriendsList');
if(!listEl) return;
if(!myFriendsCache || myFriendsCache.length === 0){
listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:20px;font-size:12px">Você ainda não adicionou amigos.<br>Cole o ID acima ou clique no perfil de qualquer jogador no Ranking/Perfis!</div>';
return;
}
listEl.innerHTML = myFriendsCache.map(f => {
const safeName = String(f.name || 'Herói').replace(/</g,'&lt;');
const safeNameJs = String(f.name || 'Herói').replace(/'/g, '');
const safeId = String(f.id || '').replace(/'/g, '');
const hasUnread = _unreadFriendIds.includes(safeId);
const statusDot = f.online ? '<span style="color:#4ade80">🟢 Online</span>' : '<span style="color:#94a3b8">⚫ Offline</span>';
return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.86);border:1px solid ${hasUnread?'rgba(239,68,68,0.65)':'rgba(56,189,248,0.28)'};flex-wrap:wrap">
<div style="min-width:130px;flex:1">
<div style="font-size:12.5px;font-weight:900;color:#fff">${safeName}${hasUnread?' <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#ef4444;margin-left:4px;vertical-align:middle"></span>':''}</div>
<div style="font-size:10px;color:#cbd5e1">${statusDot} • ${CLASSES[f.cls]?.name||'Herói'} Lv ${f.level||1} • ⚡ ${Number(f.power||0).toLocaleString('pt-BR')}</div>
</div>
<div style="display:flex;gap:5px;flex-wrap:wrap">
<button type="button" class="btn-secondary" style="padding:6px 9px;font-size:10.5px;position:relative;border-color:${hasUnread?'#ef4444':'#38bdf8'};color:#7ce8ff" onclick="openFriendDm('${safeId}','${safeNameJs}')">💬 Mensagem${hasUnread?' •':''}</button>
<button type="button" class="btn-primary" style="padding:6px 9px;font-size:10.5px" onclick="inviteFriendToMode('${safeId}','dungeon')">🏰 Masmorra</button>
<button type="button" class="btn-secondary" style="padding:6px 9px;font-size:10.5px;border-color:#fbbf24;color:#fde68a" onclick="inviteFriendToMode('${safeId}','arena3v3')">⚔️ 3v3</button>
<button type="button" class="btn-secondary" style="padding:6px 8px;font-size:10.5px" onclick="openPlayerProfile('${safeId}')">👤</button>
<button type="button" class="btn-secondary" style="padding:6px 8px;font-size:10.5px;border-color:#ef4444;color:#fca5a5" onclick="removeFriendById('${safeId}')">🗑️</button>
</div>
</div>`;
}).join('');
}

async function openFriendDm(friendId, friendName){
_activeDmFriendId = friendId;
_unreadFriendIds = _unreadFriendIds.filter(id => id !== friendId);
const dot = document.getElementById('lobbyFriendsDot');
if(dot && _unreadFriendIds.length === 0) dot.style.display = 'none';
const lv = document.getElementById('friendsListView');
const dm = document.getElementById('friendDmPanel');
const tt = document.getElementById('friendDmTitle');
if(lv) lv.style.display = 'none';
if(dm) dm.style.display = 'flex';
const fObj = (myFriendsCache || []).find(x => x.id === friendId);
const statusTxt = (fObj && fObj.online) ? '🟢 Online' : '⚫ Offline';
if(tt) tt.innerHTML = `💬 ${String(friendName || 'Amigo').replace(/</g,'&lt;')} <span style="font-size:10.5px;font-weight:800;margin-left:6px;color:${(fObj && fObj.online)?'#4ade80':'#94a3b8'}">${statusTxt}</span>`;
await loadFriendDm(friendId);
}

function closeFriendDm(){
_activeDmFriendId = null;
const lv = document.getElementById('friendsListView');
const dm = document.getElementById('friendDmPanel');
if(dm) dm.style.display = 'none';
if(lv) lv.style.display = 'block';
renderOnlineFriends();
}

async function loadFriendDm(friendId){
if(!friendId) return;
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/friends/messages?playerId=' + encodeURIComponent(getPlayerUniqueId()) + '&friendId=' + encodeURIComponent(friendId), {}, 3000);
if(res && res.ok){
const box = document.getElementById('friendDmMsgs');
if(!box) return;
const myId = getPlayerUniqueId();
const msgs = res.messages || [];
if(msgs.length === 0){
box.innerHTML = '<div style="color:#64748b;text-align:center;margin-top:40px">Nenhuma mensagem ainda. Diga oi!</div>';
} else {
box.innerHTML = msgs.map(m => {
const mine = m.fromId === myId;
return `<div style="align-self:${mine?'flex-end':'flex-start'};max-width:82%;padding:5px 9px;border-radius:9px;background:${mine?'rgba(37,99,235,0.45)':'rgba(30,41,59,0.9)'};border:1px solid ${mine?'rgba(96,165,250,0.45)':'rgba(148,163,184,0.25)'}">
<div style="font-size:10px;font-weight:800;color:${mine?'#93c5fd':'#fbbf24'}">${String(m.fromName||'').replace(/</g,'&lt;')}</div>
<div style="color:#f8fafc;word-break:break-word">${String(m.text||'').replace(/</g,'&lt;')}</div>
</div>`;
}).join('');
box.scrollTop = box.scrollHeight;
}
}
} catch(e){}
}

async function sendFriendDm(){
if(!_activeDmFriendId) return;
const fObj = (myFriendsCache || []).find(x => x.id === _activeDmFriendId);
if(fObj && !fObj.online){
toast('Usuário offline — mensagem não enviada.', '#94a3b8');
return;
}
const inp = document.getElementById('friendDmInput');
if(!inp) return;
const text = inp.value.trim();
if(!text) return;
inp.value = '';
const me = getMyOnlineProfile();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/friends/send', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ fromId: me.id, fromName: me.name, toId: _activeDmFriendId, text })
}, 3000);
if(res && res.ok){
await loadFriendDm(_activeDmFriendId);
} else {
inp.value = text;
toast((res && res.error) || 'Usuário offline — mensagem não enviada.', '#94a3b8');
}
} catch(e){
inp.value = text;
toast('Usuário offline — mensagem não enviada.', '#94a3b8');
}
}

async function addFriendById(targetId){
const tid = String(targetId || '').trim();
if(!tid){ toast('Digite o ID do jogador!', '#ff6b6b'); return; }
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/friends/add', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: getPlayerUniqueId(), targetId: tid })
}, 4000);
if(res && res.ok){
myFriendsCache = res.friends || [];
myFriendRequestsCache = res.friendRequests || [];
save.friends = myFriendsCache.map(f => f.id);
persist();
renderOnlineFriends();
const btn = document.getElementById('ppAddFriendBtn');
if(res.status === 'requested'){
if(btn) btn.textContent = '📩 Solicitação enviada';
toast('📩 Solicitação de amizade enviada!', '#7ce8ff');
} else if(res.status === 'already_friends'){
if(btn) btn.textContent = '✅ Já é Amigo';
toast('✅ Vocês já são amigos!', '#8bd48b');
} else {
if(btn) btn.textContent = '✅ Já é Amigo';
toast('✅ Amizade aceita! Agora vocês são amigos.', '#8bd48b');
}
} else {
toast((res && res.error) || 'Não foi possível enviar solicitação.', '#ff6b6b');
}
} catch(e){ toast('Jogador não encontrado ou erro de conexão.', '#ff6b6b'); }
}

function addFriendByInput(){
const inp = document.getElementById('friendAddIdInput');
if(!inp) return;
addFriendById(inp.value);
inp.value = '';
}

async function removeFriendById(targetId){
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/friends/remove', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: getPlayerUniqueId(), targetId })
}, 3500);
if(res && res.ok){
myFriendsCache = res.friends || [];
save.friends = myFriendsCache.map(f => f.id);
persist();
renderOnlineFriends();
toast('Amigo removido.', '#cbd5e1');
}
} catch(e){}
}

function openFriendsToInvite(mode){
pendingRoomInviteType = mode;
if(mode !== 'dungeon') closeModal('arenaRoomModal');
openFriendsModal();
}

async function inviteFriendToMode(friendId, mode){
let roomId = null;
let difficulty = 'normal';
if(mode === 'dungeon'){
if(!myDungeonRoom) await createDungeonRoom();
if(!myDungeonRoom){ toast('Erro ao criar sala da Masmorra.', '#ff6b6b'); return; }
roomId = myDungeonRoom.id;
difficulty = myDungeonRoom.difficulty || 'normal';
} else {
if(!currentArenaRoom && typeof createArenaRoomOnServer === 'function'){
await createArenaRoomOnServer();
} else if(!currentArenaRoom && typeof openArenaRoom === 'function'){
await openArenaRoom();
closeModal('arenaRoomModal');
}
if(!currentArenaRoom){ toast('Entre ou crie uma Sala Arena 3v3 primeiro!', '#fbbf24'); return; }
roomId = currentArenaRoom.id;
}
try {
const me = getMyOnlineProfile();
await fetchJsonTimeout(PAYMENT_API_URL + '/online/invite/send', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({
fromId: me.id,
fromName: me.name,
fromPower: me.power,
targetId: friendId,
type: mode,
roomId,
difficulty
})
}, 3500);
toast(`📨 Convite de ${mode === 'dungeon' ? 'Masmorra' : 'Arena 3v3'} enviado!`, '#8bd48b');
if(mode === 'dungeon'){
closeModal('friendsModal');
openModal('onlineModal');
openOnlineSubView('dungeon');
} else if(mode === 'arena3v3'){
closeModal('friendsModal');
closeModal('onlineModal');
openModal('arenaRoomModal');
if(typeof renderArenaRoomUI === 'function') renderArenaRoomUI();
if(!arenaRoomPollTimer && typeof pollArenaRoomState === 'function'){
arenaRoomPollTimer = setInterval(pollArenaRoomState, 2000);
}
}
} catch(e){ toast('Erro ao enviar convite.', '#ff6b6b'); }
}

let _globalInviteTimer = null;
let _dismissedInviteIds = new Set();

async function pollGlobalInvites(){
if(!save || !save.cls || state.gameStarted) return;
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/invites?playerId=' + encodeURIComponent(getPlayerUniqueId()), {}, 2800);
if(!res || !res.ok) return;
_unreadFriendIds = Array.isArray(res.unreadFriendIds) ? res.unreadFriendIds : [];
const totalUnread = Number(res.unreadMessageTotal || 0);
const reqCount = Number(res.friendRequestCount || 0);
const fDot = document.getElementById('lobbyFriendsDot');
if(fDot) fDot.style.display = (totalUnread > 0 || reqCount > 0) ? 'block' : 'none';
if(totalUnread > _lastUnreadFriendMsgTotal || reqCount > _lastFriendReqCount){
try { if(Audio && Audio.sfx && Audio.sfx.message) Audio.sfx.message(); } catch(e){}
if(document.getElementById('friendsModal')?.classList.contains('show')){
if(_activeDmFriendId) loadFriendDm(_activeDmFriendId);
else fetchAndRenderFriends();
}
}
_lastUnreadFriendMsgTotal = totalUnread;
_lastFriendReqCount = reqCount;
const list = (res.roomInvites || []).filter(i => !_dismissedInviteIds.has(i.id));
const banner = document.getElementById('globalRoomInviteBanner');
if(!banner) return;
if(list.length === 0){
banner.classList.remove('show');
return;
}
const inv = list[list.length - 1];
const modeTxt = inv.type === 'arena3v3'
? '⚔️ Arena 3v3'
: `🏰 Masmorra (${inv.difficulty === 'epic' ? 'Épica 🔥' : 'Normal 🛡️'})`;
banner.innerHTML = `
<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
<div style="font-size:12px;line-height:1.35;color:#fff">
<b style="color:#fbbf24">${String(inv.fromName||'Amigo').replace(/</g,'&lt;')}</b> convidou você para <b>${modeTxt}</b>!<br>
<span style="font-size:10.5px;color:#cbd5e1">⚡ Poder: ${Number(inv.fromPower||0).toLocaleString('pt-BR')} • Sala ${inv.roomId}</span>
</div>
<div style="display:flex;gap:6px;flex-shrink:0">
<button type="button" class="btn-primary" style="padding:7px 11px;font-size:11.5px" onclick="acceptGlobalRoomInvite('${inv.id}','${inv.type}','${inv.roomId}')">✅ Aceitar</button>
<button type="button" class="btn-secondary" style="padding:7px 10px;font-size:11px;border-color:#ef4444;color:#fca5a5" onclick="dismissGlobalRoomInvite('${inv.id}')">✖</button>
</div>
</div>`;
banner.classList.add('show');
} catch(e){}
}

async function dismissGlobalRoomInvite(inviteId){
_dismissedInviteIds.add(inviteId);
const banner = document.getElementById('globalRoomInviteBanner');
if(banner) banner.classList.remove('show');
fetch(PAYMENT_API_URL + '/online/invite/dismiss', {
method:'POST', headers:{'Content-Type':'application/json'},
body: JSON.stringify({ playerId: getPlayerUniqueId(), inviteId })
}).catch(()=>{});
}

async function acceptGlobalRoomInvite(inviteId, type, roomId){
await dismissGlobalRoomInvite(inviteId);
if(type === 'dungeon'){
openModal('onlineModal');
switchOnlineTab('dungeon');
await joinDungeonRoom(roomId);
} else {
closeModal('onlineModal');
if(typeof joinArenaRoom === 'function') await joinArenaRoom(roomId);
else if(typeof joinArenaRoomFromChat === 'function') await joinArenaRoomFromChat(roomId);
}
}

if(!_globalInviteTimer){
_globalInviteTimer = setInterval(pollGlobalInvites, 3500);
setTimeout(pollGlobalInvites, 1200);
}

/* ============================================================
   MEDIDOR DE PING
   ============================================================ */
function updatePingBadge(ms){
const el = document.getElementById('pingHudBadge');
if(!el) return;
if(ms === null || !Number.isFinite(ms)){
el.textContent = '📶 Offline';
el.style.color = '#f87171';
el.style.borderColor = 'rgba(248,113,113,0.55)';
return;
}
const v = Math.max(1, Math.round(ms));
el.textContent = '📶 ' + v + ' ms';
if(v <= 90){
el.style.color = '#4ade80';
el.style.borderColor = 'rgba(74,222,128,0.55)';
} else if(v <= 190){
el.style.color = '#fbbf24';
el.style.borderColor = 'rgba(251,191,36,0.55)';
} else {
el.style.color = '#f87171';
el.style.borderColor = 'rgba(248,113,113,0.55)';
}
}

async function measureServerPing(){
const t0 = performance.now();
try {
const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/ping', {}, 3500);
if(res && res.ok){
updatePingBadge(performance.now() - t0);
} else {
updatePingBadge(null);
}
} catch(e){
updatePingBadge(null);
}
}

setInterval(measureServerPing, 3000);
setTimeout(measureServerPing, 800);

/* ============================================================
   BOTÃO VOLTAR EM MODAIS
   ============================================================ */
function initModalBackButtons(){
document.querySelectorAll('.modal').forEach(modal => {
if(modal.querySelector('.modal-back-fixed')) return;
const btns = Array.from(modal.querySelectorAll('button'));
const closeBtn = btns.find(b => {
const txt = (b.textContent || '').trim().toLowerCase();
return (txt === 'fechar' || txt === 'fechar / voltar') && b.id !== 'onlineChatCloseBtn';
});
if(!closeBtn) return;
const backBtn = document.createElement('button');
backBtn.type = 'button';
backBtn.className = 'modal-back-fixed';
backBtn.textContent = '⬅️ Voltar';
const onClk = closeBtn.getAttribute('onclick');
if(onClk) backBtn.setAttribute('onclick', onClk);
else backBtn.onclick = () => closeModal(modal.id);
modal.insertBefore(backBtn, modal.firstChild);
const parentRow = closeBtn.parentElement;
closeBtn.remove();
if(parentRow && parentRow.classList.contains('action-row') && parentRow.children.length === 0){
parentRow.remove();
}
});
}

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initModalBackButtons);
else setTimeout(initModalBackButtons, 0);

/* ============================================================
   INICIALIZAÇÃO FINAL
   ============================================================ */
runLoadingScreen('APRESENTA', CONFIG.splashDuration, () => { try { Audio.sfx.splash(); } catch(e){} splashDone(); }, { cls: 'all', includeSkillsAndMobs: true });

console.log('Épicos RPG v20 — carregado');

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
navigator.serviceWorker.register('./sw.js?v=94', { updateViaCache: 'none' })
.then((reg) => { try { reg.update(); } catch (e) {} })
.catch(() => {});
}

if (window.caches && typeof caches.keys === 'function') {
caches.keys().then((keys) => keys.forEach((k) => {
if (k !== 'epicos-3d-models-v1' && k !== 'epicos-shell-v94') caches.delete(k).catch(() => {});
})).catch(() => {});
}

/* ============================================================
   EXPOSIÇÃO GLOBAL DE FUNÇÕES
   ============================================================ */
Object.assign(window, {
_parseRGB,
abilityIconSVG,
acceptArenaRematch,
acceptGlobalRoomInvite,
addAttrGem,
addFriendById,
addFriendByInput,
addGems,
addMemberToClan,
applyDefense,
applyRemoteDuelAction,
attrGemSVG,
bindArenaVKBInput,
bindClanVKBInputs,
bindProfileSearchVKB,
bossCoinSVG,
buildAbilities,
buildShopCatalog,
buyAttrGemWithDia,
buyClanMount,
buyDiamondPack,
buyDiamondSkin,
buyDungeonXpBoost,
buyFirstRecharge,
buyMount,
buyShopItem,
buySkin,
buyStoneWithDia,
buyTowerMount,
buyWing,
calcItemPower,
calcMountPower,
calcPlayerPower,
calcPlayerStats,
calcSkinPower,
calcTowerBossHitDmg,
calcWingPower,
canAffordGems,
canClaimCheckinToday,
canPlayDailyBossToday,
cancelArena3v3Search,
castAbility,
challengeOnlinePlayer,
checkOAuthReturn,
checkPixNow,
checkTodayOneMillionDiamondPromo,
claimCheckin,
claimConsumeEvent,
claimKillEvent,
claimLevelEvent,
claimOneMillionDiamondEvent,
claimPowerEvent,
claimPurpleWingEvent,
claimRechargeEvent,
clampToMap,
clearProfileSearch,
closeClanModal,
closeModal,
closeModePicker,
closeOnlineModal,
closePixModal,
closeQuickSkinWingModal,
closeVKB,
clsLabelShort,
coinIconSVG,
completeFacebookSession,
completeSocialSession,
confirmExitBattle,
confirmLogout,
copyPixCode,
copyPlayerId,
createClan,
createDungeonRoom,
createEnemy,
createPlayer,
damageNum,
darkenColor,
dealDamage,
diaIconSVG,
dismissGlobalRoomInvite,
drawAmbient,
drawArenaCountdownOverlay,
drawDamageNums,
drawEdgeMountains,
drawEnemy,
drawFX,
drawFloatingTexts,
drawHeroGhosts,
drawHeroModel,
drawLobbyBg,
drawMountain,
drawPalmTree,
drawParticles,
drawPlayerEntity,
drawProjectile,
drawSanctuaryMinimap,
drawSanctuaryZones,
drawSingleSanctuaryOther,
drawSkillAimIndicator,
drawTrap,
drawWorld,
ensureWeeklyEvent,
enterBattleArena,
openMyProfileModal,
selectProfileIcon,
enterDungeonBattle,
enterSanctuary,
equipItem,
equipMount,
equipSkin,
equipSprite,
equipWing,
escapeHtml,
exitBattleToLobby,
fallbackCopyText,
fetchAndRenderFriends,
fetchJsonTimeout,
findAccountKey,
finishArena3v3,
finishDailyBoss,
finishDungeonRun,
finishOnlineDuel,
finishTowerFloor,
flashScreen,
floatText,
flushDuelSync,
flushDungeonSync,
fuseAttrGem,
gameLoop,
gemSummary,
gemSummaryHtml,
getAbilityAimMeta,
getActiveMount,
getActiveWing,
getArena3v3AliveCounts,
getAttrGemBonus,
getBracketById,
getBracketForLevel,
getDungeonAliveCount,
getDungeonBossStats,
getEffectiveSkin,
getEquipBonus,
getGemFuseGoldCost,
getItemByRef,
getItemDisplayName,
getItemTotalStats,
getKnownOnlinePlayers,
getMyOnlineProfile,
getOwnedMountsBonus,
getOwnedSkinsBonus,
getOwnedWingsBonus,
getPhasePool,
getPlayerColor,
getPlayerUniqueId,
getSanctuaryKillsToday,
getSaveStorageKey,
getSavedClanSnapshot,
getTodayStr,
getTowerBossStats,
getWeaponDisplay,
getWeekKey,
grantPurchasedItem,
grantStarterKit6,
handleSanctuaryMobKill,
hasClaimableEvent,
hash2,
hashPassword,
initAudioOnce,
initModalBackButtons,
inviteArenaInGlobalChat,
inviteDungeonInChat,
inviteFriendToMode,
inviteToClan,
isBossPhase,
isCharNameTaken,
isDungeonDailyRewardAvailable,
isDungeonXpBoostActive,
isHostileToPlayer,
isOneMillionDiamondEventActive,
isPurpleWingEventActive,
itemSellGems,
joinArenaRoomByCode,
joinArenaRoomByInput,
joinArenaRoomFromChat,
joinClan,
joinDungeonFromChat,
joinDungeonRoom,
joinDungeonRoomByInput,
kickClanMember,
respondClanJoinRequest,
killEntity,
launchArena3v3Match,
layout,
leaveArenaFromResult,
leaveArenaRoom,
leaveClan,
leaveDungeonRoom,
leaveSanctuary,
lightenColor,
loadAccounts,
loadCloudSave,
loadLocalClans,
loadUserSave,
loginWithFacebook,
loginWithGoogle,
logout,
makeShopItem,
measureServerPing,
mountSprite,
nearestEnemy,
nextPhase,
nextSvgId,
nextTowerFloor,
normalizeItem,
normalizeSaveData,
onPhaseClear,
openArenaRoom,
openCfgModal,
openCheckinFromLobby,
openClanModal,
openDungeonChest,
openEquipFromLobby,
openEventsFromLobby,
openExitBattleModal,
openFirstRecharge,
openForgeFromLobby,
openFriendsToInvite,
openModal,
openMyMountsModal,
openOnlineModal,
openOnlineSubView,
backToOnlineGrid,
openRankingModal,
openFriendsModal,
openChatModal,
openPlayerProfile,
openQuickSkinWingModal,
pairDungeonGroup,
sendDungeonRoomChat,
sendArenaRoomChat,
openFriendDm,
closeFriendDm,
sendFriendDm,
respondFriendRequest,
toggleSanctuaryRewards,
openShopFromLobby,
openTowerModal,
openVKB,
particle,
payGems,
persist,
phaseDmgScale,
phaseEnemyCount,
phaseHpScale,
playerDeath,
playerScaleDamage,
playerScaleFactor,
pointToSegmentDist,
pollArenaRoomState,
pollGlobalInvites,
pollOnlineDuel,
processLevelUps,
recalcPlayerStats,
refreshAllBalances,
refreshClanData,
refreshOnlineData,
removeFriendById,
removeGemFromItem,
render,
renderArenaRoomUI,
renderBuyDiamonds,
renderCheckin,
renderClanUI,
renderClassCards,
renderDiamondSkins,
renderDuelInviteBanner,
renderDungeonLobby,
renderEquip,
renderEvents,
renderForge,
renderGemAttrPicker,
renderMounts,
renderMyMounts,
renderOnlineChat,
renderOnlineDuelLobby,
renderOnlineFriends,
renderOnlineProfiles,
renderOnlineRanking,
renderQuickSkinWing,
renderSanctuaryLobby,
renderShop,
renderSkins,
renderSlotCard,
renderStoneGemShop,
renderTowerModal,
renderTowerShop,
renderVKBRows,
renderWings,
request1v1DuelRematch,
requestArenaRematch,
requireInternetConnection,
respawnInPhase,
respondClanInvite,
respondDuelInvite,
returnToLobby,
returnToLobbyFromDailyBoss,
returnToLobbyFromDeath,
returnToTowerFromResult,
rollAttrGemDrop,
rollGemDrop,
rpgIcon,
runLoadingScreen,
saveAccounts,
saveLocalClans,
scheduleOnlineRankSync,
selectGemLevelToBuy,
sellItem,
sendOnlineChat,
sendSanctuaryChat,
setCfgAtkMode,
setCfgGender,
setClanMemberRole,
setDungeonDifficulty,
setOnlineChatKeyboardOpen,
setOnlineChatPortrait,
setPendingGender,
showClassPicker,
showModePicker,
showWave,
skinSprite,
socketGemOnItem,
socketSummary,
sortOnlineRankingCache,
spawnDungeonWaveBoss,
spawnSingleBrawlHero,
spawnSingleSanctuaryMob,
spawnTraps,
spendDiamonds,
splashDone,
startArena3v3Matchmaking,
startArenaReadySync,
startArenaResultPoll,
startAuthHeroesAnim,
startCampaign,
startDailyBoss,
startDuel1v1RematchPoll,
startDungeonGroup,
startDungeonHeroPreviews,
startDungeonReadyFlow,
startDungeonRoomPoll,
startDungeonSyncLoop,
startLobbyHeroAnim,
startOnlineDuel,
startPhase,
startPixCheckout,
startSanctuarySync,
startTowerFloor,
statsToStr,
stoneDiamond,
stopArenaReadySync,
stopArenaResultPoll,
stopAuthHeroesAnim,
stopDuel1v1RematchPoll,
stopDuelTimers,
stopDungeonTimers,
switchClanTab,
switchEventTab,
switchForgeTab,
switchOnlineTab,
switchQuickSkinWingTab,
switchRankingMode,
switchShopTab,
switchTowerTab,
syncCfgPills,
syncCloudSave,
syncOfflineBanner,
syncOnlineProfile,
toast,
toggleDuelLobby,
toggleSanctuaryChat,
triggerMLKillEffect,
tryBasicAttack,
tryDash,
tryFullscreen,
unequipMount,
unequipWing,
update,
updateAbilityButtons,
updateAttackButton,
updateCheckinDot,
updateConfirmBtn,
updateDailyBossHUD,
updateDashButton,
updateDuelLobbyUI,
updateEnemy,
updateEventsDot,
updateHUD,
updateLobbyUI,
updatePingBadge,
updateVKBPreview,
upsertLocalClan,
vkbType,
w2s,
wingSprite,
xpNeeded
});