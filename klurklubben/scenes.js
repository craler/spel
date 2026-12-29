'use strict';

// Fyra bildserier. Värd och spelare får samma motiv, även vid omladdning.
(() => {
  const ink='#241b46', pink='#ff8da9', mint='#68e4c2', gold='#ffda3d', lilac='#b6a1ff', sky='#89d6ff';
  const colors=[pink,mint,gold,lilac,sky,'#ffb27b'];
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const group=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  const dot=(x,y,r,fill=ink,w=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${w}"/>`;
  const rect=(x,y,a,b,r,fill,w=0)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" fill="${fill}" stroke-width="${w}"/>`;
  const path=(d,fill='none',w=3)=>`<path d="${d}" fill="${fill}" stroke-width="${w}"/>`;
  const label=(x,y,value,size=26,fill=ink)=>`<text x="${x}" y="${y}" font-family="Lilita,Arial,sans-serif" font-size="${size}" font-weight="bold" text-anchor="middle" fill="${fill}" stroke="none">${value}</text>`;
  const star=(x,y,s,fill=gold)=>group(x,y,s,path('M0-12 4-4 13-3 6 3 8 12 0 8-8 12-6 3-13-3-4-4Z',fill,2.4));
  const svg=(desc,parts)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${desc}" viewBox="0 0 560 280" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">${parts}</svg>`;
  const badge=(i,x,y,ok)=>dot(x,y,16,ok?mint:ink,2)+label(x,y+8,i+1,24,ok?ink:'white');
  const panel=(i,ok,inside)=>group(73+138*i,196,1,
    rect(-65,-64,130,128,17,ok?'#aff7dc':'white',ok?5:2)+inside+badge(i,0,65,ok));
  // Samma variant ger identiska motiv, tal och svar på alla enheter.
  function random(seed){
    let state=seed;
    return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296)};
  }
  function shuffle(xs,r){
    const out=xs.slice();
    for(let i=out.length-1;i>0;i--){const j=r(i+1);[out[i],out[j]]=[out[j],out[i]]}
    return out;
  }
  const numbers=(right,...near)=>[...new Set([right,...near,right-1,right+1,right-2,right+2,right+3])].filter(x=>x>=0).slice(0,4).map(String);
  const indices=n=>[n+1,...[1,2,3,4].filter(i=>i!==n+1)].map(String);
  // Varje steg har en färdig slutbild. Därför går det också att bläddra bakåt
  // och att följa förklaringen med reducerad rörelse eller utan animationer.
  const lessonStyle=`<style>
    @keyframes kkScenePop{from{opacity:0;transform:scale(.35)}75%{transform:scale(1.09)}to{opacity:1;transform:scale(1)}}
    @keyframes kkSceneFlipX{from{transform:scaleX(-1)}to{transform:scaleX(1)}}
    @keyframes kkSceneFlipY{from{transform:scaleY(-1)}to{transform:scaleY(1)}}
    @keyframes kkSceneSlide{from{transform:translate(var(--sx),var(--sy)) scale(.75)}to{transform:translate(0,0)}}
    @keyframes kkSceneDim{from{opacity:1}to{opacity:.18}}
    @keyframes kkSceneLift{from{transform:translateY(0);opacity:1}to{transform:translateY(-56px);opacity:0}}
    .kkScenePop,.kkSceneSlide{transform-box:fill-box;transform-origin:center}
    .kkScenePop{animation:kkScenePop .47s ease-out both}
    .kkSceneDim{opacity:.18;animation:kkSceneDim .5s ease both}
    .kkSceneLift{opacity:0;animation:kkSceneLift .65s ease-in both}
    .kkSceneSlide{animation:kkSceneSlide .9s ease-in-out both}
    .kkSceneFlipX{animation:kkSceneFlipX 1.15s ease-in-out both}
    .kkSceneFlipY{animation:kkSceneFlipY 1.15s ease-in-out both}
    @media(prefers-reduced-motion:reduce){.kkScene *{animation:none!important}}
  </style>`;
  const motion=(name,body,delay=0,style='')=>`<g class="kkScene${name}" style="animation-delay:${delay}ms;${style}">${body}</g>`;
  const pop=(body,delay)=>motion('Pop',body,delay);
  const stepFrame=(caption,body)=>({caption,html:
    `<svg xmlns="http://www.w3.org/2000/svg" class="kkScene" role="img" aria-label="${caption}" viewBox="0 0 560 260" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">`+
    lessonStyle+rect(2,2,556,256,22,'#f1ecff')+body+'</svg>'});
  const pill=(x,y,w,text,fill=mint,size=23)=>group(x,y,1,
    rect(-w/2,-21,w,42,18,fill,2.4)+label(0,8,text,size));
  function put(family,cat,level,i,question,illustrate) {
    // Bilderna byggs vid visning. En mobil behöver bara rita den aktuella frågan.
    return {
      id:`sc-${family}-${level}-${i+1}`, family,cat,level,stage:Math.floor(i/3),...question,
      get picture(){return illustrate(false)}, get solution(){return illustrate(true)}
    };
  }

  // Monsterklubben. Fyra egenskaper som kan följas var för sig.
  const sides=['vänster','höger'], mouths=['ler','gapar','surar'];
  function monster([eyes,mouth,hand,side],color){
    const eye=x=>dot(x,-6,9,'white',2.4)+dot(x,-6,4);
    const antennas=[-1,1].map((dir,k)=>path(`M${14*dir}-23l${8*dir}-19`)+
      (k===side?star(22*dir,-44,.96):dot(22*dir,-44,7,'white',2.6))).join('');
    const arms=[-1,1].map((dir,k)=>{
      const x=48*dir,y=k===hand?-15:23;
      return path(`M${27*dir} 11 Q${x} 12 ${x} ${y}`,'none',5)+dot(x,y,7,color,3);
    }).join('');
    const face=rect(-34,-29,68,63,24,color,3.8)+
      seq(eyes+1).map(k=>eye((k-eyes/2)*20)).join('')+
      [path('M-12 12Q0 28 12 12','none',4),dot(0,15,7,ink),path('M-12 20Q0 4 12 20','none',4)][mouth];
    return antennas+arms+rect(-26,27,19,15,6,ink)+rect(7,27,19,15,6,ink)+face;
  }
  const features=['ögon','mun','armar','stjärna'];
  function aliens(level,i,v=0) {
    const r=random(408903+level*297+i*318+v*9127);
    const color=colors[(i+2*level+v)%colors.length];
    const ref=[(i+v)%3,(Math.floor(i/3)+i+Math.floor(v/3))%3,r(2),r(2)];
    const change=(x,k)=>x.map((v,j)=>j===k?(v+1)%(j<2?3:2):v);
    const alter=(x,ks)=>ks.reduce(change,x);
    const describe=x=>`${x[0]+1} ög${x[0]?'on':'a'}, ${mouths[x[1]]}, arm upp till ${sides[x[2]]}, stjärna till ${sides[x[3]]}`;
    const pair=level===3;
    let q,hint,why,winner,other,wrong,take,child,target=null;
    const mirror=level===2||(pair&&i>=6);
    if(level===1){
      target=i<3?null:[1,0,2,3,2,0][i-3];
      winner=target===null?ref:change(ref,target);
      q=target===null?'Vilket monster ser precis ut som det översta?':
        ['Vem har bara ändrat antalet ögon?','Vem har bara ändrat munnen?','Vem har bara bytt vilken arm som vinkar?','Vem har bara flyttat stjärnan till den andra antennen?'][target];
      const rest=shuffle([0,1,2,3].filter(k=>k!==target),r);
      wrong=rest.slice(0,3).map((k,j)=>change(j===0?ref:winner,k));
      hint=target===null?'Jämför ögonen först. Titta sedan på munnen, armen och stjärnan.':
        'Hoppa över den del som ska ändras. Vilket monster har alla de andra detaljerna på rätt plats?';
      why=target===null?'Alla fyra detaljer stämmer. ':'Bara en detalj har ändrats. ';
    }else if(level===2){
      target=i<3?null:[0,1,0,1,0,1][i-3];
      const extra=target;
      winner=alter(ref,[2,3]);
      if(extra!==null)winner=change(winner,extra);
      q='Vilket monster är spegelbilden av det översta'+(extra===null?'?':
        extra===0?' fast med ett annat antal ögon?':' fast med en ny mun?');
      wrong=[change(winner,2),change(winner,3),extra===null?ref:change(change(winner,extra),extra)];
      hint='Tänk dig en spegel som byter höger och vänster. Följ både stjärnan och armen.';
      why='I spegeln byter armen och stjärnan sida. '+
        (extra===null?'':'Dessutom ändras '+(extra===0?'antalet ögon. ':'munnen. '));
    }else{
      take=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2],[1,2],[0,2],[1,3]][i];
      other=alter(ref,[0,1,2,3]);
      child=ref.map((v,j)=>take.includes(j)?v:other[j]);
      winner=mirror?alter(child,[2,3]):child;
      const traits=take.map(k=>features[k]).join(' och ');
      q=`Barnet ärver ${traits} från monstret till vänster och resten från det till höger. ${mirror?'Vilken bild är barnets spegelbild?':'Vem är barnet?'}`;
      wrong=shuffle([0,1,2,3],r).slice(0,3).map((k,j)=>{
        if(mirror && j===0)return child;
        const copy=child.slice();
        copy[k]=take.includes(k)?other[k]:ref[k];
        return mirror?alter(copy,[2,3]):copy;
      });
      hint=`Ta en sak i taget. Börja med ${features[take[0]]} och sedan ${features[take[1]]}.${mirror?' Spegelvänd sist.':''}`;
      why=`Ta ${traits} från vänster och resten från höger.${mirror?' Byt sedan sida på armen och stjärnan.':''} `;
    }
    const cards=shuffle([winner,...wrong],r),correct=cards.indexOf(winner);
    const render=solved=>svg((pair?'Överst från vänster. ':'Överst. ')+[ref,...(pair?[other]:[])].map(describe).join('. ')+'. '+
      cards.map((x,j)=>`${j+1}. ${describe(x)}`).join('. '),
      rect(7,3,546,119,24,'#ede6ff')+
      [83,477].map((x,j)=>star(x,64,1.08,j?pink:mint)+dot(x-25,35,5,lilac)+dot(x+24,89,6,gold)).join('')+
      group(pair?199:280,69,1.1,monster(ref,color))+
      (pair?group(361,69,1.1,monster(other,color))+path('M268 65h24M280 53v24','none',7):'')+
      cards.map((x,j)=>panel(j,solved&&correct===j,monster(x,color))).join(''));
    why+=`Nummer ${correct+1} ${mouths[winner[1]]} och har ${['ett öga','två ögon','tre ögon'][winner[0]]}. `+
      (winner[2]===winner[3]?`Både armen och stjärnan är uppe till ${sides[winner[2]]}.`:
       `Armen är uppe till ${sides[winner[2]]} och stjärnan sitter till ${sides[winner[3]]}.`);
    function walkthrough(){
      const steps=[];
      const highlight=(x,parts)=>parts.map((k,j)=>{
        const [cx,cy,w,h]=[[0,-6,16+10*x[0],14],[0,16,19,12],
          [x[2]?48:-48,-15,13,13],[x[3]?22:-22,-44,17,17]][k];
        const ring=(col,width)=>`<rect x="${cx-w}" y="${cy-h}" width="${w*2}" height="${h*2}" rx="10" stroke="${col}" fill="none" stroke-width="${width}"/>`;
        return pop(ring(ink,4)+ring('white',2),160+j*550);
      }).join('');
      const figure=(x,t,body,fill,scale=1.62)=>pill(x,34,152,t,fill)+group(x,162,scale,body);
      const show=(a,b,parts,note,flip=false)=>{
        const last=monster(b,color)+highlight(b,parts);
        steps.push(stepFrame(note,
          figure(138,pair?'Barnet':mirror&&!flip&&a!==ref?'Spegelbild':'Original',monster(a,color)+highlight(a,parts),'white')+
          (flip?'<path d="M280 40v185" stroke-dasharray="8 8" stroke-width="4"/>':path('M253 139h53m-15-16 15 16-15 16','none',6))+
          figure(422,flip?'Spegelbild':'Vi söker',flip?motion('FlipX',last):last,mint)));
      };
      if(pair){
        const rest=seq(4).filter(k=>!take.includes(k));
        for(const [j,parts] of [take,rest].entries()){
          const note=parts.map(k=>features[k]).join(' och ');
          steps.push(stepFrame(`Ta ${note} från föräldern till ${sides[j]}. Se hur de stämmer med barnet i mitten.`,
            [ref,child,other].map((x,k)=>{
              const focus=k===1||k===j*2,body=monster(x,color);
              return figure(94+k*186,['Vänster','Barnet','Höger'][k],focus?body+highlight(x,parts):motion('Dim',body),
                k===1?mint:'white',1.44);
            }).join('')));
        }
        if(mirror)show(child,winner,[2,3],'Spegla barnet sist. Armen och stjärnan byter sida samtidigt.',true);
      }else{
        const first=mirror?alter(ref,[2,3]):ref;
        if(mirror)show(ref,first,[2,3],'Spegeln byter höger och vänster. Följ armen och stjärnan.',true);
        if(target!==null){
          const note=['Antalet ögon ska vara ett annat.','Leta efter en ny mun.','Nu ska den andra armen vinka.','Stjärnan ska sitta på andra sidan.'][target];
          show(first,winner,[target],note+' Jämför de inringade delarna.');
        }
        if(!mirror&&target===null)show(ref,winner,[0,1],'Börja med ansiktet. Räkna ögonen och jämför munnens form.');
        const parts=(mirror?[0,1]:target===null?[2,3]:seq(4)).filter(k=>k!==target);
        show(first,winner,parts,'Kontrollera att resten är likadant. Följ ringarna en i taget.');
      }
      steps.push(stepFrame(`Nummer ${correct+1} passar. Monstret har ${describe(winner)}.`,
        pill(280,37,240,'Nummer '+(correct+1))+
        cards.map((x,j)=>group(73+138*j,143,1,(j===correct?pop:body=>motion('Dim',body))(
          rect(-64,-66,128,137,20,j===correct?mint:'white',2.8)+monster(x,color)+badge(j,0,77,j===correct)))).join('')));
      return steps;
    }
    return put('monsterklubben','monster',level,i,{q,hint,a:indices(correct),numbered:true,why,walkthrough},render);
  }


  // Djurkalas. Varje huvud är ett djur, färger används aldrig som enda ledtråd.
  const species=['katt','kanin','mus','groda'];
  function guest({kind,hat,specs}){
    const skin=['#ffaf67','#fffef6','#b5a3ea','#96e886'][kind];
    const sides=fn=>[-1,1].map(fn).join('');
    let ears='',eyes='',mouth='';
    if(kind===0){
      ears=path('M-28 3V-25L-6-10H6L28-25V3Z',skin);
      mouth=path('M-6 17Q-3 21 0 16Q3 21 6 17M-22 13l-12-2M-22 17l-12 3M22 13l12-2M22 17l12 3','none',2.4);
    }else if(kind===1){
      ears=sides(d=>group(d*17,-20,1,rect(-8,-20,16,38,8,skin,3)+rect(-3,-14,6,26,3,pink)));
      mouth=rect(-4,15,8,8,2,'white',2)+path('M-7 16Q-3 20 0 16Q3 20 7 16','none',2.4);
    }else if(kind===2){
      ears=sides(d=>dot(23*d,-10,14,skin,3)+dot(23*d,-10,7,pink));
      mouth=path('M-19 14l-11-3M-19 17l-12 4M19 14l11-3M19 17l12 4M-4 18q4 4 8 0','none',2.4);
    }else{
      eyes=sides(d=>dot(d*13,-7,14,skin,3)+dot(d*13,-7,10,'white'));
      mouth=path('M-16 13Q0 28 16 13')+dot(-3,10,1.7)+dot(3,10,1.7);
    }
    const ey=kind===3?-6:4, dx=kind===3?13:12;
    const smile=kind===3?'':path('M-3 13h6l-3 3Z',ink,2);
    return ears+rect(-29,-14,58,43,19,skin,3)+eyes+
      (specs?sides(d=>rect(d*dx-10.5,ey-9,21,18,4,sky,3.5))+path(`M-3 ${ey}h6m-32 0h5m47 0h5`,'none',3.8):'')+
      sides(d=>dot(d*dx,ey,3.8)+dot(d*dx+1,ey-1,1,'white'))+smile+mouth+
      (hat?path(`M-12 -17L0 -40L12 -17Z`,gold,2.4)+path('M-6-28h12l3 6H-9Z',pink,1.4)+dot(0,-40,4.7,pink,2):'');
  }
  function party(level,i,v=0){
    const r=random(21595+level*1113+i*73+v*12491);
    const cols=[0,4,5,6][level],rows=level===1?2:3;
    const cat=p=>p.kind===0, bunny=p=>p.kind===1, mouse=p=>p.kind===2, frog=p=>p.kind===3;
    const tasks=[
      [
        ['Hur många katter har kommit på kalaset?',cat,'Leta efter spetsiga öron.'],
        ['Hur många gäster har kalashatt?',p=>p.hat,'Räkna de randiga strutarna.'],
        ['Hur många par glasögon finns på kalaset?',p=>p.specs,'Två glas i samma båge är ett par.'],
        ['Hur många gäster har långa kaninöron?',bunny,'Räkna näsorna under de långa öronen.'],
        ['Hur många grodor saknar glasögon?',p=>frog(p)&&!p.specs,'Hitta grodorna först. Hoppa över dem som har fyrkantiga glasögon.'],
        ['Hur många möss har hatt?',p=>mouse(p)&&p.hat,'Mössen har stora, runda öron. Leta efter en strut mellan öronen.'],
        ['Hur många katter och kaniner finns det ihop?',p=>cat(p)||bunny(p),'Räkna först alla med spetsiga öron och sedan alla med långa öron.'],
        ['Varje gäst med hatt får två kakor. Hur många kakor går åt?',p=>p.hat,'Räkna hattarna och dubbla sedan.',2,'kakor'],
        ['Hur många kaninöron kan du se?',bunny,'Varje kanin har två öron.',2,'öron']
      ],
      [
        ['Hur många gäster har både hatt och glasögon?',p=>p.hat&&p.specs,'Utgå från hattarna. Räkna bara dem som också har glasögon.'],
        ['Hur många katter eller möss har glasögon?',p=>(cat(p)||mouse(p))&&p.specs,'Räkna glasögon på katter först, sedan på möss.'],
        ['Hur många har glasögon men saknar hatt?',p=>p.specs&&!p.hat,'Leta efter ett par fyrkantiga glasögon. Titta sedan uppåt.'],
        ['Hur många är utan både hatt och glasögon?',p=>!p.specs&&!p.hat,'Hoppa över alla som har något av tillbehören.'],
        ['Hur många har hatt eller glasögon eller båda?',p=>p.specs||p.hat,'Räkna varje gäst bara en gång, även den som har båda sakerna.'],
        ['Hur många hattar bärs av andra djur än kaniner?',p=>p.hat&&!bunny(p),'Stryk hattarna som sitter mellan två långa kaninöron.'],
        ['Grodorna utan hatt får tre flugor var. Hur många flugor behövs?',p=>frog(p)&&!p.hat,'Börja med att hitta de barhuvade grodorna.',3,'flugor'],
        ['Möss med glasögon och katter med hatt får varsin ballong. Hur många ballonger?',p=>(mouse(p)&&p.specs)||(cat(p)&&p.hat),'Gör två rundor. Leta först efter möss, sedan efter katter.'],
        ['Hur många har precis en av sakerna hatt och glasögon?',p=>p.hat!==p.specs,'Ta med den som har bara hatt eller bara glasögon.']
      ],
      [
        ['Alla med hatt får två kuponger var, utom katterna som får noll. Hur många kuponger går åt?',p=>p.hat&&!cat(p),'Stryk katterna. Hur många av de andra har hatt?',2,'kuponger'],
        ['Hur många öron har alla kaniner med hatt och alla möss utan hatt ihop?',p=>(bunny(p)&&p.hat)||(mouse(p)&&!p.hat),'Varje mus och varje kanin bidrar med två öron om hatten stämmer.',2,'öron'],
        ['Grodorna går hem. Hur många som är kvar har exakt en av sakerna hatt och glasögon?',p=>!frog(p)&&p.hat!==p.specs,'Uteslut först grodorna, sedan de som har båda sakerna eller ingen.'],
        ['Katter och möss får komma in med hatt. De andra behöver glasögon. Hur många släpps in?',p=>(cat(p)||mouse(p))?p.hat:p.specs,'Testa en regel i taget. Hatt gäller för två arter, glasögon för de två andra.'],
        ['Alla vill ha exakt en av sakerna hatt och glasögon. Hur många behöver lägga till eller ta av något?',p=>p.hat===p.specs,'Vem saknar båda sakerna? Vem har en sak för mycket?'],
        ['Gäster med hatt eller glasögon får tre kolor var. Ingen får dubbelt. Hur många kolor behövs?',p=>p.hat||p.specs,'Räkna dem som saknar båda sakerna och dra bort dem från alla 18.',3,'kolor'],
        ['Hur många par kan gäster utan glasögon bilda? Varje gäst får bara vara med i ett par.',p=>!p.specs,'Dela antalet möjliga deltagare med två och räkna bara hela par.',0,'par'],
        ['Alla med glasögon ska åka hem. Hur många bilar behövs minst om fyra gäster får plats i varje?',p=>p.specs,'En enda extra passagerare kan betyda en bil till.',-4,'bilar'],
        ['Katter med hatt stannar hemma. Alla andra ska paddla. Hur många trepersonerskanoter behövs minst?',p=>!(cat(p)&&p.hat),'Dra bort katterna med hatt från alla 18. Dela sedan upp resten i treor.',-3,'kanoter']
      ]
    ];
    const [q,test,hint,factor=1,unit]=tasks[level-1][i];
    let animals,n,totals;
    // Undvik tomma grupper och serier av triviala ja-svar.
    for(let k=0;k<200;k++){
      const kinds=shuffle(seq(rows*cols).map(j=>j<4?j:r(4)),r);
      animals=kinds.map(kind=>({kind,hat:r(2)===1,specs:r(2)===1}));
      totals=seq(rows).map(row=>animals.slice(row*cols,(row+1)*cols).filter(test).length);
      n=sum(totals);
      if(n>=(level===1&&i===5?1:2) && n<=animals.length-2 && (factor>=1 || (factor===0?n%2===1:n%factor!==0)))break;
    }
    const answer=factor===0?Math.floor(n/2):factor<0?Math.ceil(n/(-factor)):n*factor;
    const scale=level===1?1.39:1.04;
    const render=solved=>svg(animals.map((p,j)=>`${j%cols===0?'Rad '+(1+Math.floor(j/cols))+'. ':''}${species[p.kind]}${p.hat?' med hatt':''}${p.specs?' med glasögon':''}`).join(', '),
      rect(4,4,552,272,23,'#eee8ff')+
      animals.map((p,j)=>{
        const x=12+(j%cols+.5)*536/cols,y=8+(Math.floor(j/cols)+.5)*264/rows;
        const yes=test(p);
        return (solved&&yes?rect(x-40*scale,y-40*scale,80*scale,80*scale,16,mint,2.8):'')+
          `<g opacity="${solved&&!yes ? .24 : 1}">${group(x,y+7*scale,scale,guest(p))}</g>`;
      }).join(''));
    const vehicles=answer!==2?(answer-1)+' '+unit:factor===-4?'En bil':'En kanot';
    const calc=factor===0?` Det räcker till ${answer} hela par och en gäst blir över.`:
      factor<0?` ${vehicles} rymmer ${(answer-1)*(-factor)} gäster. Det behövs alltså ${answer} ${unit}.`:
      factor>1?` ${n} × ${factor} = ${answer} ${unit}.`:'';
    const explain=`Räkna de markerade djuren rad för rad, uppifrån och ner. ${totals.join(' + ')} = ${n}.${calc}`;
    const step=factor>1?factor:1;
    function walkthrough(){
      const steps=[];
      const s=Math.min(440/cols,238/rows)/88;
      const y=j=>10+(j+.5)*240/rows;
      function grid(row){
        return animals.map((p,j)=>{
          const r=Math.floor(j/cols),c=j%cols;
          const item=group(0,7,1,guest(p)),on=r===row;
          const mark=test(p)?rect(-41,-41,82,82,15,mint,2.5)+item:`<g opacity=".17">${item}</g>`;
          const draw=on?(test(p)?pop(mark,c*160):motion('Dim',item,c*160)):(r<row?mark:item);
          return group(6+(c+.5)*440/cols,y(r),s,draw);
        }).join('')+totals.map((v,r)=>r>row?'':(r===row?x=>pop(x,cols*160):x=>x)(
          pill(503,y(r),76,String(v),row===r?gold:'white',30))).join('');
      }
      for (let r=0;r<rows;r++){
        const find=level!==3?hint:([
          'Markera gäster med hatt. Hoppa över alla katter.',
          'Ta med kaniner med hatt och möss utan hatt.',
          'Hoppa över grodorna. Vilka andra har bara en av sakerna?',
          'Katter och möss behöver hatt. De andra behöver glasögon.',
          'Leta efter gäster som har båda sakerna eller ingen av dem.',
          'Markera alla som har hatt, glasögon eller båda delarna.',
          'Vi ska para ihop gäster utan glasögon. Hitta dem först.',
          'Markera alla med glasögon. De ska åka med i bilarna.',
          'Hoppa över katterna med hatt. Alla andra ska paddla.'
        ])[i];
        const note=r===0?find:r===1?'Fortsätt på nästa rad. Räkna varje träff en gång.':'Kolla även sista raden. Ta med alla som passar in.';
        steps.push(stepFrame(`${note} Rad ${r+1} ger ${totals[r]}.`,grid(r)));
      }
      const matches=animals.filter(test);
      const equation=totals.join(' + ')+' = '+n;
      const groupSize=factor===0?2:factor<0?-factor:factor;
      const bundles=factor<=0?Math.ceil(n/groupSize):n;
      const perLine=Math.min(6,bundles);
      const lines=Math.ceil(bundles/perLine);
      const drawGroups=seq(bundles).map(k=>{
        const partial=(k+1)*groupSize>n && factor<=0;
        const m=Math.min(bundles-perLine*Math.floor(k/perLine),perLine);
        const x=280+(k%perLine-(m-1)/2)*(526/perLine);
        const y=61+(Math.floor(k/perLine)+.5)*(187/lines);
        const width=526/perLine-7, height=187/lines-7;
        const members=factor>0?[matches[k]]:matches.slice(k*groupSize,(k+1)*groupSize);
        const f=Math.min((width-10)/(members.length*78), (height-8)/(factor>1?114:80),1.2);
        const heads=members.map((p,j)=>group((j-(members.length-1)/2)*f*78,f*(factor>1?-8:7),f,guest(p))).join('');
        const chips=factor<=1?'':seq(factor).map(j=>dot((j-(factor-1)/2)*21*f,41*f,8*f,gold,2)).join('');
        return group(x,y,1,pop(rect(-width/2,-height/2,width,height,13,partial?factor===0?pink:gold:'white',2)+heads+chips,k*78));
      }).join('');
      const result=factor===1?equation:factor>1?`${n} × ${factor} = ${answer}`:factor===0?`${answer} par + 1 gäst`:`${n} gäster → ${answer} ${unit}`;
      const count=factor>1?` Räkna ${factor} gula prickar per gäst.`:'';
      steps.push(stepFrame('Lägg ihop raderna. '+equation+'.'+count+calc,pop(pill(280,33,336,result,mint,25),600)+drawGroups));
      return steps;
    }
    return put('kalaset','logik',level,i,{q,hint,a:numbers(answer,answer-step,answer+step,step>1?n:answer-2),why:explain,walkthrough},render);
  }


  // Trappsteg mot kameran gör att alla staplars toppar syns. Inga svävande klossar.
  const faces=[
    [mint,'#46cba9','#229c97'],
    [gold,'#ffb53d','#fa8f45'],
    [pink,'#f6789d','#d65386'],
    [lilac,'#9785f2','#7360d0']
  ];
  function stackView(plan,numbered,palette,locate){
    const tiles=[];
    let low=Infinity,high=-Infinity,left=Infinity,right=-Infinity;
    plan.forEach((row,v)=>row.forEach((height,u)=>{
      if(!height)return;
      const x=42*(u-v),y=18*(v+u);
      low=Math.min(low,y-18-36*height);
      high=Math.max(high,y+18);
      left=Math.min(left,x-42);
      right=Math.max(right,x+42);
      tiles.push({z:u+v,x,y,height});
    }));
    tiles.sort((a,b)=>a.z-b.z);
    const scale=Math.min(251/(high-low),302/(right-left));
    const blocks=tiles.map(t=>seq(t.height).map(z=>{
      const [top,l,r]=palette[z];
      locate?.(t,z,scale*(t.x-(right+left)/2),scale*(t.y-(z+1)*36+13-(high+low)/2));
      return group(t.x,t.y-(z+1)*36,1,
        path('M-42 0L0 18V54L-42 36Z',l,2.4)+path('M42 0L0 18V54L42 36Z',r,2.4)+
        path('M0-18 42 0 0 18-42 0Z',top,2.4)+
        (numbered&&t.height===z+1?label(0,8,t.height,24):''));
    }).join('')).join('');
    return group(0,0,scale,group(-(right+left)/2,-(high+low)/2,1,blocks));
  }

  function build(level,i,v=0){
    const plans=[
      ['211 110','221 100','211 111','221 210','221 211','222 210','211 210 100','222 211 110','221 221 111'],
      ['321 221 100','322 211 110','332 331 111','321 221 210','332 322 210','332 321 111','321 321 310','331 321 210','333 321 221'],
      ['432 331 220','433 322 311','4321 3211 2211','443 332 321','432 431 220','4321 3211 3110','433 332 321','443 321 321','4432 4321 3211']
    ];
    // Bevara uppgifter som kräver ett särskilt format eller lika många ettor och treor.
    const options=level===2 && i===6 ? [plans[1][6],'332 321 110','332 322 111','322 222 210','332 331 111'] :
      level===3 && i===2 ? [plans[2][2],'4332 3221 2110','4432 3211 2100','4322 3221 2211'] : plans[level-1];
    const which=(options.indexOf(plans[level-1][i])+v)%options.length;
    const palette=faces.map((_,j)=>faces[(j+v)%faces.length]);
    const plan=options[which].split(' ').map(row=>Array.from(row,Number));
    const heights=plan.flat().filter(Boolean).sort((a,b)=>a-b);
    const max=Math.max(...heights),total=sum(heights),n=heights.length;
    const eq=k=>heights.filter(h=>h===k).length;
    const floors=seq(max).map(j=>heights.filter(h=>h>j).length);
    const countWhy=`Räkna våningarna nerifrån. ${floors.join(' + ')} = ${total}. Även klossarna längst in bär upp tornet.`;
    const fillWhy=`${n} staplar med ${max} i varje kräver ${n*max} klossar. Du har ${total}, så det saknas ${n*max-total}.`;
    const cut=k=>sum(heights.map(h=>Math.max(0,h-k)));
    const full=plan.length*plan[0].length;
    const tasks=[
      [
        ['Hur många klossar har en annan kloss ovanpå sig?',total-n,'Varje stapel har en topp. Under vilka toppar finns en kloss till?',`I varje dubbelstapel finns en kloss med en annan ovanpå sig. Räkna taken på våning två. De är ${eq(2)}.`],
        ['Hur många klossar behövs till hela bygget?',total,'Räkna en våning i taget. Glöm inte botten under de höga tornen.',countWhy],
        ['Det regnar rakt ner. Hur många klossar får regn på ovansidan?',n,'Leta efter alla platta tak, både höga och låga.',`Varje stapel har ett tak. Räkna alla tak. ${eq(1)} + ${eq(2)} = ${n} blöta ovansidor.`],
        ['Hur många klossar är det på bottenvåningen?',n,'Varje stapel börjar med en kloss på golvet.',`Du ser ${eq(1)} enkla staplar och ${eq(2)} dubbla. De behöver en bottenkloss var, alltså ${n}.`],
        ['Alla staplar ska bli två klossar höga. Hur många klossar saknas?',2*n-total,'Leta efter de låga taken.',fillWhy],
        ['En mus lägger en ost under varje kloss på våning två. Hur många ostar går åt?',floors[1],'Leta efter taken på våning två.',`En ost i varje dubbelstapel. Det finns ${floors[1]} sådana, alltså ${floors[1]} ostar.`],
        ['Hur många klossar är det om du räknar även dem du inte ser?',total,'En dubbelstapel räknas som två.',countWhy],
        ['Lyft bort den översta klossen från varje stapel. Hur många blir kvar?',total-n,'En enkelstapel försvinner helt. En dubbelstapel blir en enkelstapel.',`Det står kvar en kloss under varje tak på våning två. Det blir ${total-n} klossar kvar.`],
        ['Två flaggor på varje hög stapel och en på varje låg. Hur många flaggor behövs?',total,'Höga staplar har två klossar, låga har en.',`${eq(2)} höga staplar får ${eq(2)*2} flaggor. Lägg till ${eq(1)} för de låga. Totalt ${total} flaggor.`]
      ],
      [
        ['Hur många staplar är exakt två klossar höga?',eq(2),'Räkna bara tak på våning två.',`${floors[1]} staplar når till våning två. Av dem fortsätter ${floors[2]} till våning tre. Kvar blir ${eq(2)} staplar.`],
        ['Hur många klossar har bygget sammanlagt?',total,'Räkna taken och använd siffrorna i nyckeln för att se staplarnas höjder.',countWhy],
        ['Hur många klossar ligger högre än bottenvåningen?',total-n,'Räkna varje kloss på våning två och sedan de på våning tre.',`På våning två finns ${floors[1]} klossar, även under de högsta taken. På våning tre finns ${floors[2]}. Summan blir ${total-n}.`],
        ['Varje stapel ska bli tre klossar hög. Hur många behöver du hämta?',3*n-total,'Låga staplar saknar två klossar. Mellanhöga saknar en.',fillWhy],
        ['Ta bort varje stapel som är tre klossar hög. Hur många klossar blir kvar?',total-3*eq(3),'Räkna bara enkla och dubbla staplar.',`Räkna en per låg stapel och två per mellanhög. Det blir ${eq(1)} + ${2*eq(2)} = ${total-3*eq(3)} klossar.`],
        ['Hur många klossar behövs för att fylla ut bygget till en stor kub på 3 × 3 × 3?',27-total,'En hel kub har nio klossar i var och en av tre våningar.',`Bygget har ${floors.join(' + ')} = ${total} klossar. Till en kub behövs 27. Du saknar ${27-total}.`],
        ['Flytta en toppkloss i taget. Hur många flyttar krävs minst för att alla befintliga staplar ska bli lika höga?',eq(3),'Sikta på två klossar i varje stapel. Vem har en extra och vem saknar en?',`${eq(3)} höga staplar kan lämna en var till ${eq(1)} låga. Då får alla två klossar. Alla de höga måste ändras, så ${eq(3)} flyttar är bäst.`],
        ['Du får en poäng per kloss och en extra per stapel med tre. Vad blir poängen?',total+eq(3),'Räkna hela bygget först. Lägg sedan till bonusen för de högsta tornen.',`Våningarna ger ${floors.join(' + ')} = ${total}. De ${eq(3)} högsta staplarna ger extra poäng, alltså ${total+eq(3)} totalt.`],
        ['Lyft bort en kloss från toppen på varje stapel. Hur många klossar har då en annan kloss över sig?',eq(3),'Vilka staplar är fortfarande minst två klossar höga?',`Bara de ${eq(3)} trippelstaplarna har två klossar kvar. Den nedersta i varje sådan stapel är fortfarande täckt.`]
      ],
      [
        ['Ta bort alla klossar ovanför våning två. Hur många tar du bort?',cut(2),'Varje fyrastapel förlorar två klossar och varje trestapel en.',`Våning tre har ${floors[2]} klossar och våning fyra har ${floors[3]}. Du tar alltså bort ${cut(2)}.`],
        ['Två poäng per synligt tak och tre extra per stapel högre än två. Vad blir poängen?',n*2+3*floors[2],'Räkna staplarna först. De höga ger både vanliga poäng och bonus.',`${n} tak ger ${n*2} poäng. ${floors[2]} staplar ger tre extra var. Totalt ${n*2+3*floors[2]} poäng.`],
        ['Hur många klossar till skulle fylla ut hela bygget till 4 × 3 × 4?',4*full-total,'Fyra hela våningar har tolv klossar var.',`Du har ${floors.join(' + ')} = ${total} klossar. Ett fullt block rymmer ${full*4}. Det fattas ${full*4-total}.`],
        ['Du får bygga om allt. Hur många hela torn med fyra klossar kan du bygga som mest?',Math.floor(total/4),'Summera alla våningarna och dela sedan med fyra.',`Du har ${total} klossar. ${Math.floor(total/4)} hela torn använder ${4*Math.floor(total/4)}. Resten räcker inte till ännu ett torn.`],
        ['Vilket är det största antalet klossar du får bort med ett enda vågrätt snitt mellan våningarna? Allt ovanför snittet lyfts av.',total-n,'Lägg snittet så långt ner du kan utan att ta bort bottenvåningen.',`Ta allt ovanför första våningen. Då lossnar ${floors.slice(1).join(' + ')} = ${total-n} klossar.`],
        ['Alla befintliga staplar ska bli tre höga. Hur många extra klossar behövs om du får flytta de du har?',3*n-total,'De högsta staplarna får bidra till de lägsta. Tänk på totalsumman.',`Målet är ${n} × 3 = ${3*n} klossar. Du har ${total}. Flytta överskottet först och lägg till ${3*n-total}.`],
        ['Hur många klossar har en kloss direkt ovanför och en direkt under sig?',cut(2),'Räkna bort både toppen och botten i varje stapel. En enkelstapel har ingen mittenkloss.',`I varje trestapel finns en mittenkloss, i varje fyrastapel två. Det ger ${eq(3)} + ${eq(4)*2} = ${cut(2)}.`],
        ['Alla staplar ska finnas kvar och vara lika höga. Hur många klossar kan du som mest plocka bort?',total-n,'En stapel får aldrig bli lägre än en kloss.',`Lämna en bottenkloss i var och en av de ${n} staplarna. Då får du ta bort ${total} − ${n} = ${total-n}.`],
        ['Två byggen som detta rivs. Hur många hela små kuber på 2 × 2 × 2 räcker klossarna till?',Math.floor(total/4),'Två lika byggen ger dubbelt så många klossar. En liten kub kräver åtta.',`Ett bygge innehåller ${floors.join(' + ')} = ${total}. Två ger ${2*total}. Det räcker till ${Math.floor(total/4)} hela kuber med åtta i varje.`]
      ]
    ];
    const [q,answer,hint,why]=tasks[level-1][i];
    const render=solved=>svg('Trappbyggnad utan hål under klossarna. Staplarnas höjd radvis från de bakre hörnen. '+plan.map(row=>row.join(', ')).join('. '),
      rect(5,4,340,272,24,'#ede7ff')+group(175,140,1,stackView(plan,solved,palette))+
      rect(355,4,200,272,24,'#d7f6f1')+label(455,35,'Våning',26)+
      seq(max).map(j=>{
        const z=max-1-j, y=45+((j+.5)*179/max);
        return group(411,y,.76,path('M-42-11 0-28 42-11 0 6Z',palette[z][0])+
          path('M-42-11 0 6V29L-42 12Z',palette[z][1])+path('M42-11 0 6V29L42 12Z',palette[z][2]))+
          label(492,y+11,z+1,36);
      }).join('')+label(455,257,'Inga hål',23));
    function walkthrough(){
      const task=10*level+i+1;
      const sources=new Map();
      const model=stackView(plan,true,palette,(tile,z,x,y)=>{
        if(!sources.has(tile))sources.set(tile,[]);
        sources.get(tile).push([155+.93*x,130+.93*y]);
      });
      const steps=[stepFrame('Varje siffra visar hur många klossar som står på varandra. Även dolda klossar räknas.',
        group(155,130,.93,model)+label(420,36,'Antal staplar',25)+
        seq(max).map(j=>{
          const h=max-j;
          return pop(pill(420,48+(j+.5)*192/max,216,`Höjd ${h} → ${eq(h)} st`,palette[h-1][0],21),j*260);
        }).join(''))];
      // Plocka isär bygget från de verkliga skärmpositionerna. Staplarna
      // behåller sin höjd. För hela lådor behövs även de tomma platserna.
      const columns=[...sources.values()].sort((a,b)=>a.length-b.length);
      if(task===26||task===33)while(columns.length<full)columns.push([]);
      const pitch=Math.min(55,424/columns.length);
      const pos=(j,z)=>[223+pitch*(j-(columns.length-1)/2),227-47*(z-1)];
      const bloc=(z,text='',fill=palette[z-1][0])=>rect(-pitch*.44,-18,pitch*.88,36,6,fill,2.4)+
        (text?label(0,8,text,23):path(`M${-pitch*.44+5}-10h${pitch*.88-10}`,'none',1.4));
      const slide=([x,y],[a,b],body,delay=0)=>group(a,b,1,motion('Slide',body,delay,`--sx:${x-a}px;--sy:${y-b}px`));
      const lay=fn=>columns.map((col,j)=>seq(col.length).map(z=>fn(col.length,z+1,j,col[z])).join('')).join('');
      const counts=(values,delay=0)=>values.map((v,k)=>
        pop(pill(492,pos(0,k+1)[1],88,`= ${v}`,v?palette[k][0]:'white',21),delay+120*k)).join('');
      const sumText=floors.join(' + ')+' = '+total;
      steps.push(stepFrame('Dra ut staplarna bredvid varandra. Nu kan vi räkna varje våning från vänster till höger.',
        pill(280,36,305,sumText,'white',26)+lay((h,z,j,src)=>slide(src,pos(j,z),bloc(z),58*j))+counts(floors,990)));
      // Varje ruta som räknas får ett märke. Räkna exakt den del som frågan gäller.
      const mark=(take,formula,note=why,score=false)=>{
        const values=Array(max).fill(0);
        const art=lay((h,z,j)=>{
          if((task===18||task===29)&&h===z)return group(...pos(j,z),1,motion('Lift',bloc(z),j*61));
          const value=Number(take(h,z));
          values[z-1]+=value;
          return group(...pos(j,z),1,value?pop(bloc(z,score?'+'+value:'✓'),j*70+(z-1)*95):motion('Dim',bloc(z),j*50));
        });
        steps.push(stepFrame(note,art+counts(values,580)+pop(pill(280,36,350,formula,mint,26),1150)));
      };
      const add=parts=>parts.join(' + ')+' = '+answer;
      const fill=target=>{
        const holes=[],spares=[];
        let art=columns.map((col,j)=>seq(Math.max(target,col.length)).map(k=>{
          const z=k+1,p=pos(j,z);
          if(z>target){spares.push(p);return '';}
          if(z>col.length){holes.push(p);return '';}
          return group(...p,1,bloc(z));
        }).join('')).join('');
        art+=holes.map((p,j)=>j<spares.length?slide(spares[j],p,bloc(target,'↓',sky),j*140):
          group(...p,1,pop(bloc(1,'+',mint),(spares.length?960:60)+j*46))).join('');
        const formula=task===27?`${answer} flytt${answer===1?'':'ar'}`:`${target} × ${columns.length} − ${total} = ${answer}`;
        steps.push(stepFrame(why,art+pop(pill(280,36,350,formula,mint,26),1250)+
          label(493,153,task===27?'Flytta':'Lägg till',21)+pill(493,194,88,task===27?'↓':'+',task===27?sky:mint)));
      };
      switch(task){
        case 11: mark((h,z)=>z===1&&h===max,answer+' med en kloss över',
          'Varje hög stapel har en bottenkloss med en kloss ovanpå. Räkna bockarna.'); break;
        case 29: mark((h,z)=>z===1&&h===max,answer+' med en kloss över'); break;
        case 18: mark((h,z)=>z<h,answer+' kvar'); break;
        case 12: case 17: case 22:
          mark(()=>true,sumText);break;
        case 13: mark((h,z)=>z===h,add([eq(1),eq(2)]));break;
        case 14: mark((h,z)=>z===1,n+' på botten');break;
        case 15: case 24: case 26: case 33: fill(max);break;
        case 16: mark((h,z)=>z===2,answer+' '+(answer===1?'ost':'ostar'));break;
        case 19: mark(()=>1,add([eq(2)*2,eq(1)]),why,true);break;
        case 21: mark((h,z)=>h===2&&z===2,`${floors[1]} − ${floors[2]} = ${answer}`);break;
        case 23: case 35: case 38: mark((h,z)=>z>1,add(floors.slice(1)));break;
        case 25: mark(h=>h<3,add([eq(1),2*eq(2)]));break;
        case 27: fill(2);break;
        case 28: mark((h,z)=>z===3?2:1,add([total,eq(3)]),why,true);break;
        case 31: mark((h,z)=>z>2,add(floors.slice(2)));break;
        case 32: mark((h,z)=>z===h?(h>2?5:2):0,add([n*2,3*floors[2]]),why,true);break;
        case 36: fill(3);break;
        case 37: mark((h,z)=>z>1&&z<h,add([eq(3),eq(4)*2]));break;
        case 34: case 39: {
          const cubes=task===39,amount=cubes?2*total:total,need=cubes?8:4;
          const unit=cubes?stackView([[2,2],[2,2]],false,palette):stackView([[4]],false,palette);
          const noun=cubes?'kuber':'torn';
          const art=seq(answer).map(j=>group(280+(j-(answer-1)/2)*(510/answer),127,
            Math.min(cubes ? .39 : .49,480/(answer*230)),pop(unit,j*180))).join('');
          steps.push(stepFrame(why,pill(280,36,345,`${amount} klossar i grupper om ${need}`,'white')+
            art+pop(pill(280,224,312,`${answer} ${noun} · ${amount%need} över`),1110)));
          break;
        }
      }
      return steps;
    }
    return put('klossbygget','rum',level,i,{q,hint,why,a:numbers(answer,answer+1,answer-1,answer>8?answer-3:answer+2),walkthrough},render);
  }


  // Hålpapper. Varje punkt är en cell på den hopvikta gula delen.
  // Positiva tal viker in från vänster eller uppifrån, negativa från höger eller nerifrån.
  function fold(level,i,v=0){
    const cards=[
      [
        [4,4,2,0,'10'], [4,4,0,2,'21'], [4,4,-2,0,'12'],
        [4,4,0,-2,'01 30'], [4,4,2,0,'00 12'], [4,4,0,2,'10 21'],
        [4,4,-2,0,'01 13 10'], [4,4,0,-2,'00 11 31'], [4,4,2,0,'10 01 13']
      ],[
        [4,4,2,2,'01'], [4,4,-2,2,'11'], [4,4,-2,-2,'00 11'],
        [6,4,3,-2,'00 11'], [6,4,-3,2,'21 10'], [4,6,-2,-3,'01 12'],
        [6,6,3,3,'00 11 12'], [6,6,-3,3,'01 10 22'], [6,6,3,-3,'20 01 12']
      ],[
        [5,4,1,0,'02 11 32'], [4,5,0,-2,'20 12 31'], [5,5,-2,0,'00 13 22'],
        [5,5,2,1,'10 23'], [5,5,-1,2,'31 02'], [5,5,1,-2,'00 31 12'],
        [6,5,-2,-2,'00 22 31'], [5,6,2,-1,'04 21 12'], [6,6,-2,2,'10 20 33']
      ]
    ];
    const [w,h,dx0,dy0,holes]=cards[level-1][i];
    // Spegla både viklinjen och hålen, innan frågan och facit skapas.
    const fx=v&1?-dx0:dx0,fy=v&2?-dy0:dy0;
    const x0=Math.max(fx,0),x1=w+Math.min(fx,0),y0=Math.max(fy,0),y1=h+Math.min(fy,0);
    const marks=holes.split(' ').map(([x,y])=>[v&1?x1-1-x:x0+Number(x),v&2?y1-1-y:y0+Number(y)]);
    const reflect=(x,n,d)=>{
      if(!d)return [x];
      const mirror=2*(d>0?d:n+d)-1-x;
      return mirror>=0&&mirror<n?[x,mirror]:[x];
    };
    const unfold=pts=>pts.flatMap(([x,y])=>reflect(y,h,fy).flatMap(v=>reflect(x,w,fx).map(u=>v*w+u)));
    const single=marks.map(([x,y])=>y*w+x);
    const answer=unfold(marks);
    const r=random(18293+2431*level+137*i+v*11317);
    const same=(xs,ys)=>xs.length===ys.length&&xs.every(x=>ys.includes(x));
    const choices=[answer];
    function offer(xs){
      if(choices.length<4&&!choices.some(ys=>same(xs,ys)))choices.push(xs);
    }
    const cells=seq(w*h);
    const inside=k=>k%w>=x0&&k%w<x1&&Math.floor(k/w)>=y0&&Math.floor(k/w)<y1;
    // Låt minst ett lockbete ha rätt hål i det gula fältet men fel i fliken.
    const empty=shuffle(cells.filter(k=>!answer.includes(k)&&!inside(k)),r);
    const moved=shuffle(answer.filter(k=>!inside(k)),r);
    if(empty.length&&moved.length)offer(answer.map(k=>k===moved[0]?empty[0]:k));
    // Andra rimliga hålmönster med samma antal hål.
    for(const k of shuffle(cells.filter(k=>inside(k)&&!single.includes(k)),r)){
      const sample=marks.slice();
      sample[r(sample.length)]=[k%w,Math.floor(k/w)];
      const alt=unfold(sample);
      if(alt.length===answer.length)offer(alt);
      if(choices.length===3)break;
    }
    if(fx&&fy){
      const cross=answer.filter(k=>(k%w<x0||k%w>=x1)&&(Math.floor(k/w)<y0||Math.floor(k/w)>=y1));
      if(cross.length)offer(answer.filter(k=>!cross.includes(k)));
    }
    for(const k of empty){
      if(choices.length===4)break;
      offer(answer.map(v=>v===moved[0]?k:v));
    }
    const sorted=shuffle(choices,r),correct=sorted.indexOf(answer);
    const top=fy>0?'uppifrån':'nerifrån',side=fx>0?'vänster':'höger';
    const direction=[fx?'från '+side:'',fy?top:''].filter(Boolean).join(' och ');
    const q=level===1?'Vik in det grå fältet och gör hål genom pappret. Hur ser pappret ut när du öppnar det?':
      level===2?'Vik in båda grå delarna och stansa hålen. Vilket papper får du när du viker upp?':
        'Vik in de grå fälten och stansa hålen. Vilket papper får du när du viker upp?';
    const hint=level<3?'Tänk att varje vikning är en spegel. Ett hål intill vecket får sin tvilling precis på andra sidan.':
      'Flikarna täcker inte hela pappret. Spegla bara hål som faktiskt går igenom en flik.';
    const why=`Vik in ${direction}. ${level===1?'Varje hål får en tvilling lika långt från vecket.':level===2?'Varje hål går genom fyra lager.':'Räkna lagren vid varje hål.'} Det blir ${level===3?marks.map(p=>unfold([p]).length).join(' + ')+' = ':''}${answer.length} hål. I bild ${correct+1} visar rosa prickar hålen i flikarna.`;
    const dx=109/Math.max(w,h);
    function sheet(mode,spots,solved=false){
      const fold=mode==='fold',punch=mode==='punch',plain=mode==='plain';
      const cell=plain?104/Math.max(w,h):dx;
      const arrow=(x,y,angle)=>group(x,y,.81,
        `<g transform="rotate(${angle})">${path('M-9-3H0V-8L10 0 0 8V3H-9Z',ink,1)}</g>`);
      let body=cells.map(k=>{
        if(punch&&!inside(k))return '';
        const x=(k%w)*cell,y=Math.floor(k/w)*cell;
        const fill=plain?'#fff9e6':inside(k)?gold:'#ccc9db';
        return rect(x,y,cell,cell,0,fill,1.3)+
          (spots.includes(k)?dot(x+cell/2,y+cell/2,cell*.33,solved&&!single.includes(k)?pink:ink,1.8):'');
      }).join('');
      if(fold){
        if(fx)body+=arrow((fx>0?fx/2:w+fx/2)*cell,(y0+y1)/2*cell,fx>0?0:180);
        if(fy)body+=arrow((x0+x1)/2*cell,(fy>0?fy/2:h+fy/2)*cell,fy>0?90:270);
      }
      body+=punch?rect(x0*cell,y0*cell,(x1-x0)*cell,(y1-y0)*cell,1,'none',3):
        rect(0,0,w*cell,h*cell,2,'none',3);
      return group(-w*cell/2,-h*cell/2-(plain?6:0),1,body);
    }
    const describe=spots=>spots.map(k=>`rad ${Math.floor(k/w)+1} kolumn ${k%w+1}`).join(', ');
    const render=solved=>svg(`${h} rader och ${w} kolumner. Vik in ${fx?Math.abs(fx)+' kolumner från '+side:''} ${fy?Math.abs(fy)+' rader '+top:''}. Hål i ${describe(single)}. `+
      sorted.map((opts,j)=>`Bild ${j+1}. ${describe(opts)}`).join('. '),
      rect(7,3,546,119,24,'#ede6ff')+
      label(71,73,'Vik',32)+group(179,62,1,sheet('fold',[]))+
      path('M259 63h42m-11-11 11 11-11 11','none',6)+
      group(381,62,1,sheet('punch',single))+label(487,73,'Hål',32)+
      sorted.map((spots,j)=>panel(j,solved&&correct===j,sheet('plain',spots,solved&&correct===j))).join(''));
    function walkthrough(){
      const cell=218/Math.max(w,h);
      const centered=body=>group(146-w*cell/2,130-h*cell/2,1,body);
      const border=rect(0,0,w*cell,h*cell,2,'none',3);
      const paint=(list,fill,holes,punch=false)=>list.map(k=>{
        const x=(k%w)*cell,y=Math.floor(k/w)*cell;
        const spot=dot(x+cell/2,y+cell/2,cell*.29,single.includes(k)?ink:pink,2.4);
        return rect(x,y,cell,cell,1,fill,1.8)+(holes.includes(k)?punch?pop(spot,holes.indexOf(k)*330):spot:'');
      }).join('');
      const dash=(x,y,X,Y)=>`<path d="M${x} ${y}L${X} ${Y}" stroke-dasharray="6 6" stroke-width="4"/>`;
      const text=(title,eq)=>label(401,94,title,26)+pop(pill(401,147,227,eq,mint,27),550);
      const base=cells.filter(inside);
      const startHoles=single.length===1?'det svarta hålet':'de svarta hålen';
      const steps=[stepFrame(`Vik in ${direction}. Börja med ${startHoles} i den gula delen.`,
        centered(paint(cells,'#d7d4e4',[])+paint(base,gold,single,true)+border)+text('Stansa',single.length+' hål'))];
      let open=base;
      // Fäll ut i omvänd ordning. Flikens grupp roterar runt just den kant
      // som veks in, även när fliken täcker mindre än halva pappret.
      for(const horizontal of [false,true]){
        if(horizontal?!fx:!fy)continue;
        const ax=horizontal?(fx>0?x0:x1)*cell:0,ay=horizontal?0:(fy>0?y0:y1)*cell;
        const flap=cells.filter(k=>!open.includes(k)&&(horizontal||k%w>=x0&&k%w<x1));
        const a=open.filter(k=>answer.includes(k)).length,b=flap.filter(k=>answer.includes(k)).length;
        const art=paint(cells,'#d7d4e4',[])+paint(open,'#fff7dd',answer)+paint(base,gold,single)+
          group(ax,ay,1,motion(horizontal?'FlipX':'FlipY',group(-ax,-ay,1,paint(flap,'#fffae7',answer))))+
          (horizontal?dash(ax,0,ax,h*cell):dash(x0*cell,ay,x1*cell,ay))+border;
        const edge=horizontal?side:fy>0?'uppåt':'nedåt';
        const note=b===a?'Varje hål får en tvilling lika långt från vecket.':
          'Spegla bara de hål som fliken täckte.';
        steps.push(stepFrame(`Vik ut ${horizontal?'åt ':''}${edge}. ${note}`,
          centered(art)+text('Fäll ut',`${a} + ${b} = ${a+b}`)));
        open=open.concat(flap);
      }
      steps.push(stepFrame(`Börja med ${startHoles}. Med de rosa hålen blir det ${answer.length} hål. Det stämmer med bild ${correct+1}.`,
        centered(paint(cells,'#fff7dd',answer)+border)+
        group(405,113,1.3,rect(-75,-74,150,154,17,'white',2.2)+sheet('plain',answer,true)+
          pop(pill(0,65,136,'Bild '+(correct+1),mint),350))));
      return steps;
    }
    return put('halpapper','rum',level,i,{q,hint,why,a:indices(correct),numbered:true,walkthrough},render);
  }

  for(let level=1;level<=3;level++){
    for(let i=0;i<9;i++){
      for (const make of [aliens,party,build,fold]) {
        const vary=v=>Object.assign(make(level,i,v),{vary});
        addQuestions([vary(0)]);
      }
    }
  }
})();

