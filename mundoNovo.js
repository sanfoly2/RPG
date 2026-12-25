// Mundo Aberto (mapa do mundo4 + personagem 3D do jogo)
(function(){
'use strict';
let root,ativo=false,api,ator,cls='archer',ren,cena,cam,dir=0,dash=0,cd=0,cdS=0,cdD=0,ant=0,fx=[],moedas=[],aviso='',at=0,retomar;
function fechar(){ativo=false;root.style.display='none';document.body.classList.remove('mn-on')}
function criarHeroi(){
 ator=null;api=window.EPICOS_WORLD_API;if(!api||!api.THREE)return;
 try{const T=api.THREE;
  if(!ren){ren=new T.WebGLRenderer({alpha:true,antialias:true});ren.setSize(320,320,false);
   cam=new T.OrthographicCamera(-1.9,1.9,1.9,-1.9,.1,50);cam.position.set(0,5,6);cam.lookAt(0,1,0)}
  cena=new T.Scene();cena.add(new T.HemisphereLight(0xffffff,0x556044,2.2));const l=new T.DirectionalLight(0xfff0d0,1.6);l.position.set(3,8,6);cena.add(l);
  ator=api.createArcher({characterClass:cls});cena.add(ator.mesh);
  try{api.vestir(ator)}catch(e){console.warn(e)}
 }catch(e){console.warn(e);ator=null}
}
function iniciar(){

 const barra=root.querySelector('#mnBarra');
 [['openEventsFromLobby','Eventos'],['openRankingModal','Rank'],['openFriendsModal','Amigos'],['openShopFromLobby','Loja'],['openCheckinFromLobby','Check-in'],['openClanModal','Clã']].forEach(([fn,nome])=>{
  const o=document.querySelector('[onclick^="'+fn+'"]'),img=o&&o.querySelector('img'),bt=document.createElement('button');bt.id='mn_'+fn;
  bt.innerHTML=(img?'<img src="'+img.src+'">':'')+'<span>'+nome+'</span>';bt.onclick=()=>o&&o.click();barra.appendChild(bt)});

const $=i=>document.getElementById('mw_'+i),c=$('c'),x=c.getContext('2d');
const W=2200,H=1600,CX=W/2,CY=H/2;
const M={
 vila:{n:'Vila Aurora',g:'#34482a',ex:{E:'floresta'},tr:60},
 floresta:{n:'Floresta Sombria',g:'#243520',ex:{W:'vila',N:'caverna',S:'pantano',E:'ruinas'},mob:'aranha',tr:150},
 caverna:{n:'Caverna Fria',g:'#2a2c33',ex:{S:'floresta'},mob:'morcego',tr:0},
 pantano:{n:'Pântano Podre',g:'#2c3624',ex:{N:'floresta'},mob:'sapo',tr:70},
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
const CAP=[[0,'O cristal partido'],[6,'Vozes na caverna'],[12,'O pântano'],[19,'As ruínas'],[25,'O sétimo fragmento']];
const LOCK={floresta:[2,2],caverna:[6,5],pantano:[12,9],ruinas:[19,14]};
const XP={aranha:10,morcego:14,sapo:18,esqueleto:24};
const need=l=>60+20*l;
function gain(v){s.xp+=v;while(s.xp>=need(s.l)){s.xp-=need(s.l);s.l++;up=150}}
const open=id=>{const k=LOCK[id];return !k||(s.q>=k[0]&&s.l>=k[1])};
let up=0,warn=0;
const npc={anciao:{x:CX-170,y:CY-90,c:'#4d3a78',n:'Ancião Toren'},mira:{x:CX+200,y:CY-110,c:'#8a3b2c',n:'Mira'},bram:{x:CX-230,y:CY+120,c:'#3d5a4a',n:'Capitão Bram'}};
let s={q:0,k:0,l:1,xp:0,map:'vila',px:CX,py:CY+80};
try{Object.assign(s,JSON.parse(localStorage.getItem('mundo4')))}catch(e){}
const save=()=>{try{localStorage.setItem('mundo4',JSON.stringify(s))}catch(e){}};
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
 bg=cv(W,H);const g=bg.getContext('2d');g.fillStyle=m.g;g.fillRect(0,0,W,H);
 for(let i=0;i<700;i++)el(g,R(0,W),R(0,H),R(20,80),R(10,45),R()<.5?'#0000001a':'#c8b47012');
 for(let i=0;i<14000;i++){const X=R(0,W),Y=R(0,H);line(g,R()<.5?'#9bb06a40':'#05100560',1.5,X,Y,X+R(-3,3),Y-R(3,9))}
 for(const d in m.ex){const [ex,ey]=pos(d);for(const [w,col] of [[110,'#4a3c28'],[80,'#6b583a']])line(g,col,w,CX,CY,ex,ey)}
 for(let i=0;i<500;i++){const X=R(0,W),Y=R(0,H),r=R(2,8);el(g,X+2,Y+3,r,r*.6,'#0006');el(g,X,Y,r,r*.7,'#77736a')}
 if(s.map=='pantano')for(let i=0;i<22;i++){const X=R(100,2100),Y=R(100,1500);el(g,X,Y,110,60,'#1a2a20');el(g,X,Y,92,48,'#2f4a38')}
 if(s.map=='vila'){el(g,CX,CY,230,160,'#6e675a');for(let i=0;i<500;i++){const a=R(0,7),r=Math.sqrt(R());el(g,CX+Math.cos(a)*r*220,CY+Math.sin(a)*r*150,11,7,R()<.5?'#7f786a':'#5c564b')}}
 trees=[];while(trees.length<m.tr){const X=R(40,W-40),Y=R(120,H);if(Math.abs(X-CX)>130&&Math.abs(Y-CY)>130&&(s.map!='vila'||Math.hypot(X-CX,Y-CY)>520))trees.push({x:X,y:Y,i:(R(0,4))|0})}
 if(s.map=='caverna'||s.map=='ruinas')for(let i=0;i<60;i++){const X=R(40,W-40),Y=R(80,H);if(Math.abs(X-CX)>110&&Math.abs(Y-CY)>110)trees.push({x:X,y:Y,rock:R(25,60)})}
 mobs=m.mob?Array.from({length:18},spawn):[];if(s.map=='floresta'&&Q[s.q]&&Q[s.q][0]=='chefe'){mobs.push({x:CX,y:CY-350,hp:30,boss:1});say('Rainha Aranha: Quem ousa pisar no meu ninho?')}hud();save()
}
const pos=d=>({N:[CX,0],S:[CX,H],E:[W,CY],W:[0,CY]})[d];
function spawn(){let a,b;do{a=Math.random()*(W-200)+100;b=Math.random()*(H-200)+100}while(Math.hypot(a-s.px,b-s.py)<400);return{x:a,y:b,hp:2}}
let fila=[];const show=()=>{const t=fila.shift();$('d').textContent=t?t+' ▸':'';$('d').style.display=t?'block':'none'};const say=t=>{fila=t.split('|');show()};$('d').onclick=show;
function hud(){const q=Q[s.q],cap=CAP.filter(c=>s.q>=c[0]).length;
 let t=q?`Cap. ${cap}: ${CAP[cap-1][1]}<br>${q[2]}`+(q[0]!='talk'?` (${s.k}/${q[1]})`:''):'Saga concluída';
 const alvo=q&&Object.keys(M).find(i=>M[i].mob==q[0]);
 if(alvo&&!open(alvo))t+=`<br>🔒 Chegue ao nível ${LOCK[alvo][1]} caçando monstros`;
 $('q').innerHTML=`<b>Nível ${s.l}</b> (${s.xp}/${need(s.l)} XP) | ${M[s.map].n}<br>${t}`}
function next(){const q=Q[s.q];say((F[s.q]?F[s.q]+'|':'')+(q[0]=='talk'?M.vila&&npc[q[1]].n+': ':'')+q[3]);gain(q[0]=='talk'?50:q[0]=='chefe'?200:q[1]*8);s.q++;s.k=0;hud();save()}
function act(forte){if(forte){if(cdS>0)return}else if(cd>0)return;
 const q=Q[s.q];
 if(!forte&&s.map=='vila')for(const id in npc){const n=npc[id];if(Math.hypot(n.x-s.px,n.y-s.py)<90)return q&&q[1]==id?next():say(n.n+': '+{anciao:'Paciência, herói. Termine sua tarefa.',mira:'Alguma notícia da minha irmã?',bram:'Fique de olho na estrada.'}[id])}
 if(forte)cdS=6;else cd=.55;
 const guerreiro=cls=='warrior',alc=forte?240:guerreiro?95:230,d=a=>Math.hypot(a.x-s.px,a.y-s.py);
 let alvos=mobs.filter(a=>d(a)<alc).sort((a,b)=>d(a)-d(b));if(!forte)alvos=alvos.slice(0,1);
 if(alvos[0])dir=Math.atan2(alvos[0].x-s.px,alvos[0].y-s.py);
 ator&&ator.triggerAttack(()=>{},forte?'multiShot':'basic');hit=forte?20:8;
 alvos.forEach(a=>{if(!guerreiro)fx.push({ax:s.px,ay:s.py-30,bx:a.x,by:a.y,t:0,cor:cls=='mage'?'#8fd0ff':'#ffe9a0'});
  setTimeout(()=>bater(a,forte?2:1),guerreiro?150:380)})}
function bater(a,dano){const i=mobs.indexOf(a),q=Q[s.q];if(i<0||(a.hp-=dano)>0)return;
 moedas.push({x:a.x,y:a.y,v:a.boss?100:Math.round(XP[M[s.map].mob]/4)});
 if(a.boss){mobs.splice(i,1);next();return}
 mobs[i]=spawn();gain(XP[M[s.map].mob]);hud();save();if(q&&q[0]==M[s.map].mob){if(++s.k>=q[1])next();else{hud();save()}}}
$('a').onpointerdown=e=>{e.preventDefault();act()};$('sk').onpointerdown=e=>{e.preventDefault();act(true)};$('ds').onpointerdown=e=>{e.preventDefault();if(cdD<=0){cdD=3;dash=.18}};
$('tp').onclick=()=>{moedas=[];fx=[];s.map='vila';s.px=CX;s.py=CY+80;build()};
const j=$('j'),mv=e=>{const r=j.getBoundingClientRect();dx=(e.clientX-r.x-55)/45;dy=(e.clientY-r.y-55)/45;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}};
j.onpointerdown=e=>{j.setPointerCapture(e.pointerId);mv(e)};j.onpointermove=e=>{if(j.hasPointerCapture(e.pointerId))mv(e)};j.onpointerup=j.onpointercancel=()=>{dx=dy=0};
const dpr=Math.min(2,devicePixelRatio||1),size=()=>{c.width=innerWidth*dpr;c.height=innerHeight*dpr;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px'};addEventListener('resize',size);size();
function hero(X,Y,col,w,warrior){const b=Math.sin(w)*2;el(x,X+5,Y+20,20,7,'#0007');
 line(x,'#2a201a',7,X-6,Y+5,X-7+b*2,Y+19);line(x,'#2a201a',7,X+6,Y+5,X+7-b*2,Y+19);
 poly(x,warrior?'#6e1f1f':col,[X-11,Y-18,X+11,Y-18,X+18+b,Y+13,X-18+b,Y+13]);
 const gr=x.createLinearGradient(X-11,0,X+11,0);gr.addColorStop(0,warrior?'#c9ced6':col);gr.addColorStop(1,'#23252c');
 poly(x,gr,[X-12,Y-18,X+12,Y-18,X+8,Y+7,X-8,Y+7]);line(x,'#a8874a',3,X-8,Y+4,X+8,Y+4);
 el(x,X-13,Y-15,6,5,'#9aa0aa');el(x,X+13,Y-15,6,5,'#666b75');el(x,X,Y-27,9,10,'#d8a981');
 el(x,X,Y-32,10,7,warrior?'#8d929c':'#bbb6aa');el(x,X-3,Y-26,1.5,1.5,'#111');el(x,X+4,Y-26,1.5,1.5,'#111');
 if(warrior){const a=hit?-1.5+(12-hit)*.25:-1.1;line(x,'#dfe6ee',4,X+16,Y-4,X+16+Math.cos(a)*34,Y-4+Math.sin(a)*34);line(x,'#a8874a',4,X+11,Y-6,X+21,Y-1)}}
function mob(a,k,t){el(x,a.x,a.y+14,20,7,'#0007');const f=Math.sin(t/90+a.x)*5,hurt=a.hp<2;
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
function loop(t){
 if(document.getElementById('game').classList.contains('in-battle')){fechar();return}
 const dt=Math.min(.05,(t-ant)/1000||.016);ant=t;cd-=dt;cdS-=dt;cdD-=dt;
 if(dx||dy)dir=Math.atan2(dx,dy);
 if(dash>0){dash-=dt;s.px+=Math.sin(dir)*12;s.py+=Math.cos(dir)*12}
 $('sk').textContent=cdS>0?Math.ceil(cdS):'✨';$('ds').style.opacity=cdD>0?.4:1;
 const ev=document.querySelector('#mn_openEventsFromLobby span'),vivo=window.eventSchedule&&window.eventSchedule.getStatus().state==='live';if(ev){ev.textContent=vivo?'AO VIVO':'Eventos';ev.style.color=vivo?'#ff6b6b':''}
 s.px=Math.max(20,Math.min(W-20,s.px+dx*3.5));s.py=Math.max(40,Math.min(H-25,s.py+dy*3.5));
 const m=M[s.map];
 for(const d in m.ex){const [ex,ey]=pos(d);if(Math.hypot(s.px-ex,s.py-ey)<60){const to=m.ex[d];if(!open(to)){s.px+=d=='W'?30:d=='E'?-30:0;s.py+=d=='N'?30:d=='S'?-30:0;if(t>warn){warn=t+2000;say(`🔒 ${M[to].n}: avance na história e chegue ao nível ${LOCK[to][1]}.`)}break}s.map=to;moedas=[];fx=[];
  if(d=='E')s.px=110;if(d=='W')s.px=W-110;if(d=='N')s.py=H-110;if(d=='S')s.py=110;build();return requestAnimationFrame(loop)}}
 const z=Math.min(1,Math.max(.55,innerHeight/520))*dpr,cx=Math.max(0,Math.min(W-c.width/z,s.px-c.width/z/2)),cy=Math.max(0,Math.min(H-c.height/z,s.py-c.height/z/2));
 x.setTransform(z,0,0,z,-cx*z,-cy*z);x.drawImage(bg,0,0);
 const D=[];
 trees.forEach(a=>D.push([a.y,()=>{if(a.rock){const r=a.rock;el(x,a.x+10,a.y,r,r*.35,'#0007');poly(x,'#55565c',[a.x-r,a.y,a.x-r*.5,a.y-r*1.2,a.x+r*.3,a.y-r*1.5,a.x+r,a.y]);poly(x,'#77787e',[a.x-r,a.y,a.x-r*.5,a.y-r*1.2,a.x+r*.3,a.y-r*1.5,a.x-r*.1,a.y])}
  else{x.globalAlpha=Math.abs(a.x-s.px)<60&&s.py<a.y&&s.py>a.y-180?.45:1;x.drawImage(sprites[a.i],a.x-90,a.y-200);x.globalAlpha=1}}]));
 if(s.map=='vila'){[[-380,-160],[390,-170],[-360,330],[370,330]].forEach(([a,b])=>D.push([CY+b,()=>house(CX+a,CY+b)]));
  for(const id in npc){const n=npc[id],q=Q[s.q];D.push([n.y,()=>{hero(n.x,n.y,n.c,0);label((q&&q[1]==id?'❗ ':'')+n.n,n.x,n.y-52)}])}}
 mobs.forEach(a=>{const d=Math.hypot(s.px-a.x,s.py-a.y);if(d<250&&d>40){a.x+=(s.px-a.x)/d;a.y+=(s.py-a.y)/d}D.push([a.y,()=>{if(!a.boss)return mob(a,m.mob,t);x.save();x.translate(a.x,a.y);x.scale(2.8,2.8);mob({x:0,y:0,hp:2},m.mob,t);x.restore();x.fillStyle='#000';x.fillRect(a.x-50,a.y-70,100,8);x.fillStyle='#d33';x.fillRect(a.x-50,a.y-70,a.hp/.3,8);label('Rainha Aranha',a.x,a.y-78)}])});
 D.push([s.py,()=>{el(x,s.px,s.py+18,24,8,'#0007');if(!desenha(dt))hero(s.px,s.py,'#274a7a',dx||dy?t/80:0,1);label('Você',s.px,s.py-80)}]);
 moedas=moedas.filter(o=>{if(Math.hypot(o.x-s.px,o.y-s.py)<45){api&&api.ouro(o.v);aviso='+'+o.v+' ouro';at=90;return false}D.push([o.y,()=>{el(x,o.x,o.y+8,9,3,'#0007');el(x,o.x,o.y,7,8,'#ffd23a');glow(o.x,o.y,24,'#ffcc4466')}]);return true});
 D.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 for(const d in m.ex){const [ex,ey]=pos(d),X=Math.max(70,Math.min(W-70,ex)),Y=Math.max(50,Math.min(H-20,ey));glow(X,Y,90,'#7a5cff88');label((open(m.ex[d])?'':'🔒 Nv '+LOCK[m.ex[d]][1]+' ')+M[m.ex[d]].n,Math.max(100,Math.min(W-100,X)),Y)}
 if(s.map=='vila')for(const [a,b] of[[-230,-20],[230,-20],[-150,150],[150,150]]){line(x,'#2a1d12',6,CX+a,CY+b,CX+a,CY+b-45);glow(CX+a,CY+b-50,70+Math.random()*6,'#ff9a3077')}
 if(up){up--;label('Subiu para o nível '+s.l+'!',s.px,s.py-75)}
 fx=fx.filter(f=>{f.t+=dt*5;const p=Math.min(1,f.t),a=Math.atan2(f.by-f.ay,f.bx-f.ax),X=f.ax+(f.bx-f.ax)*p,Y=f.ay+(f.by-f.ay)*p;line(x,f.cor,4,X-Math.cos(a)*22,Y-Math.sin(a)*22,X,Y);glow(X,Y,16,'#ffdd7788');return f.t<1});
 if(at>0){at--;label(aviso,s.px,s.py-100)}
 if(hit){hit--;glow(s.px,s.py,70,'#ffe6a044')}
 x.setTransform(1,0,0,1,0,0);const sx=(s.px-cx)*z,sy=(s.py-cy)*z,far=Math.max(c.width,c.height)*.75;
 const v=x.createRadialGradient(sx,sy,90,sx,sy,far);v.addColorStop(0,'#0000');v.addColorStop(1,s.map=='caverna'?'#000e':'#02060ac0');x.fillStyle=v;x.fillRect(0,0,c.width,c.height);
 requestAnimationFrame(loop)}
build();

 function desenha(dt){
  if(!ator||!ren)return false;
  let pronto=false;ator.mesh.traverse(n=>{if(n.isSkinnedMesh){pronto=true;if(!ator._luz)for(const m of [].concat(n.material)){m.metalness=0;m.roughness=.8;if(m.map){m.emissive.set(0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=.6}m.needsUpdate=true}}});
  if(pronto)ator._luz=1;
  ator.mesh.rotation.y=dir;const mv=!!(dx||dy)||dash>0;ator.update(dt,mv,false,mv?1:0);ren.render(cena,cam);
  if(pronto)x.drawImage(ren.domElement,s.px-73,s.py+18-105,147,147);
  return pronto}
 retomar=()=>{ant=performance.now();requestAnimationFrame(loop)};
}
window.MundoNovo={abrir(salvo){
 if(ativo)return;
 if(salvo&&salvo.cls)cls=salvo.cls;
 const novo=!root;
 if(novo){const st=document.createElement('style');st.textContent="#mnRoot{position:fixed;inset:0;z-index:999999;overflow:hidden;background:#0b0f0c;font:14px Georgia,serif;color:#eadfbf;touch-action:none;user-select:none}#mnRoot canvas{display:block}#mnRoot .p,#mnRoot button{position:absolute;background:#15110ce6;border:1px solid #a8874a;border-radius:6px;padding:6px 10px;color:#eadfbf;font:14px Georgia,serif}#mw_q{top:64px;left:8px;max-width:46%}#mw_tp{top:64px;right:8px}#mw_j{position:absolute;left:24px;bottom:24px;width:110px;height:110px;border-radius:50%;background:#0005;border:2px solid #a8874a88}#mnRoot #mw_a,#mnRoot #mw_sk,#mnRoot #mw_ds{border-radius:50%;border-width:3px;padding:0}#mnRoot #mw_a{right:22px;bottom:28px;width:84px;height:84px;font-size:30px}#mnRoot #mw_sk{right:118px;bottom:22px;width:62px;height:62px;font-size:24px}#mnRoot #mw_ds{right:100px;bottom:96px;width:62px;height:62px;font-size:24px}#mnRoot #mw_d{left:150px;right:190px;bottom:20px;display:none;z-index:5}#mnBarra{position:absolute;top:4px;left:6px;right:6px;display:flex;gap:4px}#mnRoot #mnBarra button{position:static;flex:1;min-width:0;padding:4px 0;font-size:10px}#mnBarra img{width:24px;height:24px;display:block;margin:auto}body.mn-on .modal:not(#modePicker){z-index:1000000!important}body.mn-on #modePicker{display:none!important}";document.head.appendChild(st);
  root=document.createElement('div');root.id='mnRoot';root.innerHTML="<canvas id=\"mw_c\"></canvas><div id=\"mw_q\" class=\"p\"></div><button id=\"mw_tp\">🌀 Vila</button><div id=\"mw_j\"></div><button id=\"mw_a\">⚔️</button><button id=\"mw_sk\">✨</button><button id=\"mw_ds\">💨</button><div id=\"mw_d\" class=\"p\"></div><div id=\"mnBarra\"></div>";document.body.appendChild(root)}
 root.style.display='block';document.body.classList.add('mn-on');ativo=true;
 criarHeroi();if(novo)iniciar();retomar();
}};
})();
