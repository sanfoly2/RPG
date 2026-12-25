import re,time
def ler(p): return open(p,encoding='utf-8').read()
g,m,i,w=ler('game.js'),ler('modasWings3D.js'),ler('index.html'),ler('sw.js')
if '_virar' not in m:
    A="const w=new THREE.Group();const _cl=t.clone(true);_cl.traverse(o=>{if(o.isMesh||o.isSkinnedMesh)o._isNewBow=true;});"
    assert m.count(A)==1,'trecho do arco não encontrado'
    m=m.replace(A,A+"const _virar=/^arco_(fenix|cristal|abismo|solar|dragao)$/.test(ak);if(_virar)_cl.rotation.y=Math.PI;")
    print('arco girado')
else: print('giro já aplicado')
def nova(x):
    l=re.sub(r'price:\d+','price:3500',x[0])
    return re.sub(r'statBonus:\{[^}]*\}','statBonus:{dmg:7000, hp:18000, def:1700, atkSpd:0.35}',l)
g,n=re.subn(r'^[ \t]*(?:arco|espada)_(?:fenix|cristal|abismo|solar|dragao):[ \t]*\{cls:.*$',nova,g,flags=re.M)
assert n==10,'esperava 10 armas, achei %d'%n
v=time.strftime('%Y%m%d%H%M')
i,a=re.subn(r'(\./game\.js\?v=)\d+',lambda x:x[1]+v,i)
i,b=re.subn(r'(modasWings3D\.js\?v=)\d+',lambda x:x[1]+v,i)
w,c=re.subn(r'epicos-core-v(\d+)',lambda x:'epicos-core-v%d'%(int(x[1])+1),w)
assert a and b and c,'versão não encontrada'
for p,s in (('game.js',g),('modasWings3D.js',m),('index.html',i),('sw.js',w)): open(p,'w',encoding='utf-8').write(s)
print('OK')
