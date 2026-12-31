'use strict';
// The other well-known houses: the university, Kungshuset, AF-borgen, Allhelgonakyrkan and so on.
{
 // Each house has a frame of its own: u runs along its front from left to right for whoever stands before it, v goes into the house and y up, all in metres. (ox,oz) is where u and v are nothing,
 // and yaw the way that u runs (0 north, π/2 east). Outlines go against the clock seen from above, and the corners of a face against the clock for whoever looks at it from outside.
 const frame=(ox,oz,yaw)=>{
  const tx=Math.sin(yaw),tz=Math.cos(yaw),p=(u,v,y=0)=>[ox+tx*u-tz*v,y,oz+tz*u+tx*v];
  const S={p,yaw,solid:(ring,eave,rise,shape,at)=>{const r=[];for(const [u,v] of ring){const q=p(u,v);r.push(q[0],q[2]);}let c=at&&p(at[0],at[1]);return solidOf(r,eave,rise,shape,c&&[c[0],c[2]]);},on:(u,v,turn)=>{const q=p(u,v);return frame(q[0],q[2],yaw+turn);}}; // on: a frame for another side of it, turned with the clock
  S.block=(u0,u1,v0,v1,y,rise,shape)=>S.solid(shape==='ridge-u'?[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]:shape==='ridge-v'?[[u1,v0],[u1,v1],[u0,v1],[u0,v0]]:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],y,rise,shape?.slice(0,5));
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
     const e=[[l,q.y],[r,q.y],...A];for(let k=0;k<e.length;k++){const a=e[k],b=e[(k+1)%e.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])>.01)H.face([[a[0],0,a[1]],[a[0],q.deep??deep,a[1]],[b[0],q.deep??deep,b[1]],[b[0],0,b[1]]],side);}
     if(!q.open)H.face([[l,q.deep??deep,q.y],[r,q.deep??deep,q.y],...A.map(b=>[b[0],q.deep??deep,b[1]])],q.glass||glass);if(rim)H.rim(q.u,q.w,q.y,q.h,q.arch||'flat',rim,frame,n);}
    put(at,u1,y0,y1);},
   // The surround of an opening, standing .08 out from the wall.
   rim(u,w,y,h,arch,wide,o,n=6,out=.08){const A=[[u+w/2,y],...arc(u,w,y,h,arch,n),[u-w/2,y]],B=[[u+w/2+wide,y],...arc(u,w+2*wide,y,h+wide,arch,n),[u-w/2-wide,y]];for(let k=1;k<A.length;k++){const a=A[k-1],b=A[k],c=B[k-1],d=B[k];if(Math.hypot(c[0]-d[0],c[1]-d[1])<.01)continue;H.face([[b[0],-out,b[1]],[a[0],-out,a[1]],[c[0],-out,c[1]],[d[0],-out,d[1]]].reverse(),o);H.face([[c[0],-out,c[1]],[c[0],0,c[1]],[d[0],0,d[1]],[d[0],-out,d[1]]],o);}},
   // A window that is only laid on the wall: the dark glass and its surround.
   pane(u,w,y,h,arch,wide,o,n=6){H.face([[u-w/2,-.05,y],[u+w/2,-.05,y],...arc(u,w,y,h,arch,n).map(q=>[q[0],-.05,q[1]])],{as:'glass'});if(wide)H.rim(u,w,y,h,arch,wide,o,n,.1);},
   // A gabled roof with its ridge along u (the ends are left open), that hangs out over the walls by `out` and past its ends by `past`.
   saddle(u0,u1,v0,v1,y,rise,o,{out=.35,past=.2,thick=.16,edge={col:'#4a4742'}}={}){const m=(v0+v1)/2,s=rise/(m-v0),a=u0-past,b=u1+past,e=y-s*out,f=v0-out,g=v1+out;
    H.face([[a,f,e],[b,f,e],[b,m,y+rise],[a,m,y+rise]],o);H.face([[b,g,e],[a,g,e],[a,m,y+rise],[b,m,y+rise]],o);
    H.face([[a,f,e-thick],[b,f,e-thick],[b,f,e],[a,f,e]],edge);H.face([[b,g,e-thick],[a,g,e-thick],[a,g,e],[b,g,e]],edge);H.face([[a,v0,y-thick],[b,v0,y-thick],[b,f,e-thick],[a,f,e-thick]],edge);H.face([[b,v1,y-thick],[a,v1,y-thick],[a,g,e-thick],[b,g,e-thick]],edge);
    for(const [q,w] of [[a,1],[b,0]]){const F=[[q,f,e-thick],[q,m,y+rise-thick],[q,m,y+rise],[q,f,e]],G=[[q,m,y+rise-thick],[q,g,e-thick],[q,g,e],[q,m,y+rise]];for(const P of [F,G])H.face(w?P.slice().reverse():P,edge);}
    if(past>.05)for(const [q,w] of [[u0,a],[b,u1]]){H.face([[q,f,e-thick],[q,m,y+rise-thick],[w,m,y+rise-thick],[w,f,e-thick]].reverse(),edge);H.face([[q,m,y+rise-thick],[q,g,e-thick],[w,g,e-thick],[w,m,y+rise-thick]].reverse(),edge);}},
  };return H;}
 // The four sides of a box as [frame, length], each seen from outside: front, right, back, left.
 const sides=(H,u0,u1,v0,v1)=>[[H.on(u0,v0,0),u1-u0],[H.on(u1,v0,-Math.PI/2),v1-v0],[H.on(u1,v1,Math.PI),u1-u0],[H.on(u0,v1,Math.PI/2),v1-v0]];
 const row=(H,a,b,n,f)=>{for(let k=0;k<n;k++)f(H,a+(b-a)*(k+.5)/n,k);};
 // A low triangular gable with a moulding along its edges, in the plane v=0 of H.
 const pediment=(H,u0,u1,y,rise,o,trim)=>{const m=(u0+u1)/2;H.face([[u0,0,y],[u1,0,y],[m,0,y+rise]],o);
  for(const [a,b,c,d] of [[u0-.5,y-.15,m,y+rise+.05],[m,y+rise+.05,u1+.5,y-.15]]){H.face([[a,-.4,b],[c,-.4,d],[c,-.4,d+.5],[a,-.4,b+.5]],trim);H.face([[a,0,b],[c,0,d],[c,-.4,d],[a,-.4,b]],trim);H.face([[a,-.4,b+.5],[c,-.4,d+.5],[c,.35,d+.5],[a,.35,b+.5]],trim);}};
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
   H.box(-5,5,-.1,2.8,12.74,14.5,trim,'brlu');H.box(-5,5,-.45,0,12.95,13.25,trim,'brlu');H.box(-5,5,-.5,0,14.1,14.45,trim,'brlu');H.box(-5,5,.03,.4,14.5,14.84,trim,'rl');H.top(box4(-5,5,.4,3.4),14.5,grey);
   for(let k=0;k<22;k++){const u=-2.9+k*5.8/21;if([5,6,14].includes(k))continue;H.box(u-.08,u+.08,-.14,-.1,13.45,13.9,{col:'#77705f'},'brl');} // the words over the columns, as one sees them from the air
   for(let k=0;k<5;k++)H.box(-6.6,6.6,-3.4+k*.62,-.3,k*.22,k*.22+.22,grey,'b');
   // The sphinxes: seated, with their wings folded behind them, two on each corner tower.
   for(const u of [-7.4,-4.4,4.4,7.4]){const D=H.on(u,-.1,0),o={col:'#e9e6dc'};D.box(-.6,.6,0,2.3,14.9,15.5,trim);
    D.lean(box4(-.42,.42,.75,2.15),15.5,box4(-.3,.3,.7,1.35),16.7,o);D.top(box4(-.3,.3,.7,1.35),16.7,o);for(const s of [-1,1]){D.box(s*.27-.13,s*.27+.13,.2,.75,15.5,15.72,o,'b');D.lean(box4(s*.27-.12,s*.27+.12,.42,.72),15.7,box4(s*.24-.12,s*.24+.12,.58,.9),16.5,o);
     const w=[[s*.38,1.1,16],[s*.5,2.2,16.7],[s*.55,2.05,17.7],[s*.42,1.2,16.9]];D.face(w,o);D.face(w.slice().reverse(),o);}
    D.lean(round(0,.85,.3,6),16.6,round(0,.8,.2,6),16.95,o);D.lean(round(0,.78,.36,6),16.9,round(0,.82,.3,6),17.45,o);D.tip(round(0,.82,.3,6),17.45,[0,.85],17.65,o);}
  }});}
}
