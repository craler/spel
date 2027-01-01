'use strict';
// ---- Market day on Mårtenstorget. Most of the cars are gone, and in their place stand four rows of stalls with striped roofs: fruit, strawberries, cheese, fish on ice, flowers, eggs, old books …, a cart
// that sells falafel, somebody with far too many balloons, and vans behind it all. Between the rows there is just room for a pigeon.
// What stands still is one model (workshop.still). The roofs and the heaps of goods are instances: a roof gives way when something lands on it, and a heap gets lower when something is knocked off it.
// What flies off (oranges, eggs, a cheese that rolls away, fish) is in the list `loose`, and where each piece is follows from how long ago it left, so that nothing has to be moved step by step and the
// replay shows the same thing again.
const lundTorg=(()=>{
 // The frame of the market: a runs along the rows (nearly east), b across them (nearly north).
 const TILT=.03,S0=Math.sin(TILT),C0=Math.cos(TILT),MX=137,MZ=-375,place=(a,b)=>[MX+a*C0+b*S0,MZ-a*S0+b*C0],alongOf=(x,z)=>(x-MX)*C0-(z-MZ)*S0,acrossOf=(x,z)=>(x-MX)*S0+(z-MZ)*C0;
 const onSquare=(x,z)=>x>108&&x<189&&z>-399.5&&z<-352&&(x<172||z>-352-0||x<189);
 workshop.clear(onSquare,['parked','things','lamps','benches']);workshop.clear((x,z)=>x>98&&x<=108&&z>-380&&z<-368,['parked']); // (and behind the van at the western end, which has its doors open)
 for(const c of lundLife.values()){c.stalls=c.stalls.filter(q=>!(q[0]>98&&q[0]<226&&q[1]>-406&&q[1]<-325));c.folk=c.folk.filter(f=>!(/^TORG/.test(f.label)&&f.x>98&&f.x<226&&f.z>-406&&f.z<-325));}
 // ---- What is sold. cry: what is called out over the square, then: what is said once a pigeon has had its say, name: what the ticket says, cloth: the roof, goods: the colours of the heaps.
 const kinds={
  jord:{name:'JORDGUBBSSTÅNDET',cry:'FÄRSKA JORDGUBBAR!',then:'INTE NU LÄNGRE!',cloth:'#b5231f',skirt:'#e6dcc6',heaps:['#b3141a','#b3141a','#a80f18','#c01f1c','#b3141a']},
  frukt:{name:'FRUKTSTÅNDET',cry:'TRE FÖR TVÅ!',then:'OKEJ, FYRA FÖR TVÅ!',cloth:'#cf6a14',skirt:'#3f6b34',heaps:['#d9700f','#8fae22','#d8b41c','#b3221c','#d9700f','#6b2140','#c8941a']},
  gront:{name:'GRÖNSAKSSTÅNDET',cry:'NYSKÖRDAT!',then:'SKÖLJ FÖRST!',cloth:'#2f7a3c',skirt:'#d9ceb0',heaps:['#b8231a','#3f7a28','#cf6212','#86a548','#4b1f4a','#c9a227','#8a6a42','#5f8f3a']},
  agg:{name:'ÄGGSTÅNDET',cry:'ÄGG FRÅN GLADA HÖNS!',then:'NU ÄR DE GLADARE ÄN JAG!',cloth:'#3f87a8',skirt:'#e6dcc6',heaps:['#e8dfcc','#c08a5a','#e8dfcc','#c99a6e']},
  ost:{name:'OSTSTÅNDET',cry:'LAGRAD OST!',then:'STOPPA OSTEN!',cloth:'#d0a012',skirt:'#7c2a22'},
  fisk:{name:'FISKSTÅNDET',cry:'FISKEN ÄR HELT FÄRSK!',then:'DEN LEVER!',cloth:'#1f5a9a',skirt:'#d8dee0'},
  brod:{name:'SPETTEKAKORNA',cry:'SPETTEKAKA!',then:'DET DÄR ÄR INTE GLASYR!',cloth:'#7a2a3a',skirt:'#e0c890'},
  blom:{name:'BLOMSTÅNDET',cry:'TULPANER!',then:'BEHÖVER INGEN GÖDSEL!',cloth:'#b8447a',skirt:'#4a6b3c'},
  plant:{name:'PLANTSTÅNDET',cry:'EKOLOGISKT!',then:'NATURGÖDSLAT!',cloth:'#20584a',skirt:'#b98a5a'},
  bok:{name:'BOKSTÅNDET',cry:'ALLT FÖR EN TIA!',then:'NU ÄR DEN SIGNERAD!',cloth:'#4a3f86',skirt:'#caa56a'},
  vagn:{name:'FALAFELVAGNEN',cry:'FALAFEL!',then:'VIT SÅS INGÅR!'},
  ballong:{name:'BALLONGFÖRSÄLJAREN',cry:'BALLONGER!',then:'HEJ DÅ, BALLONGER!'}};
 const allKinds=Object.keys(kinds).length;
 const stalls=[];
 for(const [b,back,row] of [[-14.5,0,[[-24,'jord'],[-16.6,'ost'],[-9.2,'blom'],[-1.8,'gront'],[5.6,'brod'],[13,'bok']]],[-2.7,1,[[-20.3,'frukt'],[-12.9,'fisk'],[-5.5,'plant'],[1.9,'gront'],[9.3,'agg']]],
  [3.2,0,[[-24,'blom'],[-16.6,'frukt'],[-9.2,'ost'],[-1.8,'jord'],[5.6,'fisk'],[13,'gront']]],[15,1,[[-16.6,'brod'],[-9.2,'frukt'],[-1.8,'bok']]]])for(const [a,kind] of row){
  const n=stalls.length,R=k=>hash(n,k,61),[x,z]=place(a+.5*(R(1)-.5),b+.35*(R(2)-.5)),yaw=TILT+(back?Math.PI:0)+.07*(R(3)-.5),K=kinds[kind],w=n%2?1:.9;
  stalls.push({n,kind,K,x,z,yaw,s:Math.sin(yaw),c:Math.cos(yaw),b,face:back?-1:1,cloth:rgb(K.cloth).map(v=>v*w),heaps:[],mess:[],hitAt:-99,kick:0,windAt:-99,cryAt:-99});}
 const worldOf=(o,u,v)=>[o.x+u*o.c+v*o.s,o.z-u*o.s+v*o.c],uOf=(o,x,z)=>(x-o.x)*o.c-(z-o.z)*o.s,vOf=(o,x,z)=>(x-o.x)*o.s+(z-o.z)*o.c;
 const [cx,cz]=place(27.5,-8.7),cart={kind:'vagn',K:kinds.vagn,x:cx,z:cz,yaw:TILT-Math.PI/2,s:Math.sin(TILT-Math.PI/2),c:Math.cos(TILT-Math.PI/2),mess:[],hitAt:-99,kick:0},[bx,bz]=place(9.5,11.6),bunch={kind:'ballong',K:kinds.ballong,x:bx,z:bz,yaw:TILT+Math.PI,list:[]};
 const vans=[[-28.5,.4,TILT+Math.PI/2+.05,'#e4e2da','#2f7a3c'],[21.5,.6,TILT-Math.PI/2-.04,'#d9d2bd','#b5231f'],[6.5,15.4,TILT+Math.PI/2,'#5d8aa0','#e6dcc6']].map(([a,b,yaw,col,stripe])=>{const [x,z]=place(a,b);return {x,z,yaw,s:Math.sin(yaw),c:Math.cos(yaw),col:rgb(col),stripe:rgb(stripe)};});
 // The shape of a roof from the back to the front: [how far forwards, how high over its eaves]. The cloth hangs a little between the poles.
 const EAVES=2.34,roofLine=[[-1.35,.05],[-.75,.29],[-.12,.64],[.62,.27],[1.42,0]],WIDE=2.08,roofAt=v=>{for(let k=1;k<5;k++)if(v<=roofLine[k][0]){const [a,p]=roofLine[k-1],[b,q]=roofLine[k];return EAVES+mix(p,q,clamp((v-a)/(b-a),0,1));}return EAVES;};
 const shelf=v=>v<1.12?.9:v<1.74?.66:.4; // how high the counter is, and the two steps in front of it
 // ---- What stands still.
 const planks=rgb('#8a6a44'),pale=rgb('#a98a5c'),pole=rgb('#c9c6bc'),dark=rgb('#22201d'),ice=rgb('#c3d6de'),zinc=rgb('#8f979b'),clay=rgb('#a4532f'),leaf=['#3f7030','#55853a','#2f5c2c','#6b9440'].map(rgb),card=rgb('#ece5cf'),cheese=['#d9a52c','#e0bb55','#b5231f','#d99a3a'].map(rgb),spines=['#7c2233','#1f3f6a','#2f6b46','#c9b27a','#a9552c','#3a3230','#b5862b','#5f3a6a','#d8d0bc','#2d6f78'].map(rgb),crust=['#a8682f','#8a4f22','#c08a48'].map(rgb),scale=['#8b9aa4','#6f828e','#b9c2c6','#c9785e'].map(rgb),petal=['#c22a4a','#d9a51c','#d8d2c4','#a83a8a','#d2641c','#7a4aa8','#d66a92'].map(rgb);
 // A model put together round 0,0 is turned and set down where it is to stand.
 function put(m,part,o){const D=part.d,{x,z,s,c}=o;for(let k=0;k<D.length;k+=STRIDE)m.d.push(D[k]*c+D[k+2]*s+x,D[k+1],D[k+2]*c-D[k]*s+z,D[k+3]*c+D[k+5]*s,D[k+4],D[k+5]*c-D[k+3]*s,...D.slice(k+6,k+STRIDE));}
 // A box without what nobody sees: its top, the side towards those who buy, and its ends (ends 0: not those either).
 const slab=(m,x0,y0,z0,x1,y1,z1,col,ends=1,t=0)=>{m.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],col,t).quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],col,t);if(ends)m.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],col,t).quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],col,t);return m;};
 const crateAt0=(m,x,y,z,q,col=pale)=>{ // an open crate, .66 by .52
  const l=x-.33,r=x+.33,b=z-.26,f=z+.26,h=y+.19;if(q>1){slab(m,l,y,b,r,y+.15,f,col,0);return;}
  m.quad([l,y+.07,f],[r,y+.07,f],[r,y+.07,b],[l,y+.07,b],dark).quad([l,y,b],[l,y,f],[l,h,f],[l,h,b],col).quad([r,y,f],[r,y,b],[r,h,b],[r,h,f],col);if(!q)m.quad([r,h-.08,b],[l,h-.08,b],[l,h,b],[r,h,b],col);
  if(q)m.quad([l,y,f],[r,y,f],[r,h,f],[l,h,f],col);else for(const k of [0,1])m.quad([l,y+k*.1,f],[r,y+k*.1,f],[r,y+.085+k*.1,f],[l,y+.085+k*.1,f],col);};
 const fishAt=(m,x,y,z,yaw,l,col,t=0,half=false)=>{ // its nose towards +z before it is turned
  const s=Math.sin(yaw),c=Math.cos(yaw),P=(u,h,v)=>[x+(u*c+v*s)*l,y+h*l,z+(v*c-u*s)*l],belly=col.map(v=>Math.min(1,v*1.7)),rows=[[-.36,.03,.05],[-.12,.1,.09],[.16,.13,.1],[.4,.07,.06]],tip=P(0,.01,.52);
  for(let k=0;k<3;k++){const [a,w,h]=rows[k],[b,W,H]=rows[k+1];for(const e of [-1,1]){m.quad(P(0,h,a),P(e*w,0,a),P(e*W,0,b),P(0,H,b),col,t);if(!half)m.quad(P(0,-h,a),P(e*w,0,a),P(e*W,0,b),P(0,-H,b),belly,t);}}
  for(const e of [-1,1]){m.tri(P(0,.06,.4),P(e*.07,0,.4),tip,col,t);if(!half)m.tri(P(0,-.06,.4),P(e*.07,0,.4),tip,belly,t);}m.tri(P(0,0,-.3),P(0,.13,-.54),P(0,-.11,-.54),col.map(v=>v*.7),t);return m;};
 const wheelAt=(m,x,y,z,r,h,col,n)=>{const p=col.map(v=>v*.8);m.tube(x,y,y+h,z,r,r,p,0,0,0,n,false);for(let i=0;i<n;i++){const a=i*tau/n,b=(i+1)*tau/n,cut=i===1;if(cut)continue;m.tri([x,y+h,z],[x+Math.cos(b)*r,y+h,z+Math.sin(b)*r],[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r],col);}};
 const cakeAt=(m,x,y,z,h,n,N=6)=>{const gold=rgb('#d8b45c'),white=rgb('#efe3c0'),r=t=>.2-.13*t;for(let k=0;k<N;k++)m.tube(x,y+h*k/N,y+h*(k+1)/N,z,r(k/N)*1.18,r((k+1)/N)*.8,k%2?white:gold,0,0,0,n,false);};
 // Something round that lies there: only the half that shows. rings 2: an orange, 1: what it looks like from far away.
 const orb=(m,x,y,z,r,n,c,rings=2,turn=0,t=1,wide=1,deep=1,tall=1)=>{const P=(i,k)=>{const a=turn+i*tau/n,e=k?.75:-.1,w=Math.cos(e),d=[Math.cos(a)*w,Math.sin(e),Math.sin(a)*w];return [[x+d[0]*r*wide,y+d[1]*r*tall,z+d[2]*r*deep],d];},top=[[x,y+r*tall*(rings>1?1:.74),z],[0,1,0]];
  for(let i=0;i<n;i++){const A=P(i,0),B=P(i+1,0);if(rings>1){const C=P(i,1),D=P(i+1,1);for(const v of [A,C,B,B,C,D,C,top,D])m.v(v[0],v[1],c,t);}else for(const v of [A,top,B])m.v(v[0],v[1],c,t);}};
 // One stall as it stands on the ground. Where heaps of goods are to lie on it is noted in o.heaps the first time.
 function stall(o,q){
  const m=new Mesh(),{kind,K,n}=o,R=k=>hash(n,k,67),skirt=rgb(K.skirt),first=!o.heaps.length,heap=(x,y,z,col,k=1,h=1)=>{if(first)o.heaps.push({x,y,z,w:k,h,col,was:1,now:1,t:-99,yaw:R(x*31+z*7)*6});};
  m.as(PAINT);for(const x of [-1.93,1.93])for(const z of [-1.2,1.26])bar(m,[x,0,z],[x,EAVES+.05,z],q?.04:.034,pole);
  if(!q)for(const z of [-1.2,1.26])bar(m,[-1.93,EAVES,z],[1.93,EAVES,z],.028,pole);
  m.as(PLANKS);slab(m,-1.85,.83,.05,1.85,.9,1.12,planks,q<2);slab(m,-1.83,.6,1.12,1.83,.66,1.74,planks,q<2);slab(m,-1.83,.34,1.74,1.83,.4,2.36,planks,q<2);
  m.as(CLOTH).quad([-1.8,.03,2.33],[1.8,.03,2.33],[1.8,.34,2.33],[-1.8,.34,2.33],skirt);if(q<2)m.quad([1.8,.03,.1],[-1.8,.03,.1],[-1.8,.83,.1],[1.8,.83,.1],skirt.map(v=>v*.8));
  for(const s of [-1,1])for(const [a,b,h] of q>1?[[.1,1.12,.83],[1.12,2.33,.5]]:[[.1,1.12,.83],[1.12,1.74,.6],[1.74,2.33,.34]])s>0?m.quad([1.8,.03,b],[1.8,.03,a],[1.8,h,a],[1.8,h,b],skirt):m.quad([-1.8,.03,a],[-1.8,.03,b],[-1.8,h,b],[-1.8,h,a],skirt);
  m.as(PLANKS);
  const rows=(back,front=back)=>q>1?[[2.05,front],[1.43,front]]:[[2.05,front],[1.43,front],[.6,back]];
  const tag=(x,y,z)=>{if(q)return;m.as(PAINT).tri([x-.006,y,z],[x+.006,y,z],[x,y+.3,z],dark).quad([x-.09,y+.24,z+.01],[x+.09,y+.24,z+.01],[x+.09,y+.38,z-.02],[x-.09,y+.38,z-.02],card).quad([x-.055,y+.29,z+.008],[x+.055,y+.29,z+.008],[x+.055,y+.325,z+.002],[x-.055,y+.325,z+.002],n%2?rgb('#a5131f'):dark).as(PLANKS);};
  if(K.heaps){const deep=kind==='agg'?rgb('#8d8a80'):n%2?planks:pale;let k=n;for(const [z,row] of rows(5))for(let i=0;i<row;i++){const x=-1.44+i*.72,y=shelf(z);crateAt0(m,x,y,z,q,deep);heap(x,y+.1,z,rgb(K.heaps[k++%K.heaps.length]),1.04,.95+.25*R(k));if((i+n)%2===0)tag(x+.1,y+.1,z-.24);}}
  else if(kind==='blom'||kind==='plant'){
   const pots=kind==='plant';for(const [z,row] of rows(6))for(let i=0;i<row;i++){const x=-1.5+i*.6+.05*(R(i+z*9)-.5),y=shelf(z),k=i*7+Math.round(z*10),g=leaf[Math.floor(R(k)*4)];
    m.as(pots?CONCRETE:SHINY).tube(x,y,y+(pots?.2:.3),z,.12,.17,pots?clay:zinc,0,0,0,q>1?3:q?4:7,false).as(PAINT);
    if(!pots){berry(m,x,y+.27,z,.22,.18,q?4:6,g,0,k);heap(x,y+.36,z,petal[Math.floor(R(k+3)*7)],.66,1.25);}
    else if(k%3===0){m.tube(x,y+.2,y+.95+.3*R(k+1),z,.2,.01,g,0,0,0,q>1?3:q?5:7,false);if(!q)m.tube(x,y+.42,y+.8,z,.23,.1,g.map(v=>v*1.25),0,0,0,7,false);}
    else if(k%3===1){berry(m,x,y+.18,z,.27,.32,q?4:6,g,0,k);heap(x,y+.38,z,petal[Math.floor(R(k+5)*7)],.5,1);}
    else for(let j=0;j<(q>1?3:q?5:7);j++){const a=j*2.4+k,l=.26+.12*R(k+j);m.tri([x-.03*Math.sin(a),y+.2,z+.03*Math.cos(a)],[x+.03*Math.sin(a),y+.2,z-.03*Math.cos(a)],[x+Math.cos(a)*l,y+.36+.3*R(j+k),z+Math.sin(a)*l],g);}}
  }else if(kind==='ost'){
   m.as(PAINT);for(const [z,row] of rows(4))for(let i=0;i<row;i++){const x=-1.36+i*.9+.1*(R(i+z)-.5),y=shelf(z),k=i+Math.round(z*7)+n,col=cheese[k%4],r=.25+.09*R(k+9);wheelAt(m,x,y,z,r,.15,col,q>1?5:q?7:11);if(k%3===1)tag(x,y+.12,z);else if(q<2&&(z>1||!q))wheelAt(m,x+.03,y+.15,z-.02,r*.86,.14,cheese[(k*3+1)%4],q?6:10);}
  }else if(kind==='fisk'){
   m.as(SHINY);for(const [z,row] of rows(q?5:7,q>1?4:q?6:8)){const y=shelf(z),d=z<1?.4:.29;slab(m,-1.78,y,z-d,1.78,y+.09,z+d,ice,q<1);if(!q)for(let k=0;k<8;k++)berry(m,-1.6+k*.45,y+.08,z+(k%2-.5)*.3,.2,.07,4,rgb('#d4e2e8'),0,k);
    for(let i=0;i<row;i++){const x=-1.55+i*3.1/(row-1),k=i+Math.round(z*9)+n;if(k%5===4){if(!q)for(let j=0;j<3;j++)orb(m,x+.11*(j-1),y+.15,z+.08*(j%2),.075,5,rgb('#d8b41c'),2,j,0);}else if(q>1){const a=.1*(k%3-1);m.tri([x-.07,y+.12,z-.1],[x+.07,y+.12,z-.1],[x+a,y+.14,z+.27],scale[k%4]).tri([x-.07,y+.12,z-.1],[x+.07,y+.12,z-.1],[x-a,y+.12,z-.32],scale[k%4]);}else fishAt(m,x,y+.12,z,.25*(R(k)-.5)+(k%2?Math.PI:0),.62+.2*R(k+2),scale[k%4],0,true);}}
  }else if(kind==='brod'){
   m.as(PAINT);const cakes=q>1?4:5,loaves=q>1?4:q?6:9;for(let i=0;i<cakes;i++)cakeAt(m,-1.45+i*2.9/(cakes-1),.66,1.42,.72+.3*R(i),q>1?4:q?5:9,q>1?2:q?4:7);
   for(let i=0;i<loaves;i++){const x=-1.55+i*3.1/(loaves-1),k=crust[i%3];if(i%3===2)orb(m,x,.42,2.05,.1,q?5:7,k,q>1?1:2,0,0,1,2.7,1.2);else orb(m,x,.42,2.05+.12*(i%2-.5),.17,q?5:7,k,q>1?1:2,i,0,1,1.1,.85);}
   if(q<2)for(let i=0;i<7;i++)i%2?orb(m,-1.5+i*.5,.91,.6,.15,q?5:7,crust[i%3],2,0,0,1.35,1,.9):cakeAt(m,-1.5+i*.5,.9,.6,.55,q?4:6,q?3:5);
  }else if(kind==='bok'){
   for(const [z,row] of rows(5))for(let i=0;i<row;i++){const x=-1.44+i*.72,y=shelf(z);m.as(PLANKS);slab(m,x-.33,y,z-.24,x+.33,y+.12,z+.24,pale,q<1);m.as(PAINT);const N=q>1?3:q?4:8;for(let k=0;k<N;k++){const a=x-.3+k*.6/N,b=a+.6/N-.008,h=y+.2+.12*R(k+i*9+z),c=spines[Math.floor(R(k*5+i*17+z*3)*10)],t=.05*(R(k+i)-.5);
     m.quad([a,y+.1,z+.2],[b,y+.1,z+.2],[b+t,h,z+.18],[a+t,h,z+.18],c).quad([a+t,h,z+.18],[b+t,h,z+.18],[b+t,h,z-.2],[a+t,h,z-.2],k%3?rgb('#d6ccb0'):c);if(k===N-1&&!q)m.quad([b,y+.1,z+.2],[b,y+.1,z-.2],[b+t,h,z-.2],[b+t,h,z+.18],c);}}
  }
  // Behind it: more of the same, in crates on a pallet.
  m.as(PLANKS);const side=n%2?1:-1;if(q<2)slab(m,side*1.1-.75,.02,-2.5,side*1.1+.75,.12,-1.6,planks.map(v=>v*.8));
  for(let k=0;k<(q>1?2:3+n%3);k++)crateAt0(m,side*1.1-.34+.68*(k%2),.13+.2*(k>>1),-2.1+.04*(k>>1),q&&2,k%2?planks:pale);
  return m;
 }
 // The falafel cart: a trailer with a hatch, and on its roof what it sells, a good deal bigger than what one gets.
 function wagon(q){
  const m=new Mesh().as(PAINT),red=rgb('#a8322a'),cream=rgb('#e0d2ae'),n=[12,7,5][q],brown=rgb('#7a4a1e'),bread=rgb('#d3a562'),sauce=rgb('#eee8d8');
  m.box(-1.75,.42,-.95,1.75,1.12,.95,red).box(-1.75,1.12,-.95,1.75,2.4,-.1,cream).box(-1.75,1.12,-.1,-1.45,2.4,.95,cream).box(1.45,1.12,-.1,1.75,2.4,.95,cream).box(-1.45,2.1,-.1,1.45,2.4,.95,cream).box(-1.85,2.4,-1.05,1.85,2.5,1.05,red);
  m.box(-1.45,1.12,-.09,1.45,2.1,-.06,rgb('#3a2c22')).as(SHINY).box(-1.6,1.08,.7,1.6,1.15,1.4,zinc).as(PAINT);
  for(let k=0;k<8;k++){const a=-1.6+k*.4,c=k%2?red:cream;m.quad([a,2.36,.96],[a+.4,2.36,.96],[a+.4,2.2,2.1],[a,2.2,2.1],c);if(q<2)m.tri([a,2.2,2.1],[a+.4,2.2,2.1],[a+.2,2.05,2.12],c);}
  for(const s of [-1,1]){m.wheel(s*1.5,.3,-.1,.3,.2,s,dark,zinc,[12,7,5][q]);bar(m,[s*1.55,1.1,1.3],[s*1.55,2.25,2.0],.02,zinc);}bar(m,[-1.75,.5,0],[-2.7,.42,0],.05,dark);bar(m,[-2.55,0,0],[-2.55,.5,0],.04,dark);
  m.as(SHINY).tube(1.2,2.5,3.1,-.55,.1,.1,zinc,0,0,0,q?5:8,false).tube(1.2,3.14,3.24,-.55,.2,.03,zinc,0,0,0,q?5:8).as(PAINT);
  if(q<2){m.as(LAMP);for(let k=0;k<9;k++)m.box(-1.6+k*.4-.035,2.3,.97,-1.6+k*.4+.035,2.37,1.03,rgb('#ffd98a'));m.as(PAINT);for(let k=0;k<5;k++)m.tube(-1.2+k*.22,1.15,1.33,1.15,.03,.03,k%2?rgb('#b5231f'):rgb('#d8b41c'),0,0,0,5);}
  // Half a pita, 1.8 m across, with falafel, salad and sauce.
  const Y=2.5;for(const s of [-1,1]){const P=(a,r,w)=>[Math.cos(a)*r*1.0-.25,Y+.95-Math.sin(a)*r*.95,s*w];for(let i=0;i<n;i++){const a=i*Math.PI/n,b=(i+1)*Math.PI/n;m.quad(P(a,.55,.42),P(b,.55,.42),P(b,.98,.12),P(a,.98,.12),bread).tri(P(a,.55,.42),P(b,.55,.42),[-.25,Y+.95,s*.4],bread.map(v=>v*1.1));if(s>0)m.quad([P(a,.98,.12)[0],P(a,.98,.12)[1],-.12],[P(b,.98,.12)[0],P(b,.98,.12)[1],-.12],P(b,.98,.12),P(a,.98,.12),bread.map(v=>v*.8));}}
  for(const [x,y,z,r] of [[-.8,1.02,.02,.27],[-.25,1.12,-.06,.31],[.32,1.02,.04,.28]])orb(m,x,Y+y-.05,z,r*1.05,[9,6,5][q],brown,q>1?1:2,x,0,1,1,1.15);
  if(q<2)for(let k=0;k<(q?5:10);k++)berry(m,-1.05+k*(q?.4:.18),Y+.86,k%2?.24:-.24,.17,.2,q?4:5,k%3===2?rgb('#b8231a'):leaf[k%4],0,k);
  orb(m,-.25,Y+1.33,.06,.3,q?5:8,sauce,q>1?1:2,0,0,1,.8,.5);if(q<2)m.ball(.02,Y+1.2,.3,.09,.24,.06,sauce,0,0,0,q?4:6,3).ball(-.45,Y+1.1,.32,.07,.3,.06,sauce,0,0,0,q?4:6,3);return m;
 }
 function van(o,q){
  const m=new Mesh().as(PAINT),{col,stripe}=o,glass=rgb('#1c262c');
  m.loft([[-2.45,.42,2.3,.96,.88],[-2.4,.36,2.36,.98,.9],[.95,.36,2.36,.98,.9],[1.3,.36,2.26,.98,.88],[1.95,.36,1.3,.97,.86],[2.5,.36,1.12,.94,.78],[2.62,.42,.8,.88,.8]],col);
  m.as(SHINY).quad([-.8,2.2,1.36],[.8,2.2,1.36],[.82,1.36,1.94],[-.82,1.36,1.94],glass);for(const s of [-1,1]){m.quad([s*.945,1.36,.75],[s*.945,1.36,1.7],[s*.9,2.12,1.25],[s*.9,2.12,.75],glass);m.as(PAINT).box(s*.985-.01,.78,-2.3,s*.985+.01,1.02,1.9,stripe).box(s*.62-.14,.72,2.57,s*.62+.14,.92,2.62,rgb('#e8e2cc')).as(SHINY);for(const z of [-1.55,1.6])m.wheel(s*.88,.34,z,.34,.24,s,dark,zinc,[12,7,5][q]);}
  m.as(PAINT).box(-.8,.6,-2.48,.8,2.1,-2.42,rgb('#17171a')).box(-.98,.32,2.5,.98,.5,2.7,dark);for(const s of [-1,1])m.box(s*.9-.02,.55,-3.2,s*.9+.02,2.15,-2.44,col); // its back doors stand open
  m.as(PLANKS);if(q<2)for(let k=0;k<4;k++)crateAt0(m,-.36+.7*(k%2),.62+.2*(k>>1),-2.62,q&&2,k%2?planks:pale);for(let k=0;k<3;k++)crateAt0(m,.3*k-.3,.02+.2*k,-3.5,q&&2,pale);return m;
 }
 const models=[];
 function build(q){
  if(models[q])return;models[q]=workshop.still(m=>{for(const o of stalls)put(m,stall(o,q),o);put(m,wagon(q),cart);for(const o of vans)put(m,van(o,q),o);
   // Flags from roof to roof.
   if(q<2){const F=['#c22a22','#d9a51c','#2f7fa8','#2f7a3c','#d8d2c4'].map(rgb);m.as(CLOTH);for(let k=1;k<stalls.length;k++){const A=stalls[k-1],B=stalls[k];if(A.b!==B.b)continue;const l=A.x<B.x?[A,B]:[B,A],p=[l[0].x+2.0,l[0].z],r=[l[1].x-2.0,l[1].z],N=q?6:9,at=t=>[mix(p[0],r[0],t),EAVES+.66-.5*Math.sin(t*Math.PI),mix(p[1],r[1],t)];
     for(let i=0;i<N;i++){const a=at(i/N),b=at((i+1)/N),c=at((i+.5)/N);m.tri(a,b,[c[0],c[1]-.34,c[2]+.05*(i%2-.5)],F[(i+k)%5]);if(!q)m.quad(a,b,[b[0],b[1]+.02,b[2]],[a[0],a[1]+.02,a[2]],pole);}}}
  },{far:[330,230,160]});models[q].on=false;}
 build(gfx);if(gfx<2)build(gfx+1); // now rather than when the bird comes flying
 // ---- What can move: a roof, a heap of goods, and what comes off it.
 const roofMesh=q=>{const m=new Mesh().as(CLOTH),N=[10,8,6][q],W=2*WIDE/N,nor=roofLine.map((_,k)=>{const a=roofLine[Math.max(0,k-1)],b=roofLine[Math.min(4,k+1)],dv=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dv,dy);return [0,dv/l,-dy/l];}),L=q>1?[0,2,4]:[0,1,2,3,4],cream=rgb('#e3dac4');
  for(let i=0;i<N;i++){const x=-WIDE+i*W,X=x+W,t=i%2?0:1,c=t?WHITE:cream,h=c.map(v=>v*.86);
   for(let k=1;k<L.length;k++){const [a,p]=roofLine[L[k-1]],[b,r]=roofLine[L[k]],na=nor[L[k-1]],nb=nor[L[k]];for(const [px,pv,py,n] of [[x,a,p,na],[x,b,r,nb],[X,b,r,nb],[x,a,p,na],[X,b,r,nb],[X,a,p,na]])m.v([px,py,pv],n,c,t);}
   for(const [v,y,s] of [[1.42,0,1],[-1.35,.05,-1]]){m.quad([x,y,v],[X,y,v],[X,y-.17,v+s*.03],[x,y-.17,v+s*.03],h,t);if(q<1||q<2&&s>0)m.tri([x,y-.17,v+s*.03],[X,y-.17,v+s*.03],[(x+X)/2,y-.27,v+s*.03],h,t);}}
  for(const x of [-WIDE,WIDE])for(let k=1;k<5;k++)if(q<2)m.tri([x,.0,0],[x,roofLine[k-1][1],roofLine[k-1][0]],[x,roofLine[k][1],roofLine[k][0]],cream.map(v=>v*.8));return m;};
 const heapMesh=q=>{const m=new Mesh().as(PAINT),N=q>1?3:q?6-(q===1):9;for(let k=0;k<N;k++){const w=.72+.36*hash(k,3,9),c=[w,w,w];
   if(q>1)orb(m,-.19+.19*k,.0,.04*(k%2-.5),.19,4,c,1,k);else if(q)orb(m,-.2+.2*(k%3)+(k>2?.1-.1*(q<1):0),.02+.02*hash(k,1,9)+(q<1&&k===4?.06:0),k<3?-.1:.11,.145-.01*(q<1),q<1?5:4,c,1,k);
   else{const up=k>6;orb(m,up?-.1+.19*(k-7):-.23+.155*(k%4)+(k>3?.075:0),up?.13:.02+.03*hash(k,1,9),up?.01:k<4?-.11:.11,.108,5,c,2,k);}}return m;};
 const roofs=[0,1,2].map(q=>workshop.moving(roofMesh(q))),heaps=[0,1,2,.5].map(q=>workshop.moving(heapMesh(q),{shadow:false})),small={shadow:false};
 const ballMesh=workshop.moving(new Mesh().as(SHINY).ball(0,0,0,1,1,1,WHITE,1,0,0,7,5),small),wheelMesh=workshop.moving((()=>{const m=new Mesh().as(PAINT),n=14,y=cheese[1],r=cheese[0],P=(i,x,q)=>[x,Math.sin(i*tau/n)*q,Math.cos(i*tau/n)*q];for(let i=0;i<n;i++){m.quad(P(i,-1,1),P(i,1,1),P(i+1,1,1),P(i+1,-1,1),r);for(const s of [-1,1])m.tri([s,0,0],P(i,s,1),P(i+1,s,1),i%7===2?rgb('#8f5a14'):y);}return m;})()),fishMesh=workshop.moving(fishAt(new Mesh().as(SHINY),0,0,0,0,1,WHITE,1),small),hatMesh=workshop.moving((()=>{const m=new Mesh().as(PAINT),s=rgb('#d3b26a');m.tube(0,.02,.13,0,.105,.085,s,0,0,0,9).tube(0,0,.03,0,.24,.1,s,0,0,0,9,false).tube(0,.028,.055,0,.108,.104,rgb('#a5231f'),0,0,0,9,false);return m;})(),small);
 // ---- Loose things. {kind, x,y,z: where it left, vx,vy,vz, r: how big, col, t: when, k: how soon it slows down}
 const loose=[];let next=0;
 const G=13,throwOff=(kind,x,y,z,vx,vy,vz,r,col,more)=>{const most=fastest?30:fast?48:84,o={kind,x,y,z,vx,vy,vz,r,col,t:elapsed,k:.75,seed:next,...more};if(loose.length<most)loose.push(o);else loose[next%most]=o;next++;return o;};
 // Where it is, t seconds after it left: spotAt[0..2]. It bounces a few times, lower and lower, and rolls to a stop.
 const spotAt=[0,0,0];
 function whereIs(o,t){
  const far=(1-Math.exp(-o.k*t))/o.k;spotAt[0]=o.x+o.vx*far;spotAt[2]=o.z+o.vz*far;let y=o.y,v=o.vy,left=t;
  for(let k=0;k<7;k++){const land=(v+Math.sqrt(v*v+2*G*Math.max(0,y-o.r)))/G;if(left<land){y+=v*left-G*left*left/2;left=0;break;}left-=land;v=.42*(G*land-v);y=o.r;if(v<.5)break;}
  spotAt[1]=Math.max(o.r,y);return left;}
 const landsAt=o=>(o.vy+Math.sqrt(o.vy*o.vy+2*G*Math.max(0,o.y-o.r)))/G;
 const near=(x,z,y=1)=>clamp(1.2-Math.hypot(x-bird.x,y-bird.y,z-bird.z)/60,0,1);
 // Something is knocked off a stall: n pieces, on their way with vx,vz.
 function spill(o,n,vx,vz,up=3,u=null){
  const R=k=>hash(next,k,71),{kind}=o,cols=o.K.heaps,vol=near(o.x,o.z);if(fast)n=Math.ceil(n*(fastest?.6:.8));
  for(let k=0;k<n;k++){
   let from=null;if(o.heaps?.length){const l=o.heaps.filter(h=>h.now>.35&&(u===null||Math.abs(h.x-u)<1));from=l[Math.floor(R(k)*l.length)];if(from){if(from.t!==elapsed){from.was=from.now;from.t=elapsed;}from.now=Math.max(.3,from.now-.14);}}
   const fu=from?from.x:u===null?(R(k+20)-.5)*3:clamp(u+(R(k+20)-.5),-1.8,1.8),fv=from?from.z:1.2+R(k+30)*.9,[x,z]=worldOf(o,fu,fv),y=shelf(fv)+.3,out=1+1.6*R(k+40),a=(R(k+50)-.5)*2.4,X=vx*(.5+.7*R(k+60))+o.s*out+a*o.c,Z=vz*(.5+.7*R(k+60))+o.c*out-a*o.s,Y=up*(.6+.7*R(k+70));
   if(kind==='ost'){if(k>1)continue;const e=k?-1:1,run=(X*C0-Z*S0<0?-1:1)*e,[wx,wz]=worldOf(o,fu,3);throwOff('ost',wx,.8,wz,run*C0*(5.5+2*R(k+3)),1.4,-run*S0*(5.5+2*R(k+3)),.33,WHITE,{k:.2});}
   else if(kind==='fisk')throwOff('fisk',x,y,z,X*.7,Y+1.2,Z*.7,.42,scale[k%4],{k:1.1});
   else if(kind==='agg')throwOff('agg',x,y,z,X*.8,Y,Z*.8,.075,rgb(cols[k%cols.length]),{k:.3});
   else if(kind==='bok'){if(k<n/2)throwOff('bok',x,y,z,X*.7,Y+.6,Z*.7,.05,spines[Math.floor(R(k+80)*10)],{k:1.6});}
   else if(kind==='brod')throwOff('frukt',x,y,z,X*.8,Y,Z*.8,.13,crust[k%3],{k:1.5,flat:.7});
   else if(kind==='blom'||kind==='plant'){if(k<3)throwOff('blad',x,y+.2,z,X*.4,3,Z*.4,.1,petal,{n:7,seed:next*7+k});}
   else throwOff('frukt',x,y,z,X,Y,Z,kind==='jord'?.075:.1+.05*R(k+90)*(kind==='gront'?1.6:1),from?from.col:rgb(cols[0]),{k:.55+.3*R(k+91)});
  }
  if(kind==='bok'||kind==='brod')throwOff('blad',...((p=>[p[0],1.3,p[1]])(worldOf(o,u??0,1.5))),vx*.3,3.4,vz*.3,.1,kind==='bok'?[card,rgb('#d6ccb0')]:[rgb('#d8b45c'),rgb('#efe3c0')],{n:kind==='bok'?16:12,big:kind==='bok'?1.7:.7});
  if(vol>.05)for(let k=0;k<Math.min(5,n);k++)tone(210-70*R(k),80,.06,'sine',.07*vol,.12+.09*k+.05*R(k+5));
 }
 // ---- Those who sell. Everyone has a straw hat to lose.
 const label={jord:'JORDGUBBSFÖRSÄLJAREN',frukt:'FRUKTHANDLAREN',gront:'GRÖNSAKSHANDLAREN',agg:'ÄGGBONDEN',ost:'OSTHANDLAREN',fisk:'FISKHANDLAREN',brod:'BAGAREN',blom:'BLOMSTERHANDLAREN',plant:'TRÄDGÅRDSMÄSTAREN',bok:'ANTIKVARIEN'};
 const person=(id,n,x,z,yaw,more)=>({x,y:0,z,id,i:n,j:7,route:0,walk:0,yaw,yaw0:yaw,running:false,c:colors[n%colors.length],phase:n*1.37+.4,fixed:true,base:15,umb:false,...more});
 const setHead=(h,head,bag)=>{const f=outfit(h);let code=f.code-8;code=code&~(7<<10)|head<<10;if(bag!==undefined)code=code&~(3<<16)|bag<<16;code&=~(1<<21);return {...f,code:8+code,prop:0};};
 const sellers=stalls.map(o=>{const [x,z]=worldOf(o,.9*(hash(o.n,1,73)-.5),-.42),h=person('torg'+o.n,o.n+3,x,z,o.yaw,{label:label[o.kind],shout:o.K.then,base:20,stall:o,duck:0,low:-99,hat:true});o.seller=h;return h;});
 {const [x,z]=worldOf(cart,.3,.25);cart.seller=person('torgv',41,x,z,cart.yaw,{label:'FALAFELKUNGEN',shout:'EXTRA VITLÖK!',base:25,stall:cart,y:.45,high:.45});sellers.push(cart.seller);bunch.seller=person('torgb',47,bunch.x,bunch.z,bunch.yaw,{label:'BALLONGFÖRSÄLJAREN',shout:'HEJ DÅ, BALLONGER!',base:30,stall:bunch,c:'#c22a4a',armsUp:.8});sellers.push(bunch.seller);}
 // ---- Those who buy. They go from stall to stall in the lane between two rows, stop and look, and get out of the way of what comes flying.
 const lanes=[{b:-8.6,half:3.05,a0:-27,a1:20},{b:9.1,half:3.05,a0:-26,a1:9.5}],buyerSays=['MIN KASSE!','JAG VILLE HA RABATT!','JAG SKULLE BARA HA DILL!','MIN GRÄDDTÅRTA!','ÄR DET HÄR EKOLOGISKT?','HAR NI KVITTO?','JAG HAR JUST DUSCHAT!','MITT SMAKPROV!'],buyers=[];
 for(let n=0;n<18;n++){const L=lanes[n%5<3?0:1],[x,z]=place(mix(L.a0,L.a1,hash(n,1,75)),L.b+(hash(n,2,75)-.5)*4);buyers.push(person('torgk'+n,n+60,x,z,0,{label:'TORGKUND',shout:buyerSays[n%8],base:10,L,vx:0,vz:0,aim:null,until:0,turn:n,scare:-99,ux:x,uz:z}));}
 const queue=[0,1,2,3].map(n=>{const [x,z]=worldOf(cart,.55+.12*Math.sin(n*2),2.15+n*.95);return person('torgq'+n,n+90,x,z,cart.yaw+Math.PI,{label:'FALAFELKÖN',shout:['JAG VAR FÖRST!','UTAN SÅS, TACK!','NUMMER 48!','INTE I MIN PITA!'][n],base:15});});
 const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
 function choose(h){ // the next stall to look at: one in the same lane, not far away
  const R=k=>hash(h.turn,h.phase,k),L=h.L,A=alongOf(h.x,h.z),l=stalls.filter(o=>Math.abs(o.b-L.b)<7&&o.face*(L.b-o.b)>0&&Math.abs(alongOf(o.x,o.z)-A)<17&&o!==h.at),o=l[Math.floor(R(1)*l.length)];h.turn+=1;h.at=o||null;
  let x,z;for(let k=0;k<5;k++){[x,z]=o?worldOf(o,(R(2+k*9)-.5)*3,2.85+.35*R(3)):place(mix(L.a0,L.a1,R(4+k*9)),L.b);if(!buyers.some(q=>q!==h&&Math.hypot((q.aim?q.aim[0]:q.x)-x,(q.aim?q.aim[1]:q.z)-z)<.85))break;} // where nobody else is, or is going
  h.aim=[x,z];h.stay=3+6*R(5);h.pace=.85+.4*R(6);h.mode='go';}
 function buy(h,dt){
  if(scored.has(h.id)){h.vx=h.vz=0;h.fixed=true;h.running=false;h.armsUp=undefined;return;}
  const afraid=elapsed-h.scare<1.5&&elapsed>=h.scare;let wx=0,wz=0,most=2.2;
  if(afraid){const a=alongOf(h.x,h.z)+h.fleeA*2,b=clamp(acrossOf(h.x,h.z)+h.fleeB*2,h.L.b-h.L.half,h.L.b+h.L.half),[x,z]=place(a,b),d=Math.hypot(x-h.x,z-h.z)||1,v=Math.min(3.1,d*2.5);wx=(x-h.x)/d*v;wz=(z-h.z)/d*v;most=9;h.mode='go';}
  else if(h.mode==='look'){if(elapsed>h.until)choose(h);}
  else{if(!h.aim)choose(h);const dx=h.aim[0]-h.x,dz=h.aim[1]-h.z,d=Math.hypot(dx,dz)||1,v=Math.min(h.pace,d*1.5);wx=dx/d*v;wz=dz/d*v;if(d<.22){h.mode='look';h.until=elapsed+h.stay;}}
  if(h.mode==='go')for(const q of buyers)if(q!==h){const dx=h.x-q.x,dz=h.z-q.z,d=Math.hypot(dx,dz);if(d<.95&&d>.01){const f=(.95-d)*1.7/d;wx+=dx*f-dz*f*.6;wz+=dz*f+dx*f*.6;}} // round each other
  const side=acrossOf(h.x+h.vx*.25,h.z+h.vz*.25)-h.L.b,out=Math.abs(side)-h.L.half;if(out>0){const e=-Math.sign(side)*Math.min(2.4,out*7);wx+=e*S0;wz+=e*C0;} // not in among the crates
  const ax=wx-h.vx,az=wz-h.vz,l=Math.hypot(ax,az),k=l>most*dt?most*dt/l:1;h.vx+=ax*k;h.vz+=az*k;h.x+=h.vx*dt;h.z+=h.vz*dt;const b=acrossOf(h.x,h.z),over=Math.abs(b-h.L.b)-h.L.half-.42;if(over>0){const e=-Math.sign(b-h.L.b)*Math.min(over*5,2)*dt;h.x+=e*S0;h.z+=e*C0;}
  const v=Math.hypot(h.vx,h.vz);h.fixed=v<.12;h.running=v>2;h.armsUp=afraid?.95:undefined;
  const to=v>.3?Math.atan2(h.vx,h.vz):h.at?h.at.yaw+Math.PI+.5*glance(h):h.yaw,turn=wrap(to-h.yaw+Math.PI,tau)-Math.PI;h.yaw+=clamp(turn*(1-Math.exp(-dt*(afraid?8:5))),-4.5*dt,4.5*dt);
 }
 // Whoever is within r metres of x,z gets out of the way, sideways from what comes along dx,dz.
 function frighten(x,z,r,dx,dz){for(const h of buyers){const u=h.x-x,v=h.z-z;if(u*u+v*v>r*r||elapsed-h.scare<1.2||scored.has(h.id))continue;const s=Math.sign(u*dz-v*dx)||1,l=Math.hypot(dx,dz)||1,X=dz/l*s,Z=-dx/l*s;h.fleeA=X*C0-Z*S0;h.fleeB=X*S0+Z*C0;h.scare=elapsed+.12*hash(h.phase,1,77);h.aim=null;h.mode='go';}}
 function duck(h,vx,vz){if(!h||scored.has(h.id))return;h.low=elapsed;if(h.hat&&h.stall.heaps&&!(elapsed-(h.bareAt??-99)<26)){h.bareAt=elapsed;throwOff('hatt',h.x,1.75,h.z,vx*.35+h.stall.s,3.6,vz*.35+h.stall.c,.03,WHITE,{k:.9});}}
 // ---- The bird has hit something: the roof of a stall, what lies on it, or the cart.
 const done=new Set();let cancelled=false,foodAt=[],saidAt=-9,thief=null;
 function struck(o,p,x,y,z){
  o.kick=p.big||p.lump?1:.35;o.hitAt=elapsed;const id='torg:'+(o.n??o.kind),fresh=!scored.has(id);
  if(o.seller&&!scored.has(o.seller.id))o.seller.fist=elapsed;
  if(!fresh)return;scored.add(id);award(o.kind==='vagn'?30:20,o.K.name,p,y,[o.x,4,o.z]);bubble(o.x,(o.kind==='vagn'?4.6:3.3),o.z,o.K.then);saidAt=elapsed;count(o.kind);
 }
 function count(kind){
  if(racing||done.has(kind))return;done.add(kind);if(done.size===6)feedLine('Halva torget nedbajsat',20),addPoints(20);
  if(done.size===allKinds&&!cancelled){cancelled=true;banner('TORGDAG INSTÄLLD','Alla '+allKinds+' sorter. Kommunen beklagar','fest',4.2);fanfare(true);addPoints(250);rumble(.5,.8,300);for(const o of stalls)o.kick=1,o.hitAt=elapsed+.05*(o.n%7);}
 }
 // Where a drop comes down on the market: it is stopped by the roofs, the goods, the cart and the vans. p.torg: what it hits there, and when.
 const boxes=[...vans.map(o=>({o,w:.95,d:2.4,y:2.36,van:true})),{o:cart,w:1.85,d:1.05,y:2.5}];
 {const old=landingTime;landingTime=p=>{
   const e=old(p);p.torg=null;if(p.y<1||Math.abs(p.x-MX)>120||Math.abs(p.z-MZ)>110)return e;
   const t=flightTime(p,2.7);if(!(t>0)||t>e+.5)return e;const q=at(p,t);if(Math.abs(q[0]-MX)>42||Math.abs(q[2]-MZ)>30)return e;let best=e;
   for(const o of stalls){if(Math.abs(q[0]-o.x)>5||Math.abs(q[2]-o.z)>5)continue;
    let T=t;for(let k=0;k<3;k++){const s=at(p,T);T=flightTime(p,roofAt(clamp(vOf(o,s[0],s[2]),-1.35,1.42)));}
    if(T>0&&T<best){const s=at(p,T),u=uOf(o,s[0],s[2]),v=vOf(o,s[0],s[2]);if(Math.abs(u)<WIDE&&v>-1.4&&v<1.46){best=T;p.torg={o,roof:true,u,v,t:T};continue;}}
    T=flightTime(p,.75);if(T>0&&T<best){let s=at(p,T),v=vOf(o,s[0],s[2]);if(v>.05&&v<2.4&&Math.abs(uOf(o,s[0],s[2]))<1.85){const y=shelf(v)+.18;T=flightTime(p,y);s=at(p,T);best=T;p.torg={o,roof:false,u:uOf(o,s[0],s[2]),v,y,t:Math.max(0,flightTime(p,2))};}}}
   for(const b of boxes){const T=flightTime(p,b.y);if(!(T>0&&T<best))continue;const s=at(p,T);if(Math.abs(uOf(b.o,s[0],s[2]))<b.w&&Math.abs(vOf(b.o,s[0],s[2]))<b.d){best=T;p.torg=b.van?null:{o:b.o,cart:true,u:uOf(b.o,s[0],s[2]),v:vOf(b.o,s[0],s[2]),t:T};}}
   return best;};}
 // (giants() is asked just before the drops move)
 {const old=giants;giants=()=>{
   if(Math.abs(bird.x-MX)<190&&Math.abs(bird.z-MZ)<190&&drops.length){let gone=false;
    for(const p of drops){
     if(p.age>.03&&bunch.up&&Math.abs(p.x-bunch.x)<60){const [x,y,z]=at(p,p.age);if(y>3&&y<6.2&&Math.hypot(x-bunch.x,z-bunch.z)<1.15){pop(x,y,z,p);p.gone=gone=true;continue;}}
     const g=p.torg;if(!g||p.age+1/60<g.t)continue;const {o}=g,[x,y,z]=at(p,p.end);splashHot=p.hot||false;
     if(g.roof||g.cart){o.mess.push({x:clamp(g.u,-1.7,1.7),z:clamp(g.v,-1.1,1.1),dir:Math.atan2(p.vx,p.vz)-o.yaw,n:p.seed,t:elapsed,hot:p.hot});if(o.mess.length>4)o.mess.splice(1,1);}
     else{stains.push({x,y,z,t:elapsed,seed:hash(p.seed,3,1),r:p.big?.8:.4,hot:p.hot,n:p.seed,dir:Math.atan2(p.vx,p.vz),run:.6,lay:flatLay});if(p.big||p.seed%4===0)spill(o,p.big?9:3,p.vx*.22,p.vz*.22,4,g.u);frighten(x,z,3.2,p.vx,p.vz);}
     splashAt(x,y,z,p.big?7:3,p);splat(x,y,z,p.big);struck(o,p,x,y,z);
     if(p.lump){for(const s of stalls)if(Math.hypot(s.x-x,s.z-z)<7){spill(s,12,(s.x-x)*.5,(s.z-z)*.5,5);s.kick=1;s.hitAt=elapsed;}lumpLands(p,x,y,z);}p.gone=gone=true;}
    splashHot=false;if(gone)drops=drops.filter(p=>!p.gone);}
   return old();};}
 {const old=soilPerson;soilPerson=(h,p)=>{const was=scored.has(h.id);old(h,p);if(was||!scored.has(h.id)||typeof h.id!=='string'||!h.id.startsWith('torg'))return;
   if(h.stall){count(h.stall.kind);if(h.stall===bunch)letGo(9);else if(h.stall.heaps){spill(h.stall,6,p.vx*.15,p.vz*.15,3.5);h.stall.kick=.6;h.stall.hitAt=elapsed;}}
   else{const o=stalls.find(o=>Math.hypot(o.x-h.x,o.z-h.z)<4);if(o)spill(o,5,p.vx*.1,p.vz*.1,3,clamp(uOf(o,h.x,h.z),-1.7,1.7));}frighten(h.x,h.z,3.5,p.vx,p.vz);};}
 // The bird has come down on a roof: it gives way and throws the bird up again (touch in game.js).
 {const old=boing;boing=()=>{old();for(const o of stalls)if(Math.hypot(o.x-bird.x,o.z-bird.z)<3.2){o.kick=1.5;o.hitAt=elapsed;duck(o.seller,0,0);spill(o,5,0,0,3);if(elapsed-saidAt>1){saidAt=elapsed;bubble(o.x,3.4,o.z,pickFrom(['INTE STUDSA!','DET ÄR INGEN STUDSMATTA!'],o.n));}}};}
 // ---- The balloons.
 const balloonPaint=['#c22a22','#e0a51c','#2f7fb8','#d2559a','#2f8a4c','#7a4ab8','#e06a1c'].map(rgb),bunchTop=4.5;
 for(let k=0;k<15;k++){const a=k*2.39996,h=k/14,r=.98*Math.sin(Math.acos(1-1.75*h));bunch.list.push({u:Math.cos(a)*r,v:Math.sin(a)*r,y:bunchTop+.95*(1-1.75*h),col:balloonPaint[k%7],from:-99,off:1e9,pop:false,k});}
 function balloonAt(q,t){ // where one is and how big: held on its string, or on its way up to the clouds
  const sway=.1*Math.sin(elapsed*1.3+q.k*.7)*(q.y-2),X=bunch.x+q.u+sway,Z=bunch.z+q.v+.06*Math.sin(elapsed*1.7+q.k);if(t<q.off)return [X,q.y+.05*Math.sin(elapsed*2.1+q.k*2),Z,ease((t-q.from)/1.6)];
  const s=t-q.off;if(q.pop||s>32)return null;const g=s-1.2*(1-Math.exp(-s/1.2));return [X+g*(.9+.3*Math.sin(q.k))+.5*Math.sin(s*.9+q.k)*Math.min(1,s*.4),q.y+g*(2.3+.5*Math.sin(q.k*3)),Z+g*.5*Math.cos(q.k*2)+.4*Math.sin(s*.7+q.k)*Math.min(1,s*.4),1];}
 function letGo(n){let m=0;for(const q of bunch.list)if(elapsed>q.from+1&&elapsed<q.off&&m<n){q.off=elapsed+m*.07;q.pop=false;m++;}if(m){tone(320,900,.35,'sine',.05*near(bunch.x,bunch.z));bunch.back=elapsed+26;}return m;}
 function pop(x,y,z,p){let m=0;for(const q of bunch.list){if(elapsed<q.from+1||elapsed>q.off)continue;if(m<2){q.off=elapsed;q.pop=true;throwOff('blad',bunch.x+q.u,q.y,bunch.z+q.v,0,.6,0,.1,[q.col],{n:6,big:.8});burst({type:'highpass',from:1900,to:700,gain:.3*near(x,z),attack:.002,dur:.09,delay:m*.09});m++;}}letGo(4);bunch.back=elapsed+26;if(p){splashAt(x,y,z,5,p);if(!scored.has('torg:b')){scored.add('torg:b');award(40,kinds.ballong.name,p,y,[bunch.x,6.6,bunch.z]);bubble(bunch.x,3,bunch.z,kinds.ballong.then);saidAt=elapsed;}count('ballong');}}
 // ---- Something to eat: a piece of bread at the baker's, what somebody left by the cart. It is not free.
 const treats=[['brod',stalls.find(o=>o.kind==='brod'),2.55,1.4],['korv',cart,-2.6,1.7],['pizza',stalls.filter(o=>o.kind==='brod')[1],-2.6,1.4]].map(([kind,o,u,v])=>({kind,o,at:worldOf(o,u,v),food:null,wait:0}));
 {const old=eatFood;eatFood=f=>{old(f);const T=treats.find(t=>t.food===f);if(!T)return;T.wait=elapsed+45;T.o.seller.fist=elapsed;saidAt=elapsed;bubble(T.o.x,3.3,T.o.z,pickFrom(['TJUV!','DET DÄR KOSTAR!','DU BETALADE INTE!'],Math.floor(elapsed)));if(T.o.heaps)spill(T.o,4,Math.sin(bird.angle)*4,Math.cos(bird.angle)*4,3);};}
 // ---- Every step. Nothing happens here unless the bird is near.
 let was=0;
 function step(){
  const dt=clamp(elapsed-was,0,.1),dx=bird.x-MX,dz=bird.z-MZ;was=elapsed;if(!(dt>0)||Math.abs(dx)>240||Math.abs(dz)>240)return;
  const v=forwardSpeed(),fx=Math.sin(bird.angle)*v,fz=Math.cos(bird.angle)*v;
  if(!racing)for(const T of treats){if(T.food&&!foods.includes(T.food))T.food=null;if(!T.food&&elapsed>T.wait)foods.push(T.food={x:T.at[0],y:.93,z:T.at[1],kind:T.kind,yaw:1,born:elapsed,got:0});}
  bunch.up=bunch.list.some(q=>elapsed>q.from+1&&elapsed<q.off);if(bunch.back&&elapsed>bunch.back){bunch.back=0;let n=0;for(const q of bunch.list)if(elapsed>q.off){q.from=elapsed+.8*n++;q.off=1e9;q.pop=false;}} // blown up again, one after the other
  if(Math.abs(dx)>120||Math.abs(dz)>120){if(Math.abs(dx)>150||Math.abs(dz)>150)for(const o of stalls)for(const h of o.heaps)if(h.now<1&&elapsed-h.t>20)h.now=h.was=1;return;}
  // Low between the rows: the wind takes what is lying loose.
  if(bird.y<4.7&&v>7)for(const o of stalls){const bx=bird.x+fx*.2,bz=bird.z+fz*.2,a=bx-o.x,b=bz-o.z;if(a*a+b*b>58||elapsed-o.windAt<1.3)continue;const U=uOf(o,bx,bz),V=vOf(o,bx,bz);if(Math.abs(U)>2.6||V<-1.6||V>7)continue;
    o.windAt=elapsed;const near1=1-clamp((V-2)/5,0,1)*.4;spill(o,Math.round((5+v*.3)*near1),fx*.42,fz*.42,2.2+1.2*near1,clamp(U,-1.6,1.6));if(o.kick<.5||elapsed-o.hitAt>1){o.kick=.45;o.hitAt=elapsed;}duck(o.seller,fx,fz);
    burst({type:'bandpass',from:500,to:1500,q:.8,gain:.1,attack:.05,dur:.3});if(elapsed-saidAt>1.1){saidAt=elapsed;bubble(o.x,3.2,o.z,pickFrom(['HUKA ER!','MIN HATT!','DUVA!','INTE IGEN!','SE UPP!'],Math.floor(elapsed)));}}
  if(bird.y<5.5&&v>6)frighten(bird.x+fx*.25,bird.z+fz*.25,3.6,fx,fz);
  if(bunch.up&&Math.hypot(bird.x-bunch.x,bird.z-bunch.z)<2.3&&bird.y>2&&bird.y<6.6){pop(bird.x,bird.y,bird.z);letGo(12);if(elapsed-saidAt>1){saidAt=elapsed;bubble(bunch.x,2.9,bunch.z,kinds.ballong.then);}}
  for(const o of loose)if(o.kind==='ost'&&elapsed-o.t<7&&elapsed>=o.t){whereIs(o,elapsed-o.t);const e=Math.exp(-o.k*(elapsed-o.t));if(e>.2)frighten(spotAt[0]+o.vx*e*.4,spotAt[2]+o.vz*e*.4,1.7,o.vx,o.vz);}
  const many=fastest?8:fast?13:18;for(let n=0;n<many;n++)buy(buyers[n],dt);
  // Somebody calls out what there is to be had, the one the bird is coming to.
  if(elapsed-saidAt>6.5&&bird.y<40&&state==='play'){let best=null,least=1e9;for(const h of sellers){if(scored.has(h.id)||elapsed-(h.cried??-99)<30)continue;const a=h.x-bird.x,b=h.z-bird.z,d=Math.hypot(a,b);if(d>46||a*fx+b*fz<0)continue;if(Math.abs(d-24)<least){least=Math.abs(d-24);best=h;}}
   if(best){best.cried=saidAt=elapsed;const o=best.stall,id='torg:'+(o.n??(o===bunch?'b':o.kind));bubble(best.x,3.2,best.z,scored.has(id)?'HALVA PRISET!':o.K.cry);}}
 }
 {const old=updateWarmth;updateWarmth=dt=>{old(dt);step();};}
 {const old=reset;reset=()=>{old();loose.length=0;next=0;done.clear();cancelled=false;saidAt=-9;was=0;for(const o of [...stalls,cart]){o.mess=[];o.hitAt=o.windAt=-99;o.kick=0;for(const h of o.heaps||[]){h.was=h.now=1;h.t=-99;}}for(const q of bunch.list){q.from=-99;q.off=1e9;q.pop=false;}bunch.back=0;for(const h of sellers){h.low=h.bareAt=h.fist=h.cried=-99;}for(const h of buyers){h.scare=-99;h.until=0;h.aim=null;h.mode='go';}for(const T of treats){T.food=null;T.wait=0;}};}
 {const old=eventPeople;eventPeople=()=>{old();if(Math.abs(bird.x-MX)>190||Math.abs(bird.z-MZ)>190)return;
   for(const h of sellers){
    if(h.hat){h.full??=setHead(h,7);h.bare??=setHead(h,h.i%2?0:6);h.fit=elapsed-h.bareAt<26&&elapsed>=h.bareAt?h.bare:h.full;}
    const down=scored.has(h.id),low=elapsed-h.low;h.y=(h.high||0)-(down||!h.hat?0:.62*ease(low*6)*ease((1.15-low)*2.4)); // down behind the counter
    if(!down){const fist=elapsed-(h.fist??-99);h.yaw=h.yaw0+glance(h)*(h.stall===bunch?.3:.6);h.armsUp=h.stall===bunch?.8:fist<2.6&&fist>=0?.62+.2*Math.sin(elapsed*13):low<1.1&&low>=0?.9:undefined;}else h.armsUp=undefined;
    people.push(h);}
   const many=fastest?8:fast?13:18;for(let n=0;n<many;n++){const h=buyers[n];h.fit??=setHead(h,(outfit(h).code-8)>>10&7,n%3===2?1:3);people.push(h);}for(const h of queue){if(!scored.has(h.id))h.yaw=h.yaw0+.5*glance(h);people.push(h);}};}
 // ---- What is seen of it, for every picture.
 const wobble=o=>{const t=elapsed-o.hitAt;return t<0||t>1.6?0:o.kick*Math.exp(-t*3.6)*Math.sin(t*15);};
 workshop.fill(()=>{
  const away=Math.hypot(camera.x-MX,camera.z-MZ),q=gfx,far=[330,230,160][q];if(away>far+45){for(const m of models)if(m)m.on=false;return;} // (js/gl.js sends nothing for a mesh with nothing in it)
  build(q);if(q<2)build(q+1);const use=away>[110,44,999][q]?q+1:q;models.forEach((m,k)=>{if(m)m.on=k===use;});
  const roof=roofs[q],reach=[130,80,55][q],NEAR=heaps[q];
  for(const o of stalls){if(!workshop.seen(o.x,o.z,3,far,3))continue;const w=wobble(o),d=Math.hypot(o.x-camera.x,o.z-camera.z);
   if(q>1)blob(o.x+shadeX*1.2,.05,o.z+shadeZ*1.2,2.3,1.9,o.yaw,.6);
   roof.add(o.x,EAVES-.1*w+.012*Math.sin(elapsed*1.7+o.n*2),o.z,o.yaw,1,1-.4*w+.02*Math.sin(elapsed*2.3+o.n),1+.02*w,o.cloth,MADE);for(const h of o.mess)coat(roof,2.0,.64,h.x,h.z,h.dir,h.n,h.t,h.hot);
   const H=!q&&d>12?heaps[3]:q===1&&d>24?heaps[2]:NEAR;if(d<reach)for(const h of o.heaps){const k=elapsed<h.t?h.was:h.now;H.add(o.x+h.x*o.c+h.z*o.s,h.y,o.z-h.x*o.s+h.z*o.c,o.yaw+(h.yaw>3?Math.PI:0),h.w,h.h*mix(.25,1,k),h.w*(h.w<1?1.35:1),h.col,MADE);}}
  // The cart: what is on it, and the steam.
  if(workshop.seen(cart.x,cart.z,4,130,4)){for(const h of cart.mess){const [x,z]=worldOf(cart,h.x,h.z);if(elapsed>=h.t){M.ball.add(x,2.52,z,h.n,.42,.05,.34,splatCol,gooMat);M.ball.add(x+.3*Math.sin(h.n),2.52,z+.3*Math.cos(h.n*2),h.n,.16,.04,.2,splatCol,gooMat);}}
   if(q<2){const [x,z]=worldOf(cart,1.2,-.55),[X,Z]=worldOf(cart,-.6,1.1);for(let k=0;k<(q?4:7);k++){const f=(elapsed*.32+k/(q?4:7))%1;cloud(x+f*f*1.3+.12*Math.sin(f*7+k),3.3+f*2.4,z+.5*f*f,.14+f*.55,.42*(1-f)*Math.min(1,f*7),[.82,.82,.8]);}if(!q)for(let k=0;k<3;k++){const f=(elapsed*.45+k/3)%1;cloud(X+.1*Math.sin(f*6+k),1.3+f*.9,Z,.08+f*.2,.3*(1-f)*Math.min(1,f*6),[.85,.85,.82]);}}}
  // The balloons and their strings.
  {const hand=[bunch.x+.2*Math.cos(bunch.yaw),2.02,bunch.z-.2*Math.sin(bunch.yaw)],down=scored.has('torgb');for(const b of bunch.list){if(q&&b.k>(q>1?8:11))continue;const p=balloonAt(b,elapsed);if(!p||p[3]<.02||!inView(p[0],p[1],p[2],.6))continue;const k=p[3],Y=p[1]-(1-k)*.3;M.ball.add(p[0],Y,p[2],b.k,.29*k,.35*k,.29*k,b.col,-1);
    if(elapsed<b.off&&!down)ribbon([p[0],Y-.36*k,p[2]],hand,.007,card);else ribbon([p[0],Y-.36*k,p[2]],[p[0]+.12*Math.sin(elapsed*3+b.k),Y-1.4,p[2]+.1*Math.cos(elapsed*2.6+b.k)],.007,card);}}
  // What has come loose.
  for(const o of loose){const t=elapsed-o.t;if(t<0||t>24)continue;if(Math.abs(o.x-camera.x)>95||Math.abs(o.z-camera.z)>95)continue;const end=t>22?1-(t-22)/2:1;
   if(o.kind==='blad'){if(t>5)continue;for(let k=0;k<o.n;k++){const a=hash(o.seed,k,1)*tau,r=1.1*hash(o.seed,k,2),v=o.vy*(.6+.7*hash(o.seed,k,3)),y=o.y+(t<v/9?v*t-4.5*t*t:v*v/18-1.1*(t-v/9));if(y<.03)continue;const g=1-Math.exp(-t*2),f=Math.sin(t*5+k*2),w=(o.big||1)*.11;M.box.add(o.x+(Math.cos(a)*r*2+o.vx)*g+.2*f,y,o.z+(Math.sin(a)*r*2+o.vz)*g+.2*Math.cos(t*4+k),t*3+k,w,.012+.05*Math.abs(f),w*1.3,o.col[k%o.col.length]);}continue;}
   const roll=whereIs(o,t),[x,y,z]=spotAt,yaw=Math.atan2(o.vx,o.vz);
   if(o.kind==='frukt')ballMesh.add(x,y*(o.flat||1),z,yaw,o.r*end,o.r*(o.flat||1)*end,o.r*end,o.col,MADE,0,0,t*6*Math.exp(-o.k*t));
   else if(o.kind==='ost'){const s=Math.hypot(o.vx,o.vz)*(1-Math.exp(-o.k*t))/o.k;wheelMesh.add(x,y,z,yaw+.12*Math.sin(t*2.2)*Math.exp(-t*.3),.12*end,.33*end,.33*end,WHITE,MADE,0,0,s/.33%tau);}
   else if(o.kind==='fisk'){const f=Math.max(0,roll),a=Math.exp(-f*.22),hop=f>0?.5*a*Math.abs(Math.sin(f*6.2)):0,flat=f>0?.35:1;fishMesh.add(x,.12+Math.max(0,y-.42)+hop,z,yaw+f*1.6*a+Math.floor(f*6.2/Math.PI)*.9,.62*end,.62*end,.62*end,o.col,MADE,0,0,f>0?1.1*a*Math.sin(f*12.4):t*7);}
   else if(o.kind==='agg'){const T=landsAt(o);if(t<T)ballMesh.add(x,y,z,yaw,.07,.095,.07,o.col,MADE,0,0,t*8);else{whereIs(o,T);const g=ease((t-T)*9)*end;M.ball.add(spotAt[0],.02,spotAt[2],o.seed,.2*g,.018,.16*g,rgb('#e6e2d4'),-1);M.ball.add(spotAt[0]+.02,.035,spotAt[2],o.seed,.075*g,.035,.075*g,rgb('#dc9a12'),-1);}}
   else if(o.kind==='bok')M.box.add(x,Math.max(.02,y-.03),z,yaw+Math.min(t,1)*3,.2*end,.05,.28*end,o.col,0);
   else if(o.kind==='hatt'){const up=3.6/7,h=t<up?3.6*t-3.5*t*t:3.6*3.6/14-1.5*(t-up),Y=Math.max(.02,1.75+h),fly=Y>.03;hatMesh.add(x+(fly?.25*Math.sin(t*3):.25*Math.sin((up+(1.75+.926)/1.5)*3)),Y,z,Math.min(t,2.4)*5,1.1*end,1.1*end,1.1*end,WHITE,MADE,0,0,fly?.35*Math.sin(t*4):0);}
  }
 });
 // ---- What it is to fly into. The cloth throws the bird up again, all else is hard.
 Object.assign(thingKinds,{torgtak:[3,'Torgståndet vann.',true],torgvagn:[1.2,'Falafelvagnen vann.'],torgbil:[1.1,'Skåpbilen vann.']});
 for(const o of stalls){
  for(const [v0,v1,h] of [[.05,1.12,1.12],[1.12,2.36,.72]]){const [x,z]=worldOf(o,0,(v0+v1)/2);workshop.block('stall',x,z,o.yaw,1.85,(v1-v0)/2,0,h);}
  for(const [v0,v1] of [[-1.35,-.62],[-.62,.4],[.4,1.42]]){const [x,z]=worldOf(o,0,(v0+v1)/2),top=roofAt((v0+v1)/2)+(v0===-.62?0:.02);workshop.block('torgtak',x,z,o.yaw,WIDE-.05,(v1-v0)/2,EAVES-.12,top);}
  for(const u of [-1.93,1.93])for(const v of [-1.2,1.26]){const [x,z]=worldOf(o,u,v);workshop.block('stall',x,z,0,.05,0,0,EAVES);}}
 for(const l of stationThings.values())for(const o of l)if(o.kind==='torgtak')o.cloth=true;
 workshop.block('torgvagn',cart.x,cart.z,cart.yaw,1.8,1,.2,2.5);{const [x,z]=worldOf(cart,-.25,0);workshop.block('torgvagn',x,z,cart.yaw,.9,.3,2.5,3.8);}
 for(const o of vans)workshop.block('torgbil',o.x,o.z,o.yaw,.95,2.5,.2,2.35);
 // Somewhere to sit down with it.
 {const cell=(x,z)=>{const key=Math.floor(x/tile)+','+Math.floor(z/tile);let c=lundLife.get(key);if(!c)lundLife.set(key,c={tables:[],stalls:[],folk:[]});return c;};
  for(const [n,[a,b]] of [[33.5,-3],[37.5,-6.5],[34,-14.5],[38,-11.5],[42,-3.5]].entries()){const [x,z]=place(a,b);cell(x,z).tables.push([x,z,n%parasolPaint.length]);cell(x,z).folk.push({x:x+1.15,z:z+.3,c:colors[n%colors.length],base:15,label:'FALAFELPAUS',shout:['MIN SÅS!','EXTRA STARK, SA JAG!','MIN PITA!','DET VAR SISTA TUGGAN!','MIN LÄSK!'][n]});if(n%2)cell(x,z).folk.push({x:x-1.1,z:z-.4,c:colors[(n+3)%colors.length],base:15,label:'FALAFELPAUS',shout:'MIN SERVETT!'});}}
 blockCache.clear();
 return {stalls,cart,bunch,vans,loose,buyers,sellers,done,spill,at:[MX,MZ],parts:()=>[...models.filter(m=>m&&m.on).map(m=>m.mesh||m),...roofs,...heaps,ballMesh,wheelMesh,fishMesh,hatMesh]};
})();
