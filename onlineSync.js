(function(){
  let ws = null, myId = null, sendTimer = null;
  const peers = new Map(); // id -> { cur:{x,z,rot}, tgt:{x,z,rot,anim,hp,name,cls} }

  function connect(url, room, profile, onEvent){
    disconnect();
    myId = profile.id || ('p_' + Math.random().toString(36).slice(2, 8));
    ws = new WebSocket(`${url}?room=${encodeURIComponent(room)}&id=${encodeURIComponent(myId)}`);
    ws.onopen = () => {
      send({ t: 'join', name: profile.name || 'Herói', cls: profile.cls || 'archer' });
      sendTimer = setInterval(() => {
        if (window._onlineGetState) send({ t: 'pos', ...window._onlineGetState() });
      }, 25); // 40 pacotes/seg
      if (onEvent) onEvent('open', myId);
    };
    ws.onmessage = (ev) => {
      try {
        const m = JSON.parse(ev.data);
        if (m.id === myId) return;
        if (m.t === 'pos') {
          let p = peers.get(m.id);
          if (!p) {
            p = { cur: { x: m.x, z: m.z, rot: m.rot || 0 }, tgt: m };
            peers.set(m.id, p);
          } else { p.tgt = m; }
        } else if (m.t === 'leave') {
          peers.delete(m.id);
        }
        if (onEvent) onEvent(m.t, m);
      } catch(_) {}
    };
    ws.onclose = () => { if (sendTimer) clearInterval(sendTimer); if (onEvent) onEvent('close'); };
  }

  function send(obj){ if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }
  function disconnect(){ if (sendTimer) clearInterval(sendTimer); sendTimer = null; if (ws) { try { ws.close(); } catch(_) {} ws = null; } peers.clear(); }

  // Chama a cada frame (dt em segundos) para deslizar os outros jogadores liso
  function updatePeers(dt){
    const k = Math.min(1, dt * 28);
    peers.forEach(p => {
      p.cur.x += (p.tgt.x - p.cur.x) * k;
      p.cur.z += (p.tgt.z - p.cur.z) * k;
      p.cur.rot += (p.tgt.rot - p.cur.rot) * k;
    });
    return peers;
  }

  window.OnlineSync = { connect, send, disconnect, updatePeers, peers };
})();
