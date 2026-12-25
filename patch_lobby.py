import re
g=open('game.js').read()
def troca(a,b):
    global g
    assert g.count(a)==1, 'Nao achei (nada foi alterado): '+a
    g=g.replace(a,b)
# ---- trava da Epica
troca("""onclick="setDungeonDifficulty('epic')">🔥 Épica (Torre+)</button>""",
      """onclick="setDungeonDifficulty('epic')">${save.dungeonNormalCleared?'🔥 Épica (Torre+)':'🔒 Épica'}</button>""")
troca("""onclick="setDungeonDifficulty('epic')">🔥 Épica</button>""",
      """onclick="setDungeonDifficulty('epic')">${save.dungeonNormalCleared?'🔥 Épica':'🔒 Épica'}</button>""")
troca("async function setDungeonDifficulty(diff){\n  if(!myDungeonRoom) return;",
"""async function setDungeonDifficulty(diff){
  if(diff === 'epic' && !save.dungeonNormalCleared){
    toast('🔒 Para liberar a Épica, vença os 20 pisos da Masmorra Normal.', '#fbbf24');
    return;
  }
  if(!myDungeonRoom){ myDungeonDifficulty = diff; renderDungeonLobby(); return; }""")
troca("const chests = state.dungeonChestsGranted || 0;",
      "if(victory && state.dungeonDiff !== 'epic'){ save.dungeonNormalCleared = true; persist(); }\n  const chests = state.dungeonChestsGranted || 0;")
troca("      myDungeonRoom = res.room;\n      startDungeonRoomPoll();\n      renderDungeonLobby();\n      toast(`🏰 Entrou",
"""      if(res.room.difficulty === 'epic' && !save.dungeonNormalCleared){
        myDungeonRoom = res.room;
        leaveDungeonRoom();
        toast('🔒 Sala Épica: vença antes os 20 pisos da Normal.', '#fbbf24');
        return;
      }
      myDungeonRoom = res.room;
      startDungeonRoomPoll();
      renderDungeonLobby();
      toast(`🏰 Entrou""")
# ---- XP no topo e maior, chat logo abaixo dos herois
L=g.split('\n')
def bloco(marca):
    i=next(n for n,l in enumerate(L) if marca in l); d=0; j=i
    while True:
        d+=L[j].count('<div')-L[j].count('</div>')
        if d==0: break
        j+=1
    b=L[i:j+1]; del L[i:j+1]; return b
def depois(marca, b, ini=0):
    i=next(n for n in range(ini,len(L)) if marca in L[n]); L[i+1:i+1]=b
def maior(b): return [re.sub(r'font-size:(10\.5|11)px', 'font-size:13.5px', l) for l in b]
ini=next(n for n,l in enumerate(L) if l.startswith('function renderDungeonLobby('))
xp=maior(bloco('background:rgba(30,41,59,0.9);border:1.5px solid ${isDungeonXpBoostActive()'))
depois('wrap.innerHTML = `', xp, ini)
xp2=maior(bloco('background:rgba(30,41,59,0.75);border:1px solid ${isDungeonXpBoostActive()'))
chat=[l.replace('height:64px','height:110px') for l in bloco('background:rgba(2,6,23,0.62);border:1px solid rgba(56,189,248,0.28)')]
depois('gap:8px">${slotsHtml}</div>', chat, ini)
grupo=next(n for n in range(ini,len(L)) if 'border:1.5px solid #38bdf8;border-radius:12px' in L[n])
L[grupo:grupo]=xp2
open('game.js','w').write('\n'.join(L))
h=open('index.html').read()
h=re.sub(r'(game\.js\?v=)(\d+)', lambda m:m[1]+str(int(m[2])+1), h)
open('index.html','w').write(h)
s=open('sw.js').read()
s=re.sub(r'(epicos-core-v)(\d+)', lambda m:m[1]+str(int(m[2])+1), s)
open('sw.js','w').write(s)
print('OK')
