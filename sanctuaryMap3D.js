(function(){
  let grp = null, crystal = null;
  function build(THREE){
    const g = new THREE.Group();
    const SIZE = 800;
    const riverX = z => Math.sin(z * 0.009) * 58 + 95;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(SIZE, SIZE, 48, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x4e8438, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    ground.receiveShadow = true;
    g.add(ground);

    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.8 })
    );
    water.position.y = -0.35;
    g.add(water);

    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 30, 0.5, 36),
      new THREE.MeshStandardMaterial({ color: 0xe2ddd2, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    );
    plaza.position.y = 0.05;
    g.add(plaza);

    crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.2, 0),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.9 })
    );
    crystal.position.y = 5.5;
    g.add(crystal);

    const bx = riverX(0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 }));
    bridge.position.set(bx, 0.5, 0);
    g.add(bridge);

    const arenas = [
      { x: -235, z: -185, r: 30, col: 0x22c55e },
      { x:  -10, z: -275, r: 30, col: 0x38bdf8 },
      { x:  260, z: -190, r: 32, col: 0xfacc15 },
      { x: -245, z:  215, r: 32, col: 0xf97316 },
      { x:  255, z:  225, r: 36, col: 0xef4444 },
    ];
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.45 });
    for (const ar of arenas) {
      const ag = new THREE.Group();
      ag.position.set(ar.x, 0, ar.z);
      const fl = new THREE.Mesh(new THREE.CylinderGeometry(ar.r, ar.r + 1, 0.25, 28), new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.9 }));
      fl.position.y = 0.1; ag.add(fl);
      const rg = new THREE.Mesh(new THREE.RingGeometry(ar.r - 1.2, ar.r, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ar.col, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
      rg.position.y = 0.28; ag.add(rg);
      const gateAng = Math.atan2(-ar.z, -ar.x);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(a - gateAng), Math.cos(a - gateAng))) < 0.28) continue;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6, 0.8), postMat);
        post.position.set(Math.cos(a) * ar.r, 3, Math.sin(a) * ar.r);
        ag.add(post);
      }
      g.add(ag);
    }

    const tMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
    const lCols = [0x2f6f2e, 0x3b8234, 0x4f9a3d];
    for (let i = 0; i < 60; i++) {
      const x = (Math.random() - 0.5) * 680, z = (Math.random() - 0.5) * 680;
      if (Math.hypot(x, z) < 42 || Math.abs(x - riverX(z)) < 22) continue;
      if (arenas.some(ar => Math.hypot(x - ar.x, z - ar.z) < ar.r + 14)) continue;
      const sc = 1.0 + Math.random() * 0.9, tg = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * sc, 0.7 * sc, 5.5 * sc, 7), tMat);
      tr.position.y = 2.75 * sc; tg.add(tr);
      const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(3.0 * sc, 1), new THREE.MeshStandardMaterial({ color: lCols[i % 3], roughness: 0.85 }));
      cr.position.y = 6.2 * sc; cr.scale.set(1.15, 0.85, 1.15); tg.add(cr);
      tg.position.set(x, 0, z); g.add(tg);
    }

    // Casas de vila ao redor da praca
    const wMat = new THREE.MeshStandardMaterial({ color: 0xe7d8c1, roughness: 0.85 });
    const rMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78 });
    const dMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const hPos = [[-48,-36],[-64,12],[48,-52],[-42,58],[78,-22]];
    for (const [hx, hz] of hPos) {
      const hg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(10, 6.5, 8), wMat); body.position.y = 3.25; hg.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 4.5, 4), rMat); roof.position.y = 8.7; roof.rotation.y = Math.PI / 4; hg.add(roof);
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 0.3), dMat); door.position.set(0, 1.8, 4.05); hg.add(door);
      hg.position.set(hx, 0, hz); hg.lookAt(0, 0, 0); g.add(hg);
    }
    return g;
  }

  setInterval(() => {
    const a3d = window.archer3d, THREE = window.THREE, st = window.state;
    if (!a3d || !a3d.scene || !THREE || !st) return;
    if (!grp) {
      grp = build(THREE);
      grp.position.y = -0.08;
      grp.visible = false;
      a3d.scene.add(grp);
    }
    const inSanc = st.mode === 'sanctuary' && st.gameStarted && !st.gameOver;
    grp.visible = inSanc;
    if (inSanc) { a3d.scene.background = new THREE.Color(0x87c5eb); if (!grp._sun) { const hl = new THREE.HemisphereLight(0xdbeafe, 0x3f6212, 1.0); grp.add(hl); grp._sun = hl; } }
    if (a3d.scene && a3d.scene.children) {
      const keep = new Set([grp]);
      if (a3d.archer && a3d.archer.mesh) keep.add(a3d.archer.mesh);
      if (a3d.remoteActors) a3d.remoteActors.forEach(r => { if (r && r.inst && r.inst.mesh) keep.add(r.inst.mesh); });
      for (const ch of a3d.scene.children) {
        if (ch && ch.isLight) continue;
        if (inSanc && !keep.has(ch) && ch.isGroup) ch.visible = false;
      }
    }
    if (inSanc) { if (a3d.campaignEnvGroup) a3d.campaignEnvGroup.visible = false; if (a3d.campaignGroup) a3d.campaignGroup.visible = false; }
    if (inSanc && Array.isArray(st.enemies) && st.enemies.length > 0) st.enemies.length = 0;
    if (inSanc && st.camera && a3d.ppu) {
      const th = Math.atan2(a3d.camY || 1, a3d.camZ || 1);
      const stSin = Math.sin(th) || 1;
      grp.position.set(-st.camera.x / a3d.ppu, -0.24, -st.camera.y / (a3d.ppu * stSin));
    }
    if (inSanc && crystal) {
      crystal.position.y = 5.5 + Math.sin(performance.now() * 0.002) * 0.5;
      crystal.rotation.y += 0.03;
    }
  }, 120);
})();
