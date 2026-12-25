/* Masmorra: 1-3 jogadores x boss, 20 pisos.
   dungeonBoss.start({
     THREE, scene,
     getPlayers: () => [{id:'me', x, z, alive:true}],   // 1 a 3
     damagePlayer: (id, dano) => {},
     onReward: (baus) => {},   // colocar baús na mochila
     onExit: () => {},
     myId: 'me', center: {x:0, z:0}
   });
   Ao acertar o boss: dungeonBoss.hit(dano)   Posição: dungeonBoss.bossPosition() */
(function () {
  const CFG = { pisos: 20, mult: 2, hp: 3000, dano: 80, defesa: 10, arena: 18, vel: 2.2 };
  let S = null;

  function start(o) {
    stop();
    S = { o, T: o.THREE, piso: 1, baus: 0, estado: 'espera', t: 0, cd: 2,
          ready: new Set(), zonas: [], boss: null, last: performance.now() };
    S.c = o.center || { x: 0, z: 0 };
    criarHUD();
    criarBoss();
    S.raf = requestAnimationFrame(loop);
  }

  const forca = () => Math.pow(CFG.mult, S.piso - 1);

  function criarBoss() {
    const T = S.T, g = new T.Group();
    const mat = new T.MeshStandardMaterial({ color: 0x3b1f4a, emissive: 0x220000 });
    const olho = new T.MeshBasicMaterial({ color: 0xff3300 });
    const add = (geo, m, x, y, z) => { const p = new T.Mesh(geo, m); p.position.set(x, y, z); g.add(p); return p; };
    add(new T.CylinderGeometry(0.8, 1.2, 2.4, 8), mat, 0, 1.2, 0);
    add(new T.SphereGeometry(0.7, 12, 10), mat, 0, 2.9, 0);
    add(new T.SphereGeometry(0.12, 6, 6), olho, -0.25, 3, 0.62);
    add(new T.SphereGeometry(0.12, 6, 6), olho, 0.25, 3, 0.62);
    add(new T.ConeGeometry(0.2, 0.9, 6), mat, -0.5, 3.6, 0);
    add(new T.ConeGeometry(0.2, 0.9, 6), mat, 0.5, 3.6, 0);
    g.position.set(S.c.x, 0, S.c.z - CFG.arena + 3); // nasce longe
    S.o.scene.add(g);
    S.boss = g;
    S.max = S.hp = CFG.hp * forca();
    S.def = CFG.defesa * forca();
  }

  function remover(m) {
    if (!m) return;
    S.o.scene.remove(m);
    m.traverse(x => { x.geometry && x.geometry.dispose(); x.material && x.material.dispose(); });
  }

  // ---------- áreas vermelhas ----------
  function malha(geo, x, z, op) {
    const m = new S.T.Mesh(geo, new S.T.MeshBasicMaterial({
      color: 0xff0000, transparent: true, opacity: op, side: S.T.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.06 + op * 0.02, z);
    S.o.scene.add(m);
    return m;
  }

  function circulo(x, z, r, tempo, dano) {
    const base = malha(new S.T.CircleGeometry(r, 32), x, z, 0.22);
    const fill = malha(new S.T.CircleGeometry(r, 32), x, z, 0.45);
    S.zonas.push({ base, fill, tempo, t: 0, dano,
      dentro: p => Math.hypot(p.x - x, p.z - z) <= r });
  }

  function anel(x, z, ri, re, tempo, dano) {
    const base = malha(new S.T.RingGeometry(ri, re, 48), x, z, 0.22);
    const fill = malha(new S.T.RingGeometry(ri, re, 48), x, z, 0.3);
    S.zonas.push({ base, fill, tempo, t: 0, dano, fixo: true,
      dentro: p => { const d = Math.hypot(p.x - x, p.z - z); return d >= ri && d <= re; } });
  }

  function linha(x, z, ang, comp, larg, tempo, dano) {
    const dx = Math.sin(ang), dz = Math.cos(ang);
    const cria = op => {
      const m = malha(new S.T.PlaneGeometry(larg, comp), x + dx * comp / 2, z + dz * comp / 2, op);
      m.rotation.z = ang;
      return m;
    };
    S.zonas.push({ base: cria(0.22), fill: cria(0.3), tempo, t: 0, dano, fixo: true,
      dentro: p => {
        const a = (p.x - x) * dx + (p.z - z) * dz;
        const l = Math.abs((p.x - x) * dz - (p.z - z) * dx);
        return a >= 0 && a <= comp && l <= larg / 2;
      } });
  }

  function skill(vivos) {
    const b = S.boss.position, d = CFG.dano * forca();
    const alvo = vivos[Math.floor(Math.random() * vivos.length)];
    const ang = Math.atan2(alvo.x - b.x, alvo.z - b.z);
    switch (Math.floor(Math.random() * 5)) {
      case 0: vivos.forEach(p => circulo(p.x, p.z, 2.5, 1.2, d)); break;       // meteoro
      case 1: circulo(b.x, b.z, 5.5, 1.5, d * 1.5); break;                     // pancada
      case 2: anel(b.x, b.z, 4, 14, 1.6, d * 1.3); break;                      // anel: chegue perto
      case 3: linha(b.x, b.z, ang, 24, 3, 1.1, d * 1.4); break;                // rajada
      default:                                                                 // chuva
        for (let i = 0; i < 9; i++)
          circulo(S.c.x + (Math.random() - 0.5) * CFG.arena * 1.6,
                  S.c.z + (Math.random() - 0.5) * CFG.arena * 1.6, 2, 1 + Math.random(), d);
    }
  }

  function limparZonas() {
    S.zonas.forEach(z => { remover(z.base); remover(z.fill); });
    S.zonas = [];
  }

  // ---------- fluxo ----------
  function ready(id) {
    if (!S || (S.estado !== 'espera' && S.estado !== 'venceu')) return;
    S.ready.add(id || S.o.myId || 'me');
    const todos = S.o.getPlayers();
    if (!todos.length || !todos.every(p => S.ready.has(p.id))) return;
    if (S.estado === 'venceu') { remover(S.boss); S.piso++; criarBoss(); }
    S.ready.clear();
    S.estado = 'contagem';
    S.t = 3;
  }

  function hit(dano) {
    if (!S || S.estado !== 'luta') return;
    S.hp -= Math.max(1, dano * dano / (dano + S.def));
    if (S.hp > 0) return;
    S.hp = 0;
    S.baus++;
    limparZonas();
    S.boss.visible = false;
    S.estado = S.piso >= CFG.pisos ? 'fim' : 'venceu';
  }

  function loop(agora) {
    if (!S) return;
    const dt = Math.min(0.05, (agora - S.last) / 1000);
    S.last = agora;
    const vivos = S.o.getPlayers().filter(p => p.alive !== false);

    if (S.estado === 'contagem' && (S.t -= dt) <= 0) { S.estado = 'luta'; S.cd = 2; }

    if (S.estado === 'luta') {
      if (!vivos.length) { S.estado = 'fim'; limparZonas(); }
      else {
        const b = S.boss.position;
        const perto = vivos.reduce((a, p) =>
          Math.hypot(p.x - b.x, p.z - b.z) < Math.hypot(a.x - b.x, a.z - b.z) ? p : a);
        const dx = perto.x - b.x, dz = perto.z - b.z, dist = Math.hypot(dx, dz);
        S.boss.rotation.y = Math.atan2(dx, dz);
        if (dist > 3 && !S.zonas.length) {
          b.x += dx / dist * CFG.vel * dt;
          b.z += dz / dist * CFG.vel * dt;
        }
        if ((S.cd -= dt) <= 0) { skill(vivos); S.cd = 3; }
        for (let i = S.zonas.length - 1; i >= 0; i--) {
          const z = S.zonas[i];
          z.t += dt;
          const k = Math.min(1, z.t / z.tempo);
          if (z.fixo) z.fill.material.opacity = 0.6 * k;
          else z.fill.scale.set(k, k, 1);
          if (k >= 1) {
            vivos.filter(z.dentro).forEach(p => S.o.damagePlayer(p.id, Math.round(z.dano)));
            remover(z.base); remover(z.fill);
            S.zonas.splice(i, 1);
          }
        }
      }
    }
    desenharHUD();
    S.raf = requestAnimationFrame(loop);
  }

  // ---------- HUD ----------
  function criarHUD() {
    const h = document.createElement('div');
    h.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:9999;' +
      'width:min(92vw,360px);text-align:center;color:#fff;font:bold 14px sans-serif;text-shadow:0 1px 3px #000';
    h.innerHTML = '<div></div><div style="height:12px;background:#300;border:1px solid #c9a44c;margin:4px 0">' +
      '<div style="height:100%;background:#d22"></div></div>' +
      '<button>PRONTO</button> <button>SAIR</button>';
    document.body.appendChild(h);
    const [pronto, sair] = h.querySelectorAll('button');
    [pronto, sair].forEach(b => b.style.cssText =
      'padding:8px 18px;background:#2a1a0a;color:#ffd700;border:2px solid #c9a44c;border-radius:8px;font-weight:bold');
    pronto.onclick = () => ready();
    sair.onclick = () => sairDaSala();
    S.hud = { h, txt: h.children[0], barra: h.children[1].firstChild, pronto };
  }

  function desenharHUD() {
    const msg = { espera: 'Toque em PRONTO', contagem: 'Começa em ' + Math.ceil(S.t),
      luta: 'Desvie do vermelho!', venceu: 'Boss derrotado! PRONTO para o próximo',
      fim: 'Fim da masmorra, toque em SAIR' }[S.estado];
    S.hud.txt.textContent = `Piso ${S.piso}/${CFG.pisos} · Baús: ${S.baus} · ${msg}`;
    S.hud.barra.style.width = (100 * S.hp / S.max) + '%';
    S.hud.pronto.style.display = (S.estado === 'espera' || S.estado === 'venceu') ? '' : 'none';
  }

  function sairDaSala() {
    if (!S) return;
    const { o, baus } = S;
    stop();
    if (baus && o.onReward) o.onReward(baus);
    if (o.onExit) o.onExit();
  }

  function stop() {
    if (!S) return;
    cancelAnimationFrame(S.raf);
    limparZonas();
    remover(S.boss);
    S.hud.h.remove();
    S = null;
  }

  window.dungeonBoss = {
    start, stop, ready, hit, sair: sairDaSala, CFG,
    bossPosition: () => S && S.estado === 'luta' ? S.boss.position : null
  };
})();
