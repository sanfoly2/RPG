import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":3,"id":"boss_03_arquimaga_eclipse","name":"Arquimaga do Eclipse","body":1973067,"trim":988970,"glow":3718648,"weapon":"orb","height":2.55};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
