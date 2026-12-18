const MOBS = [
  { body: 0x5c6b54, trim: 0x3f3f46, glow: 0xf59e0b, weapon: "club", h: 1.75 },
  { body: 0x3b4d3b, trim: 0x1f2937, glow: 0x34d399, weapon: "bow", h: 1.58 },
  { body: 0x312e81, trim: 0x1e293b, glow: 0x38bdf8, weapon: "staff", h: 1.58 }
];
const BOSSES = [
  { body: 0x52634c, trim: 0x3f3f46, glow: 0xf59e0b, weapon: "hammer", h: 2.65 },
  { body: 0x27272a, trim: 0x18181b, glow: 0xff5a1f, weapon: "greatsword", h: 2.65 },
  { body: 0x1e1b4b, trim: 0x0f172a, glow: 0x38bdf8, weapon: "orb", h: 2.65 },
  { body: 0x14532d, trim: 0x1f2937, glow: 0x4ade80, weapon: "bow", h: 2.65 },
  { body: 0x0c4a6e, trim: 0x1e293b, glow: 0x22d3ee, weapon: "trident", h: 2.65 },
  { body: 0x18181b, trim: 0x2e1065, glow: 0xc084fc, weapon: "crystal", h: 2.65 },
  { body: 0x78350f, trim: 0x27272a, glow: 0xf97316, weapon: "axe", h: 2.65 },
  { body: 0x92400e, trim: 0x451a03, glow: 0xfde047, weapon: "halberd", h: 2.8 }
];
export function buildSyncC3DUnit(THREE, isBoss, idx) {
  if (!THREE) return null;
  const list = isBoss ? BOSSES : MOBS;
  const d = list[Math.abs(idx) % list.length];
  const wrap = new THREE.Group();
  const root = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ color: d.body, roughness: 0.52, metalness: 0.28 });
  const tm = new THREE.MeshStandardMaterial({ color: d.trim, roughness: 0.38, metalness: 0.55 });
  const wm = new THREE.MeshStandardMaterial({ color: 0x4b321d, roughness: 0.86, metalness: 0.06 });
  const gm = new THREE.MeshStandardMaterial({ color: d.glow, emissive: d.glow, emissiveIntensity: 1.7, roughness: 0.2 });
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(isBoss ? 0.14 : 0.11, 0.44, 5, 10), tm);
  const legR = legL.clone();
  legL.position.set(-0.17, 0.36, 0);
  legR.position.set(0.17, 0.36, 0);
  const torso = new THREE.Mesh(
    d.weapon === "club" ? new THREE.DodecahedronGeometry(0.46, 1) : new THREE.CapsuleGeometry(isBoss ? 0.3 : 0.22, 0.5, 6, 12),
    bm
  );
  torso.position.y = 1.06;
  const head = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 0.22 : 0.18, 12, 12), tm);
  head.position.y = 1.62;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(isBoss ? 0.16 : 0.11, 0), gm);
  core.position.set(0, 1.1, isBoss ? 0.32 : 0.24);
  const armR = new THREE.Group();
  armR.position.set(isBoss ? 0.52 : 0.42, 1.24, 0.12);
  const wMat = (d.weapon === "club" || d.weapon === "bow" || d.weapon === "staff") ? wm : gm;
  const weaponMesh = new THREE.Mesh(new THREE.CylinderGeometry(d.weapon === "club" ? 0.11 : 0.04, 0.04, isBoss ? 1.75 : 1.4, 8), wMat);
  weaponMesh.position.set(0, -0.2, 0.25);
  weaponMesh.rotation.x = 0.45;
  armR.add(weaponMesh);
  root.add(legL, legR, torso, head, core, armR);
  if (isBoss) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 6), gm);
    crown.position.y = 1.94;
    root.add(crown);
  }
  wrap.add(root);
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const sz = new THREE.Vector3();
  const ct = new THREE.Vector3();
  box.getSize(sz);
  root.scale.setScalar(sz.y > 0 ? d.h / sz.y : 1);
  wrap.updateMatrixWorld(true);
  box.setFromObject(root);
  box.getCenter(ct);
  root.position.set(-ct.x, -box.min.y, -ct.z);
  wrap.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  wrap.userData.updateC3D = (t) => {
    const w = Math.sin(t * 5.2);
    legL.rotation.x = w * 0.4;
    legR.rotation.x = -w * 0.4;
    armR.rotation.x = w * 0.28 - 0.16;
    core.rotation.y = t * 2.0;
  };
  return wrap;
}
