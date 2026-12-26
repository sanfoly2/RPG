export function iniciarChat(api, root){
  if(window._chat) return; window._chat = 1;
  const VIDA = 120000, geral = [];
  let ws = null, modo = '', amigo = null;
  const el = (tag, css, txt) => { const e = document.createElement(tag); e.style.cssText = css || ''; if(txt !== undefined) e.textContent = txt; return e; };
  const bt = (t, f) => { const b = el('button', 'padding:6px 9px;border:1px solid #d9a93f;border-radius:8px;background:#3a2410;color:#fff;font-weight:700', t); b.onclick = f; return b; };
  const eu = () => window.getMeuId();
  const nome = () => { const v = (api.getSave && api.getSave()) || {}; return String(v.charName || v.playerName || 'Heroi').slice(0, 20); };
  const num = v => Math.round(Number(v) || 0).toLocaleString('pt-BR');
  const painel = el('div', 'position:fixed;left:36px;top:6px;bottom:6px;width:300px;z-index:999999;display:none;flex-direction:column;gap:5px;padding:6px;border:2px solid #d9a93f;border-radius:12px;background:#0b1020f2;color:#fff;font:13px sans-serif');
  painel.className = 'cx';
  const topo = el('div', 'display:flex;gap:5px;align-items:center'), titulo = el('b', 'flex:1;color:#ffd54f'), linha = el('div', 'display:flex;gap:5px');
  const lista = el('div', 'flex:1;overflow-y:auto;touch-action:pan-y;word-break:break-word');
  const campo = el('input', 'flex:1;min-width:0;padding:6px;border-radius:8px;border:1px solid #d9a93f;background:#000;color:#fff;user-select:text');
  campo.maxLength = 200;
  campo.onkeydown = e => { e.stopPropagation(); if(e.key === 'Enter') enviar(); };
  campo.onkeyup = e => e.stopPropagation();
  topo.append(titulo, bt('\u2715', fechar));
  linha.append(campo, bt('Enviar', enviar));
  painel.append(topo, linha, lista);
  for(const ev of ['pointerdown','touchstart']) painel.addEventListener(ev, e => e.stopPropagation());
  root.append(el('style', '', '.cx button{position:static!important;inset:auto!important;width:auto!important;height:auto!important;margin:0!important;transform:none!important;opacity:1!important}'), painel);
  const botoes = [['\u{1F4AC}', chat, 44], ['\u{1F3C6}', ranking, 56], ['\u{1F465}', amigos, 68]].map(([ico, f, topoPct]) => {
    const b = el('button', 'position:fixed;left:42px;top:' + topoPct + '%;width:42px;height:38px;z-index:999998;border:2px solid #d9a93f;border-radius:10px;background:#1b120acc;color:#fff;font-size:18px', ico);
    b.onpointerdown = e => e.stopPropagation(); b.onclick = f; root.append(b); return b;
  });
  function abrir(m, t){ modo = m; titulo.textContent = t; painel.style.display = 'flex'; linha.style.display = (m === 'chat' || m === 'pm') ? 'flex' : 'none'; lista.textContent = ''; }
  function fechar(){ modo = ''; painel.style.display = 'none'; campo.blur(); }
  const item = (...filhos) => { const d = el('div', 'display:flex;gap:5px;align-items:center;padding:4px 0;border-bottom:1px solid #fff2'); d.append(...filhos); lista.append(d); return d; };
  const texto = t => el('span', 'flex:1', t);
  const fala = (quem, x) => { const d = el('div', 'padding:3px 0;border-bottom:1px solid #fff2'); d.append(el('b', 'color:#ffd54f', quem + ': '), document.createTextNode(x)); lista.append(d); };
  function pintar(){
    if(modo !== 'chat') return;
    for(let i = geral.length - 1; i >= 0; i--) if(Date.now() - geral[i].ts > VIDA) geral.splice(i, 1);
    lista.textContent = '';
    for(const m of geral.slice().reverse()) fala(m.n, m.x);
  }
  function chat(){ abrir('chat', 'Chat global'); campo.placeholder = 'Mensagem para todos'; pintar(); }
  async function ranking(){
    abrir('rank', 'Rank de poder'); item(texto('Carregando...'));
    try {
      const l = (await window.api2('ranking')).players || [];
      if(modo !== 'rank') return;
      lista.textContent = '';
      l.slice(0, 50).forEach((p, i) => item(texto((i + 1) + '. ' + p.name + '  \u26A1' + num(p.power)), bt('Perfil', () => perfil(p.id))));
    } catch(e){ titulo.textContent = 'Sem conex\u00E3o'; }
  }
  async function perfil(id){
    abrir('perfil', 'Perfil'); item(texto('Carregando...'));
    try {
      const p = ((await window.api2('ranking')).players || []).find(x => x.id === id);
      if(modo !== 'perfil') return;
      lista.textContent = '';
      if(!p){ item(texto('Jogador ainda sem perfil salvo.')); return; }
      titulo.textContent = p.name;
      item(texto('N\u00EDvel ' + num(p.level) + '   \u26A1 Poder ' + num(p.power)));
      if(p.atrib) item(texto('Vida ' + num(p.atrib.hp) + '   Ataque ' + num(p.atrib.dmg) + '   Defesa ' + num(p.atrib.def) + '   Mana ' + num(p.atrib.mp)));
      const eq = el('div', 'display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:6px 0');
      for(const x of p.equip || []){
        const c = el('div', 'text-align:center;font-size:11px');
        c.innerHTML = window.svgItem(x.s, p.cls, x.b, 56) + '<br>' + '\u2605'.repeat(Math.min(5, Number(x.st) || 0)) + (Number(x.e) ? ' +' + Number(x.e) : '');
        eq.append(c);
      }
      lista.append(eq);
      if(id !== eu()) item(bt('Adicionar amigo', () => adicionar(id)));
    } catch(e){ titulo.textContent = 'Sem conex\u00E3o'; }
  }
  async function adicionar(id){
    if(!modo) abrir('perfil', 'Amizade');
    try {
      const r = await window.api2('friends/add', {playerId:eu(), targetId:id});
      titulo.textContent = !r.ok ? r.error : r.status === 'requested' ? 'Pedido enviado' : 'Voc\u00EAs s\u00E3o amigos';
    } catch(e){ titulo.textContent = 'Sem conex\u00E3o'; }
  }
  async function amigos(){
    abrir('amigos', 'Amigos'); item(texto('Carregando...'));
    try {
      const r = await window.api2('friends?playerId=' + encodeURIComponent(eu()));
      if(modo !== 'amigos') return;
      lista.textContent = '';
      const responder = async (q, ok) => { await window.api2('friends/respond', {playerId:eu(), requesterId:q, accept:ok}); amigos(); };
      for(const p of r.friendRequests || []) item(texto('Pedido: ' + p.name), bt('Aceitar', () => responder(p.id, true)), bt('Recusar', () => responder(p.id, false)));
      for(const f of r.friends || []) item(texto((f.online ? '\u{1F7E2} ' : '\u26AA ') + f.name), bt('Conversar', () => conversar(f)), bt('Perfil', () => perfil(f.id)));
      if(!lista.children.length) item(texto('Sem amigos ainda. Abra o rank ou toque num jogador.'));
    } catch(e){ titulo.textContent = 'Sem conex\u00E3o'; }
  }
  function conversar(f){ amigo = f; abrir('pm', f.name); campo.placeholder = 'Mensagem para ' + f.name; carregar(); }
  async function carregar(){
    const f = amigo;
    try {
      const r = await window.api2('friends/messages?playerId=' + encodeURIComponent(eu()) + '&friendId=' + encodeURIComponent(f.id));
      if(modo !== 'pm' || amigo !== f) return;
      lista.textContent = '';
      for(const m of (r.messages || []).slice().reverse()) fala(m.fromId === eu() ? 'Eu' : f.name, m.text);
    } catch(e){}
  }
  async function enviar(){
    const x = campo.value.trim();
    if(!x) return;
    if(modo === 'chat'){
      if(!ws || ws.readyState !== 1) return;
      ws.send(JSON.stringify({t:'g', x, n:nome()})); campo.value = '';
    } else if(modo === 'pm'){
      try {
        const r = await window.api2('friends/send', {fromId:eu(), fromName:nome(), toId:amigo.id, text:x});
        if(r.ok){ campo.value = ''; titulo.textContent = amigo.name; carregar(); } else titulo.textContent = r.error;
      } catch(e){ titulo.textContent = 'Sem conex\u00E3o'; }
    }
  }
  function ligar(){
    ws = new WebSocket(api.getWsUrl() + '?room=chat_global');
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if(m.t === 'hist'){ geral.length = 0; for(const x of m.l) geral.push({...x, ts:Date.now() - (x.idade || 0)}); }
      else if(m.t === 'g') geral.push({...m, ts:Date.now()});
      pintar();
    };
    ws.onclose = () => setTimeout(ligar, 8000);
  }
  window.verPerfil = perfil; window.addFriendById = adicionar;
  setInterval(() => {
    const srv = document.getElementById('mw_srv'), fora = !!(srv && srv.getClientRects().length);
    for(const b of botoes) b.style.display = fora ? 'none' : '';
    if(fora && modo) fechar();
  }, 500);
  setInterval(() => { if(modo === 'pm') carregar(); else pintar(); }, 5000);
  ligar();
}
