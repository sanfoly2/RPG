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
  const wkKey = (wingKey && typeof WINGS !== 'undefined' && WINGS[wingKey]) ? wingKey : '';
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
    const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, powerPreference: 'high-performance' });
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
  archerPreview3d.renderer.render(archerPreview3d.scene, archerPreview3d.camera);
  const offsetY = opts.isPortrait ? 0.5 : 0.52;
  targetCtx.drawImage(archerPreview3d.canvas, cx - sizePx * 0.5, cy - sizePx * offsetY, sizePx, sizePx);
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
  if (state.mode === 'duel' && window._epicosTeam && !window._epicosRivalReady) { state.arenaCountdown = 3.0; } else if (state.mode === 'duel' && window._epicosRivalReady && state.arenaCountdown > 0.1) { state.arenaCountdown = 0; }
  if (state.mode === 'duel' && window.OnlineSync && Array.isArray(state.enemies)) {
    const _dp = window.OnlineSync.updatePeers(typeof dt === 'number' ? dt : 0.016);
    const _rv = state.enemies.find(e => e && e.isDuelRival);
    if (_dp && _dp.size > 0) { window._epicosRivalReady = true; }
    if (_rv && typeof _rv.hp === 'number') {
      if (typeof _rv._lastSentHp !== 'number') _rv._lastSentHp = _rv.hp;
      if (_rv.hp < _rv._lastSentHp) {
        const _d = Math.round(_rv._lastSentHp - _rv.hp);
        if (_d > 0) { try { window.OnlineSync.send({ t: 'hit', dmg: _d }); } catch(_) {} }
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
        if (_p.tgt.hp < _rv.hp) _rv.hitFlash = 0.22;
        _rv.hp = _p.tgt.hp;
        if (_rv.hp <= 0 && !_rv._deadFx) {
          _rv._deadFx = true;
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
      const m = archer3d.archer.mesh; if (archer3d.freeCamInit === undefined) { archer3d.freeCamInit = true; archer3d.camYaw = m.rotation.y || 0; archer3d.camPitch = 0.28; let dragId = null, lx = 0, ly = 0; window.addEventListener("touchstart", function(ev){ for (let i = 0; i < ev.changedTouches.length; i++) { const t = ev.changedTouches[i]; if (t.clientX > window.innerWidth * 0.35) { dragId = t.identifier; lx = t.clientX; ly = t.clientY; break; } } }, { passive: true }); window.addEventListener("touchmove", function(ev){ if (dragId === null) return; for (let i = 0; i < ev.changedTouches.length; i++) { const t = ev.changedTouches[i]; if (t.identifier === dragId) { const ddx = t.clientX - lx, ddy = t.clientY - ly; archer3d.camYaw -= ddy * 0.0065; archer3d.camPitch = Math.max(-0.45, Math.min(1.15, archer3d.camPitch - ddx * 0.0055)); lx = t.clientX; ly = t.clientY; break; } } }, { passive: true }); const endDrag = function(ev){ for (let i = 0; i < ev.changedTouches.length; i++) { if (ev.changedTouches[i].identifier === dragId) dragId = null; } }; window.addEventListener("touchend", endDrag, { passive: true }); window.addEventListener("touchcancel", endDrag, { passive: true }); } const yaw = archer3d.camYaw, pitch = archer3d.camPitch; const cp = Math.cos(pitch), sp = Math.sin(pitch); const sy = Math.sin(yaw), cy = Math.cos(yaw); const dist = 4.4; const targetX = m.position.x + cy * 0.35; const targetY = m.position.y + 1.35; const targetZ = m.position.z - sy * 0.35; archer3d.fpCamera.position.set(targetX - sy * cp * dist, Math.max(m.position.y + 0.35, targetY + sp * dist), targetZ - cy * cp * dist); archer3d.fpCamera.lookAt(targetX, targetY, targetZ); m.visible = true; if (typeof state !== 'undefined' && state.mode === 'campaign') {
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
