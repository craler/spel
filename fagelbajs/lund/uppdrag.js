'use strict';
// ---- In Lund the bird does not hunt for points but for things to do. Each of the ten places on the postcard (lund/vykort.js) has three missions: leave something on the place itself, and
// two more that belong to it. They come one after the other while the bird flies, without a pause and without a list to choose from: whoever comes to a place gets the next one there, and
// whoever flies off somewhere else has let it go. What is done is done for good. The points are still counted, for the wanted level and the wardrobe, but nothing on the screen speaks of them.
//
// A mission: id, name, say (what to do), end (what is said when it is done), and one of these:
//  n + unit: hits. What counts is who(h) for a person, label (what it was called, with near(x,z) if it matters where), spot(x,y,z) for where a drop lands (>=0 counts; with each: every number once),
//    or food: pieces that lie on the square. marks(): where to put the signs, [[x,y,z]…]. time: seconds from the first hit.
//  rings: [[x,y,z]…] to fly through in order. time: seconds from the first one. quiet: nothing may be dropped on the way.
//  from + to: fetch something in the first ring and take it to the second. load: what it is.
const inBox=(x,z,a,b,c,d)=>x>a&&x<c&&z>b&&z<d,closeTo=(x,z,r)=>q=>(q.x-x)**2+(q.z-z)**2<r*r,someOf=f=>people.filter(h=>!scored.has(h.id)&&!h.umb&&f(h)).map(h=>[h.x,h.y+2.5,h.z]);
const nearest=l=>{let best=null,far=1e9;for(const q of l){const d=Math.hypot(q[0]-bird.x,q[2]-bird.z);if(d<far){far=d;best=q;}}return best;},parade=()=>events.find(e=>e.kind==='student'&&!e.over&&!e.fled);
const byBorgen=closeTo(141,28,64),onMartens=closeTo(161,-366,60),inParken=closeTo(-430,-512,115),onBike=h=>h.bike&&onKyrkogatan(h.x,h.z),GLASS=[[500,46,529,64],[519,34,529,49],[498,71,551,79]]; // (the last ones are the greenhouses)
const missions={
 dom:[{id:'torn',name:'Klockren',say:'Pricka båda tornen',end:'Det hördes ända till Dalby.',unit:'torn',n:2,each:true,spot:(x,y,z)=>y>26?domTowers.findIndex(([a,b,c,d])=>inBox(x,z,a,c,b,d)):-1,marks:()=>domTowers.map(([a,b,c,d])=>[(a+b)/2,55,(c+d)/2])},
  {id:'glipa',name:'Nålsögat',say:'Flyg mellan tornen',end:'Fem meter till godo på varje sida.',unit:'ringar',rings:[[-75,42,-95.5],[-23,42,-95.5],[45,40,-92]]}],
 kung:[{id:'post',name:'Kungens post',say:'Flyg brevet från Grand till Kungshuset',end:'Kungen är inte hemma. Lägg det på trappan.',load:'brev',from:[-302,16,-126],to:[16,22,16],time:35,got:'Till Kungshuset!',get:'Hämta brevet'},
  {id:'cykel',name:'Cykelbana',say:'Träffa tre cyklister på Kyrkogatan',end:'Nu cyklar de fortare.',unit:'cyklister',n:3,who:onBike,marks:()=>someOf(onBike),at:()=>[-53,0,clamp(bird.z,-125,125)]}],
 uni:[{id:'fontan',name:'Källkritik',say:'Bajsa i fontänen',end:'Källan är inte längre tillförlitlig.',unit:'fontänen',n:1,spot:(x,y,z)=>(x-53.3)**2+(z-67.3)**2<6?0:-1,marks:()=>[[53.3,3.6,67.3]]},
  {id:'student',name:'Examen',say:'Träffa åtta i studenttåget',end:'Alla fick godkänt. Och en fläck.',unit:'studenter',n:8,label:/^STUDENT|^FÖRSOVEN|^FANB|^BANDEROLL|^FLAK-DJ|^DIRIGENT/,at:()=>{const e=parade();return e?[e.x,0,e.z]:null;},tick:()=>{if(!parade())startParade();}}],
 af:[{id:'varv',name:'Borgvarvet',say:'Ett varv runt borgen på 35 sekunder',end:'Vakten blev yr.',unit:'ringar',time:35,rings:[[96,22,30],[122,23,82],[178,23,86],[208,23,36],[196,22,-22],[150,22,-48],[106,22,-28]]},
  {id:'plugg',name:'Pluggstress',say:'Träffa fem vid borgen',end:'De skyller på tentan.',unit:'träffar',n:5,who:byBorgen,marks:()=>someOf(byBorgen)}],
 ub:[{id:'bok',name:'Försenad bok',say:'Flyg boken från universitetet till UB',end:'Bara elva år för sent.',load:'bok',from:[20,16,62],to:[233,20,430],time:40,got:'Till biblioteket!',get:'Hämta boken'},
  {id:'tyst',name:'Tyst i biblioteket',say:'Ett varv runt UB utan att bajsa',end:'Så tyst har det aldrig varit.',unit:'ringar',quiet:true,rings:[[205,18,412],[198,17,450],[222,17,500],[275,17,508],[318,17,470],[318,17,415],[280,17,376],[228,17,378]]}],
 allh:[{id:'spiral',name:'Spiralen',say:'Flyg i spiral runt tornet',end:'Högre upp bor bara helgonen.',unit:'ringar',rings:[200,270,340,410,480,550].map((a,k)=>[30.5+36*Math.sin(a*DEG),30+6*k,508+36*Math.cos(a*DEG)])},
  {id:'sparvagn',name:'Nästa hållplats',say:'Pricka spårvagnen',end:'Den kör vidare. Med fläck.',unit:'spårvagn',n:1,label:/^SPÅRVAGN/,marks:()=>tramSpots(),at:()=>nearest(tramSpots())||[24,0,540]}],
 bot:[{id:'palm',name:'Gödsel',say:'Gödsla växthuset tre gånger',end:'Palmerna växte en meter i natt.',unit:'givor',n:3,spot:(x,y,z)=>y>1.2&&GLASS.some(b=>inBox(x,z,...b))?0:-1,marks:()=>[[511.5,13,55]]},
  {id:'blom',name:'Blombud',say:'Flyg blommor till Mårtenstorget',end:'De luktar nästan bara blommor.',load:'blommor',from:[512,15,-106],to:[161,10,-366],time:42,got:'Till Mårtenstorget!',get:'Hämta blommorna'}],
 mart:[{id:'lunch',name:'Torglunch',say:'Ät tre saker på torget',end:'Mätt, belåten och laddad.',unit:'matbitar',n:3,food:true,marks:()=>job.food?job.food.filter(f=>!f.got).map(f=>[f.x,2,f.z]):[]},
  {id:'rusning',name:'Rusningstid',say:'Träffa fem på torget på 45 sekunder',end:'Torget är tomt. Osten är kvar.',unit:'träffar',n:5,time:45,who:onMartens,marks:()=>someOf(onMartens)}],
 park:[{id:'slalom',name:'Slalom',say:'Lågt över gräset, genom ringarna',end:'Gräset är nyklippt. Av dig.',unit:'ringar',rings:[[-398,9,-546],[-438,6,-564],[-471,6,-536],[-460,6,-494],[-417,6,-487],[-392,9,-523]]},
  {id:'picknick',name:'Picknick',say:'Träffa fyra i Stadsparken',end:'De hade ändå glömt såsen.',unit:'träffar',n:4,who:inParken,marks:()=>someOf(inParken)}],
 tag:[{id:'biljett',name:'Sista minuten',say:'Flyg biljetten från Stortorget till tåget',end:'Dörrarna stängs. Tack, duvan.',load:'biljett',from:[-30,12,-251],to:[-353,14,96],time:45,got:'Till Lund C!',get:'Hämta biljetten'},
  {id:'lila',name:'Lila linjen',say:'Bajsa på ett Pågatåg vid perrongen',end:'Tåget är försenat. Orsak: duva.',unit:'Pågatåg',n:1,label:/^TÅGTRÄFF/,near:(x,z)=>inStation(x,z,25),marks:()=>lundTrains.coaches.filter(c=>c.k===1&&c.soiled!==run&&inStation(c.x,c.z,25)).map(c=>[c.x,5.4,c.z])}]};
const tramSpots=()=>typeof lundTram==='undefined'?[]:lundTram.cars().filter((c,k)=>k%5===2&&c.soiled!==run).map(c=>[c.x,5,c.z]); // (the middle one of the five parts of each)
// What the place itself is called when it is to be hit, and where a flight that begins there begins: a clear way in, 140 m off.
const placeSay={dom:'Bajsa på domkyrkan',kung:'Bajsa på Kungshuset',uni:'Bajsa på universitetet',af:'Bajsa på AF-borgen',ub:'Bajsa på biblioteket',allh:'Bajsa på Allhelgonakyrkan',bot:'Bajsa i Botaniska trädgården',mart:'Bajsa på Mårtenstorget',park:'Bajsa i Stadsparken',tag:'Bajsa på Lund C'},
 placeShort={ub:'Biblioteket',allh:'Allhelgona',bot:'Botaniska'},placeFrom={dom:[-88,-236],kung:[-114,-43],uni:[15,-63],af:[-16,-3],ub:[167,307],allh:[31,348],bot:[351,-77],mart:[100,-218],park:[-317,-399],tag:[-195,64]};
for(const p of cardPlaces){p.short=placeShort[p.id]||p.name;p.jobs=[{id:'',name:p.name,say:placeSay[p.id],end:p.after,unit:'',n:1,stamp:true},...missions[p.id]];}
// ---- What has been done, kept on this device: done (place:mission), at (the place the bird was last busy with), turn (which of the missions of a place comes next, when one has been left).
const allJobs=cardPlaces.length*3,world=(()=>{const q=save.json('varld',{}),ids=cardPlaces.flatMap(p=>missions[p.id].map(m=>p.id+':'+m.id));return {done:new Set((Array.isArray(q.done)?q.done:[]).filter(k=>ids.includes(k))),at:cardPlaces.some(p=>p.id===q.at)?q.at:'dom',turn:{}};})();
const keepLund=()=>save.put('varld',{done:[...world.done],at:world.at}),isDone=(p,m)=>m.stamp?stamped.has(p.id):world.done.has(p.id+':'+m.id),doneIn=p=>p.jobs.filter(m=>isDone(p,m)).length,doneAll=()=>stamped.size+world.done.size;
const placeNow=()=>cardPlaces.find(p=>p.id===world.at),leftAt=p=>{const l=p.jobs.filter(m=>!isDone(p,m));return l.length?l[(world.turn[p.id]||0)%l.length]:null;};
const nextPlace=()=>{let best=null,far=1e9;for(const p of cardPlaces)if(leftAt(p)){const d=Math.hypot(p.at[0]-bird.x,p.at[1]-bird.z);if(d<far){far=d;best=p;}}return best;};
// Whoever does things in Lund gets on, the way one does there.
const ranks=[[0,'Turist'],[2,'Inneboende'],[5,'Recentior'],[9,'Lundensare'],[14,'Magister'],[19,'Docent'],[25,'Professor'],[allJobs,'Hedersdoktor']],rankAt=n=>ranks.filter(r=>n>=r[0]).at(-1)[1];
const finnUp=()=>typeof finnGiant!=='undefined'&&!!finnGiant.g&&finnGiant.g.phase!=='stone'; // (while the giant is about, nobody asks for anything else: lund/finn.js)
// ---- What goes on now. job: {p: place, m: mission, got, bits, ring: which one is next, from: when the clock started or null, L: the rings, food}
let job=null,jobWait=0,rankNews='',guide=null,gates=null,farFor=0;const cameFrom=[0,0,0];
const timeLeft=()=>job&&job.m.time&&job.from!==null?job.m.time-(elapsed-job.from):null;
function giveJob(p,quiet){
 const m=leftAt(p);if(!m)return false;job={p,m,got:0,bits:0,ring:0,from:null,L:null,food:null};guide=p;farFor=0;
 if(world.at!==p.id){world.at=p.id;keepLund();}
 if(m.rings||m.from)hangRings(m.rings||[m.from,m.to]);
 if(!quiet)banner(m.name,m.say,'way',3);
 return true;
}
// The rings are those of the ring course (js/rings.js), which knows the first one in its list as the goal.
function hangRings(l){
 const n=l.length;job.L=l.map((p,i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(n-1,i+1)],d=b.map((v,k)=>v-a[k]),far=Math.hypot(d[0],.8*d[1],d[2]);return {p:[...p],d:[d[0]/far,.8*d[1]/far,d[2]/far]};});
 ringSet.length=0;ringSet.push(job.L[n-1],...job.L.slice(0,n-1));gates={next:0,from:0,fine:0,path:[],splits:[],burst:[],done:0,ghost:null,shown:false,told:null};
}
function jobDone(){
 const {p,m}=job,was=rankAt(doneAll());if(!m.stamp)world.done.add(p.id+':'+m.id);keepLund();(run.tasks||=[]).push(m.stamp?m.say:m.name);
 if(gates)gates.done=elapsed;const n=doneAll(),now=rankAt(n+(m.stamp&&!stamped.has(p.id)?1:0));if(now!==was||m.stamp&&rankAt(n-1)!==now)rankNews=now;
 banner(m.stamp?m.name:m.name+' – klart!',m.end,'way',3.2);[523,659,784,1047].forEach((f,k)=>tone(f,f*1.01,k>2?.32:.13,'triangle',.07,k*.085));rumble(.3,.6,180);
 job=null;jobWait=elapsed+3.5;goalShut=elapsed+3.2;lastDone=[p,m];cardButton();
}
let goalShut=0,lastDone=null; // (the green sign says that it is done for as long as this)
function jobLost(title,sub){banner(title,sub,'',2);tone(300,150,.3,'triangle',.09);tone(220,110,.35,'triangle',.08,.16);job.got=job.bits=job.ring=0;job.from=null;if(job.food)job.food=null;}
function placeStamped(p){if(job&&job.m.stamp&&job.p===p){jobDone();return;}(run.tasks||=[]).push(placeSay[p.id]);const now=rankAt(doneAll());if(now!==rankAt(doneAll()-1))rankNews=now;banner(p.name,'Stämpel '+stamped.size+' av '+cardPlaces.length+' på vykortet','way',2.6);[659,988].forEach((f,k)=>tone(f,f*1.01,.16,'triangle',.05,.26+k*.09));}
const hitJob=k=>{ // one more of what counts
 if(!job||k<0)return;const m=job.m;if(m.each){if(job.bits&1<<k)return;job.bits|=1<<k;}else if(m.spot){if(elapsed-(job.last??-9)<.7)return;job.last=elapsed;}
 job.got++;if(job.from===null)job.from=elapsed;if(job.got>=m.n)jobDone();
};
{const old=soilPerson;soilPerson=(h,p)=>{const n=run.people;old(h,p);if(run.people>n&&job&&job.m.who&&job.m.who(h))hitJob(0);};}
{const old=award;award=(base,label,p,y,pos)=>{old(base,label,p,y,pos);if(racing)return;const m=job&&job.m;if(m&&m.label&&m.label.test(label)&&(!m.near||pos&&m.near(pos[0],pos[2])))hitJob(0);};}
{const old=splashAt;splashAt=(x,y,z,n,p,...a)=>{old(x,y,z,n,p,...a);if(p&&job&&job.m.spot&&state==='play'&&!(typeof probe!=='undefined'&&probe))hitJob(job.m.spot(x,y,z));};}
{const old=eatFood;eatFood=f=>{old(f);if(job&&job.m.food&&(job.food&&job.food.includes(f)||onMartens(f)))hitJob(0);};}
{const old=drop;drop=()=>{const n=sprayCount;old();if(sprayCount>n&&job&&job.m.quiet&&job.ring)jobLost('Schhh!','Börja om från första ringen');};}
// Something to eat, spread over the square. It lies there until it has been eaten.
function layFood(){
 job.food=[];const kinds=['brod','pizza','brod'],[x,z]=job.p.at;
 for(let k=0;k<3;k++)for(let n=0;n<60;n++){const a=k*tau/3+Math.random()*1.4,r=8+20*Math.random(),X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;
  if(n<50&&(solid(X,3,Z,2.6)||typeof lundTorg!=='undefined'&&[...lundTorg.stalls,lundTorg.cart,...lundTorg.vans].some(o=>Math.hypot(o.x-X,o.z-Z)<4.4)||thingAt(X,1.5,Z,2)||treesOf(block(Math.floor(X/tile),Math.floor(Z/tile))).some(([tx,tz,s])=>Math.hypot(X-tx,Z-tz)<2.4*s+3)))continue;
  job.food.push({x:X,y:0,z:Z,kind:kinds[k],yaw:Math.random()*tau,born:elapsed,got:0});break;}
}
// What the mission has laid out is caught from a little farther away and higher up than other food: the stalls stand close.
{const old=updateFood;updateFood=dt=>{old(dt);if(!job||!job.food||bird.snare>0)return;for(const f of job.food)if(!f.got&&Math.hypot(f.x-bird.x,f.z-bird.z)<4.4&&bird.y<6.8)eatFood(f);};}
// Every frame: the rings, the clock, and whether the bird is still at it.
function flyJob(){
 const b=bird,to=[b.x,b.y,b.z],step=Math.hypot(b.x-cameFrom[0],b.y-cameFrom[1],b.z-cameFrom[2]),L=job&&job.L;
 if(gates)for(let i=gates.burst.length;i-->0;)if(elapsed-gates.burst[i].at>.7)gates.burst.splice(i,1);
 if(L&&step<14){
  const i=job.ring,n=L.length,g=L[i],k=i===n-1?0:i+1;gates.next=k;
  if(job.m.from){const dx=g.p[0]-b.x,dz=g.p[2]-b.z,far=Math.hypot(dx,dz);if(far>15)g.d=[dx/far,0,dz/far];} // it turns to whoever is coming
  const side=q=>(q[0]-g.p[0])*g.d[0]+(q[1]-g.p[1])*g.d[1]+(q[2]-g.p[2])*g.d[2],a=side(cameFrom),c=side(to);
  if(a*c<=0&&a!==c){const t=a/(a-c),off=Math.hypot(...to.map((v,q)=>cameFrom[q]+(v-cameFrom[q])*t-g.p[q]));
   if(off<course.r+.6){gates.burst.push({k,at:elapsed});ringTone(i+1,true);if(!i)job.from=elapsed;job.ring++;
    if(job.ring===n){jobDone();}else if(!i&&job.m.from){tone(660,990,.12,'triangle',.07,.1);banner(job.m.got,job.m.time+' sekunder. Klockan går','way',1.9);}}}
 }
 for(let q=0;q<3;q++)cameFrom[q]=to[q];
 if(!job)return;const m=job.m;
 if(m.tick&&elapsed-(job.tick??-9)>2){job.tick=elapsed;m.tick();}
 if(m.food){if(!job.food)layFood();for(const f of job.food)if(!f.got&&!foods.includes(f))foods.push(f);}
 const left=timeLeft();if(left!==null){if(left<0)jobLost('För sent',m.from?m.get+' igen':m.rings?'Börja om från första ringen':'Försök igen');else if(left<5&&Math.ceil(left)!==job.beep){job.beep=Math.ceil(left);tone(880,880,.07,'square',.03);}return;}
 // Whoever comes to another place gets what is to be done there. And whoever is far from all of it has left it.
 const near=Math.hypot(job.p.at[0]-b.x,job.p.at[1]-b.z);job.near=Math.min(job.near??1e9,near); // (still on the way there: what is flown over does not count)
 if(!job.got&&!job.ring&&!m.from&&near>job.near+25){const q=cardPlaces.find(q=>q!==job.p&&leftAt(q)&&Math.hypot(q.at[0]-b.x,q.at[1]-b.z)<q.r+20);if(q&&near>job.p.r+55){leaveJob();giveJob(q);return;}}
 const spots=[job.p.at,...(L?L.map(g=>[g.p[0],g.p[2]]):[])],at=m.at&&m.at();if(at)spots.push([at[0],at[2]]);
 if(Math.min(...spots.map(q=>Math.hypot(q[0]-b.x,q[1]-b.z)))>job.p.r+210)farFor+=1;else farFor=0;if(farFor>90)leaveJob();
}
function leaveJob(){const {p,m}=job;if(!m.stamp)world.turn[p.id]=(world.turn[p.id]||0)+1;if(gates)gates.done=elapsed;job=null;jobWait=elapsed+.5;guide=null;}
{const old=updateEvent;updateEvent=dt=>{old(dt);if(state!=='play'||racing)return;if(finnUp()){if(job)leaveJob();jobWait=elapsed+3;return;}flyJob();if(job||lundSigns.giant()||elapsed<jobWait||elapsed<bannerUntil-.3)return;
  if(rankNews){banner(rankNews,rankNews==='Hedersdoktor'?'Alla 30 uppdrag. En hatt väntar i garderoben':doneAll()+' av '+allJobs+' uppdrag i Lund','fest',rankNews==='Hedersdoktor'?5:2.4);fanfare(true);if(rankNews==='Hedersdoktor')salute();rankNews='';return;}
  // The next thing at the same place if there is one, or at the place the bird comes to.
  if(!guide||!leftAt(guide))guide=nextPlace();const here=cardPlaces.filter(p=>leftAt(p)&&Math.hypot(p.at[0]-bird.x,p.at[1]-bird.z)<p.r+(p===guide?85:30)).sort((a,b)=>(b===guide)-(a===guide))[0];if(here)giveJob(here);};}
// A doctor's degree in Lund is fired off with cannons.
const salute=()=>{for(let k=0;k<4;k++){burst({from:420,to:50,gain:1.1,attack:.004,dur:.9,delay:.9+k*.85});tone(74,30,.7,'sine',.3,.9+k*.85);}shake=Math.max(shake,.5);};
{const old=reset;reset=()=>{old();run.tasks=[];job=null;gates=null;guide=null;jobWait=0;rankNews='';lastDone=null;goalShut=0;
  const p=leftAt(placeNow())?placeNow():nextPlace()||placeNow(),[x,z]=placeFrom[p.id];bird.x=x;bird.z=z;bird.y=32;bird.angle=Math.atan2(p.at[0]-x,p.at[1]-z);cameFrom[0]=x;cameFrom[1]=32;cameFrom[2]=z;if(!racing)giveJob(p,true);layBoard();};}
// ---- What is seen of it. The things that are carried: triangles, made once, in metres with the bird's own directions (x right, y up, z ahead).
const loads=(()=>{
 const shape=draw=>{const l=[],tri=(a,b,c,col)=>l.push([a,b,c,rgb(col)]),quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col);};
  const box=(x0,y0,z0,x1,y1,z1,col)=>{const v=(i,j,k)=>[i?x1:x0,j?y1:y0,k?z1:z0];quad(v(0,0,1),v(1,0,1),v(1,1,1),v(0,1,1),col);quad(v(1,0,0),v(0,0,0),v(0,1,0),v(1,1,0),col);quad(v(1,0,1),v(1,0,0),v(1,1,0),v(1,1,1),col);quad(v(0,0,0),v(0,0,1),v(0,1,1),v(0,1,0),col);quad(v(0,1,1),v(1,1,1),v(1,1,0),v(0,1,0),col);quad(v(0,0,0),v(1,0,0),v(1,0,1),v(0,0,1),col);};
  const gem=(x,y,z,r,col)=>{const n=7,P=(i,h,q)=>[x+Math.cos(i*tau/n)*q*r,y+h*r,z+Math.sin(i*tau/n)*q*r];for(let i=0;i<n;i++){tri([x,y+r*.8,z],P(i+1,.3,.95),P(i,.3,.95),col);quad(P(i,.3,.95),P(i+1,.3,.95),P(i+1,-.5,.7),P(i,-.5,.7),col);}};
  draw({tri,quad,box,gem});return l;};
 return {
  brev:shape(({tri,quad,box})=>{box(-.25,-.17,-.014,.25,.17,.014,'#f6f1e2');for(const s of [-1,1]){const z=s*.0155,f=(a,b,c,col)=>s>0?tri(a,b,c,col):tri(a,c,b,col);f([-.25,.17,z],[0,-.02,z*1.5],[.25,.17,z],'#d8cfb6');f([-.235,.165,z*1.7],[0,-.002,z*1.9],[.235,.165,z*1.7],'#fbf8ee');}
   for(const s of [-1,1])for(let i=0;i<10;i++){const q=k=>[.052*Math.cos(k*tau/10),.052*Math.sin(k*tau/10)-.01,s*.032];s>0?tri([0,-.01,.036],q(i),q(i+1),'#b3202a'):tri([0,-.01,-.036],q(i+1),q(i),'#b3202a');}}),
  bok:shape(({box})=>{box(-.17,-.23,-.05,.17,.23,-.036,'#7a2f22');box(-.17,-.23,.036,.17,.23,.05,'#7a2f22');box(-.175,-.23,-.05,-.15,.23,.05,'#642519');box(-.15,-.215,-.036,.155,.215,.036,'#efe6cd');for(const s of [-1,1])box(-.1,.06,s>0?.05:-.054,.11,.12,s>0?.054:-.05,'#d9b04a');box(-.178,.09,-.03,-.174,.15,.03,'#d9b04a');}),
  biljett:shape(({box})=>{box(-.26,-.13,-.01,.26,.13,.01,'#6c4a95');for(const s of [-1,1]){const a=s>0?.01:-.014,b=s>0?.014:-.01;box(-.21,-.09,a,.1,.09,b,'#f6f3fa');box(.14,-.09,a,.155,.09,b,'#cbb8e2');box(-.18,.02,a*(1.3),.06,.055,b*1.3,'#6c4a95');box(-.18,-.05,a*1.3,-.02,-.02,b*1.3,'#9a86b8');}}),
  blommor:shape(({tri,quad,box,gem})=>{const n=8,P=(i,y,r)=>[Math.cos(i*tau/n)*r,y,Math.sin(i*tau/n)*r];for(let i=0;i<n;i++){quad(P(i,.06,.17),P(i+1,.06,.17),P(i+1,-.2,.045),P(i,-.2,.045),i%2?'#e9dfc6':'#d6c9a8');quad(P(i,-.2,.045),P(i+1,-.2,.045),P(i+1,-.3,.03),P(i,-.3,.03),'#4c7a38');}
   box(-.055,-.21,-.055,.055,-.17,.055,'#c2307a');['#e0457f','#f2c230','#ffffff','#e2562f','#b04bc0','#f07fb0','#f7d94e','#e0457f'].forEach((c,k)=>{const a=k*2.4,r=k?.105:0;gem(Math.cos(a)*r,.12+(k%3)*.022,Math.sin(a)*r,.062,c);});for(let k=0;k<5;k++){const a=k*1.26+.5;gem(Math.cos(a)*.15,.07,Math.sin(a)*.15,.05,'#5f9a45');}})};
})();
const loadAt=(l,k,at)=>{for(const [a,b,c,col] of l)dyn.tri(at(a[0]*k,a[1]*k,a[2]*k),at(b[0]*k,b[1]*k,b[2]*k),at(c[0]*k,c[1]*k,c[2]*k),col);};
{const old=ringArt.fill;ringArt.fill=()=>{old();const l=job&&loads[job.m.load];if(!l||state==='menu'||state==='end'||previewLooks())return;
  if(!job.ring){const [x,y,z]=job.L[0].p,a=elapsed*1.5,s=Math.sin(a),c=Math.cos(a);if(Math.hypot(x-camera.x,z-camera.z)<420)loadAt(l,5.4,(X,Y,Z)=>[x+X*c+Z*s,y+Y+.25*Math.sin(elapsed*2),z-X*s+Z*c]);}
  else if(camView!==2){const sway=.12*Math.sin(elapsed*5.2),lag=clamp(-(bird.climb||0)*.02,-.3,.3);loadAt(l,.8,(X,Y,Z)=>birdPoint([X+sway*(Y-.2)*.6,Y-.3,Z-.06+lag*(Y-.2)]));}};}
// The drawing of the ring course only knows its own flight: for a moment it is told that this is one.
const asRace=fn=>{if(!gates||state==='menu'||state==='end'||gates.done&&!gates.burst.length)return;const r=racing,q=ringRun;racing=true;ringRun=gates;try{fn();}finally{racing=r;ringRun=q;}};
{const old=ringArt.draw;ringArt.draw=trial=>{if(trial||racing){old(trial);return;}if(!previewLooks())asRace(()=>old());};}
// A round green sign over what counts right now, and the stamp over the places that have something left to do.
function markSign(){
 const key='uppdrag',sp=textCache.get(key);if(sp)return sp;
 return sprite(key,42,60,g=>{g.beginPath();g.moveTo(21,36);g.lineTo(21,57);g.lineWidth=5.6;g.strokeStyle=signCol.natt;g.stroke();g.lineWidth=2.8;g.strokeStyle='#fff';g.stroke();
  g.shadowColor='rgba(10,19,38,.55)';g.shadowBlur=3*ink;g.beginPath();g.arc(21,20,17,0,tau);g.fillStyle=signCol.gron;g.fill();g.shadowColor='transparent';
  g.beginPath();g.arc(21,20,14.6,0,tau);g.lineWidth=2.5;g.strokeStyle=signCol.vit;g.stroke();g.beginPath();g.arc(21,20,8.4,0,tau);g.lineWidth=3.2;g.stroke();g.beginPath();g.arc(21,20,3.2,0,tau);g.fillStyle=signCol.vit;g.fill();});
}
const jobAim=()=>{ // where the arrow points
 if(!job){const g=finnGiant.busy&&finnGiant.g;return g?[g.x,0,g.z]:guide&&[guide.at[0],0,guide.at[1]];}const m=job.m;if(job.L)return job.L[job.ring].p;if(m.stamp)return [job.p.at[0],0,job.p.at[1]];const l=(m.marks?m.marks():[]).filter((_,k)=>!(m.each&&job.bits&1<<k));return nearest(l)||m.at&&m.at()||[job.p.at[0],0,job.p.at[1]];};
// The next ring is not in the picture: an arrow at the side to turn to.
function sideArrow([x,y,z]){
 if(state!=='play')return;const v=cameraPoint([x,y,z]),s=v[2]>.6&&screen(v),big=s?.55*course.r*scale/v[2]:0;if(s&&s[0]>-big&&s[0]<width+big&&s[1]>-big&&s[1]<height+big)return;
 const a=wrap(Math.atan2(x-bird.x,z-bird.z)-bird.angle+Math.PI,tau)-Math.PI;if(Math.abs(a)<.3)return;const side=Math.sign(a),k=Math.max(1,ui.u)*(1+.08*Math.sin(elapsed*8));
 ctx.save();ctx.translate(width/2+side*Math.min(width*.36,330*Math.max(1,ui.u)),height*.4);ctx.scale(side*k,k);ctx.beginPath();for(const [i,[p,q]] of [[-20,-9],[2,-9],[2,-21],[27,0],[2,21],[2,9],[-20,9]].entries())i?ctx.lineTo(p,q):ctx.moveTo(p,q);ctx.closePath();
 ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle=signCol.rod;ctx.stroke();ctx.fillStyle=signCol.gul;ctx.fill();ctx.restore();
}
{const old=pickTip;pickTip=()=>{const t=old();return t==='fire'&&job&&job.L?'':t;};} // (which ring?)
{const old=drawEventHud;drawEventHud=()=>{
  if(!racing&&!finnUp()){
   for(const q of cardPlaces){if(!leftAt(q)||job&&job.p===q&&!job.m.stamp)continue;const main=job?job.p===q:guide===q,far=Math.hypot(q.at[0]-bird.x,q.at[1]-bird.z),reach=main?900:170;if(far>reach||far<9)continue;const p=point([q.at[0],q.y,q.at[1]]);if(!p)continue;
    const k=(.62+.42*clamp(1-far/190,0,1))*Math.max(.85,ui.u),sp=placeSign(q);ctx.globalAlpha=clamp((reach-far)/40,0,1);ctx.drawImage(sp.c,p[0]-25*k,p[1]-81*k,50*k,84*k);ctx.globalAlpha=1;}
   if(job&&job.m.marks){let n=0;const m=job.m,l=m.marks().filter((_,k)=>!(m.each&&job.bits&1<<k)).map(q=>[Math.hypot(q[0]-bird.x,q[2]-bird.z),q]).sort((a,b)=>a[0]-b[0]);
    for(const [far,q] of l){if(n>2||far>320)break;const p=point(q);if(!p)continue;n++;const k=(.55+.4*clamp(1-far/130,0,1))*Math.max(.85,ui.u);ctx.globalAlpha=clamp((320-far)/50,0,1);putPost(markSign(),p[0],p[1],k);ctx.globalAlpha=1;}}
   if(job&&job.L)sideArrow(job.L[job.ring].p);}
  old();};}
// ---- The signs round the edges. Top left: how many are done, instead of points. Top right, in green: what to do now, how far it has come, and an arrow to it.
{const sheet=document.createElement('style');sheet.textContent=`#goal[hidden]{display:none}#goal p{display:flex;align-items:center;gap:.35em;white-space:nowrap}#goal-what{overflow:hidden;text-overflow:ellipsis}#goal-way{flex:none;display:flex;align-items:center;gap:.25em;margin-left:auto}#goal-way[hidden]{display:none}#goal-way svg{width:1.05em;height:1.05em}
#feathers{order:2}#lap-n{display:block;order:1;margin-left:calc(-11*var(--u));font-size:calc(17*var(--u));font-weight:600;opacity:.9}:is(.wide,.tall) #lap-n{display:none}
#goal-list .stad{font-weight:var(--mork);font-size:1.1em}#goal-list i svg{width:62%;height:62%}#goal-list .gjort{opacity:.55}
.panel[data-kind=menu] #ringgo{grid-template-columns:auto auto;align-items:center;column-gap:calc(7*var(--u))}#ringgo b{font-weight:inherit}#ringgo span{grid-column:1/-1}#ringgo svg{width:calc(38*var(--u));height:calc(34*var(--u))}:is(.wide,.tall) #ringgo svg{width:calc(27*var(--u));height:calc(25*var(--u))}
.hallplats p>.tn{white-space:nowrap}.tall body.menu #overlay{--sb:calc(34px + env(safe-area-inset-bottom))}
.hallplats .tavelhuvud button{color:inherit;font:inherit;font-size:calc(17*var(--u));font-weight:600;padding:.35em .8em;margin-right:calc(-14*var(--u));border-radius:calc(5*var(--u));box-shadow:inset 0 0 0 calc(1.6*var(--u)) currentColor}.hallplats .tavelhuvud button:focus-visible{outline:3px solid var(--gul);outline-offset:2px}@media(hover:hover){.hallplats .tavelhuvud button:hover{background:var(--vit);color:var(--gron)}}
:is(.wide,.tall) .hallplats .tavelhuvud button{font-size:calc(14.5*var(--u));margin-right:calc(-9*var(--u))}
.vykort h3{margin:0 0 calc(12*var(--u));font-size:calc(20*var(--u));font-weight:var(--mork)}.vykort ul{display:grid;grid-template-columns:1fr 1fr;gap:calc(5*var(--u)) calc(10*var(--u));list-style:none;margin:0 calc(-8*var(--u));padding:0}.tall .vykort ul{grid-template-columns:1fr}
.vykort li>button{width:100%;height:100%;display:grid;grid-template-columns:calc(52*var(--u)) minmax(0,1fr);gap:calc(12*var(--u));align-items:center;padding:calc(5*var(--u)) calc(8*var(--u));border-radius:calc(6*var(--u));text-align:left;font:inherit;font-size:calc(14.5*var(--u));font-weight:600;line-height:1.22;color:#3d4248}.vykort li b{display:block;font-size:calc(16.5*var(--u));font-weight:var(--mork);color:var(--svart)}
.vykort li>button:focus-visible{outline:3px solid var(--bla);outline-offset:-2px}@media(hover:hover){.vykort li>button:hover{background:rgba(21,69,140,.12)}}
.vykort .steg{display:flex;gap:calc(4*var(--u));margin-top:calc(5*var(--u))}.vykort .steg i{width:calc(11*var(--u));height:calc(11*var(--u));border-radius:50%;box-shadow:inset 0 0 0 calc(2*var(--u)) var(--gron)}.vykort .steg .on{background:var(--gron)}
.vykort .marke{position:relative}.vykort .marke>svg{display:block;width:100%;overflow:visible}.vykort .marke>svg+svg{position:absolute;left:46%;top:44%;width:66%}
.wide .vykort li>button{grid-template-columns:calc(42*var(--u)) minmax(0,1fr);gap:calc(9*var(--u));font-size:calc(13.5*var(--u))}.wide .vykort li b{font-size:calc(15.5*var(--u))}.wide .vykort h3,.tall .vykort h3{font-size:calc(17.5*var(--u))}
.tall #meter{padding:0 calc(9*var(--u))}.tall #stars{gap:calc(2*var(--u))}.tall #stars svg{width:calc(17*var(--u));height:calc(17*var(--u))}.tall #goal{width:min(calc(236*var(--u)),calc(100vw - 150*var(--u)))}.wide body:has(#goal-way:not([hidden])){--gw:min(calc(226*var(--u)),calc(100vw - var(--sl) - var(--sr) - 2*var(--kn) - 337*var(--u)))}
.vykort>p{margin-top:calc(16*var(--u));padding-top:calc(12*var(--u));border-top:calc(2*var(--u)) solid rgba(20,23,27,.16);font-size:calc(17*var(--u))}
#nav [data-view=scores]{display:none}.lapp .orter{display:grid;grid-template-columns:1fr 1fr;gap:calc(3*var(--v)) calc(16*var(--v));margin:0;padding:0;list-style:none;font-size:calc(15*var(--v))}.lapp .orter li{display:flex;justify-content:space-between;gap:calc(8*var(--v))}`;document.head.append(sheet);
 const way=document.createElement('span');way.id='goal-way';way.className='tn';way.hidden=true;way.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M50 6 86 90 50 70 14 90Z"/></svg><span id="goal-far"></span>';document.querySelector('#goal p').append(way);
 const arrow=way.firstChild;let turned=null,line='';
 goalHud=playing=>{
  if(playing&&!job&&(!guide||!leftAt(guide)))guide=nextPlace();const up=finnUp();if($('goal').hidden!==up)$('goal').hidden=up;
  const m=job&&job.m,won=!job&&elapsed<goalShut&&lastDone,left=timeLeft(),clock=left===null?'':Math.max(0,Math.ceil(left))+' s';let head='',what='',share=0,stops=3;
  if(won){head='Klart:';what=lastDone[1].stamp?lastDone[0].short:lastDone[1].name;share=1;}
  else if(!m){if(finnGiant.busy){head='Jätten Finn';stops=4;share=finnGiant.g.lit.filter(Boolean).length/4;}else if(guide){head=guide.short;share=doneIn(guide)/3;}else{head='Lund';what='är klart';share=1;}}
  else if(m.stamp){head=job.p.short;share=doneIn(job.p)/3;}
  else if(m.from){head=clock||m.get;what=clock?m.got.replace(/^Till |!$/g,''):'';stops=2;share=job.ring/2+(clock?.5*clamp(1-Math.hypot(job.L[1].p[0]-bird.x,job.L[1].p[2]-bird.z)/Math.hypot(m.to[0]-m.from[0],m.to[2]-m.from[2]),0,.96):0);}
  else{const n=m.rings?m.rings.length:m.n,got=m.rings?job.ring:job.got;head=clock||got+' / '+n;what=clock?got+' av '+n:m.unit;stops=n>8?5:n;share=got/n;}
  hud('goal-n',head);hud('goal-what',what);const now=stops+'|'+Math.floor(60*share);if(now!==line){line=now;$('goal-line').innerHTML=stopLine(222,stops,share,{r:5.5,h:15});}
  $('goal').classList.toggle('won',!!won);$('goal-list').classList.toggle('on',playing&&!up&&elapsed<goalIntro&&!finnGiant.busy);
  const at=playing&&!won?jobAim():null,far=at?Math.hypot(at[0]-bird.x,at[2]-bird.z):0;if(way.hidden!==!at)way.hidden=!at;if(!at)return;
  hud('goal-far',far<25?'här':(far<100?Math.round(far/5)*5:Math.round(far/10)*10)+' m');const a=far<25?180:Math.round((wrap(Math.atan2(at[0]-bird.x,at[2]-bird.z)-bird.angle+Math.PI,tau)-Math.PI)*360/tau/4)*4;if(a!==turned){turned=a;arrow.style.transform='rotate('+a+'deg)';}
 };}
$('lap-n').textContent='uppdrag';
{const old=hud;hud=(id,v)=>old(id,id==='points'&&!racing?doneAll()+'/'+allJobs:v);}
// The board that hangs there for the first seconds of a flight: the place, and what there is to do.
const placeRows=(p,row)=>p.jobs.map((m,i)=>row(m,isDone(p,m),i)).join('');
function layBoard(){const p=job?job.p:placeNow();$('goal-list').innerHTML='<li class="stad">'+p.name+'</li>'+placeRows(p,(m,on,i)=>'<li class="'+(on?'gjort':'')+'"><i>'+(on?signIcon('ja'):i+1)+'</i>'+m.say+'</li>');}
// ---- The three missions of the ordinary game, their level and what is said about them, are not used here.
startGoals=()=>{goalsFlying=true;};checkGoals=()=>{};goalsSoFar=()=>goals;endGoals=()=>{goalsFlying=false;return {};};
goalPanel=()=>{const p=placeNow(),n=doneAll();return '<div class="hel niva"><p><span>'+rankAt(n)+' i Lund</span><span>'+n+' av '+allJobs+'</span></p>'+busLine(cardPlaces.length,n/allJobs)+'</div><ul class="hel kryss">'+placeRows(p,(m,on)=>'<li><div>'+tickBox(on)+m.say+'</div></li>')+'</ul>';};
{const old=postSigns;postSigns=()=>{old();const n=doneAll(),sign=$('level');if(racing)return;sign.previousElementSibling.textContent='Klara';sign.textContent=n;$('rank').textContent=rankAt(n);$('info').textContent=n<allJobs?allJobs-n+' kvar i Lund':'Klar med Lund';cardButton();};}
function cardButton(){const b=$('ringgo');b.innerHTML='<svg viewBox="0 0 110 100" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" d="M5 14H105V86H5Z"/><path fill="currentColor" d="M70 26H93V54H70Z"/><path stroke="currentColor" stroke-width="6" stroke-linecap="round" d="M19 36H52M19 50H52M19 64H44"/></svg><b class="tn">'+doneAll()+'/'+allJobs+'</b><span>Vykort</span>';}
{const b=$('ringgo');b.hidden=false;b.dataset.view='vykort';cardButton();}
// The card is also the map: press a place, and the flight begins there.
views.vykort=()=>['Vykort',doneAll()+' av '+allJobs+' uppdrag','<div class="vykort"><h3>'+(doneAll()<allJobs?'Tryck på en plats så börjar du där':'Hela Lund är klart')+'</h3><ul>'+cardPlaces.map((q,i)=>{const on=stamped.has(q.id),m=leftAt(q);
  return '<li><button type="button" data-plats="'+q.id+'"><span class="marke">'+(on?stampPicture(q)+splatSign(i*7+3,16):emptyStamp)+'</span><span><b>'+q.name.replace(/(tets|gona)(?=bib|kyr)/,'$1&shy;')+'</b>'+(m?m.say:q.after)+'<span class="steg" role="img" aria-label="'+doneIn(q)+' av 3">'+q.jobs.map(m=>'<i class="'+(isDone(q,m)?'on':'')+'"></i>').join('')+'</span></span></button></li>';}).join('')+
 '</ul><p>'+cardWords()+'</p>'+(cardFull()?doneAll()<allJobs?'<p class="cause">Alla '+allJobs+' uppdrag ger duvan en doktorshatt.</p>':'':'<p class="cause">Tio stämplar ger duvan en studentmössa.</p>')+'</div>'];
document.querySelector('.panel').addEventListener('click',e=>{const b=e.target.closest('[data-plats]');if(!b)return;world.at=b.dataset.plats;world.pick=true;keepLund();if(state==='pause')state='end';start();});
// The pause, and the ticket at the end of a flight.
{const old=panel;panel=(title,body,go,more='')=>{
  body=String(body);const p=job?job.p:placeNow();
  if(racing||state==='menu'){old(title,body,racing?go:doneAll()?'Fortsätt':'Börja',more);return;}
  if(state==='pause'){old(title,'<div class="hallplats"><h2 class="skylt gron lyse tavelhuvud">'+p.name+'<button type="button" data-view="vykort">Vykort '+doneAll()+' / '+allJobs+'</button></h2><ul class="skylt vit lyse tavla">'+placeRows(p,(m,on)=>{
    const now=job&&job.m===m,n=m.rings?m.rings.length:m.from?2:m.n,got=on?n:now?m.rings||m.from?job.ring:job.got:0;return '<li><p><span>'+m.say+'</span><span class="tn">'+(on?'Klart':now&&n>1?got+' / '+n:'')+'</span></p>'+busLine(Math.min(n,8),got/n,true)+'</li>';})+'</ul></div>',go,more);return;}
  const n=(run.tasks||[]).length;
  body=body.replace(/<div class="hel avgift">.*?<\/div>/s,()=>'<div class="hel avgift"><small>Uträttat</small><p class="summa tn"><b>'+n+'</b> uppdrag</p><em class="stampel'+(n?'':' tom')+' tn">'+doneAll()+' av '+allJobs+'</em></div>').replace(/<form id="save".*?<\/form>/s,'');
  more=String(more).replace(/<div class="hel" id="board">.*?<\/ol>.*?<\/div>|<div class="hel" id="board">.*?<\/div>/s,()=>'<div class="hel"><small>Lund</small><ul class="orter">'+cardPlaces.map(p=>'<li><span>'+p.short+'</span><span class="tn">'+doneIn(p)+' / 3</span></li>').join('')+'</ul></div>').replace(/<div class="(smalt)?"><small>(Skyltmål|Rekord)<\/small>.*?<\/div>/gs,'').replace('data-view="scores">Topplista','data-view="vykort">Vykort');
  old(title,body,go,more);};}
{const old=views.help;views.help=()=>{const v=old();v[2]=v[2].replace('<ul class="regler">',()=>'<ul class="regler">'+rule(rulePlate(signIcon('sevart'),'gron'),'<b>Flyg dit pilen pekar.</b> Tio platser med tre uppdrag var. Kommer du till en plats får du nästa uppdrag där. Det du har klarat är klart för gott.'))
  .replace(' Hög fart ger dubbelt. Lågflyg också. Högt upp ger hälften.','').replace(/<b>Vid [^<]*? poäng blir du efterlyst\.<\/b>/,'<b>Bajsa på många så blir du efterlyst.</b>').replace(/<li>(?:(?!<\/li>).)*?(?:sitter över det som är värt mer|Ringbanan är ett eget spel)(?:(?!<\/li>).)*?<\/li>/gs,'');return v;};}
// No numbers rise from what is hit, no sign says what it pays, and nothing doubles.
{const old=award;award=(...a)=>{const n=popups.length;old(...a);if(racing)return;if(popups.length>n)popups.length=n;if(feed[0]&&feed[0].t===elapsed)feed[0].amount=0;};}
{const old=eatFood;eatFood=f=>{old(f);if(feed[0]&&feed[0].t===elapsed)feed[0].amount=0;};}
{const old=extra;extra=(id,html)=>old(id,!racing&&(id==='combo'||id==='chip')?'':html);}
{const old=postSign,none={c:document.createElement('canvas')};none.c.width=none.c.height=1;postSign=what=>typeof what==='number'?none:old(what);}
{const old=plate;plate=(str,...a)=>old(String(str).replace(/, [\d\s.]+ poäng$/,''),...a);}
// What costs points in the ordinary wardrobe is a reward for missions here.
for(const [id,n] of [['halsduk',3],['kedja',10],['guld',17],['jetpack',24]]){const l=lookList.find(l=>l.id===id);if(l){l.need='Klara '+n+' uppdrag i Lund';l.have=()=>[Math.min(doneAll(),n),n];}}
{const l=lookList.find(l=>l.id==='gloria');if(l)l.need='Pricka många innan du tappar en fjäder';}
tipTexts.dive=['Shift fäller in vingarna','DYK fäller in vingarna',()=>padWord('dive')+' fäller in vingarna']; // (nothing pays double here)
if(state==='menu'){reset();homeMenu();}
