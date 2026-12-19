window.createGuerreiraVFX = function (THREE, scene, ownerObject) {
  if (!THREE || !scene || !ownerObject) return null;
  const group = new THREE.Group();
  ownerObject.add(group);
  let active = null, time = 0;
  const light = new THREE.PointLight(0xff7718, 0, 20, 1.5);
  light.position.set(0, 1.8, 0.5);
  group.add(light);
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
  const slashMat = new THREE.MeshBasicMaterial({ map: texFire, color: 0xff8c2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const slash = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.75, 42, 1, -Math.PI * 0.45, Math.PI * 0.92), slashMat);
  slash.rotation.x = Math.PI * 0.44;
  slash.position.set(0, 1.2, 0.55);
  group.add(slash);
  const shield = new THREE.Group();
  shield.visible = false;
  shield.position.y = 1.0;
  const domeMat = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(0x38bdf8) }, opacity: { value: 0.0 } },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN,vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 color; uniform float opacity; varying vec3 vN,vV; void main(){ float f=pow(1.0-abs(dot(vN,vV)),2.2); gl_FragColor=vec4(color*(0.8+f*1.4), f*opacity); }'
  });
  shield.add(new THREE.Mesh(new THREE.SphereGeometry(1.65, 28, 22), domeMat));
  const sRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.04, 8, 48), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }));
  const sRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending }));
  shield.add(sRing1, sRing2);
  group.add(shield);
  const pullMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const pullRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.85, 56), pullMat);
  pullRing.rotation.x = -Math.PI / 2;
  pullRing.position.y = 0.08;
  group.add(pullRing);
  const skySword = new THREE.Group();
  skySword.visible = false;
  const matG = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const matA = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.55, 5.2, 4), matG); blade.rotation.x = Math.PI; blade.position.y = 2.6;
  const aura = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.9, 4), matA); aura.rotation.x = Math.PI; aura.position.y = 2.8;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 0.45), matG); guard.position.y = 5.2;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 8), matG); hilt.position.y = 6.2;
  skySword.add(blade, aura, guard, hilt);
  group.add(skySword);
  const shockMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.15, 56), shockMat);
  shock.rotation.x = -Math.PI / 2;
  shock.position.set(0, 0.05, 2.4);
  group.add(shock);
  return {
    group,
    trigger(skill) {
      active = skill; time = 0;
      slashMat.opacity = 0; shield.visible = false; pullMat.opacity = 0;
      skySword.visible = false; shockMat.opacity = 0; light.intensity = 0;
    },
    update(dt) {
      if (!active) return;
      time += dt;
      if (active === 'basic') {
        if (time < 0.45) {
          const k = time / 0.45;
          slashMat.opacity = Math.sin(k * Math.PI) * 0.95;
          slash.rotation.z = -1.6 + k * 3.2;
          light.color.setHex(0xff7718);
          light.intensity = Math.sin(k * Math.PI) * 5.0;
        } else { slashMat.opacity = 0; light.intensity = 0; active = null; }
      } else if (active === 'shield') {
        const dur = 2.5;
        shield.visible = true;
        const env = time < 0.3 ? time / 0.3 : (time > dur - 0.4 ? (dur - time) / 0.4 : 1);
        domeMat.uniforms.opacity.value = Math.max(0, env * 0.95);
        sRing1.rotation.x = time * 2.2; sRing2.rotation.y = -time * 2.4;
        light.color.setHex(0x38bdf8); light.intensity = env * 3.5;
        if (time >= dur) { shield.visible = false; active = null; }
      } else if (active === 'pull') {
        const dur = 1.15, k = Math.min(1, time / dur);
        pullRing.scale.setScalar(7.6 * (1 - k * 0.84));
        pullMat.opacity = Math.sin(k * Math.PI) * 0.95;
        light.color.setHex(0xf43f5e); light.intensity = 4.5 * Math.sin(k * Math.PI);
        if (time >= dur) { pullMat.opacity = 0; active = null; }
      } else if (active === 'ult') {
        const dur = 2.4;
        skySword.visible = true;
        if (time < 0.55) {
          skySword.position.set(0, 18.0, 2.4);
          light.color.setHex(0xfbbf24); light.intensity = (time / 0.55) * 4.5;
        } else if (time < 0.80) {
          const k = (time - 0.55) / 0.25;
          skySword.position.set(0, 18.0 * (1 - k * k), 2.4);
          light.intensity = 9.0;
        } else {
          const k = (time - 0.80) / (dur - 0.80);
          skySword.position.set(0, -0.35, 2.4);
          shock.scale.setScalar(1 + k * 8.2);
          shockMat.opacity = Math.max(0, 0.98 * (1 - k * 1.2));
          light.intensity = Math.max(0, 10.5 * (1 - k));
        }
        if (time >= dur) { skySword.visible = false; shockMat.opacity = 0; active = null; }
      }
    }
  };
};
