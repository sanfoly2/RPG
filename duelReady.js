// Lobby do duelo 1x1: botao PRONTO, largada junta e bot
(function(){
  let gate = null, btnBox = null;
  const send = (o) => { try { window.OnlineSync && window.OnlineSync.send(o); } catch(_) {} };

  window._epicosNewGate = function(matchId, bot){
    gate = window._epicosGate = { matchId, bot, me:false, rival:bot, done:false, starting:false, lastSend:0, pingAt:0 };
  };

  function loaded(){
    const s = window.state;
    return !!(gate && s && s.mode === 'duel' && s.gameStarted && !s.gameOver && s.duelMatchId === gate.matchId);
  }

  function start(){
    if (!gate || gate.done || !loaded()) return;
    gate.done = true;
    window._epicosRivalReady = true;
    window._epicosTeam = null;
    window.state.arenaCountdown = gate.bot ? 0.8 : 3;
    hide();
  }

  window._epicosGateEvent = function(type, msg){
    if (!gate || gate.done || gate.bot) return;
    if (type === 'ready') gate.rival = true;
    else if (type === 'ping' && gate.me && loaded()) send({ t:'pong', ts: msg.ts });
    else if (type === 'pong' && !gate.starting) {
      gate.starting = true;
      const meia = Math.min(400, Math.max(0, (Date.now() - msg.ts) / 2));
      send({ t:'go' });
      setTimeout(start, meia);
    }
    else if (type === 'go' && gate.me) start();
  };

  function hide(){ if (btnBox) { btnBox.remove(); btnBox = null; } }

  function show(){
    if (!btnBox) {
      btnBox = document.createElement('div');
      btnBox.style.cssText = 'position:absolute;left:0;right:0;bottom:8%;z-index:2147482000;display:flex;flex-direction:column;align-items:center;gap:8px;font-weight:800;color:#f8fafc';
      btnBox.innerHTML = '<div></div><button type="button" style="padding:12px 44px;font-size:18px;font-weight:900;border-radius:12px;border:2px solid #bbf7d0;background:#22c55e;color:#052e16">PRONTO</button><button type="button" style="background:none;border:0;color:#94a3b8;font-weight:700">Sair</button>';
      const [, ok, sair] = btnBox.children;
      ok.onclick = () => { gate.me = true; if (gate.bot) start(); };
      sair.onclick = () => {
        gate = window._epicosGate = null; hide();
        try { window.OnlineSync && window.OnlineSync.disconnect(); } catch(_) {}
        window.returnToLobbyFromDeath && window.returnToLobbyFromDeath();
      };
      (document.getElementById('game') || document.body).appendChild(btnBox);
    }
    const [txt, ok] = btnBox.children;
    ok.disabled = gate.me; ok.style.opacity = gate.me ? '.5' : '1';
    ok.textContent = gate.me ? 'PRONTO ✔' : 'PRONTO';
    txt.textContent = gate.rival ? 'Oponente: PRONTO ✔' : 'Oponente: aguardando...';
  }

  setInterval(() => {
    if (!loaded() || gate.done) return hide();
    show();
    if (gate.bot || !gate.me) return;
    const now = Date.now();
    if (now - gate.lastSend > 500) { gate.lastSend = now; send({ t:'ready' }); }
    if (gate.rival && !gate.starting && window._epicosTeam !== 'red' && now - gate.pingAt > 1000) {
      gate.pingAt = now; send({ t:'ping', ts: now });
    }
  }, 100);

  window._epicosBotMatch = function(){
    if (!window.arenaBots || !window.startOnlineDuel) return;
    const me = window.getMyOnlineProfile();
    const bot = window.arenaBots.getBotFor1v1(me.power);
    const matchId = 'BOT-DUEL-' + Date.now().toString(36);
    try { window.OnlineSync && window.OnlineSync.disconnect(); } catch(_) {}
    window._epicosTeam = 'blue';
    window.closeModal && window.closeModal('arenaRoomModal');
    window._epicosNewGate(matchId, true);
    window.startOnlineDuel(bot, matchId);
  };

  window._epicosBotTick = function(e, dt, state){
    if (!gate || !gate.bot || !gate.done || gate.matchId !== state.duelMatchId) return;
    const p = state.player;
    if (!p || p.hp <= 0 || e.hp <= 0 || !window.arenaBots.updateBotAI) return;
    const r = window.arenaBots.updateBotAI(e, p, dt);
    e.walkAnim = (e.walkAnim || 0) + dt * 13;
    e.botAtk = (e.botAtk || 0) - dt;
    e.botSkill = (e.botSkill || 0) + dt;
    e.dmg = p.maxHp * 0.08;
    if (r.shouldAttack && e.botAtk <= 0) {
      e.botAtk = Math.max(0.35, Math.min(0.7, p.atkCd || 0.5));
      e.atkAnim = 0.28;
      const skill = e.botSkill >= 4;
      if (skill) e.botSkill = 0;
      for (const off of (skill ? [-0.3,-0.15,0,0.15,0.3] : [0])) {
        const a = e.facing + off;
        state.enemyProjectiles.push({ x:e.x, y:e.y, vx:Math.cos(a)*650, vy:Math.sin(a)*650, r:7, dmg:p.maxHp*0.035,
          color:'#ff5252', life:1.2, isArrow:true, isBrawlProj:true, foeArrow:true, foeMulti:skill, owner:e, team:'red' });
      }
    }
  };

  const mine = (s) => !!(gate && s && gate.matchId === s.duelMatchId);
  window._epicosBotOn = (s) => mine(s) && gate.bot && gate.done;
  window._epicosReal = (s) => mine(s) && !gate.bot;
  window._epicosSendAct = (a) => { if (window._epicosReal(window.state)) send({ t:'act', a }); };
})();
