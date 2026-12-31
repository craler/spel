'use strict';
// ---- The tracks of Lund: a bed of crushed stone with concrete sleepers, rails of steel that stand up from it, and over them the wires with the masts and portals that carry them.
// They lie along the very lines that the trains follow (railWay in lund/tag.js). The bed is a flat strip that is painted before the stains, and the rails are painted on it too:
// the ones of steel are only drawn close by. The wires are ribbons that never get thinner than a pixel, but fainter.
Object.assign(thingKinds,{mast:[1.3,'Kontaktledningsstolpen vann.']});
const lundRails=(()=>{
 const HIGH=.16,WIRE=4.95,NEAR=130,off=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Every line once: where two of them run together (after a switch) the second begins where it has come away from the first.
 const lines=[],cells=new Map(),cell=(x,z)=>Math.round(x/4)+','+Math.round(z/4),area=LUND.area,inside=(x,z)=>x>area[0]-160&&x<area[2]+160&&z>area[1]-160&&z<area[3]+240;
 const laid=(x,z,r)=>{const i=Math.round(x/4),j=Math.round(z/4);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of cells.get((i+a)+','+(j+b))||[]){const dx=q[2]-q[0],dz=q[3]-q[1],l=dx*dx+dz*dz||1,t=clamp(((x-q[0])*dx+(z-q[1])*dz)/l,0,1);if(Math.hypot(x-q[0]-dx*t,z-q[1]-dz*t)<r)return true;}return false;};
 {const used=new Set(lundTracks.flatMap(t=>t.ids)),ways=[...lundTracks.map(t=>t.way)];LUND.rails.forEach((r,n)=>{if(!r.tram&&!used.has(n))ways.push(railWay(n));});
  for(const w of ways){let run=[],n=0;const own=[],end=()=>{if(run.length>1)own.push(run);run=[];};
   for(let k=0;k<w.n;k++){const p=[w.xs[k],w.zs[k]];if(!inside(...p)||laid(p[0],p[1],.05)){if(run.length)run.push(p);end();run=inside(...p)?[p]:[];continue;}run.push(p);}end();
   for(const l of own){if(l.length===2&&laid((l[0][0]+l[1][0])/2,(l[0][1]+l[1][1])/2,.05))continue;for(let k=1;k<l.length;k++){const a=l[k-1],b=l[k],key=cell((a[0]+b[0])/2,(a[1]+b[1])/2);if(!cells.has(key))cells.set(key,[]);cells.get(key).push([...a,...b]);}lines.push(l);}}}
 // A line with no more points than it needs.
 const thin=l=>{const keep=new Uint8Array(l.length);keep[0]=keep[l.length-1]=1;const cut=(a,b)=>{let m=0,at=-1;const dx=l[b][0]-l[a][0],dz=l[b][1]-l[a][1],q=Math.hypot(dx,dz)||1;for(let k=a+1;k<b;k++){const d=Math.abs((l[k][0]-l[a][0])*dz-(l[k][1]-l[a][1])*dx)/q;if(d>m){m=d;at=k;}}if(m>.015||b-a>20){if(at<0||m<.004)at=(a+b)>>1;keep[at]=1;cut(a,at);cut(at,b);}};cut(0,l.length-1);return l.filter((p,k)=>keep[k]);};
 // Where the street crosses, at Kung Oskars väg, the rails lie level with it between plates of rubber.
 const crossing=(x,z)=>z>727.3&&z<742.2&&x<-430&&x>-510;
 const split=l=>{const q=[l[0]];for(let k=1;k<l.length;k++){const a=l[k-1],b=l[k];for(const z of b[1]>a[1]?[727.3,742.2]:[742.2,727.3])if((a[1]-z)*(b[1]-z)<0){const t=(z-a[1])/(b[1]-a[1]);for(const e of [-.001,.001])q.push([mix(a[0],b[0],t+e),mix(a[1],b[1],t+e)]);}q.push(b);}return q;};
 // ---- Two models: the bed, 7 numbers a corner [x,y,z, along,across,crossing,rust], and what stands up, 10 [x,y,z, normal, what, u,v,w].
 const model=size=>({size,D:[],I:[],n:0,parts:[]}),bed=model(7),steel=model(10),frame=model(10),gates=model(10),square=84;
 const put=(m,...v)=>{m.D.push(...v);return m.n++;},quad=(m,a,b,c,d)=>m.I.push(a,b,c,a,c,d);
 for(const line of lines){
  const l=split(thin(line)),dir=l.map((p,k)=>{const a=l[Math.max(0,k-1)],b=l[Math.min(l.length-1,k+1)],q=off(a,b)||1;return [(b[0]-a[0])/q,(b[1]-a[1])/q];});let s=0,last=null;
  for(let k=0;k<l.length;k++){if(k)s+=off(l[k-1],l[k]);const [x,z]=l[k],[dx,dz]=dir[k],over=+crossing((x+l[Math.max(0,k-1)][0])/2,z),top=over?.045:HIGH,wide=2.3,rx=dz,rz=-dx,now={over};
   now.bed=[-1,1].map(e=>put(bed,x+rx*e*wide,.02,z+rz*e*wide,s,e*wide,over,0));
   now.rail=[-.7525,.7525].map(o=>{const at=(u,y,N)=>put(steel,x+rx*(o+u),y,z+rz*(o+u),N[0]*rx,N[1],N[0]*rz,1,s,u,0);
    return [at(-.036,top,[0,1]),at(.036,top,[0,1]),at(.036,top,[.94,.34]),at(.062,0,[.94,.34]),at(-.062,0,[-.94,.34]),at(-.036,top,[-.94,.34])];});
   if(last){quad(bed,last.bed[0],last.bed[1],now.bed[1],now.bed[0]);for(let r=0;r<2;r++)for(const e of [0,2,4])quad(steel,last.rail[r][e],last.rail[r][e+1],now.rail[r][e+1],now.rail[r][e]);}last=now;}
 }
 // ---- What carries the wires. A support is a place across the tracks where every track in reach gets its wire held up: over the platforms a pole in the middle of each with an arm to both
 // sides, elsewhere a portal that stands on both sides of all of them.
 const holds=lines.map(()=>[]),spans=[]; // for each line: [metres along it, x, z] of every spot where the wire is held
 const reach=(P,d,far)=>{ // every track that the line across from P meets, as [metres to the right, line, metres along it]
  const hits=[],rx=d[1],rz=-d[0];lines.forEach((l,n)=>{let s=0;for(let k=1;k<l.length;k++){const a=l[k-1],b=l[k],q=off(a,b),fa=(a[0]-P[0])*d[0]+(a[1]-P[1])*d[1],fb=(b[0]-P[0])*d[0]+(b[1]-P[1])*d[1];
    if(fa*fb<=0&&fa!==fb){const t=fa/(fa-fb),x=mix(a[0],b[0],t),z=mix(a[1],b[1],t),u=(x-P[0])*rx+(z-P[1])*rz;if(Math.abs(u)<far&&!hits.some(h=>h[1]===n&&Math.abs(h[0]-u)<.5))hits.push([u,n,s+q*t,x,z]);}s+=q;}});return hits.sort((a,b)=>a[0]-b[0]);};
 // Beams of steel between two points, square, with a side that is up. what: 2 paint, 3 insulator, 4 black, 5 concrete, 6–8 lamps of a signal, 9 a boom, 10 and 11 lamps at the street, 12 the cross.
 const beam=(A,B,w,h=w,what=2)=>{const L=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])||1,f=[(B[0]-A[0])/L,(B[1]-A[1])/L,(B[2]-A[2])/L];let r=Math.abs(f[1])>.95?[1,0,0]:[f[2],0,-f[0]];{const q=Math.hypot(...r);r=r.map(v=>v/q);}const u=[f[1]*r[2]-f[2]*r[1],f[2]*r[0]-f[0]*r[2],f[0]*r[1]-f[1]*r[0]];
  const parts=Math.max(1,Math.round(Math.hypot(B[0]-A[0],B[2]-A[2])/9));for(const [N,V,a,b] of [[r,u,w/2,h/2],[r.map(v=>-v),u,w/2,h/2],[u,r,h/2,w/2],[u.map(v=>-v),r,h/2,w/2]]){let e=null;for(let k=0;k<=parts;k++){const t=k/parts,c=[0,1,2].map(i=>mix(A[i],B[i],t)+N[i]*a),q=[-1,1].map(o=>put(frame,c[0]+V[0]*b*o,c[1]+V[1]*b*o,c[2]+V[2]*b*o,...N,what,L*t,o,0));if(e)quad(frame,e[0],e[1],q[1],q[0]);e=q;}}};
 const free=(x,z)=>!houseAt(x,z)&&!lines.some(l=>{for(let k=1;k<l.length;k++){const a=l[k-1],b=l[k];if(Math.abs(a[0]-x)>26||Math.abs(a[1]-z)>26)continue;const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z)<2.25)return true;}return false;})&&!stationThings.get(Math.floor(x/tile)+','+Math.floor(z/tile))?.some(o=>o.y0<3&&Math.hypot(o.x-x,o.z-z)<o.far+.45);
 const held=(h,y=WIRE)=>{holds[h[1]].push([h[2],h[3],h[4]]);};
 // The arm out to one track: a tube to the wire that bears, a stay from above it, and a thin one that keeps the lower wire in place.
 const arm=(x,y,z,h)=>{const l=Math.hypot(h[3]-x,h[4]-z)||1,ux=(h[3]-x)/l,uz=(h[4]-z)/l,q=.55;beam([x+ux*q,WIRE+1.2,z+uz*q],[h[3],WIRE+1.2,h[4]],.07);beam([x,WIRE+1.2,z],[x+ux*q,WIRE+1.2,z+uz*q],.13,.13,3);beam([x+ux*q,WIRE+.35,z+uz*q],[h[3]-ux*.8,WIRE+1.17,h[4]-uz*.8],.06);beam([x,WIRE+.32,z],[x+ux*q,WIRE+.35,z+uz*q],.13,.13,3);beam([h[3]-ux*1.2,WIRE+.85,h[4]-uz*1.2],[h[3]+ux*.1,WIRE+.03,h[4]+uz*.1],.035);held(h);};
 const pole=(x,z,y,from=0)=>{beam([x,from,z],[x,y,z],.22,.22);if(!from)beam([x,0,z],[x,.35,z],.5,.5,5);stand('mast',x,z,0,.12,.12,0,y);};
 const inPlatforms=z=>z>54&&z<302;
 for(const at of [66,112,158,197,250,294]){let n=0;for(const D of lundDecks){if(at<D.lo+2||at>D.hi-2)continue;for(const e of [0,1.4,-1.4,2.8,-2.8,4.2,-4.2]){const z=at+e,q=onStrip(D,z),x=(q.a+q.b)/2;if(!free(x,z))continue;
   const hits=reach([x,z],[0,1],12).filter(h=>lundTracks.length&&(D.served&2&&h[0]>0||D.served&1&&h[0]<0)),west=hits.filter(h=>h[0]<0).at(-1),east=hits.find(h=>h[0]>0);
   pole(x,z,WIRE+1.75);for(const h of [west,east])if(h)arm(x,WIRE+1.2,z,h);n++;break;}}}
 lines.forEach((l,n)=>{let s=0,next=14;for(let k=1;k<l.length;k++){const q=off(l[k-1],l[k]);s+=q;if(s<next)continue;
   const P=l[k],d=[(P[0]-l[k-1][0])/q,(P[1]-l[k-1][1])/q];if(inPlatforms(P[1])&&P[0]<-400&&P[0]>-480||holds[n].some(h=>Math.abs(h[0]-s)<37)||crossing(P[0],P[1])){next=s+4;continue;}
   const wideOne=P[1]>302&&P[0]<-415&&P[0]>-490,all=reach(P,d,wideOne?52:17);let i=all.findIndex(h=>h[1]===n&&Math.abs(h[0])<.6),a=i,b=i;if(i<0){next=s+4;continue;}while(a>0&&all[a][0]-all[a-1][0]<(wideOne?17:10.5))a--;while(b<all.length-1&&all[b+1][0]-all[b][0]<(wideOne?17:10.5))b++;const hits=all.slice(a,b+1),rx=d[1],rz=-d[0];
   let L=null,R=null;for(let e=2.9;e<6&&!L;e+=.45){const u=hits[0][0]-e,p=[P[0]+rx*u,P[1]+rz*u];if(free(...p))L=[...p,u];}for(let e=2.9;e<6&&!R;e+=.45){const u=hits.at(-1)[0]+e,p=[P[0]+rx*u,P[1]+rz*u];if(free(...p))R=[...p,u];}
   if(!L&&!R){next=s+4;continue;}
   if(hits.length===1){const m=R||L;pole(m[0],m[1],WIRE+1.75);arm(m[0],WIRE+1.2,m[1],hits[0]);}
   else if(L&&R){const top=WIRE+2.1,at=u=>[P[0]+rx*u,P[1]+rz*u];pole(L[0],L[1],top+.3);pole(R[0],R[1],top+.3); // a portal: two chords with a zigzag between them, and from it a hanger over each track
    const wide=R[2]-L[2],m=Math.max(3,Math.round(wide/1.5));for(const y of [top-.3,top+.25])beam([L[0],y,L[1]],[R[0],y,R[1]],.1);
    for(let g=0;g<m;g++){const p=at(L[2]+wide*g/m),q=at(L[2]+wide*(g+1)/m);beam([p[0],g%2?top-.3:top+.25,p[1]],[q[0],g%2?top+.25:top-.3,q[1]],.05);}
    stand('mast',(L[0]+R[0])/2,(L[1]+R[1])/2,Math.atan2(d[0],d[1]),wide/2,.12,top-.35,top+.3);
    for(const h of hits){beam([h[3],top-.3,h[4]],[h[3],WIRE+1.15,h[4]],.09,.09,3);beam([h[3],WIRE+1.15,h[4]],[h[3],WIRE+.05,h[4]],.03);held(h);}}
   else{next=s+4;continue;}
   next=s+46;}});
 // The wires from one hold to the next: the lower one straight, the upper one hanging in a bow, and the short ones in between.
 const wires={D:[],n:0,parts:[]},thread=[];
 const below=(x,y,z)=>x<-484||x>-402?99:WIRE+.1+.14*Math.max(0,Math.min(Math.abs(z-415)-5.5,Math.abs(z-226.5)-4)); // (under the footbridges the upper wire is taken down)
 lines.forEach((l,n)=>{const H=holds[n].sort((a,b)=>a[0]-b[0]).filter((h,k,q)=>!k||h[0]-q[k-1][0]>3);for(let k=1;k<H.length;k++){const a=H[k-1],b=H[k],w=b[0]-a[0];if(w>92)continue;const at=(t,y)=>[mix(a[1],b[1],t),y,mix(a[2],b[2],t)],bow=t=>Math.min(WIRE+1.2-4*t*(1-t)*Math.min(1.07,w/46),below(...at(t,0)));
   const one=[[at(0,WIRE),at(1,WIRE),.007]],m=Math.max(4,Math.round(w/4));for(let q=0;q<m;q++)one.push([at(q/m,bow(q/m)),at((q+1)/m,bow((q+1)/m)),.006]);for(let q=1;q<m;q++)one.push([at(q/m,WIRE),at(q/m,bow(q/m)),.003]);thread.push({x:(a[1]+b[1])/2,z:(a[2]+b[2])/2,one});}});
 // ---- The signals: one at the far end of each platform, for the train that stands there. It shows green while one leaves or goes through.
 const signals=lundTracks.map((T,n)=>{for(let s=T.rest+30;s<T.rest+140;s+=8){const a=[0,0],b=[0,0];T.way.at(s,a);T.way.at(s+2,b);const dx=(b[0]-a[0])/2,dz=(b[1]-a[1])/2;for(const e of [2.45,-2.45,2.8,-2.8,3.3,-3.3]){const x=a[0]+dz*e,z=a[1]-dx*e;if(!free(x,z)||deckHigh(x,z))continue;
   beam([x,0,z],[x,3.9,z],.12);const f=y=>[x-dx*.14,y,z-dz*.14];stand('mast',x,z,0,.1,.1,0,4.6);
   const face=(y,w,h,what,o,dep)=>{const N=[-dx,0,-dz],q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>put(frame,x-dx*dep+dz*w*i,y+h*j,z-dz*dep-dx*w*i,...N,what,i,j,o));quad(frame,q[0],q[1],q[2],q[3]);};
   beam([x,3.35,z],[x,4.75,z],.5,.2,4);face(4.05,.27,.72,4,0,.13);face(4.42,.13,.13,6,n,.15);face(4.05,.13,.13,7,n,.15);face(3.68,.13,.13,8,n,.15);return {x,z,T};}}return null;});
 // ---- Where Kung Oskars väg crosses: a boom over each lane, two red lamps that take turns when a train is near and a white one when none is, and the cross.
 const over={shut:0,near:false,s:lundTracks.map(T=>{let b=0,d=1e9;for(let i=0;i<T.way.n;i++){const e=Math.abs(T.way.zs[i]-733)+(Math.abs(T.way.xs[i]+465)>40?99:0);if(e<d){d=e;b=i;}}return b*2;})};
 {const U=[.9963,.0862],mid=x=>[x,730.7+(x+496.6)*.0865];for(const [x,e] of [[-485,1],[-450.4,-1]]){const c=mid(x),r=[U[1]*e,-U[0]*e],P=[c[0]+r[0]*5,c[1]+r[1]*5],f=[-U[0]*e,-U[1]*e]; // e: which way those go who stop here, f: towards them, r: to their right
   beam([P[0],0,P[1]],[P[0],3.3,P[1]],.12);beam([P[0],.55,P[1]],[P[0],1.3,P[1]],.34,.34);stand('mast',P[0],P[1],0,.2,.2,0,3.4);
   const B=[P[0]+f[0]*.28,1.02,P[1]+f[1]*.28],L=5.2;for(const [N,V,a,b] of [[f,[0,1,0],.045,.075],[f.map(v=>-v),[0,1,0],.045,.075],[null,[f[0],0,f[1]],.075,.045]]){const q=[];for(const [l,o] of [[-.5,-1],[-.5,1],[L,1],[L,-1]])q.push(put(gates,B[0]-r[0]*l+(N?N[0]*a:0)+V[0]*b*o,B[1]+(N?0:a)+V[1]*b*o,B[2]-r[1]*l+(N?N[1]*a:0)+V[2]*b*o,...(N?[N[0],0,N[1]]:[0,1,0]),9,o,-r[0]*l,-r[1]*l));quad(gates,...q);}
   const face=(u,y,w,h,what,o,d)=>{const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>put(gates,P[0]+f[0]*d+r[0]*(u+w*i),y+h*j,P[1]+f[1]*d+r[1]*(u+w*i),f[0],0,f[1],what,i,j,o));quad(gates,...q);};
   face(0,2.35,.42,.36,4,0,.09);face(-.19,2.5,.12,.12,10,0,.1);face(.19,2.5,.12,.12,10,1,.1);face(0,2.17,.12,.12,11,0,.1);
   for(const o of [-1,1]){const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const a=i*.62,b=j*.075;return put(gates,P[0]+f[0]*.1+r[0]*(a*.82-b*o*.57),3.05+a*o*.57+b*.82,P[1]+f[1]*.1+r[1]*(a*.82-b*o*.57),f[0],0,f[1],12,a,0,0);});quad(gates,...q);}}}
 // Whoever drives there stops in front of the boom, not on the first of the rails.
 for(const w of lundRoads.lanes)for(const o of w.over)if(o.rails){let c=0;for(let k=2;k<w.P.length;k+=2){const ax=w.P[k-2],az=w.P[k-1],bx=w.P[k],bz=w.P[k+1],q=Math.hypot(bx-ax,bz-az);if((az+bz)/2>700&&(az+bz)/2<760)for(const x of bx>ax?[-486.4]:[-449])if((ax-x)*(bx-x)<=0&&ax!==bx){o.s=Math.max(.5,c+(x-ax)/(bx-ax)*q);o.boom=true;}c+=q;}w.over.sort((a,b)=>a.s-b.s);}
 // ---- Onto the card, sorted by squares of the map so that only what is near and in view is drawn.
 const upload=(m,sizes,most)=>{
  const {D,size}=m,place=(k,to)=>{to[0]=D[k*size];to[1]=D[k*size+2];},own=hills.fit(m.I,place,(a,b,t)=>{for(let k=0;k<size;k++)D.push(k===6&&size===10?D[a*size+k]:mix(D[a*size+k],D[b*size+k],t));return m.n++;},()=>most),sorted=new Map();
  for(let k=0;k<own.length;k+=3){const x=(D[own[k]*size]+D[own[k+1]*size]+D[own[k+2]*size])/3,z=(D[own[k]*size+2]+D[own[k+1]*size+2]+D[own[k+2]*size+2])/3,key=Math.floor(z/square)*1000+Math.floor(x/square);if(!sorted.has(key))sorted.set(key,[]);sorted.get(key).push(own[k],own[k+1],own[k+2]);}
  const I=[];for(const key of [...sorted.keys()].sort((a,b)=>a-b)){const q=sorted.get(key);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const k of q){x0=Math.min(x0,D[k*size]);x1=Math.max(x1,D[k*size]);z0=Math.min(z0,D[k*size+2]);z1=Math.max(z1,D[k*size+2]);}m.parts.push({from:I.length,n:q.length,x:(x0+x1)/2,z:(z0+z1)/2,x0,x1,z0,z1,r:Math.hypot(x1-x0,z1-z0,8)/2});for(const k of q)I.push(k);}
  m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.STATIC_DRAW);let o=0;sizes.forEach((n,k)=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,n,gl.FLOAT,false,size*4,o*4);o+=n;});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);m.count=I.length/3;m.D=m.I=null;};
 upload(bed,[3,4],.02);upload(steel,[3,3,4],.012);upload(frame,[3,3,4],.15);upload(gates,[3,3,4],9);
 {const D=[],I=[];let n=0;for(const t of thread){const from=I.length;for(const [a,b,r] of t.one){for(const [e,s] of [[0,-1],[0,1],[1,-1],[1,1]])D.push(...a,...b,e,s*r);I.push(n,n+1,n+3,n,n+3,n+2);n+=4;}wires.parts.push({from,n:I.length-from,x:t.x,z:t.z,r:48});}
  wires.vao=gl.createVertexArray();gl.bindVertexArray(wires.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.STATIC_DRAW);[3,3,2].forEach((s,k)=>{gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,s,gl.FLOAT,false,32,[0,12,24][k]);});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);wires.count=I.length/3;}
 const run=(m,far,seen=c=>inView(c.x,3,c.z,c.r))=>{let from=-1,to=0;const lay=()=>{if(from>=0)gl.drawElements(gl.TRIANGLES,to-from,gl.UNSIGNED_INT,from*4);};for(const c of m.parts){const d=c.x0===undefined?Math.hypot(c.x-camera.x,c.z-camera.z)-c.r:Math.hypot(Math.max(c.x0-camera.x,camera.x-c.x1,0),Math.max(c.z0-camera.z,camera.z-c.z1,0));if(d>far||!seen(c))continue;if(c.from===to&&from>=0){to+=c.n;continue;}lay();from=c.from;to=from+c.n;}lay();};
 // ---- What they look like.
 const HEAD=()=>FS.slice(0,FS.indexOf('// ---- Houses, material 1.')),PASS='out vec3 vW,vN,vL,vS;out vec4 vC;flat out float vSeed;out float vA;';
 const BED_VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec4 aAt;uniform mat4 uVP;${PASS}
void main(){vW=aPos;vN=vec3(0.,1.,0.);vL=aAt.xyz;vS=vec3(0.);vC=vec4(1.);vSeed=0.;vA=1.;gl_Position=uVP*vec4(aPos,1.);}`;
 const BED_FS=()=>HEAD()+`
void main(){
 float s=vL.x,v=vL.y,ps=fwidth(s)+1e-4,pv=fwidth(v)+1e-4,px=max(ps,pv),out1=abs(v),spec=.0;vec3 up=vec3(0.,1.,0.),c;vec2 p=vW.xz;
 float wide=vnoise(p*.7),fine=vnoise(p*6.3),side=abs(out1-.7525),a=smoothstep(2.28,1.75,out1+.55*(fine-.5)+.3*(wide-.5));
 // Crushed stone: one stone to each little square, every one with a tone and a slope of its own.
 c=vec3(.125,.112,.1)*(.62+.42*wide+.45*(fine-.35));
#if LEVEL==0
 float near=1.-smoothstep(.014,.05,px);if(near>0.){vec2 q=p/.062,i=floor(q),f=q-i,m=vec2(0.),id=i;float d1=9.,d2=9.;
  for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 g=vec2(a,b),r=g+.12+.76*vec2(h21(i+g),h21(i+g+57.))-f;float l=dot(r,r);if(l<d1){d2=d1;d1=l;m=r;id=i+g;}else d2=min(d2,l);} // (the nearest stone, and how far it is to the next)
  float t=h21(id+31.),gap=smoothstep(.02,.24,sqrt(d2)-sqrt(d1));c*=mix(1.,(.5+1.05*t*t)*(.3+.95*gap),near);up=normalize(up+near*.7*vec3(h21(id+7.)-.5-m.x*.8,0.,h21(id+13.)-.5-m.y*.8));}
#endif
 c=mix(c,vec3(.13,.082,.052)*(.7+.6*fine),.5*smoothstep(.55,.05,side)*(.55+.6*wide)); // rust from the brakes gathers by the rails
 // The sleepers: concrete, a little hollow in the middle where the stones reach up over them.
 float q=s/.62,id=floor(q+.21),tie=band(q+.21,.42,ps/.62)*cover(out1,-1.,1.27,pv);tie*=1.-.75*smoothstep(.62,.35,out1)*smoothstep(.35,.6,fine+.25*h21(vec2(id,2.)))*step(ps,.3);
 vec3 beton=mix(vec3(.3,.29,.27),vec3(.2,.185,.165),h21(vec2(id,7.)))*(.72+.5*fine);beton=mix(beton,vec3(.15,.095,.06),.55*smoothstep(.3,.0,side));
 float rim=band(q+.21-.42,.09,ps/.62)*cover(out1,-1.,1.3,pv);c*=1.-.6*rim*(1.-smoothstep(.1,.3,ps));c=mix(c,beton,tie);if(tie>.5)up=vec3(0.,1.,0.);
 c=mix(c,vec3(.03,.026,.024),tie*cover(abs(side-.105),-1.,.032,pv)*(1.-smoothstep(.06,.14,px))*.85);
 if(vL.z>.5){c=mix(vec3(.022,.022,.024)*(.8+.5*fine),vec3(.012),max(band(s/.9,.03,ps/.9),cover(abs(side-.07),-1.,.03,pv)));a=cover(out1,-1.,2.05,pv);up=vec3(0.,1.,0.);} // rubber plates in the street
 // The rails seen from far off; close by there are real ones on top.
 c*=1.-.5*smoothstep(.16,.03,side)*(1.-smoothstep(.1,.35,pv));
 float rail=cover(side,-1.,.036,pv);c=mix(c,vec3(.34,.35,.37),rail);spec=rail*.7;
 c=litBy(c,normalize(up),vW,spec,50.,texture(uOpen,p*(1./672.)).w);if(a<.01)discard;o=vec4(tone(fogged(c,vW))*a,a);
}`;
 const FRAME_VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aAt;uniform mat4 uVP;uniform vec4 uBom;${PASS} // uBom: how far up the booms are, and how bright the three lamps
void main(){vW=aPos;if(aAt.x==9.){vW.xz+=aAt.zw*(cos(uBom.x)-1.);vW.y+=length(aAt.zw)*sin(uBom.x);}vN=aNor;vL=aAt.yzw;vS=vec3(0.);vC=vec4(1.);vSeed=aAt.x;vA=1.;gl_Position=uVP*vec4(vW,1.);}`;
 const FRAME_FS=()=>HEAD()+`uniform vec4 uGo;uniform vec4 uBom;
void main(){
 vec3 v=normalize(uEye-vW),n=normalize(vN),c,em=vec3(0.);float open=texture(uOpen,vW.xz*(1./672.)).w,rough=.5,metal=0.;int k=int(vSeed+.5);
 if(k==1){bool top=n.y>.8;float worn=top?smoothstep(.034,.02,abs(vL.y)):0.;c=mix(vec3(.085,.05,.034)*(.7+.6*vnoise(vW.xz*5.)),vec3(.52,.53,.55),worn);rough=mix(.9,.22,worn);metal=worn;} // the head is worn bright by the wheels, the rest is rust
 else if(k==2)c=vec3(.165,.245,.215)*(.82+.3*vnoise(vec2(vL.x*2.3,vW.x+vW.z))); // the pale green paint they have in Lund
 else if(k==3){c=vec3(.1,.034,.02);rough=.2;}
 else if(k==5)c=vec3(.3,.29,.27)*(.75+.4*vnoise(vW.xz*3.));
 else if(k==9){c=mix(vec3(.62,.6,.56),vec3(.5,.015,.012),step(.5,fract(length(vL.yz)/1.3)));rough=.4;}
 else if(k==12){c=abs(vL.x)>.5||abs(vL.x)<.2?vec3(.62,.03,.02):vec3(.8,.52,.02);rough=.4;}
 else if(k==10||k==11){if(length(vL.xy)>1.)discard;c=vec3(.012);em=(k==11?vec3(1.9,1.8,1.5)*uBom.w:vec3(3.6,.1,.05)*(vL.z<.5?uBom.y:uBom.z))*(.5+.5*smoothstep(1.,.2,length(vL.xy)));}
 else if(k>5){float r=length(vL.xy),on=k==7?1.-uGo[int(vL.z+.5)]:k==6?uGo[int(vL.z+.5)]:0.;if(r>1.)discard;c=vec3(.012);em=(k==7?vec3(3.4,.12,.05):vec3(.1,2.6,.7))*on*(.5+.5*smoothstep(1.,.2,r));}
 else c=vec3(.014);
#if LEVEL==0
 c=surf(c,n,vW,v,rough,metal,open);
#else
 c=litBy(c,n,vW,k==1?.8*metal:.15,40.,open);
#endif
 o=vec4(tone(fogged(c+em,vW)),1.);
}`;
 // A wire is turned towards the camera and never thinner than a pixel; what it lacks in width it gives up in strength.
 const WIRE_VS=`#version 300 es
layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec2 aAt;uniform mat4 uVP;uniform vec4 uCam;out vec3 vW;out float vA;
void main(){vec3 p=mix(aA,aB,aAt.x),e=p-uCam.xyz;float d=length(e),r=abs(aAt.y),w=max(r,d*uCam.w*.6);vW=p+normalize(cross(aB-aA,e)+1e-5)*w*sign(aAt.y);vA=min(1.,r/w*1.7)*smoothstep(1.,.6,d/300.);gl_Position=uVP*vec4(vW,1.);}`;
 const WIRE_FS=`#version 300 es
precision mediump float;in float vA;out vec4 o;void main(){o=vec4(vec3(.035,.036,.04),vA);}`;
 const made=[],warm=k=>made[k]||(made[k]=[program(BED_VS,BED_FS(),k),program(FRAME_VS,FRAME_FS(),k),program(WIRE_VS,WIRE_FS,k)]);let depth=null;const go=new Float32Array(4);
 const near=()=>camera.x<-250||camera.z<-60; // (nothing of this is seen from the east of the town)
 over.comes=secs=>lundTracks.some((T,n)=>{const r=T.run;if(!r)return false;const d=over.s[n]-r.s;return d>0?d<Math.max(r.v,14)*secs:d>-TRAIN-5;});
 {let asks=null;{const old=drive;drive=(c,...a)=>{asks=c;old(c,...a);asks=null;};}
  const old=crossingBusy;crossingBusy=(w,o,kind)=>{if(!o.boom)return old(w,o,kind);const c=asks&&asks.way===w?asks:null,late=c&&c.speed**2/7>o.s-c.s-c.len/2-.6;return over.comes(late?7:13)||over.shut>.15&&!late||old(w,o,kind);};} // (it takes some seconds to get over all six)
 {const old=lundTrains.move;lundTrains.move=function(dt){old.call(this,dt);over.near=over.comes(8);over.shut=clamp(over.shut+(over.near?dt/2.2:-dt/2.6),0,1);};}
 return {over,facts:{lines:lines.length,bed:bed.count,steel:steel.count,frame:frame.count,wires:wires.count,holds:holds.reduce((a,h)=>a+h.length,0)},lines,holds,signals,warm,clear(){},upload(){},
  draw(at){ // the bed, among the stains
   if(!at&&!bed.parts.some(c=>Math.hypot(c.x-camera.x,c.z-camera.z)<sight.blocks*tile+60))return;lightUniforms(warm(gfx)[0]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(bed.vao);if(at)gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_INT,0);else run(bed,sight.blocks*tile);gl.disable(gl.BLEND);gl.useProgram(progMesh.p);},
  stand(at){ // the rails, masts and signals
   const p=warm(gfx)[1];lightUniforms(p);lundTracks.forEach((T,n)=>{const r=T.run,s=r&&r.s;go[n]=r&&(!r.stay||lundTrains.clock>r.t0+r.leave-3)&&s<T.rest+45?1:0;});gl.uniform4fv(p.u.uGo,go);
   gl.bindVertexArray(steel.vao);if(at)gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_INT,0);else run(steel,gfx?NEAR*.55:NEAR);gl.bindVertexArray(frame.vao);if(!at){run(frame,sight.blocks*tile*(gfx?.7:1));if(Math.hypot(camera.x+468,camera.z-733)<260){const w=lundTrains.clock*1.4%1<.5;gl.uniform4f(p.u.uBom,1.42*(1-over.shut),over.near&&w?1:0,over.near&&!w?1:0,!over.near&&lundTrains.clock*.8%1<.5?1:0);gl.bindVertexArray(gates.vao);run(gates,260);}}gl.useProgram(progMesh.p);},
  hang(at){ // the wires, after all that is solid
   const p=warm(gfx)[2];gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,viewM);gl.uniform4f(p.u.uCam,camera.x,camera.y,camera.z,1/scale/(density||1));gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(wires.vao);if(at)gl.drawElements(gl.TRIANGLES,3,gl.UNSIGNED_INT,0);else run(wires,gfx?170:300);gl.disable(gl.BLEND);gl.useProgram(progMesh.p);},
  shade(M){depth??=compile(`#version 300 es
layout(location=0) in vec3 aPos;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPos,1.);}`,`#version 300 es
precision mediump float;void main(){}`,'');gl.useProgram(depth.p);gl.uniformMatrix4fv(depth.u.uVP,false,M);gl.bindVertexArray(frame.vao);run(frame,1e9,c=>throwsInto(M,c.x,3,c.z,c.r));gl.useProgram(progDepth.p);}};
})();
decals.unshift(lundRails);
rehearsals.push([()=>lundRails.warm(gfx)[0],at=>lundRails.draw(at)],[()=>lundRails.warm(gfx)[1],at=>lundRails.stand(at)],[()=>lundRails.warm(gfx)[2],at=>lundRails.hang(at)]);
{const old=warmLevel;warmLevel=n=>{lundRails.warm(n);return old(n);};}
{const old=drawTrees;drawTrees=M=>{if(!M)lundRails.stand();old(M);};}
{const old=drawShadowStatics;drawShadowStatics=M=>{old(M);lundRails.shade(M);};}
{const old=warmth.draw;warmth.draw=function(...a){if(!a.length)lundRails.hang();return old.apply(this,a);};}
