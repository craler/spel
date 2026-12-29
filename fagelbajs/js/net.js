'use strict';
// The nets that are thrown at the bird. Each is real netting: knots in a square, tied to their neighbours by twine that can be slack but not longer than it is, with a lead
// weight in every corner. Gravity pulls at all of it and the air holds back the mesh far more than the lead, so the weights go first and the mesh bellies out behind them. It
// hangs in a bunch from the hand that is going to throw it, is flung out flat, closes round the bird it hits with the weights swinging under it, and falls off as it is. One that
// misses drapes itself over whatever it lands on and lies there for a while.
// Whether it hits is decided in updateThreats() (game.js), from a point and a radius; here is only what is seen. Nothing in this file runs in the tests' world.
const netKinds={
 net:{n:9,side:2.9,mesh:17,twine:.0075,fling:5.4,spin:3.2,open:7,worn:.5,rope:.013,lead:.062,col:'#cfc3a4',edge:'#8d7450',fall:1},    // n: knots along a side; side: metres; mesh: so many meshes across; twine: how thick (m); fling: how fast the corners are flung out (m/s); worn: how much of its size is left when it is pulled tight; fall: share of the gravity
 bignet:{n:13,side:7.8,mesh:27,twine:.013,fling:17,spin:1.4,open:12,worn:.21,rope:.028,lead:.13,col:'#7f8f6a',edge:'#d2622a',fall:.5}};
const netting=(()=>{
 const nets=[],most=6,sheets=new Map();let at=-1,made=new WeakMap();
 const grid=new Map(); // the triangles of a sheet of so many corners a side
 function make(kind,o){
  const K=netKinds[kind],N=K.n,count=N*N,p=new Float32Array(3*count),w=new Float32Array(count),k=new Float32Array(count);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const e=(i%(N-1)===0)+(j%(N-1)===0),q=i*N+j;w[q]=e===2?.12:e?.6:1;k[q]=e===2?.12:e?.9:1.5;} // what a knot weighs (one over it), and how much the air holds it back
  const net={kind,K,N,p,o:null,w,k,o_:o,mode:'hand',s:.36,born:elapsed,since:elapsed,still:0,seed:Math.random()*9,x:o.x,y:o.y,z:o.z};
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=i/(N-1)-.5,b=j/(N-1)-.5,q=3*(i*N+j),d=Math.hypot(a,b);p[q]=o.x+.12*a;p[q+1]=o.y-d*K.side*.34;p[q+2]=o.z+.12*b;}
  // How it lies when it is on the bird, in the bird's own metres: laid over the back, drawn together under the belly.
  net.wrap=new Float32Array(3*count);net.hold=new Float32Array(count);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=2*i/(N-1)-1,b=2*j/(N-1)-1,e=i*N+j,r=Math.max(Math.abs(a),Math.abs(b)),l=Math.hypot(a,b)||1,t=r*2.75,s=Math.sin(t)*(1+.05*Math.sin(e*2.4)),pull=clamp((r-.7)/.3,0,1);
   net.wrap[3*e]=a/l*s*.275;net.wrap[3*e+1]=.1+Math.cos(t)*(t<1.57?.2:.215)-.05*pull;net.wrap[3*e+2]=b/l*s*.5-.07;net.hold[e]=w[e]<.5&&r===1&&Math.abs(Math.abs(a)-Math.abs(b))<.01?0:pull?mix(34,9,pull):34;}
  net.o=p.slice();nets.push(net);if(nets.length>most)nets.shift();return net;
 }
 // Off it goes, flat across the way it flies and turning like a plate: that is what keeps it open.
 function fling(net,o,h){
  const {K,N,p}=net,l=Math.hypot(o.vx,o.vy,o.vz)||1,f=[o.vx/l,o.vy/l,o.vz/l],m=Math.hypot(f[0],f[2])||1,U=m>.01?[f[2]/m,0,-f[0]/m]:[1,0,0],W=[f[1]*U[2]-f[2]*U[1],f[2]*U[0]-f[0]*U[2],f[0]*U[1]-f[1]*U[0]];
  net.mode='fly';net.since=elapsed;net.s=Math.max(net.s,.3);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const a=2*i/(N-1)-1,b=2*j/(N-1)-1,q=3*(i*N+j),u=(a+b)*.5,v=(a-b)*.5,out=net.s*K.side*.36; // on its point, so that a weight goes first and one last
   for(let c=0;c<3;c++){const at=[o.x,o.y,o.z][c]+(U[c]*u+W[c]*v)*out,go=[o.vx,o.vy,o.vz][c]+(U[c]*u+W[c]*v)*K.fling+(U[c]*-v+W[c]*u)*K.spin;p[q+c]=at;net.o[q+c]=at-go*h;}}
 }
 // The shape of the bird as the net feels it, in its own metres: the body with the wings shut along it, and the head.
 const lumps=[[0,.085,-.06,.215,.165,.36],[0,.25,.235,.1,.105,.12],[0,.04,-.42,.11,.05,.2]];
 function step(net,h,frame,V){
  const {K,N,p,o,w,k,mode}=net,n=N*N,g=gravity*(mode==='fly'?K.fall:1),on=mode==='on',rest=K.side*net.s/(N-1),slack=mode==='fly'?.12:.02;
  const vx=on?V[0]:0,vy=on?V[1]:0,vz=on?V[2]:0,gust=on?5:1.2,t=elapsed*7+net.seed;
  for(let q=0;q<n;q++){const i=3*q,d=k[q]*(on?.45:mode==='loose'?1.6:.75),keep=1-Math.min(.5,d*h),x=p[i],y=p[i+1],z=p[i+2],r=w[q]>.5?gust*Math.sin(t+q*1.7):0;
   p[i]+=(x-o[i])*keep+(r-d*vx)*h*h;p[i+1]+=(y-o[i+1])*keep+(.6*r-g-d*vy)*h*h;p[i+2]+=(z-o[i+2])*keep+(r*Math.cos(q)-d*vz)*h*h;o[i]=x;o[i+1]=y;o[i+2]=z;}
  if(mode==='hand'){const c=3*((n-1)/2);p[c]=net.x;p[c+1]=net.y;p[c+2]=net.z;}
  if(on){ // drawn tight round it, all but the four weights: they swing underneath
   const age=elapsed-net.since,F=frame,W=net.wrap,close=Math.min(1,.25+age*4),shiver=1+.035*Math.sin(elapsed*31);
   for(let q=0;q<n;q++){if(!net.hold[q])continue;const i=3*q,s=1-Math.exp(-net.hold[q]*close*h*2),x=W[i]*shiver,y=W[i+1],z=W[i+2];for(let e=0;e<3;e++){const c=(F[9+e]+F[e]*x+F[3+e]*y+F[6+e]*z-p[i+e])*s;p[i+e]+=c;o[i+e]+=c*.7;}}
  }
  const tie=(a,b,L)=>{const i=3*a,j=3*b,x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2],l=Math.sqrt(x*x+y*y+z*z)||1e-6;let c=(l-L)/l;if(c<0)c=Math.max(c,-1)*slack;c/=w[a]+w[b];const u=c*w[a],v=c*w[b];p[i]+=x*u;p[i+1]+=y*u;p[i+2]+=z*u;p[j]-=x*v;p[j+1]-=y*v;p[j+2]-=z*v;};
  for(let it=0;it<4;it++){for(let i=0;i<N;i++)for(let j=0;j<N;j++){const q=i*N+j;if(j<N-1)tie(q,q+1,rest);if(i<N-1)tie(q,q+N,rest);}
   if(on&&it>1&&elapsed-net.since>.12)shell(net,frame);}
 }
 // Out of the bird: every knot that has got into one of the lumps is put on the outside of it.
 function shell(net,F){
  const p=net.p,n=net.N*net.N;
  for(const [cx,cy,cz,a,b,c] of lumps){const ox=F[9]+F[0]*cx+F[3]*cy+F[6]*cz,oy=F[10]+F[1]*cx+F[4]*cy+F[7]*cz,oz=F[11]+F[2]*cx+F[5]*cy+F[8]*cz,A=a+.016,Bb=b+.016,C=c+.016;
   for(let q=0;q<n;q++){const i=3*q,x=p[i]-ox,y=p[i+1]-oy,z=p[i+2]-oz,u=(x*F[0]+y*F[1]+z*F[2])/A,v=(x*F[3]+y*F[4]+z*F[5])/Bb,t=(x*F[6]+y*F[7]+z*F[8])/C,d=u*u+v*v+t*t;if(d>=1||d<1e-6)continue;
    const e=1/Math.sqrt(d)-1,mu=u*e*A,mv=v*e*Bb,mt=t*e*C;p[i]+=F[0]*mu+F[3]*mv+F[6]*mt;p[i+1]+=F[1]*mu+F[4]*mv+F[7]*mt;p[i+2]+=F[2]*mu+F[5]*mv+F[8]*mt;}}
 }
 const shift=(net,x,y,z)=>{const {p,o}=net;for(let i=0;i<p.length;i+=3){p[i]+=x;p[i+1]+=y;p[i+2]+=z;o[i]+=x;o[i+1]+=y;o[i+2]+=z;}};
 function middle(net){const p=net.p,m=[0,0,0];for(let i=0;i<p.length;i++)m[i%3]+=p[i];return m.map(v=>v*3/p.length);}
 function letGo(net,V){net.mode='loose';net.since=elapsed;const h=net.h||1/120;if(V)for(let i=0;i<net.p.length;i++)net.o[i]-=V[i%3]*h*.8;} // (what the bird had of speed goes on in it)
 // Down on the ground, a roof or a car park wall: what touches stays where it is, the rest folds over it.
 function settle(net,was,dt){
  const {p,o}=net;let go=0;
  for(let i=0;i<p.length;i+=3){const x=was[i],y=was[i+1],z=was[i+2];
   if(solid(p[i],p[i+1],p[i+2])){if(!solid(p[i],y,p[i+2]))p[i+1]=y;else if(!solid(x,p[i+1],z)){p[i]=x;p[i+2]=z;}else{p[i]=x;p[i+1]=y;p[i+2]=z;}p[i]=mix(p[i],x,.6);p[i+2]=mix(p[i+2],z,.6);for(let e=0;e<3;e++)o[i+e]=p[i+e];}
   const low=groundAt(p[i],p[i+2],p[i+1]+.8)+.03;if(p[i+1]<low){p[i+1]=o[i+1]=low;o[i]=p[i]=mix(p[i],x,.6);o[i+2]=p[i+2]=mix(p[i+2],z,.6);}
   go=Math.max(go,Math.abs(p[i]-x)+Math.abs(p[i+1]-y)+Math.abs(p[i+2]-z));}
  net.still=go<.004+dt*.25?net.still+dt:0;
 }
 // Everything one picture on.
 function move(dt){
  const worn=nets.find(q=>q.mode==='on'),here=[bird.x,bird.y,bird.z],caught=bird.snare>0;
  for(const o of thrown)if((o.kind==='net'||o.kind==='bignet')&&!o.net){o.net=make(o.kind,o);if(!(o.windup>0))fling(o.net,o,1/120);}
  if(caught&&!worn){let q=nets.find(q=>q.o_.caught&&q.mode==='fly');
   if(!q){const o={kind:bird.bigNet?'bignet':'net',x:bird.x,y:bird.y+.9,z:bird.z,vx:0,vy:-3,vz:0};q=make(o.kind,o);q.s=.8;fling(q,o,1/120);} // (the one from the helicopter, or none that anybody threw)
   q.mode='on';q.since=elapsed;q.last=here;const V=[Math.sin(bird.angle)*forwardSpeed(),bird.vy,Math.cos(bird.angle)*forwardSpeed()],h=1/120,m=middle(q);shift(q,(here[0]-m[0])*.8,(here[1]-m[1])*.8,(here[2]-m[2])*.8);for(let i=0;i<q.p.length;i++)q.o[i]=q.p[i]-(q.p[i]-q.o[i]-V[i%3]*h)*.35;}
  const frame=caught?bodyFrame():null;
  for(const net of nets){
   const o=net.o_,K=net.K;let V=null;
   if(net.mode==='on'){
    if(!caught){letGo(net,[Math.sin(bird.angle)*forwardSpeed(),bird.vy,Math.cos(bird.angle)*forwardSpeed()]);}
    else{const d=here.map((v,i)=>v-net.last[i]);net.last=here;if(Math.hypot(...d)>6){net.dead=true;continue;}shift(net,...d);V=d.map(v=>v/Math.max(dt,1e-3));}
   }else if(net.mode!=='loose'&&!thrown.includes(o))letGo(net);
   else if(net.mode==='hand'){net.x=o.x;net.y=o.y+.42;net.z=o.z;if(!(o.windup>0))fling(net,o,1/120);}
   const to=net.mode==='hand'?.36:net.mode==='on'?K.worn:1;net.s+=(to-net.s)*(1-Math.exp(-dt*(net.mode==='on'?14:net.mode==='loose'?5:K.open)));
   if(net.mode==='loose'){if(elapsed-net.since>7){net.dead=true;continue;}if(net.still>.4)continue;}
   const n=Math.min(8,Math.max(1,Math.round(dt*120))),h=dt/n;if(net.h&&Math.abs(net.h-h)>1e-6){const f=h/net.h;for(let i=0;i<net.p.length;i++)net.o[i]=net.p[i]-(net.p[i]-net.o[i])*f;}net.h=h; // (as fast as before, whatever the length of a step)
   const was=net.mode==='loose'?net.p.slice():null;for(let i=0;i<n;i++)step(net,h,frame,V||here);
   if(net.mode==='fly'){const m=middle(net),e=Math.min(1,dt*14);shift(net,(o.x-m[0])*e,(o.y-m[1])*e,(o.z-m[2])*e);}
   if(was)settle(net,was,dt);
   if(net.mode==='on'){const low=crash||bird.y<3?supportAt(bird.x,bird.z)+.02:-99,p=net.p;for(let i=1;i<p.length;i+=3)if(p[i]<low)p[i]=net.o[i]=low;}
  }
  for(let i=nets.length;i-->0;)if(nets[i].dead)nets.splice(i,1);
 }
 // ---- How it looks. The mesh is a sheet with threads drawn on it by the pixel shader, as fine as the card can make them; the rope round the edge and the weights are things of their own.
 const VS=()=>`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec3 aAt;
uniform mat4 uVP;out vec2 vA;out vec3 vC;out float vS;
${LIGHT}
void main(){vec3 n=normalize(aNor+vec3(0.,1e-4,0.)),e=uEye-aPos;float nl=dot(n,uSun),sh=shadow(aPos,vec3(0.)),far=length(e);
 vC=skyLight(vec3(n.x*.3,.5,n.z*.3),.9)+uSunCol*sh*(.3+.45*abs(nl)); // thin threads: lit whichever way the sheet faces
 vA=aAt.xy;vS=aAt.z*smoothstep(.18,.6,far);gl_Position=uVP*vec4(aPos,1.);}`;
 const FS=()=>`#version 300 es
precision highp float;
in vec2 vA;in vec3 vC;in float vS;uniform vec4 uTwine;uniform vec2 uCell;out vec4 o; // its colour and its thickness; how wide one mesh is (m)
${LIGHT}
void main(){
 vec2 a=vec2(vA.x+vA.y,vA.x-vA.y),fw=fwidth(a)+1e-4,d=abs(fract(a+.5)-.5);float h=uTwine.w/uCell.x*.5;vec2 w=max(vec2(h),fw*.34); // half a thread, never thinner than what still shows
 vec2 l=clamp((w-d)/fw+.5,0.,1.)*min(vec2(1.),1.6*w/fw+.35);float near=1.-smoothstep(.06,.3,max(fw.x,fw.y));
 float knot=clamp((h*2.3-length(d))/max(fw.x,fw.y)+.5,0.,1.)*near,c=max(max(l.x,l.y),knot);if(c*vS<.01)discard;
 vec2 r=clamp(d/w,0.,1.),lay=.5+.5*sin((a.yx*uCell.x/uTwine.w)*2.6+d*30.);                         // round threads, laid from strands
 float s=l.x>l.y?mix(1.,(.55+.5*sqrt(1.-r.x*r.x))*(.8+.25*lay.x),near):mix(1.,(.55+.5*sqrt(1.-r.y*r.y))*(.8+.25*lay.y),near);s=mix(s,.72,knot*.8);
 o=vec4(tone(uTwine.rgb*s*vC),c*vS);
}`;
 const prog=()=>{let q=made.get(progMesh);if(!q)made.set(progMesh,q=program(VS(),FS()));return q;};
 let out=[],used=0;
 function sheet(i,G){ // a buffer for the i-th sheet of the picture
  let q=sheets.get(i);if(!q){q={vao:gl.createVertexArray(),vbo:gl.createBuffer(),data:null};gl.bindVertexArray(q.vao);gl.bindBuffer(gl.ARRAY_BUFFER,q.vbo);attribs([[0,3,0],[1,3,3],[2,3,6]],9,0);gl.bindVertexArray(null);sheets.set(i,q);}
  if(!grid.has(G)){const l=[];for(let a=0;a<G-1;a++)for(let b=0;b<G-1;b++){const k=a*G+b;l.push(k,k+G,k+1,k+1,k+G,k+G+1);}const buf=gl.createBuffer();gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(l),gl.STATIC_DRAW);grid.set(G,{buf,n:l.length});}
  if(!q.data||q.data.length!==G*G*9)q.data=new Float32Array(G*G*9);return q;
 }
 // Two (or on Snabbast one) pieces between each pair of knots, on a smooth curve through them. ox,oy,oz: drawn so much to the side (in the replay).
 function draw(net,ox,oy,oz,alpha){
  const {N,p,K}=net,S=fastest?1:2,G=(N-1)*S+1,q=sheet(used,G),d=q.data,cr=(a,b,c,e)=>S>1?(-a+9*b+9*c-e)/16:b,P=(i,j,c)=>p[3*(clamp(i,0,N-1)*N+clamp(j,0,N-1))+c],off=[ox,oy,oz];
  for(let i=0;i<G;i+=S)for(let j=0;j<G;j+=S)for(let c=0;c<3;c++)d[(i*G+j)*9+c]=P(i/S,j/S,c)+off[c];
  if(S>1){for(let i=0;i<G;i+=2)for(let j=1;j<G;j+=2)for(let c=0;c<3;c++){const a=i/2,b=(j-1)/2;d[(i*G+j)*9+c]=cr(P(a,b-1,c),P(a,b,c),P(a,b+1,c),P(a,b+2,c))+off[c];}
   const D=(i,j,c)=>d[(clamp(i,0,G-1)*G+j)*9+c];for(let i=1;i<G;i+=2)for(let j=0;j<G;j++)for(let c=0;c<3;c++)d[(i*G+j)*9+c]=cr(D(i-3,j,c),D(i-1,j,c),D(i+1,j,c),D(i+3,j,c));}
  const X=(i,j)=>(clamp(i,0,G-1)*G+clamp(j,0,G-1))*9;
  for(let i=0;i<G;i++)for(let j=0;j<G;j++){const o=(i*G+j)*9,a=X(i+1,j),b=X(i-1,j),e=X(i,j+1),f=X(i,j-1),ux=d[a]-d[b],uy=d[a+1]-d[b+1],uz=d[a+2]-d[b+2],vx=d[e]-d[f],vy=d[e+1]-d[f+1],vz=d[e+2]-d[f+2];
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;d[o+3]=nx/l;d[o+4]=ny/l;d[o+5]=nz/l;d[o+6]=i/(G-1)*K.mesh*.5;d[o+7]=j/(G-1)*K.mesh*.5;d[o+8]=alpha;}
  out.push({q,G,K,cell:K.side*net.s/(K.mesh*.5)});used++;
  // The rope: along all four sides, and round it the weights, each hanging from its corner the way the rope pulls it.
  const edge=rgb(K.edge),at=(i,j)=>{const o=X(i,j);return [d[o],d[o+1],d[o+2]];},rope=K.rope*(net.mode==='on'?.62:1),L=G-1;if(alpha<.5)return;
  for(let k=0;k<L;k++){ribbon(at(0,k),at(0,k+1),rope,edge);ribbon(at(L,k),at(L,k+1),rope,edge);ribbon(at(k,0),at(k+1,0),rope,edge);ribbon(at(k,L),at(k+1,L),rope,edge);}
  const heavy=K.lead*(net.mode==='on'?.62:1);for(const [i,j] of [[0,0],[0,L],[L,0],[L,L]]){const c=at(i,j),m=at(i?i-S:S,j?j-S:S),x=c[0]-m[0],y=c[1]-m[1],z=c[2]-m[2],l=Math.hypot(x,y,z)||1,e=[c[0]+x/l*heavy*1.5,c[1]+y/l*heavy*1.5,c[2]+z/l*heavy*1.5];
   ribbon(c,e,rope*.8,edge);M.ball.add(e[0],e[1],e[2],0,heavy*.8,heavy*1.25,heavy*.8,lead,-1);M.ball.add(c[0],c[1],c[2],0,rope*1.9,rope*1.9,rope*1.9,edge);}
 }
 return {
  nets,
  // Once for every picture, while the moving things are put down (render.js).
  fill(){
   const live=state==='play'||state==='crash';out=[];used=0;
   if(live){const dt=at<0||elapsed<at?0:Math.min(elapsed-at,.1);if(at<0||elapsed<at)nets.length=0;at=elapsed;if(dt>0)move(dt);for(const q of nets)if(Math.hypot(q.p[0]-camera.x,q.p[2]-camera.z)<130)draw(q,0,0,0,q.mode==='loose'?clamp(7-(elapsed-q.since),0,1):1);return;}
   if(state!=='end'&&state!=='pause')return; // in the replay they are where they were then, in the shape they have now
   for(const o of thrown)if(o.net&&(o.kind==='net'||o.kind==='bignet')){const m=middle(o.net);draw(o.net,o.x-m[0],o.y-m[1],o.z-m[2],1);}
   if(state==='pause')for(const q of nets)if(!thrown.includes(q.o_))draw(q,0,0,0,q.mode==='loose'?clamp(7-(elapsed-q.since),0,1):1);
  },
  get prog(){return prog();},
  trial([x,y,z]){if(used)return;const K=netKinds.net,N=K.n,p=new Float32Array(3*N*N);for(let i=0;i<p.length;i+=3){p[i]=x+(i/3%N)*.1;p[i+1]=y;p[i+2]=z+Math.floor(i/3/N)*.1;}draw({N,p,K,s:.3,mode:'fly'},0,0,0,.4);this.draw();out=[];used=0;}, // for the rehearsal (gl.js)
  draw(){
   if(!out.length)return;const p=prog();lightUniforms(p);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   for(const {q,G,K,cell} of out){const c=rgb(K.col),e=grid.get(G);gl.bindVertexArray(q.vao);gl.bindBuffer(gl.ARRAY_BUFFER,q.vbo);gl.bufferData(gl.ARRAY_BUFFER,q.data,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e.buf);gl.uniform4f(p.u.uTwine,c[0],c[1],c[2],K.twine*(cell<.2?1.2:1));gl.uniform2f(p.u.uCell,cell,0);gl.drawElements(gl.TRIANGLES,e.n,gl.UNSIGNED_SHORT,0);}
   gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(progMesh.p);
  }
 };
})();
