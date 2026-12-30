'use strict';

// En gemensam kanal för att hitta värden, därefter en kanal per mobil.
// Koden är en inbjudan till ett sällskap som litar på varandra, ingen inloggning.
const TVSession = (() => {
  function host(code, room, demo, ui) {
    const waiting = new Map();
    const roster = () => room.players.map(p => p.id + Party.online(p,Date.now())).join();
    let online = false, previous = roster(), lost = null;
    const player = id => room.players.find(p => p.id === id);
    const wire = TVWire.connect(code, {receive,ready,status},demo);
    for (const p of room.players) wire.listen(p.id);

    function status(ok) {
      online = ok;
      const timed=['study','question','countdown'].includes(room.phase);
      if (!ok && timed && lost === null) lost = Date.now();
      if (ok && lost !== null) {
        if (timed) room.until += Date.now()-lost;
        lost = null;
      }
      ui.connection(ok);
      if (ok) { ui.save(); sync(); }
    }
    function ready(id) {
      if (id) wire.send(id,{type:'ready'});
      if (player(id)) sync(player(id));
    }
    function sync(p) {
      const now = Date.now();
      for (const item of p ? [p] : room.players) {
        if (wire.live(item.id)) wire.send(item.id, Party.snapshot(room,item,now));
      }
    }
    function receive(id,m) {
      if (!id) {
        if (m.type !== 'hello' || !Party.validID(m.id)) return;
        if (wire.live(m.id)) { ready(m.id); return; }
        if (waiting.size >= Party.maxPlayers || waiting.has(m.id)) return;
        waiting.set(m.id,Date.now());
        wire.listen(m.id);
        return;
      }
      const now = Date.now(), p = player(id);
      if (m.type === 'join') {
        const error = Party.join(room,id,m,now);
        if (error) { wire.send(id,{type:'error',error}); return; }
        waiting.delete(id);
        if (!p) ui.change('join');
        sync(player(id));
        return;
      }
      if (!p || p.key !== m.key) return;
      if (m.type === 'ping') {
        p.last = now;
        sync(p);
      } else if (m.type === 'leave') {
        if (room.phase === 'lobby') remove(id);
        else p.last = 0;
      } else if (m.type === 'answer') {
        if (Party.answer(room,id,m,now)) ui.change('answer');
        sync(p);
      } else if (m.type === 'style') {
        if (Party.dress(room,p,m,now)) ui.change('style');
        sync(p);
      } else if (m.type === 'gesture' && room.phase==='lobby' && m.turn===room.turn &&
          Party.moves.includes(m.move) && (p.actAt==null || now-p.actAt>=670)) {
        // En gest är en engångshändelse. Spela inte upp den igen vid återanslutning.
        p.actAt=p.last=now;
        p.cheers=(p.cheers||0)+1;
        ui.gesture?.(p.id,m.move);
      }
    }
    function remove(id) {
      if (room.phase !== 'lobby') return;
      wire.send(id,{type:'closed',error:'Din plats i lobbyn har tagits bort.'});
      room.players = room.players.filter(p => p.id !== id);
      waiting.delete(id);
      wire.leave(id);
      ui.change('leave');
    }
    function check() {
      const now = Date.now();
      for (const [id,t] of waiting) {
        if (now-t > 18000) { waiting.delete(id); wire.leave(id); }
      }
      if (previous !== roster()) { previous = roster(); ui.change('presence'); }
      if (online && Party.reveal(room,now)) { ui.change('reveal'); sync(); }
    }
    const timer = setInterval(check,300);
    function close(end) {
      clearInterval(timer);
      if (end) for (const p of room.players) wire.send(p.id,{type:'closed',error:'Spelledaren har avslutat rummet.'});
      wire.close();
    }
    return {remove,sync,close,check,retry:wire.open,get online(){return online;}};
  }

  function guest(code, me, demo, ui) {
    let last = Date.now(), helloAt = 0, lastPing = 0, state, pending, sequence = 0;
    let live = false, gone = false, lastSend = 0, queued;
    let outfit, styleTimer, lastStyle=0, lastAct=-Infinity;
    const wire = TVWire.connect(code,{receive, ready:hello, status(ok) {
      if (!ok) { live = false; ui.connection(false); }
    }},demo);
    wire.listen(me.id);
    function hello() {
      if (wire.live('') && wire.live(me.id)) {
        helloAt = Date.now();
        wire.send('',{type:'hello',id:me.id});
      }
    }
    function send(m) { return wire.send(me.id,{...m,key:me.key}); }
    function receive(id,m) {
      if (id !== me.id || gone) return;
      if (m.type === 'ready') {
        send({type:'join',name:me.name,avatar:me.avatar,autoName:me.autoName});
      } else if (m.type === 'error' || m.type === 'closed') {
        close(false);
        ui.error(typeof m.error === 'string' ? m.error.slice(0,120) : 'Rummet stängdes.');
      } else if (m.type === 'state' && validState(m)) {
        if (state && m.version <= state.version) return;
        const now = Date.now();
        last = now;
        if (!live) { live = true; ui.connection(true); }
        if (!lastPing) lastPing = now;
        if (state?.turn !== m.turn) sequence = 0;
        sequence = Math.max(sequence,m.seq);
        if (pending && (pending.turn !== m.turn || m.phase !== 'question' || m.seq >= pending.seq)) pending = null;
        if (outfit && (m.turn!==outfit.turn || m.phase!=='lobby' || m.styleSeq>=outfit.seq)) outfit=null;
        state = m;
        ui.state(outfit?{...m,avatar:outfit.avatar}:m,pending);
      }
    }
    function flush() {
      lastSend = Date.now();
      if (pending) send(pending);
    }
    // Omedelbar respons på mobilen. Slå ihop snabba tryck på väg till TV:n.
    function sendStyle() {
      if (!outfit || gone) return;
      lastStyle=Date.now();
      send(outfit);
    }
    function style(avatar) {
      if (state?.phase!=='lobby' || gone || !Party.validLook(avatar)) return;
      outfit={type:'style',avatar,turn:state.turn,seq:(outfit?.seq??state.styleSeq??0)+1};
      clearTimeout(styleTimer);
      const delay=130-(Date.now()-lastStyle);
      if (delay<=0) sendStyle();
      else styleTimer=setTimeout(sendStyle,delay);
      ui.state({...state,avatar},null,true);
    }
    function pick(i) {
      if (!state || state.phase !== 'question' || gone) return;
      pending = {type:'answer',turn:state.turn,pick:i,seq:++sequence};
      clearTimeout(queued);
      const delay = 140 - (Date.now()-lastSend);
      if (delay <= 0) flush();
      else queued = setTimeout(flush,delay);
      ui.state(state,pending,true);
    }
    function gesture(move) {
      if (!live || gone || state?.phase!=='lobby' || !Party.moves.includes(move) ||
          Date.now()-lastAct<810 || !send({type:'gesture',turn:state.turn,move})) return false;
      lastAct=Date.now();
      return true;
    }
    function check() {
      const now = Date.now();
      if (now-last >= 13000 && live) { live = false; ui.connection(false); }
      if (now-last >= 13000 && !state) { close(false); ui.error('Hittade inget rum. Kolla koden, internet och att lobbyn är öppen.'); return; }
      if (!live && now-helloAt > 2400) hello();
      if (live && now-lastPing > 6500) { lastPing = now; send({type:'ping'}); }
      if (pending && now-lastSend > 850) flush();
      if (outfit && now-lastStyle > 850) sendStyle();
    }
    function close(leave) {
      gone = true;
      clearTimeout(styleTimer);
      clearTimeout(queued);
      clearInterval(timer);
      if (leave) send({type:'leave'});
      wire.close();
    }
    const timer = setInterval(check,250);
    return {pick,style,gesture,close,retry:wire.open,refresh:hello,get online(){return live;}};
  }

  // Rita bara lokala, kända frågetexter och figurer, även om kanalen tar emot oväntade data.
  function validState(m) {
    if (!Party.validID(m.turn) || !['lobby','study','question','countdown','result','final'].includes(m.phase) ||
        typeof m.name !== 'string' || m.name !== Party.nickname(m.name) ||
        ![m.index,m.total,m.seconds,m.remaining,m.version,m.avatar,m.score,m.seq].every(Number.isSafeInteger) ||
        m.seconds<=0 || m.remaining<0 || !Party.validLook(m.avatar)) return false;
    if (m.phase === 'final') return Number.isInteger(m.rank) && (m.prize==null||Prizes.valid(m.prize));
    if (m.phase === 'lobby') return m.styleSeq==null || (Number.isSafeInteger(m.styleSeq) && m.styleSeq>=0);
    if (m.phase === 'countdown') return m.index+1===m.total && !m.question && m.correct===undefined;
    const q = m.question, original = questionVersion(q?.id,q?.variant);
    if (!original || (q.hint && q.hint !== original.hint)) return false;
    if (m.phase==='study') return !!original.change && m.pick===null && !q.a && !q.why && m.correct===undefined;
    if (m.phase === 'result' && q.why!==original.why) return false;
    if (original.interactive) {
      if (q.interactive!==true || (m.pick!==null && (typeof m.pick!=='string'||m.pick.length>24||!original.valid(m.pick)))) return false;
      return m.phase==='question' || m.correct===original.example;
    }
    if (q.interactive || !(m.pick===null||[0,1,2,3].includes(m.pick)) || !Array.isArray(q.a) ||
        q.a.length!==4 || new Set(q.a).size!==4 || !q.a.every(a=>original.a.includes(a)))return false;
    if (original.q!==q.q || original.cat!==q.cat || original.diagram!==q.diagram ||
        original.clue!==q.clue || !!original.visual!==q.visual) return false;
    return m.phase==='question' || (Number.isInteger(m.correct) && q.a[m.correct]===original.a[0]);
  }
  return {host,guest,validState};
})();
