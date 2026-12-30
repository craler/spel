'use strict';
// Reprisen återger val som faktiskt hann fram till värden. Ingen kamera,
// skärminspelning eller uppladdning. Bara den pågående omgångens historik används.
const Prizes=(()=>{
  const names={
    ice:'Is i magen',solo:'Oraklet',rescue:'Sista chansen',speed:'Blixten',
    expert:'Professorn',vision:'Falkögat',come:'Comebacken',streak:'Stjärnsviten',
    last:'Finalhjälten',patient:'Sköldpaddan',builder:'Uppfinnaren',writer:'Ordmästaren',
    turn:'Tänkte om',party:'Glädjespridaren',brave:'Våghalsen',team:'Lagkompisen',
    heart:'Klubbhjärtat',curious:'Upptäckaren'
  };
  const valid=k=>typeof k==='string' && Object.hasOwn(names,k);
  function medal(key) {
    const glyph={
      ice:'M25 14V36M15 19L35 31M15 31L35 19M21 16L25 20 29 16M21 34L25 30 29 34',
      solo:'M12 25Q25 9 38 25Q25 41 12 25ZM29 25a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
      rescue:'M16 20L16 28 24 28M34 31A10 10 0 1 0 16 28',
      speed:'M26 13L16 27H24L22 37 34 22H26Z',
      expert:'M12 22L25 16 38 22 25 28ZM17 25V31Q25 36 33 31V25M38 22V31',
      vision:'M14 25Q25 11 36 25Q25 39 14 25ZM29 25a4 4 0 1 1-8 0a4 4 0 1 1 8 0M25 13V16M25 34V37',
      come:'M14 32L21 23 26 28 36 17M28 17H36V25',
      patient:'M25 14V17M36 26A11 10 0 1 1 14 26A11 10 0 1 1 36 26M25 20V26L30 28',
      builder:'M25 13L36 19V31L25 37 14 31 14 19ZM14 19L25 25 36 19M25 25V37',
      writer:'M16 34L24 15 33 34M19 28H30',
      heart:'M25 35L15 25Q10 13 25 18Q40 13 35 25Z',
      team:'M25 35L15 25Q10 13 25 18Q40 13 35 25Z',
      turn:'M16 20L16 28 24 28M34 31A10 10 0 1 0 16 28'
    };
    const path=glyph[key]||'M25 13L29 21 38 22 31 28 33 37 25 32 17 37 19 28 12 22 21 21Z';
    return `<svg class="show-medal" aria-hidden="true" viewBox="0 0 50 62" fill="none" stroke="#241b46" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6">
      <path d="M13 35L5 59 15 55 21 60 26 40 31 60 36 55 46 59 37 34Z" fill="#fd7297"/>
      <circle cx="25" cy="25" r="22.5" fill="#ffb535"/>
      <circle cx="25" cy="23.6" r="20.8" fill="#ffdf4d" stroke-width="1.5"/>
      <path stroke="white" d="M10 19Q13 11 21 9M27 8L29 8"/>
      <path d="${path}"/>
    </svg>`;
  }
  const badge=key=>valid(key)?`<div class="show-badge">${medal(key)}<strong>${names[key]}</strong></div>`:'';
  const actions=r=>r.actions||[];
  const last=r=>actions(r).at(-1);
  const decimal=ms=>ms<100?'under 0,1':(ms/1000).toFixed(1).replace('.',',');
  function give(room) {
    const time=room.settings.seconds*1000;
    const history=room.history||[];
    const stats=room.players.map((p,i)=>{
      const s={ice:0,solo:0,rescue:0,speed:0,expert:0,vision:0,come:0,streak:0,
        last:0,patient:0,builder:0,writer:0,turn:0,party:p.cheers||0,brave:0,team:0,heart:0,curious:0};
      let run=0;
      for(const row of history) {
        const a=row.players[i],q=lookup.get(row.id);
        const t=last(a)?.ms;
        if(t!=null) s.brave++;
        s.turn+=a.changes||0;
        if(!a.ok){run=0;continue;}
        s.heart++;
        s.streak=Math.max(s.streak,++run);
        if(row.players.length>1&&row.players.every(x=>x.ok)) s.team++;
        if(row.players.length>1&&row.players.filter(x=>x.ok).length===1) s.solo++;
        if(row.index===room.deck.length-1) s.last++;
        if(q?.stage===2)s.expert++;
        if(q?.interactive)s.builder++;
        else if(q?.family||q?.visual)s.vision++;
        else if(q&&textCats.includes(q.cat))s.writer++;
        if(actions(a).some(x=>!x.ok))s.rescue++;
        if(t!=null){
          s.speed=Math.max(s.speed,time-t);
          if(time-t<=1000)s.ice++;
          if(time-t<=5000)s.patient++;
        }
        // Jämför lika många frågor i början och slutet.
        const n=Math.floor(room.deck.length/2);
        s.come+=row.index<n?-1:row.index>=room.deck.length-n?1:0;
      }
      return s;
    });
    const describe=(k,s)=>{
      const times=n=>n===1?'en gång':n+' gånger';
      return {
        ice:'Rätt med högst en sekund kvar '+times(s.ice)+'.',
        solo:'Ensam om rätt svar '+times(s.solo)+'.',
        rescue:'Bytte från fel till rätt '+times(s.rescue)+'.',
        speed:'Kvällens snabbaste rätta svar på '+decimal(time-s.speed)+' s.',
        expert:s.expert+' rätt på de svåraste kluringarna.',
        vision:s.vision+' rätt på bildfrågor.',
        come:s.come+' fler rätt i slutet än i början.',
        streak:s.streak+' rätt i rad!',
        last:'Klarade den stora finalen!',
        patient:'Hittade rätt under de sista fem sekunderna '+times(s.patient)+'.',
        builder:'Löste '+s.builder+' pussel.',
        writer:'Klarade '+s.writer+' textfrågor.',
        turn:'Prövade ett nytt svar '+times(s.turn)+'.',
        party:'Fick fart på vardagsrummet '+times(s.party)+'.',
        brave:'Vågade svara på '+s.brave+' av '+room.deck.length+' frågor.',
        team:'Hela gänget svarade rätt tillsammans '+times(s.team)+'.',
        heart:'Knäckte '+s.heart+' av '+room.deck.length+' kluringar.',
        curious:'Var med på kvällens kluräventyr!'
      }[k];
    };
    // Ett pris per person. Ge först ut utmärkelser med en tydlig vinnare,
    // låt delade prestationer få delade titlar om flera har samma resultat.
    const all=Object.keys(names);
    const peaks=Object.fromEntries(all.map(k=>[k,Math.max(...stats.map(s=>s[k]))]));
    const out=stats.map(()=>null);
    const choose=(i,k)=>{out[i]={key:k,why:describe(k,stats[i])};};
    const earns=(s,k)=>s[k]>=(k==='streak'?2:1) && (k!=='speed'||room.players.length>1);
    for(const k of all.slice(0,all.indexOf('brave'))) {
      const winners=stats.map((s,i)=>s[k]===peaks[k]&&earns(s,k)?i:-1).filter(i=>i>=0);
      if(winners.length===1 && !out[winners[0]]) choose(winners[0],k);
    }
    for (const [i,s] of stats.entries()) if (!out[i]) {
      const candidates=all.filter(k=>earns(s,k)&&(s[k]===peaks[k]||k!=='speed'));
      const k=candidates.find(key=>!out.some(x=>x?.key===key))||candidates[0]||'curious';
      choose(i,k);
    }
    return out;
  }

  // Ett minne per fråga, högst tre scener och högst en av varje sort.
  function moments(room) {
    const total=room.settings.seconds*1000, list=[];
    for(const row of room.history) {
      const rows=row.players, correct=rows.filter(r=>r.ok).length;
      const add=(type,weight,i,title,story)=>list.push({type,weight,i,title,story,row});
      const plural=rows.length>1;
      if (plural && correct===rows.length) add('all',7,-1,'Alla satte den!','Hela gänget prickade rätt på samma fråga.');
      for (const [i,r] of rows.entries()) {
        if(!r.ok||!last(r))continue;
        const t=last(r).ms;
        if (total-t<=1000) add('late',12+t/total,i,'I sista sekunden!',decimal(total-t)+' s kvar när rätt svar kom in.');
        if (actions(r).some(x=>!x.ok))add('changed',10+t/total,i,'Vänta, jag byter!','En ny tanke. Ett nytt svar. Och en poäng!');
        if (plural&&correct===1) add('alone',9,i,'Ensam om rätt svar','Bara en av er såg lösningen.');
        if (t<=total*.3) add('quick',6-t/total,i,'Snabbtänkt!',decimal(t)+' s till rätt svar.');
        if(row.index===room.deck.length-1) add('last',5,i,'Finalpoängen!','Ett sista rätt innan kvällens poäng räknades ihop.');
      }
      if (!correct) add('trick',3,-1,'Kvällens luring','Den här lurade hela gänget. Hade ni tagit den nu?');
      else add('solve',2,rows.findIndex(r=>r.ok),'Där satt den!',correct+' av '+rows.length+' hittade rätt.');
    }
    const selected=[];
    const sorted=list.sort((a,b)=>b.weight-a.weight);
    for(const requireNew of [true,false]){
      for (const clip of sorted) {
        if (selected.length===3) break;
        if(selected.some(c=>c.row===clip.row || c.type===clip.type ||
          (requireNew && clip.i!==-1 && c.i===clip.i))) continue;
        selected.push(clip);
      }
    }
    return selected.sort((a,b)=>a.row.index-b.row.index);
  }
  function clipHTML(c,room) {
    const q=questionVersion(c.row.id,c.row.variant);
    const group=c.i===-1;
    const featured=group?room.players:[room.players[c.i]];
    const visual=q.interactive?Workshop.board(q,q.example,'solution'):
      q.diagram?board(q.diagram.replace('?',q.a[0]),q.variant):displayPuzzle(q,true);
    const letter=rowLetter(c.row);
    const answer=q.interactive?'':`<div class="reel-right">${ico('check')}${letter?letter+' · ':''}${answerContent(q,0)}</div>`;
    const people=featured.map((p,j)=>{
      const row=c.row.players[group?j:c.i];
      const lastChoice=last(row),prev=actions(row).filter(x=>!x.ok).at(-1);
      const flip=row.ok && prev;
      const change=flip ? `<span class="reel-old">${prev.label||'?'}</span>`:'';
      const tag=lastChoice?.label|| (row.ok?'✓':lastChoice?'?':'–');
      const delay=group?(lastChoice?.ms||0)/(room.settings.seconds*1000)*1.6:.8;
      return `<div class="reel-star" style="--wait:${delay.toFixed(2)}s">
        <div class="reel-face">${Kluris.face(p.avatar)}${change}<span class="reel-now${row.ok?' good':''}">${tag}</span></div>
        <strong>${esc(p.name)}</strong>
      </div>`;
    }).join('');
    return `<section class="reel-scene">
      <div class="reel-shot">
        <b>${c.row.index+1===room.deck.length?'Stora finalen':'Fråga '+(c.row.index+1)}</b>
        <div class="reel-q">${esc(q.q)}</div>
        ${visual?`<div class="reel-art">${visual}</div>`:''}${answer}
      </div>
      <div class="reel-tale">
        <h3>${esc(c.title)}</h3>
        <div class="reel-stars ${featured.length>4?'many':''}">${people}</div>
        <p>${esc(c.story)}</p>
      </div>
    </section>`;
  }

  function rowLetter(row) {
    return Number.isInteger(row.correct) && row.correct>=0?'ABCD'[row.correct]:'';
  }
  function awards(room){
    const prizes=give(room);
    // Flera på scenen samtidigt i stora sällskap så att ingen får vänta länge.
    const perPage=room.players.length<=4?1:room.players.length<=8?2:3;
    const slides=[];
    for (let i=0;i<room.players.length;i+=perPage) {
      const cards=room.players.slice(i,i+perPage).map((p,j)=>{
        const prize=prizes[i+j];
        return `<div class="show-laureate" style="--delay:${j*.17}s">
          <div class="show-portrait">${Kluris.face(p.avatar)}${medal(prize.key)}</div>
          <div class="show-name">${esc(p.name)}</div>
          <h3>${names[prize.key]}</h3><p>${esc(prize.why)}</p>
        </div>`;
      }).join('');
      slides.push(`<section class="show-winners">${cards}</section>`);
    }
    return slides;
  }
  let show;
  const get=sel=>dialog.querySelector(sel);
  function reset() {
    clearTimeout(show?.timer);
    show=null;
    dialog.classList.remove('show-dialog');
  }
  function run(playing) {
    const s=show;
    clearTimeout(s.timer);
    s.playing=playing;
    get('[data-reel="play"]').innerHTML=playing?'Ⅱ Pausa':s.done?ico('redo')+'Spela igen':ico('play')+'Fortsätt';
    if(playing) {
      s.start=Date.now();
      s.timer=setTimeout(()=>{
        if(s!==show || !dialog.open)return;
        if(s.idx+1<s.slides.length) slide(s.idx+1,true);
        else {s.done=true;run(false);}
      },s.left);
    }
  }
  function slide(i,play=false) {
    const s=show;
    if(!s?.slides[i])return;
    s.idx=i;
    s.done=!play && i===s.slides.length-1;
    s.left=s.ceremony?4700:6600;
    get('.show-screen').classList.remove('show-still');
    get('.show-screen').innerHTML=s.slides[i];
    get('.show-position').textContent=(i+1)+' av '+s.slides.length;
    get('[data-reel="prev"]').disabled=!i;
    get('[data-reel="next"]').disabled=i===s.slides.length-1;
    if(s.ceremony){ fx('yes'); celebrate(get('.show-portrait'),24); }
    else fx('reveal');
    run(play);
  }
  function toggle() {
    if(show.done) {slide(0,true);return;}
    if(show.playing)show.left=Math.max(150,show.left-(Date.now()-show.start));
    get('.show-screen').classList.toggle('show-still',show.playing);
    run(!show.playing);
  }
  function open(room,kind) {
    reset();
    const ceremony=kind==='awards';
    const slides=ceremony?awards(room):moments(room).map(c=>clipHTML(c,room));
    if(!slides.length)return;
    show={room,slides,ceremony};
    dialog.classList.add('show-dialog');
    modal(ceremony?'Prisutdelning':'Kvällens repris',`
      <div class="show-position"></div>
      <div class="show-screen" aria-live="polite"></div>
      <div class="show-tools">
        <button class="light-btn" data-reel="prev" aria-label="Föregående">${ico('play')}</button>
        <button class="action" data-reel="play"></button>
        <button class="light-btn" data-reel="next" aria-label="Nästa">${ico('play')}</button>
      </div>
      <div class="show-nav"><button data-reel="swap">${ceremony?'Kvällens repris':'Prisutdelning'} →</button>
        <button data-do="close">Till resultatet</button></div>`,'');
    slide(0,!matchMedia('(prefers-reduced-motion:reduce)').matches);
    get('[data-reel="play"]').focus({preventScroll:true});
  }
  dialog.addEventListener('close',()=>{if(!dialog.open&&show)reset();});
  dialog.addEventListener('click',e=>{
    const action=e.target.closest('button[data-reel]')?.dataset.reel;
    if (!show||!action)return;
    if (action==='swap')open(show.room,show.ceremony?'highlights':'awards');
    else if(action==='play')toggle();
    else slide(show.idx+(action==='next'?1:-1));
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && show?.playing && dialog.open) toggle();
  });
  document.addEventListener('keydown',e=>{
    if(!show||!dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    if (['ArrowLeft','ArrowRight',' '].includes(e.key)) {
      e.preventDefault();
      if(e.key===' ') toggle();
      else slide(show.idx+(e.key==='ArrowRight'?1:-1));
    }
  });
  return {give,valid,badge,open,moments};
})();
