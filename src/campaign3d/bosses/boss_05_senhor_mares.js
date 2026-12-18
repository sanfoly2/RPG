import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":5,"id":"boss_05_senhor_mares","name":"Senhor das Marés","body":805486,"trim":1976635,"glow":2282478,"weapon":"trident","height":2.55};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
