// Masmorra "Forja Esquecida": sala de 2 jogadores, convites, combate em tempo real e baus.
// Rede: sala "forja_CODIGO" no Durable Object (repasse por WebSocket). Quem manda nos bichos e o lider.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// ===== AJUSTES FACEIS =====
const NOME = 'Forja Esquecida', PODER = 8000, POR_DIA = 3, BAUS = 10, ESPERA_POCAO = 12000;
const PASSO = 35, CX = 1100, CY = 800; // 1 metro = 35 pontos do mundo
const TIPOS = [
  // vida, dano bruto, dano minimo (% da vida), velocidade, alcance
  { n: 'Esqueleto Guerreiro', m: 'esqueleto_guerreiro', hp: 14000, d: 2500, p: .055, v: 150, a: 62, r: 78, T: .7 },
  { n: 'Esqueleto Arqueiro', m: 'esqueleto_arqueiro', hp: 10000, d: 2100, p: .05, v: 120, a: 330, T: .6 },
  { n: 'Feiticeiro da Brasa', m: 'feiticeiro_da_brasa', hp: 12000, d: 3800, p: .09, v: 100, a: 340, r: 88, T: 1.15 },
  { n: 'Golem de Ferro', m: 'golem_de_ferro', hp: 45000, d: 5800, p: .13, v: 95, a: 92, r: 135, T: 1.1 },
  { n: 'Guardião da Forja', m: 'guardiao_da_forja', hp: 1000000, d: 11000, p: .28, v: 120, a: 190, r: 205, T: 1.15 }
];
const ORDEM = [0, 1, 0, 2, 1, 3], SALAS = ['', 'Salão das Armas', 'Fundição', 'Guardião da Forja', 'Vitória'];
const PORTOES = [-14.6, -50.6, -106.6], TOPOS = [-14.6, -50.6, -65.6, -106.6];

const CSS = `
#mnRoot.fj>button:not(#mw_a):not(#mw_s0):not(#mw_s1):not(#mw_s2):not(#mw_ds):not(#mw_pot):not(.fjfica),#mnRoot.fj>#mw_q,#mnRoot.fj>#mw_atalhos,#mnRoot.fj>#mw_m{display:none!important}
#mnRoot .fjt{position:fixed;inset:0;z-index:1000003;display:flex;flex-direction:column;color:#f4ead0;font:13px sans-serif;background:#0b0810 center/cover no-repeat;padding:0 max(16px,env(safe-area-inset-right)) 10px max(16px,env(safe-area-inset-left))}
#mnRoot .fjt button,#mnRoot .fjav button{position:static}
.fjcab{display:flex;align-items:center;gap:12px;height:56px;flex:none}.fjcab b{font:900 23px Georgia,serif;color:#ffd54f;text-shadow:0 2px 6px #000}.fjcab span{font-size:12.5px;color:#e8d9b4;text-shadow:0 1px 4px #000}
#mnRoot .fjb{padding:10px 16px;border:1px solid #d9a93f;border-radius:10px;background:#2b1c0f;color:#ffe9b8;font:700 13px sans-serif;white-space:nowrap}
#mnRoot .fjb.ir{background:linear-gradient(#e08a2a,#93420d);border-color:#ffe2a0;color:#fff}#mnRoot .fjb.ok{background:linear-gradient(#3fae5c,#17612e);border-color:#b8ffc8;color:#fff}
#mnRoot .fjb:disabled{opacity:.45}#mnRoot .fjb.x{margin-left:auto;width:42px;height:40px;padding:0;background:#7a2020;color:#fff;font-size:18px}
.fjcorpo{flex:1;min-height:0;display:flex;gap:14px}
.fjvagas{flex:1.25;display:flex;gap:12px;min-width:0}
.fjv{position:relative;flex:1;min-width:0;border:2px solid #6b5a35;border-radius:14px;overflow:hidden;background:linear-gradient(#2c3a5fd9,#0d1220f2)}
.fjv.pr{border-color:#4be37d;box-shadow:0 0 16px #4be37d66}.fjv.vz{border-style:dashed;display:flex;align-items:center;justify-content:center;text-align:center;font:15px Georgia,serif;color:#c3cde4;padding:12px}
.fjv>img{position:absolute;left:50%;bottom:52px;height:calc(100% - 58px);transform:translateX(-50%);max-width:none}
.fjv .li{position:absolute;left:8px;top:8px;padding:3px 9px;border-radius:7px;background:#c98a1f;color:#241200;font:800 11px sans-serif}
.fjv .in{position:absolute;left:0;right:0;bottom:0;padding:26px 8px 9px;text-align:center;background:linear-gradient(#0000,#0a0e19 36%);display:flex;flex-direction:column;gap:2px}
.fjv .in b{font:700 17px Georgia,serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fjv .in span{font-size:12px;color:#a9c6ef}.fjv .in i{font:800 12px sans-serif;color:#ffb35c}.fjv.pr .in i{color:#6df19a}
.fjlado{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid #6b5a35;border-radius:14px;background:#0c111ee6}
.fjpre{display:flex;align-items:center;gap:9px;font-size:12.5px;line-height:1.35}.fjpre img{width:46px;height:46px;flex:none}
.fjtit{font:700 12px sans-serif;color:#d9b768}.fjam{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;display:flex;flex-direction:column;gap:6px}
.fjam>div{display:flex;align-items:center;gap:8px;padding:5px 6px 5px 10px;border:1px solid #3c4d78;border-radius:9px;background:#16203a}.fjam>div.on{border-color:#3f8f60}.fjam b{flex:1;min-width:0;font:700 13.5px Georgia,serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fjam span{font-size:11px;color:#9fb0cf}.fjam .fjb{padding:7px 10px;font-size:12px}
.fjpe{display:flex;gap:10px;align-items:center;padding-top:9px;flex:none}.fjmsg{flex:1;font:700 13px sans-serif;color:#ffcf8a;text-shadow:0 1px 4px #000}.fjpe .fjb{padding:13px 26px;font-size:15px}
#mnRoot .fjav{position:fixed;left:50%;top:58px;transform:translateX(-50%);z-index:1000004;display:flex;align-items:center;gap:10px;max-width:92vw;padding:9px 10px 9px 14px;border:2px solid #d9a93f;border-radius:12px;background:#140e08f5;color:#fff;font:700 13px sans-serif}
.fjhud{position:fixed;left:250px;right:96px;top:10px;z-index:12;text-align:center;pointer-events:none;color:#ffe6b0;font:700 14px Georgia,serif;text-shadow:0 1px 4px #000}.fjbar{width:100%;max-width:400px;height:14px;margin:4px auto 0;border:1px solid #d9a93f;border-radius:7px;background:#000a;overflow:hidden}.fjbar i{display:block;height:100%;background:linear-gradient(#ff7a3c,#a31408)}
.fjali{position:fixed;left:14px;top:112px;z-index:12;pointer-events:none;color:#fff;font:700 12px sans-serif;text-shadow:0 1px 3px #000}.fjali .fjbar{width:130px;margin-left:0;height:9px;border-color:#7fb08c}.fjali .fjbar i{background:linear-gradient(#6df19a,#1c7a3b)}
.fjgr{position:fixed;left:0;right:0;top:30%;z-index:13;text-align:center;pointer-events:none;padding:0 90px;font:900 24px Georgia,serif;color:#ffd54f;text-shadow:0 3px 10px #000}.fjgr.n{font-size:96px}
.fjpremios{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y;display:grid;grid-template-columns:repeat(5,1fr);gap:7px;align-content:safe center}.fjit{display:flex;flex-direction:column;align-items:center;gap:1px;padding:4px 4px 6px;border:2px solid;border-radius:11px;background:#0c111ee6;text-align:center;font:700 11px sans-serif;animation:fjp .35s backwards}.fjit svg,.fjit img{width:46px;height:46px}.fjit b{font:900 15px sans-serif}@keyframes fjp{from{transform:scale(.3);opacity:0}}
@media (orientation:portrait){.fjcorpo{flex-direction:column}.fjpremios{grid-template-columns:repeat(3,1fr)}}`;

export function iniciarMasmorra(J) {
  const T = J.api.THREE, root = J.root, E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const bt = (x, f, c) => { const b = E('button', 'fjb ' + (c || ''), x); b.onclick = e => { e.stopPropagation(); f(b); }; return b; };
  const pare = e => { for (const v of ['pointerdown', 'touchstart']) e.addEventListener(v, k => k.stopPropagation()); return e; };
  const num = v => Math.round(+v || 0).toLocaleString('pt-BR'), agora = () => performance.now(), eu = () => String(window.getMeuId());
  root.append(E('style', '', CSS));
  const save = () => J.api.getSave() || {}, hoje = () => new Date().toLocaleDateString('sv');
  const usadas = () => { const f = save().forjaDia; return f && f.d === hoje() ? f.n : 0; };
  const ficha = () => { const v = save(); return { u: eu(), n: String(v.charName || v.playerName || 'Herói').slice(0, 20), c: J.cls, l: J.s.l, pw: J.api.poder(), sk: v.equippedSkin, w: v.equippedWing, g: v.gender }; };
  let R = null, tela = null, amigos = null, W3 = null, carregando = null;

  // ------------------------------------------------------------ rede
  const manda = o => { if (R && R.w && R.w.readyState === 1) R.w.send(JSON.stringify({ ...o, u: R.eu.u })); };
  function abreWS() {
    const r = R; let w;
    try { w = new WebSocket(J.api.getWsUrl() + '?room=forja_' + r.cod + '&id=' + encodeURIComponent('f' + Math.random().toString(36).slice(2, 10))); } catch (e) { return aviso('Sem conexão. Tente de novo.'); }
    r.w = w;
    w.onopen = () => { if (R !== r) return w.close(); r.quedas = 0; manda({ t: 'oi', p: r.eu }); if (r.fase === 'lobby') desenhaSala(); };
    w.onmessage = e => { if (R !== r) return; let m; try { m = JSON.parse(e.data); } catch (_) { return; } try { recebe(m); } catch (x) { console.warn(x); } };
    w.onclose = () => { if (R !== r || r.w !== w) return; if (r.quedas++ < 5) setTimeout(() => { if (R === r && r.w === w) abreWS(); }, 1200); else if (r.fase === 'lobby') { fechaRede(); aviso('A conexão caiu. Abra a masmorra de novo.'); } };
  }
  function fechaRede() { const r = R; R = null; if (r && r.w) { try { r.w.close(); } catch (e) { } } }
  const novoCodigo = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
  function sala(cod, dono) {
    fechaRede(); R = { cod, dono, mando: dono, eu: ficha(), ele: null, fase: 'lobby', pronto: false, elePronto: false, msg: '', quedas: 0, vistoEle: 0, F: 0 };
    abreWS(); carrega().catch(() => { });
    if (!dono) { const r = R; setTimeout(() => { if (R === r && !r.ele) { criar('Essa sala não existe mais. Abri uma nova para você.'); } }, 6000); }
    desenhaSala();
  }
  function criar(msg) { sala(novoCodigo(), true); if (msg) aviso(msg); }
  function aviso(t) { if (R) R.msg = t; if (tela && tela.msg) tela.msg.textContent = t; else if (!tela) J.say(t); }
  const mandaSala = () => manda({ t: 'sala', p: R.eu, para: R.ele.u, pr: R.elePronto });

  function recebe(m) {
    if (m.t === 'leave') { if (R.ele && m.id === R.conn) saiuEle(); return; }
    if (m.u === R.eu.u) { if (m.t === 'oi' && R.dono) manda({ t: 'nao', para: m.u, r: 'Essa conta já está na sala.' }); if (m.t !== 'nao') return; }
    if (R.ele && m.u === R.ele.u) { R.conn = m.id; R.vistoEle = agora(); R.sumiu = 0; }
    const t = m.t;
    if (t === 'oi') {
      if (!R.dono && R.fase === 'lobby') return;
      if (R.ele && R.ele.u !== m.u) return manda({ t: 'nao', para: m.u, r: 'A sala já está cheia.' });
      if (R.fase !== 'lobby' && !R.ele) return manda({ t: 'nao', para: m.u, r: 'Essa equipe já começou a masmorra.' });
      const novo = !R.ele; R.ele = limpa(m.p, m.u); R.conn = m.id; R.vistoEle = agora();
      if (R.fase !== 'lobby') return R.mando ? manda({ t: 'dono' }) : 0;
      if (novo) R.elePronto = false; mandaSala(); R.msg = novo ? R.ele.n + ' entrou na sala.' : R.msg; desenhaSala();
    } else if (t === 'sala') { if (m.para !== R.eu.u || R.dono) return; R.ele = limpa(m.p, m.u); R.conn = m.id; R.vistoEle = agora(); R.pronto = !!m.pr; if (R.fase === 'lobby') desenhaSala(); }
    else if (t === 'nao') { if (m.para !== R.eu.u || R.ele || R.dono) return; criar(String(m.r).slice(0, 80) + ' Abri uma sala sua.'); }
    else if (!R.ele || m.u !== R.ele.u) return;
    else if (t === 'pr') { R.elePronto = !!m.v; if (R.fase === 'lobby') { R.msg = ''; mandaSala(); desenhaSala(); } }
    else if (t === 'tira') { criar('O líder tirou você da sala.'); }
    else if (t === 'tchau') { R.foi = 1; saiuEle(); }
    else if (t === 'vai') { if (R.fase === 'lobby') entra(); }
    else if (t === 'ok2') { R.elePronto = true; prontos(); }
    else if (t === 'conta') conta();
    else if (R.fase === 'luta' || R.fase === 'conta') luta(m);
  }
  const limpa = (p, u) => ({ u, n: String(p.n || 'Herói').slice(0, 20), c: p.c === 'warrior' ? 'warrior' : 'archer', l: +p.l || 1, pw: +p.pw || 0, sk: p.sk, w: p.w, g: p.g });
  function saiuEle() {
    if (!R.ele) return;
    if (R.fase === 'lobby') { const n = R.ele.n; if (R.dono) { R.ele = null; R.elePronto = false; R.msg = n + ' saiu da sala.'; desenhaSala(); } else { const r = R; r.ele = null; setTimeout(() => { if (R === r && !r.ele) criar('O líder fechou a sala. Abri uma nova para você.'); }, r.foi ? 0 : 3500); if (!r.foi) manda({ t: 'oi', p: r.eu }); } return; }
    if (R.fase === 'prep' || R.fase === 'conta') { sai(); J.say('Seu parceiro saiu. A masmorra foi cancelada.'); return; }
    R.sumiu = agora() - (R.foi ? 9000 : 0);
  }

  // ------------------------------------------------------------ sala (visual)
  function abreTela(classe) {
    fechaTela(); tela = pare(E('div', 'fjt semfiltro ' + (classe || ''))); tela.style.backgroundImage = 'linear-gradient(#0b0810b0,#0b0810d8),url(./assets/masmorra/capa.webp)'; root.append(tela); root.classList.add('sem'); return tela;
  }
  function fechaTela() { if (tela) tela.remove(); tela = null; root.classList.remove('sem'); }
  function vaga(p, lider, pronto) {
    if (!p) { const v = E('div', 'fjv vz', 'Esperando jogador. Chame um amigo ou use o chat global.'); return v; }
    const v = E('div', 'fjv' + (pronto ? ' pr' : '')), im = E('img'), i = E('div', 'in'); im.src = './assets/social/classe_' + (p.c === 'warrior' ? 'guerreira' : 'arqueira') + '.webp'; im.alt = '';
    i.append(E('b', '', p.n), E('span', '', (p.c === 'warrior' ? 'Guerreira' : 'Arqueira') + ' · Nv ' + p.l + ' · Poder ' + num(p.pw)), E('i', '', lider ? 'Líder' : pronto ? 'Pronto' : 'Esperando ficar pronto'));
    v.append(im, i); if (lider) v.append(E('div', 'li', 'LÍDER')); return v;
  }
  function desenhaSala() {
    if (!R || R.fase !== 'lobby') return;
    const pos = tela && tela.am ? tela.am.scrollTop : 0, t = abreTela(), cab = E('div', 'fjcab'), corpo = E('div', 'fjcorpo'), vs = E('div', 'fjvagas'), lado = E('div', 'fjlado'), pe = E('div', 'fjpe');
    cab.append(E('b', '', NOME), E('span', '', 'Equipe de 2 · Poder recomendado ' + num(PODER)), bt('✕', () => { manda({ t: 'tchau' }); fechaRede(); fechaTela(); }, 'x'));
    const lid = R.dono ? R.eu : R.ele, con = R.dono ? R.ele : R.eu;
    vs.append(vaga(lid, true, true), vaga(con, false, R.dono ? R.elePronto : R.pronto));
    const pre = E('div', 'fjpre'), im = E('img'), tx = E('div'); im.src = './assets/masmorra/bau.webp'; im.alt = ''; tx.append(E('b', '', BAUS + ' baús de equipamento'), E('br'), document.createTextNode('Recompensas hoje: ' + Math.max(0, POR_DIA - usadas()) + ' de ' + POR_DIA)); pre.append(im, tx);
    const am = E('div', 'fjam'), cg = bt('Chamar no chat global', chamaChat, 'ir'); t.am = am; cg.disabled = !R.dono || !!R.ele;
    lado.append(pre, cg, E('div', 'fjtit', 'Convidar amigos'), am);
    t.msg = E('div', 'fjmsg', R.msg || (R.dono ? (R.ele ? (R.elePronto ? 'Tudo certo. Pode começar.' : 'Espere ' + R.ele.n + ' ficar pronto.') : 'Você é o líder desta sala.') : (R.ele ? (R.pronto ? 'Esperando o líder começar.' : 'Toque em Pronto para o líder poder começar.') : 'Entrando na sala...')));
    pe.append(t.msg);
    if (R.dono) {
      if (R.ele) pe.append(bt('Tirar da sala', () => { manda({ t: 'tira' }); R.ele = null; R.elePronto = false; R.msg = ''; desenhaSala(); }));
      const b = bt('COMEÇAR', () => { manda({ t: 'vai' }); entra(); }, 'ir'); b.disabled = !(R.ele && R.elePronto); pe.append(b);
    } else { const b = bt(R.pronto ? 'PRONTO ✓' : 'PRONTO', () => { R.pronto = !R.pronto; R.msg = ''; manda({ t: 'pr', v: R.pronto }); desenhaSala(); }, R.pronto ? 'ok' : 'ir'); b.disabled = !R.ele; pe.append(b); }
    corpo.append(vs, lado); t.append(cab, corpo, pe); pintaAmigos(); am.scrollTop = pos;
  }
  async function pintaAmigos() {
    const am = tela && tela.am; if (!am) return;
    if (!amigos || agora() - amigos.t > 15000) { try { const r = await window.api2('friends?playerId=' + encodeURIComponent(eu())); amigos = { t: agora(), l: (r.friends || []).filter(f => f.power > 0).sort((a, b) => b.online - a.online || b.power - a.power), c: (amigos && amigos.c) || {} }; } catch (e) { amigos = { t: agora() - 12000, l: [], c: {}, e: 1 }; } }
    if (!tela || tela.am !== am) return; am.textContent = '';
    for (const f of amigos.l) {
      const d = E('div', f.online ? 'on' : ''), ja = amigos.c[f.id] === R?.cod, b = bt(ja ? 'Convidado' : 'Convidar', async b => {
        b.disabled = true;
        try { const r = await window.api2('invite/send', { fromId: eu(), fromName: R.eu.n, fromPower: R.eu.pw, targetId: f.id, type: 'dungeon', roomId: 'FORJA-' + R.cod }); if (!r.ok) throw 0; amigos.c[f.id] = R.cod; b.textContent = 'Convidado'; aviso('Convite enviado para ' + f.name + '.'); } catch (e) { b.disabled = false; aviso('Não consegui enviar o convite. Tente de novo.'); }
      });
      b.disabled = ja || !!R?.ele; d.append(E('b', '', f.name), E('span', '', f.online ? 'Online' : 'Offline'), b); am.append(d);
    }
    if (!amigos.l.length) am.append(E('span', '', amigos.e ? 'Sem conexão com a lista de amigos.' : 'Você ainda não tem amigos. Use o chat global.'));
  }
  let ultChat = 0;
  function chamaChat() {
    if (!R || !R.dono) return aviso('Só o líder pode chamar no chat.'); if (R.ele) return aviso('A sala já está cheia.');
    const f = Math.ceil((20000 - (Date.now() - ultChat)) / 1000); if (f > 0) return aviso('Espere ' + f + ' s para chamar de novo.');
    if (window.mandaChatGlobal && window.mandaChatGlobal('[FORJA:' + R.cod + '] Falta 1 para a ' + NOME + '. Poder ' + num(PODER) + '+')) { ultChat = Date.now(); aviso('Convite enviado no chat global.'); } else aviso('O chat ainda está conectando. Tente de novo.');
  }
  // aviso de convite na tela (amigo ou chat)
  const noServidor = () => { const e = document.getElementById('mw_srv'); return !e || !!e.getClientRects().length; };
  function convite(nome, cod, origem) {
    if (noServidor() || J.s.map === 'forja') return;
    if (!/^[A-Z0-9]{5}$/.test(cod) || (R && (R.fase !== 'lobby' || R.cod === cod || R.ele))) return;
    root.querySelector('.fjav')?.remove(); const d = pare(E('div', 'fjav semfiltro fjfica'));
    d.append(E('span', '', String(nome).slice(0, 20) + (origem === 'chat' ? ' chama no chat: ' : ' convidou você: ') + NOME), bt('Entrar', () => { d.remove(); entrar(cod); }, 'ir'), bt('✕', () => d.remove())); root.append(d); setTimeout(() => d.remove(), origem === 'chat' ? 9000 : 25000);
  }
  function entrar(cod) { if (J.s.map === 'forja') return; if (R) { if (R.cod === cod) return desenhaSala(); manda({ t: 'tchau' }); } sala(cod, false); }
  function abrir() { if (J.s.map === 'forja') return; if (R) { R.msg = ''; desenhaSala(); } else criar(); }

  // ------------------------------------------------------------ cenario 3D
  function carrega() {
    return carregando || (carregando = (async () => {
      const L = new GLTFLoader(), [c, b] = await Promise.all([L.loadAsync('./assets/masmorra/cenario.glb'), L.loadAsync('./assets/masmorra/bichos.glb')]);
      const cena = new T.Scene(); cena.background = new T.Color(0x140e16); cena.fog = new T.Fog(0x140e16, 32, 62); cena.add(new T.HemisphereLight(0xb4bdec, 0x64402c, 1.55));
      const sol = new T.DirectionalLight(0xffd9b0, 1.9); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .05;
      cena.add(sol, sol.target, c.scene); c.scene.updateMatrixWorld(true);
      const w = { cena, sol, luzes: [], pl: [], chamas: [], portoes: [], topos: [], tampas: [], partes: [], nasce: {}, lava: null, clipes: {}, modelo: {} };
      for (let i = 0; i < 4; i++) { const l = new T.PointLight(0xff8a3a, 0, 17, 1.6); cena.add(l); w.pl.push(l); }
      const G = .5, NX = 110, NZ = 350, X0 = -27.5, Z0 = -172, gr = w.grade = new Uint8Array(NX * NZ);
      c.scene.traverse(m => {
        const n = m.name;
        if (/^luz_/.test(n)) w.luzes.push([m.position, m.userData.forca]); if (/^nasce_/.test(n)) w.nasce[n.slice(6)] = m.position;
        if (/^chama/.test(n)) { m.userData.e = m.scale.x; w.chamas.push(m); } if (/^portao/.test(n)) w.portoes[+n[6]] = m; if (/^topo/.test(n)) w.topos[+n[4]] = m; if (/^tampa/.test(n)) w.tampas.push(m);
        if (n === 'colisao') for (const [x1, z1, x2, z2, e] of m.userData.segmentos) {
          const R2 = (e / 2 + .32) ** 2, dx = x2 - x1, dz = z2 - z1, q = dx * dx + dz * dz || 1, p = e / 2 + 1;
          for (let i = Math.max(0, Math.floor((Math.min(x1, x2) - p - X0) / G)); i <= Math.min(NX - 1, (Math.max(x1, x2) + p - X0) / G); i++) for (let k = Math.max(0, Math.floor((Math.min(z1, z2) - p - Z0) / G)); k <= Math.min(NZ - 1, (Math.max(z1, z2) + p - Z0) / G); k++) { const X = X0 + (i + .5) * G, Z = Z0 + (k + .5) * G, u = Math.max(0, Math.min(1, ((X - x1) * dx + (Z - z1) * dz) / q)); if ((X - x1 - dx * u) ** 2 + (Z - z1 - dz * u) ** 2 < R2) gr[k * NX + i] = 1; }
        }
        if (m.isMesh) {
          const br = /brilho|chama/.test(n); m.castShadow = !br && m.material.name !== 'lava' && !/^rochas/.test(n); m.receiveShadow = !br; if (m.material.name === 'lava') w.lava = m.material.emissiveMap;
          if (/brilho/.test(n)) { m.material.depthWrite = false; m.material.blending = T.AdditiveBlending; m.renderOrder = 2; }
        }
      });
      for (const g of c.scene.children) if (/^(entrada|sala|ponte|arena|topo)/.test(g.name)) { const bx = new T.Box3().setFromObject(g); w.partes.push([g, bx.min.z, bx.max.z]); }
      const rs = c.scene.getObjectByName('rostos'); if (rs) rs.castShadow = false;
      w.livre = (x, z) => { const i = Math.floor((x - X0) / G), k = Math.floor((z - Z0) / G); if (i < 0 || k < 0 || i >= NX || k >= NZ || gr[k * NX + i]) return false; for (let p = 0; p < 3; p++) if (!w.portoes[p].userData.ab && Math.abs(z - PORTOES[p]) < .8 && Math.abs(x) < 4) return false; return z < -.4 && z > -161; };
      for (const a of b.animations) { const [n, k] = a.name.split('|'); (w.clipes[n] = w.clipes[n] || {})[k] = a; } for (const t of TIPOS) w.modelo[t.m] = b.scene.getObjectByName(t.m);
      w.sombra = new T.Mesh(new T.CircleGeometry(.62, 20), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .42, depthWrite: false })); w.sombra.rotation.x = -Math.PI / 2;
      return W3 = w;
    })().catch(e => { carregando = null; throw e; }));
  }
  let ren = null, cam = null;
  function liga3D() {
    if (ren) return; ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(devicePixelRatio, 1.5)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.3;
    ren.domElement.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none'; root.insertBefore(ren.domElement, J.c); cam = new T.PerspectiveCamera(42, 1, 1, 140);
  }
  const X3 = x => (x - CX) / PASSO, Z3 = y => (y - CY) / PASSO, PX = X => CX + X * PASSO, PY = Z => CY + Z * PASSO;
  function P(px, py, alto) { const v = new T.Vector3(X3(px), alto || 0, Z3(py)).project(cam); return { x: (v.x + 1) / 2 * J.c.width, y: (1 - v.y) / 2 * J.c.height }; }
  function toque(e) { const r = new T.Raycaster(), p = new T.Vector3(); r.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p) ? { x: PX(p.x), y: PY(p.z) } : { x: J.s.px, y: J.s.py }; }
  const livre = (px, py) => W3.livre(X3(px), Z3(py));
  function passa(ax, ay, bx, by) { const d = Math.hypot(bx - ax, by - ay); if (d < .01) return [bx, by]; if (!livre(ax, ay)) return livre(bx, by) ? [bx, by] : [ax, ay]; const n = Math.ceil(d / 8), p = d / n, g = Math.atan2(by - ay, bx - ax); let u = ax, w = ay; for (let k = 0; k < n; k++) { let foi = false; for (const o of [0, .5, -.5, 1, -1, 1.45, -1.45]) { const a = u + Math.cos(g + o) * p, b = w + Math.sin(g + o) * p; if (livre(a, b)) { u = a; w = b; foi = true; break; } } if (!foi) break; } return [u, w]; }

  // ------------------------------------------------------------ entrada: pronto dos dois + contagem
  let hud = null, ali = null, gr = null, perigos = [], tiros = [], mortos = [], par = null, soma = new Map(), envP = 0, envS = 0, envD = 0, ultS = 0, ultP = '', heroi = null, hPos, hEsc = 1, ult = null, quedaT = 0, socorro = 0, tempo = 0, lento = 0, quad = 0, voltaMap = 'vila';
  async function entra() {
    const r = R; r.fase = 'prep'; r.pronto = r.elePronto = false; r.msg = ''; const t = abreTela(), cx = E('div', 'fjcorpo'); cx.style.cssText = 'flex-direction:column;align-items:center;justify-content:center;gap:16px;font:700 18px Georgia,serif;text-align:center'; const tx = E('div', '', 'Preparando a ' + NOME + '...'); cx.append(tx); t.append(cx);
    try { await carrega(); } catch (e) { if (R !== r) return; manda({ t: 'tchau' }); fechaRede(); fechaTela(); J.say('Não consegui carregar a masmorra. Confira a internet.'); return; }
    if (R !== r) return;
    liga3D(); prepara(); t.style.backgroundImage = 'none'; t.style.background = '#0b0810b8';
    const l = E('div'); l.style.font = '700 15px sans-serif'; tx.textContent = 'Os dois precisam tocar em Pronto para entrar juntos'; t.l = l;
    const b = bt('PRONTO', () => { r.pronto = true; b.disabled = true; b.textContent = 'PRONTO ✓'; manda({ t: 'ok2' }); prontos(); }, 'ir'); b.style.cssText = 'padding:16px 54px;font-size:20px';
    cx.append(l, b, bt('Desistir', () => { manda({ t: 'tchau' }); sai(); })); prontos();
    clearInterval(r.rep); r.rep = setInterval(() => { if (R !== r || r.fase !== 'prep') return clearInterval(r.rep); if (r.pronto) manda({ t: 'ok2' }); if (r.dono) prontos(); }, 1500);
  }
  function prontos() { if (!R || R.fase !== 'prep') return; if (tela && tela.l) tela.l.textContent = 'Você: ' + (R.pronto ? 'pronto' : 'esperando') + '   ·   ' + (R.ele ? R.ele.n : 'Parceiro') + ': ' + (R.elePronto ? 'pronto' : 'esperando'); if (R.dono && R.pronto && R.elePronto) { manda({ t: 'conta' }); conta(); } }
  function grande(t, n, ms) { if (!gr) { gr = E('div'); root.append(gr); } gr.className = 'semfiltro fjgr' + (n ? ' n' : ''); gr.textContent = t; clearTimeout(gr.t); gr.t = setTimeout(() => { if (gr) gr.textContent = ''; }, ms || 2600); }
  function conta() {
    if (R.fase !== 'prep') return; const r = R; r.fase = 'conta'; fechaTela(); let n = 5;
    const passo = () => { if (R !== r || r.fase !== 'conta') return; if (n > 0) { grande(String(n--), 1, 1100); setTimeout(passo, 1000); } else { grande('Lutem!', 0, 1600); r.fase = 'luta'; r.t0 = agora(); ultS = agora(); if (r.mando) muda(1); } }; passo();
  }
  function prepara() {
    const s = J.s; voltaMap = s.map === 'vale' ? 'vale' : 'vila'; J.sairMapas(); s.map = 'forja'; s.px = PX(R.dono ? -1.2 : 1.2); s.py = PY(-3.6); J.limpa(); J.V.hp = J.V.max; J.V.mp = J.V.mmax; J.redeOff();
    root.classList.add('fj'); perigos = []; tiros = []; mortos.forEach(b => b.o.removeFromParent()); mortos = []; soma.clear(); ult = null; ultP = ''; quedaT = socorro = 0; R.F = 0; R.fim = 0;
    W3.portoes.forEach(p => { p.position.y = 0; p.userData.ab = 0; p.visible = true; }); W3.tampas.forEach(t => t.rotation.x = 0); W3.abre = 0;
    par = { x: PX(R.dono ? 1.2 : -1.2), y: PY(-3.6), d: { x: PX(R.dono ? 1.2 : -1.2), y: PY(-3.6), r: Math.PI, m: 0, a: 0, c: R.ele.c, sk: R.ele.sk, w: R.ele.w, g: R.ele.g, n: R.ele.n, hp: 1, v: 1 } }; J.dir = Math.PI;
    hud = E('div', 'fjhud semfiltro'); hud.a = E('div'); hud.b = E('div', 'fjbar'); hud.i = E('i'); hud.b.append(hud.i); hud.append(hud.a, hud.b); ali = E('div', 'fjali semfiltro'); ali.a = E('div', '', R.ele.n); const bb = E('div', 'fjbar'); ali.i = E('i'); bb.append(ali.i); ali.append(ali.a, bb);
    const x = bt('Sair', () => { if (x.c) { manda({ t: 'tchau' }); sai(); J.say('Você saiu da masmorra.'); } else { x.c = 1; x.textContent = 'Sair mesmo?'; setTimeout(() => { x.c = 0; x.textContent = 'Sair'; }, 2500); } }, 'fjfica'); x.style.cssText = 'position:fixed!important;right:14px;top:12px;z-index:12;background:#5a1414'; pare(x); hud.x = x; root.append(hud, ali, x);
  }
  function sai() {
    fechaRede(); fechaTela(); if (J.s.map !== 'forja') return; clearTimeout(gr && gr.t); for (const e of [hud, ali, gr, hud && hud.x]) if (e) e.remove(); hud = ali = gr = null; root.classList.remove('fj');
    for (const a of J.mobs) if (a.o) a.o.removeFromParent(); for (const b of mortos) b.o.removeFromParent(); mortos = []; if (par && par.ator) par.ator.mesh.removeFromParent(); par = null;
    if (heroi) { heroi.position.copy(hPos); heroi.scale.setScalar(hEsc); J.devolveHeroi(heroi); heroi = null; }
    if (ren) { ren.domElement.remove(); ren.dispose(); ren.forceContextLoss(); ren = null; } J.volta(voltaMap);
  }

  // ------------------------------------------------------------ bichos
  let seq = 0;
  function cria(i, tp, x, y, hp) {
    const t = TIPOS[tp], o = clone(W3.modelo[t.m]); o.position.set(X3(x), 0, Z3(y)); o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = tp === 4; } });
    const sb = W3.sombra.clone(); sb.position.y = .06; sb.scale.setScalar((tp === 4 ? 3.4 : tp === 3 ? 1.9 : 1) / o.scale.x); o.add(sb); W3.cena.add(o);
    const mx = new T.AnimationMixer(o), ac = {}; for (const k in W3.clipes[t.m]) ac[k] = mx.clipAction(W3.clipes[t.m][k]); ac.parado.play(); mx.setTime(Math.random() * 2);
    const a = { i, tp, t: t.n, x, y, hx: x, hy: y, nx: x, ny: y, hp, max: hp, cd: .6 + Math.random() * 1.6, bravo: 0, pisca: 0, boss: tp === 4, chefe: tp === 4, o, mx, ac, an: 'parado', r: 0, st: 0, lt: 0, alto: [2.5, 2.4, 2.6, 3.4, 6.6][tp] }; J.mobs.push(a); return a;
  }
  function anima(a, k, vel) { if (!a.ac[k]) k = 'parado'; if (a.an === k && k !== 'atacar' && k !== 'invocar') return; const v = a.ac[a.an], n = a.ac[k]; if (v !== n) v.fadeOut(.15); n.reset().setEffectiveTimeScale(vel || 1).fadeIn(.15).play(); n.setLoop(k === 'morrer' ? T.LoopOnce : T.LoopRepeat); n.clampWhenFinished = true; a.an = k; }
  const vidaDe = (tp, F) => Math.round(TIPOS[tp].hp * (F === 2 && tp < 4 ? 1.35 : 1));
  function muda(F) { // so quem manda
    R.F = F; if (F === 1 || F === 2) { let k = 0; for (const n of Object.keys(W3.nasce).filter(n => n.startsWith('s' + F + '_')).sort()) { const p = W3.nasce[n], tp = ORDEM[k++ % 6]; cria(seq++, tp, PX(p.x), PY(p.z), vidaDe(tp, F)); } }
    if (F === 3) { const p = W3.nasce.chefe; cria(seq++, 4, PX(p.x), PY(p.z), vidaDe(4, 3)); } abreFase(F); envS = 0;
  }
  function abreFase(F) {
    for (let i = 0; i < 3; i++) if (F > i) W3.portoes[i].userData.ab = 1; if (F > 1) { J.treme = .3; if (J.morto) levanta(.5); else J.V.hp = Math.min(J.V.max, J.V.hp + J.V.max * .25); }
    if (F < 4) grande(F === 3 ? 'O Guardião da Forja despertou!' : 'Portão aberto: ' + SALAS[F], 0, 3000); else vitoria();
  }
  const alvos = () => { const l = []; if (!J.morto) l.push({ x: J.s.px, y: J.s.py }); if (par && par.d.v && !R.sozinho) l.push({ x: par.x, y: par.y }); return l; };
  const ve = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 18); for (let k = 1; k < n; k++) if (!livre(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return false; return true; };
  const evento = o => { manda({ t: 'e', ...o }); executa(o); };
  function executa(o) { // o = golpe: circulo no chao ('c') ou tiro ('t')
    const a = J.mobs.find(m => m.i === o.i); if (a) { const du = W3.clipes[TIPOS[a.tp].m][o.an || 'atacar']; anima(a, o.an || 'atacar', du ? du.duration * .5 / o.T : 1); a.st = o.T * 1.5; if (o.r2 !== undefined) a.r = o.r2; }
    if (o.k === 'c') for (const [x, y, r] of o.l) perigos.push({ x, y, r, T: o.T, t: o.T, d: o.d, p: o.p, fogo: o.f });
    if (o.k === 't') for (const g of o.l) tiros.push({ x: o.x, y: o.y, g, v: o.v, e: o.T, t: 1.5, d: o.d, p: o.p, fogo: o.f });
  }
  function dano(d, p) { const V = J.V; if (J.morto || R.fase !== 'luta' || R.fim) return; if (J.dash > 0) { J.numero(J.s.px, J.s.py - 60, 'Esquivou!', '#7fe3ff'); return; } J.ferir(Math.max(d * 100 / (100 + (V.def || 0)), V.max * p) * (.92 + Math.random() * .16)); J.treme = Math.max(J.treme, .12); }
  function pensa(a, dt, t) {
    const k = TIPOS[a.tp]; a.cd -= dt; if (a.st > 0) { a.st -= dt; return; } const ls = alvos(); if (!ls.length) { anima(a, 'parado'); return; }
    let q = ls[0]; for (const l of ls) if (Math.hypot(l.x - a.x, l.y - a.y) < Math.hypot(q.x - a.x, q.y - a.y)) q = l; const dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy) || 1;
    if (!a.bravo && (d < (a.boss ? 620 : 350) || a.hp < a.max)) { a.bravo = 1; for (const o of J.mobs) if (!o.bravo && Math.hypot(o.x - a.x, o.y - a.y) < 120) o.bravo = 1; }
    if (!a.bravo) { anima(a, 'parado'); return; } const g = Math.atan2(dy, dx), r2 = +Math.atan2(dx, dy).toFixed(2), D = { i: a.i, d: k.d, p: k.p, r2 }; a.r = r2; let mx = 0, my = 0;
    if (a.tp === 0 || a.tp === 3) { if (d < k.a) { if (a.cd <= 0) { a.cd = k.T + (a.tp ? 1.5 : .9) + Math.random() * .7; evento({ k: 'c', T: k.T, l: [[Math.round(a.x + dx / d * 38), Math.round(a.y + dy / d * 38), k.r]], ...D }); return; } } else { mx = dx; my = dy; } }
    else if (a.tp === 1) { if (d < k.a && ve(a.x, a.y, q.x, q.y)) { if (a.cd <= 0) { a.cd = 2.1 + Math.random() * 1.1; evento({ k: 't', T: k.T, x: Math.round(a.x), y: Math.round(a.y), v: 430, l: [+g.toFixed(3)], ...D }); return; } if (d < 170) { mx = -dx; my = -dy; } } else { mx = dx; my = dy; } }
    else if (a.tp === 2) { if (d < k.a) { if (a.cd <= 0) { a.cd = 3 + Math.random() * 1.2; if (Math.random() < .6) evento({ k: 'c', T: k.T, f: 1, l: [[Math.round(q.x), Math.round(q.y), k.r]], ...D }); else evento({ k: 't', T: .6, x: Math.round(a.x), y: Math.round(a.y), v: 300, f: 1, l: [-.24, 0, .24].map(o => +(g + o).toFixed(3)), ...D }); return; } if (d < 190) { mx = -dx; my = -dy; } } else { mx = dx; my = dy; } }
    else { // chefao
      const pc = a.hp / a.max, raiva = pc < .35 ? .65 : 1; a.vez = a.vez || 0;
      if ((pc < .66 && !a.c1) || (pc < .33 && !a.c2)) { a.c1 ? a.c2 = 1 : a.c1 = 1; a.cd = 2.6; evento({ k: 'c', an: 'invocar', T: 1.3, f: 1, l: [[Math.round(a.x), Math.round(a.y), 230]], ...D, d: k.d * .7, p: .18 }); for (let n = 0; n < 4; n++) { const h = n * 1.57 + .78, x = a.x + Math.cos(h) * 300, y = PY(-140) + Math.sin(h) * 300, tp = n % 2; cria(seq++, tp, Math.max(PX(-15), Math.min(PX(15), x)), y, vidaDe(tp, 2)).bravo = 1; } return; }
      if (a.cd <= 0) {
        a.vez++; const T1 = k.T * (raiva < 1 ? .85 : 1);
        if (d < k.a + 20 && a.vez % 3) { a.cd = (T1 + 1.1) * raiva; evento({ k: 'c', T: T1, l: [[Math.round(a.x + dx / d * 110), Math.round(a.y + dy / d * 110), k.r]], ...D }); }
        else if (a.vez % 2) { a.cd = 3 * raiva; const l = []; for (const o of ls) { l.push([Math.round(o.x), Math.round(o.y), 95]); for (let n = 0; n < 4; n++) l.push([Math.round(o.x + (Math.random() - .5) * 420), Math.round(o.y + (Math.random() - .5) * 420), 95]); } evento({ k: 'c', an: 'invocar', T: 1.35, f: 1, l, ...D, d: k.d * .7, p: .18 }); }
        else { a.cd = 2.6 * raiva; const l = []; const n = raiva < 1 ? 11 : 7; for (let i = 0; i < n; i++) l.push(+(g + (i - (n - 1) / 2) * .22).toFixed(3)); evento({ k: 't', T: .75, x: Math.round(a.x), y: Math.round(a.y), v: 330, f: 1, l, ...D, d: k.d * .55, p: .13 }); }
        return;
      } if (d > k.a * .8) { mx = dx; my = dy; }
    }
    if (mx || my) { const n = Math.hypot(mx, my) || 1, v = k.v * (t < a.lt ? .4 : 1) * dt; let ex = 0, ey = 0; for (const o of J.mobs) if (o !== a) { const u = a.x - o.x, w = a.y - o.y, h = Math.hypot(u, w) || 1, m = (a.tp === 3 || o.tp === 3 ? 62 : 40); if (h < m) { ex += u / h * (1 - h / m); ey += w / h * (1 - h / m); } } const [x, y] = passa(a.x, a.y, a.x + (mx / n + ex) * v, a.y + (my / n + ey) * v); anima(a, Math.hypot(x - a.x, y - a.y) > v * .2 ? 'andar' : 'parado', a.tp === 0 ? 1.3 : 1); a.x = x; a.y = y; } else anima(a, 'parado');
  }
  function bate(a, d) {
    if (R.fase !== 'luta' || !J.mobs.includes(a)) return; const crit = Math.random() < .15, v = Math.round(d * (.9 + Math.random() * .2) * (crit ? 1.7 : 1)); a.pisca = .12; a.bravo = 1; J.numero(a.x, a.y - (a.boss ? 120 : 30), num(v) + (crit ? '!' : ''), crit ? '#ffd23a' : '#fff');
    if (R.mando) tira(a, v); else { soma.set(a.i, (soma.get(a.i) || 0) + v); a.hp = Math.max(1, a.hp - v); }
  }
  function tira(a, v) { a.hp -= v; a.bravo = 1; if (a.hp <= 0) { morre(a); if (R.mando) envS = 0; } }
  function morre(a) { const i = J.mobs.indexOf(a); if (i < 0) return; J.mobs.splice(i, 1); if (J.alvo === a) J.alvo = null; a.ac.parado.stop(); anima(a, 'morrer'); a.fim = a.boss ? 4 : 1.9; mortos.push(a); J.faisca(a.x, a.y, '#ff8a3c', a.boss ? 60 : 18, a.boss ? 320 : 190, 4); J.anel(a.x, a.y, a.boss ? 220 : 60, '#ffb36b', .45); window.contarAbate && window.contarAbate(); }

  // ------------------------------------------------------------ mensagens da luta
  function luta(m) {
    if (m.t === 'p') { par.d = { ...par.d, x: +m.x || 0, y: +m.y || 0, r: +m.r || 0, m: m.m, a: m.a, hp: +m.hp, v: m.v }; if (Math.hypot(par.d.x - par.x, par.d.y - par.y) > 260) { par.x = par.d.x; par.y = par.d.y; } }
    else if (m.t === 'z') { // habilidade do parceiro: nome, animacao e efeito
      const g = R.ele.c === 'warrior', i = +m.z || 0, X = +m.x, Y = +m.y; par.fala = { t: agora(), x: (g ? ['Giro', 'Lama', 'Fúria'] : ['3 Flechas', 'Armadilha', 'Chuva'])[i] }; if (par.ator) par.ator.triggerAttack(() => { }, 'multiShot');
      if (i) { J.zonas.push({ x: X, y: Y, r: i === 2 ? 175 : 130, t: i === 2 ? 2.4 : 6, tipo: i === 2 ? 'rain' : 'trap', tick: 1e9, outro: 1 }); J.anel(X, Y, i === 2 ? 200 : 150, i === 2 ? '#ffb347' : '#4ade80', .7); J.faisca(X, Y, i === 2 ? '#ffb347' : '#86efac', 24, 200); }
      else { J.anel(X, Y, g ? 150 : 80, g ? '#ff8a50' : '#7dffb0'); J.faisca(X, Y - 30, g ? '#ffb070' : '#a8ffd0', 26, 220); }
    }
    else if (m.t === 'f') { for (const q of m.l) J.fx.push({ ax: par.x, ay: par.y - 30, bx: q[0], by: q[1], t: 0, cor: q[2] ? '#7dffb0' : '#ffe9a0' }); }
    else if (m.t === 'd') { if (R.mando) for (const [i, v] of m.l) { const a = J.mobs.find(o => o.i === i); if (a) tira(a, Math.max(0, +v || 0)); } }
    else if (m.t === 'e') { if (!R.mando) executa(m); }
    else if (m.t === 'dono') { R.mando = false; ultS = agora(); }
    else if (m.t === 's') {
      if (R.mando) { if (R.dono) return; R.mando = false; } ultS = agora(); const vivos = new Set();
      for (const [i, tp, x, y, hp, mx, r, an] of m.l) { vivos.add(i); seq = Math.max(seq, i + 1); let a = J.mobs.find(o => o.i === i); if (!a) { if (mortos.some(o => o.i === i)) continue; a = cria(i, tp, x, y, mx); a.x = x; a.y = y; } a.nx = x; a.ny = y; a.hp = Math.max(1, hp - (soma.get(i) || 0)); a.r = r; a.bravo = 1; a.anda = an; }
      for (const a of J.mobs.slice()) if (!vivos.has(a.i)) morre(a); if (m.F !== R.F) { R.F = m.F; abreFase(m.F); }
    } else if (m.t === 'fim') derrota();
  }
  function envia(t) {
    const s = J.s; if (agora() - envP > 90) { envP = agora(); const o = { t: 'p', x: Math.round(s.px), y: Math.round(s.py), r: +J.dir.toFixed(2), m: J.dx || J.dy ? 1 : 0, a: J.atk, hp: +(J.V.hp / J.V.max).toFixed(2), v: J.morto ? 0 : 1 }, k = JSON.stringify(o); if (k !== ultP || agora() - (R.up || 0) > 1000) { ultP = k; R.up = agora(); manda(o); } }
    if (R.mando) { if (agora() - envS > 160) { envS = agora(); manda({ t: 's', F: R.F, l: J.mobs.map(a => [a.i, a.tp, Math.round(a.x), Math.round(a.y), Math.round(a.hp), a.max, a.r, a.an === 'andar' ? 1 : 0]) }); } }
    else if (soma.size && agora() - envD > 110) { envD = agora(); manda({ t: 'd', l: [...soma] }); soma.clear(); }
  }
  function skill(i, x, y) { if (R) manda({ t: 'z', x: Math.round(x), y: Math.round(y), z: i }); }
  let fl = []; function flecha(a, i) { if (!fl.length) setTimeout(() => { manda({ t: 'f', l: fl }); fl = []; }, 30); fl.push([Math.round(a.x), Math.round(a.y), i ? 1 : 0]); }

  // ------------------------------------------------------------ queda, vitoria, derrota
  function morreu() { quedaT = agora(); socorro = 0; grande('Você caiu! Espere seu parceiro chegar perto', 0, 5000); }
  function levanta(p) { J.revive(p); socorro = 0; grande('De pé!', 0, 1500); J.anel(J.s.px, J.s.py, 110, '#7dff9b', .8); }
  function derrota() { if (R.fim) return; R.fim = 1; const r = R; grande('A equipe caiu...', 0, 3000); setTimeout(() => { if (R === r) { sai(); J.say('A equipe caiu na ' + NOME + '. Tentem de novo!'); } }, 3200); }
  function vitoria() {
    if (R.fim) return; R.fim = 1; const r = R; if (J.morto) levanta(1); perigos = []; tiros = []; J.treme = .8; grande('Vitória!', 0, 3500); setTimeout(() => { W3.abre = 1; }, 1500);
    const n = usadas(), l = []; if (n < POR_DIA) { save().forjaDia = { d: hoje(), n: n + 1 }; for (let i = 0; i < BAUS; i++) { const it = J.api.bau && J.api.bau(); if (it) l.push(it); } }
    setTimeout(() => { if (R !== r) return; const t = abreTela(), cab = E('div', 'fjcab'), g = E('div', 'fjpremios'), pe = E('div', 'fjpe'); cab.append(E('b', '', 'Vitória na ' + NOME)); const s = Math.round((agora() - r.t0) / 1000); cab.append(E('span', '', 'Tempo ' + (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0')));
      const cor = { C: '#3ddc6f', B: '#38a8ff', A: '#b060ff', 'A+': '#c77dff', S: '#ffd23a', SS: '#ff8b2b', SSS: '#ff3b4f' };
      l.forEach((it, i) => { const d = E('div', 'fjit'), k = E('div'); d.style.borderColor = cor[it.rank] || '#888'; d.style.animationDelay = i * .18 + 's'; try { k.innerHTML = window.svgItem(it.slot, J.cls, it.bracketId, 46); } catch (e) { } const b = E('span', '', it.nome.replace(/\s*\[.*\]$/, '')); b.style.color = cor[it.rank]; d.append(k, b); g.append(d); });
      if (!l.length) { g.style.display = 'flex'; g.style.alignItems = g.style.justifyContent = 'center'; g.append(E('div', 'fjmsg', 'Você já pegou as ' + POR_DIA + ' recompensas de hoje. Volte amanhã.')); }
      pe.append(E('div', 'fjmsg', l.length ? l.length + ' equipamentos foram para a mochila.' : ''), bt('Voltar para a cidade', () => { manda({ t: 'tchau' }); sai(); }, 'ir')); t.append(cab, g, pe); }, 5200);
  }

  // ------------------------------------------------------------ quadro
  function quadro(t, dt) {
    if (!R || !W3 || !ren) { if (J.s.map === 'forja') sai(); return; }
    const s = J.s, x = J.x, c = J.c, V = J.V, w = W3; tempo += dt;
    if (R.fase !== 'luta') { if (ult) [s.px, s.py] = ult; }
    if (J.morto && ult) [s.px, s.py] = ult; if (ult) [s.px, s.py] = passa(ult[0], ult[1], s.px, s.py); ult = [s.px, s.py];
    const L = ren.domElement.clientWidth, A = ren.domElement.clientHeight; if (cam.userData.l !== L + 'x' + A) { cam.userData.l = L + 'x' + A; ren.setSize(L, A, false); cam.aspect = L / A; cam.updateProjectionMatrix(); }
    lento += dt; if (++quad === 50) { if (lento > 2 && ren.getPixelRatio() > 1) { ren.setPixelRatio(1); cam.userData.l = ''; } quad = lento = 0; }
    const X = X3(s.px), Z = Z3(s.py), at = J.ator;
    // herois
    if (at && at.mesh) { if (heroi !== at.mesh) { if (heroi) heroi.removeFromParent(); heroi = at.mesh; hPos = heroi.position.clone(); hEsc = heroi.scale.x; heroi.scale.setScalar(hEsc * 1.5); } if (heroi.parent !== w.cena) { w.cena.add(heroi); heroi.traverse(n => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } }); } const mv = !J.morto && R.fase === 'luta' && (!!(J.dx || J.dy) || J.dash > 0); heroi.position.set(X, J.morto ? .3 : .05, Z); heroi.rotation.set(J.morto ? -1.45 : 0, J.dir, 0, 'YXZ'); at.update(dt, mv, false, mv ? 1 : 0); }
    if (par && !R.sozinho) { const k = Math.min(1, dt * 10), an = Math.hypot(par.d.x - par.x, par.d.y - par.y) > 6; par.x += (par.d.x - par.x) * k; par.y += (par.d.y - par.y) * k; if (par.ator === undefined) J.criaPeer(par); if (par.ator) { const me = par.ator.mesh; if (me.parent !== w.cena) { if (!me.userData.fj) { me.userData.fj = 1; me.scale.multiplyScalar(1.5); } w.cena.add(me); me.traverse(n => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } }); } J.ajusta(par.ator); if (par.a !== par.d.a) { par.a = par.d.a; if (par.a) par.ator.triggerAttack(() => { }, 'basic', 1.7); } me.position.set(X3(par.x), par.d.v ? .05 : .3, Z3(par.y)); me.rotation.set(par.d.v ? 0 : -1.45, +par.d.r || 0, 0, 'YXZ'); par.ator.update(dt, an, false, an ? 1 : 0); } }
    // rede
    if (R.fase === 'luta' && !R.fim) {
      envia(t);
      if (!R.sozinho && ((R.sumiu && agora() - R.sumiu > 8000) || agora() - R.vistoEle > 15000)) { R.sozinho = 1; R.mando = true; par.ator && par.ator.mesh.removeFromParent(); grande('Seu parceiro saiu. Agora é com você!', 0, 3000); if (R.F === 0) muda(1); }
      if (!R.mando && !R.sozinho && agora() - ultS > 5000) { R.mando = true; manda({ t: 'dono' }); if (R.F === 0) muda(1); }
      if (R.mando) { for (const a of J.mobs.slice()) pensa(a, dt, t); if (R.F > 0 && !J.mobs.length && R.F < 4) muda(R.F + 1); const caiu = J.morto && (R.sozinho || (par && !par.d.v)); R.cai = caiu ? (R.cai || 0) + dt : 0; if (R.cai > 1.5) { manda({ t: 'fim' }); derrota(); } }
      if (J.morto && par && par.d.v && !R.sozinho) { if (Math.hypot(par.x - s.px, par.y - s.py) < 100) { socorro += dt; if (socorro > 3.5) levanta(.4); } else socorro = Math.max(0, socorro - dt); }
    } else if (R.fase === 'luta') envia(t);
    // golpes: aviso no chao e tiros
    for (const g of perigos) { g.t -= dt; if (g.t <= 0) { if (Math.hypot(s.px - g.x, s.py - g.y) < g.r) dano(g.d, g.p); J.faisca(g.x, g.y, g.fogo ? '#ff7a1a' : '#ffd9a0', g.fogo ? 16 : 9, 200, 4); J.anel(g.x, g.y, g.r, g.fogo ? '#ff8a3a' : '#ffd9a0', .3); if (g.r > 150) J.treme = Math.max(J.treme, .25); } } perigos = perigos.filter(g => g.t > 0);
    tiros = tiros.filter(q => { if (q.e > 0) { q.e -= dt; return true; } q.t -= dt; for (let n = 0; n < 2; n++) { q.x += Math.cos(q.g) * q.v * dt / 2; q.y += Math.sin(q.g) * q.v * dt / 2; if (!livre(q.x, q.y)) { J.faisca(q.x, q.y, q.fogo ? '#ff8a3a' : '#cfe8ff', 5, 90, 2); return false; } if (!J.morto && Math.hypot(q.x - s.px, q.y - s.py) < (q.fogo ? 32 : 26)) { if (q.esq) return true; if (J.dash > 0) { q.esq = 1; dano(0, 0); return true; } dano(q.d, q.p); return false; } } return q.t > 0; });
    // zonas das skills
    J.zonas = J.zonas.filter(z => { z.t -= dt; z.tick -= dt; const chuva = z.tipo === 'rain', dentro = J.mobs.filter(a => Math.hypot(a.x - z.x, a.y - z.y) < z.r + (a.boss ? 50 : 0)); if (!chuva) dentro.forEach(a => a.lt = t + 200); if (z.tick <= 0) { z.tick = chuva ? .4 : 1; dentro.forEach(a => bate(a, V.dmg * (chuva ? .9 : .6))); if (chuva) J.treme = Math.max(J.treme, .1); } return z.t > 0; });
    // bichos
    for (const a of J.mobs) { a.pisca -= dt; if (!R.mando) { const k = Math.min(1, dt * 7); a.x += (a.nx - a.x) * k; a.y += (a.ny - a.y) * k; if (a.st > 0) a.st -= dt; else anima(a, a.anda ? 'andar' : 'parado', a.tp === 0 ? 1.3 : 1); } a.o.position.set(X3(a.x), 0, Z3(a.y)); let g = a.r - a.o.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); a.o.rotation.y += g * Math.min(1, dt * 9); const p = Math.abs(a.o.position.z - Z) < 26; a.o.visible = p; if (p) a.mx.update(dt); }
    mortos = mortos.filter(a => { a.fim -= dt; a.mx.update(dt); if (a.fim < .7) a.o.position.y -= dt * 1.6; if (a.fim > 0) return true; a.o.removeFromParent(); return false; });
    // cenario vivo
    w.portoes.forEach(p => { p.position.y += ((p.userData.ab ? 4.8 : 0) - p.position.y) * Math.min(1, dt * 2); p.visible = p.position.y < 4.5; }); w.topos.forEach((o, i) => { o.userData.some = Z < TOPOS[i] + 3.6 && Z > TOPOS[i] - 12; }); w.partes.forEach(([g, a, b]) => { g.visible = b > Z - 46 && a < Z + 15 && !g.userData.some; });
    w.tampas.forEach(o => { o.rotation.x += ((w.abre ? -1.75 : 0) - o.rotation.x) * Math.min(1, dt * 3); }); if (w.lava) { w.lava.offset.x = Math.sin(tempo * .12) * .12; w.lava.offset.y = tempo * .018; }
    w.chamas.forEach((f, i) => { f.visible = Math.abs(f.position.z - Z) < 40; if (f.visible) { const k = f.userData.e; f.scale.set(k * (1 + .1 * Math.sin(tempo * 9 + i)), k * (1 + .2 * Math.sin(tempo * 11 + i * 2.3)), k * (1 + .1 * Math.cos(tempo * 8 + i))); f.rotation.y = tempo * 1.5 + i; } });
    const Lz = w.luzes.sort((a, b) => ((a[0].x - X) ** 2 + (a[0].z - Z + 3) ** 2) - ((b[0].x - X) ** 2 + (b[0].z - Z + 3) ** 2)); w.pl.forEach((l, i) => { l.position.lerp(Lz[i][0], .15); l.intensity = 26 * Lz[i][1] * (.92 + .08 * Math.sin(tempo * 10 + i * 3)); });
    w.sol.position.set(X + 13, 28, Z + 13); w.sol.target.position.set(X, 0, Z); const lg = R.F === 3 ? 1.22 : 1, tr = J.treme > 0 ? (Math.random() - .5) * .3 : 0; J.treme -= dt;
    cam.position.set(X + tr, 15 * lg, Z + 13 * lg); cam.lookAt(X + tr, 1, Z - (R.F === 3 ? 1.5 : 0)); cam.updateMatrixWorld(); ren.render(w.cena, cam);
    // desenho por cima (mesmos efeitos do Vale)
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    for (const g of perigos) { const k = 1 - g.t / g.T; J.vChao(g.x, g.y); x.fillStyle = 'rgba(255,40,20,.2)'; x.beginPath(); x.arc(0, 0, g.r, 0, 7); x.fill(); x.fillStyle = g.fogo ? 'rgba(255,120,20,.42)' : 'rgba(255,40,30,.38)'; x.beginPath(); x.arc(0, 0, g.r * Math.max(0, k), 0, 7); x.fill(); x.strokeStyle = g.fogo ? '#ff9a3a' : '#ff3a2a'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, g.r, 0, 7); x.stroke(); } x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'lighter'; const D = J.dpr; for (const g of perigos) if (g.fogo && g.t < .4) { const b = P(g.x, g.y, .2), a = P(g.x - 20, g.y, 9 * g.t / .4 + 2), m = P(g.x - 10, g.y, 9 * g.t / .4); J.vRaio(a, m, '#ff7a1a99', 14 * D); J.vLuz(m.x, m.y, 26 * D, '#ff9a3a'); }
    for (const q of tiros) if (q.e <= 0) { const a = P(q.x - Math.cos(q.g) * 34, q.y - Math.sin(q.g) * 34, 1.25), b = P(q.x, q.y, 1.25); if (q.fogo) { J.vRaio(a, b, '#ff6a1a88', 13 * D); J.vLuz(b.x, b.y, 22 * D, '#ff8a2a'); } else { J.vRaio(a, b, '#8fe9ffaa', 6 * D); J.vRaio(a, b, '#ffffff', 2.5 * D); J.vLuz(b.x, b.y, 11 * D, '#7fe3ff'); } } x.globalCompositeOperation = 'source-over';
    for (const z of J.zonas) J.efZona(z, t);
    for (const a of J.mobs) { if (Math.abs(a.y - s.py) > 700) continue; if (a === J.alvo) J.vAnel(a.x, a.y, a.boss ? 110 : 45, '#ff4d4d', 1); if (!a.boss && a.hp < a.max) { const q = P(a.x, a.y, a.alto), W = (a.tp === 3 ? 64 : 42) * D; x.fillStyle = '#000c'; x.fillRect(q.x - W / 2, q.y, W, 6 * D); x.fillStyle = '#e23b3b'; x.fillRect(q.x - W / 2 + D, q.y + D, (W - 2 * D) * Math.max(0, a.hp / a.max), 4 * D); } }
    J.efVoo(dt); if (par && !R.sozinho) { J.vTexto(R.ele.n, par.x, par.y, 3.3, '#a8ffc0'); if (par.fala && agora() - par.fala.t < 1300) J.vTexto(par.fala.x, par.x, par.y, 4.1, '#ffd54f', 15); } if (J.morto && socorro > 0) J.vTexto('Levantando ' + Math.round(socorro / 3.5 * 100) + '%', s.px, s.py, 2, '#7dff9b', 15); if (par && !par.d.v && !R.sozinho && !J.morto) { J.vAnel(par.x, par.y, 100, '#7dff9b', .8, 3); J.vTexto('Chegue perto para levantar', par.x, par.y, 1.6, '#7dff9b'); }
    // hud
    if (quad % 8 === 0 && hud) { const b = J.mobs.find(a => a.boss); hud.a.textContent = R.fase !== 'luta' ? NOME : R.F === 3 ? 'Guardião da Forja' + (J.mobs.length > 1 ? '  +' + (J.mobs.length - 1) : '') : R.F > 3 ? 'Vitória!' : SALAS[R.F] + ': ' + J.mobs.length + ' restantes'; hud.b.style.display = b ? '' : 'none'; if (b) hud.i.style.width = 100 * Math.max(0, b.hp / b.max) + '%'; ali.style.display = R.sozinho ? 'none' : ''; ali.i.style.width = 100 * (par ? par.d.hp : 0) + '%'; ali.a.textContent = R.ele.n + (par && !par.d.v ? ' (caído)' : ''); }
  }
  // seta amarela aponta para o proximo portao ou bicho
  function destino() { if (!R || R.fase !== 'luta' || R.F > 3) return null; let q = null; for (const a of J.mobs) if (!q || Math.hypot(a.x - J.s.px, a.y - J.s.py) < Math.hypot(q.x - J.s.px, q.y - J.s.py)) q = a; return q ? { x: q.x, y: q.y, mob: q } : null; }
  window.abrirMasmorra = abrir; window.entrarForja = entrar; window.conviteForja = convite;
  return { quadro, bate, morreu, P, toque, destino, skill, flecha, sai: () => { manda({ t: 'tchau' }); sai(); }, parado: () => !R || R.fase !== 'luta', pocao: ESPERA_POCAO, _: () => ({ R, W3, perigos, tiros, par, muda, tira }) };
}
