export function makeNoiseTex(THREE, hex, grain = 26, size = 128) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const ctx = cv.getContext("2d");
  const r0 = (hex >> 16) & 255, g0 = (hex >> 8) & 255, b0 = hex & 255;
  ctx.fillStyle = "rgb(" + r0 + "," + g0 + "," + b0 + ")";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const d = (Math.random() - 0.5) * grain * 2;
    const r = Math.max(0, Math.min(255, Math.round(r0 + d)));
    const g = Math.max(0, Math.min(255, Math.round(g0 + d)));
    const b = Math.max(0, Math.min(255, Math.round(b0 + d)));
    ctx.fillStyle = "rgba(" + r + "," + g + "," + b + ",0.55)";
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildDetailedUnit(THREE, def, isBoss) {
  const wrap = new THREE.Group();
  const root = new THREE.Group();
  const bodyTex = makeNoiseTex(THREE, def.body, isBoss ? 30 : 34);
  const trimTex = makeNoiseTex(THREE, def.trim || 0x27272a, 24);
  const woodTex = makeNoiseTex(THREE, 0x4b321d, 32);
  const bodyMat = new THREE.MeshStandardMaterial({ map: bodyTex, bumpMap: bodyTex, bumpScale: 0.045, roughness: isBoss ? 0.44 : 0.68, metalness: isBoss ? 0.35 : 0.14 });
  const trimMat = new THREE.MeshStandardMaterial({ map: trimTex, bumpMap: trimTex, bumpScale: 0.03, roughness: 0.38, metalness: 0.58 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, bumpMap: woodTex, bumpScale: 0.06, roughness: 0.88, metalness: 0.06 });
  const mossMat = new THREE.MeshStandardMaterial({ map: makeNoiseTex(THREE, 0x3f6212, 28), roughness: 0.9, metalness: 0.02 });
  const glowMat = new THREE.MeshStandardMaterial({ color: def.glow, emissive: def.glow, emissiveIntensity: 1.7, roughness: 0.18, metalness: 0.1 });

  const hip = new THREE.Group();
  hip.position.y = 0.72;
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(isBoss ? 0.14 : 0.11, 0.44, 6, 12), trimMat);
  const legR = legL.clone();
  legL.position.set(-0.17, -0.34, 0);
  legR.position.set(0.17, -0.34, 0);
  hip.add(legL, legR);

  const spine = new THREE.Group();
  spine.position.y = 0.06;
  hip.add(spine);

  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(isBoss ? -0.52 : -0.42, 0.56, 0);
  armR.position.set(isBoss ? 0.52 : 0.42, 0.56, 0);
  const limbL = new THREE.Mesh(new THREE.CapsuleGeometry(isBoss ? 0.12 : 0.095, 0.46, 5, 10), bodyMat);
  const limbR = limbL.clone();
  limbL.position.y = -0.24;
  limbR.position.y = -0.24;
  armL.add(limbL);
  armR.add(limbR);
  spine.add(armL, armR);

  let core = null;
  if (def.weapon === "club") {
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), bodyMat);
    torso.scale.set(1.22, 1.06, 0.88);
    torso.position.y = 0.36;
    const mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), mossMat);
    mossCap.scale.set(1.3, 0.36, 0.92);
    mossCap.position.set(-0.12, 0.72, 0);
    armL.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), bodyMat));
    armR.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), bodyMat));
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 1), bodyMat);
    head.position.set(0, 0.84, 0.08);
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
    core.position.set(0, 0.38, 0.38);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.055, 1.48, 9), woodMat);
    staff.position.set(0.06, -0.35, 0.28);
    staff.rotation.x = 0.45;
    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.024, 6, 16), trimMat);
    band1.rotation.x = Math.PI / 2;
    band1.position.y = 0.38;
    const band2 = band1.clone();
    band2.position.y = -0.18;
    staff.add(band1, band2);
    armR.add(staff);
    spine.add(torso, mossCap, head, core);
  } else {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(isBoss ? 0.28 : 0.21, 0.48, 6, 14), bodyMat);
    torso.position.y = 0.34;
    const cape = new THREE.Mesh(new THREE.ConeGeometry(isBoss ? 0.48 : 0.36, 0.92, 12, 1, true), trimMat);
    cape.position.set(0, 0.2, -0.14);
    cape.rotation.x = 0.2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 0.2 : 0.17, 14, 14), trimMat);
    head.position.set(0, 0.82, 0.02);
    core = new THREE.Mesh(new THREE.OctahedronGeometry(isBoss ? 0.15 : 0.1, 1), glowMat);
    core.position.set(0, 0.38, isBoss ? 0.28 : 0.2);
    spine.add(torso, cape, head, core);
    if (isBoss) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.28, 6), glowMat);
      crown.position.set(0, 1.12, 0.02);
      spine.add(crown);
    }
    const wHolder = new THREE.Group();
    wHolder.position.set(0.04, -0.32, 0.2);
    if (def.weapon === "bow") {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 22, Math.PI * 1.15), woodMat);
      bow.rotation.set(0, Math.PI / 2, -Math.PI * 0.57);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), glowMat);
      tip.position.set(0, 0, 0.34);
      tip.rotation.x = Math.PI / 2;
      wHolder.add(bow, tip);
    } else if (def.weapon === "hammer") {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 1.65, 8), woodMat);
      const headH = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.36), glowMat);
      headH.position.y = 0.82;
      wHolder.add(shaft, headH);
    } else if (def.weapon === "greatsword" || def.weapon === "halberd") {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.5, 8), trimMat);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 0.06), glowMat);
      blade.position.y = 0.68;
      wHolder.add(shaft, blade);
    } else if (def.weapon === "axe") {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 8), woodMat);
      const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 6), glowMat);
      blade.rotation.x = Math.PI / 2;
      blade.position.y = 0.72;
      wHolder.add(shaft, blade);
    } else if (def.weapon === "trident") {
      wHolder.add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.7, 8), trimMat));
      for (const dx of [-0.14, 0, 0.14]) {
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.44, 6), glowMat);
        p.position.set(dx, 0.96, 0);
        wHolder.add(p);
      }
    } else {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 1.52, 8), woodMat);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(isBoss ? 0.2 : 0.13, 1), glowMat);
      orb.position.y = 0.84;
      wHolder.add(staff, orb);
    }
    armR.add(wHolder);
  }

  root.add(hip);
  wrap.add(root);
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  root.scale.setScalar(size.y > 0 ? (def.height || (isBoss ? 2.5 : 1.55)) / size.y : 1);
  wrap.updateMatrixWorld(true);
  box.setFromObject(root);
  box.getCenter(center);
  root.position.set(-center.x, -box.min.y, -center.z);
  wrap.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });

  const seed = Math.random() * 10;
  wrap.userData.updateC3D = (tSec) => {
    const t = tSec + seed;
    const stride = Math.sin(t * (def.weapon === "club" ? 4.4 : 6.0));
    legL.rotation.x = stride * 0.42;
    legR.rotation.x = -stride * 0.42;
    armL.rotation.x = -stride * 0.34;
    armR.rotation.x = stride * 0.28 - 0.18;
    spine.rotation.y = stride * 0.09;
    spine.position.y = 0.06 + Math.abs(Math.cos(t * 4.4)) * 0.035;
    if (core) {
      core.rotation.y = t * 1.9;
      core.scale.setScalar(0.92 + Math.sin(t * 4.2) * 0.12);
    }
  };
  return wrap;
}
