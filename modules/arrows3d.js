// === arrows3d.js: Flechas 3D 100% fluidas e independentes para a IA ===
(function () {
  const active = [];
  let lastTime = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (!active.length || !window.__a3d || !window.__a3d.scene) return;

    for (let i = active.length - 1; i >= 0; i--) {
      const a = active[i];
      a.life -= dt;
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      a.mesh.position.set(a.x, 0.72, a.z);
      if (a.life <= 0) {
        window.__a3d.scene.remove(a.mesh);
        active.splice(i, 1);
      }
    }
  }
  requestAnimationFrame(tick);

  window.spawnSmoothArrow3D = function (worldX, worldY, ang, isMulti, a3d, w23, T) {
    if (a3d) window.__a3d = a3d;
    if (!a3d || !a3d.ready || !a3d.scene || !T || typeof w23 !== 'function') return;

    const p = w23(worldX, worldY);
    const color = isMulti ? 0x38bdf8 : 0xff5252;
    const grp = new T.Group();

    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.045, 0.045, isMulti ? 1.7 : 1.35, 6),
      new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95 })
    );
    grp.add(shaft);

    const tip = new T.Mesh(
      new T.ConeGeometry(0.11, 0.35, 6),
      new T.MeshBasicMaterial({ color: 0xffffff })
    );
    tip.position.y = (isMulti ? 0.85 : 0.68);
    grp.add(tip);

    const dir = new T.Vector3(Math.cos(ang), 0, Math.sin(ang)).normalize();
    grp.position.set(p.wx, 0.72, p.wz);
    grp.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);

    a3d.scene.add(grp);
    const speed3D = 12.5;
    active.push({
      mesh: grp,
      x: p.wx,
      z: p.wz,
      vx: dir.x * speed3D,
      vz: dir.z * speed3D,
      life: 1.4
    });
  };
})();
