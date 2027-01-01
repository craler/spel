'use strict';
// ---- The jackdaws of the cathedral: a great flock that swirls round the towers and in over Lundagård, draws out into a ribbon, balls up again, and never stops talking. Whoever flies in the middle of
// it for a moment is taken for one of them: then the whole flock comes along for a while, round the bird, before it goes home to its towers.
const lundJackdaws=(()=>{
 const MANY=[150,96,44],FAR=[330,270,190],SIZE=[1.05,1.1,1.35],HOLD=13,LAG=3.1; // how many, how far off they are seen, and how big, for each level of graphics; how long they come along (s); and how long the ribbon is (s)
 const P=[[4,20,-26],[-56,24,-30],[-88,34,-98],[-58,38,-166],[14,35,-188],[84,29,-160],[98,26,-94],[62,24,-40]],S=11.5; // the way round, and how fast
 const lens=P.map((p,k)=>Math.hypot(...p.map((v,i)=>v-P[(k+1)%P.length][i]))),round=lens.reduce((a,b)=>a+b,0),turn=round/S;
 const loop=(t,o)=>{let s=wrap(t*S,round),k=0;while(s>lens[k])s-=lens[k++];const f=s/lens[k],n=P.length,a=P[(k+n-1)%n],b=P[k],c=P[(k+1)%n],d=P[(k+2)%n],f2=f*f,f3=f2*f;for(let i=0;i<3;i++)o[i]=.5*(2*b[i]+(c[i]-a[i])*f+(2*a[i]-5*b[i]+4*c[i]-d[i])*f2+(3*b[i]-a[i]-3*c[i]+d[i])*f3);return o;};
 // One of them, as simple as can be: it is small, and there are many.
 const mesh=(()=>{const m=new Mesh(),ink=rgb('#1d1f25'),grey=rgb('#6d727c'),wing=rgb('#23262d'),tip=rgb('#15161a'),up=(p,q,r,s,c,part)=>{const y=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2]);if(y>0)m.quad(p,q,r,s,c,0,part);else m.quad(s,r,q,p,c,0,part);};
  const A=[.2,0,0],B=[-.17,0,0],R=[[.02,.075,0],[.02,0,.075],[.02,-.07,0],[.02,0,-.075]];for(let k=0;k<4;k++){const p=R[k],q=R[(k+1)%4];m.tri(A,q,p,ink);m.tri(B,p,q,ink);}
  m.ball(.2,.03,0,.058,.05,.05,grey,0,0,0,5,3);m.tri([.24,.045,-.018],[.24,.045,.018],[.31,.02,0],tip);up([-.12,.01,.035],[-.12,.01,-.035],[-.31,.01,-.07],[-.31,.01,.07],ink);
  for(const s of [-1,1]){const part=s>0?1:2,z=s*.05;up([.1,.02,z],[-.11,.02,z],[-.06,.05,s*.24],[.13,.05,s*.24],wing,part);up([.13,.05,s*.24],[-.06,.05,s*.24],[-.11,.03,s*.47],[-.04,.03,s*.49],tip,part);}
  return workshop.moving(m,{shadow:false});})();
 const own=Array.from({length:MANY[0]},(_,k)=>{const R=n=>hash(k,n,931);return {r:.25+.75*Math.sqrt(R(1)),a:R(2)*tau,h:(R(3)-.5)*1.5,w:.52+.34*R(4),lag:R(5)**1.25,b:R(6)*tau,g:R(7)};});
 const C=[0,0,0],V=[0,0,0],c0=[0,0,0],c1=[0,0,0],out=[0,0,0];let follow=-99,inside=0,back=8,cry=0,was=0;
 const size=t=>6.6+3.4*Math.sin(t*.37)+1.8*Math.sin(t*.83+1);
 // How much they go with the bird just now, 0 to 1.
 const withBird=()=>{const t=elapsed-follow;return t<0||t>HOLD+back?0:ramp(t,0,1.8)*(1-ramp(t,HOLD,HOLD+back));};
 let w=0;
 function path(o,q){
  const lag=o.lag*LAG,t=q-lag,s=size(t)*(1+.15*w),a=o.a+q*o.w*1.15,r=o.r*s*(1+.16*Math.sin(q*.9+o.b)),e=q-elapsed;loop(t,c0);
  const x=c0[0]*(1-w)+(C[0]+V[0]*e)*w,y=c0[1]*(1-w)+(C[1]+V[1]*e)*w,z=c0[2]*(1-w)+(C[2]+V[2]*e)*w;
  return [x+Math.cos(a)*r,y+o.h*s*(.42-.14*w)+.7*Math.sin(q*1.1+o.b)+.25*r*Math.sin(a+q*.21),z-Math.sin(a)*r];}
 const centre=()=>{loop(elapsed-LAG*.4,c1);for(let k=0;k<3;k++)out[k]=mix(c1[k],C[k],w);return out;};
 function kja(loud){const f=1180+420*Math.random();tone(f,f*.66,.085+.04*Math.random(),'triangle',.03*loud);burst({type:'bandpass',from:f*1.9,to:f*1.25,q:3.5,gain:.085*loud,attack:.006,dur:.09});}
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(state!=='play'||racing||typeof probe!=='undefined'&&probe)return;
   w=withBird();const v=forwardSpeed(),sx=Math.sin(bird.angle),sz=Math.cos(bird.angle),to=[bird.x+sx*13,Math.max(9,bird.y-1.6),bird.z+sz*13],k=1-Math.exp(-dt*3.2);
   for(let i=0;i<3;i++){const p=C[i];C[i]=w?mix(p,to[i],k):to[i];const s=dt?(C[i]-p)/dt:0;V[i]=w?mix(V[i],s,1-Math.exp(-dt*6)):[sx*v,0,sz*v][i];}
   const c=centre(),d=Math.hypot(c[0]-bird.x,c[1]-bird.y,c[2]-bird.z);
   if(d<120&&elapsed>cry){const loud=clamp(1.1-d/110,.05,1);cry=elapsed+(.07+.3*Math.random())*(1+d/60)*(elapsed-follow<4?.6:1);kja(loud*(.35+.65*Math.random()));}
   if(elapsed-follow>HOLD+back+14){inside=d<10.5?inside+dt:Math.max(0,inside-dt*.7);
    if(inside>1.1){inside=0;follow=elapsed;back=9;award(60,'HEDERSKAJA');bubble(bird.x+sx*6,bird.y+2.4,bird.z+sz*6,'KAJA! KAJA! KAJA!');feedLine('Kajflocken följer med');lundBook.find('stunder','kaja');for(let n=0;n<9;n++)setTimeout(()=>kja(.8),60*n+70*Math.random());}}
   if(was<HOLD&&elapsed-follow>=HOLD){loop(elapsed-LAG*.4,c1);back=clamp(Math.hypot(c1[0]-C[0],c1[2]-C[2])/15,6,26);}was=elapsed-follow;};}
 {const old=reset;reset=()=>{old();follow=-99;inside=cry=w=0;was=99;};}
 workshop.fill(()=>{
  if(state==='menu'&&!camera)return;const c=centre(),d=Math.hypot(c[0]-camera.x,c[2]-camera.z);if(d>FAR[gfx]+30||!inView(c[0],c[1],c[2],26))return;const n=MANY[gfx];
  for(let k=0;k<n;k++){const o=own[k],glide=ramp(Math.sin(elapsed*1.1+o.b),.5,.85);airborne(mesh,q=>path(o,q),elapsed,SIZE[gfx]*(.92+.16*o.g),.16+.5*(1-glide),elapsed*(23+4*o.g)+o.b*3);}
 });
 return {centre:()=>[...centre()],join(){follow=elapsed;},turn,get w(){return w;}};
})();
