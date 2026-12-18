import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":7,"id":"boss_07_carrasco_bronze","name":"Carrasco de Bronze","body":7877903,"trim":2565930,"glow":16347926,"weapon":"axe","height":2.55};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
