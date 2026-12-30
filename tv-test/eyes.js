'use strict';
// Hela bilden stannar i webbläsaren. Rummet behöver bara skicka id och variant.
const Eyes = (() => {
  const title='Lita inte på dina ögon';
  const items=[...Optics.items,...Changes.items];
  const mark=`<svg aria-hidden="true" class="eye-mark" viewBox="0 0 120 86" fill="none" stroke="#241b46" stroke-linecap="round" stroke-linejoin="round" stroke-width="4">
    <path d="M5 46Q56-15 115 46Q64 110 5 46Z" fill="#ff9bc3" transform="translate(0 5)"/>
    <path d="M5 46Q56-15 115 46Q64 110 5 46Z" fill="#fffdf3"/>
    <circle cx="60" cy="46" r="28" fill="#79ebca"/>
    <g class="eye-look"><circle cx="60" cy="46" r="18" fill="#694bea"/><circle cx="60" cy="46" r="10" fill="#241b46"/>
    <path d="M68 26L71 34 79 37 71 40 68 48 65 40 57 37 65 34Z" stroke-width="2.4" fill="white"/><circle cx="51" cy="53" r="3" stroke="none" fill="white"/></g>
    <path d="M17 25L9 16M38 13L34 5M60 10V2M82 13L86 5M103 25L111 16" stroke-width="5"/></svg>`;
  function deck(level,count,kind='both',randomFirst=false) {
    const pool=items.filter(q=>q.level===level);
    const out=[];
    const first=randomFirst && Math.random()<.5?1:0;
    for (let i=0;i<count;i++) {
      const type=kind==='both'?((i+first)%2?'change':'optics'):kind;
      const stage=Math.min(2,Math.floor(i*3/count));
      const available=pool.filter(q=>q[type]&&!out.includes(q));
      const recent=q=>data.seen[q.id]||0;
      const question=mix(available).sort((a,b)=>recent(a)-recent(b) ||
        Math.abs(a.stage-stage)-Math.abs(b.stage-stage))[0];
      out.push(question);
    }
    return out;
  }
  function card() {
    return `<button type="button" class="eye-banner" data-do="eyes">
      ${mark}<span><strong>${title}</strong><small>Optiska illusioner och bildminne</small></span>${ico('play')}</button>`;
  }
  function startPage() {
    game=null;
    view('eyes',headerBar('home')+`<main class="panel core eye-hub enter">
      ${mark}<h1>${title}</h1>
      <p>Kan du lita på det du ser? Prova fem bilder i din egen takt. Efteråt får du se hur tricket fungerar.</p>
      ${levels()}
      <button class="action" data-do="eye-round" data-cat="both">${ico('play')}Blanda båda</button>
      <button class="light-btn" data-do="eye-round" data-cat="optics">Bara optiska illusioner</button>
      <button class="light-btn" data-do="eye-round" data-cat="change">Bara hitta ändringen</button>
    </main>`);
  }
  const duration=seconds=>(seconds===5?3000:10000)+550;
  // TV:n har en fast tid, solo styr spelaren själv när bilden ska släckas.
  function study(q,solo=false) {
    return `<section class="eye-study panel">
      <div class="eye-intro">${mark}<h1>Kom ihåg bilden!</h1>${solo?'':'<b class="eye-count" role="timer"></b>'}</div>
      <div class="eye-curtain"><div class="eye-before">${q.before}</div>${mark}</div>
      ${solo?'':'<p>Snart slocknar bilden. Se om något ändras när den kommer tillbaka.</p>'}
      ${solo?' <button class="action" data-do="eyes-ready">Jag är redo '+ico('play')+'</button>':''}
    </section>`;
  }
  function watch(left) {
    const count=$('.eye-count');
    if (!count) return;
    const mask=left<=550;
    const label=mask?'…':Math.ceil((left-550)/1000)+' s';
    if (count.textContent!==label) count.textContent=label;
    $('.eye-curtain').classList.toggle('eye-dark',mask);
  }
  function studySolo(g) {
    g.memorizing=true;
    view('play',headerBar('quit','Avsluta')+`<main class="playarea">${progress()}${study(g.q,true)}</main>`);
  }
  function ready() {
    const g=game;
    if (!g?.memorizing || g.turning) return;
    g.turning=true;
    $('.eye-curtain').classList.add('eye-dark');
    $('[data-do="eyes-ready"]').disabled=true;
    setTimeout(()=>{
      if (game!==g || page!=='play') return;
      g.memorizing=g.turning=false;
      showQuestion(true);
    },550);
  }
  function touch(q,answers) {
    // De vanliga svarsknapparna fungerar också med tangentbord och skärmläsare.
    const areas=q.spots.map(({x,y,w,h,answer})=>{
      const i=answers.indexOf(answer);
      return `<button type="button" tabindex="-1" aria-hidden="true" data-eye="${i}" style="left:${x/6.4}%;top:${y/3.2}%;width:${w/6.4}%;height:${h/3.2}%"></button>`;
    }).join('');
    return `<div class="eye-touch">${q.picture}${areas}</div><span class="eye-guide">Tryck i bilden eller välj ett svar.</span>`;
  }
  document.addEventListener('click',e=>{
    const area=e.target.closest('button[data-eye]');
    if (!area || area.disabled || dialog.open) return;
    const n=Number(area.dataset.eye);
    const target=document.body.hasAttribute('data-tv')?
      $('.tv-choice[data-value="'+n+'"]'):$('.answer[data-val="'+n+'"]');
    if (target&&!target.disabled) target.click();
  });
  return {title,items,deck,card,mark,startPage,study,watch,duration,studySolo,ready,touch};
})();
