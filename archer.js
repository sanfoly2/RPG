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
    wingCore: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.35, side: THREE.DoubleSide }),
    wingMid: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x1d4ed8, emissiveIntensity: 0.35, roughness: 0.4, side: THREE.DoubleSide }),
    wingOuter: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x0f172a, emissiveIntensity: 0.2, roughness: 0.5, side: THREE.DoubleSide }),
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
    new THREE.CylinderGeometry(0.15, 0.16, 0.18, 12),
    mats.leatherDark
  );
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Cinto e fivela
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.168, 0.06, 14),
    mats.leatherMid
  );
  belt.position.y = 0.05;
  belt.castShadow = true;
  pelvis.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.03), mats.gold);
  buckle.position.set(0, 0.05, 0.165);
  pelvis.add(buckle);

  // Vestido élfico feminino (oculto no masculino)
  const femDressGroup = new THREE.Group();
  femDressGroup.visible = false;
  const dressSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.30, 0.46, 14, 1, true),
    mats.clothGreen
  );
  dressSkirt.material = mats.clothGreen.clone();
  dressSkirt.material.side = THREE.DoubleSide;
  dressSkirt.position.y = -0.18;
  dressSkirt.castShadow = true;
  femDressGroup.add(dressSkirt);

  const dressTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.295, 0.018, 6, 16),
    mats.gold
  );
  dressTrim.rotation.x = Math.PI * 0.5;
  dressTrim.position.y = -0.405;
  femDressGroup.add(dressTrim);
  pelvis.add(femDressGroup);

  // --- PERNAS ARTICULADAS ---
  function buildLeg(sideSign) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.105, -0.05, 0);
    pelvis.add(hip);

    const thigh = createCapsuleLimb(0.072, 0.058, 0.42, mats.clothGreen, 10);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);

    // Joelheira metálica
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mats.metal);
    kneePad.scale.set(0.9, 1.05, 1.1);
    kneePad.position.z = 0.015;
    knee.add(kneePad);

    const shin = createCapsuleLimb(0.055, 0.044, 0.41, mats.leatherDark, 10);
    knee.add(shin);

    // Bota
    const foot = new THREE.Group();
    foot.position.y = -0.41;
    knee.add(foot);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.08, 0.21), mats.leatherDark);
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
    new THREE.CylinderGeometry(0.19, 0.145, 0.48, 12),
    mats.clothGreen
  );
  torso.position.y = 0.24;
  torso.scale.set(1.1, 1, 0.78);
  torso.castShadow = true;
  spine.add(torso);

  // Peitoral de couro reforçado
  const chestArmor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.16, 0.34, 12),
    mats.leatherMid
  );
  chestArmor.position.y = 0.28;
  chestArmor.scale.set(1.08, 1, 0.82);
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

  // Asas 3D nas costas
  const wingsGroup = new THREE.Group();
  wingsGroup.visible = false;
  wingsGroup.position.set(0, 0.36, -0.15);
  spine.add(wingsGroup);

  function buildWingSide(dir) {
    const wg = new THREE.Group();
    wg.position.set(dir * 0.08, 0, 0);
    const bladeSpecs = [
      { w: 0.44, h: 0.16, y: 0.14, rz: dir * 0.42, mat: mats.wingOuter },
      { w: 0.38, h: 0.14, y: 0.03, rz: dir * 0.18, mat: mats.wingMid },
      { w: 0.30, h: 0.11, y: -0.07, rz: dir * -0.08, mat: mats.wingCore }
    ];
    bladeSpecs.forEach((sp, bi) => {
      const geo = new THREE.PlaneGeometry(sp.w, sp.h);
      geo.translate(dir * sp.w * 0.5, 0, 0);
      const m = new THREE.Mesh(geo, sp.mat);
      m.position.set(0, sp.y, -bi * 0.015);
      m.rotation.z = sp.rz;
      m.rotation.y = -dir * 0.28;
      wg.add(m);
    });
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

  // --- BRAÇOS & OMBREIRAS ---
  function buildArm(sideSign) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.23, 0.44, 0);
    spine.add(shoulder);

    // Ombreira
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.leatherMid
    );
    pauldron.rotation.z = -sideSign * 0.35;
    pauldron.position.y = 0.02;
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const upperArm = createCapsuleLimb(0.052, 0.044, 0.28, mats.clothGreen, 10);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    const forearm = createCapsuleLimb(0.044, 0.036, 0.26, mats.leatherDark, 10);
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
  }

  function applySkin(skinObj) {
    if (!skinObj) return;
    if (skinObj.body) {
      mats.clothGreen.color.set(skinObj.body);
      dressSkirt.material.color.set(skinObj.body);
    }
    if (skinObj.theme) mats.capeGreen.color.set(skinObj.theme);
    if (skinObj.accent) mats.leatherMid.color.set(skinObj.accent);
    if (skinObj.pants) mats.leatherDark.color.set(skinObj.pants);
    if (skinObj.skin) mats.skin.color.set(skinObj.skin);
    if (skinObj.crown) {
      mats.crownMat.color.set(skinObj.crown);
      mats.crownMat.emissive.set(skinObj.theme || skinObj.crown);
      crownGroup.visible = true;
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
      const flap = Math.sin(idleTime * 4.5) * 0.16;
      leftWing.rotation.y = flap;
      rightWing.rotation.y = -flap;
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