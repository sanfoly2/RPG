window.createGuerreiraVFX = function (THREE, scene, ownerObject) {
  if (!THREE || !scene || !ownerObject) return null;
  const group = new THREE.Group();
  ownerObject.add(group);
  const pullGroup = new THREE.Group();
  pullGroup.visible = false;
  scene.add(pullGroup);
  const ultGroup = new THREE.Group();
  ultGroup.visible = false;
  scene.add(ultGroup);
  const timers = { basic: -1, shield: -1, pull: -1, ult: -1 };
  const light = new THREE.PointLight(0xff7718, 0, 22, 1.4);
  light.position.set(0, 1.8, 0.5);
  group.add(light);
  const ultLight = new THREE.PointLight(0xffc300, 0, 24, 1.4);
  ultLight.position.set(0, 2.2, 0);
  ultGroup.add(ultLight);
  const glowTex = (c1, c2, c3) => {
    const S = 128, c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
    g.addColorStop(0, c1); g.addColorStop(0.35, c2); g.addColorStop(1, c3);
    x.fillStyle = g; x.fillRect(0, 0, S, S);
    return new THREE.CanvasTexture(c);
  };
  const texFire = glowTex('rgba(255,250,210,1)', 'rgba(255,110,18,0.85)', 'rgba(255,40,0,0)');
  const texGold = glowTex('rgba(255,255,235,1)', 'rgba(251,191,36,0.9)', 'rgba(217,119,6,0)');
  const slashMat = new THREE.MeshBasicMaterial({ map: texFire, color: 0xff8c2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  const slash = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.75, 42, 1, -Math.PI * 0.45, Math.PI * 0.92), slashMat);
  slash.rotation.x = Math.PI * 0.44;
  slash.position.set(0, 1.2, 0.55);
  group.add(slash);
  const shield = new THREE.Group();
  shield.visible = false;
  shield.position.y = 1.0;
  const domeMat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(0x38bdf8) }, opacity: { value: 0.0 } },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN,vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying vec3 vN,vV; void main(){ float f=pow(1.0-abs(dot(vN,vV)),2.2); gl_FragColor=vec4(color*(0.8+f*1.4), f*opacity); }'
  });
  shield.add(new THREE.Mesh(new THREE.SphereGeometry(1.55, 28, 22), domeMat));
  const sRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  const sRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.025, 8, 48), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  shield.add(sRing1, sRing2);
  group.add(shield);
  const pullMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  const pullRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.9, 56), pullMat);
  pullRing.rotation.x = -Math.PI / 2;
  pullRing.position.y = 0.08;
  const pullCoreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  const pullCore = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.55, 42), pullCoreMat);
  pullCore.rotation.x = -Math.PI / 2;
  pullCore.position.y = 0.1;
  pullGroup.add(pullRing, pullCore);
  const skySword = new THREE.Group();
  const matBlade = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffb703, emissiveIntensity: 1.9, metalness: 0.85, roughness: 0.18, depthTest: false });
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 5.4, 4), matBlade); blade.rotation.x = Math.PI; blade.scale.set(1, 1, 0.28); blade.position.y = 2.7;
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.14, 5.1, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); core.rotation.x = Math.PI; core.position.y = 2.75;
  const aura = new THREE.Mesh(new THREE.ConeGeometry(0.85, 6.1, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); aura.rotation.x = Math.PI; aura.position.y = 2.9;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 0.32), matBlade); guard.position.y = 5.35;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.55, 10), matBlade); hilt.position.y = 6.2;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), matBlade); pommel.position.y = 7.05;
  skySword.add(blade, core, aura, guard, hilt, pommel);
  ultGroup.add(skySword);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe58f, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.65, 22, 24, 1, true), beamMat);
  beam.position.set(0, 11, 0);
  ultGroup.add(beam);
  const shockMat = new THREE.MeshBasicMaterial({ map: texGold, color: 0xffd166, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.45, 56), shockMat);
  shock.rotation.x = -Math.PI / 2; shock.position.set(0, 0.06, 0);
  const shock2Mat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
  const shock2 = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 56), shock2Mat);
  shock2.rotation.x = -Math.PI / 2; shock2.position.set(0, 0.1, 0);
  ultGroup.add(shock, shock2);
  const spN = 36, spPos = new Float32Array(spN * 3), spVel = [];
  for (let i = 0; i < spN; i++) { const a = Math.random() * Math.PI * 2, r = 0.4 + Math.random() * 1.4; spVel.push({ vx: Math.cos(a) * r * 2.4, vy: 2.8 + Math.random() * 5.2, vz: Math.sin(a) * r * 2.4 }); }
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const spMat = new THREE.PointsMaterial({ map: texGold, color: 0xffe066, size: 0.45, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
  const sparks = new THREE.Points(spGeo, spMat); sparks.position.set(0, 0.2, 0); sparks.visible = false;
  ultGroup.add(sparks);
  [group, pullGroup, ultGroup].forEach((gr) => gr.traverse((o) => { if (o && (o.isMesh || o.isPoints)) { o.frustumCulled = false; o.renderOrder = 40; } }));
  return {
    group, pullGroup, ultGroup,
    trigger(skill, worldPos) {
      if (!(skill in timers)) return;
      timers[skill] = 0;
      if (skill === 'pull' && worldPos) { pullGroup.position.set(worldPos.wx, 0, worldPos.wz); pullGroup.visible = true; }
      if (skill === 'ult' && worldPos) { ultGroup.position.set(worldPos.wx, 0, worldPos.wz); ultGroup.visible = true; }
    },
    update(dt) {
      let maxLight = 0;
      if (timers.basic >= 0) {
        timers.basic += dt; const t = timers.basic;
        if (t < 0.48) { const k = t / 0.48; slashMat.opacity = Math.sin(k * Math.PI); slash.rotation.z = -1.6 + k * 3.2; light.color.setHex(0xff7718); maxLight = Math.max(maxLight, Math.sin(k * Math.PI) * 5.5); }
        else { slashMat.opacity = 0; timers.basic = -1; }
      }
      if (timers.shield >= 0) {
        timers.shield += dt; const t = timers.shield, dur = 3.0;
        if (t < dur) { shield.visible = true; const env = t < 0.25 ? t / 0.25 : (t > dur - 0.35 ? (dur - t) / 0.35 : 1); domeMat.uniforms.opacity.value = Math.max(0, env * 0.95); sRing1.rotation.x = t * 2.2; sRing2.rotation.y = -t * 2.4; light.color.setHex(0x38bdf8); maxLight = Math.max(maxLight, env * 3.6); }
        else { shield.visible = false; timers.shield = -1; }
      }
      if (timers.pull >= 0) {
        timers.pull += dt; const t = timers.pull, dur = 3.0;
        if (t < dur) {
          const pulse = (t * 1.45) % 1;
          pullRing.scale.setScalar(7.6 * (1 - pulse * 0.85));
          pullMat.opacity = Math.sin(pulse * Math.PI) * 0.85 * Math.min(1, (dur - t) / 0.4);
          pullCore.scale.setScalar(1.3 + Math.sin(t * 7) * 0.25);
          pullCoreMat.opacity = 0.65 * Math.min(1, (dur - t) / 0.4);
        } else { pullMat.opacity = 0; pullCoreMat.opacity = 0; pullGroup.visible = false; timers.pull = -1; }
      }
      if (timers.ult >= 0) {
        timers.ult += dt; const t = timers.ult, dur = 2.8;
        if (t < dur) {
          ultGroup.visible = true;
          if (t < 0.42) { const k = t / 0.42; skySword.position.set(0, 16.5, 0); beamMat.opacity = k * 0.38; ultLight.intensity = k * 5.5; }
          else if (t < 0.66) { const k = (t - 0.42) / 0.24; skySword.position.set(0, 16.5 * (1 - k * k), 0); beamMat.opacity = 0.6; ultLight.intensity = 11.0; }
          else {
            const tImp = t - 0.66, k = Math.min(1, tImp / (dur - 0.66));
            skySword.position.set(0, -0.35, 0);
            beamMat.opacity = Math.max(0, 0.52 * (1 - k * 1.1));
            shock.scale.setScalar(1 + k * 7.2); shock2.scale.setScalar(1 + k * 9.5);
            shockMat.opacity = Math.max(0, 0.96 * (1 - k * 1.1)); shock2Mat.opacity = Math.max(0, 0.9 * (1 - k * 1.25));
            sparks.visible = true; spMat.opacity = Math.max(0, 1 - k * 1.05);
            for (let i = 0; i < spN; i++) { const v = spVel[i]; spPos[i * 3] = v.vx * tImp; spPos[i * 3 + 1] = Math.max(0, v.vy * tImp - 3.6 * tImp * tImp); spPos[i * 3 + 2] = v.vz * tImp; }
            spGeo.attributes.position.needsUpdate = true;
            ultLight.intensity = Math.max(0, 11.5 * (1 - k));
          }
        } else { ultGroup.visible = false; beamMat.opacity = 0; shockMat.opacity = 0; shock2Mat.opacity = 0; sparks.visible = false; ultLight.intensity = 0; timers.ult = -1; }
      }
      light.intensity = maxLight;
    }
  };
};
