'use strict';
// ---- The newspaper of the town. When a flight is over it lies folded beside the ticket, with a front page about what the bird did this time: a headline, a picture from its best hit, witnesses and small news. A tap unfolds it
// (in the same window as the postcards, lund/bild.js), and it can be saved or sent on like they can.
const lundPaper=(()=>{
 const NAME='Lunda-Kvittret',few=['noll','en','två','tre','fyra','fem','sex','sju','åtta','nio','tio','elva','tolv'],word=n=>few[n]||String(n),big=s=>s[0].toUpperCase()+s.slice(1),pick=(list,salt)=>list[Math.floor(hash(flights,salt,941)*list.length)%list.length];
 // What was most worth writing about: [what it looks for among what was found, done and hit, the headline, the first sentence]. The first that fits is the one.
 const news=[
  [/Jätten Finn|^FINN/i,'Jätten är besegrad','Jätten Finn la sig ner i går. En duva tar på sig ansvaret.'],
  [/Alla mössor/,'Ingen mössa gick säker','Studenterna sjöng ändå. Om den ljusnande framtid, och om kemtvätt.'],
  [/TORGDAG|Torgdag inställd/,'Torgdagen inställd','Handlarna på Mårtenstorget packade ihop i förtid. Jordgubbarna säljs nu som yoghurt.'],
  [/KLONG|Kraftprov/,'Duva starkast i Lund','Kraftmätaren på karnevalen slog i toppen. Den starke mannen vill ha omtävling.'],
  [/Frieriet|FÖRLOVNINGSRINGEN/i,'Hon sa ja ändå','Frieriet avbröts uppifrån. Ringen hittades till slut, under något vitt.'],
  [/Toccatan/,'Orgelkonsert tog oväntad vändning','Någon spelade Toccatan i domkyrkan. Någon annan satt på tangenterna.'],
  [/Rakt igenom|I domkyrkan/,'Oanmäld gäst i domkyrkan','Gästen kom genom porten, flög under valven och gav ingenting i kollekten. Eller jo.'],
  [/Horologium/,'Uret går, men inte rent','De tre vise männen gick sin runda som vanligt. Den fjärde hade vingar.'],
  [/GRÖNA FINGRAR|Gröna fingrar|GÖDSLAT/i,'Botaniska blommar som aldrig förr','Trädgårdsmästaren vill inte säga hur det gick till.'],
  [/Kajornas|Klockren/,'Hela stan väckt för tidigt','Domkyrkans klockor ringde utan anledning. Kajorna har lämnat in ett klagomål.'],
  [/Stormäst|SCHACK/i,'Duva slog stormästare','Draget finns inte i någon schackbok. Juryn torkar fortfarande brädet.'],
  [/Silverstatyn|LEVANDE STATYN/i,'Statyn rörde på sig','Silverstatyn hade stått stilla i sex timmar. Sedan kom duvan.'],
  [/Professorn|FÖRELÄSNING/i,'Professor fick svar på tal','Föreläsningen om fåglars intelligens avbröts. Av ett motbevis.'],
  [/Målaren|MODERN KONST|Konst/i,'Okänd konstnär slår till','Konsthallen vill köpa verket. Det heter Utan titel och är fortfarande blött.'],
  [/Glassvagnen|NY SMAK/,'Ny glassmak i Lund','Den är vit, varm och slut för dagen. Ingen kommer att sakna den.'],
  [/Yoga|INRE FRID/i,'Inre frid störd utifrån','Yogaklassen övade på att släppa taget. Duvan hann före.'],
  [/Manskören/i,'Körsång med oväntat inslag','Andre tenoren gapade stort på fel ställe. Kören tar en paus.'],
  [/Flygeln/i,'Falsk ton på flygeln','Pianisten spelade vidare på de svarta tangenterna. De vita var fler än vanligt.'],
  [/Draktjuv|FRISBEETJUV/i,'Leksak stulen i luften','Polisen söker en grå gärningsman med rosa fötter.'],
  [/Brevduva|brev!?$/,'Posten fram i tid','Breven kom från ovan. Den vanliga brevbäraren har inga kommentarer.'],
  [/REGNBÅG|Efter regnet/,'Regnbågen har fått en färg till','Den åttonde färgen är vit. Meteorologerna är tveksamma.'],
  [/STORKBOET|Stork/i,'Storkar hotar flytta','Paret trodde att området var lugnt.'],
  [/CYKELSTÄLLET|KEDJEKROCK|Dominoeffekt/,'Hundra cyklar föll som en','Det är nu omöjligt att veta vems som är vems. Alltså som vanligt.'],
  [/TÅGTRÄFF|Pågatåg/i,'Pågatåg försenat av duva','Resenärerna fick för en gångs skull en ordentlig förklaring.'],
  [/SPÅRVAGN/i,'Spårvagnen har fått ny färg','Kommunen hade beställt grönt.'],
  [/Genom hjulet|PARISERHJULET|KARUSELL|SLÄNGGUNG|CLOWN|Karneval/i,'Kaos på karnevalen','Karusellen gick baklänges och orkestern hängde med.'],
  [/Takkatten/,'Katt och duva oense','Katten låg på taket först. Nu ligger den i tvättmaskinen.'],
  [/Turistgruppen/,'Turister nöjda med besöket','Guiden lovade en oförglömlig dag i Lund. Det löftet höll.'],
  [/Fågeltanten/,'Otack är fåglars lön','Hon har matat duvorna i trettio år. I dag fick hon något tillbaka.'],
  [/Bulltjuven/,'Bulle bortrövad på kafé','Kyparen såg allt. Kaffet står kvar och kallnar.'],
  [/Trubaduren/,'Ny refräng överraskade alla','Trubaduren spelade vidare. Publiken flyttade sig en bänk bakåt.'],
  [/Andmamman/,'Andmamma kräver ursäkt','Alla ungarna mår bra. Mamman mår inte alls bra.'],
  [/Gungande ljus/,'Ljuskrona i gungning','Det drog inte i domkyrkan. Det var någon som satt där.'],
  [/Körsbärsregn/,'Rosa snö över Lund','Körsbärsträden släppte allt på en gång. Någon flög för nära.'],
  [/Hederskaja/,'Kajorna har valt en duva','Det har aldrig hänt förut. Kajorna nekar till att de är desperata.'],
  [/båda tornen|domkyrkan|DOMKYRKAN/,'Domkyrkan vitkalkad','Arbetet gick på några sekunder och var inte beställt.'],
  [/STRIDSVAGN|PANSAR/,'Duva slog ut stridsvagn','Försvaret ser över sina rutiner.'],
  [/KOLLEKTIV/,'Gröna bussen har blivit vit','Skåningarna uppmanas att kliva på där bak.'],
  [{test:s=>!!lundBook.groups.find(g=>g.id==='flock')?.items.some(i=>i.name===s)},'De är fler nu','Duvan är inte längre ensam. Det är däremot parkbänkarna.']],
 plain=[[()=>run.people>11,()=>big(word(run.people))+' träffade i centrum','Paraplyerna är slut i hela Lund.'],[()=>carsHit>4,()=>big(word(carsHit))+' bilar i samma tvätt','Kön till biltvätten når nu Malmö.'],
  [()=>run.people>1,()=>'Duva sitter lös i Lund','Gärningsmannen beskrivs som grå, rund och nöjd.'],[()=>carsHit>0,()=>'Nytvättad bil igen','Ägaren hade just lagt ifrån sig trasan.'],[()=>hits>0,()=>'Något vitt föll över Lund','Det var inte snö.'],[()=>true,()=>'Duva flög förbi','Ingenting hände. Vi återkommer.']],
 said=['Jag tittade upp. Det gör jag inte om.','Den såg mig rakt i ögonen först.','Sådant ger tur. Jag har haft väldigt mycket tur i dag.','Jag trodde att det var regn. Det var varmt.','Det var inte ens min jacka.','Jag skulle bara ut med soporna.','Det är ändå ganska skickligt gjort.','Jag bor i Malmö. Där frågar de först.','Jag hade precis köpt glass. Den har fått en smak till.'],
 who=['en student med fläckig mössa','en cyklist utan stänkskärm','en docent i fysik','en turist från Eslöv','en man med tidning på huvudet','en kvinna i före detta svart kappa','en torghandlare','en uppgiven vaktmästare'],
 ads=[['Kemtvätten på hörnet','Vi frågar inte. Vi vet.'],['Paraply säljes','Använt en gång. Räckte inte.'],['Bortsprungen','Vit mössa. Var vit redan innan.'],['Hatten & Kompani','Ny hatt medan du väntar. Titta inte upp.'],['Köpes','Fågelskrämma med erfarenhet.']],
 rains=['Byar av duva. Upphåll inomhus.','Mulet med inslag av vitt.','Klart, sedan plask.','Lätt nederbörd i nacken.'],
 fillers=['Biltvätten har öppet till midnatt.','Statyn av Tegnér önskar en hatt.','Domkyrkans kajor säger att det inte var de.','Brödsmulor saknas vid Grand.'];
 let text=null,photo=null;
 function write(){ // (once per flight: it says the same however often it is opened)
  const clip=killClip,tasks=run.tasks||[],finds=run.found||[],all=[...(run.news||[]),...finds,...tasks,...(clip?[clip.label]:[])];let top=null;
  for(const [what,head,lead] of news)if(all.some(s=>what.test(s))){top=[head,lead];break;}
  if(!top){const p=plain.find(q=>q[0]());top=[p[1](),p[2]];}
  const body=[top[1]],n=run.people,end=crash?crashCause(crash):'';
  if(n>1)body.push(big(word(n))+' lundabor behöver nya kläder'+(carsHit?', och '+(carsHit>1?word(carsHit)+' bilar behöver':'en bil behöver')+' tvättas':'')+'.');else if(n)body.push('En lundabo behöver ny tröja'+(carsHit?', och '+(carsHit>1?word(carsHit)+' bilar behöver':'en bil behöver')+' tvättas':'')+'.');else if(carsHit)body.push((carsHit>1?big(word(carsHit))+' bilar':'En bil')+' drabbades.');
  if(hits)body.push('– '+pick(said,3).slice(0,-1)+', säger '+pick(who,5)+'.');
  const won=/^(.+) vann\.$/.exec(end);body.push(won?'Till slut vann '+won[1][0].toLowerCase()+won[1].slice(1)+'. Duvan väntas vara tillbaka inom en minut.':/^Höken/.test(end)?'Till slut tog höken duvan. Den väntas vara tillbaka inom en minut.':/frukt/.test(end)?'Till slut träffades duvan av frukt. Den väntas vara tillbaka inom en minut.':'Duvan väntas vara tillbaka inom en minut.');
  const short=[...tasks.slice(-2).map(t=>'Utfört: '+t[0].toLowerCase()+t.slice(1).replace(/[.!]$/,'')+'.'),...finds.slice(-2).map(f=>'Upptäckt: '+f+'.')];for(let k=fillers.indexOf(pick(fillers,11));short.length<3;k++)short.push(fillers[k%fillers.length]);
  return {head:top[0],body,short:short.slice(0,4),ad:pick(ads,7),rain:pick(rains,9),cap:clip?'Ögonblicket. Bild: en duva till.':'Duvan, strax innan.'};
 }
 const serif='Georgia,"Times New Roman","Noto Serif",serif';
 function lines(g,s,w){const out=[];let l='';for(const x of s.split(' ')){const t=l?l+' '+x:x;if(l&&g.measureText(t).width>w){out.push(l);l=x;}else l=t;}if(l)out.push(l);return out;}
 // Running text in a column, even on both sides where the words allow it. Gives the height where it ended.
 function column(g,parts,x,y,w,px,stop=1e9){
  for(const part of parts){g.font=px+'px '+serif;const ls=lines(g,part,w);
   for(let k=0;k<ls.length;k++){if(y>stop)return y;const words=ls[k].split(' '),gap=words.length>1?(w-g.measureText(words.join('')).width)/(words.length-1):0;if(k===ls.length-1||gap>px*.75)g.fillText(ls[k],x,y);else{let at=x;for(const q of words){g.fillText(q,at,y);at+=g.measureText(q).width+gap;}}y+=px*1.32;}y+=px*.42;}
  return y;
 }
 function make(){
  text||=write();const up=ui.form!=='wide',W=up?1200:1640,H=up?1640:1080,m=56,k=document.createElement('canvas'),g=k.getContext('2d'),t=text,wide=W-2*m,ink='#1d1b18',rule=(y,h)=>g.fillRect(m,y,wide,h);k.width=W;k.height=H;
  g.fillStyle='#efe9da';g.fillRect(0,0,W,H);g.globalAlpha=.05;for(let n=0;n<900;n++){g.fillStyle=n%2?'#6b5a36':'#fff';g.fillRect(hash(n,1,942)*W,hash(n,2,942)*H,1+5*hash(n,3,942),1+2*hash(n,4,942));}g.globalAlpha=1;
  g.fillStyle=ink;g.textBaseline='alphabetic';g.textAlign='center';g.font='900 '+(up?124:104)+'px '+serif;const y0=up?136:112;g.fillText(NAME,W/2,y0);rule(y0+26,5);rule(y0+36,2);
  const d=new Date(),day=['Söndag','Måndag','Tisdag','Onsdag','Torsdag','Fredag','Lördag'][d.getDay()]+' '+d.getDate()+' '+['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'][d.getMonth()];
  g.font='italic 25px '+serif;g.fillText(day,W/2,y0+70);g.textAlign='left';g.fillText('Nr '+Math.max(1,flights),m,y0+70);g.textAlign='right';g.fillText('Pris: en brödsmula',W-m,y0+70);g.textAlign='left';rule(y0+86,2);
  // the headline, as large as it can be in one or two lines
  let px=up?132:112,hl;const most=up?2:1;for(;px>40;px-=4){g.font='900 '+px+'px '+serif;hl=lines(g,t.head,wide);if(hl.length<=most&&hl.every(l=>g.measureText(l).width<=wide))break;}
  if(hl.length===2){const ws=t.head.split(' ');let least=1e9;for(let n=1;n<ws.length;n++){const two=[ws.slice(0,n).join(' '),ws.slice(n).join(' ')],l=Math.max(...two.map(q=>g.measureText(q).width));if(l<least){least=l;hl=two;}}} // no word alone on a line of its own
  let y=y0+86+px*1.02;for(const l of hl){g.fillText(l,m,y);y+=px*1.03;}y-=px*.68;
  const col=up?(wide-2*34)/3:0,pw=up?wide:Math.round(wide*.6),ph=up?Math.min(620,H-y-580):H-y-m-44;
  photo||=(()=>{const f=killClip?killClip.frames.reduce((a,b)=>Math.abs(b.elapsed-killClip.at)<Math.abs(a.elapsed-killClip.at)?b:a):replay[0];return f?lundCard.past(f,killClip?killClip.pos:null,pw/ph):null;})();
  if(photo){const q=Math.max(pw/photo.width,ph/photo.height),sw=pw/q,sh=ph/q;g.drawImage(photo,(photo.width-sw)/2,(photo.height-sh)/2,sw,sh,m,y,pw,ph);
   g.save();g.beginPath();g.rect(m,y,pw,ph);g.clip();g.globalCompositeOperation='saturation';g.globalAlpha=.72;g.fillStyle='#808080';g.fillRect(m,y,pw,ph);g.globalCompositeOperation='multiply';g.globalAlpha=1;g.fillStyle='#f6eedb';g.fillRect(m,y,pw,ph);g.restore();}
  g.fillStyle=ink;g.lineWidth=2;g.strokeStyle=ink;g.strokeRect(m,y,pw,ph);g.font='italic 23px '+serif;g.fillText(t.cap,m,y+ph+30);
  const ad=(x,w,at,stop)=>{if(at>stop-70)return;const h=Math.min(stop-at+10,112);g.strokeRect(x,at-18,w,h);g.textAlign='center';g.font='900 27px '+serif;g.fillText(t.ad[0],x+w/2,at+20,w-20);g.font='italic 22px '+serif;g.fillText(t.ad[1],x+w/2,at+52,w-30);g.textAlign='left';};
  const small=(x,w,at,stop)=>{const title=s=>{g.font='900 30px '+serif;g.fillText(s,x,at);at+=12;g.fillRect(x,at-2,w,2);at+=29;};title('I korthet');at=column(g,t.short.map(s=>'• '+s),x,at,w,24,stop-10)+20;if(at<stop-90){title('Vädret');at=column(g,[t.rain],x,at,w,24,stop)+20;}
   if(!up)ad(x,w,at,stop);};
  if(up){const top=y+ph+78,c2=col*2+34;g.fillRect(m+c2+16,top-26,2,H-m-top+26);ad(m,c2,column(g,t.body,m,top,c2,31,H-m)+14,H-m-8);small(m+c2+34,col,top,H-m);}
  else{const x=m+pw+36,w=wide-pw-36;const at=column(g,t.body,x,y+24,w,28,H-m-300);g.fillRect(x,at-14,w,2);small(x,w,at+30,H-m);}
  const fold=g.createLinearGradient(0,H*.5-26,0,H*.5+26);fold.addColorStop(0,'rgba(60,45,20,0)');fold.addColorStop(.5,'rgba(60,45,20,.13)');fold.addColorStop(.52,'rgba(255,255,255,.2)');fold.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=fold;g.fillRect(0,H*.5-26,W,52);
  lundCard.splat(g,m+pw*.1,y+ph*.7,up?1.15:1.1,flights%7);return k;
 }
 const sheet=document.createElement('style');sheet.textContent=`.tidning{position:absolute;z-index:1;left:calc(56*var(--u));bottom:calc(64*var(--u));width:calc(300*var(--u));padding:calc(12*var(--u)) calc(16*var(--u)) calc(13*var(--u));border:0;background:#efe9da;color:#1d1b18;font-family:Georgia,"Times New Roman","Noto Serif",serif;text-align:left;box-shadow:0 calc(2*var(--u)) 0 #cfc7b2,0 calc(4*var(--u)) 0 #efe9da,0 calc(6*var(--u)) 0 #c3baa3,0 calc(14*var(--u)) calc(30*var(--u)) rgba(0,0,0,.45);transform:rotate(-5deg);cursor:pointer;animation:tidning .5s cubic-bezier(.2,.9,.3,1.1) .25s backwards}
@keyframes tidning{from{transform:translate(-70%,60%) rotate(-50deg);opacity:0}}@media(prefers-reduced-motion:reduce){.tidning{animation:none}}
.tidning b,.tidning strong,.tidning span,.tidning i{display:block}.tidning b{font-size:calc(25*var(--u));font-weight:900;line-height:1.1;text-align:center;border-bottom:calc(3*var(--u)) double;padding-bottom:calc(5*var(--u))}.tidning strong{font-size:calc(31*var(--u));font-weight:900;line-height:1.02;margin:calc(9*var(--u)) 0 calc(8*var(--u));overflow-wrap:break-word;text-wrap:balance}
.tidning i{height:calc(30*var(--u));background:repeating-linear-gradient(rgba(29,27,24,.34) 0 calc(2.4*var(--u)),transparent 0 calc(7*var(--u)));-webkit-mask:linear-gradient(90deg,#000 47%,transparent 0 53%,#000 0);mask:linear-gradient(90deg,#000 47%,transparent 0 53%,#000 0)}.tidning span{font:600 calc(16*var(--u)) Blankett,sans-serif;margin-top:calc(8*var(--u));text-decoration:underline;text-underline-offset:.2em}
.tidning:hover{transform:rotate(-3deg) scale(1.02)}.tidning:focus-visible{outline:3px solid #fff;outline-offset:3px}#overlay:has(.panel.sida) .tidning{display:none}
.wide .tidning{left:max(calc(24*var(--u)),env(safe-area-inset-left));bottom:calc(112*var(--u));width:calc(238*var(--u));padding:calc(9*var(--u)) calc(12*var(--u)) calc(10*var(--u))}.wide .tidning b{font-size:calc(19*var(--u))}.wide .tidning strong{font-size:calc(23*var(--u));margin:calc(6*var(--u)) 0}.wide .tidning i{height:calc(16*var(--u))}.wide .tidning span{font-size:calc(14*var(--u));margin-top:calc(5*var(--u))}
.tall .tidning{left:calc(50% - 118*var(--u));top:calc(22*var(--u) + env(safe-area-inset-top));bottom:auto;width:calc(236*var(--u));padding:calc(9*var(--u)) calc(12*var(--u))}.tall .tidning b{font-size:calc(19*var(--u))}.tall .tidning strong{font-size:calc(23*var(--u));margin:calc(6*var(--u)) 0}.tall .tidning i{height:calc(16*var(--u))}.tall .tidning span{font-size:calc(14*var(--u));margin-top:calc(5*var(--u))}`;document.head.append(sheet);
 const fold=document.createElement('button');fold.type='button';fold.className='tidning';fold.dataset.tidning='1';
 fold.addEventListener('click',e=>{e.stopPropagation();lundCard.show({make,name:'lunda-kvittret',title:NAME+': '+text.head});for(let n=0;n<3;n++)burst({type:'bandpass',from:3200-500*n,q:.8,gain:.05,dur:.07,delay:.06*n});});
 {const old=panel;panel=(title,body,go,more='')=>{old(title,body,go,more);fold.remove();if(state!=='end'||racing)return;
  text=write();photo=null;fold.setAttribute('aria-label','Läs tidningen: '+text.head);fold.innerHTML='<b>'+NAME+'</b><strong></strong><i></i><span>Läs tidningen</span>';fold.querySelector('strong').textContent=text.head;$('overlay').append(fold);};}
 {const old=reset;reset=(...a)=>{old(...a);text=photo=null;fold.remove();};}
 {const old=banner;banner=(title,sub,kind,...a)=>{if(kind==='fest'&&state==='play'&&!racing)(run.news||=[]).push(title);return old(title,sub,kind,...a);};} // what was celebrated in the flight is news
 // With a controller: left from the ticket to the paper, and A opens it.
 {const old=padMenu;padMenu=(p,now)=>{
  if(state!=='end'||endPanel||!fold.isConnected||!lundCard.box.hidden||wardrobeOpen()||!$('view').hidden||!settled()){old(p,now);return;}
  const step=lundCard.padStep(p),here=document.activeElement===fold;
  if(here&&p.fresh[0])fold.click();else if(here&&step>0)$('go').focus({preventScroll:true});else if(!here&&step<0)fold.focus({preventScroll:true});else if(!here||p.fresh[1]||p.fresh[9])old(p,now);};}
 return {write,make,fold,news,again(){text=write();}};
})();
