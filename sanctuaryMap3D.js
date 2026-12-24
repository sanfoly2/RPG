(function(){
  let sScene = null, sCam = null, sMap = null, loading = false;
  let rc = null, down = null, orig = null;
  let px = 0, pz = 0, py = 0, yaw = 0, camAng = 0;

  async function initScene(THREE){
    if (loading) return;
    loading = true;
    const sc = new THREE.Scene();
    sc.background = new THREE.Color(0x9bd2f5);
    sc.fog = new THREE.FogExp2(0xc4e0f4, 0.001);

    const cam = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.2, 500);
    sc.add(new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 1.15));
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
    sun.position.set(60, 100, 45);
    sc.add(sun);

    rc = new THREE.Raycaster();
    down = new THREE.Vector3(0, -1, 0);
    orig = new THREE.Vector3();

    try {
      const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().loadAsync('./fantasy_landscape_3.glb');
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scVal = 55 / (Math.max(size.x, size.z) || 1);
      model.scale.setScalar(scVal);
      model.position.set(-center.x * scVal, -box.min.y * scVal, -center.z * scVal);
      model.traverse(o => { if (o.isMesh && o.material) o.material.side = THREE.DoubleSide; });
      sc.add(model);
      sMap = model;
      px = 0; pz = 0; py = groundY(0, 0);
    } catch (e) { console.error('Erro GLB:', e); }

    sScene = sc;
    sCam = cam;
  }

  function groundY(x, z){
    if (!sMap || !rc) return py;
    orig.set(x, 120, z);
    rc.set(orig, down);
    const hits = rc.intersectObject(sMap, true);
    return (hits && hits.length > 0) ? hits[hits.length - 1].point.y : py;
  }

  let lastT = performance.now();
  function loop(){
    requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    const a3d = window.archer3d, THREE = window.THREE, st = window.state;
    if (!a3d || !a3d.renderer || !THREE || !st) return;
    if (st.mode !== 'sanctuary' || !st.gameStarted || st.gameOver) return;

    if (!sScene && !loading) { initScene(THREE); return; }
    if (!sScene || !sCam || !sMap) return;

    // Move o heroi sincronizando com state.player do game.js (joystick/teclado)
    let isMoving = false;
    if (st.player) {
      const tx = (st.player.x || 0) / 20;
      const tz = (st.player.y || 0) / 20;
      const dx = tx - px, dz = tz - pz;
      const d = Math.hypot(dx, dz);
      if (d > 0.02) {
        px = Math.max(-24, Math.min(24, tx));
        pz = Math.max(-24, Math.min(24, tz));
        yaw = Math.atan2(dx, dz);
        isMoving = true;
      } else if (typeof st.player.facing === 'number') {
        yaw = st.player.facing;
      }
    }

    const targetY = groundY(px, pz);
    py += (targetY - py) * Math.min(1, dt * 14);

    if (a3d.archer && a3d.archer.mesh) {
      if (a3d.archer.mesh.parent !== sScene) sScene.add(a3d.archer.mesh);
      a3d.archer.mesh.visible = true;
      a3d.archer.mesh.position.set(px, py, pz);
      a3d.archer.mesh.rotation.y = yaw;
      if (typeof a3d.archer.update === 'function') a3d.archer.update(dt, isMoving, false, 1, 0);
    }

    // Camera 3D seguindo atras e acima do heroi (nunca embaixo do chao)
    const dist = 7.5, height = 4.2;
    const cx = px - Math.sin(camAng) * dist;
    const cz = pz - Math.cos(camAng) * dist;
    const cy = Math.max(py + height, groundY(cx, cz) + 3.0);
    sCam.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 6));
    sCam.lookAt(px, py + 1.4, pz);
    sCam.aspect = innerWidth / innerHeight;
    sCam.updateProjectionMatrix();

    // Esconde o canvas 2D antigo enquanto estiver no Santuario
    const c2d = document.getElementById('c');
    if (c2d && c2d !== a3d.canvas && c2d.style.opacity !== '0') c2d.style.opacity = '0';
    if (a3d.canvas) {
      a3d.canvas.style.display = 'block';
      a3d.canvas.style.position = 'fixed';
      a3d.canvas.style.inset = '0';
      a3d.canvas.style.zIndex = '1';
      a3d.canvas.style.pointerEvents = 'none';
    }
    a3d.renderer.render(sScene, sCam);
  }
  loop();
})();
