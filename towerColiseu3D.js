window.updateTowerColiseu3D = function (ctx, shakeX, shakeY, dt, deps) {
  const THREE = deps?.THREE || window.THREE;
  const GLTFLoader = deps?.GLTFLoader || THREE?.GLTFLoader;
  const w2d = deps?.world2Dto3D || window.world2Dto3D;
  if (!ctx || !ctx.scene || !THREE || typeof state === 'undefined') return;
  const inTower = state.mode === 'tower';

  const makeWarmEnvTex = () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g2 = c.getContext('2d');
    const grad = g2.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#2a2233');
    grad.addColorStop(0.38, '#9b6b43');
    grad.addColorStop(0.52, '#ffd399');
    grad.addColorStop(0.68, '#7a5230');
    grad.addColorStop(1.0, '#24170e');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, 256, 128);
    const sunSpot = g2.createRadialGradient(180, 42, 2, 180, 42, 34);
    sunSpot.addColorStop(0, 'rgba(255,244,214,1)');
    sunSpot.addColorStop(1, 'rgba(255,190,110,0)');
    g2.fillStyle = sunSpot;
    g2.fillRect(0, 0, 256, 128);
    const rimSpot = g2.createRadialGradient(64, 58, 2, 64, 58, 30);
    rimSpot.addColorStop(0, 'rgba(255,120,40,0.9)');
    rimSpot.addColorStop(1, 'rgba(255,90,20,0)');
    g2.fillStyle = rimSpot;
    g2.fillRect(0, 0, 256, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  if (inTower && !ctx.towerEnvGroup && !ctx.towerEnvLoading && typeof GLTFLoader === 'function') {
    ctx.towerEnvLoading = true;
    const g = new THREE.Group();
    g.visible = false;
    ctx.scene.add(g);
    ctx.towerEnvGroup = g;
    ctx.towerBossActions = {};
    ctx.towerBossCurrent = null;
    ctx.towerBossCurName = '';
    ctx.towerBossAnimLock = 0;
    ctx.towerBossActionCd = 2.2;
    ctx.towerHiddenFloor = [];
    ctx.towerEnvTex = makeWarmEnvTex();

    const sun = new THREE.DirectionalLight(0xffe0b2, 2.6);
    sun.position.set(28, 54, -24);
    const hemi = new THREE.HemisphereLight(0xffe8c6, 0x8f663e, 1.45);
    const rim = new THREE.DirectionalLight(0xff6d1f, 1.55);
    rim.position.set(-28, 20, 28);
    const bL = new THREE.PointLight(0xff842b, 2.1, 32, 1.4);
    bL.position.set(-14, 4.2, -9);
    const bR = new THREE.PointLight(0xff842b, 2.1, 32, 1.4);
    bR.position.set(14, 4.2, 9);
    g.add(sun, hemi, rim, bL, bR);
    ctx.towerBraziers = [bL, bR];

    const dustCount = 140;
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 2 + Math.random() * 24;
      dPos[i * 3] = Math.cos(ang) * rad;
      dPos[i * 3 + 1] = 0.4 + Math.random() * 7.5;
      dPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dMat = new THREE.PointsMaterial({ color: 0xffcf87, size: 0.22, transparent: true, opacity: 0.72, depthWrite: false });
    const dust = new THREE.Points(dGeo, dMat);
    dust.frustumCulled = false;
    g.add(dust);
    ctx.towerDust = dust;

    const loadBuf = async (paths) => {
      for (const p of paths) {
        try {
          const url = new URL(encodeURI(p), location.href).href;
          let r = null;
          if (typeof caches !== 'undefined') {
            const c = await caches.open('epicos-3d-models-v1');
            r = await c.match(url);
            if (!r) { const nr = await fetch(url); if (nr.ok) { try { await c.put(url, nr.clone()); } catch (e) {} r = nr; } }
          }
          if (!r) r = await fetch(url);
          if (r && r.ok) return await r.arrayBuffer();
        } catch (e) {}
      }
      return null;
    };
    const loader = new GLTFLoader();
    const parse = (b) => new Promise((ok, err) => loader.parse(b, '', ok, err));
    (async () => {
      try {
        const ab = await loadBuf(['./assets/cenarios/coliseu_arena.glb', './cenarios/coliseu_arena.glb']);
        if (ab) {
          const root = (await parse(ab)).scene;
          root.traverse((o) => {
            if (!o.isMesh) return;
            o.frustumCulled = false;
            o.castShadow = false;
            o.receiveShadow = true;
            if (o.material) { o.material.envMapIntensity = 1.15; o.material.needsUpdate = true; }
          });
          root.updateMatrixWorld(true);
          const sand = root.getObjectByName('ArenaSand') || root;
          const b = new THREE.Box3().setFromObject(sand);
          root.position.y -= b.min.y + 0.16;
          g.add(root);
        }
      } catch (e) {}
      try {
        const bb = await loadBuf(['./assets/cenarios/boss_coliseu.glb', './cenarios/boss_coliseu.glb']);
        if (bb) {
          const bg = await parse(bb);
          const model = bg.scene;
          model.updateMatrixWorld(true);
          const b0 = new THREE.Box3().setFromObject(model);
          const sz = new THREE.Vector3();
          b0.getSize(sz);
          model.scale.setScalar(sz.y > 0.05 ? (3.0 / sz.y) : 1.0);
          model.updateMatrixWorld(true);
          ctx.towerBossOffsetY = -new THREE.Box3().setFromObject(model).min.y;
          model.traverse((o) => {
            if (!o.isMesh) return;
            o.frustumCulled = false;
            o.castShadow = true;
            o.receiveShadow = true;
            if (o.material) {
              o.material.envMapIntensity = 1.65;
              if (typeof o.material.metalness === 'number' && o.material.metalness > 0.1) o.material.roughness = Math.min(o.material.roughness ?? 0.45, 0.36);
              o.material.needsUpdate = true;
            }
          });
          g.add(model);
          ctx.towerBossObj = model;
          const mixer = new THREE.AnimationMixer(model);
          mixer.timeScale = 1.15;
          ctx.towerBossMixer = mixer;
          bg.animations.forEach((clip) => { ctx.towerBossActions[clip.name] = mixer.clipAction(clip); });
          ctx.towerBossPlay = function (name, fade = 0.16, once = false) {
            const next = ctx.towerBossActions[name];
            if (!next) return;
            if (next === ctx.towerBossCurrent && !once && next.isRunning()) return;
            Object.values(ctx.towerBossActions).forEach((a) => {
              if (a !== next) { a.fadeOut(fade); }
            });
            next.enabled = true;
            next.paused = false;
            next.setEffectiveTimeScale(1);
            next.setEffectiveWeight(1);
            next.reset();
            next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
            next.clampWhenFinished = false;
            next.fadeIn(fade).play();
            ctx.towerBossCurrent = next;
            ctx.towerBossCurName = name;
          };
          if (ctx.towerBossActions.Roar) { ctx.towerBossPlay('Roar', 0.08, true); ctx.towerBossAnimLock = 1.25; }
          else if (ctx.towerBossActions.Idle) ctx.towerBossPlay('Idle', 0.08, false);
        }
      } catch (e) {}
      ctx.towerEnvLoading = false;
    })();
  }
  const grp = ctx.towerEnvGroup;
  if (!grp) return;
  grp.visible = inTower;
  const rdr = ctx.renderer;
  if (inTower) {
    if (!ctx.towerSavedEnv) {
      ctx.towerSavedEnv = { bg: ctx.scene.background || null, fog: ctx.scene.fog || null, env: ctx.scene.environment || null, toneMapping: rdr?.toneMapping, exposure: rdr?.toneMappingExposure, colorSpace: rdr?.outputColorSpace };
    }
    ctx.towerBgColor = ctx.towerBgColor || new THREE.Color(0x2d1f15);
    ctx.towerFog = ctx.towerFog || new THREE.FogExp2(0x75593c, 0.0042);
    ctx.scene.background = ctx.towerBgColor;
    ctx.scene.fog = ctx.towerFog;
    if (ctx.towerEnvTex) ctx.scene.environment = ctx.towerEnvTex;
    if (rdr) {
      if (THREE.SRGBColorSpace) rdr.outputColorSpace = THREE.SRGBColorSpace;
      if (THREE.ACESFilmicToneMapping !== undefined) rdr.toneMapping = THREE.ACESFilmicToneMapping;
      rdr.toneMappingExposure = 1.22;
    }
    for (const ch of ctx.scene.children) {
      if (!ch || ch === grp || ch === ctx.campaignEnvGroup || ch.isLight || ch.isCamera) continue;
      if (ch.isMesh && ch.visible && ch.position.y <= 0.25 && ch.geometry) {
        ch.geometry.computeBoundingBox?.();
        const bb = ch.geometry.boundingBox;
        if (bb && (bb.max.x - bb.min.x) > 15 && (bb.max.z - bb.min.z) > 15) { ch.visible = false; ctx.towerHiddenFloor.push(ch); }
      }
    }
  } else {
    if (ctx.towerSavedEnv) {
      ctx.scene.background = ctx.towerSavedEnv.bg;
      ctx.scene.fog = ctx.towerSavedEnv.fog;
      ctx.scene.environment = ctx.towerSavedEnv.env;
      if (rdr) {
        if (ctx.towerSavedEnv.colorSpace !== undefined) rdr.outputColorSpace = ctx.towerSavedEnv.colorSpace;
        if (ctx.towerSavedEnv.toneMapping !== undefined) rdr.toneMapping = ctx.towerSavedEnv.toneMapping;
        if (ctx.towerSavedEnv.exposure !== undefined) rdr.toneMappingExposure = ctx.towerSavedEnv.exposure;
      }
      ctx.towerSavedEnv = null;
    }
    if (ctx.towerHiddenFloor?.length) { for (const fl of ctx.towerHiddenFloor) if (fl) fl.visible = true; ctx.towerHiddenFloor = []; }
    return;
  }
  const now = performance.now();
  const realDt = ctx.towerLastNow ? Math.min(0.05, Math.max(0.001, (now - ctx.towerLastNow) * 0.001)) : 0.016;
  ctx.towerLastNow = now;
  const tSec = now * 0.001;
  if (ctx.towerBraziers) {
    ctx.towerBraziers[0].intensity = 1.9 + Math.sin(tSec * 7.8) * 0.35;
    ctx.towerBraziers[1].intensity = 1.9 + Math.cos(tSec * 6.9) * 0.35;
  }
  if (ctx.towerDust) { ctx.towerDust.rotation.y = tSec * 0.03; ctx.towerDust.position.y = Math.sin(tSec * 0.8) * 0.25; }
  if (typeof w2d !== 'function') return;
  if (grp.parent !== ctx.scene) ctx.scene.add(grp);
  const orig = w2d(shakeX || 0, shakeY || 0);
  if (orig) grp.position.set(orig.wx, 0, orig.wz);
  const bo = ctx.towerBossObj;
  if (!bo) return;
  const list = state.enemies || [];
  const tb = list.find((e) => e && e.hp > 0 && e.isTowerBoss) || list.find((e) => e && e.hp > 0);
  const b3 = tb ? w2d(tb.x, tb.y) : null;
  if (!tb || !b3) { bo.visible = false; return; }
  const bx = orig ? (b3.wx - orig.wx) : b3.wx;
  const bz = orig ? (b3.wz - orig.wz) : b3.wz;
  const speed2d = Math.hypot(tb.x - (ctx.towerBossPrev2DX ?? tb.x), tb.y - (ctx.towerBossPrev2DY ?? tb.y)) / realDt;
  ctx.towerBossPrev2DX = tb.x;
  ctx.towerBossPrev2DY = tb.y;
  bo.position.set(bx, ctx.towerBossOffsetY || 0, bz);
  let dist3D = 99;
  const p3 = state.player ? w2d(state.player.x, state.player.y) : null;
  if (p3) {
    const px = orig ? (p3.wx - orig.wx) : p3.wx;
    const pz = orig ? (p3.wz - orig.wz) : p3.wz;
    bo.rotation.y = Math.atan2(px - bx, pz - bz);
    dist3D = Math.hypot(px - bx, pz - bz);
  }
  bo.visible = true;
  if (ctx.towerBossPlay) {
    if (ctx.towerBossAnimLock > 0) ctx.towerBossAnimLock -= realDt;
    if (ctx.towerBossActionCd > 0) ctx.towerBossActionCd -= realDt;
    if (ctx.towerBossAnimLock <= 0) {
      if (state.player?.hp > 0 && dist3D < 4.4 && ctx.towerBossActionCd <= 0) {
        const slam = Math.random() < 0.35 && ctx.towerBossActions.GroundSlam;
        ctx.towerBossPlay(slam ? 'GroundSlam' : 'CleaveAttack', slam ? 0.16 : 0.14, true);
        ctx.towerBossAnimLock = slam ? 1.25 : 0.95;
        ctx.towerBossActionCd = slam ? 2.8 : 1.85;
      } else {
        ctx.towerBossPlay(speed2d > 1.2 ? 'Walk' : 'Idle', 0.2, false);
      }
    }
  }
  if (ctx.towerBossMixer) ctx.towerBossMixer.update(realDt);
};
