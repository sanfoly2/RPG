import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({ color: 0x3b1c5c, roughness: 0.8 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x24113b, roughness: 0.8 });
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x9933ff });
  const staffMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.9 });

  // Robe body
  const bodyGeo = new THREE.ConeGeometry(9, 28, 6);
  const body = new THREE.Mesh(bodyGeo, robeMat);
  body.position.y = 14;
  body.castShadow = true;
  group.add(body);

  // Wizard Hat
  const hatGeo = new THREE.ConeGeometry(7, 12, 6);
  const hat = new THREE.Mesh(hatGeo, hatMat);
  hat.position.y = 32;
  hat.castShadow = true;
  group.add(hat);

  // Floating Magic Orb
  const orbGeo = new THREE.SphereGeometry(3.5, 8, 8);
  const orb = new THREE.Mesh(orbGeo, orbMat);
  orb.position.set(12, 22, 6);
  group.add(orb);

  // Staff
  const staffGeo = new THREE.CylinderGeometry(1, 1, 32, 6);
  const staff = new THREE.Mesh(staffGeo, staffMat);
  staff.position.set(10, 16, 4);
  group.add(staff);

  group.scale.setScalar(0.85);
  return group;
}

export function updateAttack(ctx) {
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 340 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'orb_warning';
      mob.attackTimer = 1.2;
      mob.atkCdTimer = 4.0;
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'orb_warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'orb_blast';
        mob.attackTimer = 0.3;
        const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
        if (dist < 300 && typeof player.takeDamage === 'function') {
          player.takeDamage(28);
        }
      }
    } else if (mob.attackPhase === 'orb_blast') {
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
