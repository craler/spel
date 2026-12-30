'use strict';

// En enda ritning per miljö. Endast en detalj får byta läge mellan bilderna.
// Alla mått och tryckytor är i samma koordinatsystem (640 × 320).
const Changes=(()=>{
  const ink='#241b46',cream='#fff9e8',white='#fff',pink='#ff7e9f',red='#f55663',
    peach='#ffb77f',yellow='#ffda3d',mint='#65e8c1',leaf='#68b769',blue='#71c8ff',
    purple='#ae93ff', sea='#2e9acd',night='#413572',brown='#ad5d4a';
  const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const g=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  const rotate=(a,x,y,body)=>`<g transform="rotate(${a} ${x} ${y})">${body}</g>`;
  const flip=(on,body)=>on?`<g transform="scale(-1 1)">${body}</g>`:body;
  const r=(x,y,w,h,c,k=4,l=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}" fill="${c}" stroke-width="${l}"/>`;
  const o=(x,y,rx,ry,c,l=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke-width="${l}"/>`;
  const d=(x,y,s,c=ink,l=0)=>o(x,y,s,s,c,l);
  const p=(a,c='none',l=4,stroke=ink)=>`<path d="${a}" fill="${c}" stroke-width="${l}" stroke="${stroke}"/>`;
  const text=(x,y,s,size=23,c=ink)=>`<text x="${x}" y="${y}" font-family="Lilita,Arial,sans-serif" font-weight="bold" text-anchor="middle" fill="${c}" stroke="none" font-size="${size}">${s}</text>`;
  const star=(x,y,s=1,c=yellow)=>g(x,y,s,p('M0-15 5-6 16-4 8 4 10 14 0 9-10 14-8 4-16-4-5-6Z',c,3));
  const shine=(x,y,s=1,c=white)=>g(x,y,s,p('M0-11Q1-1 10 0Q1 2 0 11Q-2 2-10 0Q-1-2 0-11Z',c,0));
  const smile=(x,y,s=1)=>g(x,y,s,d(-14,-4,4)+d(14,-4,4)+p('M-6 3 Q0 12 6 3','none',3)+o(-20,5,5,3,pink)+o(20,5,5,3,pink));
  const cloud=(x,y,s=1)=>g(x,y,s,p('M-44 12C-62 11-56-8-38-5C-34-27-6-27 4-10C18-16 29-8 28 0C53-4 55 14 42 13Z',white,3));
  const badge=(x,y,s=1)=>g(x,y,s,d(0,0,16,mint,3)+p('M-7 0l5 6 10-12','none',5));
  const centers=(n,dx,f)=>times(n,i=>g((i-(n-1)/2)*dx,0,1,f(i)));
  const item=(answer,x,y,w,h,draw,...facts)=>({answer,x,y,w,h,draw,facts});
  const worlds=[];
  function world(id,place,base,objects) { worlds.push({id,place,base,objects}); }

  // Ett bageri med randig markis, ett mjöligt förkläde och en nöjd katt.
  const bun=()=>o(0,4,24,17,peach,3)+p('M-13 6Q-15-6-4-8T11-3Q21 9 6 12Q-5 14-6 5T4 2','none',4,brown);
  const bread=g(0,0,1,p('M-20 40Q-35 5-20-29Q-2-55 12-29Q26-9 20 40Z',peach)+p('M-18-15l20-8M-22 8l23-9M-20 27l20-8','none',7,brown));
  world('bageri','i bageriet', (tone,extra)=>
    r(1,1,638,318,'#ffe9c9',20,0)+times(21,i=>r(8+30*i,14,13,220,'#ffdbb6',1,0))+
    r(8,201,624,112,brown,9)+r(4,202,632,22,peach,8)+r(9,240,622,74,'#fac386',10,0)+
    r(30,54,211,99,mint,10)+r(38,63,195,81,'#7fd8ef',8,2)+p('M138 64v79M42 96h188','none',6,white)+
    p('M56 74L44 88M82 75l-32 44M164 114l22-30','none',5,white)+
    g(64,161,.95,rotate(-19,0,0,bread)+rotate(23,0,0,bread)+p('M-45 0H44L31 43H-31Z',yellow)+p('M-29 12h56M-21 25h42','none',5,brown))+
    r(395,132,226,11,brown)+
    g(318,157,1,p('M-54 44Q-42 6 0 6T53 44Z',tone)+p('M-40-18L-50-64-21-46Q2-54 25-45L49-61 40-17Q52 19 0 22T-40-18Z',peach)+
      p('M-23-40Q-47-58-32-71Q-14-90-4-80Q10-95 24-80Q49-75 34-56L26-40Z',cream)+r(-23,-53,51,14,white,6,3)+
      smile(0,-12,1.3)+o(-35,42,18,11,cream,3)+o(36,42,18,11,cream,3))+
    g(483,227,1,o(0,15,62,12,cream,3)+g(-26,-1,1,bun())+g(26,-1,1,bun())+g(0,-21,1,bun()))+
    times(12,i=>p(`M${2+i*53} 6h53v20q-27 38-53 0Z`,i%2?cream:tone,3))+
    (extra?times(6,i=>star(64+100*i,293,.76,i%2?cream:yellow)):'')+shine(249,79,.9)+shine(575,175,1.3),[
    item('Tårtan',182,187,154,158,(a,b,c)=>
      o(0,47,71,13,cream,4)+r(-56,-11,112,54,'#ffba80',8)+r(-56,14,112,13,c?mint:pink,1,3)+
      p('M-57-11Q-57-26-41-26H42Q56-26 56-11V4Q50 15 38 1Q21-9 9 5Q-4 17-17 1Q-32-7-40 8Q-57 15-57-11Z',a?brown:cream)+
      g(0,-40,1,centers(b?3:2,32,()=>p('M0 1q-2-12 8-16','none',3)+d(0,2,11,red,3)+d(-3,-1,3,white))),
      ['Tårtan hade ljus glasyr.','Tårtan hade chokladglasyr.'],['Två körsbär låg på tårtan.','Tre körsbär låg på tårtan.'],['Tårtan hade rosa fyllning.','Tårtan hade grön fyllning.']),
    item('Burkarna',508,91,224,86,(a,b,c)=>centers(a?3:2,68,i=>
      r(-26,-19,52,59,'#ddf8ff',9,3)+r(-27,-30,54,14,i===0?(b?yellow:red):(i===1?(b?red:yellow):mint),5,3)+
      times(6,j=>d((j%3-1)*15,11+Math.floor(j/3)*16,7,i===0?(c?purple:pink):peach,2))+p('M-18-10v10','none',4,white)),
      ['Två burkar stod på hyllan.','Tre burkar stod på hyllan.'],['Det röda locket låg till vänster.','Det gula locket låg till vänster.'],['Den vänstra burken hade rosa godis.','Den vänstra burken hade lila godis.']),
    item('Koppen',346,259,118,99,(a,b,c)=>flip(b,
      o(0,37,51,9,cream,3)+d(31,4,19,cream,4)+d(32,4,10,brown,3)+
      p('M-38-14H31L25 20Q22 35-3 35T-33 20Z',a?mint:purple)+
      (c?star(-3,9,.9):d(-3,9,11,yellow,3))+p('M-20-24q-7-7 0-14M-1-24q-7-7 0-14M16-24q-7-7 0-14','none',5,white)),
      ['Koppen var lila.','Koppen var mintgrön.'],['Örat satt till höger.','Örat satt till vänster.'],['Koppen hade en gul prick.','Koppen hade en gul stjärna.']),
    item('Prislappen',491,263,148,69,(a,b,c)=>rotate(-4,0,0,
      r(-66,-24,132,48,a?yellow:cream,8)+d(c?51:-51,0,6,peach,3)+text(0,10,b?'25 kr':'15 kr',27)),
      ['Prislappen var vit.','Prislappen var gul.'],['Det stod 15 kr.','Det stod 25 kr.'],['Hålet satt till vänster.','Hålet satt till höger.'])
  ]);

  // På stranden. Bakgrunden förblir helt stilla medan spelaren memorerar.
  const wave=(x,y)=>g(x,y,1,p('M-28 0q14 15 28 0q14 15 28 0','none',5,white));
  const gull=(x,y)=>g(x,y,1,p('M-21-5Q-4-10 0 3Q10-13 22-8','none',4));
  world('strand','på stranden',(tone,extra)=>
    r(1,1,638,318,'#9bdefb',20,0)+r(1,126,638,102,'#51d3cf',1,0)+
    p('M2 204Q109 165 278 191T638 200V300Q638 318 621 318H19Q2 318 2 300Z','#ffde98',0)+
    p('M5 204Q109 165 278 191T635 200','none',8,white)+wave(42,160)+wave(366,157)+wave(552,177)+cloud(270,58,.93)+
    g(520,137,1,p('M-39 4Q-20-35 18-21Q51-53 88 4Z',leaf)+p('M40-30q-11-40 25-63','none',10,brown)+p('M59-91q-26-33-58-4l45 2q-32 10-29 40l42-31 16 32q17-23-8-37l39 10q-13-34-47-12Z',mint))+
    (extra?gull(204,93)+gull(341,81)+wave(231,151)+cloud(509,46,.65):'')+
    times(12,i=>o(35+49*i,301-(i%3)*7,7,3,'#e7b76c'))+
    g(243,239,1,p('M-22-21H28L20 30H-15Z',tone)+r(-26,-23,59,12,cream,6,3)+p('M-22-12Q-22 33 29-8','none',4)+
      rotate(30,52,30,r(47,-28,11,45,cream,3,3)+r(32,0,39,30,yellow,7,3)+r(40,-36,25,15,cream,7,3))),[
    item('Solen',95,72,136,135,(a,b,c)=>times(c?6:9,i=>rotate(i*360/(c?6:9),0,0,p('M0-51v-10','none',8)))+
      d(0,0,44,yellow,4)+smile(0,0,1.3)+(a?p('M-43-13H44M-34-14H-6Q-8 17-28 3ZM6-14H34L29 3Q7 17 6-14Z',ink)+
      p('M-21-8l-5 5M22-8l-5 5','none',4,white):'')+(b?p('M-10 12Q0 16 11 12L9 23Q0 38-9 24Z',red,3):''),
      ['Solen saknade solglasögon.','Solen hade solglasögon.'],['Solen log.','Solen räckte ut tungan.'],['Solen hade nio strålar.','Solen hade sex strålar.']),
    item('Båten',404,100,152,145,(a,b,c)=>flip(b,
      p('M-69 27H68Q54 59 20 59H-35Z',a?red:purple)+p('M-7 27V-57','none',5)+p('M-7-59L24-50-7-41Z',yellow,3)+
      p('M-14-38L-54 18H-14ZM2-36L49 18H2Z',white,3)+g(0,42,1,centers(c?2:3,25,()=>d(0,0,6,cream,3)))),
      ['Båten var lila.','Båten var röd.'],['Vimpeln pekade åt höger.','Vimpeln pekade åt vänster.'],['Båten hade tre runda fönster.','Båten hade två runda fönster.']),
    item('Parasollet',111,218,191,149,(a,b,c)=>
      o(0,61,72,8,'#daa365')+p('M0-50V57','none',8,brown)+
      p('M-88-4Q-63-59 0-58T88-4Q71 18 58-4Q44 18 29-4Q14 18 0-4Q-16 18-29-4Q-44 18-58-4Q-71 18-88-4Z',a?mint:pink)+
      p('M-58-4Q-40-52 0-58Q-25-38-29-4Q-44 18-58-4ZM0-58Q44-52 58-4Q44 18 29-4Q20-45 0-58Z',white,3)+
      (b?d(0,-59,10,red,3):'')+g(c?43:-43,40,1,d(0,0,19,white,3)+p('M-17 0Q-4-10 17 0Q5 15-17 0Z',red,2)),
      ['Parasollet hade rosa ränder.','Parasollet hade gröna ränder.'],['Parasollet hade ingen knopp.','Parasollet hade en röd knopp.'],['Bollen låg till vänster under parasollet.','Bollen låg till höger under parasollet.']),
    item('Krabban',491,246,178,132,(a,b,c)=>a?p('M-44 32l18 5m65-5 17-6','none',5,'#ce9b60'):
      p('M-31-4L-65-24M30-6L65-24M-33 10l-18 17m25-10-13 21m25-14-5 21M33 10l18 17m-25-10 13 21m-25-14 5 21','none',6)+
      times(2,i=>g(i?62:-62,-23,1,p('M-16-15L0-4 14-18Q27 11 1 16Q-24 18-16-15Z',red)))+
      o(0,4,43,27,red,4)+times(2,i=>g(i?18:-18,-21,1,d(0,0,13,white,3)+d(c?6:-6,0,6)))+
      (b?p('M-15 17Q0-6 15 17','none',6):p('M-15 5Q0 34 15 5Z',cream,4)),
      ['Krabban fanns på stranden.','Där fanns ingen krabba.'],['Krabban log.','Krabban såg ledsen ut.'],['Krabban tittade åt vänster.','Krabban tittade åt höger.'])
  ]);


  // Observatoriets långa fönster, ett eget solsystem och en liten besökare.
  const rivet=(x,y)=>d(x,y,5,white,2)+p(`M${x-2} ${y+2}l4-4`,'none',1.8);
  world('rymd','på rymdstationen',(tone,extra)=>
    r(1,1,638,318,'#b8b7e5',20,0)+r(16,16,608,213,night,63,5)+
    [63,261,477,579].map(x=>rivet(x,8)).join('')+
    times(extra?35:18,i=>shine(55+(i*79)%548,35+(i*43)%174,.34+(i%4)*.23,i%3?cream:tone))+
    p('M2 223h636v76q0 19-17 19H17Q2 318 2 299Z','#645d9b')+
    r(21,241,185,59,cream,12)+r(34,253,103,34,night,8,2)+p('M42 271h16l10-10 12 18 14-17 12 9h20','none',4,mint)+
    d(171,270,18,red,4)+d(167,265,6,pink)+
    g(422,225,1,r(-52,-8,104,75,white,20)+r(-37,5,74,45,night,8)+
      d(-12,26,10,mint)+r(8,19,19,13,tone)+r(-59,-101,118,100,cream,40)+r(-48,-89,96,66,'#544675',32)+
      o(-20,-57,8,14,mint)+o(19,-57,8,14,mint)+p('M-8-45q8 11 16 0','none',3,mint)+p('M-34-74l10-6','none',5,cream)+
      p('M51 25q49-7 54-57m-158 57q-18 17-28-18','none',15)+d(106,-32,15,tone,4)+d(-81,7,15,tone,4))+
    r(558,241,58,59,purple,15)+times(4,i=>r(567+i*11,255,5,30,i%2?white:night,3,0)),[
    item('Planeten',123,115,198,157,(a,b,c)=>rotate(b?-23:23,0,0,
      d(0,0,51,a?pink:mint,4)+p('M-36-30q20-16 39-12m27 67 6-7','none',6,white)+
      (c?'':o(2,-23,14,9,night))+
      p('M-51-17C-132-6-100 29 0 29S132-6 51-17V-4C113 12-113 12-51-4Z',yellow,3)),
      ['Planeten var grön.','Planeten var rosa.'],['Ringen lutade nedåt åt höger.','Ringen lutade uppåt åt höger.'],['Planeten hade en mörk fläck.','Planeten saknade den mörka fläcken.']),
    item('Raketen',282,111,113,166,(a,b,c)=>rotate(b?-22:22,0,0,
      p('M-25 27L-40 42V-2L-18-22H18L40-2V42L25 27Z',red)+
      (a?'':p('M-15 33Q-20 61 0 76Q21 61 15 33Z',yellow,3))+
      p('M-20 37Q-38-27 0-71Q38-27 20 37Z',cream)+p('M-17-40Q-11-59 0-71Q11-59 17-40Z',red)+
      d(0,-12,14,blue,3)+d(-4,-16,5,white)+(c?d(0,19,10,night,3):'')),
      ['Det kom eld ur raketen.','Raketen hade ingen låga.'],['Raketen pekade snett åt höger.','Raketen pekade snett åt vänster.'],['Raketen hade ett fönster.','Raketen hade två fönster.']),
    item('Ufot',509,71,187,94,(a,b,c)=>g(0,9,1,
      p('M-48 3Q-48-47 0-47Q48-47 48 3Z',blue)+
      g(0,-16,1,o(0,3,31,20,a?pink:mint,3)+centers(b?3:2,17,()=>d(0,0,8,white,2)+d(0,0,4)))+
      o(0,11,77,20,purple,4)+g(0,12,1,centers(c?3:5,23,()=>d(0,0,7,yellow,2)))),
      ['Piloten var grön.','Piloten var rosa.'],['Piloten hade två ögon.','Piloten hade tre ögon.'],['Ufot hade fem lampor.','Ufot hade tre lampor.']),
    item('Spaken',263,254,109,109,(a,b,c)=>flip(b,
      r(-46,14,92,28,'#dadbf9',10)+p('M0 14L-25-23','none',13)+d(-25,-26,20,a?yellow:red,4)+
      d(-31,-31,6,white)+g(0,28,1,centers(c?2:4,19,()=>d(0,0,7,night)))),
      ['Spaken hade en röd knopp.','Spaken hade en gul knopp.'],['Spaken lutade åt vänster.','Spaken lutade åt höger.'],['Det var fyra prickar under spaken.','Det var två prickar under spaken.'])
  ]);

  const book=(x,y,c,h)=>g(x,y,1,r(-14,-h,28,h,c,3,3)+r(-12,-h+8,24,11,cream,0,2)+p('M-7-11H7','none',4,cream));
  world('skola','i klassrummet',(tone,extra)=>
    r(1,1,638,318,'#ffe8b4',20,0)+r(149,16,348,177,peach,12)+r(161,28,324,153,'#247161',5,3)+
    g(237,103,1,text(0,0,'DAG',37,cream)+p('M-54 25Q-23 32 31 16','none',5,cream))+
    r(458,171,21,8,cream,4,0)+r(419,169,30,10,pink,3,0)+
    (extra?star(219,51,.93)+shine(259,51,.8)+star(460,129,.8)+p('M188 155l12 9 15-21','none',5,mint):'')+
    r(14,266,612,50,brown)+r(4,255,632,22,peach,7)+
    g(83,209,1,book(-34,44,tone,72)+book(-6,44,purple,97)+rotate(-21,32,40,book(39,44,red,85)))+
    g(323,241,1,p('M-41 0Q-48-46-10-49T42 0Z',tone)+
      p('M-31-54L-41-89-17-75Q2-84 19-73L39-91L34-52Q35-22 0-19T-31-54Z',brown)+
      d(-14,-56,15,cream,3)+d(14,-56,15,cream,3)+d(-12,-55,7)+d(16,-55,7)+p('M-6-42H6L0-33Z',yellow,2)+
      p('M-71 2Q-34-15 0-1Q36-15 71 2L58 23Q29 15 0 24Q-29 15-58 23Z',white,3)),
    [
    item('Klockan',77,80,136,135,(a,b,c)=>d(0,0,59,a?red:blue,4)+d(0,0,46,cream,3)+
      times(12,i=>rotate(i*30,0,0,p('M0-41v5','none',3)))+
      p(b?'M-26 0H0V-30':'M26 0H0V-30','none',7)+
      p(c?'M0 0L-26 26':'M0 0L26 26','none',5,red)+d(0,0,5),
      ['Klockan hade blå ram.','Klockan hade röd ram.'],['Klockan visade tre.','Klockan visade nio.'],['Den röda visaren pekade snett ner åt höger.','Den röda visaren pekade snett ner åt vänster.']),
    item('Tavlan',391,87,170,110,(a,b,c)=>
      text(-39,22,a?'6':'5',76,cream)+rotate(b?30:0,38,0,p('M38-40 74 22H2Z',c?pink:yellow,4,cream)),
      ['På tavlan stod en femma.','På tavlan stod en sexa.'],['Triangelns spets pekade rakt upp.','Ett hörn på triangeln pekade rakt åt vänster.'],['Triangeln var gul.','Triangeln var rosa.']),
    item('Pennorna',553,183,150,151,(a,b,c)=>
      times(a?3:2,i=>rotate([-25,22,0][i],0,34,
        r(-8,-43,16,85,[b?red:mint,b?mint:red,purple][i],2,3)+p('M-8-42L0-62 8-42Z',cream,3)+p('M-3-54L0-62 3-54Z',ink,2)))+
      p('M-43-4H43L35 69H-35Z',blue)+r(-46,-5,92,13,purple,4,3)+
      g(0,36,1,c?star(0,0,1.3):smile(0,0,1.4)),
      ['Det fanns två pennor.','Det fanns tre pennor.'],['Den gröna pennan stod till vänster.','Den röda pennan stod till vänster.'],['På pennburken fanns ett leende.','På pennburken fanns en stjärna.']),
    item('Frukterna',206,216,135,100,(a,b,c)=>centers(2,61,i=>
      (i===0)!==b ? p('M0-6Q-39-29-24 18Q-13 46 0 34Q13 46 24 18Q39-29 0-6Z',a?mint:red,3)+
        p('M0-8L-5-26','none',4)+flip(c,p('M-2-17Q-1-37 23-33Q16-14-2-17Z',leaf,3)) :
        p('M0-30C-18-30-13-10-23 0Q-39 39 0 38T23 0C13-10 18-30 0-30Z',yellow,3)+p('M0-30l3-9')),
      ['Äpplet var rött.','Äpplet var grönt.'],['Äpplet låg till vänster om päronet.','Äpplet låg till höger om päronet.'],['Äpplets blad pekade åt höger.','Äpplets blad pekade åt vänster.'])
  ]);


  const bubble=(x,y,n=11)=>d(x,y,n,'#88e0f8',2)+d(x-2,y-2,n*.36,cream);
  const fin=(x,y,c)=>g(x,y,1,p('M-16 0L-34-17V17Z',c,3)+o(1,0,24,16,c,3)+d(12,-2,6,white,2)+d(14,-2,3)+p('M-4-7Q-16 0-5 5','none',3));
  world('rev','vid korallrevet',(tone,extra)=>
    r(1,1,638,318,'#76daef',20,0)+p('M173 3h83L101 270H24ZM325 3h55L225 272H174Z','#a0e9fa',0)+
    p('M2 255Q120 235 220 261T464 254Q532 235 638 270V297Q638 318 618 318H22Q2 318 2 296Z','#ffe8a6',0)+
    times(4,i=>g([34,68,335,596][i],279,1,p('M0 0Q-48-45-18-108Q11-79 0 0Z',leaf,3)+p('M0 0Q3-67 41-74Q47-40 0 0Z',mint,3)))+
    times(extra?12:5,i=>bubble(50+((72*i)%510),25+((69*i)%194),i%2?7:10))+
    g(103,264,1,p('M-32 19Q-52 10-42-9Q-19-28 4-4Q40-24 47 5Q49 22 32 19Z',purple)+star(1,-8,1.3,tone))+
    times(10,i=>o(40+i*61,298-(i%3)*8,8,4,'#d7ad64'))+g(457,286,.87,star(18,2,1.5,pink)+star(57,-8,.9,peach)),[
    item('Fiskarna',116,97,181,137,(a,b,c)=>flip(b,
      fin(-28,-26,a?yellow:peach)+fin(39,7,pink)+(c?'':fin(-26,38,purple))),
      ['Den översta fisken var orange.','Den översta fisken var gul.'],['Fiskarna simmade åt höger.','Fiskarna simmade åt vänster.'],['Tre fiskar simmade tillsammans.','Två fiskar simmade tillsammans.']),
    item('Ubåten',347,95,230,141,(a,b,c)=>flip(b,
      p('M-72-23L-107-44V40L-72 26Z',red)+r(-26,-62,21,54,cream,6)+r(-22,-62,41,20,cream,4)+r(10,-66,12,28,red)+
      r(-85,-36,182,89,a?yellow:mint,44)+g(6,5,1,centers(c?3:2,45,()=>d(0,0,19,cream,3)+d(0,0,12,sea,2)+d(-3,-4,4,white)))+
      p('M-41 41H40','none',5,cream)),
      ['Ubåten var grön.','Ubåten var gul.'],['Den röda fenan satt till vänster.','Den röda fenan satt till höger.'],['Ubåten hade två fönster.','Ubåten hade tre fönster.']),
    item('Maneten',545,136,137,194,(a,b,c)=>g(0,b?26:-26,1,
      centers(c?3:5,c?31:20,i=>p(`M0 0q${i%2?-15:15} 20 0 34t0 26`,'none',7,night))+
      p('M-56 4Q-56-53 0-53Q56-53 56 4Q39 23 22 5Q0 24-19 5Q-39 24-56 4Z',a?pink:purple)+smile(0,-16,1.24)+p('M-29-34l8-5','none',6,white)),
      ['Maneten var lila.','Maneten var rosa.'],['Maneten var högt upp.','Maneten var längre ner.'],['Maneten hade fem trådar.','Maneten hade tre trådar.']),
    item('Snäckan',242,237,162,136,(a,b,c)=>
      p('M-41 13Q-96-31-50-47Q-26-74 0-53Q31-75 51-45Q94-31 45 13Z',b?pink:peach)+
      p('M-50-44L-15 0M50-43L15 0M0-51V0','none',4,cream)+
      o(0,23,67,25,purple,3)+(a?'':d(0,4,31,white,4)+o(7,14,16,11,'#ccddff'))+
      p('M-67 23Q0 42 67 23Q38 70 0 52Q-38 70-67 23Z',b?pink:peach)+g(0,41,1,centers(c?3:2,22,()=>d(0,0,6,cream,2))),
      ['Det låg en pärla i snäckan.','Snäckan var tom.'],['Snäckan var orange.','Snäckan var rosa.'],['Snäckan hade två vita prickar.','Snäckan hade tre vita prickar.'])
  ]);

  const pine=(x,y,s)=>g(x,y,s,r(-7,-8,14,24,brown)+p('M-46 0L-18-43H-36L0-108 36-43H18L46 0Z',leaf)+p('M-25-63L0-108 25-63 7-68 0-60-14-67Z',white,3));
  world('fjall','i skidbacken',(tone,extra)=>
    r(1,1,638,318,'#afe7ff',20,0)+d(281,77,43,yellow,4)+p('M4 175L138 37 232 144 353 42 534 161 636 102V275H4Z','#a8b7ef')+
    p('M88 89L138 37 190 96 151 81 129 111 122 90ZM302 85L353 42 419 85 364 75 342 91 333 73Z',cream,3)+
    p('M2 190Q94 137 277 199Q505 227 638 156V298Q638 318 616 318H21Q2 318 2 296Z','#f4faff',0)+pine(38,171,.72)+pine(334,212,.73)+pine(579,192,.94)+
    (extra?pine(527,178,.45)+pine(621,167,.4)+times(9,i=>shine(53+59*i,38+i%3*34,.83)):'')+
    o(72,293,59,8,'#c7e9ff')+star(37,278,1.3,tone)+star(72,259,.78,tone),[
    item('Stugan',160,126,207,174,(a,b,c)=>
      r(-80,-6,160,79,a?red:brown)+r(b?-60:36,-65,25,48,brown)+r(b?-65:31,-70,35,13,white,5,3)+
      p('M-96 0L0-68 96 0Z',peach)+p('M-97-15L0-80 97-15 93 1 0-59-94 1Z',white)+
      r(-21,9,42,64,yellow)+d(9,43,4)+
      centers(2,106,i=>r(-16,12,32,36,c&&i?night:cream)+p('M-16 30H16M0 12V48','none',3)),
      ['Stugan var brun.','Stugan var röd.'],['Skorstenen stod till höger.','Skorstenen stod till vänster.'],['Båda fönstren lyste.','Det högra fönstret var mörkt.']),
    item('Snögubben',420,210,157,191,(a,b,c)=>
      p('M-26 27L-65-5M27 27L66-4M-56 2l-4-21M57 5l7-21','none',5,brown)+
      d(0,36,49,white,4)+d(0,-32,38,white,4)+r(-42,-83,84,25,a?mint:pink,14)+d(0,-82,12,a?pink:mint,3)+
      flip(b,p('M-6-34L-47-21-5-21Z',peach,3)+d(-14,-42,5)+d(10,-42,5)+p('M-13-15Q0-5 12-15','none',3))+
      r(-35,-5,70,17,a?mint:pink,7)+times(c?3:2,i=>d(0,c?25+i*20:32+i*26,8)),
      ['Snögubben hade rosa mössa och halsduk.','Snögubben hade grön mössa och halsduk.'],['Näsan pekade åt vänster.','Näsan pekade åt höger.'],['Snögubben hade två knappar.','Snögubben hade tre knappar.']),
    item('Pulkan',220,261,218,87,(a,b,c)=>flip(b,
      p('M-98-14Q-83 23-61 23H78Q99 22 100 0','none',9,brown)+
      p('M-84-30V-6Q-84 6-51 6H69V-15H-58Q-68-15-69-30Z',a?red:mint)+
      p('M-41 8v14M45 8v14','none',6)+g(7,-4,1,centers(c?3:1,26,()=>star(0,0,.62,cream)))),
      ['Pulkan var grön.','Pulkan var röd.'],['Den höga kanten var till vänster.','Den höga kanten var till höger.'],['Pulkan hade en stjärna.','Pulkan hade tre stjärnor.']),
    item('Skylten',562,245,126,132,(a,b,c)=>
      r(-8,-27,16,82,brown)+flip(b,p('M-53-49H26L56-19 26 10H-53Z',a?yellow:blue)+
      g(-5,-19,1,centers(c?2:1,29,()=>p('M-15 12L0-15 15 12Z',white,3)))),
      ['Skylten var blå.','Skylten var gul.'],['Skylten pekade åt höger.','Skylten pekade åt vänster.'],['Skylten hade en triangel.','Skylten hade två trianglar.'])
  ]);


  const svg=(label,body)=>`<svg xmlns="http://www.w3.org/2000/svg" class="change-scene" role="img" aria-label="${label}" viewBox="0 0 640 320" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  function mark(spot,i,ok) {
    const {x,y,w,h}=spot, color=ok?mint:yellow;
    return `<g class="ch-frame" style="--ch-at:${i*.32}s">`+
      r(x+4,y+4,w-8,h-8,'none',17,12)+
      `<g stroke="${color}">${r(x+4,y+4,w-8,h-8,'none',17,7)}</g>`+
      (ok?badge(Math.min(605,x+w-8),Math.max(24,y+10)):'')+'</g>';
  }
  function comparison(before,after,focus) {
    // De två förstoringsglasen beskär precis samma utsnitt av båda bilderna.
    const {x,y,w,h}=focus||{x:0,y:0,w:640,h:320};
    const lens=(cx,html,lbl,c)=>g(cx,160,1,
      r(-143,-97,286,234,white,22,4)+r(-133,-130,266,47,c,20)+text(0,-98,lbl,28)+
      `<svg x="-133" y="-75" width="266" height="201" viewBox="${x} ${y} ${w} ${h}" overflow="hidden">${html}</svg>`);
    return r(2,2,636,316,'#ece7ff',21,0)+lens(160,before,'Före',yellow)+
      `<g class="ch-open">${lens(480,after,'Efter',mint)}</g>`+
      d(320,176,26,ink)+text(320,186,focus?'→':'=',32,white);
  }
  function transition(before,after) {
    // De flesta beskrivningar har samma subjekt. Varianter med andra
    // formuleringar har också alltid en entydig läsordning.
    return before.slice(0,-1)+' → '+after[0].toLowerCase()+after.slice(1);
  }
  function make(w,k,level,v) {
    const index=(v+7*k+level*5)%12;
    // Tre frågor per föremål. Två av tolv varianter är helt oförändrade.
    const n=index%4, same=index===5||index===11, omitted=(n+1+Math.floor(index/4))%4;
    const active=w.objects[n];
    const spots=w.objects.filter((_,i)=>i!==omitted).map(({x,y,w,h,answer})=>({x:x-w/2,y:y-h/2,w,h,answer}));
    const target=same?null:spots.find(s=>s.answer===active.answer);
    const correct=target?.answer||'Inget';
    const a=[correct,...[...spots.map(s=>s.answer),'Inget'].filter(label=>label!==correct)];
    // 7–9 år: tydliga färg- och antalsbyten. Sedan mer om riktning,
    // placering och små detaljer. Saker som kan försvinna måste vara synliga
    // när det i stället är deras små detaljer som ändras.
    const mode=level-1;
    const bit=(Math.floor(v/4)+k+level)%2;
    const fixed=w.base([pink,mint,purple,yellow][(index+level)%4],level>1);
    function scene(after) {
      return fixed+w.objects.map(({x,y,draw,answer},j)=>{
        const bits=[0,1,2].map(b=>Boolean((v*11+(k+1)*563+level*137)>>(j*3+b)%7&1));
        if(answer==='Krabban'&&!(n===j&&mode===0))bits[0]=false;
        if(!same&&j===n)bits[mode]=Boolean(after?1-bit:bit);
        return g(x,y,1,draw(...bits));
      }).join('')+r(2,2,636,316,'none',18,4);
    }
    const first=scene(false),last=scene(true);
    const outline=(ok=false)=>target?mark(target,0,ok):spots.map((s,i)=>mark(s,i,ok)).join('');
    const hints=[
      'Tänk på färgerna och på hur många saker du såg. Det kan också vara samma bild.',
      'Tänk på antal, plats och riktning. Ibland är bilderna lika.',
      'Leta efter små detaljer och mönster. Bilderna kan också vara lika.'
    ];
    const clue=same?'Inget ändrades. Alla detaljer är kvar på samma plats.':
      transition(active.facts[mode][bit],active.facts[mode][1-bit]);
    const strategy=[
      'Dela upp bilden i tre delar. Titta från vänster till höger och säg tyst vad du ser.',
      'Ta ett föremål i taget. Ett knep är att jämföra det med något som står still.',
      'När bilden försvinner en stund kan en liten ändring vara svår att märka.',
      'Om vi tittar noga på en sak kan vi missa vad som händer alldeles intill.',
      'Prova att räkna saker i grupper. Då är det lättare att upptäcka om något fattas.',
      'Ge varje sak en kort beskrivning, som ”grön, tre prickar”. Då får minnet lite hjälp.'
    ][(index+k)%6];
    const q=`Vad ändrades ${w.place}?`;
    const step=(caption,body)=>({caption,html:svg(caption,body)});
    function walkthrough(){
      const firstFact=active.facts[mode][bit];
      const secondFact=active.facts[mode][1-bit];
      return [
        step(same?'Här är den första bilden. Titta på de tre markerade delarna.':'Titta i den gula ramen i första bilden. '+firstFact, first+outline()),
        step(same?'Nu lägger vi den andra bilden ovanpå. Ser du något som flyttar sig?':'Här kommer den andra bilden. '+secondFact,
          first+`<g class="ch-overlay">${last}</g>`+outline()),
        step(same?'Bilderna är exakt lika. '+strategy:strategy,comparison(first,last,target))
      ];
    }
    return {id:`change-${w.id}-${level}`,level,stage:Math.floor(k/2),cat:'rum',family:'change-'+w.id,
      title:'Hitta ändringen',change:true,q,hint:hints[mode],why:clue,a,spots,
      before:svg('Första bilden '+w.place,first),picture:svg('Andra bilden '+w.place,last),
      solution:svg(clue,last+outline(true)),walkthrough,vary:code=>make(w,k,level,code)};
  }
  const items=[1,2,3].flatMap(level=>worlds.map((w,k)=>make(w,k,level,0)));
  return {items};
})();

