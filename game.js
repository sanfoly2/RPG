/* ============================================================
   ÉPICOS RPG v20 — GAME.JS COMPLETO (COM MAGO ATUALIZADO)
   Parte 1/5: Setup, Constantes, Classes e Dados Iniciais
   ============================================================ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

/* ---------- CONFIGURAÇÕES GLOBAIS ---------- */
const CONFIG = {
    companyName: 'FOLY GAMES',
    copyright: '© 2026 Foly Games',
    splashDuration: 3000,
    maxPhases: 1000
};

const MAP_BOUNDS = { minX: -2000, maxX: 2000, minY: -2000, maxY: 2000 };
const MAP_SIZE = 4000;
const DASH_CD = 20, DASH_DIST = 190, DASH_DUR = 0.22;
const MAX_GEM_LEVEL = 10;
const MAX_PLAYER_LEVEL = 80;
const SAVE_VERSION = 'epicos_save_v20_';
const ACCOUNTS_KEY = 'epicos_accounts_v18';
const LAST_USER_KEY = 'epicos_last_user';
const GOOGLE_CLIENT_ID = '284078753071-vpqp5kf268i6cjg7oql7jkj40v52o4ni.apps.googleusercontent.com';
const FB_APP_ID = '1207687671945251';
const PAYMENT_API_URL = 'https://rpg-xi0v.onrender.com';
const MAX_CLAN_MEMBERS = 80;
const LOCAL_CLANS_KEY = 'epicos_clans_cache_v1';
const PURPLE_WING_EVENT_DATE = '2026-12-14';
const ONE_MILLION_DIAMOND_EVENT_DATE = '2026-12-14';

/* ---------- WIPE DE CONTAS ANTIGAS (Segurança) ---------- */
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

/* ---------- ESTADO DO JOGO ---------- */
let state = {
    gameStarted: false,
    gameOver: false,
    mode: 'campaign', // campaign, tower, dailyBoss, duel, arena3v3, dungeon, sanctuary, brawl
    phase: 1,
    time: 0,
    lastT: 0,
    camera: { x: 0, y: 0, shake: 0 },
    player: null,
    enemies: [],
    projectiles: [],
    enemyProjectiles: [],
    fx: [],
    traps: [],
    particles: [],
    ghosts: [],
    input: { joy: { x: 0, y: 0 }, keys: {} },
    transitioning: false,
    spectating: false,
    arenaGathering: false,
    arenaCountdown: 0,
    arenaGatherInfo: { active: 0, total: 0 },
    duelRivalId: null,
    duelMatchId: null,
    duelLastSeq: 0,
    duelOutActions: [],
    dungeonRoomId: null,
    dungeonWave: 1,
    dungeonBossHp: 0,
    dungeonMaxHp: 0,
    dailyBossDamage: 0,
    dailyBossMaxHp: 0,
    onlineRankingCache: [],
    myFriendsCache: [],
    myFriendRequestsCache: []
};

let save = {
    gold: 0, diamonds: 0, gems: { white: 0, green: 0, yellow: 0, red: 0 },
    attrGems: {}, equipment: {}, ownedSkins: ['default'], equippedSkin: 'default',
    ownedMounts: [], equippedMount: null, ownedWings: [], equippedWing: null,
    level: 1, xp: 0, power: 0, cls: 'archer', gender: 'female',
    charName: '', playerName: '', muted: false, volume: 0.7, hudOpacity: 1,
    atkMode: 'nearest', clanId: null, clanName: null, friends: [],
    bossCoins: 0, towerFloor: 1, dailyBoss: { kills: 0, bestPct: 0, lastDate: '' },
    checkinDays: [], eventsClaimed: [], weeklyEventWeek: '',
    cloudSaveVersion: 0, updatedAt: Date.now()
};

/* ---------- CLASSES E HABILIDADES ---------- */
const BASE = { hp: 100, mp: 50, def: 10, dmg: 15, speed: 180, atkCd: 0.35 };

const CLASSES = {
    tank: { 
        name:'Guerreiro', 
        hp:Math.round(BASE.hp*1.4), 
        mp:Math.round(BASE.mp*0.8), 
        def:Math.round(BASE.def*1.5), 
        dmg:Math.round(BASE.dmg*0.9), 
        range:120, 
        speed:BASE.speed*0.9, 
        atkCd:BASE.atkCd*1.1, 
        abilities:[
            {id:'bash', name:'Investida', cd:6, mp:15},
            {id:'taunt', name:'Provocação', cd:10, mp:20},
            {id:'quake', name:'Terremoto', cd:18, mp:45}
        ]
    },
    archer: { 
        name:'Arqueira', 
        hp:Math.round(BASE.hp*0.9), 
        mp:Math.round(BASE.mp*1.1), 
        def:Math.round(BASE.def*0.8), 
        dmg:Math.round(BASE.dmg*1.1), 
        range:430, 
        speed:BASE.speed*1.1, 
        atkCd:BASE.atkCd*0.9, 
        abilities:[
            {id:'multishot', name:'Multi-Tiro', cd:4, mp:20},
            {id:'trap', name:'Armadilha', cd:8, mp:30},
            {id:'rain', name:'Chuva Flechas', cd:16, mp:55}
        ]
    },
    mage: { 
        name:'Mago', 
        hp:Math.round(BASE.hp*0.92), 
        mp:Math.round(BASE.mp*1.35), 
        def:Math.round(BASE.def*0.88), 
        dmg:Math.round(BASE.dmg*1.20), 
        range:420, 
        speed:BASE.speed, 
        atkCd:0.46, 
        abilities:[
            {id:'mshot', name:'Tri-Fogo', cd:4, mp:20},      // NOVO: Igual Multi-Tiro mas Fogo
            {id:'mburn', name:'Queimadura', cd:8, mp:30},     // NOVO: Igual Armadilha mas Área de Fogo
            {id:'mrain', name:'Chuva Meteórica', cd:16, mp:55} // NOVO: Igual Chuva Flechas mas Meteoros
        ]
    }
};

// Mantendo compatibilidade antiga se necessário, mas focando nas novas skills acima
const LEGACY_MAGE_ABILITIES = [
    {id:'mfire', name:'Explosão Ígnea', cd:5, mp:24},
    {id:'mnova', name:'Onda Arcana', cd:8, mp:32},
    {id:'mmeteor', name:'Meteoro', cd:14, mp:55}
];

/* ---------- INIMIGOS E TIERS ---------- */
const ENEMY_TYPES = {
    orc: { hp: 40, dmg: 8, speed: 140, r: 18, color: '#4caf50', body: '#2e7d32', accent: '#a5d6a7' },
    skeleton: { hp: 30, dmg: 10, speed: 160, r: 16, color: '#eceff1', body: '#b0bec5', accent: '#ffffff' },
    slime: { hp: 50, dmg: 6, speed: 100, r: 20, color: '#00bcd4', body: '#0097a7', accent: '#80deea' },
    bat: { hp: 20, dmg: 12, speed: 220, r: 12, color: '#9c27b0', body: '#6a1b9a', accent: '#ce93d8' },
    golem: { hp: 120, dmg: 15, speed: 80, r: 25, color: '#795548', body: '#5d4037', accent: '#a1887f' },
    boss: { hp: 500, dmg: 25, speed: 120, r: 35, color: '#f44336', body: '#b71c1c', accent: '#ffcdd2' }
};

const TIERS = ['white', 'green', 'yellow', 'red', 'purple', 'legendary'];
const TIER_ORDER = ['white', 'green', 'yellow', 'red', 'purple', 'legendary'];
const LEVEL_BRACKETS = [
    { id:'b1', idx:0, label:'Nv.1-20', name:'Recruta', levelMin:1, bossHp:100000, mult:1.0, costMult:1.0 },
    { id:'b20', idx:1, label:'Nv.20-30', name:'Veterano', levelMin:20, bossHp:240000, mult:4.0, costMult:1.4 },
    { id:'b30', idx:2, label:'Nv.30-40', name:'Guerreiro', levelMin:30, bossHp:480000, mult:16.0, costMult:1.9 },
    { id:'b40', idx:3, label:'Nv.40-50', name:'Campeão', levelMin:40, bossHp:900000, mult:65.0, costMult:2.5 },
    { id:'b50', idx:4, label:'Nv.50-60', name:'Mestre', levelMin:50, bossHp:1600000, mult:250, costMult:3.2 },
    { id:'b60', idx:5, label:'Nv.60-70', name:'Grão-Mestre', levelMin:60, bossHp:2800000, mult:850, costMult:4.0 }
];

/* ---------- SKINS, MOUNTS, WINGS, GEMS ---------- */
const SKINS = {
    default: { name:'Padrão', color:'#fff', currency:'gold', price:0, fx:null },
    fire: { name:'Fúria Foly', color:'#ff6b35', currency:'diamond', price:500, fx:'fire' },
    ice: { name:'Geada', color:'#38bdf8', currency:'diamond', price:500, fx:'lightning' },
    shadow: { name:'Sombra', color:'#c084fc', currency:'diamond', price:800, fx:'shadow' },
    golden: { name:'Dourado Real', color:'#ffd700', currency:'diamond', price:1500, fx:'gold', hasAura:true, hasHalo:true }
};

const MOUNTS = {
    horse: { name:'Cavalo Branco', color:'#fff', currency:'gold', price:1000, speedBonus:1.2 },
    wolf: { name:'Lobo Cinzento', color:'#78909c', currency:'diamond', price:300, speedBonus:1.3 },
    dragon: { name:'Dragão Júnior', color:'#ef5350', currency:'diamond', price:1000, speedBonus:1.5, flying:true }
};

const WINGS = {
    angel: { name:'Asas Celestiais', color:'#fff', currency:'diamond', price:500, flyPower:1.1 },
    demon: { name:'Asas Infernais', color:'#f44336', currency:'diamond', price:800, flyPower:1.2 },
    phoenix: { name:'Asas de Fênix', color:'#ff9800', currency:'diamond', price:1500, flyPower:1.4 }
};

const ATTR_GEMS = {
    atk: { icon:'⚔️', name:'Ataque', short:'ATK', color:'#f44336' },
    def: { icon:'🛡️', name:'Defesa', short:'DEF', color:'#2196f3' },
    hp: { icon:'❤️', name:'Vida', short:'HP', color:'#4caf50' },
    spd: { icon:'💨', name:'Velocidade', short:'SPD', color:'#ffeb3b' },
    crit: { icon:'🎯', name:'Crítico', short:'CRIT', color:'#9c27b0' }
};
const ATTR_GEM_ORDER = ['atk', 'def', 'hp', 'spd', 'crit'];

const SHOP_CATALOG = {
    weapons: [
        { id:'w1', name:'Espada Curta', tier:'white', slot:'weapon', stats:{dmg:5}, price:100, currency:'gold' },
        { id:'w2', name:'Lâmina Longa', tier:'green', slot:'weapon', stats:{dmg:12}, price:500, currency:'gold' },
        { id:'w3', name:'Claymore', tier:'yellow', slot:'weapon', stats:{dmg:25}, price:1500, currency:'gold' }
    ],
    armor: [
        { id:'a1', name:'Túnica Simples', tier:'white', slot:'armor', stats:{def:2,hp:10}, price:80, currency:'gold' },
        { id:'a2', name:'Peitoral Leve', tier:'green', slot:'armor', stats:{def:5,hp:25}, price:400, currency:'gold' }
    ]
};

/* ---------- FUNÇÕES UTILITÁRIAS BÁSICAS ---------- */
function rand(min, max) { return Math.random() * (max - min) + min; }
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(val, min, max) { return Math.min(Math.max(val, min), max); }
function escapeHtml(str) { return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function toast(msg, color='#fff') {
    const el = document.getElementById('toast');
    if(!el) return;
    el.textContent = msg;
    el.style.color = color;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2500);
}

function showWave(text) {
    const el = document.getElementById('wave');
    if(!el) return;
    el.textContent = text;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1500);
}

function particle(x, y, color, count=5, speed=100, life=0.5) {
    for(let i=0; i<count; i++) {
        state.particles.push({
            x, y,
            vx: rand(-speed, speed),
            vy: rand(-speed, speed),
            life: life,
            maxLife: life,
            color: color,
            size: rand(2, 5)
        });
    }
}

function damageNum(x, y, amount, color='#fff') {
    state.fx.push({ type:'dmgNum', x, y, text:String(amount), color, life:1.0, maxLife:1.0 });
}

function floatText(x, y, text, color='#fff') {
    state.fx.push({ type:'floatTxt', x, y, text, color, life:1.5, maxLife:1.5 });
}

function lightenColor(hex, percent) {
    let num = parseInt(hex.replace('#',''), 16),
        amt = Math.round(2.55 * percent),
        R = (num >> 16) + amt,
        B = (num >> 8 & 0x00FF) + amt,
        G = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R<255?R<1?0:R:255)*0x10000 + (B<255?B<1?0:B:255)*0x100 + (G<255?G<1?0:G:255)).toString(16).slice(1);
}

function darkenColor(hex, percent) {
    let num = parseInt(hex.replace('#',''), 16),
        amt = Math.round(2.55 * percent),
        R = (num >> 16) - amt,
        B = (num >> 8 & 0x00FF) - amt,
        G = (num & 0x0000FF) - amt;
    return '#' + (0x1000000 + (R>0?R:0)*0x10000 + (B>0?B:0)*0x100 + (G>0?G:0)).toString(16).slice(1);
}

function nextSvgId() { return 'svg_' + Math.floor(Math.random()*1000000); }

function coinIconSVG(size=14) { return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffd700" stroke="#b8860b" stroke-width="2"/><text x="12" y="16" font-size="10" fill="#b8860b" text-anchor="middle">$</text></svg>`; }
function diaIconSVG(size=14) { return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><polygon points="12,2 22,12 12,22 2,12" fill="#00bcd4" stroke="#0097a7" stroke-width="1"/></svg>`; }
function stoneDiamond(type, size=13) {
    const colors = { white:'#eceff1', green:'#4caf50', yellow:'#ffeb3b', red:'#f44336' };
    return `<span style="display:inline-block;width:${size}px;height:${size}px;border-radius:50%;background:${colors[type]||'#ccc'};box-shadow:0 0 5px ${colors[type]||'#ccc'}"></span>`;
}
function attrGemSVG(type, size=13) {
    const info = ATTR_GEMS[type] || {};
    return `<span style="font-size:${size}px">${info.icon||'💎'}</span>`;
}
function abilityIconSVG(id) {
    switch(id) {
        case 'bash': return `<svg viewBox="0 0 24 24"><path d="M4 12 L12 4 L20 12 L12 20 Z" fill="#ffd54f"/></svg>`;
        case 'taunt': return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#ff5252"/><path d="M8 10 Q12 14 16 10" stroke="#fff" fill="none"/></svg>`;
        case 'quake': return `<svg viewBox="0 0 24 24"><rect x="4" y="14" width="16" height="6" fill="#ff9800"/><path d="M6 14 L10 8 L14 14 L18 8" stroke="#fff" fill="none"/></svg>`;
        case 'multishot': return `<svg viewBox="0 0 24 24"><path d="M4 12 L20 12 M12 4 L12 20 M6 6 L18 18 M18 6 L6 18" stroke="#69f0ae" stroke-width="2"/></svg>`;
        case 'trap': return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="#ff8a65" stroke-dasharray="4 2"/><circle cx="12" cy="12" r="3" fill="#ff8a65"/></svg>`;
        case 'rain': return `<svg viewBox="0 0 24 24"><path d="M12 2 L12 10 M8 4 L12 10 L16 4" stroke="#69f0ae" stroke-width="2"/><circle cx="12" cy="18" r="6" fill="none" stroke="#69f0ae" stroke-width="2"/></svg>`;
        // NOVOS ÍCONES DO MAGO
        case 'mshot': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="12" fill="#fb923c"/><path d="M20 8 L20 4 M20 32 L20 36 M8 20 L4 20 M32 20 L36 20" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
        case 'mburn': return `<svg viewBox="0 0 40 40"><ellipse cx="20" cy="25" rx="14" ry="6" fill="rgba(239,68,68,0.4)" stroke="#ef4444" stroke-width="2"/><path d="M15 20 Q20 10 25 20 Q20 15 15 20 Z" fill="#ff9800"/></svg>`;
        case 'mrain': return `<svg viewBox="0 0 40 40"><path d="M20 5 L20 15 M15 10 L20 15 L25 10" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="28" r="10" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="4 2"/></svg>`;
        // Legados
        case 'mfire': return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#ff6d00"/></svg>`;
        case 'nova': return `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="#40c4ff" stroke-width="2"/></svg>`;
        case 'meteor': return `<svg viewBox="0 0 24 24"><path d="M12 2 L12 10 M8 4 L12 10 L16 4" stroke="#f59e0b" stroke-width="2"/></svg>`;
        case 'wshield': return `<svg viewBox="0 0 24 24"><path d="M12 2 L20 6 L20 12 L12 22 L4 12 L4 6 Z" fill="#fde047"/></svg>`;
        case 'wpull': return `<svg viewBox="0 0 24 24"><path d="M12 2 L12 12 M8 8 L12 12 L16 8" stroke="#38bdf8" stroke-width="2"/><circle cx="12" cy="18" r="4" fill="#38bdf8"/></svg>`;
        case 'wult': return `<svg viewBox="0 0 24 24"><path d="M12 2 L12 22 M4 12 L20 12" stroke="#fff" stroke-width="3"/></svg>`;
        default: return '';
    }
}

/* ---------- CÁLCULOS DE STATUS E PODER ---------- */
function getEquipBonus(slot) {
    const item = save.equipment[slot];
    if(!item) return { dmg:0, def:0, mp:0, hp:0, atkSpd:0 };
    return item.stats || { dmg:0, def:0, mp:0, hp:0, atkSpd:0 };
}

function getItemTotalStats(item) {
    if(!item) return { dmg:0, def:0, mp:0, hp:0, atkSpd:0 };
    let s = { ...(item.baseStats||{}) };
    if(item.gems) {
        Object.values(item.gems).forEach(g => {
            if(g && g.level > 0) {
                const bonus = g.level * 2; // Exemplo simples
                if(g.type==='atk') s.dmg += bonus;
                if(g.type==='def') s.def += bonus;
                if(g.type==='hp') s.hp += bonus*5;
                if(g.type==='spd') s.atkSpd += bonus;
            }
        });
    }
    return s;
}

function calcPlayerStats() {
    const base = CLASSES[save.cls] || CLASSES.archer;
    let hp = base.hp + (save.level-1)*10;
    let mp = base.mp + (save.level-1)*5;
    let def = base.def + (save.level-1)*2;
    let dmg = base.dmg + (save.level-1)*3;
    let speed = base.speed;
    let atkCd = base.atkCd;

    // Equipamentos
    ALL_SLOTS.forEach(sl => {
        const bonus = getEquipBonus(sl);
        hp += bonus.hp || 0;
        mp += bonus.mp || 0;
        def += bonus.def || 0;
        dmg += bonus.dmg || 0;
        atkCd *= (1 - (bonus.atkSpd||0)/100);
    });

    // Gemas de Atributo
    ATTR_GEM_ORDER.forEach(type => {
        const bag = save.attrGems[type] || {};
        Object.keys(bag).forEach(lvlStr => {
            const lvl = Number(lvlStr);
            const count = bag[lvlStr];
            if(count > 0) {
                const val = lvl * count * 2; // Fórmula simplificada
                if(type==='atk') dmg += val;
                if(type==='def') def += val;
                if(type==='hp') hp += val*10;
                if(type==='spd') speed += val*2;
            }
        });
    });

    // Montaria/Wing/Skin bonuses (simplificado)
    if(save.equippedMount) {
        const m = MOUNTS[save.equippedMount];
        if(m && m.speedBonus) speed *= m.speedBonus;
    }
    
    return { hp, mp, def, dmg, speed, atkCd, maxHp:hp, maxMp:mp };
}

function calcPlayerPower() {
    const s = calcPlayerStats();
    return Math.round(s.hp*0.5 + s.dmg*2 + s.def*1.5 + s.speed*0.2 + save.level*100);
}

function recalcPlayerStats() {
    if(state.player) {
        const s = calcPlayerStats();
        state.player.maxHp = s.hp;
        state.player.hp = Math.min(state.player.hp, s.hp);
        state.player.maxMp = s.mp;
        state.player.mp = Math.min(state.player.mp, s.mp);
        state.player.def = s.def;
        state.player.dmg = s.dmg;
        state.player.speed = s.speed;
        state.player.atkCdBase = s.atkCd;
        state.player.power = calcPlayerPower();
        updateHUD();
    }
}

function xpNeeded(level) { return Math.round(100 * Math.pow(1.5, level-1)); }
function playerScaleFactor(level) { return 1 + (level-1)*0.05; }
function playerScaleDamage(dmg, level) { return dmg * playerScaleFactor(level); }
function phaseHpScale(phase) { return 1 + (phase-1)*0.2; }
function phaseDmgScale(phase) { return 1 + (phase-1)*0.15; }

/* ---------- SALVAR E CARREGAR ---------- */
function persist() {
    save.updatedAt = Date.now();
    localStorage.setItem(SAVE_VERSION + getPlayerUniqueId(), JSON.stringify(save));
    syncCloudSave(false); // Não força upload agora, apenas marca dirty
}

function loadUserSave(userId) {
    try {
        const raw = localStorage.getItem(SAVE_VERSION + userId);
        if(raw) return JSON.parse(raw);
    } catch(e) {}
    return null;
}

function getPlayerUniqueId() {
    if(window._playerIdCache) return window._playerIdCache;
    let id = localStorage.getItem('epicos_uid');
    if(!id) {
        id = 'u_' + Date.now() + '_' + Math.floor(Math.random()*10000);
        localStorage.setItem('epicos_uid', id);
    }
    window._playerIdCache = id;
    return id;
}

function normalizeSaveData(data) {
    const defaults = {
        gold:0, diamonds:0, gems:{white:0,green:0,yellow:0,red:0},
        attrGems:{}, equipment:{}, ownedSkins:['default'], equippedSkin:'default',
        ownedMounts:[], equippedMount:null, ownedWings:[], equippedWing:null,
        level:1, xp:0, power:0, cls:'archer', gender:'female',
        charName:'', playerName:'', muted:false, volume:0.7, hudOpacity:1,
        atkMode:'nearest', clanId:null, clanName:null, friends:[],
        bossCoins:0, towerFloor:1, dailyBoss:{kills:0,bestPct:0,lastDate:''},
        checkinDays:[], eventsClaimed:[], weeklyEventWeek:'',
        cloudSaveVersion:0, updatedAt:Date.now()
    };
    return { ...defaults, ...data };
}

function loadPreviousUser() {
    try {
        const lastUser = localStorage.getItem(LAST_USER_KEY);
        if(lastUser) {
            const accs = loadAccounts();
            if(accs[lastUser]) {
                save = normalizeSaveData(loadUserSave(lastUser));
                applySavedSettings();
                return true;
            }
        }
    } catch(e) {}
    return false;
}

function loadAccounts() {
    try {
        const raw = localStorage.getItem(ACCOUNTS_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch(e) { return {}; }
}

function saveAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function hashPassword(pass) {
    // Hash simples para demo (não use em produção real!)
    let h = 0;
    for(let i=0; i<pass.length; i++) {
        h = ((h << 5) - h) + pass.charCodeAt(i);
        h |= 0;
    }
    return h.toString(16);
}

function findAccountKey(user, passHash) {
    const accs = loadAccounts();
    for(const key in accs) {
        if(accs[key].user === user && accs[key].pass === passHash) return key;
    }
    return null;
}

function isCharNameTaken(name, excludeUserId) {
    const lower = name.toLowerCase().trim();
    const accs = loadAccounts();
    for(const uid in accs) {
        if(uid === excludeUserId) continue;
        const s = loadUserSave(uid);
        if(s && s.charName && s.charName.toLowerCase().trim() === lower) return true;
    }
    return false;
}

function applySavedSettings() {
    if(typeof Audio !== 'undefined') {
        if(Audio.setMuted) Audio.setMuted(!!save.muted);
        if(Audio.setVolume) Audio.setVolume(save.volume || 0.7);
    }
    if(typeof applyHudOpacity === 'function') {
        setTimeout(applyHudOpacity, 100);
    }
    if(typeof syncCfgPills === 'function') {
        syncCfgPills();
    }
}

/* ---------- SYNC CLOUD SAVE (STUB PARA ONLINE) ---------- */
async function syncCloudSave(forceUpload=false) {
    // Implementação básica: salva localmente primeiro
    persist();
    if(forceUpload && typeof fetchJsonTimeout === 'function') {
        try {
            await fetchJsonTimeout(PAYMENT_API_URL + '/online/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: getPlayerUniqueId(), save })
            }, 5000);
        } catch(e) { console.warn('Cloud save failed', e); }
    }
}

function loadCloudSave() {
    // Stub: retorna null ou tenta buscar
    return Promise.resolve(null);
}

// Fim da Parte 1
/* ============================================================
   COMBATE E HABILIDADES (CastAbility com Mago Atualizado)
   ============================================================ */

function getAbilityAimMeta(id) {
    switch(id) {
        // Guerreiro
        case 'bash': return { kind:'dash', range:240, radius:60, color:'#ffd54f' };
        case 'taunt': return { kind:'self', range:350, radius:350, color:'#ff5252' };
        case 'quake': return { kind:'self', range:250, radius:250, color:'#ff9800' };
        
        // Arqueira
        case 'multishot': return { kind:'cone', range:430, radius:50, color:'#69f0ae' };
        case 'trap': return { kind:'point', range:300, radius:100, color:'#ff8a65' };
        case 'rain': return { kind:'point', range:400, radius:180, color:'#69f0ae' };
        
        // MAGO (NOVAS SKILLS ESTILO ARQUEIRA MAS FOGO)
        case 'mshot': return { kind:'cone', range:340, radius:45, color:'#fb923c' }; // Tri-Fogo
        case 'mburn': return { kind:'self', range:160, radius:160, color:'#ef4444' }; // Queimadura
        case 'mrain': return { kind:'point', range:400, radius:150, color:'#fbbf24' }; // Chuva Meteórica
        
        // Legado Mago (mantido para compatibilidade se necessário)
        case 'mfire': return { kind:'point', range:420, radius:145, color:'#ff6d00' };
        case 'mnova': return { kind:'self', range:220, radius:220, color:'#40c4ff' };
        case 'mmeteor': return { kind:'point', range:400, radius:200, color:'#f59e0b' };
        
        default: return { kind:'none' };
    }
}

function castAbility(entity, id, targetEnemy, aimOverride) {
    if(!entity || entity.hp <= 0) return false;
    if((state.mode === 'brawl' || state.mode === 'duel') && !entity.isPlayer) return false; // Só jogador controla skills em PvP
    if(entity.stun > 0) return false;
    
    const ab = CLASSES[entity.cls].abilities.find(a => a.id === id);
    if(!ab) return false;
    if((entity.cooldowns[id] || 0) > 0) return false;
    if(entity.mp < ab.mp) { toast('Mana insuficiente!', '#ff5252'); return false; }
    
    entity.mp -= ab.mp;
    entity.cooldowns[id] = ab.cd;
    entity.atkAnim = 0.34;
    Audio.sfx.cast();
    
    const hasAim = aimOverride && typeof aimOverride.x === 'number';
    const t = hasAim ? null : (targetEnemy || nearestEnemy(entity, entity.range * 1.2));
    const ang = hasAim ? Math.atan2(aimOverride.y - entity.y, aimOverride.x - entity.x) : (t ? Math.atan2(t.y - entity.y, t.x - entity.x) : entity.facing);
    const aimDistRatio = hasAim ? Math.min(1, dist(entity, aimOverride) / (getAbilityAimMeta(id).range || 300)) : 1;
    
    if(entity.isPlayer && state.mode === 'duel') {
        state.duelOutActions.push({ type: 'skill', skillId: id, x: entity.x, y: entity.y, ang: ang });
        if(typeof flushDuelSync === 'function') flushDuelSync();
    }
    
    if(hasAim || t) entity.facing = ang;
    
    const use3D = (entity === state.player && archer3d.ready && !archer3d.failed && save.cls === entity.cls);

    switch(id) {
        // ==========================================
        // GUERREIRO (Tank)
        // ==========================================
        case 'bash': {
            const dashDist = hasAim ? Math.round(90 + 150 * aimDistRatio) : (t ? Math.max(0, Math.min(240, dist(entity, t) - 40)) : 160);
            const rawNx = entity.x + Math.cos(ang) * dashDist, rawNy = entity.y + Math.sin(ang) * dashDist;
            const clampedB = clampToMap(rawNx, rawNy, entity.r || 20);
            const nx = clampedB.x, ny = clampedB.y;
            
            if(state.ghosts){
                for(let gi = 1; gi <= 3; gi++){
                    const gf = gi / 4;
                    state.ghosts.push({ x: entity.x + (nx - entity.x)*gf, y: entity.y + (ny - entity.y)*gf, facing: ang, walkAnim: entity.walkAnim, life: 0.24 - gi*0.04, maxLife: 0.24, cls: entity.cls, skinKey: save.equippedSkin });
                }
            }
            
            state.enemies.forEach(e => { 
                if(!isHostileToPlayer(e)) return; 
                if(pointToSegmentDist(e, entity.x, entity.y, nx, ny) < 55 + e.r){ 
                    dealDamage(e, entity.dmg * 2.2); 
                    e.stun = 0.9; 
                } 
            });
            
            state.fx.push({type:'dash', from:{x:entity.x, y:entity.y}, to:{x:nx, y:ny}, life:0.4, maxLife:0.4, color:'#ffd54f'});
            entity.x = nx; entity.y = ny; entity.buffs.shield = 3;
            state.fx.push({type:'slash', x:nx, y:ny, ang, life:0.45, maxLife:0.45, color:'#ffd54f', radius:75});
            state.fx.push({type:'ring', x:nx, y:ny, life:0.45, maxLife:0.45, radius:95, color:'#ffab40'});
            particle(entity.x, entity.y, '#ffe082', 28, 240, 0.65);
            state.camera.shake = Math.max(state.camera.shake, 10);
            break;
        }
        
        case 'taunt': {
            state.enemies.forEach(e => { 
                if(isHostileToPlayer(e) && dist(e, entity) < 350) e.slow = 3; 
            });
            state.fx.push({type:'tauntWave', x:entity.x, y:entity.y, life:0.75, maxLife:0.75, radius:350, color:'#ff5252'});
            state.fx.push({type:'ring', x:entity.x, y:entity.y, life:0.55, maxLife:0.55, radius:240, color:'#ffd54f'});
            particle(entity.x, entity.y, '#ff5252', 36, 260, 0.7);
            break;
        }
        
        case 'quake': {
            state.fx.push({type:'quake', x:entity.x, y:entity.y, life:0.9, maxLife:0.9, radius:250, color:'#ff9800'});
            state.fx.push({type:'ring', x:entity.x, y:entity.y, life:0.65, maxLife:0.65, radius:250, color:'#ffd54f'});
            state.enemies.forEach(e => { 
                if(isHostileToPlayer(e) && dist(e, entity) < 250){ 
                    dealDamage(e, entity.dmg * 3.5); 
                    e.stun = 1.5; 
                } 
            });
            entity.buffs.shield = 4;
            particle(entity.x, entity.y, '#ffb84d', 55, 340, 0.95);
            particle(entity.x, entity.y, '#ff5722', 25, 220, 0.75);
            state.camera.shake = 22;
            break;
        }

        // ==========================================
        // ARQUEIRA (Ranged DPS)
        // ==========================================
        case 'multishot': {
            if (use3D) triggerArcher3DAttack(ang, true);
            for(let i = -2; i <= 2; i++){
                const a = ang + i * 0.15;
                const mPr = {x:entity.x, y:entity.y, vx:Math.cos(a)*820, vy:Math.sin(a)*820, r:7, dmg:entity.dmg*1.2, color:'#69f0ae', owner:entity, life:1.0, isArrow:true, ang:a, invisible: use3D};
                if (use3D) attach3DArrowToProjectile(mPr, true);
                state.projectiles.push(mPr);
            }
            if (!use3D) state.fx.push({type:'slash', x:entity.x, y:entity.y, ang, life:0.28, maxLife:0.28, color:'#b9f6ca', radius:52});
            Audio.sfx.shoot();
            break;
        }
        
        case 'trap': {
            const dTrap = hasAim ? (60 + 220 * aimDistRatio) : 200;
            const tx = t ? t.x : entity.x + Math.cos(ang) * dTrap;
            const ty = t ? t.y : entity.y + Math.sin(ang) * dTrap;
            state.fx.push({type:'trap', x:tx, y:ty, life:8, maxLife:8, radius:100, tickCd:0, dmg:entity.dmg*1.5, owner:entity});
            state.fx.push({type:'ring', x:tx, y:ty, life:0.45, maxLife:0.45, radius:100, color:'#ff8a65'});
            if (use3D) spawn3DTrapVFX(tx, ty);
            break;
        }
        
        case 'rain': {
            const dRain = hasAim ? (60 + 220 * aimDistRatio) : 200;
            const tx = t ? t.x : entity.x + Math.cos(ang) * dRain;
            const ty = t ? t.y : entity.y + Math.sin(ang) * dRain;
            state.fx.push({type:'rain', x:tx, y:ty, life:4, maxLife:4, radius:180, tickCd:0, dmg:entity.dmg*0.6, owner:entity});
            state.fx.push({type:'ring', x:tx, y:ty, life:0.6, maxLife:0.6, radius:180, color:'#69f0ae'});
            if (use3D) spawn3DRainVFX(tx, ty);
            break;
        }

        // ==========================================
        // MAGO (Fire Mage - Estilo Arqueira mas Fogo)
        // ==========================================
        
        // Habilidade 1: Tri-Fogo (Igual Multi-Tiro, mas bolas de fogo laranjas)
        case 'mshot': {
            let finalTarget = t; 
            if (!finalTarget && !hasAim) {
                finalTarget = nearestEnemy(entity, entity.range * 1.5);
            }
            if (!finalTarget && !hasAim) {
                toast('Sem alvos!', '#ffd54f');
                return false;
            }
            const shotAng = hasAim ? Math.atan2(aimOverride.y - entity.y, aimOverride.x - entity.x) : Math.atan2(finalTarget.y - entity.y, finalTarget.x - entity.x);
            const count = 3; 
            const spread = 0.25;
            for (let i = 0; i < count; i++) {
                const a = shotAng + (i - (count - 1) / 2) * spread;
                state.projectiles.push({
                    x: entity.x, y: entity.y,
                    vx: Math.cos(a) * 650,
                    vy: Math.sin(a) * 650,
                    r: 8,
                    dmg: entity.dmg * 0.75,
                    color: '#fb923c',
                    life: 1.2,
                    isFireball: true,
                    isSkill: true,
                    owner: entity,
                    ang: a
                });
                if (typeof attach3DFireballToProjectile === 'function') {
                     attach3DFireballToProjectile(state.projectiles[state.projectiles.length - 1]);
                }
            }
            Audio.sfx.shootMagic();
            break;
        }

        // Habilidade 2: Queimadura (Igual Armadilha, círculo de fogo no chão ao redor do mago)
        case 'mburn': {
            const radius = 160;
            const duration = 4.0;
            state.fx.push({
                type: 'burnZone',
                x: entity.x, 
                y: entity.y,
                radius: radius,
                life: duration,
                maxLife: duration,
                tickCd: 0,
                dmg: entity.dmg * 0.3,
                owner: entity,
                color: '#ef4444'
            });
            Audio.sfx.cast();
            particle(entity.x, entity.y, '#ff9800', 15, 100, 0.5);
            break;
        }

        // Ultimate: Chuva Meteórica (Igual Chuva Flechas, mas bolas de fogo caindo do céu)
        case 'mrain': {
            let tx, ty;
            if (hasAim) {
                tx = aimOverride.x;
                ty = aimOverride.y;
            } else {
                const enemiesInRange = state.enemies.filter(e => e.hp > 0 && dist(entity, e) < entity.range * 1.2);
                if (enemiesInRange.length === 0) {
                    toast('Sem alvos para Chuva!', '#ffd54f');
                    return false;
                }
                let sumX = 0, sumY = 0;
                enemiesInRange.forEach(e => { sumX += e.x; sumY += e.y; });
                tx = sumX / enemiesInRange.length;
                ty = sumY / enemiesInRange.length;
            }
            
            state.fx.push({ 
                type: 'meteorWarnArea', 
                x: tx, 
                y: ty, 
                radius: 150, 
                life: 1.5, 
                maxLife: 1.5, 
                hit: false 
            });
            
            Audio.sfx.shootMagic();

            let meteorCount = 0;
            const totalMeteors = 8; 
            
            const interval = setInterval(() => {
                if (meteorCount >= totalMeteors || !state.gameStarted) {
                    clearInterval(interval);
                    return;
                }
                
                const offsetX = rand(-100, 100);
                const offsetY = rand(-100, 100);
                
                state.projectiles.push({
                     x: tx + offsetX, 
                     y: ty + offsetY - 400,
                     vx: 0, 
                     vy: 1200,
                     r: 14,
                     dmg: entity.dmg * 1.8,
                     color: '#ef4444', 
                     life: 0.4,
                     isMeteorImpact: true,
                     impactRadius: 60,
                     owner: entity
                });
                
                meteorCount++;
                Audio.sfx.hit();
            }, 150); 
            
            break;
        }

        // Habilidades Antigas do Mago (Legado)
        case 'fireball': {
            state.projectiles.push({x:entity.x, y:entity.y, vx:Math.cos(ang)*620, vy:Math.sin(ang)*620, r:12, dmg:entity.dmg*1.6, color:'#ff6d00', owner:entity, life:1.5, explodeRadius:135, isFireball:true, ang});
            Audio.sfx.shootMagic();
            break;
        }
        case 'nova': {
            state.fx.push({type:'nova', x:entity.x, y:entity.y, life:0.85, maxLife:0.85, radius:210, color:'#40c4ff'});
            state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, entity) < 210){ e.slow = 3; dealDamage(e, entity.dmg * 0.8); } });
            particle(entity.x, entity.y, '#80d8ff', 48, 280, 0.85);
            break;
        }
        case 'meteor': {
            const dMet = hasAim ? (70 + 250 * aimDistRatio) : 250;
            const tx = t ? t.x : entity.x + Math.cos(ang) * dMet;
            const ty = t ? t.y : entity.y + Math.sin(ang) * dMet;
            state.fx.push({type:'meteor', x:tx, y:ty, life:0.9, maxLife:0.9, dmg:entity.dmg*4.5, radius:185, hit:false, owner:entity});
            break;
        }
        case 'mfire': {
            const dFire = hasAim ? (90 + 330 * aimDistRatio) : (t ? Math.min(420, dist(entity, t)) : 220);
            const tx = t ? t.x : entity.x + Math.cos(ang) * dFire;
            const ty = t ? t.y : entity.y + Math.sin(ang) * dFire;
            if (use3D && typeof triggerArcher3DAttack === 'function') triggerArcher3DAttack(ang, true);
            if (archer3d.ready && !archer3d.failed) spawnSimple3DCirclePulse(tx, ty, 0xff8c00, 2.2, 0.38);
            state.enemies.forEach(e => {
                if(isHostileToPlayer(e) && dist(e, {x:tx, y:ty}) <= 145){
                    dealDamage(e, entity.dmg * 2.5);
                }
            });
            break;
        }
        case 'mnova': {
            if (use3D && typeof triggerArcher3DAttack === 'function') triggerArcher3DAttack(ang, false);
            if (archer3d.ready && !archer3d.failed) spawnSimple3DCirclePulse(entity.x, entity.y, 0x38bdf8, 3.2, 0.48);
            state.enemies.forEach(e => {
                if(isHostileToPlayer(e) && dist(e, entity) <= 220){
                    dealDamage(e, entity.dmg * 1.9);
                    e.slow = Math.max(e.slow || 0, 2.5);
                }
            });
            break;
        }
        case 'mmeteor': {
            const dMet = hasAim ? (80 + 320 * aimDistRatio) : (t ? Math.min(400, dist(entity, t)) : 200);
            const tx = t ? t.x : entity.x + Math.cos(ang) * dMet;
            const ty = t ? t.y : entity.y + Math.sin(ang) * dMet;
            if (use3D && typeof triggerArcher3DAttack === 'function') triggerArcher3DAttack(ang, true);
            if (archer3d.ready && !archer3d.failed) spawnSimple3DCirclePulse(tx, ty, 0xf59e0b, 3.0, 0.46);
            state.enemies.forEach(e => {
                if(isHostileToPlayer(e) && dist(e, {x:tx, y:ty}) <= 200){
                    dealDamage(e, entity.dmg * 6.2);
                    e.stun = Math.max(e.stun || 0, 1.2);
                }
            });
            break;
        }

        // ==========================================
        // GUERREIRO ULTIMATE (Wult)
        // ==========================================
        case 'wshield': {
            entity.buffs.warriorShield = 3;
            entity.buffs.shield = 3;
            entity.slow = 0;
            entity.stun = 0;
            floatText(entity.x, entity.y - 34, '🛡️ ESCUDO REAL (3s)', '#fde047');
            spawnSkillVFX3D('wshield', entity.x, entity.y, 0, 3.0, 0.95, entity);
            break;
        }
        case 'wpull': {
            let pulled = 0;
            state.enemies.forEach(e => {
                if(!isHostileToPlayer(e)) return;
                if(dist(e, entity) <= 460){
                    const destX = entity.x + Math.cos(ang) * 68 + rand(-22, 22);
                    const destY = entity.y + Math.sin(ang) * 68 + rand(-22, 22);
                    const clampedP = clampToMap(destX, destY, e.r || 18);
                    state.fx.push({type:'dash', from:{x:e.x, y:e.y}, to:{x:clampedP.x, y:clampedP.y}, life:0.26, maxLife:0.26, color:'#38bdf8'});
                    e.x = clampedP.x;
                    e.y = clampedP.y;
                    e.stun = Math.max(e.stun || 0, 0.55);
                    dealDamage(e, entity.dmg * 1.15);
                    pulled++;
                }
            });
            spawnSkillVFX3D('wpull', entity.x, entity.y, ang, 0.65, 1.9);
            if(pulled > 0) floatText(entity.x, entity.y - 34, '🧲 ATRAÇÃO!', '#38bdf8');
            break;
        }
        case 'wult': {
            const dUlt = hasAim ? (60 + 180 * aimDistRatio) : (t ? Math.min(240, dist(entity, t)) : 130);
            const tx = t ? t.x : entity.x + Math.cos(ang) * dUlt;
            const ty = t ? t.y : entity.y + Math.sin(ang) * dUlt;
            if (use3D && typeof triggerArcher3DAttack === 'function') triggerArcher3DAttack(ang, true);
            state.fx.push({type:'wultSword', x:tx, y:ty, life:0.95, maxLife:0.95, dmg:entity.dmg*6.8, radius:195, hit:false, owner:entity});
            if (archer3d.ready && !archer3d.failed) spawn3DFallingSwordVFX(tx, ty);
            break;
        }
        
        default:
            break;
    }
    
    return true;
}

function tryBasicAttack() {
    if(!state.player || state.player.hp <= 0 || state.player.stun > 0) return;
    if(state.player.atkTimer > 0) return;
    
    const atkCd = state.player.atkCdBase || 0.35;
    state.player.atkTimer = atkCd;
    state.player.atkAnim = 0.25;
    
    if(save.cls === 'archer') {
        Audio.sfx.shoot();
        if(archer3d.ready && !archer3d.failed) triggerArcher3DAttack(state.player.facing, false);
        const pr = {
            x: state.player.x, y: state.player.y,
            vx: Math.cos(state.player.facing) * 900,
            vy: Math.sin(state.player.facing) * 900,
            r: 5, dmg: state.player.dmg, color: '#fff', owner: state.player, life: 0.8, isArrow: true, ang: state.player.facing
        };
        if(archer3d.ready && !archer3d.failed) attach3DArrowToProjectile(pr, false);
        state.projectiles.push(pr);
    } else if(save.cls === 'mage') {
        Audio.sfx.shootMagic();
        if(archer3d.ready && !archer3d.failed) triggerArcher3DAttack(state.player.facing, false);
        state.projectiles.push({
            x: state.player.x, y: state.player.y,
            vx: Math.cos(state.player.facing) * 700,
            vy: Math.sin(state.player.facing) * 700,
            r: 8, dmg: state.player.dmg * 1.2, color: '#ff6d00', owner: state.player, life: 1.0, isFireball: true, ang: state.player.facing
        });
    } else { // Tank/Guerreiro
        Audio.sfx.hit();
        if(archer3d.ready && !archer3d.failed) triggerArcher3DAttack(state.player.facing, false);
        state.enemies.forEach(e => {
            if(isHostileToPlayer(e) && dist(e, state.player) < 120 + e.r) {
                dealDamage(e, state.player.dmg * 1.5);
                e.knockback = { dx: Math.cos(state.player.facing) * 100, dy: Math.sin(state.player.facing) * 100, life: 0.2 };
            }
        });
        state.fx.push({type:'slash', x:state.player.x, y:state.player.y, ang:state.player.facing, life:0.2, maxLife:0.2, color:'#ffd54f', radius:60});
    }
}

function tryDash() {
    if(!state.player || state.player.hp <= 0 || state.player.stun > 0) return;
    if(state.player.dashCd > 0) return;
    
    state.player.dashCd = DASH_CD;
    state.player.dashing = DASH_DUR;
    Audio.sfx.dash();
    
    if(archer3d.ready && !archer3d.failed) triggerArcher3DAttack(state.player.facing, true); // Animação de dash
    
    state.fx.push({type:'dashTrail', x:state.player.x, y:state.player.y, ang:state.player.facing, life:0.3, maxLife:0.3, color:'#38bdf8'});
}

function applyDefense(dmg, def) {
    return Math.max(1, dmg * (1 - Math.min(def / (def + 50), 0.8)));
}

function dealDamage(target, amount, killer) {
    if(target.hp <= 0) return;
    if(target.dashing > 0) return;
    if(target.buffs && target.buffs.warriorShield > 0) {
        const nowMs = performance.now();
        if(!target._lastImmuneFloat || nowMs - target._lastImmuneFloat > 450) {
            target._lastImmuneFloat = nowMs;
            floatText(target.x, target.y - 28, '🛡️ IMUNE', '#fde047');
        }
        return;
    }
    
    const actual = applyDefense(amount, target.def || 0);
    target.hp -= actual;
    target.hitFlash = 0.1;
    
    if(target.isPlayer) {
        Audio.sfx.playerHurt();
        damageNum(target.x, target.y - 30, Math.round(actual), '#ff4444');
        if(target.hp <= 0) playerDeath();
    } else {
        Audio.sfx.hit();
        damageNum(target.x + rand(-10,10), target.y - 30, Math.round(actual), '#fff');
        particle(target.x, target.y, target.color || '#fff', 5, 100, 0.4);
        if(target.hp <= 0) killEntity(target, killer);
    }
}

function isHostileToPlayer(e) {
    if(state.mode === 'campaign' || state.mode === 'tower' || state.mode === 'dailyBoss' || state.mode === 'dungeon') {
        return !e.isPlayer && !e.isAlly;
    }
    if(state.mode === 'duel') {
        return e !== state.player && !e.isPlayer; // No duelo, só o rival é hostil
    }
    if(state.mode === 'arena3v3' || state.mode === 'brawl') {
        return e.team !== state.player.team;
    }
    return !e.isPlayer;
}

function nearestEnemy(source, maxRange) {
    let best = null, minD = Infinity;
    for(const e of state.enemies) {
        if(e.hp <= 0 || !isHostileToPlayer(e)) continue;
        const d = dist(source, e);
        if(d < minD && d <= (maxRange || source.range)) {
            minD = d; best = e;
        }
    }
    return best;
}

function pointToSegmentDist(p, x1, y1, x2, y2) {
    const dx = x2-x1, dy = y2-y1, len2 = dx*dx + dy*dy;
    if(len2 === 0) return Math.hypot(p.x-x1, p.y-y1);
    let t = ((p.x-x1)*dx + (p.y-y1)*dy) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (x1+t*dx), p.y - (y1+t*dy));
}

function clampToMap(x, y, r) {
    r = r || 0;
    return { 
        x: Math.max(MAP_BOUNDS.minX + r, Math.min(MAP_BOUNDS.maxX - r, x)), 
        y: Math.max(MAP_BOUNDS.minY + r, Math.min(MAP_BOUNDS.maxY - r, y)) 
    };
}

/* ============================================================
   UPDATE PRINCIPAL DO JOGO (Game Loop Core)
   ============================================================ */

function update(dt) {
    if(!state.gameStarted || state.gameOver) return;
    
    state.time += dt;
    
    // Atualiza Jogador
    if(state.player) {
        updatePlayer(dt);
    }
    
    // Atualiza Inimigos
    for(let i = state.enemies.length - 1; i >= 0; i--) {
        updateEnemy(state.enemies[i], dt);
        if(state.enemies[i].hp <= 0) {
            state.enemies.splice(i, 1);
        }
    }
    
    // Atualiza Projéteis Aliados
    for(let i = state.projectiles.length - 1; i >= 0; i--) {
        const pr = state.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        
        // Colisão com Inimigos
        for(const e of state.enemies) {
            if(e.hp <= 0 || !isHostileToPlayer(e)) continue;
            if(dist(pr, e) < (e.r || 20) + (pr.r || 5)) {
                if(pr.isArrow || pr.isFireball || pr.isMeteorImpact) {
                    dealDamage(e, pr.dmg, pr.owner);
                    
                    // Explosão de Fireball/Meteor
                    if(pr.isFireball && pr.explodeRadius) {
                        for(const e2 of state.enemies) {
                            if(e2.hp > 0 && !e2.isDungeonAlly && e2 !== e && dist(pr, e2) < pr.explodeRadius) {
                                dealDamage(e2, pr.dmg * 0.6, pr.owner);
                            }
                        }
                        particle(pr.x, pr.y, '#ff9800', 15, 150, 0.5);
                    }
                    
                    if(pr.isMeteorImpact) {
                         // Tratamento especial já feito na remoção (ver Parte 3 ou próximo passo)
                    }
                } else {
                    dealDamage(e, pr.dmg, pr.owner);
                }
                
                if(!pr.isPiercing) {
                    removeProjectile3DMesh(pr);
                    state.projectiles.splice(i, 1);
                    break;
                }
            }
        }
        
        // Remove se saiu do mapa ou vida acabou
        if(pr.life <= 0 || pr.x < MAP_BOUNDS.minX - 100 || pr.x > MAP_BOUNDS.maxX + 100 || pr.y < MAP_bounds.minY - 100 || pr.y > MAP_BOUNDS.maxY + 100) {
             removeProjectile3DMesh(pr);
             state.projectiles.splice(i, 1);
        }
    }
    
    // Atualiza Projéteis Inimigos
    for(let i = state.enemyProjectiles.length - 1; i >= 0; i--) {
        const pr = state.enemyProjectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        
        // Homing Turn Rate (Chefes)
        if(pr.homingTurnRate && pr.homingLife > 0) {
            pr.homingLife -= dt;
            const curAng = Math.atan2(pr.vy, pr.vx);
            const spd = Math.hypot(pr.vx, pr.vy);
            const targetAng = Math.atan2(state.player.y - pr.y, state.player.x - pr.x);
            let diff = targetAng - curAng;
            while(diff > Math.PI) diff -= Math.PI * 2;
            while(diff < -Math.PI) diff += Math.PI * 2;
            const maxTurn = pr.homingTurnRate * dt;
            const newAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
            pr.vx = Math.cos(newAng) * spd;
            pr.vy = Math.sin(newAng) * spd;
        }
        
        // Colisão com Jogador
        if(state.player && state.player.hp > 0 && dist(pr, state.player) < state.player.r + pr.r && state.player.dashing <= 0) {
            if(isWarriorImmune(state.player)) {
                floatWarriorImmune(state.player);
                state.enemyProjectiles.splice(i, 1);
                continue;
            }
            const actual = pr.isTowerBossProj ? calcTowerBossHitDmg(pr.dmg, state.player, pr.towerFloor, pr.hpPct || 0.12) : applyDefense(pr.dmg, state.player.def);
            state.player.hp -= actual;
            state.player.hitFlash = 0.15;
            Audio.sfx.playerHurt();
            damageNum(state.player.x, state.player.y - 30, Math.round(actual), '#ff4444');
            particle(pr.x, pr.y, pr.color, 15, 180, 0.5);
            state.enemyProjectiles.splice(i, 1);
            if(state.player.hp <= 0) playerDeath();
            continue;
        }
        
        if(pr.life <= 0) {
            state.enemyProjectiles.splice(i, 1);
        }
    }
    
    // Atualiza FX (Efeitos Visuais e Queimaduras)
    for(let i = state.fx.length - 1; i >= 0; i--) {
        const fx = state.fx[i];
        fx.life -= dt;
        
        // Lógica de Dano Contínuo para BurnZone e Rain
        if(fx.type === 'burnZone' || fx.type === 'rain') {
            fx.tickCd -= dt;
            if(fx.tickCd <= 0) {
                fx.tickCd = 0.5;
                state.enemies.forEach(e => {
                    if(isHostileToPlayer(e) && dist(e, fx) < fx.radius) {
                        dealDamage(e, fx.dmg, fx.owner);
                        particle(e.x, e.y, '#ffcc80', 1, 30, 0.2);
                    }
                });
            }
        }
        
        // Lógica de Impacto para Meteoros (Chuva Meteórica)
        if(fx.type === 'meteorWarnArea') {
             // Apenas visual, o dano vem dos projéteis isMeteorImpact
        }
        
        if(fx.life <= 0) {
            state.fx.splice(i, 1);
        }
    }
    
    // Atualiza Partículas
    for(let i = state.particles.length - 1; i >= 0; i--) {
        const pa = state.particles[i];
        pa.x += pa.vx * dt;
        pa.y += pa.vy * dt;
        pa.vx *= 0.95;
        pa.vy *= 0.95;
        pa.life -= dt;
        if(pa.life <= 0) state.particles.splice(i, 1);
    }
    
    // Atualiza Números de Dano Flutuantes
    for(let i = state.damageNums.length - 1; i >= 0; i--) {
        const d = state.damageNums[i];
        d.y += d.vy * dt;
        d.vy *= 0.95;
        d.life -= dt;
        if(d.life <= 0) state.damageNums.splice(i, 1);
    }
    
    // Atualiza Textos Flutuantes
    for(let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if(ft.life <= 0) state.floatingTexts.splice(i, 1);
    }
    
    // Atualiza Câmera
    if(state.player) {
        state.camera.x = state.player.x;
        state.camera.y = state.player.y;
    }
    if(state.camera.shake > 0) {
        state.camera.shake -= dt * 40;
        if(state.camera.shake < 0) state.camera.shake = 0;
    }
    
    // Cooldowns do Jogador
    if(state.player) {
        Object.keys(state.player.cooldowns).forEach(k => {
            if(state.player.cooldowns[k] > 0) state.player.cooldowns[k] -= dt;
        });
        if(state.player.atkTimer > 0) state.player.atkTimer -= dt;
        if(state.player.dashCd > 0) state.player.dashCd -= dt;
        if(state.player.dashing > 0) state.player.dashing -= dt;
        if(state.player.stun > 0) state.player.stun -= dt;
        if(state.player.slow > 0) state.player.slow -= dt;
        if(state.player.hitFlash > 0) state.player.hitFlash -= dt;
        
        // Regeneração de Mana lenta
        if(state.player.mp < state.player.maxMp) {
            state.player.mp += dt * 2; // 2 MP por segundo
        }
    }
}

function updatePlayer(dt) {
    const p = state.player;
    if(!p) return;
    
    // Movimento via Joystick
    let mvX = 0, mvY = 0;
    if(state.input.joy.x !== 0 || state.input.joy.y !== 0) {
        const mag = Math.hypot(state.input.joy.x, state.input.joy.y);
        if(mag > 0.1) {
            mvX = (state.input.joy.x / mag) * p.speed;
            mvY = (state.input.joy.y / mag) * p.speed;
            p.facing = Math.atan2(mvY, mvX);
            p.walkAnim += dt * 10;
        }
    }
    
    // Aplicar Slow
    const speedMult = p.slow > 0 ? 0.5 : 1;
    
    // Dash Override
    if(p.dashing > 0) {
        mvX = Math.cos(p.facing) * p.speed * 3;
        mvY = Math.sin(p.facing) * p.speed * 3;
    }
    
    p.x += mvX * speedMult * dt;
    p.y += mvY * speedMult * dt;
    
    // Clamp Map Bounds
    const clamped = clampToMap(p.x, p.y, p.r);
    p.x = clamped.x;
    p.y = clamped.y;
}

function updateEnemy(e, dt) {
    if(e.hp <= 0) return;
    
    // Knockback
    if(e.knockback && e.knockback.life > 0) {
        e.x += e.knockback.dx * dt;
        e.y += e.knockback.dy * dt;
        e.knockback.life -= dt;
        if(e.knockback.life <= 0) e.knockback = null;
    }
    
    // Stun
    if(e.stun > 0) {
        e.stun -= dt;
        return; // Não se move se está atordoado
    }
    
    // AI Básica: Persegue o Jogador
    if(!state.player || state.player.hp <= 0) return;
    
    const d = dist(e, state.player);
    const prefDist = e.ranged ? 255 : 64;
    
    let mvX = 0, mvY = 0;
    
    if(d > prefDist) {
        const dx = state.player.x - e.x, dy = state.player.y - e.y;
        const dd = Math.hypot(dx, dy);
        mvX = (dx / dd) * e.speed;
        mvY = (dy / dd) * e.speed;
        e.facing = Math.atan2(dy, dx);
        e.walkAnim += dt * 10;
    } else if(d < prefDist - 80) {
        const dx = state.player.x - e.x, dy = state.player.y - e.y;
        const dd = Math.hypot(dx, dy);
        mvX = -(dx / dd) * e.speed * 0.7;
        mvY = -(dy / dd) * e.speed * 0.7;
        e.facing = Math.atan2(dy, dx);
        e.walkAnim += dt * 10;
    } else {
        e.facing = Math.atan2(state.player.y - e.y, state.player.x - e.x);
        // Strafe lateral para inimigos corpo-a-corpo
        if(state.mode === 'campaign') {
            const strafeDir = ((e.x + e.y) % 2 > 1 ? 1 : -1) * Math.sin((state.time || 0) * 1.4 + (e.r || 18));
            const perp = e.facing + Math.PI * 0.5;
            mvX += Math.cos(perp) * e.speed * 0.55 * strafeDir;
            mvY += Math.sin(perp) * e.speed * 0.55 * strafeDir;
        }
    }
    
    // Separation (Evitar empilhar)
    if(state.enemies.length < 50) {
        const rr = (e.r * 2) ** 2;
        for(let i=0; i<state.enemies.length; i++) {
            const o = state.enemies[i];
            if(o === e || o.hp <= 0) continue;
            const dx = o.x - e.x, dy = o.y - e.y;
            if(dx*dx + dy*dy < rr && (dx !== 0 || dy !== 0)) {
                const a = Math.atan2(dy, dx);
                e.x -= Math.cos(a) * 40 * dt;
                e.y -= Math.sin(a) * 40 * dt;
            }
        }
    }
    
    e.x += mvX * dt;
    e.y += mvY * dt;
    
    // Clamp Map
    const clamped = clampToMap(e.x, e.y, e.r);
    e.x = clamped.x;
    e.y = clamped.y;
    
    // Ataque Corpo-a-Corpo
    if(!e.ranged && d < 64 + e.r) {
        if(!e.atkCd || e.atkCd <= 0) {
            e.atkCd = 1.0; // 1 segundo entre ataques
            if(state.player.dashing <= 0 && !isWarriorImmune(state.player)) {
                dealDamage(state.player, e.dmg, e);
            }
        }
    } else if(e.ranged) {
        // Ataque à Distância (Inimigos Mages/Archers)
        if(!e.atkCd || e.atkCd <= 0) {
            e.atkCd = 2.5;
            const ang = Math.atan2(state.player.y - e.y, state.player.x - e.x);
            state.enemyProjectiles.push({
                x: e.x, y: e.y,
                vx: Math.cos(ang) * 400,
                vy: Math.sin(ang) * 400,
                r: 6, dmg: e.dmg * 0.8, color: e.projColor || '#ff5252', life: 2.0, isFire: e.type === 'mageE'
            });
        }
    }
    
    if(e.atkCd > 0) e.atkCd -= dt;
    if(e.slow > 0) e.slow -= dt;
    if(e.hitFlash > 0) e.hitFlash -= dt;
}

function createEnemy(type, x, y, phase) {
    const base = ENEMY_TYPES[type] || ENEMY_TYPES.orc;
    const hpScale = phaseHpScale(phase);
    const dmgScale = phaseDmgScale(phase);
    
    const e = {
        x, y,
        hp: Math.round(base.hp * hpScale),
        maxHp: Math.round(base.hp * hpScale),
        dmg: Math.round(base.dmg * dmgScale),
        speed: base.speed,
        r: base.r,
        color: base.color,
        body: base.body,
        accent: base.accent,
        type: type,
        facing: 0,
        walkAnim: 0,
        stun: 0,
        slow: 0,
        hitFlash: 0,
        atkCd: 0,
        ranged: (type === 'archer' || type === 'mageE' || type === 'boss'),
        projSpeed: 300,
        projColor: type === 'boss' ? '#ff1744' : '#ff5252',
        isBoss: type === 'boss',
        knockback: null
    };
    return e;
}

function killEntity(e, killer) {
    if(e.hp > 0) e.hp = 0;
    particle(e.x, e.y, e.color, 20, 150, 0.6);
    Audio.sfx.enemyDeath();
    
    // Drop de Gems/Ouro
    if(state.mode === 'campaign' || state.mode === 'tower') {
        const goldDrop = Math.round(rand(1, 5) * (1 + state.phase * 0.1));
        save.gold += goldDrop;
        addGems({ white: Math.random() < 0.3 ? 1 : 0, green: Math.random() < 0.1 ? 1 : 0 });
        persist();
    }
}

function playerDeath() {
    if(state.gameOver) return;
    state.gameOver = true;
    Audio.sfx.gameOver();
    showWave('VOCÊ MORREU!');
    
    setTimeout(() => {
        document.getElementById('gameOverModal').classList.add('show');
    }, 1000);
}

function respawnInPhase() {
    if(!state.player) return;
    state.gameOver = false;
    state.player.hp = state.player.maxHp;
    state.player.mp = state.player.maxMp;
    state.player.stun = 0;
    state.player.slow = 0;
    state.player.x = state.camera.x;
    state.player.y = state.camera.y;
    document.getElementById('gameOverModal').classList.remove('show');
}

// Fim da Parte 2
/* ============================================================
   RENDERIZAÇÃO CANVAS 2D (DRAW WORLD & FX)
   Inclui os novos efeitos visuais do Mago (Queimadura e Chuva Meteórica)
   ============================================================ */

function render() {
    if(!state.gameStarted || !state.player) return;
    
    const cv = document.getElementById('c');
    if(!cv) return;
    const ctx = cv.getContext('2d');
    
    // Limpa tela
    ctx.fillStyle = '#0d1a0d';
    ctx.fillRect(0, 0, cv.width, cv.height);
    
    // Aplica câmera com shake
    ctx.save();
    const shakeX = state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0;
    const shakeY = state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0;
    ctx.translate(cv.width/2 - state.camera.x + shakeX, cv.height/2 - state.camera.y + shakeY);
    
    drawWorld(ctx);
    drawFX(ctx);
    drawEntities(ctx);
    drawProjectiles(ctx);
    drawParticles(ctx);
    drawDamageNums(ctx);
    drawFloatingTexts(ctx);
    
    ctx.restore();
}

function drawWorld(ctx) {
    // Chão simples ou textura procedural
    const gridSize = 100;
    ctx.strokeStyle = 'rgba(139, 212, 139, 0.1)';
    ctx.lineWidth = 1;
    
    const startX = Math.floor((state.camera.x - ctx.canvas.width/2) / gridSize) * gridSize;
    const startY = Math.floor((state.camera.y - ctx.canvas.height/2) / gridSize) * gridSize;
    const endX = startX + ctx.canvas.width + gridSize*2;
    const endY = startY + ctx.canvas.height + gridSize*2;
    
    for(let x = startX; x <= endX; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, startY);
        ctx.lineTo(x, endY);
        ctx.stroke();
    }
    for(let y = startY; y <= endY; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(startX, y);
        ctx.lineTo(endX, y);
        ctx.stroke();
    }
}

function drawEntities(ctx) {
    // Desenha Jogador
    if(state.player && state.player.hp > 0) {
        drawPlayerEntity(ctx, state.player);
    }
    
    // Desenha Inimigos
    for(const e of state.enemies) {
        if(e.hp > 0) drawEnemy(ctx, e);
    }
}

function drawPlayerEntity(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.facing);
    
    // Corpo base
    ctx.fillStyle = p.hitFlash > 0 ? '#fff' : getPlayerColor(p.cls);
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI*2);
    ctx.fill();
    
    // Direção (setinha)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(p.r, 0);
    ctx.lineTo(p.r-8, -4);
    ctx.lineTo(p.r-8, 4);
    ctx.fill();
    
    ctx.restore();
    
    // Barra de vida acima da cabeça
    drawHealthBar(ctx, p.x, p.y - p.r - 15, p.hp, p.maxHp, '#4caf50');
}

function drawEnemy(ctx, e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    
    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, e.r*0.8, e.r*0.8, e.r*0.3, 0, 0, Math.PI*2);
    ctx.fill();
    
    // Corpo
    ctx.fillStyle = e.hitFlash > 0 ? '#fff' : e.body || e.color;
    ctx.beginPath();
    ctx.arc(0, 0, e.r, 0, Math.PI*2);
    ctx.fill();
    
    // Detalhes (olhos/accent)
    ctx.fillStyle = e.accent || '#fff';
    ctx.beginPath();
    ctx.arc(-e.r*0.3, -e.r*0.2, e.r*0.15, 0, Math.PI*2);
    ctx.arc(e.r*0.3, -e.r*0.2, e.r*0.15, 0, Math.PI*2);
    ctx.fill();
    
    ctx.restore();
    
    // Barra de vida
    if(e.hp < e.maxHp) {
        drawHealthBar(ctx, e.x, e.y - e.r - 10, e.hp, e.maxHp, '#f44336');
    }
}

function drawHealthBar(ctx, x, y, hp, maxHp, color) {
    const w = 40, h = 5;
    const pct = Math.max(0, hp / maxHp);
    
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x-w/2, y-h/2, w, h);
    
    ctx.fillStyle = color;
    ctx.fillRect(x-w/2, y-h/2, w*pct, h);
    
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x-w/2, y-h/2, w, h);
}

function drawProjectiles(ctx) {
    // Projéteis Aliados
    for(const pr of state.projectiles) {
        if(pr.invisible) continue; // Não desenha se estiver usando 3D
        
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.ang || Math.atan2(pr.vy, pr.vx));
        
        // Rastro/Brilho
        ctx.shadowBlur = 10;
        ctx.shadowColor = pr.color;
        
        // Forma
        ctx.fillStyle = pr.color;
        if(pr.isArrow) {
            ctx.fillRect(-pr.r*2, -pr.r/2, pr.r*4, pr.r);
            ctx.beginPath();
            ctx.moveTo(pr.r*2, 0);
            ctx.lineTo(pr.r*3, -pr.r);
            ctx.lineTo(pr.r*3, pr.r);
            ctx.fill();
        } else if(pr.isFireball || pr.isMeteorImpact) {
            ctx.beginPath();
            ctx.arc(0, 0, pr.r, 0, Math.PI*2);
            ctx.fill();
            
            // Núcleo brilhante
            ctx.fillStyle = '#fff';
            ctx.globalAlpha = 0.6;
            ctx.beginPath();
            ctx.arc(0, 0, pr.r*0.5, 0, Math.PI*2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, pr.r, 0, Math.PI*2);
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    // Projéteis Inimigos
    for(const pr of state.enemyProjectiles) {
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(Math.atan2(pr.vy, pr.vx));
        
        ctx.shadowBlur = 8;
        ctx.shadowColor = pr.color || '#ff5252';
        ctx.fillStyle = pr.color || '#ff5252';
        ctx.beginPath();
        ctx.arc(0, 0, pr.r, 0, Math.PI*2);
        ctx.fill();
        
        ctx.restore();
    }
}

function drawFX(ctx) {
    for(const fx of state.fx) {
        ctx.save();
        
        // --- NOVO: DESENHO DA QUEIMADURA DO MAGO (MBURN) ---
        if (fx.type === 'burnZone') {
            const alpha = Math.min(1, fx.life / fx.maxLife);
            ctx.globalAlpha = alpha * 0.6;
            
            // Preenchimento laranja translúcido
            ctx.fillStyle = 'rgba(255, 100, 0, 0.3)';
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // Borda vermelha pulsante
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.stroke();
            
            // Faíscas internas aleatórias
            if (Math.random() < 0.2) {
                ctx.fillStyle = '#ffeb3b';
                ctx.beginPath();
                ctx.arc(fx.x + rand(-fx.radius*0.7, fx.radius*0.7), 
                        fx.y + rand(-fx.radius*0.7, fx.radius*0.7), 
                        2, 0, Math.PI*2);
                ctx.fill();
            }
        }
        
        // --- NOVO: DESENHO DO AVISO DE METEORO (MRAIN) ---
        else if (fx.type === 'meteorWarnArea') {
            const progress = 1 - (fx.life / fx.maxLife);
            const pulse = Math.sin(performance.now() * 0.015) * 0.3 + 0.7;
            
            ctx.globalAlpha = 0.4 + (progress * 0.4); // Fica mais forte perto de cair
            
            // Círculo externo tracejado (Alvo)
            ctx.strokeStyle = '#fbbf24'; // Amarelo/Dourado
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 5]);
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI * 2);
            ctx.stroke();
            
            // Preenchimento interno pulsando vermelho
            ctx.fillStyle = `rgba(239, 68, 68, ${0.1 + progress * 0.2})`;
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * pulse, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // --- EFEITOS EXISTENTES (RING, SLASH, TRAP, RAIN, DASH, etc.) ---
        else if (fx.type === 'ring') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.strokeStyle = fx.color || '#fff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * (1 - fx.life/fx.maxLife), 0, Math.PI*2);
            ctx.stroke();
        }
        else if (fx.type === 'slash') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.strokeStyle = fx.color || '#fff';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fx.x, fx.y);
            ctx.lineTo(fx.x + Math.cos(fx.ang)*fx.radius, fx.y + Math.sin(fx.ang)*fx.radius);
            ctx.stroke();
        }
        else if (fx.type === 'trap') {
            ctx.globalAlpha = Math.min(1, fx.life / 1.0); // Fade in/out rápido
            ctx.strokeStyle = '#ff8a65';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI*2);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // Ícone central
            ctx.fillStyle = '#ff8a65';
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚠️', fx.x, fx.y + 6);
        }
        else if (fx.type === 'rain') {
            ctx.globalAlpha = Math.min(1, fx.life / 0.5);
            ctx.strokeStyle = '#69f0ae';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius, 0, Math.PI*2);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // Gotas simuladas
            ctx.fillStyle = '#69f0ae';
            for(let i=0; i<5; i++) {
                const gx = fx.x + rand(-fx.radius, fx.radius);
                const gy = fx.y + rand(-fx.radius, fx.radius);
                ctx.fillRect(gx, gy, 2, 8);
            }
        }
        else if (fx.type === 'dash') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.strokeStyle = fx.color || '#38bdf8';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fx.from.x, fx.from.y);
            ctx.lineTo(fx.to.x, fx.to.y);
            ctx.stroke();
        }
        else if (fx.type === 'tauntWave') {
            ctx.globalAlpha = fx.life / fx.maxLife * 0.5;
            ctx.fillStyle = fx.color || '#ff5252';
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * (1 - fx.life/fx.maxLife), 0, Math.PI*2);
            ctx.fill();
        }
        else if (fx.type === 'quake') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.strokeStyle = fx.color || '#ff9800';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * (1 - fx.life/fx.maxLife), 0, Math.PI*2);
            ctx.stroke();
        }
        else if (fx.type === 'nova') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.fillStyle = fx.color || '#40c4ff';
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * (1 - fx.life/fx.maxLife), 0, Math.PI*2);
            ctx.fill();
        }
        else if (fx.type === 'meteor') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.fillStyle = fx.color || '#f59e0b';
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * (1 - fx.life/fx.maxLife), 0, Math.PI*2);
            ctx.fill();
        }
        else if (fx.type === 'meteorImpact') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.fillStyle = fx.color || '#ff5722';
            ctx.beginPath();
            ctx.arc(fx.x, fx.y, fx.radius * (1 - fx.life/fx.maxLife), 0, Math.PI*2);
            ctx.fill();
        }
        else if (fx.type === 'wultSword') {
             // Espada gigante caindo
             ctx.globalAlpha = fx.life / fx.maxLife;
             ctx.strokeStyle = '#fff';
             ctx.lineWidth = 6;
             ctx.beginPath();
             ctx.moveTo(fx.x, fx.y - 100);
             ctx.lineTo(fx.x, fx.y + 50);
             ctx.stroke();
             
             // Lâmina
             ctx.fillStyle = '#ffd700';
             ctx.beginPath();
             ctx.moveTo(fx.x - 15, fx.y + 50);
             ctx.lineTo(fx.x + 15, fx.y + 50);
             ctx.lineTo(fx.x, fx.y + 80);
             ctx.fill();
        }
        else if (fx.type === 'dmgNum') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.fillStyle = fx.color || '#fff';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(fx.text, fx.x, fx.y);
        }
        else if (fx.type === 'floatTxt') {
            ctx.globalAlpha = fx.life / fx.maxLife;
            ctx.fillStyle = fx.color || '#fff';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(fx.text, fx.x, fx.y);
        }
        
        ctx.restore();
    }
}

function drawParticles(ctx) {
    for(const pa of state.particles) {
        ctx.save();
        ctx.globalAlpha = pa.life / pa.maxLife;
        ctx.fillStyle = pa.color;
        ctx.beginPath();
        ctx.arc(pa.x, pa.y, pa.size, 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
    }
}

function drawDamageNums(ctx) {
    for(const d of state.damageNums) {
        ctx.save();
        ctx.globalAlpha = d.life / d.maxLife;
        ctx.fillStyle = d.color;
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.text, d.x, d.y);
        ctx.restore();
    }
}

function drawFloatingTexts(ctx) {
    for(const ft of state.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = ft.life / ft.maxLife;
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }
}

/* ============================================================
   FUNÇÕES AUXILIARES DE CORES E HELPERS
   ============================================================ */

function getPlayerColor(cls) {
    switch(cls) {
        case 'archer': return '#4caf50';
        case 'mage': return '#9c27b0';
        case 'tank': return '#f44336';
        default: return '#fff';
    }
}

function isWarriorImmune(p) {
    return p.cls === 'tank' && p.buffs && p.buffs.warriorShield > 0;
}

function floatWarriorImmune(p) {
    floatText(p.x, p.y - 30, '🛡️ IMUNE!', '#fde047');
}

// Fim da Parte 3
/* ============================================================
   SISTEMA DE LOJA, INVENTÁRIO E EQUIPAMENTOS
   ============================================================ */

function switchShopTab(tab) {
    document.querySelectorAll('#shopModal .tab').forEach(t => t.classList.remove('active'));
    const btn = Array.from(document.querySelectorAll('#shopModal .tab')).find(b => b.textContent.toLowerCase().includes(tab.substring(0, 3)));
    if(btn) btn.classList.add('active');
    
    renderShop(tab);
}

function renderShop(tab) {
    const container = document.getElementById('shopContent');
    if(!container) return;
    
    let html = '';
    
    if(tab === 'weapons' || tab === 'armor') {
        const items = SHOP_CATALOG.weapons.concat(SHOP_CATALOG.armor).filter(i => i.slot === (tab === 'weapons' ? 'weapon' : 'armor'));
        html += `<div class="shop-grid">`;
        items.forEach(item => {
            const owned = save.equipment[item.slot] && save.equipment[item.slot].id === item.id;
            const canAfford = save.gold >= item.price;
            
            html += `
            <div class="shop-card ${owned ? 'owned' : ''}">
                <div class="swatch">${getItemIconSVG(item)}</div>
                <h4>${item.name}</h4>
                <div class="card-power">⚡ ${calcItemPower(item)}</div>
                <div class="card-stats">${statsToStr(item.stats)}</div>
                <div class="price">${coinIconSVG(12)} ${item.price.toLocaleString()}</div>
                <button onclick="buyShopItem('${item.id}', '${item.slot}')" ${!canAfford || owned ? 'disabled' : ''}>
                    ${owned ? 'EQUIPADO' : (canAfford ? 'COMPRAR' : 'OURO INSUFICIENTE')}
                </button>
            </div>`;
        });
        html += `</div>`;
        
    } else if(tab === 'skins') {
        html += `<div class="shop-grid">`;
        Object.entries(SKINS).forEach(([key, skin]) => {
            const owned = save.ownedSkins.includes(key);
            const equipped = save.equippedSkin === key;
            const isPremium = skin.currency === 'diamond';
            const canAfford = isPremium ? (save.diamonds >= skin.price) : (save.gold >= skin.price);
            
            html += `
            <div class="shop-card ${isPremium ? 'premium' : ''} ${equipped ? 'equipped' : ''}">
                <div class="swatch" style="background:${skin.color}"></div>
                <h4>${skin.name}</h4>
                <div class="card-power">✨ LENDÁRIO</div>
                <div class="price ${isPremium ? 'dia' : ''}">${isPremium ? diaIconSVG(12)+' '+skin.price : coinIconSVG(12)+' '+skin.price}</div>
                <button onclick="${owned ? `equipSkin('${key}')` : `buySkin('${key}')`}" 
                        ${!canAfford && !owned ? 'disabled' : ''}>
                    ${equipped ? 'EQUIPADA' : (owned ? 'EQUIPAR' : (canAfford ? 'COMPRAR' : 'INDISPONÍVEL'))}
                </button>
            </div>`;
        });
        html += `</div>`;
        
    } else if(tab === 'mounts') {
        html += `<div class="shop-grid">`;
        Object.entries(MOUNTS).forEach(([key, mount]) => {
            const owned = save.ownedMounts.includes(key);
            const equipped = save.equippedMount === key;
            const canAfford = mount.currency === 'diamond' ? (save.diamonds >= mount.price) : (save.gold >= mount.price);
            
            html += `
            <div class="shop-card ${equipped ? 'equipped' : ''}">
                <div class="swatch">${mountSprite(key)}</div>
                <h4>${mount.name}</h4>
                <div class="card-power">🐴 +${Math.round((mount.speedBonus-1)*100)}% Velocidade</div>
                <div class="price ${mount.currency==='diamond'?'dia':''}">${mount.currency==='diamond'?diaIconSVG(12):coinIconSVG(12)} ${mount.price}</div>
                <button onclick="${owned ? `equipMount('${key}')` : `buyMount('${key}')`}" 
                        ${!canAfford && !owned ? 'disabled' : ''}>
                    ${equipped ? 'MONTANDO' : (owned ? 'MONTAR' : (canAfford ? 'COMPRAR' : 'INDISPONÍVEL'))}
                </button>
            </div>`;
        });
        html += `</div>`;
        
    } else if(tab === 'wings') {
        html += `<div class="shop-grid">`;
        Object.entries(WINGS).forEach(([key, wing]) => {
            const owned = save.ownedWings.includes(key);
            const equipped = save.equippedWing === key;
            const canAfford = wing.currency === 'diamond' ? (save.diamonds >= wing.price) : (save.gold >= wing.price);
            
            html += `
            <div class="shop-card ${equipped ? 'equipped' : ''}">
                <div class="swatch">${wingSprite(key)}</div>
                <h4>${wing.name}</h4>
                <div class="card-power">🪽 Voo Melhorado</div>
                <div class="price ${wing.currency==='diamond'?'dia':''}">${wing.currency==='diamond'?diaIconSVG(12):coinIconSVG(12)} ${wing.price}</div>
                <button onclick="${owned ? `equipWing('${key}')` : `buyWing('${key}')`}" 
                        ${!canAfford && !owned ? 'disabled' : ''}>
                    ${equipped ? 'USANDO' : (owned ? 'EQUIPAR' : (canAfford ? 'COMPRAR' : 'INDISPONÍVEL'))}
                </button>
            </div>`;
        });
        html += `</div>`;
        
    } else if(tab === 'gems') {
        html += `<div class="forge-grid">`;
        ATTR_GEM_ORDER.forEach(type => {
            const info = ATTR_GEMS[type];
            const bag = save.attrGems[type] || {};
            let totalLevel = 0;
            Object.keys(bag).forEach(lvlStr => {
                totalLevel += Number(lvlStr) * bag[lvlStr];
            });
            
            html += `
            <div class="forge-card">
                <h4>${info.icon} ${info.name}</h4>
                <p style="font-size:11px;color:#aaa">Total Nível: ${totalLevel}</p>
                <button onclick="openGemDetail('${type}')">DETALHES</button>
            </div>`;
        });
        html += `</div>`;
        
    } else if(tab === 'diamonds') {
        html += `<div style="text-align:center;padding:20px;">
            <h3>💠 Pacotes de Diamantes</h3>
            <p style="color:#888;font-size:12px;margin-bottom:15px;">Compre diamantes para skins exclusivas e itens raros.</p>
            <div class="shop-grid" style="justify-content:center;">
                <div class="shop-card premium"><h4>100 💎</h4><div class="price dia">R$ 9,90</div><button onclick="startPixCheckout('diamants_100')">COMPRAR</button></div>
                <div class="shop-card premium"><h4>500 💎</h4><div class="price dia">R$ 44,90</div><button onclick="startPixCheckout('diamants_500')">COMPRAR</button></div>
                <div class="shop-card premium"><h4>1000 💎</h4><div class="price dia">R$ 84,90</div><button onclick="startPixCheckout('diamants_1000')">COMPRAR</button></div>
            </div>
        </div>`;
    }
    
    container.innerHTML = html;
}

function getItemIconSVG(item) {
    if(item.slot === 'weapon') return `<svg viewBox="0 0 40 40"><path d="M10 30 L30 10 M25 15 L35 5 M20 20 L30 10" stroke="#ffd700" stroke-width="3"/></svg>`;
    if(item.slot === 'armor') return `<svg viewBox="0 0 40 40"><path d="M20 5 L35 15 L35 35 L20 38 L5 35 L5 15 Z" fill="#4caf50" opacity=".6"/></svg>`;
    return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="10" fill="#fff"/></svg>`;
}

function statsToStr(stats) {
    if(!stats) return '';
    let parts = [];
    if(stats.dmg) parts.push(`+${stats.dmg} DMG`);
    if(stats.def) parts.push(`+${stats.def} DEF`);
    if(stats.hp) parts.push(`+${stats.hp} HP`);
    if(stats.mp) parts.push(`+${stats.mp} MP`);
    return parts.join(', ');
}

function calcItemPower(item) {
    if(!item || !item.stats) return 0;
    return Math.round((item.stats.dmg||0)*2 + (item.stats.def||0)*1.5 + (item.stats.hp||0)*0.1);
}

function buyShopItem(id, slot) {
    const catalog = [...SHOP_CATALOG.weapons, ...SHOP_CATALOG.armor];
    const item = catalog.find(i => i.id === id);
    if(!item) return;
    
    if(save.gold < item.price) { toast('Ouro insuficiente!', '#ff5252'); return; }
    
    save.gold -= item.price;
    save.equipment[slot] = { ...item, level: 1 }; // Salva cópia do item
    
    persist();
    recalcPlayerStats();
    updateHUD();
    renderShop(slot === 'weapon' ? 'weapons' : 'armor');
    Audio.sfx.purchase();
    toast(`${item.name} comprado!`, '#4caf50');
}

function equipSkin(key) {
    if(!save.ownedSkins.includes(key)) return;
    save.equippedSkin = key;
    persist();
    if(state.player) state.player.skinKey = key;
    updateLobbyUI();
    toast('Skin equipada!', '#ffd700');
}

function buySkin(key) {
    const skin = SKINS[key];
    if(!skin) return;
    if(skin.currency === 'diamond') {
        if(save.diamonds < skin.price) { toast('Diamantes insuficientes!', '#ff5252'); return; }
        save.diamonds -= skin.price;
    } else {
        if(save.gold < skin.price) { toast('Ouro insuficiente!', '#ff5252'); return; }
        save.gold -= skin.price;
    }
    save.ownedSkins.push(key);
    persist();
    renderShop('skins');
    Audio.sfx.purchase();
    toast(`${skin.name} desbloqueada!`, '#4caf50');
}

function equipMount(key) {
    if(!save.ownedMounts.includes(key)) return;
    save.equippedMount = key;
    persist();
    recalcPlayerStats();
    updateLobbyUI();
    toast('Montaria montada!', '#ffd700');
}

function buyMount(key) {
    const mount = MOUNTS[key];
    if(!mount) return;
    if(mount.currency === 'diamond') {
        if(save.diamonds < mount.price) { toast('Diamantes insuficientes!', '#ff5252'); return; }
        save.diamonds -= mount.price;
    } else {
        if(save.gold < mount.price) { toast('Ouro insuficiente!', '#ff5252'); return; }
        save.gold -= mount.price;
    }
    save.ownedMounts.push(key);
    persist();
    renderShop('mounts');
    Audio.sfx.purchase();
    toast(`${mount.name} comprada!`, '#4caf50');
}

function equipWing(key) {
    if(!save.ownedWings.includes(key)) return;
    save.equippedWing = key;
    persist();
    updateLobbyUI();
    toast('Asas equipadas!', '#ffd700');
}

function buyWing(key) {
    const wing = WINGS[key];
    if(!wing) return;
    if(wing.currency === 'diamond') {
        if(save.diamonds < wing.price) { toast('Diamantes insuficientes!', '#ff5252'); return; }
        save.diamonds -= wing.price;
    } else {
        if(save.gold < wing.price) { toast('Ouro insuficiente!', '#ff5252'); return; }
        save.gold -= wing.price;
    }
    save.ownedWings.push(key);
    persist();
    renderShop('wings');
    Audio.sfx.purchase();
    toast(`${wing.name} compradas!`, '#4caf50');
}

/* ============================================================
   FERREIRO (FORGE) - FUSÃO DE GEMAS
   ============================================================ */

function switchForgeTab(tab) {
    document.querySelectorAll('#forgeModal .tab').forEach(t => t.classList.remove('active'));
    const btn = Array.from(document.querySelectorAll('#forgeModal .tab')).find(b => b.textContent.toLowerCase().includes(tab.substring(0, 3)));
    if(btn) btn.classList.add('active');
    renderForge(tab);
}

function renderForge(tab = 'fuse') {
    const container = document.getElementById('forgeContent');
    if(!container) return;
    
    if(tab === 'fuse') {
        let html = '<div class="forge-grid">';
        ATTR_GEM_ORDER.forEach(type => {
            const info = ATTR_GEMS[type];
            const bag = save.attrGems[type] || {};
            const levels = Object.keys(bag).map(Number).sort((a,b)=>b-a);
            
            html += `<div class="forge-card"><h4>${info.icon} ${info.name}</h4>`;
            levels.forEach(lvl => {
                if(lvl >= MAX_GEM_LEVEL) return;
                const count = bag[lvl];
                const nextCount = bag[lvl+1] || 0;
                const canFuse = count >= 4 && (save.gold >= getGemFuseGoldCost(lvl));
                
                html += `<div class="gem-level-row">
                    <span>Nv.${lvl}: ${count} un</span>
                    <button class="fuse-btn" ${canFuse ? '' : 'disabled'} onclick="fuseAttrGem('${type}', ${lvl})">FUSIONAR (+1 Nv.${lvl+1})</button>
                </div>`;
            });
            html += '</div>';
        });
        html += '</div>';
        container.innerHTML = html;
        
    } else if(tab === 'socket') {
        let html = '<div id="forgeSocketList">';
        ALL_SLOTS.forEach(slot => {
            const item = save.equipment[slot];
            if(!item) return;
            
            html += `<div class="socket-item-card">
                <div class="socket-item-head">
                    <strong>${item.name}</strong>
                    <span style="font-size:10px;color:#aaa">Slot: ${slot.toUpperCase()}</span>
                </div>
                <div class="socket-slots">`;
            
            for(let i=0; i<4; i++) {
                const gem = item.gems ? item.gems[i] : null;
                html += `<div class="socket-slot">
                    <div class="socket-slot-title">Pedra ${i+1}</div>
                    ${gem ? `<span style="color:${ATTR_GEMS[gem.type].color}">${ATTR_GEMS[gem.type].icon} Nv.${gem.level}</span>
                             <button class="socket-btn remove" onclick="removeGemFromItem('${slot}', ${i})">Remover</button>` 
                           : `<span style="color:#666">Vazio</span>
                              <select onchange="socketGemOnItem('${slot}', ${i}, this.value)">
                                  <option value="">Escolher...</option>
                                  ${ATTR_GEM_ORDER.map(t => {
                                      const bag = save.attrGems[t]||{};
                                      return Object.keys(bag).map(lvlStr => {
                                          const lvl = Number(lvlStr);
                                          const cnt = bag[lvlStr];
                                          return cnt > 0 ? `<option value="${t}:${lvl}">${ATTR_GEMS[t].icon} ${ATTR_GEMS[t].name} Nv.${lvl} (${cnt})</option>` : '';
                                      }).join('');
                                  }).join('')}
                              </select>`}
                </div>`;
            }
            html += `</div></div>`;
        });
        html += '</div>';
        container.innerHTML = html;
    }
}

function fuseAttrGem(type, level) {
    const bag = save.attrGems[type] || {};
    const count = bag[level] || 0;
    if(count < 4) { toast('Precisa de 4 gemas!', '#ff5252'); return; }
    
    const cost = getGemFuseGoldCost(level);
    if(save.gold < cost) { toast('Ouro insuficiente!', '#ff5252'); return; }
    
    save.gold -= cost;
    bag[level] = count - 4;
    addAttrGem(type, level + 1, 1);
    
    persist();
    renderForge('fuse');
    updateHUD();
    Audio.sfx.forge();
    toast('Gema fundida com sucesso!', '#ffd700');
}

function socketGemOnItem(slot, index, gemStr) {
    if(!gemStr) return;
    const [type, lvlStr] = gemStr.split(':');
    const level = Number(lvlStr);
    
    const item = save.equipment[slot];
    if(!item) return;
    
    if(!item.gems) item.gems = {};
    if(item.gems[index]) {
        // Devolve a gema antiga ao inventário
        const oldGem = item.gems[index];
        addAttrGem(oldGem.type, oldGem.level, 1);
    }
    
    // Remove uma unidade do inventário
    const bag = save.attrGems[type] || {};
    if((bag[level]||0) <= 0) { toast('Sem essa gema!', '#ff5252'); return; }
    bag[level]--;
    
    item.gems[index] = { type, level };
    
    persist();
    recalcPlayerStats();
    renderForge('socket');
    updateHUD();
    toast('Gema encaixada!', '#4caf50');
}

function removeGemFromItem(slot, index) {
    const item = save.equipment[slot];
    if(!item || !item.gems || !item.gems[index]) return;
    
    const gem = item.gems[index];
    delete item.gems[index];
    addAttrGem(gem.type, gem.level, 1);
    
    persist();
    recalcPlayerStats();
    renderForge('socket');
    updateHUD();
    toast('Gema removida.', '#aaa');
}

function getGemFuseGoldCost(level) {
    return Math.round(100 * Math.pow(1.5, level));
}

function addAttrGem(type, level, count) {
    if(!save.attrGems[type]) save.attrGems[type] = {};
    save.attrGems[type][level] = (save.attrGems[type][level] || 0) + count;
    persist();
}

/* ============================================================
   CHECK-IN DIÁRIO E EVENTOS
   ============================================================ */

function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function canClaimCheckinToday() {
    const today = getTodayStr();
    return !(save.checkinDays && save.checkinDays.includes(today));
}

function claimCheckin(dayIndex) {
    if(!canClaimCheckinToday()) { toast('Já resgatado hoje!', '#ff5252'); return; }
    
    const rewards = [
        { gold: 100, gems: { white: 2 } },
        { gold: 200, gems: { green: 1 } },
        { gold: 300, gems: { yellow: 1 } },
        { gold: 500, gems: { red: 1 } },
        { diamonds: 50 },
        { gold: 1000, gems: { white: 5, green: 2 } },
        { diamonds: 200, gold: 2000 } // Dia 7 (Prêmio Maior)
    ];
    
    const reward = rewards[dayIndex % rewards.length];
    if(reward.gold) save.gold += reward.gold;
    if(reward.diamonds) save.diamonds += reward.diamonds;
    if(reward.gems) addGems(reward.gems);
    
    save.checkinDays.push(getTodayStr());
    persist();
    updateHUD();
    renderCheckin();
    Audio.sfx.levelUp();
    toast('Recompensa recebida!', '#ffd700');
}

function renderCheckin() {
    const container = document.getElementById('checkinContent');
    if(!container) return;
    
    const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    let html = '<div class="checkin-grid">';
    days.forEach((day, idx) => {
        const claimed = save.checkinDays && save.checkinDays.length > idx;
        const isToday = idx === (new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
        
        html += `<div class="checkin-card ${claimed ? 'claimed' : ''} ${isToday ? 'today' : ''}">
            <div class="checkin-day">${day}</div>
            <div class="checkin-rew">${idx === 6 ? '💎 200 + Ouro' : (idx < 4 ? 'Pedras' : 'Ouro')}</div>
            <button onclick="claimCheckin(${idx})" ${claimed ? 'disabled' : ''}>${claimed ? '✓' : 'RESGATAR'}</button>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
}

function switchEventTab(tab) {
    document.querySelectorAll('#eventsModal .tab').forEach(t => t.classList.remove('active'));
    const btn = Array.from(document.querySelectorAll('#eventsModal .tab')).find(b => b.dataset.tab === tab);
    if(btn) btn.classList.add('active');
    renderEvents(tab);
}

function renderEvents(tab = 'kill') {
    const container = document.getElementById('eventsContent');
    if(!container) return;
    
    let events = [];
    if(tab === 'kill') events = KILL_EVENTS;
    else if(tab === 'recharge') events = RECHARGE_EVENTS;
    else if(tab === 'consume') events = CONSUME_EVENTS;
    else if(tab === 'level') events = LEVEL_EVENTS;
    else if(tab === 'power') events = POWER_EVENTS;
    
    let html = '<div class="event-list">';
    events.forEach(ev => {
        const currentProgress = getCurrentEventProgress(tab);
        const completed = currentProgress >= ev.goal;
        const claimed = save.eventsClaimed.includes(ev.id);
        
        html += `<div class="event-card ${completed && !claimed ? 'ready' : ''} ${claimed ? 'claimed' : ''}">
            <div>
                <strong>${ev.desc}</strong>
                <div class="event-prog-track"><div class="event-prog-fill" style="width:${Math.min(100, (currentProgress/ev.goal)*100)}%"></div></div>
                <small>${currentProgress}/${ev.goal}</small>
            </div>
            <button onclick="claimEvent('${ev.id}', '${tab}')" ${(completed && !claimed) ? '' : 'disabled'}>
                ${claimed ? '✓ RESGATADO' : (completed ? 'RESGATAR' : 'PROGRESSO')}
            </button>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
}

function getCurrentEventProgress(type) {
    if(type === 'kill') return save.totalKills || 0;
    if(type === 'recharge') return save.totalRecharged || 0;
    if(type === 'consume') return save.totalConsumedDiamonds || 0;
    if(type === 'level') return save.level || 1;
    if(type === 'power') return save.power || 0;
    return 0;
}

function claimEvent(id, type) {
    const eventsMap = { kill: KILL_EVENTS, recharge: RECHARGE_EVENTS, consume: CONSUME_EVENTS, level: LEVEL_EVENTS, power: POWER_EVENTS };
    const ev = eventsMap[type].find(e => e.id === id);
    if(!ev) return;
    
    if(getCurrentEventProgress(type) < ev.goal) return;
    if(save.eventsClaimed.includes(id)) return;
    
    ev.give();
    save.eventsClaimed.push(id);
    persist();
    updateHUD();
    renderEvents(type);
    Audio.sfx.phaseComplete();
    toast('Evento concluído!', '#ffd700');
}

// Definição dos eventos (Exemplos)
const KILL_EVENTS = [
    { id:'k100', goal:100, desc:'Derrote 100 inimigos', give:()=>{ save.gold+=500; } },
    { id:'k500', goal:500, desc:'Derrote 500 inimigos', give:()=>{ save.diamonds+=50; } }
];
const RECHARGE_EVENTS = [
    { id:'r100', goal:100, desc:'Recarregue R$ 100', give:()=>{ save.diamonds+=100; } }
];
const CONSUME_EVENTS = [
    { id:'c500', goal:500, desc:'Gaste 500 diamantes', give:()=>{ save.gold+=1000; } }
];
const LEVEL_EVENTS = [
    { id:'lv10', goal:10, desc:'Chegue ao Nível 10', give:()=>{ save.diamonds+=20; } }
];
const POWER_EVENTS = [
    { id:'p10k', goal:10000, desc:'Alcance Poder 10.000', give:()=>{ save.diamonds+=100; } }
];

// Fim da Parte 4
/* ============================================================
   INICIALIZAÇÃO DO JOGO (BOOT SEQUENCE)
   ============================================================ */

function initGame() {
    console.log('[Main] Épicos RPG v20 — inicializando...');

    // 1. Pré-carrega assets essenciais (Modelos 3D, Áudio)
    preloadEssentialAssets();

    // 2. Hidrata ícones estáticos do HTML (SVGs de moedas, diamantes)
    hydrateStaticIcons();

    // 3. Carrega usuário anterior se existir
    const hasUser = loadPreviousUser();

    // 4. Aplica configurações salvas (Volume, Mudo, Opacidade HUD)
    applySavedSettings();

    // 5. Inicializa handlers de eventos (Visibilidade, Resize, Touch)
    initVisibilityHandlers();
    initResizeHandlers();
    setupJoystick();

    // 6. Inicia o Game Loop principal
    startGameLoop();

    // 7. Registra Service Worker para PWA (Offline/Caching)
    registerServiceWorker();

    // 8. Limpa caches antigos que podem causar conflitos
    cleanupOldCaches();

    // 9. Inicia a tela de carregamento (Splash Screen)
    startSplash();

    console.log('[Main] Épicos RPG v20 — carregado' + (hasUser ? ' (usuário restaurado)' : ''));
}

// Aguarda DOM Ready para iniciar
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
} else {
    setTimeout(initGame, 0);
}

/* ---------- FUNÇÕES DE SUPORTE À INICIALIZAÇÃO ---------- */

function preloadEssentialAssets() {
    try {
        if (typeof preloadArcherBase === 'function') preloadArcherBase();
        if (typeof preloadWarriorBase === 'function') preloadWarriorBase();
        if (typeof preloadMageBase === 'function') preloadMageBase();
        if (typeof loadLobbyBgFromGLB === 'function') loadLobbyBgFromGLB();
        if (typeof initArcherPreview3D === 'function') initArcherPreview3D();
    } catch (e) {
        console.warn('[Main] Erro ao pré-carregar assets:', e);
    }
}

function hydrateStaticIcons() {
    if (typeof diaIconSVG !== 'function') return;

    const set = (id, html) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
    };

    set('shopDiaIco', diaIconSVG(14));
    set('shopGoldIco', typeof coinIconSVG === 'function' ? coinIconSVG(14) : '');
    set('mountGoldIco', typeof coinIconSVG === 'function' ? coinIconSVG(14) : '');
    set('mountDiaIco', diaIconSVG(14));
    set('stonesDiaIco', diaIconSVG(14));
    set('buyDiaIco', diaIconSVG(14));
    set('forgeGoldIco', typeof coinIconSVG === 'function' ? coinIconSVG(14) : '');
    set('frDiaIco', diaIconSVG(14));
    set('towerShopCoinIco', typeof bossCoinSVG === 'function' ? bossCoinSVG(13) : '');
    set('diaBadge', diaIconSVG(14) + ' ' + (save.diamonds || 0));
}

function initVisibilityHandlers() {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            // Pausa lógica pesada quando aba oculta (opcional)
        } else {
            if (typeof Audio !== 'undefined' && Audio.resume) {
                Audio.resume();
            }
        }
    });
}

function initResizeHandlers() {
    if (typeof layout !== 'function') return;

    window.addEventListener('resize', () => {
        setTimeout(layout, 50);
    });

    window.addEventListener('orientationchange', () => {
        setTimeout(layout, 150);
    });

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', () => {
            layout();
        });
    }
}

function startGameLoop() {
    if (typeof gameLoop !== 'function') {
        console.error('[Main] gameLoop não encontrado!');
        return;
    }

    requestAnimationFrame((t) => {
        if (typeof state !== 'undefined') {
            state.lastT = t;
        }
        requestAnimationFrame(gameLoop);
    });
}

function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!location.protocol.startsWith('http')) return;

    navigator.serviceWorker.register('./sw.js?v=94', { updateViaCache: 'none' })
        .then((reg) => {
            try { reg.update(); } catch (e) {}
        })
        .catch((err) => {
            console.warn('[Main] SW registration failed:', err);
        });
}

function cleanupOldCaches() {
    if (!window.caches || typeof caches.keys !== 'function') return;

    caches.keys().then((keys) => {
        keys.forEach((k) => {
            if (k !== 'epicos-3d-models-v1' && k !== 'epicos-shell-v94') {
                caches.delete(k).catch(() => {});
            }
        });
    }).catch(() => {});
}

function startSplash() {
    if (typeof runLoadingScreen !== 'function') return;

    runLoadingScreen('APRESENTA', CONFIG.splashDuration, () => {
        try {
            if (typeof Audio !== 'undefined' && Audio.sfx && Audio.sfx.splash) {
                Audio.sfx.splash();
            }
        } catch (e) {}

        if (typeof splashDone === 'function') {
            splashDone();
        }
    }, { cls: 'all', includeSkillsAndMobs: true });
}

/* ============================================================
   GAME LOOP PRINCIPAL (UPDATE & RENDER)
   ============================================================ */

function gameLoop(timestamp) {
    if (!state.lastT) state.lastT = timestamp;
    let dt = (timestamp - state.lastT) / 1000;
    state.lastT = timestamp;

    // Limita delta time para evitar saltos gigantes em lag
    dt = Math.min(dt, 0.05);

    if (state.gameStarted && !state.gameOver) {
        update(dt);
        render();
        
        // Atualiza HUD dinâmico (Barras, Cooldowns)
        updateHUD();
        updateAttackButton();
        updateDashButton();
        updateAbilityButtons();
    }

    requestAnimationFrame(gameLoop);
}

/* ============================================================
   EXPOSIÇÃO GLOBAL DE FUNÇÕES PARA O HTML (onclick="...")
   ============================================================ */

Object.assign(window, {
    // === ÍCONES SVG ===
    _parseRGB, abilityIconSVG, attrGemSVG, bossCoinSVG, coinIconSVG, 
    diaIconSVG, equipSprite, mountSprite, rpgIcon, skinSprite, 
    stoneDiamond, wingSprite,

    // === ÁUDIO ===
    Audio,

    // === CONFIGURAÇÃO ===
    CONFIG, MAP_BOUNDS, MAP_SIZE, MAX_GEM_LEVEL, MAX_PLAYER_LEVEL, 
    DASH_CD, DASH_DIST, DASH_DUR,

    // === ESTADO DO JOGO ===
    state, save,

    // === CLASSES E INIMIGOS ===
    CLASSES, ENEMY_TYPES, SKINS, MOUNTS, WINGS, TIERS, TIER_ORDER, 
    LEVEL_BRACKETS, SHOP_CATALOG, ATTR_GEMS, ATTR_GEM_ORDER,

    // === CÁLCULOS ===
    calcItemPower, calcMountPower, calcPlayerPower, calcPlayerStats, 
    calcSkinPower, calcTowerBossHitDmg, calcWingPower, calcDamage, 
    getAttrGemBonus, getEquipBonus, getItemDisplayName, getItemTotalStats, 
    getOwnedMountsBonus, getOwnedSkinsBonus, getOwnedWingsBonus, 
    getWeaponDisplay, xpNeeded, playerScaleFactor, playerScaleDamage, 
    phaseHpScale, phaseDmgScale,

    // === COMBATE ===
    applyDefense, dealDamage, isHostileToPlayer, nearestEnemy, 
    pointToSegmentDist, tryBasicAttack, tryDash, castAbility, 
    getAbilityAimMeta,

    // === ENTIDADES ===
    createPlayer, createEnemy, killEntity, playerDeath, respawnInPhase, 
    processLevelUps, recalcPlayerStats,

    // === FASES ===
    startPhase, onPhaseClear, nextPhase, returnToLobby, getPhasePool, 
    isBossPhase, phaseEnemyCount, spawnTraps,

    // === UPDATE ===
    update, updateEnemy, updateAttackButton, updateDashButton, 
    updateAbilityButtons, updateHUD, updateLobbyUI, updateDailyBossHUD, 
    updateCheckinDot, updateEventsDot, updatePingBadge, updateVKBPreview, 
    updateDuelLobbyUI, updateConfirmBtn,

    // === RENDERIZAÇÃO ===
    render, drawWorld, drawCampaignWorld, drawEdgeMountains, drawMountain, 
    drawPalmTree, drawTrap, drawHeroModel, drawPlayerEntity, drawEnemy, 
    drawProjectile, drawFX, drawParticles, drawDamageNums, 
    drawFloatingTexts, drawAmbient, drawHeroGhosts, drawSkillAimIndicator, 
    drawArenaCountdownOverlay, drawSanctuaryZones, drawSanctuaryMinimap, 
    drawSingleSanctuaryOther, drawLobbyBg, drawProfileIconToCanvas, 
    drawArcher3DPreview,

    // === 3D ===
    archer3d, archerPreview3d, initArcher3D, initArcherPreview3D, 
    syncArcher3DRendererSize, syncArcher3DMeshPos, syncArcher3DAppearance, 
    is3DHeroClass, shouldUseArcher3D, shouldRenderCampaign3D, 
    updateArcher3D, renderArcher3D, triggerArcher3DAttack, world2Dto3D, 
    clearBattle3DScene, preloadCampaignGLB, requestCampaignGLB, 
    preloadClassAssets, preloadArcherBase, preloadWarriorBase, 
    preloadMageBase, areCore3DModelsReady, isClassAssetsReady, 
    get3DDownloadStats,

    // === VFX 3D ===
    spawnSkillVFX3D, updateSkillVFX3D, spawn3DSparks, spawn3DVisualArrow, 
    spawn3DMuzzleBurst, spawn3DTrapVFX, spawn3DRainVFX, spawn3DImpactVFX, 
    spawn3DFallingSwordVFX, spawnSimple3DCirclePulse, attach3DArrowToProjectile, 
    attach3DFireballToProjectile, removeProjectile3DMesh, build3DArrowGroup, 
    getVfxGlowTex, getVfxRuneTex,

    // === CAMPANHA 3D ===
    initCampaign3D, updateCampaign3D, syncCampaignEnemies3D, 
    resolveCampaignTreeCollisions, buildCampaignTree3D, buildSpinningTrap3D, 
    createCampaignBarkTex, createCampaignLeafTex,

    // === LAYOUT ===
    layout, tryFullscreen, w2s, hash2,

    // === LOJA ===
    switchShopTab, renderShop, renderSkins, renderDiamondSkins, 
    renderMounts, renderWings, renderStoneGemShop, renderBuyDiamonds, 
    renderQuickSkinWing, buyShopItem, buySkin, buyDiamondSkin, buyMount, 
    buyWing, buyTowerMount, buyClanMount, buyStoneWithDia, 
    buyAttrGemWithDia, buyDiamondPack, equipSkin, equipMount, equipWing, 
    unequipMount, unequipWing, canAffordGems, payGems, spendDiamonds, 
    makeShopItem, buildShopCatalog, selectGemLevelToBuy, 
    renderGemAttrPicker, renderSkinThumbToCanvas, ensureMountThumbnailLoaded, 
    openQuickSkinWingModal, closeQuickSkinWingModal, switchQuickSkinWingTab,

    // === MOCHILA / EQUIPAMENTOS ===
    renderEquip, renderSlotCard, equipItem, sellItem, confirmSellItem, 
    socketSummary, statsToStr, normalizeItem, itemSellGems, 
    openEquipFromLobby,

    // === FERREIRO ===
    renderForge, switchForgeTab, fuseAttrGem, socketGemOnItem, 
    removeGemFromItem, getGemFuseGoldCost, getItemByRef, 
    openForgeFromLobby,

    // === GEMAS E PEDRAS ===
    addGems, addAttrGem, rollGemDrop, rollAttrGemDrop, gemSummary, 
    gemSummaryHtml,

    // === CHECK-IN ===
    renderCheckin, claimCheckin, canClaimCheckinToday, getTodayStr, 
    grantStarterKit6, openCheckinFromLobby,

    // === CONFIGURAÇÕES ===
    openCfgModal, syncCfgPills, setCfgGender, setCfgAtkMode, 
    applyHudOpacity,

    // === EVENTOS ===
    renderEvents, switchEventTab, claimKillEvent, claimRechargeEvent, 
    claimConsumeEvent, claimLevelEvent, claimPowerEvent, 
    claimPurpleWingEvent, claimOneMillionDiamondEvent, 
    checkTodayOneMillionDiamondPromo, hasClaimableEvent, 
    ensureWeeklyEvent, isPurpleWingEventActive, 
    isOneMillionDiamondEventActive, getWeekKey, openEventsFromLobby,

    // === PIX / PRIMEIRA RECARGA ===
    startPixCheckout, checkPixNow, closePixModal, copyPixCode, 
    grantPurchasedItem, openFirstRecharge, buyFirstRecharge,

    // === TORRE DOS CHEFÕES ===
    renderTowerModal, renderTowerShop, switchTowerTab, startTowerFloor, 
    finishTowerFloor, nextTowerFloor, returnToTowerFromResult, 
    getTowerBossStats, openTowerModal,

    // === DESAFIO DIÁRIO ===
    startDailyBoss, finishDailyBoss, canPlayDailyBossToday, 
    returnToLobbyFromDailyBoss,

    // === MODO ONLINE ===
    openOnlineModal, closeOnlineModal, switchOnlineTab, openOnlineSubView, 
    backToOnlineGrid, refreshOnlineData, syncOnlineProfile, 
    scheduleOnlineRankSync, getMyOnlineProfile, getKnownOnlinePlayers, 
    sortOnlineRankingCache, renderOnlineRanking, renderOnlineDuelLobby, 
    renderOnlineProfiles, renderOnlineChat, sendOnlineChat, toggleDuelLobby, 
    challengeOnlinePlayer, respondDuelInvite, renderDuelInviteBanner, 
    pollOnlineDuel, copyPlayerId, fallbackCopyText, bindProfileSearchVKB, 
    clearProfileSearch, openPlayerProfile, startProfileHeroAnim, 
    switchRankingMode, setOnlineChatPortrait, setOnlineChatKeyboardOpen, 
    requireInternetConnection, syncOfflineBanner, fetchJsonTimeout,

    // === DUELO 1V1 ===
    startOnlineDuel, finishOnlineDuel, applyRemoteDuelAction, 
    flushDuelSync, stopDuelTimers, request1v1DuelRematch, 
    startDuel1v1RematchPoll, stopDuel1v1RematchPoll,

    // === ARENA 3V3 ===
    openArenaRoom, pollArenaRoomState, joinArenaRoomByCode, 
    joinArenaRoomByInput, joinArenaRoomFromChat, inviteArenaInGlobalChat, 
    leaveArenaRoom, spawnSingleBrawlHero, cancelArena3v3Search, 
    startArena3v3Matchmaking, launchArena3v3Match, startArenaReadySync, 
    stopArenaReadySync, startArenaResultPoll, stopArenaResultPoll, 
    requestArenaRematch, acceptArenaRematch, leaveArenaFromResult, 
    enterBattleArena, renderArenaRoomUI, renderArenaRoomChat, 
    sendArenaRoomChat, startArenaHeroPreviews, getArena3v3AliveCounts, 
    finishArena3v3, triggerMLKillEffect, bindArenaVKBInput, clsLabelShort,

    // === MASMORRA ===
    renderDungeonLobby, pairDungeonGroup, createDungeonRoom, 
    joinDungeonRoom, joinDungeonRoomByInput, joinDungeonFromChat, 
    setDungeonDifficulty, inviteDungeonInChat, leaveDungeonRoom, 
    startDungeonGroup, spawnDungeonWaveBoss, enterDungeonBattle, 
    startDungeonReadyFlow, flushDungeonSync, startDungeonSyncLoop, 
    finishDungeonRun, openDungeonChest, buyDungeonXpBoost, 
    isDungeonDailyRewardAvailable, isDungeonXpBoostActive, 
    getDungeonBossStats, getDungeonAliveCount, stopDungeonTimers, 
    buildDungeonSlotsHtml, startDungeonHeroPreviews, sendDungeonRoomChat,

    // === SANTUÁRIO ===
    renderSanctuaryLobby, enterSanctuary, leaveSanctuary, 
    startSanctuarySync, toggleSanctuaryChat, sendSanctuaryChat, 
    spawnSingleSanctuaryMob, handleSanctuaryMobKill, 
    getSanctuaryKillsToday, toggleSanctuaryRewards,

    // === CLÃS ===
    openClanModal, closeClanModal, switchClanTab, renderClanUI, 
    refreshClanData, createClan, joinClan, leaveClan, inviteToClan, 
    addMemberToClan, respondClanJoinRequest, respondClanInvite, 
    setClanMemberRole, kickClanMember, bindClanVKBInputs, 
    loadLocalClans, saveLocalClans, upsertLocalClan, 
    getSavedClanSnapshot,

    // === AMIGOS ===
    fetchAndRenderFriends, renderOnlineFriends, renderFriendRequests, 
    respondFriendRequest, addFriendById, addFriendByInput, 
    removeFriendById, openFriendDm, closeFriendDm, loadFriendDm, 
    sendFriendDm, openFriendsToInvite, inviteFriendToMode, 
    pollGlobalInvites, dismissGlobalRoomInvite, acceptGlobalRoomInvite, 
    openFriendsModal, openChatModal, openRankingModal,

    // === PING ===
    measureServerPing,

    // === AUTH / SAVE ===
    loadAccounts, saveAccounts, loadUserSave, loadCloudSave, 
    syncCloudSave, persist, normalizeSaveData, getSaveStorageKey, 
    getPlayerUniqueId, hashPassword, findAccountKey, isCharNameTaken,

    // === LOGIN SOCIAL ===
    loginWithGoogle, loginWithFacebook, completeSocialSession, 
    completeFacebookSession, checkOAuthReturn,

    // === LOGOUT ===
    logout, confirmLogout,

    // === CRIAÇÃO DE PERSONAGEM ===
    showClassPicker, renderClassCards, setPendingGender, 
    updateConfirmBtn, startClassPickerHeroAnim, stopClassPickerHeroAnim,

    // === LOBBY / MODE PICKER ===
    showModePicker, closeModePicker, startLobbyHeroAnim, 
    startAuthHeroesAnim, stopAuthHeroesAnim, renderLobbyAvatarPortrait, 
    openMyProfileModal, renderMyProfileModal, selectProfileIcon, 
    getDefaultProfileIconId,

    // === MODAIS ===
    openModal, closeModal, openBuyConfirm, openExitBattleModal, 
    confirmExitBattle, exitBattleToLobby, startCampaign, 
    returnToLobbyFromDeath, initModalBackButtons,

    // === TECLADO VIRTUAL ===
    openVKB, closeVKB, renderVKB, renderVKBRows, vkbType, 
    isPortraitRotated,

    // === HUD ===
    refreshAllBalances, buildAbilities,

    // === JOYSTICK ===
    setupJoystick,

    // === UTILS ===
    rand, dist, toast, showWave, flashScreen, particle, damageNum, 
    floatText, lightenColor, darkenColor, clampToMap, escapeHtml, 
    nextSvgId,

    // === GAME LOOP ===
    gameLoop,

    // === SPLASH ===
    runLoadingScreen, splashDone, loadLobbyBgFromGLB, 
    loadLobbyBgFromGLBAsync, drawLobbyBgFromGLB, 
    preloadGameAssetsForClass,

    // === MONTARIAS ===
    renderMyMounts, openMyMountsModal, getActiveMount, getActiveWing, 
    calcMountPower,

    // === PERFIL ===
    openMyProfileModal, selectProfileIcon,

    // === OUTROS ===
    getEffectiveSkin, getPlayerColor, getBracketForLevel, 
    getBracketById, getPhasePool, isBossPhase, phaseEnemyCount, 
    spawnTraps, getWeaponDisplay, getActiveMount, getActiveWing, 
    getEquipBonus, getItemTotalStats, calcItemPower, calcPlayerPower, 
    getItemDisplayName, makeShopItem, buildShopCatalog, canAffordGems, 
    payGems, rollGemDrop, rollAttrGemDrop, addAttrGem, addGems, 
    stoneDiamond, gemSummary, gemSummaryHtml, getOwnedSkinsBonus, 
    getOwnedMountsBonus, getOwnedWingsBonus, calcPlayerStats, 
    createPlayer, recalcPlayerStats, createEnemy, applyDefense, 
    calcTowerBossHitDmg, isWarriorImmune, floatWarriorImmune, 
    dealDamage, processLevelUps, killEntity, getArena3v3AliveCounts, 
    finishArena3v3, playerDeath, respawnInPhase, returnToLobbyFromDeath, 
    tryDash, updateDashButton, tryBasicAttack, updateAttackButton, 
    getAbilityAimMeta, castAbility, isHostileToPlayer, nearestEnemy, 
    updateEnemy, startPhase, onPhaseClear, nextPhase, returnToLobby, 
    openShopFromLobby, openEquipFromLobby, openForgeFromLobby, 
    openCheckinFromLobby, update, render, drawArenaCountdownOverlay, 
    gameLoop, refreshAllBalances, updateHUD, buildAbilities, 
    updateAbilityButtons, openModal, closeModal, renderVKBRows, 
    updateVKBPreview, vkbType, renderVKB, openVKB, closeVKB, 
    findAccountKey, isCharNameTaken, loadLobbyBgFromGLBAsync, 
    preloadGameAssetsForClass, runLoadingScreen, updateConfirmBtn, 
    setPendingGender, stopClassPickerHeroAnim, startClassPickerHeroAnim, 
    renderClassCards, showClassPicker, drawLobbyBg, stopAuthHeroesAnim, 
    startAuthHeroesAnim, loadLobbyBgFromGLB, drawLobbyBgFromGLB, 
    startLobbyHeroAnim, updateLobbyUI, showModePicker, closeModePicker, 
    openExitBattleModal, confirmExitBattle, exitBattleToLobby, 
    startCampaign, canPlayDailyBossToday, updateDailyBossHUD, 
    startDailyBoss, finishDailyBoss, getTowerBossStats, switchTowerTab, 
    renderTowerShop, buyTowerMount, renderTowerModal, openTowerModal, 
    startTowerFloor, finishTowerFloor, nextTowerFloor, 
    returnToTowerFromResult, returnToLobbyFromDailyBoss, logout, 
    confirmLogout, completeSocialSession, completeFacebookSession, 
    checkOAuthReturn, loginWithGoogle, loginWithFacebook, switchShopTab, 
    renderStoneGemShop, selectGemLevelToBuy, renderGemAttrPicker, 
    buyStoneWithDia, buyAttrGemWithDia, renderBuyDiamonds, 
    buyDiamondPack, renderMounts, buyMount, equipMount, 
    openMyMountsModal, ensureMountThumbnailLoaded, renderMyMounts, 
    openQuickSkinWingModal, closeQuickSkinWingModal, 
    switchQuickSkinWingTab, renderQuickSkinWing, renderWings, buyWing, 
    equipWing, unequipWing, unequipMount, renderShop, openBuyConfirm, 
    buyShopItem, renderSkinThumbToCanvas, renderSkins, 
    renderDiamondSkins, buySkin, buyDiamondSkin, equipSkin, 
    socketSummary, renderSlotCard, renderEquip, statsToStr, equipItem, 
    sellItem, confirmSellItem, switchForgeTab, getGemFuseGoldCost, 
    fuseAttrGem, getItemByRef, socketGemOnItem, removeGemFromItem, 
    renderForge, grantStarterKit6, getTodayStr, canClaimCheckinToday, 
    updateCheckinDot, claimCheckin, renderCheckin, syncCfgPills, 
    setCfgGender, setCfgAtkMode, applyHudOpacity, openCfgModal, 
    closePixModal, copyPixCode, grantPurchasedItem, checkPixNow, 
    startPixCheckout, openFirstRecharge, buyFirstRecharge, 
    spendDiamonds, claimConsumeEvent, claimLevelEvent, claimPowerEvent, 
    switchEventTab, claimRechargeEvent, getWeekKey, ensureWeeklyEvent, 
    isPurpleWingEventActive, isOneMillionDiamondEventActive, 
    claimOneMillionDiamondEvent, checkTodayOneMillionDiamondPromo, 
    claimPurpleWingEvent, hasClaimableEvent, updateEventsDot, 
    openEventsFromLobby, claimKillEvent, renderEvents, backToOnlineGrid, 
    openOnlineSubView, switchOnlineTab, getMyOnlineProfile, 
    scheduleOnlineRankSync, syncOnlineProfile, fetchJsonTimeout, 
    refreshOnlineData, sortOnlineRankingCache, switchRankingMode, 
    renderOnlineRanking, copyPlayerId, fallbackCopyText, 
    getKnownOnlinePlayers, bindProfileSearchVKB, clearProfileSearch, 
    renderOnlineProfiles, openPlayerProfile, startProfileHeroAnim, 
    updateDuelLobbyUI, toggleDuelLobby, renderOnlineDuelLobby, 
    challengeOnlinePlayer, renderDuelInviteBanner, respondDuelInvite, 
    pollOnlineDuel, renderOnlineChat, setOnlineChatPortrait, 
    setOnlineChatKeyboardOpen, sendOnlineChat, syncOfflineBanner, 
    requireInternetConnection, openOnlineModal, openRankingModal, 
    openFriendsModal, openChatModal, closeOnlineModal, 
    triggerMLKillEffect, clsLabelShort, bindArenaVKBInput, 
    startArenaHeroPreviews, renderArenaRoomChat, sendArenaRoomChat, 
    renderArenaRoomUI, openArenaRoom, pollArenaRoomState, 
    joinArenaRoomByCode, joinArenaRoomByInput, joinArenaRoomFromChat, 
    inviteArenaInGlobalChat, leaveArenaRoom, spawnSingleBrawlHero, 
    cancelArena3v3Search, startArena3v3Matchmaking, launchArena3v3Match, 
    stopArenaReadySync, startArenaReadySync, stopArenaResultPoll, 
    startArenaResultPoll, requestArenaRematch, acceptArenaRematch, 
    leaveArenaFromResult, enterBattleArena, stopDuelTimers, 
    flushDuelSync, applyRemoteDuelAction, startOnlineDuel, 
    stopDuel1v1RematchPoll, startDuel1v1RematchPoll, 
    request1v1DuelRematch, finishOnlineDuel, 
    isDungeonDailyRewardAvailable, isDungeonXpBoostActive, 
    buyDungeonXpBoost, getDungeonBossStats, getDungeonAliveCount, 
    stopDungeonTimers, openDungeonChest, buildDungeonSlotsHtml, 
    renderDungeonLobby, sendDungeonRoomChat, startDungeonHeroPreviews, 
    pairDungeonGroup, createDungeonRoom, joinDungeonRoom, 
    joinDungeonRoomByInput, joinDungeonFromChat, setDungeonDifficulty, 
    inviteDungeonInChat, leaveDungeonRoom, startDungeonRoomPoll, 
    startDungeonGroup, spawnDungeonWaveBoss, enterDungeonBattle, 
    startDungeonReadyFlow, flushDungeonSync, startDungeonSyncLoop, 
    finishDungeonRun, initModalBackButtons, fetchAndRenderFriends, 
    renderFriendRequests, respondFriendRequest, renderOnlineFriends, 
    openFriendDm, closeFriendDm, loadFriendDm, sendFriendDm, 
    addFriendById, addFriendByInput, removeFriendById, 
    openFriendsToInvite, inviteFriendToMode, pollGlobalInvites, 
    dismissGlobalRoomInvite, acceptGlobalRoomInvite, 
    getSanctuaryKillsToday, toggleSanctuaryRewards, renderSanctuaryLobby, 
    spawnSingleSanctuaryMob, handleSanctuaryMobKill, enterSanctuary, 
    leaveSanctuary, startSanctuarySync, toggleSanctuaryChat, 
    sendSanctuaryChat, drawSanctuaryZones, drawSingleSanctuaryOther, 
    drawSanctuaryMinimap, updatePingBadge, measureServerPing, 
    loadLocalClans, saveLocalClans, upsertLocalClan, 
    getSavedClanSnapshot, escapeHtml, openClanModal, closeClanModal, 
    switchClanTab, bindClanVKBInputs, refreshClanData, createClan, 
    joinClan, respondClanJoinRequest, inviteToClan, addMemberToClan, 
    setClanMemberRole, kickClanMember, respondClanInvite, leaveClan, 
    buyClanMount, renderClanUI
});

console.log('Épicos RPG v20 — main.js carregado com sucesso');