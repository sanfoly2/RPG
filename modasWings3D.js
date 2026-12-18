(function () {
  const WING_URL = './assets/modas/butterfly_wings.glb';
  const STORAGE_KEY = 'rpg_modas_wings_equipped';

  const CLASS_FIT = {
    archer:  { scale: 1.05, pos: [0, 1.30, -0.18], rot: [0.08, Math.PI, 0] },
    warrior: { scale: 1.18, pos: [0, 1.36, -0.24], rot: [0.06, Math.PI, 0] },
    mage:    { scale: 1.08, pos: [0, 1.32, -0.20], rot: [0.07, Math.PI, 0] },
  };

  let equipped = localStorage.getItem(STORAGE_KEY) !== '0';
  let wingRoot = null;
  let wingPivot = null;
  let wingLight = null;
  let loading = false;
  let attachedTo = null;

  function detectClass() {
    const cls = String(
      (window.state && (window.state.heroClass || (window.state.player && window.state.player.classId))) ||
      window.selectedClass ||
      'archer'
    ).toLowerCase();
    if (cls.includes('warr') || cls.includes('guerr')) return 'warrior';
    if (cls.includes('mag')) return 'mage';
    return 'archer';
  }

  function findHeroRoot() {
    if (typeof window.archer3d !== 'undefined' && window.archer3d && window.archer3d.mesh) {
      return window.archer3d.mesh;
    }
    if (window.state && window.state.player && window.state.player.mesh3d) {
      return window.state.player.mesh3d;
    }
    return null;
  }

  function findBackBone(hero) {
    let found = null;
    hero.traverse((obj) => {
      if (found || !obj.isBone) return;
      if (/upperchest|spine2|spine1|chest/i.test(obj.name || '')) found = obj;
    });
    return found || hero;
  }

  function enhanceMaterials(model) {
    model.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (m.color) {
          m.emissive = m.emissive || m.color.clone();
          m.emissive.copy(m.color).multiplyScalar(0.32);
          m.emissiveIntensity = 1.15;
        }
        if (typeof m.roughness === 'number') m.roughness = Math.min(m.roughness, 0.28);
        if (typeof m.metalness === 'number') m.metalness = Math.max(m.metalness, 0.22);
        if (typeof m.envMapIntensity === 'number') m.envMapIntensity = 1.8;
        m.side = 2; // DoubleSide para brilho nos dois lados da asa
        m.needsUpdate = true;
      });
      child.castShadow = false;
      child.receiveShadow = false;
    });
  }

  function ensureLoaded(THREE, GLTFLoader) {
    if (wingRoot || loading || !GLTFLoader) return;
    loading = true;
    const loader = new GLTFLoader();
    loader.load(
      WING_URL,
      (gltf) => {
        loading = false;
        const model = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!model) return;

        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const norm = 1.45 / maxDim;

        model.scale.setScalar(norm);
        model.position.set(-center.x * norm, -center.y * norm, -center.z * norm);
        enhanceMaterials(model);

        wingRoot = new THREE.Group();
        wingPivot = new THREE.Group();
        wingPivot.add(model);
        wingRoot.add(wingPivot);

        wingLight = new THREE.PointLight(0x9be7ff, 1.35, 4.5, 1.6);
        wingLight.position.set(0, 0.1, -0.25);
        wingRoot.add(wingLight);
      },
      undefined,
      () => { loading = false; }
    );
  }

  function createToggleBtn() {
    if (document.getElementById('modasWingsBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'modasWingsBtn';
    btn.type = 'button';
    btn.style.cssText =
      'position:fixed;top:12px;left:12px;z-index:9998;padding:5px 10px;border-radius:10px;' +
      'border:1px solid rgba(155,231,255,0.55);background:rgba(15,23,42,0.72);color:#e0f2fe;' +
      'font-size:11px;font-weight:800;cursor:pointer;backdrop-filter:blur(4px);';
    const syncLabel = () => {
      btn.textContent = equipped ? '🦋 Asa: ON' : '🦋 Asa: OFF';
      btn.style.opacity = equipped ? '0.92' : '0.6';
    };
    btn.onclick = () => {
      equipped = !equipped;
      localStorage.setItem(STORAGE_KEY, equipped ? '1' : '0');
      if (wingRoot) wingRoot.visible = equipped;
      syncLabel();
    };
    syncLabel();
    document.body.appendChild(btn);
  }

  function tick(now) {
    requestAnimationFrame(tick);
    const THREE = window.THREE;
    const GLTFLoader = window.GLTFLoader || (THREE && THREE.GLTFLoader);
    if (!THREE || !GLTFLoader) return;

    ensureLoaded(THREE, GLTFLoader);
    if (!wingRoot) return;

    const hero = findHeroRoot();
    if (!hero) return;

    const target = findBackBone(hero);
    if (attachedTo !== target) {
      target.add(wingRoot);
      attachedTo = target;
    }

    const fit = CLASS_FIT[detectClass()] || CLASS_FIT.archer;
    const isBone = target !== hero;
    wingRoot.scale.setScalar(fit.scale);
    wingRoot.position.set(
      fit.pos[0],
      isBone ? 0.14 : fit.pos[1],
      isBone ? -0.14 : fit.pos[2]
    );
    wingRoot.rotation.set(fit.rot[0], fit.rot[1], fit.rot[2]);
    wingRoot.visible = equipped;

    if (equipped && wingPivot) {
      const t = (now || performance.now()) * 0.001;
      const flap = Math.sin(t * 3.8) * 0.22 + Math.sin(t * 7.6) * 0.04;
      wingPivot.rotation.y = flap * 0.45;
      wingPivot.rotation.x = Math.cos(t * 3.8) * 0.09;
      wingPivot.position.y = Math.sin(t * 2.4) * 0.035;
      if (wingLight) wingLight.intensity = 1.15 + Math.sin(t * 4.2) * 0.35;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      createToggleBtn();
      requestAnimationFrame(tick);
    });
  } else {
    createToggleBtn();
    requestAnimationFrame(tick);
  }
})();
