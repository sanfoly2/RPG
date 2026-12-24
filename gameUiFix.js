(function(){
  // 1. Modal estilizado com a fonte/cores do jogo substituindo window.alert()
  const css = document.createElement('style');
  css.textContent = `
    #epicosModalOverlay {
      position: fixed; inset: 0; z-index: 2147483000;
      background: rgba(4, 9, 22, 0.78);
      backdrop-filter: blur(4px);
      display: none; align-items: center; justify-content: center;
      font-family: inherit;
    }
    #epicosModalBox {
      background: linear-gradient(180deg, rgba(16, 26, 48, 0.98), rgba(9, 15, 30, 0.98));
      border: 2px solid #f5c542;
      border-radius: 16px;
      padding: 20px 24px;
      max-width: min(88vw, 380px);
      width: 100%;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.7);
      text-align: center;
      color: #f8fafc;
    }
    #epicosModalMsg {
      font-size: 15px; font-weight: 700; line-height: 1.45;
      color: #fde68a; margin-bottom: 18px;
      word-break: break-word;
    }
    #epicosModalOk {
      background: linear-gradient(180deg, #4ade80, #16a34a);
      border: 1.5px solid #bbf7d0;
      color: #052e16; font-weight: 900; font-size: 14px;
      padding: 9px 32px; border-radius: 10px;
      cursor: pointer; font-family: inherit;
      letter-spacing: 0.5px;
    }
  `;
  document.head.appendChild(css);

  function ensureModal(){
    let ov = document.getElementById('epicosModalOverlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'epicosModalOverlay';
    ov.innerHTML = `<div id="epicosModalBox"><div id="epicosModalMsg"></div><button id="epicosModalOk" type="button">OK</button></div>`;
    document.body.appendChild(ov);
    ov.querySelector('#epicosModalOk').onclick = () => { ov.style.display = 'none'; };
    ov.onclick = (e) => { if (e.target === ov) ov.style.display = 'none'; };
    return ov;
  }

  window.alert = function(msg){
    try {
      const ov = ensureModal();
      ov.querySelector('#epicosModalMsg').textContent = String(msg == null ? '' : msg);
      ov.style.display = 'flex';
    } catch (e) {}
  };

  // 2. Corrige lobby 1x1 (remove textos 3x3, botao Chamar Amigo, Entrar por ID e vagas 2/3 e 3/3)
  setInterval(() => {
    try {
      const bal = document.getElementById('arenaPowerBalanceText');
      if (!bal) return;
      const bodyTxt = document.body.innerText || '';
      const is1v1 = /PAREAR\s*1X1|Procurando\s*1v1/i.test(bodyTxt);

      // Texto de pareamento
      if (is1v1) {
        if (/3x3/i.test(bal.textContent || '')) {
          bal.textContent = '⚔️ Duelo 1x1 — enfrente um oponente de mesmo poder';
        }
      }

      // Botao "Chamar Amigo" do arena3v3
      const inviteBtn = document.querySelector("button[onclick*=\"openFriendsToInvite('arena3v3')\"]");
      if (inviteBtn) inviteBtn.style.display = is1v1 ? 'none' : '';

      // Barra de ID / "Entrar por ID"
      const joinBtn = document.querySelector("button[onclick*='joinArenaRoomByInput']");
      if (joinBtn && joinBtn.parentElement) joinBtn.parentElement.style.display = is1v1 ? 'none' : '';

      // Esconde slots "Vaga 2/3" e "Vaga 3/3" no 1x1
      document.querySelectorAll('div').forEach(el => {
        if (el.children.length <= 3) {
          const t = (el.textContent || '').trim();
          if (/^Vaga\s*[23]\/3/.test(t)) {
            const card = el.closest('div[style*="border"]') || el.parentElement;
            if (card && card !== document.body) card.style.display = is1v1 ? 'none' : '';
          }
        }
      });
    } catch (e) {}
  }, 200);

  // Remove definitivamente o botao do Santuario no menu ONLINE
  setInterval(() => {
    try {
      document.querySelectorAll('button, div, a').forEach(el => {
        if (el.children.length <= 4) {
          const t = (el.textContent || '');
          if (/SANTU[ÁA]RIO/i.test(t) && /Zona livre online/i.test(t)) {
            el.style.display = 'none';
          }
        }
      });
    } catch (e) {}
  }, 150);

})();


// === MODO TESTE ARENA (mude para false para bloquear fora do horario) ===
window.TEST_UNLOCK_ARENA = true;

(function(){
  if (!window.TEST_UNLOCK_ARENA) return;

  // Mostra painel rapido de teste vs Bot nos lobbies 1x1 / 3x3
  const css = document.createElement('style');
  css.textContent = `
    #epicosBotTestBar {
      position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%);
      z-index: 2147481500; display: flex; gap: 8px;
      background: rgba(9, 15, 30, 0.92); border: 1.5px solid #f5c542;
      padding: 6px 10px; border-radius: 12px;
      box-shadow: 0 6px 20px rgba(0,0,0,0.6);
    }
    #epicosBotTestBar button {
      background: linear-gradient(180deg, #f59e0b, #d97706);
      border: 1px solid #fde68a; color: #1e1b0a;
      font-weight: 900; font-size: 11.5px; padding: 6px 10px;
      border-radius: 8px; cursor: pointer; font-family: inherit;
    }
  `;
  document.head.appendChild(css);

  function showBotMatch(mode){
    if (!window.arenaBots) return alert('arenaBots nao carregou ainda!');
    if (mode === '1v1') {
      const b = window.arenaBots.getBotFor1v1();
      alert('⚔️ Duelo 1x1 (Teste)\nOponente: ' + b.name + '\nID: ' + b.id + '\nClasse: ' + b.cls + '\nLv ' + b.level + ' • ⚡ ' + b.power.toLocaleString('pt-BR'));
    } else {
      const bots = window.arenaBots.getBotsFor3v3(undefined, 5);
      const txt = bots.map((b, i) => (i < 2 ? '[Aliado] ' : '[Inimigo] ') + b.name + ' (' + b.id + ') • ⚡ ' + b.power.toLocaleString('pt-BR')).join('\n');
      alert('🔥 Arena 3x3 (Teste)\n' + txt);
    }
  }

  function ensureBar(){
    if (document.getElementById('epicosBotTestBar')) return;
    const bar = document.createElement('div');
    bar.id = 'epicosBotTestBar';
    bar.innerHTML = `<button type="button" id="bt1v1">⚡ Testar 1x1 (Bot)</button><button type="button" id="bt3v3">🔥 Testar 3x3 (Bots)</button>`;
    document.body.appendChild(bar);
    bar.querySelector('#bt1v1').onclick = () => showBotMatch('1v1');
    bar.querySelector('#bt3v3').onclick = () => showBotMatch('3v3');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureBar);
  else ensureBar();
})();
