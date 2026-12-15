import * as THREE from 'three';

function shortestAngleLerp(current, target, factor) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(factor, 1);
}

export function createArcherMobileController(archer, scene, options = {}) {
  const moveSpeed = options.moveSpeed ?? 6;
  const arrowSpeed = options.arrowSpeed ?? 22;
  const turnSpeed = options.turnSpeed ?? 16;
  const maxActiveArrows = options.maxActiveArrows ?? 45;

  const projectiles = [];
  const arrowPool = [];

  // Geometrias e materiais compartilhados (evita travamentos/GC no celular)
  const sharedShaftGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6);
  const sharedTipGeo = new THREE.ConeGeometry(0.032, 0.09, 6);
  const sharedFeatherGeo = new THREE.BoxGeometry(0.04, 0.09, 0.006);

  const sharedMats = {
    normalShaft: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 }),
    skillShaft: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
    tip: new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.8, roughness: 0.25 }),
    feather: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 }),
  };

  function createArrowInstance() {
    const group = new THREE.Group();

    const shaft = new THREE.Mesh(sharedShaftGeo, sharedMats.normalShaft);
    group.add(shaft);

    const tip = new THREE.Mesh(sharedTipGeo, sharedMats.tip);
    tip.position.y = 0.4;
    group.add(tip);

    const feather = new THREE.Mesh(sharedFeatherGeo, sharedMats.feather);
    feather.position.y = -0.32;
    group.add(feather);

    group.userData.shaft = shaft;
    return group;
  }

  function acquireArrow(isSkillArrow) {
    const group = arrowPool.length > 0 ? arrowPool.pop() : createArrowInstance();
    group.userData.shaft.material = isSkillArrow ? sharedMats.skillShaft : sharedMats.normalShaft;
    group.visible = true;
    return group;
  }

  function releaseArrow(index) {
    const p = projectiles[index];
    p.mesh.visible = false;
    scene.remove(p.mesh);
    if (arrowPool.length < maxActiveArrows) {
      arrowPool.push(p.mesh);
    }
    projectiles.splice(index, 1);
  }

  // Vetor normalizado vindo do seu joystick: { x: -1..1, y: -1..1 }
  // y positivo = empurrar o joystick para cima (frente na tela)
  const joystickInput = { x: 0, y: 0 };

  // Tempo de recarga (em segundos) de cada habilidade
  const maxCooldowns = {
    basic: 0.45,
    multiShot: 4.0,
    dash: 3.0,
  };

  const cooldowns = {
    basic: 0,
    multiShot: 0,
    dash: 0,
  };

  let dashTimer = 0;
  const dashDirection = new THREE.Vector3(0, 0, 1);
  const upAxis = new THREE.Vector3(0, 1, 0);

  function setJoystick(x, y) {
    joystickInput.x = THREE.MathUtils.clamp(x || 0, -1, 1);
    joystickInput.y = THREE.MathUtils.clamp(y || 0, -1, 1);
  }

  function spawnArrow(origin, direction, speed = arrowSpeed, isSkillArrow = false) {
    if (projectiles.length >= maxActiveArrows) {
      releaseArrow(0);
    }
    const dir = direction.clone().normalize();
    const arrowMesh = acquireArrow(isSkillArrow);
    arrowMesh.position.copy(origin);
    arrowMesh.quaternion.setFromUnitVectors(upAxis, dir);
    scene.add(arrowMesh);
    projectiles.push({ mesh: arrowMesh, direction: dir, speed, life: 2.2 });
  }

  // Ataque básico (funciona parado ou correndo)
  function triggerBasicAttack() {
    if (cooldowns.basic > 0) return false;
    cooldowns.basic = maxCooldowns.basic;
    archer.triggerAttack((origin, forward) => {
      spawnArrow(origin, forward, arrowSpeed, false);
    }, 'basic');
    return true;
  }

  // Habilidade 1: Rajada Tripla (3 flechas em leque)
  function triggerMultiShot() {
    if (cooldowns.multiShot > 0) return false;
    cooldowns.multiShot = maxCooldowns.multiShot;
    const angles = [-0.22, 0, 0.22];

    archer.triggerAttack((origin, forward) => {
      angles.forEach((angle) => {
        const spreadDir = forward.clone().applyAxisAngle(upAxis, angle);
        spawnArrow(origin, spreadDir, arrowSpeed * 1.15, true);
      });
    }, 'multiShot');
    return true;
  }

  // Habilidade 2: Esquiva rápida na direção do joystick (ou para frente)
  function triggerDash() {
    if (cooldowns.dash > 0) return false;
    cooldowns.dash = maxCooldowns.dash;
    dashTimer = 0.2;

    if (Math.hypot(joystickInput.x, joystickInput.y) > 0.1) {
      dashDirection.set(joystickInput.x, 0, -joystickInput.y).normalize();
    } else {
      dashDirection.set(0, 0, 1).applyQuaternion(archer.mesh.quaternion).normalize();
    }

    archer.mesh.rotation.y = Math.atan2(dashDirection.x, dashDirection.z);
    if (typeof archer.triggerDash === 'function') {
      archer.triggerDash(dashDirection);
    }
    return true;
  }

  function update(delta) {
    // Limita delta para evitar saltos se o jogador minimizar o navegador no celular
    const dt = Math.min(delta, 0.05);

    cooldowns.basic = Math.max(0, cooldowns.basic - dt);
    cooldowns.multiShot = Math.max(0, cooldowns.multiShot - dt);
    cooldowns.dash = Math.max(0, cooldowns.dash - dt);

    const magnitude = Math.hypot(joystickInput.x, joystickInput.y);
    const isRunning = magnitude > 0.08;

    if (dashTimer > 0) {
      dashTimer = Math.max(0, dashTimer - dt);
      archer.mesh.position.addScaledVector(dashDirection, moveSpeed * 2.8 * dt);
      archer.mesh.rotation.y = Math.atan2(dashDirection.x, dashDirection.z);
    } else if (isRunning) {
      const invMag = 1 / Math.max(magnitude, 1);
      const moveX = joystickInput.x * invMag;
      const moveZ = -joystickInput.y * invMag;
      const speedFactor = Math.min(magnitude, 1);

      archer.mesh.position.x += moveX * moveSpeed * speedFactor * dt;
      archer.mesh.position.z += moveZ * moveSpeed * speedFactor * dt;

      const targetYaw = Math.atan2(moveX, moveZ);
      archer.mesh.rotation.y = shortestAngleLerp(archer.mesh.rotation.y, targetYaw, turnSpeed * dt);
    }

    archer.update(dt, isRunning || dashTimer > 0);

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.mesh.position.addScaledVector(p.direction, p.speed * dt);
      p.life -= dt;
      if (p.life <= 0) {
        releaseArrow(i);
      }
    }
  }

  function getCooldownProgress() {
    return {
      basic: cooldowns.basic / maxCooldowns.basic,
      multiShot: cooldowns.multiShot / maxCooldowns.multiShot,
      dash: cooldowns.dash / maxCooldowns.dash,
    };
  }

  function dispose() {
    while (projectiles.length > 0) {
      releaseArrow(0);
    }
    arrowPool.length = 0;
    sharedShaftGeo.dispose();
    sharedTipGeo.dispose();
    sharedFeatherGeo.dispose();
    Object.values(sharedMats).forEach((m) => m.dispose());
  }

  return {
    setJoystick,
    triggerBasicAttack,
    triggerMultiShot,
    triggerDash,
    getCooldowns: () => ({ ...cooldowns }),
    getCooldownProgress,
    update,
    dispose,
  };
}