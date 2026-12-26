import * as WFX from './guerreiraFx.js?v=1';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createArcher, createArrow3DModel, createGreatSword3DModel, createMountThumbnailDataURL, preloadArcherBase, preloadWarriorBase, preloadMageBase, preloadClassAssets, isClassAssetsReady, areCore3DModelsReady, get3DDownloadStats } from './archer.js?v=20261228';
import { createArcherMobileController } from './archerMobileController.js';

/* CONFIG */
/* © 2026 FOLY GAMES — TODOS OS DIREITOS RESERVADOS */
if (typeof location !== 'undefined' && location.protocol === 'http:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
  location.replace('https://' + location.host + location.pathname + location.search + location.hash);
}

const CONFIG = { companyName: '', copyright: '', splashDuration: 3000, maxPhases: 1000 };
const LAST_USER_KEY = 'epicos_last_user';
const MAP_BOUNDS = { minX: -4800, maxX: 4800, minY: -4800, maxY: 4800 };
const MAP_SIZE = 4000;
const DASH_CD = 20, DASH_DIST = 190, DASH_DUR = 0.22;
const MAX_GEM_LEVEL = 10;
const MAX_PLAYER_LEVEL = 80;
const SAVE_VERSION = 'epicos_save_s1_';
function limparCacheImagens(){
  try { for(const k of Object.keys(localStorage)) if(String(localStorage.getItem(k)).startsWith('data:image')) localStorage.removeItem(k); } catch(e){}
}
limparCacheImagens();
const ACCOUNTS_KEY = 'epicos_accounts_v18';
(function wipeAllLocalAccountsOnce(){
  try {
    try{if(localStorage.getItem('epicos_reset_s2')!=='1'){for(const k of Object.keys(localStorage))if(k==='epicos_accounts_v18'||k==='epicos_session'||k==='epicos_last_user'||k.startsWith('epicos_save_s1_')||k.startsWith('mundo4_'))localStorage.removeItem(k);localStorage.setItem('epicos_reset_s2','1')}}catch(e){}
    if(localStorage.getItem('epicos_wipe_2026_12_18_v1') !== '1'){
      const toDel = [];
      for(let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i);
        if(k && (k.startsWith('epicos_') || k === LAST_USER_KEY)) toDel.push(k);
      }
      for(const k of toDel) localStorage.removeItem(k);
      localStorage.setItem('epicos_wipe_2026_12_18_v1', '1');
    }
  } catch(e){}
})();

/* ÁUDIO */
const Audio = (() => {
  let ctx = null, masterGain = null, musicGain = null, sfxGain = null;
  let muted = false, musicPlaying = false, musicTimer = null, musicStep = 0;
  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
      comp.connect(ctx.destination);
      masterGain = ctx.createGain(); masterGain.gain.value = 2.4; masterGain.connect(comp);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(masterGain);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 1.45; sfxGain.connect(masterGain);
    } catch(e) { console.warn('Audio não suportado', e); }
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume().catch(()=>{}); }
  function tone({freq=440, dur=0.15, type='sine', vol=0.3, slideTo=null, delay=0, dest=null}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo != null) osc.frequency.exponentialRampToValueAtTime(Math.max(1,slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(dest || sfxGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function noise({dur=0.12, vol=0.25, type='lowpass', freq=1200, delay=0}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i=0;i<bufferSize;i++) data[i] = Math.random()*2-1;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(sfxGain);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }
  const SFX = {
    splash() { tone({freq: 880, dur: 0.5, type:'sine', vol:0.52}); tone({freq: 1320, dur: 0.7, type:'sine', vol:0.4, delay:0.08}); noise({dur:0.6, vol:0.24, type:'highpass', freq:2000}); },
    shoot() { tone({freq: 680, dur: 0.08, type:'square', vol:0.24, slideTo: 220}); noise({dur:0.05, vol:0.14, type:'highpass', freq:3000}); },
    shootMagic() { tone({freq: 520, dur: 0.14, type:'triangle', vol:0.28, slideTo: 180}); tone({freq: 1040, dur: 0.1, type:'sine', vol:0.16}); },
    hit() { tone({freq: 180, dur: 0.06, type:'square', vol:0.24, slideTo: 90}); noise({dur:0.04, vol:0.18, type:'lowpass', freq:900}); },
    enemyDeath() { tone({freq: 300, dur: 0.18, type:'sawtooth', vol:0.26, slideTo: 60}); noise({dur:0.18, vol:0.2, type:'lowpass', freq:600}); },
    playerHurt() { tone({freq: 200, dur: 0.2, type:'sawtooth', vol:0.34, slideTo: 70}); noise({dur:0.15, vol:0.2, type:'lowpass', freq:500}); },
    levelUp() { [523, 659, 784, 1046].forEach((f,i)=> tone({freq:f, dur:0.25, type:'triangle', vol:0.38, delay:i*0.08})); },
    purchase() { tone({freq: 880, dur: 0.08, type:'square', vol:0.28}); tone({freq: 1320, dur: 0.12, type:'square', vol:0.26, delay:0.06}); },
    equip() { tone({freq: 440, dur: 0.1, type:'triangle', vol:0.28}); tone({freq: 660, dur: 0.12, type:'triangle', vol:0.24, delay:0.05}); },
    forge() { tone({freq: 320, dur: 0.12, type:'square', vol:0.32, slideTo: 640}); tone({freq: 980, dur: 0.18, type:'triangle', vol:0.28, delay:0.07}); tone({freq: 1320, dur: 0.22, type:'sine', vol:0.24, delay:0.14}); },
    phaseComplete() { [392, 523, 659, 784, 1046].forEach((f,i)=> tone({freq:f, dur:0.3, type:'triangle', vol:0.35, delay:i*0.1})); },
    gameOver() { [440, 392, 330, 262].forEach((f,i)=> tone({freq:f, dur:0.5, type:'sawtooth', vol:0.32, delay:i*0.18})); },
    cast() { tone({freq: 300, dur: 0.2, type:'sine', vol:0.3, slideTo: 800}); tone({freq: 600, dur: 0.25, type:'sine', vol:0.22, delay:0.05}); },
    click() { tone({freq: 900, dur: 0.05, type:'square', vol:0.22}); },
    trap() { tone({freq: 140, dur: 0.25, type:'sawtooth', vol:0.28, slideTo: 60}); noise({dur:0.2, vol:0.2, type:'lowpass', freq:400}); },
    bossSpawn() { tone({freq: 110, dur: 1.0, type:'sawtooth', vol:0.36}); tone({freq: 55, dur: 1.2, type:'sine', vol:0.42, delay:0.1}); noise({dur:0.8, vol:0.26, type:'lowpass', freq:300}); },
    dash() { tone({freq: 320, dur: 0.12, type:'sine', vol:0.28, slideTo: 720}); noise({dur:0.12, vol:0.16, type:'highpass', freq:1500}); },
    message() { tone({freq: 784, dur: 0.09, type:'sine', vol:0.24}); tone({freq: 1046, dur: 0.14, type:'sine', vol:0.22, delay:0.07}); }
  };
  const SCALE = [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.00];
  const PADS = [110.0, 164.81, 196.00];
  // Tema tranquilo, acolhedor e heroico para a página inicial (C Major Pentatônica / Fantasia)
  const LOBBY_MELODY = [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 293.66, 261.63, 329.63, 392.00, 523.25, 587.33, 523.25, 440.00, 392.00];
  const LOBBY_CHORDS = [130.81, 196.00, 110.00, 174.61];
  let musicMode = 'battle';
  function playMusicNote() {
    if (!ctx || muted) return;
    if (musicMode === 'lobby') {
      if (musicStep % 4 === 0) {
        const ch = LOBBY_CHORDS[Math.floor(musicStep / 4) % LOBBY_CHORDS.length];
        tone({freq: ch, dur: 2.6, type:'sine', vol:0.15, dest: musicGain});
        tone({freq: ch * 1.5, dur: 2.6, type:'sine', vol:0.09, dest: musicGain});
        tone({freq: ch * 2, dur: 2.2, type:'triangle', vol:0.06, dest: musicGain});
      }
      const mel = LOBBY_MELODY[musicStep % LOBBY_MELODY.length];
      tone({freq: mel, dur: 0.75, type:'triangle', vol:0.13, dest: musicGain});
      if (musicStep % 2 === 1) tone({freq: mel * 2, dur: 0.45, type:'sine', vol:0.06, dest: musicGain, delay: 0.12});
      musicStep++;
      return;
    }
    if (musicStep % 8 === 0) {
      const padFreq = PADS[Math.floor(musicStep/8) % PADS.length];
      tone({freq: padFreq, dur: 4.0, type:'sine', vol:0.11, dest: musicGain});
      tone({freq: padFreq*1.5, dur: 4.0, type:'sine', vol:0.07, dest: musicGain});
    }
    const idx = [0,2,4,6,4,2,0,4][musicStep % 8];
    const octave = musicStep % 16 < 8 ? 1 : 2;
    tone({freq: SCALE[idx] * octave, dur: 0.6, type:'triangle', vol:0.09, dest: musicGain});
    if (musicStep % 4 === 2) tone({freq: SCALE[Math.floor(Math.random()*SCALE.length)] * 2, dur: 0.4, type:'sine', vol:0.055, dest: musicGain});
    musicStep++;
  }
  function startMusic(mode = 'battle') { if (mode !== 'lobby') { stopMusic(); return; }
    if (!ctx) return;
    if (musicPlaying && musicMode === mode) return;
    musicMode = mode;
    musicPlaying = true;
    musicStep = 0;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setValueAtTime(musicGain.gain.value, ctx.currentTime);
    musicGain.gain.linearRampToValueAtTime(muted ? 0 : (mode === 'lobby' ? 1.15 : 0.95), ctx.currentTime + 1.0);
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = setInterval(playMusicNote, mode === 'lobby' ? 540 : 480);
    playMusicNote();
  }
  function stopMusic() {
    if (!musicPlaying) return;
    musicPlaying = false;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (ctx && musicGain) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5); }
  }
  function setMuted(v) {
    muted = v;
    if (musicGain && ctx) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.linearRampToValueAtTime(muted ? 0 : (musicPlaying ? (musicMode === 'lobby' ? 1.15 : 0.95) : 0), ctx.currentTime + 0.2); }
    if (sfxGain && ctx) { sfxGain.gain.cancelScheduledValues(ctx.currentTime); sfxGain.gain.linearRampToValueAtTime(muted ? 0 : 1.45, ctx.currentTime + 0.15); }
  }
  function setVolume(v) {
    if (!ctx || !masterGain) return;
    masterGain.gain.value = 2.4 * Math.max(0, Math.min(1, v));
  }
  return { init, resume, sfx: SFX, startMusic, stopMusic, setMuted, setVolume, get muted(){ return muted; }, get ready(){ return !!ctx; } };
})();
function initAudioOnce() {
  if (!Audio.ready) Audio.init();
  Audio.resume();
  const mp = document.getElementById('modePicker');
  if (mp && mp.classList.contains('show') && !state.gameStarted) Audio.startMusic('lobby');
}
window.addEventListener('pointerdown', initAudioOnce, { passive: true });
window.addEventListener('keydown', initAudioOnce, { passive: true });

/* CANVAS / LAYOUT */
const canvas = document.getElementById('c');
const ctx2d = canvas.getContext('2d');

/* OVERLAY 3D DO ARQUEIRO (THREE.JS) */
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
  ppu: 48,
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
      antialias: false,
    powerPreference: 'high-performance',
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(archer3d._lowPerfMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.15));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;

    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x1e291e, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, 1.85);
    keyLight.position.set(7, 15, 9);
    keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 90;
  const _sd = 34;
  keyLight.shadow.camera.left = -_sd;
  keyLight.shadow.camera.right = _sd;
  keyLight.shadow.camera.top = _sd;
  keyLight.shadow.camera.bottom = -_sd;
  keyLight.shadow.bias = -0.0005;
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

    renderer.debug.checkShaderErrors = false;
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
    archer3d.ready = true; window.archer3d = archer3d; window.THREE = THREE;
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
  archer3d.renderer.setPixelRatio(archer3d._lowPerfMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.15));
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
    
    !archer3d.failed
  );
}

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
  
  for (let i = 0; i < grp.children.length; i++) {
    grp.children[i].visible = false;
  }
  const envGrp = new THREE.Group();
  envGrp.name = 'campaign_glb_placeholder';

  function makeStoneTextures() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const b = document.createElement('canvas');
    b.width = 512;
    b.height = 512;
    const bg = b.getContext('2d');

    g.fillStyle = '#23262d';
    g.fillRect(0, 0, 512, 512);
    bg.fillStyle = '#202020';
    bg.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const cw = 512 / cols;
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + off;
        const y = r * rh;
        const shade = 44 + ((r * 17 + col * 31 + 64) % 24);
        const moss = ((r * 13 + col * 7 + 40) % 11) === 0;
        g.fillStyle = moss
          ? 'rgb(' + (shade - 6) + ',' + (shade + 12) + ',' + (shade - 8) + ')'
          : 'rgb(' + shade + ',' + (shade + 2) + ',' + (shade + 8) + ')';
        g.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        bg.fillStyle = 'rgb(' + (150 + ((r * 23 + col * 19 + 50) % 70)) + ',' + (150 + ((r * 23 + col * 19 + 50) % 70)) + ',' + (150 + ((r * 23 + col * 19 + 50) % 70)) + ')';
        bg.fillRect(x + 4, y + 4, cw - 8, rh - 8);
      }
    }
    for (let i = 0; i < 420; i++) {
      const rx = (i * 97) % 512;
      const ry = (i * 193) % 512;
      const rs = 1 + (i % 4);
      g.fillStyle = i % 3 === 0 ? 'rgba(12,14,18,0.35)' : 'rgba(130,140,160,0.12)';
      g.fillRect(rx, ry, rs, rs);
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(16, 16);
    const bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(16, 16);
    return { map, bumpMap };
  }

  const tex = makeStoneTextures();
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.9,
    metalness: 0.08
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(46, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  envGrp.add(floor);

  const outerGround = new THREE.Mesh(
    new THREE.RingGeometry(45.5, 95, 48),
    new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 1.0, metalness: 0.0 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  envGrp.add(outerGround);

  const runeOuter = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 6.0, 48),
    new THREE.MeshBasicMaterial({ color: 0x6d4aff, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
  );
  runeOuter.rotation.x = -Math.PI / 2;
  runeOuter.position.y = 0.015;
  envGrp.add(runeOuter);

  const runeInner = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 2.72, 6),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.36 })
  );
  runeInner.rotation.x = -Math.PI / 2;
  runeInner.position.y = 0.02;
  envGrp.add(runeInner);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bumpMap,
    bumpScale: 0.12,
    color: 0x9aa3b2,
    roughness: 0.88,
    metalness: 0.1
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x2c313b,
    roughness: 0.92,
    metalness: 0.08
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x2a211b,
    roughness: 0.95,
    metalness: 0.02
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff8a2b,
    transparent: true,
    opacity: 0.92
  });

  const flames = [];
  const wallCount = 24;
  const arenaR = 26;
  for (let i = 0; i < wallCount; i++) {
    const a = (i / wallCount) * Math.PI * 2;
    const x = Math.cos(a) * arenaR;
    const z = Math.sin(a) * arenaR;
    if (i % 3 !== 0) {
      const segH = 1.3 + ((i * 7) % 3) * 0.45;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(5.4, segH, 1.15), darkStoneMat);
      seg.position.set(x, segH * 0.5, z);
      seg.rotation.y = -a + Math.PI / 2;
      envGrp.add(seg);
    }
    if (i % 2 === 0) {
      const broken = i % 4 === 2;
      const pH = broken ? 3.2 + (i % 3) * 0.7 : 6.2;
      const pGrp = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.7, 1.75), darkStoneMat);
      base.position.y = 0.35;
      pGrp.add(base);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, pH, 8), stoneMat);
      shaft.position.y = 0.7 + pH * 0.5;
      pGrp.add(shaft);
      if (!broken) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 1.7), darkStoneMat);
        cap.position.y = 0.7 + pH + 0.27;
        pGrp.add(cap);
      }
      pGrp.position.set(x, 0, z);
      pGrp.rotation.y = -a;
      envGrp.add(pGrp);

      if (i % 4 === 0) {
        const bx = Math.cos(a) * (arenaR - 2.3);
        const bz = Math.sin(a) * (arenaR - 2.3);
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.6, 1.05, 8), darkStoneMat);
        stand.position.set(bx, 0.52, bz);
        envGrp.add(stand);
        const coal = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.34, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
        coal.position.set(bx, 1.12, bz);
        envGrp.add(coal);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 7), flameMat);
        fl.position.set(bx, 1.62, bz);
        envGrp.add(fl);
        flames.push({ mesh: fl, phase: i * 0.9, baseY: 1.62 });
      }
    }
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const arch = new THREE.Group();
    const left = new THREE.Mesh(new THREE.BoxGeometry(1.25, 7.2, 1.25), stoneMat);
    left.position.set(-3.1, 3.6, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(1.25, 7.2, 1.25), stoneMat);
    right.position.set(3.1, 3.6, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.9, 1.3, 1.55), darkStoneMat);
    top.position.set(0, 7.6, 0);
    arch.add(left, right, top);
    arch.position.set(Math.cos(a) * (arenaR + 1.4), 0, Math.sin(a) * (arenaR + 1.4));
    arch.rotation.y = -a + Math.PI / 2;
    envGrp.add(arch);
  }

  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.14;
    const dist = 30.5 + (i % 4) * 3.8;
    const rx = Math.cos(a) * dist;
    const rz = Math.sin(a) * dist;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + (i % 3) * 0.65, 0), darkStoneMat);
    rock.scale.set(1.2, 0.72 + (i % 3) * 0.28, 1.0);
    rock.position.set(rx, 0.55, rz);
    rock.rotation.set(i * 0.3, i * 0.9, 0);
    envGrp.add(rock);

    if (i % 2 === 0) {
      const tGrp = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.52, 5.2, 6), woodMat);
      trunk.position.y = 2.6;
      trunk.rotation.z = ((i % 3) - 1) * 0.12;
      tGrp.add(trunk);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 2.6, 5), woodMat);
      b1.position.set(0.65, 4.1, 0.2);
      b1.rotation.z = -0.68;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 2.3, 5), woodMat);
      b2.position.set(-0.6, 3.8, -0.25);
      b2.rotation.z = 0.74;
      tGrp.add(b1, b2);
      tGrp.position.set(Math.cos(a + 0.08) * (dist + 2.6), 0, Math.sin(a + 0.08) * (dist + 2.6));
      envGrp.add(tGrp);
    }
  }

  floor.receiveShadow = true;
  envGrp.traverse(function(obj) {
    if (obj.isMesh && obj !== floor && obj !== outerGround && obj !== runeOuter && obj !== runeInner && obj.material !== flameMat) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 1024; skyCanvas.height = 512;
  const sg = skyCanvas.getContext('2d');
  const grad = sg.createLinearGradient(0, 0, 0, 512);
  [['0.0','#040814'],['0.28','#0b1530'],['0.50','#182449'],['0.64','#2c2952'],['0.73','#4c3556'],['0.80','#1b1e2e'],['1.0','#0b0e17']].forEach(([p, c]) => grad.addColorStop(+p, c));
  sg.fillStyle = grad; sg.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 6; i++) {
    const nx = (i * 183 + 90) % 1024, ny = 120 + (i % 3) * 58, nr = 130 + (i % 3) * 45;
    const ng = sg.createRadialGradient(nx, ny, 8, nx, ny, nr);
    ng.addColorStop(0, i % 2 === 0 ? 'rgba(99,102,241,0.24)' : 'rgba(192,132,252,0.20)');
    ng.addColorStop(0.5, i % 2 === 0 ? 'rgba(56,189,248,0.10)' : 'rgba(244,114,182,0.08)');
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    sg.fillStyle = ng; sg.beginPath(); sg.arc(nx, ny, nr, 0, Math.PI * 2); sg.fill();
  }
  for (let i = 0; i < 340; i++) {
    const sx = (i * 313 + (i % 7) * 29) % 1024, sy = (i * 127 + (i % 5) * 19) % 315;
    const sr = i % 13 === 0 ? 1.8 : (i % 4 === 0 ? 1.2 : 0.75);
    const a = 0.4 + ((i * 37) % 60) / 100;
    sg.fillStyle = i % 9 === 0 ? 'rgba(186,230,253,' + a + ')' : (i % 11 === 0 ? 'rgba(254,240,138,' + a + ')' : 'rgba(255,255,255,' + a + ')');
    sg.beginPath(); sg.arc(sx, sy, sr, 0, Math.PI * 2); sg.fill();
  }
  sg.fillStyle = '#0e1320'; sg.beginPath(); sg.moveTo(0, 512);
  for (let x = 0; x <= 1024; x += 16) sg.lineTo(x, 368 + Math.sin(x * 0.025) * 18 + Math.cos(x * 0.062) * 11 + ((x * 13) % 7));
  sg.lineTo(1024, 512); sg.closePath(); sg.fill();

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(128, 32, 20),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(skyCanvas), side: THREE.BackSide, depthWrite: false, fog: false })
  );
  skyDome.name = 'campaign_sky_dome';
  envGrp.add(skyDome);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(4.4, 20, 20), new THREE.MeshBasicMaterial({ color: 0xf8fafc, fog: false }));
  moon.position.set(-46, 50, -76);
  envGrp.add(moon);

  const hc = document.createElement('canvas'); hc.width = 128; hc.height = 128;
  const hg = hc.getContext('2d'), hgrad = hg.createRadialGradient(64, 64, 8, 64, 64, 62);
  hgrad.addColorStop(0, 'rgba(224,242,254,0.72)');
  hgrad.addColorStop(0.35, 'rgba(147,197,253,0.25)');
  hgrad.addColorStop(1, 'rgba(147,197,253,0)');
  hg.fillStyle = hgrad; hg.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, fog: false }));
  halo.position.copy(moon.position); halo.scale.set(28, 28, 1);
  envGrp.add(halo);

    const colliders = [];
  for (let i = 0; i < wallCount; i++) {
    const a = (i / wallCount) * Math.PI * 2;
    if (i % 2 === 0) {
      colliders.push({ x: Math.cos(a) * arenaR, z: Math.sin(a) * arenaR, r: 1.35 });
      if (i % 4 === 0) colliders.push({ x: Math.cos(a) * (arenaR - 2.3), z: Math.sin(a) * (arenaR - 2.3), r: 0.95 });
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cx = Math.cos(a) * (arenaR + 1.4), cz = Math.sin(a) * (arenaR + 1.4);
    const tx = -Math.sin(a), tz = Math.cos(a);
    colliders.push({ x: cx + tx * 3.1, z: cz + tz * 3.1, r: 1.15 });
    colliders.push({ x: cx - tx * 3.1, z: cz - tz * 3.1, r: 1.15 });
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.14, dist = 30.5 + (i % 4) * 3.8;
    colliders.push({ x: Math.cos(a) * dist, z: Math.sin(a) * dist, r: 1.65 + (i % 3) * 0.55 });
  }
  if (typeof THREE !== 'undefined' && envGrp && Array.isArray(envGrp.children)) {
        const tmpBox = new THREE.Box3();
        const tmpSize = new THREE.Vector3();
        const tmpCenter = new THREE.Vector3();
        for (const ch of envGrp.children) {
          if (!ch || !ch.visible || ch.isSprite || ch.isLight || ch.isPoints || ch.isLine) continue;
          if (typeof flames !== 'undefined' && Array.isArray(flames) && flames.some(f => f && (f.mesh === ch || ch.children?.includes(f.mesh)))) continue;
          tmpBox.setFromObject(ch);
          if (tmpBox.isEmpty()) continue;
          tmpBox.getSize(tmpSize);
          tmpBox.getCenter(tmpCenter);
          if (tmpSize.y < 0.65) continue;
          if (tmpSize.x > arenaR * 1.4 || tmpSize.z > arenaR * 1.4) continue;
          const rObj = Math.min(3.2, Math.max(0.55, Math.hypot(tmpSize.x, tmpSize.z) * 0.34));
          const dup = colliders.some(c => Math.hypot(c.x - tmpCenter.x, c.z - tmpCenter.z) < Math.max(0.65, Math.min(c.r, rObj) * 0.65));
          if (!dup) colliders.push({ x: tmpCenter.x, z: tmpCenter.z, r: rObj });
        }
      }
      archer3d.campaignColliders = colliders;
      archer3d.campaignArenaRadius = arenaR - 1.35;

    grp.add(envGrp);
  archer3d.campaignEnvGroup = envGrp;
  archer3d.campaignFlames = flames;
  archer3d.campaignGroup = grp;
  archer3d.scene.add(grp);
  archer3d.campaignReady = true;
}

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
    if (!e || e.hp <= 0 || e.isDuelRival || e.isBrawlHero || e.isDungeonAlly || (state.mode === 'tower' && e.isTowerBoss)) continue;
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

function triggerWarriorNewVFX(skill, x2d, y2d, ang = 0, ent = null) {
  const isWar = (ent && ent.cls === 'warrior') || (typeof state !== 'undefined' && state.player && state.player.cls === 'warrior') || (typeof save !== 'undefined' && save && save.cls === 'warrior');
  if (!isWar || typeof archer3d === 'undefined' || typeof window.createGuerreiraVFX !== 'function') return;
  if (!archer3d.scene && !archer3d.failed && typeof initArcher3D === 'function') {
    try { initArcher3D(); } catch (e) {}
  }
  if (!archer3d.scene) return;
  if (!archer3d._wVfxAnchor) {
    archer3d._wVfxAnchor = new THREE.Group();
    archer3d._wVfxAnchor.traverse?.((o) => { if (o) o.frustumCulled = false; });
    archer3d.scene.add(archer3d._wVfxAnchor);
    archer3d._wVfxInst = window.createGuerreiraVFX(THREE, archer3d.scene, archer3d._wVfxAnchor);
    archer3d._wVfxInst?.group?.traverse?.((o) => {
      if (o && (o.isMesh || o.isPoints)) { o.frustumCulled = false; o.renderOrder = 40; if (o.material) o.material.depthTest = false; }
    });
    archer3d._wVfxLast = performance.now();
  }
  if (archer3d._wVfxAnchor.parent !== archer3d.scene) archer3d.scene.add(archer3d._wVfxAnchor);
  const isSelfSkill = (skill === 'shield');
  const src = ent || state.player;
  const effAng = (typeof src?.facing === 'number' && !Number.isFinite(ang)) ? src.facing : (ang || 0);
  const usePoint = !isSelfSkill && Number.isFinite(x2d) && Number.isFinite(y2d) && (x2d !== 0 || y2d !== 0);
  const ox = usePoint ? x2d : (src ? src.x : 0);
  const oy = usePoint ? y2d : (src ? src.y : 0);
  if (typeof world2Dto3D === 'function') {
    if (isSelfSkill) {
      const p0 = world2Dto3D(ox, oy);
      const p1 = world2Dto3D(ox + Math.cos(effAng) * 40, oy + Math.sin(effAng) * 40);
      if (p0) archer3d._wVfxAnchor.position.set(p0.wx, 0, p0.wz);
      if (p0 && p1) {
        archer3d._wVfxAnchor.rotation.y = Math.atan2(p1.wx - p0.wx, p1.wz - p0.wz);
      } else {
        archer3d._wVfxAnchor.rotation.y = Math.atan2(Math.cos(effAng), Math.sin(effAng));
      }
      archer3d._wVfxAnchor.visible = true;
      archer3d._wVfxInst?.trigger(skill);
    } else {
      if (!archer3d._wCastAnchor) {
        archer3d._wCastAnchor = new THREE.Group();
        archer3d._wCastAnchor.traverse?.((o) => { if (o) o.frustumCulled = false; });
        archer3d.scene.add(archer3d._wCastAnchor);
        archer3d._wCastInst = window.createGuerreiraVFX(THREE, archer3d.scene, archer3d._wCastAnchor);
        archer3d._wCastInst?.group?.traverse?.((o) => {
          if (o && (o.isMesh || o.isPoints)) { o.frustumCulled = false; o.renderOrder = 40; if (o.material) o.material.depthTest = false; }
        });
      }
      if (archer3d._wCastAnchor.parent !== archer3d.scene) archer3d.scene.add(archer3d._wCastAnchor);
      const p0 = world2Dto3D(ox, oy);
      const p1 = world2Dto3D(ox + Math.cos(effAng) * 40, oy + Math.sin(effAng) * 40);
      if (p0) archer3d._wCastAnchor.position.set(p0.wx, 0, p0.wz);
      if (p0 && p1) {
        archer3d._wCastAnchor.rotation.y = Math.atan2(p1.wx - p0.wx, p1.wz - p0.wz);
      } else {
        archer3d._wCastAnchor.rotation.y = Math.atan2(Math.cos(effAng), Math.sin(effAng));
      }
      archer3d._wCastAnchor.visible = true;
      archer3d._wCastInst?.trigger(skill, p0 || { wx: archer3d._wCastAnchor.position.x, wz: archer3d._wCastAnchor.position.z });
    }
  } else {
    archer3d._wVfxAnchor.rotation.y = Math.atan2(Math.cos(effAng), Math.sin(effAng));
    archer3d._wVfxAnchor.visible = true;
    archer3d._wVfxInst?.trigger(skill);
  }
}
function spawnSkillVFX3D(kind, x2d, y2d, ang = 0, duration = 0.55, scale = 1.0, followEntity = null) {
  if (kind === 'wbasic') { triggerWarriorNewVFX('basic', x2d, y2d, ang, followEntity); return; }
  if (kind === 'wshield') { triggerWarriorNewVFX('shield', x2d, y2d, ang, followEntity); return; }
  if (kind === 'wpull') { triggerWarriorNewVFX('pull', x2d, y2d, ang, followEntity); return; }
  if (kind === 'shield' && ((followEntity && followEntity.cls === 'warrior') || (state.player && state.player.cls === 'warrior'))) return;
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
  if (typeof archer3d !== 'undefined' && archer3d._wVfxInst) {
    const nw = performance.now();
    const wdt = Math.min(0.05, Math.max(0.001, (nw - (archer3d._wVfxLast || nw)) * 0.001));
    archer3d._wVfxLast = nw;
    if (typeof world2Dto3D === 'function' && state.player) {
      const p3 = world2Dto3D(state.player.x, state.player.y);
      if (p3) archer3d._wVfxAnchor.position.set(p3.wx, 0, p3.wz);
    }
    archer3d._wVfxInst.update(wdt); if (archer3d._wCastInst) archer3d._wCastInst.update(wdt);
  }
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
          ;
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
  if (typeof state !== 'undefined' && state.mode === 'campaign' && state.player && archer3d.campaignColliders && typeof world2Dto3D === 'function') {
    const o0 = world2Dto3D(0, 0), pN = world2Dto3D(state.player.x, state.player.y);
    if (o0 && pN) {
      let rx = pN.wx - o0.wx, rz = pN.wz - o0.wz, chg = false;
      /* travessia livre na arena */
      for (let pass = 0; pass < 2; pass++) {
              for (const c of archer3d.campaignColliders) {
                const dx = rx - c.x, dz = rz - c.z, minD = c.r + 0.78, d = Math.hypot(dx, dz);
                if (d < minD) { rx = c.x + (d > 1e-4 ? dx / d : 1) * minD; rz = c.z + (d > 1e-4 ? dz / d : 0) * minD; chg = true; }
              }
              if (archer3d.campaignArenaRadius) {
                const maxR = Math.max(2, archer3d.campaignArenaRadius - 0.78);
                const dr = Math.hypot(rx, rz);
                if (dr > maxR) { rx = (rx / dr) * maxR; rz = (rz / dr) * maxR; chg = true; }
              }
            }
      if (chg) {
        const sx = world2Dto3D(1, 0), sy = world2Dto3D(0, 1);
        const dxP = sx ? sx.wx - o0.wx : 0, dzP = sy ? sy.wz - o0.wz : 0;
        if (Math.abs(dxP) > 1e-6) state.player.x = rx / dxP;
        if (Math.abs(dzP) > 1e-6) state.player.y = rz / dzP;
      }
    }
  }
  if (typeof window.updateTowerColiseu3D === 'function') window.updateTowerColiseu3D(archer3d, shakeX, shakeY, typeof dt === 'number' ? dt : 0.016, { THREE, GLTFLoader, world2Dto3D });
      if (archer3d.campaignEnvGroup) archer3d.campaignEnvGroup.visible = (state.mode !== 'tower' && state.mode !== 'sanctuary');
      if (archer3d.campaignEnvGroup && state.mode !== 'tower' && typeof world2Dto3D === 'function') {
    const origin = world2Dto3D(shakeX, shakeY);
    if (origin) archer3d.campaignEnvGroup.position.set(origin.wx, 0, origin.wz);
    if (archer3d.campaignFlames) {
      for (let i = 0; i < archer3d.campaignFlames.length; i++) {
        const f = archer3d.campaignFlames[i];
        const s = 0.86 + Math.sin(tNow * 11 + f.phase) * 0.16;
        f.mesh.scale.set(1, s, 1);
        f.mesh.position.y = f.baseY + (s - 1) * 0.4;
      }
    }
  }

  for (let i = 0; i < CAMPAIGN_TREES.length; i++) {
    const tr = CAMPAIGN_TREES[i];
    const mesh = archer3d.campaignTreeMeshes[i];
    if (!mesh) continue;
    mesh.visible = false;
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

function build3DArrowGroup(isMulti) {
  const grp = new THREE.Group();
  if (typeof save !== "undefined" && save && save.cls === "mage") {
    if (!archer3d._fireballAssets) {
      const makeSet = (coreCol, shellCol, emissiveCol, tailCol, auraCol) => ({
        coreMat: new THREE.MeshBasicMaterial({ color: coreCol }),
        shellMat: new THREE.MeshStandardMaterial({
          color: shellCol,
          emissive: emissiveCol,
          emissiveIntensity: 1.5,
          transparent: true,
          opacity: 0.92,
          roughness: 0.2
        }),
        tailMat: new THREE.MeshBasicMaterial({
          color: tailCol,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        }),
        auraMat: new THREE.MeshBasicMaterial({
          color: auraCol,
          transparent: true,
          opacity: 0.34,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      });
      archer3d._fireballAssets = {
        coreGeo: new THREE.SphereGeometry(0.17, 14, 14),
        shellGeo: new THREE.SphereGeometry(0.3, 14, 14),
        auraGeo: new THREE.SphereGeometry(0.44, 12, 12),
        tailGeo: new THREE.ConeGeometry(0.26, 0.95, 12),
        normal: makeSet(0xfff3a1, 0xff6a00, 0xff3b00, 0xff8c1a, 0xffae42),
        ult: makeSet(0xe0f2fe, 0x2563eb, 0x0ea5e9, 0x38bdf8, 0x7dd3fc)
      };
    }
    
    const fb = archer3d._fireballAssets;
    const pal = isMulti ? fb.ult : fb.normal;
    grp.add(new THREE.Mesh(fb.coreGeo, pal.coreMat));
    grp.add(new THREE.Mesh(fb.shellGeo, pal.shellMat));
    grp.add(new THREE.Mesh(fb.auraGeo, pal.auraMat));
    const tail = new THREE.Mesh(fb.tailGeo, pal.tailMat);
    tail.rotation.x = Math.PI;
    tail.position.y = -0.46;
    grp.add(tail);
    if (isMulti) grp.scale.setScalar(1.28);
    return grp;
  }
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
  // Efeito luminoso e rastro de energia na flecha para ficar bem visível em batalha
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
  const col = (typeof save !== "undefined" && save && save.cls === "mage") ? (isMulti ? 0x38bdf8 : 0xff6a00) : (isMulti ? 0x34d399 : 0xfbbf24);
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
  const col = (typeof save !== "undefined" && save && save.cls === "mage") ? (isMulti ? 0x38bdf8 : 0xff6a00) : (isMulti ? 0x34d399 : 0xfbbf24);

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

  ;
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
    spawn3DMuzzleBurst(origin, isMulti);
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
  const cls = _rawCls === 'warrior' ? 'warrior' : 'archer';
  const g = gender === 'female' ? 'female' : 'male';
  if (typeof save !== 'undefined' && save.equippedSkin && !SKINS[save.equippedSkin]) save.equippedSkin = 'default';
  const skKey = (skinKey && typeof SKINS !== 'undefined' && SKINS[skinKey]) ? skinKey : 'default';
  const wkKey = (wingKey && typeof WINGS !== 'undefined' && WINGS[wingKey] && (!WINGS[wingKey].cls || WINGS[wingKey].cls === cls)) ? wingKey : '';
  const sig = `${cls}|${g}|${skKey}|${wkKey}`;
  if (inst._lastSig === sig) return;
  inst._lastSig = sig;
  if (typeof inst.setCharacterClass === 'function') inst.setCharacterClass(cls);
  if (typeof inst.setGender === 'function') inst.setGender(g);
  if (typeof inst.applySkin === 'function') inst.applySkin({ ...getEffectiveSkin(cls, skKey, g), key: skKey });
  if (typeof inst.applyWing === 'function') inst.applyWing(wkKey ? (WINGS[wkKey] || null) : null);
}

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
    const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: 'high-performance' }); renderer.debug.checkShaderErrors = false;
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
    ['archer', 'warrior'].forEach((cName) => {
      const actor = createArcher({ characterClass: cName });
      actor.mesh.visible = false;
      scene.add(actor.mesh);
      archerPreview3d.actors[cName] = actor;
    });
    const initCls = (typeof save !== 'undefined' && save && (save.cls === 'warrior' || save.cls === 'mage')) ? save.cls : 'archer';
    archerPreview3d.archer = archerPreview3d.actors[initCls];
    if (archerPreview3d.archer && archerPreview3d.archer.mesh) archerPreview3d.archer.mesh.visible = true;
    archerPreview3d.ready = true; window.archerPreview3d = archerPreview3d;
    archerPreview3d.lastTime = performance.now();
    return true;
  } catch (e) {
    archerPreview3d.failed = true;
    return false;
  }
}

const FOLGA_ASA = 1.35; // espaco extra para as asas no menu
function drawArcher3DPreview(targetCtx, cx, cy, sizePx, opts = {}) {
  if (!archerPreview3d.ready && !archerPreview3d.failed) initArcherPreview3D();
  if (!archerPreview3d.ready || !archerPreview3d.scene) return false;
  const now = performance.now();
  const _rawTCls = opts.cls || (typeof save !== 'undefined' && save && save.cls) || 'archer';
  const targetCls = _rawTCls === 'warrior' ? 'warrior' : 'archer';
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
  inst.update(opts.isPortrait ? 0 : dt, !!opts.isMoving, !!opts.isMounted);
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
  const folga = opts.folga || 1;
  archerPreview3d.camera.zoom = 1 / folga;
  archerPreview3d.camera.updateProjectionMatrix();
  archerPreview3d.renderer.render(archerPreview3d.scene, archerPreview3d.camera);
  const offsetY = opts.isPortrait ? 0.5 : 0.52;
  targetCtx.drawImage(archerPreview3d.canvas, cx - sizePx * folga * 0.5, cy - sizePx * (offsetY - 0.5) - sizePx * folga * 0.5, sizePx * folga, sizePx * folga);
  return true;
}

function updateArcher3D(dt) {
  const p = state.player;
  const activeArcher = shouldUseArcher3D(p);
  const activeCampaign = shouldRenderCampaign3D();
  const activeBattle3D = !!(state.gameStarted && !state.gameOver && !archer3d.failed);
  const active = activeArcher || activeCampaign || activeBattle3D || activeSkillVFX3D.length > 0 || Boolean(archer3d._wVfxInst);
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
  if (state.mode === 'duel' && window.OnlineSync && Array.isArray(state.enemies)) {
    const _dp = window.OnlineSync.updatePeers(typeof dt === 'number' ? dt : 0.016);
    const _rv = state.enemies.find(e => e && e.isDuelRival);
    
    if (_rv && typeof _rv.hp === 'number') {
      if (typeof _rv._lastSentHp !== 'number') _rv._lastSentHp = _rv.hp;
      if (_rv.hp < _rv._lastSentHp) {
        const _d = Math.round(_rv._lastSentHp - _rv.hp);
        if (_d > 0) {  }
        _rv._lastSentHp = _rv.hp;
      }
    }
    if (_rv && _dp && _dp.size > 0) {
      const _p = _dp.values().next().value;
      if (_p && _p.cur) {
        if (Math.hypot(_p.cur.x || 0, _p.cur.z || 0) > 5) { _rv.x = _p.cur.x; _rv.y = _p.cur.z; }
        if (typeof _p.cur.rot === 'number') _rv.facing = _p.cur.rot;
      }
      if (_p && _p.tgt && typeof _p.tgt.hp === 'number') {
        if (_p.tgt.hp < _rv.hp) {
          _rv.hitFlash = 0.22;
          if (_rv._netSeen && !(state.arenaCountdown > 0)) damageNum(_rv.x, _rv.y - 30, Math.round(_rv.hp - _p.tgt.hp), '#ffd740');
        }
        _rv._netSeen = true;
        _rv.hp = _p.tgt.hp; if (_p.tgt.maxHp) _rv.maxHp = _p.tgt.maxHp;
        if (_rv.hp <= 0 && !_rv._deadFx) {
          _rv._deadFx = true;
          particle(_rv.x, _rv.y, '#ef4444', 30, 220, 0.8);
          Audio.sfx.enemyDeath();
          finishOnlineDuel(_rv.rivalData);
          if (typeof state.fx !== 'undefined' && Array.isArray(state.fx)) {
            state.fx.push({ type: 'ring', x: _rv.x, y: _rv.y, life: 0.6, maxLife: 0.6, radius: 95, color: '#ef4444' });
          }
        }
      }
    }
  }
  if (archer3d.remoteActors && archer3d.scene && Array.isArray(state.enemies)) {
    const activeKeys = new Set();
    const thetaR = Math.atan2(archer3d.camY, archer3d.camZ);
    const sinThetaR = Math.sin(thetaR) || 1;
    const _rList = (state.mode === 'sanctuary' && Array.isArray(state.sanctuaryOthers)) ? state.sanctuaryOthers.map(op => ({ isBrawlHero: true, allyId: 'sanc_' + op.id, name: op.name || 'Heroi', rivalCls: op.cls || 'archer', hp: op.hp || 100, x: (typeof op._sx === 'number' ? op._sx : (op.x || 0)), y: (typeof op._sy === 'number' ? op._sy : (op.y || 0)), r: 22, facing: (Math.hypot((op._t0X - op._fromX) || 0, (op._t0Y - op._fromY) || 0) > 1 ? Math.atan2(op._t0Y - op._fromY, op._t0X - op._fromX) : (op.rot || 0)) })) : state.enemies;
    _rList.forEach((e, idx) => {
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

      const _mdx = (e.x || 0) - (rec.prevX || 0); const _mdy = (e.y || 0) - (rec.prevY || 0); const _ang = Math.hypot(_mdx, _mdy) > 0.25 ? Math.atan2(_mdy, _mdx) : (e.facing || 0);
    const targetRotY = Math.PI * 0.5 - _ang;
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
  const activeBattle3D = !!(state.gameStarted && !state.gameOver && !archer3d.failed);
  if (!archer3d.ready || (!activeArcher && !activeCampaign && !activeBattle3D && activeSkillVFX3D.length === 0 && !archer3d._wVfxInst)) {
    if (archer3d.canvas) archer3d.canvas.style.display = 'none';
    return;
  }
  if (activeArcher) syncArcher3DMeshPos(state.player, shakeX, shakeY);
  if (activeCampaign) try { updateCampaign3D(0, shakeX, shakeY); } catch (e) {}
  if (activeSkillVFX3D.length > 0 || archer3d._wVfxInst) try { updateSkillVFX3D(0, shakeX, shakeY); } catch (e) {}
  if (activeArcher && archer3d.archer && archer3d.archer.mesh && typeof THREE !== 'undefined' && THREE.PerspectiveCamera) {
    const c = archer3d.canvas;
    const w = (c && (c.clientWidth || c.width)) || window.innerWidth || 1280;
    const h = (c && (c.clientHeight || c.height)) || window.innerHeight || 720;
    const aspect = Math.max(0.4, w / Math.max(1, h));
    if (!archer3d.fpCamera) {
      archer3d.fpCamera = new THREE.PerspectiveCamera(56, aspect, 0.15, 160);
    } else {
      if (Math.abs(archer3d.fpCamera.fov - 56) > 0.1) {
        archer3d.fpCamera.fov = 56;
        archer3d.fpCamera.updateProjectionMatrix();
      }
      if (Math.abs(archer3d.fpCamera.aspect - aspect) > 0.01) {
        archer3d.fpCamera.aspect = aspect;
        archer3d.fpCamera.updateProjectionMatrix();
      }
    }
      const m = archer3d.archer.mesh; if (archer3d.freeCamInit === undefined) { archer3d.freeCamInit = true; archer3d.camYaw = m.rotation.y || 0; archer3d.camPitch = 0.28; let dragId = null, lx = 0, ly = 0; window.addEventListener("touchstart", function(ev){ for (let i = 0; i < ev.changedTouches.length; i++) { const t = ev.changedTouches[i]; if ((isRotated ? t.clientY > window.innerHeight * 0.35 : t.clientX > window.innerWidth * 0.35)) { dragId = t.identifier; lx = t.clientX; ly = t.clientY; break; } } }, { passive: true }); window.addEventListener("touchmove", function(ev){ if (dragId === null) return; for (let i = 0; i < ev.changedTouches.length; i++) { const t = ev.changedTouches[i]; if (t.identifier === dragId) { const ddx = t.clientX - lx, ddy = t.clientY - ly; archer3d.camYaw -= (isRotated ? ddy : ddx) * 0.0065; archer3d.camPitch = Math.max(-0.45, Math.min(1.15, archer3d.camPitch + (isRotated ? -ddx : ddy) * 0.0055)); lx = t.clientX; ly = t.clientY; break; } } }, { passive: true }); const endDrag = function(ev){ for (let i = 0; i < ev.changedTouches.length; i++) { if (ev.changedTouches[i].identifier === dragId) dragId = null; } }; window.addEventListener("touchend", endDrag, { passive: true }); window.addEventListener("touchcancel", endDrag, { passive: true }); } const yaw = archer3d.camYaw, pitch = archer3d.camPitch; const cp = Math.cos(pitch), sp = Math.sin(pitch); const sy = Math.sin(yaw), cy = Math.cos(yaw); const dist = 4.4; const targetX = m.position.x + cy * 0.35; const targetY = m.position.y + 1.35; const targetZ = m.position.z - sy * 0.35; archer3d.fpCamera.position.set(targetX - sy * cp * dist, Math.max(m.position.y + 0.35, targetY + sp * dist), targetZ - cy * cp * dist); archer3d.fpCamera.lookAt(targetX, targetY, targetZ); m.visible = true; if (typeof state !== 'undefined' && state.mode === 'campaign') {
    if (!archer3d._campFog) archer3d._campFog = new THREE.FogExp2(0x131824, 0.0145);
    archer3d.scene.fog = archer3d._campFog;
    archer3d.scene.background = new THREE.Color(0x0d121d);
    
  } else {
    archer3d.scene.fog = null;
  }
  archer3d.renderer.render(archer3d.scene, archer3d.fpCamera);
  if (typeof updateCampaignEnemySkills3D === 'function') updateCampaignEnemySkills3D();
  if (typeof updateCampaign3DHud === 'function') updateCampaign3DHud();
  } else {
    archer3d.renderer.render(archer3d.scene, archer3d.camera);
  }
}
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
  const so = screen.orientation && screen.orientation.type;
  if (!isTyping) isRotated = vh > vw;
  else if (so) isRotated = so.startsWith('portrait');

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
  const z = window._zoomMundo || 1;
  W = Math.round(W / z); H = Math.round(H / z);
  canvas.width = W; canvas.height = H;
  if (typeof syncArcher3DRendererSize === 'function') syncArcher3DRendererSize();
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 150));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => layout());
}
layout();
tryFullscreen();
function tryFullscreen(){
  const el = document.documentElement;
  const rq = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if(rq){ try { rq.call(el, {navigationUI:'hide'}).catch(()=>{}); } catch(e){} }
  try { if(screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape-primary').catch(()=>{}); } catch(e){}
}

/* SKINS (OURO + LENDÁRIAS DE DIAMANTE COM FOGO/RAIO/AURAS) */
const SKINS = {
  arco_flamejante: {cls:'archer', icon:'./assets/weapons/arco_flamejante.png?v=2', name:'Arco Flamejante', price:2500, currency:'diamond', theme:'#ff6a1a', accent:'#ffb703', body:'#2b120d', statBonus:{dmg:3500, hp:9000, def:850, atkSpd:0.25}},
  arco_glacial: {cls:'archer', icon:'./assets/weapons/arco_glacial.png?v=2', name:'Arco Glacial', price:2500, currency:'diamond', theme:'#38bdf8', accent:'#a5f3fc', body:'#183b66', statBonus:{dmg:3150, hp:10500, def:1150, atkSpd:0.20}},
  arco_tempestade: {cls:'archer', icon:'./assets/weapons/arco_tempestade.png?v=2', name:'Arco Tempestade', price:2500, currency:'diamond', theme:'#facc15', accent:'#22d3ee', body:'#1e2d57', statBonus:{dmg:3800, hp:8200, def:750, atkSpd:0.35}},
  arco_sombrio: {cls:'archer', icon:'./assets/weapons/arco_sombrio.png?v=2', name:'Arco Sombrio', price:2500, currency:'diamond', theme:'#d946ef', accent:'#c084fc', body:'#1a0f26', statBonus:{dmg:4000, hp:7800, def:700, atkSpd:0.28}},
  arco_celestial: {cls:'archer', icon:'./assets/weapons/arco_celestial.png?v=2', name:'Arco Celestial', price:2500, currency:'diamond', theme:'#4ade80', accent:'#fde047', body:'#efe9d6', statBonus:{dmg:3400, hp:11200, def:1200, atkSpd:0.26}},
    espada_flamejante: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_flamejante.png?v=1', name:'Espada Flamejante', price:2500, currency:'diamond', theme:'#ff6a1a', accent:'#ffb703', body:'#2b120d', statBonus:{dmg:3500, hp:9000, def:850, atkSpd:0.25}},
    espada_glacial: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_glacial.png?v=1', name:'Espada Glacial', price:2500, currency:'diamond', theme:'#38bdf8', accent:'#a5f3fc', body:'#183b66', statBonus:{dmg:3150, hp:10500, def:1150, atkSpd:0.20}},
    espada_tempestade: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_tempestade.png?v=1', name:'Espada Tempestade', price:2500, currency:'diamond', theme:'#facc15', accent:'#22d3ee', body:'#1e2d57', statBonus:{dmg:3800, hp:8200, def:750, atkSpd:0.35}},
    espada_sombria: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_sombria.png?v=1', name:'Espada Sombria', price:2500, currency:'diamond', theme:'#d946ef', accent:'#c084fc', body:'#1a0f26', statBonus:{dmg:4000, hp:7800, def:700, atkSpd:0.28}},
    espada_celestial: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_celestial.png?v=1', name:'Espada Celestial', price:2500, currency:'diamond', theme:'#4ade80', accent:'#fde047', body:'#efe9d6', statBonus:{dmg:3400, hp:11200, def:1200, atkSpd:0.26}},
  arco_fenix: {cls:'archer', icon:'./assets/weapons/arco_fenix.png?v=1', name:'Arco Fênix', price:3500, currency:'diamond', theme:'#ff6a1a', accent:'#ffb703', body:'#2b120d', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  arco_cristal: {cls:'archer', icon:'./assets/weapons/arco_cristal.png?v=1', name:'Arco de Cristal', price:3500, currency:'diamond', theme:'#38bdf8', accent:'#ff6ad5', body:'#183b66', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  arco_abismo: {cls:'archer', icon:'./assets/weapons/arco_abismo.png?v=1', name:'Arco do Abismo', price:3500, currency:'diamond', theme:'#ff1f8f', accent:'#22e0d0', body:'#1a0f26', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  arco_solar: {cls:'archer', icon:'./assets/weapons/arco_solar.png?v=1', name:'Arco Solar', price:3500, currency:'diamond', theme:'#ffc328', accent:'#18c9c0', body:'#efe9d6', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  arco_dragao: {cls:'archer', icon:'./assets/weapons/arco_dragao.png?v=1', name:'Arco do Dragão', price:3500, currency:'diamond', theme:'#10b83a', accent:'#c6ff5a', body:'#14432f', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  espada_fenix: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_fenix.png?v=1', name:'Espada Fênix', price:3500, currency:'diamond', theme:'#ff6a1a', accent:'#ffb703', body:'#2b120d', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  espada_cristal: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_cristal.png?v=1', name:'Espada de Cristal', price:3500, currency:'diamond', theme:'#38bdf8', accent:'#ff6ad5', body:'#183b66', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  espada_abismo: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_abismo.png?v=1', name:'Espada do Abismo', price:3500, currency:'diamond', theme:'#ff1f8f', accent:'#22e0d0', body:'#1a0f26', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  espada_solar: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_solar.png?v=1', name:'Espada Solar', price:3500, currency:'diamond', theme:'#ffc328', accent:'#18c9c0', body:'#efe9d6', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  espada_dragao: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_dragao.png?v=1', name:'Espada do Dragão', price:3500, currency:'diamond', theme:'#10b83a', accent:'#c6ff5a', body:'#14432f', statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}},
  default:    {name:'Aventureiro', price:0, currency:'gold', theme:'#8b7bff', accent:'#c8bfff', body:'#6a5acd', pants:'#3a2f5c', skin:'#ffd8a8'}
};
function calcSkinPower(s){
  const b = modaBonus(modaPctArma(s));
  return Math.round(b.dmg * 5 + b.hp * 0.6 + b.def * 3);
}

/* MONTARIAS (LIBERADAS NO NÍVEL 40 • +30% VELOCIDADE EM TODAS) */
const MOUNT_UNLOCK_LEVEL = 40;
const MOUNTS = {
  cavalo: {
    name:'Cavalo',
    price:500,
    currency:'gold',
    speedBonus:0.30,
    statBonus:{dmg:15, hp:80, def:5},
    body:'#8d4e24',
    mane:'#3e2210',
    accent:'#d4a373',
    fx:null,
    is3D:true,
    idleGlb:'./assets/Montarias/cavalo_idle.glb',
    runGlb:'./assets/Montarias/cavalo_run.glb'
  }
};
function calcMountPower(m){
  if(!m || !m.statBonus) return 0;
  return Math.round(m.statBonus.dmg * 5 + m.statBonus.hp * 0.6 + m.statBonus.def * 3);
}
function getActiveMount(){
  return null;
}
const WINGS = {};
WINGS['hell_glb'] = {
  key: 'hell_glb',
  name: 'Asas Infernais',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: false,
  firstRechargeOnly: true,
  rarity: 'red',
  mid: '#ef4444',
  edge: '#f97316',
  statBonus: { dmg: 3900, hp: 13000, def: 1400 }
}
WINGS['butterfly_glb'] = {
  key: 'butterfly_glb',
  name: 'Asa de Borboleta',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#38bdf8',
  edge: '#c084fc',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
}
WINGS['wing_extra_1'] = {
  key: 'wing_extra_1',
  name: 'Asa Borboleta I',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#38bdf8',
  edge: '#818cf8',
  glbUrl: './assets/modas/wing_extra_1.glb',
  iconUrl: './assets/modas/wing_extra_1.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_2'] = {
  key: 'wing_extra_2',
  name: 'Asa Borboleta II',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#c084fc',
  edge: '#f472b6',
  glbUrl: './assets/modas/wing_extra_2.glb',
  iconUrl: './assets/modas/wing_extra_2.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_3'] = {
  key: 'wing_extra_3',
  name: 'Asa Borboleta III',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#34d399',
  edge: '#38bdf8',
  glbUrl: './assets/modas/wing_extra_3.glb',
  iconUrl: './assets/modas/wing_extra_3.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_4'] = {
  key: 'wing_extra_4',
  name: 'Asa Borboleta IV',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#fbbf24',
  edge: '#fb7185',
  glbUrl: './assets/modas/wing_extra_4.glb',
  iconUrl: './assets/modas/wing_extra_4.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_5'] = {
  key: 'wing_extra_5',
  name: 'Asa Borboleta V',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#60a5fa',
  edge: '#e879f9',
  glbUrl: './assets/modas/wing_extra_5.glb',
  iconUrl: './assets/modas/wing_extra_5.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};



const ASAS_EPICAS = [['fenix','Asas da Fênix','#ff7a00','#ffd23a'],['dragao','Asas do Dragão','#1fae4a','#b8ff3a'],['cristal','Asas de Cristal','#2b9fe6','#5fe8ff'],['abismo','Asas do Abismo','#a5147f','#ff2fa0'],['solar','Asas Solares','#ffc328','#ffe27a'],['angelical','Asas Angelicais','#dbe4ff','#8fd0ff'],['infernal','Asas do Inferno','#c01a05','#ff6a00'],['tempestade','Asas da Tempestade','#4a6ad0','#fff23a'],['sombria','Asas Sombrias','#6a3aa8','#b45cff'],['glacial','Asas Glaciais','#8fd8f5','#e8fdff']];
for (const _cls of ['archer','warrior']) for (const [id,name,mid,edge] of ASAS_EPICAS) {
  const key = 'asa_' + id + (_cls === 'archer' ? '_arq' : '_gue');
  WINGS[key] = { key, cls:_cls, epic:true, name, cost:5000, price:5000, priceDiamonds:5000, currency:'diamonds', shop:true, rarity:'red', mid, edge,
    glbUrl:'./assets/modas/asa_' + id + '.glb', iconUrl:'./assets/modas/asa_' + id + '.png', statBonus:{ dmg:11000, hp:30000, def:2332, atkSpd:0.5 } };
}

window.WINGS = WINGS;
function calcWingPower(w){
  const b = modaBonus(modaPctAsa(w));
  return Math.round(b.dmg * 5 + b.hp * 0.6 + b.def * 3);
}
function getActiveWing(){
  if(window._usingLobbyPreview && window._lobbyPreviewWing !== undefined){
    return window._lobbyPreviewWing ? (WINGS[window._lobbyPreviewWing] || null) : null;
  }
  if(!save || !save.equippedWing) return null;
  return WINGS[save.equippedWing] || null;
}
function wingSprite(key){
  const w = WINGS[key]; if(!w) return '';
  if(w.epic) return '<img src="' + w.iconUrl + '" alt="' + w.name + '" style="width:100%;height:100%;object-fit:contain;display:block">';
  const gid = 'wg_' + key + '_' + Math.floor(Math.random()*9999);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="${gid}_bg" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${w.mid}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="${w.outer}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${gid}_o" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${w.edge}"/>
        <stop offset="55%" stop-color="${w.mid}"/>
        <stop offset="100%" stop-color="${w.outer}"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="34" r="28" fill="url(#${gid}_bg)"/>
    <path d="M30 34 Q18 10 5 14 Q12 22 7 28 Q15 31 11 38 Q20 39 18 46 Q26 43 30 38 Z" fill="url(#${gid}_o)" stroke="${w.edge}" stroke-width="1.1"/>
    <path d="M30 35 Q20 18 12 21 Q17 27 14 32 Q22 34 20 40 Q27 39 30 37 Z" fill="${w.core}" opacity="0.88"/>
    <path d="M34 34 Q46 10 59 14 Q52 22 57 28 Q49 31 53 38 Q44 39 46 46 Q38 43 34 38 Z" fill="url(#${gid}_o)" stroke="${w.edge}" stroke-width="1.1"/>
    <path d="M34 35 Q44 18 52 21 Q47 27 50 32 Q42 34 44 40 Q37 39 34 37 Z" fill="${w.core}" opacity="0.88"/>
    <circle cx="15" cy="12" r="1.6" fill="${w.edge}"/><circle cx="49" cy="12" r="1.6" fill="${w.edge}"/>
    <circle cx="9" cy="34" r="1.3" fill="${w.core}"/><circle cx="55" cy="34" r="1.3" fill="${w.core}"/>
    <circle cx="32" cy="36" r="3.2" fill="${w.core}" stroke="${w.edge}" stroke-width="1.2"/>
  </svg>`;
}
function mountSprite(key){
  const m = MOUNTS[key]; if(!m) return '';
  const isDia = m.currency === 'diamond';
  const gid = 'mt_' + key + '_' + Math.floor(Math.random()*9999);
  if(m.type === 'broom'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="52" rx="22" ry="4" fill="#fbbf24" opacity="0.25"/>
      <line x1="16" y1="42" x2="54" y2="20" stroke="#92400e" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M18 39 L6 46 L10 53 L22 44 Z" fill="#f59e0b" stroke="#fbbf24" stroke-width="1.2"/>
      <rect x="17" y="37" width="5" height="8" rx="1.5" transform="rotate(-30 19 41)" fill="#fde047"/>
      <circle cx="11" cy="34" r="2.2" fill="#fde047"/><circle cx="28" cy="24" r="1.8" fill="#7ce8ff"/><circle cx="44" cy="18" r="2" fill="#fde047"/>
    </svg>`;
  }
  if(m.type === 'rocket'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="54" rx="20" ry="4" fill="#38bdf8" opacity="0.25"/>
      <polygon points="8,42 18,35 19,46" fill="#ff9800"/><polygon points="10,41 17,38 17,44" fill="#fef08a"/>
      <path d="M18 37 L44 20 Q54 15 56 22 Q53 31 44 36 L22 44 Z" fill="#e53935" stroke="#fca5a5" stroke-width="1.3"/>
      <polygon points="22,34 15,25 26,28" fill="#b91c1c"/><polygon points="26,42 22,52 32,44" fill="#b91c1c"/>
      <circle cx="38" cy="29" r="5" fill="#38bdf8" stroke="#e2e8f0" stroke-width="1.8"/>
    </svg>`;
  }
  if(m.type === 'airplane'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="53" rx="22" ry="4" fill="#38bdf8" opacity="0.22"/>
      <path d="M10 34 L48 26 Q56 26 57 31 Q54 36 46 37 L12 40 Z" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/>
      <polygon points="24,33 34,15 41,16 34,32" fill="#2563eb"/><polygon points="26,38 35,51 41,49 34,37" fill="#1d4ed8"/>
      <polygon points="12,34 8,22 15,23 18,33" fill="#2563eb"/>
      <ellipse cx="47" cy="29" rx="5" ry="2.6" fill="#38bdf8"/>
      <line x1="57" y1="22" x2="57" y2="40" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }
  if(m.type === 'helicopter'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <line x1="12" y1="16" x2="54" y2="16" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
      <line x1="33" y1="16" x2="33" y2="23" stroke="#94a3b8" stroke-width="3"/>
      <path d="M10 33 L24 31 L27 23 L43 23 Q52 25 53 34 Q52 41 42 42 L25 42 L22 36 L10 36 Z" fill="#15803d" stroke="#86efac" stroke-width="1.3"/>
      <path d="M35 25 L43 25 Q50 27 50 34 L35 34 Z" fill="#7dd3fc" opacity="0.88"/>
      <line x1="25" y1="47" x2="49" y2="47" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="29" y1="42" x2="29" y2="47" stroke="#cbd5e1" stroke-width="2"/><line x1="43" y1="42" x2="43" y2="47" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="10" cy="34" r="4" fill="none" stroke="#fbbf24" stroke-width="1.8"/>
    </svg>`;
  }
  if(m.type === 'train'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <circle cx="44" cy="14" r="4" fill="#cbd5e1" opacity="0.7"/><circle cx="37" cy="10" r="5" fill="#e2e8f0" opacity="0.5"/>
      <rect x="41" y="18" width="6" height="8" rx="1" fill="#334155"/>
      <rect x="10" y="21" width="16" height="19" rx="2" fill="#b91c1c" stroke="#fbbf24" stroke-width="1.2"/>
      <rect x="13" y="24" width="10" height="7" rx="1" fill="#7dd3fc"/>
      <rect x="25" y="25" width="26" height="15" rx="3" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
      <polygon points="51,33 58,40 51,40" fill="#ef4444"/>
      <circle cx="51" cy="30" r="2.6" fill="#fef08a"/>
      <circle cx="18" cy="43" r="5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.8"/><circle cx="32" cy="43" r="5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.8"/><circle cx="45" cy="43" r="5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.8"/>
    </svg>`;
  }
  if(m.type === 'pony'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="53" rx="20" ry="4" fill="#a855f7" opacity="0.25"/>
      <path d="M16 34 Q8 28 11 40" fill="none" stroke="#a855f7" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="20" y="39" width="5" height="12" rx="2" fill="#db2777"/><rect x="38" y="39" width="5" height="12" rx="2" fill="#db2777"/>
      <ellipse cx="31" cy="36" rx="13" ry="8" fill="#f472b6" stroke="#9d174d" stroke-width="1.4"/>
      <path d="M38 30 Q43 20 47 22 L44 35 Z" fill="#f472b6"/>
      <path d="M36 28 Q39 18 45 19" fill="none" stroke="#a855f7" stroke-width="4" stroke-linecap="round"/>
      <circle cx="47" cy="24" r="6.5" fill="#f472b6" stroke="#9d174d" stroke-width="1.3"/>
      <polygon points="44,18 46,12 49,18" fill="#f472b6"/><circle cx="49" cy="23" r="1.5" fill="#1e293b"/>
    </svg>`;
  }
  if(m.type === 'camel'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="54" rx="22" ry="4" fill="#92400e" opacity="0.25"/>
      <rect x="20" y="39" width="4.5" height="14" rx="2" fill="#92400e"/><rect x="38" y="39" width="4.5" height="14" rx="2" fill="#92400e"/>
      <path d="M18 38 Q22 22 28 30 Q34 20 40 34 Q46 34 45 41 L18 41 Z" fill="#d97706" stroke="#78350f" stroke-width="1.4"/>
      <path d="M42 36 Q48 24 51 18" fill="none" stroke="#d97706" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="52" cy="18" rx="6" ry="4.2" fill="#d97706" stroke="#78350f" stroke-width="1.3"/>
      <circle cx="54" cy="17" r="1.4" fill="#1e293b"/>
    </svg>`;
  }
  if(m.type === 'clan_lion'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="53" rx="22" ry="4" fill="#f59e0b" opacity="0.28"/>
      <path d="M16 35 Q8 30 11 43" fill="none" stroke="#9a3412" stroke-width="3" stroke-linecap="round"/>
      <rect x="20" y="40" width="5" height="12" rx="2" fill="#b45309"/><rect x="38" y="40" width="5" height="12" rx="2" fill="#b45309"/>
      <ellipse cx="31" cy="36" rx="14" ry="8" fill="#f59e0b" stroke="#9a3412" stroke-width="1.4"/>
      <circle cx="44" cy="27" r="10.5" fill="#9a3412"/>
      <circle cx="46" cy="27" r="7" fill="#fbbf24" stroke="#9a3412" stroke-width="1.2"/>
      <circle cx="49" cy="25.5" r="1.5" fill="#1e293b"/><polygon points="51,28 53,28 52,30" fill="#7c2d12"/>
    </svg>`;
  }
  if(m.type === 'panda'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="53" rx="22" ry="4" fill="#4ade80" opacity="0.24"/>
      <rect x="19" y="40" width="6" height="11" rx="2.5" fill="#1e293b"/><rect x="38" y="40" width="6" height="11" rx="2.5" fill="#1e293b"/>
      <ellipse cx="31" cy="36" rx="14" ry="9" fill="#f8fafc" stroke="#1e293b" stroke-width="1.5"/>
      <circle cx="40" cy="19" r="3.5" fill="#1e293b"/><circle cx="51" cy="19" r="3.5" fill="#1e293b"/>
      <circle cx="45" cy="26" r="8" fill="#f8fafc" stroke="#1e293b" stroke-width="1.5"/>
      <ellipse cx="43" cy="25" rx="2.5" ry="3" fill="#1e293b"/><ellipse cx="49" cy="25" rx="2.2" ry="3" fill="#1e293b"/>
      <circle cx="43.5" cy="24.5" r="1" fill="#fff"/><circle cx="49" cy="24.5" r="1" fill="#fff"/>
    </svg>`;
  }
  if(m.type === 'alligator'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="51" rx="24" ry="4" fill="#15803d" opacity="0.28"/>
      <path d="M10 38 Q16 32 22 36 L44 34 L57 37 L46 42 L20 43 Z" fill="#15803d" stroke="#14532d" stroke-width="1.5"/>
      <ellipse cx="33" cy="40" rx="14" ry="4" fill="#86efac" opacity="0.65"/>
      <rect x="22" y="41" width="5" height="7" rx="2" fill="#14532d"/><rect x="38" y="41" width="5" height="7" rx="2" fill="#14532d"/>
      <circle cx="46" cy="33" r="2.2" fill="#fde047"/><circle cx="46.5" cy="33" r="1" fill="#0f172a"/>
    </svg>`;
  }
  if(m.type === 'kangaroo'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="54" rx="20" ry="4" fill="#78350f" opacity="0.25"/>
      <path d="M22 41 Q10 47 7 42" fill="none" stroke="#92400e" stroke-width="4.5" stroke-linecap="round"/>
      <ellipse cx="31" cy="36" rx="10" ry="12" transform="rotate(15 31 36)" fill="#b45309" stroke="#78350f" stroke-width="1.4"/>
      <rect x="27" y="45" width="12" height="5" rx="2" fill="#78350f"/>
      <ellipse cx="40" cy="22" rx="6" ry="5" fill="#b45309" stroke="#78350f" stroke-width="1.3"/>
      <ellipse cx="37" cy="14" rx="2" ry="5" transform="rotate(-15 37 14)" fill="#b45309"/>
      <ellipse cx="41" cy="14" rx="2" ry="5" transform="rotate(10 41 14)" fill="#b45309"/>
      <circle cx="42" cy="21" r="1.4" fill="#1e293b"/>
    </svg>`;
  }
  if(m.type === 'three_tail_dog'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="53" rx="22" ry="4" fill="#fde047" opacity="0.28"/>
      <!-- 3 Caudas -->
      <path d="M18 35 Q6 25 9 17" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
      <path d="M17 37 Q4 34 6 26" fill="none" stroke="#f59e0b" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M18 40 Q6 44 10 35" fill="none" stroke="#b45309" stroke-width="3.6" stroke-linecap="round"/>
      <!-- Pernas -->
      <rect x="20" y="40" width="5" height="12" rx="2.5" fill="#b45309"/>
      <rect x="38" y="40" width="5" height="12" rx="2.5" fill="#b45309"/>
      <!-- Corpo -->
      <ellipse cx="32" cy="36" rx="14" ry="8" fill="#d97706" stroke="#78350f" stroke-width="1.4"/>
      <ellipse cx="32" cy="38" rx="9" ry="4.5" fill="#fde68a" opacity="0.7"/>
      <!-- Coleira dourada -->
      <path d="M39 29 Q43 34 40 39" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
      <circle cx="43" cy="37" r="2.2" fill="#fde047"/>
      <!-- Cabeça e Orelhas -->
      <circle cx="46" cy="26" r="8" fill="#d97706" stroke="#78350f" stroke-width="1.4"/>
      <ellipse cx="42" cy="22" rx="3" ry="5.5" transform="rotate(-18 42 22)" fill="#92400e"/>
      <ellipse cx="52" cy="27" rx="4.5" ry="3.2" fill="#fde68a"/>
      <circle cx="55.5" cy="26" r="1.8" fill="#1e293b"/>
      <circle cx="48.5" cy="23.5" r="1.6" fill="#1e293b"/>
      <circle cx="49" cy="23" r="0.6" fill="#fff"/>
    </svg>`;
  }
  if(m.type === 'mattress'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <ellipse cx="32" cy="52" rx="23" ry="4" fill="#818cf8" opacity="0.28"/>
      <rect x="9" y="29" width="46" height="13" rx="5" fill="#f8fafc" stroke="#818cf8" stroke-width="1.8"/>
      <rect x="9" y="36" width="46" height="6" rx="3" fill="#c7d2fe"/>
      <rect x="40" y="23" width="13" height="8" rx="3.5" fill="#e0e7ff" stroke="#818cf8" stroke-width="1.3"/>
      <circle cx="16" cy="47" r="2" fill="#38bdf8"/><circle cx="32" cy="49" r="2.2" fill="#fbbf24"/><circle cx="48" cy="47" r="2" fill="#38bdf8"/>
    </svg>`;
  }
  if(m.type === 'moto'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${m.accent}"/><stop offset="45%" stop-color="${m.mane}"/><stop offset="100%" stop-color="#450a0a"/></linearGradient>
        <linearGradient id="${gid}_w" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#334155"/></linearGradient>
      </defs>
      <ellipse cx="32" cy="52" rx="24" ry="4.5" fill="${m.mane}" opacity="0.32"/>
      <path d="M5 38 L14 33 L16 37 L7 41 Z" fill="#94a3b8" stroke="#1e293b" stroke-width="0.9"/>
      <circle cx="15" cy="43" r="8.5" fill="#0f172a" stroke="${m.accent}" stroke-width="1.8"/><circle cx="15" cy="43" r="4.2" fill="none" stroke="${m.mane}" stroke-width="1.5"/><circle cx="15" cy="43" r="1.8" fill="#fff"/>
      <circle cx="49" cy="43" r="8.5" fill="#0f172a" stroke="${m.accent}" stroke-width="1.8"/><circle cx="49" cy="43" r="4.2" fill="none" stroke="${m.mane}" stroke-width="1.5"/><circle cx="49" cy="43" r="1.8" fill="#fff"/>
      <path d="M12 34 L22 25 L38 24 L49 30 L45 39 L20 39 Z" fill="url(#${gid})" stroke="${m.accent}" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M25 25 L35 21 L44 26 L36 28 Z" fill="#7f1d1d" stroke="${m.accent}" stroke-width="0.9"/>
      <polygon points="39,23 47,19 49,25 42,27" fill="#7dd3fc" opacity="0.85"/>
      <line x1="40" y1="24" x2="49" y2="43" stroke="url(#${gid}_w)" stroke-width="3" stroke-linecap="round"/>
      <polygon points="50,28 57,30 51,34" fill="#fef08a"/>
      <path d="M18 28 Q23 23 29 27" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  if(m.type === 'car'){
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${m.accent}"/><stop offset="50%" stop-color="${m.body}"/><stop offset="100%" stop-color="#0a0a12"/></linearGradient></defs>
      <ellipse cx="32" cy="52" rx="24" ry="4.5" fill="${m.accent}" opacity="0.28"/>
      <path d="M8 40 L12 28 L24 23 L42 23 L54 31 L57 40 Z" fill="url(#${gid})" stroke="${m.accent}" stroke-width="1.3"/>
      <polygon points="24,25 40,25 47,31 20,31" fill="#80d8ff" opacity="0.75"/>
      <path d="M6 31 L12 29 L11 34 L6 34 Z" fill="${m.mane}"/>
      <rect x="52" y="34" width="5" height="3" rx="1" fill="#fff59d"/>
      <circle cx="19" cy="43" r="6.5" fill="#111" stroke="${m.accent}" stroke-width="1.5"/><circle cx="19" cy="43" r="2.5" fill="${m.mane}"/>
      <circle cx="46" cy="43" r="6.5" fill="#111" stroke="${m.accent}" stroke-width="1.5"/><circle cx="46" cy="43" r="2.5" fill="${m.mane}"/>
    </svg>`;
  }
  const wings = m.wings ? `<path d="M22 24 Q8 6 4 22 Q12 28 22 27 Z" fill="${m.mane}" opacity="0.85"/><path d="M36 22 Q50 6 56 20 Q46 27 36 25 Z" fill="${m.mane}" opacity="0.85"/>` : '';
  const fire = isDia ? `<path d="M12 30 Q6 20 15 16 Q13 24 19 25 Z" fill="${m.accent}" opacity="0.85"/><path d="M44 18 Q52 10 48 22 Z" fill="${m.mane}" opacity="0.9"/>` : '';
  const horns = m.type === 'dragon' ? `<path d="M48 16 L43 8 L50 13 Z" fill="${m.accent}"/><path d="M51 16 L50 7 L54 14 Z" fill="${m.accent}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${m.accent}"/><stop offset="50%" stop-color="${m.body}"/><stop offset="100%" stop-color="#111"/></linearGradient></defs>
    ${wings}${fire}
    <ellipse cx="32" cy="52" rx="20" ry="5" fill="rgba(0,0,0,.4)"/>
    <rect x="18" y="38" width="5" height="14" rx="2" fill="${m.body}"/>
    <rect x="26" y="39" width="5" height="13" rx="2" fill="${m.body}"/>
    <rect x="37" y="38" width="5" height="14" rx="2" fill="${m.body}"/>
    <ellipse cx="30" cy="34" rx="16" ry="9" fill="url(#${gid})" stroke="${m.accent}" stroke-width="1"/>
    <path d="M38 30 L48 16 L54 20 L46 34 Z" fill="${m.body}" stroke="${m.accent}" stroke-width="0.8"/>
    <path d="M48 16 L56 18 L55 24 L47 22 Z" fill="${m.body}"/>
    ${horns}
    <path d="M38 26 Q42 14 48 15" stroke="${m.mane}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M15 32 Q6 36 8 46" stroke="${m.mane}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="52" cy="19" r="1.4" fill="${isDia ? '#fff' : '#111'}"/>
  </svg>`;
}
function getEffectiveSkin(cls, skinKey, gender){
  const base = SKINS[skinKey] || SKINS.default;
  if(gender === 'female' && skinKey === 'first_recharge_f'){
    return Object.assign({}, base, {
      name:'Fúria Foly Púrpura (1ª Recarga)',
      theme:'#ec4899', accent:'#f472b6', body:'#6b1048', pants:'#2e0520', skin:'#ffe4d6', crown:'#e879f9'
    });
  }
  if(gender === 'female' && (!skinKey || skinKey === 'default')){
    if(cls === 'mage')   return Object.assign({}, base, { name:'Maguinha Rosa',    theme:'#ec4899', accent:'#fbcfe8', body:'#db2777', pants:'#9d174d', skin:'#ffe0cc' });
    if(cls === 'archer') return Object.assign({}, base, { name:'Arqueira Élfica',  theme:'#a855f7', accent:'#f5d0fe', body:'#7e22ce', pants:'#581c87', skin:'#ffe0cc' });
    if(cls === 'warrior') return Object.assign({}, base, { name:'Guerreira Real',  theme:'#f59e0b', accent:'#fde68a', body:'#b45309', pants:'#451a03', skin:'#ffe0cc' });
    if(cls === 'tank')   return Object.assign({}, base, { name:'Valquíria Rubi',   theme:'#e11d48', accent:'#fde047', body:'#be123c', pants:'#881337', skin:'#ffe0cc' });
  }
  return base;
}
function getPlayerColor(clsOverride){
  const cls = clsOverride || (typeof save !== 'undefined' && save.cls) || 'tank';
  const gender = (typeof save !== 'undefined' && save.gender) || 'male';
  const s = getEffectiveSkin(cls, (typeof save !== 'undefined' && save.equippedSkin) || 'default', gender);
  return s.theme;
}
function skinSprite(cls, skinKey, gender){
  const g = gender || (typeof save !== 'undefined' && save.gender) || 'male';
  const isFem = g === 'female';
  const s = getEffectiveSkin(cls, skinKey, g);
  const a = s.accent, b = s.body, p = s.pants, sk = s.skin, th = s.theme;
  const isDia = s.currency === 'diamond' || s.currency === 'special';
  const gid = `sk_${cls}_${skinKey}_${g}_${Math.floor(Math.random()*99999)}`;

  const cape = `<path d="M9 14 L5 28 L16 26 L27 28 L23 14 Z" fill="${th}" opacity="${isDia ? '0.92' : '0.72'}" stroke="${a}" stroke-width="0.6"/>`;
  const legs = isFem
    ? `<rect x="12.2" y="23.5" width="2.8" height="6" rx="1.4" fill="${sk}"/><rect x="17" y="23.5" width="2.8" height="6" rx="1.4" fill="${sk}"/><rect x="11.6" y="27.5" width="3.8" height="2.4" rx="1" fill="${b}"/><rect x="16.6" y="27.5" width="3.8" height="2.4" rx="1" fill="${b}"/>`
    : `<rect x="11.5" y="23" width="3.5" height="6.5" rx="1.5" fill="${p}"/><rect x="17" y="23" width="3.5" height="6.5" rx="1.5" fill="${p}"/><rect x="11" y="28" width="4.5" height="2" rx="1" fill="#222"/><rect x="16.5" y="28" width="4.5" height="2" rx="1" fill="#222"/>`;

  const torso = isFem
    ? `
      <path d="M11 13.5 L21 13.5 L19.5 19.5 L22.5 25 L9.5 25 L12.5 19.5 Z" fill="url(#${gid})" stroke="${a}" stroke-width="0.7" stroke-linejoin="round"/>
      <ellipse cx="9.8" cy="15" rx="2.4" ry="1.8" fill="${a}" stroke="${b}" stroke-width="0.5"/>
      <ellipse cx="22.2" cy="15" rx="2.4" ry="1.8" fill="${a}" stroke="${b}" stroke-width="0.5"/>
      <rect x="12" y="19" width="8" height="1.6" rx="0.6" fill="#ffd54f"/>
      ${s.isFirstRecharge ? `<circle cx="16" cy="16.8" r="2.6" fill="#4a044e" stroke="#f472b6" stroke-width="0.75"/><path d="M14.9 15.3 H17.3 V16.05 H15.75 V16.65 H17.0 V17.35 H15.75 V18.4 H14.9 Z" fill="#fdf4ff"/>` : `<polygon points="16,14.8 17.6,17 16,19.2 14.4,17" fill="${isDia ? '#fff' : '#ffd54f'}" opacity="0.95"/>`}`
    : `
      <rect x="9.5" y="13.5" width="13" height="10.5" rx="3.5" fill="url(#${gid})" stroke="${a}" stroke-width="0.7"/>
      <ellipse cx="9" cy="15" rx="3" ry="2.2" fill="${a}" stroke="${b}" stroke-width="0.6"/>
      <ellipse cx="23" cy="15" rx="3" ry="2.2" fill="${a}" stroke="${b}" stroke-width="0.6"/>
      <rect x="10" y="20.5" width="12" height="2" fill="#3e2723"/>
      <rect x="14.5" y="20" width="3" height="3" rx="0.6" fill="#ffd54f"/>
      ${s.isFirstRecharge ? `<circle cx="16" cy="17.4" r="2.7" fill="#4a0000" stroke="#ffd740" stroke-width="0.7"/><path d="M14.8 15.8 H17.4 V16.6 H15.7 V17.25 H17.05 V18.0 H15.7 V19.1 H14.8 Z" fill="#ffd740"/>` : `<polygon points="16,15 18,17.5 16,20 14,17.5" fill="${isDia ? '#fff' : '#ffd54f'}" opacity="0.9"/>`}`;

  const hairCol = isFem ? ((!skinKey || skinKey === 'default') ? (cls === 'mage' ? '#f472b6' : cls === 'tank' ? '#fbbf24' : '#c084fc') : (isDia ? a : '#5c3317')) : '#3e2723';
  const backHair = isFem ? `<path d="M9.5 7.5 Q7.5 16 10 21 L22 21 Q24.5 16 22.5 7.5 Q16 3 9.5 7.5 Z" fill="${hairCol}" opacity="0.98"/>` : '';
  const eyeCol = isDia ? (s.crown || a) : '#1a1a1a';
  let headAndGear = `${backHair}<circle cx="16" cy="9" r="4.5" fill="${sk}"/><circle cx="14.3" cy="9.2" r="0.9" fill="${eyeCol}"/><circle cx="17.7" cy="9.2" r="0.9" fill="${eyeCol}"/>`;
  if(isFem){
    headAndGear += `<path d="M13.5 11.2 Q16 12.2 18.5 11.2" stroke="#e11d48" stroke-width="0.7" fill="none" stroke-linecap="round"/>`;
  }
  let weapon = '';

  if(cls === 'tank'){
    headAndGear += isFem
      ? `<path d="M11.5 7.5 Q16 3 20.5 7.5 L19 5.5 L16 3.5 L13 5.5 Z" fill="${a}" stroke="${b}" stroke-width="0.6"/><circle cx="16" cy="5.5" r="1" fill="#ff5252"/>`
      : `<path d="M11 8.5 Q16 2 21 8.5 Z" fill="${a}" stroke="${b}" stroke-width="0.7"/><path d="M15 2 L16 0 L17 2 L16 5 Z" fill="#ff5252"/><rect x="13" y="7.5" width="6" height="1.2" rx="0.5" fill="#222"/>`;
    weapon = `<path d="M3.5 15 L8.5 14.5 L8.5 22 Q6 24.5 3.5 22 Z" fill="${a}" stroke="#ffd54f" stroke-width="0.85"/><line x1="25.5" y1="22" x2="25.5" y2="26" stroke="#5d4037" stroke-width="1.6"/><rect x="23" y="20.5" width="5" height="1.6" rx="0.6" fill="#ffd54f"/><polygon points="25.5,7 27.2,10 26.8,20.5 24.2,20.5 23.8,10" fill="#e2e8f0" stroke="${a}" stroke-width="0.6"/>`;
  } else if(cls === 'archer'){
    headAndGear += isFem
      ? `<path d="M11.2 6.8 Q16 4.8 20.8 6.8" stroke="${a}" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="21.5" cy="6.5" r="1.5" fill="${th}"/><path d="M21 7 Q25 11 23 16" stroke="${hairCol}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : `<path d="M11 9 Q16 3 21 9 L20 6 Q16 3 12 6 Z" fill="${b}"/><rect x="11.3" y="6.2" width="9.4" height="1.8" rx="0.8" fill="${a}"/>`;
    weapon = `<path d="M24 7 Q30 17 24 27" stroke="#ffd54f" stroke-width="1.6" fill="none"/><line x1="24" y1="7" x2="24" y2="27" stroke="#e0f7fa" stroke-width="0.7"/><line x1="18" y1="17" x2="29" y2="17" stroke="#fff" stroke-width="1"/><polygon points="30,17 27,15.5 27,18.5" fill="${a}"/>`;
  } else {
    headAndGear += `<path d="M10 7.5 L22 7.5 L16 0.5 Z" fill="${b}" stroke="${a}" stroke-width="0.7"/><rect x="11.5" y="6" width="9" height="1.5" fill="#ffd54f"/>`;
    weapon = `<line x1="26" y1="8" x2="26" y2="27" stroke="#8d6e63" stroke-width="1.5"/><circle cx="26" cy="6.5" r="3" fill="${a}" stroke="#fff" stroke-width="0.7"/><circle cx="26" cy="6.5" r="1.2" fill="#fff"/>`;
  }

  let wingsAndAura = '';
  if(s.isFirstRecharge){
    const wOut = isFem ? '#c026d3' : '#ff1744';
    const wIn  = isFem ? '#f472b6' : '#ff9100';
    const wStr = isFem ? '#f9a8d4' : '#ffd740';
    wingsAndAura = `
      <circle cx="16" cy="16" r="15" fill="none" stroke="${wIn}" stroke-width="1.4" opacity="0.88" stroke-dasharray="3.5 1.8"/>
      <path d="M11 16 Q1 4 1.5 14 Q4 16 2.5 20 Q7 22 11 19 Z" fill="${wOut}" opacity="0.92" stroke="${wStr}" stroke-width="0.7"/>
      <path d="M11 16 Q4 8 4.5 15 Q7 18 11 18 Z" fill="${wIn}" opacity="0.95"/>
      <path d="M21 16 Q31 4 30.5 14 Q28 16 29.5 20 Q25 22 21 19 Z" fill="${wOut}" opacity="0.92" stroke="${wStr}" stroke-width="0.7"/>
      <path d="M21 16 Q28 8 27.5 15 Q25 18 21 18 Z" fill="${wIn}" opacity="0.95"/>
      <polygon points="11.5,3.5 13.5,0.5 16,2.5 18.5,0.5 20.5,3.5" fill="${wStr}"/>`;
  } else if(isDia){
    wingsAndAura = `
      <circle cx="16" cy="16" r="15" fill="none" stroke="${th}" stroke-width="1.3" opacity="0.8" stroke-dasharray="3 2"/>
      <path d="M11 15 Q2 7 3 18 Q6 21 11 19 Z" fill="${th}" opacity="0.85" stroke="${a}" stroke-width="0.7"/>
      <path d="M21 15 Q30 7 29 18 Q26 21 21 19 Z" fill="${th}" opacity="0.85" stroke="${a}" stroke-width="0.7"/>
      <polygon points="11.5,3.5 13.5,0.5 16,2.5 18.5,0.5 20.5,3.5" fill="${s.crown || '#ffd740'}"/>`;
  } else if(skinKey === 'dragon' || skinKey === 'radiant' || s.price >= 10000){
    wingsAndAura = `
      <path d="M11 15 Q4 10 5 18 Q8 20 11 18 Z" fill="${a}" opacity="0.65"/>
      <path d="M21 15 Q28 10 27 18 Q24 20 21 18 Z" fill="${a}" opacity="0.65"/>
      <ellipse cx="16" cy="2" rx="7" ry="1.6" fill="none" stroke="#ffd54f" stroke-width="1" opacity="0.9"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${a}"/><stop offset="55%" stop-color="${b}"/><stop offset="100%" stop-color="${p}"/></linearGradient></defs>
    ${wingsAndAura}${cape}${legs}${torso}${headAndGear}${weapon}
  </svg>`;
}

/* ÍCONES SVG BONITOS PARA TODAS AS 9 HABILIDADES */
function abilityIconSVG(id){
  switch(id){
    case 'bash': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_bash" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="50%" stop-color="#ffd54f"/><stop offset="100%" stop-color="#e65100"/></linearGradient></defs><path d="M20 4 L32 9 V20 C32 28 26 33 20 36 C14 33 8 28 8 20 V9 Z" fill="url(#ab_bash)" stroke="#4e2a00" stroke-width="2"/><path d="M20 9 L27 12 V20 C27 25 23 29 20 31 Z" fill="#fff" opacity=".35"/><path d="M14 20 L26 20 M20 14 L20 26" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
    case 'taunt': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#b71c1c" stroke="#ff8a80" stroke-width="2"/><path d="M12 13 L18 17 M28 13 L22 17" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="15" cy="19" r="2.2" fill="#ffd54f"/><circle cx="25" cy="19" r="2.2" fill="#ffd54f"/><path d="M14 27 Q20 22 26 27" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6 10 L10 14 M34 10 L30 14" stroke="#ffab40" stroke-width="2" stroke-linecap="round"/></svg>`;
    case 'quake': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_qk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffeb3b"/><stop offset="100%" stop-color="#d84315"/></linearGradient></defs><path d="M6 32 L14 16 L20 24 L26 12 L34 32 Z" fill="url(#ab_qk)" stroke="#4e1500" stroke-width="1.8"/><path d="M18 32 L21 22 L17 18 L22 10" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="20" cy="33" rx="15" ry="3.5" fill="none" stroke="#ffab40" stroke-width="2"/></svg>`;
    case 'multishot': return `<img src="./assets/skills/archer_multishot.png" alt="Multi-Tiro" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'trap': return `<img src="./assets/skills/archer_trap.png" alt="Armadilha" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'rain': return `<img src="./assets/skills/archer_rain.png" alt="Chuva de Flechas" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'fireball': return `<img src="./assets/skills/mage_fireball.png" alt="Bola de Fogo" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'nova': return `<img src="./assets/skills/mage_nova.png" alt="Nova de Gelo" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'meteor': return `<img src="./assets/skills/mage_meteor.png" alt="Meteoro" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'wshield': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient></defs><path d="M20 4 L32 9 V20 C32 28 26 34 20 37 C14 34 8 28 8 20 V9 Z" fill="url(#ab_ws)" stroke="#fffbeb" stroke-width="1.8"/><path d="M20 9 L28 12.5 V20 C28 25.5 24 30 20 32.5 C16 30 12 25.5 12 20 V12.5 Z" fill="#fef3c7" opacity=".4"/><circle cx="20" cy="20" r="4.5" fill="#fffbeb"/></svg>`;
    case 'wpull': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="rgba(56,189,248,.18)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3"/><path d="M7 11 L15 17 M33 11 L25 17 M7 29 L15 23 M33 29 L25 23" stroke="#bae6fd" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="20" r="5" fill="#38bdf8" stroke="#fff" stroke-width="1.6"/></svg>`;
    case 'mfire': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#ea580c" stroke="#fed7aa" stroke-width="2"/><circle cx="20" cy="19" r="7" fill="#fef08a"/></svg>`;
    case 'mnova': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="rgba(168,85,247,.25)" stroke="#c084fc" stroke-width="2.4"/><circle cx="20" cy="20" r="7" fill="#e9d5ff"/></svg>`;
    case 'mmeteor': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="11" fill="#dc2626" stroke="#fde047" stroke-width="2"/><path d="M12 12 L20 20 L28 10" stroke="#fb923c" stroke-width="3" stroke-linecap="round"/></svg>`;
    case 'wult': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_wu" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="55%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><polygon points="20,3 24,25 20,32 16,25" fill="url(#ab_wu)" stroke="#fef3c7" stroke-width="1.2"/><rect x="13" y="23" width="14" height="3.2" rx="1.4" fill="#fde047" stroke="#78350f" stroke-width="1"/><ellipse cx="20" cy="34" rx="13" ry="3.2" fill="none" stroke="#f59e0b" stroke-width="2"/></svg>`;
    default: return '';
  }
}

/* SPRITES DE EQUIPAMENTOS (6 SLOTS + ARMA ADAPTADA À CLASSE) */
function getWeaponDisplay(cls, tierName){
  if(cls === 'archer') return { name: `Arco ${tierName}`, type:'bow' };


  if(cls === 'warrior') return { name: `Espada Grande ${tierName}`, type:'sword' };
  if(cls === 'mage') return { name: `Cajado ${tierName}`, type:'staff' };
  return { name: `Machado ${tierName}`, type:'axe' };
}
let _svgUid = 0;
function nextSvgId(p){ _svgUid = (_svgUid + 1) % 10000000; return p + '_' + _svgUid; }

function diaIconSVG(size=14){
  const sz = Math.max(Number(size) || 14, 15);
  return `<img class="rpg-ico" src="assets/ui/diamond.webp?v=2" alt="" width="${sz}" height="${sz}" decoding="async" style="width:${sz}px;height:${sz}px;object-fit:contain;vertical-align:-3px;display:inline-block;flex-shrink:0;">`;
}
function coinIconSVG(size=14){
  const sz = Math.max(Number(size) || 14, 15);
  return `<img class="rpg-ico" src="assets/ui/coin.webp" alt="" width="${sz}" height="${sz}" decoding="async" style="width:${sz}px;height:${sz}px;object-fit:contain;vertical-align:-3px;display:inline-block;flex-shrink:0;">`;
}
function bossCoinSVG(size=14){
  const id = nextSvgId('bcoin');
  return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(239,68,68,0.6))"><defs><radialGradient id="${id}g" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#d97706"/><stop offset="100%" stop-color="#451a03"/></radialGradient><radialGradient id="${id}c" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#f87171"/><stop offset="60%" stop-color="#b91c1c"/><stop offset="100%" stop-color="#450a0a"/></radialGradient></defs><circle cx="12" cy="12" r="10.2" fill="url(#${id}g)" stroke="#fde047" stroke-width="1"/><circle cx="12" cy="12" r="7.4" fill="url(#${id}c)" stroke="#450a0a" stroke-width="0.9"/><path d="M7.5 14.5 L8.5 9 L10.8 11.2 L12 8 L13.2 11.2 L15.5 9 L16.5 14.5 Z" fill="#fde047" stroke="#78350f" stroke-width="0.6" stroke-linejoin="round"/><rect x="7.5" y="15" width="9" height="1.6" rx="0.6" fill="#fef08a"/></svg>`;
}

function attrGemSVG(type, size=14){
  return stoneDiamond({atk:'red',hp:'green',def:'white',spd:'yellow'}[type]||'white', size);
  const id = nextSvgId('ag_' + type);
  if(type === 'atk'){
    return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(239,68,68,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fecaca"/><stop offset="45%" stop-color="#ef4444"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient></defs><polygon points="12,2 21,11 16,21 8,21 3,11" fill="url(#${id})" stroke="#fca5a5" stroke-width="1.1" stroke-linejoin="round"/><polygon points="12,5 17,11 14,18 10,18 7,11" fill="#f87171" opacity="0.7"/><polygon points="12,5 15,11 12,15 9,11" fill="#ffffff" opacity="0.45"/><line x1="12" y1="2" x2="12" y2="5" stroke="#fff" stroke-width="0.8" opacity="0.7"/></svg>`;
  }
  if(type === 'def'){
    return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(59,130,246,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#dbeafe"/><stop offset="45%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs><polygon points="7,3 17,3 21,8 21,16 17,21 7,21 3,16 3,8" fill="url(#${id})" stroke="#93c5fd" stroke-width="1.1" stroke-linejoin="round"/><polygon points="8.5,6.5 15.5,6.5 17.5,9 17.5,15 15.5,17.5 8.5,17.5 6.5,15 6.5,9" fill="#60a5fa" opacity="0.7"/><rect x="9.5" y="8.5" width="5" height="7" rx="1" fill="#ffffff" opacity="0.4"/></svg>`;
  }
  if(type === 'hp'){
    return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(34,197,94,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#dcfce7"/><stop offset="45%" stop-color="#22c55e"/><stop offset="100%" stop-color="#14532d"/></linearGradient></defs><polygon points="12,2 20,12 12,22 4,12" fill="url(#${id})" stroke="#86efac" stroke-width="1.1" stroke-linejoin="round"/><polygon points="12,5.5 16.5,12 12,18.5 7.5,12" fill="#4ade80" opacity="0.75"/><polygon points="12,7 14.5,11.5 12,14 9.5,11.5" fill="#ffffff" opacity="0.5"/></svg>`;
  }
  return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(250,204,21,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef9c3"/><stop offset="45%" stop-color="#eab308"/><stop offset="100%" stop-color="#854d0e"/></linearGradient></defs><polygon points="12,2 18,6 22,12 18,18 12,22 6,18 2,12 6,6" fill="url(#${id})" stroke="#fef08a" stroke-width="1.1" stroke-linejoin="round"/><polygon points="12,5.5 16.5,9 16.5,15 12,18.5 7.5,15 7.5,9" fill="#fde047" opacity="0.75"/><polygon points="12,7 14,12 12,16 10,12" fill="#ffffff" opacity="0.55"/></svg>`;
}

function equipSprite(slot, tier, clsOverride, bracketIdx){
  const _bIds = ['b1','b20','b30','b40','b50','b60','b70','b80'];
  const _resolvedIdx = (typeof bracketIdx === 'number' && bracketIdx >= 0)
    ? Math.min(7, bracketIdx)
    : ((typeof shopBracketIdx === 'number' && shopBracketIdx >= 0)
      ? Math.min(7, shopBracketIdx)
      : 0);
  const _bId = _bIds[_resolvedIdx] || 'b1';
  const _cls = clsOverride || (typeof save !== 'undefined' && save && save.cls) || 'tank';
  if (typeof buildTierClassEquipSVG === 'function') {
    return buildTierClassEquipSVG(slot, _cls, _bId, 48);
  }
  const t = TIERS[tier] || TIERS.white;
  const c1 = t.colorLight, c2 = t.color, c3 = t.colorDark;
  const cls = clsOverride || save.cls || 'tank';
  const gid = nextSvgId(`eq_${slot}_${tier}`);
  const bRing = (bracketIdx && bracketIdx > 0) ? `<circle cx="32" cy="32" r="29.5" fill="none" stroke="${c2}" stroke-width="1.6" stroke-dasharray="5 3" opacity=".7"/>` : '';
  const aura = `<defs><radialGradient id="${gid}_au" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${c1}" stop-opacity=".35"/><stop offset="70%" stop-color="${c2}" stop-opacity=".12"/><stop offset="100%" stop-color="${c3}" stop-opacity="0"/></radialGradient><linearGradient id="${gid}_m" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="30%" stop-color="${c1}"/><stop offset="68%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient><linearGradient id="${gid}_g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="45%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#78350f"/></linearGradient></defs><circle cx="32" cy="32" r="28" fill="url(#${gid}_au)"/>`;
  let art = '';
  if(slot === 'weapon'){
    if(cls === 'archer'){
      art = `
        <path d="M21 9 C38 16, 44 25, 44 32 C44 39, 38 48, 21 55" fill="none" stroke="#1e293b" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M21 9 C38 16, 44 25, 44 32 C44 39, 38 48, 21 55" fill="none" stroke="url(#${gid}_m)" stroke-width="5" stroke-linecap="round"/>
        <rect x="40" y="27" width="7" height="10" rx="2" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1"/>
        <line x1="21" y1="10" x2="21" y2="54" stroke="#e2e8f0" stroke-width="1.4" opacity="0.9"/>
        <line x1="11" y1="32" x2="50" y2="32" stroke="url(#${gid}_g)" stroke-width="2.6" stroke-linecap="round"/>
        <polygon points="11,32 16,28.5 14.5,32 16,35.5" fill="${c1}" opacity="0.9"/>
        <polygon points="56,32 45,26.5 47.5,32 45,37.5" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1"/>
        <line x1="47" y1="32" x2="54" y2="32" stroke="#ffffff" stroke-width="1" opacity="0.75"/>`;
    } else if(cls === 'mage'){
      art = `
        <line x1="13" y1="55" x2="41" y2="21" stroke="#291d16" stroke-width="6.5" stroke-linecap="round"/>
        <line x1="13" y1="55" x2="41" y2="21" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
        <path d="M22 44 L27 38 M30 34 L35 28" stroke="url(#${gid}_g)" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M35 15 Q46 7 53 18 Q51 27 42 26" fill="none" stroke="url(#${gid}_g)" stroke-width="3" stroke-linecap="round"/>
        <circle cx="44" cy="18" r="10.5" fill="${c2}" opacity="0.3"/>
        <circle cx="44" cy="18" r="8.2" fill="url(#${gid}_m)" stroke="url(#${gid}_g)" stroke-width="1.8"/>
        <ellipse cx="41.5" cy="15" rx="3" ry="1.8" transform="rotate(-30 41.5 15)" fill="#ffffff" opacity="0.88"/>
        <circle cx="51" cy="11" r="1.4" fill="#fff"/>`;
    } else {
      art = `
        <line x1="13" y1="53" x2="47" y2="15" stroke="#1c1917" stroke-width="6.5" stroke-linecap="round"/>
        <line x1="13" y1="53" x2="47" y2="15" stroke="#78350f" stroke-width="4.2" stroke-linecap="round"/>
        <circle cx="13" cy="53" r="3.4" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1"/>
        <path d="M31 14 Q49 7 54 26 Q43 33 34 26 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M35 16 Q46 13 50 24" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.75"/>
        <path d="M27 20 Q19 10 34 11 L34 24 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.3"/>
        <polygon points="39,17 42,21 39,25 36,21" fill="#ffffff" stroke="${c3}" stroke-width="0.9"/>`;
    }
  } else if(slot === 'armor'){
    art = `
      <path d="M10 19 Q17 10 25 15 L39 15 Q47 10 54 19 L50 30 L45 27 L44 51 Q32 55 20 51 L19 27 L14 30 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M24 15 Q32 22 40 15" fill="none" stroke="url(#${gid}_g)" stroke-width="2.6"/>
      <path d="M12 20 Q18 14 23 18 M52 20 Q46 14 41 18" fill="none" stroke="url(#${gid}_g)" stroke-width="2"/>
      <line x1="32" y1="21" x2="32" y2="41" stroke="${c3}" stroke-width="1.5" opacity="0.65"/>
      <polygon points="32,24 37.5,31 32,38 26.5,31" fill="#ffffff" stroke="url(#${gid}_g)" stroke-width="1.4"/>
      <polygon points="32,26.5 35,31 32,35.5 29,31" fill="${c2}"/>
      <rect x="20" y="42" width="24" height="4" rx="1" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="0.9"/>
      <rect x="29" y="41.5" width="6" height="5" rx="1" fill="#fef08a" stroke="#78350f" stroke-width="0.8"/>`;
  } else if(slot === 'ornament'){
    art = `
      <polygon points="32,8 39,22 55,26 43,37 46,53 32,45 18,53 21,37 9,26 25,22" fill="url(#${gid}_m)" stroke="url(#${gid}_g)" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="32,14 36,24 47,27 39,34 41,45 32,40 23,45 25,34 17,27 28,24" fill="${c3}" opacity="0.35"/>
      <circle cx="32" cy="31" r="8.5" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1.2"/>
      <polygon points="32,24.5 37.5,31 32,37.5 26.5,31" fill="#ffffff" stroke="${c3}" stroke-width="1"/>
      <polygon points="32,27 34.8,31 32,35 29.2,31" fill="${c2}"/>`;
  } else if(slot === 'helmet'){
    art = `
      <path d="M27 8 Q32 3 38 9 L35 16 L29 16 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1"/>
      <path d="M16 32 Q16 13 32 13 Q48 13 48 32 L46 51 L37 47 L32 52 L27 47 L18 51 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M32 14 L32 29" stroke="url(#${gid}_g)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M21 29 L43 29 L41 37 L23 37 Z" fill="#0f172a" stroke="url(#${gid}_g)" stroke-width="1.2"/>
      <rect x="24.5" y="31.5" width="5.5" height="2.4" rx="1" fill="${c1}"/>
      <rect x="34" y="31.5" width="5.5" height="2.4" rx="1" fill="${c1}"/>
      <path d="M22 19 Q27 15 31 17" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>`;
  } else if(slot === 'necklace'){
    art = `
      <path d="M14 13 Q32 34 50 13" fill="none" stroke="url(#${gid}_g)" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M14 13 Q32 34 50 13" fill="none" stroke="#fffbeb" stroke-width="1" stroke-dasharray="2 3" opacity="0.75"/>
      <circle cx="32" cy="37" r="13" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1.4"/>
      <circle cx="32" cy="37" r="10" fill="#1e293b" stroke="#fde047" stroke-width="0.8"/>
      <polygon points="32,28 39,37 32,46 25,37" fill="url(#${gid}_m)" stroke="#ffffff" stroke-width="1"/>
      <polygon points="32,31.5 35.5,37 32,42.5 28.5,37" fill="#ffffff" opacity="0.5"/>`;
  } else {
    art = `
      <circle cx="32" cy="36" r="15.5" fill="none" stroke="#451a03" stroke-width="8"/>
      <circle cx="32" cy="36" r="15.5" fill="none" stroke="url(#${gid}_g)" stroke-width="5.5"/>
      <path d="M20 27 A15 15 0 0,1 44 27" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.65"/>
      <polygon points="32,10 41,19 32,29 23,19" fill="url(#${gid}_m)" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="32,13.5 36.5,19 32,24.5 27.5,19" fill="#ffffff" opacity="0.72"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${bRing}${aura}${art}</svg>`;
}

/* AUTH + SAVE */
const DEFAULT_SAVE = {
  season:1, playerName:'', charName:'', fbId:'', playerId:'', cls: null, gender:'female', level:1, xp:0, gold:0, diamonds:0, phase:1,
  equipment:{weapon:null,armor:null,ornament:null,helmet:null,necklace:null,ring:null},
  inventory:[], ownedSkins:['default'], equippedSkin:'default',
  ownedMounts:[], equippedMount:null,
  ownedWings:[], equippedWing:null, profileIcon:'archer_face', claimedPurpleWingEvent:false, claimedNatal2026Diamantes:false,
  gems:{ white:0, green:0, yellow:0, red:0 },
  attrGems:{ atk:{1:0}, def:{1:0}, hp:{1:0}, spd:{1:0} },
  purchasedItems: [],
  checkin:{ streak:0, lastDate:null },
  dailyBoss:{ lastDate:null, bestPct:0, lastPct:0, kills:0 },
  firstRechargeClaimed: false,
  totalKills: 0,
  weeklyKills: 0,
  weeklyEventWeek: null,
  claimedEvents: [],
  rechargedDiamonds: 0,
  claimedRechargeEvents: [],
  spentDiamonds: 0,
  claimedConsumeEvents: [],
  claimedPowerEvents: [],
  claimedLevelEvents: [],
  towerFloor: 1,
  bossCoins: 0,
  clanId: null,
  clanName: '',
  clanSnapshot: null,
  clanCoins: 0,
  clanTotalCoinsEarned: 0,
  clanDailyKills: 0,
  clanDailyDate: null,
  duelWins: 0,
  dungeonChests: { normal:0, epic:0 },
  dungeonDailyDate: null,
  dungeonXpBoostDate: null,
  sanctuaryDailyDate: null,
  sanctuaryDailyKills: 0,
  friends: [],
  tutorialDone: false,
  muted: false, volume: 0.7, atkMode: 'nearest', joyOpacity: 1, skillsOpacity: 1,
  createdAt: null
};
let save = JSON.parse(JSON.stringify(DEFAULT_SAVE));
function getPlayerUniqueId(){
  if(save.fbId) return 'fb_' + String(save.fbId);
  if(save.playerId && !/_NaN$/i.test(String(save.playerId))) return String(save.playerId);
  const base = (save.playerName || save.charName || 'heroi').toLowerCase().replace(/[^a-z0-9]/g,'') || 'heroi';
  const raw = String(hashPassword(base + '_' + (save.createdAt || Date.now()))).replace(/^h/i, '');
  const rnd = Math.random().toString(36).slice(2, 7);
  const gen = 'id_' + base + '_' + raw.slice(0, 5) + rnd;
  save.playerId = gen;
  return gen;
}

function hashPassword(s){ let h = 0; for(let i=0; i<s.length; i++){ h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; } return 'h' + Math.abs(h).toString(16); }
function loadAccounts(){ try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}; } catch(e){ return {}; } }
let _saveAccTimer = null; function saveAccounts(a){ if(_saveAccTimer) clearTimeout(_saveAccTimer); _saveAccTimer = setTimeout(() => { _saveAccTimer = null; try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a)); } catch(e){} }, 120); }
function normalizeItem(it){
  if(!it) return null;
  if(!it.sockets) it.sockets = { atk:0, def:0, hp:0, spd:0 };
  const kit = String(it.id || '').startsWith('starter_');
  if((it.fromShop || it.dropped || kit) && it.slot){
    const br = getBracketById(it.bracketId), t = TIER_STATS.red;
    const st = slotStats({ dmg:t.dmg*br.mult, def:t.def*br.mult, mp:t.mp*br.mult, hp:t.hp*br.mult, atkSpd:t.atkSpd+br.idx*4 }, it.slot);
    if(kit) for(const k in st) st[k] = Math.round(st[k] * 0.56);
    it.stats = st;
  }
  return it;
}
function getSaveStorageKey(){
  if(!save) return '';
  if(save.googleId) return 'g_' + String(save.googleId);
  if(save.fbId) return 'fb_' + String(save.fbId);
  if(save.playerId) return String(save.playerId);
  return String(save.playerName || '');
}
function normalizeSaveData(raw){
  const s = Object.assign({}, DEFAULT_SAVE, raw || {});
  if(s.cls && s.cls !== 'archer' && s.cls !== 'warrior' ) s.cls = 'archer';
  if(s.cls === 'archer' || s.cls === 'warrior') s.gender = 'female';
  if(s.cls === 'mage') s.gender = 'male';
  if(!Array.isArray(s.inventory)) s.inventory = [];
  s.inventory = s.inventory.map(normalizeItem).filter(Boolean);
  if(s.equipment) for(const k in s.equipment) if(s.equipment[k]) normalizeItem(s.equipment[k]);
  if(!Array.isArray(s.ownedSkins)) s.ownedSkins = ['default'];
  if(!Array.isArray(s.ownedMounts)) s.ownedMounts = [];
  if(s.equippedMount === undefined) s.equippedMount = null;
  if(!Array.isArray(s.ownedWings)) s.ownedWings = [];
  if(s.equippedWing === undefined) s.equippedWing = null;
  if(!s.profileIcon) s.profileIcon = (s.cls === 'warrior') ? 'warrior_face' : (s.cls === 'mage' ? 'mage_face' : 'archer_face');
  if(typeof s.claimedPurpleWingEvent !== 'boolean') s.claimedPurpleWingEvent = false;
  if(typeof s.claimedNatal2026Diamantes !== 'boolean') s.claimedNatal2026Diamantes = false;
  if(!s.clanSnapshot || typeof s.clanSnapshot !== 'object') s.clanSnapshot = null;
  if(!s.gems) s.gems = { white:0, green:0, yellow:0, red:0 };
  if(!s.attrGems) s.attrGems = { atk:{1:0}, def:{1:0}, hp:{1:0}, spd:{1:0} };
  for(const t of ['atk','def','hp','spd']) if(!s.attrGems[t]) s.attrGems[t] = {1:0};
  if(!Array.isArray(s.purchasedItems)) s.purchasedItems = [];
  if(!s.equipment) s.equipment = {};
  for(const sl of ['weapon','armor','ornament','helmet','necklace','ring']){
    s.equipment[sl] = normalizeItem(s.equipment[sl] || null);
  }
  if(!s.checkin) s.checkin = { streak:0, lastDate:null };
  if(!s.dailyBoss) s.dailyBoss = { lastDate:null, bestPct:0, lastPct:0, kills:0 }; if(typeof s.dailyBoss.kills !== 'number' || s.dailyBoss.kills < 0) s.dailyBoss.kills = 0;
  if(typeof s.firstRechargeClaimed !== 'boolean') s.firstRechargeClaimed = false;
  if(typeof s.totalKills !== 'number') s.totalKills = 0;
  if(typeof s.weeklyKills !== 'number') s.weeklyKills = s.totalKills || 0;
  if(!Array.isArray(s.claimedEvents)) s.claimedEvents = [];
  if(typeof s.rechargedDiamonds !== 'number') s.rechargedDiamonds = 0;
  if(!Array.isArray(s.claimedRechargeEvents)) s.claimedRechargeEvents = [];
  if(typeof s.spentDiamonds !== 'number') s.spentDiamonds = 0;
  if(!Array.isArray(s.claimedConsumeEvents)) s.claimedConsumeEvents = [];
  if(!Array.isArray(s.claimedPowerEvents)) s.claimedPowerEvents = [];
  if(!Array.isArray(s.claimedLevelEvents)) s.claimedLevelEvents = [];
  if(typeof s.towerFloor !== 'number' || s.towerFloor < 1) s.towerFloor = 1;
  if(typeof s.bossCoins !== 'number') s.bossCoins = 0;
  if(typeof s.duelWins !== 'number') s.duelWins = 0;
  if(!s.dungeonChests || typeof s.dungeonChests !== 'object') s.dungeonChests = { normal:0, epic:0 };
  s.dungeonChests.normal = Math.max(0, Number(s.dungeonChests.normal) || 0);
  s.dungeonChests.epic = Math.max(0, Number(s.dungeonChests.epic) || 0);
  if(s.dungeonDailyDate !== null && typeof s.dungeonDailyDate !== 'string') s.dungeonDailyDate = null;
  if(s.dungeonXpBoostDate !== null && typeof s.dungeonXpBoostDate !== 'string') s.dungeonXpBoostDate = null;
  if(s.sanctuaryDailyDate !== null && typeof s.sanctuaryDailyDate !== 'string') s.sanctuaryDailyDate = null;
  if(typeof s.sanctuaryDailyKills !== 'number' || s.sanctuaryDailyKills < 0) s.sanctuaryDailyKills = 0;
  if(!Array.isArray(s.friends)) s.friends = [];
  if(typeof s.tutorialDone !== 'boolean') s.tutorialDone = (s.level > 1 || s.phase > 1 || (s.checkin && s.checkin.streak > 0));
  if(typeof s.muted !== 'boolean') s.muted = false;
  if(typeof s.volume !== 'number') s.volume = 0.7;
  if(!s.atkMode) s.atkMode = 'nearest';
  return s;
}
function loadUserSave(user){
  try {
    const r = localStorage.getItem(SAVE_VERSION + user);
    if(r) return normalizeSaveData(JSON.parse(r));
  } catch(e){}
  return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}
let _cloudSaveTimer = null;
const SESSION_KEY = 'epicos_session';
function getSession(){ try { return localStorage.getItem(SESSION_KEY) || ''; } catch(e){ return ''; } }
function syncCloudSave(immediate){
  const key = getSaveStorageKey();
  if(!key.startsWith('g_') || !save || !save.cls || !getSession()) return;
  const snapshot = () => JSON.stringify({ id: key, save: save });
  const doSend = (body) => {
    fetch(ARENA_API_URL + '/online/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getSession() },
      body: body
    }).then(r => {
      if(r.status === 401) { try { localStorage.removeItem(SESSION_KEY); } catch(e){} }
      if(r.status === 401 || r.status === 409) window.location.reload();
    }).catch(()=>{});
    if(typeof scheduleOnlineRankSync === 'function') scheduleOnlineRankSync();
  };
  if(immediate){
    if(_cloudSaveTimer){ clearTimeout(_cloudSaveTimer); _cloudSaveTimer = null; }
    const body = snapshot();
    setTimeout(() => doSend(body), 80);
    return;
  }
  if(_cloudSaveTimer) return;
  _cloudSaveTimer = setTimeout(() => { _cloudSaveTimer = null; doSend(snapshot()); }, 2000);
}
async function loadCloudSave(userKey){
  if(!String(userKey).startsWith('g_')) return null;
  const session = getSession();
  if(!session.startsWith(userKey + ':')) throw new Error('sem sessao');
  const res = await fetch(ARENA_API_URL + '/online/save', {
    headers: { 'Authorization': 'Bearer ' + session }, signal: AbortSignal.timeout(8000)
  });
  const data = await res.json();
  if(!res.ok || !data.ok) throw new Error('falha ao carregar');
  return data.save ? normalizeSaveData(data.save) : null;
}
function persist(){
  const key = getSaveStorageKey();
  if(!save || !key) return;
  if(state.gameStarted && state.mode === 'campaign' && state.phase > (save.phase || 1)){
    save.phase = state.phase;
  }
  save.updatedAt = Date.now();
  if(window._saveGameTimer) clearTimeout(window._saveGameTimer); window._saveGameTimer = setTimeout(() => { window._saveGameTimer = null; try { localStorage.setItem(SAVE_VERSION + key, JSON.stringify(save)); } catch(e){ limparCacheImagens(); try { localStorage.setItem(SAVE_VERSION + key, JSON.stringify(save)); } catch(_){ toast('Sem espaço pra salvar'); } } }, 140);
  syncCloudSave(false);
}

/* CLASSES */
const BASE = { hp:220, mp:140, def:25, dmg:24, atkCd:0.38, speed:185 };
const CLASSES = {
  archer: { name:'Arqueira', hp:BASE.hp, mp:BASE.mp, def:BASE.def, dmg:BASE.dmg, range:430, speed:BASE.speed, atkCd:BASE.atkCd, abilities:[{id:'multishot', name:'Multi-Tiro', cd:4, mp:20},{id:'trap', name:'Armadilha', cd:8, mp:30},{id:'rain', name:'Chuva Flechas', cd:16, mp:55}]},
  warrior: { name:'Guerreira', hp:Math.round(BASE.hp*1.28), mp:BASE.mp, def:Math.round(BASE.def*1.25), dmg:Math.round(BASE.dmg*1.12), range:145, speed:BASE.speed, atkCd:0.42, abilities:[{id:'wshield', name:'Escudo Real', cd:9, mp:25},{id:'wpull', name:'Atração', cd:8, mp:30},{id:'wult', name:'Espada Celeste', cd:15, mp:55}]},
  mage: { name:'Mago', hp:Math.round(BASE.hp*0.92), mp:Math.round(BASE.mp*1.35), def:Math.round(BASE.def*0.88), dmg:Math.round(BASE.dmg*1.20), range:420, speed:BASE.speed, atkCd:0.46, abilities:[{id:'mfire', name:'Explosão Ígnea', cd:5, mp:24},{id:'mnova', name:'Onda Arcana', cd:8, mp:32},{id:'mmeteor', name:'Meteoro', cd:14, mp:55}]},
};

/* INIMIGOS (DROP DE PEDRAS E GEMAS BEM MAIS DIFÍCIL) */
const ENEMY_TYPES = {
  slime:   { hp:150, dmg:5,  speed:70,  xp:12, color:'#7fff7f', body:'#5ec95e', accent:'#a8ffa8', r:16, name:'Slime',     ranged:false, stoneDrop:{w:0.08, g:0.03,  y:0.06,  r:0.04},  gemChance:0.025 },
  bat:     { hp:120, dmg:4,  speed:180, xp:15, color:'#c07fff', body:'#8a4ac9', accent:'#d8a8ff', r:12, name:'Morcego',   ranged:false, stoneDrop:{w:0.10, g:0.04,  y:0.07,  r:0.045}, gemChance:0.030 },
  skeleton:{ hp:320, dmg:8,  speed:100, xp:28, color:'#e8e8e8', body:'#c9c9c9', accent:'#f0f0f0', r:20, name:'Esqueleto', ranged:false, stoneDrop:{w:0.12, g:0.05,  y:0.08,  r:0.05},  gemChance:0.040 },
  archer:  { hp:280, dmg:10, speed:95,  xp:32, color:'#b8ff8b', body:'#4a7a3a', accent:'#7aff8b', r:18, name:'Arqueiro',  ranged:true, projSpeed:280, projDmgRatio:0.25, projColor:'#8aff9a', atkRange:340, atkCd:2.2, stoneDrop:{w:0.14, g:0.06,  y:0.09,  r:0.055}, gemChance:0.045 },
  mageE:   { hp:340, dmg:12, speed:80,  xp:40, color:'#c88bff', body:'#6a3a9a', accent:'#e0b8ff', r:20, name:'Mago',      ranged:true, projSpeed:260, projDmgRatio:0.28, projColor:'#d88bff', atkRange:380, atkCd:2.6, stoneDrop:{w:0.16, g:0.07,  y:0.10,  r:0.06},  gemChance:0.050 },
  orc:     { hp:600, dmg:12, speed:85,  xp:50, color:'#ff6b6b', body:'#c94a4a', accent:'#ffa8a8', r:26, name:'Orc',       ranged:false, stoneDrop:{w:0.20, g:0.09,  y:0.12,  r:0.07},  gemChance:0.065 },
  demon:   { hp:1000,dmg:18, speed:110, xp:80, color:'#ff3366', body:'#c91a4a', accent:'#ff88a8', r:30, name:'Demônio',   ranged:false, stoneDrop:{w:0.26, g:0.12,  y:0.16,  r:0.09},  gemChance:0.085 },
  puller:  { hp:780, dmg:16, speed:92,  xp:70, color:'#38bdf8', body:'#0e7490', accent:'#a5f3fc', r:24, name:'Puxador',   ranged:true, isPuller:true, projSpeed:320, projDmgRatio:0.18, projColor:'#38bdf8', atkRange:390, atkCd:3.0, stoneDrop:{w:0.22, g:0.10,  y:0.14,  r:0.08},  gemChance:0.075 },
  boss:    { hp:2200,dmg:15, speed:60,  xp:500,color:'#b8001a', body:'#8a0014', accent:'#ff4060', r:50, name:'CHEFE',     ranged:true, projSpeed:240, projDmgRatio:0.22, projColor:'#ff4060', atkRange:400, atkCd:3.2, stoneDrop:{w:1.0,  g:0.65,  y:0.25,  r:0.07},  gemChance:0.85 },
};

function playerScaleFactor(lvl){ return 1 + (lvl-1) * 0.15; }
function playerScaleDamage(lvl){ return 1 + (lvl-1) * 0.10; }
function xpNeeded(lvl){ return Math.floor(90 * Math.pow(lvl, 1.78)); }
function phaseHpScale(phase){ if(phase <= 5) return 1 + (phase-1) * 0.22; return 1.88 + (phase - 5) * 0.50; }
function phaseDmgScale(phase){ if(phase <= 5) return 1 + (phase-1) * 0.18; return 1.72 + (phase - 5) * 0.38; }

const LEVEL_BRACKETS = [
  { id:'b1',  idx:0, label:'Nv.1-20',  name:'Recruta',     levelMin:1,  bossHp:100000,  mult:1.0,  costMult:1.0 },
  { id:'b20', idx:1, label:'Nv.20-30', name:'Veterano',    levelMin:20, bossHp:240000,  mult:4.0,  costMult:1.4 },
  { id:'b30', idx:2, label:'Nv.30-40', name:'Guerreiro',   levelMin:30, bossHp:480000,  mult:16.0, costMult:1.9 },
  { id:'b40', idx:3, label:'Nv.40-50', name:'Campeão',     levelMin:40, bossHp:900000,  mult:65.0, costMult:2.5 },
  { id:'b50', idx:4, label:'Nv.50-60', name:'Mestre',      levelMin:50, bossHp:1600000, mult:250,  costMult:3.2 },
  { id:'b60', idx:5, label:'Nv.60-70', name:'Grão-Mestre', levelMin:60, bossHp:2800000, mult:850,  costMult:4.0 },
  { id:'b70', idx:6, label:'Nv.70-80', name:'Supremo',     levelMin:70, bossHp:4500000, mult:2600, costMult:5.0 },
];
function getBracketForLevel(lvl){
  let res = LEVEL_BRACKETS[0];
  for(const b of LEVEL_BRACKETS){ if(lvl >= b.levelMin) res = b; }
  return res;
}
function getBracketById(id){ return LEVEL_BRACKETS.find(b => b.id === id) || LEVEL_BRACKETS[0]; }

const TIERS = {
  white:  {name:'Branco',   color:'#dddddd', colorLight:'#ffffff', colorDark:'#7a7a7a'},
  yellow: {name:'Amarelo',  color:'#ffd700', colorLight:'#ffffa8', colorDark:'#9a7500'},
  purple: {name:'Roxo',     color:'#c77dff', colorLight:'#e9c4ff', colorDark:'#5a189a'},
  red:    {name:'Vermelho', color:'#ff4444', colorLight:'#ffaaaa', colorDark:'#8a0000'},
  green:  {name:'Verde',    color:'#4dff88', colorLight:'#a8ffc8', colorDark:'#157a3a'},
  orange: {name:'Laranja',  color:'#ff8b3d', colorLight:'#ffc088', colorDark:'#9a3f00'},
};
const TIER_ORDER = ['red'];

/* CUSTO BASE DOS EQUIPAMENTOS (ESCALA POR PATAMAR DE NÍVEL; VERMELHO EXIGE PEDRAS VERMELHAS RARAS) */
const GEM_COSTS = {
  white:  { weapon:{white:3,green:0,yellow:0,red:0},   armor:{white:4,green:0,yellow:0,red:0},   ornament:{white:3,green:0,yellow:0,red:0},   helmet:{white:3,green:0,yellow:0,red:0},   necklace:{white:3,green:0,yellow:0,red:0},   ring:{white:2,green:0,yellow:0,red:0} },
  yellow: { weapon:{white:8,green:3,yellow:1,red:0},   armor:{white:10,green:4,yellow:1,red:0},  ornament:{white:8,green:3,yellow:1,red:0},   helmet:{white:8,green:3,yellow:1,red:0},   necklace:{white:8,green:3,yellow:1,red:0},   ring:{white:6,green:2,yellow:1,red:0} },
  purple: { weapon:{white:15,green:7,yellow:3,red:0},  armor:{white:18,green:8,yellow:4,red:0},  ornament:{white:15,green:7,yellow:3,red:0},  helmet:{white:15,green:7,yellow:3,red:0},  necklace:{white:15,green:7,yellow:3,red:0},  ring:{white:12,green:6,yellow:3,red:0} },
  red:    { weapon:{white:24,green:12,yellow:6,red:3}, armor:{white:28,green:14,yellow:7,red:4}, ornament:{white:24,green:12,yellow:6,red:3}, helmet:{white:24,green:12,yellow:6,red:3}, necklace:{white:24,green:12,yellow:6,red:3}, ring:{white:20,green:10,yellow:5,red:2} },
};

const SLOT_INFO = {
  weapon:   {name:'Arma',      side:'left'},
  armor:    {name:'Peitoral',  side:'left'},
  ornament: {name:'Ornamento', side:'left'},
  helmet:   {name:'Capacete',  side:'right'},
  necklace: {name:'Colar',     side:'right'},
  ring:     {name:'Anel',      side:'right'},
};
const LEFT_SLOTS = ['weapon','armor','ornament'];
const RIGHT_SLOTS = ['helmet','necklace','ring'];
const ALL_SLOTS = ['weapon','armor','ornament','helmet','necklace','ring'];

/* TODOS OS 6 EQUIPAMENTOS DÃO ATAQUE, DEFESA, MAGIA (MP), VIDA E VELOCIDADE DE ATAQUE */
const TIER_STATS = {
  white:  { dmg:5,   def:2,   mp:6,   hp:15,   atkSpd:3 },
  yellow: { dmg:11,  def:4,   mp:13,  hp:34,   atkSpd:5 },
  purple: { dmg:23,  def:9,   mp:27,  hp:72,   atkSpd:10 },
  red:    { dmg:8,   def:4,   mp:12,  hp:60,   atkSpd:3 },
  green:  { dmg:8,   def:3,   mp:9,   hp:24,   atkSpd:4 },
  orange: { dmg:85,  def:34,  mp:96,  hp:260,  atkSpd:24 },
};

/* GEMAS DE ATRIBUTO (ATÉ NÍVEL 10) */
const ATTR_GEMS = {
  atk: { key:'atk', name:'Gema de Ataque',   short:'Ataque',   get icon(){ return attrGemSVG('atk', 14); }, color:'#ff5252', stat:'dmg',    label:'⚔️' },
  def: { key:'def', name:'Gema de Defesa',   short:'Defesa',   get icon(){ return attrGemSVG('def', 14); }, color:'#448aff', stat:'def',    label:'🛡️' },
  hp:  { key:'hp',  name:'Gema de Vida',     short:'Vida',     get icon(){ return attrGemSVG('hp',  14); }, color:'#69f0ae', stat:'hp',     label:'❤️' },
  spd: { key:'spd', name:'Gema de Vel. Atk', short:'Vel. Atk', get icon(){ return attrGemSVG('spd', 14); }, color:'#ffd740', stat:'atkSpd', label:'⚡' },
};
const ATTR_GEM_ORDER = ['atk','def','hp','spd'];
const GEM_SLOTS = 4;
function itemGems(it){
  if(!it) return [];
  if(!Array.isArray(it.sockets)){
    const old = it.sockets || {};
    it.sockets = ATTR_GEM_ORDER.filter(t => old[t] > 0).map(t => ({ t, l: old[t] }));
  }
  while(it.sockets.length < GEM_SLOTS) it.sockets.push(null);
  return it.sockets;
}
const hasGems = it => itemGems(it).some(Boolean);

function getAttrGemBonus(type, level){
  if(!level || level <= 0) return 0;
  const lvl = Math.min(MAX_GEM_LEVEL, level);
  if(type === 'spd') return lvl; // velocidade sobe pouco: +1% por nivel
  const base = { atk: 4, def: 3, hp: 30 }[type] || 10;
  return Math.round(base * Math.pow(1.6, lvl - 1));
}

/* === FERREIRO: EVOLUIR EQUIPAMENTOS (+1 A +100 COM OURO) === */
const MAX_ENHANCE_LEVEL = 100;

function getItemBaseLevel(item){
  if(!item) return 1;
  if(item.bracketId){
    const m = String(item.bracketId).match(/(\d+)/);
    if(m) return Math.max(1, parseInt(m[1], 10));
  }
  const src = String(item.bracketLabel || item.name || '');
  const m2 = src.match(/Nv\.?\s*(\d+)/i);
  if(m2) return Math.max(1, parseInt(m2[1], 10));
  return 1;
}

function getEnhanceGoldCost(item, fromLvl){
  const enh = Math.max(0, fromLvl != null ? fromLvl : (item && item.enhance ? item.enhance : 0));
  const lv = getItemBaseLevel(item);
  const mult = 1 + Math.max(0, lv - 1) * 0.08 + (lv >= 20 ? 0.25 : 0);
  return Math.max(5, Math.round((5 + enh * 4 + Math.pow(enh, 1.58) * 1.15) * mult));
}

function getItemMaxEnhance(item){
  const base = getItemBaseLevel(item);
  const lv = (item && item.itemLevel) || (base >= 20 ? base + 10 : 20);
  return Math.min(MAX_ENHANCE_LEVEL, lv);
}

/* === ESTRELAS: consome copias iguais === */
const STAR_COST = [1,2,3,5,8];
const STAR_BONUS = 0.25;
function starKey(it){ return it.slot + '|' + (it.bracketId || 'b1') + '|' + (it.tier || 'white'); }
function starCopies(main){
  return (save.inventory || []).filter(i => i !== main && starKey(i) === starKey(main) && !i.stars && !i.enhance
    && !hasGems(i));
}
function addStar(main){
  const cur = main.stars || 0;
  if(cur >= STAR_COST.length) return;
  const need = STAR_COST[cur], copies = starCopies(main);
  if(copies.length < need){ toast('Faltam ' + (need - copies.length) + ' cópia(s)', '#ff6b6b'); return; }
  const used = copies.slice(0, need);
  main.itemLevel = Math.max(getItemMaxEnhance(main), ...used.map(getItemMaxEnhance));
  save.inventory = save.inventory.filter(i => !used.includes(i));
  main.stars = cur + 1;
  if(state.player) recalcPlayerStats();
  persist(); Audio.sfx.forge(); updateHUD(); renderForge();
  festa('★'.repeat(main.stars || 1) + '<br>Estrela!');
  toast('⭐ ' + getItemDisplayName(main), '#ffd740');
}
function renderForgeStars(){
  const list = document.getElementById('forgeStarList');
  if(!list) return;
  const mains = new Map();
  for(const sl of ALL_SLOTS){ const it = save.equipment[sl]; if(it) mains.set(starKey(it), it); }
  const equipped = new Set(mains.keys());
  
  list.innerHTML = mains.size ? '' : '<div style="text-align:center;color:#888;padding:24px">Equipe um item na mochila.</div>';
  for(const it of mains.values()){
    const st = it.stars || 0, max = st >= STAR_COST.length;
    const have = starCopies(it).length, need = max ? 0 : STAR_COST[st];
    const card = document.createElement('div');
    card.style.cssText = 'display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid rgba(245,158,11,.45);border-radius:11px;background:rgba(15,23,42,.88)';
    card.innerHTML = `<div style="flex:none;text-align:center"><div style="width:58px;height:58px;margin:auto">${eqPic(it,58)}</div><div style="font-size:12px;color:#ffd740;white-space:nowrap">${'★'.repeat(st)}${'☆'.repeat(5 - st)}</div></div><div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:800;color:#ffd740">${SLOT_INFO[it.slot].name} • ${getItemDisplayName(it)}</div>
      <div style="font-size:10.5px;color:#cbd5e1">${statsToStr(getItemTotalStats(it))}</div></div>
      <button type="button" class="fuse-btn" ${max || have < need ? 'disabled' : ''}>${max ? 'MAX' : 'Forjar ' + have + '/' + need}</button>`;
    card.querySelector('button').onclick = () => addStar(it);
    list.appendChild(card);
  }
}

/* === DROP DE EQUIPAMENTO (so dos monstros) === */
const EQUIP_DROP = { common:0.02, strong:0.10, boss:0.40 };
const DROP_RANK = {
  common: [88, 10, 1.7, 0.25, 0.04, 0.009, 0.001],
  strong: [78, 17, 4, 0.8, 0.15, 0.04, 0.01],
  boss:   [55, 30, 11, 3, 0.8, 0.18, 0.02],
};
function sorteiaRank(kind){
  let r = Math.random() * 100;
  const t = DROP_RANK[kind];
  for(let i = t.length - 1; i > 0; i--){ if(r < t[i]) return Object.keys(RANKS)[i]; r -= t[i]; }
  return 'b1';
}
// bau da masmorra: 1 equipamento aleatorio, com a mesma tabela de rank dos bichos comuns
function abrirBauForja(){
  const slot = ALL_SLOTS[Math.floor(Math.random() * ALL_SLOTS.length)], bId = sorteiaRank('common');
  const tpl = SHOP_CATALOG.find(i => i.bracketId === bId && i.slot === slot);
  if(!tpl) return null;
  const item = {
    id: 'drop_' + slot + '_' + Date.now() + '_' + Math.floor(Math.random()*1e6),
    name: tpl.name, slot, tier: tpl.tier, bracketId: tpl.bracketId, bracketIdx: tpl.bracketIdx,
    bracketLabel: tpl.bracketLabel, bracketName: tpl.bracketName, itemLevel: Math.max(1, save.level || 1), stars: 0,
    price: { white: 1 + tpl.bracketIdx, green:0, yellow:0, red:0 },
    stats: Object.assign({}, tpl.stats), sockets: {atk:0, def:0, hp:0, spd:0}, dropped: true
  };
  save.inventory.push(item); persist();
  return { slot, bracketId: bId, rank: RANKS[bId], nome: getItemDisplayName(item) };
}
function dropEquip(e){
  if(e.isDuelRival || ['duel','brawl','arena'].includes(state.mode)) return;
  const kind = (e.isBoss || e.isTowerBoss || e.type === 'boss') ? 'boss' : (['orc','demon','puller'].includes(e.type) ? 'strong' : 'common');
  if(Math.random() >= EQUIP_DROP[kind]) return;
  const slot = ALL_SLOTS[Math.floor(Math.random() * ALL_SLOTS.length)];
  const lvl = e.lvl || save.level || 1;
  const bId = sorteiaRank(kind);
  const tpl = SHOP_CATALOG.find(i => i.bracketId === bId && i.slot === slot);
  if(!tpl) return;
  const item = {
    id: 'drop_' + slot + '_' + Date.now() + '_' + Math.floor(Math.random()*1e6),
    name: tpl.name, slot, tier: tpl.tier, bracketId: tpl.bracketId, bracketIdx: tpl.bracketIdx,
    bracketLabel: tpl.bracketLabel, bracketName: tpl.bracketName,
    itemLevel: Math.max(1, lvl), stars: 0,
    price: { white: 1 + tpl.bracketIdx, green:0, yellow:0, red:0 },
    stats: Object.assign({}, tpl.stats), sockets: {atk:0, def:0, hp:0, spd:0}, dropped: true
  };
  save.inventory.push(item);
  floatText(e.x, e.y - 100, '🎁 ' + SLOT_INFO[slot].name, '#ffd740');
  toast('Dropou: ' + getItemDisplayName(item), '#ffd740');
  return getItemDisplayName(item);
}

function getEnhanceTotalCost(item, count){
  const start = Math.max(0, item && item.enhance ? item.enhance : 0);
  const end = Math.min(getItemMaxEnhance(item), start + count);
  let total = 0;
  for(let i = start; i < end; i++) total += getEnhanceGoldCost(item, i);
  return { total, steps: end - start, target: end };
}

function itemSellGoldRefund(item){
  if(!item || !item.enhanceGoldSpent) return 0;
  return Math.floor(item.enhanceGoldSpent * 0.35);
}

function applyItemEnhanceBonus(item, res){
  const enh = item && item.enhance ? Math.min(MAX_ENHANCE_LEVEL, Math.max(0, Math.floor(item.enhance))) : 0;
  if(enh <= 0) return res;
  const pct = enh * 0.015;
  ['dmg','def','mp','hp'].forEach(k => {
    const base = (item.stats && item.stats[k]) ? item.stats[k] : 0;
    if(base > 0){
      const flat = k === 'hp' ? enh * 4 : (k === 'mp' ? enh * 2 : enh);
      res[k] = (res[k] || 0) + Math.round(base * pct + flat);
    }
  });
  return res;
}


function playEnhanceSfx(){
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    if(!window._enhAudioCtx) window._enhAudioCtx = new AC();
    const ctx = window._enhAudioCtx;
    if(ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    // Batida metálica de bigorna
    const o1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(1040, now);
    o1.frequency.exponentialRampToValueAtTime(1560, now + 0.06);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.22, now + 0.01);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    o1.connect(g1); g1.connect(ctx.destination);
    o1.start(now); o1.stop(now + 0.30);
    // Brilho agudo de evolução
    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(1320, now + 0.05);
    o2.frequency.exponentialRampToValueAtTime(2093, now + 0.22);
    g2.gain.setValueAtTime(0.001, now + 0.05);
    g2.gain.linearRampToValueAtTime(0.14, now + 0.08);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    o2.connect(g2); g2.connect(ctx.destination);
    o2.start(now + 0.05); o2.stop(now + 0.40);
  } catch(_e){}
}
window.enhanceItemByKey = enhanceItemByKey;

function enhanceEquipItem(itemRef, count){
  try {
    if(!itemRef || typeof save === 'undefined') return;
    const cur = Math.max(0, itemRef.enhance || 0);
    if(cur >= getItemMaxEnhance(itemRef)){
      toast('Máximo (+' + getItemMaxEnhance(itemRef) + ')!', '#ffd54f');
      return;
    }
    const { total, steps, target } = getEnhanceTotalCost(itemRef, count || 1);
    if(steps <= 0) return;
    const gold = Number(save.gold) || 0;
    if(gold < total){
      toast(`Ouro insuficiente (${total.toLocaleString('pt-BR')})`, '#ff6b6b');
      return;
    }
    save.gold = gold - total;
    itemRef.enhance = target;
    itemRef.enhanceGoldSpent = (itemRef.enhanceGoldSpent || 0) + total;
    if(typeof state !== 'undefined' && state.player && typeof recalcPlayerStats === 'function'){
      recalcPlayerStats();
    }
    if(typeof persist === 'function') persist();
  festa('Evoluiu +' + (itemRef.enhance || 0), '#ff9f1c');
    playEnhanceSfx();
    if(typeof renderForgeEnhance === 'function') renderForgeEnhance(itemRef);
    if(typeof renderEquip === 'function') renderEquip();
    if(typeof updateHUD === 'function') updateHUD();
    const gEl = document.getElementById('forgeGold');
    if(gEl) gEl.textContent = (Number(save.gold) || 0).toLocaleString('pt-BR');
    const gEl2 = document.getElementById('forgeEnhGold');
    if(gEl2) gEl2.textContent = (Number(save.gold) || 0).toLocaleString('pt-BR');
    if(typeof toast === 'function') toast(`${getItemDisplayName(itemRef)}!`, '#4ade80');
  } catch(err) {
    if(typeof toast === 'function') toast('Erro: ' + (err && err.message ? err.message : err), '#ff6b6b');
  }
}

function enhanceItemByKey(kind, key, count){
  let it = null;
  if(kind === 'eq' && save.equipment) it = save.equipment[key];
  else if(kind === 'inv' && Array.isArray(save.inventory)) it = save.inventory[Number(key)];
  if(it) enhanceEquipItem(it, count);
}

function renderForgeEnhance(flashItem){
  const listEl = document.getElementById('forgeEnhanceList');
  const goldEl = document.getElementById('forgeEnhGold');
  const giSrc = document.getElementById('forgeGoldIco');
  const goldIco = giSrc ? giSrc.innerHTML : '';
  const giDst = document.getElementById('forgeEnhGoldIco');
  if(giDst && goldIco) giDst.innerHTML = goldIco;
  if(goldEl && typeof save !== 'undefined'){
    goldEl.textContent = (Number(save.gold) || 0).toLocaleString('pt-BR');
  }
  if(!listEl || typeof save === 'undefined') return;

  const entries = [];
  if(typeof ALL_SLOTS !== 'undefined' && save.equipment){
    ALL_SLOTS.forEach(s => {
      if(save.equipment[s]) entries.push({ key: s, item: save.equipment[s] });
    });
  }

  if(!entries.length){
    listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:12px;padding:18px">Nenhum equipamento equipado.</div>';
    return;
  }

  const gold = Number(save.gold) || 0;
  const icoSm = goldIco
    ? goldIco.replace(/width="[^"]*"/g, 'width="13"').replace(/height="[^"]*"/g, 'height="13"')
    : '';

  listEl.innerHTML = entries.map(e => {
    const it = e.item;
    const enh = Math.max(0, it.enhance || 0);
    const isMax = enh >= getItemMaxEnhance(it);
    const isFlash = flashItem && flashItem === it;
    const nm = getItemDisplayName(it);
    const pic = (typeof equipSprite === 'function')
      ? equipSprite(it.slot, it.tier || 'white', null, it.bracketIdx)
      : '';

    const stNow = getItemTotalStats(it);
    const stNext = isMax ? stNow : getItemTotalStats(Object.assign({}, it, { enhance: enh + 1 }));
    const labels = [
      ['dmg', 'ATQ'],
      ['hp',  'HP'],
      ['def', 'DEF'],
      ['mp',  'MP'],
    ];
    const statChips = labels.map(([k, lbl]) => {
      const v = stNow[k] || 0;
      if(!v && !stNext[k]) return '';
      const d = (stNext[k] || 0) - v;
      const dHtml = d > 0 ? ` <span style="color:#4ade80;font-weight:800">(+${d})</span>` : '';
      return `<span style="background:rgba(30,41,59,0.88);padding:2px 6px;border-radius:6px;font-size:10.5px;color:#cbd5e1">${lbl} <b style="color:${isFlash?'#4ade80':'#fff'}">${v}</b>${dHtml}</span>`;
    }).filter(Boolean).join(' ');

    const cost = getEnhanceGoldCost(it, enh);
    const dis = isMax || gold < cost;
    const bg = dis ? 'rgba(100,116,139,0.3)' : 'linear-gradient(135deg,#f59e0b,#d97706)';
    const col = dis ? '#94a3b8' : '#fff';

    return `<div style="background:rgba(15,23,42,0.88);border:1.5px solid ${isFlash?'#4ade80':'rgba(245,158,11,0.42)'};border-radius:11px;padding:7px 10px;display:flex;align-items:center;gap:10px;transition:border-color .2s">`
      + `<div style="width:44px;height:44px;flex-shrink:0;border-radius:9px;background:rgba(2,6,23,0.8);border:1px solid rgba(148,163,184,0.28);display:flex;align-items:center;justify-content:center;overflow:hidden">${pic}</div>`
      + `<div style="flex:1;min-width:0">`
      + `<div style="font-size:12px;font-weight:800;color:#ffd740;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${nm}</div>`
      + `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${statChips}</div>`
      + `</div>`
      + (isMax
          ? `<div style="font-size:11px;font-weight:900;color:#4ade80;padding:6px 10px">MAX</div>`
          : `<button type="button" data-enh-slot="${e.key}" ${dis?'disabled':''} style="border:none;border-radius:9px;padding:7px 12px;font-size:11.5px;font-weight:800;background:${bg};color:${col};cursor:${dis?'not-allowed':'pointer'};display:flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0;min-width:74px;box-shadow:0 2px 6px rgba(0,0,0,0.35)"><span>Evoluir</span><span style="font-size:10px;display:inline-flex;align-items:center;gap:3px">${icoSm}${cost.toLocaleString('pt-BR')}</span></button>`)
      + `</div>`;
  }).join('');
  listEl.querySelectorAll('[data-enh-slot]').forEach(btn => {
    btn.style.touchAction = 'manipulation';
    btn.style.pointerEvents = btn.disabled ? 'none' : 'auto';
    btn.style.position = 'relative';
    btn.style.zIndex = '5';
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const slot = btn.getAttribute('data-enh-slot');
      if(slot && save && save.equipment && save.equipment[slot]){
        enhanceEquipItem(save.equipment[slot], 1);
      }
    });
  });
}

function getItemTotalStats(item){
  const res = { dmg:0, def:0, mp:0, hp:0, atkSpd:0 };
  if(!item) return res;
  for(const k in res) res[k] = Math.round(((item.stats && item.stats[k]) || 0) * (1 + STAR_BONUS * (item.stars || 0)));
  for(const g of itemGems(item)) if(g) res[ATTR_GEMS[g.t].stat] += getAttrGemBonus(g.t, g.l);
  applyItemEnhanceBonus(item, res);
  for(const k of ['dmg','def','mp','hp']) res[k] *= 2;
  return res;
}
function calcItemPower(item){
  if(!item) return 0;
  const s = getItemTotalStats(item);
  return Math.round(s.dmg * 5 + s.hp * 0.6 + s.def * 3 + s.mp * 1.2 + s.atkSpd * 8);
}
function calcPlayerPower(){
  if(!save.cls) return 0;
  const s = calcPlayerStats(save.cls);
  const b = CLASSES[save.cls] || CLASSES.archer;
  const baseOffset = (b.dmg * 5 + b.hp * 0.6 + b.def * 3 + b.mp * 1.2) - 20;
  return Math.max(20, Math.round((s.dmg * 5 + s.hpMax * 0.6 + s.def * 3 + s.mpMax * 1.2 + s.atkSpd * 8 + ((save.level || 1) - 1) * 15) - baseOffset));
}

function getItemDisplayName(item){
  return getItemBaseName(item) + (item && item.stars ? ' ' + '★'.repeat(item.stars) : '');
}
const RANKS = { b1:'C', b20:'B', b30:'A', b40:'A+', b50:'S', b60:'SS', b70:'SSS' };
function getItemBaseName(item){
  if(!item) return '';
  if(RANKS[item.bracketId] && item.slot){
    const n = getBracketById(item.bracketId).name;
    const base = item.slot === 'weapon' ? getWeaponDisplay(save.cls || 'tank', n).name : SLOT_INFO[item.slot].name + ' ' + n;
    return base + ' [' + RANKS[item.bracketId] + ']' + (item.enhance > 0 ? ` +${item.enhance}` : '');
  }
  const bTag = item.bracketLabel ? ` (${item.bracketLabel})` : '';
  if(item.slot === 'weapon'){
    const tName = (TIERS[item.tier] || TIERS.white).name;
    const bName = item.bracketName ? `${item.bracketName} ` : '';
    const _wv = getBracketVisual(item.bracketId);
    return getWeaponDisplay(save.cls || 'tank', `${bName}${_wv.colorName}`).name + bTag + (item.enhance > 0 ? ` +${item.enhance}` : '');
  }
  return item.name + (item.bracketLabel && !item.name.includes('Nv.') ? bTag : '') + (item.enhance > 0 ? ` +${item.enhance}` : '');
}


const BRACKET_VISUALS = {
  b1:  { colorName:'Branco',   color:'#3ddc6f', colorLight:'#a8ffc8', colorDark:'#157a3a', badge:'◆' },
  b20: { colorName:'Preto',    color:'#38a8ff', colorLight:'#bae6fd', colorDark:'#0369a1', badge:'◈' },
  b30: { colorName:'Azul',     color:'#b060ff', colorLight:'#e9c4ff', colorDark:'#5a189a', badge:'✦' },
  b40: { colorName:'Verde',    color:'#c77dff', colorLight:'#f3e8ff', colorDark:'#4c1d95', badge:'❖' },
  b50: { colorName:'Roxo',     color:'#ffd23a', colorLight:'#ffffa8', colorDark:'#9a7500', badge:'✧' },
  b60: { colorName:'Roxo',     color:'#ff8b2b', colorLight:'#ffc088', colorDark:'#9a3f00', badge:'❂' },
  b70: { colorName:'Amarelo',  color:'#ff3b4f', colorLight:'#ffb3ba', colorDark:'#8a0000', badge:'♛' },
  b80: { colorName:'Vermelho', color:'#ff4444', colorLight:'#ffaaaa', colorDark:'#8a0000', badge:'✪' }
};
function getBracketVisual(bId){
  return BRACKET_VISUALS[bId] || BRACKET_VISUALS.b80;
}


function buildTierClassEquipSVG(slot, cls, bId, size){
  const _imgSz = Math.max(Number(size) || 34, 44);
  const _safeB = String(bId || "b1").replace(/[^a-z0-9_]/gi, "");
  const _safeC = String(cls || "archer").replace(/[^a-z0-9_]/gi, "");
  const _safeS = String(slot || "weapon").replace(/[^a-z0-9_]/gi, "");
  const _ART = { b1:'b20', b20:'b30', b30:'b40', b40:'b40', b50:'b50', b60:'b60', b70:'b70' }[_safeB] || 'b70';
  // os arquivos b60 estao com os nomes trocados
  const _S60 = { weapon:'ring', armor:'weapon', helmet:'armor', necklace:'helmet', ornament:'necklace', ring:'ornament' };
  const _file = (_ART === 'b60' && !(_safeS === 'weapon' && _safeC !== 'archer')) ? _S60[_safeS] : _safeS;
  const _imgPath = (_safeS === "weapon" && _safeC !== "archer") ? ("assets/equip/" + _ART + "_" + _safeC + "_weapon.webp") : ("assets/equip/" + _ART + "_" + _file + ".webp");
  return "<img class=\"rk rk-" + (RANKS[_safeB] || 'C').replace('+', 'p') + "\" src=\"" + _imgPath + "\" alt=\"\" decoding=\"async\" style=\"width:" + _imgSz + "px;height:" + _imgSz + "px;object-fit:contain;display:block;\">";
}
const SLOT_SHARE = {
  weapon:   { dmg:.60, atkSpd:.40 },
  armor:    { def:.60, hp:.10 },
  helmet:   { def:.40, hp:.25 },
  necklace: { hp:.40, mp:.50 },
  ornament: { dmg:.30, mp:.25, atkSpd:.20 },
  ring:     { hp:.25, dmg:.10, mp:.25, atkSpd:.40 },
};
function slotStats(total, slot){
  const out = {};
  for(const k in total) out[k] = Math.round(total[k] * 6 * ((SLOT_SHARE[slot] || {})[k] || 0));
  return out;
}
function makeShopItem(bracket, tier, slot){
  const _vis0 = getBracketVisual(bracket && bracket.id);
  const tierData = { ...TIERS.red, name: _vis0.colorName, color: _vis0.color, colorLight: _vis0.colorLight, colorDark: _vis0.colorDark, badge: _vis0.badge };
  const baseStats = TIER_STATS.red;
  const _bVis = getBracketVisual(bracket && bracket.id);
  const stats = slotStats({
    dmg: Math.round(baseStats.dmg * bracket.mult),
    def: Math.round(baseStats.def * bracket.mult),
    mp: Math.round(baseStats.mp * bracket.mult),
    hp: Math.round(baseStats.hp * bracket.mult),
    atkSpd: Math.round(baseStats.atkSpd + bracket.idx * 4)
  }, slot);
  const baseP = GEM_COSTS[tier][slot];
  const yellowMult = bracket.idx >= 4 ? bracket.costMult * (1 + (bracket.idx - 3) * 0.65) : bracket.costMult;
  let redCost = 0;
  if(baseP.red){
    if(bracket.idx === 4) redCost = Math.round(baseP.red * 6.5);
    else if(bracket.idx === 5) redCost = Math.round(baseP.red * 10);
    else if(bracket.idx >= 6) redCost = Math.round(baseP.red * 14);
    else redCost = Math.round(baseP.red + (bracket.idx >= 2 ? bracket.idx - 1 : 0));
  }
  const price = {
    white: Math.round((baseP.white || 0) * bracket.costMult),
    green: Math.round((baseP.green || 0) * bracket.costMult),
    yellow: Math.round((baseP.yellow || 0) * yellowMult),
    red: redCost
  };
  if(tier === 'white'){
    if(bracket.idx === 3){ price.green = Math.max(price.green, 2); price.yellow = Math.max(price.yellow, 1); }
    else if(bracket.idx === 4){ price.green = Math.max(price.green, 4); price.yellow = Math.max(price.yellow, 1); price.red = Math.max(price.red, 1); }
    else if(bracket.idx === 5){ price.green = Math.max(price.green, 6); price.yellow = Math.max(price.yellow, 2); price.red = Math.max(price.red, 1); }
    else if(bracket.idx >= 6){ price.green = Math.max(price.green, 9); price.yellow = Math.max(price.yellow, 3); price.red = Math.max(price.red, 2); }
  } else if(tier === 'yellow' && bracket.idx >= 4){
    price.red = Math.max(price.red, bracket.idx - 2);
  } else if(tier === 'purple' && bracket.idx >= 4){
    price.red = Math.max(price.red, (bracket.idx - 2) * 2);
  }
  price.white = (price.white || 0) * 2;
  price.green = (price.green || 0) * 2;
  price.yellow = (price.yellow || 0) * 2;
  price.red = (price.red || 0) * 2;
  const fixedNames = {
    weapon: `Arma ${bracket.name} ${tierData.name}`,
    armor: `Peitoral ${bracket.name} ${tierData.name}`,
    ornament: `Ornamento ${bracket.name} ${tierData.name}`,
    helmet: `Capacete ${bracket.name} ${tierData.name}`,
    necklace: `Colar ${bracket.name} ${tierData.name}`,
    ring: `Anel ${bracket.name} ${tierData.name}`
  };
  return {
    id: `shop_${bracket.id}_${tier}_${slot}`,
    bracketId: bracket.id, bracketIdx: bracket.idx, bracketLabel: bracket.label, bracketName: bracket.name,
    tier, slot, name: fixedNames[slot], stats, price, levelMin: bracket.levelMin, fromShop: true,
    sockets:{atk:0,def:0,hp:0,spd:0}
  };
}
function buildShopCatalog(){
  const catalog = [];
  for(const bracket of LEVEL_BRACKETS){
    for(const tier of TIER_ORDER){
      for(const slot of ALL_SLOTS){
        catalog.push(makeShopItem(bracket, tier, slot));
      }
    }
  }
  return catalog;
}
const SHOP_CATALOG = buildShopCatalog();

function canAffordGems(price){ return save.gems.white >= (price.white||0) && save.gems.green >= (price.green||0) && save.gems.yellow >= (price.yellow||0) && save.gems.red >= (price.red||0); }
function payGems(price){ save.gems.white -= (price.white||0); save.gems.green -= (price.green||0); save.gems.yellow -= (price.yellow||0); save.gems.red -= (price.red||0); }

function rollGemDrop(type){
  const _rawDrop = ENEMY_TYPES[type].stoneDrop; const _dMult = (typeof state !== 'undefined' && state.mode === 'campaign') ? 0.5 : 1; const cfg = _rawDrop ? { white: _rawDrop.white * _dMult, green: _rawDrop.green * _dMult, yellow: _rawDrop.yellow * _dMult, red: _rawDrop.red * _dMult } : _rawDrop;
  const d = {white:0, green:0, yellow:0, red:0};
  if(type === 'boss'){
    d.white = Math.random() < 0.25 ? 1 : 0;
    if(Math.random() < cfg.g * 0.15) d.green = 1;
    if(Math.random() < cfg.y * 0.25) d.yellow = 1;
    if(Math.random() < cfg.r * 0.18) d.red = 1;
    return d;
  }
  if(Math.random() < cfg.w * 0.10) d.white = 1;
  if(cfg.g > 0 && Math.random() < cfg.g * 0.08) d.green = 1;
  if(cfg.y > 0 && Math.random() < cfg.y * 0.15) d.yellow = 1;
  if(cfg.r > 0 && Math.random() < cfg.r * 0.10) d.red = 1;
  return d;
}
function rollAttrGemDrop(type){
  const chance = (ENEMY_TYPES[type].gemChance || 0.03) * 0.20;
  if(Math.random() < chance){
    return [ATTR_GEM_ORDER[Math.floor(Math.random()*ATTR_GEM_ORDER.length)]];
  }
  return [];
}
function addAttrGem(type, level, amount){
  if(!save.attrGems[type]) save.attrGems[type] = {};
  save.attrGems[type][level] = (save.attrGems[type][level] || 0) + amount;
}
function addGems(d){ save.gems.white += d.white || 0; save.gems.green += d.green || 0; save.gems.yellow += d.yellow || 0; save.gems.red += d.red || 0; }
function stoneDiamond(color, size=14){
  const ok = (color === "white" || color === "green" || color === "yellow" || color === "red") ? color : "white";
  const sz = Math.max(Number(size) || 14, 15);
  return `<img class="stone-dia" src="assets/ui/stone_${ok}.webp" alt="" width="${sz}" height="${sz}" decoding="async" style="width:${sz}px;height:${sz}px;object-fit:contain;vertical-align:-3px;display:inline-block;flex-shrink:0;">`;
}
function gemSummary(d){ const parts = []; if(d.white) parts.push(d.white + '♦B'); if(d.green) parts.push(d.green + '♦V'); if(d.yellow) parts.push(d.yellow + '♦A'); if(d.red) parts.push(d.red + '♦R'); return parts.join(' '); }
function gemSummaryHtml(d){ const parts = []; if(d.white) parts.push(d.white + stoneDiamond('white',13)); if(d.green) parts.push(d.green + stoneDiamond('green',13)); if(d.yellow) parts.push(d.yellow + stoneDiamond('yellow',13)); if(d.red) parts.push(d.red + stoneDiamond('red',13)); return parts.join(' '); }
function getEquipBonus(){
  const b = {dmg:0, hp:0, mp:0, def:0, atkSpd:0};
  for(const s of ALL_SLOTS){
    const it = save.equipment[s];
    if(!it) continue;
    const tot = getItemTotalStats(it);
    b.dmg += tot.dmg; b.hp += tot.hp; b.def += tot.def; b.mp += tot.mp; b.atkSpd += tot.atkSpd;
  }
  return b;
}
function itemSellGems(item){ if(!item) return {white:0,green:0,yellow:0,red:0}; const p = item.price || (GEM_COSTS[item.tier || 'white'] || GEM_COSTS.white)[item.slot] || {white:2}; return { white: Math.floor((p.white||0) * 0.5), green: Math.floor((p.green||0) * 0.5), yellow: Math.floor((p.yellow||0) * 0.5), red: Math.floor((p.red||0) * 0.5) }; }

/* ESTADO */
const state = {
  player:null, enemies:[], projectiles:[], enemyProjectiles:[], particles:[], damageNums:[], fx:[], floatingTexts:[], traps:[],
  ambientParticles: [],
  camera:{x:0,y:0,shake:0}, input:{joy:{x:0,y:0}}, keys:{}, time:0, lastT:0,
  phase:1, transitioning:false, phaseInProgress:false, gameStarted:false, gameOver:false,
  tierFilter: 'white', bracketFilter: 'b1', worldSeed: Math.random() * 1000,
  mode: 'campaign', dailyBossTimer: 60, dailyBossDamage: 0, dailyBossMaxHp: 100000,
  ghosts: [], aim: null, brawlStreak: 0, brawlMultiKill: 0, brawlLastKillTime: 0, brawlTotalKills: 0, arenaBlueKills: 0, arenaRedKills: 0
};
function modaPctArma(s){ return !s || !s.statBonus ? 0 : (s.price >= 3500 ? 0.10 : 0.06); }
function modaPctAsa(w){ return !w ? 0 : (w.epic ? 0.12 : 0.08); }
function modaBonus(pct){
  const c = CLASSES[save.cls] || CLASSES.archer, lvl = save.level || 1, eq = getEquipBonus();
  // Poder fixo da moda (soma com a porcentagem)
  const fixo = pct >= 0.12 ? 1200 : pct >= 0.10 ? 1000 : pct >= 0.08 ? 600 : pct > 0 ? 500 : 0;
  return { dmg: Math.round((c.dmg * playerScaleDamage(lvl) + eq.dmg) * pct + fixo * 0.1), hp: Math.round((c.hp * playerScaleFactor(lvl) + eq.hp) * pct + fixo * 0.35 / 0.6), def: Math.round((c.def + (lvl-1) * 0.5 + eq.def) * pct + fixo * 0.05), atkSpd: 0 };
}
function getOwnedSkinsBonus(){
  const s = SKINS[save.equippedSkin];
  return modaBonus(s && (!s.cls || s.cls === save.cls) ? modaPctArma(s) : 0);
}
function getOwnedMountsBonus(){
  const tot = { dmg:0, hp:0, def:0 };
  if(typeof save === 'undefined' || !save || (save.level || 1) < MOUNT_UNLOCK_LEVEL) return tot;
  const owned = Array.isArray(save.ownedMounts) ? [...new Set(save.ownedMounts)] : [];
  for(const k of owned){
    const mt = MOUNTS[k];
    if(mt && mt.statBonus){
      tot.dmg += mt.statBonus.dmg || 0;
      tot.hp += mt.statBonus.hp || 0;
      tot.def += mt.statBonus.def || 0;
    }
  }
  return tot;
}
function getOwnedWingsBonus(){
  const w = WINGS[save.equippedWing];
  return modaBonus(w && (!w.cls || w.cls === save.cls) ? modaPctAsa(w) : 0);
}
function comprasModa(){
  const m = new Set((save.ownedSkins || []).filter(k => SKINS[k] && SKINS[k].statBonus));
  const a = new Set((save.ownedWings || []).filter(k => WINGS[k]));
  return m.size + a.size;
}
function calcPlayerStats(cls){
  const base = CLASSES[cls] || CLASSES.archer, lvl = save.level, eq = getEquipBonus();
  const mt = getActiveMount();
  const mb = getOwnedMountsBonus();
  const sb = getOwnedSkinsBonus();
  const wb = getOwnedWingsBonus();
  const atkSpd = (eq.atkSpd || 0) + (sb.atkSpd || 0) + (wb.atkSpd || 0);
  const k = 1 + 0.12 * comprasModa(); // +12% por moda/asa comprada
  return {
    hpMax: Math.round((base.hp * playerScaleFactor(lvl) + eq.hp + mb.hp + sb.hp + wb.hp) * k),
    mpMax: Math.round(base.mp * playerScaleFactor(lvl) + eq.mp),
    dmg: (base.dmg * playerScaleDamage(lvl) + eq.dmg + mb.dmg + sb.dmg + wb.dmg) * k,
    def: (base.def + (lvl-1)*0.5 + eq.def + mb.def + sb.def + wb.def) * k,
    atkSpd,
    range: base.range, speed: Math.round(base.speed * (1 + (mt ? mt.speedBonus : 0))),
    atkCd: Math.max(0.10, base.atkCd / (1 + atkSpd / 100))
  };
}
function createPlayer(cls){
  const s = calcPlayerStats(cls);
  return {
    cls, isPlayer:true, x:0, y:0, vx:0, vy:0, r:20,
    hp:s.hpMax, maxHp:s.hpMax, mp:s.mpMax, maxMp:s.mpMax,
    dmg:s.dmg, def:s.def, atkSpd:s.atkSpd, range:s.range, speed:s.speed, atkCd:s.atkCd,
    atkTimer:0, facing:0, walkAnim:0, cooldowns:{}, buffs:{dmg:0,shield:0},
    hitFlash:0, stun:0, color:getPlayerColor(cls),
    dashCd:0, dashing:0, dashVx:0, dashVy:0, manualAtkCd:0, atkAnim:0
  };
}
function recalcPlayerStats(){
  if(!state.player) return;
  const s = calcPlayerStats(state.player.cls);
  const ratioHp = state.player.maxHp ? state.player.hp / state.player.maxHp : 1;
  const ratioMp = state.player.maxMp ? state.player.mp / state.player.maxMp : 1;
  state.player.maxHp = s.hpMax; state.player.maxMp = s.mpMax;
  state.player.dmg = s.dmg; state.player.def = s.def; state.player.atkSpd = s.atkSpd;
  state.player.range = s.range; state.player.speed = s.speed; state.player.atkCd = s.atkCd;
  state.player.hp = Math.min(state.player.maxHp, Math.round(s.hpMax * ratioHp));
  state.player.mp = Math.min(state.player.maxMp, Math.round(s.mpMax * ratioMp));
  updateHUD();
  if(typeof scheduleOnlineRankSync === 'function') scheduleOnlineRankSync();
}
const FORCA_EXP = 0.7; // maior = inimigos mais duros para jogador forte
function forcaExtra(rec){ return Math.max(1, Math.pow(calcPlayerPower() / rec, FORCA_EXP)); }
function createEnemy(type, x, y, phase){
  const t = ENEMY_TYPES[type];
  const pLvl = (typeof save !== 'undefined' && save.level) ? save.level : 1;
  const lv40Hp = pLvl >= 40 ? (1 + (pLvl - 39) * 0.06) : 1;
  const lv40Dmg = pLvl >= 40 ? (1 + (pLvl - 39) * 0.045) : 1;
  const lv40Spd = pLvl >= 40 ? Math.min(1.65, 1.30 + (pLvl - 40) * 0.01) : 1;
  let hp = Math.round(t.hp * phaseHpScale(phase) * lv40Hp);
  if(type === 'boss') hp = Math.round(hp * 0.78);
  let dmg = t.dmg * phaseDmgScale(phase) * lv40Dmg;
  if(type === 'boss' && phase >= 10) dmg *= 2;
  if(state.mode === 'campaign'){
    const ex = forcaExtra(5000 * phaseHpScale(phase));
    if(ex > 1){
      const s = calcPlayerStats(save.cls);
      hp = Math.round(hp * ex);
      dmg = Math.max(dmg, s.hpMax * (type === 'boss' ? 0.04 : 0.015) * (50 + s.def) / 50);
    }
  }
  let atkCooldown = t.atkCd || 2.0;
  let projSpeed = t.projSpeed || 0;
  if(t.ranged){
    if(type === 'boss'){
      if(phase >= 40) atkCooldown = Math.max(1.6, atkCooldown * 0.68);
    } else {
      if(phase >= 40){ atkCooldown = Math.max(0.85, atkCooldown * 0.52); projSpeed = Math.round(projSpeed * 1.32); }
      else if(phase >= 20){ atkCooldown = Math.max(1.05, atkCooldown * 0.70); projSpeed = Math.round(projSpeed * 1.18); }
    }
  }
  x = Math.max(MAP_BOUNDS.minX + 80, Math.min(MAP_BOUNDS.maxX - 80, x));
  y = Math.max(MAP_BOUNDS.minY + 80, Math.min(MAP_BOUNDS.maxY - 80, y));
  let bossSpec = null;
  let displayName = t.name;
  let walkStyle = t.ranged ? 'strafe' : 'charge';
  let homingTurnRate = (state.mode === 'campaign' && t.ranged) ? 0.42 : 0;
  if (type === 'boss') {
    const bossIdx = ((Math.max(1, Math.floor(phase / 5)) - 1) % CAMPAIGN_BOSS_LIST.length);
    bossSpec = CAMPAIGN_BOSS_LIST[bossIdx];
    displayName = bossSpec.name;
    walkStyle = bossSpec.walk;
    homingTurnRate = bossSpec.homing ? Math.min(0.68, bossSpec.homing * 0.32) : 0;
  }
  return { type, x, y, r:t.r, hp, maxHp:hp, dmg, speed:Math.round(t.speed * lv40Spd), xp:Math.max(1, Math.round(t.xp * 0.28 * (1 + (phase-1)*0.06))), color:t.color, body:t.body, accent:t.accent, name:displayName, atkCd:0, hitFlash:0, stun:0, slow:0, summonCd:8, specialCd:4.5, atkCount:0, walkAnim:0, facing:0, ranged: !!t.ranged, isPuller: !!t.isPuller, atkRange: t.atkRange || 0, atkCooldown, projSpeed, projDmgRatio: t.projDmgRatio || 0, projColor: t.projColor || '#ff4444', bossSpec, walkStyle, homingTurnRate };
}

/* UTILS */
const rand = (a,b) => a + Math.random()*(b-a);
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
function festa(texto, cor = '#ffd54f'){
  const d = document.createElement('div'); d.className = 't-festa'; d.style.setProperty('--c', cor);
  d.innerHTML = '<b>' + texto + '</b>' + Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.283, r = 90 + Math.random() * 130; return `<i style="--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px"></i>`; }).join('');
  document.body.appendChild(d); setTimeout(() => d.remove(), 1200);
  try { Audio.sfx.phaseComplete(); navigator.vibrate?.(40); } catch(e) {}
}
function toast(m, color){ const el = document.getElementById('toast'); el.innerHTML = m; el.style.color = color || '#fff'; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(()=>{ el.classList.remove('show'); el.style.color = '#fff'; }, 2500); }
function showWave(t){ const el = document.getElementById('wave'); el.textContent = t; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 1800); }
function flashScreen(){ const el = document.getElementById('wave-flash'); el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 200); }
function particle(x, y, color, count=1, speed=80, life=0.5){ for(let i=0;i<count;i++){ const a = rand(0, Math.PI*2), s = rand(speed*0.5, speed); state.particles.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, color, life, maxLife:life, r:rand(1.5,3.5)}); } }
function damageNum(x, y, val, color='#fff'){ state.damageNums.push({x, y, vy:-60, life:0.9, val, color}); }
function floatText(x, y, text, color='#fff'){ state.floatingTexts.push({x, y, life:1.2, text, color, vy:-30}); }
function pointToSegmentDist(p, x1, y1, x2, y2){ const dx = x2-x1, dy = y2-y1, len2 = dx*dx + dy*dy; if(len2 === 0) return Math.hypot(p.x-x1, p.y-y1); let t = ((p.x-x1)*dx + (p.y-y1)*dy) / len2; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - (x1+t*dx), p.y - (y1+t*dy)); }
function clampToMap(x, y, r){ r = r || 0; return { x: Math.max(MAP_BOUNDS.minX + r, Math.min(MAP_BOUNDS.maxX - r, x)), y: Math.max(MAP_BOUNDS.minY + r, Math.min(MAP_BOUNDS.maxY - r, y)) }; }
function _parseRGB(col){
  if(!col || typeof col !== 'string') return [128,128,128];
  const s = col.trim();
  if(s.startsWith('rgb')){
    const m = s.match(/\d+(\.\d+)?/g);
    if(m && m.length >= 3) return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  let c = s.replace('#', '');
  if(c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
  const r = parseInt(c.substr(0,2), 16), g = parseInt(c.substr(2,2), 16), b = parseInt(c.substr(4,2), 16);
  return [Number.isFinite(r)?r:128, Number.isFinite(g)?g:128, Number.isFinite(b)?b:128];
}
function lightenColor(hex, amt){ const [r,g,b] = _parseRGB(hex); return `rgb(${Math.min(255,Math.round(r+amt))},${Math.min(255,Math.round(g+amt))},${Math.min(255,Math.round(b+amt))})`; }
function darkenColor(hex, amt){ const [r,g,b] = _parseRGB(hex); return `rgb(${Math.max(0,Math.round(r-amt))},${Math.max(0,Math.round(g-amt))},${Math.max(0,Math.round(b-amt))})`; }

/* COMBATE */
function applyDefense(dmg, def){ return dmg * 50 / (50 + def); }
function calcTowerBossHitDmg(rawDmg, target, floor, hpPct){
  if(state.mode === 'dungeon'){
    const base = state.dungeonDiff === 'epic' ? 0.7 : 0.4;
    const pct = Math.min(0.45, (hpPct || 0.24) * base * (1 + ((state.dungeonWave || 1) - 1) * 0.04));
    const d = (target.hpMax || target.maxHp || 1000) * pct;
    return target.buffs && target.buffs.shield > 0 ? d * 0.55 : d;
  }
  let dmg = rawDmg * 250 / (250 + (target.def || 0) * 0.18);
  const floorScale = 1 + Math.max(0, (floor || 1) - 1) * 0.25;
  const pctFloor = (target.hpMax || 1000) * (hpPct || 0.24) * floorScale;
  dmg = Math.max(dmg, pctFloor);
  if(target.buffs && target.buffs.shield > 0) dmg *= 0.55;
  return dmg;
}
function isWarriorImmune(ent){
  return Boolean(ent && ent.buffs && ent.buffs.warriorShield > 0);
}
function floatWarriorImmune(ent){
  if(!ent) return;
  const nowMs = performance.now();
  if(!ent._lastImmuneFloat || nowMs - ent._lastImmuneFloat > 450){
    ent._lastImmuneFloat = nowMs;
    floatText(ent.x, ent.y - 28, '🛡️ IMUNE', '#fde047');
  }
}
function dealDamage(target, amount, killer){
  if(killer && killer.netRemote) return;
  if(target && target._escudoAte > performance.now()) return;
  if(target.hp <= 0) return;
  if(target.dashing > 0) return;
  if(target.isDuelRival && window._epicosReal && window._epicosReal(state)) return; // vida vem do aparelho dele
  if(target.buffs && target.buffs.warriorShield > 0){
    const nowMs = performance.now();
    if(!target._lastImmuneFloat || nowMs - target._lastImmuneFloat > 450){
      target._lastImmuneFloat = nowMs;
      floatText(target.x, target.y - 28, '🛡️ IMUNE', '#fde047');
    }
    return;
  }
  if(state.mode === 'brawl'){
    const killerTeam = (!killer || killer.isPlayer) ? 'blue' : (killer.team || 'red');
    const targetTeam = target.isPlayer ? 'blue' : (target.team || 'red');
    if(killerTeam === targetTeam) return;
  }
  if(state.mode === 'sanctuary' && target.isSanctuaryMob && target.sancZone && state.player){
    if(Math.hypot(state.player.x - target.sancZone.x, state.player.y - target.sancZone.y) > target.sancZone.r) return;
  }
  if(state.mode === 'dungeon'){
    const killerIsFriendly = !killer || killer.isPlayer || killer.isDungeonAlly;
    const targetIsFriendly = target.isPlayer || target.isDungeonAlly;
    if(killerIsFriendly && targetIsFriendly) return;
  }
  const actual = target.def ? applyDefense(amount, target.def) : amount;
  if(target.isDungeonBoss && state.mode === 'dungeon'){
    const aliados = state.enemies.filter(e => e.isDungeonAlly).length;
    const div = forcaExtra(getDungeonBossStats(state.dungeonDiff, state.dungeonWave).recPower) * (1 + 0.7 * aliados)
      * (state.dungeonDiff === 'epic' ? 1.3 : 1) * (1 + 0.02 * ((state.dungeonWave || 1) - 1));
    target.hp = Math.max(1, target.hp - actual / div);
    target.hitFlash = 0.12;
    if(!killer || killer.isPlayer){
      state.dungeonPendingDamage = (state.dungeonPendingDamage || 0) + actual / div;
    }
    damageNum(target.x + rand(-16,16), target.y - 32, Math.round(actual), '#ffd54f');
    particle(target.x, target.y, '#ff5252', 6, 110, 0.35);
    if(typeof flushDungeonSync === 'function') flushDungeonSync();
    return;
  }
  if(target.isDailyBoss){
    state.dailyBossDamage = Math.min(state.dailyBossMaxHp, state.dailyBossDamage + actual);
    target.hp = Math.max(0, state.dailyBossMaxHp - state.dailyBossDamage);
    target.hitFlash = 0.12;
    damageNum(target.x + rand(-16,16), target.y - 32, Math.round(actual), '#ffd54f');
    particle(target.x, target.y, '#ff5252', 6, 110, 0.35);
    Audio.sfx.hit();
    if(state.dailyBossDamage >= state.dailyBossMaxHp) finishDailyBoss();
    return;
  }
  target.hp -= actual; target.hitFlash = 0.15;
  damageNum(target.x + rand(-10,10), target.y - 20, Math.round(actual), target.isPlayer ? '#ff9999' : '#fff');
  particle(target.x, target.y, target.color, 5, 100, 0.4);
  if(target.isPlayer){ Audio.sfx.playerHurt(); } else if(!killer || killer.isPlayer){ Audio.sfx.hit(); }
  if(target.hp <= 0) killEntity(target, killer);
}
function processLevelUps(){
  let leveled = 0;
  while(save.level < MAX_PLAYER_LEVEL){
    const need = xpNeeded(save.level);
    if(save.xp >= need){ save.xp -= need; save.level++; leveled++; } else break;
  }
  if(leveled > 0 && state.player){
    const st = calcPlayerStats(state.player.cls);
    state.player.maxHp = st.hpMax; state.player.hp = st.hpMax;
    state.player.maxMp = st.mpMax; state.player.mp = st.mpMax;
    state.player.dmg = st.dmg; state.player.def = st.def; state.player.atkCd = st.atkCd; state.player.atkSpd = st.atkSpd; state.player.speed = st.speed;
    floatText(state.player.x, state.player.y - 40, 'NÍVEL ' + save.level + '!', '#ffd700');
    toast('Subiu para Lv ' + save.level);
    Audio.sfx.levelUp();
    updateHUD();
    if(window._lvlPersistT) clearTimeout(window._lvlPersistT);
    window._lvlPersistT = setTimeout(() => { window._lvlPersistT = null; try { persist(); } catch(_){} }, 700);
  }
}
function killEntity(e, killer){
  if(e.netRemote){ e.hp = Math.max(1, e.hp); return; }
  particle(e.x, e.y, e.color || '#ffd740', 22, 200, 0.75);
  if(e.isPlayer){ playerDeath(); return; }
  if(e.isBrawlHero && state.mode === 'brawl'){
    const killerIsPlayer = !killer || killer.isPlayer;
    const deadTeam = e.team || 'red';
    state.enemies = state.enemies.filter(en => en !== e);
    if(deadTeam === 'red') state.arenaBlueKills = (state.arenaBlueKills || 0) + 1;
    else state.arenaRedKills = (state.arenaRedKills || 0) + 1;

    if(killerIsPlayer && deadTeam === 'red'){
      save.duelWins = (save.duelWins || 0) + 1;
      save.gold += 35;
      if(state.player && state.player.hp > 0){
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.maxHp * 0.2);
      }
      triggerMLKillEffect(e.name || 'Rival');
      updateHUD();
      persist();
      syncOnlineProfile();
    } else {
      const kName = killer ? (killer.name || 'Aliado') : 'Aliado';
      toast(`⚔️ ${kName} eliminou ${e.name || 'Rival'}!`, deadTeam === 'red' ? '#38bdf8' : '#f87171');
    }
    const { blueAlive, redAlive } = getArena3v3AliveCounts();
    if(redAlive <= 0){ finishArena3v3('blue'); }
    else if(blueAlive <= 0){ finishArena3v3('red'); }
    return;
  }
  Audio.sfx.enemyDeath();
  ensureWeeklyEvent();
  save.totalKills = (save.totalKills || 0) + 1;
  save.weeklyKills = (save.weeklyKills || 0) + 1;
  if(save.clanId){
    const _td = getTodayStr();
    if(save.clanDailyDate !== _td){ save.clanDailyDate = _td; save.clanDailyKills = 0; }
    save.clanDailyKills = (save.clanDailyKills || 0) + 1;
    save.clanCoins = (save.clanCoins || 0) + 1;
    save.clanTotalCoinsEarned = Math.max(save.clanTotalCoinsEarned || 0, (save.clanCoins || 0) - 1) + 1;
    floatText(e.x, e.y - 84, '+1 🛡️ Moeda do Clã', '#fbbf24');
  }
  if(Math.random() < 0.55) save.gold += Math.max(1, Math.round(rand(1, 2) * (1 + (save.level - 1) * 0.06)));
  save.xp += Math.round(e.xp * 3);
  damageNum(e.x, e.y - 30, '+'+e.xp+' XP', '#ffd700');

  const gems = rollGemDrop(e.type); addGems(gems);
  const stoneStr = gemSummary(gems);
  if(stoneStr) floatText(e.x, e.y - 50, '🪨 ' + stoneStr, '#fff');
  if(gems.red > 0) toast(stoneDiamond('red',14) + ' Pedra Vermelha Rara!', '#ff4444');

  dropEquip(e);

  const attrDrops = rollAttrGemDrop(e.type);
  if(attrDrops.length > 0){
    for(const gType of attrDrops){
      addAttrGem(gType, 1, 1);
      const info = ATTR_GEMS[gType];
      floatText(e.x + rand(-15,15), e.y - 68, `✦ Gema ${info.short} Nv.1`, info.color);
      toast(`Dropou ${info.icon} ${info.name} Nv.1!`, info.color);
    }
  }

  if(state.player && state.player.hp > 0){ state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.maxHp * 0.015); }
  processLevelUps();
  updateHUD();
  persist();
  state.enemies = state.enemies.filter(en => en !== e);
  if(e.isTowerBoss && state.mode === 'tower'){
    finishTowerFloor(e.towerFloor || (save.towerFloor || 1));
  }
  if(e.isDuelRival && state.mode === 'duel'){
    finishOnlineDuel(e.rivalData);
  }
  if(e.isSanctuaryMob && state.mode === 'sanctuary'){
    handleSanctuaryMobKill(e);
  }
}
function getArena3v3AliveCounts(){
  const blueAllies = state.enemies.filter(en => en.hp > 0 && en.isBrawlHero && en.team === 'blue').length;
  const bluePlayer = (state.player && state.player.hp > 0) ? 1 : 0;
  const redAlive = state.enemies.filter(en => en.hp > 0 && en.isBrawlHero && en.team === 'red').length;
  return { blueAlive: blueAllies + bluePlayer, redAlive };
}
window.voltarParaSala = async function(){
  closeModal('duelResultModal');
  stopArenaResultPoll();
  stopArenaReadySync();
  const roomId = state.arenaRoomId || (currentArenaRoom && currentArenaRoom.id) || '';
  try{ returnToLobbyFromDeath(); }catch(err){ console.warn(err); }
  let room = null;
  if(roomId){
    try {
      const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/join', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, player: getMyOnlineProfile() })
      }, 3000);
      if(res && res.ok) room = res.room;
    } catch(e){}
  }
  if(!room){
    currentArenaRoom = null;
    toast('A sala anterior expirou. Criei uma nova.', '#fbbf24');
    await openArenaRoom();
    return;
  }
  currentArenaRoom = room;
  window.EpicosQueue?.set3v3();
  openModal('arenaRoomModal');
  renderArenaRoomUI();
  if(arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
  arenaRoomPollTimer = setInterval(pollArenaRoomState, 800);
};
// mantém a sala viva no servidor durante a partida
setInterval(() => {
  if(currentArenaRoom && state.gameStarted && state.mode === 'brawl')
    fetchJsonTimeout(ARENA_API_URL + '/online/arena/room/' + encodeURIComponent(currentArenaRoom.id), {}, 2500).catch(() => {});
}, 20000);

function finishArena3v3(winnerTeam){
  if(state.transitioning) return;
  state.transitioning = true;
  state.arenaSpectating = false;
  document.getElementById('game').classList.remove('spectating');
  document.getElementById('stun-vignette').classList.remove('show');
  if(winnerTeam === 'blue'){
    Audio.sfx.phaseComplete();
    save.duelWins = (save.duelWins || 0) + 1;
    save.gold = (save.gold || 0) + 100;
    persist();
    syncOnlineProfile();
    updateHUD();
    showWave('🏆 VITÓRIA DO TIME AZUL!');
  } else {
    Audio.sfx.gameOver();
    persist();
    showWave('💀 DERROTA NA ARENA 3V3!');
  }
  setTimeout(() => {
    state.gameStarted = false;
    state.gameOver = true;
    Audio.stopMusic();
    const title = document.getElementById('duelResultTitle');
    const body = document.getElementById('duelResultBody');
    const rBox = document.getElementById('duelResultRematchBox');
    const acts = document.getElementById('duelResultActions');
    if(title){
      title.textContent = winnerTeam === 'blue' ? '🏆 VOCÊ GANHOU!' : '💀 VOCÊ PERDEU';
      title.style.color = winnerTeam === 'blue' ? '#7ce8ff' : '#f87171';
    }
    if(body){
      body.innerHTML = '';
    }
    if(rBox){ rBox.style.display = 'none'; rBox.innerHTML = ''; rBox.dataset.invId = ''; }
    if(acts){
      acts.innerHTML = `<button type="button" class="btn-primary" onclick="voltarParaSala()">Voltar para a Sala</button><button type="button" class="btn-secondary" onclick="leaveArenaFromResult()">🚪 Sair</button>`;
    }
    openModal('duelResultModal');
    
  }, 3000);
}
function playerDeath(){
  if(state.mode === 'sanctuary'){
    if(state._sanctuaryRespawning) return;
    state._sanctuaryRespawning = true;
    state.playerDying = true;
    if(state.player){
      state.player.hp = 0;
      state.player.stun = 0;
      state.player.dashing = 0;
    }
    state.gameOver = false;
    state.gameStarted = true;
    document.getElementById('stun-vignette').classList.remove('show');
    toast('Você caiu! Voltando à Praça Segura em 5s...', '#fbbf24');
    setTimeout(() => {
      state._sanctuaryRespawning = false;
      state.playerDying = false;
      if(state.mode === 'sanctuary' && state.player){
        const safeHpMax = Number(state.player.hpMax || state.player.maxHp) || 1179;
        const safeMpMax = Number(state.player.mpMax || state.player.maxMp) || 527;
        state.player.hpMax = safeHpMax;
        state.player.mpMax = safeMpMax;
        state.player.hp = safeHpMax;
        state.player.mp = safeMpMax;
        state.player.vx = 0;
        state.player.vy = 0;
        state.player.dead = false;
        state.player.x = 0;
        state.player.y = 0;
        state.player.stun = 0;
        state.player.dashing = 0;
        if(typeof archer3d !== 'undefined' && archer3d && archer3d.mesh){
          archer3d.mesh.visible = true;
        }
        toast('Você voltou para a Praça Segura do Santuário!', '#fbbf24');
      }
    }, 5000);
    return;
  }
  if(state.mode === 'dungeon'){
    if(state.player){ state.player.hp = 0; state.player.dashing = 0; state.player.stun = 0; }
    document.getElementById('stun-vignette').classList.remove('show');
    const aliveAllies = state.enemies.filter(en => en.isDungeonAlly && en.hp > 0).length;
    if(aliveAllies > 0){
      state.dungeonSpectating = true;
      state.gameOver = false;
      state.gameStarted = true;
      document.getElementById('game').classList.add('spectating');
      toast('👁️ Você caiu! Assistindo seus aliados na Masmorra...', '#7ce8ff');
      if(typeof flushDungeonSync === 'function') flushDungeonSync();
      return;
    }
    if(typeof flushDungeonSync === 'function') flushDungeonSync();
    finishDungeonRun(false);
    return;
  }
  if(state.mode === 'brawl'){
    if(state.player){ state.player.hp = 0; state.player.dashing = 0; state.player.stun = 0; }
    state.brawlStreak = 0; state.brawlMultiKill = 0;
    document.getElementById('stun-vignette').classList.remove('show');
    const { blueAlive } = getArena3v3AliveCounts();
    if(blueAlive > 0){
      state.arenaSpectating = true;
      state.gameOver = false;
      state.gameStarted = true;
      document.getElementById('game').classList.add('spectating');
      toast('👁️ Você caiu! Assistindo seu time até o fim da batalha...', '#7ce8ff');
      return;
    }
    finishArena3v3('red');
    return;
  }
  if(state.playerDying || state.gameOver) return;
  if(state.player){ state.player.hp = 0; state.player.dashing = 0; state.player.stun = 0; }
  Audio.sfx.gameOver();
  document.getElementById('stun-vignette').classList.remove('show');
  persist();
  if(state.mode === 'duel'){
    /* _epicosMorte: a arena continua na tela por 5s */
    if (archer3d.ready && archer3d.archer && typeof archer3d.archer.triggerDeath === 'function') archer3d.archer.triggerDeath();
    state.playerDying = true;
    state.transitioning = true;
    stopDuelTimers();
    stopDuel1v1RematchPoll();
    const aviso = document.createElement('div');
    aviso.style.cssText = 'position:absolute;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;pointer-events:auto;background:radial-gradient(circle,rgba(127,29,29,0.15),rgba(60,0,0,0.75))';
    aviso.innerHTML = '<div style="font-size:38px;font-weight:900;color:#fecaca;letter-spacing:3px;text-shadow:0 0 18px #ef4444;text-align:center">💀<br>VOCÊ MORREU</div>';
    document.getElementById('game').appendChild(aviso);
    aviso.animate([{opacity:0},{opacity:1}], {duration:900, fill:'forwards'});
    aviso.firstChild.animate([{transform:'scale(2.2)'},{transform:'scale(1)'}], {duration:700, easing:'ease-out'});
    setTimeout(() => {
      aviso.remove();
      if(!state.playerDying || state.mode !== 'duel') return;
      state.playerDying = false;
      state.gameOver = true;
      state.gameStarted = false;
      Audio.stopMusic();
      document.getElementById('goText').textContent = 'Você foi derrotado no Duelo 1v1!';
      const gBox = document.getElementById('goRematchBox');
      if(gBox){ gBox.style.display = 'none'; gBox.innerHTML = ''; gBox.dataset.invId = ''; }
      const bt = document.querySelector('#gameOverModal .btn-primary');
      if(bt) bt.textContent = '⚔️ Duelar de novo';
      document.getElementById('gameOverModal').classList.add('show');
    }, 5000);
    return;
  }
  state.playerDying = true;
  state.gameOver = false;
  state.gameStarted = true;
  if (archer3d.ready && archer3d.archer && typeof archer3d.archer.triggerDeath === 'function') {
    archer3d.archer.triggerDeath();
  }
  showWave('💀 VOCÊ MORREU!');
  const dieMode = state.mode;
  const diePhase = state.phase;
  setTimeout(() => {
    if(!state.playerDying) return;
    state.playerDying = false;
    state.gameOver = true;
    state.gameStarted = false;
    Audio.stopMusic();
    if(dieMode === 'tower'){
      document.getElementById('goText').textContent = 'Você caiu no Piso ' + (save.towerFloor || 1) + ' da Torre dos Chefões. Desvie das habilidades e tente novamente!';
    } else {
      document.getElementById('goText').textContent = 'Você chegou à FASE ' + diePhase + ' no nível ' + save.level + '. Tudo mantido — tente de novo!';
    }
    const gBox = document.getElementById('goRematchBox');
    if(gBox){ gBox.style.display = 'none'; gBox.innerHTML = ''; }
    document.getElementById('gameOverModal').classList.add('show');
  }, 2400);
}
function respawnInPhase(){
  document.getElementById('gameOverModal').classList.remove('show');
  if (archer3d.ready && archer3d.archer && typeof archer3d.archer.resetDeath === 'function') archer3d.archer.resetDeath();
  if(state.mode === 'tower'){
    startTowerFloor();
    return;
  }
  if(state.mode === 'brawl'){
    enterBattleArena();
    return;
  }
  if(state.mode === 'duel'){
    stopDuelTimers();
    stopDuel1v1RematchPoll();
    returnToLobbyFromDeath();
    window.EpicosQueue.open1v1();
    return;
  }
  state.gameOver = false;
  state.gameStarted = true;
  state.transitioning = false;
  state.phaseInProgress = false;
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = [];
  state.fx = []; state.traps = []; state.particles = [];
  state.player = createPlayer(save.cls);
  buildAbilities();
  Audio.startMusic();
  startPhase(state.phase);
  toast('De volta à FASE ' + state.phase + '!', '#8bd48b');
}
function returnToLobbyFromDeath(){
  { const bt = document.querySelector('#gameOverModal .btn-primary'); if(bt) bt.textContent = '🔄 Tentar de novo'; }
  if (archer3d.ready && archer3d.archer && typeof archer3d.archer.resetDeath === 'function') archer3d.archer.resetDeath();
  clearBattle3DScene();
  if(typeof leaveSanctuary === 'function') leaveSanctuary(); if(typeof stopDuelTimers==='function') stopDuelTimers(); if(typeof stopDuel1v1RematchPoll==='function') stopDuel1v1RematchPoll();
  document.getElementById('gameOverModal').classList.remove('show');
  Audio.sfx.click();
  Audio.stopMusic();
  state.gameOver = false;
  state.playerDying = false;
  state.gameStarted = false;
  state.transitioning = false;
  state.phaseInProgress = false;
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = [];
  state.fx = []; state.traps = []; state.particles = [];
  state.player = null;
  document.getElementById('game').classList.remove('in-battle');
  showModePicker();
}

/* DASH */
function tryDash(){
  const p = state.player;
  if(!p || p.hp <= 0 || state.gameOver || !state.gameStarted) return false;
  if(p.stun > 0 || p.dashCd > 0) return false;
  let dx = 0, dy = 0;
  let jx = state.input.joy.x, jy = state.input.joy.y; if (typeof archer3d === "object" && archer3d && archer3d.freeCamInit && typeof archer3d.camYaw === "number") { const cy = archer3d.camYaw, fwd = -jy, str = jx; jx = Math.sin(cy) * fwd - Math.cos(cy) * str; jy = Math.cos(cy) * fwd + Math.sin(cy) * str; }
  if(Math.hypot(jx, jy) > 0.12){ dx = jx; dy = jy; }
  else { dx = Math.cos(p.facing); dy = Math.sin(p.facing); }
  const m = Math.hypot(dx, dy);
  if(m === 0) return false;
  p.dashVx = (dx/m) * (DASH_DIST / DASH_DUR);
  p.dashVy = (dy/m) * (DASH_DIST / DASH_DUR);
  p.dashing = DASH_DUR;
  p.dashCd = DASH_CD;
  if (shouldUseArcher3D(p) && archer3d.archer && !getActiveMount()) archer3d.archer.triggerDash();
  Audio.sfx.dash();
  particle(p.x, p.y, '#8bd4ff', 20, 200, 0.5);
  state.fx.push({type:'dash', from:{x:p.x, y:p.y}, to:{x:p.x + (dx/m)*DASH_DIST, y:p.y + (dy/m)*DASH_DIST}, life:0.35, maxLife:0.35, color:'#8bd4ff'});
  return true;
}
function updateDashButton(){
  const btn = document.getElementById('dashBtn');
  if(!btn || !state.player) return;
  const cd = state.player.dashCd || 0;
  const cdEl = btn.querySelector('.cd');
  btn.classList.toggle('disabled', cd > 0 || state.player.stun > 0);
  if(cd > 0){ cdEl.style.display = 'flex'; cdEl.textContent = Math.ceil(cd); }
  else { cdEl.style.display = 'none'; }
}

/* ATAQUE BÁSICO MANUAL */
function tryBasicAttack(){ if(typeof state !== 'undefined' && state && (state.playerDying || !state.player || (state.player.hp || 0) <= 0)) return false;
  const p = state.player;
  if(!p || state.gameOver || !state.gameStarted) return false;
  if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)) return false;
  if(p.stun > 0) return false;
  if((p.manualAtkCd || 0) > 0) return false;
  p.manualAtkCd = p.atkCd;
  p.atkAnim = 0.24;
  let target = null;
  const mode = save.atkMode || 'nearest';
  if(mode === 'facing'){ target = null; }
  else if(mode === 'lowhp'){
    let lowest = Infinity;
    for(const e of state.enemies){ if(!isHostileToPlayer(e)) continue; if(dist(e, p) <= p.range && e.hp < lowest){ lowest = e.hp; target = e; } }
  } else { target = nearestEnemy(p, p.range); }
  let ang;
  if(target){ ang = Math.atan2(target.y - p.y, target.x - p.x); p.facing = ang; }
  else { ang = p.facing; }
  const mult = p.buffs.dmg > 0 ? 1.4 : 1;
  if(p.range > 150){
    const isArcher = p.cls === 'archer';
    const isMage = p.cls === 'mage';
    const use3D = (isArcher || isMage) && shouldUseArcher3D(p);
    if (use3D) triggerArcher3DAttack(ang, false);
    const basicPr = {
      x:p.x, y:p.y, vx:Math.cos(ang)*650, vy:Math.sin(ang)*650,
      r: isMage ? 10 : 6, dmg:p.dmg*mult, color: isMage ? '#fb923c' : p.color, owner:p, life:1.2,
      isArrow: isArcher, isFireball: isMage, ang: ang, invisible: isArcher && use3D
    };
    if (isArcher && use3D) attach3DArrowToProjectile(basicPr, false);
    if (isMage && use3D) attach3DFireballToProjectile(basicPr);
    state.projectiles.push(basicPr);
    if (isMage) {
      Audio.sfx.shootMagic();
    } else {
      if (!isArcher) spawnSkillVFX3D('basic', p.x + Math.cos(ang)*28, p.y + Math.sin(ang)*28, ang, 0.34, 0.8);
      if(isArcher) Audio.sfx.shoot(); else Audio.sfx.shootMagic();
    }
  } else {
    const isWarrior = p.cls === 'warrior';
    const use3D = isWarrior && shouldUseArcher3D(p);
    if (use3D) triggerArcher3DAttack(ang, false);
    if (isWarrior) {
      let hitCount = 0;
      for (const e of state.enemies) {
        if (!isHostileToPlayer(e)) continue;
        const dE = dist(e, p);
        if (dE <= p.range + (e.r || 18) * 0.55) {
          const angToE = Math.atan2(e.y - p.y, e.x - p.x);
          let diffA = angToE - ang;
          while (diffA > Math.PI) diffA -= Math.PI * 2;
          while (diffA < -Math.PI) diffA += Math.PI * 2;
          if (Math.abs(diffA) <= 1.25 || dE <= 60) {
            dealDamage(e, p.dmg * mult * (hitCount === 0 ? 1 : 0.85));
            hitCount++;
            if (hitCount >= 4) break;
          }
        }
      }
      if (hitCount === 0 && target) dealDamage(target, p.dmg * mult);
    } else {
      if(target) dealDamage(target, p.dmg*mult);
      else {
        for(const e of state.enemies){
          if(!isHostileToPlayer(e)) continue;
          if(pointToSegmentDist(e, p.x, p.y, p.x + Math.cos(ang)*p.range, p.y + Math.sin(ang)*p.range) < 30 + e.r){ dealDamage(e, p.dmg*mult); break; }
        }
      }
    }
    if (isWarrior) {
      spawnSkillVFX3D('wbasic', p.x + Math.cos(ang)*44, p.y + Math.sin(ang)*44, ang, 0.28, 1.15);
    } else {
      state.fx.push({type:'slash', x:p.x + Math.cos(ang)*p.range*0.5, y:p.y + Math.sin(ang)*p.range*0.5, ang, life:0.22, maxLife:0.22, color:p.color, radius:48});
      spawnSkillVFX3D('basic', p.x + Math.cos(ang)*32, p.y + Math.sin(ang)*32, ang, 0.36, 0.95);
    }
    Audio.sfx.shoot();
  }
  if(state.mode === 'duel' && state.duelOutActions){
    state.duelOutActions.push({ type: 'basic', ang, ranged: p.range > 150, dmg: p.dmg * mult, color: p.color }); if(window._epicosSendAct) window._epicosSendAct(state.duelOutActions[state.duelOutActions.length-1]);
    if(typeof flushDuelSync === 'function') flushDuelSync(); if(state.mode === 'dungeon' && typeof flushDungeonSync === 'function') flushDungeonSync();
  }
  state.camera.shake = Math.min(state.camera.shake + 1, 5);
  return true;
}
function updateAttackButton(){
  const btn = document.getElementById('atkBtn');
  if(!btn || !state.player) return;
  const cd = state.player.manualAtkCd || 0;
  const ratio = state.player.atkCd > 0 ? cd / state.player.atkCd : 0;
  btn.style.filter = cd > 0 ? `brightness(${0.55 + (1-ratio)*0.45})` : '';
}

/* HABILIDADES */
function getAbilityAimMeta(id){
  switch(id){
    case 'bash':      return { kind:'line',  range:240, radius:55,  color:'#ffd54f' };
    case 'multishot': return { kind:'cone',  range:340, radius:45,  color:'#69f0ae' };
    case 'fireball':  return { kind:'line',  range:360, radius:135, color:'#ff6d00' };
    case 'trap':      return { kind:'point', range:280, radius:100, color:'#ff8a65' };
    case 'rain':      return { kind:'point', range:280, radius:180, color:'#69f0ae' };
    case 'meteor':    return { kind:'point', range:320, radius:185, color:'#ff5722' };
    case 'taunt':     return { kind:'self',  range:0,   radius:350, color:'#ff5252' };
    case 'quake':     return { kind:'self',  range:0,   radius:250, color:'#ff9800' };
    case 'nova':      return { kind:'self',  range:0,   radius:210, color:'#40c4ff' };
    case 'wshield':   return { kind:'self',  range:0,   radius:95,  color:'#fde047' };
    case 'wpull':     return { kind:'self',  range:0,   radius:460, color:'#38bdf8' };
    case 'wult':      return { kind:'point', range:240, radius:195, color:'#f59e0b' };
    case 'mfire':     return { kind:'point', range:420, radius:145, color:'#fb923c' };
    case 'mnova':     return { kind:'self',  range:0,   radius:230, color:'#a855f7' };
    case 'mmeteor':   return { kind:'point', range:400, radius:200, color:'#ef4444' };
    default:          return { kind:'line',  range:260, radius:60,  color:'#7ce8ff' };
  }
}
let _wShieldGeoD=null,_wShieldGeoR=null;function spawn3DWShieldVFX(o){if(!archer3d||!archer3d.scene)return;if(!_wShieldGeoD){_wShieldGeoD=new THREE.SphereGeometry(1.18,20,14);_wShieldGeoR=new THREE.TorusGeometry(1.22,.055,10,28);}const g=new THREE.Group(),dm=new THREE.MeshStandardMaterial({color:0xfde047,emissive:0xf59e0b,emissiveIntensity:1.15,transparent:true,opacity:.28,depthWrite:false}),rm=new THREE.MeshBasicMaterial({color:0xfbbf24,transparent:true,opacity:.78,blending:THREE.AdditiveBlending,depthWrite:false}),d=new THREE.Mesh(_wShieldGeoD,dm),r=new THREE.Mesh(_wShieldGeoR,rm);d.position.y=.95;r.rotation.x=Math.PI/2;r.position.y=.92;g.add(d,r);archer3d.scene.add(g);const t0=performance.now();(function s(){const e=performance.now()-t0;if(e>=4500||!o||o.hp<=0){archer3d.scene.remove(g);dm.dispose();rm.dispose();return;}const p=world2Dto3D(o.x,o.y);if(p)g.position.set(p.wx,0,p.wz);r.rotation.z=e*.004;requestAnimationFrame(s);})();}
function spawn3DWPullVFX(o){ triggerWarriorNewVFX('pull', o?.x || 0, o?.y || 0, 0, o); }
function spawn3DWUltSwordVFX(x,y){ const p = state.player; const a = p ? Math.atan2(y - p.y, x - p.x) : 0; triggerWarriorNewVFX('ult', x, y, a, p); }
/* balanceSyncV1 */
(function(){if(typeof CLASSES==="undefined"||!CLASSES||!CLASSES.archer)return;const b=Math.round(CLASSES.archer.dmg*1.12);Object.keys(CLASSES).forEach(k=>{if(CLASSES[k]&&typeof CLASSES[k].dmg==="number")CLASSES[k].dmg=b;});})();
let _wSlashFlip=1;function spawn3DWBasicSlashVFX(o,ang){if(!archer3d||!archer3d.scene||typeof world2Dto3D!=="function")return;const p=world2Dto3D(o.x,o.y);if(!p)return;_wSlashFlip*=-1;const g=new THREE.Group();g.position.set(p.wx,1.02,p.wz);const a=typeof ang==="number"?ang:0;g.rotation.y=-a+Math.PI/2;const ag=new THREE.RingGeometry(1.05,1.82,24,1,-Math.PI*0.42,Math.PI*0.84),am=new THREE.MeshBasicMaterial({color:0xfef08a,side:THREE.DoubleSide,transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false}),cg=new THREE.RingGeometry(1.58,1.86,24,1,-Math.PI*0.4,Math.PI*0.8),cm=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}),arc=new THREE.Mesh(ag,am),edge=new THREE.Mesh(cg,cm);arc.rotation.x=Math.PI/2;edge.rotation.x=Math.PI/2;g.rotation.z=_wSlashFlip*0.28;g.add(arc,edge);archer3d.scene.add(g);const t0=performance.now();(function s(){const t=(performance.now()-t0)/190;if(t>=1){archer3d.scene.remove(g);ag.dispose();cg.dispose();am.dispose();cm.dispose();return;}g.rotation.y+=_wSlashFlip*0.22;g.scale.setScalar(0.85+t*0.35);am.opacity=0.92*(1-t);cm.opacity=0.95*(1-t*t);requestAnimationFrame(s);})();}
function castAbility(entity, id, targetEnemy, aimOverride){
  if(!entity || entity.hp <= 0) return false;
  if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)) return false;
  if(entity.stun > 0) return false;
  const ab = CLASSES[entity.cls].abilities.find(a => a.id === id);
  if(!ab) return false;
  if((entity.cooldowns[id] || 0) > 0) return false;
  if(entity.mp < ab.mp) return false;
  entity.mp -= ab.mp;
  entity.cooldowns[id] = ab.cd;
  entity.atkAnim = 0.34;
  Audio.sfx.cast();
  const hasAim = aimOverride && typeof aimOverride.ang === 'number';
  const t = hasAim ? null : (targetEnemy || nearestEnemy(entity, Math.max(entity.range * 2.2, 520)));
  const ang = hasAim ? aimOverride.ang : (t ? Math.atan2(t.y - entity.y, t.x - entity.x) : entity.facing);
  if(entity.isPlayer && state.mode === 'duel' && state.duelOutActions){
    state.duelOutActions.push({ type: 'skill', id, ang, dmg: entity.dmg, d: id === 'wult' ? (hasAim ? 60 + 180 * Math.max(0.25, Math.min(1, aimOverride.distRatio || 0.75)) : (t ? Math.min(280, dist(entity, t)) : 130)) : 0 }); if(window._epicosSendAct) window._epicosSendAct(state.duelOutActions[state.duelOutActions.length-1]);
    if(typeof flushDuelSync === 'function') flushDuelSync(); if(state.mode === 'dungeon' && typeof flushDungeonSync === 'function') flushDungeonSync();
  }
  if(hasAim || t) entity.facing = ang;
  const aimDistRatio = hasAim ? Math.max(0.25, Math.min(1, aimOverride.distRatio || 0.75)) : 0.75;
  const use3D = (entity === state.player && shouldUseArcher3D(entity));
  if (id === 'wshield' || id === 'shield' || id === 'taunt' || id === 'fortify' || id === 'heal') {
    spawnSkillVFX3D('shield', entity.x, entity.y, ang, 1.8, 1.05, entity);
  } else if (id === 'rain' || id === 'multishot' || id === 'arrowRain' || id === 'barrage') {
    const tx = entity.x + Math.cos(ang) * 180, ty = entity.y + Math.sin(ang) * 180;
    spawnSkillVFX3D('rain', tx, ty, ang, 1.1, 1.15);
  } else if (id === 'bash' || id === 'whirlwind' || id === 'slam' || id === 'cleave') {
    spawnSkillVFX3D('basic', entity.x + Math.cos(ang) * 45, entity.y + Math.sin(ang) * 45, ang, 0.45, 1.25);
  } else if (id !== 'wpull' && id !== 'wult') {
    const tx = t ? t.x : (entity.x + Math.cos(ang) * 140);
    const ty = t ? t.y : (entity.y + Math.sin(ang) * 140);
    spawnSkillVFX3D('aoe', tx, ty, ang, 0.95, 1.1);
  }
  switch(id){
    case 'bash': {
      const dashDist = hasAim ? Math.round(90 + 150 * aimDistRatio) : (t ? Math.max(0, Math.min(240, dist(entity, t) - 40)) : 160);
      const rawNx = entity.x + Math.cos(ang) * dashDist, rawNy = entity.y + Math.sin(ang) * dashDist;
      const clampedB = clampToMap(rawNx, rawNy, entity.r || 20);
      const nx = clampedB.x, ny = clampedB.y;
      if(state.ghosts){
        for(let gi = 1; gi <= 3; gi++){
          const gf = gi / 4;
          state.ghosts.push({ x: entity.x + (nx - entity.x)*gf, y: entity.y + (ny - entity.y)*gf, facing: ang, walkAnim: entity.walkAnim, life: 0.24 - gi*0.04, maxLife: 0.24, cls: entity.cls, skinKey: save.equippedSkin });
        }
      }
      state.enemies.forEach(e => { if(!isHostileToPlayer(e)) return; if(pointToSegmentDist(e, entity.x, entity.y, nx, ny) < 55 + e.r){ dealDamage(e, entity.dmg * 2.2); e.stun = 0.9; } });
      state.fx.push({type:'dash', from:{x:entity.x, y:entity.y}, to:{x:nx, y:ny}, life:0.4, maxLife:0.4, color:'#ffd54f'});
      entity.x = nx; entity.y = ny; entity.buffs.shield = 3;
      state.fx.push({type:'slash', x:nx, y:ny, ang, life:0.45, maxLife:0.45, color:'#ffd54f', radius:75});
      state.fx.push({type:'ring', x:nx, y:ny, life:0.45, maxLife:0.45, radius:95, color:'#ffab40'});
      particle(entity.x, entity.y, '#ffe082', 28, 240, 0.65);
      state.camera.shake = Math.max(state.camera.shake, 10);
      break;
    }
    case 'taunt': {
      state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, entity) < 350) e.slow = 3; });
      state.fx.push({type:'tauntWave', x:entity.x, y:entity.y, life:0.75, maxLife:0.75, radius:350, color:'#ff5252'});
      state.fx.push({type:'ring', x:entity.x, y:entity.y, life:1.05, maxLife:1.05, radius:240, color:'#ffd54f'});
      particle(entity.x, entity.y, '#ff5252', 36, 260, 0.7);
      break;
    }
    case 'quake': {
      state.fx.push({type:'quake', x:entity.x, y:entity.y, life:0.9, maxLife:0.9, radius:250, color:'#ff9800'});
      state.fx.push({type:'ring', x:entity.x, y:entity.y, life:1.15, maxLife:1.15, radius:250, color:'#ffd54f'});
      state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, entity) < 250){ dealDamage(e, entity.dmg * 3.5); e.stun = 1.5; } });
      entity.buffs.shield = 4;
      particle(entity.x, entity.y, '#ffb84d', 55, 340, 0.95);
      particle(entity.x, entity.y, '#ff5722', 25, 220, 0.75);
      state.camera.shake = 22;
      break;
    }
    case 'multishot': {
      if (use3D) triggerArcher3DAttack(ang, true);
      for(let i = -2; i <= 2; i++){
        const a = ang + i * 0.15;
        const mPr = {x:entity.x, y:entity.y, vx:Math.cos(a)*820, vy:Math.sin(a)*820, r:7, dmg:entity.dmg*1.2, color:'#69f0ae', owner:entity, life:1.0, isArrow:true, ang:a, invisible: use3D};
        if (use3D) attach3DArrowToProjectile(mPr, true);
        state.projectiles.push(mPr);
      }
      if (!use3D) state.fx.push({type:'slash', x:entity.x, y:entity.y, ang, life:0.28, maxLife:0.28, color:'#b9f6ca', radius:52});
      Audio.sfx.shoot();
      break;
    }
    case 'trap': {
      const dTrap = hasAim ? (60 + 220 * aimDistRatio) : 200;
      const tx = t ? t.x : entity.x + Math.cos(ang) * dTrap;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dTrap;
      state.fx.push({type:'trap', x:tx, y:ty, life:8, maxLife:8, radius:100, tickCd:0, dmg:entity.dmg*1.5, owner:entity});
      state.fx.push({type:'ring', x:tx, y:ty, life:0.45, maxLife:0.45, radius:100, color:'#ff8a65'});
      if (use3D) spawn3DTrapVFX(tx, ty);
      break;
    }
    case 'rain': {
      const dRain = hasAim ? (60 + 220 * aimDistRatio) : 200;
      const tx = t ? t.x : entity.x + Math.cos(ang) * dRain;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dRain;
      state.fx.push({type:'rain', x:tx, y:ty, life:4, maxLife:4, radius:180, tickCd:0, dmg:entity.dmg*0.6, owner:entity});
      state.fx.push({type:'ring', x:tx, y:ty, life:0.6, maxLife:0.6, radius:180, color:'#69f0ae'});
      if (use3D) spawn3DRainVFX(tx, ty);
      break;
    }
    case 'fireball': {
      state.projectiles.push({x:entity.x, y:entity.y, vx:Math.cos(ang)*620, vy:Math.sin(ang)*620, r:12, dmg:entity.dmg*1.6, color:'#ff6d00', owner:entity, life:1.5, explodeRadius:135, isFireball:true, ang});
      Audio.sfx.shootMagic();
      break;
    }
    case 'nova': {
      state.fx.push({type:'nova', x:entity.x, y:entity.y, life:0.85, maxLife:0.85, radius:210, color:'#40c4ff'});
      state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, entity) < 210){ e.slow = 3; dealDamage(e, entity.dmg * 0.8); } });
      particle(entity.x, entity.y, '#80d8ff', 48, 280, 0.85);
      break;
    }
    case 'meteor': {
      const dMet = hasAim ? (70 + 250 * aimDistRatio) : 250;
      const tx = t ? t.x : entity.x + Math.cos(ang) * dMet;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dMet;
      state.fx.push({type:'meteor', x:tx, y:ty, life:0.9, maxLife:0.9, dmg:entity.dmg*4.5, radius:185, hit:false, owner:entity});
      break;
    }
    case 'wshield': {
      const dur = state.mode === 'duel' ? 5 : 3;
      entity.buffs.warriorShield = dur;
      entity.buffs.shield = dur;
      entity.slow = 0;
      entity.stun = 0;
      floatText(entity.x, entity.y - 34, '🛡️ ESCUDO REAL (' + dur + 's)', '#fde047');
      entity._foeLentoAte = 0;
      if(wfxOk()) WFX.escudo(entity, dur);
      if(entity.isPlayer) wNet('shield', netB && netB.me, entity.x, entity.y);
      
        break;
    }
    case 'wpull': {
      const fx0 = entity.x + Math.cos(ang) * 75, fy0 = entity.y + Math.sin(ang) * 75;
      const alvos = state.enemies.filter(en => isHostileToPlayer(en) && en.hp > 0 && dist(entity, en) <= 270);
      if(wfxOk()) WFX.puxao(entity, alvos, 270);
      wNet('pull', netB && netB.me, entity.x, entity.y);
      alvos.forEach(en => {
        dealDamage(en, entity.dmg * 1.4);
        if(en.isDuelRival || en.netRemote) return;
        wPuxar(en, fx0, fy0); wLento(en);
      });
      break;
    }
      case 'wult': {
      const dUlt = hasAim ? (60 + 180 * aimDistRatio) : (t ? Math.min(280, dist(entity, t)) : 130);
      const tx = entity.x + Math.cos(ang) * dUlt;
      const ty = entity.y + Math.sin(ang) * dUlt;
      if (use3D && typeof triggerArcher3DAttack === 'function') triggerArcher3DAttack(ang, true);
      if(wfxOk()) WFX.ult(tx, ty, 195, 1);
      wNet('ult', netB && netB.me, tx, ty);
      state.fx.push({type:'wultSword', x:tx, y:ty, life:1.4, maxLife:1.4, delay:1, dmg:entity.dmg * 6.5 /* wultBoost */, radius:195, hit:false, owner:entity});
      break;
    }
    case 'mfire': {
      if (use3D) triggerArcher3DAttack(ang, true);
      for(let i = -2; i <= 2; i++){
        const a = ang + i * 0.15;
        const mPr = {x:entity.x, y:entity.y, vx:Math.cos(a)*820, vy:Math.sin(a)*820, r:7, dmg:entity.dmg*1.2, color:'#69f0ae', owner:entity, life:1.0, isArrow:true, ang:a, invisible: use3D};
        if (use3D) attach3DArrowToProjectile(mPr, true);
        state.projectiles.push(mPr);
      }
      if (!use3D) state.fx.push({type:'slash', x:entity.x, y:entity.y, ang, life:0.28, maxLife:0.28, color:'#b9f6ca', radius:52});
      Audio.sfx.shoot();
      break;
      }
    case 'mnova': {
      const dTrap = hasAim ? (60 + 220 * aimDistRatio) : 200;
      const tx = t ? t.x : entity.x + Math.cos(ang) * dTrap;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dTrap;
      state.fx.push({type:'trap', x:tx, y:ty, life:8, maxLife:8, radius:100, tickCd:0, dmg:entity.dmg*1.5, owner:entity});
      state.fx.push({type:'ring', x:tx, y:ty, life:0.45, maxLife:0.45, radius:100, color:'#ff8a65'});
      if (use3D) spawn3DTrapVFX(tx, ty);
      break;
      }
    case 'mmeteor': {
      const dRain = hasAim ? (60 + 220 * aimDistRatio) : 200;
      const tx = t ? t.x : entity.x + Math.cos(ang) * dRain;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dRain;
      state.fx.push({type:'rain', x:tx, y:ty, life:4, maxLife:4, radius:180, tickCd:0, dmg:entity.dmg*0.6, owner:entity});
      state.fx.push({type:'ring', x:tx, y:ty, life:0.6, maxLife:0.6, radius:180, color:'#69f0ae'});
      if (use3D) spawn3DRainVFX(tx, ty);
      break;
      }
  }
  return true;
}
function isHostileToPlayer(e){ if(!e || e.hp <= 0) return false; if(state.mode === 'brawl' && (e.isAlly || e.team === 'blue')) return false; if(state.mode === 'dungeon' && e.isDungeonAlly) return false; if(state.mode === 'sanctuary' && e.isSanctuaryMob && e.sancZone && state.player){ return Math.hypot(state.player.x - e.sancZone.x, state.player.y - e.sancZone.y) <= e.sancZone.r; } return true; }
function nearestEnemy(from, range){ let best = null, bd = range || Infinity; for(const e of state.enemies){ if(!isHostileToPlayer(e)) continue; const d = dist(from, e); if(d < bd){ bd = d; best = e; } } return best; }

/* IA INIMIGA */
function updateEnemy(e, dt){
  if(e.netRemote){ if(e.hitFlash > 0) e.hitFlash -= dt; return; }
  if(e.hp <= 0) return;
  if(e.hitFlash > 0) e.hitFlash -= dt;
  if(e.isDailyBoss) return;
  if(e.stun > 0){ e.stun -= dt; return; }
  const target = state.player;
  if(!target) return;
  if(e.isBrawlHero){
    const myTeam = e.team || 'red';
    // Alvo profissional: prioriza inimigo de outro time com menor HP ou mais próximo
    let bestT = null;
    let bestScore = 9999999;
    if(myTeam === 'red' && target && target.hp > 0){
      const dp = dist(e, target);
      bestT = target;
      bestScore = dp * (0.65 + (target.hp / Math.max(1, target.maxHp)) * 0.5);
    }
    for(const other of state.enemies){
      if(other === e || other.hp <= 0 || !other.isBrawlHero) continue;
      if((other.team || 'red') === myTeam) continue;
      const d2 = dist(e, other);
      const sc = d2 * (0.65 + (other.hp / Math.max(1, other.maxHp)) * 0.5);
      if(sc < bestScore){
        bestScore = sc;
        bestT = other;
      }
    }
    if(!bestT) return;
    const bestD = dist(e, bestT);
    const dx = bestT.x - e.x, dy = bestT.y - e.y, dd = Math.max(1, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    e.facing = ang;

    // Esquiva profissional de projéteis próximos + caiting (kiting)
    let dodgeX = 0, dodgeY = 0;
    const allProjs = [...state.projectiles, ...state.enemyProjectiles];
    for(const pr of allProjs){
      const prTeam = (pr.owner && pr.owner.isPlayer) ? 'blue' : (pr.team || (pr.owner && pr.owner.team) || 'red');
      if(prTeam === myTeam) continue;
      if(dist(e, pr) < 130){
        const perp = Math.atan2(pr.vy || 1, pr.vx || 1) + (e._strafeDir || 1) * (Math.PI / 2);
        dodgeX += Math.cos(perp) * 1.1;
        dodgeY += Math.sin(perp) * 1.1;
        break;
      }
    }

    e._strafeTimer = (e._strafeTimer || 0) - dt;
    if(e._strafeTimer <= 0){
      e._strafeTimer = 1.2 + Math.random() * 1.1;
      e._strafeDir = Math.random() < 0.5 ? 1 : -1;
    }

    const prefDist = e.ranged ? 255 : 64;
    let mvX = 0, mvY = 0;
    if(bestD > prefDist){
      mvX = dx / dd; mvY = dy / dd;
    } else if(e.ranged && bestD < 150){
      mvX = -dx / dd; mvY = -dy / dd;
    } else {
      // Strafe lateral profissional durante trocação
      const sAng = ang + (e._strafeDir || 1) * (Math.PI / 2);
      mvX = Math.cos(sAng) * 0.7; mvY = Math.sin(sAng) * 0.7;
    }
    mvX += dodgeX; mvY += dodgeY;
    const mvMag = Math.hypot(mvX, mvY);
    if(mvMag > 0.05){
      e.x += (mvX / mvMag) * e.speed * dt;
      e.y += (mvY / mvMag) * e.speed * dt;
      e.walkAnim = (e.walkAnim || 0) + dt * 12;
    }
    e.x = Math.max(-900, Math.min(900, e.x));
    e.y = Math.max(-900, Math.min(900, e.y));

    e.atkCd = (e.atkCd || 0) + dt;
    e.skillCd = (e.skillCd || 0) + dt;
    if(e.ranged && e.rivalCls !== 'mage') castFoeZones(e, bestT, bestD, dt);
    if(e.rivalCls === 'warrior') castFoeWarrior(e, bestT, bestD, dt);
    if(e.ranged && bestD < 540 && e.atkCd >= (e.rivalCls === 'mage' ? 0.68 : Math.max(0.25, Math.min(0.6, state.player.atkCd || 0.4)))){
      e.atkCd = 0; e.atkAnim = 0.28;
      const mago = e.rivalCls === 'mage';
      const isProSkill = e.skillCd >= (mago ? 3.2 : 4);
      if(isProSkill){ e.skillCd = 0; state.fx.push({ type:'ring', x:e.x, y:e.y, life:0.35, maxLife:0.35, radius:85, color: myTeam === 'blue' ? '#38bdf8' : '#ff5252' }); if(bestT && mago){ try{ if(typeof spawn3DTrapVFX === 'function') spawn3DTrapVFX(bestT.x, bestT.y); }catch(e){} try{ if(typeof spawn3DRainVFX === 'function') spawn3DRainVFX(bestT.x, bestT.y); }catch(e){} } }
      const spread = isProSkill ? (mago ? [-0.22,-0.09,0,0.09,0.22] : [-0.30,-0.15,0,0.15,0.30]) : [0];
      for(const off of spread){
        const a2 = ang + off;
        const vel = mago ? 620 : (isProSkill ? 820 : 650);
        state.enemyProjectiles.push({
          x:e.x, y:e.y, vx:Math.cos(a2)*vel, vy:Math.sin(a2)*vel, ang:a2,
          r: mago ? (isProSkill ? 24 : 18) : (isProSkill ? 7 : 6), dmg: e.dmg * (isProSkill ? 1.05 : 0.85),
          color: myTeam === 'blue' ? '#38bdf8' : (mago ? '#c084fc' : '#ff5252'),
          life: mago ? 2.0 : (isProSkill ? 1.0 : 1.2), isArrow:true, isBrawlProj:true, owner:e, team:myTeam,
          foeArrow: !mago, foeMulti: isProSkill
        });
      }
    } else if(!e.ranged && bestD <= 92 && e.atkCd >= 0.42){
      e.atkCd = 0; e.atkAnim = 0.28;
      const isProBash = false;
      if(isProBash){
        e.skillCd = 0;
        state.fx.push({ type:'ring', x:e.x, y:e.y, life:0.35, maxLife:0.35, radius:95, color: myTeam === 'blue' ? '#38bdf8' : '#ef4444' });
      }
      const hitDmg = e.dmg * (isProBash ? 1.45 : 1.05);
      if(bestT.isPlayer){
        if(bestT.dashing <= 0){
          const actual = applyDefense(hitDmg, bestT.def);
          bestT.hp -= actual; bestT.hitFlash = 0.12; Audio.sfx.playerHurt();
          damageNum(bestT.x, bestT.y - 30, Math.round(actual), '#ff4444');
          if(bestT.hp <= 0){ playerDeath(); return; }
        }
      } else {
        dealDamage(bestT, hitDmg, e);
      }
    }
    if(e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);
    return;
  }
  if(e.isDungeonAlly){
    if(e._remoteState){
      const rs = e._remoteState;
      const age = Math.min(0.08, Math.max(0, (Date.now() - (e._remoteRecvAt || Date.now())) / 1000));
      const predX = rs.x + (rs.vx || 0) * age;
      const predY = rs.y + (rs.vy || 0) * age;
      if(Math.hypot(predX - e.x, predY - e.y) > 300){ e.x = predX; e.y = predY; }
      else {
        const lerp = 1 - Math.exp(-16 * dt);
        e.x += (predX - e.x) * lerp;
        e.y += (predY - e.y) * lerp;
      }
      e.facing = rs.facing;
      if(Math.hypot(rs.vx || 0, rs.vy || 0) > 15){
        e.walkAnim = (e.walkAnim || 0) + dt * 13;
      } else {
        e.walkAnim = rs.walkAnim || 0;
      }
      if(rs.atkAnim > (e.atkAnim || 0)) e.atkAnim = rs.atkAnim;
      if(typeof rs.maxHp === 'number' && rs.maxHp > 0) e.maxHp = rs.maxHp;
      if(typeof rs.hp === 'number') e.hp = Math.max(0, rs.hp);
    }
    const cl = clampToMap(e.x, e.y, e.r); e.x = cl.x; e.y = cl.y;
    if(e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);
    return;
  }
  if(e.isDuelRival){
    if(window._epicosBotTick) window._epicosBotTick(e, dt, state);
    if(window._epicosBotOn && window._epicosBotOn(state) && state.player.hp > 0) castFoeZones(e, state.player, dist(e, state.player), dt);
    // Duelo 1v1 100% manual sem ataque automático de bot: sincronizado pelo servidor
    if(e._remoteState){
      const rs = e._remoteState;
      const age = Math.min(0.08, Math.max(0, (Date.now() - (e._remoteRecvAt || Date.now())) / 1000));
      const predX = rs.x + (rs.vx || 0) * age;
      const predY = rs.y + (rs.vy || 0) * age;
      if(Math.hypot(predX - e.x, predY - e.y) > 300){ e.x = predX; e.y = predY; }
      else {
        const lerp = 1 - Math.exp(-16 * dt);
        e.x += (predX - e.x) * lerp;
        e.y += (predY - e.y) * lerp;
      }
      e.facing = rs.facing;
      if(Math.hypot(rs.vx || 0, rs.vy || 0) > 15){
        e.walkAnim = (e.walkAnim || 0) + dt * 13;
      } else {
        e.walkAnim = rs.walkAnim || 0;
      }
      if(rs.atkAnim > (e.atkAnim || 0)) e.atkAnim = rs.atkAnim;
      if(typeof rs.maxHp === 'number' && rs.maxHp > 0) e.maxHp = rs.maxHp;
      if(typeof rs.hp === 'number') e.hp = Math.min(e.hp, rs.hp);
    }
    const cl = clampToMap(e.x, e.y, e.r); e.x = cl.x; e.y = cl.y;
    if(e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);
    if(e.hp <= 0 && !state.transitioning){
      finishOnlineDuel(e.rivalData);
    }
    return;
  }
  if(e.isTowerBoss){
    if(e.isDungeonBoss && state.dungeonWaiting) return;
    if(e.isDungeonBoss && !state.dungeonIsLeader && e._remoteBossState){
      const bs = e._remoteBossState;
      const age = Math.min(0.18, Math.max(0, (Date.now() - (e._remoteBossAt || Date.now())) / 1000));
      const tx = bs.x + (bs.vx || 0) * age;
      const ty = bs.y + (bs.vy || 0) * age;
      const lerp = Math.min(1, dt * 18);
      e.x += (tx - e.x) * lerp;
      e.y += (ty - e.y) * lerp;
      e.facing = bs.facing;
      e.walkAnim = (e.walkAnim || 0) + dt * 13;
    }
    const d = dist(e, target);
    const speedMult = e.slow > 0 ? 0.55 : 1;
    if(e.slow > 0) e.slow -= dt;
    const dx = target.x - e.x, dy = target.y - e.y, dd = Math.max(1, Math.hypot(dx, dy));
    const angToP = Math.atan2(dy, dx);
    e.facing = angToP;
    if(d > 70){
      e.x += (dx / dd) * e.speed * speedMult * dt;
      e.y += (dy / dd) * e.speed * speedMult * dt;
      e.walkAnim = (e.walkAnim || 0) + dt * 13;
      const c = clampToMap(e.x, e.y, e.r); e.x = c.x; e.y = c.y;
    }
    // Ataque corpo a corpo rápido
    e.atkCd = (e.atkCd || 0) + dt;
    if(d <= 92 && e.atkCd >= 1.65 && target && target.hp > 0 && !state.playerDying){
      e.atkCd = 0;
      if(target.dashing <= 0 && !isWarriorImmune(target)){
        const actual = calcTowerBossHitDmg(e.dmg, target, e.towerFloor, 0.24);
        target.hp -= actual; target.hitFlash = 0.12;
        Audio.sfx.playerHurt();
        state.camera.shake = Math.min(state.camera.shake + 4, 12);
        damageNum(target.x + rand(-10,10), target.y - 30, Math.round(actual), '#ff4444');
        if(target.hp <= 0){ playerDeath(); return; }
      }
    }
    // Ataque à distância rápido quando longe
    e.rangedCd = (e.rangedCd || 0) + dt;
    if(d > 92 && d < 540 && e.rangedCd >= 2.2){
      e.rangedCd = 0;
      state.enemyProjectiles.push({
        x: e.x, y: e.y,
        vx: Math.cos(angToP) * (290 + (e.towerFloor || 1) * 6),
        vy: Math.sin(angToP) * (290 + (e.towerFloor || 1) * 6),
        r: 11, dmg: e.dmg * 0.9, color: '#ff3366', life: 2.6, isFire: true, isTowerBossProj: true, towerFloor: e.towerFloor || 1, hpPct: 0.18
      });
      particle(e.x, e.y, '#ff5252', 8, 130, 0.35);
    }
    // Habilidades rápidas telegrafadas (esquivar ou toma dano alto!)
    e.skillCd = (e.skillCd || 0) - dt;
    if(e.skillCd <= 0){
      e.skillCd = Math.max(5.5, 6.8 - (e.towerFloor || 1) * 0.05);
      e.skillIdx = ((e.skillIdx || 0) + 1) % (e.isDungeonBoss ? 5 : 3);
      if(e.skillIdx >= 3){
        const chuva = e.skillIdx === 3;
        for(let i = 0; i < 8; i++){
          const a = i * Math.PI / 4;
          const x = chuva ? target.x + rand(-260,260) : e.x + Math.cos(a) * 170;
          const y = chuva ? target.y + rand(-260,260) : e.y + Math.sin(a) * 170;
          state.fx.push({ type:'towerBlastWarn', x, y, radius: chuva ? 80 : 75, life:1.3, maxLife:1.3, dmg:e.dmg * 1.2, towerFloor:e.towerFloor || 1, hit:false });
        }
        floatText(e.x, e.y - 55, chuva ? '☄️ CHUVA DE METEOROS!' : '⭕ ANEL SOMBRIO!', '#ff5252');
        return;
      }
      if(e.skillIdx === 0){
        // Investida Relâmpago (linha vermelha -> dash do chefão)
        const dashLen = 230;
        const tx = e.x + Math.cos(angToP) * dashLen, ty = e.y + Math.sin(angToP) * dashLen;
        state.fx.push({ type:'towerDashWarn', boss:e, x1:e.x, y1:e.y, x2:tx, y2:ty, ang:angToP, life:1.05, maxLife:1.05, dmg:e.dmg * 1.45, hit:false });
        floatText(e.x, e.y - 55, '⚡ INVESTIDA!', '#ff5252');
      } else if(e.skillIdx === 1){
        // Explosão Sombria sob o jogador
        state.fx.push({ type:'towerBlastWarn', x:target.x, y:target.y, radius:125, life:1.15, maxLife:1.15, dmg:e.dmg * 1.75, towerFloor:e.towerFloor || 1, hit:false });
        floatText(e.x, e.y - 55, '💥 EXPLOSÃO!', '#ff9100');
      } else {
        // Leque Mortal (5 projéteis rápidos)
        for(let si = -2; si <= 2; si++){
          const sa = angToP + si * 0.22;
          state.enemyProjectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(sa) * (310 + (e.towerFloor || 1) * 6),
            vy: Math.sin(sa) * (310 + (e.towerFloor || 1) * 6),
            r: 10, dmg: e.dmg * 0.88, color: '#ff9100', life: 2.5, isFire: true, isTowerBossProj: true, towerFloor: e.towerFloor || 1, hpPct: 0.20
          });
        }
        floatText(e.x, e.y - 55, '🔥 LEQUE MORTAL!', '#ffd54f');
      }
    }
    return;
  }
  if(e.isSanctuaryMob && e.sancZone){
    const z = e.sancZone;
    const pInZone = Math.hypot(target.x - z.x, target.y - z.y) <= z.r;
    const dToP = dist(e, target);
    if(!pInZone && Math.abs(e.x - e.homeX) < 14 && Math.abs(e.y - e.homeY) < 14 && dToP > 850){
      return;
    }
    if(!pInZone || dToP > 270){
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08 * dt);
      const hdx = e.homeX - e.x, hdy = e.homeY - e.y, hd = Math.hypot(hdx, hdy);
      if(hd > 12){
        e.x += (hdx / hd) * (e.speed * 0.85) * dt;
        e.y += (hdy / hd) * (e.speed * 0.85) * dt;
        e.facing = Math.atan2(hdy, hdx);
        e.walkAnim = (e.walkAnim || 0) + dt * 9;
      } else {
        e.walkAnim = 0;
      }
      return;
    }
  }
  if(e.type === 'boss'){
    e.summonCd -= dt;
    if(e.summonCd <= 0){
      e.summonCd = 8;
      for(let i=0; i<2; i++){
        const a = Math.random() * Math.PI * 2;
        state.enemies.push(createEnemy(i === 0 ? 'skeleton' : 'archer', e.x + Math.cos(a)*100, e.y + Math.sin(a)*100, state.phase));
      }
      floatText(e.x, e.y - 60, '☠️ INVOCAÇÃO!', '#ff3366');
    }
    if(state.mode === 'campaign' && e.bossSpec){
      e.specialCd = (e.specialCd || 4.5) - dt;
      if(e.specialCd <= 0){
        e.specialCd = 5.2;
        e._triggerAtk3D = true;
        const angToP = Math.atan2(target.y - e.y, target.x - e.x);
        if(e.homingTurnRate > 0){
          for(const off of [-0.32, 0, 0.32]){
            const ang = angToP + off;
            state.enemyProjectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(ang) * (e.projSpeed || 245),
              vy: Math.sin(ang) * (e.projSpeed || 245),
              r: 13, dmg: (target.maxHp || 500) * 0.16,
              color: e.projColor || '#ff4060', life: 3.4, isFire: true,
              homingTurnRate: e.homingTurnRate, homingLife: 0.95
            });
          }
          floatText(e.x, e.y - 75, '🔥 ' + e.name.toUpperCase() + '!', '#ff5566');
        } else {
          // Melee/charge boss shockwave + dash
          e.x += Math.cos(angToP) * 95;
          e.y += Math.sin(angToP) * 95;
          resolveCampaignTreeCollisions(e);
          state.fx.push({ type: 'ring', x: e.x, y: e.y, r: 110, life: 0.38, maxLife: 0.38, color: '#ff3344' });
          if(dist(e, target) < 125 && target.dashing <= 0){
            const sDmg = applyDefense(e.dmg * 1.35, target.def);
            target.hp -= sDmg; target.hitFlash = 0.2;
            damageNum(target.x, target.y - 30, Math.round(sDmg), '#ff3344');
            if(target.hp <= 0){ playerDeath(); return; }
          }
          floatText(e.x, e.y - 75, '💥 IMPACTO COLOSSAL!', '#ff5566');
        }
      }
    }
  }
  const d = dist(e, target);
  const speedMult = e.slow > 0 ? 0.4 : 1;
  if(e.slow > 0) e.slow -= dt;
  if(e.ranged && e.projSpeed > 0){
    const preferredDist = e.atkRange * 0.7;
    if(d > preferredDist + 40){ const dx = target.x - e.x, dy = target.y - e.y, dd = Math.hypot(dx, dy); e.x += (dx/dd) * e.speed * speedMult * dt; e.y += (dy/dd) * e.speed * speedMult * dt; e.walkAnim += dt * 10; e.facing = Math.atan2(dy, dx); }
    else if(d < preferredDist - 80){ const dx = target.x - e.x, dy = target.y - e.y, dd = Math.hypot(dx, dy); e.x -= (dx/dd) * e.speed * speedMult * dt * 0.7; e.y -= (dy/dd) * e.speed * speedMult * dt * 0.7; e.walkAnim += dt * 10; e.facing = Math.atan2(dy, dx); }
    else {
      e.facing = Math.atan2(target.y - e.y, target.x - e.x);
      if(state.mode === 'campaign'){
        const strafeDir = ((e.x + e.y) % 2 > 1 ? 1 : -1) * Math.sin((state.time || 0) * 1.4 + (e.r || 18));
        const perp = e.facing + Math.PI * 0.5;
        e.x += Math.cos(perp) * e.speed * 0.55 * strafeDir * dt;
        e.y += Math.sin(perp) * e.speed * 0.55 * strafeDir * dt;
      }
    }
    resolveCampaignTreeCollisions(e);
    const c = clampToMap(e.x, e.y, e.r); e.x = c.x; e.y = c.y;
    e.atkCd = (e.atkCd || 0) + dt;
    if(e.atkCd >= e.atkCooldown && d < e.atkRange){
      e.atkCd = 0;
      e._triggerAtk3D = true;
      const a = Math.atan2(target.y - e.y, target.x - e.x);
      let projDmg = (target.maxHp || 500) * e.projDmgRatio;
      if(e.type === 'boss' && state.phase >= 10) projDmg *= 2.0;
      const isFire = e.projColor === '#d88bff' || e.projColor === '#ff4060';
      const homingRate = state.mode === 'campaign' ? (e.homingTurnRate || 0.42) : 0;
      const homingDur = homingRate > 0 ? 0.85 : 0;
      if(e.type === 'boss' && state.phase >= 10){
        for(const off of [-0.26, 0, 0.26]){
          const ang = a + off;
          state.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ang) * e.projSpeed, vy: Math.sin(ang) * e.projSpeed, r: 12, dmg: projDmg, color: e.projColor, life: 3.2, isFire: true, homingTurnRate: homingRate, homingLife: homingDur });
        }
      } else if(e.isPuller){
        state.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * e.projSpeed, vy: Math.sin(a) * e.projSpeed, r: 10, dmg: projDmg, color: e.projColor, life: 2.2, isPullHook: true, owner: e, homingTurnRate: homingRate * 0.7, homingLife: homingDur });
      } else {
        state.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * e.projSpeed, vy: Math.sin(a) * e.projSpeed, r: isFire ? 12 : 7, dmg: projDmg, color: e.projColor, life: 3.2, isFire, homingTurnRate: homingRate, homingLife: homingDur });
      }
      particle(e.x, e.y, e.projColor, 10, 150, 0.4);
    }
    return;
  }
  if(d > 40){
    const dx = target.x - e.x, dy = target.y - e.y, dd = Math.hypot(dx, dy);
    const lungeBoost = (state.mode === 'campaign' && d < 175 && e.walkStyle === 'charge') ? 1.32 : 1.0;
    e.x += (dx/dd) * e.speed * speedMult * lungeBoost * dt;
    e.y += (dy/dd) * e.speed * speedMult * lungeBoost * dt;
    e.walkAnim += dt * 10; e.facing = Math.atan2(dy, dx);
    resolveCampaignTreeCollisions(e);
    const c = clampToMap(e.x, e.y, e.r); e.x = c.x; e.y = c.y;
  } else {
    e.atkCd = (e.atkCd || 0) + dt;
    if(e.atkCd > 1.2 && target && target.hp > 0 && !state.playerDying){
      e.atkCd = 0;
      e._triggerAtk3D = true;
      e.atkCount = (e.atkCount || 0) + 1;
      if(state.mode === 'campaign' && e.atkCount % 3 === 0){
        state.fx.push({ type: 'ring', x: e.x, y: e.y, r: 80, life: 0.3, maxLife: 0.3, color: '#ef4444' });
      }
      let dmg = e.dmg;
      if(target.buffs && target.buffs.shield > 0) dmg *= 0.5;
      const actual = applyDefense(dmg, target.def);
      if(target.dashing > 0) return;
      if(isWarriorImmune(target)){ floatWarriorImmune(target); return; }
      target.hp -= actual; target.hitFlash = 0.1;
      Audio.sfx.playerHurt();
      state.camera.shake = Math.min(state.camera.shake + 2, 8);
      damageNum(target.x + rand(-10,10), target.y - 30, Math.round(actual), '#ff4444');
      if(target.hp <= 0) playerDeath();
    }
  }
  if(state.enemies.length < 50){
    const rr = (e.r * 2) ** 2;
    for(let i=0; i<state.enemies.length; i++){
      const o = state.enemies[i];
      if(o === e || o.hp <= 0) continue;
      const dx = o.x - e.x, dy = o.y - e.y;
      if(dx*dx + dy*dy < rr && (dx !== 0 || dy !== 0)){ const a = Math.atan2(dy, dx); e.x -= Math.cos(a) * 40 * dt; e.y -= Math.sin(a) * 40 * dt; }
    }
  }
}

/* FASES */
function getPhasePool(phase){ if(phase <= 2) return ['slime']; if(phase <= 3) return ['slime','bat']; if(phase <= 5) return ['bat','skeleton','archer']; if(phase <= 8) return ['skeleton','archer','mageE']; if(phase <= 12) return ['skeleton','archer','mageE','orc']; if(phase <= 24) return ['orc','demon','archer','mageE']; return ['demon','orc','archer','mageE']; }
function isBossPhase(phase){ return phase % 5 === 0; }
function phaseEnemyCount(phase){ return Math.min(15 + phase * 3, 50); }
function spawnTraps(phase){
  state.traps = [];
  if(state.mode === 'campaign'){
    const count = Math.min(2 + Math.floor(phase / 2), 6);
    for(let i=0; i<count; i++){
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const d = 280 + Math.random() * 340;
      const raw = { x: state.player.x + Math.cos(ang) * d, y: state.player.y + Math.sin(ang) * d };
      const c = clampToMap(raw.x, raw.y, 90);
      state.traps.push({
        x: c.x, y: c.y,
        originX: c.x, originY: c.y,
        patrolRx: 85 + Math.random() * 65,
        patrolRy: 65 + Math.random() * 55,
        patrolSpeed: 1.05 + Math.random() * 0.55,
        phaseOffset: Math.random() * Math.PI * 2,
        spinAngle: Math.random() * Math.PI * 2,
        r: 46, dmg: 10 + phase * 2, hitCd: 0, seed: Math.random() * 10,
        isSpinningTrap: true,
      });
    }
    return;
  }
  if(phase < 2) return;
  const count = Math.min(2 + Math.floor(phase/3), 6);
  for(let i=0; i<count; i++){
    const ang = Math.random() * Math.PI * 2;
    const d = 250 + Math.random() * 350;
    const raw = {x: state.player.x + Math.cos(ang) * d, y: state.player.y + Math.sin(ang) * d};
    const c = clampToMap(raw.x, raw.y, 50);
    state.traps.push({ x: c.x, y: c.y, r: 45, dmg: 8 + phase * 1.8, hitCd: 0, seed: Math.random()*10 });
  }
}
function startPhase(phase){ if(typeof state !== 'undefined' && state && state.player){ state.player.x = 0; state.player.y = 0; state.player.vx = 0; state.player.vy = 0; } if(typeof state !== 'undefined' && state && state.player) state.player.cooldowns = {};
  try {
    if (!archer3d.ready && !archer3d.failed) initArcher3D();
    if (archer3d.ready && archer3d.archer && state.player) {
      const _appSig = [save.gender || 'female', save.equippedSkin || 'default', save.equippedWing || '', (state.player && state.player.cls) || (save && save.cls) || 'archer'].join('|'); if (archer3d._lastPhaseAppSig !== _appSig) { archer3d._lastPhaseAppSig = _appSig; syncArcher3DAppearance(archer3d.archer, save.gender || 'female', save.equippedSkin || 'default', save.equippedWing || null, state.player.cls || (save && save.cls) || 'archer'); }
      syncArcher3DMeshPos(state.player, 0, 0);
      archer3d.archer.mesh.visible = true;
      archer3d.archer.update(0.016, false, false, 1);
    }
  } catch (e) {}
  const phaseSeq = ++state._phaseSeq || (state._phaseSeq = 1);
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = [];
  state.fx = []; state.traps = [];
  state.phaseInProgress = false;
  showWave(isBossPhase(phase) ? 'FASE ' + phase + ' ☠️' : 'FASE ' + phase);
  flashScreen();
  setTimeout(() => {
    if(state.gameOver || !state.gameStarted || state.mode !== 'campaign' || state._phaseSeq !== phaseSeq) return;
    if(isBossPhase(phase)){
      Audio.sfx.bossSpawn();
      state.enemies.push(createEnemy('boss', state.player.x + 300, state.player.y, phase));
      for(let i=0; i<3; i++){ const a = (i/3) * Math.PI * 2; state.enemies.push(createEnemy('skeleton', state.player.x + Math.cos(a)*320, state.player.y + Math.sin(a)*320, phase)); }
      showWave('CHEFE!'); flashScreen();
    } else {
      const count = phaseEnemyCount(phase);
      const pool = getPhasePool(phase);
      let _spIdx = 0; const _spawnBatch = () => { if(state.gameOver || !state.gameStarted || state.mode !== 'campaign' || state._phaseSeq !== phaseSeq) return; const _end = Math.min(count, _spIdx + 2); for(; _spIdx < _end; _spIdx++){ const a = Math.random() * Math.PI * 2; const r = 220 + Math.random() * 380; const type = pool[Math.floor(Math.random()*pool.length)]; state.enemies.push(createEnemy(type, state.player.x + Math.cos(a)*r, state.player.y + Math.sin(a)*r, phase)); } if(_spIdx < count) requestAnimationFrame(_spawnBatch); }; _spawnBatch();
    }
    spawnTraps(phase);
    state.phaseInProgress = true;
  }, 900);
}
function onPhaseClear(){
  if(state.transitioning) return;
  state.transitioning = true;
  state.phaseInProgress = false;
  const clearedPhase = state.phase;
  const goldReward = Math.max(4, Math.round((10 + clearedPhase * 4) * 0.30));
  const xpReward = 10 + clearedPhase * 3;
  const isBoss = isBossPhase(clearedPhase);
  const sMult = isBoss ? 2 : 1;
  const stoneReward = { white: Math.max(1, Math.round(7 * sMult * 0.5)), green: Math.max(1, Math.round(5 * sMult * 0.5)), yellow: 2 * sMult, red: Math.max(1, Math.round(2 * sMult * 0.5)) };
  save.gold += goldReward; save.xp += Math.round(xpReward * 3);
  addGems(stoneReward);
  setTimeout(() => { try { processLevelUps(); } catch(_){} }, 180);
  if(clearedPhase < CONFIG.maxPhases) save.phase = clearedPhase + 1;
  setTimeout(() => { try { persist(); } catch(_){} }, 650); setTimeout(() => { try { syncCloudSave(true); } catch(_){} }, 1200);
  Audio.sfx.phaseComplete();
  showWave('FASE ' + clearedPhase + ' COMPLETA!');
  setTimeout(() => {
    if(!state.gameStarted || state.gameOver) return;
    document.getElementById('pcTitle').textContent = 'FASE ' + clearedPhase + ' COMPLETA!';
    document.getElementById('pcSubtitle').textContent = isBoss ? '☠️ Chefe derrotado! (Recompensa em Dobro)' : 'Todos os inimigos eliminados';
    document.getElementById('pcRewards').innerHTML =
      coinIconSVG(14) + ' +' + goldReward + ' • +' + xpReward + ' XP' +
      '<div style="margin-top:6px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;font-size:12px">' +
      `<span>${stoneDiamond('white',13)} +${stoneReward.white}</span>` +
      `<span>${stoneDiamond('green',13)} +${stoneReward.green}</span>` +
      `<span>${stoneDiamond('yellow',13)} +${stoneReward.yellow}</span>` +
      `<span>${stoneDiamond('red',13)} +${stoneReward.red}</span></div>`;
    openModal('phaseCompleteModal');
  }, 3000);
}
function nextPhase(){
  closeModal('phaseCompleteModal'); Audio.sfx.click();
  if(state.phase >= CONFIG.maxPhases){ toast('Você zerou o jogo! Parabéns!'); state.transitioning = false; return; }
  const targetPhase = save.phase;
if (state && state.player && typeof state.player.maxHp === "number") { state.player.hp = state.player.maxHp; } 
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.fx = [];
  state.particles = [];
  state.phase = targetPhase;
  state.transitioning = false;
  startPhase(state.phase);
}
function returnToLobby(){
  try { if (window.OnlineSync) window.OnlineSync.disconnect(); } catch(_) {}
  clearBattle3DScene();
  closeModal('phaseCompleteModal');
  Audio.sfx.click();
  Audio.stopMusic();
  state.gameStarted = false;
  state.transitioning = false;
  state.phaseInProgress = false;
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
  state.player = null;
  document.getElementById('game').classList.remove('in-battle');
  showModePicker();
}
function openShopFromLobby(tab){ try{ renderShop(); renderSkins(); renderDiamondSkins(); switchShopTab(tab && tab !== 'equip' ? tab : 'diamond'); }catch(e){ console.error(e); } openModal('shopModal'); }
function openEquipFromLobby(){ try{ renderEquip(); }catch(e){ console.error(e); } openModal('equipModal'); }
function openForgeFromLobby(){ try{ renderForge(); }catch(e){ console.error(e); } openModal('forgeModal'); }
function openCheckinFromLobby(){ try{ renderCheckin(); }catch(e){ console.error(e); } openModal('checkinModal'); }

/* UPDATE */
function update(dt){
  state.time += dt;
  const p = state.player;
  if(!p || state.gameOver) return;
  if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)){
    p.vx = 0; p.vy = 0; p.dashing = 0;
    if(!state.arenaGathering && state.arenaCountdown > 0 && !(state.mode === 'duel' && window._epicosGate && !window._epicosGate.done)){
      state.arenaCountdown -= dt;
      if(state.arenaCountdown <= 0){
        state.arenaCountdown = 0;
        showWave('⚔️ LUTE!');
        flashScreen();
      }
    }
    return;
  }
  for(const k in p.cooldowns) if(p.cooldowns[k] > 0) p.cooldowns[k] -= dt;
  for(const k in p.buffs) if(p.buffs[k] > 0) p.buffs[k] -= dt;
  if(p.hitFlash > 0) p.hitFlash -= dt;
  if(p.dashCd > 0) p.dashCd -= dt;
  if(p.manualAtkCd > 0) p.manualAtkCd -= dt;
  if(p.atkAnim > 0) p.atkAnim -= dt;
  const isSpectating = ((state.mode === 'brawl' || state.mode === 'dungeon' || state.playerDying) && p.hp <= 0);
  document.getElementById('stun-vignette').classList.toggle('show', !isSpectating && p.stun > 0);
  if(!isSpectating){
  p.mp = Math.min(p.maxMp, p.mp + Math.max(6, p.maxMp * 0.03) * dt);
  p.hp = Math.min(p.maxHp, p.hp + Math.max(1, p.maxHp * 0.005) * dt);

  const eqSkin = SKINS[save.equippedSkin] || SKINS.default;
  if(eqSkin.currency === 'diamond' && Math.random() < 0.45){
    const fxCol = eqSkin.fx === 'fire' ? (Math.random()<0.5?'#ff5722':'#ffd740')
                : eqSkin.fx === 'lightning' ? '#00e5ff'
                : eqSkin.fx === 'darkfire' ? '#d500f9'
                : eqSkin.fx === 'phoenix' ? '#ffab00'
                : '#80d8ff';
    state.particles.push({ x: p.x + rand(-14,14), y: p.y + rand(-12,12), vx: rand(-15,15), vy: rand(-55,-20), color: fxCol, life: 0.55, maxLife: 0.55, r: rand(2,4.2) });
  }

  let moving = false;
  if(!state.ghosts) state.ghosts = [];
  for(let gi = state.ghosts.length - 1; gi >= 0; gi--){
    state.ghosts[gi].life -= dt;
    if(state.ghosts[gi].life <= 0) state.ghosts.splice(gi, 1);
  }
  if(p.dashing > 0){
    p.dashing -= dt;
    p.x += p.dashVx * dt; p.y += p.dashVy * dt;
    resolveCampaignTreeCollisions(p);
    p.x = Math.max(MAP_BOUNDS.minX + p.r, Math.min(MAP_BOUNDS.maxX - p.r, p.x));
    p.y = Math.max(MAP_BOUNDS.minY + p.r, Math.min(MAP_BOUNDS.maxY - p.r, p.y));
    p.walkAnim += dt * 18;
    if(state.ghosts.length < 8) state.ghosts.push({ x: p.x, y: p.y, facing: p.facing, walkAnim: p.walkAnim, life: 0.22, maxLife: 0.22, cls: p.cls, skinKey: save.equippedSkin });
    if(Math.random() < 0.7) particle(p.x, p.y, '#8bd4ff', 2, 60, 0.35);
    if(p.dashing <= 0){ p.dashVx = 0; p.dashVy = 0; }
    p.vx = 0; p.vy = 0;
    moving = true;
  } else if(p.stun > 0 && !(p.buffs && p.buffs.warriorShield > 0)){
    p.stun -= dt;
    p.vx = 0; p.vy = 0;
  } else {
    if(p.buffs && p.buffs.warriorShield > 0){
      p.slow = 0;
      p.stun = 0;
    }
    const _wShieldSpd = (p.buffs && p.buffs.warriorShield > 0) ? (state.mode === 'duel' ? 1.45 : 1.28) : 1;
    if(_wShieldSpd > 1) p.slow = 0;
    let jx = state.input.joy.x, jy = state.input.joy.y; if (typeof archer3d === "object" && archer3d && archer3d.freeCamInit && typeof archer3d.camYaw === "number") { const cy = archer3d.camYaw, fwd = -jy, str = jx; jx = Math.sin(cy) * fwd - Math.cos(cy) * str; jy = Math.cos(cy) * fwd + Math.sin(cy) * str; }
    const joyMag = Math.hypot(jx, jy);
    if(joyMag > 0.02){
      const nx = jx / joyMag, ny = jy / joyMag;
      const strength = Math.min(1, Math.pow(joyMag, 0.78));
      const mobBoost = 1.18;
      p.vx = nx * p.speed * _wShieldSpd * mobBoost * strength;
      p.vy = ny * p.speed * _wShieldSpd * mobBoost * strength;
      p.facing = Math.atan2(ny, nx);
      moving = true;
    } else { p.vx *= 0.55; p.vy *= 0.55; if(Math.abs(p.vx)<2) p.vx=0; if(Math.abs(p.vy)<2) p.vy=0; }
    let kx = 0, ky = 0;
    if(state.keys['w'] || state.keys['arrowup']) ky -= 1;
    if(state.keys['s'] || state.keys['arrowdown']) ky += 1;
    if(state.keys['a'] || state.keys['arrowleft']) kx -= 1;
    if(state.keys['d'] || state.keys['arrowright']) kx += 1;
    if(kx || ky){ const m = Math.hypot(kx, ky); p.vx = (kx/m)*p.speed*_wShieldSpd; p.vy = (ky/m)*p.speed*_wShieldSpd; p.facing = Math.atan2(p.vy, p.vx); moving = true; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    resolveCampaignTreeCollisions(p);
    const c = clampToMap(p.x, p.y, p.r); p.x = c.x; p.y = c.y;
    if(moving) p.walkAnim += dt * (getActiveMount() ? 15 : 12); else p.walkAnim *= 0.85;

    const actMt = getActiveMount();
    if(moving && actMt && actMt.currency === 'diamond' && Math.random() < 0.65){
      state.particles.push({ x: p.x + rand(-10,10), y: p.y + 12, vx: rand(-25,25), vy: rand(-35,-10), color: Math.random()<0.5?actMt.mane:actMt.accent, life: 0.45, maxLife: 0.45, r: rand(2.5,4.5) });
    }
  }
  }

  archer3d.isMoving = !!(p.dashing > 0 || Math.hypot(p.vx || 0, p.vy || 0) > 4 || (typeof joy !== 'undefined' && joy.active && Math.hypot(joy.dx || 0, joy.dy || 0) > 0.12));
  updateArcher3D(dt);

  state.enemies.forEach(e => updateEnemy(e, dt));
  if (state.mode === 'campaign' && state.enemies.length > 0) {
    const alive = state.enemies.filter(e => e && e.hp > 0 && !e.isDailyBoss);
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      const ra = a.r || 18;
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j];
        const rb = b.r || 18;
        const minSep = ra + rb + 14;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < minSep) {
          const ang = d > 1e-3 ? Math.atan2(dy, dx) : ((i * 2.39996 + j) % (Math.PI * 2));
          const push = (minSep - d) * 0.52;
          const px = Math.cos(ang) * push;
          const py = Math.sin(ang) * push;
          a.x -= px; a.y -= py;
          b.x += px; b.y += py;
        }
      }
    }
    if (typeof archer3d !== 'undefined' && archer3d.campaignColliders && typeof world2Dto3D === 'function') {
      const o0 = world2Dto3D(0, 0);
      const sx = world2Dto3D(1, 0);
      const sy = world2Dto3D(0, 1);
      const dxP = (o0 && sx) ? (sx.wx - o0.wx) : 0;
      const dzP = (o0 && sy) ? (sy.wz - o0.wz) : 0;
      const p3 = (o0 && state.player) ? world2Dto3D(state.player.x, state.player.y) : null;
      const prx = p3 ? (p3.wx - o0.wx) : 0;
      const prz = p3 ? (p3.wz - o0.wz) : 0;
      if (o0 && Math.abs(dxP) > 1e-6 && Math.abs(dzP) > 1e-6) {
        const steerStep = Math.min(0.08, Math.max(0.016, dt || 0.016)) * 4.2;
        for (const e of alive) {
          const m3 = world2Dto3D(e.x, e.y);
          if (!m3) continue;
          let rx = m3.wx - o0.wx;
          let rz = m3.wz - o0.wz;
          const mobR3D = 0.72;
          let moved = false;
          for (const c of archer3d.campaignColliders) {
            const dx = rx - c.x;
            const dz = rz - c.z;
            const d = Math.hypot(dx, dz);
            const senseD = c.r + mobR3D + 1.45;
            if (d < senseD) {
              const nx = d > 1e-4 ? dx / d : 1;
              const nz = d > 1e-4 ? dz / d : 0;
              if (!e._avoidDir) {
                const toPx = prx - rx;
                const toPz = prz - rz;
                const cross = nx * toPz - nz * toPx;
                e._avoidDir = cross >= 0 ? 1 : -1;
              }
              const tx = -nz * e._avoidDir;
              const tz = nx * e._avoidDir;
              const weight = 1 - (d / senseD);
              rx += tx * steerStep * (0.65 + weight);
              rz += tz * steerStep * (0.65 + weight);
              moved = true;
            }
            const minD = c.r + mobR3D;
            const ndx = rx - c.x;
            const ndz = rz - c.z;
            const nd = Math.hypot(ndx, ndz);
            if (nd < minD) {
              rx = c.x + (nd > 1e-4 ? ndx / nd : 1) * minD;
              rz = c.z + (nd > 1e-4 ? ndz / nd : 0) * minD;
              moved = true;
            }
          }
          if (!moved) e._avoidDir = 0;
          if (archer3d.campaignArenaRadius) {
            const maxR = Math.max(2, archer3d.campaignArenaRadius - mobR3D);
            const dr = Math.hypot(rx, rz);
            if (dr > maxR) {
              rx = (rx / dr) * maxR;
              rz = (rz / dr) * maxR;
              moved = true;
            }
          }
          if (moved) {
            e.x = rx / dxP;
            e.y = rz / dzP;
          }
        }
      }
    }
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);

  for(const trap of state.traps){
    if(trap.isSpinningTrap){
      trap.phaseOffset += (trap.patrolSpeed || 1.2) * dt;
      trap.x = trap.originX + Math.cos(trap.phaseOffset) * (trap.patrolRx || 90);
      trap.y = trap.originY + Math.sin(trap.phaseOffset * 1.3) * (trap.patrolRy || 70);
      const tc = clampToMap(trap.x, trap.y, trap.r + 12);
      trap.x = tc.x; trap.y = tc.y;
      trap.spinAngle = (trap.spinAngle || 0) + 7.5 * dt;
    }
    if(trap.hitCd > 0) trap.hitCd -= dt;
    if(p.hp > 0 && trap.hitCd <= 0 && dist(p, trap) < trap.r + p.r && p.stun <= 0 && p.dashing <= 0){
      trap.hitCd = 3.0;
      if(isWarriorImmune(p)){ floatWarriorImmune(p); return; }
      const dmg = applyDefense(trap.dmg, p.def);
      p.hp -= dmg; p.hitFlash = 0.2; p.stun = trap.isSpinningTrap ? 1.8 : 1.0;
      Audio.sfx.trap();
      damageNum(p.x, p.y - 30, Math.round(dmg), '#ff8800');
      floatText(p.x, p.y - 55, trap.isSpinningTrap ? '⚠️ ATORDOADO!' : '⚠️ PARALISADO!', '#ff8800');
      particle(p.x, p.y, '#ff8800', 20, 180, 0.7);
      state.camera.shake = Math.max(state.camera.shake, 10);
      if(p.hp <= 0){ playerDeath(); return; }
    }
  }

  for(let i = state.projectiles.length-1; i >= 0; i--){
    const pr = state.projectiles[i];
    const prevMeshPos = pr.mesh3d ? pr.mesh3d.position.clone() : null;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    if(pr.life <= 0){
      removeProjectile3DMesh(pr);
      state.projectiles.splice(i,1);
      continue;
    }
    if(pr.isFireball && !pr.mesh3d && pr.owner && pr.owner.isPlayer && shouldUseArcher3D(pr.owner)) attach3DArrowToProjectile(pr, !!pr.isMulti);
    if(pr.mesh3d){
      const { wx, wz } = world2Dto3D(pr.x, pr.y);
      const elapsed = Math.max(0, (pr.maxLife || 1.0) - pr.life);
      const prog = Math.min(1, elapsed / 0.24);
      const startWy = typeof pr.startWy === 'number' ? pr.startWy : 1.12;
      const targetWy = typeof pr.targetWy === 'number' ? pr.targetWy : 0.58;
      const wy = startWy + (targetWy - startWy) * prog;
      pr.mesh3d.position.set(wx, wy, wz);
      if(pr.isFireball3d){
        if(pr.mixer3d) pr.mixer3d.update(dt);
        if(pr.fireSpinMesh) pr.fireSpinMesh.rotation.y += dt * 4.5;
        if(pr.fireTrail3d) pr.fireTrail3d.scale.z = 0.92 + Math.sin(performance.now() * 0.03) * 0.16;
        if(Math.random() < 0.85){
          const backAng = (pr.ang || 0) + Math.PI;
          const bx = pr.x + Math.cos(backAng) * 24 + (Math.random() - 0.5) * 10;
          const by = pr.y + Math.sin(backAng) * 24 + (Math.random() - 0.5) * 10;
          particle(bx, by, Math.random() < 0.65 ? '#fde047' : '#fef08a', 2, 18, 0.24);
        }
      } else if(prevMeshPos){
        const delta3d = pr.mesh3d.position.clone().sub(prevMeshPos);
        if(delta3d.lengthSq() > 1e-8){
          pr.mesh3d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta3d.normalize());
        }
      }
    }
    if(pr.owner && pr.owner.isPlayer){
      if(pr.mesh3d && !pr.isFireball3d && Math.random() < 0.7) particle(pr.x, pr.y, pr.isMulti ? '#34d399' : '#fde047', 1, 22, 0.22);
      else if(!pr.invisible && Math.random() < 0.6) particle(pr.x, pr.y, pr.color, 1, 25, 0.25);
      for(const e of state.enemies){
        if(!isHostileToPlayer(e)) continue;
        if(dist(pr, e) < e.r + pr.r){
          if(pr.explodeRadius){
            state.enemies.forEach(en => { if(isHostileToPlayer(en) && dist(en, pr) < pr.explodeRadius) dealDamage(en, pr.dmg); });
            state.fx.push({type:'meteorImpact', x:pr.x, y:pr.y, life:1.05, maxLife:1.05, radius:pr.explodeRadius, color:'#ff6d00'});
            state.fx.push({type:'ring', x:pr.x, y:pr.y, life:0.45, maxLife:0.45, radius:pr.explodeRadius, color:'#ffd54f'});
            particle(pr.x, pr.y, '#ffab40', 30, 300, 0.75);
            state.camera.shake = Math.max(state.camera.shake, 7);
            removeProjectile3DMesh(pr);
            state.projectiles.splice(i,1); break;
          } else {
            dealDamage(e, pr.dmg);
            if(pr.mesh3d){
              spawn3DImpactVFX(pr.x, pr.y, pr.isMulti);
              state.fx.push({type:'ring', x:pr.x, y:pr.y, life:0.22, maxLife:0.22, radius:pr.isMulti ? 26 : 20, color:pr.isMulti ? '#34d399' : '#fde047'});
              particle(pr.x, pr.y, pr.isMulti ? '#34d399' : '#fde047', 12, 160, 0.42);
              removeProjectile3DMesh(pr);
            } else {
              particle(pr.x, pr.y, pr.color, 8, 120, 0.4);
            }
            state.projectiles.splice(i,1); break;
          }
        }
      }
    }
  }

  for(let i = state.enemyProjectiles.length-1; i >= 0; i--){
    const pr = state.enemyProjectiles[i];
    if(pr.homingTurnRate && (pr.homingLife || 0) > 0 && p && p.hp > 0 && dist(pr, p) > 75){
      pr.homingLife -= dt;
      const curAng = Math.atan2(pr.vy, pr.vx);
      const spd = Math.hypot(pr.vx, pr.vy) || 240;
      const targetAng = Math.atan2(p.y - pr.y, p.x - pr.x);
      let diff = targetAng - curAng;
      while(diff > Math.PI) diff -= Math.PI * 2;
      while(diff < -Math.PI) diff += Math.PI * 2;
      const maxTurn = pr.homingTurnRate * dt;
      const newAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
      pr.vx = Math.cos(newAng) * spd;
      pr.vy = Math.sin(newAng) * spd;
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    if(pr.life <= 0){ state.enemyProjectiles.splice(i,1); continue; }
    if(Math.random() < 0.5) particle(pr.x, pr.y, pr.color, 1, 30, 0.3);
    let projConsumed = false;
    if(pr.isBrawlProj){
      for(const en of state.enemies){
        if(en === pr.owner || en.hp <= 0 || !en.isBrawlHero) continue;
        if((en.team || 'red') === (pr.team || 'red')) continue;
        if(dist(pr, en) < en.r + pr.r){
          dealDamage(en, pr.dmg, pr.owner);
          particle(pr.x, pr.y, pr.color, 10, 140, 0.4);
          state.enemyProjectiles.splice(i,1);
          projConsumed = true;
          break;
        }
      }
      if(projConsumed) continue;
      if(pr.team === 'blue') continue; // Projéteis do seu time não acertam você!
    }
    if(!pr.netVisual && p.hp > 0 && dist(pr, p) < p.r + pr.r && p.dashing <= 0){
      if(isWarriorImmune(p)){ floatWarriorImmune(p); state.projectiles.splice(i, 1); continue; }
      const actual = pr.isTowerBossProj ? calcTowerBossHitDmg(pr.dmg, p, pr.towerFloor, pr.hpPct || 0.12) : applyDefense(pr.dmg, p.def);
      p.hp -= actual; p.hitFlash = 0.15;
      Audio.sfx.playerHurt();
      damageNum(p.x, p.y - 30, Math.round(actual), '#ff4444');
      particle(pr.x, pr.y, pr.color, 15, 180, 0.5);

      state.camera.shake = Math.max(state.camera.shake, 8);
      state.enemyProjectiles.splice(i,1);
      if(p.hp <= 0){ playerDeath(); return; }
    }
  }

  for(let i = state.fx.length-1; i >= 0; i--){
    const fx = state.fx[i];
    fx.life -= dt;
    fx.tickCd = (fx.tickCd || 0) - dt;
    if(fx.type === 'towerDashWarn' && fx.life <= 0.05 && !fx.hit){
      fx.hit = true;
      const b = fx.boss;
      if(b && b.hp > 0){
        const cl = clampToMap(fx.x2, fx.y2, b.r || 42);
        const p = state.player;
        if(p && p.hp > 0 && p.dashing <= 0 && pointToSegmentDist(p, b.x, b.y, cl.x, cl.y) < 52 + p.r){
          const actual = isWarriorImmune(p) ? 0 : calcTowerBossHitDmg(fx.dmg, p, b.towerFloor || 1, 0.42);
          if(actual > 0) p.hp -= actual; else floatWarriorImmune(p); p.hitFlash = 0.18; Audio.sfx.playerHurt();
          damageNum(p.x, p.y - 30, Math.round(actual), '#ff1744');
          if(p.hp <= 0){ playerDeath(); return; }
        }
        state.fx.push({ type:'dash', from:{x:b.x, y:b.y}, to:{x:cl.x, y:cl.y}, life:0.35, maxLife:0.35, color:'#ff1744' });
        b.x = cl.x; b.y = cl.y;
      }
    }
    if(fx.type === 'towerBlastWarn' && fx.life <= 0.05 && !fx.hit){
      fx.hit = true;
      const p = state.player;
      if(p && p.hp > 0 && p.dashing <= 0 && dist(p, fx) < fx.radius){
        const actual = isWarriorImmune(p) ? 0 : calcTowerBossHitDmg(fx.dmg, p, fx.towerFloor || 1, 0.48);
        if(actual > 0) p.hp -= actual; else floatWarriorImmune(p); p.hitFlash = 0.2; Audio.sfx.playerHurt();
        damageNum(p.x, p.y - 30, Math.round(actual), '#ff1744');
        if(p.hp <= 0){ playerDeath(); return; }
      }
      state.fx.push({ type:'meteorImpact', x:fx.x, y:fx.y, life:0.5, maxLife:0.5, radius:fx.radius, color:'#ff1744' });
      particle(fx.x, fx.y, '#ff5252', 28, 260, 0.7);
      state.camera.shake = Math.max(state.camera.shake, 14);
    }
    if(fx.type === 'wultSword' && fx.life < fx.maxLife - (fx.delay || 0.36) && !fx.hit){
      fx.hit = true;
      state.enemies.forEach(e => {
        if(isHostileToPlayer(e) && dist(e, fx) < fx.radius){
          dealDamage(e, fx.dmg);
          e.stun = Math.max(e.stun || 0, 1.2);
        }
      });
      for(let k=0; k<3; k++){ particle(fx.x + rand(-34,34), fx.y + rand(-34,34), k===0?'#fef08a':k===1?'#f59e0b':'#ef4444', 24, 340, 1.0); }
      state.fx.push({type:'ring', x:fx.x, y:fx.y, life:0.7, maxLife:0.7, radius:fx.radius, color:'#f59e0b'});
      state.camera.shake = 24;
      flashScreen();
      Audio.sfx.hit();
    }
    if(fx.type === 'meteor' && fx.life < fx.maxLife - 0.4 && !fx.hit){
      fx.hit = true;
      state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, fx) < fx.radius) dealDamage(e, fx.dmg); });
      for(let k=0; k<3; k++){ particle(fx.x + rand(-30,30), fx.y + rand(-30,30), k===0?'#ffdd00':k===1?'#ff6600':'#ff2200', 25, 350, 1.2); }
      state.fx.push({type:'meteorImpact', x:fx.x, y:fx.y, life:0.8, maxLife:0.8, radius:fx.radius, color:'#ff6600'});
      state.camera.shake = 22;
      flashScreen();
      Audio.sfx.hit();
    }
    if(fx.type === 'trap'){
      if(fx.tickCd <= 0){
        fx.tickCd = 0.5;
        let hit = false;
        state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, fx) < fx.radius){ dealDamage(e, fx.dmg); e.slow = 2; hit = true; } });
        if(hit){
          state.fx.push({type:'trapPulse', x:fx.x, y:fx.y, life:0.35, maxLife:0.35, radius:fx.radius*0.9, color:'#ffaa00'});
          for(let k=0; k<6; k++){ const a = (k/6) * Math.PI*2 + Math.random(); particle(fx.x + Math.cos(a)*30, fx.y + Math.sin(a)*30, '#c9c9c9', 4, 120, 0.4); }
        }
      }
    }
    if(fx.type === 'rain'){
      fx.tickCd2 = (fx.tickCd2 || 0) - dt;
      if(fx.tickCd2 <= 0){
        fx.tickCd2 = 0.12;
        const ax = fx.x + rand(-fx.radius, fx.radius);
        const ay = fx.y + rand(-fx.radius, fx.radius);
        state.fx.push({ type:'arrow', x: ax, y: ay - 200, targetY: ay, life: 0.4, maxLife: 0.4, color: '#b8ffc8' });
      }
      if(fx.tickCd <= 0){
        fx.tickCd = 0.3;
        state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, fx) < fx.radius){ dealDamage(e, fx.dmg); particle(e.x, e.y, '#b8ffc8', 6, 150, 0.4); } });
      }
    }
    if(fx.type === 'mageGlyph'){
      if(fx.tickCd <= 0){
        fx.tickCd = 0.5;
        state.enemies.forEach(e => {
          if(isHostileToPlayer(e) && dist(e, fx) <= fx.radius){
            dealDamage(e, fx.dmg);
            e.slow = Math.max(e.slow || 0, 1.5);
          }
        });
      }
    }
    if(fx.life <= 0) state.fx.splice(i,1);
  }

  for(let i = state.particles.length-1; i >= 0; i--){ const pa = state.particles[i]; pa.x += pa.vx*dt; pa.y += pa.vy*dt; pa.vx *= 0.95; pa.vy *= 0.95; pa.life -= dt; if(pa.life <= 0) state.particles.splice(i,1); }
  for(let i = state.damageNums.length-1; i >= 0; i--){ const d = state.damageNums[i]; d.y += d.vy*dt; d.vy *= 0.95; d.life -= dt; if(d.life <= 0) state.damageNums.splice(i,1); }
  for(let i = state.floatingTexts.length-1; i >= 0; i--){ const ft = state.floatingTexts[i]; ft.y += ft.vy*dt; ft.life -= dt; if(ft.life <= 0) state.floatingTexts.splice(i,1); }

  if(state.ambientParticles.length < 30 && Math.random() < 0.15){
    const side = Math.floor(Math.random() * 4);
    let ax, ay;
    if(side === 0){ ax = p.x - W/2 - 50; ay = p.y + rand(-H/2, H/2); }
    else if(side === 1){ ax = p.x + W/2 + 50; ay = p.y + rand(-H/2, H/2); }
    else if(side === 2){ ax = p.x + rand(-W/2, W/2); ay = p.y - H/2 - 50; }
    else { ax = p.x + rand(-W/2, W/2); ay = p.y + H/2 + 50; }
    state.ambientParticles.push({ x: ax, y: ay, vx: rand(30, 80) * (side === 1 ? -1 : 1), vy: rand(-10, 20), life: 4, maxLife: 4, type: Math.random() < 0.5 ? 'leaf' : 'dust', color: Math.random() < 0.5 ? '#8aa86a' : '#a89878', size: rand(2, 4), rot: Math.random() * Math.PI * 2, rotSpeed: rand(-3, 3) });
  }
  for(let i = state.ambientParticles.length-1; i >= 0; i--){
    const ap = state.ambientParticles[i];
    ap.x += ap.vx*dt; ap.y += ap.vy*dt;
    ap.vy += Math.sin(state.time*2 + ap.x*0.01) * 8 * dt;
    ap.rot += ap.rotSpeed * dt;
    ap.life -= dt;
    if(ap.life <= 0) state.ambientParticles.splice(i,1);
  }

  if(state.mode === 'sanctuary' && Array.isArray(state.sanctuaryOthers)){
      if (window.OnlineSync) {
        const _peers = window.OnlineSync.updatePeers(typeof dt === 'number' ? dt : 0.016);
    for (let i = state.sanctuaryOthers.length - 1; i >= 0; i--) { if (!_peers.has(state.sanctuaryOthers[i].id)) state.sanctuaryOthers.splice(i, 1); }
        _peers.forEach((p, pid) => {
          let ex = state.sanctuaryOthers.find(o => o.id === pid);
          if (!ex) {
            ex = { id: pid, name: (p.tgt && p.tgt.name) || 'Herói', cls: (p.tgt && p.tgt.cls) || 'archer', x: p.cur.x, y: p.cur.z, _sx: p.cur.x, _sy: p.cur.z, _toX: p.cur.x, _toY: p.cur.z, hp: (p.tgt && p.tgt.hp) || 100 };
            state.sanctuaryOthers.push(ex);
          } else {
            ex._toX = p.cur.x; ex._toY = p.cur.z; ex.x = p.cur.x; ex.y = p.cur.z;
            if (p.tgt && typeof p.tgt.hp === 'number') ex.hp = p.tgt.hp;
          }
        });
      }
    const nowMs = Date.now();
      for(const op of state.sanctuaryOthers){
        const toX = typeof op._toX === 'number' ? op._toX : (Number(op.x) || 0);
        const toY = typeof op._toY === 'number' ? op._toY : (Number(op.y) || 0);
        if(typeof op._sx !== 'number'){
          op._fromX = toX; op._fromY = toY;
          op._sx = toX; op._sy = toY;
          op._dur = 200; op._recvAt = nowMs;
        }
        const stepDt = Math.min(0.05, Math.max(0.001, (nowMs - (op._lastStepMs || nowMs)) / 1000));
        op._lastStepMs = nowMs;
        const distRem = Math.hypot(toX - op._sx, toY - op._sy);
        if(distRem > 650){
          op._fromX = toX; op._fromY = toY;
          op._sx = toX; op._sy = toY;
        } else if(distRem > 0.25){
          const alpha = 1 - Math.exp(-22 * stepDt);
          op._sx = op._sx + (toX - op._sx) * alpha;
          op._sy = op._sy + (toY - op._sy) * alpha;
        } else {
          op._sx = toX;
          op._sy = toY;
        }
      if(Math.hypot(op.vx || 0, op.vy || 0) > 15){ op.walkAnim = (op.walkAnim || 0) + dt * 13; }
    }
  }
  const camTarget = (isSpectating ? (state.enemies.find(e => e.hp > 0 && ((e.isBrawlHero && e.team === 'blue') || e.isDungeonAlly)) || state.enemies.find(e => e.hp > 0) || p) : p);
  if(!Number.isFinite(state.camera.x)) state.camera.x = camTarget.x || 0;
  if(!Number.isFinite(state.camera.y)) state.camera.y = camTarget.y || 0;
  state.camera.x += ((camTarget.x || 0) - state.camera.x) * 8*dt;
  state.camera.y += ((camTarget.y || 0) - state.camera.y) * 8*dt;
  const camMinX = MAP_BOUNDS.minX + W/2, camMaxX = MAP_BOUNDS.maxX - W/2;
  const camMinY = MAP_BOUNDS.minY + H/2, camMaxY = MAP_BOUNDS.maxY - H/2;
  if(W < MAP_SIZE) state.camera.x = Math.max(camMinX, Math.min(camMaxX, state.camera.x));
  if(H < MAP_SIZE) state.camera.y = Math.max(camMinY, Math.min(camMaxY, state.camera.y));
  if(state.camera.shake > 0) state.camera.shake -= 30*dt;

  if(state.mode === 'dailyBoss'){
    if(!state.transitioning){
      state.dailyBossTimer = Math.max(0, state.dailyBossTimer - dt);
      updateDailyBossHUD();
      if(state.dailyBossTimer <= 0) finishDailyBoss();
    }
  } else if(state.mode === 'duel' || state.mode === 'tower' || state.mode === 'brawl' || state.mode === 'dungeon' || state.mode === 'sanctuary'){
    // Vitória / respawn tratados em killEntity
  } else {
    if(state.phaseInProgress && state.enemies.length === 0 && !state.transitioning) onPhaseClear();
  }

  document.getElementById('phaseNum').textContent = state.mode === 'dailyBoss' ? 'CHEFÃO DIÁRIO' : state.mode === 'tower' ? ('TORRE PISO ' + state.phase) : state.mode === 'sanctuary' ? '⛩️ SANTUÁRIO ONLINE' : state.mode === 'dungeon' ? ('MASMORRA ONDA ' + (state.dungeonWave || 1) + '/20') : state.mode === 'brawl' ? 'ARENA DE BATALHA' : state.mode === 'duel' ? 'ARENA ONLINE' : ('FASE ' + state.phase);
  updateRivalBar();
  try{ _epicosWalls(); }catch(err){ console.warn("paredes", err); }
  try{ updateFoeSlow(); updateFoeZones(dt); }catch(err){ console.warn("zonas IA", err); }
  try{ syncEnemyArrows(); }catch(err){ console.warn("flechas IA", err); }
  const _b3 = state.mode === 'brawl' ? getArena3v3AliveCounts() : null;
  document.getElementById('phaseInfo').textContent = state.mode === 'dailyBoss' ? 'Dano em 1 min' : state.mode === 'sanctuary' ? ('💀 ' + getSanctuaryKillsToday() + '/50 hoje • 👥 ' + ((state.sanctuaryOthers ? state.sanctuaryOthers.length : 0) + 1) + ' no mapa') : state.mode === 'dungeon' ? ((state.dungeonDiff === 'epic' ? '🔥 ÉPICA' : '🛡️ NORMAL') + ' • 👥 ' + getDungeonAliveCount() + '/' + (state.enemies.filter(e => e.isDungeonAlly).length + 1) + (isSpectating ? ' • 👁️ Assistindo' : '')) : state.mode === 'brawl' ? ('🔵 ' + _b3.blueAlive + '/3 × ' + _b3.redAlive + '/3 🔴' + (isSpectating ? ' • 👁️ Assistindo' : '')) : state.mode === 'duel' ? 'Duelo 1v1' : ('Inimigos: ' + state.enemies.length);
  updateHUD();
  updateDashButton();
  updateAttackButton();
  updateAbilityButtons();
}

function syncEnemyArrows(){
  if(!archer3d.ready || !archer3d.scene) return;
  const map = archer3d._foeArrows || (archer3d._foeArrows = new Map());
  const vivos = new Set(state.enemyProjectiles);
  for(const [pr, mesh] of map){ if(!vivos.has(pr)){ archer3d.scene.remove(mesh); map.delete(pr); } }
  const s = Math.sin(Math.atan2(archer3d.camY, archer3d.camZ)) || 1;
  for(const pr of state.enemyProjectiles){
    if(!pr.foeArrow) continue;
    let mesh = map.get(pr);
    if(!mesh){ mesh = build3DArrowGroup(pr.foeMulti); archer3d.scene.add(mesh); map.set(pr, mesh); }
    const p = world2Dto3D(pr.x, pr.y);
    mesh.position.set(p.wx, 1.0, p.wz);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(pr.vx, 0, pr.vy / s).normalize());
    pr.invisible = true;
  }
}

function castFoeZones(e, alvo, d, dt){
  e.trapCd = (e.trapCd || 0) + dt;
  e.rainCd = (e.rainCd || 0) + dt;
  if(!alvo || d > 420) return;
  const zonas = state.foeZones || (state.foeZones = []);
  const cor = (e.team || 'red') === 'blue' ? '#38bdf8' : '#ff5252';
  if(e.rainCd >= 16){
    e.rainCd = 0;
    zonas.push({ tipo:'rain', x:alvo.x, y:alvo.y, r:180, life:4, wait:0.8, dmg:e.dmg*0.6, owner:e, cor });
    state.fx.push({ type:'ring', x:alvo.x, y:alvo.y, life:0.8, maxLife:0.8, radius:180, color:cor });
    try{ spawn3DRainVFX(alvo.x, alvo.y); }catch(err){}
  } else if(e.trapCd >= 8){
    e.trapCd = 0;
    zonas.push({ tipo:'trap', x:alvo.x, y:alvo.y, r:100, life:8, wait:0.8, dmg:e.dmg*1.5, owner:e, cor });
    state.fx.push({ type:'ring', x:alvo.x, y:alvo.y, life:0.8, maxLife:0.8, radius:100, color:cor });
    try{ spawn3DTrapVFX(alvo.x, alvo.y); }catch(err){}
  }
}
function updateFoeZones(dt){
  const zonas = state.foeZones;
  if(!zonas || !zonas.length) return;
  for(let i = zonas.length - 1; i >= 0; i--){
    const z = zonas[i], dono = z.owner;
    if((state.mode !== 'brawl' && state.mode !== 'duel') || !state.enemies.includes(dono)){ zonas.splice(i, 1); continue; }
    z.life -= dt; z.wait -= dt;
    if(z.life <= 0){ zonas.splice(i, 1); continue; }
    if(z.wait > 0) continue;
    const time = dono.team || 'red';
    let acertou = false;
    const p = state.player;
    if(time !== 'blue' && p && p.hp > 0 && !state.playerDying && p.dashing <= 0 && !isWarriorImmune(p) && dist(z, p) < z.r + p.r){
      const real = applyDefense(z.dmg, p.def);
      p.hp -= real; p.hitFlash = 0.15; Audio.sfx.playerHurt();
      damageNum(p.x, p.y - 30, Math.round(real), '#ff4444');
      acertou = true;
      if(p.hp <= 0){ zonas.length = 0; playerDeath(); return; }
    }
    for(const o of state.enemies){
      if(o === dono || o.hp <= 0 || !o.isBrawlHero || (o.team || 'red') === time) continue;
      if(dist(z, o) < z.r + o.r){ dealDamage(o, z.dmg, dono); acertou = true; }
    }
    if(z.tipo === 'pull'){
      z.wait = 0.6;
    } else if(z.tipo === 'rain'){
      z.wait = 0.5;
      state.fx.push({ type:'ring', x:z.x, y:z.y, life:0.45, maxLife:0.45, radius:z.r, color:z.cor });
    } else if(acertou){
      zonas.splice(i, 1);
    } else {
      z.wait = 0.2;
      if((z.aviso = (z.aviso || 0) - 1) < 0){
        z.aviso = 4;
        state.fx.push({ type:'ring', x:z.x, y:z.y, life:0.7, maxLife:0.7, radius:z.r, color:z.cor });
      }
    }
  }
}

function wfxOk(){
  if(typeof archer3d === 'undefined' || !archer3d.scene) return false;
  WFX.iniciar(THREE, archer3d.scene, world2Dto3D);
  return true;
}
// puxa u para (x,y) em 0,3s e prende por 0,6s
function wPuxar(u, x, y){
  if(!u || u.hp <= 0 || u.dashing > 0 || u.isDungeonBoss || u.isDailyBoss) return;
  u.stun = Math.max(u.stun || 0, 0.6);
  const x0 = u.x, y0 = u.y; let i = 0;
  const iv = setInterval(() => {
    i++;
    const c = clampToMap(x0 + (x - x0) * i / 10, y0 + (y - y0) * i / 10, u.r || 20);
    u.x = c.x; u.y = c.y;
    if(u._tx !== undefined){ u._tx = c.x; u._ty = c.y; }
    if(i >= 10 || u.hp <= 0) clearInterval(iv);
  }, 30);
}
function wLento(u){
  if(u === state.player || u.isBrawlHero){ u._foeLentoAte = performance.now() + 1500; return; }
  if(u.isDuelRival || u.isDungeonBoss || u._wVel != null) return;
  u._wVel = u.speed; u.speed = u._wVel * 0.45;
  setTimeout(() => { u.speed = u._wVel; u._wVel = null; }, 1500);
}
function wNet(k, id, x, y){
  if(state.mode === 'dungeon'){ dungeonPendingActions.push({ type: 'wfx', k, x, y }); flushDungeonSync(); return; }
  if(netB && state.mode === 'brawl') netBrawlPost({ t: 'fx', o: id, k, x: netX(x), y });
}
function castFoeWarrior(e, alvo, d, dt){
  e.shieldCd = (e.shieldCd || 0) + dt;
  e.ultCd = (e.ultCd || 0) + dt;
  e.pullCd = (e.pullCd || 0) + dt;
  if(!alvo) return;
  if(e.shieldCd >= 9 && d < 300){
    e.shieldCd = 0;
    e._escudoAte = performance.now() + 3000;
    floatText(e.x, e.y - 34, 'ESCUDO REAL (3s)', '#fde047');
    if(wfxOk()) WFX.escudo(e, 3);
    wNet('shield', e.playerId, e.x, e.y);
  }
  if(e.pullCd >= 8 && d < 220){
    e.pullCd = 0;
    const time = e.team || 'red';
    const todos = [state.player, ...state.enemies.filter(o => o.isBrawlHero && o !== e)];
    const alvos = todos.filter(u => u && u.hp > 0 && (u === state.player ? 'blue' : (u.team || 'red')) !== time
      && dist(e, u) <= 270 && u.dashing <= 0 && !isWarriorImmune(u) && !(u._escudoAte > performance.now()));
    if(wfxOk()) WFX.puxao(e, alvos, 270);
    wNet('pull', e.playerId, e.x, e.y);
    alvos.forEach(u => {
      dealDamage(u, e.dmg * 1.4, e);
      if(u.netRemote || u.hp <= 0) return;
      const a = Math.atan2(u.y - e.y, u.x - e.x);
      wPuxar(u, e.x + Math.cos(a) * 75, e.y + Math.sin(a) * 75); wLento(u);
    });
  }
  if(e.ultCd >= 15 && d < 240){
    e.ultCd = 0;
    const cor = (e.team || 'red') === 'blue' ? '#38bdf8' : '#ff5252';
    (state.foeZones || (state.foeZones = [])).push({ tipo:'sword', x:alvo.x, y:alvo.y, r:195, life:1.15, wait:1, dmg:e.dmg*3, owner:e, cor });
    state.fx.push({ type:'ring', x:alvo.x, y:alvo.y, life:0.95, maxLife:0.95, radius:195, color:cor });
    if(wfxOk()) WFX.ult(alvo.x, alvo.y, 195, 1);
    wNet('ult', e.playerId, alvo.x, alvo.y);
  }
}

function _epicosWalls(){
  if ((state.mode !== 'duel' && state.mode !== 'brawl') || !state.player) return;
  const kx = 1 / archer3d.ppu, kz = kx / (Math.sin(Math.atan2(archer3d.camY, archer3d.camZ)) || 1);
  if (!(kx > 0) || !isFinite(kz)) return;
  const R = (archer3d.campaignArenaRadius || 24.65) - 2;
  for (const u of [state.player, ...state.enemies]) {
    let x = u.x * kx, z = u.y * kz;
    for (const c of (archer3d.campaignColliders || [])) {
      const dx = x - c.x, dz = z - c.z, min = c.r + 0.75, d = Math.hypot(dx, dz);
      if (d < min) { x = c.x + (d > 1e-4 ? dx/d : 1) * min; z = c.z + (d > 1e-4 ? dz/d : 0) * min; }
    }
    const dr = Math.hypot(x, z);
    if (dr > R) { x = x / dr * R; z = z / dr * R; }
    u.x = x / kx; u.y = z / kz;
  }
}
function updateFoeSlow(){
  const agora = performance.now();
  const p = state.player;
  const todos = state.enemies.filter(o => o && o.isBrawlHero);
  if(p) todos.push(p);
  for(const z of (state.foeZones || [])){
    if(z.tipo !== 'pull' || z.life <= 0 || state.mode !== 'brawl') continue;
    for(const u of todos){
      const time = u === p ? 'blue' : (u.team || 'red');
      if(time === (z.owner.team || 'red') || u.hp <= 0 || dist(z, u) >= z.r) continue;
      if(u === p && isWarriorImmune(p)) continue;
      u._foeLentoAte = agora + 1000;
    }
  }
  for(const u of todos){
    if(u._foeLentoAte > agora){
      if(u._foeVel == null){ u._foeVel = u.speed; u.speed = u._foeVel * 0.45; }
    } else if(u._foeVel != null){
      u.speed = u._foeVel; u._foeVel = null;
    }
  }
}

function updateRivalBar(){
  const box = document.getElementById('phaseBox');
  if(!box) return;
  let el = document.getElementById('rivalHud');
  if(!el){
    el = document.createElement('div');
    el.id = 'rivalHud';
    el.style.cssText = 'display:none;width:180px;margin:4px auto 0;text-align:center;font:bold 11px system-ui;color:#fff;text-shadow:0 1px 2px #000';
    el.innerHTML = '<div></div><div style="height:10px;margin-top:2px;background:rgba(0,0,0,.85);border:1px solid #000;border-radius:5px;overflow:hidden"><div style="height:100%;background:#ef4444"></div></div>';
    box.appendChild(el);
  }
  let rivais = [];
  if(state.mode === 'duel') rivais = state.enemies.filter(e => e && e.isDuelRival && e.hp > 0);
  else if(state.mode === 'brawl') rivais = state.enemies.filter(e => e && e.isBrawlHero && e.team !== 'blue' && e.hp > 0);
  if(rivais.length !== 1){ el.style.display = 'none'; return; }
  const r = rivais[0], max = Math.max(1, r.maxHp);
  el.style.display = 'block';
  el.firstChild.textContent = (r.name || 'Adversário') + ' ' + Math.round(r.hp) + '/' + Math.round(max);
  el.lastChild.firstChild.style.width = Math.min(100, r.hp / max * 100) + '%';
}

/* RENDERIZAÇÃO 3D ESTILIZADA */
function w2s(x, y){ return {x: x - state.camera.x + W/2, y: y - state.camera.y + H/2}; }
function hash2(x, y, s){ let h = x*374761393 + y*668265263 + s*1274126177; h = (h ^ (h>>13)) * 1274126177; return ((h ^ (h>>16)) & 0x7fffffff) / 0x7fffffff; }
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
  return;
  if(state.mode === 'brawl' || state.mode === 'duel'){
    const bgGrad = ctx2d.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#0f172a'); bgGrad.addColorStop(0.5, '#1e1b4b'); bgGrad.addColorStop(1, '#1c1024');
    ctx2d.fillStyle = bgGrad; ctx2d.fillRect(0, 0, W, H);
    const tileSize = 72;
    const camX = state.camera.x, camY = state.camera.y;
    const startTX = Math.floor((camX - W/2) / tileSize) - 1, endTX = Math.floor((camX + W/2) / tileSize) + 1;
    const startTY = Math.floor((camY - H/2) / tileSize) - 1, endTY = Math.floor((camY + H/2) / tileSize) + 1;
    for(let tx = startTX; tx <= endTX; tx++){
      for(let ty = startTY; ty <= endTY; ty++){
        const sx = tx * tileSize - camX + W/2, sy = ty * tileSize - camY + H/2;
        const wx = tx * tileSize, wy = ty * tileSize;
        const outside = Math.abs(wx) > 960 || Math.abs(wy) > 960;
        ctx2d.fillStyle = outside ? '#070a12' : ((tx + ty) % 2 === 0 ? '#1b2234' : '#161c2c');
        ctx2d.fillRect(sx, sy, tileSize, tileSize);
        if(!outside){
          ctx2d.strokeStyle = 'rgba(148,163,184,0.08)';
          ctx2d.strokeRect(sx, sy, tileSize, tileSize);
        }
      }
    }
    const c0 = w2s(0, 0);
    ctx2d.save();
    ctx2d.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx2d.lineWidth = 4;
    ctx2d.beginPath(); ctx2d.arc(c0.x, c0.y, 880, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.strokeStyle = 'rgba(239,68,68,0.35)';
    ctx2d.lineWidth = 2;
    ctx2d.beginPath(); ctx2d.arc(c0.x, c0.y, 260, 0, Math.PI * 2); ctx2d.stroke();
    ctx2d.restore();
    return;
  }
  if (!drawWorld._grassPat) {
    const off = document.createElement('canvas');
    off.width = 512; off.height = 512;
    const octx = off.getContext('2d');
    const tileSize = 64;
    for (let tx = 0; tx < 8; tx++) {
      for (let ty = 0; ty < 8; ty++) {
        const h = hash2(tx, ty, 1), h2 = hash2(tx, ty, 2), h3 = hash2(tx, ty, 3);
        const sx = tx * tileSize, sy = ty * tileSize;
        const g = 96 + Math.floor(h * 28), r = 54 + Math.floor(h2 * 18), b = 46 + Math.floor(h3 * 14);
        octx.fillStyle = `rgb(${r},${g},${b})`;
        octx.fillRect(sx, sy, tileSize, tileSize);
        if (h > 0.78) {
          const rx = sx + 16 + h2 * 32, ry = sy + 16 + h3 * 32;
          octx.fillStyle = 'rgba(0,0,0,.25)'; octx.beginPath(); octx.ellipse(rx+2, ry+3, 7, 4, 0, 0, Math.PI*2); octx.fill();
          octx.fillStyle = '#7d8580'; octx.beginPath(); octx.ellipse(rx, ry, 6, 4.5, 0, 0, Math.PI*2); octx.fill();
          octx.fillStyle = '#aab4ae'; octx.beginPath(); octx.ellipse(rx-1.5, ry-1.5, 2.5, 1.5, 0, 0, Math.PI*2); octx.fill();
        } else if (h > 0.35) {
          octx.strokeStyle = `rgb(${r-8},${g+24},${b-8})`; octx.lineWidth = 1.6;
          for (let i = 0; i < 3; i++) {
            const gx = sx + 10 + (h2 * 44 + i * 15) % 44, gy = sy + 12 + (h3 * 40 + i * 12) % 40;
            octx.beginPath();
            octx.moveTo(gx, gy); octx.lineTo(gx - 2.5, gy - 7);
            octx.moveTo(gx, gy); octx.lineTo(gx + 2.5, gy - 8);
            octx.stroke();
          }
        }
      }
    }
    drawWorld._grassPat = ctx2d.createPattern(off, 'repeat');
  }
  ctx2d.fillStyle = '#122012';
  ctx2d.fillRect(0, 0, W, H);
  const camX = state.camera.x, camY = state.camera.y;
  ctx2d.save();
  ctx2d.translate(-camX + W * 0.5, -camY + H * 0.5);
  ctx2d.fillStyle = drawWorld._grassPat || '#356235';
  ctx2d.fillRect(MAP_BOUNDS.minX, MAP_BOUNDS.minY, MAP_BOUNDS.maxX - MAP_BOUNDS.minX, MAP_BOUNDS.maxY - MAP_BOUNDS.minY);
  ctx2d.restore();
  drawEdgeMountains();
  const palmSpacing = 480;
  const palmCX0 = Math.floor((camX - W/2) / palmSpacing) - 1, palmCX1 = Math.floor((camX + W/2) / palmSpacing) + 1;
  const palmCY0 = Math.floor((camY - H/2) / palmSpacing) - 1, palmCY1 = Math.floor((camY + H/2) / palmSpacing) + 1;
  for(let px = palmCX0; px <= palmCX1; px++){
    for(let py = palmCY0; py <= palmCY1; py++){
      const h = hash2(px, py, 50);
      if(h < 0.6) continue;
      const worldX = px * palmSpacing + h * 200, worldY = py * palmSpacing + hash2(px, py, 51) * 200;
      if(worldX < MAP_BOUNDS.minX + 100 || worldX > MAP_BOUNDS.maxX - 100) continue;
      if(worldY < MAP_BOUNDS.minY + 100 || worldY > MAP_BOUNDS.maxY - 100) continue;
      const sx = worldX - camX + W/2, sy = worldY - camY + H/2;
      if(sx < -50 || sx > W+50 || sy < -80 || sy > H+50) continue;
      drawPalmTree(sx, sy, 1.0, hash2(px, py, 52));
    }
  }
  const fog = ctx2d.createRadialGradient(W/2, H/2, Math.min(W,H)*0.42, W/2, H/2, Math.max(W,H)*0.82);
  fog.addColorStop(0, 'rgba(0,0,0,0)'); fog.addColorStop(1, 'rgba(6,16,8,.52)');
  ctx2d.fillStyle = fog; ctx2d.fillRect(0, 0, W, H);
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
  // Boneco 2D cartoon removido por completo: renderiza apenas sombra sutil no chão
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

  /* Boneco 2D removido: apenas personagem 3D */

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
    const hpLabel = Math.max(0, Math.round(e.hp)) + '/' + Math.max(1, Math.round(e.maxHp));
      ctx2d.fillText((isBlue ? '● ' : '⚔ ') + (e.name || 'Jogador') + ' (' + hpLabel + ')', s.x, s.y - 76);
      const bw = 96, bh = 10, bx = s.x - bw/2, by = s.y - 70;
      const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      ctx2d.fillStyle = 'rgba(0,0,0,0.85)'; ctx2d.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx2d.fillStyle = isBlue ? '#38bdf8' : '#ef4444'; ctx2d.fillRect(bx, by, bw * pct, bh);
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
  } else if(false && fx.type === 'wultSword'){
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
    // Ponta da seta de mira
    ctx2d.fillStyle = col;
    ctx2d.beginPath();
    ctx2d.moveTo(len + 14, 0); ctx2d.lineTo(len - 6, -15); ctx2d.lineTo(len - 6, 15);
    ctx2d.closePath(); ctx2d.fill();
    ctx2d.restore();
  }
  ctx2d.restore();
}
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

setInterval(function updateArenaSplash(){
  const game = document.getElementById('game');
  if(!game) return;
  const ativo = (state.mode === 'brawl' || state.mode === 'duel') && state.gameStarted && !state.gameOver && (state.arenaGathering || state.arenaCountdown > 0);
  let el = document.getElementById('arenaSplash');
  if(!ativo){ if(el) el.remove(); return; }
  if(!el){
    el = document.createElement('div');
    el.id = 'arenaSplash';
    el.style.cssText = 'position:absolute;inset:0;z-index:100000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:radial-gradient(circle at 50% 40%,#1e293b 0%,#0b1020 55%,#05070f 100%);font-family:system-ui,sans-serif;text-align:center';
    el.innerHTML = `<svg width="96" height="108" viewBox="0 0 96 108">
      <path d="M48 4 L90 18 V52 C90 80 72 96 48 105 C24 96 6 80 6 52 V18 Z" fill="#111827" stroke="#fbbf24" stroke-width="4"/>
      <path d="M26 30 L66 76 M70 30 L30 76" stroke="#e2e8f0" stroke-width="6" stroke-linecap="round"/>
      <path d="M58 80 L74 66 M38 80 L22 66" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
    </svg>
    <div style="font-size:34px;font-weight:900;letter-spacing:8px;color:#fbbf24">ÉPICOS</div>
    <div style="font-size:12px;letter-spacing:4px;color:#94a3b8">ARENA</div>
    <div id="arenaSplashTxt" style="margin-top:10px;font-size:13px;font-weight:700;color:#e2e8f0"></div>
    <div id="arenaSplashNum" style="font-size:36px;font-weight:900;color:#fff;min-height:44px"></div>`;
    game.appendChild(el);
  }
  el.querySelector('#arenaSplashTxt').textContent = state.arenaGathering ? 'Aguardando jogadores...' : (state.mode === 'duel' && window._epicosGate && !window._epicosGate.done) ? 'Aperte PRONTO' : 'Prepare-se!';
  el.querySelector('#arenaSplashNum').textContent = (state.arenaGathering || (state.mode === 'duel' && window._epicosGate && !window._epicosGate.done)) ? '' : String(Math.max(1, Math.ceil(state.arenaCountdown)));
}, 100);

function drawArenaCountdownOverlay(){
  return;
  const cw = canvas.width, ch = canvas.height;
  ctx2d.save();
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

/* GAME LOOP */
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
    if(state.gameStarted && !state.gameOver) update(dt); netBrawlAfterUpdate();
  } catch(err){ console.error('update err:', err); }
  const inLobby = !state.gameStarted && document.getElementById('modePicker')?.classList.contains('show');
  if(inLobby && archer3d.canvas) archer3d.canvas.style.display = 'none';
  if(!inLobby){
    try { render(); } catch(err){ console.error('render err:', err); }
  }
}
requestAnimationFrame((t) => { state.lastT = t; requestAnimationFrame(gameLoop); });

/* UI: HUD / ABILITIES */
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
  const _atkImg = document.querySelector('#atkBtn .icon img');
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

/* JOYSTICK */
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

/* BOTÕES ATK / DASH */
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

/* TECLADO FÍSICO + TECLADO VIRTUAL HORIZONTAL */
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
  if(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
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

/* MODAIS */
function openModal(id){ if(id !== 'quickSkinWingModal' && id !== 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); if(id === 'pixModal'){ const sm = document.getElementById('shopModal'); if(sm) sm.classList.remove('show'); const fm = document.getElementById('firstRechargeModal'); if(fm) fm.classList.remove('show'); } const el = document.getElementById(id); if(el){ if(id === 'pixModal'){ el.style.zIndex = '99999'; el.style.display = 'flex'; } el.style.display = ''; el.classList.add('show'); } }
function closeModal(id){ if(id === 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el){ el.classList.remove('show'); el.style.display = 'none'; } }

/* TECLADO VIRTUAL HORIZONTAL (#vkb) */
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
function isPortraitRotated(){ return false; }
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
  inputEl.setAttribute('readonly','readonly');
  inputEl.setAttribute('inputmode','none');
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
      t.removeAttribute('readonly');
      t.removeAttribute('inputmode');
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

/* VERIFICAÇÃO DE NOMES DUPLICADOS (CASE-INSENSITIVE) */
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

/* TELA DE CARREGAMENTO (AGUARDA DOWNLOAD DOS MODELOS 3D + CENÁRIO) */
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
  if (/CRIANDO PERSONAGEM|CONECTANDO VIA (GOOGLE|FACEBOOK)/i.test(String(tagline || ""))) {
    if (typeof onDone === "function") onDone();
    return;
  }
  durationMs = /CARREGANDO (A PRÓXIMA )?FASE/i.test(String(tagline || "")) ? Math.min(Math.max(Number(durationMs) || 1200, 1200), 1800) : Math.max(Number(durationMs) || 0, 1800);
  const _origDone = onDone;
  onDone = function(){
    const _barPromise = (window._initialBootCompleted && typeof window.runUniqueBarInFrame === "function")
      ? window.runUniqueBarInFrame(2400, "")
      : Promise.resolve();
    _barPromise.then(() => {
    const p = (typeof window._ensurePhaseAssetsReady === "function") ? window._ensurePhaseAssetsReady() : Promise.resolve();
    Promise.race([p, new Promise(r => setTimeout(r, 8000))]).then(() => {
      if (Boolean(window._initialBootCompleted)) {
        document.documentElement.classList.remove('boot-splash-lock');
        const _spDone = document.getElementById('splash');
        if (_spDone) { _spDone.style.opacity = '0'; _spDone.style.pointerEvents = 'none'; _spDone.style.display = 'none'; }
      }
      window._splashBootRunning = false;
      document.documentElement.classList.remove("boot-splash-lock");
      if (typeof _origDone === "function") _origDone();
      if (/CARREGANDO (A PRÓXIMA )?FASE/i.test(String(tagline || ""))) {
        const _spWait = document.getElementById("splash");
        if (_spWait) {
          document.documentElement.classList.add("boot-splash-lock");
          _spWait.style.display = "flex";
          _spWait.style.opacity = "1";
          let _tries = 0;
          const _chkMobs = setInterval(() => {
            _tries++;
            const _hasMobs = typeof state !== "undefined" && state && Array.isArray(state.enemies) && state.enemies.length > 0;
            if (_hasMobs || _tries >= 32) {
              clearInterval(_chkMobs);
              document.documentElement.classList.remove("boot-splash-lock");
              _spWait.style.opacity = "0";
              _spWait.style.pointerEvents = "none";
              setTimeout(() => { if (!document.documentElement.classList.contains("boot-splash-lock")) _spWait.style.display = "none"; }, 320);
            }
          }, 150);
        }
      }
    });
    });
  };
  closeVKB();
  if(splashHideTimer){ clearTimeout(splashHideTimer); splashHideTimer = null; }
  const splash = document.getElementById('splash');
  const bar = document.getElementById('splashBar');
  const txt = document.getElementById('splashLoadTxt');
  const tag = document.getElementById('splashTagline');
  if(tag) tag.textContent = tagline || 'APRESENTA';
  splash.classList.remove('hide');
  document.documentElement.classList.add('boot-splash-lock');
  if(typeof splashHideTimer !== 'undefined' && splashHideTimer){ clearTimeout(splashHideTimer); splashHideTimer = null; }
  splash.classList.remove('hide');
  splash.style.display = 'flex';
  splash.style.opacity = '1';
  splash.style.visibility = 'visible';
  splash.style.pointerEvents = 'auto';
  if (Boolean(window._initialBootCompleted)) {
    const _fi = document.getElementById('folyIntroFrame');
    if (_fi && _fi.parentNode) _fi.parentNode.removeChild(_fi);
    const _lf = document.getElementById('epicosLoadFrame');
    splash.style.background = '#050814';
    if (_lf) { _lf.style.visibility = 'visible'; _lf.style.opacity = '1'; try { if(_lf.contentWindow && _lf.contentWindow.setLoadingProgress) _lf.contentWindow.setLoadingProgress(0, 'Carregando...'); } catch(_e){} }
  }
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

    if(!assetsReady && elapsed >= maxWaitMs){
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
      if(window._syncEpicosLoad) window._syncEpicosLoad();
      if(onDone) onDone();
      splashHideTimer = setTimeout(() => {
        splash.classList.add('hide');
        splashHideTimer = setTimeout(() => { splash.style.display = 'none'; splashHideTimer = null; }, 350);
      }, 350);
    }
  }
  splashTimer = requestAnimationFrame(step);
}

/* CRIAÇÃO DE PERSONAGEM */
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
  const info = {
    archer:['Arqueira', 'arqueira', 'Ataca de longe, rápida e precisa'],
    warrior:['Guerreira', 'guerreira', 'Luta de perto, mais vida e defesa']
  };
  for(const cls of ['archer', 'warrior']){
    const c = CLASSES[cls], [titulo, arte, desc] = info[cls];
    const card = document.createElement('div');
    card.className = 'cpCard' + (pendingClass === cls ? ' on' : '');
    card.innerHTML = `<img src="./assets/social/classe_${arte}.webp" alt=""><div class="cpInfo"><b>${titulo}</b><span>${desc}</span><i>Vida ${Math.round(c.hp)} &nbsp; Ataque ${Math.round(c.dmg)} &nbsp; Defesa ${c.def}</i></div>`;
    card.onclick = () => {
      pendingClass = cls;
      list.querySelectorAll('.cpCard').forEach(x => x.classList.toggle('on', x === card));
      Audio.sfx.click();
      updateConfirmBtn();
    };
    list.appendChild(card);
  }
}
function avisoNome(t){ const m = document.getElementById('cpMsg'); if(m) m.textContent = t; }
function showClassPicker(){
  closeVKB();
  closeModal('authModal'); stopAuthHeroesAnim(); closeModal('modePicker');
  if(save.cls){ showModePicker(); return; }
  try { preloadWarriorBase(); } catch (e) {}
try { preloadMageBase(); } catch (e) {}
  const cp = document.getElementById('classPicker'); if(cp.parentNode !== document.body) document.body.appendChild(cp);
  avisoNome('');
  openModal('classPicker');
  const cpId = document.getElementById('classPickerId');
  if(cpId) cpId.style.display = 'none';
  pendingClass = 'archer'; pendingName = ''; pendingGender = 'female';
  const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
  if(mb) mb.classList.remove('active'); if(fb) fb.classList.add('active');
  const nameInput = document.getElementById('charName');
  nameInput.value = '';
  nameInput.oninput = () => { pendingName = nameInput.value.trim(); avisoNome(''); updateConfirmBtn(); };
  for(const ev of ['keydown', 'keyup']) nameInput['on' + ev] = e => e.stopPropagation();
  renderClassCards();
  updateConfirmBtn();
  setTimeout(() => { if(!isPortraitRotated()){ nameInput.removeAttribute('readonly'); } else { nameInput.removeAttribute('readonly'); nameInput.removeAttribute('inputmode'); } }, 250);
}
document.getElementById('confirmCharBtn').addEventListener('click', async () => {
  if(!pendingClass){ avisoNome('Escolha a classe.'); return; }
  const cleanName = pendingName.replace(/\s+/g, ' ').trim();
  if(!/^[\p{L}\p{N} _.-]{3,16}$/u.test(cleanName)){ avisoNome('Use de 3 a 16 letras ou números.'); return; }
  if(/^(her[oó]i|heroi)$/i.test(cleanName)){ avisoNome('Escolha outro nome.'); return; }
  const btn = document.getElementById('confirmCharBtn');
  const solta = t => { avisoNome(t); btn.disabled = false; btn.textContent = 'CRIAR PERSONAGEM'; };
  btn.disabled = true; btn.textContent = 'Verificando nome...';
  try {
    const r = await fetchJsonTimeout(ARENA_API_URL + '/online/ranking', undefined, 8000);
    const eu = getPlayerUniqueId(), igual = cleanName.toLowerCase();
    if((r.players || []).some(p => p.id !== eu && String(p.name || '').toLowerCase() === igual)) return solta('Esse nome já está em uso. Tente outro.');
  } catch(e) { return solta('Sem conexão. Confira a internet e tente de novo.'); }
  solta('');
  window._srvAuto = 1; // servidor ja escolhido nesta tela
  closeVKB();
  save.charName = cleanName; save.cls = pendingClass; save.gender = pendingClass === 'mage' ? 'male' : 'female';
  save.profileIcon = (pendingClass === 'warrior') ? 'warrior_face' : (pendingClass === 'mage' ? 'mage_face' : 'archer_face');
  if(!save.createdAt) save.createdAt = Date.now();
  persist(); syncCloudSave(true); Audio.sfx.click();
  try {
    await fetchJsonTimeout(ARENA_API_URL + '/online/sync', {
        method:'POST', headers:{'Content-Type':'application/json', 'Authorization':'Bearer '+getSession()}, body: JSON.stringify(getMyOnlineProfile())
      }).catch(()=>{});
  } catch(e){}
  closeModal('classPicker');
  runLoadingScreen('CRIANDO PERSONAGEM...', 2200, () => {
    showModePicker();
    toast('Personagem criado: ' + cleanName, '#8bd48b');
  });
});

/* CENÁRIO VIVO + ANIMAÇÃO DO PERSONAGEM NA PÁGINA INICIAL */
let lobbyAnimId = null;
function drawLobbyBg(bg, w, h, t){
  bg.fillStyle = "#000";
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
      { cls:'archer',  label:'🏹 Arqueira',  gender:'female', skin:'default', wing:null, yaw:  0.30, ox: -60, hy: h * 0.54, sz: 132 },
      { cls:'warrior', label:'⚔️ Guerreira', gender:'female', skin:'default', wing:null, yaw:  0.0,  ox:  60, hy: h * 0.52, sz: 144 },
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

// Pré-carrega imediatamente o modelo base 3D e cenário para aparecerem rápido no lobby
try { preloadArcherBase(); } catch (e) {}
try { preloadWarriorBase(); } catch (e) {}
try { preloadMageBase(); } catch (e) {}
try { loadLobbyBgFromGLB(); } catch (e) {}
try { initArcherPreview3D(); } catch (e) {}

const PROFILE_ICONS = [
  { id: 'archer_face', name: 'Arqueira', cls: 'archer' },
  { id: 'warrior_face', name: 'Guerreira', cls: 'warrior' },
  
];
const _profileIconImgCache = {};
let _lastAvatarIconId = '';

function getDefaultProfileIconId() {
  const _c = (typeof save !== 'undefined' && save && save.cls) || 'archer'; return _c === 'warrior' ? 'warrior_face' : (_c === 'mage' ? 'mage_face' : 'archer_face');
}
function getFixedProfileIconDataURL(iconId) {
  const id = iconId || getDefaultProfileIconId();
  if (_profileIconImgCache[id] && _profileIconImgCache[id]._dataUrl) return _profileIconImgCache[id]._dataUrl;
  try {
    const cached = localStorage.getItem('epicos_profile_icon_v3_' + id);
    if (cached) return cached;
  } catch (e) {}
  return null;
}

function drawProfileIconToCanvas(targetCv, iconId) {
  if (!targetCv) return false;
  const ctx = targetCv.getContext('2d');
  if (!ctx) return false;
  const id = iconId || getDefaultProfileIconId();
  const iconCls = (id === 'warrior_face') ? 'warrior' : (id === 'mage_face' ? 'mage' : 'archer');
  const cachedUrl = getFixedProfileIconDataURL(id);
  if (cachedUrl) {
    let img = _profileIconImgCache[id];
    if (!img) {
      img = new Image();
      img._dataUrl = cachedUrl;
      img.src = cachedUrl;
      _profileIconImgCache[id] = img;
    }
    if (img.complete && img.naturalWidth > 0) {
      ctx.clearRect(0, 0, targetCv.width, targetCv.height);
      ctx.drawImage(img, 0, 0, targetCv.width, targetCv.height);
      return true;
    }
    img.onload = () => {
      ctx.clearRect(0, 0, targetCv.width, targetCv.height);
      ctx.drawImage(img, 0, 0, targetCv.width, targetCv.height);
    };
  }
  // Fallback visual imediato antes do 3D terminar de baixar na 1ª visita
  if (!targetCv._fallbackDrawn) {
    targetCv._fallbackDrawn = true;
    ctx.clearRect(0, 0, targetCv.width, targetCv.height);
    drawHeroModel(ctx, targetCv.width * 0.5, targetCv.height * 0.92, targetCv.width * 0.45, iconCls, 'default', 0, 0, 0, null, 0);
  }
  // Captura única e fixa apenas do rosto da personagem
  const off = document.createElement('canvas');
  off.width = 128; off.height = 128;
  const octx = off.getContext('2d');
  const ok = drawArcher3DPreview(octx, 64, 64, 128, {
    isPortrait: true,
    cls: iconCls,
    gender: 'female',
    skinKey: 'default',
    wingKey: null,
    isMounted: false,
    yaw: 0.08
  });
  if (ok) {
    ctx.clearRect(0, 0, targetCv.width, targetCv.height);
    ctx.drawImage(off, 0, 0, targetCv.width, targetCv.height);
    try {
      const dataUrl = off.toDataURL('image/png');
      localStorage.setItem('epicos_profile_icon_v3_' + id, dataUrl);
      const img = new Image();
      img._dataUrl = dataUrl;
      img.src = dataUrl;
      _profileIconImgCache[id] = img;
    } catch (e) {}
    return true;
  }
  return false;
}

function renderLobbyAvatarPortrait(force = false) {
  const avCv = document.getElementById('lobbyAvatarCanvas');
  if (!avCv) return;
  const iconId = (save && save.profileIcon) ? save.profileIcon : getDefaultProfileIconId();
  if (!force && iconId === _lastAvatarIconId && avCv._lockedPortrait) return;
  const ok = drawProfileIconToCanvas(avCv, iconId);
  if (ok) {
    _lastAvatarIconId = iconId;
    avCv._lockedPortrait = true;
  }
}

function openMyProfileModal() {
  renderMyProfileModal();
  openModal('myProfileModal');
}

function selectProfileIcon(iconId) {
  if (!PROFILE_ICONS.some((ic) => ic.id === iconId)) return;
  save.profileIcon = iconId;
  persist();
  _lastAvatarIconId = '';
  const avCv = document.getElementById('lobbyAvatarCanvas');
  if (avCv) avCv._lockedPortrait = false;
  renderLobbyAvatarPortrait(true);
  renderMyProfileModal();
}

function renderMyProfileModal() {
  const name = save.charName || save.playerName || 'Herói';
  const myCls = (save && save.cls) || 'archer';
  const clsTitle = (CLASSES[myCls] && CLASSES[myCls].name) || (myCls === 'warrior' ? 'Guerreira' : 'Arqueira');
  const iconId = save.profileIcon || getDefaultProfileIconId();
  const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  setTxt('myProfileName', name);
  setTxt('myProfileClass', clsTitle);
  setTxt('myProfileIdTxt', 'ID: ' + (save.onlineId || (typeof getPlayerUniqueId === 'function' ? getPlayerUniqueId() : 'Local')));
  setTxt('myProfileLevel', 'Lv ' + (save.level || 1));
  setTxt('myProfileTower', 'Piso ' + (save.towerFloor || 1));
  setTxt('myProfilePower', '⚡ Poder ' + calcPlayerPower().toLocaleString('pt-BR'));
  setTxt('myProfileTrophies', '🏆 ' + (save.duelWins || 0));
  setTxt('myProfileClan', save.clanName ? save.clanName : 'Sem Clã');

  const iconCv = document.getElementById('myProfileIconCanvas');
  if (iconCv) drawProfileIconToCanvas(iconCv, iconId);

  const grid = document.getElementById('profileIconGrid');
  if (grid) {
    grid.innerHTML = '';
    PROFILE_ICONS.forEach((ic) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'profile-icon-card' + (iconId === ic.id ? ' active' : '');
      btn.onclick = () => selectProfileIcon(ic.id);
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      drawProfileIconToCanvas(c, ic.id);
      const lbl = document.createElement('span');
      lbl.textContent = ic.name;
      btn.appendChild(c);
      btn.appendChild(lbl);
      grid.appendChild(btn);
    });
  }
}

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
    const modalOpen = ['shopModal','equipModal','forgeModal','pixModal','firstRechargeModal','myProfileModal'].some(id => { const el = document.getElementById(id); return el && el.classList.contains('show') && el.offsetParent !== null; });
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
    c2.setTransform(1, 0, 0, 1, 0, 0);
    c2.clearRect(0, 0, cv.width, cv.height);
    c2.setTransform(1 / FOLGA_ASA, 0, 0, 1 / FOLGA_ASA, cv.width * (1 - 1 / FOLGA_ASA) / 2, cv.height * (1 - 1 / FOLGA_ASA) / 2);
    const cx = cv.width / 2, cy = cv.height * 0.52;
    const cls = (save && save.cls) ? save.cls : 'archer';
    const prevPreviewFlag = window._usingLobbyPreview;
    window._usingLobbyPreview = true;
    const activeLobbySkin = window._lobbyPreviewSkin || save.equippedSkin;
    const sk = getEffectiveSkin(cls, activeLobbySkin, save.gender || 'female');
    const mount = getActiveMount();
    const shY = cy + (mount ? 82 : 95);
    // Sombra realista neutra colada nos pés do herói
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
    // Partículas mágicas flutuantes ao redor do herói
    for(const em of embers){
      const ey = (em.y - t * em.sp) % cv.height;
      const py = ey < 0 ? ey + cv.height : ey;
      const px = em.x + Math.sin(t * 1.8 + em.ph) * 9;
      c2.globalAlpha = 0.25 + 0.35 * Math.sin(t * 3 + em.ph);
      c2.fillStyle = '#fde68a';
      c2.beginPath(); c2.arc(px, py, em.sz, 0, Math.PI * 2); c2.fill();
    }
    c2.globalAlpha = 1;
    const eqWep = save.equipment && save.equipment.weapon;
    // Ciclo dinâmico de ação no lobby (corrida, golpe/conjuração e aura da classe)
    const cycle = t % 2.8;
    const isActing = cycle > 1.75 && cycle < 2.22;
    const manualTap = cv._tapAtk && (t - cv._tapAtk) < 0.42;
    const atkPhase = manualTap ? Math.max(0, 0.36 - (t - cv._tapAtk)) : (isActing ? (2.22 - cycle) * 0.72 : 0);
    const lungeX = atkPhase > 0 ? Math.sin((atkPhase / 0.36) * Math.PI) * 11 : 0;
    const hopY = atkPhase > 0 ? -Math.sin((atkPhase / 0.36) * Math.PI) * 5 : Math.sin(t * 4.2) * 1.5;
    if(typeof cv._lobbyYaw !== 'number') cv._lobbyYaw = Math.PI * 0.5;
    if(typeof cv._smoothLobbyYaw !== 'number') cv._smoothLobbyYaw = cv._lobbyYaw;
    if(typeof cv._lobbyYawVel !== 'number') cv._lobbyYawVel = 0;
    if(typeof cv._swayWeight !== 'number') cv._swayWeight = 1;
    if(!cv._dragging && Math.abs(cv._lobbyYawVel) > 0.0005){
      cv._lobbyYaw += cv._lobbyYawVel;
      cv._lobbyYawVel *= 0.92;
    } else if(!cv._dragging){
      cv._lobbyYawVel = 0;
    }
    cv._smoothLobbyYaw += (cv._lobbyYaw - cv._smoothLobbyYaw) * 0.28;
    cv._swayWeight += ((cv._dragging ? 0 : 1) - cv._swayWeight) * 0.08;
    const swayFacing = cv._smoothLobbyYaw + Math.sin(t * 1.2) * 0.10 * cv._swayWeight;



    let drew3DLobby = false;
    if(is3DHeroClass(cls)){
      const yaw3d = swayFacing - Math.PI * 0.5;
      const lobbyWing = (window._lobbyPreviewWing !== undefined) ? window._lobbyPreviewWing : (save.equippedWing || null);
      drew3DLobby = drawArcher3DPreview(c2, cx, cy, 278, {
        folga: FOLGA_ASA,
        cls: cls,
        gender: save.gender || 'female',
        skinKey: activeLobbySkin,
        wingKey: lobbyWing,
        isMounted: !!mount,
        yaw: yaw3d
      });
    }
    const heroSnapSig = `${cls}|${save.gender||'female'}|${activeLobbySkin}|${(window._lobbyPreviewWing !== undefined ? window._lobbyPreviewWing : (save.equippedWing || ''))}|${mount ? 1 : 0}`;
    if (drew3DLobby) {
      if (!cv._snapSaved || cv._snapSavedSig !== heroSnapSig) {
        cv._snapSaved = true;
        cv._snapSavedSig = heroSnapSig;
        try {
          if (archerPreview3d.canvas) {
            const snapUrl = archerPreview3d.canvas.toDataURL('image/png');
            setTimeout(() => { try { localStorage.setItem('epicos_hero_snap_v2_' + heroSnapSig, snapUrl); } catch(e){} }, 220);
            window._heroSnapImgCache = window._heroSnapImgCache || {};
            const im = new Image(); im.src = snapUrl;
            window._heroSnapImgCache[heroSnapSig] = im;
          }
        } catch (e) {}
      }
    } else {
      let drewSnap = false;
      try {
        if (typeof archerPreview3d !== 'undefined' && archerPreview3d) {
          if (typeof archerPreview3d.update === 'function') archerPreview3d.update(0.016);
          if (archerPreview3d.mixer && typeof archerPreview3d.mixer.update === 'function') {
            archerPreview3d.mixer.update(0.016);
          }
          if (archerPreview3d.canvas && archerPreview3d.canvas.width > 0 && archerPreview3d.canvas.height > 0) {
            c2.drawImage(archerPreview3d.canvas, cx - 139 * FOLGA_ASA, cy - 278 * 0.02 - 139 * FOLGA_ASA, 278 * FOLGA_ASA, 278 * FOLGA_ASA);
            drewSnap = true;
          }
        }
      } catch (e) {}
      if (!drewSnap) {
        c2.save();
        c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        c2.lineWidth = 3;
        c2.beginPath();
        c2.arc(cx, cy, 26, t * 4, t * 4 + Math.PI * 1.45);
        c2.stroke();
        c2.restore();
      }
    }
    renderLobbyAvatarPortrait(false);
    window._usingLobbyPreview = prevPreviewFlag;

    // Indicador 360° mantido invisível conforme solicitado (função de giro permanece ativa)

    // Efeito visual de corte/magia quando o herói executa o golpe de ação
    if(!drew3DLobby && atkPhase > 0.05){
      c2.save();
      c2.translate(cx + lungeX + 34, cy + hopY - 4);
      c2.rotate(swayFacing);
      c2.globalAlpha = Math.min(1, atkPhase * 2.8);
      c2.strokeStyle = sk.accent;
      c2.lineWidth = 4.5;
      c2.lineCap = 'round';
      c2.beginPath();
      c2.arc(0, 0, 42, -0.95, 0.95);
      c2.stroke();
      c2.strokeStyle = '#ffffff';
      c2.lineWidth = 2;
      c2.beginPath();
      c2.arc(0, 0, 35, -0.7, 0.7);
      c2.stroke();
      c2.restore();
    }
    } catch(err){ window._usingLobbyPreview = false; console.error('lobby draw err:', err); }
  }
  if(!cv._tapBound){
    cv._tapBound = true;
    cv._lobbyYaw = Math.PI * 0.5;
    cv._smoothLobbyYaw = Math.PI * 0.5;
    cv._lobbyYawVel = 0;
    cv._swayWeight = 1;
    let dragStartX = 0, dragStartY = 0, dragMoved = 0, activePid = null;
    cv.addEventListener('touchstart', (e) => { if(e.cancelable) e.preventDefault(); }, { passive: false });
    cv.addEventListener('touchmove', (e) => { if(e.cancelable) e.preventDefault(); }, { passive: false });
    cv.addEventListener('pointerdown', (e) => {
      if(e.cancelable) e.preventDefault();
      activePid = e.pointerId;
      try { cv.setPointerCapture(e.pointerId); } catch(_e) {}
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragMoved = 0;
      cv._dragging = true;
      cv._lobbyYawVel = 0;
      cv.style.cursor = 'grabbing';
    });
    const onDragMove = (e) => {
      if(!cv._dragging || (activePid !== null && e.pointerId !== activePid)) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      const delta = (typeof isRotated !== 'undefined' && isRotated) ? dy : dx;
      dragMoved += Math.abs(delta);
      const step = delta * 0.036;
      cv._lobbyYaw = (typeof cv._lobbyYaw === 'number' ? cv._lobbyYaw : Math.PI * 0.5) + step;
      cv._lobbyYawVel = step * 0.72;
    };
    cv.addEventListener('pointermove', onDragMove, { passive: true });
    window.addEventListener('pointermove', onDragMove, { passive: true });
    const endDrag = (e) => {
      if(!cv._dragging || (activePid !== null && e.pointerId !== activePid)) return;
      try { if(activePid !== null) cv.releasePointerCapture(activePid); } catch(_e) {}
      cv._dragging = false;
      activePid = null;
      cv.style.cursor = 'grab';
      if(dragMoved < 6){ cv._lobbyYawVel = 0; cv._tapAtk = performance.now() * 0.001; }
    };
    cv.addEventListener('pointerup', endDrag);
    cv.addEventListener('pointercancel', endDrag);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }
  lobbyAnimId = requestAnimationFrame(drawFrame);
}

/* MODE PICKER / PÁGINA INICIAL */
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
      dbSub.innerHTML = `1 min • 2 ${stoneDiamond('yellow',12)} + 1 ${stoneDiamond('red',12)} a cada 10%${multTag}${best}`;
    } else {
      dbSub.textContent = `✅ Concluído hoje (${save.dailyBoss.lastPct || 0}%)`;
    }
  }
}
function showModePicker(){
  if(state.mode === 'sanctuary' && state.gameStarted) return;
  closeVKB();
  document.getElementById('game').classList.remove('in-battle');
  openModal('modePicker');
  if(save.cls) setTimeout(enterSanctuary, 0);
  updateLobbyUI();
  checkTodayOneMillionDiamondPromo();
  if(save.clanId && save.clanName && typeof navigator !== 'undefined' && navigator.onLine){
    setTimeout(() => { try{ refreshClanData(true); }catch(e){} }, 600);
  }
  startLobbyHeroAnim();
  if(Audio.ready) Audio.startMusic('lobby');
}
window.irAoMundo = () => enterSanctuary();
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

/* DESAFIO DIÁRIO DO CHEFÃO (1 MINUTO POR DANO -> PEDRAS VERMELHAS) */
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
  state.dailyBossMaxHp = Math.round(b.bossHp * dbHpMult * forcaExtra(10000));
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
  const dbKillsBefore = (save.dailyBoss && save.dailyBoss.kills) || 0;
  const rewardMult = Math.pow(2, dbKillsBefore);
  const steps = Math.floor(pct / 10);
  const yellowStones = steps * 2 * rewardMult;
  const redStones = steps * 1 * rewardMult;
  save.gems.yellow = (save.gems.yellow || 0) + yellowStones;
  save.gems.red = (save.gems.red || 0) + redStones;
  if(!save.dailyBoss) save.dailyBoss = { lastDate:null, bestPct:0, lastPct:0, kills:0 };
  save.dailyBoss.lastDate = getTodayStr();
  save.dailyBoss.lastPct = Number(pct.toFixed(1));
  save.dailyBoss.bestPct = Math.max(save.dailyBoss.bestPct || 0, save.dailyBoss.lastPct);
  if(pct >= 100) save.dailyBoss.kills = (save.dailyBoss.kills || 0) + 1;
  const nextMult = Math.pow(2, save.dailyBoss.kills || 0);
  persist();
  document.getElementById('dailyBossHud').style.display = 'none';
  document.getElementById('dbResTitle').textContent = pct >= 100 ? '🏆 100% DE DANO NO CHEFÃO!' : '👹 TEMPO ESGOTADO!';
  document.getElementById('dbResSub').textContent = pct >= 100 ? `🔥 Chefão derrotado 100%! Na próxima vez renascerá com Vida x${nextMult} e Recompensas x${nextMult}!` : 'A cada 10% de dano você ganha 2 amarelas + 1 vermelha!';
  document.getElementById('dbResStats').innerHTML = `
    <div>⚡ Seu Poder: <b>${calcPlayerPower().toLocaleString('pt-BR')}</b></div>
    <div>💥 Dano Causado: <b>${Math.round(state.dailyBossDamage).toLocaleString('pt-BR')}</b> / ${state.dailyBossMaxHp.toLocaleString('pt-BR')} (<b>${pct.toFixed(1)}%</b>)</div>
    ${steps > 0 ? `<div style="margin-top:6px;font-size:16px;color:#ffd54f"><b>${stoneDiamond('yellow',15)} +${yellowStones} Pedra${yellowStones === 1 ? '' : 's'} Amarela${yellowStones === 1 ? '' : 's'}</b></div><div style="margin-top:4px;font-size:16px;color:#ff8a80"><b>${stoneDiamond('red',15)} +${redStones} Pedra${redStones === 1 ? '' : 's'} Vermelha${redStones === 1 ? '' : 's'}</b></div>` : ''}`;
  openModal('dailyBossResultModal');
}

/* TORRE DOS CHEFÕES */
function getTowerBossStats(floor){
  const f = Math.max(1, floor || 1);
  return {
    hp: Math.round(60000 * Math.pow(1.48, f - 1) * forcaExtra(4000 * Math.pow(1.32, f - 1))),
    recPower: Math.round(4000 * Math.pow(1.32, f - 1)),
    dmg: Math.round(900 * Math.pow(1.52, f - 1)),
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
  if(bi) bi.innerHTML = `👹 <b>Guardião do Piso ${floor}</b><br>❤️ Vida: <b>${st.hp.toLocaleString('pt-BR')}</b><br>⚔️ Ataque rápido de perto, de longe e habilidades`;
  const rp = document.getElementById('towerRewardsPreview');
  if(rp) rp.innerHTML = `🎁 Recompensas: <b>+3</b>${stoneDiamond('yellow',13)} + <b>+2</b>${stoneDiamond('red',13)} + <b>+${getTowerGoldReward(floor).toLocaleString('pt-BR')}</b> Ouro + <b style="color:#93c5fd">✨ +${st.xp.toLocaleString('pt-BR')} XP</b>`;
  const fb = document.getElementById('towerFightBtn');
  if(fb) fb.textContent = `⚔️ ENTRAR NO PISO ${floor}`;
  renderTowerShop();
}
function openTowerModal(){
  renderTowerModal();
  switchTowerTab('floors');
  openModal('towerModal');
}
function startTowerFloor(){ if(typeof state !== 'undefined' && state && state.player){ state.player.x = 0; state.player.y = 0; state.player.vx = 0; state.player.vy = 0; } if(typeof state !== 'undefined' && state && state.player) state.player.cooldowns = {};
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
    boss.speed = st.speed * 0.68;
    boss.dmg = st.dmg;
    boss.r = 44;
    boss.ranged = false;
    boss.isTowerBoss = true;
    boss.towerFloor = floor;
    boss.skillCd = 3.8;
    boss.rangedCd = -1.2;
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

function getTowerGoldReward(floor){
  const f = Math.max(1, Number(floor) || 1);
  return Math.round(700 + (f - 1) * 280 + Math.pow(f - 1, 1.35) * 90);
}

function finishTowerFloor(floor){
  if(state.transitioning) return;
  clearBattle3DScene();
  state.transitioning = true;
  Audio.stopMusic();
  Audio.sfx.phaseComplete();
  const st = getTowerBossStats(floor);
  const twYellow = 3;
  const twRed = 2;
  const twGold = getTowerGoldReward(floor);
  save.gems.yellow = (save.gems.yellow || 0) + twYellow;
  save.gems.red = (save.gems.red || 0) + twRed;
  save.gold = (Number(save.gold) || 0) + twGold;
  save.xp = (save.xp || 0) + Math.round(st.xp * 3);
  processLevelUps();
  save.towerFloor = floor + 1;
  persist(); syncCloudSave(true);
  showWave('🏆 PISO ' + floor + ' CONCLUÍDO!');
  setTimeout(() => {
    if(!state.gameStarted || state.gameOver || state.mode !== 'tower') return;
    state.gameStarted = false;
    const resEl = document.getElementById('twResRewards');
    if(resEl) resEl.innerHTML = `<div>🏆 Piso ${floor} concluído!</div><div style="margin-top:6px;color:#ffd54f"><b>+${twYellow}</b>${stoneDiamond('yellow',14)} • <b>+${twRed}</b>${stoneDiamond('red',14)} • <b>+${twGold.toLocaleString('pt-BR')}</b> Ouro • <b style="color:#93c5fd">+${st.xp.toLocaleString('pt-BR')} XP</b></div>`;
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

/* LOGIN COM GOOGLE E FACEBOOK VIA REDIRECT OAUTH (FUNCIONA 100% NO CELULAR) */
const GOOGLE_CLIENT_ID = '284078753071-vpqp5kf268i6cjg7oql7jkj40v52o4ni.apps.googleusercontent.com';
const FB_APP_ID = '1207687671945251';

async function completeSocialSession(provider, rawId, rawName, email, token){
  const cleanId = String(rawId || '').trim();
  const cleanName = String(rawName || ('Jogador_' + cleanId.slice(-4))).trim();
  const isGoogle = provider === 'google';
  if(!cleanId){
    toast('Não foi possível obter seu ID da conta.', '#ff6b6b');
    return;
  }
  const u = (isGoogle ? 'g_' : 'fb_') + cleanId;
  let cloud = null;
  if(isGoogle){
    try {
      const res = await fetch(ARENA_API_URL + '/online/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token }), signal: AbortSignal.timeout(8000)
      });
      const data = await res.json();
      if(!res.ok || data.id !== u) throw new Error('login recusado');
      localStorage.setItem(SESSION_KEY, u + ':' + data.session);
      cloud = await loadCloudSave(u);
    } catch(e) {
      toast('Não foi possível verificar sua conta. Confira a internet e tente de novo.', '#ff6b6b');
      openModal('authModal');
      return;
    }
  }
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
  if(cloud && cloud.cls) save = cloud;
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
    }, { cls: 'all', includeSkillsAndMobs: true, maxWaitMs: 6000 });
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
        const inApk = !!(window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true));
        if(state === 'google_apk' && !inApk){
          window.location.href = 'epicosrpg://oauth?access_token=' + encodeURIComponent(token) + '&state=' + ((window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true)) ? 'google_apk' : 'google');
          return true;
        }
        if(state === 'google' || state === 'google_apk'){
          const gbtn = document.getElementById('googleLoginBtn');
          if(gbtn){ gbtn.disabled = true; gbtn.textContent = '⏳ Conectando Google...'; }
          const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { 'Authorization': 'Bearer ' + token }
          });
          const profile = await res.json();
          if(profile && profile.sub){
            await completeSocialSession('google', profile.sub, profile.name || (profile.email ? profile.email.split('@')[0] : ''), profile.email, token);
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



/* LOJA */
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
    sList.style.display='none'; const h=sList.previousElementSibling; if(h && /PEDRAS/i.test(h.textContent)) h.style.display='none'; if(sb) sb.style.display='none';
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
          <button class="dia-btn" onclick="buyDiamondPack('${pk.id}', false)">Comprar</button>
        </div>
      </div>`;
    list.appendChild(card);
  }
}
async function buyDiamondPack(packId, isTest){ const _a=arguments,_t=this; if(!_simNao(()=>buyDiamondPack.apply(_t,_a))) return;
  const pk = DIAMOND_PACKS.find(p => p.id === packId);
  if(!pk) return;
  await startPixCheckout(pk.id, `${pk.amount.toLocaleString('pt-BR')} Diamantes • R$ ${pk.price.toFixed(2).replace('.', ',')}`);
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
let qsw3d = null;
function qswStage(){
  let st = document.getElementById('qswStage');
  if(!st){
    st = document.createElement('div'); st.id = 'qswStage';
    st.style.cssText = 'position:fixed;inset:0;z-index:9998;display:none;background:radial-gradient(circle at 22% 55%,#6b5a34 0,#23305c 28%,#0b1020 72%)';
    st.innerHTML = '<canvas width="520" height="520" style="position:absolute;left:0;top:50%;transform:translateY(-50%);width:min(44vw,96vh);height:min(44vw,96vh)"></canvas>';
    const painel = document.getElementById('quickSkinWingModal');
    painel.parentNode.insertBefore(st, painel);
  }
  st.style.display = 'block';
  try {
    if(!qsw3d){
      const ren = new THREE.WebGLRenderer({ canvas: st.firstChild, alpha: true, antialias: true });
      ren.setSize(520, 520, false);
      const cam = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 50); cam.position.set(0, 3, 8); cam.lookAt(0, 1.1, 0);
      const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xffffff, 0x665577, 2.4));
      const sun = new THREE.DirectionalLight(0xfff0d0, 1.8); sun.position.set(3, 8, 6); scene.add(sun);
      const actor = createArcher({ characterClass: save.cls }); scene.add(actor.mesh);
      qsw3d = { ren, cam, scene, actor };
    }
  } catch(e) { console.warn('qswStage:', e); return; }
  let last = performance.now();
  cancelAnimationFrame(qsw3d.raf);
  const loop = (now) => {
    if(st.style.display === 'none') return;
    const { ren, cam, scene, actor } = qsw3d, dt = Math.min(0.05, (now - last) / 1000); last = now;
    const wing = window._lobbyPreviewWing !== undefined ? window._lobbyPreviewWing : save.equippedWing;
    syncArcher3DAppearance(actor, save.gender || 'female', window._lobbyPreviewSkin || save.equippedSkin || 'default', wing || null, save.cls);
    actor.mesh.traverse(n => { if(n.isSkinnedMesh && !n.userData.luz){ n.userData.luz = 1; for(const m of [].concat(n.material)){ m.metalness = 0; if(m.map){ m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.5; } m.needsUpdate = true; } } });
    actor.mesh.rotation.y = Math.sin(now / 1800) * 0.9;
    actor.update(dt, false, false, 0); ren.render(scene, cam);
    qsw3d.raf = requestAnimationFrame(loop);
  };
  qsw3d.raf = requestAnimationFrame(loop);
}
function openQuickSkinWingModal(){
  garantirClasse();
  window._lobbyPreviewSkin = null;
  window._lobbyPreviewWing = undefined;
  const el = document.getElementById('quickSkinWingModal');
  if(el){ el.style.display = 'flex'; el.style.zIndex = '9999'; el.classList.add('show'); }
  try { renderQuickSkinWing(); } catch(e) { console.error('renderQuickSkinWing:', e); }
  qswStage();
}
function closeQuickSkinWingModal(){
  const st = document.getElementById('qswStage'); if(st) st.style.display = 'none';
  window._lobbyPreviewSkin = null;
  window._lobbyPreviewWing = undefined;
  const el = document.getElementById('quickSkinWingModal');
  if(el){ el.classList.remove('show'); el.style.display = 'none'; }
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
  if(window._lobbyPreviewSkin && SKINS[window._lobbyPreviewSkin]) previewMsgs.push('Arma: ' + SKINS[window._lobbyPreviewSkin].name);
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
    const keys = Object.keys(SKINS).filter(k => k !== 'default' && (!SKINS[k].cls || SKINS[k].cls === cls)).sort((a,b) => ((save.ownedSkins||[]).includes(b)?1:0) - ((save.ownedSkins||[]).includes(a)?1:0));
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
          <div class="swatch" style="color:${s.theme}">${s.icon ? '<img src="' + s.icon + '" alt="' + s.name + '" style="width:100%;height:100%;object-fit:contain;display:block">' : '<canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas>'}</div>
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
      const _cv = card.querySelector('canvas.skin-thumb-3d'); if(_cv) renderSkinThumbToCanvas(_cv, key);
    }
  } else {
    const keys = Object.keys(WINGS).filter(k => { const w = WINGS[k]; if (!w) return false; return !w.cls || w.cls === (save.cls === 'warrior' ? 'warrior' : 'archer'); }).sort((a,b) => ((save.ownedWings||[]).includes(b)?1:0) - ((save.ownedWings||[]).includes(a)?1:0));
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
  WINGS['butterfly_glb'] = {
  key: 'butterfly_glb',
  name: 'Asa de Borboleta',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#38bdf8',
  edge: '#c084fc',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};
  const list = document.getElementById('wingShopList');
  if(!list) return;
  list.innerHTML = '';
  const eventOn = isPurpleWingEventActive();
  for(const key in WINGS){
    const w = WINGS[key];
    if(!w || key === 'hell_glb' || w.firstRechargeOnly || w.shop === false) continue;
    if(w.cls && w.cls !== (save.cls === 'warrior' ? 'warrior' : 'archer')) continue;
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
        <div class="card-stats">⚔️ ❤️ 🛡️ +${Math.round(modaPctAsa(w)*100)}% (quando equipada)</div>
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
    if(key === 'hell_glb' && !(save.ownedWings || []).includes(key)){ if(typeof toast==='function') toast('Exclusiva do Pacote de 1ª Recarga!', '#ffd54f'); return; }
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
  if(!document.getElementById('tab-equip')?.dataset.on) return;
  try {
    if (typeof shopTier !== 'undefined') shopTier = 'red';
    if (typeof selectedTier !== 'undefined') selectedTier = 'red';
    if (typeof currentTier !== 'undefined') currentTier = 'red';
  } catch(_){}
  setTimeout(() => {
    const shop = document.getElementById('shopModal');
    if (!shop) return;
    shop.querySelectorAll('button, [role="button"], .tier-tab, .shop-tier-btn').forEach(btn => {
      const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^Vermelho$/i.test(txt)) {
        if (!btn.classList.contains('active') && btn.getAttribute('data-auto-clicked') !== '1') {
          btn.setAttribute('data-auto-clicked', '1');
          try { btn.click(); } catch(_){}
        }
        btn.style.setProperty('display', 'none', 'important');
      }
    });
  }, 0);
  const gemBal = document.getElementById('gemBalance');
  if(gemBal) gemBal.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
  const bTabs = document.getElementById('bracketTabs');
  if(bTabs){
    bTabs.innerHTML = '';
    for(const br of LEVEL_BRACKETS.slice(0, 2)){
      const bt = document.createElement('div');
      const isLockedB = save.level < br.levelMin;
      bt.className = 'bracket-tab' + (state.bracketFilter === br.id ? ' active' : '') + (isLockedB ? ' locked-b' : '');
      bt.textContent = (isLockedB ? '🔒 ' : '') + 'Rank ' + RANKS[br.id];
      bt.onclick = () => { state.bracketFilter = br.id; renderShop(); };
      bTabs.appendChild(bt);
    }
  }
  state.tierFilter = 'red';
  const tierTabs = document.getElementById('tierTabs');
  tierTabs.innerHTML = '';
  tierTabs.style.display = 'none';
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
  const bId = state.bracketFilter === 'b20' ? 'b20' : 'b1';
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
        <div class="card-stats">${statsToStr(getItemTotalStats(item))}</div>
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
      setTimeout(() => { try { localStorage.setItem(cacheKey, dataUrl); } catch(e){} }, 180);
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
        if(s.cls && s.cls !== (save.cls || 'tank')) continue;
    const owned = save.ownedSkins.includes(key);
    const equipped = save.equippedSkin === key;
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.innerHTML = `
      <div class="swatch" style="color:${s.theme}">${s.icon ? '<img src="' + s.icon + '" alt="' + s.name + '" style="width:100%;height:100%;object-fit:contain;display:block">' : '<canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas>'}</div>
      <h4>${s.name}</h4>
      ${s.statBonus ? `<div class="card-power">⚡ +${calcSkinPower(s).toLocaleString('pt-BR')} Poder</div><div class="card-stats">⚔️ ❤️ 🛡️ +${Math.round(modaPctArma(s)*100)}% (quando equipada)</div>` : '<div class="card-stats">Visual Inicial</div>'}
      <div class="price">${coinIconSVG(13)} ${s.price.toLocaleString('pt-BR')}</div>
      <button class="${equipped ? 'equipped' : owned ? 'owned' : ''}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipada' : owned ? 'Equipar' : 'Comprar'}</button>`;
    const btn = card.querySelector('button');
    if(equipped) btn.disabled = true;
    else if(owned) btn.onclick = () => equipSkin(key);
    else btn.onclick = () => buySkin(key);
    list.appendChild(card);
    const _cv = card.querySelector('canvas.skin-thumb-3d'); if(_cv) renderSkinThumbToCanvas(_cv, key);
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
        if(s.cls && s.cls !== (save.cls || 'tank')) continue;
    const owned = save.ownedSkins.includes(key);
    const equipped = save.equippedSkin === key;
    const card = document.createElement('div');
    card.className = 'shop-card premium';
    card.innerHTML = `
      <div>
        <div class="swatch" style="color:${s.theme}">${s.icon ? '<img src="' + s.icon + '" alt="' + s.name + '" style="width:100%;height:100%;object-fit:contain;display:block">' : '<canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas>'}</div>
        <h4 style="color:${s.accent}">${s.name}</h4>
        <div class="card-power">⚡ +${calcSkinPower(s).toLocaleString('pt-BR')} Poder</div>
        <div class="card-stats">${s.statBonus ? `⚔️ ❤️ 🛡️ +${Math.round(modaPctArma(s)*100)}% (quando equipada)` : '✨ Aura &amp; Chamas Animadas'}</div>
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
    const _cv = card.querySelector('canvas.skin-thumb-3d'); if(_cv) renderSkinThumbToCanvas(_cv, key);
  }
    if(!list.children.length) list.innerHTML = '<div style="padding:16px;text-align:center;color:#94a3b8;font-size:12px">Armas exclusivas dessa classe em breve.</div>';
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

/* EQUIPAMENTOS & MOCHILA (6 SLOTS + FOTO DO PERSONAGEM NO CENTRO) */
function socketSummary(it){
  if(!it || !it.sockets) return '';
  const parts = itemGems(it).filter(Boolean).map(g => `${ATTR_GEMS[g.t].icon}Nv${g.l}`);
  return parts.length ? parts.join(' ') : '<span style="color:#666">Sem gemas</span>';
}
function renderSlotCard(slot){
  const it = save.equipment[slot];
  const div = document.createElement('div');
  div.className = 'equip-slot';
  if(it){
    const tot = getItemTotalStats(it);
    div.innerHTML = `
      <div class="slot-pic">${equipSprite(slot, it.tier || 'white', null, it.bracketIdx)}</div>
      <div style="min-width:0">
        <h4>${SLOT_INFO[slot].name} • ⚡${calcItemPower(it)}</h4>
        <div class="item-name">${getItemDisplayName(it)}</div>
        <div class="item-stats">${statsToStr(tot)}</div>
        <div class="item-gems">${socketSummary(it)}</div>
      </div>`;
  } else {
    div.innerHTML = `
      <div class="slot-pic" style="opacity:.25">${equipSprite(slot, 'white')}</div>
      <div><h4>${SLOT_INFO[slot].name}</h4><div style="color:#666">Vazio</div></div>`;
  }
  return div;
}
function garantirClasse(){
  if(save && !CLASSES[save.cls]){ save.cls = 'archer'; save.gender = save.gender || 'female'; persist(); }
}
const POCAO_SVG = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M9 3h6v5l4 8a4 4 0 0 1-4 5H9a4 4 0 0 1-4-5l4-8z" fill="#cfe8ff" fill-opacity=".25" stroke="#fff" stroke-width="1.4"/><path d="M8 12h8l2 4.5a3 3 0 0 1-3 3.500H9a3 3 0 0 1-3-3.500z" fill="#e8202a"/><rect x="8" y="1.500" width="8" height="3" rx="1" fill="#a9713f"/></svg>';
function gruposMochila(){
  const g = new Map();
  for(const it of (save.inventory || [])){
    if(!it || !it.slot) continue;
    const k = [it.slot, it.bracketId, it.tier, getItemDisplayName(it), statsToStr(getItemTotalStats(it)), socketSummary(it)].join('|');
    if(!g.has(k)) g.set(k, []);
    g.get(k).push(it);
  }
  return [...g.values()];
}
function extrasMochila(lista){
  const add = (icone, qtd, nome) => { if(qtd==='x0') return; 
    const d = document.createElement('div');
    d.className = 'inv-extra'; d.title = nome; d.dataset.qtd = qtd; d.innerHTML = icone;
    d.onclick = () => toast(nome + ': ' + qtd, '#ffe9a8');
    lista.appendChild(d);
  };
  let pot = 5; try { pot = JSON.parse(localStorage.getItem('mundo4_s2')).pot ?? 5; } catch(e) {}
  add(POCAO_SVG, 'x' + pot, 'Poção de cura');
  let tem = false;
  for(const t of ATTR_GEM_ORDER){
    const bolsa = (save.attrGems || {})[t] || {};
    for(const l of Object.keys(bolsa)) if(bolsa[l] > 0){ tem = true; add(attrGemSVG(t, 30), 'x' + bolsa[l], ATTR_GEMS[t].name + ' Nv.' + l); }
  }
  if(!tem) add(attrGemSVG('atk', 30), 'x0', 'Gemas');
}
function renderEquip(){
  garantirClasse();
  const banner = document.getElementById('equipPowerBanner');
  if(banner) {
        banner.textContent = '⚡ Poder Total: ' + calcPlayerPower().toLocaleString('pt-BR') + '';
  }

  const leftEl = document.getElementById('equipLeft');
  const rightEl = document.getElementById('equipRight');
  const centerEl = document.getElementById('charCenter');
  leftEl.innerHTML = ''; rightEl.innerHTML = '';
  for(const sl of LEFT_SLOTS) leftEl.appendChild(renderSlotCard(sl));
  for(const sl of RIGHT_SLOTS) rightEl.appendChild(renderSlotCard(sl));

  const cls = save.cls || 'tank';
  const sk = SKINS[save.equippedSkin] || SKINS.default;
  const charName = save.charName || save.playerName || 'Herói';
  const portraitHtml = is3DHeroClass(cls)
    ? `<canvas id="equipArcherCanvas" width="130" height="130" style="width:86px;height:86px;display:block;margin:0 auto;transform:translateY(-6px)"></canvas>`
    : skinSprite(cls, save.equippedSkin);
  centerEl.innerHTML = `
    <div class="char-portrait">${portraitHtml}</div>
    <div style="font-size:13px;font-weight:900;color:#fff">${charName}</div>
    <div style="font-size:9.5px;color:#94a3b8;font-weight:700">ID: ${getPlayerUniqueId()}</div>
    <div style="font-size:10px;color:#8bd48b;font-weight:700">${CLASSES[cls].name} • Lv ${save.level}</div>
    <div style="font-size:12px;font-weight:900;color:#7ce8ff">⚡ Poder ${calcPlayerPower().toLocaleString('pt-BR')}</div>
    <div style="font-size:9px;color:${sk.accent};margin-top:3px">Skin: ${sk.name}</div>
    ${save.equippedWing && WINGS[save.equippedWing] ? `<div style="font-size:9px;color:${WINGS[save.equippedWing].edge};margin-top:2px">🔥 ${WINGS[save.equippedWing].name}</div>` : ''}`;

  if(is3DHeroClass(cls)){
    const eqCv = document.getElementById('equipArcherCanvas');
    if(eqCv){
      const eqCtx = eqCv.getContext('2d');
      const prevFlag = window._usingLobbyPreview;
      window._usingLobbyPreview = true;
      try {
        eqCtx.clearRect(0, 0, eqCv.width, eqCv.height);
        drawArcher3DPreview(eqCtx, eqCv.width * 0.5, eqCv.height * 0.56, 122, {
          cls: cls,
          gender: save.gender || 'female',
          skinKey: save.equippedSkin || 'default',
          wingKey: save.equippedWing || null,
          isMounted: !!getActiveMount(),
          yaw: 0.18
        });
      } finally {
        window._usingLobbyPreview = prevFlag;
      }
    }
  }

  try { if(state && state.player) recalcPlayerStats(); } catch(_){}
  const _attrsBox = document.getElementById('bagAttrsList');
  if(_attrsBox){
    const _p = (save && save.cls && typeof calcPlayerStats === 'function') ? calcPlayerStats(save.cls) : {};
    const _fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
    const _rows = [
      ['Ataque', _fmt(_p.dmg)],
      ['Defesa', _fmt(_p.def)],
      ['HP Máx.', _fmt(_p.hpMax)],
      ['MP Máx.', _fmt(_p.mpMax)],
      ['Vel. Atq.', Math.round(Number(_p.atkSpd) || 0) + '%'],
      ['Nível', String((save && save.level) || 1)]
    ];
    _attrsBox.innerHTML = _rows.map(([k, v]) => '<div class="bag-attr-row"><span>' + k + '</span><b>' + v + '</b></div>').join('');
  }
  const _showBagDetail = (it, mode, slotKey) => {
    const _det = document.getElementById('bagItemDetail');
    if(!_det || !it) return;
    const _bv = getBracketVisual(it.bracketId);
    const _title = _bv.badge + ' ' + getItemDisplayName(it);
    const _st = it.stats ? statsToStr(it.stats) : '';
    const _gm = typeof socketSummary === 'function' ? socketSummary(it) : '';
    _det.innerHTML =
      '<div style="font-weight:900;color:' + _bv.colorLight + ';margin-bottom:2px">' + _title + '</div>' +
      (_st ? '<div style="color:#7ce8ff;margin-bottom:2px">' + _st + '</div>' : '') +
      (_gm ? '<div style="font-size:8.5px;color:#cbd5e1">' + _gm + '</div>' : '') +
      '<div class="detail-actions">' +
        (mode === 'equipped'
          ? '<button type="button" class="btn-secondary" id="bagDetUnequip">Desequipar</button>'
          : '<button type="button" class="btn-primary" id="bagDetEquip">Equipar</button><button type="button" class="btn-secondary" id="bagDetSell">Vender</button>') +
      '</div>';
    _det.style.display = 'block';
    if(mode === 'equipped'){
      const uBtn = document.getElementById('bagDetUnequip');
      if(uBtn) uBtn.onclick = () => {
        const cur = save.equipment[slotKey];
        if(!cur) return;
        save.equipment[slotKey] = null;
        if(!Array.isArray(save.inventory)) save.inventory = [];
        save.inventory.push(cur);
        if(state && state.player) recalcPlayerStats();
        persist();
        if(Audio && Audio.sfx && Audio.sfx.equip) Audio.sfx.equip();
        _det.style.display = 'none';
        renderEquip();
        updateHUD();
        toast('Desequipado: ' + getItemDisplayName(cur), '#cbd5e1');
      };
    } else {
      const eBtn = document.getElementById('bagDetEquip');
      const sBtn = document.getElementById('bagDetSell');
      if(eBtn) eBtn.onclick = () => { _det.style.display = 'none'; equipItem(it); };
      if(sBtn) sBtn.onclick = () => { _det.style.display = 'none'; sellItem(it); };
    }
  };
  Array.from(leftEl.children).forEach((el, i) => {
    const sl = LEFT_SLOTS[i];
    const eq = sl && save.equipment ? save.equipment[sl] : null;
    if(eq) el.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); _showBagDetail(eq, 'equipped', sl); };
  });
  Array.from(rightEl.children).forEach((el, i) => {
    const sl = RIGHT_SLOTS[i];
    const eq = sl && save.equipment ? save.equipment[sl] : null;
    if(eq) el.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); _showBagDetail(eq, 'equipped', sl); };
  });
  setTimeout(() => {
    const listNow = document.getElementById('invList');
    if(!listNow) return;
    const eqItems = gruposMochila().map(g => g[0]);
    Array.from(listNow.querySelectorAll('.inv-item')).forEach((card, i) => {
      const it = eqItems[i];
      if(!it) return;
      if (typeof buildTierClassEquipSVG === 'function') {
        const _ib = it.bracketId || (typeof getBracketForLevel === 'function' ? getBracketForLevel(it.levelMin || 1).id : 'b1');
        card.innerHTML = buildTierClassEquipSVG(it.slot, (save && save.cls) || 'tank', _ib, 32);
 eqStar(card,it);
      }
      card.onclick = (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        Array.from(listNow.children).forEach(c => c.classList.remove('bag-item-selected'));
        card.classList.add('bag-item-selected');
        _showBagDetail(it, 'bag', it.slot);
      };
    });
  }, 0);

  const _eqCls = (save && save.cls) || 'tank';
  if (typeof buildTierClassEquipSVG === 'function') {
    Array.from(leftEl.children).forEach((el, i) => {
      const sl = LEFT_SLOTS[i];
      const eq = sl && save.equipment ? save.equipment[sl] : null;
      if (eq) {
        const bId = eq.bracketId || (typeof getBracketForLevel === 'function' ? getBracketForLevel(eq.levelMin || 1).id : 'b1');
        el.innerHTML = buildTierClassEquipSVG(sl, _eqCls, bId, 34);
 eqStar(el,save.equipment[sl]);
      }
    });
    Array.from(rightEl.children).forEach((el, i) => {
      const sl = RIGHT_SLOTS[i];
      const eq = sl && save.equipment ? save.equipment[sl] : null;
      if (eq) {
        const bId = eq.bracketId || (typeof getBracketForLevel === 'function' ? getBracketForLevel(eq.levelMin || 1).id : 'b1');
        el.innerHTML = buildTierClassEquipSVG(sl, _eqCls, bId, 34);
 eqStar(el,save.equipment[sl]);
      }
    });
  }
  const invList = document.getElementById('invList');
  invList.innerHTML = '';
  const nChests = (save.dungeonChests && save.dungeonChests.normal) || 0;
  const eChests = (save.dungeonChests && save.dungeonChests.epic) || 0;
  document.getElementById('invCount').textContent = save.inventory.length + nChests + eChests;
  if(nChests > 0 || eChests > 0){
    const chestWrap = document.createElement('div');
    chestWrap.style.cssText = 'grid-column:1/-1;background:linear-gradient(135deg,rgba(30,41,59,0.95),rgba(15,23,42,0.95));border:1.5px solid rgba(251,191,36,0.55);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;margin-bottom:4px';
    let chHtml = '<div style="font-size:12px;font-weight:900;color:#fbbf24">🎁 Baús da Masmorra</div>';
    if(nChests > 0){
      chHtml += `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(0,0,0,0.28);padding:7px 9px;border-radius:9px;border:1px solid rgba(56,189,248,0.35)">
        <div><div style="font-size:11.5px;font-weight:900;color:#7ce8ff">🧰 Baú Normal ×${nChests}</div><div style="font-size:10px;color:#cbd5e1">${(isDungeonXpBoostActive()?20000:10000).toLocaleString('pt-BR')} XP${isDungeonXpBoostActive()?' (200%)':''} + ~50 💎 + Pedras</div></div>
        <div style="display:flex;gap:5px"><button type="button" class="equip-btn" style="padding:6px 9px" onclick="openDungeonChest('normal',1)">Abrir 1</button>${nChests > 1 ? `<button type="button" class="btn-primary" style="padding:6px 9px;font-size:10.5px" onclick="openDungeonChest('normal',${nChests})">Abrir Tudo</button>` : ''}</div>
      </div>`;
    }
    if(eChests > 0){
      chHtml += `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(0,0,0,0.28);padding:7px 9px;border-radius:9px;border:1px solid rgba(244,63,94,0.45)">
        <div><div style="font-size:11.5px;font-weight:900;color:#fda4af">👑 Baú Épico ×${eChests}</div><div style="font-size:10px;color:#cbd5e1">${(isDungeonXpBoostActive()?40000:20000).toLocaleString('pt-BR')} XP${isDungeonXpBoostActive()?' (200%)':''} + ~120 💎 + Pedras</div></div>
        <div style="display:flex;gap:5px"><button type="button" class="equip-btn" style="padding:6px 9px" onclick="openDungeonChest('epic',1)">Abrir 1</button>${eChests > 1 ? `<button type="button" class="btn-primary" style="padding:6px 9px;font-size:10.5px" onclick="openDungeonChest('epic',${eChests})">Abrir Tudo</button>` : ''}</div>
      </div>`;
    }
    chestWrap.innerHTML = chHtml;
    invList.appendChild(chestWrap);
  }
  for(const grupo of gruposMochila()){
    const it = grupo[0];
    const div = document.createElement('div');
    div.className = 'inv-item';
    const tot = getItemTotalStats(it);
    div.innerHTML = `
      <div class="inv-top">
        <div class="inv-pic">${equipSprite(it.slot, it.tier || 'white', null, it.bracketIdx)}</div>
        <div>
          <h4>${getItemDisplayName(it)}</h4>
          <div style="font-size:10px;color:#ffd54f;font-weight:700">⚡ +${calcItemPower(it)} Poder</div>
        </div>
      </div>
      <div class="item-stats">${statsToStr(tot)}</div>
      <div style="font-size:9px;margin-bottom:6px">${socketSummary(it)}</div>
      <div class="inv-actions"><button class="equip-btn">Equipar</button><button class="sell-btn">Vender</button></div>`;
    div.querySelector('.equip-btn').onclick = () => equipItem(it);
    div.querySelector('.sell-btn').onclick = () => sellItem(it);
    if(grupo.length > 1) div.dataset.qtd = 'x' + grupo.length;
    invList.appendChild(div);
  }
  extrasMochila(invList);
}
function statsToStr(stats){
  const parts = [];
  if(stats.dmg) parts.push('⚔️ +' + stats.dmg);
  if(stats.hp) parts.push('❤️ +' + stats.hp);
  if(stats.def) parts.push('🛡️ +' + stats.def);
  if(stats.mp) parts.push('💧 +' + stats.mp);
  if(stats.atkSpd) parts.push('⚡ +' + stats.atkSpd + '%');
  return parts.join(' • ');
}
function equipItem(it){
  const slot = it.slot;
  if(!slot){ toast('Slot inválido', '#ff6b6b'); return; }
  const old = save.equipment[slot];
  if(old && hasGems(old) && !hasGems(it)){ const a = itemGems(it); it.sockets = itemGems(old); old.sockets = a; }
  save.equipment[slot] = it;
  save.inventory = save.inventory.filter(i => i !== it);
  if(old) save.inventory.push(old);
  if(state.player) recalcPlayerStats();
  persist(); Audio.sfx.equip();
  festa('Equipado!', '#7ce8ff');
  renderEquip(); toast('Equipado: ' + getItemDisplayName(it), '#8bd48b');
  updateHUD();
}
let _pendingSellItem = null;
function sellItem(it){
  if(!it) return;
  const hasGem = hasGems(it);
  if(hasGem){
    toast('⚠️ Retire as gemas deste equipamento no Ferreiro antes de vendê-lo!', '#ffd54f');
    return;
  }
  _pendingSellItem = it;
  const gems = itemSellGems(it);
  const msgEl = document.getElementById('sellConfirmMsg');
  if(msgEl){
    const nm = getItemDisplayName(it);
    const goldRef = itemSellGoldRefund(it);
    const goldTxt = goldRef > 0 ? ` + <b style=\"color:#ffd700\">${goldRef.toLocaleString('pt-BR')} Ouro</b> (35%)` : '';
    const rewardTxt = (gemSummaryHtml(gems) || ('0' + stoneDiamond('white',13))) + goldTxt;
    msgEl.innerHTML = `Tem certeza que quer vender <b style="color:#ffd740">${nm}</b>?<br><span style="font-size:11.5px;color:#8bd48b;display:inline-block;margin-top:6px">Você receberá: ${rewardTxt}</span>`;
  }
  const yesBtn = document.getElementById('sellConfirmYesBtn');
  if(yesBtn) yesBtn.onclick = () => confirmSellItem();
  openModal('sellConfirmModal');
}
function confirmSellItem(){
  const it = _pendingSellItem;
  _pendingSellItem = null;
  closeModal('sellConfirmModal');
  if(!it) return;
  const hasGem = hasGems(it);
  if(hasGem){
    toast('⚠️ Retire as gemas deste equipamento no Ferreiro antes de vendê-lo!', '#ffd54f');
    return;
  }
  const gems = itemSellGems(it);
  save.inventory = save.inventory.filter(i => i !== it);
  addGems(gems);
  const goldRef = itemSellGoldRefund(it);
  if(goldRef > 0) save.gold = (save.gold || 0) + goldRef;
  persist(); Audio.sfx.purchase();
  renderEquip(); updateHUD();
  toast('Vendido por ' + (gemSummaryHtml(gems) || ('0' + stoneDiamond('white',13))) + (goldRef > 0 ? ` + ${goldRef.toLocaleString('pt-BR')} ouro` : ''), '#ffd700');
}

/* FERREIRO: SÍNTESE DE GEMAS (4 -> 1 ATÉ NÍVEL 10) + ENCAIXE MANUAL */
function switchForgeTab(tab){
  document.querySelectorAll('#forgeModal .tab').forEach(t => t.classList.toggle('active', t.dataset.ftab === tab));
  document.querySelectorAll('#forgeModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'ftab-' + tab));
  renderForge();
}
function getGemFuseGoldCost(level){
  return Math.round(50 * Math.pow(2.1, Math.max(0, level - 1)));
}
function fuseAttrGem(type, level){
  if(level >= MAX_GEM_LEVEL){ toast('Nível máximo (Nv.10) atingido!', '#ffd54f'); return; }
  const bag = save.attrGems[type] || {};
  const count = bag[level] || 0;
  if(count < 4){ toast('Precisa de 4 gemas Nv.' + level, '#ff6b6b'); return; }
  const goldCost = getGemFuseGoldCost(level);
  if((save.gold || 0) < goldCost){ toast(`Ouro insuficiente! Precisa de ${coinIconSVG(13)} ${goldCost.toLocaleString('pt-BR')}`, '#ff6b6b'); return; }
  save.gold -= goldCost;
  bag[level] = count - 4;
  addAttrGem(type, level + 1, 1);
  persist();
  festa('Gema Nv.' + (level + 1), ATTR_GEMS[type].color);
  Audio.sfx.forge();
  const info = ATTR_GEMS[type];
  toast(`Sintetizou ${info.icon} ${info.name} Nv.${level + 1}!`, info.color);
  renderForge();
  updateHUD();
}
function getItemByRef(refType, refKey){
  if(refType === 'eq') return save.equipment[refKey];
  return save.inventory[Number(refKey)];
}
let forgeGemItem = null;
function socketGemOnItem(refType, refKey, gemType, gemLevel){
  const it = getItemByRef(refType, refKey);
  if(!it) return;
  const slots = itemGems(it), i = slots.findIndex(g => !g);
  if(i < 0){ toast('4 encaixes cheios: toque numa gema para tirar', '#ffd54f'); return; }
  const bag = save.attrGems[gemType] || {};
  if((bag[gemLevel] || 0) <= 0){ toast('Sem gema disponível', '#ff6b6b'); return; }
  bag[gemLevel] -= 1;
  slots[i] = { t: gemType, l: gemLevel };
  if(state.player) recalcPlayerStats();
  persist();
  festa('Gema encaixada', ATTR_GEMS[gemType].color);
  Audio.sfx.forge();
  const info = ATTR_GEMS[gemType];
  toast(`Encaixou ${info.icon} ${info.short} Nv.${gemLevel} em ${getItemDisplayName(it)}!`, info.color);
  renderForge();
  updateHUD();
}
function removeGemFromItem(refType, refKey, index){
  const it = getItemByRef(refType, refKey);
  if(!it) return;
  const slots = itemGems(it), g = slots[index];
  if(!g) return;
  slots[index] = null;
  addAttrGem(g.t, g.l, 1);
  if(state.player) recalcPlayerStats();
  persist();
  Audio.sfx.equip();
  toast('Gema removida para a mochila', '#ffd54f');
  renderForge();
  updateHUD();
}
function renderForge(){
  renderForgeStars();
  if(typeof renderForgeEnhance === 'function') renderForgeEnhance();
  setTimeout(() => {
    const forge = document.getElementById('forgeModal');
    if (!forge) return;
    forge.querySelectorAll('button').forEach(btn => {
      const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (/^(Vermelho|Branco|Amarelo|Roxo|Verde|Laranja)$/i.test(txt)) {
        btn.style.display = 'none';
      }
    });
    const activeBracket = (typeof forgeBracket !== 'undefined' && forgeBracket)
      ? forgeBracket
      : ((typeof save !== 'undefined' && save && save.level && typeof getBracketForLevel === 'function')
        ? getBracketForLevel(save.level).id
        : 'b1');
    const cls = (typeof save !== 'undefined' && save && save.cls) || 'tank';
    const slots = ['weapon', 'armor', 'ornament', 'helmet', 'necklace', 'ring'];
    const cards = Array.from(forge.querySelectorAll('.forge-card, .shop-card, .event-card'));
    if (cards.length >= 6 && typeof buildTierClassEquipSVG === 'function') {
      slots.forEach((sl, i) => {
        const iconHolder = cards[i].querySelector('svg, img');
        if (iconHolder) {
          const wrap = document.createElement('span');
          wrap.innerHTML = buildTierClassEquipSVG(sl, cls, activeBracket, 36);
          if (wrap.firstChild) iconHolder.replaceWith(wrap.firstChild);
        }
      });
    }
  }, 0);
  const fg = document.getElementById('forgeGold');
  if(fg) fg.textContent = (save.gold || 0).toLocaleString('pt-BR');
  const synthList = document.getElementById('forgeSynthList');
  if(synthList){
    synthList.innerHTML = '';
    for(const type of ATTR_GEM_ORDER){
      const info = ATTR_GEMS[type];
      const bag = save.attrGems[type] || {};
      const levels = Object.keys(bag).map(Number).filter(l => (bag[l] > 0 || l === 1) && l <= MAX_GEM_LEVEL).sort((a,b)=>a-b);
      const card = document.createElement('div');
      card.className = 'forge-card';
      let rowsHtml = '';
      for(const lvl of levels){
        const cnt = bag[lvl] || 0;
        const bonusNow = getAttrGemBonus(type, lvl);
        if(lvl >= MAX_GEM_LEVEL){
          rowsHtml += `
            <div class="gem-level-row">
              <div><strong style="color:${info.color}">Nv.10 (MÁX)</strong> (x${cnt})<br><span style="color:#ffd54f;font-size:9px">${info.label} +${bonusNow}${type==='spd'?'%':''}</span></div>
              <span style="font-size:10px;color:#ffd54f;font-weight:800">MAX</span>
            </div>`;
        } else {
          const bonusNext = getAttrGemBonus(type, lvl + 1);
          const goldCost = getGemFuseGoldCost(lvl);
          const canFuse = cnt >= 4 && (save.gold || 0) >= goldCost;
          rowsHtml += `
            <div class="gem-level-row">
              <div>
                <strong style="color:${info.color}">Nv.${lvl}</strong> (x${cnt})<br>
                <span style="color:#aaa;font-size:9px">${info.label} +${bonusNow}${type==='spd'?'%':''} → +${bonusNext}${type==='spd'?'%':''} • ${coinIconSVG(11)} ${goldCost.toLocaleString('pt-BR')}</span>
              </div>
              <button class="fuse-btn" ${canFuse ? '' : 'disabled'} onclick="fuseAttrGem('${type}',${lvl})">4 + ${coinIconSVG(11)}${goldCost.toLocaleString('pt-BR')} → Nv.${lvl+1}</button>
            </div>`;
        }
      }
      card.innerHTML = `<h4 style="color:${info.color}">${info.icon} ${info.name}</h4>${rowsHtml}`;
      synthList.appendChild(card);
    }
  }

  const bagEl = document.getElementById('forgeGemBag');
  if(bagEl){
    const chips = [];
    for(const type of ATTR_GEM_ORDER){
      const info = ATTR_GEMS[type];
      const bag = save.attrGems[type] || {};
      const levels = Object.keys(bag).map(Number).filter(l => bag[l] > 0).sort((a,b)=>a-b);
      for(const lvl of levels){
        chips.push(`<span class="gem-badge" style="color:${info.color}">${info.icon} ${info.short} Nv.${lvl}: <b>${bag[lvl]}</b></span>`);
      }
    }
    bagEl.innerHTML = chips.length ? chips.join('') : '<span style="color:#888;font-size:11px">Você ainda não tem gemas de atributo. Derrote inimigos para dropar Gemas Nv.1!</span>';
  }

  const sockList = document.getElementById('forgeSocketList');
  if(sockList){
    sockList.innerHTML = '';
    const allItems = [];
    for(const sl of ALL_SLOTS){
      if(save.equipment[sl]) allItems.push({ refType:'eq', refKey:sl, label:'EQUIPADO', item:save.equipment[sl] });
    }
    

    if(allItems.length === 0){
      sockList.innerHTML = '<div style="text-align:center;color:#888;padding:24px">Equipe um item na mochila.</div>';
      return;
    }

    const sel = allItems.find(e => e.item === forgeGemItem) || allItems[0];
    forgeGemItem = sel.item;
    const el = (tag, cls, html, onclick) => { const d = document.createElement(tag); d.className = cls; d.innerHTML = html; if(onclick) d.onclick = onclick; return d; };
    const pick = el('div', 'gf-pick', '');
    for(const e of allItems) pick.appendChild(el('button', 'gf-item' + (e === sel ? ' on' : ''),
      equipSprite(e.item.slot, e.item.tier || 'white', null, e.item.bracketIdx) + `<small>${e.refType === 'eq' ? '✔ ' : ''}${SLOT_INFO[e.item.slot].name}</small>`,
      () => { forgeGemItem = e.item; renderForge(); }));
    const it = sel.item, left = el('div', 'gf-col', `<b>${getItemDisplayName(it)}</b><div class="gf-stats">⚡ ${calcItemPower(it)} • ${statsToStr(getItemTotalStats(it))}</div>`);
    const holes = el('div', 'gf-grid', '');
    itemGems(it).forEach((g, i) => holes.appendChild(el('button', 'gf-gem' + (g ? ' on' : ''),
      g ? `${ATTR_GEMS[g.t].icon}<small>${ATTR_GEMS[g.t].short} Nv.${g.l}<br>+${getAttrGemBonus(g.t, g.l)}${g.t === 'spd' ? '%' : ''}</small>` : '<span>＋</span><small>Vazio</small>',
      () => removeGemFromItem(sel.refType, sel.refKey, i))));
    left.appendChild(holes);
    const right = el('div', 'gf-col', '<b>💎 Minhas gemas</b><div class="gf-stats">Toque para encaixar. Toque no encaixe para tirar.</div>');
    const grid = el('div', 'gf-grid', '');
    for(const type of ATTR_GEM_ORDER){
      const bag = save.attrGems[type] || {};
      for(const lvl of Object.keys(bag).map(Number).filter(l => bag[l] > 0).sort((x, y) => y - x))
        grid.appendChild(el('button', 'gf-gem', `${ATTR_GEMS[type].icon}<small>${ATTR_GEMS[type].short} Nv.${lvl}<br>x${bag[lvl]}</small>`,
          () => socketGemOnItem(sel.refType, sel.refKey, type, lvl)));
    }
    if(!grid.children.length) grid.innerHTML = '<small style="grid-column:1/-1;color:#cbd5e1">Sem gemas ainda. Derrote inimigos.</small>';
    right.appendChild(grid);
    const cols = el('div', 'gf-cols', ''); cols.append(left, right);
    sockList.append(pick, cols);
  }
}

/* CHECK-IN DIÁRIO (7 DIAS) */
function grantStarterKit6(){
  if(!Array.isArray(save.inventory)) save.inventory = [];
  for(const slot of ALL_SLOTS){
    const tpl = SHOP_CATALOG.find(i => i.bracketId === 'b1' && i.slot === slot) || SHOP_CATALOG.find(i => i.slot === slot);
    if(!tpl) continue;
    const starterStats = {};
    for(const k in tpl.stats){
      starterStats[k] = Math.max(1, Math.round(tpl.stats[k] * 0.56));
    }
    save.inventory.push({
      id: 'starter_' + slot + '_' + Date.now() + '_' + Math.floor(Math.random()*999),
      name: 'Kit Iniciante • ' + SLOT_INFO[slot].name,
      slot: slot,
      tier: 'white',
      bracketId: 'b1',
      bracketIdx: 0,
      bracketLabel: 'Nv.1-20',
      bracketName: 'Iniciante',
      levelMin: 1,
      price: { white:0, green:0, yellow:0, red:0 },
      stats: starterStats,
      sockets: { atk:0, def:0, hp:0, spd:0 },
      fromShop: false
    });
  }
}


const CHECKIN_REWARDS = [
  { day:1, desc:`🎒 6 Equipamentos Iniciantes • 200 Ouro`, give:()=>{ save.gold += 200; } },
  { day:2, desc:`600 Ouro • 5 Poções`, give:()=>{ save.gold += 600; localStorage.setItem('mw_potBonus', (+localStorage.getItem('mw_potBonus')||0) + 5); } },
  { day:3, desc:`2 Gemas Ataque • 2 Gemas Defesa`, give:()=>{ addAttrGem('atk', 1, 2); addAttrGem('def', 1, 2); } },
  { day:4, desc:`800 Ouro • 50 Diamantes`, give:()=>{ save.gold += 800; save.diamonds += 50; } },
  { day:5, desc:`2 Gemas Vida • 2 Gemas Vel.`, give:()=>{ addAttrGem('hp', 1, 2); addAttrGem('spd', 1, 2); } },
  { day:6, desc:`1500 Ouro • 150 Diamantes`, give:()=>{ save.gold += 1500; save.diamonds += 150; } },
  { day:7, desc:`👑 1 Equipamento A+ à sua escolha`, give:(slot)=>premioEquip(slot) }
];
function getTodayStr(){
  const d = new Date();
  const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,'0'), day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
function canClaimCheckinToday(){
  if(!save.checkin) save.checkin = { streak:0, lastDate:null };
  return save.checkin.lastDate !== getTodayStr();
}
function ensureClaimedStarterKit6(){
  try {
    if(!save || !save.checkin || save.starterKitCompensated_v1) return;
    const claimed = (save.checkin.streak || 0) > 0 || !!save.checkin.lastDate;
    if(!claimed) return;
    const inv = Array.isArray(save.inventory) ? save.inventory : [];
    const hasStarter = inv.some(it => it && String(it.id || '').startsWith('starter_'));
    /* sem kit: equipamento so dropa */
    save.starterKitCompensated_v1 = true;
    persist();
  } catch(e){}
}
function updateCheckinDot(){
  ensureClaimedStarterKit6();
  const dot = document.getElementById('checkinDot');
  if(dot) dot.style.display = canClaimCheckinToday() ? 'block' : 'none';
}
function claimCheckin(dayIdx, escolha){
  if(!canClaimCheckinToday()){ toast('Você já resgatou o check-in de hoje!', '#ffd54f'); return; }
  const currentDay = (save.checkin.streak % 7);
  if(dayIdx !== currentDay) return;
  if(dayIdx === 6 && !escolha){ escolherPremio(); return; }
  CHECKIN_REWARDS[dayIdx].give(escolha);
  if(!save.starterKitGiven){ grantStarterKit6(); save.starterKitGiven = true; }
  save.checkin.streak = (save.checkin.streak + 1) % 7;
  save.checkin.lastDate = getTodayStr();
  persist(); Audio.sfx.phaseComplete();
  toast(`Check-in Dia ${dayIdx + 1} resgatado!`, '#7ce8ff');
  renderCheckin(); updateHUD();
}
function renderCheckin(){
  const grid = document.getElementById('checkinGrid');
  if(!grid) return;
  grid.innerHTML = '';
  const canClaim = canClaimCheckinToday();
  const currentIdx = save.checkin.streak % 7;
  CHECKIN_REWARDS.forEach((rw, idx) => {
    const isClaimed = idx < currentIdx;
    const isToday = idx === currentIdx && canClaim;
    const card = document.createElement('div');
    card.className = 'checkin-card' + (rw.day===7?' day7':'') + (isClaimed?' claimed':'') + (isToday?' today':'');
    card.innerHTML = `
      <div class="checkin-day">DIA ${rw.day}${rw.day===7?' 🏆':''}</div>
      <div class="checkin-rew">${rw.desc.replace(/\n/g,'<br>')}</div>
      <button class="${isToday?'btn-primary':'btn-secondary'}" style="padding:6px 10px;font-size:11px;border-radius:10px" ${isToday?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isToday ? '🎁 Resgatar' : 'Bloqueado'}</button>`;
    if(isToday) card.querySelector('button').onclick = () => claimCheckin(idx);
    grid.appendChild(card);
  });
}

/* CONFIGURAÇÕES */
function syncCfgPills(){
  const g = save.gender || 'male';
  document.querySelectorAll('#cfgGenderPills .cfg-pill').forEach(b => b.classList.toggle('active', b.dataset.val === g));
  const m = save.atkMode || 'nearest';
  document.querySelectorAll('#cfgAtkModePills .cfg-pill').forEach(b => b.classList.toggle('active', b.dataset.val === m));
}
function setCfgGender(g){
  save.gender = g;
  persist();
  syncCfgPills();
  updateLobbyUI();
}
function setCfgAtkMode(m){
  save.atkMode = m;
  persist();
  syncCfgPills();
}
function applyHudOpacity(){
  const joyEl = document.getElementById('joy');
  const abEl = document.getElementById('abilities');
  const atkWrapEl = document.getElementById('attackWrap');
  const joyOp = Math.min(1, Math.max(0.1, Number(save.joyOpacity ?? 1)));
  const skOp = Math.min(1, Math.max(0.1, Number(save.skillsOpacity ?? 1)));
  if(joyEl) joyEl.style.opacity = String(joyOp);
  if(abEl) abEl.style.opacity = String(skOp);
  if(atkWrapEl) atkWrapEl.style.opacity = String(skOp);
}
function openCfgModal(){
  document.getElementById('cfgSoundSwitch').classList.toggle('on', !save.muted);
  document.getElementById('cfgVolume').value = Math.round(save.volume * 100);
  const jPct = Math.round((save.joyOpacity ?? 1) * 100);
  const sPct = Math.round((save.skillsOpacity ?? 1) * 100);
  const jSlider = document.getElementById('cfgJoyOpacity');
  const sSlider = document.getElementById('cfgSkillsOpacity');
  const jTxt = document.getElementById('cfgJoyOpacityTxt');
  const sTxt = document.getElementById('cfgSkillsOpacityTxt');
  if(jSlider) jSlider.value = jPct;
  if(sSlider) sSlider.value = sPct;
  if(jTxt) jTxt.textContent = jPct + '%';
  if(sTxt) sTxt.textContent = sPct + '%';
  syncCfgPills();
  applyHudOpacity();
  openModal('cfgModal');
}
document.getElementById('cfgBtn').addEventListener('click', openCfgModal);
document.getElementById('cfgSoundSwitch').addEventListener('click', () => {
  save.muted = !save.muted;
  Audio.setMuted(save.muted);
  document.getElementById('cfgSoundSwitch').classList.toggle('on', !save.muted);
  persist();
});
document.getElementById('cfgVolume').addEventListener('input', (e) => {
  save.volume = e.target.value / 100;
  Audio.setVolume(save.volume);
  persist();
});
document.getElementById('cfgJoyOpacity')?.addEventListener('input', (e) => {
  const pct = Math.max(10, Math.min(100, Number(e.target.value) || 100));
  save.joyOpacity = pct / 100;
  const txt = document.getElementById('cfgJoyOpacityTxt');
  if(txt) txt.textContent = pct + '%';
  applyHudOpacity();
  persist();
});
document.getElementById('cfgSkillsOpacity')?.addEventListener('input', (e) => {
  const pct = Math.max(10, Math.min(100, Number(e.target.value) || 100));
  save.skillsOpacity = pct / 100;
  const txt = document.getElementById('cfgSkillsOpacityTxt');
  if(txt) txt.textContent = pct + '%';
  applyHudOpacity();
  persist();
});
setTimeout(applyHudOpacity, 0);

/* BOTÕES DO HUD */
/* PACOTE DE PRIMEIRA RECARGA (R$ 15,99) + PIX */
const PAYMENT_API_URL = 'https://rpg-xi0v.onrender.com';
const ARENA_API_URL = 'https://epicos-online.silvasan356.workers.dev';
let activePix = { id: null, item: null, timer: null };

function closePixModal(){
  if(activePix.timer){ clearInterval(activePix.timer); activePix.timer = null; }
  activePix.id = null; activePix.item = null;
  closeModal('pixModal'); const _pmClose = document.getElementById('pixModal'); if(_pmClose) _pmClose.style.display = '';
}
function copyPixCode(){
  const el = document.getElementById('pixCopyCode');
  if(!el || !el.value) return;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(el.value).then(() => toast('Código PIX copiado!', '#8bd48b')).catch(() => {
      el.select(); try { document.execCommand('copy'); toast('Código PIX copiado!', '#8bd48b'); } catch(e){}
    });
  } else {
    el.select(); try { document.execCommand('copy'); toast('Código PIX copiado!', '#8bd48b'); } catch(e){}
  }
}
function grantPurchasedItem(itemCode){
  if(itemCode === 'first_recharge_f'){
    if(save.firstRechargeClaimed) return;
    save.firstRechargeClaimed = true;
  if(!Array.isArray(save.ownedWings)) save.ownedWings = [];
  if(!save.ownedWings.includes('hell_glb')) save.ownedWings.push('hell_glb');
  if(!Array.isArray(save.wings)) save.wings = [];
  if(!save.wings.includes('hell_glb')) save.wings.push('hell_glb');
  if(!save.unlockedWings || typeof save.unlockedWings !== 'object') save.unlockedWings = {};
  save.unlockedWings['hell_glb'] = true;
  save.diamonds = (Number(save.diamonds) || 0) + 5000;
  save.gold = (Number(save.gold) || 0) + 50000;
    if(typeof addAttrGem === "function") addAttrGem("atk", 3, 6);
    premioArco();
  if(typeof persist === 'function') persist();
  if(typeof updateHUD === 'function') updateHUD();
  closeModal('firstRechargeModal');
    updateHUD();
    if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
    toast(`🦋 Primeira Recarga! Asas Infernais, +5.000 ${diaIconSVG(13)} e +50.000 Ouro!`, '#ffd740');
    return;
  }
  const pk = DIAMOND_PACKS.find(p => p.id === itemCode);
  if(pk){
    save.diamonds = (save.diamonds || 0) + pk.amount;
    save.rechargedDiamonds = (save.rechargedDiamonds || 0) + pk.amount;
    persist(); Audio.sfx.purchase();
    toast(`${diaIconSVG(14)} +${pk.amount.toLocaleString('pt-BR')} Diamantes creditados!`, '#7ce8ff');
    renderBuyDiamonds(); updateHUD();
  }
}
const PIX_PEND = 'epicos_pix_pendente';
function lerPix(){ try { return JSON.parse(localStorage.getItem(PIX_PEND)) || []; } catch(e){ return []; } }
function gravarPix(l){ try { localStorage.setItem(PIX_PEND, JSON.stringify(l.slice(-10))); } catch(e){} }
const pixResgatando = new Set();
async function resgatarPix(id){
  id = String(id);
  if(!getSession() || !save.cls || pixResgatando.has(id)) return;
  pixResgatando.add(id);
  try {
    const r = await fetch(ARENA_API_URL + '/online/save', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getSession() },
      body: JSON.stringify({ paymentId: id }) });
    const d = await r.json();
    if(d.ok) grantPurchasedItem(d.item);
    if(d.ok || d.done) gravarPix(lerPix().filter(x => x !== id));
  } catch(e){} finally { pixResgatando.delete(id); }
}
setInterval(() => lerPix().forEach(resgatarPix), 20000);
async function checkPixNow(){
  if(!activePix.id || activePix.checking) return;
  activePix.checking = true;
  try {
    const res = await fetch(`/pix/${encodeURIComponent(activePix.id)}`);
    const data = await res.json();
    const stEl = document.getElementById('pixStatusTxt');
    if(data && data.status === 'approved'){
      if(stEl){ stEl.textContent = '✅ Pagamento aprovado!'; stEl.style.color = '#8bd48b'; }
      const pid = activePix.id;
      closePixModal();
      await resgatarPix(pid);
    } else if(data && data.status){
      if(stEl) stEl.textContent = `⏳ Status: ${data.status} (aguardando PIX...)`;
    }
  } catch(e){}
  finally { activePix.checking = false; }
}
async function startPixCheckout(itemCode, label){
  if(!getSession()){ toast('Entre com o Google para comprar.', '#ffd54f'); return; }
  /* PIX via /pix no mesmo domínio */
  document.getElementById('pixModalTitle').textContent = label || 'Escaneie o QR Code ou copie o código PIX';
  document.getElementById('pixQrBox').innerHTML = '<div style="padding:20px;text-align:center">⏳ Conectando ao servidor PIX...<br><span style="font-size:10px;color:#555">(Pode levar até 30s na 1ª vez)</span></div>';
  document.getElementById('pixCopyCode').value = '';
  document.getElementById('pixStatusTxt').textContent = '⏳ Gerando QR Code PIX...';
  document.getElementById('pixStatusTxt').style.color = '#ffd54f';
  openModal('pixModal'); const _pm = document.getElementById('pixModal'); if (_pm) { _pm.style.zIndex = '99999'; _pm.classList.add('show'); }
  try {
    const res = await fetch('/pix', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: itemCode, user: save.playerId })
    });
    const data = await res.json();
    if(!res.ok || !data.qr_code){
      document.getElementById('pixQrBox').innerHTML = `<div style="color:#c62828;padding:12px;text-align:center">❌ ${data.error || 'Erro ao gerar PIX'}</div>`;
      document.getElementById('pixStatusTxt').textContent = 'Erro ao gerar cobrança';
      return;
    }
    if(data.qr_code_base64){
      document.getElementById('pixQrBox').innerHTML = `<img src="data:image/png;base64,${data.qr_code_base64}" style="width:108px;height:108px;display:block">`;
    } else {
      document.getElementById('pixQrBox').innerHTML = '<div style="padding:12px;text-align:center">Use o código Copia e Cola abaixo</div>';
    }
    document.getElementById('pixCopyCode').value = data.qr_code;
    document.getElementById('pixStatusTxt').textContent = '⏳ Aguardando pagamento PIX...';
    activePix.id = data.payment_id;
    gravarPix(lerPix().concat(String(data.payment_id)));
    activePix.item = itemCode;
    if(activePix.timer) clearInterval(activePix.timer);
    activePix.timer = setInterval(checkPixNow, 5000);
  } catch(e){
    document.getElementById('pixQrBox').innerHTML = '<div style="color:#c62828;padding:12px;text-align:center">❌ Falha ao conectar ao servidor de pagamento.</div>';
    document.getElementById('pixStatusTxt').textContent = 'Sem conexão';
  }
}

function openFirstRecharge(){
  if(save.firstRechargeClaimed){ toast('Você já resgatou a Primeira Recarga!', '#ffd54f'); return; }
  const prev = document.getElementById('frSkinPreview');
  if(prev && window._butterflyThumbUrl){
    prev.innerHTML = '<img src="' + window._butterflyThumbUrl + '" data-thumb-ok="1" alt="Asa de Borboleta" style="width:96px;height:96px;object-fit:contain;object-position:center;border-radius:10px;display:block;margin:0 auto">';
    prev.setAttribute('data-bf-ready', 'thumb');
  }
  openModal('firstRechargeModal');
}
async function buyFirstRecharge(isTest){ const _a=arguments,_t=this; if(!_simNao(()=>buyFirstRecharge.apply(_t,_a))) return;
  if(save.firstRechargeClaimed){ toast('Pacote já resgatado!', '#ffd54f'); return; }
  await startPixCheckout('first_recharge_f', '1ª Recarga • R$ 15,99');
}

/* EVENTOS DE ABATE DE MONSTROS */
const KILL_EVENTS = [
  { id:'k500',  goal:500,  desc:`16${stoneDiamond('white',13)} 6${stoneDiamond('green',13)} • ${coinIconSVG(13)} 200 Ouro`,                 give:()=>{ save.gems.white+=16; save.gems.green+=6; save.gold+=200; } },
  { id:'k1000', goal:1000, desc:`24${stoneDiamond('white',13)} 10${stoneDiamond('green',13)} 4${stoneDiamond('yellow',13)} • ${coinIconSVG(13)} 400 Ouro`,           give:()=>{ save.gems.white+=24; save.gems.green+=10; save.gems.yellow+=4; save.gold+=400; } },
  { id:'k1500', goal:1500, desc:`30${stoneDiamond('white',13)} 14${stoneDiamond('green',13)} 6${stoneDiamond('yellow',13)} 2${stoneDiamond('red',13)} • ${coinIconSVG(13)} 700 Ouro`,      give:()=>{ save.gems.white+=30; save.gems.green+=14; save.gems.yellow+=6; save.gems.red+=2; save.gold+=700; } },
  { id:'k2000', goal:2000, desc:`40${stoneDiamond('white',13)} 20${stoneDiamond('green',13)} 8${stoneDiamond('yellow',13)} 4${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.000 Ouro`,     give:()=>{ save.gems.white+=40; save.gems.green+=20; save.gems.yellow+=8; save.gems.red+=4; save.gold+=1000; } },
  { id:'k3000', goal:3000, desc:`50${stoneDiamond('white',13)} 24${stoneDiamond('green',13)} 12${stoneDiamond('yellow',13)} 6${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.600 Ouro`,     give:()=>{ save.gems.white+=50; save.gems.green+=24; save.gems.yellow+=12; save.gems.red+=6; save.gold+=1600; } },
];
const RECHARGE_EVENTS = [
  { id:'r300',   goal:300,   desc:`12${stoneDiamond('white',13)} 4${stoneDiamond('green',13)} • ${coinIconSVG(13)} 120 Ouro`,                 give:()=>{ save.gems.white+=12; save.gems.green+=4; save.gold+=120; } },
  { id:'r1000',  goal:1000,  desc:`20${stoneDiamond('white',13)} 8${stoneDiamond('green',13)} 2${stoneDiamond('yellow',13)} • ${coinIconSVG(13)} 300 Ouro`,            give:()=>{ save.gems.white+=20; save.gems.green+=8; save.gems.yellow+=2; save.gold+=300; } },
  { id:'r2500',  goal:2500,  desc:`28${stoneDiamond('white',13)} 12${stoneDiamond('green',13)} 4${stoneDiamond('yellow',13)} 2${stoneDiamond('red',13)} • ${coinIconSVG(13)} 700 Ouro`,       give:()=>{ save.gems.white+=28; save.gems.green+=12; save.gems.yellow+=4; save.gems.red+=2; save.gold+=700; } },
  { id:'r5000',  goal:5000,  desc:`36${stoneDiamond('white',13)} 16${stoneDiamond('green',13)} 8${stoneDiamond('yellow',13)} 4${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.200 Ouro`,       give:()=>{ save.gems.white+=36; save.gems.green+=16; save.gems.yellow+=8; save.gems.red+=4; save.gold+=1200; } },
  { id:'r10000', goal:10000, desc:`50${stoneDiamond('white',13)} 24${stoneDiamond('green',13)} 12${stoneDiamond('yellow',13)} 6${stoneDiamond('red',13)} • ${coinIconSVG(13)} 2.000 Ouro`,      give:()=>{ save.gems.white+=50; save.gems.green+=24; save.gems.yellow+=12; save.gems.red+=6; save.gold+=2000; } },
];
const CONSUME_EVENTS = [
  { id:'c20k',  goal:20000,  desc:`100${stoneDiamond('white',13)} 50${stoneDiamond('green',13)} 30${stoneDiamond('yellow',13)} 20${stoneDiamond('red',13)} • ${coinIconSVG(13)} 6.000 Ouro`,   give:()=>{ save.gems.white+=100; save.gems.green+=50; save.gems.yellow+=30; save.gems.red+=20; save.gold+=6000; } },
  { id:'c50k',  goal:50000,  desc:`300${stoneDiamond('white',13)} 150${stoneDiamond('green',13)} 90${stoneDiamond('yellow',13)} 60${stoneDiamond('red',13)} • ${coinIconSVG(13)} 20.000 Ouro`, give:()=>{ save.gems.white+=300; save.gems.green+=150; save.gems.yellow+=90; save.gems.red+=60; save.gold+=20000; } },
  { id:'c100k', goal:100000, desc:`900${stoneDiamond('white',13)} 450${stoneDiamond('green',13)} 270${stoneDiamond('yellow',13)} 180${stoneDiamond('red',13)} • ${coinIconSVG(13)} 60.000 Ouro`,give:()=>{ save.gems.white+=900; save.gems.green+=450; save.gems.yellow+=270; save.gems.red+=180; save.gold+=60000; } },
];
function spendDiamonds(amount){
  const amt = Math.max(0, Number(amount) || 0);
  if(amt <= 0) return;
  save.diamonds = Math.max(0, (save.diamonds || 0) - amt);
  save.spentDiamonds = (save.spentDiamonds || 0) + amt;
  updateEventsDot();
}
function claimConsumeEvent(id){
  const ev = CONSUME_EVENTS.find(e => e.id === id);
  if(!ev) return;
  if((save.spentDiamonds || 0) < ev.goal) return;
  if(!Array.isArray(save.claimedConsumeEvents)) save.claimedConsumeEvents = [];
  if(save.claimedConsumeEvents.includes(id)) return;
  ev.give();
  save.claimedConsumeEvents.push(id);
  persist(); Audio.sfx.phaseComplete();
  toast(`💎 Evento de consumo (${ev.goal.toLocaleString('pt-BR')} diamantes) resgatado!`, '#f472b6');
  renderEvents(); updateHUD();
}
const LEVEL_EVENTS = [
  { id:'lv10', goal:10, desc:`2${stoneDiamond('white',13)} • 2${stoneDiamond('green',13)}`,   give:()=>{ save.gems.white+=2; save.gems.green+=2; } },
  { id:'lv20', goal:20, desc:`2${stoneDiamond('green',13)} • 2${stoneDiamond('yellow',13)}`,  give:()=>{ save.gems.green+=2; save.gems.yellow+=2; } },
  { id:'lv30', goal:30, desc:`4${stoneDiamond('green',13)} • 2${stoneDiamond('yellow',13)}`,  give:()=>{ save.gems.green+=4; save.gems.yellow+=2; } },
  { id:'lv40', goal:40, desc:`2${stoneDiamond('yellow',13)} • 2${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=2; save.gems.red+=2; } },
  { id:'lv50', goal:50, desc:`4${stoneDiamond('yellow',13)} • 2${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=4; save.gems.red+=2; } },
  { id:'lv60', goal:60, desc:`4${stoneDiamond('yellow',13)} • 4${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=4; save.gems.red+=4; } },
  { id:'lv70', goal:70, desc:`6${stoneDiamond('yellow',13)} • 4${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=6; save.gems.red+=4; } },
  { id:'lv80', goal:80, desc:`6${stoneDiamond('yellow',13)} • 6${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=6; save.gems.red+=6; } },
];
function claimLevelEvent(id){
  const ev = LEVEL_EVENTS.find(e => e.id === id);
  if(!ev) return;
  if((save.level || 1) < ev.goal) return;
  if(!Array.isArray(save.claimedLevelEvents)) save.claimedLevelEvents = [];
  if(save.claimedLevelEvents.includes(id)) return;
  ev.give();
  save.claimedLevelEvents.push(id);
  persist(); Audio.sfx.phaseComplete();
  toast(`⭐ Evento de Nível ${ev.goal} resgatado!`, '#ffd740');
  renderEvents(); updateHUD();
}
const POWER_EVENTS = [
  { id:'p50k',  goal:50000,  desc:`${diaIconSVG(13)} 200 • 4${stoneDiamond('yellow',13)} 4${stoneDiamond('red',13)} • ${coinIconSVG(13)} 600 Ouro`,   give:()=>{ save.diamonds=(save.diamonds||0)+200; save.gems.yellow+=4; save.gems.red+=4; save.gold+=600; } },
  { id:'p100k', goal:100000, desc:`${diaIconSVG(13)} 400 • 6${stoneDiamond('yellow',13)} 6${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.000 Ouro`, give:()=>{ save.diamonds=(save.diamonds||0)+400; save.gems.yellow+=6; save.gems.red+=6; save.gold+=1000; } },
  { id:'p200k', goal:200000, desc:`${diaIconSVG(13)} 700 • 8${stoneDiamond('yellow',13)} 8${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.600 Ouro`, give:()=>{ save.diamonds=(save.diamonds||0)+700; save.gems.yellow+=8; save.gems.red+=8; save.gold+=1600; } },
  { id:'p500k', goal:500000, desc:`${diaIconSVG(13)} 1.000 • 12${stoneDiamond('yellow',13)} 12${stoneDiamond('red',13)} • ${coinIconSVG(13)} 3.000 Ouro`, give:()=>{ save.diamonds=(save.diamonds||0)+1000; save.gems.yellow+=12; save.gems.red+=12; save.gold+=3000; } },
];
function claimPowerEvent(id){
  const ev = POWER_EVENTS.find(e => e.id === id);
  if(!ev) return;
  if(calcPlayerPower() < ev.goal) return;
  if(!Array.isArray(save.claimedPowerEvents)) save.claimedPowerEvents = [];
  if(save.claimedPowerEvents.includes(id)) return;
  ev.give();
  save.claimedPowerEvents.push(id);
  persist(); Audio.sfx.phaseComplete();
  toast(`⚡ Evento de ${ev.goal.toLocaleString('pt-BR')} Poder resgatado!`, '#ffd740');
  renderEvents(); updateHUD();
}
function switchEventTab(tab){
  document.querySelectorAll('#eventsModal .tab').forEach(t => t.classList.toggle('active', t.dataset.etab === tab));
  document.querySelectorAll('#eventsModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'etab-' + tab));
  renderEvents();
}
function claimRechargeEvent(id){
  const ev = RECHARGE_EVENTS.find(e => e.id === id);
  if(!ev) return;
  if((save.rechargedDiamonds || 0) < ev.goal) return;
  if(!Array.isArray(save.claimedRechargeEvents)) save.claimedRechargeEvents = [];
  if(save.claimedRechargeEvents.includes(id)) return;
  ev.give();
  save.claimedRechargeEvents.push(id);
  persist(); Audio.sfx.phaseComplete();
  toast(`${diaIconSVG(14)} Evento de ${ev.goal.toLocaleString('pt-BR')} diamantes resgatado!`, '#7ce8ff');
  renderEvents(); updateHUD();
}
function getWeekKey(){
  const now = new Date();
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return d.getUTCFullYear() + '-W' + String(weekNo).padStart(2, '0');
}
function ensureWeeklyEvent(){
  if(!save) return;
  const wk = getWeekKey();
  if(!save.weeklyEventWeek){
    save.weeklyEventWeek = wk;
    if(typeof save.weeklyKills !== 'number') save.weeklyKills = save.totalKills || 0;
  } else if(save.weeklyEventWeek !== wk){
    save.weeklyEventWeek = wk;
    save.weeklyKills = 0;
    save.claimedEvents = [];
  }
  if(!Array.isArray(save.claimedEvents)) save.claimedEvents = [];
}
const PURPLE_WING_EVENT_DATE = '2026-12-14';
const ONE_MILLION_DIAMOND_EVENT_DATE = '2026-12-25';
function isPurpleWingEventActive(){
  return getTodayStr() === PURPLE_WING_EVENT_DATE;
}
function isOneMillionDiamondEventActive(){ return false;
  return getTodayStr() === ONE_MILLION_DIAMOND_EVENT_DATE;
}
function claimOneMillionDiamondEvent(auto){
  if(!isOneMillionDiamondEventActive()){
    if(!auto) toast('Esta promoção expirou!', '#ff6b6b');
    return false;
  }
  if(save.claimedNatal2026Diamantes){
    if(!auto) toast('Você já recebeu 1.000.000 de Diamantes hoje!', '#ffd54f');
    return false;
  }
  save.claimedNatal2026Diamantes = true;
  save.diamonds = (save.diamonds || 0) + 1000000;
  persist();
  updateHUD();
  if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
  if(Audio && Audio.sfx && Audio.sfx.phaseComplete) Audio.sfx.phaseComplete();
  toast('💎 PROMOÇÃO DE HOJE! +1.000.000 Diamantes adicionados!', '#38bdf8');
  if(!auto) renderEvents();
  return true;
}
function checkTodayOneMillionDiamondPromo(){
  if(isOneMillionDiamondEventActive() && !save.claimedNatal2026Diamantes){
    claimOneMillionDiamondEvent(true);
  }
}
function claimPurpleWingEvent(){
  if(!isPurpleWingEventActive()){ toast('Este evento expirou!', '#ff6b6b'); renderEvents(); return; }
  if(!Array.isArray(save.ownedWings)) save.ownedWings = [];
  if(save.ownedWings.includes('flame_purple') && save.claimedPurpleWingEvent) return;
  if(!save.ownedWings.includes('flame_purple')) save.ownedWings.push('flame_purple');
  save.equippedWing = 'flame_purple';
  save.claimedPurpleWingEvent = true;
  if(state.player) recalcPlayerStats();
  persist(); Audio.sfx.phaseComplete();
  toast('🔥 Asa Flamejante Roxa resgatada e equipada grátis!', '#d8b4fe');
  renderEvents(); updateHUD();
  if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function hasClaimableEvent(){
  ensureWeeklyEvent();
  const kills = save.weeklyKills || 0;
  const claimed = save.claimedEvents || [];
  const rech = save.rechargedDiamonds || 0;
  const rClaimed = save.claimedRechargeEvents || [];
  const pwr = calcPlayerPower();
  const pClaimed = save.claimedPowerEvents || [];
  const lvl = save.level || 1;
  const lClaimed = save.claimedLevelEvents || [];
  const spent = save.spentDiamonds || 0;
  const cClaimed = save.claimedConsumeEvents || [];
  return KILL_EVENTS.some(ev => kills >= ev.goal && !claimed.includes(ev.id)) ||
         LEVEL_EVENTS.some(ev => lvl >= ev.goal && !lClaimed.includes(ev.id)) ||
         POWER_EVENTS.some(ev => pwr >= ev.goal && !pClaimed.includes(ev.id)) ||
         RECHARGE_EVENTS.some(ev => rech >= ev.goal && !rClaimed.includes(ev.id)) ||
         CONSUME_EVENTS.some(ev => spent >= ev.goal && !cClaimed.includes(ev.id)) ||
         (isPurpleWingEventActive() && !(save.ownedWings || []).includes('flame_purple')) ||
         (isOneMillionDiamondEventActive() && !save.claimedNatal2026Diamantes);
}
function updateEventsDot(){
  const d = document.getElementById('eventsDot');
  if(d) d.style.display = hasClaimableEvent() ? 'block' : 'none';
}
function openEventsFromLobby(){
  try{
    if((isPurpleWingEventActive() && !(save.ownedWings || []).includes('flame_purple')) || (isOneMillionDiamondEventActive() && !save.claimedNatal2026Diamantes)) switchEventTab('special');
    else renderEvents();
  }catch(e){ console.error(e); }
  openModal('eventsModal');
}
function claimKillEvent(id){
  ensureWeeklyEvent();
  const ev = KILL_EVENTS.find(e => e.id === id);
  if(!ev) return;
  if((save.weeklyKills || 0) < ev.goal) return;
  if(!Array.isArray(save.claimedEvents)) save.claimedEvents = [];
  if(save.claimedEvents.includes(id)) return;
  ev.give();
  save.claimedEvents.push(id);
  persist(); Audio.sfx.phaseComplete();
  toast(`🎉 Evento semanal de ${ev.goal} abates resgatado!`, '#ffd740');
  renderEvents(); updateHUD();
}
function renderEvents(){
  ensureWeeklyEvent();
  const spTab = document.getElementById('eventTabSpecial');
  const spPane = document.getElementById('etab-special');
  const spList = document.getElementById('specialEventsList');
  const spActive = isPurpleWingEventActive();
  if(spTab) spTab.style.display = spActive ? '' : 'none';
  if(!spActive && spPane && spPane.classList.contains('active')){
    switchEventTab('kills');
    return;
  }
  if(spActive && spList && WINGS.flame_purple){
    const w = WINGS.flame_purple;
    const owned = (save.ownedWings || []).includes('flame_purple');
    const pwr = calcWingPower(w);
    const diaClaimed = Boolean(save.claimedNatal2026Diamantes);
    const diaCard = isOneMillionDiamondEventActive() ? `
      <div class="event-card ${diaClaimed ? 'claimed' : 'ready'}" style="border-color:#38bdf8;margin-bottom:8px">
        <div style="width:56px;height:56px;flex-shrink:0;display:flex;align-items:center;justify-content:center">${diaIconSVG(42)}</div>
        <div style="flex:1;min-width:190px">
          <div style="font-size:13.5px;font-weight:900;color:${diaClaimed?'#8bd48b':'#7ce8ff'}">💎 1.000.000 Diamantes (Login de Hoje!)</div>
          <div style="font-size:11px;color:#e0f2fe;margin-top:2px;font-weight:700">Todos que logarem hoje recebem 1.000.000 de Diamantes!</div>
          <div style="font-size:10.5px;color:#fde047;margin-top:3px;font-weight:800">⏳ Só hoje (25/12/2026) — esta promoção sai sozinha amanhã!</div>
        </div>
        <button class="${diaClaimed?'btn-secondary':'btn-primary'}" style="padding:8px 14px;font-size:11.5px" ${diaClaimed?'disabled':''} onclick="claimOneMillionDiamondEvent(false)">${diaClaimed ? '✅ Resgatado' : '💎 Resgatar'}</button>
      </div>` : '';
    spList.innerHTML = diaCard + `
      <div class="event-card ${owned ? 'claimed' : 'ready'}" style="border-color:#c084fc">
        <div style="width:56px;height:56px;flex-shrink:0">${wingSprite('flame_purple')}</div>
        <div style="flex:1;min-width:190px">
          <div style="font-size:13.5px;font-weight:900;color:${owned?'#8bd48b':'#f0abfc'}">🔥 ${w.name} (Grátis Hoje!)</div>
          <div style="font-size:11px;color:#e9d5ff;margin-top:2px;font-weight:700">⚡ +${pwr.toLocaleString('pt-BR')} Poder • ⚔️ ❤️ 🛡️ +${Math.round(modaPctAsa(w)*100)}% (quando equipada)</div>
          <div style="font-size:10.5px;color:#fde047;margin-top:3px;font-weight:800">⏳ Exclusivo para quem logar hoje (14/12/2026) — sai automaticamente amanhã!</div>
        </div>
        <button class="${owned?'btn-secondary':'btn-primary'}" style="padding:8px 14px;font-size:11.5px" ${owned?'disabled':''} onclick="claimPurpleWingEvent()">${owned ? '✅ Resgatado' : '🎁 Resgatar Grátis'}</button>
      </div>`;
  }
  const kills = save.weeklyKills || 0;
  const claimed = save.claimedEvents || [];
  const totEl = document.getElementById('eventsKillTotal');
  if(totEl) totEl.textContent = `📅 Evento Semanal • Abates: ${kills.toLocaleString('pt-BR')} (reinicia toda segunda)`;
  const list = document.getElementById('eventsList');
  if(!list) return;
  list.innerHTML = '';
  for(const ev of KILL_EVENTS){
    const isClaimed = claimed.includes(ev.id);
    const isReady = kills >= ev.goal && !isClaimed;
    const pct = Math.min(100, (kills / ev.goal) * 100);
    const card = document.createElement('div');
    card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
    card.innerHTML = `
      <div style="flex:1;min-width:200px">
        <div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#ffd740':'#fff'}">☠️ Derrotar ${ev.goal.toLocaleString('pt-BR')} monstros (${Math.min(kills, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
        <div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
        <div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%"></div></div>
      </div>
      <button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
    if(isReady) card.querySelector('button').onclick = () => claimKillEvent(ev.id);
    list.appendChild(card);
  }
  const rech = save.rechargedDiamonds || 0;
  const rClaimed = save.claimedRechargeEvents || [];
  const rTotEl = document.getElementById('eventsRechargeTotal');
  if(rTotEl) rTotEl.innerHTML = `${diaIconSVG(14)} Diamantes recarregados: ${rech.toLocaleString('pt-BR')}`;
  const rList = document.getElementById('rechargeEventsList');
  if(rList){
    rList.innerHTML = '';
    for(const ev of RECHARGE_EVENTS){
      const isClaimed = rClaimed.includes(ev.id);
      const isReady = rech >= ev.goal && !isClaimed;
      const pct = Math.min(100, (rech / ev.goal) * 100);
      const card = document.createElement('div');
      card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
      card.innerHTML = `
        <div style="flex:1;min-width:200px">
          <div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#7ce8ff':'#fff'}">${diaIconSVG(13)} Recarregar ${ev.goal.toLocaleString('pt-BR')} diamantes (${Math.min(rech, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
          <div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
          <div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%;background:linear-gradient(90deg,#00b0ff,#7ce8ff)"></div></div>
        </div>
        <button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
      if(isReady) card.querySelector('button').onclick = () => claimRechargeEvent(ev.id);
      rList.appendChild(card);
    }
  }
  const spent = save.spentDiamonds || 0;
  const cClaimed = save.claimedConsumeEvents || [];
  const cTotEl = document.getElementById('eventsConsumeTotal');
  if(cTotEl) cTotEl.innerHTML = `${diaIconSVG(14)} Diamantes consumidos: ${spent.toLocaleString('pt-BR')}`;
  const cList = document.getElementById('consumeEventsList');
  if(cList){
    cList.innerHTML = '';
    for(const ev of CONSUME_EVENTS){
      const isClaimed = cClaimed.includes(ev.id);
      const isReady = spent >= ev.goal && !isClaimed;
      const pct = Math.min(100, (spent / ev.goal) * 100);
      const card = document.createElement('div');
      card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
      card.innerHTML = `
        <div style="flex:1;min-width:200px">
          <div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#f472b6':'#fff'}">${diaIconSVG(13)} Consumir ${ev.goal.toLocaleString('pt-BR')} diamantes (${Math.min(spent, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
          <div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
          <div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%;background:linear-gradient(90deg,#ec4899,#f472b6)"></div></div>
        </div>
        <button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
      if(isReady) card.querySelector('button').onclick = () => claimConsumeEvent(ev.id);
      cList.appendChild(card);
    }
  }
  const lvl = save.level || 1;
  const lClaimed = save.claimedLevelEvents || [];
  const lTotEl = document.getElementById('eventsLevelTotal');
  if(lTotEl) lTotEl.textContent = `⭐ Seu Nível atual: ${lvl}`;
  const lList = document.getElementById('levelEventsList');
  if(lList){
    lList.innerHTML = '';
    for(const ev of LEVEL_EVENTS){
      const isClaimed = lClaimed.includes(ev.id);
      const isReady = lvl >= ev.goal && !isClaimed;
      const pct = Math.min(100, (lvl / ev.goal) * 100);
      const card = document.createElement('div');
      card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
      card.innerHTML = `
        <div style="flex:1;min-width:200px">
          <div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#ffd740':'#fff'}">⭐ Alcançar Nível ${ev.goal} (${Math.min(lvl, ev.goal)}/${ev.goal})</div>
          <div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
          <div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%"></div></div>
        </div>
        <button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
      if(isReady) card.querySelector('button').onclick = () => claimLevelEvent(ev.id);
      lList.appendChild(card);
    }
  }
  const pwr = calcPlayerPower();
  const pClaimed = save.claimedPowerEvents || [];
  const pTotEl = document.getElementById('eventsPowerTotal');
  if(pTotEl) pTotEl.textContent = `⚡ Seu Poder atual: ${pwr.toLocaleString('pt-BR')}`;
  const pList = document.getElementById('powerEventsList');
  if(pList){
    pList.innerHTML = '';
    for(const ev of POWER_EVENTS){
      const isClaimed = pClaimed.includes(ev.id);
      const isReady = pwr >= ev.goal && !isClaimed;
      const pct = Math.min(100, (pwr / ev.goal) * 100);
      const card = document.createElement('div');
      card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
      card.innerHTML = `
        <div style="flex:1;min-width:200px">
          <div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#ffd740':'#fff'}">⚡ Atingir ${ev.goal.toLocaleString('pt-BR')} de Poder (${Math.min(pwr, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
          <div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
          <div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%;background:linear-gradient(90deg,#ff9800,#ffd740)"></div></div>
        </div>
        <button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
      if(isReady) card.querySelector('button').onclick = () => claimPowerEvent(ev.id);
      pList.appendChild(card);
    }
  }
}

document.getElementById('checkinBtn').addEventListener('click', () => { renderCheckin(); openModal('checkinModal'); });
document.getElementById('eventsBtn').addEventListener('click', () => { openEventsFromLobby(); });
document.getElementById('shopBtn').addEventListener('click', () => { renderShop(); renderSkins(); renderDiamondSkins(); renderWings(); openModal('shopModal'); });
document.getElementById('equipBtn').addEventListener('click', () => { renderEquip(); openModal('equipModal'); });
document.getElementById('forgeBtn').addEventListener('click', () => { renderForge(); openModal('forgeModal'); });

/* SPLASH / INICIALIZAÇÃO */
async function splashDone(){
  try {
  if(await checkOAuthReturn()) return;
  let lastUser = null;
  try { lastUser = localStorage.getItem(LAST_USER_KEY); } catch(e){}
  if(lastUser && (String(lastUser).startsWith('fb_') || String(lastUser).startsWith('g_'))){
    const accounts = loadAccounts();
    if(accounts[lastUser]){
      save = loadUserSave(lastUser);
      const dispName = accounts[lastUser].name;
      if(!save.cls && dispName){
        const legacy = loadUserSave(dispName);
        if(legacy && legacy.cls) save = legacy;
      }
      const cloud = await loadCloudSave(lastUser);
      if(cloud && cloud.cls) save = cloud;
      if(String(lastUser).startsWith('g_')){
        save.googleId = accounts[lastUser].googleId || lastUser.replace(/^g_/, '');
      } else {
        save.fbId = accounts[lastUser].fbId || lastUser.replace(/^fb_/, '');
      }
      save.playerId = lastUser;
      save.playerName = dispName || save.playerName || lastUser;
      if(!save.charName && save.cls) save.charName = save.playerName.slice(0, 16);
      persist();
      Audio.setMuted(!!save.muted);
      Audio.setVolume(save.volume);
      if(save.cls) showModePicker();
      else showClassPicker();
      return;
    }
  }
  openModal('authModal'); startAuthHeroesAnim();
  } catch(err) {
    console.error('splashDone error:', err);
    openModal('authModal');
    try { startAuthHeroesAnim(); } catch(e){}
  }
}

(function hydrateStaticIcons(){
  const set = (id, html) => { const el = document.getElementById(id); if(el) el.innerHTML = html; };
  set('shopDiaIco', diaIconSVG(14));
  set('shopGoldIco', coinIconSVG(14));
  set('mountGoldIco', coinIconSVG(14));
  set('mountDiaIco', diaIconSVG(14));
  set('stonesDiaIco', diaIconSVG(14));
  set('buyDiaIco', diaIconSVG(14));
  set('forgeGoldIco', coinIconSVG(14));
  set('frDiaIco', diaIconSVG(14));
  set('towerShopCoinIco', bossCoinSVG(13));
  set('diaBadge', diaIconSVG(14) + ' ' + (save.diamonds || 0));
})();

/* MODO ONLINE (RANKING MUNDIAL, SALA DE DUELO COM CONVITE E CHAT) */
const FALLBACK_RIVALS = [
  { id:'bot_1',  name:'KaelenBR',  cls:'tank',   level:30, power:24500, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_2',  name:'LyraArco',  cls:'archer', level:28, power:22800, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_3',  name:'VexisMago', cls:'mage',   level:26, power:21400, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_4',  name:'Thorek',    cls:'tank',   level:25, power:20500, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_5',  name:'Aurelia',   cls:'mage',   level:23, power:19200, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_6',  name:'DravenBR',  cls:'tank',   level:20, power:17800, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_7',  name:'Sylvi',     cls:'archer', level:18, power:16100, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_8',  name:'Zephira',   cls:'mage',   level:15, power:14400, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_9',  name:'Ronan',     cls:'tank',   level:12, power:12900, towerFloor:1, equippedSkin:'default', duelWins:0 },
  { id:'bot_10', name:'NyxArrow',  cls:'archer', level:10, power:11200, towerFloor:1, equippedSkin:'default', duelWins:0 }
];
let onlineRankingCache = [];
let onlineDuelPlayers = [];
let inDuelLobby = false;
let onlinePollTimer = null;
let pendingDuelInvite = null;
let onlineChatCache = [
  { name:'Sistema', text:'Bem-vindo ao Chat Global! Entre na aba Duelo para desafiar outros jogadores.', ts: Date.now() }
];

function backToOnlineGrid(){
  const grid = document.getElementById('onlineModeGrid');
  const sub = document.getElementById('onlineSubView');
  const back = document.getElementById('onlineBackBtn');
  if(grid) grid.style.display = 'grid';
  if(sub) sub.style.display = 'none';
  if(back) back.style.display = 'none';
  document.querySelectorAll('#onlineSubView .tab-pane').forEach(p => p.classList.remove('active'));
}
function openOnlineSubView(tab){
  if(tab === 'duel'){ closeModal('onlineModal'); closeModal('friendsModal'); if(window.abrirArena) window.abrirArena(); return; } // arena nova
  if(tab === 'dungeon'){ closeModal('onlineModal'); closeModal('friendsModal'); if(window.abrirMasmorra) window.abrirMasmorra(); return; } // masmorra nova
  const grid = document.getElementById('onlineModeGrid');
  const sub = document.getElementById('onlineSubView');
  const back = document.getElementById('onlineBackBtn');
  if(grid) grid.style.display = 'none';
  if(sub) sub.style.display = 'block';
  if(back) back.style.display = 'inline-flex';
  document.querySelectorAll('#onlineSubView .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'otab-' + tab));
  if(tab === 'duel') renderOnlineDuelLobby();
  if(tab === 'dungeon') renderDungeonLobby();
  if(tab === 'sanctuary') renderSanctuaryLobby();
}
function switchOnlineTab(tab){
  if(tab === 'ranking'){ openRankingModal(); return; }
  if(tab === 'friends'){ openFriendsModal(); return; }
  if(tab === 'chat'){ openChatModal(); return; }
  openOnlineSubView(tab);
}

function getMyOnlineProfile(){
  return {
    id: getPlayerUniqueId(),
    name: save.charName || save.playerName || 'Herói',
    cls: save.cls || 'tank',
    level: save.level || 1,
    xp: save.xp || 0,
    power: calcPlayerPower(),
    atrib: (()=>{ const t = calcPlayerStats(save.cls || 'tank'); return { hp:t.hpMax, dmg:t.dmg, def:t.def, mp:t.mpMax }; })(),
    equip: ALL_SLOTS.map(k => { const it = save.equipment && save.equipment[k]; return it && it.bracketId ? { s:k, b:it.bracketId, st:it.stars||0, e:it.enhance||0 } : null; }).filter(Boolean),
    towerFloor: save.towerFloor || 1,
    equippedSkin: save.equippedSkin || 'default',
    equippedMount: save.equippedMount || null,
    equippedWing: save.equippedWing || null,
    gender: save.gender || 'male',
    duelWins: save.duelWins || 0,
    inDuelLobby: inDuelLobby,
    clanDailyKills: (save.clanDailyDate === getTodayStr()) ? (save.clanDailyKills || 0) : 0,
    clanDailyDate: getTodayStr(),
    clanTotalCoinsEarned: Math.max(save.clanTotalCoinsEarned || 0, save.clanCoins || 0),
    clanCoins: save.clanCoins || 0,
    clanDailyKills: save.clanDailyKills || 0,
    clanDailyDate: save.clanDailyDate || '',
    friends: Array.isArray(save.friends) ? save.friends : []
  };
}

let _rankSyncTimer = null;
function scheduleOnlineRankSync(){
  if(_rankSyncTimer) clearTimeout(_rankSyncTimer);
  _rankSyncTimer = setTimeout(() => { _rankSyncTimer = null; syncOnlineProfile(); }, 1800);
}
setInterval(() => { if(!document.hidden) syncOnlineProfile(); }, 15000);
function syncOnlineProfile(){
  try {
    if(!save || !save.cls) return;
    fetchJsonTimeout(ARENA_API_URL + '/online/sync', {
      method:'POST',
      headers:{'Content-Type':'application/json', 'Authorization':'Bearer '+getSession()},
      body: JSON.stringify(getMyOnlineProfile())
    }, 3000).catch(()=>{});
  } catch(e){}
}

async function fetchJsonTimeout(url, opts, ms=3500){
  if(String(url).includes('/online/friends')) opts = {...(opts||{}), headers:{...((opts&&opts.headers)||{}), 'Authorization':'Bearer '+getSession()}};
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tm = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
  try {
    const res = await fetch(url, Object.assign({}, opts || {}, ctrl ? { signal: ctrl.signal } : {}));
    if(tm) clearTimeout(tm);
    if(!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch(e){
    if(tm) clearTimeout(tm);
    throw e;
  }
}

async function refreshOnlineData(){
  const badge = document.getElementById('onlineStatusBadge');
  const me = getMyOnlineProfile();
  let serverOnline = false;
  try {
    await fetchJsonTimeout(ARENA_API_URL + '/online/sync', {
      method:'POST', headers:{'Content-Type':'application/json', 'Authorization':'Bearer '+getSession()}, body: JSON.stringify(me)
    });
    const rk = await fetchJsonTimeout(ARENA_API_URL + '/online/ranking');
    if(Array.isArray(rk.players) && rk.players.length > 0){
      onlineRankingCache = rk.players;
      serverOnline = true;
    }
    const dl = await fetchJsonTimeout(ARENA_API_URL + '/online/duel-lobby');
    if(Array.isArray(dl.players)) onlineDuelPlayers = dl.players;
    
  } catch(e){
    const merged = [me];
    onlineRankingCache = merged;
    onlineDuelPlayers = inDuelLobby ? [me] : [];
  }
  sortOnlineRankingCache();
  if(badge){
    badge.textContent = serverOnline ? '🟢 Conectado' : '🟡 Offline — Ranking Local';
    badge.style.color = serverOnline ? '#69f0ae' : '#ffd54f';
  }
  renderOnlineRanking();
  renderOnlineDuelLobby();
  renderOnlineProfiles();
  renderOnlineChat();
}

let onlineRankingMode = 'power';
function sortOnlineRankingCache(){
  onlineRankingCache.sort((a,b) => {
    if(onlineRankingMode === 'tower') return ((b.towerFloor || 1) - (a.towerFloor || 1)) || ((b.power || 0) - (a.power || 0));
    if(onlineRankingMode === 'wins') return ((b.duelWins || 0) - (a.duelWins || 0)) || ((b.power || 0) - (a.power || 0));
    if(onlineRankingMode === 'level'){
      return ((b.level || 1) - (a.level || 1)) || ((b.power || 0) - (a.power || 0)) || ((b.xp || 0) - (a.xp || 0));
    }
    return ((b.power || 0) - (a.power || 0)) || ((b.level || 1) - (a.level || 1)) || ((b.duelWins || 0) - (a.duelWins || 0));
  });
}
function switchRankingMode(mode){
  const m = ['level','tower','wins','profiles'].includes(mode) ? mode : 'power';
  if(m !== 'profiles') onlineRankingMode = m;
  const bp = document.getElementById('rkTabPower');
  const bl = document.getElementById('rkTabLevel');
  const bpr = document.getElementById('rkTabProfiles');
  const paneRk = document.getElementById('rkPaneRanking');
  const panePr = document.getElementById('rkPaneProfiles');
  if(bp) bp.classList.toggle('active', m === 'power');
  if(bl) bl.classList.toggle('active', m === 'level');
  for(const [bid, bm] of [['rkTabTower','tower'],['rkTabWins','wins']]){ const el = document.getElementById(bid); if(el) el.classList.toggle('active', m === bm); }
  if(bpr) bpr.classList.toggle('active', m === 'profiles');
  if(paneRk) paneRk.style.display = (m === 'profiles') ? 'none' : 'block';
  if(panePr) panePr.style.display = (m === 'profiles') ? 'block' : 'none';
  if(m === 'profiles'){
    renderOnlineProfiles();
  } else {
    sortOnlineRankingCache();
    renderOnlineRanking();
  }
}
function renderOnlineRanking(){
  const list = document.getElementById('onlineRankingList');
  if(!list) return;
  const me = getMyOnlineProfile();
  const meId = me.id;
  const map = new Map();
  for(const pl of (onlineRankingCache || [])){
    if(pl && pl.id) map.set(pl.id, pl);
  }
  if(meId && !map.has(meId)) map.set(meId, me);
  onlineRankingCache = Array.from(map.values());
  sortOnlineRankingCache();
  list.innerHTML = '';

  const buildCard = (pl, rankNum) => {
    const isMe = pl.id === meId;
    const medal = rankNum === 1 ? '🥇 ' : rankNum == 2 ? '🥈 ' : rankNum === 3 ? '🥉 ' : '';
    const safeName = String(pl.name || 'Herói').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const safeId = String(pl.id || 'sem_id').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const statLine = onlineRankingMode === 'tower' ? `🗼 Piso ${pl.towerFloor || 1}` : onlineRankingMode === 'wins' ? `🏆 Troféus: ${pl.duelWins || 0}` : onlineRankingMode === 'level'
      ? `⭐ Nível: ${pl.level || 1} &nbsp;•&nbsp; ⚡ ${(pl.power || 0).toLocaleString('pt-BR')} &nbsp;•&nbsp; ✨ EXP: ${(pl.xp || 0).toLocaleString('pt-BR')}`
      : `⚡ Poder: ${(pl.power || 0).toLocaleString('pt-BR')} &nbsp;•&nbsp; ⭐ Nv.${pl.level || 1} &nbsp;•&nbsp; 🏆 Vitórias: ${pl.duelWins || 0}`;
    const card = document.createElement('div');
    card.className = 'event-card' + (isMe ? ' ready' : '');
    card.innerHTML = `
      <div style="flex:1;min-width:170px">
        <div style="font-size:13px;font-weight:900;color:${isMe ? '#ffd740' : '#fff'}">${medal}Top ${rankNum} • ${safeName} ${isMe ? '(Você)' : ''}</div>
        <div style="font-size:10px;color:#94a3b8;margin-top:2px">ID: ${safeId}</div>
        <div style="font-size:11px;color:#7ce8ff;font-weight:800;margin-top:3px">${statLine}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
        <span style="font-size:10.5px;color:${isMe ? '#ffd740' : '#94a3b8'};font-weight:800">${isMe ? '#' + rankNum + ' • Você' : '#' + rankNum + ' Mundial'}</span>
        <div style="display:flex;gap:4px">
          <button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px;border-color:#38bdf8;color:#7ce8ff" onclick="openPlayerProfile('${escapeHtml(pl.id)}')">👤 Perfil</button>
          ${isMe ? '' : `<button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px" onclick="addFriendById('${escapeHtml(pl.id)}')">➕ Amigo</button>`}<button type="button" class="btn-secondary" style="padding:4px 7px;font-size:10px" onclick="copyPlayerId('${escapeHtml(pl.id)}')">📋 ID</button>
        </div>
      </div>`;
    return card;
  };

  const top10 = onlineRankingCache.slice(0, 100);
  top10.forEach((pl, idx) => list.appendChild(buildCard(pl, idx + 1)));

  const myIdx = onlineRankingCache.findIndex(pl => pl.id === meId);
  if(myIdx >= 100){
    const sep = document.createElement('div');
    sep.style.cssText = 'text-align:center;font-size:11px;font-weight:800;color:#ffd740;margin:8px 0 4px';
    sep.textContent = `Sua posição atual no ranking: #${myIdx + 1}`;
    list.appendChild(sep);
    list.appendChild(buildCard(onlineRankingCache[myIdx], myIdx + 1));
  }
}

function copyPlayerId(id){
  const val = String(id || '').trim();
  if(!val) return;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(val).then(() => toast('📋 ID copiado: ' + val, '#8bd48b')).catch(() => fallbackCopyText(val));
  } else {
    fallbackCopyText(val);
  }
}
function fallbackCopyText(val){
  try {
    const ta = document.createElement('textarea');
    ta.value = val;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    toast('📋 ID copiado: ' + val, '#8bd48b');
  } catch(e){
    toast('ID: ' + val, '#ffd54f');
  }
}
function getKnownOnlinePlayers(){
  const me = getMyOnlineProfile();
  const map = new Map();
  map.set(me.id, me);
  (onlineRankingCache || []).forEach(p => { if(p && p.id) map.set(p.id, Object.assign({}, map.get(p.id) || {}, p)); });
  (myFriendsCache || []).forEach(p => { if(p && p.id) map.set(p.id, Object.assign({}, map.get(p.id) || {}, p)); });
  (onlineDuelPlayers || []).forEach(p => { if(p && p.id) map.set(p.id, Object.assign({}, map.get(p.id) || {}, p)); });
  if(clanStateCache && clanStateCache.clan && Array.isArray(clanStateCache.clan.members)){
    clanStateCache.clan.members.forEach(m => { if(m && m.id) map.set(m.id, Object.assign({}, map.get(m.id) || {}, m)); });
  }
  return Array.from(map.values()).sort((a,b)=>((b.power||0)-(a.power||0))||((b.level||1)-(a.level||1)));
}
function bindProfileSearchVKB(){
  const el = document.getElementById('onlineProfileSearch');
  if(!el || el.dataset.vkbBound) return;
  el.dataset.vkbBound = '1';
  el.removeAttribute('readonly');
  el.addEventListener('input', () => renderOnlineProfiles());
}
function clearProfileSearch(){
  const el = document.getElementById('onlineProfileSearch');
  if(el) el.value = '';
  renderOnlineProfiles();
}
function renderOnlineProfiles(){
  bindProfileSearchVKB();
  const list = document.getElementById('onlineProfilesList');
  if(!list) return;
  const searchEl = document.getElementById('onlineProfileSearch');
  const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
  const meId = getMyOnlineProfile().id;
  let players = getKnownOnlinePlayers();
  if(q){
    players = players.filter(p => String(p.name || '').toLowerCase().includes(q) || String(p.id || '').toLowerCase().includes(q));
  }
  list.innerHTML = '';
  if(!players.length){
    list.innerHTML = '<div style="text-align:center;padding:18px;font-size:12px;color:#94a3b8">Nenhum jogador encontrado.</div>';
    return;
  }
  players.forEach(pl => {
    const isMe = pl.id === meId;
    const clsInfo = CLASSES[pl.cls] || { name: pl.cls || 'Herói', color: '#7ce8ff' };
    const card = document.createElement('div');
    card.className = 'event-card' + (isMe ? ' ready' : '');
    card.innerHTML = `
      <div style="flex:1;min-width:155px">
        <div style="font-size:13px;font-weight:900;color:${isMe ? '#ffd740' : '#fff'}">${escapeHtml(pl.name || 'Herói')} ${isMe ? '(Você)' : ''}</div>
        <div style="font-size:10.5px;color:#cbd5e1;font-weight:700;margin-top:2px">${escapeHtml(clsInfo.name)} • ⭐ Nv.${pl.level || 1} • ⚡ ${(pl.power || 0).toLocaleString('pt-BR')}</div>
        <div style="font-size:10px;color:#94a3b8;margin-top:2px">ID: ${escapeHtml(pl.id)}</div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
        <button type="button" class="btn-primary" style="padding:6px 9px;font-size:11px" onclick="openPlayerProfile('${escapeHtml(pl.id)}')">👤 Ver Perfil</button>
        <button type="button" class="btn-secondary" style="padding:6px 9px;font-size:11px" onclick="copyPlayerId('${escapeHtml(pl.id)}')">📋 Copiar ID</button>
      </div>`;
    list.appendChild(card);
  });
}
function openPlayerProfile(playerId){
  const players = getKnownOnlinePlayers();
  const pl = players.find(p => p.id === playerId) || { id: playerId, name: 'Herói', cls: 'archer', level: 1, power: 0, xp: 0, duelWins: 0, towerFloor: 1 };
  const clsInfo = CLASSES[pl.cls] || { name: pl.cls === 'warrior' ? 'Guerreira' : (pl.cls === 'mage' ? 'Mago' : (pl.cls || 'Herói')), color: '#7ce8ff' };
  let clanName = 'Sem clã';
  const allClans = (clanStateCache && Array.isArray(clanStateCache.ranking)) ? clanStateCache.ranking : [];
  const foundClan = allClans.find(c => Array.isArray(c.members) && c.members.some(m => (typeof m === 'string' ? m === pl.id : m && m.id === pl.id)));
  if(foundClan) clanName = foundClan.name;
  else if(pl.id === getMyOnlineProfile().id && save.clanName) clanName = save.clanName;

  const titleEl = document.getElementById('ppNameTitle');
  const bodyEl = document.getElementById('ppCardBody');
  const copyBtn = document.getElementById('ppCopyIdBtn');
  if(titleEl) titleEl.textContent = '👤 ' + (pl.name || 'Herói');
  if(bodyEl){
    bodyEl.innerHTML = `
      <div class="profile-compact-top">
        <div class="profile-face-thumb">
          <canvas id="ppIconCanvas" width="84" height="84"></canvas>
        </div>
        <div class="profile-compact-meta">
          <div class="profile-name">${escapeHtml(pl.name || 'Herói')}</div>
          <div class="profile-class-txt">${escapeHtml(clsInfo.name)}</div>
          <div class="profile-power-badge">⚡ Poder ${(pl.power || 0).toLocaleString('pt-BR')}</div>
          <div class="profile-id-txt">ID: ${escapeHtml(pl.id || '—')}</div>
        </div>
      </div>
      <div class="profile-stats-grid">
        <div class="profile-stat-card"><span>Nível</span><b>Lv ${pl.level || 1}</b></div>
        <div class="profile-stat-card"><span>Torre</span><b>Piso ${pl.towerFloor || 1}</b></div>
        <div class="profile-stat-card"><span>Troféus</span><b>🏆 ${pl.duelWins || 0}</b></div>
        <div class="profile-stat-card"><span>Clã</span><b>${escapeHtml(clanName)}</b></div>
        ${pl.atrib ? [['Vida','hp'],['Ataque','dmg'],['Defesa','def'],['Mana','mp']].map(x=>'<div class="profile-stat-card"><span>'+x[0]+'</span><b>'+Math.round(Number(pl.atrib[x[1]])||0).toLocaleString('pt-BR')+'</b></div>').join('') : ''}
        ${pl.equip && pl.equip.length ? '<div style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;justify-content:center">'+pl.equip.map(x=>'<div style="text-align:center;font-size:11px">'+buildTierClassEquipSVG(x.s, pl.cls, x.b, 56)+'<br>'+'★'.repeat(Math.min(5,Number(x.st)||0))+(Number(x.e)?' +'+Number(x.e):'')+'</div>').join('')+'</div>' : ''}
      </div>`;
    const ppIcon = document.getElementById('ppIconCanvas');
    if (ppIcon) drawProfileIconToCanvas(ppIcon, pl.profileIcon || 'face_portrait');
  }
  if(copyBtn) copyBtn.onclick = () => copyPlayerId(pl.id);
  const addFrBtn = document.getElementById('ppAddFriendBtn');
  if(addFrBtn){
    if(pl.id === getPlayerUniqueId()){
      addFrBtn.style.display = 'none';
    } else {
      addFrBtn.style.display = '';
      const isFr = Array.isArray(myFriendsCache) && myFriendsCache.some(f => f.id === pl.id);
      addFrBtn.textContent = isFr ? '✅ Já é Amigo' : '➕ Adicionar Amigo';
      addFrBtn.onclick = () => addFriendById(pl.id);
    }
  }
  openModal('playerProfileModal');
}
let _ppHeroAnimId = null;
function startProfileHeroAnim(pl){
  if(_ppHeroAnimId) cancelAnimationFrame(_ppHeroAnimId);
  const cv = document.getElementById('ppHeroCanvas');
  const modal = document.getElementById('playerProfileModal');
  if(!cv || !modal) return;
  const c2 = cv.getContext('2d');
  function frame(now){
    if(!modal.classList.contains('show')){ _ppHeroAnimId = null; return; }
    _ppHeroAnimId = requestAnimationFrame(frame);
    const t = now * 0.001;
    c2.setTransform(1, 0, 0, 1, 0, 0);
    c2.clearRect(0, 0, cv.width, cv.height);
    const prevFlag = window._usingLobbyPreview;
    window._usingLobbyPreview = true;
    try {
      const pCls = pl.cls || 'archer';
      const pYaw = Math.PI*0.5 + Math.sin(t*1.2)*0.18;
      let drew3DPP = false;
      if(is3DHeroClass(pCls)){
        drew3DPP = drawArcher3DPreview(c2, cv.width/2, cv.height*0.62 + 4, 128, {
          cls: pCls,
          gender: pl.gender === 'male' ? 'male' : 'female',
          skinKey: pl.equippedSkin || 'default',
          wingKey: pl.equippedWing || null,
          isMounted: false,
          yaw: -(pYaw - Math.PI * 0.5)
        });
      }
      if(!drew3DPP && (!is3DHeroClass(pCls) || archerPreview3d.failed)){
        drawHeroModel(c2, cv.width/2, cv.height*0.6, 30, pCls, pl.equippedSkin || 'default', t * 7.5, pYaw, t, null, 0, pl.gender || 'male', { mountKey: pl.equippedMount || null, wingKey: pl.equippedWing || null });
      }
    } finally {
      window._usingLobbyPreview = prevFlag;
    }
  }
  _ppHeroAnimId = requestAnimationFrame(frame);
}

function updateDuelLobbyUI(){
  const btn = document.getElementById('duelLobbyToggleBtn');
  const txt = document.getElementById('duelLobbyStatusTxt');
  if(btn){
    btn.textContent = inDuelLobby ? '🟢 Na Sala de Duelo (Sair)' : '⚔️ Entrar em Duelo';
    btn.style.background = inDuelLobby ? 'linear-gradient(180deg,#16a34a,#15803d)' : '';
  }
  if(txt){
    txt.textContent = inDuelLobby ? 'Você está visível! Desafie ou aceite um duelo.' : 'Entre na sala para desafiar e aceitar duelos';
    txt.style.color = inDuelLobby ? '#69f0ae' : '#cbd5e1';
  }
}

async function toggleDuelLobby(){
  inDuelLobby = !inDuelLobby;
  updateDuelLobbyUI();
  await refreshOnlineData();
}

function renderOnlineDuelLobby(){
  updateDuelLobbyUI();
  const list = document.getElementById('onlineDuelList');
  if(!list) return;
  const me = getMyOnlineProfile();
  const others = onlineDuelPlayers.filter(p => p.id !== me.id);
  list.innerHTML = '';
  if(!inDuelLobby && others.length === 0){
    list.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:12px;padding:24px 10px">Toque em <b>⚔️ Entrar em Duelo</b> para entrar na sala online e enfrentar outros jogadores.</div>';
    return;
  }
  if(inDuelLobby){
    const myCard = document.createElement('div');
    myCard.className = 'event-card ready';
    myCard.innerHTML = `
      <div style="flex:1;min-width:170px">
        <div style="font-size:13px;font-weight:900;color:#ffd740">🟢 ${String(me.name).replace(/</g,'&lt;')} (Você)</div>
        <div style="font-size:10px;color:#94a3b8;margin-top:2px">ID: ${me.id}</div>
        <div style="font-size:11px;color:#7ce8ff;font-weight:800;margin-top:3px">⚡ Poder: ${(me.power || 0).toLocaleString('pt-BR')} &nbsp;•&nbsp; 🏆 Vitórias: ${me.duelWins || 0}</div>
      </div>
      <span style="font-size:11px;color:#69f0ae;font-weight:800">Aguardando</span>`;
    list.appendChild(myCard);
  }
  if(others.length === 0){
    const empty = document.createElement('div');
    empty.style.cssText = 'text-align:center;color:#cbd5e1;font-size:11.5px;padding:16px 8px';
    empty.textContent = 'Nenhum outro jogador na sala de duelo agora. Aguardando desafiantes online...';
    list.appendChild(empty);
    return;
  }
  for(const pl of others){
    const safeName = String(pl.name || 'Herói').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const safeId = String(pl.id || '').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const card = document.createElement('div');
    card.className = 'event-card';
    card.innerHTML = `
      <div style="flex:1;min-width:170px">
        <div style="font-size:13px;font-weight:900;color:#fff">⚔️ ${safeName}</div>
        <div style="font-size:10px;color:#94a3b8;margin-top:2px">ID: ${safeId}</div>
        <div style="font-size:11px;color:#7ce8ff;font-weight:800;margin-top:3px">⚡ Poder: ${(pl.power || 0).toLocaleString('pt-BR')} &nbsp;•&nbsp; 🏆 Vitórias: ${pl.duelWins || 0}</div>
      </div>
      <button type="button" class="btn-primary" style="padding:7px 12px;font-size:11px">⚔️ Atacar</button>`;
    card.querySelector('button').onclick = () => challengeOnlinePlayer(pl);
    list.appendChild(card);
  }
}

async function challengeOnlinePlayer(rival){
  if(!inDuelLobby){
    inDuelLobby = true;
    updateDuelLobbyUI();
  }
  const me = getMyOnlineProfile();
  try {
    const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/challenge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromId: me.id, fromName: me.name, fromPower: me.power, toId: rival.id })
    }, 3500);
    if(res && res.ok){
      toast(`⚔️ Desafio enviado para ${rival.name}! Aguardando ele aceitar...`, '#ffd54f');
    }
  } catch(e){
    toast('Não foi possível enviar o desafio agora.', '#ff6b6b');
  }
}

function renderDuelInviteBanner(){
  const box = document.getElementById('duelInviteBanner');
  if(!box) return;
  if(!pendingDuelInvite){
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  const inv = pendingDuelInvite;
  const safeName = String(inv.fromName || 'Desafiante').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  box.style.display = 'flex';
  box.innerHTML = `
    <div style="font-size:11.5px;color:#fff;font-weight:800;line-height:1.3">
      ⚔️ <b>${safeName}</b> (⚡ ${(inv.fromPower||0).toLocaleString('pt-BR')}) te desafiou!
    </div>
    <div style="display:flex;gap:6px;flex-shrink:0">
      <button type="button" class="btn-primary" style="padding:6px 10px;font-size:11px;background:linear-gradient(180deg,#22c55e,#15803d)" onclick="respondDuelInvite('${inv.id}', true)">✅ Aceitar</button>
      <button type="button" class="btn-secondary" style="padding:6px 10px;font-size:11px" onclick="respondDuelInvite('${inv.id}', false)">❌</button>
    </div>`;
}

async function respondDuelInvite(inviteId, accept){
  pendingDuelInvite = null;
  renderDuelInviteBanner();
  try {
    const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteId, accept: !!accept, responderId: getMyOnlineProfile().id })
    }, 3500);
    if(accept && res && res.ok && res.challenger){
      startOnlineDuel(res.challenger, res.matchId);
    } else if(!accept){
      toast('Desafio recusado.', '#cbd5e1');
    }
  } catch(e){
    toast('Erro ao responder desafio.', '#ff6b6b');
  }
}

async function pollOnlineDuel(){
  if(!document.getElementById('onlineModal').classList.contains('show')) return;
  const me = getMyOnlineProfile();
  try {
    if(inDuelLobby){
      await fetchJsonTimeout(ARENA_API_URL + '/online/sync', {
        method:'POST', headers:{'Content-Type':'application/json', 'Authorization':'Bearer '+getSession()}, body: JSON.stringify(me)
      }, 2500);
      const dl = await fetchJsonTimeout(ARENA_API_URL + '/online/duel-lobby', {}, 2500);
      if(Array.isArray(dl.players)){
        onlineDuelPlayers = dl.players;
        renderOnlineDuelLobby();
      }
    }
    const poll = await fetchJsonTimeout(PAYMENT_API_URL + '/online/duel/poll?id=' + encodeURIComponent(me.id), {}, 2500);
    if(poll && poll.incoming){
      pendingDuelInvite = poll.incoming;
      renderDuelInviteBanner();
    }
    if(poll && poll.accepted && poll.accepted.opponent){
      toast('⚔️ Desafio aceito! Entrando na Arena...', '#69f0ae');
      startOnlineDuel(poll.accepted.opponent, poll.accepted.matchId);
    } else if(poll && poll.declined){
      toast('O jogador recusou o desafio.', '#ffd54f');
    }
    const ch = await fetchJsonTimeout('/online/chat', {}, 2500);
    if(ch && Array.isArray(ch.messages)){
      const prevLast = onlineChatCache.length ? onlineChatCache[onlineChatCache.length - 1] : null;
      const nextLast = ch.messages.length ? ch.messages[ch.messages.length - 1] : null;
      const changed = (ch.messages.length !== onlineChatCache.length)
        || (!!prevLast !== !!nextLast)
        || (prevLast && nextLast && (prevLast.ts !== nextLast.ts || prevLast.text !== nextLast.text || prevLast.name !== nextLast.name));
      if(changed){
        onlineChatCache = ch.messages;
        renderOnlineChat();
      }
    }
  } catch(e){}
}

function renderOnlineChat(){
  const box = document.getElementById('onlineChatList');
  if(!box) return;
  box.innerHTML = onlineChatCache.slice(-30).map(m => {
    const safeName = String(m.name||'').replace(/</g,'&lt;');
    const rawTxt = String(m.text||'');
    const safeTxt = rawTxt.replace(/</g,'&lt;');
    const roomMatch = rawTxt.match(/\[SALA\s+(ARENA-\d{3,6})\]/i);
    const dungMatch = rawTxt.match(/\[MASMORRA\s+(MASM-\d{3,6})\]/i);
    const joinBtn = roomMatch
      ? ` <button type="button" onclick="joinArenaRoomFromChat('${roomMatch[1].toUpperCase()}')" style="margin-left:6px;padding:3px 9px;border-radius:8px;border:1px solid #fbbf24;background:linear-gradient(90deg,#d97706,#b45309);color:#fff;font-size:10.5px;font-weight:900;cursor:pointer">⚔️ Entrar na Sala</button>`
      : dungMatch
      ? ` <button type="button" onclick="joinDungeonFromChat('${dungMatch[1].toUpperCase()}')" style="margin-left:6px;padding:3px 9px;border-radius:8px;border:1px solid #38bdf8;background:linear-gradient(90deg,#0284c7,#0369a1);color:#fff;font-size:10.5px;font-weight:900;cursor:pointer">🏰 Entrar na Masmorra</button>`
      : '';
    return `<div style="font-size:11.5px;line-height:1.45"><b style="color:#7ce8ff">${safeName}:</b> <span style="color:#e2e8f0">${safeTxt}</span>${joinBtn}</div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function setOnlineChatPortrait(active){
  _chatPortraitMode = false;
  const modal = document.getElementById('onlineModal');
  if(modal) modal.classList.remove('chat-portrait');
  layout();
  if(active){
    const box = document.getElementById('onlineChatList');
    if(box) setTimeout(() => { box.scrollTop = box.scrollHeight; }, 40);
  }
}

function setOnlineChatKeyboardOpen(open){
  const modal = document.getElementById('onlineModal');
  if(!modal) return;
  if(open){
    modal.classList.add('chat-kb-open');
    setOnlineChatPortrait(true);
  } else {
    modal.classList.remove('chat-kb-open');
    const chatActive = document.getElementById('otab-chat')?.classList.contains('active') && modal.classList.contains('show');
    setOnlineChatPortrait(!!chatActive);
  }
}

(function setupChatKeyboardFix(){
  const inp = document.getElementById('onlineChatInput');
  if(!inp) return;
  inp.removeAttribute('readonly');
})();

async function sendOnlineChat(){
  const inp = document.getElementById('onlineChatInput');
  if(!inp) return;
  const txt = inp.value.trim();
  if(!txt) return;
  const me = getMyOnlineProfile();
  inp.value = '';
  onlineChatCache.push({ name: me.name, text: txt, ts: Date.now() });
  renderOnlineChat();
  try {
    await fetchJsonTimeout('/online/chat', {
      method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name: me.name, text: txt })
    }, 2500);
  } catch(e){}
}

function syncOfflineBanner(){
  const b = document.getElementById('offlineBanner');
  if(b) b.style.display = navigator.onLine ? 'none' : 'block';
  if(!navigator.onLine){
    ['onlineModal','rankingModal','friendsModal','chatModal','arenaRoomModal','clanModal'].forEach(id => {
      const m = document.getElementById(id);
      if(m && m.classList.contains('show')) closeModal(id);
    });
  }
}
window.addEventListener('offline', syncOfflineBanner);
window.addEventListener('online', syncOfflineBanner);
document.addEventListener('DOMContentLoaded', syncOfflineBanner);

function requireInternetConnection(){
  syncOfflineBanner();
  if(!navigator.onLine){
    toast('📡 Sem conexão com a internet! Conecte-se para acessar o Online.', '#ff6b6b');
    return false;
  }
  return true;
}

function openOnlineModal(){
  if(!requireInternetConnection()) return;
  backToOnlineGrid();
  openModal('onlineModal');
  refreshOnlineData();
  if(onlinePollTimer) clearInterval(onlinePollTimer);
  onlinePollTimer = setInterval(pollOnlineDuel, 2500);
}
function openRankingModal(){
  if(!requireInternetConnection()) return;
  switchRankingMode(onlineRankingMode || 'power');
  openModal('rankingModal');
  refreshOnlineData();
}
function openFriendsModal(){
  if(!requireInternetConnection()) return;
  openModal('friendsModal');
  fetchAndRenderFriends();
}
async function openChatModal(){
  if(!requireInternetConnection()) return;
  openModal('chatModal');
  renderOnlineChat();
  try {
    const ch = await fetchJsonTimeout('/online/chat');
    if(Array.isArray(ch.messages)){
      onlineChatCache = ch.messages;
      renderOnlineChat();
    }
  } catch(e){}
}

function closeOnlineModal(){
  closeVKB();
  const inp = document.getElementById('onlineChatInput');
  if(inp) inp.blur();
  const modal = document.getElementById('onlineModal');
  if(modal) modal.classList.remove('chat-kb-open', 'chat-portrait');
  _chatPortraitMode = false;
  setOnlineChatPortrait(false);
  if(onlinePollTimer){ clearInterval(onlinePollTimer); onlinePollTimer = null; }
  inDuelLobby = false;
  closeModal('onlineModal');
}
const RPG_ICONS = {"shop": "data:image/png;base64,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", "bag": "data:image/png;base64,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", "forge": "data:image/png;base64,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", "checkin": "data:image/png;base64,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", "events": "data:image/png;base64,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", "clan": "data:image/png;base64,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", "sword": "data:image/png;base64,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", "gear": "data:image/png;base64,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", "diamond": "data:image/png;base64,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", "gold": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAgmUlEQVR42u27Waxl6XXf91vft4ezz3zOnW/dGrqGnqu7OYmkKIakSEcSaUN2FMZWbMCSMth+EGAbsGEoQSS9RH7xk5EgiRE4Hp5EOHYMi4oVhmRLbtES2exuNntgd3V3Vd26dYdz75nPnr9v+aGqmRbTEimbpmxACzjY+wAHOHv9vzXttf4L/lj+WP4oRADzjnv5o3yQH4SY+/8V93rEAHVNpIpEvhGXJi/f/mGaMgU8oEB9//4/OgAMEA8Gg6iu68C5RRh7QjUMnZKEBECtXoMIMAT3H6amFKm9lzBXV80qS5GmzO6DUd6/+v+gARgM6BVFs6mqYky9FjntGquxV2IxtMVrQ4TSK7EFvFCrIbBgvKdSkVKgdMhEapwTKnVmUpkyD0PSxYIlUPyHBoABwuGQ2K3ioRq3IUZboaHtlcSgPYHQiAkVAoQGBsEjxhjrva+NMRaP9+JTVUr1PlNPKUKtXjIMc4c5LbUapSE5M9LvBxDfDwCk16Pvs2hTGr4T1DrE0LGiHbxpGaGlxgTWSF+ESMGLaNOIJF6lECEU1UAV50VSEV+rk9yrz0Wk9s4vUb+qlImI1Chzr2akzsxpFJPZjPm/i1vI98HcE2PqQejdRSvaNUIfMYkRemKkKyIx1kRGtS+GpkGaAk0RTVTFikpDRC0ICpnic1WZOq8HDl2ArlBy72Wpzs+c+iUiK/Wktcqkor6bZUyA7H6M+ENJ8G8L3GBAV6poNzblmkHXFO0ZY4bWyJoY272nrLYNZleEjhH6InSsSFsFBAmMYEVEUKMqCqp4rFdV51UW6nXhlaPKy5ti3Jk30hNvZs7JGeLaoZLYIAgajdrU9+LD7H7m+PdqAabTYaAabVl1mwF6zmD6BCShyAbWDqywbkTXLbJnhJ6ItK0lMghihMAIIoAqonLv2AQQRcQgRsArznuch6Ly09L7F+tabjh1J6oUik698wtVUq8yLcXcMqZxtFgs5kD1vSpj/7DKt9vtYaB6LlJ/yYhZN1aGNjBrNjAbxtrdwMilUMyjgZHLgZXNKLDNwIoNjCGMDEaVuqqxOJLQ0EoM7YahGd6LpOprAvX0m1aTOKARGWrvElS2xWhDjDQAb4yxIsSChKiC4DweY1xU1+SA+367gE2SZMv6Ygfrd0A3jWjLiGxYY9YFNgLhihUuWqPdwEhgrWCMYEWJAiHLCjb6Ta4/tMPVcx02exHdWIgjcF5xKkwyx+FZynxeymI859aoACJdBi5OS3m8dvpwrf6l2vMKYkZq1FoMgoQGlwQ2vGNbVbFaMfleLOF7BUCSJNmOpN4OjN8TzJpV3TTWrhsrQyP0A5GHjNHNwJi+FUxgDcYqoVWSQLCu5jM/9iAf+8AuLc3AleAdiEVUCRqWQGouBBFPPdykc26XKjnPP/37v84Xf2dfsgKsGAUXqOEyEODN6xj1anxArVZQX6sXY6Mcyux7AeB7cQHTg37UMOti/J4Vs2FFt4y1m8aYLWtkJzDyUGC4EFrTC6xIYAw2ECILrdAQa82f/+xT/KmPX2B695DAOjw1jX5Cux/T6icka0M621ssFiWuzjFBztaFDQaDLl/40issCxBBFAEhFrQrSAsRD6YCFaMiatQJ2ohFV4Vj9d1S5HcDQLrd7kBVN424S0Z1XQLZDMTuGmu2A8v5QLgUGi4G1sSBEQILgb13jQIhFOXybouf+9kf4vjmPmtrLaIkIhl2aLYNgwu70GhRFzWTg2N6wy6rlWM1WXH4yhvYuuAbN1KOxxlhYFD1gFHEhODbAokaqcBUalTEi0G0xto6jFvLsizzfxcXiIui6LZDdw503RqzacVuGmsGFs5Z0SuhNduhNcYYMAashVAgtIbYQmiFUDx1lnPuyjpl4YjiBvGgg4SGbDpjcXRGgNJOIo5unVCkBTZusFrVYJUsywmtJbCC8wqqIgKCCQTdwuPv5TMrYpxTNZmq7hifl70efjZj+vvVCH+QBdhOh26I2UL8BSsMbGB2jbXbVjkfWLkWBbIVB8a+feKhhcgYwkCIrBAFQhJZYoHNoGbvsau0L17Ce4erSxZHY1YnM6hrZmcpk9ECCImbMY1WRLPXY//WGa+8PqL2BiP3dRB5+yoGEwBtVL2oFE4kNaoCWqhBtA5M0fQFxbuXzX8QAE1jGr0ocFcCT99as2VssBWInLdWL0SBnEsiGwRWCMx9c7eG+P730ArxfQCMNYR5gR+P6az36V28QmvjAULriZKARjMiaUes7/ZpDZto2OLkpOCF332Lo4M5m9s99kdLrDX3iyVQ9F7xIABqVGgqWgOlYgpRPKK5V1yjjPLCufLdguLv5wLSatGOfb0NuiHW9MXYvhHpWcNeaOViIzRhNwkIDFijoKDqEVGMMYSBIY4FawzdpsU2Ir750glF9gwXrx+y974PkC8KVjNHuvAsZjVHhxMO78yYni6ZTFLiZsQHP3CRN+5MCEWxoUW9IKJYgUIUqQVVK+Bbqu4KqCpm5UQqcRQGVW/9vNUiXa0ovrM++P0ASIIgbmlVD43SEJG+MWwHcM0a2WuEJmo3LIOmYdCoQYS8BmtDwFBUeu8xvKcoKi4+uM7j19Z55jff4PisIn3uJkf7I4osJ5ukTKc5Z9OK8aIi95awEbG2s8bFnQaRTzkbTRFr8M6BKuo9eI86RVUIA0OoVgW6Je4BVT9RkRqCTKXOUb8d1PEYiiWQfjcApN2maWrfFEPLiOkGgWxYYc8afSAJbbvVDEhMzfVr63zyx9+P1Qy/WkBWkmaO+bKiKDxFrRyOFhjnGKw36HRCVsuSdifCRC3WttaRh0L2aqEqcvKiIhuvmJ4uKNKSuzdP2RfPWebYHCREoSWKGwTWUDvPMq04maSMpikeI1EQsMjoOe/2jHCKZS3AOIxfevyg1Wplq9Xq91jBuwEQ1nUjCYO6bzB9K5IYscPAyHYY0LNWROuSP/kTD/KJj+yxdalNvSiYHniIQlKpSPC4RFmkysa1dU4OThmfrfjIJ67wjW8csH93wmq+YmcnYWN7cK+Z4B2rk5TT/QWHZzlny5LeWo9GYrnSMSgRYQAeS2iVwArdVocwWmOSOW6Oan77uX3SQk0UyJ5WOqmQTEVmOJrGaEtYue+sC94tCIZJYjZC78+JsGasWQ8Ml63Ri43IdnxV8lOfvMaP/8gui5MDqtkRVVVjbEC3FxM3m8RJAmo5m2SkWUHlhPHRAhHlsae2ePSDD9C7coXUh5xOMkbTmtG4YjxXJouKReaJ44jpsmLYi2g0LAejlE4nJhTQusQaT5JYGoGn3w155PKAc3sbfPNbx3hMVHtvwCxU/cSr5OK0wum0cBTvDIbfCUDQ6dCRWras0R1jpGcC2Q6NXI2sXAoCCbpJwM/81GPUizPa/R6egGbL0Ox2MHFCVcFsNMOgSBAzXVRkhWe6KJieLFmOl3QHCXuXz9NuKO1WRLsdEfiKapExHa9QFRTPxiBhY73DW3fm1AREoaXVjBgOEoaDBklicF4pC8dituShB/qcTit97dZcbGDUeT3xyhR0paqplyAt+n5MSvn7uYCRMu6HQd3DkCCmZUU6iCZiTGDEYLRGbMjWhU2KNEeNIRkOSTPHajSBrCbpRIxPV6SrCmNAfUWvG3P3qGB5UOC+dsjxfsp8vGAySckKT16BDUN6u+s8fK5PEiqnx3Pe3J9zMi6JmkpZWvJc6CRKt9dDxBFUIcvpiqjZIE9Tdre6gt5FxCRI3TYifY8sxHAaeN/r5MSLe80T924AWB9qpDAwYhrWSA+kZZCmFbHeVzx8aYP9Vw+48KMPsrbWJZ3PmI8mlGWN1kJeepazGc2kxcZmgA0zFgvhbLzioStrvP7mhLfeHKOlY+P8gPbGgDR1BMbQGbaw3nF2POPVN86YzHIILL12QOkhzyo6MVgCsmVK0rIYUZLE0hl06LSbHNy5gwksRrChcMGLnBhk4rxpIto1LrwA1eJdAdjYwJYrbYpoZEWaRrRljQ3F+MSpapFVXNrri3rP//V/fJGP/tjjXPrAo6w1AorTfbJFTZl72p0QryEno4Lbd1a8+vqE8TSl3w55zxNb5Gqoi4rj4ylRYFiMM/LCgwp57lhkNZNMCRsBe8MWo3HBuY2E4TCk2zKs9SyNBGwUMOg0EJuQrkreePWQVmjBKGVdG6e0rJW+V6x4IhRqoRwOaYzH99zg9wBQlgTWaqgQCdJRI+2sKAadJPDdJKY9bHN2NOWHrz9MHFt+5wvf4PCtO+xcPkc6W7Fa1pxNK06nBYeHC6azgrLyLLOaynveur3g8O6Mhx7b5er1CyRra8yXK4p5Snq6ZDqaYecFmc8I6oJ2q8Fk5bhxnHHZGK5e22TvfA+qFQgUleXWWyvmkxEnJwtMo8nmxoDHL4DDcXC6aB6crlqKja2Rnqt8J4B47L49lfo9LTEDtAed4PFAeFJVLrZj+eBT13bfs9VvtpshNg4sLp2z2YYn33+R3WvnmC+U8cEBi6MTZgvP6azgdFyQFo40q6jKCoywvdHhiQfXuX20wJU17djSaICoYgPBlZ5VWlLdL4Tyoma2LMkreOH2nN1hi6vbDXaGIdNZTlp5nIOyUhrNmM6gw/pawutvjSmJ6LZjVJT9s9XyKy8efXFZVC+oMbec11ec1K/O54y/0wJkOATjCerC+14z2vzMjzz4I+stG2RZDl4Irce2e9w8PmL6hZd54mzGtScus7PdJK47JE3F2JQ0dYwnKTs7fa5eXufSuTbNJCSg4rFHNsjTmiyrqFU4Pks5ODiF2jEYdnFYQLhwOSGIwXnL4MaYO/tzRuOMpBHRHXYZhBHGWlZZiaDEseH47hgRy6CXUBYlXr1e3e60W434k//sX904to5bqhoXSnT/8PX3uECe0+zFgRtnuX7yA3vv3epGQbZcujiwVkxAHAUsVhWL3BNZy82bc2bjl1FXkOZK7YTpLGOyqvnTf/Z9XNoKsK6kyjMwNY2oQTqbE6pDQ4NzykMXmzxy+SKTRcGXnn6T/jDmJ//CDzNYa7EYnVIsCp56fIPURTz33B1+97ffYDaL2FpPUK+sKiVOQk7GS9Z6CTYUaq2xxmNUpCoLvbzba613Gzt3JysfiNXIN+KU/P+XBkWVwHsNDQTWmIExHvBixJA0LFlW4cqC7c0O+XJFWVQEJqY9WGMQCL72hHfH/Jmf+wDbQ+XojdtgA5L1NnFsCUxEs5dQZ0tmM8/oaIHWc5Jum14r5KknN/noZ65RFiWHr0/wdY3PCxb1giBu8kNPbHB+b8Dn/tlLrI4L2q0YGwRUmaMoHY3YMp2XLFclNgwIA8ug32WRleRFWYmYSkR8ZfP8bQsw7wDAWUvulUYjons6mpo4COj2GmKMI10uyNIVRb6iFVuSSBCE6aJkf3/Cqy/d5YXn7pBrwN65kPnJKf3NNUwY0BnEDC9u0jm/QzToUWqI1ZyNzSZ5HbCa5dx684j3f+w8ZV6RHh6xe66NQakrT2Cg3Yo5PRjTcAt+9qevIwKTWcF4knI6yen3W1S1sH+ywqmhGUc0Wy3mi5LjkznqjaAIYrqqyNsl8TsrQRMEza41uhlYLovngdjVm61mLM12i1YzpNcy9/r1VcXe3hqrNKWqPTYKcN6S1ga18N737VLnK2yjSXvYorWzTVkZlidT8rMzklZMUSnjsxlhEjGdpOw80OTik1eYHU148MOPcXb7CBN1CBsx2SxlMilYzldUldKIodNv8vzLI0wU0ExCVD37xwuyGlrNkLp2nE2WHJ8t5Zs3x5wsy2cbcXi79mSBd8dZzeJdAAjasanONePwuld9eLYqh6tl6dJVafKsYraoSHMlLyoCrbhwaZu41WKZ1SzSgjStmI6W7Kx1eeDJi0TNEEWpvaHIC7RIKbKK5Sylqmp6ww7FMmW5WPDkf/ok2BjjFdNIqGpLZ3cXqhyplbp2rJY5SbtFVWRcvtjj7ihlOi9Y74Z0E9jdanN+u8POWoO97SaX9zpsrjc1igOZr9zJ64err7Sa4Wmu8UlVVStA3gmA9vvJtlG/M50Xu+r8hdrTXuSVqeralkXFdJZyPFnSboT42nNyskBQotASBAGiQlF58tEUW+SsX75E89w1wkabMICGdaiHdr/F5k6buBkzPiuYTRc88YknKUvP8u4dlpnQPneB/OyIKFBWszkuT1FvyLOMXjfB1xWbm22KRcbWsEXDOkIDrSQgiYRWQ2iEwmbPyuMP9PSHHt+5vLPeGX7pucP/Z3e3eTKbFcU7g6C9dKm/d3Bz+uHI8shnPvrQo1d3Gzub7SDqt4LQiqPOM1ZZwTLzVJWjrJTpwrF/skK9J00rysrjvCPfavP1rx5wdveE9/zEh9h87AlqZ1nMKrICppM5k5MF41HOSy+dstYvKeZznDOE7T55WpKNjkjiCJdXdLoRd97KaMQNIiPUhcflJRvDDu1YUK0JQ+Hc+SH9zSHFcsZinmIDoShryrqWODD+P/vIxqdayVPB//iPn/8zqoqIEABy8eLF8Phw/zMfvL75V//Kn/3guZ1W2fTFinS5IGmAK2qqSEgtdKzDRAGVhOwf5rz6+hiM0GyGtJIYdY7QKON5QTi2yJefp/Xca5SLFafHGZN5ycGoYFVA0oxY5Y5GpIzvjGlvbSAS04hyssmS0jrcckHtAhqtJs24wdIVVGVN0gyJGiGtVojYkOEgJrI1ms8ZDmM2dtuk0wWrZYkvarr9gamzhfvoY92Pf+SR9Q+LyK//4i9iAhHR0WjUv35t57Ff+eufuKbTA6p65a3x0h40JTLKqqyIGhFJKyG/M4EaLCUXdiKuPf4kcavB3naDOLT32mBpzu2bE86OxpQ06cR9TNin0yyI8ozBVYNWSlU5XnrlhDeP5rz6/C3e96MD5sfHtHtdTm7eYX17CHWN9wH9ToOzu2Mqk9yrHEUwSZMwsvfeH5bQbipalxSrmsgJ6+stOv0W83FGIBVBgsRRqJGttr/9OmyMkKbp4r/9qU89FmXHOllOXDMxQdyMsQFESUJv2GZ8POF0NKPXi5jOCi6//zGuPHGZenZGXVRUqyWuSBE1qFEeutLBPr7FM0+/zhu/dZcHH1onkJq4cGRpzdGo4M5xxunSk5XKay8ecfHaGUEUM9o/o9VqceeNEVs7PepsASqosZRlSaiC2j5RHBFYT6sVEEiNr4RGv0W3n1B7x2KeU9ZCukzp7nTobwz168+NGZ1kA4CXX0ZMXTsBsqaU3mouoRVJkojhVp+1C7s0Oh2KLCOw0GrGTBcZ7/30R3jikx/ElXOqfEHcTkg6Cd5VOO/xZU2xSHHpnE//5GO4pMnzry6ZsMaIPkWjz9qFDd77wQf4+If32B3EHJ56Xnv2TeIkIV2mzKclgQm49caEycST5Z4wjikLJV+WNDsN0nnKzYOM3iDh2qNDdi62aXZDjPW0uz26a326bTj/4DaFRPriVw/kay8cm8OVHgPwOQj43H9hAPe1r90cPfmnLxHtoHVds1qucGlNPltR5xVF5lguSx7+0OOcu7bF9OAGrZYhbJ4njDusTk9oXeyTHx0zGx0RBIZmELKanPKZP3mVf/T3v86gbeieH6C+wucp49GKt05n1HXNrYWj98opYXKLS1c2eO2Vu+Ch320ynaw4m+g9clFkCJtt+t2Q57454sXX51iF7Z2rdHY2aSQxeVqwWOSk8wWno5w33zpkOa9lUVn54ktnv14Hzc9/9rMz+7nP4e2XTzbsrVu3fMcGG0FRfnpru8/mxS2DhcgIVZqiHura011r8/D7rnJ04wb9YZM8LzFxRKsT0kws+XjC6uiIVr/PYrZCMdS1srE34Defuc1br97h5OCUW2+ecXS04u7hjDSraTUjloXnbOVZTmaIwNbuEFdULCYrjDFo7RFraTZj1rfaOC/841+7wd1ZSVoo+aommxWcvnnEV55+jee/dke/+cJdXnzlVA9Gpbx0VN38/HMnv/DGafHXiqLIX3753qjM3rp1C0BvnS5NmuY/46eZSecrbXXaYhot8sJzNik4Psm5eG2XcrlAs4xytcTXNetrLVaTU2x3m2wyIQrAVRkmbjGfLBHxDLbXeP7ZO9QVXLqyTXetS6cfs7c34Pxun3YUMJ6k7M8cZznYvGS5LNjcG9Drt4hCaCQhjdjQ6zYoa88/+LUbvHxzRjMJmReeG3dXfOvWjFdvzziYVBzOazlYOrm79PLycV48e2v1333qw9d+4y984vx/9UPXep/sR2b2+lF6HNwfGsqDj/L8t/bT/72o+ctvjnMevZu6YccwmeXm4CilrBxPve+8nN0eYRsJOqsxMkWzjMG1q0zfeo387ASxIbVNKJZnDIcNgqYhyz2rWU6ae4admO3tNjbwTM9Sbt6ececw5TT1pF4ZL5XpjYzL45p8VfDQ1SHtZoxHSQvHV791wjMvn3K6KOi1E5a5J3eKEfGLWVFbowEipii1qJXcec0e2O0VH7q+du7hXfP5T72n+3BoW5zbaPz3v/va6tK3AXj5ZcqPfcz9/GtfT48PF/lffvbWYqvfikgMZJUjCgK8WuoaTC34WrHGYjRktX9ENh0Td5vM5jUiwtbFDc5ORlx973v40ue/xc2TlGkpmGfeYGetSRCHjGc5B5OSRe4JQ6HTCDGlY1U4njvM2Z9XPHc7pcorlnlN0IgJY8PebofHW2uMpgX745yzUX48mhZ3O0m420rCXl7WzzljXjoZF7P/8k9c/fjf+ovX37ecz/6Hk9OML371rltbb/nX78y/UqZp/nYlqIA8/TQ1uF/a2gr+gRb1Ty9L92PWcM2IGRR5Xh2Nq2S31whGZxX9XgOxnrg/YDaeY1tDZsucIFC6w4jZpOLKJ/4Uq9rw9d/8p8wqgw0NpxlM72YoOdYKxgZ0WpBXDocnDi1xaBBzL+7cHmdcf2SHT1/f4sJGTMvUVGVJVUHtPKusInXh8OZJ1vpXLxy339hfeA1s6ip/W9HnR+P09X/+hRtX1ru2/8bB8rX/6f+88bOTminw8ruxxN5mbr89PQkHA3Z6QfzIzVGx+pWfe98v/PSPDn5i/3DiQhtZRdDQ0uwkGCvETYt6R5ZlXPzgjxAOHuG3/97/xud+7UW+tp+z3Utwzt+bGxohsIJgSCtH7cCLIgKhMRg8rQb813/uPVzdiaEqyIqarKhxZUqeC77yOFVCa+j1G4T9df/CG5n523/vmS8fL/z/3GmYV+9MqheByzsBu4c1zwNLRO41A1Tl3SZD+g52t8tzZtPUvbXVamVffeWwfXmj96OPPDi0JvTivBCakoCSulhRlwXt4YDNhx/leH/CC7/6Ob7y7C1+68aSThKTFY6NQczl3Q7b601q77h7loGY+yxo/faZuLrir/03H+L6Ay1m4wkYqL3nyvXzbF5co17NUa3p9BO8OpAA0VqfeqgvSRTP//m/Pvw7jz61u99ozO1kIqcLz20RKX8RzNP3myF/ED9A33aLt8HoNRrxrC4eeeOts4/1giDaOzfQ9d2OdDY7RM2AsN3GNNc4OS742m88z8tffpZnXpryWzcyOs0YX3s+9aFd/spPnuPJB5pc2Yj5xIe2iZMmX391RBganPcYgar0XL3Y4899+hInt0c0ux0q9axttZidTfEmor/ZoxGF+Dyj0QhJ5znGikwmE78+aG2fndX/95e+evfVn/959MtfRj4L5iXg6f9Pt++JIvPtH99dLM42B+FvjjL38j/8ws0PvfLmRB+/3PdbWx2KspCj4zmnZ6nkacU0c9xNPZO8pp2EIPcCabthOffAvf5eY7rCUBOHS5xT1CuioF7x9ztBdVVjbAkuxxUlRR7SaCS4Ime+KEBCursbuErJ0ilQYkQZ9mJttuw14F/+Er/IL/PL/nPfB6aoALrWDd7fDuSXEis/PmhGthtbGha8QFo5MidktUO5R4+Lw4DKOyaLioax/IkPXeCRq2ukq4znXjrkGzcXWipiRVD1qNxDvB/C3/jZ93D9eo/VdEGxzBCTYAKBUNEgwqjHBBFODdO7C9r9hHZT/Y23cvM3/u5Xf+XFu8Uv3H/r1e8XU1Sywt+dBf5fxmJeWZV+OSlqd5a5cF5qnHk1paovSl9c3euZv/TZB+UzP7zNf/LebfY2W3zz9pxv3Jjy/CuH/M5LJ9w8LXEY8Sp4hfr+R73gBW3khcTGcv7aOZprHeIkpJEEeCeIqxGUKi/BlfQGEVG3q9NRrl95Zp9nXpuOZrn/VX4Z8/QfQKL+w5Kl78WFBeMDql8FfqPVYq0R2itB4R4OjJwHrK9162/+zJM/+f7HAz06qqSqVJ98uEdWW/lf/skrPmo0jLOKRamc9/cJNuLRTBU1QqRK9OztpTbtHSYnU7n+8SfYOL9H1GzRq1LElxRZweTklLNpwRvfGnN2eEuWS+uffnkSFjX/GuCXv4uV/9uwxd9Gs2KHuZ8mQa3+m3ntb0bG7wXGbOHc9X/xhTe1370mrcFAp8czefHGgme/cVggZHlZW7zGik8Vyvve5b1nJSBOxKnR9v642vl8tuSRs8pNZl+Xaw9vSm99KOOjBWeTOatlricnC2bLUmuv2Vkuq28eFptH8/SfVNHgf4Uz+W5Eye/HwkTcarX6EeWms5oEol2tdSNCf+KJ853/fGPYTI6n2cHdk2y0qDQPQsmABJHoHfOIGtXs3r6ApEDhvFaRZTsK5ElBNvuNkL1hxE6/gRV0mRZkhZNlAdO8Ho0yd3q2qPbF6P8bduq/e+cOGe9Id//ed4Y2Nmgvl3StjfoBfl2MJlXu3i/Kjg0kDaOoCox3ClaUWEQihOh+zFOnUoj6ShWH6lLBe1iKetts2POBsR81oo9YaCOCU6X21M7ptPT+K3i+aCP7L+6MihvvDNo/6KUp2+12e6YsOzbIEyvBQI3uAkbVBHjXVoOxGFCa3qACgVECLzjxlAi5V195lYURVrXKcrqs3wTY6YVbUWQ2jNWO91TO+wlSH9wZ8dY7iE+G78j1f1R7g3GnQ1sk7ntfRGEd9L3VGMAYEuPNAOMsWAXEewo1khnnCrWyxMscZ2c+zpdRRDUasfweFre+Z8V/0IuTMRBubGyQ56O4rpNG5LNQgrAL4IwUgC9LqY0piixjeZ/IlL9DoXdumMq7FGvKf4Qi76hFzDvWaX9ghyQ/YGW/M5X+sfxRy78BhldMOhFAJOAAAAAASUVORK5CYII=", "trophy": "data:image/png;base64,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", "power": "data:image/png;base64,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", "crown": "data:image/png;base64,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", "boss": "data:image/png;base64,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", "orb": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAhNUlEQVR42uW7Wcxl13Wg96299znnzve//zzVXyNZRRZNShxFGRTlSIol292xgRCN2N0BAhhI0kCjg35KHtKEHwIkyEsSBAmC5CEO0mjASmAkcRpWy2ZESzIlkZQ5Fmuu+ufx/ne+Z9pDHlhtU7QGSpbbDrKBgwPcc4Fz1rfXWnvvNcC/viEPrn811Mee/Y2Mf10v1oB7cBfAfOQ3gOIBEP/g+v88APUX9/UIdmJoaaplhRA0VB+8NwiqKFDK4r1BKUsUFQD0esWD7ysfgAoPrr/VABQQA4bZWUWW1YmihBB0JDITvI6C0EScI6iIgEGkwIkTcRZAdBiWzmXYaILKLcbkDIfFAxDFg/eEv20A/kLwRqOKyAwhRGhd0ehZDc2AnnEAWtoqSBIUVQniwAe8OFTIJPgJgvPO91EhxatcQjmyVizKTRlH+9DLH4Dwf1sAGNrtBoMBtNuzhDCn0bMoFaug5oPIShBdQ5hBq1kRSRAaIiomoAI+J5ADE3yYBiHH+bHgegSxOD/y2L6EMHJIl1D2UeqQ4XAKZH+TAASIabXqlGUFYxoa/XDQegZkVpt4TVCrntAQo2dEdAclsyKmjZYIEQVBSRDvg7d4HMGleHccnDsJgT7BjQIywfuRBH/qg92VEMbOh0NstkmajoHhX8UkzF9B+IRGo0me101cWwlK1kX0IiraEGMeCUo9ipg5E5k4iGjROlEmQowGrRCl/tyaQ/BJcA5vbQtrl4J1mfeuwNkj8W4XpcYhhIl4vSKuvIn2DqqeJD6grgOnp9lH/MNfOwDDAhWG7UWDWglJtSnCig9hDR1tKGMewpink9n5RmVmjrTfR7RCaY2KoyCRAaMQEQkIhEAINgTrwVp8YcUXZcXbohIK26Isz3tXnkpwu976TlBSU87NSyjel1hjrTXQOYaeB+xfNwAF1Bk0VnSVNa/NOoVfDrXKQ9Va/SmHrClt2hIlcTw7G5KFRUIUIcaIV4IniFeglUFFGqU0IXhcUYhzFuctUloi6wlFGVyWSygKLaVdcEW+oFTZDWWuvaDQccVjZ7RXh67mm0zb92Ew+Wk14acBoIEKtVrNqGjeS7QcXLhUW1r4pUqn/Xw2mijlQHSMqTWC6Fjy8RQXV4hrdWZXl5hfWaGxMI9pNBBjQATvLGGaY8cp0+GQ3uEO3b0d0kFfpFLBlJaAoI0h3d2Z86Kew+b1YKXllZ7ByjUtLnPNcsqofQQD/5F9w88NgKbdbmJtYpQ667W5KKIuR/XqlzoXzj89PDjA2+BVUheV1EVqTSlKod5q8PBzT/HQM08ws7KCUwmj4ZjBtGA8nRBcSWQ0STPQPtvmQr2FHw4oTg442tvi7p0bHN67S8gKAqDqjYDWdXL9rCdblTJ/R3RkRSl0qWLXzEFawnDY/6QA5BM7vHq9ZbQ+6yV5TLS5qox5NJlpf7mztko6mUJUERc1sBIR1+o8+rlnufylzxG1Zij6I8pJiisyIuOxRpMbjQ+BbFxSZBYQlDZIKXS0oZaXmBA4PNzl7e/8CYf372CCQJEHb3MJweMn44kdjzb9dPrHSsLrwefXreQnDPJjYPxJ1fonCa+Zm0uAs6joUTHmsujoYV1LnlZR3IxbLZpLi2Jac6QkLD90iX/jH/59Vj/3NKOTMemdQyq5paEczdmYhbkKKh0joynp/gmDnWOK/gSfW6z1iBLyWJNWY4YHI2o24dLVp6jMdDju7qOiSEwSY5I4RNVGXF9aWgiKS/l4mmvFQDljvZYMaz/RZkl/AhNJiON5LeZhhbkkUXRBGXPZJMkFiaqSF0GcrpIR89QXP8/n/+HfY5oIB2/cRW31WE9izjYTlM1IJxmj3S7TvVN69w443TkhPeqRnvTIjvuUgzEiBlU1hNkasrHIYKfL6MYBF88/ypmLl9k52CEbjQjTqWS9XtD1Kmuf/nQtHQwvl8PBthbpKS+lj7SnLPOPHLh+agCKdruJ1Dra6EtKy2qQaF20uqyi+FGd1Gq60qA2tyJSb/HMr32JJ3/ryxzuH5DePKEzVvzyI2f5yhPneebCCldWFzjaOeH0oEdxMmByPCSMc4wNJHGCLy35cEw2GGLTKWUoiM/MYs4tUY4Lhte3WGyscvXJZ9k8uE+eZzTmWpL1ekKt5tvra/F4Z6ctzl732g98CIGiGD/wBf5nAZCgVMtE5kxQclYkWleRuSpR/Gzc7MwmnSVRzY6UKuLpv/slHvt3/k16mzsspIZlVeW3n32Y5y+voCPNoLRYozk9HtI7GRFXmlSqM7hhSrBQbTTQcULwoMVjy5QCj2sYFs51SBZbpHsjRveO6MTzXHni09zevgHBQZmTD8bSPn8+ZKfd+WIwOAqwbYTUi3iszR8cpH4qAIpms4XIvER6WaFX0dFVSSpfqi+dWagurmDRknvh4jOf4ol/7ze4+eZN5CDDnhb8/eev8Phim4M0pVtaMmO4v9vlvbdvkztD6oVhXjIKmqkoxtMxwYG3jiLPyNOUtDcky3PcfI3aXI3xyRi7PyAfTlhurLB28Rxv/dk3kSwleE/r/Fm8LdR4b88Ype977zHo1CcmpyjKH6UF+kfafhTVTRyvB2/OKqM3go6eq8wvXpy7/DjTaS6F9bRXVvjcP/532do8Imz28adTfu0zj7E812B/mjFygVxptg76vP6nH5DmgYmCvcGIk0mKb88g7RougA0BRFHagsKV6E4dObPEdDBmuH9MXK8yudel1m5SjCacXbmCr8HO7h2SWpNopk05GknZH1R8nt0TYRCwXa+UpVZzZFnx0+wDBJGOR68qxVzQ5gxKXawurat4fiEUe4d4FfPs3/u7TLwmvdfHd0d89tFzXDozx1F3gLWWSBsmhSUzEevPPcob17fpjYaUF1exk4witTQqVTCC7Q1woxQzt0pFAn42xuWW6bX7TCNH9Nxj5ImjPx5Rna+zefceTz72Rba3bzAa9zGNluSjCWLialD6LM5vBa0XKIoMkckDWctPAsDQaLQibxLnpRaM7ihtLoqJ214CtfVVMTuHrG+ss/bkY1z/1geosWW1WeMXH7+AcZZQlORpSS8bcdCd4KtVuolhcmEJn6xRSxSzFU02TBmeTuGkj5nroAclTAqyvU0mb93G4zFzLdCGPEspopLT/QPi1gyF93R6Oc++8Ct8890/IWm0cXmBKGIVRWec85eC9wMj0dS6vP9JASiggtZNr/UcQk1Er6DNmo4Tk48HIerUpX12nU9/+fMM9waYqac622I98iw0EgTP8cmI3ihl4j15XOGgN+F+avHLbawJJEtNlpdaNOcbHG94do/a6Mxhj0f0376LThQ6jgh5+qFWLLWJahVSCvLBIZNsjdq5C/SGJzz0+BUOao7dd/4Ml6VBiRZEzYjWcxLCrMIP0PE2cVxhMMg/7gvUxwB8+ND7COUrSlRdlFoCWVCVCsZoBr0T1p98hMVL5+jePWLhoVVMIgxHU4YYdgc5J9OMExRHSYVQE4qWxm3M4KpgWjFWBa5tHfO9u/t0B0OSWCiGQ+LZCo1nLhJtrBA1m8S1KpHRlHnG3OIMIZ3ifEY27RFmhLBeQxF47PIVBvuHH4YYRFBazYqW+SBq3ioVR9AhBPkkPkDRbkdYqeCl4hTNOIrnk5mZatBRSOpNGe7t86lf+yLDLEcihV6qML5xiu1PeOuDTQpr2dw74tRaRlHCynwNWZxhcjxEG02iEvIsJfeBRruKz3JcZIhbMZOdY8JMg3ijQ1R7hOnWNpPDE2qzdWLnKE56aK0JOErGJBdW6efQiGPsaIRKEglFimjVVGKWg/YLYlU7eB1h08oDeYsfowELNYqiaiI6EmTRiETBhUo5zcSWJWma4kZj4iD4Uog6LcaDFDLP0XGf1965yQdbBxykGVlk6O3t80E/ZXNS4JynMd+mojUUHpSmTAx5ZMjKEj1Tg3qFWqSIFJSlEJptrMDqpTX8YIIbZSgNIhZvSqaJJ1uMKIlptGbwSkEUISYyoqQjohcQ5oP28xhTZ3a28qPC1x+OjtXEcSV4FaN1AGkjoR4AHcdIVCGOa+TOMJ7khERRFA5nHe31NYp6i6PeEK81/f6YFIF2lX6asXp5mXojYqQ89TMtLj60wKWFFpc7LRZaTabaEDoNlLXMnZnHTYb4wYDmxizNlTajgz71epN6s43FUpuvsXJ+jj6W0f6ApY3zWBOhkwpiYpHIzKJCLaA7Skz9wcoWfpwJKFTPY5saowzQQOs1UXpRGQMmJghUOi0yiekdHVOrG5ZmYk42FtBOIeMTGonnuD9gEjRmbQVaDeYXZrBaOBlPmN1Y4JlmjVmlKYJnIjAbJewGz17pybojtIkxrRphOGTh3DwSa9LjMa35RbQNjBOFn23S90L39h7SDyxtbHCtWoXgUWZC0CZRomc9vkLwlUipemmteSCz/eEa0MUBiqDigG6LUm2MqZUuoH0h+XRMqNbI80DWHTI5HtCoRMw9ssLe/j6D0x5OQ4FgqxWihTbnLq2gY+j1h6h2laUk4lFT4QkxvGgqnAuaflawLorFmTpZNWEwmKCaFdRCg/WNOSgDo94UGyzWeKLVGaZGsXlnl9DrEapQW5old4Irc6zzISgloqUtKjRc0BKcNHFOfzwE8HEnGEVKVZ1IRUtIlFb10jr5whOd8t/+5UeivZHnD4Bx5vGTMYVOOLQpMYG8sBzlQq/nQCnSwlJtROiapjxJqc/UKbXmvInBO7YFrPPUlGJeBC1C4QJZEhEPpxRa0bq0QqUW0d/tg4lJBwOSxRmSs2ukN/dpNuoYBa4m2GD5rRfO8tzcKn/4R9/nj95LcaJikKCBgHici3+cDxDabaEEDQpEu4CvxBKePpfo1//0barliN96vM5o6z6OgKnHnE5Sdo56CIFiPCU/7ZKOxtRnqszOVRgMRowmJWnqiZznchyz7yzve8fbZcEbRc45o1jQmpPBmLI/xpYOMZ75jTmy1HJ6MAYPtlojn12mOC3wB0Pq1YhAyWme8Ugr41evtvnua+9wZSFmvalcUfqgEHE6KJTLHviA6KNyq7+UvY3Q7sNgtVUB40Tp128N1HcPNL/3yj3iw/usTbZIgyKIohhkZOOSce+U9OSQbDhitlXhySuLlJtb+PGUbOwY7Q4gdUwU3ExT9rKUqgqcNYZaHPPWdMywPyJynmI6JlmbJWkYtjZPmPanJBtnaT79GerLZ3HdKbV2i9lIKK1HScFGscu/+MPv8fU9zTtHjtPMKa2UR0KknGoFkSY+MbTb8Uc3Qz/oBL1XQUTE+9xrECEIim9vFoRmlTM1ze69bTqzMyizRBkUIYP8ZILkGd5byjIjz0dMh4ccvr/F5U6duWqD/Z0p+VyV+6VlXDjuFwW12RZKBb4xGXO3N0J7j6dk5vw8zXPzDDf3GeQRl55/Cj+zSDouyHb2SWbaLKwvM+52KU1EU6b0b1xju1vQj1q8unssvtQYhbgPpzYI4pHMo1P/YLLDxwEERIJ1qtAGEDwETyBoEfGiMHGETS0yGRAvaGKXMywEqyr4INgiJ8Yz7HXZP6lSDEsGt3d59lMP8cquY3TQZ/PMHBv1OkdZyr3RiA9KOO2P8YXFp2PmVma4fH6FVvBM51dZ+cJ5coTeYZ/h0QGue8rc+gImHWFPjjFLG/jxLr3NXfLSgXUogSCBgJ8SyCT4sScoQkVzmpY/eh/gvUa5HFxPApMQGAVvS+c9QSA2Gu0LDI6o3ubc7nf5B3yPjgzRC3OYxODyKVESk6WWYjRlf3dMLRvzS+sRbu+EO9f3yILj+YVZVk2CTAtaxrC4OMvlKxf4/MVznPcR4ThHpp6D23vc/sPX2f79Vxi/8Q61WBOFgs+O3uPy7jcJCSCOkE6IKQllgViLeB/wPpcP84ciymfoIvt4iOyjGuCoVlNSp1wgNoGc4DOCn0CIfQihHjlpRJqZxNBqtHi/+SmeHvwxL3Us/8Wwio8TwiSl5R1OG6JGzPiwy9e/Z/js46s8t9Hg2m6P65FmeaXNYi1mYWmWoXOMgtCoJfSGOXeubzM96JJ1Jwxu7uB7fSwBmW1gmzXOZvdZnNzlXyw/gV9cpHr/Tdx0Sst4VDEl2AKsLUMIfYI98fi+8qogOP3xOoMfNIHjY0u7nSGSoYIhBBcCJcGDK1muRaiyoBwcEuddzOpFvvHaH/Glwff57aVVOk+c5f9+fcLNowGNxy9RO5swfv0G23cM/8fhhIvnlum05nG9lCMfuJMXxFpQtQjdaXJ8OmR8Ywe/dYgxmnT7GIZDQhyxWM/5jWcU4+OvsULGG9t9hl95iZorqY0HTEZj5qpVojILuXUSCEXw4SQEUkSKsrQZStkHQaDyhwMAyHNrqlXvnR8pIZfgs+AdqsjZmGkzKTIGwyOWHz/haByTnnSZTHv4MCUfdPlP/87zvPy1PaYSUWiPtQ6dZuQebry3TaXdZ/bcGow1hQjxwgzNKMJMHNM7B2Tv3QZRjEZjQp4SryyiyfiPv7DK7huv8s633iStGHbGCvP5IaYKfneb3HkurTeZu5+zPXTo4Hsh+AEh5C4wwkVjkmAfHIZ+qBP88Dgs4oL3ETANwffE+xOxdt1Zr25uHnN1tUr3JOPK4C6JU1RHJ9zsTXht6TncIKF85U/5wtmL/O6dA5afvsxwdZGmMpRiCF4jlTq9YUpcj9B4Jv0+YxcIuUeVOU4XiA9Mhz0qszP4Vp1H4xGH73yL30tXSH/rn7L9z/5bVvr3SQ53mK9scHJ3i0UVcdBL6U2dqODxLkyDJw/BHZpQTqyyOYNp/pNigoEoahjvFVrX0XpexKyLktlgoth7WI1z9kYWKVIWF5tw63WyxjyTx77Iuf51kqNbFEmTO+osXoT21YeQzOMLBTrG5SPCdEgYjUgP9sn297GnJ0wO92nVLcvrTXZubeNFQ7UKsWGhPKC88T2sB3n4MiapMHP/Gnb9IsnmHXa//y5rDcXmaRludkvRtsh8UdwL1t3WuAMR9n0IA4oi/Xje8C/HA5SypVJTDUGcPxZx3WClr11ZP8pMODhNpY5m684OjzffIoo1NhaqzSp1XSL1Dn+WL1NdbKEGE1x1gLm0zOT9u7jNTXw2otJuUpiIEoU2Cp/neGfxecnJ7hBv6lQXFohm2qycbdForzIebVM9PaZMqtRaNeLZOepvf4dub0zsMpyrc7fvvPdeK1f2QuBYgu96F06chBFRVD44BIUfrwFlqajVYuWZU4rIo2dEqY4WmSsl0ooQNpJShjnBTkZUikxakaN46Cq76y+wpc8xaSwQtQznP3WRne9ew00K4rkWUaNCsJ6QZxAb1qIRhdc4FVOp1ZmUQikJc2fW6KzPc/5im856m8r8PNWnXuTw0RcgqbO++Rblzg7D7ojj7pC1Ohym4t87cUrZklAUe7609yW4G4HyKOSqy7jXfzD78pPC4oJIVWuRgKlqTYJSiyBNpakPrHJt44pFU5juMMc7ZDb2zDYUk3NXGacgCK5iWHtig0YjYe/tGzBJCYkiWZhD2rN0woiXn4u5fdgnm79Au15nZnGO5sIMlcUWzz++yuX1FmKqzDVnuNUbMSViYfNdWh+8xv7dPXrjkhnjwCT+jUMb8sIpybOhs/ZWcH7Tu2JHOXpe2X2KovhhabIfnhewdfGRj5VIlSDVgG4gJEKoeh3XtwfWx+WYGbE6zUvy3PILC5rOYovTxQsEZSiyks5cm6c+8ym6LmfSG9CabdCcbVBG8OuNTR6rTNm5cZ3i0WeonD+PadeI1+b51CPrXF1dYKbaZiap8W53xEQi5k82OXf9G9z71hvs7vZQwYLW4bv7uQxKpXSZFr60m9762+KKm4Rw4EJ5D62H5Hn+w5IjPwxAgBy0VsYo5ZWqyYcFfC0EY4vc/eqT841f+/xDZnmuQS0SxpOCk8MeL5yN6czWOawvQKNF93RAGXsWLp+hNAnKeTIUT08/4FcqR3z33UP697ZompTsF54mmavx8MYcy50O/VK4OZryvdMRIFzs77Bx44+5+bVvcPPGAfNzTZ54dJGrV5blzGyNm/eOR2lme8HZm8HZeyHYGxLccRDpEQ3HpD+8ouxHZYY81uKTxCi8CkHpSOt2njr39MX66N//9UcuvPPupnv7+jEhKJltVEkzy81rd/nMIjy5LIycY6iqHJymTCY5c8tz1Oc7PDS8zVcmb7O1m/Je/QLZZExz9zZJPaZ4+Em6VnPtZMy10xG7gz5z432ePX2P1bvf4fXf/5dcv7bLTKtGUo047E3pnQzC559el8V2bf/bb269H8d6N7jyFs7tOMcRwZ4yKH9kJdmPzw4rZUyIAsYbrSSyozx74VMrS2lveP6fvbrTvxc68d2RSHeUSc14ylJ45+07cLTFZxp9rsRDlmRKu0hpj05YuvM6T2x/j/17h2zWN7j52V/nNJ2wPDwk3L6JOj0C71lID7k0uMOnj7/PhVuvcvrat/jmH7zGwe6IKIk5ChXeG0XhRtf6D3bHwfX7LHSq9tvvH35blAy8KzdVsFu+zHqk6cmPS47+qNRYAApqtVFpbUKQkfJ+n0hFt3eGvdVGR1YWmsnCYpXb40juDR3WZqwzCuK0/Ml3t3nr2iG/8MgKq4stVms1TnpTBqcDvrbXp3nxIcbPPcOvPPcM/9PxEZt7dylvvUXr5Gs0v/cK6+tzGOU4OBlzb2fE4cGYitJIErNn2mwWVZSf8MJaore6fpTEUfP+Tm8PZ3cEmYj4UxvCkLx+CnnxsxdIpGkgioQQgidYE+vWbi+z7WpSfWy9td6MjbpxOCUrg4xKzcRiW4kQiygXFHsnE+5kCe9OYnZ2ugQX6FThxuGYOxee4drpmP7BKf7+HTame3htuDaMuJ3F7O6POD5KOZ162rGmRDioLHC/SJA8h3Rcnm3Qe3Sp0ixsOP3W9d4rk9SeiPhdm7tNxB9SDCY/qUrkJ1WIeIrCE0XgjRJCokSqNw+nJ/eOp8NrB1M3yPysCk6JdwzzoNsVNV2uq8gQRCuFMppkpkO+dpG9lauMt7d5uFFwmAd2Hn8Bc7jLp6//MdPBmOsXP0dx8XFqoy7tMmUynFDBE2yB7sxybagJeQFFii1LuXs4+v7uyfQ7724P/2V3nN8zmq4P/ihYdqiYMWma/qRiqZ8EAMBSqVRwhdNKnEKCjkxrUojLrS+1hEDw1eBDnITy6LPnGtWFdiXKpilWFJsDwXT3mTndphos3RSke8DFWsFpa5Wzt79D6+afsZlVaFc0zfe+jd3f485IYYKn5gua7QZzjYjjYUZ/kiNFbimLreDd7nBa3nLeT4ymG2x2y+XZFhUzoN/PPknh5CcBAEXhqNXEF8qKst4jEyXBG8F6HxQh9PG+CEiyM8grg1HG8kxVhSJn11a5VrSZlIG50RGtrM+9nT5nOoaZvZusjfa4fuOAulZEgxNuTmJu+kWKIGxEYyqx5igTvrNThEFm8bbEl8WWt/YOzm0qyrsBu423e05kG0gZjSYPHF/4+QAAR54Lida+1LkxvgwB7QJOiUwCIYcgQaSaSjR/WigWK9CMkGlh0ZUKG/NVgoIizZxG1HSS8fzlGfa2jznqFjRaDXpeSBp1hEBcjMO5hkhmvX/nxGf9wkS4UiiK3WDLD/D2VnDujg++623YCuJ38X7MZDIG8k9aTv9JAXxoCmVZMNvKfYoLIUyCdgFUiLWKResGSEXjKUs3uLRYzzt11fBFGZZqIkWWsTcO7I58utaOrc+LqNOqhs2dU5nrzLrrfT/ul5I0KFmpOjqqlFYtZpq7cnvgdlxZWHHlffHujhF/Jzh7zwW/q1y460u/j7gxk8ngQQm9/LwrRf9iaTw+/jB7VKs5ikirmh+lRwc9qJbR0lxDQekn2d1Obf7pRlUt4ad+9zTz18faZk4lOFWriT262qlWXn97R2qVmJFXx7d6WVNMxW+NQrHeKLnScLFRqHo1VlHIr6VFUQ3K38sH002yyTGt1lQLR7ac7hFHE0aTwUds/hM3U/ws1eIemDKdlu12OxucnLT/8X/4b32GoBb+h//9tetO4rNa3GihJfOTYRHSaaavrLb0+dV42p06OyqkbyejgziW2YVOLQqiuTfMNi/N1xZna6Y510qkIa456fXVaDgNs3NNvVAn9Ibulrf5jV/+xcutq1c2Hv9ff//bXz/a696r1XQxHY3GP6ke8OdhAj8AIbz8sv9Pvva1/B/95i/+N4+dm/0n45OTpzvViPff3fq/XnzqzOd+4ezMlVt3j+V4Em5ZZ+18Xc2tzyTJWkO3K6FYq1e0PrNYZZq5kKf5+pWlWmelpWvGlrVuf+wP+vldl5XN5fmGmW3Wau/dOnzl7GJz7vGN5j9taPvsY2daz6eF/59bsydHx8d/+Zz/1wrgZVC/9Oqr/vzq/EOPnZv7H7/9+vv9d24clePCvnJmdSb5yjNnfmNz69jc2k//5PtHxT/fG/qDg2Fx42RUHPRH+eF4kg0vLNXnzm901HRSylZ3erA/sDu7w/LejaPJm7dO8te2+8Ubgr9bU/LpjZVGe3GuHt/dH7zp8rzx7gdbbCw3z3rU5p++efztl156SV27du1nAvAzdYz8zgParXplsrPfy66cW2md2VB7tSR6bK4Rf2br/iHv3+9/9939ycsaO+MlzvZPy/Z+N93BE1pNo1/64uxFIah6VYuqNV57663DD0h0jnNdFSlJNGHrpPxOzahxZNQ/Or/SemHtF8+u59ZfK9Pm491+ynCc7QMcHR39zK0/P6sJ8NJLL+lXvvmdwfLczNQW9sudqmkF69bfv3nA7YP0n79/OP6P7CRPJTE9XHkUwWmtYjKbZqMvPLO68eyjc8+bSNvu0UCbKDl+54M7/1WrVTt14rYFdxRKfxgnMjnY738jiiv3BqPpMzqE1ViFhyepTbqj4quvysx/9vL+Pr+7uel+Vjn+ql1jAoSr59aeiFV43gelS6c+uLa19SrQoFarYUydHCKjalEtUkXvOPrd//I3/7u5untq48pF/7/9L19XkyIevX9/8OU/eP3OdlyttoqyLClUibHTplJuNBp1Vy+unpkJ6otaUVVaX3v7xuY3PvoNf2Ntcy+/jPqd3/nBZeepp4jefPPPMzAGZhNa1jD0qrMYrfwHv/rom4tNotNR4bZ2eq7Zbsdb3eKf/J//z7v/9dLS0vzh4WH2YDPjAPfSS6ivfvUHvXwAkZ9DA+XPpXHyZVDfePFFBbD46qvhqz9iSVpfX6/u7OyUn760/NvPXFn+7yviGFnFTj/7va+/duMfvPTSS+6rX/2q/9iM/qsZlhdffFEDLC6+Gj4O5G/z+AHILz5wvJ97+tLf+c0vXn3vK5+9/J9/5E/C/x/Gyy//eVY6+psW/v8Fpxwsj2ONf5wAAAAASUVORK5CYII=", "dash": "data:image/png;base64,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", "heart": "data:image/png;base64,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", "star": "data:image/png;base64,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"};
function rpgIcon(n, s=16){ const u = RPG_ICONS[n]; return u ? `<img src="${u}" alt="" style="width:${s}px;height:${s}px;object-fit:contain;vertical-align:middle;filter:drop-shadow(0 1px 3px rgba(0,0,0,0.7))">` : ''; }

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

function escapeHtml(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
let clanLiveTimer = null;
function openClanModal(){
  if(!requireInternetConnection()) return;
  clearInterval(clanLiveTimer);
  clanLiveTimer = setInterval(() => {
    const m = document.getElementById('clanModal');
    if(!m || !m.classList.contains('show')){ clearInterval(clanLiveTimer); return; }
    const digitando = ['clanNameInput','clanInviteInput'].some(id => { const el = document.getElementById(id); return el && (el.value || el === document.activeElement); });
    refreshClanData(digitando);
  }, 6000);
  currentClanTab = 'myclan';
  document.querySelectorAll('#clanTabs .online-tab').forEach(b => b.classList.toggle('active', b.dataset.ctab === 'myclan'));
  document.querySelectorAll('.clan-tab-pane').forEach(p => p.classList.toggle('show', p.id === 'ctab-myclan'));
  openModal('clanModal');
  renderClanUI();
  refreshClanData();
}
function closeClanModal(){
  clearInterval(clanLiveTimer);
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
    let res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/state?playerId=' + encodeURIComponent(me.id) + '&today=' + encodeURIComponent(getTodayStr()), {}, 3500);
    if(res && res.ok){
      gotServer = true;
      let wasKicked = false;
      // Se o jogador já tinha um clã salvo mas o servidor reiniciou, restaura automaticamente sem cobrar novamente!
      if(!res.clan && save.clanId && save.clanName){
        const snap = getSavedClanSnapshot();
        if(snap){
          try{
            const restRes = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/restore', {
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
      const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/create', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/join', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/join-respond', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/invite', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/add', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/role', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/kick', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/respond', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/clan/leave', {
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
        <div class="clan-section-title" style="color:#fbbf24;font-size:15px;justify-content:center"><svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-4px;margin-right:4px"><path d="M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z" fill="#b45309" stroke="#fde047" stroke-width="1.600"/><path d="M12 7l1.500 3.200 3.500.400-2.600 2.400.700 3.500-3.100-1.800-3.100 1.800.700-3.500L7 10.600l3.500-.400z" fill="#fde047"/></svg> Loja Exclusiva do Clã</div>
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
          <div class="clan-section-title" style="color:#fbbf24;font-size:14px;margin-bottom:0"><svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-4px;margin-right:4px"><path d="M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z" fill="#b45309" stroke="#fde047" stroke-width="1.600"/><path d="M12 7l1.500 3.200 3.500.400-2.600 2.400.700 3.500-3.100-1.800-3.100 1.800.700-3.500L7 10.600l3.500-.400z" fill="#fde047"/></svg> Loja Exclusiva do Clã</div>
          <div style="font-size:12px;color:#fde047;font-weight:900">${(save.clanCoins || 0).toLocaleString('pt-BR')} Moedas</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:8px">${cardsHtml}</div>
      </div>`;
    }
  }
  bindClanVKBInputs();
}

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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/chat', {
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
  if(matchBtn){
    const eu = members.find(m => m.id === getPlayerUniqueId());
    matchBtn.textContent = (window.EpicosQueue?.mode() === '1v1') ? '⚔️ PAREAR 1X1' : (leaderId === getPlayerUniqueId()) ? (members.some(m => m.id !== leaderId && !m.ready) ? '⏳ Falta Pronto: ' + members.filter(m => m.id !== leaderId && !m.ready).map(m => m.name).join(', ') : '⚔️ Parear 3x3') : (eu && eu.ready ? '✅ Pronto! Aguardando líder' : '👍 Pronto');
  }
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
  try{ window.EpicosQueue && window.EpicosQueue.leave(); }catch(e){}
  if(!requireInternetConnection()) return;
  closeModal('onlineModal');
  openModal('arenaRoomModal');
  const me = getMyOnlineProfile();
  currentArenaRoom = { id: 'ARENA-' + Math.floor(1000 + Math.random()*9000), leaderId: me.id, status: 'waiting', members: [me] };
  arenaQueueCount = 0;
  renderArenaRoomUI();
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/create', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: me })
    }, 3000);
    if(res && res.ok && res.room){
      currentArenaRoom = res.room;
      renderArenaRoomUI();
    }
  } catch(e){}
  if(arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
  arenaRoomPollTimer = setInterval(pollArenaRoomState, 800);
}

async function pollArenaRoomState(){
  if(!currentArenaRoom || !document.getElementById('arenaRoomModal')?.classList.contains('show')) return;
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/room/' + encodeURIComponent(currentArenaRoom.id), {}, 2500);
    if(res && res.ok && res.room){
      currentArenaRoom = res.room;
      arenaQueueCount = res.queueCount || 0;
      renderArenaRoomUI();
      if(res.room.status === 'matched' && res.room.matchData && res.room.matchData.matchId !== state.lastArenaMatchData?.matchId){
        launchArena3v3Match(res.room.matchData, false);
      }
    }
  } catch(e){}
}

async function joinArenaRoomByCode(code){
  window.EpicosQueue?.set3v3();
  const cleanCode = String(code || '').trim().toUpperCase();
  if(!cleanCode){ toast('Digite o ID da sala (ex: ARENA-1234)', '#ff6b6b'); return; }
  const me = getMyOnlineProfile();
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/join', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: cleanCode, player: me })
    }, 3000);
    if(res && res.ok && res.room){
      currentArenaRoom = res.room;
      closeModal('onlineModal');
      openModal('arenaRoomModal');
      renderArenaRoomUI();
      if(arenaRoomPollTimer) clearInterval(arenaRoomPollTimer);
      arenaRoomPollTimer = setInterval(pollArenaRoomState, 800);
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
    await fetchJsonTimeout('/online/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: me.name, text: msg })
    }, 2500);
  } catch(e){}
  toast('📢 Convite enviado no Chat Global com ID ' + currentArenaRoom.id + '!', '#7ce8ff');
}

async function leaveArenaRoom(){
  try{ window.EpicosQueue && window.EpicosQueue.leave(); }catch(e){}
  if(arenaRoomPollTimer){ clearInterval(arenaRoomPollTimer); arenaRoomPollTimer = null; }
  if(currentArenaRoom){
    try {
      await fetchJsonTimeout(ARENA_API_URL + '/online/arena/leave', {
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
  let rCls = pick.cls === 'archer' ? 'archer' : 'warrior';
  if(teamSide === 'red' && save.cls === 'warrior' && !state.enemies.some(o => o.isBrawlHero && o.team === 'red' && o.rivalCls === 'warrior')) rCls = 'warrior';
  const rSkin = pick.equippedSkin || 'default';
  // Poder real do jogador (sem igualar poder artificialmente)
  const pwr = Math.max(1000, Number(pick.power) || 5000);
  const rv = createEnemy('orc', sx, sy, Math.max(1, pick.level || 1));
  rv.hp = Math.round(pwr * 3.8);
  rv.maxHp = rv.hp;
  rv.dmg = Math.round(Math.max(180, pwr * 0.22));
  rv.speed = rCls === 'archer' ? 195 : 210;
    rv.atkCd = 0.4;
    rv.shootCd = 0.5;
  rv.r = 23;
  rv.ranged = (rCls === 'archer' || rCls === 'mage');
  rv.isBrawlHero = true;
  rv.team = teamSide;
  rv.isAlly = (teamSide === 'blue');
  rv.rivalCls = rCls;
  rv.rivalSkin = rSkin;
  rv.rivalGender = (rCls === 'archer' || rCls === 'warrior') ? 'female' : 'male';
  rv.playerId = pick.id;
  rv.name = pick.name || 'Herói';
  rv.color = teamSide === 'blue' ? '#38bdf8' : '#ef4444';
  rv._spawnCfg = Object.assign({}, pick);
  state.enemies.push(rv);
}

async function cancelArena3v3Search(){
  if(!currentArenaRoom) return;
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/cancel', {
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
  if(currentArenaRoom && currentArenaRoom.leaderId !== me.id){
    if(!(currentArenaRoom.rematch && currentArenaRoom.rematch.ready)){
      try {
        const r = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/lobby-ready', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId: currentArenaRoom.id, playerId: me.id })
        }, 3000);
        if(r && r.ok){ currentArenaRoom = r.room; renderArenaRoomUI(); }
      } catch(e){ toast('Sem conexão.', '#ff6b6b'); }
    }
    return;
  }
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/matchmake', {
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
            arenaRoomPollTimer = setInterval(pollArenaRoomState, 800);
            toast(`🔍 Na fila (${arenaQueueCount}/6 jogadores)...`, '#7ce8ff');
        }
    } catch(e){
        if (members.length < 2 && window.arenaBots && typeof window.arenaBots.pickBots === 'function') {
            const needAllies = Math.max(0, 3 - members.length);
            const usedIds = members.map(m => m.id);
            const allyBots = window.arenaBots.pickBots(needAllies, me.power, usedIds);
            const redBots = window.arenaBots.pickBots(3, me.power, usedIds.concat(allyBots.map(b => b.id)));
            launchArena3v3Match({
                blueTeam: members.concat(allyBots),
                redTeam: redBots
            }, silent);
        } else {
            toast('Sem conexão com o servidor para parear jogadores reais.', '#ff6b6b');
        }
    }
}

function launchArena3v3Match(matchData, silent){
  if(matchData.matchId && window._arenaLaunch === matchData.matchId && Date.now() - window._arenaLaunchAt < 5000) return;
  window._arenaLaunch = matchData.matchId; window._arenaLaunchAt = Date.now();
  try{ window.EpicosQueue && window.EpicosQueue.leave(); }catch(e){}
  if(arenaRoomPollTimer){ clearInterval(arenaRoomPollTimer); arenaRoomPollTimer = null; }
  const me = getMyOnlineProfile();
  const blueTeam = Array.isArray(matchData.blueTeam) ? matchData.blueTeam : [];
  const redTeam = Array.isArray(matchData.redTeam) ? matchData.redTeam : [];
  const blueAllies = blueTeam.filter(m => m.id !== me.id).slice(0, 2);
  const redOpponents = redTeam.slice(0, 3);
  if(window.arenaBots && window.arenaBots.pickBots){
    const completa = (time, total) => {
      const falta = total - time.length;
      if(falta > 0) time.push(...window.arenaBots.pickBots(falta, me.power || 10000, [me.id].concat(blueAllies, redOpponents).map(x => x && x.id || x)));
    };
    completa(blueAllies, 2);
    completa(redOpponents, 3);
  }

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
    netBrawlStart(matchData);

    state.arenaRoomId = (currentArenaRoom && currentArenaRoom.id) || state.arenaRoomId || '';
    state.lastArenaMatchData = matchData;
    state.arenaGathering = false;
    state.arenaCountdown = 5.0;
    const totalMembers = Math.max(1, (currentArenaRoom && Array.isArray(currentArenaRoom.members) && currentArenaRoom.members.length) ? currentArenaRoom.members.length : 1);
    state.arenaGatherInfo = { active: 1, total: totalMembers };

    buildAbilities();
    updateHUD();
    Audio.startMusic();
    syncOnlineProfile();
    
    arenaGateStart(matchData);
    preaquecerArena();
    
  });
}

// prepara os efeitos 3D enquanto espera o PRONTO, para não travar no meio da luta
function preaquecerArena(){
  let n = 0;
  const t = setInterval(() => {
    if(++n > 24 || !state.gameStarted || state.mode !== 'brawl') return clearInterval(t);
    const r = archer3d.renderer, cam = archer3d.fpCamera || archer3d.camera;
    if(r && r.compileAsync && archer3d.scene && cam) r.compileAsync(archer3d.scene, cam).catch(() => {});
  }, 250);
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
        const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/ready', {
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
      const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/room/' + encodeURIComponent(roomId), {}, 2000);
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/rematch', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/arena/rematch', {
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
      await fetchJsonTimeout(ARENA_API_URL + '/online/arena/rematch', {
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
        r: 7, dmg, color: act.color || '#38bdf8', life: 1.3, foeArrow: true
      });
      Audio.sfx.shootMagic();
    } else {
      state.fx.push({ type: 'slash', x: rv.x + Math.cos(ang) * 42, y: rv.y + Math.sin(ang) * 42, ang, life: 0.2, maxLife: 0.2, color: '#38bdf8' });
      Audio.sfx.shoot();
      if(dist(rv, state.player) <= 105 && state.player.dashing <= 0){
        dealDamage(state.player, dmg, rv);
      }
    }
  } else if(act.type === 'skill' && act.id === 'wshield'){
    rv._escudoAte = performance.now() + 5000;
    if(wfxOk()) WFX.escudo(rv, 5);
  } else if(act.type === 'skill' && act.id === 'wpull'){
    const p = state.player;
    const pega = dist(rv, p) <= 270 && p.dashing <= 0 && !isWarriorImmune(p);
    if(wfxOk()) WFX.puxao(rv, pega ? [p] : [], 270);
    if(pega){ dealDamage(p, dmg * 1.4, rv); wPuxar(p, rv.x + Math.cos(ang) * 75, rv.y + Math.sin(ang) * 75); wLento(p); }
  } else if(act.type === 'skill' && act.id === 'wult'){
    const d = Number(act.d) || Math.min(280, dist(rv, state.player));
    const x = rv.x + Math.cos(ang) * d, y = rv.y + Math.sin(ang) * d;
    (state.foeZones || (state.foeZones = [])).push({ tipo:'sword', x, y, r:195, life:1.15, wait:1, dmg:dmg*1.45, owner:rv, cor:'#ff5252' });
    if(wfxOk()) WFX.ult(x, y, 195, 1);
  } else if(act.type === 'skill' && /trap|rain|meteor|wult|mfire/.test(act.id || '')){
    const d = Math.min(280, dist(rv, state.player));
    const x = rv.x + Math.cos(ang)*d, y = rv.y + Math.sin(ang)*d, r = /trap/.test(act.id) ? 100 : 180;
    (state.foeZones || (state.foeZones = [])).push({ tipo:'sword', x, y, r, life:1.1, wait:0.8, dmg:dmg*1.45, owner:rv, cor:'#ff5252' });
    state.fx.push({ type:'ring', x, y, life:0.8, maxLife:0.8, radius:r, color:'#ff5252' });
    try{ if(act.id === 'trap') spawn3DTrapVFX(x, y); else if(act.id === 'wult') spawn3DWUltSwordVFX(x, y); else spawn3DRainVFX(x, y); }catch(err){}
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
    state.arenaGathering = false;
    state.arenaCountdown = 5.0;
    state.arenaGatherInfo = { active: 1, total: 2 };
    state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
    const isLeft = (window._epicosTeam ? window._epicosTeam === 'blue' : String(me.id) < String(rival.id));
    state.player = createPlayer(save.cls);
    state.player.x = isLeft ? -650 : 650;
    state.player.y = 0;
    state.player.facing = isLeft ? 0 : Math.PI;
    state.camera.x = 0; state.camera.y = 0;
    const pwr = Math.max(5000, rival.power || 20000);
    const rv = createEnemy('orc', isLeft ? 650 : -650, 0, Math.max(10, rival.level || 10));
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
      if(!duelSyncActive || !state.gameStarted || state.mode !== 'duel' || state.gameOver || (window._epicosGate && window._epicosGate.matchId === state.duelMatchId)){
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
    fetchJsonTimeout(ARENA_API_URL + '/online/sync', {
      method:'POST', headers:{'Content-Type':'application/json', 'Authorization':'Bearer '+getSession()}, body: JSON.stringify(getMyOnlineProfile())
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
      acts.innerHTML = `<button type="button" class="btn-primary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();window.EpicosQueue.open1v1();">Novo Duelo ⚔️</button><button type="button" class="btn-secondary" onclick="closeModal('duelResultModal');returnToLobbyFromDeath();">Lobby</button>`;
    }
    openModal('duelResultModal');
  }, 3000);
}

runLoadingScreen('APRESENTA', CONFIG.splashDuration, () => { try { Audio.sfx.splash(); } catch(e){} splashDone(); }, { cls: 'all', includeSkillsAndMobs: true, maxWaitMs: 6000 });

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

// === MASMORRA EM GRUPO (3 JOGADORES • 20 ONDAS • NORMAL E ÉPICA) ===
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
function buyDungeonXpBoost(){ const _a=arguments,_t=this; if(!_simNao(()=>buyDungeonXpBoost.apply(_t,_a))) return;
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
      hp: Math.round(150000 * Math.pow(1.50, w - 1)),
      dmg: Math.round(1500 * Math.pow(1.54, w - 1)),
      speed: Math.round(235 + (w - 1) * 10),
      recPower: Math.round(20000 * Math.pow(1.30, w - 1)),
      xp: 20000,
      hpPctMelee: 0.28, hpPctProj: 0.24, hpPctDash: 0.48, hpPctBlast: 0.55
    };
  }
  return {
    hp: Math.round(40000 * Math.pow(1.18, w - 1)),
    dmg: Math.round(300 * Math.pow(1.14, w - 1)),
    speed: Math.round(175 + (w - 1) * 4),
    recPower: Math.round(4000 * Math.pow(1.12, w - 1)),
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
  document.getElementById('dungeonNextBtn')?.remove();
  state.dungeonWaiting = false;
  state.dungeonNextReady = 0;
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
  save.xp = (save.xp || 0) + Math.round(totalXp * 3);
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
      <canvas id="${canvasPrefix}_${idx}" width="160" height="140" style="width:108px;height:95px;display:block;margin:0 auto;transform:translateY(-6px)"></canvas>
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
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(30,41,59,0.9);border:1.5px solid ${isDungeonXpBoostActive()?'#4ade80':'rgba(251,191,36,0.5)'};border-radius:10px;padding:7px 10px">
        <div style="font-size:13.5px;line-height:1.35">
          <b style="color:${isDungeonXpBoostActive()?'#86efac':'#fbbf24'}">⚡ Bônus XP 200% na Masmorra</b><br>
          <span style="color:#cbd5e1">${isDungeonXpBoostActive()?'ATIVO hoje! Normal: 20k XP • Épica: 40k XP':'Dobra o XP dos baús hoje (Normal: 20k • Épica: 40k)'}</span>
        </div>
        ${isDungeonXpBoostActive()
          ? '<span style="font-size:13.5px;font-weight:900;color:#86efac;padding:6px 10px;border-radius:8px;background:rgba(22,163,74,0.25)">✅ ATIVO</span>'
          : '<button type="button" class="btn-primary" style="padding:7px 11px;font-size:13.5px;white-space:nowrap" onclick="buyDungeonXpBoost()">⚡ Ativar (500 💎)</button>'}
      </div>
      <div style="background:rgba(15,23,42,0.88);border:1.5px solid rgba(56,189,248,0.4);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <div style="font-family:'Cinzel','Exo 2',serif;font-size:13.5px;font-weight:900;color:#7ce8ff;letter-spacing:.6px">MASMORRA EM GRUPO (3P • 20 ONDAS)</div>
          <span style="font-size:10px;font-weight:800;color:${isDungeonDailyRewardAvailable()?'#86efac':'#fde68a'}">${isDungeonDailyRewardAvailable()?'🎁 Recompensa 1/1':'🤝 Modo Ajuda'}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${previewSlotsHtml}</div>
        <div style="display:flex;gap:6px">
          <button type="button" class="cfg-pill ${myDungeonDifficulty==='normal'?'active':''}" style="flex:1" onclick="setDungeonDifficulty('normal')">🛡️ Normal (100k+)</button>
          <button type="button" class="cfg-pill ${myDungeonDifficulty==='epic'?'active':''}" style="flex:1" onclick="setDungeonDifficulty('epic')">${save.dungeonNormalCleared?'🔥 Épica (Torre+)':'🔒 Épica'}</button>
        </div>
        <div style="font-size:10.5px;color:${myDungeonDifficulty==='epic'?'#fda4af':'#93c5fd'};font-weight:700">
          ${myDungeonDifficulty==='epic'
            ? `🔥 Épica • Onda 1: ${eSt.hp.toLocaleString('pt-BR')} HP • Baú Épico (~120 💎 + Pedras Raras)`
            : `🛡️ Normal • Onda 1: ${nSt.hp.toLocaleString('pt-BR')} HP • Baú Normal (~50 💎 + Pedras)`}
        </div>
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
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(30,41,59,0.75);border:1px solid ${isDungeonXpBoostActive()?'#4ade80':'rgba(251,191,36,0.45)'};border-radius:9px;padding:6px 9px">
        <span style="font-size:13.5px;font-weight:800;color:${isDungeonXpBoostActive()?'#86efac':'#fde68a'}">${isDungeonXpBoostActive()?'⚡ XP 200% ATIVO (20k/40k por baú)':'⚡ Ativar XP 200% nos baús hoje?'}</span>
        ${isDungeonXpBoostActive()
          ? '<span style="font-size:13.5px;font-weight:900;color:#86efac">✅ ATIVO</span>'
          : '<button type="button" class="btn-primary" style="padding:5px 9px;font-size:13.5px" onclick="buyDungeonXpBoost()">500 💎</button>'}
      </div>
    <div style="background:rgba(15,23,42,0.9);border:1.5px solid #38bdf8;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
        <div style="font-family:'Cinzel','Exo 2',serif;font-size:13px;font-weight:900;color:#7ce8ff">GRUPO: <span style="color:#fbbf24">${r.id}</span> (${count}/3)</div>
        <div style="display:flex;gap:4px">
          ${isLeader ? `
            <button type="button" class="cfg-pill ${r.difficulty==='normal'?'active':''}" style="padding:4px 8px;font-size:10.5px" onclick="setDungeonDifficulty('normal')">🛡️ Normal</button>
            <button type="button" class="cfg-pill ${r.difficulty==='epic'?'active':''}" style="padding:4px 8px;font-size:10.5px" onclick="setDungeonDifficulty('epic')">${save.dungeonNormalCleared?'🔥 Épica':'🔒 Épica'}</button>
          ` : `<span style="font-size:11px;font-weight:900;color:${r.difficulty==='epic'?'#fda4af':'#7ce8ff'}">${r.difficulty==='epic'?'🔥 Modo Épico':'🛡️ Modo Normal'}</span>`}
        </div>
      </div>
      <div style="padding:5px 8px;border-radius:8px;font-size:10.5px;font-weight:800;background:${isDungeonDailyRewardAvailable()?'rgba(22,163,74,0.2)':'rgba(217,119,6,0.2)'};color:${isDungeonDailyRewardAvailable()?'#86efac':'#fde68a'}">
        ${isDungeonDailyRewardAvailable() ? '🎁 Recompensa Diária: Disponível (Baús + 2× XP)' : '🤝 Modo Ajuda: Sem recompensas hoje (ajudando o grupo)'}
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${slotsHtml}</div>
      <div style="background:rgba(2,6,23,0.62);border:1px solid rgba(56,189,248,0.28);border-radius:10px;padding:7px 9px;display:flex;flex-direction:column;gap:5px">
        <div style="font-size:10.5px;font-weight:800;color:#7ce8ff">💬 Chat da Sala (só quem está no grupo vê)</div>
        <div id="dungeonRoomChatMsgs" style="height:110px;overflow-y:auto;font-size:11.5px;color:#e2e8f0;display:flex;flex-direction:column;gap:3px">${(r.chat && r.chat.length) ? r.chat.map(m => `<div><b style="color:#7ce8ff">${String(m.name||'Herói').replace(/</g,'&lt;')}:</b> ${String(m.text||'').replace(/</g,'&lt;')}</div>`).join('') : '<div style="color:#64748b;font-size:11px">Nenhuma mensagem no grupo ainda.</div>'}</div>
        <div style="display:flex;gap:6px;align-items:center">
          <input id="dungeonRoomChatInput" type="text" maxlength="200" placeholder="Conversar no grupo..." style="flex:1;padding:6px 9px;border-radius:8px;border:1px solid rgba(56,189,248,0.35);background:rgba(15,23,42,0.92);color:#fff;font-size:11.5px" onkeydown="if(event.key==='Enter')sendDungeonRoomChat()">
          <button type="button" class="btn-primary" style="padding:6px 11px;font-size:11px" onclick="sendDungeonRoomChat()">Enviar</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${count < 3 ? `<button type="button" class="btn-secondary" style="flex:1;padding:8px 10px;font-size:11.5px;border-color:#38bdf8;color:#7ce8ff" onclick="pairDungeonGroup()">🔍 Parear</button>` : ''}
        <button type="button" class="btn-secondary" style="flex:1;padding:8px 10px;font-size:11.5px" onclick="inviteDungeonInChat()">📢 Chat Global</button>
        <button type="button" class="btn-secondary" style="flex:1;padding:8px 10px;font-size:11.5px;border-color:#4ade80;color:#86efac" onclick="openFriendsToInvite('dungeon')">👥 Chamar Amigo</button>
        ${isLeader ? `<button type="button" class="btn-primary" style="flex:1;padding:8px 10px;font-size:11.5px" onclick="startDungeonGroup()">⚔️ Iniciar (${count}/3)</button>` : `<div style="flex:1;text-align:center;font-size:11px;color:#cbd5e1;align-self:center">Aguardando líder iniciar...</div>`}
        <button type="button" class="btn-secondary" style="padding:8px 10px;font-size:11.5px;border-color:#ef4444;color:#fca5a5" onclick="leaveDungeonRoom()">🚪 Sair</button>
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/chat', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/pair', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/create', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/join', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ roomId: code, player: getMyOnlineProfile() })
    }, 4000);
    if(res && res.ok && res.room){
      if(res.room.difficulty === 'epic' && !save.dungeonNormalCleared){
        myDungeonRoom = res.room;
        leaveDungeonRoom();
        toast('🔒 Sala Épica: vença antes os 20 pisos da Normal.', '#fbbf24');
        return;
      }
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
  if(diff === 'epic' && !save.dungeonNormalCleared){
    toast('🔒 Para liberar a Épica, vença os 20 pisos da Masmorra Normal.', '#fbbf24');
    return;
  }
  if(!myDungeonRoom){ myDungeonDifficulty = diff; renderDungeonLobby(); return; }
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/difficulty', {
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
    await fetchJsonTimeout('/online/chat', {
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
    fetch(ARENA_API_URL + '/online/dungeon/leave', {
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
      const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/room/' + encodeURIComponent(myDungeonRoom.id), {}, 3000);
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/start', {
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
  state.fx = (state.fx || []).filter(f => !String(f.type).startsWith('tower'));
  const st = getDungeonBossStats(diff, wave);
  const longe = clampToMap(560, 0, 46);
  const boss = createEnemy('boss', longe.x, longe.y, Math.max(25, wave * 12));
  boss.hp = st.hp;
  boss.maxHp = st.hp;
  boss.speed = st.speed * 0.68;
  boss.dmg = st.dmg;
  boss.r = 46;
  boss.ranged = false;
  boss.isTowerBoss = true;
  boss.isDungeonBoss = true;
  boss.towerFloor = diff === 'epic' ? (wave + 1) : Math.max(1, Math.floor(wave / 3));
  boss.skillCd = 5;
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
  state.arenaGathering = false;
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
      const res = await fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/ready', {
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
function showDungeonReady(res){
  let btn = document.getElementById('dungeonNextBtn');
  if(!res.waiting || state.player.hp <= 0){ btn?.remove(); return; }
  if(!btn){
    btn = document.createElement('button');
    btn.id = 'dungeonNextBtn';
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.style.cssText = 'position:fixed;left:50%;top:32%;transform:translateX(-50%);z-index:9999;width:auto;padding:12px 22px';
    btn.onpointerdown = () => { state.dungeonNextReady = state.dungeonWave; };
    document.body.appendChild(btn);
  }
  const eu = state.dungeonNextReady === Number(res.wave);
  btn.textContent = `${eu ? '✅ AGUARDANDO' : '⚔️ PRONTO'} • ONDA ${res.wave} (${res.readyCount}/${res.readyTotal})`;
}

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
  fetchJsonTimeout(ARENA_API_URL + '/online/dungeon/sync', {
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
      nextReady: state.dungeonNextReady === state.dungeonWave,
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
    for(const act of res.allyActions || []){
      if(act.type !== 'wfx' || !wfxOk()) continue;
      const al = state.enemies.find(en => en.isDungeonAlly && en.allyId === act.fromId);
      if(act.k === 'ult') WFX.ult(act.x, act.y, 195, 1);
      else if(al && act.k === 'shield') WFX.escudo(al, 3);
      else if(al && act.k === 'pull') WFX.puxao(al, [], 270);
    }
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
    state.dungeonWaiting = !!res.waiting;
    showDungeonReady(res);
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
  dungeonSyncTimer = setInterval(flushDungeonSync, 150);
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
  if(victory && state.dungeonDiff !== 'epic'){ save.dungeonNormalCleared = true; persist(); }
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


// === BOTÃO VOLTAR FIXO NO TOPO ESQUERDO DE TODOS OS MODAIS ===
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

// === SISTEMA DE AMIGOS & CONVITES EM TEMPO REAL (MENU PRINCIPAL, MASMORRA & 3V3) ===
let myFriendsCache = [];
let myFriendRequestsCache = [];
let pendingRoomInviteType = null;

async function fetchAndRenderFriends(){
  const listEl = document.getElementById('onlineFriendsList');
  if(listEl) listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:16px">Carregando amigos...</div>';
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/friends?playerId=' + encodeURIComponent(getPlayerUniqueId()), {}, 3500);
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/friends/respond', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/friends/messages?playerId=' + encodeURIComponent(getPlayerUniqueId()) + '&friendId=' + encodeURIComponent(friendId), {}, 3000);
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

function avisoAmigoOffline(){
  const painel = document.getElementById('friendDmPanel');
  if(!painel) return;
  let a = document.getElementById('dmOfflineAviso');
  if(!a){
    a = document.createElement('div');
    a.id = 'dmOfflineAviso';
    a.style.cssText = 'flex-shrink:0;padding:7px 10px;border-radius:9px;background:#7f1d1d;border:1px solid #f87171;color:#fff;font-size:12px;font-weight:800;text-align:center';
    painel.insertBefore(a, document.getElementById('friendDmMsgs').nextSibling);
  }
  a.textContent = '⚫ Amigo offline. Não é possível enviar mensagem.';
  a.style.display = 'block';
  clearTimeout(a._t); a._t = setTimeout(() => { a.style.display = 'none'; }, 4000);
}

async function sendFriendDm(){
  if(!_activeDmFriendId) return;
  try {
    const r = await fetchJsonTimeout(ARENA_API_URL + '/online/friends?playerId=' + encodeURIComponent(getPlayerUniqueId()), {}, 2500);
    if(r && r.ok) myFriendsCache = r.friends || [];
  } catch(e){}
  const fObj = (myFriendsCache || []).find(x => x.id === _activeDmFriendId);
  if(fObj && !fObj.online){
    avisoAmigoOffline();
    return;
  }
  const inp = document.getElementById('friendDmInput');
  if(!inp) return;
  const text = inp.value.trim();
  if(!text) return;
  inp.value = '';
  const me = getMyOnlineProfile();
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/friends/send', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/friends/add', {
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
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/friends/remove', {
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
  if(mode === 'arena3v3') window.EpicosQueue?.set3v3();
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
    await fetchJsonTimeout(ARENA_API_URL + '/online/invite/send', {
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
        arenaRoomPollTimer = setInterval(pollArenaRoomState, 800);
      }
    }
  } catch(e){ toast('Erro ao enviar convite.', '#ff6b6b'); }
}

let _globalInviteTimer = null;
let _dismissedInviteIds = new Set();
async function pollGlobalInvites(){
  if(!save || !save.cls || state.gameStarted) return;
  try {
    const res = await fetchJsonTimeout(ARENA_API_URL + '/online/invites?playerId=' + encodeURIComponent(getPlayerUniqueId()), {}, 2800);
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
    for(const inv of list) if(inv.type === 'dungeon'){ // convite da masmorra nova aparece dentro do mundo
      _dismissedInviteIds.add(inv.id); fetch(ARENA_API_URL + '/online/invite/dismiss', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ playerId: getPlayerUniqueId(), inviteId: inv.id }) }).catch(()=>{});
      if(String(inv.roomId).startsWith('FORJA-') && window.conviteForja) window.conviteForja(inv.fromName, inv.roomId.slice(6), 'amigo');
    }
    list.splice(0, list.length, ...list.filter(i => i.type !== 'dungeon'));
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
  fetch(ARENA_API_URL + '/online/invite/dismiss', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ playerId: getPlayerUniqueId(), inviteId })
  }).catch(()=>{});
}

async function acceptGlobalRoomInvite(inviteId, type, roomId){
  await dismissGlobalRoomInvite(inviteId);
  if(type === 'dungeon'){
    if(window.entrarForja) window.entrarForja(String(roomId).replace('FORJA-', ''));
  } else {
    closeModal('onlineModal');
    if(typeof joinArenaRoom === 'function') await joinArenaRoom(roomId);
    else if(typeof joinArenaRoomFromChat === 'function') await joinArenaRoomFromChat(roomId);
  }
}

if(!_globalInviteTimer){
  _globalInviteTimer = setInterval(() => { if (!document.hidden) pollGlobalInvites(); }, 3500);
  setTimeout(pollGlobalInvites, 1200);
}


// === SANTUÁRIO ONLINE (MINI MUNDO ABERTO • 5 ZONAS • 150 MONSTROS • 50/DIA) ===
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
  const _sancSlugs = {"green":"mob_guerreiro_sombrio","blue":"mob_atirador_arcano","orange":"boss_01_tita_obsidiana","purple":"boss_02_senhor_ossos","red":"boss_20_imperador_caos"};
  const _sancSlug = _sancSlugs[zone.id];
  if (_sancSlug) m.bossSpec = { slug: _sancSlug, name: zone.name || _sancSlug, walk: "stomp" };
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


// Ponte para o Mundo Aberto (usa os módulos MAIS RECENTES de Guerreiro/Arqueira, VFX e Online)
window.EPICOS_WORLD_API = {
  THREE,
  createController: createArcherMobileController,
  nivel: (l) => { if(l > (save.level || 1)){ save.level = l; persist(); } },
  vestir: (a) => { garantirClasse(); const c = save.cls, sk = save.equippedSkin || 'default', g = save.gender || 'female';
    if (c === 'mage') { a.setGender?.(g); a.applySkin?.({ ...getEffectiveSkin(c, sk, g), key: sk }); }
    else syncArcher3DAppearance(a, g, sk, save.equippedWing || null, c); },
  ouro: (n) => { save.gold += n; persist(); },
  bau: () => abrirBauForja(),
  fimArena: (ganhou) => { if(ganhou) save.duelWins = (save.duelWins || 0) + 1; persist(); scheduleOnlineRankSync(); },
  skinsBot: () => Object.keys(SKINS).filter(k => SKINS[k].cls === 'archer' && SKINS[k].price),
drop: (boss, lvl) => { const n = dropEquip({ isBoss:boss, lvl, x:0, y:0 }); if(n) persist(); return n; },
vestirDe: (a, p) => { if(p.c !== 'mage') syncArcher3DAppearance(a, p.g || 'female', p.sk || 'default', p.w || null, p.c); },
  stats: () => calcPlayerStats(save.cls),
  poder: () => calcPlayerPower(),
  createArcher: (typeof createArcher === 'function') ? createArcher : null,
  createArrow3DModel: (typeof createArrow3DModel === 'function') ? createArrow3DModel : null,
  createGreatSword3DModel: (typeof createGreatSword3DModel === 'function') ? createGreatSword3DModel : null,
  WFX: (typeof WFX !== 'undefined') ? WFX : null,
  getSave: () => (typeof save !== 'undefined' ? save : null),
  getWsUrl: () => window.EPICOS_WS_URL || 'wss://epicos-online.silvasan356.workers.dev',
  openShop: () => document.getElementById('shopBtn')?.click(),
  openEvents: () => document.getElementById('eventsBtn')?.click(),
  openFriends: () => (typeof openFriendsModal === 'function') && openFriendsModal(),
  openRanking: () => (typeof openClanModal === 'function') && openClanModal('ranking'),
};

function enterSanctuary(){
  if(!save.cls) return;
  if(window.MundoNovo){ window.MundoNovo.abrir(typeof save!=='undefined'?save:null); return; }
  clearBattle3DScene();
  closeModal('onlineModal');
  closeModal('modePicker');
  Audio.stopMusic();
  runLoadingScreen('ENTRANDO NO SANTUÁRIO...', 1000, () => {
    closeModal('modePicker');
    window._zoomMundo = 0.72; layout();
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
    window._zoomMundo = 1; layout();
    try { if(window.OnlineSync) window.OnlineSync.disconnect(); } catch(_) {}
    fetch('/online/sanctuary/leave', {
      method:'POST', headers:{'Content-Type':'application/json'},
      keepalive: true,
      body: JSON.stringify({ id: getPlayerUniqueId() + '_' + (save.cls || 'tank') })
    }).catch(()=>{});
  }
}

let _sanctuaryChatTs = 0;
function startSanctuarySync(){
  try {
    if (window.OnlineSync && window.EPICOS_WS_URL) {
      window._onlineGetState = () => ({ x: state.player.x, z: state.player.y, rot: state.player.angle || 0, hp: state.player.hp ?? 100, maxHp: state.player.maxHp, name: save.charName || save.playerName || 'Heroi', cls: save.cls || 'archer' });
      window.OnlineSync.connect(window.EPICOS_WS_URL, 'sanctuary', { id: getPlayerUniqueId(), name: save.charName || save.playerName || 'Heroi', cls: save.cls || 'archer' });
    }
  } catch(_) {}
  if(sanctuarySyncTimer){ clearTimeout(sanctuarySyncTimer); sanctuarySyncTimer = null; }
  _sanctuaryChatTs = 0;
  const doSync = () => {
    if(state.mode !== 'sanctuary' || !state.gameStarted) return;
    const tStart = Date.now();
    const p = state.player;
    fetchJsonTimeout('/online/sanctuary/sync', {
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
            const nx = Number(op.x) || 0;
            const ny = Number(op.y) || 0;
            if(old && typeof old._sx === 'number'){
              op._fromX = old._sx;
              op._fromY = old._sy;
              op._sx = old._sx;
              op._sy = old._sy;
              const gap = nowMs - (old._recvAt || nowMs);
              op._dur = Math.min(900, Math.max(180, gap || 260)); op._lastStepMs = old._lastStepMs || nowMs;
            } else {
              op._fromX = nx;
              op._fromY = ny;
              op._sx = nx;
              op._sy = ny;
              op._dur = 200;
            }
            op._toX = nx;
            op._toY = ny;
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
      const wait = Math.max(90, 140 - (Date.now() - tStart));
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
  if(hud) hud.classList.toggle('sanctuary-hidden', _sanctuaryChatHidden); if(body) body.style.setProperty('display', _sanctuaryChatHidden ? 'none' : 'flex', 'important');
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
    await fetchJsonTimeout('/online/chat', {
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
  const wx = typeof op._sx === 'number' ? op._sx : (op.x || 0);
  const wy = typeof op._sy === 'number' ? op._sy : (op.y || 0);
  const s = w2s(wx, wy);
  if(s.x < -140 || s.x > W + 140 || s.y < -140 || s.y > H + 140) return;
  const cls = op.cls || 'tank';
  const targetCls = (cls === 'tank' || cls === 'warrior') ? 'warrior' : (cls === 'mage' ? 'mage' : 'archer');
  const facing = Number(op.facing) || 0;
  const speed = Math.hypot(Number(op.vx) || 0, Number(op.vy) || 0);
  const stale = (Date.now() - (op._recvAt || 0)) > 260;
  const moving = !stale && speed > 8;
  ctx2d.save();
  ctx2d.fillStyle = 'rgba(0,0,0,0.48)';
  ctx2d.beginPath();
  ctx2d.ellipse(s.x, s.y + 18, 19, 7, 0, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.restore();
  let drew3d = false;
  if(typeof drawArcher3DPreview === 'function'){
    try {
      const modelSize = targetCls === 'mage' ? 62 : 72;
      drawArcher3DPreview(ctx2d, s.x, s.y - 4, modelSize, {
        cls: targetCls,
        gender: op.gender || 'male',
        skinKey: op.equippedSkin || 'default',
        wingKey: op.equippedWing || null,
        isMounted: !!op.equippedMount,
        yaw: Math.PI * 0.5 - facing,
        isMoving: moving
      });
      drew3d = true;
    } catch(_){}
  }
  ctx2d.save();
  if(!drew3d){
    ctx2d.fillStyle = cls === 'archer' ? '#22c55e' : (cls === 'mage' ? '#a855f7' : '#38bdf8');
    ctx2d.beginPath();
    ctx2d.arc(s.x, s.y - 4, 14, 0, Math.PI * 2);
    ctx2d.fill();
  }
  ctx2d.font = 'bold 11px system-ui';
  ctx2d.textAlign = 'center';
  ctx2d.fillStyle = '#0f172a';
  const label = (op.name || 'Herói') + ' Nv.' + (op.level || 1);
  const labelY = targetCls === 'mage' ? s.y - 34 : s.y - 38;
  ctx2d.fillText(label, s.x + 1, labelY + 1);
  ctx2d.fillStyle = '#7ce8ff';
  ctx2d.fillText(label, s.x, labelY);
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


// === MEDIDOR DE PING (MS) AO VIVO ===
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
    const res = await fetchJsonTimeout('/api/ping', {}, 3500);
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


// Expor funções globais para eventos inline e compatibilidade com <script type="module">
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
window.__wingsHook=true;setInterval(()=>{try{if(typeof state!=="undefined")window.state=state;if(typeof archer3d!=="undefined")window.archer3d=archer3d;}catch(_){}},250);

(function(){
  const st = document.createElement('style');
  st.id = 'hide-home-chat-style';
  st.textContent = '#onlineChatBox, #onlineChatPanel, .online-chat-box, [data-online-chat="home"] { display: none !important; }';
  document.head.appendChild(st);
})();




(function(){
  function applyForgeAndEquipVisuals(){
    const forge = document.getElementById('forgeModal');
    if (forge) {
      forge.querySelectorAll('button').forEach(btn => {
        const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
        if (/^(Vermelho|Branco|Amarelo|Roxo|Verde|Laranja)$/i.test(txt)) {
          btn.style.display = 'none';
        }
      });
    }
    const cls = (typeof save !== 'undefined' && save && save.cls) || 'tank';
    const slots = ['weapon','armor','ornament','helmet','necklace','ring'];
    const left = document.querySelectorAll('#equipLeft > *');
    const right = document.querySelectorAll('#equipRight > *');
    const eq = (typeof save !== 'undefined' && save && save.equipment) || {};
    slots.slice(0, 3).forEach((sl, i) => {
      if (left[i] && eq[sl] && typeof buildTierClassEquipSVG === 'function') {
        left[i].innerHTML = buildTierClassEquipSVG(sl, cls, eq[sl].bracketId, 34);
      }
    });
    slots.slice(3, 6).forEach((sl, i) => {
      if (right[i] && eq[sl] && typeof buildTierClassEquipSVG === 'function') {
        right[i].innerHTML = buildTierClassEquipSVG(sl, cls, eq[sl].bracketId, 34);
      }
    });
    const inv = document.getElementById('invList');
    if (inv && typeof save !== 'undefined' && save && Array.isArray(save.inventory) && typeof buildTierClassEquipSVG === 'function') {
      const items = gruposMochila().map(g => g[0]);
      Array.from(inv.querySelectorAll('.inv-item')).forEach((card, i) => {
        const it = items[i];
        if (!it) return;
        card.innerHTML = buildTierClassEquipSVG(it.slot, cls, it.bracketId, 32);
      });
    }
  }
  setInterval(applyForgeAndEquipVisuals, 320);
})();



(function(){
  function hasButterflyWing(){
    if(typeof save === 'undefined' || !save) return false;
    return !!(
      save.firstRechargeClaimed ||
      save.equippedWing === 'hell_glb' ||
      (Array.isArray(save.ownedWings) && save.ownedWings.includes('hell_glb')) ||
      (Array.isArray(save.wings) && save.wings.includes('hell_glb')) ||
      (save.unlockedWings && save.unlockedWings['hell_glb'])
    );
  }

  function syncButterflyAndFirstRecharge(){
    const owned = hasButterflyWing();
    const shop = document.getElementById('shopModal');
    let capturedMediaHtml = window._butterflyShopMediaHtml || '';
    if(shop){
      shop.querySelectorAll('.shop-card, .event-card, .wing-card, [class*="card"]').forEach(card => {
        const txt = card.textContent || '';
        if(/^\s*Asas Infernais\b/i.test(txt.trim()) && txt.length < 260){
          const media = card.querySelector('img, canvas, svg');
          if(media && !capturedMediaHtml){
            if(media.tagName === 'IMG' && media.src){
              capturedMediaHtml = '<img src="' + media.src + '" alt="Asa de Borboleta" style="width:92px;height:92px;object-fit:contain;display:block;margin:0 auto;transform:translateY(-6px);">';
            } else if(media.tagName === 'CANVAS'){
              try {
                const url = media.toDataURL();
                if(url && url.length > 64){
                  capturedMediaHtml = '<img src="' + url + '" alt="Asa de Borboleta" style="width:92px;height:92px;object-fit:contain;display:block;margin:0 auto;transform:translateY(-6px);">';
                }
              } catch(_){}
            } else {
              capturedMediaHtml = media.outerHTML;
            }
            window._butterflyShopMediaHtml = capturedMediaHtml;
          }
          if(!owned){
            card.style.setProperty('display', 'none', 'important');
          } else {
            card.style.removeProperty('display');
          }
        }
      });
    }

    const modal = document.getElementById('firstRechargeModal');
    if(modal){
      const box = document.getElementById('frSkinPreview');
      if(box && box.getAttribute('data-bf-ready') !== (capturedMediaHtml ? 'img' : 'svg')){
        box.style.cssText = 'display:flex;align-items:center;justify-content:center;min-height:108px;padding:8px;';
        if(capturedMediaHtml){
          box.innerHTML = capturedMediaHtml;
          box.setAttribute('data-bf-ready', 'img');
        } else if(typeof wingSprite === 'function'){
          box.innerHTML = "<img src=\"" + (window._butterflyThumbUrl || '') + "\" data-bf-photo=\"1\" alt=\"Asa de Borboleta\" style=\"width:92px;height:92px;object-fit:contain;border-radius:10px;display:block\" onerror=\"this.onerror=null;this.src='data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fw3.org%22%20viewBox%3D%220%200%20120%20120%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22bg%22%20cx%3D%2250%25%22%20cy%3D%2250%25%22%20r%3D%2255%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%233a0a28%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2309030c%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22wl%22%20x1%3D%220%25%22%20y1%3D%220%25%22%20x2%3D%22100%25%22%20y2%3D%22100%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23ff3ea5%22%2F%3E%3Cstop%20offset%3D%2235%25%22%20stop-color%3D%22%23f5d0fe%22%2F%3E%3Cstop%20offset%3D%2268%25%22%20stop-color%3D%22%237dd3fc%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2338bdf8%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22wr%22%20x1%3D%22100%25%22%20y1%3D%220%25%22%20x2%3D%220%25%22%20y2%3D%22100%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23ff3ea5%22%2F%3E%3Cstop%20offset%3D%2235%25%22%20stop-color%3D%22%23f5d0fe%22%2F%3E%3Cstop%20offset%3D%2268%25%22%20stop-color%3D%22%237dd3fc%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2338bdf8%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20rx%3D%2214%22%20fill%3D%22url(%23bg)%22%2F%3E%3Cpath%20d%3D%22M58%2056%20C42%2022%2C12%2012%2C11%2033%20C9%2052%2C32%2062%2C56%2061%20Z%22%20fill%3D%22url(%23wl)%22%20stroke%3D%22%23ffe4f5%22%20stroke-width%3D%221.3%22%2F%3E%3Cpath%20d%3D%22M57%2063%20C35%2066%2C18%2082%2C28%2096%20C38%20106%2C54%2088%2C58%2067%20Z%22%20fill%3D%22url(%23wl)%22%20stroke%3D%22%23ffe4f5%22%20stroke-width%3D%221.2%22%2F%3E%3Cpath%20d%3D%22M62%2056%20C78%2022%2C108%2012%2C109%2033%20C111%2052%2C88%2062%2C64%2061%20Z%22%20fill%3D%22url(%23wr)%22%20stroke%3D%22%23ffe4f5%22%20stroke-width%3D%221.3%22%2F%3E%3Cpath%20d%3D%22M63%2063%20C85%2066%2C102%2082%2C92%2096%20C82%20106%2C66%2088%2C62%2067%20Z%22%20fill%3D%22url(%23wr)%22%20stroke%3D%22%23ffe4f5%22%20stroke-width%3D%221.2%22%2F%3E%3Cellipse%20cx%3D%2260%22%20cy%3D%2261%22%20rx%3D%223%22%20ry%3D%2215%22%20fill%3D%22%23e0f2fe%22%2F%3E%3C%2Fsvg%3E'\">";
          box.setAttribute('data-bf-ready', 'svg');
        }
      }
      if(!modal.querySelector('[onclick*="FirstRecharge"], [onclick*="firstRecharge"], .fr-buy-btn') && typeof buyFirstRecharge === 'function'){
        const act = modal.querySelector('.action-row');
        if(act){
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn-primary fr-buy-btn';
          b.textContent = 'Comprar';
          b.onclick = () => buyFirstRecharge();
          act.insertBefore(b, act.firstChild);
        }
      }
    }
  }
  setInterval(syncButterflyAndFirstRecharge, 250);
})();

(function(){
  if (window._lobbyAnimWatch) return;
  window._lobbyAnimWatch = setInterval(() => {
    const mp = document.getElementById('modePicker');
    if (mp && mp.classList.contains('show') && !lobbyAnimId && typeof startLobbyHeroAnim === 'function') {
      startLobbyHeroAnim();
    }
  }, 500);
})();

window.buyDiamondPack = buyDiamondPack;
window.buyFirstRecharge = buyFirstRecharge;


function updateCampaign3DHud() {
  let cv = document.getElementById('campaign3DOverlay');
  const active = typeof state !== 'undefined' && state.gameStarted && state.mode === 'campaign' && typeof archer3d === 'object' && archer3d && archer3d.fpCamera && typeof world2Dto3D === 'function';
  if (!active) {
    if (cv) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); cv.style.display = 'none'; }
    return;
  }
  if (!cv) {
    cv = document.createElement('canvas');
    cv.id = 'campaign3DOverlay';
    cv.style.cssText = 'position:fixed;left:50%;top:50%;transform-origin:center center;pointer-events:none;z-index:18';
    document.body.appendChild(cv);
  }
  cv.style.display = 'block';
  const girar = window.innerHeight > window.innerWidth;
  const w = girar ? window.innerHeight : window.innerWidth, h = girar ? window.innerWidth : window.innerHeight;
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.style.transform = 'translate(-50%,-50%)' + (girar ? ' rotate(90deg)' : '');
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const cam = archer3d.fpCamera, v = new THREE.Vector3();
  const project = (wx, wy, wz) => {
    v.set(wx, wy, wz).project(cam);
    return (v.z <= 0 || v.z >= 0.998) ? null : { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  };

  if (!archer3d._mobHitTrack) archer3d._mobHitTrack = new WeakMap();
  const now = performance.now(), items = [];
  for (const e of (state.enemies || [])) {
    if (!e || e.hp <= 0) continue;
    let rec = archer3d._mobHitTrack.get(e);
    if (!rec) { rec = { lastHp: e.hp, hitAt: 0, dmg: 0 }; archer3d._mobHitTrack.set(e, rec); }
    else if (e.hp < rec.lastHp - 0.5) { rec.dmg = Math.round(rec.lastHp - e.hp); rec.hitAt = now; rec.lastHp = e.hp; }
    else rec.lastHp = e.hp;

    const p3 = world2Dto3D(e.x, e.y);
    if (!p3) continue;
    const headY = e.isBoss ? 2.45 : 1.48;
    const dist = Math.hypot(p3.wx - cam.position.x, headY - cam.position.y, p3.wz - cam.position.z);
    const hitElapsed = now - rec.hitAt;
    const damaged = e.hp < (e.maxHp || e.hp) * 0.999 || (rec.hitAt > 0 && hitElapsed < 1500);
    if ((!e.isBoss && dist > 28) || (!damaged && !e.isBoss && dist > 13)) continue;
    const sp = project(p3.wx, headY, p3.wz);
    if (sp && sp.x > 10 && sp.x < w - 10 && sp.y > 10 && sp.y < h - 10) items.push({ e, rec, dist, sp, hitElapsed });
  }

  items.sort((a, b) => (a.e.isBoss !== b.e.isBoss ? (a.e.isBoss ? -1 : 1) : a.dist - b.dist));
  for (const { e, rec, dist, sp, hitElapsed } of items.slice(0, 10)) {
    const sc = Math.max(0.55, Math.min(1.05, 11 / Math.max(5.5, dist)));
    const isHit = rec.hitAt > 0 && hitElapsed < 220;
    const bw = Math.round((e.isBoss ? 88 : 46) * sc), bh = Math.max(4, Math.round((e.isBoss ? 8 : 5) * sc));
    const bx = Math.round(sp.x - bw * 0.5), by = Math.round(sp.y);
    ctx.fillStyle = isHit ? 'rgba(255,255,255,0.92)' : 'rgba(9,12,20,0.82)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = isHit ? '#fef08a' : (e.isBoss ? '#f97316' : '#ef4444');
    ctx.fillRect(bx, by, Math.round(bw * Math.max(0, Math.min(1, e.hp / (e.maxHp || e.hp || 1)))), bh);
    if (rec.hitAt > 0 && hitElapsed < 780 && rec.dmg > 0) {
      const t = hitElapsed / 780;
      ctx.save(); ctx.globalAlpha = 1 - t;
      ctx.font = 'bold ' + Math.round((e.isBoss ? 17 : 13) * sc) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText('-' + rec.dmg, sp.x, by - 6 - t * 24);
      ctx.fillStyle = '#fde047';
      ctx.fillText('-' + rec.dmg, sp.x, by - 6 - t * 24);
      ctx.restore();
    }
  }
}
if (!window._campaignHudGuard) {
  window._campaignHudGuard = setInterval(() => {
    const cv = document.getElementById('campaign3DOverlay');
    if (cv && !(typeof state !== 'undefined' && state.gameStarted && state.mode === 'campaign') && cv.style.display !== 'none') {
      cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      cv.style.display = 'none';
    }
  }, 150);
}


function updateCampaignEnemySkills3D() {
  if (typeof archer3d !== 'object' || !archer3d || !archer3d.scene) return;
  if (!archer3d._enemyProjGroup) {
    archer3d._enemyProjGroup = new THREE.Group();
    archer3d._enemyProjGroup.name = 'campaign_enemy_skills_3d';
    archer3d._enemyProjPool = [];
    archer3d.scene.add(archer3d._enemyProjGroup);
  }
  const grp = archer3d._enemyProjGroup;
  const pool = archer3d._enemyProjPool;
  const active = typeof state !== 'undefined' && state.gameStarted && state.mode === 'campaign' && typeof world2Dto3D === 'function';
  if (!active) {
    grp.visible = false;
    return;
  }
  grp.visible = true;
  const list = Array.isArray(state.enemyProjectiles) ? state.enemyProjectiles : [];
  let used = 0;
  for (let i = 0; i < list.length && used < 48; i++) {
    const pr = list[i];
    if (!pr || typeof pr.x !== 'number' || typeof pr.y !== 'number') continue;
    const p3 = world2Dto3D(pr.x, pr.y);
    if (!p3) continue;
    let item = pool[used];
    if (!item) {
      const g = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), coreMat);
      const auraMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false });
      const aura = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 10), auraMat);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.56, 16), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.82;
      g.add(core, aura, ring);
      grp.add(g);
      item = { g, core, coreMat, aura, auraMat, ringMat };
      pool.push(item);
    }
    const isMagic = pr.isMagic || pr.magic || pr.type === 'mage' || pr.type === 'magic' || pr.color === '#38bdf8' || pr.color === '#a855f7' || (pr.r && pr.r >= 10);
    item.coreMat.color.setHex(isMagic ? 0x67e8f9 : 0xfb923c);
    item.auraMat.color.setHex(isMagic ? 0xa855f7 : 0xef4444);
    item.ringMat.color.setHex(isMagic ? 0x38bdf8 : 0xf43f5e);
    const sc = pr.r ? Math.max(0.75, Math.min(2.2, pr.r / 12)) : (isMagic ? 1.2 : 0.95);
    item.g.scale.setScalar(sc);
    item.g.position.set(p3.wx, 0.98, p3.wz);
    item.g.visible = true;
    used++;
  }
  for (let i = used; i < pool.length; i++) pool[i].g.visible = false;
}


/* __epicosTransitionWrapped */
(function(){
  const names = [
    "startPhase",
    "startTowerFloor",
    "startDailyBoss",
    "returnToLobby",
    "returnToLobbyFromDeath",
    "exitBattleToLobby",
    "returnToLobbyFromDailyBoss"
  ];
  let inTransition = false;
  function install(){
    names.forEach(function(fnName){
      const orig = window[fnName];
      if (typeof orig !== "function" || orig._epicosWrapped) return;
      const wrapped = function(){
        const args = arguments;
        const ctx = this;
        if (inTransition || typeof window.showEpicosTransition !== "function") {
          return orig.apply(ctx, args);
        }
        inTransition = true;
        window.showEpicosTransition(5000, function(){
          try { orig.apply(ctx, args); } finally {
            setTimeout(function(){ inTransition = false; }, 250);
          }
        });
      };
      wrapped._epicosWrapped = true;
      window[fnName] = wrapped;
    });
  }
  install();
  setTimeout(install, 400);
})();


window._onEpicosMatched = (m) => {
  try {
    if (!m || m.mode !== '1v1') return;
    const me = getMyOnlineProfile();
    const other = (m.players || []).find(pl => pl && pl.id !== me.id) || (m.players || [])[0] || {};
    const rival = { id: other.id || 'rival', name: other.name || 'Oponente', cls: other.cls || 'archer', level: other.level || 10, power: other.power || 20000 };
    if (typeof closeModal === 'function') closeModal('arenaRoomModal');
    window._epicosTeam = m.team || 'blue';
    window._epicosRivalReady = false;
    if (window._epicosNewGate) window._epicosNewGate(m.room, false);
    startOnlineDuel(rival, m.room);
    if (window.OnlineSync && window.EPICOS_WS_URL) {
      window._onlineGetState = () => ({ x: state.player.x, z: state.player.y, rot: state.player.facing || 0, hp: state.player.hp ?? 100, maxHp: state.player.maxHp, name: me.name || 'Heroi', cls: save.cls || 'archer' });
      window.OnlineSync.connect(window.EPICOS_WS_URL, m.room, { id: me.id, name: me.name || 'Heroi', cls: save.cls || 'archer' }, (evType, msg) => {
        if (window._epicosGateEvent) window._epicosGateEvent(evType, msg);
        if (state.mode !== 'duel') return;
        if (evType === 'leave') {
          if (state.transitioning) return;
          state.gameOver = true;
          try { window.OnlineSync.disconnect(); } catch(_) {}
          alert('Oponente saiu da batalha!');
          if (typeof returnToLobbyFromDeath === 'function') returnToLobbyFromDeath();
        } else if (evType === 'hit' && msg && state.player && !state.gameOver) {
          const d = Math.max(1, Number(msg.dmg) || 0);
          state.player.hp = Math.max(0, (state.player.hp || 0) - d);
          state.player.hitFlash = 0.22;
          if (state.player.hp <= 0) state.gameOver = true;
        } else if (evType === 'act' && msg && msg.a) { const rv = state.enemies.find(e => e && e.isDuelRival); if (rv && !(state.arenaCountdown > 0)) applyRemoteDuelAction(rv, msg.a); } else if (false && msg && Array.isArray(state.enemyProjectiles)) {
          state.enemyProjectiles.push({ x: msg.x || 0, y: msg.y || 0, vx: Math.cos(msg.ang || 0) * 420, vy: Math.sin(msg.ang || 0) * 420, r: 12, dmg: 0, color: msg.color || '#f43f5e', life: 1.4 });
        }
      });
    }
  } catch (e) { console.error(e); }
};


window.addFriendById = addFriendById;

/* === 3v3 EM TEMPO REAL (cada aparelho manda o que é seu) === */
let netB = null;
function netBrawlStart(md){
  netBrawlStop();
  const me = getPlayerUniqueId();
  const blue = md.blueTeam || [], red = md.redTeam || [];
  const isBot = id => String(id).startsWith('BOT-');
  const humans = blue.concat(red).filter(m => !isBot(m.id)).map(m => m.id);
  if(!md.matchId || humans.length < 2) return;
  const host = humans.map(String).sort()[0];
  const low = t => t.map(m => String(m.id)).sort()[0] || '';
  const n = netB = { me, mirror: red.some(m => !isBot(m.id)) && low(blue) > low(red), ents: new Map(), seen: {}, start: performance.now(), ws: null, timer: null };
  for(const e of state.enemies){
    if(!e.isBrawlHero) continue;
    const owner = isBot(e.playerId) ? host : e.playerId;
    n.ents.set(e.playerId, e);
    e.netOwner = owner;
    e.netRemote = owner !== me;
    e._netHp = e.hp;
  }
  const url = ARENA_API_URL.replace(/^http/, 'ws') + '/?room=match_' + encodeURIComponent(md.matchId) + '&id=' + encodeURIComponent(me);
  try { n.ws = new WebSocket(url); n.ws.onmessage = ev => netBrawlReceive(ev.data); } catch(e){}
  n.timer = setInterval(netBrawlSend, 80);
}
function netBrawlStop(){
  if(!netB) return;
  clearInterval(netB.timer);
  try { netB.ws.close(); } catch(e){}
  netB = null;
}
function netBrawlPost(msg){
  if(netB && netB.ws && netB.ws.readyState === 1) netB.ws.send(JSON.stringify(msg));
}
const netX = x => netB.mirror ? -x : x;
const netA = a => netB.mirror ? Math.PI - a : a;
function netBrawlSend(){
  const n = netB;
  if(!n) return;
  const mine = [];
  const pack = (id, e) => mine.push({ id, x: netX(e.x), y: e.y, f: netA(e.facing || 0), h: Math.max(0, e.hp / Math.max(1, e.maxHp)), a: e.atkAnim || 0, w: e.walkAnim || 0, by: e._netBy || '' });
  if(state.player) pack(n.me, state.player);
  for(const [id, e] of n.ents) if(e.netOwner === n.me) pack(id, e);
  const shots = [];
  const take = (pr, shooter) => {
    if(pr._netSent || pr.netVisual) return;
    pr._netSent = true;
    shots.push({ o: shooter, x: netX(pr.x), y: pr.y, vx: netX(pr.vx), vy: pr.vy, r: pr.r, life: pr.life, c: pr.color, arrow: !!pr.isArrow });
  };
  for(const pr of state.projectiles) take(pr, n.me);
  for(const pr of state.enemyProjectiles) if(pr.owner && !pr.owner.netRemote) take(pr, pr.owner.playerId);
  netBrawlPost({ t: 's', e: mine, p: shots });
  if(!state.gameStarted || state.mode !== 'brawl') netBrawlStop();
}
function netBrawlReport(e){
  const drop = e._netHp - e.hp;
  if(drop > 0) netBrawlPost({ t: 'hit', to: e.playerId, frac: drop / e.maxHp, stun: e.stun || 0 });
  e.hp = e._netHp; e.stun = 0;
}
function netBrawlReceive(raw){
  const n = netB;
  if(!n) return;
  let m; try { m = JSON.parse(raw); } catch(e){ return; }
  n.seen[m.id] = performance.now();
  if(m.t === 'hit'){
    const own = m.to === n.me ? state.player : n.ents.get(m.to);
    if(!own || own.hp <= 0 || (own !== state.player && own.netOwner !== n.me) || own.dashing > 0) return;
    if(own.buffs && own.buffs.warriorShield > 0) return;
    const dmg = m.frac * own.maxHp;
    own.hp -= dmg; own.hitFlash = 0.15; own._netBy = m.id;
    if(m.stun > 0) own.stun = Math.max(own.stun || 0, m.stun);
    damageNum(own.x, own.y - 30, Math.round(dmg), '#ff4444');
    if(own.hp <= 0){
      if(own === state.player) playerDeath();
      else killEntity(own, { name: 'Rival' });
    }
    return;
  }
  if(m.t === 'rdy'){ if(arenaGate) arenaGate.ok.add(String(m.id)); return; }
  if(m.t === 'fx'){
    const c = n.ents.get(m.o), p = state.player;
    if(!c || !wfxOk()) return;
    const x = netX(m.x), y = m.y;
    if(m.k === 'shield'){ c._escudoAte = performance.now() + 3000; WFX.escudo(c, 3); }
    else if(m.k === 'ult') WFX.ult(x, y, 195, 1);
    else if(m.k === 'pull'){
      const meus = [p, ...[...n.ents.values()].filter(e => e.netOwner === n.me)];
      const alvos = meus.filter(u => u && u.hp > 0 && (u === p ? 'blue' : (u.team || 'red')) !== (c.team || 'red')
        && Math.hypot(u.x - x, u.y - y) <= 270 && u.dashing <= 0 && !isWarriorImmune(u) && !(u._escudoAte > performance.now()));
      WFX.puxao(c, alvos, 270);
      const dx = p.x - x, dy = p.y - y;
      alvos.forEach(u => { const a = u === p ? Math.atan2(dy, dx) : Math.atan2(u.y - y, u.x - x); wPuxar(u, x + Math.cos(a) * 75, y + Math.sin(a) * 75); wLento(u); });
    }
    return;
  }
  if(m.t !== 's') return;
  for(const s of m.e || []){
    const e = n.ents.get(s.id);
    if(!e || !e.netRemote || e.netOwner !== m.id || e._netDead) continue;
    netBrawlReport(e);
    e._tx = netX(s.x); e._ty = s.y; e.facing = netA(s.f); e.atkAnim = s.a; e.walkAnim = s.w;
    e.hp = e._netHp = s.h * e.maxHp;
    if(s.h <= 0){
      e._netDead = true; e.netRemote = false;
      killEntity(e, s.by === n.me ? null : { name: 'Aliado' });
    }
  }
  for(const s of m.p || []){
    const owner = n.ents.get(s.o);
    if(!owner) continue;
    const vx = netX(s.vx);
    state.enemyProjectiles.push({ x: netX(s.x), y: s.y, vx, vy: s.vy, ang: Math.atan2(s.vy, vx), r: s.r, life: s.life,
      dmg: 0, color: s.c, isArrow: s.arrow, isBrawlProj: true, netVisual: true, owner, team: owner.team });
  }
}
function netBrawlAfterUpdate(){
  const n = netB;
  if(!n || state.mode !== 'brawl') return;
  const now = performance.now();
  if(state.arenaGathering || state.arenaCountdown > 0) n.start = now;
  for(const e of n.ents.values()){
    if(!e.netRemote) continue;
    if(now - Math.max(n.seen[e.netOwner] || 0, n.start) > 6000){ e.netRemote = false; e.netOwner = n.me; continue; }
    netBrawlReport(e);
    if(e._tx !== undefined){ e.x += (e._tx - e.x) * 0.3; e.y += (e._ty - e.y) * 0.3; }
    if(!state.enemies.includes(e)) state.enemies.push(e);
  }
}

let arenaGate = null;
function arenaGateStart(md){
  if(arenaGate) arenaGate.end();
  const me = String(getPlayerUniqueId());
  const humans = (md.blueTeam || []).concat(md.redTeam || []).map(m => String(m.id)).filter(id => !id.startsWith('BOT-'));
  if(!humans.includes(me)) humans.push(me);
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:0;right:0;bottom:8%;z-index:2147482000;display:flex;justify-content:center';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'PRONTO';
  btn.style.cssText = 'padding:12px 44px;font-size:18px;font-weight:900;border-radius:12px;border:2px solid #bbf7d0;background:#22c55e;color:#052e16';
  box.appendChild(btn);
  (document.getElementById('game') || document.body).appendChild(box);
  const a = arenaGate = { ok: new Set(), mine: false, t0: Date.now(), goAt: 0 };
  state.arenaGathering = true;
  a.end = () => { clearInterval(a.timer); box.remove(); if(arenaGate === a) arenaGate = null; };
  btn.onclick = () => { a.mine = true; a.ok.add(me); };
  a.timer = setInterval(() => {
    if(!state.gameStarted || state.mode !== 'brawl') return a.end();
    if(a.mine) netBrawlPost({ t: 'rdy' });
    if(a.goAt){ if(Date.now() - a.goAt > 5000) a.end(); return; }
    const n = humans.filter(id => a.ok.has(id)).length;
    btn.textContent = (a.mine ? 'PRONTO ✔ ' : 'PRONTO ') + n + '/' + humans.length;
    if(n === humans.length || Date.now() - a.t0 > 40000){
      a.goAt = Date.now(); state.arenaGathering = false; state.arenaCountdown = 3; box.remove();
    }
  }, 200);
}

window.getEquippedSkin = () => save.equippedSkin;

// __AUTO_WORLD_OPEN__
(function(){
  const go = () => {
    if (!save.cls) { setTimeout(go, 500); return; } // sem personagem nao entra no mundo
    const mw = document.getElementById('modeWelcome');
    if (mw) mw.style.display = 'none';
    if (window.MundoNovo && typeof enterSanctuary === 'function') {
      enterSanctuary();
    } else {
      setTimeout(go, 250);
    }
  };
  if (document.readyState === 'complete') setTimeout(go, 400);
  else window.addEventListener('load', () => setTimeout(go, 400), { once: true });
})();

;(()=>{
  if(!document.querySelector('link[href*="tema.css"]')){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = './tema.css?v=2'; document.head.appendChild(l); }
  const s = document.createElement('style'); s.textContent = '#forgeModal .gf-pick{display:flex;gap:6px;overflow-x:auto;padding:4px}#forgeModal .gf-cols{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px}#forgeModal .gf-col{background:linear-gradient(160deg,#24365c,#141d33);border:1px solid #f0c75e;border-radius:12px;padding:8px;color:#fff;font-size:12px}#forgeModal .gf-stats{font-size:10px;color:#ffe9a8;margin:3px 0 6px}#forgeModal .gf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:6px}#forgeModal .gf-item,#forgeModal .gf-gem{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:58px;padding:4px;border-radius:10px;border:1.5px solid #5b76a8;background:#1b2845;color:#fff;font-size:9px}#forgeModal .gf-item{flex:0 0 60px}#forgeModal .gf-item img,#forgeModal .gf-item svg{width:30px;height:30px;object-fit:contain}#forgeModal .gf-item.on,#forgeModal .gf-gem.on{border-color:#ffd54f;box-shadow:0 0 10px #ffd54f99}#equipModal #invList>[data-qtd]{position:relative}#equipModal #invList>[data-qtd]::after{content:attr(data-qtd);position:absolute;right:2px;bottom:1px;padding:0 4px;border-radius:6px;background:#000c;color:#ffe9a8;font:900 11px/14px sans-serif!important}#epicos-skin-preview-box{display:none!important}'; document.head.appendChild(s);
})();

;(()=>{
  const svg = s => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">' + s + '</svg>') + '")';
  const letra = (t, cor, borda) => svg('<text x="3" y="19" font-family="Arial" font-weight="900" font-size="' + (t.length > 2 ? 17 : 20) + '" fill="' + cor + '" stroke="' + borda + '" stroke-width="3.5" paint-order="stroke">' + t + '</text>');
  const fagulhas = (n, cor) => svg(Array.from({length:n}, (_, i) => {
    const x = 6 + (i * 23) % 49, d = (1.2 + (i % 4) * 0.35).toFixed(2), a = ' dur="' + d + 's" begin="-' + (i * 0.37).toFixed(2) + 's" repeatCount="indefinite"/>';
    return '<path d="M0 -4L1.3 -1.3L4 0L1.3 1.3L0 4L-1.3 1.3L-4 0L-1.3 -1.3Z" fill="' + cor + '" transform="translate(' + x + ' 50)"><animateTransform attributeName="transform" type="translate" values="' + x + ' 56;' + (x + 3) + ' 6"' + a + '<animate attributeName="opacity" values="0;1;0"' + a + '</path>';
  }).join(''));
  let css = 'img.rk{border-radius:9px;background-repeat:no-repeat;background-position:0 0;background-size:100% 100%}';
  const R = [['C','C','#3ddc6f',0,0],['B','B','#38a8ff',.35,0],['A','A','#b060ff',.55,0],['Ap','A+','#c77dff',.7,0],['S','S','#ffd23a',.8,4],['SS','SS','#ff8b2b',.9,7],['SSS','SSS','#ff3b4f',1,11]];
  for(const [id, t, cor, forca, n] of R){
    const camadas = [letra(t, t === 'A+' ? '#b060ff' : cor, t === 'A+' ? '#fff' : '#000')];
    camadas.push('var(--foto,none)');
    if(n) camadas.push(fagulhas(n, n > 8 ? '#fff2a8' : '#fff'));
    if(forca) camadas.push('radial-gradient(circle,' + cor + Math.round(forca * 220).toString(16).padStart(2, '0') + ' 0,' + cor + '33 45%,transparent 72%)');
    css += 'img.rk-' + id + '{background-image:' + camadas.join(',') + '}';
    if(forca >= .7) css += 'img.rk-' + id + '{box-shadow:inset 0 0 0 1.5px ' + cor + ',inset 0 0 10px ' + cor + '}';
    if(n) css += 'img.rk-' + id + '{animation:rkp' + id + ' 1.4s ease-in-out infinite alternate}@keyframes rkp' + id + '{to{box-shadow:inset 0 0 0 2px #fff,inset 0 0 18px ' + cor + '}}';
  }
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const porFoto = i => { if(i.tagName !== 'IMG' || !i.classList.contains('rk')) return; i.style.setProperty('--foto', 'url("' + i.src.replace(/"/g, '%22') + '")'); i.style.objectPosition = '-999px 0'; };
  document.addEventListener('load', e => porFoto(e.target), true);
  document.querySelectorAll('img.rk').forEach(i => i.complete && porFoto(i));
  const pct = v => (v >= 1 ? +v.toFixed(1) : +v.toFixed(3)).toString().replace('.', ',') + '%';
  window.abrirDrops = () => {
    document.getElementById('dropBox')?.remove();
    const cls = save.cls || 'archer', d = document.createElement('div');
    d.id = 'dropBox';
    d.style.cssText = 'position:fixed;inset:0;z-index:1000002;overflow:auto;background:#0b1020f2;color:#fff;padding:12px;text-align:center;font:12px sans-serif;touch-action:pan-y';
    d.innerHTML = '<button type="button" style="padding:8px 22px;font-weight:900;border-radius:9px">Fechar</button><h3 style="margin:8px">O que os monstros podem dropar</h3>'
      + Object.keys(RANKS).map((b, i) => '<div style="margin:8px auto;max-width:520px;border:1px solid ' + getBracketVisual(b).color + ';border-radius:10px;padding:6px"><b style="color:' + getBracketVisual(b).color + '">Rank ' + RANKS[b] + ' • ' + getBracketById(b).name + '</b><div style="display:flex;justify-content:center;gap:4px;flex-wrap:wrap;margin:4px 0">'
      + ALL_SLOTS.map(s => buildTierClassEquipSVG(s, cls, b, 56)).join('') + '</div>Se cair equipamento: monstro ' + pct(DROP_RANK.common[i]) + ' • chefe ' + pct(DROP_RANK.boss[i]) + '</div>').join('');
    d.querySelector('button').onclick = () => d.remove();
    document.body.appendChild(d);
  };
})();

;/* eqDoll */
(function(){
var st=document.createElement('style');
st.textContent='#equipModal .paperdoll,.eqDoll{display:flex!important;align-items:center;justify-content:space-between;gap:4px!important;padding:8px!important;border:2px solid #e8c15a;border-radius:18px;background:radial-gradient(circle at 50% 40%,#4a66ad,#1a2444 75%)!important}#equipModal #charCenter,.eqMid{flex:1;min-width:0!important;min-height:0!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;text-align:center}.eqIdle{display:block;margin:0 auto;width:138px;height:180px;max-width:100%;object-fit:contain}.eqName{font:700 11px sans-serif;color:#f4d98a;opacity:.85}.eqDoll{margin:8px 0}.eqDoll .slot-col{pointer-events:none;display:flex;flex-direction:column;gap:6px}.profile-modal-box{max-height:92vh;overflow-y:auto}';
document.head.appendChild(st);
var CV='<canvas class="eqIdle" width="260" height="340"></canvas>';
function draw(cv){
 var cls=save.cls||'tank';if(!is3DHeroClass(cls))return;
 var o=window.__eqOff||(window.__eqOff=document.createElement('canvas'));o.width=600;o.height=700;
 var q=o.getContext('2d',{willReadFrequently:true}),old=window._usingLobbyPreview;window._usingLobbyPreview=true;
 try{drawArcher3DPreview(q,300,400,320,{cls:cls,gender:save.gender||'female',skinKey:save.equippedSkin||'default',wingKey:save.equippedWing||null,isMounted:!!getActiveMount(),yaw:.18})}catch(e){}
 window._usingLobbyPreview=old;
 var key=save.equippedSkin+'|'+save.equippedWing;if(cv._k!==key){cv._k=key;cv._b=null;cv._n=0}
 if(!cv._b||cv._n++%10===0){var d=q.getImageData(0,0,600,700).data,b=cv._b||[600,700,0,0];
  for(var y=0;y<700;y+=4)for(var x=0;x<600;x+=4)if(d[(y*600+x)*4+3]>120){b=[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)]}
  if(b[2]>b[0])cv._b=b}
 var r=cv._b;if(!r)return;
 if(cv.width!==440){cv.width=440;cv.height=600}
 var c=cv.getContext('2d'),w=r[2]-r[0]+8,h=r[3]-r[1]+8,k=Math.min(440/w,600/h);
 c.clearRect(0,0,440,600);c.drawImage(o,r[0]-4,r[1]-4,w,h,(440-w*k)/2,600-h*k,w*k,h*k);
}
function label(){var d=document.createElement('div');d.className='eqName';d.textContent=(save.charName||save.playerName||'Herói')+' • Lv '+save.level;return d}
window.__eqDoll=1;
setInterval(function(){
 var c=document.getElementById('charCenter'),p=c&&c.querySelector('.char-portrait');
 if(!p||p.dataset.ok)return;p.dataset.ok=1;
 if(p&&is3DHeroClass(save.cls||'tank')){p.innerHTML=CV;draw(p.firstChild)}
 if(p){Array.from(c.children).forEach(function(e){if(e!==p)e.style.display='none'});c.appendChild(label())}
 var inv=document.getElementById('invList');
 if(inv)Array.from(inv.children).forEach(function(e){if(e.textContent.trim().endsWith('x0'))e.style.display='none'});
},200);
var open=false;
setInterval(function(){
 var m=document.getElementById('myProfileModal');if(!m)return;
 var vis=m.getClientRects().length>0&&getComputedStyle(m).visibility!=='hidden';
 if(vis&&!open){
  var top=m.querySelector('.profile-compact-top');if(!top)return;
  var old=m.querySelector('.eqDoll');if(old)old.remove();
  var d=document.createElement('div');d.className='eqDoll';
  d.innerHTML='<div class="slot-col"></div><div class="eqMid">'+CV+'</div><div class="slot-col"></div>';
  LEFT_SLOTS.forEach(function(s){d.firstChild.appendChild(eqMini(s))});
  RIGHT_SLOTS.forEach(function(s){d.lastChild.appendChild(eqMini(s))});
  d.children[1].appendChild(label());top.after(d);
 }
 open=vis;
},300);
var last=0;
(function loop(t){
 if(t-last>50){last=t;document.querySelectorAll('canvas.eqIdle').forEach(function(cv){if(cv.getClientRects().length)draw(cv)})}
 requestAnimationFrame(loop);
})(0);
})();

function eqPic(it,n){try{const _ib=it.bracketId || (typeof getBracketForLevel === 'function' ? getBracketForLevel(it.levelMin || 1).id : 'b1');return buildTierClassEquipSVG(it.slot,save.cls||'tank',_ib,n)}catch(e){return equipSprite(it.slot,it.tier||'white',null,it.bracketIdx)}}
function eqStar(el,it){const n=it&&it.stars||0;if(!el)return;let b=el.querySelector(':scope>.eqSt');if(b&&+b.dataset.n===n)return;if(b)b.remove();if(!n)return;b=document.createElement('span');b.className='eqSt';b.dataset.n=n;b.style.cssText='display:flex;flex-direction:column;align-items:center;flex:none;pointer-events:none';const z=n>3?9:11;const u="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#e07b00"/></linearGradient></defs><path d="M12 1.500l3.100 6.600 7.100.9-5.200 5 1.300 7.100L12 17.600l-6.300 3.500 1.300-7.100-5.200-5 7.100-.9z" fill="url(#g)" stroke="#7a3f00" stroke-width="1.300" stroke-linejoin="round"/></svg>');for(let i=0;i<n;i++){const s=document.createElement('i');s.style.cssText='display:block;width:'+z+'px;height:'+z+'px;background:url("'+u+'") center/contain no-repeat;filter:drop-shadow(0 0 2px #ffb300)';b.appendChild(s)}el.appendChild(b)}
function eqMini(sl){const d=document.createElement('div'),it=save.equipment[sl];d.style.cssText='width:48px;height:48px;border-radius:10px;border:2px solid #3f6b46;background:#14241a;display:flex;align-items:center;justify-content:center;position:relative';if(it){d.innerHTML=eqPic(Object.assign({slot:sl},it),40);eqStar(d,it)}return d}

;/* eqBig */
(function(){
var st=document.createElement('style');
var D=['#equipModal .paperdoll','.profile-modal-box .eqDoll'];
function r(s,c){return D.map(function(d){return s.split(',').map(function(x){return d+x}).join(',')}).join(',')+'{'+c+'}'}
st.textContent=r('','position:relative!important;align-items:stretch!important;justify-content:space-between!important;padding:8px 5%!important;border-color:#a67be0!important;background:radial-gradient(circle at 50% 45%,#6b478f,#1b0d2b 78%)!important')
+r(' .slot-col','flex:0 0 auto!important;width:auto!important;justify-content:space-evenly!important;gap:6px!important;z-index:2')
+r(' #charCenter, .eqMid, .char-portrait','position:static!important;transform:none!important;filter:none!important;width:auto!important;height:auto!important;flex:0 0 0!important')
+r(' .eqIdle','position:absolute!important;left:50%!important;top:2px!important;transform:translateX(-50%)!important;width:60%!important;height:calc(100% - 20px)!important;max-width:none!important;max-height:none!important;object-fit:contain!important;object-position:bottom;pointer-events:none;z-index:1')
+r(' .eqName','position:absolute;left:0;right:0;bottom:3px;white-space:nowrap;text-align:center;z-index:2')
+'.profile-modal-box .eqDoll{height:260px}';
document.head.appendChild(st);
function fix(){
 [['equipLeft',LEFT_SLOTS],['equipRight',RIGHT_SLOTS]].forEach(function(p){
  var col=document.getElementById(p[0]);if(!col)return;
  Array.from(col.children).forEach(function(el,i){eqStar(el,save.equipment[p[1][i]])});
 });
 document.querySelectorAll('#equipModal *').forEach(function(e){
  if(!e.children.length&&e.textContent.trim()==='x0'){var c=e.closest('.inv-item')||e.parentElement;if(c.style.display!=='none')c.style.display='none'}
 });
}
var m=document.getElementById('equipModal');
if(m)new MutationObserver(fix).observe(m,{childList:true,subtree:true});
setInterval(fix,500);
})();

;/* eqLargo */
(function(){var s=document.createElement('style');s.textContent='#equipModal #equipLeft>*,#equipModal #equipRight>*,.profile-modal-box .eqDoll .slot-col>*{width:64px!important;min-width:64px!important;padding-right:13px!important;box-sizing:border-box!important}';document.head.appendChild(s)})();

function premioArco(){
  const slot=LEFT_SLOTS[0], t=SHOP_CATALOG.find(i=>i.bracketId==='b40'&&i.slot===slot);
  if(!t){ toast('Arco A+ nao encontrado no catalogo','#ff6b6b'); return; }
  save.inventory.push({id:'fr_'+slot+'_'+Date.now(), name:t.name, slot, tier:t.tier, bracketId:t.bracketId, bracketIdx:t.bracketIdx,
    bracketLabel:t.bracketLabel, bracketName:t.bracketName, itemLevel:Math.max(1,save.level||1), stars:0,
    price:{white:1+t.bracketIdx,green:0,yellow:0,red:0}, stats:Object.assign({},t.stats), sockets:{atk:0,def:0,hp:0,spd:0}});
}

;/* eqAjuste */
(function(){var s=document.createElement('style');
s.textContent='#equipModal #equipLeft>*,#equipModal #equipRight>*,.profile-modal-box .eqDoll .slot-col>*{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:2px!important;padding:0!important}#equipModal .paperdoll .eqIdle,.profile-modal-box .eqDoll .eqIdle{top:18px!important;height:calc(100% - 50px)!important}';
document.head.appendChild(s);
setInterval(function(){document.querySelectorAll('#equipModal [data-qtd="x0"]').forEach(function(e){e.style.setProperty('display','none','important')})},300);
})();

function itemA(slot){ return SHOP_CATALOG.find(i=>i.bracketId==='b40'&&i.slot===slot); }
function premioEquip(slot){
  const t=itemA(slot); if(!t) return;
  save.inventory.push({id:'ck_'+slot+'_'+Date.now(), name:t.name, slot, tier:t.tier, bracketId:t.bracketId, bracketIdx:t.bracketIdx,
    bracketLabel:t.bracketLabel, bracketName:t.bracketName, itemLevel:Math.max(1,save.level||1), stars:0,
    price:{white:1+t.bracketIdx,green:0,yellow:0,red:0}, stats:Object.assign({},t.stats), sockets:{atk:0,def:0,hp:0,spd:0}});
}
function escolherPremio(){
  const f=document.createElement('div');
  f.style.cssText='position:fixed;inset:0;z-index:2147483200;background:rgba(0,0,0,.85);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#ffd740;font:800 15px sans-serif';
  f.innerHTML='<div>Escolha seu equipamento A+</div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:340px"></div>';
  f.onclick=ev=>{ if(ev.target===f) f.remove(); };
  for(const slot of ALL_SLOTS){
    const t=itemA(slot); if(!t) continue;
    const b=document.createElement('button');
    b.style.cssText='width:100px;padding:8px;border-radius:12px;border:2px solid #c084fc;background:#1e1233;color:#fff;font:700 11px sans-serif';
    b.innerHTML='<div style="width:56px;height:56px;margin:auto">'+eqPic(Object.assign({},t,{slot}),56)+'</div>'+SLOT_INFO[slot].name;
    b.onclick=()=>{ f.remove(); claimCheckin(6, slot); };
    f.lastChild.appendChild(b);
  }
  document.body.appendChild(f);
}

;/* selos */
(function(){
function premios(lista,selos,ouro){lista.forEach(function(ev,i){var n=selos(ev,i),o=ouro(ev,i);ev.desc='🔶 '+n+' Selos Épicos • '+o.toLocaleString('pt-BR')+' Ouro';ev.give=function(){save.selos=(save.selos||0)+n;save.gold+=o}})}
premios(KILL_EVENTS,function(e,i){return [20,35,50,70,100][i]||100},function(e,i){return [200,300,400,600,800][i]||800});
premios(RECHARGE_EVENTS,function(e,i){return [40,100,220,450,900][i]||900},function(e,i){return [300,500,700,900,1000][i]||1000});
premios(CONSUME_EVENTS,function(e){return Math.round(e.goal/100)},function(e,i){return Math.min(1000,300+100*i)});
premios(LEVEL_EVENTS,function(e,i){return 10+10*i},function(e,i){return Math.min(1000,200+100*i)});
premios(POWER_EVENTS,function(e,i){return 20+20*i},function(e,i){return Math.min(1000,300+100*i)});
var st=document.createElement('style');
st.textContent='#eventsModal{text-align:center}#eventsModal .tabs{justify-content:center!important;flex-wrap:wrap}#eventsModal .tab-pane,#eventsModal .event-list{width:100%!important;max-width:720px!important;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box}#eventsModal .event-card{width:100%!important;box-sizing:border-box;margin-left:auto!important;margin-right:auto!important;text-align:left}.tr{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:8px 0;padding:10px 12px;border:1px solid #c9a25a;border-radius:12px;background:#14201a;color:#fff;font:700 12px sans-serif;text-align:left}.tr button{padding:8px 12px;border-radius:9px;border:1px solid #e8c15a;background:#5a3b08;color:#ffe9a8;font:800 12px sans-serif}.tr button:disabled{opacity:.4}';
document.head.appendChild(st);
var modal=document.getElementById('eventsModal'),tabs=modal&&modal.querySelector('.tabs'),kills=document.getElementById('etab-kills');
if(!tabs||!kills)return;
var tab=document.createElement('div');tab.className='tab';tab.dataset.etab='troca';tab.textContent='🔶 Trocas';
var pane=document.createElement('div');pane.className='tab-pane';pane.id='etab-troca';
tabs.appendChild(tab);kills.parentNode.appendChild(pane);
tab.onclick=function(){switchEventTab('troca');pinta()};
function pagar(c,dar){if(!_simNao(()=>pagar(c,dar)))return;if((save.selos||0)<c){toast('Selos insuficientes','#ff6b6b');return}save.selos-=c;dar();persist();updateHUD();pinta();toast('Troca realizada!','#ffd740')}
function darEquip(slot,br){var t=SHOP_CATALOG.find(function(i){return i.bracketId===br&&i.slot===slot});save.inventory.push({id:'tr_'+slot+'_'+Date.now(),name:t.name,slot:slot,tier:t.tier,bracketId:t.bracketId,bracketIdx:t.bracketIdx,bracketLabel:t.bracketLabel,bracketName:t.bracketName,itemLevel:Math.max(1,save.level||1),stars:0,price:{white:1+t.bracketIdx,green:0,yellow:0,red:0},stats:Object.assign({},t.stats),sockets:{atk:0,def:0,hp:0,spd:0}})}
function escolher(titulo,ops){
 var f=document.createElement('div');f.style.cssText='position:fixed;inset:0;z-index:2147483200;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#ffd740;font:800 15px sans-serif';
 f.innerHTML='<div></div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:340px"></div><small style="color:#aaa">Toque fora para cancelar</small>';
 f.firstChild.textContent=titulo;f.onclick=function(e){if(e.target===f)f.remove()};
 ops.forEach(function(o){var b=document.createElement('button');b.style.cssText='width:100px;padding:8px;border-radius:12px;border:2px solid #e8c15a;background:#1e1233;color:#fff;font:700 11px sans-serif';b.innerHTML=o.html;b.onclick=function(){f.remove();o.ok()};f.children[1].appendChild(b)});
 document.body.appendChild(f);
}
function pinta(){
 var tem=save.selos||0;pane.innerHTML='<div style="color:#ffb13b;font:900 15px sans-serif;margin-bottom:6px">🔶 Seus Selos Épicos: '+tem+'</div>';
 var BAU='<svg viewBox="0 0 64 64"><path d="M8 28V22C8 12 18 8 32 8s24 4 24 14v6z" fill="#a8641f" stroke="#ffd23f" stroke-width="3"/><rect x="8" y="28" width="48" height="26" rx="3" fill="#7a4312" stroke="#ffd23f" stroke-width="3"/><path d="M32 23l9 10-9 12-9-12z" fill="#4be3ff" stroke="#fff" stroke-width="2"/></svg>';
 function linha(pic,cor,nome,sub,c,abrir){var d=document.createElement('div');d.className='tr';d.style.borderColor=cor;d.innerHTML='<div class="trI" style="border-color:'+cor+';box-shadow:0 0 10px '+cor+'">'+pic+'</div><span style="flex:1">'+nome+'<small style="display:block;opacity:.7;font-weight:400">'+sub+'</small></span><button>🔶 '+c+'</button>';var bt=d.lastChild;bt.disabled=tem<c;bt.onclick=abrir;pane.appendChild(d)}
 linha(BAU,'#4be3ff','Baú de Gema','Escolha a gema: 2 unidades Nv1',30,function(){escolher('Baú de Gema: escolha',['atk','def','hp','spd'].map(function(t){return {html:'<div class="trI" style="margin:0 auto 4px;border:0">'+attrGemSVG(t,48)+'</div>'+ATTR_GEMS[t].name+' x2',ok:function(){pagar(30,function(){addAttrGem(t,1,2)})}}}))});
 [['A','b30',150,'#b56bff'],['A+','b40',350,'#ff5fd2'],['S','b50',1000,'#ffd23f']].forEach(function(x){
  var itens=ALL_SLOTS.map(function(s){var t=SHOP_CATALOG.find(function(i){return i.bracketId===x[1]&&i.slot===s});return t&&{s:s,pic:eqPic(Object.assign({},t,{slot:s}),56)}}).filter(Boolean);
  if(!itens.length)return;
  linha(itens[0].pic,x[3],'Equipamento '+x[0]+(x[0]==='S'?' (lendário)':''),'Escolha a peça',x[2],function(){escolher('Equipamento '+x[0],itens.map(function(it){return {html:'<div class="trI" style="margin:0 auto 4px;border-color:'+x[3]+'">'+it.pic+'</div>'+SLOT_INFO[it.s].name,ok:function(){pagar(x[2],function(){darEquip(it.s,x[1])})}}}))});
 });
}
})();
;(function(){var s=document.createElement('style');s.id='trCss';s.textContent='.trI{width:60px;height:60px;flex:none;display:flex;align-items:center;justify-content:center;border:2px solid transparent;border-radius:12px;background:#0d1426;overflow:hidden}.trI svg,.trI img{width:52px!important;height:52px!important;object-fit:contain}';document.head.appendChild(s)})();

// abates do mapa aberto contam no evento semanal
window.contarAbate=function(){
  ensureWeeklyEvent();
  save.weeklyKills=(save.weeklyKills||0)+1;
  persist();
};

window.openRankingModal = openRankingModal; window.openFriendsModal = openFriendsModal;

window.getMeuId = getPlayerUniqueId; window.addFriendById = addFriendById;
window.verPerfil = async id => { try { await refreshOnlineData(); } catch(e){} openPlayerProfile(id); const x = document.getElementById('playerProfileModal'); if(x){ document.body.appendChild(x); x.style.zIndex = 1000005; } };

window.getMeuId = getPlayerUniqueId; window.svgItem = buildTierClassEquipSVG;
window.api2 = (rota, corpo) => fetch(ARENA_API_URL + '/online/' + rota, { method: corpo ? 'POST' : 'GET', headers: { 'Content-Type':'application/json', 'Authorization':'Bearer ' + getSession() }, body: corpo ? JSON.stringify(corpo) : undefined }).then(r => r.json());

function _simNao(f){
  if(window._ok) return true;
  if(document.getElementById('simnao')) return false;
  const d=document.createElement('div'); d.id='simnao';
  d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#000c;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#ffd54f;font:700 20px serif';
  for(const ev of ['pointerdown','touchstart']) d.addEventListener(ev,e=>e.stopPropagation());
  d.innerHTML='<div>Confirmar esta compra?</div><div style="display:flex;gap:16px"><div id="sn_s" style="padding:12px 34px;border-radius:10px;background:#1f7a3a;color:#fff">Sim</div><div id="sn_n" style="padding:12px 34px;border-radius:10px;background:#8a2424;color:#fff">N\u00E3o</div></div>';
  document.body.appendChild(d);
  d.querySelector('#sn_n').onclick=()=>d.remove();
  d.querySelector('#sn_s').onclick=()=>{ d.remove(); window._ok=1; try{ f(); } finally{ window._ok=0; } };
  return false;
}

