'use strict';
// Varje pussel har samma bräde på alla enheter. Spelaren redigerar en kort
// sträng lokalt. Värden kontrollerar dragens giltighet och räknar själv ut resultatet.
const Workshop = (() => {
  const items = [];
  const digits = '0123456789abcdefghijklmnp';
  const unpack = value => Array.from(value,c=>digits.indexOf(c));
  const arr = (n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const repeat = (n,fn)=>arr(n,fn).join('');
  const xy = (i,w)=>'ABCDEFG'[i%w]+(1+Math.floor(i/w));
  function adjacent(i,j,w) {
    return Math.abs(Math.floor(i/w)-Math.floor(j/w))+Math.abs(i%w-j%w)===1;
  }
  function add(family,title,cat,maps,make) {
    maps.forEach((map,i)=>{
      const level = Math.floor(i/9)+1;
      const vary=v=>({id:'bygg-'+family+'-'+level+'-'+(i%9+1),level,stage:Math.floor(i/3)%3,
        family,title,cat,interactive:true,vary,...make(...changedMap(family,map,v,i),v)});
      items.push(vary(0));
    });
  }
  function shuffle(list,seed) {
    const copy=[...list];
    for(let i=copy.length-1;i>0;i--) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const j=Math.floor((i+1)*seed/4294967296);
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function changedMap(family,map,v,i) {
    if (!v || family==='words') return map;
    if (family==='queue') {
      const [solution,animals,clues]=map;
      const order=shuffle(arr(animals.length,k=>k),v*4219+i*3989);
      const key=k=>order.indexOf(Number(k));
      const newList=order.map(k=>(animals[k]+v)%beasts.length);
      const rules=clues.map(([op,a,b])=>op+key(a)+(op==='p'?b:key(b)));
      return [[...solution].map(key).join(''),newList,shuffle(rules,v*1789+i)];
    }
    if (family==='fruit') {
      // Flytta alla priser lika långt. Differenser förblir positiva och varje rad är lösbar.
      const [a,b,c,lines,last]=map;
      const shift=1+(v-1)%4;
      return [a+shift,b?b+shift:0,c?c+shift:0,lines,last];
    }
    // Tre symmetriska nybörjarbanor ser likadana ut i spegeln.
    // Växla med en bana som kräver lika många tryck.
    if (family==='lights' && [1,6,8].includes(i) && (v&4)) map=lightsMaps[i-1];
    const [w,h,first,second,third,fourth]=map;
    const flipX=!!(v&1), flipY=!!(v&2);
    const index=n=>{
      const x=n%w,y=Math.floor(n/w);
      return (flipY?h-1-y:y)*w+(flipX?w-1-x:x);
    };
    const path=s=>unpack(s).map(i=>digits[index(i)]).join('');
    if (family==='trail') {
      // Omvänd färdriktning ger ytterligare en lösbar bana.
      const route=path(first);
      return [w,h,v&4?[...route].reverse().join(''):route,path(second),path(third)];
    }
    if (family==='lights') {
      let mask=0;
      for(let j=0;j<w*h;j++) if(first&(1<<j))mask|=1<<index(j);
      return [w,h,mask,path(second)];
    }
    // Spegla både rutornas platser och rörens öppningar. IN ska alltid vara till vänster.
    function transform(layout) {
      return repeat(w*h,k=>{
        let m=digits.indexOf(layout[index(k)]);
        if(flipX)m=(m&5)|((m&2)<<2)|((m&8)>>2);
        if(flipY)m=(m&10)|((m&1)<<2)|((m&4)>>2);
        return digits[m];
      });
    }
    const start=index(flipX?second:first),end=index(flipX?first:second);
    const solution=transform(fourth);
    let initial=transform(third);
    if(v>=4) {
      const turns=(v>>2);
      initial=unpack(initial).map((mask,j)=>{
        if(mask && (j+v)%3===0)mask=((mask<<turns)|(mask>>(4-turns)))&15;
        return digits[mask];
      }).join('');
      if(initial===solution)initial=transform(third);
    }
    return [w,h,start,end,initial,solution];
  }
  const glyph = body=>`<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#241b46" stroke-linejoin="round" stroke-linecap="round" stroke-width="3">${body}</svg>`;
  const rocket = glyph('<g transform="rotate(42 32 32)"><path d="M25 42Q12 50 32 61q18-12 7-19" fill="#ff9d51"/><path d="M27 27Q9 32 12 50l18-9h5l17 9Q56 28 35 27Z" fill="#ff789b"/><path d="M32 3Q13 19 24 45h16Q51 19 32 3Z" fill="#fffbed"/><circle cx="32" cy="25" r="6" fill="#59d1fe"/><path d="M25 14h14M24 39h16"/></g>');
  const rock = glyph('<path d="M6 38 14 17 31 8l17 6 11 19-9 17-21 7-18-8Z" fill="#a898ce"/><path d="m8 39 22 7 19-7 9-9-5 15-17 11-21-5Z" fill="#7764a9" stroke="none"/><circle cx="26" cy="23" r="6" fill="#73609a"/><circle cx="43" cy="35" r="4" fill="#73609a"/>');
  const starIcon = glyph('<path d="M32 4 41 21 60 24 46 38 50 57 32 48 14 57 18 38 4 24 23 21Z" fill="#ffda3d"/><path d="M26 30v5m12-5v5"/><path d="m20 27 7-1 4-7" stroke="white"/>');
  const planet = glyph('<circle cx="32" cy="32" r="21" fill="#7ce7cd"/><path d="M19 24h21m-9 19h12" stroke="#1db793" stroke-width="5"/><path d="M12 33C-18 59 70 33 53 24 91 29-19 73 12 33Z" fill="#ffd34e" stroke="#fff4c2"/><path d="M50 4v9m-4-4h8" stroke="#fff"/>');
  const lamp = glyph('<path d="M24 45c0-9-10-10-10-22a18 18 0 0 1 36 0c0 11-10 14-10 22Z" fill="var(--glass)"/><path d="m27 43-3-15 8 6 8-6-4 15M24 45h16v10H24Zm6 14h5" fill="#fff9cd"/><path d="M21 21q0-5 7-8" stroke="white"/>');
  const cell = (play,i,label,inside,cls='',active=false)=>play?
    `<button type="button" class="wk-cell ${cls}" data-build="${i}" aria-label="${esc(label)}" aria-pressed="${active}">${inside}</button>`:
    `<span class="wk-cell ${cls}" role="img" aria-label="${esc(label)}">${inside}</span>`;
  const grid = (type,w,h,body,axes=false)=>`<div class="wk-grid wk-${type}" style="--w:${w};--h:${h}">${repeat(w*h,i=>body(i)+(axes&&i<w?`<i class="wk-col" style="left:${(i+.5)*100/w}%">${'ABCDE'[i]}</i>`:'')+
    (axes&&i%w===0?`<i class="wk-rowmark" style="top:${(i/w+.5)*100/h}%">${i/w+1}</i>`:''))}</div>`;
  const badge = n=>`<b class="wk-n">${n}</b>`;
  const caption = t=>`<div class="wk-cap">${esc(t)}</div>`;

  // En pausbar bild per steg. Allt hämtas från just den variant som spelades.
  const gold='#ffda3d', mint='#89efcd', outline='#241b46';
  const box=(x,y,w,h,fill,r=10,stroke=outline,line=2.6)=>
    `<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${line}"/>`;
  const txt=(x,y,str,size=25,fill=outline,cls='')=>
    `<text class="${cls}" x="${x}" y="${y+size*.34}" font-size="${size}" fill="${fill}">${esc(str)}</text>`;
  const number=(x,y,n)=>box(x,y,27,27,'#fffbee',14)+txt(x,y,n,18);
  const place=(x,y,body)=>`<g transform="translate(${x} ${y})">${body}</g>`;
  const pic=(art,x,y,size)=>art?art.replace('<svg ',`<svg x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}" overflow="hidden" `):'';
  const motion=(name,body,wait=0,style='')=>`<g class="wp-${name}" style="--wait:${wait}s;${style}">${body}</g>`;
  function frame(w,h,caption,body){
    return {caption,html:`<svg xmlns="http://www.w3.org/2000/svg" class="wk-story" role="img" aria-label="${esc(caption)}" viewBox="0 0 ${w} ${h}">${body}</svg>`};
  }
  const trailMaps = [
    [4,3,"9567b","1a","5"],
    [4,3,"56210","48","6"],
    [4,3,"456a9","1b","5"],
    [4,3,"673210","45","3"],
    [4,3,"48956a","17","6"],
    [4,3,"b76a98","54","6"],
    [4,3,"ba98451","60","a9"],
    [4,3,"b765401","a9","64"],
    [4,3,"b765984","0a","86"],
    [4,4,"98456732","c10","86"],
    [4,4,"a9562104","7ef","09"],
    [4,4,"73265401","adc","24"],
    [4,4,"15489aedc","f20","e4"],
    [4,4,"0459defba","176","b5"],
    [4,4,"fea621045","78d","e1"],
    [4,4,"37ba651048","c92","045"],
    [4,4,"dc89512376","fba","c97"],
    [4,4,"efb76a9840","c5d","64a"],
    [5,4,"abchid87234","f6eg","bh7"],
    [5,4,"98dihgfa56b","7c1e","d6i"],
    [5,4,"38dihgb6105","e9c7","18h"],
    [5,4,"ije98dchgbaf","2046","d9j"],
    [5,4,"10567238dchg","j4ia","2h0"],
    [5,4,"216bafghc78d","5i9j","ag1"],
    [5,4,"je9438dc765ab","igh1","9ac7"],
    [5,4,"ije9432105ab6","hg87","2j09"],
    [5,4,"432165afghcdi","0ejb","fdg1"]
  ];
  const pipesMaps = [
    [3,3,0,2,"9065c9390","c06569390"],
    [3,3,6,5,"00066c939","0006c6939"],
    [3,3,0,2,"c0650a359","c065053a9"],
    [3,3,0,5,"a30059069","ac0056039"],
    [3,3,6,2,"696533c00","6c6539900"],
    [3,3,0,8,"6003a3006","c003ac003"],
    [3,3,0,8,"a5c9a935a","aac6a93aa"],
    [3,3,3,2,"06ac6cca6","06ac3c3a9"],
    [3,3,3,5,"03c599000","06ca93000"],
    [4,3,4,7,"9c0093cc006c","6c0093c60039"],
    [4,3,8,11,"6a563a6aaa93","6aac3ac5aa93"],
    [4,3,8,11,"000006a3530c","000006aca903"],
    [4,3,8,7,"0cc063ca6000","06c0693a9000"],
    [4,3,4,3,"6c0cca0503ac","6c06950503a9"],
    [4,3,4,11,"06c0355096ca","06c0c550393a"],
    [4,3,8,11,"0000cc693696","00006c6c9393"],
    [4,3,8,7,"0630c3a6c039","06c069569039"],
    [4,3,4,7,"66696a560390","6c6c95530390"],
    [4,4,8,3,"069c336990000000","06c6693990000000"],
    [4,4,8,11,"cac0a99096a50000","6ac0569093aa0000"],
    [4,4,8,7,"06c00565c9c0c590","06c0053ac3c03a90"],
    [4,4,0,15,"a5906350ac90caaa","aac06c5053903aaa"],
    [4,4,4,3,"069665c3c6000000","06c6c53939000000"],
    [4,4,12,15,"00000c59050a5c03","000006ac0505a903"],
    [4,4,12,15,"009300a56c55c6c6","006c00556c559393"],
    [4,4,0,11,"5a5ccaa9a63c9939","aaac6aa956c63939"],
    [4,4,12,11,"6c9c5c9a6a66aac0","6c6c53953ac3aa90"]
  ];
  const lightsMaps = [
    [3,3,23,"1"],
    [3,3,186,"4"],
    [3,3,11,"0"],
    [3,3,223,"16"],
    [3,3,28,"01"],
    [3,3,291,"15"],
    [3,3,365,"35"],
    [3,3,156,"24"],
    [3,3,455,"17"],
    [4,3,3408,"8a"],
    [4,3,2182,"27"],
    [4,3,3239,"1b"],
    [4,3,1150,"289"],
    [4,3,3169,"48a"],
    [4,3,2389,"46b"],
    [4,3,845,"028"],
    [4,3,2804,"257"],
    [4,3,1931,"139"],
    [4,4,20932,"69d"],
    [4,4,18646,"56a"],
    [4,4,16945,"4cd"],
    [4,4,8696,"2569"],
    [4,4,28889,"135d"],
    [4,4,42354,"5cde"],
    [4,4,36910,"29acf"],
    [4,4,52745,"0356f"],
    [4,4,40821,"1238b"]
  ];

  add('trail','Stjärnjakten','rum',trailMaps,(w,h,example,walls,stars)=>{
    const start=example[0], end=example.at(-1), steps=example.length-1;
    const valid=s=>s.length===steps+1 && s[0]===start && new Set(s).size===s.length &&
      unpack(s).every((n,i,a)=>n>=0 && n<w*h && !walls.includes(s[i]) && (!i||adjacent(a[i-1],n,w)));
    const right=s=>valid(s) && s.endsWith(end) && [...stars].every(k=>s.includes(k));
    const direction=(a,b)=>a-b===1?'←':b-a===1?'→':b<a?'↑':'↓';
    return {
      q:`Ta alla stjärnor och landa på planeten med exakt ${steps} steg.`,
      guide:'Tryck på en ruta i taget. Gå rakt, aldrig snett eller över samma ruta två gånger.',
      hint:'Räkna också bakåt från planeten. Vilken stjärna behöver du ta sist?',
      why:`Gå från raketen så här  ${unpack(example).slice(1).map((b,i)=>direction(digits.indexOf(example[i]),b)).join(' ')}. Då slipper du både stenarna och att korsa ditt eget spår.`,
      initial:start,example,valid,right,
      walkthrough(){
        const path=unpack(example), to=b=>[b%w*72+36,Math.floor(b/w)*72+36];
        const picture=(last,prev,caption)=>{
          const ground=repeat(w*h,i=>{
            const key=digits[i],at=example.indexOf(key),[x,y]=to(i);
            const art=key===start?rocket:key===end?planet:walls.includes(key)?rock:stars.includes(key)?starIcon:'';
            const square=box(x,y,66,66,walls.includes(key)?'#1b153c':'#594598',11,'#7463bd',1.5);
            const active=at>=0&&at<=last;
            const lit=active?box(x,y,66,66,'#b3f4fd',11,at===last?gold:'#fff',at===last?4:1.6):'';
            const icon=pic(art,x,y,53);
            const focus=(!last&&stars.includes(key))||(at===last&&art);
            return square+(at>prev&&lit?motion('add',lit,(at-prev)*.22):lit)+
              (focus?motion('pop',icon,(last-prev)*.22):icon);
          });
          const route=path.slice(1,last+1).map((b,j)=>{
            const a=path[j],[x,y]=to(a), [u,v]=to(b);
            const wait=(j-prev)*.22, dx=(u-x)/72,dy=(v-y)/72;
            const spine=`<path d="M${x+24*dx} ${y+24*dy}L${u-24*dx} ${v-24*dy}" pathLength="1" stroke="#1469aa" stroke-linecap="round" stroke-width="8" ${j>=prev?`class="wp-draw" style="--wait:${wait}s"`:''}/>`;
            const tag=stars.includes(example[j+1])||j+1===steps;
            const mark=tag?number(u+20,v+19,j+1):txt(u,v,j+1,29);
            return spine+(j>=prev?motion('pop',mark,wait+.17):mark);
          }).join('');
          return frame(72*w+12,72*h+12,caption,box(36*w+6,36*h+6,72*w+10,72*h+10,'#251c54',16)+place(6,6,ground+route));
        };
        const frames=[picture(0,0,'Planera vägen via stjärnorna. Spara planeten till sista steget.')];
        let prev=0;
        for(let i=1;i<=steps;i++){
          if(!stars.includes(example[i]) && i<steps && i-prev<4)continue;
          const arrows=path.slice(prev+1,i+1).map((b,j)=>direction(path[prev+j],b)).join(' ');
          const left=steps-i, n=[...stars].filter(k=>example.indexOf(k)<=i).length;
          const note=!left?`Framme på exakt ${steps} steg! Vi har tagit alla stjärnor utan att korsa spåret.`:
            stars.includes(example[i])?`Stjärna ${n} av ${stars.length}! Nu har vi ${left===1?'ett':left} steg kvar.`:
            `Gå runt stenarna och undvik de blå rutorna. ${left} steg kvar.`;
          frames.push(picture(i,prev,arrows+'   '+note));
          prev=i;
        }
        return frames;
      },
      move(s,i) {
        const c=digits[i],at=s.indexOf(c);
        if (at!==-1) return s.slice(0,at+1);
        return i>=0 && i<w*h && s.length<=steps && !walls.includes(c) && !s.endsWith(end) &&
          adjacent(digits.indexOf(s.at(-1)),i,w) ? s+c : s;
      },
      describe:s=>`${s.length-1} av ${steps} steg · ${[...stars].filter(k=>s.includes(k)).length} av ${stars.length} stjärnor`,
      render(s,play,solved) {
        return grid('space',w,h,i=>{
          const key=digits[i],j=s.indexOf(key),used=j!==-1;
          const name=key===start?'Start':key===end?'Planet':walls.includes(key)?'Sten':stars.includes(key)?'Stjärna':'Tom';
          const art=key===start?rocket:key===end?planet:walls.includes(key)?rock:stars.includes(key)?starIcon:'';
          const content=used && !art?`<strong>${j}</strong>`:art+(used&&j?badge(j):'');
          return cell(play,i,xy(i,w)+' '+name+(used?', steg '+j:''),content,(used?'lit ':'')+
            (j===s.length-1?'at ':'')+(walls.includes(key)?'rock':''),used);
        })+(solved?'':caption(this.describe(s)+(s.endsWith(end)&&s.length<=steps?' · Backa ett steg!':'')));
      }
    };
  });

  // Fyra bitar motsvarar öppningarna norr, öster, söder och väster.
  const sides=[1,2,4,8], opposite=dir=>((dir<<2)|(dir>>2))&15;
  function pipePic(mask,water) {
    const ends=['32 -3','67 32','32 67','-3 32'];
    const d=sides.map((side,j)=>mask&side?'M32 32L'+ends[j]:'').join('');
    return glyph(`<path d="${d}" stroke-width="31"/><path d="${d}" stroke="${water?'#44d6f9':'#af9dd8'}" stroke-width="24"/><path d="${d}" stroke="${water?'#c3f6ff':'#e6ddfa'}" stroke-width="8"/><circle cx="32" cy="32" r="6" fill="${water?'#fff':'#c7b1ee'}" stroke="none"/>`);
  }
  add('pipes','Rörmokaren','rum',pipesMaps,(w,h,start,end,initial,example)=>{
    function flow(s) {
      const connected=new Set(),tiles=unpack(s);
      let i=start,from=8;
      while (!connected.has(i) && tiles[i]&from) {
        connected.add(i);
        const dir=tiles[i]^from;
        if (i===end && dir===2) return {connected,exit:true};
        const next=i+[-w,1,w,-1][sides.indexOf(dir)];
        if(next<0||next>=w*h||!adjacent(i,next,w)) break;
        from=opposite(dir);
        i=next;
      }
      return {connected,exit:false};
    }
    const valid=s=>s.length===initial.length && unpack(s).every((v,i)=>initial[i]==='0'?v===0:
      '5a'.includes(initial[i])?[5,10].includes(v):[3,6,9,12].includes(v));
    const count=initial.replaceAll('0','').length;
    return {
      q:'Led vattnet från IN till UT genom alla rör.',
      guide:'Tryck på ett rör för att vrida det ett kvarts varv. Vattnet blir blått.',
      hint:'Börja med hörnen. Ett rör får aldrig sluta mot en kant utan öppning.',
      why:`Följ det blå spåret från vänster. Varje rör måste möta nästa öppning. Här går vattnet genom alla ${count} rör innan det rinner ut.`,
      initial,example,valid,
      walkthrough(){
        // Gå i vattnets ordning. Vridningarna härleds från samma drag som på mobilen.
        const route=[...flow(example).connected];
        const picture=(s,caption,turn=-1,n=0,finish=false)=>{
          const connected=[...flow(s).connected];
          const cells=unpack(s).map((mask,i)=>{
            const x=i%w*68+34,y=Math.floor(i/w)*68+34;
            const edge=box(0,0,66,66,'#7361b7',9,'#433273',2);
            if(!mask)return place(x,y,box(0,0,14,14,'#9682dd',7));
            const dry=pic(pipePic(mask,false),0,0,68);
            const wet=pic(pipePic(mask,true),0,0,68);
            const index=connected.indexOf(i);
            const from=connected.indexOf(turn);
            const part=index<0?dry:finish||from>=0&&index>=from?
              dry+motion('add',wet,finish?index*.075:(index-from)*.07+.31*n):wet;
            // Centrera rotationen i rutan, även för en böj med två korta armar.
            const piece=turn===i?motion('turn',edge+part,0,`--angle:${-90*n}deg;--duration:${.31*n}s`)+
              box(0,0,62,62,'none',10,gold,5):edge+part;
            const tag=i===start?box(-56,0,41,33,'#86eaff',8)+txt(-56,0,'IN',19):
              i===end?box(56,0,41,33,finish?mint:gold,8)+txt(56,0,'UT',19):'';
            return place(x,y,piece+tag);
          }).join('');
          return frame(w*68+100,h*68+16,caption,box(w*34+50,h*34+8,w*68+10,h*68+10,'#433273',14)+place(50,8,cells));
        };
        let s=initial;
        const frames=[picture(s,'Börja vid IN. Följ öppningarna och leta efter första stoppet.')];
        for(const [j,i] of route.entries()){
          if(s[i]===example[i])continue;
          let n=0;
          while(s[i]!==example[i]&&n<3){s=this.move(s,i);n++;}
          const target=j===route.length-1?'mot UT':({'1':'åt höger','-1':'åt vänster'})[route[j+1]-i]||
            (route[j+1]<i?'uppåt':'nedåt');
          const times=['','en gång','två gånger','tre gånger'][n];
          const input=!j?'från IN':({'1':'från höger','-1':'från vänster'})[route[j-1]-i]||
            (route[j-1]<i?'uppifrån':'nerifrån');
          frames.push(picture(s,`Tryck ${times} på det markerade röret. Vattnet kommer ${input} och ska ${target}.`,i,n));
        }
        frames.push(picture(s,`Följ det blå spåret. Vattnet går genom alla ${count} rör och når UT!`,-1,0,true));
        return frames;
      },
      right(s){if(!valid(s))return false; const f=flow(s);return f.exit && f.connected.size===count;},
      move(s,i){const mask=digits.indexOf(s[i]);return !mask?s:s.slice(0,i)+digits[(mask*2%16)+(mask>>3)]+s.slice(i+1);},
      describe(s){return `${flow(s).connected.size} av ${count} rör har vatten`;},
      render(s,play,solved) {
        const {connected}=flow(s),tiles=unpack(s);
        return grid('pipes',w,h,i=>{
          const active=connected.has(i),mask=tiles[i];
          if (!mask) return '<span class="wk-rivet" aria-hidden="true"></span>';
          const desc=sides.map((bit,j)=>mask&bit?['upp','höger','ner','vänster'][j]:'').filter(Boolean).join(' och ');
          const label=xy(i,w)+(i===start?' in':i===end?' ut':'')+', '+desc+(active?', vatten':'');
          return cell(play,i,label,pipePic(mask,active)+(i===start?'<b class="wk-in">IN</b>':i===end?'<b class="wk-out">UT</b>':''),'pipe',active);
        })+(solved?'':caption(this.describe(s)));
      }
    };
  });

  add('lights','Ljuslabbet','logik',lightsMaps,(w,h,off,example)=>{
    const masks=arr(w*h,i=>arr(w*h,j=>i===j||adjacent(i,j,w)?1<<j:0).reduce((a,b)=>a|b,0));
    const dark=s=>unpack(s).reduce((a,b)=>a^masks[b],off);
    const valid=s=>s.length===example.length&&unpack(s).every(i=>i>=0 && i<w*h);
    const names=unpack(example).map(i=>xy(i,w));
    return {
      q:`Tänd alla lampor med ${example.length===1?'ett enda tryck':example.length+' tryck'}.`,
      guide:'Tryck på en lampa. Den och grannarna rakt ovanför, under och på sidorna växlar mellan tänt och släckt.',
      hint:`Börja med ${names[0]}. Lampor som påverkas två gånger återgår till hur de var från början.`,
      why:`Tryck på ${names.join(' → ')}. Varje mörk lampa växlar ett udda antal gånger. De redan tända växlar ett jämnt antal gånger eller inte alls.`,
      initial:'',example,valid,right:s=>valid(s)&&dark(s)===0,
      walkthrough(){
        const sequence=unpack(example);
        const picture=(j,caption)=>{
          const s=example.slice(0,j),now=dark(s),pressed=sequence[j-1];
          const before=pressed===undefined?now:dark(s.slice(0,-1));
          const cells=repeat(w*h,i=>{
            const x=i%w*74+36,y=Math.floor(i/w)*74+36;
            const coords=(i<w?txt(x,-10,'ABCD'[i],23):'')+(i%w===0?txt(-12,y,i/w+1,23):'');
            const light=mask=>{
              const on=!(mask&(1<<i));
              return box(0,0,68,68,on?gold:'#9e8aca',13)+
                `<g style="--glass:${on?'#fffbd7':'#6f6093'}">${pic(lamp,0,0,59)}</g>`;
            };
            const affected=(before^now)&(1<<i), k=s.indexOf(digits[i]);
            const center=i===pressed;
            const body=affected?light(before)+motion('light',light(now),center?.12:.29)+
              box(0,0,64,64,'none',11,center?'#f34388':'#fff',center?6:3):light(now);
            return coords+place(x,y,body+(k>=0?number(23,22,k+1):''));
          });
          return frame(w*74+42,h*74+42,caption,
            box(w*37+31,h*37+31,w*74+12,h*74+12,'#4b3488',18)+place(31,31,cells));
        };
        const frames=[picture(0,'Ett tryck växlar lampan och grannarna i ett kors. Lampor snett intill ändras inte.')];
        sequence.forEach((i,j)=>{
          const before=dark(example.slice(0,j));
          const change=arr(w*h,k=>k).filter(k=>masks[i]&(1<<k));
          const gain=change.filter(k=>before&(1<<k)).length,loss=change.length-gain;
          const message=loss? `${gain} tänds och ${loss} släcks. De släckta lamporna kan tändas igen.`:
            `Alla ${gain} markerade lampor tänds.`;
          frames.push(picture(j+1,`Tryck på ${names[j]}. ${message}`));
        });
        frames.push(picture(sequence.length+1,sequence.length===1?'Alla lyser! Ett tryck nådde precis de lampor som var släckta.':
          'Alla lyser! Två växlingar av samma lampa tar ut varandra.'));
        return frames;
      },
      move(s,i){return i>=0&&i<w*h&&s.length<example.length?s+digits[i]:s;},
      describe:s=>`${s.length} av ${example.length} tryck`,
      render(s,play,solved) {
        const unlit=dark(s);
        return grid('lights',w,h,i=>{
          const on=!(unlit&(1<<i)), at=s.lastIndexOf(digits[i]);
          return cell(play,i,xy(i,w)+(on?', tänd':', släckt'),lamp+(at<0?'':badge(at+1)),on?'on':'off',on);
        },true)+(solved?'':caption(this.describe(s)));
      }
    };
  });
  const queues=[
    ["210",[2,7,1],["b20","p11"]],
    ["021",[3,5,1],["a02","p00"]],
    ["120",[2,3,1],["b20","p21"]],
    ["120",[6,0,7],["c01","b12"]],
    ["021",[4,5,0],["a21","p12"]],
    ["021",[4,5,3],["p00","a21"]],
    ["210",[2,4,0],["b20","a21"]],
    ["201",[5,1,6],["a01","b21"]],
    ["120",[2,6,1],["a20","a12"]],
    ["1032",[1,4,3,6],["a32","b02","b10"]],
    ["3021",[4,3,1,5],["p13","a30","d12"]],
    ["3102",[4,6,1,2],["d02","a10","p30"]],
    ["2310",[2,0,6,1],["a10","a31","d23"]],
    ["0321",[2,5,4,3],["p22","b32","b03"]],
    ["3210",[2,5,7,0],["b32","b21","p12"]],
    ["0312",[0,4,1,2],["c23","a12","b02"]],
    ["2103",[1,3,5,4],["d03","p02","a10"]],
    ["1302",[2,5,1,6],["b30","p10","c01"]],
    ["40321",[5,4,1,0,3],["d23","d04","p40","a21"]],
    ["01432",[5,1,3,4,6],["b03","a01","p42","c24"]],
    ["40132",[1,5,3,4,7],["p01","b32","a40","b13"]],
    ["04312",[4,0,3,5,2],["e41","b32","b01","a43"]],
    ["32014",[0,1,5,6,3],["d23","b14","e21","a01"]],
    ["24301",[2,3,6,4,7],["b21","e31","a43","c04"]],
    ["02143",[3,2,6,5,4],["d12","b43","d34","d14","b02"]],
    ["02431",[1,6,5,0,4],["d13","b43","b31","b02","c04"]],
    ["10432",[0,7,4,6,5],["b42","b03","c03","b10","a04"]]
  ];

  // Brickor flyttas med tryck så det också går att spela med tangentbord.
  const slotLine=(values,s,prefix,play,letters=false)=>{
    const row=(inside,cls)=>`<div class="wk-tiles ${cls}">${inside}</div>`;
    const bank=repeat(values.length,i=>{
      const used=s.includes(String(i));
      const text=values[i];
      return play?`<button type="button" class="wk-tile" data-build="${i}" aria-label="${esc(prefix[i])}" ${used?'disabled':''}>${esc(text)}</button>`:`<span class="wk-tile">${esc(text)}</span>`;
    });
    const target=repeat(values.length,i=>`<span class="wk-tile ${s[i]?'filled':'empty'}" aria-label="${s[i]?esc(prefix[+s[i]]):'Plats '+(i+1)}">${s[i]?esc(values[+s[i]]):letters?'·':i+1}</span>`);
    return `<div class="wk-order ${letters?'wk-letters':''}" style="--n:${values.length}">${row(target,'target')}${!play&&s.length===values.length?'':row(bank,'bank')}</div>`;
  };
  function uniqueOrder(n) {
    return {
      initial:'',
      valid:s=>s.length===n && new Set(s).size===n && unpack(s).every(i=>i>=0 && i<n),
      move(s,i){return s.includes(String(i))||i<0||i>=n?s:s+i;}
    };
  }
  const beasts=['🐶','🐸','🦊','🐼','🐵','🐷','🐨','🐱'];
  const names=['Hunden','Grodan','Räven','Pandan','Apan','Grisen','Koalan','Katten'];
  add('queue','Djurkön','logik',queues,(example,list,clues)=>{
    const figures=list.map(i=>beasts[i]),animals=list.map(i=>names[i]);
    function clueText([code,i,j]) {
      const first=animals[i],other=animals[j].toLowerCase();
      return {
        p:`${first} står på plats ${+j+1}.`,
        a:`${first} står precis före ${other}.`,
        b:`${first} står före ${other}.`,
        c:`Ett djur står mellan ${first.toLowerCase()} och ${other}.`,
        d:`${first} och ${other} står intill varandra.`,
        e:`${first} står två platser före ${other}.`
      }[code];
    }
    const rules=`<ul class="wk-rules">${clues.map(c=>`<li>${clueText(c)}</li>`).join('')}</ul>`;
    const strongest=clues.find(c=>c[0]==='p')||clues.find(c=>'ae'.includes(c[0]))||clues[0];
    const reason=strongest[0]==='p'?'Fyll först i den plats du vet säkert.':
      strongest[0]==='a'?'Tänk på paret som ett paket.':strongest[0]==='e'?'Lämna bara en lucka mellan de två.':
      'Testa ett par i taget och flytta det tills alla ledtrådar passar.';
    const describe=s=>[...s].map(i=>figures[i]).join(' ');
    return {
      ...uniqueOrder(list.length),example,
      q:'I vilken ordning står djuren i kön?',
      guide:'Tryck på djuren från första till sista plats. Kön börjar till vänster.',
      hint:`${clueText(strongest)} ${reason}`,
      why:`${animals[example[0]]} står först och ${animals[example.at(-1)].toLowerCase()} sist. ${clueText(strongest)} ${reason}`,
      describe,right:s=>s===example,
      walkthrough(){
        // Stryk alla köer som bryter mot en ledtråd. En enda möjlig figur i en
        // kolumn betyder att dess plats är säker även om flera köer återstår.
        function permutations(s) {
          if(!s.length)return [''];
          return [...s].flatMap(c=>permutations(s.replace(c,'')).map(rest=>c+rest));
        }
        function matches(s,[op,a,b]){
          const pos=s.indexOf(a), delta=s.indexOf(b)-pos;
          return {p:pos===+b,a:delta===1,b:delta>0,c:Math.abs(delta)===2,
            d:Math.abs(delta)===1,e:delta===2}[op];
        }
        const n=list.length, width=n*94+20;
        let possible=permutations(digits.slice(0,n));
        const options=()=>arr(n,i=>[...new Set(possible.map(order=>order[i]))]);
        const picture=(caption,before=[],clue='')=>{
          const columns=options().map((choices,i)=>{
            const fixed=choices.length===1;
            const symbol=(k,x,y,size)=>txt(x,y,figures[k],size,outline,'wp-animal');
            const up=before[i]||[], fresh=fixed&&up.length>1;
            const animals=fixed?symbol(choices[0],0,0,55):
              repeat(n,j=>{
                const k=String(j),x=(j%2-.5)*36,y=(Math.floor(j/2)-(Math.ceil(n/2)-1)/2)*38;
                if(!choices.includes(k))return up.includes(k)?motion('pop',place(x,y,
                  '<path d="M-8 -8L8 8M8 -8L-8 8" stroke="#c43267" stroke-width="5" stroke-linecap="round"/>'),.13):'';
                const involved=clue[1]===k||(clue[0]!=='p'&&clue[2]===k);
                const icon=symbol(k,x,y,29);
                return involved?motion('pop',box(x,y,35,35,gold,9,outline,1.7)+icon,.08*i):icon;
              });
            const panel=box(0,0,86,138,fixed?mint:'#ede8ff',15,outline,3)+animals;
            const changed=up.length>choices.length;
            return place(57+i*94,113,txt(0,-95,i+1,28)+
              (changed?motion(fresh?'pop':'light',panel,.07*i):panel));
          }).join('');
          const left=possible.length===1?'Bara en kö passar!':possible.length+' möjliga köer';
          const counter=motion('pop',box(width/2,215,238,38,gold,18)+txt(width/2,215,left,23),.32);
          return frame(width,240,caption,columns+counter);
        };
        const frames=[picture('Varje kolumn visar vilka djur som kan stå där. Vi tar en ledtråd i taget.')];
        for(const clue of [strongest,...clues.filter(c=>c!==strongest)]){
          const before=options();
          possible=possible.filter(s=>matches(s,clue));
          const after=options();
          const fixed=after.findIndex((a,i)=>a.length===1&&before[i].length>1);
          const tip=fixed>=0&&clue[0]!=='p'? ` Då måste ${animals[after[fixed][0]].toLowerCase()} stå på plats ${fixed+1}.`:
            possible.length===1?' Nu är alla platser klara!':clue===strongest?' '+reason:' Stryk köer som inte passar.';
          frames.push(picture(clueText(clue)+tip,before,clue));
        }
        return frames;
      },
      render(s,play,solved){return `<div class="wk-queue">${rules}${slotLine(figures,s,animals,play)}</div>`;}
    };
  });

  const wordFacts=[
    'Krabbans ben sitter på sidorna. Lyssna på det korta a-ljudet före dubbel-b.',
    'Månen är rund hela tiden. Det är den solbelysta delen vi ser som växer och krymper.',
    'Glas har ett s. Med två s får du något att äta i en strut!',
    'Ordet börjar med PIL. Då återstår bara O och T.',
    'När något stoppar ljuset bildas en skugga. Två g hör ihop mitt i ordet.',
    'En nyckels tänder måste passa i låset. Bokstäverna C och K brukar stå ihop.',
    'En raket skjuter gas bakåt för att själv ta fart framåt.',
    'En tumvante har ett eget rum för tummen och ett för de andra fyra fingrarna.',
    'Börja på B och varva sedan A och N. Du använder två av varje.',
    'IS och KUB blir ett sammansatt ord för en tärning av fruset vatten.',
    'REGN och BÅGE är två egna ord. Tillsammans beskriver de det färgglada fenomenet.',
    'En kompass har en magnetisk nål. Slutet PASS är också ett eget ord.',
    'Melodin är tonerna du känner igen även när någon annan nynnar dem.',
    'LÖS på slutet kan betyda att något saknas, precis som i hårlös och ärmlös.',
    'Ett ekolod skickar ut ljud och mäter hur lång tid det tar innan ekot kommer tillbaka.',
    'En fluga kan vara både en insekt och något man knyter runt halsen.',
    'Dela ordet i BOK och MÄRKE. Det är ett märke för en sida i boken.',
    'Fjärilens liv börjar med ett ägg. Sedan blir den larv, puppa och till slut fjäril.',
    'En siluett visar ytterkonturen. Prova att dela upp ordet i SI, LU och ETT.',
    'Läs KAJAK från höger. Det blir samma ord. Just sådana ord kallas palindrom.',
    'Horisonten är den skenbara linjen mellan himmel och hav. Börja med HORI och sätt sedan ihop S och ONT.',
    'PARA och PLY ger de två delarna. Det är paraplyets duk som håller regnet borta.',
    'LAB, Y och RINT får med alla bokstäver. En labyrint kan ha både falska vägar och återvändsgränder.',
    'I spegelsymmetri sammanfaller halvorna om du viker längs symmetrilinjen.',
    'En reflex kan både kasta tillbaka ljus och vara en automatisk reaktion i kroppen.',
    'Sätt ihop TIM och GLAS. I ett timglas mäter man tiden genom att låta sand rinna.',
    'Täljaren visar hur många delar vi räknar. I bråket 3/4 är det 3.'
  ];
  const words=[
    ['KRABBA','Jag går ofta i sidled och nyps med två klor.','Leta efter två likadana bokstäver bredvid varandra.'],
    ['MÅNE','Jag byter form på natthimlen och snurrar runt jorden.','Ordet börjar som ”mås”.'],
    ['GLASS','Jag bor i frysen men vill gärna sitta i en strut.','Det ska vara två s på slutet.'],
    ['PILOT','Vem styr ett flygplan?','Börja med det som flyger från en båge.'],
    ['SKUGGA','Jag följer efter dig i solen men försvinner i mörkret.','Två g vill stå bredvid varandra.'],
    ['NYCKEL','Jag har tänder och vrider mig i ett lås.','De två första bokstäverna är motsatsen till gammal.'],
    ['RAKET','Jag lyfter med eld i svansen och kan resa till månen.','Börja med motsatsen till krokig.'],
    ['VANTE','Jag har plats för en tumme i ett eget litet rum.','Det rimmar på Dante.'],
    ['BANAN','Jag har ett gult skal som brukar få tecknade figurer att halka.','Bokstaven som bara finns en gång ska stå först.'],
    ['ISKUB','En liten frusen tärning för saftglaset.','Två ord i ett. Det första har två bokstäver.'],
    ['REGNBÅGE','Jag syns när solen lyser på droppar i luften.','Börja med vädret. Sluta med något böjt.'],
    ['KOMPASS','Min nål hjälper dig att hitta norr.','Leta efter två likadana bokstäver som avslutning.'],
    ['MELODI','Min tur av toner går att nynna, även utan text.','Prova att lägga ID baklänges sist.'],
    ['TANDLÖS','Vad är en haj som har tappat varenda gadd?','Slutet är motsatsen till fast.'],
    ['EKOLOD','Ett instrument som mäter djup med studsande ljud.','Börja med det du hör när du ropar mot en bergvägg.'],
    ['FLUGA','Samma ord kan surra i köket och sitta knutet runt halsen.','Det börjar likadant som ”flyga”.'],
    ['BOKMÄRKE','Jag håller reda på var du slutade läsa.','Dela upp i tre och fem bokstäver.'],
    ['FJÄRIL','Jag har varit både larv och puppa.','Två konsonanter följs av en prickig vokal.'],
    ['SILUETT','Du ser bara min mörka ytterform mot en ljus bakgrund.','Två t avslutar ordet.'],
    ['PALINDROM','Så kallas ett ord som är likadant baklänges, som kajak.','De tre sista bokstäverna bildar Italiens huvudstad.'],
    ['HORISONT','Där himlen ser ut att möta havet.','Den sista biten rimmar på front.'],
    ['PARAPLY','Jag fäller ut ett tak på ett skaft när regnet kommer.','Ordet slutar med en ensam vokal efter två konsonanter.'],
    ['LABYRINT','Mitt mål är ofta lättare att se än att nå. Jag har gott om återvändsgränder.','Början är en vanlig förkortning av laboratorium, med ett b.'],
    ['SYMMETRI','Två spegelvända halvor är ett exempel på detta.','Börja med en syssla som kräver nål och tråd.'],
    ['REFLEX','Jag kan sitta på jackan i mörkret eller få knät att rycka.','Det finns ett ovanligt kryss på slutet.'],
    ['TIMGLAS','Min sand rinner från den ena halvan till den andra medan tiden går.','Sista delen kan man dricka ur.'],
    ['TÄLJARE','I ett bråk står jag ovanför strecket.','Första delen är något man kan göra med en kniv och en pinne.']
  ];
  // Välj en bit som passar ledtråden. Börja ibland mitt i ordet eller på slutet.
  const pieces={
    KRABBA:'BB KRA A',MÅNE:'MÅ NE',GLASS:'SS GLA',PILOT:'PIL OT',SKUGGA:'GG SKU A',
    NYCKEL:'NY CK EL',RAKET:'RAK ET',VANTE:'V ANTE',BANAN:'B AN AN',
    ISKUB:'IS KUB',REGNBÅGE:'REGN BÅGE',KOMPASS:'SS KOM PA',MELODI:'DI MELO',
    TANDLÖS:'LÖS TAND',EKOLOD:'EKO LOD',FLUGA:'FL UG A',BOKMÄRKE:'BOK MÄRKE',
    FJÄRIL:'FJÄ RIL',SILUETT:'TT SI LUE',PALINDROM:'ROM PAL IND',HORISONT:'ONT HORI S',
    PARAPLY:'PLY PARA',LABYRINT:'LAB Y RINT',SYMMETRI:'SY MM ETRI',REFLEX:'X RE FLE',
    TIMGLAS:'GLAS TIM',TÄLJARE:'TÄLJA RE'
  };
  add('words','Ordbygget','ordlek',words,(word,q,hint,v)=>{
    // Lika bokstäver får byta plats även i det rätta svaret.
    const symbols=Array.from(word);
    const order=arr(word.length,i=>i).sort((a,b)=>Math.sin((a+1)*word.charCodeAt(a))-Math.sin((b+1)*word.charCodeAt(b)));
    const shuffled=v?shuffle(symbols,v*24551+word.charCodeAt(0)):order.map(i=>symbols[i]);
    if(shuffled.join('')===word)shuffled.push(shuffled.shift());
    const available=shuffled.slice();
    const example=symbols.map(letter=>{const i=available.indexOf(letter);available[i]='';return i;}).join('');
    const describe=s=>[...s].map(i=>shuffled[i]).join('');
    return {
      ...uniqueOrder(word.length),q,hint,example,describe,
      guide:'Tryck på bokstäverna i rätt ordning. Använd alla en gång.',
      why:wordFacts[words.findIndex(row=>row[0]===word)],
      walkthrough(){
        const n=word.length, width=n*61+20, x=i=>40+i*61;
        const placed=new Set();
        const picture=(caption,current=[])=>{
          const tile=(i,y,text,fill)=>box(x(i),y,54,68,fill,10)+txt(x(i),y,text,36);
          const slots=repeat(n,i=>{
            const src=example.indexOf(String(i));
            const bank=placed.has(src)?tile(i,161,'','#e9dff9'):tile(i,161,shuffled[i],gold);
            return bank+(placed.has(i)&&!current.includes(i)?tile(i,46,symbols[i],mint):tile(i,46,'·','#fffdf3'));
          });
          const moving=current.map((i,j)=>motion('move',tile(i,46,symbols[i],mint),j*.15,
            `--x:${x(+example[i])-x(i)}px;--y:115px`)).join('');
          return frame(width,207,caption,slots+moving);
        };
        const frames=[picture(hint)];
        let unused=word;
        for(const piece of pieces[word].split(' ')){
          const start=unused.indexOf(piece);
          const current=arr(piece.length,j=>j+start);
          current.forEach(i=>placed.add(i));
          unused=unused.replace(piece,'·'.repeat(piece.length));
          const where=start===0?'först':start+piece.length===n?'sist':`med början på plats ${start+1}`;
          const line=placed.size===n?`${word}! ${this.why}`:`Lägg ${piece} ${where}. Vilka bokstäver har du kvar?`;
          frames.push(picture(line,current));
        }
        return frames;
      },
      right(s){return this.valid(s) && describe(s)===word;},
      render(s,play){return slotLine(shuffled,s,shuffled,play,true);}
    };
  });

  const fruit=[
    glyph('<path d="M32 20Q5 7 6 33q4 30 25 21C48 64 66 29 52 19q-9-5-20 1Z" fill="#ff819c"/><path d="M32 22Q34 10 26 6m5 10Q47-2 51 9q-4 9-20 7" fill="#93d75d"/><path d="M15 31q0-6 7-6" stroke="white" stroke-width="4"/><path d="M27 33v4m13-4v4m-10 5q3 4 7 0"/>'),
    glyph('<path d="M23 18q-3 15-12 22c-12 24 55 27 41-1q-9-9-10-19C40 8 26 8 23 18Z" fill="#9ade77"/><path d="M32 13q1-6-5-9m4 8Q46-2 47 7q-4 7-16 5" fill="#66c797"/><path d="M17 44q6-5 7-10" stroke="white" stroke-width="5"/><path d="M28 34v4m12-4v4m-10 5q4 4 8 0"/>'),
    glyph('<path d="M12 42C42 37 38 17 42 5l8 3-1 9C67 54 18 67 5 47Z" fill="#ffdb4c"/><path d="M12 44q26 0 32-19M44 12l5 2" stroke="#fff5a2" stroke-width="4"/><path d="M32 41v3m14-10v3m-7 7q4 1 4-3"/>')
  ];
  // Strängarna är räknekedjor med frukter. a, b och c bestäms i den ordningen.
  const market=[
    [2,0,0,'aa','aaa'], [4,0,0,'aa','a'], [3,0,0,'aaa','aa'],
    [3,2,0,'a ab','b'], [2,4,0,'a b','aab'], [6,3,0,'a a-b','b'],
    [3,5,0,'aa ab','b'], [2,3,0,'aa bb','aba'], [4,1,0,'aa a-b','ab'],
    [4,6,0,'aaa ab','abb'], [5,3,0,'aa a-b','bb'], [3,6,0,'aa b-a','ba-a'],
    [4,7,0,'aaa abb','bb-a'], [6,8,0,'aa bb-a','aab'], [7,3,0,'aaa a-b','aa-b'],
    [6,2,4,'aa ab bc','ac-b'], [3,7,2,'aaa b-a ac','bbc'], [4,8,5,'aa abb b-c','ca'],
    [8,3,9,'aa a-b cb','cc-b'], [4,7,3,'aaa bba cc-a','bc-a'], [5,9,7,'aa b-a ccb','bb-c'],
    [6,10,8,'aaa abb cab','ca-b'], [6,4,5,'aa bb-a cc-b','bac-c'], [4,5,10,'aaa bb-a cc-b','cca-b'],
    [7,9,4,'aaa abb-a ca-b','bc-a'], [10,7,8,'aa bb-a cc-a','aac-b'], [7,10,5,'aaa bb-a cc-a','aba-c']
  ];
  add('fruit','Fruktmatte','tal',market,(a,b,c,lines,last,v)=>{
    const icon=ch=>('abc'.indexOf(ch)+v)%3;
    const labels=['Äpplet','Päronet','Bananen'];
    const types=['äpple','päron','banan'];
    const clues=lines.split(' ');
    const prices={a,b,c};
    function result(str) {
      let sign=1,total=0;
      for(const ch of str) {
        if(ch==='-')sign=-1;
        else { total+=prices[ch]*sign; sign=1; }
      }
      return total;
    }
    const example=String(result(last));
    const format=str=>str.replace('-', ' − ').split(' ').map(part=>[...part].join(' + ')).join(' ');
    const substitute=str=>format(str).replace(/[abc]/g,ch=>prices[ch]);
    const values=clues.map((expr,i)=>{
      const key='abc'[i],label=labels[icon(key)];
      const n=expr.split(key).length-1;
      const before=result(expr.replaceAll(key,''));
      const value=prices[key];
      const diff=expr.endsWith('-'+key) ? before+' − '+result(expr) :
        before>0 ? result(expr)+' − '+before : before<0 ? result(expr)+' + '+(-before) : String(result(expr));
      if(expr.length===1)return label+' ger '+value+'.';
      const calc=n===1 ? diff : (before ? '('+diff+')' : diff)+' ÷ '+n;
      return label+' ger '+calc+' = '+value+'.';
    });
    const equation=(str,v,show)=>`<div class="wk-eq">${format(str).replace(/[abc]/g,ch=>`<span role="img" aria-label="${types[icon(ch)]}">${fruit[icon(ch)]}${show?badge(prices[ch]):''}</span>`)} = <b>${v}</b></div>`;
    return {
      initial:'',example, q:'Vilket tal ska stå på sista raden?',
      guide:'Varje frukt står för ett tal. Tryck in ditt svar.',
      hint:clues[0].length>1?`Dela ${result(clues[0])} med ${clues[0].length}. Då får du värdet på ${labels[icon('a')].toLowerCase()}.`:`Byt ut ${labels[icon('a')].toLowerCase()} mot talet på första raden.`,
      why:`${values.join(' ')}${last.length>1?' Sista raden blir '+substitute(last)+' = '+example+'.':''}`,
      walkthrough(){
        const picture=(expr,known,caption,final=false)=>{
          const symbols=format(expr).split(' ');
          const width=Math.max(356,(symbols.length+2)*57+20);
          const start=width/2-(symbols.length+1)*28;
          const line=symbols.map((ch,j)=>{
            const x=start+j*56;
            if(!'abc'.includes(ch))return txt(x,49,ch,32);
            const show=known>'abc'.indexOf(ch);
            const visible=pic(fruit[icon(ch)],x,49,66);
            if(!show)return visible;
            const value=box(x,123,54,52,mint,11)+txt(x,123,prices[ch],31);
            return visible+motion('pop',value,.09*j);
          }).join('');
          const x=start+symbols.length*56;
          const answer=final?motion('pop',box(x+56,123,54,52,gold)+txt(x+56,123,example,31),.82):'';
          const signs=symbols.map((s,i)=>'abc'.includes(s)?'':txt(start+i*56,123,s,32)).join('');
          const finish=final?signs+txt(x,123,'=',32)+answer:'';
          const formula=known&&!final?values[known-1].split(' ger ')[1].slice(0,-1):'';
          const summary=known&&!final?motion('pop',box(width/2,194,width-16,56,gold,15)+
            pic(fruit[icon('abc'[known-1])],41,194,44)+txt(width/2+18,194,'= '+formula,25),.42):'';
          return frame(width,known&&!final?232:final?164:107,caption,line+txt(x,49,'=',32)+
            txt(x+56,49,final?'?':result(expr),33)+finish+summary);
        };
        const frames=[picture(clues[0],0,this.hint)];
        clues.forEach((expr,i)=>{
          const key='abc'[i],label=labels[icon(key)],n=expr.split(key).length-1;
          const known=result(expr.replaceAll(key,''));
          let tip;
          if(expr.length===1)tip='Här kan vi läsa av talet direkt.';
          else if(expr.endsWith('-'+key))tip=`Från ${known} till ${result(expr)}. Hur mycket tog vi bort?`;
          else if(!known)tip=`Dela ${result(expr)} lika mellan ${n} frukter.`;
          else tip=(known>0?`Dra bort ${known}.`:`Lägg tillbaka ${-known}.`)+(n>1?` Dela sedan med ${n}.`:'');
          frames.push(picture(expr,i+1,`${tip} ${label} är ${label==='Bananen'?'värd':'värt'} ${prices[key]}.`));
        });
        frames.push(picture(last,clues.length,last.length===1?
          `Hämta värdet direkt. Svaret är ${example}.`:
          `Byt ut frukterna på sista raden. ${substitute(last)} = ${example}.`,true));
        return frames;
      },
      valid:s=>/^(0|[1-9]\d?)$/.test(s),right:s=>s===example,describe:s=>s,
      move(s,i){return s.length===2||s==='0'?String(i):s+i;},
      render(s,play,solved){
        const pad=repeat(10,n=>`<button type="button" class="wk-tile" data-build="${(n+1)%10}">${(n+1)%10}</button>`);
        return `<div class="wk-fruit">${clues.map(str=>equation(str,result(str),solved)).join('')}${equation(last,s||'?',solved)}</div>`+
          (play?`<div class="wk-keys">${pad}</div>`:'');
      }
    };
  });

  function board(q,s=q.initial,mode='initial') {
    return `<div class="wk-board wk-${q.family}-board">${q.render(s,mode==='play',mode==='solution')}</div>`;
  }
  function editor(q,initial) {
    return {value:initial??q.initial, history:[]};
  }
  function form(q,edit,submitted=null) {
    const s=edit.value,changed=s!==submitted,canSend=q.valid(s)&&changed;
    const label=submitted===null?'Skicka svar':changed?'Skicka igen':'Skickat';
    return `<div class="wk-editor">
      <div class="wk-guide">${esc(q.guide)}</div>
      ${board(q,s,'play')}
      <div class="wk-actions">
        <button type="button" class="wk-back" data-build="undo" ${edit.history.length?'':'disabled'}>↶ Ångra</button>
        <button type="button" class="wk-reset" data-build="clear" ${s===q.initial?'disabled':''}>Börja om</button>
        <button type="button" class="action wk-send" data-build="send" ${canSend?'':'disabled'}>${label}</button>
      </div>
    </div>`;
  }
  function change(q,edit,action) {
    if(action==='undo' && edit.history.length) {edit.value=edit.history.pop();return true;}
    const v=action==='clear'?q.initial:/^\d+$/.test(action)?q.move(edit.value,Number(action)):edit.value;
    if(v===edit.value)return false;
    edit.history.push(edit.value);
    if(edit.history.length>100)edit.history.shift();
    edit.value=v;
    return true;
  }
  function update(q,edit,submitted,focus) {
    const panel=document.querySelector('.wk-editor');
    if(!panel)return;
    panel.outerHTML=form(q,edit,submitted);
    if(focus!=null)document.querySelector(`[data-build="${focus}"]`)?.focus({preventScroll:true});
  }
  const art={trail:rocket,pipes:pipePic(6,true),lights:lamp,fruit:fruit[0],queue:'🐼',words:'<b>Å</b>'};
  return {items,board,editor,form,change,update,art};
})();
