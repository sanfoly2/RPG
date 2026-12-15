import * as THREE from 'three';

function createCapsuleLimb(radiusTop, radiusBottom, length, material, radialSegs = 10) {
  const group = new THREE.Group();
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegs),
    material
  );
  cyl.position.y = -length * 0.5;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  group.add(cyl);

  const joint = new THREE.Mesh(
    new THREE.SphereGeometry(radiusTop * 1.02, radialSegs, 8),
    material
  );
  joint.castShadow = true;
  group.add(joint);

  return group;
}

export function createArcher() {
  const mesh = new THREE.Group();
  mesh.name = 'ArcherRoot';

  // Materiais realistas (otimizados e compartilhados para celular)
  const mats = {
    skin: new THREE.MeshStandardMaterial({ color: 0xe2b494, roughness: 0.65, metalness: 0.04 }),
    leatherDark: new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.82, metalness: 0.08 }),
    leatherMid: new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.74, metalness: 0.1 }),
    clothGreen: new THREE.MeshStandardMaterial({ color: 0x1e4631, roughness: 0.86, metalness: 0.02 }),
    capeGreen: new THREE.MeshStandardMaterial({
      color: 0x173826,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    metal: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.28, metalness: 0.82 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4a338, roughness: 0.32, metalness: 0.78 }),
    woodBow: new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.52, metalness: 0.1 }),
    bowString: new THREE.LineBasicMaterial({ color: 0xf3f4f6 }),
    feather: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.3 }),
    blondeHair: new THREE.MeshStandardMaterial({ color: 0xf7d060, roughness: 0.45, metalness: 0.12 }),
    crownMat: new THREE.MeshStandardMaterial({ color: 0xffd740, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.85 }),
    wingCore: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.95, roughness: 0.2, side: THREE.DoubleSide }),
    wingMid: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x1d4ed8, emissiveIntensity: 0.65, roughness: 0.25, side: THREE.DoubleSide }),
    wingOuter: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1e3a8a, emissiveIntensity: 0.42, roughness: 0.3, side: THREE.DoubleSide }),
    haloMat: new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.94 }),
    auraRingMat: new THREE.MeshBasicMaterial({ color: 0xffd740, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    backHaloMat: new THREE.MeshBasicMaterial({ color: 0xffd740, transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
    backFlameMat: new THREE.MeshBasicMaterial({ color: 0xff9100, transparent: true, opacity: 0.85 }),
    wingEmberMat: new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.92 }),
    skillGlow: new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    }),
  };

  // --- PÉLVIS (Centro de massa) ---
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.92;
  mesh.add(pelvis);

  const pelvisMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.19, 12),
    mats.leatherDark
  );
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Cinto e fivela
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.198, 0.198, 0.065, 14),
    mats.leatherMid
  );
  belt.position.y = 0.05;
  belt.castShadow = true;
  pelvis.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.03), mats.gold);
  buckle.position.set(0, 0.05, 0.195);
  pelvis.add(buckle);

  // Saia élfica fluida em camadas (painéis móveis que acompanham o movimento)
  const femDressGroup = new THREE.Group();
  femDressGroup.visible = false;
  femDressGroup.position.y = 0.02;
  const skirtMat = mats.clothGreen.clone();
  skirtMat.side = THREE.DoubleSide;
  const skirtTrimMat = mats.gold.clone();
  skirtTrimMat.side = THREE.DoubleSide;
  const skirtPanels = [];
  const PANEL_COUNT = 8;
  for (let pi = 0; pi < PANEL_COUNT; pi++) {
    const pPivot = new THREE.Group();
    const ang = (pi / PANEL_COUNT) * Math.PI * 2;
    pPivot.rotation.y = ang;
    const panelGeo = new THREE.PlaneGeometry(0.16, 0.46, 1, 3);
    panelGeo.translate(0, -0.23, 0);
    const panel = new THREE.Mesh(panelGeo, skirtMat);
    panel.position.z = 0.165;
    panel.rotation.x = -0.28;
    panel.castShadow = true;
    pPivot.add(panel);

    const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.032, 0.014), skirtTrimMat);
    trimStrip.position.set(0, -0.44, 0.165 + Math.sin(0.28) * 0.44);
    pPivot.add(trimStrip);

    femDressGroup.add(pPivot);
    skirtPanels.push({ panel, trimStrip, phase: pi * 0.78 });
  }
  const dressSkirt = { material: skirtMat };
  pelvis.add(femDressGroup);

  // Abas móveis do casaco masculino
  const maleCoatGroup = new THREE.Group();
  maleCoatGroup.position.y = 0.01;
  const coatFlaps = [];
  [-1, 1].forEach((sideSign, idx) => {
    const cPivot = new THREE.Group();
    cPivot.position.set(sideSign * 0.14, 0, -0.04);
    const cGeo = new THREE.PlaneGeometry(0.14, 0.34);
    cGeo.translate(0, -0.17, 0);
    const flap = new THREE.Mesh(cGeo, skirtMat);
    flap.rotation.y = sideSign * 0.35;
    flap.rotation.x = 0.16;
    cPivot.add(flap);
    maleCoatGroup.add(cPivot);
    coatFlaps.push({ pivot: cPivot, phase: idx * 1.4 });
  });
  pelvis.add(maleCoatGroup);

  // --- PERNAS ARTICULADAS ---
  function buildLeg(sideSign) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.12, -0.05, 0);
    pelvis.add(hip);

    const thigh = createCapsuleLimb(0.09, 0.072, 0.42, mats.clothGreen, 10);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);

    // Joelheira metálica
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mats.metal);
    kneePad.scale.set(0.9, 1.05, 1.1);
    kneePad.position.z = 0.015;
    knee.add(kneePad);

    const shin = createCapsuleLimb(0.068, 0.056, 0.41, mats.leatherDark, 10);
    knee.add(shin);

    // Bota
    const foot = new THREE.Group();
    foot.position.y = -0.41;
    knee.add(foot);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.22), mats.leatherDark);
    boot.position.set(0, -0.01, 0.045);
    boot.castShadow = true;
    foot.add(boot);

    return { hip, knee, foot };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- TRONCO & ARMADURA ---
  const spine = new THREE.Group();
  spine.position.y = 0.1;
  pelvis.add(spine);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.178, 0.48, 12),
    mats.clothGreen
  );
  torso.position.y = 0.24;
  torso.scale.set(1.18, 1, 0.88);
  torso.castShadow = true;
  spine.add(torso);

  // Peitoral de couro reforçado
  const chestArmor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.242, 0.195, 0.35, 12),
    mats.leatherMid
  );
  chestArmor.position.y = 0.28;
  chestArmor.scale.set(1.16, 1, 0.90);
  chestArmor.castShadow = true;
  spine.add(chestArmor);

  // Aljava (Quiver) nas costas com flechas
  const quiver = new THREE.Group();
  quiver.position.set(-0.06, 0.3, -0.17);
  quiver.rotation.z = -0.32;
  quiver.rotation.x = 0.1;
  spine.add(quiver);

  const quiverTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.04, 0.42, 10),
    mats.leatherDark
  );
  quiverTube.castShadow = true;
  quiver.add(quiverTube);

  for (let i = 0; i < 4; i++) {
    const qArrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6),
      mats.woodBow
    );
    const angle = (i / 4) * Math.PI * 2;
    qArrow.position.set(Math.cos(angle) * 0.02, 0.24, Math.sin(angle) * 0.02);
    quiver.add(qArrow);

    const qFeather = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, 0.004), mats.feather);
    qFeather.position.y = 0.06;
    qArrow.add(qFeather);
  }

  // Capa articulada nas costas
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.46, -0.13);
  spine.add(capePivot);

  const capeGeo = new THREE.PlaneGeometry(0.42, 0.82, 4, 6);
  capeGeo.translate(0, -0.41, 0);
  const capeMesh = new THREE.Mesh(capeGeo, mats.capeGreen);
  capeMesh.castShadow = true;
  capePivot.add(capeMesh);

  // Emblema / Gema peitoral para skins avançadas
  const chestGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.055, 0),
    mats.crownMat
  );
  chestGem.position.set(0, 0.32, 0.175);
  chestGem.visible = false;
  spine.add(chestGem);

  // Aura orbital lendária (esferas de energia + anel flutuante)
  const legendAuraGroup = new THREE.Group();
  legendAuraGroup.visible = false;
  legendAuraGroup.position.set(0, 0.28, 0);
  const auraOrbs = [];
  for (let oi = 0; oi < 6; oi++) {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), mats.crownMat);
    legendAuraGroup.add(orb);
    auraOrbs.push({ orb, offset: (oi / 6) * Math.PI * 2 });
  }
  let auraOrbCount = 4;
  spine.add(legendAuraGroup);

  // Anel / Roda Arcana nas costas para skins caras (Radiante, 12.5k, 25k, 50k)
  const backHaloGroup = new THREE.Group();
  backHaloGroup.visible = false;
  backHaloGroup.position.set(0, 0.36, -0.20);
  const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 8, 28), mats.backHaloMat);
  backHaloGroup.add(backRing);
  for (let ri = 0; ri < 6; ri++) {
    const ra = (ri / 6) * Math.PI * 2;
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), mats.backHaloMat);
    rune.position.set(Math.cos(ra) * 0.35, Math.sin(ra) * 0.35, 0);
    backHaloGroup.add(rune);
  }
  spine.add(backHaloGroup);

  // Anel luminoso no chão para skins lendárias / radiante
  const groundAuraRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.50, 28), mats.auraRingMat);
  groundAuraRing.rotation.x = -Math.PI * 0.5;
  groundAuraRing.position.y = 0.035;
  groundAuraRing.visible = false;
  mesh.add(groundAuraRing);

  // Rastro de foguinho nas costas ao andar
  const backParticles = [];
  const backParticleGeo = new THREE.OctahedronGeometry(0.055, 0);
  for (let bi = 0; bi < 14; bi++) {
    const pm = new THREE.Mesh(backParticleGeo, mats.backFlameMat);
    pm.visible = false;
    mesh.add(pm);
    backParticles.push({
      mesh: pm,
      life: (bi / 14) * 0.55,
      maxLife: 0.55,
      vx: (Math.random() - 0.5) * 0.35,
      vy: 0.75 + Math.random() * 0.55,
      vz: -0.45 - Math.random() * 0.35,
    });
  }
  let trailEnabled = false;

  // Asas 3D Flamejantes Épicas nas costas (visíveis frente e costas + faíscas)
  const wingsGroup = new THREE.Group();
  wingsGroup.visible = false;
  wingsGroup.position.set(0, 0.42, -0.17);
  spine.add(wingsGroup);

  function createFlameWingGeo(dir, scale) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(dir * 0.28 * scale, 0.42 * scale, dir * 0.88 * scale, 0.62 * scale);
    s.quadraticCurveTo(dir * 0.66 * scale, 0.32 * scale, dir * 0.78 * scale, 0.24 * scale);
    s.quadraticCurveTo(dir * 0.56 * scale, 0.12 * scale, dir * 0.64 * scale, 0.02 * scale);
    s.quadraticCurveTo(dir * 0.42 * scale, -0.05 * scale, dir * 0.46 * scale, -0.18 * scale);
    s.quadraticCurveTo(dir * 0.22 * scale, -0.16 * scale, 0, -0.14 * scale);
    s.closePath();
    return new THREE.ShapeGeometry(s, 10);
  }

  const wingEmbers = [];
  function buildWingSide(dir) {
    const wg = new THREE.Group();
    wg.position.set(dir * 0.06, 0, 0);
    wg.rotation.y = -dir * 0.30;

    const outerMesh = new THREE.Mesh(createFlameWingGeo(dir, 1.08), mats.wingOuter);
    outerMesh.position.z = 0;
    wg.add(outerMesh);

    const midGeo = createFlameWingGeo(dir, 0.84);
    const midMeshF = new THREE.Mesh(midGeo, mats.wingMid);
    midMeshF.position.set(dir * 0.02, 0.02, 0.012);
    wg.add(midMeshF);
    const midMeshB = new THREE.Mesh(midGeo, mats.wingMid);
    midMeshB.position.set(dir * 0.02, 0.02, -0.012);
    wg.add(midMeshB);

    const coreGeo = createFlameWingGeo(dir, 0.56);
    const coreMeshF = new THREE.Mesh(coreGeo, mats.wingCore);
    coreMeshF.position.set(dir * 0.03, 0.03, 0.024);
    wg.add(coreMeshF);
    const coreMeshB = new THREE.Mesh(coreGeo, mats.wingCore);
    coreMeshB.position.set(dir * 0.03, 0.03, -0.024);
    wg.add(coreMeshB);

    for (let ei = 0; ei < 5; ei++) {
      const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), mats.wingEmberMat);
      wg.add(ember);
      wingEmbers.push({
        mesh: ember,
        dir,
        baseX: dir * (0.28 + ei * 0.13),
        baseY: 0.05 + ei * 0.11,
        phase: ei * 1.25 + (dir > 0 ? 0 : 0.7),
      });
    }

    wingsGroup.add(wg);
    return wg;
  }
  const leftWing = buildWingSide(-1);
  const rightWing = buildWingSide(1);

  // --- CABEÇA & CAPUZ ---
  const neck = new THREE.Group();
  neck.position.y = 0.5;
  spine.add(neck);

  const neckCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.1, 10), mats.skin);
  neckCyl.position.y = 0.04;
  neck.add(neckCyl);

  const head = new THREE.Group();
  head.position.y = 0.16;
  neck.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), mats.skin);
  skull.scale.set(0.92, 1.08, 0.98);
  skull.castShadow = true;
  head.add(skull);

  // Olhos
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), mats.eye);
  leftEye.position.set(-0.04, 0.015, 0.1);
  head.add(leftEye);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.04;
  head.add(rightEye);

  // Capuz de arqueiro
  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
    mats.clothGreen
  );
  hood.rotation.x = -0.38;
  hood.position.set(0, 0.02, -0.015);
  hood.castShadow = true;
  head.add(hood);

  const hoodTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 10), mats.clothGreen);
  hoodTip.rotation.x = -Math.PI * 0.58;
  hoodTip.position.set(0, 0.02, -0.14);
  head.add(hoodTip);

  // Grupo feminino: orelhas de elfa + cabelo loiro esvoaçante
  const femHeadGroup = new THREE.Group();
  femHeadGroup.visible = false;

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.126, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.blondeHair
  );
  hairCap.rotation.x = -0.25;
  hairCap.position.set(0, 0.025, -0.01);
  femHeadGroup.add(hairCap);

  const hairBangsL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), mats.blondeHair);
  hairBangsL.position.set(-0.085, 0.01, 0.06);
  hairBangsL.rotation.z = -0.25;
  hairBangsL.rotation.x = Math.PI;
  femHeadGroup.add(hairBangsL);

  const hairBangsR = hairBangsL.clone();
  hairBangsR.position.x = 0.085;
  hairBangsR.rotation.z = 0.25;
  femHeadGroup.add(hairBangsR);

  const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 10), mats.blondeHair);
  ponytail.position.set(0, -0.07, -0.13);
  ponytail.rotation.x = -Math.PI * 0.84;
  femHeadGroup.add(ponytail);

  // Orelhas pontudas de elfa
  const elfEarL = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 7), mats.skin);
  elfEarL.position.set(-0.135, 0.015, 0.0);
  elfEarL.rotation.z = Math.PI * 0.42;
  elfEarL.rotation.y = -0.25;
  femHeadGroup.add(elfEarL);

  const elfEarR = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 7), mats.skin);
  elfEarR.position.set(0.135, 0.015, 0.0);
  elfEarR.rotation.z = -Math.PI * 0.42;
  elfEarR.rotation.y = 0.25;
  femHeadGroup.add(elfEarR);

  // Tiara / Presilha dourada élfica
  const elfTiara = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.01, 6, 16, Math.PI), mats.gold);
  elfTiara.rotation.x = Math.PI * 0.55;
  elfTiara.position.set(0, 0.065, 0.02);
  femHeadGroup.add(elfTiara);
  head.add(femHeadGroup);

  // Coroa lendária (para skins lendárias)
  const crownGroup = new THREE.Group();
  crownGroup.visible = false;
  crownGroup.position.set(0, 0.12, 0);
  for (let ci = 0; ci < 5; ci++) {
    const ca = (ci / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 6), mats.crownMat);
    spike.position.set(Math.cos(ca) * 0.085, 0.02, Math.sin(ca) * 0.085);
    crownGroup.add(spike);
  }
  head.add(crownGroup);

  // Auréola angelical brilhante (skin Radiante)
  const haloGroup = new THREE.Group();
  haloGroup.visible = false;
  haloGroup.position.set(0, 0.27, 0);
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.017, 10, 28), mats.haloMat);
  haloRing.rotation.x = Math.PI * 0.5;
  haloGroup.add(haloRing);
  head.add(haloGroup);

  // --- BRAÇOS & OMBREIRAS ---
  function buildArm(sideSign) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.27, 0.44, 0);
    spine.add(shoulder);

    // Ombreira
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.098, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.leatherMid
    );
    pauldron.rotation.z = -sideSign * 0.35;
    pauldron.position.y = 0.02;
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const upperArm = createCapsuleLimb(0.066, 0.056, 0.28, mats.clothGreen, 10);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    const forearm = createCapsuleLimb(0.056, 0.046, 0.26, mats.leatherDark, 10);
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), mats.skin);
    hand.position.y = -0.27;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  const leftArm = buildArm(-1); // Braço do arco
  const rightArm = buildArm(1); // Braço da corda

  // --- ARCO RECURVO 3D + CORDA DINÂMICA + FLECHA ENCAIXADA ---
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.27, 0.02);
  leftArm.elbow.add(bowGroup);

  const bowRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), mats.leatherDark);
  bowRiser.castShadow = true;
  bowGroup.add(bowRiser);

  const upperLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.5, 8), mats.woodBow);
  upperLimb.position.set(0, 0.34, -0.06);
  upperLimb.rotation.x = -0.28;
  upperLimb.castShadow = true;
  bowGroup.add(upperLimb);

  const lowerLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.01, 0.5, 8), mats.woodBow);
  lowerLimb.position.set(0, -0.34, -0.06);
  lowerLimb.rotation.x = 0.28;
  lowerLimb.castShadow = true;
  bowGroup.add(lowerLimb);

  // Corda do arco (3 vértices: ponta superior -> ponto de puxada -> ponta inferior)
  const stringPositions = new Float32Array([
    0, 0.56, -0.14,
    0, 0.0, -0.14,
    0, -0.56, -0.14,
  ]);
  const stringGeo = new THREE.BufferGeometry();
  stringGeo.setAttribute('position', new THREE.BufferAttribute(stringPositions, 3));
  const bowStringLine = new THREE.Line(stringGeo, mats.bowString);
  bowGroup.add(bowStringLine);

  // Flecha encaixada no arco (visível durante puxada)
  const nockedArrow = new THREE.Group();
  nockedArrow.visible = false;
  const nockedShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, 0.72, 6),
    mats.woodBow
  );
  nockedShaft.rotation.x = Math.PI * 0.5;
  nockedShaft.position.z = 0.2;
  nockedArrow.add(nockedShaft);

  const nockedTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 6), mats.metal);
  nockedTip.rotation.x = Math.PI * 0.5;
  nockedTip.position.z = 0.58;
  nockedArrow.add(nockedTip);
  bowGroup.add(nockedArrow);

  // Ponto âncora de onde o projétil 3D real sai
  const arrowSpawnAnchor = new THREE.Object3D();
  arrowSpawnAnchor.position.set(0, 0.05, 0.55);
  bowGroup.add(arrowSpawnAnchor);

  // Efeito visual de habilidade (anel de energia no arco / chão)
  const skillRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.42, 24),
    mats.skillGlow
  );
  skillRing.rotation.x = -Math.PI * 0.5;
  skillRing.position.y = 0.05;
  mesh.add(skillRing);

  // --- ESTADO DE ANIMAÇÃO ---
  let idleTime = 0;
  let runTime = 0;

  let attackTimer = 0;
  let attackDuration = 0.38;
  let attackReleaseTime = 0.14;
  let attackReleased = false;
  let attackSkillType = 'basic';
  let onAttackRelease = null;

  let dashAnimTimer = 0;
  const dashAnimDuration = 0.22;

  function triggerAttack(releaseCallback, skillType = 'basic') {
    onAttackRelease = releaseCallback;
    attackReleased = false;
    attackSkillType = skillType;
    attackDuration = skillType === 'multiShot' ? 0.48 : 0.36;
    attackReleaseTime = skillType === 'multiShot' ? 0.16 : 0.13;
    attackTimer = attackDuration;
  }

  function triggerDash() {
    dashAnimTimer = dashAnimDuration;
  }

  function setBowDraw(pullAmount) {
    const pullZ = -0.14 - pullAmount * 0.34;
    const tipZ = -0.14 - pullAmount * 0.05;
    const pos = stringGeo.attributes.position;
    pos.setXYZ(0, 0, 0.56 - pullAmount * 0.03, tipZ);
    pos.setXYZ(1, 0, 0, pullZ);
    pos.setXYZ(2, 0, -0.56 + pullAmount * 0.03, tipZ);
    pos.needsUpdate = true;

    upperLimb.rotation.x = -0.28 - pullAmount * 0.14;
    lowerLimb.rotation.x = 0.28 + pullAmount * 0.14;

    nockedArrow.visible = pullAmount > 0.08;
    nockedArrow.position.z = -pullAmount * 0.34;
  }

  let currentGender = 'male';
  function setGender(gender) {
    currentGender = gender === 'female' ? 'female' : 'male';
    const isFem = currentGender === 'female';
    hood.visible = !isFem;
    hoodTip.visible = !isFem;
    femHeadGroup.visible = isFem;
    femDressGroup.visible = isFem;
    maleCoatGroup.visible = !isFem;
  }

  function applySkin(skinObj) {
    if (!skinObj) return;
    if (skinObj.body) {
      mats.clothGreen.color.set(skinObj.body);
      skirtMat.color.set(skinObj.body);
    }
    if (skinObj.theme) mats.capeGreen.color.set(skinObj.theme);
    if (skinObj.accent) {
      mats.leatherMid.color.set(skinObj.accent);
      skirtTrimMat.color.set(skinObj.accent);
    }
    if (skinObj.pants) mats.leatherDark.color.set(skinObj.pants);
    if (skinObj.skin) mats.skin.color.set(skinObj.skin);

    const hasFx = !!skinObj.fx;
    const isRadiant = skinObj.key === 'radiant';
    const price = skinObj.price || 0;
    const isDiamond = skinObj.currency === 'diamond' || hasFx;
    const isHighTier = (isDiamond && price >= 12000) || isRadiant;
    const isGoldPlus = price >= 2000 && !isDiamond;

    chestGem.visible = isGoldPlus || hasFx || isRadiant;
    haloGroup.visible = isRadiant;
    legendAuraGroup.visible = hasFx || isRadiant;
    auraOrbCount = (price >= 25000) ? 6 : 4;
    for (let oi = 0; oi < auraOrbs.length; oi++) {
      auraOrbs[oi].orb.visible = oi < auraOrbCount;
    }
    backHaloGroup.visible = isHighTier;
    groundAuraRing.visible = hasFx || isRadiant;
    trailEnabled = hasFx || isRadiant || price >= 3500;

    const glowCol = skinObj.theme || skinObj.accent || skinObj.body || '#ffd740';
    const armorEmissive = hasFx ? (isHighTier ? 0.52 : 0.36) : (isRadiant ? 0.38 : (isGoldPlus ? 0.14 : 0));

    mats.clothGreen.emissive.set(armorEmissive > 0 ? glowCol : '#000000');
    mats.clothGreen.emissiveIntensity = armorEmissive;
    skirtMat.emissive.set(armorEmissive > 0 ? glowCol : '#000000');
    skirtMat.emissiveIntensity = armorEmissive;
    mats.capeGreen.emissive.set(armorEmissive > 0 ? glowCol : '#000000');
    mats.capeGreen.emissiveIntensity = armorEmissive * 0.85;
    mats.leatherMid.emissive.set((hasFx || isRadiant) ? (skinObj.accent || glowCol) : '#000000');
    mats.leatherMid.emissiveIntensity = isHighTier ? 0.45 : ((hasFx || isRadiant) ? 0.25 : 0);
    skirtTrimMat.emissive.set((hasFx || isRadiant) ? (skinObj.accent || glowCol) : '#000000');
    skirtTrimMat.emissiveIntensity = isHighTier ? 0.55 : 0.25;

    const fxCol = skinObj.accent || skinObj.theme || '#ffd740';
    mats.auraRingMat.color.set(fxCol);
    mats.backHaloMat.color.set(fxCol);
    mats.backFlameMat.color.set(skinObj.theme || fxCol);

    if (skinObj.crown || hasFx || isRadiant) {
      const crCol = skinObj.crown || skinObj.accent || '#ffd740';
      mats.crownMat.color.set(crCol);
      mats.crownMat.emissive.set(skinObj.theme || crCol);
      mats.crownMat.emissiveIntensity = isHighTier ? 0.9 : 0.55;
      crownGroup.visible = !!skinObj.crown;
    } else {
      crownGroup.visible = false;
    }
  }

  function applyWing(wingObj) {
    if (!wingObj) {
      wingsGroup.visible = false;
      return;
    }
    wingsGroup.visible = true;
    if (wingObj.core) {
      mats.wingCore.color.set(wingObj.core);
      mats.wingCore.emissive.set(wingObj.core);
      mats.wingEmberMat.color.set(wingObj.core);
    }
    if (wingObj.mid) {
      mats.wingMid.color.set(wingObj.mid);
      mats.wingMid.emissive.set(wingObj.mid);
    }
    if (wingObj.outer) {
      mats.wingOuter.color.set(wingObj.outer);
      mats.wingOuter.emissive.set(wingObj.outer);
    }
  }

  function update(delta, isMoving, isMounted = false) {
    const dt = Math.min(delta, 0.05);
    idleTime += dt;

    // Reset base suave
    let pelvisY = 0.92;
    let spineRotX = 0;
    let spineRotY = 0;
    let headRotY = 0;
    let headRotX = 0;
    let bowRotZ = 0;
    let pullAmount = 0;

    // 1) MOVIMENTO DE PERNAS (Montado vs Esquiva vs Corrida vs Idle)
    if (isMounted) {
      const breath = Math.sin(idleTime * 2.4);
      pelvisY = 0.86 + breath * 0.01;
      spineRotX = 0.06;
      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -0.58, dt * 12);
      leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0.95, dt * 12);
      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, -0.58, dt * 12);
      rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.95, dt * 12);
      capePivot.rotation.x = 0.25 + Math.sin(idleTime * 3.2) * 0.04;
      mats.skillGlow.opacity = Math.max(0, mats.skillGlow.opacity - dt * 3);
    } else if (dashAnimTimer > 0) {
      dashAnimTimer = Math.max(0, dashAnimTimer - dt);
      const p = 1 - dashAnimTimer / dashAnimDuration;
      const arch = Math.sin(p * Math.PI);

      pelvisY = 0.92 - arch * 0.24;
      spineRotX = 0.55 * arch;
      leftLeg.hip.rotation.x = -0.9 * arch;
      leftLeg.knee.rotation.x = 1.35 * arch;
      rightLeg.hip.rotation.x = 0.7 * arch;
      rightLeg.knee.rotation.x = 0.85 * arch;

      capePivot.rotation.x = 0.85 + arch * 0.45;
      mats.skillGlow.opacity = arch * 0.55;
      skillRing.scale.setScalar(1 + p * 1.4);
    } else if (isMoving) {
      runTime += dt * 11.5;
      const swing = Math.sin(runTime);
      const bob = Math.abs(Math.cos(runTime));

      pelvisY = 0.9 + bob * 0.055;
      spineRotX = 0.18;
      spineRotY = swing * 0.12;

      leftLeg.hip.rotation.x = swing * 0.78;
      leftLeg.knee.rotation.x = Math.max(0, -swing * 0.95 + 0.2);

      rightLeg.hip.rotation.x = -swing * 0.78;
      rightLeg.knee.rotation.x = Math.max(0, swing * 0.95 + 0.2);

      capePivot.rotation.x = 0.42 + bob * 0.18 + Math.sin(idleTime * 9) * 0.06;
      mats.skillGlow.opacity = Math.max(0, mats.skillGlow.opacity - dt * 3);
    } else {
      const breath = Math.sin(idleTime * 2.4);
      pelvisY = 0.92 + breath * 0.012;
      spineRotX = 0.03 + breath * 0.015;

      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -0.06, dt * 10);
      leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0.1, dt * 10);
      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0.06, dt * 10);
      rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.08, dt * 10);

      capePivot.rotation.x = 0.08 + Math.sin(idleTime * 1.9) * 0.04;
      mats.skillGlow.opacity = Math.max(0, mats.skillGlow.opacity - dt * 3);
    }

    // 2) ANIMAÇÃO DE ATAQUE / HABILIDADES (Upper Body Blend - funciona correndo ou parado!)
    if (attackTimer > 0) {
      attackTimer = Math.max(0, attackTimer - dt);
      const elapsed = attackDuration - attackTimer;

      if (elapsed < attackReleaseTime) {
        // Fase de puxada do arco
        const drawP = elapsed / attackReleaseTime;
        const ease = 1 - Math.pow(1 - drawP, 2);
        pullAmount = ease;

        spineRotY = -0.58 * ease;
        headRotY = 0.58 * ease;

        if (attackSkillType === 'multiShot') {
          bowRotZ = 1.05 * ease; // Arco inclinado estilo rajada
          spineRotX -= 0.14 * ease;
          mats.skillGlow.opacity = ease * 0.75;
          skillRing.scale.setScalar(1 + ease * 0.9);
        }

        // Braço esquerdo estendido segurando o arco à frente
        leftArm.shoulder.rotation.set(-1.42 * ease, -0.45 * ease, 0.15 * ease);
        leftArm.elbow.rotation.set(-0.18 * ease, 0, 0);

        // Braço direito puxando a corda até o rosto
        rightArm.shoulder.rotation.set(-1.35 * ease, 0.55 * ease, -0.45 * ease);
        rightArm.elbow.rotation.set(-1.35 * ease, 0, 0);
      } else {
        // Disparo da flecha no instante exato da soltura
        if (!attackReleased) {
          attackReleased = true;
          if (typeof onAttackRelease === 'function') {
            mesh.updateMatrixWorld(true);
            const origin = new THREE.Vector3();
            arrowSpawnAnchor.getWorldPosition(origin);
            const forward = new THREE.Vector3(0, 0, 1)
              .applyQuaternion(mesh.quaternion)
              .normalize();
            onAttackRelease(origin, forward);
          }
        }

        // Fase de recuo (follow-through)
        const recP = (elapsed - attackReleaseTime) / (attackDuration - attackReleaseTime);
        const recoil = Math.sin(recP * Math.PI);
        pullAmount = 0;

        spineRotY = -0.58 * (1 - recP);
        headRotY = 0.58 * (1 - recP);
        if (attackSkillType === 'multiShot') {
          bowRotZ = 1.05 * (1 - recP);
          mats.skillGlow.opacity = (1 - recP) * 0.6;
        }

        leftArm.shoulder.rotation.set(-1.42 * (1 - recP * 0.65), -0.35 * (1 - recP), 0);
        leftArm.elbow.rotation.set(-0.22, 0, 0);

        rightArm.shoulder.rotation.set(-1.2 + recoil * 0.35, 0.35 * (1 - recP), -0.35);
        rightArm.elbow.rotation.set(-1.1 + recoil * 0.5, 0, 0);
      }
    } else {
      // Braços em repouso ou balançando na corrida
      if (dashAnimTimer > 0) {
        leftArm.shoulder.rotation.set(0.6, 0, -0.25);
        leftArm.elbow.rotation.set(-0.4, 0, 0);
        rightArm.shoulder.rotation.set(0.65, 0, 0.25);
        rightArm.elbow.rotation.set(-0.4, 0, 0);
      } else if (isMounted) {
        leftArm.shoulder.rotation.set(-0.22, 0, -0.14);
        leftArm.elbow.rotation.set(-0.38, 0, 0);
        rightArm.shoulder.rotation.set(0.05, 0, 0.14);
        rightArm.elbow.rotation.set(-0.30, 0, 0);
      } else if (isMoving) {
        const swing = Math.sin(runTime);
        leftArm.shoulder.rotation.set(-swing * 0.45 - 0.15, 0, -0.12);
        leftArm.elbow.rotation.set(-0.48, 0, 0);
        rightArm.shoulder.rotation.set(swing * 0.55, 0, 0.12);
        rightArm.elbow.rotation.set(-0.55, 0, 0);
      } else {
        const sway = Math.sin(idleTime * 2.4) * 0.04;
        leftArm.shoulder.rotation.set(-0.12 + sway, 0, -0.14);
        leftArm.elbow.rotation.set(-0.35, 0, 0);
        rightArm.shoulder.rotation.set(0.08 - sway, 0, 0.14);
        rightArm.elbow.rotation.set(-0.28, 0, 0);
      }
    }

    if (wingsGroup.visible) {
      const flap = Math.sin(idleTime * 4.2) * 0.18;
      leftWing.rotation.y = 0.28 + flap;
      rightWing.rotation.y = -0.28 - flap;
      for (let ei = 0; ei < wingEmbers.length; ei++) {
        const em = wingEmbers[ei];
        const t = (idleTime * 2.2 + em.phase) % 1;
        em.mesh.position.set(
          em.baseX + Math.sin(idleTime * 6 + em.phase) * 0.04,
          em.baseY + t * 0.26,
          Math.cos(idleTime * 5 + em.phase) * 0.03
        );
        const s = Math.sin(t * Math.PI) * 1.1;
        em.mesh.scale.setScalar(Math.max(0.01, s));
      }
    }
    if (haloGroup.visible) {
      haloGroup.position.y = 0.27 + Math.sin(idleTime * 3.0) * 0.022;
      haloGroup.rotation.z = Math.sin(idleTime * 1.8) * 0.06;
    }
    if (backHaloGroup.visible) {
      backHaloGroup.rotation.z = idleTime * 1.1;
      const hs = 0.96 + Math.sin(idleTime * 3.2) * 0.06;
      backHaloGroup.scale.setScalar(hs);
    }
    if (groundAuraRing.visible) {
      const gs = 0.94 + Math.sin(idleTime * 3.6) * 0.08;
      groundAuraRing.scale.setScalar(gs);
    }
    const showTrail = (isMoving && !isMounted) && (trailEnabled || wingsGroup.visible);
    for (let bi = 0; bi < backParticles.length; bi++) {
      const bp = backParticles[bi];
      if (!showTrail && bp.life >= bp.maxLife) {
        bp.mesh.visible = false;
        continue;
      }
      bp.life += dt;
      if (bp.life >= bp.maxLife) {
        if (showTrail) {
          bp.life = 0;
          bp.mesh.position.set((Math.random() - 0.5) * 0.26, 0.72 + Math.random() * 0.35, -0.22);
          bp.mesh.visible = true;
        } else {
          bp.mesh.visible = false;
        }
      } else {
        bp.mesh.visible = true;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y += bp.vy * dt;
        bp.mesh.position.z += bp.vz * dt;
        bp.mesh.rotation.y += dt * 4;
        const sc = Math.max(0.01, 1 - bp.life / bp.maxLife);
        bp.mesh.scale.setScalar(sc);
      }
    }
    if (femDressGroup.visible) {
      const moveAmp = isMoving ? 1 : 0;
      for (let pi = 0; pi < skirtPanels.length; pi++) {
        const sp = skirtPanels[pi];
        const wave = Math.sin(idleTime * (isMoving ? 9 : 2.6) + sp.phase) * (0.06 + moveAmp * 0.14);
        sp.panel.rotation.x = -0.28 - moveAmp * 0.12 - wave;
        sp.trimStrip.position.z = 0.165 + Math.sin(0.28 + moveAmp * 0.12 + wave) * 0.44;
      }
    }
    if (maleCoatGroup.visible) {
      for (let ci = 0; ci < coatFlaps.length; ci++) {
        const cf = coatFlaps[ci];
        cf.pivot.rotation.x = 0.12 + (isMoving ? 0.25 : 0) + Math.sin(idleTime * (isMoving ? 9 : 2.4) + cf.phase) * 0.08;
      }
    }
    if (legendAuraGroup.visible) {
      for (let oi = 0; oi < auraOrbCount; oi++) {
        const ao = auraOrbs[oi];
        const oa = idleTime * 2.6 + (oi / auraOrbCount) * Math.PI * 2;
        ao.orb.position.set(Math.cos(oa) * 0.44, Math.sin(idleTime * 3.5 + oa) * 0.16, Math.sin(oa) * 0.44);
        ao.orb.rotation.y = oa;
      }
    }

    pelvis.position.y = pelvisY;
    spine.rotation.set(spineRotX, spineRotY, 0);
    head.rotation.set(headRotX, headRotY, 0);
    bowGroup.rotation.z = bowRotZ;
    setBowDraw(pullAmount);
  }

  function dispose() {
    mesh.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
    });
    Object.values(mats).forEach((m) => m.dispose());
  }

  return {
    mesh,
    setGender,
    applySkin,
    applyWing,
    triggerAttack,
    triggerDash,
    update,
    dispose,
  };
}