'use strict';
// ---- Where the tramway of Lund lies: from Clemenstorget past Allhelgonakyrkan and the hospital and out of the map. This comes before the map is put to use, so that the ground is painted, the
// trees planted and the paths laid with the tracks and their platforms in mind. The trams and all that belongs to them are in lund/sparvagn.js.
// One smooth line runs midway between the two tracks of the map, with a point every metre: s is how far along it a place is, counted from the end at Clemenstorget, and d how far to the right of it
// for those who leave the town. half(s): how far from the line each track is. The one on the right leads out, the other in.
const tramRoad=(()=>{
 const pts=n=>{const L=LUND.rails[n].line,q=[];for(let k=0;k<L.length;k+=2)q.push([L[k],L[k+1]]);return q;},E=pts(33),W=pts(34);
 const onto=(P,x,z)=>{let b=1e9,o=null;for(let k=1;k<P.length;k++){const [ax,az]=P[k-1],dx=P[k][0]-ax,dz=P[k][1]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),X=ax+dx*t,Z=az+dz*t,d=Math.hypot(X-x,Z-z);if(d<b){b=d;o=[X,Z];}}return o;};
 let M=[],G=[];for(let k=1;k<E.length;k++){const a=E[k-1],b=E[k],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2));for(let i=k>1?1:0;i<=n;i++){const x=mix(a[0],b[0],i/n),z=mix(a[1],b[1],i/n),q=onto(W,x,z);M.push([(x+q[0])/2,(z+q[1])/2]);G.push(Math.hypot(q[0]-x,q[1]-z)/2);}}
 {const n=M.length,a=M[n-8],b=M[n-1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let k=1;k<60;k++){M.push([b[0]+(b[0]-a[0])/l*k*2,b[1]+(b[1]-a[1])/l*k*2]);G.push(G[n-1]);}} // (straight on for a bit, out in the haze)
 for(let r=0;r<14;r++)M=M.map((p,k)=>k&&k<M.length-1?[p[0]/2+(M[k-1][0]+M[k+1][0])/4,p[1]/2+(M[k-1][1]+M[k+1][1])/4]:p);
 for(let r=0;r<90;r++)G=G.map((v,k)=>v/2+(G[Math.max(0,k-1)]+G[Math.min(G.length-1,k+1)])/4);
 const xs=[],zs=[],gs=[];{let next=0,c=0;for(let k=1;k<M.length;k++){const l=Math.hypot(M[k][0]-M[k-1][0],M[k][1]-M[k-1][1]);while(next<=c+l){const t=(next-c)/l;xs.push(mix(M[k-1][0],M[k][0],t));zs.push(mix(M[k-1][1],M[k][1],t));gs.push(clamp(mix(G[k-1],G[k],t),1.65,1.95));next++;}c+=l;}}
 const n=xs.length,len=n-1,ux=new Float32Array(n),uz=new Float32Array(n),bend=new Float32Array(n);
 for(let k=0;k<n;k++){const a=Math.max(0,k-1),b=Math.min(n-1,k+1),x=xs[b]-xs[a],z=zs[b]-zs[a],l=Math.hypot(x,z)||1;ux[k]=x/l;uz[k]=z/l;}
 for(let k=4;k<n-4;k++)bend[k]=(ux[k-4]*uz[k+4]-uz[k-4]*ux[k+4])/8; // one over the radius, more than nothing to the left
 const half=s=>{const i=clamp(Math.floor(s),0,n-2);return mix(gs[i],gs[i+1],clamp(s-i,0,1));};
 const at=(s,d,o)=>{const i=clamp(Math.floor(s),0,n-2),t=s-i,a=mix(ux[i],ux[i+1],clamp(t,0,1)),b=mix(uz[i],uz[i+1],clamp(t,0,1));o[0]=xs[i]+(xs[i+1]-xs[i])*t+b*d;o[1]=zs[i]+(zs[i+1]-zs[i])*t-a*d;return o;};
 const yaw=s=>{const i=clamp(Math.round(s),0,n-1);return Math.atan2(ux[i],uz[i]);};
 const cells=new Map();for(let k=0;k<n;k+=2){const a=Math.floor(xs[k]/16),b=Math.floor(zs[k]/16);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const key=i*4096+j,l=cells.get(key);if(l)l.push(k);else cells.set(key,[k]);}}
 const found={s:0,d:0};
 function find(x,z,far=14){ // the place on the line next to x,z, or null when it is further away than that (14 m is as far as it looks)
  const l=cells.get(Math.floor(x/16)*4096+Math.floor(z/16));if(!l)return null;let b=1e9,k=0;for(const i of l){const q=(xs[i]-x)**2+(zs[i]-z)**2;if(q<b){b=q;k=i;}}
  const s=k+(x-xs[k])*ux[k]+(z-zs[k])*uz[k];if(s<-9||s>len)return null;const i=clamp(Math.round(s),0,n-1),d=(x-xs[i])*uz[i]-(z-zs[i])*ux[i];if(Math.abs(d)>far)return null;found.s=s;found.d=d;return found;}
 return {xs,zs,ux,uz,bend,n,len,half,at,yaw,find};
})();
// The stops: a platform on either side, from here to there along the line. LOW: how high it is, EDGE: how far from the middle of the track it begins, DEEP: how far it goes back, where it slopes to the ground.
const tramStops=[{name:'Lund C',from:2,to:38},{name:'Allhelgonakyrkan',from:396,to:432},{name:'Universitetssjukhuset',from:662,to:698}],tramLow=.28,tramEdge=1.42,tramDeep=4.05,tramWide=1.325;
{
 const o=[0,0],stopAt=(s,more)=>tramStops.find(q=>s>q.from-more&&s<q.to+more);
 // Nothing stands so close that a tram would hit it, nor on a platform. reach: how far the thing itself goes out from where it stands.
 const free=(x,z,reach)=>{const q=tramRoad.find(x,z);if(!q)return true;const a=Math.abs(q.d)-tramRoad.half(q.s);return a>tramWide+.45+reach&&!(a<tramDeep+.7+reach&&stopAt(q.s,2+reach));};
 const across=(q,long,wide)=>{const p=tramRoad.find(q.x,q.z);if(!p)return 0;const a=q.yaw-tramRoad.yaw(p.s);return Math.abs(Math.sin(a))*long+Math.abs(Math.cos(a))*wide;};
 LUND.trees=LUND.trees.filter(t=>free(t.x,t.z,.4+2.2*t.size));LUND.things=LUND.things.filter(t=>free(t.x,t.z,.3));LUND.benches=LUND.benches.filter(q=>free(q.x,q.z,across(q,.4,.9)));LUND.parked=LUND.parked.filter(q=>free(q.x,q.z,across(q,2.3,1)));
 for(const w of LUND.walls){const L=w.line;let bad=false;for(let k=2;k<L.length;k+=2)for(let i=0;i<=4;i++)bad||=!free(mix(L[k-2],L[k],i/4),mix(L[k-1],L[k+1],i/4),.1);w.gone=bad;}LUND.walls=LUND.walls.filter(w=>!w.gone);
 // The cycle path along the tracks runs behind the platforms, and where paths meet between the rails they meet beside them instead. Whoever shares such a place comes along.
 const moved=new Map(),need=(s,d)=>{const h=tramRoad.half(s);let m=Math.abs(d)<h+tramWide+.6?h+tramWide+.7:0;if(d>3.5)for(const q of tramStops.slice(1)){const u=1-clamp(Math.max(q.from-1-s,s-q.to-1)/15,0,1);m=Math.max(m,mix(3.6,h+tramDeep+2.15,u*u*(3-2*u)));}return m;};
 const push=(x,z,node)=>{const q=tramRoad.find(x,z,9);if(!q||q.s>950)return null;const m=need(q.s,q.d);if(Math.abs(q.d)>=m||!node&&q.d<3.5)return null;tramRoad.at(q.s,(q.d<0?-1:1)*m,o);return [o[0],o[1]];};
 for(const p of LUND.paths)for(const [n,k] of [[p.a,0],[p.b,p.line.length-2]])if(!moved.has(n)){const q=push(p.line[k],p.line[k+1],true);if(q)moved.set(n,q);}
 for(const p of LUND.paths){
  const L=p.line,N=L.length,a=moved.get(p.a),b=moved.get(p.b);let near=false;for(let k=0;k<N;k+=2)near||=!!tramRoad.find(L[k],L[k+1],9);if(!near)continue;
  const l=[];for(let k=0;k<N;k+=2){if(k){const w=Math.hypot(L[k]-L[k-2],L[k+1]-L[k-1]),m=Math.ceil(w/3);for(let i=1;i<m;i++)l.push([mix(L[k-2],L[k],i/m),mix(L[k-1],L[k+1],i/m)]);}l.push([L[k],L[k+1]]);}
  const was=l.map(q=>q.slice());let any=false;l.forEach((q,k)=>{const to=k===0?a:k===l.length-1?b:p.kind===5||p.kind===0?push(q[0],q[1]):null;if(to){l[k]=to;any=true;}});if(!any)continue;
  for(const e of p.over){let c=0,k=1;for(;k<was.length;k++){const w=Math.hypot(was[k][0]-was[k-1][0],was[k][1]-was[k-1][1]);if(c+w>=e.at||k===was.length-1){const t=clamp((e.at-c)/(w||1),0,1);e.at=0;for(let i=1;i<k;i++)e.at+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);e.at+=t*Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]);break;}c+=w;}} // (where it crosses a street)
  p.line=Float32Array.from(l.flat());}
}
lundMarks.push({name:'spårvagnstak',instead:[1941],build(){}}); // (the map has the roof over the platform at Clemenstorget as a house; it is built in lund/sparvagn.js)
