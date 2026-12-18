import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":6,"id":"boss_06_rainha_obsidiana","name":"Rainha de Obsidiana","body":1579035,"trim":3018853,"glow":12616956,"weapon":"crystal","height":2.55};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
