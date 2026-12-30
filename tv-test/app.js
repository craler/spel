'use strict';
const $=sel=>document.querySelector(sel);
const root=$('#root'),dialog=$('#dialog');
const ink='#241b46';
const ages=['','7–9 år','10–12 år','13+ år'];
const cats={monster:'Bildmönster',tal:'Talserier',ord:'Ordpar & koder',rum:'Vrid & vänd',logik:'Logik',luring:'Luringar',gata:'Gåtor',deckare:'Minimysterier',vardag:'Tankevurpor',ordlek:'Ordlekar'};
const textCats=['gata','deckare','vardag','ordlek'];
const classicCats=Object.keys(cats).filter(c=>!textCats.includes(c));
const lessonCount=Object.keys(cats).length*2;
const bestKey=(level,kind)=>kind==='mix'?level:kind+'-'+level;
const key='klurklubben.tv-test.1';
const defaults={kind:'mix',level:2,stars:0,best:{},rounds:0,learned:[],seen:{},sound:true,duelLevels:[2,3],correct:{},played:{},missed:[]};
let memory=true, data={...defaults};
try{data=Object.assign(data,JSON.parse(localStorage.getItem(key)||'{}'))}catch{memory=false}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{memory=false}}
const icons={
  mix:'<rect x="3" y="3" width="7" height="7" rx="1"/><circle cx="17.5" cy="6.5" r="3.6"/><path d="m6.5 13-4 8h8zM17.5 13l4 4-4 4-4-4Z"/>',
  bubble:'<path d="M7 18H6a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-5l-6 4Z"/><path d="M7 9h10M7 13h6"/>',
  glass:'<circle cx="10" cy="10" r="7" fill="#fffdf3"/><path stroke-width="4" d="m15 15 6 6"/>',
  play:'<path d="M5 4.7C5 3 6.5 2.4 8 3.2l13 7.3c1.3.8 1.3 2.2 0 3L8 21c-1.6.9-3 .2-3-1.5Z" fill="currentColor" stroke="none"/>',
  check:'<path stroke-width="3.5" d="m4 12 5 5L20 6"/>',
  cross:'<path d="m6 6 12 12M6 18 18 6"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 116 0c0 2-3 2-3 4m0 3h.01"/>',
  sound:'<path d="M3 9h3l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M15 8.5a5 5 0 010 7m3-10a9 9 0 010 13"/>',
  mute:'<path d="M3 9h3l5-4v14l-5-4H3Z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
  home:'<path d="M3 11 12 3l9 8v9h-6v-6H9v6H3Z"/>',
  bulb:'<path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9Z" fill="#ffda3d"/><path d="M10 21h4"/>',
  redo:'<path d="M4 10A8.5 8.5 0 112 15m1-12v7h7"/>',
  star:'<path d="m12 2 3.1 6.3L22 9.4l-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 6.9-1.1Z" fill="#ffda3d"/>',
  award:'<path d="M6 3h12l-1 7a5 5 0 0 1-10 0Zm6 12v5m-4 1h8M6 5H2c0 4 2 6 5 6m11-6h4q0 6-5 6"/>'
};
const ico=name=>`<svg class="ui" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const star='<img src="art/star.svg" alt="" width="32" height="32">';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function bg(){
  const marks=[
  'M27 29C28-2 86 0 78 35 75 54 54 45 56 65H38C33 38 59 42 59 30 59 20 46 20 45 32ZM39 79h18v16H39Z',
  'M52 9Q85 13 83 41C81 57 69 60 65 73H36C34 62 20 56 20 37 20 20 35 10 52 9ZM40 86h19m-13 9h7M45 71l-4-24 10 6 10-7-5 24',
  'M18 31 51 9l35 20v40L52 90 18 70ZM18 31l34 19 34-21M52 50v40M35 21l34 18v41M35 80V40l34-20M18 52l34 19 34-22',
  'M12 43l25-5-2-9q-20-15-3-23 20-5 19 15l4 14 21-4 5 21c-19-4-22 10-18 17 6 9 15 3 22 1l4 19-25 4c4-17-23-20-19 2l-21 2Z',
  'M50 12Q53 47 86 51 54 53 50 91 45 56 14 51 47 46 50 12Z',
  'M11 45 55 6 45 39 85 32 31 95 43 53Z',
  'M8 52c21-34 56 2 31 17C17 84 14 21 55 28s6 47 16 22q10-21 22-18'];
  const coords=[[0,6,9,-18],[3,12,44,20],[2,4,76,-14],[4,24,89,6],[1,84,8,20],[6,89,35,-22],[0,85,65,21],[5,91,87,9],[4,71,3,-12],[5,20,19,4],[4,1,31,11],[4,79,49,-13],[6,12,95,20],[3,67,86,-20],[0,35,50,5]];
  $('#doodles').innerHTML=coords.map(([m,x,y,r])=>`<svg viewBox="0 0 100 100" style="left:${x}%;top:${y}%;--r:${r}deg;${m===4?'width:4.7vw':''}"><path d="${marks[m]}"/></svg>`).join('');
}
function logo(){return '<img src="art/wordmark.svg" alt="">'}
function headerBar(exit='',label='Hem'){
  return `<header class="top">${exit?`<button class="exit" data-do="${exit}">${ico(exit==='quit'?'cross':'home')}${label}</button>`:`<button class="starbtn" data-do="stats" aria-label="Mina resultat, ${data.stars} stjärnor">${star}${data.stars}</button>`}
    <div class="tops"><button class="round" id="sound" data-do="sound" aria-label="Ljud" aria-pressed="${data.sound}" title="${data.sound?'Stäng av ljud':'Sätt på ljud'}">${ico(data.sound?'sound':'mute')}</button><button class="round" data-do="help" title="Så spelar du" aria-label="Så spelar du">${ico('help')}</button></div></header>`;
}
function levels(n=data.level,idx='main'){
  return `<div class="levels" role="group" aria-label="Välj nivå${idx==='main'?'':', spelare '+(+idx+1)}">${ages.slice(1).map((age,i)=>`<button data-do="level" data-set="${idx}" data-val="${i+1}" aria-pressed="${i+1===n}">${i+1===n?ico('check'):''}${age}</button>`).join('')}</div>`;
}
let page='home',game=null,lessonCat=null,deep=false;
const lessonKey=c=>c+(deep?'-plus':'');
const activeLesson=()=>deep?advanced[lessonCat]:lessons[lessonCat];
function view(name,content,scroll=true){
  page=name;root.innerHTML=content;
  if(scroll)window.scrollTo(0,0);
  const title=root.querySelector('h1');
  if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
}
function home(){
  game=null;lessonCat=null;
  view('home',headerBar()+`<main class="home enter">
    <h1 class="logo"><span class="sr">Klurklubben</span>${logo()}</h1>
    <div class="hero panel">
      <div class="hero-text">
        <h2>Klurstegen</h2>
        <p>10 kluringar per runda. ${allQuestions.length} att upptäcka!</p>
        ${kindPicker()}
        ${levels()}
        <button class="action primary" data-do="start">${ico('play')}Starta rundan</button>
      </div>
      <img class="mascot" src="art/kluris.svg" alt="" width="442" height="392">
    </div>
    <nav class="modes" aria-label="Fler spellägen">
      <button class="card" data-do="school"><img src="art/book.svg" alt=""><span><strong>Klurskolan</strong><small>Lär dig knepen</small></span></button>
      <button class="card duel" data-do="duel"><img src="art/duel.svg" alt=""><span><strong>Duellen</strong><small>Spela mot varandra</small></span></button>
      <a class="card tvcard" href="./"><img src="tv/tv.svg" alt=""><span><strong>TV-kväll</strong><small>Spela med mobiler</small></span></a>
    </nav>
    ${Eyes.card()}
    <div class="more-links"><button class="hub" data-do="studio">Pusselverkstan →</button><a class="hub" href="../">← Till Kornhalls spelhörna</a></div>
  </main>`);
}


// Lottning utan återläggning. Svårigheten stiger i tre etapper inom varje åldersgrupp.
function mix(list){
  const copy=[...list];
  for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
  return copy;
}
function answerOrder(q){
  if(q.interactive)return [];
  if(q.optics) {
    // Bilderna är märkta 1–3. Behåll ordningen och lägg t.ex. "Alla lika" sist.
    const rank=i=>/^\d+$/.test(q.a[i])?Number(q.a[i]):4;
    return [0,1,2,3].sort((a,b)=>rank(a)-rank(b));
  }
  const indexes=[0,1,2,3];
  // Numrerade bilder är redan blandade. Knapparna ska följa bilden från vänster.
  return q.numbered ? indexes.sort((i,j)=>Number(q.a[i])-Number(q.a[j])) : mix(indexes);
}
function draw(cat,level,stage,picked,allowOtherStages=false){
  const pool=questions.filter(q=>q.cat===cat&&q.level===level&&!picked.includes(q));
  const options=allowOtherStages?pool:pool.filter(q=>q.stage===stage);
  // Sortera först efter när frågan senast spelades. Nya frågor kommer alltid först.
  return mix(options).sort((a,b)=>
    (data.seen[a.id]||0)-(data.seen[b.id]||0)||Math.abs(a.stage-stage)-Math.abs(b.stage-stage)
  )[0];
}
// En grupp per typ av uppgift. SVG och användarens pågående drag hör inte hemma på nätet.
const modes={mix:'Blandat', text:'Bara text', picture:'Bildfrågor', build:'Pussel'};
const allQuestions=[...questions,...Workshop.items,...Eyes.items];
const lookup=new Map(allQuestions.map(q=>[q.id,q]));
// Behåll fråge-id för statistiken. En liten variantkod återskapar tavlan på varje enhet.
const versionCount=12;
const variants=new Map();
function questionVersion(id,v=0) {
  const q=lookup.get(id);
  if (!q || !Number.isInteger(v) || v<0 || v>=versionCount) return;
  if (!v) return q;
  if (!q.vary) return;
  const recent=variants.get(id);
  if (recent?.variant===v) return recent;
  const copy=q.vary(v);
  copy.variant=v;
  variants.set(id,copy);
  return copy;
}
function freshVersion(q) {
  if (!q?.vary) return q;
  const last=data.variants??={};
  const prev=last[q.id]===undefined?null:questionVersion(q.id,last[q.id]);
  const keyOf=item=>item.interactive?item.example:item.a[0];
  // Låt rätt svar variera när samma uppgift återkommer.
  let picked;
  for (const v of mix(Array.from({length:versionCount},(_,i)=>i))) {
    if (v===last[q.id]) continue;
    const item=questionVersion(q.id,v);
    if (!prev || keyOf(item)!==keyOf(prev)) { picked=item;break; }
    if (item.visual && (v%7)===(last[q.id]%7)) continue;
    picked??=item;
  }
  last[q.id]=picked.variant||0;
  return picked;
}
const groupKey=q=>q.family||q.cat;
function selection(q,kind) {
  if(q.optics||q.change)return false;
  if(kind==='build')return !!q.interactive;
  if(kind==='picture')return !q.interactive && !!(q.visual||q.family);
  if(kind==='text')return !q.interactive&&textCats.includes(q.cat);
  return !q.interactive&&!q.visual&&!q.family&&!textCats.includes(q.cat);
}
function ladderDeck(level,kind,count=10){
  const pool=allQuestions.filter(q=>q.level===level);
  // Varje femma får minst ett aktivt pussel, en bild och två frågor att läsa.
  const [first,second]=mix(['picture','build']);
  const plan=kind==='mix' ? [first,'text',second,Math.random()<.5?'read':'text',first,
    'read',second,'text','read',Math.random()<.5?'build':'picture'] : [];
  const picked=[], used=new Map();
  for(let i=0;i<count;i++){
    const stage=Math.min(2,Math.floor(3*i/count)), type=plan[i]||kind;
    const candidates=pool.filter(q=>selection(q,type)&&!picked.includes(q));
    const unseen=candidates.filter(q=>!data.seen[q.id]);
    const fresh=unseen.length ? unseen : candidates;
    const rank=q=>(groupKey(q)===groupKey(picked.at(-1)||{})?50:0)+
      5*(used.get(groupKey(q))||0)+Math.abs(q.stage-stage);
    const scenes=i===0&&type==='picture'?fresh.filter(q=>q.family):[];
    const q=mix(scenes.length&&unseen.length?scenes:fresh).sort((a,b)=>
      (data.seen[a.id]||0)-(data.seen[b.id]||0)||rank(a)-rank(b))[0];
    picked.push(q);
    used.set(groupKey(q),(used.get(groupKey(q))||0)+1);
  }
  return picked;
}
function ladder(){start('ladder',ladderDeck(data.level,data.kind))}
function kindPicker(){
  const marks={mix:'mix',text:'bubble',picture:'glass',build:'bulb'};
  return `<div class="kinds" role="group" aria-label="Välj frågetyp">
    ${Object.entries(modes).map(([id,label])=>`<button data-do="kind" data-kind="${id}" aria-pressed="${data.kind===id}">${ico(marks[id])}${label}</button>`).join('')}
  </div>`;
}
function duelDeck(levels,kind){
  const deck=[],seen=new Set();
  for(let i=0;i<6;i++) {
    const type=kind==='mix'?['picture','text','build','read','picture','build'][i]:kind;
    const stage=Math.floor(i/2);
    const pool=allQuestions.filter(q=>selection(q,type)&&q.stage===stage&&!deck.includes(q));
    const groups=mix([...new Set(pool.map(groupKey))]).filter(group=>levels.every(l=>
      pool.filter(q=>q.level===l&&groupKey(q)===group).length>=(levels[0]===levels[1]?2:1)));
    const group=groups.find(g=>!seen.has(g))||groups[0];
    seen.add(group);
    for(const level of levels) {
      const available=pool.filter(q=>q.level===level&&groupKey(q)===group&&!deck.includes(q));
      deck.push(mix(available).sort((a,b)=>(data.seen[a.id]||0)-(data.seen[b.id]||0))[0]);
    }
  }
  return deck;
}
let duelNames=['',''];
function players(){
  game=null;
  view('setup',headerBar('home')+`<main class="panel core setup enter">
    <img class="topper" src="art/duel.svg" alt="">
    <h1>Duellen</h1>
    <p>Sex frågor var på samma skärm. Välj varsin nivå och turas om att svara. Flest rätt vinner!</p>
    ${kindPicker()}
    <div class="players">${[0,1].map(i=>`<div class="player p${i}">
      <label for="p${i}">Spelare ${i+1}</label>
      <input id="p${i}" maxlength="16" type="text" autocomplete="off" placeholder="Smeknamn (valfritt)" value="${esc(duelNames[i])}">
      ${levels(data.duelLevels[i],i)}</div>`).join('')}</div>
    <button class="action" data-do="match">${ico('play')}Starta duellen</button></main>`);
}
function match(rematch=false){
  if(!rematch)duelNames=[0,1].map(i=>$('#p'+i).value.trim().slice(0,16));
  const names=duelNames.map((x,i)=>x||'Spelare '+(i+1));
  if(names[0]===names[1]){names[0]+=' 1';names[1]+=' 2'}
  start('duel',duelDeck(data.duelLevels,data.kind),names);
}
const categoryArt={monster:'pCT',tal:'n5',ord:'Aa',rum:'f1',logik:'b0123',luring:'?'};
const subNames={monster:'Matriser',tal:'Hoppen mellan talen',ord:'Analogier',rum:'Rotation',logik:'Uteslutning',luring:'Läsfrågor',gata:'Ledtrådar',deckare:'Spår och bevis',vardag:'Läs noga',ordlek:'Ordgränser'};
function topicIcon(c){
  const tiles={gata:ico('bubble'),deckare:ico('glass'),vardag:ico('bulb'),ordlek:'Aha'};
  if(tiles[c])return `<span class="topicicon t-${c}" aria-hidden="true">${tiles[c]}</span>`;
  return `<span class="topicicon t-${c}">${c==='ord'?'Aa':symbol(categoryArt[c])}</span>`;
}
let series;
function studio() {
  game=null;
  const sets=[
    ['trail','Hitta vägen förbi stenarna.'],
    ['pipes','Vrid rören och led vattnet rätt.'],
    ['lights','Tänd alla lampor på några tryck.'],
    ['queue','Lista ut vem som står var.'],
    ['words','Bygg ett ord av lösa bokstäver.'],
    ['fruit','Knäck frukternas hemliga värden.']
  ];
  view('studio',headerBar('home')+`<main class="panel core wk-studio enter">
    <h1>Pusselverkstan</h1>
    <p>Träna på tre pussel i taget. Här finns ingen klocka!</p>
    ${levels()}
    <div class="wk-sets">${sets.map(([family,desc])=>`<button class="wk-set" data-do="series" data-cat="${family}">
      <span class="wk-icon pic-${family}" aria-hidden="true">${Workshop.art[family]}</span>
      <span><strong>${Workshop.items.find(q=>q.family===family).title}</strong><small>${desc}</small></span>
    </button>`).join('')}</div>
    <button class="action" data-do="series" data-cat="variety">${ico('mix')}Blanda tre pussel</button>
  </main>`);
}
function seriesRound(family) {
  series=family;
  if(family==='variety'){start('studio',ladderDeck(data.level,'build',3));return;}
  const options=Workshop.items.filter(q=>q.family===family&&q.level===data.level);
  const recent=q=>data.seen[q.id]||0;
  const deck=[0,1,2].map(n=>mix(options.filter(q=>q.stage===n)).sort((a,b)=>recent(a)-recent(b))[0]);
  start('studio',deck);
}
function school(){
  game=null;lessonCat=null;
  view('school',headerBar('home')+`<main class="panel core school enter">
    <div class="heading"><img src="art/book.svg" alt=""><div><h1>Klurskolan</h1><p>${data.learned.length} av ${lessonCount} lektioner klara</p></div></div>
    <div class="school-level"><b>Övningsnivå</b>${levels()}</div>
    <div class="topics">${Object.keys(cats).map(c=>`<button class="topic lift" data-do="lesson" data-cat="${c}">
    ${topicIcon(c)}<span><strong>${cats[c]}</strong><small>${lessons[c].intro}</small></span>
    ${(data.learned.includes(c)&&data.learned.includes(c+'-plus'))?`<span class="badge" aria-label="Klart">${ico('check')}</span>`:''}</button>`).join('')}</div>
    <button class="text-btn" data-do="iq">${ico('help')} Hur fungerar IQ-test?</button>
  </main>`);
}
function showLesson(cat,plus=data.level===3){
  lessonCat=cat;deep=plus;
  const item=activeLesson();
  let illustration;
  if(deep)illustration=item.board?board(item.board):clue(item.example);
  else if(cat==='monster')illustration=board('T S C S C T C T ?');
  else if(cat==='rum')illustration=board('a0 a2 a4 ?');
  else illustration=clue(item.example);
  view('lesson',headerBar('school','Klurskolan')+`<main class="core panel lesson enter">
    <div class="heading">${topicIcon(cat)}<div><div class="kicker">${deep?item.name:subNames[cat]}</div><h1>${cats[cat]}</h1></div></div>
    <div class="tabs" role="group" aria-label="Lektion">${['Grunderna','Fördjupning'].map((label,i)=>`<button data-do="chapter" data-val="${i}" aria-pressed="${deep===!!i}">${data.learned.includes(cat+(i?'-plus':''))?ico('check'):''}${label}</button>`).join('')}</div>
    <p>${item.intro}</p>
    <div id="example">${illustration}</div>
    <div id="steps"></div>
  </main>`);
  steps(0);
}
function steps(n){
  const item=activeLesson(),ready=n===3;
  if(ready){
    const missing=$('#example .missing');
    const code=deep?item.reveal:({monster:'S',rum:'a6'})[lessonCat];
    if(missing&&code){missing.innerHTML=symbol(code);missing.className='solved enter'}
  }
  $('#steps').innerHTML=`<ol>${item.steps.slice(0,n).map((s,i)=>`<li class="${i===n-1?'enter':''}"><span>${i+1}</span><div>${esc(s)}</div></li>`).join('')}</ol>
    ${ready?`<div class="tip enter">${ico('bulb')}<span><b>För svårare frågor</b><br>${esc(item.tip)}</span></div>`:''}
    <button class="action" data-do="${ready?'practice':'step'}" data-val="${n+1}">${['Visa första steget','Visa steg 2','Visa lösningen','Prova själv'][n]}</button>
    ${ready?'':`<button class="text-btn" data-do="practice">Gå till övningarna</button>`}`;
  if(n>0){const b=$('#steps .action');b.focus({preventScroll:true});intoView(b)}
}
function practice(extra=false){
  const cat=lessonCat;
  const drill={...activeLesson().tryIt,cat,id:'lesson-'+lessonKey(cat),level:0};
  if(!deep&&cat==='monster')Object.assign(drill,{visual:true,diagram:'S C T T S C C ? S',a:['T','S','C','D']});
  if(!deep&&cat==='rum')Object.assign(drill,{visual:true,diagram:'a2 a0 a6 ?',a:['a4','a0','a2','a6']});
  const list=extra?[]:[drill];
  [0,1,2].forEach(t=>list.push(draw(cat,data.level,t,list)));
  start('practice',list);
}
function retry(list){
  const unique=[...new Set(list)].filter(Boolean);
  if(unique.length)start('retry',mix(unique).slice(0,10));
  else home();
}
function start(mode,deck,names=[]){
  game={mode,deck,names,idx:0,correct:0,points:[0,0],history:[],streak:0,longest:0,hints:0};
  ask();
}
function ask(){
  const g=game;
  g.q=freshVersion(g.deck[g.idx]);g.order=answerOrder(g.q);g.picked=null;g.hint=false;
  g.edit=g.q.interactive?Workshop.editor(g.q):null;
  if(g.q.change){ Eyes.studySolo(g); return; }
  showQuestion(true);
}
function clue(val){
  if(!val)return '';
  return `<div class="clue ${val.length>38?'wordy':val.length>19?'medium':''}">${esc(val)}</div>`;
}
function scene(q,solved=false) {
  const local=questionVersion(q.id,q.variant);
  if(!local?.family || local.interactive)return '';
  if(local.change && !solved && !document.body.hasAttribute('data-tv'))return Eyes.touch(local,local.a);
  return `<div class="scene">${solved?local.solution:local.picture}</div>`;
}
function displayPuzzle(q,solved=false){
  if(q.interactive)return Workshop.board(questionVersion(q.id,q.variant),undefined);
  return q.diagram?board(q.diagram,q.variant):scene(q,solved)||clue(q.clue);
}
function showBuild(q,pick,ok) {
  return `<div class="wk-summary"><strong id="tv-correct" class="${ok?'yes':''}">${ok?'Rätt lösning!':'En lösning'}</strong>
    ${Workshop.board(q,ok?pick:q.example,'solution')}
    ${pick!=null&&!ok?`<details><summary>Ditt svar</summary>${Workshop.board(q,pick,'review')}</details>`:''}
  </div>`;
}
// Långa ord bryts mitt i på mobilen om svaren ligger två i bredd. Då läggs de under varandra (.stack).
const hasLongWord=v=>v.split(/[\s-]+/).some(w=>w.length>6);
function answerContent(q,i){return q.visual?symbol(q.a[i],q.variant):esc(q.a[i])}
function scoreBar(){
  const g=game,d=g.mode==='duel';
  if(d)return `<div class="scoreline">${g.names.map((name,i)=>`<div class="counter p${i} ${g.idx%2===i?'turn':''}"><span>${esc(name)}</span> <b>${g.points[i]}</b></div>`).join('')}</div>`;
  return `<div class="progress-score">${star} ${g.correct} <span>av ${g.deck.length}</span></div>`;
}
function progress(){
  const g=game;
  const title=g.mode==='eyes'?Eyes.title:g.mode==='ladder'?(g.idx===9?'Den stora finalen':g.idx<3?'Uppvärmning':g.idx<6?'Nästa nivå':'Hjärngympa'):g.mode==='duel'?'Duellen':g.mode==='practice'?'Klurskolan':g.mode==='studio'?'Pusselverkstan':'En chans till';
  const position=g.mode==='duel'?`Omgång ${1+Math.floor(g.idx/2)} av 6`:`${g.mode==='ladder'?'Steg':'Fråga'} ${g.idx+1} av ${g.deck.length}`;
  return `<div class="progress"><div class="progress-row"><div><strong>${title}</strong><span>${position}</span></div>${scoreBar()}</div>
    <div class="track" aria-hidden="true">${g.deck.map((q,i)=>`<i class="${g.history[i]?g.history[i].ok?'done':'miss':g.idx===i?'current':''}"></i>`).join('')}</div></div>`;
}
function showQuestion(fresh=false){
  const g=game,q=g.q,d=g.mode==='duel',answered=g.picked!==null;
  const who=d?esc(g.names[g.idx%2])+'s tur':q.title||cats[q.cat];
  const body=`<main class="playarea ${fresh?'enter':''}">
    ${progress()}
    <section class="panel question">
      <div class="tags"><span class="tag ${d?'p'+g.idx%2:''}">${d?'Din tur, '+esc(g.names[g.idx%2])+'!':who}</span>
      <span>${d?cats[q.cat]+' · ':''}${ages[q.level]||'Testa knepet'}</span></div>
      <h1 class="${q.q.length>128?'long':q.q.length>75?'mid':''}">${esc(q.q)}</h1>
      ${q.interactive ? (answered?showBuild(q,g.picked,q.right(g.picked)):Workshop.form(q,g.edit)) : `
      ${displayPuzzle(q,answered)}
      <div class="answers ${q.visual?'visual':''} ${!q.visual&&q.a.some(v=>v.length>13)?'wide':''} ${!q.visual&&q.a.some(hasLongWord)?'stack':''}">
        ${g.order.map((v,i)=>{
          const state=!answered?'lift':v===0?'yes':v===g.picked?'no':'neutral';
          const mark=state==='yes'?ico('check'):state==='no'?ico('cross'):'ABCD'[i];
          return `<button data-do="answer" data-val="${v}" class="answer ${state}" ${answered?'disabled':''}>
          <span class="letter">${mark}</span><span class="value">${answerContent(q,v)}</span>${state==='yes'?'<span class="sr">Rätt svar</span>':state==='no'?'<span class="sr">Ditt svar</span>':''}</button>`;
        }).join('')}
      </div>`}
      <div id="below">${answered?feedback():g.hint?`<div class="tip">${ico('bulb')}<span>${esc(q.hint)}</span></div>`:`<button class="text-btn" data-do="hint">${ico('bulb')} Visa ledtråd</button>`}</div>
    </section>
  </main>`;
  if(fresh)view('play',headerBar('quit','Avsluta')+body);
  else{
    $('.playarea').outerHTML=body;
    const target=answered?$('#next'):$('#below');
    if(answered)target.focus({preventScroll:true});
    intoView(target);
  }
}
function intoView(el){
  requestAnimationFrame(()=>{
    if(!el.isConnected)return;
    const r=el.getBoundingClientRect();
    if(r.bottom>window.innerHeight-16||r.top<0)el.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  });
}
function hint(){
  const g=game;if(!g||g.memorizing||g.hint||g.picked!==null)return;
  g.hint=true;g.hints++;showQuestion();$('#announce').textContent=g.q.hint;
}
function answer(val){
  const g=game;if(!g||g.memorizing||g.picked!==null||(g.q.interactive?typeof val!=='string'||!g.q.valid(val):!g.order.includes(val)))return;
  g.picked=val;
  const q=g.q,ok=q.interactive?q.right(val):val===0;
  if(ok){
    data.stars++;g.correct++;g.points[g.idx%2]++;
    if(g.mode!=='duel'){g.streak++;g.longest=Math.max(g.longest,g.streak)}
  }else g.streak=0;
  g.history.push({q,val,ok,help:g.hint});
  if(q.level){
    data.seen[q.id]=Date.now();
    data.played[q.cat]=(data.played[q.cat]||0)+1;
    if(ok)data.correct[q.cat]=(data.correct[q.cat]||0)+1;
    data.missed=data.missed.filter(id=>id!==q.id);
    if(!ok)data.missed.unshift(q.id);
  }
  save();showQuestion();fx(ok?'yes':'no');
  $('#announce').textContent=(ok?'Rätt! ':q.interactive?'Så här kan du tänka. ':'Rätt svar är '+(q.visual?symbolInfo(q.a[0]).name:q.a[0])+'. ')+q.why;
  if(ok)celebrate($('.yes'),g.streak>=3?22:10);
}
function feedback(){
  const g=game,last=g.idx===g.deck.length-1,duel=g.mode==='duel',right=g.history.at(-1).ok;
  const headline=right?(g.streak>=3?g.streak+' rätt i rad!':g.hint?'Bra jobbat!':['Snyggt!','Helt rätt!','Du knäckte den!'][g.idx%3]):'Så här löser du den';
  const next=last?'Se resultat':duel?'Ge till '+esc(g.names[(g.idx+1)%2]):g.mode==='ladder'&&g.idx===8?'Till finalen':'Nästa fråga';
  return `<div class="feedback enter">
    <div><h2>${headline} ${right?star:''}</h2><p>${esc(g.q.why)}</p>${Walk.button(g.idx)}</div>
    <button id="next" class="action" data-do="next">${next}</button>
  </div>`;
}
function next(){
  const g=game;if(!g||g.picked===null||page!=='play')return;
  if(g.idx+1===g.deck.length){finish();return}
  g.idx++;ask();
}

function solution(item,i){
  const {q,ok,val,help}=item;
  return `<details class="review">
    <summary><span class="${ok?'good':'oops'}">${ico(ok?'check':'cross')}</span>${i+1}. ${q.title||cats[q.cat]}${help?ico('bulb'):''}<span class="plus">+</span></summary>
    <p><b>${esc(q.q)}</b></p>${q.interactive?showBuild(q,val,ok):`${displayPuzzle(q,true)}
    <div class="review-answers">${!ok?`<span>Ditt svar <b>${answerContent(q,val)}</b></span>`:''}<span>Rätt svar <b>${answerContent(q,0)}</b></span></div>`}
    <p>${esc(q.why)}</p>${Walk.button(i)}
  </details>`;
}
function finish(){
  const g=game,d=g.mode==='duel',total=g.deck.length,full=g.correct===total;
  const missed=g.history.filter(m=>!m.ok);
  let title=full?'Alla rätt!':g.correct/total>=.7?'Riktigt snyggt!':'Rundan klar!';
  let subtitle='';
  if(d){
    title=g.points[0]===g.points[1]?'Oavgjort!':esc(g.names[+(g.points[1]>g.points[0])])+' vinner!';
    subtitle=`<div class="totals">${g.names.map((n,i)=>`<div class="p${i}">${esc(n)}<strong>${g.points[i]} / 6</strong></div>`).join('')}</div>`;
  }else if(g.mode==='ladder'){
    const k=bestKey(data.level,data.kind),prev=data.best[k]??-1;data.rounds++;
    data.best[k]=Math.max(prev,g.correct);
    subtitle=`<p>${prev>=0&&g.correct>prev?'Nytt rekord! ':''}Rekord · ${modes[data.kind]} · ${ages[data.level]} · ${data.best[k]} av 10</p>
    <p>Som mest ${g.longest} rätt i rad · ${g.hints} ${g.hints===1?'ledtråd':'ledtrådar'}</p>`;
  }else if(g.mode==='practice'){
    if(!data.learned.includes(lessonKey(lessonCat)))data.learned.push(lessonKey(lessonCat));
    subtitle=`<p>${deep?'Fördjupningen':'Grundkursen'} i ${cats[lessonCat].toLocaleLowerCase('sv')} är klar. Du har gått igenom ${data.learned.length} av ${lessonCount} lektioner.</p>`;
  }else subtitle=`<p>${full?'Nu sitter det!':'Du kan gå igenom varje lösning här nedanför.'}</p>`;
  save();
  const again=d?'Revansch':g.mode==='practice'?'Fler övningar':g.mode==='retry'?'Till startsidan':g.mode==='studio'?'Tre till':'Ny runda';
  view('end',headerBar('home')+`<main class="panel core result enter">
    <img class="topper" alt="" src="art/${d?'duel':g.mode==='practice'?'book':'star'}.svg">
    <h1>${title}</h1>
    ${d?'':`<div class="big-score">${g.correct} <span>av ${total} rätt</span></div>`}
    ${subtitle}
    <div class="options">
      <button class="action" data-do="again">${ico(g.mode==='retry'?'home':'redo')}${again}</button>
      ${missed.length&&!d?`<button class="light-btn lift" data-do="redo">Öva på missarna (${missed.length})</button>`:''}
      ${d?'<button class="light-btn lift" data-do="duel">Byt nivåer</button>':g.mode==='studio'?'<button class="light-btn lift" data-do="studio">Byt pussel</button>':g.mode==='practice'?'<button class="light-btn lift" data-do="school">Till Klurskolan</button>':''}
    </div>
    ${g.mode==='eyes'?'<button class="text-btn" data-do="eyes">Välj fler synvillor</button>':''}
    ${missed.length&&g.mode==='ladder'?`<button class="text-btn" data-do="lesson" data-cat="${missed[0].q.cat}">Lär dig mer om ${cats[missed[0].q.cat].toLocaleLowerCase('sv')}</button>`:''}
    <h2 class="review-title">Så löser du frågorna</h2>${g.history.map(solution).join('')}
  </main>`);
  if(g.correct){celebrate($('.topper'),36);fx('win')}
}
function modal(title,body,close='Stäng'){
  dialog.innerHTML=`<button class="round dismiss" data-do="close" aria-label="Stäng">${ico('cross')}</button><h2 id="modal-title">${title}</h2>${body}
    ${close?`<button class="action" data-do="close">${close}</button>`:''}`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function showStats(){
  modal('Mina resultat',`<p class="starline">${star} ${data.stars} ${data.stars===1?'stjärna':'stjärnor'} · ${data.rounds} ${data.rounds===1?'klurstege':'klurstegar'}</p>
    <h3>Rekord i Klurstegen</h3>
    <div class="records">${[1,2,3].map(l=>`<div>${ages[l]}<small>Blandat</small><strong>${data.best[l]!=null?data.best[l]+'/10':'–'}</strong>${['text','picture','build'].map(k=>`<small>${modes[k]}</small><strong>${data.best[bestKey(l,k)]!=null?data.best[bestKey(l,k)]+'/10':'–'}</strong>`).join('')}</div>`).join('')}</div>
    <h3>Rätt per ämne</h3>${Object.entries(cats).map(([id,name])=>`<div class="row"><span>${name}</span><b>${data.played[id]?(data.correct[id]||0)+' av '+data.played[id]:'–'}</b></div>`).join('')}
    <p class="muted">${memory?'Alla som spelar i den här webbläsaren delar resultat. Exempelfrågor i Klurskolan räknas bara som stjärnor.':'Webbläsaren tillåter inte lagring. Resultaten finns kvar så länge spelet är öppet.'}</p>
    ${data.missed.length?`<button class="action" data-do="missed">Öva på missarna (${Math.min(data.missed.length,10)})</button>`:''}`,data.missed.length?'':'Tillbaka');
}
function explainIQ(){
  modal('Hur fungerar IQ-test?',`<p>På ett IQ-test kan du till exempel få lista ut vilken bild som saknas i ett rutnät, hitta samband mellan ord eller föreställa dig en vriden figur.</p>
  <h3>Vad betyder poängen?</h3>
  <p>I ett standardiserat test jämförs dina svar med hur andra i din ålder har klarat uppgifterna. På den vanliga IQ-skalan ligger genomsnittet på 100.</p>
  <h3>Vad kan man träna på?</h3>
  <p>Prova att beskriva regeln för någon annan. Kan den förklara alla rutor eller bara den sista? Byt spår om den inte håller.</p>
  <p>Klurklubben är ett övningsspel. Antalet rätt visar hur det gick på just de här frågorna. Det går inte att räkna om till ett IQ-värde.</p>`,'Jag fattar!');
}
function help(){
  modal('Så spelar du',`<p><b>Klurstegen</b><br>Välj nivå och frågetyp. Blandat varvar bilder, berättelser, logik och interaktiva pussel. Du kan också välja en hel runda med bara text, bildfrågor eller pussel. I pusslen kan du ångra dig innan du skickar svaret. Fel svar stoppar inte rundan. Du kan alltid se lösningen efteråt.</p>
    <p><b>Klurskolan</b><br>Lär dig ett knep i taget och prova själv. Välj bland tio ämnen med en grundkurs och en fördjupning i varje. De tre sista frågorna följer din valda åldersnivå.</p>
    <p><b>Duellen</b><br>Turas om på samma skärm. Ni får sex olika frågor var inom samma ämnen och kan spela på olika nivåer.</p>
    <p><b>En stjärna per rätt svar</b><br>Ledtrådar är gratis och det finns ingen tidspress. Tryck på stjärnan på startsidan för att se resultat och öva på missar.</p>
    <p class="muted">Åldrarna är förslag. Byt nivå när du vill inför en ny runda. På tangentbordet kan du svara med 1–4 eller A–D och gå vidare med Enter.</p>
    <button class="text-btn" data-do="iq">Hur fungerar IQ-test?</button>`,'Till spelet');
}
function quit(){
  modal('Avsluta rundan?',`<p>Du behåller dina stjärnor. Om du avslutar nu får du börja om nästa gång.</p><div class="options"><button class="action" data-do="close">Spela vidare</button><button class="light-btn" data-do="leave">Avsluta</button></div>`,'');
}
function celebrate(el,n){
  if(!el||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const {left,width,top,height}=el.getBoundingClientRect();
  for(let i=0;i<n;i++){
    const bit=document.createElement('i');bit.className='bit';
    const color=['#ffda3d','#ea659f','#8163f8','#fffdf2','#2de1b6'][i%5];
    bit.style.cssText=`top:${top+height/2}px;left:${left+width/2}px;background:${color}`;
    document.body.appendChild(bit);
    const x=(Math.random()-.5)*(n>24?680:310),y=50+Math.random()*165;
    const anim=bit.animate([{transform:'scale(.3)'},{transform:`translate(${x*.8}px,${-y}px) rotate(140deg)`,offset:.46},{transform:`translate(${x}px,${y*.6}px) rotate(320deg)`,opacity:0}],{duration:540+Math.random()*420,easing:'ease-out'});
    anim.onfinish=()=>bit.remove();
  }
}
function action(b){
  const {do:a,cat,val,set}=b.dataset;
  if(!['sound','answer'].includes(a))fx();
  switch(a){
   case 'kind':{
    data.kind=b.dataset.kind;
    document.querySelectorAll('.kinds button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
    save();break;
   }
   case 'level':{
    if(set==='main')data.level=+val;else data.duelLevels[+set]=+val;
    const group=b.parentElement;group.outerHTML=levels(+val,set);
    $(`[data-set="${set}"][data-val="${val}"]`).focus({preventScroll:true});save();break;
   }
   case 'sound':
    data.sound=!data.sound;b.setAttribute('aria-pressed',String(data.sound));b.title=data.sound?'Stäng av ljud':'Sätt på ljud';b.innerHTML=ico(data.sound?'sound':'mute');save();SoundFX.mute(!data.sound);fx('join');break;
   case 'help':help();break;
   case 'close':dialog.close();break;
   case 'walk':{
     const q=game?.history[+val]?.q;
     if(q) Walk.open(q);
     break;
   }
   case 'iq':explainIQ();break;
   case 'stats':showStats();break;
   case 'home':home();break;
   case 'school':school();break;
   case 'studio':studio();break;
   case 'eyes':Eyes.startPage();break;
   case 'eye-round':start('eyes',Eyes.deck(data.level,5,cat));game.eyeType=cat;break;
   case 'eyes-ready':Eyes.ready();break;
   case 'series':seriesRound(cat);break;
   case 'lesson':showLesson(cat);break;
   case 'chapter':showLesson(lessonCat,!!+val);break;
   case 'step':steps(+val);break;
   case 'practice':practice();break;
   case 'duel':players();break;
   case 'match':match();break;
   case 'start':ladder();break;
   case 'answer':answer(+val);break;
   case 'hint':hint();break;
   case 'next':next();break;
   case 'quit':quit();break;
   case 'leave':dialog.close();game?.mode==='practice'?school():game?.mode==='studio'?studio():home();break;
   case 'again':
    if(game.mode==='eyes'){
      const type=game.eyeType;
      start('eyes',Eyes.deck(data.level,5,type));game.eyeType=type;
    }else if(game.mode==='duel')match(true);
    else if(game.mode==='practice')practice(true);
    else if(game.mode==='ladder')ladder();
    else if(game.mode==='studio')seriesRound(series);
    else home();break;
   case 'redo':retry(game.history.filter(m=>!m.ok).map(m=>m.q));break;
   case 'missed':dialog.close();retry(data.missed.map(id=>lookup.get(id)));break;
  }
}
document.addEventListener('click',e=>{
  const tile=e.target.closest('button[data-build]');
  if(tile && !tile.disabled && page==='play' && game?.q.interactive && game.picked===null) {
    const action=tile.dataset.build;
    if(action==='send')answer(game.edit.value);
    else if(Workshop.change(game.q,game.edit,action)){
      Workshop.update(game.q,game.edit,null,e.detail===0?action:null);
      fx('tile');
    }
    return;
  }
  const b=e.target.closest('button[data-do]');
  if(b&&!b.disabled)action(b);
});
document.addEventListener('keydown',e=>{
  if(document.body.hasAttribute('data-tv')||e.metaKey||e.ctrlKey||e.altKey||e.repeat||dialog.open||e.target.tagName==='INPUT')return;
  if(e.key==='Escape'){
    if(page==='play')quit();
    else if(page==='lesson')school();
    else if(page!=='home')home();
    e.preventDefault();return;
  }
  if(page!=='play')return;
  const k=e.key.toLowerCase(),i='1234abcd'.indexOf(k);
  if(!game.q.interactive&&k.length===1&&i>=0&&game.picked===null){e.preventDefault();answer(game.order[i%4])}
  else if(k==='enter'&&game.picked!==null&&e.target.tagName!=='BUTTON'){e.preventDefault();next()}
});

bg();
if(!document.body.hasAttribute('data-tv')) {
  if(window.location?.hash==='#pussel')studio();
  else if(window.location?.hash==='#ogon')Eyes.startPage();
  else home();
}
