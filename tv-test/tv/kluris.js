'use strict';
// Delar från art/kluris.svg. Samma handskar, gympaskor och blick som på startsidan.
// Spelarna skickar bara ett index. All grafik byggs lokalt från de här delarna.
const Kluris = (() => {
  const feet = `<g class="kk-feet">
      <path d="M175 230q-5 38-41 72m89-66q29 8 52 63" stroke-width="19"/>
      <g transform="rotate(-20 108 301)">
        <path d="M124 276l26 24-37 33-27-33Z" fill="#fffdf3"/>
        <path d="M129 274q16 4 25 21c7 14-7 21-12 13q-4-10-19-20c-11-7-2-16 6-14" fill="#fff"/>
        <path d="M115 292l20 22" stroke="#8061f3" stroke-width="6"/>
        <path d="M107 294q13 6 22 39c-6 29-20 27-44 11-27-18-43-42-43-62 0-27 39-35 54 6l3 9Z" fill="#7d58ec"/>
        <path d="M50 269q18-17 37 1-25 1-29 16Z" fill="#bda6ff" stroke="none"/>
        <path d="M44 277q8 28 36 49c22 16 37 22 48 11-5 31-37 25-64-3-15-16-30-38-20-57Z" fill="#ede9fc"/>
        <path d="M89 290l-12 3m17 9-12 5" stroke="white" stroke-width="5"/>
      </g>
      <g transform="rotate(19 294 302)">
        <path d="M253 278l34-9 12 41-34 7Z" fill="white"/>
        <path d="M255 274q9-8 29-9c12 0 14 13 3 15-12 1-22 4-28 8-11 7-17-8-4-14Z" fill="#fff"/>
        <path d="M266 293l23-7" stroke="#8562ed" stroke-width="6"/>
        <path d="M264 303q8-11 23-10l11 6c7-23 27-32 44-19 18 13 17 42-11 55-22 10-63 13-65-5Z" fill="#7855eb"/>
        <path d="M310 289q19-16 31 0" stroke="#c0acff" stroke-width="7"/>
        <path d="M265 323q46 9 86-25c9 20-8 39-35 43-34 5-55-1-51-18Z" fill="#fff"/>
        <path d="M300 294l6 10m5-15 6 9" stroke="#fff" stroke-width="5"/>
      </g>
    </g>
    <path d="M101 193Q51 181 40 222M279 206Q330 243 364 177" stroke-width="17"/>
    <path d="M309 225q18 5 31-7" stroke-width="3.6"/>
    <g transform="rotate(21 44 229)">
      <path d="M17 221q9-10 34-8c12 0 18 13 6 18l-37 2q-10 0-3-12" fill="white"/>
      <path d="M17 229c-20 19 1 43 12 41 9 8 26 6 30-7 14-4 18-21 7-28-15-12-36-14-49-6" fill="#fff"/>
      <path d="M15 242c4 15 13 14 20 16 4 7 12 8 23 5-6 11-20 11-28 6q-18-2-15-27" fill="#d2ccef" stroke="none"/>
      <path d="M51 235q-18 0-16 10c1 6 7 7 13 6q0 12 11 12m-30 6-4-9" stroke-width="4.3"/>
    </g>`;
  const hand = `<g class="kk-hand"><g transform="rotate(10 369 155)">
      <path d="M338 176q14 15 34 19c12 3 10-14 1-16l-24-16c-8-6-19 3-11 13Z" fill="#e2dcfa"/>
      <path d="M344 167c-21-19-6-43 7-34l4 4c3-9-2-31 6-35 13-7 14 6 14 29 10-2 16 3 16 9 11 2 13 14 6 25-8 15-34 18-53 2" fill="#fff"/>
      <path d="M356 137q11 10 2 21m17-26v9m15 0-1 7c-3 10-12 6-12-1-2 7-8 7-11 5" stroke-width="4.2"/>
    </g></g>`;
  const smile = `<path d="M131 138q6-10 17-7m63-9q10-6 21 3" stroke-width="6"/>
      <ellipse cx="123" cy="196" rx="17" ry="10" fill="#fa518b" stroke="none"/>
      <ellipse cx="253" cy="194" rx="16" ry="10" fill="#fa518b" stroke="none"/>
      <path d="M117 193l-2 4m12-5-2 5m124-6-2 5m12-5-2 5" stroke="#ba376c" stroke-width="3"/>
      <g class="kk-eyes" fill="white">
        <ellipse cx="152" cy="167" rx="21" ry="29"/>
        <ellipse cx="224" cy="160" rx="22" ry="30"/>
        <g fill="#241b46" stroke="none">
          <ellipse cx="159" cy="167" rx="12.7" ry="20"/>
          <ellipse cx="232" cy="160" rx="13.4" ry="21"/>
        </g>
        <circle cx="162" cy="158" r="5.4" stroke="none"/>
        <circle cx="235" cy="151" r="5.6" stroke="none"/>
      </g>
      <path d="M161 204q32 4 64-9c-2 42-47 56-64 9" fill="#25193f" stroke-width="5.6"/>
      <path d="M178 221q13-12 30-3c-6 12-21 14-30 3Z" fill="#ff6f80" stroke="none"/>`;
  const classic = (base, shade, shine) => `<path d="M105 122C99 93 131 68 160 77 176 50 217 50 235 74 260 65 291 79 294 110 326 113 337 158 313 178 322 203 305 230 280 232 270 263 232 275 208 257 185 276 146 267 137 247 113 255 85 239 86 211 47 197 51 142 84 134q7-10 21-12Z" fill="${base}"/>
      <path d="M296 114c-1 16-10 28-23 31 13 6 20 24 11 38 16 9 2 38-26 35-2 17-28 32-52 21-14 16-49 14-60-6-21 7-43-8-44-27-29-4-41-22-40-40-8 30 17 40 27 44-1 26 24 43 49 34 15 26 50 25 70 10 25 20 60 2 70-25 25-1 41-26 32-52 23-19 12-55-14-63Z" fill="${shade}" stroke="none"/>
      <path d="M104 121q18-2 26 12M160 77q-10 12-6 27m81-30q9 9 8 22m51 13q2 12-9 20M313 178q-3-8-13-11m-20 65q3-10-5-21m-67 46q7-4 9-14m-80 4q-3-7-2-15M86 211q4-12 16-13M191 104q8-12 21-8" stroke-width="5"/>
      <path d="M72 165q2-12 11-17m36-44q8-15 23-15m36-13q16-10 32-3m51 13q11 1 16 11" stroke="${shine}" stroke-width="8"/>`;
  const forms = ['Kluris','Kubis','Hjärtis','Stjärnis','Droppen','Kattis'];
  const paint = [
    ['Rosa','#ff8abb','#e64b8b','#ffcfe5'], ['Mint','#67e3bf','#20b8a2','#b9fff0'],
    ['Lila','#ba97ff','#9460e7','#f1dcff'], ['Gul','#ffda42','#ff9d28','#fff4a8'],
    ['Blå','#7ad3ff','#3198ec','#cff8ff'], ['Orange','#ff9d58','#f56539','#ffe2a6']
  ];
  // Kontur, reflexer och veck i respektive huvud. Ramen rymmer även tillbehör.
  const paths = [
    null,
    ['M74 113Q70 63 119 61H263Q309 60 308 110V225Q310 267 262 267H121Q74 268 74 223Z',
     'M94 111Q93 81 123 81h50','M135 62q0 24 20 24m90 181q5-27 21-26M75 199q22-3 22-26M308 122q-15-8-27 4'],
    ['M194 284C176 284 63 207 63 128C63 50 154 33 192 99C233 22 326 52 326 126C326 202 211 284 194 284Z',
     'M84 118q6-38 44-39m115-2q19-7 32 2','M192 98l4 14M73 174q14 6 22 0m188 43q-1-12-9-16'],
    ['M168 56Q192 9 216 55L247 107L307 115Q353 122 317 156L277 197L287 256Q293 296 256 279L195 252L134 281Q90 301 100 252L110 197L66 159Q24 118 81 112L137 106Z',
     'M169 93l16-30q5-9 12-1M78 132l28-4','M137 106l3 15m107-14-1 10m-136 80 13-7m155 8-11-3'],
    ['M199 29C204 25 218 46 243 71C338 157 307 272 194 276C79 279 46 168 144 78Z',
     'M104 162q6-35 45-68','M148 74q-5 25 15 26M277 113q6 19-9 28m-96 132q8-10 3-20'],
    ['M75 129L71 65Q70 33 96 48L149 78Q200 59 243 76L289 43Q316 25 315 59L311 133C353 229 263 267 194 267S40 231 75 129Z',
     'M94 107l-3-34 25 16m157-7 24-19-4 32','M150 80l10 14m82-17-10 15m-38-22q-9 17 4 25M76 128l13 6m223 0-13 6']
  ];
  const gear = [
    ['Utan pynt',''],
    ['Solglasögon','<path d="M92 141L178 139Q186 139 185 151Q193 146 199 149L200 137L282 131L282 143L273 147Q271 191 235 190Q203 191 200 160Q192 156 185 162Q180 197 148 197Q111 197 105 154L92 152Z" fill="#241b46"/><path d="M120 159l15-11m-2 23 25-21m58 7 15-12m0 22 24-22" stroke="white" stroke-width="7"/>'],
    ['Krona','<path d="M141 82l-18-62 40 22 24-38 27 33 36-26-8 65Z" fill="#ffda3d"/><path d="M140 69l100-6" stroke="#f08e24" stroke-width="9"/><path d="M181 46l10-14 11 12-9 13Z" fill="#ff628f" stroke-width="4"/>'],
    ['Keps','<path d="M117 88c-8-95 137-109 139-22l-58 21Z" fill="#ee4757"/><path d="M172 70q-7-40 20-53" stroke="#a62762"/><path d="M156 71c41-21 143-24 150 3 6 22-64 19-99 11l-89 6Z" fill="#ff6f65"/><path d="M226 81l48-7M142 49q5-12 17-17" stroke="#ffdfae" stroke-width="7"/>'],
    ['Rosett','<g transform="rotate(18 244 71)"><path d="M243 72Q166 5 182 74Q175 144 245 78Q323 144 308 71Q316 6 243 72Z" fill="#ff527b"/><path d="M206 64l33 12-25 7m71-20-30 11 23 9" stroke="#a32b64"/><rect x="227" y="52" width="36" height="43" rx="14" fill="#ffda3d"/></g>'],
    ['Hörlurar','<path d="M75 146C67-2 305-15 308 133" stroke-width="24"/><path d="M75 146C67-2 305-15 308 133" stroke="#bca7ff" stroke-width="11"/><g fill="#7451df"><rect x="55" y="125" width="49" height="84" rx="20"/><rect x="282" y="119" width="48" height="83" rx="20"/></g><path d="M71 141v44m227-50v42" stroke="#ddc4ff" stroke-width="9"/>']
  ];
  const parts = n => [n%6,Math.floor(n/6)%6,Math.floor(n/36)];
  const encode = ([s,c,h]) => s+6*c+36*h;
  const sprite = (body,frame='-4 -24 416 412')=>`<svg aria-hidden="true" focusable="false" class="kk-figure" viewBox="${frame}" fill="none" stroke="#241b46" stroke-linecap="round" stroke-linejoin="round" stroke-width="6.8">${body}</svg>`;
  function draw(n,headOnly=false) {
    const [s,c,h] = parts(n);
    const [,base,shade,shine] = paint[c];
    let skin=classic(base,shade,shine);
    if(s) {
      const [d,light,lines]=paths[s];
      skin=`<path fill="${shade}" d="${d}"/><path fill="${base}" d="${d}" transform="translate(9 5) scale(.93)" stroke="none"/>
        <path stroke="${shine}" stroke-width="10" d="${light}"/><path d="${lines}" stroke-width="6"/>`;
    }
    const head=`<g transform="rotate(-5 195 162)">${skin}${smile}${gear[h][1]}</g>`;
    if(headOnly)return sprite(head,'34 6 316 311');
    return sprite(`<ellipse cx="198" cy="369" rx="112" ry="12" stroke="none" fill="#241b46" opacity=".14"/>
      <g class="kk-bob">${feet}${head}${hand}</g>`);
  }
  const face = n=>`<span class="tv-face" aria-hidden="true">${draw(n)}</span>`;
  const choices = [forms,paint.map(p=>p[0]),gear.map(g=>g[0])];
  const icon = (k,i)=> k===0 ? draw(7*i,true) : k===1 ?
    `<span class="kk-drop" style="--kk-color:${paint[i][1]}">${ico('check')}</span>` :
    i===0 ? `<span class="kk-plain">${ico('cross')}</span>` :
      sprite(gear[i][1],['','76 54 220 220','104 -34 163 163','104 -51 214 214','154 -13 182 182','33 -45 319 319'][i]);
  function options(n,k,join=false) {
    const field=['Form','Färg','Pynt'][k], active=parts(n)[k];
    return `<div class="kk-menu" role="group" aria-label="${field}">
      ${choices[k].map((label,i)=>`<button type="button" data-tv-act="${join?'avatar':'style'}" data-field="${k}" data-value="${i}" aria-label="${label}" title="${label}" aria-pressed="${active===i}">${icon(k,i)}</button>`).join('')}
    </div>`;
  }
  function editor(n,name) {
    return `<section class="panel kk-dresser enter">
      <div class="sf-title"><h1>${esc(name)}</h1><div class="kk-ready">${ico('check')}Du är med!</div></div>
      <div class="kk-preview"><div id="kk-model" class="sf-star">${draw(n)}</div>
        <button data-tv-act="shuffle" class="kk-random" aria-label="Slumpa utseende" title="Slumpa utseende">${ico('mix')}</button>
      </div>
      ${Sofa.menu(choices.map((row,k)=>`<div><div class="kk-label"><b>${['Form','Färg','Pynt'][k]}</b><span id="kk-part-${k}">${row[parts(n)[k]]}</span></div>${options(n,k)}</div>`).join(''))}
      <p class="kk-status" role="status">${ico('play')}När spelet börjar byter mobilen vy direkt.</p>
    </section>`;
  }
  function update(n) {
    const preview=$('#kk-model');
    if (!preview) return;
    preview.innerHTML=draw(n);
    parts(n).forEach((value,k)=>{
      $('#kk-part-'+k).textContent=choices[k][value];
      root.querySelectorAll(`[data-tv-act="style"][data-field="${k}"]`).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.value===value)));
    });
  }
  function change(n,field,value) {
    const dims=parts(n);
    dims[field]=+value;
    return encode(dims);
  }
  return {forms,draw,face,editor,update,change,options};
})();
