'use strict';
// ---- Finn, the giant who built the cathedral of Lund. Saint Lawrence was to guess his name, or pay with the sun, the moon or his eyes. When the giant heard his name called he took hold of a pillar to pull
// the church down, and turned to stone. Here he gets one more try: he rises at Krafts torg, walks round the church and beats on it, and the bird has to hit the four letters of his name that glow on him.
// wakeFinn() begins it, finnOpen() says whether it may begin, finnWon() whether he has ever been beaten.
// The body is twenty stiff parts. Where they are is worked out anew for every step: the feet stand where they were put down until they are lifted, the hips hang over them, and knees and elbows follow
// from where the feet and hands are. All of it is kept for some seconds, so that the replay shows the same.
const finnGiant=(MESH=>{ // (MESH: the models of js/render.js)
 const V=(x,y,z)=>[x,y,z],sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t),turnTo=(a,b)=>wrap(b-a+Math.PI,tau)-Math.PI;
 // ---- The church, in measures of its own: s metres along it from the towers, t metres to the north of its middle (see lund/domkyrkan.js).
 const TURN=-.3532,TC=Math.cos(TURN),TS=Math.sin(TURN),dom=(s,t)=>[-27.75+s*TC-t*TS,-93.95+s*TS+t*TC],domYaw=(ds,dt)=>Math.atan2(ds*TC-dt*TS,ds*TS+dt*TC),HOME=[87,-121];
 // ---- The parts, and what each hangs on.
 const [PEL,TOR,HEAD,JAW,UR,FR,HR,GR,KR,UL,FL,HL,GL_,KL,TR,SR,OR,TL,SL,OL]=Array(20).keys(),NB=20,THIGH=6.4,SHIN=5.6,ANKLE=1.3,UARM=6.2,FARM=6,HIP=2.1,SHO=[5.6,8.3,.1];
 // ---- The model: chunks of rock, each a round thing pulled towards a box and made uneven. Every corner has a colour of its own: grey, darker in the hollows, and moss on what looks up.
 const hsh=(x,y,z)=>{const q=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return q-Math.floor(q);};
 const noise=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),a=sm(x-i),b=sm(y-j),c=sm(z-k),h=(u,v,w)=>hsh(i+u,j+v,k+w),L=(u,v,t)=>u+(v-u)*t;return L(L(L(h(0,0,0),h(1,0,0),a),L(h(0,1,0),h(1,1,0),a),b),L(L(h(0,0,1),h(1,0,1),a),L(h(0,1,1),h(1,1,1),a),b),c);};
 const SKIN=rgb('#686e6d'),SHADE=rgb('#3a4043'),PALE=rgb('#868b84'),SLAB=rgb('#4d5559'),MOSS=rgb('#40591f'),MOSS2=rgb('#5a7029'),HAIR=rgb('#3d4a2a'),HAIR2=rgb('#59653a'),HIDE=rgb('#5b3a22'),HIDE2=rgb('#432a1a'),ROPE=rgb('#b08d55'),DARK=rgb('#15181a'),MAW=rgb('#4a1410'),TOOTH=rgb('#cfc5a4'),BARK=rgb('#4d3a28'),SPRUCE=rgb('#24451f'),GROOVE=rgb('#1c2326');
 function model(low){
  const parts=Array.from({length:NB},()=>({p:[],n:[],c:[]}));let B=null,seed=1;const mixc=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
  const tri=(P,Q,R,N,col,flat=.6)=>{ // P Q R: corners, N: smooth normals or null
   const u=[Q[0]-P[0],Q[1]-P[1],Q[2]-P[2]],v=[R[0]-P[0],R[1]-P[1],R[2]-P[2]],f=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...f);if(l<1e-6)return;for(let k=0;k<3;k++)f[k]/=l;
   if(N&&f[0]*N[0][0]+f[1]*N[0][1]+f[2]*N[0][2]<0)for(let k=0;k<3;k++)f[k]=-f[k];
   for(const [k,q] of [P,Q,R].entries()){const n=N?N[k].map((a,i)=>a*(1-flat)+f[i]*flat):f,m=Math.hypot(...n)||1;B.p.push(...q);B.n.push(n[0]/m,n[1]/m,n[2]/m);B.c.push(...(typeof col==='function'?col(q,n):col));}};
  const stone=(moss=.5,base=SKIN)=>{const s=seed*7.3;return (q,n)=>{const a=noise(q[0]*.9+s,q[1]*.9,q[2]*.9),b=noise(q[0]*2.3,q[1]*2.3+s,q[2]*2.3);let c=mixc(mixc(base,SHADE,clamp(2.1*(a-.44),0,.9)),PALE,clamp(1.6*(b-.62),0,.7));
   const g=clamp((n[1]*1.1+a*1.7-1.6+moss*.85)*2.4,0,1);return mixc(c,b>.5?MOSS2:MOSS,g*.92);};};
  const rock=(c,r,col=stone(),{seg=8,rings=6,e=.78,amp=.12,turn=0,lean=0,flat=.6}={})=>{
   seed++;if(low){seg=Math.max(5,Math.round(seg*.62));rings=Math.max(3,Math.round(rings*.62));}const ca=Math.cos(turn),sa=Math.sin(turn),cb=Math.cos(lean),sb=Math.sin(lean),pw=v=>Math.sign(v)*Math.abs(v)**e;if(typeof col!=='function'&&!col.length)col=stone();
   const pt=(i,j)=>{i%=seg;const a=i*tau/seg+.3*(j&1)*0,b=j*Math.PI/rings,s=Math.sin(b),n=[s*Math.cos(a),Math.cos(b),s*Math.sin(a)],k=1+amp*2*(noise(n[0]*1.7+seed*3.1,n[1]*1.7,n[2]*1.7+seed)-.5);let q=[pw(n[0])*r[0]*k,pw(n[1])*r[1]*k,pw(n[2])*r[2]*k],m=[n[0]/r[0],n[1]/r[1],n[2]/r[2]];
    const R=v=>{const [x,y,z]=[v[0]*ca-v[1]*sa,v[0]*sa+v[1]*ca,v[2]];return [x,y*cb-z*sb,y*sb+z*cb];};q=R(q);m=R(m);const l=Math.hypot(...m)||1;return [[q[0]+c[0],q[1]+c[1],q[2]+c[2]],m.map(v=>v/l)];};
   for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){const a=pt(i,j),b=pt(i+1,j),d=pt(i+1,j+1),f=pt(i,j+1);if(j)tri(a[0],b[0],d[0],[a[1],b[1],d[1]],col,flat);if(j<rings-1)tri(a[0],d[0],f[0],[a[1],d[1],f[1]],col,flat);}};
  // A lock of hair, a horn, a trunk: round and pointed, thickest a little way down.
  const lock=(a,b,r,col,n=5,belly=1.25)=>{if(low)n=4;const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),up=Math.abs(d[1])/l>.9?[1,0,0]:[0,1,0];let u=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],m=Math.hypot(...u);u=u.map(v=>v/m);const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]].map(v=>v/l);
   const at=(t,R,i)=>{const q=i*tau/n,c=Math.cos(q),s=Math.sin(q),o=[u[0]*c+w[0]*s,u[1]*c+w[1]*s,u[2]*c+w[2]*s];return [[a[0]+d[0]*t+o[0]*R,a[1]+d[1]*t+o[1]*R,a[2]+d[2]*t+o[2]*R],o];};
   const c2=mixc(col,DARK,.35);for(let i=0;i<n;i++){const p=at(0,r*.8,i),q=at(0,r*.8,i+1),s=at(.38,r*belly,i),t=at(.38,r*belly,i+1),C=i%2?col:mixc(col,HAIR2,.3);tri(p[0],q[0],t[0],[p[1],q[1],t[1]],c2,.4);tri(p[0],t[0],s[0],[p[1],t[1],s[1]],c2,.4);tri(s[0],t[0],b,[s[1],t[1],s[1]],C,.4);}};
  const box=(x0,y0,z0,x1,y1,z1,col)=>{const P=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];for(const [a,b,c,d,n] of [[0,1,5,4,[0,0,-1]],[1,2,6,5,[1,0,0]],[2,3,7,6,[0,0,1]],[3,0,4,7,[-1,0,0]],[4,5,6,7,[0,1,0]],[0,1,2,3,[0,-1,0]]]){tri(P[a],P[b],P[c],[n,n,n],col,1);tri(P[a],P[c],P[d],[n,n,n],col,1);}};
  // hips, with a belt of rope and strips of hide
  B=parts[PEL];rock(V(0,-.3,0),V(3.5,2.3,2.7),stone(.2),{seg:10,rings:6});const N=low?8:12;for(let k=0;k<N;k++){const a=k*tau/N,b=a+tau/N,P=(q,r,y)=>[Math.cos(q)*3.75*r,y,Math.sin(q)*2.95*r],n=q=>[Math.cos(q),.2,Math.sin(q)],nn=[n(a),n(b),n(b)];
   tri(P(a,1.02,.35),P(b,1.02,.35),P(b,1.05,1.25),nn,k%2?ROPE:mixc(ROPE,DARK,.3));tri(P(a,1.02,.35),P(b,1.05,1.25),P(a,1.05,1.25),nn,k%2?ROPE:mixc(ROPE,DARK,.3));
   const lo=-2.6-1.3*hsh(k,2,3),m=(a+b)/2,c=k%2?HIDE:HIDE2;tri(P(a-.06,1,.5),P(b+.06,1,.5),P(b,1.12,lo),nn,c);tri(P(a-.06,1,.5),P(b,1.12,lo),P(a,1.12,lo),nn,c);tri(P(a,1.12,lo),P(b,1.12,lo),P(m,1.14,lo-1.1),nn,c);}
  // trunk
  B=parts[TOR];rock(V(0,1.7,.4),V(3.7,3.1,2.9),stone(.1),{seg:10,rings:7});rock(V(0,6,0),V(5.1,3.8,3.2),stone(.45),{seg:12,rings:8,e:.7});for(const s of [-1,1]){rock(V(s*2.1,6.6,2),V(2.4,1.9,1.5),stone(.1,PALE),{seg:8,rings:5,turn:s*.12});rock(V(s*5.4,8.1,0),V(2.4,2.2,2.3),stone(.8),{seg:9,rings:6});rock(V(s*2,6.4,-2.3),V(2.3,2.6,1.3),stone(.55),{seg:8,rings:6});
   for(let k=0;k<3;k++)rock(V(s*1.05,3.3-k*1.25,2.95-.14*k),V(.95,.62,.5),stone(0,PALE),{seg:5,rings:3});}
  rock(V(0,9,-.6),V(3.5,1.5,2),stone(1),{seg:9,rings:5});
  for(let k=0;k<4;k++)lock(V(-5.6,10.1+k*1.15,-.9),V(-5.6-.1*k,12.9+k*1.1-.4*(k===3),-.9),1.5-.32*k,k%2?SPRUCE:mixc(SPRUCE,MOSS,.35),7,.9);lock(V(-5.6,8.9,-.9),V(-5.6,12,-.9),.32,BARK,5,1); // a spruce has had time to grow on his shoulder
  // head
  B=parts[HEAD];rock(V(0,3.1,.2),V(2.35,2.9,2.4),stone(.2),{seg:10,rings:8});rock(V(0,.6,-.2),V(1.9,1.7,1.7),stone(0),{seg:8,rings:4});rock(V(0,4.05,2.1),V(2.05,.55,.75),stone(.55,SHADE),{seg:9,rings:4});rock(V(0,2.85,2.75),V(.68,1.05,1),stone(0,PALE),{seg:7,rings:5});for(const s of [-1,1]){rock(V(s*.98,3.3,2.2),V(.72,.5,.36),DARK,{seg:7,rings:4,amp:0});rock(V(s*1.5,2.35,1.75),V(.85,.75,.85),stone(0),{seg:6,rings:5});rock(V(s*2.45,3,-.1),V(.42,.95,.65),stone(.2),{seg:6,rings:4});
   lock(V(s*.35,1.95,3),V(s*2.5,.35,2.5),.5,HAIR2);lock(V(s*1.2,4.55,2.6),V(s*2.6,4.1,2.1),.36,HAIR);for(let k=0;k<4;k++)lock(V(s*(1.6+.2*k),4.6-.55*k,-.6-.4*k),V(s*(2.9+.1*k),1.4-.9*k,-1.6-.45*k),.72,k%2?HAIR2:HAIR);}
  box(-1.15,.9,.9,1.15,2,2.35,MAW);for(let k=0;k<4;k++)box(-1.0+k*.52,1.5,2.3,-.62+k*.52,2.02,2.62,TOOTH);for(let k=0;k<5;k++)lock(V((k-2)*.85,5.4+.35*(k%2),.5-.5*(k%2)),V((k-2)*1.25,5.2-.2*Math.abs(k-2),-2.9),.85,k%2?HAIR:HAIR2);lock(V(0,5,-1.6),V(0,-.8,-3),1,HAIR);
  // jaw and beard; it turns about a point in front of the ears
  B=parts[JAW];rock(V(0,-.55,1.7),V(1.7,.75,1.2),stone(0),{seg:8,rings:4});for(let k=0;k<3;k++)box(-.75+k*.55,-.05,2.35,-.35+k*.55,.42,2.7,TOOTH);
  for(let k=0;k<7;k++){const x=(k-3)*.62,m=Math.abs(k-3);lock(V(x,-.55+.1*m,2.35-.2*m),V(x*1.2,-3.9+.55*m+.45*(k%2),3.1-.15*m),.72,k%2?HAIR:HAIR2);}for(let k=0;k<4;k++){const x=(k-1.5)*.9;lock(V(x,-.9,1.4),V(x*1.2,-3-.5*(k%2),1.9),.8,HAIR);}
  // arms and legs, s 1 and -1
  for(const s of [1,-1]){const R=s>0,[u,f,h,g,k]=R?[UR,FR,HR,GR,KR]:[UL,FL,HL,GL_,KL],[t,q,o]=R?[TR,SR,OR]:[TL,SL,OL];
   B=parts[u];rock(V(0,-2.8,0),V(1.75,3.5,1.8),stone(.35),{seg:9,rings:7});rock(V(0,-2.6,.7),V(1.3,2,1.35),stone(0,PALE),{seg:7,rings:4});
   B=parts[f];rock(V(0,0,-.2),V(1.4,1.3,1.4),stone(.2,SHADE),{seg:7,rings:5});rock(V(0,-2.7,0),V(1.95,3.3,1.9),stone(.35),{seg:9,rings:7});for(let i=0;i<(low?5:8);i++){const a=i*tau/(low?5:8),b=a+tau/(low?5:8),P=(q,y)=>[Math.cos(q)*1.62,y,Math.sin(q)*1.62],n=[Math.cos(a),0,Math.sin(a)];tri(P(a,-5.4),P(b,-5.4),P(b,-4.6),[n,n,n],ROPE);tri(P(a,-5.4),P(b,-4.6),P(a,-4.6),[n,n,n],ROPE);}
   B=parts[h];rock(V(0,-1.25,0),V(1.7,1.65,1),stone(.2),{seg:9,rings:5,e:.6});rock(V(-s*1.75,-1.3,.65),V(.55,1.25,.6),stone(0,PALE),{seg:6,rings:5,turn:-s*.5});
   B=parts[g];for(let i=0;i<4;i++)rock(V(-1.2+i*.8,-.8,0),V(.46,1.05,.5),stone(0,i%2?SKIN:PALE),{seg:low?5:6,rings:4,e:.7});B=parts[k];for(let i=0;i<4;i++)rock(V(-1.2+i*.8,-.65,0),V(.42,.9,.45),stone(0),{seg:6,rings:3,e:.7});
   B=parts[t];rock(V(0,-2.9,0),V(2.2,3.9,2.25),stone(.2),{seg:9,rings:7});B=parts[q];rock(V(0,.1,.35),V(1.55,1.35,1.6),stone(.5,PALE),{seg:8,rings:5});rock(V(0,-2.7,-.15),V(1.75,3.3,1.9),stone(.3),{seg:9,rings:7});
   B=parts[o];rock(V(0,-.35,1),V(1.75,1.05,3.1),stone(.6),{seg:9,rings:5,e:.7});for(let i=0;i<4;i++)rock(V(-1.2+i*.8,-.75,3.8-.2*Math.abs(i-1.5)),V(.48,.6,.8),stone(0,PALE),{seg:5,rings:3});}
  // four flat stones for the letters
  B=parts[TOR];rock(V(0,5.3,3.05),V(2.5,2.5,.95),stone(-.1,SLAB),{seg:12,rings:5,e:.32,amp:.05});rock(V(0,6.1,-3.35),V(1.9,2.7,.9),stone(-.1,SLAB),{seg:12,rings:5,e:.32,amp:.05});rock(V(5.5,9.75,0),V(2,.8,2),stone(-.6,SLAB),{seg:12,rings:5,e:.34,amp:.04});
  B=parts[HL];rock(V(0,-1.25,-.85),V(1.6,1.55,.5),stone(-.1,SLAB),{seg:10,rings:6,e:.34,amp:.04});
  // the grooves that the letters are cut in, and the letters themselves: a ridge along each stroke
  const signs=RUNES.map(r=>{B=parts[r.b];const at=(x,y,h)=>r.o.map((v,k)=>v+r.r[k]*x*r.k+r.u[k]*(y-.5)*r.k+r.n[k]*h),out=[];
   for(const [a,b,c,d] of r.l){const l=Math.hypot(c-a,d-b),ux=(c-a)/l,uy=(d-b)/l,S=(w,h,e,to)=>{const P=(t,v,H)=>at(a+ux*(t*l+(t?e:-e))-uy*v,b+uy*(t*l+(t?e:-e))+ux*v,H);to(P(0,-w,h*.3),P(1,-w,h*.3),P(1,0,h),P(0,0,h));to(P(0,0,h),P(1,0,h),P(1,w,h*.3),P(0,w,h*.3));};
    S(.17,.12,.12,(p,q,s,t)=>{tri(p,q,s,[r.n,r.n,r.n],GROOVE);tri(p,s,t,[r.n,r.n,r.n],GROOVE);});S(.085,.3,.05,(p,q,s,t)=>out.push(p,q,s,p,s,t));}
   return {b:r.b,n:r.n,p:out.flat()};});
  // cracks for when he is stone: jagged lines, laid on whatever the ray towards the bone meets first
  const ray=(q,O,D)=>{let best=1e9,N=null;for(let i=0;i<q.length;i+=9){const e=[q[i+3]-q[i],q[i+4]-q[i+1],q[i+5]-q[i+2]],f=[q[i+6]-q[i],q[i+7]-q[i+1],q[i+8]-q[i+2]],h=cross(D,f),a=dot(e,h);if(Math.abs(a)<1e-9)continue;const s=[O[0]-q[i],O[1]-q[i+1],O[2]-q[i+2]],u=dot(s,h)/a;if(u<0||u>1)continue;const g=cross(s,e),v=dot(D,g)/a;if(v<0||u+v>1)continue;const t=dot(f,g)/a;if(t>0&&t<best){best=t;N=unit(cross(e,f));}}if(!N)return null;if(dot(N,D)>0)N=N.map(v=>-v);return {p:[0,1,2].map(k=>O[k]+D[k]*best+N[k]*.05),n:N};};
  const cracks=[[TOR,8.6,.55,-.7,.12,7],[TOR,2.6,-.5,.65,.1,6],[TOR,8.8,2.6,-.75,.12,7],[TOR,3,3.8,.6,-.1,6],[HEAD,5,.35,-.5,.1,5],[UR,-1,.6,-.7,.2,6],[UL,-1,-.4,-.7,-.15,6],[FR,-1,.2,-.6,.2,5],[FL,-1,2.6,-.6,.15,5],[TR,-1.4,.3,-.6,.14,6],[TL,-1.6,-.2,-.6,-.12,6],[SR,-.6,-.4,-.6,.15,6],[SL,-1,.5,-.6,-.15,6]].map(([b,y,a,dy,da,n],k)=>{const p=[];let was=null;B=parts[b];
   for(let i=0;i<=n;i++){const q=a+da*i+.09*(i%2?1:-1)*(.5+hsh(k,i,1)),Y=y+dy*i,O=[Math.sin(q)*9,Y,Math.cos(q)*9],h=ray(B.p,O,[-Math.sin(q),0,-Math.cos(q)]);if(!h){was=null;continue;}const w=.1*Math.sin(Math.PI*(i+.4)/(n+.8)),side=[Math.cos(q)*w,w*.4,-Math.sin(q)*w],now=[h.p.map((v,c)=>v-side[c]),h.p.map((v,c)=>v+side[c])];if(was)p.push(...was[0],...was[1],...now[1],...was[0],...now[1],...now[0]);was=now;}
   return {b,p};});
  const own=parts.map(q=>({p:Float32Array.from(q.p),n:Float32Array.from(q.n),c:Float32Array.from(q.c)}));own.signs=signs;own.cracks=cracks;own.count=own.reduce((n,q)=>n+q.p.length/9,0);return own;}
 // ---- The four letters: on which part, where, which way out, right and up (as read), how large, their strokes, and within how many metres of it a drop has to land.
 const LF=[[-.36,0,-.36,1],[-.36,.9,.42,1.04],[-.36,.46,.28,.6]],LI=[[0,0,0,1.04]],LN=[[-.36,0,-.36,1],[.36,0,.36,1],[-.36,1,.36,0]],RUNES=[
  {ch:'F',b:TOR,o:[.1,5.3,4.02],n:[0,0,1],r:[-1,0,0],u:[0,1,0],k:3.7,l:LF,near:4.4},{ch:'I',b:TOR,o:[0,6.1,-4.27],n:[0,0,-1],r:[1,0,0],u:[0,1,0],k:4.2,l:LI,near:4.4},
  {ch:'N',b:TOR,o:[5.5,10.57,0],n:[0,1,0],r:[1,0,0],u:[0,0,1],k:2.8,l:LN,near:3.6},{ch:'N',b:HL,o:[0,-1.25,-1.37],n:[0,0,-1],r:[1,0,0],u:[0,1,0],k:2.3,l:LN,near:5}];
 // ---- What can be flown into and dropped on: rods with round ends [part, from, to, how thick].
 const RODS=[[TOR,[-2.7,6.3,0],[2.7,6.3,0],3.75],[TOR,[-5.4,8.2,0],[5.4,8.2,0],2.35],[TOR,[0,.6,.3],[0,3.4,.3],3.3],[HEAD,[0,1.4,.2],[0,3.4,.3],2.6],[JAW,[0,-.9,2.1],[0,-2.6,2.5],1.1],[UR,[0,-.6,0],[0,-5.6,0],1.75],[UL,[0,-.6,0],[0,-5.6,0],1.75],[FR,[0,-.4,0],[0,-5.4,0],1.8],[FL,[0,-.4,0],[0,-5.4,0],1.8],[HR,[0,-.8,0],[0,-2.4,0],1.75],[HL,[0,-.8,0],[0,-2.4,0],1.75],
  [PEL,[-1.2,-.8,0],[1.2,-.8,0],3],[TR,[0,-1,0],[0,-5.8,0],2],[TL,[0,-1,0],[0,-5.8,0],2],[SR,[0,-.3,0],[0,-5,0],1.7],[SL,[0,-.3,0],[0,-5,0],1.7],[OR,[0,-.3,0],[0,-.3,3],1.1],[OL,[0,-.3,0],[0,-.3,3],1.1]];
 // ---- Where he is and what he does.
 const M=new Float64Array(NB*12),pose=new Float64Array(17),base=new Float64Array(17),[LEAN,ROLL,TWIST,DUCK,NOD,LOOK,GAPE,RX,RY,RZ,LX,LY,LZ,RC,LC,RP,LP]=Array(17).keys();
 let G=null,wonNow=false,serial=0;
 const REST={[LEAN]:.06,[ROLL]:0,[TWIST]:0,[DUCK]:0,[NOD]:0,[LOOK]:0,[GAPE]:0,[RX]:7.4,[RY]:11,[RZ]:1.6,[LX]:-7.4,[LY]:11,[LZ]:1.6,[RC]:.55,[LC]:.55,[RP]:0,[LP]:0},both=(x,y,z)=>({[RX]:x,[RY]:y,[RZ]:z,[LX]:-x,[LY]:y,[LZ]:z}),curl=c=>({[RC]:c,[LC]:c}),palm=p=>({[RP]:p,[LP]:p});
 // The way round the church, as a closed curve through these places, and where on it he stops to beat: how high the wall is there, how far off, and how wide his hands are apart.
 const WAY=[[98,0,'apsis',17,11.4,2.6],[86,23],[62.5,31.5,'tvärskepp',19,10.6,2.8],[47,29],[33,26.5,'långhus',13.5,12.6,2.8],[17,27.5],[5.3,29,'norra tornet',20,11.6,2.6,1],[-8,24],[-14,8],[-14.5,0,'porten',20,13.2,8.4,2],[-14,-10],[-7,-24],[5.3,-29,'södra tornet',20,11.6,2.6,1],[17,-27.5],[33,-26.5,'långhus',13.5,12.6,2.8],[48,-31],[62,-30.5],[78,-28],[92,-16]];
 const way=(()=>{const P=[],n=WAY.length,stops=[];let len=0,last=null;for(let k=0;k<n;k++){const [a,b,c,d]=[-1,0,1,2].map(i=>WAY[(k+i+n)%n]);if(b[2])stops.push({s:len,name:b[2],y:b[3],z:b[4],x:b[5],kind:b[6]||0,at:dom(b[0],b[1]),yaw:b[2]==='apsis'?domYaw(-1,0):b[2]==='porten'?domYaw(1,0):domYaw(0,-Math.sign(b[1]))});
   for(let i=0;i<12;i++){const t=i/12,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t),q=dom(f(0),f(1));if(last)len+=Math.hypot(q[0]-last[0],q[1]-last[1]);if(i===0&&b[2])stops.at(-1).s=len;P.push([q[0],q[1],len]);last=q;}}
  len+=Math.hypot(P[0][0]-last[0],P[0][1]-last[1]);return {P,len,stops};})(),LEAD=Math.hypot(HOME[0]-way.P[0][0],HOME[1]-way.P[0][1]);
 const spot=[0,0,0];function along(s){ // the place s metres on: x, z and which way it leads. Before 0 it is the way from the square
  if(s<0){const t=1+s/LEAD;spot[0]=HOME[0]+(way.P[0][0]-HOME[0])*t;spot[1]=HOME[1]+(way.P[0][1]-HOME[1])*t;spot[2]=Math.atan2(way.P[0][0]-HOME[0],way.P[0][1]-HOME[1]);return spot;}
  s=wrap(s,way.len);const P=way.P;let a=0,b=P.length;while(b-a>1){const m=a+b>>1;if(P[m][2]<=s)a=m;else b=m;}const p=P[a],q=P[(a+1)%P.length],L=(a+1<P.length?q[2]:way.len)-p[2]||1,t=(s-p[2])/L;spot[0]=p[0]+(q[0]-p[0])*t;spot[1]=p[1]+(q[1]-p[1])*t;spot[2]=Math.atan2(q[0]-p[0],q[1]-p[1]);return spot;}
 // ---- Matrices: for each part its x, y and z and where it begins.
 const set=(b,X,Y,Z,x,y,z)=>{const o=b*12;M[o]=X[0];M[o+1]=X[1];M[o+2]=X[2];M[o+3]=Y[0];M[o+4]=Y[1];M[o+5]=Y[2];M[o+6]=Z[0];M[o+7]=Z[1];M[o+8]=Z[2];M[o+9]=x;M[o+10]=y;M[o+11]=z;};
 function hang(b,on,ox,oy,oz,lean=0,turn=0,roll=0){ // part b on part `on`, at a place in its measures, turned about y, then x, then z
  const o=on*12,cl=Math.cos(lean),sl=Math.sin(lean),ct=Math.cos(turn),st=Math.sin(turn),cr=Math.cos(roll),sr=Math.sin(roll),R=(x,y,z)=>{const x1=x*cr-y*sr,y1=x*sr+y*cr,y2=y1*cl-z*sl,z2=y1*sl+z*cl,x3=x1*ct+z2*st,z3=z2*ct-x1*st;return [M[o]*x3+M[o+3]*y2+M[o+6]*z3,M[o+1]*x3+M[o+4]*y2+M[o+7]*z3,M[o+2]*x3+M[o+5]*y2+M[o+8]*z3];};
  const p=world(on,ox,oy,oz);set(b,R(1,0,0),R(0,1,0),R(0,0,1),p[0],p[1],p[2]);}
 const world=(b,x,y,z,A=M)=>{const o=b*12;return [A[o+9]+A[o]*x+A[o+3]*y+A[o+6]*z,A[o+10]+A[o+1]*x+A[o+4]*y+A[o+7]*z,A[o+11]+A[o+2]*x+A[o+5]*y+A[o+8]*z];},local=(b,x,y,z)=>{const o=b*12;x-=M[o+9];y-=M[o+10];z-=M[o+11];return [M[o]*x+M[o+1]*y+M[o+2]*z,M[o+3]*x+M[o+4]*y+M[o+5]*z,M[o+6]*x+M[o+7]*y+M[o+8]*z];};
 const unit=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const rod=(b,A,B,front)=>{const Y=unit([A[0]-B[0],A[1]-B[1],A[2]-B[2]]),d=dot(front,Y),Z=unit([front[0]-Y[0]*d,front[1]-Y[1]*d,front[2]-Y[2]*d]);set(b,cross(Y,Z),Y,Z,A[0],A[1],A[2]);};
 // Two rods from A that reach for T, bent towards `pole`. fold: whether the joint points backwards (an elbow) or forwards (a knee).
 function reach(a,b,A,T,l1,l2,pole,elbow){
  let d=[T[0]-A[0],T[1]-A[1],T[2]-A[2]],L=Math.hypot(...d),far=clamp(L,Math.abs(l1-l2)+1.2,(l1+l2)*.995);d=unit(d);const c=(far*far+l1*l1-l2*l2)/(2*far),h=Math.sqrt(Math.max(0,l1*l1-c*c)),q=dot(pole,d),P=unit([pole[0]-d[0]*q,pole[1]-d[1]*q,pole[2]-d[2]*q]);
  const K=[A[0]+d[0]*c+P[0]*h,A[1]+d[1]*c+P[1]*h,A[2]+d[2]*c+P[2]*h],E=[A[0]+d[0]*far,A[1]+d[1]*far,A[2]+d[2]*far],F=elbow?[-P[0],-P[1],-P[2]]:P;rod(a,A,K,F);rod(b,K,E,F);return E;}
 function bones(){
  const g=G,sy=Math.sin(g.yaw),cy=Math.cos(g.yaw),F=[sy,0,cy],R=[cy,0,-sy],p=pose,put=(x,y,z)=>[g.x+R[0]*x+F[0]*z,y,g.z+R[2]*x+F[2]*z];
  set(PEL,R,[0,1,0],F,g.px,g.py,g.pz);hang(PEL,PEL,0,0,0,p[LEAN]*.35,p[TWIST]*.3,p[ROLL]*.6-g.sway*.05);hang(TOR,PEL,0,1.1,0,p[LEAN]*.65,p[TWIST]*.7,p[ROLL]*.4+g.sway*.09);hang(HEAD,TOR,0,9.4,.9,p[NOD]-p[LEAN]*.55,p[LOOK],g.tilt||0);hang(JAW,HEAD,0,1.75,.2,p[GAPE]*.62);
  for(const s of [1,-1]){const o=s>0,A=world(TOR,s*SHO[0],SHO[1],SHO[2]),i=o?RX:LX,T=put(p[i],p[i+1],p[i+2]),up=clamp((p[i+1]-20)/10,0,1),pole=[R[0]*s*(.8+.5*up)-F[0]*(.75-.5*up),-.35,R[2]*s*(.8+.5*up)-F[2]*(.75-.5*up)],[u,f,h,g1,k]=o?[UR,FR,HR,GR,KR]:[UL,FL,HL,GL_,KL],E=reach(u,f,A,T,UARM,FARM,unit(pole),true);
   // The palm: inwards when the arm hangs, forwards and down when he strikes. The fingers close to a fist.
   const q=p[o?RP:LP],pal=unit([-R[0]*s*(1-q)+F[0]*q,-.55*q,-R[2]*s*(1-q)+F[2]*q]),m=f*12,Y=[M[m+3],M[m+4],M[m+5]],d=dot(pal,Y);rod(h,E,[E[0]-Y[0]*3,E[1]-Y[1]*3,E[2]-Y[2]*3],[pal[0]-Y[0]*d+.001,pal[1]-Y[1]*d,pal[2]-Y[2]*d]);
   const c=p[o?RC:LC];hang(g1,h,0,-2.5,0,-.1-1.45*c);hang(k,g1,0,-1.6,0,-.15-1.5*c);
   // The leg, to where its foot stands.
   const t=g.feet[o?0:1],[a,b,c1]=o?[TR,SR,OR]:[TL,SL,OL],H=world(PEL,s*HIP,-.4,0),fy=Math.sin(t.yaw),fc=Math.cos(t.yaw),Q=reach(a,b,H,[t.x,t.y+ANKLE+g.dy,t.z],THIGH,SHIN,unit([F[0]+fy+R[0]*s*.35,.1,F[2]+fc+R[2]*s*.35]),false),cp=Math.cos(t.tip),sp=Math.sin(t.tip);
   set(c1,[fc,0,-fy],[fy*sp,cp,fc*sp],[fy*cp,-sp,fc*cp],Q[0],Q[1],Q[2]);}
 }
 // ---- The feet. One at a time is lifted and put down where he is going to be; it stands still until it is its turn again.
 const STEP=1.2,PAUSE=.16;
 function walk(dt){
  const g=G,f=g.feet,moving=g.v>.4,air=f.find(q=>q.t>=0),T=moving?STEP/g.quick:.8;
  if(air){air.t+=dt/air.T;const u=Math.min(1,air.t),k=sm(u)*.7+.3*u,h=Math.sin(Math.PI*Math.min(1,u**.85));air.x=mix(air.x0,air.x1,k);air.z=mix(air.z0,air.z1,k);air.yaw=air.a0+turnTo(air.a0,air.a1)*k;air.y=air.lift*h;air.tip=air.far>2?(u<.45?.75*Math.sin(u/.45*Math.PI*.95):-.32*Math.sin((u-.45)/.55*Math.PI)):.1*h;
   if(u>=1){air.t=-1;air.y=air.tip=0;air.x=air.x1;air.z=air.z1;g.last=air;g.since=0;g.steps++;thump(air.x,air.z,air.far>2?1:.35);}}
  else{g.since+=dt;
   const ideal=(q,ahead)=>{if(moving&&!g.halt)along(g.s+ahead);else{spot[0]=g.x;spot[1]=g.z;spot[2]=g.yaw;}const s=q===f[0]?1:-1,w=2.7;return [spot[0]+Math.cos(spot[2])*s*w,spot[1]-Math.sin(spot[2])*s*w,spot[2]+s*.12];};
   if(g.since>(moving?PAUSE/g.quick:.12)&&!g.still){let q=null,to=null;
    if(moving){q=g.last===f[0]?f[1]:f[0];const go=g.halt?0:Math.min(g.v*(T+(T+PAUSE)*.5),Math.max(0,g.goal-g.s)+.01);to=ideal(q,go);}
    else{let most=1.1;for(const e of f){const i=ideal(e,0),d=Math.hypot(i[0]-e.x,i[1]-e.z)+4*Math.abs(turnTo(e.yaw,i[2]));if(d>most){most=d;q=e;to=i;}}}
    if(q){q.x0=q.x;q.z0=q.z;q.a0=q.yaw;[q.x1,q.z1,q.a1]=to;q.far=Math.hypot(q.x1-q.x,q.z1-q.z);q.lift=clamp(.7+q.far*.2,.8,2.7);q.T=T;q.t=0;}}}
  // The hips: over the feet, more over the one that carries, and no higher than the legs reach.
  const s=Math.sin(g.yaw),c=Math.cos(g.yaw),one=f.find(q=>q.t>=0),carry=one?(one===f[0]?f[1]:f[0]):null,want=carry?(carry===f[0]?1:-1)*Math.sin(Math.PI*Math.min(1,one.t)):0;g.sway+=(want-g.sway)*(1-Math.exp(-dt*5));
  const mid=[(f[0].x+f[1].x)/2,(f[0].z+f[1].z)/2],still=moving?0:.75,tx=mix(g.x,mid[0],still)+c*g.sway*1.1,tz=mix(g.z,mid[1],still)-s*g.sway*1.1,k=1-Math.exp(-dt*7);g.px+=(tx-g.px)*k;g.pz+=(tz-g.pz)*k;
  let top=12.75-pose[DUCK];for(const q of f){if(q===one)continue;const o=q===f[0]?1:-1,d=Math.hypot(g.px+c*o*HIP-q.x,g.pz-s*o*HIP-q.z);top=Math.min(top,ANKLE+.4+Math.sqrt(Math.max(9,(THIGH+SHIN)**2*.97-d*d)));}g.hip+=(top-g.hip)*(1-Math.exp(-dt*9));g.py=g.hip+g.dy;}
 const near=(x,z)=>clamp(1.25-Math.hypot(x-bird.x,z-bird.z)/150,.06,1);
 // ---- Dust, stones and what else flies about: each is told once, and where it is follows from the time.
 let bits=[];const dustCol=rgb('#b5a88e'),earth=rgb('#3b2f25'),wallCol=rgb('#a39e92');
 const cap=()=>fastest?50:fast?90:150,add=b=>{if(bits.length<cap())bits.push(b);};
 function dust(x,y,z,n,r,out,up,life=1.8,col=dustCol,a=.42){if(fastest)n=Math.ceil(n*.45);for(let k=0;k<n;k++){const q=k/n*tau+Math.random(),v=out*(.6+.7*Math.random());add({k:0,x:x+Math.sin(q)*r*.4,y:y+.5+Math.random(),z:z+Math.cos(q)*r*.4,vx:Math.sin(q)*v,vy:up*(.4+Math.random()),vz:Math.cos(q)*v,t:elapsed,life:life*(.7+.6*Math.random()),r:r*(.5+.5*Math.random()),a,col});}}
 function stones(x,y,z,n,size,out,up,col=wallCol){if(fast)n=Math.ceil(n*.6);for(let k=0;k<n;k++){const q=Math.random()*tau,v=out*Math.random();add({k:1,x,y,z,vx:Math.sin(q)*v,vy:up*(.3+Math.random()),vz:Math.cos(q)*v,t:elapsed,life:2.6+Math.random()*1.5,r:size*(.4+.8*Math.random()),spin:Math.random()*9,col});}}
 function drawBits(){for(const b of bits){const t=elapsed-b.t;if(t<0||t>b.life)continue;const u=t/b.life;
   if(b.k===0){const d=(1-Math.exp(-t*2.2))/2.2;cloud(b.x+b.vx*d+t*.5,b.y+b.vy*d+.4*t,b.z+b.vz*d,b.r*(.6+1.5*Math.sqrt(u)),b.a*(1-u)*Math.min(1,t*12),b.col);}
   else{const y=b.y+b.vy*t-8*t*t,on=y<b.r*.5;let T=t;if(on){const q=(b.vy+Math.sqrt(b.vy*b.vy+32*b.y))/16;T=Math.min(t,q+.12);}const s=b.r*(u>.85?(1-u)/.15:1);MESH.ball.add(b.x+b.vx*T,Math.max(b.r*.4,y),b.z+b.vz*T,b.spin*T,s,s*.75,s*.9,b.col);}}}
 // ---- What he sounds like: rock on rock, and a voice from under the ground.
 function roar(k,f=62,dur=1.7){k*=near(G.x,G.z);for(const [m,g] of [[1,.34],[1.498,.17],[2.02,.12],[.5,.4]])tone(f*m*1.25,f*m*.6,dur,m<1?'sine':'sawtooth',g*k*.55);burst({from:1100,to:130,q:2.2,gain:.85*k,attack:.12,dur});burst({type:'bandpass',from:420,to:170,q:3,gain:.8*k,attack:.2,dur:dur*.9,delay:.05});for(let i=0;i<9;i++)burst({type:'bandpass',from:300-14*i,to:190,q:5,gain:.35*k,attack:.02,dur:.11,delay:.08+i*.14});rumble(.7*k,.6,500);}
 function boom(k,x=G.x,z=G.z){k*=.78*near(x,z);tone(74,24,.55,'sine',.55*k);tone(48,21,.8,'triangle',.3*k,.02);burst({from:420,to:48,q:1,gain:1.1*k,attack:.004,dur:.5});burst({type:'bandpass',from:900,to:300,q:.8,gain:.22*k,attack:.02,dur:.5,delay:.06});}
 const grind=k=>{k*=near(G.x,G.z);for(let i=0;i<7;i++)burst({type:'bandpass',from:240+120*Math.random(),to:120,q:2.5,gain:.5*k,attack:.03,dur:.2,delay:i*.13+Math.random()*.05});};
 const quake=k=>{shake=Math.max(shake,k*(typeof calmer!=='undefined'&&calmer.matches?.3:1));};
 function thump(x,z,k){const d=near(x,z);boom(k*.85,x,z);quake(.62*k*d*d);rumble(.55*k*d,.3*k*d,110);dust(x,0,z,k>.5?9:4,1.9,6.5*k,1.3,1.6);for(let i=0;i<2;i++)if(k>.5)stones(x,.3,z,1,.28,5,5,earth);
  for(const c of cars)if(c.parked&&!alarms.has(c.id)&&Math.hypot(c.x-x,c.z-z)<24*k&&hash(c.x,c.z,G?G.steps%7:0)<.5)alarms.set(c.id,elapsed);}
 // ---- What he does with his hands and his back: a row of moments, each {d: seconds, e: how he gets there, p: what is to be where, at: what happens then, go: every step}.
 const ease={io:sm,in:t=>t*t*t,out:t=>1-(1-t)**3,lin:t=>t};
 function act(name,seq,o={}){const g=G;g.act={name,seq,i:0,t:0,from:Float64Array.from(pose),to:null,...o};arm(g.act);}
 function arm(a){const q=a.seq[a.i];a.to=typeof q.p==='function'?q.p():q.p||{};if(q.on)q.on();}
 function acting(dt){
  const g=G,a=g.act;if(!a)return;a.t+=dt;const q=a.seq[a.i],u=Math.min(1,a.t/q.d),e=ease[q.e||'io'](u);if(q.live)a.to=q.p();for(const k in a.to)pose[k]=a.from[k]+(a.to[k]-a.from[k])*e;if(q.go)q.go(u,dt);
  if(u>=1&&G===g&&g.act===a){if(q.at)q.at();if(g.act!==a)return;a.i++;a.t=0;a.from.set(pose);if(a.i>=a.seq.length){g.act=null;g.done=a.name;}else arm(a);}}
 const inBody=(x,y,z)=>{const g=G,dx=x-g.x,dz=z-g.z,s=Math.sin(g.yaw),c=Math.cos(g.yaw);return [dx*c-dz*s,y,dx*s+dz*c];},fromBody=(x,y,z)=>{const g=G,s=Math.sin(g.yaw),c=Math.cos(g.yaw);return [g.x+c*x+s*z,y,g.z-s*x+c*z];};
 // On the church. Both fists, or one at a time; at the towers he shakes them, and all the bells ring.
 function knock(x,y,z,k){const g=G,p=fromBody(x,y,z);boom(1.1*k,p[0],p[2]);quake(.75*k*near(p[0],p[2]));dust(p[0],y,p[2],7,2.1,5,1,2.2,wallCol,.5);stones(p[0],y,p[2],6,.75,5,3);crunch();g.church=Math.max(0,g.church-.028*k);g.struck=elapsed;if(g.stop.kind&&k>.5)churchBell();if(g.church<=0)lose();}
 function pound(){const g=G,w=g.stop,q=1/g.quick,side=g.beats%3===2?0:g.beats%2?1:-1,x=w.x,y=w.y,z=w.z;g.beats++;
  if(w.kind===2||w.kind===1&&g.beats%4===0){ // takes hold and shakes it
   const X=w.kind===2?x:5.2;return act('skaka',[{d:.9*q,p:{...both(X,y+4,z-5),...curl(0),...palm(1),[LEAN]:.05,[DUCK]:.3,[GAPE]:.3,[NOD]:0}},{d:.35,e:'in',p:{...both(X,y,z),...curl(.45),[LEAN]:.26},at:()=>knock(X,y,z,.5)},...[0,1,2].flatMap(()=>[{d:.42*q,p:{[LEAN]:.05,[DUCK]:.7,[ROLL]:.07,[GAPE]:.8}},{d:.34*q,e:'in',p:{[LEAN]:.33,[DUCK]:0,[ROLL]:-.05,[GAPE]:.5},at:()=>knock(0,y,z,.62)}]),{d:.8*q,p:{...REST}}]);}
  const hi={[LEAN]:-.16,[DUCK]:.5,[GAPE]:.45,[NOD]:-.25,...curl(1),...palm(.4)},lo={[LEAN]:.52,[DUCK]:.9,[GAPE]:.15,[NOD]:.25};
  if(!side)return act('slå',[{d:1.05*q,p:{...hi,...both(2.6,33,-3)}},{d:.16,p:{[LEAN]:-.2}},{d:.27,e:'in',p:{...lo,...both(x,y,z)},at:()=>knock(0,y,z,1)},{d:.3,p:{[LEAN]:.44}},{d:.75*q,p:{...REST,...curl(.9)}}]);
  const H=side>0?RX:LX,O=side>0?LX:RX,U={[H]:side*5,[H+1]:31.5,[H+2]:-4,[O]:-side*4.5,[O+1]:y+1,[O+2]:z-3.5,[TWIST]:side*.42},D={[H]:side*1.4,[H+1]:y,[H+2]:z,[O]:-side*7,[O+1]:14,[O+2]:1,[TWIST]:-side*.38};
  act('slå',[{d:.85*q,p:{...hi,...U}},{d:.12,p:{[LEAN]:-.18}},{d:.24,e:'in',p:{...lo,...D},at:()=>knock(side*1.4,y,z,.8)},{d:.28,p:{[LEAN]:.42}},{d:.6*q,p:{...REST,...curl(.9)}}]);}
 // At the bird: a slap that is seen coming, with a wind that throws it about.
 function swat(side){const g=G,H=side>0?RX:LX,O=side>0?LX:RX,C=side>0?RC:LC,P=side>0?RP:LP;let aim=null;const [,by]=inBody(bird.x,bird.y,bird.z),Y=clamp(by,5,34);
  act('smäll',[{d:.95/g.quick,p:{[H]:side*11.5,[H+1]:clamp(Y+6,16,32),[H+2]:-1,[C]:0,[P]:1,[O]:-side*6,[O+1]:15,[O+2]:5,[TWIST]:side*.6,[LEAN]:-.05,[DUCK]:.6,[GAPE]:.6},on:()=>{grind(.7);}},
   {d:.22,p:{[TWIST]:side*.68},at:()=>{const v=forwardSpeed(),b=bird,q=inBody(b.x+Math.sin(b.angle)*v*.16,b.y+b.vy*.16,b.z+Math.cos(b.angle)*v*.16),d=Math.hypot(q[0],q[2])||1,r=clamp(d,7,15);aim=[q[0]/d*r,clamp(q[1],3,33),q[2]/d*r];whoosh();burst({type:'bandpass',from:160,to:900,q:.9,gain:1*near(g.x,g.z),attack:.12,dur:.5});}},
   {d:.36,e:'in',p:()=>({[H]:aim[0],[H+1]:aim[1],[H+2]:Math.max(2,aim[2]),[TWIST]:-side*.2,[LEAN]:.18}),go:u=>{g.blow=u>.45?side:0;}},
   {d:.3,e:'out',p:()=>({[H]:aim[0]-side*8,[H+1]:aim[1]-3,[H+2]:Math.max(3,aim[2]*.7),[TWIST]:-side*.6}),go:u=>{g.blow=u<.6?side:0;}},{d:.9,p:{...REST},on:()=>{g.blow=0;}}],{turn:true});}
 // A boulder out of the ground, or the bus to Dalby.
 function hurl(){const g=G,bus=g.throws++%3===1;act('kast',[{d:.95,p:{...both(2.7,1.6,8.5),[LEAN]:.95,[DUCK]:4.2,...curl(.3),...palm(.7),[GAPE]:0,[NOD]:.2},at:()=>{const p=fromBody(0,0,9);g.hold=bus?2:1;boom(.6,p[0],p[2]);quake(.35*near(g.x,g.z));dust(p[0],0,p[2],8,2.4,6,3,1.6);stones(p[0],.5,p[2],5,.5,5,7,earth);}},
   {d:1.15/g.quick,p:{...both(2.6,33.2,-1.5),[LEAN]:-.12,[DUCK]:.3,[GAPE]:.7,[NOD]:.1},on:()=>grind(.8)},{d:.45,p:{[LEAN]:-.2,[LEAN+3]:.8}},
   {d:.27,e:'in',p:{...both(2.5,27,9),[LEAN]:.38,[DUCK]:0,[GAPE]:1},at:()=>{const a=world(HR,0,-2,0),b=world(HL,0,-2,0),p=[(a[0]+b[0])/2,(a[1]+b[1])/2+1,(a[2]+b[2])/2];cast(p,g.hold);g.hold=0;whoosh();burst({type:'bandpass',from:200,to:1100,q:.8,gain:.9*near(g.x,g.z),attack:.05,dur:.6});}},{d:1,p:{...REST}}],{turn:true});}
 const FALL=11;let shots=[];
 function cast(p,kind){const v=forwardSpeed(),b=bird;let T=clamp(Math.hypot(b.x-p[0],b.z-p[2])/34,.75,2.6);const x=b.x+Math.sin(b.angle)*v*T*.8,z=b.z+Math.cos(b.angle)*v*T*.8,y=Math.max(4,b.y+b.vy*.2);shots.push({kind,x:p[0],y:p[1],z:p[2],vx:(x-p[0])/T,vy:(y-p[1])/T+FALL*T/2,vz:(z-p[2])/T,t:elapsed,yaw:G.yaw+Math.PI/2,end:null});}
 const shotAt=(s,t)=>[s.x+s.vx*t,s.y+s.vy*t-FALL*t*t/2,s.z+s.vz*t];
 function flying(){for(const s of shots){if(s.end!==null)continue;const t=elapsed-s.t,p=shotAt(s,t),r=s.kind===2?3.4:2.6;
   if(!s.hit&&state==='play'){const d=Math.hypot(p[0]-bird.x,p[1]-bird.y,p[2]-bird.z);if(d<r+.5){s.hit=true;const l=Math.hypot(s.vx,s.vy-FALL*t,s.vz)||1;smack([s.vx/l,(s.vy-FALL*t)/l,s.vz/l],s.kind===2?'BUSS!':'STEN!',s.kind===2?'Bussen till Dalby vann.':'Stenen vann.');}else if(d<r+6&&!s.close){s.close=true;whoosh();quake(.3);}}
   if(p[1]<1.4||t>.3&&solid(p[0],p[1]-1,p[2])||t>8){s.end=elapsed;s.at=p;boom(1.2,p[0],p[2]);crunch();quake(.8*near(p[0],p[2]));dust(p[0],p[1],p[2],12,3,9,4,2.4);stones(p[0],p[1],p[2],s.kind===2?6:14,s.kind===2?.4:1,9,9,s.kind===2?rgb('#3b7d5a'):SKIN);if(s.kind===2)burst({type:'bandpass',from:2600,to:900,q:3,gain:.5*near(p[0],p[2]),dur:.5});
    for(const c of cars)if(Math.hypot(c.x-p[0],c.z-p[2])<20&&c.parked&&!alarms.has(c.id))alarms.set(c.id,elapsed);}}
  while(shots.length&&(shots[0].end!==null&&elapsed-shots[0].end>14||shots.length>6))shots.shift();}
 // The foot, for a bird that flies low.
 function stomp(){const g=G,q=inBody(bird.x,0,bird.z),o=q[0]>0?0:1,f=g.feet[o],to=fromBody(clamp(q[0],-6,6),0,clamp(q[2],3,7)),s=o?-1:1;
  act('stamp',[{d:.9/g.quick,p:{...both(8,17,1),[LEAN]:-.12,[ROLL]:s*.06,[GAPE]:.6,[DUCK]:.2},on:()=>{f.x0=f.x;f.z0=f.z;g.still=true;grind(.5);},go:u=>{const k=sm(u);f.x=mix(f.x0,to[0],k);f.z=mix(f.z0,to[2],k);f.y=6.5*k;f.tip=-.35*k;g.sway=mix(g.sway,-s,.08);}},{d:.2,p:{[LEAN]:-.16}},
   {d:.2,e:'in',p:{...both(8.5,11,2),[LEAN]:.2,[DUCK]:1.1,[GAPE]:.2},go:u=>{f.y=6.5*(1-u*u);f.tip=-.35*(1-u);},at:()=>{f.y=f.tip=0;f.t=-1;g.still=false;g.last=f;g.since=0;thump(f.x,f.z,1.35);quake(1*near(f.x,f.z));dust(f.x,0,f.z,14,3,15,1.5,1.7);g.ring={x:f.x,z:f.z,t:elapsed};
     const d=Math.hypot(bird.x-f.x,bird.z-f.z);if(bird.y<10&&d<24){const n=unit([bird.x-f.x,8,bird.z-f.z]);if(d<9)smack(n,'STAMP!','Jättens fot vann.');else{bird.vy+=9*(1-d/30);shake=Math.max(shake,.6);}}}},{d:.8,p:{...REST}}],{turn:true});}
 // The bird is struck: it costs a feather, and off it goes.
 function smack(n,word,cause){const b=bird;if(state!=='play'||shield>0)return;bump();burst({from:900,to:60,q:1,gain:1.2,attack:.002,dur:.3});b.y=Math.max(1.5,b.y);slowDown(.35,.35);hurt(word,{n,depth:.1,cause},true);if(state!=='play')return;
  const f=[n[0]*.9,0,n[2]*.9];b.vy=Math.max(b.vy,3+7*Math.max(0,n[1]));b.stumble=stumbleTime;b.off={n,out:24,to:Math.atan2(f[0]||Math.sin(b.angle),f[2]||Math.cos(b.angle))};b.speed=Math.max(b.speed,17);}
 // ---- The letters. One is hit: he feels it.
 const lits=()=>G.lit.reduce((n,v)=>n+(v?1:0),0),SAY=['AJ! MITT F!','INTE I:ET!','VEM SA NÅT?!','SLUTA STAVA!'];
 function runeHit(k,p,at){const g=G;g.lit[k]=elapsed;const n=lits(),r=RUNES[k];award(100,'RUNAN PÅ '+['BRÖSTET','RYGGEN','AXELN','NÄVEN'][k],p||null,at[1],[at[0],at[1]+3,at[2]]);bubble(at[0],at[1]+4,at[2],SAY[n-1]);[392,494,587,784].slice(0,n).forEach((f,i)=>{tone(f,f,.5,'triangle',.09,i*.07);tone(f*2,f*2,.35,'sine',.05,i*.07);});
  quake(.6);dust(at[0],at[1],at[2],6,1.6,5,2,1.2,[.25,1,1.2],.5);stones(at[0],at[1],at[2],6,.5,6,5,SKIN);hud();if(feathers<3)feathers++;if(n===4){win();return;}g.anger=n;g.quick=1+.13*n;g.cool=1.6;g.halt=true;g.blow=0;g.hold=0;g.still=false;for(const f of g.feet)if(f.t<0)f.y=f.tip=0;
  const s=Math.random()<.5?1:-1;act('aj',[{d:.28,e:'out',p:{[LEAN]:-.3,[ROLL]:s*.16,[TWIST]:s*.3,[DUCK]:1.3,[GAPE]:1,[NOD]:-.45,...both(8.5,19,4),...curl(.2)},at:()=>roar(1,64+8*n)},{d:1.15,e:'lin',p:{[LEAN]:-.18,[ROLL]:-s*.05,[DUCK]:.6,[GAPE]:.95,[NOD]:-.35},go:()=>{g.tilt=.09*Math.sin(elapsed*31);}},{d:.6,p:{...REST,...curl(1)},on:()=>{g.tilt=0;}}]);}
 function tellHit(b,x,y,z,p){ // a drop has landed on him
  const g=G,q=local(b,x,y,z);splashAt(x,y,z,p.big?7:3,p);splat(x,y,z,p.big);if(g.mess.length>=(fastest?14:36))g.mess.shift();g.mess.push({b,q,r:(p.big?.85:.45)*(1+.012*clamp(p.alt-y,0,60)),n:p.seed,t:elapsed,hot:p.hot});
  if(g.phase!=='fight')return;for(const [k,r] of RUNES.entries()){if(g.lit[k])continue;const c=world(r.b,...r.o);if(Math.hypot(c[0]-x,c[1]-y,c[2]-z)<r.near){runeHit(k,p,c);return;}}
  if(elapsed-(g.moan??-9)>4){g.moan=elapsed;tone(95,60,.35,'sawtooth',.12*near(g.x,g.z));}}
 // How near a point is to him: which part, how far inside it, and which way out.
 const touchAt={rod:null,d:0,n:[0,1,0]};
 function inside(x,y,z,r,A=M){const g=G;if(!g||Math.abs(x-g.x)>24||Math.abs(z-g.z)>24||y>42)return null;let deep=0,hit=null;
  for(const q of RODS){const a=world(q[0],...q[1],A),b=world(q[0],...q[2],A),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],t=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz),0,1),ux=x-a[0]-dx*t,uy=y-a[1]-dy*t,uz=z-a[2]-dz*t,d=Math.hypot(ux,uy,uz),k=q[3]+r-d;if(k>deep){deep=k;hit=q;touchAt.rod=q;touchAt.d=k;touchAt.n=d>.01?[ux/d,uy/d,uz/d]:[0,1,0];}}return hit?touchAt:null;}
 // ---- How it goes. rise → fight → win → stone, or, when the church has had enough, laugh → sink.
 const HUDCSS='#finnhud{position:fixed;left:50%;bottom:calc(16*var(--u));transform:translateX(-50%);display:grid;justify-items:center;gap:calc(5*var(--u));z-index:4;pointer-events:none;opacity:0;transition:opacity .35s;font-family:var(--skylt)}#finnhud.on{opacity:1}#finnhud .runor{display:flex;gap:calc(5*var(--u))}#finnhud .runor i{display:grid;place-items:center;width:calc(33*var(--u));height:calc(37*var(--u));border-radius:calc(6*var(--u));background:#2b3236;color:#59646a;font:800 calc(26*var(--u))/1 var(--skylt);font-style:normal;box-shadow:inset 0 0 0 calc(2*var(--u)) #59646a}#finnhud .runor i.on{background:#0d5a68;color:#c9fbff;box-shadow:inset 0 0 0 calc(2*var(--u)) #7df1ff,0 0 calc(14*var(--u)) #38d9ee;animation:finnpop .5s ease-out}@keyframes finnpop{0%{transform:scale(1.9)}60%{transform:scale(.92)}100%{transform:none}}#finnhud .kyrka{--r:calc(6*var(--u));--o:calc(2*var(--u));--b:calc(1.5*var(--u));display:flex;align-items:center;gap:calc(9*var(--u));height:calc(30*var(--u));padding:0 calc(12*var(--u));font-size:calc(15*var(--u))}#finnhud .kyrka u{display:block;width:calc(170*var(--u));height:calc(10*var(--u));border-radius:calc(5*var(--u));background:#0006;overflow:hidden;text-decoration:none}#finnhud .kyrka b{display:block;height:100%;background:#fff;border-radius:inherit}#finnhud.illa .kyrka b{background:#ffd23a}#finnhud.kris .kyrka b{background:#ff5a45}#finnhud.stot .kyrka{animation:finnstot .3s}@keyframes finnstot{0%,60%{transform:translate(calc(-3*var(--u)),calc(2*var(--u)))}30%,90%{transform:translate(calc(3*var(--u)),0)}100%{transform:none}}body:has(#finnhud.on) :is(#goal,#goal-list){opacity:0!important}.tall #finnhud{left:auto;right:var(--sr);top:calc(var(--st) + 50*var(--u));bottom:auto;transform:none;gap:calc(3*var(--u))}.tall #feedback.on~#finnhud,.tall #warn.on~#finnhud{opacity:0}.tall #finnhud .runor i{width:calc(25*var(--u));height:calc(26*var(--u));font-size:calc(19*var(--u))}.tall #finnhud .kyrka{height:calc(22*var(--u));padding:0 calc(9*var(--u));font-size:calc(12.5*var(--u))}.tall #finnhud .kyrka u{width:calc(96*var(--u));height:calc(8*var(--u))}';
 let box=null,shown='';
 function hud(){const on=!!G&&G.phase==='fight'&&(state==='play'||state==='pause'),key=on?G.lit.map(v=>v?1:0).join('')+Math.ceil(G.church*100)+(elapsed-G.struck<.3):'';if(key===shown)return;shown=key;
  if(!box){if(!on)return;const st=document.createElement('style');st.textContent=HUDCSS;document.head.append(st);box=document.createElement('div');box.id='finnhud';box.className='hud';box.innerHTML='<div class="runor">'+RUNES.map(()=>'<i>_</i>').join('')+'</div><div class="kyrka skylt">Domkyrkan<u><b></b></u></div>';document.body.append(box);}
  box.classList.toggle('on',on);if(!on)return;for(const [k,el] of [...box.firstChild.children].entries()){const l=!!G.lit[k];if(l!==el.classList.contains('on')){el.classList.toggle('on',l);el.textContent=l?RUNES[k].ch:'_';}}
  const c=G.church;box.querySelector('b').style.width=Math.ceil(c*100)+'%';box.classList.toggle('illa',c<.55&&c>=.25);box.classList.toggle('kris',c<.25);box.classList.toggle('stot',elapsed-G.struck<.3);}
 function wake(){if(G&&G.phase!=='stone'||state!=='play'||racing)return false;
  const [x,z]=HOME,yaw=Math.atan2(way.P[0][0]-x,way.P[0][1]-z),c=Math.cos(yaw),s=Math.sin(yaw),foot=o=>({x:x+c*o*2.7,z:z-s*o*2.7,y:0,yaw,tip:0,t:-1});bits=[];shots=[];
  G={phase:'rise',t:0,n:++serial,x,z,yaw,yawV:0,v:0,s:-LEAD,goal:-LEAD,px:x,pz:z,py:-22,hip:12.5,dy:-36,sway:0,feet:[foot(1),foot(-1)],last:null,since:0,steps:0,quick:1,anger:0,lit:[0,0,0,0],church:1,struck:-9,mess:[],act:null,beats:0,left:0,next:0,stop:way.stops[0],cool:7,blow:0,hold:0,throws:0,still:false,halt:false,ring:null,at:elapsed,frozen:0,tilt:0};
  for(const k in REST)pose[k]=base[k]=REST[k];Object.entries({...both(3.5,-12,2),...curl(.2)}).forEach(([k,v])=>pose[k]=v);past.n=0;bones();boom(1);quake(.5);
  if(elapsed>2)banner('Marken skakar','Något vaknar vid Krafts torg','alert',3);return true;}
 function rising(dt){const g=G,t=g.t,[x,z]=HOME;
  if(!g.cue)g.cue=0;const cue=(k,at,f)=>{if(g.cue===k&&t>=at){g.cue++;f();}},k=t<1.6?0:t<3?.42*sm((t-1.6)/1.4):t<3.5?.42:.42+.58*sm((t-3.5)/2.6);g.dy=-36*(1-k);
  if(t<6)quake((.12+.2*(t<1.6?t/1.6:1))*near(x,z));if(Math.floor(t*7)!==Math.floor((t-dt)*7)&&t<6.2){const a=Math.random()*tau,r=3+4*Math.random();dust(x+Math.sin(a)*r,0,z+Math.cos(a)*r,2,2.4,4,3.5,2);stones(x+Math.sin(a)*r,.4,z+Math.cos(a)*r,2,.7,4,9,earth);}
  cue(0,.5,()=>{boom(1);grind(1);for(const c of cars)if(c.parked&&Math.hypot(c.x-x,c.z-z)<70&&!alarms.has(c.id)&&hash(c.x,c.z,5)<.5)alarms.set(c.id,elapsed+hash(c.x,c.z,6)*1.5);});
  cue(1,1.6,()=>{boom(1.3);dust(x,0,z,16,4,9,7,2.6);stones(x,.5,z,12,1.1,8,12,earth);act('upp',[{d:1.3,e:'out',p:{...both(4.6,14,3),...curl(0),...palm(1),[GAPE]:.2,[NOD]:-.4}},{d:.55,e:'in',p:{...both(7.5,1.4,7),[LEAN]:.35},at:()=>{thump(...(()=>{const p=fromBody(7.5,0,7);return [p[0],p[2]];})(),.9);thump(...(()=>{const p=fromBody(-7.5,0,7);return [p[0],p[2]];})(),.9);}},{d:2.4,p:{...both(7.8,3,6.5),[LEAN]:.75,[DUCK]:4}},{d:1.1,p:{...REST,[LEAN]:-.05,[NOD]:0}},
    {d:.5,p:{...both(9.5,24,2),[LEAN]:-.25,[DUCK]:.8,[NOD]:-.5,[GAPE]:1,...curl(1)},at:()=>{roar(1.2,56,2.2);quake(.7);banner('Jätten Finn','Säg hans namn: bajsa på runorna!','alert',4.2);}},{d:1.7,e:'lin',p:{[LEAN]:-.2,[DUCK]:.5},go:()=>{g.tilt=.07*Math.sin(elapsed*29);quake(.3*near(x,z));}},{d:.7,p:{...REST},on:()=>{g.tilt=0;}}]);});
  cue(2,3.5,()=>{grind(1);boom(1);});cue(3,6,()=>{dust(x,0,z,14,4,10,3,2.4);boom(.9);});if(t>6&&!g.act&&g.cue>3){g.phase='fight';g.goal=0;g.dy=0;hud();}}
 function lose(){const g=G;if(g.phase!=='fight')return;g.phase='laugh';g.t=0;g.halt=true;g.blow=g.hold=0;hud();banner('Finn vann','Kyrkan står kvar. Men snett.','alert',4.5);
  const ha=k=>()=>{[0,1].forEach(i=>tone(150-6*k,88,.17,'sawtooth',.3*near(g.x,g.z),i*.02));burst({type:'bandpass',from:520,to:240,q:3,gain:.8*near(g.x,g.z),attack:.02,dur:.18});};
  act('skratt',[{d:.8,p:{...both(5.2,14,2.2),...curl(1),[LEAN]:-.2,[NOD]:-.4,[GAPE]:.6}},...Array.from({length:8},(_,k)=>[{d:.17,p:{[GAPE]:1,[LEAN]:-.28,[DUCK]:0},on:ha(k)},{d:.17,p:{[GAPE]:.35,[LEAN]:-.16,[DUCK]:.5}}]).flat(),{d:1,p:{...REST}}]);}
 function win(){const g=G;g.phase='win';g.t=0;g.act=null;g.halt=true;g.still=true;g.blow=0;g.frozen=elapsed+STIFF;g.v=0;if(g.hold){cast([g.x,30,g.z],g.hold);g.hold=0;}wonNow=true;save.put('finn',{won:(save.json('finn',{}).won||0)+1,at:Date.now()});hud();
  // One last try to hold his ears, and in the middle of it he stops.
  act('nej',[{d:STIFF+.1,e:'out',p:{...both(4.6,28.5,4.5),...curl(.1),...palm(.2),[LEAN]:-.2,[ROLL]:.1,[TWIST]:-.12,[DUCK]:1.2,[GAPE]:1,[NOD]:-.32}}]);roar(.9,84,.8);
  slowDown(.3,.7);shake=Math.max(shake,1);banner('FINN!','Han hörde sitt namn och blev till sten','fest',6);
  // A choir: four voices, and then a brighter chord on top of it.
  for(const [d,ch,w] of [[0,[131,196,262,330,392],2.6],[1.5,[147,220,294,370,440],2.4],[2.9,[98,196,294,392,494,587,784],4.6]])for(const [i,f] of ch.entries())for(const [m,ty,v] of i%2?[[1,'triangle',.055]]:[[1,'triangle',.05],[1.006,'sawtooth',.018]])tone(f*m,f*m,w,ty,v,d+.12*Math.random());churchBell();rumble(1,1,500);
  for(let k=0;k<6;k++)burst({type:'bandpass',from:1500+500*k,to:500,q:4,gain:.35*near(g.x,g.z),dur:.3,delay:.4+k*.5});}
 const FREEZE=4.2,STIFF=.75;
 function choose(dt){ // what comes next, whenever his hands are free
  const g=G,b=bird,q=inBody(b.x,b.y,b.z),d=Math.hypot(q[0],q[2]),dive=heldBy(b)||state!=='play';g.cool-=dt;
  if(g.act)return;g.halt=false;
  const seen=q[2]>-9||d<13;if(g.cool<=0&&!dive&&d<120&&!g.feet.some(f=>f.t>=0&&f.far>2&&f.t<.0)){
   if(d<23&&b.y>7&&b.y<37&&seen){g.cool=8.6-g.anger*.8;g.halt=true;swat(q[0]>=0?1:-1);return;}
   if(d<19&&b.y<=9){g.cool=8.6-g.anger*.8;g.halt=true;g.wait=stomp;return;}
   if(d>30&&d<115&&seen&&b.y<75&&g.lob<elapsed){g.cool=8.6-g.anger*.8;g.lob=elapsed+Math.max(6,13-2*g.anger);g.halt=true;hurl();return;}}
  const at=way.stops[g.next%way.stops.length],S=at.s+Math.floor(g.next/way.stops.length)*way.len;g.stop=at;
  if(g.s<S-.3){g.goal=S;return;}
  if(g.v<.15&&Math.abs(turnTo(g.yaw,at.yaw))<.16&&!g.feet.some(f=>f.t>=0)){if(g.left<=0){g.left=4+g.next%2;}if(g.left===1){g.left=0;g.next++;pound();}else{g.left--;pound();}}}
 function update(dt){
  const g=G;if(!g)return;g.t+=dt;if(g.phase==='stone'){stay();return;}
  if(g.phase==='win'){if(elapsed<g.frozen){acting(dt);bones();keep();hud();}if(g.t>FREEZE+STIFF){g.phase='stone';g.t=0;stay();}if(Math.floor(g.t*5)!==Math.floor((g.t-dt)*5)&&g.t>STIFF){const y=34*Math.max(0,g.t-STIFF)/FREEZE,a=Math.random()*tau;dust(g.x+Math.sin(a)*3,y,g.z+Math.cos(a)*3,2,1.6,2.5,.5,1.4);stones(g.x+Math.sin(a)*3,y,g.z+Math.cos(a)*3,1,.4,3,1,STONE1);quake(.16*near(g.x,g.z));}stay();return;}
  if(g.phase==='rise')rising(dt);else if(g.phase==='fight'){g.lob??=elapsed+9;if(g.wait&&!g.feet.some(f=>f.t>=0)&&g.v<.5){const f=g.wait;g.wait=null;f();}else if(!g.wait)choose(dt);}
  else if(g.phase==='laugh'){if(!g.act){g.phase='sink';g.t=0;grind(1);act('ner',[{d:4,p:{...both(9,26,1),...curl(0),[GAPE]:.6,[NOD]:-.3}}]);}}
  else if(g.phase==='sink'){g.dy=-38*sm(g.t/4.5);quake(.25*near(g.x,g.z));if(Math.floor(g.t*8)!==Math.floor((g.t-dt)*8))dust(g.x,0,g.z,2,4,7,3,2);if(g.t>4.6){dust(g.x,0,g.z,12,4,9,3,2.4);G=null;hud();return;}}
  // On his way: he gets going slowly, stops in time, and turns like a ship.
  const go=g.phase==='fight'&&!g.halt&&!g.act&&!g.wait,left=g.goal-g.s,most=go?Math.min(4.9*g.quick,Math.sqrt(Math.max(0,3*left))):0;g.v+=clamp(most-g.v,-3.2*dt,1.7*dt);if(g.v<.02&&!go)g.v=0;g.s=Math.min(g.s+g.v*dt,Math.max(g.goal,g.s));if(g.v>0||g.phase==='fight'){const p=along(g.s);g.x=p[0];g.z=p[1];}
  let to=g.yaw;if(g.phase==='fight'){const b=Math.atan2(bird.x-g.x,bird.z-g.z);if(g.act&&g.act.turn||g.wait)to=b;else if(left>1.5||g.v>.6)to=along(g.s+3.5)[2];else if(!g.act||g.act.name==='slå'||g.act.name==='skaka')to=g.stop.yaw;}
  const off=turnTo(g.yaw,to),w=clamp(off*1.6,-.85*g.quick,.85*g.quick);g.yawV+=clamp(w-g.yawV,-1.6*dt,1.6*dt);g.yaw+=g.yawV*dt;
  // What his body does when nothing else is asked of it: the arms swing against the legs, the trunk turns with them, he breathes and keeps an eye on the bird.
  const s=Math.sin(g.yaw),c=Math.cos(g.yaw),f=g.feet,sw=clamp(((f[0].x-f[1].x)*s+(f[0].z-f[1].z)*c)/7.5,-1,1),mv=Math.min(1,g.v/3),br=Math.sin(elapsed*1.3);
  if(!g.act){for(const k in REST)base[k]=REST[k];base[RZ]+=-5*sw*mv;base[LZ]+=5*sw*mv;base[RY]+=1.3*Math.abs(sw)*mv+.12*br;base[LY]+=1.3*Math.abs(sw)*mv+.12*br;base[TWIST]=-.2*sw*mv;base[LEAN]=.06+.1*mv+.012*br;base[DUCK]=.25*mv+.1*g.anger;base[GAPE]=.08+.06*br+.06*g.anger;base[RC]=base[LC]=.55+.12*g.anger;}
  acting(dt);if(!G)return;if(!g.act){const k=1-Math.exp(-dt*4.5);for(let i=0;i<17;i++)if(i!==LOOK&&i!==NOD)pose[i]+=(base[i]-pose[i])*k;}
  {const q=inBody(bird.x,bird.y,bird.z),d=Math.hypot(q[0],q[2]),see=g.phase==='fight'&&d<90&&(!g.act||g.act.turn||g.act.name==='slå'),a=see?clamp(Math.atan2(q[0],q[2]),-1.1,1.1)-pose[TWIST]:0,e=see?clamp(-Math.atan2(q[1]-26,d),-.6,.6):0,k=1-Math.exp(-dt*3.2);pose[LOOK]+=(clamp(a,-1.2,1.2)-pose[LOOK])*k;if(!g.act)pose[NOD]+=(e-pose[NOD])*k;}
  walk(dt);bones();keep();meet();if(shots.length)flying();if(bits.length&&elapsed-bits[0].t>5)bits=bits.filter(b=>elapsed-b.t<b.life);hud();}
 function stay(){meet();if(shots.length)flying();if(bits.length&&elapsed-bits[0].t>5)bits=bits.filter(b=>elapsed-b.t<b.life);}
 const runeWas=RUNES.map(()=>({x:0,y:0,z:0,t:-9,n:0}));
 // The bird against him, the wind of his hand, and the drops on their way down.
 function meet(){
  const g=G,b=bird;if(state!=='play'||typeof probe!=='undefined'&&probe)return;
  if(g.blow&&!g.smacked){const H=g.blow>0?HR:HL,p=world(H,0,-2.4,0),v=g.handWas&&g.handWas[3]===H?[p[0]-g.handWas[0],p[1]-g.handWas[1],p[2]-g.handWas[2]]:[0,0,0],l=Math.hypot(...v)||1,d=Math.hypot(p[0]-b.x,p[1]-b.y,p[2]-b.z);g.handWas=[...p,H];
   if(d<4.1&&l>.05){g.smacked=true;smack([v[0]/l,Math.max(.15,v[1]/l),v[2]/l],'SMACK!','Jätten Finn vann.');return;}
   if(d<17&&l>.05){const k=(1-d/17)*.55;b.x+=v[0]*k;b.z+=v[2]*k;b.y=Math.max(1,b.y+v[1]*k*.6);b.vb=(b.vb??b.bank)+(1-d/17)*.12*Math.sin(elapsed*40);if(!g.wind||elapsed-g.wind>2){g.wind=elapsed;whoosh();quake(.55);shed(3,0);}}}
  else if(!g.blow){g.smacked=false;g.handWas=null;}
  const q=inside(b.x,b.y,b.z,.35);if(q){const n=q.n.slice(),v=forwardSpeed(),into=-(Math.sin(b.angle)*v*n[0]+b.vy*n[1]+Math.cos(b.angle)*v*n[2]),was=shield;
   if(into<13)shield=Math.max(shield,.01); // who brushes against him, or is pushed by him as he turns, is thrown off and keeps the feather
   if(touch({n,depth:q.d,cause:g.phase==='stone'?'Statyn vann.':'Jätten Finn vann.'},2.2))return;if(into<13)shield=was;}
  // What was let go with the ring on a letter goes along with that letter, as it does with a car.
  for(const [k,r] of RUNES.entries()){const c=world(r.b,...r.o),w=runeWas[k];if(w.n===g.n&&elapsed-w.t<.05)for(const p of drops)if(p.rune===k){p.x+=c[0]-w.x;p.y+=c[1]-w.y;p.z+=c[2]-w.z;}w.x=c[0];w.y=c[1];w.z=c[2];w.t=elapsed;w.n=g.n;}
  if(drops.length)drops=drops.filter(p=>{const a=at(p,p.age),d=at(p,Math.min(p.age+1/60,p.end));if(Math.abs(a[0]-g.x)>24||Math.abs(a[2]-g.z)>24||a[1]>42)return true;for(const f of [.5,1]){const x=mix(a[0],d[0],f),y=mix(a[1],d[1],f),z=mix(a[2],d[2],f),h=inside(x,y,z,.12);if(h){const k=h.d-.12;tellHit(h.rod[0],x+h.n[0]*k,y+h.n[1]*k,z+h.n[2]*k,p);return false;}}return true;});}
 // ---- The last seconds of it, for the replay.
 const PAST=300,past={n:0,at:new Float64Array(PAST),m:new Float64Array(PAST*NB*12),h:new Int8Array(PAST)};
 function keep(){if(halfStep)return;const i=past.n++%PAST;past.at[i]=elapsed;past.h[i]=G.hold;past.m.set(M,i*NB*12);}
 function poseAt(){if(!past.n||G.phase==='stone')return M;let best=past.n-1;if(elapsed>=past.at[best%PAST]-.001)return M;const first=Math.max(0,past.n-PAST);while(best>first&&past.at[best%PAST]>elapsed)best--;shownHold=past.h[best%PAST];return past.m.subarray(best%PAST*NB*12,(best%PAST+1)*NB*12);}
 let shownHold=0;
 // ---- The picture. The skin is written into a batch of its own, turned part by part; once he is stone it is left as it is.
 const skin=triBatch(0),models=[];let tintNow=[1,1,1],skinKey='';
 skin.draw=function(){if(!this.n)return;gl.bindVertexArray(this.vao);gl.vertexAttrib4f(4,0,0,0,0);gl.vertexAttrib3f(5,1,1,1);gl.vertexAttrib4f(6,tintNow[0],tintNow[1],tintNow[2],0);gl.vertexAttrib4f(7,0,0,0,0);gl.drawArrays(gl.TRIANGLES,0,this.n);};solidScene.push(skin);shadowCasters.push(skin);
 const STONE1=rgb('#8d9294'),CRACK=rgb('#23272a');
 function fillSkin(A,low){
  const m=models[low?1:0]||(models[low?1:0]=model(low)),set1=G.frozen?elapsed-G.frozen:-1,front=set1<0?-99:-2+38*set1/FREEZE;skin.n=0;skin.reserve(m.count*3+700);const D=skin.data;let o=0;
  for(let b=0;b<NB;b++){const {p,n,c}=m[b],k=b*12,a0=A[k],a1=A[k+1],a2=A[k+2],b0=A[k+3],b1=A[k+4],b2=A[k+5],c0=A[k+6],c1=A[k+7],c2=A[k+8],x=A[k+9],y=A[k+10],z=A[k+11];
   for(let i=0;i<p.length;i+=3){const u=p[i],v=p[i+1],w=p[i+2],e=n[i],f=n[i+1],g=n[i+2],Y=y+a1*u+b1*v+c1*w;D[o]=x+a0*u+b0*v+c0*w;D[o+1]=Y;D[o+2]=z+a2*u+b2*v+c2*w;D[o+3]=a0*e+b0*f+c0*g;D[o+4]=a1*e+b1*f+c1*g;D[o+5]=a2*e+b2*f+c2*g;
    let r=c[i],q=c[i+1],s=c[i+2];if(front>Y-2){const t=Math.min(1,(front-Y+2)/2),l=Math.min(1,.42+(r+q+s)*1.15),h=(i*7919%97)/97,d=h>.93?.45:1,edge=t<1?.5:0;r=r+(STONE1[0]*l*d-r)*t+edge*.5;q=q+(STONE1[1]*l*d-q)*t+edge*.9;s=s+(STONE1[2]*l*d-s)*t+edge;}
    D[o+6]=r;D[o+7]=q;D[o+8]=s;D[o+9]=1;D[o+10]=0;D[o+11]=0;o+=12;}}
  skin.n=o/12;if(set1>.3)for(const k of m.cracks)for(let i=0;i<k.p.length;i+=3){const w=world(k.b,k.p[i],k.p[i+1],k.p[i+2],A);if(i%9===0&&front<w[1]+1){i+=6;continue;}skin.vert(w[0],w[1],w[2],0,1,0,CRACK[0],CRACK[1],CRACK[2],1);}skin.upload();}
 rehearsals.push([()=>{models[1]||=model(true);if(!gfx)models[0]||=model(false);return null;}]); // (he is hewn while the menu is up: it takes too long to be done when he wakes)
 const pigeons=[[HEAD,-.5,6,.2,0],[HEAD,.9,5.8,-.6,.9],[TOR,4.6,10.4,.6,-.5],[TOR,6.3,10.3,-.3,2.2],[TOR,2.7,10.1,-.5,.4],[HEAD,0,3.7,3.8,.1],[TOR,-3.4,10.3,.5,-1]];
 workshop.fill(()=>{
  const g=G;if(!g||elapsed<g.at-1){skin.n=0;skinKey='';return;}
  const far=Math.hypot(g.x-camera.x,g.z-camera.z),lim=[420,330,260][gfx];if(far>lim){skin.n=0;skinKey='';return;}
  drawBits();for(const s of shots)drawShot(s);
  if(g.phase==='rise'||g.at+40>elapsed||Math.hypot(HOME[0]-camera.x,HOME[1]-camera.z)<160)drawHole();
  const casts=!fastest&&far<110;if(!inView(g.x,15,g.z,24)&&!casts){skin.n=0;skinKey='';return;}
  shownHold=g.hold;const A=poseAt(),low=fast||far>130,key=g.phase==='stone'&&elapsed-g.frozen>FREEZE+.5?g.n+(low?'l':'h'):'';if(!key||key!==skinKey){fillSkin(A,low);skinKey=key;}
  const hurtAt=Math.max(...g.lit),fl=hurtAt&&elapsed-hurtAt<.5&&elapsed>=hurtAt?1+1.6*(1-(elapsed-hurtAt)/.5):1;tintNow[0]=mix(fl,1,.5);tintNow[1]=tintNow[2]=fl;
  const stone=g.frozen&&elapsed>=g.frozen?elapsed-g.frozen:-1;
  // the letters and the eyes
  const m=models[low?1:0],pulse=1+.35*Math.sin(elapsed*4.2);
  for(const [k,s] of m.signs.entries()){const l=g.lit[k]&&elapsed>=g.lit[k]?elapsed-g.lit[k]:-1;if(g.phase==='rise'&&g.t<6||g.phase==='laugh'||g.phase==='sink')continue;let q=l<0?pulse:l<.6?4.5*(1-l/.6)+.2:0;if(stone>=0)q=Math.max(0,1.6*(1-stone/5));if(q<=0)continue;const C=l>=0?[1.1*q,1*q,.5*q]:[.09*q,.95*q,1.15*q],o=s.b*12,p=s.p;
   for(let i=0;i<p.length;i+=3){const w=world(s.b,p[i],p[i+1],p[i+2],A);aglow.vert(w[0],w[1],w[2],0,1,0,C[0],C[1],C[2]);}
   if(!fastest){const R=RUNES[k],w=world(R.b,...R.o.map((v,i)=>v+R.n[i]*.8),A),nx=A[o]*R.n[0]+A[o+3]*R.n[1]+A[o+6]*R.n[2],ny=A[o+1]*R.n[0]+A[o+4]*R.n[1]+A[o+7]*R.n[2],nz=A[o+2]*R.n[0]+A[o+5]*R.n[1]+A[o+8]*R.n[2],face=((camera.x-w[0])*nx+(camera.y-w[1])*ny+(camera.z-w[2])*nz)/Math.hypot(camera.x-w[0],camera.y-w[1],camera.z-w[2]),h=.04*sm((face-.3)*1.7);if(h>.004)halo(w,R.k*(.85+.06*pulse),[C[0]*h,C[1]*h,C[2]*h]);}}
  if(stone<3.4){const e=g.phase==='rise'?sm((g.t-3.6)/1):stone>=0?1-stone/3.4:1,a=g.anger/3,C=[1.25*e,mix(.62,.1,a)*e,.03*e];for(const s of [-1,1]){const w=world(HEAD,s*.98,3.3,2.52,A),n=low?6:9,o=HEAD*12;for(let i=0;i<n;i++){const p=[0,i,i+1].map((q,j)=>j?[Math.cos(q*tau/n)*.46,Math.sin(q*tau/n)*.3]:[0,0]);for(const [x,y] of p){const v=world(HEAD,s*.98+x,3.3+y-s*x*.0+(-.22*s*x),2.56,A);aglow.vert(v[0],v[1],v[2],0,1,0,C[0],C[1],C[2]);}}if(!fastest&&(camera.x-w[0])*A[o+6]+(camera.y-w[1])*A[o+7]+(camera.z-w[2])*A[o+8]>0)halo(w,1.5,[C[0]*.09,C[1]*.09,C[2]*.09]);}}
  // what the bird has left on him: it goes with the part, and has begun to run
  for(const q of g.mess){if(elapsed<q.t)continue;const o=q.b*12,c=world(q.b,...q.q,A);let n=unit([c[0]-A[o+9],0,c[2]-A[o+11]]);{const R=RODS.filter(r=>r[0]===q.b);let bestD=1e9;for(const r of R){const a=r[1],b=r[2],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],t=clamp(((q.q[0]-a[0])*d[0]+(q.q[1]-a[1])*d[1]+(q.q[2]-a[2])*d[2])/dot(d,d),0,1),v=[q.q[0]-a[0]-d[0]*t,q.q[1]-a[1]-d[1]*t,q.q[2]-a[2]-d[2]*t],l=Math.abs(Math.hypot(...v)-r[3]);if(l<bestD){bestD=l;const e=unit(v);n=[A[o]*e[0]+A[o+3]*e[1]+A[o+6]*e[2],A[o+1]*e[0]+A[o+4]*e[1]+A[o+7]*e[2],A[o+2]*e[0]+A[o+5]*e[1]+A[o+8]*e[2]];}}}
   blobOf(c,n,q);}
  if(shownHold){const a=world(HR,0,-2,0,A),b=world(HL,0,-2,0,A),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,z=(a[2]+b[2])/2;thing(shownHold,x,y+(shownHold===2?.6:1),z,g.yaw+Math.PI/2,0,1);}
  if(fastest)for(const f of g.feet)blob(f.x,.06,f.z,2.6,3.6,f.yaw,.75);if(fastest)blob(g.px+shadeX*7,.05,g.pz+shadeZ*7,5,10,shadeYaw,.5);
  if(g.ring){const t=elapsed-g.ring.t;if(t>=0&&t<.7&&!fastest){const n=22,r=3+30*t,w=2.2,a=.4*(1-t/.7);for(let i=0;i<n;i++){const p=i*tau/n,q=p+tau/n,P=(s,R)=>[g.ring.x+Math.sin(s)*R,.35,g.ring.z+Math.cos(s)*R];for(const [v,al] of [[P(p,r),a],[P(q,r),a],[P(q,r+w),.001],[P(p,r),a],[P(q,r+w),.001],[P(p,r+w),.001]])veil.vert(v[0],v[1],v[2],0,1,0,dustCol[0],dustCol[1],dustCol[2],al);}}}
  // birds come to sit on the stone, and paper falls
  if(stone>2.5){paper(stone-2.5);
   for(const [k,q] of pigeons.entries()){const t=stone-4.4-k*.55;if(t<0)continue;const p=world(q[0],q[1],q[2],q[3],A),a=k*2.1+.6,u=1-sm(t/2.4),yaw=q[4]+g.yaw,scale1=2.1;if(u>0){const x=p[0]+Math.sin(a)*34*u,z=p[2]+Math.cos(a)*34*u;MESH.birds.pigeon.add(x,p[1]+.35+16*u*u,z,Math.atan2(p[0]-x,p[2]-z)-Math.PI/2,scale1,scale1,scale1,WHITE,0,elapsed*(19-8*(1-u)),.8,0,0);}else MESH.birds.pigeonSits.add(p[0],p[1]-.1,p[2],yaw+.3*Math.sin(Math.floor(elapsed*.7+k)*3),scale1,scale1,scale1,WHITE,0,0,0,.28*Math.max(0,Math.sin(elapsed*1.7+k*2.3)-.6));}}
 });
 // Paper by the armful, in sheets that suit his size: up over his head and down round him.
 const PAPER=['#e0452e','#f0c22e','#2f8fa0','#3c9a4c','#d0366f','#f4f1e6'].map(rgb);
 function paper(t){if(t>9)return;const g=G,n=fastest?45:fast?90:150;for(let k=0;k<n;k++){const a=hash(g.n,k,1)*tau,T=t-1.6*hash(g.n,k,5)*(k%3),v=9+10*hash(g.n,k,3);if(T<0)continue;const r=(3+13*hash(g.n,k,2))*(1-Math.exp(-T*1.1)),h=T<v/9?v*T-4.5*T*T:v*v/18-(2.2+1.4*hash(g.n,k,4))*(T-v/9),y=26+h;if(y<.1)continue;const f=Math.sin(T*4+k*2.1);MESH.box.add(g.x+Math.sin(a)*r+.7*f,y,g.z+Math.cos(a)*r+.7*Math.cos(T*3.3+k),T*2.6+k,.42,.05+.2*Math.abs(f),.3,PAPER[k%6]);}}
 function halo(c,r,C){const n=fast?8:12,k=camera,rx=k.c,rz=-k.s,ux=k.sp*k.s,uy=k.cp,uz=k.sp*k.c,put=(q,R,m)=>{const p=Math.cos(q)*R,s=Math.sin(q)*R;glow.vert(c[0]+rx*p+ux*s,c[1]+uy*s,c[2]+rz*p+uz*s,0,1,0,C[0]*m,C[1]*m,C[2]*m);};
  for(let i=0;i<n;i++){const a=i*tau/n,b=a+tau/n;put(0,0,1);put(a,r*.4,.25);put(b,r*.4,.25);put(a,r*.4,.25);put(a,r,0);put(b,r,0);put(a,r*.4,.25);put(b,r,0);put(b,r*.4,.25);}} // (bright in the middle and gone at the edge)
 function blobOf(c,n,q){const up=Math.abs(n[1])>.9?[1,0,0]:[0,1,0],u=unit(cross(up,n)),w=cross(n,u),N=fastest?5:7,col=q.hot?hotShade[q.n%5]:gooShade[q.n%5],grow=Math.min(1,(elapsed-q.t)*6),r=q.r*grow,P=(i,k,h)=>{const a=i*tau/N,j=.75+.5*hash(q.n,i%N,3),x=Math.cos(a)*r*j*k,y=Math.sin(a)*r*j*k;return [c[0]+u[0]*x+w[0]*y+n[0]*h,c[1]+u[1]*x+w[1]*y+n[1]*h,c[2]+u[2]*x+w[2]*y+n[2]*h];},top=[c[0]+n[0]*.3,c[1]+n[1]*.3,c[2]+n[2]*.3];
  for(let i=0;i<N;i++){const a=P(i,1,-.05),b=P(i+1,1,-.05),o=i*tau/N,e=o+tau/N,na=unit([n[0]+(u[0]*Math.cos(o)+w[0]*Math.sin(o))*.9,n[1]+(u[1]*Math.cos(o)+w[1]*Math.sin(o))*.9,n[2]+(u[2]*Math.cos(o)+w[2]*Math.sin(o))*.9]),nb=unit([n[0]+(u[0]*Math.cos(e)+w[0]*Math.sin(e))*.9,n[1]+(u[1]*Math.cos(e)+w[1]*Math.sin(e))*.9,n[2]+(u[2]*Math.cos(e)+w[2]*Math.sin(e))*.9]);goo.vert(top[0],top[1],top[2],n[0],n[1],n[2],...col);goo.vert(a[0],a[1],a[2],...na,...col);goo.vert(b[0],b[1],b[2],...nb,...col);}
  const run=Math.min(2.6,(elapsed-q.t)*.5)*(.4+hash(q.n,4,4))*Math.max(0,1-Math.abs(n[1])*1.1);if(run>.15){const x=u[0]*r*.16,z=u[2]*r*.16,s=[c[0]+n[0]*.12,c[1],c[2]+n[2]*.12],t=[s[0]-n[0]*n[1]*run,s[1]-run-r*.4,s[2]-n[2]*n[1]*run];goo.vert(s[0]-x,s[1],s[2]-z,...n,...col);goo.vert(s[0]+x,s[1],s[2]+z,...n,...col);goo.vert(t[0],t[1],t[2],...n,...col);}}
 const busLook=()=>bodyOf({id:'finnbuss',bus:true,color:'#4c9f38'});
 function thing(kind,x,y,z,yaw,spin,k){
  if(kind===1){for(const [a,b,c,r] of [[0,0,0,2.3],[.9,.6,.5,1.6],[-.9,-.5,.6,1.7],[.2,-.6,-1,1.6]]){const q=b*Math.cos(spin)-c*Math.sin(spin),w=b*Math.sin(spin)+c*Math.cos(spin);MESH.ball.add(x+(a*Math.cos(yaw)+w*Math.sin(yaw))*k,y+q*k,z+(w*Math.cos(yaw)-a*Math.sin(yaw))*k,yaw+spin,r*k,r*.9*k,r*k,a>.5?PALE:a<-.5?SHADE:SKIN);}return;}
  const l=busLook(),h=1.5;MESH.cars[l.shape][far2(x,z)?1:0].count&&MESH.cars[l.shape][far2(x,z)?1:0].add(x-Math.sin(yaw)*h*Math.sin(spin),y-h*Math.cos(spin),z-Math.cos(yaw)*h*Math.sin(spin),yaw,1,1,1,l.col,l.mat,l.opts+4,0,spin,l.sign);}
 const far2=(x,z)=>fast||(x-camera.x)**2+(z-camera.z)**2>60*60;
 function drawShot(s){const t=elapsed-s.t;if(t<0)return;if(s.end===null||elapsed<s.end){const p=shotAt(s,t);thing(s.kind,p[0],p[1],p[2],s.yaw,t*(s.kind===2?3.1:4.2),1);blob(p[0],.08,p[2],2.8,2.8,0,fastest?.7:-.6);if(!fastest)for(let k=1;k<6;k++){const q=shotAt(s,Math.max(0,t-k*.055));cloud(q[0],q[1],q[2],1.3+.25*k,.3*(1-k/6),dustCol);}}
  else if(s.kind===2&&s.at[1]<2.5){const u=elapsed-s.end,q=u>12?(14-u)/2:1;if(q>0){thing(2,s.at[0],1.5*q,s.at[2],s.yaw,.09,1);smokeColumn(s.at[0],2.4,s.at[2],u,s.t%7,1.3);}}}
 function drawHole(){const g=G,k=g.phase==='rise'?sm(g.t/2.5):1,[x,z]=HOME;MESH.ball.add(x,-.75,z,.4,7.4*k,1.35,7.4*k,earth);for(let i=0;i<(fastest?9:18);i++){const a=i*2.39996,r=(5.6+3*hash(i,1,7))*k,s=(.5+1.1*hash(i,2,7))*k;MESH.ball.add(x+Math.sin(a)*r,s*.25,z+Math.cos(a)*r,a,s*1.2,s*.75,s,i%3?earth:SHADE);}}
 return {wake,update,reset(){G=null;bits=[];shots=[];skin.n=0;past.n=0;hud();},get g(){return G;},get busy(){return !!G&&(G.phase!=='stone'||elapsed-G.frozen<12);},inside,runes:RUNES,world,runeHit,follow(p){if(G.phase!=='fight'||Math.abs(p.x-G.x)>70||Math.abs(p.z-G.z)>70)return;for(let t=.04;t<p.end;t+=.045){const q=at(p,t);if(!inside(q[0],q[1],q[2],.1))continue;RUNES.forEach((r,k)=>{const c=world(r.b,...r.o);if(!G.lit[k]&&Math.hypot(c[0]-q[0],c[1]-q[1],c[2]-q[2])<r.near)p.rune=k;});return;}},stopAt:k=>way.stops[k%way.stops.length].s,poseTris:()=>skin.n/3,won:()=>wonNow||!!save.json('finn',{}).won,
  run:dt=>update(dt),hides:(x,z)=>!!G&&G.phase!=='stone'&&Math.hypot(x-G.x,z-G.z)};
})(M);
// What the others may use: a button, and the wardrobe.
function wakeFinn(){return finnGiant.wake();}
function finnOpen(){return testSite||typeof doneAll==='function'&&doneAll()>=10;}
function finnWon(){return finnGiant.won();}
{
 let asked=false;
 {const old=reset;reset=()=>{finnGiant.reset();asked=false;old();};}
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(state!=='play'||racing||typeof probe!=='undefined'&&probe)return;if(!asked&&elapsed>1.2){asked=true;if(testSite&&location.hash==='#finn')finnGiant.wake();}finnGiant.run(dt);
   // While he is about nothing else begins: no mission, no student parade (and no shower, see lund/vader.js). What has to do with him stands on the signs, and nothing else.
   if(finnGiant.busy){if(job){if(gates)gates.done=elapsed;job=null;}guide||=nextPlace();jobWait=elapsed+.5;flownSince=0;}};}
 // The ring of the sight lies on him when that is where a drop would land. A drop that has been let go finds out for itself, since he moves meanwhile.
 let letGo=false;{const old=drop;drop=()=>{const n=drops.length;letGo=true;try{old();}finally{letGo=false;}if(drops.length>n&&finnGiant.g)finnGiant.follow(drops.at(-1));};}
 {const old=landingTime;landingTime=p=>{const e=old(p),g=finnGiant.g;if(letGo||!g||Math.abs(p.x-g.x)>70||Math.abs(p.z-g.z)>70)return e;for(let t=.04;t<e;t+=.045){const q=at(p,t);if(finnGiant.inside(q[0],q[1],q[2],.1))return t;}return e;};}
 {const old=willHit;willHit=(p,tt,R)=>{const g=finnGiant.g;if(g&&g.phase==='fight'){const q=at(p,tt);if(finnGiant.inside(q[0],q[1],q[2],.6))for(const [k,r] of finnGiant.runes.entries()){const c=finnGiant.world(r.b,...r.o);if(!g.lit[k]&&Math.hypot(c[0]-q[0],c[1]-q[1],c[2]-q[2])<r.near)return g;}}return old(p,tt,R);};}
 // Whoever is out walking runs from him, along the way they were on, and the cars stop in time.
 {const old=stroll;stroll=(h,dt)=>{const d=finnGiant.hides(h.x,h.z);if(d===false||d>52||h.bike&&d>40)return old(h,dt);const g=finnGiant.g,pace=h.pace,jog=h.jog;
   if(!(h.fear>elapsed-1.1&&h.fear<=elapsed)){h.fear=elapsed;walkSpot(h.way,clamp(h.s+4*h.dir,0,h.way.len));const a=Math.hypot(spotX-g.x,spotZ-g.z);walkSpot(h.way,clamp(h.s-4*h.dir,0,h.way.len));if(Math.hypot(spotX-g.x,spotZ-g.z)>a+1){h.dir=-h.dir;h.next=null;h.off=-h.off;}}
   if(h.mode==='stand'){h.mode='walk';h.gaze=null;}h.rest=elapsed+4;h.seen=elapsed;if(!h.bike){h.pace=3.6+1.2*h.umbRoll;h.jog=true;}else h.pace=Math.max(pace,6);old(h,dt);h.pace=pace;h.scared=elapsed;h.jog=jog;};}
 {const old=moveWalker;moveWalker=(h,dt)=>{const run=h.scared!==undefined&&elapsed-h.scared<.5&&elapsed>=h.scared&&!h.bike,jog=h.jog;if(run)h.jog=true;old(h,dt);h.jog=jog;};}
 {const old=drive;drive=(c,dt,...a)=>{const v=c.speed;old(c,dt,...a);const d=finnGiant.hides(c.x,c.z);if(d===false||d>46)return;const g=finnGiant.g,on=(g.x-c.x)*Math.sin(c.yaw)+(g.z-c.z)*Math.cos(c.yaw);if(on>-6){c.speed=Math.min(c.speed,Math.max(0,v-6.5*dt));c.brakes=true;}};}
}
