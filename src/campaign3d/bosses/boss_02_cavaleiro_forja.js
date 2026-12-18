import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":2,"id":"boss_02_cavaleiro_forja","name":"Cavaleiro da Forja Negra","body":2565930,"trim":1579035,"glow":16734751,"weapon":"greatsword","height":2.55};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
