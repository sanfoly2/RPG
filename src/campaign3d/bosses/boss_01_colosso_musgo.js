import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":1,"id":"boss_01_colosso_musgo","name":"Colosso de Musgo e Pedra","body":5399372,"trim":4144966,"glow":16096779,"weapon":"hammer","height":2.55};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
