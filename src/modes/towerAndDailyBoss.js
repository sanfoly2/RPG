/* DESAFIO DIÁRIO DO CHEFÃO (1 MINUTO POR DANO -> PEDRAS VERMELHAS) */
function canPlayDailyBossToday(){
  if(!save.dailyBoss) save.dailyBoss = { lastDate:null, bestPct:0, lastPct:0 };
  return save.dailyBoss.lastDate !== getTodayStr();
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
function startDailyBoss(){
  clearBattle3DScene();
  if(!canPlayDailyBossToday()){
    toast('Você já enfrentou o Chefão Diário hoje! Volte amanhã.', '#ffd54f');
    return;
  }
  closeModal('modePicker');
  document.getElementById('game').classList.add('in-battle');
  state.mode = 'dailyBoss';
  const b = getBracketForLevel(save.level);
  const dbKills = (save.dailyBoss && save.dailyBoss.kills) || 0;
  const dbHpMult = Math.pow(2, dbKills);
  state.dailyBossTimer = 60;
  state.dailyBossDamage = 0;
  state.dailyBossMaxHp = b.bossHp * dbHpMult;
  state.gameOver = false; state.gameStarted = true; state.transitioning = false; state.phaseInProgress = false;
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
  state.player = createPlayer(save.cls);
  state.camera.x = 0; state.camera.y = 0;
  const boss = createEnemy('boss', 220, 0, Math.max(5, save.level));
  boss.hp = state.dailyBossMaxHp;
  boss.maxHp = state.dailyBossMaxHp;
  boss.speed = 0;
  boss.dmg = 0;
  boss.ranged = false;
  boss.isDailyBoss = true;
  boss.name = dbHpMult > 1 ? `CHEFÃO DIÁRIO (${b.label} • Vida x${dbHpMult})` : `CHEFÃO DIÁRIO (${b.label})`;
  boss.r = 58;
  state.enemies.push(boss);
  document.getElementById('dailyBossHud').style.display = 'block';
  updateDailyBossHUD();
  buildAbilities(); updateHUD(); Audio.startMusic();
  Audio.sfx.bossSpawn();
  showWave('CHEFÃO DIÁRIO • 1 MIN!');
  flashScreen();
}
function finishDailyBoss(){
  if(state.transitioning) return;
  clearBattle3DScene();
  state.transitioning = true;
  state.gameStarted = false;
  Audio.stopMusic();
  Audio.sfx.phaseComplete();
  const pct = Math.min(100, (state.dailyBossDamage / Math.max(1, state.dailyBossMaxHp)) * 100);
  const stones = Math.floor(pct / 10);
  save.gems.red += stones;
  if(!save.dailyBoss) save.dailyBoss = { lastDate:null, bestPct:0, lastPct:0, kills:0 };
  save.dailyBoss.lastDate = getTodayStr();
  save.dailyBoss.lastPct = Number(pct.toFixed(1));
  save.dailyBoss.bestPct = Math.max(save.dailyBoss.bestPct || 0, save.dailyBoss.lastPct);
  if(pct >= 100) save.dailyBoss.kills = (save.dailyBoss.kills || 0) + 1;
  const nextMult = Math.pow(2, save.dailyBoss.kills || 0);
  persist();
  document.getElementById('dailyBossHud').style.display = 'none';
  document.getElementById('dbResTitle').textContent = pct >= 100 ? '🏆 100% DE DANO NO CHEFÃO!' : '👹 TEMPO ESGOTADO!';
  document.getElementById('dbResSub').textContent = pct >= 100
    ? `🔥 Chefão derrotado 100%! Na próxima vez ele renascerá com o DOBRO de vida (Vida x${nextMult})!`
    : (stones > 0 ? 'Você garantiu Pedras Vermelhas gratuitas!' : 'Aumente seu Poder e equipamentos para causar mais dano amanhã!');
  document.getElementById('dbResStats').innerHTML = `
    <div>⚡ Seu Poder: <b>${calcPlayerPower().toLocaleString('pt-BR')}</b></div>
    <div>💥 Dano Causado: <b>${Math.round(state.dailyBossDamage).toLocaleString('pt-BR')}</b> / ${state.dailyBossMaxHp.toLocaleString('pt-BR')} (<b>${pct.toFixed(1)}%</b>)</div>
    <div style="margin-top:6px;font-size:16px;color:#ff8a80"><b>${stoneDiamond('red',15)} +${stones} Pedra${stones === 1 ? '' : 's'} Vermelha${stones === 1 ? '' : 's'}</b></div>`;
  openModal('dailyBossResultModal');
}

/* TORRE DOS CHEFÕES */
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
function switchTowerTab(tab){
  document.querySelectorAll('#towerModal .tab').forEach(t => t.classList.toggle('active', t.dataset.ttab === tab));
  document.querySelectorAll('#towerModal .tab-pane').forEach(p => p.classList.toggle('active', p.id === 'ttab-' + tab));
  if(tab === 'shop') renderTowerShop();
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
function buyTowerMount(key){
  const m = MOUNTS[key];
  if(!m || m.currency !== 'bossCoins') return;
  if((save.ownedMounts || []).includes(key)){ equipMount(key); renderTowerShop(); return; }
  if((save.bossCoins || 0) < m.price){ toast(`Moedas do Chefão insuficientes! Precisa de ${m.price.toLocaleString('pt-BR')}.`, '#ff6b6b'); return; }
  openBuyConfirm(`Comprar <b style="color:#ffd740">${m.name}</b>?<br><span style="font-size:12px;color:#cbd5e1;display:inline-block;margin-top:5px">Tem certeza? • Custo: ${m.price.toLocaleString('pt-BR')} ${bossCoinSVG(13)}</span>`, () => {
    if((save.ownedMounts || []).includes(key) || (save.bossCoins || 0) < m.price) return;
    save.bossCoins -= m.price;
    if(!Array.isArray(save.ownedMounts)) save.ownedMounts = [];
    save.ownedMounts.push(key);
    save.equippedMount = key;
    if(state.player) recalcPlayerStats();
    persist(); Audio.sfx.purchase();
    toast(`${m.name} adquirida e equipada!`, '#ffd54f');
    renderTowerModal(); renderTowerShop(); updateHUD();
    if(document.getElementById('modePicker').classList.contains('show')) updateLobbyUI();
  });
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
function openTowerModal(){
  renderTowerModal();
  switchTowerTab('floors');
  openModal('towerModal');
}
function startTowerFloor(){
  clearBattle3DScene();
  closeModal('towerModal');
  closeModal('modePicker');
  closeModal('towerResultModal');
  Audio.stopMusic();
  const floor = save.towerFloor || 1;
  const st = getTowerBossStats(floor);
  runLoadingScreen(`TORRE DOS CHEFÕES • PISO ${floor}...`, 1600, () => {
    document.getElementById('game').classList.add('in-battle');
    document.getElementById('dailyBossHud').style.display = 'none';
    state.mode = 'tower';
    state.phase = floor;
    state.gameOver = false; state.gameStarted = true; state.transitioning = false; state.phaseInProgress = true;
    state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = []; state.ghosts = [];
    state.player = createPlayer(save.cls);
    state.camera.x = 0; state.camera.y = 0;
    const boss = createEnemy('boss', 280, 0, Math.max(20, floor * 10));
    boss.hp = st.hp;
    boss.maxHp = st.hp;
    boss.speed = st.speed;
    boss.dmg = st.dmg;
    boss.r = 44;
    boss.ranged = false;
    boss.isTowerBoss = true;
    boss.towerFloor = floor;
    boss.skillCd = 1.6;
    boss.rangedCd = 0.6;
    boss.name = `GUARDIÃO • PISO ${floor}`;
    boss.color = '#ff1744';
    boss.body = '#4a0018';
    boss.accent = '#ffd740';
    state.enemies.push(boss);
    buildAbilities(); updateHUD(); Audio.startMusic();
    Audio.sfx.bossSpawn();
    showWave(`TORRE PISO ${floor} 🗼`);
    flashScreen();
  });
}
function finishTowerFloor(floor){
  if(state.transitioning) return;
  clearBattle3DScene();
  state.transitioning = true;
  Audio.stopMusic();
  Audio.sfx.phaseComplete();
  const st = getTowerBossStats(floor);
  save.gems.yellow = (save.gems.yellow || 0) + st.yellow;
  save.gems.red = (save.gems.red || 0) + st.red;
  save.bossCoins = (save.bossCoins || 0) + st.coins;
  save.xp = (save.xp || 0) + st.xp;
  processLevelUps();
  save.towerFloor = floor + 1;
  persist(); syncCloudSave(true);
  showWave('🏆 PISO ' + floor + ' CONCLUÍDO!');
  setTimeout(() => {
    if(!state.gameStarted || state.gameOver || state.mode !== 'tower') return;
    state.gameStarted = false;
    const resEl = document.getElementById('twResRewards');
    if(resEl) resEl.innerHTML = `<div>🏆 Piso ${floor} concluído!</div><div style="margin-top:6px;color:#ffd54f"><b>+${st.yellow}</b>${stoneDiamond('yellow',14)} • <b>+${st.red}</b>${stoneDiamond('red',14)} • <b>${bossCoinSVG(14)} +${st.coins} Moedas do Chefão</b> • <b style="color:#93c5fd">✨ +${st.xp.toLocaleString('pt-BR')} XP</b></div>`;
    openModal('towerResultModal');
  }, 5000);
}
function nextTowerFloor(){
  closeModal('towerResultModal');
  startTowerFloor();
}
function returnToTowerFromResult(){
  clearBattle3DScene();
  closeModal('towerResultModal');
  state.transitioning = false;
  state.mode = 'campaign';
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
  state.player = null;
  document.getElementById('game').classList.remove('in-battle');
  showModePicker();
  openTowerModal();
}
function returnToLobbyFromDailyBoss(){
  clearBattle3DScene();
  closeModal('dailyBossResultModal');
  Audio.sfx.click();
  state.mode = 'campaign';
  state.enemies = []; state.projectiles = []; state.enemyProjectiles = []; state.fx = []; state.traps = []; state.particles = [];
  state.player = null;
  document.getElementById('game').classList.remove('in-battle');
  showModePicker();
}

export {
  canPlayDailyBossToday,
  updateDailyBossHUD,
  startDailyBoss,
  finishDailyBoss,
  getTowerBossStats,
  switchTowerTab,
  renderTowerShop,
  buyTowerMount,
  renderTowerModal,
  openTowerModal,
  startTowerFloor,
  finishTowerFloor,
  nextTowerFloor,
  returnToTowerFromResult,
  returnToLobbyFromDailyBoss
};
