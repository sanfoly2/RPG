(function(){
  const BOT_POOL = [
    { id: 'BOT-1001', name: 'KaelBR',      cls: 'archer'  },
    { id: 'BOT-1002', name: 'Luna_Arrow',  cls: 'archer'  },
    { id: 'BOT-1003', name: 'Drakon',      cls: 'warrior' },
    { id: 'BOT-1004', name: 'NyxShadow',   cls: 'mage'    },
    { id: 'BOT-1005', name: 'Zorak',       cls: 'warrior' },
    { id: 'BOT-1006', name: 'Valkyria',    cls: 'archer'  },
    { id: 'BOT-1007', name: 'RyuSombra',   cls: 'mage'    },
    { id: 'BOT-1008', name: 'AylaElf',     cls: 'archer'  },
    { id: 'BOT-1009', name: 'Thorgar',     cls: 'warrior' },
    { id: 'BOT-1010', name: 'SirenX',      cls: 'mage'    },
    { id: 'BOT-1011', name: 'LoboCinza',   cls: 'warrior' },
    { id: 'BOT-1012', name: 'Mikael_07',   cls: 'archer'  }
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
    const factor = 0.95 + Math.random() * 0.10;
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
