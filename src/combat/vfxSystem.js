import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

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

  if (typeof save !== 'undefined' && save && save.cls === 'mage') {
    attach3DFireballToProjectile(pr);
    return;
  }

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

export {
  SKILL_GLB_FILES,
  activeSkillVFX3D,
  spawnSkillVFX3D,
  updateSkillVFX3D,
  build3DArrowGroup,
  getVfxGlowTex,
  getVfxRuneTex,
  spawn3DSparks,
  spawn3DVisualArrow,
  spawn3DMuzzleBurst,
  spawn3DTrapVFX,
  spawn3DRainVFX,
  spawn3DImpactVFX,
  removeProjectile3DMesh,
  attach3DArrowToProjectile,
  spawnSimple3DCirclePulse,
  attach3DFireballToProjectile,
  triggerArcher3DAttack,
  spawn3DFallingSwordVFX
};
