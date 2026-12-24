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
