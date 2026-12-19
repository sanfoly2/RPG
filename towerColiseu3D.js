window.updateTowerColiseu3D = function (ctx, shakeX, shakeY, dt, deps) {
  const THREE = deps?.THREE || window.THREE;
  const GLTFLoader = deps?.GLTFLoader || THREE?.GLTFLoader;
  if (!ctx || !ctx.scene || typeof THREE === 'undefined' || typeof state === 'undefined') return;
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
          root.scale.setScalar(0.92);
          g.add(root);
          root.traverse((o) => {
            if (!o || !o.isMesh) return;
            if (o.name === 'BrazierEmbers' || o.material?.name === 'GlowingEmbers') ctx.towerEmbers.push(o);
            if (o.name === 'ImperialBanners') ctx.towerBanners.push(o);
          });
        }
      } catch (e) {}
      try {
        const bb = await loadBuf(['./assets/cenarios/boss_coliseu.glb', './cenarios/boss_coliseu.glb']);
        if (bb) {
          const bg = await parse(bb);
          const br = bg.scene;
          br.scale.setScalar(1.32);
          br.visible = false;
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
  if (!inTower || typeof world2Dto3D !== 'function') return;
  const dtS = Math.min(0.08, Math.max(0.016, dt > 0 ? dt : 0.016));
  const orig = world2Dto3D(shakeX, shakeY);
  if (orig) grp.position.set(orig.wx, 0, orig.wz);
  const t = performance.now() * 0.001;
  for (const e of ctx.towerEmbers) if (e.material) e.material.emissiveIntensity = 0.85 + Math.sin(t * 7.5) * 0.25;
  for (const b of ctx.towerBanners) b.rotation.z = Math.sin(t * 2.1) * 0.014;
  const o0 = world2Dto3D(0, 0);
  const p3 = o0 && state.player ? world2Dto3D(state.player.x, state.player.y) : null;
  if (o0 && p3 && state.player) {
    let rx = p3.wx - o0.wx, rz = p3.wz - o0.wz;
    const n = Math.hypot(rx / 22.5, rz / 17.5);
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
  const b3 = tb && o0 ? world2Dto3D(tb.x, tb.y) : null;
  if (!b3) { bo.visible = false; return; }
  const bx = b3.wx - o0.wx, bz = b3.wz - o0.wz;
  const mv = Math.hypot(bx - (ctx.towerBossPrevX ?? bx), bz - (ctx.towerBossPrevZ ?? bz));
  ctx.towerBossPrevX = bx; ctx.towerBossPrevZ = bz;
  bo.position.set(bx, 0, bz);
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
  ctx.towerBossLastAtk = ca; ctx.towerBossLastSkill = cs;
  mx.update(dtS);
};
