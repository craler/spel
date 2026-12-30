'use strict';

// Bara värdens lobby öppnar en ljudfil. Inga musikval skickas till deltagarna.
const LobbyMusic = (() => {
  const songs = [
    ['aisle-thots', 'Aisle Thots', 'Skipp Whitman'],
    ['what-floor', 'What Floor', 'idokay'],
    ['supermarket-slide', 'Supermarket Slide', 'Lance Conrad'],
    ['patience', 'Patience', 'Skipp Whitman'],
    ['awkward', 'Awkward', 'Skipp Whitman']
  ];
  const controls = `<aside id="tv-music" aria-label="Lobbymusik">
    <button type="button" class="music-toggle" aria-label="Spela musik">${ico('play')}</button>
    <div class="music-song" aria-live="polite"><b></b><small></small></div>
    <button type="button" class="music-next" title="Nästa låt" aria-label="Nästa låt">
      <svg class="ui" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M4 5a1 1 0 0 1 1.6-.8l10.2 7a1 1 0 0 1 0 1.6l-10.2 7A1 1 0 0 1 4 19Z"/><rect x="17" y="4" width="3.6" height="16" rx="1.8"/></svg>
    </button>
    <label class="music-level">
      <span class="sr">Musikvolym</span>
      <svg class="ui" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M9 5 21 2v14a4 3.4 0 1 1-3-3.3V8l-6 1.5V18a4 3.4 0 1 1-3-3.3Z"/></svg>
      <input type="range" min="0" max="100" step="1" value="35" aria-label="Musikvolym">
      <span class="music-percent" aria-hidden="true"></span>
    </label>
  </aside>`;
  const pause = '<svg class="ui" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="5.5" height="16" rx="1.5"/></svg>';
  const settingsKey = key+'.lobbyMusic';
  let audio, panel, slider, toggle, fade, ctx, gain, onChange;
  let volume=35, queue=[], current=-1, failures=0, attempt=0, paused=false, blocked=false;
  function restore() {
    try {
      const s=JSON.parse(localStorage.getItem(settingsKey));
      if (!s) return;
      if (Number.isInteger(s.volume) && s.volume>=0 && s.volume<=100) volume=s.volume;
      if (Number.isInteger(s.last) && songs[s.last] && Array.isArray(s.queue) && s.queue.every(i=>Number.isInteger(i)&&songs[i]) &&
          new Set([...s.queue,s.last]).size===s.queue.length+1) {
        queue=s.queue;
        current=s.last;
      }
    } catch {}
  }
  function saveSettings() {
    try { localStorage.setItem(settingsKey,JSON.stringify({volume,queue,last:current})); } catch {}
  }
  function choose() {
    if (!queue.length) {
      queue=mix(songs.map((_,i)=>i));
      if (queue[0]===current) [queue[0],queue[1]]=[queue[1],queue[0]];
    }
    current=queue.shift();
    saveSettings();
    return 'tv/music/'+songs[current][0]+'.mp3';
  }
  function level(value) {
    if (gain) gain.gain.value=value;
    else if (audio) audio.volume=value;
  }
  function makePlayer() {
    audio=new window.Audio();
    audio.preload='none';
    // Vissa telefoner låser HTML-spelarens volym till systemvolymen.
    try {
      audio.volume=.5;
      if (audio.volume!==.5 && location.protocol!=='file:') {
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        gain=ctx.createGain();
        ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
      }
    } catch { gain=null; }
  }
  function draw() {
    if (!panel) return;
    const muted=!data.sound, silent=volume===0, failed=failures>=songs.length;
    const playing=!(paused||blocked||muted||silent||failed);
    const label=muted?'Slå på ljudet':failed?'Försök spela igen':playing?'Pausa musiken':'Spela musik';
    panel.querySelector('.music-next').disabled=muted||silent;
    toggle.title=label;
    toggle.setAttribute('aria-label',label);
    toggle.innerHTML=playing?pause:ico('play');
    const song=songs[current];
    panel.querySelector('b').textContent=failed?'Försök igen':blocked?'Spela musik':song?.[1]||'Lobbymusik';
    panel.querySelector('small').textContent=muted?'Ljudet är av':silent?'Volymen är noll':failed?'Kunde inte ladda':paused?'Pausad':blocked?'Tryck på pilen':song?.[2]||'Fem låtar';
    panel.querySelector('.music-percent').textContent=volume+' %';
    slider.setAttribute('aria-valuetext',volume+' procent');
    slider.style.setProperty('--level',volume+'%');
  }
  function sync(skip=false) {
    if (!panel) {
      if (fade && !data.sound) release();
      return;
    }
    const id=++attempt;
    if (!data.sound || paused || !volume) {
      audio?.pause();
      draw();
      return;
    }
    if (!audio) makePlayer();
    if (skip || !audio.getAttribute('src') || audio.ended) audio.src=choose();
    blocked=false;
    level(volume/100);
    draw();
    function fail(err) {
      if (!panel || attempt!==id) return;
      ++attempt;
      if (err?.name==='NotAllowedError' || err?.name==='AbortError') blocked=true;
      else if (++failures<songs.length) { sync(true); return; }
      draw();
    }
    audio.onerror=fail;
    audio.onended=()=>{ if (panel && id===attempt) sync(true); };
    let changed=skip;
    audio.onplaying=()=>{
      if (id!==attempt) return;
      failures=0;
      if (changed) { changed=false; onChange?.(); }
    };
    if (ctx?.state==='suspended'||ctx?.state==='interrupted') ctx.resume().catch(()=>{});
    audio.play()?.catch(fail);
  }
  function enter(onTrackChange) {
    if (!window.Audio || panel) return;
    onChange=onTrackChange;
    if (fade) release();
    restore();
    failures=0;
    paused=blocked=false;
    panel=$('#tv-music');
    slider=panel.querySelector('input');
    toggle=panel.querySelector('.music-toggle');
    slider.value=volume;
    slider.addEventListener('input',()=>{
      const wasSilent=!volume;
      volume=Number(slider.value);
      saveSettings();
      if (!volume || wasSilent || blocked) sync();
      else { level(volume/100); draw(); }
    });
    toggle.addEventListener('click',()=>{
      if (!volume) { volume=35;paused=false;slider.value=volume;saveSettings(); }
      else if (data.sound && !blocked && failures<songs.length) paused=!paused;
      if (failures>=songs.length) { failures=0; paused=false; release(); }
      if (!data.sound) { paused=false; $('#sound').click(); }
      else sync();
    });
    panel.querySelector('.music-next').addEventListener('click',()=>{
      if (!data.sound || !volume) return;
      failures=0;
      paused=false;
      sync(true);
    });
    sync();
  }
  function release() {
    clearInterval(fade);
    fade=null;
    if (!audio) return;
    audio.onplaying=audio.onended=audio.onerror=null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  function leave(soft=false) {
    if (!panel && soft) return;
    panel=slider=toggle=onChange=null;
    ++attempt;
    if (!soft || !audio || audio.paused) { release(); return; }
    // Spelets klocka behöver inte vänta på övertoningen.
    const start=Date.now();
    fade=setInterval(()=>{
      const k=1-(Date.now()-start)/450;
      if (k<=0) release();
      else level(volume/100*k*k);
    },20);
  }
  return {controls,enter,leave,sync:()=>sync()};
})();
