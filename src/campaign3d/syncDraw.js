import { buildDetailedUnit } from "./pbrFactory.js";
import { MOB_DEF as M0 } from "./mobs/golem_madeira.js";
import { MOB_DEF as M1 } from "./mobs/arqueira_inimiga.js";
import { MOB_DEF as M2 } from "./mobs/maga_inimiga.js";
import { BOSS_DEF as B0 } from "./bosses/boss_01_colosso_musgo.js";
import { BOSS_DEF as B1 } from "./bosses/boss_02_cavaleiro_forja.js";
import { BOSS_DEF as B2 } from "./bosses/boss_03_arquimaga_eclipse.js";
import { BOSS_DEF as B3 } from "./bosses/boss_04_cacadora_real.js";
import { BOSS_DEF as B4 } from "./bosses/boss_05_senhor_mares.js";
import { BOSS_DEF as B5 } from "./bosses/boss_06_rainha_obsidiana.js";
import { BOSS_DEF as B6 } from "./bosses/boss_07_carrasco_bronze.js";
import { BOSS_DEF as B7 } from "./bosses/boss_08_guardiao_solar.js";

const MOBS = [M0, M1, M2];
const BOSSES = [B0, B1, B2, B3, B4, B5, B6, B7];

export function buildSyncC3DUnit(THREE, isBoss, idx) {
  if (!THREE) return null;
  const list = isBoss ? BOSSES : MOBS;
  const def = list[Math.abs(Number(idx) || 0) % list.length];
  return buildDetailedUnit(THREE, def, Boolean(isBoss));
}
