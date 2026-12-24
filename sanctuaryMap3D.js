(function(){
  let grp = null, loading = false, swayMeshes = [], _rc = null, _down = null, _orig = null, _gy = 0;

  async function loadGLB(THREE){
    if (loading) return;
    loading = true;
    const g = new THREE.Group();
    g.add(new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 1.1));
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.9);
    sun.position.set(120, 180, 90);
    g.add(sun);

    try {
      const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync('./fantasy_landscape_3.glb');
      const model = gltf.scene;

      // Auto-escala e centraliza com o chao em y = 0
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.z) || 1;
      const targetSize = 95;
      const sc = targetSize / maxDim;
      model.scale.setScalar(sc);
      model.position.set(-center.x * sc, -box.min.y * sc - 0.15, -center.z * sc);

      swayMeshes = [];
      model.traverse(o => {
        if (!o.isMesh) return;
        if (o.material) o.material.side = THREE.DoubleSide;
        const n = (o.name || '').toLowerCase();
        if (n.includes('grass') || n.includes('bush') || n.includes('leaf') || n.includes('foliage') || n.includes('plant') || n.includes('mato')) {
          o._baseRotZ = o.rotation.z;
          o._phase = Math.random() * Math.PI * 2;
          swayMeshes.push(o);
        }
      });
      g.add(model);
      console.log('Santuario GLB carregado:', size, 'vento em', swayMeshes.length, 'objetos');
    } catch (e) {
      console.error('Erro ao carregar fantasy_landscape_3.glb:', e);
    }
    return g;
  }

  setInterval(() => {
    const a3d = window.archer3d, THREE = window.THREE, st = window.state;
    if (!a3d || !a3d.scene || !THREE || !st) return;
    if (!grp && !loading) {
      loadGLB(THREE).then(g => {
        if (!g) return;
        grp = g; grp.visible = false;
        a3d.scene.add(grp);
      });
      return;
    }
    if (!grp) return;
    const inSanc = st.mode === 'sanctuary' && st.gameStarted && !st.gameOver;
    grp.visible = inSanc;
    if (inSanc) {
      a3d.scene.background = new THREE.Color(0x9bd2f5);
      if (a3d.camera && a3d.camera.far < 1500) { a3d.camera.far = 1500; a3d.camera.updateProjectionMatrix(); }
      if (a3d.fpCamera && a3d.fpCamera.far < 1500) { a3d.fpCamera.far = 1500; a3d.fpCamera.updateProjectionMatrix(); }
      if (a3d.campaignEnvGroup) a3d.campaignEnvGroup.visible = false;
      if (a3d.campaignGroup) a3d.campaignGroup.visible = false;
      if (Array.isArray(st.enemies) && st.enemies.length > 0) st.enemies.length = 0;
      if (st.camera && a3d.ppu) {
        const th = Math.atan2(a3d.camY || 1, a3d.camZ || 1);
        if (!_rc) { _rc = new THREE.Raycaster(); _down = new THREE.Vector3(0, -1, 0); _orig = new THREE.Vector3(0, 200, 0); }
        const _lim = 38 * a3d.ppu;
        if (st.player) { st.player.x = Math.max(-_lim, Math.min(_lim, st.player.x)); st.player.y = Math.max(-_lim, Math.min(_lim, st.player.y)); }
        st.camera.x = Math.max(-_lim, Math.min(_lim, st.camera.x));
        st.camera.y = Math.max(-_lim, Math.min(_lim, st.camera.y));
        grp.position.set(-st.camera.x / a3d.ppu, _gy, -st.camera.y / (a3d.ppu * (Math.sin(th) || 1)));
        grp.updateMatrixWorld(true);
        _rc.set(_orig, _down);
        const hits = _rc.intersectObject(grp, true);
        if (hits && hits.length > 0) {
          const dy = hits[0].point.y;
          _gy = Math.max(-6, Math.min(6, _gy - dy));
          grp.position.y = _gy;
        }
      }
      // Vento suave nos matos e folhagens
      const t = performance.now() * 0.0018;
      for (const m of swayMeshes) {
        m.rotation.z = m._baseRotZ + Math.sin(t + m._phase) * 0.06;
      }
    }
  }, 40);
})();
