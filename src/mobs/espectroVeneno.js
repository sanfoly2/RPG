import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  // Materials
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x1c3b2b, roughness: 0.9, transparent: true, opacity: 0.85 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x00ff66 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x88ffaa, roughness: 0.5 });

  // Floating Tattered Robe
  const robeGeo = new THREE.ConeGeometry(10, 30, 6);
  const robe = new THREE.Mesh(robeGeo, robeMat);
  robe.position.y = 15;
  robe.castShadow = true;
  group.add(robe);

  // Glowing Toxic Core / Head
  const coreGeo = new THREE.SphereGeometry(6, 6, 6);
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 28;
  group.add(core);

  // Spectral Claws
  const clawGeo = new THREE.BoxGeometry(3, 10, 3);
  const claw1 = new THREE.Mesh(clawGeo, clawMat);
  claw1.position.set(8, 18, 4);
  group.add(claw1);
  const claw2 = new THREE.Mesh(clawGeo, clawMat);
  claw2.position.set(-8, 18, 4);
  group.add(claw2);

  group.scale.setScalar(0.85);
  return group;
}

export function updateAttack(ctx) {
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 280 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'toxic_puddle_warning';
      mob.attackTimer = 1.1;
      mob.atkCdTimer = 3.8;
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'toxic_puddle_warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'toxic_burst';
        mob.attackTimer = 0.3;
        const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
        if (dist < 120 && typeof player.takeDamage === 'function') {
          player.takeDamage(25);
        }
      }
    } else if (mob.attackPhase === 'toxic_burst') {
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
