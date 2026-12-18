const MOBS = [
  { body: 0x5c6b54, trim: 0x3b3f46, glow: 0xf59e0b, weapon: "club", h: 1.55 },
  { body: 0x3b4d3b, trim: 0x1f2937, glow: 0x34d399, weapon: "bow", h: 1.48 },
  { body: 0x312e81, trim: 0x1e293b, glow: 0x38bdf8, weapon: "staff", h: 1.48 }
];
const BOSSES = [
  { body: 0x52634c, trim: 0x3f3f46, glow: 0xf59e0b, weapon: "hammer", h: 2.35 },
  { body: 0x27272a, trim: 0x18181b, glow: 0xff5a1f, weapon: "greatsword", h: 2.35 },
  { body: 0x1e1b4b, trim: 0x0f172a, glow: 0x38bdf8, weapon: "orb", h: 2.35 },
  { body: 0x14532d, trim: 0x1f2937, glow: 0x4ade80, weapon: "bow", h: 2.35 },
  { body: 0x0c4a6e, trim: 0x1e293b, glow: 0x22d3ee, weapon: "trident", h: 2.35 },
  { body: 0x18181b, trim: 0x2e1065, glow: 0xc084fc, weapon: "crystal", h: 2.35 },
  { body: 0x78350f, trim: 0x27272a, glow: 0xf97316, weapon: "axe", h: 2.35 },
  { body: 0x92400e, trim: 0x451a03, glow: 0xfde047, weapon: "halberd", h: 2.5 }
];
export function buildSyncC3DUnit(THREE, isBoss, idx) {
  if (!THREE) return null;
  const list = isBoss ? BOSSES : MOBS;
  const d = list[Math.abs(Number(idx) || 0) % list.length];
  const wrap = new THREE.Group();
  const root = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ color: d.body, roughness: 0.56, metalness: 0.25 });
  const tm = new THREE.MeshStandardMaterial({ color: d.trim, roughness: 0.4, metalness: 0.5 });
  const wm = new THREE.MeshStandardMaterial({ color: 0x5a3921, roughness: 0.85, metalness: 0.05 });
  const gm = new THREE.MeshStandardMaterial({ color: d.glow, emissive: d.glow, emissiveIntensity: 1.8, roughness: 0.2 });

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), tm);
  const legR = legL.clone();
  legL.position.set(-0.14, 0.28, 0);
  legR.position.set(0.14, 0.28, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(d.weapon === "club" ? 0.56 : 0.42, 0.58, 0.28), bm);
  torso.position.y = 0.86;
  const shL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.28), tm);
  const shR = shL.clone();
  shL.position.set(d.weapon === "club" ? -0.39 : -0.31, 1.04, 0);
  shR.position.set(d.weapon === "club" ? 0.39 : 0.31, 1.04, 0);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), tm);
  head.position.set(0, 1.32, 0.02);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.04), gm);
  visor.position.set(0, 1.33, 0.14);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(isBoss ? 0.12 : 0.08, 0), gm);
  core.position.set(0, 0.9, 0.17);

  const armR = new THREE.Group();
  armR.position.set(d.weapon === "club" ? 0.42 : 0.34, 1.0, 0.06);
  const wMat = (d.weapon === "club" || d.weapon === "bow" || d.weapon === "staff") ? wm : gm;
  const weap = new THREE.Mesh(new THREE.CylinderGeometry(d.weapon === "club" ? 0.075 : 0.032, 0.03, isBoss ? 1.55 : 1.2, 8), wMat);
  weap.position.set(0, -0.1, 0.34);
  weap.rotation.x = 0.85;
  armR.add(weap);

  root.add(legL, legR, torso, shL, shR, head, visor, core, armR);
  if (isBoss) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 6), gm);
    crown.position.set(0, 1.58, 0.02);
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

  const ringGeo = new THREE.RingGeometry(isBoss ? 0.9 : 0.45, isBoss ? 1.22 : 0.62, 28);
  const ringMat = new THREE.MeshBasicMaterial({ color: d.glow, side: THREE.DoubleSide, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  wrap.add(ring);

  wrap.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  wrap.userData.updateC3D = (t) => {
    const w = Math.sin(t * 5.6);
    legL.rotation.x = w * 0.42;
    legR.rotation.x = -w * 0.42;
    armR.rotation.x = w * 0.35 - 0.15;
    core.rotation.y = t * 2.2;
    const pulse = (t * (isBoss ? 0.95 : 0.7)) % 1;
    ring.scale.setScalar(0.75 + pulse * (isBoss ? 1.65 : 1.15));
    ringMat.opacity = (1 - pulse) * (isBoss ? 0.72 : 0.48);
  };
  return wrap;
}
