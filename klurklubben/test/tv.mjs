// Kör med Node 22+ från valfri katalog. Vanlig körning gör inga nätanrop.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { setTimeout as wait } from 'node:timers/promises';

const scripts = ['bank','visual','text','lessons','stories','wordplay','scenes','workshop','optics','changes','eyes','sound','app',
  'walk-patterns','walk-cases','walk-stories','walk','tv/kluris','tv/sofa','tv/show','tv/room','tv/realtime','tv/session'];
const source = scripts.map(name => readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8')).join('\n');
const live = process.argv.includes('--live');
const sockets = new Set();

// Liten Broadcast-relä för att pröva flera enheter med fördröjd leverans.
class Socket {
  constructor() {
    this.topics = new Set();
    sockets.add(this);
    queueMicrotask(()=>{this.readyState = 1; this.onopen?.();});
  }
  send(raw) {
    const m = JSON.parse(raw);
    const deliver = (dest,frame)=>queueMicrotask(()=>dest.onmessage?.({data:JSON.stringify(frame)}));
    if (m.event === 'phx_join' || m.event === 'heartbeat') {
      if (m.event === 'phx_join') {
        assert.equal(m.join_ref,m.ref);
        assert.equal(m.payload.config.broadcast.self,false);
        this.topics.add(m.topic);
      }
      deliver(this,{...m,event:'phx_reply',payload:{status:'ok'}});
    } else if (m.event === 'phx_leave') this.topics.delete(m.topic);
    else {
      assert.equal(m.event,'broadcast');
      assert.ok(this.topics.has(m.topic));
      for (const dest of sockets) if (dest !== this && dest.topics.has(m.topic)) deliver(dest,m);
    }
  }
  close() { sockets.delete(this); this.readyState=3; }
}

const sandbox = {
  crypto,console,queueMicrotask,setTimeout,clearTimeout,setInterval,clearInterval,
  WebSocket:live?WebSocket:Socket,
  window:{addEventListener(){},removeEventListener(){}},
  document:{querySelector(){return {addEventListener(){}};},addEventListener(){},body:{hasAttribute(){return true;}}}
};
vm.runInNewContext(source+'\nglobalThis.testAPI={Party,TVSession,Prizes,Eyes,allQuestions,questions,cats,lookup,modes,ladderDeck,duelDeck,Workshop,data,Walk,Kluris,StoryClues,CaseClues};',sandbox);
const {Walk,Kluris,StoryClues,CaseClues}=sandbox.testAPI;
const {Party:P,TVSession:S,allQuestions,questions,cats,lookup,modes,ladderDeck,duelDeck,Workshop,data} = sandbox.testAPI;
const person = name=>({id:P.token(),key:P.token(),name,avatar:1});
const options = {level:2,kind:'text',count:5,seconds:40};
const room = P.create(options);
const a = person('Räven'), b = person('Ugglan'), c = person('Grodan');
const now = Date.now();
assert.equal(P.start(room,now),false);
assert.equal(P.join(room,a.id,a,now),'');
assert.equal(P.join(room,a.id,a,now),'');
assert.ok(P.join(room,P.token(),person('RÄVEN'),now));
assert.ok(P.join(room,a.id,person('Någon'),now));
assert.equal(P.join(room,b.id,b,now),'');
assert.equal(P.join(room,c.id,c,now),'');
assert.equal(room.players.length,3);
const clothes=new Set();
for(let k=0;k<P.looks;k++) {
  const svg=Kluris.draw(k);
  assert.doesNotMatch(svg,/undefined|NaN|Infinity/);
  clothes.add(svg);
}
assert.equal(clothes.size,216);
const style={type:'style',avatar:215,turn:room.turn,key:a.key,seq:1};
const who=room.players[0];
assert.ok(P.dress(room,who,style,now));
assert.ok(!P.dress(room,who,{...style,avatar:0},now));
for (const avatar of [216,-1,0.5,'1',NaN]) assert.ok(!P.dress(room,who,{...style,avatar,seq:2},now));
assert.equal(P.snapshot(room,who,now).avatar,215);
assert.equal(P.start(room,now),true);
assert.ok(!P.dress(room,who,{...style,turn:room.turn,seq:2},now));
assert.equal(room.until,now+40000);
assert.ok(P.join(room,P.token(),person('Sen'),now));
assert.equal(room.deck.length,5);
const correct = room.order.indexOf(0);
const first = {turn:room.turn,key:a.key,pick:(correct+1)%4,seq:1};
assert.equal(P.answer(room,a.id,first,now),true);
assert.equal(P.answer(room,a.id,{...first,pick:correct,seq:2},now+39999),true);
assert.equal(P.answer(room,a.id,first,now+39999),false);
assert.equal(P.answer(room,b.id,first,now),false);
assert.equal(P.answer(room,b.id,{...first,key:b.key,pick:4},now),false);
assert.equal(P.answer(room,b.id,{...first,key:b.key},now+40000),false);
assert.equal(P.answer(room,b.id,{...first,key:b.key},now+300),true);
assert.equal(P.reveal(room,now+39999,true),false);
assert.equal(P.reveal(room,now+40000),true);
assert.equal(P.reveal(room,now+41000),false);
assert.deepEqual(Array.from(room.players,p=>P.status(room,p)),['right','wrong','missed']);
assert.deepEqual(Array.from(room.players,p=>p.score),[1,0,0]);
assert.equal(P.rank(room,room.players[2]),2);
assert.equal(P.next(room,now+42000),true);
assert.equal(P.answer(room,a.id,first,now+43000),false);
P.lobby(room);
assert.ok(room.players.every(p=>p.pick===null&&p.score===0));

const full=P.create(options);
for (let i=0;i<12;i++) assert.equal(P.join(full,P.token(),person('Spelare '+i),now),'');
assert.ok(P.join(full,P.token(),person('Trångt'),now));
assert.equal(P.start(full,now+25000),false);
assert.equal(P.start(full,now),true);
assert.equal(lookup.size,allQuestions.length);
assert.equal(allQuestions.length,732);
let frames=0, shown=0;
for (const base of allQuestions) for (let v=0;v<(base.vary?12:1);v++) {
  const q = sandbox.questionVersion(base.id,v);
  const slides=Walk.frames(q);
  assert.ok(slides.length>=3,base.id);
  for(const frame of slides){
    assert.ok(frame.html && frame.caption,base.id);
    assert.doesNotMatch(frame.html+frame.caption,/NaN|undefined|Infinity|<script|data-build=/,base.id);
    frames++;
  }
  shown++;
  if(!q.family && ['gata','ordlek','vardag','deckare'].includes(q.cat)) {
    const quotes=StoryClues[q.id]||CaseClues[q.id];
    assert.ok(quotes?.length>=2,q.id);
    const ranges=quotes.map(t=>[q.q.indexOf(t),q.q.indexOf(t)+t.length]).sort((a,b)=>a[0]-b[0]);
    ranges.forEach(([start,end],i)=>assert.ok(start>=0&&end>start&&(!i||start>=ranges[i-1][1]),q.id));
  }
  assert.equal(q.id,base.id);
  if(q.visual) {
    for(const code of [...q.diagram.split(' '),...q.a])assert.ok(sandbox.symbolInfo(code,v).name);
  }
  assert.ok(q.hint && q.why && q.q && cats[q.cat],q.id);
  if(q.interactive){
    assert.ok(q.valid(q.example) && q.right(q.example),q.id);
    assert.ok(!q.right(q.initial),q.id);
    assert.ok(!q.valid('!'),q.id);
    for(const mode of ['initial','play','solution']){
      const markup=Workshop.board(q,mode==='solution'?q.example:q.initial,mode);
      assert.doesNotMatch(markup,/undefined|NaN|Infinity/,q.id);
    }
    const edit=Workshop.editor(q);
    let moves=[...q.example].map(x=>parseInt(x,36));
    if(q.family==='trail')moves.shift();
    if(q.family==='pipes'){
      moves=[];
      for(let i=0;i<q.initial.length;i++){
        let s=q.initial,turns=0;
        while(s[i]!==q.example[i]){
          moves.push(i);
          s=q.move(s,i);
          assert.ok(++turns<=3,q.id);
        }
      }
    }
    for(const i of moves)assert.ok(Workshop.change(q,edit,String(i)),q.id);
    assert.ok(q.right(edit.value),q.id);
    if(q.family==='lights')assert.ok(q.right([...edit.value].reverse().join('')),q.id);
    for(const i of moves)assert.ok(Workshop.change(q,edit,'undo'),q.id);
    assert.equal(edit.value,q.initial);
  }else{
    assert.equal(new Set(q.a).size,4,q.id);
    if(q.family)for(const svg of [q.picture,q.solution]){
      assert.match(svg,/^<svg/,q.id);
      assert.doesNotMatch(svg,/undefined|NaN|Infinity/,q.id);
    }
  }
  full.deck[0] = q.id;
  full.variant=q.variant||0;
  full.order=sandbox.answerOrder(q);
  for (const phase of ['question','result']) {
    full.phase = phase;
    const message = JSON.parse(JSON.stringify(P.snapshot(full,full.players[0],now)));
    assert.ok(S.validState(message),q.id);
    assert.ok(!S.validState({...message,question:{...message.question,variant:777}}));
    assert.equal(P.question(JSON.parse(JSON.stringify(full))).why,q.why);
    assert.equal('key' in message,false);
    assert.equal('players' in message,false);
    assert.equal('correct' in message,phase==='result');
    assert.equal('why' in message.question,phase==='result');
    assert.doesNotMatch(JSON.stringify(message),/<svg/i);
    assert.equal(message.question.example,undefined);
    if(['monsterklubben','halpapper'].includes(q.family)){
      assert.deepEqual(message.question.a,['1','2','3','4'],q.id);
      if(phase==='result')assert.equal(message.correct,Number(q.a[0])-1,q.id);
    }
    if(q.interactive)message.pick = '!';
    else message.question.a[0] = '<img src=x>';
    assert.equal(S.validState(message),false);
  }
}
console.log('OK •',clothes.size,'figurer,',shown,'varianter och',frames,'steg i de animerade förklaringarna.');
for (const level of [1,2,3]) for (const kind of [...Object.keys(modes),'eyes']) for (const count of [5,10]) {
  const s = P.create({...options,level,count,kind});
  P.join(s,a.id,a,now);
  P.start(s,now);
  assert.equal(new Set(s.deck).size,count);
  if(kind==='mix') {
    const pack=s.deck.map(id=>lookup.get(id));
    for(let i=0;i<count;i+=5)
      assert.equal(pack.slice(i,i+5).filter(q=>q.change||q.optics).length,1);
    if(count===10) assert.ok(pack.some(q=>q.change)&&pack.some(q=>q.optics));
  }
  for (const id of s.deck) {
    const q = P.question(s);
    assert.equal(q.id,id);
    assert.equal(q.level,level);
    assert.ok(cats[q.cat]);
    if (kind==='text') assert.ok(['gata','deckare','vardag','ordlek'].includes(q.cat));
    if (kind==='picture') assert.ok(q.visual||q.picture);
    if (kind==='build') assert.ok(q.interactive);
    if (kind==='eyes') assert.ok(q.change||q.optics);
    if (q.change) {
      assert.equal(s.phase,'study');
      const study=P.snapshot(s,s.players[0],now);
      assert.ok(S.validState(study));
      assert.ok(!study.question.a&&!study.question.why);
      assert.equal(study.remaining,10550);
      assert.equal(P.answer(s,a.id,{turn:s.turn,key:a.key,pick:1,seq:1},now),false);
      assert.equal(P.reveal(s,s.until-1,true),false);
      assert.ok(P.reveal(s,s.until));
      assert.equal(s.phase,'question');
      assert.equal(s.until,now+10550+40000);
    }
    const choice = q.interactive?q.example:s.order.indexOf(0);
    P.answer(s,a.id,{turn:s.turn,key:a.key,pick:choice,seq:1},now);
    const last=P.isLast(s), byClock=last && count===10;
    const lockedAt=byClock?s.until:now;
    assert.equal(P.reveal(s,lockedAt,!byClock),true);
    if(last) {
      assert.equal(s.phase,'countdown');
      const snap=P.snapshot(s,s.players[0],lockedAt);
      assert.ok(S.validState(snap));
      assert.equal(snap.score,count-1);
      assert.ok(!snap.question && !('correct' in snap));
      assert.ok(!P.answer(s,a.id,{turn:s.turn,key:a.key,pick:choice,seq:2},lockedAt+100));
      assert.ok(!P.next(s,lockedAt));
      assert.ok(!P.reveal(s,lockedAt+2999,true));
      assert.ok(P.reveal(s,lockedAt+3000));
      assert.ok(!P.reveal(s,lockedAt+4000));
    }
    P.next(s,now);
  }
  assert.equal(s.phase,'final');
  assert.equal(s.players[0].score,count);
  assert.equal(s.history.length,count);
  assert.ok(sandbox.testAPI.Prizes.valid(s.players[0].prize));
  assert.ok(S.validState(P.snapshot(s,s.players[0],now)));
  assert.equal(JSON.stringify(P.snapshot(s,s.players[0],now)).includes('history'),false);
  P.lobby(s);assert.equal(s.history.length,0);assert.equal(s.players[0].prize,undefined);
}
{
  const {Prizes}=sandbox.testAPI;
  const s=P.create(options);
  for(const p of [a,b,c])P.join(s,p.id,p,now);
  P.start(s,now);
  // Spelare A svarar rätt i sista sekunden, B ångrar sitt felsvar, C missar allt.
  const answer=(p,ok,ms,seq=1)=>P.answer(s,p.id,{key:p.key,turn:s.turn,seq,
    pick:(s.order.indexOf(0)+(ok?0:1))%4},now+ms);
  assert.ok(answer(a,true,39650));
  P.reveal(s,s.until);P.next(s,now);
  assert.ok(answer(b,false,300));assert.ok(answer(b,true,2500,2));
  P.reveal(s,s.until);P.next(s,now);
  assert.ok(answer(a,true,1000));assert.ok(answer(b,true,2000));
  P.reveal(s,s.until);
  assert.deepEqual(Array.from(Prizes.moments(s),m=>m.type),['late','changed','quick']);
  const awards=Prizes.give(s);
  assert.equal(awards[0].key,'ice');
  assert.ok(['solo','rescue'].includes(awards[1].key));
  assert.equal(awards[2].key,'curious');
  assert.deepEqual(JSON.parse(JSON.stringify(Prizes.give(JSON.parse(JSON.stringify(s))))),JSON.parse(JSON.stringify(awards)));
}
for(const kind of Object.keys(modes)) for(const level of [1,2,3]){
  for(const other of [1,2,3])for(let n=0;n<20;n++){
    const d=duelDeck([level,other],kind);
    assert.equal(new Set(d).size,12);
    for(let i=0;i<12;i+=2){
      assert.equal(d[i].family||d[i].cat,d[i+1].family||d[i+1].cat);
      assert.equal(d[i].stage,d[i+1].stage);
      assert.equal(d[i].level,level);assert.equal(d[i+1].level,other);
    }
  }
  data.seen={};
  const capacity=kind==='picture'?52:kind==='build'?54:kind==='text'?88:50;
  for(let n=0;n<capacity;n+=10){
    const deck=ladderDeck(level,kind);
    for(const [j,q] of deck.entries()){
      if(n+j<capacity)assert.ok(!data.seen[q.id],q.id);
      data.seen[q.id]=n+j+1;
    }
  }
}
console.log('OK • samtliga frågor, facit, låsta rundor, 12 platser, tid, poäng och omspel.');

const code = P.code(), game=P.create(options);
const seen = [], errors = [], clients=[];
const moves=[];
const host = S.host(code,game,false,{connection(){},save(){},change(){},gesture:(id,move)=>moves.push({id,move})});
const until = async predicate=>{
  // Två svar från samma mobil kan köas i upp till 140 ms.
  for (let i=0;i<(live?200:150);i++) {
    if (predicate()) return;
    if (errors.length) throw Error(errors.join(', '));
    await wait(live?60:5);
  }
  throw Error('Tidsgräns för svar från spelrummet.');
};
function phone(p,i) {
  const client = S.guest(code,p,false,{connection(){},state:m=>{seen[i]=m;},error:t=>errors.push(t)});
  clients.push(client);
  return client;
}
try {
  await until(()=>host.online);
  const x = phone(a,0), y = phone(b,1);
  await until(()=>seen.filter(m=>m?.phase==='lobby').length===2);
  assert.ok(!x.gesture('other'));
  assert.ok(x.gesture('dance'));assert.ok(!x.gesture('jump'));assert.ok(y.gesture('paper'));
  await until(()=>moves.length===2);assert.equal(moves[0].id,a.id);assert.equal(moves[1].move,'paper');
  x.style(22); x.style(87); x.style(214);
  await until(()=>game.players.some(p=>p.id===a.id&&p.avatar===214) && seen[0].styleSeq===3);
  assert.equal(seen[0].avatar,214);
  assert.ok(P.start(game,Date.now()));
  host.sync();
  await until(()=>seen.every(m=>m.phase==='question'));
  assert.ok(!y.gesture('wave'));
  const good=game.order.indexOf(0);
  x.pick(good);
  y.pick((good+1)%4);
  await until(()=>seen.every(m=>m.pick!==null));
  x.close(false);
  seen[0]=null;
  const reconnected=phone(a,0);
  await until(()=>seen[0]?.pick===good);
  assert.equal(game.players.length,2);
  assert.ok(P.reveal(game,Date.now(),true));
  host.sync();
  await until(()=>seen.every(m=>m.phase==='result'));
  assert.equal(seen[0].score,1);
  assert.equal(seen[1].score,0);
  assert.equal(seen[0].correct,good);
  assert.ok(P.next(game,Date.now()));
  game.deck[game.index]=Workshop.items.find(q=>q.family==='lights'&&q.example.length===2).id;
  game.variant=3;
  host.sync();
  const puzzle=P.question(game);
  await until(()=>seen.every(m=>m.question?.id===puzzle.id));
  reconnected.pick([...puzzle.example].reverse().join(''));
  y.pick('00');
  await until(()=>seen.every(m=>m.pick!==null));
  assert.ok(P.reveal(game,Date.now(),true));
  host.sync();
  await until(()=>seen.every(m=>m.phase==='result'));
  assert.equal(seen[0].score,2);
  assert.equal(seen[1].score,0);
  assert.deepEqual(errors,[]);
  console.log('OK • två mobiler, återanslutning och gemensamt facit via '+(live?'Supabase Realtime.':'simulerad Broadcast.'));
} finally {
  for (const p of clients) p.close(false);
  host.close(false);
  assert.equal(sockets.size,0);
}
