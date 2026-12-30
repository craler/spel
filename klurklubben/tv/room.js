'use strict';

// En enda klocka och ett facit, båda finns hos spelledaren.
const Party = (() => {
  const maxPlayers = 12;
  const moves = ['jump','dance','wave','fart','sleep','paper','five'];
  const looks = 6*6*6; // form, färg och pynt i tv/kluris.js
  const validLook = n => Number.isInteger(n) && n>=0 && n<looks;
  const isLast = s => s.index>=0 && s.index+1===s.deck.length;
  const revealTime = 3000;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const random = n => crypto.getRandomValues(new Uint8Array(n));
  const code = () => Array.from(random(8), b => alphabet[b % alphabet.length]).join('');
  const token = () => Array.from(random(16), b => b.toString(16).padStart(2, '0')).join('');
  const validID = id => typeof id === 'string' && /^[a-f0-9]{32}$/.test(id);
  const validCode = s => /^[A-HJ-NP-Z2-9]{8}$/.test(s);
  const nickname = v => typeof v === 'string'
    ? v.normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, '').replace(/ +/g,' ').trim().slice(0,14) : '';
  const online = (p, now) => now - p.last < 24000;
  const rank = (s,p) => 1 + s.players.filter(other => other.score > p.score).length;
  const question = s => questionVersion(s.deck[s.index],s.variant);
  const status = (s,p) => {
    if(p.pick === null)return 'missed';
    const q=question(s);
    return (q.interactive?q.right(p.pick):p.pick===s.order.indexOf(0))?'right':'wrong';
  };

  function create(settings) {
    return {phase:'lobby', players:[], deck:[], order:[], history:[], index:-1, variant:0, turn:token(),
      settings, until:0, hint:false, version:0};
  }

  function join(s, id, msg, now) {
    if (!validID(id) || !validID(msg.key)) return 'Försök ansluta igen.';
    const player = s.players.find(p => p.id === id);
    if (player) {
      if (player.key !== msg.key) return 'Den platsen är upptagen.';
      player.last = now;
      return '';
    }
    if (s.phase !== 'lobby') return 'Spelet pågår. Häng med i nästa omgång!';
    if (s.players.length >= maxPlayers) return 'Rummet är fullt.';
    let name = nickname(msg.name);
    if (!name) return 'Skriv ett smeknamn med bokstäver eller siffror.';
    const taken = () => s.players.some(p => p.name.toLocaleLowerCase('sv') === name.toLocaleLowerCase('sv'));
    if (taken() && !msg.autoName) return 'Namnet är upptaget. Prova ett annat!';
    for (let i=2; taken(); i++) name=nickname(msg.name).slice(0,10)+' '+i;
    let avatar=validLook(msg.avatar)?msg.avatar:0;
    // Undvik likadana figurer vid inträde. Därefter väljer spelaren fritt.
    while (s.players.some(p=>p.avatar===avatar)) avatar=(avatar+6)%looks;
    s.players.push({id,key:msg.key,name,avatar,styleSeq:0,score:0,last:now,pick:null,seq:0});
    return '';
  }
  function dress(s,p,m,now) {
    if (s.phase!=='lobby' || m.turn!==s.turn || p.key!==m.key || !validLook(m.avatar) ||
        !Number.isSafeInteger(m.seq) || m.seq<=(p.styleSeq||0)) return false;
    p.avatar=m.avatar;
    p.styleSeq=m.seq;
    p.last=now;
    return true;
  }

  function start(s, now) {
    if (s.phase !== 'lobby' || !s.players.length || !s.players.every(p => online(p,now))) return false;
    const {level,kind,count} = s.settings;
    const pack=kind==='eyes'?Eyes.deck(level,count):ladderDeck(level,kind,count);
    if (kind==='mix') {
      // Två olika experiment i en lång blandrunda. Bevara både text och byggpussel.
      const pair=Eyes.deck(level,2,'both',true);
      for (let i=0;i<count/5;i++) {
        const inBlock=j=>Math.floor(j/5)===i;
        let n=pack.findIndex((q,j)=>inBlock(j) && selection(q,'picture'));
        if (n<0) n=pack.findIndex((q,j)=>inBlock(j) && selection(q,'read'));
        if (n>=0) pack[n]=pair[i];
      }
    }
    s.deck = pack.map(q=>q.id);
    ask(s,now);
    return true;
  }
  function ask(s, now) {
    s.phase = 'question';
    s.turn = token();
    s.index++;
    const q=freshVersion(lookup.get(s.deck[s.index]));
    s.variant=q.variant||0;
    s.order = answerOrder(q);
    s.hint = false;
    if (q.change) s.phase='study';
    s.until = now + (q.change?Eyes.duration(s.settings.seconds):s.settings.seconds*1000);
    for (const p of s.players) { p.pick = null; p.seq = 0; p.actions=[]; p.changes=0; }
  }
  function answer(s, id, msg, now) {
    if (s.phase !== 'question' || now >= s.until || msg.turn !== s.turn) return false;
    const p = s.players.find(p => p.id === id);
    const q=question(s);
    const valid=q.interactive ? typeof msg.pick==='string' && msg.pick.length<=24 && q.valid(msg.pick) :
      Number.isInteger(msg.pick)&&msg.pick>=0&&msg.pick<=3;
    if (!p || p.key !== msg.key || !valid ||
        !Number.isSafeInteger(msg.seq) || msg.seq <= p.seq) return false;
    if (msg.pick!==p.pick) {
      if (p.pick!==null) p.changes++;
      p.pick = msg.pick;
      const row={ms:Math.max(0,s.settings.seconds*1000-(s.until-now)),
        ok:status(s,p)==='right', label:q.interactive?'':String.fromCharCode(65+msg.pick)};
      // Spara första valet och de senaste ändringarna, aldrig en ström av drag.
      const actions=p.actions??=[];
      if (actions.length>=10) actions.splice(1,1);
      actions.push(row);
    }
    p.seq = msg.seq;
    p.last = now;
    return true;
  }
  function reveal(s, now, early = false) {
    if (s.phase==='study') {
      if (now<s.until) return false;
      s.phase='question';
      s.until=now+s.settings.seconds*1000;
      return true;
    }
    if (s.phase==='countdown') {
      if (now<s.until) return false;
    } else {
      if (s.phase !== 'question' || (now < s.until && !(early && s.players.every(p => p.pick !== null)))) return false;
      if (isLast(s)) {
        s.phase='countdown';
        s.until=now+revealTime;
        return true;
      }
    }
    s.phase = 'result';
    for (const p of s.players) if (status(s,p) === 'right') p.score++;
    (s.history??=[]).push({index:s.index,id:s.deck[s.index],variant:s.variant,correct:s.order.indexOf(0),
      players:s.players.map(p=>({ok:status(s,p)==='right',actions:p.actions||[],changes:p.changes||0}))});
    return true;
  }
  function next(s, now) {
    if (s.phase !== 'result') return false;
    if (s.index + 1 === s.deck.length) {
      s.phase = 'final';
      const prizes=Prizes.give(s);
      s.players.forEach((p,i)=>{p.prize=prizes[i].key;});
    }
    else ask(s,now);
    return true;
  }
  function lobby(s) {
    const players = s.players;
    for (const p of players) {
      p.score = 0; p.pick = null; p.seq = 0; p.actions=[]; p.changes=0; p.cheers=0;
      delete p.actAt; delete p.prize;
    }
    Object.assign(s, create(s.settings), {players, version:s.version});
  }

  // Skicka bara det som just den här spelaren behöver just nu.
  function snapshot(s,p,now) {
    // Ett omladdat värdfönster får inte hamna bakom det senaste svaret på mobilen.
    s.version = Math.max(s.version+1,now);
    const out = {type:'state', phase:s.phase, turn:s.turn, index:s.index, total:s.settings.count,
      seconds:s.settings.seconds, remaining:Math.max(0,s.until-now), version:s.version,
      name:p.name, avatar:p.avatar, score:p.score, pick:p.pick, seq:p.seq};
    if (s.phase==='lobby') out.styleSeq=p.styleSeq||0;
    if (s.phase==='study') out.question={id:s.deck[s.index],variant:s.variant};
    if (s.phase === 'question' || s.phase === 'result') {
      const q = question(s);
      // Bara id och variant för de lokalt ritade pusslen. Varken SVG, draghistorik
      // eller facit skickas medan deltagarna arbetar med frågan.
      out.question = q.interactive ? {id:q.id,interactive:true} :
        {id:q.id,q:q.q,diagram:q.diagram,clue:q.clue,visual:!!q.visual,
          cat:q.cat,a:s.order.map(i=>q.a[i])};
      if (q.variant) out.question.variant=q.variant;
      if (s.hint) out.question.hint = q.hint;
      if (s.phase === 'result') {
        out.correct = q.interactive ? q.example : s.order.indexOf(0);
        out.question.why = q.why;
      }
    }
    if (s.phase === 'final') { out.rank = rank(s,p); out.prize=p.prize; }
    return out;
  }

  return {code,token,validID,validCode,nickname,maxPlayers,online,rank,status,question,moves,
    looks,validLook,dress,isLast,revealTime,create,join,start,answer,reveal,next,lobby,snapshot};
})();
