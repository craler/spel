'use strict';
(() => {
  const {face,forms:labels}=Kluris;
  const letters = 'ABCD';
  const base = location.href.split(/[?#]/)[0];
  const initial = location.hash.slice(1);
  const demo = ['demo-tv','demo-a','demo-b'].includes(initial) && parent !== window;
  const localOnly = !/^https?:$/.test(location.protocol) || /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname);
  const storage = {
    read(k) { try { return JSON.parse(sessionStorage.getItem('kk-tv-'+k)); } catch { return null; } },
    write(k,v) { try { sessionStorage.setItem('kk-tv-'+k,JSON.stringify(v)); } catch {} },
    clear(k) { try { sessionStorage.removeItem('kk-tv-'+k); } catch {} }
  };
  let room, me, code = '', link, session, clock, awake, role, online = false;
  let editing, sentBuild, countdown='';
  let latest, guestUntil = 0, avatar = 0, lastScreen = '', qrMarkup = '', startAt = 0;
  const codeText = () => code.slice(0,4)+' '+code.slice(4);
  const clockControl = () => `<button type="button" class="round kk-clock" data-tv-act="clock"
    aria-label="Klockljud" title="Klockljud" aria-pressed="${data.clock!==false}">
    <svg class="ui" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.3">
      <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/><path class="kk-slash" d="M3 3l18 18"/></svg></button>`;
  const tvImage = '<img class="tv-art" src="tv/tv.svg" alt="">';
  const expand = '<svg class="ui" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>';
  const sound = () => `<button type="button" class="round" data-do="sound" id="sound" aria-label="Ljud" aria-pressed="${data.sound}">${ico(data.sound?'sound':'mute')}</button>`;
  const fullscreen = () => document.fullscreenEnabled && !demo ? `<button class="round" data-tv-act="full" aria-label="Växla helskärm" title="Helskärm">${expand}</button>` : '';
  const home = '<a class="exit" href="index.html">← Klurklubben</a>';
  const header = (label,controls = '',left = home) => `<header class="tv-head">${left}<strong>${label}</strong><div>${controls}</div></header>`;
  const exit = () => demo ? '<span class="tv-badge">Övning</span>' :
    `<button class="exit" data-tv-act="exit">${ico('cross')}${role === 'host' ? 'Avsluta' : 'Lämna'}</button>`;
  const warning = '<div id="connect" role="status" hidden></div>';
  function mount(html,kind,focus = true) {
    document.body.dataset.view = kind;
    root.innerHTML = html;
    if (focus) {
      window.scrollTo(0,0);
      const h = root.querySelector('h1');
      if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); }
    }
    fit();
  }

  // På en TV ska även långa textgåtor få plats ovanför svaren.
  function fit() {
    const stage = $('#tv-stage');
    if (!stage) return;
    stage.style.transform = '';
    stage.parentElement.style.height = '';
    if (window.innerWidth < 760 || window.innerWidth < window.innerHeight) return;
    const bottom = $('#tv-music')?.getBoundingClientRect().top || window.innerHeight;
    const available = bottom - stage.parentElement.getBoundingClientRect().top - 18;
    const scale = Math.min(1,Math.max(.55,available/stage.offsetHeight));
    if (scale < 1) {
      stage.style.transform = `scale(${scale})`;
      stage.parentElement.style.height = Math.ceil(stage.offsetHeight * scale)+'px';
    }
  }
  window.addEventListener('resize',fit);
  document.fonts?.ready.then(fit);
  async function wake() {
    if (!navigator.wakeLock || document.hidden || awake || !session || demo) return;
    try {
      awake = await navigator.wakeLock.request('screen');
      awake.addEventListener('release', () => { awake = null; });
    } catch {}
  }
  function hash(value) {
    if (demo) return;
    try { history.replaceState(null,'','#'+value); } catch { location.hash = value; }
  }
  function intro(message = '') {
    role = 'intro';
    mount(header('Klurklubben',sound()+fullscreen())+`
      <main class="tv-intro enter">
        <h1>TV-kväll</h1>
        <p>${allQuestions.length} kluringar för 1–12 spelare. Lös gåtor, avslöja synvillor och bygg pussel på mobilen!</p>
        ${message?`<p class="tv-alert">${esc(message)}</p>`:''}
        <div class="tv-pair">
          <section class="panel tv-create">
            ${tvImage}
            <h2>Jag är spelledare</h2>
            <p>Spegla datorns skärm till TV:n med AirPlay, Cast eller HDMI. Visa sedan koden för gänget.</p>
            <button class="action" data-tv-act="create">${ico('play')}Skapa spelrum</button>
          </section>
          <form id="tv-code" class="panel tv-form">
            <h2>Jag vill spela</h2>
            <p>Skanna QR-koden på TV:n med mobilkameran eller skriv in rumskoden.</p>
            <label for="tv-entry">Rumskod</label>
            <input id="tv-entry" placeholder="ABCD 2345" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="10" required>
            <button class="action">Gå med ${ico('play')}</button>
            <span class="tv-error" role="alert"></span>
          </form>
        </div>
        <div class="tv-links">
          <a class="tv-try" href="tv.html?prova#test">Prova med två låtsasmobiler →</a>
          <a class="tv-try" href="index.html#ogon">Lita inte på dina ögon →</a>
          <a class="tv-try" href="index.html#pussel">Pussla själv utan klocka →</a>
        </div>
      </main>`,'intro');
  }
  function joinScreen(input, error = '', chosen = '') {
    document.body.classList.remove('kk-finale');
    code = input;
    hash(code);
    role = 'join';
    if (!chosen) avatar = 7*Math.floor(Math.random()*labels.length);
    mount(header('TV-kväll','',demo?'<span></span>':'<a class="exit" href="tv.html">← Tillbaka</a>')+`
      <form class="panel tv-form enter" id="tv-join">
        <p class="tv-code-small">Rum ${codeText()}</p>
        <h1>Vem är du?</h1>
        <p>Välj en Kluris. Du kan byta färg och pynt i lobbyn.</p>
        ${Kluris.options(avatar,0,true)}
        <label for="tv-name">Smeknamn</label>
        <input id="tv-name" maxlength="14" placeholder="${labels[avatar%6]}" value="${esc(chosen)}" autocomplete="off">
        <button class="action">In i lobbyn ${ico('play')}</button>
        <span class="tv-error" role="alert">${esc(error)}</span>
      </form>`,'join');
  }
  function connect(ok) {
    online = ok;
    if (!ok && !startAt) startAt = Date.now();
    if (ok) startAt = 0;
    const line = $('#connect');
    if (line) {
      line.hidden = ok;
      line.innerHTML = ok ? '' : `${role==='host'&&['study','question'].includes(room.phase)?'Paus. ':''}Återansluter … <button data-tv-act="retry">Försök nu</button>`;
    }
    if (role === 'host') {
      if ($('#tv-start')) updateLobby();
      if ($('#tv-next')) $('#tv-next').disabled = !ok;
      updateCount();
    }
    fit();
  }
  function saveRoom() { if (!demo) storage.write('host',{code,room,at:Date.now()}); }
  function host(resume) {
    role = 'host';
    code = resume?.code || (demo ? 'TEST2345' : Party.code());
    room = resume?.room || Party.create({level:data.level,kind:data.kind,count:demo?5:10,seconds:40});
    if (demo && new URL(location.href).searchParams.has('ogon')) {
      room.settings.kind='eyes';
      room.settings.seconds=5;
    }
    hash('vard');
    link = base+'?v=6#'+code;
    if (!demo && !localOnly) {
      const qr = qrcode(0,'M');
      qr.addData(link);
      qr.make();
      qrMarkup = qr.createSvgTag({cellSize:6,margin:24,scalable:true,alt:'Skanna för att gå med i spelrummet'});
    }
    saveRoom();
    startAt = Date.now();
    let lastEffect=-Infinity;
    session = TVSession.host(code,room,demo,{connection:connect,save:saveRoom,gesture(id,move){
      Sofa.act(id,move);
      saveRoom();
      if (Date.now()-lastEffect>=420 && move!=='dance') { fx('sofa-'+move); lastEffect=Date.now(); }
    },change(action){
      if (action === 'join') fx('join');
      if (action === 'reveal') { showHost(); return; }
      if (room.phase === 'lobby') updateLobby(action);
      if (room.phase === 'question') updateCount();
      if (action !== 'presence') saveRoom();
    }});
    showHost();
    clock = setInterval(tick,120);
    wake();
  }
  function settings(field,title,choices) {
    return `<div class="tv-option"><span>${title}</span><div role="group" aria-label="${title}">
      ${choices.map(([val,label])=>`<button data-tv-act="option" data-field="${field}" data-value="${val}" aria-pressed="${val===room.settings[field]}">${val==='eyes'?Eyes.mark:''}${label}</button>`).join('')}
      </div></div>`;
  }
  function lobby() {
    const time = demo ? [5,25,40,60] : [25,40,60];
    const qr = demo ?
      `${tvImage}<h2>Övningsrum</h2><p>Prova båda mobilerna. Välj 5 sekunder om du vill testa en snabb runda.</p>` :
      qrMarkup ? `<h2>Skanna för att spela</h2><div class="tv-qr">${qrMarkup}</div><span>eller ange rumskoden</span>
      <b class="tv-code-big">${codeText()}</b><button class="light-btn" data-tv-act="copy">Kopiera inbjudan</button>` :
      `${tvImage}<h2>Lokal förhandsvisning</h2><p>Öppna TV-kväll på en webbadress som mobilerna når för att få en QR-kod. Du kan prova anslutningen i en ny flik här på datorn.</p><b class="tv-code-big">${codeText()}</b><a href="${esc(link)}" class="light-btn" target="_blank" rel="noopener">Öppna provmobil</a>`;
    return `<div class="tv-lobby enter">
      <section class="tv-invite panel">${qr}</section>
      <section class="tv-room panel">
        <div class="tv-section"><h1>Lobbyn</h1><b class="tv-badge" id="tv-number"></b></div>
        <div id="tv-players" aria-live="polite"></div>
        <div class="tv-settings">
          ${settings('level','Nivå',ages.slice(1).map((a,i)=>[i+1,a]))}
          ${settings('kind','Kluringar',[...Object.entries(modes),['eyes',Eyes.title]])}
          ${settings('count','Frågor',[[5,'5 st'],[10,'10 st']])}
          ${settings('seconds','Svarstid',time.map(t=>[t,t+' s']))}
        </div>
        <p id="tv-kind-tip"></p><p id="tv-help"></p>
        <button class="action" id="tv-start" data-tv-act="start" disabled>${ico('play')}Starta spelet</button>
      </section>
    </div>`;
  }
  function updateLobby(action) {
    if (!$('#tv-players')) return;
    const n = room.players.length;
    const lost = room.players.some(p=>!Party.online(p,Date.now()));
    $('#tv-kind-tip').textContent = ({
      mix:'Gåtor, synvillor, bildfrågor och pussel på mobilen.',
      eyes:'Varva optiska illusioner med att hitta ändringar i bilder.',
      text:'Gåtor, ordlekar, tankevurpor och minimysterier.',
      picture:'Leta detaljer, vik papper i tanken och räkna klossar.',
      build:'Dra stjärnvägar, vrid rör, tänd lampor och bygg ord på mobilen.'
    })[room.settings.kind];
    $('#tv-number').textContent = n+' / '+Party.maxPlayers;
    const players=$('#tv-players');
    if (action==='style') {
      // Låt bara den figur som byttes hoppa till. Låt fokus och QR-koden vara kvar.
      for (const p of room.players) {
        const chip=players.querySelector(`[data-value="${p.id}"]`);
        if (chip && Number(chip.dataset.look)!==p.avatar) {
          chip.dataset.look=p.avatar;
          chip.querySelector('.tv-face').outerHTML=face(p.avatar);
        }
      }
      return;
    }
    players.dataset.size=n<=4?'large':n<=8?'mid':'small';
    // En nätverkskontroll efter ett inträde ska inte avbryta ett pågående bus.
    const roster=room.players.map(p=>p.id+(Party.online(p,Date.now())?'':'!')).join(',');
    if (!players.firstElementChild || players.dataset.roster!==roster) {
      players.dataset.roster=roster;
      players.innerHTML=Sofa.room(room.players);
    }
    $('#tv-help').textContent = !online ? 'Ansluter till spelrummet …' : lost ?
      'Någon är offline. Vänta eller tryck på namnet för att ta bort spelaren.' :
      !n ? 'Väntar på första spelaren …' : 'Alla får en poäng per rätt. Ingen åker ut!';
    $('#tv-start').disabled = !n || lost || !online;
    fit();
  }
  function showHost() {
    SoundFX.stopClock();
    if (dialog.open) dialog.close();
    const counts = Party.isLast(room) ? 'Den stora finalen' : `Fråga ${room.index+1} av ${room.deck.length}`;
    const heading = room.phase === 'lobby' ? 'TV-kväll' : room.phase === 'final' ? 'Klurklubben' : counts;
    const view = room.phase === 'lobby' ? lobby() : room.phase==='study' ? Eyes.study(currentQuestion()) : room.phase === 'question' ? hostQuestion() :
      room.phase === 'countdown' ? suspense(true) : room.phase === 'result' ? hostResult() : finalScreen();
    const waiting = room.phase === 'lobby';
    if (!waiting) LobbyMusic.leave(true);
    document.body.classList.toggle('kk-finale',Party.isLast(room));
    mount(header(heading,(room.phase==='question'||waiting?clockControl():'')+sound()+fullscreen(),exit())+warning+`<main class="tv-shell"><div id="tv-stage">${view}</div></main>`+
      (waiting ? LobbyMusic.controls : ''),'host');
    if (waiting) { LobbyMusic.enter(Sofa.music); updateLobby(); }
    if (room.phase==='study') tick();
    if (room.phase === 'question') { updateCount(); tick(); }
    if (room.phase === 'countdown') tick();
    if (room.phase === 'final') { celebrate($('#tv-award'),44); fx('win'); }
    if (room.phase === 'result') {
      const right = room.players.filter(p=>Party.status(room,p)==='right').length;
      fx(Party.isLast(room)?'unveil':right?'yes':'reveal');
      if (right) celebrate($('#tv-correct'),18);
    }
    if (!online) connect(false);
    saveRoom();
  }
  function timer() {
    return '<div class="tv-meter"><div class="tv-track"><i></i></div><b id="tv-seconds" role="timer"></b></div>';
  }
  function suspense(host) {
    return `<section class="kk-suspense enter">
      <h1>Svaren är låsta!</h1>
      <div class="kk-count" role="timer"><b id="kk-beat"></b></div>
      ${host?`<div class="kk-lineup">${room.players.map(p=>face(p.avatar)).join('')}</div>`:'<p>Titta på TV:n …</p>'}
    </section>`;
  }
  function tick() {
    const seconds = $('#tv-seconds');
    if (role === 'host' && !online && Date.now()-startAt > 10000 && $('#tv-help')) {
      const help = 'Ingen kontakt med spelservern. Kontrollera internet eller prova övningsrummet.';
      if ($('#tv-help').textContent !== help) $('#tv-help').textContent = help;
    }
    const beat=$('#kk-beat');
    if (!seconds && !beat && !$('.eye-count')) return;
    if (role === 'host' && !online) return;
    const left = Math.max(0,(role==='host'?room.until:guestUntil)-Date.now());
    if ($('.eye-count')) { Eyes.watch(left); return; }
    if (beat) {
      const count=String(Math.max(1,Math.ceil(left/1000)));
      if (beat.textContent!==count) {
        beat.textContent=count;
        if (role==='host'&&left>0) fx('drum');
        if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
          beat.animate?.([{transform:'scale(1.38)',opacity:.3},{transform:'scale(.93)',offset:.6},{transform:'scale(1)'}],{duration:420,easing:'ease-out'});
      }
      return;
    }
    const full = role==='host'?room.settings.seconds:latest.seconds;
    const warningAt=full>=60?10:5;
    const n=Math.ceil(left/1000);
    const time = Math.ceil(left/1000)+' s';
    if (seconds.textContent !== time) {
      seconds.textContent = time;
      if (role==='host'&&left>0&&n<full && countdown!==room.turn+time) {
        countdown=room.turn+time;
        if (data.clock!==false) {
          if (Party.isLast(room)) fx('pulse');
          fx(n===1?'last':n<=warningAt?'hurry':n%2?'softTick':'softTock');
        }
      }
      seconds.parentElement.classList.toggle('tv-last',n<=warningAt);
    }
    $('.tv-track i').style.transform = `scaleX(${Math.min(1,left/(full*1000))})`;
    if (role === 'guest' && left === 0) {
      for (const b of root.querySelectorAll('.tv-choice,[data-build]')) b.disabled = true;
      $('#tv-ack').textContent = 'Tiden är ute! Väntar på facit …';
    }
  }
  function choices(q,order,interactive = false) {
    const stack = !q.visual && q.a.some(v=>hasLongWord(v)||v.length>13);
    const tag = interactive ? 'button' : 'div';
    return `<div class="tv-choices ${stack?'tv-stack':''}">
      ${order.map((v,i)=>`<${tag} class="tv-choice" ${interactive?`data-tv-act="pick" data-value="${i}" aria-pressed="false"`:''}>
        <b>${letters[i]}</b><span>${answerContent(q,v)}</span></${tag}>`).join('')}
    </div>`;
  }
  function puzzle(q) {
    const local=questionVersion(q.id,q.variant);
    const board=role==='guest'&&local?.change?Eyes.touch(local,q.a):displayPuzzle(q);
    return `<div class="tv-puzzle"><h1 class="${q.q.length>130?'tv-long':q.q.length>70?'tv-mid':''}">${esc(q.q)}</h1>${board}</div>`;
  }
  function tip(q) { return `<p class="tv-tip">${ico('bulb')}${esc(q.hint)}</p>`; }
  const currentQuestion = () => Party.question(room);
  function hostQuestion() {
    const q = currentQuestion();
    return `<section class="panel tv-question enter ${q.interactive?'is-build':q.optics||q.change?'is-eyes':''}">
      <div class="tv-section"><b class="tv-badge">${q.title||cats[q.cat]}</b>${timer()}</div>
      ${q.interactive?`<div class="tv-challenge">
        <div class="tv-task"><h1>${esc(q.q)}</h1>
          <p>${esc(q.guide)}</p>
          <div class="tv-send-note">${ico('play')}Lös på mobilen och tryck på Skicka svar.</div>
        </div>
        ${Workshop.board(q)}
      </div>`:puzzle(q)+choices(q,room.order)}
      <div class="tv-section tv-tools">
        <b id="tv-answered" aria-live="polite"></b>
        ${room.hint ? tip(q) : `<button class="light-btn" data-tv-act="hint">${ico('bulb')}Ledtråd till alla</button>`}
        <button class="action" data-tv-act="reveal" id="tv-early" hidden>${Party.isLast(room)?'Lås svaren':'Visa facit'}</button>
      </div>
    </section>`;
  }
  function updateCount() {
    if (!$('#tv-answered')) return;
    const n = room.players.filter(p=>p.pick!==null).length;
    $('#tv-answered').textContent = `${n} av ${room.players.length} har svarat`;
    $('#tv-early').hidden = n !== room.players.length || !online;
    fit();
  }
  function buildSolution(q,pick) {
    return `<div class="tv-solution">${showBuild(q,pick,pick!=null && q.right(pick))}
      <h2>Så kan du tänka</h2><p>${esc(q.why)}</p></div>`;
  }
  function correct(q,i,v) {
    const solved = q.diagram ? board(q.diagram.replace('?',q.a[v]),q.variant) : scene(q,true)||clue(q.clue);
    return `<div class="tv-solution">
      <div id="tv-correct"><b>${letters[i]}</b>${answerContent(q,v)} ${ico('check')}</div>
      ${solved}
      <h2>Så kan du tänka</h2><p>${esc(q.why)}</p>
    </div>`;
  }
  function hostResult() {
    const q = currentQuestion(), last = room.index+1===room.deck.length;
    const n = room.players.filter(p=>Party.status(room,p)==='right').length;
    const grades = {right:'Rätt! +1',wrong:'Fel svar',missed:'Inget svar'};
    return `<div class="tv-results enter">
      <section class="panel tv-explain"><h1>${esc(q.q)}</h1>${q.interactive?buildSolution(q,null):correct(q,room.order.indexOf(0),0)}
        <div class="kk-result-actions">${Walk.button('tv')}
        ${q.interactive||q.change||q.optics?'':`<button class="light-btn" data-tv-act="bonus">${ico('bulb')}Exempel ur Klurskolan</button>`}</div>
      </section>
      <section class="panel tv-list">
        <h2>${n===room.players.length?'Alla hade rätt!':n ? `${n} av ${room.players.length} hade rätt` : 'Den var knepig!'}</h2>
        <div class="tv-rows">${room.players.map(p=>{
          const grade = Party.status(room,p);
          const pick=last && !q.interactive && p.pick!==null ? letters[p.pick]+' · ' : '';
          return `<div class="tv-row tv-${grade}">${face(p.avatar)}<span>${esc(p.name)}</span><b>${pick}${grades[grade]}</b></div>`;
        }).join('')}</div>
        <button id="tv-next" class="action" data-tv-act="next">${last?'Visa slutresultat':room.index===room.deck.length-2?'Till stora finalen':'Nästa kluring'}${ico(last?'award':'play')}</button>
      </section>
    </div>`;
  }
  function extraExample(step = 0) {
    const cat = currentQuestion().cat;
    const advancedMode = room.settings.level === 3;
    const item = advancedMode ? advanced[cat] : lessons[cat];
    const pictures = {monster:'T S C S C T C T ?',rum:'a0 a2 a4 ?'};
    const example = advancedMode ? item.board : pictures[cat];
    const solution = advancedMode ? item.reveal : {monster:'S',rum:'a6'}[cat];
    const done = step === item.steps.length;
    const illustration = example ? board(done && solution ? example.replace('?',solution) : example) : clue(item.example);
    modal('Klurskolan · '+cats[cat],
      `<div class="tv-bonus">
        <p><b>${esc(item.intro)}</b></p>${illustration}
        <ol>${item.steps.slice(0,step).map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
        ${done?'':`<button class="action" data-tv-act="bonus" data-value="${step+1}">Visa steg ${step+1}</button>`}
      </div>`,'Tillbaka till facit');
    dialog.querySelector('.tv-bonus .action')?.focus({preventScroll:true});
  }
  function finalScreen() {
    const sorted = [...room.players].sort((a,b)=>b.score-a.score);
    const winners = sorted.filter(p=>p.score===sorted[0].score);
    const title = !sorted[0].score ? 'Bra kämpat!' : sorted.length===1 ? 'Snyggt klurat!' :
      winners.length===1 ? 'Seger för '+esc(winners[0].name)+'!' : 'Delad förstaplats!';
    return `<section class="panel tv-final enter">
      <div id="tv-award">${winners.length<=4&&sorted[0].score?winners.map(p=>face(p.avatar)).join(''):star}</div>
      <h1>${title}</h1>
      <p>${room.deck.length} kluringar avklarade. En poäng per rätt!</p>
      <div class="tv-rows">${sorted.map(p=>`<div class="tv-row ${p.score===sorted[0].score?'tv-winner':''}">
        <strong>${Party.rank(room,p)}</strong>${face(p.avatar)}<span>${esc(p.name)}</span><b>${p.score} p</b>
      </div>`).join('')}</div>
      <div class="show-actions">
        ${room.history?.length?`<button class="action" data-tv-act="highlights">${ico('play')}Kvällens repris</button>
        <button class="action" data-tv-act="awards">${ico('award')}Prisutdelning</button>`:''}
        <button class="light-btn" data-tv-act="again">${ico('redo')}Tillbaka till lobbyn</button>
      </div>
    </section>`;
  }
  function guest(info) {
    role = 'guest';
    me = info;
    latest = null;
    lastScreen = '';
    if (!demo) storage.write('guest-'+code,me);
    mount(header('TV-kväll','',exit())+`<main class="panel tv-wait enter">
      ${tvImage}<h1>Knackar på …</h1><p>Letar efter rum ${codeText()}</p></main>`,'guest');
    session = TVSession.guest(code,me,demo,{connection:connect,state:showGuest,error(error){
      stop(false);
      joinScreen(code,error,me.name);
    }});
    clock = setInterval(tick,120);
    wake();
  }
  function showGuest(m,waiting,justPicked = false) {
    const newLook = m.avatar!==latest?.avatar;
    if (m.turn!==latest?.turn) {
      editing=m.question?.interactive ? Workshop.editor(questionVersion(m.question.id,m.question.variant),m.pick) : null;
      sentBuild=m.pick;
    }
    latest = m;
    if (newLook || me.name!==m.name) {
      me.avatar=m.avatar;
      me.name=m.name;
      if (!demo) storage.write('guest-'+code,me);
    }
    if (!justPicked) guestUntil = Date.now()+m.remaining;
    const screen = [m.turn,m.phase,!!m.question?.hint].join('-');
    const changed = screen !== lastScreen;
    if (changed) {
      const firstInPhase = !lastScreen.startsWith(m.turn+'-'+m.phase);
      lastScreen = screen;
      const last=m.index>=0 && m.index+1===m.total;
      document.body.classList.toggle('kk-finale',last);
      const title = m.phase==='lobby' ? 'Lobbyn' : m.phase==='final' ? 'Resultat' : last?'Stora finalen':`${m.index+1} av ${m.total}`;
      const name = `<b class="tv-who">${face(m.avatar)}${esc(m.name)}</b>`;
      const q = m.question, local=questionVersion(q?.id,q?.variant);
      let body;
      if (m.phase === 'lobby') {
        body = Kluris.editor(m.avatar,m.name);
      } else if (m.phase === 'study') {
        body = Eyes.study(local);
      } else if (m.phase === 'countdown') {
        body = suspense(false);
      } else if (m.phase === 'question') {
        const content=q.interactive ?
          `<h1>${esc(local.q)}</h1>${Workshop.form(local,editing,waiting?.pick??m.pick)}` :
          (local.family?puzzle(q):'')+choices(q,[0,1,2,3],true);
        body = `<section class="tv-handset ${q.interactive?'tv-building':local.family?'tv-illustrated':''}">
          ${timer()}
          <section class="panel tv-mobile-pad">
            ${content}
            <p id="tv-ack" role="status"></p>
          </section>
          ${q.hint?tip(q):''}
          ${local.family?'':`<details class="panel tv-read"><summary>Läs frågan här</summary>${puzzle(q)}</details>`}
          <div class="tv-foot">${name}<b>${m.score} p</b></div>
        </section>`;
      } else if (m.phase === 'result') {
        const right = q.interactive ? m.pick!==null&&local.right(m.pick) : m.pick===m.correct;
        const feedback = right ? 'Rätt! +1 poäng' : m.pick===null ? 'Tiden tog slut!' : q.interactive?'Inte riktigt!':`Du valde ${letters[m.pick]}`;
        body = `<section class="panel tv-myresult enter">
          <h1>${feedback}</h1>${q.interactive?buildSolution(local,m.pick):correct(q,m.correct,m.correct)}
          <div class="tv-foot">${name}<b>${m.score} p</b></div>
        </section>`;
      } else {
        body = `<section class="panel tv-wait enter">${star}<h1>${m.rank===1 && m.score?'I topp!':'Bra kämpat!'}</h1>
          ${name}<h2>${m.score} av ${m.total} rätt</h2>${Prizes.badge(m.prize)}<p>Titta på TV:n för hela resultatet.</p></section>`;
      }
      mount(header(title, demo?'':sound(),exit())+warning+`<main class="tv-mobile">${body}</main>`,'guest',firstInPhase);
      if (m.phase==='result') {
        const right=q.interactive ? m.pick!==null&&local.right(m.pick) : m.pick===m.correct;
        if(right)celebrate($('#tv-correct'),18);
        if(!demo)fx(right?'point':'no');
      }
    } else if (m.phase==='lobby' && newLook) Kluris.update(m.avatar);
    if (m.phase==='countdown'||m.phase==='study') tick();
    if (m.phase === 'question') {
      const picked = waiting?.pick ?? m.pick;
      if (m.question.interactive) {
        const task=questionVersion(m.question.id,m.question.variant);
        if (sentBuild!==picked) {
          sentBuild=picked;
          Workshop.update(task,editing,picked);
        }
        buildStatus(!!waiting);
        tick();
        return;
      }
      for (const b of root.querySelectorAll('.tv-choice')) {
        b.setAttribute('aria-pressed',String(+b.dataset.value===picked));
        b.disabled = guestUntil <= Date.now();
      }
      const ack = $('#tv-ack');
      const text = waiting ? `Skickar ${letters[picked]} …` : picked===null ? 'Välj ditt svar på mobilen.' :
        `${letters[picked]} mottaget! Du kan ändra dig.`;
      if (ack.textContent !== text) ack.textContent = text;
      for (const spot of root.querySelectorAll('[data-eye]')) spot.classList.toggle('eye-chosen',Number(spot.dataset.eye)===picked);
      tick();
    }
  }
  function buildStatus(sending) {
    const unsent=sentBuild!==null && editing.value!==sentBuild;
    const line=sentBuild===null ? 'Prova dig fram innan du skickar.' : unsent ?
      'Ändrat! Skicka igen för att byta svar.' : sending?'Skickar …':'Svar mottaget! Du kan ändra dig.';
    if ($('#tv-ack').textContent!==line) $('#tv-ack').textContent=line;
  }
  function moveTile(button,keyboard) {
    if(role!=='guest'||latest?.phase!=='question'||!latest.question?.interactive||Date.now()>=guestUntil)return;
    const task=questionVersion(latest.question.id,latest.question.variant), action=button.dataset.build;
    if (action==='send') {
      if (!task.valid(editing.value)||editing.value===sentBuild)return;
      session.pick(editing.value);
      if (!demo)fx('send');
    } else if(Workshop.change(task,editing,action)) {
      if (!demo)fx('tile');
      Workshop.update(task,editing,sentBuild,keyboard?action:null);
      buildStatus(latest.pick!==sentBuild);
    }
  }
  function stop(end) {
    LobbyMusic.leave();
    clearInterval(clock);
    session?.close(end);
    session = null;
    awake?.release().catch(()=>{});
    if (!demo) storage.clear(role==='host'?'host':'guest-'+code);
  }
  function play(action) {
    if (!room || !online) return;
    const now = Date.now();
    let changed = false;
    switch (action) {
      case 'start': changed = Party.start(room,now); break;
      case 'hint':
        if (room.phase==='question') { room.hint = true; changed = true; }
        break;
      case 'reveal': changed = Party.reveal(room,now,true); break;
      case 'next': changed = Party.next(room,now); break;
      case 'again':
        if (room.phase==='final') { Party.lobby(room); changed = true; }
        break;
    }
    if (!changed) return;
    if (['study','question'].includes(room.phase) && action !== 'hint') {
      data.seen[currentQuestion().id] = now;
      if (!demo) save();
      fx(Party.isLast(room)?'finale':'question');
    } else if (action==='hint') fx('hint');
    showHost();
    session.sync();
  }
  // Demon använder samma vyer och spelregler i tre separata sidfönster.
  function practice() {
    role = 'practice';
    const eyes=new URL(location.href).searchParams.has('ogon')?'&amp;ogon':'';
    const item = (id,title) => `<div class="tv-device"><iframe src="tv.html?prova=${id}&amp;v=6${eyes}#demo-${id}" title="${title}"></iframe></div>`;
    window.addEventListener('message',e=>{
      const frames = Array.from(root.querySelectorAll('iframe'),f=>f.contentWindow);
      if (e.data?.klurDemo !== 1 || !frames.includes(e.source)) return;
      for (const frame of frames) if (frame !== e.source) frame.postMessage(e.data,'*');
    });
    mount(header('Övningsrum',fullscreen(),'<a class="exit" href="tv.html">← TV-kväll</a>')+`
      <main class="tv-theatre">
        <h1 class="sr">Testa en TV och två mobiler</h1>
        <p>Starta på TV:n och svara på båda mobilerna. Här spelar du lokalt utan internet.</p>
        <div class="tv-devices">${item('tv','TV med spelkontroller')}${item('a','Mobil 1, Kluris')}${item('b','Mobil 2, Kubis')}</div>
      </main>`,'practice');
    const resize = () => {
      root.querySelectorAll('.tv-device').forEach((el,i)=>{
        const w = i?380:1230, h = i?764:790;
        const frame = el.querySelector('iframe');
        const scale = el.clientWidth/w;
        frame.style.width = w+'px';
        frame.style.height = h+'px';
        frame.style.transform = `scale(${scale})`;
        el.style.height = Math.ceil(h*scale)+12+'px';
      });
    };
    window.addEventListener('resize',resize);
    resize();
  }
  document.addEventListener('submit',e=>{
    e.preventDefault();
    if (e.target.id==='tv-code') {
      const input = $('#tv-entry').value.toUpperCase().replace(/[\s-]/g,'');
      if (!Party.validCode(input)) { $('.tv-error').textContent = 'Skriv av de åtta tecknen på TV:n.'; return; }
      enterCode(input);
    } else if (e.target.id==='tv-join') {
      const typed=$('#tv-name').value.trim();
      const name = Party.nickname(typed||labels[avatar%6]);
      if (!name) { $('.tv-error').textContent='Använd bokstäver eller siffror.'; return; }
      fx('pop');
      guest({name,avatar,autoName:!typed,id:Party.token(),key:Party.token()});
    }
  });
  document.addEventListener('click',async e=>{
    // app.js har redan bytt högtalarens ikon när klicket kommer hit.
    if (e.composedPath?.().some(node=>node.id==='sound') || e.target.closest('#sound')) {
      LobbyMusic.sync();
      return;
    }
    const tile=e.target.closest('button[data-build]');
    if(tile&&!tile.disabled){ moveTile(tile,e.detail===0); return; }
    const b = e.target.closest('[data-tv-act]');
    if (!b || b.disabled) return;
    const {tvAct:a, value, field} = b.dataset;
    if (a==='create') { fx(); host(); }
    else if (a==='full') {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { modal('Helskärm','<p>Välj helskärm i webbläsarens meny.</p>'); }
    } else if (a==='avatar') {
      avatar = 7*Number(value);
      root.querySelectorAll('[data-tv-act="avatar"]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
      $('#tv-name').placeholder = labels[avatar%6];
    } else if (a==='style' || a==='shuffle') {
      if (role!=='guest' || latest?.phase!=='lobby') return;
      const n=a==='style'?Kluris.change(latest.avatar,field,value):
        (latest.avatar+1+Math.floor(Math.random()*(Party.looks-1)))%Party.looks;
      if (latest.avatar!==n) { session.style(n); if(!demo)fx('tile'); }
    } else if (a==='gesture') {
      if (role==='guest' && latest?.phase==='lobby' && session?.gesture(value)) Sofa.preview(value);
    } else if (a==='highlights'||a==='awards') {
      if (role==='host' && room.phase==='final' && room.history?.length) Prizes.open(room,a);
    } else if (a==='clock') {
      data.clock=data.clock===false;
      b.setAttribute('aria-pressed',String(data.clock));
      if (!demo) save();
      if (data.clock) fx('softTick');
      else SoundFX.stopClock();
    } else if (a==='walk' && room?.phase==='result') {
      Walk.open(currentQuestion());
    } else if (a==='option' && room.phase==='lobby') {
      room.settings[field] = field==='kind' ? value : +value;
      b.parentElement.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
      if(field==='kind')updateLobby();
      saveRoom();fx('tile');
    } else if (a==='copy') {
      try {
        await navigator.clipboard.writeText(link);
        b.textContent = 'Länken kopierad!';
        setTimeout(()=>{b.textContent='Kopiera inbjudan';},2200);
      } catch {
        modal('Kopiera länken',`<input class="tv-url" aria-label="Inbjudningslänk" readonly value="${esc(link)}">`);
        $('.tv-url').select();
      }
    } else if (a==='remove') {
      const p = room.players.find(p=>p.id===value);
      if (p) modal('Ta bort '+esc(p.name)+'?',`<button class="action" data-tv-act="confirm-remove" data-value="${p.id}">Ta bort</button>`,'Avbryt');
    } else if (a==='confirm-remove') { dialog.close(); session.remove(value); }
    else if (a==='exit') {
      modal(role==='host'?'Avsluta för alla?':'Lämna rummet?',`<p>${role==='host'?'Omgången och alla poäng försvinner.':'Vill du lämna din plats i spelet?'}</p><button class="action" data-tv-act="confirm-exit">${role==='host'?'Avsluta':'Lämna'}</button>`,'Avbryt');
    } else if (a==='confirm-exit') {
      dialog.close();
      stop(true);
      location.replace(base);
    } else if (a==='bonus' && room?.phase==='result') extraExample(+value || 0);
    else if (a==='retry') session?.retry();
    else if (a==='pick') {
      if (Date.now()<guestUntil) { session.pick(+value); if (!demo) fx('send'); }
    } else if (role==='host') play(a);
  });
  document.addEventListener('keydown',e=>{
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || dialog.open || e.target.tagName==='INPUT') return;
    const k = e.key.toLowerCase(), i = '1234abcd'.indexOf(k);
    if (role==='guest' && k.length===1 && i>=0) root.querySelectorAll('.tv-choice')[i%4]?.click();
    if (role==='host' && e.key==='Enter' && e.target.tagName!=='BUTTON') $('#tv-next')?.click();
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) return;
    wake();
    if (session) {
      session.check?.();
      session.refresh?.();
      tick();
    }
  });
  window.addEventListener('pagehide',()=>{
    LobbyMusic.leave();
    clearInterval(clock);
    if (session && role==='host') saveRoom();
    session?.close(false);
  });
  window.addEventListener('pageshow',e=>{ if (e.persisted && session) location.reload(); });
  function enterCode(input) {
    code = input;
    hash(code);
    const previous = storage.read('guest-'+input);
    if (previous && Party.validID(previous.id) && Party.validID(previous.key)) guest(previous);
    else joinScreen(input);
  }
  if (demo) {
    code = 'TEST2345';
    if (initial==='demo-tv') host();
    else {
      avatar = initial==='demo-a'?0:7;
      guest({name:labels[avatar%6],avatar,id:Party.token(),key:Party.token()});
    }
  } else if (initial==='test') practice();
  else if (initial==='vard') {
    const saved = storage.read('host');
    if (saved && Date.now()-saved.at < 6*3600000 && Party.validCode(saved.code)) host(saved);
    else { storage.clear('host'); intro('Öppna ett nytt rum när ni är redo.'); }
  } else if (Party.validCode(initial)) enterCode(initial);
  else intro();
})();
