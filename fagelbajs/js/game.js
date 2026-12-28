'use strict';
// Game rules and simulation: flight, spray, scoring, threats, crash.
const thresholds=[100,400,1000,2000,3500], fallen=new Map(), wrecks=new Map();
let combo=0,comboTime=0,bestCombo=0,feathers=3,shield=0,carsHit=0,best=0;
best=save.num('best');
const numberFormat=new Intl.NumberFormat('sv-SE'),number=n=>numberFormat.format(n); // one formatter, made once: toLocaleString builds a new one on every call
// ---- Topplista: one list for everybody, kept in Supabase. The browser keeps its own copy as well,
// which is what is shown if the shared list cannot be reached.
const scoreApi='https://lcnyzjuehtmqnbyyltqh.supabase.co/rest/v1/scores', scoreKey='sb_publishable_GNuIC6yLUsEjypuHn4mzGg_aVqgZODl';
let scores=[],lastName='',shared=null,sharedAt=0;
// Rows from outside (the shared list, or what the browser remembers) are never trusted: one odd row used to stop the whole game.
function cleanRows(list){return (Array.isArray(list)?list:[]).filter(s=>s&&typeof s.name==='string'&&Number.isFinite(s.points)).map(s=>({name:s.name.slice(0,12),points:Math.floor(s.points),stars:clamp(Math.floor(+s.stars)||0,0,5)}));}
const noName='Anonym duva';let sendFailed=false; // what a flight without a name is called on this device
scores=cleanRows(save.json('scores',[]));lastName=save.text('name');if(lastName===noName)lastName='';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function board(){return testSite?scores:shared||scores;} // the test site keeps its own list
function fetchScores(){
 sharedAt=Date.now();
 return fetch(scoreApi+'?select=name,points,stars&order=points.desc,created_at.asc&limit=20',{headers:{apikey:scoreKey}})
  .then(r=>r.ok?r.json():Promise.reject(r.status)).then(list=>{if(Array.isArray(list))shared=cleanRows(list);return shared;}).catch(()=>null);
}
fetchScores().then(()=>{if($('view').dataset.name==='scores'&&!$('view').hidden)openView('scores');});
function scoreList(mark=-1,count=10){
 return '<ol class="lista tn">'+board().slice(0,count).map((s,i)=>'<li class="'+(i===mark?'me':'')+'"><em>'+(i+1)+'</em><span>'+esc(s.name)+'</span><i role="img" aria-label="'+s.stars+' stjärnor">'+starSign(1).repeat(s.stars)+'</i><b>'+number(s.points)+'</b></li>').join('')+'</ol>'+
  (testSite?'<p class="cause">Testläge: listan sparas bara på den här enheten.</p>':shared?'':'<p class="cause">Den gemensamma listan gick inte att nå. Här visas bara den här datorns.</p>');
}
// Said under the list when a score that was sent on the way into the next flight never arrived.
const sendNote=()=>sendFailed?'<p class="cause">Din förra poäng kunde inte skickas, men är sparad här.</p>':'';
// Saves locally at once, then sends it to the shared list. done(place,sent) is called once the answer is back; sent is null when
// it stays on this device: a flight that nobody has put a name on is never sent, or the shared list would fill up with them.
function saveScore(name,done){
 const given=name.trim().slice(0,12),named=!!given&&given!==noName,entry={name:named?given:noName,points,stars:wanted,date:Date.now()};
 scores.push(entry);scores.sort((a,b)=>b.points-a.points);scores=scores.slice(0,10);if(named)lastName=entry.name;
 try{localStorage.setItem('fagelbajs.scores',JSON.stringify(scores));localStorage.setItem('fagelbajs.name',lastName);}catch{}
 const place=list=>list.findIndex(s=>s.name===entry.name&&s.points===entry.points);
 if(testSite||!named){if(done)setTimeout(()=>done(place(board()),testSite||null));return place(board());}
 fetch(scoreApi,{method:'POST',signal:AbortSignal.timeout?.(12000),headers:{apikey:scoreKey,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({name:entry.name,points:entry.points,stars:entry.stars})})
  .then(r=>r.ok).catch(()=>false).then(ok=>{sendFailed=!ok;return ok?fetchScores():null;}).then(()=>{if(done)done(place(board()),!sendFailed);});
 return place(board());
}
// ---- The end of a flight: the crash, the replay of the best hit on the whole screen, then the panel. A crash is cut short when
// there is a replay to come, so the wait is about the same either way, and one fresh press or tap goes straight to the panel.
const crashTime=3.7,crashTimeReplay=1.4; // seconds on the crash's own clock, which starts slowly: add about .45
const replayTime=2800,skipAfter=1200,restartAfter=700; // milliseconds: the replay alone, until a crash can be skipped, until the panel lets go
let endPanel=null,endAt=0; // endPanel shows the panel; it is only set while the replay has the screen to itself
const clipComing=()=>!!killClip||!!killPending&&replay.length>5;
function finish(heading,cause,action,now){
 if(state==='end')return; // a flight is counted once, whoever ends it
 state='end';closeClip();countFlight();$('feedback').classList.remove('on');
 keys.clear();checkFeats();const missions=endGoals();
 const record=points>best;if(record){best=points;try{localStorage.setItem('fagelbajs.best',String(best));}catch{}}
 const top=board().slice(0,10),listed=points>0&&(top.length<10||points>top.at(-1).points);if(Date.now()-sharedAt>20000)fetchScores();
 const mins=Math.floor(elapsed/60),secs=String(Math.floor(elapsed%60)).padStart(2,'0'),head='<header><i>P</i>',field=(name,value,x='')=>'<div class="'+x+'"><small>'+name+'</small><p class="ifylld">'+value+'</p></div>';
 // The ticket: first what everybody wants to know, then what is new or close, and a stub for the name. The rest of the numbers and the list are on its other side.
 const first='<section class="lapp" id="ticket"><div class="huvud">'+head+'Parkeringsanmärkning</header><h2>'+heading.toUpperCase()+'</h2></div><div class="remsa"><div><div class="blankett"><div class="falt">'+
  field('Orsak',cause,'orsak')+field('Fordon',vehicleName(),'fordon')+
  '<div class="hel avgift"><small>Avgift</small><p class="summa tn"><b>'+number(points)+'</b> poäng</p>'+(record?'<em class="stampel">Nytt rekord</em>':points?'<em class="stampel tom tn">Rekord '+number(best)+'</em>':'<em class="stampel">Frikänd</em>')+'</div>'+
  goalPanel(missions)+(looksLive?lookNews():'')+'</div><p class="fin"><span>'+smallPrint[flights%smallPrint.length]+'</span><button type="button" class="vand-lank" data-turn="1">Se baksidan</button></p></div>'+
  (listed?'<form id="save" class="talong"><label for="name">På topplistan! Välj ett namn:</label>'+(testSite?'':'<small>Alla kan se det.</small>')+'<div class="rad"><span class="reg"><i>S</i><input id="name" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Duvans namn" value="'+esc(lastName)+'"></span><button class="skylt spara">Spara</button></div></form>':'')+'</div></div></section>';
 const more='<section class="lapp baksida"><div class="blankett">'+head+'Baksidan<small>Bajsa ej på denna sida.</small><span class="kladd">'+splatSign(flights+40,26,'style="left:50%;top:46%;--d:calc(48*var(--v))"')+'</span></header><div class="falt">'+field('Plats',placeName(),'plats')+field('I luften',mins+':'+secs)+field('Träffar',hits)+field('Bilar',carsHit)+field('Bästa kombo','×'+bestCombo)+
  field('Stjärnor',wanted+' av 5')+field('Skyltmål',run.stars,'smalt')+field('Rekord',number(best))+'<div class="hel" id="board">'+(board().length?scoreList()+sendNote():'<p class="cause">Topplistan är tom. Än så länge.</p>')+'</div>'+
  '<nav class="hel lankar">'+[['looks','Garderob'],['scores','Topplista'],['feats','Bedrifter'],['settings','Inställningar']].filter(v=>looksLive||v[0]!=='looks').map(([v,name])=>'<button type="button" data-view="'+v+'">'+name+'</button>').join('')+'</nav></div>'+
  '<p class="fin"><span class="skrivet">Duvans underskrift: '+signIcon('fot')+'</span><button type="button" class="vand-lank" data-turn="0">Se framsidan</button></p></div></section>';
 endPanel=()=>{
  endPanel=null;$('feedback').classList.remove('on');panel(heading,first,action,more);fitTicket(true);
  for(let i=0;i<6;i++)burst({type:'bandpass',from:2300-130*(i%2),q:3,gain:.045,dur:.045,delay:.1+.075*i}); // the ticket is printed
  if(record||!points)tone(190,60,.09,'triangle',.1,.96); // and stamped
  const form=$('save');if(!form)return;
  form.onsubmit=e=>{
   e.preventDefault();const name=$('name').value,list=$('board'),said=document.createElement('p');
   if(!name.trim()){form.querySelector('label').textContent='Skriv ett namn först:';$('name').focus({preventScroll:true});return;}
   const show=(place,sent)=>{
    said.innerHTML=sent===undefined?'Skickar …':sent===false?'Kunde inte skickas, men är sparad här.':sent===null?'Sparad på den här enheten.':'Inskickad'+(place>=0&&(testSite||shared)?': plats '+(place+1)+' på topplistan.':'.')+'<small>Tack för din medverkan.</small>';
    list.innerHTML=scoreList(place,Math.max(10,place+1));const me=list.querySelector('.me');if(me)list.scrollTop=me.offsetTop-list.clientHeight/2;};
   show(saveScore(name,show));said.id='saved';said.className='talong';said.style.minHeight=form.offsetHeight+'px';form.replaceWith(said); // as tall as the form, so that the button stays put under the finger
   $('go').focus({preventScroll:true});if(document.querySelector('.panel').dataset.kind==='end')turnTicket(true); // the list is on the other side, with the new name in it
  };
 };
 endAt=performance.now();
 if(killClip){document.body.classList.remove('crashed');document.body.classList.add('replay');} // the replay plays in colour, with nothing on top
 if(!killClip||now)endPanel();
}
const crashCause=c=>c.cause?c.cause:c.thrown?'Träffad av frukt.':c.vehicle?'Bilen vann.':c.ground?'Marken vann.':'Huset vann.';
// What is said about it while the head of the ticket is large. On the ticket there is only room for the cause.
const crashNote={'Floden vann.':'Duvor är inte änder.','Kanalen vann.':'Duvor är inte änder.','Bron vann.':'Den går över. Du gick emot.','Kajen vann.':'Den har stått där sedan 1700-talet.','Sightseeingbåten vann.':'Biljetten kostar 240 kronor.','Pråmen vann.':'Den väjer inte.','Ballongduvan vann.':'Du mötte dig själv i dörren.','Mixerbordet vann.':'Nu blev det rundgång.','Portalen vann.':'Fram till den gick det bra.','Ekan vann.':'Två åror mot två vingar.','Motorbåten vann.':'Den hade högerregeln.','Segelbåten vann.':'Skeppet kommer lastat. Med dig.','Flaggstången vann.':'Flaggan vajar på halv stång.','Fontänen vann.':'Ett bad var ändå på tiden.','Grillen vann.':'Fågel stod inte på menyn. Förrän nu.','Klätterställningen vann.':'Åldersgräns: 3 till 12 år.','Lastbilen vann.':'Den skulle bara lossa.','Målställningen vann.':'Stolpe ut.','Målnätet vann.':'Mål!','Studsmattan vann.':'En i taget, står det.','Torkvindan vann.':'Du snurrade klart.','Tvätten vann.':'Den får gå i maskinen en gång till.',
 'Containern vann.':'Innehåll: ännu fler containrar.','Silon vann.':'Full med fågelfrö. Tyvärr.','Kyrktornet vann.':'Högre makter ingrep.','Tv-tornet vann.':'Direktsänt.','Antennen vann.':'Bilden blev lite sämre i hela stan.','Vattentornet vann.':'Det rubbades inte.','Kranen vann.':'Den lyfte inte ett finger.','Pariserhjulet vann.':'Ett varv till?','Marken vann.':'Den låg där hela tiden.','Nätet vann.':'Kommunen vill ha tillbaka det.','Huset vann.':'Det stod helt stilla.','Bilen vann.':'Den hade företräde.','Trädet vann.':'Det var där först.','Träffad av frukt.':'Fem om dagen räcker.','Stridsvagnen vann.':'Ingen är förvånad.','Luftballongen vann.':'Den kör i 9 km/h.','Höken tog dig.':'Den tackar för maten.','Helikoptern vann.':'Den har motor.',
 'Statyn vann.':'Äntligen hämnd.','Lyktstolpen vann.':'Den lyser av skadeglädje.','Parasollet vann.':'Det skyddar mot allt från ovan.','Fikabordet vann.':'Bullen klarade sig.','Torgståndet vann.':'Tomaterna är på extrapris.','Bänken vann.':'Den satt kvar.',
 'Papperskorgen vann.':'Du räknas som matavfall.','Pollaren vann.':'Den stoppar bilar också.','Cyklarna vann.':'Ingen av dem hade lyse.','Elskåpet vann.':'Det var en stöt.','Brevlådan vann.':'Du töms vardagar klockan 18.','P-automaten vann.':'Tiden har gått ut.',
 'Blomlådan vann.':'Blommor brukar man få efteråt.','Häcken vann.':'Den var nyklippt.','Skorstenen vann.':'Det osar.','Fläkten vann.':'Du blev blåst.','Antennen vann.':'Nu är det myrornas krig i tv:n.','Takterrassen vann.':'Du stod inte på listan.',
 'Balkongen vann.':'Fin utsikt, i alla fall.','Burspråket vann.':'Någon spillde kaffet.','Markisen vann.':'Solen fick skulden.','Scenen vann.':'Publiken vill ha extranummer.'};
// What the authorities have to say. Another line for every flight.
const smallPrint=['Kan överklagas hos närmaste katt.','Betalas i brödsmulor inom åtta dagar.','Fjädrar återlämnas ej.','Du har rätt till en advokat, men inte råd.','Utdömd av P-vakt 117, nedbajsad.','Kvittot får ej användas som toapapper.','Det hjälper inte att säga kutter.','Fiskmåsar betalar dubbelt.','Blanketten tål fukt. Den har fått vänja sig.','Du har rätt att tiga. Magen har inte det.','Avgiften dras från fågelbordet.','Duvan är varnad. Duvan lyssnade inte.','Gäller även statyer.','Vittnen: elva. Alla behöver tvätta håret.'];
const vehicles=['Duva, utan ljus','Duva, läcker','Duva, obesiktigad','Duva, överlastad','Duva, dubbdäck','Duva, tjuvåkare'],streets=['Stuprörsgatan','Splattgränd','Kuttervägen','Brödsmulegatan','Fjädergatan','Takåsvägen','Hala gatan','Paraplygatan','Statyplan'];
// Who was flying: with what it wears, every other time there is something to tell.
function vehicleName(){
 const on=looksLive&&flights%2&&['head','neck','back','eyes'].map(slot=>lookList.find(l=>l.id===wornNow(slot))).find(l=>l&&l.name.length<12);
 return on?'Duva, '+on.name[0].toLowerCase()+on.name.slice(1):vehicles[flights%vehicles.length];
}
const placeName=()=>{const i=Math.floor(bird.x/tile),j=Math.floor(bird.z/tile);return streets[Math.floor(hash(i,1,5)*streets.length)]+' '+(1+Math.floor(hash(i,j,6)*97));};
// The ticket is as long as what is written on it: one that does not fit in the window is printed smaller. The first time (land) it is also told from where its head comes flying: the place of the crash banner.
function fitTicket(land){
 const t=$('ticket'),box=document.querySelector('.panel');if(!t||!t.offsetHeight)return;
 const side=ui.form==='wide',top=side?t.offsetTop:Math.max(12*ui.u,touchMode?safeEdge.t:0),room=(side?height-Math.max(8*ui.u,touchMode?safeEdge.b-6:0):t.offsetTop+t.offsetHeight)-top;let k=1;
 box.style.setProperty('--k',1);for(let i=0;i<3&&t.offsetHeight>room;i++)box.style.setProperty('--k',(k*=Math.max(.7,room/t.offsetHeight-.004)).toFixed(4));
 if(!land)return;
 const b=$('crash-banner'),h=t.querySelector('.huvud');b.hidden=false;h.style.animation='none';const from=b.getBoundingClientRect(),to=h.getBoundingClientRect();b.hidden=true;h.style.animation='';
 for(const [name,v] of [['--dx',from.left-to.left+'px'],['--dy',from.top-to.top+'px'],['--ds',from.width/to.width]])h.style.setProperty(name,v);
}
// The crash is over, by itself or because the player has seen enough (now: no replay first, it plays beside the panel instead).
function endCrash(now){
 $('crash-banner').hidden=true;finish('wasted',crashCause(crash),'Ta ny sats',now);
}
// A fresh press or tap during the crash or the replay. Too early is not saved up: the crash has to be seen first.
function skipEnd(){
 const t=performance.now();
 if(state==='crash'){if(t-(crash.since??t)>=skipAfter)endCrash(true);}
 else if(state==='end'&&endPanel)endPanel();
 else if(state==='end'&&!settled())holdPanel(600);
}
// ---- Killcam recording: a rolling record of the last couple of seconds around the bird. When a hit beats the
// flight's best, the record from two seconds before it to a second after becomes the clip shown at the end.
let replay=[],killClip=null,killPending=null,killBest=0;
function record(){
 const near=(o,r)=>Math.abs(o.x-bird.x)<r&&Math.abs(o.z-bird.z)<r;
 replay.push({elapsed,wingPhase,bird:{...bird},drops:drops.map(d=>({...d})),splash:splash.map(s=>({...s})),
  people:people.filter(h=>near(h,70)).map(h=>({...h,down:scored.has(h.id),fell:fallen.get(h.id)})),
  cars:cars.filter(c=>near(c,90)).map(c=>({...c,wrecked:wrecks.has(c.id),alarm:alarms.get(c.id)})),
  stains:stains.filter(s=>near(s,70)),popups:popups.slice(),bubbles:bubbles.slice(),thrown:thrown.map(o=>({...o})),
  hawk:hawk&&{...hawk},heli:heli&&{...heli,beam:heli.beam.slice()},tanks:tanks.map(t=>({...t})),events:events.map(e=>({...e}))});
 const keep=killPending?killPending.at-2.2:elapsed-2.2;
 while(replay.length&&replay[0].elapsed<keep)replay.shift();
 if(killPending&&elapsed-killPending.at>=1.1)closeClip();
}
function closeClip(){if(killPending&&replay.length>5){killClip={...killPending,frames:replay.slice()};}killPending=null;}
// Draw with the world as it was in a recorded frame, then put everything back.
function withSnapshot(f,draw){
 const saved={bird,elapsed,wingPhase,drops,splash,people,cars,stains,popups,bubbles,thrown,hawk,heli,tanks,events,crash,mist,plume,scored,
  fallen:new Map(fallen),wrecks:new Map(wrecks),alarms:new Map(alarms),camera,scale};
 bird=f.bird;elapsed=f.elapsed;wingPhase=f.wingPhase;drops=f.drops;splash=f.splash;people=f.people;cars=f.cars;stains=f.stains;popups=f.popups;bubbles=f.bubbles;
 thrown=f.thrown;hawk=f.hawk;heli=f.heli;tanks=f.tanks;events=f.events;crash=null;mist=[];plume=[];
 scored=new Set(f.people.filter(h=>h.down).map(h=>h.id));fallen.clear();for(const h of f.people)if(h.fell!==undefined)fallen.set(h.id,h.fell);
 wrecks.clear();alarms.clear();for(const c of f.cars){if(c.wrecked)wrecks.set(c.id,c);if(c.alarm!==undefined)alarms.set(c.id,c.alarm);}
 try{draw();}finally{
  ({bird,elapsed,wingPhase,drops,splash,people,cars,stains,popups,bubbles,thrown,hawk,heli,tanks,events,crash,mist,plume,scored,camera,scale}=saved);
  for(const [m,src] of [[fallen,saved.fallen],[wrecks,saved.wrecks],[alarms,saved.alarms]]){m.clear();for(const [k,v] of src)m.set(k,v);}
 }
}
let points=0,cars=[],sprayCount=0,halfStep=false,crowdTime=0;
const carPaint=['#c8382e','#2f8fa0','#e0b030','#4f74b8','#d9d6cf','#8a3f6a','#3f7a52'];
const maxWanted=5, sidewalkEdge=6.45, sidewalkLength=tile-2*sidewalkEdge;
let wanted=0,trafficClock=0,trafficFactor=1,throwWait=1,thrown=[],mist=[],tank=1,refillWait=0,emptyTank=false;
function resetChase(){
 wanted=0;trafficClock=0;trafficFactor=1;throwWait=1;thrown=[];mist=[];tank=1;refillWait=0;emptyTank=false;chaseSerial++;
}
// People throw by hand, so what they throw obeys gravity: nothing leaves an arm faster than this,
// which with the game's gravity reaches roughly nine metres up. Height is safety from fruit, not from hawks or tanks.
const armSpeed=17, missiles=['tomato','banana','egg','cabbage','shoe'];
const shakeOff=1.35; // so much sooner the net falls off when the nose is held up
function snare(time){
 if(shield>0||state!=='play')return;
 bird.snare=time;bird.bigNet=time>2;shield=time+.9;combo=0;comboTime=0;blow([.4*Math.sign(bird.bank||1),-.9,-.2],.4);
 banner('INSNÄRJD','Håll upp nosen','hurt',time);burst({from:1400,to:200,gain:.4,dur:.25});
}
function updateThreats(dt){
 if(wanted){
  throwWait-=dt;
  if(throwWait<=0){
   const v=forwardSpeed(),near=people.filter(h=>!h.fixed&&!h.event&&!scored.has(h.id)&&Math.abs(h.x-bird.x)<24&&Math.abs(h.z-bird.z)<24);
   throwWait=.23;
   for(let n=0;n<5&&near.length;n++){
    const h=near[Math.floor(Math.random()*near.length)],net=wanted>=3&&Math.random()<.3,t=.5+.55*Math.random();
    // Commit to a single aim point during the wind-up so turning dodges it.
    const lead=(t+.45)*(.962+.007*wanted),x=bird.x+Math.sin(bird.angle)*v*lead,z=bird.z+Math.cos(bird.angle)*v*lead;
    const vx=(x-h.x)/t,vz=(z-h.z)/t,vy=(bird.y+bird.vy*lead-h.y-1.7)/t+gravity*t/2;
    if(Math.hypot(vx,vy,vz)>(net?armSpeed*.85:armSpeed))continue; // out of reach for this thrower
    thrown.push({x:h.x,y:h.y+1.7,z:h.z,vx,vy,vz,age:0,windup:.45,owner:h.id,kind:net?'net':missiles[Math.floor(Math.random()*missiles.length)],spin:Math.random()*tau});
    throwWait=1.9/(.65+wanted*.52);break;
   }
  }
 }
 thrown=thrown.filter(o=>{
  if(o.windup>0){
   const h=people.find(h=>h.id===o.owner);if(!h||scored.has(h.id))return false;
   o.windup-=dt;return true;
  }
  o.age+=dt;
  if(o.kind==='shell'){ // a tank shell flies straight, then bursts into a wide net that keeps going and sinks
   o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
   if(o.age>=o.fuse){o.kind='bignet';o.age=0;o.vx*=.45;o.vy*=.45;o.vz*=.45;burst({type:'bandpass',from:900,to:2600,q:1,gain:.3,dur:.2});}
   return !solid(o.x,o.y,o.z);
  }
  const drag=o.kind==='bignet'?.5:1;
  o.x+=o.vx*dt;o.z+=o.vz*dt;o.y+=o.vy*dt-gravity*drag*dt*dt/2;o.vy-=gravity*drag*dt;
  if(solid(o.x,o.y,o.z)||o.age>3.8)return false;
  if(state!=='play')return true;
  const flat=Math.hypot(o.x-bird.x,o.z-bird.z),dy=Math.abs(o.y-bird.y);
  if(o.kind==='net'||o.kind==='bignet'){
   o.r=o.kind==='net'?Math.min(1.6,.3+o.age*2.8):Math.min(4.6,1.4+o.age*14);
   if(Math.hypot(flat,dy)<o.r*(o.kind==='net'?1:.9)){snare(o.kind==='net'?1.4:2.3);return false;}
   return true;
  }
  if(Math.hypot(flat,dy)<.83){
   const len=Math.max(.01,Math.hypot(o.vx,o.vy,o.vz));
   hurt('AJ!',{n:[o.vx/len,o.vy/len,o.vz/len],depth:0,thrown:true});return false;
  }
  return true;
 });
}
function updateMist(dt){
 for(const m of mist){m.age+=dt;const drag=Math.exp(-dt*2.3);
  m.vx=m.vx*drag+(1-drag)*(2.8+Math.sin(m.z*.12+elapsed));m.vz*=drag;m.vy-=4*dt;
  m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;}
 mist=mist.filter(m=>m.age<m.life&&(m.y>0||m.y>WATER&&overWater(m.x,m.z)));
}
function carContact(c,x,y,z,r=0){
 const sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z;
 const side=dx*cs-dz*sn,along=dx*sn+dz*cs;
 const [wide,long,high]=c.bus?[1.25,5.2,3]:[.92,2.05,1.48];if(c.y&&(y-=c.y)<-1.5)return null; // (on a bridge)
 const depths=[wide+r-Math.abs(side),long+r-Math.abs(along),high+r-y];
 const depth=Math.min(...depths);if(depth<0)return null;
 const sign=Math.sign;
 const n=depth===depths[2]?[0,1,0]:depth===depths[0]?[sign(side)*cs,0,-sign(side)*sn]:[sign(along)*sn,0,sign(along)*cs];
 return {n,depth,car:true};
}
// ---- Bedrifter: small goals that are remembered between flights.
let run={},slipTick=0;
const feats=[
 ['first','Premiärbajsaren','Träffa din första fotgängare',()=>hits>=1],
 ['star1','Efterlyst','Starta jakten',()=>wanted>=1],
 ['combo','Kombokung','Bygg en kombo ×8',()=>bestCombo>=8],
 ['cars','Plåtskadan','Krocka fem bilar på en flygning',()=>carsHit>=5],
 ['chain','Kedjereaktion','Orsaka en kedjekrock med tre bilar',()=>run.chain>=3],
 ['slip','Halkbana','Få en bil att halka i bajset',()=>run.carSlips>=1],
 ['alarm','Billarmet','Sätt igång tre billarm på en flygning',()=>run.alarms>=3],
 ['statue','Kulturfiende','Pricka statyn på torget',()=>run.statue>=1],
 ['wedding','Objuden gäst','Pricka både bruden och brudgummen',()=>run.wedding>=2],
 ['stars','Skyltjägaren','Träffa fem skyltade mål på en flygning',()=>run.stars>=5],
 ['hawk','Hökdansen','Få höken att missa',()=>run.dodges>=1],
 ['max','Maxkaos','Nå fem stjärnor',()=>wanted>=5],
 ['tank','Pansarknäckare','Slå ut en stridsvagn',()=>run.tanks>=1],
 ['chili','Eldmage','Ät en chili',()=>run.chilis>=1],
];
let done=new Set();try{done=new Set(save.json('feats',[]));}catch{}
function checkFeats(){
 checkGoals();
 for(const [id,name,,test] of feats){
  if(done.has(id)||!test())continue;
  done.add(id);try{localStorage.setItem('fagelbajs.feats',JSON.stringify([...done]));}catch{}
  feedLine('BEDRIFT: '+name.toUpperCase());tone(660,990,.12,'triangle',.06);tone(990,1320,.18,'triangle',.06,.11);
 }
}
function featList(){
 return '<ul class="bedrifter">'+feats.map(([id,name,text])=>'<li>'+tickBox(done.has(id))+'<span><b>'+name+'</b>'+text+'</span></li>').join('')+'</ul>';
}
// ---- Feedback: a big sign for big moments, a list of what was hit under the points, numbers and speech bubbles in the world.
let bannerOn=false,popups=[],feed=[],bubbles=[],splash=[],marker=-9,markerGold=false,bannerUntil=0,lastDrop=-9,lastBubble=-9;
const wantedNote=['','Allmänheten får kasta frukt','Fler kastar. Även skor','Hök utsänd. Nät är tillåtet','Höken jobbar övertid','Stridsvagnar. Kommunen beklagar'];
const shouts=['USCH!','ÄSCH!','MEN VA?!','MIN FRISYR!','FY BUBBLAN!','NEEEJ!','MITT I NYLLET!','BLÄ!','DUVJÄKEL!','INTE IGEN!'];
// A big word is a sign that grows out of the wanted sign, with a small plate under it (bigSign in render.js). kind: 'alert' and 'hurt' are yellow with a red edge, 'fest' orange (here for a while),
// 'stop' red, 'way' green (the missions), all else is blue.
const bannerSign={alert:'gul',hurt:'gul',fest:'orange',stop:'stopp',way:'gron'};
function banner(title,sub='',kind='',time=2.2,icon=''){bigSign(title,sub,bannerSign[kind]||'',icon);bannerUntil=elapsed+time;bannerOn=true;}
const plain=label=>label===label.toUpperCase()?label[0]+label.slice(1).toLowerCase():label; // KULTURSKYMF is written Kulturskymf on a sign
function feedLine(label,amount=0){feed.unshift({label:plain(label.replace(/!+$/,'')),amount,t:elapsed});if(feed.length>5)feed.length=5;}
function bubble(x,y,z,text){if(elapsed-lastBubble<.2)return;lastBubble=elapsed;bubbles.push({x,y,z,text,t:elapsed});if(bubbles.length>8)bubbles.shift();}
// ---- Chili: a rare red chili floats over some roofs. Eating it sets the stomach on fire: for ten seconds the bird
// sprays without pause and without running dry, and flies like a rocket on it. It comes in squeezes that nobody can hold back
// (gush, 0..1): the harder one is, the deeper the rump is pressed down, the thicker the jet, the wider the ring and the faster it goes.
const chiliTime=10, chiliEaten=new Map();let chiliUntil=-1,chiliBack=20,splashHot=false,growlAt=0;
const chiliOn=()=>elapsed<chiliUntil;
// The chili of a block, if it is there now. There are none for the first 20 seconds of a flight, and none anywhere for half
// a minute after one has worn off (chiliBack is when they return). The one that was eaten takes two minutes to grow back.
function chiliGrown(b){return b.chili?clamp(Math.min(elapsed-chiliBack,elapsed-(chiliEaten.get(b.key)??-999)-120),0,1):0;} // 0..1 over its first second
function chiliAt(b){return chiliGrown(b)>0?b.chili:null;}
function eatChili(b){
 chiliEaten.set(b.key,elapsed);chiliUntil=elapsed+chiliTime;chiliBack=chiliUntil+30;run.chilis++;stats.chilis=(stats.chilis||0)+1;saveStats();tank=1;emptyTank=false;refillWait=0;
 banner('CHILI',chiliTime+' sekunders raketdrift. Håll i dig','fest',2.8,'chili');feedLine('CHILI');
 chiliBite();shake=Math.max(shake,.5);checkFeats();
 bird.blast=0;bird.gushTo=.1;bird.gushNext=elapsed+.45; // (a moment to understand what is about to happen)
}
// One squeeze after another, of different strength and length, with a short breath in between. The last one takes all that is left.
function squeeze(b,dt,hot){
 const left=chiliUntil-elapsed;
 if(hot&&(elapsed>b.gushNext||left<.9&&b.gushTo<1)){
  b.blast=left<.9||!b.blast?1:0;
  if(b.blast){b.gushTo=left<.9?1:.68+.3*Math.random();b.gushNext=elapsed+.55+.8*Math.random();b.spurt=1;gushBlast(b.gushTo);shake=Math.max(shake,.2+.25*b.gushTo);}
  else{b.gushTo=.12+.2*Math.random();b.gushNext=elapsed+.22+.35*Math.random();}
 }
 b.squirm=mix(b.squirm,+hot,1-Math.exp(-dt*(hot?8:3)));b.gush=mix(b.gush,hot?b.gushTo:0,1-Math.exp(-dt*(hot&&b.gushTo>b.gush?15:6)));
}
// The rump as the chili bends and shakes it. squirm is 0 normally and 1 in full cramp. Gives how far down it is swung (radians),
// how far to the side it is and how far up: it wags about while it presses, and trembles all the time.
const rumpDown=b=>(b.squirm||0)*(.5+.55*(b.gush||0)),rumpAt=[0,0,0];
function rumpNow(b){
 const q=b.squirm||0,g=b.gush||0,t=elapsed;
 rumpAt[0]=rumpDown(b)+q*(.06+.05*g)*(Math.sin(t*33)+.6*Math.sin(t*51));rumpAt[1]=q*((.012+.01*g)*Math.sin(t*47)+.03*g*Math.sin(t*13));rumpAt[2]=q*.01*Math.sin(t*41+1);return rumpAt;
}
// A point of the bird's own shape (see birdPoint) behind the wings, swung down round a hinge at the hips, more the further back it lies.
function rumpBend(p){
 const w=clamp((-.06-p[2])/.34,0,1);if(!bird.squirm||!w)return p;
 const [down,side,lift]=rumpNow(bird),a=down*w*w,dy=p[1]-.06,dz=p[2]+.06,ca=Math.cos(a),sa=Math.sin(a);
 return [p[0]+w*side,.06+dy*ca+dz*sa+w*lift,-.06+dz*ca-dy*sa];
}
const ventPoint=()=>birdPoint(rumpBend([0,-.07,-.43])); // where it all comes out
// The spray fans out on the way down, so the area it can hit grows with the fall.
function hitRadius(fall){return clamp(1.4+(fall-6)*.075,1.4,6.5);}
// What is thrown up where a drop lands: a crown of drops, most of them on the way the drop p flew. nx,nz: which way a wall faces.
function splashAt(x,y,z,n,p,nx=0,nz=0){
 const hard=clamp(Math.hypot(p.vx,p.vy-gravity*p.age,p.vz)/24,.6,1.5)*(p.big?1.25:1),wide=p.big&&!nx&&!nz?.22:.06;if(!gfx)n=Math.ceil(n*(p.big?3.6:2.6));
 for(let k=0;k<n;k++){const i=p.seed*31+k,r=hash(i,1,4),a=(k+hash(i,2,4))/n*tau,up=hash(i,3,4),s=(1.2+2.6*r)*(1.3-.7*up)*hard,on=.1+.3*hash(i,4,4),c=Math.cos(a),q=Math.sin(a);
  splash.push({hot:splashHot,x:x+c*wide,y:y+.05,z:z+q*wide,vx:c*s+nx*2.5+p.vx*on*(1-Math.abs(nx)),vy:(1.4+3.6*up)*hard,vz:q*s+nz*2.5+p.vz*on*(1-Math.abs(nz)),age:0,life:.35+.35*r,r:(p.big?.035:.02)+.055*hash(i,5,4)**3,n:p.seed+k});}
 if(splash.length>260)splash.splice(0,splash.length-260);
}
// Into the water: a crown of drops, a column out of the middle of it, and the sound of a belly flop.
function plunge(b){
 for(let k=0;k<(gfx?60:130);k++){const a=Math.random()*tau,mid=k%4===0,s=mid?.7*Math.random():1.6+2.6*Math.random(),up=mid?5+4.5*Math.random():2.4+3.4*Math.random();
  splash.push({hot:false,x:b.x+Math.cos(a)*.3,y:WATER+.06,z:b.z+Math.sin(a)*.3,vx:Math.cos(a)*s,vy:up,vz:Math.sin(a)*s,age:0,life:.7+.7*Math.random(),r:.014+.04*Math.random()**2,n:k});}
 burst({from:1500,to:160,gain:.75,attack:.006,dur:.42});burst({type:'bandpass',from:3600,to:1300,q:.7,gain:.4,attack:.03,dur:.75,delay:.05});for(let k=0;k<5;k++)tone(300+260*Math.random(),620+300*Math.random(),.07,'sine',.05,.28+.11*k);
}
// Notes where on a car or a tank a drop has landed, in the thing's own directions, so that the goo goes with it (coat() in goo.js).
function soil(c,list,x,z,p,wide,long){
 const dx=x-c.x,dz=z-c.z,s=Math.sin(c.yaw),k=Math.cos(c.yaw);
 list.push({x:clamp(dx*k-dz*s,-wide,wide),z:clamp(dx*s+dz*k,-long,long),dir:Math.atan2(p.vx,p.vz)-c.yaw,n:p.seed,t:elapsed,hot:p.hot});
}
function updateSplash(dt){
 for(const s of splash){s.age+=dt;s.vy-=gravity*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;}
 splash=splash.filter(s=>s.age<s.life&&(s.y>0||s.y>WATER&&overWater(s.x,s.z)));
}
// Which wall, if any, a drop has just hit: returns the wall's facing and the point on its surface.
function wallAt(x,y,z){
 for(const o of buildings(Math.floor(x/tile),Math.floor(z/tile))){const [a,b,w,d]=o,h=o[8]&&Math.min(x-a,a+w-x,z-b,b+d-z)>.5?0:o[4];
  if(x<a-.4||x>a+w+.4||z<b-.4||z>b+d+.4||y>h-.15)continue;
  const gap=[x-a,a+w-x,z-b,b+d-z].map(Math.abs),k=gap.indexOf(Math.min(...gap));
  return {yaw:[-Math.PI/2,Math.PI/2,Math.PI,0][k],x:k===0?a-.03:k===1?a+w+.03:x,z:k===2?b-.03:k===3?b+d+.03:z};
 }
 return null;
}
// Every point goes through here so the wanted level always follows the score.
function addPoints(n){
 points+=n;let level=0;while(level<maxWanted&&points>=thresholds[level])level++;
 if(level>wanted){wanted=level;throwWait=1.1;banner('EFTERLYST',wantedNote[level],'alert',2.8,'stars');tone(430,700,.22);}
}
function award(base,label,p,targetY=0,pos){
 // Risk pays: releasing low or in a dive doubles the hit, quick successive hits build a combo.
 let mult=1;
 // From high up the spray covers a wide area, so those hits are only worth half.
 if(p){if(p.dive||p.fast)mult*=2;if(p.alt-targetY<14)mult*=2;else if(p.alt-targetY>38)mult*=.5;
  run.dives+=+!!p.dive;run.low+=+(p.alt-targetY<14);run.four+=+(mult===4);}
 combo=comboTime>0?combo+1:1;comboTime=2.6;bestCombo=Math.max(bestCombo,combo);
 const amount=Math.max(1,Math.round(base*mult*(1+.25*Math.min(8,combo-1))));
 hits++;feedLine(label,amount);
 if(p&&pos&&amount>killBest){killBest=amount;killPending={at:elapsed,amount,label,pos,dir:[Math.sin(bird.angle),Math.cos(bird.angle)]};}
 if(pos)popups.push({x:pos[0],y:pos[1],z:pos[2],text:'+'+amount,t:elapsed,gold:mult>1});
 marker=elapsed;markerGold=mult>1;hitTick(base>=25||mult>1,1+.035*Math.min(10,combo-1));
 if(base>=30&&p)run.stars++;
 if(base>=40&&p){slowmo=.35;shake=Math.max(shake,.35);} // the bird's own big hits get a beat of slow motion
 addPoints(amount);
}
function reset(){
 resetChase();points=0;combo=comboTime=bestCombo=carsHit=shield=slipTick=0;feathers=3;hawk=null;heli=null;brokeUmb.clear();alarms.clear();sprayCount=0;fallen.clear();run={people:0,low:0,dives:0,four:0,guests:0,buses:0,cabs:0,near:0,events:0,chain:0,carSlips:0,alarms:0,statue:0,wedding:0,dodges:0,tanks:0,stars:0,chilis:0};chiliEaten.clear();chiliUntil=-1;chiliBack=20;growlAt=0;lag.clear();plume=[];tanks=[];tankWait=0;
 popups=[];feed=[];bubbles=[];splash=[];marker=lastDrop=lastBubble=-9;bannerUntil=0;bannerOn=false;$('feedback').classList.remove('on');wrecks.clear();cars=[];
 if(crashVoice){try{crashVoice.stop();}catch{}crashVoice=null;}
 resetEvents();replay=[];killClip=null;killPending=null;killBest=0;killPlay=0;
 rig=null;crash=null;document.body.classList.remove('crashed');$('crash-banner').hidden=true;
 bird={...restFlight(),...restMoves(),x:0,z:0,y:21,angle:0,bank:0,turn:0,spread:1,speed:14,vy:0,fold:0,steep:0,climb:0,flare:0,effort:0,skim:0,lastSkim:-9,snare:0,stumble:0,off:null,grip:0,daze:0,moult:0,nextDown:0,rolled:1,askTurn:0,askUp:0,squirm:0,gush:0,gushTo:0,gushNext:0,blast:0,spurt:0};slowmo=shake=0;resetBlow();elapsed=hits=cooldown=0;drops=[];stains=[];scored.clear();startGoals();
}
// body is HTML built from the game's own strings and numbers.
// It comes above the button, more below it. The end screen does not react to anything for the first moment (.fresh), and not until there
// has been a short pause in the pressing: whoever is hammering a key or the screen gets to see it, and to put a name on the score.
let freeAt=0,freeTimer=0;
const settled=()=>performance.now()>=freeAt;
function holdPanel(ms){
 freeAt=Math.max(freeAt,performance.now()+ms);clearTimeout(freeTimer);
 freeTimer=setTimeout(()=>$('overlay').classList.remove('fresh'),freeAt-performance.now());
}
function panel(heading,body,action,more=''){
 const box=document.querySelector('.panel'),all=$('overlay');box.dataset.kind=state;box.classList.remove('sida','vand');freeAt=0;
 $('title').textContent=heading;$('brief').innerHTML=body;$('view').hidden=true;$('go').textContent=action;$('more').innerHTML=more;$('more').hidden=!more;if(state!=='end')postSigns();document.body.classList.toggle('paus',state==='pause');
 all.classList.toggle('fresh',state==='end');holdPanel(state==='end'?restartAfter:500);
 all.hidden=false;document.body.classList.add('menu');$('go').focus({preventScroll:true});
}
function togglePause(){if(state==='play'){state='pause';keys.clear();pausedDrawn=false;if(sound)sound.suspend().catch(()=>{});panel('Flygpaus',busStop(),'Fortsätt flyga');}else if(state==='pause')start();}
function start(){if(state==='play')return;if(state!=='pause'){if($('save'))saveScore($('name').value);endPanel=null; // starting again without pressing Spara still keeps the score: under the name in the box, or without one only on this device
 reset();setSky(flights);flights++;try{localStorage.setItem('fagelbajs.flights',String(flights));}catch{}}state='play';$('overlay').hidden=true;document.body.classList.remove('menu','replay','paus');$('go').blur();try{sound ||= new AudioContext();sound.resume().catch(()=>{});setupAudio();}catch{}}
// C cycles the camera: behind the bird, then through the bird's own eyes, then straight down from above.
const viewNames=['bakom','ovanifrån','duvans ögon'];
function view(){if(state==='crash')return;camView=[2,0,1][camView];rig=null;save.put('view',camView);}
// A point on the bird, in the same body frame the renderer uses (x right, y up, z towards the beak).
function birdPoint([x,y,z]){
 const b=bird,yaw=noseYaw(b),bank=(b.vb??b.bank)*1.02,pitch=flightPitch(),sy=Math.sin(yaw),cy=Math.cos(yaw),sb=Math.sin(bank),cb=Math.cos(bank),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const bx=x*cb+y*sb,by=y*cb-x*sb,bz=z*cp-by*sp;
 return [b.x+bx*cy+bz*sy,b.y+by*cp+z*sp,b.z-bx*sy+bz*cy];
}
// It leaves from the vent under the tail. A hard turn slings it outwards: it keeps the sideways
// swing of the bird's rump, so the sight swings out of the turn too.
const dropPush=10; // how fast it is pressed out, m/s downwards: this and not the fall is what makes a hit come soon after the key
function payload(){
 const b=bird,[x,y,z]=ventPoint(),sling=clamp(-(b.turn||0)*forwardSpeed()*.21,-6,6),jet=(b.squirm||0)*(8+5*(b.gush||0)),a=jet?clamp(flightPitch()+rumpDown(b),-.4,.95):0,v=forwardSpeed()-jet*Math.cos(a); // on chili it is shot out the way the rump points, but always backwards too: it is what drives the bird
 return {x,y,z,vx:Math.sin(b.angle)*v+Math.cos(b.angle)*sling,vz:Math.cos(b.angle)*v-Math.sin(b.angle)*sling,vy:b.vy-dropPush-jet*Math.sin(a)};
}
// Climbing scatters the spray, diving packs it tight: the hit area follows the bird's vertical speed. On chili it goes everywhere.
function spreadNow(){return clamp(1+bird.vy*.011,.74,1.26)*(1+(bird.squirm||0)*(.6+.7*(bird.gush||0)));}
function at(p,t){return [p.x+p.vx*t,p.y+p.vy*t-gravity*t*t/2,p.z+p.vz*t];}
function flightTime(p,level){
 const discriminant=p.vy*p.vy+2*gravity*(p.y-level);
 return discriminant<0?-1:(p.vy+Math.sqrt(discriminant))/gravity;
}
function landingTime(p){
 const end=Math.max(0,flightTime(p,WATER));
 const steps=Math.max(1,Math.ceil(end*Math.max(20,Math.hypot(p.vx,p.vz))/1.1));
 for(let i=1;i<=steps;i++){let hi=end*i/steps;
  if(!solid(...at(p,hi)))continue;
  let lo=end*(i-1)/steps;
  for(let n=0;n<8;n++){const mid=(lo+hi)/2;if(solid(...at(p,mid)))hi=mid;else lo=mid;}
  return lo;
 }
 return end;
}
// What a drop that is let go now is going to hit, where that will be by then: a person who walks on, or a vehicle that drives on. R: how wide it hits.
function willHit(p,tt,R){
 return people.find(h=>{
  if(scored.has(h.id))return false;
  const t=flightTime(p,h.y+1.8);if(t<0||t>tt)return false;
  const [hx,,hz]=at(p,t);
  if(wanted||h.fixed||h.event)return Math.hypot(h.x-hx,h.z-hz)<R;
  const [px,pz]=pavement(h.i,h.j,h.route+h.walk*t);
  return Math.hypot(px-hx,pz-hz)<R;
 })||carUnder(p,tt,R)||tankUnder(p,tt,R)||null;
}
const carTops=[3,1.48],roofOf=c=>c.bus?3:1.48; // how high up a bus and a car are hit
const carEdge=R=>.6*R; // a vehicle is hit when this much of the ring's radius reaches over its edge: what is seen inside the ring is hit
function carUnder(p,tt,R){
 let up=null;for(const c of cars)if(c.y>.2&&!wrecks.has(c.id)&&!alarms.has(c.id)){ // up on a bridge
  const t=flightTime(p,roofOf(c)+c.y);if(t<0||t>tt)continue;const [x,,z]=at(p,t),go=c.speed*!c.stopped*t;if(carContact(c,x-Math.sin(c.yaw)*go,c.y+1,z-Math.cos(c.yaw)*go,carEdge(R))){up=c;break;}}
 if(up)return up;
 for(const top of carTops){
  const t=flightTime(p,top);if(t<0||t>tt)continue;const [x,,z]=at(p,t);
  const hit=cars.find(c=>(top<2||c.bus)&&!(c.y>.2)&&!wrecks.has(c.id)&&!alarms.has(c.id)&&carContact(c,x-Math.sin(c.yaw)*c.speed*!c.stopped*t,top-.01,z-Math.cos(c.yaw)*c.speed*!c.stopped*t,carEdge(R)));
  if(hit)return hit;
 }
}
function tankUnder(p,tt,R){const t=flightTime(p,2.4);if(!tanks.length||t<0||t>tt)return null;const [x,,z]=at(p,t);return tanks.find(q=>q.hp>0&&tankContact(q,x,2.3,z,R-1.65));}
// The point on a car's roof that is nearest to x,z.
function onRoof(c,x,z){
 const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z,side=clamp(dx*k-dz*s,c.bus?-1.1:-.7,c.bus?1.1:.7),along=clamp(dx*s+dz*k,c.bus?-4.9:-1.6,c.bus?4.9:1.6);
 return [c.x+side*k+along*s,c.z-side*s+along*k];
}
// A drop that was let go when the ring said hit is on its way to that car. Should the car brake meanwhile, the drop bends after it, a little.
function follow(p,dt){
 const c=cars.find(c=>c.id===p.lock);if(!c||wrecks.has(c.id)){p.lock=null;return;}
 const t=flightTime(p,roofOf(c)+c.y),left=t-p.age;if(left<.04)return;
 const go=c.stopped?0:c.speed*left,[x,,z]=at(p,t),X=x-Math.sin(c.yaw)*go,Z=z-Math.cos(c.yaw)*go,[rx,rz]=onRoof(c,X,Z),ex=rx-X,ez=rz-Z,e=Math.hypot(ex,ez);if(e<.3)return;
 const v=Math.min(e/left,dt*14,2.6-p.bent);if(v<=0)return;p.bent+=v;p.vx+=ex/e*v;p.x-=ex/e*v*p.age;p.vz+=ez/e*v;p.z-=ez/e*v*p.age;
}
function drop(){
 if(cooldown>0||emptyTank||tank+1e-8<1/60)return;
 const p=payload(),n=++sprayCount,hot=chiliOn(),g=hot?bird.gush:0,big=elapsed-lastDrop>.3||hot&&bird.spurt>0;lastDrop=elapsed;bird.spurt=0;
 if(!big){ // the stream wavers sideways and fans out; the opening blob flies true
  const lateral=.46*Math.sin(n*.73)+.22*Math.sin(n*2.11),fan=n*2.39996,wide=Math.sqrt(hash(n,5,9))*(hot?.6*hitRadius(p.y)*bird.spread/Math.max(.3,flightTime(p,0)):.55); // (hot: over most of the ring)
  p.vx+=Math.cos(bird.angle)*lateral+Math.cos(fan)*wide;p.vz+=-Math.sin(bird.angle)*lateral+Math.sin(fan)*wide;p.vy+=.32*Math.sin(n*1.4);
 }
 p.big=big;p.r=big?.19+.05*g:(.055+.05*hash(n,2,6))*(hot?1.15+.75*g:1);p.dark=n%4===0;p.hot=hot;p.gush=g;
 p.end=landingTime(p);p.age=0;p.seed=n;p.alt=bird.y;p.spread=bird.spread||1;p.dive=bird.fold>.5||bird.vy<-14;p.fast=bird.speed>23;p.bent=0;p.lock=carUnder(p,p.end,hitRadius(p.alt-1.5)*p.spread)?.id;drops.push(p);cooldown+=hot?mix(.055,.027,g):.05;if(!hot)tank=Math.max(0,tank-1/60);refillWait=.3;
 if(tank<1/60-1e-8){emptyTank=true;banner('SLUT PÅ BAJS',flights>3?'Tarmen jobbar på det':'Det fylls på av sig självt','stop',1.6,'slut');}
 for(let k=0;k<2;k++){const a=(n*2+k)*2.39996,drift=.65+hash(n,k,1)*1.5;
  mist.push({x:p.x,y:p.y,z:p.z,vx:p.vx+Math.cos(a)*drift,vy:p.vy*.85+Math.sin(a),vz:p.vz+Math.sin(a)*drift,age:0,life:.65+hash(k,n,3)*.8,hot,n:n*2+k});}
}
function simulate(dt){
 const b=bird,held=(...codes)=>codes.some(c=>keys.has(c)),button=held('ShiftLeft','ShiftRight');
 const hot=chiliOn(),spraying=hot||held('Space'); // on chili it cannot be held back
 // Secret air brake on Q: wings thrown forward and beating against the airflow, tail fanned, nose up.
 const braking=held('KeyQ')&&!(button&&speedBy<2)&&!(b.snare>0);
 if(braking&&!(b.brake>.2))whoosh();
 b.brake=mix(b.brake||0,+braking,1-Math.exp(-dt*(braking?5:2.5)));
 let steer=+held('KeyD','ArrowRight')-+held('KeyA','ArrowLeft'), pitch=(+held('KeyS','ArrowDown')-+held('KeyW','ArrowUp'))*(reversePitch?-1:1);
 if(stickInput.on){steer=clamp(steer+stickInput.x*.85,-1,1);pitch=clamp(pitch+stickInput.y*(reversePitch?-1:1),-1,1);} // the thumb stick is analog
 // What makes speed, see speedBy in flight.js: the button, or the stick held all the way down for a moment. Once shut the wings stay so until it is let up a good bit.
 b.downFor=pitch<(b.wasDiving?-.55:-.8)?(b.downFor||0)+dt:0;const dive=speedBy===2?b.downFor>.16&&!braking:button;
 // Caught in a net: barely any steering, no climbing, and it falls (see flight.js). Holding the nose up catches the fall and shortens it.
 const net=b.snare>0?pitch>.2?.5:1:0;if(net){b.netAt=elapsed;b.snare-=dt*(net<1?shakeOff:1);steer*=.3;pitch=Math.min(pitch,0);}
 b.askTurn=steer;b.askUp=dive&&pitch<=0?-1:pitch; // what the player asks for, before anything takes it away (see lastChance in hawk.js)
 const gripped=heldBy(b);if(gripped){steer*=1-gripped;pitch*=1-gripped;} // in the hawk's claws: steering comes back while it holds on
 if(!dive&&b.wasDiving&&b.tuck>.65)tone(200,430,.25,'sine',.03);
 if(dive&&!b.wasDiving&&!net){dash((speedBy?.4:1)*b.fresh);shake=Math.max(shake,(speedBy?.02:.05)+(speedBy?.05:.15)*b.fresh);}
 b.wasDiving=dive;
 // The flight itself: see flight.js. Every lost feather makes it harder: the bird rolls about, turns slower and climbs worse.
 const hurting=b.stumble>stumbleTime*.5&&!(b.daze>0);if(hurting)steer*=.4;
 const orders={steer,pitch,dive:dive&&!net&&!hurting&&!gripped,net,lost:3-feathers,time:elapsed,wings:speedBy>0};
 const from=[b.x,b.y,b.z],out=b.out;flyBird(b,dt,orders);if(b.out>out){allOutBoom();shake=Math.max(shake,.3);}
 if(b.daze>0)mauled(b,dt);else if(b.stumble>0)stumble(b,dt);
 if(b.moult>0)moult(b,dt);
 b.spread=mix(b.spread||1,spreadNow(),1-Math.exp(-dt*(hot?7:3)));
 trafficFactor=mix(trafficFactor,1+.61*wanted,1-Math.exp(-dt*1.5));trafficClock+=dt*trafficFactor;if(!halfStep)traffic();
 if(solid(b.x,b.y,b.z,.28)&&touch(contact(.28)||{n:[0,1,0]}))return;
 for(let i=Math.floor(b.x/tile)-1;i<=Math.floor(b.x/tile)+1;i++)for(let j=Math.floor(b.z/tile)-1;j<=Math.floor(b.z/tile)+1;j++)for(const [tx,tz,s,seed] of treesOf(block(i,j))){
  const dx=b.x-tx,dz=b.z-tz;if(Math.abs(dx)>4.5||Math.abs(dz)>4.5)continue;
  const cy=4.3*s*(.9+.25*seed),d=Math.hypot(dx,b.y-cy,dz)||1; // the crown is roughly a ball; the trunk a post
  if(d<2.05*s+.2||(Math.hypot(dx,dz)<.3*s+.25&&b.y<2.6*s)){if(touch({n:[dx/d,(b.y-cy)/d,dz/d],depth:.1,cause:'Trädet vann.'},1.5))return;break;}
 }
 const beside=!!thingAt(b.x,b.y,b.z,1.15,...from);if(beside){const small=thingAt(b.x,b.y,b.z,.3,...from);if(small&&touch(small,small.thing.soft))return;}
 {const frame=frameHit(b.x,b.y,b.z,.26)||wheelHit(b.x,b.y,b.z,.28);if(frame&&touch(frame,frame.soft))return;}
 if(b.y<3){const tank=tanks.find(t=>tankContact(t,b.x,b.y,b.z,.28));if(tank){startCrash({n:[0,1,0],depth:0,vehicle:true,cause:'Stridsvagnen vann.'});return;}}
 if(b.y<1.5)for(const q of boats){const bump=boatHit(q,b.x,b.y,b.z,.28);if(bump){if(touch(bump))return;break;}}
 for(const q of balloons()){ // hot-air balloons are solid
  const d=Math.hypot(b.x-q.x,b.y-q.y-7,b.z-q.z);
  if(d<5.8||(Math.abs(b.x-q.x)<1.1&&Math.abs(b.z-q.z)<1.1&&b.y>q.y-2.6&&b.y<q.y-.7)){if(touch({n:[(b.x-q.x)/d,(b.y-q.y-7)/d,(b.z-q.z)/d],depth:.1,cause:'Luftballongen vann.'},2.5))return;break;}
 }
 if(b.y<10){const vehicle=cars.find(c=>carContact(c,b.x,b.y,b.z,.28));if(vehicle){const surface=carContact(vehicle,b.x,b.y,b.z,.28);crashCar(vehicle);if(touch(surface))return;}}
 // Skimming a wall, a roof edge or the ground at speed without touching pays a little.
 if((beside||solid(b.x,b.y,b.z,1.15))&&Math.hypot(forwardSpeed(),b.vy)>12)b.skim+=dt;
 else{if(b.skim>.12&&elapsed-b.lastSkim>2){b.lastSkim=elapsed;run.near++;feedLine('NÄRA ÖGAT',10);addPoints(10);tone(900,1300,.07,'triangle',.04);}b.skim=0;}
 const wingCycle=Math.floor(wingPhase/tau);
 elapsed+=dt;shield=Math.max(0,shield-dt);if(comboTime>0&&(comboTime-=dt)<=0)combo=0;cooldown=spraying?Math.max(-dt,cooldown-dt):Math.max(0,cooldown-dt);recharge(dt,spraying);movePigeon(b,dt);
 if(b.flap>.4&&Math.floor(wingPhase/tau)>wingCycle)wingBeat(b.depth); // heard as the wings come down, the deeper the louder
 // Chili: grab one by flying through it; while it burns the tank stays full, the gut growls and the picture trembles.
 for(let i=Math.floor(b.x/tile)-1,i1=i+2;i<=i1;i++)for(let j=Math.floor(b.z/tile)-1,j1=j+2;j<=j1;j++){
  const blk=block(i,j),c=chiliAt(blk);if(c&&(b.x-c[0])**2+(b.y-c[1])**2+(b.z-c[2])**2<3.4*3.4)eatChili(blk);
 }
 squeeze(b,dt,hot);
 if(hot){tank=1;emptyTank=false;shake=Math.max(shake,.1);if(elapsed>growlAt){growlAt=elapsed+.35+.5*Math.random();gutGrowl();}}
 else if(b.wasHot){banner('PUH','Magen åter i normal drift','',1.8);tone(520,170,.45,'sine',.05);}
 b.wasHot=hot;
 if(spraying)drop();
 crowdTime+=dt;if(!halfStep){gather(crowdTime);crowdTime=0;}updateMist(dt);updateSplash(dt);if(plume.length)updatePlume(dt);updateThreats(dt);updateHawk(dt);updateHeli(dt);updateEvent(dt);updateTanks(dt);if(state!=='play')return;
 const floating=balloons(),duvor=giants();
 drops=drops.filter(p=>{
  const prev=p.age;p.age+=dt;const end=p.end;splashHot=!!p.hot;if(p.lock)follow(p,dt);
  const [x0,y0,z0]=at(p,prev),[x1,y1,z1]=at(p,Math.min(end,p.age));
  for(const q of floating)if(Math.hypot(x1-q.x,y1-q.y-7,z1-q.z)<5.7){
   if(!scored.has(q.id)){scored.add(q.id);award(80,'LUFTFARTSHINDER',p,q.y+12,[q.x,q.y+14,q.z]);bubble(q.x,q.y+1.6,q.z,'VI SJUNKER!');splat(x1,y1,z1,true);}
   return false;
  }
  for(const q of duvor){const s=Math.sin(q.yaw),c=Math.cos(q.yaw),dx=x1-q.x,dz=z1-q.z,u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(y1-q.y)>4||(u/2.1)**2+((y1-q.y)/2.1)**2+(v/3.7)**2>1)continue; // on the big balloon of the parade
   if(!scored.has(q.id)){scored.add(q.id);award(100,'BALLONGDUVAN',p,q.y+2,[q.x,q.y+4,q.z]);bubble(q.x,q.y+2.4,q.z,'DEN SER UT SOM DU!');eventHit(q.id,q.x,q.z);}
   q.e.mess??=[];if(q.e.mess.length<5)q.e.mess.push({u,v,seed:p.seed,t:elapsed,r:p.big?1.1:.7});splashAt(x1,y1,z1,p.big?6:3,p);splat(x1,y1,z1,true);return false;
  }
  if(y1<y0){
   const victim=people.find(h=>{
    const head=h.y+1.8;if(head>y0||head<y1||scored.has(h.id))return false;
    const f=(y0-head)/(y0-y1);return Math.hypot(h.x-mix(x0,x1,f),h.z-mix(z0,z1,f))<hitRadius(p.alt-head)*p.spread+(p.big?.4:0);
   });
   if(victim&&victim.umb){
    brokeUmb.add(victim.id);feedLine('PARAPLYET TOG SMÄLLEN');bubble(victim.x,victim.y+2.7,victim.z,'HA! MISS!');
    splashAt(victim.x,victim.y+2.4,victim.z,5,p);splat(victim.x,victim.y,victim.z);return false;
   }
   if(victim){
    scored.add(victim.id);fallen.set(victim.id,elapsed);run.people++;if(victim.label==='BRÖLLOPSKAOS')run.wedding++;if(/^BRÖLLOP/.test(victim.label))run.guests++;yelp();eventHit(victim.id,victim.x,victim.z,victim.label);
    award(victim.base||10,victim.label||'SPLATT',p,victim.y,[victim.x,victim.y+2.4,victim.z]);
    bubble(victim.x,victim.y+2.1,victim.z,victim.shout||shouts[Math.floor(Math.random()*shouts.length)]);
    splashAt(victim.x,victim.y+1.8,victim.z,6,p);splat(victim.x,victim.y,victim.z,true);return false;
   }
  }
  const wide=hitRadius(p.alt-1.5)*p.spread,extra=wide-1.65,tankTime=flightTime(p,2.4);
  if(tankTime>=0&&tankTime<=end&&prev<=tankTime&&p.age>=tankTime){
   const [x,,z]=at(p,tankTime),tank=tanks.find(t=>t.hp>0&&tankContact(t,x,2.3,z,extra));
   if(tank){ // armour shrugs off a few drops; it takes a proper soaking
    const rx=x-tank.x,rz=z-tank.z,ts=Math.sin(tank.turret),tc=Math.cos(tank.turret),up=Math.abs(rx*tc-rz*ts)<1.45&&Math.abs(rx*ts+rz*tc+.55)<2.05; // on the turret, which turns on its own (this only says where the goo is drawn)
    tank.hp--;soil(up?{x:tank.x,z:tank.z,yaw:tank.turret}:tank,tank.splats,x,z,p,up?1.1:1.5,up?1.9:2.9);tank.splats.at(-1).up=up;splashAt(x,2.4,z,3,p);splat(x,2.4,z);
    if(tank.hp<=0){tank.dead=0;run.tanks++;crunch();shake=Math.max(shake,.6);award(150,'STRIDSVAGN UTSLAGEN',p,0,[tank.x,4,tank.z]);bubble(tank.x,3.6,tank.z,'VI SER INGET!');}
    else if(tank.hp%4===0)award(5,'PANSARTRÄFF',p,0,[tank.x,3.6,tank.z]);
    return false;
   }
  }
  for(const top of [...carTops,-1]){ // the roof of a bus first; last those up on a bridge, each at its own height
   let t=flightTime(p,top),x,z,vehicle=null;
   if(top<0)for(const c of cars){if(!(c.y>.2))continue;t=flightTime(p,roofOf(c)+c.y);if(t<0||t>end||prev>t||p.age<t)continue;[x,,z]=at(p,t);if(carContact(c,x,c.y+1,z,carEdge(wide))){vehicle=c;break;}}
   else{if(t<0||t>end||prev>t||p.age<t)continue;[x,,z]=at(p,t);vehicle=cars.find(c=>(top<2||c.bus)&&!(c.y>.2)&&carContact(c,x,top-.01,z,carEdge(wide)));}
   if(vehicle){
    if(!alarms.has(vehicle.id)&&!wrecks.has(vehicle.id))vehicle.mess=[];
    if(vehicle.mess?.length<3)soil(vehicle,vehicle.mess,x,z,p,vehicle.bus?.9:.5,vehicle.bus?4.5:1.5);
    if(vehicle.parked){ // a parked car cannot crash, but its alarm goes off
     if(!alarms.has(vehicle.id)){alarms.set(vehicle.id,elapsed);run.alarms++;
      if(vehicle.show){award(vehicle.gem?120:60,vehicle.gem?'DRÖMBILEN':'BILSALONGEN',p,0,[vehicle.x,2.9,vehicle.z]);bubble(vehicle.x,2.7,vehicle.z,vehicle.gem?'INTE DEN!':'NYPOLERAD!');eventHit(vehicle.id,vehicle.x,vehicle.z);}
      else award(5,'BILLARM',p,0,[vehicle.x,2.5,vehicle.z]);}
    }else if(!wrecks.has(vehicle.id)){
     crashCar(vehicle);carsHit++;run.buses+=+!!vehicle.bus;run.cabs+=+!!vehicle.cab;award(vehicle.bus?40:vehicle.cab?50:25,vehicle.bus?'KOLLEKTIVTRAFIK':vehicle.cab?'ÖPPEN SUFFLETT':'PLÅTSMÄLL',p,0,[vehicle.x,vehicle.y+(vehicle.bus?4:2.5),vehicle.z]);
     bubble(vehicle.x,vehicle.y+(vehicle.bus?3.8:2.3),vehicle.z,vehicle.bus?'ALLA AV!':vehicle.cab?'MIN FRISYR!':'MIN LACK!');
    }
    const [rx,rz]=onRoof(vehicle,x,z);splashAt(rx,vehicle.y+roofOf(vehicle),rz,p.big?9:4,p);splat(x,vehicle.y+1.5,z);return false;
   }
  }
  if(p.age>=end){
   const [x,y,z]=at(p,end),fall=clamp(p.alt-y,0,80),stain={x,y,z,t:elapsed,seed:hash(p.seed,3,1),r:(p.big?1.15:.55)*(1+.011*fall)*(p.hot?1.2+.7*p.gush:1),hot:p.hot,n:p.seed,
    dir:Math.atan2(p.vx,p.vz),run:Math.hypot(p.vx,p.vz)/Math.abs(p.vy-gravity*end)}; // the way it flew, and how flat it came in
   const wet=y<-.5&&overWater(x,z),wall=y>.3?wallAt(x,y,z):null;stain.lay=wall?flatLay:layAt(x,y,z);
   if(wall){ // on a wall it sticks, then runs
    stain.x=wall.x;stain.z=wall.z;stain.wall=wall.yaw;stain.drip=.3+1.9*hash(p.seed,5,2);
    splashAt(wall.x,y,wall.z,p.big?5:2,p,Math.sin(wall.yaw),Math.cos(wall.yaw));
   }else splashAt(x,y,z,p.big?7:3,p);
   if(!wet&&stain.lay)stains.push(stain);splat(x,y,z,p.big); // nothing sticks to water
   const sq=block(Math.floor(x/tile),Math.floor(z/tile));
   if(sq.statue&&y>.5&&!scored.has('st'+sq.key)&&Math.hypot(x-sq.statue[0],z-sq.statue[1])<1.9+extra){scored.add('st'+sq.key);run.statue++;award(40,'KULTURSKYMF',p,0,[sq.statue[0],6.4,sq.statue[1]]);}
   return false;
  }
  return true;
 });
 splashHot=false;
 if(bannerOn&&elapsed>bannerUntil){bannerOn=false;$('feedback').classList.remove('on');}
 if(++slipTick%5===0)slips();if(slipTick%30===0)checkFeats();
 popups=popups.filter(p=>elapsed-p.t<1.1);bubbles=bubbles.filter(b=>elapsed-b.t<1.5);
 const maxStains=fastest?150:fast?250:650;if(stains.length>maxStains)stains.splice(0,stains.length-maxStains+50);
}
// Resolve the nearest contact plane for the tumbling body, including roof edges.
function contact(radius){
 const b=bird;
 const wet=overWater(b.x,b.z);
 if(b.y<9){const deck=deckAt(b.x,b.z); // on a bridge, or up against it from below
  if(deck!==null&&(b.y>0||wet)){const q=overBridge,u=overAt,over=b.y-deck,low=underDeck(q,u),under=low-b.y;if(over>-DECK*.6){if(over<=radius)return {n:[0,1,0],depth:radius-over,ground:true};}
   else if(under<radius){const s=(underDeck(q,u+.3)-underDeck(q,u-.3))/.6,l=Math.hypot(1,s);return {n:q.east?[s/l,-1/l,0]:[0,-1/l,s/l],depth:Math.min(radius-under,1),cause:'Bron vann.'};}}}
 if(b.y<=radius){
  if(!wet&&b.y<-.5){for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]])for(const far of [.7,1.6,3])if(overWater(b.x+x*far,b.z+z*far))return {n:[x,0,z],depth:.2,cause:'Kajen vann.'};} // against the wall of the quay
  if(!wet)return {n:[0,1,0],depth:radius-b.y,ground:true};
  if(b.y-WATER<=radius)return {n:[0,1,0],depth:radius-b.y+WATER,ground:true,water:true,cause:blockType(Math.floor(b.x/tile),Math.floor(b.z/tile))===3?'Kanalen vann.':'Floden vann.'};
 }
 const here=block(Math.floor(b.x/tile),Math.floor(b.z/tile));
 for(const o of here.blds){
  const [x,z,w,d,h0,paint,,name,rise,ridge]=o,distances=[b.x-x+radius,x+w+radius-b.x,b.z-z+radius,z+d+radius-b.z];let h=h0,up=[0,1,0];
  if(rise&&paint!==-1){h=roofTop(o,b.x,b.z);const s=2*rise/(ridge?w:d),k=Math.hypot(1,s),q=ridge?Math.sign(b.x-x-w/2):Math.sign(b.z-z-d/2);if(b.y>h0-.2){up=ridge?[q*s/k,1/k,0]:[0,1/k,q*s/k];h=b.y+(h-b.y)/k;}} // the slope of a gabled roof
  distances.push(h+radius-b.y);
  const depth=Math.min(...distances);
  if(depth<0)continue;
  const normals=[[-1,0,0],[1,0,0],[0,0,-1],[0,0,1],up];
  return {n:normals[distances.indexOf(depth)],depth,ground:false,cause:paint===-2?name:paint<0?'Statyn vann.':undefined};
 }
 for(const [x,z,w,d,y0,y1,name] of here.air){
  const distances=[b.x-x+radius,x+w+radius-b.x,b.z-z+radius,z+d+radius-b.z,y1+radius-b.y,b.y-y0+radius],depth=Math.min(...distances);if(depth<0)continue;
  return {n:[[-1,0,0],[1,0,0],[0,0,-1],[0,0,1],[0,1,0],[0,-1,0]][distances.indexOf(depth)],depth,cause:name};
 }
 return null;
}
// How a stain can lie at x,y,z: the slope of what is there, [up along x, up along z] and the edges it ends at, or null where it cannot be drawn (a model of its own, see places.js).
const flatLay=[0,0];
function layAt(x,y,z){
 const b=block(Math.floor(x/tile),Math.floor(z/tile));
 if(b.type===4&&deckAt(x,z)!==null)return [((deckAt(x+.5,z)??y)-(deckAt(x-.5,z)??y)),((deckAt(x,z+.5)??y)-(deckAt(x,z-.5)??y))];
 if(y<.3)return flatLay;
 for(const [a,c,w,d,y0,y1] of b.air)if(x>a-.3&&x<a+w+.3&&z>c-.3&&z<c+d+.3&&y>y0-.5&&y<y1+.5)return null;
 for(const o of b.blds){const [a,c,w,d,,paint,,name,rise,ridge]=o;if(x<a-.05||x>a+w+.05||z<c-.05||z>c+d+.05)continue;
  if(paint===-2)return name.startsWith('Cont')?flatLay:null;if(!rise||paint===-1)continue;
  const s=2*rise/(ridge?w:d),q=ridge?(x<a+w/2?1:-1):(z<c+d/2?1:-1),g=ridge?[q*s,0]:[0,q*s];g.edge=ridge?[q>0?a:a+w/2,q>0?a+w/2:a+w,c,c+d]:[a,a+w,q>0?c:c+d/2,q>0?c+d/2:c+d];return g;}
 return flatLay;
}
function bounce(surface,first){
 const {n,depth}=surface,v=crash.velocity;
 bird.x+=n[0]*(depth+.001);bird.y+=n[1]*(depth+.001);bird.z+=n[2]*(depth+.001);
 const incoming=v.reduce((sum,value,i)=>sum+value*n[i],0);
 if(incoming>=0)return;
 const rebound=(Math.abs(incoming)>2?Math.abs(incoming)*(first?.17:.08):0);
 for(let i=0;i<3;i++)v[i]=(v[i]-incoming*n[i])*(first?.49:.64)+rebound*n[i];
 if(first && !surface.ground && n[1]===0)v[1]+=Math.min(1.2,-incoming*.06);
 if(!first){crash.spin*=.69;crash.rollSpeed*=.74;
  for(const [i,w] of crash.wings.entries()){const impulse=Math.min(7,-incoming*.65)*(i?1:-1);w.vw+=impulse;w.vt-=impulse*1.4;}
 }
}
// The height of whatever the bird would lie on here: a roof, a car roof or the street.
function supportAt(x,z){
 let h=groundAt(x,z,bird.y+.5);const here=block(Math.floor(x/tile),Math.floor(z/tile));
 for(const o of here.blds){const [a,b,w,d]=o;if(x>a&&x<a+w&&z>b&&z<b+d){const top=roofTop(o,x,z);if(top<bird.y+1)h=Math.max(h,top);}}
 for(const [a,b,w,d,,top] of here.air)if(x>a&&x<a+w&&z>b&&z<b+d&&top<bird.y+1)h=Math.max(h,top);
 for(const c of cars)if(c.y<bird.y+.5&&carContact(c,x,c.y+.5,z))h=Math.max(h,c.y+(c.bus?3:1.48));
 return h;
}
// ---- Brushing a wall. As long as it is not hit head on it costs a feather and not the flight: the bird is thrown off and stumbles along
// it for a moment, flapping. On the last feather, or harder into the surface than this (m/s; soft things forgive more), it is over.
// The street forgives nothing.
const brushMost=12,stumbleTime=.75;
function touch(surface,soft=1){ // true: it is over
 const b=bird,n=surface.n,v=forwardSpeed(),V=[Math.sin(b.angle)*v,b.vy,Math.cos(b.angle)*v],into=-(V[0]*n[0]+V[1]*n[1]+V[2]*n[2]);
 if(surface.ground||into>brushMost*soft||feathers<2&&shield<=0){startCrash(surface);return true;}
 let d=(surface.depth||0)+.05;for(let k=0;k<12&&(!k||solid(b.x,b.y,b.z,.3));k++,d=.3){b.x+=n[0]*d;b.y+=n[1]*d;b.z+=n[2]*d;}
 if(into<=0)return false;
 for(let i=0;i<3;i++)V[i]+=into*n[i]; // what is left of the speed runs along the surface
 const flat=Math.hypot(n[0],n[2]),out=3+.3*into,side=Math.sign(b.turn||b.bank||1);
 if(flat>.5&&Math.hypot(V[0],V[2])<6){V[0]+=6*side*n[2]/flat;V[2]-=6*side*n[0]/flat;} // nearly head on: off to the side it was turning
 if(n[1]>.3)b.vy=Math.max(V[1],0)+out*n[1];
 b.speed=clamp(Math.hypot(...V)*.85,9,60);b.stumble=stumbleTime;b.off={n,out,to:Math.atan2(V[0]+.18*b.speed*n[0],V[2]+.18*b.speed*n[2])}; // on along the wall, ten degrees off it
 b.skim=0;b.daze=0;b.lastSkim=elapsed;
 if(surface.thing&&surface.thing.cloth&&n[1]>.5){b.vy=Math.max(b.vy,6+.35*into);b.stumble=0;boing();feedLine('STUDS',5);addPoints(5);return false;} // cloth is a trampoline from above
 slowmo=Math.max(slowmo,.12);if(surface.thing&&!surface.thing.cloth)clang();else bump();
 if(shield<=0)hurt('AJ!',surface,true);
 return false;
}
// The moment after: the bird turns away from the wall, is kept off it whatever it does, and flaps for its life.
function stumble(b,dt){
 const q=(b.stumble-=dt)/stumbleTime,{n,out,to}=b.off,v=forwardSpeed();
 b.angle+=clamp(wrap(to-b.angle+Math.PI,tau)-Math.PI,-5.5*dt,5.5*dt)*+(q>.35);
 const away=out*Math.max(0,q)-(Math.sin(b.angle)*v*n[0]+Math.cos(b.angle)*v*n[2]);
 if(away>0&&Math.abs(n[1])<.7){b.x+=n[0]*away*dt;b.z+=n[2]*away*dt;}
 const w=Math.max(0,q);b.effort=Math.max(b.effort,Math.min(1,w*2.2));b.fold=Math.min(b.fold,1-w);
 b.vb+=.6*w*Math.sin(elapsed*29);b.vp+=.28*w*Math.sin(elapsed*21+1);
}
function startCrash(surface=contact(.28)){
 const b=bird;
 if(!surface)return;
 const speed=forwardSpeed(),force=Math.hypot(speed,b.vy),side=b.bank<0?-1:1;
 const amplitude=.15+.93*b.effort;
 const arm=(.24+amplitude*Math.sin(wingPhase))*(1-b.fold);
 const wrist=(-.16+amplitude*.92*Math.sin(wingPhase-.65))*(1-b.fold);
 crash={age:0,ground:surface.ground,thrown:surface.thrown,cause:surface.cause||(surface.ground&&elapsed-b.netAt<.9?'Nätet vann.':undefined),vehicle:surface.car,origin:[b.x,b.y,b.z],follow:[b.x,b.y,b.z],
  velocity:[Math.sin(b.angle)*speed,b.vy,Math.cos(b.angle)*speed],
  spin:clamp(force*.20,2,11)*(surface.n[1]?1:-1),rollSpeed:side*clamp(force*.14,1.2,7),
  pitch:0,roll:0,wings:[-1,1].map(dir=>({arm,wrist,tip:wrist,vt:dir*side*force*.31,va:dir*side*force*.21,vw:-dir*side*force*.25}))};
 if(!rig||camView===2){rig=null;setCamera(1/60);}
 slowmo=.7;shake=1.2; // a beat of slow motion on impact, and a cloud of feathers
 if(surface.hawk){blow(surface.n,1);slowDown(.3,.7);crash.haul={t:0,y:b.y,v:speed,turn:-.45*b.rolled,next:0,cried:false};crash.spin=crash.rollSpeed=0;}else{shed(34,4);bounce(surface,true);}
 if(surface.water)plunge(b);
 state='crash';keys.clear();crashVoice=voice(0,.8);if(!crashVoice)tone(155,35,.34,'triangle');document.body.classList.add('crashed');
}
// A wingtip hitting pavement or a facade kicks the wrist and the shoulder
// separately. Latch each contact until the feathers clear the surface.
function tipContact(w,side,c){
 const roll=(bird.vb??bird.bank)*1.02+c.roll,pitch=flightPitch()+c.pitch;
 const wx=side*(.089+.43*Math.cos(w.arm)+.22*Math.cos(w.wrist)+.32*Math.cos(w.tip));
 const wy=.101+.43*Math.sin(w.arm)+.22*Math.sin(w.wrist)+.32*Math.sin(w.tip);
 const bx=wx*Math.cos(roll)+wy*Math.sin(roll),by=wy*Math.cos(roll)-wx*Math.sin(roll);
 const bz=-.24*Math.cos(pitch)-by*Math.sin(pitch);
 const atSurface=solid(bird.x+bx*Math.cos(bird.angle)+bz*Math.sin(bird.angle),
  bird.y+by*Math.cos(pitch)-.24*Math.sin(pitch),bird.z-bx*Math.sin(bird.angle)+bz*Math.cos(bird.angle));
 if(atSurface&&!w.touching){
  const kick=Math.sign(Math.cos(roll)*Math.cos(pitch))||1;
  w.vt+=kick*5.5;w.vw+=kick*3.2;w.va+=kick*1.6;c.rollSpeed+=side*.45;
 }
 w.touching=atSurface;
}
// Down in the street a low view would soon have a car in the way: the camera rises, looks down on what is left of the bird, and drifts slowly round it.
function crashView(c,dt){
 const place=(yaw,pitch,far)=>[c.follow[0]-Math.sin(yaw)*Math.cos(pitch)*far,c.follow[1]+Math.sin(pitch)*far,c.follow[2]-Math.cos(yaw)*Math.cos(pitch)*far];
 const q=c.look??={yaw:Math.atan2(camera.s,camera.c),pitch:Math.atan2(camera.sp,camera.cp),dir:0};
 if(!q.dir)q.dir=[1,-1].find(d=>!solid(...place(q.yaw+d*.45,.7,5)))||.01; // round the side where there is room
 const k=1-Math.exp(-dt*2.8),far=4.7-.3*Math.min(2.5,c.age);q.yaw+=q.dir*.17*dt;q.pitch=mix(q.pitch,.7,k);
 Object.assign(camera,{s:Math.sin(q.yaw),c:Math.cos(q.yaw),sp:Math.sin(q.pitch),cp:Math.cos(q.pitch),cr:mix(camera.cr??1,1,k),sr:mix(camera.sr??0,0,k)});
 for(const [i,v] of place(q.yaw,q.pitch,far).entries()){const axis='xyz'[i];camera[axis]=mix(camera[axis],v,k);}
}
function advanceCrash(dt){
 updatePlume(dt);if(splash.length)updateSplash(dt*.5);
 const c=crash;
 c.age+=dt;
 // Wall clock controls the titles; gravity and the loose joints use slowed time.
 const step=dt*.30/3;if(c.haul)haul(c,dt);
 for(let sub=0;sub<3;sub++){
  const v=c.velocity;
  if(!c.haul){
  v[1]-=gravity*step;
  bird.x+=v[0]*step;bird.y+=v[1]*step;bird.z+=v[2]*step;
  const surface=contact(.19) || (bird.y<10&&cars.map(c=>carContact(c,bird.x,bird.y,bird.z,.19)).find(Boolean));
  if(surface)bounce(surface,false);
  }
  c.pitch+=c.spin*step;c.roll+=c.rollSpeed*step;
  c.spin*=Math.exp(-.5*step);c.rollSpeed*=Math.exp(-.55*step);
  for(let i=0;i<2;i++){
   const w=c.wings[i],side=i?1:-1;
   const rest=-.85*Math.cos(c.pitch)*Math.cos(c.roll)-side*.88*Math.sin(c.roll)+side*.27*Math.sin(c.pitch)*c.spin;
   w.va+=((rest-w.arm)*23-3*w.va)*step;w.arm=clamp(w.arm+w.va*step,-1.25,1.3);
   w.vw+=((w.arm-.46-w.wrist)*21-1.55*w.vw)*step;w.wrist=clamp(w.wrist+w.vw*step,-1.9,1.72);
   w.vt+=((w.wrist-.31-w.tip)*16-1.5*w.vt)*step;w.tip=clamp(w.tip+w.vt*step,-2.2,1.97);tipContact(w,side,c);
  }
 }
 // Once it has hit the ground and slowed down, it settles: on its back, wings spread flat, resting on the
 // surface below (street, roof or car roof) instead of hovering or poking through it.
 const sp=Math.hypot(...c.velocity);
 if(!c.rest&&!c.haul&&c.age>.9&&Math.abs(c.velocity[1])<2.5){const y=supportAt(bird.x,bird.z);if(bird.y-y<.6)c.rest={y};}
 if(c.rest){
  const k=1-Math.exp(-dt*5),near=(v,t)=>t+Math.round((v-t)/tau)*tau,bank=(bird.vb??bird.bank)*1.02,fp=flightPitch();
  c.roll=mix(c.roll,near(c.roll,Math.PI-bank),k);c.pitch=mix(c.pitch,near(c.pitch,-fp),k);
  c.spin=c.rollSpeed=0;c.velocity=[0,0,0];bird.y=mix(bird.y,c.rest.y+.25,k);
  for(const w of c.wings){w.arm=mix(w.arm,.3,k);w.wrist=mix(w.wrist,.12,k);w.tip=mix(w.tip,.02,k);w.va=w.vw=w.vt=0;}
 }
 const pos=[bird.x,bird.y,bird.z],blend=1-Math.exp(-dt*(c.haul?mix(9,.55,ramp(c.haul.t,.12,.9)):9));
 for(const [i,axis] of ['x','y','z'].entries()){
  const move=(pos[i]-c.follow[i])*blend;c.follow[i]+=move;camera[axis]+=move;
 }
 if(c.haul)haulView(c,dt);else if(c.ground)crashView(c,dt);
 if(state!=='crash')return; // skipped: the bird falls on behind the panel
 c.since??=performance.now();
 if(c.age>.5&&$('crash-banner').hidden){const why=crashCause(c);$('cause').innerHTML=esc(why)+(crashNote[why]?' <span>'+crashNote[why]+'</span>':'');$('crash-banner').hidden=false;}
 if(c.age>=(clipComing()?crashTimeReplay:crashTime))endCrash();
}
