// Mundo Aberto (mapa do mundo4 + personagem 3D do jogo)
(function(){
'use strict';
let root,ativo=false,api,ator,cls='archer',ren,cena,cam,dir=0,dash=0,cd=0,cdS=0,cdD=0,ant=0,fx=[],moedas=[],aviso='',at=0,retomar;
function fechar(){ativo=false;root.style.display='none';document.body.classList.remove('mn-on')}
function criarHeroi(){
 ator=null;api=window.EPICOS_WORLD_API;if(!api||!api.THREE)return;
 try{const T=api.THREE;
  if(!ren){ren=new T.WebGLRenderer({alpha:true,antialias:true});ren.debug.checkShaderErrors=false;ren.setSize(320,320,false);
   cam=new T.OrthographicCamera(-1.9,1.9,1.9,-1.9,.1,50);cam.position.set(0,5,6);cam.lookAt(0,1,0)}
  cena=new T.Scene();cena.add(new T.HemisphereLight(0xffffff,0x556044,2.2));const l=new T.DirectionalLight(0xfff0d0,1.6);l.position.set(3,8,6);cena.add(l);
  ator=api.createArcher({characterClass:cls});cena.add(ator.mesh);
  try{api.vestir(ator)}catch(e){console.warn(e)}
 }catch(e){console.warn(e);ator=null}
}
const img=n=>'<img src="./assets/mundo/'+n+'.png" draggable="false">';
function iniciar(){

const $=i=>document.getElementById('mw_'+i),c=$('c'),x=c.getContext('2d');
const W=2200,H=1600,CX=W/2,CY=H/2;
const M={
 vila:{n:'Vila Aurora',g:'#34482a',ex:{E:'floresta'},tr:60},
 floresta:{n:'Floresta Sombria',g:'#243520',ex:{W:'vila',N:'caverna',S:'pantano',E:'ruinas'},mob:'aranha',tr:150},
 caverna:{n:'Caverna Fria',g:'#2a2c33',ex:{S:'floresta'},mob:'morcego',tr:0},
 pantano:{n:'Pântano Podre',g:'#2c3624',ex:{N:'floresta'},mob:'sapo',tr:70},
 forja:{n:'Forja Esquecida',g:'#140e16',ex:{},mob:'aranha',tr:0},
 ruinas:{n:'Ruínas de Épica',g:'#3d382e',ex:{W:'floresta'},mob:'esqueleto',tr:25}};
const Q=[
// Capítulo 1: O cristal partido
['talk','anciao','Fale com o Ancião Toren','O Cristal de Épica se partiu em sete, e Lia, irmã da Mira, sumiu na mesma noite. Vá à loja.'],
['talk','mira','Fale com Mira na loja','Minha irmã saiu pelo leste atrás de uma luz. Por favor, encontre a Lia!'],
['aranha',5,'Abra caminho na Floresta','Há um lenço da Lia preso nas teias. Mostre ao Capitão Bram.'],
['talk','bram','Leve o lenço ao Capitão Bram','Aranhas não sequestram ninguém. Alguém as comanda. Quebre o ninho.'],
['chefe',1,'Mate a Rainha Aranha na Floresta','No ninho brilha o primeiro fragmento, e um bilhete assinado: Vorgan.'],
['talk','anciao','Conte ao Ancião sobre Vorgan','Vorgan foi meu aprendiz. Levaram a Lia para a Caverna Fria, ao norte da floresta.'],
// Capítulo 2: Vozes na caverna
['morcego',8,'Entre na Caverna Fria','Você encontra o diário da Lia. Ela ouve o cristal cantar.'],
['talk','mira','Leve o diário à Mira','Ela ouvia vozes desde criança... Leve antídoto, mas preciso de veneno fresco.'],
['aranha',8,'Colete veneno de aranha','Antídoto pronto. Bram quer falar com você.'],
['talk','bram','Fale com o Capitão Bram','Um soldado meu não voltou da caverna. Limpe o fundo dela.'],
['morcego',12,'Resgate o soldado Davi','Davi está vivo! Ele viu Lia ser levada para o Pântano.'],
['talk','anciao','Volte ao Ancião','Só quem ouve o cristal pode juntar os fragmentos. Vorgan precisa da Lia.'],
// Capítulo 3: O pântano
['sapo',8,'Atravesse o Pântano Podre','Uma cabana queimada. No chão, o segundo fragmento.'],
['talk','mira','Mostre o fragmento à Mira','O símbolo é da nossa mãe. Ela era guardiã do cristal.'],
['morcego',10,'Busque cristais de luz','Com a lanterna de cristal você verá através da névoa.'],
['sapo',10,'Siga a trilha na névoa','Pegadas de Lia e de mortos caminhando juntos.'],
['talk','bram','Avise o Capitão Bram','Mortos andando? Precisamos saber quem os chefia no pântano.'],
['sapo',15,'Derrote a ninhada do Pântano','Com o coração da ninhada, a ponte das Ruínas aparece.'],
['talk','anciao','Prepare-se com o Ancião','Nas Ruínas de Épica tudo começou. Só entre quando estiver forte.'],
// Capítulo 4: As ruínas
['esqueleto',10,'Invada as Ruínas','Uma estátua guarda o terceiro fragmento, com o rosto do Ancião.'],
['talk','anciao','Confronte o Ancião','É verdade. Fui eu que ensinei Vorgan a erguer os mortos.'],
['talk','mira','Conte a verdade à Mira','Então ele vai consertar o erro dele. E nós vamos buscar a Lia.'],
['esqueleto',15,'Quebre a guarda de Vorgan','Você vê Lia! Vorgan foge com ela e deixa o quarto fragmento.'],
['talk','bram','Reúna a guarda','Meus homens seguram a vila. Recupere os fragmentos restantes.'],
['esqueleto',20,'Vença o general morto','O general cai e entrega o quinto fragmento.'],
// Capítulo 5: O sétimo fragmento
['aranha',20,'A rainha quer vingança','Na seda da rainha está o sexto fragmento.'],
['talk','mira','Fale com Mira','O sétimo nunca se perdeu. Ele está na voz da Lia.'],
['morcego',20,'Silencie os vigias da caverna','Sem vigias, Vorgan não verá você chegar.'],
['sapo',20,'Purifique o Pântano','A névoa some e o caminho final se abre.'],
['talk','anciao','Receba a bênção do Ancião','Leve meu cajado. Termine o que comecei.'],
['esqueleto',30,'Salve Lia nas Ruínas','Lia canta, o cristal se une e os mortos caem. Vorgan escapa por um portal...'],
['talk','mira','Leve Lia para casa','Obrigada, herói! Fim da primeira saga.']];
Q.push(
['talk','anciao','O portal ainda respira','O portal de Vorgan não fechou. Enquanto respirar, os mortos voltam.'],
['esqueleto',15,'Cerque o portal','Entre os ossos há uma chave de pedra com o nome da mãe de Lia.'],
['talk','mira','Mostre a chave à Mira','Mamãe selou esse portal. Deixou três selos: caverna, pântano e floresta.'],
['morcego',18,'Primeiro selo: a Caverna','O selo acorda. Uma voz diz que o preço ainda não foi pago.'],
['talk','bram','Relate ao Capitão Bram','Que preço? Minha guarda achou rastros novos no pântano.'],
['sapo',18,'Segundo selo: o Pântano','No selo há o desenho de um homem ajoelhado: o Ancião.'],
['talk','anciao','Pergunte ao Ancião','A mãe de Lia fechou o portal no meu lugar. Eu fugi e nunca contei.'],
['aranha',25,'Terceiro selo: a Floresta','Os três selos brilham, mas falta a chama de um guardião.'],
['talk','mira','Conte à Mira','Ele deixou minha mãe sozinha... Mas Lia precisa de nós. Vá.'],
['morcego',22,'Recupere a chama antiga','Os morcegos guardavam a lanterna da guardiã.'],
['talk','bram','Arme a vila','Vorgan vem esta noite. Segure a estrada.'],
['sapo',22,'Segure a estrada','A primeira onda caiu.'],
['aranha',30,'Proteja a floresta','As teias barram o exército por mais uma hora.'],
['talk','anciao','A última lição','Desta vez eu vou com você até o portal.'],
['esqueleto',25,'Abra caminho até o portal','Vorgan aparece, mais morto do que vivo.'],
['talk','mira','Antes da batalha final','Volte. Nós duas esperamos você.'],
['esqueleto',35,'Enfrente o exército de Vorgan','O Ancião fecha o portal por dentro e paga sua dívida. Vorgan cai.'],
['talk','mira','Volte para casa','A Vila Aurora está salva. Além das montanhas, outro cristal começou a cantar...']);
Q.forEach(q=>{if(q[0]!='talk'&&q[0]!='chefe')q[1]*=3});
Q.splice(19,0,['sapo',45,'Limpe a margem do pântano','A água baixa e surge um caminho de pedra.'],['talk','bram','Prepare a travessia','Antes das Ruínas, preciso das cavernas seguras.'],['morcego',50,'Feche os ninhos da caverna','Nada mais ataca pela retaguarda.'],['sapo',55,'Última caçada no pântano','O caminho para as Ruínas está firme.']);
Q.splice(12,0,['talk','bram','O pântano está alagado','Os morcegos atacam quem tenta secar o caminho.'],['morcego',35,'Proteja os trabalhadores','O primeiro canal está aberto.'],['aranha',40,'Busque seda para as cordas','A seda aguenta a travessia.'],['morcego',45,'Limpe o túnel do canal','A água escoa. O pântano pode ser atravessado.']);
Q.splice(6,0,['talk','bram','A caverna está bloqueada','Teias fecham a passagem. Limpe a floresta primeiro.'],['aranha',25,'Corte as teias do norte','A trilha aparece, mas há mais ninhos.'],['aranha',35,'Queime os ninhos restantes','A passagem para a caverna está livre.'],['talk','mira','Pegue provisões com Mira','Leve isto e traga minha irmã de volta.']);
const desloca=i=>i+(i>=6?4:0)+(i>=12?4:0)+(i>=19?4:0);
{const peso=q=>q[0]=='talk'?1:q[0]=='chefe'?5:1+q[1]/15,f=l=>Math.round(100*Math.pow(l,1.6));let soma=0,cum=0,ant=0;Q.forEach(q=>soma+=peso(q));Q.forEach(q=>{cum+=peso(q);const L=1+19*cum/soma;let t=0;for(let l=1;l<Math.floor(L);l++)t+=f(l);if(L<20)t+=(L%1)*f(Math.floor(L));t=Math.round(t);q.xp=t-ant;ant=t})}
for(let i=0;i<300;i++){const m=['aranha','morcego','sapo','esqueleto'][i%4],q=[m,40,'Caçada da guarda '+(i+1),'Caçada concluída. O XP fica guardado para o próximo mapa.'];q.xp=600;Q.push(q)}
const F={0:'Ancião: Você acordou, enfim. Sentiu o tremor esta noite?|Você: Senti. O que aconteceu?',
1:'Mira: O Ancião te mandou? Então é sério.|Você: Conte o que você viu.',
3:'Bram: Um lenço? Deixe-me ver.|Você: Estava nas teias, na floresta.',
5:'Você: O bilhete está assinado por Vorgan.|Ancião: Há anos eu não ouvia esse nome...',
7:'Mira: Essa letra é da Lia!|Você: Ela estava viva quando escreveu.',
9:'Bram: Soube que você anda pela caverna.|Você: Do que precisa?',
11:'Você: O soldado viu Lia no pântano.|Ancião: Sente-se. Precisa saber por que a levaram.',
13:'Você: Encontrei isto na cabana queimada.|Mira: Não pode ser...',
16:'Você: Vi mortos andando no pântano.|Bram: Se outro dissesse isso, eu riria.',
18:'Você: A ponte apareceu.|Ancião: Então chegou a hora.',
20:'Você: A estátua tem o seu rosto.|Ancião: ... Eu esperava que ela tivesse caído.',
21:'Mira: Você está pálido. O que ele disse?|Você: A verdade sobre Vorgan.',
23:'Bram: Vi fumaça nas ruínas. Você encontrou a garota?|Você: Vi, mas ele a levou.',
26:'Mira: Seis fragmentos. Falta um.|Você: Onde a Lia o teria escondido?',
29:'Você: Estou pronto.|Ancião: Ninguém está. Vá assim mesmo.',
31:'Lia: Mira!|Mira: Você voltou para mim!'};
const CAP=[[0,'O cristal partido'],[6,'Vozes na caverna'],[12,'O pântano'],[19,'As ruínas'],[25,'O sétimo fragmento'],[32,'O portal'],[38,'A dívida do Ancião'],[42,'A última noite'],[50,'Caçadas da guarda']];
const LOCK={floresta:[2,1],caverna:[6,1],pantano:[12,1],ruinas:[19,1]};
{const F2={};for(const k in F){F2[desloca(+k)]=F[k];delete F[k]}Object.assign(F,F2);CAP.forEach(c=>c[0]=desloca(c[0]));for(const k in LOCK)LOCK[k][0]=desloca(LOCK[k][0])}
const XP={aranha:10,morcego:14,sapo:18,esqueleto:24};
const need=l=>Math.round((l>=20?300:100)*Math.pow(l,1.6));
function gain(v){s.xp+=v;while(s.l<40&&s.xp>=need(s.l)){s.xp-=need(s.l);s.l++;up=150}}
const open=id=>{const k=LOCK[id];return !k||(s.q>=k[0]&&s.l>=k[1])};
let up=0,warn=0;
const npc={anciao:{x:CX-170,y:CY-90,c:'#4d3a78',n:'Ancião Toren'},mira:{x:CX+200,y:CY-110,c:'#8a3b2c',n:'Mira'},bram:{x:CX-230,y:CY+120,c:'#3d5a4a',n:'Capitão Bram'}};
let s={q:0,k:0,l:1,xp:0,map:'vila',px:CX,py:CY+80};
try{Object.assign(s,JSON.parse(localStorage.getItem('mundo4_s2')))}catch(e){}if(s.map=='forja')s.map='vila';
if(s.v!==2){s.q=desloca(s.q);s.v=2}
{const L0=s.l,X0=s.xp;{let t=0;for(let i=0;i<s.q&&i<Q.length;i++)t+=Q[i].xp;s.l=1;while(s.l<20&&t>=need(s.l)){t-=need(s.l);s.l++}s.xp=t}if(L0>=s.l){s.l=L0;s.xp=X0}}
const save=()=>{try{localStorage.setItem('mundo4_s2',JSON.stringify(s.map=='forja'?{...s,map:'vila',px:CX,py:CY+80}:s))}catch(e){}};
let bg,trees=[],mobs=[],dx=0,dy=0,hit=0;
let seed=1;const R=(a=0,b=1)=>(seed=seed*16807%2147483647,a+seed/2147483647*(b-a));
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const el=(g,X,Y,a,b,f,r=0)=>{g.fillStyle=f;g.beginPath();g.ellipse(X,Y,a,b,r,0,7);g.fill()};
const poly=(g,f,p)=>{g.fillStyle=f;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
const line=(g,f,w,a,b,c2,d)=>{g.strokeStyle=f;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(a,b);g.lineTo(c2,d);g.stroke()};
// árvores desenhadas uma vez: copa em camadas, mais clara em cima
const sprites=[0,1,2,3].map(n=>{const t=cv(180,220),g=t.getContext('2d');
 el(g,105,200,60,16,'#0006');poly(g,'#3b291b',[78,205,85,120,97,120,106,205]);line(g,'#5a4128',3,88,195,89,125);
 if(n<2){for(let i=0;i<700;i++){const a=R(0,7),r=Math.sqrt(R()),X=90+Math.cos(a)*r*68,Y=88+Math.sin(a)*r*62,l=14+(150-Y)/6+(90-X)/12;el(g,X,Y,R(4,10),R(3,6),`hsl(${n?78:105},35%,${l+R(-5,5)}%)`,R(0,3))}}
 else for(let i=0;i<420;i++){const Y=R(12,165),w=(Y-5)*.4+((Y%34)*.6),X=90+R(-w,w);line(g,`hsl(${140+n*5},30%,${12+R(0,14)+(X<90?5:0)}%)`,3,X,Y,X+(X<90?-9:9),Y+R(4,11))}
 return t});
function build(){
 const m=M[s.map];seed=Object.keys(M).indexOf(s.map)*999+7;
 stats();alvo=ir=null;zonas=[];parts=[];nums=[];aneis=[];
 bg=cv(W,H);const g=bg.getContext('2d');g.fillStyle=m.g;g.fillRect(0,0,W,H);
 for(let i=0;i<700;i++)el(g,R(0,W),R(0,H),R(20,80),R(10,45),R()<.5?'#0000001a':'#c8b47012');
 for(let i=0;i<14000;i++){const X=R(0,W),Y=R(0,H);line(g,R()<.5?'#9bb06a40':'#05100560',1.5,X,Y,X+R(-3,3),Y-R(3,9))}
 for(const d in m.ex){const [ex,ey]=pos(d);for(const [w,col] of [[110,'#4a3c28'],[80,'#6b583a']])line(g,col,w,CX,CY,ex,ey)}
 for(let i=0;i<500;i++){const X=R(0,W),Y=R(0,H),r=R(2,8);el(g,X+2,Y+3,r,r*.6,'#0006');el(g,X,Y,r,r*.7,'#77736a')}
 if(s.map=='pantano')for(let i=0;i<22;i++){const X=R(100,2100),Y=R(100,1500);el(g,X,Y,110,60,'#1a2a20');el(g,X,Y,92,48,'#2f4a38')}
 if(s.map=='vila'){el(g,CX,CY,230,160,'#6e675a');for(let i=0;i<500;i++){const a=R(0,7),r=Math.sqrt(R());el(g,CX+Math.cos(a)*r*220,CY+Math.sin(a)*r*150,11,7,R()<.5?'#7f786a':'#5c564b')}}
 trees=[];while(trees.length<m.tr){const X=R(40,W-40),Y=R(120,H);if(Math.abs(X-CX)>130&&Math.abs(Y-CY)>130&&(s.map!='vila'||Math.hypot(X-CX,Y-CY)>520))trees.push({x:X,y:Y,i:(R(0,4))|0})}
 if(s.map=='caverna'||s.map=='ruinas')for(let i=0;i<60;i++){const X=R(40,W-40),Y=R(80,H);if(Math.abs(X-CX)>110&&Math.abs(Y-CY)>110)trees.push({x:X,y:Y,rock:R(25,60)})}
 mobs=s.map=='vale'?valeMobs():m.mob?Array.from({length:28},spawn):[];if(s.map=='floresta'&&Q[s.q]&&Q[s.q][0]=='chefe'&&!s.ok){const bh=vidaMob()*14;mobs.push({x:CX,y:CY-350,hp:bh,max:bh,cd:1,boss:1});say('Rainha Aranha: Quem ousa pisar no meu ninho?')}hud();save()
}
const pos=d=>({N:[CX,0],S:[CX,H],E:[W,CY],W:[0,CY]})[d];
function spawn(){let a,b;do{a=Math.random()*(W-200)+100;b=Math.random()*(H-200)+100}while(Math.hypot(a-s.px,b-s.py)<320);const h=vidaMob();return{x:a,y:b,hp:h,max:h,cd:1}}
let fila=[];const show=()=>{const t=fila.shift();$('d').textContent=t?t+' ▸':'';$('d').style.display=t?'block':'none'};const say=t=>{fila=t.split('|');show()};$('d').onclick=show;
let poderT=0;function barras(){if(performance.now()>poderT){poderT=performance.now()+1000;let p=document.getElementById('mw_poder');const o=document.getElementById('mw_ouro');if(!p&&o){p=document.createElement('div');p.id='mw_poder';p.style.cssText='color:#7ce8ff;font-weight:900;margin-top:3px;text-shadow:0 1px 3px #000';o.parentNode.after(p)}if(p&&api.poder)p.textContent='⚡ Poder '+api.poder().toLocaleString('pt-BR')}const set=(i,v)=>{const e=$(i);if(e.textContent!=v)e.textContent=v};
 $('hpb').style.width=100*V.hp/V.max+'%';$('mpb').style.width=100*V.mp/V.mmax+'%';$('xpb').style.width=Math.min(100,100*s.xp/need(s.l))+'%';
 set('hpt',Math.ceil(V.hp)+' / '+V.max);set('mpt',Math.floor(V.mp)+' / '+V.mmax);set('nv',s.l);
 const v=api&&api.getSave&&api.getSave();if(v){set('ouro',(v.gold||0).toLocaleString('pt-BR'));set('dia',(v.diamonds||0).toLocaleString('pt-BR'));set('nome',v.charName||v.playerName||'Herói')}
 [0,1,2].forEach(i=>$('s'+i).classList.toggle('sem',V.mp<MP[i]))}
function hud(){barras();const q=Q[s.q],cap=CAP.filter(c=>s.q>=c[0]).length;
 let t=q?`Cap. ${cap}: ${CAP[cap-1][1]}<br>${q[2]}`+(q[0]!='talk'?` (${s.k}/${q[1]})`:''):'Saga concluída';
 const alvo=q&&Object.keys(M).find(i=>M[i].mob==q[0]);
 if(alvo&&!open(alvo))t+=`<br>🔒 Chegue ao nível ${LOCK[alvo][1]} caçando monstros`;
 if(s.ok)t+='<br><b>✅ COMPLETA! Toque para receber</b>';$('q').classList.toggle('ok',!!s.ok);
 $('q').innerHTML=`<small>📍 ${M[s.map].n}</small><br>${t}`}
function pronta(){const q=Q[s.q];if(!q||s.ok)return;s.ok=1;s.k=q[0]=='talk'?0:q[1];aviso='✅ Missão completa!';at=150;hud();save()}
function receber(){const q=Q[s.q];if(!q||!s.ok)return;next();aviso='⭐ Recompensa: +'+q.xp+' XP';at=180;anel(s.px,s.py,130,'#7dff9b',.8);faisca(s.px,s.py-30,'#ffd54f',45,260,4)}
function next(){const q=Q[s.q];s.ok=0;say((F[s.q]?F[s.q]+'|':'')+(q[0]=='talk'?M.vila&&npc[q[1]].n+': ':'')+q[3]);gain(q.xp);s.q++;s.k=0;hud();save()}
const dist=a=>Math.hypot(a.x-s.px,a.y-s.py),perto=r=>mobs.filter(a=>dist(a)<r).sort((a,b)=>dist(a)-dist(b));
const sk=[0,0,0],CDS=[4,8,16],MP=[20,30,55];let zonas=[],parts=[],nums=[],aneis=[],treme=0,morto=0;
let V={hp:1,max:1,mp:1,mmax:1,dmg:20},alvo=null,ir=null,segura=false,cam0={x:0,y:0,z:1};
function stats(){const t=api&&api.stats?api.stats():{hpMax:200,mpMax:100,dmg:20},k=1+.04*(s.l-1),rh=V.max>1?V.hp/V.max:1,rm=V.mmax>1?V.mp/V.mmax:1;
 V.max=Math.round(t.hpMax*k);V.mmax=Math.max(100,Math.round(t.mpMax*k));V.dmg=Math.max(10,t.dmg*k);V.def=(t.def||0)*k;V.vel=t.atkSpd||0;V.hp=V.max*rh;V.mp=V.mmax*rm}
const FORCA={aranha:[320,40],morcego:[650,65],sapo:[1300,105],esqueleto:[2600,170]};
function vidaMob(){return (FORCA[M[s.map].mob]||FORCA.aranha)[0]*1.35}
function faisca(X,Y,cor,n,v=160,r=3){for(let i=0;i<n;i++){const a=Math.random()*6.28,q=v*(.3+Math.random());parts.push({x:X,y:Y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-40,t:.3+Math.random()*.45,cor,r:r*(.5+Math.random())})}}
const anel=(X,Y,r,cor,t=.45)=>aneis.push({x:X,y:Y,r,cor,t,T:t});
const numero=(X,Y,v,cor)=>nums.push({x:X+Math.random()*24-12,y:Y,v,cor,t:.9});
function mira(a){if(a)dir=Math.atan2(a.x-s.px,a.y-s.py)}
function flecha(a,n,dano,cor){const c=cor||(cls=='mage'?'#8fd0ff':'#ffe9a0');fx.push({ax:s.px,ay:s.py-30,bx:a.x,by:a.y,t:0,cor:c});if(s.map=='forja')FJ.flecha(a,cor?1:0);setTimeout(()=>{faisca(a.x,a.y-10,c,10);bater(a,dano)},n*.55)}
function falar(){const q=Q[s.q];if(s.map=='vila')for(const id in npc){if(dist(npc[id])<90){q&&q[1]==id&&!s.ok?pronta():say(npc[id].n+': '+{anciao:'Paciência, herói. Termine sua tarefa.',mira:'Alguma notícia da minha irmã?',bram:'Fique de olho na estrada.'}[id]);return true}}return false}
// ATAQUE BASICO: alcance (35 = 1 metro) e velocidade. A velocidade vem dos equipamentos (atkSpd) e do nivel
const ALC=()=>cls=='warrior'?95:400,CD_BASE=.5,CD_MIN=.16;
const cdAtk=()=>Math.max(CD_MIN,CD_BASE/(1+(V.vel||0)/110+.005*(s.l-1)));
function act(){if(morto||cd>0||falar()||(s.map=='forja'&&FJ.parado()))return;const g=cls=='warrior',a=alvo&&mobs.includes(alvo)&&dist(alvo)<ALC()+20?alvo:perto(ALC())[0];cd=cdAtk();mira(a);ator&&ator.triggerAttack(()=>{},'basic',Math.max(1,.62/cd));hit=8;atk++;
 if(g){anel(s.px+Math.sin(dir)*45,s.py+Math.cos(dir)*45,55,'#fff1c0',.22)}if(a){if(g)setTimeout(()=>{faisca(a.x,a.y,'#fff1c0',10);bater(a,V.dmg)},150);else flecha(a,380,V.dmg)}}
function skill(i){if(morto||sk[i]>0||(s.map=='forja'&&FJ.parado()))return;if(V.mp<MP[i]){numero(s.px,s.py-90,'Sem mana','#7fc4ff');return}V.mp-=MP[i];
 const g=cls=='warrior',al=perto(g?320:420);mira(al[0]);sk[i]=CDS[i];ator&&ator.triggerAttack(()=>{},'multiShot');hit=16;atk++;const D=V.dmg;
 if(i==0){if(s.map=='forja')FJ.skill(0,s.px,s.py);anel(s.px,s.py,g?150:80,g?'#ff8a50':'#7dffb0');faisca(s.px,s.py-30,g?'#ffb070':'#a8ffd0',26,220);
  if(g)perto(140).forEach(a=>setTimeout(()=>bater(a,D*2),150));else for(let k=0;k<3;k++){const a=al[k]||{x:s.px+Math.sin(dir+(k-1)*.3)*260,y:s.py+Math.cos(dir+(k-1)*.3)*260};flecha(a,420,D*1.5,'#7dffb0')}}
 else{const c=al[0]||{x:s.px+Math.sin(dir)*140,y:s.py+Math.cos(dir)*140},X=g&&i==1?s.px:c.x,Y=g&&i==1?s.py:c.y;if(s.map=='forja')FJ.skill(i,X,Y);
  if(i==1){zonas.push({x:X,y:Y,r:130,t:6,tipo:'trap',tick:.3});anel(X,Y,150,'#4ade80',.6);faisca(X,Y,'#86efac',30,200)}
  else{zonas.push({x:X,y:Y,r:175,t:2.4,tipo:'rain',tick:.25});anel(X,Y,200,'#ffb347',.7);treme=.5}}}
function ferir(v){if(morto)return;V.hp-=v;numero(s.px,s.py-60,'-'+Math.round(v),'#ff5d5d');faisca(s.px,s.py-30,'#ff4d4d',8,110);
 if(V.hp<=0){V.hp=0;morto=1;auto=false;alvo=ir=null;dx=dy=0;if(s.map=='forja'){FJ.morreu();return}say('Você caiu em combate. Voltando para a Vila Aurora...');setTimeout(()=>{V.hp=V.max;morto=0;V.hp=V.max;V.mp=V.mmax;if(s.map=='vale'){s.px=vPraca.x;s.py=vPraca.y}else{s.map='vila';s.px=CX;s.py=CY+80}moedas=[];fx=[];zonas=[];build()},2500)}}
// missão com rota e caminhada automática
let guia=false,auto=false,qa=-1;
function destino(){if(s.map=='forja')return FJ.destino();{const vd=valeDestino();if(vd!==undefined)return vd}const q=Q[s.q];if(!q||s.ok)return null;const mapa=q[0]=='talk'?'vila':q[0]=='chefe'?'floresta':Object.keys(M).find(i=>M[i].mob==q[0]);
 if(mapa!=s.map){const fila2=[[s.map,null]],visto={[s.map]:1};while(fila2.length){const [m,p]=fila2.shift();for(const d in M[m].ex){const n=M[m].ex[d];if(visto[n])continue;visto[n]=1;const primeiro=p||[d,n];if(n==mapa){const [ex,ey]=pos(primeiro[0]);return{x:ex,y:ey,porta:primeiro[1]}}fila2.push([n,primeiro])}}return null}
 if(q[0]=='talk')return{x:npc[q[1]].x,y:npc[q[1]].y+50,npc:1};
 const a=q[0]=='chefe'?mobs.find(m=>m.boss):perto(9999)[0];return a?{x:a.x,y:a.y,mob:a}:null}
let _cam=[],_alvoCam='',_tCam=0,_seta=null,_tMini=0;
const _chao=new Map();
function livreC(i,j){const k=i+','+j;let v=_chao.get(k);if(v===undefined){v=!!vale.livre(i,j);_chao.set(k,v)}return v}
function rota(d){if(s.map!='vale'||!vale){_cam=[];return null}
 const dd=Math.hypot(d.x-s.px,d.y-s.py),nn=Math.ceil(dd/(vS/2));let reto=true;
 for(let q=1;q<nn-1&&reto;q++)reto=livreC(Math.round((s.px+(d.x-s.px)*q/nn-CX)/vS),Math.round((s.py+(d.y-s.py)*q/nn-CY)/vS));
 if(reto){_cam=[];return null}
 const gi=Math.round((d.x-CX)/vS),gj=Math.round((d.y-CY)/vS),ag=performance.now(),k=gi+','+gj;
 if(ag-_tCam>600){_alvoCam=k;_tCam=ag;
  const ini={i:Math.round((s.px-CX)/vS),j:Math.round((s.py-CY)/vS),g:0,p:null};ini.h=Math.hypot(gi-ini.i,gj-ini.j);ini.f=ini.h;
  const ab=[ini],custo=new Map([[ini.i+','+ini.j,0]]);let perto_=ini;
  for(let n=0;n<5000&&ab.length;n++){let b=0;for(let q=1;q<ab.length;q++)if(ab[q].f<ab[b].f)b=q;
   const c=ab[b];ab[b]=ab[ab.length-1];ab.pop();if(c.h<perto_.h)perto_=c;if(c.h<1.5)break;
   for(let a=-1;a<2;a++)for(let e=-1;e<2;e++){if(!a&&!e)continue;const i=c.i+a,j=c.j+e;
    if(!livreC(i,j)||(a&&e&&(!livreC(c.i+a,c.j)||!livreC(c.i,c.j+e))))continue;
    const g=c.g+(a&&e?1.414:1),kk=i+','+j;if(custo.has(kk)&&custo.get(kk)<=g)continue;custo.set(kk,g);
    const h=Math.hypot(gi-i,gj-j);ab.push({i,j,g,h,f:g+h,p:c})}}
  _cam=[];for(let c=perto_;c&&c.p;c=c.p)_cam.unshift({x:CX+c.i*vS,y:CY+c.j*vS})}
 while(_cam.length&&Math.hypot(_cam[0].x-s.px,_cam[0].y-s.py)<22)_cam.shift();
 return _cam[0]||null}
function mini(){const ag=performance.now();if(ag-_tMini<150)return;_tMini=ag;
 if(!_seta){import('./chat.js?v=9').then(c=>c.iniciarChat(api,root));_seta=document.createElement('div');_seta.textContent='\u27a4';_seta.style.cssText='position:fixed;left:50%;top:50%;z-index:3;pointer-events:none;color:#ffd54f;font-size:34px;text-shadow:0 0 4px #000,0 0 8px #000';root.appendChild(_seta)}
 const d=destino();
 if(d&&Math.hypot(d.x-s.px,d.y-s.py)>150){const w=rota(d)||d,a=Math.atan2(w.y-s.py,w.x-s.px);_seta.style.display='block';
  _seta.style.transform='translate(-50%,-50%) translate('+Math.cos(a)*85+'px,'+Math.sin(a)*65+'px) rotate('+a+'rad)'}else _seta.style.display='none'}
function guiar(){if(s.q!=qa){if(auto)dx=dy=0;auto=guia=false;qa=s.q;}
 if(!auto)return;const d=destino();if(!d){auto=false;dx=dy=0;return}
 if(d.porta&&!open(d.porta)){auto=false;dx=dy=0;say('🔒 '+M[d.porta].n+': chegue ao nível '+LOCK[d.porta][1]+' caçando antes.');return}
 const l=Math.hypot(d.x-s.px,d.y-s.py),para=d.mob?(cls=='warrior'?80:330):d.npc?20:0;
 if(l>(d.mob&&cd>0?para+60:para)){dx=(d.x-s.px)/l;dy=(d.y-s.py)/l;const w=rota(d);if(w){const n=Math.hypot(w.x-s.px,w.y-s.py)||1;dx=(w.x-s.px)/n;dy=(w.y-s.py)/n}}else{dx=dy=0;if(d.npc){auto=false;falar()}else if(d.mob){const i=[2,1,0].find(i=>sk[i]<=0&&V.mp>=MP[i]);if(i!=null&&cd<=0){skill(i);cd=.6}else act()}}}
function missao(){const q=Q[s.q];if(!q)return;const p=$('m');p.style.display='block';p.querySelector('span').textContent=q[2]}
function bater(a,dano){if(s.map=='forja'){FJ.bate(a,dano);return}if(s.map=='vale')dano=Math.min(dano,a.max/(a.chefe?120:11));const i=mobs.indexOf(a),q=Q[s.q];if(i<0)return;a.bravo=1;const crit=Math.random()<.15,v=dano*(.9+Math.random()*.2)*(crit?1.7:1);a.hp-=v;a.pisca=.12;numero(a.x,a.y-30,Math.round(v)+(crit?'!':''),crit?'#ffd23a':'#fff');if(a.hp>0)return;
 faisca(a.x,a.y,'#b06cff',22,200,4);anel(a.x,a.y,60,'#d9b8ff',.35);if(alvo==a)alvo=null;
 if((window.contarAbate?.(),a.boss||Math.random()<.02)){s.pot=(s.pot||0)+1;aviso='🧪 Poção';at=150}
 moedas.push({x:a.x,y:a.y,v:a.boss?100:Math.round(XP[M[s.map].mob]/4)});
 const item=api&&api.drop&&(api.drop(!!a.boss,s.l)||(Math.random()<.6&&api.drop(!!a.boss,s.l)));if(item){aviso='🎁 '+item;at=150}
 if(a.boss){mobs.splice(i,1);pronta();return}
 if(s.map=='vale'){vMorre(a);mobs.splice(i,1)}else mobs[i]=spawn();hud();save();if(q&&!s.ok&&q[0]==(s.map=='vale'?'v_'+a.t:M[s.map].mob)){if(++s.k>=q[1])pronta();else{hud();save()}}}
let segA=false;$('a').onpointerdown=e=>{e.preventDefault();try{$('a').setPointerCapture(e.pointerId)}catch(_){}segA=true;act()};$('a').onpointerup=$('a').onpointercancel=()=>{segA=false};[0,1,2].forEach(i=>$('s'+i).onpointerdown=e=>{e.preventDefault();skill(i)});
$('q').onclick=()=>s.ok?receber():missao();$('mok').onclick=()=>{$('m').style.display='none';guia=auto=true;qa=s.q};$('mno').onclick=()=>$('m').style.display='none';$('ds').onpointerdown=e=>{e.preventDefault();if(cdD<=0){cdD=3;dash=.18}};
const mundo=e=>s.map=='forja'?FJ.toque(e):vilaOn?vilaToque(e):s.map=='vale'?valeToque(e):({x:e.clientX*dpr/cam0.z+cam0.x,y:e.clientY*dpr/cam0.z+cam0.y});
function toque(e,novo){if(morto)return;const p=mundo(e);if(novo){const q=[...peers.values()].find(q=>q.d.u&&Math.hypot(p.x-q.x,p.y-(q.y-30))<80);if(q){menuJogador(q.d);return}}auto=false;
 if(novo){$('painel').classList.remove('on');alvo=mobs.find(a=>Math.hypot(a.x-p.x,a.y-p.y)<(a.boss?90:45))||null;
  const n=s.map=='vila'&&Object.values(npc).find(n=>Math.hypot(n.x-p.x,n.y-20-p.y)<55);if(n){ir={x:n.x,y:n.y+55,npc:1};return}anel(p.x,p.y,26,'#ffe28a',.35)}
 if(!alvo)ir=p}
c.onpointerdown=e=>{e.preventDefault();segura=true;c.setPointerCapture(e.pointerId);toque(e,true)};c.onpointermove=e=>{if(segura)toque(e,false)};c.onpointerup=c.onpointercancel=()=>{segura=false};
let jx=0,jy=0;
{const st=document.createElement('style');st.textContent='#mw_a{translate:-18px 0}#mw_s0,#mw_s1,#mw_s2{translate:-18px 0;scale:.85}#mw_ds{translate:-30px 0;scale:.85}#mw_joy{position:absolute;left:80px;bottom:30px;width:116px;height:116px;border-radius:50%;background:#0008;border:2px solid #d9a94a;touch-action:none;z-index:12}#mw_d{display:none!important}#mw_pot{position:absolute;width:52px;height:52px;border-radius:50%;border:2px solid #ffe2a0;background:#3a1020;color:#fff;font:900 20px sans-serif;z-index:12;padding:0;line-height:1}#mw_pot small{display:block;font-size:12px}#mw_joy i{position:absolute;left:33px;top:33px;width:50px;height:50px;border-radius:50%;background:#d9a94a;pointer-events:none}';root.appendChild(st);
const j=document.createElement('div');j.id='mw_joy';j.innerHTML='<i></i>';root.appendChild(j);const k=j.firstChild;let pid=null;
const mv=e=>{if(e.pointerId!==pid)return;const r=j.getBoundingClientRect();let X=e.clientX-r.left-r.width/2,Y=e.clientY-r.top-r.height/2;const l=Math.hypot(X,Y),m=r.width*.4;if(l>m){X*=m/l;Y*=m/l}k.style.translate=X+'px '+Y+'px';const n=Math.hypot(X,Y)||1;jx=l>8?X/n:0;jy=l>8?Y/n:0};
const fim=e=>{if(e.pointerId!==pid)return;pid=null;jx=jy=dx=dy=0;k.style.translate='0 0'};
j.onpointerdown=e=>{e.preventDefault();pid=e.pointerId;j.setPointerCapture(pid);mv(e)};j.onpointermove=mv;j.onpointerup=j.onpointercancel=fim}
let lh=null,lm='',lx=0,potT=0,quadro=0;if(s.pot==null)s.pot=5;
{const b=document.createElement('button');b.id='mw_pot';root.appendChild(b);b.onpointerdown=e=>{e.preventDefault();if(morto||s.pot<1||V.hp>=V.max||performance.now()<potT)return;potT=performance.now()+(s.map=='forja'?FJ.pocao:3000);s.pot--;V.hp=Math.min(V.max,V.hp+V.max*.35);lh=V.hp;quadro=0;numero(s.px,s.py-70,'+'+Math.round(V.max*.35),'#7dff9b');save()}}
function vida(){{const x=+localStorage.getItem('mw_potBonus')||0;if(x){s.pot=(s.pot??5)+x;localStorage.removeItem('mw_potBonus')}}const b=document.getElementById('mw_pot');if(morto){lh=null;return}
 if(lh!=null&&s.map===lm&&s.map!=='vila'&&V.max===lx&&V.hp>lh)V.hp=lh;lh=V.hp;lm=s.map;lx=V.max;
 if(quadro++%30===0){const r=document.getElementById('mw_ds').getBoundingClientRect();if(r.width){b.style.left=(r.left-62)+'px';b.style.top=(r.top+r.height/2-26)+'px'}b.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30"><path d="M9 3h6v5l4 8a4 4 0 0 1-4 5H9a4 4 0 0 1-4-5l4-8z" fill="#cfe8ff" fill-opacity=".25" stroke="#fff" stroke-width="1.4"/><path d="M8 12h8l2 4.5a3 3 0 0 1-3 3.500H9a3 3 0 0 1-3-3.500z" fill="#e8202a"/><rect x="8" y="1.500" width="8" height="3" rx="1" fill="#a9713f"/></svg><small>'+s.pot+'</small>'}}
function andar(){vida();if(morto)return;for(const a of mobs)if(dist(a)<230)a.bravo=1;if(jx||jy){auto=false;ir=alvo=null;dx=jx;dy=jy;return}if(auto)return;let d=ir;if(alvo){if(!mobs.includes(alvo))alvo=null;else d=alvo}
 if(!d){dx=dy=0;return}const l=Math.hypot(d.x-s.px,d.y-s.py),para=alvo?(cls=='warrior'?70:340):10;
 if(l>para){dx=(d.x-s.px)/l;dy=(d.y-s.py)/l}else{dx=dy=0;if(alvo){mira(alvo);act()}else{if(d.npc)falar();ir=null}}}
const dpr=Math.min(2,devicePixelRatio||1),size=()=>{c.width=innerWidth*dpr;c.height=innerHeight*dpr;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px'};addEventListener('resize',size);size();
function hero(X,Y,col,w,warrior){const b=Math.sin(w)*2;el(x,X+5,Y+20,20,7,'#0007');
 line(x,'#2a201a',7,X-6,Y+5,X-7+b*2,Y+19);line(x,'#2a201a',7,X+6,Y+5,X+7-b*2,Y+19);
 poly(x,warrior?'#6e1f1f':col,[X-11,Y-18,X+11,Y-18,X+18+b,Y+13,X-18+b,Y+13]);
 const gr=x.createLinearGradient(X-11,0,X+11,0);gr.addColorStop(0,warrior?'#c9ced6':col);gr.addColorStop(1,'#23252c');
 poly(x,gr,[X-12,Y-18,X+12,Y-18,X+8,Y+7,X-8,Y+7]);line(x,'#a8874a',3,X-8,Y+4,X+8,Y+4);
 el(x,X-13,Y-15,6,5,'#9aa0aa');el(x,X+13,Y-15,6,5,'#666b75');el(x,X,Y-27,9,10,'#d8a981');
 el(x,X,Y-32,10,7,warrior?'#8d929c':'#bbb6aa');el(x,X-3,Y-26,1.5,1.5,'#111');el(x,X+4,Y-26,1.5,1.5,'#111');
 if(warrior){const a=hit?-1.5+(12-hit)*.25:-1.1;line(x,'#dfe6ee',4,X+16,Y-4,X+16+Math.cos(a)*34,Y-4+Math.sin(a)*34);line(x,'#a8874a',4,X+11,Y-6,X+21,Y-1)}}
function mob(a,k,t){el(x,a.x,a.y+14,20,7,'#0007');const f=Math.sin(t/90+a.x)*5,hurt=a.pisca>0;
 if(k=='aranha'){for(let i=-1;i<2;i++){line(x,'#120d16',3,a.x,a.y,a.x-24,a.y+i*11+f/2);line(x,'#120d16',3,a.x,a.y,a.x+24,a.y+i*11-f/2)}el(x,a.x,a.y,16,14,hurt?'#8b2f4a':'#2f2140')}
 else if(k=='morcego'){poly(x,'#3a2e44',[a.x,a.y-8,a.x-34,a.y-14+f*2,a.x-12,a.y+6]);poly(x,'#3a2e44',[a.x,a.y-8,a.x+34,a.y-14+f*2,a.x+12,a.y+6]);el(x,a.x,a.y-4,10,12,hurt?'#8b2f4a':'#241c2c')}
 else if(k=='sapo'){el(x,a.x,a.y,19,14,hurt?'#8b5a2f':'#4f6b2a');el(x,a.x-9,a.y-12,6,6,'#6d8a38');el(x,a.x+9,a.y-12,6,6,'#6d8a38')}
 else{const b=hurt?'#c98b7b':'#cfc6ad';line(x,b,5,a.x,a.y-12,a.x,a.y+4);for(const d of[-1,1]){line(x,b,4,a.x,a.y+4,a.x+d*8,a.y+16);line(x,b,3,a.x,a.y-8,a.x+d*13,a.y+f/2)}el(x,a.x,a.y-21,9,10,b)}
 el(x,a.x-4,a.y-(k=='esqueleto'?21:k=='sapo'?12:2),2,2,'#ff5a36');el(x,a.x+4,a.y-(k=='esqueleto'?21:k=='sapo'?12:2),2,2,'#ff5a36')}
function house(X,Y){el(x,X+25,Y,120,30,'#0007');x.fillStyle='#8c7a5c';x.fillRect(X-75,Y-85,150,85);
 for(const d of[-73,-28,28,67])line(x,'#3b291b',7,X+d,Y-84,X+d,Y-3);
 poly(x,'#4a2a22',[X-98,Y-75,X-45,Y-160,X+45,Y-160,X+98,Y-75]);for(let i=1;i<6;i++)line(x,'#00000055',2,X-98+i*9,Y-75-i*14,X+98-i*9,Y-75-i*14);
 x.fillStyle='#2c1c12';x.fillRect(X-15,Y-48,30,48);x.fillStyle='#f2b04a';x.fillRect(X-58,Y-55,22,24);x.fillRect(X+36,Y-55,22,24)}
const glow=(X,Y,r,col)=>{const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,col);g.addColorStop(1,'#0000');x.globalCompositeOperation='lighter';el(x,X,Y,r,r,g);x.globalCompositeOperation='source-over'};
const label=(t,X,Y)=>{x.font='bold 15px Georgia';x.textAlign='center';x.lineWidth=4;x.strokeStyle='#000';x.strokeText(t,X,Y);x.fillStyle='#f0d999';x.fillText(t,X,Y)};
let ws=null,sala='',ligado=false,atk=0,envT=0,ultT=0,ult='',saiuEm=0;
const peers=new Map(),meuId='p_'+Math.random().toString(36).slice(2,10);
let canal=1;
function ligar(ok,erro){sala='mundo_s1_'+s.map+'_c'+canal;peers.clear();let w;try{w=new WebSocket(api.getWsUrl()+'?room='+sala+'&id='+meuId)}catch(e){erro&&erro();return}
 ws=w;let abriu=false;const to=setTimeout(()=>w.close(),8000);
 w.onopen=()=>{clearTimeout(to);abriu=true;ult='';ok&&ok()};
 w.onmessage=e=>{if(w!==ws)return;try{const d=JSON.parse(e.data);if(d.t=='cheio'){canal=canal%50+1;fecharRede();ligar();return}if(d.t=='leave'){peers.delete(d.id);return}if(d.t!='pos'||d.id==meuId||!isFinite(d.x)||!isFinite(d.y))return;
  let p=peers.get(d.id);if(!p){if(peers.size>=30)return;p={x:+d.x,y:+d.y,a:d.a};peers.set(d.id,p);ult=''}p.d=d;p.visto=performance.now()}catch(_){}};
 w.onclose=()=>{clearTimeout(to);if(w!==ws)return;ws=null;peers.clear();if(!abriu&&erro)erro();else if(ligado)setTimeout(()=>{if(ligado&&!ws)ligar()},2000)}}
function menuJogador(j){document.getElementById('mw_jog')?.remove();
 const d=document.createElement('div');d.id='mw_jog';d.className='cx';d.style.cssText='position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:999999;display:flex;flex-direction:column;gap:8px;padding:10px;min-width:180px;text-align:center;border:2px solid #d9a93f;border-radius:12px;background:#0b1020ee;color:#fff;font:700 14px sans-serif';
 const t=document.createElement('div');t.textContent=String(j.n||'Jogador');d.appendChild(t);
 for(const [nome,f] of [['Ver perfil','verPerfil'],['Adicionar amigo','addFriendById'],['Fechar','']]){const am=f==='addFriendById',b=document.createElement(am?'div':'button');b.textContent=am?'\u2795 Amizade':nome;b.style.cssText='display:block!important;padding:8px;border:1px solid #d9a93f;border-radius:8px;background:#3a2410;color:#fff;font-weight:700';b.onclick=()=>{d.remove();if(f&&window[f])window[f](j.u)};d.appendChild(b)}
 for(const ev of ['pointerdown','touchstart'])d.addEventListener(ev,e=>e.stopPropagation());root.appendChild(d)}
function fecharRede(){const w=ws;ws=null;peers.clear();if(w)w.close()}
function rede(t){if(!ligado)return;if(s.map=='forja'){if(ws)fecharRede();sala='';return}if(!sala.startsWith('mundo_s1_'+s.map+'_c')){canal=1;fecharRede();ligar();return}
 if(!ws||ws.readyState!==1||t-envT<(peers.size?300:3000))return;const v=(api.getSave&&api.getSave())||{};
 const o=JSON.stringify({t:'pos',u:window.getMeuId?window.getMeuId():'',x:Math.round(s.px),y:Math.round(s.py),r:+dir.toFixed(2),m:dx||dy?1:0,a:atk,c:cls,l:s.l,n:String(v.charName||v.playerName||'Herói').slice(0,20),sk:v.equippedSkin,w:v.equippedWing,g:v.gender});
 if(o!=ult||t-ultT>3000){ws.send(o);ult=o;envT=t;ultT=t}}
function ajusta(a){let ok=false;a.mesh.traverse(n=>{if(n.isSkinnedMesh){ok=true;if(!a._luz)for(const q of [].concat(n.material)){q.metalness=0;q.roughness=.8;if(q.map){q.emissive.set(0xffffff);q.emissiveMap=q.map;q.emissiveIntensity=.6}q.needsUpdate=true}}});if(ok)a._luz=1;return ok}
function criaPeer(p){p.ator=null;if(!api.createArcher||!ren)return;try{const T=api.THREE,c=p.d.c=='warrior'?'warrior':'archer';p.cena=new T.Scene();p.cena.add(new T.HemisphereLight(0xffffff,0x556044,2.2));
 p.ator=api.createArcher({characterClass:c});p.cena.add(p.ator.mesh);api.vestirDe(p.ator,{...p.d,c})}catch(e){console.warn(e)}}
function outros(D,dt){const agora=performance.now();let n=0;for(const [id,p] of peers){if(agora-p.visto>4000){peers.delete(id);continue}
 const k=Math.min(1,dt*10);p.x+=(p.d.x-p.x)*k;p.y+=(p.d.y-p.y)*k;const tres=n++<6;
 D.push([p.y,()=>{const d=p.d;el(x,p.x,p.y+18,24,8,'#0007');let ok=false;
  if(tres){if(p.ator===undefined)criaPeer(p);if(p.ator)try{if(p.a!==d.a){p.a=d.a;p.ator.triggerAttack(()=>{},'basic')}ok=ajusta(p.ator);p.ator.mesh.rotation.y=+d.r||0;p.ator.update(dt,!!d.m,false,d.m?1:0);ren.render(p.cena,cam);if(ok)x.drawImage(ren.domElement,p.x-73,p.y-87,147,147)}catch(e){ok=false}}
  if(!ok)hero(p.x,p.y,'#2f6b4a',d.m?agora/80:0,d.c=='warrior');label(String(d.n||'Herói').slice(0,20)+' · Nv '+(+d.l||1),p.x,p.y-80)}])}}
function portal(){if(s.map=='forja')FJ.sai();ligado=false;fecharRede();let p=$('srv');if(!p){p=document.createElement('div');p.id='mw_srv';root.appendChild(p)}
 p.style.cssText='position:absolute;inset:0;z-index:19;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;background:radial-gradient(ellipse at center,#24351f,#070a08 75%)';
 p.innerHTML='<img src="./assets/mundo/logo.png" style="width:min(240px,45%)"><div style="color:#f0b942;letter-spacing:3px;font-size:12px">ESCOLHA O SERVIDOR</div><div id="mw_s1card" style="width:260px;padding:12px;cursor:pointer;border:2px solid #555;border-radius:12px;background:#140e08f2;font-size:18px"><b>Servidor 1</b> <span id="mw_marca" style="font-size:12px">(toque para escolher)</span><div style="font-size:11px;color:#8bd48b">● Vila Aurora</div></div><button style="position:static;width:260px;padding:13px;border-radius:10px;border:2px solid #ffe2a0;background:linear-gradient(#e08a2a,#8a3a0a);font:900 15px Georgia;color:#fff">CONECTAR AO SERVIDOR</button><div style="font-size:12px;color:#ff8a8a;min-height:16px"></div>';
 const bt=p.querySelector('button'),msg=p.lastChild,card=p.querySelector('#mw_s1card');bt.disabled=true;bt.style.opacity=.5;if(window._srvAuto){window._srvAuto=0;setTimeout(()=>{card.onclick();bt.onclick()},0)}
 card.onclick=()=>{card.style.borderColor='#ffd54f';p.querySelector('#mw_marca').textContent='✓';bt.disabled=false;bt.style.opacity=1};bt.onclick=()=>{bt.disabled=true;bt.textContent='Conectando...';msg.textContent='';s.map=s.vale?'vale':'vila';if(s.vale){s.px=vPraca.x;s.py=vPraca.y}else{s.px=CX+Math.round(Math.random()*160-80);s.py=CY+80}moedas=[];fx=[];ir=alvo=null;auto=false;dx=dy=0;build();
  ligar(()=>{ligado=true;p.style.display='none'},()=>{bt.disabled=false;bt.textContent='TENTAR DE NOVO';msg.textContent='Não foi possível conectar. Confira a internet.'})}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)saiuEm=Date.now();else if(saiuEm&&Date.now()-saiuEm>60000)portal()});
// ===== VALE DAS CINZAS (mapa 2) =====
const vS=35,vPraca={x:CX,y:CY+7*vS},vFORCA={aranha:[5000,260],cao:[6500,320],golem:[10000,380],escorpiao:[14000,450],cavaleiro:[19000,540],ogro:[26000,620],colosso:[150000,900]};
let vale=null,vRen=null,vCam=null,vCarregando=false,vHeroi=null,vPos=null,vEsc=1,vUlt=null;
M.vale={n:'Vale das Cinzas',g:'#2a2226',ex:{},mob:'cinza',tr:0};
FORCA.cinza=vFORCA.aranha;XP.cinza=200;
['aranha','golem','cao','escorpiao','cavaleiro','ogro','colosso'].forEach(k=>M['v_'+k]={n:'Vale das Cinzas',g:'#2a2226',ex:{},mob:'v_'+k,tr:0});
const V0=Q.length;CAP.push([V0,'Vale das Cinzas']);
[['aranha',8,'Teias nas cinzas'],['aranha',14,'O ninho do oeste'],['aranha',20,'Caçada silenciosa'],
['golem',6,'Pedras que andam'],['golem',10,'O norte desperta'],['golem',15,'Coração de rocha'],
['cao',10,'Matilha em brasa'],['cao',16,'Rastro de fogo'],['cao',24,'Terra rachada'],
['escorpiao',6,'Ferrão na caverna'],['escorpiao',10,'Veneno antigo'],['escorpiao',15,'Limpe a caverna'],
['cavaleiro',6,'Guardas da cripta'],['cavaleiro',10,'Juramento quebrado'],['cavaleiro',15,'A cripta se cala'],
['ogro',6,'Frio nas montanhas'],['ogro',10,'Gigantes de gelo'],['ogro',15,'O Pico Gelado'],
['colosso',1,'O Colosso'],['colosso',2,'A última cinza']].forEach(([t,n,titulo],i)=>{
  const nomes={aranha:'aranhas',golem:'golems',cao:'cães de brasa',escorpiao:'escorpiões',cavaleiro:'cavaleiros',ogro:'ogros',colosso:'o Colosso'};
  const q=['v_'+t,n,titulo,'Derrote '+(t=='colosso'?nomes[t]+(n>1?' duas vezes':''):n+' '+nomes[t])+' no Vale das Cinzas.'];
  Q.push(q)});
for(let j=20;j<60;j++){const t=['aranha','cao','golem','escorpiao','cavaleiro','ogro'][j%6],n=15+Math.floor((j-20)/4);
  const nome={aranha:'aranhas',golem:'golems',cao:'cães de brasa',escorpiao:'escorpiões',cavaleiro:'cavaleiros',ogro:'ogros'}[t];
  Q.push(['v_'+t,n,'Caçada nas cinzas','Derrote '+n+' '+nome+' no Vale das Cinzas.'])}
for(let i=0;i<60;i++)Q[V0+i].xp=Math.round(100*Math.pow(20+Math.floor(i/3),1.6));
/*AJUSTE_VALE2*/if(!s.aj1){if(s.l>=20){s.l=20;s.xp=0;delete s.vref}s.aj1=1}
if(s.vale){s.map='vale';s.px=vPraca.x;s.py=vPraca.y}
const vLim=(v,c)=>Math.max(c-85*vS,Math.min(c+85*vS,v));
function vForca(t){if(!s.vref&&V.dmg>20&&V.max>200){s.vref=[V.dmg,V.max,V.def||0];save()}
  const [d,h,df]=s.vref||[V.dmg,V.max,V.def||0];
  const [golpes,pct]={aranha:[14,.06],cao:[18,.07],golem:[28,.1],escorpiao:[32,.11],cavaleiro:[40,.13],ogro:[55,.16],colosso:[350,.28]}[t];
  return[Math.round(d*golpes),h*pct*(100+df)/100]}
function vNasce(i){const e=vale.monstros[i],x=CX+e.casa.x*vS,y=CY+e.casa.z*vS,f=vForca(e.tipo);
  e.corpo.position.set(e.casa.x,vale.altura(e.casa.x,e.casa.z),e.casa.z);
  return{x,y,hx:x,hy:y,hp:Math.round(f[0]*1.35),b:Math.round(f[0]*1.35),max:Math.round(f[0]*1.35),dano:f[1]*(e.chefe?2:3),cd:1,t:e.tipo,i,chefe:e.chefe}}
/*AJUSTE_VALE3*/let vMortos=[];
function vDePe(e){e.corpo.visible=true;e.corpo.rotation.z=0;e.no.rotation.x=0;e.no.position.z=0}
function valeMobs(){vMortos=[];return vale?vale.monstros.map((e,i)=>{vDePe(e);return vNasce(i)}):[]}
function vMorre(a){vMortos.push({i:a.i,x:a.x,y:a.y,t:0,volta:a.chefe?90:14});faisca(a.x,a.y,'#ff7a2a',34,240,5);faisca(a.x,a.y,'#ffe9a0',18,150,3);anel(a.x,a.y,90,'#ff9b3d',.6)}
function vCorpos(dt){vMortos=vMortos.filter(o=>{o.t+=dt;const e=vale.monstros[o.i],p=e.corpo.position;
  if(o.t<1.6){e.anda.value=0;e.corpo.rotation.z=Math.min(1,o.t/.5)*1.5;if(o.t>.9)p.y-=dt*1.4}else e.corpo.visible=false;
  if(o.t<o.volta)return true;vDePe(e);mobs.push(vNasce(o.i));return false})}
function valeDestino(){const q=Q[s.q];if(!q||s.ok||!String(q[0]).startsWith('v_'))return s.map=='vale'?null:undefined;
  if(s.map!='vale')return null;const l=mobs.filter(a=>'v_'+a.t==q[0]).sort((a,b)=>dist(a)-dist(b))[0];return l?{x:l.x,y:l.y}:null}
async function vCarregar(){if(vCarregando||vale)return;vCarregando=true;
  try{const T=api.THREE,m=await import('./vale.js?v=6');
    vale=await m.criarVale('./vale_das_cinzas_v2.glb',e=>{aviso='Carregando o Vale... '+Math.round(e.loaded/1e6)+' MB';at=30});
    vRen=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    vRen.setPixelRatio(Math.min(devicePixelRatio,1.5));vRen.shadowMap.enabled=true;vRen.shadowMap.type=T.PCFSoftShadowMap;
    vRen.toneMapping=T.ACESFilmicToneMapping;vRen.toneMappingExposure=1.15;
    vRen.domElement.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:none';
    root.insertBefore(vRen.domElement,c);vCam=new T.PerspectiveCamera(42,1,1,120);
    if(s.map=='vale')mobs=valeMobs();aviso='Vale das Cinzas';at=120;
  }catch(e){console.warn(e);say('Não foi possível abrir o Vale: '+e.message);s.vale=0;s.map='vila';s.px=CX;s.py=CY+80;build()}
  vCarregando=false}
function vPonto(px,py,alto){if(s.map=='forja')return FJ.P(px,py,alto);if(s.map!='vale')return vilaP(px,py,alto);const X=(px-CX)/vS,Z=(py-CY)/vS,v=new vale.THREE.Vector3(X,vale.altura(X,Z)+(alto||0),Z).project(vCam);
  return{x:(v.x+1)/2*c.width,y:(1-v.y)/2*c.height}}
var vilaRen=null,vilaCam=null,vilaOn=false,vilaHer=null,vilaPos=null,vilaEsc=1,vilaUlt=null,vilaGente=new Map();
var m3d={},m3Mods=null,m3Ini=0,m3Cur=null,m3Bichos=new Map();
async function m3Carrega(){if(m3Ini)return;m3Ini=1;try{const T=api.THREE,mods=await Promise.all([import('./vila.js?v=1'),import('./mapas.js?v=1')]);
 vilaRen=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});vilaRen.setPixelRatio(Math.min(devicePixelRatio,1.5));vilaRen.shadowMap.enabled=true;vilaRen.shadowMap.type=T.PCFSoftShadowMap;vilaRen.toneMapping=T.ACESFilmicToneMapping;vilaRen.toneMappingExposure=1.1;
 vilaRen.domElement.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:none';root.insertBefore(vilaRen.domElement,c);vilaCam=new T.PerspectiveCamera(42,1,1,120);m3Mods=mods}catch(e){console.warn(e);say('3D falhou: '+e.message)}}
function m3Mundo(){if(m3d[s.map]===undefined){try{const saidas=Object.keys(M[s.map].ex).map(d=>{const [a,b]=pos(d);return{d,x:(a-CX)/vS,z:(b-CY)/vS}});
 m3d[s.map]=s.map=='vila'?m3Mods[0].criarVila({npcs:Object.values(npc).map(n=>({x:(n.x-CX)/vS,z:(n.y-CY)/vS,c:n.c})),saida:saidas[0]}):m3Mods[1].criarMapa({tipo:s.map,saidas})}catch(e){console.warn(e);m3d[s.map]=0;say('3D falhou: '+e.message)}}return m3d[s.map]}
function vilaP(px,py,alto){const v=new api.THREE.Vector3((px-CX)/vS,alto||0,(py-CY)/vS).project(vilaCam);return{x:(v.x+1)/2*c.width,y:(1-v.y)/2*c.height}}
function vilaT(t,px,py,alto,cor){const p=vilaP(px,py,alto);x.font='bold '+13*dpr+'px Georgia';x.textAlign='center';x.lineWidth=3*dpr;x.strokeStyle='#000';x.strokeText(t,p.x,p.y);x.fillStyle=cor||'#fff';x.fillText(t,p.x,p.y)}
function m3Anel(px,py,r,cor,larg){x.strokeStyle=cor;x.lineWidth=larg*dpr;x.beginPath();for(let i=0;i<=24;i++){const a=i*.2618,p=vilaP(px+Math.cos(a)*r,py+Math.sin(a)*r,.1);i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y)}x.stroke()}
function m3Linha(a,b,cor,larg){x.strokeStyle=cor;x.lineWidth=larg*dpr;x.lineCap='round';x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}
function vilaToque(e){const T=api.THREE,r=new T.Raycaster(),p=new T.Vector3();r.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),vilaCam);if(!r.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),p))return{x:s.px,y:s.py};return{x:CX+p.x*vS,y:CY+p.z*vS}}
function vilaSai(){if(!vilaOn)return;vilaOn=false;vilaRen.domElement.style.display='none';if(vilaHer){vilaHer.position.copy(vilaPos);vilaHer.scale.setScalar(vilaEsc);cena.add(vilaHer);vilaHer=null}}
function vilaQuadro(t,dt){
 if(!m3Mods){m3Carrega();return false}
 if(!ator||!ator.mesh)return false;
 const w=m3Mundo();if(!w)return false;
 const m=M[s.map],agora=performance.now();
 if(!vilaOn){valeSai();vilaOn=true;vilaUlt=null;vilaRen.domElement.style.display='block'}
 if(w!==m3Cur){for(const b of m3Bichos.values())b.g.removeFromParent();m3Bichos.clear();vilaUlt=null;m3Cur=w}
 const larg=vilaRen.domElement.clientWidth,alt=vilaRen.domElement.clientHeight;
 if(vilaCam.userData.l!==larg+'x'+alt){vilaCam.userData.l=larg+'x'+alt;vilaRen.setSize(larg,alt,false);vilaCam.aspect=larg/alt;vilaCam.updateProjectionMatrix()}
 const L=(a,b)=>w.livre((a-CX)/vS,(b-CY)/vS);
 if(vilaUlt&&Math.hypot(s.px-vilaUlt[0],s.py-vilaUlt[1])<200&&!L(s.px,s.py)&&L(...vilaUlt)){if(L(s.px,vilaUlt[1]))s.py=vilaUlt[1];else if(L(vilaUlt[0],s.py))s.px=vilaUlt[0];else[s.px,s.py]=vilaUlt}
 vilaUlt=[s.px,s.py];
 zonas=zonas.filter(z=>{z.t-=dt;z.tick-=dt;const chuva=z.tipo=='rain',dentro=mobs.filter(a=>Math.hypot(a.x-z.x,a.y-z.y)<z.r);if(!chuva)dentro.forEach(a=>a.lt=t+200);
  if(z.tick<=0){z.tick=chuva?.4:1;dentro.forEach(a=>bater(a,V.dmg*(chuva?.9:.6)));if(chuva)treme=.12}return z.t>0});
 mobs.forEach(a=>{const d=Math.hypot(s.px-a.x,s.py-a.y),al=a.boss?95:48;a.pisca-=dt;a.cd-=dt;a.m3=0;
  if(a.bravo&&d>650){a.bravo=0;a.arma=0}
  if(a.bravo&&d>al-8&&!morto){const v=(t-(a.lt||0)<0?.4:1)*(a.boss?1.6:2.1)*95*dt;a.x+=(s.px-a.x)/d*v;a.y+=(s.py-a.y)/d*v;a.m3=1}
  if(a.bravo&&d<al&&!morto&&a.cd<=0&&!a.arma)a.arma=.8;
  if(a.arma){a.arma-=dt;if(a.arma<=0){a.arma=0;a.cd=a.boss?1.2:1;if(Math.hypot(s.px-a.x,s.py-a.y)<al+14)ferir(Math.max((FORCA[m.mob]||FORCA.aranha)[1]*(a.boss?5:3)*100/(100+(V.def||0)),V.max*(a.boss?.2:.08)))}}});
 moedas=moedas.filter(o=>{if(Math.hypot(o.x-s.px,o.y-s.py)<95){api&&api.ouro(o.v);aviso='+'+o.v+' ouro';at=90;return false}return true});
 const vivos=new Set(mobs);
 for(const a of mobs){let b=m3Bichos.get(a);if(!b){b=m3Mods[1].criarBicho(m.mob,a.boss);m3Bichos.set(a,b);w.cena.add(b.g)}
  b.g.position.set((a.x-CX)/vS,0,(a.y-CY)/vS);if(a.bravo)b.g.rotation.y=Math.atan2(s.px-a.x,s.py-a.y);b.anima(agora/1000,a.m3,a.arma||0)}
 for(const [a,b] of m3Bichos)if(!vivos.has(a)){b.g.removeFromParent();m3Bichos.delete(a)}
 const X=(s.px-CX)/vS,Z=(s.py-CY)/vS,mv=!!(dx||dy)||dash>0;
 if(vilaHer!==ator.mesh){if(vilaHer)vilaHer.removeFromParent();vilaHer=ator.mesh;vilaPos=vilaHer.position.clone();vilaEsc=vilaHer.scale.x;vilaHer.scale.setScalar(vilaEsc*1.5)}
 if(vilaHer.parent!==w.cena){w.cena.add(vilaHer);vilaHer.traverse(n=>{if(n.isMesh){n.castShadow=true;n.frustumCulled=false}})}
 vilaHer.position.set(X,0.05,Z);vilaHer.rotation.y=dir;ator.update(dt,mv,false,mv?1:0);
 for(const [id,p] of peers){if(agora-p.visto>4000){peers.delete(id);continue}if(p.ator===undefined)criaPeer(p);if(!p.ator)continue;
  const k=Math.min(1,dt*10),andou=Math.hypot(p.d.x-p.x,p.d.y-p.y)>6;p.x+=(p.d.x-p.x)*k;p.y+=(p.d.y-p.y)*k;
  const me=p.ator.mesh,velho=vilaGente.get(id);if(velho&&velho!==me)velho.removeFromParent();vilaGente.set(id,me);if(me.parent!==w.cena){if(!me.userData.vila){me.userData.vila=1;me.scale.multiplyScalar(1.5)}w.cena.add(me);ajusta(p.ator)}
  me.position.set((p.x-CX)/vS,0.05,(p.y-CY)/vS);me.rotation.y=+p.d.r||0;p.ator.update(dt,andou,false,andou?1:0)}
 for(const [id,me] of vilaGente)if(!peers.has(id)){me.removeFromParent();vilaGente.delete(id)}
 w.quadro(dt,{x:X,z:Z});
 const tx=treme>0?(Math.random()-.5)*.3:0;treme-=dt;
 vilaCam.position.set(X+tx,15,Z+13);vilaCam.lookAt(X+tx,1,Z);vilaCam.updateMatrixWorld();vilaRen.render(w.cena,vilaCam);
 x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
 if(guia){const d=destino();if(d){x.setLineDash([14,14]);m3Linha(vilaP(s.px,s.py,.1),vilaP(d.x,d.y,.1),'#ffd54fdd',4);x.setLineDash([])}}
 for(const z of zonas)efZona(z,t);x.setTransform(1,0,0,1,0,0);
 for(const o of moedas){const p=vilaP(o.x,o.y,.3);x.fillStyle='#ffd23a';x.beginPath();x.arc(p.x,p.y,4*dpr,0,7);x.fill()}
 for(const a of mobs){if(a.arma>0)m3Anel(a.x,a.y,(a.boss?95:48)+14,'#ff2a2a',3);if(a===alvo)m3Anel(a.x,a.y,a.boss?80:30,'#ff4d4d',2);
  if(a.boss||a.hp<a.max){const p=vilaP(a.x,a.y,a.boss?4:m.mob=='esqueleto'?2.4:1.7),W2=(a.boss?100:40)*dpr;x.fillStyle='#000c';x.fillRect(p.x-W2/2,p.y,W2,6*dpr);x.fillStyle='#e23b3b';x.fillRect(p.x-W2/2+dpr,p.y+dpr,(W2-2*dpr)*Math.max(0,a.hp/a.max),4*dpr)}
  if(a.boss)vilaT('Rainha Aranha',a.x,a.y,4.6,'#ff9d9d')}
 efVoo(dt);if(hit>0)hit--;
 if(s.map=='vila'){const q=Q[s.q];for(const id in npc){const n=npc[id];vilaT((q&&q[1]==id?'\u2757 ':'')+n.n,n.x,n.y,2.9,'#ffe9a8')}}
 for(const [,p] of peers)vilaT(String(p.d.n||'Her\u00f3i').slice(0,20)+' \u00b7 Nv '+(+p.d.l||1),p.x,p.y,3.2);
 vilaT('Voc\u00ea',s.px,s.py,3.2,'#ffe9a8');
 for(const d in m.ex){const [ex,ey]=pos(d),to=m.ex[d];vilaT((open(to)?'\u27a1 ':'\ud83d\udd12 Nv '+LOCK[to][1]+' ')+M[to].n,ex,ey,2,'#c9b8ff')}
 if(up){up--;vilaT('Subiu para o n\u00edvel '+s.l+'!',s.px,s.py,4,'#7dff9b')}
 if(at>0){at--;vilaT(aviso,s.px,s.py,4.6)}
 return true}
function valeToque(e){if(!vale)return{x:s.px,y:s.py};const T=vale.THREE,r=new T.Raycaster();
  r.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),vCam);
  const chao=vale.altura((s.px-CX)/vS,(s.py-CY)/vS),p=new T.Vector3();
  if(!r.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-chao),p))return{x:s.px,y:s.py};
  return{x:CX+p.x*vS,y:CY+p.z*vS}}
function vTexto(t,px,py,alto,cor,tam){const p=vPonto(px,py,alto);x.font='bold '+(tam||13)*dpr+'px Georgia';x.textAlign='center';
  x.lineWidth=3*dpr;x.strokeStyle='#000';x.strokeText(t,p.x,p.y);x.fillStyle=cor||'#fff';x.fillText(t,p.x,p.y)}
function vChao(px,py){const p=vPonto(px,py,.05),a=vPonto(px+100,py,.05),b=vPonto(px,py+100,.05);x.setTransform((a.x-p.x)/100,0,0,(b.y-p.y)/100,p.x,p.y)}
function vRaio(a,b,cor,w){x.strokeStyle=cor;x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}
function vLuz(px,py,r,cor){x.fillStyle=cor;const al=x.globalAlpha;x.globalAlpha=al*.35;x.beginPath();x.arc(px,py,r,0,7);x.fill();x.globalAlpha=al;x.beginPath();x.arc(px,py,r*.4,0,7);x.fill()}
function vAnel(px,py,r,cor,alfa,w){x.globalAlpha=alfa;x.strokeStyle=cor;x.lineWidth=(w||3)*dpr;x.beginPath();
  for(let i=0;i<=24;i++){const a=i/24*6.283,p=vPonto(px+Math.cos(a)*r,py+Math.sin(a)*r,.1);i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y)}x.stroke();x.globalAlpha=1}
function vPassa(ax,ay,bx,by){const d=Math.hypot(bx-ax,by-ay),ok=(u,w)=>vale.livre((u-CX)/vS,(w-CY)/vS);
  if(d<.01||!ok(ax,ay))return[bx,by];
  const n=Math.ceil(d/8),p=d/n,g=Math.atan2(by-ay,bx-ax);let u=ax,w=ay;
  for(let k=0;k<n;k++){let andou=false;for(const o of [0,.5,-.5,1,-1,1.45,-1.45]){const nu=u+Math.cos(g+o)*p,nw=w+Math.sin(g+o)*p;if(ok(nu,nw)){u=nu;w=nw;andou=true;break}}if(!andou)break}
  return[u,w]}
function valeSai(){vUlt=null;if(vRen&&vRen.domElement.style.display!='none')vRen.domElement.style.display='none';
  if(cena&&ator&&ator.mesh&&ator.mesh.parent!==cena){if(vPos&&ator.mesh===vHeroi)ator.mesh.position.copy(vPos);if(ator.mesh===vHeroi){ator.mesh.scale.setScalar(vEsc);vHeroi=null}cena.add(ator.mesh)}}
// efeitos de skill e ataque: os mesmos em todos os mapas
function efZona(z,t){const chuva=z.tipo=='rain',cor=chuva?'#ffb347':'#4ade80';
    vChao(z.x,z.y);x.globalCompositeOperation='lighter';
    const g=x.createRadialGradient(0,0,0,0,0,z.r);g.addColorStop(0,cor+'11');g.addColorStop(.85,cor+'55');g.addColorStop(1,cor+'00');x.fillStyle=g;x.beginPath();x.arc(0,0,z.r,0,7);x.fill();
    x.strokeStyle=cor;x.lineWidth=3;for(const [r,v] of [[.96,1],[.66,-1.6]]){x.setLineDash([22,14]);x.lineDashOffset=v*t/18;x.beginPath();x.arc(0,0,z.r*r,0,7);x.stroke()}x.setLineDash([]);
    if(!chuva)for(let i=0;i<10;i++){const a=i*.628+t/900,r=z.r*.8;x.fillStyle='#86efac';x.beginPath();x.moveTo(Math.cos(a-.08)*r,Math.sin(a-.08)*r);x.lineTo(Math.cos(a)*r*.7,Math.sin(a)*r*.7);x.lineTo(Math.cos(a+.08)*r,Math.sin(a+.08)*r);x.lineTo(Math.cos(a)*(r+22),Math.sin(a)*(r+22));x.fill()}
    x.setTransform(1,0,0,1,0,0);
    if(chuva)for(let i=0;i<7;i++){const X=z.x+(Math.random()-.5)*z.r*1.8,Y=z.y+(Math.random()-.5)*z.r*1.2;
      vRaio(vPonto(X-22,Y,5),vPonto(X,Y,.1),'#ff7a1a88',9);vRaio(vPonto(X-14,Y,3),vPonto(X,Y,.1),'#fff3b0',3);if(Math.random()<.3)faisca(X,Y,'#ffb347',3,90)}
    else if(Math.random()<.5)faisca(z.x+(Math.random()-.5)*z.r,z.y+(Math.random()-.5)*z.r,'#86efac',1,40);
    x.globalCompositeOperation='source-over';
}
function efVoo(dt){
  x.globalCompositeOperation='lighter';
  fx=fx.filter(f=>{f.t+=dt*5;const k=Math.min(1,f.t),j=Math.max(0,k-.3),P=q=>vPonto(f.ax+(f.bx-f.ax)*q,f.ay+(f.by-f.ay)*q,.8),A=P(j),B=P(k);
    vRaio(A,B,f.cor,8*dpr);vRaio(A,B,'#ffffff',3*dpr);vLuz(B.x,B.y,18*dpr,f.cor);return f.t<1});
  aneis=aneis.filter(o=>{o.t-=dt;const p=1-o.t/o.T;vAnel(o.x,o.y,o.r*p+4,o.cor,Math.max(0,1-p),8*(1-p)+1);return o.t>0});
  parts=parts.filter(o=>{o.t-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=220*dt;const q=vPonto(o.x,o.y,.8);x.globalAlpha=Math.max(0,Math.min(1,o.t*2.5));vLuz(q.x,q.y,(o.r*2+2)*dpr,o.cor);return o.t>0});
  x.globalAlpha=1;x.globalCompositeOperation='source-over';
  nums=nums.filter(o=>{o.t-=dt;o.y-=45*dt;x.globalAlpha=Math.max(0,Math.min(1,o.t*2));vTexto(o.v,o.x,o.y,2,o.cor,15);x.globalAlpha=1;return o.t>0});
}
function valeQuadro(t,dt){
  x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);
  if(!vale){vCarregar();x.fillStyle='#14100f';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font=16*dpr+'px Georgia';x.textAlign='center';x.fillText(aviso||'Carregando o Vale...',c.width/2,c.height/2);return}
  if(mobs.length?mobs[0].i===undefined:!vMortos.length)mobs=valeMobs();
  vCorpos(dt);
  if(vRen.domElement.style.display=='none')vRen.domElement.style.display='block';
  const larg=vRen.domElement.clientWidth,alt=vRen.domElement.clientHeight;
  if(vCam.userData.l!==larg+'x'+alt){vCam.userData.l=larg+'x'+alt;vRen.setSize(larg,alt,false);vCam.aspect=larg/alt;vCam.updateProjectionMatrix()}
  if(vUlt&&Math.hypot(s.px-vUlt[0],s.py-vUlt[1])<200)[s.px,s.py]=vPassa(vUlt[0],vUlt[1],s.px,s.py);
  vUlt=[s.px,s.py];
  const X=(s.px-CX)/vS,Z=(s.py-CY)/vS,Y=vale.altura(X,Z),seguro=Math.hypot(X,Z)<24;
  if(seguro&&!morto){V.mp=Math.min(V.mmax,V.mp+V.mmax*.2*dt)}
  vale.quadro(dt,{x:X,z:Z});
  if(ator&&ator.mesh){
    if(vHeroi!==ator.mesh){if(vHeroi)vale.cena.remove(vHeroi);vHeroi=ator.mesh;vPos=ator.mesh.position.clone();vEsc=ator.mesh.scale.x;ator.mesh.scale.setScalar(vEsc*1.5)}
    if(ator.mesh.parent!==vale.cena){vale.cena.add(ator.mesh);ator.mesh.traverse(n=>{if(n.isMesh){n.castShadow=true;n.frustumCulled=false}})}
    const mv=!!(dx||dy)||dash>0;ator.mesh.position.set(X,Y,Z);ator.mesh.rotation.y=dir;ator.update(dt,mv,false,mv?1:0)}
  const tx=treme>0?(Math.random()-.5)*.3:0;treme-=dt;
  vCam.position.set(X+tx,Y+15,Z+13);vCam.lookAt(X+tx,Y+1,Z);vCam.updateMatrixWorld();
  for(const a of mobs)if(a.arma>0&&a.al){const r=a.al+14;x.save();vChao(a.x,a.y);el(x,0,0,r,r,'rgba(255,30,30,.22)');el(x,0,0,r*Math.max(0,1-a.arma/.8),r*Math.max(0,1-a.arma/.8),'rgba(255,30,30,.35)');x.strokeStyle='#ff2a2a';x.lineWidth=4;x.beginPath();x.arc(0,0,r,0,7);x.stroke();x.restore()}
zonas=zonas.filter(z=>{z.t-=dt;z.tick-=dt;const chuva=z.tipo=='rain';
    efZona(z,t);
    const dentro=mobs.filter(a=>Math.hypot(a.x-z.x,a.y-z.y)<z.r);if(!chuva)dentro.forEach(a=>a.lt=t+200);
    if(z.tick<=0){z.tick=chuva?.4:1;dentro.forEach(a=>bater(a,V.dmg*(chuva?.9:.6)));if(chuva)treme=.12}return z.t>0});
  for(const a of mobs.slice()){
    const d=Math.hypot(s.px-a.x,s.py-a.y)||1,al=a.chefe?170:75,e=vale.monstros[a.i];
    a.pisca-=dt;a.cd-=dt;if(seguro||d>800)a.bravo=0;if(d<230&&!seguro)a.bravo=1;
    let mx=0,my=0,vel=0;
    if(a.bravo&&d>al-8&&!morto){mx=s.px-a.x;my=s.py-a.y;vel=(t-(a.lt||0)<0?.4:1)*(a.chefe?110:150)}
    else if(!a.bravo&&Math.hypot(a.hx-a.x,a.hy-a.y)>10){mx=a.hx-a.x;my=a.hy-a.y;vel=80;a.hp=a.max}
    const n=Math.hypot(mx,my)||1;if(vel)[a.x,a.y]=vPassa(a.x,a.y,a.x+mx/n*vel*dt,a.y+my/n*vel*dt);
    if(a.bravo&&d<al&&!morto&&a.cd<=0&&!a.arma){a.arma=.8;a.al=al}
    if(a.arma){a.arma-=dt;if(a.arma<=0){a.arma=0;a.cd=1.2;if(Math.hypot(s.px-a.x,s.py-a.y)<al+14)ferir(Math.max(a.dano*100/(100+(V.def||0)),V.max*(a.chefe?.2:.08)))}}
    const p=e.corpo.position,wx=(a.x-CX)/vS,wz=(a.y-CY)/vS;p.set(wx,vale.altura(wx,wz),wz);
    if(vel||a.bravo)e.corpo.rotation.y=Math.atan2(a.bravo?s.px-a.x:mx,a.bravo?s.py-a.y:my);
    e.anda.value+=((vel?1:0)-e.anda.value)*Math.min(1,dt*8);
    const bote=a.arma?Math.sin((1-a.arma/.45)*Math.PI):0;e.no.position.z=bote*(a.chefe?1.6:.8);e.no.rotation.x=bote*.3;
    if(a===alvo)vAnel(a.x,a.y,a.chefe?110:45,'#ff4d4d',1);
    if(d<600&&(a.hp<a.max||a.bravo)){const q=vPonto(a.x,a.y,e.alto+.5),w=(a.chefe?90:44)*dpr;
      x.fillStyle='#000c';x.fillRect(q.x-w/2,q.y,w,6*dpr);x.fillStyle='#e23b3b';x.fillRect(q.x-w/2+dpr,q.y+dpr,(w-2*dpr)*Math.max(0,a.hp/a.max),4*dpr)}
  }
  vRen.render(vale.cena,vCam);
  moedas=moedas.filter(o=>{if(Math.hypot(o.x-s.px,o.y-s.py)<95){api&&api.ouro&&api.ouro(o.v);aviso='+'+o.v+' ouro';at=90;return false}vTexto('●',o.x,o.y,.4,'#ffd23a',18);return true});
  efVoo(dt);
  if(at>0){at--;vTexto(aviso,s.px,s.py,4.2,'#ffe28a')}
  if(up){up--;vTexto('Subiu para o nível '+s.l+'!',s.px,s.py,5,'#ffe28a',18)}
}
{const b=document.createElement('div');b.id='mw_portal';let quer=false,txt='';
  const base='position:fixed!important;left:50%;top:12px;transform:translateX(-50%);z-index:1000000!important;padding:8px 14px;border:2px solid #d9a94a;border-radius:10px;background:#140e08ee;color:#ffe6b0;font:bold 12px Georgia;white-space:nowrap;opacity:1!important;visibility:visible!important;pointer-events:auto!important;';
  const aplica=()=>{const st=base+'display:'+(quer?'block':'none')+'!important';if(b.getAttribute('style')!==st)b.setAttribute('style',st);if(!b.isConnected)document.body.appendChild(b)};
  const atualiza=()=>{const t=s.map=='vale'?'🏡 Vila Aurora':(s.l<20&&!s.vale?'🔒 Vale (nível 20)':'🌋 Vale das Cinzas');if(t!==txt)b.textContent=txt=t;
    const p=document.getElementById('mw_srv'),e=p&&getComputedStyle(p),srv=e&&e.display!='none'&&e.visibility!='hidden'&&+e.opacity>.05;
    const pn=document.getElementById('mw_painel');quer=ativo&&root.style.display!='none'&&!srv&&!(pn&&pn.classList.contains('on'))&&!root.classList.contains('sem')&&!root.classList.contains('fj');aplica()};
  document.body.appendChild(b);atualiza();setInterval(atualiza,500);
  for(const alvo of [root,document.getElementById('mw_painel')])if(alvo)new MutationObserver(atualiza).observe(alvo,{attributes:true,attributeFilter:['class']});
  new MutationObserver(aplica).observe(b,{attributes:true});new MutationObserver(aplica).observe(document.body,{childList:true});
  b.onclick=()=>{if(morto)return;if(s.map!='vale'&&s.l<20&&!s.vale){say('O Vale das Cinzas abre no nível 20.');return}
    moedas=[];fx=[];alvo=ir=null;auto=false;
    if(s.map=='vale'){s.map='vila';s.px=CX;s.py=CY+80;valeSai()}
    else{s.map='vale';s.vale=1;s.px=vPraca.x;s.py=vPraca.y;if(s.q<V0){s.q=V0;s.k=0;s.ok=0}}
    build();atualiza()}}
// ===== FIM VALE =====
// ===== MASMORRA (masmorra.js) =====
let FJ=null;
const JF={cdAtk,get modulo(){return FJ},set modulo(v){FJ=v},get s(){return s},get V(){return V},get mobs(){return mobs},get zonas(){return zonas},set zonas(v){zonas=v},get fx(){return fx},get alvo(){return alvo},set alvo(v){alvo=v},get dir(){return dir},set dir(v){dir=v},get dash(){return dash},get dx(){return dx},get dy(){return dy},get atk(){return atk},get morto(){return morto},get treme(){return treme},set treme(v){treme=v},get ator(){return ator},get cls(){return cls},api,root,c,x,dpr,
 say,ferir,numero,faisca,anel,efZona,efVoo,vChao,vRaio,vLuz,vAnel,vTexto,criaPeer,ajusta,
 sairMapas(){vilaSai();valeSai()},redeOff(){fecharRede();sala=''},devolveHeroi(m){if(cena)cena.add(m)},
 limpa(){mobs=[];zonas=[];parts=[];nums=[];aneis=[];fx=[];moedas=[];alvo=ir=null;auto=guia=false;dx=dy=jx=jy=0;morto=0;stats()},
 revive(p){V.hp=V.max*p;V.mp=Math.max(V.mp,V.mmax*.5);morto=0;lh=null},
 volta(m){morto=0;zonas=[];parts=[];nums=[];aneis=[];fx=[];moedas=[];alvo=ir=null;dx=dy=jx=jy=0;V.hp=V.max;lh=null;sala='';s.map=m;if(m=='vale'){s.px=vPraca.x;s.py=vPraca.y}else{s.px=CX;s.py=CY+80}build()}};
import('./masmorra.js?v=3').then(m=>{FJ=m.iniciarMasmorra(JF);return import('./arena.js?v=1')}).then(m=>{m.iniciarArena(JF)}).catch(e=>console.error(e));
function loop(t){
 if(document.getElementById('game').classList.contains('in-battle')){saiu=true;fechar();return}
 const dt=Math.min(.05,(t-ant)/1000||.016);ant=t;cd-=dt;cdS-=dt;cdD-=dt;
 if(root.style.visibility=='hidden'){requestAnimationFrame(loop);return}
 if(!morto){V.mp=Math.min(V.mmax,V.mp+V.mmax*.05*dt);}barras();
 if(segA&&cd<=0&&s.map!='vila')act();guiar();andar();mini();if(dx||dy)dir=Math.atan2(dx,dy);rede(t);
 for(let i=0;i<3;i++){sk[i]-=dt;const e=$('s'+i).querySelector('i');e.style.display=sk[i]>0?'flex':'none';e.textContent=Math.ceil(sk[i])}
 if(dash>0){dash-=dt;s.px+=Math.sin(dir)*1000*dt;s.py+=Math.cos(dir)*1000*dt}
$('ds').style.opacity=cdD>0?.4:1;
 if(s.map=='forja'){s.px+=dx*330*dt;s.py+=dy*330*dt}else if(s.map=='vale'){s.px=vLim(s.px+dx*330*dt,CX);s.py=vLim(s.py+dy*330*dt,CY)}else{s.px=Math.max(20,Math.min(W-20,s.px+dx*330*dt));s.py=Math.max(40,Math.min(H-25,s.py+dy*330*dt));}
 const m=M[s.map];
 for(const d in m.ex){const [ex,ey]=pos(d);if(Math.hypot(s.px-ex,s.py-ey)<60){const to=m.ex[d];if(!open(to)){s.px+=d=='W'?30:d=='E'?-30:0;s.py+=d=='N'?30:d=='S'?-30:0;if(t>warn){warn=t+2000;say(`🔒 ${M[to].n}: avance na história e chegue ao nível ${LOCK[to][1]}.`)}break}s.map=to;moedas=[];fx=[];
  if(d=='E')s.px=110;if(d=='W')s.px=W-110;if(d=='N')s.py=H-110;if(d=='S')s.py=110;build();return requestAnimationFrame(loop)}}
 if(s.map=='forja'){try{FJ.quadro(t,dt)}catch(e){console.error(e)}requestAnimationFrame(loop);return}
 if(s.map!='vale'){if(!vilaQuadro(t,dt)){try{desenha(dt)}catch(e){}x.setTransform(1,0,0,1,0,0);x.fillStyle='#14100f';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.font=16*dpr+'px Georgia';x.textAlign='center';x.fillText('Carregando...',c.width/2,c.height/2)}requestAnimationFrame(loop);return}vilaSai();if(s.map=='vale'){valeQuadro(t,dt);requestAnimationFrame(loop);return}
 valeSai();
 const z=Math.min(1,Math.max(.55,innerHeight/520))*dpr,cx=Math.max(0,Math.min(W-c.width/z,s.px-c.width/z/2)),cy=Math.max(0,Math.min(H-c.height/z,s.py-c.height/z/2));
 cam0={x:cx,y:cy,z};const tx=treme>0?(Math.random()-.5)*14*z:0,ty=treme>0?(Math.random()-.5)*14*z:0;treme-=dt;
 x.setTransform(z,0,0,z,-cx*z+tx,-cy*z+ty);x.drawImage(bg,0,0);
 const D=[];
 if(guia){const d=destino();if(d){x.setLineDash([14,14]);x.lineDashOffset=-t/30;line(x,'#ffd54fdd',7,s.px,s.py+15,d.x,d.y);x.setLineDash([]);glow(d.x,d.y,50,'#ffd54faa')}}
 zonas=zonas.filter(z2=>{z2.t-=dt;z2.tick-=dt;const rain=z2.tipo=='rain',cor=rain?'#ffb347':'#4ade80';
  x.save();x.translate(z2.x,z2.y);x.scale(1,.6);x.globalCompositeOperation='lighter';
  const g=x.createRadialGradient(0,0,0,0,0,z2.r);g.addColorStop(0,cor+'11');g.addColorStop(.85,cor+'55');g.addColorStop(1,cor+'00');x.fillStyle=g;x.beginPath();x.arc(0,0,z2.r,0,7);x.fill();
  x.strokeStyle=cor;x.lineWidth=3;for(const [r,v] of[[.96,1],[.66,-1.6]]){x.setLineDash([22,14]);x.lineDashOffset=v*t/18;x.beginPath();x.arc(0,0,z2.r*r,0,7);x.stroke()}x.setLineDash([]);
  if(!rain)for(let i=0;i<10;i++){const a=i*.628+t/900,r=z2.r*.8;poly(x,'#86efac',[Math.cos(a-.08)*r,Math.sin(a-.08)*r,Math.cos(a)*r*.7,Math.sin(a)*r*.7-24,Math.cos(a+.08)*r,Math.sin(a+.08)*r])}
  x.restore();
  if(rain)for(let i=0;i<6;i++){const X=z2.x+(Math.random()-.5)*z2.r*1.8,Y=z2.y+(Math.random()-.5)*z2.r;x.globalCompositeOperation='lighter';line(x,'#ff7a1a88',9,X-22,Y-130,X,Y);line(x,'#fff3b0',3,X-14,Y-84,X,Y);x.globalCompositeOperation='source-over';faisca(X,Y,'#ffb347',3,90)}
  else if(Math.random()<.5)faisca(z2.x+(Math.random()-.5)*z2.r,z2.y+(Math.random()-.5)*z2.r*.5,'#86efac',1,40);
  const dentro=mobs.filter(a=>Math.hypot(a.x-z2.x,a.y-z2.y)<z2.r);if(!rain)dentro.forEach(a=>a.lt=t+200);
  if(z2.tick<=0){z2.tick=rain?.4:1;dentro.forEach(a=>bater(a,V.dmg*(rain?.9:.6)));if(rain)treme=.12}return z2.t>0});
 trees.forEach(a=>D.push([a.y,()=>{if(a.rock){const r=a.rock;el(x,a.x+10,a.y,r,r*.35,'#0007');poly(x,'#55565c',[a.x-r,a.y,a.x-r*.5,a.y-r*1.2,a.x+r*.3,a.y-r*1.5,a.x+r,a.y]);poly(x,'#77787e',[a.x-r,a.y,a.x-r*.5,a.y-r*1.2,a.x+r*.3,a.y-r*1.5,a.x-r*.1,a.y])}
  else{x.globalAlpha=Math.abs(a.x-s.px)<60&&s.py<a.y&&s.py>a.y-180?.45:1;x.drawImage(sprites[a.i],a.x-90,a.y-200);x.globalAlpha=1}}]));
 if(s.map=='vila'){[[-380,-160],[390,-170],[-360,330],[370,330]].forEach(([a,b])=>D.push([CY+b,()=>house(CX+a,CY+b)]));
  for(const id in npc){const n=npc[id],q=Q[s.q];D.push([n.y,()=>{hero(n.x,n.y,n.c,0);label((q&&q[1]==id?'❗ ':'')+n.n,n.x,n.y-52)}])}}
 mobs.forEach(a=>{const d=Math.hypot(s.px-a.x,s.py-a.y),al=a.boss?95:48;a.pisca-=dt;a.cd-=dt;
  if(a.bravo&&d>650){a.bravo=0;a.arma=0}
  if(a.bravo&&d>al-8&&!morto){const v=(t-(a.lt||0)<0?.4:1)*(a.boss?1.6:2.1)*95*dt;a.x+=(s.px-a.x)/d*v;a.y+=(s.py-a.y)/d*v}
  if(a.bravo&&d<al&&!morto){if(a.cd<=0&&!a.arma){a.arma=.8}}
  if(a.arma){a.arma-=dt;x.globalAlpha=.3;el(x,a.x,a.y+8,al,al*.55,'#ff2a2a');x.globalAlpha=1;if(a.arma<=0){a.arma=0;a.cd=a.boss?1.2:1;if(Math.hypot(s.px-a.x,s.py-a.y)<al+14)ferir(Math.max((FORCA[m.mob]||FORCA.aranha)[1]*(a.boss?5:3)*100/(100+(V.def||0)),V.max*(a.boss?.2:.08)))}}
  if(a==alvo){x.strokeStyle='#ff4d4d';x.lineWidth=3;x.beginPath();x.ellipse(a.x,a.y+12,a.boss?80:30,a.boss?34:13,0,0,7);x.stroke()}
  if(!a.boss&&a.hp<a.max)D.push([a.y+1,()=>{x.fillStyle='#000c';x.fillRect(a.x-22,a.y-42,44,6);x.fillStyle='#e23b3b';x.fillRect(a.x-21,a.y-41,42*Math.max(0,a.hp/a.max),4)}]);
  D.push([a.y,()=>{if(!a.boss)return mob(a,m.mob,t);x.save();x.translate(a.x,a.y);x.scale(2.8,2.8);mob({x:0,y:0,pisca:a.pisca},m.mob,t);x.restore();x.fillStyle='#000';x.fillRect(a.x-50,a.y-70,100,8);x.fillStyle='#d33';x.fillRect(a.x-50,a.y-70,a.hp/a.max*100,8);label('Rainha Aranha',a.x,a.y-78)}])});
 outros(D,dt);
 D.push([s.py,()=>{el(x,s.px,s.py+18,24,8,'#0007');if(!desenha(dt)&&!ator)hero(s.px,s.py,'#274a7a',dx||dy?t/80:0,1);label('Você',s.px,s.py-80)}]);
 moedas=moedas.filter(o=>{if(Math.hypot(o.x-s.px,o.y-s.py)<95){api&&api.ouro(o.v);aviso='+'+o.v+' ouro';at=90;return false}D.push([o.y,()=>{el(x,o.x,o.y+8,9,3,'#0007');el(x,o.x,o.y,7,8,'#ffd23a');glow(o.x,o.y,24,'#ffcc4466')}]);return true});
 D.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 for(const d in m.ex){const [ex,ey]=pos(d),X=Math.max(70,Math.min(W-70,ex)),Y=Math.max(50,Math.min(H-20,ey));glow(X,Y,90,'#7a5cff88');label((open(m.ex[d])?'':'🔒 Nv '+LOCK[m.ex[d]][1]+' ')+M[m.ex[d]].n,Math.max(100,Math.min(W-100,X)),Y)}
 if(s.map=='vila')for(const [a,b] of[[-230,-20],[230,-20],[-150,150],[150,150]]){line(x,'#2a1d12',6,CX+a,CY+b,CX+a,CY+b-45);glow(CX+a,CY+b-50,70+Math.random()*6,'#ff9a3077')}
 if(up){up--;label('Subiu para o nível '+s.l+'!',s.px,s.py-75)}
 fx=fx.filter(f=>{f.t+=dt*5;const p=Math.min(1,f.t),a=Math.atan2(f.by-f.ay,f.bx-f.ax),X=f.ax+(f.bx-f.ax)*p,Y=f.ay+(f.by-f.ay)*p;line(x,f.cor,4,X-Math.cos(a)*22,Y-Math.sin(a)*22,X,Y);glow(X,Y,16,'#ffdd7788');return f.t<1});
 if(at>0){at--;label(aviso,s.px,s.py-100)}
 if(hit){hit--;glow(s.px,s.py,70,'#ffe6a044')}
 x.globalCompositeOperation='lighter';
 aneis=aneis.filter(o=>{o.t-=dt;const p=1-o.t/o.T;x.globalAlpha=Math.max(0,1-p);x.strokeStyle=o.cor;x.lineWidth=8*(1-p)+1;x.beginPath();x.ellipse(o.x,o.y,o.r*p+4,(o.r*p+4)*.6,0,0,7);x.stroke();return o.t>0});
 parts=parts.filter(o=>{o.t-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=220*dt;x.globalAlpha=Math.max(0,Math.min(1,o.t*2.5));el(x,o.x,o.y,o.r,o.r,o.cor);return o.t>0});
 x.globalCompositeOperation='source-over';x.globalAlpha=1;
 nums=nums.filter(o=>{o.t-=dt;o.y-=45*dt;x.globalAlpha=Math.max(0,Math.min(1,o.t*2));x.font='bold 19px Georgia';x.textAlign='center';x.lineWidth=4;x.strokeStyle='#000';x.strokeText(o.v,o.x,o.y);x.fillStyle=o.cor;x.fillText(o.v,o.x,o.y);return o.t>0});x.globalAlpha=1;
 x.setTransform(1,0,0,1,0,0);const sx=(s.px-cx)*z,sy=(s.py-cy)*z,far=Math.max(c.width,c.height)*.75;
 const v=x.createRadialGradient(sx,sy,90,sx,sy,far);v.addColorStop(0,'#0000');v.addColorStop(1,s.map=='caverna'?'#000e':'#02060ac0');x.fillStyle=v;x.fillRect(0,0,c.width,c.height);
 requestAnimationFrame(loop)}
build();portal();

const ic=cls=='warrior'?['warrior_pull','warrior_shield','warrior_ult']:['archer_multishot','archer_trap','archer_rain'],nm=cls=='warrior'?['Giro','Lama','Fúria']:['3 Flechas','Armadilha','Chuva'];
[0,1,2].forEach(i=>$('s'+i).innerHTML='<img src="./assets/skills/'+ic[i]+'.png"><b>'+nm[i]+'</b><u>'+MP[i]+'</u><i></i>');
$('a').innerHTML=img('ataque')+'<b>ATACAR</b>';$('ds').innerHTML=img('dash');
const painel=$('painel'),grade=$('grade'),atalhos=$('atalhos');
const clica=fn=>{const o=document.querySelector('[onclick^="'+fn+'"]');if(o)o.click();else if(typeof window[fn]=='function')window[fn]();else say('Indisponível agora.')};
const botao=(onde,[icone,nome,fn])=>{const b=document.createElement('button');b.className='mbt';b.dataset.i=icone;b.innerHTML=img(icone)+'<span>'+nome+'</span>';b.onclick=()=>{painel.classList.remove('on');ir=alvo=null;auto=false;typeof fn=='string'?clica(fn):fn()};onde.appendChild(b)};
if(!window._fs){window._fs=1;document.addEventListener('pointerup',()=>{if(!document.fullscreenElement)tela()},true)}const tela=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch(e){}};
[['mochila','Mochila','openEquipFromLobby'],['loja','Loja','openShopFromLobby'],['asas','Asas e Skins','openQuickSkinWingModal'],['forja','Forja','openForgeFromLobby'],['montaria','Montarias','openMyMountsModal'],['perfil','Perfil','openMyProfileModal'],
['online','1x1 e 3x3','openOnlineModal'],['torre','Torre','openTowerModal'],['chefe','Chefe Diário','startDailyBoss'],['cla','Clã','openClanModal'],['amigos','Amigos','openFriendsModal'],['rank','Ranking','openRankingModal'],
['checkin','Check-in','openCheckinFromLobby'],['eventos','Eventos','openEventsFromLobby'],['config','Ajustes','openCfgModal'],['vila','Ir à Vila',()=>{s.map='vila';s.px=CX;s.py=CY+80;moedas=[];fx=[];build()}],['tela','Tela cheia',tela]].forEach(a=>botao(grade,a));

[['mochila','Mochila','openEquipFromLobby'],['loja','Loja','openShopFromLobby'],['online','1x1 Online','openOnlineModal']].forEach(a=>botao(atalhos,a));for(const b of atalhos.children)if(b.dataset.i!='online')b.style.display='none';
{const b=document.createElement('button');b.textContent='🎁 DROP';b.style.cssText='right:240px;top:12px;padding:8px 12px;border:2px solid #ffe2a0;border-radius:10px;background:#3a2410;font-weight:900;z-index:12';b.onclick=()=>window.abrirDrops&&window.abrirDrops();root.appendChild(b)}
{const b=document.createElement('button');b.innerHTML='\ud83d\udc79<br>Chef\u00e3o';b.style.cssText='position:absolute;right:70px;top:6px;width:62px;padding:4px 0;border:2px solid #d9a93f;border-radius:10px;background:#5a1414;color:#fff;font-weight:900;font-size:10px;z-index:12';b.onclick=()=>say('Chef\u00e3o: em breve');root.appendChild(b)}
{const b=document.createElement('button');b.innerHTML='\ud83c\udff9<br>Arena';b.style.cssText='position:absolute;right:138px;top:46px;width:62px;padding:4px 0;border:2px solid #d9a93f;border-radius:10px;background:#143a5a;color:#fff;font-weight:900;font-size:10px;z-index:12';b.onclick=()=>window.abrirArena&&window.abrirArena();root.appendChild(b)}
{const b=document.createElement('button');b.innerHTML='\u2694\uFE0F<br>Masmorra';b.style.cssText='position:absolute;right:138px;top:6px;width:62px;padding:4px 0;border:2px solid #d9a93f;border-radius:10px;background:#3a2410;color:#fff;font-weight:900;font-size:10px;z-index:12';b.onclick=()=>window.abrirMasmorra&&window.abrirMasmorra();root.appendChild(b)}
{const st=document.createElement('style');st.textContent='#mw_q.ok{background:#146b2cf2;border-left-color:#7dff9b;animation:mwok .8s ease-in-out infinite alternate}#mw_q.ok small{color:#d8ffe0}@keyframes mwok{to{box-shadow:0 0 16px #7dff9b}}#mnRoot.sj #mw_joy{opacity:0}#mnRoot.sh #mw_a,#mnRoot.sh #mw_s0,#mnRoot.sh #mw_s1,#mnRoot.sh #mw_s2,#mnRoot.sh #mw_ds{visibility:hidden}';root.appendChild(st);
let o={};try{o=JSON.parse(localStorage.getItem('mw_hud'))||{}}catch(e){}
const g=document.createElement('button');g.textContent='⚙️';g.style.cssText='left:270px;top:10px;width:36px;height:36px;border-radius:50%;border:2px solid #d9a94a;background:#140e08dd;font-size:17px;z-index:12';
const p=document.createElement('div');p.style.cssText='position:absolute;display:none;left:270px;top:52px;z-index:13;padding:8px;background:#140e08f5;border:2px solid #c9a25a;border-radius:12px;width:210px';
const pinta=()=>{let h=document.getElementById('hudOp');if(!h){h=document.createElement('style');h.id='hudOp';document.head.appendChild(h)}let css='';p.innerHTML='';for(const [k,n,alvo] of [['oj','Joystick','#mnRoot #mw_joy'],['oh','Habilidades','#mnRoot #mw_a,#mnRoot #mw_ds,#mnRoot #mw_s0,#mnRoot #mw_s1,#mnRoot #mw_s2']]){const v=o[k]??100;css+=alvo+'{opacity:'+v/100+'!important}';const b=document.createElement('button');b.textContent=n+': '+v+'%';b.style.cssText='position:static;display:block;width:100%;margin:4px 0;padding:9px;border-radius:8px;border:1px solid #c9a25a;background:#241a0e;color:#fff;font-size:13px';b.onclick=()=>{o[k]=v===100?60:v===60?30:v===30?0:100;try{localStorage.setItem('mw_hud',JSON.stringify(o))}catch(e){}pinta()};p.append(b)}h.textContent=css};
pinta();g.onclick=()=>{p.style.display=p.style.display=='none'?'block':'none'};root.append(g,p)}
$('mn').innerHTML=img('menu');$('mn').onclick=()=>painel.classList.toggle('on');$('x').onclick=()=>painel.classList.remove('on');
root.addEventListener('pointerup',()=>{if(!document.fullscreenElement&&matchMedia('(pointer:coarse)').matches)tela()});
const gira=()=>{$('gira').style.display=innerHeight>innerWidth?'flex':'none'};addEventListener('resize',gira);gira();
$('gira').onclick=async()=>{await tela();setTimeout(gira,500)};
let visual='';
const aparece=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>40&&r.height>40&&c.display!='none'&&c.visibility!='hidden'&&+c.opacity>.05};
const cobre=()=>{for(const i of ['equipModal','forgeModal','shopModal','checkinModal','sellConfirmModal','buyConfirmModal','toast']){const m=document.getElementById(i);if(m&&m.parentNode!==document.body)document.body.appendChild(m)}const v=[...document.querySelectorAll('.modal.show:not(#modePicker):not(#equipModal):not(#forgeModal):not(#shopModal):not(#checkinModal):not(#sellConfirmModal):not(#buyConfirmModal),#quickSkinWingModal.show')].some(aparece)?'hidden':'';if(root.style.visibility!=v){root.style.visibility=v;if(v){ir=alvo=null;auto=false;dx=dy=0}}};
setInterval(()=>{if(ativo)cobre()},400);
new MutationObserver(cobre).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
setInterval(()=>{if(!ativo)return;const v=api&&api.getSave&&api.getSave();if(!v)return;api.nivel&&api.nivel(s.l);const k=JSON.stringify([v.equippedSkin,v.equippedWing,v.gender,v.equipment,v.equippedMount,v.level]);if(visual&&k!=visual){criarHeroi();stats()}visual=k;
 const ev=atalhos.querySelector('[data-i=online] span'),vivo=window.eventSchedule&&window.eventSchedule.getStatus().state==='live';ev.textContent=vivo?'AO VIVO':'1x1 Online';ev.style.color=vivo?'#ff6b6b':''},1000);

 function desenha(dt){
  if(!ator||!ren)return false;
  let pronto=false;ator.mesh.traverse(n=>{if(n.isSkinnedMesh)pronto=true;if(n.isMesh&&!n.userData.luz){n.userData.luz=1;for(const m of [].concat(n.material)){m.metalness=0;m.roughness=.8;if(m.map){m.emissive.set(0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=.6}m.needsUpdate=true}}});
  ator.mesh.rotation.y=dir;const mv=!!(dx||dy)||dash>0;ator.update(dt,mv,false,mv?1:0);ren.render(cena,cam);
  if(pronto)x.drawImage(ren.domElement,s.px-73,s.py+18-105,147,147);x.fillStyle='#fff';x.font='14px sans-serif';x.fillText('h:'+[pronto,ator.mesh.parent===cena,ator.mesh.visible,ator.mesh.children.length,Math.round(ator.mesh.position.y*10)/10,ren.getContext().isContextLost()].join(' '),s.px-80,s.py+45);
  return pronto}
 retomar=()=>{ant=performance.now();requestAnimationFrame(loop)};
}
let saiu=false;
setInterval(()=>{const g=document.getElementById('game');if(saiu&&g&&!g.classList.contains('in-battle')&&!document.querySelector('.modal.show')){saiu=false;window.MundoNovo.abrir()}},800);
window.MundoNovo={abrir(salvo){
 if(ativo)return;
 if(salvo&&salvo.cls)cls=salvo.cls;
 const novo=!root;
 if(novo){const st=document.createElement('style');st.textContent="#mnRoot{position:fixed;inset:0;z-index:999999;overflow:hidden;background:#0b0f0c;font:13px Georgia,serif;color:#f1e3bd;touch-action:none;user-select:none;-webkit-user-select:none}\n#mnRoot>canvas{display:block}#mnRoot img{pointer-events:none}#mnRoot button{position:absolute;border:0;background:none;color:inherit;font:inherit;padding:0}\nbody.mn-on .modal:not(#modePicker),body.mn-on #quickSkinWingModal,body.mn-on #toast{z-index:1000000!important}body.mn-on #modePicker{display:none!important}\n#mw_st{position:absolute;left:8px;top:8px;display:flex;gap:6px;align-items:center;pointer-events:none}\n#mw_lv{width:52px;height:58px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:linear-gradient(#ffe9a8,#a86a1c);display:flex;align-items:center;justify-content:center}\n#mw_lv div{width:44px;height:50px;clip-path:inherit;background:radial-gradient(#3b2a12,#100b06);display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 8px sans-serif}#mw_nv{font:900 21px Georgia;color:#ffe08a}\n.mbar{position:relative;width:170px;height:13px;margin:2px 0;background:#000b;border:1px solid #c9a25a;border-radius:3px 9px 9px 3px;overflow:hidden}.mbar div{height:100%}.mbar span{position:absolute;inset:0;text-align:center;font:700 9px/13px sans-serif;text-shadow:0 1px 2px #000}\n#mw_hpb{background:linear-gradient(#ff7a6b,#a3121a)}#mw_mpb{background:linear-gradient(#6fc3ff,#1747a8)}#mw_xpb{background:linear-gradient(#e9ff8f,#7a9a16)}.mbar.x{height:4px}\n#mw_nome{font-weight:700;text-shadow:0 1px 3px #000}.mmo{font:700 10px sans-serif;text-shadow:0 1px 3px #000}.mmo img{width:12px;height:12px;vertical-align:-2px;margin-right:2px}\n#mw_q{position:absolute;left:8px;top:92px;max-width:235px;padding:6px 12px 7px 10px;background:linear-gradient(90deg,#1a120aee,#1a120a22);border-left:3px solid #f0b942;border-radius:4px;font-size:12px;cursor:pointer}#mw_q small{color:#f0b942}\n#mnRoot #mw_mn{right:8px;top:6px;width:52px;height:52px}#mw_mn img{width:100%}\n#mw_atalhos{position:absolute;right:66px;top:6px;display:flex;gap:4px}\n#mnRoot .mbt{position:static;display:flex;flex-direction:column;align-items:center;font:700 10px sans-serif;text-shadow:0 1px 3px #000}.mbt img{width:46px;height:46px;filter:drop-shadow(0 3px 4px #000a)}.mbt:active img,#mnRoot .mwab:active,#mnRoot #mw_a:active{transform:scale(.9)}\n#mw_painel{position:absolute;inset:0;z-index:12;display:none;background:#070504e6;overflow-y:auto;touch-action:pan-y;text-align:center;padding:6px 12px}#mw_painel.on{display:block}\n#mw_painel>img{width:min(240px,50%);display:block;margin:auto}#mw_grade{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;max-width:640px;margin:4px auto}#mw_grade .mbt img{width:54px;height:54px}#mnRoot #mw_x{right:12px;top:8px;font-size:30px;width:44px;height:44px}\n#mnRoot #mw_a{right:16px;bottom:18px;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 35% 28%,#ffd07b,#c9480f 68%,#5a1a04);border:3px solid #ffe2a0;box-shadow:0 0 0 3px #5a3a10,0 0 22px #ff7828aa}#mw_a img{width:56px;height:56px;display:block;margin:4px auto 0}#mw_a b{font:900 9px sans-serif;letter-spacing:1px}\n#mnRoot .mwab{width:60px;height:60px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 30% 25%,#35507a,#111b30 70%,#05080f);border:2px solid #ffe2a0;box-shadow:0 0 0 2px #5a3a10,0 0 14px #5aa8ff66}.mwab img{width:36px;height:36px;display:block;margin:3px auto 0}.mwab b{font:700 8px sans-serif}\n.mwab u{position:absolute;left:0;right:0;top:1px;text-decoration:none;font:800 8px sans-serif;color:#7fd0ff}.mwab.sem{filter:grayscale(.8) brightness(.6)}.mwab i{position:absolute;inset:0;background:#000b;display:none;align-items:center;justify-content:center;font:800 20px sans-serif}\n#mnRoot #mw_s0{right:118px;bottom:12px}#mnRoot #mw_s1{right:112px;bottom:82px}#mnRoot #mw_s2{right:42px;bottom:122px}#mnRoot #mw_ds{right:188px;bottom:12px;width:52px;height:52px}#mw_ds img{width:100%}\n#mnRoot #mw_d{position:absolute;left:14px;right:260px;bottom:14px;display:none;z-index:5;padding:10px 14px;background:#140e08f2;border:1px solid #c9a25a;border-radius:10px}\n#mnRoot #mw_m{position:absolute;display:none;left:25%;right:25%;top:25%;text-align:center;z-index:9;padding:14px;background:#140e08f5;border:2px solid #c9a25a;border-radius:12px}#mnRoot #mw_m button{position:static;margin:10px 6px 0;padding:10px 16px;border:1px solid #c9a25a;border-radius:8px;background:#3a2710}\n#mw_gira{position:absolute;inset:0;z-index:20;background:#0b0f0cf7;display:none;align-items:center;justify-content:center;text-align:center;font-size:20px;padding:30px}";document.head.appendChild(st);
  root=document.createElement('div');root.id='mnRoot';root.innerHTML="<canvas id=\"mw_c\"></canvas><div id=\"mw_st\"><div id=\"mw_lv\"><div>NÍVEL<span id=\"mw_nv\">1</span></div></div><div><div id=\"mw_nome\">Herói</div><div class=\"mbar \"><div id=\"mw_hpb\"></div><span id=\"mw_hpt\"></span></div><div class=\"mbar \"><div id=\"mw_mpb\"></div><span id=\"mw_mpt\"></span></div><div class=\"mbar x\"><div id=\"mw_xpb\"></div></div><div class=\"mmo\"><img src=\"./assets/ui/coin.webp\"><span id=\"mw_ouro\">0</span> &nbsp;<img src=\"./assets/ui/diamond.webp\"><span id=\"mw_dia\">0</span></div></div></div><div id=\"mw_q\"></div><div id=\"mw_atalhos\"></div><button id=\"mw_mn\"></button><button id=\"mw_a\"></button><button id=\"mw_s0\" class=\"mwab\"></button><button id=\"mw_s1\" class=\"mwab\"></button><button id=\"mw_s2\" class=\"mwab\"></button><button id=\"mw_ds\"></button><div id=\"mw_d\"></div><div id=\"mw_m\">📜 <span></span><br><button id=\"mw_mok\">Aceitar e ir</button><button id=\"mw_mno\">Depois</button></div><div id=\"mw_painel\"><img src=\"./assets/mundo/logo.png\"><button id=\"mw_x\">✕</button><div id=\"mw_grade\"></div></div><div id=\"mw_gira\">📱↻<br>Toque para continuar</div>";document.body.appendChild(root)}
 root.style.display='block';document.body.classList.add('mn-on');ativo=true;
 criarHeroi();if(novo)iniciar();retomar();
}};
})();

// FIX_ARMAS_MUNDONOVO
(function(){
  if (typeof window === "undefined") return;
  function fixWeaponTree(root){
    if (!root || typeof root.traverse !== "function") return;
    root.traverse(function(obj){
      const n = String((obj && obj.name) || "").toLowerCase();
      const isW = /arma|weapon|arco|espada|bow|sword|hand_r|mao_r/.test(n);
      if (isW || obj.userData && obj.userData.isWeapon){
        obj.visible = true;
        obj.frustumCulled = false;
        if (obj.scale && (obj.scale.x === 0 || obj.scale.y === 0 || obj.scale.z === 0)){
          obj.scale.set(1,1,1);
        }
        const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
        for (const m of mats){
          if (!m) continue;
          if (typeof m.opacity === "number" && m.opacity < 0.15) m.opacity = 1;
          m.depthWrite = true;
          m.needsUpdate = true;
        }
      }
    });
  }
  setInterval(function(){
    try {
      const sc = window.scene || window._scene || (window.world3D && window.world3D.scene);
      if (sc) fixWeaponTree(sc);
      const pl = window.player || window.hero || window.jogador;
      if (pl) fixWeaponTree(pl);
    } catch (_) {}
  }, 600);
})();

// FIX_ARMAS_MUNDONOVO_V2
setInterval(function(){
  try {
    const roots = [window.scene, window._scene, window.player, window.hero, window.jogador, window.world3D && window.world3D.scene].filter(Boolean);
    for (const r of roots) {
      if (typeof r.traverse !== "function") continue;
      r.traverse(function(o){
        const nm = String((o && o.name) || "").toLowerCase();
        if (/arco|espada|arma|weapon|bow|sword|hand_r|mao_r/.test(nm) || (o.userData && (o.userData.isWeapon || o.userData.slot === "weapon"))) {
          o.visible = true;
          o.frustumCulled = false;
          if (o.scale && (o.scale.x < 0.01 || o.scale.y < 0.01 || o.scale.z < 0.01)) o.scale.set(1,1,1);
        }
      });
    }
  } catch(_) {}
}, 400);

// DIAGNOSTICO: so aparece se o mapa falhar
(function(){let erro='',ruim=0,box;
addEventListener('error',e=>{erro=String(e.message)+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno});
setInterval(()=>{const r=document.getElementById('mnRoot'),g=document.getElementById('game'),login=[...document.querySelectorAll('.modal.show:not(#modePicker)')].map(e=>e.id);
 const sumiu=r&&(r.style.display=='none'||r.style.visibility=='hidden')&&!login.length;ruim=sumiu?ruim+1:0;
 if(ruim<4){if(box){box.remove();box=null}return}
 if(!box){box=document.createElement('div');box.style.cssText='position:fixed;left:8px;top:8px;right:8px;z-index:2147483647;background:#000;color:#0f0;font:12px monospace;padding:8px';document.body.appendChild(box)}
 box.style.display='none';box.textContent='MAPA OCULTO display='+r.style.display+' vis='+r.style.visibility+' batalha='+(g&&g.classList.contains('in-battle'))+' erro='+(erro||'-')},1000)})();

/* qArrow */
(function(){
var c=document.createElement('style');
c.textContent='#mw_q,#q{max-width:200px!important;font-size:12px!important;line-height:1.3!important;padding:6px 8px!important}#mw_q *,#q *{font-size:12px!important}#mw_q.ok,#q.ok{background:rgba(24,100,48,.75)!important}#qArrow{width:30px;height:38px;border:1px solid #d9a94a;border-radius:8px;background:rgba(20,16,10,.8);color:#fff;font-size:15px;padding:0}#qArrow.ok{background:#1f8a42}';
document.head.appendChild(c);
var off=false;try{off=localStorage.getItem('qOff')==='1'}catch(e){}
var b=document.createElement('button');b.id='qArrow';
b.onclick=function(e){e.stopPropagation();off=!off;try{localStorage.setItem('qOff',off?'1':'0')}catch(x){}up()};
function up(){
 var q=document.getElementById('mw_q')||document.getElementById('q');
 if(!q){b.remove();return}
 if(b.parentNode!==q.parentNode)q.parentNode.appendChild(b);
 var s=getComputedStyle(q);
 q.style.visibility=off?'hidden':'';
 b.style.display=s.display==='none'?'none':'';
 b.style.position=s.position==='fixed'?'fixed':'absolute';
 b.style.zIndex=s.zIndex==='auto'?5:s.zIndex;
 b.style.left=(off?q.offsetLeft:q.offsetLeft+q.offsetWidth+4)+'px';
 b.style.top=q.offsetTop+'px';
 b.textContent=off?'▶':'◀';
 b.classList.toggle('ok',q.classList.contains('ok'));
}
setInterval(up,400);
})();

;/* hudExtra */
(function(){
var st=document.createElement('style');
st.textContent='#mnRoot #mw_pot{left:calc(50% - 58px)!important;right:auto!important}.hx{position:absolute;z-index:11;padding:0;color:#fff;font:700 9px sans-serif;text-shadow:0 1px 2px #000;border:2px solid #d9a94a;background:#2a1c0c;touch-action:none}.hx b{display:block;font-size:22px;line-height:24px}#hxSc{width:52px;height:52px;border-radius:50%}#hxEv,#hxRc{right:8px;width:52px;height:52px;border-radius:12px}#hxEv{top:66px}#hxRc{top:124px;background:linear-gradient(135deg,#8b0f0f,#ff7a00,#ffd23f);animation:hxP 1s ease-in-out infinite alternate}#hxRc b{animation:hxW .9s ease-in-out infinite}@keyframes hxP{from{transform:scale(1);box-shadow:0 0 4px #ff8a00}to{transform:scale(1.09);box-shadow:0 0 18px 5px #ffd23f}}@keyframes hxW{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}}';
document.head.appendChild(st);
var n=5;try{var v=localStorage.getItem('mw_scroll');if(v!==null)n=+v}catch(e){}
function botao(id,fn){var b=document.createElement('button');b.id=id;b.className='hx';b.onpointerdown=function(e){e.preventDefault();e.stopPropagation()};b.onclick=function(e){e.stopPropagation();fn()};return b}
function abrir(f,modal){var m=document.getElementById(modal);if(m&&m.parentNode!==document.body)document.body.appendChild(m);if(window[f])window[f]()}
var espera=0;
var sc=botao('hxSc',function(){
 if(n<=0||Date.now()<espera)return;
 var vila=Array.from(document.querySelectorAll('#mnRoot button')).find(function(b){return b.textContent.indexOf('Ir à Vila')>=0});
 if(!vila)return;
 espera=Date.now()+3000;vila.click();n--;try{localStorage.setItem('mw_scroll',n)}catch(e){}pinta();
});
var ev=botao('hxEv',function(){abrir('openEventsFromLobby','eventsModal')});ev.innerHTML='<b>🎉</b>Evento';
var rc=botao('hxRc',function(){abrir('openFirstRecharge','firstRechargeModal')});rc.innerHTML='<b>🎁</b>1ª Recarga';
function pinta(){sc.innerHTML='<b>📜</b>x'+n;sc.style.opacity=n?1:.4}
pinta();
setInterval(function(){
 var root=document.getElementById('mnRoot'),pot=document.getElementById('mw_pot');
 if(!root)return;
 if(ev.parentNode!==root)root.append(sc,ev,rc);
 if(pot){sc.style.left=(pot.offsetLeft+pot.offsetWidth+10)+'px';sc.style.top=pot.offsetTop+'px'}
},400);
})();

;/* hudFix */
(function(){
var st=document.createElement('style');
st.textContent='#mnRoot #mw_pot,#mnRoot #hxSc{position:absolute!important;top:auto!important;left:auto!important;bottom:10px!important;width:52px!important;height:64px!important;margin:0!important;padding:0!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-end!important;background:none!important;border:0!important;box-shadow:none!important;font:13px serif!important}#mnRoot #mw_pot{right:300px!important}#mnRoot #hxSc{right:362px!important}#mnRoot #hxSc b{font-size:30px!important;line-height:40px!important}#mnRoot #hxEv{display:none!important}#mnRoot #hxAg,#mnRoot #hxRc{top:64px!important;width:44px!important;height:38px!important;border-width:1px!important;border-radius:9px!important;box-sizing:border-box!important}#mnRoot #hxRc{right:8px!important;font:700 7px sans-serif!important;letter-spacing:-.2px;white-space:nowrap}#mnRoot #hxRc b{font-size:16px!important;line-height:19px!important}#mnRoot #hxAg{right:58px!important}#mnRoot #hxAg span{font-size:16px!important;line-height:19px!important}#mnRoot #mw_painel{z-index:1000002!important;background:radial-gradient(circle at 50% 30%,#1d2740,#070a14 78%)!important}#mnRoot #mw_painel>img{margin:3vh auto 5vh}#mnRoot #mw_grade{max-width:700px;gap:14px 8px}#mnRoot #mw_grade .mbt{font-size:13px}#mnRoot #mw_grade .mbt img{width:76px;height:76px}#hxAg::after{content:"Evento";font:700 8px sans-serif}';
document.head.appendChild(st);
var d=document.createElement('div');d.id='hxAg';
d.style.cssText='position:absolute;right:8px;top:66px;width:52px;height:52px;box-sizing:border-box;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;border:2px solid #d9a94a;border-radius:12px;background:#2a1c0c;color:#fff;text-shadow:0 1px 2px #000;touch-action:none';
d.innerHTML='<span style="font-size:22px;line-height:26px">🎉</span>';
d.onpointerdown=function(e){e.preventDefault();e.stopPropagation()};
d.onclick=function(e){e.stopPropagation();var m=document.getElementById('eventsModal');if(m&&m.parentNode!==document.body)document.body.appendChild(m);if(window.openEventsFromLobby)window.openEventsFromLobby()};
setInterval(function(){var r=document.getElementById('mnRoot');if(!r)return;if(d.parentNode!==r)r.appendChild(d);d.style.setProperty('display',r.classList.contains('fj')?'none':'flex','important');d.style.setProperty('visibility',r.style.visibility=='hidden'?'hidden':'visible','important');d.style.setProperty('opacity','1','important')},400);
})();
