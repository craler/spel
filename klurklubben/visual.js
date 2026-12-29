'use strict';
// Bildalfabet. Alla koordinater anges i en ruta på 60 gånger 60 enheter.
const geom={
 C:['cirkel','<circle r="19"/>','#ff85a6'],
 S:['kvadrat','<rect x="-18" y="-18" width="36" height="36" rx="3"/>','#a68aff'],
 T:['triangel','<path d="M0-21 22 17h-44Z"/>','#ffda40'],
 D:['romb','<path d="M0-23 21 0 0 23-21 0Z"/>','#69e0c3'],
 H:['hjärta','<path d="M0-10C-18-32-37-4 0 19 37-4 18-32 0-10Z"/>','#ff6e83']
};
const dice=['','5','19','159','1379','13579','134679','1235789','12346789','123456789'];
const loc=['','uppe till vänster','uppe i mitten','uppe till höger','i mitten till vänster','i mitten','i mitten till höger','nere till vänster','nere i mitten','nere till höger'];
const dirs=['upp','snett uppåt åt höger','åt höger','snett nedåt åt höger','ned','snett nedåt åt vänster','åt vänster','snett uppåt åt vänster'];
const pictureColors=['#ff85a6','#a68aff','#ffda40','#69e0c3','#79caff','#ffa654','#fe7a79'];
function symbolInfo(code,v=0){
  const tone=(i,base)=>v?pictureColors[(i+v)%pictureColors.length]:base;
  const fill=k=>tone('CSTDH'.indexOf(k),geom[k][2]);
  const first=code[0], mod=code.slice(1);
  let name,s;
  const dot=(x,y,r=5,color=tone(2,'#6545d7'))=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke-width="1.7"/>`;
  if(geom[first]){
    const [n,d]=geom[first],c=fill(first),size=mod.includes('s')?.55:1,open=mod.includes('o');
    name=(size<1?'liten ':'')+(open?'tom ':'fylld ')+n;
    s=`<g transform="scale(${size})" fill="${open?'white':c}" stroke-width="${3/size}">${d}</g>`;
  }else if(first==='n'||first==='m'){
    const dots=first==='n'?dice[mod]:mod;
    name=first==='n'?mod+' '+(+mod===1?'prick':'prickar'):'Prickar '+[...dots].map(x=>loc[x]).join(', ');
    s=(first==='m'?'<path d="M-9-26v52M9-26v52M-26-9h52M-26 9h52" stroke="#cec4e4" stroke-width="1.3"/>':'')+
    [...dots].map(v=>dot((((+v-1)%3)-1)*17,(Math.floor((+v-1)/3)-1)*17,5.6)).join('');
  }else if(first==='a'){
    name='Pil '+dirs[+mod];
    s=`<path transform="rotate(${45*mod})" d="M0-23 17-3H7V21H-7V-3H-17Z" fill="${tone(3,'#68d9c1')}"/>`;
  }else if(first==='b'){
    const bars=['M0-22V22','M-16 16 16-16','M-22 0H22','M-16-16 16 16'];
    name='Streck '+[...mod].map(x=>['lodrätt','snett uppåt','vågrätt','snett nedåt'][x]).join(', ');
    s=`<path stroke="${['#241b46','#7334ad','#165394','#b02d55','#006654'][v%5]}" stroke-width="5" d="${[...mod].map(v=>bars[v]).join(' ')}"/>`;
  }else if(first==='f'||first==='g'){
    const left=first==='g';
    name=`Flagga med toppen ${dirs[+mod]}, tyget åt ${left?'vänster':'höger'} sett från foten mot toppen`;
    s=`<g transform="rotate(${45*mod}) scale(${left?-1:1} 1)"><path d="M-10 21V-19H15L9-10 15-2H-10" fill="${tone(0,'#ff827e')}"/><path d="M-16 21h12" stroke-width="5"/></g>`;
  }else if(first==='w'){
    name=`Pil ${dirs[+mod[0]]}, prick ${loc[mod[1]]}`;
    s=`<path transform="rotate(${45*mod[0]})" d="M0-15 10-2H4V14H-4V-2H-10Z" fill="${tone(4,'#ffca27')}" stroke-width="2.4"/>`+
    dot((mod[1]-1)%3*20-20,Math.floor((mod[1]-1)/3)*20-20,5);
  }else if(first==='p'){
    name='Två figurer, '+[...mod].map(v=>geom[v][0]).join(' följd av ');
    s=[...mod].map((k,i)=>`<g fill="${fill(k)}" transform="translate(${i?14:-14} 0) scale(.52)" stroke-width="4">${geom[k][1]}</g>`).join('');
  }else if(first==='?'){name='Lucka';s='<text text-anchor="middle" y="13" fill="#6d44cf" font-family="Lilita,sans-serif" font-size="39" stroke="none">?</text>'}
  else throw new Error('Okänd bild '+code);
  return {name,s};
}
function symbol(code,v=0){
  const {name,s}=symbolInfo(code,v);
  return `<svg role="img" aria-label="${name}" viewBox="0 0 60 60" fill="none" stroke="#241b46" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.1"><g transform="translate(30 30)">${s}</g></svg>`;
}
function board(str,v=0){
  const cells=str.split(' '),cols=cells.length===9?3:cells.length;
  return `<div class="board ${cols===3&&cells.length===9?'matrix':''}" style="--cols:${cols}">${cells.map(c=>`<span class="${c==='?'?'missing':''}">${symbol(c,v)}</span>`).join('')}</div>`;
}
// Behåll regeln. Flytta samma symbol på tavlan, bland svaren och i förklaringen.
function pictureVersion(base,v) {
  const change=(fn,why,hint=base.hint,q=base.q)=>({...base,why,hint,q,
    diagram:base.diagram.split(' ').map(code=>code==='?'?code:fn(code)).join(' '),
    a:base.a.map(fn)});
  const swaps=['CSTDH','HTDCS','TDHSC','DHCST','SCDHT','TCDSH','HSDTC','STHCD','DTSHC','CHTSD','TSCHD','SHDTC'];
  const name=k=>geom[swaps[v]['CSTDH'.indexOf(k)]][0];
  const shape=code=>code.replace(/[CSTDH]/g,k=>swaps[v]['CSTDH'.indexOf(k)]);
  const reasons={
    'monster-1-01':`Säg raden högt. Först ${name('C')}, sedan ${name('S')}. Paret upprepas och nästa form är ${name('S')}.`,
    'monster-1-03':`Gruppen är ${name('C')}, ${name('C')}, ${name('T')}. De två första syns igen. Nu är det dags för formen ${name('T')}.`,
    'monster-1-05':`I varje rad är alla tre figurerna likadana. I sista raden har de formen ${name('S')}.`,
    'monster-1-06':`Varje kolumn har sin egen form. Både ovanför och under luckan är formen ${name('T')}.`,
    'monster-1-08':`Former i tur och ordning är ${name('C')}, ${name('T')}, ${name('S')}. Tom och fylld turas om. Nu behövs en fylld figur med formen ${name('S')}.`,
    'monster-2-01':`Varje grupp är ${name('H')}, ${name('S')}, ${name('S')}. Nästa grupp börjar alltså med formen ${name('H')}.`,
    'monster-2-03':`Varje rad behöver ${name('C')}, ${name('T')} och ${name('D')}. Formen ${name('C')} saknas i sista raden och i högra kolumnen.`,
    'monster-2-04':`Varje rad har samma form. I mittenraden är det ${name('D')}. Mittenkolumnen behöver en stor, tom figur.`,
    'monster-2-06':`Varje par börjar med det förra parets högra figur. Bara ett alternativ börjar med formen ${name('H')}.`,
    'monster-3-02':`Varje rad och kolumn har tre former och tre utföranden. Sista raden saknar formen ${name('T')} och en liten fylld figur. Kombinera dem.`,
    'monster-3-03':`Ta vänster figur från första rutan och höger figur från andra rutan. Då får du ${name('D')} följd av ${name('T')}.`,
    'rum-1-05':`Byt plats på de två figurerna. Nu är det ${name('H')} till vänster och ${name('C')} till höger.`
  };
  if (reasons[base.id]) return change(shape,reasons[base.id]);
  if (base.id==='monster-1-04') return change(shape,
    `Stor och liten turas om. Alla figurer är fyllda, så det blir en stor fylld figur med formen ${name('H')}.`,
    'Säg både storlek och om figuren är fylld.','Vilken storlek ska nästa figur ha?');
  const turns={
    'rum-1-01':'Ett halvt varv ger motsatt riktning.',
    'rum-1-02':'Pilen växlar mellan två motsatta håll.',
    'rum-1-06':'Varje steg är ett kvarts varv medurs.',
    'rum-2-01':'Ett kvarts varv medurs är tre timmar på en klocka.',
    'rum-2-03':'Räkna även de sneda riktningarna. Varje steg är ett åttondels varv medurs.',
    'rum-2-05':'Följ plats 1, 3, 5 och 7. Mellan dem går pilen ett åttondels varv medurs.',
    'rum-3-04':'Hoppen är 1, 2, 3 och 4 åttondelar medurs. Nästa hopp är 5 åttondelar.'
  };
  if (turns[base.id]) {
    const shift=base.level===1||base.id==='rum-2-01'?2*v:v;
    const rotate=code=>'a'+((+code[1]+shift)%8);
    return change(rotate,turns[base.id]+' Därför pekar nästa pil '+dirs[rotate(base.a[0])[1]]+'.',
      base.id==='rum-2-01'?'Tänk att pilen är en klockvisare. Flytta den tre timmar framåt.':base.hint);
  }
  if (['monster-1-02','monster-1-07','monster-2-02'].includes(base.id)) {
    const add=code=>'n'+(+code[1]+v%4),answer=add(base.a[0])[1];
    const why={'monster-1-02':'Varje ny bild får en prick till.',
      'monster-1-07':'Antalet ökar med ett både åt höger och nedåt.',
      'monster-2-02':'Lägg till två och ta bort en växelvis. Nu ska vi lägga till två.'};
    return change(add,why[base.id]+' Nästa bild ska ha '+answer+' prickar.');
  }
  return {...base};
}
function visual(cat,level,rows){
  addQuestions(rows.map(([q,diagram,answers,hint,why],i)=>{
    const base={id:cat+'-'+level+'-'+String(i+1).padStart(2,'0'),cat,level,q,diagram,a:answers.split(' '),hint,why,visual:true};
    base.vary=v=>pictureVersion(base,v);
    return base;
  }));
}
const nextShape='Vilken figur står på tur?', lastCell='Vilken bild ska ersätta frågetecknet?',nextArrow='Åt vilket håll pekar nästa pil?';
visual('monster',1,[
 [nextShape,'C S C S C ?','S C T H','Säg formerna högt i takt.','Cirkel, kvadrat. Sedan börjar det om. Efter en cirkel kommer alltid en kvadrat här.'],
 ['Vilken tärningsbild kommer nu?','n1 n2 n3 n4 ?','n5 n2 n4 n6','Jämför antalet prickar.','Varje ny bild får en prick till. Fyra plus en blir fem.'],
 [nextShape,'C C T C C ?','T C D S','Hitta en liten grupp som börjar om.','Två cirklar och en triangel bildar en grupp. Nu har vi två cirklar igen. Dags för en triangel!'],
 ['Vilken storlek ska nästa hjärta ha?','H Hs H Hs ?','H Hs Ho Hos','Säg både storlek och om hjärtat är fyllt.','Stort och litet turas om. Alla hjärtan är fyllda, så det blir ett stort fyllt hjärta.'],
 [lastCell,'C C C T T T S S ?','S D T C','Läs en rad i taget, från vänster.','I varje rad är alla tre figurerna likadana. I sista raden har vi redan två kvadrater.'],
 ['Vilken figur har gömt sig?','S T D S ? D S T D','T S D H','Titta uppifrån och ner.','I varje kolumn finns en och samma form. Ovanför och nedanför luckan finns en triangel.'],
 ['Hur många prickar passar i mitten?','n1 n2 n3 n2 ? n4 n3 n4 n5','n3 n2 n5 n4','Räkna ett steg i taget åt höger.','I varje rad ökar antalet med ett. Mellan två och fyra ligger tre. Samma regel stämmer uppifrån och ner.'],
 [nextShape,'Co T So C To ?','S So T Co','Följ formen först. Titta sedan på vilka som är fyllda.','Cirkel, triangel, kvadrat börjar om. Tom och fylld turas om. Efter en tom triangel ska det vara en fylld kvadrat.']
]);
visual('monster',2,[
 [nextShape,'H S S H S S ?','H S C T','Prova att dela raden i grupper om tre.','Varje grupp är hjärta, kvadrat, kvadrat. Det fattas ett hjärta i början på nästa grupp.'],
 ['Vilken bild saknas i den serien?','n1 n3 n2 n4 n3 ?','n5 n6 n2 n4','Hur ändras antalet prickar mellan bilderna?','Lägg till två, ta bort en. Efter att fyra har blivit tre ska vi lägga till två och få fem.'],
 [lastCell,'C T D D C T T D ?','C D T S','Varje rad behöver samma tre former.','Första raden innehåller cirkel, triangel och romb. I nedersta raden och högra kolumnen saknas cirkeln.'],
 ['Vilken figur saknas i mitten?','S So Ss D ? Ds C Co Cs','Do D Dos Ds','Följ en rad för att se vad som händer med formen.','I varje rad ser vi en stor fylld, en stor tom och en liten fylld figur. Mittenraden består av romber. Vi behöver den stora tomma romben.'],
 ['Vilken tärningsbild avslutar sista raden?','n2 n3 n5 n1 n5 n6 n3 n4 ?','n7 n1 n5 n8','Hur kan de två första rutorna ge den tredje?','Lägg ihop prickarna i varje rad. Två och tre ger fem. Ett och fem ger sex. Tre och fyra ger sju.'],
 ['Vilken bild kommer efter de här paren?','pCS pST pTD pDH ?','pHC pCH pDT pTH','Titta på den högra figuren i ett par och den vänstra i nästa.','Varje par börjar med det förra parets högra figur. Bara ett alternativ börjar med hjärtat.'],
 [lastCell,'m1 m13 m3 m2 m28 m8 m4 ? m6','m46 m456 m5 m28','Jämför de två yttersta rutorna med mittenrutan.','I mitten syns båda prickarna från ytterkanterna. Nederst får vi en prick till vänster och en till höger på mittenraden.'],
 [lastCell,'b0 b2 b02 b1 b3 b13 b02 b1 ?','b012 b013 b12 b023','Låtsas att rutorna är genomskinliga. Lägg de två första ovanpå varandra.','Sista rutan på varje rad visar alla strecken från de två första. Lägg det sneda strecket på plustecknet. Det ska luta uppåt åt höger.']
]);
visual('monster',3,[
 [lastCell,'n2 n6 n4 n3 n8 n5 n4 ? n3','n7 n6 n8 n5','Börja i mitten av en rad. Vilka två tal ger det antalet tillsammans?','Ytterkanterna ger summan i mitten. Två plus fyra blir sex och tre plus fem blir åtta. Nederst blir fyra plus tre lika med sju.'],
 [lastCell,'Cs T So To Ss C S Co ?','Ts T To Tos','Läs form och utförande som två olika mönster.','Varje rad och kolumn har tre olika former och tre utföranden. Sista raden saknar en triangel och en liten fylld figur. Kombinera dem.'],
 ['Vilken bild passar i luckan?','pCT pSD pCD pHS pTC pHC pDH pST ?','pDT pHD pDS pHT','Följ bara den vänstra delen av varje par. Gör sedan om det med den högra.','I varje rad tas vänster figur från första rutan och höger figur från andra rutan. En romb från det första paret och en triangel från det andra ska vara kvar.'],
 [lastCell,'m13 m39 m19 m79 m17 m19 m135 m357 ?','m17 m1357 m37 m15','Vad händer med en prick som finns på samma plats i båda rutorna?','Prickar som finns i båda försvinner. De som bara finns i en ruta stannar kvar. Stryk övre högra hörnet och mitten. Då återstår vänsterkantens båda hörn.'],
 [lastCell,'b02 b12 b2 b13 b03 b3 b012 b013 ?','b01 b23 b0123 b02','Vilka streck delar de två första rutorna?','Behåll bara streck som finns i båda. I första raden är det vågrätt, i andra snett nedåt. Sist delar rutorna det lodräta strecket och det som lutar uppåt åt höger.'],
 [lastCell,'n2 n3 n5 n1 n3 n4 n3 ? n9','n6 n5 n7 n8','Prova samma räknesätt åt både höger och nedåt.','De två första antalen ger det tredje när de adderas. Mittkolumnen ger 3 + 3 = 6. Kontrollera nedersta raden med 3 + 6 = 9.'],
 [lastCell,'w01 w23 w49 w23 w49 w67 w49 w67 ?','w01 w03 w21 w61','Jämför pilen och pricken var för sig när du tar ett steg åt höger eller nedåt.','Pilen vrids ett kvarts varv medurs. Pricken går samtidigt till nästa hörn medurs. Från vänster och nedre vänstra hörnet går de till upp och övre vänstra hörnet.'],
 ['På varje rad vrids första rutan ett kvarts varv medurs före en överlagring med den andra. Vad hamnar sist?','m13 m17 m1379 m57 m12 m25 m179 m35 ?','m157 m1379 m137 m159','Titta på andra raden. När två prickar hamnar ovanpå varandra suddas båda ut.','Efter vridningen på sista raden ligger prickarna i båda övre hörnen och nere till vänster. Lägg på mittenrutan. Uppe till höger försvinner pricken och i mitten tillkommer en.']
]);
visual('rum',1,[
 ['Pilen vänder och pekar rakt åt andra hållet. Hur ser den ut då?','a2','a6 a2 a0 a4','Peka åt samma håll som pilen. Vänd dig sedan ett halvt varv.','Höger och vänster är motsatser. Ett halvt varv gör att pilen pekar åt vänster.'],
 [nextArrow,'a0 a4 a0 a4 ?','a0 a4 a2 a6','Titta på de två första pilarna tillsammans.','Pilarna turas om att peka upp och ner. Efter ner kommer upp igen.'],
 ['Pricken hoppar en ruta åt höger i taget. Var hamnar den?','m4 m5 ?','m6 m3 m9 m8','Följ pricken med fingret på samma rad.','Pricken går rakt från vänster till höger. Efter mitten ska den till höger i mittenraden.'],
 ['Hur ser den här pilen ut när den pekar mot golvet?','a6','a4 a2 a0 a6','Var är golvet jämfört med din stol?','Golvet finns nedanför dig. Vrid spetsen från vänster neråt.'],
 ['Hur ser bilden ut om du byter plats på figurerna?','pCH','pHC pCH pHS pSC','Vilken figur står längst till höger just nu?','Hjärtat står till höger. Efter bytet står hjärtat till vänster och cirkeln till höger.'],
 [nextArrow,'a0 a2 a4 ?','a6 a0 a4 a2','Låtsas att pilen är en visare på en klocka.','Visaren går från klockan 12 till 3 till 6. Nästa stopp är 9. Där pekar den åt vänster.'],
 ['En spegel står precis till höger om rutan. Vad ser du i spegeln?','m1','m3 m7 m9 m1','Den som står på tå i en spegel är fortfarande lika högt upp.','Upp och ner behålls. Vänster och höger byter plats. Pricken hamnar uppe till höger.'],
 ['Vart flyttar sig pricken om den fortsätter runt hörnen?','m1 m3 m9 ?','m7 m1 m4 m6','Dra ett streck mellan hörnen med fingret.','Överkanten, högerkanten och sedan underkanten. Vi hamnar i hörnet nere till vänster.']
]);
visual('rum',2,[
 ['Pilen vrids ett kvarts varv medurs. Hur ser den ut sedan?','a6','a0 a2 a4 a6','Tänk på en klocka där visaren står på nio.','Ett kvarts varv på klockan är tre timmar. Från nio till tolv pekar visaren uppåt.'],
 ['Spegeln står till höger om flaggan. Hur ser spegelbilden ut?','f0','g0 f4 g4 f0','Leta efter stången. På vilken sida hamnar den i spegeln?','Stången flyttas från vänster till höger. Tyget är kvar där uppe och vajar åt vänster.'],
 [nextArrow,'a7 a0 a1 a2 ?','a3 a4 a0 a1','Räkna också de sneda riktningarna.','Varje vridning är ett åttondels varv medurs. Efter höger följer snett nedåt åt höger.'],
 ['Vrid hela rutan ett halvt varv. Vilken får du?','m128','m289 m238 m278 m128','Hörnet byter till motsatt hörn. Följ sedan de två andra prickarna.','Övre vänster blir nedre höger. Prickarna i mitten på över- och underkanten byter plats med varandra och ser därför likadana ut.'],
 ['Vilken pil följer sedan?','a0 a2 a1 a3 a2 a4 ?','a3 a6 a5 a0','Prova att läsa varannan pil för sig.','Pilarna på plats 1, 3 och 5 går från upp via snett uppåt till höger. Plats 7 är därför snett nedåt åt höger.'],
 ['Pricken studsar mellan kanterna. Var är den efter ytterligare två hopp?','m4 m5 m6 m5','m5 m4 m6 m8','Börja där pricken är i sista bilden. Kom ihåg att räkna två hopp.','Från mitten går pricken först åt vänster. Där vänder den och hamnar tillbaka i mitten på andra hoppet.'],
 ['Du viker rutans högra halva över den vänstra. Två prickar är redan ritade. Var syns alla märken när färgen smittat av sig och du öppnar rutan?','m16','m1346 m19 m34 m123456','Varje prick får en tvilling lika långt på andra sidan mittlinjen.','Pricken uppe till vänster ger en till uppe till höger. Pricken i mitten till höger ger en i mitten till vänster.'],
 ['Flaggan vrids lika långt åt samma håll i varje steg. Vilken bild kommer sedan?','f0 f6 f4 ?','f2 g2 f6 g6','Följ bara den lilla foten nederst på stången.','Foten går från nedre vänstra till nedre högra och sedan övre högra hörnet. Nästa steg är övre vänstra hörnet. Flaggan vrids ett kvarts varv moturs utan att speglas.']
]);
visual('rum',3,[
 ['Bilden speglas först från vänster till höger och sedan uppifrån och ner. Vilket blir resultatet?','f1','f5 g5 g7 f3','Två speglingar runt vinkelräta linjer motsvarar en enda vridning.','Den första speglingen flyttar flaggans topp till övre vänster. Den andra skickar den nedåt till vänster. Två speglingar ger ett halvt varv utan sidvändning.'],
 ['Vilken ruta visar originalet vridet ett kvarts varv moturs?','m1468','m2678 m2689 m2469 m1268','Följ hörnpricken först. Kontrollera sedan mittpunkterna på kanterna.','Övre vänster går till nedre vänster. Vänsterkanten går till nederkanten, högerkanten till överkanten och nederkanten till högerkanten.'],
 ['Hela bilden vrids 135° medurs och speglas sedan från vänster till höger. Vilket blir resultatet?','f6','g7 f7 g1 g5','Räkna tre åttondels varv från vänster innan du speglar.','Vänster blir först snett uppåt åt höger efter tre steg medurs. Speglingen skickar toppen åt vänster och byter sida på tyget.'],
 [nextArrow,'a0 a1 a3 a6 a2 ?','a7 a6 a4 a5','Mät varje hopp i åttondels varv medurs.','Stegen är 1, 2, 3 och 4 åttondelar. Nästa hopp är 5. Från höger går du via ner och vänster till snett uppåt åt vänster.'],
 ['Rutan speglas i diagonalen från övre vänstra till nedre högra hörnet. Vilken bild blir det?','m1267','m1348 m2348 m1678 m3489','Prickar på diagonalen ligger stilla. Byt radnummer och kolumnnummer för de andra.','Övre vänster står stilla. Övre mitten går till vänster i mitten. Höger i mitten går till nedre mitten och nedre vänster går till övre höger.'],
 ['Pilen och pricken rör sig åt olika håll. Vilket steg kommer härnäst?','w01 w27 w49 w63 ?','w01 w03 w47 w61','Jämför början och slutet av varje rörelse för sig.','Pilen går ett kvarts varv medurs och pricken ett hörn moturs. Efter fyra steg är båda tillbaka på utgångsplatsen.'],
 ['Samma två rörelser upprepas växelvis. Hur ser nästa flagga ut?','f0 f2 g6 g0 f0 ?','f2 g2 f6 g6','En rörelse är en vridning och en är en spegling. När byter tyget sida i förhållande till stången?','Först vrids bilden ett kvarts varv medurs. Sedan speglas den från vänster till höger. Efter fyra steg är den tillbaka i början, så nästa bild är likadan som den andra.'],
 ['Varje rad visar samma två förändringar. Hur ser sista rutan ut?','w01 w23 w67 w49 w67 w23 w67 w01 ?','w49 w43 w69 w47','Jämför mittenrutan med den sista på de två färdiga raderna. Båda delarna ändras samtidigt.','Från mitten till höger gör hela bilden ett halvt varv. Pilen vänder från upp till ner och pricken går från övre vänstra till nedre högra hörnet.']
]);
