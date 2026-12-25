import re
g=open('game.js').read()
def troca(a,b):
    global g
    assert g.count(a)==1, 'Nao achei (nada foi alterado): '+a
    g=g.replace(a,b)
# boss nasce longe e demora para usar a 1a skill
troca("const boss = createEnemy('boss', 260, 0, Math.max(25, wave * 12));",
      "const longe = clampToMap(560, 0, 46);\n  const boss = createEnemy('boss', longe.x, longe.y, Math.max(25, wave * 12));")
troca("boss.skillCd = diff === 'epic' ? 1.35 : 2.1;", "boss.skillCd = 5;")
# 2 skills novas, so na masmorra
troca("e.skillIdx = ((e.skillIdx || 0) + 1) % 3;",
"""e.skillIdx = ((e.skillIdx || 0) + 1) % (e.isDungeonBoss ? 5 : 3);
      if(e.skillIdx >= 3){
        const chuva = e.skillIdx === 3;
        for(let i = 0; i < 8; i++){
          const a = i * Math.PI / 4;
          const x = chuva ? target.x + rand(-260,260) : e.x + Math.cos(a) * 170;
          const y = chuva ? target.y + rand(-260,260) : e.y + Math.sin(a) * 170;
          state.fx.push({ type:'towerBlastWarn', x, y, radius: chuva ? 80 : 75, life:1.3, maxLife:1.3, dmg:e.dmg * 1.2, towerFloor:e.towerFloor || 1, hit:false });
        }
        floatText(e.x, e.y - 55, chuva ? '☄️ CHUVA DE METEOROS!' : '⭕ ANEL SOMBRIO!', '#ff5252');
        return;
      }""")
open('game.js','w').write(g)
h=open('index.html').read()
h=re.sub(r'(game\.js\?v=)(\d+)', lambda m:m[1]+str(int(m[2])+1), h)
h=re.sub(r'[ \t]*<script src="dungeonBoss\.js[^"]*"></script>\n?','',h)
open('index.html','w').write(h)
s=open('sw.js').read()
s=re.sub(r'(epicos-core-v)(\d+)', lambda m:m[1]+str(int(m[2])+1), s)
open('sw.js','w').write(s)
print('OK')
