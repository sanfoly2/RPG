/* ============================================================
   CONFIG.JS — Constantes, Estado, Dados, Save/Load, Cálculos, SVGs
   Parte 1/5 do game.js dividido
   ============================================================ */

/* ---------- IMPORTS DO ARCHER.JS ---------- */
import { createArcher, createArrow3DModel, createGreatSword3DModel, createMountThumbnailDataURL, preloadArcherBase, preloadWarriorBase, preloadMageBase, preloadClassAssets, isClassAssetsReady, areCore3DModelsReady, get3DDownloadStats } from './archer.js?v=85';

/* ---------- CONFIGURAÇÕES GLOBAIS ---------- */
const CONFIG = { companyName: 'FOLY GAMES', copyright: '© 2026 Foly Games', splashDuration: 3000, maxPhases: 1000 };
const LAST_USER_KEY = 'epicos_last_user';
const MAP_BOUNDS = { minX: -2000, maxX: 2000, minY: -2000, maxY: 2000 };
const MAP_SIZE = 4000;
const DASH_CD = 20, DASH_DIST = 190, DASH_DUR = 0.22;
const MAX_GEM_LEVEL = 10;
const MAX_PLAYER_LEVEL = 80;
const SAVE_VERSION = 'epicos_save_v20_';
const ACCOUNTS_KEY = 'epicos_accounts_v18';
const GOOGLE_CLIENT_ID = '284078753071-vpqp5kf268i6cjg7oql7jkj40v52o4ni.apps.googleusercontent.com';
const FB_APP_ID = '1207687671945251';
const PAYMENT_API_URL = 'https://rpg-xi0v.onrender.com';
const MAX_CLAN_MEMBERS = 80;
const LOCAL_CLANS_KEY = 'epicos_clans_cache_v1';
const PURPLE_WING_EVENT_DATE = '2026-12-14';
const ONE_MILLION_DIAMOND_EVENT_DATE = '2026-12-14';

/* ---------- WIPE DE CONTAS ANTIGAS ---------- */
(function wipeAllLocalAccountsOnce(){
try {
if(localStorage.getItem('epicos_wipe_v3') !== '1'){
const toDel = [];
for(let i = 0; i < localStorage.length; i++){
const k = localStorage.key(i);
if(k && (k.startsWith('epicos_') || k === LAST_USER_KEY)) toDel.push(k);
}
for(const k of toDel) localStorage.removeItem(k);
localStorage.setItem('epicos_wipe_v3', '1');
}
} catch(e){}
})();

/* ---------- CLASSES ---------- */
const BASE = { hp:220, mp:140, def:25, dmg:24, atkCd:0.38, speed:185 };
const CLASSES = {
archer: { name:'Arqueira', hp:BASE.hp, mp:BASE.mp, def:BASE.def, dmg:BASE.dmg, range:430, speed:BASE.speed, atkCd:BASE.atkCd, abilities:[{id:'multishot', name:'Multi-Tiro', cd:4, mp:20},{id:'trap', name:'Armadilha', cd:8, mp:30},{id:'rain', name:'Chuva Flechas', cd:16, mp:55}]},
warrior: { name:'Guerreira', hp:Math.round(BASE.hp*1.28), mp:BASE.mp, def:Math.round(BASE.def*1.25), dmg:Math.round(BASE.dmg*1.12), range:145, speed:BASE.speed, atkCd:0.42, abilities:[{id:'wshield', name:'Escudo Real', cd:9, mp:25},{id:'wpull', name:'Atração', cd:8, mp:30},{id:'wult', name:'Espada Celeste', cd:15, mp:55}]},
mage: { name:'Mago', hp:Math.round(BASE.hp*0.92), mp:Math.round(BASE.mp*1.35), def:Math.round(BASE.def*0.88), dmg:Math.round(BASE.dmg*1.20), range:420, speed:BASE.speed, atkCd:0.46, abilities:[{id:'mfire', name:'Explosão Ígnea', cd:5, mp:24},{id:'mnova', name:'Onda Arcana', cd:8, mp:32},{id:'mmeteor', name:'Meteoro', cd:14, mp:55}]},
};

/* ---------- INIMIGOS ---------- */
const ENEMY_TYPES = {
slime:   { hp:150, dmg:5,  speed:70,  xp:12, color:'#7fff7f', body:'#5ec95e', accent:'#a8ffa8', r:16, name:'Slime',     ranged:false, stoneDrop:{w:0.08, g:0.03,  y:0.06,  r:0.04},  gemChance:0.025 },
bat:     { hp:120, dmg:4,  speed:180, xp:15, color:'#c07fff', body:'#8a4ac9', accent:'#d8a8ff', r:12, name:'Morcego',   ranged:false, stoneDrop:{w:0.10, g:0.04,  y:0.07,  r:0.045}, gemChance:0.030 },
skeleton:{ hp:320, dmg:8,  speed:100, xp:28, color:'#e8e8e8', body:'#c9c9c9', accent:'#f0f0f0', r:20, name:'Esqueleto', ranged:false, stoneDrop:{w:0.12, g:0.05,  y:0.08,  r:0.05},  gemChance:0.040 },
archer:  { hp:280, dmg:10, speed:95,  xp:32, color:'#b8ff8b', body:'#4a7a3a', accent:'#7aff8b', r:18, name:'Arqueiro',  ranged:true, projSpeed:280, projDmgRatio:0.25, projColor:'#8aff9a', atkRange:340, atkCd:2.2, stoneDrop:{w:0.14, g:0.06,  y:0.09,  r:0.055}, gemChance:0.045 },
mageE:   { hp:340, dmg:12, speed:80,  xp:40, color:'#c88bff', body:'#6a3a9a', accent:'#e0b8ff', r:20, name:'Mago',      ranged:true, projSpeed:260, projDmgRatio:0.28, projColor:'#d88bff', atkRange:380, atkCd:2.6, stoneDrop:{w:0.16, g:0.07,  y:0.10,  r:0.06},  gemChance:0.050 },
orc:     { hp:600, dmg:12, speed:85,  xp:50, color:'#ff6b6b', body:'#c94a4a', accent:'#ffa8a8', r:26, name:'Orc',       ranged:false, stoneDrop:{w:0.20, g:0.09,  y:0.12,  r:0.07},  gemChance:0.065 },
demon:   { hp:1000,dmg:18, speed:110, xp:80, color:'#ff3366', body:'#c91a4a', accent:'#ff88a8', r:30, name:'Demônio',   ranged:false, stoneDrop:{w:0.26, g:0.12,  y:0.16,  r:0.09},  gemChance:0.085 },
puller:  { hp:780, dmg:16, speed:92,  xp:70, color:'#38bdf8', body:'#0e7490', accent:'#a5f3fc', r:24, name:'Puxador',   ranged:true, isPuller:true, projSpeed:320, projDmgRatio:0.18, projColor:'#38bdf8', atkRange:390, atkCd:3.0, stoneDrop:{w:0.22, g:0.10,  y:0.14,  r:0.08},  gemChance:0.075 },
boss:    { hp:2200,dmg:15, speed:60,  xp:500,color:'#b8001a', body:'#8a0014', accent:'#ff4060', r:50, name:'CHEFE',     ranged:true, projSpeed:240, projDmgRatio:0.22, projColor:'#ff4060', atkRange:400, atkCd:3.2, stoneDrop:{w:1.0,  g:0.65,  y:0.25,  r:0.07},  gemChance:0.85 },
};

/* ---------- SKINS ---------- */
const SKINS = {
default:    {name:'Aventureiro', price:0, currency:'gold', theme:'#8b7bff', accent:'#c8bfff', body:'#6a5acd', pants:'#3a2f5c', skin:'#ffd8a8'}
};

/* ---------- MONTARIAS ---------- */
const MOUNT_UNLOCK_LEVEL = 40;
const MOUNTS = {
cavalo: {
name:'Cavalo',
price:500,
currency:'gold',
speedBonus:0.30,
statBonus:{dmg:15, hp:80, def:5},
body:'#8d4e24',
mane:'#3e2210',
accent:'#d4a373',
fx:null,
is3D:true,
idleGlb:'./assets/Montarias/cavalo_idle.glb',
runGlb:'./assets/Montarias/cavalo_run.glb'
}
};

/* ---------- ASAS ---------- */
const WINGS = {};

/* ---------- PATAMARES E BRACKETS ---------- */
const LEVEL_BRACKETS = [
{ id:'b1',  idx:0, label:'Nv.1-20',  name:'Recruta',     levelMin:1,  bossHp:100000,  mult:1.0,  costMult:1.0 },
{ id:'b20', idx:1, label:'Nv.20-30', name:'Veterano',    levelMin:20, bossHp:240000,  mult:4.0,  costMult:1.4 },
{ id:'b30', idx:2, label:'Nv.30-40', name:'Guerreiro',   levelMin:30, bossHp:480000,  mult:16.0, costMult:1.9 },
{ id:'b40', idx:3, label:'Nv.40-50', name:'Campeão',     levelMin:40, bossHp:900000,  mult:65.0, costMult:2.5 },
{ id:'b50', idx:4, label:'Nv.50-60', name:'Mestre',      levelMin:50, bossHp:1600000, mult:250,  costMult:3.2 },
{ id:'b60', idx:5, label:'Nv.60-70', name:'Grão-Mestre', levelMin:60, bossHp:2800000, mult:850,  costMult:4.0 },
{ id:'b70', idx:6, label:'Nv.70-80', name:'Supremo',     levelMin:70, bossHp:4500000, mult:2600, costMult:5.0 },
];
const TIERS = {
white:  {name:'Branco',   color:'#dddddd', colorLight:'#ffffff', colorDark:'#7a7a7a'},
yellow: {name:'Amarelo',  color:'#ffd700', colorLight:'#ffffa8', colorDark:'#9a7500'},
purple: {name:'Roxo',     color:'#c77dff', colorLight:'#e9c4ff', colorDark:'#5a189a'},
red:    {name:'Vermelho', color:'#ff4444', colorLight:'#ffaaaa', colorDark:'#8a0000'},
green:  {name:'Verde',    color:'#4dff88', colorLight:'#a8ffc8', colorDark:'#157a3a'},
orange: {name:'Laranja',  color:'#ff8b3d', colorLight:'#ffc088', colorDark:'#9a3f00'},
};
const TIER_ORDER = ['white','yellow','purple','red'];
const GEM_COSTS = {
white:  { weapon:{white:3,green:0,yellow:0,red:0},   armor:{white:4,green:0,yellow:0,red:0},   ornament:{white:3,green:0,yellow:0,red:0},   helmet:{white:3,green:0,yellow:0,red:0},   necklace:{white:3,green:0,yellow:0,red:0},   ring:{white:2,green:0,yellow:0,red:0} },
yellow: { weapon:{white:8,green:3,yellow:1,red:0},   armor:{white:10,green:4,yellow:1,red:0},  ornament:{white:8,green:3,yellow:1,red:0},   helmet:{white:8,green:3,yellow:1,red:0},   necklace:{white:8,green:3,yellow:1,red:0},   ring:{white:6,green:2,yellow:1,red:0} },
purple: { weapon:{white:15,green:7,yellow:3,red:0},  armor:{white:18,green:8,yellow:4,red:0},  ornament:{white:15,green:7,yellow:3,red:0},  helmet:{white:15,green:7,yellow:3,red:0},  necklace:{white:15,green:7,yellow:3,red:0},  ring:{white:12,green:6,yellow:3,red:0} },
red:    { weapon:{white:24,green:12,yellow:6,red:3}, armor:{white:28,green:14,yellow:7,red:4}, ornament:{white:24,green:12,yellow:6,red:3}, helmet:{white:24,green:12,yellow:6,red:3}, necklace:{white:24,green:12,yellow:6,red:3}, ring:{white:20,green:10,yellow:5,red:2} },
};
const SLOT_INFO = {
weapon:   {name:'Arma',      side:'left'},
armor:    {name:'Peitoral',  side:'left'},
ornament: {name:'Ornamento', side:'left'},
helmet:   {name:'Capacete',  side:'right'},
necklace: {name:'Colar',     side:'right'},
ring:     {name:'Anel',      side:'right'},
};
const LEFT_SLOTS = ['weapon','armor','ornament'];
const RIGHT_SLOTS = ['helmet','necklace','ring'];
const ALL_SLOTS = ['weapon','armor','ornament','helmet','necklace','ring'];
const TIER_STATS = {
white:  { dmg:5,   def:2,   mp:6,   hp:15,   atkSpd:3 },
yellow: { dmg:11,  def:4,   mp:13,  hp:34,   atkSpd:5 },
purple: { dmg:23,  def:9,   mp:27,  hp:72,   atkSpd:10 },
red:    { dmg:48,  def:19,  mp:56,  hp:150,  atkSpd:18 },
green:  { dmg:8,   def:3,   mp:9,   hp:24,   atkSpd:4 },
orange: { dmg:85,  def:34,  mp:96,  hp:260,  atkSpd:24 },
};

/* ---------- GEMAS DE ATRIBUTO ---------- */
const ATTR_GEM_ORDER = ['atk','def','hp','spd'];
const ATTR_GEMS = {
atk: { key:'atk', name:'Gema de Ataque',   short:'Ataque',   get icon(){ return attrGemSVG('atk', 14); }, color:'#ff5252', stat:'dmg',    label:'⚔️' },
def: { key:'def', name:'Gema de Defesa',   short:'Defesa',   get icon(){ return attrGemSVG('def', 14); }, color:'#448aff', stat:'def',    label:'🛡️' },
hp:  { key:'hp',  name:'Gema de Vida',     short:'Vida',     get icon(){ return attrGemSVG('hp',  14); }, color:'#69f0ae', stat:'hp',     label:'❤️' },
spd: { key:'spd', name:'Gema de Vel. Atk', short:'Vel. Atk', get icon(){ return attrGemSVG('spd', 14); }, color:'#ffd740', stat:'atkSpd', label:'⚡' },
};

/* ---------- SAVE PADRÃO ---------- */
const DEFAULT_SAVE = {
playerName:'', charName:'', fbId:'', playerId:'', cls: null, gender:'female', level:1, xp:0, gold:0, diamonds:0, phase:1,
equipment:{weapon:null,armor:null,ornament:null,helmet:null,necklace:null,ring:null},
inventory:[], ownedSkins:['default'], equippedSkin:'default',
ownedMounts:[], equippedMount:null,
ownedWings:[], equippedWing:null, profileIcon:'archer_face', claimedPurpleWingEvent:false, claimedOneMillionDiamondEvent:false,
gems:{ white:0, green:0, yellow:0, red:0 },
attrGems:{ atk:{1:0}, def:{1:0}, hp:{1:0}, spd:{1:0} },
purchasedItems: [],
checkin:{ streak:0, lastDate:null },
dailyBoss:{ lastDate:null, bestPct:0, lastPct:0, kills:0 },
firstRechargeClaimed: false,
totalKills: 0,
weeklyKills: 0,
weeklyEventWeek: null,
claimedEvents: [],
rechargedDiamonds: 0,
claimedRechargeEvents: [],
spentDiamonds: 0,
claimedConsumeEvents: [],
claimedPowerEvents: [],
claimedLevelEvents: [],
towerFloor: 1,
bossCoins: 0,
clanId: null,
clanName: '',
clanSnapshot: null,
clanCoins: 0,
clanTotalCoinsEarned: 0,
clanDailyKills: 0,
clanDailyDate: null,
duelWins: 0,
dungeonChests: { normal:0, epic:0 },
dungeonDailyDate: null,
dungeonXpBoostDate: null,
sanctuaryDailyDate: null,
sanctuaryDailyKills: 0,
friends: [],
tutorialDone: false,
muted: false, volume: 0.7, atkMode: 'nearest', joyOpacity: 1, skillsOpacity: 1,
createdAt: null
};
let save = JSON.parse(JSON.stringify(DEFAULT_SAVE));

/* ---------- ESTADO GLOBAL DO JOGO ---------- */
const state = {
player:null, enemies:[], projectiles:[], enemyProjectiles:[], particles:[], damageNums:[], fx:[], floatingTexts:[], traps:[],
ambientParticles: [],
camera:{x:0,y:0,shake:0}, input:{joy:{x:0,y:0}}, keys:{}, time:0, lastT:0,
phase:1, transitioning:false, phaseInProgress:false, gameStarted:false, gameOver:false,
tierFilter: 'white', bracketFilter: 'b1', worldSeed: Math.random() * 1000,
mode: 'campaign', dailyBossTimer: 60, dailyBossDamage: 0, dailyBossMaxHp: 100000,
ghosts: [], aim: null, brawlStreak: 0, brawlMultiKill: 0, brawlLastKillTime: 0, brawlTotalKills: 0, arenaBlueKills: 0, arenaRedKills: 0
};

/* ---------- LOJA ---------- */
const DIAMOND_PACKS = [
{ id:'dia100',  amount:500,   price:2.99,  badge:'Iniciante (5x)' },
{ id:'dia250',  amount:1250,  price:6.99,  badge:'Popular (5x)' },
{ id:'dia500',  amount:2500,  price:12.99, badge:'Econômico (5x)' },
{ id:'dia1200', amount:6000,  price:29.99, badge:'Bônus +20% (5x)' },
{ id:'dia2800', amount:14000, price:64.99, badge:'Melhor Valor (5x)' },
];
const STONE_DIA_PRICES = { white: 50, green: 75, yellow: 150, red: 300 };
const GEM_LEVEL_PRICES = [
{ level: 5,  price: 200 },
{ level: 6,  price: 500 },
{ level: 7,  price: 1000 },
{ level: 8,  price: 2500 },
{ level: 9,  price: 5000 },
{ level: 10, price: 10000 }
];
let selectedBuyGemLevel = null;

/* ---------- CHECK-IN ---------- */
const CHECKIN_REWARDS = [
{ day:1, desc:`🎒 Kit Iniciante (6 Equips)\n${coinIconSVG(13)} 150 Ouro • ${stoneDiamond('white',13)} 20 Pedras`, give:()=>{ grantStarterKit6(); save.gold += 150; save.gems.white += 20; } },
{ day:2, desc:`${coinIconSVG(13)} 300 Ouro\n${stoneDiamond('white',13)} 40 Pedras Brancas`, give:()=>{ save.gold += 300; save.gems.white += 40; } },
{ day:3, desc:`${stoneDiamond('green',13)} 20 Pedras Verdes\n${diaIconSVG(13)} 150 Diamantes`, give:()=>{ save.gems.green += 20; save.diamonds += 150; } },
{ day:4, desc:`${coinIconSVG(13)} 600 Ouro\n${attrGemSVG('atk',13)} 10 Gemas Ataque Nv.1`, give:()=>{ save.gold += 600; addAttrGem('atk', 1, 10); } },
{ day:5, desc:`${stoneDiamond('yellow',13)} 20 Pedras Amarelas\n${diaIconSVG(13)} 300 Diamantes`, give:()=>{ save.gems.yellow += 20; save.diamonds += 300; } },
{ day:6, desc:`${attrGemSVG('hp',13)} 10 Gemas Vida Nv.1\n${attrGemSVG('spd',13)} 10 Gemas Vel Nv.1\n${diaIconSVG(13)} 500 Diamantes`, give:()=>{ addAttrGem('hp', 1, 10); addAttrGem('spd', 1, 10); save.diamonds += 500; } },
{ day:7, desc:`👑 GRANDE PRÊMIO DO 7º DIA!\n${diaIconSVG(13)} 1.500 Diamantes • ${stoneDiamond('red',13)} 100 Pedras Vermelhas\n🐕 Montaria: Cão de Três Caudas\n✨ 10 Gemas Nv.2 Aleatórias • ${coinIconSVG(13)} 1.500 Ouro`, give:()=>{ save.diamonds += 1500; save.gems.red += 100; save.gold += 1500; if(!save.ownedMounts) save.ownedMounts=[]; if(!save.ownedMounts.includes('three_tail_dog')) save.ownedMounts.push('three_tail_dog'); const t = ATTR_GEM_ORDER[Math.floor(Math.random()*ATTR_GEM_ORDER.length)]; addAttrGem(t, 2, 10); toast('🐕 Montaria Cão de Três Caudas + 100 Pedras Vermelhas recebidas!', '#fbbf24'); } }
];

/* ---------- EVENTOS ---------- */
const KILL_EVENTS = [
{ id:'k500',  goal:500,  desc:`16${stoneDiamond('white',13)} 6${stoneDiamond('green',13)} • ${coinIconSVG(13)} 200 Ouro`,                 give:()=>{ save.gems.white+=16; save.gems.green+=6; save.gold+=200; } },
{ id:'k1000', goal:1000, desc:`24${stoneDiamond('white',13)} 10${stoneDiamond('green',13)} 4${stoneDiamond('yellow',13)} • ${coinIconSVG(13)} 400 Ouro`,           give:()=>{ save.gems.white+=24; save.gems.green+=10; save.gems.yellow+=4; save.gold+=400; } },
{ id:'k1500', goal:1500, desc:`30${stoneDiamond('white',13)} 14${stoneDiamond('green',13)} 6${stoneDiamond('yellow',13)} 2${stoneDiamond('red',13)} • ${coinIconSVG(13)} 700 Ouro`,      give:()=>{ save.gems.white+=30; save.gems.green+=14; save.gems.yellow+=6; save.gems.red+=2; save.gold+=700; } },
{ id:'k2000', goal:2000, desc:`40${stoneDiamond('white',13)} 20${stoneDiamond('green',13)} 8${stoneDiamond('yellow',13)} 4${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.000 Ouro`,     give:()=>{ save.gems.white+=40; save.gems.green+=20; save.gems.yellow+=8; save.gems.red+=4; save.gold+=1000; } },
{ id:'k3000', goal:3000, desc:`50${stoneDiamond('white',13)} 24${stoneDiamond('green',13)} 12${stoneDiamond('yellow',13)} 6${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.600 Ouro`,     give:()=>{ save.gems.white+=50; save.gems.green+=24; save.gems.yellow+=12; save.gems.red+=6; save.gold+=1600; } },
];
const RECHARGE_EVENTS = [
{ id:'r300',   goal:300,   desc:`12${stoneDiamond('white',13)} 4${stoneDiamond('green',13)} • ${coinIconSVG(13)} 120 Ouro`,                 give:()=>{ save.gems.white+=12; save.gems.green+=4; save.gold+=120; } },
{ id:'r1000',  goal:1000,  desc:`20${stoneDiamond('white',13)} 8${stoneDiamond('green',13)} 2${stoneDiamond('yellow',13)} • ${coinIconSVG(13)} 300 Ouro`,            give:()=>{ save.gems.white+=20; save.gems.green+=8; save.gems.yellow+=2; save.gold+=300; } },
{ id:'r2500',  goal:2500,  desc:`28${stoneDiamond('white',13)} 12${stoneDiamond('green',13)} 4${stoneDiamond('yellow',13)} 2${stoneDiamond('red',13)} • ${coinIconSVG(13)} 700 Ouro`,       give:()=>{ save.gems.white+=28; save.gems.green+=12; save.gems.yellow+=4; save.gems.red+=2; save.gold+=700; } },
{ id:'r5000',  goal:5000,  desc:`36${stoneDiamond('white',13)} 16${stoneDiamond('green',13)} 8${stoneDiamond('yellow',13)} 4${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.200 Ouro`,       give:()=>{ save.gems.white+=36; save.gems.green+=16; save.gems.yellow+=8; save.gems.red+=4; save.gold+=1200; } },
{ id:'r10000', goal:10000, desc:`50${stoneDiamond('white',13)} 24${stoneDiamond('green',13)} 12${stoneDiamond('yellow',13)} 6${stoneDiamond('red',13)} • ${coinIconSVG(13)} 2.000 Ouro`,      give:()=>{ save.gems.white+=50; save.gems.green+=24; save.gems.yellow+=12; save.gems.red+=6; save.gold+=2000; } },
];
const CONSUME_EVENTS = [
{ id:'c20k',  goal:20000,  desc:`100${stoneDiamond('white',13)} 50${stoneDiamond('green',13)} 30${stoneDiamond('yellow',13)} 20${stoneDiamond('red',13)} • ${coinIconSVG(13)} 6.000 Ouro`,   give:()=>{ save.gems.white+=100; save.gems.green+=50; save.gems.yellow+=30; save.gems.red+=20; save.gold+=6000; } },
{ id:'c50k',  goal:50000,  desc:`300${stoneDiamond('white',13)} 150${stoneDiamond('green',13)} 90${stoneDiamond('yellow',13)} 60${stoneDiamond('red',13)} • ${coinIconSVG(13)} 20.000 Ouro`, give:()=>{ save.gems.white+=300; save.gems.green+=150; save.gems.yellow+=90; save.gems.red+=60; save.gold+=20000; } },
{ id:'c100k', goal:100000, desc:`900${stoneDiamond('white',13)} 450${stoneDiamond('green',13)} 270${stoneDiamond('yellow',13)} 180${stoneDiamond('red',13)} • ${coinIconSVG(13)} 60.000 Ouro`,give:()=>{ save.gems.white+=900; save.gems.green+=450; save.gems.yellow+=270; save.gems.red+=180; save.gold+=60000; } },
];
const LEVEL_EVENTS = [
{ id:'lv10', goal:10, desc:`2${stoneDiamond('white',13)} • 2${stoneDiamond('green',13)}`,   give:()=>{ save.gems.white+=2; save.gems.green+=2; } },
{ id:'lv20', goal:20, desc:`2${stoneDiamond('green',13)} • 2${stoneDiamond('yellow',13)}`,  give:()=>{ save.gems.green+=2; save.gems.yellow+=2; } },
{ id:'lv30', goal:30, desc:`4${stoneDiamond('green',13)} • 2${stoneDiamond('yellow',13)}`,  give:()=>{ save.gems.green+=4; save.gems.yellow+=2; } },
{ id:'lv40', goal:40, desc:`2${stoneDiamond('yellow',13)} • 2${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=2; save.gems.red+=2; } },
{ id:'lv50', goal:50, desc:`4${stoneDiamond('yellow',13)} • 2${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=4; save.gems.red+=2; } },
{ id:'lv60', goal:60, desc:`4${stoneDiamond('yellow',13)} • 4${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=4; save.gems.red+=4; } },
{ id:'lv70', goal:70, desc:`6${stoneDiamond('yellow',13)} • 4${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=6; save.gems.red+=4; } },
{ id:'lv80', goal:80, desc:`6${stoneDiamond('yellow',13)} • 6${stoneDiamond('red',13)}`,    give:()=>{ save.gems.yellow+=6; save.gems.red+=6; } },
];
const POWER_EVENTS = [
{ id:'p50k',  goal:50000,  desc:`${diaIconSVG(13)} 200 • 4${stoneDiamond('yellow',13)} 4${stoneDiamond('red',13)} • ${coinIconSVG(13)} 600 Ouro`,   give:()=>{ save.diamonds=(save.diamonds||0)+200; save.gems.yellow+=4; save.gems.red+=4; save.gold+=600; } },
{ id:'p100k', goal:100000, desc:`${diaIconSVG(13)} 400 • 6${stoneDiamond('yellow',13)} 6${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.000 Ouro`, give:()=>{ save.diamonds=(save.diamonds||0)+400; save.gems.yellow+=6; save.gems.red+=6; save.gold+=1000; } },
{ id:'p200k', goal:200000, desc:`${diaIconSVG(13)} 700 • 8${stoneDiamond('yellow',13)} 8${stoneDiamond('red',13)} • ${coinIconSVG(13)} 1.600 Ouro`, give:()=>{ save.diamonds=(save.diamonds||0)+700; save.gems.yellow+=8; save.gems.red+=8; save.gold+=1600; } },
{ id:'p500k', goal:500000, desc:`${diaIconSVG(13)} 1.000 • 12${stoneDiamond('yellow',13)} 12${stoneDiamond('red',13)} • ${coinIconSVG(13)} 3.000 Ouro`, give:()=>{ save.diamonds=(save.diamonds||0)+1000; save.gems.yellow+=12; save.gems.red+=12; save.gold+=3000; } },
];

/* ---------- CAMPANHA (BOSSES) ---------- */
const CAMPAIGN_BOSS_LIST = [
{ slug: 'boss_01_tita_obsidiana',      name: 'Titã de Obsidiana',        walk: 'stomp', ability: 'seismic_hybrid', homing: 1.75 },
{ slug: 'boss_02_senhor_ossos',        name: 'Senhor dos Ossos',         walk: 'hover', ability: 'homing_volley',  homing: 2.05 },
{ slug: 'boss_03_demonio_abissal',     name: 'Demônio Abissal',          walk: 'prowl', ability: 'charge_cleave',  homing: 0.0  },
{ slug: 'boss_04_colosso_ferro',       name: 'Colosso de Ferro Sangrento',walk:'stomp', ability: 'shockwave_slam', homing: 0.0  },
{ slug: 'boss_05_arcanjo_caido',       name: 'Arcanjo Caído',            walk: 'hover', ability: 'feather_homing', homing: 1.95 },
{ slug: 'boss_06_lich_necrotico',      name: 'Lich Necrótico',           walk: 'hover', ability: 'homing_volley',  homing: 2.15 },
{ slug: 'boss_07_fera_carniceira',     name: 'Fera Carniceira',          walk: 'prowl', ability: 'feral_lunge',    homing: 0.0  },
{ slug: 'boss_08_golem_magma',         name: 'Golem de Magma',           walk: 'stomp', ability: 'magma_eruption', homing: 1.80 },
{ slug: 'boss_09_espectro_vazio',      name: 'Espectro do Vazio',        walk: 'hover', ability: 'void_homing',    homing: 2.20 },
{ slug: 'boss_10_senhor_peste',        name: 'Senhor da Peste',          walk: 'march', ability: 'plague_homing',  homing: 1.95 },
{ slug: 'boss_11_cavaleiro_maldito',   name: 'Cavaleiro Maldito',        walk: 'march', ability: 'cursed_dash',    homing: 0.0  },
{ slug: 'boss_12_behemoth_glacial',    name: 'Behemoth Glacial',         walk: 'stomp', ability: 'frost_burst',    homing: 1.80 },
{ slug: 'boss_13_rei_escorpiao',       name: 'Rei Escorpião Sombrio',    walk: 'prowl', ability: 'venom_rush',     homing: 0.0  },
{ slug: 'boss_14_inquisidor_sangue',   name: 'Inquisidor de Sangue',     walk: 'march', ability: 'blood_homing',   homing: 2.10 },
{ slug: 'boss_15_kraken_terrestre',    name: 'Devastador Abissal',       walk: 'march', ability: 'abyss_slam',     homing: 1.85 },
{ slug: 'boss_16_arquidemonio_cinzas', name: 'Arquidemônio das Cinzas',  walk: 'prowl', ability: 'ash_nova',       homing: 1.95 },
{ slug: 'boss_17_colosso_runico',      name: 'Colosso Rúnico',           walk: 'stomp', ability: 'rune_homing',    homing: 2.05 },
{ slug: 'boss_18_ceifador_almas',      name: 'Ceifador de Almas',        walk: 'hover', ability: 'soul_homing',    homing: 2.25 },
{ slug: 'boss_19_dragao_humanoide',    name: 'Senhor Dracônico',         walk: 'prowl', ability: 'dragon_breath',  homing: 1.90 },
{ slug: 'boss_20_imperador_caos',      name: 'Imperador do Caos',        walk: 'march', ability: 'chaos_storm',    homing: 2.25 },
];

/* ---------- ÁRVORES DA CAMPANHA (COLISÕES) ---------- */
const CAMPAIGN_TREES = [
{ x: -320, y: -240, scale: 1.05, r: 24 },
{ x:  360, y: -260, scale: 0.95, r: 22 },
{ x: -410, y:  290, scale: 1.15, r: 26 },
{ x:  340, y:  310, scale: 1.00, r: 23 },
{ x: -780, y: -520, scale: 1.20, r: 28 },
{ x:  760, y: -560, scale: 1.10, r: 25 },
{ x: -820, y:  620, scale: 1.08, r: 25 },
{ x:  810, y:  590, scale: 1.18, r: 27 },
{ x:    0, y: -640, scale: 1.12, r: 26 },
{ x:  -40, y:  680, scale: 1.05, r: 24 },
{ x: -1250, y: -120, scale: 1.22, r: 28 },
{ x:  1240, y:  140, scale: 1.15, r: 26 },
{ x: -1320, y: -1150, scale: 1.18, r: 27 },
{ x:  1300, y: -1180, scale: 1.10, r: 25 },
{ x: -1280, y:  1220, scale: 1.14, r: 26 },
{ x:  1320, y:  1200, scale: 1.20, r: 28 },
];

/* ---------- SANTUÁRIO ---------- */
const SANCTUARY_ZONES = [
{ id:'green',  name:'Zona Verde (20k+)',    x:-1150, y:-1050, r:400, color:'#22c55e', hp:14000,   dmg:2250,   speed:95,  mobR:18, drop:1,  gem:'green',  count:30 },
{ id:'blue',   name:'Zona Azul (20k+)',     x: 1150, y:-1050, r:400, color:'#38bdf8', hp:14000,   dmg:2250,   speed:95,  mobR:18, drop:1,  gem:'white',  count:30 },
{ id:'orange', name:'Zona Laranja (100k+)', x:-1150, y: 1050, r:420, color:'#f97316', hp:115000,  dmg:16000,  speed:115, mobR:22, drop:3,  gem:'yellow', count:30 },
{ id:'purple', name:'Zona Roxa (400k+)',    x: 1150, y: 1050, r:420, color:'#a855f7', hp:580000,  dmg:72500,  speed:135, mobR:26, drop:5,  gem:'yellow', count:30 },
{ id:'red',    name:'Zona Vermelha (1M+)',  x:    0, y:-1450, r:440, color:'#ef4444', hp:1850000, dmg:210000, speed:155, mobR:30, drop:10, gem:'red',    count:30 }
];

/* ---------- RIVAIS FALLBACK (OFFLINE) ---------- */
const FALLBACK_RIVALS = [
{ id:'bot_1',  name:'KaelenBR',  cls:'tank',   level:30, power:24500, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_2',  name:'LyraArco',  cls:'archer', level:28, power:22800, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_3',  name:'VexisMago', cls:'mage',   level:26, power:21400, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_4',  name:'Thorek',    cls:'tank',   level:25, power:20500, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_5',  name:'Aurelia',   cls:'mage',   level:23, power:19200, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_6',  name:'DravenBR',  cls:'tank',   level:20, power:17800, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_7',  name:'Sylvi',     cls:'archer', level:18, power:16100, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_8',  name:'Zephira',   cls:'mage',   level:15, power:14400, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_9',  name:'Ronan',     cls:'tank',   level:12, power:12900, towerFloor:1, equippedSkin:'default', duelWins:0 },
{ id:'bot_10', name:'NyxArrow',  cls:'archer', level:10, power:11200, towerFloor:1, equippedSkin:'default', duelWins:0 }
];

/* ---------- ÍCONES RPG (BASE64) ---------- */
const RPG_ICONS = {"shop": "data:image/png;base64,...", "bag": "data:image/png;base64,...", "forge": "data:image/png;base64,...", "checkin": "data:image/png;base64,...", "events": "data:image/png;base64,...", "clan": "data:image/png;base64,...", "sword": "data:image/png;base64,...", "gear": "data:image/png;base64,...", "diamond": "data:image/png;base64,...", "gold": "data:image/png;base64,...", "trophy": "data:image/png;base64,...", "power": "data:image/png;base64,...", "crown": "data:image/png;base64,...", "boss": "data:image/png;base64,...", "orb": "data:image/png;base64,...", "dash": "data:image/png;base64,...", "heart": "data:image/png;base64,...", "star": "data:image/png;base64,..."};

/* ---------- ÍCONES DE PERFIL ---------- */
const PROFILE_ICONS = [
{ id: 'archer_face', name: 'Arqueira', cls: 'archer' },
{ id: 'warrior_face', name: 'Guerreira', cls: 'warrior' },
{ id: 'mage_face', name: 'Mago', cls: 'mage' }
];
const _profileIconImgCache = {};
let _lastAvatarIconId = '';

/* ---------- CLÃ ---------- */
let clanStateCache = { clan: null, invites: [], pendingRequests: [], ranking: [], activity: null };
let currentClanTab = 'myclan';

/* ---------- ONLINE ---------- */
let onlineRankingCache = [];
let onlineDuelPlayers = [];
let inDuelLobby = false;
let onlinePollTimer = null;
let pendingDuelInvite = null;
let onlineChatCache = [
{ name:'Sistema', text:'Bem-vindo ao Chat Global! Entre na aba Duelo para desafiar outros jogadores.', ts: Date.now() }
];
let onlineRankingMode = 'power';
let currentArenaRoom = null;
let arenaRoomPollTimer = null;
let arenaQueueCount = 0;
let myDungeonRoom = null;
let myDungeonDifficulty = 'normal';
let dungeonPollTimer = null;
let dungeonSyncTimer = null;
let dungeonReadyTimer = null;
let dungeonCountdownTimer = null;
let dungeonPendingActions = [];
let dungeonLastSeq = 0;
let duelReadyTimer = null;
let duelSyncTimer = null;
let duelSyncInFlight = false;
let duelSyncActive = false;
let arenaReadyTimer = null;
let arenaResultPollTimer = null;
let duel1v1RematchTimer = null;
let _sanctuarySyncBusy = false;
let sanctuarySyncTimer = null;
let _sanctuaryChatTs = 0;
let myFriendsCache = [];
let myFriendRequestsCache = [];
let pendingRoomInviteType = null;
let _unreadFriendIds = [];
let _lastUnreadFriendMsgTotal = 0;
let _lastFriendReqCount = 0;
let _activeDmFriendId = null;
let _globalInviteTimer = null;
let _dismissedInviteIds = new Set();
let _dungeonSyncBusy = false;
let _dungeonSyncQueued = false;
let _mlKillBannerTimer = null;
let _arenaPreviewRaf = null;
let _dungeonPreviewRaf = null;
let _sanctuaryRewardsOpen = false;
let _sanctuaryChatHidden = false;
let activePix = { id: null, item: null, timer: null };
let _buyConfirmCallback = null;
let _pendingSellItem = null;
let _qswTab = 'skins';
let _skinThumbImgCache = {};
let _rankSyncTimer = null;
let _cloudSaveTimer = null;
let _svgUid = 0;

/* ============================================================
   FUNÇÕES UTILITÁRIAS
   ============================================================ */
const rand = (a,b) => a + Math.random()*(b-a);
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
function pointToSegmentDist(p, x1, y1, x2, y2){ const dx = x2-x1, dy = y2-y1, len2 = dx*dx + dy*dy; if(len2 === 0) return Math.hypot(p.x-x1, p.y-y1); let t = ((p.x-x1)*dx + (p.y-y1)*dy) / len2; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - (x1+t*dx), p.y - (y1+t*dy)); }
function clampToMap(x, y, r){ r = r || 0; return { x: Math.max(MAP_BOUNDS.minX + r, Math.min(MAP_BOUNDS.maxX - r, x)), y: Math.max(MAP_BOUNDS.minY + r, Math.min(MAP_BOUNDS.maxY - r, y)) }; }
function _parseRGB(col){
if(!col || typeof col !== 'string') return [128,128,128];
const s = col.trim();
if(s.startsWith('rgb')){
const m = s.match(/\d+(\.\d+)?/g);
if(m && m.length >= 3) return [Number(m[0]), Number(m[1]), Number(m[2])];
}
let c = s.replace('#', '');
if(c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
const r = parseInt(c.substr(0,2), 16), g = parseInt(c.substr(2,2), 16), b = parseInt(c.substr(4,2), 16);
return [Number.isFinite(r)?r:128, Number.isFinite(g)?g:128, Number.isFinite(b)?b:128];
}
function lightenColor(hex, amt){ const [r,g,b] = _parseRGB(hex); return `rgb(${Math.min(255,Math.round(r+amt))},${Math.min(255,Math.round(g+amt))},${Math.min(255,Math.round(b+amt))})`; }
function darkenColor(hex, amt){ const [r,g,b] = _parseRGB(hex); return `rgb(${Math.max(0,Math.round(r-amt))},${Math.max(0,Math.round(g-amt))},${Math.max(0,Math.round(b-amt))})`; }
function hash2(x, y, s){ let h = x*374761393 + y*668265263 + s*1274126177; h = (h ^ (h>>13)) * 1274126177; return ((h ^ (h>>16)) & 0x7fffffff) / 0x7fffffff; }
function escapeHtml(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function getTodayStr(){
const d = new Date();
const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,'0'), day = String(d.getDate()).padStart(2,'0');
return `${y}-${m}-${day}`;
}
function getWeekKey(){
const now = new Date();
const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
const dayNum = d.getUTCDay() || 7;
d.setUTCDate(d.getUTCDate() + 4 - dayNum);
const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
return d.getUTCFullYear() + '-W' + String(weekNo).padStart(2, '0');
}
function toast(m, color){ const el = document.getElementById('toast'); el.innerHTML = m; el.style.color = color || '#fff'; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(()=>{ el.classList.remove('show'); el.style.color = '#fff'; }, 2500); }
function showWave(t){ const el = document.getElementById('wave'); el.textContent = t; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 1800); }
function flashScreen(){ const el = document.getElementById('wave-flash'); el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 200); }
function particle(x, y, color, count=1, speed=80, life=0.5){ for(let i=0;i<count;i++){ const a = rand(0, Math.PI*2), s = rand(speed*0.5, speed); state.particles.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, color, life, maxLife:life, r:rand(1.5,3.5)}); } }
function damageNum(x, y, val, color='#fff'){ state.damageNums.push({x, y, vy:-60, life:0.9, val, color}); }
function floatText(x, y, text, color='#fff'){ state.floatingTexts.push({x, y, life:1.2, text, color, vy:-30}); }

/* ============================================================
   AUTH / SAVE / LOAD
   ============================================================ */
function hashPassword(s){ let h = 0; for(let i=0; i<s.length; i++){ h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; } return 'h' + Math.abs(h).toString(16); }
function getPlayerUniqueId(){
if(save.fbId) return 'fb_' + String(save.fbId);
if(save.playerId) return String(save.playerId);
const base = (save.playerName || save.charName || 'heroi').toLowerCase().replace(/[^a-z0-9]/g,'') || 'heroi';
const gen = 'id_' + base + '_' + Math.abs(hashPassword(base + '_' + (save.createdAt || '1'))).toString(36).slice(0,5);
save.playerId = gen;
return gen;
}
function loadAccounts(){ try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}; } catch(e){ return {}; } }
function saveAccounts(a){ try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a)); } catch(e){} }
function normalizeItem(it){
if(!it) return null;
if(!it.sockets) it.sockets = { atk:0, def:0, hp:0, spd:0 };
if(it.fromShop && it.id && typeof SHOP_CATALOG !== 'undefined'){
const cat = SHOP_CATALOG.find(c => c.id === it.id);
if(cat) it.stats = Object.assign({}, cat.stats);
}
return it;
}
function getSaveStorageKey(){
if(!save) return '';
if(save.googleId) return 'g_' + String(save.googleId);
if(save.fbId) return 'fb_' + String(save.fbId);
if(save.playerId) return String(save.playerId);
return String(save.playerName || '');
}
function normalizeSaveData(raw){
const s = Object.assign({}, DEFAULT_SAVE, raw || {});
if(s.cls && s.cls !== 'archer' && s.cls !== 'warrior' && s.cls !== 'mage') s.cls = 'archer';
if(s.cls === 'archer' || s.cls === 'warrior') s.gender = 'female';
if(s.cls === 'mage') s.gender = 'male';
if(!Array.isArray(s.inventory)) s.inventory = [];
s.inventory = s.inventory.map(normalizeItem).filter(Boolean);
if(!Array.isArray(s.ownedSkins)) s.ownedSkins = ['default'];
if(!Array.isArray(s.ownedMounts)) s.ownedMounts = [];
if(s.equippedMount === undefined) s.equippedMount = null;
if(!Array.isArray(s.ownedWings)) s.ownedWings = [];
if(s.equippedWing === undefined) s.equippedWing = null;
if(!s.profileIcon) s.profileIcon = (s.cls === 'warrior') ? 'warrior_face' : (s.cls === 'mage' ? 'mage_face' : 'archer_face');
if(typeof s.claimedPurpleWingEvent !== 'boolean') s.claimedPurpleWingEvent = false;
if(typeof s.claimedOneMillionDiamondEvent !== 'boolean') s.claimedOneMillionDiamondEvent = false;
if(!s.clanSnapshot || typeof s.clanSnapshot !== 'object') s.clanSnapshot = null;
if(!s.gems) s.gems = { white:0, green:0, yellow:0, red:0 };
if(!s.attrGems) s.attrGems = { atk:{1:0}, def:{1:0}, hp:{1:0}, spd:{1:0} };
for(const t of ['atk','def','hp','spd']) if(!s.attrGems[t]) s.attrGems[t] = {1:0};
if(!Array.isArray(s.purchasedItems)) s.purchasedItems = [];
if(!s.equipment) s.equipment = {};
for(const sl of ['weapon','armor','ornament','helmet','necklace','ring']){
s.equipment[sl] = normalizeItem(s.equipment[sl] || null);
}
if(!s.checkin) s.checkin = { streak:0, lastDate:null };
if(!s.dailyBoss) s.dailyBoss = { lastDate:null, bestPct:0, lastPct:0, kills:0 }; if(typeof s.dailyBoss.kills !== 'number' || s.dailyBoss.kills < 0) s.dailyBoss.kills = 0;
if(typeof s.firstRechargeClaimed !== 'boolean') s.firstRechargeClaimed = false;
if(typeof s.totalKills !== 'number') s.totalKills = 0;
if(typeof s.weeklyKills !== 'number') s.weeklyKills = s.totalKills || 0;
if(!Array.isArray(s.claimedEvents)) s.claimedEvents = [];
if(typeof s.rechargedDiamonds !== 'number') s.rechargedDiamonds = 0;
if(!Array.isArray(s.claimedRechargeEvents)) s.claimedRechargeEvents = [];
if(typeof s.spentDiamonds !== 'number') s.spentDiamonds = 0;
if(!Array.isArray(s.claimedConsumeEvents)) s.claimedConsumeEvents = [];
if(!Array.isArray(s.claimedPowerEvents)) s.claimedPowerEvents = [];
if(!Array.isArray(s.claimedLevelEvents)) s.claimedLevelEvents = [];
if(typeof s.towerFloor !== 'number' || s.towerFloor < 1) s.towerFloor = 1;
if(typeof s.bossCoins !== 'number') s.bossCoins = 0;
if(typeof s.duelWins !== 'number') s.duelWins = 0;
if(!s.dungeonChests || typeof s.dungeonChests !== 'object') s.dungeonChests = { normal:0, epic:0 };
s.dungeonChests.normal = Math.max(0, Number(s.dungeonChests.normal) || 0);
s.dungeonChests.epic = Math.max(0, Number(s.dungeonChests.epic) || 0);
if(s.dungeonDailyDate !== null && typeof s.dungeonDailyDate !== 'string') s.dungeonDailyDate = null;
if(s.dungeonXpBoostDate !== null && typeof s.dungeonXpBoostDate !== 'string') s.dungeonXpBoostDate = null;
if(s.sanctuaryDailyDate !== null && typeof s.sanctuaryDailyDate !== 'string') s.sanctuaryDailyDate = null;
if(typeof s.sanctuaryDailyKills !== 'number' || s.sanctuaryDailyKills < 0) s.sanctuaryDailyKills = 0;
if(!Array.isArray(s.friends)) s.friends = [];
if(typeof s.tutorialDone !== 'boolean') s.tutorialDone = (s.level > 1 || s.phase > 1 || (s.checkin && s.checkin.streak > 0));
if(typeof s.muted !== 'boolean') s.muted = false;
if(typeof s.volume !== 'number') s.volume = 0.7;
if(!s.atkMode) s.atkMode = 'nearest';
return s;
}
function loadUserSave(user){
try {
const r = localStorage.getItem(SAVE_VERSION + user);
if(r) return normalizeSaveData(JSON.parse(r));
} catch(e){}
return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}
function syncCloudSave(immediate){
const key = getSaveStorageKey();
if(!key || !save || !save.cls) return;
const doSend = () => {
try {
fetch(PAYMENT_API_URL + '/online/save', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ id: key, save: save })
}).catch(()=>{});
if(typeof scheduleOnlineRankSync === 'function') scheduleOnlineRankSync();
} catch(e){}
};
if(immediate){
if(_cloudSaveTimer){ clearTimeout(_cloudSaveTimer); _cloudSaveTimer = null; }
doSend();
return;
}
if(_cloudSaveTimer) return;
_cloudSaveTimer = setTimeout(() => {
_cloudSaveTimer = null;
doSend();
}, 2000);
}
async function loadCloudSave(userKey){
try {
const data = await fetchJsonTimeout(PAYMENT_API_URL + '/online/save/' + encodeURIComponent(userKey), {}, 3000);
if(data && data.ok && data.save && typeof data.save === 'object'){
return normalizeSaveData(data.save);
}
} catch(e){}
return null;
}
function persist(){
const key = getSaveStorageKey();
if(!save || !key) return;
if(state.gameStarted && state.mode === 'campaign' && state.phase > (save.phase || 1)){
save.phase = state.phase;
}
save.updatedAt = Date.now();
try { localStorage.setItem(SAVE_VERSION + key, JSON.stringify(save)); } catch(e){ toast('Sem espaço pra salvar'); }
syncCloudSave(false);
}
function findAccountKey(username){
const accounts = loadAccounts();
const target = username.trim().toLowerCase();
return Object.keys(accounts).find(k => k.trim().toLowerCase() === target) || null;
}
function isCharNameTaken(name, currentOwner){
const target = name.trim().toLowerCase();
const accounts = loadAccounts();
for(const accKey of Object.keys(accounts)){
if(currentOwner && accKey.toLowerCase() === currentOwner.toLowerCase()) continue;
const s = loadUserSave(accKey);
if(s && s.charName && s.charName.trim().toLowerCase() === target) return true;
}
return false;
}
async function completeSocialSession(provider, rawId, rawName, email){
const cleanId = String(rawId || '').trim();
const cleanName = String(rawName || ('Jogador_' + cleanId.slice(-4))).trim();
const isGoogle = provider === 'google';
if(!cleanId){
toast('Não foi possível obter seu ID da conta.', '#ff6b6b');
return;
}
const u = (isGoogle ? 'g_' : 'fb_') + cleanId;
const accounts = loadAccounts();
const isNewAccount = !accounts[u];
if(!accounts[u]){
accounts[u] = isGoogle
? { googleId: cleanId, name: cleanName, email: email || '', createdAt: Date.now() }
: { fbId: cleanId, name: cleanName, createdAt: Date.now() };
} else {
accounts[u].name = cleanName;
if(isGoogle && email) accounts[u].email = email;
}
saveAccounts(accounts);
try { localStorage.setItem(LAST_USER_KEY, u); } catch(e){}
save = loadUserSave(u);
if(!save.cls && cleanName){
const legacy = loadUserSave(cleanName);
if(legacy && legacy.cls) save = legacy;
}
const cloud = await loadCloudSave(u);
if(cloud && cloud.cls){
if(!save.cls || (cloud.updatedAt || 0) > (save.updatedAt || 0)){
save = cloud;
}
}
save.playerName = cleanName;
if(isGoogle){
save.googleId = cleanId;
} else {
save.fbId = cleanId;
}
save.playerId = u;
if(!save.createdAt) save.createdAt = Date.now();
if(!save.charName && save.cls) save.charName = cleanName.slice(0, 16);
persist();
if(typeof Audio !== 'undefined' && Audio.sfx && Audio.sfx.purchase) Audio.sfx.purchase();
closeModal('authModal');
if(typeof stopAuthHeroesAnim === 'function') stopAuthHeroesAnim();
if(typeof Audio !== 'undefined'){ Audio.setMuted(!!save.muted); Audio.setVolume(save.volume); }
toast('Conectado via ' + (isGoogle ? 'Google' : 'Facebook') + ': ' + cleanName, '#8bd48b');
if(isNewAccount && !save.cls){
runLoadingScreen(isGoogle ? 'CONECTANDO VIA GOOGLE...' : 'CONECTANDO VIA FACEBOOK...', CONFIG.splashDuration, () => {
if(save.cls) showModePicker(); else showClassPicker();
}, { cls: 'all', includeSkillsAndMobs: true });
} else {
if(save.cls) showModePicker(); else showClassPicker();
}
}
async function completeFacebookSession(fbId, fbName){
return completeSocialSession('fb', fbId, fbName);
}
async function checkOAuthReturn(){
try {
const hash = window.location.hash || '';
const search = window.location.search || '';
if(hash.includes('access_token=')){
const params = new URLSearchParams(hash.slice(1));
const token = params.get('access_token');
const state = params.get('state') || '';
if(window.history && history.replaceState){
history.replaceState(null, '', window.location.pathname + window.location.search);
}
if(token){
if(state === 'google'){
const gbtn = document.getElementById('googleLoginBtn');
if(gbtn){ gbtn.disabled = true; gbtn.textContent = '⏳ Conectando Google...'; }
const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
headers: { 'Authorization': 'Bearer ' + token }
});
const profile = await res.json();
if(profile && profile.sub){
await completeSocialSession('google', profile.sub, profile.name || (profile.email ? profile.email.split('@')[0] : ''), profile.email);
return true;
}
} else {
const res = await fetch('https://graph.facebook.com/me?fields=id,name&access_token=' + encodeURIComponent(token));
const profile = await res.json();
if(profile && profile.id){
await completeSocialSession('fb', profile.id, profile.name);
return true;
}
}
}
}
if(search.includes('error=') || hash.includes('error=')){
const params = new URLSearchParams((hash.includes('error=') ? hash.slice(1) : search.slice(1)));
const errMsg = params.get('error_description') || params.get('error') || 'Login cancelado.';
if(window.history && history.replaceState){
history.replaceState(null, '', window.location.pathname);
}
toast('Login: ' + errMsg, '#ff6b6b');
}
} catch(e) {
toast('Erro ao validar login. Tente novamente.', '#ff6b6b');
}
return false;
}
const checkFacebookOAuthReturn = checkOAuthReturn;
function loginWithGoogle(){
if(typeof closeVKB === 'function') closeVKB();
const btn = document.getElementById('googleLoginBtn');
if(btn){ btn.disabled = true; btn.textContent = '⏳ Abrindo Google...'; }
const redirectUri = (window.location.origin && window.location.origin.startsWith('http'))
? window.location.origin
: 'https://rpg-xi0v.onrender.com';
const oauthUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
+ '?client_id=' + encodeURIComponent(GOOGLE_CLIENT_ID)
+ '&redirect_uri=' + encodeURIComponent(redirectUri)
+ '&response_type=token'
+ '&scope=' + encodeURIComponent('openid profile email')
+ '&state=google'
+ '&prompt=select_account';
window.location.href = oauthUrl;
}
function loginWithFacebook(){
if(typeof closeVKB === 'function') closeVKB();
const btn = document.getElementById('fbLoginBtn');
if(btn){ btn.disabled = true; btn.textContent = '⏳ Abrindo Facebook...'; }
const redirectUri = (window.location.origin && window.location.origin.startsWith('http'))
? (window.location.origin + '/')
: 'https://rpg-xi0v.onrender.com/';
const oauthUrl = 'https://www.facebook.com/v21.0/dialog/oauth'
+ '?client_id=' + encodeURIComponent(FB_APP_ID)
+ '&redirect_uri=' + encodeURIComponent(redirectUri)
+ '&response_type=token'
+ '&scope=public_profile';
window.location.href = oauthUrl;
}
/* ============================================================
   CÁLCULOS DE STATS / PODER / XP
   ============================================================ */
function playerScaleFactor(lvl){ return 1 + (lvl-1) * 0.15; }
function playerScaleDamage(lvl){ return 1 + (lvl-1) * 0.10; }
function xpNeeded(lvl){ return Math.floor(90 * Math.pow(lvl, 1.78)); }
function phaseHpScale(phase){ if(phase <= 5) return 1 + (phase-1) * 0.22; return 1.88 + (phase - 5) * 0.50; }
function phaseDmgScale(phase){ if(phase <= 5) return 1 + (phase-1) * 0.18; return 1.72 + (phase - 5) * 0.38; }
function getBracketForLevel(lvl){
let res = LEVEL_BRACKETS[0];
for(const b of LEVEL_BRACKETS){ if(lvl >= b.levelMin) res = b; }
return res;
}
function getBracketById(id){ return LEVEL_BRACKETS.find(b => b.id === id) || LEVEL_BRACKETS[0]; }
function getAttrGemBonus(type, level){
if(!level || level <= 0) return 0;
const lvl = Math.min(MAX_GEM_LEVEL, level);
const base = { atk: 18, def: 8, hp: 75, spd: 8 }[type] || 10;
return Math.round(base * Math.pow(2.15, lvl - 1));
}
function getItemTotalStats(item){
const res = { dmg:0, def:0, mp:0, hp:0, atkSpd:0 };
if(!item) return res;
for(const k in res) res[k] = (item.stats && item.stats[k]) ? item.stats[k] : 0;
if(item.sockets){
for(const t of ATTR_GEM_ORDER){
const lvl = item.sockets[t] || 0;
if(lvl > 0){
const st = ATTR_GEMS[t].stat;
res[st] += getAttrGemBonus(t, lvl);
}
}
}
return res;
}
function calcItemPower(item){
if(!item) return 0;
const s = getItemTotalStats(item);
return Math.round(s.dmg * 5 + s.hp * 0.6 + s.def * 3 + s.mp * 1.2 + s.atkSpd * 8);
}
function calcPlayerPower(){
if(!save.cls) return 0;
const s = calcPlayerStats(save.cls);
const b = CLASSES[save.cls] || CLASSES.archer;
const baseOffset = (b.dmg * 5 + b.hp * 0.6 + b.def * 3 + b.mp * 1.2) - 20;
return Math.max(20, Math.round((s.dmg * 5 + s.hpMax * 0.6 + s.def * 3 + s.mpMax * 1.2 + s.atkSpd * 8 + ((save.level || 1) - 1) * 15) - baseOffset));
}
function getEquipBonus(){
const b = {dmg:0, hp:0, mp:0, def:0, atkSpd:0};
for(const s of ALL_SLOTS){
const it = save.equipment[s];
if(!it) continue;
const tot = getItemTotalStats(it);
b.dmg += tot.dmg; b.hp += tot.hp; b.def += tot.def; b.mp += tot.mp; b.atkSpd += tot.atkSpd;
}
return b;
}
function itemSellGems(item){ if(!item) return {white:0,green:0,yellow:0,red:0}; const p = item.price || (GEM_COSTS[item.tier || 'white'] || GEM_COSTS.white)[item.slot] || {white:2}; return { white: Math.floor((p.white||0) * 0.5), green: Math.floor((p.green||0) * 0.5), yellow: Math.floor((p.yellow||0) * 0.5), red: Math.floor((p.red||0) * 0.5) }; }
function getOwnedSkinsBonus(){
const tot = { dmg:0, hp:0, def:0, atkSpd:0 };
const owned = (typeof save !== 'undefined' && Array.isArray(save.ownedSkins)) ? [...new Set(save.ownedSkins)] : [];
for(const k of owned){
const sk = SKINS[k];
if(sk && sk.statBonus){
tot.dmg += sk.statBonus.dmg || 0;
tot.hp += sk.statBonus.hp || 0;
tot.def += sk.statBonus.def || 0;
tot.atkSpd += sk.statBonus.atkSpd || 0;
}
}
return tot;
}
function getOwnedMountsBonus(){
const tot = { dmg:0, hp:0, def:0 };
if(typeof save === 'undefined' || !save || (save.level || 1) < MOUNT_UNLOCK_LEVEL) return tot;
const owned = Array.isArray(save.ownedMounts) ? [...new Set(save.ownedMounts)] : [];
for(const k of owned){
const mt = MOUNTS[k];
if(mt && mt.statBonus){
tot.dmg += mt.statBonus.dmg || 0;
tot.hp += mt.statBonus.hp || 0;
tot.def += mt.statBonus.def || 0;
}
}
return tot;
}
function getOwnedWingsBonus(){
const tot = { dmg:0, hp:0, def:0, atkSpd:0 };
const owned = (typeof save !== 'undefined' && Array.isArray(save.ownedWings)) ? [...new Set(save.ownedWings)] : [];
for(const k of owned){
const w = WINGS[k];
if(w && w.statBonus){
tot.dmg += w.statBonus.dmg || 0;
tot.hp += w.statBonus.hp || 0;
tot.def += w.statBonus.def || 0;
tot.atkSpd += w.statBonus.atkSpd || 0;
}
}
return tot;
}
function calcPlayerStats(cls){
const base = CLASSES[cls] || CLASSES.archer, lvl = save.level, eq = getEquipBonus();
const mt = getActiveMount();
const mb = getOwnedMountsBonus();
const sb = getOwnedSkinsBonus();
const wb = getOwnedWingsBonus();
const atkSpd = (eq.atkSpd || 0) + (sb.atkSpd || 0) + (wb.atkSpd || 0);
return {
hpMax: Math.round(base.hp * playerScaleFactor(lvl) + eq.hp + mb.hp + sb.hp + wb.hp),
mpMax: Math.round(base.mp * playerScaleFactor(lvl) + eq.mp),
dmg: base.dmg * playerScaleDamage(lvl) + eq.dmg + mb.dmg + sb.dmg + wb.dmg,
def: base.def + (lvl-1)*0.5 + eq.def + mb.def + sb.def + wb.def,
atkSpd,
range: base.range, speed: Math.round(base.speed * (1 + (mt ? mt.speedBonus : 0))),
atkCd: Math.max(0.10, base.atkCd / (1 + atkSpd / 100))
};
}
function createPlayer(cls){
const s = calcPlayerStats(cls);
return {
cls, isPlayer:true, x:0, y:0, vx:0, vy:0, r:20,
hp:s.hpMax, maxHp:s.hpMax, mp:s.mpMax, maxMp:s.mpMax,
dmg:s.dmg, def:s.def, atkSpd:s.atkSpd, range:s.range, speed:s.speed, atkCd:s.atkCd,
atkTimer:0, facing:0, walkAnim:0, cooldowns:{}, buffs:{dmg:0,shield:0},
hitFlash:0, stun:0, color:getPlayerColor(cls),
dashCd:0, dashing:0, dashVx:0, dashVy:0, manualAtkCd:0, atkAnim:0
};
}
function recalcPlayerStats(){
if(!state.player) return;
const s = calcPlayerStats(state.player.cls);
const ratioHp = state.player.maxHp ? state.player.hp / state.player.maxHp : 1;
const ratioMp = state.player.maxMp ? state.player.mp / state.player.maxMp : 1;
state.player.maxHp = s.hpMax; state.player.maxMp = s.mpMax;
state.player.dmg = s.dmg; state.player.def = s.def; state.player.atkSpd = s.atkSpd;
state.player.range = s.range; state.player.speed = s.speed; state.player.atkCd = s.atkCd;
state.player.hp = Math.min(state.player.maxHp, Math.round(s.hpMax * ratioHp));
state.player.mp = Math.min(state.player.maxMp, Math.round(s.mpMax * ratioMp));
updateHUD();
if(typeof scheduleOnlineRankSync === 'function') scheduleOnlineRankSync();
}
function calcSkinPower(s){
if(!s || !s.statBonus) return 0;
const b = s.statBonus;
return Math.round((b.dmg || 0) * 5 + (b.hp || 0) * 0.6 + (b.def || 0) * 3 + (b.atkSpd || 0) * 8);
}
function calcMountPower(m){
if(!m || !m.statBonus) return 0;
return Math.round(m.statBonus.dmg * 5 + m.statBonus.hp * 0.6 + m.statBonus.def * 3);
}
function calcWingPower(w){
if(!w || !w.statBonus) return 0;
return Math.round((w.statBonus.dmg||0)*5 + (w.statBonus.hp||0)*0.6 + (w.statBonus.def||0)*3 + (w.statBonus.atkSpd||0)*8);
}
function getTowerBossStats(floor){
const f = Math.max(1, floor || 1);
return {
hp: Math.round(500000 * Math.pow(1.48, f - 1)),
recPower: Math.round(100000 * Math.pow(1.32, f - 1)),
dmg: Math.round(80000 * Math.pow(1.52, f - 1)),
speed: Math.round(195 + (f - 1) * 10),
yellow: 2 + Math.floor((f - 1) / 2),
red: 2 + Math.floor(f / 2),
coins: 10 + (f - 1) * 5,
xp: Math.round(4500 * Math.pow(1.24, f - 1))
};
}
function getDungeonBossStats(diff, wave){
const w = Math.max(1, Math.min(20, Number(wave) || 1));
if(diff === 'epic'){
return {
hp: Math.round(750000 * Math.pow(1.50, w - 1)),
dmg: Math.round(115000 * Math.pow(1.54, w - 1)),
speed: Math.round(235 + (w - 1) * 10),
recPower: Math.round(900000 * Math.pow(1.30, w - 1)),
xp: 20000,
hpPctMelee: 0.28, hpPctProj: 0.24, hpPctDash: 0.48, hpPctBlast: 0.55
};
}
return {
hp: Math.round(350000 * Math.pow(1.18, w - 1)),
dmg: Math.round(12000 * Math.pow(1.14, w - 1)),
speed: Math.round(175 + (w - 1) * 4),
recPower: Math.round(110000 * Math.pow(1.12, w - 1)),
xp: 10000,
hpPctMelee: 0.12, hpPctProj: 0.10, hpPctDash: 0.20, hpPctBlast: 0.24
};
}
function applyDefense(dmg, def){ return dmg * 50 / (50 + def); }
function calcTowerBossHitDmg(rawDmg, target, floor, hpPct){
let dmg = rawDmg * 250 / (250 + (target.def || 0) * 0.18);
const floorScale = 1 + Math.max(0, (floor || 1) - 1) * 0.25;
const pctFloor = (target.hpMax || 1000) * (hpPct || 0.24) * floorScale;
dmg = Math.max(dmg, pctFloor);
if(target.buffs && target.buffs.shield > 0) dmg *= 0.55;
return dmg;
}
function isWarriorImmune(ent){
return Boolean(ent && ent.buffs && ent.buffs.warriorShield > 0);
}
function floatWarriorImmune(ent){
if(!ent) return;
const nowMs = performance.now();
if(!ent._lastImmuneFloat || nowMs - ent._lastImmuneFloat > 450){
ent._lastImmuneFloat = nowMs;
floatText(ent.x, ent.y - 28, '🛡️ IMUNE', '#fde047');
}
}

/* ============================================================
   SKINS / MONTARIAS / ASAS (SPRITES)
   ============================================================ */
function getEffectiveSkin(cls, skinKey, gender){
const base = SKINS[skinKey] || SKINS.default;
if(gender === 'female' && skinKey === 'first_recharge_f'){
return Object.assign({}, base, {
name:'Fúria Foly Púrpura (1ª Recarga)',
theme:'#ec4899', accent:'#f472b6', body:'#6b1048', pants:'#2e0520', skin:'#ffe4d6', crown:'#e879f9'
});
}
if(gender === 'female' && (!skinKey || skinKey === 'default')){
if(cls === 'mage')   return Object.assign({}, base, { name:'Maguinha Rosa',    theme:'#ec4899', accent:'#fbcfe8', body:'#db2777', pants:'#9d174d', skin:'#ffe0cc' });
if(cls === 'archer') return Object.assign({}, base, { name:'Arqueira Élfica',  theme:'#a855f7', accent:'#f5d0fe', body:'#7e22ce', pants:'#581c87', skin:'#ffe0cc' });
if(cls === 'warrior') return Object.assign({}, base, { name:'Guerreira Real',  theme:'#f59e0b', accent:'#fde68a', body:'#b45309', pants:'#451a03', skin:'#ffe0cc' });
if(cls === 'tank')   return Object.assign({}, base, { name:'Valquíria Rubi',   theme:'#e11d48', accent:'#fde047', body:'#be123c', pants:'#881337', skin:'#ffe0cc' });
}
return base;
}
function getPlayerColor(clsOverride){
const cls = clsOverride || (typeof save !== 'undefined' && save.cls) || 'tank';
const gender = (typeof save !== 'undefined' && save.gender) || 'male';
const s = getEffectiveSkin(cls, (typeof save !== 'undefined' && save.equippedSkin) || 'default', gender);
return s.theme;
}
function getActiveMount(){
return null;
}
function getActiveWing(){
if(window._usingLobbyPreview && window._lobbyPreviewWing !== undefined){
return window._lobbyPreviewWing ? (WINGS[window._lobbyPreviewWing] || null) : null;
}
if(!save || !save.equippedWing) return null;
return WINGS[save.equippedWing] || null;
}
function wingSprite(key){
const w = WINGS[key]; if(!w) return '';
const gid = 'wg_' + key + '_' + Math.floor(Math.random()*9999);
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs>
<radialGradient id="${gid}_bg" cx="50%" cy="50%" r="50%">
<stop offset="0%" stop-color="${w.mid}" stop-opacity="0.45"/>
<stop offset="100%" stop-color="${w.outer}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="${gid}_o" x1="0" y1="0" x2="1" y2="1">
<stop offset="0%" stop-color="${w.edge}"/>
<stop offset="55%" stop-color="${w.mid}"/>
<stop offset="100%" stop-color="${w.outer}"/>
</linearGradient>
</defs>
<circle cx="32" cy="34" r="28" fill="url(#${gid}_bg)"/>
<path d="M30 34 Q18 10 5 14 Q12 22 7 28 Q15 31 11 38 Q20 39 18 46 Q26 43 30 38 Z" fill="url(#${gid}_o)" stroke="${w.edge}" stroke-width="1.1"/>
<path d="M30 35 Q20 18 12 21 Q17 27 14 32 Q22 34 20 40 Q27 39 30 37 Z" fill="${w.core}" opacity="0.88"/>
<path d="M34 34 Q46 10 59 14 Q52 22 57 28 Q49 31 53 38 Q44 39 46 46 Q38 43 34 38 Z" fill="url(#${gid}_o)" stroke="${w.edge}" stroke-width="1.1"/>
<path d="M34 35 Q44 18 52 21 Q47 27 50 32 Q42 34 44 40 Q37 39 34 37 Z" fill="${w.core}" opacity="0.88"/>
<circle cx="15" cy="12" r="1.6" fill="${w.edge}"/><circle cx="49" cy="12" r="1.6" fill="${w.edge}"/>
<circle cx="9" cy="34" r="1.3" fill="${w.core}"/><circle cx="55" cy="34" r="1.3" fill="${w.core}"/>
<circle cx="32" cy="36" r="3.2" fill="${w.core}" stroke="${w.edge}" stroke-width="1.2"/>
</svg>`;
}
function mountSprite(key){
const m = MOUNTS[key]; if(!m) return '';
const isDia = m.currency === 'diamond';
const gid = 'mt_' + key + '_' + Math.floor(Math.random()*9999);
if(m.type === 'broom'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="52" rx="22" ry="4" fill="#fbbf24" opacity="0.25"/>
<line x1="16" y1="42" x2="54" y2="20" stroke="#92400e" stroke-width="4.5" stroke-linecap="round"/>
<path d="M18 39 L6 46 L10 53 L22 44 Z" fill="#f59e0b" stroke="#fbbf24" stroke-width="1.2"/>
<rect x="17" y="37" width="5" height="8" rx="1.5" transform="rotate(-30 19 41)" fill="#fde047"/>
<circle cx="11" cy="34" r="2.2" fill="#fde047"/><circle cx="28" cy="24" r="1.8" fill="#7ce8ff"/><circle cx="44" cy="18" r="2" fill="#fde047"/>
</svg>`;
}
if(m.type === 'rocket'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="54" rx="20" ry="4" fill="#38bdf8" opacity="0.25"/>
<polygon points="8,42 18,35 19,46" fill="#ff9800"/><polygon points="10,41 17,38 17,44" fill="#fef08a"/>
<path d="M18 37 L44 20 Q54 15 56 22 Q53 31 44 36 L22 44 Z" fill="#e53935" stroke="#fca5a5" stroke-width="1.3"/>
<polygon points="22,34 15,25 26,28" fill="#b91c1c"/><polygon points="26,42 22,52 32,44" fill="#b91c1c"/>
<circle cx="38" cy="29" r="5" fill="#38bdf8" stroke="#e2e8f0" stroke-width="1.8"/>
</svg>`;
}
if(m.type === 'airplane'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="53" rx="22" ry="4" fill="#38bdf8" opacity="0.22"/>
<path d="M10 34 L48 26 Q56 26 57 31 Q54 36 46 37 L12 40 Z" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/>
<polygon points="24,33 34,15 41,16 34,32" fill="#2563eb"/><polygon points="26,38 35,51 41,49 34,37" fill="#1d4ed8"/>
<polygon points="12,34 8,22 15,23 18,33" fill="#2563eb"/>
<ellipse cx="47" cy="29" rx="5" ry="2.6" fill="#38bdf8"/>
<line x1="57" y1="22" x2="57" y2="40" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;
}
if(m.type === 'helicopter'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<line x1="12" y1="16" x2="54" y2="16" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
<line x1="33" y1="16" x2="33" y2="23" stroke="#94a3b8" stroke-width="3"/>
<path d="M10 33 L24 31 L27 23 L43 23 Q52 25 53 34 Q52 41 42 42 L25 42 L22 36 L10 36 Z" fill="#15803d" stroke="#86efac" stroke-width="1.3"/>
<path d="M35 25 L43 25 Q50 27 50 34 L35 34 Z" fill="#7dd3fc" opacity="0.88"/>
<line x1="25" y1="47" x2="49" y2="47" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>
<line x1="29" y1="42" x2="29" y2="47" stroke="#cbd5e1" stroke-width="2"/><line x1="43" y1="42" x2="43" y2="47" stroke="#cbd5e1" stroke-width="2"/>
<circle cx="10" cy="34" r="4" fill="none" stroke="#fbbf24" stroke-width="1.8"/>
</svg>`;
}
if(m.type === 'train'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<circle cx="44" cy="14" r="4" fill="#cbd5e1" opacity="0.7"/><circle cx="37" cy="10" r="5" fill="#e2e8f0" opacity="0.5"/>
<rect x="41" y="18" width="6" height="8" rx="1" fill="#334155"/>
<rect x="10" y="21" width="16" height="19" rx="2" fill="#b91c1c" stroke="#fbbf24" stroke-width="1.2"/>
<rect x="13" y="24" width="10" height="7" rx="1" fill="#7dd3fc"/>
<rect x="25" y="25" width="26" height="15" rx="3" fill="#1e293b" stroke="#fbbf24" stroke-width="1.2"/>
<polygon points="51,33 58,40 51,40" fill="#ef4444"/>
<circle cx="51" cy="30" r="2.6" fill="#fef08a"/>
<circle cx="18" cy="43" r="5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.8"/><circle cx="32" cy="43" r="5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.8"/><circle cx="45" cy="43" r="5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.8"/>
</svg>`;
}
if(m.type === 'pony'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="53" rx="20" ry="4" fill="#a855f7" opacity="0.25"/>
<path d="M16 34 Q8 28 11 40" fill="none" stroke="#a855f7" stroke-width="4.5" stroke-linecap="round"/>
<rect x="20" y="39" width="5" height="12" rx="2" fill="#db2777"/><rect x="38" y="39" width="5" height="12" rx="2" fill="#db2777"/>
<ellipse cx="31" cy="36" rx="13" ry="8" fill="#f472b6" stroke="#9d174d" stroke-width="1.4"/>
<path d="M38 30 Q43 20 47 22 L44 35 Z" fill="#f472b6"/>
<path d="M36 28 Q39 18 45 19" fill="none" stroke="#a855f7" stroke-width="4" stroke-linecap="round"/>
<circle cx="47" cy="24" r="6.5" fill="#f472b6" stroke="#9d174d" stroke-width="1.3"/>
<polygon points="44,18 46,12 49,18" fill="#f472b6"/><circle cx="49" cy="23" r="1.5" fill="#1e293b"/>
</svg>`;
}
if(m.type === 'camel'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="54" rx="22" ry="4" fill="#92400e" opacity="0.25"/>
<rect x="20" y="39" width="4.5" height="14" rx="2" fill="#92400e"/><rect x="38" y="39" width="4.5" height="14" rx="2" fill="#92400e"/>
<path d="M18 38 Q22 22 28 30 Q34 20 40 34 Q46 34 45 41 L18 41 Z" fill="#d97706" stroke="#78350f" stroke-width="1.4"/>
<path d="M42 36 Q48 24 51 18" fill="none" stroke="#d97706" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="52" cy="18" rx="6" ry="4.2" fill="#d97706" stroke="#78350f" stroke-width="1.3"/>
<circle cx="54" cy="17" r="1.4" fill="#1e293b"/>
</svg>`;
}
if(m.type === 'clan_lion'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="53" rx="22" ry="4" fill="#f59e0b" opacity="0.28"/>
<path d="M16 35 Q8 30 11 43" fill="none" stroke="#9a3412" stroke-width="3" stroke-linecap="round"/>
<rect x="20" y="40" width="5" height="12" rx="2" fill="#b45309"/><rect x="38" y="40" width="5" height="12" rx="2" fill="#b45309"/>
<ellipse cx="31" cy="36" rx="14" ry="8" fill="#f59e0b" stroke="#9a3412" stroke-width="1.4"/>
<circle cx="44" cy="27" r="10.5" fill="#9a3412"/>
<circle cx="46" cy="27" r="7" fill="#fbbf24" stroke="#9a3412" stroke-width="1.2"/>
<circle cx="49" cy="25.5" r="1.5" fill="#1e293b"/><polygon points="51,28 53,28 52,30" fill="#7c2d12"/>
</svg>`;
}
if(m.type === 'panda'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="53" rx="22" ry="4" fill="#4ade80" opacity="0.24"/>
<rect x="19" y="40" width="6" height="11" rx="2.5" fill="#1e293b"/><rect x="38" y="40" width="6" height="11" rx="2.5" fill="#1e293b"/>
<ellipse cx="31" cy="36" rx="14" ry="9" fill="#f8fafc" stroke="#1e293b" stroke-width="1.5"/>
<circle cx="40" cy="19" r="3.5" fill="#1e293b"/><circle cx="51" cy="19" r="3.5" fill="#1e293b"/>
<circle cx="45" cy="26" r="8" fill="#f8fafc" stroke="#1e293b" stroke-width="1.5"/>
<ellipse cx="43" cy="25" rx="2.5" ry="3" fill="#1e293b"/><ellipse cx="49" cy="25" rx="2.2" ry="3" fill="#1e293b"/>
<circle cx="43.5" cy="24.5" r="1" fill="#fff"/><circle cx="49" cy="24.5" r="1" fill="#fff"/>
</svg>`;
}
if(m.type === 'alligator'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="51" rx="24" ry="4" fill="#15803d" opacity="0.28"/>
<path d="M10 38 Q16 32 22 36 L44 34 L57 37 L46 42 L20 43 Z" fill="#15803d" stroke="#14532d" stroke-width="1.5"/>
<ellipse cx="33" cy="40" rx="14" ry="4" fill="#86efac" opacity="0.65"/>
<rect x="22" y="41" width="5" height="7" rx="2" fill="#14532d"/><rect x="38" y="41" width="5" height="7" rx="2" fill="#14532d"/>
<circle cx="46" cy="33" r="2.2" fill="#fde047"/><circle cx="46.5" cy="33" r="1" fill="#0f172a"/>
</svg>`;
}
if(m.type === 'kangaroo'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="54" rx="20" ry="4" fill="#78350f" opacity="0.25"/>
<path d="M22 41 Q10 47 7 42" fill="none" stroke="#92400e" stroke-width="4.5" stroke-linecap="round"/>
<ellipse cx="31" cy="36" rx="10" ry="12" transform="rotate(15 31 36)" fill="#b45309" stroke="#78350f" stroke-width="1.4"/>
<rect x="27" y="45" width="12" height="5" rx="2" fill="#78350f"/>
<ellipse cx="40" cy="22" rx="6" ry="5" fill="#b45309" stroke="#78350f" stroke-width="1.3"/>
<ellipse cx="37" cy="14" rx="2" ry="5" transform="rotate(-15 37 14)" fill="#b45309"/>
<ellipse cx="41" cy="14" rx="2" ry="5" transform="rotate(10 41 14)" fill="#b45309"/>
<circle cx="42" cy="21" r="1.4" fill="#1e293b"/>
</svg>`;
}
if(m.type === 'three_tail_dog'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="53" rx="22" ry="4" fill="#fde047" opacity="0.28"/>
<path d="M18 35 Q6 25 9 17" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
<path d="M17 37 Q4 34 6 26" fill="none" stroke="#f59e0b" stroke-width="3.8" stroke-linecap="round"/>
<path d="M18 40 Q6 44 10 35" fill="none" stroke="#b45309" stroke-width="3.6" stroke-linecap="round"/>
<rect x="20" y="40" width="5" height="12" rx="2.5" fill="#b45309"/>
<rect x="38" y="40" width="5" height="12" rx="2.5" fill="#b45309"/>
<ellipse cx="32" cy="36" rx="14" ry="8" fill="#d97706" stroke="#78350f" stroke-width="1.4"/>
<ellipse cx="32" cy="38" rx="9" ry="4.5" fill="#fde68a" opacity="0.7"/>
<path d="M39 29 Q43 34 40 39" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
<circle cx="43" cy="37" r="2.2" fill="#fde047"/>
<circle cx="46" cy="26" r="8" fill="#d97706" stroke="#78350f" stroke-width="1.4"/>
<ellipse cx="42" cy="22" rx="3" ry="5.5" transform="rotate(-18 42 22)" fill="#92400e"/>
<ellipse cx="52" cy="27" rx="4.5" ry="3.2" fill="#fde68a"/>
<circle cx="55.5" cy="26" r="1.8" fill="#1e293b"/>
<circle cx="48.5" cy="23.5" r="1.6" fill="#1e293b"/>
<circle cx="49" cy="23" r="0.6" fill="#fff"/>
</svg>`;
}
if(m.type === 'mattress'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<ellipse cx="32" cy="52" rx="23" ry="4" fill="#818cf8" opacity="0.28"/>
<rect x="9" y="29" width="46" height="13" rx="5" fill="#f8fafc" stroke="#818cf8" stroke-width="1.8"/>
<rect x="9" y="36" width="46" height="6" rx="3" fill="#c7d2fe"/>
<rect x="40" y="23" width="13" height="8" rx="3.5" fill="#e0e7ff" stroke="#818cf8" stroke-width="1.3"/>
<circle cx="16" cy="47" r="2" fill="#38bdf8"/><circle cx="32" cy="49" r="2.2" fill="#fbbf24"/><circle cx="48" cy="47" r="2" fill="#38bdf8"/>
</svg>`;
}
if(m.type === 'moto'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs>
<linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${m.accent}"/><stop offset="45%" stop-color="${m.mane}"/><stop offset="100%" stop-color="#450a0a"/></linearGradient>
<linearGradient id="${gid}_w" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#334155"/></linearGradient>
</defs>
<ellipse cx="32" cy="52" rx="24" ry="4.5" fill="${m.mane}" opacity="0.32"/>
<path d="M5 38 L14 33 L16 37 L7 41 Z" fill="#94a3b8" stroke="#1e293b" stroke-width="0.9"/>
<circle cx="15" cy="43" r="8.5" fill="#0f172a" stroke="${m.accent}" stroke-width="1.8"/><circle cx="15" cy="43" r="4.2" fill="none" stroke="${m.mane}" stroke-width="1.5"/><circle cx="15" cy="43" r="1.8" fill="#fff"/>
<circle cx="49" cy="43" r="8.5" fill="#0f172a" stroke="${m.accent}" stroke-width="1.8"/><circle cx="49" cy="43" r="4.2" fill="none" stroke="${m.mane}" stroke-width="1.5"/><circle cx="49" cy="43" r="1.8" fill="#fff"/>
<path d="M12 34 L22 25 L38 24 L49 30 L45 39 L20 39 Z" fill="url(#${gid})" stroke="${m.accent}" stroke-width="1.3" stroke-linejoin="round"/>
<path d="M25 25 L35 21 L44 26 L36 28 Z" fill="#7f1d1d" stroke="${m.accent}" stroke-width="0.9"/>
<polygon points="39,23 47,19 49,25 42,27" fill="#7dd3fc" opacity="0.85"/>
<line x1="40" y1="24" x2="49" y2="43" stroke="url(#${gid}_w)" stroke-width="3" stroke-linecap="round"/>
<polygon points="50,28 57,30 51,34" fill="#fef08a"/>
<path d="M18 28 Q23 23 29 27" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
</svg>`;
}
if(m.type === 'car'){
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${m.accent}"/><stop offset="50%" stop-color="${m.body}"/><stop offset="100%" stop-color="#0a0a12"/></linearGradient></defs>
<ellipse cx="32" cy="52" rx="24" ry="4.5" fill="${m.accent}" opacity="0.28"/>
<path d="M8 40 L12 28 L24 23 L42 23 L54 31 L57 40 Z" fill="url(#${gid})" stroke="${m.accent}" stroke-width="1.3"/>
<polygon points="24,25 40,25 47,31 20,31" fill="#80d8ff" opacity="0.75"/>
<path d="M6 31 L12 29 L11 34 L6 34 Z" fill="${m.mane}"/>
<rect x="52" y="34" width="5" height="3" rx="1" fill="#fff59d"/>
<circle cx="19" cy="43" r="6.5" fill="#111" stroke="${m.accent}" stroke-width="1.5"/><circle cx="19" cy="43" r="2.5" fill="${m.mane}"/>
<circle cx="46" cy="43" r="6.5" fill="#111" stroke="${m.accent}" stroke-width="1.5"/><circle cx="46" cy="43" r="2.5" fill="${m.mane}"/>
</svg>`;
}
const wings = m.wings ? `<path d="M22 24 Q8 6 4 22 Q12 28 22 27 Z" fill="${m.mane}" opacity="0.85"/><path d="M36 22 Q50 6 56 20 Q46 27 36 25 Z" fill="${m.mane}" opacity="0.85"/>` : '';
const fire = isDia ? `<path d="M12 30 Q6 20 15 16 Q13 24 19 25 Z" fill="${m.accent}" opacity="0.85"/><path d="M44 18 Q52 10 48 22 Z" fill="${m.mane}" opacity="0.9"/>` : '';
const horns = m.type === 'dragon' ? `<path d="M48 16 L43 8 L50 13 Z" fill="${m.accent}"/><path d="M51 16 L50 7 L54 14 Z" fill="${m.accent}"/>` : '';
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${m.accent}"/><stop offset="50%" stop-color="${m.body}"/><stop offset="100%" stop-color="#111"/></linearGradient></defs>
${wings}${fire}
<ellipse cx="32" cy="52" rx="20" ry="5" fill="rgba(0,0,0,.4)"/>
<rect x="18" y="38" width="5" height="14" rx="2" fill="${m.body}"/>
<rect x="26" y="39" width="5" height="13" rx="2" fill="${m.body}"/>
<rect x="37" y="38" width="5" height="14" rx="2" fill="${m.body}"/>
<ellipse cx="30" cy="34" rx="16" ry="9" fill="url(#${gid})" stroke="${m.accent}" stroke-width="1"/>
<path d="M38 30 L48 16 L54 20 L46 34 Z" fill="${m.body}" stroke="${m.accent}" stroke-width="0.8"/>
<path d="M48 16 L56 18 L55 24 L47 22 Z" fill="${m.body}"/>
${horns}
<path d="M38 26 Q42 14 48 15" stroke="${m.mane}" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M15 32 Q6 36 8 46" stroke="${m.mane}" stroke-width="4" fill="none" stroke-linecap="round"/>
<circle cx="52" cy="19" r="1.4" fill="${isDia ? '#fff' : '#111'}"/>
</svg>`;
}
function skinSprite(cls, skinKey, gender){
const g = gender || (typeof save !== 'undefined' && save.gender) || 'male';
const isFem = g === 'female';
const s = getEffectiveSkin(cls, skinKey, g);
const a = s.accent, b = s.body, p = s.pants, sk = s.skin, th = s.theme;
const isDia = s.currency === 'diamond' || s.currency === 'special';
const gid = `sk_${cls}_${skinKey}_${g}_${Math.floor(Math.random()*99999)}`;
const cape = `<path d="M9 14 L5 28 L16 26 L27 28 L23 14 Z" fill="${th}" opacity="${isDia ? '0.92' : '0.72'}" stroke="${a}" stroke-width="0.6"/>`;
const legs = isFem
? `<rect x="12.2" y="23.5" width="2.8" height="6" rx="1.4" fill="${sk}"/><rect x="17" y="23.5" width="2.8" height="6" rx="1.4" fill="${sk}"/><rect x="11.6" y="27.5" width="3.8" height="2.4" rx="1" fill="${b}"/><rect x="16.6" y="27.5" width="3.8" height="2.4" rx="1" fill="${b}"/>`
: `<rect x="11.5" y="23" width="3.5" height="6.5" rx="1.5" fill="${p}"/><rect x="17" y="23" width="3.5" height="6.5" rx="1.5" fill="${p}"/><rect x="11" y="28" width="4.5" height="2" rx="1" fill="#222"/><rect x="16.5" y="28" width="4.5" height="2" rx="1" fill="#222"/>`;
const torso = isFem
? `
<path d="M11 13.5 L21 13.5 L19.5 19.5 L22.5 25 L9.5 25 L12.5 19.5 Z" fill="url(#${gid})" stroke="${a}" stroke-width="0.7" stroke-linejoin="round"/>
<ellipse cx="9.8" cy="15" rx="2.4" ry="1.8" fill="${a}" stroke="${b}" stroke-width="0.5"/>
<ellipse cx="22.2" cy="15" rx="2.4" ry="1.8" fill="${a}" stroke="${b}" stroke-width="0.5"/>
<rect x="12" y="19" width="8" height="1.6" rx="0.6" fill="#ffd54f"/>
${s.isFirstRecharge ? `<circle cx="16" cy="16.8" r="2.6" fill="#4a044e" stroke="#f472b6" stroke-width="0.75"/><path d="M14.9 15.3 H17.3 V16.05 H15.75 V16.65 H17.0 V17.35 H15.75 V18.4 H14.9 Z" fill="#fdf4ff"/>` : `<polygon points="16,14.8 17.6,17 16,19.2 14.4,17" fill="${isDia ? '#fff' : '#ffd54f'}" opacity="0.95"/>`}`
: `
<rect x="9.5" y="13.5" width="13" height="10.5" rx="3.5" fill="url(#${gid})" stroke="${a}" stroke-width="0.7"/>
<ellipse cx="9" cy="15" rx="3" ry="2.2" fill="${a}" stroke="${b}" stroke-width="0.6"/>
<ellipse cx="23" cy="15" rx="3" ry="2.2" fill="${a}" stroke="${b}" stroke-width="0.6"/>
<rect x="10" y="20.5" width="12" height="2" fill="#3e2723"/>
<rect x="14.5" y="20" width="3" height="3" rx="0.6" fill="#ffd54f"/>
${s.isFirstRecharge ? `<circle cx="16" cy="17.4" r="2.7" fill="#4a0000" stroke="#ffd740" stroke-width="0.7"/><path d="M14.8 15.8 H17.4 V16.6 H15.7 V17.25 H17.05 V18.0 H15.7 V19.1 H14.8 Z" fill="#ffd740"/>` : `<polygon points="16,15 18,17.5 16,20 14,17.5" fill="${isDia ? '#fff' : '#ffd54f'}" opacity="0.9"/>`}`;
const hairCol = isFem ? ((!skinKey || skinKey === 'default') ? (cls === 'mage' ? '#f472b6' : cls === 'tank' ? '#fbbf24' : '#c084fc') : (isDia ? a : '#5c3317')) : '#3e2723';
const backHair = isFem ? `<path d="M9.5 7.5 Q7.5 16 10 21 L22 21 Q24.5 16 22.5 7.5 Q16 3 9.5 7.5 Z" fill="${hairCol}" opacity="0.98"/>` : '';
const eyeCol = isDia ? (s.crown || a) : '#1a1a1a';
let headAndGear = `${backHair}<circle cx="16" cy="9" r="4.5" fill="${sk}"/><circle cx="14.3" cy="9.2" r="0.9" fill="${eyeCol}"/><circle cx="17.7" cy="9.2" r="0.9" fill="${eyeCol}"/>`;
if(isFem){
headAndGear += `<path d="M13.5 11.2 Q16 12.2 18.5 11.2" stroke="#e11d48" stroke-width="0.7" fill="none" stroke-linecap="round"/>`;
}
let weapon = '';
if(cls === 'tank'){
headAndGear += isFem
? `<path d="M11.5 7.5 Q16 3 20.5 7.5 L19 5.5 L16 3.5 L13 5.5 Z" fill="${a}" stroke="${b}" stroke-width="0.6"/><circle cx="16" cy="5.5" r="1" fill="#ff5252"/>`
: `<path d="M11 8.5 Q16 2 21 8.5 Z" fill="${a}" stroke="${b}" stroke-width="0.7"/><path d="M15 2 L16 0 L17 2 L16 5 Z" fill="#ff5252"/><rect x="13" y="7.5" width="6" height="1.2" rx="0.5" fill="#222"/>`;
weapon = `<path d="M3.5 15 L8.5 14.5 L8.5 22 Q6 24.5 3.5 22 Z" fill="${a}" stroke="#ffd54f" stroke-width="0.85"/><line x1="25.5" y1="22" x2="25.5" y2="26" stroke="#5d4037" stroke-width="1.6"/><rect x="23" y="20.5" width="5" height="1.6" rx="0.6" fill="#ffd54f"/><polygon points="25.5,7 27.2,10 26.8,20.5 24.2,20.5 23.8,10" fill="#e2e8f0" stroke="${a}" stroke-width="0.6"/>`;
} else if(cls === 'archer'){
headAndGear += isFem
? `<path d="M11.2 6.8 Q16 4.8 20.8 6.8" stroke="${a}" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="21.5" cy="6.5" r="1.5" fill="${th}"/><path d="M21 7 Q25 11 23 16" stroke="${hairCol}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
: `<path d="M11 9 Q16 3 21 9 L20 6 Q16 3 12 6 Z" fill="${b}"/><rect x="11.3" y="6.2" width="9.4" height="1.8" rx="0.8" fill="${a}"/>`;
weapon = `<path d="M24 7 Q30 17 24 27" stroke="#ffd54f" stroke-width="1.6" fill="none"/><line x1="24" y1="7" x2="24" y2="27" stroke="#e0f7fa" stroke-width="0.7"/><line x1="18" y1="17" x2="29" y2="17" stroke="#fff" stroke-width="1"/><polygon points="30,17 27,15.5 27,18.5" fill="${a}"/>`;
} else {
headAndGear += `<path d="M10 7.5 L22 7.5 L16 0.5 Z" fill="${b}" stroke="${a}" stroke-width="0.7"/><rect x="11.5" y="6" width="9" height="1.5" fill="#ffd54f"/>`;
weapon = `<line x1="26" y1="8" x2="26" y2="27" stroke="#8d6e63" stroke-width="1.5"/><circle cx="26" cy="6.5" r="3" fill="${a}" stroke="#fff" stroke-width="0.7"/><circle cx="26" cy="6.5" r="1.2" fill="#fff"/>`;
}
let wingsAndAura = '';
if(s.isFirstRecharge){
const wOut = isFem ? '#c026d3' : '#ff1744';
const wIn  = isFem ? '#f472b6' : '#ff9100';
const wStr = isFem ? '#f9a8d4' : '#ffd740';
wingsAndAura = `
<circle cx="16" cy="16" r="15" fill="none" stroke="${wIn}" stroke-width="1.4" opacity="0.88" stroke-dasharray="3.5 1.8"/>
<path d="M11 16 Q1 4 1.5 14 Q4 16 2.5 20 Q7 22 11 19 Z" fill="${wOut}" opacity="0.92" stroke="${wStr}" stroke-width="0.7"/>
<path d="M11 16 Q4 8 4.5 15 Q7 18 11 18 Z" fill="${wIn}" opacity="0.95"/>
<path d="M21 16 Q31 4 30.5 14 Q28 16 29.5 20 Q25 22 21 19 Z" fill="${wOut}" opacity="0.92" stroke="${wStr}" stroke-width="0.7"/>
<path d="M21 16 Q28 8 27.5 15 Q25 18 21 18 Z" fill="${wIn}" opacity="0.95"/>
<polygon points="11.5,3.5 13.5,0.5 16,2.5 18.5,0.5 20.5,3.5" fill="${wStr}"/>`;
} else if(isDia){
wingsAndAura = `
<circle cx="16" cy="16" r="15" fill="none" stroke="${th}" stroke-width="1.3" opacity="0.8" stroke-dasharray="3 2"/>
<path d="M11 15 Q2 7 3 18 Q6 21 11 19 Z" fill="${th}" opacity="0.85" stroke="${a}" stroke-width="0.7"/>
<path d="M21 15 Q30 7 29 18 Q26 21 21 19 Z" fill="${th}" opacity="0.85" stroke="${a}" stroke-width="0.7"/>
<polygon points="11.5,3.5 13.5,0.5 16,2.5 18.5,0.5 20.5,3.5" fill="${s.crown || '#ffd740'}"/>`;
} else if(skinKey === 'dragon' || skinKey === 'radiant' || s.price >= 10000){
wingsAndAura = `
<path d="M11 15 Q4 10 5 18 Q8 20 11 18 Z" fill="${a}" opacity="0.65"/>
<path d="M21 15 Q28 10 27 18 Q24 20 21 18 Z" fill="${a}" opacity="0.65"/>
<ellipse cx="16" cy="2" rx="7" ry="1.6" fill="none" stroke="#ffd54f" stroke-width="1" opacity="0.9"/>`;
}
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${a}"/><stop offset="55%" stop-color="${b}"/><stop offset="100%" stop-color="${p}"/></linearGradient></defs>
${wingsAndAura}${cape}${legs}${torso}${headAndGear}${weapon}
</svg>`;
}
function abilityIconSVG(id){
switch(id){
case 'bash': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_bash" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="50%" stop-color="#ffd54f"/><stop offset="100%" stop-color="#e65100"/></linearGradient></defs><path d="M20 4 L32 9 V20 C32 28 26 33 20 36 C14 33 8 28 8 20 V9 Z" fill="url(#ab_bash)" stroke="#4e2a00" stroke-width="2"/><path d="M20 9 L27 12 V20 C27 25 23 29 20 31 Z" fill="#fff" opacity=".35"/><path d="M14 20 L26 20 M20 14 L20 26" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
case 'taunt': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#b71c1c" stroke="#ff8a80" stroke-width="2"/><path d="M12 13 L18 17 M28 13 L22 17" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="15" cy="19" r="2.2" fill="#ffd54f"/><circle cx="25" cy="19" r="2.2" fill="#ffd54f"/><path d="M14 27 Q20 22 26 27" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6 10 L10 14 M34 10 L30 14" stroke="#ffab40" stroke-width="2" stroke-linecap="round"/></svg>`;
case 'quake': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_qk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffeb3b"/><stop offset="100%" stop-color="#d84315"/></linearGradient></defs><path d="M6 32 L14 16 L20 24 L26 12 L34 32 Z" fill="url(#ab_qk)" stroke="#4e1500" stroke-width="1.8"/><path d="M18 32 L21 22 L17 18 L22 10" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="20" cy="33" rx="15" ry="3.5" fill="none" stroke="#ffab40" stroke-width="2"/></svg>`;
case 'multishot': return `<svg viewBox="0 0 40 40"><g stroke="#b9f6ca" stroke-width="2.2" stroke-linecap="round"><line x1="8" y1="28" x2="29" y2="9"/><line x1="8" y1="22" x2="32" y2="18"/><line x1="10" y1="15" x2="30" y2="28"/></g><polygon points="31,7 25,8 29,13" fill="#ffd54f"/><polygon points="34,18 28,15 28,21" fill="#ffd54f"/><polygon points="32,29 26,25 27,31" fill="#ffd54f"/></svg>`;
case 'trap': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="13" fill="rgba(255,82,82,.25)" stroke="#ff8a65" stroke-width="2" stroke-dasharray="4 3"/><path d="M10 26 L14 14 L18 24 L22 12 L26 24 L30 15" fill="none" stroke="#eceff1" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="23" r="4" fill="#ff5252" stroke="#fff" stroke-width="1.2"/></svg>`;
case 'rain': return `<svg viewBox="0 0 40 40"><path d="M10 14 Q14 7 22 10 Q28 7 31 14 Q34 19 28 21 L12 21 Q7 19 10 14 Z" fill="#90a4ae" stroke="#eceff1" stroke-width="1.5"/><g stroke="#69f0ae" stroke-width="2.2" stroke-linecap="round"><line x1="13" y1="23" x2="10" y2="33"/><line x1="20" y1="23" x2="17" y2="35"/><line x1="27" y1="23" x2="24" y2="33"/></g><polygon points="10,35 8,30 13,31" fill="#ffd54f"/><polygon points="17,37 15,32 20,33" fill="#ffd54f"/><polygon points="24,35 22,30 27,31" fill="#ffd54f"/></svg>`;
case 'fireball': return `<svg viewBox="0 0 40 40"><defs><radialGradient id="ab_fb"><stop offset="0%" stop-color="#fff"/><stop offset="45%" stop-color="#ffeb3b"/><stop offset="100%" stop-color="#dd2c00"/></radialGradient></defs><path d="M20 4 C27 11 32 17 31 24 C30 31 25 35 20 35 C14 35 9 30 9 23 C9 16 14 12 16 7 C17 11 19 12 20 4 Z" fill="url(#ab_fb)" stroke="#ff6d00" stroke-width="1.5"/><circle cx="20" cy="24" r="6" fill="#fff" opacity=".65"/></svg>`;
case 'nova': return `<svg viewBox="0 0 40 40"><g stroke="#80d8ff" stroke-width="2.5" stroke-linecap="round"><line x1="20" y1="5" x2="20" y2="35"/><line x1="5" y1="20" x2="35" y2="20"/><line x1="9" y1="9" x2="31" y2="31"/><line x1="31" y1="9" x2="9" y2="31"/></g><circle cx="20" cy="20" r="6" fill="#e1f5fe" stroke="#00b0ff" stroke-width="2"/></svg>`;
case 'meteor': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff59d"/><stop offset="55%" stop-color="#ff9100"/><stop offset="100%" stop-color="#b71c1c"/></linearGradient></defs><path d="M32 6 L18 20 L24 26 L36 10 Z" fill="#ffab40" opacity=".75"/><circle cx="17" cy="24" r="10" fill="url(#ab_mt)" stroke="#4e0000" stroke-width="1.8"/><circle cx="14" cy="21" r="3" fill="#fff" opacity=".7"/></svg>`;
case 'wshield': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient></defs><path d="M20 4 L32 9 V20 C32 28 26 34 20 37 C14 34 8 28 8 20 V9 Z" fill="url(#ab_ws)" stroke="#fffbeb" stroke-width="1.8"/><path d="M20 9 L28 12.5 V20 C28 25.5 24 30 20 32.5 C16 30 12 25.5 12 20 V12.5 Z" fill="#fef3c7" opacity=".4"/><circle cx="20" cy="20" r="4.5" fill="#fffbeb"/></svg>`;
case 'wpull': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="rgba(56,189,248,.18)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3"/><path d="M7 11 L15 17 M33 11 L25 17 M7 29 L15 23 M33 29 L25 23" stroke="#bae6fd" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="20" r="5" fill="#38bdf8" stroke="#fff" stroke-width="1.6"/></svg>`;
case 'mfire': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#ea580c" stroke="#fed7aa" stroke-width="2"/><circle cx="20" cy="19" r="7" fill="#fef08a"/></svg>`;
case 'mnova': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="rgba(168,85,247,.25)" stroke="#c084fc" stroke-width="2.4"/><circle cx="20" cy="20" r="7" fill="#e9d5ff"/></svg>`;
case 'mmeteor': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="11" fill="#dc2626" stroke="#fde047" stroke-width="2"/><path d="M12 12 L20 20 L28 10" stroke="#fb923c" stroke-width="3" stroke-linecap="round"/></svg>`;
case 'wult': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_wu" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="55%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><polygon points="20,3 24,25 20,32 16,25" fill="url(#ab_wu)" stroke="#fef3c7" stroke-width="1.2"/><rect x="13" y="23" width="14" height="3.2" rx="1.4" fill="#fde047" stroke="#78350f" stroke-width="1"/><ellipse cx="20" cy="34" rx="13" ry="3.2" fill="none" stroke="#f59e0b" stroke-width="2"/></svg>`;
default: return '';
}
}
function getWeaponDisplay(cls, tierName){
if(cls === 'archer') return { name: `Arco ${tierName}`, type:'bow' };
if(cls === 'warrior') return { name: `Espada Grande ${tierName}`, type:'sword' };
if(cls === 'mage') return { name: `Cajado ${tierName}`, type:'staff' };
return { name: `Machado ${tierName}`, type:'axe' };
}
function getItemDisplayName(item){
if(!item) return '';
const bTag = item.bracketLabel ? ` (${item.bracketLabel})` : '';
if(item.slot === 'weapon'){
const tName = (TIERS[item.tier] || TIERS.white).name;
const bName = item.bracketName ? `${item.bracketName} ` : '';
return getWeaponDisplay(save.cls || 'tank', `${bName}${tName}`).name + bTag;
}
return item.name + (item.bracketLabel && !item.name.includes('Nv.') ? bTag : '');
}
function statsToStr(stats){
const parts = [];
if(stats.dmg) parts.push('⚔️ +' + stats.dmg);
if(stats.hp) parts.push('❤️ +' + stats.hp);
if(stats.def) parts.push('🛡️ +' + stats.def);
if(stats.mp) parts.push('💧 +' + stats.mp);
if(stats.atkSpd) parts.push('⚡ +' + stats.atkSpd + '%');
return parts.join(' • ');
}
function socketSummary(it){
if(!it || !it.sockets) return '';
const parts = [];
for(const t of ATTR_GEM_ORDER){
const lvl = it.sockets[t] || 0;
if(lvl > 0) parts.push(`${ATTR_GEMS[t].icon}Nv${lvl}`);
}
return parts.length ? parts.join(' ') : '<span style="color:#666">Sem gemas</span>';
}
function equipSprite(slot, tier, clsOverride, bracketIdx){
const t = TIERS[tier] || TIERS.white;
const c1 = t.colorLight, c2 = t.color, c3 = t.colorDark;
const cls = clsOverride || save.cls || 'tank';
const gid = nextSvgId(`eq_${slot}_${tier}`);
const bRing = (bracketIdx && bracketIdx > 0) ? `<circle cx="32" cy="32" r="29.5" fill="none" stroke="${c2}" stroke-width="1.6" stroke-dasharray="5 3" opacity=".7"/>` : '';
const aura = `<defs><radialGradient id="${gid}_au" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${c1}" stop-opacity=".35"/><stop offset="70%" stop-color="${c2}" stop-opacity=".12"/><stop offset="100%" stop-color="${c3}" stop-opacity="0"/></radialGradient><linearGradient id="${gid}_m" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="30%" stop-color="${c1}"/><stop offset="68%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient><linearGradient id="${gid}_g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="45%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#78350f"/></linearGradient></defs><circle cx="32" cy="32" r="28" fill="url(#${gid}_au)"/>`;
let art = '';
if(slot === 'weapon'){
if(cls === 'archer'){
art = `
<path d="M21 9 C38 16, 44 25, 44 32 C44 39, 38 48, 21 55" fill="none" stroke="#1e293b" stroke-width="7.5" stroke-linecap="round"/>
<path d="M21 9 C38 16, 44 25, 44 32 C44 39, 38 48, 21 55" fill="none" stroke="url(#${gid}_m)" stroke-width="5" stroke-linecap="round"/>
<rect x="40" y="27" width="7" height="10" rx="2" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1"/>
<line x1="21" y1="10" x2="21" y2="54" stroke="#e2e8f0" stroke-width="1.4" opacity="0.9"/>
<line x1="11" y1="32" x2="50" y2="32" stroke="url(#${gid}_g)" stroke-width="2.6" stroke-linecap="round"/>
<polygon points="11,32 16,28.5 14.5,32 16,35.5" fill="${c1}" opacity="0.9"/>
<polygon points="56,32 45,26.5 47.5,32 45,37.5" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1"/>
<line x1="47" y1="32" x2="54" y2="32" stroke="#ffffff" stroke-width="1" opacity="0.75"/>`;
} else if(cls === 'mage'){
art = `
<line x1="13" y1="55" x2="41" y2="21" stroke="#291d16" stroke-width="6.5" stroke-linecap="round"/>
<line x1="13" y1="55" x2="41" y2="21" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
<path d="M22 44 L27 38 M30 34 L35 28" stroke="url(#${gid}_g)" stroke-width="2.2" stroke-linecap="round"/>
<path d="M35 15 Q46 7 53 18 Q51 27 42 26" fill="none" stroke="url(#${gid}_g)" stroke-width="3" stroke-linecap="round"/>
<circle cx="44" cy="18" r="10.5" fill="${c2}" opacity="0.3"/>
<circle cx="44" cy="18" r="8.2" fill="url(#${gid}_m)" stroke="url(#${gid}_g)" stroke-width="1.8"/>
<ellipse cx="41.5" cy="15" rx="3" ry="1.8" transform="rotate(-30 41.5 15)" fill="#ffffff" opacity="0.88"/>
<circle cx="51" cy="11" r="1.4" fill="#fff"/>`;
} else {
art = `
<line x1="13" y1="53" x2="47" y2="15" stroke="#1c1917" stroke-width="6.5" stroke-linecap="round"/>
<line x1="13" y1="53" x2="47" y2="15" stroke="#78350f" stroke-width="4.2" stroke-linecap="round"/>
<circle cx="13" cy="53" r="3.4" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1"/>
<path d="M31 14 Q49 7 54 26 Q43 33 34 26 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M35 16 Q46 13 50 24" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.75"/>
<path d="M27 20 Q19 10 34 11 L34 24 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.3"/>
<polygon points="39,17 42,21 39,25 36,21" fill="#ffffff" stroke="${c3}" stroke-width="0.9"/>`;
}
} else if(slot === 'armor'){
art = `
<path d="M10 19 Q17 10 25 15 L39 15 Q47 10 54 19 L50 30 L45 27 L44 51 Q32 55 20 51 L19 27 L14 30 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M24 15 Q32 22 40 15" fill="none" stroke="url(#${gid}_g)" stroke-width="2.6"/>
<path d="M12 20 Q18 14 23 18 M52 20 Q46 14 41 18" fill="none" stroke="url(#${gid}_g)" stroke-width="2"/>
<line x1="32" y1="21" x2="32" y2="41" stroke="${c3}" stroke-width="1.5" opacity="0.65"/>
<polygon points="32,24 37.5,31 32,38 26.5,31" fill="#ffffff" stroke="url(#${gid}_g)" stroke-width="1.4"/>
<polygon points="32,26.5 35,31 32,35.5 29,31" fill="${c2}"/>
<rect x="20" y="42" width="24" height="4" rx="1" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="0.9"/>
<rect x="29" y="41.5" width="6" height="5" rx="1" fill="#fef08a" stroke="#78350f" stroke-width="0.8"/>`;
} else if(slot === 'ornament'){
art = `
<polygon points="32,8 39,22 55,26 43,37 46,53 32,45 18,53 21,37 9,26 25,22" fill="url(#${gid}_m)" stroke="url(#${gid}_g)" stroke-width="1.8" stroke-linejoin="round"/>
<polygon points="32,14 36,24 47,27 39,34 41,45 32,40 23,45 25,34 17,27 28,24" fill="${c3}" opacity="0.35"/>
<circle cx="32" cy="31" r="8.5" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1.2"/>
<polygon points="32,24.5 37.5,31 32,37.5 26.5,31" fill="#ffffff" stroke="${c3}" stroke-width="1"/>
<polygon points="32,27 34.8,31 32,35 29.2,31" fill="${c2}"/>`;
} else if(slot === 'helmet'){
art = `
<path d="M27 8 Q32 3 38 9 L35 16 L29 16 Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1"/>
<path d="M16 32 Q16 13 32 13 Q48 13 48 32 L46 51 L37 47 L32 52 L27 47 L18 51 Z" fill="url(#${gid}_m)" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M32 14 L32 29" stroke="url(#${gid}_g)" stroke-width="2.4" stroke-linecap="round"/>
<path d="M21 29 L43 29 L41 37 L23 37 Z" fill="#0f172a" stroke="url(#${gid}_g)" stroke-width="1.2"/>
<rect x="24.5" y="31.5" width="5.5" height="2.4" rx="1" fill="${c1}"/>
<rect x="34" y="31.5" width="5.5" height="2.4" rx="1" fill="${c1}"/>
<path d="M22 19 Q27 15 31 17" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>`;
} else if(slot === 'necklace'){
art = `
<path d="M14 13 Q32 34 50 13" fill="none" stroke="url(#${gid}_g)" stroke-width="3.6" stroke-linecap="round"/>
<path d="M14 13 Q32 34 50 13" fill="none" stroke="#fffbeb" stroke-width="1" stroke-dasharray="2 3" opacity="0.75"/>
<circle cx="32" cy="37" r="13" fill="url(#${gid}_g)" stroke="#451a03" stroke-width="1.4"/>
<circle cx="32" cy="37" r="10" fill="#1e293b" stroke="#fde047" stroke-width="0.8"/>
<polygon points="32,28 39,37 32,46 25,37" fill="url(#${gid}_m)" stroke="#ffffff" stroke-width="1"/>
<polygon points="32,31.5 35.5,37 32,42.5 28.5,37" fill="#ffffff" opacity="0.5"/>`;
} else {
art = `
<circle cx="32" cy="36" r="15.5" fill="none" stroke="#451a03" stroke-width="8"/>
<circle cx="32" cy="36" r="15.5" fill="none" stroke="url(#${gid}_g)" stroke-width="5.5"/>
<path d="M20 27 A15 15 0 0,1 44 27" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="0.65"/>
<polygon points="32,10 41,19 32,29 23,19" fill="url(#${gid}_m)" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>
<polygon points="32,13.5 36.5,19 32,24.5 27.5,19" fill="#ffffff" opacity="0.72"/>`;
}
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${bRing}${aura}${art}</svg>`;
}
/* ============================================================
   FUNÇÕES DE RENDER DE UI (MODAIS, LISTAS, LOJA)
   ============================================================ */
function renderShop(){
const gemBal = document.getElementById('gemBalance');
if(gemBal) gemBal.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
const bTabs = document.getElementById('bracketTabs');
if(bTabs){
bTabs.innerHTML = '';
for(const br of LEVEL_BRACKETS){
const bt = document.createElement('div');
const isLockedB = save.level < br.levelMin;
bt.className = 'bracket-tab' + (state.bracketFilter === br.id ? ' active' : '') + (isLockedB ? ' locked-b' : '');
bt.textContent = (isLockedB ? '🔒 ' : '') + br.label;
bt.onclick = () => { state.bracketFilter = br.id; renderShop(); };
bTabs.appendChild(bt);
}
}
const tierTabs = document.getElementById('tierTabs');
tierTabs.innerHTML = '';
for(const t of TIER_ORDER){
const b = document.createElement('div');
b.className = 'tier-tab' + (state.tierFilter === t ? ' active' : '');
b.textContent = TIERS[t].name;
b.style.borderColor = state.tierFilter === t ? TIERS[t].color : '';
b.onclick = () => { state.tierFilter = t; renderShop(); };
tierTabs.appendChild(b);
}
const list = document.getElementById('equipShopList');
list.innerHTML = '';
const tier = state.tierFilter;
const bId = state.bracketFilter || 'b1';
const items = SHOP_CATALOG.filter(i => i.tier === tier && i.bracketId === bId);
for(const item of items){
const card = document.createElement('div');
card.className = 'shop-card';
card.style.borderColor = TIERS[tier].color + '88';
const owned = save.purchasedItems.includes(item.id);
const locked = save.level < item.levelMin;
if(locked) card.classList.add('locked');
const canAfford = canAffordGems(item.price);
const priceParts = [
['white', item.price.white],
['green', item.price.green],
['yellow', item.price.yellow],
['red', item.price.red]
].filter(([, amt]) => amt > 0).map(([c, amt]) => {
const ok = (save.gems[c] || 0) >= amt;
return `<span style="color:${ok ? '#8bd48b' : '#ff6b6b'}">${amt}${stoneDiamond(c,13)}</span>`;
});
const priceStr = priceParts.join(' ');
const pwr = calcItemPower(item);
const dispName = getItemDisplayName(item);
card.innerHTML = `
<div>
<div class="swatch" style="color:${TIERS[tier].color}">${equipSprite(item.slot, tier, null, item.bracketIdx)}</div>
<h4 style="color:${TIERS[tier].colorLight}">${dispName}</h4>
<div class="card-power">⚡ +${pwr} Poder</div>
<div class="card-stats">${statsToStr(item.stats)}</div>
</div>
<div>
<div class="price">${priceStr}</div>
<button class="" style="${owned ? 'opacity:0.6;background:#334155;border-color:#64748b' : (!locked && !canAfford ? 'opacity:0.65;filter:grayscale(0.35)' : '')}" ${(locked || owned) ? 'disabled' : ''}>${owned ? '✅ Já possui' : (locked ? 'Lv ' + item.levelMin : 'Comprar')}</button>
</div>
${locked ? '<div class="lock">🔒</div>' : ''}`;
if(!locked && !owned) card.querySelector('button').onclick = () => buyShopItem(item);
list.appendChild(card);
}
}
function renderSkins(){
const goldEl = document.getElementById('shopGold');
if(goldEl) goldEl.textContent = save.gold.toLocaleString('pt-BR');
const list = document.getElementById('shopList');
list.innerHTML = '';
for(const key in SKINS){
const s = SKINS[key];
if(s.currency !== 'gold') continue;
const owned = save.ownedSkins.includes(key);
const equipped = save.equippedSkin === key;
const card = document.createElement('div');
card.className = 'shop-card';
card.innerHTML = `
<div class="swatch" style="color:${s.theme}"><canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas></div>
<h4>${s.name}</h4>
${s.statBonus ? `<div class="card-power">⚡ +${calcSkinPower(s).toLocaleString('pt-BR')} Poder</div><div class="card-stats">⚔️ +${s.statBonus.dmg} • ❤️ +${s.statBonus.hp}<br>🛡️ +${s.statBonus.def} • ⚡ +${s.statBonus.atkSpd}% Vel.Atk</div>` : '<div class="card-stats">Visual Inicial</div>'}
<div class="price">${coinIconSVG(13)} ${s.price.toLocaleString('pt-BR')}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : ''}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipada' : owned ? 'Equipar' : 'Comprar'}</button>`;
const btn = card.querySelector('button');
if(equipped) btn.disabled = true;
else if(owned) btn.onclick = () => equipSkin(key);
else btn.onclick = () => buySkin(key);
list.appendChild(card);
renderSkinThumbToCanvas(card.querySelector('canvas.skin-thumb-3d'), key);
}
}
function renderDiamondSkins(){
const diaEl = document.getElementById('shopDiamonds');
if(diaEl) diaEl.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const list = document.getElementById('diamondShopList');
list.innerHTML = '';
for(const key in SKINS){
const s = SKINS[key];
if(s.currency !== 'diamond') continue;
const owned = save.ownedSkins.includes(key);
const equipped = save.equippedSkin === key;
const card = document.createElement('div');
card.className = 'shop-card premium';
card.innerHTML = `
<div>
<div class="swatch" style="color:${s.theme}"><canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas></div>
<h4 style="color:${s.accent}">${s.name}</h4>
<div class="card-power">⚡ +${calcSkinPower(s).toLocaleString('pt-BR')} Poder</div>
<div class="card-stats">${s.statBonus ? `⚔️ +${s.statBonus.dmg} • ❤️ +${s.statBonus.hp}<br>🛡️ +${s.statBonus.def} • ⚡ +${s.statBonus.atkSpd}% Vel.Atk` : '✨ Aura &amp; Chamas Animadas'}</div>
</div>
<div>
<div class="price dia">${diaIconSVG(13)} ${s.price.toLocaleString('pt-BR')}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}" ${equipped ? 'disabled' : ''}>${equipped ? 'Equipada' : owned ? 'Equipar' : 'Comprar'}</button>
</div>`;
const btn = card.querySelector('button');
if(equipped) btn.disabled = true;
else if(owned) btn.onclick = () => equipSkin(key);
else btn.onclick = () => buyDiamondSkin(key);
list.appendChild(card);
renderSkinThumbToCanvas(card.querySelector('canvas.skin-thumb-3d'), key);
}
}
function renderMounts(){
const mg = document.getElementById('mountGold'); if(mg) mg.textContent = save.gold.toLocaleString('pt-BR');
const md = document.getElementById('mountDiamonds'); if(md) md.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const banner = document.getElementById('mountUnlockBanner');
const levelUnlocked = true;
if(banner){
banner.textContent = '🐎 Montaria 3D disponível! Compre e monte para ganhar +30% de velocidade!';
banner.style.color = '#8bd48b';
}
const list = document.getElementById('mountShopList');
ensureMountThumbnailLoaded();
if(!list) return;
list.innerHTML = '';
for(const key in MOUNTS){
const m = MOUNTS[key];
if(m.currency === 'bossCoins' || m.currency === 'clanCoins') continue;
const owned = (save.ownedMounts || []).includes(key);
const isCheckin7 = m.currency === 'checkin7';
const isSpecial = m.currency === 'special' || isCheckin7;
const unlocked = levelUnlocked || (isCheckin7 && owned);
const isDia = m.currency === 'diamond' || isSpecial;
const equipped = save.equippedMount === key;
const card = document.createElement('div');
card.className = 'shop-card' + (isDia ? ' premium' : '') + (!unlocked ? ' locked' : '');
const priceTxt = isCheckin7 ? '📅 Prêmio 7º Dia (Check-in)' : (m.currency === 'special' ? '🔒 Limitada ao Evento (1ª Recarga)' : (isDia ? `${diaIconSVG(13)} ${m.price.toLocaleString('pt-BR')}` : `${coinIconSVG(13)} ${m.price.toLocaleString('pt-BR')}`));
const btnLbl = !unlocked ? (isCheckin7 ? '7º Dia' : 'Nv.40') : equipped ? 'Desmontar' : owned ? 'Montar' : (isCheckin7 ? '7º Dia (Check-in)' : m.currency === 'special' ? 'Limitada (Evento)' : 'Comprar');
const btnDisabled = !unlocked || (isSpecial && !owned);
card.innerHTML = `
<div>
<div class="swatch mount-thumb-slot" data-mount="${key}" style="color:${m.mane}">${window._mountThumbUrl && m.is3D ? `<img src="${window._mountThumbUrl}" alt="${m.name}" style="width:100%;height:100%;object-fit:contain">` : mountSprite(key)}</div>
<h4 style="color:${isDia ? m.accent : '#fff'}">${m.name}</h4>
<div class="card-power">💨 +${Math.round(m.speedBonus*100)}% Vel. • ⚡ +${calcMountPower(m).toLocaleString('pt-BR')} Poder</div>
${isDia ? '<div style="font-size:9px;color:#ffd54f;margin-bottom:4px">🔥 Efeito Épico em Movimento</div>' : ''}
</div>
<div>
<div class="price ${isDia ? 'dia' : ''}">${priceTxt}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : (isDia ? 'dia-btn' : '')}" ${btnDisabled ? 'disabled' : ''}>${btnLbl}</button>
</div>
${!unlocked ? '<div class="lock">🔒</div>' : ''}`;
const btn = card.querySelector('button');
if(unlocked){
if(equipped) btn.onclick = () => unequipMount();
else if(owned) btn.onclick = () => equipMount(key);
else if(!isSpecial) btn.onclick = () => buyMount(key);
}
list.appendChild(card);
}
}
function renderMyMounts(){
ensureMountThumbnailLoaded();
const banner = document.getElementById('myMountsBanner');
const levelUnlocked = (save.level || 1) >= MOUNT_UNLOCK_LEVEL;
if(banner){
banner.textContent = levelUnlocked
? '✅ Nível 40+ atingido! O poder das suas montarias está ativo.'
: `🔒 Você pode montar, mas o poder das montarias só aumenta no Nível ${MOUNT_UNLOCK_LEVEL} (Você está no Nv.${save.level || 1}).`;
banner.style.color = levelUnlocked ? '#8bd48b' : '#ffab40';
}
const list = document.getElementById('myMountsList');
if(!list) return;
const ownedKeys = [...new Set(save.ownedMounts || [])].filter(k => MOUNTS[k]);
if(ownedKeys.length === 0){
list.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:24px 12px;color:#9cd4ff;font-size:13px;font-weight:700">Você ainda não possui nenhuma montaria.<br>Adquira montarias na Loja, Torre dos Chefões, Loja do Clã ou Check-in de 7 dias!</div>';
return;
}
list.innerHTML = '';
for(const key of ownedKeys){
const m = MOUNTS[key];
const equipped = save.equippedMount === key;
const pwr = calcMountPower(m);
const card = document.createElement('div');
card.className = 'shop-card' + (m.currency === 'diamond' || m.exclusive ? ' premium' : '');
card.innerHTML = `
<div>
<div class="swatch mount-thumb-slot" data-mount="${key}" style="color:${m.mane}">${window._mountThumbUrl && m.is3D ? `<img src="${window._mountThumbUrl}" alt="${m.name}" style="width:100%;height:100%;object-fit:contain">` : mountSprite(key)}</div>
<h4 style="color:${m.accent || '#fff'}">${m.name}</h4>
<div class="card-power">💨 +${Math.round(m.speedBonus*100)}% Vel. • ⚡ +${pwr.toLocaleString('pt-BR')} Poder${levelUnlocked ? '' : ' (Nv.40)'}</div>
</div>
<div>
<button class="${equipped ? 'equipped' : 'owned'}">${equipped ? 'Desmontar' : 'Montar'}</button>
</div>`;
card.querySelector('button').onclick = () => {
if(equipped) unequipMount();
else equipMount(key);
};
list.appendChild(card);
}
}
function renderWings(){
const wd = document.getElementById('wingDiamonds');
if(wd) wd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const wico = document.getElementById('wingDiaIco');
if(wico) wico.innerHTML = diaIconSVG(14);
const list = document.getElementById('wingShopList');
if(!list) return;
list.innerHTML = '';
const eventOn = isPurpleWingEventActive();
for(const key in WINGS){
const w = WINGS[key];
const owned = (save.ownedWings || []).includes(key);
const equipped = save.equippedWing === key;
const pwr = calcWingPower(w);
const isFreeToday = (key === 'flame_purple' && eventOn && !owned);
const card = document.createElement('div');
card.className = 'shop-card premium';
card.style.borderColor = w.edge + '99';
card.innerHTML = `
<div>
<div class="swatch" style="color:${w.mid}">${wingSprite(key)}</div>
<h4 style="color:${w.edge}">${w.name}</h4>
<div class="card-power">⚡ +${pwr.toLocaleString('pt-BR')} Poder</div>
<div class="card-stats">⚔️ +${w.statBonus.dmg} • ❤️ +${w.statBonus.hp.toLocaleString('pt-BR')} • 🛡️ +${w.statBonus.def} • ⚡ +${w.statBonus.atkSpd}%</div>
${isFreeToday ? '<div style="font-size:10px;color:#f0abfc;font-weight:900;margin-top:3px">🎁 Grátis Hoje na aba Eventos!</div>' : ''}
</div>
<div>
<div class="price dia">${isFreeToday ? '🎁 Grátis em Eventos (Hoje)' : `${diaIconSVG(13)} ${w.price.toLocaleString('pt-BR')}`}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${equipped ? 'Desequipar' : owned ? 'Equipar' : isFreeToday ? 'Ir p/ Eventos' : 'Comprar'}</button>
</div>`;
const btn = card.querySelector('button');
if(equipped) btn.onclick = () => unequipWing();
else if(owned) btn.onclick = () => equipWing(key);
else if(isFreeToday) btn.onclick = () => { closeModal('shopModal'); openEventsFromLobby(); };
else btn.onclick = () => buyWing(key);
list.appendChild(card);
}
}
function renderEquip(){
const banner = document.getElementById('equipPowerBanner');
if(banner) banner.textContent = '⚡ Poder Total: ' + calcPlayerPower().toLocaleString('pt-BR');
const leftEl = document.getElementById('equipLeft');
const rightEl = document.getElementById('equipRight');
const centerEl = document.getElementById('charCenter');
leftEl.innerHTML = ''; rightEl.innerHTML = '';
for(const sl of LEFT_SLOTS) leftEl.appendChild(renderSlotCard(sl));
for(const sl of RIGHT_SLOTS) rightEl.appendChild(renderSlotCard(sl));
const cls = save.cls || 'tank';
const sk = SKINS[save.equippedSkin] || SKINS.default;
const charName = save.charName || save.playerName || 'Herói';
const portraitHtml = is3DHeroClass(cls)
? `<canvas id="equipArcherCanvas" width="130" height="130" style="width:86px;height:86px;display:block;margin:0 auto"></canvas>`
: skinSprite(cls, save.equippedSkin);
centerEl.innerHTML = `
<div class="char-portrait">${portraitHtml}</div>
<div style="font-size:13px;font-weight:900;color:#fff">${charName}</div>
<div style="font-size:9.5px;color:#94a3b8;font-weight:700">ID: ${getPlayerUniqueId()}</div>
<div style="font-size:10px;color:#8bd48b;font-weight:700">${CLASSES[cls].name} • Lv ${save.level}</div>
<div style="font-size:9px;color:${sk.accent};margin-top:3px">Skin: ${sk.name}</div>
${save.equippedWing && WINGS[save.equippedWing] ? `<div style="font-size:9px;color:${WINGS[save.equippedWing].edge};margin-top:2px">🔥 ${WINGS[save.equippedWing].name}</div>` : ''}`;
if(is3DHeroClass(cls)){
const eqCv = document.getElementById('equipArcherCanvas');
if(eqCv){
const eqCtx = eqCv.getContext('2d');
const prevFlag = window._usingLobbyPreview;
window._usingLobbyPreview = true;
try {
eqCtx.clearRect(0, 0, eqCv.width, eqCv.height);
drawArcher3DPreview(eqCtx, eqCv.width * 0.5, eqCv.height * 0.56, 122, {
cls: cls,
gender: save.gender || 'female',
skinKey: save.equippedSkin || 'default',
wingKey: save.equippedWing || null,
isMounted: !!getActiveMount(),
yaw: 0.18
});
} finally {
window._usingLobbyPreview = prevFlag;
}
}
}
const invList = document.getElementById('invList');
invList.innerHTML = '';
const nChests = (save.dungeonChests && save.dungeonChests.normal) || 0;
const eChests = (save.dungeonChests && save.dungeonChests.epic) || 0;
document.getElementById('invCount').textContent = save.inventory.length + nChests + eChests;
if(nChests > 0 || eChests > 0){
const chestWrap = document.createElement('div');
chestWrap.style.cssText = 'grid-column:1/-1;background:linear-gradient(135deg,rgba(30,41,59,0.95),rgba(15,23,42,0.95));border:1.5px solid rgba(251,191,36,0.55);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px;margin-bottom:4px';
let chHtml = '<div style="font-size:12px;font-weight:900;color:#fbbf24">🎁 Baús da Masmorra</div>';
if(nChests > 0){
chHtml += `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(0,0,0,0.28);padding:7px 9px;border-radius:9px;border:1px solid rgba(56,189,248,0.35)">
<div><div style="font-size:11.5px;font-weight:900;color:#7ce8ff">🧰 Baú Normal ×${nChests}</div><div style="font-size:10px;color:#cbd5e1">${(isDungeonXpBoostActive()?20000:10000).toLocaleString('pt-BR')} XP${isDungeonXpBoostActive()?' (200%)':''} + ~50 💎 + Pedras</div></div>
<div style="display:flex;gap:5px"><button type="button" class="equip-btn" style="padding:6px 9px" onclick="openDungeonChest('normal',1)">Abrir 1</button>${nChests > 1 ? `<button type="button" class="btn-primary" style="padding:6px 9px;font-size:10.5px" onclick="openDungeonChest('normal',${nChests})">Abrir Tudo</button>` : ''}</div>
</div>`;
}
if(eChests > 0){
chHtml += `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(0,0,0,0.28);padding:7px 9px;border-radius:9px;border:1px solid rgba(244,63,94,0.45)">
<div><div style="font-size:11.5px;font-weight:900;color:#fda4af">👑 Baú Épico ×${eChests}</div><div style="font-size:10px;color:#cbd5e1">${(isDungeonXpBoostActive()?40000:20000).toLocaleString('pt-BR')} XP${isDungeonXpBoostActive()?' (200%)':''} + ~120 💎 + Pedras</div></div>
<div style="display:flex;gap:5px"><button type="button" class="equip-btn" style="padding:6px 9px" onclick="openDungeonChest('epic',1)">Abrir 1</button>${eChests > 1 ? `<button type="button" class="btn-primary" style="padding:6px 9px;font-size:10.5px" onclick="openDungeonChest('epic',${eChests})">Abrir Tudo</button>` : ''}</div>
</div>`;
}
chestWrap.innerHTML = chHtml;
invList.appendChild(chestWrap);
}
if(save.inventory.length === 0 && nChests === 0 && eChests === 0){
invList.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#666;padding:20px">Mochila vazia</div>';
return;
}
for(const it of save.inventory){
const div = document.createElement('div');
div.className = 'inv-item';
const tot = getItemTotalStats(it);
div.innerHTML = `
<div class="inv-top">
<div class="inv-pic">${equipSprite(it.slot, it.tier || 'white')}</div>
<div>
<h4>${getItemDisplayName(it)}</h4>
<div style="font-size:10px;color:#ffd54f;font-weight:700">⚡ +${calcItemPower(it)} Poder</div>
</div>
</div>
<div class="item-stats">${statsToStr(tot)}</div>
<div style="font-size:9px;margin-bottom:6px">${socketSummary(it)}</div>
<div class="inv-actions"><button class="equip-btn">Equipar</button><button class="sell-btn">Vender</button></div>`;
div.querySelector('.equip-btn').onclick = () => equipItem(it);
div.querySelector('.sell-btn').onclick = () => sellItem(it);
invList.appendChild(div);
}
}
function renderSlotCard(slot){
const it = save.equipment[slot];
const div = document.createElement('div');
div.className = 'equip-slot';
if(it){
const tot = getItemTotalStats(it);
div.innerHTML = `
<div class="slot-pic">${equipSprite(slot, it.tier || 'white')}</div>
<div style="min-width:0">
<h4>${SLOT_INFO[slot].name} • ⚡${calcItemPower(it)}</h4>
<div class="item-name">${getItemDisplayName(it)}</div>
<div class="item-stats">${statsToStr(tot)}</div>
<div class="item-gems">${socketSummary(it)}</div>
</div>`;
} else {
div.innerHTML = `
<div class="slot-pic" style="opacity:.25">${equipSprite(slot, 'white')}</div>
<div><h4>${SLOT_INFO[slot].name}</h4><div style="color:#666">Vazio</div></div>`;
}
return div;
}
function renderForge(){
const fg = document.getElementById('forgeGold');
if(fg) fg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const synthList = document.getElementById('forgeSynthList');
if(synthList){
synthList.innerHTML = '';
for(const type of ATTR_GEM_ORDER){
const info = ATTR_GEMS[type];
const bag = save.attrGems[type] || {};
const levels = Object.keys(bag).map(Number).filter(l => (bag[l] > 0 || l === 1) && l <= MAX_GEM_LEVEL).sort((a,b)=>a-b);
const card = document.createElement('div');
card.className = 'forge-card';
let rowsHtml = '';
for(const lvl of levels){
const cnt = bag[lvl] || 0;
const bonusNow = getAttrGemBonus(type, lvl);
if(lvl >= MAX_GEM_LEVEL){
rowsHtml += `
<div class="gem-level-row">
<div><strong style="color:${info.color}">Nv.10 (MÁX)</strong> (x${cnt})<br><span style="color:#ffd54f;font-size:9px">${info.label} +${bonusNow}${type==='spd'?'%':''}</span></div>
<span style="font-size:10px;color:#ffd54f;font-weight:800">MAX</span>
</div>`;
} else {
const bonusNext = getAttrGemBonus(type, lvl + 1);
const goldCost = getGemFuseGoldCost(lvl);
const canFuse = cnt >= 4 && (save.gold || 0) >= goldCost;
rowsHtml += `
<div class="gem-level-row">
<div>
<strong style="color:${info.color}">Nv.${lvl}</strong> (x${cnt})<br>
<span style="color:#aaa;font-size:9px">${info.label} +${bonusNow}${type==='spd'?'%':''} → +${bonusNext}${type==='spd'?'%':''} • ${coinIconSVG(11)} ${goldCost.toLocaleString('pt-BR')}</span>
</div>
<button class="fuse-btn" ${canFuse ? '' : 'disabled'} onclick="fuseAttrGem('${type}',${lvl})">4 + ${coinIconSVG(11)}${goldCost.toLocaleString('pt-BR')} → Nv.${lvl+1}</button>
</div>`;
}
}
card.innerHTML = `<h4 style="color:${info.color}">${info.icon} ${info.name}</h4>${rowsHtml}`;
synthList.appendChild(card);
}
}
const bagEl = document.getElementById('forgeGemBag');
if(bagEl){
const chips = [];
for(const type of ATTR_GEM_ORDER){
const info = ATTR_GEMS[type];
const bag = save.attrGems[type] || {};
const levels = Object.keys(bag).map(Number).filter(l => bag[l] > 0).sort((a,b)=>a-b);
for(const lvl of levels){
chips.push(`<span class="gem-badge" style="color:${info.color}">${info.icon} ${info.short} Nv.${lvl}: <b>${bag[lvl]}</b></span>`);
}
}
bagEl.innerHTML = chips.length ? chips.join('') : '<span style="color:#888;font-size:11px">Você ainda não tem gemas de atributo. Derrote inimigos para dropar Gemas Nv.1!</span>';
}
const sockList = document.getElementById('forgeSocketList');
if(sockList){
sockList.innerHTML = '';
const allItems = [];
for(const sl of ALL_SLOTS){
if(save.equipment[sl]) allItems.push({ refType:'eq', refKey:sl, label:'EQUIPADO', item:save.equipment[sl] });
}
save.inventory.forEach((it, idx) => {
allItems.push({ refType:'inv', refKey:String(idx), label:'MOCHILA', item:it });
});
if(allItems.length === 0){
sockList.innerHTML = '<div style="text-align:center;color:#888;padding:24px">Compre equipamentos na Loja para poder encaixar gemas!</div>';
return;
}
for(const entry of allItems){
const it = entry.item;
if(!it.sockets) it.sockets = {atk:0, def:0, hp:0, spd:0};
const card = document.createElement('div');
card.className = 'socket-item-card';
let slotsHtml = '';
for(const type of ATTR_GEM_ORDER){
const info = ATTR_GEMS[type];
const eqLvl = it.sockets[type] || 0;
const bag = save.attrGems[type] || {};
const availLevels = Object.keys(bag).map(Number).filter(l => bag[l] > 0).sort((a,b)=>a-b);
let btns = '';
if(eqLvl > 0){
btns += `<button class="socket-btn remove" onclick="removeGemFromItem('${entry.refType}','${entry.refKey}','${type}')">Remover</button>`;
}
for(const lvl of availLevels){
if(lvl !== eqLvl){
btns += `<button class="socket-btn" onclick="socketGemOnItem('${entry.refType}','${entry.refKey}','${type}',${lvl})">${eqLvl>0?'Trocar':'Colocar'} Nv.${lvl} (${bag[lvl]})</button>`;
}
}
slotsHtml += `
<div class="socket-slot">
<div class="socket-slot-title" style="color:${info.color}">${info.icon} Slot ${info.short}</div>
<div>${eqLvl > 0 ? `<b>Nv.${eqLvl}</b> (${info.label} +${getAttrGemBonus(type, eqLvl)}${type==='spd'?'%':''})` : '<span style="color:#777">Vazio</span>'}</div>
<div class="socket-actions">${btns || '<span style="color:#555;font-size:9px">Sem gemas na bolsa</span>'}</div>
</div>`;
}
card.innerHTML = `
<div class="socket-item-head">
<div class="inv-pic">${equipSprite(it.slot, it.tier || 'white')}</div>
<div>
<div style="font-size:9px;color:#8bd48b;font-weight:800">${entry.label} • ${SLOT_INFO[it.slot].name.toUpperCase()}</div>
<div style="font-size:13px;font-weight:800">${getItemDisplayName(it)}</div>
<div style="font-size:10px;color:#ffd54f;font-weight:700">⚡ Poder: ${calcItemPower(it)} • ${statsToStr(getItemTotalStats(it))}</div>
</div>
</div>
<div class="socket-slots">${slotsHtml}</div>`;
sockList.appendChild(card);
}
}
}
function renderCheckin(){
const grid = document.getElementById('checkinGrid');
if(!grid) return;
grid.innerHTML = '';
const canClaim = canClaimCheckinToday();
const currentIdx = save.checkin.streak % 7;
CHECKIN_REWARDS.forEach((rw, idx) => {
const isClaimed = idx < currentIdx;
const isToday = idx === currentIdx && canClaim;
const card = document.createElement('div');
card.className = 'checkin-card' + (rw.day===7?' day7':'') + (isClaimed?' claimed':'') + (isToday?' today':'');
card.innerHTML = `
<div class="checkin-day">DIA ${rw.day}${rw.day===7?' 🏆':''}</div>
<div class="checkin-rew">${rw.desc.replace(/\n/g,'<br>')}</div>
<button class="${isToday?'btn-primary':'btn-secondary'}" style="padding:6px 10px;font-size:11px;border-radius:10px" ${isToday?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isToday ? '🎁 Resgatar' : 'Bloqueado'}</button>`;
if(isToday) card.querySelector('button').onclick = () => claimCheckin(idx);
grid.appendChild(card);
});
}
function renderEvents(){
ensureWeeklyEvent();
const spTab = document.getElementById('eventTabSpecial');
const spPane = document.getElementById('etab-special');
const spList = document.getElementById('specialEventsList');
const spActive = isPurpleWingEventActive();
if(spTab) spTab.style.display = spActive ? '' : 'none';
if(!spActive && spPane && spPane.classList.contains('active')){
switchEventTab('kills');
return;
}
if(spActive && spList && WINGS.flame_purple){
const w = WINGS.flame_purple;
const owned = (save.ownedWings || []).includes('flame_purple');
const pwr = calcWingPower(w);
const diaClaimed = Boolean(save.claimedOneMillionDiamondEvent);
const diaCard = isOneMillionDiamondEventActive() ? `
<div class="event-card ${diaClaimed ? 'claimed' : 'ready'}" style="border-color:#38bdf8;margin-bottom:8px">
<div style="width:56px;height:56px;flex-shrink:0;display:flex;align-items:center;justify-content:center">${diaIconSVG(42)}</div>
<div style="flex:1;min-width:190px">
<div style="font-size:13.5px;font-weight:900;color:${diaClaimed?'#8bd48b':'#7ce8ff'}">💎 1.000.000 Diamantes (Login de Hoje!)</div>
<div style="font-size:11px;color:#e0f2fe;margin-top:2px;font-weight:700">Todos que logarem hoje recebem 1.000.000 de Diamantes!</div>
<div style="font-size:10.5px;color:#fde047;margin-top:3px;font-weight:800">⏳ Só hoje (14/12/2026) — esta promoção sai sozinha amanhã!</div>
</div>
<button class="${diaClaimed?'btn-secondary':'btn-primary'}" style="padding:8px 14px;font-size:11.5px" ${diaClaimed?'disabled':''} onclick="claimOneMillionDiamondEvent(false)">${diaClaimed ? '✅ Resgatado' : '💎 Resgatar'}</button>
</div>` : '';
spList.innerHTML = diaCard + `
<div class="event-card ${owned ? 'claimed' : 'ready'}" style="border-color:#c084fc">
<div style="width:56px;height:56px;flex-shrink:0">${wingSprite('flame_purple')}</div>
<div style="flex:1;min-width:190px">
<div style="font-size:13.5px;font-weight:900;color:${owned?'#8bd48b':'#f0abfc'}">🔥 ${w.name} (Grátis Hoje!)</div>
<div style="font-size:11px;color:#e9d5ff;margin-top:2px;font-weight:700">⚡ +${pwr.toLocaleString('pt-BR')} Poder • ⚔️ +${w.statBonus.dmg} • ❤️ +${w.statBonus.hp.toLocaleString('pt-BR')} • 🛡️ +${w.statBonus.def} • ⚡ +${w.statBonus.atkSpd}%</div>
<div style="font-size:10.5px;color:#fde047;margin-top:3px;font-weight:800">⏳ Exclusivo para quem logar hoje (14/12/2026) — sai automaticamente amanhã!</div>
</div>
<button class="${owned?'btn-secondary':'btn-primary'}" style="padding:8px 14px;font-size:11.5px" ${owned?'disabled':''} onclick="claimPurpleWingEvent()">${owned ? '✅ Resgatado' : '🎁 Resgatar Grátis'}</button>
</div>`;
}
const kills = save.weeklyKills || 0;
const claimed = save.claimedEvents || [];
const totEl = document.getElementById('eventsKillTotal');
if(totEl) totEl.textContent = `📅 Evento Semanal • Abates: ${kills.toLocaleString('pt-BR')} (reinicia toda segunda)`;
const list = document.getElementById('eventsList');
if(!list) return;
list.innerHTML = '';
for(const ev of KILL_EVENTS){
const isClaimed = claimed.includes(ev.id);
const isReady = kills >= ev.goal && !isClaimed;
const pct = Math.min(100, (kills / ev.goal) * 100);
const card = document.createElement('div');
card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
card.innerHTML = `
<div style="flex:1;min-width:200px">
<div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#ffd740':'#fff'}">☠️ Derrotar ${ev.goal.toLocaleString('pt-BR')} monstros (${Math.min(kills, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
<div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
<div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%"></div></div>
</div>
<button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
if(isReady) card.querySelector('button').onclick = () => claimKillEvent(ev.id);
list.appendChild(card);
}
const rech = save.rechargedDiamonds || 0;
const rClaimed = save.claimedRechargeEvents || [];
const rTotEl = document.getElementById('eventsRechargeTotal');
if(rTotEl) rTotEl.innerHTML = `${diaIconSVG(14)} Diamantes recarregados: ${rech.toLocaleString('pt-BR')}`;
const rList = document.getElementById('rechargeEventsList');
if(rList){
rList.innerHTML = '';
for(const ev of RECHARGE_EVENTS){
const isClaimed = rClaimed.includes(ev.id);
const isReady = rech >= ev.goal && !isClaimed;
const pct = Math.min(100, (rech / ev.goal) * 100);
const card = document.createElement('div');
card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
card.innerHTML = `
<div style="flex:1;min-width:200px">
<div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#7ce8ff':'#fff'}">${diaIconSVG(13)} Recarregar ${ev.goal.toLocaleString('pt-BR')} diamantes (${Math.min(rech, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
<div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
<div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%;background:linear-gradient(90deg,#00b0ff,#7ce8ff)"></div></div>
</div>
<button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
if(isReady) card.querySelector('button').onclick = () => claimRechargeEvent(ev.id);
rList.appendChild(card);
}
}
const spent = save.spentDiamonds || 0;
const cClaimed = save.claimedConsumeEvents || [];
const cTotEl = document.getElementById('eventsConsumeTotal');
if(cTotEl) cTotEl.innerHTML = `${diaIconSVG(14)} Diamantes consumidos: ${spent.toLocaleString('pt-BR')}`;
const cList = document.getElementById('consumeEventsList');
if(cList){
cList.innerHTML = '';
for(const ev of CONSUME_EVENTS){
const isClaimed = cClaimed.includes(ev.id);
const isReady = spent >= ev.goal && !isClaimed;
const pct = Math.min(100, (spent / ev.goal) * 100);
const card = document.createElement('div');
card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
card.innerHTML = `
<div style="flex:1;min-width:200px">
<div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#f472b6':'#fff'}">${diaIconSVG(13)} Consumir ${ev.goal.toLocaleString('pt-BR')} diamantes (${Math.min(spent, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
<div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
<div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%;background:linear-gradient(90deg,#ec4899,#f472b6)"></div></div>
</div>
<button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
if(isReady) card.querySelector('button').onclick = () => claimConsumeEvent(ev.id);
cList.appendChild(card);
}
}
const lvl = save.level || 1;
const lClaimed = save.claimedLevelEvents || [];
const lTotEl = document.getElementById('eventsLevelTotal');
if(lTotEl) lTotEl.textContent = `⭐ Seu Nível atual: ${lvl}`;
const lList = document.getElementById('levelEventsList');
if(lList){
lList.innerHTML = '';
for(const ev of LEVEL_EVENTS){
const isClaimed = lClaimed.includes(ev.id);
const isReady = lvl >= ev.goal && !isClaimed;
const pct = Math.min(100, (lvl / ev.goal) * 100);
const card = document.createElement('div');
card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
card.innerHTML = `
<div style="flex:1;min-width:200px">
<div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#ffd740':'#fff'}">⭐ Alcançar Nível ${ev.goal} (${Math.min(lvl, ev.goal)}/${ev.goal})</div>
<div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
<div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%"></div></div>
</div>
<button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
if(isReady) card.querySelector('button').onclick = () => claimLevelEvent(ev.id);
lList.appendChild(card);
}
}
const pwr = calcPlayerPower();
const pClaimed = save.claimedPowerEvents || [];
const pTotEl = document.getElementById('eventsPowerTotal');
if(pTotEl) pTotEl.textContent = `⚡ Seu Poder atual: ${pwr.toLocaleString('pt-BR')}`;
const pList = document.getElementById('powerEventsList');
if(pList){
pList.innerHTML = '';
for(const ev of POWER_EVENTS){
const isClaimed = pClaimed.includes(ev.id);
const isReady = pwr >= ev.goal && !isClaimed;
const pct = Math.min(100, (pwr / ev.goal) * 100);
const card = document.createElement('div');
card.className = 'event-card' + (isClaimed ? ' claimed' : isReady ? ' ready' : '');
card.innerHTML = `
<div style="flex:1;min-width:200px">
<div style="font-size:13px;font-weight:900;color:${isClaimed?'#8bd48b':isReady?'#ffd740':'#fff'}">⚡ Atingir ${ev.goal.toLocaleString('pt-BR')} de Poder (${Math.min(pwr, ev.goal).toLocaleString('pt-BR')}/${ev.goal.toLocaleString('pt-BR')})</div>
<div style="font-size:11px;color:#ffd8de;margin-top:2px;font-weight:700">${ev.desc}</div>
<div class="event-prog-track"><div class="event-prog-fill" style="width:${pct.toFixed(1)}%;background:linear-gradient(90deg,#ff9800,#ffd740)"></div></div>
</div>
<button class="${isReady?'btn-primary':'btn-secondary'}" style="padding:7px 14px;font-size:11px" ${isReady?'':'disabled'}>${isClaimed ? '✅ Resgatado' : isReady ? '🎁 Resgatar' : 'Em progresso'}</button>`;
if(isReady) card.querySelector('button').onclick = () => claimPowerEvent(ev.id);
pList.appendChild(card);
}
}
}
function renderQuickSkinWing(){
const list = document.getElementById('qswList');
const banner = document.getElementById('qswPreviewBanner');
if(!list) return;
const previewMsgs = [];
if(window._lobbyPreviewSkin && SKINS[window._lobbyPreviewSkin]) previewMsgs.push('Skin: ' + SKINS[window._lobbyPreviewSkin].name);
if(window._lobbyPreviewWing !== undefined) previewMsgs.push('Asa: ' + (window._lobbyPreviewWing && WINGS[window._lobbyPreviewWing] ? WINGS[window._lobbyPreviewWing].name : 'Nenhuma'));
if(banner){
if(previewMsgs.length){
banner.style.display = 'block';
banner.innerHTML = '👁️ Prévia no personagem: ' + previewMsgs.join(' • ') + ' <button type="button" onclick="window._lobbyPreviewSkin=null;window._lobbyPreviewWing=undefined;renderQuickSkinWing()" style="margin-left:6px;background:rgba(255,255,255,0.15);border:none;color:#fff;border-radius:5px;padding:1px 6px;font-size:10px;cursor:pointer">Limpar</button>';
} else {
banner.style.display = 'none';
}
}
list.innerHTML = '';
const cls = save.cls || 'tank';
if(_qswTab === 'skins'){
const keys = Object.keys(SKINS).sort((a,b) => ((save.ownedSkins||[]).includes(b)?1:0) - ((save.ownedSkins||[]).includes(a)?1:0));
for(const key of keys){
const s = SKINS[key];
const owned = (save.ownedSkins || []).includes(key);
const equipped = save.equippedSkin === key;
const previewing = window._lobbyPreviewSkin === key;
const pwr = calcSkinPower(s);
const card = document.createElement('div');
card.className = 'shop-card' + (s.currency === 'diamond' ? ' premium' : '');
if(equipped || previewing) card.style.borderColor = previewing ? '#60a5fa' : '#4ade80';
card.innerHTML = `
<div>
<div class="swatch" style="color:${s.theme}"><canvas class="skin-thumb-3d" width="96" height="96" style="width:100%;height:100%;object-fit:contain;display:block"></canvas></div>
<h4 style="color:${s.accent || '#fff'}">${s.name}</h4>
<div class="card-power">${pwr > 0 ? '⚡ +' + pwr.toLocaleString('pt-BR') + ' Poder' : 'Skin Base'}</div>
</div>
<div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${equipped ? 'Equipada' : owned ? 'Equipar' : previewing ? 'Em Prévia' : 'Testar'}</button>
</div>`;
const btn = card.querySelector('button');
if(owned){
btn.onclick = () => {
window._lobbyPreviewSkin = null;
equipSkin(key);
renderQuickSkinWing();
};
} else {
btn.onclick = () => {
window._lobbyPreviewSkin = (window._lobbyPreviewSkin === key) ? null : key;
renderQuickSkinWing();
};
}
list.appendChild(card);
renderSkinThumbToCanvas(card.querySelector('canvas.skin-thumb-3d'), key);
}
} else {
const keys = Object.keys(WINGS).sort((a,b) => ((save.ownedWings||[]).includes(b)?1:0) - ((save.ownedWings||[]).includes(a)?1:0));
for(const key of keys){
const w = WINGS[key];
const owned = (save.ownedWings || []).includes(key);
const equipped = save.equippedWing === key;
const previewing = window._lobbyPreviewWing === key;
const pwr = calcWingPower(w);
const card = document.createElement('div');
card.className = 'shop-card premium';
card.style.borderColor = previewing ? '#60a5fa' : (equipped ? '#4ade80' : w.edge + '99');
card.innerHTML = `
<div>
<div class="swatch" style="color:${w.mid}">${wingSprite(key)}</div>
<h4 style="color:${w.edge}">${w.name}</h4>
<div class="card-power">⚡ +${pwr.toLocaleString('pt-BR')} Poder</div>
</div>
<div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${equipped ? 'Desequipar' : owned ? 'Equipar' : previewing ? 'Em Prévia' : 'Testar'}</button>
</div>`;
const btn = card.querySelector('button');
if(owned){
btn.onclick = () => {
window._lobbyPreviewWing = undefined;
if(equipped) unequipWing();
else equipWing(key);
renderQuickSkinWing();
};
} else {
btn.onclick = () => {
window._lobbyPreviewWing = (window._lobbyPreviewWing === key) ? undefined : key;
renderQuickSkinWing();
};
}
list.appendChild(card);
}
}
}
function renderStoneGemShop(){
const sd = document.getElementById('stonesShopDia');
if(sd) sd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const sb = document.getElementById('stonesShopBal');
if(sb && save.gems){
sb.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
}
const sList = document.getElementById('stoneBuyList');
if(sList){
sList.innerHTML = '';
const stones = [
{ key:'white',  name:'Pedra Branca',   col:'#f8fafc' },
{ key:'green',  name:'Pedra Verde',    col:'#4ade80' },
{ key:'yellow', name:'Pedra Amarela',  col:'#fde047' },
{ key:'red',    name:'Pedra Vermelha', col:'#ff5252' }
];
for(const st of stones){
const unitP = STONE_DIA_PRICES[st.key] || 50;
const bulkP = unitP * 5;
const card = document.createElement('div');
card.className = 'shop-card';
card.style.borderColor = st.col + '88';
card.innerHTML = `
<div>
<div class="swatch" style="color:${st.col}">${stoneDiamond(st.key, 38)}</div>
<h4 style="color:${st.col}">${st.name}</h4>
<div class="card-stats">Você tem: <b>${save.gems[st.key] || 0}</b></div>
</div>
<div style="display:flex;flex-direction:column;gap:4px">
<div class="price dia">${diaIconSVG(13)} ${unitP.toLocaleString('pt-BR')} cada</div>
<button class="dia-btn" onclick="buyStoneWithDia('${st.key}', 1)">Comprar 1 (${unitP.toLocaleString('pt-BR')} ${diaIconSVG(12)})</button>
<button class="dia-btn" style="opacity:0.9" onclick="buyStoneWithDia('${st.key}', 5)">Comprar 5 (${bulkP.toLocaleString('pt-BR')} ${diaIconSVG(12)})</button>
</div>`;
sList.appendChild(card);
}
}
const gList = document.getElementById('gemLevelBuyList');
if(gList){
gList.innerHTML = '';
for(const gp of GEM_LEVEL_PRICES){
const active = selectedBuyGemLevel === gp.level;
const card = document.createElement('div');
card.className = 'shop-card premium';
card.style.cursor = 'pointer';
card.style.borderColor = active ? '#7ce8ff' : '';
card.style.boxShadow = active ? '0 0 18px rgba(124,232,255,0.55)' : '';
card.onclick = () => selectGemLevelToBuy(gp.level);
card.innerHTML = `
<div>
<div class="swatch">${attrGemSVG('def', 34)}</div>
<h4 style="color:#ffd54f">Gema Nível ${gp.level}</h4>
<div class="card-stats">Escolha o atributo abaixo</div>
</div>
<div>
<div class="price dia">${diaIconSVG(13)} ${gp.price.toLocaleString('pt-BR')}</div>
<button type="button" class="${active ? 'equipped' : 'dia-btn'}">${active ? '✓ Selecionada' : 'Escolher'}</button>
</div>`;
gList.appendChild(card);
}
}
renderGemAttrPicker();
}
function renderGemAttrPicker(){
const box = document.getElementById('gemAttrPicker');
const title = document.getElementById('gemAttrPickerTitle');
const btns = document.getElementById('gemAttrPickerBtns');
if(!box || !title || !btns) return;
if(!selectedBuyGemLevel){ box.style.display = 'none'; return; }
const gp = GEM_LEVEL_PRICES.find(g => g.level === selectedBuyGemLevel);
if(!gp){ box.style.display = 'none'; return; }
box.style.display = 'block';
title.innerHTML = `Escolha o atributo da Gema Nível ${gp.level} (${diaIconSVG(13)} ${gp.price.toLocaleString('pt-BR')}):`;
btns.innerHTML = '';
for(const type of ATTR_GEM_ORDER){
const info = ATTR_GEMS[type];
const bonus = getAttrGemBonus(type, gp.level);
const b = document.createElement('button');
b.type = 'button';
b.className = 'cfg-pill active';
b.style.cssText = `padding:9px 6px;display:flex;flex-direction:column;align-items:center;gap:3px;border-color:${info.color};background:linear-gradient(180deg,rgba(30,52,36,.95),rgba(14,24,18,.98))`;
b.innerHTML = `<span style="font-size:15px">${info.icon}</span><span style="color:${info.color};font-size:11px;font-weight:900">${info.short}</span><span style="font-size:9px;color:#cbd5e1">+${bonus} ${info.stat==='atkSpd'?'%':''}</span>`;
b.onclick = () => buyAttrGemWithDia(gp.level, type);
btns.appendChild(b);
}
}
function renderBuyDiamonds(){
const bal = document.getElementById('buyDiaBalance');
if(bal) bal.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const list = document.getElementById('buyDiaShopList');
if(!list) return;
list.innerHTML = '';
for(const pk of DIAMOND_PACKS){
const card = document.createElement('div');
card.className = 'shop-card premium';
card.innerHTML = `
<div>
<div style="margin:6px 0">${diaIconSVG(38)}</div>
<h4 style="color:#7ce8ff">${pk.amount.toLocaleString('pt-BR')} Diamantes</h4>
<div style="font-size:10px;color:#ffd54f;font-weight:800;margin-bottom:6px">${pk.badge}</div>
</div>
<div>
<div class="price dia" style="font-size:14px">R$ ${pk.price.toFixed(2).replace('.', ',')}</div>
<div style="display:flex;flex-direction:column;gap:4px">
<button class="dia-btn" onclick="buyDiamondPack('${pk.id}', false)">💳 Pagar com PIX</button>
</div>
</div>`;
list.appendChild(card);
}
}
function renderTowerModal(){
const floor = save.towerFloor || 1;
const st = getTowerBossStats(floor);
const badge = document.getElementById('towerCoinsBadge');
if(badge) badge.innerHTML = `${bossCoinSVG(14)} Moedas do Chefão: ${(save.bossCoins || 0).toLocaleString('pt-BR')}`;
const ft = document.getElementById('towerFloorTitle');
if(ft) ft.textContent = `🗼 PISO ${floor}`;
const bi = document.getElementById('towerBossInfo');
if(bi) bi.innerHTML = `👹 <b>Guardião do Piso ${floor}</b><br>❤️ Vida: <b>${st.hp.toLocaleString('pt-BR')}</b> • ⚡ Poder Rec.: <b>${st.recPower.toLocaleString('pt-BR')}+</b><br>⚔️ Ataque rápido de perto, de longe e habilidades`;
const rp = document.getElementById('towerRewardsPreview');
if(rp) rp.innerHTML = `🎁 Recompensas: <b>${st.yellow}</b>${stoneDiamond('yellow',13)} + <b>${st.red}</b>${stoneDiamond('red',13)} + <b>${bossCoinSVG(13)} ${st.coins} Moedas do Chefão</b> + <b style="color:#93c5fd">✨ ${st.xp.toLocaleString('pt-BR')} XP</b>`;
const fb = document.getElementById('towerFightBtn');
if(fb) fb.textContent = `⚔️ ENTRAR NO PISO ${floor}`;
renderTowerShop();
}
function renderTowerShop(){
const list = document.getElementById('towerShopList');
if(!list) return;
const sub = document.getElementById('towerShopSub');
if(sub) sub.innerHTML = `Suas Moedas da Torre: <b>${bossCoinSVG(13)} ${(save.bossCoins || 0).toLocaleString('pt-BR')}</b>`;
list.innerHTML = '';
ensureMountThumbnailLoaded();
for(const key in MOUNTS){
const m = MOUNTS[key];
if(m.currency !== 'bossCoins') continue;
const owned = (save.ownedMounts || []).includes(key);
const equipped = save.equippedMount === key;
const card = document.createElement('div');
card.className = 'shop-card premium';
const btnLbl = equipped ? 'Desmontar' : owned ? 'Equipar' : 'Trocar';
card.innerHTML = `
<div>
<div class="swatch mount-thumb-slot" data-mount="${key}" style="color:${m.mane}">${window._mountThumbUrl && m.is3D ? `<img src="${window._mountThumbUrl}" alt="${m.name}" style="width:100%;height:100%;object-fit:contain">` : mountSprite(key)}</div>
<h4 style="color:${m.accent}">${m.name}</h4>
<div class="card-power">💨 +${Math.round(m.speedBonus*100)}% Vel. • ⚡ +${calcMountPower(m).toLocaleString('pt-BR')} Poder</div>
</div>
<div>
<div class="price">${bossCoinSVG(13)} ${m.price.toLocaleString('pt-BR')}</div>
<button class="${equipped ? 'equipped' : owned ? 'owned' : 'dia-btn'}">${btnLbl}</button>
</div>`;
const btn = card.querySelector('button');
if(equipped) btn.onclick = () => { unequipMount(); renderTowerShop(); };
else if(owned) btn.onclick = () => { equipMount(key); renderTowerShop(); };
else btn.onclick = () => buyTowerMount(key);
list.appendChild(card);
}
}
function renderSkinThumbToCanvas(cv, skinKey) {
if (!cv) return;
const ctx = cv.getContext('2d');
if (!ctx) return;
const cls = (save && save.cls) ? save.cls : 'archer';
const g = (save && save.gender) ? save.gender : 'female';
const sig = `${cls}|${g}|${skinKey || 'default'}`;
const cacheKey = 'epicos_skin_thumb_v2_' + sig;
let img = _skinThumbImgCache[sig];
if (!img) {
try {
const savedUrl = localStorage.getItem(cacheKey);
if (savedUrl) {
img = new Image();
img.src = savedUrl;
_skinThumbImgCache[sig] = img;
}
} catch (e) {}
}
if (img && img.complete && img.naturalWidth > 0) {
ctx.clearRect(0, 0, cv.width, cv.height);
ctx.drawImage(img, 0, 0, cv.width, cv.height);
return;
}
if (img) {
img.onload = () => {
ctx.clearRect(0, 0, cv.width, cv.height);
ctx.drawImage(img, 0, 0, cv.width, cv.height);
};
}
const off = document.createElement('canvas');
off.width = 144; off.height = 144;
const octx = off.getContext('2d');
const ok = drawArcher3DPreview(octx, 72, 76, 136, {
cls: cls,
gender: g,
skinKey: skinKey || 'default',
wingKey: null,
isMounted: false,
yaw: 0.14
});
if (ok) {
ctx.clearRect(0, 0, cv.width, cv.height);
ctx.drawImage(off, 0, 0, cv.width, cv.height);
try {
const dataUrl = off.toDataURL('image/png');
localStorage.setItem(cacheKey, dataUrl);
const im = new Image();
im.src = dataUrl;
_skinThumbImgCache[sig] = im;
} catch (e) {}
} else if (!cv._retryCount || cv._retryCount < 8) {
cv._retryCount = (cv._retryCount || 0) + 1;
setTimeout(() => {
if (document.body.contains(cv)) renderSkinThumbToCanvas(cv, skinKey);
}, 350);
}
}
function ensureMountThumbnailLoaded(){
if(window._mountThumbUrl || typeof createMountThumbnailDataURL !== 'function') return;
createMountThumbnailDataURL().then((url) => {
if(!url) return;
window._mountThumbUrl = url;
document.querySelectorAll('.mount-thumb-slot[data-mount="cavalo"]').forEach((el) => {
el.innerHTML = `<img src="${url}" alt="Cavalo" style="width:100%;height:100%;object-fit:contain">`;
});
});
}
/* ============================================================
   INTERNET / FETCH / OFFLINE
   ============================================================ */
function syncOfflineBanner(){
const b = document.getElementById('offlineBanner');
if(b) b.style.display = navigator.onLine ? 'none' : 'block';
if(!navigator.onLine){
['onlineModal','rankingModal','friendsModal','chatModal','arenaRoomModal','clanModal'].forEach(id => {
const m = document.getElementById(id);
if(m && m.classList.contains('show')) closeModal(id);
});
}
}
window.addEventListener('offline', syncOfflineBanner);
window.addEventListener('online', syncOfflineBanner);
document.addEventListener('DOMContentLoaded', syncOfflineBanner);
function requireInternetConnection(){
syncOfflineBanner();
if(!navigator.onLine){
toast('📡 Sem conexão com a internet! Conecte-se para acessar o Online.', '#ff6b6b');
return false;
}
return true;
}
async function fetchJsonTimeout(url, opts, ms=3500){
const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
const tm = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
try {
const res = await fetch(url, Object.assign({}, opts || {}, ctrl ? { signal: ctrl.signal } : {}));
if(tm) clearTimeout(tm);
if(!res.ok) throw new Error('HTTP ' + res.status);
return await res.json();
} catch(e){
if(tm) clearTimeout(tm);
throw e;
}
}

/* ============================================================
   HUD / LOBBY UI
   ============================================================ */
function refreshAllBalances(){
const sg = document.getElementById('shopGold'); if(sg) sg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const sd = document.getElementById('shopDiamonds'); if(sd) sd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const mg = document.getElementById('mountGold'); if(mg) mg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const md = document.getElementById('mountDiamonds'); if(md) md.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const bd = document.getElementById('buyDiaBalance'); if(bd) bd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const ssd = document.getElementById('stonesShopDia'); if(ssd) ssd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const fg = document.getElementById('forgeGold'); if(fg) fg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const gb = document.getElementById('gemBalance');
if(gb && save.gems) gb.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
updateCheckinDot();
updateEventsDot();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function updateHUD(){
refreshAllBalances();
if(!state.player) return;
const p = state.player;
document.getElementById('hpBar').style.width = (p.hp / p.maxHp * 100) + '%';
document.getElementById('hpTxt').textContent = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxHp);
document.getElementById('mpBar').style.width = (p.mp / p.maxMp * 100) + '%';
document.getElementById('mpTxt').textContent = Math.max(0, Math.round(p.mp)) + '/' + Math.round(p.maxMp);
const need = xpNeeded(save.level);
const isMaxLv = save.level >= MAX_PLAYER_LEVEL;
document.getElementById('xpBar').style.width = isMaxLv ? '100%' : (save.xp / need * 100) + '%';
document.getElementById('xpTxt').textContent = isMaxLv ? 'NÍVEL MÁX (80)' : (save.xp + '/' + need);
document.getElementById('levelBadge').textContent = 'Lv ' + save.level;
document.getElementById('powerBadge').textContent = '⚡ Poder: ' + calcPlayerPower().toLocaleString('pt-BR');
document.getElementById('diaBadge').innerHTML = diaIconSVG(14) + ' ' + (save.diamonds || 0);
document.getElementById('gemWhite').textContent = save.gems.white;
document.getElementById('gemGreen').textContent = save.gems.green;
document.getElementById('gemYellow').textContent = save.gems.yellow;
document.getElementById('gemRed').textContent = save.gems.red;
updateCheckinDot();
updateEventsDot();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function updateDailyBossHUD(){
const hud = document.getElementById('dailyBossHud');
if(!hud) return;
const pct = Math.min(100, (state.dailyBossDamage / Math.max(1, state.dailyBossMaxHp)) * 100);
const stones = Math.floor(pct / 10);
const secs = Math.ceil(state.dailyBossTimer);
const mm = String(Math.floor(secs / 60)).padStart(2, '0');
const ss = String(secs % 60).padStart(2, '0');
document.getElementById('dbTimer').textContent = `⏱️ ${mm}:${ss}`;
document.getElementById('dbBar').style.width = pct.toFixed(1) + '%';
document.getElementById('dbDmgText').textContent = `${Math.round(state.dailyBossDamage).toLocaleString('pt-BR')} / ${state.dailyBossMaxHp.toLocaleString('pt-BR')} (${pct.toFixed(1)}%)`;
document.getElementById('dbStonesText').innerHTML = `${stoneDiamond('red',13)} ${stones} Pedra${stones === 1 ? '' : 's'}`;
}
function updateLobbyUI(){
const name = save.charName || save.playerName || 'Herói';
const cls = save.cls || 'tank';
const sk = SKINS[save.equippedSkin] || SKINS.default;
const uName = document.getElementById('lobbyUserName');
if(uName) uName.textContent = name;
const lvEl = document.getElementById('lobbyUserLevel');
if(lvEl) lvEl.textContent = `Lv ${save.level}`;
const el = document.getElementById('modeWelcome');
if(el) el.textContent = '';
const info = document.getElementById('modeCampaignInfo');
if(info) info.textContent = 'Continuar da FASE ' + save.phase;
const lg = document.getElementById('lobbyGold');
if(lg) lg.innerHTML = coinIconSVG(13) + ' ' + save.gold.toLocaleString('pt-BR');
const ld = document.getElementById('lobbyDia');
if(ld) ld.innerHTML = diaIconSVG(13) + ' ' + (save.diamonds || 0).toLocaleString('pt-BR');
const lge = document.getElementById('lobbyGems');
if(lge) lge.innerHTML = `${stoneDiamond('white',12)}${save.gems.white} ${stoneDiamond('green',12)}${save.gems.green} ${stoneDiamond('yellow',12)}${save.gems.yellow} ${stoneDiamond('red',12)}${save.gems.red}`;
const hc = document.getElementById('lobbyHeroClass');
const clsLabel = save.gender === 'female' ? ({tank:'Tanque (Mulher)', archer:'Arqueira', mage:'Maguinha'}[cls] || CLASSES[cls].name) : CLASSES[cls].name;
if(hc) hc.textContent = `${name} (${clsLabel})`;
const hpEl = document.getElementById('lobbyHeroPower');
if(hpEl){
const valEl = hpEl.querySelector('.lhp-val');
if(valEl) valEl.textContent = calcPlayerPower().toLocaleString('pt-BR');
}
const dot = document.getElementById('lobbyCheckinDot');
if(dot) dot.style.display = canClaimCheckinToday() ? 'block' : 'none';
const evDot = document.getElementById('lobbyEventsDot');
if(evDot) evDot.style.display = hasClaimableEvent() ? 'block' : 'none';
const giftBtn = document.getElementById('lobbyGiftBtn');
if(giftBtn) giftBtn.style.display = save.firstRechargeClaimed ? 'none' : 'flex';
const dbCard = document.getElementById('dailyBossLobbyCard');
const twSub = document.getElementById('towerLobbySub');
if(twSub) twSub.innerHTML = `Piso ${save.towerFloor || 1} • ${bossCoinSVG(12)} ${(save.bossCoins || 0).toLocaleString('pt-BR')}`;
const dbSub = document.getElementById('dailyBossLobbySub');
if(dbCard && dbSub){
const canPlay = canPlayDailyBossToday();
dbCard.classList.toggle('done', !canPlay);
if(canPlay){
const multTag = (save.dailyBoss && save.dailyBoss.kills > 0) ? ` • Vida x${Math.pow(2, save.dailyBoss.kills)}` : '';
const best = save.dailyBoss && save.dailyBoss.bestPct ? ` • Recorde: ${save.dailyBoss.bestPct}%` : '';
dbSub.innerHTML = `1 min • 1 ${stoneDiamond('red',12)} a cada 10%${multTag}${best}`;
} else {
dbSub.textContent = `✅ Concluído hoje (${save.dailyBoss.lastPct || 0}%)`;
}
}
}

/* ============================================================
   CONFIGURAÇÕES (GÊNERO, MODO ATAQUE, OPACIDADE)
   ============================================================ */
function syncCfgPills(){
const g = save.gender || 'male';
document.querySelectorAll('#cfgGenderPills .cfg-pill').forEach(b => b.classList.toggle('active', b.dataset.val === g));
const m = save.atkMode || 'nearest';
document.querySelectorAll('#cfgAtkModePills .cfg-pill').forEach(b => b.classList.toggle('active', b.dataset.val === m));
}
function setCfgGender(g){
save.gender = g;
persist();
syncCfgPills();
updateLobbyUI();
}
function setCfgAtkMode(m){
save.atkMode = m;
persist();
syncCfgPills();
}
function applyHudOpacity(){
const joyEl = document.getElementById('joy');
const abEl = document.getElementById('abilities');
const atkWrapEl = document.getElementById('attackWrap');
const joyOp = Math.min(1, Math.max(0.1, Number(save.joyOpacity ?? 1)));
const skOp = Math.min(1, Math.max(0.1, Number(save.skillsOpacity ?? 1)));
if(joyEl) joyEl.style.opacity = String(joyOp);
if(abEl) abEl.style.opacity = String(skOp);
if(atkWrapEl) atkWrapEl.style.opacity = String(skOp);
}
function openCfgModal(){
document.getElementById('cfgSoundSwitch').classList.toggle('on', !save.muted);
document.getElementById('cfgVolume').value = Math.round(save.volume * 100);
const jPct = Math.round((save.joyOpacity ?? 1) * 100);
const sPct = Math.round((save.skillsOpacity ?? 1) * 100);
const jSlider = document.getElementById('cfgJoyOpacity');
const sSlider = document.getElementById('cfgSkillsOpacity');
const jTxt = document.getElementById('cfgJoyOpacityTxt');
const sTxt = document.getElementById('cfgSkillsOpacityTxt');
if(jSlider) jSlider.value = jPct;
if(sSlider) sSlider.value = sPct;
if(jTxt) jTxt.textContent = jPct + '%';
if(sTxt) sTxt.textContent = sPct + '%';
syncCfgPills();
applyHudOpacity();
openModal('cfgModal');
}

/* ============================================================
   MODAIS (ABRIR / FECHAR / TABS)
   ============================================================ */
function openModal(id){ if(id !== 'quickSkinWingModal' && id !== 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el) el.classList.add('show'); }
function closeModal(id){ if(id === 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el) el.classList.remove('show'); }
function openBuyConfirm(msgHtml, onConfirm){
const msgEl = document.getElementById('buyConfirmMsg');
if(msgEl) msgEl.innerHTML = msgHtml;
_buyConfirmCallback = onConfirm;
const yesBtn = document.getElementById('buyConfirmYesBtn');
if(yesBtn){
yesBtn.onclick = () => {
const fn = _buyConfirmCallback;
_buyConfirmCallback = null;
closeModal('buyConfirmModal');
if(typeof fn === 'function') fn();
};
}
const modalEl = document.getElementById('buyConfirmModal');
if(modalEl) modalEl.style.zIndex = '260';
openModal('buyConfirmModal');
}
function switchShopTab(tab){
document.querySelectorAll('#shopModal .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
document.querySelectorAll('#shopModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
if(tab === 'equip') renderShop();
if(tab === 'skins') renderSkins();
if(tab === 'diamond') renderDiamondSkins();
if(tab === 'mounts') renderMounts();
if(tab === 'wings') renderWings();
if(tab === 'stones') renderStoneGemShop();
if(tab === 'buydia') renderBuyDiamonds();
}
function switchForgeTab(tab){
document.querySelectorAll('#forgeModal .tab').forEach(t => t.classList.toggle('active', t.dataset.ftab === tab));
document.querySelectorAll('#forgeModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'ftab-' + tab));
renderForge();
}
function switchTowerTab(tab){
document.querySelectorAll('#towerModal .tab').forEach(t => t.classList.toggle('active', t.dataset.ttab === tab));
document.querySelectorAll('#towerModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'ttab-' + tab));
if(tab === 'shop') renderTowerShop();
}
function switchEventTab(tab){
document.querySelectorAll('#eventsModal .tab').forEach(t => t.classList.toggle('active', t.dataset.etab === tab));
document.querySelectorAll('#eventsModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'etab-' + tab));
renderEvents();
}
function switchQuickSkinWingTab(tab){
_qswTab = (tab === 'wings') ? 'wings' : 'skins';
const ts = document.getElementById('qswTabSkins');
const tw = document.getElementById('qswTabWings');
if(ts) ts.classList.toggle('active', _qswTab === 'skins');
if(tw) tw.classList.toggle('active', _qswTab === 'wings');
renderQuickSkinWing();
}
function switchOnlineTab(tab){
if(tab === 'ranking'){ openRankingModal(); return; }
if(tab === 'friends'){ openFriendsModal(); return; }
if(tab === 'chat'){ openChatModal(); return; }
openOnlineSubView(tab);
}
function backToOnlineGrid(){
const grid = document.getElementById('onlineModeGrid');
const sub = document.getElementById('onlineSubView');
const back = document.getElementById('onlineBackBtn');
if(grid) grid.style.display = 'grid';
if(sub) sub.style.display = 'none';
if(back) back.style.display = 'none';
document.querySelectorAll('#onlineSubView .tab-pane').forEach(p => p.classList.remove('active'));
}
function openOnlineSubView(tab){
const grid = document.getElementById('onlineModeGrid');
const sub = document.getElementById('onlineSubView');
const back = document.getElementById('onlineBackBtn');
if(grid) grid.style.display = 'none';
if(sub) sub.style.display = 'block';
if(back) back.style.display = 'inline-flex';
document.querySelectorAll('#onlineSubView .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'otab-' + tab));
if(tab === 'duel') renderOnlineDuelLobby();
if(tab === 'dungeon') renderDungeonLobby();
if(tab === 'sanctuary') renderSanctuaryLobby();
}
function openShopFromLobby(tab){ try{ renderShop(); renderSkins(); renderDiamondSkins(); if(tab) switchShopTab(tab); else switchShopTab('equip'); }catch(e){ console.error(e); } openModal('shopModal'); }
function openEquipFromLobby(){ try{ renderEquip(); }catch(e){ console.error(e); } openModal('equipModal'); }
function openForgeFromLobby(){ try{ renderForge(); }catch(e){ console.error(e); } openModal('forgeModal'); }
function openCheckinFromLobby(){ try{ renderCheckin(); }catch(e){ console.error(e); } openModal('checkinModal'); }
function openEventsFromLobby(){
try{
if((isPurpleWingEventActive() && !(save.ownedWings || []).includes('flame_purple')) || (isOneMillionDiamondEventActive() && !save.claimedOneMillionDiamondEvent)) switchEventTab('special');
else renderEvents();
}catch(e){ console.error(e); }
openModal('eventsModal');
}
function openTowerModal(){
renderTowerModal();
switchTowerTab('floors');
openModal('towerModal');
}
function openQuickSkinWingModal(){
window._lobbyPreviewSkin = null;
window._lobbyPreviewWing = undefined;
renderQuickSkinWing();
const el = document.getElementById('quickSkinWingModal');
if(el) el.classList.add('show');
}
function closeQuickSkinWingModal(){
window._lobbyPreviewSkin = null;
window._lobbyPreviewWing = undefined;
const el = document.getElementById('quickSkinWingModal');
if(el) el.classList.remove('show');
}
function openMyMountsModal(){
renderMyMounts();
openModal('myMountsModal');
}

/* ============================================================
   SPLASH / LOADING SCREEN
   ============================================================ */
let splashTimer = null, splashHideTimer = null;
function _ensureSplashRetryBtn(splash, onRetry){
let btn = document.getElementById('splashRetryBtn');
if(!btn && splash){
btn = document.createElement('button');
btn.id = 'splashRetryBtn';
btn.type = 'button';
btn.textContent = 'Tentar novamente';
btn.style.cssText = 'display:none;margin-top:14px;padding:10px 22px;border-radius:10px;border:1px solid #fbbf24;background:rgba(251,191,36,0.16);color:#fef3c7;font-weight:800;font-size:13px;cursor:pointer;';
splash.appendChild(btn);
}
if(btn) btn.onclick = onRetry;
return btn;
}
function runLoadingScreen(tagline, durationMs, onDone, opts = {}){
if(typeof closeVKB === 'function') closeVKB();
if(splashHideTimer){ clearTimeout(splashHideTimer); splashHideTimer = null; }
const splash = document.getElementById('splash');
const bar = document.getElementById('splashBar');
const txt = document.getElementById('splashLoadTxt');
const tag = document.getElementById('splashTagline');
if(tag) tag.textContent = tagline || 'APRESENTA';
splash.classList.remove('hide');
splash.style.display = 'flex';
bar.style.width = '0%';
txt.textContent = 'Carregando... 0%';
const targetCls = opts.cls !== undefined ? opts.cls : ((typeof save !== 'undefined' && save && save.cls) ? save.cls : 'all');
const includeExtras = !!opts.includeSkillsAndMobs;
const requireCore = includeExtras || targetCls === 'all';
const maxWaitMs = opts.maxWaitMs || (requireCore ? 45000 : 25000);
let finished = false;
let lastRetryAt = 0;
const checkAllReady = () => {
if(requireCore) return areCore3DModelsReady() && lobbyBgImg.ready;
return isClassAssetsReady(targetCls);
};
let assetsReady = checkAllReady();
const retryBtn = _ensureSplashRetryBtn(splash, () => {
if(retryBtn) retryBtn.style.display = 'none';
lastRetryAt = performance.now();
lobbyBgImg.attempts = 0;
lobbyBgImg.failed = false;
txt.textContent = 'Reconectando e baixando arquivos 3D...';
preloadGameAssetsForClass(targetCls, includeExtras).catch(() => {});
});
if(retryBtn) retryBtn.style.display = 'none';
const triggerDownload = () => {
preloadGameAssetsForClass(targetCls, includeExtras)
.then(() => { if(checkAllReady()) assetsReady = true; })
.catch(() => {});
};
window._on3DAssetProgress = () => {
if(checkAllReady()) assetsReady = true;
};
if(!assetsReady) triggerDownload();
const start = performance.now();
if(splashTimer) cancelAnimationFrame(splashTimer);
function step(now){
if(finished) return;
const elapsed = now - start;
if(checkAllReady()) assetsReady = true;
const stats = (typeof get3DDownloadStats === 'function') ? get3DDownloadStats() : { total: 0, done: 0, failed: 0, cached: 0 };
const ratio3d = stats.total > 0 ? Math.min(1, stats.done / stats.total) : 0;
if(!assetsReady && !requireCore && elapsed >= maxWaitMs){
assetsReady = true;
}
let pct;
if(assetsReady){
pct = Math.min(100, (elapsed / Math.max(1, durationMs)) * 100);
txt.textContent = 'Carregando... ' + Math.round(pct) + '%';
if(retryBtn) retryBtn.style.display = 'none';
} else {
const timePct = Math.min(82, (elapsed / Math.max(1, durationMs)) * 55 + ratio3d * 40);
const modelPct = stats.total > 0 ? Math.min(96, ratio3d * 90 + (lobbyBgImg.ready ? 6 : 0)) : timePct;
pct = Math.max(Math.min(96, Math.max(timePct, modelPct)), 5);
const offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
if(offline){
txt.textContent = 'Sem internet • aguardando conexão para baixar 3D...';
if(retryBtn) retryBtn.style.display = 'inline-block';
} else if(stats.total > 0){
txt.textContent = `Baixando personagens e cenário (${stats.done}/${stats.total})... ${Math.round(pct)}%`;
} else {
txt.textContent = 'Preparando personagens e cenário 3D... ' + Math.round(pct) + '%';
}
if(requireCore && elapsed >= maxWaitMs && (now - lastRetryAt) > 12000){
if(retryBtn) retryBtn.style.display = 'inline-block';
txt.textContent = 'Conexão lenta ao baixar modelos 3D (' + stats.done + '/' + Math.max(1, stats.total) + ')';
} else if(requireCore && elapsed > 8000 && (now - lastRetryAt) > 10000 && !offline){
lastRetryAt = now;
if(!lobbyBgImg.ready && !lobbyBgImg.loading){ lobbyBgImg.attempts = 0; lobbyBgImg.failed = false; }
triggerDownload();
}
}
bar.style.width = pct.toFixed(1) + '%';
if(elapsed < durationMs || !assetsReady){
splashTimer = requestAnimationFrame(step);
} else {
finished = true;
bar.style.width = '100%';
txt.textContent = 'Carregando... 100%';
if(retryBtn) retryBtn.style.display = 'none';
splash.classList.add('hide');
splashHideTimer = setTimeout(() => { splash.style.display = 'none'; splashHideTimer = null; }, 500);
if(onDone) onDone();
}
}
splashTimer = requestAnimationFrame(step);
}
async function splashDone(){
    document.body.classList.remove('loading'); // 👈 ADICIONE ESTA LINHA
    
    try {
        if (await checkOAuthReturn()) return;
        // ... resto do código existente NÃO MEXA
    } catch(e) {
        console.error('Erro no splashDone:', e);
    }
}{
try {
if(await checkOAuthReturn()) return;
let lastUser = null;
try { lastUser = localStorage.getItem(LAST_USER_KEY); } catch(e){}
if(lastUser && (String(lastUser).startsWith('fb_') || String(lastUser).startsWith('g_'))){
const accounts = loadAccounts();
if(accounts[lastUser]){
save = loadUserSave(lastUser);
const dispName = accounts[lastUser].name;
if(!save.cls && dispName){
const legacy = loadUserSave(dispName);
if(legacy && legacy.cls) save = legacy;
}
const cloud = await loadCloudSave(lastUser);
if(cloud && cloud.cls){
if(!save.cls || (cloud.updatedAt || 0) > (save.updatedAt || 0)) save = cloud;
}
if(String(lastUser).startsWith('g_')){
save.googleId = accounts[lastUser].googleId || lastUser.replace(/^g_/, '');
} else {
save.fbId = accounts[lastUser].fbId || lastUser.replace(/^fb_/, '');
}
save.playerId = lastUser;
save.playerName = dispName || save.playerName || lastUser;
if(!save.charName && save.cls) save.charName = save.playerName.slice(0, 16);
persist();
if(typeof Audio !== 'undefined'){ Audio.setMuted(!!save.muted); Audio.setVolume(save.volume); }
if(save.cls) showModePicker();
else showClassPicker();
return;
}
}
openModal('authModal');
if(typeof startAuthHeroesAnim === 'function') startAuthHeroesAnim();
} catch(err) {
console.error('splashDone error:', err);
openModal('authModal');
try { if(typeof startAuthHeroesAnim === 'function') startAuthHeroesAnim(); } catch(e){}
}
}

/* ============================================================
   CRIAÇÃO DE PERSONAGEM
   ============================================================ */
let pendingClass = null, pendingName = '', pendingGender = 'male';
function updateConfirmBtn(){ const btn = document.getElementById('confirmCharBtn'); if(btn) btn.disabled = !(pendingClass && pendingName.length >= 3); }
function setPendingGender(g){
pendingGender = g;
const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
if(mb) mb.classList.toggle('active', g === 'male');
if(fb) fb.classList.toggle('active', g === 'female');
if(typeof Audio !== 'undefined' && Audio.sfx) Audio.sfx.click();
renderClassCards();
}
let _classPickerAnimId = null;
function stopClassPickerHeroAnim(){
if(_classPickerAnimId){ cancelAnimationFrame(_classPickerAnimId); _classPickerAnimId = null; }
}
function startClassPickerHeroAnim(){
stopClassPickerHeroAnim();
try { if(typeof preloadClassAssets === 'function') preloadClassAssets('all'); } catch(e){}
const modal = document.getElementById('classPicker');
if(!modal) return;
const canvases = [
{ cls: 'archer', cv: document.getElementById('classPickerCanvas_archer') },
{ cls: 'warrior', cv: document.getElementById('classPickerCanvas_warrior') },
{ cls: 'mage', cv: document.getElementById('classPickerCanvas_mage') }
].filter(x => x.cv);
if(!canvases.length) return;
function frame(now){
if(!modal.classList.contains('show') || !document.body.contains(canvases[0].cv)){ _classPickerAnimId = null; return; }
_classPickerAnimId = requestAnimationFrame(frame);
const t = now * 0.001;
const prevFlag = window._usingLobbyPreview;
window._usingLobbyPreview = true;
try {
for (let i = 0; i < canvases.length; i++) {
const item = canvases[i];
const c2 = item.cv.getContext('2d');
c2.setTransform(1, 0, 0, 1, 0, 0);
c2.clearRect(0, 0, item.cv.width, item.cv.height);
const drew = (typeof drawArcher3DPreview === 'function') ? drawArcher3DPreview(c2, item.cv.width * 0.5, item.cv.height * 0.56, 134, {
cls: item.cls,
gender: item.cls === 'mage' ? 'male' : 'female',
skinKey: save.equippedSkin || 'default',
wingKey: null,
isMounted: false,
yaw: Math.sin(t * 1.1 + i * 0.7) * 0.25
}) : false;
if (!drew) {
c2.save();
const cx = item.cv.width * 0.5, cy = item.cv.height * 0.52;
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 3;
c2.beginPath();
c2.arc(cx, cy, 22, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.fillStyle = '#fde047';
c2.font = '700 11px sans-serif';
c2.textAlign = 'center';
c2.fillText('Carregando 3D...', cx, cy + 40);
c2.restore();
}
}
} finally {
window._usingLobbyPreview = prevFlag;
}
}
_classPickerAnimId = requestAnimationFrame(frame);
}
function renderClassCards(){
const list = document.getElementById('classList');
if(!list) return;
list.innerHTML = '';
const titles = { archer:'Arqueira Élfica', warrior:'Guerreira Real', mage:'Mago Arcano' };
const desc = {
archer:'Atiradora ágil de longo alcance com precisão letal',
warrior:'Espadachim poderosa com escudo imune, atração e espada gigante',
mage:'Feiticeiro de fogo com ataques e magias devastadoras em área'
};
for(const cls in CLASSES){
const c = CLASSES[cls];
const card = document.createElement('div');
card.className = 'classCard' + (pendingClass === cls ? ' selected' : '');
card.innerHTML = `
<div class="sprite"><canvas id="classPickerCanvas_${cls}" width="140" height="140" style="width:92px;height:92px;display:block;margin:0 auto"></canvas></div>
<h3>${titles[cls] || c.name}</h3>
<p>${desc[cls] || ''}</p>
<div class="stats">❤️ ${Math.round(c.hp)} • ⚔️ ${Math.round(c.dmg)}<br>🛡️ ${c.def} • 🎯 ${c.range}</div>`;
card.onclick = () => {
pendingClass = cls;
document.querySelectorAll('.classCard').forEach(x => x.classList.remove('selected'));
card.classList.add('selected');
if(typeof Audio !== 'undefined' && Audio.sfx) Audio.sfx.click();
updateConfirmBtn();
};
list.appendChild(card);
}
startClassPickerHeroAnim();
}
function showClassPicker(){
if(typeof closeVKB === 'function') closeVKB();
closeModal('authModal');
if(typeof stopAuthHeroesAnim === 'function') stopAuthHeroesAnim();
closeModal('modePicker');
if(save.cls){ showModePicker(); return; }
try { if(typeof preloadWarriorBase === 'function') preloadWarriorBase(); } catch (e) {}
try { if(typeof preloadMageBase === 'function') preloadMageBase(); } catch (e) {}
openModal('classPicker');
const cpId = document.getElementById('classPickerId');
if(cpId) cpId.style.display = 'none';
pendingClass = 'archer'; pendingName = ''; pendingGender = 'female';
const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
if(mb) mb.classList.remove('active'); if(fb) fb.classList.add('active');
const nameInput = document.getElementById('charName');
nameInput.value = '';
nameInput.oninput = () => { pendingName = nameInput.value.trim(); updateConfirmBtn(); };
renderClassCards();
updateConfirmBtn();
setTimeout(() => { if(typeof isPortraitRotated === 'function' && !isPortraitRotated()){ nameInput.removeAttribute('readonly'); nameInput.focus(); } else { nameInput.setAttribute('readonly','readonly'); } }, 250);
}

/* ============================================================
   LOBBY ANIM / AUTH HEROES
   ============================================================ */
let lobbyAnimId = null;
function drawLobbyBg(bg, w, h, t){
const g = bg.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
g.addColorStop(0, '#1e293b');
g.addColorStop(0.55, '#0f172a');
g.addColorStop(1, '#060913');
bg.fillStyle = g;
bg.fillRect(0, 0, w, h);
}
const lobbyBgImg = {
img: null,
ready: false,
loading: false,
failed: false,
attempts: 0
};
function loadLobbyBgFromGLB() {
if (lobbyBgImg.ready || lobbyBgImg.loading) return;
if (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) return;
lobbyBgImg.failed = false;
lobbyBgImg.loading = true;
lobbyBgImg.attempts = (lobbyBgImg.attempts || 0) + 1;
(async () => {
const urls = [
'./assets/cenarios/cenario_principal_jogo.glb',
'./cenarios/cenario_principal_jogo.glb',
'./assets/cenario_principal_jogo.glb'
];
for (const u of urls) {
try {
const absLobbyUrl = new URL(encodeURI(u), location.href).href;
let res = null;
if (typeof caches !== 'undefined') {
try {
const c3d = await caches.open('epicos-3d-models-v1');
res = await c3d.match(absLobbyUrl);
if (!res) {
const netR = await fetch(absLobbyUrl);
if (netR && netR.ok) { try { await c3d.put(absLobbyUrl, netR.clone()); } catch(e){} res = netR; }
}
} catch(e){}
}
if (!res) res = await fetch(absLobbyUrl);
if (!res.ok) continue;
const buf = await res.arrayBuffer();
if (buf.byteLength < 28) continue;
const dv = new DataView(buf);
if (dv.getUint32(0, true) !== 0x46546C67) continue;
const jsonLen = dv.getUint32(12, true);
const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
const binStart = 20 + jsonLen + 8;
const imgDef = gltf.images && gltf.images[0];
if (!imgDef || imgDef.bufferView === undefined) continue;
const bv = gltf.bufferViews[imgDef.bufferView];
const off = binStart + (bv.byteOffset || 0);
const imgBytes = new Uint8Array(buf, off, bv.byteLength);
const blob = new Blob([imgBytes], { type: imgDef.mimeType || 'image/jpeg' });
const blobUrl = URL.createObjectURL(blob);
const img = new Image();
await new Promise((resolve, reject) => {
img.onload = resolve;
img.onerror = reject;
img.src = blobUrl;
});
lobbyBgImg.img = img;
lobbyBgImg.ready = true;
lobbyBgImg.loading = false;
return;
} catch (e) {}
}
lobbyBgImg.loading = false;
lobbyBgImg.failed = true;
})();
}
async function loadLobbyBgFromGLBAsync(){
if(lobbyBgImg.ready) return Promise.resolve(true);
loadLobbyBgFromGLB();
return new Promise((resolve) => {
const start = performance.now();
const chk = () => {
if(lobbyBgImg.ready || (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) || (performance.now() - start) > 25000) resolve(true);
else {
if(!lobbyBgImg.loading && !lobbyBgImg.ready) loadLobbyBgFromGLB();
setTimeout(chk, 80);
}
};
chk();
});
}
function drawLobbyBgFromGLB(bgCtx, bw, bh, t) {
if (!lobbyBgImg.ready || !lobbyBgImg.img) return false;
const img = lobbyBgImg.img;
const iw = img.naturalWidth || img.width || 1344;
const ih = img.naturalHeight || img.height || 756;
const scale = Math.max(bw / iw, bh / ih) * 1.03;
const dw = iw * scale;
const dh = ih * scale;
const swayX = Math.sin(t * 0.35) * Math.min(10, (dw - bw) * 0.45 + 4);
const swayY = Math.sin(t * 0.25) * Math.min(6, (dh - bh) * 0.45 + 2);
const dx = (bw - dw) * 0.5 + swayX;
const dy = (bh - dh) * 0.5 + swayY;
bgCtx.drawImage(img, dx, dy, dw, dh);
return true;
}
function preloadGameAssetsForClass(cls, includeSkillsAndMobs = false){
const targetForPreload = includeSkillsAndMobs ? 'all' : cls;
const tasks = [preloadClassAssets(targetForPreload), loadLobbyBgFromGLBAsync()];
if(includeSkillsAndMobs || cls === 'all'){
setTimeout(() => {
try {
if(typeof preloadCampaignGLB === 'function'){
preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_guerreiro_sombrio.glb');
preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_atirador_arcano.glb');
}
} catch (e) {}
}, 400);
}
return Promise.allSettled(tasks);
}
let authHeroesAnimId = null;
function stopAuthHeroesAnim(){
if(authHeroesAnimId){ cancelAnimationFrame(authHeroesAnimId); authHeroesAnimId = null; }
}
function startAuthHeroesAnim(){
stopAuthHeroesAnim();
try { if(typeof preloadClassAssets === 'function') preloadClassAssets('all'); } catch(e){}
const canvas = document.getElementById('authHeroesCanvas');
if(!canvas) return;
const c2 = canvas.getContext('2d');
function frame(now){
if(!document.getElementById('authModal').classList.contains('show')){ authHeroesAnimId = null; return; }
const t = now * 0.001;
const w = canvas.width, h = canvas.height;
c2.clearRect(0, 0, w, h);
const bg = c2.createLinearGradient(0, 0, 0, h);
bg.addColorStop(0, '#0f172a');
bg.addColorStop(0.62, '#1e1b4b');
bg.addColorStop(1, '#090d16');
c2.fillStyle = bg;
c2.fillRect(0, 0, w, h);
const floorG = c2.createRadialGradient(w * 0.5, h * 0.80, 10, w * 0.5, h * 0.80, w * 0.36);
floorG.addColorStop(0, 'rgba(56,189,248,0.28)');
floorG.addColorStop(1, 'rgba(15,23,42,0)');
c2.fillStyle = floorG;
c2.fillRect(0, h * 0.50, w, h * 0.50);
const lineup = [
{ cls:'archer',  label:'🏹 Arqueira',  gender:'female', skin:'default', wing:null, yaw:  0.30, ox: -98, hy: h * 0.54, sz: 132 },
{ cls:'warrior', label:'⚔️ Guerreira', gender:'female', skin:'default', wing:null, yaw:  0.0,  ox:   0, hy: h * 0.52, sz: 144 },
{ cls:'mage',    label:'🔥 Mago',      gender:'male',   skin:'default', wing:null, yaw: -0.30, ox:  98, hy: h * 0.54, sz: 132 }
];
lineup.forEach((hero, i) => {
const hx = w * 0.5 + hero.ox;
const hy = hero.hy;
c2.fillStyle = 'rgba(0,0,0,0.55)';
c2.beginPath(); c2.ellipse(hx, hy + 34, 26, 6.5, 0, 0, Math.PI * 2); c2.fill();
const drew = (typeof drawArcher3DPreview === 'function') ? drawArcher3DPreview(c2, hx, hy, hero.sz, {
cls: hero.cls,
gender: hero.gender,
skinKey: hero.skin,
wingKey: hero.wing,
isMounted: false,
yaw: hero.yaw + Math.sin(t * 0.9 + i * 0.6) * 0.16
}) : false;
if(!drew){
c2.save();
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 2.5;
c2.beginPath();
c2.arc(hx, hy - 4, 16, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.restore();
}
});
authHeroesAnimId = requestAnimationFrame(frame);
}
authHeroesAnimId = requestAnimationFrame(frame);
}
function startLobbyHeroAnim(){
if(lobbyAnimId) cancelAnimationFrame(lobbyAnimId);
const cv = document.getElementById('lobbyHeroCanvas');
const bgCv = document.getElementById('lobbyBgCanvas');
const mp = document.getElementById('modePicker');
if(!cv) return;
const c2 = cv.getContext('2d');
const bgCtx = bgCv ? bgCv.getContext('2d') : null;
loadLobbyBgFromGLB();
const embers = Array.from({length:14}, (_,i) => ({ x:(i*43)%cv.width, y:(i*61)%cv.height, sp:12+(i%5)*5, sz:1.4+(i%3)*0.8, ph:i*0.9 }));
let lastBgDraw = 0;
function drawFrame(now){
if(!mp || !mp.classList.contains('show')){ lobbyAnimId = null; return; }
lobbyAnimId = requestAnimationFrame(drawFrame);
const modalOpen = document.getElementById('shopModal')?.classList.contains('show') || document.getElementById('equipModal')?.classList.contains('show') || document.getElementById('forgeModal')?.classList.contains('show') || document.getElementById('pixModal')?.classList.contains('show') || document.getElementById('firstRechargeModal')?.classList.contains('show') || document.getElementById('myProfileModal')?.classList.contains('show');
if(modalOpen) return;
try {
const t = now * 0.001;
if(bgCv && bgCtx){
const bw = Math.max(320, mp.clientWidth || window.innerWidth || 800);
const bh = Math.max(240, mp.clientHeight || window.innerHeight || 450);
const resized = (bgCv.width !== bw || bgCv.height !== bh);
if(resized){ bgCv.width = bw; bgCv.height = bh; }
if(resized || (now - lastBgDraw) >= 45){
lastBgDraw = now;
bgCtx.setTransform(1, 0, 0, 1, 0, 0);
bgCtx.globalAlpha = 1;
if(!drawLobbyBgFromGLB(bgCtx, bw, bh, t)){
const g = bgCtx.createRadialGradient(bw * 0.5, bh * 0.42, 20, bw * 0.5, bh * 0.5, Math.max(bw, bh) * 0.72);
g.addColorStop(0, '#1e293b');
g.addColorStop(0.55, '#0f172a');
g.addColorStop(1, '#060913');
bgCtx.fillStyle = g;
bgCtx.fillRect(0, 0, bw, bh);
}
}
}
c2.setTransform(1, 0, 0, 1, 0, 0);
c2.globalAlpha = 1;
c2.clearRect(0, 0, cv.width, cv.height);
const cx = cv.width / 2, cy = cv.height * 0.52;
const cls = (save && save.cls) ? save.cls : 'archer';
const prevPreviewFlag = window._usingLobbyPreview;
window._usingLobbyPreview = true;
const activeLobbySkin = window._lobbyPreviewSkin || save.equippedSkin;
const sk = getEffectiveSkin(cls, activeLobbySkin, save.gender || 'female');
const mount = getActiveMount();
const shY = cy + (mount ? 82 : 95);
c2.save();
c2.translate(cx, shY);
c2.scale(1, 0.28);
const shGrad = c2.createRadialGradient(0, 0, 6, 0, 0, 82);
shGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
shGrad.addColorStop(0.6, 'rgba(0,0,0,0.18)');
shGrad.addColorStop(1, 'rgba(0,0,0,0)');
c2.fillStyle = shGrad;
c2.beginPath(); c2.arc(0, 0, 82, 0, Math.PI * 2); c2.fill();
c2.restore();
for(const em of embers){
const ey = (em.y - t * em.sp) % cv.height;
const py = ey < 0 ? ey + cv.height : ey;
const px = em.x + Math.sin(t * 1.8 + em.ph) * 9;
c2.globalAlpha = 0.25 + 0.35 * Math.sin(t * 3 + em.ph);
c2.fillStyle = '#fde68a';
c2.beginPath(); c2.arc(px, py, em.sz, 0, Math.PI * 2); c2.fill();
}
c2.globalAlpha = 1;
let drew3DLobby = false;
if(typeof is3DHeroClass === 'function' && is3DHeroClass(cls)){
const yaw3d = Math.PI * 0.5 + Math.sin(t * 1.2) * 0.10 - Math.PI * 0.5;
const lobbyWing = (window._lobbyPreviewWing !== undefined) ? window._lobbyPreviewWing : (save.equippedWing || null);
drew3DLobby = (typeof drawArcher3DPreview === 'function') ? drawArcher3DPreview(c2, cx, cy, 278, {
cls: cls,
gender: save.gender || 'female',
skinKey: activeLobbySkin,
wingKey: lobbyWing,
isMounted: !!mount,
yaw: yaw3d
}) : false;
}
if(!drew3DLobby){
c2.save();
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 3;
c2.beginPath();
c2.arc(cx, cy, 26, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.restore();
}
if(typeof renderLobbyAvatarPortrait === 'function') renderLobbyAvatarPortrait(false);
window._usingLobbyPreview = prevPreviewFlag;
} catch(err){ window._usingLobbyPreview = false; console.error('lobby draw err:', err); }
}
lobbyAnimId = requestAnimationFrame(drawFrame);
}
function showModePicker(){
if(typeof closeVKB === 'function') closeVKB();
document.getElementById('game').classList.remove('in-battle');
openModal('modePicker');
updateLobbyUI();
checkTodayOneMillionDiamondPromo();
if(save.clanId && save.clanName && typeof navigator !== 'undefined' && navigator.onLine){
setTimeout(() => { try{ if(typeof refreshClanData === 'function') refreshClanData(true); }catch(e){} }, 600);
}
startLobbyHeroAnim();
if(typeof Audio !== 'undefined' && Audio.ready) Audio.startMusic('lobby');
}
function closeModePicker(){ closeModal('modePicker'); openModal('classPicker'); }

/* ============================================================
   HIDRATAÇÃO DE ÍCONES ESTÁTICOS
   ============================================================ */
function hydrateStaticIcons(){
const set = (id, html) => { const el = document.getElementById(id); if(el) el.innerHTML = html; };
set('shopDiaIco', diaIconSVG(14));
set('shopGoldIco', coinIconSVG(14));
set('mountGoldIco', coinIconSVG(14));
set('mountDiaIco', diaIconSVG(14));
set('stonesDiaIco', diaIconSVG(14));
set('buyDiaIco', diaIconSVG(14));
set('forgeGoldIco', coinIconSVG(14));
set('frDiaIco', diaIconSVG(14));
set('towerShopCoinIco', bossCoinSVG(13));
set('diaBadge', diaIconSVG(14) + ' ' + (save.diamonds || 0));
}
/* ============================================================
   INTERNET / FETCH / OFFLINE
   ============================================================ */
function syncOfflineBanner(){
const b = document.getElementById('offlineBanner');
if(b) b.style.display = navigator.onLine ? 'none' : 'block';
if(!navigator.onLine){
['onlineModal','rankingModal','friendsModal','chatModal','arenaRoomModal','clanModal'].forEach(id => {
const m = document.getElementById(id);
if(m && m.classList.contains('show')) closeModal(id);
});
}
}
window.addEventListener('offline', syncOfflineBanner);
window.addEventListener('online', syncOfflineBanner);
document.addEventListener('DOMContentLoaded', syncOfflineBanner);
function requireInternetConnection(){
syncOfflineBanner();
if(!navigator.onLine){
toast('📡 Sem conexão com a internet! Conecte-se para acessar o Online.', '#ff6b6b');
return false;
}
return true;
}
async function fetchJsonTimeout(url, opts, ms=3500){
const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
const tm = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
try {
const res = await fetch(url, Object.assign({}, opts || {}, ctrl ? { signal: ctrl.signal } : {}));
if(tm) clearTimeout(tm);
if(!res.ok) throw new Error('HTTP ' + res.status);
return await res.json();
} catch(e){
if(tm) clearTimeout(tm);
throw e;
}
}

/* ============================================================
   HUD / LOBBY UI
   ============================================================ */
function refreshAllBalances(){
const sg = document.getElementById('shopGold'); if(sg) sg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const sd = document.getElementById('shopDiamonds'); if(sd) sd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const mg = document.getElementById('mountGold'); if(mg) mg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const md = document.getElementById('mountDiamonds'); if(md) md.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const bd = document.getElementById('buyDiaBalance'); if(bd) bd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const ssd = document.getElementById('stonesShopDia'); if(ssd) ssd.textContent = (save.diamonds || 0).toLocaleString('pt-BR');
const fg = document.getElementById('forgeGold'); if(fg) fg.textContent = (save.gold || 0).toLocaleString('pt-BR');
const gb = document.getElementById('gemBalance');
if(gb && save.gems) gb.innerHTML = `<span class="gem-badge">${stoneDiamond('white',13)}${save.gems.white}</span><span class="gem-badge">${stoneDiamond('green',13)}${save.gems.green}</span><span class="gem-badge">${stoneDiamond('yellow',13)}${save.gems.yellow}</span><span class="gem-badge">${stoneDiamond('red',13)}${save.gems.red}</span>`;
updateCheckinDot();
updateEventsDot();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function updateHUD(){
refreshAllBalances();
if(!state.player) return;
const p = state.player;
document.getElementById('hpBar').style.width = (p.hp / p.maxHp * 100) + '%';
document.getElementById('hpTxt').textContent = Math.max(0, Math.round(p.hp)) + '/' + Math.round(p.maxHp);
document.getElementById('mpBar').style.width = (p.mp / p.maxMp * 100) + '%';
document.getElementById('mpTxt').textContent = Math.max(0, Math.round(p.mp)) + '/' + Math.round(p.maxMp);
const need = xpNeeded(save.level);
const isMaxLv = save.level >= MAX_PLAYER_LEVEL;
document.getElementById('xpBar').style.width = isMaxLv ? '100%' : (save.xp / need * 100) + '%';
document.getElementById('xpTxt').textContent = isMaxLv ? 'NÍVEL MÁX (80)' : (save.xp + '/' + need);
document.getElementById('levelBadge').textContent = 'Lv ' + save.level;
document.getElementById('powerBadge').textContent = '⚡ Poder: ' + calcPlayerPower().toLocaleString('pt-BR');
document.getElementById('diaBadge').innerHTML = diaIconSVG(14) + ' ' + (save.diamonds || 0);
document.getElementById('gemWhite').textContent = save.gems.white;
document.getElementById('gemGreen').textContent = save.gems.green;
document.getElementById('gemYellow').textContent = save.gems.yellow;
document.getElementById('gemRed').textContent = save.gems.red;
updateCheckinDot();
updateEventsDot();
if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
}
function updateDailyBossHUD(){
const hud = document.getElementById('dailyBossHud');
if(!hud) return;
const pct = Math.min(100, (state.dailyBossDamage / Math.max(1, state.dailyBossMaxHp)) * 100);
const stones = Math.floor(pct / 10);
const secs = Math.ceil(state.dailyBossTimer);
const mm = String(Math.floor(secs / 60)).padStart(2, '0');
const ss = String(secs % 60).padStart(2, '0');
document.getElementById('dbTimer').textContent = `⏱️ ${mm}:${ss}`;
document.getElementById('dbBar').style.width = pct.toFixed(1) + '%';
document.getElementById('dbDmgText').textContent = `${Math.round(state.dailyBossDamage).toLocaleString('pt-BR')} / ${state.dailyBossMaxHp.toLocaleString('pt-BR')} (${pct.toFixed(1)}%)`;
document.getElementById('dbStonesText').innerHTML = `${stoneDiamond('red',13)} ${stones} Pedra${stones === 1 ? '' : 's'}`;
}
function updateLobbyUI(){
const name = save.charName || save.playerName || 'Herói';
const cls = save.cls || 'tank';
const sk = SKINS[save.equippedSkin] || SKINS.default;
const uName = document.getElementById('lobbyUserName');
if(uName) uName.textContent = name;
const lvEl = document.getElementById('lobbyUserLevel');
if(lvEl) lvEl.textContent = `Lv ${save.level}`;
const el = document.getElementById('modeWelcome');
if(el) el.textContent = '';
const info = document.getElementById('modeCampaignInfo');
if(info) info.textContent = 'Continuar da FASE ' + save.phase;
const lg = document.getElementById('lobbyGold');
if(lg) lg.innerHTML = coinIconSVG(13) + ' ' + save.gold.toLocaleString('pt-BR');
const ld = document.getElementById('lobbyDia');
if(ld) ld.innerHTML = diaIconSVG(13) + ' ' + (save.diamonds || 0).toLocaleString('pt-BR');
const lge = document.getElementById('lobbyGems');
if(lge) lge.innerHTML = `${stoneDiamond('white',12)}${save.gems.white} ${stoneDiamond('green',12)}${save.gems.green} ${stoneDiamond('yellow',12)}${save.gems.yellow} ${stoneDiamond('red',12)}${save.gems.red}`;
const hc = document.getElementById('lobbyHeroClass');
const clsLabel = save.gender === 'female' ? ({tank:'Tanque (Mulher)', archer:'Arqueira', mage:'Maguinha'}[cls] || CLASSES[cls].name) : CLASSES[cls].name;
if(hc) hc.textContent = `${name} (${clsLabel})`;
const hpEl = document.getElementById('lobbyHeroPower');
if(hpEl){
const valEl = hpEl.querySelector('.lhp-val');
if(valEl) valEl.textContent = calcPlayerPower().toLocaleString('pt-BR');
}
const dot = document.getElementById('lobbyCheckinDot');
if(dot) dot.style.display = canClaimCheckinToday() ? 'block' : 'none';
const evDot = document.getElementById('lobbyEventsDot');
if(evDot) evDot.style.display = hasClaimableEvent() ? 'block' : 'none';
const giftBtn = document.getElementById('lobbyGiftBtn');
if(giftBtn) giftBtn.style.display = save.firstRechargeClaimed ? 'none' : 'flex';
const dbCard = document.getElementById('dailyBossLobbyCard');
const twSub = document.getElementById('towerLobbySub');
if(twSub) twSub.innerHTML = `Piso ${save.towerFloor || 1} • ${bossCoinSVG(12)} ${(save.bossCoins || 0).toLocaleString('pt-BR')}`;
const dbSub = document.getElementById('dailyBossLobbySub');
if(dbCard && dbSub){
const canPlay = canPlayDailyBossToday();
dbCard.classList.toggle('done', !canPlay);
if(canPlay){
const multTag = (save.dailyBoss && save.dailyBoss.kills > 0) ? ` • Vida x${Math.pow(2, save.dailyBoss.kills)}` : '';
const best = save.dailyBoss && save.dailyBoss.bestPct ? ` • Recorde: ${save.dailyBoss.bestPct}%` : '';
dbSub.innerHTML = `1 min • 1 ${stoneDiamond('red',12)} a cada 10%${multTag}${best}`;
} else {
dbSub.textContent = `✅ Concluído hoje (${save.dailyBoss.lastPct || 0}%)`;
}
}
}

/* ============================================================
   CONFIGURAÇÕES (GÊNERO, MODO ATAQUE, OPACIDADE)
   ============================================================ */
function syncCfgPills(){
const g = save.gender || 'male';
document.querySelectorAll('#cfgGenderPills .cfg-pill').forEach(b => b.classList.toggle('active', b.dataset.val === g));
const m = save.atkMode || 'nearest';
document.querySelectorAll('#cfgAtkModePills .cfg-pill').forEach(b => b.classList.toggle('active', b.dataset.val === m));
}
function setCfgGender(g){
save.gender = g;
persist();
syncCfgPills();
updateLobbyUI();
}
function setCfgAtkMode(m){
save.atkMode = m;
persist();
syncCfgPills();
}
function applyHudOpacity(){
const joyEl = document.getElementById('joy');
const abEl = document.getElementById('abilities');
const atkWrapEl = document.getElementById('attackWrap');
const joyOp = Math.min(1, Math.max(0.1, Number(save.joyOpacity ?? 1)));
const skOp = Math.min(1, Math.max(0.1, Number(save.skillsOpacity ?? 1)));
if(joyEl) joyEl.style.opacity = String(joyOp);
if(abEl) abEl.style.opacity = String(skOp);
if(atkWrapEl) atkWrapEl.style.opacity = String(skOp);
}
function openCfgModal(){
document.getElementById('cfgSoundSwitch').classList.toggle('on', !save.muted);
document.getElementById('cfgVolume').value = Math.round(save.volume * 100);
const jPct = Math.round((save.joyOpacity ?? 1) * 100);
const sPct = Math.round((save.skillsOpacity ?? 1) * 100);
const jSlider = document.getElementById('cfgJoyOpacity');
const sSlider = document.getElementById('cfgSkillsOpacity');
const jTxt = document.getElementById('cfgJoyOpacityTxt');
const sTxt = document.getElementById('cfgSkillsOpacityTxt');
if(jSlider) jSlider.value = jPct;
if(sSlider) sSlider.value = sPct;
if(jTxt) jTxt.textContent = jPct + '%';
if(sTxt) sTxt.textContent = sPct + '%';
syncCfgPills();
applyHudOpacity();
openModal('cfgModal');
}

/* ============================================================
   MODAIS (ABRIR / FECHAR / TABS)
   ============================================================ */
function openModal(id){ if(id !== 'quickSkinWingModal' && id !== 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el) el.classList.add('show'); }
function closeModal(id){ if(id === 'modePicker' && typeof closeQuickSkinWingModal === 'function') closeQuickSkinWingModal(); const el = document.getElementById(id); if(el) el.classList.remove('show'); }
function openBuyConfirm(msgHtml, onConfirm){
const msgEl = document.getElementById('buyConfirmMsg');
if(msgEl) msgEl.innerHTML = msgHtml;
_buyConfirmCallback = onConfirm;
const yesBtn = document.getElementById('buyConfirmYesBtn');
if(yesBtn){
yesBtn.onclick = () => {
const fn = _buyConfirmCallback;
_buyConfirmCallback = null;
closeModal('buyConfirmModal');
if(typeof fn === 'function') fn();
};
}
const modalEl = document.getElementById('buyConfirmModal');
if(modalEl) modalEl.style.zIndex = '260';
openModal('buyConfirmModal');
}
function switchShopTab(tab){
document.querySelectorAll('#shopModal .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
document.querySelectorAll('#shopModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
if(tab === 'equip') renderShop();
if(tab === 'skins') renderSkins();
if(tab === 'diamond') renderDiamondSkins();
if(tab === 'mounts') renderMounts();
if(tab === 'wings') renderWings();
if(tab === 'stones') renderStoneGemShop();
if(tab === 'buydia') renderBuyDiamonds();
}
function switchForgeTab(tab){
document.querySelectorAll('#forgeModal .tab').forEach(t => t.classList.toggle('active', t.dataset.ftab === tab));
document.querySelectorAll('#forgeModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'ftab-' + tab));
renderForge();
}
function switchTowerTab(tab){
document.querySelectorAll('#towerModal .tab').forEach(t => t.classList.toggle('active', t.dataset.ttab === tab));
document.querySelectorAll('#towerModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'ttab-' + tab));
if(tab === 'shop') renderTowerShop();
}
function switchEventTab(tab){
document.querySelectorAll('#eventsModal .tab').forEach(t => t.classList.toggle('active', t.dataset.etab === tab));
document.querySelectorAll('#eventsModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'etab-' + tab));
renderEvents();
}
function switchQuickSkinWingTab(tab){
_qswTab = (tab === 'wings') ? 'wings' : 'skins';
const ts = document.getElementById('qswTabSkins');
const tw = document.getElementById('qswTabWings');
if(ts) ts.classList.toggle('active', _qswTab === 'skins');
if(tw) tw.classList.toggle('active', _qswTab === 'wings');
renderQuickSkinWing();
}
function switchOnlineTab(tab){
if(tab === 'ranking'){ openRankingModal(); return; }
if(tab === 'friends'){ openFriendsModal(); return; }
if(tab === 'chat'){ openChatModal(); return; }
openOnlineSubView(tab);
}
function switchClanTab(tab){
currentClanTab = tab;
document.querySelectorAll('#clanTabs .online-tab').forEach(b => b.classList.toggle('active', b.dataset.ctab === tab));
document.querySelectorAll('.clan-tab-pane').forEach(p => p.classList.toggle('show', p.id === 'ctab-' + tab));
renderClanUI();
}
function backToOnlineGrid(){
const grid = document.getElementById('onlineModeGrid');
const sub = document.getElementById('onlineSubView');
const back = document.getElementById('onlineBackBtn');
if(grid) grid.style.display = 'grid';
if(sub) sub.style.display = 'none';
if(back) back.style.display = 'none';
document.querySelectorAll('#onlineSubView .tab-pane').forEach(p => p.classList.remove('active'));
}
function openOnlineSubView(tab){
const grid = document.getElementById('onlineModeGrid');
const sub = document.getElementById('onlineSubView');
const back = document.getElementById('onlineBackBtn');
if(grid) grid.style.display = 'none';
if(sub) sub.style.display = 'block';
if(back) back.style.display = 'inline-flex';
document.querySelectorAll('#onlineSubView .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'otab-' + tab));
if(tab === 'duel') renderOnlineDuelLobby();
if(tab === 'dungeon') renderDungeonLobby();
if(tab === 'sanctuary') renderSanctuaryLobby();
}
function openShopFromLobby(tab){ try{ renderShop(); renderSkins(); renderDiamondSkins(); if(tab) switchShopTab(tab); else switchShopTab('equip'); }catch(e){ console.error(e); } openModal('shopModal'); }
function openEquipFromLobby(){ try{ renderEquip(); }catch(e){ console.error(e); } openModal('equipModal'); }
function openForgeFromLobby(){ try{ renderForge(); }catch(e){ console.error(e); } openModal('forgeModal'); }
function openCheckinFromLobby(){ try{ renderCheckin(); }catch(e){ console.error(e); } openModal('checkinModal'); }
function openEventsFromLobby(){
try{
if((isPurpleWingEventActive() && !(save.ownedWings || []).includes('flame_purple')) || (isOneMillionDiamondEventActive() && !save.claimedOneMillionDiamondEvent)) switchEventTab('special');
else renderEvents();
}catch(e){ console.error(e); }
openModal('eventsModal');
}
function openTowerModal(){
renderTowerModal();
switchTowerTab('floors');
openModal('towerModal');
}
function openClanModal(){
if(!requireInternetConnection()) return;
currentClanTab = 'myclan';
document.querySelectorAll('#clanTabs .online-tab').forEach(b => b.classList.toggle('active', b.dataset.ctab === 'myclan'));
document.querySelectorAll('.clan-tab-pane').forEach(p => p.classList.toggle('show', p.id === 'ctab-myclan'));
openModal('clanModal');
renderClanUI();
refreshClanData();
}
function closeClanModal(){
if(typeof closeVKB === 'function') closeVKB();
closeModal('clanModal');
}
function openOnlineModal(){
if(!requireInternetConnection()) return;
backToOnlineGrid();
openModal('onlineModal');
refreshOnlineData();
if(onlinePollTimer) clearInterval(onlinePollTimer);
onlinePollTimer = setInterval(pollOnlineDuel, 2500);
}
function openRankingModal(){
if(!requireInternetConnection()) return;
switchRankingMode(onlineRankingMode || 'power');
openModal('rankingModal');
refreshOnlineData();
}
function openFriendsModal(){
if(!requireInternetConnection()) return;
openModal('friendsModal');
fetchAndRenderFriends();
}
async function openChatModal(){
if(!requireInternetConnection()) return;
openModal('chatModal');
renderOnlineChat();
try {
const ch = await fetchJsonTimeout(PAYMENT_API_URL + '/online/chat');
if(Array.isArray(ch.messages)){
onlineChatCache = ch.messages;
renderOnlineChat();
}
} catch(e){}
}
function closeOnlineModal(){
if(typeof closeVKB === 'function') closeVKB();
const inp = document.getElementById('onlineChatInput');
if(inp) inp.blur();
const modal = document.getElementById('onlineModal');
if(modal) modal.classList.remove('chat-kb-open', 'chat-portrait');
_chatPortraitMode = false;
setOnlineChatPortrait(false);
if(onlinePollTimer){ clearInterval(onlinePollTimer); onlinePollTimer = null; }
inDuelLobby = false;
closeModal('onlineModal');
}
function openQuickSkinWingModal(){
window._lobbyPreviewSkin = null;
window._lobbyPreviewWing = undefined;
renderQuickSkinWing();
const el = document.getElementById('quickSkinWingModal');
if(el) el.classList.add('show');
}
function closeQuickSkinWingModal(){
window._lobbyPreviewSkin = null;
window._lobbyPreviewWing = undefined;
const el = document.getElementById('quickSkinWingModal');
if(el) el.classList.remove('show');
}
function openMyMountsModal(){
renderMyMounts();
openModal('myMountsModal');
}
function openMyProfileModal() {
renderMyProfileModal();
openModal('myProfileModal');
}
function openPlayerProfile(playerId){
const players = getKnownOnlinePlayers();
const pl = players.find(p => p.id === playerId) || { id: playerId, name: 'Herói', cls: 'archer', level: 1, power: 0, xp: 0, duelWins: 0, towerFloor: 1 };
const clsInfo = CLASSES[pl.cls] || { name: pl.cls === 'warrior' ? 'Guerreira' : (pl.cls === 'mage' ? 'Mago' : (pl.cls || 'Herói')), color: '#7ce8ff' };
let clanName = 'Sem clã';
const allClans = (clanStateCache && Array.isArray(clanStateCache.ranking)) ? clanStateCache.ranking : [];
const foundClan = allClans.find(c => Array.isArray(c.members) && c.members.some(m => (typeof m === 'string' ? m === pl.id : m && m.id === pl.id)));
if(foundClan) clanName = foundClan.name;
else if(pl.id === getMyOnlineProfile().id && save.clanName) clanName = save.clanName;
const titleEl = document.getElementById('ppNameTitle');
const bodyEl = document.getElementById('ppCardBody');
const copyBtn = document.getElementById('ppCopyIdBtn');
if(titleEl) titleEl.textContent = '👤 ' + (pl.name || 'Herói');
if(bodyEl){
bodyEl.innerHTML = `
<div class="profile-compact-top">
<div class="profile-face-thumb">
<canvas id="ppIconCanvas" width="84" height="84"></canvas>
</div>
<div class="profile-compact-meta">
<div class="profile-name">${escapeHtml(pl.name || 'Herói')}</div>
<div class="profile-class-txt">${escapeHtml(clsInfo.name)}</div>
<div class="profile-power-badge">⚡ Poder ${(pl.power || 0).toLocaleString('pt-BR')}</div>
<div class="profile-id-txt">ID: ${escapeHtml(pl.id || '—')}</div>
</div>
</div>
<div class="profile-stats-grid">
<div class="profile-stat-card"><span>Nível</span><b>Lv ${pl.level || 1}</b></div>
<div class="profile-stat-card"><span>Torre</span><b>Piso ${pl.towerFloor || 1}</b></div>
<div class="profile-stat-card"><span>Troféus</span><b>🏆 ${pl.duelWins || 0}</b></div>
<div class="profile-stat-card"><span>Clã</span><b>${escapeHtml(clanName)}</b></div>
</div>`;
const ppIcon = document.getElementById('ppIconCanvas');
if (ppIcon) drawProfileIconToCanvas(ppIcon, pl.profileIcon || 'face_portrait');
}
if(copyBtn) copyBtn.onclick = () => copyPlayerId(pl.id);
const addFrBtn = document.getElementById('ppAddFriendBtn');
if(addFrBtn){
if(pl.id === getPlayerUniqueId()){
addFrBtn.style.display = 'none';
} else {
addFrBtn.style.display = '';
const isFr = Array.isArray(myFriendsCache) && myFriendsCache.some(f => f.id === pl.id);
addFrBtn.textContent = isFr ? '✅ Já é Amigo' : '➕ Adicionar Amigo';
addFrBtn.onclick = () => addFriendById(pl.id);
}
}
openModal('playerProfileModal');
}
function selectProfileIcon(iconId) {
if (!PROFILE_ICONS.some((ic) => ic.id === iconId)) return;
save.profileIcon = iconId;
persist();
_lastAvatarIconId = '';
const avCv = document.getElementById('lobbyAvatarCanvas');
if (avCv) avCv._lockedPortrait = false;
renderLobbyAvatarPortrait(true);
renderMyProfileModal();
}
function getDefaultProfileIconId() {
const _c = (typeof save !== 'undefined' && save && save.cls) || 'archer'; return _c === 'warrior' ? 'warrior_face' : (_c === 'mage' ? 'mage_face' : 'archer_face');
}
function getFixedProfileIconDataURL(iconId) {
const id = iconId || getDefaultProfileIconId();
if (_profileIconImgCache[id] && _profileIconImgCache[id]._dataUrl) return _profileIconImgCache[id]._dataUrl;
try {
const cached = localStorage.getItem('epicos_profile_icon_v3_' + id);
if (cached) return cached;
} catch (e) {}
return null;
}
function drawProfileIconToCanvas(targetCv, iconId) {
if (!targetCv) return false;
const ctx = targetCv.getContext('2d');
if (!ctx) return false;
const id = iconId || getDefaultProfileIconId();
const iconCls = (id === 'warrior_face') ? 'warrior' : (id === 'mage_face' ? 'mage' : 'archer');
const cachedUrl = getFixedProfileIconDataURL(id);
if (cachedUrl) {
let img = _profileIconImgCache[id];
if (!img) {
img = new Image();
img._dataUrl = cachedUrl;
img.src = cachedUrl;
_profileIconImgCache[id] = img;
}
if (img.complete && img.naturalWidth > 0) {
ctx.clearRect(0, 0, targetCv.width, targetCv.height);
ctx.drawImage(img, 0, 0, targetCv.width, targetCv.height);
return true;
}
img.onload = () => {
ctx.clearRect(0, 0, targetCv.width, targetCv.height);
ctx.drawImage(img, 0, 0, targetCv.width, targetCv.height);
};
}
if (!targetCv._fallbackDrawn) {
targetCv._fallbackDrawn = true;
ctx.clearRect(0, 0, targetCv.width, targetCv.height);
drawHeroModel(ctx, targetCv.width * 0.5, targetCv.height * 0.92, targetCv.width * 0.45, iconCls, 'default', 0, 0, 0, null, 0);
}
const off = document.createElement('canvas');
off.width = 128; off.height = 128;
const octx = off.getContext('2d');
const ok = drawArcher3DPreview(octx, 64, 64, 128, {
isPortrait: true,
cls: iconCls,
gender: 'female',
skinKey: 'default',
wingKey: null,
isMounted: false,
yaw: 0.08
});
if (ok) {
ctx.clearRect(0, 0, targetCv.width, targetCv.height);
ctx.drawImage(off, 0, 0, targetCv.width, targetCv.height);
try {
const dataUrl = off.toDataURL('image/png');
localStorage.setItem('epicos_profile_icon_v3_' + id, dataUrl);
const img = new Image();
img._dataUrl = dataUrl;
img.src = dataUrl;
_profileIconImgCache[id] = img;
} catch (e) {}
return true;
}
return false;
}
function renderLobbyAvatarPortrait(force = false) {
const avCv = document.getElementById('lobbyAvatarCanvas');
if (!avCv) return;
const iconId = (save && save.profileIcon) ? save.profileIcon : getDefaultProfileIconId();
if (!force && iconId === _lastAvatarIconId && avCv._lockedPortrait) return;
const ok = drawProfileIconToCanvas(avCv, iconId);
if (ok) {
_lastAvatarIconId = iconId;
avCv._lockedPortrait = true;
}
}
function renderMyProfileModal() {
const name = save.charName || save.playerName || 'Herói';
const myCls = (save && save.cls) || 'archer';
const clsTitle = (CLASSES[myCls] && CLASSES[myCls].name) || (myCls === 'warrior' ? 'Guerreira' : 'Arqueira');
const iconId = save.profileIcon || getDefaultProfileIconId();
const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
setTxt('myProfileName', name);
setTxt('myProfileClass', clsTitle);
setTxt('myProfileIdTxt', 'ID: ' + (save.onlineId || 'Local'));
setTxt('myProfileLevel', 'Lv ' + (save.level || 1));
setTxt('myProfileTower', 'Piso ' + (save.towerFloor || 1));
setTxt('myProfilePower', '⚡ Poder ' + calcPlayerPower().toLocaleString('pt-BR'));
setTxt('myProfileTrophies', '🏆 ' + (save.duelWins || 0));
setTxt('myProfileClan', save.clanName ? save.clanName : 'Sem Clã');
const iconCv = document.getElementById('myProfileIconCanvas');
if (iconCv) drawProfileIconToCanvas(iconCv, iconId);
const grid = document.getElementById('profileIconGrid');
if (grid) {
grid.innerHTML = '';
PROFILE_ICONS.forEach((ic) => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'profile-icon-card' + (iconId === ic.id ? ' active' : '');
btn.onclick = () => selectProfileIcon(ic.id);
const c = document.createElement('canvas');
c.width = 64; c.height = 64;
drawProfileIconToCanvas(c, ic.id);
const lbl = document.createElement('span');
lbl.textContent = ic.name;
btn.appendChild(c);
btn.appendChild(lbl);
grid.appendChild(btn);
});
}
}
function setOnlineChatPortrait(active){
_chatPortraitMode = false;
const modal = document.getElementById('onlineModal');
if(modal) modal.classList.remove('chat-portrait');
if(typeof layout === 'function') layout();
if(active){
const box = document.getElementById('onlineChatList');
if(box) setTimeout(() => { box.scrollTop = box.scrollHeight; }, 40);
}
}
function setOnlineChatKeyboardOpen(open){
const modal = document.getElementById('onlineModal');
if(!modal) return;
if(open){
modal.classList.add('chat-kb-open');
setOnlineChatPortrait(true);
} else {
modal.classList.remove('chat-kb-open');
const chatActive = document.getElementById('otab-chat')?.classList.contains('active') && modal.classList.contains('show');
setOnlineChatPortrait(!!chatActive);
}
}
function bindProfileSearchVKB(){
const el = document.getElementById('onlineProfileSearch');
if(!el || el.dataset.vkbBound) return;
el.dataset.vkbBound = '1';
el.removeAttribute('readonly');
el.addEventListener('input', () => renderOnlineProfiles());
}
function clearProfileSearch(){
const el = document.getElementById('onlineProfileSearch');
if(el) el.value = '';
renderOnlineProfiles();
}
function bindClanVKBInputs(){
['clanNameInput','clanInviteInput'].forEach(id => {
const el = document.getElementById(id);
if(el) el.removeAttribute('readonly');
});
}
function bindArenaVKBInput(){
const el = document.getElementById('arenaJoinCodeInput');
if(el) el.removeAttribute('readonly');
}
function clsLabelShort(c){
return c === 'archer' ? '🏹 Arqueiro' : c === 'mage' ? '🔮 Mago' : '🛡️ Tanque';
}

/* ============================================================
   SPLASH / LOADING SCREEN
   ============================================================ */
let splashTimer = null, splashHideTimer = null;
function _ensureSplashRetryBtn(splash, onRetry){
let btn = document.getElementById('splashRetryBtn');
if(!btn && splash){
btn = document.createElement('button');
btn.id = 'splashRetryBtn';
btn.type = 'button';
btn.textContent = 'Tentar novamente';
btn.style.cssText = 'display:none;margin-top:14px;padding:10px 22px;border-radius:10px;border:1px solid #fbbf24;background:rgba(251,191,36,0.16);color:#fef3c7;font-weight:800;font-size:13px;cursor:pointer;';
splash.appendChild(btn);
}
if(btn) btn.onclick = onRetry;
return btn;
}
function runLoadingScreen(tagline, durationMs, onDone, opts = {}){
if(typeof closeVKB === 'function') closeVKB();
if(splashHideTimer){ clearTimeout(splashHideTimer); splashHideTimer = null; }
const splash = document.getElementById('splash');
const bar = document.getElementById('splashBar');
const txt = document.getElementById('splashLoadTxt');
const tag = document.getElementById('splashTagline');
if(tag) tag.textContent = tagline || 'APRESENTA';
splash.classList.remove('hide');
splash.style.display = 'flex';
bar.style.width = '0%';
txt.textContent = 'Carregando... 0%';
const targetCls = opts.cls !== undefined ? opts.cls : ((typeof save !== 'undefined' && save && save.cls) ? save.cls : 'all');
const includeExtras = !!opts.includeSkillsAndMobs;
const requireCore = includeExtras || targetCls === 'all';
const maxWaitMs = opts.maxWaitMs || (requireCore ? 45000 : 25000);
let finished = false;
let lastRetryAt = 0;
const checkAllReady = () => {
if(requireCore) return areCore3DModelsReady() && lobbyBgImg.ready;
return isClassAssetsReady(targetCls);
};
let assetsReady = checkAllReady();
const retryBtn = _ensureSplashRetryBtn(splash, () => {
if(retryBtn) retryBtn.style.display = 'none';
lastRetryAt = performance.now();
lobbyBgImg.attempts = 0;
lobbyBgImg.failed = false;
txt.textContent = 'Reconectando e baixando arquivos 3D...';
preloadGameAssetsForClass(targetCls, includeExtras).catch(() => {});
});
if(retryBtn) retryBtn.style.display = 'none';
const triggerDownload = () => {
preloadGameAssetsForClass(targetCls, includeExtras)
.then(() => { if(checkAllReady()) assetsReady = true; })
.catch(() => {});
};
window._on3DAssetProgress = () => {
if(checkAllReady()) assetsReady = true;
};
if(!assetsReady) triggerDownload();
const start = performance.now();
if(splashTimer) cancelAnimationFrame(splashTimer);
function step(now){
if(finished) return;
const elapsed = now - start;
if(checkAllReady()) assetsReady = true;
const stats = (typeof get3DDownloadStats === 'function') ? get3DDownloadStats() : { total: 0, done: 0, failed: 0, cached: 0 };
const ratio3d = stats.total > 0 ? Math.min(1, stats.done / stats.total) : 0;
if(!assetsReady && !requireCore && elapsed >= maxWaitMs){
assetsReady = true;
}
let pct;
if(assetsReady){
pct = Math.min(100, (elapsed / Math.max(1, durationMs)) * 100);
txt.textContent = 'Carregando... ' + Math.round(pct) + '%';
if(retryBtn) retryBtn.style.display = 'none';
} else {
const timePct = Math.min(82, (elapsed / Math.max(1, durationMs)) * 55 + ratio3d * 40);
const modelPct = stats.total > 0 ? Math.min(96, ratio3d * 90 + (lobbyBgImg.ready ? 6 : 0)) : timePct;
pct = Math.max(Math.min(96, Math.max(timePct, modelPct)), 5);
const offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
if(offline){
txt.textContent = 'Sem internet • aguardando conexão para baixar 3D...';
if(retryBtn) retryBtn.style.display = 'inline-block';
} else if(stats.total > 0){
txt.textContent = `Baixando personagens e cenário (${stats.done}/${stats.total})... ${Math.round(pct)}%`;
} else {
txt.textContent = 'Preparando personagens e cenário 3D... ' + Math.round(pct) + '%';
}
if(requireCore && elapsed >= maxWaitMs && (now - lastRetryAt) > 12000){
if(retryBtn) retryBtn.style.display = 'inline-block';
txt.textContent = 'Conexão lenta ao baixar modelos 3D (' + stats.done + '/' + Math.max(1, stats.total) + ')';
} else if(requireCore && elapsed > 8000 && (now - lastRetryAt) > 10000 && !offline){
lastRetryAt = now;
if(!lobbyBgImg.ready && !lobbyBgImg.loading){ lobbyBgImg.attempts = 0; lobbyBgImg.failed = false; }
triggerDownload();
}
}
bar.style.width = pct.toFixed(1) + '%';
if(elapsed < durationMs || !assetsReady){
splashTimer = requestAnimationFrame(step);
} else {
finished = true;
bar.style.width = '100%';
txt.textContent = 'Carregando... 100%';
if(retryBtn) retryBtn.style.display = 'none';
splash.classList.add('hide');
splashHideTimer = setTimeout(() => { splash.style.display = 'none'; splashHideTimer = null; }, 500);
if(onDone) onDone();
}
}
splashTimer = requestAnimationFrame(step);
}
async function preloadGameAssetsForClass(cls, includeSkillsAndMobs = false){
const targetForPreload = includeSkillsAndMobs ? 'all' : cls;
const tasks = [preloadClassAssets(targetForPreload), loadLobbyBgFromGLBAsync()];
if(includeSkillsAndMobs || cls === 'all'){
setTimeout(() => {
try {
if(typeof preloadCampaignGLB === 'function'){
preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_guerreiro_sombrio.glb');
preloadCampaignGLB('./assets/mobs%20e%20chefes/mob_atirador_arcano.glb');
}
} catch (e) {}
}, 400);
}
return Promise.allSettled(tasks);
}
async function loadLobbyBgFromGLBAsync(){
if(lobbyBgImg.ready) return Promise.resolve(true);
loadLobbyBgFromGLB();
return new Promise((resolve) => {
const start = performance.now();
const chk = () => {
if(lobbyBgImg.ready || (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) || (performance.now() - start) > 25000) resolve(true);
else {
if(!lobbyBgImg.loading && !lobbyBgImg.ready) loadLobbyBgFromGLB();
setTimeout(chk, 80);
}
};
chk();
});
}
function loadLobbyBgFromGLB() {
if (lobbyBgImg.ready || lobbyBgImg.loading) return;
if (lobbyBgImg.failed && lobbyBgImg.attempts >= 3) return;
lobbyBgImg.failed = false;
lobbyBgImg.loading = true;
lobbyBgImg.attempts = (lobbyBgImg.attempts || 0) + 1;
(async () => {
const urls = [
'./assets/cenarios/cenario_principal_jogo.glb',
'./cenarios/cenario_principal_jogo.glb',
'./assets/cenario_principal_jogo.glb'
];
for (const u of urls) {
try {
const absLobbyUrl = new URL(encodeURI(u), location.href).href;
let res = null;
if (typeof caches !== 'undefined') {
try {
const c3d = await caches.open('epicos-3d-models-v1');
res = await c3d.match(absLobbyUrl);
if (!res) {
const netR = await fetch(absLobbyUrl);
if (netR && netR.ok) { try { await c3d.put(absLobbyUrl, netR.clone()); } catch(e){} res = netR; }
}
} catch(e){}
}
if (!res) res = await fetch(absLobbyUrl);
if (!res.ok) continue;
const buf = await res.arrayBuffer();
if (buf.byteLength < 28) continue;
const dv = new DataView(buf);
if (dv.getUint32(0, true) !== 0x46546C67) continue;
const jsonLen = dv.getUint32(12, true);
const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jsonLen)));
const binStart = 20 + jsonLen + 8;
const imgDef = gltf.images && gltf.images[0];
if (!imgDef || imgDef.bufferView === undefined) continue;
const bv = gltf.bufferViews[imgDef.bufferView];
const off = binStart + (bv.byteOffset || 0);
const imgBytes = new Uint8Array(buf, off, bv.byteLength);
const blob = new Blob([imgBytes], { type: imgDef.mimeType || 'image/jpeg' });
const blobUrl = URL.createObjectURL(blob);
const img = new Image();
await new Promise((resolve, reject) => {
img.onload = resolve;
img.onerror = reject;
img.src = blobUrl;
});
lobbyBgImg.img = img;
lobbyBgImg.ready = true;
lobbyBgImg.loading = false;
return;
} catch (e) {}
}
lobbyBgImg.loading = false;
lobbyBgImg.failed = true;
})();
}
function drawLobbyBgFromGLB(bgCtx, bw, bh, t) {
if (!lobbyBgImg.ready || !lobbyBgImg.img) return false;
const img = lobbyBgImg.img;
const iw = img.naturalWidth || img.width || 1344;
const ih = img.naturalHeight || img.height || 756;
const scale = Math.max(bw / iw, bh / ih) * 1.03;
const dw = iw * scale;
const dh = ih * scale;
const swayX = Math.sin(t * 0.35) * Math.min(10, (dw - bw) * 0.45 + 4);
const swayY = Math.sin(t * 0.25) * Math.min(6, (dh - bh) * 0.45 + 2);
const dx = (bw - dw) * 0.5 + swayX;
const dy = (bh - dh) * 0.5 + swayY;
bgCtx.drawImage(img, dx, dy, dw, dh);
return true;
}
function drawLobbyBg(bg, w, h, t){
const g = bg.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
g.addColorStop(0, '#1e293b');
g.addColorStop(0.55, '#0f172a');
g.addColorStop(1, '#060913');
bg.fillStyle = g;
bg.fillRect(0, 0, w, h);
}
const lobbyBgImg = {
img: null,
ready: false,
loading: false,
failed: false,
attempts: 0
};

/* ============================================================
   CRIAÇÃO DE PERSONAGEM
   ============================================================ */
let pendingClass = null, pendingName = '', pendingGender = 'male';
function updateConfirmBtn(){ const btn = document.getElementById('confirmCharBtn'); if(btn) btn.disabled = !(pendingClass && pendingName.length >= 3); }
function setPendingGender(g){
pendingGender = g;
const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
if(mb) mb.classList.toggle('active', g === 'male');
if(fb) fb.classList.toggle('active', g === 'female');
if(typeof Audio !== 'undefined' && Audio.sfx) Audio.sfx.click();
renderClassCards();
}
let _classPickerAnimId = null;
function stopClassPickerHeroAnim(){
if(_classPickerAnimId){ cancelAnimationFrame(_classPickerAnimId); _classPickerAnimId = null; }
}
function startClassPickerHeroAnim(){
stopClassPickerHeroAnim();
try { if(typeof preloadClassAssets === 'function') preloadClassAssets('all'); } catch(e){}
const modal = document.getElementById('classPicker');
if(!modal) return;
const canvases = [
{ cls: 'archer', cv: document.getElementById('classPickerCanvas_archer') },
{ cls: 'warrior', cv: document.getElementById('classPickerCanvas_warrior') },
{ cls: 'mage', cv: document.getElementById('classPickerCanvas_mage') }
].filter(x => x.cv);
if(!canvases.length) return;
function frame(now){
if(!modal.classList.contains('show') || !document.body.contains(canvases[0].cv)){ _classPickerAnimId = null; return; }
_classPickerAnimId = requestAnimationFrame(frame);
const t = now * 0.001;
const prevFlag = window._usingLobbyPreview;
window._usingLobbyPreview = true;
try {
for (let i = 0; i < canvases.length; i++) {
const item = canvases[i];
const c2 = item.cv.getContext('2d');
c2.setTransform(1, 0, 0, 1, 0, 0);
c2.clearRect(0, 0, item.cv.width, item.cv.height);
const drew = (typeof drawArcher3DPreview === 'function') ? drawArcher3DPreview(c2, item.cv.width * 0.5, item.cv.height * 0.56, 134, {
cls: item.cls,
gender: item.cls === 'mage' ? 'male' : 'female',
skinKey: save.equippedSkin || 'default',
wingKey: null,
isMounted: false,
yaw: Math.sin(t * 1.1 + i * 0.7) * 0.25
}) : false;
if (!drew) {
c2.save();
const cx = item.cv.width * 0.5, cy = item.cv.height * 0.52;
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 3;
c2.beginPath();
c2.arc(cx, cy, 22, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.fillStyle = '#fde047';
c2.font = '700 11px sans-serif';
c2.textAlign = 'center';
c2.fillText('Carregando 3D...', cx, cy + 40);
c2.restore();
}
}
} finally {
window._usingLobbyPreview = prevFlag;
}
}
_classPickerAnimId = requestAnimationFrame(frame);
}
function renderClassCards(){
const list = document.getElementById('classList');
if(!list) return;
list.innerHTML = '';
const titles = { archer:'Arqueira Élfica', warrior:'Guerreira Real', mage:'Mago Arcano' };
const desc = {
archer:'Atiradora ágil de longo alcance com precisão letal',
warrior:'Espadachim poderosa com escudo imune, atração e espada gigante',
mage:'Feiticeiro de fogo com ataques e magias devastadoras em área'
};
for(const cls in CLASSES){
const c = CLASSES[cls];
const card = document.createElement('div');
card.className = 'classCard' + (pendingClass === cls ? ' selected' : '');
card.innerHTML = `
<div class="sprite"><canvas id="classPickerCanvas_${cls}" width="140" height="140" style="width:92px;height:92px;display:block;margin:0 auto"></canvas></div>
<h3>${titles[cls] || c.name}</h3>
<p>${desc[cls] || ''}</p>
<div class="stats">❤️ ${Math.round(c.hp)} • ⚔️ ${Math.round(c.dmg)}<br>🛡️ ${c.def} • 🎯 ${c.range}</div>`;
card.onclick = () => {
pendingClass = cls;
document.querySelectorAll('.classCard').forEach(x => x.classList.remove('selected'));
card.classList.add('selected');
if(typeof Audio !== 'undefined' && Audio.sfx) Audio.sfx.click();
updateConfirmBtn();
};
list.appendChild(card);
}
startClassPickerHeroAnim();
}
function showClassPicker(){
if(typeof closeVKB === 'function') closeVKB();
closeModal('authModal');
if(typeof stopAuthHeroesAnim === 'function') stopAuthHeroesAnim();
closeModal('modePicker');
if(save.cls){ showModePicker(); return; }
try { if(typeof preloadWarriorBase === 'function') preloadWarriorBase(); } catch (e) {}
try { if(typeof preloadMageBase === 'function') preloadMageBase(); } catch (e) {}
openModal('classPicker');
const cpId = document.getElementById('classPickerId');
if(cpId) cpId.style.display = 'none';
pendingClass = 'archer'; pendingName = ''; pendingGender = 'female';
const mb = document.getElementById('genMaleBtn'), fb = document.getElementById('genFemaleBtn');
if(mb) mb.classList.remove('active'); if(fb) fb.classList.add('active');
const nameInput = document.getElementById('charName');
nameInput.value = '';
nameInput.oninput = () => { pendingName = nameInput.value.trim(); updateConfirmBtn(); };
renderClassCards();
updateConfirmBtn();
setTimeout(() => { if(typeof isPortraitRotated === 'function' && !isPortraitRotated()){ nameInput.removeAttribute('readonly'); nameInput.focus(); } else { nameInput.setAttribute('readonly','readonly'); } }, 250);
}

/* ============================================================
   LOBBY ANIM / AUTH HEROES
   ============================================================ */
let lobbyAnimId = null;
let authHeroesAnimId = null;
function stopAuthHeroesAnim(){
if(authHeroesAnimId){ cancelAnimationFrame(authHeroesAnimId); authHeroesAnimId = null; }
}
function startAuthHeroesAnim(){
stopAuthHeroesAnim();
try { if(typeof preloadClassAssets === 'function') preloadClassAssets('all'); } catch(e){}
const canvas = document.getElementById('authHeroesCanvas');
if(!canvas) return;
const c2 = canvas.getContext('2d');
function frame(now){
if(!document.getElementById('authModal').classList.contains('show')){ authHeroesAnimId = null; return; }
const t = now * 0.001;
const w = canvas.width, h = canvas.height;
c2.clearRect(0, 0, w, h);
const bg = c2.createLinearGradient(0, 0, 0, h);
bg.addColorStop(0, '#0f172a');
bg.addColorStop(0.62, '#1e1b4b');
bg.addColorStop(1, '#090d16');
c2.fillStyle = bg;
c2.fillRect(0, 0, w, h);
const floorG = c2.createRadialGradient(w * 0.5, h * 0.80, 10, w * 0.5, h * 0.80, w * 0.36);
floorG.addColorStop(0, 'rgba(56,189,248,0.28)');
floorG.addColorStop(1, 'rgba(15,23,42,0)');
c2.fillStyle = floorG;
c2.fillRect(0, h * 0.50, w, h * 0.50);
const lineup = [
{ cls:'archer',  label:'🏹 Arqueira',  gender:'female', skin:'default', wing:null, yaw:  0.30, ox: -98, hy: h * 0.54, sz: 132 },
{ cls:'warrior', label:'⚔️ Guerreira', gender:'female', skin:'default', wing:null, yaw:  0.0,  ox:   0, hy: h * 0.52, sz: 144 },
{ cls:'mage',    label:'🔥 Mago',      gender:'male',   skin:'default', wing:null, yaw: -0.30, ox:  98, hy: h * 0.54, sz: 132 }
];
lineup.forEach((hero, i) => {
const hx = w * 0.5 + hero.ox;
const hy = hero.hy;
c2.fillStyle = 'rgba(0,0,0,0.55)';
c2.beginPath(); c2.ellipse(hx, hy + 34, 26, 6.5, 0, 0, Math.PI * 2); c2.fill();
const drew = (typeof drawArcher3DPreview === 'function') ? drawArcher3DPreview(c2, hx, hy, hero.sz, {
cls: hero.cls,
gender: hero.gender,
skinKey: hero.skin,
wingKey: hero.wing,
isMounted: false,
yaw: hero.yaw + Math.sin(t * 0.9 + i * 0.6) * 0.16
}) : false;
if(!drew){
c2.save();
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 2.5;
c2.beginPath();
c2.arc(hx, hy - 4, 16, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.restore();
}
});
authHeroesAnimId = requestAnimationFrame(frame);
}
authHeroesAnimId = requestAnimationFrame(frame);
}
function startLobbyHeroAnim(){
if(lobbyAnimId) cancelAnimationFrame(lobbyAnimId);
const cv = document.getElementById('lobbyHeroCanvas');
const bgCv = document.getElementById('lobbyBgCanvas');
const mp = document.getElementById('modePicker');
if(!cv) return;
const c2 = cv.getContext('2d');
const bgCtx = bgCv ? bgCv.getContext('2d') : null;
loadLobbyBgFromGLB();
const embers = Array.from({length:14}, (_,i) => ({ x:(i*43)%cv.width, y:(i*61)%cv.height, sp:12+(i%5)*5, sz:1.4+(i%3)*0.8, ph:i*0.9 }));
let lastBgDraw = 0;
function drawFrame(now){
if(!mp || !mp.classList.contains('show')){ lobbyAnimId = null; return; }
lobbyAnimId = requestAnimationFrame(drawFrame);
const modalOpen = document.getElementById('shopModal')?.classList.contains('show') || document.getElementById('equipModal')?.classList.contains('show') || document.getElementById('forgeModal')?.classList.contains('show') || document.getElementById('pixModal')?.classList.contains('show') || document.getElementById('firstRechargeModal')?.classList.contains('show') || document.getElementById('myProfileModal')?.classList.contains('show');
if(modalOpen) return;
try {
const t = now * 0.001;
if(bgCv && bgCtx){
const bw = Math.max(320, mp.clientWidth || window.innerWidth || 800);
const bh = Math.max(240, mp.clientHeight || window.innerHeight || 450);
const resized = (bgCv.width !== bw || bgCv.height !== bh);
if(resized){ bgCv.width = bw; bgCv.height = bh; }
if(resized || (now - lastBgDraw) >= 45){
lastBgDraw = now;
bgCtx.setTransform(1, 0, 0, 1, 0, 0);
bgCtx.globalAlpha = 1;
if(!drawLobbyBgFromGLB(bgCtx, bw, bh, t)){
const g = bgCtx.createRadialGradient(bw * 0.5, bh * 0.42, 20, bw * 0.5, bh * 0.5, Math.max(bw, bh) * 0.72);
g.addColorStop(0, '#1e293b');
g.addColorStop(0.55, '#0f172a');
g.addColorStop(1, '#060913');
bgCtx.fillStyle = g;
bgCtx.fillRect(0, 0, bw, bh);
}
}
}
c2.setTransform(1, 0, 0, 1, 0, 0);
c2.globalAlpha = 1;
c2.clearRect(0, 0, cv.width, cv.height);
const cx = cv.width / 2, cy = cv.height * 0.52;
const cls = (save && save.cls) ? save.cls : 'archer';
const prevPreviewFlag = window._usingLobbyPreview;
window._usingLobbyPreview = true;
const activeLobbySkin = window._lobbyPreviewSkin || save.equippedSkin;
const sk = getEffectiveSkin(cls, activeLobbySkin, save.gender || 'female');
const mount = getActiveMount();
const shY = cy + (mount ? 82 : 95);
c2.save();
c2.translate(cx, shY);
c2.scale(1, 0.28);
const shGrad = c2.createRadialGradient(0, 0, 6, 0, 0, 82);
shGrad.addColorStop(0, 'rgba(0,0,0,0.58)');
shGrad.addColorStop(0.6, 'rgba(0,0,0,0.18)');
shGrad.addColorStop(1, 'rgba(0,0,0,0)');
c2.fillStyle = shGrad;
c2.beginPath(); c2.arc(0, 0, 82, 0, Math.PI * 2); c2.fill();
c2.restore();
for(const em of embers){
const ey = (em.y - t * em.sp) % cv.height;
const py = ey < 0 ? ey + cv.height : ey;
const px = em.x + Math.sin(t * 1.8 + em.ph) * 9;
c2.globalAlpha = 0.25 + 0.35 * Math.sin(t * 3 + em.ph);
c2.fillStyle = '#fde68a';
c2.beginPath(); c2.arc(px, py, em.sz, 0, Math.PI * 2); c2.fill();
}
c2.globalAlpha = 1;
let drew3DLobby = false;
if(typeof is3DHeroClass === 'function' && is3DHeroClass(cls)){
const yaw3d = Math.PI * 0.5 + Math.sin(t * 1.2) * 0.10 - Math.PI * 0.5;
const lobbyWing = (window._lobbyPreviewWing !== undefined) ? window._lobbyPreviewWing : (save.equippedWing || null);
drew3DLobby = (typeof drawArcher3DPreview === 'function') ? drawArcher3DPreview(c2, cx, cy, 278, {
cls: cls,
gender: save.gender || 'female',
skinKey: activeLobbySkin,
wingKey: lobbyWing,
isMounted: !!mount,
yaw: yaw3d
}) : false;
}
if(!drew3DLobby){
c2.save();
c2.strokeStyle = 'rgba(251, 191, 36, 0.85)';
c2.lineWidth = 3;
c2.beginPath();
c2.arc(cx, cy, 26, t * 4, t * 4 + Math.PI * 1.45);
c2.stroke();
c2.restore();
}
if(typeof renderLobbyAvatarPortrait === 'function') renderLobbyAvatarPortrait(false);
window._usingLobbyPreview = prevPreviewFlag;
} catch(err){ window._usingLobbyPreview = false; console.error('lobby draw err:', err); }
}
lobbyAnimId = requestAnimationFrame(drawFrame);
}
function showModePicker(){
if(typeof closeVKB === 'function') closeVKB();
document.getElementById('game').classList.remove('in-battle');
openModal('modePicker');
updateLobbyUI();
checkTodayOneMillionDiamondPromo();
if(save.clanId && save.clanName && typeof navigator !== 'undefined' && navigator.onLine){
setTimeout(() => { try{ if(typeof refreshClanData === 'function') refreshClanData(true); }catch(e){} }, 600);
}
startLobbyHeroAnim();
if(typeof Audio !== 'undefined' && Audio.ready) Audio.startMusic('lobby');
}
function closeModePicker(){ closeModal('modePicker'); openModal('classPicker'); }

/* ============================================================
   HIDRATAÇÃO DE ÍCONES ESTÁTICOS
   ============================================================ */
function hydrateStaticIcons(){
const set = (id, html) => { const el = document.getElementById(id); if(el) el.innerHTML = html; };
set('shopDiaIco', diaIconSVG(14));
set('shopGoldIco', coinIconSVG(14));
set('mountGoldIco', coinIconSVG(14));
set('mountDiaIco', diaIconSVG(14));
set('stonesDiaIco', diaIconSVG(14));
set('buyDiaIco', diaIconSVG(14));
set('forgeGoldIco', coinIconSVG(14));
set('frDiaIco', diaIconSVG(14));
set('towerShopCoinIco', bossCoinSVG(13));
set('diaBadge', diaIconSVG(14) + ' ' + (save.diamonds || 0));
}