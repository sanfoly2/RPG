(function(){
  let qws = null, qMode = null, bar = null;
  function showBar(text, canCancel){
    if (!bar) {
      bar = document.createElement('div');
      bar.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:99999;background:rgba(15,23,42,.96);color:#f8fafc;border:1.5px solid #38bdf8;border-radius:14px;padding:10px 16px;font:700 13px system-ui;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,.55)';
      (document.getElementById('arenaRoomModal') || document.body).appendChild(bar);
    }
    bar.innerHTML = '';
    const sp = document.createElement('span'); sp.textContent = text; bar.appendChild(sp);
    if (canCancel) {
      const btn = document.createElement('button');
      btn.textContent = 'Cancelar';
      btn.style.cssText = 'background:#ef4444;color:#fff;border:0;border-radius:8px;padding:5px 10px;font-weight:800;cursor:pointer';
      btn.onclick = leaveQueue;
      bar.appendChild(btn);
    }
  }
  function hideBar(){ if (bar) { bar.remove(); bar = null; } }
  function leaveQueue(){
    if (qws) { try { qws.close(); } catch(_) {} qws = null; }
    qMode = null;
    hideBar();
  }
  function joinQueue(mode, profile){
    leaveQueue();
    const url = window.EPICOS_WS_URL;
    if (!url) return alert('Servidor online nao configurado.');
    qMode = mode;
    const room = mode === '1v1' ? 'queue_1v1' : 'queue_3v3';
    const need = mode === '1v1' ? 2 : 6;
    const pid = (profile && profile.id) || ('p_' + Math.random().toString(36).slice(2, 9));
    showBar('Procurando ' + mode + '... (1/' + need + ')', true);
    qws = new WebSocket(url + '?room=' + room + '&id=' + encodeURIComponent(pid));
    qws.onopen = () => {
      qws.send(JSON.stringify({ t: 'join', name: (profile && profile.name) || 'Heroi', cls: (profile && profile.cls) || 'archer' }));
    };
    qws.onmessage = (ev) => {
      try {
        const m = JSON.parse(ev.data);
        if (m.t === 'queue') {
          showBar('Procurando ' + mode + '... (' + m.count + '/' + m.need + ')', true);
        } else if (m.t === 'matched') {
          qws = null;
          showBar('Partida ' + mode + ' encontrada! Time ' + m.team.toUpperCase(), false);
          if (typeof window._onEpicosMatched === 'function') window._onEpicosMatched({ mode, ...m });
          setTimeout(hideBar, 4000);
        }
      } catch(_) {}
    };
    qws.onerror = () => showBar('Erro na fila ' + mode, true);
  }
  
  let roomMode = '3v3';
  function applyRoomLabels(){
    const m = document.getElementById('arenaRoomModal');
    if (!m) return;
    m.querySelectorAll('h1,h2,h3,div,span').forEach(el => {
      if (el.children.length === 0) {
        const t = (el.textContent || '').trim();
        if (roomMode === '1v1' && t === 'ARENA 3X3') el.textContent = 'ARENA 1X1';
        if (roomMode === '3v3' && t === 'ARENA 1X1') el.textContent = 'ARENA 3X3';
      }
    });
    m.querySelectorAll('button').forEach(b => {
      const t = (b.textContent || '').toUpperCase();
      if (t.includes('PAREAR 3X3') || t.includes('PAREAR 1X1')) {
        b.textContent = roomMode === '1v1' ? '⚔️ PAREAR 1X1' : '⚔️ PAREAR 3X3';
      }
    });
  }

  document.addEventListener('click', (ev) => {
    const c1 = ev.target && ev.target.closest ? ev.target.closest('.om-duel1') : null;
    if (c1 && typeof window.openArenaRoom === 'function') {
      roomMode = '1v1';
      ev.preventDefault(); ev.stopImmediatePropagation();
      window.openArenaRoom();
      setTimeout(applyRoomLabels, 80);
      return;
    }
    const c3 = ev.target && ev.target.closest ? ev.target.closest('.om-duel3') : null;
    if (c3) {
      roomMode = '3v3';
      setTimeout(applyRoomLabels, 80);
      return;
    }
    const btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!btn) return;
    const txt = (btn.textContent || '').toUpperCase();
    if (txt.includes('PAREAR 3X3') || txt.includes('PAREAR 1X1')) {
      ev.preventDefault(); ev.stopImmediatePropagation();
      joinQueue(roomMode, (window.getMyOnlineProfile && window.getMyOnlineProfile()) || { name: 'Heroi', cls: 'archer' });
    }
  }, true);

  
  document.addEventListener('pointerdown', (ev) => {
    try {
      if (!window.OnlineSync || !window.state || window.state.mode !== 'duel') return;
      const btn = ev.target && ev.target.closest ? ev.target.closest('#atkBtn, .skill-btn, [id^="skill"]') : null;
      if (!btn) return;
      const p = window.state.player;
      if (!p) return;
      const isAtk = btn.id === 'atkBtn';
      window.OnlineSync.send({ t: 'fx', x: p.x || 0, y: p.y || 0, ang: p.facing || 0, color: isAtk ? '#facc15' : '#f43f5e' });
    } catch(_) {}
  }, true);

  
  let waitEl = null;
  setInterval(() => {
    if (window.state && window.state.mode !== 'duel') { window._epicosTeam = null; window._epicosRivalReady = false; }
    const waiting = window.state && window.state.mode === 'duel' && window._epicosTeam && !window._epicosRivalReady && !window.state.gameOver;
    if (waiting) {
      if (!waitEl) {
        waitEl = document.createElement('div');
        waitEl.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:99999;background:rgba(15,23,42,.88);color:#fde047;border:1.5px solid #facc15;border-radius:999px;padding:7px 16px;font:800 12px system-ui;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.45)';
        waitEl.textContent = '⏳ Aguardando oponente entrar...';
        (document.getElementById('game') || document.body).appendChild(waitEl);
      }
    } else if (waitEl) {
      waitEl.remove();
      waitEl = null;
    }
  }, 200);

  window.EpicosQueue = { join: joinQueue, leave: leaveQueue };
})();
