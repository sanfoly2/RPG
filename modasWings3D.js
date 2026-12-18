(function () {
  const WING_URL = './assets/modas/butterfly_wings.glb';
  const STORAGE_KEY = 'rpg_modas_wings_equipped';
  const FIT_KEY = 'rpg_modas_wings_fit_v1';

  const DEFAULT_FIT = {
    archer:  { scale: 1.05, y: 1.30, z: -0.18, rotX: 0.08 },
    warrior: { scale: 1.18, y: 1.36, z: -0.24, rotX: 0.06 },
    mage:    { scale: 1.08, y: 1.32, z: -0.20, rotX: 0.07 },
  };

  function loadFits() {
    try {
      const saved = JSON.parse(localStorage.getItem(FIT_KEY) || '{}');
      return {
        archer:  { ...DEFAULT_FIT.archer,  ...(saved.archer  || {}) },
        warrior: { ...DEFAULT_FIT.warrior, ...(saved.warrior || {}) },
        mage:    { ...DEFAULT_FIT.mage,    ...(saved.mage    || {}) },
      };
    } catch (_) {
      return JSON.parse(JSON.stringify(DEFAULT_FIT));
    }
  }

  let fits = loadFits();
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

  function classLabel(cls) {
    if (cls === 'warrior') return 'Guerreira';
    if (cls === 'mage') return 'Mago';
    return 'Arqueira';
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
        m.side = 2;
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
    if (window.MeshoptDecoder && loader.setMeshoptDecoder) {
      loader.setMeshoptDecoder(window.MeshoptDecoder);
    }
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

  function setEquipped(val) {
    equipped = !!val;
    localStorage.setItem(STORAGE_KEY, equipped ? '1' : '0');
    if (wingRoot) wingRoot.visible = equipped;
    syncUI();
  }

  function saveFit(cls, key, delta) {
    fits[cls][key] = Number((fits[cls][key] + delta).toFixed(3));
    localStorage.setItem(FIT_KEY, JSON.stringify(fits));
    syncUI();
  }

  function syncUI() {
    const cls = detectClass();
    const fit = fits[cls];
    const quick = document.getElementById('modasWingsBtn');
    if (quick) {
      quick.textContent = equipped ? '🦋 Asa (Teste): ON' : '🦋 Asa (Teste): OFF';
      quick.style.opacity = equipped ? '0.92' : '0.6';
    }
    const shopBtn = document.getElementById('modasWingsShopToggle');
    if (shopBtn) {
      shopBtn.textContent = equipped ? 'Tirar Teste' : 'Testar Grátis';
    }
    const info = document.getElementById('modasWingsFitInfo');
    if (info) {
      info.textContent = `${classLabel(cls)} · Escala ${fit.scale} · Alt ${fit.y} · Dist ${fit.z}`;
    }
  }

  function injectShopCard() {
    const modal = document.getElementById('shopModal');
    if (!modal || document.getElementById('modasWingsShopCard')) return;
    const host = modal.querySelector('.modal-body, .shop-list, .shop-grid') || modal;

    const card = document.createElement('div');
    card.id = 'modasWingsShopCard';
    card.style.cssText =
      'margin:10px 0;padding:10px 12px;border-radius:12px;' +
      'border:1px solid rgba(125,211,252,0.45);background:rgba(15,23,42,0.85);' +
      'color:#e0f2fe;font-size:12px;display:flex;flex-direction:column;gap:8px;';

    card.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
        '<div><strong>🦋 Asa de Borboleta (Moda 3D)</strong><div style="font-size:10.5px;opacity:0.8;">Liberada para teste em todas as classes</div></div>' +
        '<button id="modasWingsShopToggle" type="button" style="padding:6px 10px;border-radius:8px;border:1px solid #38bdf8;background:#0284c7;color:#fff;font-weight:800;font-size:11px;cursor:pointer;"></button>' +
      '</div>' +
      '<div id="modasWingsFitInfo" style="font-size:10.5px;opacity:0.85;"></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
        '<button type="button" data-fit="y:0.03">Subir</button>' +
        '<button type="button" data-fit="y:-0.03">Descer</button>' +
        '<button type="button" data-fit="z:-0.03">Afastar</button>' +
        '<button type="button" data-fit="z:0.03">Aproximar</button>' +
        '<button type="button" data-fit="scale:0.05">+ Escala</button>' +
        '<button type="button" data-fit="scale:-0.05">- Escala</button>' +
      '</div>';

    card.querySelectorAll('[data-fit]').forEach((b) => {
      b.style.cssText =
        'padding:4px 8px;border-radius:7px;border:1px solid rgba(148,163,184,0.45);' +
        'background:rgba(30,41,59,0.9);color:#e2e8f0;font-size:10.5px;cursor:pointer;';
      b.onclick = () => {
        const [k, d] = b.dataset.fit.split(':');
        saveFit(detectClass(), k, parseFloat(d));
      };
    });

    card.querySelector('#modasWingsShopToggle').onclick = () => setEquipped(!equipped);
    host.insertBefore(card, host.firstChild);
    syncUI();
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
    btn.onclick = () => setEquipped(!equipped);
    document.body.appendChild(btn);
    syncUI();
  }

  function tick(now) {
    requestAnimationFrame(tick);
    injectShopCard();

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

    const fit = fits[detectClass()] || DEFAULT_FIT.archer;
    const isBone = target !== hero;
    wingRoot.scale.setScalar(fit.scale);
    wingRoot.position.set(
      0,
      isBone ? fit.y - 1.16 : fit.y,
      isBone ? fit.z + 0.04 : fit.z
    );
    wingRoot.rotation.set(fit.rotX, Math.PI, 0);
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
      injectShopCard();
      requestAnimationFrame(tick);
    });
  } else {
    createToggleBtn();
    injectShopCard();
    requestAnimationFrame(tick);
  }
})();
