'use strict';
// The hot-air balloons over the city: how they are built and how they are drawn. Where they are is in world.js (balloons()), and that they are solid in game.js: a ball round y+7 and the basket under it.
const balloonPaint=['#d8362c','#f0b828','#2f7fc0','#3fa060','#e8742a'].map(rgb),wicker=['#a9793f','#875c2b'].map(rgb);
// The envelope, 1 wide and 2 high round its middle: twenty lengths of cloth from the mouth to the crown, and between the seams the hot air makes every one of them bulge. look: which pattern; plain: for further off.
const envelopeLine=[[.15,-1.05],[.19,-.95],[.36,-.74],[.62,-.42],[.85,-.08],[.98,.24],[.985,.5],[.86,.75],[.6,.915],[.3,.985],[0,1]];
function envelopeMesh(look,plain){
 const m=new Mesh().as(CLOTH),gores=20,wide=plain?1:3,rings=plain?10:20,cream=rgb('#f3ead6'),L=envelopeLine,last=L.length-1,sun=[rgb('#f6c844'),rgb('#ee8434'),rgb('#d9412f')];
 const line=t=>{const k=Math.min(last-1,Math.floor(t)),f=t-k,q=i=>L[clamp(i,0,last)],bend=n=>{const [a,b,c,d]=[k-1,k,k+1,k+2].map(i=>q(i)[n]);return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));};return [Math.max(0,bend(0)),bend(1)];};
 const at=(t,g,u)=>{const [r,y]=line(t),R=r*(1+(plain?0:.045)*(1-u*u)*Math.sin(Math.PI*clamp(t/last,0,1))),a=(g+(u+1)/2)*tau/gores;return [R*Math.cos(a),y,R*Math.sin(a)];};
 const out=(t,g,u)=>{if(t>last-.05)return [0,1,0];const e=.02,p=at(t-e,g,u),q=at(t+e,g,u),l=at(t,g,u-e),r=at(t,g,u+e),x=q.map((v,i)=>v-p[i]),z=r.map((v,i)=>v-l[i]),n=[x[1]*z[2]-x[2]*z[1],x[2]*z[0]-x[0]*z[2],x[0]*z[1]-x[1]*z[0]],w=Math.hypot(...n)||1;return n.map(v=>v/w);};
 for(let j=0;j<rings;j++)for(let g=0;g<gores;g++)for(let k=0;k<wide;k++){
  const t0=j/rings*last,t1=(j+1)/rings*last,u0=-1+2*k/wide,u1=-1+2*(k+1)/wide,h=(j+.5)/rings;let col=WHITE,tint=1;
  if(h<.1||h>.93)col=[.42,.42,.46];                                                                        // the mouth, which stands the heat, and the lid that lets it out
  else if(look===0){if(g%2)[col,tint]=[cream,0];}                                                          // stripes
  else if(look===1){const q=(g+Math.floor(h*10))%4;if(q<1)[col,tint]=[cream,0];else if(q>2)col=[.55,.55,.6];} // stairs that wind their way round
  else if(h>.5&&h<.8)[col,tint]=[sun[Math.floor((h-.5)*10)],0];else if(h>.4&&h<.85)[col,tint]=[cream,0];     // a belt of three colours
  const c=[[t0,u0],[t1,u0],[t1,u1],[t0,u1]].map(([t,u])=>[at(t,g,u),out(t,g,u)]);for(const i of [0,1,2,0,2,3])m.v(c[i][0],c[i][1],col,tint);
 }
 return m.build();
}
// What hangs under it, in metres from the mouth, so that it can swing there: ropes, the burner on its frame, and a basket of wicker with leather on its edges and two on board.
function basketMesh(){
 const m=new Mesh(),leather=rgb('#4a2f1c'),steel=rgb('#a9adb2'),dark=rgb('#24262a'),skin=rgb('#dba27e');
 const round=(w,y)=>Array.from({length:16},(_,i)=>{const a=(i+.5)*tau/16,k=w/Math.pow(Math.abs(Math.cos(a))**5+Math.abs(Math.sin(a))**5,.2);return [k*Math.cos(a),y,k*Math.sin(a)];}); // a square with round corners
 const wall=(a,b,col)=>{for(let i=0;i<16;i++){const j=(i+1)%16;m.quad(a[i],b[i],b[j],a[j],col);}};
 for(let k=0;k<9;k++){const y=-2.3+k*.12,w=.7+.012*k,o=k%2?.018:0;wall(round(w+o,y),round(w+.012+o,y+.12),wicker[k%2]);}                     // woven, one row out and one in
 wall(round(.74,-2.36),round(.74,-2.24),leather);wall(round(.86,-1.24),round(.88,-1.17),leather);wall(round(.88,-1.17),round(.8,-1.12),leather);wall(round(.8,-1.12),round(.72,-1.2),leather);wall(round(.72,-1.2),round(.64,-2.2),wicker[1]);
 {const f=round(.66,-2.2);for(let i=1;i<15;i++)m.tri(f[0],f[i+1],f[i],leather);const g=round(.74,-2.36);for(let i=1;i<15;i++)m.tri(g[0],g[i],g[i+1],leather);}
 for(let i=0;i<4;i++){const s=i%3?1:-1,c=i<2?-1:1,d=[[-1,-1],[1,-1],[1,1],[-1,1]],n=d[(i+1)%4];m.beam([s*.7,-1.16,c*.7],[s*.4,-.36,c*.4],.03,leather);m.beam([d[i][0]*.4,-.36,d[i][1]*.4],[n[0]*.4,-.36,n[1]*.4],.025,steel);
  for(const o of [-.32,.32]){const a=Math.atan2(c,s)+o;m.beam([s*.4,-.36,c*.4],[.82*Math.cos(a),.12,.82*Math.sin(a)],.011,dark);}}
 for(const x of [-.16,.16])m.tube(x,-.5,-.3,0,.05,.09,steel).tube(x,-.3,-.12,0,.12,.12,steel,0,0,0,10,false).tube(x,-.27,-.24,0,.135,.135,dark,0,0,0,10,false).tube(x,-.2,-.17,0,.135,.135,dark,0,0,0,10,false);
 // The pilot with a hand on the burner, and a passenger who leans out to look
 m.ball(-.28,-1.2,-.12,.19,.36,.15,rgb('#23405e'),0,0,0,8,5).ball(-.28,-.76,-.12,.1,.125,.11,skin,0,0,0,8,5).ball(-.28,-.7,-.12,.115,.08,.125,rgb('#d8362c'),0,0,0,8,4).beam([-.14,-1.0,-.1],[-.12,-.52,0],.04,rgb('#23405e'));
 m.ball(.36,-1.16,.22,.18,.34,.16,rgb('#e2b13a'),0,0,0,8,5).ball(.44,-.75,.28,.1,.125,.11,rgb('#8a5a3c'),0,0,0,8,5).ball(.43,-.7,.265,.112,.1,.12,rgb('#2a1c14'),0,0,0,8,4).beam([.46,-1.0,.36],[.74,-.86,.62],.035,rgb('#e2b13a'));
 return m.build();
}
const balloonMeshes=()=>({near:[0,1,2].map(k=>envelopeMesh(k)),far:[0,1,2].map(k=>envelopeMesh(k,true)),basket:basketMesh()});
function drawBalloons(){
 for(const q of balloons()){
  if(!inView(q.x,q.y+5,q.z,9))continue;
  const n=Math.floor(q.hue*997),far=Math.hypot(q.x-camera.x,q.z-camera.z),burn=clamp(3-Math.abs(((elapsed*.35+q.hue*5)%1)*20-3.5),0,1),paint=balloonPaint[n%5].map(v=>v*(1+.3*burn)),
   m=M.balloon[far<95&&gfx<2?'near':'far'][Math.floor(n/5)%3],yaw=q.hue*9+elapsed*.05,swing=.05*Math.sin(elapsed*.9+q.hue*9);
  m.add(q.x,q.y+7,q.z,yaw,5.5,6.6,5.5,paint,MADE);M.balloon.basket.add(q.x,q.y+.05,q.z,yaw,1,1,1,WHITE,0,0,0,swing);
  if(burn>0){const h=.42+.12*Math.sin(elapsed*31)+.07*Math.sin(elapsed*53);M.ball.add(q.x,q.y+.02+h*burn,q.z,0,.17,h*burn+.1,.17,amber,2);M.ball.add(q.x,q.y-.05+h*.5*burn,q.z,0,.1,h*.5*burn+.06,.1,rgb('#fff2c0'),2);}
  if(scored.has(q.id))coat(m,4.6,6.6,.3,0,q.hue*9,n,elapsed-3,false);
 }
}
