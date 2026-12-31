'use strict';
// The other well-known houses: the university, Kungshuset, AF-borgen, Allhelgonakyrkan and so on.
{
 // Each house has a frame of its own: u runs along its front from left to right for whoever stands before it, v goes into the house and y up, all in metres. (ox,oz) is where u and v are nothing,
 // and yaw the way that u runs (0 north, π/2 east). Outlines go against the clock seen from above, and the corners of a face against the clock for whoever looks at it from outside.
 const frame=(ox,oz,yaw)=>{
  const tx=Math.sin(yaw),tz=Math.cos(yaw),p=(u,v,y=0)=>[ox+tx*u-tz*v,y,oz+tz*u+tx*v];
  const S={p,yaw,solid:(ring,eave,rise,shape,at)=>{const r=[];for(const [u,v] of ring){const q=p(u,v);r.push(q[0],q[2]);}let c=at&&p(at[0],at[1]);return solidOf(r,eave,rise,shape,c&&[c[0],c[2]]);},on:(u,v,turn)=>{const q=p(u,v);return frame(q[0],q[2],yaw+turn);}}; // on: a frame for another side of it, turned with the clock
  S.block=(u0,u1,v0,v1,y,rise,shape)=>S.solid(shape==='ridge-u'?[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]:shape==='ridge-v'?[[u1,v0],[u1,v1],[u0,v1],[u0,v0]]:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],y,rise,shape?.slice(0,5));
  S.fence=(u0,u1,v0,v1,t,y)=>{S.block(u0,u1,v0,v0+t,y);S.block(u0,u1,v1-t,v1,y);S.block(u0,u0+t,v0,v1,y);S.block(u1-t,u1,v0,v1,y);}; // the battlements round a flat roof
  S.hoop=(u,v,r,t,y,n=10)=>{const a=round(u,v,r,n),b=round(u,v,r-t,n);a.forEach((q,k)=>{const j=(k+1)%n;S.solid([q,a[j],b[j],b[k]],y);});};
  S.draw=kit=>pen(kit,S);return S;};
 const round=(u,v,r,n,turn=.5)=>Array.from({length:n},(_,k)=>[u+r*Math.cos((k+turn)/n*tau),v+r*Math.sin((k+turn)/n*tau)]),box4=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
 const wider=(ring,d)=>ring.map((b,k)=>{ // the same outline d further out
  const a=ring[(k+ring.length-1)%ring.length],c=ring[(k+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.hypot(c[0]-b[0],c[1]-b[1]),n=[(b[1]-a[1])/l,-(b[0]-a[0])/l],o=[(c[1]-b[1])/m,-(c[0]-b[0])/m],q=d/(1+n[0]*o[0]+n[1]*o[1]);return [b[0]+(n[0]+o[0])*q,b[1]+(n[1]+o[1])*q];});
 const arc=(u,w,y,h,arch,n=6)=>{ // the top of an opening from right to left: 'round', 'point' or 'flat'. h is all of its height, and w how wide it is
  const r=w/2,out=[];if(arch==='flat')return [[u+r,y+h],[u-r,y+h]];
  if(arch==='round')for(let k=0;k<=n;k++)out.push([u+r*Math.cos(Math.PI*k/n),y+h-r+r*Math.sin(Math.PI*k/n)]);
  else{const m=Math.ceil(n/2),R=w,q=Math.PI/3;for(let k=0;k<=m;k++)out.push([u-r+R*Math.cos(q*k/m),y+h-R*Math.sin(q)+R*Math.sin(q*k/m)]);for(let k=m-1;k>=0;k--)out.push([2*u-out[k][0],out[k][1]]);}
  return out;};
 function pen(kit,S){
  const H={kit,S,p:S.p,on:(u,v,turn)=>pen(kit,S.on(u,v,turn)),
   face:(P,o)=>kit.face(P.map(q=>S.p(...q)).reverse(),o),
   wall(u0,v0,u1,v1,y0,y1,o){const a=S.p(u0,v0),b=S.p(u1,v1);kit.wall(a[0],a[2],b[0],b[2],y0,y1,o);},
   walls(ring,y0,y1,o,skip=[]){ring.forEach((a,k)=>{const b=ring[(k+1)%ring.length];if(!skip.includes(k))H.wall(...a,...b,y0,y1,o);});}, // with kit.wall
   round(ring,y0,y1,o,skip=[]){ring.forEach((a,k)=>{const b=ring[(k+1)%ring.length];if(!skip.includes(k))H.face([[...a,y0],[...b,y0],[...b,y1],[...a,y1]],o);});},
   top:(ring,y,o)=>H.face(ring.map(q=>[...q,y]),o),under:(ring,y,o)=>H.face(ring.map(q=>[...q,y]).reverse(),o),
   lean(A,y0,B,y1,o,skip=[]){A.forEach((a,k)=>{const j=(k+1)%A.length;if(!skip.includes(k))H.face([[...a,y0],[...A[j],y0],[...B[j],y1],[...B[k],y1]],o);});}, // from one outline up to another
   tip(ring,y,at,top,o){ring.forEach((a,k)=>H.face([[...a,y],[...ring[(k+1)%ring.length],y],[...at,top]],o));},
   box(u0,u1,v0,v1,y0,y1,o,no=''){const r=box4(u0,u1,v0,v1);H.round(r,y0,y1,o,[0,1,2,3].filter(k=>no.includes('frbl'[k])));if(!no.includes('t'))H.top(r,y1,o);if(no.includes('u'))H.under(r,y0,o);}, // no: the sides that are left out (front, right, back, left, top), and u for one that shows its underside
   ledge(ring,out,y0,y1,o,skip=[]){const w=wider(ring,out),n=ring.length;for(let k=0;k<n;k++){if(skip.includes(k))continue;const j=(k+1)%n,a=ring[k],b=ring[j],c=w[k],d=w[j];H.face([[...c,y0],[...d,y0],[...d,y1],[...c,y1]],o);H.face([[...c,y1],[...d,y1],[...b,y1],[...a,y1]],o);H.face([[...a,y0],[...b,y0],[...d,y0],[...c,y0]],o);}}, // a moulding round it
   // A pillar with its foot and its head.
   pillar(u,v,r,y0,y1,n,o){const f=r*.9,h=r*1.7;H.box(u-r*1.35,u+r*1.35,v-r*1.35,v+r*1.35,y0,y0+f,o);H.lean(round(u,v,r,n),y0+f,round(u,v,r*.84,n),y1-h,o);H.lean(round(u,v,r*.84,4),y1-h,round(u,v,r*1.75,4),y1-h*.3,o);H.box(u-r*1.25,u+r*1.25,v-r*1.25,v+r*1.25,y1-h*.3,y1,o,'tu');},
   // An upright wall in the plane v=0 with openings in it that go `deep` in and end in dark glass. list: {u,w,y,h,arch}, from left to right.
   pierced(u0,u1,y0,y1,list,o,{deep=.35,glass={as:'glass'},side=o,rim=0,frame=o,n=6}={}){
    let at=u0;const put=(a,b,c,d)=>{if(b-a>.01&&d-c>.01)H.face([[a,0,c],[b,0,c],[b,0,d],[a,0,d]],o);};
    for(const q of list){const l=q.u-q.w/2,r=q.u+q.w/2,A=arc(q.u,q.w,q.y,q.h,q.arch||'flat',n);put(at,l,y0,y1);put(l,r,y0,q.y);at=r;
     for(let k=1;k<A.length;k++){const a=A[k],b=A[k-1];H.face([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],0,y1],[a[0],0,y1]],o);}
     const e=[[l,q.y],[r,q.y],...A];for(let k=0;k<e.length;k++){const a=e[k],b=e[(k+1)%e.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])>.01)H.face([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],q.deep??deep,b[1]],[a[0],q.deep??deep,a[1]]],side);}
     if(!q.open)H.face([[l,q.deep??deep,q.y],[r,q.deep??deep,q.y],...A.map(b=>[b[0],q.deep??deep,b[1]])],q.glass||glass);if(rim)H.rim(q.u,q.w,q.y,q.h,q.arch||'flat',rim,frame,n);}
    put(at,u1,y0,y1);},
   // The surround of an opening, standing .08 out from the wall.
   rim(u,w,y,h,arch,wide,o,n=6,out=.08,thin=false){const A=[[u+w/2,y],...arc(u,w,y,h,arch,n),[u-w/2,y]],B=[[u+w/2+wide,y],...arc(u,w+2*wide,y,h+wide,arch,n),[u-w/2-wide,y]];for(let k=1;k<A.length;k++){const a=A[k-1],b=A[k],c=B[k-1],d=B[k];if(Math.hypot(c[0]-d[0],c[1]-d[1])<.01)continue;H.face([[b[0],-out,b[1]],[a[0],-out,a[1]],[c[0],-out,c[1]],[d[0],-out,d[1]]],o);if(!thin)H.face([[c[0],-out,c[1]],[c[0],0,c[1]],[d[0],0,d[1]],[d[0],-out,d[1]]],o);}},
   // A window that is only laid on the wall: the dark glass and its surround.
   pane(u,w,y,h,arch,wide,o,n=6){H.face([[u-w/2,-.05,y],[u+w/2,-.05,y],...arc(u,w,y,h,arch,n).map(q=>[q[0],-.05,q[1]])],{as:'glass'});if(wide)H.rim(u,w,y,h,arch,wide,o,n,.09,true);},
   // A gabled roof with its ridge along u (the ends are left open), that hangs out over the walls by `out` and past its ends by `past`.
   saddle(u0,u1,v0,v1,y,rise,o,{out=.35,past=.2,thick=.16,edge={col:'#4a4742'}}={}){const m=(v0+v1)/2,s=rise/(m-v0),a=u0-past,b=u1+past,e=y-s*out,f=v0-out,g=v1+out;
    H.face([[a,f,e],[b,f,e],[b,m,y+rise],[a,m,y+rise]],o);H.face([[b,g,e],[a,g,e],[a,m,y+rise],[b,m,y+rise]],o);
    H.face([[a,f,e-thick],[b,f,e-thick],[b,f,e],[a,f,e]],edge);H.face([[b,g,e-thick],[a,g,e-thick],[a,g,e],[b,g,e]],edge);H.face([[a,v0,y-thick],[b,v0,y-thick],[b,f,e-thick],[a,f,e-thick]],edge);H.face([[b,v1,y-thick],[a,v1,y-thick],[a,g,e-thick],[b,g,e-thick]],edge);
    for(const [q,w] of [[a,1],[b,0]]){const F=[[q,f,e-thick],[q,m,y+rise-thick],[q,m,y+rise],[q,f,e]],G=[[q,m,y+rise-thick],[q,g,e-thick],[q,g,e],[q,m,y+rise]];for(const P of [F,G])H.face(w?P.slice().reverse():P,edge);}
    if(past>.05)for(const [q,w] of [[u0,a],[b,u1]]){H.face([[q,f,e-thick],[q,m,y+rise-thick],[w,m,y+rise-thick],[w,f,e-thick]].reverse(),edge);H.face([[q,m,y+rise-thick],[q,g,e-thick],[w,g,e-thick],[w,m,y+rise-thick]].reverse(),edge);}},
  };return H;}
 // The four sides of a box as [frame, length], each seen from outside: front, right, back, left.
 const sides=(H,u0,u1,v0,v1)=>[[H.on(u0,v0,0),u1-u0],[H.on(u1,v0,-Math.PI/2),v1-v0],[H.on(u1,v1,Math.PI),u1-u0],[H.on(u0,v1,Math.PI/2),v1-v0]];
 const edge=(H,R,k)=>{const a=R[k],b=R[(k+1)%R.length];return [H.on(...a,-Math.atan2(b[1]-a[1],b[0]-a[0])),Math.hypot(b[0]-a[0],b[1]-a[1])];}; // the same for one side of any outline
 const row=(H,a,b,n,f)=>{for(let k=0;k<n;k++)f(H,a+(b-a)*(k+.5)/n,k);};
 // A low triangular gable with a moulding along its edges, in the plane v=0 of H.
 const pediment=(H,u0,u1,y,rise,o,trim)=>{const m=(u0+u1)/2;H.face([[u0,0,y],[u1,0,y],[m,0,y+rise]],o);
  for(const [a,b,c,d] of [[u0-.5,y-.15,m,y+rise+.05],[m,y+rise+.05,u1+.5,y-.15]]){H.face([[a,-.4,b],[c,-.4,d],[c,-.4,d+.5],[a,-.4,b+.5]],trim);H.face([[a,0,b],[c,0,d],[c,-.4,d],[a,-.4,b]],trim);H.face([[a,-.4,b+.5],[c,-.4,d+.5],[c,.35,d+.5],[a,.35,b+.5]],trim);}};
 // An upright wall that is cut out along its top: P goes from left to right as [u,y], with steps where u stands still. y0 is its foot and deep how thick it is; cap: what lies on top of it.
 const profile=(H,P,y0,deep,o,cap,{back=true,strip=true,ends=true}={})=>{const m=P.length-1;if(ends){H.face([[P[0][0],deep,y0],[P[0][0],0,y0],[P[0][0],0,P[0][1]],[P[0][0],deep,P[0][1]]],o);H.face([[P[m][0],0,y0],[P[m][0],deep,y0],[P[m][0],deep,P[m][1]],[P[m][0],0,P[m][1]]],o);}
  for(let k=1;k<P.length;k++){const [a,b]=P[k-1],[c,d]=P[k];if(Math.abs(a-c)<.01){H.face(d>b?[[a,deep,b],[a,0,b],[a,0,d],[a,deep,d]]:[[a,0,d],[a,deep,d],[a,deep,b],[a,0,b]],o);continue;}
   H.face([[a,0,y0],[c,0,y0],[c,0,d],[a,0,b]],o);if(back)H.face([[c,deep,y0],[a,deep,y0],[a,deep,b],[c,deep,d]],o);H.face([[a,-.06,b],[c,-.06,d],[c,deep+.06,d],[a,deep+.06,b]],cap);if(strip)H.face([[a,-.06,b-.14],[c,-.06,d-.14],[c,-.06,d],[a,-.06,b]],cap);}};
 const teeth=(a,b,n,lo,hi,share=.55)=>{const P=[],w=(b-a)/(n-1+share);for(let k=0;k<n;k++){const u=a+k*w;P.push([u,lo],[u,hi],[u+w*share,hi],[u+w*share,lo]);}P[0]=[a,hi];P.splice(1,1);P.pop();return P;}; // battlements
 // A stepped gable from a to b: n steps up to the middle.
 const steps=(D,a,b,y,rise,n,o,cap,deep=.6)=>{const P=[],m=(a+b)/2,w=(b-a)/2/(n+.5),h=(rise)/n;for(let k=0;k<=n;k++){P.push([a+k*w,y+k*h+.7],[a+(k+1)*w,y+k*h+.7]);}P.pop();const Q=P.map(([u,v])=>[2*m-u,v]).reverse();profile(D,[...P,...Q],y,deep,o,cap);};
 const win=(H,u,w,y,h,arch,wide,o,bar=o,n=4)=>{H.pane(u,w,y,h,arch,wide,o,n);if(!bar)return;const t=.05,v=-.092;H.face([[u-t,v,y],[u+t,v,y],[u+t,v,y+h],[u-t,v,y+h]],bar);const m=y+h*.6;H.face([[u-w/2,v,m-t],[u-t,v,m-t],[u-t,v,m+t],[u-w/2,v,m+t]],bar);H.face([[u+t,v,m-t],[u+w/2,v,m-t],[u+w/2,v,m+t],[u+t,v,m+t]],bar);};
 // A crown of battlements round a tower.
 const crown=(H,ring,y,h,thick,o,cap,share=.55)=>{ring.forEach((a,k)=>{const b=ring[(k+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),D=H.on(a[0],a[1],-Math.atan2(b[1]-a[1],b[0]-a[0])),s=l*(1-share)/2;D.box(s,l-s,0,thick,y,y+h,o,'t');D.box(s-.05,l-s+.05,-.06,thick+.06,y+h,y+h+.14,cap);});};
 // ---- The main building of the university: white, with a temple front towards the fountain, two wings with pediments, and four sphinxes that keep watch on the roof.
 {const S=frame(11,84.25,.387),white={col:'#f1eee6',as:'plaster'},trim={col:'#f6f4ee'},grey={col:'#d9d6cc'},base={col:'#cfccc2',as:'stone'},roof={col:'#b9c4c4',as:'roof',roof:3},dark={col:'#3b4146'};
  S.block(-8.5,8.5,9.6,48,15.4,3.5,'ridge-v');S.solid(box4(-8.5,8.5,3.4,9.6),15.4,3.5,'tent',[0,9.6]);S.solid(box4(-8.5,8.5,48,51.8),15.4,3.5,'tent',[0,48]);S.block(-8.5,8.5,-.3,3.4,14.9);S.block(-6.5,6.5,-3.4,-1.8,.55);S.block(-6.5,6.5,-1.8,-.3,1.1);
  for(const q of [-1,1]){const a=q<0?-26.7:18.55;S.block(a,a+8.15,-1.3,26.5,15.4,3,'ridge-v');S.block(q<0?-18.55:8.5,q<0?-8.5:18.55,1.75,21.4,13.1);for(const u of [4.4,7.4])S.block(q*u-.55,q*u+.55,-.1,2.1,17.6);}
  S.solid(round(0,51.8,5.4,14),13.9,3,'tent');
  lundMarks.push({name:'Universitetshuset',instead:[379,380,381,382,383,384,385,386,387],build(kit){const H=S.draw(kit);
   const tall=(D,u,y,h,arch)=>D.pane(u,1.25,y,h,arch,.2,trim,4),storeys=(D,a,b,n)=>row(D,a,b,n,(D,u)=>{D.pane(u,1.15,1.7,2.2,'flat',.16,trim);tall(D,u,6,3.5,'round');D.pane(u,1.15,11.1,1.9,'flat',.16,trim);});
   const block=(u0,u1,v0,v1,y,skip=[])=>{const r=box4(u0,u1,v0,v1);H.round(r,0,y,white,skip);H.ledge(r,.12,0,1.1,base,skip);H.ledge(r,.22,4.9,5.35,trim,skip);H.ledge(r,.14,13.5,13.8,trim,skip);H.ledge(r,.55,y-.55,y,trim,skip);};
   // the wings
   for(const q of [-1,1]){const a=q<0?-26.7:18.55,b=a+8.15,[f,r,k,l]=sides(H,a,b,-1.3,26.5);block(a,b,-1.3,26.5,15.4);
    for(const [D,w] of [f,k]){pediment(D,0,w,15.4,3,white,trim);storeys(D,.5,w-.5,3);for(const u of [.45,w-.45])D.box(u-.4,u+.4,-.16,0,5.4,13.45,trim,'bt');D.pane(w/2,.9,16,.9,'round',.12,trim,6);} // (a round light in the pediment)
    storeys(...(q<0?l:r).slice(0,1),.8,27,9);const [D]=q<0?r:l;storeys(D,q<0?23.2:.3,q<0?27.5:4.4,1); // (on the side towards the middle only the back is free)
    const m=(a+b)/2,L=(v0,v1)=>{for(const s of [-1,1]){const e=s<0?[v1,v0]:[v0,v1];H.face([[m+s*4.55,e[0],15.35],[m+s*4.55,e[1],15.35],[m,e[1],18.75],[m,e[0],18.75]],roof);}};L(-.95,26.15);
    if(q<0)for(let n=0;n<5;n++)for(const s of [-1,1]){const v=3+n*4.6,e=s<0?[v+2.5,v]:[v,v+2.5],y=t=>18.75-3.4*t/4.55+.1;H.face([[m+s*3.3,e[0],y(3.3)],[m+s*3.3,e[1],y(3.3)],[m+s*.9,e[1],y(.9)],[m+s*.9,e[0],y(.9)]],{as:'glass'});} // skylights
    // the lower parts between
    const c=q<0?-18.55:8.5,d=c+10.05,[g,,h]=sides(H,c,d,1.75,21.4);H.face([[c,1.75,0],[d,1.75,0],[d,1.75,13.1],[c,1.75,13.1]],white);H.face([[d,21.4,0],[c,21.4,0],[c,21.4,13.1],[d,21.4,13.1]],white);
    for(const [D,w] of [g,h]){D.box(.13,w-.13,-.12,0,0,1.05,base,'lrb');D.box(.23,w-.23,-.22,0,4.95,5.3,trim,'lrbu');D.box(.2,w-.2,-.45,.3,12.1,12.6,trim,'lru');row(D,.4,w-.4,3,(D,u)=>{D.pane(u,1.15,1.7,2.2,'flat',.16,trim);tall(D,u,6,3.5,'round');});
     D.box(.3,w-.3,0,.3,13.1,13.16,trim,'lr');for(let u=.35;u<w;u+=.62)D.box(u-.12,u+.12,.06,.24,13.2,13.85,trim,'tb');D.box(0,w,-.05,.35,13.85,14.05,trim,'lru');} // a balustrade
    H.top(box4(c,d,2.05,21.1),13.1,{col:'#aeb8b8',as:'roof',roof:3});for(const v of [7,13])H.box(c+3.6,c+6.4,v,v+2.8,13.1,13.7,{as:'glass'});}
   // the hall in the middle
   {const r=[[8.5,3.4],[8.5,51.8],[-8.5,51.8],[-8.5,3.4]];H.round(r,0,15.4,white,[3]);H.round([[-8.5,3.4],[8.5,3.4]],14.2,15.4,white,[1]);H.ledge(r,.55,14.85,15.4,trim);
    const [,R,B,L]=sides(H,-8.5,8.5,3.4,51.8);for(const [D,a,b] of [[R[0],18.2,48],[L[0],.4,30.2]]){D.box(a,b,-.12,0,0,1.1,base,'b');D.box(a+.3,b,-.22,0,4.95,5.3,trim,'bu');row(D,a,b,8,(D,u)=>{D.pane(u,1.15,1.7,2.2,'flat',.16,trim);D.pane(u,1.7,6,6.2,'round',.24,trim,6);D.box(u+1.55,u+2.15,-.14,0,5.4,14.6,trim,'b');});}
    for(const u of [1.6,15.4]){B[0].pane(u,1.15,1.7,2.2,'flat',.16,trim);B[0].pane(u,1.3,6,6,'round',.2,trim,4);}
    const e=9.1,y0=15.35,y1=19;H.face([[e,2.8,y0],[e,52.3,y0],[0,48,y1],[0,9.6,y1]],roof);H.face([[-e,52.3,y0],[-e,2.8,y0],[0,9.6,y1],[0,48,y1]],roof);H.face([[-e,2.8,y0],[e,2.8,y0],[0,9.6,y1]],roof);H.face([[e,52.3,y0],[-e,52.3,y0],[0,48,y1]],roof);
    for(const s of [-1,1])H.face((s>0?[[5.6,9.5],[5.6,18],[.4,18],[.4,11.2]]:[[-5.6,18],[-5.6,9.5],[-.4,11.2],[-.4,18]]).map(([u,v])=>[u,v,19.12-3.65*Math.abs(u)/9.1]),{as:'glass'}); // the glass over the stairs
    H.ledge([[5.9,9],[5.9,18.4],[-5.9,18.4],[-5.9,9]].map(q=>q),.1,16.6,16.75,grey);
    for(const [u,v] of [[4,24],[-4,27],[3.4,36]])H.box(u-.6,u+.6,v-.8,v+.8,16.5,18.6,grey);}
   // the round hall at the back
   {const r=round(0,51.8,5.3,16,0),half=r.map((_,k)=>k).filter(k=>k>7);H.round(r,0,13.9,white,half);H.ledge(r,.12,0,1.1,base,half);H.ledge(r,.2,4.9,5.3,trim,half);H.ledge(r,.4,13.4,13.9,trim,half);
    for(let k=0;k<8;k++){const a=(k+.5)*Math.PI/8,D=H.on(5.2*Math.cos(a),51.8+5.2*Math.sin(a),-Math.PI/2-a);if(k%2)D.pane(0,1,6.2,4.6,'round',.16,trim,4);}
    const w=wider(r,.45);w.forEach((a,k)=>{if(k<8)H.face([[...a,13.9],[...w[(k+1)%16],13.9],[0,51.8,16.9]],{col:'#8fa3ad',as:'roof',roof:3});});}
   // the temple front
   {const p=[[-8.5,-5],[5,8.5]];for(const [a,b] of p){const r=box4(a,b,-.3,3.4);H.round(r,0,14.9,white,[2]);H.ledge(r,.14,0,1.4,base,[2]);H.ledge(r,.2,5.1,5.6,trim,[2]);H.ledge(r,.5,12.7,13.2,trim,[2]);H.ledge(r,.25,14.5,14.9,trim,[2]);H.top(r,14.9,grey);
     const D=H.on(a,-.3,0);D.pane(1.75,1.2,2,2.2,'flat',.18,trim);D.pane(1.75,1.35,6.4,4.4,'round',.22,trim,6);for(const u of [.42,3.08])D.box(u-.38,u+.38,-.16,0,5.65,12.65,trim,'bt');}
    H.pierced(-5,5,0,5.1,[-3.2,0,3.2].map(u=>({u,w:2,y:1.1,h:3.5,arch:'round',glass:{col:'#4a3a2c'}})),white,{deep:.7,rim:.2,frame:trim,n:8});H.box(-5,5,-.12,2.8,5.14,5.55,trim,'brlu');
   }
   {const D=H.on(0,2.8,0);D.pierced(-5,5,5.6,13,[-3.2,0,3.2].map(u=>({u,w:1.7,y:5.8,h:5.2,arch:'round'})),grey,{deep:.3,n:6});}
   for(const u of [-4.65,-1.62,1.62,4.65])H.pillar(u,.45,.48,5.55,12.74,10,trim);
   H.box(-5,5,-.1,2.8,12.74,14.5,trim,'brlut');H.box(-5,5,-.45,0,12.95,13.25,trim,'brlu');H.box(-5,5,-.5,0,14.1,14.45,trim,'brlu');H.box(-5,5,.03,.4,14.5,14.84,trim,'rl');H.top(box4(-5,5,-.1,3.4),14.5,grey);
   for(let k=0;k<22;k++){const u=-2.9+k*5.8/21;if([5,6,14].includes(k))continue;H.box(u-.08,u+.08,-.14,-.1,13.45,13.9,{col:'#77705f'},'brl');} // the words over the columns, as one sees them from the air
   for(let k=0;k<5;k++)H.box(-6.6,6.6,-3.4+k*.62,-.3,k*.22,k*.22+.22,grey,'b');
   // The sphinxes: seated, with their wings folded behind them, two on each corner tower.
   for(const u of [-7.4,-4.4,4.4,7.4]){const D=H.on(u,-.1,0),o={col:'#e9e6dc'};D.box(-.6,.6,0,2.3,14.9,15.5,trim);
    D.lean(box4(-.42,.42,.75,2.15),15.5,box4(-.3,.3,.7,1.35),16.7,o);D.top(box4(-.3,.3,.7,1.35),16.7,o);for(const s of [-1,1]){D.box(s*.27-.13,s*.27+.13,.2,.75,15.5,15.72,o,'b');D.lean(box4(s*.27-.12,s*.27+.12,.42,.72),15.7,box4(s*.24-.12,s*.24+.12,.58,.9),16.5,o);
     const w=[[s*.38,1.1,16],[s*.5,2.2,16.7],[s*.55,2.05,17.7],[s*.42,1.2,16.9]];D.face(w,o);D.face(w.slice().reverse(),o);}
    D.lean(round(0,.85,.3,6),16.6,round(0,.8,.2,6),16.95,o);D.lean(round(0,.78,.36,6),16.9,round(0,.82,.3,6),17.45,o);D.tip(round(0,.82,.3,6),17.45,[0,.85],17.65,o);}
  }});}
 // ---- Kungshuset: a long house of dark red brick with a steep roof, and in the middle of its south side the round stair tower with a crown of battlements round its flat top.
 {const S=frame(14.5,28.3,1.939),L=42.2,W=11.7,E=12.2,R=6.5,T=[21.7,-3.1],brick={col:'#8c4132',as:'brick'},pale={col:'#ded8c8'},sand={col:'#b5a88e',as:'stone'},copper={col:'#8fb8a4'},roof={col:'#56676d',as:'roof',roof:2};
  S.block(.6,L-.6,0,W,E,R,'ridge-u');for(const u of [0,L-.6]){S.solid([[u,0],[u+.6,0],[u+.6,W],[u,W]],E+.6,R+.5,'ridge');for(const v of [-.1,W-1.2])S.block(u-.1,u+.7,v,v+1.3,E+2.6);}
  S.solid(round(...T,3.75,16),17.6);S.solid(round(...T,4.15,16),19.05);S.hoop(...T,4.2,.7,19.7);for(const u of [2.6,15.7,22.1,34.7])S.block(u-.5,u+.5,7.1-1.7,7.1-.7,E+R+1.4);S.block(T[0]-1.6,T[0]+1.6,-7.15,-6.2,4.7);
  lundMarks.push({name:'Kungshuset',instead:[329,330,331],build(kit){const H=S.draw(kit),[F,G,B,A]=sides(H,0,L,0,W);
   H.round(box4(0,L,0,W),0,E,brick);H.ledge(box4(0,L,0,W),.15,0,1,sand);H.ledge(box4(0,L,0,W),.12,E-1.15,E-.95,brick);
   const floors=[[1.4,1.7],[4.9,2.2],[8.5,2]];
   for(const [D,n] of [[F[0],14],[B[0],14]])row(D,.8,L-.8,n,(D,u,k)=>{for(const [y,h] of floors)if(D!==F[0]||Math.abs(u-T[0])>3.6)win(D,u,1.2,y,h,'flat',.16,pale);});
   for(const [D,w] of [G,A]){row(D,1,w-1,4,(D,u)=>{for(const [y,h] of floors)win(D,u,1.2,y,h,'flat',.16,pale);});for(const [u,y] of [[4.3,13],[7.4,13],[5.85,15.7]])win(D.on(0,-.06,0),u,.9,y,1.5,'round',.14,pale);
    // the gable stands up a little over the roof, with steps at its feet and copper on top
    const m=w/2,y=u=>E+.6+R*(1-Math.abs(u-m)/m);profile(D.on(0,-.06,0),[[-.05,E+1.9],[.7,E+1.9],[.7,E+2.6],[1.25,E+2.6],[1.25,y(1.25)+.15],[m-.5,y(m-.5)],[m-.5,E+R+1.1],[m+.5,E+R+1.1],[m+.5,y(m+.5)],[w-1.25,y(w-1.25)+.15],[w-1.25,E+2.6],[w-.7,E+2.6],[w-.7,E+1.9],[w+.05,E+1.9]],E-.3,.66,brick,copper);
    for(const u of [.98,w-.98])D.tip(box4(u-.24,u+.24,.06,.54),E+2.6,[u,.3],E+3.7,copper);}
   H.saddle(.6,L-.6,0,W,E,R,roof,{out:.4,past:-.02,edge:copper});for(let u=1.2;u<L-1;u+=.8)for(const D of [F[0],B[0]])if(D!==F[0]||Math.abs(u-T[0])>3.5)D.box(u-.16,u+.16,-.14,0,E-.95,E-.5,brick,'b'); // a row of teeth under the eaves
   for(const u of [2.6,15.7,22.1,34.7]){H.box(u-.5,u+.5,5.45,6.45,E+R-1.6,E+R+1.4,brick);H.box(u-.6,u+.6,5.35,6.55,E+R+1.4,E+R+1.6,copper);}
   for(const s of [0,1])for(const [u,n] of [[4.8,2],[8.6,3],[13,2],[28,2],[32,3],[38,2]])for(let k=0;k<n;k++){const a=u+k*1.05,y=q=>E+R*q/(W/2)+.09,v0=2.5,v1=3.8;H.face(s?[[a+.8,W-v0,y(v0)],[a,W-v0,y(v0)],[a,W-v1,y(v1)],[a+.8,W-v1,y(v1)]]:[[a,v0,y(v0)],[a+.8,v0,y(v0)],[a+.8,v1,y(v1)],[a,v1,y(v1)]],{as:'glass'});} // skylights
   // the tower
   const r=round(...T,3.7,20),q=round(...T,4.15,20);H.round(r,0,17.3,brick);H.ledge(r,.14,0,1.2,sand);H.ledge(r,.1,8.2,8.5,pale);H.lean(r,17.3,q,18.2,brick);H.round(q,18.2,19,brick);H.ledge(q,.07,18.1,18.3,pale);H.top(wider(q,-.1),18.7,{col:'#7a6a62'});
   crown(H,round(...T,4.15,24),19,.75,.6,brick,{col:'#dfe3dc'},.6);
   H.round(round(...T,3.5,20).reverse(),18.7,19,brick);H.top(q,19,brick);H.top(round(...T,3.45,20),19.05,{col:'#76655d'});
   for(const [a,y] of [[-1.57,5.2],[-1.57,9.4],[-1.57,13.4],[-2.6,3.6],[-2.6,7.4],[-2.6,11.4],[-2.6,15],[-.55,3.2],[-.55,7.2],[-.55,11.2],[-.55,14.8]])win(H.on(T[0]+3.66*Math.cos(a),T[1]+3.66*Math.sin(a),-Math.PI/2-a),0,.95,y,1.5,'round',.16,pale);
   {const D=H.on(T[0],T[1]-4.05,0);D.box(-1.4,1.4,0,1,0,4.1,sand,'bt');profile(D,[[-1.6,4.4],[0,5.3],[1.6,4.4]],4.1,1,sand,pale,{back:false});D.box(-1.6,1.6,-.1,1,3.95,4.15,pale,'bu');D.pane(0,1.5,.9,2.7,'round',.2,pale,6);for(let k=0;k<4;k++)D.box(-1.5-.0*k,1.5,-1.3+k*.32,0,k*.22,k*.22+.22,sand,'b');}
  }});}
 // ---- AF-borgen: a castle of brick for the students, with battlements, two square towers at the front, one in the street and a round one in the park. (u along the front in the south, v northwards)
 {const S=frame(114.4,-6.7,1.989),brick={col:'#a05a42',as:'brick'},pale={col:'#d6cbb4'},stone={col:'#b3a68f',as:'stone'},copper={col:'#8fc4ad'},green={col:'#86c4a8',as:'roof',roof:4},dark={col:'#4c6169',as:'roof',roof:2},brown={col:'#8a6a58',as:'roof',roof:5},grey={col:'#6b7276'},T=[.6,54.3];
  const towers=[[-.3,6.4,-.3,8.3,18.6,[0,3]],[27.1,33.8,-.3,8.3,18.6,[0,1]],[26.4,33.7,37.6,45.3,20,[1]]]; // (last: the sides that are free all the way down)
  for(const [a,b,c,d,y] of towers){S.block(a-.3,b+.3,c-.3,d+.3,y-.1);S.fence(a-.35,b+.35,c-.35,d+.35,.5,y+.9);}S.block(6.4,27.1,.2,8.8,14);S.block(6.4,27.1,0,.5,14.9);S.solid(round(...T,4.3,16),24.05);S.hoop(...T,4.4,.6,24.8);S.solid(round(4.1,52,1.4,8),25.2,2.4,'tent');S.block(1,15.6,8.8,37.2,12.6,5.2,'ridge-v');S.block(15.6,24.4,8.8,30.8,10.6);for(const v of [14,19,24]){S.block(17.4,22,v-2.1,v+2.1,12);S.block(18.4,21,v-1.1,v+1.1,12.7);}S.block(13.4,24.4,30.8,37.6,16);S.block(12.4,21.1,-.7,.2,5);
  S.block(24.4,33.4,8.8,37.6,12.2,3.6,'ridge-v');S.block(-.2,17,37.2,50,13.8);S.fence(-.3,17.1,37.1,50.1,.5,14.6);for(const k of [.15,.4,.65,.9])S.block(1.2+4.8*k,15.8-4.8*k,38.4+4.6*k,48.8-4.4*k,14+2.56*k);S.block(17,26.4,37.6,50.6,7);S.block(13.6,21.6,50.6,72.4,12.4,1.6,'ridge-v');S.block(-4,13.6,70.8,77.9,10.6,4.6,'ridge-u');S.solid(round(17,74.6,4.15,14),13.6);S.hoop(17,74.6,4.2,.6,14.1);S.block(-3.9,-2.2,58.6,70.8,5.2,1,'ridge-v');S.block(-2.2,13.6,50,70.8,4.4);
  S.block(26.4,33.3,45.3,65,7.4,4.2,'ridge-v');S.solid([[33.3,65],[30.8,83.4],[21.4,81.2],[23.6,65]],7.2,4.6,'ridge');S.block(21.6,26.4,50.6,65,4.6);
  lundMarks.push({name:'AF-borgen',instead:[334],build(kit){const H=S.draw(kit);
   const round3=(D,u,w,y,h,o=pale)=>{win(D,u,w,y,h,'round',.2,o,w>1.4?o:null,w>1.4?5:4);},small=(D,u,y,w=1.1,h=1.9)=>D.pane(u,w,y,h,'flat',.16,pale);
   const battled=(D,a,b,y,n,deep=.45)=>{const L=D.on(0,-.12,0);profile(L,teeth(a,b,n,y,y+1.05),y-.9,deep,brick,copper,{strip:false});D.box(a+.3,b-.3,-.24,-.1,y-1.05,y-.75,pale,'bu');};
   const gab=(D,u,y,s,up,len,o=copper)=>{D.face([[u-s,-.25,y],[u+s,-.25,y],[u,-.25,y+up]],brick);D.pane(u,.5,y+.25,up*.5,'round',0,pale,4);D.face([[u+s+.12,-.38,y-.1],[u,-.38,y+up+.05],[u,len,y+up+.05]].reverse(),green);D.face([[u-s-.12,-.38,y-.1],[u,-.38,y+up+.05],[u,len,y+up+.05]],green);}; // a small gable of copper on a roof
   // the towers with their battlements
   for(const [a,b,c,d,y,free] of towers){const r=box4(a,b,c,d);H.round(r,0,y,brick);H.ledge(r,.16,0,1.4,stone);H.ledge(r,.12,5.2,5.5,pale);H.ledge(r,.1,14.6,14.85,pale);const q=wider(r,.35);H.lean(r,y-1.5,q,y-.9,brick);H.round(q,y-.9,y-.1,brick);H.top(q,y-.12,grey);H.ledge(q,.06,y-.95,y-.75,pale);
    sides(H,a-.35,b+.35,c-.35,d+.35).forEach(([D,w],k)=>{const e=k%2*.57;profile(D,teeth(e,w-e,4,y+.2,y+1.25),y-.1,.5,brick,copper,{strip:false,ends:!e});const E=D.on(.35,.35,0),m=w-.7;if(free.includes(k))for(const u of [m*.3,m*.7]){small(E,u,2);small(E,u,6.6,1.1,2.2);round3(E,u,1.15,10.6,3);}round3(E,m/2,1.3,y-3.2,1.5);});}
   // the front between them: a wide door, and over it the high windows of the hall
   {const D=H.on(0,.2,0);H.round([[6.4,.2],[27.1,.2],[27.1,8.8],[6.4,8.8]],0,14,brick,[1,3]);D.box(6.6,26.9,-.16,0,0,1.4,stone,'brl');D.box(6.6,26.9,-.12,0,5.2,5.5,pale,'brlu');battled(D,6.4,27.1,14.2,13);H.top(box4(6.4,27.1,.6,8.8),14,{col:'#565e63'});
    for(const u of [8.2,10.6,22.9,25.3]){small(D,u,2);round3(D,u,1.2,6.6,3.6);small(D,u,11.2,1.1,1.6);}for(const u of [13.6,16.75,19.9])round3(D,u,1.9,6.4,5.6);
    const P=D.on(12.4,-.9,0);P.pierced(0,8.7,0,5,[{u:4.35,w:3.6,y:.5,h:4.1,arch:'round',glass:{col:'#3d2c20'}}],stone,{deep:.7,n:8,rim:.3,frame:pale});H.box(12.4,21.1,-.7,.2,0,5,stone,'fb');for(const u of [12.4,20.8])D.box(u,u+.3,-.9,-.6,5,5.7,pale,'b');D.box(12.4,21.1,-.9,-.7,5,5.6,pale,'b');for(let k=0;k<3;k++)D.box(14-.2*k+.4,19.5+.2*k-.4,-2.3+k*.4,-.9,k*.17,k*.17+.17,stone,'b');}
   // the great hall: a high brown roof with a row of copper gables along both its sides
   {const [,R,B,L]=sides(H,1,15.6,8.8,37.2);for(const [D,w] of [R,B,L])D.face([[0,0,0],[w,0,0],[w,0,12.6],[0,0,12.6]],brick);H.face([[1,8.8,12.6],[15.6,8.8,12.6],[8.3,8.8,17.8]],brick);B[0].face([[0,0,12.6],[14.6,0,12.6],[7.3,0,17.8]],brick);
    H.face([[.6,8.7,12.35],[8.3,8.7,17.85],[8.3,37.3,17.85],[.6,37.3,12.35]],brown);H.face([[16,37.3,12.35],[8.3,37.3,17.85],[8.3,8.7,17.85],[16,8.7,12.35]],brown);
    row(L[0],.6,27.8,8,(D,u)=>{gab(D,u,12.35,1.25,1.9,2.4);round3(D,u,1.5,5.6,5.8);small(D,u,1.8,1.2,2);});for(let k=0;k<=8;k++){const u=.6+27.2*k/8;L[0].box(u-.35,u+.35,-.7,0,0,9.5,brick,'bt');L[0].face([[u-.35,-.7,9.5],[u+.35,-.7,9.5],[u+.35,0,10.8],[u-.35,0,10.8]],copper);}
    L[0].box(0,28.4,-.2,0,0,1.3,stone,'brl');L[0].box(0,28.4,-.14,0,4.7,5,pale,'brlu');row(R[0],7,22,5,(D,u)=>gab(D,u,12.35,1.25,1.9,2.4));for(const v of [14,19.5,26])H.box(6.4,7.7,v,v+1.3,15.9,17.6,grey);}
   // the strip in the middle with its three lanterns of copper and glass, and the house over the stage
   H.top(box4(15.6,24.4,8.8,30.8),10.6,{col:'#4d5559'});for(const v of [14,19,24]){const r=box4(17.4,22,v-2.1,v+2.1),q=wider(r,-1.5);H.round(r,10.6,11.8,copper);H.lean(r,11.8,q,12.8,green);H.top(q,12.8,{as:'glass'});}
   H.round(box4(13.4,24.4,30.8,37.6),0,16,brick);H.ledge(box4(13.4,24.4,30.8,37.6),.25,15.5,16,pale);H.top(box4(13.4,24.4,30.8,37.6),16.02,{col:'#3f474b'});
   // the wing along the street
   {const [,R,,L]=sides(H,24.4,33.4,8.8,37.6);R[0].face([[0,0,0],[28.8,0,0],[28.8,0,12.2],[0,0,12.2]],brick);L[0].face([[0,0,0],[28.8,0,0],[28.8,0,12.2],[0,0,12.2]],brick);H.face([[24.1,8.7,12.05],[28.9,8.7,15.85],[28.9,37.7,15.85],[24.1,37.7,12.05]],dark);H.face([[33.75,37.7,12.05],[28.9,37.7,15.85],[28.9,8.7,15.85],[33.75,8.7,12.05]],brown);
    row(R[0],.5,28.3,9,(D,u)=>{gab(D,u,12.05,1.15,1.7,2);small(D,u,2);round3(D,u,1.2,5.9,2.6);small(D,u,9.5,1.1,1.6);});R[0].box(0,28.8,-.16,0,0,1.4,stone,'brl');R[0].box(0,28.8,-.12,0,5,5.25,pale,'brlu');}
   // the block by the round tower
   {const r=box4(-.2,17,37.2,50),S4=sides(H,-.2,17,37.2,50);H.round(r,0,13.8,brick);const L=S4[3][0],F=S4[0][0];battled(L,.4,12.4,13.9,8);battled(F,-.05,14,13.9,8);battled(S4[2][0],-.05,17.25,13.9,9);L.box(0,12.8,-.16,0,0,1.4,stone,'brl');for(const u of [7,9.4,11.6]){small(L,u,2);round3(L,u,1.25,6,4);small(L,u,11,1,1.4);}for(const u of [3,7,11,15]){round3(S4[2][0],u,1.3,6.4,4);}
    const t=box4(1.2,15.8,38.4,48.8);H.top(r,13.8,{col:'#4d5559'});H.lean(t,13.84,box4(6,11,43,44.4),16.4,dark);H.top(box4(6,11,43,44.4),16.4,{col:'#565e63'});}
   // the round tower
   {const r=round(...T,4,20),q=round(...T,4.4,20),e=round(...T,4.4,18);H.round(r,0,22.3,brick);H.ledge(r,.16,0,1.4,stone);for(const y of [5.2,12.4,18.6])H.ledge(r,.1,y,y+.25,pale);H.lean(r,22.3,q,23.2,brick);H.round(q,23.2,24,brick);H.ledge(q,.06,23.1,23.3,pale);H.top(q,24,{col:'#5a6166'});crown(H,e,24,1.05,.55,brick,copper,.6);
    for(let k=0;k<7;k++){const a=Math.PI*.35+k*Math.PI*.2,D=H.on(T[0]+3.95*Math.cos(a),T[1]+3.95*Math.sin(a),-Math.PI/2-a);for(const y of [2,6.8,13.6])if(k<6||y>13)round3(D,0,.95,y,y>13?3.6:2.4);if(k%2)round3(D,0,.8,19.3,1.6);}
    const c=round(4.1,52,1.35,8);H.round(c,14,25.2,brick);H.ledge(c,.12,24.9,25.2,pale);H.tip(wider(c,.12),25.2,[4.1,52],27.6,green);H.box(T[0]-.05,T[0]+.05,T[1]-.05,T[1]+.05,24,30,{col:'#e4e2da'},'t');} // (the turret of its stairs, and the flagpole)
   // the houses round the yard in the north, with their copper roofs
   {const c=box4(-4,13.6,70.8,77.9);H.round(c,0,10.6,brick);const S4=sides(H,-4,13.6,70.8,77.9);{const [D,w]=S4[1];D.face([[0,0,10.6],[w,0,10.6],[w/2,0,15.2]],brick);}H.saddle(-3.4,13.55,70.8,77.9,10.6,4.6,green,{out:.35,past:0,edge:copper});steps(S4[3][0],0,7.1,10.6,5,5,brick,copper);
    for(const k of [0,2])row(S4[k][0],.5,17,6,(D,u)=>{small(D,u,2);round3(D,u,1.2,6,3);});for(const u of [2,5.1]){small(S4[3][0],u,2);round3(S4[3][0],u,1.2,6,3);}
    const d=box4(13.6,21.6,50.6,72.4),T4=sides(H,13.6,21.6,50.6,72.4);H.round(d,0,12.4,brick);H.on(21.6,50.6,-Math.PI/2).saddle(0,21.8,0,8,12.4,1.5,green,{});for(const k of [0,2])T4[k][0].face([[0,0,12.4],[8,0,12.4],[4,0,13.9]],brick);for(const k of [1,3])row(T4[k][0],.8,20,7,(D,u)=>{small(D,u,2);small(D,u,5.6);small(D,u,9);});
    const e=round(17,74.6,4.1,16);H.round(e,0,13.6,brick);H.top(e,13.62,{col:'#555c60'});H.ledge(e,.14,12.6,12.9,pale);crown(H,round(17,74.6,4.15,14),13.3,1.1,.5,brick,copper,.6);for(let k=0;k<6;k++){const a=-.3+k*.42,D=H.on(17+4.02*Math.cos(a),74.6+4.02*Math.sin(a),-Math.PI/2-a);for(const y of [2,5.6,9])small(D,0,y,.95);}
    H.round(box4(-3.9,-2.2,58.2,70.8),0,5.2,brick);H.tip(box4(-4.1,-2,58.2,70.8),5.2,[-3.05,64.5],5.7,green);H.top(box4(-2.2,13.6,50,70.8),4.4,{col:'#5b6367'});H.round(box4(17,26.4,37.6,50.6),0,7,brick);H.top(box4(17,26.4,37.6,50.6),7,{col:'#50585c'});}
   // the low houses along the street
   {const o={paint:'#a05a42',kind:1,roof:5,share:.3,floors:7.3},r=box4(26.4,33.3,45.3,65),q=[[33.3,65],[30.8,83.4],[21.4,81.2],[23.6,65]],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];H.walls(r,0,7.4,o,[0,2]);H.walls(q,0,7.2,o,[3]);
    H.face([[33.65,45.3,7.2],[33.65,65.4,7.2],[29.85,65.4,11.6],[29.85,45.3,11.6]],dark);H.face([[26.05,65.4,7.2],[26.05,45.3,7.2],[29.85,45.3,11.6],[29.85,65.4,11.6]],dark);H.face([[...r[3],7.4],[...r[2],7.4],[29.85,65,11.6]].reverse(),brick);
    const w=wider(q,.35),a=m(w[0],w[3]),b=m(w[1],w[2]);H.face([[...w[0],7],[...w[1],7],[...b,11.8],[...a,11.8]],brown);H.face([[...w[2],7],[...w[3],7],[...a,11.8],[...b,11.8]],brown);H.face([[...q[1],7.2],[...q[2],7.2],[...m(q[1],q[2]),11.7]],brick);H.face([[...q[3],7.2],[...q[0],7.2],[...m(q[0],q[3]),11.7]],brick);H.walls([[23.6,65],[26.4,65]],0,7.2,{...o,plain:true},[1]);H.box(21.6,26.4,50.6,65,0,4.6,{col:'#8d8c86'});}
  }});}
 // ---- Allhelgonakyrkan: red brick with pointed windows, and in the west a tower with a very high and slender spire of green copper. (u from north to south, v from west to east)
 {const S=frame(25.65,508.1,-3.1135),brick={col:'#8f4033',as:'brick'},pale={col:'#c9b59a'},copper={col:'#86b9a2'},green={col:'#7fc0a4',as:'roof',roof:4},roof={col:'#6d7f86',as:'roof',roof:3},grey={col:'#8b9694'},C=[0,4.85],tip=70.5;
  S.block(-5.3,5.3,0,9.7,38);S.solid(round(0,4.85,4.4,8),38,32.5,'tent',C);for(const a of [-1,1])for(const v of [.4,9.3])S.solid(round(a*4.9,v,.8,8),40.6,5,'tent');
  for(const [D,w] of sides(S,-5.3,5.3,0,9.7)){D.block(1.4,w-1.4,-.15,2.6,38,7,'ridge-v');for(const u of [.55,w-.55])D.block(u-.65,u+.65,-.45,0,26.5);}S.block(-2.7,2.7,-.95,0,5.6,3.8,'ridge-v'); // the gables under the spire, the buttresses and the porch
  for(const q of [-1,1])for(const [e,a,b,d,y,z] of [[14.7,3.2,10,1,7.5,13.5],[16.3,40.4,48.8,1.1,6.5,11.5]])for(const v of [a+.5,b-.5]){const c=q*(e+d/2),f=q*(e+d/4);S.block(c-d/2,c+d/2,v-.5,v+.5,y);S.block(f-d/4,f+d/4,v-.5,v+.5,z);}
  S.block(-14.7,14.7,3.2,10,17,6.3,'ridge-u');S.block(-12.4,12.4,10,49,15.6);S.block(-12.5,12.5,10,49.1,15.6,10.3,'ridge-v');S.block(-5.6,5.6,10,49.3,22.5,3.3,'ridge-v');
  for(const q of [-1,1])for(let k=1;k<5;k++)S.solid(box4(q*12.4-.6,q*12.4+.6,10.4+6*k-.55,10.4+6*k+.55),17,2.5,'tent');for(const q of [-1,1])for(let k=1;k<5;k++)S.block(q*13.15-.75,q*13.15+.75,9.9+6*k,10.9+6*k,8.5);for(let k=1;k<9;k++){const a=k/9*Math.PI;S.solid(round(11.8*Math.cos(a),49+11.8*Math.sin(a),.65,4),11.6,2,'tent');}
  for(const q of [-1,1])S.block(q<0?-16.3:12.4,q<0?-12.4:16.3,40.4,48.8,12.7,7.3,'ridge-u');S.solid(round(0,48.9,11.7,16),10);S.solid(round(0,49,10.2,16),10.7);S.solid(round(0,49,8.5,16),11.4);S.solid(round(0,49,5.3,14),17.1,4.5,'tent');
  lundMarks.push({name:'Allhelgonakyrkan',instead:[1620,1621,1622,1623,1624,1625,1626,1627],build(kit){const H=S.draw(kit),PI=Math.PI;
   const lancet=(D,u,w,y,h)=>D.pane(u,w,y,h,'point',.2,pale,6);
   // a buttress: two steps, with a slope on each
   const butt=(D,u,w,d,y1,y2)=>{D.box(u-w/2,u+w/2,-d,0,0,y1,brick,'bt');D.face([[u-w/2,-d,y1],[u+w/2,-d,y1],[u+w/2,-d*.5,y1+1],[u-w/2,-d*.5,y1+1]],grey);D.box(u-w/2,u+w/2,-d*.5,0,y1,y2,brick,'bt');D.face([[u-w/2,-d*.5,y2],[u+w/2,-d*.5,y2],[u+w/2,0,y2+1],[u-w/2,0,y2+1]],grey);};
   // the tower
   {const a=5.3,b=9.7,r=box4(-a,a,0,b);H.round(r,0,38,brick);H.ledge(r,.2,0,1.3,{col:'#8d877c',as:'stone'});for(const y of [12.5,24.5,36.9])H.ledge(r,.16,y,y+.35,pale);
    for(const [D,w] of sides(H,-a,a,0,b)){for(const u of [.55,w-.55])D.box(u-.65,u+.65,-.45,0,0,26,brick,'bt');for(const u of [.55,w-.55])D.face([[u-.65,-.45,26],[u+.65,-.45,26],[u+.65,0,27.2],[u-.65,0,27.2]],grey);
     for(const s of [-1,1])lancet(D,w/2+s*1.55,1.7,26.6,8.6);for(const s of [-1,0,1])lancet(D,w/2+s*2,1.1,15.2,6.6); // the bells' openings, and those below
     // over each side a pointed gable, from which the spire grows
     const g=[[1.4,38],[w/2,44.6],[w-1.4,38]];D.face([[g[0][0],0,38],[g[2][0],0,38],[w/2,0,44.6]],brick);for(const k of [0,1]){const [p,q]=[g[k],g[k+1]];D.face([[p[0],-.15,p[1]],[q[0],-.15,q[1]],[q[0],-.15,q[1]+.45],[p[0],-.15,p[1]+.45]],copper);D.face([[p[0],-.15,p[1]+.45],[q[0],-.15,q[1]+.45],[q[0],k?1.2:4,q[1]+.45],[p[0],k?4:1.2,p[1]+.45]],green);}
     lancet(D,w/2,1.5,38.7,3.6);}
    {const D=H.on(-a,0,0),m=a;D.box(m-2.6,m+2.6,-.9,0,0,5.6,brick,'bt');profile(D.on(0,-.9,0),[[m-2.7,5.6],[m,9.4],[m+2.7,5.6]],5.6,.9,brick,copper,{back:false,ends:false});const Q=D.on(0,-.9,0);Q.pane(m,2.7,.3,4.9,'point',.35,pale,8);lancet(D,m,3.2,9.9,4.8);D.face([[m-1.2,-.99,.3],[m+1.2,-.99,.3],[m+1.2,-.99,3],[m-1.2,-.99,3]],{col:'#4a3324'});}
    // the spire: from a square into eight sides
    const E8=(r,t=.5)=>round(...C,r,8,t);H.top(r,38.02,grey);H.lean(E8(4.75),38,E8(3.1),45.5,green);H.lean(E8(3.1),45.5,E8(.22),tip-1,green);H.tip(E8(.22),tip-1,C,tip,green);H.ledge(E8(3.12),.12,45.4,45.7,copper);H.ledge(E8(1.72),.1,56.8,57,copper);
    for(const s of [-1,1])for(const v of [.4,9.3]){const o=[s*4.9,v];H.round(round(...o,.75,8),37,40.6,brick);H.ledge(round(...o,.75,8),.12,40.3,40.6,pale);H.tip(round(...o,.85,8),40.6,o,45.6,green);} // the four small pinnacles
    for(let k=0;k<4;k++){const c=k*PI/2,D=H.on(C[0]+2.62*Math.cos(c),C[1]+2.62*Math.sin(c),-PI/2-c);D.box(-.45,.45,-.3,1.2,46.6,48,copper,'bt');D.face([[-.5,-.34,48],[0,-.34,49.4],[0,1.8,49.4],[-.5,1.4,48]].reverse(),green);D.face([[.5,-.34,48],[0,-.34,49.4],[0,1.8,49.4],[.5,1.4,48]],green);D.face([[-.45,-.3,48],[.45,-.3,48],[0,-.3,49.3]],copper);D.face([[-.25,-.35,46.8],[.25,-.35,46.8],[.25,-.35,47.9],[-.25,-.35,47.9]],{as:'glass'});} // hatches
    const gold={col:'#d8b65a'};H.box(-.09,.09,C[1]-.09,C[1]+.09,tip-.2,tip+2.1,gold);H.box(-.65,-.09,C[1]-.08,C[1]+.08,tip+1.2,tip+1.38,gold,'ru');H.box(.09,.65,C[1]-.08,C[1]+.08,tip+1.2,tip+1.38,gold,'lu');H.lean(round(...C,.12,6),tip-.55,round(...C,.34,6),tip-.25,gold);H.lean(round(...C,.34,6),tip-.25,round(...C,.1,6),tip+.05,gold);}
   // the cross house beside the tower, with a gable at each end
   for(const q of [-1,1]){const u0=q<0?-14.7:5.3,u1=q<0?-5.3:14.7,[F,G,B,A]=sides(H,u0,u1,3.2,10);H.round(box4(u0,u1,3.2,10),0,17,brick,[q<0?1:3]);const [D,w]=q<0?A:G;steps(D,0,w,17,6.6,5,brick,copper);lancet(D,w/2,2.2,6.5,8.5);D.pane(w/2,1.6,17.6,1.6,'round',.2,pale,8);butt(D,.5,1,1,7,13);butt(D,w-.5,1,1,7,13);lancet(F[0],q<0?4:5.4,1.8,5.5,8);H.ledge(box4(u0,u1,3.2,10),.2,0,1.2,{col:'#8d877c',as:'stone'},[q<0?1:3]);
    const a=q<0?u0+.6:u0,b=q<0?u1:u1-.6;H.saddle(a,b,3.2,10,17,6.3,roof,{out:.3,past:0,edge:copper});}
   // nave and aisles
   {const [,R,,L]=sides(H,-12.4,12.4,10,49);for(const [D,w] of [R,L]){D.face([[0,0,0],[w,0,0],[w,0,15.6],[0,0,15.6]],brick);D.box(0,w,-.2,0,0,1.2,{col:'#8d877c',as:'stone'},'brl');const free=30;
      const g=D===R[0]?0:w-free-.4;row(D,g+.4,g+free+.4,5,(D,u)=>{for(const s of [-1,0,1])lancet(D,u+s*1.28,.8,4.4,s?6.8:7.8);D.pane(u,1.2,12.8,1.2,'round',.18,pale,8);});for(let k=0;k<=5;k++){const u=g+.4+free*k/5;if(k===(D===R[0]?0:5)||k===(D===R[0]?5:0))continue;butt(D,u,1,1.5,8,13.4);D.box(u-.5,u+.5,-.55,.45,14,17,brick,'tb');D.tip(box4(u-.6,u+.6,-.65,.55),17,[u,-.05],19.6,copper);}D.box(0,w,-.3,0,15.1,15.6,pale,'brl');}
    for(const s of [-1,1]){const f=(P,o)=>H.face(s>0?P:P.map(([u,v,y])=>[-u,v,y]).reverse(),o);f([[12.75,10,15.45],[12.75,49.2,15.45],[5.35,49.2,21.6],[5.35,10,21.6]],roof);f([[5.35,10,21.4],[5.35,49.2,21.4],[5.35,49.2,22.6],[5.35,10,22.6]],copper);f([[5.65,10,22.5],[5.65,49.4,22.5],[0,49.4,25.8],[0,10,25.8]],roof);
     for(let v=11;v<49;v+=1.1){f([[5.3,v,22.7],[5.3,v+.55,22.7],[5.3,v+.27,23.25]],copper);H.face([[0,v,25.7],[0,v+.55,25.7],[0,v+.27,26.4]].map(([u,a,y])=>[s*.02,s>0?a:2*v+.55-a,y]),copper);}
     for(const v of [19,29,39]){f([[3.4,v-.5,23.95],[3.4,v+.5,23.95],[3.4,v,24.9]],{col:'#3c4648'});f([[3.4,v-.6,23.9],[3.4,v,25],[2,v,25]].reverse(),copper);f([[3.4,v+.6,23.9],[3.4,v,25],[2,v,25]],copper);}} // small dormers, and the crest along the ridge
    const D=H.on(12.4,49,PI);D.face([[0,0,0],[24.8,0,0],[24.8,0,15.6],[0,0,15.6]],brick);D.face([[0,0,15.6],[24.8,0,15.6],[17.75,0,21.6],[7.05,0,21.6]],brick);D.face([[7.05,-.02,21.6],[17.75,-.02,21.6],[17.75,-.02,22.6],[12.4,-.02,25.8],[7.05,-.02,22.6]],brick);}
   // the transepts with their stepped gables
   for(const q of [-1,1]){const u0=q<0?-16.3:12.4,u1=q<0?-12.4:16.3,r=box4(u0,u1,40.4,48.8);H.round(r,0,12.7,brick,[q<0?1:3]);H.ledge(r,.25,0,1.2,{col:'#8d877c',as:'stone'},[q<0?1:3]);const S4=sides(H,u0,u1,40.4,48.8),[D,w]=q<0?S4[3]:S4[1];steps(D,0,w,12.7,7.5,6,brick,copper);for(const s of [-1,0,1])lancet(D,w/2+s*1.6,1.15,5.2,s?6.2:7.6);D.pane(w/2,1.9,14.4,1.9,'round',.24,pale,8);butt(D,.55,1.1,1.1,6,11);butt(D,w-.55,1.1,1.1,6,11);D.pane(w/2,1.9,.3,3.4,'point',.3,pale,6);
    H.saddle(q<0?u0+.6:u0-5,q<0?u1+5:u1-.6,40.4,48.8,12.7,7.3,roof,{out:.3,past:0,edge:copper});}
   // the choir: an ambulatory in a half circle, and over it the high apse
   {const half=(r,n)=>{const l=[];for(let k=0;k<=n;k++){const a=k/n*PI;l.push([r*Math.cos(a),49+r*Math.sin(a)]);}return l;},A=half(11.7,9),B=half(5.3,9),arcs=(P,y0,y1,o)=>{for(let k=1;k<P.length;k++)H.face([[...P[k-1],y0],[...P[k],y0],[...P[k],y1],[...P[k-1],y1]],o);};
    arcs(A,0,10,brick);arcs(half(11.95,9),9.6,10,pale);arcs(half(11.9,9),0,1.2,{col:'#8d877c',as:'stone'});arcs(B,11,17.1,brick);arcs(half(5.5,9),16.6,17.1,pale);const O=half(12.1,9),P=half(5.7,9);
    for(let k=1;k<=9;k++){H.face([[...O[k-1],9.95],[...O[k],9.95],[...B[k],12.2],[...B[k-1],12.2]],roof);H.face([[...P[k-1],17.05],[...P[k],17.05],[0,49,21.6]],roof);
     const m=(k-.5)/9*PI,D=H.on(11.7*Math.cos(PI/18)*Math.cos(m),49+11.7*Math.cos(PI/18)*Math.sin(m),-PI/2-m),E=H.on(5.3*Math.cos(PI/18)*Math.cos(m),49+5.3*Math.cos(PI/18)*Math.sin(m),-PI/2-m);for(const s of [-.65,.65])lancet(D,s,.9,3.4,4.8);lancet(E,0,.95,12.7,3.4);
     if(k<9){const a=k/9*PI,G=H.on(11.7*Math.cos(a),49+11.7*Math.sin(a),-PI/2-a);G.box(-.45,.45,-1,.3,0,8.4,brick,'bt');G.face([[-.45,-1,8.4],[.45,-1,8.4],[.45,-.3,9.6],[-.45,-.3,9.6]],grey);G.box(-.4,.4,-.45,.4,8.4,11.6,brick,'bt');G.tip(box4(-.5,.5,-.55,.5),11.6,[0,0],13.8,copper);}}}
  }});}
 // ---- The university library up on Helgonabacken: brick under ivy, with three stepped gables in its long front, and the stacks for the books behind. (u along the front in the south-west, v uphill)
 {const S=frame(218.2,435,2.1394),brick={col:'#94483a',as:'brick'},pale={col:'#d9d0bd'},stone={col:'#a99c86',as:'stone'},copper={col:'#93c9b2'},dark={col:'#53686e',as:'roof',roof:2},green={col:'#88c2aa',as:'roof',roof:4},grey={col:'#4e585c'};
  const wings=[[0,8.2,0,20.6,10.6,6.4,5],[21.6,34.9,-.2,18.8,11,8.4,6],[47.7,55.9,0,20.6,10.6,6.4,5]]; // u, u, v, v, eaves, rise and steps
  for(const [a,b,c,d,y,h] of wings){S.block(a,b,c+.5,d,y,h,'ridge-v');S.solid([[b,c],[b,c+.6],[a,c+.6],[a,c]],y+.8,h+.6,'ridge');}for(const [a,b] of [[8.2,21.6],[34.9,47.7]])S.block(a,b,3,15.4,10.4,5.6,'ridge-u');S.block(25.9,30.6,-.9,-.2,5.2);S.block(33,34.4,21,22.4,19.8);
  S.block(8.6,48.4,15.4,45,12);S.block(15.5,43,19,28.2,14.5,3.6,'ridge-u');S.block(20,36,30,38.5,15,1.6,'ridge-u');S.block(.2,8.6,20.6,45,7.5);S.block(48.4,55.6,20.6,45,7.5);S.block(8.6,55.8,45,52.7,14.6,2.4,'ridge-u');S.block(-.2,8.6,45,52.6,12.5);S.block(21,24.6,52.7,58.4,8);
  lundMarks.push({name:'Universitetsbiblioteket',instead:[1647],build(kit){const H=S.draw(kit);
   // two rows of high windows with white bars, narrow ones side by side
   const high=(D0,u,n=2)=>{const D=D0.on(0,-.06,0);for(let k=0;k<n;k++){const a=u+(k-(n-1)/2)*1.12;D.pane(a,.86,1.5,2.1,'flat',.12,pale);D.pane(a,.86,5,4,'flat',.12,pale);}const w=n*1.12-.26;for(const y of [6.3,7.7])D.face([[u-w/2,-.14,y-.05],[u+w/2,-.14,y-.05],[u+w/2,-.14,y+.05],[u-w/2,-.14,y+.05]],pale);};
   // Ivy: a carpet of leaves close to the wall with a ragged edge at the top, in patches of slightly different green. The windows stand out a little more, so that they come through it.
   let seed=1;const R=()=>hash(seed++,17,5),leaf=['#4a6b2f','#40602c','#557638','#5c7034','#3a562a'];
   const ivy=(D,a,b,low,up)=>{const n=Math.round((b-a)/1.15),rows=6,at=[];for(let i=0;i<=n;i++){const h=low+(up-low)*(.5+.32*Math.sin(i*1.7+seed)+.18*R()*2-.18),l=[];for(let j=0;j<=rows;j++)l.push([a+(b-a)*i/n+(i%n?(R()-.5)*.6:0),-.045,Math.max(0,h*(j/rows+(j&&j<rows?(R()-.5)*.1:0)))]);at.push(l);}
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const q=[at[i][j],at[i+1][j],at[i+1][j+1],at[i][j+1]],o={col:leaf[Math.floor(R()*5)]};if(j===rows-1){const m=[(q[2][0]+q[3][0])/2,-.045,Math.max(q[2][2],q[3][2])+.2+.7*R()];H_(D,[q[0],q[1],q[2],m,q[3]],o);}else if(R()>.05)H_(D,q,o);}},H_=(D,q,o)=>{D.face([q[0],q[1],q[2]],o);D.face(q.length>4?[q[0],q[2],q[3]]:[q[0],q[2],q[3]],o);if(q[4])D.face([q[0],q[3],q[4]],o);};
   for(const [i,[a,b,c,d,y,h,n]] of wings.entries()){const S4=sides(H,a,b,c,d),[D,w]=S4[0],m=w/2;H.round(box4(a,b,c,d),0,y,brick);H.ledge(box4(a,b,c,d),.14,0,1,stone,i===1?[1,2,3]:[2]);
    steps(D,0,w,y,h,n,brick,copper);const O=D.on(0,-.06,0);H.on(b,c,-Math.PI/2).saddle(.55,d-c-.05,0,b-a,y,h,dark,{out:.3,past:0,edge:copper});
    if(i===1){for(const u of [2.2,w-2.2])high(D,u,2);for(const s of [-1,0,1])O.pane(m+s*1.5,1.1,6,3.4,'round',.2,pale);D.box(m-2.2,m+2.2,-.7,0,0,4.6,stone,'b');profile(D.on(0,-.7,0),[[m-2.4,4.6],[m,5.7],[m+2.4,4.6]],4.6,.6,stone,copper,{back:false});D.on(0,-.7,0).pane(m,1.9,.3,3.5,'round',.35,pale,8);for(const [q,z,g] of [[0,12,3.2],[-1.9,12,2.4],[1.9,12,2.4],[0,16.2,1.6]])D.pane(m+q,1.1,z,g,'round',.18,pale);for(let k=0;k<3;k++)D.box(m-2.6-.35*(2-k),m+2.6+.35*(2-k),-3+k*.6,-.7,k*.2,k*.2+.2,stone,'b');ivy(D,0,w/2-2.3,6,11.5);ivy(D,w/2+2.3,w,5,11.5);}
    else{high(D,m,3);for(const [q,z,g] of [[-1,11,2.2],[1,11,2.2],[0,14,1.4]])D.pane(m+q,1,z,g,'round',.16,pale);ivy(D,0,w,6.5,12);const [E,l]=i?S4[1]:S4[3];for(const u of [3,7,11,15,18.6].map(u=>i?u:l-u))high(E,u,2);ivy(E,0,l,4,10.2);}
    const back=S4[2][0];back.face([[0,0,y],[w,0,y],[m,0,y+h]],brick);}
   for(const [a,b] of [[8.2,21.6],[34.9,47.7]]){const D=H.on(a,3,0),w=b-a;D.face([[0,0,0],[w,0,0],[w,0,10.4],[0,0,10.4]],brick);D.box(0,w,-.14,0,0,1,stone,'brl');for(const k of [0,1,2])high(D,w*(k+.5)/3,3);ivy(D,0,w,5,9.4);D.box(0,w,-.2,0,9.75,10.05,pale,'brlu');
    H.saddle(a,b,3,15.4,10.4,5.6,dark,{out:.35,past:0,edge:copper});for(const k of [0,1,2,3]){const u=a+1.7+k*3,y=v=>10.4+5.6*(v-3)/6.2+.09;H.face([[u,4.3,y(4.3)],[u+1.6,4.3,y(4.3)],[u+1.6,5.5,y(5.5)],[u,5.5,y(5.5)]],{as:'glass'});}}
   // the middle: copper roofs round the raised reading room
   H.round(box4(8.6,48.4,15.4,45),0,12,brick);H.ledge(box4(8.6,48.4,15.4,45),.3,11.6,12,copper);H.top(box4(8.6,48.4,15.4,45),12.02,{col:'#9ccdb8',as:'roof',roof:4});H.round(box4(15.5,43,19,28.2),12,14.5,brick);for(const k of [1,3]){const [D,w]=sides(H,15.5,43,19,28.2)[k];D.face([[0,0,14.5],[w,0,14.5],[w/2,0,18.1]],brick);}H.saddle(15.5,43,19,28.2,14.5,3.6,{col:'#77908e',as:'roof',roof:3},{out:.3,past:.1,edge:copper});
   H.round(box4(20,36,30,38.5),12,15,copper);for(const k of [1,3]){const [D,w]=sides(H,20,36,30,38.5)[k];D.face([[0,0,15],[w,0,15],[w/2,0,16.6]],copper);}H.saddle(20,36,30,38.5,15,1.6,{col:'#7d8f92',as:'roof',roof:3},{out:.25,past:.1,edge:copper});H.box(33,34.4,21,22.4,15.5,19.6,brick);H.box(32.85,34.55,20.85,22.55,19.6,19.85,copper);
   // the stacks at the back and the low parts at the sides, with ordinary windows
   const o={paint:'#94483a',kind:1,roof:2,share:.21},ring=(a,b,c,d,y,skip=[],q={})=>H.walls(box4(a,b,c,d),0,y,{...o,...q},skip);ring(8.6,55.8,45,52.7,14.6);for(const k of [1,3]){const [D,w]=sides(H,8.6,55.8,45,52.7)[k];D.face([[0,0,14.6],[w,0,14.6],[w/2,0,17]],brick);}H.saddle(8.6,55.8,45,52.7,14.6,2.4,dark,{out:.35,past:.2});
   ring(-.2,8.6,45,52.6,12.5,[1]);H.top(box4(-.2,8.6,45,52.6),12.5,grey);H.ledge(box4(-.2,8.6,45,52.6),.12,12.2,12.5,copper);ring(.2,8.6,20.6,45,7.5,[0,1,2]);H.top(box4(.2,8.6,20.6,45),7.5,grey);ring(48.4,55.6,20.6,45,7.5,[0,2,3]);H.top(box4(48.4,55.6,20.6,45),7.5,grey);ring(21,24.6,52.7,58.4,8,[0],{plain:true});H.top(box4(21,24.6,52.7,58.4),8,grey);
  }});}
 // ---- Grand Hotel: pale stone and plaster under a high dark roof, with a round tower at each end of its front to the park by the station, and a gable between two slender turrets in the middle. (u from north to south)
 {const S=frame(-278.8,-103,-2.846),plaster={col:'#e6dcc6',as:'plaster'},pale={col:'#efe8d6'},stone={col:'#b9ab91',as:'stone'},copper={col:'#8fc4b0'},roof={col:'#4a5a62',as:'roof',roof:2},lead={col:'#4b555a'},E=13.6,C=[[-1.4,3.9],[46.2,3.4]];
  const N=[[-4.6,6],[7.5,6],[4.9,31.3],[-9.3,28.5]],Z=[[31,9],[49.6,6],[51.4,18.1],[31,20.6]],cap=[[4.35,15],[4.1,16.4],[3.3,18.3],[2.1,19.8],[1,20.8],[.55,21.5],[.55,22.5],[.75,22.6]];
  const deep=(r,y,h,d)=>{S.solid(r,y+.15);for(let k=0;k<4;k++)S.solid(wider(r,-d*(k+.45)/4),y+h*(k+1)/4);}; // a steep roof with a flat top, in steps
  for(const r of [box4(-1,45,-.3,14),N,Z])deep(r,E,4.15,2.6);for(const c of C){S.solid(round(...c,3.9,14),15);for(const [r,y] of [[4.1,16.2],[3.4,17.8],[2.3,19.3]])S.solid(round(...c,r,12),y);S.solid(round(...c,1.5,8),20,5.6,'tent');}
  S.block(15.4,28.9,-1.1,2,E);S.solid([[27.4,-1.1],[27.4,0],[16.9,0],[16.9,-1.1]],E,7,'ridge');for(const u of [15.4,28.9])S.solid(round(u,-1,1.05,8),18.2,4,'tent');S.block(18.6,25.7,2.6,9.8,18.4);S.block(19.4,24.9,3.4,9,20.4);
  S.solid([[11.9,14],[31,14],[31,20.6],[11.9,24]],9.6);S.solid([[12,24],[22.9,22.3],[23.5,38.5],[12.5,38.8]],8.4);
  lundMarks.push({name:'Grand Hotel',instead:[508],build(kit){const H=S.draw(kit),o={paint:'#e6dcc6',kind:0,roof:2,share:.37,floors:E};
   const mansard=(r,skip,up)=>{const E=13.6+up,a=wider(r,.35),b=wider(r,-2.6),t=wider(r,-2.6);H.ledge(r,.5,E-.45,E,pale,skip);H.lean(a,E,b,E+4.1,roof,skip);H.ledge(b,.12,E+4,E+4.2,lead,skip);H.top(t,E+4.18,{col:'#59666c'});};
   const dormer=(D,u,w=1.5)=>{const y=E+.5,v=.45;D.box(u-w/2,u+w/2,v,v+2.4,y,y+2,pale,'bt');D.on(0,v,0).pane(u,w-.5,y+.3,1.5,'flat',0,pale);D.face([[u-w/2-.15,v-.1,y+2],[u+w/2+.15,v-.1,y+2],[u,v-.1,y+2.9]],pale);D.face([[u+w/2+.15,v-.1,y+2],[u+w/2+.15,v+2.6,y+2],[u,v+2.6,y+2.9],[u,v-.1,y+2.9]],roof);D.face([[u-w/2-.15,v+2.6,y+2],[u-w/2-.15,v-.1,y+2],[u,v-.1,y+2.9],[u,v+2.6,y+2.9]],roof);};
   // the front in three parts, and the wings along the two streets
   H.wall(-1.2,-.3,15.4,-.3,0,E,{...o,shop:true});H.wall(28.9,-.3,45.2,-.3,0,E,{...o,shop:true});H.wall(-1.2,.6,-1.2,-.3,0,E,{...o,plain:true});H.wall(45,14,0,14,8,E,{...o,plain:true});mansard(box4(-1,45,-.3,14),[],0);{const D=H.on(0,-.3,0);for(const u of [4.6,7.9,11.2,32.8,36.1,39.4])dormer(D,u);D.box(-1,15.3,-.18,0,0,.9,stone,'brl');D.box(29,45,-.18,0,0,.9,stone,'brl');
    for(const [a,b] of [[4,14.2],[30.2,41]])D.face([[a,-2.6,2.7],[b,-2.6,2.7],[b,-.04,3.7],[a,-.04,3.7]],{col:'#a8443c'}),D.face([[a,-2.6,2.35],[b,-2.6,2.35],[b,-2.6,2.7],[a,-2.6,2.7]],{col:'#b85a50'}),D.face([[a,-.04,3.65],[b,-.04,3.65],[b,-2.6,2.65],[a,-2.6,2.65]],{col:'#6b2c28'});} // red awnings
   H.walls(N,0,E,{...o,shop:true},[0,1]);H.wall(...N[1],...N[2],6,E,{...o,plain:true});mansard(N,[0],.12);H.walls(Z,0,E,{...o,shop:true},[0,3]);H.wall(...Z[3],...Z[0],6,E,{...o,plain:true});mansard(Z,[3],.12);
   {const a=N[3],b=N[0],D=H.on(...a,-Math.atan2(b[1]-a[1],b[0]-a[0])),w=Math.hypot(b[0]-a[0],b[1]-a[1]);row(D,1,w-3,6,(D,u)=>dormer(D,u));}{const a=Z[1],b=Z[2],D=H.on(...a,-Math.atan2(b[1]-a[1],b[0]-a[0]));row(D,2.6,11.5,3,(D,u)=>dormer(D,u));}
   // the middle, with its gable and its two turrets with green caps
   {const r=box4(15.4,28.9,-1.1,2);H.wall(15.4,-1.1,28.9,-1.1,0,4,{...o,paint:'#cdbfa4',plain:true});H.wall(15.4,-1.1,28.9,-1.1,4,E,{...o,plain:true});H.wall(28.9,-1.1,28.9,-.3,0,E,{...o,plain:true});H.wall(15.4,-.3,15.4,-1.1,0,E,{...o,plain:true});const D=H.on(15.4,-1.1,0),w=13.5,m=w/2;
    D.box(1,w-1,-.2,0,3.9,4.3,pale,'brlu');D.box(1,w-1,-.4,0,E-.4,E,pale,'brlu');for(const u of [-3.6,0,3.6]){D.pane(m+u,u?1.7:2.2,u?.9:.3,u?2.4:3.1,'round',.25,stone,6);D.pane(m+u,1.5,5,3,'round',.22,stone,6);D.pane(m+u,1.4,9.3,2.6,'flat',.2,stone);}D.box(m-5,m+5,-.95,0,4.3,4.5,pale,'bu');D.box(m-5,m+5,-.95,-.85,4.5,5.3,{col:'#3c4144'},'');
    const G=[[m-5.2,E],[m-5.2,E+1.8],[m-4,E+2.2],[m-3.6,E+3.6],[m-2.4,E+4],[m-2,E+5.4],[m-1,E+5.8],[m-.75,E+7],[m+.75,E+7]],P=[...G.slice(1),...G.slice(1,-1).reverse().map(([u,y])=>[2*m-u,y])];P[P.length-1]=[m+5.2,E+1.8];profile(D,P.filter((q,k)=>!k||q[0]>P[k-1][0]+.01),E,.6,plaster,pale);D.pane(m,1.3,E+3.4,1.9,'round',.22,stone,6);for(const s of [-1,1])D.pane(m+s*2.3,1.1,E+.7,1.9,'flat',.2,stone);
    D.face([[m-5,.5,E],[m,.5,E+5.4],[m,4.4,E+5.4],[m-5,1,E]].map(q=>q).reverse(),roof);D.face([[m+5,.5,E],[m,.5,E+5.4],[m,4.4,E+5.4],[m+5,1,E]],roof);
    for(const u of [15.4,28.9]){const c=[u,-1],a=round(...c,1.05,10);H.lean(round(...c,.3,10),4.2,a,5.6,pale);H.round(a,5.6,17.6,plaster);for(const y of [9,13.4,17.3])H.ledge(a,.1,y,y+.3,pale);let q=wider(a,.2),y=17.6;for(const [f,z] of [[1.28,18.3],[1.15,19],[.62,19.8],[.24,20.4],[.2,21]]){const n=round(...c,f,10);H.lean(q,y,n,z,copper);q=n;y=z;}H.tip(q,y,c,23,copper);for(const z of [10.2,14.6])for(const e of [-1.2,-1.9]){H.on(c[0]+1.01*Math.cos(e),c[1]+1.01*Math.sin(e),-Math.PI/2-e).pane(0,.36,z,1.8,'flat',0,pale);}}
    const b=box4(18,26.3,2,10.4);H.lean(b,15,wider(b,-1.6),20.4,roof);H.top(wider(b,-1.6),20.4,{col:'#7b868a'});H.ledge(wider(b,-1.6),.12,20.25,20.5,lead);}
   // the round towers at the ends
   C.forEach((c,i)=>{const a=round(...c,3.9,20);H.round(a,0,4,stone);H.round(a,4,15,plaster);H.ledge(a,.16,3.9,4.3,pale);H.ledge(a,.14,8.9,9.1,pale);H.ledge(a,.4,14.4,15,pale);let q=round(...c,4.3,20),y=15;for(const [r,z] of cap.slice(1)){const n=round(...c,r,20);H.lean(q,y,n,z,roof);q=n;y=z;}H.tip(q,y,c,26,roof);
    for(let k=0;k<6;k++){const e=(i?-2.75:-4.35)+k*.52,D=H.on(c[0]+3.86*Math.cos(e),c[1]+3.86*Math.sin(e),-Math.PI/2-e);D.pane(0,1.35,.8,2.6,'round',.18,pale);for(const [z,h] of [[5,2.6],[9.8,2.6]])D.pane(0,1.15,z,h,'flat',.18,pale);if(k%2){const F=D.on(0,.35,0);F.box(-.55,.55,-.15,1.3,15.9,17.3,pale,'bt');F.on(0,-.15,0).pane(0,.7,16.1,1,'round',0,pale);F.face([[.65,-.25,17.3],[.65,1.4,17.3],[0,1.4,18.1],[0,-.25,18.1]],roof);F.face([[-.65,1.4,17.3],[-.65,-.25,17.3],[0,-.25,18.1],[0,1.4,18.1]],roof);F.face([[-.65,-.25,17.3],[.65,-.25,17.3],[0,-.25,18.1]],pale);}}});
   // the kitchens in the yard
   const k1=[[11.9,14],[31,14],[31,20.6],[11.9,24]],k2=[[12,24],[22.9,22.3],[23.5,38.5],[12.5,38.8]];H.walls(k1,0,9.6,{...o,paint:'#cfc6b2',plain:true},[0]);H.top(k1,9.6,{col:'#7a8083'});H.walls(k2,0,8.4,{...o,paint:'#cfc6b2'},[0]);H.top(k2,8.4,{col:'#8b9091'});for(const [u,v] of [[15,17],[19,18.5],[24,17],[15,28],[19,33]])H.box(u,u+2.2,v,v+1.6,u<20&&v>24?8.4:9.6,u<20&&v>24?9.9:11.2,{col:'#9aa0a2'});
  }});}
 // ---- Saluhallen: the market hall of brick with its ring of red tiles, three rows of skylights over the middle and two little copper cupolas; in the west the low new part with its glass roof. (u east, v north)
 {const S=frame(0,0,Math.PI/2),brick={col:'#99503c',as:'brick'},pale={col:'#d8cdb6'},stone={col:'#a79b86',as:'stone'},copper={col:'#8cc7ae'},tiles={col:'#b8694c',as:'roof',roof:5},sheet={col:'#a9b6b8',as:'roof',roof:3},grey={col:'#545d61'};
  const M=[[65.6,-389.4],[91.3,-387.9],[89.2,-351.2],[63,-352.9]],I=[[69.4,-384.6],[85,-383.9],[84,-356.6],[68.2,-357.4]],W=[[29.7,-385.9],[46.9,-388.1],[65.6,-388.9],[63,-353.1],[38.6,-354]],E=6.6,T=10.6,V=[-383.6,-374.8,-366,-357.2],cups=[[86.1,-361.5],[86.7,-379.3]];
  S.solid(M,E);for(let k=0;k<4;k++)S.solid(M.map((q,j)=>[mix(q[0],I[j][0],(k+.35)/4),mix(q[1],I[j][1],(k+.35)/4)]),E+(T-E)*(k+1)/4);for(let k=0;k<3;k++)for(const [a,b,y] of [[1.2,.3,.8],[3.4,.9,1.6],[5.5,1.3,2.4]])S.block(68.8,84.2,V[k]+a,V[k+1]-b,T+y);
  S.solid(W,5.4);for(const [a,b,c,d,y] of [[47,65.6,-388.6,-387,6],[47,65.6,-387,-385.2,7.2],[51.3,63.2,-355,-353.4,6],[51.3,63.2,-356.8,-355,7.2],[46.5,52,-377,-364.5,6.9],[45.5,50.8,-364,-361.5,6.9]])S.block(a,b,c,d,y);S.block(53.5,65,-382,-367,6);S.block(39.8,42.4,-381,-371.5,7.6);S.block(43.6,46.2,-381,-371.5,7.6);for(const c of cups)S.solid(round(...c,1.1,8),12.4,2.2,'tent');for(const k of [0,1,2]){const [D,w]=edge(S,M,k),m=w/2;D.block(m-3,m+3,-.55,.25,E+.4);D.block(m-2.2,m+2.2,-.55,.25,E+2.2);D.block(m-1.2,m+1.2,-.55,.25,E+3.4);}
  lundMarks.push({name:'Saluhallen',instead:[884],build(kit){const H=S.draw(kit);
   for(const k of [0,1,2]){const [D,w]=edge(H,M,k),n=k===1?7:5,gate=n>>1,bay=(w-1.6)/n;D.pierced(0,w,0,E,Array.from({length:n},(_,j)=>({u:.8+bay*(j+.5),w:j===gate?3:2.6,y:j===gate?.05:1.1,h:j===gate?4.6:4.2,arch:'round',glass:j===gate?{col:'#4b3326'}:undefined})),brick,{deep:.35,rim:.24,frame:pale,n:8});
    for(let j=0;j<n;j++)if(j!==gate){const u=.8+bay*(j+.5);for(const s of [-.45,.45])D.face([[u+s-.05,.25,1.1],[u+s+.05,.25,1.1],[u+s+.05,.25,4.9],[u+s-.05,.25,4.9]],pale);D.face([[u-1.3,.3,3.6],[u+1.3,.3,3.6],[u+1.3,.3,3.75],[u-1.3,.3,3.75]],pale);}
    for(let j=0;j<=n;j++){const u=clamp(.8+bay*j,.4,w-.4);D.box(u-.3,u+.3,-.16,0,0,E-.5,brick,'bt');}D.box(.2,w-.2,-.22,0,0,.8,stone,'b');D.box(.2,w-.2,-.3,0,E-.5,E-.15,pale,'bu');
    // over the gate a gable of its own
    {const m=w/2,G=D.on(0,-.55,0);profile(G,[[m-3,E+.4],[m-2.2,E+.4],[m-2.2,E+2.2],[m-1.2,E+2.2],[m-1.2,E+3.4],[m+1.2,E+3.4],[m+1.2,E+2.2],[m+2.2,E+2.2],[m+2.2,E+.4],[m+3,E+.4]],E-.6,.8,brick,pale);G.pane(m,1.7,E+.5,2,'round',.22,pale,8);G.under(box4(m-3,m+3,0,.6),E-.6,pale);}}
   {const [D,w]=edge(H,M,3);D.face([[0,0,5],[w,0,5],[w,0,E],[0,0,E]],brick);}
   const out=wider(M,.45);H.lean(out,E-.3,I,T,tiles);H.under(out,E-.34,{col:'#3e3a34'});H.ledge(I,.18,T-.05,T+.12,copper);
   // the skylights: a long slope of pale sheet towards the sun, and glass towards the north
   for(let k=0;k<3;k++){const a=V[k],b=V[k+1],r=b-1.7,x=68.3,y=84.8,h=T+2.6;H.face([[x,a,T],[y,a,T],[y,r,h],[x,r,h]],sheet);H.face([[y,b,T],[x,b,T],[x,r,h],[y,r,h]],{as:'glass'});H.face([[y,a,T],[y,b,T],[y,r,h]],copper);H.face([[x,b,T],[x,a,T],[x,r,h]],copper);for(let u=x+2;u<y;u+=2.1)H.face([[u+.06,b+.05,T+.05],[u-.06,b+.05,T+.05],[u-.06,r+.05,h],[u+.06,r+.05,h]],pale);H.box(x-.1,y+.1,r-.14,r+.14,h-.02,h+.14,copper);}
   H.top(I,T-.05,{col:'#7f8b8d'});
   for(const c of cups){const r=round(...c,1.05,8);H.round(r,8.4,12,pale);for(let k=0;k<8;k+=2){const a=(k+1)/8*tau;H.on(c[0]+.98*Math.cos(a),c[1]+.98*Math.sin(a),-Math.PI/2-a).pane(0,.42,10.6,1.1,'round',0,pale);}H.ledge(r,.25,11.9,12.15,copper);let q=wider(r,.2),y=12.15;for(const [f,z] of [[1.3,12.8],[1.1,13.5],[.6,14],[.12,14.4]]){const n=round(...c,f,8);H.lean(q,y,n,z,copper);q=n;y=z;}H.tip(q,y,c,15.6,copper);}
   // the new part
   const o={paint:'#8a4b3a',kind:1,roof:0,share:.33,floors:5.4};H.walls(W,0,5.1,{...o,shop:true},[2]);H.ledge(W,.2,5.05,5.4,grey);H.top(W,5.36,grey);
   for(const [a,b,c,d] of [[46.9,-388.1,65.6,-388.9],[63,-353.1,51.3,-353.6]]){const D=H.on(a,b,-Math.atan2(d-b,c-a)),w=Math.hypot(c-a,d-b);D.face([[0,-.3,5.2],[w,-.3,5.2],[w,3.4,7.9],[0,3.4,7.9]],tiles);D.face([[w,3.4,5.3],[0,3.4,5.3],[0,3.4,7.9],[w,3.4,7.9]],brick);D.face([[0,3.4,5.3],[0,0,5.4],[0,3.4,7.9]],brick);D.face([[w,0,5.4],[w,3.4,5.3],[w,3.4,7.9]],brick);}
   H.box(53.5,65,-382,-367,5.3,5.9,pale,'t');H.top(box4(53.5,65,-382,-367),5.9,{as:'glass'});for(let k=0;k<=8;k++){const u=53.5+11.5*k/8;H.box(u-.05,u+.05,-382,-367,5.9,5.97,pale,'fb');}for(let k=0;k<=10;k++){const v=-382+1.5*k;H.box(53.5,65,v-.05,v+.05,5.9,6.01,pale,'rl');}
   for(const u of [39.8,43.6]){H.box(u,u+2.6,-381,-371.5,5.36,7.5,{col:'#c4c9ca'});for(let k=0;k<4;k++)for(const s of [.7,1.9])H.top(round(u+s,-379.8+k*2.35,.45,8),7.55,{col:'#33383b'});}
   for(const [a,b,c,d] of [[46.5,52,-377,-364.5],[45.5,50.8,-364,-361.5]])H.box(a,b,c,d,5.36,6.9,{col:'#465055'});
  }});}
 // ---- Rådhuset at Stortorget with a gable on pillars in the middle of its yellow front, and behind it Stadshallen, white, with the two halls like almonds on its flat roof.
 {const S=frame(3.4,-238.3,-2.5984),L=30.95,W=15.3,E=11.4,m=L/2,plaster={col:'#e6d9a8',as:'plaster'},pale={col:'#f0ebdc'},stone={col:'#b7ad98',as:'stone'},roof={col:'#7c9390',as:'roof',roof:4};
  S.block(7.7,L-7.7,0,W,E,4.7,'ridge-u');S.solid(box4(0,7.7,0,W),E,4.7,'tent',[7.7,W/2]);S.solid(box4(L-7.7,L,0,W),E,4.7,'tent',[L-7.7,W/2]);S.solid([[m+4.9,-.9],[m+4.9,4.4],[m-4.9,4.4],[m-4.9,-.9]],E,2.6,'ridge');for(const [u,v] of [[9.5,9.8],[21,5.6]])S.block(u-.5,u+.5,v-.5,v+.5,E+5.7);
  lundMarks.push({name:'Rådhuset',instead:[695],build(kit){const H=S.draw(kit),o={paint:'#e6d9a8',kind:0,roof:4,share:.29,floors:E},r=box4(0,L,0,W);
   H.walls(r,0,E,o);H.ledge(r,.45,E-.4,E+.02,pale);H.ledge(r,.12,0,.8,stone);const w=wider(r,.5),a=[7.7,W/2],b=[L-7.7,W/2],q=p=>[...p,E+4.7],e=E-.05;H.face([[...w[0],e],[...w[1],e],q(b),q(a)],roof);H.face([[...w[1],e],[...w[2],e],q(b)],roof);H.face([[...w[2],e],[...w[3],e],q(a),q(b)],roof);H.face([[...w[3],e],[...w[0],e],q(a)],roof);
   // the middle of the front stands out a little, with four flat pillars under a low gable
   const D=H.on(m-4.9,-.9,0),n=9.8;D.pierced(0,n,0,4.1,[1.75,4.9,8.05].map(u=>({u,w:u===4.9?2:1.7,y:.3,h:3.2,arch:'round',glass:u===4.9?{col:'#4a3a2c'}:undefined})),stone,{deep:.45,rim:.2,frame:pale,n:8});D.face([[0,0,4.1],[n,0,4.1],[n,0,E],[0,0,E]],plaster);for(const [x,y0,y1] of [[0,0,E],[n,0,E]])H.wall(...(x?[m+4.9,-.9,m+4.9,0]:[m-4.9,0,m-4.9,-.9]),y0,y1,{...o,plain:true});
   D.box(-.1,n+.1,-.16,.5,4.1,4.45,pale,'bu');for(const u of [.45,3.3,6.5,n-.45]){D.box(u-.36,u+.36,-.2,0,4.45,E-1.1,pale,'bt');D.box(u-.5,u+.5,-.3,0,E-1.1,E-.75,pale,'bu');}for(const u of [1.85,4.9,7.95]){D.pane(u,1.35,5.1,2.7,'flat',.18,pale);D.pane(u,1.35,8.5,1.5,'flat',.16,pale);}
   D.box(-.2,n+.2,-.4,.9,E-.75,E-.05,pale,'bu');pediment(D,0,n,E,2.3,plaster,pale);const k=E+2.75;D.face([[n+.5,.34,E+.36],[n+.5,5.4,E+.36],[n/2,5.4,k+.03],[n/2,.34,k+.03]],roof);D.face([[-.5,5.4,E+.36],[-.5,.34,E+.36],[n/2,.34,k+.03],[n/2,5.4,k+.03]],roof);
   const F=D.on(0,-.06,0);F.face(round(n/2,E+.95,.72,16,0).map(([u,y])=>[u,0,y]),{col:'#f4f1e6'});F.face([[n/2-.05,-.05,E+.9],[n/2+.05,-.05,E+.9],[n/2+.04,-.05,E+1.55],[n/2-.04,-.05,E+1.55]],{col:'#26282a'});F.face([[n/2,-.05,E+.9],[n/2+.42,-.05,E+.75],[n/2+.44,-.05,E+.84],[n/2,-.05,E+1]],{col:'#26282a'}); // the clock
   for(let j=0;j<3;j++)D.box(n/2-2-.3*(2-j),n/2+2+.3*(2-j),-1.4+.4*j,0,.12*j,.12*j+.12,stone,'b');for(const [u,v] of [[9.5,9.8],[21,5.6]]){H.box(u-.5,u+.5,v-.5,v+.5,E+2,E+5.6,{col:'#a4604a'});H.box(u-.6,u+.6,v-.6,v+.6,E+5.6,E+5.8,stone);}}});}
 {const S=frame(0,0,Math.PI/2),E=9.4,white={col:'#e9e6dd',as:'plaster'},dark={col:'#4a5359'},felt={col:'#5b6469'},frame_={col:'#3a4044'};
  // An almond between two points: how far it swells to the right and to the left of the line from a to b.
  const almond=(a,b,r,l,n=8)=>{const d=[b[0]-a[0],b[1]-a[1]],w=Math.hypot(...d),t=[d[0]/w,d[1]/w],out=[];for(const [s,h] of [[1,r],[-1,l]])for(let k=0;k<n;k++){const q=s>0?k/n:1-k/n,x=4*q*(1-q)*h*s;out.push([a[0]+d[0]*q+t[1]*x,a[1]+d[1]*q-t[0]*x]);}return out;};
  const A=[[-24.4,-297.3],[20.7,-309.2],[36.5,-265.2],[31.2,-263],[-23.3,-291.7]],big=almond([7,-300],[21.8,-276.4],9.4,8.8),small=almond([-18.4,-292.8],[.2,-301],5.4,5.4),lift=[[big,13.4],[small,11.9]],back=[[-5,-282.2],[13,-272.6],[11.1,-268.8],[-3.2,-276.6]],units=[[-4,-287.5,1.2],[1.4,-293.8,1.4],[4.2,-303.6,1.5],[26.5,-272.5,1.3],[28.4,-279,1.1]];
  S.solid(A,E);S.solid(back,5);for(const [r,y] of lift)S.solid(r,y);for(const [u,v,s] of units)S.block(u,u+s,v,v+s,E+1.3);
  lundMarks.push({name:'Stadshallen',instead:[947],build(kit){const H=S.draw(kit);
   H.round(A,0,E,white);H.top(wider(A,-.35),E,felt);H.ledge(A,.12,E-.5,E+.3,dark);H.round(wider(A,-.35).reverse(),E,E+.3,dark);H.lean(A,E+.3,wider(A,-.35),E+.3,dark);
   for(const k of [0,1,4]){const [D,w]=edge(H,A,k),n=Math.round((w-2)/3.1);D.box(.6,w-.6,-.6,0,3.7,3.95,dark,'bu');D.face([[1,-.05,.25],[w-1,-.05,.25],[w-1,-.05,3.4],[1,-.05,3.4]],{as:'glass'});for(let j=0;j<=n;j++){const u=1+(w-2)*j/n;D.box(u-.07,u+.07,-.16,-.04,.1,3.7,frame_,'bt');}D.box(1,w-1,-.14,-.04,0,.25,frame_,'b');
    if(k<2){D.face([[2,-.05,5.6],[w-2,-.05,5.6],[w-2,-.05,7.1],[2,-.05,7.1]],{as:'glass'});for(let j=0;j<=n*2;j++){const u=2+(w-4)*j/n/2;D.face([[u-.06,-.1,5.6],[u+.06,-.1,5.6],[u+.06,-.1,7.1],[u-.06,-.1,7.1]],white);}}else row(D,20,w-3,6,(D,u)=>D.pane(u,1.5,5.4,2.6,'flat',.1,frame_));}
   {const [D]=edge(H,A,3);row(D,44,60,6,(D,u)=>D.pane(u,2.1,5.4,2.2,'flat',.1,frame_));D.face([[44,-.05,.25],[60,-.05,.25],[60,-.05,3.4],[44,-.05,3.4]],{as:'glass'});} // the end towards the square
   for(const [r,y] of lift){H.round(r,E,y,{col:'#6c777b'});H.ledge(r,.25,y-.35,y+.05,dark);H.top(r,y+.01,{col:'#525b61'});} // the two halls
   H.round(back,0,5,white);H.top(back,5,felt);H.ledge(back,.15,4.6,5.02,dark);for(const [u,v,s] of units)H.box(u,u+s,v,v+s,E,E+1.3,{col:'#9ba3a6'});
  }});}
 // ---- Klosterkyrkan: a high brick church with stepped gables in the west and the east, a lower choir, and a broad tower with a pointed roof on its north side. (u from west to east, v northwards)
 {const S=frame(-487.6,-75.8,1.8504),brick={col:'#96503e',as:'brick'},pale={col:'#d5cbb8'},stone={col:'#a09887',as:'stone'},tiles={col:'#b4684c',as:'roof',roof:5},old={col:'#8a5a48',as:'roof',roof:5},copper={col:'#b0705a'},L=28,A=1.6,B=12.2,E=8.8,R=7.2,m=(A+B)/2;
  S.block(.6,L-.6,A,B,E,R,'ridge-u');for(const u of [0,L-.6])S.solid([[u,A],[u+.6,A],[u+.6,B],[u,B]],E+1,R+.6,'ridge');for(const [a,b,y] of [[B,13.2,6.2],[13.2,14.2,5.4],[14.2,15.3,4.6]])S.block(-.2,14.8,a,b,y);S.block(14.8,21.6,B-1,17.4,10.2,5.4,'tent');S.solid([[L,A],[30.6,A],[33,4.6],[33,8.6],[30.6,11.6],[L,11.6]],6.8,4.6,'tent',[L,m]);S.block(6.2,12.4,-.9,A,4.2,3,'ridge-v');
  lundMarks.push({name:'Klosterkyrkan',instead:[160],build(kit){const H=S.draw(kit),lancet=(D,u,w,y,h)=>{D.pane(u,w,y,h,'point',.2,pale,6);D.face([[u-.05,-.1,y],[u+.05,-.1,y],[u+.05,-.1,y+h-.5],[u-.05,-.1,y+h-.5]],pale);};
   const butt=(D,u,y,d=1)=>{D.box(u-.45,u+.45,-d,0,0,y,brick,'bt');D.face([[u-.45,-d,y],[u+.45,-d,y],[u+.45,0,y+1.3],[u-.45,0,y+1.3]],tiles);};
   const S4=sides(H,0,L,A,B),[F,G,N,P]=S4;H.round(box4(0,L,A,B),0,E,brick);H.ledge(box4(0,L,A,B),.16,0,.9,stone);H.ledge(box4(0,L,A,B),.14,E-.5,E-.2,brick);H.saddle(.6,L-.6,A,B,E,R,tiles,{out:.35,past:0,edge:{col:'#6b4a3e'}});
   for(const u of [2.6,15.2,19.4,23.6]){lancet(F[0],u,1.5,3,4.7);}for(const u of [.5,4.6,13.2,17.3,21.5,25.6])butt(F[0],u,6);lancet(N[0],2,1.4,3,4.7);lancet(N[0],4.8,1.4,3,4.7);
   for(const [D,w] of [G,P]){const O=D.on(0,-.05,0);steps(O,0,w,E,R+.5,7,brick,tiles,.65);
    for(const [z,h,l] of [[E+.6,2.6,[-2.7,-.9,.9,2.7]],[E+3.8,2.2,[-.9,.9]]])for(const s of l){O.face([[w/2+s-.55,-.045,z],[w/2+s+.55,-.045,z],...arc(w/2+s,1.1,z,h,'point',4).map(q=>[q[0],-.045,q[1]])],{col:'#e2dbcb'});} // blind arches, white inside
   }
   {const D=P[0],w=P[1];D.box(w/2-1.7,w/2+1.7,-.35,0,0,4.2,brick,'b');D.on(0,-.35,0).pane(w/2,1.9,.1,3.4,'point',.34,stone,8);lancet(D,w/2,1.9,4.7,3.7);butt(D,.5,6.5);butt(D,w-.5,6.5);}
   // the aisle and the tower in the north
   {const T=sides(H,-.2,14.8,B,15.3);H.round(box4(-.2,14.8,B,15.3),0,4.2,brick,[0]);H.face([[15,15.7,3.95],[-.4,15.7,3.95],[-.4,B-.05,6.6],[15,B-.05,6.6]],old);for(const k of [1,3]){const [D,w]=T[k],a=k===1?0:w;D.face(k===1?[[0,0,4.2],[w,0,4.2],[0,0,6.4]]:[[0,0,4.2],[w,0,4.2],[w,0,6.4]],brick);}for(const u of [3,7.5,12])lancet(T[2][0],u,1.1,1.4,2.3);
    const q=box4(14.8,21.6,B-1,17.4),Q=sides(H,14.8,21.6,B-1,17.4);H.round(q,0,10.2,brick);H.ledge(q,.16,0,.9,stone);H.ledge(q,.16,9.7,10.2,pale);H.tip(wider(q,.4),10.1,[18.2,(B-1+17.4)/2],15.7,old);for(const k of [1,2,3]){const [D,w]=Q[k];for(const s of [-.9,.9])lancet(D,k===2?w/2+s:k===1?w-2.2+s:2.2+s,.9,6.6,2.2);}lancet(Q[2][0],3.4,1.3,2,3.6);}
   // the choir
   {const c=[[L,A],[30.6,A],[33,4.6],[33,8.6],[30.6,11.6],[L,11.6]];H.round(c,0,6.8,brick,[5]);H.ledge(c,.2,0,.94,stone,[5]);const w=wider(c,.35);for(let k=0;k<5;k++)H.face([[...w[k],6.65],[...w[k+1],6.65],[L-.02,m,11.5]],old);for(let k=0;k<5;k++){const [D,l]=edge(H,c,k);lancet(D,l/2,1.2,2.2,3.6);if(k)butt(D,0,4.6,.7);}}
   // the porch on the south side
   {const D=H.on(6.2,-.9,0),w=6.2;D.face([[0,0,0],[w,0,0],[w,0,4.2],[0,0,4.2]],brick);for(const [a,b] of [[H.on(w+6.2,-.9,-Math.PI/2),2.5],[H.on(6.2,A,Math.PI/2),2.5]])a.face([[0,0,0],[b,0,0],[b,0,4.2],[0,0,4.2]],brick);steps(D,0,w,4.2,3,4,brick,tiles,.5);D.on(w,0,-Math.PI/2).saddle(.5,3.4,0,w,4.2,3,tiles,{out:.25,past:0,edge:{col:'#6b4a3e'}});D.pane(w/2,1.7,.1,3,'point',.32,stone,8);}
  }});}
 // ---- The old station: a long pale house under a dark roof, with a gable and a clock over the entrance, a pavilion at each end, and the roof over the platform along the tracks. (u northwards along the front to the street, v towards the tracks)
 {const S=frame(-385.9,6.9,-.067),o={paint:'#efe7d2',kind:0,roof:3,share:.47},plaster={col:'#efe7d2',as:'plaster'},pale={col:'#f6f2e6'},stone={col:'#aaa28f',as:'stone'},slate={col:'#4d5a63',as:'roof',roof:2},sheet={col:'#aebcc0',as:'roof',roof:3},iron={col:'#3e4a46'},stacks=[[-8,5.9],[17,5.9],[4,8.4]],E=7.6;
  const hip=(u0,u1,v0,v1,y,h)=>{const m=(u0+u1)/2,s=(u1-u0)/2;return {r:box4(u0,u1,v0,v1),y,h,a:[[m,v0+s],[m,Math.max(v1-s,v0+s+.02)]]};}; // a house whose roof leans in from all sides, with its ridge along v
  const hips=[hip(-25.1,-16,-3,10.3,6.2,3.2),hip(23.9,33,-1.7,12.4,6.4,3.2),hip(43.4,52.5,-2.3,7,5.4,3.4)];
  for(const {r,y,h,a} of hips){const [[u0,v0],[u1],[,v1]]=r;if(a[1][1]-a[0][1]<.5)S.solid(r,y,h,'tent');else{S.block(u0,u1,a[0][1],a[1][1],y,h,'ridge-v');S.solid(box4(u0,u1,v0,a[0][1]),y,h,'tent',a[0]);S.solid(box4(u0,u1,a[1][1],v1),y,h,'tent',a[1]);}}
  S.block(-16,23.9,0,11.8,E,4.8,'ridge-u');S.block(33,43.4,-1,12.4,4.7);S.block(43.4,52.4,7,12.4,4.3);S.block(-10.2,43,11.8,15.05,4.3);S.block(.2,10.6,-3.2,-.8,4);S.solid([[8.6,-.8],[8.6,5.2],[2.2,5.2],[2.2,-.8]],9.4,2.7,'ridge');for(const [u,v] of stacks)S.block(u-.5,u+.5,v-.75,v+.75,E+6.5);S.block(36,39,7,9,6.4);
  lundMarks.push({name:'Stationen',instead:[184],build(kit){const H=S.draw(kit),P=Math.PI;
   for(const {r,y,h,a} of hips){H.walls(r,0,y,{...o,floors:y});H.ledge(r,.4,y-.3,y,pale);H.ledge(r,.1,0,.6,stone);const w=wider(r,.45),e=y-.05,q=k=>[...a[k],y+h];H.face([[...w[0],e],[...w[1],e],q(0)],sheet);H.face([[...w[1],e],[...w[2],e],q(1),q(0)],sheet);H.face([[...w[2],e],[...w[3],e],q(1)],sheet);H.face([[...w[3],e],[...w[0],e],q(0),q(1)],sheet);}
   {const r=box4(-16,23.9,0,11.8);H.walls(r,0,E,{...o,floors:E});H.ledge(r,.12,3.75,3.95,pale);H.ledge(r,.1,0,.6,stone);for(const [D,w] of [1,3].map(k=>sides(H,-16,23.9,0,11.8)[k])){D.face([[0,0,E],[w,0,E],[w/2,0,E+4.8]],plaster);D.pane(w/2,1.2,E+.9,1.9,'round',.18,pale,6);}
    H.saddle(-16,23.9,0,11.8,E,4.8,slate,{out:.55,past:.35,edge:pale});for(const [u,v] of stacks){H.box(u-.45,u+.45,v-.7,v+.7,E+3,E+6.4,{col:'#a5604a'});H.box(u-.55,u+.55,v-.8,v+.8,E+6.4,E+6.6,stone);}
    for(const u of [-11,-5.5,14.5,20]){const D=H.on(u,1.2,0),y=E+.95;D.box(-.7,.7,0,2.2,y,y+1.6,pale,'bt');D.pane(0,.9,y+.25,1.15,'flat',0,pale);D.face([[-.9,-.15,y+1.6],[.9,-.15,y+1.6],[0,-.15,y+2.3]],pale);D.face([[.9,-.15,y+1.6],[.9,2.4,y+1.6],[0,3.2,y+2.3],[0,-.15,y+2.3]],slate);D.face([[-.9,2.4,y+1.6],[-.9,-.15,y+1.6],[0,-.15,y+2.3],[0,3.2,y+2.3]],slate);}}
   // the entrance: a part that stands out, with its gable, the clock and three high arches
   {const D=H.on(2.2,-.8,0),w=6.4,m=w/2,y=9.4;D.face([[0,0,4.3],[w,0,4.3],[w,0,y],[0,0,y]],plaster);D.pierced(0,w,0,4.3,[1.15,3.2,5.25].map(u=>({u,w:1.5,y:.1,h:3.4,arch:'round',glass:{col:'#3a4440'}})),plaster,{deep:.3,rim:.16,frame:pale,n:6});D.on(w,0,-P/2).face([[0,0,0],[.8,0,0],[.8,0,y],[0,0,y]],plaster);D.on(0,.8,P/2).face([[0,0,0],[.8,0,0],[.8,0,y],[0,0,y]],plaster);for(const s of [1,-1])D.on(s>0?w:0,s>0?.8:4.4,s>0?-P/2:P/2).face([[0,0,E],[3.6,0,E],[3.6,0,y],[0,0,y]],plaster);
    pediment(D,0,w,y,2.4,plaster,pale);D.face([[w+.5,.34,y+.36],[w+.5,5.2,y+.36],[m,5.2,y+2.98],[m,.34,y+2.98]],slate);D.face([[-.5,5.2,y+.36],[-.5,.34,y+.36],[m,.34,y+2.98],[m,5.2,y+2.98]],slate);for(const u of [1.15,3.2,5.25])D.pane(u,1.1,5.2,2.1,'round',.16,pale,6);
    const c=[m,y+.35],d={col:'#26282a'};D.face(round(...c,.95,18,0).map(([u,z])=>[u,-.05,z]),d);D.face(round(...c,.82,18,0).map(([u,z])=>[u,-.1,z]),{col:'#f7f5ec'});D.face([[c[0]-.05,-.15,c[1]-.1],[c[0]+.05,-.15,c[1]-.1],[c[0]+.04,-.15,c[1]+.68],[c[0]-.04,-.15,c[1]+.68]],d);D.face([[c[0]-.05,-.15,c[1]+.05],[c[0]-.02,-.15,c[1]-.05],[c[0]+.46,-.15,c[1]+.2],[c[0]+.42,-.15,c[1]+.28]],d);}
   // the glass roof before the entrance, and the long one over the platform, on pillars of iron
   H.box(.2,10.6,-3.2,-.86,3.75,4,iron,'ut');H.top(box4(.2,10.6,-3.2,-.86),4,{col:'#8fa3a6'});for(const u of [.5,3.8,7,10.3])H.box(u-.08,u+.08,-3.05,-2.89,0,3.75,iron,'t');
   H.box(-10.2,43,11.85,15.05,3.95,4.25,pale,'ftu');H.face([[43.1,15.3,4.2],[-10.3,15.3,4.2],[-10.3,11.85,4.62],[43.1,11.85,4.62]],sheet);for(let u=-9.7;u<43;u+=5.25){H.box(u-.09,u+.09,14.3,14.48,0,3.95,iron,'t');for(const s of [-1,1])H.face(s>0?[[u+.05,14.3,2.9],[u+.05,14.3,3.95],[u+1,14.3,3.95]]:[[u-.05,14.3,3.95],[u-.05,14.3,2.9],[u-1,14.3,3.95]],iron);}
   // the low parts in the north
   H.walls(box4(33,43.4,-1,12.4),0,4.4,{...o,floors:4.4,shop:true},[1,3]);H.ledge(box4(33,43.4,-1,12.4),.25,4.35,4.7,pale,[1,3]);H.top(box4(33,43.4,-1,12.4),4.68,{col:'#a3b0b3',as:'roof',roof:3});H.walls(box4(43.4,52.4,7,12.4),0,4.3,{...o,plain:true},[0]);H.top(box4(43.4,52.4,7,12.4),4.3,{col:'#5a6468'});H.box(36,39,7,9,4.68,6.4,{col:'#c3c8c8'});
  }});}
 // ---- The greenhouses of Botaniska trädgården: white iron and pale glass on a low foot of brick, with something green inside. L along the ridge (u), W across it.
 {const brick={col:'#b9694c',as:'brick'},iron={col:'#f3f4ee'},low={col:'#6f9f78'},high={col:'#98bfb6'},top={col:'#93bab6'};
  const house=(H,L,W,e,rise,step=1.7,foot=.6)=>{const m=W/2,l=Math.hypot(m,rise),nv=.11*rise/l,ny=.11*m/l,mid=foot+(e-foot)*.45,bar=(D,u,w,y0,y1,v=-.09)=>D.face([[u-w,v,y0],[u+w,v,y0],[u+w,v,y1],[u-w,v,y1]],iron);
   H.round(box4(0,L,0,W),0,foot,brick);
   sides(H,0,L,0,W).forEach(([D,w],k)=>{const n=Math.max(2,Math.round(w/step)),end=k%2;D.face([[0,0,foot],[w,0,foot],[w,0,mid],[0,0,mid]],low);D.face([[0,0,mid],[w,0,mid],[w,0,e],[0,0,e]],high);if(end)D.face([[0,0,e],[w,0,e],[m,0,e+rise]],high);
    for(let i=0;i<=n;i++){const u=.05+(w-.1)*i/n,f=end?Math.max(0,1-Math.abs(u-m)/m)*rise:0;bar(D,u,.05,foot,e+f);}
    for(const [y,h] of [[foot,.1],[mid,.05],[e-.12,.14]])D.face([[-.1,-.12,y],[w+.1,-.12,y],[w+.1,-.12,y+h],[-.1,-.12,y+h]],iron);
    if(end)for(const [a,b,c,d] of [[0,e,m,e+rise],[m,e+rise,w,e]])D.face([[a,-.12,b-.1],[c,-.12,d-.1],[c,-.12,d+.12],[a,-.12,b+.12]],iron);});
   H.face([[0,-.05,e],[L,-.05,e],[L,m,e+rise],[0,m,e+rise]],top);H.face([[L,W+.05,e],[0,W+.05,e],[0,m,e+rise],[L,m,e+rise]],top);
   const n=Math.max(2,Math.round(L/step));for(let i=0;i<=n;i++){const u=.05+(L-.1)*i/n;H.face([[u-.05,-nv,e+ny],[u+.05,-nv,e+ny],[u+.05,m-nv,e+rise+ny],[u-.05,m-nv,e+rise+ny]],iron);H.face([[u+.05,W+nv,e+ny],[u-.05,W+nv,e+ny],[u-.05,m+nv,e+rise+ny],[u+.05,m+nv,e+rise+ny]],iron);}
   H.box(-.1,L+.1,m-.16,m+.16,e+rise-.05,e+rise+.16,iron,'u');};
  // [where, which way the ridge runs, how long and wide it is, how high up to the eaves and from there to the ridge]
  const parts=(S,l)=>l.forEach(([u,v,turn,L,W,e,r])=>S.on(u,v,turn).block(0,L,0,W,e,r,'ridge-u')),draw=(S,l,step)=>kit=>{const H=S.draw(kit);for(const [u,v,turn,L,W,e,r] of l)house(H.on(u,v,turn),L,W,e,r,step);
   for(const [u,v,turn,L,W,e,r] of l)if(r>3){const D=H.on(u,v,turn);D.box(L*.2,L*.8,W/2-.8,W/2+.8,e+r-.3,e+r+.75,{col:'#c9e2dc'},'tu');D.box(L*.2-.12,L*.8+.12,W/2-.95,W/2+.95,e+r+.75,e+r+.9,iron);}}; // the big ones have a lantern along the ridge
  const Q=Math.PI/2,palm=[[13.2,-.8,-Q,12.6,8,6.2,3.6],[0,1.4,0,5.2,8,3.1,2.5],[13.2,1.4,0,5,8,3.1,2.5]],A=frame(502.5,49.2,1.492);parts(A,palm);lundMarks.push({name:'Palmhuset',instead:[411],build:draw(A,palm)});
  const B=frame(521.2,35.8,1.471),b=[[6,0,-Q,11.9,6,2.6,2]];parts(B,b);lundMarks.push({name:'Växthuset',instead:[414],build:draw(B,b)});
  const C=frame(499.1,73.1,1.58),c=[[0,0,0,50.2,4.5,2,1.5]];parts(C,c);lundMarks.push({name:'Drivhuset',instead:[407],build:draw(C,c,2.4)});
  const D=frame(571.3,-54.5,1.526),d=[[0,0,0,82.4,6.4,3,2.2],[18.2,-16,-Q,16.2,6.9,3.2,2.4],[74,-8.6,-Q,8.8,6.9,3.2,2.4],[29.6,6.2,0,23.8,11.6,5.6,4]];parts(D,d);lundMarks.push({name:'Östra växthusen',instead:[256],build:draw(D,d,3)}); // (beyond the edge of the map: only to be seen)
 }
}
