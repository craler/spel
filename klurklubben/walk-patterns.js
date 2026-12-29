'use strict';
// En fristående tavla per steg. Formen, färgen och svaret hämtas ur samma
// variant som i frågan. Startläget för varje rörelse finns i CSS.
const PatternSteps = (() => {
  const navy='#241b46', plum='#6b43db', blue='#badeff', yellow='#ffdf62', green='#79eac1', pink='#ffb3cb', soft='#ede6fc';
  const step=(caption,body)=>({caption,html:
    `<svg class="pat-board" role="img" aria-label="${esc(caption)}" viewBox="0 0 520 248" fill="none" stroke="${navy}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`});
  const at=(x,y,inside,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">${inside}</g>`;
  const move=(body,from='scale(.6)',delay=0,fade=0)=>
    `<g class="pat-move" style="--from:${from};--wait:${delay}s;--fade:${fade}">${body}</g>`;
  const label=(x,y,value,size=26,fill=navy)=>
    `<text x="${x}" y="${y+size*.33}" fill="${fill}" stroke="none" text-anchor="middle" font-size="${size}">${esc(value)}</text>`;
  const box=(w,h,fill,r=12,weight=2.6)=>
    `<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke-width="${weight}"/>`;
  const trace=(d,delay=0,color=plum)=>`<path d="${d}" class="pat-line" pathLength="1" stroke="${color}" style="--wait:${delay}s"/>`;
  const arrow=(x,y)=>at(x,y,trace('M-25 0H25M11 -14L25 0 11 14'));
  function pill(x,y,str,color=yellow,delay=0) {
    const w=Math.min(491,Math.max(58,str.length*14+38));
    return at(x,y,move(box(w,44,color,20)+label(0,0,str,Math.min(27,640/str.length)),'translateY(15px)',delay));
  }
  const eq=(x,y,str,delay=0)=>pill(x,y,str,green,delay);
  function numberLine(nums,ops=[],done=-1,accent=[],color=yellow) {
    const dx=Math.min(104,508/nums.length), w=dx-10;
    return nums.map((n,i)=>{
      const x=260+(i-(nums.length-1)/2)*dx, answer=i===done;
      const tile=box(w,62,answer?green:accent.includes(i)?color:n==='?'?soft:'white')+
        label(0,0,n,Math.min(34,(w-5)/String(n).length*1.6));
      const hop=ops[i];
      return at(x,110,answer?move(tile,'translateY(-28px)',.46):tile)+
        (hop?at(x+dx/2,43,
          trace(`M${-dx*.42} 27Q0 -32 ${dx*.42} 27l-10 -2`,i*.08)+
          move(box(dx*.8,32,i%2?blue:yellow,14,2)+label(0,0,hop,Math.min(22,dx*1.09/hop.length)),'scale(.3)',i*.08+.14)):'');
    }).join('');
  }

  // Vartannat tal flyttas ner. Färger och lägen visar vilken rad som fortsätter.
  function interleave(q,nums) {
    const paired=q.id==='tal-1-03', plus=q.id==='tal-2-07', ans=q.a[0];
    const split=(stage)=>nums.map((n,i)=>{
      const odd=i%2, end=i===nums.length-1&&stage===2;
      const dx=62, from=260+(i-(nums.length-1)/2)*dx;
      const x=104+104*Math.floor(i/2),y=odd?150:60;
      const t=box(64,58,end?green:odd?blue:yellow)+label(0,0,end?ans:n,30);
      return at(x,y,move(t,stage===1?`translate(${from-x}px,${110-y}px)`:'scale(.7)',.05*i,.55));
    }).join('');
    return [
      step(paired?'Läs det första talet i varje par.':'Titta bara på vartannat tal.',
        numberLine(nums,[],-1,[0,2,4,6])+pill(260,189,paired?'Första ropet':'Plats 1, 3, 5 och 7')),
      step(paired?'Flytta ner det andra ropet. Båda raderna har samma tal.':
        plus?'Den gula raden ökar med 3. Vilken regel har den blå?':'Den gula raden ökar med 1. Vad gör talen i den blå?',
        split(1)+pill(260,215,paired?'Samma tal två gånger':plus?'4 + 3 = 7     7 + 3 = 10':'1, 2, 3, 4')),
      step(paired?'Första ropet ökar med tre. Efter tio ropar vi tretton.':
        plus?'Den blå raden dubblas varje gång. Det blå talet efter 8 blir 16.':'Den blå raden räknar ner ett steg i taget. Efter 7 kommer 6.',
        split(2)+eq(260,215,paired?'10 + 3 = 13':plus?'8 × 2 = 16':'7 − 1 = 6'))
    ];
  }
  function squares(q,nums){
    const show=(n,fill)=>at(260,98,
      Array.from({length:n*n},(_,i)=>{
        const col=i%n,row=Math.floor(i/n);
        return at((col-(n-1)/2)*29,(row-(n-1)/2)*29,
          move(box(27,27,row===n-1||col===n-1?fill:blue,5,1.8),'scale(.4)',(row+col)*.065));
      }).join(''))+eq(260,218,`${n} × ${n} = ${n*n}`,.48);
    return [
      step('Räkna plattorna längs en kant. En kvadrat har lika många rader som kolumner.',show(4,yellow)),
      step('En rad och en kolumn till ger fem plattor längs varje kant.',show(5,yellow)),
      step('Nästa kvadrat har sex rader med sex plattor i varje.',show(6,green)),
      step('Mellan fem gånger fem och sju gånger sju står alltså 36.',
        numberLine(nums.map(n=>n==='?'?q.a[0]:n),[],4)+eq(260,191,'6 × 6 = 36'))
    ];
  }
  function machine(q,key){
    const machineRules={
      14:['7','Lägg på fem poäng varje gång.',x=>x+' + 5'],
      26:['48','Ta isär talet och multiplicera de två siffrorna.',x=>x[0]+' × '+x[1]],
      28:['9','Multiplicera talet med talet som kommer direkt efter.',x=>x+' × '+(+x+1)],
      36:['64','Ta första siffrans kvadrat minus den andras kvadrat.',x=>x[0]+'² − '+x[1]+'²']
    };
    const [target,rule,op]=machineRules[key];
    const examples=Array.from(q.clue.matchAll(/(\d+) → (\d+)/g),m=>[m[1],m[2]]);
    examples.push([target,q.a[0]]);
    const draw=(n,answer,last)=>at(65,99,box(95,83,blue)+label(0,0,n,40))+arrow(144,99)+
      at(260,99,move(box(167,83,yellow)+label(0,0,op(n),34),'translateX(-84px)',.06))+arrow(375,99)+
      at(454,99,move(box(95,83,last?green:'white')+label(0,0,answer,40),'translateX(-84px)',.55));
    return examples.map(([n,answer],i)=>{
      const last=i===examples.length-1;
      const check=key===36?`${n[0]**2} − ${n[1]**2} = ${answer}`:`${op(n)} = ${answer}`;
      const caption=!i?rule:last?`Använd samma regel på ${n}. Då kommer ${answer} ut ur maskinen.`:
        `Prova med ${n} också. Fungerar regeln?`;
      return step(caption,draw(n,answer,last)+eq(260,196,check,.54));
    });
  }
  function numbers(q) {
    const key=q.level*10+Number(q.id.slice(-2)), nums=q.clue.split(', '),ans=q.a[0];
    if([14,26,28,36].includes(key))return machine(q,key);
    if([13,18,27].includes(key))return interleave(q,nums);
    if(key===23)return squares(q,nums);
    if(key===24||key===37) {
      return [2,3,4,5].map(i=>{
        const values=nums.map(n=>i>=4&&n==='?'?ans:n), x=values[i-1], y=values[i-2];
        const str=(key===24?`${y} + ${x}`:`2 × ${x} + ${y}`)+' = '+values[i];
        const captions=key===24?[
          'Lägg ihop de två gula talen för att få det gröna.',
          'Flytta ett steg åt höger och prova med 5 och 7.',
          'De två talen före luckan är 7 och 12. Lägg ihop dem.',
          'Kontrollera att svaret också ger sista talet.'
        ]:[
          'Dubbla det senaste gula talet och lägg till det andra gula talet.',
          'Flytta ett steg åt höger. Dubbla 9 och lägg till 4.',
          'Nu räknar vi 22 två gånger och 9 en gång. Det blir 53.',
          'Dubbla 53 och lägg till 22. Nu har vi hittat nästa tal!'
        ];
        return step(captions[i-2],
          numberLine(values,[],i,[i-2,i-1])+eq(260,194,str,.35));
      });
    }
    const rules={
      11:[['+2','+2','+2','+2','+2'],'Grodan hoppar förbi en sten i varje hopp.','Räkna två steg framåt från den sista stenen.','9 + 2 = 11'],
      12:[['−3','−3','−3','−3'],'Varje gång går hissen ner tre våningar.','Gå ner tre från 14. Ett hopp till ska ge 8.','14 − 3 = 11'],
      15:[['×2','×2','×2','×2','×2'],'Alla celler delar sig. Antalet dubblas.','Två lika stora grupper med 16 i varje ger 32.','16 + 16 = 32'],
      16:[['+1','+3','+1','+3','+1','+3'],'Titta på de korta och de långa hoppen var för sig.','Efter ett kort hopp är det dags för tre steg.','11 + 3 = 14'],
      17:[['+1','+2','+3','+4','+5'],'Jämför hoppen. Varje hopp blir ett steg längre.','Efter ett hopp på fyra tar vi fem steg.','13 + 5 = 18'],
      21:[['÷2','÷2','÷2','÷2','÷2'],'Läs från höger. Från 3 till 6 och sedan 12 dubblas talet.','Åt andra hållet halverar vi. Hälften av 48 är 24.','48 ÷ 2 = 24'],
      22:[['×2','+2','×2','+2','×2','+2'],'Dubbla först och lägg sedan till två. Mönstret börjar om.','Från 26 till 52 dubblade vi. Då ska vi lägga till två nu.','52 + 2 = 54'],
      25:[['+4','+6','+8','+10','+12','+14'],'Hoppen 4, 6, 8, 10 växer med två. Nu behövs ett hopp på 12.','Prova att byta ut 44 mot 43. Då blir hoppet precis 12 steg.','31 + 12 = 43'],
      31:[['+2','−4','+8','−16','+32','−64'],'Stegens storlek fördubblas. Plus och minus turas om.','Efter plus 32 följer minus 64. Vi passerar noll på vägen.','40 − 64 = −24'],
      32:[['+3','×2','+4','×2','+5','×2','+6'],'Läs hoppen två och två. Varannan gång dubblas talet.','Plusstegen är 3, 4, 5 och nu 6.','98 + 6 = 104'],
      33:[['+2','+3','+5','+7','+11','+13'],'Hoppen är primtal. De är bara delbara med 1 och sig själva.','12 är delbart med 2. Nästa primtal efter 11 är 13.','38 + 13 = 51'],
      34:[['+5','+10','+11','+13','+8','+7'],'Lägg ihop siffrorna för att hitta nästa hopp. Från 28 blir det 2 + 8.','För 70 är summan 7 + 0. Hoppa sju steg framåt.','70 + 7 = 77'],
      35:[['×2−1','×2−2','×2−3','×2−4','×2−5'],'Dubbla talet och dra sedan bort ett mer för varje gång.','Dubbla 102 så får du 204. Dra bort 5 den här gången.','102 × 2 − 5 = 199'],
      38:[['+4','+7','+12','+19','+28','+39'],'Jämför hoppen. Från 4 till 7 växer hoppet med 3. Från 7 till 12 med 5.','Nästa ökning är 11. Hoppet blir 28 + 11 = 39.','75 + 39 = 114']
    };
    const [ops,rule,end,check]=rules[key],error=key===25;
    const k=error?5:nums.indexOf('?'), solved=nums.map((n,i)=>i===k?(error?'43':ans):n);
    const known=ops.map((n,i)=>i===k||i===k-1?'':n);
    const compare=key===21?4:0;
    const result=[
      step(key===21?'Börja där du känner till två tal på slutet.':'Jämför två tal bredvid varandra. Vad händer på vägen?',
        numberLine(nums,[],-1,[compare,compare+1])+pill(260,191,key===21?'6  ←  3':nums[compare]+'  →  '+nums[compare+1])),
      step(rule,numberLine(nums,known)+pill(260,191,key===38?'Ökning    +3   +5   +7   +9':key===34?'28 + 2 + 8 = 38':key===21?'3 × 2 = 6':known.filter(Boolean).join('   ')))
    ];
    if(error)result.push(step('Från 31 till 44 är det 13 steg. Det är ett för mycket!',
      numberLine(nums,[...known.slice(0,4),'+13'], -1,[5],pink)+pill(260,191,'44 − 31 = 13',pink)));
    if(key===38)result.push(step('Ökningen följer de udda talen. Efter nio kommer elva.',
      numberLine([4,7,12,19,28,39],['+3','+5','+7','+9','+11'],5)+eq(260,191,'28 + 11 = 39')));
    result.push(step(end,numberLine(solved,ops,k)+eq(260,191,check,.46)));
    if(error)result.push(step('Sista hoppet blir 14 precis som det ska. Alltså var 44 det felaktiga talet.',
      numberLine(solved,ops,k)+eq(260,191,'43 + 14 = 57')));
    return result;
  }

  function pictures(q) {
    const key=q.level*10+Number(q.id.slice(-2)), row=q.diagram.split(' '), ans=q.a[0];
    const gap=row.indexOf('?'), matrix=row.length===9;
    const steps=[];
    const add=(caption,drawing)=>steps.push(step(caption,drawing));
    const info=code=>symbolInfo(code,q.variant||0);
    const icon=code=>info(code).s;
    const tile=(code,fill,body=icon(code))=>box(63,63,fill||'white',11)+body;
    const tableau=(active=[],done=false)=>{
      const dx=matrix?77:Math.min(99,510/row.length);
      return row.map((code,i)=>{
        const x=matrix?48+i%3*dx:260+(i-(row.length-1)/2)*dx, y=matrix?47+Math.floor(i/3)*77:94;
        const solved=done&&i===gap, lit=active.includes(i);
        const unit=tile(solved?ans:code,solved?green:lit?yellow:code==='?'?soft:'white');
        return at(x,y,solved?move(unit,'translateY(-28px)',.48):lit?move(unit,'scale(.86)',.08*active.indexOf(i),.5):unit,matrix?1.08:dx/72);
      }).join('');
    };
    const grid=(caption,ids,side,done=false)=>add(caption,tableau(ids,done)+side);
    const mark=(txt,color=yellow)=>pill(260,196,txt,color);
    const pair=(a,b)=>at(301,83,tile(a,blue),1.37)+arrow(378,83)+at(455,83,tile(b,green),1.37);
    const focus=(a,b)=>at(376,96,move(tile(a,b), 'scale(.5)',.18),2.1);
    const line=(n,color=yellow)=>pill(378,203,n,color);
    const start=row[0];
    // Den högra bilden rör sig från ursprungsläget till sitt riktiga slutläge.
    const demo=(a,b,from,txt,body=icon(b))=>
      at(112,97,tile(a,blue),2.42)+arrow(260,97)+
      at(408,97,tile(b,green,move(body,from,.13,.95)),2.42)+mark(txt,green);
    function turn(a,b,degrees) {return demo(a,b,`rotate(${-degrees}deg)`,Math.abs(degrees)+'° '+(degrees>0?'medurs':'moturs'));}
    function flip(a,b,axis='x') {
      const axes={x:['scaleX(-1)','Vänster ↔ höger','M260 28V169'],
        y:['scaleY(-1)','Upp ↔ ner','M334 97H482'],diag:['rotate(45deg) scaleY(-1) rotate(-45deg)','Byt rad och kolumn','M335 24l146 146']};
      const [from,label,d]=axes[axis];
      return demo(a,b,from,label)+`<path d="${d}" stroke="${plum}" stroke-dasharray="6 7"/>`;
    }
    const intro=(caption,tag='Start')=>add(caption,at(260,94,move(tile(start,blue)),2.45)+mark(tag));
    const finish=(caption,tag='Svaret')=>add(caption,at(260,94,move(tile(ans,green),'scale(.5)',.16),2.45)+mark(tag,green));
    function wTurn(a,b,deg,opposite=false) {
      const [arrowPart,dotPart]=icon(b).split(/(?=<circle)/);
      return demo(a,b,'scale(1)',opposite?'Pilen medurs, pricken moturs':'Båda delarna följer med',
        move(arrowPart,`rotate(${-deg}deg)`,.08,1)+move(dotPart,`rotate(${opposite?deg:-deg}deg)`,.28,1));
    }
    function slide(a,b) {
      const dx=((a[1]-1)%3-(b[1]-1)%3)*17,dy=(Math.floor((a[1]-1)/3)-Math.floor((b[1]-1)/3))*17;
      const [lines,dot]=icon(b).split(/(?=<circle)/);
      return demo(a,b,'scale(1)',dx?(dx>0?'Åt vänster':'Åt höger'):(dy>0?'Uppåt':'Nedåt'),
        lines+move(dot,`translate(${dx}px,${dy}px)`,.11,1));
    }
    if(q.cat==='rum') {
      if([11,12,14,16,21,23,25,28,34].includes(key)) {
        const [degrees,rule]={
          11:[180,'Vänd pilen ett halvt varv så att spetsen pekar åt motsatt håll.'],
          12:[180,'Pilen byter till motsatt håll varje gång. Det är ett halvt varv.'],
          14:[-90,'Tänk dig att golvet är under bilden. Vrid spetsen ner mot det.'],
          16:[90,'Pilen vrids ett kvarts varv medurs för varje steg.'],
          21:[90,'Ett kvarts varv är lika långt som tre timmar på en klocka.'],
          23:[45,'Även de sneda riktningarna räknas. Varje hopp är ett åttondels varv.'],
          25:[45,'Följ bara de gula rutorna. Från en gul ruta till nästa vrids pilen ett åttondels varv.'],
          28:[-90,'Följ foten på flaggstången. Den flyttar ett hörn moturs i taget.'],
          34:[225,'Varje hopp växer med ett åttondels varv. Räkna hopp på 1, 2, 3 och 4.']
        }[key];
        const from=gap<0?start:row[gap-(key===25?2:1)];
        if(gap<0)intro(q.hint);
        else grid(rule,key===25?[0,2,4,6]:[0,1],mark(key===25?'1, 3, 5, 7':key===34?'1, 2, 3, 4 …':'Följ rörelsen'));
        if(key===34)add('Titta på hoppet före luckan. Fyra åttondelar är ett halvt varv.',turn(row[3],from,180));
        add(gap<0?rule:key===34?'Nu ska pilen gå fem åttondels varv medurs.':key===25?'Gör samma vridning från den femte rutan.':'Upprepa rörelsen från bilden precis före luckan.',
          turn(from,ans,degrees));
        const end=key===28?'Nu är foten uppe till vänster. Tyget följde med hela vägen.':'Nu pekar pilen '+dirs[ans[1]]+'.';
        if(gap<0)finish(end);
        else grid(end,[gap-(key===25?2:1)],mark('Nästa bild',green),true);
      } else if([13,18,26].includes(key)) {
        const bounce=key===26;
        grid(bounce?'Börja i den sista rutan. Pricken är på väg tillbaka från höger.':
          key===13?'Första hoppet går från vänster till mitten.':'Följ hörnen medurs. Pricken hamnar först uppe till höger.',
          bounce?[2,3]:[0,1],mark(bounce?'Två hopp kvar':'Följ pricken'));
        if(bounce) {
          add('Första hoppet går åt vänster. Där måste pricken vända.',slide('m5','m4'));
          add('Andra hoppet går åt höger igen. Pricken hamnar tillbaka i mitten.',slide('m4',ans));
        } else {
          add(key===13?'Flytta pricken ett steg till åt höger.':'Från hörnet nere till höger fortsätter pricken längs nederkanten.',slide(row[gap-1],ans));
          grid(key===13?'Pricken hamnar till höger i mittenraden.':'Nu har pricken besökt alla fyra hörnen.',[gap-1],mark('Nästa bild',green),true);
        }
      } else if(key===15) {
        const left=start[1],right=start[2];
        intro('Kom ihåg vilken form som står till vänster och vilken som står till höger.');
        const part=(code,x)=>at(x,0,move(icon(code),`translateX(${-2*x/.52}px)`,.12,1),.52);
        add('Låt de två figurerna byta plats.',demo(start,ans,'scale(1)','Byt plats',part(right,-14)+part(left,14)));
        finish('Nu har vi '+indefinite(right)+' till vänster och '+indefinite(left)+' till höger.');
      } else if([17,22,35].includes(key)) {
        intro(q.hint);
        add(key===35?'Vik längs den streckade diagonalen. Varje prick byter radnummer och kolumnnummer.':
          'Spegla i sidled. Allt som var högt upp är fortfarande högt upp.',flip(start,ans,key===35?'diag':'x'));
        finish(key===17?'Övre vänster blir övre höger.':key===22?'Stången hamnar till höger. Nu pekar tyget åt vänster.':
          'Hörnpricken är kvar. De andra tre prickarna har bytt sida om diagonalen.');
      } else if([24,32].includes(key)) {
        intro('Håll ögonen på pricken i övre vänstra hörnet.');
        add(key===24?'Vrid hela rutan ett halvt varv.':'Vrid hela rutan ett kvarts varv moturs.',turn(start,ans,key===24?180:-90));
        finish(key===24?'Hörnpricken är nere till höger. De två andra har bytt plats med varandra.':
          'Hörnpricken är nere till vänster. De tre kantprickarna följde med.');
      } else if(key===27) {
        intro('De två prickarna finns kvar när pappret öppnas.');
        add('Rita en spegelkopia av varje prick lika långt på andra sidan mittlinjen.',
          demo(start,ans,'scale(1)','Två avtryck',icon(start)+move(icon('m34'),'scaleX(-1)',.1,1)));
        finish('De två gamla prickarna och två nya avtryck ger fyra prickar totalt.');
      } else if(key===31) {
        intro('Följ först toppen på flaggstången. Den pekar uppåt åt höger.');
        add('Spegla från vänster till höger. Nu pekar toppen uppåt åt vänster.',flip(start,'g7'));
        add('Spegla uppifrån och ner. Toppen pekar nu nedåt åt vänster.',flip('g7',ans,'y'));
        add('Kontrollera genom att vrida originalet ett halvt varv. Det ger samma bild!',turn(start,ans,180));
      } else if(key===33) {
        intro('Räkna tre åttondels varv. Det blir 135 grader.');
        add('Vrid medurs. Toppen pekar nu snett uppåt åt höger.',turn(start,'f1',135));
        add('Spegla i sidled. Toppen hamnar uppe till vänster och tyget byter sida.',flip('f1',ans));
      } else if(key===36) {
        grid('Följ först pilen. Den vrids ett kvarts varv medurs åt gången.',[0,1],mark('Ett kvarts varv'));
        add('Pricken går i motsatt riktning, ett hörn moturs.',wTurn(row[0],row[1],90,true));
        add('Gör båda rörelserna med den sista bilden före luckan.',wTurn(row[3],ans,90,true));
        grid('Efter fyra steg är pil och prick tillbaka där de började.',[0],mark('Tillbaka till start',green),true);
      } else if(key===37) {
        add('Först vrids flaggan ett kvarts varv medurs.',turn(start,row[1],90));
        add('Sedan speglas flaggan i sidled. Upprepa de här två rörelserna.',flip(row[1],row[2]));
        grid('Den femte flaggan är tillbaka på start. Nu är det dags att vrida igen.',[0,4],mark('Samma start'));
        grid('Den sjätte flaggan blir likadan som den andra.',[1],mark('Ett kvarts varv',green),true);
      } else if(key===38) {
        grid('Jämför mitten och slutet av första raden. Både pil och prick vänder.',[1,2],pair(row[1],row[2]));
        add('Vrid sista radens mittruta ett halvt varv. Följ både pilen och pricken.',wTurn(row[7],ans,180));
        grid('Pilen pekar neråt. Pricken hamnar längst ner till höger.',[7],focus(ans,green),true);
      }
      return steps;
    }

    // Upprepningar, luckor och överlagringar i mönster.
    function indefinite(code){return (code[0]==='H'?'ett ':'en ')+geom[code[0]][0];}
    const name=code=>geom[code[0]][0];
    const left=[0,3,6],middle=[1,4,7],right=[2,5,8],first=[0,1,2],second=[3,4,5],last=[6,7,8];
    if([11,13,14,18,21].includes(key)) {
      const n=[11,14].includes(key)?2:3;
      const model=first.slice(0,n), group=Array.from({length:n},(_,i)=>n+i);
      const size=key===14, open=key===18;
      grid(size?'Säg storleken på de två första figurerna.':n===2?'Läs de första två formerna högt.':'Läs de första tre formerna högt.',
        model,mark(size?'Stor, liten':row.slice(0,n).map(name).join(' · ')));
      grid(open?'Formerna börjar om. Titta nu på fyllningen. Tom och fylld turas om.':
        size?'Samma storlekar återkommer.':'Läs nästa grupp. Den börjar på samma sätt.',
        group,mark(open?'Tom, fylld, tom, fylld …':size?'Stor, liten …':'Samma grupp igen',blue));
      grid(size?'Efter en liten figur behövs en stor fylld figur.':
        open?'Samma form som på plats tre. Efter en tom figur behövs en fylld.':
          'Titta lika långt in i den förra gruppen. Där finns '+indefinite(ans)+'.',
        [gap-n],mark(size?'Stor':name(ans),green),true);
    } else if([12,22].includes(key)) {
      const count=row.map(c=>c==='?'?'?':+c[1]);
      grid('Räkna prickarna på varje tärning. Vad händer med antalet?',[0,1],mark(count.join('    ')));
      add(key===12?'Varje ruta får en prick till.':'Lägg till två prickar. Ta sedan bort en. Upprepa de två stegen.',
        numberLine(count,key===12?['+1','+1','+1']:['+2','−1','+2','−1'])+mark(key===12?'En till varje gång':'Två till, en bort'));
      const before=count[gap-1], plus=key===12?1:2;
      grid('Lägg till '+(plus===1?'en prick':'två prickar')+' på sista tärningen.',[gap-1],
        mark(before+' + '+plus+' = '+ans[1],green),true);
    } else if([15,16,23,24,32].includes(key)) {
      const sameColumn=key===16, byShape=key===24||key===32;
      grid(sameColumn?'Följ första kolumnen uppifrån och ner. Formen är likadan hela vägen.':
        key===15?'Läs första raden i sidled. Alla tre figurer har samma form.':
        key===24?'Jämför formerna på översta raden. De är likadana men storlek och fyllning ändras.':
          'Varje rad innehåller tre olika former. Vilken form saknas längst ner?',
        sameColumn?left:first,focus(start,blue)+line(sameColumn?'Kolumn 1':'Rad 1'));
      grid(sameColumn?'Läs nu kolumnen genom luckan. Vilken form står ovanför och nedanför?':
        key===15?'Samma regel gäller i nästa rad. Vad behöver sista raden?':
        key===23?'Kontrollera den sista kolumnen. Den saknar samma form som sista raden.':
        key===24?'Mittenkolumnen innehåller bara stora tomma former. Vilken form har mittenraden?':
          'På varje rad finns en liten fylld, en stor fylld och en stor tom figur. Vilken sort saknas?',
        key===23?right:key===32?last:key===15?second:middle,
        byShape?focus('?',soft)+line(key===24?'Stor och tom':'Liten och fylld'):
          focus(key===15?row[3]:sameColumn?row[1]:'?',soft)+line(key===15?'Rad 2':sameColumn?'Kolumn 2':'Kolumn 3'));
      grid(key===24?'Sätt ihop formen i mittenraden med den tomma fyllningen i mittenkolumnen.':
        key===32?'Kombinera den saknade formen med den saknade storleken och fyllningen.':
          'Nu följer hela tavlan regeln. Det som saknades var '+indefinite(ans)+'.',
        key===24?second:sameColumn?middle:last,focus(ans,green)+line('Svaret',green),true);
    } else if(key===17) {
      const a=+row[3][1],b=+row[5][1];
      grid('Antalet prickar ökar med ett för varje steg åt höger.',first,pair(row[0],row[1])+line('En till'));
      grid('I mittenraden ska antalet ligga mellan '+a+' och '+b+'.',second,pair(row[3],row[5])+line(a+'   ?   '+b));
      grid('Titta uppifrån och ner också. Antalet ökar med ett även där.',middle,focus(ans,green)+line(a+' + 1 = '+ans[1],green),true);
    } else if([25,31,36].includes(key)) {
      const sum=(ids,caption,done=false)=>{
        const [a,b,c]=ids.map(i=>i===gap?ans:row[i]);
        grid(caption,ids,focus(c,done?green:yellow)+line(a[1]+' + '+b[1]+' = '+c[1],done?green:yellow),done);
      };
      if(key===31) {
        sum([0,2,1],'Lägg ihop ytterkanterna. Summan hamnar i mitten.');
        sum([3,5,4],'Gör likadant på nästa rad. Tre och fem blir åtta.');
        sum([6,8,7],'På sista raden blir fyra och tre tillsammans sju.',true);
      } else {
        sum(first,'Lägg ihop prickarna i de första två rutorna. Jämför med den tredje.');
        sum(second,'Kontrollera att samma addition stämmer på nästa rad.');
        if(key===36)sum(middle,'Räkna neråt i mittenkolumnen. Tre och tre blir sex.',true);
        sum(last,key===36?'Kontrollera i sidled. Tre och sex blir nio.':'På sista raden ger tre och fyra tillsammans sju prickar.',true);
      }
    } else if(key===26) {
      grid('Jämför figuren till höger i första paret med den till vänster i andra paret.',[0,1],mark('Samma form'));
      const leap=(pair,next)=>at(125,96,tile(pair,blue),2.35)+arrow(260,96)+
        at(395,96,tile(next,green),2.35)+at(362,96,move(icon(pair[2]),'translateX(-174px)',0,1),1.17);
      add('Den högra figuren flyttar vidare och blir först i nästa par.',leap(row[2],row[3])+mark('Höger blir vänster'));
      grid('Bara ett svar börjar med '+indefinite(ans[1])+'.',[gap-1],mark('Nästa par',green),true);
    } else if(key===37) {
      grid('Titta på första raden. Både pilen och pricken rör sig åt samma håll.',[0,1],pair(row[0],row[1]));
      add('Varje steg vrids pilen ett kvarts varv medurs. Pricken går till nästa hörn medurs.',wTurn(row[7],ans,90));
      grid('Nu pekar pilen uppåt. Pricken är uppe till vänster.',[7],focus(ans,green),true);
    } else if([27,28,33,34,35,38].includes(key)) {
      const [rule,action,end]={
        27:['Titta på de två yttersta rutorna. Var syns deras prickar tillsammans?','Flytta båda prickarna till samma ruta i mitten.','Prickarna hamnar till vänster och höger på mittenraden.'],
        28:['Följ varje streck till den sista rutan. Alla streck följer med.','Lägg det sneda strecket över plustecknet.','Alla tre streck finns kvar. Det sneda går uppåt åt höger.'],
        33:['Titta på vänstra figuren i första rutan och högra figuren i andra rutan.','Ta en figur från varje ruta. Behåll vänster från första och höger från andra.','Nu sitter de båda yttersta figurerna ihop.'],
        34:['Två prickar på samma plats suddar ut varandra. Bara ensamma prickar stannar kvar.','Prickarna i mitten och uppe till höger är dubbla. De försvinner.','De båda vänstra hörnen har varsin prick.'],
        35:['Vilket streck finns i båda rutorna? Bara gemensamma streck får vara kvar.','Lägg bilderna på varandra. De streck som bara finns i en bild försvinner.','Kvar blir ett lodrätt streck och ett som lutar uppåt åt höger.'],
        38:['Vrid den första rutan medurs. Prickar som sedan hamnar på samma plats försvinner.','Övre högra hörnet har nu två prickar. Båda försvinner. Mitten får en prick.','Tre prickar blir kvar. Två till vänster och en i mitten.']
      }[key];
      const a=key===38?'m137':row[6], b=key===27?row[8]:row[7];
      grid(rule,first,focus(row[key===27?1:2],yellow)+line('Rad 1'));
      if(key===38)add('Vrid den första rutan på nedersta raden ett kvarts varv medurs.',turn(row[6],a,90));
      const parts=[a,b].map((s,i)=>{
        const x=i?438:82;
        const carry=key===33?at(i?14:-14,0,icon(s[i+1]),.52):icon(s);
        return at(x,101,tile(s,i?blue:yellow),1.98)+
          at(260,101,`<g class="pat-ghost">${move(carry,`translateX(${(x-260)/1.98}px)`,0,1)}</g>`,1.98);
      }).join('');
      add(action,at(260,101,box(63,63,green,11)+move(icon(ans),'scale(.85)',.82),1.98)+parts+
        mark(key===35?'Behåll gemensamma':key===34||key===38?'Ta bort dubbla':'Lägg ihop',green));
      grid(end,last,focus(ans,green)+line('Svaret',green),true);
    }
    return steps;
  }
  return {make(q){return q.visual?pictures(q):numbers(q);}};
})();
