window.updateTowerColiseu3D = function (ctx, shakeX, shakeY, dt, deps) {
  const THREE = deps?.THREE || window.THREE;
  const GLTFLoader = deps?.GLTFLoader || THREE?.GLTFLoader;
  if (!ctx || !ctx.scene || !THREE || typeof state === 'undefined') return;
  const inTower = state.mode === 'tower';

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
    ctx.towerHiddenFloor = [];

    const sun = new THREE.DirectionalLight(0xffdca8, 2.35);
    sun.position.set(24, 58, -22);
    const hemi = new THREE.HemisphereLight(0xffe8c2, 0x9c764c, 1.35);
    const rim = new THREE.DirectionalLight(0xff7b2e, 1.25);
    rim.position.set(-28, 22, 28);
    g.add(sun, hemi, rim);

    const loadBuf = async (paths) => {
      for (const p of paths) {
        try {
          const url = new URL(encodeURI(p), location.href).href;
          let r = null;
          if (typeof caches !== 'undefined') {
            const c = await caches.open('epicos-3d-models-v1');
            r = await c.match(url);
            if (!r) {
              const nr = await fetch(url);
              if (nr.ok) { try { await c.put(url, nr.clone()); } catch (e) {} r = nr; }
            }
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
            if (o.isMesh) {
              o.frustumCulled = false;
              o.castShadow = false;
              o.receiveShadow = true;
            }
          });
          root.scale.setScalar(0.68);
          root.updateMatrixWorld(true);
          const sand = root.getObjectByName('ArenaSand') || root;
          const b = new THREE.Box3().setFromObject(sand);
          root.position.y -= b.min.y + 0.14;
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
          const sc = sz.y > 0.05 ? (3.1 / sz.y) : 1.0;
          model.scale.setScalar(sc);
          model.updateMatrixWorld(true);
          const b1 = new THREE.Box3().setFromObject(model);
          ctx.towerBossOffsetY = -b1.min.y;
          model.traverse((o) => {
            if (o.isMesh) {
              o.frustumCulled = false;
              o.castShadow = true;
              o.receiveShadow = true;
            }
          });
          g.add(model);
          ctx.towerBossObj = model;

          const mixer = new THREE.AnimationMixer(model);
          ctx.towerBossMixer = mixer;
          bg.animations.forEach((clip) => {
            ctx.towerBossActions[clip.name] = mixer.clipAction(clip);
          });
          ctx.towerBossPlay = function (name, fade = 0.2) {
            const next = ctx.towerBossActions[name];
            if (!next || next === ctx.towerBossCurrent) return;
            next.reset().setLoop(THREE.LoopRepeat, Infinity).play();
            if (ctx.towerBossCurrent) ctx.towerBossCurrent.crossFadeTo(next, fade, false);
            ctx.towerBossCurrent = next;
            ctx.towerBossCurName = name;
          };
          if (ctx.towerBossActions.Idle) ctx.towerBossPlay('Idle', 0.05);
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
      ctx.towerSavedEnv = {
        bg: ctx.scene.background || null,
        fog: ctx.scene.fog || null,
        toneMapping: rdr ? rdr.toneMapping : undefined,
        exposure: rdr ? rdr.toneMappingExposure : undefined,
        colorSpace: rdr ? rdr.outputColorSpace : undefined,
      };
    }
    if (!ctx.towerBgColor) ctx.towerBgColor = new THREE.Color(0x2a1d14);
    if (!ctx.towerFog) ctx.towerFog = new THREE.FogExp2(0x6e553b, 0.0055);
    ctx.scene.background = ctx.towerBgColor;
    ctx.scene.fog = ctx.towerFog;
    if (rdr) {
      if (THREE.SRGBColorSpace) rdr.outputColorSpace = THREE.SRGBColorSpace;
      if (THREE.ACESFilmicToneMapping !== undefined) rdr.toneMapping = THREE.ACESFilmicToneMapping;
      rdr.toneMappingExposure = 1.18;
    }
    if (ctx.camera) {
      ctx.camera.position.y = Math.max(ctx.camera.position.y, 13.5);
      ctx.camera.position.z = Math.max(ctx.camera.position.z, 17.5);
    }
    for (const ch of ctx.scene.children) {
      if (!ch || ch === grp || ch === ctx.campaignEnvGroup || ch.isLight || ch.isCamera) continue;
      if (ch.isMesh && ch.visible && ch.position.y <= 0.25 && ch.geometry) {
        ch.geometry.computeBoundingBox?.();
        const bb = ch.geometry.boundingBox;
        if (bb && (bb.max.x - bb.min.x) > 15 && (bb.max.z - bb.min.z) > 15) {
          ch.visible = false;
          ctx.towerHiddenFloor.push(ch);
        }
      }
    }
  } else {
    if (ctx.towerSavedEnv) {
      ctx.scene.background = ctx.towerSavedEnv.bg;
      ctx.scene.fog = ctx.towerSavedEnv.fog;
      if (rdr) {
        if (ctx.towerSavedEnv.colorSpace !== undefined) rdr.outputColorSpace = ctx.towerSavedEnv.colorSpace;
        if (ctx.towerSavedEnv.toneMapping !== undefined) rdr.toneMapping = ctx.towerSavedEnv.toneMapping;
        if (ctx.towerSavedEnv.exposure !== undefined) rdr.toneMappingExposure = ctx.towerSavedEnv.exposure;
      }
      ctx.towerSavedEnv = null;
    }
    if (ctx.towerHiddenFloor?.length) {
      for (const fl of ctx.towerHiddenFloor) if (fl) fl.visible = true;
      ctx.towerHiddenFloor = [];
    }
    return;
  }

  const now = performance.now();
  const realDt = ctx.towerLastNow ? Math.min(0.05, Math.max(0.001, (now - ctx.towerLastNow) * 0.001)) : 0.016;
  ctx.towerLastNow = now;

  if (typeof world2Dto3D !== 'function') return;
  const orig = world2Dto3D(shakeX, shakeY);
  if (orig) grp.position.set(orig.wx, 0, orig.wz);

  const bo = ctx.towerBossObj;
  if (!bo) return;
  const list = state.enemies || [];
  const tb = list.find((e) => e && e.hp > 0 && e.isTowerBoss) || list.find((e) => e && e.hp > 0);
  if (!tb) { bo.visible = false; return; }
  const b3 = world2Dto3D(tb.x, tb.y);
  if (!b3) { bo.visible = false; return; }

  const bx = orig ? (b3.wx - orig.wx) : b3.wx;
  const bz = orig ? (b3.wz - orig.wz) : b3.wz;
  const mv = Math.hypot(bx - (ctx.towerBossPrevX ?? bx), bz - (ctx.towerBossPrevZ ?? bz)) / realDt;
  ctx.towerBossPrevX = bx;
  ctx.towerBossPrevZ = bz;
  bo.position.set(bx, ctx.towerBossOffsetY || 0, bz);

  const p3 = state.player ? world2Dto3D(state.player.x, state.player.y) : null;
  if (p3) {
    const px = orig ? (p3.wx - orig.wx) : p3.wx;
    const pz = orig ? (p3.wz - orig.wz) : p3.wz;
    bo.rotation.y = Math.atan2(px - bx, pz - bz);
  }
  bo.visible = true;

  if (ctx.towerBossPlay) {
    if (ctx.towerBossAnimLock > 0) ctx.towerBossAnimLock -= realDt;
    const ca = tb.atkAnim || tb.attackTimer || 0;
    const cs = tb.skillCd || 0;
    const speed2d = Math.hypot(tb.vx || 0, tb.vy || 0);
    if (ctx.towerBossLastSkill > 1 && cs < 0.5 && ctx.towerBossActions.GroundSlam) {
      ctx.towerBossPlay('GroundSlam', 0.16);
      ctx.towerBossAnimLock = 1.25;
    } else if (ca > 0.04 && !(ctx.towerBossLastAtk > 0.04) && ctx.towerBossActions.CleaveAttack) {
      ctx.towerBossPlay('CleaveAttack', 0.14);
      ctx.towerBossAnimLock = 0.95;
    } else if (ctx.towerBossAnimLock <= 0) {
      ctx.towerBossPlay((mv > 0.12 || speed2d > 2) ? 'Walk' : 'Idle', 0.2);
    }
    ctx.towerBossLastAtk = ca;
    ctx.towerBossLastSkill = cs;
  }
  if (ctx.towerBossMixer) ctx.towerBossMixer.update(realDt);
};
