export const MOB_DEF = {"id":"golem_madeira","name":"Golem de Musgo e Madeira","body":6056788,"trim":4144966,"glow":16096779,"weapon":"club","height":1.5};

export function createMobMesh(THREE) {
  const wrap = new THREE.Group();
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 6056788, roughness: 0.6, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 4144966, roughness: 0.45, metalness: 0.45 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 16096779, emissive: 16096779, emissiveIntensity: 1.35, roughness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a321f, roughness: 0.85, metalness: 0.05 });

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.45, 5, 10), bodyMat);
  const legR = legL.clone();
  legL.position.set(-0.16, 0.34, 0);
  legR.position.set(0.16, 0.34, 0);
  root.add(legL, legR);

  if ("club" === "club") {
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), bodyMat);
    torso.scale.set(1.15, 1.05, 0.85);
    torso.position.y = 1.02;
    const shL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), bodyMat);
    const shR = shL.clone();
    shL.position.set(-0.52, 1.24, 0);
    shR.position.set(0.52, 1.24, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.3), bodyMat);
    head.position.set(0, 1.52, 0.05);
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
    rune.position.set(0, 1.06, 0.38);
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.05, 1.35, 8), woodMat);
    club.position.set(0.62, 0.86, 0.28);
    club.rotation.x = 0.28;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 14), trimMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0.62, 1.25, 0.39);
    root.add(torso, shL, shR, head, rune, club, band);
  } else if ("club" === "bow") {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.52, 6, 12), bodyMat);
    torso.position.y = 0.96;
    const cape = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.9, 10, 1, true), trimMat);
    cape.position.set(0, 0.86, -0.14);
    cape.rotation.x = 0.22;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), trimMat);
    head.position.y = 1.48;
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.52, 8), woodMat);
    quiver.position.set(-0.18, 1.16, -0.2);
    quiver.rotation.z = 0.35;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 20, Math.PI * 1.15), woodMat);
    bow.position.set(0.34, 1.02, 0.24);
    bow.rotation.set(0, Math.PI / 2, -Math.PI * 0.57);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), glowMat);
    arrowTip.position.set(0.34, 1.02, 0.62);
    arrowTip.rotation.x = Math.PI / 2;
    root.add(torso, cape, head, quiver, bow, arrowTip);
  } else {
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.18, 14), bodyMat);
    robe.position.y = 0.72;
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.22, 12), trimMat);
    shoulders.position.y = 1.24;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), trimMat);
    head.position.y = 1.5;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 1.55, 8), woodMat);
    staff.position.set(0.38, 0.92, 0.16);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 1), glowMat);
    orb.position.set(0.38, 1.74, 0.16);
    root.add(robe, shoulders, head, staff, orb);
  }

  wrap.add(root);
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  root.scale.setScalar(size.y > 0 ? 1.5 / size.y : 1);
  wrap.updateMatrixWorld(true);
  box.setFromObject(root);
  box.getCenter(center);
  root.position.set(-center.x, -box.min.y, -center.z);
  wrap.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return wrap;
}
