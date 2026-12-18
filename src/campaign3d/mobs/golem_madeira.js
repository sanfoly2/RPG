import { buildDetailedUnit } from "../pbrFactory.js";
export const MOB_DEF = {"id":"golem_madeira","name":"Golem de Musgo e Madeira","body":6056788,"trim":4144966,"glow":16096779,"weapon":"club","height":1.65};
export function createMobMesh(THREE){return buildDetailedUnit(THREE,MOB_DEF,false);}
