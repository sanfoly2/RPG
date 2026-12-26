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
  linha.append(campo, bt('Enviar', enviar), bt('Voltar', fechar));
  painel.append(topo, linha, lista);
  for(const ev of ['pointerdown','touchstart']) painel.addEventListener(ev, e => e.stopPropagation());
  root.append(el('style', '', '.cx button{position:static!important;inset:auto!important;width:auto!important;height:auto!important;margin:0!important;transform:none!important;opacity:1!important}'), painel);
  const botoes = [['\u{1F4AC}', chat, 44], ['\u{1F3C6}', ranking, 56], ['\u{1F465}', amigos, 68]].map(([ico, f, topoPct]) => {
    const b = el('button', 'position:fixed;left:42px;top:' + topoPct + '%;width:42px;height:38px;z-index:999998;border:2px solid #d9a93f;border-radius:10px;background:#1b120acc;color:#fff;font-size:18px', ico);
    b.onpointerdown = e => e.stopPropagation(); b.onclick = f; root.append(b); return b;
  });
  let tela = null, parar = null;
  const xis = el('button', 'position:fixed;left:306px;top:10px;width:36px;height:32px;z-index:1000000;display:none;border:1px solid #d9a93f;border-radius:8px;background:#7a2020;color:#fff;font-size:18px', '\u2715');
  xis.onpointerdown = e => e.stopPropagation(); xis.onclick = () => fechar(); root.append(xis);
  function fecharTela(){ if(parar) parar(); parar = null; if(tela) tela.remove(); tela = null; }
  function abrir(m, t){ fecharTela(); xis.style.display = 'block'; painel.style.paddingTop = '44px'; modo = m; titulo.textContent = t; painel.style.display = 'flex'; linha.style.display = (m === 'chat' || m === 'pm') ? 'flex' : 'none'; lista.textContent = ''; }
  function fechar(){ fecharTela(); xis.style.display = 'none'; modo = ''; painel.style.display = 'none'; campo.blur(); }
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
    fechar(); modo = 'perfil';
    const t = tela = el('div', 'position:fixed;inset:0;z-index:1000000;background:radial-gradient(circle,#24304f,#070a14 75%);color:#fff;font:13px sans-serif;display:flex;flex-direction:column;align-items:center;padding:8px;overflow:auto');
    for(const ev of ['pointerdown','touchstart']) t.addEventListener(ev, e => e.stopPropagation());
    const nomeP = el('div', 'font:700 18px serif;color:#ffd54f', 'Carregando...');
    const x = bt('\u2715', fechar); x.style.cssText += ';position:absolute;top:8px;right:14px;font-size:20px;display:block!important';
    t.append(nomeP, x); root.append(t);
    try {
      const p = ((await window.api2('ranking')).players || []).find(v => v.id === id);
      if(tela !== t) return;
      if(!p){ nomeP.textContent = 'Jogador ainda sem perfil salvo.'; return; }
      nomeP.remove();
      const meio = el('div', 'flex:1;display:flex;align-items:center;justify-content:center;gap:10px;width:100%');
      const col = () => el('div', 'display:flex;flex-direction:column;gap:6px;min-width:80px;align-items:center');
      const esq = col(), dir = col(), centro = col(), palco = el('div', 'width:240px;height:250px;display:flex;align-items:center;justify-content:center;font-size:90px');
      centro.append(palco, el('div', 'font:700 22px serif;color:#7fe3ff', '\u26A1 Poder ' + num(p.power)));
      (p.equip || []).forEach((v, i) => {
        const d = el('div', 'text-align:center;font-size:11px;color:#ffd54f;background:#0008;border:1px solid #d9a93f;border-radius:10px;padding:3px 8px');
        d.innerHTML = window.svgItem(v.s, p.cls, v.b, 52) + '<br>' + '\u2605'.repeat(Math.min(5, Number(v.st) || 0)) + (Number(v.e) ? ' +' + Number(v.e) : '');
        (i < 3 ? esq : dir).append(d);
      });
      const a = p.atrib || {};
      const info = el('div', 'min-width:150px;background:#0008;border:1px solid #d9a93f;border-radius:12px;padding:10px 14px;font-size:15px;line-height:2');
      info.append(el('div', 'font:700 18px serif;color:#ffd54f', p.name), el('div', '', 'N\u00EDvel ' + num(p.level)));
      for(const [n, v] of [['Vida', a.hp], ['Ataque', a.dmg], ['Defesa', a.def], ['Mana', a.mana ?? a.mp]]) info.append(el('div', '', n + ': ' + num(v)));
      meio.append(esq, centro, dir, info); t.append(meio);
      if(id !== eu()){
        const add = el('div', 'padding:8px 14px;border:1px solid #d9a93f;border-radius:8px;background:#3a2410;font-weight:700', '\u2795 Amizade'); add.onclick = async () => {
          try { const r = await window.api2('friends/add', {playerId:eu(), targetId:id}); add.textContent = !r.ok ? r.error : r.status === 'requested' ? 'Pedido enviado' : 'Voc\u00EAs s\u00E3o amigos'; }
          catch(e){ add.textContent = 'Sem conex\u00E3o'; }
        };
        t.append(add);
      }
      try { boneco(palco, p.cls === 'warrior' ? 'warrior' : 'archer'); }
      catch(e){ console.warn(e); palco.textContent = '\u{1F9DD}'; }
    } catch(e){ console.warn(e); nomeP.textContent = 'Erro ao abrir o perfil'; }
  }
  function boneco(palco, classe){
    const T = api.THREE, a = api.createArcher({characterClass:classe});
    const r = new T.WebGLRenderer({alpha:true, antialias:true}); r.setSize(240, 250);
    const cena = new T.Scene(), cam = new T.PerspectiveCamera(35, 240/250, 0.1, 5000);
    const sol = new T.DirectionalLight(0xffffff, 1.3); sol.position.set(2, 4, 3);
    cena.add(new T.HemisphereLight(0xffffff, 0x445566, 1.4), sol, a.mesh); palco.append(r.domElement);
    let id = 0, antes = performance.now();
    const roda = agora => {
      id = requestAnimationFrame(roda);
      if(a.update) a.update((agora - antes) / 1000); antes = agora;
      const cx = new T.Box3().setFromObject(a.mesh);
      if(!cx.isEmpty()){ const h = cx.max.y - cx.min.y, o = cx.getCenter(new T.Vector3()); cam.position.set(o.x, o.y, o.z + h * 1.9); cam.lookAt(o); }
      r.render(cena, cam);
    };
    id = requestAnimationFrame(roda);
    parar = () => { cancelAnimationFrame(id); r.dispose(); r.forceContextLoss(); };
  }
  async function adicionar(id){
    if(!modo) abrir('perfil', 'Amizade');
    try {
      const r = await window.api2('friends/add', {playerId:eu(), targetId:id});
      lista.textContent = titulo.textContent = !r.ok ? r.error : r.status === 'requested' ? 'Pedido enviado' : 'Voc\u00EAs s\u00E3o amigos';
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
