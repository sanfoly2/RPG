import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  // Materials
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xdfdfdf, roughness: 0.9 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0x445566, metalness: 0.8, roughness: 0.3 });
  const swordMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.2 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });

  // Spine / Ribs
  const spineGeo = new THREE.CylinderGeometry(2, 2, 24, 6);
  const spine = new THREE.Mesh(spineGeo, boneMat);
  spine.position.y = 12;
  spine.castShadow = true;
  group.add(spine);

  // Skull
  const skullGeo = new THREE.BoxGeometry(7, 8, 8);
  const skull = new THREE.Mesh(skullGeo, boneMat);
  skull.position.y = 26;
  skull.castShadow = true;
  group.add(skull);

  // Glowing Eyes
  const eyeGeo = new THREE.SphereGeometry(1, 4, 4);
  const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
  eye1.position.set(2, 27, 4);
  group.add(eye1);
  const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
  eye2.position.set(-2, 27, 4);
  group.add(eye2);

  // Shield
  const shieldGeo = new THREE.BoxGeometry(16, 20, 3);
  const shield = new THREE.Mesh(shieldGeo, shieldMat);
  shield.position.set(-10, 16, 6);
  group.add(shield);

  // Sword
  const swordGeo = new THREE.BoxGeometry(2, 18, 2);
  const sword = new THREE.Mesh(swordGeo, swordMat);
  sword.position.set(10, 16, 4);
  group.add(sword);

  group.scale.setScalar(0.9);
  return group;
}

export function updateAttack(ctx) {
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 180 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'shield_bash_warning';
      mob.attackTimer = 0.9;
      mob.atkCdTimer = 3.0;
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'shield_bash_warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'bash';
        mob.attackTimer = 0.25;
        const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
        if (dist < 90 && typeof player.takeDamage === 'function') {
          player.takeDamage(20);
        }
      }
    } else if (mob.attackPhase === 'bash') {
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
