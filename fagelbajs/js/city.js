'use strict';
// City layout: what stands on each block. Which kind of block and which district it is comes from plan.js; everything else is worked out here from the
// number of the block alone, so the same place always looks the same. A block is made when it is first needed and kept.
const wallPaint=['#a8483a','#c58a4e','#e2d2b0','#d4b07a','#9aa3a0','#c9c2b4','#8a4636','#b4c2ac','#d09a74','#ebe3d2','#7d8790','#c46a4a'];
const parkedPaint=['#2b3038','#c9ccd1','#7c2420','#27507a','#e9e6df','#5f7a4c','#8a8f96','#b98a2e'];
const parasolPaint=['#d4443c','#e8b23a','#2f7fa8','#3f9a6f','#e8e4da'];
const blockCache=new Map();
// One house: [x, z, width, depth, height, paint, seed, look, rise, ridge]. The first five say where the bird crashes. paint -1 is the statue and -2 something that is drawn
// as a model of its own (places.js): then look is what the ticket says. Otherwise look says what kind of house it is (houseLooks in houses.js; none: what the
// district usually has). rise: how high its roof is over the walls if it is a real gabled roof, and ridge which way it runs, 0 along x and 1 along z.
const roofTop=(o,x,z)=>{const rise=o[8];if(!rise)return o[4];const t=o[9]?(x-o[0])/o[2]:(z-o[1])/o[3];return o[4]+rise*Math.max(0,1-Math.abs(2*t-1));};
function block(i,j){
 const key=i+','+j;let b=blockCache.get(key);if(b)return b;
 const x=i*tile,z=j*tile,type=blockType(i,j),zone=zoneOf(i,j),look=cityLook[cityAt(i,j)],mark=landmarkOf.get(cityAt(i,j)),R=n=>hash(i,j,n);
 // air: solid things that hang over the ground, [x, z, width, depth, from, to, what the ticket says]. extra: models of their own, [name, x, y, z, yaw, size x y z, colour] (places.js).
 b={key,i,j,x,z,type,zone,look,mark,blds:[],air:[],extra:[],trees:[],lamps:[],tables:[],stalls:[],benches:[],folk:[],parked:[],statue:null,chili:null};
 // Heights follow whole 3.1 m storeys so the window rows line up with the roof.
 const floors=k=>3.1*k+.8,storeys=(n,lo,hi)=>floors(lo+Math.floor(R(n)*(hi-lo+1))),near=cityNear[cityAt(i,j)];
 const town=(n,lo,hi)=>storeys(n,Math.min(lo,5),Math.max(Math.min(lo,5),Math.round(mix(Math.min(hi,5),hi,near)))); // the inner city: a stone town of five storeys at most, that only reaches higher near the middle
 const add=(a,c,w,d,h,n,look=0,rise=0,ridge=0)=>b.blds.push([x+a,z+c,w,d,h,Math.floor(R(n)*wallPaint.length),R(n+1),look,rise,ridge]);
 const own=(a,c,w,d,h,cause)=>b.blds.push([x+a,z+c,w,d,h,-2,0,cause]),hang=(a,c,w,d,y0,y1,cause)=>b.air.push([x+a,z+c,w,d,y0,y1,cause]);
 const model=(name,a,y,c,yaw=0,sx=1,sy=1,sz=1,col=0)=>b.extra.push([name,x+a,y,z+c,yaw,sx,sy,sz,col]);
 const tree=(a,c,size,n)=>b.trees.push([x+a,z+c,size,R(n)]);
 let kerbTrees=.55;
 if(mark!==undefined&&type<2)landmark();
 else if(type===0)[inner,oldTown,highRise,slabs,villas,port,inner][zone]();
 else if(type===1)park();
 else if(type===2)square();
 else if(type===3)canal();
 else river();
 // ---- The inner city: whole blocks round a courtyard, and all the shapes a city grows into.
 function inner(){
  const v=Math.floor(R(5)*10);
  if(v>=6){ // four wings round a yard; or three, with the yard open to the south
   const open=v===9,h=Math.min(town(3,3,6),open?99:floors(5)),w=7+R(7)*1.4,kind=1+Math.floor(R(8)*3);
   add(9,9,24,w,h,30,kind);add(9,9+w,w,24-w*(open?1:2),h-(R(6)<.3?3.1:0),30,kind);add(33-w,9+w,w,24-w*(open?1:2),h,30,kind);
   if(!open)add(9,33-w,24,w,R(9)<.3?h+3.1:h,30,kind);
   tree(21,open?27:21,.8+R(9)*.4,10);if(R(11)<.6)tree(18.6,open?30:19.4,.6,12);kerbTrees=.75;
  }else if(v===0){add(10,10,11,10,town(3,1,8),30);add(24,22,9,12,town(6,2,11),32);tree(28,14,1+R(9)*.4,10);tree(14,28,1.1+R(11)*.4,12);}
  else if(v===1){add(9,9,24,8,town(3,2,7),30);add(9,25,24,8,town(6,2,9),32);if(R(9)<.6){tree(15,21,.7,10);tree(27,21,.7,12);}}
  else if(v===2)add(11,11,20,20,town(3,4,9),30);
  else if(v===4){add(9,9,24,24,town(3,1,2),30);add(15,15,12,12,town(6,6,11),32);} // a tower on a podium
  else if(v===5){add(9,9,15,24,town(3,3,6),30);add(26,13,7,16,town(6,5,10),32);}
  else{add(9,9,10,10,town(3,1,6),30);add(23,9,10,10,town(6,2,8),32);add(9,23,10,10,town(7,2,8),34);add(23,23,10,10,town(8,1,5),36);}
 }
 // ---- The old town: narrow gabled houses shoulder to shoulder round a small yard, no two alike, with an alley in between.
 function oldTown(){
  let n=30;const row=(from,to,at,deep,along)=>{let u=from;const gap=Math.floor(2+R(n+90)*2);for(let k=0;u<to-3.4;k++){const w=Math.min(to-u,4.3+R(n)*2.3),q=to-u-w<3.4?to-u:w;
   const h=floors(2+Math.floor(R(n+60)*3)),rise=1.9+R(n+61)*1.5,d=deep-(R(n+62)<.3?.5:0);
   if(k===gap&&R(n+63)<.6){u+=1.9;n+=2;continue;} // an alley to slip into
   if(along)add(at,u,d,q,h,n,4,rise,0);else add(u,at,q,d,h,n,4,rise,1);u+=q;n+=2;}};
  row(8.4,33.6,8.4,7.4,false);row(8.4,33.6,26.2,7.4,false);row(16.4,25.6,8.4,6.8,true);row(16.4,25.6,26.8,6.8,true);
  if(R(12)<.7)tree(21,21,.75+R(13)*.3,14);kerbTrees=0;
 }
 // ---- The centre: towers of glass, some that step back towards the top, on paved ground.
 function highRise(){
  const v=Math.floor(R(5)*6);kerbTrees=.3;
  if(v===0){add(9,9,24,24,storeys(3,1,2),30,5);add(13.5,13.5,15,15,storeys(6,8,12),32,5);}
  else if(v===1){add(12,12,18,18,storeys(3,8,12),30,5);tree(10,10,.6,10);tree(32,32,.6,12);}
  else if(v===2){add(9,10,9,22,storeys(3,7,12),30,5);add(24,10,9,22,storeys(6,5,10),32,5);tree(21,14,.7,10);tree(21,28,.7,12);}
  else if(v===3){const h=storeys(3,4,6);add(9,9,24,24,h,30,5);add(12.5,12.5,17,17,h+15.5,30,5);add(16.5,16.5,9,9,h+15.5+6.2+3.1*Math.floor(R(8)*2),30,5);} // stepped
  else if(v===4){add(9,9,11,11,storeys(3,9,13),30,5);add(22,22,11,11,storeys(6,8,12),32,5);tree(28,14,.9,10);tree(14,28,.9,12);}
  else{add(9,9,24,9,storeys(3,3,5),30,5);add(9,21,12,12,storeys(6,9,13),32,5);tree(27,27,.9,10);tree(30,23,.7,12);}
 }
 // ---- The big estates of the sixties: long slabs, all alike, on lawns with pines, a playground and somebody's laundry.
 function slabs(){
  const v=Math.floor(R(5)*6),low=hash(i>>2,j>>2,63)<.5;kerbTrees=.35;
  if(v===0||v===1){const h=floors(low?3:4);add(9,9,24,8.4,h,30,6);add(9,24.6,24,8.4,h,30,6);}
  else if(v===2){const h=floors(low?3:4);add(9,9,8.4,24,h,30,6);add(24.6,9,8.4,24,h,30,6);}
  else if(v===3)add(9,10,24,10.5,floors(8+Math.floor(R(3)*2)),30,6);
  else if(v===4){const h=floors(9+Math.floor(R(3)*2));add(9.5,9.5,10.5,10.5,h,30,6);add(22.5,22.5,10.5,10.5,h,30,6);}
  else{add(9,9,24,8.4,floors(low?3:4),30,6);add(9,17.4,8.4,15.6,floors(low?3:4),30,6);}
  const [px,pz]=[[21,21],[21,21],[21,21],[21,28],[27.5,14],[26,26]][v];
  if(R(6)<.75)model('play',px,0,pz,v===2?Math.PI/2:0,1,1,1,Math.floor(R(7)*4));else model('dryer',px,0,pz,R(7)*3);
  const spots=v===3?[[11,30],[31,30],[14,25]]:v===4?[[13,30],[30,12.5],[16,25]]:v===5?[[31,30],[21,31],[31,20]]:v===2?[[21,11],[21,31],[21,28]]:[[11,21],[31,21],[28.5,21]];
  for(const [n,[a,c]] of spots.entries())tree(a,c,.9+R(20+n)*.6,24+n);
  if(R(8)<.3){const [a,c]=spots[2];b.folk.push({x:x+a+2,z:z+c+1.4,c:colors[3],base:15,label:'SOPSORTERING',shout:'RESTAVFALL!'});}
 }
 // ---- The garden suburb: four or five wooden houses with gardens, hedges and all that belongs there.
 function villas(){
  kerbTrees=.25;const pool=Math.floor(R(5)*8);
  for(let n=0;n<4;n++){const q=k=>R(300+n*30+k),ox=n%2?21.6:8.6,oz=n>1?21.6:8.6; // four plots of 11.8 m
   if(q(0)<.1){for(let k=0;k<3;k++)tree(ox+2+k*3.6,oz+3+q(1+k)*6,.8+q(5+k)*.5,300+n*30+8+k);continue;} // an overgrown one
   const w=6.4+q(1)*1.8,d=5.6+q(2)*1.4,turn=q(3)<.5,W=turn?d:w,D=turn?w:d,a=ox+(n%2?11.6-W:.2)+(n%2?-1:1)*q(4)*.9,c=oz+(n>1?11.6-D:.2)+(n>1?-1:1)*q(5)*.9;
   add(a,c,W,D,floors(q(6)<.45?2:1),300+n*30+10,7,1.7+q(7)*1.1,+turn);
   const inX=n%2?ox+1.9:ox+9.8,inZ=n>1?oz+1.9:oz+9.8,far=n===pool;
   if(q(8)<.55){const s=2.5,gx=n%2?ox+.3:ox+9,gz=n>1?oz+8.8:oz+.3;add(gx,gz,s,s+.7,2.3,300+n*30+12,8,.9,1);} // a shed
   if(far)model('pool',inX,0,inZ,0,1,1,1,0);else if(q(9)<.36)model('jump',inX,0,inZ);else if(q(9)<.6)model('grill',inX,0,inZ,q(12)*6);else tree(inX,inZ,.55+q(13)*.35,300+n*30+14);
   if(far)b.folk.push({x:x+inX,z:z+inZ,y:-.55,c:'#e8b23a',base:40,label:'POOLPARTY',shout:'INTE I POOLEN!'});
   else if(q(9)>=.36&&q(9)<.6)b.folk.push({x:x+inX+.9,z:z+inZ+.3,c:'#e8e4da',base:25,label:'GRILLMÄSTAREN',shout:'MIN FLÄSKFILÉ!'},{x:x+inX-.9,z:z+inZ+.5,c:colors[n],base:15,label:'GRILLFEST',shout:'MITT POTATISMOS!'});
   if(q(15)<.45)model('flag',n%2?ox+3.6:ox+8.2,0,n>1?oz+2.2:oz+9.6,q(16)*6);
   if(q(17)<.7)tree(n%2?ox+4.6:ox+7.2,n>1?oz+.9:oz+10.9,.42+q(18)*.2,300+n*30+19);
  }
 }
 // ---- The harbour. By the quay a yard with containers in straight rows or a warehouse of brick, behind it sheds, silos and trucks. (The cranes: landmark() below.)
 function port(){
  const v=Math.floor(R(5)*4),W=(c,d)=>look===2?42-c-d:c;kerbTrees=0; // W: how far from the street towards the water something d deep begins
  const pile=(a,c,k,turn,n)=>{const [w,d]=turn?[2.44,6.1]:[6.1,2.44];own(a,c,w,d,k*2.6,'Containern vann.');for(let y=0;y<k;y++)model('container',a+w/2,y*2.6,c+d/2,turn?Math.PI/2:0,1,1,1,Math.floor(hash(n,y,i*7+j)*7));};
  const worker=(a,c,n=80)=>b.folk.push({x:x+a,z:z+c,c:'#e87a1e',base:20,label:['TRUCKFÖRAREN','HAMNARBETAREN','STUVAREN'][Math.floor(R(n)*3)],shout:['ARBETSOLYCKA!','RING FACKET!','DET DÄR ÄR INTE LAST!'][Math.floor(R(n+1)*3)]});
  if(look&&v<2){ // rows two boxes deep, all lying along the quay, with lanes for the trucks between them
   for(let c=0;c<3;c++)for(let a=0;a<4;a++){const q=70+a+c*5,k=Math.floor(R(q)*3.7);if(k)pile(8.7+a*6.35,W(9+c*8.4,2.44),k,false,q);const l=Math.min(4,Math.floor(R(q+20)*4.2));if(l)pile(8.7+a*6.35,W(11.55+c*8.4,2.44),l,false,q+20);}
   model('truck',15+R(6)*10,0,W(16.1,0),look===2?-Math.PI/2:Math.PI/2);worker(12+R(9)*16,W(24.4,0));worker(20+R(10)*10,W(16.4,0),82);
  }else if(look){ // the warehouse, with its doors to the quay
   add(8.6,W(9,11.4),24.8,11.4,floors(2+Math.floor(R(3)*2)),30,12,3.1,0);for(let n=0;n<3;n++)if(R(60+n)<.7)pile(9.2+n*8.2,W(28.4,2.44),1+Math.floor(R(64+n)*2),false,60+n);
   model('truck',14+R(6)*12,0,W(24.6,0),look===2?Math.PI/2:-Math.PI/2);worker(11,W(23,0));worker(29,W(26.4,0),82);
  }else if(v===0){add(9,9,24,14,6.6+R(3)*2.4,30,9,1.5,0);for(let n=0;n<3;n++)pile(9.6+n*8,25.4,1+Math.floor(R(60+n)*2.4),false,60+n);model('truck',20+R(7)*6,0,31,Math.PI/2);worker(12,30.6);}
  else if(v===1){const h=13+R(3)*7,n=R(6)<.5?3:2;for(let a=0;a<n;a++)for(let c=0;c<2;c++){own(9.6+a*7.8,9.8+c*7.8,7,7,h,'Silon vann.');model('silo',13.1+a*7.8,0,13.3+c*7.8,0,1,h,1,Math.floor(R(7)*3));}
   add(9.5,26.5,16,6.5,5.4,30,9);if(n<3)pile(27.4,12,2,true,60);model('truck',29.6,0,28,0);}
  else if(v===2){const h=5.4+R(3)*2;add(9,9,11.4,24,h,30,9,1.6,1);add(21.6,9,11.4,24,h,30,9,1.6,1);worker(8.2,20);}
  else{add(9,9,15,24,6+R(3)*3,30,9);for(let n=0;n<2;n++)pile(29.6,9+n*6.25,1+Math.floor(R(60+n)*3),true,60+n);model('truck',28.6,0,27.4,0);worker(26,24);}
 }
 // ---- Parks. The ground is painted by the shader after the same number (look).
 function park(){
  kerbTrees=0;const ring=(n,r0,wide,skip)=>{for(let k=0;k<n;k++){const a=k*tau/n+R(50+k)*.3,r=r0+R(70+k)*wide,c=Math.cos(a)*r,s=Math.sin(a)*r;if(skip&&skip(c,s))continue;b.trees.push([x+21+c,z+21+s,1+R(90+k)*.8,R(110+k)]);}};
  if(look===1){ // a football pitch, and a match between two teams that nobody has heard of
   for(const [a,c] of [[9,9],[33,9],[9,33],[33,33],[9.4,21],[32.6,21]])if(R(a+c*3)<.8)tree(a,c,.8+R(a*3+c)*.5,a*5+c);
   model('goal',21,0,10.6,0);model('goal',21,0,31.4,Math.PI);
   for(let n=0;n<9;n++)b.folk.push({x:x+13+R(230+n)*16,z:z+(n===0?11.6:n===1?30.4:13+R(240+n)*16),c:n===8?'#1a1b1e':n%2?'#c8443a':'#2f6f9f',base:n===8?45:25,label:n===8?'DOMAREN':'KORPFOTBOLL',shout:n===8?'RÖTT KORT!':['FRISPARK!','VAR! VAR!','DOMARN!'][n%3],play:n+1});
  }else if(look===2){ // a pond
   ring(11,11.4,2.2);for(let n=0;n<4;n++){const a=n*tau/4+.6;b.benches.push([x+21+Math.cos(a)*9.6,z+21+Math.sin(a)*9.6,a+Math.PI/2]);}
   model('duck',21,0,21,R(41)*6);model('duck',19,0,23,R(42)*6);if(R(43)<.6)model('fountain',21,0,21);
   b.folk.push({x:x+21+8.4,z:z+21.5,c:colors[4],base:20,label:'BRÖDKASTAREN',shout:'DET VAR TILL ÄNDERNA!'});
  }else if(look===3){ // a playground
   ring(10,11.6,2);model('play',21,0,19,.3,1,1,1,1);model('play',17.5,0,25,1.8,1,1,1,3);for(let n=0;n<3;n++)b.benches.push([x+21+(n-1)*4,z+12.2,0]);
   for(let n=0;n<4;n++)b.folk.push({x:x+16+n*3,z:z+22.4+(n%2)*2.4,c:colors[(n*3)%8],base:15,label:'LEKPARKEN',shout:['MIN TUR!','MAMMA!','PAPPA!','DUMMA DUVA!'][n]});
  }else if(look===4){ // a grove
   ring(11,11,2.6);ring(5,4.6,2);tree(21,21,1.7,120);
  }else{
   ring(13,10.5,3.2);
   for(let n=0;n<4;n++){const a=n*tau/4+.6;b.benches.push([x+21+Math.cos(a)*7.4,z+21+Math.sin(a)*7.4,a+Math.PI/2]);}
   for(let n=0;n<3;n++){const a=n*tau/3+R(40)*tau;b.folk.push({x:x+21+Math.cos(a)*3.8+1.2,z:z+21+Math.sin(a)*3.8+.5,c:colors[n+1],base:15,label:'PICKNICK',shout:'MIN MACKA!'});} // picnics on the lawn
  }
 }
 function square(){
  b.statue=[x+21,z+21];b.blds.push([x+20.1,z+20.1,1.8,1.8,5.6,-1,0]); // the plinth is solid, drawn as a statue
  const market=look===1,spots=market?[[12,11.5],[18,11.5],[24,11.5],[30,11.5],[12,30.5],[18,30.5],[24,30.5],[30,30.5]]:[[12,12],[30,12],[12,30],[30,30],[21,10.5],[21,31.5]];
  kerbTrees=zone===ZONE.old?0:.4;
  for(const [n,[sx,sz]] of spots.entries()){
   if(!market&&n<4){b.tables.push([x+sx,z+sz,Math.floor(R(60+n)*parasolPaint.length)]);
    b.folk.push({x:x+sx+1.15,z:z+sz+.3,c:colors[(n+2)%colors.length],base:15,label:'FIKAPAUS',shout:'MIN LATTE!'},{x:x+sx-1.1,z:z+sz-.4,c:colors[(n+5)%colors.length],base:15,label:'FIKAPAUS',shout:'MIN BULLE!'});}
   else{b.stalls.push([x+sx,z+sz,Math.floor(R(66+n)*parasolPaint.length)]);
    if(market)b.folk.push({x:x+sx+.6,z:z+sz+(n<4?1.9:-1.9),c:colors[(n*3+1)%colors.length],base:15,label:'TORGHANDEL',shout:['MINA JORDGUBBAR!','FÄRSKPOTATISEN!','TRE FÖR TVÅ!','MIN SVAMP!'][n%4]});}
  }
  if(R(61)<.5||(i===0&&j===1)){ // a wedding party in front of the statue
   b.folk.push({x:x+20.3,z:z+16.2,c:'#f4f1ea',base:60,label:'BRÖLLOPSKAOS',shout:'MIN KLÄNNING!',bride:true},{x:x+21.6,z:z+16.2,c:'#1d2026',base:60,label:'BRÖLLOPSKAOS',shout:'MIN KOSTYM!'});
   for(let n=0;n<5;n++)b.folk.push({x:x+18.4+n*1.3,z:z+(market?14.6:13.6)-.5*(n%2),c:colors[(n*3)%colors.length],base:15,label:'BRÖLLOPSGÄST'});
  }
 }
 // ---- Amsterdam-style: a row of narrow gabled houses on each side, a tree-lined quay, and the water in between.
 function canal(){
  kerbTrees=0;
  for(let n=0;n<5;n++)for(const [side,a] of [[0,9],[1,27.5]])add(a,8.5+n*5,5.5,5,storeys(170+n*2+side,3,5),180+n*2+side,4,1.6+1.6*R(200+n*2+side),0);
  for(let n=0;n<4;n++)b.trees.push([x+15.4,z+11.5+n*6.4,.5+R(210+n)*.12,R(214+n)],[x+26.6,z+14+n*6.4,.5+R(218+n)*.12,R(222+n)]);
 }
 // ---- The river: only the quays belong to the block. Which sides have one depends on where the water goes on.
 function river(){
  kerbTrees=0;const l=riverLinks[cityAt(i,j)];b.links=l;b.quays=[!(l&4),!(l&8),!(l&1),!(l&2)]; // north, south, west, east
  b.quays.forEach((dry,n)=>{if(!dry)return;const deep=n%2?36.1:5.9,yaw=[0,Math.PI,Math.PI/2,-Math.PI/2][n],at=u=>n<2?[x+u,z+deep]:[x+deep,z+u];
   for(const u of [15,27])if(R(230+n*9+u)<.6){const [p,q]=at(u);b.benches.push([p,q,yaw]);}
   {const [p,q]=n<2?[21,n?34.6:7.4]:[n===3?34.6:7.4,21];if(R(231+n*9)<.8)model('buoy',p,0,q,yaw);}
   const across=n<2?cityAt(i,j+(n?1:-1)):0;
   if(n<2&&landmarkOf.get(across)===ZONE.port){ // a ship at the quay under its crane: a big one on a lake, a coaster where the others have to get past, and the jib over it
    const west=l&1?0:8.6,east=l&2?42:33.4,f=freighters[(l&(n?4:8))>0&&east-west>41?0:1],mid=(west+east)/2;hang(19.4,n?24:-1,3.2,19,25.4,29,'Kranen vann.');if(east-west<f.L+.6)return;const c=n?33.6-f.W:8.4,ahead=R(240)<.5?1:-1,lay=(z0,z1,h,cause='Fartyget vann.')=>own(ahead>0?mid+z0:mid-z1,c+.3,z1-z0,f.W-.6,WATER+h,cause); // (its bows to the east or the west)
    model(f.name,mid,WATER,c+f.W/2,ahead*Math.PI/2,1,1,1,Math.floor(R(241)*4));
    lay(-f.L/2,f.L/2,f.deck);lay(f.load[0],f.load[1],f.deck+.3+2.6*f.tiers);lay(f.house[0],f.house[1],f.top);
    b.folk.push({x:x+mid+ahead*(f.L/2-2.6),z:z+c+f.W/2,y:WATER+f.deck,c:'#27507a',base:45,label:'KAPTENEN',shout:'VEM SKREV DET I LOGGBOKEN?'});
   }else if(zoneOf(i,j+(n===1?1:n===0?-1:0))===ZONE.port&&n<2)return;
   else if(R(232+n*9)<.5)for(let k=0;k<2;k++){const u=12+k*8+R(233+n*9+k)*3,off=1.5,[p,q]=n<2?[u,n?34-off:8+off]:[n===3?34-off:8+off,u];model('moored',p,WATER+.04,q,(n<2?Math.PI/2:0)+.06*(R(234+k)-.5),1.35,1.35,1.35,Math.floor(R(236+n+k)*5));}});
 }
 // ---- The middle of a district: something that is seen from far away, to find one's way by.
 function landmark(){
  kerbTrees=.3;
  if(mark===ZONE.inner||mark===ZONE.old||mark===ZONE.villas){ // a church
   const small=mark===ZONE.villas,brick=mark===ZONE.inner,k=small?10:11,t=small?4.6:7,H=small?13:brick?25:22,cx=small?18:17;
   add(cx,9.5,8,small?12:15.5,small?5.2:9.6,30,k,small?2.8:4.6,1);add(cx+4-t/2,small?21.5:25,t,t,H,30,k);
   const top=small?21.5+t/2:25+t/2;model(small?'spire':brick?'spire':'onion',cx+4,H,top,0,t,small?6:brick?15:11,t,small?1:0);
   for(let n=0;n<4;n++)hang(cx+4-t/2*(1-n*.24),top-t/2*(1-n*.24),t*(1-n*.24),t*(1-n*.24),H+(small?6:brick?15:11)*n/4,H+(small?6:brick?15:11)*(n+1)/4,'Kyrktornet vann.');
   {const up=small?6:brick?15:11,k=small?.7:1;model('cross',cx+4,H+up*(small||brick?.96:.99),top,0,k,k,k);}
   for(const [n,[a,c]] of [[11,12],[11,21],[11,30],[31,12],[31,21],[31,30]].entries())tree(a,c,.9+R(20+n)*.6,24+n);
   b.folk.push({x:x+cx+4,z:z+33.4,c:'#17181b',base:50,label:'PRÄSTEN',shout:'GUD SER DIG!'});
  }else if(mark===ZONE.high){ // the television tower
   own(16.5,16.5,9,9,40,'Tv-tornet vann.');hang(13,13,16,16,40,48,'Tv-tornet vann.');hang(20.5,20.5,1,1,48,66,'Antennen vann.');model('tvtower',21,0,21);add(9,9,24,5.5,3.9,30,5);
   for(const [n,[a,c]] of [[11,31],[21,32],[31,31],[31,19],[11,19]].entries())tree(a,c,.7,24+n);
  }else if(mark===ZONE.slabs){ // the water tower
   own(18.4,18.4,5.2,5.2,24,'Vattentornet vann.');hang(12,12,18,18,27,32,'Vattentornet vann.');hang(15,15,12,12,24,27,'Vattentornet vann.');model('mushroom',21,0,21);
   for(const [n,[a,c]] of [[10,10],[32,10],[10,32],[32,32],[21,33],[10,21]].entries())tree(a,c,1.1+R(20+n)*.5,24+n);
  }else if(mark===ZONE.port){ // a crane on the quay, with its jib out over the ship (which river() lays there)
   kerbTrees=0;const W=(c,d)=>look===2?42-c-d:c;for(const a of [11.7,28.7])for(const c of [15,29.6])own(a,W(c,1.4),1.6,1.4,24,'Kranen vann.');
   hang(12,W(15,1.4),18,1.4,12.6,14.4,'Kranen vann.');hang(12,W(29.6,1.4),18,1.4,12.6,14.4,'Kranen vann.');hang(19.4,look===2?0:8,3.2,34,25.4,29,'Kranen vann.');model('gantry',21,0,W(23,0),look===2?Math.PI:0);
   for(let n=0;n<4;n++){const a=14.6+(n%2)*6.7,c=W(18.4+Math.floor(n/2)*4,2.44),k=1+Math.floor(R(60+n)*2.4);own(a,c,6.1,2.44,2.6*k,'Containern vann.');for(let y=0;y<k;y++)model('container',a+3.05,y*2.6,c+1.22,0,1,1,1,Math.floor(R(64+n*3+y)*7));}
   model('truck',21,0,W(27.4,0),Math.PI/2);b.folk.push({x:x+32,z:z+W(24,0),c:'#e87a1e',base:20,label:'STUVAREN',shout:'DET DÄR ÄR INTE LAST!'},{x:x+10,z:z+W(28,0),c:'#e8b23a',base:20,label:'HAMNARBETAREN',shout:'RING FACKET!'});
  }else model('wheel',21,0,21); // the big wheel in the park (solid by itself: wheelHit in places.js)
 }
 // A rare treat: over a few roofs a chili floats (see eatChili in game.js). It hangs above whatever roof is under it.
 if(type===0&&mark===undefined&&R(210)<.055){const solid=b.blds.filter(o=>o[5]!==-1&&o[4]>5),q=solid[Math.floor(R(211)*solid.length)];if(q){const cx=q[0]+q[2]/2,cz=q[1]+q[3]/2;
  const roof=Math.max(...b.blds.filter(o=>cx>=o[0]&&cx<=o[0]+o[2]&&cz>=o[1]&&cz<=o[1]+o[3]).map(o=>roofTop(o,cx,cz)));b.chili=[cx,roof+4.6,cz];}}
 if(type!==4&&R(13)<kerbTrees)for(let n=0;n<4;n++) // street trees along two sides
  b.trees.push([x+11+n*6.8,z+5.9,.62+R(14+n)*.2,R(18+n)],[x+5.9,z+11+n*6.8,.62+R(22+n)*.2,R(26+n)]);
 for(const [n,[lx,lz]] of [[5.5,5.5],[36.5,5.5],[5.5,36.5],[36.5,36.5]].entries())if(type!==4||!(b.links&16<<n))b.lamps.push([x+lx,z+lz,n]);
 // Cars parked along two kerbs, facing the way the lane beside them runs. In a garden suburb there are more of them, in the old town none.
 const often=zone===ZONE.old?.04:zone===ZONE.villas||zone===ZONE.slabs?.3:.2;
 for(let n=0;n<4;n++){
  if(R(120+n)<often&&(type!==4||b.quays[0]))b.parked.push({x:x+12.5+n*5.6,z:z+3.9,yaw:j%2===0?Math.PI/2:-Math.PI/2,c:parkedPaint[Math.floor(R(130+n)*parkedPaint.length)]});
  if(R(140+n)<often&&(type!==4||b.quays[2]))b.parked.push({x:x+3.9,z:z+12.5+n*5.6,yaw:i%2===0?0:Math.PI,c:parkedPaint[Math.floor(R(150+n)*parkedPaint.length)]});
 }
 if(blockCache.size>=600)blockCache.delete(blockCache.keys().next().value);
 blockCache.set(key,b);return b;
}
function buildings(i,j){return block(i,j).blds;}
// How much of the sky each place in a block sees, from 0 to 1 (as 0 to 255): what makes a narrow street dim and a square bright.
// Sixteen by sixteen spots, each at four heights above the street (openAt), four numbers a spot. From every spot we look twelve ways and
// find how high up the houses reach; the lower the skyline, the more sky. Where a house stands there is no street to light, so the numbers
// there continue those just outside its walls, except the last one, which is what its roof sees. gl.js puts them in a texture.
const OPEN=16,openAt=[.2,6,14,28],openStep=tile/OPEN,houseGrid=new Map();
function heightGrid(i,j){ // the height of the house at every spot of a block, 0 where there is none
 const key=i+','+j;let g=houseGrid.get(key);if(g)return g;
 g=new Float32Array(OPEN*OPEN);const x0=i*tile,z0=j*tile;
 for(const o of block(i,j).blds){const [a,b,w,d]=o,h=o[4]+(o[8]||0)*.5;for(let n=0;n<OPEN;n++){const z=z0+(n+.5)*openStep;if(z<b||z>b+d)continue;
  for(let m=0;m<OPEN;m++){const x=x0+(m+.5)*openStep;if(x>=a&&x<=a+w)g[n*OPEN+m]=Math.max(g[n*OPEN+m],h);}}}
 if(houseGrid.size>900)houseGrid.clear();
 houseGrid.set(key,g);return g;
}
const openRays=[];for(let a=0;a<12;a++)for(let k=0;k<8;k++){ // steps outwards in twelve directions, longer and longer
 const r=2.4*1.42**k,t=(a+.5)*tau/12,dx=Math.round(Math.cos(t)*r/openStep),dz=Math.round(Math.sin(t)*r/openStep);openRays.push(dx+dz*OPEN*3,Math.hypot(dx,dz)*openStep);}
function openSky(i,j){
 const W=OPEN*3,win=new Float32Array(W*W),out=new Uint8Array(OPEN*OPEN*4),sum=new Float32Array(4),t=new Float32Array(4),own=heightGrid(i,j); // the block and its neighbours
 for(let bj=0;bj<3;bj++)for(let bi=0;bi<3;bi++){const g=heightGrid(i+bi-1,j+bj-1);for(let n=0;n<OPEN;n++)win.set(g.subarray(n*OPEN,n*OPEN+OPEN),(bj*OPEN+n)*W+bi*OPEN);}
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){
  const at=(n+OPEN)*W+m+OPEN,o=(n*OPEN+m)*4,here=own[n*OPEN+m];sum.fill(0);
  const l0=openAt[0],l1=openAt[1],l2=openAt[2],l3=Math.max(openAt[3],here+.2),lr=here?here+.2:l3; // (on a roof the last height is the roof's own)
  for(let a=0,q=0;a<12;a++){let t0=0,t1=0,t2=0,t3=0;
   for(let k=0;k<8;k++,q+=2){const h=win[at+openRays[q]];if(!h)continue;const r=openRays[q+1];
    if((h-l0)/r>t0)t0=(h-l0)/r;if((h-l1)/r>t1)t1=(h-l1)/r;if((h-l2)/r>t2)t2=(h-l2)/r;if((h-lr)/r>t3)t3=(h-lr)/r;}
   sum[0]+=1/(1+t0*t0);sum[1]+=1/(1+t1*t1);sum[2]+=1/(1+t2*t2);sum[3]+=1/(1+t3*t3);}
  for(let c=0;c<4;c++)out[o+c]=Math.round(255*sum[c]/12);
 }
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){ // inside the walls: the mean of what is just outside them
  const here=own[n*OPEN+m];if(!here)continue;const o=(n*OPEN+m)*4;
  for(let c=0;c<3;c++){if(openAt[c]>here)continue;let s=0,k=0;
   for(let r=1;r<4&&!k;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const x=m+a,z=n+b;if(x<0||z<0||x>=OPEN||z>=OPEN||own[z*OPEN+x])continue;s+=out[(z*OPEN+x)*4+c];k++;}
   out[o+c]=k?s/k:120;}
 }
 for(const [x,z,size] of block(i,j).trees){ // under a tree there is less of it
  const cx=(x-i*tile)/openStep-.5,cz=(z-j*tile)/openStep-.5,R=2.6*size/openStep;
  for(let n=Math.max(0,Math.ceil(cz-R));n<=Math.min(OPEN-1,cz+R);n++)for(let m=Math.max(0,Math.ceil(cx-R));m<=Math.min(OPEN-1,cx+R);m++){
   const far=Math.hypot(m-cx,n-cz)/R;if(far<1)out[(n*OPEN+m)*4]*=1-.45*(1-far*far);}
 }
 return out;
}
// What the shade gets back from the sunlit houses across the street, for the same places and the same rays as openSky(). Low sun: the street lies in shade, but
// the walls that face the sun glow, and that warm light is what makes the difference between a dead shadow and a living one. Four numbers a spot, 0 to 255:
// how much of what the pavement sees above it is sunlit wall (times how squarely the sun meets it), the same for a wall that faces away from the sun east or
// west and for one that does north or south, and how much of the ground round about lies in the sun. sun: the direction to it. shadeFloor: up to what height the
// houses keep the sun from each spot of a block.
const shadeGrids=new Map();let shadeSun=null;
function shadeFloor(i,j,sun){
 if(shadeSun!==sun){shadeGrids.clear();shadeSun=sun;}
 const key=i+','+j;let g=shadeGrids.get(key);if(g)return g;g=new Float32Array(OPEN*OPEN);
 const flat=Math.hypot(sun[0],sun[2]),drop=sun[1]/flat,step=3.6,near=[];
 for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)near.push(heightGrid(i+a,j+b));
 for(let k=1;k<=11;k++){const dx=Math.round(sun[0]/flat*step*k/openStep),dz=Math.round(sun[2]/flat*step*k/openStep),less=drop*step*k;
  for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){const x=m+dx+OPEN,z=n+dz+OPEN,h=near[(x>>4)+(z>>4)*3][(z&15)*OPEN+(x&15)]-less;if(h>g[n*OPEN+m])g[n*OPEN+m]=h;}}
 if(shadeGrids.size>900)shadeGrids.clear();
 shadeGrids.set(key,g);return g;
}
function sunBounce(i,j,sun){
 const W=OPEN*3,high=new Float32Array(W*W),floor=new Float32Array(W*W),out=new Uint8Array(OPEN*OPEN*4),own=heightGrid(i,j),eye=1.6;
 const ways=[];for(let a=0;a<12;a++){const t=(a+.5)*tau/12,dx=Math.cos(t),dz=Math.sin(t),ax=Math.abs(dx),az=Math.abs(dz); // for each way we look: how squarely the sun meets the walls seen there
  ways.push((ax*Math.max(0,-Math.sign(dx)*sun[0])+az*Math.max(0,-Math.sign(dz)*sun[2]))/(ax+az),Math.max(0,-dx*Math.sign(sun[0])),Math.max(0,-dz*Math.sign(sun[2])));}
 for(let bj=0;bj<3;bj++)for(let bi=0;bi<3;bi++){const g=heightGrid(i+bi-1,j+bj-1),f=shadeFloor(i+bi-1,j+bj-1,sun);
  for(let n=0;n<OPEN;n++){const at=(bj*OPEN+n)*W+bi*OPEN;high.set(g.subarray(n*OPEN,n*OPEN+OPEN),at);floor.set(f.subarray(n*OPEN,n*OPEN+OPEN),at);}}
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){
  if(own[n*OPEN+m])continue;const at=(n+OPEN)*W+m+OPEN,o=(n*OPEN+m)*4;let up=0,wx=0,wz=0,lit=floor[at]<.5?2:0,all=2;
  for(let a=0,q=0;a<12;a++){
   const facing=ways[a*3];let best=0,lo=0,last=at;
   for(let k=0;k<8;k++,q+=2){const c=at+openRays[q],h=high[c],r=openRays[q+1];
    if(!h){if(!best){const w=1/(k+1);all+=w;if(floor[c]<.5)lit+=w;}last=c;continue;}
    if((h-eye)/r>best){best=(h-eye)/r;lo=Math.min(best,Math.max(0,floor[last]-eye)/r);}}
   if(!best||!facing)continue;
   up+=facing*(1/(1+lo*lo)-1/(1+best*best));const side=facing*(best/Math.hypot(1,best)-lo/Math.hypot(1,lo));wx+=side*ways[a*3+1];wz+=side*ways[a*3+2];
  }
  out[o]=Math.min(255,255*2.5*up/12);out[o+1]=Math.min(255,255*1.6*wx/3.86);out[o+2]=Math.min(255,255*1.6*wz/3.86);out[o+3]=255*lit/all;
 }
 return fillIn(out,own,4);
}
// Inside the walls there is no street to light: the numbers there continue those just outside, so that nothing leaks through a wall when they are blended.
function fillIn(out,own,channels){
 const s=[0,0,0,0];
 for(let n=0;n<OPEN;n++)for(let m=0;m<OPEN;m++){
  if(!own[n*OPEN+m])continue;const o=(n*OPEN+m)*4;s.fill(0);
  for(let r=1,k=0;r<4&&!k;r++){
   for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){const x=m+a,z=n+b;if(x<0||z<0||x>=OPEN||z>=OPEN||own[z*OPEN+x])continue;k++;for(let c=0;c<channels;c++)s[c]+=out[(z*OPEN+x)*4+c];}
   if(k)for(let c=0;c<channels;c++)out[o+c]=s[c]/k;}
 }
 return out;
}
// Whether a ball of radius r at x,y,z touches something that does not give way: the ground, the water, a bridge, a house or what hangs in the air.
function solid(x,y,z,r=0){
 if(y<=r+9){ // (no bridge is higher than that)
  if(y<=r&&groundAt(x,z,y)>=y-r)return true;
  if(y>r||overWater(x,z)){const d=deckAt(x,z);if(d!==null&&y<=d+r&&y>=underDeck(overBridge,overAt)-r)return true;}
 }
 const b=block(Math.floor(x/tile),Math.floor(z/tile));
 for(const o of b.blds){const [a,c,w,d,h,,,,rise]=o;if(x>=a-r&&x<=a+w+r&&z>=c-r&&z<=c+d+r&&y<=h+(rise||0)+r&&(!rise||y<=roofTop(o,x,z)+r))return true;}
 for(const [a,c,w,d,y0,y1] of b.air)if(x>=a-r&&x<=a+w+r&&z>=c-r&&z<=c+d+r&&y<=y1+r&&y>=y0-r)return true;
 return false;
}
