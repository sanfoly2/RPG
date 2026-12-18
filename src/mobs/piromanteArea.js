import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  const robeMat = new THREE.MeshStandardMaterial({ color: 0x5c1c1c, roughness: 0.8 });
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });
  const hoodMat = new THREE.MeshStandardMaterial({ color: 0x3b1111, roughness: 0.8 });

  // Robe body
  const bodyGeo = new THREE.ConeGeometry(9, 28, 6);
  const body = new THREE.Mesh(bodyGeo, robeMat);
  body.position.y = 14;
  body.castShadow = true;
  group.add(body);

  // Hood / Head
  const headGeo = new THREE.SphereGeometry(6, 6, 6);
  const head = new THREE.Mesh(headGeo, hoodMat);
  head.position.y = 27;
  head.castShadow = true;
  group.add(head);

  // Flame Aura / Hands
  const flameGeo = new THREE.DodecahedronGeometry(4, 1);
  const flame1 = new THREE.Mesh(flameGeo, fireMat);
  flame1.position.set(8, 20, 5);
  group.add(flame1);
  const flame2 = new THREE.Mesh(flameGeo, fireMat);
  flame2.position.set(-8, 20, 5);
  group.add(flame2);

  group.scale.setScalar(0.85);
  return group;
}

export function updateAttack(ctx) {
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 300 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'fire_warning';
      mob.attackTimer = 1.3;
      mob.atkCdTimer = 4.5;
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'fire_warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'fire_burst';
        mob.attackTimer = 0.35;
        const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
        if (dist < 140 && typeof player.takeDamage === 'function') {
          player.takeDamage(32);
        }
      }
    } else if (mob.attackPhase === 'fire_burst') {
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
