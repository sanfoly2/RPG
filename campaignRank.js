(function(){
  const css = document.createElement('style');
  css.textContent = `
    #campRankBtn {
      position: fixed; top: 12px; left: 12px; z-index: 950;
      background: linear-gradient(180deg, rgba(245, 197, 66, 0.95), rgba(202, 138, 4, 0.95));
      border: 1.5px solid #fef08a;
      color: #1e1b0a; font-weight: 900; font-size: 12px;
      padding: 6px 12px; border-radius: 10px;
      cursor: pointer; font-family: inherit;
      box-shadow: 0 4px 12px rgba(0,0,0,0.45);
    }
    #campRankOverlay {
      position: fixed; inset: 0; z-index: 2147482000;
      background: rgba(4, 9, 22, 0.80);
      backdrop-filter: blur(4px);
      display: none; align-items: center; justify-content: center;
      font-family: inherit;
    }
    #campRankModal {
      background: linear-gradient(180deg, rgba(16, 26, 48, 0.98), rgba(9, 15, 30, 0.98));
      border: 2px solid #f5c542;
      border-radius: 16px;
      padding: 18px 16px;
      width: min(92vw, 420px);
      max-height: 82vh;
      display: flex; flex-direction: column;
      box-shadow: 0 12px 40px rgba(0,0,0,0.75);
      color: #f8fafc;
    }
    #campRankHeader {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 12px;
    }
    #campRankTitle { font-size: 16px; font-weight: 900; color: #fde047; }
    #campRankClose {
      background: #ef4444; border: none; color: #fff;
      font-weight: 900; border-radius: 8px; padding: 5px 11px;
      cursor: pointer; font-family: inherit;
    }
    #campRankList { overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
    .cr-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 8px 10px; border-radius: 10px;
      background: rgba(255,255,255,0.05);
      border: 1px solid rgba(255,255,255,0.08);
      font-size: 12.5px;
    }
    .cr-row.me {
      background: rgba(245, 197, 66, 0.18);
      border: 1.5px solid #f5c542;
    }
    .cr-left { display: flex; align-items: center; gap: 8px; }
    .cr-pos { font-weight: 900; min-width: 24px; color: #94a3b8; }
    .cr-pos.top { color: #fde047; }
    .cr-name { font-weight: 800; }
    .cr-right { text-align: right; line-height: 1.25; }
    .cr-stage { font-weight: 900; color: #4ade80; }
    .cr-pow { font-size: 10.5px; color: #fbbf24; }
    .cr-empty { text-align: center; padding: 20px 10px; color: #94a3b8; font-size: 13px; }
  `;
  document.head.appendChild(css);

  function getMe(){
    const st = window.state || {};
    const sv = window.save || {};
    return {
      name: String(sv.name || sv.nick || (st.player && st.player.name) || 'Você'),
      stage: Math.max(1, Number(sv.maxStage || sv.stage || sv.campaignStage || st.stage || 1)),
      power: Math.round(Number((st.player && st.player.power) || sv.power || 0))
    };
  }

  function extractPlayers(data){
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.ranking)) return data.ranking;
    if (data && Array.isArray(data.players)) return data.players;
    if (data && Array.isArray(data.list)) return data.list;
    if (data && Array.isArray(data.data)) return data.data;
    return [];
  }

  async function renderList(){
    const listEl = document.getElementById('campRankList');
    if (!listEl) return;
    listEl.innerHTML = '<div class="cr-empty">Carregando ranking em tempo real...</div>';

    const me = getMe();
    let rows = [];
    try {
      const base = (typeof window.PAYMENT_API_URL === 'string' && window.PAYMENT_API_URL) ? window.PAYMENT_API_URL : '';
      const res = await fetch(base + '/online/ranking?t=' + Date.now(), { cache: 'no-store' });
      const data = await res.json();
      rows = extractPlayers(data).map(p => ({
        name: String(p.name || p.nick || p.playerName || p.username || 'Jogador'),
        stage: Math.max(1, Number(p.maxStage || p.stage || p.campaignStage || p.phase || p.fase || 1)),
        power: Math.round(Number(p.power || p.poder || p.cp || 0)),
        isMe: false
      }));
    } catch (e) {
      listEl.innerHTML = '<div class="cr-empty">Sem conexão com o servidor de ranking no momento.</div>';
      return;
    }

    // Marca a propria conta
    let foundMe = false;
    rows.forEach(r => {
      if (r.name.toLowerCase() === me.name.toLowerCase()) {
        r.isMe = true;
        if (me.stage > r.stage) r.stage = me.stage;
        if (me.power > r.power) r.power = me.power;
        foundMe = true;
      }
    });
    if (!foundMe) rows.push({ name: me.name, stage: me.stage, power: me.power, isMe: true });

    rows.sort((a, b) => (b.stage - a.stage) || (b.power - a.power));

    listEl.innerHTML = rows.map((p, idx) => {
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : (idx + 1) + 'º';
      return `
        <div class="cr-row ${p.isMe ? 'me' : ''}">
          <div class="cr-left">
            <span class="cr-pos ${idx < 3 ? 'top' : ''}">${medal}</span>
            <span class="cr-name">${p.name}${p.isMe ? ' (Você)' : ''}</span>
          </div>
          <div class="cr-right">
            <div class="cr-stage">Fase ${p.stage}</div>
            <div class="cr-pow">⚡ ${p.power.toLocaleString('pt-BR')}</div>
          </div>
        </div>`;
    }).join('');
  }

  function ensureUI(){
    if (!document.getElementById('campRankBtn')) {
      const btn = document.createElement('button');
      btn.id = 'campRankBtn';
      btn.type = 'button';
      btn.textContent = '🏆 Rank';
      btn.onclick = () => window.campaignRank.open();
      document.body.appendChild(btn);
    }
    if (!document.getElementById('campRankOverlay')) {
      const ov = document.createElement('div');
      ov.id = 'campRankOverlay';
      ov.innerHTML = `
        <div id="campRankModal">
          <div id="campRankHeader">
            <div id="campRankTitle">🏆 Ranking de Fase — Tempo Real</div>
            <button id="campRankClose" type="button">✕</button>
          </div>
          <div id="campRankList"></div>
        </div>`;
      document.body.appendChild(ov);
      ov.querySelector('#campRankClose').onclick = () => { ov.style.display = 'none'; };
      ov.onclick = (e) => { if (e.target === ov) ov.style.display = 'none'; };
    }
  }

  window.campaignRank = {
    open(){
      ensureUI();
      document.getElementById('campRankOverlay').style.display = 'flex';
      renderList();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureUI);
  } else {
    ensureUI();
  }
})();
