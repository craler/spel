'use strict';
// ---- The pigeon post: a flight against the clock, for whoever has done the missions or wants something to try again and again. A letter for an address in the town, through the ring there, and at once
// the next one. Every letter pays for the way to it and a little more, less and less as it goes on; and whoever hits somebody on the way gets a second for each. When the clock is out the post has
// closed, and the flight goes on as before. It begins at the big letter over Clemenstorget, or from the card in the menu. For the clock, the ring, the arrow and the thing that is carried
// each letter is a mission like those in lund/uppdrag.js (from + to), which ends here and not there.
const pigeonPost=(()=>{
 // name, where the ring hangs, what the letter is about, and whether there is ground to put a letter box on
 const list=[['Domkyrkan',87,10,-121,'Klagomål från en kaja'],['Universitetet',10,11,55,'Ansökan. Igen.'],['Kungshuset',16,22,16,'Till kungen. Adress okänd.'],['AF-borgen',90,11,30,'Kärleksbrev utan avsändare'],['Universitetsbiblioteket',231,11,414,'Påminnelse 1 av 94'],
  ['Allhelgonakyrkan',57,12,466,'Vykort från Dalby'],['Botaniska',512,14,-106,'Frön. Skaka inte.'],['Mårtenstorget',161,10,-366,'Smörgåsen som du glömde'],['Stortorget',-30,12,-251,'Överklagan: för få duvor'],['Grand Hotel',-302,16,-126,'Stjärnorna du beställde'],
  ['Lund C',-367,11,72,'Biljett till i går'],['Clemenstorget',-306,11,248,'Spårvagnens önskelista'],['Stadsteatern',239,14,-253,'Manus. Sista akten saknas.'],['Kulturen',240,11,3,'Lapp: rör ingenting'],['Historiska museet',89,14,-94,'Räkning från år 1250'],
  ['Palaestra',76,14,102,'Tentan du missade'],['Observatoriet',-357,11,-587,'Paket från rymden. Lätt.'],['Magleskolan',265,11,-207,'Läxan. Hunden är oskyldig.'],['Konsthallen',127,11,-318,'Konst. Eller en fläck.'],['Malmö nation',500,11,-74,'Bjudning. Ta med stol.'],
  ['Göteborgs nation',493,11,-108,'En ordvits. Förlåt.'],['Lunds nation',407,11,-150,'Hyran. Nu är den arg.'],['Hökeriet',180,11,109,'Beställning: en sill'],['Sankt Thomas kyrka',346,11,-193,'Tyst post']]
  .map(([name,x,y,z,say])=>({name,at:[x,y,z],say})),HOME=[-300,12,232],MOST=32; // (HOME: where the big letter hangs; MOST: what the clock can hold, in seconds)
 let mail=null,again=null,fell=[],shut=0,record=Math.max(0,+save.json('post',{}).best||0);
 // A quick one goes in a straight line: then there are seconds to spare. n: how many have been delivered.
 const pay=(d,n)=>{const k=Math.min(1,n/20);return d/17.5*mix(1.2,.85,k)+mix(3.4,.2,k)-.2*Math.max(0,n-20);}; // (17.5 m/s: as fast as it flies when nothing is pressed)
 const horn=(notes,gap=.13)=>notes.forEach((f,k)=>{const last=k===notes.length-1;tone(f,f,last?.5:.14,'sawtooth',.03,k*gap);tone(f/2,f/2,last?.5:.14,'triangle',.07,k*gap);});
 // The next address: not too near, not too far, none of the last ones, and rather ahead than behind.
 function next(){
  const b=bird,l=list.filter(a=>!mail.last.includes(a)).map(a=>{const dx=a.at[0]-b.x,dz=a.at[2]-b.z,d=Math.hypot(dx,dz),turn=Math.abs(wrap(Math.atan2(dx,dz)-b.angle+Math.PI,tau)-Math.PI);return {a,d,w:Math.abs(d-(150+9*Math.min(20,mail.n)))/90+turn*.75+1.5*Math.random()+(d<90?6:0)};}).sort((p,q)=>p.w-q.w)[0];
  mail.to=l.a;mail.last.push(l.a);if(mail.last.length>9)mail.last.shift();const left=mail.left;mail.left=Math.min(MOST,left+pay(l.d,mail.n));
  const m={id:'post',mail:true,name:'Duvposten',say:'Brev till '+l.a.name,end:'',load:'brev',from:[b.x,b.y,b.z],to:l.a.at,time:mail.left,got:'Till '+l.a.name+'!',get:'Hämta brevet'};
  job={p:{id:'post',name:'Duvposten',short:'Duvposten',at:[l.a.at[0],l.a.at[2]],r:1e5,jobs:[m]},m,got:0,bits:0,ring:1,from:elapsed,L:null,food:null};guide=null;hangRings([m.from,m.to]);gates.next=0;job.L[1].d=[(m.to[0]-b.x)/l.d,0,(m.to[2]-b.z)/l.d];
 }
 function begin(){
  if(racing||mail||finnUp())return;if(job)leaveJob();again=null;run.found||=[];mail={n:0,left:15,last:[],to:null,secs:0};next();
  banner('Duvposten',ui.form==='pc'?'Första brevet: '+mail.to.name+'. Varje träff ger en sekund':'Varje träff ger en sekund','way',3.4);horn([392,523,659,784,659,784]);rumble(.3,.4,160);
 }
 function delivered(){
  mail.n++;run.mail=mail.n;const a=mail.to,b=bird;mail.left=Math.max(0,timeLeft());fell.push({t:elapsed,from:[b.x,b.y-.4,b.z],to:[a.at[0],Math.max(0,roofUnder(a.at[0],a.at[2])),a.at[2]],yaw:b.angle});if(fell.length>4)fell.shift();
  if(mail.n>record){record=mail.n;save.put('post',{best:record});mail.fresh=true;}
  if(mail.n===5)lundBook.find('stunder','post',true);
  next();horn(mail.n%5?[523,784]:[523,659,784,1047],.1);rumble(.2,.5,120);
  if(mail.n%5)ui.form==='pc'&&!touchMode?banner(mail.to.name,mail.to.say,'way',2.1):feedLine(mail.to.name+': '+mail.to.say);else banner(mail.n+' brev!','Nästa: '+mail.to.name,'fest',2.4);
 }
 const roofUnder=(x,z)=>{const h=houseAt(x,z);return h?roofHigh(h,x,z):0;};
 const words=n=>n<1?'Brevet var till '+(mail?mail.to.name:'någon')+'. Det är det fortfarande.':n<5?'Snigelpost':n<10?'Brevduva':n<16?'Ilbud':n<24?'Lantbrevbärare med vingar':'Postmästare';
 function close(){
  const n=mail.n,fresh=mail.fresh&&n>1,b=bird;banner(n+' brev',fresh?'Nytt rekord. '+words(n):words(n)+(record>n?'. Rekord '+record:''),fresh?'fest':'way',4);if(fresh)fanfare(true);else horn([523,392,330,262],.17);
  if(gates)gates.done=elapsed;job=null;mail=null;jobWait=elapsed+7;goalShut=0;guide=null;
  // Another try hangs a little way ahead, for a while.
  for(const [d,s] of [[95,0],[95,.5],[95,-.5],[70,.9],[70,-.9],[60,0]]){const a=b.angle+s,x=b.x+Math.sin(a)*d,z=b.z+Math.cos(a)*d,y=Math.max(12,b.y-4);if(x>lundLimit[0]+30&&x<lundLimit[2]-30&&z>lundLimit[1]+30&&z<lundLimit[3]-30&&!solid(x,y,z,6)){again={at:[x,y,z],until:elapsed+40};break;}}
 }
 {const old=jobDone;jobDone=()=>{if(mail&&job.m.mail)delivered();else old();};}
 {const old=jobLost;jobLost=(...a)=>{if(mail&&job.m.mail)close();else old(...a);};}
 // A hit on the way: one second more, but not for each of ten in the same splash.
 {const old=award;award=(base,label,p,y,pos)=>{old(base,label,p,y,pos);if(!mail||!p||!job||elapsed-(mail.hit??-9)<.12)return;mail.hit=elapsed;mail.secs++;job.m.time=Math.min(job.m.time+1,elapsed-job.from+MOST);if(pos)plus.push({x:pos[0],y:pos[1]+1,z:pos[2],t:elapsed});};}
 const plus=[];
 {const old=reset;reset=()=>{old();mail=again=null;fell=[];plus.length=0;};}
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(state!=='play'||racing||mail||typeof probe!=='undefined'&&probe)return;if(again&&elapsed>again.until)again=null;
   for(const p of [HOME,again&&again.at])if(p&&Math.hypot(bird.x-p[0],bird.y-p[1],bird.z-p[2])<6){begin();break;}};}
 // The big letter, the letters that fall, and a yellow letter box under each of the rings.
 const box=(()=>{const m=new Mesh(),yellow=rgb('#f2b705'),dark=rgb('#c98f00'),blue=rgb('#0b4c94'),grey=rgb('#5b6066');m.as(PAINT);m.box(-.09,0,-.09,.09,1.1,.09,grey);m.box(-.52,.95,-.36,.52,2.15,.36,yellow);m.box(-.56,2.15,-.4,.56,2.27,.4,dark);
  for(const s of [-1,1]){const q=(x0,y0,x1,y1,c,d)=>s>0?m.quad([x0,y0,.36+d],[x1,y0,.36+d],[x1,y1,.36+d],[x0,y1,.36+d],c):m.quad([x1,y0,-.36-d],[x0,y0,-.36-d],[x0,y1,-.36-d],[x1,y1,-.36-d],c);q(-.36,1.86,.36,1.95,grey,.01);q(-.3,1.18,.3,1.68,blue,.01);q(-.2,1.28,.2,1.58,yellow,.02);const t=(a,b,c)=>s>0?m.tri(a,b,c,blue):m.tri(a,c,b,blue);t([-.2*s,1.58,(.36+.03)*s],[0,1.4,(.36+.03)*s],[.2*s,1.58,(.36+.03)*s]);}
  return workshop.moving(m);})();
 const big=([x,y,z],k)=>{if(Math.hypot(x-camera.x,z-camera.z)>380||!inView(x,y,z,4))return;const a=elapsed*1.4,s=Math.sin(a),c=Math.cos(a);loadAt(loads.brev,k,(X,Y,Z)=>[x+X*c+Z*s,y+Y+.3*Math.sin(elapsed*2),z-X*s+Z*c]);};
 workshop.fill(()=>{
  for(const {at:[x,,z]} of list)if(Math.hypot(x-camera.x,z-camera.z)<[120,95,60][gfx]&&inView(x,1.2,z,2)&&!roofUnder(x,z))box.add(x+2.4,0,z+2.4,.6,1.15,1.15,1.15,WHITE,0);
  if(state==='menu'||state==='end'||racing||previewLooks())return;
  if(!mail){big(HOME,9);if(again)big(again.at,9);}
  for(const f of fell){const u=(elapsed-f.t)/1.5;if(u<0||u>1.4)continue;const k=Math.min(1,u),s=1-(1-k)**2,p=[mix(f.from[0],f.to[0],s),mix(f.from[1],f.to[1]+.3,k*k)+1.2*Math.sin(k*Math.PI),mix(f.from[2],f.to[2],s)],a=f.yaw+7*k,t=1.3*Math.sin(9*k)*(1-k)+Math.PI/2*k,S=Math.sin(a),C=Math.cos(a),ST=Math.sin(t),CT=Math.cos(t);
   loadAt(loads.brev,1.6*(u>1?Math.max(0,1-(u-1)*2.5):1),(X,Y,Z)=>{const y=Y*CT-Z*ST,z=Y*ST+Z*CT;return [p[0]+X*C+z*S,p[1]+y,p[2]-X*S+z*C];});}
 });
 const pin=()=>textCache.get('brevpost')||sprite('brevpost',52,66,g=>{g.beginPath();g.moveTo(26,40);g.lineTo(26,63);g.lineWidth=5.6;g.strokeStyle=signCol.natt;g.stroke();g.lineWidth=2.8;g.strokeStyle='#fff';g.stroke();g.shadowColor='rgba(10,19,38,.55)';g.shadowBlur=3*ink;g.beginPath();g.roundRect(3,4,46,36,6);g.fillStyle='#f2b705';g.fill();g.shadowColor='transparent';
   g.beginPath();g.roundRect(10,11,32,22,2);g.lineWidth=3.4;g.strokeStyle='#0b3f7d';g.stroke();g.beginPath();g.moveTo(11,13);g.lineTo(26,24);g.lineTo(41,13);g.stroke();});
 {const old=drawEventHud;drawEventHud=()=>{if(!racing&&!mail&&state!=='menu')for(const p of [HOME,again&&again.at])if(p){const far=Math.hypot(p[0]-bird.x,p[2]-bird.z);if(far>230||far<14)continue;const q=point([p[0],p[1]+4,p[2]]);if(!q)continue;const k=(.7+.4*clamp(1-far/160,0,1))*Math.max(.85,ui.u),s=pin();ctx.globalAlpha=clamp((230-far)/40,0,1);ctx.drawImage(s.c,q[0]-26*k,q[1]-64*k,52*k,66*k);ctx.globalAlpha=1;}
   for(let i=plus.length;i-->0;){const p=plus[i],t=elapsed-p.t;if(t>1||t<0){plus.splice(i,1);continue;}const q=point([p.x,p.y+2.4*t,p.z]);if(!q)continue;const s=textSprite('+1 s',Math.round(24*Math.max(.85,ui.u)),signCol.gul,800);ctx.globalAlpha=1-t**3;ctx.drawImage(s.c,q[0]-s.cw/2,q[1]-s.ch/2,s.cw,s.ch);ctx.globalAlpha=1;}
   old();};}
 // In the menu: on the postcard, over the places.
 {const sheet=document.createElement('style');sheet.textContent=`.duvpost{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:calc(4*var(--u)) calc(14*var(--u));align-items:center;margin-bottom:calc(18*var(--u));padding:calc(12*var(--u)) calc(16*var(--u));border-radius:calc(9*var(--u));background:#f2b705;color:#0b2f5f;box-shadow:inset 0 0 0 calc(2.5*var(--u)) #f2b705,inset 0 0 0 calc(4.5*var(--u)) currentColor;font-size:calc(15*var(--u));font-weight:600;line-height:1.25}
.duvpost b{display:block;font-size:calc(20*var(--u));font-weight:var(--mork)}.duvpost>svg{width:calc(46*var(--u));height:calc(34*var(--u))}.duvpost button{color:#fff;background:#0b3f7d;font:inherit;font-size:calc(17*var(--u));font-weight:var(--ljus);padding:.6em .95em;border-radius:calc(6*var(--u));white-space:nowrap}.duvpost button:focus-visible{outline:3px solid #fff;outline-offset:2px}@media(hover:hover){.duvpost button:hover{background:#0b2446}}.tall .duvpost>svg{display:none}.tall .duvpost{grid-template-columns:minmax(0,1fr) auto}`;document.head.append(sheet);}
 const card=()=>'<div class="duvpost"><svg viewBox="0 0 92 68" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" d="M4 4H88V64H4ZM5 6 46 38 87 6"/></svg><div><b>Duvposten</b>'+(record?'Rekord: '+record+' brev innan posten stängde.':'Brev efter brev, mot klockan.')+'</div><button type="button" data-post="1">Flyg post</button></div>';
 {const old=views.vykort;views.vykort=()=>{const v=old();v[2]=v[2].replace('<div class="vykort">',s=>s+card());return v;};}
 document.querySelector('.panel').addEventListener('click',e=>{if(!e.target.closest('[data-post]'))return;if(state==='pause')state='end';start();begin();});
 {const old=panel;panel=(title,body,go,more='')=>{if(state!=='menu'&&state!=='pause'&&!racing&&run.mail)more=String(more).replace('<div class="hel" id="board">',s=>'<div'+(ui.form==='wide'?'':' style="grid-column:2/4"')+'><small>Duvposten</small><p class="ifylld">'+run.mail+' brev'+(ui.form==='wide'?'':run.mail>=record?', nytt rekord':'. Rekord '+record)+'</p></div>'+s);old(title,body,go,more);};}
 return {begin,list,HOME,get now(){return mail;},get record(){return record;}};
})();
// What ten letters in one go pay for: the bag of a postman, yellow, with a horn on the lid and a few letters that did not go all the way in.
{const at=lookList.findIndex(l=>l.id==='mantel');lookList.splice(at,0,{id:'postvaska',name:'Postväska',slot:'back',rarity:3,about:'Allt kommer fram. Det mesta helt.',need:'Dela ut tio brev i ett svep med Duvposten',have:()=>[Math.min(10,pigeonPost.record),10]});}
function buildPostBag(S){
 const yellow=rgb('#e9ab05'),deep=rgb('#c78a04'),blue=rgb('#0b3f7d'),paper=rgb('#efe9da'),red=rgb('#b3202a'),steel=rgb('#9aa3aa'),y=.25,z=-.005,near=S.q===1,fin=finer(made.canvas,1.7);S.map=onBack;
 sewn(S,[0,y+.034,z],[.092,.034,.088],.006,yellow,fin,deep);
 // letters between the bag and its lid, up by the neck
 for(const [x,a,c] of near?[[-.034,.16,paper],[.03,-.2,rgb('#dfe7ee')],[.002,.03,paper]]:[[0,.1,paper]]){const s=Math.sin(a),k=Math.cos(a),P=(u,v,h)=>[x+u*k+v*s,y+.069+h,z+.075-u*s+v*k],w=.034,l=.034;
  S.surface([[P(-w,-l,.002),P(w,-l,.002)],[P(-w,l,.004),P(w,l,.004)]].map(r=>r),false,c,made.paper);S.surface([[P(-w,l,.0005),P(w,l,.0005)],[P(-w,-l,-.0015),P(w,-l,-.0015)]],false,c,made.paper);S.tube([P(-w,l,.0022),P(w,l,.0022)],.0017,c,made.paper,4);
  if(near)S.tube([P(w*.45,l*.55,.0052),P(w*.75,l*.55,.0052)],.0042,red,made.paper,4);}
 sewn(S,[0,y+.071,z-.012],[.096,.0075,.083],.0075,yellow,fin,blue);
 // the horn: a coil with a mouth and a bell
 const h=y+.0885,ring=[],N=near?34:12;for(let k=0;k<=N;k++){const a=k/N*tau*1.18-.5,r=.026;ring.push([r*Math.cos(a)*1.25,h+(k/N)*.003,z-.012-r*Math.sin(a)]);}
 S.tube(ring,near?.0042:.006,blue,made.paper,near?6:4);const e=ring.at(-1),b=ring[0];S.tube([e,[e[0]-.012,e[1],e[2]-.02],[e[0]-.03,e[1]-.001,e[2]-.031]],t=>.0042+.0085*t*t,blue,made.paper,near?7:4);S.tube([b,[b[0]+.014,b[1],b[2]+.012]],t=>.0042+.002*t,blue,made.paper,near?6:4);
 if(near){for(const s of [-1,1]){strap(S,[[s*.058,y+.081,z-.07],[s*.058,y+.077,z-.093],[s*.058,y+.05,z-.1],[s*.058,y+.028,z-.0945]],k=>[[0,1,-.2],[0,.6,-1],[0,0,-1],[0,-.2,-1]][k],.0085,.0022,blue,made.weave);S.tube([[s*.058-.011,y+.052,z-.1035],[s*.058+.011,y+.052,z-.1035],[s*.058+.011,y+.038,z-.102],[s*.058-.011,y+.038,z-.102],[s*.058-.011,y+.052,z-.1035]],.0019,steel,made.brushed,5);}
  S.stitch(Array.from({length:19},(_,k)=>{const q=k/18*Math.PI*2;return [.082*Math.sign(Math.sin(q))*Math.abs(Math.sin(q))**.4,y+.0815,z-.012+.069*Math.sign(Math.cos(q))*Math.abs(Math.cos(q))**.4];}),.0115,.0012,rgb('#fbe3a0'));}
 S.map=null;packStraps(S,blue,made.weave,rgb('#f2b705'),steel);
}
{const old=drawLook;drawLook=(into,...a)=>{old(into,...a);if(wearing('back')==='postvaska')rigid('postvaska',into,0,buildPostBag);};}
Object.assign(thumbView,{postvaska:{yaw:2.35,tilt:.62,dist:1.6,span:.86,aim:[0,.27,0]}});Object.assign(itemView,{postvaska:{yaw:2.3,tilt:.5,dist:2,span:1.4,aim:[0,.22,-.03]}});
