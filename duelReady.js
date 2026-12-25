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
    if (!p || p.hp <= 0 || e.hp <= 0) return;
    if (!e.botInit) {
      e.botInit = true;
      e.hp = e.maxHp = Math.round(p.maxHp * 1.2);
      e.dmg = p.dmg * 1.2;
      e.def = p.def * 1.2;
      e.botAtk = 0.3; e.botSkill = 0; e.botDash = 0; e.dashing = 0; e.side = 1; e.sideT = 0;
    }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
    e.facing = Math.atan2(dy, dx);
    e.botDash -= dt; e.sideT -= dt;
    if (e.sideT <= 0) { e.side = Math.random() < 0.5 ? -1 : 1; e.sideT = 0.4 + Math.random() * 0.7; }

    // perigo: minhas flechas e areas no chao
    let fx = 0, fy = 0, perigo = false;
    for (const pr of state.projectiles) {
      const rx = e.x - pr.x, ry = e.y - pr.y, v = Math.hypot(pr.vx, pr.vy) || 1;
      const frente = (rx * pr.vx + ry * pr.vy) / v, lado = (rx * pr.vy - ry * pr.vx) / v;
      if (frente > 0 && frente < 230 && Math.abs(lado) < 55) {
        if (pr.botViu === undefined) pr.botViu = Math.random() < 0.75;
        if (!pr.botViu) continue;
        const s = lado >= 0 ? 1 : -1;
        fx = s * pr.vy / v; fy = -s * pr.vx / v; perigo = true;
        break;
      }
    }
    for (const z of state.fx) {
      if (z.type !== 'trap' && z.type !== 'rain') continue;
      const zx = e.x - z.x, zy = e.y - z.y, zd = Math.hypot(zx, zy) || 1;
      if (zd < (z.radius || 120) + 30) { fx = zx / zd; fy = zy / zd; perigo = true; break; }
    }
    if (perigo && e.botDash <= 0) { e.botDash = 8; e.dashing = 0.22; e.dvx = fx; e.dvy = fy; }

    // preso na parede ou pedra? vira e sai pelo centro
    const andou = Math.hypot(e.x - (e.lx ?? e.x), e.y - (e.ly ?? e.y));
    e.preso = e.esp > 0 && andou < e.esp * 0.5 ? (e.preso || 0) + dt : 0;
    if (e.preso > 0.1) { e.side *= -1; e.fuga = 0.7; e.preso = 0; }
    e.fuga = (e.fuga || 0) - dt;

    // sempre em movimento: gira em volta e avanca ou recua
    if (e.vai === undefined || e.sideT > 1.4) { e.vai = 0; }
    if (e.sideT <= dt) e.vai = Math.random() * 1.2 - 0.6;
    let mx = -ny * e.side + nx * e.vai, my = nx * e.side + ny * e.vai;
    if (perigo) { mx = fx; my = fy; }
    else if (d > 320) { mx += nx * 1.3; my += ny * 1.3; }
    else if (d < 180) { mx -= nx; my -= ny; }
    const longe = Math.hypot(e.x, e.y) || 1;
    if (e.fuga > 0) { mx = -e.x / longe - ny * e.side * 0.6; my = -e.y / longe + nx * e.side * 0.6; }
    const m = Math.hypot(mx, my) || 1;
    let vel = p.speed || 200;
    if (e.slow > 0) { e.slow -= dt; vel *= 0.55; }
    e.lx = e.x; e.ly = e.y; e.esp = vel * dt;
    if (e.dashing > 0) { e.dashing -= dt; e.x += e.dvx * 860 * dt; e.y += e.dvy * 860 * dt; }
    else { e.x += mx / m * vel * dt; e.y += my / m * vel * dt; }
    e.walkAnim = (e.walkAnim || 0) + dt * 13;

    e.botAtk -= dt; e.botSkill += dt;
    if (e.botAtk <= 0 && d < 520) {
      e.botAtk = 0.5;
      e.atkAnim = 0.18;
      const skill = e.botSkill >= 6;
      if (skill) e.botSkill = 0;
      // mira onde eu vou estar
      const t = d / 650, a0 = Math.atan2(dy + (p.vy || 0) * t * 0.7, dx + (p.vx || 0) * t * 0.7);
      for (const off of (skill ? [-0.3,-0.15,0,0.15,0.3] : [0])) {
        const a = a0 + off;
        state.enemyProjectiles.push({ x:e.x, y:e.y, vx:Math.cos(a)*650, vy:Math.sin(a)*650, r:7, dmg: e.dmg * (skill ? 0.8 : 1),
          color:'#ff5252', life:1.2, isArrow:true, isBrawlProj:true, foeArrow:true, foeMulti:skill, owner:e, team:'red' });
      }
    }
  };

  const mine = (s) => !!(gate && s && gate.matchId === s.duelMatchId);
  window._epicosBotOn = (s) => mine(s) && gate.bot && gate.done;
  window._epicosReal = (s) => mine(s) && !gate.bot;
  window._epicosSendAct = (a) => { if (window._epicosReal(window.state)) send({ t:'act', a }); };
})();
