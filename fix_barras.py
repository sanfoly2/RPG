p='game.js'
s=open(p,encoding='utf-8').read()
a="width:100vh;height:100vw;transform:translate(-50%,-50%) rotate(90deg);transform-origin:center center;pointer-events:none;z-index:18"
b="transform-origin:center center;pointer-events:none;z-index:18"
c="  const w = window.innerHeight, h = window.innerWidth;\n  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }\n  const ctx"
d="""  const girar = window.innerHeight > window.innerWidth;
  const w = girar ? window.innerHeight : window.innerWidth, h = girar ? window.innerWidth : window.innerHeight;
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.style.transform = 'translate(-50%,-50%)' + (girar ? ' rotate(90deg)' : '');
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ctx"""
assert s.count(a)==1 and s.count(c)==1, 'trecho nao encontrado, nada foi alterado'
open(p,'w',encoding='utf-8').write(s.replace(a,b).replace(c,d))
print('OK')
