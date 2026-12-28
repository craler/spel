'use strict';
// ---- Missions, and the level of the bird: what there is to do in the next flight, and what comes of having done it.
// There are always three missions: one that adds up over many flights, one that has to be done within a single flight, and one trick.
// A mission that is done gives way to the next one when the flight is over. The first ones are the same for everybody and get harder as
// they go; when a list has run out the game sets the goals itself, from what this player usually does. Every mission counts towards the level.

// What can be asked for: the words in the lists (n: how many), the words in the corner of the picture, how much of it this flight has done,
// and whether it has to be said that it is all to be done in one flight.
const goalKinds={
 people:[n=>'Träffa '+n+' personer','personer',()=>run.people,1],
 cars:[n=>'Krascha '+n+' bilar','bilar',()=>carsHit,1],
 alarms:[n=>'Sätt igång '+n+' billarm','billarm',()=>run.alarms,1],
 air:[n=>'Var i luften i '+(n<120||n%60?n+' sekunder':n/60+' minuter'),'sekunder',()=>Math.floor(elapsed),1],
 gold:[n=>'Träffa '+n+' skyltade mål','skyltade mål',()=>run.stars,1],
 low:[n=>n>1?n+' träffar i lågflyg':'Träffa någon i lågflyg','i lågflyg',()=>run.low,1],
 dives:[n=>n>1?n+' träffar i störtdyk':'Träffa någon i störtdyk','i störtdyk',()=>run.dives,1],
 points:[n=>'Få '+number(n)+' poäng','poäng',()=>points,1],
 combo:[n=>'Gör en kombo på ×'+n,'kombo',()=>bestCombo],
 wanted:[n=>'Nå '+n+' stjärnor','stjärnor',()=>wanted],
 statue:[()=>'Pricka statyn på ett torg','statyn',()=>run.statue],
 cross:[()=>'Pricka korset på en kyrka','korset',()=>run.cross],
 wedding:[()=>'Bajsa på ett bröllop','bröllopet',()=>run.guests],
 couple:[()=>'Pricka både brud och brudgum','brudparet',()=>run.wedding],
 bus:[()=>'Pricka en buss','bussen',()=>run.buses],
 cab:[()=>'Pricka en bil utan tak','cabben',()=>run.cabs],
 slip:[()=>'Få en bil att halka i bajset','halkan',()=>run.carSlips],
 near:[()=>'Flyg riktigt nära en vägg','nära ögat',()=>run.near],
 four:[()=>'Träffa lågt i full fart (×4)','×4-träffen',()=>run.four],
 hawk:[()=>'Få höken att missa','höken',()=>run.dodges],
 pile:[()=>'Orsaka en kedjekrock','kedjekrocken',()=>+(run.chain>1)],
 chili:[()=>'Ät en röd chili','chilin',()=>run.chilis],
 food:[n=>n>1?'Ät '+n+' matbitar från gatan':'Ät något från gatan','matbitar',()=>run.food,1],
 stuck:[n=>'Få '+n+' att fastna i pizzabajs','som fastnat',()=>run.stuck,1],
 lift:[n=>'Stig '+n+' meter i uppvindar','meter uppåt',()=>Math.floor(run.lift),20],
 event:[()=>'Klara en händelse på stan','festen',()=>run.events],
 tank:[()=>'Slå ut en stridsvagn','stridsvagnen',()=>run.tanks],
};
const isGoal=k=>Array.isArray(goalKinds[k]);
const goalLists=[
 [['people',5],['cars',4],['people',25],['alarms',8],['air',180],['cars',12],['people',60]], // over many flights
 [['combo',3],['points',200],['people',10],['wanted',2],['cars',4],['points',500]],          // within a single flight
 [['low',1],['statue',1],['dives',1],['wedding',1],['bus',1],['near',1],['slip',1],['low',5],['cab',1],['couple',2],['four',1],['chili',1],['dives',3],['hawk',1],['pile',1],['event',1],['tank',1],['cross',1],['food',2],['stuck',3],['lift',40]], // tricks
];
const goalPatience=4; // flights without getting it done before another mission takes its place (never one that adds up)
// The level: so many missions from each level to the next, and what a bird of that level is called.
const levelCost=l=>l<2?1:l<5?2:3;
const levelTitles=[[1,'Blyg sparv'],[3,'Parkens busfrö'],[5,'Torgets skräck'],[7,'Stadens plåga'],[10,'Efterlyst legend'],[14,'Himlens härskare'],[18,'Stadens mardröm']];
function levelNow(missions=goals.done){let l=1,left=missions;while(left>=levelCost(l))left-=levelCost(l++);return {l,got:left,cost:levelCost(l),title:levelTitles.filter(t=>l>=t[0]).at(-1)[1]};}

// goals: what is remembered on this device. done: missions done in all. next: how far each list has come. later: tricks put off.
// log: the last five flights. now: the three missions, each {k: kind, n: how many, p: how many in earlier flights, a: flights tried, done: in this flight}
let goalsFlying=false; // is there a flight whose doings are not in p yet?
let goals=(()=>{ // what the browser remembers is checked bit by bit: whatever is odd starts afresh
 const q=save.json('goals',{}),whole=(v,most)=>Number.isInteger(v)&&v>=0&&v<=most,g={done:whole(q.done,9999)?q.done:0,next:[0,1,2].map(i=>whole(q.next?.[i],9999)?q.next[i]:0),later:[],log:[],now:[]};
 if(Array.isArray(q.later))g.later=q.later.filter(t=>Array.isArray(t)&&isGoal(t[0])&&whole(t[1],99)&&t[1]).slice(0,20);
 if(Array.isArray(q.log))g.log=q.log.filter(f=>f&&typeof f==='object'&&!Array.isArray(f)).slice(-5);
 if(Array.isArray(q.now))g.now=[0,1,2].map(i=>{const m=q.now[i];return m&&isGoal(m.k)&&whole(m.n,1e6)&&m.n?{k:m.k,n:m.n,p:whole(m.p,1e6)?m.p:0,a:whole(m.a,99)?m.a:0,done:!!m.done}:null;});
 return g;
})();
for(let i=0;i<3;i++)if(!goals.now[i]||goals.now[i].done)goals.now[i]=nextGoal(i); // (done: the page was closed before the flight was over)
const goalSum=(m,i)=>m.done?m.n:Math.min(m.n,(i?0:m.p)+(goalsFlying?goalKinds[m.k][2]():0));
const goalText=(m,i)=>goalKinds[m.k][0](m.n)+(i&&m.n>1&&goalKinds[m.k][3]?' i en flygning':'');
function nextGoal(i){
 const list=goalLists[i],n=goals.next[i]++,fresh=([k,n])=>({k,n,p:0,a:0});
 if(n<list.length)return fresh(list[n]);
 if(i===2){ // tricks: first the ones that were put off, then all of them again in any order
  if(!goals.later.length)goals.later=list.map(t=>[Math.random(),t]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]).filter(t=>t[0]!==goals.now[2]?.k);
  return fresh(goals.later.shift());
 }
 // Made to measure: about three flights' worth of something, or a quarter more than an ordinary flight gives.
 const own=n-list.length,seen=k=>goals.log.map(f=>+f[k]||0).sort((a,b)=>a-b),L=goals.log.length||1,step=v=>v<12?1:v<60?5:v<400?10:v<2000?50:100;
 const [k,least]=i?[['points',150],['people',8],['combo',4],['air',45]][own%4]:[['people',15],['cars',5],['low',6],['air',120],['gold',5]][own%5];
 let v=Math.max(least,i?1.25*(seen(k)[L>>1]||0):3*seen(k).reduce((a,b)=>a+b,0)/L);const s=k==='air'&&v>120?60:step(v);
 return fresh([k,Math.min(1e6,Math.ceil(v/s)*s)]);
}
// ---- In the air
let levelNews=0,goalShown=0,goalUntil=0; // a level that has not been announced yet; the mission in the corner, and until when it stays there whatever happens
function startGoals(){
 goalsFlying=true;levelNews=goalShown=goalUntil=0;
 $('goal-list').innerHTML=goals.now.map((m,i)=>'<li><i>'+(i+1)+'</i>'+goalText(m,i)+(goalSum(m,i)?'<b class="tn">'+goalCount(m,i)+'</b>':'')+'</li>').join('');
}
function checkGoals(){ // four times a second, and once more at the end
 if(!goalsFlying)return;
 for(const [i,m] of goals.now.entries()){
  if(m.done||goalSum(m,i)<m.n)continue;
  const was=levelNow().l;m.done=true;goals.done++;save.put('goals',goalsSoFar());
  goalShown=i;goalUntil=elapsed+3.5;feedLine('UPPDRAG KLART');
  [523,659,784,1047].forEach((f,k)=>tone(f,f*1.01,k>2?.32:.13,'triangle',.07,k*.085));
  if(levelNow().l>was)levelNews=levelNow().l;
 }
 if(levelNews&&state==='play'&&elapsed>bannerUntil+.2){const L=levelNow();banner('Nivå '+L.l,levelTitles.some(t=>t[0]===L.l)?L.title:L.cost+' uppdrag till nästa','way',2.6);levelNews=0;}
 if(elapsed<goalUntil)return;
 let top=-1; // the one that is closest, but the one that is already there gets a little extra: no flickering back and forth
 const was=goalShown;for(const [i,m] of goals.now.entries()){if(m.done)continue;const share=goalSum(m,i)/m.n+(i===was?.12:0);if(share>top){top=share;goalShown=i;}}
}
// As they would be if the flight were over now: what is saved when the page goes away in the middle of one.
function goalsSoFar(){return {...goals,now:goals.now.map((m,i)=>i||m.done?m:{...m,p:goalSum(m,i)})};}
// The flight is over: what was done makes room for the next. Returns what goalPanel() needs to show it.
function endGoals(){
 const L=levelNow(goals.done-goals.now.filter(m=>m.done).length).l,seen=goals.now.map((m,i)=>[goalRow(m,i),m.done]);
 goals.log=[...goals.log,{points,people:run.people,cars:carsHit,low:run.low,gold:run.stars,combo:bestCombo,air:Math.floor(elapsed)}].slice(-5);
 for(const [i,m] of goals.now.entries()){
  if(!i&&!m.done)m.p=goalSum(m,i);
  if(elapsed>8)m.a++;
  if(!m.done&&(!i||m.a<goalPatience))continue;
  if(!m.done&&i===2)goals.later.push([m.k,m.n]);
  goals.now[i]=nextGoal(i);seen[i].push(true);
 }
 goalsFlying=false;save.put('goals',goals);return {level:L,seen};
}
const goalCount=(m,i)=>number(goalSum(m,i))+' / '+number(m.n);
// The sign in the right-hand corner: all three missions on a board for the first seconds of a flight, then the one that is closest, as a bus line.
const goalIntro=5;let goalLine='';
function goalHud(playing){
 const m=goals.now[goalShown],sum=goalSum(m,goalShown),all=elapsed>=goalUntil&&goals.now.every(q=>q.done),won=all||!!m.done,kind=goalKinds[m.k][1];
 hud('goal-n',all?'Slutstation:':won?'Klart:':m.k==='combo'?'×'+sum+' / ×'+m.n:goalCount(m,goalShown));
 hud('goal-what',all?'allt klart':won&&m.n>1?(m.k==='combo'?'×':'')+number(m.n)+' '+kind:kind);
 const stops=m.n>6?5:Math.max(1,m.n),line=stops+'|'+(won?60:Math.floor(60*sum/m.n));
 if(line!==goalLine){goalLine=line;$('goal-line').innerHTML=stopLine(222,stops,won?1:sum/m.n,{r:5.5,h:15});}
 $('goal').classList.toggle('won',won);$('goal-list').classList.toggle('on',playing&&elapsed<goalIntro);
}
// ---- On the signs and the ticket. A mission is a row with a box to cross on the ticket, and a bus line with stops at the pause, where the pigeon is the bus.
const goalRow=(m,i)=>tickBox(m.done)+goalText(m,i)+'<span class="tn">'+goalCount(m,i)+'</span>';
const goalStop=(m,i)=>'<li><p><span>'+goalText(m,i)+'</span><span class="tn">'+goalCount(m,i)+'</span></p>'+busLine(m.n<=6?m.n:5,goalSum(m,i)/m.n,true)+'</li>';
const busStop=()=>'<div class="hallplats"><h2 class="skylt gron lyse tavelhuvud">Uppdrag<small>Nästa avgång: när du vill</small></h2><ul class="skylt vit lyse tavla">'+goals.now.map(goalStop).join('')+'</ul></div>';
// The level as a line to the next one, and the three missions. ended: what endGoals() returned, on the ticket: the missions that were done are crossed first, and then give way to the new ones.
function goalPanel(ended){
 const L=levelNow();
 return '<div class="hel niva"><p><span>'+(ended&&ended.level<L.l?'<em>Ny nivå</em> ':'')+'Nivå '+L.l+', '+L.title+'</span><span>Nivå '+(L.l+1)+'</span></p>'+busLine(L.cost,L.got/L.cost)+'</div>'+
  '<ul class="hel kryss">'+goals.now.map((m,i)=>{
   const [was,,fresh]=ended?ended.seen[i]:[goalRow(m,i)];
   return '<li class="'+(fresh?'swap':'')+'"><div>'+was+'</div>'+(fresh?'<div><em>Nytt</em>'+goalText(m,i)+'<span class="tn">'+goalCount(m,i)+'</span></div>':'')+'</li>';
  }).join('')+'</ul>';
}
// What stands on the post beside the name: the level, what a bird of that level is called, and the record or how far it is to the next level.
function postSigns(){
 const L=levelNow(),left=L.cost-L.got;
 $('level').textContent=L.l;$('rank').textContent=L.title;
 $('info').innerHTML=racing?ringBook.own?'Ditt bästa '+lapText(ringBook.own.ms/1000):'Inget varv i mål än':state==='pause'?(['Inget','Ett','Två','Tre'][left]??left)+'<i class="pcbara"> uppdrag</i> kvar till nivå '+(L.l+1):best?'Rekord '+number(best):'Inga klagomål än';
 $('place').textContent=racing?'Mot klockan':state==='pause'?'Hållplats':'Kornhalls spelhörna';soilSigns(L.l-1);
}
