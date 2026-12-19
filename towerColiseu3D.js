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
    ctx.towerSandHalfX = 28;
    ctx.towerSandHalfZ = 22;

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
          root.updateMatrixWorld(true);
          const sand0 = root.getObjectByName('ArenaSand') || root;
          const b0 = new THREE.Box3().setFromObject(sand0);
          const s0 = new THREE.Vector3();
          const c0 = new THREE.Vector3();
          b0.getSize(s0);
          b0.getCenter(c0);
          const targetSpan = 36;
          const sc = Math.max(s0.x, s0.z) > 0.5 ? (targetSpan / Math.max(s0.x, s0.z)) : 1.15;
          root.scale.setScalar(sc);
          root.updateMatrixWorld(true);
          const sand1 = root.getObjectByName('ArenaSand') || root;
          const b1 = new THREE.Box3().setFromObject(sand1);
          const c1 = new THREE.Vector3();
          const s1 = new THREE.Vector3();
          b1.getCenter(c1);
          b1.getSize(s1);
          root.position.set(-c1.x, -b1.max.y - 0.015, -c1.z);
          ctx.towerSandHalfX = Math.max(12, s1.x * 0.46);
          ctx.towerSandHalfZ = Math.max(10, s1.z * 0.46);
          root.traverse((o) => {
            if (!o || !o.isMesh) return;
            o.frustumCulled = false;
            o.receiveShadow = true;
            if (o.name === 'BrazierEmbers' || o.material?.name === 'GlowingEmbers') ctx.towerEmbers.push(o);
            if (o.name === 'ImperialBanners') ctx.towerBanners.push(o);
          });
          g.add(root);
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
          const sc = sz.y > 0.05 ? (2.85 / sz.y) : 1.0;
          br.scale.setScalar(sc);
          br.updateMatrixWorld(true);
          const bx2 = new THREE.Box3().setFromObject(br);
          ctx.towerBossOffsetY = -bx2.min.y;
          br.traverse((o) => {
            if (!o || !o.isMesh) return;
            o.frustumCulled = false;
            o.castShadow = true;
            o.receiveShadow = true;
          });
          g.add(br);
          ctx.towerBossObj = br;
          if (bg.animations?.length && typeof THREE.AnimationMixer === 'function') {
            const mx = new THREE.AnimationMixer(br);
            ctx.towerBossMixer = mx;
            for (const cl of bg.animations) {
              ctx.towerBossActions[cl.name] = mx.clipAction(cl);
            }
            const startClip = ctx.towerBossActions.Roar || ctx.towerBossActions.Idle || Object.values(ctx.towerBossActions)[0];
            if (startClip) {
              startClip.reset().play();
              ctx.towerBossCurAnim = startClip.getClip().name;
              ctx.towerBossAnimLock = ctx.towerBossCurAnim === 'Roar' ? 1.2 : 0;
            }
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
    return;
  }

  if (typeof world2Dto3D !== 'function') return;
  const dtS = Math.min(0.08, Math.max(0.016, dt > 0 ? dt : 0.016));
  const orig = world2Dto3D(shakeX, shakeY);
  if (orig) grp.position.set(orig.wx, 0, orig.wz);

  const t = performance.now() * 0.001;
  for (const e of ctx.towerEmbers) {
    if (e.material && typeof e.material.emissiveIntensity === 'number') {
      e.material.emissiveIntensity = 0.9 + Math.sin(t * 7.5) * 0.25;
    }
  }
  for (const b of ctx.towerBanners) b.rotation.z = Math.sin(t * 2.1) * 0.015;

  const bo = ctx.towerBossObj;
  if (!bo) return;
  const list = state.enemies || [];
  const tb = list.find((e) => e && e.hp > 0 && e.isTowerBoss) || list.find((e) => e && e.hp > 0);
  if (!tb) { bo.visible = false; return; }
  const b3 = world2Dto3D(tb.x, tb.y);
  if (!b3) { bo.visible = false; return; }

  const bx = orig ? (b3.wx - orig.wx) : b3.wx;
  const bz = orig ? (b3.wz - orig.wz) : b3.wz;
  const mv = Math.hypot(bx - (ctx.towerBossPrevX ?? bx), bz - (ctx.towerBossPrevZ ?? bz)) / dtS;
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

  const mx = ctx.towerBossMixer;
  const acts = ctx.towerBossActions;
  if (!mx) return;
  const play = (name, once, dur) => {
    const a = acts[name];
    if (!a) return;
    if (ctx.towerBossCurAnim === name && !once) return;
    acts[ctx.towerBossCurAnim]?.fadeOut(0.14);
    a.reset().fadeIn(0.12).setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    if (once) { a.clampWhenFinished = true; ctx.towerBossAnimLock = dur; }
    a.play();
    ctx.towerBossCurAnim = name;
  };
  if (ctx.towerBossAnimLock > 0) ctx.towerBossAnimLock -= dtS;
  const ca = tb.atkAnim || tb.attackTimer || 0;
  const cs = tb.skillCd || 0;
  const speed2d = Math.hypot(tb.vx || 0, tb.vy || 0);
  if (ctx.towerBossLastSkill > 1 && cs < 0.5) play('GroundSlam', true, 1.35);
  else if (ca > 0.04 && !(ctx.towerBossLastAtk > 0.04)) play('CleaveAttack', true, 1.05);
  else if (ctx.towerBossAnimLock <= 0) play((mv > 0.25 || speed2d > 4) ? 'Walk' : 'Idle', false, 0);
  ctx.towerBossLastAtk = ca;
  ctx.towerBossLastSkill = cs;
  mx.update(dtS);
};
