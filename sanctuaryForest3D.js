(function(){
  let forestGroup = null;
  let loaded = false;
  let loading = false;

  // Gerador pseudo-aleatorio deterministico (mesmo mapa pra todo mundo!)
  let seed = 1337;
  function rand(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  async function buildForest(a3d, THREE){
    if (loading || loaded) return;
    loading = true;

    const grp = new THREE.Group();
    grp.name = 'sanctuaryForestGroup';

    // 1. Chao plano gigante (320x320) em y = 0 para 100 players
    const groundGeo = new THREE.PlaneGeometry(320, 320, 1, 1);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x5b8c3e,
      roughness: 0.92,
      metalness: 0.02
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    grp.add(ground);

    // 2. Luz natural de sol + ceu (para dar volume realista)
    const amb = new THREE.AmbientLight(0xffffff, 0.85);
    grp.add(amb);
    const hemi = new THREE.HemisphereLight(0xeef7ff, 0x4f7535, 1.35);
    grp.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4d6, 2.2);
    sun.position.set(50, 85, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 220;
    const d = 65;
    sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
    sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    grp.add(sun);

    try {
      const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();

      // Carrega os 3 GLBs em paralelo
      const [treeGltf, rockGltf, shrubGltf] = await Promise.all([
        loader.loadAsync('./maple_tree.glb'),
        loader.loadAsync('./rock.glb'),
        loader.loadAsync('./cliff_shrub_for_terrain.glb')
      ]);

      // Helper para achar primeira malha de um GLB (pra InstancedMesh)
      function firstMesh(root){
        let found = null;
        root.traverse(o => { if (!found && o.isMesh) found = o; });
        return found;
      }

      // 3. Arvores Maple (36 arvores em clareira aberta)
      const treeProto = treeGltf.scene;
      const tBox = new THREE.Box3().setFromObject(treeProto);
      const tSize = tBox.getSize(new THREE.Vector3());
      const tScaleBase = 9.0 / (tSize.y || 1);
      const tMinY = tBox.min.y;
      for (let i = 0; i < 10; i++) {
        const ang = rand() * Math.PI * 2;
        const r = 18 + rand() * 95; // deixa o centro (raio 18) livre pro spawn
        const t = treeProto.clone(true);
        const s = tScaleBase * (0.8 + rand() * 0.5);
        t.scale.setScalar(s);
        t.position.set(Math.cos(ang) * r, -tMinY * s, Math.sin(ang) * r);
        t.rotation.y = rand() * Math.PI * 2;
        grp.add(t);
      }

      // 4. Rochas com InstancedMesh (45 rochas, 1 draw call!)
      const rockMesh = firstMesh(rockGltf.scene);
      if (rockMesh) {
        const rBox = new THREE.Box3().setFromObject(rockMesh);
        const rSize = rBox.getSize(new THREE.Vector3());
        const rScaleBase = 2.2 / (Math.max(rSize.x, rSize.y, rSize.z) || 1);
        const rInst = new THREE.InstancedMesh(rockMesh.geometry, rockMesh.material, 28);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 28; i++) {
          const ang = rand() * Math.PI * 2;
          const r = 12 + rand() * 105;
          const s = rScaleBase * (0.65 + rand() * 1.1);
          dummy.position.set(Math.cos(ang) * r, -rBox.min.y * s * 0.5, Math.sin(ang) * r);
          dummy.rotation.set(0, rand() * Math.PI * 2, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          rInst.setMatrixAt(i, dummy.matrix);
        }
        rInst.instanceMatrix.needsUpdate = true;
        grp.add(rInst);
      }

      // 5. Arbustos com InstancedMesh (90 arbustos, 1 draw call!)
      const shrubMesh = firstMesh(shrubGltf.scene);
      if (shrubMesh) {
        const sBox = new THREE.Box3().setFromObject(shrubMesh);
        const sSize = sBox.getSize(new THREE.Vector3());
        const sScaleBase = 1.4 / (sSize.y || 1);
        const sInst = new THREE.InstancedMesh(shrubMesh.geometry, shrubMesh.material, 50);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 50; i++) {
          const ang = rand() * Math.PI * 2;
          const r = 9 + rand() * 108;
          const s = sScaleBase * (0.7 + rand() * 0.9);
          dummy.position.set(Math.cos(ang) * r, -sBox.min.y * s, Math.sin(ang) * r);
          dummy.rotation.set(0, rand() * Math.PI * 2, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          sInst.setMatrixAt(i, dummy.matrix);
        }
        sInst.instanceMatrix.needsUpdate = true;
        grp.add(sInst);
      }

      a3d.scene.add(grp);
      forestGroup = grp;
      loaded = true;
      console.log('Santuario 3D carregado: 10 arvores, 28 rochas, 50 arbustos!');
    } catch (e) {
      console.error('Erro ao carregar floresta do Santuario:', e);
    }
    loading = false;
  }

  function tick(){
    requestAnimationFrame(tick);
    const a3d = window.archer3d, THREE = window.THREE, st = window.state;
    if (!a3d || !a3d.scene || !THREE || !st) return;

    const inSanctuary = (st.mode === 'sanctuary' && st.gameStarted && !st.gameOver);
    if (inSanctuary && !loaded && !loading) {
      buildForest(a3d, THREE);
    }
    if (forestGroup) {
      forestGroup.visible = inSanctuary;
    }
    const c2d = document.getElementById('c');
    const c3d = document.getElementById('c3d');
    if (inSanctuary) {
      if (c2d && c2d.style.opacity !== '0') c2d.style.opacity = '0';
      if (c3d && c3d.style.display !== 'block') c3d.style.display = 'block';
    } else {
      if (c2d && c2d.style.opacity === '0') c2d.style.opacity = '1';
    }
  }
  tick();
})();
