'use strict';
// What the houses are made of, and what stands on their roofs and hangs on their walls. block() in city.js decides where a house stands and how big it is,
// because that decides where the bird crashes. Here is only how it looks. The walls and roofs themselves are drawn in shaders.js (facade and roof).
// Everything on a roof is lower than 1.2 m or thin as a pole, and what sticks out from a wall is thin: none of it can be hit.
// ---- What a house can be. The first number of a wall or a roof is what facade() and roof() go by; the names are only for us.
const WALL={plaster:0,brick:1,smooth:2,panel:3,glass:4,gable:5,brickGable:6,wood:7,chimney:8,machine:9,metal:10,boards:11,cloth:12,shed:13,church:14,woodGable:15},ROOF={felt:0,gravel:1,black:2,grey:3,copper:4,tiles:5,plants:6,chimney:8,machine:9,metal:10,boards:11,solar:12,skylight:13,cloth:14,hung:15};
// Both go to the shader in one number together with a random share of a house's own, in steps of 1/1024: that is exact, so the shader counts out the same bays as we do.
const houseSeed=(wall,roof,share)=>wall+16*roof+Math.floor(share*1024)/1024;
const wallTone=[ // the colours each kind comes in: painted plaster is never as strong as one remembers it
 ['#d2cec5','#cabd9f','#c8b0a6','#aab1a6','#c2bcb0','#d3c5a5','#bbb2a3','#c4a99b'],
 ['#684d44','#5e4a42','#735347','#9a8f76','#8d8470'],
 ['#d6d3cb','#c2c3c0','#d0c6b0','#c1c7be','#cabfb0'],
 ['#a5a39c','#999a98','#aea698','#b3ada5'],
 ['#9fadb2','#9cafa8','#a3a4a4','#8e9ba6']].map(l=>l.map(rgb));
const roofTone={metal:rgb('#aeb2b5'),pale:rgb('#c2c3c0'),dark:rgb('#3c3f43'),lead:rgb('#80858a'),wood:rgb('#8a7862'),deck:rgb('#a08b70'),chalk:rgb('#c9c4b6'),clay:rgb('#6b483d'),awn:['#3d5a4a','#7a2f30','#34466a','#cfc4a4','#a8842f','#8f3a2c'].map(rgb),front:['#c9cac6','#7f8a86','#a89c80','#7f4c40','#5b6b72'].map(rgb)};
// What the districts paint their houses with: [the wall, its colours, the roofs it may have]. lane is the old town, timber the wooden houses of the garden suburb.
const localTone={
 lane:['#c98f52','#b8653f','#d3b173','#c9a08a','#b9835a','#cdbf9f','#a8573c','#d0b98c'].map(rgb),
 timber:['#7c2f24','#7c2f24','#d4b566','#d9d6cb','#a7b3b0','#8fa08b','#c9a27a','#5d6b73'].map(rgb),
 sheet:['#8d979b','#a9a597','#6d7f86','#7f3f32','#5e7466','#b4b2a9'].map(rgb),
 estate:[['#a29b8c','#b0a690'],['#8f9396','#a4a7a8'],['#b59f86','#a8937c'],['#9aa08f','#aab09e']].map(l=>l.map(rgb)),
 low:['#c9b27c','#b98f6c','#cbbfa6','#a9b09c'].map(rgb),chapel:rgb('#dcdad2'),dom:rgb('#cdb67e')};
// Which kind house number n of a block is: what the district and the block say (the numbers for look are in city.js), and for the rest a throw of the dice,
// where next-door neighbours never look the same.
function dress(b,n,last){
 const [x,z,w,d,h,paint,seed,look=0,rise=0]=b.blds[n],{i,j}=b,R=k=>hash(i*3+n,j,k),B=k=>hash(i*3,j,k),D=k=>hash(i>>2,j>>2,k),floors=Math.round((h-.8)/3.1),narrow=Math.min(w,d),canal=b.type===3,q=R(65),pick=(l,r)=>l[Math.floor(r*l.length)];
 const own=(wall,col,roof,more={})=>({wall,roof,k:0,col,pitched:rise>0,inner:null,floors,share:R(66),R,look,...more});
 if(look===7||look===8)return own(WALL.wood,look===8&&R(61)<.7?localTone.timber[0]:pick(localTone.timber,R(63)),q<.6?ROOF.tiles:ROOF.black);
 if(look===9)return own(WALL.shed,pick(localTone.sheet,R(63)),rise?(q<.6?ROOF.grey:ROOF.black):ROOF.felt);
 if(look===12)return own(WALL.brick,pick(wallTone[1].slice(0,3),R(63)),q<.5?ROOF.tiles:ROOF.black,{share:.06+.012*Math.floor(R(66)*2)}); // a warehouse in the harbour
 if(look>9){const brick=b.zone===ZONE.inner;return own(WALL.church,look===10?localTone.chapel:brick?wallTone[1][0]:localTone.dom,look===10?ROOF.black:ROOF.copper,{share:brick?.05:.15});}
 if(look===6){ // an estate is built in one go: every house alike
  const low=floors<6,kind=Math.floor(D(64)*4);if(low&&D(63)<.62){const brick=D(65)<.45;return own(brick?WALL.brick:WALL.plaster,brick?wallTone[1][kind%3]:localTone.low[kind],brick?ROOF.black:ROOF.tiles,{pitched:true,share:.11+.6*D(66)});}
  return own(WALL.panel,localTone.estate[kind][n&1],ROOF.felt,{share:D(66)});}
 const inner=b.blds.find((o,k)=>k!==n&&o[5]>=0&&o[0]>x+1&&o[1]>z+1&&o[0]+o[2]<x+w-1&&o[1]+o[3]<z+d-1),old=D(61)<.55;
 let wall=0;
 if(look===5)wall=B(62)<.62?WALL.glass:B(62)<.8?WALL.smooth:WALL.panel;
 else if(look>0&&look<4)wall=look-1;
 else if(look===4)wall=R(62)<(canal?.6:.86)?WALL.plaster:WALL.brick;
 else{const odds=inner||narrow>13?[0,.34,.36,floors>3?.12:0,.2]:floors<2?[.35,.35,.2,0,.1]:floors<7?(old?[.66,.24,.08,.02,0]:[.3,.22,.28,.1,.1]):old?[.2,.3,.28,.18,.04]:[0,.24,.3,.32,.14];
  let r=R(62)*odds.reduce((a,c)=>a+c);while(wall<4&&(r-=odds[wall])>=0)wall++;}
 const same=look===5||look>0&&look<4,list=look===4&&!canal&&wall===0?localTone.lane:wallTone[wall];let k=Math.floor((same?B(63):R(63))*list.length);if(!same&&last&&last.wall===wall&&last.k===k)k=(k+1+Math.floor(R(64)*(list.length-1)))%list.length;
 const t=same?B(65):q,pitched=rise>0||!inner&&narrow<13&&(wall===0||wall===1&&(same||q<.62));
 const roof=pitched?(look===4&&!canal?(q<.74?ROOF.tiles:q<.9?ROOF.black:ROOF.copper):wall===0?(t<.36?ROOF.tiles:t<.62?ROOF.black:t<.8?ROOF.copper:ROOF.grey):(t<.36?ROOF.tiles:ROOF.black)):inner?(q<.6?ROOF.plants:ROOF.gravel):wall===4?(q<.25?ROOF.plants:q<.6?ROOF.gravel:ROOF.felt):q<.16?ROOF.plants:q<.42?ROOF.gravel:ROOF.felt;
 let share=same?B(66):R(66);if(rise)while(share*29%1<.46)share=(share+.013)%1; // (a gabled house has its attic in the gable: no storey inside a steep roof)
 return {wall,roof,k,col:list[k],pitched,inner,floors,share,R,look};
}
// Packs the houses of a block: put(list, x, y, z, yaw, size x y z, colour, material, four more numbers) adds one thing to one of the lists that fillStatics picks from.
// house: the walls and the roof. roofs: the one or two things on a roof that even the weakest computers show. more: the rest of them. near: what hangs on the walls.
function dressBlock(b,put){
 let top=7,last=null;
 for(let n=0;n<b.blds.length;n++){
  const [x,z,w,d,h,paint,,,rise,ridge]=b.blds[n];if(paint<0)continue;
  const o=dress(b,n,last),{wall,roof,R}=o,s=houseSeed(wall,roof,o.share);last=o;o.steep=wall===0&&h>9&&o.pitched&&!rise&&(s%1)*29%1<.45;top=Math.max(top,h+4);
  put(rise?'plain':'house',x,0,z,0,w,h,d,o.col,1,s,o.pitched?.07:wall===4?.5:.45,0,o.pitched?(o.steep?.12:.38):wall===1&&!o.inner?.12:0);
  if(rise){ // a real roof, with the wall going on up into the gables
   const end=wall===WALL.brick||wall===WALL.church&&o.share*5%1<.5?WALL.brickGable:wall===WALL.wood?WALL.woodGable:WALL.gable,seed=houseSeed(end,roof,o.share),out=wall===WALL.wood?.32:0;top=Math.max(top,h+rise+2);
   if(ridge)put('gable',x-out,h-out*.6,z+d+out,Math.PI/2,d+2*out,rise+out*.6,w+2*out,o.col,1,seed);else put('gable',x-out,h-out*.6,z-out,0,w+2*out,rise+out*.6,d+2*out,o.col,1,seed);
   if(wall<2||o.look===7)if(R(70)<.75){const t=.2+.6*R(71),a=.62,q=wall===1?roofTone.clay:R(72)<.5?roofTone.clay:roofTone.chalk;put('roofs',ridge?x+w*.5-a*.5-.25:x+w*t,h+rise*.55,ridge?z+d*t:z+d*.5-a*.5-.25,0,a,rise*.45+.55,a,q,1,houseSeed(WALL.chimney,ROOF.chimney,R(73)));}
   if(wall<2)hangOn(b,o,x,z,w,d,h,s,put);continue;}
  // Room for things on the roof: spots that are free, away from the edge and from a tower that stands on it.
  const taken=o.inner?[[o.inner[0]-x-1,o.inner[1]-z-1,o.inner[2]+2,o.inner[3]+2]]:[];let tries=0;
  const spot=(sw,sd,edge=.9)=>{for(let k=0;k<9;k++){const a=edge+R(100+tries)*(w-sw-2*edge),c=edge+R(140+tries)*(d-sd-2*edge);tries++;
   if(a<edge-.01||c<edge-.01)return null;if(taken.some(t=>a<t[0]+t[2]&&a+sw>t[0]&&c<t[1]+t[3]&&c+sd>t[1]))continue;taken.push([a-.35,c-.35,sw+.7,sd+.7]);return [x+a,z+c];}return null;};
  const thing=(list,at,sw,sh,sd,col,wk,rk,y=0,tilt=0)=>at&&put(list,at[0],h+y,at[1],0,sw,sh,sd,col,1,houseSeed(wk,rk,R(180+tries++)),0,tilt,0);
  if(o.pitched){
   const long=w>=d,L=Math.max(w,d),mid=Math.min(w,d)/2,stone=wall===1||R(70)<.4?roofTone.clay:roofTone.chalk,count=L<7?1:L<12?2:3;
   for(let k=0;k<count;k++){const t=L*((k+.5)/count+(R(71+k)-.5)*.16)-.5,off=mid-.32+(R(75+k)-.5)*1.1,a=.85+.6*R(78+k); // chimneys along the ridge
    thing(k?'more':'roofs',long?[x+t,z+off]:[x+off,z+t],long?a:.64,1+.14*R(81+k),long?.64:a,stone,WALL.chimney,ROOF.chimney);taken.push(long?[t-.4,off-.4,a+.8,1.5]:[off-.4,t-.4,1.5,a+.8]);}
   const up=spot(.95,.95,1.6);thing('more',up,.95,.3,.95,roofTone.dark,WALL.metal,ROOF.skylight);
   if(R(84)<.6){const v=spot(1.9,1.2,1.4);v&&put('vent',v[0]+.95,h,v[1]+.6,0,.9,.9,.9,WHITE);}
   if(R(85)<.55){const m=spot(.5,.5,1.8);m&&put('mast',m[0],h,m[1],R(86)*tau,1,.8+.35*R(87),1,WHITE);}
  }else{
   const area=w*d-(o.inner?o.inner[2]*o.inner[3]:0),wide=2+1.4*R(70),grey=R(71)<.5?roofTone.pale:roofTone.metal;
   const row=area>200&&spot(7.6,2.7,1.4),big=row||spot(wide,1.35);thing('roofs',big,wide,.95+.17*R(72),1.35,grey,WALL.machine,ROOF.machine);
   if(row){for(const k of [1,2])thing('more',[row[0]+k*2.55,row[1]],2.1,.95,1.35,grey,WALL.machine,ROOF.machine);thing('more',[row[0]+.3,row[1]+1.95],7,.46,.5,roofTone.metal,WALL.metal,ROOF.metal,.18);} // a row of machines with their duct
   else if(big&&area>90){const len=Math.min(5.5,(d-3)*.5),duct=spot(.46,len);thing('more',duct,.46,.42,len,roofTone.metal,WALL.metal,ROOF.metal,.16);const two=spot(1.1,1.1);thing('roofs',two,1.1,.85,1.1,grey,WALL.machine,ROOF.machine);}
   if(R(73)<.42&&area>95&&roof!==ROOF.plants){ // solar panels, all tilted the same way
    const rows=area>250?4:2,long=1.03*Math.floor((Math.min(w,o.inner?w:99)-3)*(o.inner?1:.62)/1.03);
    for(let k=0;k<rows;k++){const at=spot(long,1.7);if(at)thing('more',[at[0],at[1]+.05],long,.05,1.66,roofTone.lead,WALL.metal,ROOF.solar,.14,-.24);}}
   else if(R(74)<.5&&area>70){const deck=Math.min(5.4,w-2.2),deep=Math.min(4,d-2.2),at=spot(deck,deep); // a terrace
    if(at){thing('roofs',at,deck,.14,deep,roofTone.deck,WALL.boards,ROOF.boards);put('cafe',at[0]+deck/2,h+.14,at[1]+deep/2,R(75)<.5?0:Math.PI,deck/5.4,1,deep/4,WHITE);}}
   if(area>200){const at=spot(8.2,1.7,1.4);if(at)for(let k=0;k<4;k++)thing('more',[at[0]+k*2.35,at[1]],1.15,.32,1.7,roofTone.pale,WALL.metal,ROOF.skylight);} // skylights over a stairwell stand in line
   else for(let k=0;k<2;k++)thing('more',spot(1.15,1.7),1.15,.32,1.7,roofTone.pale,WALL.metal,ROOF.skylight);
   for(let k=0,c=area>150?2:1;k<c;k++){const v=spot(2.1,1.4);v&&put('vent',v[0]+1.05,h,v[1]+.7,R(88+k)<.5?0:Math.PI,1,1,1,WHITE);}
   if(R(76)<.5){const m=spot(.6,.6);m&&put('mast',m[0],h,m[1],R(77)*tau,1,1,1,WHITE);}
  }
  if(wall<5)hangOn(b,o,x,z,w,d,h,s,put);
 }
 return top;
}
// How far off, in blocks, each level shows a house with its edges (further away it is a plain box, and looks the same), the few things on a roof,
// the rest of them, and what hangs on the walls.
const houseReach=[{edges:99,roofs:6.6,more:4.1,near:3.1},{edges:2.1,roofs:2.6,more:0,near:0},{edges:1.6,roofs:1.6,more:0,near:0}];
function dressed(g,shadows){ // called for every block in the picture, nearest first, and again for the shadow map (fillStatics in render.js)
 const reach=houseReach[gfx],d=g.d;
 appendInst(d<reach.edges&&!(shadows&&gfx)?M.house:M.cube,g.house); // the coarser shadow maps would make teeth of the low walls: there roof() draws their shade
 appendInst(M.cube,g.plain);appendInst(M.gable,g.gable);appendInst(M.cube,g.cube);
 if(d<reach.roofs)appendInst(M.cube,g.roofs);
 if(d<reach.more){appendInst(M.cube,g.more);appendInst(M.vent,g.vent);appendInst(M.mast,g.mast);appendInst(M.cafe,g.cafe);}
 if(d<reach.near){appendInst(M.cube,g.near);appendInst(M.balcony,g.balcony);}
}
// What hangs on the walls of the nearest houses: drainpipes, balconies, bay windows and awnings, in the same bays as facade() counts out.
function hangOn(b,o,x,z,w,d,h,s,put){
 const {wall,R}=o,share=s%1,part=(v,n)=>Math.floor(v*n),cx=b.i*42+21,cz=b.j*42+21;
 // The four walls: which way they look, the corner they are counted from, how long they are, which way that is, and whether they look at a street.
 const sides=[[0,x,z+d,w,1,0,z+d>cz+3],[Math.PI/2,x+w,z,d,0,1,x+w>cx+3],[Math.PI,x,z,w,1,0,z<cz-3],[-Math.PI/2,x,z,d,0,1,x<cx-3]];
 // Something sx wide with its middle u metres along wall q. A box is counted from its corner, the other models from their middle.
 const on=(q,list,box,u,y,sx,sy,sz,col,mat=0,a0=0,a2=0)=>{const c=Math.cos(q[0]),n=Math.sin(q[0]),k=box?sx/2:0;put(list,q[1]+q[4]*u-c*k,y,q[2]+q[5]*u+n*k,q[0],sx,sy,sz,col,mat,a0,0,a2,0);};
 if(wall===0||wall===1||wall===3)for(const k of [0,2])if(R(90+k)<.8)put('near',x+(k?.3:w-.42),0,k?z-.13:z+d+.02,0,.11,h-(o.pitched?.3:.1),.11,wall===3?roofTone.lead:roofTone.dark);
 for(const q of sides){const L=q[3],old=wall<2,bay0=2.35+share*7%1*.8,cnt=old?Math.max(1,Math.floor((L-1)/bay0)):Math.max(1,Math.floor(L/3.4+.35)),bay=old?bay0:L/cnt,m=old?(L-cnt*bay)/2:0,mid=c=>m+(c+.5)*bay,no=sides.indexOf(q)*7;
  if(wall===2&&o.floors>2&&(q[4]===1)===(share*32%1<.5)){const front=roofTone.front[part(share*7%1,5)];
   for(let c=0;c<cnt;c++)if((c+part(share,8))%2===0&&(cnt<3||c!==Math.floor(cnt/2)))for(let f=1;f<o.floors;f++)on(q,'balcony',0,mid(c),f*3.1-.05,Math.min(2.9,bay-.5),1,1,front);}
  if(!q[6])continue;
  if(wall===1&&o.floors>3&&share*17%1<.45){const front=roofTone.front[part(share*7%1,5)];
   for(let c=cnt>3?1:0;c<cnt;c+=3)for(let f=1;f<o.floors;f++)on(q,'balcony',0,mid(c),f*3.1-.05,Math.min(2.2,bay-.2),1,.9,front);}
  if(wall===0&&o.floors>3&&o.look!==4){const up=o.floors-2;
   if(share*23%1<.5&&cnt>2)for(const c of cnt>5?[1,cnt-2]:[1])on(q,'near',1,mid(c),3.1,2.1,3.1*up-.35,.55,o.col,1,houseSeed(WALL.plaster,ROOF.hung,share)); // bay windows
   else if(cnt>1)for(let f=2;f<=up;f++)on(q,'balcony',0,mid(cnt>>1),f*3.1+.3,1.75,.92,.6,roofTone.dark);}
  if(wall<3&&share*13%1<.72)for(let c=0;c+1<cnt;c+=2)if(R(110+no+c)<.42)on(q,'near',1,mid(c)+bay/2,2.62,bay*2-.5,.05,.95,roofTone.awn[part(R(200+no+c),6)],1,houseSeed(WALL.cloth,ROOF.cloth,R(240+no+c)),.5);
 }
}
// ---- The models.
// A house: walls, a cornice that can stick out, a low wall round the roof and the roof inside it. The corners are moved by the vertex shader (part below zero, see VS),
// so that the low wall is as thick on a big house as on a small one: -1 the inner edge of its top, -2 the edge of the roof, -3 the outer edge of the top,
// -4 the lower edge of the cornice, -5 where the wall meets it.
function houseMesh(){
 const m=new Mesh(),C=[[0,0],[1,0],[1,1],[0,1]],N=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],up=[0,1,0];
 const ring=(y0,p0,p1,nrm)=>{for(let i=0;i<4;i++){const a=C[i],b=C[(i+1)%4],q=[[b[0],y0,b[1],p0],[a[0],y0,a[1],p0],[a[0],1,a[1],p1],[b[0],1,b[1],p1]];for(const t of [0,1,2,0,2,3])m.v(q[t],nrm(i),WHITE,1,q[t][3]);}};
 ring(0,0,-5,i=>N[i]);ring(1,-5,-4,()=>[0,-1,0]);ring(1,-4,-3,i=>N[i]);ring(1,-3,-1,()=>up);ring(1,-1,-2,i=>N[i].map(v=>-v));
 for(const t of [3,2,1,3,1,0])m.v([C[t][0],1,C[t][1]],up,WHITE,1,-2);
 return m.build();
}
// The roof of a canal house: two slopes, and the ends in the colour of the house.
function gableMesh(){
 const m=new Mesh(),P=[[0,0,0],[1,0,0],[1,1,.5],[0,1,.5],[1,0,1],[0,0,1]],face=(list,n)=>{for(const k of list)m.v(P[k],n,WHITE,1);};
 face([1,0,3,1,3,2],[0,.72,-.694]);face([5,4,2,5,2,3],[0,.72,.694]);face([4,1,2],[1,0,0]);face([0,5,3],[-1,0,0]);return m.build();
}
// A box of one metre each way without a bottom, which nobody sees.
function boxMesh(){
 const m=new Mesh(),b=[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],u=b.map(p=>[p[0],1,p[2]]);for(let i=0;i<4;i++){const j=(i+1)%4;m.quad(b[j],b[i],u[i],u[j],WHITE,1);}
 m.quad(u[3],u[2],u[1],u[0],WHITE,1);return m.build();
}
// Vents: a mushroom, two pipes with caps, and a square cowl.
function ventMesh(){
 const m=new Mesh(),zinc=[.3,.305,.31],dark=[.045,.047,.05],pale=[.42,.42,.4];
 m.tube(-.62,0,.52,.18,.15,.15,zinc,0,0,0,8,false).tube(-.62,.46,.6,.18,.33,.3,zinc,0,0,0,8,false).tube(-.62,.6,.74,.18,.3,.06,zinc,0,0,0,8);
 m.tube(.12,0,.78,-.32,.06,.06,dark,0,0,0,6).tube(.12,.84,.92,-.32,.12,.02,dark,0,0,0,6);m.tube(.4,0,.55,-.42,.045,.045,pale,0,0,0,6);
 m.box(.45,0,.02,.97,.62,.54,pale).box(.38,.62,-.05,1.04,.7,.61,zinc);return m.build();
}
// An aerial and a dish.
function mastMesh(){
 const m=new Mesh(),steel=[.2,.205,.21],white=[.5,.5,.48];m.beam([0,0,0],[0,3.3,0],.028,steel).beam([-.55,2.95,0],[.75,2.95,0],.014,steel);
 for(let k=0;k<6;k++){const l=.42-.045*k;m.beam([-.5+.22*k,2.95,-l],[-.5+.22*k,2.95,l],.011,steel);}
 m.ball(.2,.95,.14,.3,.3,.07,white,0,0,0,8,4).beam([0,.95,0],[.2,.95,.1],.025,steel);return m.build();
}
// A roof terrace of 5.4 x 4 m: a railing round three sides, a table with chairs, plants in boxes and a folded parasol.
function cafeMesh(){
 const m=new Mesh(),steel=[.05,.052,.055],wood=[.2,.13,.075],leafy=[.045,.085,.025],pot=[.12,.115,.11],cloth=[.55,.5,.4],X=2.6,Z=1.9;
 for(const [a,b] of [[[-X,-Z],[X,-Z]],[[-X,-Z],[-X,Z]],[[X,-Z],[X,Z]]]){for(const y of [.98,.52])m.beam([a[0],y,a[1]],[b[0],y,b[1]],y>.6?.028:.014,steel);
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),c=Math.round(len/1.3);for(let k=0;k<=c;k++){const t=k/c;m.beam([mix(a[0],b[0],t),0,mix(a[1],b[1],t)],[mix(a[0],b[0],t),.98,mix(a[1],b[1],t)],.02,steel);}}
 m.box(-.75,.7,-.42,.75,.75,.42,wood).box(-.06,0,-.06,.06,.7,.06,steel).box(-.4,0,-.25,.4,.04,.25,steel);
 for(const [cx,cz,s] of [[-.45,-.85,-1],[.45,-.85,-1],[-.45,.85,1],[.45,.85,1]])m.box(cx-.22,.4,cz-.22,cx+.22,.45,cz+.22,wood).box(cx-.22,.45,cz+s*.2-.02,cx+.22,.88,cz+s*.2+.02,wood).box(cx-.18,0,cz-.18,cx+.18,.4,cz+.18,steel,0,0,0,.6);
 for(const [cx,cz,l] of [[-1.75,1.6,.7],[1.9,-1.45,.55]]){m.box(cx-l,0,cz-.2,cx+l,.42,cz+.2,pot);for(let k=0;k<3;k++)m.ball(cx+(k-1)*l*.62,.56,cz,.3,.27,.24,leafy.map(v=>v*(.8+.25*k)),0,0,0,6,3);}
 m.tube(1.55,0,1.1,.9,.03,.03,steel,0,0,0,5,false).tube(1.55,1.0,2.15,.9,.11,.03,cloth,0,0,0,6);return m.build();
}
// A balcony, one metre wide (stretched to fit): a slab, a front and two sides of painted sheet, and a rail.
function balconyMesh(){
 const m=new Mesh(),slab=[.33,.325,.31],rail=[.1,.1,.105],D=.8;
 m.box(-.5,0,0,.5,.13,D,slab);m.box(-.5,.18,D-.04,.5,1.06,D,WHITE,1).box(-.5,.18,0,-.485,1.06,D-.04,WHITE,1).box(.485,.18,0,.5,1.06,D-.04,WHITE,1);
 m.box(-.505,1.06,D-.05,.505,1.1,D+.01,rail);return m.build();
}
