import * as THREE from 'three';

export function buildMesh(THREE) {
  const group = new THREE.Group();

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x4e8a4e, roughness: 0.8 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.7 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.8, roughness: 0.3 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });

  // Body
  const bodyGeo = new THREE.CylinderGeometry(6, 9, 22, 6);
  const body = new THREE.Mesh(bodyGeo, armorMat);
  body.position.y = 11;
  body.castShadow = true;
  group.add(body);

  // Head
  const headGeo = new THREE.SphereGeometry(7, 6, 6);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 26;
  head.castShadow = true;
  group.add(head);

  // Eyes (emissive)
  const eyeGeo = new THREE.SphereGeometry(1.2, 4, 4);
  const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
  eye1.position.set(2.5, 27.5, 5);
  group.add(eye1);
  const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
  eye2.position.set(-2.5, 27.5, 5);
  group.add(eye2);

  // Pointed Ears
  const earGeo = new THREE.ConeGeometry(2, 8, 4);
  const ear1 = new THREE.Mesh(earGeo, skinMat);
  ear1.rotation.z = -Math.PI / 3;
  ear1.position.set(6, 29, 0);
  group.add(ear1);
  const ear2 = new THREE.Mesh(earGeo, skinMat);
  ear2.rotation.z = Math.PI / 3;
  ear2.position.set(-6, 29, 0);
  group.add(ear2);

  // Dagger Weapon
  const daggerGeo = new THREE.BoxGeometry(3, 14, 2);
  const dagger = new THREE.Mesh(daggerGeo, metalMat);
  dagger.position.set(12, 16, 6);
  dagger.rotation.x = Math.PI / 4;
  group.add(dagger);

  group.scale.setScalar(0.8);
  return group;
}

export function updateAttack(ctx) {
  // ctx: { mob, player, scene, dt, time }
  const { mob, player, dt } = ctx;
  if (!mob.isAttacking) {
    const dist = Math.hypot(player.x - mob.x, player.y - mob.y);
    if (dist < 260 && (mob.atkCdTimer || 0) <= 0) {
      mob.isAttacking = true;
      mob.attackPhase = 'warning'; // 1s warning line on floor
      mob.attackTimer = 1.0;
      mob.atkCdTimer = 3.5;
      mob.chargeDirX = (player.x - mob.x) / (dist || 1);
      mob.chargeDirY = (player.y - mob.y) / (dist || 1);
    }
  } else {
    mob.attackTimer -= dt;
    if (mob.attackPhase === 'warning') {
      if (mob.attackTimer <= 0) {
        mob.attackPhase = 'charging';
        mob.attackTimer = 0.4; // fast charge duration
      }
    } else if (mob.attackPhase === 'charging') {
      mob.vx = mob.chargeDirX * 380;
      mob.vy = mob.chargeDirY * 380;
      if (mob.attackTimer <= 0) {
        mob.isAttacking = false;
        mob.attackPhase = null;
      }
    }
  }
  if ((mob.atkCdTimer || 0) > 0) mob.atkCdTimer -= dt;
}
