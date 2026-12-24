(function(){
  let qws = null, qMode = null, bar = null;
  function showBar(text, canCancel){
    if (!bar) {
      bar = document.createElement('div');
      bar.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(15,23,42,.95);color:#f8fafc;border:1.5px solid #38bdf8;border-radius:14px;padding:10px 16px;font:700 13px system-ui;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,.55)';
      document.body.appendChild(bar);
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
  window.EpicosQueue = { join: joinQueue, leave: leaveQueue };
})();
