(function(){
'use strict';
const CAPS=[
 {nome:'Vila Aurora',chao:0x5fa052,npc:'Anciã Liora',mob:'Lobo Sombrio',tipo:'lobo',cor:0x4b4464,lvl:1,n:5,item:'Presa de Prata',
  fala:['Você acordou... o Cristal de Épicos se partiu em cinco noite passada.','Os lobos beberam a sombra dos cacos e cercam a vila. Meu neto Téo sumiu na trilha.','Derrube 5 lobos e siga para o bosque.'],fim:'No pescoço do lobo maior havia o laço do Téo. Ele foi para o Bosque.'},
 {nome:'Bosque Sussurrante',chao:0x2f6b4a,npc:'Caçador Bram',mob:'Fungo Raivoso',tipo:'fungo',cor:0xc0455a,lvl:4,n:6,item:'Arco de Raiz',
  fala:['O menino? Passou por aqui seguindo uma luz azul.','Os fungos soltam esporos que roubam a memória. Já não lembro o rosto da minha filha.','Acabe com 6 deles antes que eu esqueça o seu.'],fim:'Lembrei! A luz levou o garoto às Ruínas. E quem a carregava usava o manto da Ordem.'},
 {nome:'Ruínas da Ordem',chao:0x7a7468,npc:'Irmã Sela',mob:'Espectro',tipo:'espectro',cor:0x6fd3e8,lvl:8,n:6,item:'Manto Etéreo',
  fala:['Estes espectros eram meus irmãos. Juramos guardar o Cristal.','Um de nós o quebrou: Vorhan, o primeiro guardião. Ele queria trazer alguém de volta.','Liberte 6 almas e eu abro o caminho das montanhas.'],fim:'Vorhan subiu a Montanha com o menino. Só uma criança pode unir os cacos.'},
 {nome:'Montanha de Ferro',chao:0x8a5a44,npc:'Ferreiro Doran',mob:'Golem de Lava',tipo:'golem',cor:0x5a4038,lvl:13,n:5,item:'Lâmina Ígnea',
  fala:['Forjei a moldura do Cristal. E forjei também o martelo que o partiu.','Vorhan disse que era para consertar uma falha. Eu acreditei.','Quebre 5 golens e pego o metal para refazer a moldura.'],fim:'Moldura pronta. Vorhan está no Pico, e não está sozinho.'},
 {nome:'Pico do Eclipse',chao:0x3b3358,npc:'Téo',mob:'Vorhan, o Caído',tipo:'dragao',cor:0x6b2fa0,lvl:20,n:1,item:'Coroa do Eclipse',
  fala:['Ele só queria a filha dele de volta... mas a sombra tomou o lugar.','Está virando um dragão! Se você não parar agora, ninguém vai lembrar de ninguém.','Por favor. Liberte o Vorhan.'],fim:'O dragão cai, e Vorhan sorri ao ver a filha na luz. Mas um caco sumiu... alguém o levou. Continua.'}
];
const KEY='mundoNovo_v1';
let S={cap:0,kills:0,aceita:false,lvl:1,xp:0,ouro:0,itens:[],cls:'archer'};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const salvar=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let ator,ctrl,loots=[],T,ren,cena,cam,root,heroi,mobs=[],fx=[],npcs=[],ativo=false,pronto=false,hp,joy={x:0,y:0},cdA=0,cdS=0,ultimo=0;
const $=id=>document.getElementById(id);
const px=i=>i*34;
const vidaMax=()=>100+S.lvl*18;
function mat(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.7},o||{}))}
function peca(g,geo,c,x,y,z,s,o){const m=new T.Mesh(geo,mat(c,o));m.position.set(x,y,z);if(s)m.scale.set(s[0],s[1],s[2]);g.add(m);return m}
const bola=r=>new T.SphereGeometry(r,20,16);
const cil=(a,b,h)=>new T.CylinderGeometry(a,b,h,16);
const cone=(r,h)=>new T.ConeGeometry(r,h,16);
function olhos(g,y,z,d,c){[-d,d].forEach(x=>peca(g,bola(.07),c,x,y,z,null,{emissive:c}))}
function humano(cor,arma){
 const g=new T.Group(),p=[];
 peca(g,cil(.28,.45,.9),cor,0,1.1,0);
 peca(g,bola(.32),0xf0c29a,0,1.85,0);
 peca(g,bola(.35),0x4a2c1d,0,1.95,-.07,[1,.9,1]);
 olhos(g,1.87,.29,.11,0x222222);
 [-.17,.17].forEach(x=>{const l=new T.Group();l.position.set(x,.7,0);peca(l,cil(.12,.1,.7),0x2b2b3a,0,-.35,0);g.add(l);p.push(l)});
 const b=new T.Group();b.position.set(.42,1.45,0);peca(b,cil(.09,.08,.65),cor,0,-.3,0);
 if(arma==='warrior'){peca(b,cil(.03,.1,1.1),0xdfe8f5,0,-.6,.55,[1,1,.35],{metalness:.7,roughness:.25}).rotation.x=Math.PI/2}
 if(arma==='archer'){peca(b,new T.TorusGeometry(.55,.04,8,24,Math.PI),0x9b6a34,0,-.6,.15).rotation.set(0,-Math.PI/2,-Math.PI/2)}
 g.add(b);peca(g,cone(.45,1.1),0x8b1e3f,0,1.05,-.25,[1,1,.3]);
 g.userData={pernas:p,braco:b};return g;
}
function monstro(c){
 const g=new T.Group(),k=c.cor,p=[];
 const perna=(x,z,r,h,cor)=>{const l=new T.Group();l.position.set(x,h,z);peca(l,cil(r,r*.7,h),cor,0,-h/2,0);g.add(l);p.push(l)};
 if(c.tipo==='lobo'){peca(g,bola(.5),k,0,.8,0,[.9,.85,1.5]);peca(g,bola(.34),k,0,1.15,.75);peca(g,cone(.18,.45),k,0,1.08,1.12).rotation.x=Math.PI/2;
  [-.18,.18].forEach(x=>peca(g,cone(.1,.32),k,x,1.52,.7));olhos(g,1.22,1.05,.13,0xffd23a);peca(g,cone(.14,.9),k,0,1,-.95).rotation.x=-1.9;
  [[-.28,.45],[.28,.45],[-.28,-.45],[.28,-.45]].forEach(a=>perna(a[0],a[1],.13,.6,k))}
 else if(c.tipo==='fungo'){peca(g,cil(.3,.45,.9),0xf2e3c6,0,.75,0);peca(g,new T.SphereGeometry(.85,24,16,0,6.3,0,1.6),k,0,1.15,0);
  for(let i=0;i<6;i++)peca(g,bola(.11),0xffffff,Math.cos(i)*.55,1.72,Math.sin(i)*.55);olhos(g,.9,.38,.14,0x331111);perna(-.2,0,.14,.35,0xf2e3c6);perna(.2,0,.14,.35,0xf2e3c6)}
 else if(c.tipo==='espectro'){const o={transparent:true,opacity:.7,emissive:k,emissiveIntensity:.35};peca(g,cone(.6,1.5),k,0,1,0,null,o).rotation.x=Math.PI;
  peca(g,bola(.45),k,0,1.85,0,null,o);olhos(g,1.9,.42,.15,0xffffff);[-.7,.7].forEach(x=>peca(g,bola(.17),k,x,1.3,.2,null,o))}
 else if(c.tipo==='golem'){const d=()=>new T.DodecahedronGeometry(1,1);peca(g,d(),k,0,1.35,0,[.8,.75,.6]);peca(g,d(),k,0,2.25,.1,[.38,.34,.36]);olhos(g,2.28,.46,.14,0xff6a00);
  peca(g,bola(.22),0xff6a00,0,1.4,.55,null,{emissive:0xff5500});[-1,1].forEach(s=>{peca(g,d(),k,s*1,1.1,0,[.3,.65,.3]);perna(s*.4,0,.27,.7,k)})}
 else{peca(g,bola(.9),k,0,1.5,0,[1,1,1.4]);peca(g,cil(.28,.45,1.1),k,0,2.2,1).rotation.x=.7;peca(g,bola(.48),k,0,2.75,1.45,[1,.85,1.3]);olhos(g,2.85,2,.2,0xff2255);
  [-1,1].forEach(s=>{peca(g,cone(.12,.7),0xe8d9a8,s*.25,3.3,1.3);const a=peca(g,cone(1,2.4),0x3d1560,s*1.7,2.2,-.2,[1,1,.1]);a.rotation.z=-s*1.3;g.userData['asa'+s]=a;perna(s*.55,.5,.25,.9,k);perna(s*.55,-.6,.25,.9,k)});
  peca(g,cone(.4,2),k,0,1.2,-1.9).rotation.x=-1.75;g.scale.set(1.5,1.5,1.5)}
 g.userData.pernas=p;return g;
}
function cenario(){
 CAPS.forEach((c,i)=>{
  peca(cena,cil(19,19,1),c.chao,px(i),-.5,0);
  for(let j=0;j<26;j++){const a=j*.2416*Math.PI*2/1.5,r=11+(j*7)%7,x=px(i)+Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(z)<3)continue;
   if(i<2){peca(cena,cil(.18,.3,1.4),0x6b4226,x,.7,z);peca(cena,bola(1),i?0x1f5c3a:0x3f8f45,x,2,z,[1,1.2,1]);peca(cena,bola(.65),i?0x2a7048:0x59a84f,x,2.9,z)}
   else if(i===2){peca(cena,cil(.45,.55,1+j%4),0xb8b2a2,x,(1+j%4)/2,z)}
   else peca(cena,cone(1+j%3*.4,2.5+j%4),i===3?0x6e4a3c:0x55458a,x,1.2,z)}
  if(!i)[-6,6].forEach(x=>{peca(cena,cil(2,2,2.2),0xe6d3b0,x,1.1,-9);peca(cena,cone(2.7,2),0xb0503a,x,3.2,-9)});
  const n=humano([0x7b4fa0,0x6b7a2a,0xd8d8e8,0xa85a20,0x2f7fd0][i],'');n.position.set(px(i)-15,0,-3);if(i===4)n.scale.set(.75,.75,.75);cena.add(n);
  const m=peca(n,new T.OctahedronGeometry(.25),0xffd23a,0,2.8,0,null,{emissive:0xffaa00});npcs.push({g:n,m:m});
 });
 peca(cena,new T.BoxGeometry(px(4),.1,3),0xc9a875,px(2),.02,0);
}
function criarMobs(){
 mobs.forEach(m=>cena.remove(m.g));mobs=[];
 CAPS.forEach((c,i)=>{const boss=c.tipo==='dragao',q=boss?1:6;
  for(let j=0;j<q;j++){const x=px(i)+(boss?4:Math.cos(j*1.05)*5),z=boss?0:Math.sin(j*1.05)*5,g=monstro(c);g.position.set(x,0,z);cena.add(g);
   const max=Math.round((30+c.lvl*22)*(boss?4:1));mobs.push({g,c,i,x,z,hp:max,max,dano:Math.round((4+c.lvl*1.6)*(boss?1:1)),cd:1,morto:0,t:j})}});
}
function aviso(t){const e=$('mnAviso');e.textContent=t;e.style.opacity=1;clearTimeout(e._t);e._t=setTimeout(()=>e.style.opacity=0,2600)}
function hud(){
 const c=CAPS[S.cap];
 $('mnInfo').innerHTML='Nv '+S.lvl+' · 💰'+S.ouro+' · 🎒'+S.itens.length+'<div style="background:#400;width:160px;height:9px;border-radius:5px"><div style="background:#e44;height:9px;border-radius:5px;width:'+Math.max(0,hp/vidaMax()*100)+'%"></div></div>';
 $('mnMissao').textContent=c?(c.nome+' (nv '+c.lvl+'): '+(!S.aceita?'fale com '+c.npc:S.kills<c.n?c.mob+' '+S.kills+'/'+c.n:'volte a '+c.npc)):'Capítulo 1 concluído. Continue caçando!';
}
function dialogo(nome,linhas,depois){
 const d=$('mnFala');let i=0;d.style.display='block';
 const mostra=()=>d.innerHTML='<b style="color:#ffd23a">'+nome+'</b><br>'+linhas[i]+'<br><small>toque para continuar</small>';
 mostra();d.onclick=()=>{if(++i<linhas.length)mostra();else{d.style.display='none';depois&&depois()}};
}
function conversar(){
 const i=npcs.findIndex(n=>n.g.position.distanceTo(heroi.position)<4);
 if(i<0)return aviso('Chegue perto de um personagem');
 const c=CAPS[i];
 if(i>S.cap)return dialogo(c.npc,['Ainda não. Termine antes o que começou em '+CAPS[S.cap].nome+'.']);
 if(i<S.cap)return dialogo(c.npc,[c.fim]);
 if(!S.aceita)return dialogo(c.npc,c.fala,()=>{S.aceita=true;S.kills=0;salvar();hud()});
 if(S.kills<c.n)return dialogo(c.npc,['Ainda faltam '+(c.n-S.kills)+'. Cuidado.']);
 dialogo(c.npc,[c.fim],()=>{S.itens.push(c.item);S.ouro+=c.lvl*50;S.cap++;S.aceita=false;S.kills=0;salvar();hud();aviso('Recompensa: '+c.item)});
}
function explodir(pos,cor,n){for(let i=0;i<n;i++){const m=peca(cena,bola(.12),cor,pos.x,pos.y+1,pos.z,null,{emissive:cor,transparent:true});
 fx.push({m,v:new T.Vector3(Math.random()*6-3,Math.random()*5+1,Math.random()*6-3),t:.8})}}
function ferir(m,d){
 m.hp-=d;explodir(m.g.position,0xffffff,4);if(m.hp>0)return;
 m.morto=.001;explodir(m.g.position,m.c.cor,26);
 const c=m.c;const o=peca(cena,new T.OctahedronGeometry(.3),0xffd23a,m.g.position.x,.6,m.g.position.z,null,{emissive:0xaa7700});o.userData.ouro=c.lvl*3;loots.push(o);S.xp+=c.lvl*25;
 while(S.xp>=S.lvl*60){S.xp-=S.lvl*60;S.lvl++;hp=vidaMax();aviso('Subiu para o nível '+S.lvl+'!')}
 if(S.aceita&&m.i===S.cap&&S.kills<c.n)S.kills++;
 if(Math.random()<.18){S.itens.push(c.item);aviso('Dropou: '+c.item)}
 salvar();hud();
}
function atacar(forte){
 if(forte?cdS>0:cdA>0)return;
 if(forte)cdS=6;else cdA=.55;
 heroi.userData.golpe=.3;
 const arco=S.cls!=='warrior',alc=forte?9:arco?8:3;
 let l=mobs.filter(m=>!m.morto&&m.g.position.distanceTo(heroi.position)<alc).sort((a,b)=>a.g.position.distanceTo(heroi.position)-b.g.position.distanceTo(heroi.position));
 if(!forte)l=l.slice(0,1);
 if(forte)explodir(heroi.position,arco?0x66ff99:0xffaa33,30);
 if(ator){const p=l[0];if(p)heroi.rotation.y=Math.atan2(p.g.position.x-heroi.position.x,p.g.position.z-heroi.position.z);
  if(S.cls==='warrior')ator.triggerAttack(()=>{},forte?'multiShot':'basic');else forte?ctrl.triggerMultiShot():ctrl.triggerBasicAttack();
  const d=Math.round((12+S.lvl*6)*(forte?2.2:1));setTimeout(()=>l.forEach(m=>{if(!m.morto)ferir(m,d)}),S.cls==='warrior'?150:420);return}
 l.forEach(m=>{const v=m.g.position.clone().sub(heroi.position);heroi.rotation.y=Math.atan2(v.x,v.z);
  if(arco){const f=peca(cena,cil(.04,.04,.9),0xfff2a8,heroi.position.x,1.3,heroi.position.z,null,{emissive:0xffcc44,transparent:true});
   f.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());fx.push({m:f,v:v.multiplyScalar(6),t:.16,reto:true})}
  ferir(m,Math.round((12+S.lvl*6)*(forte?2.2:1)))});
}
function andar(o,t,mv){(o.userData.pernas||[]).forEach((p,i)=>p.rotation.x=mv?Math.sin(t*10+(i%2)*Math.PI)*.6:0)}
function loop(ms){
 if(!ativo)return;requestAnimationFrame(loop);
 const t=ms/1000,dt=Math.min(.05,t-ultimo||.016);ultimo=t;
 if(document.getElementById('game').classList.contains('in-battle')){ativo=false;root.style.display='none';document.body.classList.remove('mn-on');joy={x:0,y:0};return}
 const ev=document.querySelector('#mn_openEventsFromLobby span'),vivo=window.eventSchedule&&window.eventSchedule.getStatus().state==='live';
 if(ev){ev.textContent=vivo?'AO VIVO':'Eventos';ev.style.color=vivo?'#ff6b6b':'#fff'}
 cdA-=dt;cdS-=dt;
 const falando=$('mnFala').style.display==='block',mv=!falando&&Math.hypot(joy.x,joy.y)>.15;
 if(ctrl){ctrl.setJoystick(mv?joy.x:0,mv?-joy.y:0);ctrl.update(dt);heroi.position.x=Math.max(-17,Math.min(px(4)+17,heroi.position.x));heroi.position.z=Math.max(-14,Math.min(14,heroi.position.z))}
 else if(mv){heroi.position.x=Math.max(-17,Math.min(px(4)+17,heroi.position.x+joy.x*7*dt));heroi.position.z=Math.max(-14,Math.min(14,heroi.position.z+joy.y*7*dt));heroi.rotation.y=Math.atan2(joy.x,joy.y)}
 andar(heroi,t,mv);const h=heroi.userData;h.golpe=Math.max(0,(h.golpe||0)-dt);if(h.braco)h.braco.rotation.x=h.golpe?-2.2*Math.sin(h.golpe/.3*Math.PI):0;
 npcs.forEach(n=>{n.m.rotation.y+=dt*3;n.m.position.y=2.8+Math.sin(t*3)*.15});
 mobs.forEach(m=>{const g=m.g;
  if(m.morto){m.morto+=dt;g.rotation.z=Math.min(1.5,m.morto*4);g.position.y=-Math.max(0,m.morto-.5)*1.5;
   if(m.morto>1.3)g.visible=false;
   if(m.morto>(m.c.tipo==='dragao'?60:9)){m.morto=0;m.hp=m.max;g.visible=true;g.rotation.z=0;g.position.set(m.x,0,m.z)}return}
  const v=heroi.position.clone().sub(g.position);v.y=0;let d=v.length(),segue=!falando&&d<6;
  if(!segue){v.set(m.x-g.position.x,0,m.z-g.position.z);d=v.length()}
  const move=d>(segue?1.8:.3);
  if(move){v.normalize();g.position.addScaledVector(v,(segue?2.6:1.5)*dt)}
  if(move||segue)g.rotation.y=Math.atan2(v.x,v.z);
  andar(g,t+m.t,move);g.position.y=m.c.tipo==='espectro'?.25+Math.sin(t*2+m.t)*.2:Math.abs(Math.sin(t*3+m.t))*.06;
  if(g.userData.asa1){g.userData.asa1.rotation.x=Math.sin(t*4)*.35;g.userData['asa-1'].rotation.x=Math.sin(t*4)*.35}
  m.cd-=dt;
  if(segue&&d<2.4&&m.cd<=0){m.cd=1.4;hp-=m.dano;explodir(heroi.position,0xff3333,6);
   if(hp<=0){explodir(heroi.position,0x88ccff,30);aviso('Você caiu. Voltando ao acampamento...');heroi.position.set(px(Math.min(S.cap,4))-15,0,2);hp=vidaMax()}hud()}
 });
 fx=fx.filter(f=>{f.t-=dt;if(!f.reto)f.v.y-=12*dt;f.m.position.addScaledVector(f.v,dt);f.m.material.opacity=Math.min(1,f.t*3);if(f.t>0)return true;cena.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();return false});
 if(hp<vidaMax()&&!mobs.some(m=>!m.morto&&m.g.position.distanceTo(heroi.position)<7)){hp=Math.min(vidaMax(),hp+vidaMax()*.08*dt);hud()}
 if(ator&&!ator._luz)ator.mesh.traverse(n=>{if(!n.isSkinnedMesh)return;ator._luz=1;for(const m of [].concat(n.material)){m.metalness=0;m.roughness=.8;if(m.map){m.emissive.set(0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=.45}m.needsUpdate=true}});
 cam.position.lerp(new T.Vector3(heroi.position.x,14,heroi.position.z+8),Math.min(1,dt*8));cam.lookAt(heroi.position.x,1,heroi.position.z);
 loots=loots.filter(l=>{l.rotation.y+=dt*4;if(l.position.distanceTo(heroi.position)>2)return true;cena.remove(l);const g=l.userData.ouro;window.EPICOS_WORLD_API?.ouro(g);S.ouro+=g;salvar();hud();aviso('+'+g+' ouro');return false});
 $('mnAtk').style.opacity=cdA>0?.5:1;$('mnSkill').textContent=cdS>0?Math.ceil(cdS):'✨';$('mnDash').style.opacity=ctrl&&ctrl.getCooldownProgress().dash>0?.4:1;
 ren.render(cena,cam);
}
function tela(){
 root=document.createElement('div');root.style.cssText='position:fixed;inset:0;z-index:999999;background:#8fc4ea;color:#fff;font:14px sans-serif;touch-action:none;user-select:none';
 const b='position:absolute;border:2px solid #fff8;border-radius:50%;background:#0008;color:#fff;';
 root.innerHTML='<div id="mnInfo" style="position:absolute;top:64px;left:10px;text-shadow:0 1px 3px #000"></div>'+
 '<button id="mnSair" style="'+b+'top:64px;right:10px;border-radius:8px;padding:8px">☰ Menu</button>'+
 '<div id="mnMissao" style="position:absolute;top:112px;left:10px;right:10px;background:#0007;padding:6px;border-radius:8px"></div>'+
 '<div id="mnAviso" style="position:absolute;top:158px;width:100%;text-align:center;font-weight:bold;text-shadow:0 1px 4px #000;opacity:0"></div>'+
 '<div id="mnJoy" style="'+b+'left:20px;bottom:40px;width:120px;height:120px"><div id="mnPino" style="'+b+'left:35px;top:35px;width:46px;height:46px;background:#fff9"></div></div>'+
 '<button id="mnAtk" style="'+b+'right:20px;bottom:40px;width:80px;height:80px;font-size:28px">⚔️</button>'+
 '<button id="mnSkill" style="'+b+'right:110px;bottom:30px;width:62px;height:62px;font-size:22px">✨</button>'+
 '<button id="mnFalar" style="'+b+'right:30px;bottom:135px;width:62px;height:62px;font-size:22px">💬</button>'+
 '<button id="mnDash" style="'+b+'right:110px;bottom:110px;width:62px;height:62px;font-size:22px">💨</button>'+
 '<div id="mnFala" style="display:none;position:absolute;left:10px;right:10px;bottom:20px;background:#101024f2;padding:16px;border-radius:12px;line-height:1.5;min-height:120px"></div>';
 document.body.appendChild(root);
 const st=document.createElement('style');st.textContent='body.mn-on .modal:not(#modePicker){z-index:1000000!important}body.mn-on #modePicker{display:none!important}';document.head.appendChild(st);
 const barra=document.createElement('div');barra.style.cssText='position:absolute;top:4px;left:6px;right:6px;display:flex;gap:4px';
 [['openEventsFromLobby','Eventos'],['openRankingModal','Rank'],['openFriendsModal','Amigos'],['openShopFromLobby','Loja'],['openCheckinFromLobby','Check-in'],['openClanModal','Clã']].forEach(([fn,nome])=>{
  const o=document.querySelector('[onclick^="'+fn+'"]'),img=o&&o.querySelector('img');
  const bt=document.createElement('button');bt.id='mn_'+fn;bt.style.cssText='flex:1;min-width:0;background:#0009;border:1px solid #fff5;border-radius:8px;color:#fff;font-size:10px;padding:4px 0';
  bt.innerHTML=(img?'<img src="'+img.src+'" style="width:24px;height:24px;display:block;margin:auto">':'')+'<span>'+nome+'</span>';
  bt.onclick=()=>{joy={x:0,y:0};if(o)o.click()};barra.appendChild(bt)});
 root.appendChild(barra);
 ren=new T.WebGLRenderer({antialias:true});ren.setPixelRatio(Math.min(2,devicePixelRatio));ren.setSize(innerWidth,innerHeight);ren.setClearColor(0x7fb4e8,1);Object.assign(ren.domElement.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',display:'block',zIndex:'0'});root.prepend(ren.domElement);
 cena=new T.Scene();cena.background=new T.Color(0x8fc4ea);cena.fog=new T.Fog(0x8fc4ea,25,55);
 cam=new T.PerspectiveCamera(50,innerWidth/Math.max(1,innerHeight),.1,300);if(cena)cena.add(new T.HemisphereLight(0xffffff,0x3a5228,1.5));
 const tam=()=>{ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',tam);tam();
 cena.add(new T.HemisphereLight(0xffffff,0x445533,.8));const s=new T.DirectionalLight(0xfff0d0,.8);s.position.set(5,10,7);cena.add(s);
 cenario();
 const toque=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();f()});
 toque('mnAtk',()=>atacar(false));toque('mnSkill',()=>atacar(true));toque('mnFalar',conversar);toque('mnDash',()=>ctrl&&ctrl.triggerDash());$('mnSair').style.display='none';
 $('mnSair').onclick=()=>{ativo=false;document.body.classList.remove('mn-on');root.style.display='none';joy={x:0,y:0}};
 const j=$('mnJoy');let id=null;
 const mexe=e=>{if(e.pointerId!==id)return;const r=j.getBoundingClientRect();let x=(e.clientX-r.left-60)/50,y=(e.clientY-r.top-60)/50,d=Math.max(1,Math.hypot(x,y));joy={x:x/d,y:y/d};$('mnPino').style.transform='translate('+joy.x*35+'px,'+joy.y*35+'px)'};
 const solta=e=>{if(e.pointerId!==id)return;id=null;joy={x:0,y:0};$('mnPino').style.transform=''};
 j.onpointerdown=e=>{id=e.pointerId;j.setPointerCapture(id);mexe(e)};j.onpointermove=mexe;j.onpointerup=j.onpointercancel=solta;
}
function iniciar(){
 if(!pronto){tela();pronto=true}
 if(heroi)cena.remove(heroi);
 const api=window.EPICOS_WORLD_API;ctrl&&ctrl.dispose();ator=ctrl=null;
 const falhou=e=>{console.warn(e);setTimeout(()=>{$('mnMissao').textContent='ERRO: '+(e&&e.message||e)},500)};
 try{ator=api.createArcher({characterClass:S.cls});heroi=ator.mesh;heroi.scale.setScalar(0.95);
  try{api.vestir(ator)}catch(e){falhou(e)}
  try{ctrl=api.createController(ator,cena,{moveSpeed:7})}catch(e){falhou(e)}
 }catch(e){falhou(e);ator=ctrl=null;heroi=humano(0x2f8f5a,S.cls);heroi.scale.setScalar(0.8)}
 heroi.position.set(px(Math.min(S.cap,4))-15,0,2);cena.add(heroi);
 criarMobs();hp=vidaMax();root.style.display='block';document.body.classList.add('mn-on');ativo=true;ultimo=0;hud();requestAnimationFrame(loop);
}
window.MundoNovo={abrir(save){
 const A=window.EPICOS_WORLD_API;
 if(ativo)return;
 if(save&&save.cls)S.cls=String(save.cls);
 if(A&&A.THREE){T=A.THREE;return iniciar()}
 if(window.THREE){T=window.THREE;return iniciar()}
 const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onload=()=>{T=window.THREE;iniciar()};document.head.appendChild(s);
}};
})();
