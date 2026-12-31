'use strict';
// ---- The postcard from Lund: ten places, and a stamp for each that something has been left on. A full card gives the bird a white cap. What there is to do at each of the places is in
// lund/uppdrag.js; here are the places, their stamps and signs, and the two hats that Lund gives away.
// id, name, where, how near is near enough, how high its sign stands, what the card says before and after, the colour of the stamp, and what is drawn on it (100 × 100).
const cardPlaces=[
 ['dom','Domkyrkan',[8,-106],36,36,'Två torn mitt i stan. Svår att missa.','Klockan stannade. Den vägrar gå förbi.','#8d7a55','M14 88V34L24 12 34 34V52L50 40 66 52V34L76 12 86 34V88H57V72A7 7 0 0 0 43 72V88ZM20 42V54H28V42ZM72 42V54H80V42ZM50 52A6 6 0 1 0 50 64 6 6 0 1 0 50 52Z'],
 ['kung','Kungshuset',[34,18],17,25,'Rött tegel i Lundagård. Kungen är inte hemma.','Kungen är fortfarande inte hemma.','#a8402f','M10 88V44L22 26H42V18L50 5 58 18V26H78L90 44V88ZM18 50V60H26V50ZM74 50V60H82V50ZM46 32V42H54V32ZM18 68V78H26V68ZM74 68V78H82V68ZM45 88H55V70H45Z'],
 ['uni','Universitetet',[-16,94],27,25,'Vitt hus med pelare. Fontänen ingår.','Godkänt. Med tvekan.','#3f6fa0','M8 90V82H92V90ZM15 79V46H25V79ZM35 79V46H45V79ZM55 79V46H65V79ZM75 79V46H85V79ZM9 43V34H91V43ZM30 31V18H70V31ZM38 15 50 7 62 15Z'],
 ['af','AF-borgen',[141,28],26,20,'En borg full av studenter. Och disk.','Studenterna har inte märkt något än.','#7b3b52','M8 90V52H16V44H24V52H34V22H42V14H48V22H54V14H60V22H68V52H76V44H84V52H92V90H60V74A9 9 0 0 0 42 74V90ZM46 32V44H56V32Z'],
 ['ub','Universitetsbiblioteket',[256,440],28,22,'Miljoner böcker bakom murgröna. Var tyst.','Splatt räknas som viskning.','#3f7a45','M47 28C38 18 22 17 7 21V81C22 77 38 78 47 87ZM53 28C62 18 78 17 93 21V81C78 77 62 78 53 87ZM15 33V39C24 37 32 38 39 42V36C32 32 24 31 15 33ZM15 48V54C24 52 32 53 39 57V51C32 47 24 46 15 48ZM85 33V39C76 37 68 38 61 42V36C68 32 76 31 85 33ZM85 48V54C76 52 68 53 61 57V51C68 47 76 46 85 48Z'],
 ['allh','Allhelgonakyrkan',[31,508],22,44,'Kyrkan i norr, med ett enda högt torn.','Alla helgon blev träffade. Rättvist.','#b0562c','M47 2H53V9H58V14H53V20L62 48V60H84V90H57V76A7 7 0 0 0 43 76V90H16V60H38V48L47 20V14H42V9H47ZM46 50V62H54V50ZM22 68V80H30V68ZM70 68V80H78V68Z'],
 ['bot','Botaniska trädgården',[508,-108],52,18,'Blommor och växthus, längst i öster.','Gratis gödsel. Inget tack behövs.','#c2528a','M50 8C60 8 64 18 60 27 69 22 80 26 80 36 80 46 69 50 60 46 64 55 60 63 53 63V72C59 62 70 60 80 63 78 76 66 82 53 80V94H47V84C34 86 22 80 20 67 30 64 41 66 47 76V63C40 63 36 55 40 46 31 50 20 46 20 36 20 26 31 22 40 27 36 18 40 8 50 8ZM50 29A8 8 0 1 0 50 45 8 8 0 1 0 50 29Z'],
 ['mart','Mårtenstorget',[161,-366],40,14,'Torg i söder. Saluhallen luktar ost.','Nu luktar det inte bara ost.','#b8862b','M20 14H80L93 42A8.600 8.600 0 0 1 75.800 42 8.600 8.600 0 0 1 58.600 42 8.600 8.600 0 0 1 41.400 42 8.600 8.600 0 0 1 24.200 42 8.600 8.600 0 0 1 7 42ZM14 56H22V66H78V56H86V90H78V74H22V90H14Z'],
 ['park','Stadsparken',[-430,-512],52,18,'Stor park i sydväst. Änderna har företräde.','Änderna är imponerade.','#2f7d74','M50 6C66 6 76 18 74 30 86 34 88 52 76 58 70 66 58 66 54 62V76H46V62C42 66 30 66 24 58 12 52 14 34 26 30 24 18 34 6 50 6ZM8 80C17 74 25 86 34 80S50 86 58 80 75 86 92 80V88C75 94 66 82 58 88S42 94 34 88 17 82 8 88Z'],
 ['tag','Lund C',[-374,52],74,17,'Där de lila tågen stannar. Ibland i tid.','Avgår med en fläck på taket.','#6c4a95','M28 8H72Q86 8 86 24V64Q86 78 72 78H28Q14 78 14 64V24Q14 8 28 8ZM24 22V46H46V22ZM54 22V46H76V22ZM29 56A6 6 0 1 0 29 68 6 6 0 1 0 29 56ZM71 56A6 6 0 1 0 71 68 6 6 0 1 0 71 56ZM26 82H38L28 96H15ZM62 82H74L85 96H72Z'],
].map(([id,name,at,r,y,before,after,color,art])=>({id,name,at,r,y,before,after,color,art}));
const stamped=new Set(save.json('vykort',[]).filter(id=>cardPlaces.some(p=>p.id===id))),cardLeft=()=>cardPlaces.length-stamped.size,cardFull=()=>!cardLeft();
let cardNews=0; // when to say that the card is full
// ---- What is counted. (run is made anew for every flight, so what is only counted here begins as nothing.)
const inRun=k=>run[k]||0,onKyrkogatan=(x,z)=>x>-64&&x<-42&&z>-140&&z<140,domTowers=[[-34.8,-19.2,-114.8,-98.2],[-26.8,-11.2,-92.8,-77.200]];
{const old=award;award=(base,label,p,y,pos)=>{old(base,label,p,y,pos);if(racing)return;
  if(label==='STUDENTORKESTERN'){const e=events.find(e=>e.kind==='student');if(run.bandOf!==e?.serial){run.bandOf=e?.serial;run.bandNow=0;}run.bandNow++;run.band=Math.max(inRun('band'),run.bandNow);} // (of one and the same band)
 };}
{const old=splashAt;splashAt=(x,y,z,n,p,...a)=>{old(x,y,z,n,p,...a);if(!p||state!=='play'||racing||typeof probe!=='undefined'&&probe)return;
  if(y>26)domTowers.forEach(([x0,x1,z0,z1],k)=>{if(x<x0||x>x1||z<z0||z>z1||(inRun('towerBits')&1<<k))return;run.towerBits=inRun('towerBits')|1<<k;run.towers=inRun('towers')+1;award(50,k?'NORRA TORNET':'SÖDRA TORNET',p,y,[(x0+x1)/2,56,(z0+z1)/2]);churchBell();});
  for(const q of cardPlaces)if(!stamped.has(q.id)&&(x-q.at[0])**2+(z-q.at[1])**2<q.r*q.r)stampCard(q,p,x,y,z);};}
function stampCard(q,p,x,y,z){
 stamped.add(q.id);run.stamps=inRun('stamps')+1;save.put('vykort',[...stamped]);award(50,'STÄMPLAT',p,y,[x,y+3,z]);placeStamped(q);tone(190,60,.09,'triangle',.12);tone(150,48,.12,'triangle',.12,.13);
 if(cardFull())cardNews=elapsed+3.4;cardButton();
}
{const old=updateEvent;updateEvent=dt=>{old(dt);if(cardNews&&elapsed>cardNews&&state==='play'){cardNews=0;banner('Vykortet är fullt','En studentmössa väntar i garderoben','fest',4);[523,659,784,1047,1319].forEach((f,k)=>tone(f,f*1.01,k>3?.4:.13,'triangle',.07,k*.09));}};}
{const old=reset;reset=()=>{old();cardNews=0;};}
// ---- The card. A stamp has a toothed edge; on the card, in the menu and on the sign over the place it is the same one.
const teeth=(()=>{let d='M6 6';const side=(n,dx,dy,x,y)=>{for(let k=0;k<n;k++)d+='a3 3 0 0 0 '+dx*6+' '+dy*6+'l'+dx*(x-6)+' '+dy*(y-6);};side(8,1,0,9,0);side(10,0,1,0,9.200);side(8,-1,0,9,0);side(10,0,-1,0,9.200);return d+'Z';})(); // 84 × 104
const stampPicture=q=>'<svg viewBox="0 0 84 104"><path d="'+teeth+'" fill="#fbf8ee" stroke="#14171b" stroke-opacity=".28" stroke-width="1"/><path d="M13 13H71V91H13Z" fill="'+q.color+'"/><path transform="translate(17 18) scale(.5)" fill="#fbf8ee" fill-rule="evenodd" d="'+q.art+'"/><path d="M19 75H65M19 81H49" stroke="#fbf8ee" stroke-opacity=".75" stroke-width="2.4"/></svg>',
 emptyStamp='<svg viewBox="0 0 84 104"><path d="M9 9H75V95H9Z" fill="none" stroke="#14171b" stroke-opacity=".42" stroke-width="2.4" stroke-dasharray="6 5"/><path fill="none" stroke="#14171b" stroke-opacity=".42" stroke-width="7" stroke-linecap="round" d="M31 42C31 27 53 27 53 42 53 51 42 51 42 61M42 74V74.500"/></svg>';
const cardWords=()=>{const n=stamped.size;return !n?'Kära mormor! Framme i Lund. Har inte satt några spår än.':n<4?'Kära mormor! Lund är fint. Jag har redan satt spår.':n<7?'Kära mormor! Jag trivs. Kommunen har skrivit brev till mig.':n<10?'Kära mormor! Snart har jag varit överallt. Det syns.':'Kära mormor! Nu är jag klar med Lund. Lund är inte klart med mig.';};
// ---- The sign over a place that has not been stamped yet: its stamp, on a post. Seen from two hundred metres, and from anywhere for the one that the mission points at.
function placeSign(q){
 const key='vykort|'+q.id,sp=textCache.get(key);if(sp)return sp;
 return sprite(key,50,84,g=>{g.beginPath();g.moveTo(25,54);g.lineTo(25,81);g.lineWidth=5.6;g.strokeStyle=signCol.natt;g.stroke();g.lineWidth=2.8;g.strokeStyle='#fff';g.stroke();
  g.translate(3.4,1);g.scale(.515,.515);g.shadowColor='rgba(10,19,38,.55)';g.shadowBlur=3*ink;const edge=new Path2D(teeth);g.fillStyle='#fbf8ee';g.fill(edge);g.shadowColor='transparent';g.fillStyle=q.color;g.fillRect(12,12,60,80);g.translate(13,23);g.scale(.58,.58);g.fillStyle='#fbf8ee';g.fill(new Path2D(q.art),'evenodd');});
}
// ---- What is remembered for good, and the cap: black band, white crown that is wide and flat, a blue and yellow cockade and a shining peak.
feats.push(['vykort','Turistduva','Stämpla alla tio platser på vykortet från Lund',()=>cardFull()],['torn','Klockren','Pricka domkyrkans båda torn på en flygning',()=>inRun('towers')>=2],['orkester','Taktlös','Träffa hela studentorkestern',()=>inRun('band')>=12]);
lookList.splice(lookList.findIndex(l=>l.id==='krona'),0,{id:'student',name:'Studentmössa',slot:'head',rarity:4,about:'Godkänd i allt utom ordning och uppförande.',need:'Fyll vykortet från Lund',have:()=>[stamped.size,cardPlaces.length]},
 {id:'doktor',name:'Doktorshatt',slot:'head',rarity:5,about:'Hedersdoktor i fallande föremål.',need:'Klara alla uppdrag i Lund',have:()=>[doneAll(),allJobs]});
function buildStudentCap(S){
 const far=S.q<1,c=[0,.379,.332],sz=1.08,n=S.seg(52),white=rgb('#efece2'),shade=rgb('#cfcabb'),black=rgb('#0c0d10'),gold=rgb('#d9ac3c'),blue=rgb('#1c56a5'),yellow=rgb('#f3c61f'),nap=finer(made.felt,2.2);S.map=tip(c,-.04,-.05);
 S.surface([[.0868,-.004],[.0888,0],[.0886,.022],[.0878,.027]].map(([r,y])=>circ(c,n,r,y,sz)),true,black,made.satin);
 const crown=[[.0876,.026],[.094,.034],[.106,.044],[.1145,.0515],[.1172,.056],[.1165,.0605],[.112,.064],[.09,.0665],[.05,.068],[1e-4,.0685]];
 S.surface((far?crown.filter((_,k)=>[0,2,4,6,9].includes(k)):crown).map(([r,y])=>circ(c,n,r,y,sz,a=>(y-.026)*1.5*r*Math.cos(a))),true,j=>j<2?shade:white,nap); // it stands up a little in front
 S.tube(Array.from({length:n+1},(_,i)=>{const a=i/n*tau;return [c[0]+.0893*Math.sin(a),c[1]+.0245,c[2]+.0893*Math.cos(a)*sz];}),.0016,gold,made.gold,5);
 const m=S.seg(20),J=far?2:6,peak=(u,t,d)=>{const a=u*1.02,l=.052*Math.sqrt(Math.max(0,1-Math.abs(u)**2.6)),r=.088+l*t;return [c[0]+r*Math.sin(a)*(1-.06*t),c[1]+.003-.024*t*t*(l/.052)-.01*t+d-.6*(r*Math.sin(a))**2,c[2]+r*Math.cos(a)*sz];},face=d=>Array.from({length:J+1},(_,j)=>Array.from({length:m+1},(_,i)=>peak(i/m*2-1,j/J,d)));
 S.surface(face(.0018).reverse(),false,black,made.lacquer);S.surface(face(-.0018),false,rgb('#1d1e22'),made.felt);S.tube(Array.from({length:m+1},(_,i)=>peak(i/m*2-1,1,0)),.0026,black,made.lacquer,5);
 const on=hatSpot([c[0],c[1]+.0125,c[2]+.0888*sz],0),disc=(r,w)=>Array.from({length:S.seg(20)},(_,i,q=i/S.seg(20)*tau)=>on(r*Math.sin(q),r*Math.cos(q),w));
 S.surface([disc(.0118,0),disc(.0112,.0026),disc(.0078,.0034)],true,blue,made.satin);S.surface([disc(.0078,.0034),disc(.0072,.0046),disc(.0036,.0052)],true,yellow,made.satin);S.surface([disc(.0036,.0052),disc(.003,.0066),disc(1e-4,.0072)],true,blue,made.satin);
 S.map=null;
}
// The doctor's hat: a tall cylinder of black silk in close upright pleats, a little narrower at the waist, with a flat brim, a band and a gold buckle at the front.
function buildDoctorHat(S){
 const far=S.q<1,c=[0,.383,.326],sz=1.06,n=far?S.seg(40):S.seg(108),silk=rgb('#15151a'),dark=rgb('#07070a'),gold=rgb('#e0b23c');S.map=tip(c,-.06,-.05);
 const brim=[[.080,.004],[.112,.0005],[.1235,.003],[.1245,.006],[.121,.0085],[.084,.0095]];S.surface(brim.map(([r,y])=>circ(c,S.seg(44),r,y,sz)),true,silk,made.satin);
 const wall=[[.0835,.008],[.0815,.03],[.0805,.06],[.0822,.09],[.0868,.118],[.0878,.124],[.0855,.1285]],folds=far?0:27;
 const pleat=(r,y,k)=>Array.from({length:n+1},(_,i)=>{const a=i/n*tau,w=folds?.0026*Math.cos(a*folds)*(k&&k<6?1:.4):0;return [c[0]+(r+w)*Math.sin(a),c[1]+y,c[2]+(r+w)*Math.cos(a)*sz];});
 S.surface(wall.map(([r,y],k)=>pleat(r,y,k)),true,j=>j>4?silk:rgb('#1b1b22'),made.satin);
 S.surface([[.0855,.1285],[.06,.1305],[.03,.131],[1e-4,.1312]].map(([r,y])=>circ(c,S.seg(44),r,y,sz)),true,silk,made.satin);
 S.surface([[.0868,.0105],[.0872,.013],[.0858,.029],[.0848,.031]].map(([r,y])=>circ(c,S.seg(44),r,y,sz)),true,dark,made.felt);
 const at=(x,y)=>{const a=x/.088;return [c[0]+.0888*Math.sin(a),c[1]+.0212+y,c[2]+.0888*Math.cos(a)*sz];},ring=[[-.015,-.0125],[.015,-.0125],[.015,.0125],[-.015,.0125],[-.015,-.0125]],line=[];
 for(let k=1;k<ring.length;k++)for(let i=0;i<4;i++)line.push(at(ring[k-1][0]+(ring[k][0]-ring[k-1][0])*i/4,ring[k-1][1]+(ring[k][1]-ring[k-1][1])*i/4));line.push(at(...ring[0]));S.tube(line,.0028,gold,made.gold,6);S.tube([at(0,-.0125),at(0,.006)],.0019,gold,made.gold,5);
 S.map=null;
}
{const old=drawLook;drawLook=(into,...a)=>{old(into,...a);const h=wearing('head');if(h==='student')rigid('student',into,1,buildStudentCap);else if(h==='doktor')rigid('doktor',into,1,buildDoctorHat);};}
thumbView.doktor={yaw:.8,tilt:.12,dist:1.35,span:.56,aim:[0,.43,.32]};
thumbView.student={yaw:.85,tilt:.14,dist:1.2,span:.5,aim:[0,.395,.33]};
