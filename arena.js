// Arena 1 vs 1 em tempo real: fila por poder, luta entre dois jogadores e bot se nao aparecer ninguem.
// Rede: "fila_arena1" (todos se anunciam e formam par) e "arena1_CODIGO" (a luta). Quem leva o golpe confirma o dano.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ===== AJUSTES FACEIS =====
const ESPERA_BOT = 16, TEMPO = 120, VIDA = 2, VEL_FLECHA = 950, FORCA_BOT = [1.01, 1.07];
const NOMES = ['Kaelzin', 'Lya Flecha', 'Dante BR', 'Nyx', 'Ravena', 'Tio Thor', 'Zéfiro', 'Lord Caju', 'Mikael SP', 'Sakura', 'Vexx', 'Arqueira77', 'Luna Fria', 'Draven', 'Sombra', 'PedroX', 'Yasmin', 'Kratosz', 'Bela Morte', 'Falcão', 'Ísis', 'Gustavin', 'Morgana', 'Hunter RJ', 'Akira', 'Duda Gamer', 'Raio Azul', 'Theo', 'Valquíria', 'Corvo', 'Jade', 'Mestre Yan', 'Bia Flechas', 'Noturno', 'Rafa MG', 'Kira', 'Loki BA', 'Samira', 'Trovão', 'Enzo', 'Aurora', 'Fênix', 'Biel', 'Artemis', 'Cadu', 'Selene', 'Brasa', 'Nanda', 'Wolf', 'Mirtes'];
const PASSO = 35, CX = 1100, CY = 800, CDS = [4, 8, 16];
const HAB = { archer: ['3 Flechas', 'Armadilha', 'Chuva'], warrior: ['Giro', 'Lama', 'Fúria'] };
const CSS = `
#mnRoot.ar #mw_pot{display:none!important}
.arvs{align-self:center;font:900 40px Georgia,serif;color:#ffd54f;text-shadow:0 3px 10px #000}
.arbusca{display:flex;flex-direction:column;align-items:center;gap:10px}.arbusca i{width:42px;height:42px;border:4px solid #ffd54f44;border-top-color:#ffd54f;border-radius:50%;animation:argira 1s linear infinite}@keyframes argira{to{transform:rotate(360deg)}}
.arinfo{line-height:1.5;font-size:13px;color:#e4d9be}.arinfo b{color:#ffd54f}
.arres{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}.arres b{font:900 54px Georgia,serif;color:#ffd54f;text-shadow:0 4px 14px #000}.arres.d b{color:#ff8a7a}.arres span{font:700 16px sans-serif}`;

export function iniciarArena(J) {
  const T = J.api.THREE, root = J.root, E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const bt = (x, f, c) => { const b = E('button', 'fjb ' + (c || ''), x); b.onclick = e => { e.stopPropagation(); f(b); }; return b; };
  const pare = e => { for (const v of ['pointerdown', 'touchstart']) e.addEventListener(v, k => k.stopPropagation()); return e; };
  const num = v => Math.round(+v || 0).toLocaleString('pt-BR'), agora = () => performance.now(), sorte = (a, b) => a + Math.random() * (b - a);
  root.append(E('style', '', CSS)); const save = () => J.api.getSave() || {};
  const ficha = () => { const v = save(); return { u: String(window.getMeuId()), n: String(v.charName || v.playerName || 'Herói').slice(0, 20), c: J.cls, l: J.s.l, pw: J.api.poder(), sk: v.equippedSkin, w: v.equippedWing, g: v.gender, v: v.duelWins || 0 }; };
  const limpa = (p, u) => ({ u, n: String(p.n || 'Herói').slice(0, 20), c: p.c === 'warrior' ? 'warrior' : 'archer', l: +p.l || 1, pw: +p.pw || 0, sk: p.sk, w: p.w, g: p.g, v: +p.v || 0 });
  let F = null, R = null, tela = null, W3 = null, carregando = null, antigo = null;
  const socket = sala => new WebSocket(J.api.getWsUrl() + '?room=' + sala + '&id=' + encodeURIComponent('a' + Math.random().toString(36).slice(2, 10)));

  // ------------------------------------------------------------ telas
  function abreTela() { fechaTela(); tela = pare(E('div', 'fjt semfiltro')); tela.style.backgroundImage = 'linear-gradient(#0b0810a8,#0b0810d0),url(./assets/arena/capa.webp)'; root.append(tela); root.classList.add('sem'); return tela; }
  function fechaTela() { if (tela) tela.remove(); tela = null; root.classList.remove('sem'); }
  function carta(p, lado) { const v = E('div', 'fjv pr'), im = E('img'), i = E('div', 'in'); v.style.borderColor = lado ? '#ff6b5a' : '#5aa2ff'; v.style.boxShadow = 'none'; im.src = './assets/social/classe_' + (p.c === 'warrior' ? 'guerreira' : 'arqueira') + '.webp'; im.alt = ''; i.append(E('b', '', p.n), E('span', '', (p.c === 'warrior' ? 'Guerreira' : 'Arqueira') + ' · Nv ' + p.l), E('span', '', 'Poder ' + num(p.pw) + ' · ' + num(p.v) + ' vitórias')); v.append(im, i); return v; }
  function lobby(msg) {
    const t = abreTela(), cab = E('div', 'fjcab'), corpo = E('div', 'fjcorpo'), vs = E('div', 'fjvagas'), pe = E('div', 'fjpe'), busca = !!F; cab.append(E('b', '', 'Arena 1 vs 1'), E('span', '', 'Em tempo real'), bt('✕', () => { saiFila(); fechaTela(); }, 'x'));
    const op = E('div', 'fjv vz'); if (busca) { const b = E('div', 'arbusca'); t.tx = E('div', '', 'Procurando oponente'); b.append(E('i'), t.tx); op.append(b); } else op.textContent = 'Seu oponente aparece aqui';
    vs.append(carta(ficha(), 0), E('div', 'arvs', 'VS'), op); const lado = E('div', 'fjlado'), i = E('div', 'arinfo'); lado.style.flex = '.75'; i.append(E('b', '', 'Como funciona'), E('br'), document.createTextNode('Procuramos um jogador com poder parecido com o seu. Se ninguém aparecer em ' + ESPERA_BOT + ' segundos, você enfrenta um bot.'), E('br'), E('br'), document.createTextNode('A flecha dá para desviar: ande de lado, use o dash ou se esconda atrás dos pilares. Poção não vale.')); lado.append(i);
    corpo.append(vs, lado); pe.append(E('div', 'fjmsg', msg || (busca ? '' : 'Suas vitórias: ' + num(save().duelWins))), busca ? bt('Cancelar', () => { saiFila(); lobby(); }) : bt('PROCURAR OPONENTE', entraFila, 'ir')); t.append(cab, corpo, pe);
  }
  function abrir() { if (J.s.map === 'forja' || R) return; carrega().catch(() => { }); lobby(); }

  // ------------------------------------------------------------ fila
  function entraFila() {
    saiFila(); const f = F = { t0: agora(), eu: ficha(), vistos: new Map(), pedi: null, w: null }; lobby();
    const liga = () => { if (F !== f) return; try { f.w = socket('fila_arena1'); } catch (e) { return; } const w = f.w; w.onmessage = e => { if (F !== f) return; try { ouve(JSON.parse(e.data)); } catch (_) { } }; w.onopen = anuncia; w.onclose = () => { if (F === f && f.w === w) setTimeout(liga, 1500); }; };
    const manda = o => { if (f.w && f.w.readyState === 1) f.w.send(JSON.stringify({ ...o, u: f.eu.u })); }, anuncia = () => manda({ t: 'q', pw: f.eu.pw }); liga();
    const ouve = m => {
      if (!m.u || m.u === f.eu.u) return; if (m.t === 'q') { if (!f.vistos.has(m.u)) anuncia(); f.vistos.set(m.u, { pw: +m.pw || 0, ts: agora() }); } if (m.t === 'sai') f.vistos.delete(m.u);
      if (m.t === 'par') { if (m.para === f.eu.u && !(f.pedi && agora() - f.pedi.ts < 2500) && /^[A-Z0-9]{6}$/.test(m.cod)) { manda({ t: 'ok', para: m.u, cod: m.cod }); achou(m.cod); } else f.vistos.delete(m.u); }
      if (m.t === 'ok') { if (m.para === f.eu.u && f.pedi && f.pedi.cod === m.cod) achou(m.cod); else { f.vistos.delete(m.u); } }
    };
    const achou = cod => { manda({ t: 'sai' }); saiFila(1); comeca(cod, null); };
    f.sai = () => manda({ t: 'sai' });
    f.rel = setInterval(() => {
      if (F !== f) return clearInterval(f.rel); const s = (agora() - f.t0) / 1000; f.n = (f.n || 0) + 1; if (f.n % 3 === 0) anuncia(); if (tela && tela.tx) tela.tx.textContent = 'Procurando oponente · ' + Math.floor(s) + ' s';
      if (f.pedi && agora() - f.pedi.ts < 2500) return; if (f.pedi) { f.vistos.delete(f.pedi.u); f.pedi = null; }
      const tol = s < 5 ? .25 : s < 10 ? .6 : 99; let q = null; for (const [u, o] of f.vistos) { if (agora() - o.ts > 4000) { f.vistos.delete(u); continue; } const d = Math.abs(o.pw - f.eu.pw) / Math.max(1, f.eu.pw); if (d <= tol && f.eu.u < u && (!q || d < q.d)) q = { u, d }; }
      if (q) { f.pedi = { u: q.u, ts: agora(), cod: Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('') }; manda({ t: 'par', para: q.u, cod: f.pedi.cod }); return; }
      if (s > ESPERA_BOT) { saiFila(); comeca(null, criaBot()); }
    }, 400);
  }
  function saiFila(quieto) { const f = F; F = null; if (!f) return; clearInterval(f.rel); if (!quieto && f.sai) f.sai(); const w = f.w; f.w = null; if (w) setTimeout(() => { try { w.close(); } catch (e) { } }, 200); }
  function criaBot() { const e = ficha(), k = sorte(...FORCA_BOT), sk = (J.api.skinsBot && J.api.skinsBot()) || ['default']; return { bot: 1, k, u: 'bot', n: NOMES[Math.random() * NOMES.length | 0], c: 'archer', l: Math.max(1, e.l + (Math.random() * 3 | 0) - 1), pw: Math.round(e.pw * k), sk: Math.random() < .5 ? 'default' : sk[Math.random() * sk.length | 0], w: null, g: 'female', v: Math.round(sorte(0, 40)) }; }

  // ------------------------------------------------------------ partida
  const manda = o => { if (R && R.w && R.w.readyState === 1) R.w.send(JSON.stringify({ ...o, u: R.eu.u })); };
  function comeca(cod, bot) {
    const r = R = { cod, bot, eu: ficha(), ele: bot, fase: 'vs', ok: false, eleOk: !!bot, quedas: 0, vistoEle: agora() };
    if (!bot) { ligaSala(); setTimeout(() => { if (R === r && !r.ele) { fechaRede(); entraFila(); } }, 7000); } telaVS();
    carrega().then(() => { if (R !== r) return; const vai = () => { if (R !== r) return; r.ok = true; manda({ t: 'ok' }); talvez(); }; bot ? setTimeout(vai, 2500) : vai(); }).catch(() => { if (R !== r) return; manda({ t: 'tchau' }); fechaRede(); lobby('Não consegui carregar a arena. Confira a internet.'); });
  }
  function ligaSala() {
    const r = R; let w; try { w = socket('arena1_' + r.cod); } catch (e) { return; } r.w = w;
    w.onopen = () => { if (R !== r) return w.close(); r.quedas = 0; manda({ t: 'oi', p: r.eu }); if (r.ok) manda({ t: 'ok' }); }; w.onmessage = e => { if (R !== r) return; let m; try { m = JSON.parse(e.data); } catch (_) { return; } try { recebe(m); } catch (x) { console.warn(x); } };
    w.onclose = () => { if (R === r && r.w === w && r.fase !== 'fim' && r.quedas++ < 6) setTimeout(() => { if (R === r && r.w === w) ligaSala(); }, 1000); };
  }
  function fechaRede() { const r = R; R = null; if (r && r.w) { const w = r.w; setTimeout(() => { try { w.close(); } catch (e) { } }, 150); } }
  function recebe(m) {
    if (m.t === 'leave') { if (m.id === R.conn) { R.sumiu = agora(); if (R.fase === 'vs') cancela(); } return; } if (!m.u || m.u === R.eu.u) return; if (R.ele && R.ele.u !== m.u) return;
    if (m.t === 'oi') { const novo = !R.ele; R.ele = limpa(m.p, m.u); R.conn = m.id; R.vistoEle = agora(); R.sumiu = 0; if (novo) { manda({ t: 'oi', p: R.eu }); if (R.ok) manda({ t: 'ok' }); telaVS(); talvez(); } return; }
    if (!R.ele) return; R.conn = m.id; R.vistoEle = agora(); R.sumiu = 0;
    if (m.t === 'ok') { R.eleOk = true; talvez(); } else if (m.t === 'tchau') { R.fase === 'vs' ? cancela() : acaba(true, R.ele.n + ' saiu da luta.'); }
    else if (R.fase === 'vs' || !par) return;
    else if (m.t === 'p') { par.vx = 0; par.d = { ...par.d, x: +m.x || 0, y: +m.y || 0, r: +m.r || 0, m: m.m, a: m.a }; par.hp = Math.max(0, Math.min(1, +m.hp)); }
    else if (m.t === 'tiro') tiros.push({ x: +m.x, y: +m.y, g: +m.g, d: +m.d, k: m.k, de: 1, t: .55, c: m.c });
    else if (m.t === 'golpe') golpe(+m.x, +m.y, +m.r, +m.d);
    else if (m.t === 'z') zonaDele(m.z, +m.x, +m.y, +m.d); else if (m.t === 'h') { numeroNele(+m.v, m.c); }
    else if (m.t === 'perdi') acaba(true); else if (m.t === 'tempo') { if (R.fase === 'luta') acaba(J.V.hp / J.V.max > +m.hp); }
  }
  function cancela() { if (J.s.map === 'forja') sai(); else fechaRede(); entraFila(); }
  function telaVS() { const t = abreTela(), cab = E('div', 'fjcab'), corpo = E('div', 'fjcorpo'); cab.append(E('b', '', 'Oponente encontrado')); corpo.style.cssText = 'justify-content:center'; const a = carta(R.eu, 0), b = R.ele ? carta(R.ele, 1) : E('div', 'fjv vz', 'Conectando com o oponente'); for (const v of [a, b]) v.style.maxWidth = '300px'; corpo.append(a, E('div', 'arvs', 'VS'), b); t.append(cab, corpo, E('div', 'fjpe')); }
  function talvez() { if (!R || R.fase !== 'vs' || !R.ele || !R.ok || !R.eleOk) return; const r = R; r.fase = 'conta'; setTimeout(() => { if (R !== r || r.fase !== 'conta') return; prepara(); fechaTela(); let n = 5; const passo = () => { if (R !== r || r.fase !== 'conta') return; if (n > 0) { grande(String(n--), 1, 1100); setTimeout(passo, 1000); } else { grande('Lutem!', 0, 1400); r.fase = 'luta'; r.t0 = agora(); r.vistoEle = agora(); } }; passo(); }, 1800); }

  // ------------------------------------------------------------ cenario
  function carrega() {
    return carregando || (carregando = (async () => {
      const c = await new GLTFLoader().loadAsync('./assets/arena/arena.glb'), cena = new T.Scene(); cena.background = new T.Color(0x9db4c8); cena.fog = new T.Fog(0x9db4c8, 40, 95); cena.add(new T.HemisphereLight(0xdfe8ff, 0x7a6040, 1.4));
      const sol = new T.DirectionalLight(0xffdca8, 2.7); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 80 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .05; sol.position.set(16, 26, 14); cena.add(sol, c.scene);
      const w = { cena, chamas: [], seg: [] }; c.scene.traverse(m => { const n = m.name; if (/^chama/.test(n)) { m.userData.e = m.scale.x; w.chamas.push(m); } if (n === 'colisao') w.seg = m.userData.segmentos; if (n === 'plateia') w.plateia = m; if (m.isMesh) { const p = m.parent && m.parent.name || ''; m.castShadow = !/chama|chao|plateia/.test(n + p); m.receiveShadow = true; } });
      w.livre = (x, z) => { if (Math.hypot(x, z) > 15.2) return false; for (const [a, b, e, f, g] of w.seg) { const dx = e - a, dz = f - b, u = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), r = g / 2 + .3; if ((x - a - dx * u) ** 2 + (z - b - dz * u) ** 2 < r * r) return false; } return true; }; return W3 = w;
    })().catch(e => { carregando = null; throw e; }));
  }
  const X3 = x => (x - CX) / PASSO, Z3 = y => (y - CY) / PASSO, PX = X => CX + X * PASSO, PY = Z => CY + Z * PASSO, livre = (x, y) => W3.livre(X3(x), Z3(y));
  function P(px, py, alto) { const v = new T.Vector3(X3(px), alto || 0, Z3(py)).project(cam); return { x: (v.x + 1) / 2 * J.c.width, y: (1 - v.y) / 2 * J.c.height }; }
  function toque(e) { const r = new T.Raycaster(), p = new T.Vector3(); r.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p) ? { x: PX(p.x), y: PY(p.z) } : { x: J.s.px, y: J.s.py }; }
  function passa(ax, ay, bx, by) { const d = Math.hypot(bx - ax, by - ay); if (d < .01) return [bx, by]; if (!livre(ax, ay)) return livre(bx, by) ? [bx, by] : [ax, ay]; const n = Math.ceil(d / 8), p = d / n, g = Math.atan2(by - ay, bx - ax); let u = ax, w = ay; for (let k = 0; k < n; k++) { let foi = false; for (const o of [0, .5, -.5, 1, -1, 1.45, -1.45]) { const a = u + Math.cos(g + o) * p, b = w + Math.sin(g + o) * p; if (livre(a, b)) { u = a; w = b; foi = true; break; } } if (!foi) break; } return [u, w]; }
  const ve = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20); for (let k = 1; k < n; k++) if (!livre(ax + (bx - ax) * k / n, ay + (by - ay) * k / n)) return false; return true; };

  let ren = null, cam = null, hud = null, gr = null, par = null, tiros = [], alvo = null, ult = null, heroi = null, hPos, hEsc = 1, tempo = 0, quad = 0, lento = 0, envP = 0, ultP = '', volta = 'vila', falaEu = null, falaEle = null;
  function grande(t, n, ms) { if (!gr) { gr = E('div'); root.append(gr); } gr.className = 'semfiltro fjgr' + (n ? ' n' : ''); gr.textContent = t; clearTimeout(gr.t); gr.t = setTimeout(() => { if (gr) gr.textContent = ''; }, ms || 2000); }
  function prepara() {
    const s = J.s, e = R.ele, lado = R.bot || R.eu.u < e.u ? -1 : 1; volta = s.map === 'vale' ? 'vale' : 'vila'; J.sairMapas(); antigo = J.modulo; J.modulo = MOD; s.map = 'forja'; s.px = PX(9 * lado); s.py = PY(0); J.limpa(); J.V.max = Math.round(J.V.max * VIDA); J.V.hp = J.V.max; J.V.mp = J.V.mmax; J.redeOff(); root.classList.add('fj', 'ar'); J.dir = lado < 0 ? Math.PI / 2 : -Math.PI / 2;
    ren = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(devicePixelRatio, 1.5)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15; ren.domElement.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none'; root.insertBefore(ren.domElement, J.c); cam = new T.PerspectiveCamera(42, 1, 1, 160);
    const x = PX(-9 * lado), y = PY(0); par = { x, y, hp: 1, d: { ...e, x, y, r: -J.dir, m: 0, a: 0 } }; alvo = { x, y, hp: 1, max: 1, t: e.n, bravo: 0 }; J.mobs.push(alvo); tiros = []; ult = null; ultP = ''; falaEu = falaEle = null;
    if (R.bot) { const V = J.V; R.b = { hp: V.max * R.bot.k, max: V.max * R.bot.k, dmg: V.dmg * R.bot.k, def: V.def || 0, cd: 1, sk: [sorte(1, 3), sorte(3, 6), sorte(6, 10)], dash: 0, dcd: 0, lado: 1, tl: 0, foge: 0, fx: 0, fy: 0, px: s.px, py: s.py, vx: 0, vy: 0, a: 0 }; }
    hud = E('div', 'fjhud semfiltro'); hud.a = E('div'); hud.b = E('div', 'fjbar'); hud.i = E('i'); hud.b.append(hud.i); hud.c = E('div'); hud.append(hud.a, hud.b, hud.c); const q = hud.x = pare(bt('Sair', () => { if (q.c) { manda({ t: 'tchau' }); acaba(false, 'Você saiu da luta.'); } else { q.c = 1; q.textContent = 'Desistir?'; setTimeout(() => { q.c = 0; q.textContent = 'Sair'; }, 2500); } }, 'fjfica')); q.style.cssText = 'position:fixed!important;right:14px;top:12px;z-index:12;background:#5a1414'; root.append(hud, q);
  }
  function sai() {
    fechaRede(); fechaTela(); if (J.modulo !== MOD) return; clearTimeout(gr && gr.t); for (const e of [hud, gr, hud && hud.x]) if (e) e.remove(); hud = gr = null; root.classList.remove('fj', 'ar'); if (par && par.ator) par.ator.mesh.removeFromParent(); par = alvo = null; tiros = [];
    if (heroi) { heroi.position.copy(hPos); heroi.scale.setScalar(hEsc); heroi.rotation.set(0, J.dir, 0); J.devolveHeroi(heroi); heroi = null; } if (ren) { ren.domElement.remove(); ren.dispose(); ren.forceContextLoss(); ren = null; } J.modulo = antigo; J.volta(volta);
  }

  // ------------------------------------------------------------ golpes
  const defesa = def => 100 / (100 + (def || 0));
  function levei(d) { // dano em mim
    if (R.fase !== 'luta' || J.morto) return; if (J.dash > 0) { J.numero(J.s.px, J.s.py - 60, 'Esquivou!', '#7fe3ff'); return; } const v = Math.max(1, Math.round(Math.min(d * defesa(J.V.def), J.V.max * .14))); J.treme = Math.max(J.treme, .08); manda({ t: 'h', v }); J.ferir(v);
  }
  function acertei(d) { // dano no bot
    const b = R.b; if (!b || R.fase !== 'luta') return; if (b.dash > 0) { J.numero(par.x, par.y - 60, 'Esquivou!', '#7fe3ff'); return; } const v = Math.max(1, Math.round(Math.min(d * defesa(b.def), b.max * .14))); b.hp -= v; numeroNele(v); par.hp = Math.max(0, b.hp / b.max); if (b.hp <= 0) acaba(true);
  }
  function numeroNele(v) { if (!par) return; J.numero(par.x, par.y - 50, num(v), '#fff'); J.faisca(par.x, par.y - 25, '#ffd9a0', 7, 120, 3); }
  const crit = d => Math.random() < .15 ? d * 1.5 : d;
  function flecha(a, i) { J.fx.pop(); if (R.fase !== 'luta') return; const s = J.s, g = Math.atan2(a.y - s.py, a.x - s.px), d = Math.round(crit(J.V.dmg * (i ? 1.5 : 1))); tiros.push({ x: s.px, y: s.py, g, d, k: i, de: 0, t: .55 }); manda({ t: 'tiro', x: Math.round(s.px), y: Math.round(s.py), g: +g.toFixed(3), d, k: i }); if (i) falaEu = { t: agora(), x: '3 Flechas' }; }
  function bate(a, d) { if (J.cls !== 'warrior' || R.fase !== 'luta' || !par || Math.hypot(par.x - J.s.px, par.y - J.s.py) > 165) return; d = Math.round(crit(d)); if (R.b) acertei(d); else manda({ t: 'golpe', x: Math.round(J.s.px), y: Math.round(J.s.py), r: 165, d }); }
  function golpe(x, y, r, d) { J.anel(x, y, r * .6, '#ffb36b', .3); if (Math.hypot(J.s.px - x, J.s.py - y) < r + 15) levei(d); }
  function skill(i, x, y) { falaEu = { t: agora(), x: HAB[J.cls === 'warrior' ? 'warrior' : 'archer'][i] }; manda({ t: 'z', z: i, x: Math.round(x), y: Math.round(y), d: Math.round(J.V.dmg) }); }
  function zonaDele(i, x, y, d) { // skill do oponente: nome, animacao e efeito iguais aos dele
    falaEle = { t: agora(), x: HAB[R.ele.c][i] || '' }; if (par.ator) par.ator.triggerAttack(() => { }, 'multiShot'); if (!i) { const g = R.ele.c === 'warrior'; J.anel(x, y, g ? 150 : 80, g ? '#ff8a50' : '#7dffb0', .45); J.faisca(x, y - 30, g ? '#ffb070' : '#a8ffd0', 22, 220); return; }
    const c = i === 2; J.zonas.push({ x, y, r: c ? 175 : 130, t: c ? 2.4 : 6, tipo: c ? 'rain' : 'trap', tick: c ? .5 : .6, d, de: 1 }); J.anel(x, y, c ? 200 : 150, c ? '#ffb347' : '#4ade80', .7);
  }

  // ------------------------------------------------------------ bot
  function bot(dt) {
    const b = R.b, s = J.s, dx = s.px - par.x, dy = s.py - par.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 6); b.vx += ((s.px - b.px) / dt - b.vx) * k; b.vy += ((s.py - b.py) / dt - b.vy) * k; b.px = s.px; b.py = s.py;
    b.cd -= dt; b.dcd -= dt; b.dash -= dt; b.foge -= dt; b.tl -= dt; for (let i = 0; i < 3; i++) b.sk[i] -= dt; if (b.tl <= 0) { b.lado *= Math.random() < .7 ? -1 : 1; b.tl = sorte(.45, 1.5); }
    // desvia de flecha vindo e sai das zonas
    for (const q of tiros) if (!q.de && !q.viu) { const ex = par.x - q.x, ey = par.y - q.y, fr = ex * Math.cos(q.g) + ey * Math.sin(q.g), la = -ex * Math.sin(q.g) + ey * Math.cos(q.g); if (fr > 0 && fr < 330 && Math.abs(la) < 60) { q.viu = 1; if (Math.random() < .3) { const l = la >= 0 ? 1 : -1; b.foge = .32; b.fx = -Math.sin(q.g) * l; b.fy = Math.cos(q.g) * l; if (b.dcd <= 0 && Math.random() < .35) { b.dash = .18; b.dcd = sorte(3, 5); } } } }
    let mx, my; const z = J.zonas.find(z => !z.de && Math.hypot(par.x - z.x, par.y - z.y) < z.r + 20); if (z) { if (z.viu === undefined) z.viu = sorte(.35, .9); z.viu -= dt; if (z.viu < 0) { mx = par.x - z.x || 1; my = par.y - z.y || 1; if (b.dcd <= 0 && z.tipo === 'rain') { b.dash = .18; b.dcd = sorte(3, 5); b.fx = mx / Math.hypot(mx, my); b.fy = my / Math.hypot(mx, my); b.foge = .2; } } }
    const vejo = ve(par.x, par.y, s.px, s.py), quer = b.hp / b.max < .35 ? 350 : 290; if (mx === undefined) { if (b.foge > 0) { mx = b.fx; my = b.fy; } else { const r = !vejo ? 1 : d > quer + 50 ? .9 : d < quer - 70 ? -.9 : 0; mx = dx / d * r - dy / d * b.lado * .85; my = dy / d * r + dx / d * b.lado * .85; } }
    const n = Math.hypot(mx, my) || 1, pres = J.zonas.some(z => !z.de && z.tipo === 'trap' && Math.hypot(par.x - z.x, par.y - z.y) < z.r) ? .5 : 1, v = (b.dash > 0 ? 1000 : 310 * pres) * dt, [x, y] = passa(par.x, par.y, par.x + mx / n * v, par.y + my / n * v); if (Math.hypot(x - par.x, y - par.y) < v * .3) { b.lado *= -1; b.foge = 0; } par.d.m = 1; par.d.x = par.x = x; par.d.y = par.y = y; b.g = Math.atan2(dx, dy); par.d.r = b.cd > -.05 && d < 430 ? b.g : Math.atan2(mx, my);
    if (J.morto || b.dash > 0) return; const lead = d / VEL_FLECHA * sorte(.35, 1.05), ax = s.px + b.vx * lead, ay = s.py + b.vy * lead, mira = Math.atan2(ay - par.y, ax - par.x) + sorte(-.1, .1), atira = (g, m, k) => tiros.push({ x: par.x, y: par.y, g, d: Math.round(crit(b.dmg * m)), k, de: 1, t: .55 });
    if (b.cd > 0) return;
    if (b.sk[2] <= 0 && d < 420) { b.sk[2] = CDS[2] + sorte(0, 4); b.cd = .7; zonaDele(2, s.px + b.vx * .35, s.py + b.vy * .35, b.dmg); }
    else if (b.sk[1] <= 0 && d < 320) { b.sk[1] = CDS[1] + sorte(0, 5); b.cd = .6; zonaDele(1, s.px + b.vx * .3, s.py + b.vy * .3, b.dmg); }
    else if (vejo && d < 410 && b.sk[0] <= 0) { b.sk[0] = CDS[0] + sorte(0, 2.5); b.cd = .6; falaEle = { t: agora(), x: '3 Flechas' }; for (const o of [-.2, 0, .2]) atira(mira + o, 1.5, 1); par.d.a++; }
    else if (vejo && d < 410) { b.cd = J.cdAtk() * sorte(1.15, 1.6); atira(mira, 1, 0); par.d.a++; }
  }

  // ------------------------------------------------------------ fim
  function morreu() { manda({ t: 'perdi' }); acaba(false); }
  function acaba(ganhei, motivo) {
    if (!R || R.fase === 'fim' || R.fase === 'vs') return; const r = R, luta = r.fase === 'luta'; r.fase = 'fim'; tiros = []; J.zonas = []; if (ganhei && par) par.hp = 0; J.treme = .5; if (luta && J.api.fimArena) J.api.fimArena(ganhei); grande(ganhei ? 'Vitória!' : 'Derrota', 0, 2300);
    setTimeout(() => { if (R !== r) return; const t = abreTela(), m = E('div', 'arres' + (ganhei ? '' : ' d')), bs = E('div', 'fjpe'); m.append(E('b', '', ganhei ? 'Vitória!' : 'Derrota'), E('span', '', motivo || (ganhei ? 'Você venceu ' : 'Você perdeu para ') + r.ele.n), E('span', '', 'Suas vitórias: ' + num(save().duelWins))); bs.append(bt('Voltar', () => sai()), bt('JOGAR DE NOVO', () => { sai(); entraFila(); }, 'ir')); m.append(bs); t.append(m); }, 2400);
  }

  // ------------------------------------------------------------ quadro
  function quadro(t, dt) {
    if (!R || !ren || !par) { if (J.s.map === 'forja') sai(); return; } const s = J.s, x = J.x, c = J.c, D = J.dpr, w = W3; tempo += dt; const luta = R.fase === 'luta';
    if (!luta && ult) [s.px, s.py] = ult; if (ult) { if (luta && J.zonas.some(z => z.de && z.tipo === 'trap' && Math.hypot(s.px - z.x, s.py - z.y) < z.r) && !(J.dash > 0)) { s.px = ult[0] + (s.px - ult[0]) * .5; s.py = ult[1] + (s.py - ult[1]) * .5; } [s.px, s.py] = passa(ult[0], ult[1], s.px, s.py); } ult = [s.px, s.py];
    const L = ren.domElement.clientWidth, A = ren.domElement.clientHeight; if (cam.userData.l !== L + 'x' + A) { cam.userData.l = L + 'x' + A; ren.setSize(L, A, false); cam.aspect = L / A; cam.updateProjectionMatrix(); } lento += dt; if (++quad === 50) { if (lento > 2 && ren.getPixelRatio() > 1) { ren.setPixelRatio(1); cam.userData.l = ''; } quad = lento = 0; }
    if (luta) {
      if (R.b) bot(dt); else { if (agora() - envP > 60) { envP = agora(); const o = { t: 'p', x: Math.round(s.px), y: Math.round(s.py), r: +J.dir.toFixed(2), m: J.dx || J.dy ? 1 : 0, a: J.atk, hp: +(J.V.hp / J.V.max).toFixed(3) }, k = JSON.stringify(o); if (k !== ultP || agora() - (R.up || 0) > 800) { ultP = k; R.up = agora(); manda(o); } } if ((R.sumiu && agora() - R.sumiu > 6000) || agora() - R.vistoEle > 12000) acaba(true, R.ele.n + ' perdeu a conexão.'); }
      if (R.fase === 'luta' && agora() - R.t0 > TEMPO * 1000) { const h = J.V.hp / J.V.max; manda({ t: 'tempo', hp: h }); acaba(h > par.hp, 'O tempo acabou. ' + (h > par.hp ? 'Você tinha mais vida.' : 'Seu oponente tinha mais vida.')); }
    }
    const at = J.ator, Xs = X3(s.px), Zs = Z3(s.py);
    if (at && at.mesh) { if (heroi !== at.mesh) { if (heroi) heroi.removeFromParent(); heroi = at.mesh; hPos = heroi.position.clone(); hEsc = heroi.scale.x; heroi.scale.setScalar(hEsc * 1.5); } if (heroi.parent !== w.cena) { w.cena.add(heroi); heroi.traverse(n => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } }); } const mv = luta && (!!(J.dx || J.dy) || J.dash > 0); heroi.position.set(Xs, J.morto ? .3 : .05, Zs); heroi.rotation.set(J.morto ? -1.45 : 0, J.dir, 0, 'YXZ'); at.update(dt, mv, false, mv ? 1 : 0); }
    { const k = Math.min(1, dt * 14), ox = par.x, oy = par.y; if (!R.b) { if (Math.hypot(par.d.x - par.x, par.d.y - par.y) > 280) { par.x = par.d.x; par.y = par.d.y; } par.x += (par.d.x - par.x) * k; par.y += (par.d.y - par.y) * k; } const an = luta && (R.b ? par.d.m : Math.hypot(par.x - ox, par.y - oy) > 40 * dt); if (par.ator === undefined) J.criaPeer(par); if (par.ator) { const me = par.ator.mesh, cai = par.hp <= 0 && R.fase === 'fim'; if (me.parent !== w.cena) { if (!me.userData.fj) { me.userData.fj = 1; me.scale.multiplyScalar(1.5); } w.cena.add(me); me.traverse(n => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } }); } J.ajusta(par.ator); if (par.a !== par.d.a) { par.a = par.d.a; if (par.a) par.ator.triggerAttack(() => { }, 'basic', 1.7); } me.position.set(X3(par.x), cai ? .3 : .05, Z3(par.y)); me.rotation.set(cai ? -1.45 : 0, +par.d.r || 0, 0, 'YXZ'); par.ator.update(dt, !!an, false, an ? 1 : 0); } }
    if (alvo) { alvo.x = par.x; alvo.y = par.y; alvo.hp = alvo.max = 1; if (luta && !J.mobs.includes(alvo)) J.mobs.push(alvo); }
    // flechas e zonas
    tiros = tiros.filter(q => { q.t -= dt; for (let n = 0; n < 4; n++) { q.x += Math.cos(q.g) * VEL_FLECHA * dt / 4; q.y += Math.sin(q.g) * VEL_FLECHA * dt / 4; if (!livre(q.x, q.y)) { J.faisca(q.x, q.y, '#e8dcc0', 5, 90, 2); return false; } if (q.de) { if (!q.esq && Math.hypot(q.x - s.px, q.y - s.py) < 32) { if (J.dash > 0) q.esq = 1; levei(q.esq ? 0 : q.d); return !!q.esq; } } else if (!q.esq && Math.hypot(q.x - par.x, q.y - par.y) < 32) { if (R.b) { if (R.b.dash > 0) q.esq = 1; acertei(q.d); return !!q.esq; } return false; } } return q.t > 0; });
    J.zonas = J.zonas.filter(z => { z.t -= dt; z.tick -= dt; if (z.tick <= 0) { const ch = z.tipo === 'rain'; z.tick = ch ? .4 : 1; const d = (z.d || J.V.dmg) * (ch ? .9 : .6); if (z.de) { if (Math.hypot(s.px - z.x, s.py - z.y) < z.r) levei(d); } else if (R.b && Math.hypot(par.x - z.x, par.y - z.y) < z.r) acertei(d); if (ch) J.treme = Math.max(J.treme, .1); } return z.t > 0; });
    w.chamas.forEach((f, i) => { const k = f.userData.e; f.scale.set(k * (1 + .1 * Math.sin(tempo * 9 + i)), k * (1 + .2 * Math.sin(tempo * 11 + i * 2.3)), k); f.rotation.y = tempo * 1.5 + i; }); if (w.plateia) w.plateia.position.y = Math.abs(Math.sin(tempo * 5)) * (R.fase === 'fim' ? .12 : .03);
    // camera acompanha voce e abre um pouco para o oponente caber
    const ox = X3(par.x), oz = Z3(par.y), mxx = Xs + (ox - Xs) * .3, mz = Zs + (oz - Zs) * .3, lg = 1 + Math.min(.35, Math.max(0, Math.hypot(ox - Xs, (oz - Zs) * 1.6) - 9) * .035), tr = J.treme > 0 ? (Math.random() - .5) * .25 : 0; J.treme -= dt; w.k = (w.k || 1) + (lg - (w.k || 1)) * Math.min(1, dt * 3); cam.position.set(mxx + tr, 15 * w.k, mz + 13 * w.k); cam.lookAt(mxx + tr, 1, mz); cam.updateMatrixWorld(); ren.render(w.cena, cam);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); J.vAnel(s.px, s.py, 30, '#5aa2ff', .9, 3); J.vAnel(par.x, par.y, 30, '#ff5a4a', .9, 3);
    for (const z of J.zonas) { if (z.de) J.vAnel(z.x, z.y, z.r + 4, '#ff3a2a', .9, 4); J.efZona(z, t); }
    x.globalCompositeOperation = 'lighter'; for (const q of tiros) { const a = P(q.x - Math.cos(q.g) * 70, q.y - Math.sin(q.g) * 70, 1.15), b = P(q.x, q.y, 1.15), cor = q.de ? '#ff8a5a' : q.k ? '#7dffb0' : '#ffe9a0'; J.vRaio(a, b, cor, 8 * D); J.vRaio(a, b, '#ffffff', 3 * D); J.vLuz(b.x, b.y, 17 * D, cor); } x.globalCompositeOperation = 'source-over'; J.efVoo(dt);
    { const q = P(par.x, par.y, 3.1), W = 62 * D; x.fillStyle = '#000c'; x.fillRect(q.x - W / 2, q.y, W, 7 * D); x.fillStyle = '#e23b3b'; x.fillRect(q.x - W / 2 + D, q.y + D, (W - 2 * D) * par.hp, 5 * D); J.vTexto(R.ele.n, par.x, par.y, 3.5, '#ffb3a8'); } for (const [f, a, b, cor] of [[falaEu, s.px, s.py, '#a8d0ff'], [falaEle, par.x, par.y, '#ffd54f']]) if (f && agora() - f.t < 1300) J.vTexto(f.x, a, b, 4.2, cor, 15);
    if (quad % 6 === 0 && hud) { hud.a.textContent = R.ele.n + ' · Nv ' + R.ele.l; hud.i.style.width = 100 * par.hp + '%'; const r = luta ? Math.max(0, TEMPO - (agora() - R.t0) / 1000) : TEMPO; hud.c.textContent = Math.floor(r / 60) + ':' + String(Math.floor(r % 60)).padStart(2, '0'); }
  }
  const MOD = { quadro, bate, morreu, P, toque, destino: () => null, skill, flecha, sai: () => { manda({ t: 'tchau' }); sai(); }, parado: () => !R || R.fase !== 'luta', pocao: 3000, _: () => ({ R, F, par, tiros }) };
  window.abrirArena = abrir; return MOD;
}
