import { buildDetailedUnit } from "../pbrFactory.js";
export const MOB_DEF = {"id":"maga_inimiga","name":"Maga Inimiga","body":3223169,"trim":1976635,"glow":3718648,"weapon":"staff","height":1.52};
export function createMobMesh(THREE){return buildDetailedUnit(THREE,MOB_DEF,false);}
