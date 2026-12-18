import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  // Materials
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x555c66, roughness: 0.9, metalness: 0.1 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x333840, roughness: 0.8 });

  // Massive Blocky Torso
  const torsoGeo = new THREE.BoxGeometry(22, 26, 16);
  const torso = new THREE.Mesh(torsoGeo, rockMat);
  torso.position.y = 20;
  torso.castShadow = true;
  group.add(torso);

  // Core / Chest Crystal
  const coreGeo = new THREE.BoxGeometry(8, 8, 4);
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.set(0, 20, 9);
  group.add(core);

  // Head
  const headGeo = new THREE.BoxGeometry(12, 10, 12);
  const head = new THREE.Mesh(headGeo, accentMat);
  head.position.y = 37;
  head.castShadow = true;
  group.add(head);

  // Heavy Fists
  const fistGeo = new THREE.BoxGeometry(10, 12, 10);
  const fist1 = new THREE.Mesh(fistGeo, rockMat);
  fist1.position.set(16, 14, 0);
  group.add(fist1);
  const fist2 = new THREE.Mesh(fistGeo, rockMat);
  fist2.position.set(-16, 14, 0);
  group.add(fist2);

  group.scale.setScalar(1.2);
  return group;
}

export function updateAttack(ctx) {
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 240 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'tremor_warning';
      mob.attackTimer = 1.3;
      mob.atkCdTimer = 4.5;
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'tremor_warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'tremor_slam';
        mob.attackTimer = 0.35;
        const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
        if (dist < 140 && typeof player.takeDamage === 'function') {
          player.takeDamage(40);
        }
      }
    } else if (mob.attackPhase === 'tremor_slam') {
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
