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
  `;
  document.head.appendChild(css);

  const SEED_PLAYERS = [
    { name: 'KaelBR',     stage: 82, power: 48200 },
    { name: 'Valkyria',   stage: 76, power: 41900 },
    { name: 'Drakon',     stage: 68, power: 36500 },
    { name: 'Luna_Arrow', stage: 61, power: 32800 },
    { name: 'RyuSombra',  stage: 55, power: 28400 },
    { name: 'NyxShadow',  stage: 49, power: 24100 },
    { name: 'Zorak',      stage: 42, power: 19700 },
    { name: 'AylaElf',    stage: 35, power: 15600 },
    { name: 'Thorgar',    stage: 27, power: 11200 }
  ];

  function getMe(){
    const st = window.state || {};
    const sv = window.save || {};
    const name = (sv.name || sv.nick || (st.player && st.player.name) || 'Você');
    const stage = Number(sv.maxStage || sv.stage || sv.campaignStage || st.stage || 1);
    const power = Number((st.player && st.player.power) || sv.power || 0);
    return { name, stage: Math.max(1, stage), power: Math.round(power), isMe: true };
  }

  function renderList(){
    const me = getMe();
    const rows = SEED_PLAYERS.slice();
    rows.push(me);
    rows.sort((a, b) => (b.stage - a.stage) || (b.power - a.power));

    const listEl = document.getElementById('campRankList');
    if (!listEl) return;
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
            <div id="campRankTitle">🏆 Ranking de Fase — Campanha</div>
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
      renderList();
      document.getElementById('campRankOverlay').style.display = 'flex';
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureUI);
  } else {
    ensureUI();
  }
})();
