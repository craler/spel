// Kör med Node 22+ från valfri katalog. Vanlig körning gör inga nätanrop.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { setTimeout as wait } from 'node:timers/promises';

const scripts = ['bank','visual','text','lessons','app','tv/room','tv/realtime','tv/session'];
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
  document:{querySelector(){return {};},addEventListener(){},body:{hasAttribute(){return true;}}}
};
vm.runInNewContext(source+'\nglobalThis.testAPI={Party,TVSession,questions,cats};',sandbox);
const {Party:P,TVSession:S,questions,cats} = sandbox.testAPI;
const person = name=>({id:P.token(),key:P.token(),name,avatar:1});
const options = {level:2,kind:'mix',count:5,seconds:40};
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
assert.equal(P.start(room,now),true);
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
for (const q of questions) {
  full.deck[0] = q.id;
  for (const phase of ['question','result']) {
    full.phase = phase;
    const message = JSON.parse(JSON.stringify(P.snapshot(full,full.players[0],now)));
    assert.ok(S.validState(message),q.id);
    assert.equal('key' in message,false);
    assert.equal('players' in message,false);
    assert.equal('correct' in message,phase==='result');
    assert.equal('why' in message.question,phase==='result');
    message.question.a[0] = '<img src=x>';
    assert.equal(S.validState(message),false);
  }
}
for (const level of [1,2,3]) for (const kind of ['mix','text']) for (const count of [5,10]) {
  const s = P.create({...options,level,count,kind});
  P.join(s,a.id,a,now);
  P.start(s,now);
  assert.equal(new Set(s.deck).size,count);
  for (const id of s.deck) {
    const q = questions.find(q=>q.id===id);
    assert.equal(q.level,level);
    assert.ok(cats[q.cat]);
    if (kind==='text') assert.ok(['gata','deckare','vardag','ordlek'].includes(q.cat));
    const choice = s.order.indexOf(0);
    P.answer(s,a.id,{turn:s.turn,key:a.key,pick:choice,seq:1},now);
    assert.equal(P.reveal(s,now,true),true);
    P.next(s,now);
  }
  assert.equal(s.phase,'final');
  assert.equal(s.players[0].score,count);
}
console.log('OK • samtliga frågor, facit, låsta rundor, 12 platser, tid, poäng och omspel.');

const code = P.code(), game=P.create(options);
const seen = [], errors = [], clients=[];
const host = S.host(code,game,false,{connection(){},save(){},change(){}});
const until = async predicate=>{
  for (let i=0;i<(live?200:20);i++) {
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
  assert.ok(P.start(game,Date.now()));
  host.sync();
  await until(()=>seen.every(m=>m.phase==='question'));
  const good=game.order.indexOf(0);
  x.pick(good);
  y.pick((good+1)%4);
  await until(()=>seen.every(m=>m.pick!==null));
  x.close(false);
  seen[0]=null;
  phone(a,0);
  await until(()=>seen[0]?.pick===good);
  assert.equal(game.players.length,2);
  assert.ok(P.reveal(game,Date.now(),true));
  host.sync();
  await until(()=>seen.every(m=>m.phase==='result'));
  assert.equal(seen[0].score,1);
  assert.equal(seen[1].score,0);
  assert.equal(seen[0].correct,good);
  assert.deepEqual(errors,[]);
  console.log('OK • två mobiler, återanslutning och gemensamt facit via '+(live?'Supabase Realtime.':'simulerad Broadcast.'));
} finally {
  for (const p of clients) p.close(false);
  host.close(false);
  assert.equal(sockets.size,0);
}
