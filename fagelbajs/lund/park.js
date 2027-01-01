'use strict';
// ---- Life in the parks. In Botaniska trädgården there are flower beds, and what falls from the sky there is no nuisance but manure: where a drop lands the flowers shoot up, twice their size and
// more, sunflowers pop out of the ground, butterflies come, and the gardener wants more. In the middle stands one sunflower that lives on all of it: the more of the garden has had some, the
// higher it grows. In Stadsparken (further down) somebody flies a kite, a dog catches a frisbee, a duck is out with her young and there are blankets on the grass.
// Everything is a function of `elapsed` and of what has been hit, so that the replay shows it as it was.
const lundPark=(()=>{
 const R=(a,b,k)=>hash(a,b,k),UP=[0,1,0],sat=v=>clamp(v,0,1),shade=(c,k)=>c.map(v=>v*k),ink=s=>rgb(s),put=(m,p,q,c,t=0)=>{for(let k=0;k<3;k++)m.v(p[k],q.length?q[k]?.length?q[k]:q:UP,c,t);};
 const G={x:526,z:-137,r:74},leaf=ink('#3f7526'),leaf2=ink('#5c8f33'),soil=ink('#3a2719'),green=[leaf,leaf2,ink('#2f6428')];
 const near=(x,z,r)=>Math.abs(bird.x-x)<r&&Math.abs(bird.z-z)<r,loud=(x,z,r=90)=>sat(1-Math.hypot(bird.x-x,bird.y,bird.z-z)/r);
 Object.assign(thingKinds,{palm:[1.4,'Palmen vann.'],hive:[1.2,'Bikupan vann.']});
 // ---- The flowers. A clump of each sort in two versions: one to be seen from close by, and one of a few flat pieces for the rest. Petals are cloth: the sun shines through them. What has t=1 takes the colour of the clump.
 const five=[[0,0],[.27,.1],[-.2,.24],[-.16,-.25],[.2,-.22]];
 const petal=(m,a,b,c,n,col,t=1)=>{for(const p of [a,b,c])m.v(p,n,col,t);};
 const blade=(m,x,z,a,r,h,w,c)=>{const s=Math.sin(a),k=Math.cos(a);petal(m,[x-k*w,0,z+s*w],[x+k*w,0,z-s*w],[x+s*r,h,z+k*r],[s*.3,.9,k*.3],c,0);};
 const kinds={
  tulip(m){five.forEach(([x,z],k)=>{const h=.44+.1*R(k,1,5),w=.13,y=h+.21;blade(m,x,z,k*2.4,.03,h,.022,leaf2);blade(m,x,z,k*2.4+1,.17,.34,.05,green[k%3]);
    for(let q=0;q<4;q++){const a=q*tau/4+k,b=a+tau/4,mid=(a+b)/2,s=Math.sin(mid),c=Math.cos(mid),n=[s*.55,.8,c*.55],d=q%2?.82:1.08;petal(m,[x,h-.02,z],[x+Math.sin(a)*w,y-.03,z+Math.cos(a)*w],[x+Math.sin(b)*w,y-.03,z+Math.cos(b)*w],n,[d*.8,d*.8,d*.8]);petal(m,[x+Math.sin(a)*w,y-.03,z+Math.cos(a)*w],[x+s*w*.8,y+.07,z+c*w*.8],[x+Math.sin(b)*w,y-.03,z+Math.cos(b)*w],n,[d*1.1,d*1.1,d*1.1]);}});},
  bush(m){for(let k=0;k<7;k++){const a=k*tau/7,b=a+tau/7;put(m,[[Math.sin(a)*.44,0,Math.cos(a)*.44],[Math.sin(b)*.44,0,Math.cos(b)*.44],[0,.36,0]],[[Math.sin(a),.6,Math.cos(a)],[Math.sin(b),.6,Math.cos(b)],UP],green[k%3]);}
   for(let k=0;k<8;k++){const r=.4*Math.sqrt((k+.2)/8),a=k*2.4,x=Math.sin(a)*r,z=Math.cos(a)*r,y=.4-.62*r*r-.1*r,n=[x*1.3,1,z*1.3],w=.135+.03*R(k,2,5),at=(e,f,up)=>[x+Math.sin(e)*f,y+up-(Math.sin(e)*x+Math.cos(e)*z)*f*2.4,z+Math.cos(e)*f];
    for(let i=0;i<5;i++){const e=a+i*tau/5,d=(i%2?.84:1.04)*(.9+.2*R(k,3,5));m.v(at(e,0,-.01),n,[d*.62,d*.62,d*.62],1);m.v(at(e-.5,w,.02),n,[d,d,d],1);m.v(at(e+.5,w,.02),n,[d*1.08,d*1.08,d*1.08],1);}
    petal(m,at(a,.035,.03),at(a+2.1,.035,.03),at(a+4.2,.035,.03),n,ink('#e8b52a'),0);}},
  spike(m){five.concat([[.05,.33],[-.33,-.02]]).forEach(([x,z],k)=>{const h=.62+.36*R(k,4,5),w=.085;blade(m,x,z,k*2.4,.2,.3,.05,green[k%3]);for(let q=0;q<3;q++){const a=q*tau/3+k,b=a+tau/3,s=Math.sin((a+b)/2),c=Math.cos((a+b)/2),n=[s*.8,.5,c*.8];m.v([x+Math.sin(a)*w,.2,z+Math.cos(a)*w],n,[1.1,1.1,1.1],1);m.v([x+Math.sin(b)*w,.2,z+Math.cos(b)*w],n,[1,1,1],1);m.v([x,h,z],n,[.62,.62,.7],1);}});},
  lily(m){[[-.2,.1,.44],[.36,-.24,.34],[.2,.42,.26]].forEach(([x,z,r],k)=>{for(let q=0;q<6;q++){const a=k*2+.25+q*(tau-.5)/6,b=a+(tau-.5)/6,c=shade(green[(q+k)%3],1.15);petal(m,[x,.03+k*.012,z],[x+Math.sin(a)*r,.05+k*.012,z+Math.cos(a)*r],[x+Math.sin(b)*r,.05+k*.012,z+Math.cos(b)*r],UP,c,0);}});
   for(const [n,r,y,w] of [[7,.24,.13,.075],[5,.15,.21,.06]])for(let q=0;q<n;q++){const a=q*tau/n+n,s=Math.sin(a),c=Math.cos(a);petal(m,[-.12+c*w,.07,.02-s*w],[-.12-c*w,.07,.02+s*w],[-.12+s*r,y,.02+c*r],[s*.4,.9,c*.4],n>5?[.86,.86,.86]:[1.1,1.1,1.1]);}petal(m,[-.17,.14,-.02],[-.07,.14,-.02],[-.12,.14,.07],UP,ink('#efb21f'),0);},
  // (seen from above and some way off: a star of six petals, two triangles across each other, with a yellow eye)
  far(m){for(let k=0;k<2;k++)petal(m,[-.4,.08,k?.36:-.36],[.4,.08,k?.36:-.36],[0,.3,k?-.3:.3],UP,green[k],0);five.forEach(([x,z],k)=>{const w=.19+.04*R(k,7,5),y=.5+.07*k%.13,d=.88+.24*R(k,6,5),n=[x*.9,1,z*.9],at=(a,r,up)=>[x+Math.sin(a)*r,y+up-(Math.sin(a)*x+Math.cos(a)*z)*r*.9,z+Math.cos(a)*r];
    for(const [q,r,l,up] of [[0,w,d*.76,0],[.5,w*.96,d*1.06,.012],[.2,w*.34,0,.035]]){const p=[0,1,2].map(i=>at(k*1.3+(i+q)*tau/3,r,up));petal(m,p[0],p[1],p[2],n,l?[l,l,l]:ink('#e8b52a'),l?1:0);}});},
 };
 const flora={};for(const [k,f] of Object.entries(kinds)){const m=new Mesh().as(CLOTH);f(m);flora[k]=workshop.moving(m,{shadow:false});}
 // A sunflower, one metre high and looking towards +z: the stalk, a few leaves and the head.
 function sunHead(m,y,z,r,n,round,face){
  const T=.3,P=(a,q,f)=>{const s=Math.sin(a)*q,c=Math.cos(a)*q;return [s,y+c*Math.cos(T)+f*Math.sin(T),z-c*Math.sin(T)+f*Math.cos(T)];},N=[0,Math.sin(T),Math.cos(T)],back=N.map(v=>-v),dark=ink('#4a2a12'),rim=ink('#6b3d14'),gold=[ink('#f2b01e'),ink('#e8960f'),ink('#f7c93a')];
  for(let k=0;k<n;k++){const a=k*tau/n,w=tau/n*.62,q=1+.16*R(k,1,9);for(const e of [-1,1])petal(m,P(a,r*.46,.02*r),P(a+e*w*.92,r*.72,.05*r),P(a,r*q,.01*r),N,shade(gold[k%3],e>0?1:.86),0);}
  if(face)for(let k=0;k<n;k++){const a=(k+.5)*tau/n,w=tau/n*.55;for(const e of [-1,1])petal(m,P(a,r*.46,-.04*r),P(a+e*w,r*.8,-.03*r),P(a,r*1.16,-.08*r),N,shade(gold[(k+1)%3],e>0?.9:.78),0);}
  for(let k=0;k<round;k++){const a=k*tau/round,b=a+tau/round;for(const [p,q,f,g,c] of [[0,.36,.13,.11,dark],[.36,.56,.11,0,rim]]){if(p)petal(m,P(a,r*p,f*r),P(a,r*q,g*r),P(b,r*q,g*r),N,c,0);petal(m,P(a,r*p,f*r),P(b,r*q,g*r),P(b,r*p||0,f*r),N,c,0);if(!p)petal(m,P(0,0,f*r),P(a,r*q,g*r),P(b,r*q,g*r),N,c,0);}petal(m,P(a,r*.56,0),P(b,r*.56,0),P(0,0,-.16*r),back,leaf,0);}
  return P;}
 const sunny=(()=>{const m=new Mesh().as(CLOTH);m.beam([0,0,0],[.012,.5,-.02],.014,leaf2).beam([.012,.5,-.02],[0,.94,0],.012,leaf2);for(let k=0;k<4;k++){const a=k*1.9+.5,y=.2+k*.15,s=Math.sin(a),c=Math.cos(a),r=.24-.03*k,w=.06;petal(m,[0,y,0],[s*r*.5+c*w,y+.07,c*r*.5-s*w],[s*r,y-.01,c*r],UP,green[k%3],0);petal(m,[0,y,0],[s*r,y-.01,c*r],[s*r*.5-c*w,y+.07,c*r*.5+s*w],UP,green[(k+1)%3],0);}
  sunHead(m,.94,.02,.17,13,7);return workshop.moving(m,{shadow:false});})();
 const sunnyLow=(()=>{const m=new Mesh().as(CLOTH),T=.3,P=(a,q,f)=>[Math.sin(a)*q,.94+Math.cos(a)*q*Math.cos(T)+f*Math.sin(T),.02-Math.cos(a)*q*Math.sin(T)+f*Math.cos(T)],N=[0,Math.sin(T),Math.cos(T)];for(const a of [.6,.6+tau/4]){const s=Math.sin(a)*.022,c=Math.cos(a)*.022;petal(m,[-s,0,-c],[s,0,c],[0,.94,0],UP,leaf2,0);}
  for(let k=0;k<3;k++){const a=k*2.1+.5,y=.22+k*.18,s=Math.sin(a),c=Math.cos(a),r=.24-.03*k;petal(m,[0,y+.03,0],[s*r+c*.06,y+.04,c*r-s*.06],[s*r-c*.06,y-.01,c*r+s*.06],UP,green[k],0);}
  for(let k=0;k<9;k++){const a=k*tau/9,w=.36;petal(m,P(a-w,.1,0),P(a+w,.1,0),P(a,.2,0),N,ink(k%2?'#f2b01e':'#e8960f'),0);}for(let k=0;k<5;k++)petal(m,P(0,0,.03),P(k*tau/5,.105,.015),P((k+1)*tau/5,.105,.015),N,ink('#57300f'),0);return workshop.moving(m,{shadow:false});})();
 // The great one: a stalk that is made as long as it has to be, and a head with a face.
 const stalk=(()=>{const m=new Mesh().as(CLOTH),at=t=>[.35*Math.sin(t*4.2)*(1-t),t,.25*Math.sin(t*3)*(1-t)],n=7;
  for(let k=0;k<n;k++){const p=at(k/n),q=at((k+1)/n),r=1-.42*k/n,r2=1-.42*(k+1)/n;for(let i=0;i<6;i++){const a=i*tau/6,b=a+tau/6,A=[Math.sin(a),.05,Math.cos(a)],B=[Math.sin(b),.05,Math.cos(b)],c=[0,1,1,0].map((u,j)=>{const o=j<2?p:q,w=j<2?r:r2,e=u?B:A;return [[o[0]+e[0]*w,o[1],o[2]+e[2]*w],e];});for(const j of [0,1,2,0,2,3])m.v(c[j][0],c[j][1],k%2?leaf2:shade(leaf2,.88));}}return workshop.moving(m);})();
 const frond=(()=>{const m=new Mesh().as(CLOTH),n=4,w=[0,.3,.36,.24,0];for(let k=0;k<n;k++)for(const s of [-1,1]){const p=t=>[0,.34*Math.sin(t*2.6),t],a=k/n,b=(k+1)/n,A=p(a),B=p(b),q=[A,[s*w[k],A[1]+w[k]*.35,A[2]],[s*w[k+1],B[1]+w[k+1]*.35,B[2]],B],c=s>0?leaf:leaf2;petal(m,q[0],q[1],q[2],UP,c,0);petal(m,q[0],q[2],q[3],UP,c,0);}return workshop.moving(m,{shadow:'high'});})();
 const head=(()=>{const m=new Mesh().as(CLOTH),P=sunHead(m,0,0,1,22,16,true),black=ink('#120d0a'),white=[.95,.95,.92],pink=ink('#d9694f');m.as(SHINY);
  for(const s of [-1,1]){const e=P(s*.62,.25,.15);m.ball(e[0],e[1],e[2],.075,.115,.05,black,0,0,0,8,6);m.ball(e[0]+.022,e[1]+.05,e[2]+.045,.026,.03,.016,white,0,0,0,5,4);const c=P(s*1.75,.34,.1);m.ball(c[0],c[1],c[2],.075,.05,.03,pink,0,0,0,7,4);}
  for(let k=0;k<8;k++){const f=t=>{const u=(t/8-.5)*2;return [u*.2,-.13+.11*u*u];},[x,y]=f(k),[X,Y]=f(k+1),q=(a,b)=>P(Math.atan2(a,b),Math.hypot(a,b),.155),w=.028;m.quad(q(x,y+w),q(x,y-w),q(X,Y-w),q(X,Y+w),black);}
  return workshop.moving(m);})();
 // ---- The beds. Each is a stretch of ground P(u,v) with flowers on it, heaped up a little; from afar only the heap is seen, in the same colours.
 const beds=[],chunks=new Map();let total=0;
 function clump(bed,x,z,kind,col,size,seed){
  const key=Math.floor(x/7)+','+Math.floor(z/7);let c=chunks.get(key);if(!c)chunks.set(key,c={list:[],x:0,z:0,r:0});
  const d=.82+.36*R(seed,1,21),own=ink(col).map(v=>v*d),q={x,z,kind,size:size*(.88+.28*R(seed,2,21)),yaw:.7+(R(seed,3,21)-.5)*1.9,col:own,rich:own.map(v=>v*1.15+.02),order:R(seed,4,21),fed:1e9,late:R(seed,5,21)*.25,sun:R(seed,6,21)<.075&&kind!=='lily',seed,bed,dx:0,dz:0};
  c.list.push(q);bed.all++;total++;bed.x+=x;bed.z+=z;return q;}
 // P(u,v) → [x,z]; L, W: its length and breadth in metres; paint(u,v,x,z) → [sort, colour, size] or null
 function bed(name,P,L,W,paint,{high=.24,step=.74}={}){
  const b={name,all:0,fed:0,x:0,z:0,P,L,W,high,paint,said:false};beds.push(b);const nu=Math.round(L/step),nv=Math.max(1,Math.round(W/step)),id=beds.length*1000;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const s=id+i*nv+j,u=(i+.5+(R(s,7,21)-.5)*.5)/nu,v=(j+.5+(R(s,8,21)-.5)*.5)/nv,[x,z]=P(u,v),q=paint(u,v,x,z);if(q)clump(b,x,z,q[0],q[1],q[2]||1,s);}
  b.x/=b.all||1;b.z/=b.all||1;return b;}
 function heap(m,b){ // the ground of a bed: dark at the edge, and in the colours of the flowers with green between
  const nu=Math.max(2,Math.round(b.L/1.15)),nv=Math.max(2,Math.round(b.W/.8)),at=(u,v)=>{const [x,z]=b.P(u,v),e=Math.sin(Math.PI*v);return [x,.06+b.high*Math.sqrt(Math.max(0,e))+.05*R(Math.round(x*3),Math.round(z*3),3),z];};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u=(i+.5)/nu,v=(j+.5)/nv,[x,z]=b.P(u,v),q=b.paint(u,v,x,z),c=q?ink(q[1]):soil,a=at(i/nu,j/nv),e=at((i+1)/nu,j/nv),f=at((i+1)/nu,(j+1)/nv),g=at(i/nu,(j+1)/nv);
   [[a,e,f],[a,f,g]].forEach((t,k)=>{const w=(j===0||j===nv-1?.12:.3)+.2*R(i*7+k,j,4),h=green[(i+j+k)%3].map((l,n)=>mix(l*.8,c[n]*.8,w));put(m,t,UP,j===0||j===nv-1?h.map((l,n)=>mix(l,soil[n],.6)):h);});}}
 const wavy=(z0,x0,x1,row,wide=1.2)=>(u,v)=>{const x=mix(x0,x1,u);return [x,z0+row*1.42+(v-.5)*wide+.75*Math.sin((x-x0)*.27+row*.12)];};
 ['#c21f1f','#e8730f','#f0c419','#ece6da','#d95f8c'].forEach((c,k)=>bed('tulpanerna',wavy(-123.7,511.5,544,k),33.5,1.2,(u,v)=>['tulip',c]));
 ['#f0c419','#ece6da','#e07aa6','#b51f5c','#6a2a86','#3b3aa8'].forEach((c,k)=>bed('tulpanerna',wavy(-157.4,511,541,k),31,1.2,(u,v)=>[k===5?'spike':'tulip',c]));
 const ring=(r0,r1,a0,a1)=>(u,v)=>{const a=mix(a0,a1,u),r=mix(r0,r1,v);return [G.x+Math.sin(a)*r,G.z+Math.cos(a)*r];};
 [['bush','#c2203a'],['spike','#5a46b0'],['bush','#f0b5c4'],['bush','#e8a013'],['bush','#c2203a'],['spike','#8a4fc0'],['bush','#f2ede2'],['bush','#e0567e']].forEach(([k,c],n)=>{const a=n*tau/8+.11+(n%2?-.03:.03),b=a+tau/8-.22,edge=['#f2ede2','#efc23a'][n%2];
  bed('rosorna',ring(6.4,9.9,a,b),7.1*(b-a)+2,3.5,(u,v)=>v>.76||v<.14?['bush',edge,.8]:[k,c,k==='bush'?1.22:1.05]);});
 bed('solrosen',ring(1.1,4.1,0,tau),19,3,(u,v)=>['bush',v<.4?'#8e2f16':v<.74?'#e8730f':'#f0c419',v<.4?1.15:1],{high:.4});
 // The long border by the path: high behind, low in front, in drifts that run into each other
 bed('rabatten',(u,v)=>[mix(511,546,u),-109.6+4*v+.3*Math.sin(u*26)],35,4,(u,v)=>{const n=Math.floor(u*11+.9*Math.sin(v*3.4)),c=['#4a4fc4','#e0567e','#f2ede2','#8a4fc0','#c2203a','#efc23a'][(n+(v>.5?2:0)+6)%6];return v>.5?['spike',c,1.25]:[n%3?'bush':'tulip',c,1];},{high:.3});
 // Water lilies: they lie on the pond, and grow like everything else
 const pond=LUND.ponds.find(p=>insideRings(p,565,-105)),pondBed=(()=>{const b={name:'näckrosorna',all:0,fed:0,x:0,z:0,said:false};beds.push(b);let n=0;
  for(let k=0;k<150&&n<38;k++){const x=556+18*R(k,1,33),z=-111+12*R(k,2,33);if(!pond||!insideRings(pond,x,z)||!insideRings(pond,x+.7,z)||!insideRings(pond,x-.7,z)||!insideRings(pond,x,z+.6)||!insideRings(pond,x,z-.6)||R(Math.floor(x/3.2),Math.floor(z/3.2),34)<.3)continue;clump(b,x,z,'lily',['#f2dfe4','#e58fb0','#f6f1e4'][n%3],1.25,9000+k);n++;}
  b.x=565;b.z=-105;return b;})();
 // A rock garden on the far side of the pond path
 const rocks=[];for(let k=0;k<16;k++){const a=k*2.4,r=1.05*Math.sqrt(k+.4);rocks.push([557+Math.sin(a)*r*1.25,-124+Math.cos(a)*r,.45+.75*R(k,1,41),k]);}
 bed('stenpartiet',(u,v)=>{const a=u*tau,r=.4+4.6*Math.sqrt(v);return [557+Math.sin(a)*r*1.25,-124+Math.cos(a)*r];},14,3.2,(u,v,x,z)=>rocks.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]*.9)?null:['bush',['#b03a8c','#efc23a','#f2ede2','#6a55c8'][Math.floor(u*17+v*3)%4],.72],{high:.5});
 for(const c of chunks.values()){c.list.sort((a,b)=>a.order-b.order);const n=c.list.length;for(const q of c.list){c.x+=q.x/n;c.z+=q.z/n;}for(const q of c.list){c.r=Math.max(c.r,Math.hypot(q.x-c.x,q.z-c.z)+.6);q.dx=Math.sin(q.yaw);q.dz=Math.cos(q.yaw);}}
 const plots=[...chunks.values()],suns=plots.flatMap(c=>c.list.filter(q=>q.sun));
 // Room for all of it: the trees that stood there, and whoever sat on the grass
 const inBeds=(x,z)=>x>508&&x<547&&z>-159&&z<-115.5||x>510&&x<547&&z>-111&&z<-104||Math.hypot(x-557,z+124)<6.5;
 workshop.clear(inBeds,['trees','benches','things','lamps','walls']);for(const c of lundLife.values())c.folk=c.folk.filter(f=>!inBeds(f.x,f.z));
 {const old=sittersOf;sittersOf=b=>{if(b.sitters!==undefined)return b.sitters;const s=old(b);if(s&&s.kind==='pigeon'){const l=s.at.filter(([x,,z])=>!inBeds(x,z)&&!LUND.ponds.some(p=>insideRings(p,x,z)));if(!l.length)return b.sitters=null;s.at=l;}return s;};} // (no pigeons on the water, nor among the flowers)
 // ---- What stands still
 const palms=[[516.8,-127.8,2.6],[535.2,-127.8,2.6],[516.8,-146.2,2.6],[535.2,-146.2,2.6],[513.5,31,5.6],[529.5,31.5,6.4],[533.5,39,5],[494.5,58,6],[497,47.5,5.2],[536,50,6.6]].filter(p=>p[1]<0||workshop.free(p[0],p[1],1));
 const gravel=ink('#a8946f'),stone=ink('#8d877b'),hive=[549.3,-129.4];
 workshop.still(m=>{
  m.as(CLOTH);for(const b of beds)if(b.P)heap(m,b);
  m.as(PLASTER);const flat=(a,b,c,d,col)=>m.quad(...[a,b,c,d].map(([x,z])=>[x,.09,z]),col),C=(r,a)=>[G.x+Math.sin(a)*r,G.z+Math.cos(a)*r];
  for(let k=0;k<32;k++){const a=k*tau/32,b=a+tau/32;flat(C(4.45,a),C(6.15,a),C(6.15,b),C(4.45,b),gravel);flat(C(10.25,a),C(12,a),C(12,b),C(10.25,b),shade(gravel,1.06));}
  for(let k=0;k<4;k++){const a=k*tau/4,s=Math.sin(a),c=Math.cos(a),q=(r,w)=>[G.x+s*r+c*w,G.z+c*r-s*w];flat(q(6.1,-.62),q(6.1,.62),q(10.3,.62),q(10.3,-.62),gravel);}
  m.as(STONE);const kerb=(r,a0,a1,n)=>{for(let k=0;k<n;k++){const a=mix(a0,a1,k/n),b=mix(a0,a1,(k+1)/n),p=C(r-.09,a),q=C(r+.09,a),s=C(r+.09,b),t=C(r-.09,b),h=.21;m.quad(...[p,q,s,t].map(([x,z])=>[x,h,z]),stone);m.quad([q[0],0,q[1]],[s[0],0,s[1]],[s[0],h,s[1]],[q[0],h,q[1]],stone);m.quad([t[0],0,t[1]],[p[0],0,p[1]],[p[0],h,p[1]],[t[0],h,t[1]],stone);}};
  kerb(4.35,0,tau,24);for(let n=0;n<8;n++){const a=n*tau/8+.07,b=a+tau/8-.14;kerb(6.25,a,b,3);kerb(10.12,a,b,5);}
  for(const [x,z,r,k] of rocks){m.ball(x,r*.3,z,r*(.9+.3*R(k,2,41)),r*(.75+.4*R(k,3,41)),r,shade(ink(k%3?'#8b8a86':'#9b8f80'),.8+.4*R(k,4,41)),0,0,0,6,4);}
  // palms: those at the round bed in tubs, those by the greenhouses in the ground
  palms.forEach(([x,z,h],n)=>{const small=n<4,bark=ink('#6f5638'),y0=small?.75:0,L=small?1.5:2.7,lean=small?0:.5*R(n,1,42),t=a=>[x+Math.sin(n*2)*lean*a*a,y0+(h-y0)*a,z+Math.cos(n*2)*lean*a*a];
   m.as(PLANKS);if(small){m.box(x-.55,0,z-.55,x+.55,.78,z+.55,ink('#e4ded0'));m.box(x-.6,.7,z-.6,x+.6,.82,z+.6,ink('#cfc7b4'));workshop.block('palm',x,z,0,.55,.55,0,.85);}
   for(let k=0;k<5;k++)m.beam(t(k/5),t((k+1.06)/5),(small?.13:.2)*(1.15-.07*k),shade(bark,k%2?1:.82));workshop.block('palm',x,z,0,.22,0,0,h);
   m.as(CLOTH);const T=t(1);for(let k=0;k<(small?9:12);k++){const a=k*2.4+n,r=L*(k%3?1:.8),up=k%3?.42:.85,s=Math.sin(a),c=Math.cos(a),P=(q,w,d)=>[T[0]+s*r*q+c*w,T[1]+r*(up*q-(up+.75)*q*q)-d,T[2]+c*r*q-s*w],col=[ink('#4a7d2c'),ink('#5e9136'),ink('#3a6b28')][k%3],W=[.05,.34,.36,.24,0].map(v=>v*L*.42);
    for(let q=0;q<4;q++)for(const e of [-1,1]){const A=P(q/4,0,0),B=P((q+1)/4,0,0),D=P((q+1)/4,e*W[q+1],W[q+1]*.55),E=P(q/4,e*W[q],W[q]*.55),l=e>0?col:shade(col,.82);put(m,[A,E,D],UP,l);if(q<3)put(m,[A,D,B],UP,l);}}});
  // the beehive: a straw skep on a bench
  {const [x,z]=hive;m.as(PLANKS);m.box(x-.6,.42,z-.45,x+.6,.52,z+.45,ink('#7a5a38'));for(const [a,b] of [[-.5,-.35],[.5,-.35],[-.5,.35],[.5,.35]])m.box(x+a-.05,0,z+b-.05,x+a+.05,.44,z+b+.05,ink('#6a4c2e'));m.as(PAINT);const s=(r,y)=>[r,y];for(let k=0;k<6;k++){const r=[.4,.44,.43,.38,.29,.15],h=.17;m.tube(x,.52+k*h,.52+(k+1)*h,z,r[k],(r[k]+(r[k+1]||.03))/2,ink(k%2?'#c79a4a':'#b3853a'),0,0,0,9,k===5);}m.box(x-.09,.54,z+.38,x+.09,.68,z+.46,ink('#1d140c'));workshop.block('hive',x,z,0,.55,.45,0,1.5);}
 },{far:[330,250,190]});
 const found=(id,quiet)=>{if(typeof lundBook!=='undefined')lundBook.find('park',id,quiet);};
 // ---- Manure. What has landed in a bed counts for all that grows within reach of it; a little later the further away.
 let share=0,fedAll=0,tall=1.7,speed=0,done=false,popAt=-9,pops=0,thanks=-9,visits=[],bloom=-1e9;
 const reach=p=>1.9+.75*hitRadius(p.alt||20)*(p.spread||1)+(p.big?.9:0);
 const grown=(q,t)=>{const a=t-q.fed;return a<=0?0:1-Math.exp(-4.2*a)*Math.cos(8*a);};
 function manure(x,z,p){
  if(Math.abs(x-G.x)>50||Math.abs(z-G.z)>50)return false;const r=reach(p);let n=0,hit=null;
  for(const c of plots){if(Math.hypot(c.x-x,c.z-z)>c.r+r)continue;for(const q of c.list){const d=Math.hypot(q.x-x,q.z-z);if(d<r){hit||=q.bed;if(q.fed<1e8)continue;q.fed=elapsed+d*.1+q.late;q.bed.fed++;fedAll++;n++;}}}
  if(!hit)return false;share=fedAll/total;
  if(n){visits.push([x,z,elapsed]);if(visits.length>40)visits.shift();
   if(elapsed-popAt>.06){popAt=elapsed;const l=[0,2,4,7,9,12,14,16,19,21,24],f=330*2**(l[Math.min(10,Math.floor(share*11))]/12);for(let k=0;k<3;k++)tone(f*(1+.25*k)*.7,f*(1+.25*k)*1.5,.09,'sine',.055,.05+k*.085+.03*Math.random());pops++;}
   const b=hit;if(!b.said&&b.fed>b.all*.45){b.said=true;award(20,'GÖDSLAT',p,0,[x,2.6,z]);}
   if(elapsed-thanks>1.7){let g=null,far=30;for(const h of staff){const d=Math.hypot(h.x-x,h.z-z);if(!scored.has(h.id)&&d<far){far=d;g=h;}}if(g){thanks=elapsed;g.glad=elapsed;bubble(g.x,g.y+2.3,g.z,share<.9?['TACK!','MER!','MER! MER!','HIT OCKSÅ!','PRIMA GÖDSEL!','VILKEN DUVA!'][g.says=((g.says??-1)+1)%6]:'JAG GRÅTER!');}}
   if(!done&&share>.7){done=true;found('fingrar',true);bloom=elapsed;for(const c of plots)for(const q of c.list)if(q.fed>1e8){q.fed=elapsed+.6+Math.hypot(q.x-G.x,q.z-G.z)*.05;q.bed.fed++;fedAll++;}share=1;banner('GRÖNA FINGRAR','Hela Botaniska blommar. Tack för gödseln.','fest',3.4);fanfare(true);award(100,'GRÖNA FINGRAR',p,0,[G.x,8,G.z]);}}
  return true;}
 {const old=reset;reset=()=>{old();for(const c of plots)for(const q of c.list)q.fed=1e9;for(const b of beds){b.fed=0;b.said=false;}fedAll=share=speed=0;tall=1.7;done=false;popAt=thanks=-9;bloom=-1e9;visits=[];town.reset();for(const h of staff){h.glad=-9;h.clock=0;}};}
 // Where a drop comes down is seen where the splash is made. (One that lands on somebody's head is theirs.)
 {const old=splashAt;splashAt=(x,y,z,n,p,...a)=>{old(x,y,z,n,p,...a);if(p&&p.alt!==undefined&&y<1.2&&state==='play')manure(x,z,p);};}
 // ---- Those who work there, and those who have come to look
 const folk=[],staff=[],person=(id,x,z,yaw,c,label,shout,more)=>{const h={x,y:0,z,id:'park:'+id,i:Math.floor(x/tile),j:Math.floor(z/tile),route:0,walk:0,yaw,yaw0:yaw,running:false,c,phase:folk.length*3+1,fixed:true,base:15,label,shout,umb:false,glad:-9,clock:0,...more};folk.push(h);return h;};
 staff.push(person('kanna',519.2,-126.6,2.6,'#3f7a3a','TRÄDGÅRDSMÄSTAREN','JAG ÄR INGEN PLANTA!',{base:30,can:true}),person('karra',526,-125.7,0,'#47663a','TRÄDGÅRDSMÄSTAREN','JAG VÄXER INTE MER!',{base:30,barrow:true,fixed:false}),person('kanna2',548.4,-107.4,-1.3,'#3f7a3a','TRÄDGÅRDSMÄSTAREN','PÅ BLOMMORNA SA JAG!',{base:30,can:true}));
 for(const [x,z,yaw,c,label,shout] of [[532.4,-126.1,3.6,'#b8475a','BLOMSTERVÄNNEN','MIN HATT!'],[533.4,-125.9,3.5,'#d8c9a0','BLOMSTERVÄNNEN','DET DÄR ÄR INGEN ROS!'],[513.1,-139.8,1.4,'#2f6f9f','BLOMSTERVÄNNEN','MITT FÖNSTER ÄR ÖPPET!'],[534.6,-113.9,-3,'#7a4a8a','BLOMSTERVÄNNEN','MIN AKVARELL!'],[552.3,-108.6,1.1,'#c8743a','BLOMSTERVÄNNEN','DET VAR INTE EN GRODA!'],[522.3,-159.2,.1,'#e0b23a','BLOMSTERVÄNNEN','MIN SELFIE!']])person('gast'+folk.length,x,z,yaw,c,label,shout);
 // The barrow goes round the round bed, with a rest at each quarter.
 const round=t=>{const q=Math.floor(t/26),f=(t/26-q)*26,e=ramp(f,1,24.6);return (q+mix(e,(f-1)/23.6,.0))*tau/4;};
 function stepFolk(dt){
  for(const h of folk){
   if(scored.has(h.id)){h.armsUp=undefined;h.dance=0;h.fixed=true;people.push(h);continue;}
   const glad=elapsed-h.glad,happy=glad>=0&&glad<2.4;h.y=happy?.34*Math.abs(Math.sin(glad*7.4))*(1-glad/2.4):0;
   if(h.barrow){if(!happy)h.clock+=dt;const a=round(h.clock+3),x=G.x+Math.sin(a)*11.1,z=G.z+Math.cos(a)*11.1;h.x=x;h.z=z;h.yaw=a+Math.PI/2;h.fixed=false;h.armsUp=happy?1:.16;}
   else{h.yaw=h.yaw0+(h.can?.35*Math.sin(elapsed*.7+h.phase):glance(h));h.armsUp=happy?1:h.can?.17:undefined;}
   h.dance=0;people.push(h);}
 }
 {const old=gather;gather=(dt=0)=>{old(dt);if(near(G.x,G.z,170))stepFolk(dt);town.folk(dt);};}
 // The great sunflower follows what has been given with a swing, and all heads turn after the bird.
 let turnTo=0;
 function stepGarden(dt){
  if(!near(G.x,G.z,420))return;const want=1.7+15.5*share;speed+=((want-tall)*9-speed*3.2)*dt;tall+=speed*dt;
  const look=(q,x,z,most)=>{const a=Math.atan2(bird.x-x,bird.z-z),d=wrap(a-q+Math.PI,tau)-Math.PI;return q+clamp(d*2.4,-most,most)*dt;};turnTo=look(turnTo,G.x,G.z,1.3);
  if(near(G.x,G.z,110))for(const q of suns)if(q.fed<elapsed)q.turn=look(q.turn??q.yaw,q.x,q.z,1.7);
 }
 {const old=updateWarmth;updateWarmth=dt=>{old(dt);stepGarden(dt);town.step(dt);};}
 // ---- The picture. Wind runs over the flowers in long waves, and the bird leaves a wake in them when it comes low.
 const [butterfly,flutter]=[0,1].map(low=>{const m=new Mesh(),dark=ink('#2a1c14');if(low)m.tri([-.16,.015,0],[.05,.015,-.03],[.16,.015,.01],dark).tri([-.16,.015,0],[.16,.015,-.01],[.05,.015,.03],dark);else m.ball(0,0,0,.16,.028,.028,dark,0,0,0,5,4);for(const s of [-1,1]){const p=s>0?1:2,w=(x,z)=>[x,.01,s*z];m.tri(w(.1,.01),w(.24,.3),w(-.02,.34),WHITE,1,p).tri(w(.1,.01),w(-.02,.34),w(-.03,.01),WHITE,1,p).tri(w(-.02,.01),w(-.05,.25),w(-.24,.2),[.8,.7,.75],1,p).tri(w(.24,.3),w(.2,.36),w(-.02,.34),dark,0,p);}return workshop.moving(m,{shadow:false});});
 const wingCol=['#f0c419','#e8730f','#4a78d0','#f4efe2','#d0402f','#9fd0e8'].map(ink);
 const bee=(()=>{const m=new Mesh();m.ball(0,0,.03,.045,.04,.05,ink('#e0a312'),0,0,0,5,3).ball(0,0,-.05,.04,.036,.05,ink('#241608'),0,0,0,5,3);for(const s of [-1,1])m.tri([s*.02,.03,0],[s*.13,.08,.03],[s*.11,.08,-.06],[.75,.8,.85]);return workshop.moving(m,{shadow:false});})();
 const barrow=(()=>{const m=new Mesh(),paint=ink('#3d7a4a'),dark=ink('#22262a'),wood=ink('#8a6a42');m.as(PAINT);m.loft([[-.42,.42,.78,.22,.36],[.3,.34,.82,.2,.4]],paint);m.as(PLANKS);for(const s of [-1,1]){m.beam([s*.3,.72,-1.1],[s*.16,.3,.62],.028,wood);m.beam([s*.24,.46,-.3],[s*.26,0,-.42],.024,dark);}m.as(PAINT);m.wheel(0,.2,.6,.2,.09,1,dark,ink('#c9c4b6'),9);
  m.as(CLOTH);m.ball(0,.76,-.05,.3,.17,.34,soil,0,0,0,7,4);five.forEach(([x,z],k)=>m.ball(x*.8,.94+.03*k,z*.8-.05,.1,.09,.1,ink(['#e0567e','#f0c419','#c2203a','#f2ede2','#8a4fc0'][k]),0,0,0,5,3));return workshop.moving(m,{shadow:'high'});})();
 const can=(()=>{const m=new Mesh().as(SHEET),c=ink('#4f8a8c'),d=ink('#3c6c70');m.tube(0,-.15,.15,0,.13,.12,c,0,0,0,8);m.beam([0,-.08,.1],[0,.16,.4],.022,d).ball(0,.18,.42,.06,.05,.05,d,0,0,0,6,4);m.beam([0,.14,-.1],[0,.27,0],.014,d).beam([0,.27,0],[0,.14,.1],.014,d);return workshop.moving(m,{shadow:'high'});})();
 const lookTo=[[130,24],[96,11],[70,0]],few=[.9,.5,.27],large=[1.03,1.24,1.52],flock=[30,16,8],bloomTo=[46,0,0],water=ink('#a9cfe0');
 function garden(){
  const [far,close]=lookTo[gfx],t=elapsed,off=Math.hypot(camera.x-G.x,camera.z-G.z);if(off>420)return;
  // the great one
  if(inView(G.x,tall/2,G.z,tall/2+3)){const r=.42+.105*tall,sway=.035*Math.sin(t*1.1)+clamp(speed*.02,-.12,.12),thick=.05+.017*tall,kick=t-popAt,nod=.12*Math.sin(t*.9)+(kick<.5?.18*Math.sin(kick*20)*(1-kick*2):0);
   stalk.add(G.x,.3,G.z,turnTo,thick,tall,thick,WHITE,MADE,0,0,sway);for(let k=0;k<Math.min(8,2+Math.floor(tall*.45));k++){const y=.3+tall*(.16+.085*k),a=turnTo+k*2.2+.5,l=(.3+.12*tall)*(1-.07*k);frond.add(G.x,y,G.z,a,l,l,l,WHITE,MADE,0,0,-.12+.05*Math.sin(t*1.3+k));}
   head.add(G.x+Math.sin(turnTo)*tall*sway,tall+.3,G.z+Math.cos(turnTo)*tall*sway,turnTo+.08*Math.sin(t*.7),r,r,r,WHITE,MADE,0,0,nod);}
  if(off>far+60)return;
  const bx=bird.x,bz=bird.z,low=state==='play'||crash?sat(1-(bird.y-1)/11):0,k0=few[gfx],big=large[gfx];
  for(const c of plots){
   const d=Math.hypot(c.x-camera.x,c.z-camera.z);if(d>far+c.r||!inView(c.x,1.2,c.z,c.r+1.6))continue;
   const fine=d<close,fade=ramp(far-d,0,far*.22),thin=gfx?ramp(d,16,58):0,most=c.list.length*k0*(1-.45*thin)*(fade<.5?.5+fade:1),n=Math.ceil(most),wide=1+.3*thin,brush=low>0&&Math.hypot(c.x-bx,c.z-bz)<c.r+8;
   for(let k=0;k<n;k++){const q=c.list[k],g=grown(q,t),lily=q.kind==='lily',s=q.size*(gfx?clamp((most-k)/3,0,1):1)*(lily?1:mix(big,1,g)*wide)*(1+(lily?.5:.95)*g)*(.35+.65*fade);let lean=lily?0:(.075*Math.sin(t*1.9-q.x*.42-q.z*.27)+.03*Math.sin(t*3.7+q.seed))*(1+.4*g);
    if(brush&&!lily){const x=q.x-bx,z=q.z-bz,e=Math.hypot(x,z)||1;if(e<8){const w=low*(1-e/8);lean+=.75*w*(x*q.dx+z*q.dz)/e+.12*w*Math.sin(t*17+q.seed);}}
    flora[lily||fine||g>.4&&d<bloomTo[gfx]?q.kind:'far'].add(q.x,lily?.02:.1,q.z,q.yaw,s,lily?s:s*(1+.35*g),s,g>.5?q.rich:q.col,MADE,0,0,lean);}
  }
  for(let k=0;k<suns.length;k+=gfx+1){const q=suns[k];if(q.fed>t)continue;const g=grown(q,t),h=(2.1+2.3*R(q.seed,1,51))*Math.max(.02,g);if(!inView(q.x,h/2,q.z,h/2+1))continue;const w=Math.max(.3,Math.min(h,2.6)*.95+.12*h);(gfx?sunnyLow:sunny).add(q.x,.1,q.z,q.turn??q.yaw,w,h,w,WHITE,MADE,0,0,.05*Math.sin(t*1.6-q.x*.4)+.03*Math.sin(t*2.7+q.seed));}
  // butterflies: some always, one more for every place that has been given something
  if(off<far+20){const n=flock[gfx],put=(x,y,z,k,size)=>{const [X,Y,Z]=giveWay(x,y,z);(gfx?flutter:butterfly).add(X,Y,Z,Math.sin(t*.8+k)*2.4+k*2,size,size,size,wingCol[k%6],0,t*(17+k%5)+k,1.05,.25);};
   for(let k=0;k<n;k++){const p=plots[(k*7)%plots.length],a=t*(.35+.1*(k%4))*(k%2?1:-1)+k*2.1,r=2+1.6*Math.sin(t*.31+k);put(p.x+Math.sin(a)*r+.5*Math.sin(t*2.3+k),1+.45*Math.sin(t*1.7+k*1.3)+.3*Math.sin(t*3.1+k),p.z+Math.cos(a*.9)*r,k,.95);}
   for(let k=0;k<visits.length;k+=gfx>1?3:1){const [x,z,at]=visits[k],u=t-at-.4;if(u<0)continue;for(let i=0;i<(gfx?1:2);i++){const e=ramp(u,0,3.4+i),a=k*2.4+i*2+u*.8,r=mix(14,1.5+.8*Math.sin(u*.7+k),e);put(x+Math.sin(a)*r,mix(7,1.7+.5*Math.sin(u*2.1+k),e),z+Math.cos(a)*r,k+i*3,1.15);}}}
  if(off<70&&(!gfx||gfx<2&&Math.hypot(camera.x-hive[0],camera.z-hive[1])<26))for(let k=0;k<(gfx?8:16);k++){const home=k%2,p=home?null:plots[(k*5)%plots.length],[x,z]=home?hive:[p.x,p.z],r=home?.9:1.8,a=t*(1.6+.3*(k%3))+k*1.7;bee.add(x+Math.sin(a)*r+.2*Math.sin(t*9+k),1.15+.35*Math.sin(t*2.6+k*2)+.05*Math.sin(t*13+k),z+Math.cos(a*1.3)*r,a+Math.PI/2,1.5,1.5,1.5,WHITE,0);}
  // the tools of the gardeners
  if(off<far+20)for(const h of staff){if(scored.has(h.id)&&!h.barrow||!inView(h.x,1,h.z,2))continue;const sz=clamp(((h.barrow?[170,75,55]:[170,48,34])[gfx]-Math.hypot(h.x-camera.x,h.z-camera.z))/8,0,1);if(!sz)continue;const s=Math.sin(h.yaw),c=Math.cos(h.yaw),glad=t-h.glad<2.4&&t>h.glad;
   if(h.barrow)barrow.add(h.x+s*1.35,0,h.z+c*1.35,h.yaw,sz,sz,sz,WHITE,MADE);
   else if(!glad){const x=h.x+s*.5,z=h.z+c*.5,tip=.5+.12*Math.sin(t*1.3+h.phase);can.add(x,1.08,z,h.yaw,sz,sz,sz,WHITE,MADE,0,0,tip);if(gfx<2)for(let k=0;k<7;k++){const u=(t*2.1+k/7)%1,f=.42+.75*u;M.dot.add(x+s*f+c*.05*(k%3-1)*u*3,1.08-.02-1.02*u*u,z+c*f-s*.05*(k%3-1)*u*3,0,.022,.035,.022,water,-1);}}}
 }
 workshop.fill(garden);
 // ==== Stadsparken ====
 const town=(()=>{
  const P={x:-452,z:-492},parts=[],out=[],guests=[],spot=(x,z,r)=>{for(let k=0;k<60;k++){const a=k*2.4,q=.9*Math.sqrt(k),X=x+Math.sin(a)*q,Z=z+Math.cos(a)*q;if(workshop.free(X,Z,r))return [X,Z];}return [x,z];};
  const who=(id,x,z,yaw,c,label,shout,more)=>{const h=person(id,x,z,yaw,c,label,shout,more);folk.splice(folk.indexOf(h),1);return h;};
  // ---- Blankets on the grass, with food, and people who sit round it: a model of their own as long as nothing has hit them
  const skin=[ink('#e0a98a'),ink('#8a5636')],sitters=[0,1,2,3].map(n=>{const v=n%2,low=n>1,m=new Mesh(),leg=ink(v?'#4a4038':'#33507a'),hair=ink(v?'#1d1512':'#8a5a2a'),S=skin[v];m.as(CLOTH);
    if(low){const limb=(a,b,r,c,t=0)=>{const q=(p,k)=>[p[0]+Math.sin(k*tau/3)*r,p[1]+Math.cos(k*tau/3)*r,p[2]+Math.cos(k*tau/3)*r*.3];for(let k=0;k<3;k++)m.quad(q(a,k),q(a,k+1),q(b,k+1),q(b,k),c,t);};m.tube(0,.06,.56,0,.18,.16,WHITE,1,0,0,5,false).ball(0,.56,0,.2,.09,.12,WHITE,1,0,0,5,3);
     for(const s of [-1,1]){limb([s*.1,.12,.02],[s*.33,.24,.36],.085,leg);limb([s*.33,.24,.36],[-s*.1,.07,.48],.07,leg);limb([s*.2,.54,0],[s*.27,.32,.14],.055,WHITE,1);m.as(PAINT);limb([s*.27,.32,.14],[s*.13,.3,.36],.045,S);m.as(CLOTH);}
     m.as(PAINT).ball(0,.78,.01,.105,.16,.115,S,0,0,0,6,4).ball(0,.86,-.03,.125,.125,.125,hair,0,0,0,6,3);if(!v)m.ball(0,.72,-.09,.09,.15,.06,hair,0,0,0,4,3);return workshop.moving(m,{shadow:false});}
    m.tube(0,.06,.56,0,.17,.15,WHITE,1,0,0,7).ball(0,.56,0,.2,.09,.12,WHITE,1,0,0,7,4);for(const s of [-1,1]){m.beam([s*.1,.12,.02],[s*.33,.24,.36],.075,leg).beam([s*.33,.24,.36],[-s*.08,.08,.44],.06,leg).box(-s*.08-.07,.02,.38,-s*.08+.07,.13,.56,ink('#e4e0d4'));
     m.beam([s*.2,.54,0],[s*.27,.32,.14],.048,WHITE,1).as(PAINT).beam([s*.27,.32,.14],[s*.13,.3,.36],.038,S).as(CLOTH);}
    m.as(PAINT).tube(0,.6,.7,0,.055,.05,S,0,0,0,6,false).ball(0,.81,.01,.105,.135,.115,S,0,0,0,8,6).ball(0,.86,-.025,v?.118:.125,.12,.125,hair,0,0,0,8,5);if(!v)m.ball(0,.72,-.09,.09,.15,.06,hair,0,0,0,6,4);return workshop.moving(m,{shadow:false});}),shade0=(()=>{const m=new Mesh();m.ball(0,.36,-.02,.17,.32,.12,WHITE,0,0,0,6,4).ball(0,.81,0,.09,.12,.1,WHITE,0,0,0,5,3).ball(0,.13,.3,.33,.1,.2,WHITE,0,0,0,6,3);workshop.moving(m);solidScene.splice(solidScene.indexOf(m),1);return m;})(); // (the last one only throws the shadow)
  const guitar=(()=>{const m=new Mesh().as(SHINY),a=ink('#b8742c'),b=ink('#3a2412');m.ball(-.12,0,0,.17,.15,.05,a,0,0,0,9,4).ball(.08,.03,0,.125,.115,.048,a,0,0,0,8,4).ball(-.03,.01,.04,.05,.05,.015,b,0,0,0,7,3).beam([.15,.04,.03],[.72,.2,.03],.022,b).box(.7,.16,.0,.84,.27,.05,b);return workshop.moving(m,{shadow:false});})();
  const cake=(()=>{const m=new Mesh().as(PAINT);m.tube(0,.02,.13,0,.2,.2,ink('#e9c39a'),0,0,0,11).tube(0,.13,.19,0,.205,.19,ink('#e88aa6'),0,0,0,11);for(let k=0;k<6;k++)m.ball(Math.sin(k*tau/6)*.14,.21,Math.cos(k*tau/6)*.14,.03,.035,.03,ink('#c21f2c'),0,0,0,5,3);return workshop.moving(m,{shadow:false});})();
  const ant=(()=>{const m=new Mesh(),c=ink('#1c1210');m.ball(0,.05,-.06,.035,.035,.05,c,0,0,0,5,3).ball(0,.05,.01,.02,.02,.03,c,0,0,0,4,3).ball(0,.06,.07,.03,.03,.032,c,0,0,0,5,3);for(const s of [-1,1])for(let k=0;k<3;k++)m.tri([0,.05,.02*k-.02],[s*.09,.0,.07*(k-1)-.012],[s*.09,.0,.07*(k-1)+.012],c);return workshop.moving(m,{shadow:false});})();
  const plaid=[['#b3303a','#efe6d6'],['#2f6a8f','#e9dfc4'],['#3f7a46','#f0d9a0']],tunesOf=['MIN MACKA!','FILTEN ÄR NYTVÄTTAD!','MIN POTATISSALLAD!','SÅSEN!','MIN JORDGUBBE!','JAG HADE JUST LAGT MIG!','MYSIGT, SA DU!'];
  const rugs=[[-484,-507],[-458,-494],[-424,-496]].map(([x,z],n)=>{const [X,Z]=spot(x,z,2.6),yaw=n*1.1+.3,s=Math.sin(yaw),c=Math.cos(yaw),b={x:X,z:Z,yaw,n,hit:1e9,at:(u,v)=>[X+u*c+v*s,Z-u*s+v*c]};
   for(let k=0;k<3+(n===1);k++){const a=k*tau/(3+(n===1))+.5,[x,z]=b.at(Math.sin(a)*1.25,Math.cos(a)*1.05),strums=n===1&&k===0;guests.push(who('filt'+n+k,x,z,Math.atan2(X-x,Z-z),strums?'#c9a24a':colors[(n*5+k*3)%colors.length],strums?'TRUBADUREN':'PICKNICK',strums?'JAG KAN BARA WONDERWALL!':tunesOf[(n*3+k)%7],{base:strums?40:20,rug:b,strums,v:(n+k)%2}));}
   return b;});
  parts.push(m=>{for(const b of rugs){m.as(CLOTH);const [p,q]=plaid[b.n].map(ink),U=8,V=6;for(let i=0;i<U;i++)for(let j=0;j<V;j++){const c=(i+j)%2?p:i%2?shade(p,.7):q,at=(i,j)=>{const [x,z]=b.at((i/U-.5)*2.7,(j/V-.5)*2.1);return [x,.075+.025*Math.sin(i*2.1+j*1.7),z];};put(m,[at(i,j),at(i,j+1),at(i+1,j+1)],UP,c);put(m,[at(i,j),at(i+1,j+1),at(i+1,j)],UP,c);}
    const box=(u,v,w,h,d,c,y=.08)=>{const [x,z]=b.at(u,v);m.box(x-w,y,z-d,x+w,y+h,z+d,ink(c));},tin=(u,v,r,h,c,r1=r,y=.08)=>{const [x,z]=b.at(u,v);m.tube(x,y,y+h,z,r,r1,ink(c),0,0,0,7);};
    m.as(PLANKS);box(-.72,.1,.24,.26,.17,'#a5763d');box(-.72,.1,.26,.03,.19,'#8a5f30',.34);m.as(PAINT);tin(.55,-.4,.045,.22,'#3a6b3c',.045);tin(.55,-.4,.018,.12,'#3a6b3c',.016,.3);tin(.75,-.28,.04,.1,'#e6e2d8');tin(.3,-.55,.04,.1,'#c8443a');tin(.45,.45,.16,.025,'#f1ede2');tin(-.2,-.6,.16,.025,'#f1ede2');
    const [x,z]=b.at(.45,.45);for(let k=0;k<3;k++)m.ball(x+.08*Math.sin(k*2),.13,z+.08*Math.cos(k*2),.06,.035,.045,ink(['#d9a45a','#7fae4a','#cf3a34'][k]),0,0,0,5,3);const [X,Z]=b.at(-.2,-.6);m.ball(X,.13,Z,.1,.09,.06,ink('#c8323a'),0,0,0,6,4);m.ball(X,.12,Z,.115,.085,.05,ink('#3c7a34'),0,0,0,6,4);}
  });
  // ---- The kite: a point on a string that swings about in the wind, or is off with the bird, or on its way down.
  const [fx,fz]=spot(-471,-500,1.6),flier=who('drake',fx,fz,1.9,'#d0402f','DRAKFLYGAREN','SLÄPP SNÖRET, SA DU?',{base:40}),K={x:0,y:0,z:0,vx:0,vy:0,vz:0,mode:'',at:0,roll:0,tail:[],mess:0,size:1},knots=13;
  const sails=['#d92b2b','#f2c21a','#2f74c0','#f2c21a'].map(ink),line=[.55,.55,.5];
  const wish=t=>{const loop=t%19,dip=loop>13?Math.sin((loop-13)/6*Math.PI)**2:0,a=1.75+.42*Math.sin(t*.43)+.16*Math.sin(t*1.1)+dip*1.1*Math.sin((loop-13)*2.1),e=.86+.12*Math.sin(t*.61+1)-dip*.34*(1-Math.cos((loop-13)*2.1)),L=25;return [fx+Math.sin(a)*Math.cos(e)*L,1.9+Math.sin(e)*L,fz+Math.cos(a)*Math.cos(e)*L];};
  function kiteReset(){const [x,y,z]=wish(0);Object.assign(K,{x,y,z,vx:0,vy:0,vz:0,mode:'fly',at:-9,roll:0,mess:0,size:1});K.tail=Array.from({length:knots},(_,k)=>[x+k*.2,y-1.4-k*.4,z,x+k*.2,y-1.4-k*.4,z]);}
  function kite(dt){
   const t=elapsed,b=bird,since=t-K.at;let [x,y,z]=wish(t),k=5,c=3.2;
   if(K.mode==='tow'){const s=Math.sin(b.angle),q=Math.cos(b.angle);const o=2.5+.7*Math.sin(t*2.1);x=b.x+s*1.6+q*o;y=b.y+.5+.35*Math.sin(t*3.3);z=b.z+q*1.6-s*o;k=26+60*sat(since);c=9;K.vx+=s*b.speed*c*dt;K.vy+=(b.vy||0)*c*dt;K.vz+=q*b.speed*c*dt;if(since>9||Math.hypot(b.x-fx,b.z-fz)>150){K.mode='fly';K.at=t;bubble(b.x,b.y+1.6,b.z,'HEJ DÅ!');}}
   else if(K.mode==='fall'){if(since<6.5){x=fx+11+3*Math.sin(since*3)*(1-sat(since/3));z=fz-3+3*Math.cos(since*3)*(1-sat(since/3));y=Math.max(.35,K.y-9);k=K.y<1?8:1.4;c=2.6;}else{K.mode='fly';K.at=t;}}
   else if(since<6&&since>=0){k=1.1+since*.6;c=2.6;} // (on its way up again, or back)
   K.vx+=((x-K.x)*k-K.vx*c)*dt;K.vy+=((y-K.y)*k-K.vy*c)*dt;K.vz+=((z-K.z)*k-K.vz*c)*dt;K.x+=K.vx*dt;K.y=Math.max(.3,K.y+K.vy*dt);K.z+=K.vz*dt;
   const dx=K.x-fx,dz=K.z-fz,l=Math.hypot(dx,dz)||1,side=(K.vx*dz-K.vz*dx)/l;K.size+=((K.mode==='tow'?.5:1)-K.size)*Math.min(1,dt*3);K.roll+=(clamp(side*.16,-1.3,1.3)-K.roll)*Math.min(1,dt*5);
   // the tail: knots that keep their distance, and the wind in it
   let px=K.x,py=K.y-1.3*K.size,pz=K.z;for(let i=0;i<knots;i++){const q=K.tail[i],wind=5+2*Math.sin(t*5.3-i*.7),gx=q[0]-q[3],gy=q[1]-q[4],gz=q[2]-q[5];q[3]=q[0];q[4]=q[1];q[5]=q[2];q[0]+=gx*.96+wind*dt*dt;q[1]+=gy*.96-5.5*dt*dt;q[2]+=gz*.96+2.6*Math.sin(t*7-i*.9)*dt*dt;const ex=q[0]-px,ey=q[1]-py,ez=q[2]-pz,e=Math.hypot(ex,ey,ez)||1,f=(i?.42:.1)*(.35+.65*K.size);q[0]=px+ex/e*f;q[1]=Math.max(.06,py+ey/e*f);q[2]=pz+ez/e*f;px=q[0];py=q[1];pz=q[2];}
   if(K.mode==='fly'&&since>4&&Math.hypot(b.x-K.x,b.y-K.y,b.z-K.z)<1.75&&!scored.has('park:tow'+Math.floor(t/20))){K.mode='tow';K.at=t;award(40,'DRAKTJUV',null,K.y,[K.x,K.y+1,K.z]);bubble(fx,2.4,fz,'MIN DRAKE!');whoosh();found('drake');flier.glad=t;}
  }
  function drawKite(){
   if(!inView(K.x,K.y,K.z,7)&&!inView(fx,8,fz,20))return;const hx=fx+.22,hy=2.05,hz=fz+.1;let rx=K.x-hx,ry=K.y-hy,rz=K.z-hz;if(K.mode==='tow'){rx=-Math.sin(bird.angle);ry=.55;rz=-Math.cos(bird.angle);}const l=Math.hypot(rx,ry,rz)||1;rx/=l;ry/=l;rz/=l;
   const flat=K.mode==='fall'&&K.y<.8,d=ry;let ux=-rx*d,uy=1-ry*d,uz=-rz*d;if(flat){ux=1;uy=0;uz=0;rx=0;ry=1;rz=0;}const ul=Math.hypot(ux,uy,uz)||1;ux/=ul;uy/=ul;uz/=ul;let sx=uy*rz-uz*ry,sy=uz*rx-ux*rz,sz=ux*ry-uy*rx;const cr=Math.cos(K.roll),sr=Math.sin(K.roll),Ux=ux*cr+sx*sr,Uy=uy*cr+sy*sr,Uz=uz*cr+sz*sr;sx=sx*cr-ux*sr;sy=sy*cr-uy*sr;sz=sz*cr-uz*sr;
   const S=K.size,at=(a,b,f)=>[K.x+(sx*a+Ux*b+rx*f)*S,K.y+(sy*a+Uy*b+ry*f)*S,K.z+(sz*a+Uz*b+rz*f)*S],T=at(0,1.35,0),B=at(0,-1.55,0),L=at(-1.1,.4,.12),Q=at(1.1,.4,.12),M=at(0,.4,-.16);dyn.tri(T,L,M,sails[0]);dyn.tri(T,M,Q,sails[1]);dyn.tri(B,M,L,sails[1]);dyn.tri(B,Q,M,sails[2]);
   if(K.mess>0)for(let k=0;k<7;k++){const a=k*tau/7,b=a+tau/7,r=.42;dyn.tri(at(.15,.3,-.2),at(.15+Math.sin(a)*r*(.8+.3*(k%2)),.3+Math.cos(a)*r,-.18),at(.15+Math.sin(b)*r*(.8+.3*((k+1)%2)),.3+Math.cos(b)*r,-.18),splatCol);}
   let p=B;for(let i=0;i<knots;i++){const q=K.tail[i],w=.045;dyn.tri([p[0],p[1]-w,p[2]],[p[0],p[1]+w,p[2]],[q[0],q[1],q[2]],sails[2]);if(i%2){const a=elapsed*3+i,c=Math.cos(a)*.2*S,s=Math.sin(a)*.2*S,col=sails[(i>>1)%3];dyn.tri([q[0],q[1],q[2]],[q[0]+c,q[1]+.14,q[2]+s],[q[0]+c,q[1]-.12,q[2]+s],col);dyn.tri([q[0],q[1],q[2]],[q[0]-c,q[1]+.14,q[2]-s],[q[0]-c,q[1]-.12,q[2]-s],col);}p=q;}
   if(K.mode==='tow'){const a=birdPoint([0,-.22,-.05]),w=.012;dyn.tri([a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],M,line);dyn.tri([a[0],a[1]-w,a[2]],[a[0],a[1]+w,a[2]],M,line);return;}const n=8,sag=flat?0:.05*l;let a=[hx,hy,hz];for(let i=1;i<=n;i++){const u=i/n,q=[mix(hx,M[0],u),mix(hy,M[1],u)-sag*4*u*(1-u),mix(hz,M[2],u)],w=.012+.0009*Math.hypot(q[0]-camera.x,q[2]-camera.z);dyn.tri([a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],[q[0],q[1],q[2]+w],line);dyn.tri([a[0]+w,a[1],a[2]],[q[0]+w,q[1],q[2]],[q[0]-w,q[1],q[2]],line);a=q;}
  }
  // ---- The dog and the frisbee: ten seconds from throw to throw, and each one goes another way.
  const rover=(()=>{const n=dogMesh().count*STRIDE,S=STRIDE*3,m=new Mesh();for(let k=0;k<n;k+=S)if(corners[k+6]!==.25||corners[k+7]>.04)m.d.push(...corners.subarray(k,k+S));return workshop.moving(m);})(); // the dog of the town, but off its lead
  const [tx,tz]=spot(-438,-510,1.4),thrower=who('frisbee',tx,tz,-1.7,'#e0b23a','FRISBEEKASTAREN','APPORT, SA JAG!',{base:25}),D={x:tx-1.2,z:tz,y:0,yaw:-1.7,run:0,v:0,shake:-9,hit:-9},disc={x:0,y:-9,z:0,n:-1,got:-9},ROUND=10.4;
  const plate=(()=>{const m=new Mesh().as(SHINY),c=ink('#e8432a'),e=ink('#f5efe2');spun(m,0,0,[[.24,-.02],[.27,.0],[.24,.035],[.12,.045],[0,.045]],k=>k<2?c:k<3?e:c,12);return workshop.moving(m,{shadow:false});})();
  const wayOf=n=>{const a=-1.72+.6*(R(n,1,61)-.5),d=15+4*R(n,2,61);return [Math.sin(a),Math.cos(a),d];};
  function dogAt(f,n){ // where the dog is f seconds into the round
   const [s,c,d]=wayOf(n),X=(u,v)=>[tx+s*u+c*v,tz+c*u-s*v],home=X(1.3,.7);
   if(f<.45)return [...home,0];if(f<3.1){const u=(f-.45)/2.65,e=u*u*(1.9-.9*u),q=X(1.3+(d-.3)*e,.7*(1-u));const j=sat((f-2.35)/.75);return [...q,3.5*j*(1-j)];} // out, and up in the air at the end
   const end=X(d+1,0);if(f>=8.7)return [...home,0];const u=(f-3.1)/5.6,e=u<.12?u*1.6-u*u*2.6:mix(.1546,1,ramp(u,.12,1)*.35+.65*(u-.12)/.88),g=1-e,A=X(d+5.5,.5),B=X(d*.6,-6.5);
   return [g*g*g*end[0]+3*g*g*e*A[0]+3*g*e*e*B[0]+e*e*e*home[0],g*g*g*end[1]+3*g*g*e*A[1]+3*g*e*e*B[1]+e*e*e*home[1],0];}
  function dog(dt){
   const n=Math.floor(elapsed/ROUND),f=elapsed-n*ROUND,[s,c,d]=wayOf(n),x=D.x,z=D.z,[X,Z,y]=dogAt(f,n),k=1-Math.exp(-dt*14);D.x+=(X-D.x)*k;D.z+=(Z-D.z)*k;D.y+=(y-D.y)*(1-Math.exp(-dt*22));
   const vx=(D.x-x)/dt,vz=(D.z-z)/dt,v=Math.hypot(vx,vz);D.v+=(v-D.v)*Math.min(1,dt*10);D.run+=v*dt*4.6;const face=v>.5?Math.atan2(vx,vz):f<.6||f>8.7?Math.atan2(s,c):D.yaw,t=wrap(face-D.yaw+Math.PI,tau)-Math.PI;D.yaw+=clamp(t*7,-6,6)*dt;
   thrower.yaw+=clamp(wrap(Math.atan2(s,c)-thrower.yaw+Math.PI,tau)-Math.PI,-2*dt,2*dt);thrower.armsUp=f>9.7?.45*ramp(f,9.7,ROUND):f<.35?.45:f<1.1?.45*(1-ramp(f,.35,1.1)):0;
   if(disc.n!==n&&disc.got<elapsed-7){disc.n=n;disc.got=-9;}
   if(disc.got>0&&elapsed-disc.got<7){const [px,py,pz]=birdPoint([0,-.3,.12]);disc.x=px;disc.y=py;disc.z=pz;}
   else if(disc.n!==n)disc.y=-9;
   else if(f<.35||f>9.1){disc.x=tx+s*.45;disc.z=tz+c*.45;disc.y=f<.35?1.25:mix(.2,1.2,ramp(f,9.1,9.8));}
   else if(f<2.75){const u=(f-.35)/2.4,e=1-(1-u)**1.35,q=.9+(d-1.2)*e;disc.x=tx+s*q+c*1.6*Math.sin(u*Math.PI);disc.z=tz+c*q-s*1.6*Math.sin(u*Math.PI);disc.y=1.35+2.1*Math.sin(u*Math.PI)+.2*u;
    if(Math.hypot(bird.x-disc.x,bird.y-disc.y,bird.z-disc.z)<1.5&&!racing){disc.got=elapsed;award(60,'FRISBEETJUV',null,2,[disc.x,disc.y+1,disc.z]);bubble(D.x,1.5,D.z,'VOFF?!');bark(1);found('frisbee');}}
   else{const a=D.yaw,m=f<8.8?1:0;disc.x=D.x+Math.sin(a)*.62*(m||.9);disc.z=D.z+Math.cos(a)*.62*(m||.9);disc.y=(m?.62:mix(.62,.12,sat((f-8.8)/.2)))+D.y;}
  }
  const bark=k=>{const g=loud(D.x,D.z,70)*k;if(g>.05)for(const d of [0,.19]){burst({type:'bandpass',from:900,to:480,q:2,gain:.16*g,attack:.006,dur:.09,delay:d});tone(420,230,.09,'sawtooth',.035*g,d);}};
  // ---- The duck and her young: round the fountain, up on the grass and back, in a row. When something comes at them they are all over the place, and then they find back.
  const wx=-472.8,wz=-477,row=(()=>{const p=[];for(let k=0;k<13;k++){const a=.7-k*.62;p.push([wx+Math.sin(a)*3,wz+Math.cos(a)*3]);}p.push([-476.4,-472.9],[-479.2,-469.6],[-479.4,-465.8],[-475.4,-463.6],[-470.4,-463.9],[-467.4,-466.9],[-468.6,-471.4]);
   const n=p.length,o=[];let len=0;for(let i=0;i<n;i++)for(let j=0;j<10;j++){const u=j/10,q=k=>p[(i+k+n)%n],f=k=>.5*(2*q(0)[k]+(q(1)[k]-q(-1)[k])*u+(2*q(-1)[k]-5*q(0)[k]+4*q(1)[k]-q(2)[k])*u*u+(3*q(0)[k]-q(-1)[k]-3*q(1)[k]+q(2)[k])*u**3),x=f(0),z=f(1);if(o.length)len+=Math.hypot(x-o.at(-1)[0],z-o.at(-1)[1]);o.push([x,z,len]);}len+=Math.hypot(o[0][0]-o.at(-1)[0],o[0][1]-o.at(-1)[1]);
   return {len,out:[-477.6,-471.6],back:[-468.2,-470.6],at(s,to){s=wrap(s,len);let a=0,b=o.length-1;while(a<b){const m=a+b+1>>1;if(o[m][2]<=s)a=m;else b=m-1;}const p=o[a],q=o[(a+1)%o.length],e=(a+1<o.length?q[2]:len)-p[2]||1,u=(s-p[2])/e;to[0]=mix(p[0],q[0],u);to[1]=mix(p[1],q[1],u);}};})();
  parts.push(m=>{const N=20,C=(r,k,y)=>[wx+Math.sin(k*tau/N)*r,y,wz+Math.cos(k*tau/N)*r],deep=ink('#1d4a52'),edge=ink('#9a9386');
   m.as(1);for(let k=0;k<N;k++){m.tri([wx,.13,wz],C(4.35,k,.13),C(4.35,k+1,.13),deep);}m.as(STONE);for(let k=0;k<N;k++){m.quad(C(4.3,k,.3),C(4.85,k,.3),C(4.85,k+1,.3),C(4.3,k+1,.3),edge);m.quad(C(4.85,k,0),C(4.85,k+1,0),C(4.85,k+1,.3),C(4.85,k,.3),edge);m.quad(C(4.3,k+1,.1),C(4.3,k,.1),C(4.3,k,.3),C(4.3,k+1,.3),shade(edge,.7));}
   m.as(PLANKS);for(const [x,z] of [row.out,row.back]){const l=Math.hypot(x-wx,z-wz),s=(x-wx)/l,c=(z-wz)/l,q=(r,w,y)=>[wx+s*r+c*w,y,wz+c*r-s*w];m.quad(q(4.7,-.4,.34),q(4.7,.4,.34),q(5.9,.4,.08),q(5.9,-.4,.08),ink('#9b7a4c'));m.quad(q(4.75,-.4,.34),q(4.75,.4,.34),q(3.7,.4,.12),q(3.7,-.4,.12),ink('#8a6b40'));}
   // lily pads, for the look of it
   m.as(CLOTH);for(let k=0;k<7;k++){const a=k*.9+3.4,r=3.55+.3*R(k,1,64),x=wx+Math.sin(a)*r,z=wz+Math.cos(a)*r;for(let q=0;q<6;q++){const b=k+q*.93,e=b+.93;put(m,[[x,.155,z],[x+Math.sin(b)*.3,.16,z+Math.cos(b)*.3],[x+Math.sin(e)*.3,.16,z+Math.cos(e)*.3]],UP,green[(q+k)%3]);}}
  });
  const duck=(()=>{const m=new Mesh(),bill=ink('#d9861f');m.ball(0,.2,-.04,.15,.13,.27,WHITE,1,0,0,8,5,.1).ball(0,.25,-.12,.165,.09,.2,[.72,.7,.68],1,0,0,7,4).ball(0,.33,.17,.065,.12,.07,[.9,.9,.9],1,0,0,6,4).ball(0,.46,.21,.085,.08,.095,[.86,.86,.86],1,0,0,7,5);m.tri([-.05,.45,.28],[.05,.45,.28],[0,.42,.41],bill).tri([-.05,.45,.28],[0,.39,.3],[.05,.45,.28],bill).tri([-.09,.22,-.26],[.09,.22,-.26],[0,.34,-.42],[.8,.8,.8],1);for(const s of [-1,1])m.ball(s*.072,.485,.25,.014,.016,.014,ink('#0e0c0a'),0,0,0,4,3).tri([s*.05,.12,0],[s*.11,0,.05],[s*.02,0,.05],bill);return workshop.moving(m,{shadow:false});})();
  const brood=Array.from({length:9},(_,k)=>({k,ox:0,oz:0,vx:0,vz:0,x:wx,z:wz,yaw:0,s:0,wet:1,hit:-9})),downy=[ink('#8a6a48'),ink('#ecc63a'),ink('#d9b04a')],tmp=[0,0];let panic=-9,quackAt=4;
  const quack=(g,n)=>{for(let k=0;k<n;k++){const d=k*.15+.03*Math.random(),f=430+60*Math.random();tone(f*1.25,f*.8,.1,'sawtooth',.045*g,d);burst({type:'bandpass',from:1300,to:900,q:3,gain:.09*g,attack:.008,dur:.09,delay:d});}},peep=(g,n)=>{for(let k=0;k<n;k++){const f=2500+900*Math.random();tone(f,f*1.25,.06,'sine',.022*g,k*.07+.06*Math.random());}};
  function ducks(dt){
   const near=Math.hypot(bird.x-brood[0].x,bird.z-brood[0].z),danger=bird.y<9&&near<14;if(danger&&elapsed-panic>3){panic=elapsed;const g=loud(wx,wz,60);quack(g,4);peep(g,8);if(near<10)found('ankor');}
   if(elapsed>quackAt){quackAt=elapsed+5+6*Math.random();const g=loud(wx,wz,55)*.6;if(g>.08){quack(g,2);peep(g,3);}}
   const since=elapsed-panic,flee=since<2.6?1:0;
   for(const q of brood){row.at(elapsed*.62+40-(q.k?.38+q.k*.43:0),tmp);const seed=R(q.k,3,62)*tau,dx=q.x-bird.x,dz=q.z-bird.z,d=Math.hypot(dx,dz)||1;
    if(flee){const a=Math.atan2(dx,dz)+.9*Math.sin(seed*5+since*2),f=(danger?15:7)*(q.k?1.15:.8);q.vx+=(Math.sin(a)*f)*dt;q.vz+=(Math.cos(a)*f)*dt;q.vx*=1-2.6*dt;q.vz*=1-2.6*dt;}
    else{const l=Math.hypot(q.ox,q.oz),w=Math.min(2.4,l*2.2),h=l>.02?1/l:0;q.vx+=(-q.ox*h*w-q.vx)*Math.min(1,dt*3);q.vz+=(-q.oz*h*w-q.vz)*Math.min(1,dt*3);}
    q.ox=clamp(q.ox+q.vx*dt,-5,5);q.oz=clamp(q.oz+q.vz*dt,-5,5);const x=tmp[0]+q.ox,z=tmp[1]+q.oz,X=x-q.x,Z=z-q.z,v=Math.hypot(X,Z)/dt;q.x=x;q.z=z;q.s+=Math.min(v,6)*dt;if(v>.2){const t=wrap(Math.atan2(X,Z)-q.yaw+Math.PI,tau)-Math.PI;q.yaw+=clamp(t*9,-9,9)*dt;}q.v=v;
    q.wet+=((Math.hypot(x-wx,z-wz)<4.3?1:0)-q.wet)*Math.min(1,dt*6);}
  }
  // ---- The swings and the slide. Whoever is hit up there goes all the way round.
  const [qx,qz]=spot(-424,-482,4),qa=.9,qs=Math.sin(qa),qc=Math.cos(qa),yard=(u,v)=>[qx+u*qc+v*qs,qz-u*qs+v*qc],TOP=2.75,ROPE=2.15,kids=[-1.05,0,1.05].map((u,k)=>({u,k,x:0,z:0,y:0,a:0,hit:-99,rides:k!==1,c:['#d95f8c','','#3a8fb0'][k]}));
  const swing=(()=>{const m=new Mesh().as(PLANKS);m.box(-.25,-ROPE-.03,-.12,.25,-ROPE+.03,.12,ink('#b8443a')).as(PAINT);for(const s of [-1,1])m.beam([s*.22,-ROPE,0],[s*.22,0,0],.012,ink('#6c7074'));return workshop.moving(m,{shadow:false});})();
  parts.push(m=>{const red=ink('#c03a30'),blue=ink('#2f6f9f'),yel=ink('#d9a520'),at=(u,y,v)=>{const [x,z]=yard(u,v);return [x,y,z];};m.as(PLASTER);const N=14;for(let k=0;k<N;k++){const f=k=>at(1+4.4*Math.sin(k*tau/N),.08,.2+3*Math.cos(k*tau/N));m.tri(at(1,.08,.2),f(k),f(k+1),ink('#c2a877'));}
   m.as(PAINT);m.beam(at(-1.75,TOP,0),at(1.75,TOP,0),.06,red);for(const s of [-1,1])for(const e of [-1,1])m.beam(at(s*1.75,TOP,0),at(s*1.95,0,e*1.05),.055,blue);
   const w=.3,S=3.4;for(const e of [-1,1]){m.beam(at(S+e*w,0,-1.5),at(S+e*w,2.5,-1.3),.045,blue);m.beam(at(S+e*w,0,-.75),at(S+e*w,2.5,-.8),.045,blue);}for(let k=1;k<6;k++)m.beam(at(S-w,k*.3,-1.48),at(S+w,k*.3,-1.48),.025,yel);m.quad(at(S-w,1.72,-1.4),at(S+w,1.72,-1.4),at(S+w,1.72,-.7),at(S-w,1.72,-.7),red);
   m.as(SHINY);const c=t=>[1.74-1.62*t+.16*t*(1-t)*(t>.5?-1:1.5),-.72+3.1*t];for(let k=0;k<5;k++){const [y,v]=c(k/5),[Y,V]=c((k+1)/5);m.quad(at(S-w,y,v),at(S+w,y,v),at(S+w,Y,V),at(S-w,Y,V),yel);for(const e of [-1,1])m.quad(at(S+e*w,y,v),at(S+e*w,Y,V),at(S+e*w,Y+.17,V),at(S+e*w,y+.17,v),red);}
  });workshop.still(m=>{for(const f of parts)f(m);},{far:[200,150,110]}); // (all of it one mesh: one call)
  for(const u of [-1.85,1.85]){const [x,z]=yard(u,0);workshop.block('play',x,z,qa,.12,1,0,2.7);}{const [x,z]=yard(3.4,0);workshop.block('play',x,z,qa,.35,1.5,0,1.8);}
  function swings(){for(const q of kids){const t=elapsed,u=t-q.hit,w=1.95,turn=u>0&&u<4.2?tau*3*ramp(u,0,4.2):0;q.a=(q.rides?.72:.1)*Math.sin(t*w+q.k*1.9)+turn;const s=Math.sin(q.a),c=Math.cos(q.a);[q.x,q.z]=yard(q.u,ROPE*s);q.y=TOP-ROPE*c;}}
  // ---- What is hit here
  const hitAt=(p,y,dt)=>{const t=flightTime(p,y);if(t<0||p.age>t||p.age+dt<t||t>p.end+.05)return false;[tmp[0],,tmp[1]]=at(p,t);return true;};
  function hits(dt){
   for(let n=drops.length-1;n>=0;n--){const p=drops[n];if(p.lump)continue;const R0=hitRadius(p.alt)*(p.spread||1),[x,y,z]=at(p,p.age+dt);
    if(K.mode==='fly'&&Math.hypot(x-K.x,y-K.y,z-K.z)<1.9){K.mode='fall';K.at=elapsed;K.mess=1;award(40,'DRAKTRÄFF',p,K.y,[K.x,K.y+1.4,K.z]);bubble(K.x,K.y+1.5,K.z,'MOTVIND!');splashAt(x,y,z,5,p);splat(x,y,z,true);drops.splice(n,1);continue;}
    if(hitAt(p,1,dt)){const [X,Z]=tmp,g=guests.find(h=>!scored.has(h.id)&&Math.hypot(h.x-X,h.z-Z)<R0+(p.big?.3:0));
     if(g){soilPerson(g,p);if(g.strums){for(const f of [196,207,185,98])tone(f,f*.93,.5,'sawtooth',.05,.02);found('trubadur');}if(elapsed<g.rug.hit&&p.big)g.rug.hit=elapsed;drops.splice(n,1);continue;}
     const q=brood.find(q=>elapsed-q.hit>8&&Math.hypot(q.x-X,q.z-Z)<R0*.8);if(q){q.hit=elapsed;panic=elapsed;quack(1,5);peep(1,9);award(q.k?20:30,q.k?'ANKUNGEN':'ANDMAMMAN',p,0,[q.x,1.6,q.z]);bubble(q.x,1.2,q.z,q.k?'PIP!':'KVACK!');splashAt(q.x,.4,q.z,5,p);splat(q.x,.4,q.z,true);drops.splice(n,1);continue;}
     if(elapsed-D.hit>6&&Math.hypot(D.x-X,D.z-Z)<R0*.8){D.hit=D.shake=elapsed;award(25,'BADDAGS',p,0,[D.x,1.8,D.z]);bubble(D.x,1.4,D.z,'VOFF!');bark(1.2);splashAt(D.x,.6,D.z,6,p);splat(D.x,.6,D.z,true);drops.splice(n,1);continue;}
     const kid=kids.find(q=>q.rides&&elapsed-q.hit>5&&Math.hypot(q.x-X,q.z-Z)<R0);if(kid){kid.hit=elapsed;award(30,'HELA VARVET',p,2,[kid.x,3.6,kid.z]);bubble(kid.x,3.5,kid.z,['HÖGRE!','EN GÅNG TILL!'][kid.k>>1]);tone(300,1500,1.1,'sine',.05);tone(1500,340,1.3,'sine',.04,1.5);splashAt(kid.x,1.6,kid.z,5,p);splat(kid.x,1.4,kid.z,true);drops.splice(n,1);continue;}
     for(const b of rugs)if(elapsed<b.hit&&Math.hypot(b.x-X,b.z-Z)<1.2+R0*.4){b.hit=elapsed;award(20,'PICKNICKEN',p,0,[b.x,1.4,b.z]);}}}
  }
  {const old=willHit;willHit=(p,tt,R0)=>{const h=old(p,tt,R0);if(h||!near(P.x,P.z,110))return h;const t=flightTime(p,1);if(t<0||t>tt+.1)return null;const [x,,z]=at(p,t);return guests.find(h=>!scored.has(h.id)&&Math.hypot(h.x-x,h.z-z)<R0)||null;};}
  // ---- A few chords, as long as nobody has done anything about it
  const chords=[[43,59,62,67],[50,57,62,66],[52,55,59,64],[48,60,64,67]];let beat=0;
  function strum(){const h=guests.find(g=>g.strums);if(!h||scored.has(h.id))return;const n=Math.floor(elapsed*3.4);if(n===beat)return;beat=n;const g=loud(h.x,h.z,58);if(g<.06)return;const c=chords[(n>>3)%4],k=n%8,l=k===0?[0,2,3]:k===3||k===6?[1,3]:[1+k%3];l.forEach((q,i)=>{const f=440*2**((c[q]-69)/12);tone(f*1.004,f,.42,'triangle',.034*g,i*.018);tone(f*2,f*2,.13,'sawtooth',.006*g,i*.018);});}
  const see=[230,180,130];
  function draw(){
   const off=Math.hypot(camera.x-P.x,camera.z-P.z),t=elapsed;if(off>see[gfx]+60)return;drawKite();if(off>see[gfx]*.72+20)return;
   for(const h of guests)if(!scored.has(h.id)&&inView(h.x,.5,h.z,1.5)){const sway=h.strums?.07*Math.sin(t*3.4*Math.PI/2):.03*Math.sin(t*.9+h.phase),yaw=h.yaw+.12*Math.sin(t*.6+h.phase);sitters[h.v+(gfx?2:0)].add(h.x,.04,h.z,yaw,1.12,1.12,1.12,rgb(h.c),MADE,0,0,sway);shade0.add(h.x,.04,h.z,yaw,1.12,1.12,1.12,WHITE,MADE,0,0,sway);if(h.strums&&off<95&&Math.hypot(h.x-camera.x,h.z-camera.z)<[95,45,30][gfx])guitar.add(h.x+Math.sin(yaw)*.3,.42+.01*Math.sin(t*10.7),h.z+Math.cos(yaw)*.3,yaw,1.15,1.15,1.15,WHITE,MADE,0,0,sway-.2);}
   if(inView(qx,1.5,qz,4))for(const q of kids){const yaw=qa,s=Math.sin(q.a),[x,z]=yard(q.u,0);swing.add(x,TOP,z,yaw,1,1,1,WHITE,MADE,0,0,-q.a);if(q.rides){const up=.05,[X,Z]=yard(q.u,(ROPE-up)*s);const Y=TOP-(ROPE-up)*Math.cos(q.a);sitters[(q.k>>1)+(gfx?2:0)].add(X,Y,Z,yaw,.74,.74,.74,rgb(q.c),MADE,0,0,-q.a);shade0.add(X,Y,Z,yaw,.74,.74,.74,WHITE,MADE,0,0,-q.a);}}
   // The cake stands on its blanket until something falls on it: then the ants come for it.
   for(const b of rugs){let [x,z]=b.at(.05,-.05),y=.09;const u=t-b.hit-2.2,yaw=b.yaw+2.2,s=Math.sin(yaw),c=Math.cos(yaw),far=Math.max(0,u-1.6)*.62;if(!inView(b.x,1,b.z,12))continue;if(u>0){if(far<13){x+=s*far;z+=c*far;y=.09+.05*sat(u-1);}else y=-9;}if(y>0&&Math.hypot(b.x-camera.x,b.z-camera.z)<[75,45,30][gfx])cake.add(x,y+(u>1?.012*Math.sin(t*15):0),z,u>0?.08*Math.sin(t*7):0,1.35,1.35,1.35,WHITE,MADE);
    if(u>0&&u<30&&off<90)for(let k=0;k<(gfx>1?8:14);k++){const run=u<1.6+k*.02?0:far,lead=k<5?0:-(k-4)*.3,a=k*tau/5,e=ramp(u,k*.12,1.4+k*.12),wob=.05*Math.sin(t*6+k*2);let ax,az;if(k<5){ax=x+Math.sin(a)*mix(3,.24,e);az=z+Math.cos(a)*mix(3,.24,e);}else{const [ox,oz]=b.at(.05,-.05),q=run+lead;ax=ox+s*q-s*(1-e)*2+c*wob;az=oz+c*q-c*(1-e)*2-s*wob;}if(far<14)ant.add(ax,.08,az,(k<5&&e<1?a+Math.PI:yaw)+.25*Math.sin(t*19+k),1.5,1.5,1.5,WHITE,0);}}
   for(const q of brood){if(!inView(q.x,.3,q.z,1)||Math.hypot(q.x-camera.x,q.z-camera.z)>[130,85,60][gfx])continue;const k=q.k?.55:1.25,wad=q.wet<.5?1:0,b=q.s*(q.k?17:9);duck.add(q.x,(.13-.1*k+.015*Math.sin(t*2.2+q.k))*q.wet+.3*sat(1.4-Math.abs(Math.hypot(q.x-wx,q.z-wz)-4.6)*1.6)*(1-.4*q.wet)+(wad?.025*Math.abs(Math.sin(b)):0),q.z,q.yaw+wad*.16*Math.sin(b),k,k,k,q.k?downy[1+q.k%2]:downy[0],0,0,0,.06*Math.sin(t*1.7+q.k*2)*q.wet);}
   if(inView(D.x,1,D.z,2)){const shake=t-D.shake,k=1.3;rover.add(D.x,D.y,D.z,D.yaw+(shake>0&&shake<1.3?.4*Math.sin(shake*34)*(1-shake/1.3):0),k,k,k,dogCoat[0],3,D.run,.62*sat(D.v/4),D.y>.05?-.35:0);}
   if(disc.y>-1&&inView(disc.x,disc.y,disc.z,1))plate.add(disc.x,disc.y,disc.z,t*14,1.25,1.25,1.25,WHITE,MADE);
  }
  workshop.fill(draw);
  return {K,D,disc,kids,yard:[qx,qz],brood,guests,rugs,flier,draw,
   reset(){kiteReset();panic=-9;quackAt=4;disc.n=-1;disc.got=-9;D.shake=D.hit=-9;beat=0;flier.glad=-9;for(const q of brood){q.ox=q.oz=q.vx=q.vz=0;q.hit=-9;row.at(40-(q.k?.38+q.k*.43:0),tmp);q.x=tmp[0];q.z=tmp[1];}for(const b of rugs)b.hit=1e9;for(const q of kids)q.hit=-99;},
   folk(){if(!near(P.x,P.z,150))return;for(const h of guests)if(scored.has(h.id))people.push(h);for(const h of [flier,thrower]){if(!scored.has(h.id)){if(h===flier){const a=Math.atan2(K.x-h.x,K.z-h.z),t=elapsed-h.glad;h.yaw+=clamp(wrap(a-h.yaw+Math.PI,tau)-Math.PI,-.06,.06);h.armsUp=.62+.08*Math.sin(elapsed*2.3);h.y=t>=0&&t<3?.25*Math.abs(Math.sin(t*7)):0;}}else h.armsUp=undefined;people.push(h);}},
   step(dt){if(!near(P.x,P.z,260))return;kite(dt);if(!near(P.x,P.z,170))return;dog(dt);ducks(dt);swings();hits(dt);strum();}};
 })();
 if(typeof lundBook!=='undefined')lundBook.group({id:'park',name:'Parkliv',note:'Det som växer, flyger och kvackar i parkerna.',unit:'parkfynd',color:'#3f8a3c',icon:'M50 8C60 8 64 18 60 27 69 22 80 26 80 36 80 46 69 50 60 46 64 55 60 63 53 63V94H47V63C40 63 36 55 40 46 31 50 20 46 20 36 20 26 31 22 40 27 36 18 40 8 50 8Z',all:'Du kan parkerna utan och innan.',items:[
  {id:'fingrar',name:'Gröna fingrar',text:'Hela Botaniska blommar.',hint:'Gödsla alla rabatter i Botaniska trädgården.'},{id:'drake',name:'Draktjuven',text:'Den följde med en bit.',hint:'Någon flyger drake i Stadsparken. Flyg in i den.'},
  {id:'frisbee',name:'Frisbeetjuven',text:'Hunden förstår ingenting.',hint:'Fånga frisbeen före hunden i Stadsparken.'},{id:'ankor',name:'Andmamman',text:'Åtta ungar, nio åsikter.',hint:'En rad går runt fontänen i Stadsparken. Flyg lågt.'},{id:'trubadur',name:'Trubaduren',text:'Han kunde bara en låt.',hint:'Lyssna efter gitarren i Stadsparken.'}]});
 return {beds,plots,manure,town,get share(){return share;},get tall(){return tall;},G};
})();
// ---- The small pigeons that sit on squares and lawns (js/birds.js) have 465 triangles each, and there are 30 of them about a park, drawn once more for their shadows. Below the highest level of graphics a
// simple one takes their place as soon as none of them is close to the camera, and a simpler one still throws the shadow. Both are put where the real ones are: they read the same list.
{const F=M.birds.pigeonSits,a=birdKinds.pigeon,c=k=>rgb(a[k]),L=a.len/2,f=a.fat,y=.06+f*.9,h=y+f*1.35,z=L*.86,r=f*a.skull,fine=F.draw;
 const like=m=>{m.build();gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,F.ibo);attribs([[4,4,0],[5,3,4],[6,4,7],[7,4,11]],ISTRIDE,1);gl.bindVertexArray(null);return ()=>{if(!F.n)return;gl.bindVertexArray(m.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,F.n);};};
 const simple=like((()=>{const m=new Mesh();m.ball(0,y,-L*.1,f*.92,f,L*.95,c('body'),0,0,0,6,4,-.12).ball(0,y+f*.45,L*.62,f*.62,f*.85,f*.75,c('head'),0,0,0,5,3).ball(0,h,z,r*.9,r,r*1.12,c('head'),0,0,0,5,3);
  for(const s of [-1,1]){m.ball(s*f*.72,y+f*.16,-L*.38,f*.3,f*.72,L*1.05,c('wing'),0,0,0,4,3);m.tri([s*f*.4-.012,0,0],[s*f*.4+.012,0,0],[s*f*.4,.06+f*.3,0],c('leg'));}
  m.tri([r*.3,h,z+r*.8],[-r*.3,h,z+r*.8],[0,h-r*.2,z+r*.85+a.beak],c('bill')).quad([-f*.35,y,-L*.9],[f*.35,y,-L*.9],[a.fan,y-f*.3,-L-a.tail],[-a.fan,y-f*.3,-L-a.tail],c('tip'));return m;})()),
  shade=like(new Mesh().ball(0,y,-L*.1,f*1.1,f,L*1.2,WHITE,0,0,0,5,3).ball(0,h-.02,z-.02,r,r*1.5,r*1.3,WHITE,0,0,0,4,2));
 F.draw=()=>{if(gfx)for(let k=0;k<F.n;k++){const o=k*ISTRIDE;if(Math.hypot(F.inst[o]-camera.x,F.inst[o+1]-camera.y,F.inst[o+2]-camera.z)<9)return fine.call(F);}else return fine.call(F);simple();};
 const k=shadowCasters.indexOf(F);if(k>=0)shadowCasters[k]={draw(){if(gfx)shade();else fine.call(F);}};}
