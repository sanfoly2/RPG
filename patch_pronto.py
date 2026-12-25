import re
def abre(n): return open(n).read()
def troca(t,a,b):
    assert t.count(a)==1, 'Nao achei (nada foi alterado): '+a
    return t.replace(a,b)
s=abre('server.js'); g=abre('game.js')
# ---- servidor
s=troca(s,"dmg > 0 && clientWave === room.wave) {","dmg > 0 && !room.waiting && clientWave === room.wave) {")
s=troca(s,"room.wave += 1;","room.wave += 1;\n        room.waiting = true;\n        room.nextReady = [];")
s=troca(s,"room.chestsEarned = 0;\n  room.finished = false;","room.chestsEarned = 0;\n  room.waiting = false;\n  room.finished = false;")
s=troca(s,"if (!room.finished && room.members.length > 0) {",
"""const vivos = room.members.filter(m => !room.deadIds.includes(m.id) && room.states[m.id] && Date.now() - room.states[m.id].ts < 10000);
  if (room.waiting) {
    if (b.nextReady && clientWave === room.wave && !room.nextReady.includes(playerId)) room.nextReady.push(playerId);
    if (vivos.length && vivos.every(m => room.nextReady.includes(m.id))) room.waiting = false;
  }

  if (!room.finished && room.members.length > 0) {""")
s=troca(s,"wave: room.wave,","wave: room.wave,\n    waiting: !!room.waiting,\n    readyCount: vivos.filter(m => (room.nextReady || []).includes(m.id)).length,\n    readyTotal: vivos.length,")
# ---- jogo
g=troca(g,"bossState: bossPayload,","nextReady: state.dungeonNextReady === state.dungeonWave,\n      bossState: bossPayload,")
g=troca(g,"const srvWave = Number(res.wave || 1);","state.dungeonWaiting = !!res.waiting;\n    showDungeonReady(res);\n    const srvWave = Number(res.wave || 1);")
g=troca(g,"if(e.isDungeonBoss && !state.dungeonIsLeader && e._remoteBossState){","if(e.isDungeonBoss && state.dungeonWaiting) return;\n    if(e.isDungeonBoss && !state.dungeonIsLeader && e._remoteBossState){")
g=troca(g,"const st = getDungeonBossStats(diff, wave);","state.fx = (state.fx || []).filter(f => !String(f.type).startsWith('tower'));\n  const st = getDungeonBossStats(diff, wave);")
g=troca(g,"function stopDungeonTimers(){","function stopDungeonTimers(){\n  document.getElementById('dungeonNextBtn')?.remove();\n  state.dungeonWaiting = false;\n  state.dungeonNextReady = 0;")
g=troca(g,"function flushDungeonSync(){",
"""function showDungeonReady(res){
  let btn = document.getElementById('dungeonNextBtn');
  if(!res.waiting || state.player.hp <= 0){ btn?.remove(); return; }
  if(!btn){
    btn = document.createElement('button');
    btn.id = 'dungeonNextBtn';
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.style.cssText = 'position:fixed;left:50%;top:32%;transform:translateX(-50%);z-index:9999;width:auto;padding:12px 22px';
    btn.onpointerdown = () => { state.dungeonNextReady = state.dungeonWave; };
    document.body.appendChild(btn);
  }
  const eu = state.dungeonNextReady === Number(res.wave);
  btn.textContent = `${eu ? '✅ AGUARDANDO' : '⚔️ PRONTO'} • ONDA ${res.wave} (${res.readyCount}/${res.readyTotal})`;
}

function flushDungeonSync(){""")
open('server.js','w').write(s); open('game.js','w').write(g)
h=abre('index.html')
h=re.sub(r'(game\.js\?v=)(\d+)', lambda m:m[1]+str(int(m[2])+1), h)
open('index.html','w').write(h)
w=abre('sw.js')
w=re.sub(r'(epicos-core-v)(\d+)', lambda m:m[1]+str(int(m[2])+1), w)
open('sw.js','w').write(w)
print('OK')
