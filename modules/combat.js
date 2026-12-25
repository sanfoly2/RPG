function layout() {
  const vv = window.visualViewport;
  const vw = Math.round((vv ? vv.width : 0) || document.documentElement.clientWidth || window.innerWidth);
  const vh = Math.round((vv ? vv.height : 0) || document.documentElement.clientHeight || window.innerHeight);
  const vtop = Math.round(vv ? vv.offsetTop : 0);
  const vleft = Math.round(vv ? vv.offsetLeft : 0);
  const g = document.getElementById('game');
  const activeEl = document.activeElement;
  const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
  if (!isTyping) {
    isRotated = vh > vw;
  }

  if (isRotated) {
    W = vh; H = vw;
    g.style.position = 'fixed'; g.style.top = vtop + 'px'; g.style.left = (vleft + vw) + 'px';
    g.style.width = vh + 'px'; g.style.height = vw + 'px';
    g.style.transform = 'rotate(90deg)';
  } else {
    W = vw; H = vh;
    g.style.position = 'fixed'; g.style.top = vtop + 'px'; g.style.left = vleft + 'px';
    g.style.width = vw + 'px'; g.style.height = vh + 'px';
    g.style.transform = '';
  }
  canvas.width = W; canvas.height = H;
  if (typeof syncArcher3DRendererSize === 'function') syncArcher3DRendererSize();
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 150));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => layout());
}
layout();
tryFullscreen();
function tryFullscreen(){
  const el = document.documentElement;
  const rq = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if(rq){ try { rq.call(el, {navigationUI:'hide'}).catch(()=>{}); } catch(e){} }
  try { if(screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); } catch(e){}
}

/* SKINS (OURO + LENDÁRIAS DE DIAMANTE COM FOGO/RAIO/AURAS) */
const SKINS = {
  arco_flamejante: {cls:'archer', icon:'./assets/weapons/arco_flamejante.png?v=2', name:'Arco Flamejante', price:2500, currency:'diamond', theme:'#ff6a1a', accent:'#ffb703', body:'#2b120d', statBonus:{dmg:3500, hp:9000, def:850, atkSpd:0.25}},
  arco_glacial: {cls:'archer', icon:'./assets/weapons/arco_glacial.png?v=2', name:'Arco Glacial', price:2500, currency:'diamond', theme:'#38bdf8', accent:'#a5f3fc', body:'#183b66', statBonus:{dmg:3150, hp:10500, def:1150, atkSpd:0.20}},
  arco_tempestade: {cls:'archer', icon:'./assets/weapons/arco_tempestade.png?v=2', name:'Arco Tempestade', price:2500, currency:'diamond', theme:'#facc15', accent:'#22d3ee', body:'#1e2d57', statBonus:{dmg:3800, hp:8200, def:750, atkSpd:0.35}},
  arco_sombrio: {cls:'archer', icon:'./assets/weapons/arco_sombrio.png?v=2', name:'Arco Sombrio', price:2500, currency:'diamond', theme:'#d946ef', accent:'#c084fc', body:'#1a0f26', statBonus:{dmg:4000, hp:7800, def:700, atkSpd:0.28}},
  arco_celestial: {cls:'archer', icon:'./assets/weapons/arco_celestial.png?v=2', name:'Arco Celestial', price:2500, currency:'diamond', theme:'#4ade80', accent:'#fde047', body:'#efe9d6', statBonus:{dmg:3400, hp:11200, def:1200, atkSpd:0.26}},
    espada_flamejante: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_flamejante.png?v=1', name:'Espada Flamejante', price:2500, currency:'diamond', theme:'#ff6a1a', accent:'#ffb703', body:'#2b120d', statBonus:{dmg:3500, hp:9000, def:850, atkSpd:0.25}},
    espada_glacial: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_glacial.png?v=1', name:'Espada Glacial', price:2500, currency:'diamond', theme:'#38bdf8', accent:'#a5f3fc', body:'#183b66', statBonus:{dmg:3150, hp:10500, def:1150, atkSpd:0.20}},
    espada_tempestade: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_tempestade.png?v=1', name:'Espada Tempestade', price:2500, currency:'diamond', theme:'#facc15', accent:'#22d3ee', body:'#1e2d57', statBonus:{dmg:3800, hp:8200, def:750, atkSpd:0.35}},
    espada_sombria: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_sombria.png?v=1', name:'Espada Sombria', price:2500, currency:'diamond', theme:'#d946ef', accent:'#c084fc', body:'#1a0f26', statBonus:{dmg:4000, hp:7800, def:700, atkSpd:0.28}},
    espada_celestial: {cls:'warrior', pbrTint:0, icon:'./assets/weapons/espada_celestial.png?v=1', name:'Espada Celestial', price:2500, currency:'diamond', theme:'#4ade80', accent:'#fde047', body:'#efe9d6', statBonus:{dmg:3400, hp:11200, def:1200, atkSpd:0.26}},
  default:    {name:'Aventureiro', price:0, currency:'gold', theme:'#8b7bff', accent:'#c8bfff', body:'#6a5acd', pants:'#3a2f5c', skin:'#ffd8a8'}
};
function calcSkinPower(s){
  if(!s || !s.statBonus) return 0;
  const b = s.statBonus;
  return Math.round((b.dmg || 0) * 5 + (b.hp || 0) * 0.6 + (b.def || 0) * 3 + (b.atkSpd || 0) * 8);
}

/* MONTARIAS (LIBERADAS NO NÍVEL 40 • +30% VELOCIDADE EM TODAS) */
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
function calcMountPower(m){
  if(!m || !m.statBonus) return 0;
  return Math.round(m.statBonus.dmg * 5 + m.statBonus.hp * 0.6 + m.statBonus.def * 3);
}
function getActiveMount(){
  return null;
}
const WINGS = {};
WINGS['hell_glb'] = {
  key: 'hell_glb',
  name: 'Asas Infernais',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: false,
  firstRechargeOnly: true,
  rarity: 'red',
  mid: '#ef4444',
  edge: '#f97316',
  statBonus: { dmg: 3900, hp: 13000, def: 1400 }
}
WINGS['butterfly_glb'] = {
  key: 'butterfly_glb',
  name: 'Asa de Borboleta',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#38bdf8',
  edge: '#c084fc',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
}
WINGS['wing_extra_1'] = {
  key: 'wing_extra_1',
  name: 'Asa Borboleta I',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#38bdf8',
  edge: '#818cf8',
  glbUrl: './assets/modas/wing_extra_1.glb',
  iconUrl: './assets/modas/wing_extra_1.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_2'] = {
  key: 'wing_extra_2',
  name: 'Asa Borboleta II',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#c084fc',
  edge: '#f472b6',
  glbUrl: './assets/modas/wing_extra_2.glb',
  iconUrl: './assets/modas/wing_extra_2.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_3'] = {
  key: 'wing_extra_3',
  name: 'Asa Borboleta III',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#34d399',
  edge: '#38bdf8',
  glbUrl: './assets/modas/wing_extra_3.glb',
  iconUrl: './assets/modas/wing_extra_3.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_4'] = {
  key: 'wing_extra_4',
  name: 'Asa Borboleta IV',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#fbbf24',
  edge: '#fb7185',
  glbUrl: './assets/modas/wing_extra_4.glb',
  iconUrl: './assets/modas/wing_extra_4.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};

WINGS['wing_extra_5'] = {
  key: 'wing_extra_5',
  name: 'Asa Borboleta V',
  cost: 2500,
  price: 2500,
  priceDiamonds: 2500,
  currency: 'diamonds',
  shop: true,
  rarity: 'red',
  mid: '#60a5fa',
  edge: '#e879f9',
  glbUrl: './assets/modas/wing_extra_5.glb',
  iconUrl: './assets/modas/wing_extra_5.png',
  statBonus: { dmg: 3200, hp: 10800, def: 1000 }
};



window.WINGS = WINGS;
function calcWingPower(w){
  if(!w || !w.statBonus) return 0;
  return Math.round((w.statBonus.dmg||0)*5 + (w.statBonus.hp||0)*0.6 + (w.statBonus.def||0)*3 + (w.statBonus.atkSpd||0)*8);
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
      <!-- 3 Caudas -->
      <path d="M18 35 Q6 25 9 17" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
      <path d="M17 37 Q4 34 6 26" fill="none" stroke="#f59e0b" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M18 40 Q6 44 10 35" fill="none" stroke="#b45309" stroke-width="3.6" stroke-linecap="round"/>
      <!-- Pernas -->
      <rect x="20" y="40" width="5" height="12" rx="2.5" fill="#b45309"/>
      <rect x="38" y="40" width="5" height="12" rx="2.5" fill="#b45309"/>
      <!-- Corpo -->
      <ellipse cx="32" cy="36" rx="14" ry="8" fill="#d97706" stroke="#78350f" stroke-width="1.4"/>
      <ellipse cx="32" cy="38" rx="9" ry="4.5" fill="#fde68a" opacity="0.7"/>
      <!-- Coleira dourada -->
      <path d="M39 29 Q43 34 40 39" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
      <circle cx="43" cy="37" r="2.2" fill="#fde047"/>
      <!-- Cabeça e Orelhas -->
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

/* ÍCONES SVG BONITOS PARA TODAS AS 9 HABILIDADES */
function abilityIconSVG(id){
  switch(id){
    case 'bash': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_bash" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="50%" stop-color="#ffd54f"/><stop offset="100%" stop-color="#e65100"/></linearGradient></defs><path d="M20 4 L32 9 V20 C32 28 26 33 20 36 C14 33 8 28 8 20 V9 Z" fill="url(#ab_bash)" stroke="#4e2a00" stroke-width="2"/><path d="M20 9 L27 12 V20 C27 25 23 29 20 31 Z" fill="#fff" opacity=".35"/><path d="M14 20 L26 20 M20 14 L20 26" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
    case 'taunt': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#b71c1c" stroke="#ff8a80" stroke-width="2"/><path d="M12 13 L18 17 M28 13 L22 17" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="15" cy="19" r="2.2" fill="#ffd54f"/><circle cx="25" cy="19" r="2.2" fill="#ffd54f"/><path d="M14 27 Q20 22 26 27" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6 10 L10 14 M34 10 L30 14" stroke="#ffab40" stroke-width="2" stroke-linecap="round"/></svg>`;
    case 'quake': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_qk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffeb3b"/><stop offset="100%" stop-color="#d84315"/></linearGradient></defs><path d="M6 32 L14 16 L20 24 L26 12 L34 32 Z" fill="url(#ab_qk)" stroke="#4e1500" stroke-width="1.8"/><path d="M18 32 L21 22 L17 18 L22 10" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="20" cy="33" rx="15" ry="3.5" fill="none" stroke="#ffab40" stroke-width="2"/></svg>`;
    case 'multishot': return `<img src="./assets/skills/archer_multishot.png" alt="Multi-Tiro" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'trap': return `<img src="./assets/skills/archer_trap.png" alt="Armadilha" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'rain': return `<img src="./assets/skills/archer_rain.png" alt="Chuva de Flechas" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'fireball': return `<img src="./assets/skills/mage_fireball.png" alt="Bola de Fogo" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'nova': return `<img src="./assets/skills/mage_nova.png" alt="Nova de Gelo" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'meteor': return `<img src="./assets/skills/mage_meteor.png" alt="Meteoro" style="width:28px;height:28px;object-fit:contain;pointer-events:none"/>`;
    case 'wshield': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_ws" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient></defs><path d="M20 4 L32 9 V20 C32 28 26 34 20 37 C14 34 8 28 8 20 V9 Z" fill="url(#ab_ws)" stroke="#fffbeb" stroke-width="1.8"/><path d="M20 9 L28 12.5 V20 C28 25.5 24 30 20 32.5 C16 30 12 25.5 12 20 V12.5 Z" fill="#fef3c7" opacity=".4"/><circle cx="20" cy="20" r="4.5" fill="#fffbeb"/></svg>`;
    case 'wpull': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="rgba(56,189,248,.18)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3"/><path d="M7 11 L15 17 M33 11 L25 17 M7 29 L15 23 M33 29 L25 23" stroke="#bae6fd" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="20" r="5" fill="#38bdf8" stroke="#fff" stroke-width="1.6"/></svg>`;
    case 'mfire': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#ea580c" stroke="#fed7aa" stroke-width="2"/><circle cx="20" cy="19" r="7" fill="#fef08a"/></svg>`;
    case 'mnova': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="rgba(168,85,247,.25)" stroke="#c084fc" stroke-width="2.4"/><circle cx="20" cy="20" r="7" fill="#e9d5ff"/></svg>`;
    case 'mmeteor': return `<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="11" fill="#dc2626" stroke="#fde047" stroke-width="2"/><path d="M12 12 L20 20 L28 10" stroke="#fb923c" stroke-width="3" stroke-linecap="round"/></svg>`;
    case 'wult': return `<svg viewBox="0 0 40 40"><defs><linearGradient id="ab_wu" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="55%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><polygon points="20,3 24,25 20,32 16,25" fill="url(#ab_wu)" stroke="#fef3c7" stroke-width="1.2"/><rect x="13" y="23" width="14" height="3.2" rx="1.4" fill="#fde047" stroke="#78350f" stroke-width="1"/><ellipse cx="20" cy="34" rx="13" ry="3.2" fill="none" stroke="#f59e0b" stroke-width="2"/></svg>`;
    default: return '';
  }
}

/* SPRITES DE EQUIPAMENTOS (6 SLOTS + ARMA ADAPTADA À CLASSE) */
function getWeaponDisplay(cls, tierName){
  if(cls === 'archer') return { name: `Arco ${tierName}`, type:'bow' };


  if(cls === 'warrior') return { name: `Espada Grande ${tierName}`, type:'sword' };
  if(cls === 'mage') return { name: `Cajado ${tierName}`, type:'staff' };
  return { name: `Machado ${tierName}`, type:'axe' };
}
let _svgUid = 0;
function nextSvgId(p){ _svgUid = (_svgUid + 1) % 10000000; return p + '_' + _svgUid; }

function diaIconSVG(size=14){
  const sz = Math.max(Number(size) || 14, 15);
  return `<img class="rpg-ico" src="assets/ui/diamond.webp?v=2" alt="" width="${sz}" height="${sz}" decoding="async" style="width:${sz}px;height:${sz}px;object-fit:contain;vertical-align:-3px;display:inline-block;flex-shrink:0;">`;
}
function coinIconSVG(size=14){
  const sz = Math.max(Number(size) || 14, 15);
  return `<img class="rpg-ico" src="assets/ui/coin.webp" alt="" width="${sz}" height="${sz}" decoding="async" style="width:${sz}px;height:${sz}px;object-fit:contain;vertical-align:-3px;display:inline-block;flex-shrink:0;">`;
}
function bossCoinSVG(size=14){
  const id = nextSvgId('bcoin');
  return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(239,68,68,0.6))"><defs><radialGradient id="${id}g" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#d97706"/><stop offset="100%" stop-color="#451a03"/></radialGradient><radialGradient id="${id}c" cx="40%" cy="35%" r="65%"><stop offset="0%" stop-color="#f87171"/><stop offset="60%" stop-color="#b91c1c"/><stop offset="100%" stop-color="#450a0a"/></radialGradient></defs><circle cx="12" cy="12" r="10.2" fill="url(#${id}g)" stroke="#fde047" stroke-width="1"/><circle cx="12" cy="12" r="7.4" fill="url(#${id}c)" stroke="#450a0a" stroke-width="0.9"/><path d="M7.5 14.5 L8.5 9 L10.8 11.2 L12 8 L13.2 11.2 L15.5 9 L16.5 14.5 Z" fill="#fde047" stroke="#78350f" stroke-width="0.6" stroke-linejoin="round"/><rect x="7.5" y="15" width="9" height="1.6" rx="0.6" fill="#fef08a"/></svg>`;
}

function attrGemSVG(type, size=14){
  const id = nextSvgId('ag_' + type);
  if(type === 'atk'){
    return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(239,68,68,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fecaca"/><stop offset="45%" stop-color="#ef4444"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient></defs><polygon points="12,2 21,11 16,21 8,21 3,11" fill="url(#${id})" stroke="#fca5a5" stroke-width="1.1" stroke-linejoin="round"/><polygon points="12,5 17,11 14,18 10,18 7,11" fill="#f87171" opacity="0.7"/><polygon points="12,5 15,11 12,15 9,11" fill="#ffffff" opacity="0.45"/><line x1="12" y1="2" x2="12" y2="5" stroke="#fff" stroke-width="0.8" opacity="0.7"/></svg>`;
  }
  if(type === 'def'){
    return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(59,130,246,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#dbeafe"/><stop offset="45%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs><polygon points="7,3 17,3 21,8 21,16 17,21 7,21 3,16 3,8" fill="url(#${id})" stroke="#93c5fd" stroke-width="1.1" stroke-linejoin="round"/><polygon points="8.5,6.5 15.5,6.5 17.5,9 17.5,15 15.5,17.5 8.5,17.5 6.5,15 6.5,9" fill="#60a5fa" opacity="0.7"/><rect x="9.5" y="8.5" width="5" height="7" rx="1" fill="#ffffff" opacity="0.4"/></svg>`;
  }
  if(type === 'hp'){
    return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(34,197,94,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#dcfce7"/><stop offset="45%" stop-color="#22c55e"/><stop offset="100%" stop-color="#14532d"/></linearGradient></defs><polygon points="12,2 20,12 12,22 4,12" fill="url(#${id})" stroke="#86efac" stroke-width="1.1" stroke-linejoin="round"/><polygon points="12,5.5 16.5,12 12,18.5 7.5,12" fill="#4ade80" opacity="0.75"/><polygon points="12,7 14.5,11.5 12,14 9.5,11.5" fill="#ffffff" opacity="0.5"/></svg>`;
  }
  return `<svg class="rpg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="vertical-align:-2px;display:inline-block;flex-shrink:0;filter:drop-shadow(0 1px 3px rgba(250,204,21,0.65))"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef9c3"/><stop offset="45%" stop-color="#eab308"/><stop offset="100%" stop-color="#854d0e"/></linearGradient></defs><polygon points="12,2 18,6 22,12 18,18 12,22 6,18 2,12 6,6" fill="url(#${id})" stroke="#fef08a" stroke-width="1.1" stroke-linejoin="round"/><polygon points="12,5.5 16.5,9 16.5,15 12,18.5 7.5,15 7.5,9" fill="#fde047" opacity="0.75"/><polygon points="12,7 14,12 12,16 10,12" fill="#ffffff" opacity="0.55"/></svg>`;
}

function equipSprite(slot, tier, clsOverride, bracketIdx){
  const _bIds = ['b1','b20','b30','b40','b50','b60','b70','b80'];
  const _resolvedIdx = (typeof bracketIdx === 'number' && bracketIdx >= 0)
    ? Math.min(7, bracketIdx)
    : ((typeof shopBracketIdx === 'number' && shopBracketIdx >= 0)
      ? Math.min(7, shopBracketIdx)
      : 0);
  const _bId = _bIds[_resolvedIdx] || 'b1';
  const _cls = clsOverride || (typeof save !== 'undefined' && save && save.cls) || 'tank';
  if (typeof buildTierClassEquipSVG === 'function') {
    return buildTierClassEquipSVG(slot, _cls, _bId, 48);
  }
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

/* AUTH + SAVE */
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
function getPlayerUniqueId(){
  if(save.fbId) return 'fb_' + String(save.fbId);
  if(save.playerId && !/_NaN$/i.test(String(save.playerId))) return String(save.playerId);
  const base = (save.playerName || save.charName || 'heroi').toLowerCase().replace(/[^a-z0-9]/g,'') || 'heroi';
  const raw = String(hashPassword(base + '_' + (save.createdAt || Date.now()))).replace(/^h/i, '');
  const rnd = Math.random().toString(36).slice(2, 7);
  const gen = 'id_' + base + '_' + raw.slice(0, 5) + rnd;
  save.playerId = gen;
  return gen;
}

function hashPassword(s){ let h = 0; for(let i=0; i<s.length; i++){ h = ((h << 5) - h) + s.charCodeAt(i); h |= 0; } return 'h' + Math.abs(h).toString(16); }
function loadAccounts(){ try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}; } catch(e){ return {}; } }
let _saveAccTimer = null; function saveAccounts(a){ if(_saveAccTimer) clearTimeout(_saveAccTimer); _saveAccTimer = setTimeout(() => { _saveAccTimer = null; try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a)); } catch(e){} }, 120); }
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
  if(s.cls && s.cls !== 'archer' && s.cls !== 'warrior' ) s.cls = 'archer';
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
let _cloudSaveTimer = null;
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
    if(typeof requestIdleCallback === 'function'){ requestIdleCallback(() => doSend(), { timeout: 1200 }); } else { setTimeout(doSend, 80); }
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
  if(window._saveGameTimer) clearTimeout(window._saveGameTimer); window._saveGameTimer = setTimeout(() => { window._saveGameTimer = null; try { localStorage.setItem(SAVE_VERSION + key, JSON.stringify(save)); } catch(e){ toast('Sem espaço pra salvar'); } }, 140);
  syncCloudSave(false);
}

/* CLASSES */
const BASE = { hp:220, mp:140, def:25, dmg:24, atkCd:0.38, speed:185 };
const CLASSES = {
  archer: { name:'Arqueira', hp:BASE.hp, mp:BASE.mp, def:BASE.def, dmg:BASE.dmg, range:430, speed:BASE.speed, atkCd:BASE.atkCd, abilities:[{id:'multishot', name:'Multi-Tiro', cd:4, mp:20},{id:'trap', name:'Armadilha', cd:8, mp:30},{id:'rain', name:'Chuva Flechas', cd:16, mp:55}]},
  warrior: { name:'Guerreira', hp:Math.round(BASE.hp*1.28), mp:BASE.mp, def:Math.round(BASE.def*1.25), dmg:Math.round(BASE.dmg*1.12), range:145, speed:BASE.speed, atkCd:0.42, abilities:[{id:'wshield', name:'Escudo Real', cd:9, mp:25},{id:'wpull', name:'Atração', cd:8, mp:30},{id:'wult', name:'Espada Celeste', cd:15, mp:55}]},
  mage: { name:'Mago', hp:Math.round(BASE.hp*0.92), mp:Math.round(BASE.mp*1.35), def:Math.round(BASE.def*0.88), dmg:Math.round(BASE.dmg*1.20), range:420, speed:BASE.speed, atkCd:0.46, abilities:[{id:'mfire', name:'Explosão Ígnea', cd:5, mp:24},{id:'mnova', name:'Onda Arcana', cd:8, mp:32},{id:'mmeteor', name:'Meteoro', cd:14, mp:55}]},
};

/* INIMIGOS (DROP DE PEDRAS E GEMAS BEM MAIS DIFÍCIL) */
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

function playerScaleFactor(lvl){ return 1 + (lvl-1) * 0.15; }
function playerScaleDamage(lvl){ return 1 + (lvl-1) * 0.10; }
function xpNeeded(lvl){ return Math.floor(90 * Math.pow(lvl, 1.78)); }
function phaseHpScale(phase){ if(phase <= 5) return 1 + (phase-1) * 0.22; return 1.88 + (phase - 5) * 0.50; }
function phaseDmgScale(phase){ if(phase <= 5) return 1 + (phase-1) * 0.18; return 1.72 + (phase - 5) * 0.38; }

const LEVEL_BRACKETS = [
  { id:'b1',  idx:0, label:'Nv.1-20',  name:'Recruta',     levelMin:1,  bossHp:100000,  mult:1.0,  costMult:1.0 },
  { id:'b20', idx:1, label:'Nv.20-30', name:'Veterano',    levelMin:20, bossHp:240000,  mult:4.0,  costMult:1.4 },
  { id:'b30', idx:2, label:'Nv.30-40', name:'Guerreiro',   levelMin:30, bossHp:480000,  mult:16.0, costMult:1.9 },
  { id:'b40', idx:3, label:'Nv.40-50', name:'Campeão',     levelMin:40, bossHp:900000,  mult:65.0, costMult:2.5 },
  { id:'b50', idx:4, label:'Nv.50-60', name:'Mestre',      levelMin:50, bossHp:1600000, mult:250,  costMult:3.2 },
  { id:'b60', idx:5, label:'Nv.60-70', name:'Grão-Mestre', levelMin:60, bossHp:2800000, mult:850,  costMult:4.0 },
  { id:'b70', idx:6, label:'Nv.70-80', name:'Supremo',     levelMin:70, bossHp:4500000, mult:2600, costMult:5.0 },
];
function getBracketForLevel(lvl){
  let res = LEVEL_BRACKETS[0];
  for(const b of LEVEL_BRACKETS){ if(lvl >= b.levelMin) res = b; }
  return res;
}
function getBracketById(id){ return LEVEL_BRACKETS.find(b => b.id === id) || LEVEL_BRACKETS[0]; }

const TIERS = {
  white:  {name:'Branco',   color:'#dddddd', colorLight:'#ffffff', colorDark:'#7a7a7a'},
  yellow: {name:'Amarelo',  color:'#ffd700', colorLight:'#ffffa8', colorDark:'#9a7500'},
  purple: {name:'Roxo',     color:'#c77dff', colorLight:'#e9c4ff', colorDark:'#5a189a'},
  red:    {name:'Vermelho', color:'#ff4444', colorLight:'#ffaaaa', colorDark:'#8a0000'},
  green:  {name:'Verde',    color:'#4dff88', colorLight:'#a8ffc8', colorDark:'#157a3a'},
  orange: {name:'Laranja',  color:'#ff8b3d', colorLight:'#ffc088', colorDark:'#9a3f00'},
};
const TIER_ORDER = ['red'];

/* CUSTO BASE DOS EQUIPAMENTOS (ESCALA POR PATAMAR DE NÍVEL; VERMELHO EXIGE PEDRAS VERMELHAS RARAS) */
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

/* TODOS OS 6 EQUIPAMENTOS DÃO ATAQUE, DEFESA, MAGIA (MP), VIDA E VELOCIDADE DE ATAQUE */
const TIER_STATS = {
  white:  { dmg:5,   def:2,   mp:6,   hp:15,   atkSpd:3 },
  yellow: { dmg:11,  def:4,   mp:13,  hp:34,   atkSpd:5 },
  purple: { dmg:23,  def:9,   mp:27,  hp:72,   atkSpd:10 },
  red:    { dmg:48,  def:19,  mp:56,  hp:150,  atkSpd:18 },
  green:  { dmg:8,   def:3,   mp:9,   hp:24,   atkSpd:4 },
  orange: { dmg:85,  def:34,  mp:96,  hp:260,  atkSpd:24 },
};

/* GEMAS DE ATRIBUTO (ATÉ NÍVEL 10) */
const ATTR_GEMS = {
  atk: { key:'atk', name:'Gema de Ataque',   short:'Ataque',   get icon(){ return attrGemSVG('atk', 14); }, color:'#ff5252', stat:'dmg',    label:'⚔️' },
  def: { key:'def', name:'Gema de Defesa',   short:'Defesa',   get icon(){ return attrGemSVG('def', 14); }, color:'#448aff', stat:'def',    label:'🛡️' },
  hp:  { key:'hp',  name:'Gema de Vida',     short:'Vida',     get icon(){ return attrGemSVG('hp',  14); }, color:'#69f0ae', stat:'hp',     label:'❤️' },
  spd: { key:'spd', name:'Gema de Vel. Atk', short:'Vel. Atk', get icon(){ return attrGemSVG('spd', 14); }, color:'#ffd740', stat:'atkSpd', label:'⚡' },
};
const ATTR_GEM_ORDER = ['atk','def','hp','spd'];

function getAttrGemBonus(type, level){
  if(!level || level <= 0) return 0;
  const lvl = Math.min(MAX_GEM_LEVEL, level);
  const base = { atk: 18, def: 8, hp: 75, spd: 8 }[type] || 10;
  return Math.round(base * Math.pow(2.15, lvl - 1));
}

/* === FERREIRO: EVOLUIR EQUIPAMENTOS (+1 A +100 COM OURO) === */
const MAX_ENHANCE_LEVEL = 100;

function getItemBaseLevel(item){
  if(!item) return 1;
  if(item.bracketId){
    const m = String(item.bracketId).match(/(\d+)/);
    if(m) return Math.max(1, parseInt(m[1], 10));
  }
  const src = String(item.bracketLabel || item.name || '');
  const m2 = src.match(/Nv\.?\s*(\d+)/i);
  if(m2) return Math.max(1, parseInt(m2[1], 10));
  return 1;
}

function getEnhanceGoldCost(item, fromLvl){
  const enh = Math.max(0, fromLvl != null ? fromLvl : (item && item.enhance ? item.enhance : 0));
  const lv = getItemBaseLevel(item);
  const mult = 1 + Math.max(0, lv - 1) * 0.08 + (lv >= 20 ? 0.25 : 0);
  return Math.max(5, Math.round((5 + enh * 4 + Math.pow(enh, 1.58) * 1.15) * mult));
}

function getEnhanceTotalCost(item, count){
  const start = Math.max(0, item && item.enhance ? item.enhance : 0);
  const end = Math.min(MAX_ENHANCE_LEVEL, start + count);
  let total = 0;
  for(let i = start; i < end; i++) total += getEnhanceGoldCost(item, i);
  return { total, steps: end - start, target: end };
}

function itemSellGoldRefund(item){
  if(!item || !item.enhanceGoldSpent) return 0;
  return Math.floor(item.enhanceGoldSpent * 0.35);
}

function applyItemEnhanceBonus(item, res){
  const enh = item && item.enhance ? Math.min(MAX_ENHANCE_LEVEL, Math.max(0, Math.floor(item.enhance))) : 0;
  if(enh <= 0) return res;
  const pct = enh * 0.015;
  ['dmg','def','mp','hp'].forEach(k => {
    const base = (item.stats && item.stats[k]) ? item.stats[k] : 0;
    if(base > 0){
      const flat = k === 'hp' ? enh * 4 : (k === 'mp' ? enh * 2 : enh);
      res[k] = (res[k] || 0) + Math.round(base * pct + flat);
    }
  });
  return res;
}


function playEnhanceSfx(){
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    if(!window._enhAudioCtx) window._enhAudioCtx = new AC();
    const ctx = window._enhAudioCtx;
    if(ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    // Batida metálica de bigorna
    const o1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(1040, now);
    o1.frequency.exponentialRampToValueAtTime(1560, now + 0.06);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.22, now + 0.01);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    o1.connect(g1); g1.connect(ctx.destination);
    o1.start(now); o1.stop(now + 0.30);
    // Brilho agudo de evolução
    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(1320, now + 0.05);
    o2.frequency.exponentialRampToValueAtTime(2093, now + 0.22);
    g2.gain.setValueAtTime(0.001, now + 0.05);
    g2.gain.linearRampToValueAtTime(0.14, now + 0.08);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    o2.connect(g2); g2.connect(ctx.destination);
    o2.start(now + 0.05); o2.stop(now + 0.40);
  } catch(_e){}
}
window.enhanceItemByKey = enhanceItemByKey;

function enhanceEquipItem(itemRef, count){
  try {
    if(!itemRef || typeof save === 'undefined') return;
    const cur = Math.max(0, itemRef.enhance || 0);
    if(cur >= MAX_ENHANCE_LEVEL){
      toast('Máximo (+100)!', '#ffd54f');
      return;
    }
    const { total, steps, target } = getEnhanceTotalCost(itemRef, count || 1);
    if(steps <= 0) return;
    const gold = Number(save.gold) || 0;
    if(gold < total){
      toast(`Ouro insuficiente (${total.toLocaleString('pt-BR')})`, '#ff6b6b');
      return;
    }
    save.gold = gold - total;
    itemRef.enhance = target;
    itemRef.enhanceGoldSpent = (itemRef.enhanceGoldSpent || 0) + total;
    if(typeof state !== 'undefined' && state.player && typeof recalcPlayerStats === 'function'){
      recalcPlayerStats();
    }
    if(typeof persist === 'function') persist();
    playEnhanceSfx();
    if(typeof renderForgeEnhance === 'function') renderForgeEnhance(itemRef);
    if(typeof renderEquip === 'function') renderEquip();
    if(typeof updateHUD === 'function') updateHUD();
    const gEl = document.getElementById('forgeGold');
    if(gEl) gEl.textContent = (Number(save.gold) || 0).toLocaleString('pt-BR');
    const gEl2 = document.getElementById('forgeEnhGold');
    if(gEl2) gEl2.textContent = (Number(save.gold) || 0).toLocaleString('pt-BR');
    if(typeof toast === 'function') toast(`${getItemDisplayName(itemRef)}!`, '#4ade80');
  } catch(err) {
    if(typeof toast === 'function') toast('Erro: ' + (err && err.message ? err.message : err), '#ff6b6b');
  }
}

function enhanceItemByKey(kind, key, count){
  let it = null;
  if(kind === 'eq' && save.equipment) it = save.equipment[key];
  else if(kind === 'inv' && Array.isArray(save.inventory)) it = save.inventory[Number(key)];
  if(it) enhanceEquipItem(it, count);
}

function renderForgeEnhance(flashItem){
  const listEl = document.getElementById('forgeEnhanceList');
  const goldEl = document.getElementById('forgeEnhGold');
  const giSrc = document.getElementById('forgeGoldIco');
  const goldIco = giSrc ? giSrc.innerHTML : '';
  const giDst = document.getElementById('forgeEnhGoldIco');
  if(giDst && goldIco) giDst.innerHTML = goldIco;
  if(goldEl && typeof save !== 'undefined'){
    goldEl.textContent = (Number(save.gold) || 0).toLocaleString('pt-BR');
  }
  if(!listEl || typeof save === 'undefined') return;

  const entries = [];
  if(typeof ALL_SLOTS !== 'undefined' && save.equipment){
    ALL_SLOTS.forEach(s => {
      if(save.equipment[s]) entries.push({ key: s, item: save.equipment[s] });
    });
  }

  if(!entries.length){
    listEl.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:12px;padding:18px">Nenhum equipamento equipado.</div>';
    return;
  }

  const gold = Number(save.gold) || 0;
  const icoSm = goldIco
    ? goldIco.replace(/width="[^"]*"/g, 'width="13"').replace(/height="[^"]*"/g, 'height="13"')
    : '';

  listEl.innerHTML = entries.map(e => {
    const it = e.item;
    const enh = Math.max(0, it.enhance || 0);
    const isMax = enh >= MAX_ENHANCE_LEVEL;
    const isFlash = flashItem && flashItem === it;
    const nm = getItemDisplayName(it);
    const pic = (typeof equipSprite === 'function')
      ? equipSprite(it.slot, it.tier || 'white', null, it.bracketIdx)
      : '';

    const stNow = getItemTotalStats(it);
    const stNext = isMax ? stNow : getItemTotalStats(Object.assign({}, it, { enhance: enh + 1 }));
    const labels = [
      ['dmg', 'ATQ'],
      ['hp',  'HP'],
      ['def', 'DEF'],
      ['mp',  'MP'],
    ];
    const statChips = labels.map(([k, lbl]) => {
      const v = stNow[k] || 0;
      if(!v && !stNext[k]) return '';
      const d = (stNext[k] || 0) - v;
      const dHtml = d > 0 ? ` <span style="color:#4ade80;font-weight:800">(+${d})</span>` : '';
      return `<span style="background:rgba(30,41,59,0.88);padding:2px 6px;border-radius:6px;font-size:10.5px;color:#cbd5e1">${lbl} <b style="color:${isFlash?'#4ade80':'#fff'}">${v}</b>${dHtml}</span>`;
    }).filter(Boolean).join(' ');

    const cost = getEnhanceGoldCost(it, enh);
    const dis = isMax || gold < cost;
    const bg = dis ? 'rgba(100,116,139,0.3)' : 'linear-gradient(135deg,#f59e0b,#d97706)';
    const col = dis ? '#94a3b8' : '#fff';

    return `<div style="background:rgba(15,23,42,0.88);border:1.5px solid ${isFlash?'#4ade80':'rgba(245,158,11,0.42)'};border-radius:11px;padding:7px 10px;display:flex;align-items:center;gap:10px;transition:border-color .2s">`
      + `<div style="width:44px;height:44px;flex-shrink:0;border-radius:9px;background:rgba(2,6,23,0.8);border:1px solid rgba(148,163,184,0.28);display:flex;align-items:center;justify-content:center;overflow:hidden">${pic}</div>`
      + `<div style="flex:1;min-width:0">`
      + `<div style="font-size:12px;font-weight:800;color:#ffd740;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${nm}</div>`
      + `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${statChips}</div>`
      + `</div>`
      + (isMax
          ? `<div style="font-size:11px;font-weight:900;color:#4ade80;padding:6px 10px">MAX</div>`
          : `<button type="button" data-enh-slot="${e.key}" ${dis?'disabled':''} style="border:none;border-radius:9px;padding:7px 12px;font-size:11.5px;font-weight:800;background:${bg};color:${col};cursor:${dis?'not-allowed':'pointer'};display:flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0;min-width:74px;box-shadow:0 2px 6px rgba(0,0,0,0.35)"><span>Evoluir</span><span style="font-size:10px;display:inline-flex;align-items:center;gap:3px">${icoSm}${cost.toLocaleString('pt-BR')}</span></button>`)
      + `</div>`;
  }).join('');
  listEl.querySelectorAll('[data-enh-slot]').forEach(btn => {
    btn.style.touchAction = 'manipulation';
    btn.style.pointerEvents = btn.disabled ? 'none' : 'auto';
    btn.style.position = 'relative';
    btn.style.zIndex = '5';
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const slot = btn.getAttribute('data-enh-slot');
      if(slot && save && save.equipment && save.equipment[slot]){
        enhanceEquipItem(save.equipment[slot], 1);
      }
    });
  });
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
  applyItemEnhanceBonus(item, res);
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

function getItemDisplayName(item){
  if(!item) return '';
  const bTag = item.bracketLabel ? ` (${item.bracketLabel})` : '';
  if(item.slot === 'weapon'){
    const tName = (TIERS[item.tier] || TIERS.white).name;
    const bName = item.bracketName ? `${item.bracketName} ` : '';
    const _wv = getBracketVisual(item.bracketId);
    return getWeaponDisplay(save.cls || 'tank', `${bName}${_wv.colorName}`).name + bTag + (item.enhance > 0 ? ` +${item.enhance}` : '');
  }
  return item.name + (item.bracketLabel && !item.name.includes('Nv.') ? bTag : '') + (item.enhance > 0 ? ` +${item.enhance}` : '');
}


const BRACKET_VISUALS = {
  b1:  { colorName:'Branco',   color:'#e5e7eb', colorLight:'#ffffff', colorDark:'#6b7280', badge:'◆' },
  b20: { colorName:'Preto',    color:'#1f2937', colorLight:'#64748b', colorDark:'#030712', badge:'◈' },
  b30: { colorName:'Azul',     color:'#38bdf8', colorLight:'#bae6fd', colorDark:'#0369a1', badge:'✦' },
  b40: { colorName:'Verde',    color:'#4dff88', colorLight:'#a8ffc8', colorDark:'#157a3a', badge:'❖' },
  b50: { colorName:'Roxo',     color:'#c77dff', colorLight:'#e9c4ff', colorDark:'#5a189a', badge:'✧' },
  b60: { colorName:'Roxo',     color:'#a855f7', colorLight:'#e9d5ff', colorDark:'#4c1d95', badge:'❂' },
  b70: { colorName:'Amarelo',  color:'#ffd700', colorLight:'#ffffa8', colorDark:'#9a7500', badge:'♛' },
  b80: { colorName:'Vermelho', color:'#ff4444', colorLight:'#ffaaaa', colorDark:'#8a0000', badge:'✪' }
};
function getBracketVisual(bId){
  return BRACKET_VISUALS[bId] || BRACKET_VISUALS.b80;
}


function buildTierClassEquipSVG(slot, cls, bId, size){
  const _imgSz = Math.max(Number(size) || 34, 44);
  const _safeB = String(bId || "b1").replace(/[^a-z0-9_]/gi, "");
  const _safeC = String(cls || "archer").replace(/[^a-z0-9_]/gi, "");
  const _safeS = String(slot || "weapon").replace(/[^a-z0-9_]/gi, "");
  const _imgPath = (_safeS === "weapon" && _safeC !== "archer") ? ("assets/equip/" + _safeB + "_" + _safeC + "_weapon.webp") : ("assets/equip/" + _safeB + "_" + _safeS + ".webp");
  return "<img src=\"" + _imgPath + "\" alt=\"\" decoding=\"async\" style=\"width:" + _imgSz + "px;height:" + _imgSz + "px;object-fit:contain;display:block;\">";
}
function makeShopItem(bracket, tier, slot){
  const _vis0 = getBracketVisual(bracket && bracket.id);
  const tierData = { ...TIERS.red, name: _vis0.colorName, color: _vis0.color, colorLight: _vis0.colorLight, colorDark: _vis0.colorDark, badge: _vis0.badge };
  const baseStats = TIER_STATS.red;
  const _bVis = getBracketVisual(bracket && bracket.id);
  const stats = {
    dmg: Math.round(baseStats.dmg * bracket.mult),
    def: Math.round(baseStats.def * bracket.mult),
    mp: Math.round(baseStats.mp * bracket.mult),
    hp: Math.round(baseStats.hp * bracket.mult),
    atkSpd: Math.round(baseStats.atkSpd + bracket.idx * 4)
  };
  const baseP = GEM_COSTS[tier][slot];
  const yellowMult = bracket.idx >= 4 ? bracket.costMult * (1 + (bracket.idx - 3) * 0.65) : bracket.costMult;
  let redCost = 0;
  if(baseP.red){
    if(bracket.idx === 4) redCost = Math.round(baseP.red * 6.5);
    else if(bracket.idx === 5) redCost = Math.round(baseP.red * 10);
    else if(bracket.idx >= 6) redCost = Math.round(baseP.red * 14);
    else redCost = Math.round(baseP.red + (bracket.idx >= 2 ? bracket.idx - 1 : 0));
  }
  const price = {
    white: Math.round((baseP.white || 0) * bracket.costMult),
    green: Math.round((baseP.green || 0) * bracket.costMult),
    yellow: Math.round((baseP.yellow || 0) * yellowMult),
    red: redCost
  };
  if(tier === 'white'){
    if(bracket.idx === 3){ price.green = Math.max(price.green, 2); price.yellow = Math.max(price.yellow, 1); }
    else if(bracket.idx === 4){ price.green = Math.max(price.green, 4); price.yellow = Math.max(price.yellow, 1); price.red = Math.max(price.red, 1); }
    else if(bracket.idx === 5){ price.green = Math.max(price.green, 6); price.yellow = Math.max(price.yellow, 2); price.red = Math.max(price.red, 1); }
    else if(bracket.idx >= 6){ price.green = Math.max(price.green, 9); price.yellow = Math.max(price.yellow, 3); price.red = Math.max(price.red, 2); }
  } else if(tier === 'yellow' && bracket.idx >= 4){
    price.red = Math.max(price.red, bracket.idx - 2);
  } else if(tier === 'purple' && bracket.idx >= 4){
    price.red = Math.max(price.red, (bracket.idx - 2) * 2);
  }
  price.white = (price.white || 0) * 2;
  price.green = (price.green || 0) * 2;
  price.yellow = (price.yellow || 0) * 2;
  price.red = (price.red || 0) * 2;
  const fixedNames = {
    weapon: `Arma ${bracket.name} ${tierData.name}`,
    armor: `Peitoral ${bracket.name} ${tierData.name}`,
    ornament: `Ornamento ${bracket.name} ${tierData.name}`,
    helmet: `Capacete ${bracket.name} ${tierData.name}`,
    necklace: `Colar ${bracket.name} ${tierData.name}`,
    ring: `Anel ${bracket.name} ${tierData.name}`
  };
  return {
    id: `shop_${bracket.id}_${tier}_${slot}`,
    bracketId: bracket.id, bracketIdx: bracket.idx, bracketLabel: bracket.label, bracketName: bracket.name,
    tier, slot, name: fixedNames[slot], stats, price, levelMin: bracket.levelMin, fromShop: true,
    sockets:{atk:0,def:0,hp:0,spd:0}
  };
}
function buildShopCatalog(){
  const catalog = [];
  for(const bracket of LEVEL_BRACKETS){
    for(const tier of TIER_ORDER){
      for(const slot of ALL_SLOTS){
        catalog.push(makeShopItem(bracket, tier, slot));
      }
    }
  }
  return catalog;
}
const SHOP_CATALOG = buildShopCatalog();

function canAffordGems(price){ return save.gems.white >= (price.white||0) && save.gems.green >= (price.green||0) && save.gems.yellow >= (price.yellow||0) && save.gems.red >= (price.red||0); }
function payGems(price){ save.gems.white -= (price.white||0); save.gems.green -= (price.green||0); save.gems.yellow -= (price.yellow||0); save.gems.red -= (price.red||0); }

function rollGemDrop(type){
  const _rawDrop = ENEMY_TYPES[type].stoneDrop; const _dMult = (typeof state !== 'undefined' && state.mode === 'campaign') ? 0.5 : 1; const cfg = _rawDrop ? { white: _rawDrop.white * _dMult, green: _rawDrop.green * _dMult, yellow: _rawDrop.yellow * _dMult, red: _rawDrop.red * _dMult } : _rawDrop;
  const d = {white:0, green:0, yellow:0, red:0};
  if(type === 'boss'){
    d.white = Math.random() < 0.25 ? 1 : 0;
    if(Math.random() < cfg.g * 0.15) d.green = 1;
    if(Math.random() < cfg.y * 0.25) d.yellow = 1;
    if(Math.random() < cfg.r * 0.18) d.red = 1;
    return d;
  }
  if(Math.random() < cfg.w * 0.10) d.white = 1;
  if(cfg.g > 0 && Math.random() < cfg.g * 0.08) d.green = 1;
  if(cfg.y > 0 && Math.random() < cfg.y * 0.15) d.yellow = 1;
  if(cfg.r > 0 && Math.random() < cfg.r * 0.10) d.red = 1;
  return d;
}
function rollAttrGemDrop(type){
  const chance = (ENEMY_TYPES[type].gemChance || 0.03) * 0.20;
  if(Math.random() < chance){
    return [ATTR_GEM_ORDER[Math.floor(Math.random()*ATTR_GEM_ORDER.length)]];
  }
  return [];
}
function addAttrGem(type, level, amount){
  if(!save.attrGems[type]) save.attrGems[type] = {};
  save.attrGems[type][level] = (save.attrGems[type][level] || 0) + amount;
}
function addGems(d){ save.gems.white += d.white || 0; save.gems.green += d.green || 0; save.gems.yellow += d.yellow || 0; save.gems.red += d.red || 0; }
function stoneDiamond(color, size=14){
  const ok = (color === "white" || color === "green" || color === "yellow" || color === "red") ? color : "white";
  const sz = Math.max(Number(size) || 14, 15);
  return `<img class="stone-dia" src="assets/ui/stone_${ok}.webp" alt="" width="${sz}" height="${sz}" decoding="async" style="width:${sz}px;height:${sz}px;object-fit:contain;vertical-align:-3px;display:inline-block;flex-shrink:0;">`;
}
function gemSummary(d){ const parts = []; if(d.white) parts.push(d.white + '♦B'); if(d.green) parts.push(d.green + '♦V'); if(d.yellow) parts.push(d.yellow + '♦A'); if(d.red) parts.push(d.red + '♦R'); return parts.join(' '); }
function gemSummaryHtml(d){ const parts = []; if(d.white) parts.push(d.white + stoneDiamond('white',13)); if(d.green) parts.push(d.green + stoneDiamond('green',13)); if(d.yellow) parts.push(d.yellow + stoneDiamond('yellow',13)); if(d.red) parts.push(d.red + stoneDiamond('red',13)); return parts.join(' '); }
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

/* ESTADO */
const state = {
  player:null, enemies:[], projectiles:[], enemyProjectiles:[], particles:[], damageNums:[], fx:[], floatingTexts:[], traps:[],
  ambientParticles: [],
  camera:{x:0,y:0,shake:0}, input:{joy:{x:0,y:0}}, keys:{}, time:0, lastT:0,
  phase:1, transitioning:false, phaseInProgress:false, gameStarted:false, gameOver:false,
  tierFilter: 'white', bracketFilter: 'b1', worldSeed: Math.random() * 1000,
  mode: 'campaign', dailyBossTimer: 60, dailyBossDamage: 0, dailyBossMaxHp: 100000,
  ghosts: [], aim: null, brawlStreak: 0, brawlMultiKill: 0, brawlLastKillTime: 0, brawlTotalKills: 0, arenaBlueKills: 0, arenaRedKills: 0
};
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
function createEnemy(type, x, y, phase){
  const t = ENEMY_TYPES[type];
  const pLvl = (typeof save !== 'undefined' && save.level) ? save.level : 1;
  const lv40Hp = pLvl >= 40 ? (1 + (pLvl - 39) * 0.06) : 1;
  const lv40Dmg = pLvl >= 40 ? (1 + (pLvl - 39) * 0.045) : 1;
  const lv40Spd = pLvl >= 40 ? Math.min(1.65, 1.30 + (pLvl - 40) * 0.01) : 1;
  let hp = Math.round(t.hp * phaseHpScale(phase) * lv40Hp);
  if(type === 'boss') hp = Math.round(hp * 0.78);
  let dmg = t.dmg * phaseDmgScale(phase) * lv40Dmg;
  if(type === 'boss' && phase >= 10) dmg *= 2;
  let atkCooldown = t.atkCd || 2.0;
  let projSpeed = t.projSpeed || 0;
  if(t.ranged){
    if(type === 'boss'){
      if(phase >= 40) atkCooldown = Math.max(1.6, atkCooldown * 0.68);
    } else {
      if(phase >= 40){ atkCooldown = Math.max(0.85, atkCooldown * 0.52); projSpeed = Math.round(projSpeed * 1.32); }
      else if(phase >= 20){ atkCooldown = Math.max(1.05, atkCooldown * 0.70); projSpeed = Math.round(projSpeed * 1.18); }
    }
  }
  x = Math.max(MAP_BOUNDS.minX + 80, Math.min(MAP_BOUNDS.maxX - 80, x));
  y = Math.max(MAP_BOUNDS.minY + 80, Math.min(MAP_BOUNDS.maxY - 80, y));
  let bossSpec = null;
  let displayName = t.name;
  let walkStyle = t.ranged ? 'strafe' : 'charge';
  let homingTurnRate = (state.mode === 'campaign' && t.ranged) ? 0.42 : 0;
  if (type === 'boss') {
    const bossIdx = ((Math.max(1, Math.floor(phase / 5)) - 1) % CAMPAIGN_BOSS_LIST.length);
    bossSpec = CAMPAIGN_BOSS_LIST[bossIdx];
    displayName = bossSpec.name;
    walkStyle = bossSpec.walk;
    homingTurnRate = bossSpec.homing ? Math.min(0.68, bossSpec.homing * 0.32) : 0;
  }
  return { type, x, y, r:t.r, hp, maxHp:hp, dmg, speed:Math.round(t.speed * lv40Spd), xp:Math.max(1, Math.round(t.xp * 0.28 * (1 + (phase-1)*0.06))), color:t.color, body:t.body, accent:t.accent, name:displayName, atkCd:0, hitFlash:0, stun:0, slow:0, summonCd:8, specialCd:4.5, atkCount:0, walkAnim:0, facing:0, ranged: !!t.ranged, isPuller: !!t.isPuller, atkRange: t.atkRange || 0, atkCooldown, projSpeed, projDmgRatio: t.projDmgRatio || 0, projColor: t.projColor || '#ff4444', bossSpec, walkStyle, homingTurnRate };
}

/* UTILS */
const rand = (a,b) => a + Math.random()*(b-a);
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
function toast(m, color){ const el = document.getElementById('toast'); el.innerHTML = m; el.style.color = color || '#fff'; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(()=>{ el.classList.remove('show'); el.style.color = '#fff'; }, 2500); }
function showWave(t){ const el = document.getElementById('wave'); el.textContent = t; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 1800); }
function flashScreen(){ const el = document.getElementById('wave-flash'); el.classList.add('show'); setTimeout(()=>el.classList.remove('show'), 200); }
function particle(x, y, color, count=1, speed=80, life=0.5){ for(let i=0;i<count;i++){ const a = rand(0, Math.PI*2), s = rand(speed*0.5, speed); state.particles.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, color, life, maxLife:life, r:rand(1.5,3.5)}); } }
function damageNum(x, y, val, color='#fff'){ state.damageNums.push({x, y, vy:-60, life:0.9, val, color}); }
function floatText(x, y, text, color='#fff'){ state.floatingTexts.push({x, y, life:1.2, text, color, vy:-30}); }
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

/* COMBATE */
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
function dealDamage(target, amount, killer){
  if(target.hp <= 0) return;
  if(target.dashing > 0) return;
  if(target.buffs && target.buffs.warriorShield > 0){
    const nowMs = performance.now();
    if(!target._lastImmuneFloat || nowMs - target._lastImmuneFloat > 450){
      target._lastImmuneFloat = nowMs;
      floatText(target.x, target.y - 28, '🛡️ IMUNE', '#fde047');
    }
    return;
  }
  if(state.mode === 'brawl'){
    const killerTeam = (!killer || killer.isPlayer) ? 'blue' : (killer.team || 'red');
    const targetTeam = target.isPlayer ? 'blue' : (target.team || 'red');
    if(killerTeam === targetTeam) return;
  }
  if(state.mode === 'sanctuary' && target.isSanctuaryMob && target.sancZone && state.player){
    if(Math.hypot(state.player.x - target.sancZone.x, state.player.y - target.sancZone.y) > target.sancZone.r) return;
  }
  if(state.mode === 'dungeon'){
    const killerIsFriendly = !killer || killer.isPlayer || killer.isDungeonAlly;
    const targetIsFriendly = target.isPlayer || target.isDungeonAlly;
    if(killerIsFriendly && targetIsFriendly) return;
  }
  const actual = target.def ? applyDefense(amount, target.def) : amount;
  if(target.isDungeonBoss && state.mode === 'dungeon'){
    target.hp = Math.max(1, target.hp - actual);
    target.hitFlash = 0.12;
    if(!killer || killer.isPlayer){
      state.dungeonPendingDamage = (state.dungeonPendingDamage || 0) + actual;
    }
    damageNum(target.x + rand(-16,16), target.y - 32, Math.round(actual), '#ffd54f');
    particle(target.x, target.y, '#ff5252', 6, 110, 0.35);
    if(typeof flushDungeonSync === 'function') flushDungeonSync();
    return;
  }
  if(target.isDailyBoss){
    state.dailyBossDamage = Math.min(state.dailyBossMaxHp, state.dailyBossDamage + actual);
    target.hp = Math.max(0, state.dailyBossMaxHp - state.dailyBossDamage);
    target.hitFlash = 0.12;
    damageNum(target.x + rand(-16,16), target.y - 32, Math.round(actual), '#ffd54f');
    particle(target.x, target.y, '#ff5252', 6, 110, 0.35);
    Audio.sfx.hit();
    if(state.dailyBossDamage >= state.dailyBossMaxHp) finishDailyBoss();
    return;
  }
  target.hp -= actual; target.hitFlash = 0.15;
  damageNum(target.x + rand(-10,10), target.y - 20, Math.round(actual), target.isPlayer ? '#ff9999' : '#fff');
  particle(target.x, target.y, target.color, 5, 100, 0.4);
  if(target.isPlayer){ Audio.sfx.playerHurt(); } else if(!killer || killer.isPlayer){ Audio.sfx.hit(); }
  if(target.hp <= 0) killEntity(target, killer);
}
function processLevelUps(){
  let leveled = 0;
  while(save.level < MAX_PLAYER_LEVEL){
    const need = xpNeeded(save.level);
    if(save.xp >= need){ save.xp -= need; save.level++; leveled++; } else break;
  }
  if(leveled > 0 && state.player){
    const st = calcPlayerStats(state.player.cls);
    state.player.maxHp = st.hpMax; state.player.hp = st.hpMax;
    state.player.maxMp = st.mpMax; state.player.mp = st.mpMax;
    state.player.dmg = st.dmg; state.player.def = st.def; state.player.atkCd = st.atkCd; state.player.atkSpd = st.atkSpd; state.player.speed = st.speed;
    floatText(state.player.x, state.player.y - 40, 'NÍVEL ' + save.level + '!', '#ffd700');
    toast('Subiu para Lv ' + save.level);
    Audio.sfx.levelUp();
    updateHUD();
    if(window._lvlPersistT) clearTimeout(window._lvlPersistT);
    window._lvlPersistT = setTimeout(() => { window._lvlPersistT = null; try { persist(); } catch(_){} }, 700);
  }
}
function killEntity(e, killer){
  particle(e.x, e.y, e.color || '#ffd740', 22, 200, 0.75);
  if(e.isPlayer){ playerDeath(); return; }
  if(e.isBrawlHero && state.mode === 'brawl'){
    const killerIsPlayer = !killer || killer.isPlayer;
    const deadTeam = e.team || 'red';
    state.enemies = state.enemies.filter(en => en !== e);
    if(deadTeam === 'red') state.arenaBlueKills = (state.arenaBlueKills || 0) + 1;
    else state.arenaRedKills = (state.arenaRedKills || 0) + 1;

    if(killerIsPlayer && deadTeam === 'red'){
      save.duelWins = (save.duelWins || 0) + 1;
      save.gold += 35;
      if(state.player && state.player.hp > 0){
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.maxHp * 0.2);
      }
      triggerMLKillEffect(e.name || 'Rival');
      updateHUD();
      persist();
      syncOnlineProfile();
    } else {
      const kName = killer ? (killer.name || 'Aliado') : 'Aliado';
      toast(`⚔️ ${kName} eliminou ${e.name || 'Rival'}!`, deadTeam === 'red' ? '#38bdf8' : '#f87171');
    }
    const { blueAlive, redAlive } = getArena3v3AliveCounts();
    if(redAlive <= 0){ finishArena3v3('blue'); }
    else if(blueAlive <= 0){ finishArena3v3('red'); }
    return;
  }
  Audio.sfx.enemyDeath();
  ensureWeeklyEvent();
  save.totalKills = (save.totalKills || 0) + 1;
  save.weeklyKills = (save.weeklyKills || 0) + 1;
  if(save.clanId){
    const _td = getTodayStr();
    if(save.clanDailyDate !== _td){ save.clanDailyDate = _td; save.clanDailyKills = 0; }
    save.clanDailyKills = (save.clanDailyKills || 0) + 1;
    save.clanCoins = (save.clanCoins || 0) + 1;
    save.clanTotalCoinsEarned = Math.max(save.clanTotalCoinsEarned || 0, (save.clanCoins || 0) - 1) + 1;
    floatText(e.x, e.y - 84, '+1 🛡️ Moeda do Clã', '#fbbf24');
  }
  if(Math.random() < 0.55) save.gold += Math.max(1, Math.round(rand(1, 2) * (1 + (save.level - 1) * 0.06)));
  save.xp += Math.round(e.xp * 3);
  damageNum(e.x, e.y - 30, '+'+e.xp+' XP', '#ffd700');

  const gems = rollGemDrop(e.type); addGems(gems);
  const stoneStr = gemSummary(gems);
  if(stoneStr) floatText(e.x, e.y - 50, '🪨 ' + stoneStr, '#fff');
  if(gems.red > 0) toast(stoneDiamond('red',14) + ' Pedra Vermelha Rara!', '#ff4444');

  const attrDrops = rollAttrGemDrop(e.type);
  if(attrDrops.length > 0){
    for(const gType of attrDrops){
      addAttrGem(gType, 1, 1);
      const info = ATTR_GEMS[gType];
      floatText(e.x + rand(-15,15), e.y - 68, `✦ Gema ${info.short} Nv.1`, info.color);
      toast(`Dropou ${info.icon} ${info.name} Nv.1!`, info.color);
    }
  }

  if(state.player && state.player.hp > 0){ state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.maxHp * 0.015); }
  processLevelUps();
  updateHUD();
  persist();
  state.enemies = state.enemies.filter(en => en !== e);
  if(e.isTowerBoss && state.mode === 'tower'){
    finishTowerFloor(e.towerFloor || (save.towerFloor || 1));
  }
  if(e.isDuelRival && state.mode === 'duel'){
    finishOnlineDuel(e.rivalData);
  }
  if(e.isSanctuaryMob && state.mode === 'sanctuary'){
    handleSanctuaryMobKill(e);
  }
}
function getArena3v3AliveCounts(){
  const blueAllies = state.enemies.filter(en => en.hp > 0 && en.isBrawlHero && en.team === 'blue').length;
  const bluePlayer = (state.player && state.player.hp > 0) ? 1 : 0;
  const redAlive = state.enemies.filter(en => en.hp > 0 && en.isBrawlHero && en.team === 'red').length;
  return { blueAlive: blueAllies + bluePlayer, redAlive };
}
function finishArena3v3(winnerTeam){
  if(state.transitioning) return;
  state.transitioning = true;
  state.arenaSpectating = false;
  document.getElementById('game').classList.remove('spectating');
  document.getElementById('stun-vignette').classList.remove('show');
  if(winnerTeam === 'blue'){
    Audio.sfx.phaseComplete();
    save.duelWins = (save.duelWins || 0) + 1;
    save.gold = (save.gold || 0) + 100;
    persist();
    syncOnlineProfile();
    updateHUD();
    showWave('🏆 VITÓRIA DO TIME AZUL!');
  } else {
    Audio.sfx.gameOver();
    persist();
    showWave('💀 DERROTA NA ARENA 3V3!');
  }
  setTimeout(() => {
    state.gameStarted = false;
    state.gameOver = true;
    Audio.stopMusic();
    const title = document.getElementById('duelResultTitle');
    const body = document.getElementById('duelResultBody');
    const rBox = document.getElementById('duelResultRematchBox');
    const acts = document.getElementById('duelResultActions');
    if(title){
      title.textContent = winnerTeam === 'blue' ? '🏆 VITÓRIA NA ARENA 3V3!' : '💀 DERROTA NA ARENA 3V3!';
      title.style.color = winnerTeam === 'blue' ? '#7ce8ff' : '#f87171';
    }
    if(body){
      body.innerHTML = winnerTeam === 'blue'
        ? `🏆 <b>Time Azul venceu a Arena 3v3!</b><br>Todos os 3 oponentes foram eliminados!<br><br>${coinIconSVG(14)} <b>+100 Ouro</b> • <b>+1 Vitória</b><br>🏆 Troféus / Vitórias no Perfil: <b>${save.duelWins}</b>`
        : `Todos os 3 heróis do Time Azul foram eliminados!<br>Deseja pedir revanche ou sair da arena?`;
    }
    if(rBox){ rBox.style.display = 'none'; rBox.innerHTML = ''; rBox.dataset.invId = ''; }
    if(acts){
      acts.innerHTML = `<button type="button" class="btn-primary" onclick="requestArenaRematch()">🔄 Duelar de Novo</button><button type="button" class="btn-secondary" onclick="leaveArenaFromResult()">🚪 Sair</button>`;
    }
    openModal('duelResultModal');
    startArenaResultPoll();
  }, 3000);
}
function playerDeath(){
  if(state.mode === 'sanctuary'){
    if(state._sanctuaryRespawning) return;
    state._sanctuaryRespawning = true;
    state.playerDying = true;
    if(state.player){
      state.player.hp = 0;
      state.player.stun = 0;
      state.player.dashing = 0;
    }
    state.gameOver = false;
    state.gameStarted = true;
    document.getElementById('stun-vignette').classList.remove('show');
    toast('Você caiu! Voltando à Praça Segura em 5s...', '#fbbf24');
    setTimeout(() => {
      state._sanctuaryRespawning = false;
      state.playerDying = false;
      if(state.mode === 'sanctuary' && state.player){
        const safeHpMax = Number(state.player.hpMax || state.player.maxHp) || 1179;
        const safeMpMax = Number(state.player.mpMax || state.player.maxMp) || 527;
        state.player.hpMax = safeHpMax;
        state.player.mpMax = safeMpMax;
        state.player.hp = safeHpMax;
        state.player.mp = safeMpMax;
        state.player.vx = 0;
        state.player.vy = 0;
        state.player.dead = false;
        state.player.x = 0;
        state.player.y = 0;
        state.player.stun = 0;
        state.player.dashing = 0;
        if(typeof archer3d !== 'undefined' && archer3d && archer3d.mesh){
          archer3d.mesh.visible = true;
        }
        toast('Você voltou para a Praça Segura do Santuário!', '#fbbf24');
      }
    }, 5000);
    return;
  }
  if(state.mode === 'dungeon'){
    if(state.player){ state.player.hp = 0; state.player.dashing = 0; state.player.stun = 0; }
    document.getElementById('stun-vignette').classList.remove('show');
    const aliveAllies = state.enemies.filter(en => en.isDungeonAlly && en.hp > 0).length;
    if(aliveAllies > 0){
      state.dungeonSpectating = true;
      state.gameOver = false;
      state.gameStarted = true;
      document.getElementById('game').classList.add('spectating');
      toast('👁️ Você caiu! Assistindo seus aliados na Masmorra...', '#7ce8ff');
      if(typeof flushDungeonSync === 'function') flushDungeonSync();
      return;
    }
    if(typeof flushDungeonSync === 'function') flushDungeonSync();
    finishDungeonRun(false);
    return;
  }
  if(state.mode === 'brawl'){
    if(state.player){ state.player.hp = 0; state.player.dashing = 0; state.player.stun = 0; }
    state.brawlStreak = 0; state.brawlMultiKill = 0;
    document.getElementById('stun-vignette').classList.remove('show');
    const { blueAlive } = getArena3v3AliveCounts();
    if(blueAlive > 0){
      state.arenaSpectating = true;
      state.gameOver = false;
      state.gameStarted = true;
      document.getElementById('game').classList.add('spectating');
      toast('👁️ Você caiu! Assistindo seu time até o fim da batalha...', '#7ce8ff');
      return;
    }
    finishArena3v3('red');
    return;
  }
  if(state.playerDying || state.gameOver) return;
  if(state.player){ state.player.hp = 0; state.player.dashing = 0; state.player.stun = 0; }
  Audio.sfx.gameOver();
  document.getElementById('stun-vignette').classList.remove('show');
  persist();
  if(state.mode === 'duel'){
    if (archer3d.ready && archer3d.archer && typeof archer3d.archer.triggerDeath === 'function') archer3d.archer.triggerDeath();
    state.gameOver = true;
    stopDuelTimers();
    stopDuel1v1RematchPoll();
    showWave('💀 VOCÊ FOI DERROTADO!');
    setTimeout(() => {
      state.gameStarted = false;
      Audio.stopMusic();
      document.getElementById('goText').textContent = 'Você foi derrotado no Duelo 1v1! Volte para a sala de duelos para desafiar novamente.';
      const gBox = document.getElementById('goRematchBox');
      if(gBox){ gBox.style.display = 'none'; gBox.innerHTML = ''; gBox.dataset.invId = ''; }
      document.getElementById('gameOverModal').classList.add('show');
    }, 3000);
    return;
  }
  state.playerDying = true;
  state.gameOver = false;
  state.gameStarted = true;
  if (archer3d.ready && archer3d.archer && typeof archer3d.archer.triggerDeath === 'function') {
    archer3d.archer.triggerDeath();
  }
  showWave('💀 VOCÊ MORREU!');
  const dieMode = state.mode;
  const diePhase = state.phase;
  setTimeout(() => {
    if(!state.playerDying) return;
    state.playerDying = false;
    state.gameOver = true;
    state.gameStarted = false;
    Audio.stopMusic();
    if(dieMode === 'tower'){
      document.getElementById('goText').textContent = 'Você caiu no Piso ' + (save.towerFloor || 1) + ' da Torre dos Chefões. Desvie das habilidades e tente novamente!';
    } else {
      document.getElementById('goText').textContent = 'Você chegou à FASE ' + diePhase + ' no nível ' + save.level + '. Tudo mantido — tente de novo!';
    }
    const gBox = document.getElementById('goRematchBox');
    if(gBox){ gBox.style.display = 'none'; gBox.innerHTML = ''; }
    document.getElementById('gameOverModal').classList.add('show');
  }, 2400);
}
function respawnInPhase(){
  document.getElementById('gameOverModal').classList.remove('show');
  if (archer3d.ready && archer3d.archer && typeof archer3d.archer.resetDeath === 'function') archer3d.archer.resetDeath();
  if(state.mode === 'tower'){
    startTowerFloor();
    return;
  }
  if(state.mode === 'brawl'){
    enterBattleArena();
    return;
  }
  if(state.mode === 'duel'){
    stopDuelTimers();
    stopDuel1v1RematchPoll();
    returnToLobbyFromDeath();
    openOnlineModal();
    switchOnlineTab('duel');
    return;
  }
  state.gameOver = false;
  state.gameStarted = true;
  state.transitioning = false;
  state.phaseInProgress = false;
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = [];
  state.fx = []; state.traps = []; state.particles = [];
  state.player = createPlayer(save.cls);
  buildAbilities();
  Audio.startMusic();
  startPhase(state.phase);
  toast('De volta à FASE ' + state.phase + '!', '#8bd48b');
}
function returnToLobbyFromDeath(){
  if (archer3d.ready && archer3d.archer && typeof archer3d.archer.resetDeath === 'function') archer3d.archer.resetDeath();
  clearBattle3DScene();
  if(typeof leaveSanctuary === 'function') leaveSanctuary(); if(typeof stopDuelTimers==='function') stopDuelTimers(); if(typeof stopDuel1v1RematchPoll==='function') stopDuel1v1RematchPoll();
  document.getElementById('gameOverModal').classList.remove('show');
  Audio.sfx.click();
  Audio.stopMusic();
  state.gameOver = false;
  state.playerDying = false;
  state.gameStarted = false;
  state.transitioning = false;
  state.phaseInProgress = false;
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = [];
  state.fx = []; state.traps = []; state.particles = [];
  state.player = null;
  document.getElementById('game').classList.remove('in-battle');
  showModePicker();
}

/* DASH */
function tryDash(){
  const p = state.player;
  if(!p || p.hp <= 0 || state.gameOver || !state.gameStarted) return false;
  if(p.stun > 0 || p.dashCd > 0) return false;
  let dx = 0, dy = 0;
  let jx = state.input.joy.x, jy = state.input.joy.y; if (typeof archer3d === "object" && archer3d && archer3d.freeCamInit && typeof archer3d.camYaw === "number") { const cy = archer3d.camYaw, fwd = -jy, str = jx; jx = Math.sin(cy) * fwd - Math.cos(cy) * str; jy = Math.cos(cy) * fwd + Math.sin(cy) * str; }
  if(Math.hypot(jx, jy) > 0.12){ dx = jx; dy = jy; }
  else { dx = Math.cos(p.facing); dy = Math.sin(p.facing); }
  const m = Math.hypot(dx, dy);
  if(m === 0) return false;
  p.dashVx = (dx/m) * (DASH_DIST / DASH_DUR);
  p.dashVy = (dy/m) * (DASH_DIST / DASH_DUR);
  p.dashing = DASH_DUR;
  p.dashCd = DASH_CD;
  if (shouldUseArcher3D(p) && archer3d.archer && !getActiveMount()) archer3d.archer.triggerDash();
  Audio.sfx.dash();
  particle(p.x, p.y, '#8bd4ff', 20, 200, 0.5);
  state.fx.push({type:'dash', from:{x:p.x, y:p.y}, to:{x:p.x + (dx/m)*DASH_DIST, y:p.y + (dy/m)*DASH_DIST}, life:0.35, maxLife:0.35, color:'#8bd4ff'});
  return true;
}
function updateDashButton(){
  const btn = document.getElementById('dashBtn');
  if(!btn || !state.player) return;
  const cd = state.player.dashCd || 0;
  const cdEl = btn.querySelector('.cd');
  btn.classList.toggle('disabled', cd > 0 || state.player.stun > 0);
  if(cd > 0){ cdEl.style.display = 'flex'; cdEl.textContent = Math.ceil(cd); }
  else { cdEl.style.display = 'none'; }
}

/* ATAQUE BÁSICO MANUAL */
function tryBasicAttack(){ if(typeof state !== 'undefined' && state && (state.playerDying || !state.player || (state.player.hp || 0) <= 0)) return false;
  const p = state.player;
  if(!p || state.gameOver || !state.gameStarted) return false;
  if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)) return false;
  if(p.stun > 0) return false;
  if((p.manualAtkCd || 0) > 0) return false;
  p.manualAtkCd = p.atkCd;
  p.atkAnim = 0.24;
  let target = null;
  const mode = save.atkMode || 'nearest';
  if(mode === 'facing'){ target = null; }
  else if(mode === 'lowhp'){
    let lowest = Infinity;
    for(const e of state.enemies){ if(!isHostileToPlayer(e)) continue; if(dist(e, p) <= p.range && e.hp < lowest){ lowest = e.hp; target = e; } }
  } else { target = nearestEnemy(p, p.range); }
  let ang;
  if(target){ ang = Math.atan2(target.y - p.y, target.x - p.x); p.facing = ang; }
  else { ang = p.facing; }
  const mult = p.buffs.dmg > 0 ? 1.4 : 1;
  if(p.range > 150){
    const isArcher = p.cls === 'archer';
    const isMage = p.cls === 'mage';
    const use3D = (isArcher || isMage) && shouldUseArcher3D(p);
    if (use3D) triggerArcher3DAttack(ang, false);
    const basicPr = {
      x:p.x, y:p.y, vx:Math.cos(ang)*650, vy:Math.sin(ang)*650,
      r: isMage ? 10 : 6, dmg:p.dmg*mult, color: isMage ? '#fb923c' : p.color, owner:p, life:1.2,
      isArrow: isArcher, isFireball: isMage, ang: ang, invisible: isArcher && use3D
    };
    if (isArcher && use3D) attach3DArrowToProjectile(basicPr, false);
    if (isMage && use3D) attach3DFireballToProjectile(basicPr);
    state.projectiles.push(basicPr);
    if (isMage) {
      Audio.sfx.shootMagic();
    } else {
      if (!isArcher) spawnSkillVFX3D('basic', p.x + Math.cos(ang)*28, p.y + Math.sin(ang)*28, ang, 0.34, 0.8);
      if(isArcher) Audio.sfx.shoot(); else Audio.sfx.shootMagic();
    }
  } else {
    const isWarrior = p.cls === 'warrior';
    const use3D = isWarrior && shouldUseArcher3D(p);
    if (use3D) triggerArcher3DAttack(ang, false);
    if (isWarrior) {
      let hitCount = 0;
      for (const e of state.enemies) {
        if (!isHostileToPlayer(e)) continue;
        const dE = dist(e, p);
        if (dE <= p.range + (e.r || 18) * 0.55) {
          const angToE = Math.atan2(e.y - p.y, e.x - p.x);
          let diffA = angToE - ang;
          while (diffA > Math.PI) diffA -= Math.PI * 2;
          while (diffA < -Math.PI) diffA += Math.PI * 2;
          if (Math.abs(diffA) <= 1.25 || dE <= 60) {
            dealDamage(e, p.dmg * mult * (hitCount === 0 ? 1 : 0.85));
            hitCount++;
            if (hitCount >= 4) break;
          }
        }
      }
      if (hitCount === 0 && target) dealDamage(target, p.dmg * mult);
    } else {
      if(target) dealDamage(target, p.dmg*mult);
      else {
        for(const e of state.enemies){
          if(!isHostileToPlayer(e)) continue;
          if(pointToSegmentDist(e, p.x, p.y, p.x + Math.cos(ang)*p.range, p.y + Math.sin(ang)*p.range) < 30 + e.r){ dealDamage(e, p.dmg*mult); break; }
        }
      }
    }
    if (isWarrior) {
      spawnSkillVFX3D('wbasic', p.x + Math.cos(ang)*44, p.y + Math.sin(ang)*44, ang, 0.28, 1.15);
    } else {
      state.fx.push({type:'slash', x:p.x + Math.cos(ang)*p.range*0.5, y:p.y + Math.sin(ang)*p.range*0.5, ang, life:0.22, maxLife:0.22, color:p.color, radius:48});
      spawnSkillVFX3D('basic', p.x + Math.cos(ang)*32, p.y + Math.sin(ang)*32, ang, 0.36, 0.95);
    }
    Audio.sfx.shoot();
  }
  if(state.mode === 'duel' && state.duelOutActions){
    state.duelOutActions.push({ type: 'basic', ang, ranged: p.range > 150, dmg: p.dmg * mult, color: p.color });
    if(typeof flushDuelSync === 'function') flushDuelSync(); if(state.mode === 'dungeon' && typeof flushDungeonSync === 'function') flushDungeonSync();
  }
  state.camera.shake = Math.min(state.camera.shake + 1, 5);
  return true;
}
function updateAttackButton(){
  const btn = document.getElementById('atkBtn');
  if(!btn || !state.player) return;
  const cd = state.player.manualAtkCd || 0;
  const ratio = state.player.atkCd > 0 ? cd / state.player.atkCd : 0;
  btn.style.filter = cd > 0 ? `brightness(${0.55 + (1-ratio)*0.45})` : '';
}

/* HABILIDADES */
function getAbilityAimMeta(id){
  switch(id){
    case 'bash':      return { kind:'line',  range:240, radius:55,  color:'#ffd54f' };
    case 'multishot': return { kind:'cone',  range:340, radius:45,  color:'#69f0ae' };
    case 'fireball':  return { kind:'line',  range:360, radius:135, color:'#ff6d00' };
    case 'trap':      return { kind:'point', range:280, radius:100, color:'#ff8a65' };
    case 'rain':      return { kind:'point', range:280, radius:180, color:'#69f0ae' };
    case 'meteor':    return { kind:'point', range:320, radius:185, color:'#ff5722' };
    case 'taunt':     return { kind:'self',  range:0,   radius:350, color:'#ff5252' };
    case 'quake':     return { kind:'self',  range:0,   radius:250, color:'#ff9800' };
    case 'nova':      return { kind:'self',  range:0,   radius:210, color:'#40c4ff' };
    case 'wshield':   return { kind:'self',  range:0,   radius:95,  color:'#fde047' };
    case 'wpull':     return { kind:'self',  range:0,   radius:460, color:'#38bdf8' };
    case 'wult':      return { kind:'point', range:240, radius:195, color:'#f59e0b' };
    case 'mfire':     return { kind:'point', range:420, radius:145, color:'#fb923c' };
    case 'mnova':     return { kind:'self',  range:0,   radius:230, color:'#a855f7' };
    case 'mmeteor':   return { kind:'point', range:400, radius:200, color:'#ef4444' };
    default:          return { kind:'line',  range:260, radius:60,  color:'#7ce8ff' };
  }
}
let _wShieldGeoD=null,_wShieldGeoR=null;function spawn3DWShieldVFX(o){if(!archer3d||!archer3d.scene)return;if(!_wShieldGeoD){_wShieldGeoD=new THREE.SphereGeometry(1.18,20,14);_wShieldGeoR=new THREE.TorusGeometry(1.22,.055,10,28);}const g=new THREE.Group(),dm=new THREE.MeshStandardMaterial({color:0xfde047,emissive:0xf59e0b,emissiveIntensity:1.15,transparent:true,opacity:.28,depthWrite:false}),rm=new THREE.MeshBasicMaterial({color:0xfbbf24,transparent:true,opacity:.78,blending:THREE.AdditiveBlending,depthWrite:false}),d=new THREE.Mesh(_wShieldGeoD,dm),r=new THREE.Mesh(_wShieldGeoR,rm);d.position.y=.95;r.rotation.x=Math.PI/2;r.position.y=.92;g.add(d,r);archer3d.scene.add(g);const t0=performance.now();(function s(){const e=performance.now()-t0;if(e>=4500||!o||o.hp<=0){archer3d.scene.remove(g);dm.dispose();rm.dispose();return;}const p=world2Dto3D(o.x,o.y);if(p)g.position.set(p.wx,0,p.wz);r.rotation.z=e*.004;requestAnimationFrame(s);})();}
function spawn3DWPullVFX(o){ triggerWarriorNewVFX('pull', o?.x || 0, o?.y || 0, 0, o); }
function spawn3DWUltSwordVFX(x,y){ const p = state.player; const a = p ? Math.atan2(y - p.y, x - p.x) : 0; triggerWarriorNewVFX('ult', x, y, a, p); }
/* balanceSyncV1 */
(function(){if(typeof CLASSES==="undefined"||!CLASSES||!CLASSES.archer)return;const b=Math.round(CLASSES.archer.dmg*1.12);Object.keys(CLASSES).forEach(k=>{if(CLASSES[k]&&typeof CLASSES[k].dmg==="number")CLASSES[k].dmg=b;});})();
let _wSlashFlip=1;function spawn3DWBasicSlashVFX(o,ang){if(!archer3d||!archer3d.scene||typeof world2Dto3D!=="function")return;const p=world2Dto3D(o.x,o.y);if(!p)return;_wSlashFlip*=-1;const g=new THREE.Group();g.position.set(p.wx,1.02,p.wz);const a=typeof ang==="number"?ang:0;g.rotation.y=-a+Math.PI/2;const ag=new THREE.RingGeometry(1.05,1.82,24,1,-Math.PI*0.42,Math.PI*0.84),am=new THREE.MeshBasicMaterial({color:0xfef08a,side:THREE.DoubleSide,transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false}),cg=new THREE.RingGeometry(1.58,1.86,24,1,-Math.PI*0.4,Math.PI*0.8),cm=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}),arc=new THREE.Mesh(ag,am),edge=new THREE.Mesh(cg,cm);arc.rotation.x=Math.PI/2;edge.rotation.x=Math.PI/2;g.rotation.z=_wSlashFlip*0.28;g.add(arc,edge);archer3d.scene.add(g);const t0=performance.now();(function s(){const t=(performance.now()-t0)/190;if(t>=1){archer3d.scene.remove(g);ag.dispose();cg.dispose();am.dispose();cm.dispose();return;}g.rotation.y+=_wSlashFlip*0.22;g.scale.setScalar(0.85+t*0.35);am.opacity=0.92*(1-t);cm.opacity=0.95*(1-t*t);requestAnimationFrame(s);})();}
function castAbility(entity, id, targetEnemy, aimOverride){
  if(!entity || entity.hp <= 0) return false;
  if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)) return false;
  if(entity.stun > 0) return false;
  const ab = CLASSES[entity.cls].abilities.find(a => a.id === id);
  if(!ab) return false;
  if((entity.cooldowns[id] || 0) > 0) return false;
  if(entity.mp < ab.mp) return false;
  entity.mp -= ab.mp;
  entity.cooldowns[id] = ab.cd;
  entity.atkAnim = 0.34;
  Audio.sfx.cast();
  const hasAim = aimOverride && typeof aimOverride.ang === 'number';
  const t = hasAim ? null : (targetEnemy || nearestEnemy(entity, Math.max(entity.range * 2.2, 520)));
  const ang = hasAim ? aimOverride.ang : (t ? Math.atan2(t.y - entity.y, t.x - entity.x) : entity.facing);
  if(entity.isPlayer && state.mode === 'duel' && state.duelOutActions){
    state.duelOutActions.push({ type: 'skill', id, ang, dmg: entity.dmg });
    if(typeof flushDuelSync === 'function') flushDuelSync(); if(state.mode === 'dungeon' && typeof flushDungeonSync === 'function') flushDungeonSync();
  }
  if(hasAim || t) entity.facing = ang;
  const aimDistRatio = hasAim ? Math.max(0.25, Math.min(1, aimOverride.distRatio || 0.75)) : 0.75;
  const use3D = (entity === state.player && shouldUseArcher3D(entity));
  if (id === 'wshield' || id === 'shield' || id === 'taunt' || id === 'fortify' || id === 'heal') {
    spawnSkillVFX3D('shield', entity.x, entity.y, ang, 1.8, 1.05, entity);
  } else if (id === 'rain' || id === 'multishot' || id === 'arrowRain' || id === 'barrage') {
    const tx = entity.x + Math.cos(ang) * 180, ty = entity.y + Math.sin(ang) * 180;
    spawnSkillVFX3D('rain', tx, ty, ang, 1.1, 1.15);
  } else if (id === 'bash' || id === 'whirlwind' || id === 'slam' || id === 'cleave') {
    spawnSkillVFX3D('basic', entity.x + Math.cos(ang) * 45, entity.y + Math.sin(ang) * 45, ang, 0.45, 1.25);
  } else {
    const tx = t ? t.x : (entity.x + Math.cos(ang) * 140);
    const ty = t ? t.y : (entity.y + Math.sin(ang) * 140);
    spawnSkillVFX3D('aoe', tx, ty, ang, 0.95, 1.1);
  }
  switch(id){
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
      state.enemies.forEach(e => { if(!isHostileToPlayer(e)) return; if(pointToSegmentDist(e, entity.x, entity.y, nx, ny) < 55 + e.r){ dealDamage(e, entity.dmg * 2.2); e.stun = 0.9; } });
      state.fx.push({type:'dash', from:{x:entity.x, y:entity.y}, to:{x:nx, y:ny}, life:0.4, maxLife:0.4, color:'#ffd54f'});
      entity.x = nx; entity.y = ny; entity.buffs.shield = 3;
      state.fx.push({type:'slash', x:nx, y:ny, ang, life:0.45, maxLife:0.45, color:'#ffd54f', radius:75});
      state.fx.push({type:'ring', x:nx, y:ny, life:0.45, maxLife:0.45, radius:95, color:'#ffab40'});
      particle(entity.x, entity.y, '#ffe082', 28, 240, 0.65);
      state.camera.shake = Math.max(state.camera.shake, 10);
      break;
    }
    case 'taunt': {
      state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, entity) < 350) e.slow = 3; });
      state.fx.push({type:'tauntWave', x:entity.x, y:entity.y, life:0.75, maxLife:0.75, radius:350, color:'#ff5252'});
      state.fx.push({type:'ring', x:entity.x, y:entity.y, life:1.05, maxLife:1.05, radius:240, color:'#ffd54f'});
      particle(entity.x, entity.y, '#ff5252', 36, 260, 0.7);
      break;
    }
    case 'quake': {
      state.fx.push({type:'quake', x:entity.x, y:entity.y, life:0.9, maxLife:0.9, radius:250, color:'#ff9800'});
      state.fx.push({type:'ring', x:entity.x, y:entity.y, life:1.15, maxLife:1.15, radius:250, color:'#ffd54f'});
      state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, entity) < 250){ dealDamage(e, entity.dmg * 3.5); e.stun = 1.5; } });
      entity.buffs.shield = 4;
      particle(entity.x, entity.y, '#ffb84d', 55, 340, 0.95);
      particle(entity.x, entity.y, '#ff5722', 25, 220, 0.75);
      state.camera.shake = 22;
      break;
    }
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
        const pullDist = hasAim ? (60 + 180 * aimDistRatio) : (t ? Math.min(220, dist(entity, t)) : 140);
        const cx = t ? t.x : entity.x + Math.cos(ang) * pullDist;
        const cy = t ? t.y : entity.y + Math.sin(ang) * pullDist;
        const ringCenter = clampToMap(cx, cy, 24);
        const rx = ringCenter.x, ry = ringCenter.y;
        spawnSkillVFX3D('wpull', rx, ry, ang, 3.0, 1.9);
        state.fx.push({type:'ring', x:rx, y:ry, r:195, life:3.0, maxLife:3.0, color:'#38bdf8'});
        floatText(rx, ry - 34, 'LENTIDAO', '#38bdf8');
        const slowed = new Set();
        const applySlow = function(en) {
          if (typeof en._baseSpeed === 'number') {} else { en._baseSpeed = en.speed; }
          en.speed = en._baseSpeed * 0.45;
          en._slowUntil = performance.now() + 3000;
          slowed.add(en);
        };
        let ticks = 0;
        const iv = setInterval(function() {
          ticks++;
          const now = performance.now();
          slowed.forEach(function(en) {
            const dead = Boolean(en) === false || en.hp === 0 || Math.sign(en.hp) === -1;
            const expired = Math.sign(now - (en._slowUntil || 0)) === 1;
            if (dead || expired) {
              if (en && typeof en._baseSpeed === 'number') en.speed = en._baseSpeed;
              slowed.delete(en);
            }
          });
          const stop = Math.sign(ticks - 20) === 1 || Boolean(state) === false || state.mode === 'menu' || (entity && Math.sign(entity.hp) === -1);
          if (stop) {
            slowed.forEach(function(en) {
              if (en && typeof en._baseSpeed === 'number') en.speed = en._baseSpeed;
            });
            clearInterval(iv);
            return;
          }
          state.enemies.forEach(function(en) {
            if (Boolean(isHostileToPlayer(en)) === false || en.hp === 0 || Math.sign(en.hp) === -1) return;
            const d = Math.hypot(rx - en.x, ry - en.y);
            if (Math.sign(280 - d) === 1) {
              applySlow(en);
              if (ticks % 4 === 1) {
                dealDamage(en, entity.dmg * 0.28);
                state.fx.push({type:'ring', x:en.x, y:en.y, r:26, life:0.18, maxLife:0.18, color:'#38bdf8'});
              }
            }
          });
        }, 150);
        break;
      }
      case 'wult': {
        const dWU=hasAim?(60+220*aimDistRatio):200;if(use3D)spawn3DWUltSwordVFX(t?t.x:entity.x+Math.cos(ang)*dWU,t?t.y:entity.y+Math.sin(ang)*dWU);
      const dUlt = hasAim ? (60 + 180 * aimDistRatio) : (t ? Math.min(240, dist(entity, t)) : 130);
      const tx = t ? t.x : entity.x + Math.cos(ang) * dUlt;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dUlt;
      if (use3D && typeof triggerArcher3DAttack === 'function') triggerArcher3DAttack(ang, true);
      state.fx.push({type:'wultSword', x:tx, y:ty, life:0.95, maxLife:0.95, dmg:entity.dmg * 10.88 /* wultBoost */, radius:195, hit:false, owner:entity});
      
      break;
    }
    case 'mfire': {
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
    case 'mnova': {
      const dTrap = hasAim ? (60 + 220 * aimDistRatio) : 200;
      const tx = t ? t.x : entity.x + Math.cos(ang) * dTrap;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dTrap;
      state.fx.push({type:'trap', x:tx, y:ty, life:8, maxLife:8, radius:100, tickCd:0, dmg:entity.dmg*1.5, owner:entity});
      state.fx.push({type:'ring', x:tx, y:ty, life:0.45, maxLife:0.45, radius:100, color:'#ff8a65'});
      if (use3D) spawn3DTrapVFX(tx, ty);
      break;
      }
    case 'mmeteor': {
      const dRain = hasAim ? (60 + 220 * aimDistRatio) : 200;
      const tx = t ? t.x : entity.x + Math.cos(ang) * dRain;
      const ty = t ? t.y : entity.y + Math.sin(ang) * dRain;
      state.fx.push({type:'rain', x:tx, y:ty, life:4, maxLife:4, radius:180, tickCd:0, dmg:entity.dmg*0.6, owner:entity});
      state.fx.push({type:'ring', x:tx, y:ty, life:0.6, maxLife:0.6, radius:180, color:'#69f0ae'});
      if (use3D) spawn3DRainVFX(tx, ty);
      break;
      }
  }
  return true;
}
function isHostileToPlayer(e){ if(!e || e.hp <= 0) return false; if(state.mode === 'brawl' && (e.isAlly || e.team === 'blue')) return false; if(state.mode === 'dungeon' && e.isDungeonAlly) return false; if(state.mode === 'sanctuary' && e.isSanctuaryMob && e.sancZone && state.player){ return Math.hypot(state.player.x - e.sancZone.x, state.player.y - e.sancZone.y) <= e.sancZone.r; } return true; }
function nearestEnemy(from, range){ let best = null, bd = range || Infinity; for(const e of state.enemies){ if(!isHostileToPlayer(e)) continue; const d = dist(from, e); if(d < bd){ bd = d; best = e; } } return best; }

/* IA INIMIGA */
function updateEnemy(e, dt){
  if(e.hp <= 0) return;
  if(e.hitFlash > 0) e.hitFlash -= dt;
  if(e.isDailyBoss) return;
  if(e.stun > 0){ e.stun -= dt; return; }
  const target = state.player;
  if(!target) return;
  if(e.isBrawlHero){
    const myTeam = e.team || 'red';
    // Alvo profissional: prioriza inimigo de outro time com menor HP ou mais próximo
    let bestT = null;
    let bestScore = 9999999;
    if(myTeam === 'red' && target && target.hp > 0){
      const dp = dist(e, target);
      bestT = target;
      bestScore = dp * (0.65 + (target.hp / Math.max(1, target.maxHp)) * 0.5);
    }
    for(const other of state.enemies){
      if(other === e || other.hp <= 0 || !other.isBrawlHero) continue;
      if((other.team || 'red') === myTeam) continue;
      const d2 = dist(e, other);
      const sc = d2 * (0.65 + (other.hp / Math.max(1, other.maxHp)) * 0.5);
      if(sc < bestScore){
        bestScore = sc;
        bestT = other;
      }
    }
    if(!bestT) return;
    const bestD = dist(e, bestT);
    const dx = bestT.x - e.x, dy = bestT.y - e.y, dd = Math.max(1, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    e.facing = ang;

    // Esquiva profissional de projéteis próximos + caiting (kiting)
    let dodgeX = 0, dodgeY = 0;
    const allProjs = [...state.projectiles, ...state.enemyProjectiles];
    for(const pr of allProjs){
      const prTeam = (pr.owner && pr.owner.isPlayer) ? 'blue' : (pr.team || (pr.owner && pr.owner.team) || 'red');
      if(prTeam === myTeam) continue;
      if(dist(e, pr) < 130){
        const perp = Math.atan2(pr.vy || 1, pr.vx || 1) + (e._strafeDir || 1) * (Math.PI / 2);
        dodgeX += Math.cos(perp) * 1.1;
        dodgeY += Math.sin(perp) * 1.1;
        break;
      }
    }

    e._strafeTimer = (e._strafeTimer || 0) - dt;
    if(e._strafeTimer <= 0){
      e._strafeTimer = 1.2 + Math.random() * 1.1;
      e._strafeDir = Math.random() < 0.5 ? 1 : -1;
    }

    const prefDist = e.ranged ? 255 : 64;
    let mvX = 0, mvY = 0;
    if(bestD > prefDist){
      mvX = dx / dd; mvY = dy / dd;
    } else if(e.ranged && bestD < 150){
      mvX = -dx / dd; mvY = -dy / dd;
    } else {
      // Strafe lateral profissional durante trocação
      const sAng = ang + (e._strafeDir || 1) * (Math.PI / 2);
      mvX = Math.cos(sAng) * 0.7; mvY = Math.sin(sAng) * 0.7;
    }
    mvX += dodgeX; mvY += dodgeY;
    const mvMag = Math.hypot(mvX, mvY);
    if(mvMag > 0.05){
      e.x += (mvX / mvMag) * e.speed * dt;
      e.y += (mvY / mvMag) * e.speed * dt;
      e.walkAnim = (e.walkAnim || 0) + dt * 12;
    }
    e.x = Math.max(-900, Math.min(900, e.x));
    e.y = Math.max(-900, Math.min(900, e.y));

    e.atkCd = (e.atkCd || 0) + dt;
    e.skillCd = (e.skillCd || 0) + dt;
    if(e.ranged && bestD < 540 && e.atkCd >= 0.68){
      e.atkCd = 0; e.atkAnim = 0.28;
      const isProSkill = e.skillCd >= 3.2;
      if(isProSkill){ e.skillCd = 0; state.fx.push({ type:'ring', x:e.x, y:e.y, life:0.35, maxLife:0.35, radius:85, color: myTeam === 'blue' ? '#38bdf8' : '#ff5252' }); if(bestT){ try{ if(typeof spawn3DTrapVFX === 'function') spawn3DTrapVFX(bestT.x, bestT.y); }catch(e){} try{ if(typeof spawn3DRainVFX === 'function') spawn3DRainVFX(bestT.x, bestT.y); }catch(e){} } }
      const spread = isProSkill ? [-0.22, -0.09, 0, 0.09, 0.22] : [0];
      for(const off of spread){
        const a2 = ang + off;
                try{
                    if(typeof spawn3DVisualArrow === 'function' && typeof world2DTo3D === 'function' && typeof THREE !== 'undefined'){
                        const p3 = world2DTo3D(e.x, e.y);
                        const orig = new THREE.Vector3(p3.wx, 1.35, p3.wz);
                        const dir = new THREE.Vector3(Math.cos(a2), 0, Math.sin(a2));
                        spawn3DVisualArrow(orig, dir, 30, isProSkill);
                    }
                }catch(err){}
                state.enemyProjectiles.push({
          x:e.x, y:e.y, vx:Math.cos(a2)*620, vy:Math.sin(a2)*620,
          r: isProSkill ? 24 : 18, dmg: e.dmg * (isProSkill ? 1.05 : 0.85),
          color: myTeam === 'blue' ? '#38bdf8' : (e.rivalCls === 'mage' ? '#c084fc' : '#ff5252'),
          life:2.0, isArrow:true, isBrawlProj:true, owner:e, team:myTeam
        });
      }
    } else if(!e.ranged && bestD <= 92 && e.atkCd >= 0.9){
      e.atkCd = 0; e.atkAnim = 0.28;
      const isProBash = e.skillCd >= 4.5;
      if(isProBash){
        e.skillCd = 0;
        state.fx.push({ type:'ring', x:e.x, y:e.y, life:0.35, maxLife:0.35, radius:95, color: myTeam === 'blue' ? '#38bdf8' : '#ef4444' });
      }
      const hitDmg = e.dmg * (isProBash ? 1.45 : 1.05);
      if(bestT.isPlayer){
        if(bestT.dashing <= 0){
          const actual = applyDefense(hitDmg, bestT.def);
          bestT.hp -= actual; bestT.hitFlash = 0.12; Audio.sfx.playerHurt();
          damageNum(bestT.x, bestT.y - 30, Math.round(actual), '#ff4444');
          if(bestT.hp <= 0){ playerDeath(); return; }
        }
      } else {
        dealDamage(bestT, hitDmg, e);
      }
    }
    if(e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);
    return;
  }
  if(e.isDungeonAlly){
    if(e._remoteState){
      const rs = e._remoteState;
      const age = Math.min(0.08, Math.max(0, (Date.now() - (e._remoteRecvAt || Date.now())) / 1000));
      const predX = rs.x + (rs.vx || 0) * age;
      const predY = rs.y + (rs.vy || 0) * age;
      if(Math.hypot(predX - e.x, predY - e.y) > 300){ e.x = predX; e.y = predY; }
      else {
        const lerp = 1 - Math.exp(-16 * dt);
        e.x += (predX - e.x) * lerp;
        e.y += (predY - e.y) * lerp;
      }
      e.facing = rs.facing;
      if(Math.hypot(rs.vx || 0, rs.vy || 0) > 15){
        e.walkAnim = (e.walkAnim || 0) + dt * 13;
      } else {
        e.walkAnim = rs.walkAnim || 0;
      }
      if(rs.atkAnim > (e.atkAnim || 0)) e.atkAnim = rs.atkAnim;
      if(typeof rs.maxHp === 'number' && rs.maxHp > 0) e.maxHp = rs.maxHp;
      if(typeof rs.hp === 'number') e.hp = Math.max(0, rs.hp);
    }
    const cl = clampToMap(e.x, e.y, e.r); e.x = cl.x; e.y = cl.y;
    if(e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);
    return;
  }
  if(e.isDuelRival){
    // Duelo 1v1 100% manual sem ataque automático de bot: sincronizado pelo servidor
    if(e._remoteState){
      const rs = e._remoteState;
      const age = Math.min(0.08, Math.max(0, (Date.now() - (e._remoteRecvAt || Date.now())) / 1000));
      const predX = rs.x + (rs.vx || 0) * age;
      const predY = rs.y + (rs.vy || 0) * age;
      if(Math.hypot(predX - e.x, predY - e.y) > 300){ e.x = predX; e.y = predY; }
      else {
        const lerp = 1 - Math.exp(-16 * dt);
        e.x += (predX - e.x) * lerp;
        e.y += (predY - e.y) * lerp;
      }
      e.facing = rs.facing;
      if(Math.hypot(rs.vx || 0, rs.vy || 0) > 15){
        e.walkAnim = (e.walkAnim || 0) + dt * 13;
      } else {
        e.walkAnim = rs.walkAnim || 0;
      }
      if(rs.atkAnim > (e.atkAnim || 0)) e.atkAnim = rs.atkAnim;
      if(typeof rs.maxHp === 'number' && rs.maxHp > 0) e.maxHp = rs.maxHp;
      if(typeof rs.hp === 'number') e.hp = Math.min(e.hp, rs.hp);
    }
    const cl = clampToMap(e.x, e.y, e.r); e.x = cl.x; e.y = cl.y;
    if(e.atkAnim > 0) e.atkAnim = Math.max(0, e.atkAnim - dt);
    if(e.hp <= 0 && !state.transitioning){
      finishOnlineDuel(e.rivalData);
    }
    return;
  }
  if(e.isTowerBoss){
    if(e.isDungeonBoss && !state.dungeonIsLeader && e._remoteBossState){
      const bs = e._remoteBossState;
      const age = Math.min(0.18, Math.max(0, (Date.now() - (e._remoteBossAt || Date.now())) / 1000));
      const tx = bs.x + (bs.vx || 0) * age;
      const ty = bs.y + (bs.vy || 0) * age;
      const lerp = Math.min(1, dt * 18);
      e.x += (tx - e.x) * lerp;
      e.y += (ty - e.y) * lerp;
      e.facing = bs.facing;
      e.walkAnim = (e.walkAnim || 0) + dt * 13;
    }
    const d = dist(e, target);
    const speedMult = e.slow > 0 ? 0.55 : 1;
    if(e.slow > 0) e.slow -= dt;
    const dx = target.x - e.x, dy = target.y - e.y, dd = Math.max(1, Math.hypot(dx, dy));
    const angToP = Math.atan2(dy, dx);
    e.facing = angToP;
    if(d > 70){
      e.x += (dx / dd) * e.speed * speedMult * dt;
      e.y += (dy / dd) * e.speed * speedMult * dt;
      e.walkAnim = (e.walkAnim || 0) + dt * 13;
      const c = clampToMap(e.x, e.y, e.r); e.x = c.x; e.y = c.y;
    }
    // Ataque corpo a corpo rápido
    e.atkCd = (e.atkCd || 0) + dt;
    if(d <= 92 && e.atkCd >= 1.65 && target && target.hp > 0 && !state.playerDying){
      e.atkCd = 0;
      if(target.dashing <= 0 && !isWarriorImmune(target)){
        const actual = calcTowerBossHitDmg(e.dmg, target, e.towerFloor, 0.24);
        target.hp -= actual; target.hitFlash = 0.12;
        Audio.sfx.playerHurt();
        state.camera.shake = Math.min(state.camera.shake + 4, 12);
        damageNum(target.x + rand(-10,10), target.y - 30, Math.round(actual), '#ff4444');
        if(target.hp <= 0){ playerDeath(); return; }
      }
    }
    // Ataque à distância rápido quando longe
    e.rangedCd = (e.rangedCd || 0) + dt;
    if(d > 92 && d < 540 && e.rangedCd >= 2.2){
      e.rangedCd = 0;
      state.enemyProjectiles.push({
        x: e.x, y: e.y,
        vx: Math.cos(angToP) * (290 + (e.towerFloor || 1) * 6),
        vy: Math.sin(angToP) * (290 + (e.towerFloor || 1) * 6),
        r: 11, dmg: e.dmg * 0.9, color: '#ff3366', life: 2.6, isFire: true, isTowerBossProj: true, towerFloor: e.towerFloor || 1, hpPct: 0.18
      });
      particle(e.x, e.y, '#ff5252', 8, 130, 0.35);
    }
    // Habilidades rápidas telegrafadas (esquivar ou toma dano alto!)
    e.skillCd = (e.skillCd || 0) - dt;
    if(e.skillCd <= 0){
      e.skillCd = Math.max(5.5, 6.8 - (e.towerFloor || 1) * 0.05);
      e.skillIdx = ((e.skillIdx || 0) + 1) % 3;
      if(e.skillIdx === 0){
        // Investida Relâmpago (linha vermelha -> dash do chefão)
        const dashLen = 230;
        const tx = e.x + Math.cos(angToP) * dashLen, ty = e.y + Math.sin(angToP) * dashLen;
        state.fx.push({ type:'towerDashWarn', boss:e, x1:e.x, y1:e.y, x2:tx, y2:ty, ang:angToP, life:1.05, maxLife:1.05, dmg:e.dmg * 1.45, hit:false });
        floatText(e.x, e.y - 55, '⚡ INVESTIDA!', '#ff5252');
      } else if(e.skillIdx === 1){
        // Explosão Sombria sob o jogador
        state.fx.push({ type:'towerBlastWarn', x:target.x, y:target.y, radius:125, life:1.15, maxLife:1.15, dmg:e.dmg * 1.75, towerFloor:e.towerFloor || 1, hit:false });
        floatText(e.x, e.y - 55, '💥 EXPLOSÃO!', '#ff9100');
      } else {
        // Leque Mortal (5 projéteis rápidos)
        for(let si = -2; si <= 2; si++){
          const sa = angToP + si * 0.22;
          state.enemyProjectiles.push({
            x: e.x, y: e.y,
            vx: Math.cos(sa) * (310 + (e.towerFloor || 1) * 6),
            vy: Math.sin(sa) * (310 + (e.towerFloor || 1) * 6),
            r: 10, dmg: e.dmg * 0.88, color: '#ff9100', life: 2.5, isFire: true, isTowerBossProj: true, towerFloor: e.towerFloor || 1, hpPct: 0.20
          });
        }
        floatText(e.x, e.y - 55, '🔥 LEQUE MORTAL!', '#ffd54f');
      }
    }
    return;
  }
  if(e.isSanctuaryMob && e.sancZone){
    const z = e.sancZone;
    const pInZone = Math.hypot(target.x - z.x, target.y - z.y) <= z.r;
    const dToP = dist(e, target);
    if(!pInZone && Math.abs(e.x - e.homeX) < 14 && Math.abs(e.y - e.homeY) < 14 && dToP > 850){
      return;
    }
    if(!pInZone || dToP > 270){
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08 * dt);
      const hdx = e.homeX - e.x, hdy = e.homeY - e.y, hd = Math.hypot(hdx, hdy);
      if(hd > 12){
        e.x += (hdx / hd) * (e.speed * 0.85) * dt;
        e.y += (hdy / hd) * (e.speed * 0.85) * dt;
        e.facing = Math.atan2(hdy, hdx);
        e.walkAnim = (e.walkAnim || 0) + dt * 9;
      } else {
        e.walkAnim = 0;
      }
      return;
    }
  }
  if(e.type === 'boss'){
    e.summonCd -= dt;
    if(e.summonCd <= 0){
      e.summonCd = 8;
      for(let i=0; i<2; i++){
        const a = Math.random() * Math.PI * 2;
        state.enemies.push(createEnemy(i === 0 ? 'skeleton' : 'archer', e.x + Math.cos(a)*100, e.y + Math.sin(a)*100, state.phase));
      }
      floatText(e.x, e.y - 60, '☠️ INVOCAÇÃO!', '#ff3366');
    }
    if(state.mode === 'campaign' && e.bossSpec){
      e.specialCd = (e.specialCd || 4.5) - dt;
      if(e.specialCd <= 0){
        e.specialCd = 5.2;
        e._triggerAtk3D = true;
        const angToP = Math.atan2(target.y - e.y, target.x - e.x);
        if(e.homingTurnRate > 0){
          for(const off of [-0.32, 0, 0.32]){
            const ang = angToP + off;
            state.enemyProjectiles.push({
              x: e.x, y: e.y,
              vx: Math.cos(ang) * (e.projSpeed || 245),
              vy: Math.sin(ang) * (e.projSpeed || 245),
              r: 13, dmg: (target.maxHp || 500) * 0.16,
              color: e.projColor || '#ff4060', life: 3.4, isFire: true,
              homingTurnRate: e.homingTurnRate, homingLife: 0.95
            });
          }
          floatText(e.x, e.y - 75, '🔥 ' + e.name.toUpperCase() + '!', '#ff5566');
        } else {
          // Melee/charge boss shockwave + dash
          e.x += Math.cos(angToP) * 95;
          e.y += Math.sin(angToP) * 95;
          resolveCampaignTreeCollisions(e);
          state.fx.push({ type: 'ring', x: e.x, y: e.y, r: 110, life: 0.38, maxLife: 0.38, color: '#ff3344' });
          if(dist(e, target) < 125 && target.dashing <= 0){
            const sDmg = applyDefense(e.dmg * 1.35, target.def);
            target.hp -= sDmg; target.hitFlash = 0.2;
            damageNum(target.x, target.y - 30, Math.round(sDmg), '#ff3344');
            if(target.hp <= 0){ playerDeath(); return; }
          }
          floatText(e.x, e.y - 75, '💥 IMPACTO COLOSSAL!', '#ff5566');
        }
      }
    }
  }
  const d = dist(e, target);
  const speedMult = e.slow > 0 ? 0.4 : 1;
  if(e.slow > 0) e.slow -= dt;
  if(e.ranged && e.projSpeed > 0){
    const preferredDist = e.atkRange * 0.7;
    if(d > preferredDist + 40){ const dx = target.x - e.x, dy = target.y - e.y, dd = Math.hypot(dx, dy); e.x += (dx/dd) * e.speed * speedMult * dt; e.y += (dy/dd) * e.speed * speedMult * dt; e.walkAnim += dt * 10; e.facing = Math.atan2(dy, dx); }
    else if(d < preferredDist - 80){ const dx = target.x - e.x, dy = target.y - e.y, dd = Math.hypot(dx, dy); e.x -= (dx/dd) * e.speed * speedMult * dt * 0.7; e.y -= (dy/dd) * e.speed * speedMult * dt * 0.7; e.walkAnim += dt * 10; e.facing = Math.atan2(dy, dx); }
    else {
      e.facing = Math.atan2(target.y - e.y, target.x - e.x);
      if(state.mode === 'campaign'){
        const strafeDir = ((e.x + e.y) % 2 > 1 ? 1 : -1) * Math.sin((state.time || 0) * 1.4 + (e.r || 18));
        const perp = e.facing + Math.PI * 0.5;
        e.x += Math.cos(perp) * e.speed * 0.55 * strafeDir * dt;
        e.y += Math.sin(perp) * e.speed * 0.55 * strafeDir * dt;
      }
    }
    resolveCampaignTreeCollisions(e);
    const c = clampToMap(e.x, e.y, e.r); e.x = c.x; e.y = c.y;
    e.atkCd = (e.atkCd || 0) + dt;
    if(e.atkCd >= e.atkCooldown && d < e.atkRange){
      e.atkCd = 0;
      e._triggerAtk3D = true;
      const a = Math.atan2(target.y - e.y, target.x - e.x);
      let projDmg = (target.maxHp || 500) * e.projDmgRatio;
      if(e.type === 'boss' && state.phase >= 10) projDmg *= 2.0;
      const isFire = e.projColor === '#d88bff' || e.projColor === '#ff4060';
      const homingRate = state.mode === 'campaign' ? (e.homingTurnRate || 0.42) : 0;
      const homingDur = homingRate > 0 ? 0.85 : 0;
      if(e.type === 'boss' && state.phase >= 10){
        for(const off of [-0.26, 0, 0.26]){
          const ang = a + off;
          state.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ang) * e.projSpeed, vy: Math.sin(ang) * e.projSpeed, r: 12, dmg: projDmg, color: e.projColor, life: 3.2, isFire: true, homingTurnRate: homingRate, homingLife: homingDur });
        }
      } else if(e.isPuller){
        state.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * e.projSpeed, vy: Math.sin(a) * e.projSpeed, r: 10, dmg: projDmg, color: e.projColor, life: 2.2, isPullHook: true, owner: e, homingTurnRate: homingRate * 0.7, homingLife: homingDur });
      } else {
        state.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * e.projSpeed, vy: Math.sin(a) * e.projSpeed, r: isFire ? 12 : 7, dmg: projDmg, color: e.projColor, life: 3.2, isFire, homingTurnRate: homingRate, homingLife: homingDur });
      }
      particle(e.x, e.y, e.projColor, 10, 150, 0.4);
    }
    return;
  }
  if(d > 40){
    const dx = target.x - e.x, dy = target.y - e.y, dd = Math.hypot(dx, dy);
    const lungeBoost = (state.mode === 'campaign' && d < 175 && e.walkStyle === 'charge') ? 1.32 : 1.0;
    e.x += (dx/dd) * e.speed * speedMult * lungeBoost * dt;
    e.y += (dy/dd) * e.speed * speedMult * lungeBoost * dt;
    e.walkAnim += dt * 10; e.facing = Math.atan2(dy, dx);
    resolveCampaignTreeCollisions(e);
    const c = clampToMap(e.x, e.y, e.r); e.x = c.x; e.y = c.y;
  } else {
    e.atkCd = (e.atkCd || 0) + dt;
    if(e.atkCd > 1.2 && target && target.hp > 0 && !state.playerDying){
      e.atkCd = 0;
      e._triggerAtk3D = true;
      e.atkCount = (e.atkCount || 0) + 1;
      if(state.mode === 'campaign' && e.atkCount % 3 === 0){
        state.fx.push({ type: 'ring', x: e.x, y: e.y, r: 80, life: 0.3, maxLife: 0.3, color: '#ef4444' });
      }
      let dmg = e.dmg;
      if(target.buffs && target.buffs.shield > 0) dmg *= 0.5;
      const actual = applyDefense(dmg, target.def);
      if(target.dashing > 0) return;
      if(isWarriorImmune(target)){ floatWarriorImmune(target); return; }
      target.hp -= actual; target.hitFlash = 0.1;
      Audio.sfx.playerHurt();
      state.camera.shake = Math.min(state.camera.shake + 2, 8);
      damageNum(target.x + rand(-10,10), target.y - 30, Math.round(actual), '#ff4444');
      if(target.hp <= 0) playerDeath();
    }
  }
  if(state.enemies.length < 50){
    const rr = (e.r * 2) ** 2;
    for(let i=0; i<state.enemies.length; i++){
      const o = state.enemies[i];
      if(o === e || o.hp <= 0) continue;
      const dx = o.x - e.x, dy = o.y - e.y;
      if(dx*dx + dy*dy < rr && (dx !== 0 || dy !== 0)){ const a = Math.atan2(dy, dx); e.x -= Math.cos(a) * 40 * dt; e.y -= Math.sin(a) * 40 * dt; }
    }
  }
}

/* FASES */
function getPhasePool(phase){ if(phase <= 2) return ['slime']; if(phase <= 3) return ['slime','bat']; if(phase <= 5) return ['bat','skeleton','archer']; if(phase <= 8) return ['skeleton','archer','mageE']; if(phase <= 12) return ['skeleton','archer','mageE','orc']; if(phase <= 24) return ['orc','demon','archer','mageE']; return ['demon','orc','archer','mageE']; }
function isBossPhase(phase){ return phase % 5 === 0; }
function phaseEnemyCount(phase){ return Math.min(15 + phase * 3, 50); }
function spawnTraps(phase){
  state.traps = [];
  if(state.mode === 'campaign'){
    const count = Math.min(2 + Math.floor(phase / 2), 6);
    for(let i=0; i<count; i++){
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const d = 280 + Math.random() * 340;
      const raw = { x: state.player.x + Math.cos(ang) * d, y: state.player.y + Math.sin(ang) * d };
      const c = clampToMap(raw.x, raw.y, 90);
      state.traps.push({
        x: c.x, y: c.y,
        originX: c.x, originY: c.y,
        patrolRx: 85 + Math.random() * 65,
        patrolRy: 65 + Math.random() * 55,
        patrolSpeed: 1.05 + Math.random() * 0.55,
        phaseOffset: Math.random() * Math.PI * 2,
        spinAngle: Math.random() * Math.PI * 2,
        r: 46, dmg: 10 + phase * 2, hitCd: 0, seed: Math.random() * 10,
        isSpinningTrap: true,
      });
    }
    return;
  }
  if(phase < 2) return;
  const count = Math.min(2 + Math.floor(phase/3), 6);
  for(let i=0; i<count; i++){
    const ang = Math.random() * Math.PI * 2;
    const d = 250 + Math.random() * 350;
    const raw = {x: state.player.x + Math.cos(ang) * d, y: state.player.y + Math.sin(ang) * d};
    const c = clampToMap(raw.x, raw.y, 50);
    state.traps.push({ x: c.x, y: c.y, r: 45, dmg: 8 + phase * 1.8, hitCd: 0, seed: Math.random()*10 });
  }
}
function startPhase(phase){ if(typeof state !== 'undefined' && state && state.player){ state.player.x = 0; state.player.y = 0; state.player.vx = 0; state.player.vy = 0; } if(typeof state !== 'undefined' && state && state.player) state.player.cooldowns = {};
  try {
    if (!archer3d.ready && !archer3d.failed) initArcher3D();
    if (archer3d.ready && archer3d.archer && state.player) {
      const _appSig = [save.gender || 'female', save.equippedSkin || 'default', save.equippedWing || '', (state.player && state.player.cls) || (save && save.cls) || 'archer'].join('|'); if (archer3d._lastPhaseAppSig !== _appSig) { archer3d._lastPhaseAppSig = _appSig; syncArcher3DAppearance(archer3d.archer, save.gender || 'female', save.equippedSkin || 'default', save.equippedWing || null, state.player.cls || (save && save.cls) || 'archer'); }
      syncArcher3DMeshPos(state.player, 0, 0);
      archer3d.archer.mesh.visible = true;
      archer3d.archer.update(0.016, false, false, 1);
    }
  } catch (e) {}
  const phaseSeq = ++state._phaseSeq || (state._phaseSeq = 1);
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = [];
  state.fx = []; state.traps = [];
  state.phaseInProgress = false;
  showWave(isBossPhase(phase) ? 'FASE ' + phase + ' ☠️' : 'FASE ' + phase);
  flashScreen();
  setTimeout(() => {
    if(state.gameOver || !state.gameStarted || state.mode !== 'campaign' || state._phaseSeq !== phaseSeq) return;
    if(isBossPhase(phase)){
      Audio.sfx.bossSpawn();
      state.enemies.push(createEnemy('boss', state.player.x + 300, state.player.y, phase));
      for(let i=0; i<3; i++){ const a = (i/3) * Math.PI * 2; state.enemies.push(createEnemy('skeleton', state.player.x + Math.cos(a)*320, state.player.y + Math.sin(a)*320, phase)); }
      showWave('CHEFE!'); flashScreen();
    } else {
      const count = phaseEnemyCount(phase);
      const pool = getPhasePool(phase);
      let _spIdx = 0; const _spawnBatch = () => { if(state.gameOver || !state.gameStarted || state.mode !== 'campaign' || state._phaseSeq !== phaseSeq) return; const _end = Math.min(count, _spIdx + 2); for(; _spIdx < _end; _spIdx++){ const a = Math.random() * Math.PI * 2; const r = 220 + Math.random() * 380; const type = pool[Math.floor(Math.random()*pool.length)]; state.enemies.push(createEnemy(type, state.player.x + Math.cos(a)*r, state.player.y + Math.sin(a)*r, phase)); } if(_spIdx < count) requestAnimationFrame(_spawnBatch); }; _spawnBatch();
    }
    spawnTraps(phase);
    state.phaseInProgress = true;
  }, 900);
}
function onPhaseClear(){
  if(state.transitioning) return;
  state.transitioning = true;
  state.phaseInProgress = false;
  const clearedPhase = state.phase;
  const goldReward = Math.max(4, Math.round((10 + clearedPhase * 4) * 0.30));
  const xpReward = 10 + clearedPhase * 3;
  const isBoss = isBossPhase(clearedPhase);
  const sMult = isBoss ? 2 : 1;
  const stoneReward = { white: Math.max(1, Math.round(7 * sMult * 0.5)), green: Math.max(1, Math.round(5 * sMult * 0.5)), yellow: 2 * sMult, red: Math.max(1, Math.round(2 * sMult * 0.5)) };
  save.gold += goldReward; save.xp += Math.round(xpReward * 3);
  addGems(stoneReward);
  setTimeout(() => { try { processLevelUps(); } catch(_){} }, 180);
  if(clearedPhase < CONFIG.maxPhases) save.phase = clearedPhase + 1;
  setTimeout(() => { try { persist(); } catch(_){} }, 650); setTimeout(() => { try { syncCloudSave(true); } catch(_){} }, 1200);
  Audio.sfx.phaseComplete();
  showWave('FASE ' + clearedPhase + ' COMPLETA!');
  setTimeout(() => {
    if(!state.gameStarted || state.gameOver) return;
    document.getElementById('pcTitle').textContent = 'FASE ' + clearedPhase + ' COMPLETA!';
    document.getElementById('pcSubtitle').textContent = isBoss ? '☠️ Chefe derrotado! (Recompensa em Dobro)' : 'Todos os inimigos eliminados';
    document.getElementById('pcRewards').innerHTML =
      coinIconSVG(14) + ' +' + goldReward + ' • +' + xpReward + ' XP' +
      '<div style="margin-top:6px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;font-size:12px">' +
      `<span>${stoneDiamond('white',13)} +${stoneReward.white}</span>` +
      `<span>${stoneDiamond('green',13)} +${stoneReward.green}</span>` +
      `<span>${stoneDiamond('yellow',13)} +${stoneReward.yellow}</span>` +
      `<span>${stoneDiamond('red',13)} +${stoneReward.red}</span></div>`;
    openModal('phaseCompleteModal');
  }, 3000);
}
function nextPhase(){
  closeModal('phaseCompleteModal'); Audio.sfx.click();
  if(state.phase >= CONFIG.maxPhases){ toast('Você zerou o jogo! Parabéns!'); state.transitioning = false; return; }
  const targetPhase = save.phase;
if (state && state.player && typeof state.player.maxHp === "number") { state.player.hp = state.player.maxHp; } 
  state.projectiles = [];
  state.enemyProjectiles = [];
  state.fx = [];
  state.particles = [];
  state.phase = targetPhase;
  state.transitioning = false;
  startPhase(state.phase);
}
function returnToLobby(){
  try { if (window.OnlineSync) window.OnlineSync.disconnect(); } catch(_) {}
  clearBattle3DScene();
  closeModal('phaseCompleteModal');
  Audio.sfx.click();
  Audio.stopMusic();
  state.gameStarted = false;
  state.transitioning = false;
  state.phaseInProgress = false;
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
  state.player = null;
  document.getElementById('game').classList.remove('in-battle');
  showModePicker();
}
function openShopFromLobby(tab){ try{ renderShop(); renderSkins(); renderDiamondSkins(); if(tab) switchShopTab(tab); else switchShopTab('equip'); }catch(e){ console.error(e); } openModal('shopModal'); }
function openEquipFromLobby(){ try{ renderEquip(); }catch(e){ console.error(e); } openModal('equipModal'); }
function openForgeFromLobby(){ try{ renderForge(); }catch(e){ console.error(e); } openModal('forgeModal'); }
function openCheckinFromLobby(){ try{ renderCheckin(); }catch(e){ console.error(e); } openModal('checkinModal'); }

/* UPDATE */
function update(dt){
  state.time += dt;
  const p = state.player;
  if(!p || state.gameOver) return;
  if((state.mode === 'brawl' || state.mode === 'duel') && (state.arenaGathering || state.arenaCountdown > 0)){
    p.vx = 0; p.vy = 0; p.dashing = 0;
    if(!state.arenaGathering && state.arenaCountdown > 0){
      state.arenaCountdown -= dt;
      if(state.arenaCountdown <= 0){
        state.arenaCountdown = 0;
        showWave('⚔️ LUTE!');
        flashScreen();
      }
    }
    return;
  }
  for(const k in p.cooldowns) if(p.cooldowns[k] > 0) p.cooldowns[k] -= dt;
  for(const k in p.buffs) if(p.buffs[k] > 0) p.buffs[k] -= dt;
  if(p.hitFlash > 0) p.hitFlash -= dt;
  if(p.dashCd > 0) p.dashCd -= dt;
  if(p.manualAtkCd > 0) p.manualAtkCd -= dt;
  if(p.atkAnim > 0) p.atkAnim -= dt;
  const isSpectating = ((state.mode === 'brawl' || state.mode === 'dungeon' || state.playerDying) && p.hp <= 0);
  document.getElementById('stun-vignette').classList.toggle('show', !isSpectating && p.stun > 0);
  if(!isSpectating){
  p.mp = Math.min(p.maxMp, p.mp + Math.max(6, p.maxMp * 0.03) * dt);
  p.hp = Math.min(p.maxHp, p.hp + Math.max(1, p.maxHp * 0.005) * dt);

  const eqSkin = SKINS[save.equippedSkin] || SKINS.default;
  if(eqSkin.currency === 'diamond' && Math.random() < 0.45){
    const fxCol = eqSkin.fx === 'fire' ? (Math.random()<0.5?'#ff5722':'#ffd740')
                : eqSkin.fx === 'lightning' ? '#00e5ff'
                : eqSkin.fx === 'darkfire' ? '#d500f9'
                : eqSkin.fx === 'phoenix' ? '#ffab00'
                : '#80d8ff';
    state.particles.push({ x: p.x + rand(-14,14), y: p.y + rand(-12,12), vx: rand(-15,15), vy: rand(-55,-20), color: fxCol, life: 0.55, maxLife: 0.55, r: rand(2,4.2) });
  }

  let moving = false;
  if(!state.ghosts) state.ghosts = [];
  for(let gi = state.ghosts.length - 1; gi >= 0; gi--){
    state.ghosts[gi].life -= dt;
    if(state.ghosts[gi].life <= 0) state.ghosts.splice(gi, 1);
  }
  if(p.dashing > 0){
    p.dashing -= dt;
    p.x += p.dashVx * dt; p.y += p.dashVy * dt;
    resolveCampaignTreeCollisions(p);
    p.x = Math.max(MAP_BOUNDS.minX + p.r, Math.min(MAP_BOUNDS.maxX - p.r, p.x));
    p.y = Math.max(MAP_BOUNDS.minY + p.r, Math.min(MAP_BOUNDS.maxY - p.r, p.y));
    p.walkAnim += dt * 18;
    if(state.ghosts.length < 8) state.ghosts.push({ x: p.x, y: p.y, facing: p.facing, walkAnim: p.walkAnim, life: 0.22, maxLife: 0.22, cls: p.cls, skinKey: save.equippedSkin });
    if(Math.random() < 0.7) particle(p.x, p.y, '#8bd4ff', 2, 60, 0.35);
    if(p.dashing <= 0){ p.dashVx = 0; p.dashVy = 0; }
    p.vx = 0; p.vy = 0;
    moving = true;
  } else if(p.stun > 0 && !(p.buffs && p.buffs.warriorShield > 0)){
    p.stun -= dt;
    p.vx = 0; p.vy = 0;
  } else {
    if(p.buffs && p.buffs.warriorShield > 0){
      p.slow = 0;
      p.stun = 0;
    }
    const _wShieldSpd = (p.buffs && p.buffs.warriorShield > 0) ? 1.28 : 1;
    let jx = state.input.joy.x, jy = state.input.joy.y; if (typeof archer3d === "object" && archer3d && archer3d.freeCamInit && typeof archer3d.camYaw === "number") { const cy = archer3d.camYaw, fwd = -jy, str = jx; jx = Math.sin(cy) * fwd - Math.cos(cy) * str; jy = Math.cos(cy) * fwd + Math.sin(cy) * str; }
    const joyMag = Math.hypot(jx, jy);
    if(joyMag > 0.02){
      const nx = jx / joyMag, ny = jy / joyMag;
      const strength = Math.min(1, Math.pow(joyMag, 0.78));
      const mobBoost = 1.18;
      p.vx = nx * p.speed * _wShieldSpd * mobBoost * strength;
      p.vy = ny * p.speed * _wShieldSpd * mobBoost * strength;
      p.facing = Math.atan2(ny, nx);
      moving = true;
    } else { p.vx *= 0.55; p.vy *= 0.55; if(Math.abs(p.vx)<2) p.vx=0; if(Math.abs(p.vy)<2) p.vy=0; }
    let kx = 0, ky = 0;
    if(state.keys['w'] || state.keys['arrowup']) ky -= 1;
    if(state.keys['s'] || state.keys['arrowdown']) ky += 1;
    if(state.keys['a'] || state.keys['arrowleft']) kx -= 1;
    if(state.keys['d'] || state.keys['arrowright']) kx += 1;
    if(kx || ky){ const m = Math.hypot(kx, ky); p.vx = (kx/m)*p.speed*_wShieldSpd; p.vy = (ky/m)*p.speed*_wShieldSpd; p.facing = Math.atan2(p.vy, p.vx); moving = true; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    resolveCampaignTreeCollisions(p);
    const c = clampToMap(p.x, p.y, p.r); p.x = c.x; p.y = c.y;
    if(moving) p.walkAnim += dt * (getActiveMount() ? 15 : 12); else p.walkAnim *= 0.85;

    const actMt = getActiveMount();
    if(moving && actMt && actMt.currency === 'diamond' && Math.random() < 0.65){
      state.particles.push({ x: p.x + rand(-10,10), y: p.y + 12, vx: rand(-25,25), vy: rand(-35,-10), color: Math.random()<0.5?actMt.mane:actMt.accent, life: 0.45, maxLife: 0.45, r: rand(2.5,4.5) });
    }
  }
  }

  archer3d.isMoving = !!(p.dashing > 0 || Math.hypot(p.vx || 0, p.vy || 0) > 4 || (typeof joy !== 'undefined' && joy.active && Math.hypot(joy.dx || 0, joy.dy || 0) > 0.12));
  updateArcher3D(dt);

  state.enemies.forEach(e => updateEnemy(e, dt));
  if (state.mode === 'campaign' && state.enemies.length > 0) {
    const alive = state.enemies.filter(e => e && e.hp > 0 && !e.isDailyBoss);
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      const ra = a.r || 18;
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j];
        const rb = b.r || 18;
        const minSep = ra + rb + 14;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < minSep) {
          const ang = d > 1e-3 ? Math.atan2(dy, dx) : ((i * 2.39996 + j) % (Math.PI * 2));
          const push = (minSep - d) * 0.52;
          const px = Math.cos(ang) * push;
          const py = Math.sin(ang) * push;
          a.x -= px; a.y -= py;
          b.x += px; b.y += py;
        }
      }
    }
    if (typeof archer3d !== 'undefined' && archer3d.campaignColliders && typeof world2Dto3D === 'function') {
      const o0 = world2Dto3D(0, 0);
      const sx = world2Dto3D(1, 0);
      const sy = world2Dto3D(0, 1);
      const dxP = (o0 && sx) ? (sx.wx - o0.wx) : 0;
      const dzP = (o0 && sy) ? (sy.wz - o0.wz) : 0;
      const p3 = (o0 && state.player) ? world2Dto3D(state.player.x, state.player.y) : null;
      const prx = p3 ? (p3.wx - o0.wx) : 0;
      const prz = p3 ? (p3.wz - o0.wz) : 0;
      if (o0 && Math.abs(dxP) > 1e-6 && Math.abs(dzP) > 1e-6) {
        const steerStep = Math.min(0.08, Math.max(0.016, dt || 0.016)) * 4.2;
        for (const e of alive) {
          const m3 = world2Dto3D(e.x, e.y);
          if (!m3) continue;
          let rx = m3.wx - o0.wx;
          let rz = m3.wz - o0.wz;
          const mobR3D = 0.72;
          let moved = false;
          for (const c of archer3d.campaignColliders) {
            const dx = rx - c.x;
            const dz = rz - c.z;
            const d = Math.hypot(dx, dz);
            const senseD = c.r + mobR3D + 1.45;
            if (d < senseD) {
              const nx = d > 1e-4 ? dx / d : 1;
              const nz = d > 1e-4 ? dz / d : 0;
              if (!e._avoidDir) {
                const toPx = prx - rx;
                const toPz = prz - rz;
                const cross = nx * toPz - nz * toPx;
                e._avoidDir = cross >= 0 ? 1 : -1;
              }
              const tx = -nz * e._avoidDir;
              const tz = nx * e._avoidDir;
              const weight = 1 - (d / senseD);
              rx += tx * steerStep * (0.65 + weight);
              rz += tz * steerStep * (0.65 + weight);
              moved = true;
            }
            const minD = c.r + mobR3D;
            const ndx = rx - c.x;
            const ndz = rz - c.z;
            const nd = Math.hypot(ndx, ndz);
            if (nd < minD) {
              rx = c.x + (nd > 1e-4 ? ndx / nd : 1) * minD;
              rz = c.z + (nd > 1e-4 ? ndz / nd : 0) * minD;
              moved = true;
            }
          }
          if (!moved) e._avoidDir = 0;
          if (archer3d.campaignArenaRadius) {
            const maxR = Math.max(2, archer3d.campaignArenaRadius - mobR3D);
            const dr = Math.hypot(rx, rz);
            if (dr > maxR) {
              rx = (rx / dr) * maxR;
              rz = (rz / dr) * maxR;
              moved = true;
            }
          }
          if (moved) {
            e.x = rx / dxP;
            e.y = rz / dzP;
          }
        }
      }
    }
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);

  for(const trap of state.traps){
    if(trap.isSpinningTrap){
      trap.phaseOffset += (trap.patrolSpeed || 1.2) * dt;
      trap.x = trap.originX + Math.cos(trap.phaseOffset) * (trap.patrolRx || 90);
      trap.y = trap.originY + Math.sin(trap.phaseOffset * 1.3) * (trap.patrolRy || 70);
      const tc = clampToMap(trap.x, trap.y, trap.r + 12);
      trap.x = tc.x; trap.y = tc.y;
      trap.spinAngle = (trap.spinAngle || 0) + 7.5 * dt;
    }
    if(trap.hitCd > 0) trap.hitCd -= dt;
    if(p.hp > 0 && trap.hitCd <= 0 && dist(p, trap) < trap.r + p.r && p.stun <= 0 && p.dashing <= 0){
      trap.hitCd = 3.0;
      if(isWarriorImmune(p)){ floatWarriorImmune(p); return; }
      const dmg = applyDefense(trap.dmg, p.def);
      p.hp -= dmg; p.hitFlash = 0.2; p.stun = trap.isSpinningTrap ? 1.8 : 1.0;
      Audio.sfx.trap();
      damageNum(p.x, p.y - 30, Math.round(dmg), '#ff8800');
      floatText(p.x, p.y - 55, trap.isSpinningTrap ? '⚠️ ATORDOADO!' : '⚠️ PARALISADO!', '#ff8800');
      particle(p.x, p.y, '#ff8800', 20, 180, 0.7);
      state.camera.shake = Math.max(state.camera.shake, 10);
      if(p.hp <= 0){ playerDeath(); return; }
    }
  }

  for(let i = state.projectiles.length-1; i >= 0; i--){
    const pr = state.projectiles[i];
    const prevMeshPos = pr.mesh3d ? pr.mesh3d.position.clone() : null;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    if(pr.life <= 0){
      removeProjectile3DMesh(pr);
      state.projectiles.splice(i,1);
      continue;
    }
    if(pr.isFireball && !pr.mesh3d && pr.owner && pr.owner.isPlayer && shouldUseArcher3D(pr.owner)) attach3DArrowToProjectile(pr, !!pr.isMulti);
    if(pr.mesh3d){
      const { wx, wz } = world2Dto3D(pr.x, pr.y);
      const elapsed = Math.max(0, (pr.maxLife || 1.0) - pr.life);
      const prog = Math.min(1, elapsed / 0.24);
      const startWy = typeof pr.startWy === 'number' ? pr.startWy : 1.12;
      const targetWy = typeof pr.targetWy === 'number' ? pr.targetWy : 0.58;
      const wy = startWy + (targetWy - startWy) * prog;
      pr.mesh3d.position.set(wx, wy, wz);
      if(pr.isFireball3d){
        if(pr.mixer3d) pr.mixer3d.update(dt);
        if(pr.fireSpinMesh) pr.fireSpinMesh.rotation.y += dt * 4.5;
        if(pr.fireTrail3d) pr.fireTrail3d.scale.z = 0.92 + Math.sin(performance.now() * 0.03) * 0.16;
        if(Math.random() < 0.85){
          const backAng = (pr.ang || 0) + Math.PI;
          const bx = pr.x + Math.cos(backAng) * 24 + (Math.random() - 0.5) * 10;
          const by = pr.y + Math.sin(backAng) * 24 + (Math.random() - 0.5) * 10;
          particle(bx, by, Math.random() < 0.65 ? '#fde047' : '#fef08a', 2, 18, 0.24);
        }
      } else if(prevMeshPos){
        const delta3d = pr.mesh3d.position.clone().sub(prevMeshPos);
        if(delta3d.lengthSq() > 1e-8){
          pr.mesh3d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta3d.normalize());
        }
      }
    }
    if(pr.owner && pr.owner.isPlayer){
      if(pr.mesh3d && !pr.isFireball3d && Math.random() < 0.7) particle(pr.x, pr.y, pr.isMulti ? '#34d399' : '#fde047', 1, 22, 0.22);
      else if(!pr.invisible && Math.random() < 0.6) particle(pr.x, pr.y, pr.color, 1, 25, 0.25);
      for(const e of state.enemies){
        if(!isHostileToPlayer(e)) continue;
        if(dist(pr, e) < e.r + pr.r){
          if(pr.explodeRadius){
            state.enemies.forEach(en => { if(isHostileToPlayer(en) && dist(en, pr) < pr.explodeRadius) dealDamage(en, pr.dmg); });
            state.fx.push({type:'meteorImpact', x:pr.x, y:pr.y, life:1.05, maxLife:1.05, radius:pr.explodeRadius, color:'#ff6d00'});
            state.fx.push({type:'ring', x:pr.x, y:pr.y, life:0.45, maxLife:0.45, radius:pr.explodeRadius, color:'#ffd54f'});
            particle(pr.x, pr.y, '#ffab40', 30, 300, 0.75);
            state.camera.shake = Math.max(state.camera.shake, 7);
            removeProjectile3DMesh(pr);
            state.projectiles.splice(i,1); break;
          } else {
            dealDamage(e, pr.dmg);
            if(pr.mesh3d){
              spawn3DImpactVFX(pr.x, pr.y, pr.isMulti);
              state.fx.push({type:'ring', x:pr.x, y:pr.y, life:0.22, maxLife:0.22, radius:pr.isMulti ? 26 : 20, color:pr.isMulti ? '#34d399' : '#fde047'});
              particle(pr.x, pr.y, pr.isMulti ? '#34d399' : '#fde047', 12, 160, 0.42);
              removeProjectile3DMesh(pr);
            } else {
              particle(pr.x, pr.y, pr.color, 8, 120, 0.4);
            }
            state.projectiles.splice(i,1); break;
          }
        }
      }
    }
  }

  for(let i = state.enemyProjectiles.length-1; i >= 0; i--){
    const pr = state.enemyProjectiles[i];
    if(pr.homingTurnRate && (pr.homingLife || 0) > 0 && p && p.hp > 0 && dist(pr, p) > 75){
      pr.homingLife -= dt;
      const curAng = Math.atan2(pr.vy, pr.vx);
      const spd = Math.hypot(pr.vx, pr.vy) || 240;
      const targetAng = Math.atan2(p.y - pr.y, p.x - pr.x);
      let diff = targetAng - curAng;
      while(diff > Math.PI) diff -= Math.PI * 2;
      while(diff < -Math.PI) diff += Math.PI * 2;
      const maxTurn = pr.homingTurnRate * dt;
      const newAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
      pr.vx = Math.cos(newAng) * spd;
      pr.vy = Math.sin(newAng) * spd;
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    if(pr.life <= 0){ state.enemyProjectiles.splice(i,1); continue; }
    if(Math.random() < 0.5) particle(pr.x, pr.y, pr.color, 1, 30, 0.3);
    let projConsumed = false;
    if(pr.isBrawlProj){
      for(const en of state.enemies){
        if(en === pr.owner || en.hp <= 0 || !en.isBrawlHero) continue;
        if((en.team || 'red') === (pr.team || 'red')) continue;
        if(dist(pr, en) < en.r + pr.r){
          dealDamage(en, pr.dmg, pr.owner);
          particle(pr.x, pr.y, pr.color, 10, 140, 0.4);
          state.enemyProjectiles.splice(i,1);
          projConsumed = true;
          break;
        }
      }
      if(projConsumed) continue;
      if(pr.team === 'blue') continue; // Projéteis do seu time não acertam você!
    }
    if(p.hp > 0 && dist(pr, p) < p.r + pr.r && p.dashing <= 0){
      if(isWarriorImmune(p)){ floatWarriorImmune(p); state.projectiles.splice(i, 1); continue; }
      const actual = pr.isTowerBossProj ? calcTowerBossHitDmg(pr.dmg, p, pr.towerFloor, pr.hpPct || 0.12) : applyDefense(pr.dmg, p.def);
      p.hp -= actual; p.hitFlash = 0.15;
      Audio.sfx.playerHurt();
      damageNum(p.x, p.y - 30, Math.round(actual), '#ff4444');
      particle(pr.x, pr.y, pr.color, 15, 180, 0.5);

      state.camera.shake = Math.max(state.camera.shake, 8);
      state.enemyProjectiles.splice(i,1);
      if(p.hp <= 0){ playerDeath(); return; }
    }
  }

  for(let i = state.fx.length-1; i >= 0; i--){
    const fx = state.fx[i];
    fx.life -= dt;
    fx.tickCd = (fx.tickCd || 0) - dt;
    if(fx.type === 'towerDashWarn' && fx.life <= 0.05 && !fx.hit){
      fx.hit = true;
      const b = fx.boss;
      if(b && b.hp > 0){
        const cl = clampToMap(fx.x2, fx.y2, b.r || 42);
        const p = state.player;
        if(p && p.hp > 0 && p.dashing <= 0 && pointToSegmentDist(p, b.x, b.y, cl.x, cl.y) < 52 + p.r){
          const actual = isWarriorImmune(p) ? 0 : calcTowerBossHitDmg(fx.dmg, p, b.towerFloor || 1, 0.42);
          if(actual > 0) p.hp -= actual; else floatWarriorImmune(p); p.hitFlash = 0.18; Audio.sfx.playerHurt();
          damageNum(p.x, p.y - 30, Math.round(actual), '#ff1744');
          if(p.hp <= 0){ playerDeath(); return; }
        }
        state.fx.push({ type:'dash', from:{x:b.x, y:b.y}, to:{x:cl.x, y:cl.y}, life:0.35, maxLife:0.35, color:'#ff1744' });
        b.x = cl.x; b.y = cl.y;
      }
    }
    if(fx.type === 'towerBlastWarn' && fx.life <= 0.05 && !fx.hit){
      fx.hit = true;
      const p = state.player;
      if(p && p.hp > 0 && p.dashing <= 0 && dist(p, fx) < fx.radius){
        const actual = isWarriorImmune(p) ? 0 : calcTowerBossHitDmg(fx.dmg, p, fx.towerFloor || 1, 0.48);
        if(actual > 0) p.hp -= actual; else floatWarriorImmune(p); p.hitFlash = 0.2; Audio.sfx.playerHurt();
        damageNum(p.x, p.y - 30, Math.round(actual), '#ff1744');
        if(p.hp <= 0){ playerDeath(); return; }
      }
      state.fx.push({ type:'meteorImpact', x:fx.x, y:fx.y, life:0.5, maxLife:0.5, radius:fx.radius, color:'#ff1744' });
      particle(fx.x, fx.y, '#ff5252', 28, 260, 0.7);
      state.camera.shake = Math.max(state.camera.shake, 14);
    }
    if(fx.type === 'wultSword' && fx.life < fx.maxLife - 0.36 && !fx.hit){
      fx.hit = true;
      state.enemies.forEach(e => {
        if(isHostileToPlayer(e) && dist(e, fx) < fx.radius){
          dealDamage(e, fx.dmg);
          e.stun = Math.max(e.stun || 0, 1.2);
        }
      });
      for(let k=0; k<3; k++){ particle(fx.x + rand(-34,34), fx.y + rand(-34,34), k===0?'#fef08a':k===1?'#f59e0b':'#ef4444', 24, 340, 1.0); }
      state.fx.push({type:'ring', x:fx.x, y:fx.y, life:0.7, maxLife:0.7, radius:fx.radius, color:'#f59e0b'});
      state.camera.shake = 24;
      flashScreen();
      Audio.sfx.hit();
    }
    if(fx.type === 'meteor' && fx.life < fx.maxLife - 0.4 && !fx.hit){
      fx.hit = true;
      state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, fx) < fx.radius) dealDamage(e, fx.dmg); });
      for(let k=0; k<3; k++){ particle(fx.x + rand(-30,30), fx.y + rand(-30,30), k===0?'#ffdd00':k===1?'#ff6600':'#ff2200', 25, 350, 1.2); }
      state.fx.push({type:'meteorImpact', x:fx.x, y:fx.y, life:0.8, maxLife:0.8, radius:fx.radius, color:'#ff6600'});
      state.camera.shake = 22;
      flashScreen();
      Audio.sfx.hit();
    }
    if(fx.type === 'trap'){
      if(fx.tickCd <= 0){
        fx.tickCd = 0.5;
        let hit = false;
        state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, fx) < fx.radius){ dealDamage(e, fx.dmg); e.slow = 2; hit = true; } });
        if(hit){
          state.fx.push({type:'trapPulse', x:fx.x, y:fx.y, life:0.35, maxLife:0.35, radius:fx.radius*0.9, color:'#ffaa00'});
          for(let k=0; k<6; k++){ const a = (k/6) * Math.PI*2 + Math.random(); particle(fx.x + Math.cos(a)*30, fx.y + Math.sin(a)*30, '#c9c9c9', 4, 120, 0.4); }
        }
      }
    }
    if(fx.type === 'rain'){
      fx.tickCd2 = (fx.tickCd2 || 0) - dt;
      if(fx.tickCd2 <= 0){
        fx.tickCd2 = 0.12;
        const ax = fx.x + rand(-fx.radius, fx.radius);
        const ay = fx.y + rand(-fx.radius, fx.radius);
        state.fx.push({ type:'arrow', x: ax, y: ay - 200, targetY: ay, life: 0.4, maxLife: 0.4, color: '#b8ffc8' });
      }
      if(fx.tickCd <= 0){
        fx.tickCd = 0.3;
        state.enemies.forEach(e => { if(isHostileToPlayer(e) && dist(e, fx) < fx.radius){ dealDamage(e, fx.dmg); particle(e.x, e.y, '#b8ffc8', 6, 150, 0.4); } });
      }
    }
    if(fx.type === 'mageGlyph'){
      if(fx.tickCd <= 0){
        fx.tickCd = 0.5;
        state.enemies.forEach(e => {
          if(isHostileToPlayer(e) && dist(e, fx) <= fx.radius){
            dealDamage(e, fx.dmg);
            e.slow = Math.max(e.slow || 0, 1.5);
          }
        });
      }
    }
    if(fx.life <= 0) state.fx.splice(i,1);
  }

  for(let i = state.particles.length-1; i >= 0; i--){ const pa = state.particles[i]; pa.x += pa.vx*dt; pa.y += pa.vy*dt; pa.vx *= 0.95; pa.vy *= 0.95; pa.life -= dt; if(pa.life <= 0) state.particles.splice(i,1); }
  for(let i = state.damageNums.length-1; i >= 0; i--){ const d = state.damageNums[i]; d.y += d.vy*dt; d.vy *= 0.95; d.life -= dt; if(d.life <= 0) state.damageNums.splice(i,1); }
  for(let i = state.floatingTexts.length-1; i >= 0; i--){ const ft = state.floatingTexts[i]; ft.y += ft.vy*dt; ft.life -= dt; if(ft.life <= 0) state.floatingTexts.splice(i,1); }

  if(state.ambientParticles.length < 30 && Math.random() < 0.15){
    const side = Math.floor(Math.random() * 4);
    let ax, ay;
    if(side === 0){ ax = p.x - W/2 - 50; ay = p.y + rand(-H/2, H/2); }
    else if(side === 1){ ax = p.x + W/2 + 50; ay = p.y + rand(-H/2, H/2); }
    else if(side === 2){ ax = p.x + rand(-W/2, W/2); ay = p.y - H/2 - 50; }
    else { ax = p.x + rand(-W/2, W/2); ay = p.y + H/2 + 50; }
    state.ambientParticles.push({ x: ax, y: ay, vx: rand(30, 80) * (side === 1 ? -1 : 1), vy: rand(-10, 20), life: 4, maxLife: 4, type: Math.random() < 0.5 ? 'leaf' : 'dust', color: Math.random() < 0.5 ? '#8aa86a' : '#a89878', size: rand(2, 4), rot: Math.random() * Math.PI * 2, rotSpeed: rand(-3, 3) });
  }
  for(let i = state.ambientParticles.length-1; i >= 0; i--){
    const ap = state.ambientParticles[i];
    ap.x += ap.vx*dt; ap.y += ap.vy*dt;
    ap.vy += Math.sin(state.time*2 + ap.x*0.01) * 8 * dt;
    ap.rot += ap.rotSpeed * dt;
    ap.life -= dt;
    if(ap.life <= 0) state.ambientParticles.splice(i,1);
  }

  if(state.mode === 'sanctuary' && Array.isArray(state.sanctuaryOthers)){
      if (window.OnlineSync) {
        const _peers = window.OnlineSync.updatePeers(typeof dt === 'number' ? dt : 0.016);
    for (let i = state.sanctuaryOthers.length - 1; i >= 0; i--) { if (!_peers.has(state.sanctuaryOthers[i].id)) state.sanctuaryOthers.splice(i, 1); }
        _peers.forEach((p, pid) => {
          let ex = state.sanctuaryOthers.find(o => o.id === pid);
          if (!ex) {
            ex = { id: pid, name: (p.tgt && p.tgt.name) || 'Herói', cls: (p.tgt && p.tgt.cls) || 'archer', x: p.cur.x, y: p.cur.z, _sx: p.cur.x, _sy: p.cur.z, _toX: p.cur.x, _toY: p.cur.z, hp: (p.tgt && p.tgt.hp) || 100 };
            state.sanctuaryOthers.push(ex);
          } else {
            ex._toX = p.cur.x; ex._toY = p.cur.z; ex.x = p.cur.x; ex.y = p.cur.z;
            if (p.tgt && typeof p.tgt.hp === 'number') ex.hp = p.tgt.hp;
          }
        });
      }
    const nowMs = Date.now();
      for(const op of state.sanctuaryOthers){
        const toX = typeof op._toX === 'number' ? op._toX : (Number(op.x) || 0);
        const toY = typeof op._toY === 'number' ? op._toY : (Number(op.y) || 0);
        if(typeof op._sx !== 'number'){
          op._fromX = toX; op._fromY = toY;
          op._sx = toX; op._sy = toY;
          op._dur = 200; op._recvAt = nowMs;
        }
        const stepDt = Math.min(0.05, Math.max(0.001, (nowMs - (op._lastStepMs || nowMs)) / 1000));
        op._lastStepMs = nowMs;
        const distRem = Math.hypot(toX - op._sx, toY - op._sy);
        if(distRem > 650){
          op._fromX = toX; op._fromY = toY;
          op._sx = toX; op._sy = toY;
        } else if(distRem > 0.25){
          const alpha = 1 - Math.exp(-22 * stepDt);
          op._sx = op._sx + (toX - op._sx) * alpha;
          op._sy = op._sy + (toY - op._sy) * alpha;
        } else {
          op._sx = toX;
          op._sy = toY;
        }
      if(Math.hypot(op.vx || 0, op.vy || 0) > 15){ op.walkAnim = (op.walkAnim || 0) + dt * 13; }
    }
  }
  const camTarget = (isSpectating ? (state.enemies.find(e => e.hp > 0 && ((e.isBrawlHero && e.team === 'blue') || e.isDungeonAlly)) || state.enemies.find(e => e.hp > 0) || p) : p);
  if(!Number.isFinite(state.camera.x)) state.camera.x = camTarget.x || 0;
  if(!Number.isFinite(state.camera.y)) state.camera.y = camTarget.y || 0;
  state.camera.x += ((camTarget.x || 0) - state.camera.x) * 8*dt;
  state.camera.y += ((camTarget.y || 0) - state.camera.y) * 8*dt;
  const camMinX = MAP_BOUNDS.minX + W/2, camMaxX = MAP_BOUNDS.maxX - W/2;
  const camMinY = MAP_BOUNDS.minY + H/2, camMaxY = MAP_BOUNDS.maxY - H/2;
  if(W < MAP_SIZE) state.camera.x = Math.max(camMinX, Math.min(camMaxX, state.camera.x));
  if(H < MAP_SIZE) state.camera.y = Math.max(camMinY, Math.min(camMaxY, state.camera.y));
  if(state.camera.shake > 0) state.camera.shake -= 30*dt;

  if(state.mode === 'dailyBoss'){
    if(!state.transitioning){
      state.dailyBossTimer = Math.max(0, state.dailyBossTimer - dt);
      updateDailyBossHUD();
      if(state.dailyBossTimer <= 0) finishDailyBoss();
    }
  } else if(state.mode === 'duel' || state.mode === 'tower' || state.mode === 'brawl' || state.mode === 'dungeon' || state.mode === 'sanctuary'){
    // Vitória / respawn tratados em killEntity
  } else {
    if(state.phaseInProgress && state.enemies.length === 0 && !state.transitioning) onPhaseClear();
  }

  document.getElementById('phaseNum').textContent = state.mode === 'dailyBoss' ? 'CHEFÃO DIÁRIO' : state.mode === 'tower' ? ('TORRE PISO ' + state.phase) : state.mode === 'sanctuary' ? '⛩️ SANTUÁRIO ONLINE' : state.mode === 'dungeon' ? ('MASMORRA ONDA ' + (state.dungeonWave || 1) + '/20') : state.mode === 'brawl' ? 'ARENA DE BATALHA' : state.mode === 'duel' ? 'ARENA ONLINE' : ('FASE ' + state.phase);
  const _b3 = state.mode === 'brawl' ? getArena3v3AliveCounts() : null;
  document.getElementById('phaseInfo').textContent = state.mode === 'dailyBoss' ? 'Dano em 1 min' : state.mode === 'sanctuary' ? ('💀 ' + getSanctuaryKillsToday() + '/50 hoje • 👥 ' + ((state.sanctuaryOthers ? state.sanctuaryOthers.length : 0) + 1) + ' no mapa') : state.mode === 'dungeon' ? ((state.dungeonDiff === 'epic' ? '🔥 ÉPICA' : '🛡️ NORMAL') + ' • 👥 ' + getDungeonAliveCount() + '/' + (state.enemies.filter(e => e.isDungeonAlly).length + 1) + (isSpectating ? ' • 👁️ Assistindo' : '')) : state.mode === 'brawl' ? ('🔵 ' + _b3.blueAlive + '/3 × ' + _b3.redAlive + '/3 🔴' + (isSpectating ? ' • 👁️ Assistindo' : '')) : state.mode === 'duel' ? 'Duelo 1v1' : ('Inimigos: ' + state.enemies.length);
  updateHUD();
  updateDashButton();
  updateAttackButton();
  updateAbilityButtons();
}

/* RENDERIZAÇÃO 3D ESTILIZADA */
function w2s(x, y){ return {x: x - state.camera.x + W/2, y: y - state.camera.y + H/2}; }
function hash2(x, y, s){ let h = x*374761393 + y*668265263 + s*1274126177; h = (h ^ (h>>13)) * 1274126177; return ((h ^ (h>>16)) & 0x7fffffff) / 0x7fffffff; }
const RIVERS = [{ x: -600, y: -2000, w: 200, len: 4000, seed: 1.3 },{ x: 900, y: -2000, w: 180, len: 4000, seed: 4.7 }];
const EDGE_MOUNTAIN_SPACING = 300;

let _campaignGroundPattern = null;
function getCampaignGroundPattern() {
  if (_campaignGroundPattern) return _campaignGroundPattern;
  const off = document.createElement('canvas');
  off.width = 512; off.height = 512;
  const octx = off.getContext('2d');
  octx.fillStyle = '#18212b';
  octx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const px = hash2(i, 1, 71) * 512;
    const py = hash2(i, 2, 73) * 512;
    const rad = 14 + hash2(i, 3, 79) * 34;
    const tone = hash2(i, 4, 83);
    octx.fillStyle = tone < 0.4 ? 'rgba(15, 23, 34, 0.32)' : (tone < 0.75 ? 'rgba(30, 41, 56, 0.26)' : 'rgba(45, 58, 76, 0.18)');
    octx.beginPath();
    octx.ellipse(px, py, rad, rad * 0.78, tone * Math.PI, 0, Math.PI * 2);
    octx.fill();
  }
  _campaignGroundPattern = ctx2d.createPattern(off, 'repeat');
  return _campaignGroundPattern;
}

