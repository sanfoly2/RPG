export function iniciarChat(api, root){
  if(window._chat) return; window._chat = 1;
  let ws = null, aba = 'g', alvo = null, aberto = false, novas = 0;
  const geral = [], privadas = [];
  const el = (tag, css, txt) => { const e = document.createElement(tag); e.style.cssText = css || ''; if(txt) e.textContent = txt; return e; };
  const botao = el('button', 'position:fixed;left:0;top:45%;z-index:999998;padding:6px 10px;border:2px solid #d9a93f;border-left:0;border-radius:0 12px 12px 0;background:#1b120acc;color:#fff;font-size:18px', '\u{1F4AC}');
  const painel = el('div', 'position:fixed;left:0;top:6px;bottom:6px;width:300px;z-index:999999;display:flex;flex-direction:column;gap:5px;padding:6px;border:2px solid #d9a93f;border-radius:0 12px 12px 0;background:#0b1020ee;color:#fff;font:13px sans-serif;transform:translateX(-105%);transition:transform .2s');
  const topo = el('div', 'display:flex;gap:5px'), linha = el('div', 'display:flex;gap:5px'), lista = el('div', 'flex:1;overflow-y:auto;touch-action:pan-y;word-break:break-word');
  const bt = (t, f) => { const b = el('button', 'padding:5px 9px;border:1px solid #d9a93f;border-radius:8px;background:#3a2410;color:#fff;font-weight:700', t); b.onclick = f; return b; };
  const bg = bt('Global', () => { aba = 'g'; pintar(); }), bp = bt('PM', () => { aba = 'p'; novas = 0; pintar(); });
  const tela = f => () => { abrir(false); for(const i of ['rankingModal','friendsModal','playerProfileModal']){ const x = document.getElementById(i); if(x){ document.body.appendChild(x); x.style.zIndex = 1000005; } } if(window[f]) window[f](); };
  topo.style.flexWrap = 'wrap';
  topo.append(el('b','flex:1;color:#ffd54f','Chat global'), bt('\u25C0', () => abrir(false)));
  const campo = el('input', 'flex:1;min-width:0;padding:6px;border-radius:8px;border:1px solid #d9a93f;background:#000;color:#fff;user-select:text');
  campo.maxLength = 200;
  const enviar = () => {
    const x = campo.value.trim();
    if(!x || !ws || ws.readyState !== 1 || (aba === 'p' && !alvo)) return;
    ws.send(JSON.stringify(aba === 'p' ? {t:'pm', para:alvo.pid, x, n:nome()} : {t:'g', x, n:nome()}));
    campo.value = '';
  };
  campo.onkeydown = e => { e.stopPropagation(); if(e.key === 'Enter') enviar(); };
  campo.onkeyup = e => e.stopPropagation();
  linha.append(campo, bt('Enviar', enviar));
  painel.append(topo, linha, lista);
  for(const ev of ['pointerdown','touchstart']) painel.addEventListener(ev, e => e.stopPropagation());
  botao.onpointerdown = e => e.stopPropagation();
  botao.onclick = () => abrir(true);
  root.append(botao, painel);
  painel.className = 'cx';
  root.append(el('style','','.cx button{position:static!important;inset:auto!important;width:auto!important;height:auto!important;margin:0!important;transform:none!important;opacity:1!important}'));
  for(const [ico, f, esq] of [['\u{1F3C6}','openRankingModal',52], ['\u{1F465}','openFriendsModal',104]]){
    const b = el('button', botao.style.cssText, ico); b.style.left = esq + 'px'; b.style.borderLeft = '2px solid #d9a93f'; b.style.borderRadius = '12px';
    b.onpointerdown = e => e.stopPropagation(); b.onclick = tela(f); root.append(b);
  }
  const nome = () => { const v = (api.getSave && api.getSave()) || {}; return String(v.charName || v.playerName || 'Heroi').slice(0, 20); };
  function abrir(v){ aberto = v; painel.style.transform = v ? 'none' : 'translateX(-105%)'; pintar(); }
  function pintar(){
    botao.textContent = '\u{1F4AC}' + (novas ? ' ' + novas : '');
    bg.style.background = aba === 'g' ? '#8a5a1a' : '#3a2410';
    bp.style.background = aba === 'p' ? '#8a5a1a' : '#3a2410';
    campo.placeholder = aba === 'g' ? 'Mensagem para todos' : (alvo ? 'Para ' + alvo.n : 'Toque num nome no Global');
    lista.textContent = '';
    for(const m of (aba === 'g' ? geral : privadas).slice().reverse()){
      const d = el('div', 'padding:3px 0;border-bottom:1px solid #fff2');
      const quem = el('b', 'color:#ffd54f', (m.eu ? 'Eu para ' + m.outro : m.n) + ': ');
      
      d.append(quem, document.createTextNode(m.x));
      lista.append(d);
    }
  }
  function ligar(){
    ws = new WebSocket(api.getWsUrl() + '?room=chat_global');
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if(m.t === 'hist'){ geral.length = 0; geral.push(...m.l); }
      else if(m.t === 'g') geral.push(m);
      else if(m.t === 'pm'){ privadas.push(m); if(!m.eu && !(aberto && aba === 'p')) novas++; }
      else if(m.t === 'off') privadas.push({n:'Aviso', x:'jogador saiu do jogo'});
      while(geral.length > 60) geral.shift();
      pintar();
    };
    ws.onclose = () => setTimeout(ligar, 8000);
  }
  ligar(); pintar();
}
