const CSS = `
#mnRoot .ep{position:fixed;inset:0;z-index:1000001;display:flex;flex-direction:column;background:radial-gradient(circle at 25% 30%,#2b3a63,#0a0f1e 72%);color:#f4ead0;font:13px sans-serif;padding:0 max(18px,env(safe-area-inset-right)) 8px max(18px,env(safe-area-inset-left))}
#mnRoot .ep button{position:static}
.epCab{display:flex;align-items:center;gap:10px;height:54px;flex:none;border-bottom:1px solid #d9a93f66}
.epCab>img{width:44px;height:44px}.epCab>b{font:900 22px Georgia,serif;color:#ffd54f}
.epAbas{display:flex;gap:8px;margin:0 auto 0 14px}
#mnRoot .ep .epBt{padding:8px 13px;border:1px solid #d9a93f;border-radius:9px;background:#2b1c0f;color:#ffe9b8;font:700 12.5px sans-serif;white-space:nowrap}
#mnRoot .ep .epBt.sim{background:linear-gradient(#e08a2a,#93420d);border-color:#ffe2a0;color:#fff}
#mnRoot .ep .epBt.aba{background:#0d1427;border-color:#4a5b85;color:#b7c4e2}
#mnRoot .ep .epBt.aba.on{background:linear-gradient(#f0bd4f,#b06f16);border-color:#ffe9b0;color:#2a1600}
#mnRoot .ep .epBt.aba.novo:not(.on){border-color:#ff6b5a;color:#ffb3a8}
#mnRoot .ep .epBt.x{width:40px;height:38px;padding:0;background:#7a2020;color:#fff;font-size:18px}
.epCorpo{flex:1;min-height:0;display:flex;gap:18px;padding-top:8px}
.epFoto{position:relative;flex:none;width:44px;height:44px;border-radius:50%;border:2px solid #d9a93f;background:radial-gradient(circle at 50% 30%,#5b77b5,#162140);box-sizing:border-box}
.epFoto img{width:100%;height:100%;border-radius:50%;display:block;object-fit:cover}
.epPoder{display:flex;align-items:center;gap:3px;font:900 13px sans-serif;color:#7fe3ff;white-space:nowrap}.epPoder img{width:15px;height:15px}
.epPodio{flex:0 0 46%;display:flex;align-items:flex-end;justify-content:center;gap:8px}
.epTop{position:relative;flex:1;max-width:130px;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}
.epTop .epFoto{width:min(18vh,74px);height:min(18vh,74px);border-width:3px}
.epTop .epPoder{font-size:14px}
.epNome{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 14px Georgia,serif;color:#fff}
.epBase{width:100%;box-sizing:border-box;display:flex;justify-content:center;align-items:flex-start;padding-top:6px;border-radius:10px 10px 0 0;border-top:3px solid}
.epBase img{width:56px;height:56px}
.t1 .epFoto{width:min(23vh,94px);height:min(23vh,94px);border-color:#ffc62e;box-shadow:0 0 20px #ffc62e88}.t1 .epBase{height:min(29vh,122px);border-color:#ffd95e;background:linear-gradient(#a87413,#3b260655)}
.t2 .epFoto{border-color:#c3cfdd}.t2 .epBase{height:min(24vh,96px);border-color:#dfe8f2;background:linear-gradient(#5d6c82,#1f283755)}
.t3 .epFoto{border-color:#e08d4c}.t3 .epBase{height:min(19vh,76px);border-color:#f0ad78;background:linear-gradient(#8a4a20,#34190a55)}
.t1 .epNome{color:#ffe28a;font-size:16px}.epCoroa{width:42px;margin-bottom:-9px;z-index:1}
.epLado{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.epLista{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;display:flex;flex-direction:column;gap:6px;padding-right:4px}
.epItem{flex:none;display:flex;align-items:center;gap:10px;padding:5px 12px 5px 8px;border:1px solid #3c4d78;border-radius:11px;background:linear-gradient(90deg,#1d2a4b,#111a31)}
.epItem.eu{border-color:#ffd54f;background:linear-gradient(90deg,#5b4212,#241a0a)}
.epPos{width:26px;text-align:center;font:900 17px Georgia,serif;color:#d9b768}
.epQuem{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}.epQuem b{font:700 14.5px Georgia,serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.epQuem span{font-size:11.5px;color:#a9b8d8;white-space:pre}
.epTit{font:700 11px sans-serif;color:#c9b98f}
.epGrade{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:9px;align-content:start}
.epGrade .epFoto{width:58px;height:58px}.epGrade .epItem{padding:9px 11px}
.epAcoes{display:flex;gap:6px}
.epLuz{position:absolute;right:0;bottom:1px;width:12px;height:12px;border-radius:50%;border:2px solid #111a31;background:#7b869e}
.epItem.on .epLuz{background:#4be37d}.epItem.on{border-color:#3f8f60}
.epVazio{margin:auto;display:flex;flex-direction:column;gap:12px;align-items:center;font:16px Georgia,serif;color:#c3cde4}
`;
export function iniciarChat(api, root){
  if(window._chat) return; window._chat = 1;
  const VIDA = 120000, geral = [];
  let ws = null, modo = '', amigo = null, soConv = false;
  const CONV = /\[FORJA:([A-Z0-9]{5})\]\s*/;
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
  root.append(el('style', '', CSS));
  const botoes = [['social/chat', chat, 43], ['mundo/rank', ranking, 56], ['mundo/amigos', amigos, 69]].map(([ico, f, topoPct]) => {
    const b = el('button', 'position:fixed;left:42px;top:' + topoPct + '%;width:44px;height:44px;z-index:999998;border:0;padding:0;background:url(./assets/' + ico + '.png) center/contain no-repeat;filter:drop-shadow(0 2px 3px #000a)');
    b.onpointerdown = e => e.stopPropagation(); b.onclick = () => f(); root.append(b); return b;
  });
  let tela = null, parar = null;
  const xis = el('button', 'position:fixed;left:306px;top:10px;width:36px;height:32px;z-index:1000000;display:none;border:1px solid #d9a93f;border-radius:8px;background:#7a2020;color:#fff;font-size:18px', '\u2715');
  xis.onpointerdown = e => e.stopPropagation(); xis.onclick = () => fechar(); root.append(xis);
  function fecharTela(){ root.classList.remove('sem'); if(parar) parar(); parar = null; if(tela) tela.remove(); tela = null; }
  function abrir(m, t){ fecharTela(); xis.style.display = 'block'; painel.style.paddingTop = '44px'; modo = m; titulo.textContent = t; aG.style.display = aC.style.display = 'none'; painel.style.display = 'flex'; linha.style.display = (m === 'chat' || m === 'pm') ? 'flex' : 'none'; lista.textContent = ''; }
  function fechar(){ fecharTela(); xis.style.display = 'none'; modo = ''; painel.style.display = 'none'; campo.blur(); }
  const item = (...filhos) => { const d = el('div', 'display:flex;gap:5px;align-items:center;padding:4px 0;border-bottom:1px solid #fff2'); d.append(...filhos); lista.append(d); return d; };
  const texto = t => el('span', 'flex:1', t);
  const fala = (quem, x) => { const d = el('div', 'padding:3px 0;border-bottom:1px solid #fff2'); d.append(el('b', 'color:#ffd54f', quem + ': '), document.createTextNode(x)); lista.append(d); };
  function pintar(){
    if(modo !== 'chat') return;
    for(let i = geral.length - 1; i >= 0; i--) if(Date.now() - geral[i].ts > VIDA) geral.splice(i, 1);
    lista.textContent = '';
    const ja = new Set();
    for(const m of geral.slice().reverse()){
      const c = CONV.exec(m.x);
      if(!c){ if(!soConv) fala(m.n, m.x); continue; }
      if(ja.has(c[1])) continue; ja.add(c[1]);
      const d = item(texto(''), bt('Entrar', () => { fechar(); window.entrarForja && window.entrarForja(c[1]); }));
      d.style.cssText += ';padding:7px 8px;margin:4px 0;border:1px solid #d9a93f;border-radius:9px;background:#2b1a0c';
      d.firstChild.append(el('b', 'color:#ffd54f;display:block', m.n + ' chama para a masmorra'), document.createTextNode(m.x.replace(CONV, '')));
    }
    if(soConv && !ja.size) item(texto('Nenhum convite agora. Eles somem depois de 2 minutos.'));
  }
  const aG = bt('Global', () => { soConv = false; chat(); }), aC = bt('Convites', () => { soConv = true; chat(); });
  topo.insertBefore(aC, titulo.nextSibling); topo.insertBefore(aG, aC);
  function chat(){
    abrir('chat', 'Chat'); campo.placeholder = 'Mensagem para todos'; aG.style.display = aC.style.display = '';
    aG.style.background = soConv ? '#3a2410' : '#b8651a'; aC.style.background = soConv ? '#b8651a' : '#3a2410'; if(soConv) linha.style.display = 'none'; pintar();
  }
  const E = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt !== undefined) e.textContent = txt; return e; };
  const figura = (src, cls) => { const i = E('img', cls); i.src = './assets/' + src; i.alt = ''; return i; };
  const classe = p => p.cls === 'archer' ? ['Arqueira', 'arqueira'] : ['Guerreira', 'guerreira'];
  const retrato = p => { const d = E('div', 'epFoto'); d.append(figura('social/retrato_' + classe(p)[1] + '.webp')); return d; };
  const poder = v => { const d = E('div', 'epPoder'); d.append(figura('social/poder.png'), document.createTextNode(num(v))); return d; };
  const acao = (t, f, cls) => { const b = E('button', 'epBt ' + (cls || ''), t); b.onclick = e => { e.stopPropagation(); f(); }; return b; };
  function janela(m, nomeJ, icone){
    fechar(); modo = m; root.classList.add('sem');
    const t = tela = E('div', 'ep'), corpo = E('div', 'epCorpo'), cab = E('div', 'epCab'), abas = E('div', 'epAbas');
    for(const ev of ['pointerdown','touchstart']) t.addEventListener(ev, e => e.stopPropagation());
    cab.append(figura(icone), E('b', '', nomeJ), abas, acao('✕', fechar, 'x')); t.append(cab, corpo); root.append(t);
    corpo.append(E('div', 'epVazio', 'Carregando...'));
    return {t, corpo, abas, vivo:() => tela === t};
  }
  const aba = (j, t, ligada, f) => { const b = acao(t, f, 'aba' + (ligada ? ' on' : '')); j.abas.append(b); };
  async function ranking(){
    const j = janela('rank', 'Ranking', 'mundo/rank.png');
    let l;
    try { l = ((await window.api2('ranking')).players || []).filter(p => p.power > 0); }
    catch(e){ if(j.vivo()) j.corpo.firstChild.textContent = 'Sem conexão. Tente de novo.'; return; }
    if(!j.vivo()) return;
    const mostra = por => {
      j.abas.textContent = ''; j.corpo.textContent = '';
      aba(j, 'Poder', por === 'power', () => mostra('power')); aba(j, 'Nível', por === 'level', () => mostra('level')); aba(j, 'Arena', por === 'duelWins', () => mostra('duelWins'));
      const o = l.filter(p => por !== 'duelWins' || p.duelWins > 0).sort((a, b) => (b[por] || 0) - (a[por] || 0) || (b.power || 0) - (a.power || 0));
      const valor = p => por === 'power' ? poder(p.power) : por === 'duelWins' ? E('div', 'epPoder', num(p.duelWins) + (p.duelWins === 1 ? ' vitória' : ' vitórias')) : E('div', 'epPoder', 'Nível ' + num(p.level));
      if(!o.length){ j.corpo.append(E('div', 'epVazio', 'Ninguém no ranking ainda.')); return; }
      const podio = E('div', 'epPodio'), lado = E('div', 'epLado'), rol = E('div', 'epLista');
      for(const i of [1, 0, 2]){
        const p = o[i], d = E('div', 'epTop t' + (i + 1));
        if(p){
          if(!i) d.append(figura('social/coroa.png', 'epCoroa'));
          const base = E('div', 'epBase'); base.append(figura('social/medalha' + (i + 1) + '.png'));
          d.append(retrato(p), E('div', 'epNome', p.name), valor(p), base); d.onclick = () => perfil(p.id);
        }
        podio.append(d);
      }
      const linhaR = (p, i) => {
        const d = E('div', 'epItem' + (p.id === eu() ? ' eu' : '')), n = E('div', 'epQuem');
        n.append(E('b', '', p.name), E('span', '', classe(p)[0] + (por === 'power' ? '  Nv ' + num(p.level) : '')));
        d.append(E('div', 'epPos', String(i + 1)), retrato(p), n, valor(p)); d.onclick = () => perfil(p.id); return d;
      };
      o.slice(3, 50).forEach((p, i) => rol.append(linhaR(p, i + 3)));
      if(o.length < 4) rol.append(E('div', 'epVazio', 'Ainda há lugar no ranking.'));
      lado.append(rol);
      const meu = o.findIndex(p => p.id === eu());
      if(meu >= 0){ const d = linhaR(o[meu], meu); d.classList.add('fixo'); lado.append(E('div', 'epTit', 'Sua posição'), d); }
      j.corpo.append(podio, lado);
    };
    mostra('power');
  }
  async function perfil(id){
    fechar(); modo = 'perfil'; root.classList.add('sem');
    const t = tela = el('div', 'position:fixed;inset:0;z-index:1000001;background:radial-gradient(circle,#24304f,#070a14 75%);color:#fff;font:13px sans-serif;display:flex;flex-direction:column;align-items:center;padding:8px;overflow:auto');
    for(const ev of ['pointerdown','touchstart']) t.addEventListener(ev, e => e.stopPropagation());
    t.className = 'semfiltro';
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
        d.innerHTML = window.svgItem(v.s, p.cls === 'archer' ? 'archer' : 'warrior', v.b, 52) + '<br>' + '\u2605'.repeat(Math.min(5, Number(v.st) || 0)) + (Number(v.e) ? ' +' + Number(v.e) : '');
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
      try { boneco(palco, p.cls === 'archer' ? 'archer' : 'warrior'); }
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
  async function amigos(qual){
    const j = janela('amigos', 'Amigos', 'mundo/amigos.png');
    let r;
    try { r = await window.api2('friends?playerId=' + encodeURIComponent(eu())); }
    catch(e){ if(j.vivo()) j.corpo.firstChild.textContent = 'Sem conexão. Tente de novo.'; return; }
    if(!j.vivo()) return;
    const am = (r.friends || []).slice().sort((a, b) => b.online - a.online || b.power - a.power), pe = r.friendRequests || [];
    const responder = async (q, ok) => { try { await window.api2('friends/respond', {playerId:eu(), requesterId:q, accept:ok}); } catch(e){} amigos(pe.length > 1 ? 'pedidos' : 'amigos'); };
    const mostra = q => {
      j.abas.textContent = ''; j.corpo.textContent = '';
      aba(j, 'Amigos ' + am.length, q !== 'pedidos', () => mostra('amigos'));
      aba(j, 'Pedidos ' + pe.length, q === 'pedidos', () => mostra('pedidos'));
      if(pe.length) j.abas.lastChild.classList.add('novo');
      const rol = E('div', 'epLista epGrade'), l = q === 'pedidos' ? pe : am;
      for(const p of l){
        const novo = !(p.power > 0), d = E('div', 'epItem' + (p.online ? ' on' : '')), f = retrato(p), n = E('div', 'epQuem'), b = E('div', 'epAcoes');
        if(novo) f.replaceChildren(figura('mundo/perfil.png')); f.append(E('i', 'epLuz'));
        n.append(E('b', '', novo ? 'Sem personagem' : p.name), E('span', '', novo ? 'Ainda não escolheu o nome' : 'Nv ' + num(p.level) + '  ' + (p.online ? 'Online' : 'Offline')));
        if(!novo) n.append(poder(p.power));
        if(q === 'pedidos') b.append(acao('Aceitar', () => responder(p.id, true), 'sim'), acao('Recusar', () => responder(p.id, false)));
        else if(!novo) b.append(acao('Conversar', () => conversar(p), 'sim'), acao('Perfil', () => perfil(p.id)));
        d.append(f, n, b); rol.append(d);
      }
      j.corpo.append(rol);
      if(!l.length){
        const v = E('div', 'epVazio', q === 'pedidos' ? 'Nenhum pedido de amizade.' : 'Você ainda não tem amigos aqui.');
        if(q !== 'pedidos') v.append(acao('Procurar no ranking', ranking, 'sim'));
        rol.replaceWith(v);
      }
    };
    mostra(qual);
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
      else if(m.t === 'g'){
        geral.push({...m, ts:Date.now()}); const c = CONV.exec(m.x);
        if(c && window.conviteForja && !(modo === 'chat')) window.conviteForja(m.n, c[1], 'chat');
      }
      pintar();
    };
    ws.onclose = () => setTimeout(ligar, 8000);
  }
  window.mandaChatGlobal = x => { if(!ws || ws.readyState !== 1) return false; ws.send(JSON.stringify({t:'g', x, n:nome()})); return true; };
  window.verPerfil = perfil; window.addFriendById = adicionar;
  setInterval(() => {
    const srv = document.getElementById('mw_srv'), fora = !!(srv && srv.getClientRects().length);
    for(const b of botoes) b.style.display = fora ? 'none' : '';
    if(fora && modo) fechar();
  }, 500);
  setInterval(() => { if(modo === 'pm') carregar(); else pintar(); }, 5000);
  ligar();
}
