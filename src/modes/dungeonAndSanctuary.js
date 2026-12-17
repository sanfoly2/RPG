function openFriendsToInvite(mode){
  pendingRoomInviteType = mode;
  if(mode !== 'dungeon') closeModal('arenaRoomModal');
  openFriendsModal();
}

async function inviteFriendToMode(friendId, mode){
  let roomId = null;
  let difficulty = 'normal';
  if(mode === 'dungeon'){
    if(!myDungeonRoom) await createDungeonRoom();
    if(!myDungeonRoom){ toast('Erro ao criar sala da Masmorra.', '#ff6b6b'); return; }
    roomId = myDungeonRoom.id;
    difficulty = myDungeonRoom.difficulty || 'normal';
  } else {
    if(!currentArenaRoom && typeof createArenaRoomOnServer === 'function'){
      await createArenaRoomOnServer();
    } else if(!currentArenaRoom && typeof openArenaRoom === 'function'){
      await openArenaRoom();
      closeModal('arenaRoomModal');
    }
    if(!currentArenaRoom){ toast('Entre ou crie uma Sala Arena 3v3 primeiro!', '#fbbf24'); return; }
    roomId = currentArenaRoom.id;
  }
  try {
    const me = getMyOnlineProfile();
    await fetchJsonTimeout(PAYMENT_API_URL + '/online/invite/send', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({
        fromId: me.id,
        fromName: me.name,
        fromPower: me.power,
        targetId: friendId,
        type: mode,
        roomId,
        difficulty
      })
    }, 3500);
    toast(`📨 Convite de ${mode === 'dungeon' ? 'Masmorra' : 'Arena 3v3'} enviado!`, '#8bd48b');
    if(mode === 'dungeon'){
      closeModal('friendsModal');
      openModal('onlineModal');
      openOnlineSubView('dungeon');
    } else if(mode === 'arena3v3'){
      closeModal('friendsModal');
      closeModal('onlineModal');
      openModal('arenaRoomModal');
      if(typeof renderArenaRoomUI === 'function') renderArenaRoomUI();
      if(!arenaRoomPollTimer && typeof pollArenaRoomState === 'function'){
        arenaRoomPollTimer = setInterval(pollArenaRoomState, 2000);
      }
    }
  } catch(e){ toast('Erro ao enviar convite.', '#ff6b6b'); }
}

let _globalInviteTimer = null;
let _dismissedInviteIds = new Set();
async function pollGlobalInvites(){
  if(!save || !save.cls || state.gameStarted) return;
  try {
    const res = await fetchJsonTimeout(PAYMENT_API_URL + '/online/invites?playerId=' + encodeURIComponent(getPlayerUniqueId()), {}, 2800);
    if(!res || !res.ok) return;
    _unreadFriendIds = Array.isArray(res.unreadFriendIds) ? res.unreadFriendIds : [];
    const totalUnread = Number(res.unreadMessageTotal || 0);
    const reqCount = Number(res.friendRequestCount || 0);
    const fDot = document.getElementById('lobbyFriendsDot');
    if(fDot) fDot.style.display = (totalUnread > 0 || reqCount > 0) ? 'block' : 'none';
    if(totalUnread > _lastUnreadFriendMsgTotal || reqCount > _lastFriendReqCount){
      try { if(Audio && Audio.sfx && Audio.sfx.message) Audio.sfx.message(); } catch(e){}
      if(document.getElementById('friendsModal')?.classList.contains('show')){
        if(_activeDmFriendId) loadFriendDm(_activeDmFriendId);
        else fetchAndRenderFriends();
      }
    }
    _lastUnreadFriendMsgTotal = totalUnread;
    _lastFriendReqCount = reqCount;
    const list = (res.roomInvites || []).filter(i => !_dismissedInviteIds.has(i.id));
    const banner = document.getElementById('globalRoomInviteBanner');
    if(!banner) return;
    if(list.length === 0){
      banner.classList.remove('show');
      return;
    }
    const inv = list[list.length - 1];
    const modeTxt = inv.type === 'arena3v3'
      ? '⚔️ Arena 3v3'
      : `🏰 Masmorra (${inv.difficulty === 'epic' ? 'Épica 🔥' : 'Normal 🛡️'})`;
    banner.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <div style="font-size:12px;line-height:1.35;color:#fff">
          <b style="color:#fbbf24">${String(inv.fromName||'Amigo').replace(/</g,'&lt;')}</b> convidou você para <b>${modeTxt}</b>!<br>
          <span style="font-size:10.5px;color:#cbd5e1">⚡ Poder: ${Number(inv.fromPower||0).toLocaleString('pt-BR')} • Sala ${inv.roomId}</span>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button type="button" class="btn-primary" style="padding:7px 11px;font-size:11.5px" onclick="acceptGlobalRoomInvite('${inv.id}','${inv.type}','${inv.roomId}')">✅ Aceitar</button>
          <button type="button" class="btn-secondary" style="padding:7px 10px;font-size:11px;border-color:#ef4444;color:#fca5a5" onclick="dismissGlobalRoomInvite('${inv.id}')">✖</button>
        </div>
      </div>`;
    banner.classList.add('show');
  } catch(e){}
}

async function dismissGlobalRoomInvite(inviteId){
  _dismissedInviteIds.add(inviteId);
  const banner = document.getElementById('globalRoomInviteBanner');
  if(banner) banner.classList.remove('show');
  fetch(PAYMENT_API_URL + '/online/invite/dismiss', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ playerId: getPlayerUniqueId(), inviteId })
  }).catch(()=>{});
}

async function acceptGlobalRoomInvite(inviteId, type, roomId){
  await dismissGlobalRoomInvite(inviteId);
  if(type === 'dungeon'){
    openModal('onlineModal');
    switchOnlineTab('dungeon');
    await joinDungeonRoom(roomId);
  } else {
    closeModal('onlineModal');
    if(typeof joinArenaRoom === 'function') await joinArenaRoom(roomId);
    else if(typeof joinArenaRoomFromChat === 'function') await joinArenaRoomFromChat(roomId);
  }
}

if(!_globalInviteTimer){
  _globalInviteTimer = setInterval(pollGlobalInvites, 3500);
  setTimeout(pollGlobalInvites, 1200);
}


// === SANTUÁRIO ONLINE (MINI MUNDO ABERTO • 5 ZONAS • 150 MONSTROS • 50/DIA) ===
const SANCTUARY_ZONES = [
  { id:'green',  name:'Zona Verde (20k+)',    x:-1150, y:-1050, r:400, color:'#22c55e', hp:14000,   dmg:2250,   speed:95,  mobR:18, drop:1,  gem:'green',  count:30 },
  { id:'blue',   name:'Zona Azul (20k+)',     x: 1150, y:-1050, r:400, color:'#38bdf8', hp:14000,   dmg:2250,   speed:95,  mobR:18, drop:1,  gem:'white',  count:30 },
  { id:'orange', name:'Zona Laranja (100k+)', x:-1150, y: 1050, r:420, color:'#f97316', hp:115000,  dmg:16000,  speed:115, mobR:22, drop:3,  gem:'yellow', count:30 },
  { id:'purple', name:'Zona Roxa (400k+)',    x: 1150, y: 1050, r:420, color:'#a855f7', hp:580000,  dmg:72500,  speed:135, mobR:26, drop:5,  gem:'yellow', count:30 },
  { id:'red',    name:'Zona Vermelha (1M+)',  x:    0, y:-1450, r:440, color:'#ef4444', hp:1850000, dmg:210000, speed:155, mobR:30, drop:10, gem:'red',    count:30 }
];
let sanctuarySyncTimer = null;
let _sanctuarySyncBusy = false;

function getSanctuaryKillsToday(){
  if(save.sanctuaryDailyDate !== getTodayStr()){
    save.sanctuaryDailyDate = getTodayStr();
    save.sanctuaryDailyKills = 0;
  }
  return save.sanctuaryDailyKills || 0;
}

let _sanctuaryRewardsOpen = false;
function toggleSanctuaryRewards(){
  _sanctuaryRewardsOpen = !_sanctuaryRewardsOpen;
  const panel = document.getElementById('sanctuaryRewardsPanel');
  if(panel) panel.style.display = _sanctuaryRewardsOpen ? 'flex' : 'none';
}

function renderSanctuaryLobby(){
  const wrap = document.getElementById('sanctuaryLobbyWrap');
  if(!wrap) return;
  const kills = getSanctuaryKillsToday();
  wrap.innerHTML = `
    <div style="background:rgba(15,23,42,0.88);border:1.5px solid rgba(56,189,248,0.4);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="font-family:'Cinzel','Exo 2',serif;font-size:15px;font-weight:900;color:#7ce8ff;letter-spacing:1px">SANTUÁRIO</div>
        <div style="padding:4px 10px;border-radius:8px;background:rgba(251,191,36,0.14);border:1px solid rgba(251,191,36,0.45);color:#fde68a;font-size:11px;font-weight:900">💀 ${kills}/50 hoje</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn-primary" style="flex:1.4;padding:11px;font-size:13px" onclick="enterSanctuary()">⛩️ Entrar no Santuário</button>
        <button type="button" class="btn-secondary" style="flex:1;padding:11px;font-size:12.5px;border-color:#fbbf24;color:#fde047" onclick="toggleSanctuaryRewards()">🎁 Recompensas</button>
      </div>
      <div id="sanctuaryRewardsPanel" style="display:${_sanctuaryRewardsOpen?'flex':'none'};flex-direction:column;gap:6px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.1)">
        <div style="font-size:11px;font-weight:800;color:#cbd5e1">Drop por abate em cada área (máx. 50 abates/dia):</div>
        <div style="padding:6px 8px;border-radius:8px;background:rgba(34,197,94,0.16);border:1px solid #22c55e;color:#86efac;font-size:11px">🟢 <b>Mob Verde (20k+):</b> +1 💎 + 1 de cada pedra</div>
        <div style="padding:6px 8px;border-radius:8px;background:rgba(56,189,248,0.16);border:1px solid #38bdf8;color:#7ce8ff;font-size:11px">🔵 <b>Mob Azul (20k+):</b> +1 💎 + 1 de cada pedra</div>
        <div style="padding:6px 8px;border-radius:8px;background:rgba(249,115,22,0.16);border:1px solid #f97316;color:#fdba74;font-size:11px">🟠 <b>Mob Laranja (100k+):</b> +3 💎 + 3 de cada pedra</div>
        <div style="padding:6px 8px;border-radius:8px;background:rgba(168,85,247,0.16);border:1px solid #a855f7;color:#d8b4fe;font-size:11px">🟣 <b>Mob Roxo (400k+):</b> +5 💎 + 5 de cada pedra</div>
        <div style="padding:6px 8px;border-radius:8px;background:rgba(239,68,68,0.18);border:1px solid #ef4444;color:#fca5a5;font-size:11px">🔴 <b>Mob Vermelho (1M+):</b> +10 💎 + 10 de cada pedra</div>
      </div>
    </div>`;
}

function spawnSingleSanctuaryMob(zone){
  const ang = Math.random() * Math.PI * 2;
  const rad = 40 + Math.random() * (zone.r - 75);
  const mx = zone.x + Math.cos(ang) * rad;
  const my = zone.y + Math.sin(ang) * rad;
  const type = zone.id === 'red' ? 'boss' : (zone.id === 'purple' ? 'orc' : 'skeleton');
  const m = createEnemy(type, mx, my, 10);
  m.isSanctuaryMob = true;
  m.sancZone = zone;
  m.sancTier = zone.id;
  m.sancDrop = zone.drop;
  m.sancGem = zone.gem;
  m.homeX = mx;
  m.homeY = my;
  m.hp = zone.hp;
  m.maxHp = zone.hp;
  m.dmg = zone.dmg;
  m.speed = zone.speed;
  m.r = zone.mobR;
  m.color = zone.color;
  m.body = zone.color;
  m.xp = 0;
  m.ranged = false;
  m.summonCd = 9999;
  state.enemies.push(m);
}

function handleSanctuaryMobKill(e){
  const kills = getSanctuaryKillsToday();
  if(kills < 50){
    save.sanctuaryDailyDate = getTodayStr();
    save.sanctuaryDailyKills = kills + 1;
    const qty = e.sancDrop || 1;
    save.diamonds = (save.diamonds || 0) + qty;
    const gObj = { white:qty, green:qty, yellow:qty, red:qty };
    addGems(gObj);
    persist();
    updateHUD();
    floatText(e.x, e.y - 44, `+${qty}💎 +${qty} de cada pedra`, '#fbbf24');
    toast(`⛩️ Abate ${save.sanctuaryDailyKills}/50 hoje • +${qty}💎 e +${qty} de cada pedra!`, '#86efac');
  } else {
    toast('⚠️ Limite de 50 monstros/dia no Santuário atingido!', '#fbbf24');
  }
  const z = e.sancZone;
  if(z){
    setTimeout(() => {
      if(state.mode === 'sanctuary' && state.gameStarted) spawnSingleSanctuaryMob(z);
    }, 8000);
  }
}

function enterSanctuary(){
  clearBattle3DScene();
  closeModal('onlineModal');
  closeModal('modePicker');
  Audio.stopMusic();
  runLoadingScreen('ENTRANDO NO SANTUÁRIO...', 1000, () => {
    document.getElementById('game').classList.add('in-battle');
    document.getElementById('dailyBossHud').style.display = 'none';
    const chatHud = document.getElementById('sanctuaryChatHud');
    if(chatHud) chatHud.style.display = 'flex';
    state.mode = 'sanctuary';
    state.phase = 1;
    state.sanctuaryOthers = [];
    state.gameOver = false;
    state.gameStarted = true;
    state.transitioning = false;
    state.phaseInProgress = true;
    state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
    state.player = createPlayer(save.cls);
    state.player.x = 0; state.player.y = 0;
    state.camera.x = 0; state.camera.y = 0;
    for(const z of SANCTUARY_ZONES){
      for(let i = 0; i < z.count; i++) spawnSingleSanctuaryMob(z);
    }
    buildAbilities(); updateHUD(); Audio.startMusic();
    showWave('⛩️ SANTUÁRIO ONLINE');
    startSanctuarySync();
  });
}

function leaveSanctuary(){
  if(sanctuarySyncTimer){ clearTimeout(sanctuarySyncTimer); sanctuarySyncTimer = null; }
  const chatHud = document.getElementById('sanctuaryChatHud');
  if(chatHud) chatHud.style.display = 'none';
  if(state.mode === 'sanctuary'){
    state.sanctuaryOthers = [];
    fetch(PAYMENT_API_URL + '/online/sanctuary/leave', {
      method:'POST', headers:{'Content-Type':'application/json'},
      keepalive: true,
      body: JSON.stringify({ id: getPlayerUniqueId() })
    }).catch(()=>{});
  }
}

let _sanctuaryChatTs = 0;
function startSanctuarySync(){
  if(sanctuarySyncTimer){ clearTimeout(sanctuarySyncTimer); sanctuarySyncTimer = null; }
  _sanctuaryChatTs = 0;
  const doSync = () => {
    if(state.mode !== 'sanctuary' || !state.gameStarted) return;
    const tStart = Date.now();
    const p = state.player;
    fetchJsonTimeout(PAYMENT_API_URL + '/online/sanctuary/sync', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({
        id: getPlayerUniqueId(),
        name: save.name || 'Herói',
        cls: save.cls || 'tank',
        gender: save.gender || 'male',
        skin: save.equippedSkin || null,
        wing: save.equippedWing || null,
        mount: save.equippedMount || null,
        power: calcPlayerPower(),
        x: Math.round(p ? p.x : 0),
        y: Math.round(p ? p.y : 0),
        hp: Math.round(p ? p.hp : 100),
        maxHp: Math.round(p ? p.maxHp : 100),
        chatTs: _sanctuaryChatTs
      })
    }, 3500).then(res => {
      if(!res || !res.ok) return;
      state.sanctuaryOthers = Array.isArray(res.players) ? res.players.filter(o => o.id !== getPlayerUniqueId()) : [];
      const msgs = Array.isArray(res.newChats) ? res.newChats : [];
      for(const m of msgs){
        if(m.ts > _sanctuaryChatTs) _sanctuaryChatTs = m.ts;
        const box = document.getElementById('sanctuaryChatScroll');
        if(box){
          const div = document.createElement('div');
          div.className = 'sanc-chat-msg';
          div.innerHTML = `<b style="color:${m.color || '#38bdf8'}">${String(m.name||'Herói').replace(/</g,'&lt;')}</b>: ${String(m.text||'').replace(/</g,'&lt;')}`;
          box.appendChild(div);
          box.scrollTop = box.scrollHeight;
        }
      }
    }).catch(() => {}).finally(() => {
      if(state.mode === 'sanctuary' && state.gameStarted){
        sanctuarySyncTimer = setTimeout(doSync, 2000);
      }
    });
  };
  doSync();
}

function toggleSanctuaryChat(){
  const wrap = document.getElementById('sanctuaryChatBox');
  if(!wrap) return;
  const hidden = wrap.style.display === 'none';
  wrap.style.display = hidden ? 'flex' : 'none';
}

function sendSanctuaryChat(){
  const inp = document.getElementById('sanctuaryChatInput');
  if(!inp) return;
  const text = inp.value.trim();
  if(!text) return;
  inp.value = '';
  fetch(PAYMENT_API_URL + '/online/sanctuary/chat', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ id: getPlayerUniqueId(), name: save.name || 'Herói', text })
  }).catch(() => {});
}

export {
  openFriendsToInvite,
  inviteFriendToMode,
  pollGlobalInvites,
  dismissGlobalRoomInvite,
  acceptGlobalRoomInvite,
  SANCTUARY_ZONES,
  getSanctuaryKillsToday,
  toggleSanctuaryRewards,
  renderSanctuaryLobby,
  spawnSingleSanctuaryMob,
  handleSanctuaryMobKill,
  enterSanctuary,
  leaveSanctuary,
  startSanctuarySync,
  toggleSanctuaryChat,
  sendSanctuaryChat
};
