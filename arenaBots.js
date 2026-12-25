(function(){
  const BOT_POOL = [
    { id: 'BOT-1001', name: 'KaelBR',      cls: 'archer'  },
    { id: 'BOT-1002', name: 'Luna_Arrow',  cls: 'archer'  },
    { id: 'BOT-1003', name: 'Drakon',      cls: 'archer' },
    { id: 'BOT-1004', name: 'NyxShadow',   cls: 'archer'    },
    { id: 'BOT-1005', name: 'Zorak',       cls: 'archer' },
    { id: 'BOT-1006', name: 'Valkyria',    cls: 'archer'  },
    { id: 'BOT-1007', name: 'RyuSombra',   cls: 'archer'    },
    { id: 'BOT-1008', name: 'AylaElf',     cls: 'archer'  },
    { id: 'BOT-1009', name: 'Thorgar',     cls: 'archer' },
    { id: 'BOT-1010', name: 'SirenX',      cls: 'archer'    },
    { id: 'BOT-1011', name: 'LoboCinza',   cls: 'archer' },
    { id: 'BOT-1012', name: 'Mikael_07',   cls: 'archer'  },
        { id: 'BOT-1013', name: 'ShadowBR',    cls: 'archer' },
        { id: 'BOT-1014', name: 'Kira_Elf',    cls: 'archer'  },
        { id: 'BOT-1015', name: 'BrenoPVP',    cls: 'archer' },
        { id: 'BOT-1016', name: 'Mirela_X',    cls: 'archer'  },
        { id: 'BOT-1017', name: 'Tormenta',    cls: 'archer' },
        { id: 'BOT-1018', name: 'YukiArrow',   cls: 'archer'  },
  ];

  function getPlayerPower(){
    try {
      if (window.state && window.state.player && typeof window.state.player.power === 'number' && window.state.player.power > 0) {
        return Math.round(window.state.player.power);
      }
      if (typeof window.getPlayerPower === 'function') return Math.round(window.getPlayerPower());
    } catch (e) {}
    return 10000;
  }

  function getPlayerLevel(){
    try {
      if (window.state && window.state.player && window.state.player.level) return window.state.player.level;
      if (window.save && window.save.level) return window.save.level;
    } catch (e) {}
    return 1;
  }

  // Espelha o poder do jogador com variacao justa de +-5%
  function mirrorPower(basePower){
    const p = (typeof basePower === 'number' && basePower > 0) ? basePower : getPlayerPower();
    const factor = ((window._arenaWinStreak || 0) > 0 ? 1.50 : (1.00 + Math.random() * 0.20));
    return Math.max(100, Math.round(p * factor));
  }

  function pickBots(count, basePower, excludeIds){
    const used = new Set(excludeIds || []);
    const avail = BOT_POOL.filter(b => !used.has(b.id));
    // Embaralha
    for (let i = avail.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [avail[i], avail[j]] = [avail[j], avail[i]];
    }
    const lvl = getPlayerLevel();
    return avail.slice(0, count).map(b => ({
      id: b.id,
      name: b.name,
      cls: b.cls,
      isBot: true,
      level: Math.max(1, lvl + Math.floor(Math.random() * 3) - 1),
      power: mirrorPower(basePower)
    }));
  }

  window.arenaBots = {
    pool: BOT_POOL,
    mirrorPower,
    pickBots,
    getBotFor1v1(basePower){
      return pickBots(1, basePower)[0];
    },
    getBotsFor3v3(basePower, count = 5){
      return pickBots(count, basePower);
    }
  };
  console.log('arenaBots pronto: ' + BOT_POOL.length + ' bots com ID e poder espelhado!');
})();

// === IA de Movimento em Tempo Real (Estilo Mobile Legends) ===
(function(){
  if (!window.arenaBots) return;

  window.arenaBots.updateBotAI = function(bot, target, dt){
    if (!bot || !target || bot.hp <= 0) return { vx: 0, vy: 0, shouldAttack: false };
    const dx = target.x - bot.x;
    const dy = target.y - bot.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist, ny = dy / dist;

    // Alterna direcao do strafe a cada ~1.4s pra desviar de tiros
    bot._strafeTimer = (bot._strafeTimer || 0) - dt;
    if (bot._strafeTimer <= 0) {
      bot._strafeDir = (Math.random() < 0.5 ? -1 : 1);
      bot._strafeTimer = 1.1 + Math.random() * 0.9;
    }
    const sx = -ny * (bot._strafeDir || 1);
    const sy =  nx * (bot._strafeDir || 1);

    const hpPct = bot.maxHp ? (bot.hp / bot.maxHp) : 1;
    const isMelee = (bot.cls === 'warrior');
    const idealMin = isMelee ? 45  : 190;
    const idealMax = isMelee ? 85  : 330;
    const speed = bot.moveSpeed || (isMelee ? 210 : 195);

    let mx = 0, my = 0;
    if (hpPct < 0.28) {
      // Recua em zigue-zague quando HP ta baixo
      mx = -nx * 0.85 + sx * 0.5;
      my = -ny * 0.85 + sy * 0.5;
    } else if (dist > idealMax) {
      // Aproxima com leve strafe (nunca linha reta robo)
      mx = nx * 0.88 + sx * 0.32;
      my = ny * 0.88 + sy * 0.32;
    } else if (dist < idealMin) {
      // Kiting: recua mantendo distancia e atirando
      mx = -nx * 0.78 + sx * 0.55;
      my = -ny * 0.78 + sy * 0.55;
    } else {
      // Faixa ideal: strafa em volta do alvo desviando
      mx = sx;
      my = sy;
    }

    const mLen = Math.hypot(mx, my) || 1;
    const vx = (mx / mLen) * speed;
    const vy = (my / mLen) * speed;
    bot.x += vx * dt;
    bot.y += vy * dt;
    bot.facing = Math.atan2(dy, dx);

    return {
      vx,
      vy,
      dist,
      shouldAttack: dist <= (isMelee ? 105 : 420)
    };
  };

  console.log('arenaBots IA Mobile Legends carregada!');
})();

/* __AUTO_BOT_MATCHMAKING_HOOK__ */
(function(){
    if (window.__arenaBotHookInstalled) return;
    window.__arenaBotHookInstalled = true;

    const FALLBACK_NAMES = [
        { id: 'BOT-1001', name: 'KaelBR',      cls: 'archer'  },
        { id: 'BOT-1002', name: 'Luna_Arrow',  cls: 'archer'  },
        { id: 'BOT-1003', name: 'Drakon',      cls: 'archer' },
        { id: 'BOT-1004', name: 'NyxShadow',   cls: 'archer'    },
        { id: 'BOT-1005', name: 'Zorak',       cls: 'archer' },
        { id: 'BOT-1006', name: 'Valkyria',    cls: 'archer'  },
        { id: 'BOT-1007', name: 'RyuSombra',   cls: 'archer'    },
        { id: 'BOT-1008', name: 'AylaElf',     cls: 'archer'  },
        { id: 'BOT-1009', name: 'Thorgar',     cls: 'archer' },
        { id: 'BOT-1010', name: 'SirenX',      cls: 'archer'    },
        { id: 'BOT-1011', name: 'LoboCinza',   cls: 'archer' },
        { id: 'BOT-1012', name: 'Mikael_07',   cls: 'archer'  },
        { id: 'BOT-1013', name: 'ShadowBR',    cls: 'archer' },
        { id: 'BOT-1014', name: 'Kira_Elf',    cls: 'archer'  },
        { id: 'BOT-1015', name: 'BrenoPVP',    cls: 'archer' },
        { id: 'BOT-1016', name: 'Mirela_X',    cls: 'archer'  },
        { id: 'BOT-1017', name: 'Tormenta',    cls: 'archer' },
        { id: 'BOT-1018', name: 'YukiArrow',   cls: 'archer'  },
    ];

    function pickFallback(count, basePower, excludeIds){
        const used = new Set(excludeIds || []);
        let lastIds = [];
        try { lastIds = JSON.parse(localStorage.getItem('epicos_last_bots') || '[]'); } catch(e){}
        const avoid = new Set([...(excludeIds || []), ...lastIds]);
        let pool = FALLBACK_NAMES.filter(b => !avoid.has(b.id));
        if (pool.length < count) pool = FALLBACK_NAMES.filter(b => !used.has(b.id));
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        const lvl = (window.save && window.save.level) || (window.state && window.state.player && window.state.player.level) || 1;
        const p = (typeof basePower === 'number' && basePower > 0) ? basePower : 10000;
        const picked = pool.slice(0, count);
        try { localStorage.setItem('epicos_last_bots', JSON.stringify(picked.map(x => x.id))); } catch(e){}
        return picked.map(b => ({
            id: b.id,
            name: b.name,
            cls: b.cls,
            level: Math.max(1, lvl + Math.floor(Math.random() * 3) - 1),
            power: Math.max(100, Math.round(p * (((window._arenaWinStreak || 0) > 0 ? 1.50 : (1.00 + Math.random() * 0.20)))))
        }));
    }

    function launchWithBots(is1v1){
        try {
            const fnLaunch = window.launchArena3v3Match || (typeof launchArena3v3Match === 'function' ? launchArena3v3Match : null);
            if (!fnLaunch) {
                console.error('[arenaBots] launchArena3v3Match nao encontrada');
                return;
            }
            const me = (typeof window.getMyOnlineProfile === 'function')
                ? window.getMyOnlineProfile()
                : {
                    id: 'PLAYER',
                    name: (window.save && window.save.name) || 'San',
                    cls: (window.save && window.save.cls) || 'archer',
                    level: (window.save && window.save.level) || 1,
                    power: (window.state && window.state.player && window.state.player.power) || 10000
                };
            const basePower = me.power || 10000;
            const pick = (window.arenaBots && typeof window.arenaBots.pickBots === 'function')
                ? window.arenaBots.pickBots
                : pickFallback;

            if (typeof window.arenaRoomPollTimer !== 'undefined' && window.arenaRoomPollTimer) {
                clearInterval(window.arenaRoomPollTimer);
                window.arenaRoomPollTimer = null;
            }

            const allies = is1v1 ? [] : pick(2, basePower, [me.id]);
            const reds = pick(is1v1 ? 1 : 3, basePower, [me.id].concat(allies.map(b => b.id)));

            fnLaunch({
                blueTeam: [me].concat(allies),
                redTeam: reds
            }, false);
        } catch(err){
            console.error('[arenaBots] erro ao iniciar partida:', err);
        }
    }

    window.__launchArenaWithBots = launchWithBots;

    let pendingTimer = null;
    document.addEventListener('click', function(ev){
        const el = ev.target && ev.target.closest ? ev.target.closest('button, [role="button"], .btn') : null;
        if (!el) return;
        const txt = (el.textContent || '').toUpperCase().replace(/\s+/g, ' ');
        if (txt.includes('CANCELAR')) {
            if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
            return;
        }
        const is1v1 = txt.includes('PAREAR 1X1') || txt.includes('PAREAR 1V1');
        const is3v3 = txt.includes('PAREAR 3X3') || txt.includes('PAREAR 3V3');
        if (!is1v1 && !is3v3) return;
        if (!is1v1 || !window.IA_1X1) return; // IA do 1x1 desligada; para religar: window.IA_1X1 = true
        if (pendingTimer) clearTimeout(pendingTimer);
        pendingTimer = setTimeout(function(){
            pendingTimer = null;
            if (typeof window.state !== 'undefined' && window.state && window.state.gameStarted && window.state.mode === 'brawl') return;
            launchWithBots(is1v1);
        }, 2000);
    }, true);
})();

