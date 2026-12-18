export const BOSS_DEF = {"tier":2,"id":"boss_02_cavaleiro_forja","name":"Cavaleiro da Forja Negra","body":2565930,"glow":16734751,"weapon":"greatsword","height":2.5};

export function createBossMesh(THREE) {
  const wrap = new THREE.Group();
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 2565930, roughness: 0.48, metalness: 0.35 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.35, metalness: 0.65 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 16734751, emissive: 16734751, emissiveIntensity: 1.5, roughness: 0.2 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.72, 6, 14), bodyMat);
  torso.position.y = 1.12;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.46), armorMat);
  chest.position.y = 1.22;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
  core.position.set(0, 1.24, 0.26);
  const shL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), armorMat);
  const shR = shL.clone();
  shL.position.set(-0.54, 1.44, 0);
  shR.position.set(0.54, 1.44, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), armorMat);
  head.position.y = 1.78;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 6), glowMat);
  crown.position.y = 2.08;
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.5, 5, 10), armorMat);
  const legR = legL.clone();
  legL.position.set(-0.2, 0.36, 0);
  legR.position.set(0.2, 0.36, 0);
  root.add(torso, chest, core, shL, shR, head, crown, legL, legR);

  const wGrp = new THREE.Group();
  wGrp.position.set(0.62, 1.15, 0.22);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.75, 8), armorMat);
  wGrp.add(shaft);
  if ("greatsword" === "hammer") {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.34), glowMat);
    h.position.y = 0.85;
    wGrp.add(h);
  } else if ("greatsword" === "greatsword" || "greatsword" === "halberd") {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.45, 0.06), glowMat);
    b.position.y = 0.72;
    wGrp.add(b);
  } else if ("greatsword" === "axe") {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 6), glowMat);
    b.rotation.x = Math.PI / 2;
    b.position.y = 0.74;
    wGrp.add(b);
  } else if ("greatsword" === "trident") {
    for (const dx of [-0.14, 0, 0.14]) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.42, 6), glowMat);
      p.position.set(dx, 0.96, 0);
      wGrp.add(p);
    }
  } else {
    const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), glowMat);
    o.position.y = 0.92;
    wGrp.add(o);
  }
  root.add(wGrp);

  wrap.add(root);
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  root.scale.setScalar(size.y > 0 ? 2.5 / size.y : 1);
  wrap.updateMatrixWorld(true);
  box.setFromObject(root);
  box.getCenter(center);
  root.position.set(-center.x, -box.min.y, -center.z);
  wrap.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return wrap;
}
