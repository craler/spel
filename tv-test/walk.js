'use strict';
// Varje steg har en egen slutbild. Rubriker, ledtrådar och bräden kommer från
// den spelade frågan, även i historiken om en variant har spelats igen.
const Walk = (() => {
  const button = idx => `<button type="button" class="light-btn walk-open" ${idx==='tv'?'data-tv-act="walk"':`data-do="walk" data-val="${idx}"`}>${ico('play')}Visa steg för steg</button>`;

  // Små arbetsblad för de klassiska ord-, logik- och läsfrågorna.
  // "|" skiljer brickor, "/" byter rad, + markerar ett fynd, - stryker en möjlighet.
  const cards={
    ord:[
      ['Tung|↔|+lätt','Hög|↔|+låg'],
      ['?ATT|?O|?ANIN','+KATT|+KO|+KANIN'],
      ['+A|P|+A','A →|+P|← A'],
      ['SNÖ|+BOLL','FOT|+BOLL'],
      ['S|+L|+A|S|+G','+G|+L|+A|S|S'],
      ['A|-B|C|-D|E','E|-F|G|-H|+I'],
      ['SOL|→|LOS','BUS|→|+SUB'],
      ['+S|O|L/ +2|5|1','+S|A|L/+2|4|1'],
      ['Klocka|visar|+tid','Våg|visar|+vikt'],
      ['Var|alltid|redo|Greta','+V|+A|+R|+G'],
      ['BRAND|+BIL','+BIL|DÖRR'],
      ['A|B|C|D','K|L|M|+N'],
      ['STOR|+M/ +M|STOR','FLUG|+A/ +A|FLUG'],
      ['S|Ö|W','S|Ö|W/+R|+Ä|+V'],
      ['K|+A|N|+A|L','R|+O|B|+O|T'],
      ['mi lo|→|ka lo/ röd boll|→|+blå boll','ka|tu /+blå|+fisk'],
      ['+P|A|+P|+P|E|R','+T|I|+T|+T|A|R'],
      ['+S|+A|N|D/+S|+A|G|A','+S|T|E|N/+S|A|G|A'],
      ['STORM|→|+S O','KANEL|→|+K L A'],
      ['V|I|N|T|E|R','+V|+N|+E|I|T|R'],
      ['ko|=|blå/li|=|tre','-li|-ko|+su'],
      ['＋2|−1|＋2|−1|＋2','S|K|R|U|V/+U|+J|+T|+T|+X'],
      ['S|U|X|Ä|D','E|F|G|H|I|+J'],
      ['28|eller|2 · 8','1 · 2 · 3|12 · 3|1 · 23/2 × 3|=|+6']
    ],
    logik:[
      ['-Gul|-Blå|Röd','-Prickar|+Ränder'],
      ['Sam|Kim|Liv','Sam|+Kim|Liv|Max'],
      ['Noa|→|fisk','Mila|-katt|+hund'],
      ['Pulka|→|gul mössa','Tim|blå mössa|-Pulka'],
      ['Hoppa|?|?|Dansa','Hoppa|Rulla|+Hjula|Dansa'],
      ['Melon|2 äpplen|=|Melon|Päron','-Melon|+2 äpplen|=|-Melon|+Päron'],
      ['?|?|Ida|Bo? /?|?|?|Leo','?|Ida|+Bo|Leo'],
      ['Röd|Röd|Gul','-Röd|-Röd|+Gul'],
      ['Randig|→|stor?','+Randig|+Liten'],
      ['Lo|Kanot|-Spel','Lo|-Spel|-Film'],
      ['Anka|…|Katt|Mus','Anka|+Gris|Katt|Mus'],
      ['-Robot|Robot + 3|=|-Robot|11','Robot|=|11 − 3|=|+8'],
      ['Röd|Blå|Grön','Röd|Blå|Grön|+Dubblett'],
      ['Liv|Kim|Max/Päron|Jordgubb|Choklad','Vega|→|+Vanilj'],
      ['+Inne|Ute|+Inne','+Inne|+Inne|+Inne'],
      ['Dörr 1|Dörr 2|Dörr 3|Dörr 4','-3 sanna|+2 sanna|-1 sann|-1 sann'],
      ['Ari|Bo|Cleo|Dani','Ari|Bo|+Cleo|Dani/1|3|+2|1'],
      ['19 + 23 + 26|=|68','68 ÷ 2|=|34/34 − 19|=|+15'],
      ['30 − 4|=|26/19 + 17|=|36','36 − 26|=|10/26 − 10|=|+16'],
      ['A|K|4|7','+A|-K|-4|+7'],
      ['D → C → E|A → B','?|?|+A|?|B'],
      ['Alfa|slår|Dal/Bravo|slår|Dal','Dal|slår|+City'],
      ['7|7|7/3|3|1','1|1|1/3 vägningar'],
      ['D|högst 2 röda/C|högst 1 röd','B|ser inget rött/A|+Blå']
    ],
    luring:[
      ['2 kvar|5 till vänner','+2 kvar|-5 till vänner'],
      ['★ ★|★ ★|★ ★','2 + 2 + 2|=|+6'],
      ['Fullt|Fullt|Fullt|Fullt|Fullt','Tomt|Tomt|Tomt|Fullt|Fullt'],
      ['1|2|3|4','1|2|3|4|+Rut'],
      ['Start|2|3|4','-Start|+2|+3|+4'],
      ['I dag|I morgon/Fredag|Lördag','I går|I dag|I morgon/+Torsdag|Fredag|Lördag'],
      ['1|2|3|4|5','+På|Av|+På|Av|+På'],
      ['Röd|Blå','Röd|Blå|+Dubblett'],
      ['7|7|7','+21 kr|eller|24 kr'],
      ['2 + 4|=|6','3 + 3|=|6'],
      ['0|2|4|6|8|10|12','+7 flaggor|6 mellanrum'],
      ['11 lag|→|1 vinnare','11 − 1|=|+10'],
      ['1|4|7|10|+13','1|5|9|+13'],
      ['2|12|22','20|21|22|23|24|25/3 + 6|=|+9'],
      ['5|4|3|2|1','5 + 4 + 3 + 2 + 1|=|+15'],
      ['12 − 8|=|4','9 − 4|=|+5'],
      ['1 bit|→|2 bitar|→|3 bitar','35 − 1|=|+34'],
      ['100 kr|→|125 kr','25 ÷ 125|=|+20 %'],
      ['6 km|6 km/1 timme|½ timme','12 ÷ 1,5|=|+8'],
      ['Kran|Båda/3 delar|2 delar','3 − 2|=|1/18 ÷ 1|=|+18'],
      ['1 möte|2 hälsningar','9 × 3|=|27|+Udda'],
      ['12 − 1|=|11 varv','2 × 11|=|+22'],
      ['8 + 7 + 6|=|21','24 − 21|=|+3'],
      ['Gul|Gul|Gul','+Påse A|+Påse A|Påse C']
    ]
  };
  function tiles(code) {
    let n=0;
    return code.split('/').map(row=>`<div class="walk-row">${row.split('|').map(v=>{
      const s=v.trim(), flag=s[0], hit=flag==='+'||flag==='-';
      return `<span class="walk-token ${hit?(flag==='+'?'found':'ruled'):''}" style="--d:${n++*.105}s">${esc(hit?s.slice(1):s)}</span>`;
    }).join('')}</div>`).join('');
  }
  function reading(q) {
    const key=q.id, clues=StoryClues[key]||CaseClues[key];
    const which=(q.level-1)*8+Number(key.slice(-2))-1;
    const pair=cards[q.cat]?.[which];
    const frame=(body,caption)=>({html:`<div class="walk-notes">${body}</div>`,caption});
    const note=(heading,body)=>`<div class="walk-legend">${esc(heading)}</div>${body}`;
    const parts=q.why.split(/(?<=[.!?])\s+/);
    const first=parts.length>1?parts.shift():clues?'Hur hänger de markerade orden ihop?':'Pröva regeln en gång till.';
    const steps=[];
    if (clues) {
      // Markera exakt de bärande orden i originalet, även när de kommer i omvänd ordning.
      const marks=clues.map((s,i)=>({s,i,x:q.q.indexOf(s)})).sort((a,b)=>a.x-b.x);
      let end=0;
      const underlined=marks.map(({s,i,x})=>{
        const prefix=q.q.slice(end,x);end=x+s.length;
        return esc(prefix)+`<mark style="--d:${i*.55}s">${esc(s)}</mark>`;
      }).join('')+esc(q.q.slice(end));
      steps.push(frame(`<div class="walk-passage">${underlined}</div>`,q.hint));
      const rule={gata:'Vad passar ihop?',deckare:'Spåren',ordlek:'Läs orden igen',vardag:'Vad vet vi?'};
      steps.push(frame(note(rule[q.cat],`<div class="walk-evidence">${clues.map((s,i)=>`<strong style="--d:${i*.42}s">${esc(s)}</strong>`).join('')}</div>`),first));
    } else if (pair) {
      steps.push(frame(note('Börja här',tiles(pair[0])),q.hint));
      steps.push(frame(note('Nästa steg',tiles(pair[1])),first));
    } else {
      const problem=q.diagram?board(q.diagram,q.variant):`<div class="walk-passage">${esc(q.clue||q.q)}</div>`;
      const solved=q.diagram?board(q.diagram.replace('?',q.a[0]),q.variant):
        `<div class="walk-passage">${esc(q.q)}</div>`;
      steps.push(frame(problem,q.hint),frame(solved,first));
    }
    const right=q.visual?symbol(q.a[0],q.variant):esc(q.a[0]);
    const conclusion=parts.join(' ') || q.why;
    const proof=clues?`<div class="walk-proof">${clues.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:'';
    steps.push(frame(`${proof}<div class="walk-found">${ico('check')}${right}</div>`,conclusion));
    return steps;
  }
  function frames(q) {
    if (q.walkthrough) return q.walkthrough();
    if (q.level>0 && (q.visual || q.cat==='tal')) return PatternSteps.make(q);
    return reading(q);
  }

  let player;
  const here=sel=>dialog.querySelector(sel);
  function clean() {
    if (!player) return;
    clearTimeout(player.timer);
    player=null;
    dialog.classList.remove('walk-dialog');
  }
  function setPlay(playing) {
    const p=player;
    clearTimeout(p.timer);
    p.playing=playing;
    const main=here('[data-walk="play"]');
    main.innerHTML=playing?'<span aria-hidden="true">Ⅱ</span> Pausa':
      p.done?ico('redo')+'Spela igen':ico('play')+'Fortsätt';
    if (playing) {
      p.at=Date.now();
      p.timer=setTimeout(()=>{
        if (p!==player || !dialog.open) return;
        if(p.index===p.list.length-1){p.done=true;setPlay(false);}
        else go(p.index+1,true);
      },p.delay);
    }
  }
  function toggle() {
    const p=player;
    if (p.done) {go(0,true);return;}
    const v=here('.walk-visual');
    if (p.playing) {
      p.delay=Math.max(150,p.delay-(Date.now()-p.at));
      v.classList.add('walk-paused');
      v.querySelector('svg')?.pauseAnimations?.();
    } else {
      v.classList.remove('walk-paused');
      v.querySelector('svg')?.unpauseAnimations?.();
    }
    setPlay(!p.playing);
  }
  function go(i,play=false) {
    const p=player, frame=p.list[i];
    if (!frame) return;
    p.index=i;
    p.done=!play && i===p.list.length-1;
    const v=here('.walk-visual');
    v.classList.remove('walk-paused');
    v.innerHTML=frame.html;
    here('.walk-question').hidden=!!v.querySelector('.walk-passage') && !p.clue;
    here('.walk-caption').textContent=frame.caption;
    here('.walk-num').textContent=`Steg ${i+1} av ${p.list.length}`;
    here('.walk-timeline').innerHTML=p.list.map((_,k)=>`<i class="${k<=i?'lit':''}"></i>`).join('');
    here('[data-walk="prev"]').disabled=i===0;
    here('[data-walk="next"]').disabled=i===p.list.length-1;
    p.delay=Math.max(4200,1600+frame.caption.length*55);
    setPlay(play);
  }
  function open(q) {
    clean();
    const list=frames(q);
    player={list,index:0,playing:false,clue:q.clue};
    dialog.classList.add('walk-dialog');
    const title=q.title||cats[q.cat];
    const topic=q.q.length>135?'long':'';
    modal(`${ico('bulb')}${esc(title)}`,`
      <div class="walk-head"><span class="walk-num"></span><span class="walk-timeline"></span></div>
      <div class="walk-question ${topic}">${esc(q.q)}</div>
      <div class="walk-visual"></div>
      <div role="status" class="walk-caption"></div>
      <div class="walk-tools">
        <button data-walk="prev" class="light-btn" aria-label="Föregående steg">${ico('play')}<span>Bakåt</span></button>
        <button data-walk="play" class="action"></button>
        <button data-walk="next" class="light-btn" aria-label="Nästa steg"><span>Nästa</span>${ico('play')}</button>
      </div>
      <button class="text-btn walk-back" data-do="close">Tillbaka till facit</button>`,'');
    go(0,!matchMedia('(prefers-reduced-motion:reduce)').matches);
    here('[data-walk="play"]').focus({preventScroll:true});
  }
  dialog.addEventListener('close',()=>{if(!dialog.open) clean();});
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && player?.playing && dialog.open) toggle();
  });
  dialog.addEventListener('click',e=>{
    const action=e.target.closest('button[data-walk]')?.dataset.walk;
    if (!player || !action) return;
    if(action==='play') toggle();
    else go(player.index+(action==='next'?1:-1));
  });
  document.addEventListener('keydown',e=>{
    if (!player || !dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (['ArrowLeft','ArrowRight',' '].includes(e.key)) {
      e.preventDefault();
      if (e.key===' ') toggle();
      else go(player.index+(e.key==='ArrowRight'?1:-1));
    }
  });
  return {button,open,frames};
})();
