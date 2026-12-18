import { buildDetailedUnit } from "../pbrFactory.js";
export const MOB_DEF = {"id":"arqueira_inimiga","name":"Arqueira Inimiga","body":3886395,"trim":2042167,"glow":3462041,"weapon":"bow","height":1.52};
export function createMobMesh(THREE){return buildDetailedUnit(THREE,MOB_DEF,false);}
