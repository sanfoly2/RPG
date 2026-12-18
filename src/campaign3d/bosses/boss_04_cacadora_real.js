import { buildDetailedUnit } from "../pbrFactory.js";
export const BOSS_DEF = {"tier":4,"id":"boss_04_cacadora_real","name":"Caçadora Real","body":1332013,"trim":2042167,"glow":4906624,"weapon":"bow","height":2.55};
export function createBossMesh(THREE){return buildDetailedUnit(THREE,BOSS_DEF,true);}
