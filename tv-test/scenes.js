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
    let q,hint,why,winner,other,wrong;
    if(level===1){
      const target=i<3?null:[1,0,2,3,2,0][i-3];
      winner=target===null?ref:change(ref,target);
      q=target===null?'Vilket monster ser precis ut som det översta?':
        ['Vem har bara ändrat antalet ögon?','Vem har bara ändrat munnen?','Vem har bara bytt vilken arm som vinkar?','Vem har bara flyttat stjärnan till den andra antennen?'][target];
      const rest=shuffle([0,1,2,3].filter(k=>k!==target),r);
      wrong=rest.slice(0,3).map((k,j)=>change(j===0?ref:winner,k));
      hint=target===null?'Jämför ögonen först. Titta sedan på munnen, armen och stjärnan.':
        'Hoppa över den del som ska ändras. Vilket monster har alla de andra detaljerna på rätt plats?';
      why=target===null?'Alla fyra detaljer stämmer. ':'Bara en detalj har ändrats. ';
    }else if(level===2){
      const extra=i<3?null:[0,1,0,1,0,1][i-3];
      winner=alter(ref,[2,3]);
      if(extra!==null)winner=change(winner,extra);
      q='Vilket monster är spegelbilden av det översta'+(extra===null?'?':
        extra===0?' fast med ett annat antal ögon?':' fast med en ny mun?');
      wrong=[change(winner,2),change(winner,3),extra===null?ref:change(change(winner,extra),extra)];
      hint='Tänk dig en spegel som byter höger och vänster. Följ både stjärnan och armen.';
      why='I spegeln byter armen och stjärnan sida. '+
        (extra===null?'':'Dessutom ändras '+(extra===0?'antalet ögon. ':'munnen. '));
    }else{
      const take=[[0,1],[2,3],[0,2],[1,3],[0,3],[1,2],[1,2],[0,2],[1,3]][i];
      other=alter(ref,[0,1,2,3]);
      const mirror=i>=6;
      const child=ref.map((v,j)=>take.includes(j)?v:other[j]);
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
    return put('monsterklubben','monster',level,i,{q,hint,a:indices(correct),numbered:true,why},render);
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
    return put('kalaset','logik',level,i,{q,hint,a:numbers(answer,answer-step,answer+step,step>1?n:answer-2),why:explain},render);
  }


  // Trappsteg mot kameran gör att alla staplars toppar syns. Inga svävande klossar.
  const faces=[
    [mint,'#46cba9','#229c97'],
    [gold,'#ffb53d','#fa8f45'],
    [pink,'#f6789d','#d65386'],
    [lilac,'#9785f2','#7360d0']
  ];
  function stackView(plan,numbered,palette){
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
    const blocks=tiles.map(t=>seq(t.height).map(z=>{
      const [top,l,r]=palette[z];
      return group(t.x,t.y-(z+1)*36,1,
        path('M-42 0L0 18V54L-42 36Z',l,2.4)+path('M42 0L0 18V54L42 36Z',r,2.4)+
        path('M0-18 42 0 0 18-42 0Z',top,2.4)+
        (numbered&&t.height===z+1?label(0,8,t.height,24):''));
    }).join('')).join('');
    return group(0,0,Math.min(251/(high-low),302/(right-left)),group(-(right+left)/2,-(high+low)/2,1,blocks));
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
    return put('klossbygget','rum',level,i,{q,hint,why,a:numbers(answer,answer+1,answer-1,answer>8?answer-3:answer+2)},render);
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
    return put('halpapper','rum',level,i,{q,hint,why,a:indices(correct),numbered:true},render);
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

