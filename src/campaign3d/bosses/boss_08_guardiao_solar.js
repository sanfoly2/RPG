import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":8,"id":"boss_08_guardiao_solar","name":"Guardião Solar","body":9584654,"trim":4528643,"glow":16638023,"weapon":"halberd","height":2.65};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
