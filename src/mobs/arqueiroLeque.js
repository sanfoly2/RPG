import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.8 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x2e4a2e, roughness: 0.7 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.7, roughness: 0.3 });
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xdddddd });

  // Body
  const bodyGeo = new THREE.CylinderGeometry(5, 8, 24, 6);
  const body = new THREE.Mesh(bodyGeo, clothMat);
  body.position.y = 12;
  body.castShadow = true;
  group.add(body);

  // Head / Hood
  const headGeo = new THREE.SphereGeometry(6, 6, 6);
  const head = new THREE.Mesh(headGeo, leatherMat);
  head.position.y = 27;
  head.castShadow = true;
  group.add(head);

  // Bow
  const bowCurve = new THREE.CylinderGeometry(1, 1, 26, 6);
  const bow = new THREE.Mesh(bowCurve, woodMat);
  bow.position.set(10, 18, 5);
  bow.rotation.z = Math.PI / 12;
  group.add(bow);

  // Quiver
  const quiverGeo = new THREE.CylinderGeometry(2, 2, 16, 6);
  const quiver = new THREE.Mesh(quiverGeo, leatherMat);
  quiver.position.set(-5, 18, -6);
  quiver.rotation.x = -Math.PI / 8;
  group.add(quiver);

  group.scale.setScalar(0.85);
  return group;
}

export function updateAttack(ctx) {
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 320 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'fan_warning';
      mob.attackTimer = 1.0;
      mob.atkCdTimer = 3.5;
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'fan_warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'shoot_fan';
        mob.attackTimer = 0.25;
        const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
        if (dist < 280 && typeof player.takeDamage === 'function') {
          player.takeDamage(20);
        }
      }
    } else if (mob.attackPhase === 'shoot_fan') {
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
