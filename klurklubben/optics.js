'use strict';
// Silhuetter och mått kommer från samma tal i frågan och i beviset.
// Varje bild ritas lokalt från frågans id och variant. Inga filter eller bildfiler.
const Optics = (() => {
  const ink='#241b46', plum='#6144bb', pink='#ff6e9c', aqua='#68e1bf', sky='#96deff', gold='#ffda47', paper='#f3efff';
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const place=(x,y,content,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a})">${content}</g>`;
  const pop=(s,t=350)=>`<g class="opt-pop" style="--ot:${t}ms">${s}</g>`;
  const slide=(s,x,y,a=0)=>`<g class="opt-slide" style="--ox:${x}px;--oy:${y}px;--oa:${a}deg">${s}</g>`;
  const guide=s=>`<g class="opt-guide">${s}</g>`;
  const hide=s=>`<g class="opt-hide">${s}</g>`;
  const dot=(x,y,r,c,w=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke-width="${w}"/>`;
  const box=(x,y,w,h,r,c,l=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke-width="${l}"/>`;
  const path=(d,c=ink,w=3,fill='none',dashes='')=>`<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" ${dashes?'stroke-dasharray="'+dashes+'"':''}/>`;
  const text=(x,y,t,c=ink,size=27)=>`<text x="${x}" y="${y}" font-family="Lilita,Arial,sans-serif" font-size="${size}" text-anchor="middle" fill="${c}" stroke="none">${t}</text>`;
  const badge=(x,y,i,yes=false,r=20)=>dot(x,y,r,yes?aqua:ink,2)+text(x,y+Math.round(.45*r),i+1,yes?ink:'white',Math.round(1.4*r));
  const svg=(content,alt,step=false)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300" role="img" aria-label="${alt}" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round"${step?' class="opt-show"':''}>${box(0,0,600,300,21,paper)}${content}</svg>`;
  const three=['1','2','3','Alla lika'];
  const px=i=>100+200*i;
  const py=i=>57+93*i;

  // Fyra bilder per del av stegen. Varje svar är rätt tre gånger på tolv versioner.
  function make(index,level,v) {
    const [slug,draw]=types[index], k=index+level*5;
    const winner=(v*3+k+Math.floor(v/4)*2)%4;
    const order=i=>(v%2?i:2-i)+Math.floor(v/4)+k;
    const rank=i=>order(i)%3;
    const color=[gold,pink,aqua][(k+Math.floor(v/4))%3];
    const varies=(i,n,d)=>n+(winner===i?d:0);
    const sizes=(n,d)=>[0,1,2].map(i=>varies(i,n,d));
    const {q,hint,why,steps,picture,proof,answers=three}=draw({
      level, winner, rank, color, sizes, v, k, is:i=>winner===3||winner===i
    });
    const answer=answers[winner], a=[answer,...answers.filter((_,i)=>i!==winner)];
    return {
      id:`opt-${slug}-${level}`, cat:'rum', family:'opt-'+slug, title:'Optisk illusion',
      optics:true, level, stage:Math.floor(index/4), variant:v, q, hint, why, a,
      get picture(){return svg(picture(),q)},
      get solution(){return svg(proof(),why)},
      vary:n=>make(index,level,n),
      walkthrough(){
        return [[hint,picture],...steps,[why,proof]].map(([caption,render])=>({
          caption,html:svg(render(),caption,true)
        }));
      }
    };
  }

  // Ebbinghaus och Delboeuf. Mät skivornas diametrar mellan samma två hjälplinjer.
  function discs({winner,level,v,rank,sizes,is,color},plates=false) {
    const small=plates && level===3;
    const base=plates?45:26;
    const radii=sizes(base,(small?-1:1)*[0,9,7,5][level]);
    const phase=(v%4)*Math.PI/12;
    const food=plates?'pannkakorna':'prickarna';
    const surround=()=>seq(3,i=>{
      const r=rank(i),size=[9,17,26][r],orbit=[50,57,65][r],sides=8-r;
      if (plates) {
        const radius=[66,80,94][r];
        return dot(px(i),134,radius,'white',4)+dot(px(i),134,radius-7,sky,2);
      }
      return seq(sides,j=>{
        const a=phase+j*2*Math.PI/sides;
        return dot(px(i)+Math.cos(a)*orbit,134+Math.sin(a)*orbit,size,plum,2);
      });
    });
    const discs=done=>seq(3,i=>place(px(i),134,
      dot(0,0,radii[i],plates?'#ffb554':color,3.5)+
      (plates?path('M-16 -23Q-6 -30 11 -24','#ffe2a2',5)+box(-10,-8,20,16,4,gold,2):'')+
      (done?path('M-'+radii[i]+' 0H'+radii[i],ink,3.5):''))+
      badge(px(i),266,i,done&&is(i)));
    const guides=()=>guide([-1,1].map(s=>path('M24 '+(134+base*s)+'H576',plum,3,'none','8 8')).join(''));
    const rule=plates?'En stor tallrik kan få en pannkaka att se mindre ut.':'En prick kan se mindre ut bland stora grannar.';
    const result=winner===3?'Alla tre når precis mellan linjerna.':small?
      'Bara nummer '+(winner+1)+' når inte ut till linjerna.':'Bara nummer '+(winner+1)+' sticker utanför linjerna.';
    return {
      q:plates?'Vilken pannkaka är '+(small?'minst':'störst')+' på bilden?':'Vilken prick i mitten är störst?',
      hint:'Täck över '+(plates?'tallrikarna':'de lila prickarna')+' i tanken. Jämför bara '+food+'.',
      why:result+' '+rule,
      picture:()=>surround()+discs(false),
      steps:[['Nu försvinner allt runt '+food+'. Själva storleken är kvar.',()=>hide(surround())+discs(false)]],
      proof:()=>discs(true)+guides()
    };
  }

  // Müller-Lyer, Ponzos räls och Oppel–Kundt. Håll ett ändstreck fast och flytta de andra intill.
  function lengths({winner,level,rank,color,sizes,is,v},type) {
    const flags=type==='fins', train=type==='rail';
    const shorter=level===3&&!flags;
    const base=train?189:flags?280:319;
    const lens=sizes(base,(shorter?-1:1)*[0,46,31,20][level]);
    const x=[0,1,2].map(i=>300+(rank(i)-1)*(train?9:24)-lens[i]/2);
    const origin=310-base/2;
    const tint=train||color===gold?'#bf315f':plum;
    const track=()=>{
      if(train){
        const upside=v%2===0;
        const rails=path('M252 9L86 291M348 9L514 291',ink,9)+
          seq(10,i=>{const y=12+i*11+i*i*2,d=48+(y-9)*166/282+16;return path('M'+(300-d)+' '+y+'h'+(2*d),'#8f88a1',5)});
        return upside?place(600,300,rails,180):rails;
      }
      return seq(3,i=>{
        const l=lens[i];
        if(flags) {
          const dir=rank(i)-1;
          const tail=d=>path('M'+(dir*d*43)+' -28L0 0L'+(dir*d*43)+' 28',ink,6);
          return place(x[i],py(i),tail(-1)+place(l,0,tail(1)));
        }
        const lines=[0,4,13+level][rank(i)];
        return place(x[i],py(i),seq(lines,j=>path('M'+((j+1)*l/(lines+1))+' -21v42',ink,4)));
      });
    };
    const pieces=state=>seq(3,i=>{
      const l=lens[i];
      const line=box(0,-6,l,12,0,tint)+path('M0 -12V12M'+l+' -12V12',tint,5);
      const body=state===2?slide(line,origin-x[i],0):line;
      return badge(45,py(i),i,state===2&&is(i))+place(x[i],py(i),body);
    });
    const ruler=()=>pop(path('M'+origin+' 15v270M'+(origin+base)+' 15v270','#009e81',4,'none','9 7'),1300);
    const rule=flags?'Ändarnas vinklar kan lura ögat.':train?
      'Där spåret smalnar av ser samma längd ofta större ut.':'Många små mellanrum kan få en sträcka att se längre ut.';
    const result=winner===3?'Alla tre slutar på samma linje.':'Streck '+(winner+1)+' slutar '+(shorter?'före':'efter')+' de andra.';
    return {
      q:'Vilket '+(tint===plum?'lila':'rosa')+' streck är '+(shorter?'kortast':'längst')+' på bilden?',
      hint:flags?'Följ bara det färgade strecket från ena änden till den andra.':train?'Jämför strecken på skärmen. Tänk bort spåret.':'Jämför de färgade strecken. Strunta i hur många svarta pinnar de korsar.',
      why:result+' '+rule,
      picture:()=>track()+pieces(0),
      steps:[['Nu syns bara strecken och ändarna. Vi kan flytta dem så att de börjar på samma ställe.',()=>hide(track())+pieces(1)]],
      proof:()=>pieces(2)+ruler()
    };
  }

  // Samma grå prov kan se olika ut beroende på omgivningen.
  function shades({winner,level,v,rank,is,sizes}) {
    const light=level!==2;
    const grays=sizes(136+(v%3-1)*7,(light?1:-1)*[0,48,34,26][level]);
    const surround=()=>seq(3,i=>{
      const c=['#241d37','#62616e','#fffeff'][rank(i)];
      return box(px(i)-96,16,192,212,15,c,3);
    });
    const patches=state=>seq(3,i=>{
      const c=grays[i], size=100;
      const square='<g shape-rendering="crispEdges">'+box(-size/2,-size/2,size,size,0,'rgb('+[c,c,c].join(',')+')')+'</g>';
      const done=state===2;
      const pos=done?px(i)+(1-i)*100:px(i);
      return place(px(i),122,done?slide(square,(1-i)*100,0):square)+
        place(px(i),263,done?slide(badge(0,0,i,is(i)),pos-px(i),0):badge(0,0,i));
    });
    const rule='Mot en mörk bakgrund kan grått se ljusare ut.';
    const result=winner===3?'Rutorna flyter ihop. Samma grå ton!':
      'Ruta '+(winner+1)+' är '+(light?'ljusare':'mörkare')+' än de andra.';
    return {
      q:'Vilken av de tre små grå rutorna är '+(light?'ljusast':'mörkast')+'?',
      hint:'Jämför bara mitten av varje ruta. Vad händer om vi tar bort de stora ramarna?',
      why:result+' '+rule,
      picture:()=>surround()+patches(0),
      steps:[['Vi tar bort ramarna men behåller exakt samma grå färg i varje ruta.',()=>hide(surround())+patches(1)]],
      proof:()=>patches(2)
    };
  }

  // Kanizsa. Ljus bakgrund och luckor i tre skivor ger en triangel med skenbara kanter.
  function cuts({winner,level,rank,is,v}) {
    const angles=[-15,0,15];
    function dots() {
      const r=31, h=96, d=h*Math.sqrt(3)/2;
      const circle=path('M0 0 L'+(r*.5)+' '+(r*Math.sqrt(3)/2)+' A'+r+' '+r+' 0 1 1 '+r+' 0Z',ink,2,ink);
      return place(-h/2,d/3,circle,-60)+place(h/2,d/3,circle,180)+place(0,-2*d/3,circle,60);
    }
    const group=(i,body)=>place(px(i),134,body,angles[rank(i)]*(v%2===0?1:-1));
    const backgrounds=()=>seq(3,i=>group(i,dots()));
    const real=(show)=>seq(3,i=>{
      const w=[0,6,4,3][level];
      const frame=path('M-48 27.713L0 -55.426L48 27.713Z',show?plum:'#a495ba',w);
      return (winner===i?group(i,frame):'')+badge(px(i),260,i,show&&is(i));
    });
    return {
      answers:['1','2','3','Ingen'],
      q:'Vilken triangel har en linje ritad längs alla tre sidor?',
      hint:'Titta på mellanrummen mellan de mörka skivorna. Finns det en linje där?',
      why:(winner===3?'Ingen hel triangel var ritad.':'Bara nummer '+(winner+1)+' har ritade sidor.')+' Hjärnan kan fylla i kanter som saknas.',
      picture:()=>backgrounds()+real(false),
      steps:[['Skivorna bleknar. En ritad linje ska ligga kvar på samma plats.',()=>hide(backgrounds())+real(false)]],
      proof:()=>real(true)+seq(3,i=>winner!==i?pop(place(px(i),126,path('M-19 -19L19 19M-19 19L19 -19','#ab446b',8)),320+180*i):'')
    };
  }

  // Kaféväggen. En utpekad fog kan också ha en liten riktig lutning eller knäck.
  function bricks({winner,level,v,color}) {
    const a=[0,17,11,7][level], bend=[-a,a,0,0][winner], middle=winner===3?-a*1.5:0;
    const wave=()=>path(`M60 ${150-bend}L300 ${150+middle}L540 ${150+bend}`,'#9b93a9',6);
    const walls=()=>seq(6,r=>{
      const unit=60;
      const row=(r+(v%2))%4;
      const offset=[0,1,2,1][row]*([.4,.5,.57][Math.floor(v/4)])*unit;
      const boundary=i=>(i-1)*unit+offset;
      function y(x,row) {
        const rise=(x-300)/240;
        const dy=rise*bend+middle*(1-Math.abs(rise));
        return 150+40*(row-3)+dy;
      }
      return seq(12,i=>{
        const x1=Math.max(54,boundary(i)), x2=Math.min(546,boundary(i+1));
        if(x2<=x1)return '';
        const xs=x1<300&&300<x2?[x1,300,x2]:[x1,x2];
        const poly=[...xs.map(x=>[x,y(x,r)]),...xs.reverse().map(x=>[x,y(x,r+1)])];
        return path('M'+poly.map(p=>p.join(' ')).join('L')+'Z','#9692a4',2.8,(i+Math.floor(v/2))%2?'#211d37':'#fff');
      });
    });
    const flags=()=>[1,-1].map(s=>place(300+s*240,150+s*bend,path('M0 0L29 -16V16Z',ink,3,color),s===1?0:180)).join('');
    const grid=()=>guide(path('M60 150H540','#d03266',3,'none','9 8'));
    const answers=['Uppåt','Nedåt','Vågrätt','Böjer av'];
    return {
      answers,q:'Följ fogen mellan pilarna åt höger. Hur går den?',
      hint:'Se efter om pilarna är lika högt upp. Kontrollera sedan mitten.',
      why:['Fogen går uppåt åt höger.','Fogen går nedåt åt höger.','Fogen ligger precis vågrätt.','Fogen böjer av på mitten.'][winner]+' Förskjutna plattor kan lura ögat att se en lutning.',
      picture:()=>walls()+wave()+flags(),
      steps:[['Vi tar bort kaklet. Den grå fogen blir kvar.',()=>hide(walls())+wave()+flags()]],
      proof:()=>wave()+flags()+grid()+pop(text(300,73,answers[winner]))
    };
  }

  // Poggendorff. En rak linje fortsätter under en färgad remsa.
  function bridge({winner,level,color,v}) {
    const up=v%2===1, dir=up?-1:1;
    const pitch=[0,45,38,31][level]+Math.floor(v/4);
    const goal=winner===3?1.5:winner;
    const rise=50+(v%4)*5;
    // En gemensam förskjutning håller båda ändarna väl inne i bilden.
    const Y=x=>150+dir*((x-286)*rise/220-(2-goal)*pitch/2);
    const start=Y(190),end=Y(410);
    const candidates=seq(3,i=>{
      const change=(i-goal)*pitch*dir;
      return path(`M410 ${end+change}L506 ${Y(506)+change}`,ink,6)+badge(542,Y(506)+change,i,false,Math.min(20,pitch/2-1));
    });
    const left=path(`M66 ${Y(66)}L190 ${start}`,ink,6);
    const wall=box(190,8,220,284,12,color,3);
    const answer=winner===3?'Inget av spåren passar. Linjen hamnar mellan två spår.':'Linjen möter spår '+(winner+1)+'.';
    const proof=()=>left+candidates+guide(path(`M190 ${start}L410 ${end}`,'#c32861',6,'none','10 8'))+
      pop(dot(410,end,10,winner===3?pink:aqua,3),1380);
    return {
      answers:['1','2','3','Inget'],
      q:'Vilket spår till höger fortsätter det vänstra spåret rakt fram?',
      hint:'Följ lutningen från vänster. Lägg gärna ett rakt papper längs strecket.',
      why:answer+' Remsans kanter gör det knepigt att följa en sned linje.',
      picture:()=>left+candidates+wall,
      steps:[['Låt remsan försvinna och fortsätt i samma riktning med blicken.',()=>left+candidates+hide(wall)]],
      proof
    };
  }


  // Zöllner. De korta strecken lutar åt olika håll även när de långa är parallella.
  function hatches({winner,level,v,rank,is}) {
    const slope=[0,24,16,10][level]*(v%2===0?1:-1);
    const long=done=>seq(3,i=>{
      const y=py(i),dy=i===winner?slope:0;
      return badge(41,y,i,done&&is(i))+path(`M95 ${y-dy}L563 ${y+dy}`,plum,8);
    });
    const short=()=>seq(3,i=>seq(12+level,j=>{
      const t=(j+.5)/(12+level),y=py(i)+(i===winner?(2*t-1)*slope:0);
      const dir=rank(i)===1?-1:1, dx=(20+(v%3)*3)*dir;
      return place(95+468*t,y,path(`M${-dx} -23L${dx} 23`,ink,4));
    }));
    const rule=()=>seq(3,i=>guide(path(`M77 ${py(i)}h503`,pink,3,'none','10 8')));
    return {
      answers:['1','2','3','Inget'],
      q:'Vilket långt lila streck lutar på riktigt?',
      hint:'Jämför höjden på de lila streckens ändar. De små strecken får luta hur de vill.',
      why:(winner===3?'Alla tre är vågräta.':'Nummer '+(winner+1)+' går snett.')+' De små streckens riktning kan lura oss.',
      picture:()=>short()+long(false),
      steps:[['Vi suddar ut de små strecken. Har du ändrat dig?',()=>hide(short())+long(false)]],
      proof:()=>long(true)+rule()
    };
  }

  // Jastrow. Samma vinkel och tjocklek, men ibland olika radier.
  function bends({winner,level,v,color,sizes,is}) {
    const radius=sizes(244,[0,43,29,20][level]);
    const angle=(v%3+34)*Math.PI/180;
    const thickness=36, side=v%2===1?1:-1;
    const arc=(r,fill)=>{
      const s=Math.sin(angle), c=1-Math.cos(angle);
      // Från ytterbågens vänsterkant till höger, sedan tillbaka längs innerbågen.
      const u=r-thickness;
      return path(`M${-r*s} ${-r*c}A${r} ${r} 0 0 0 ${r*s} ${-r*c}L${u*s} ${-thickness-u*c}A${u} ${u} 0 0 1 ${-u*s} ${-thickness-u*c}Z`,ink,3.5,fill);
    };
    const pieces=done=>seq(3,i=>{
      const x=312+(i-1)*30*side, y=102+i*74, offset=312-x;
      const shape=arc(radius[i],done&&is(i)?aqua:color);
      return place(x,y,done?slide(shape,offset,0):shape)+badge(46,y-32,i,done&&is(i));
    });
    const check=()=>pop([-1,1].map(s=>path('M'+(312+s*244*Math.sin(angle))+' 25v240',plum,3,'none','8 7')).join(''),1450);
    return {
      q:'Vilken böjd bit är bredast från vänster till höger?',
      hint:'Jämför de yttersta spetsarna. Ta en bit i taget.',
      why:(winner===3?'Alla tre är lika breda.':'Bara bit '+(winner+1)+' sticker ut på båda sidor.')+' En kort innerkant bredvid en lång ytterkant kan lura ögat.',
      picture:()=>pieces(false),
      steps:[['Vi skjuter bitarna åt sidan så att mitten hamnar på samma lodräta linje.',()=>pieces(true)]],
      proof:()=>pieces(true)+check()
    };
  }

  // Hermann-rutnät. Räkna bara de grå fläckar som verkligen finns kvar när rutorna tas bort.
  function grid({winner,level,v}) {
    const tile=[0,68,61,51][level], gap=[0,16,14,12][level]+Math.floor(v/4);
    const rows=[0,4,4,5][level],cols=[0,8,9,10][level];
    const x=(600-cols*tile+gap)/2,y=(300-rows*tile+gap)/2;
    const count=(rows-1)*(cols-1),index=j=>(v*7+Math.floor(v/4)*3+level+j*11)%count;
    const panels=()=>box(8,6,584,288,14,'white')+
      seq(rows,r=>seq(cols,c=>box(x+c*tile,y+r*tile,tile-gap,tile-gap,1,'#211d36')));
    const points=show=>seq(winner,j=>{
      const i=index(j),a=x+tile*(1+i%(cols-1))-gap/2,b=y+tile*(1+Math.floor(i/(cols-1)))-gap/2;
      return dot(a,b,gap*.47,'#89868f')+(show?pop(path('M'+(a-16)+' '+b+'a16 16 0 1 0 32 0a16 16 0 1 0 -32 0',plum,4),j*330):'');
    });
    const plain=box(8,6,584,288,14,'white');
    return {
      answers:['0','1','2','3'],
      q:'Hur många grå prickar är faktiskt ritade i de vita korsningarna?',
      hint:'Titta rakt på en korsning i taget. En riktig prick stannar kvar.',
      why:(winner===0?'Ingen prick är ritad.':winner===1?'En enda prick är ritad.':winner+' prickar är ritade.')+' I ögonvrån kan det dyka upp grå fläckar som försvinner när du tittar på dem.',
      picture:()=>panels()+points(false),
      steps:[['Nu försvinner de mörka rutorna. Prickarna som verkligen är ritade ligger kvar.',()=>plain+hide(panels())+points(false)]],
      proof:()=>plain+points(true)+(winner===0?pop(text(300,161,'0 prickar',plum,38)):'')
    };
  }

  const types=[
    ['circles',o=>discs(o)], ['arrows',o=>lengths(o,'fins')], ['shade',shades], ['triangles',cuts],
    ['train',o=>lengths(o,'rail')], ['plates',o=>discs(o,true)], ['grid',grid], ['hatch',hatches],
    ['bridge',bridge], ['stripes',o=>lengths(o,'ticks')], ['cafe',bricks], ['arcs',bends]
  ];
  const items=[1,2,3].flatMap(level=>types.map((_,index)=>make(index,level,0)));
  return {items};
})();

