export const CAMPAIGN_MOB_IDS = ["golem_madeira","arqueira_inimiga","maga_inimiga"];
export const TOWER_MAX_FLOOR = 8;
export const DAILY_BOSS_INDEX = 8;
export const BOSS_LIST = [
  { tier:1, id:"boss_01_colosso_musgo", name:"Colosso de Musgo e Pedra", body:0x52634c, glow:0xf59e0b, weapon:"hammer" },
  { tier:2, id:"boss_02_cavaleiro_forja", name:"Cavaleiro da Forja Negra", body:0x27272a, glow:0xff5a1f, weapon:"greatsword" },
  { tier:3, id:"boss_03_arquimaga_eclipse", name:"Arquimaga do Eclipse", body:0x1e1b4b, glow:0x38bdf8, weapon:"orb" },
  { tier:4, id:"boss_04_cacadora_real", name:"Caçadora Real", body:0x14532d, glow:0x4ade80, weapon:"bow" },
  { tier:5, id:"boss_05_senhor_mares", name:"Senhor das Marés", body:0x0c4a6e, glow:0x22d3ee, weapon:"trident" },
  { tier:6, id:"boss_06_rainha_obsidiana", name:"Rainha de Obsidiana", body:0x18181b, glow:0xc084fc, weapon:"crystal" },
  { tier:7, id:"boss_07_carrasco_bronze", name:"Carrasco de Bronze", body:0x78350f, glow:0xf97316, weapon:"axe" },
  { tier:8, id:"boss_08_guardiao_solar", name:"Guardião Solar", body:0x92400e, glow:0xfde047, weapon:"halberd" }
];
export function getCampaignBossByLevel(lv) {
  const n = Math.max(1, Number(lv) || 1);
  if (n <= 20) return BOSS_LIST[0];
  const idx = Math.min(7, Math.floor((n - 1) / 10));
  return BOSS_LIST[idx];
}
export function getDailyBoss() { return BOSS_LIST[7]; }
export function getTowerBoss(floor) {
  const f = Math.min(TOWER_MAX_FLOOR, Math.max(1, Number(floor) || 1));
  return BOSS_LIST[f - 1];
}
export function buildNormalizedUnit(THREE, def, targetHeight) {
  const wrap = new THREE.Group();
  const root = new THREE.Group();
  const bm = new THREE.MeshStandardMaterial({ color: def.body, roughness: 0.55, metalness: 0.25 });
  const gm = new THREE.MeshStandardMaterial({ color: def.glow, emissive: def.glow, emissiveIntensity: 1.25, roughness: 0.25 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.65, 6, 12), bm);
  torso.position.y = 1.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bm);
  head.position.y = 1.72;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), gm);
  core.position.set(0, 1.15, 0.3);
  const weap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), gm);
  weap.position.set(0.48, 1.05, 0.22);
  root.add(torso, head, core, weap);
  wrap.add(root);
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const s = size.y > 0 ? targetHeight / size.y : 1;
  root.scale.setScalar(s);
  wrap.updateMatrixWorld(true);
  box.setFromObject(root);
  box.getCenter(center);
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box.min.y;
  wrap.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  return wrap;
}
