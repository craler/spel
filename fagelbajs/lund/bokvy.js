'use strict';
// ---- The book of Lund as it is seen: a page in the menu with all that can be found in the town (lund/bok.js keeps count), the way to wake the giant (lund/finn.js), what was found on a flight on the
// ticket at the end of it, and three things for the wardrobe that the finds pay for.
// Moments: one of each kind of thing that can happen in Lund. The files where they happen say so with lundBook.find('stunder',id).
lundBook.group({id:'stunder',name:'Lundastunder',note:'Sådant som bara händer i Lund.',unit:'stunder',color:'#15458c',all:'Du har sett allt som Lund har att visa.',items:[
 ['finn','Jätten Finn','Han hette Finn. Det var hela hemligheten.','Något stort sover under Krafts torg.','M34 6H66L74 22 70 44 84 52 94 90H70L66 70V94H34V70L30 90H6L16 52 30 44 26 22ZM38 22V30H46V22ZM54 22V30H62V22Z'],
 ['pling','Kraftprov','Kraftmätaren sa pling.','På karnevalen i Stadsparken hänger en klocka högt upp.','M44 30H56V80H76V94H24V80H44ZM50 4A12 12 0 1 0 50 28 12 12 0 1 0 50 4Z'],
 ['hjul','Genom hjulet','Fri entré. Ingen bad om biljett.','Pariserhjulet har gott om luft mellan ekrarna.','M50 4A44 44 0 1 0 50 92 44 44 0 1 0 50 4ZM54 14A34 34 0 0 1 75 24L54 42ZM46 14V42L25 24A34 34 0 0 1 46 14ZM18 31 40 48 18 65A34 34 0 0 1 18 31ZM25 72 46 54V82A34 34 0 0 1 25 72ZM54 82V54L75 72A34 34 0 0 1 54 82ZM82 65 60 48 82 31A34 34 0 0 1 82 65Z'],
 ['torg','Torgdag inställd','Ostarna repar sig. Kanske.','Mårtenstorget har många sorters stånd. Pricka flera.','M14 12H86L96 40A10 10 0 0 1 77 40 9 9 0 0 1 59 40 9 9 0 0 1 41 40 9 9 0 0 1 23 40 10 10 0 0 1 4 40ZM12 56H20V64H80V56H88V92H80V74H20V92H12Z'],
 ['domino','Dominoeffekt','Alla föll. Ingen såg vem som började.','En cykel i Lund står aldrig ensam.','M8 88 22 22 34 25 20 90ZM34 88 56 28 67 32 45 92ZM56 86 86 42 95 48 65 92Z'],
 ['post','Brevduva','Fem brev på raken. Portot är betalt.','Ett stort brev svävar över Clemenstorget.','M4 18H96V82H4ZM14 28 50 56 86 28H14V28ZM12 36V74H88V36L50 66Z'],
 ['kaja','Hederskaja','En av oss. En av oss.','Domkyrkans kajor släpper in den som flyger mitt i flocken.','M4 40C18 26 32 26 46 44 48 36 54 34 60 38L70 40 61 44C60 52 56 56 52 58 66 56 80 62 94 80 76 72 62 72 50 72 40 72 34 78 26 90 28 78 32 68 38 60 30 46 18 38 4 40Z'],
 ['fika','Bulltjuven','Fem bullar. Noll betalda.','Kyparna på torgen bär brickan högt. Perfekt höjd.','M50 10A40 34 0 0 1 50 90 40 34 0 0 1 50 10ZM50 22A28 23 0 0 0 50 78 24 20 0 0 0 74 56 18 15 0 0 0 42 46 12 10 0 0 0 52 64L50 56A5 4 0 0 1 48 50 10 9 0 0 1 64 57 15 12 0 0 1 50 68 18 14 0 0 1 32 50 20 17 0 0 1 72 42L80 36A34 28 0 0 0 50 22Z'],
 ['stork','Storkbesök','De flög hit från Afrika. Du flög hit från torget.','På AF-borgens runda torn bor ett par som klapprar.','M8 16 44 26A13 13 0 0 1 66 36C68 50 58 54 62 62L92 74 66 80 58 94H50L54 80C34 78 34 60 46 50 50 44 46 38 42 34Z'],
 ['regn','Efter regnet','Under regnbågen blir allt vackert. Nästan allt.','Vänta ut ett skånskt regn och titta upp.','M4 80A46 46 0 0 1 96 80H84A34 34 0 0 0 16 80ZM24 80A26 26 0 0 1 76 80H64A14 14 0 0 0 36 80Z'],
].map(([id,name,text,hint,icon])=>({id,name,text,hint,icon}))});
{const l=lundBook.groups;l.unshift(l.pop());} // (first in the book)
// Where a flight begins for whoever presses one of them in the book: x, height, z, and what the bird looks at.
const inDom=[-57,6.5,-83.2,5.1,-106],inPark=[-452,23,-560,-468,-500],bookStart={'stunder:pling':[-330,24,-455,-430,-512],'stunder:hjul':[-330,24,-455,-430,-512],'stunder:torg':[100,26,-250,161,-366],'stunder:domino':[-280,21,158,-292,228],'stunder:post':1,
 'stunder:kaja':[-60,27,-45,20,-20],'stunder:fika':[-90,14,-262,-30,-251],'stunder:stork':[60,30,-20,136,43],'kyrkan:rakt':inDom,'kyrkan:orgel':inDom,'kyrkan:uret':inDom,'kyrkan:kronan':inDom,'kyrkan:klockor':[-88,44,-236,-20,-96],
 'park:fingrar':[528,19,-200,526,-137],'park:drake':inPark,'park:frisbee':inPark,'park:ankor':inPark,'park:trubadur':inPark};
// What the big signs and the prizes of other files mean for the book.
{const by={'KLONG!':'pling','TORGDAG INSTÄLLD':'torg','FINN!':'finn','GENOM PARISERHJULET':'hjul'};let soon='';
 {const old=banner;banner=(title,...a)=>{old(title,...a);if(by[title])soon=by[title];if(title==='FINN!'&&typeof fireworks!=='undefined')fireworks.volley(12,1.4,.55);};}
 {const old=award;award=(base,label,...a)=>{old(base,label,...a);if(by[label])soon=by[label];};}
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(soon){const id=soon;soon='';lundBook.find('stunder',id);}};}}
{const sheet=document.createElement('style');sheet.textContent=`.baksida:has(.fynd){height:auto!important}html:not(.tall) #goal-list .tips{max-width:calc(280*var(--u))}#goal-list .tips{white-space:normal;line-height:1.2}.bok section+section{margin-top:calc(20*var(--u));padding-top:calc(16*var(--u));border-top:calc(2*var(--u)) solid rgba(20,23,27,.16)}
.bok .rubrik{margin:0 0 calc(2*var(--u));font-size:calc(20*var(--u));font-weight:var(--mork)}.bok .rubrik+p{margin:0 0 calc(12*var(--u));font-size:calc(14.5*var(--u));font-weight:600;color:#3d4248}
.bok ul{display:grid;grid-template-columns:1fr 1fr;gap:calc(12*var(--u)) calc(20*var(--u));list-style:none;margin:0;padding:0}.tall .bok ul{grid-template-columns:1fr}
.bok li{display:grid;grid-template-columns:calc(44*var(--u)) minmax(0,1fr);gap:calc(12*var(--u));align-items:center;font-size:calc(14.5*var(--u));font-weight:600;line-height:1.22;color:#3d4248}.bok li b{display:block;font-size:calc(16.5*var(--u));font-weight:var(--mork);color:var(--svart)}
.bok li i{display:grid;place-items:center;width:calc(44*var(--u));height:calc(44*var(--u));border-radius:calc(7*var(--u));background:var(--f);color:var(--vit);box-shadow:inset 0 0 0 calc(1.6*var(--u)) var(--f),inset 0 0 0 calc(3.2*var(--u)) currentColor}.bok li i svg{width:64%;height:64%}
.bok li.kvar i{background:none;color:rgba(20,23,27,.42);box-shadow:none;border:calc(1.6*var(--u)) dashed currentColor}
.bok li>button{display:grid;grid-column:1/-1;grid-template-columns:calc(44*var(--u)) minmax(0,1fr) auto;gap:calc(12*var(--u));align-items:center;width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left}.bok li>button::after{content:'';width:calc(9*var(--u));height:calc(9*var(--u));margin-right:calc(5*var(--u));border:solid var(--gron);border-width:calc(2.6*var(--u)) calc(2.6*var(--u)) 0 0;transform:rotate(45deg)}.bok li>button:focus-visible{outline:3px solid var(--bla);outline-offset:3px;border-radius:calc(7*var(--u))}@media(hover:hover){.bok li>button:hover b,.bok li.kvar>button:hover span{color:var(--gron)}}
.bok .jatte{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:calc(4*var(--u)) calc(14*var(--u));align-items:center;margin-bottom:calc(20*var(--u));padding:calc(14*var(--u)) calc(16*var(--u));border-radius:calc(9*var(--u));background:#4d5156;color:var(--vit);box-shadow:inset 0 0 0 calc(3*var(--u)) #4d5156,inset 0 0 0 calc(5*var(--u)) currentColor;font-size:calc(15*var(--u));font-weight:600;line-height:1.25}.bok .jatte b{display:block;font-size:calc(20*var(--u));font-weight:var(--ljus)}
.bok .jatte button{color:var(--svart);background:var(--gul);font:inherit;font-size:calc(17*var(--u));font-weight:var(--mork);padding:.6em .95em;border-radius:calc(6*var(--u));white-space:nowrap}.bok .jatte button:focus-visible{outline:3px solid var(--vit);outline-offset:2px}@media(hover:hover){.bok .jatte button:hover{background:var(--vit)}}
.bok .jatte .tn{font-size:calc(18*var(--u));font-weight:var(--ljus);white-space:nowrap}@media(max-width:760px){.wide .bok ul{grid-template-columns:1fr}}.wide .bok ul{gap:calc(10*var(--u)) calc(14*var(--u))}.wide .bok .rubrik,.tall .bok .rubrik{font-size:calc(17.5*var(--u))}
#nav [data-view=bok].on{background:var(--brun)}@media(hover:hover){#nav [data-view=bok]:hover{background:var(--brun)}}#nav [data-view=bok] .tn{margin-left:auto;font-size:.8em;opacity:.75}.tall #nav [data-view=bok] .tn,.wide #nav [data-view=bok] .tn{display:none}`;document.head.append(sheet);}
const bookArt=d=>'<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+d+'"/></svg>',bookSign='M46 22C36 13 21 11 6 14V80C21 77 36 79 46 88ZM54 22C64 13 79 11 94 14V80C79 77 64 79 54 88Z',notYet='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" d="M30 32C30 6 72 8 70 34 69 50 50 48 50 66M50 88V88.500"/></svg>';
const giantCard=()=>{if(typeof wakeFinn!=='function')return '';const open=finnOpen(),won=typeof finnWon==='function'&&finnWon();
 return '<div class="jatte"><div><b>'+(open?'Jätten Finn':'Något sover här')+'</b>'+(won?'Han är sten nu. Men sten kan vakna.':open?'Han vill riva domkyrkan. Hinn före.':'Klara 10 uppdrag så vaknar det.')+'</div>'+(open?'<button type="button" data-finn="1">Väck honom</button>':'<span class="tn">'+Math.min(10,doneAll())+' / 10</span>')+'</div>';};
const bookLine=(g,i)=>{const on=lundBook.has(g.id,i.id),near=bookStart[g.id+':'+i.id],inner=on?'<i>'+bookArt(i.icon||g.icon||bookSign)+'</i><span><b>'+i.name+'</b>'+i.text+'</span>':'<i>'+notYet+'</i><span>'+i.hint+'</span>';
 return '<li'+(on?' style="--f:'+(i.color||g.color)+'"':' class="kvar"')+'>'+(near?'<button type="button" data-near="'+g.id+':'+i.id+'">'+inner+'</button>':inner)+'</li>';};
views.bok=()=>['Lundaboken',lundBook.all()+' av '+lundBook.of()+' hittade','<div class="bok">'+giantCard()+lundBook.groups.map(g=>'<section><p class="rubrik"><span>'+g.name+'</span><span class="tn">'+lundBook.count(g.id)+' / '+g.items.length+'</span></p><p>'+(g.id==='stunder'?'Tryck på en så börjar du i närheten.':g.note)+'</p><ul>'+
 [...g.items].sort((a,b)=>lundBook.has(g.id,b.id)-lundBook.has(g.id,a.id)).map(i=>bookLine(g,i)).join('')+'</ul></section>').join('')+'</div>'];
document.querySelector('.panel').addEventListener('click',e=>{const on=e.target.closest('[data-near]');if(!on)return;const id=on.dataset.near;if(state==='pause')state='end';if(id==='stunder:post'){start();pigeonPost.begin();return;}
 const [x,y,z,a,b]=bookStart[id],far=q=>Math.hypot(q.at[0]-a,q.at[1]-b);world.at=[...cardPlaces].sort((p,q)=>far(p)-far(q))[0].id;world.pick=true;keepLund();start();Object.assign(bird,{x,y,z,angle:Math.atan2(a-x,b-z)});[cameFrom[0],cameFrom[1],cameFrom[2]]=[x,y,z];
 const [g,i]=id.split(':'),it=lundBook.groups.find(q=>q.id===g).items.find(q=>q.id===i);$('goal-list').innerHTML='<li class="stad">Lundaboken</li><li class="tips">'+it.hint+'</li>';}); // (what was pressed, and not the missions of the place)
{const b=document.createElement('button');b.dataset.view='bok';b.innerHTML='<i class="ruta brun">'+bookArt(bookSign)+'</i>Lundaboken';document.querySelector('#nav [data-view=help]').after(b);} // (in the place of the high scores, which are not used here)
document.querySelector('.panel').addEventListener('click',e=>{if(!e.target.closest('[data-finn]'))return;world.at='dom';world.pick=true;keepLund();if(state==='pause')state='end';start();wakeFinn();});
// The ticket at the end of the flight says what was new.
{const old=panel;panel=(title,body,go,more='')=>{if(state!=='menu'&&state!=='pause'&&!racing&&run.found?.length){const l=run.found,n=l.length,m=ui.form==='wide'?2:5;more=String(more).replace('<nav class="hel lankar">',s=>'<div class="hel fynd"><small>Nytt i Lundaboken</small><p class="ifylld">'+(n>m+1?l.slice(0,m).join(', ')+' och '+(n-m)+' till':l.join(', '))+'</p></div>'+s);}old(title,body,go,more);};}
// ---- What the finds pay for. A stone with a rune that glows, on a cord of leather; the cap of a captain, for whoever leads the flock; and a yellow sou'wester.
const lundLooks={runsten:['neck','Finns runsten','Den är varm. Ingen vågar fråga varför.','Besegra jätten Finn',5,()=>[+(typeof finnWon==='function'&&finnWon()),1]],
 kapten:['head','Kaptensmössa','Flocken har röstat. Det var enda kandidaten.','Hitta alla duvor i flocken',4,()=>[lundBook.count('flock'),lundBook.total('flock')||12]],
 sydvast:['head','Sydväst','Skånskt sommarplagg.','Hitta alla lundaoriginal',4,()=>[lundBook.count('original'),lundBook.total('original')||12]]};
for(const [id,[slot,name,about,need,rarity,have]] of Object.entries(lundLooks)){const at=lookList.findIndex(l=>l.id===(slot==='neck'?'gift':'krona'));lookList.splice(slot==='neck'?at-3>0?lookList.findIndex(l=>l.id==='ryggsack'):at:at,0,{id,name,slot,rarity,about,need,have});}
function buildRuneStone(S){
 const near=S.q===1,cord=rgb('#4a2c18'),stone=rgb('#5d6166'),dark=rgb('#3f4347'),lit=rgb('#7fe8ff'),{u,n}=throat(),M0=near?72:24,path=[];
 for(let i=0;i<=M0;i++){const a=i/M0*tau+Math.PI/2,sag=Math.max(0,-Math.sin(a));path.push(headPt(.2-.024*Math.sin(a),a,.005+.026*sag**4));}
 S.tube(path,.0048,cord,made.leather,near?8:4);const low=path[M0/2],M=[0,low[1]-u[1]*.046,low[2]-u[2]*.046+.008];
 S.map=p=>[M[0]+p[0],M[1]+p[1]*u[1]+p[2]*n[1],M[2]+p[1]*u[2]+p[2]*n[2]]; // y up along the breast, z out from it
 const N=near?26:9,edge=(k,s)=>{const a=k/N*tau,r=1+.055*Math.sin(a*3+1)+.035*Math.sin(a*5+.4);return [Math.sin(a)*.034*r*s,Math.cos(a)*.044*r*s-.002];},ring=(s,z)=>Array.from({length:N},(_,k)=>[...edge(k,s),z]);
 S.surface([ring(.5,-.004),ring(.96,-.003),ring(1,.004),ring(.93,.0105),ring(.7,.0135),ring(.02,.0145)],true,j=>j>2?stone:dark,near?finer(made.hammered,.8):dyn);
 for(const p of [[[-.009,-.026],[-.009,.026]],[[-.009,.012],[.014,.026]],[[-.009,-.004],[.012,.009]]])S.tube(p.map(([x,y])=>[x,y,.0148]),.0027,lit,aglow,near?6:3); // the rune F
 S.tube([[0,.036,.004],[0,.046,.010],[0,.052,.002],[0,.044,-.004]],.003,cord,made.leather,near?6:3);S.map=null;
}
function buildCaptainHat(S){
 const far=S.q<1,c=[0,.379,.33],sz=1.08,n=S.seg(52),white=rgb('#f1efe8'),shade=rgb('#cfccc2'),navy=rgb('#141c33'),gold=rgb('#dcae3a'),black=rgb('#0b0c10');S.map=tip(c,.05,-.06);
 S.surface([[.0868,-.004],[.0888,0],[.0888,.026],[.0878,.03]].map(([r,y])=>circ(c,n,r,y,sz)),true,navy,made.twill);
 const crown=[[.0876,.029],[.096,.038],[.112,.05],[.121,.058],[.1235,.063],[.121,.068],[.112,.071],[.08,.074],[.04,.0755],[1e-4,.076]];
 S.surface((far?crown.filter((_,k)=>[0,2,4,6,9].includes(k)):crown).map(([r,y])=>circ(c,n,r,y,sz,a=>(y-.029)*2.2*r*Math.cos(a))),true,j=>j<2?shade:white,finer(made.canvas,1.5));
 const band=k=>Array.from({length:n+1},(_,i)=>{const a=(i/n-.5)*Math.PI*.98;return [c[0]+.0908*Math.sin(a),c[1]+k,c[2]+.0908*Math.cos(a)*sz];});for(const k of far?[.008]:[.006,.0095])S.tube(band(k),.0021,gold,made.gold,5); // a cord of gold over the peak
 const m=S.seg(20),J=far?2:6,peak=(u,t,d)=>{const a=u*1.05,l=.054*Math.sqrt(Math.max(0,1-Math.abs(u)**2.6)),r=.088+l*t;return [c[0]+r*Math.sin(a)*(1-.06*t),c[1]+.002-.026*t*t*(l/.054)-.012*t+d-.6*(r*Math.sin(a))**2,c[2]+r*Math.cos(a)*sz];},face=d=>Array.from({length:J+1},(_,j)=>Array.from({length:m+1},(_,i)=>peak(i/m*2-1,j/J,d)));
 S.surface(face(.0018).reverse(),false,black,made.lacquer);S.surface(face(-.0018),false,rgb('#1d1e22'),made.felt);S.tube(Array.from({length:m+1},(_,i)=>peak(i/m*2-1,.97,.002)),.0024,gold,made.gold,5);
 // The badge: a pigeon's wings on either side of a disc.
 const on=hatSpot([c[0],c[1]+.017,c[2]+.0905*sz],0);S.surface([[.0125,0],[.012,.003],[.008,.0045],[1e-4,.005]].map(([r,w])=>Array.from({length:S.seg(18)},(_,i,q=i/S.seg(18)*tau)=>on(r*Math.sin(q),r*Math.cos(q)+.012,w))),true,j=>j>1?navy:gold,made.gold);
 for(const s of [-1,1])for(let k=0;k<(far?1:3);k++)S.tube([on(s*.011,.014-k*.005,.003),on(s*(.024-k*.003),.019-k*.006,.001),on(s*(.034-k*.006),.016-k*.0065,-.004)],t=>.0026*(1-t)+.0007,gold,made.gold,5);
 S.map=null;
}
function buildSouwester(S){
 const far=S.q<1,c=[0,.374,.325],sz=1.1,n=S.seg(48),yellow=rgb('#e8b512'),deep=rgb('#b9860a'),inside=rgb('#5b4a1e');S.map=tip(c,-.03,-.09);
 const back=a=>(1-Math.cos(a))/2,brim=(r,y,a)=>{const b=back(a),long=r*(1+.34*b**1.6);return [c[0]+long*Math.sin(a)*(1-.1*b),c[1]+y-.05*b**1.5*(r-.085)/.05+(1-b)**3*.017*(r-.085)/.05,c[2]+long*Math.cos(a)*sz];},row=(r,y)=>Array.from({length:n},(_,i)=>brim(r,y,i/n*tau));
 S.surface([row(.084,-.004),row(.105,-.012),row(.134,-.026)],true,inside,made.felt);S.surface([row(.134,-.026),row(.1355,-.0235),row(.134,-.0215),row(.108,-.007),row(.087,.002)],true,yellow,made.lacquer);
 const dome=[[.087,.002],[.0868,.022],[.082,.044],[.07,.062],[.05,.0745],[.026,.081],[1e-4,.083]];S.surface((far?dome.filter((_,k)=>k%2===0):dome).map(([r,y])=>circ(c,n,r,y,sz)),true,yellow,made.lacquer);
 if(!far){for(let k=0;k<6;k++){const a=k/6*tau+.3;S.tube(dome.slice(0,6).map(([r,y])=>[c[0]+(r+.0004)*Math.sin(a),c[1]+y,c[2]+(r+.0004)*Math.cos(a)*sz]),.0011,deep,made.lacquer,4);}
  for(const r of [.101,.117])S.tube(Array.from({length:n+1},(_,i)=>{const p=brim(r,mix(-.0045,-.0145,(r-.101)/.016),i/n*tau);return [p[0],p[1]+.0012,p[2]];}),.0009,deep,made.lacquer,4);}
 S.lathe([[1e-4,.0055],[.006,.004],[.0085,0]],[c[0],c[1]+.082,c[2]],deep,made.lacquer,12);S.map=null;
}
{const old=drawLook;drawLook=(into,...a)=>{old(into,...a);const h=wearing('head');if(h==='kapten')rigid('kapten',into,1,buildCaptainHat);else if(h==='sydvast')rigid('sydvast',into,1,buildSouwester);if(wearing('neck')==='runsten')rigid('runsten',into,undefined,buildRuneStone);};}
Object.assign(thumbView,{kapten:{yaw:.85,tilt:.14,dist:1.2,span:.52,aim:[0,.4,.33]},sydvast:{yaw:1.15,tilt:.12,dist:1.25,span:.6,aim:[0,.385,.3]},runsten:{yaw:.55,tilt:-.18,dist:1.2,span:.56,aim:[0,.11,.24]}});
Object.assign(itemView,{runsten:{yaw:.6,tilt:-.14,dist:1.4,span:.9,aim:[0,.14,.22]}});
