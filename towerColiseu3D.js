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
    ctx.towerEmbers = [];
    ctx.towerBanners = [];
    ctx.towerBossActions = {};
    ctx.towerBossCurAnim = '';
    ctx.towerBossAnimLock = 0;
    ctx.towerHiddenFloor = [];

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
          const sc = 0.92;
          root.scale.setScalar(sc);
          root.updateMatrixWorld(true);
          const sandObj = root.getObjectByName('ArenaSand');
          const refBox = new THREE.Box3().setFromObject(sandObj || root);
          root.position.y -= (sandObj ? refBox.max.y : refBox.min.y) + 0.02;
          root.traverse((o) => {
            if (!o || !o.isMesh) return;
            o.frustumCulled = false;
            if (o.material) {
              o.material.side = THREE.DoubleSide;
              if (o.name === 'ArenaSand') {
                o.receiveShadow = true;
                if (typeof o.material.roughness === 'number') o.material.roughness = 0.96;
              }
            }
            if (o.name === 'BrazierEmbers' || o.material?.name === 'GlowingEmbers') ctx.towerEmbers.push(o);
            if (o.name === 'ImperialBanners') ctx.towerBanners.push(o);
          });
          g.add(root);

          const hemi = new THREE.HemisphereLight(0xffcf96, 0x3b2618, 1.05);
          const torchL = new THREE.PointLight(0xff7b29, 2.2, 38, 1.4);
          torchL.position.set(-12, 5.5, -6);
          const torchR = new THREE.PointLight(0xff7b29, 2.2, 38, 1.4);
          torchR.position.set(12, 5.5, -6);
          g.add(hemi, torchL, torchR);
          ctx.towerTorches = [torchL, torchR];
        }
      } catch (e) {}

      try {
        const bb = await loadBuf(['./assets/cenarios/boss_coliseu.glb', './cenarios/boss_coliseu.glb']);
        if (bb) {
          const bg = await parse(bb);
          const br = bg.scene;
          br.updateMatrixWorld(true);
          const bx = new THREE.Box3().setFromObject(br);
          const sz = new THREE.Vector3();
          bx.getSize(sz);
          const sc = sz.y > 0.05 ? (4.6 / sz.y) : 1.45;
          br.scale.setScalar(sc);
          br.updateMatrixWorld(true);
          const bx2 = new THREE.Box3().setFromObject(br);
          ctx.towerBossOffsetY = -bx2.min.y;
          br.traverse((o) => {
            if (!o || !o.isMesh) return;
            o.frustumCulled = false;
            o.visible = true;
            if (o.material) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              for (const m of mats) {
                if (!m) continue;
                m.side = THREE.DoubleSide;
                m.transparent = false;
                m.opacity = 1;
              }
            }
          });
          br.visible = true;
          g.add(br);
          ctx.towerBossObj = br;
          if (bg.animations?.length && typeof THREE.AnimationMixer === 'function') {
            ctx.towerBossMixer = new THREE.AnimationMixer(br);
            for (const cl of bg.animations) ctx.towerBossActions[cl.name] = ctx.towerBossMixer.clipAction(cl);
          }
        }
      } catch (e) {}

      ctx.towerEnvLoading = false;
    })();
  }

  const grp = ctx.towerEnvGroup;
  if (!grp) return;
  grp.visible = inTower;

  if (inTower) {
    if (!ctx.towerPrevFog && ctx.scene.fog !== undefined) ctx.towerPrevFog = ctx.scene.fog || null;
    if (THREE.FogExp2 && (!ctx.scene.fog || !ctx.scene.fog._isTowerFog)) {
      const f = new THREE.FogExp2(0x1f130c, 0.014);
      f._isTowerFog = true;
      ctx.scene.fog = f;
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
    if (ctx.towerHiddenFloor?.length) {
      for (const fl of ctx.towerHiddenFloor) if (fl) fl.visible = true;
      ctx.towerHiddenFloor = [];
    }
    if (ctx.scene.fog && ctx.scene.fog._isTowerFog) {
      ctx.scene.fog = ctx.towerPrevFog || null;
    }
    return;
  }

  if (typeof world2Dto3D !== 'function') return;
  const dtS = Math.min(0.08, Math.max(0.016, dt > 0 ? dt : 0.016));
  const orig = world2Dto3D(shakeX, shakeY);
  if (orig) grp.position.set(orig.wx, 0, orig.wz);

  const t = performance.now() * 0.001;
  for (const e of ctx.towerEmbers) {
    if (e.material) e.material.emissiveIntensity = 0.9 + Math.sin(t * 7.5) * 0.28 + Math.sin(t * 13.0) * 0.12;
  }
  if (ctx.towerTorches) {
    ctx.towerTorches[0].intensity = 2.0 + Math.sin(t * 8.2) * 0.35;
    ctx.towerTorches[1].intensity = 2.0 + Math.cos(t * 7.4) * 0.35;
  }
  for (const b of ctx.towerBanners) b.rotation.z = Math.sin(t * 2.1) * 0.016;

  const o0 = world2Dto3D(0, 0);
  const p3 = o0 && state.player ? world2Dto3D(state.player.x, state.player.y) : null;
  if (o0 && p3 && state.player) {
    const rx = p3.wx - o0.wx, rz = p3.wz - o0.wz;
    const n = Math.hypot(rx / 21.0, rz / 16.2);
    if (n > 1) {
      const sx = world2Dto3D(1, 0), sy = world2Dto3D(0, 1);
      if (sx && Math.abs(sx.wx - o0.wx) > 1e-6) state.player.x = (rx / n) / (sx.wx - o0.wx);
      if (sy && Math.abs(sy.wz - o0.wz) > 1e-6) state.player.y = (rz / n) / (sy.wz - o0.wz);
    }
  }

  const bo = ctx.towerBossObj;
  if (!bo) return;
  const list = state.enemies || [];
  const tb = list.find((e) => e && e.hp > 0 && e.isTowerBoss) || list.find((e) => e && e.hp > 0);
  if (!tb || !o0) { bo.visible = false; return; }
  const b3 = world2Dto3D(tb.x, tb.y);
  if (!b3) { bo.visible = false; return; }

  const bx = b3.wx - o0.wx, bz = b3.wz - o0.wz;
  const mv = Math.hypot(bx - (ctx.towerBossPrevX ?? bx), bz - (ctx.towerBossPrevZ ?? bz));
  ctx.towerBossPrevX = bx;
  ctx.towerBossPrevZ = bz;
  bo.position.set(bx, ctx.towerBossOffsetY || 0, bz);
  if (p3) bo.rotation.y = Math.atan2((p3.wx - o0.wx) - bx, (p3.wz - o0.wz) - bz);
  bo.visible = true;

  const mx = ctx.towerBossMixer, acts = ctx.towerBossActions;
  if (!mx) return;
  const play = (name, once, dur) => {
    const a = acts[name];
    if (!a || (ctx.towerBossCurAnim === name && !once)) return;
    acts[ctx.towerBossCurAnim]?.fadeOut(0.15);
    a.reset().fadeIn(0.12).setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    if (once) { a.clampWhenFinished = true; ctx.towerBossAnimLock = dur; }
    a.play();
    ctx.towerBossCurAnim = name;
  };
  if (ctx.towerBossAnimLock > 0) ctx.towerBossAnimLock -= dtS;
  const ca = tb.atkAnim || 0, cs = tb.skillCd || 0;
  if (ctx.towerBossLastSkill > 1 && cs < 0.5) play('GroundSlam', true, 1.45);
  else if (ca > 0.05 && !(ctx.towerBossLastAtk > 0.05)) play('CleaveAttack', true, 1.15);
  else if (ctx.towerBossAnimLock <= 0) play(mv > 0.015 ? 'Walk' : 'Idle', false, 0);
  ctx.towerBossLastAtk = ca;
  ctx.towerBossLastSkill = cs;
  mx.update(dtS);
};
