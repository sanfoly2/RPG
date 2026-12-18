import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8a3a3a, roughness: 0.8 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.7, roughness: 0.4 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.9, roughness: 0.2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.9 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff4500 });

  // Body (Bulky)
  const bodyGeo = new THREE.CylinderGeometry(12, 16, 32, 8);
  const body = new THREE.Mesh(bodyGeo, armorMat);
  body.position.y = 16;
  body.castShadow = true;
  group.add(body);

  // Head
  const headGeo = new THREE.BoxGeometry(12, 12, 12);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 36;
  head.castShadow = true;
  group.add(head);

  // Eyes (emissive)
  const eyeGeo = new THREE.SphereGeometry(1.5, 4, 4);
  const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
  eye1.position.set(3, 37, 6);
  group.add(eye1);
  const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
  eye2.position.set(-3, 37, 6);
  group.add(eye2);

  // Horns
  const hornGeo = new THREE.ConeGeometry(2.5, 10, 4);
  const horn1 = new THREE.Mesh(hornGeo, metalMat);
  horn1.rotation.z = -Math.PI / 4;
  horn1.position.set(7, 43, 0);
  group.add(horn1);
  const horn2 = new THREE.Mesh(hornGeo, metalMat);
  horn2.rotation.z = Math.PI / 4;
  horn2.position.set(-7, 43, 0);
  group.add(horn2);

  // Massive Warhammer
  const handleGeo = new THREE.CylinderGeometry(2, 2, 45, 6);
  const handle = new THREE.Mesh(handleGeo, woodMat);
  handle.position.set(16, 22, 0);
  handle.rotation.z = -Math.PI / 12;
  group.add(handle);

  const headHammerGeo = new THREE.BoxGeometry(14, 18, 22);
  const hammerHead = new THREE.Mesh(headHammerGeo, metalMat);
  hammerHead.position.set(18, 38, 0);
  group.add(hammerHead);

  group.scale.setScalar(1.1);
  return group;
}

export function updateAttack(ctx) {
  // ctx: { mob, player, scene, dt, time }
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 220 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'aoe_warning'; // 1.2s ground smash warning
      mob.attackTimer = 1.2;
      mob.atkCdTimer = 4.0;
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'aoe_warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'smash';
        mob.attackTimer = 0.3;
        // check hit AOE
        const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
        if (dist < 110 && typeof player.takeDamage === 'function') {
          player.takeDamage(35);
        }
      }
    } else if (mob.attackPhase === 'smash') {
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
