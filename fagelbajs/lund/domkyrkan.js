'use strict';
// Lunds domkyrka, as it has stood since the towers were built anew in the 1870s. It is drawn in a frame of its own: s runs along the church from the west front (0) to the apse (86), t across it
// towards the north from the middle of the nave, and y is up. The measures are those of the outline on the map and of the roofs and shadows in the photo from the air.
{
 const turn=-.3532,cs=Math.cos(turn),sn=Math.sin(turn),at=(s,y,t)=>[-27.75+s*cs-t*sn,y,-93.95+s*sn+t*cs];
 const STONE='#a39e92',PALE='#b3ada0',DARK='#7f7b72',LEAD='#aab4bb',COPPER='#6fae98',GOLD='#e8b23a',IRON='#4a4842';
 // What the bird meets, in the same measures as below: corners s,t against the clock from above. inside: the sides that stand inside the church, where there is no way out. lean: how high the
 // roof is above the eaves at each corner, where it is one single slope.
 const body=(pts,eave,rise,shape,inside=[],lean=null,tip=null)=>{const w=pts.flatMap(([s,t])=>{const p=at(s,0,t);return [p[0],p[2]];}),h=solidOf(w,eave,rise,shape,tip&&[at(...tip)[0],at(...tip)[2]]);for(const k of inside)h.shared[k]=1;lean?.forEach((v,k)=>h.tops[k*3+2]=v);},box=(s0,s1,t0,t1)=>[[s0,t0],[s1,t0],[s1,t1],[s0,t1]];
 for(const n of [-1,1]){
  body(box(-.15,10.85,n*11.45-5.5,n*11.45+5.5),40.9,12.3,'tent');
  if(n<0){body(box(10.7,54.4,-15.3,-7.5),10.3,4.7,'flat',[1,2,3],[0,0,4.7,4.7]);body(box(70.6,73.9,-15.9,-8.2),8,.9,'flat',[2,3],[.9,0,0,.9]);}
  else{body(box(10.7,54.4,7.5,15.3),10.3,4.7,'flat',[0,1,3],[4.7,4.7,0,0]);body(box(70.6,73.9,8.2,15.9),8,.9,'flat',[0,3],[.9,0,0,.9]);}}
 body(box(.4,62.5,-7.7,7.7),20.8,8.8,'ridge',[1]);body(box(62.5,77,-8.4,8.4),20.8,8.8,'ridge',[3]);
 body([[70.8,-20.8],[70.8,20.8],[54.2,20.8],[54.2,-20.8]],20.8,8.8,'ridge');
 body([[-.8,4.2],[-.8,-4.2],[.6,-4.2],[.6,4.2]],8,2.1,'ridge',[2]); // the portal (the way in through it, and all that is hollow behind it, is in lund/kyrkan.js)
 body([...Array(13)].map((_,k)=>{const a=Math.PI*(k/12-.5);return [77+Math.cos(a)*9.3,Math.sin(a)*9.3];}),19.6,7.5,'tent',[12],null,[76.9,0,0]);
 // (The map has a house on the grass to the north of it, where there is only the shadow of the church.)
 lundMarks.push({name:'Lunds domkyrka',instead:LUND.houses.filter(h=>Math.hypot((h.x0+h.x1)/2-12,(h.z0+h.z1)/2+78)<6).map(h=>h.id),build(kit){
  // A wall as it is seen from outside: u runs to the right along it, y up, and d out from it. straight() starts at s,t and goes the way ds,dt; round() bends about s,t, with u counted from the angle a.
  const straight=(s,t,ds,dt)=>({p:(u,y,d)=>at(s+ds*u+dt*d,y,t+dt*u-ds*d)});
  const round=(s,t,r,a)=>({r,p:(u,y,d)=>{const q=a+u/r;return at(s+Math.cos(q)*(r+d),y,t+Math.sin(q)*(r+d));}});
  const space={p:(s,y,t)=>at(s,y,t)};
  // Any flat piece of it. out: a way that leads out from the face, so that nobody has to think of the order of the corners (the kit wants them with the clock as seen from outside).
  const put=(F,pts,out,opt={})=>{
   const P=pts.map(q=>F.p(...q)),m=[0,1,2].map(k=>pts.reduce((a,q)=>a+q[k],0)/pts.length),a=F.p(...m),b=F.p(m[0]+out[0]*.01,m[1]+out[1]*.01,m[2]+out[2]*.01);let v=0;
   for(let k=0;k<P.length;k++){const c=P[k],d=P[(k+1)%P.length];v+=(c[1]-d[1])*(c[2]+d[2])*(b[0]-a[0])+(c[2]-d[2])*(c[0]+d[0])*(b[1]-a[1])+(c[0]-d[0])*(c[1]+d[1])*(b[2]-a[2]);}
   let along=opt.as==='stone'&&F.r?pts.map(q=>q[0]):undefined;if(v<0)for(const l of [P,along])if(l)l.push(...l.splice(1).reverse());return kit.face(P,{...opt,along});};
  const FRONT=[0,0,1],UP=[0,1,0],DOWN=[0,-1,0],LEFT=[-1,0,0],RIGHT=[1,0,0];
  // The curve of an opening from left to right: a half circle in n pieces, or just the lintel (n=1).
  const bow=(u,y,w,n,k)=>{const a=Math.PI*(1-k/n);return n<2?[u-w/2+w*k,y]:[u+Math.cos(a)*w/2,y+Math.sin(a)*w/2];};
  // A wall from u0 to u1 and y0 to y1, d out, with openings beside each other: {u: the middle, w: width, y: the sill, h: where the arch begins, deep, n: pieces of the arch, back: what is seen in it}.
  // y1 may be a way to work out the height from u, for a gable (then something has to end at its peak).
  function pierced(F,u0,u1,y0,y1,d,holes,opt={}){
   const st={as:'stone',col:STONE,...opt},top=typeof y1==='function'?y1:()=>y1;let u=u0,wall=opt.wall;const q=p=>{const w=put(F,p.map(([a,b])=>[a,b,d]),FRONT,{...st,wall});wall??=w;};
   for(const o of [...holes].sort((a,b)=>a.u-b.u)){const n=o.n??8,l=o.u-o.w/2,r=o.u+o.w/2;
    if(l-u>.01)q([[u,y0],[l,y0],[l,top(l)],[u,top(u)]]);if(o.y-y0>.01)q([[l,y0],[r,y0],[r,o.y],[l,o.y]]);
    const A=[...Array(n+1)].map((_,k)=>bow(o.u,o.h,o.w,n,k)),m=n>>1,c=[o.u,top(o.u)],a=[l,top(l)],b=[r,top(r)];if(n>1){q([a,...A.slice(0,m+1)]);q([b,...A.slice(n-m)]);q(n%2?[c,b,A[m+1],A[m],a]:[c,b,A[m],a]);}else q([a,...A,b]);
    u=r;hollow(F,o,d,st);}
   if(u1-u>.01)q([[u,y0],[u1,y0],[u1,top(u1)],[u,top(u)]]);return wall;}
  // The sides of an opening and what is at the back of it: 'glass', 'stone', 'none', or a function that builds on (it gets the depth).
  function hollow(F,o,d,st){
   const n=o.n??8,l=o.u-o.w/2,r=o.u+o.w/2,e=d-(o.deep??.4),side={as:'plain',col:o.side??DARK};
   if(o.h-o.y>.01){put(F,[[l,o.y,d],[l,o.h,d],[l,o.h,e],[l,o.y,e]],RIGHT,side);put(F,[[r,o.y,d],[r,o.h,d],[r,o.h,e],[r,o.y,e]],LEFT,side);}
   if(!o.open)put(F,[[l,o.y,d],[r,o.y,d],[r,o.y,e],[l,o.y,e]],UP,{...side,col:o.sill??PALE});
   for(let k=0;k<n;k++){const a=bow(o.u,o.h,o.w,n,k),b=bow(o.u,o.h,o.w,n,k+1);put(F,[[...a,d],[...b,d],[...b,e],[...a,e]],[o.u-(a[0]+b[0])/2,n<2?-1:o.h-(a[1]+b[1])/2,0],side);}
   if(typeof o.back==='function')return o.back(e,o);if(o.back==='none')return;
   const t=o.h+(n>1?o.w/2:0);put(F,[[l,o.y,e],[r,o.y,e],[r,t,e],[l,t,e]],FRONT,o.back==='stone'?st:{as:o.back??'glass',col:'#1b1c1e'});}
  // A ledge that stands out from the wall, from d0 to d1. drop: how much its top slopes. ends: 'round' where it goes on round the corner to the next wall, 'none' where nobody sees them.
  function ledge(F,u0,u1,y0,y1,d0,d1,opt={}){
   const st={as:'plain',col:PALE,...opt},n=F.r?Math.max(1,Math.round((u1-u0)/1.2)):1,drop=opt.drop||0,flat={...st,as:'plain'},turned=opt.ends==='round'?d1-d0:0;
   for(let k=0;k<n;k++){const a=u0+(u1-u0)*k/n,b=u0+(u1-u0)*(k+1)/n,p=a+turned,q=b-turned;put(F,[[a,y0,d1],[b,y0,d1],[b,y1-drop,d1],[a,y1-drop,d1]],FRONT,st);
    if(!opt.under)put(F,[[p,y0,d0],[q,y0,d0],[b,y0,d1],[a,y0,d1]],DOWN,flat);if(!opt.over)put(F,[[p,y1,d0],[q,y1,d0],[b,y1-drop,d1],[a,y1-drop,d1]],UP,flat);}
   if(!opt.ends)for(const [u,o] of [[u0,LEFT],[u1,RIGHT]])put(F,[[u,y0,d0],[u,y1,d0],[u,y1-drop,d1],[u,y0,d1]],o,st);}
  // A row of n small arches from u0 to u1 that hangs under a ledge, between the heights y and y1. thin: so shallow that nobody sees the inside of the arches.
  function frieze(F,u0,u1,y,y1,n,d0,d1,thin){
   const w=(u1-u0)/n,st={as:'stone',col:STONE};let wall;for(let k=0;k<n;k++){const l=u0+w*k,r=l+w,A=[0,1,2,3].map(j=>[...bow(l+w/2,y,w*.74,3,j),d1]);
    wall=put(F,[[l,y1,d1],[l,y,d1],A[0],A[1],A[2],[r,y1,d1]],FRONT,{...st,wall});put(F,[[r,y1,d1],A[2],A[3],[r,y,d1]],FRONT,{...st,wall});
    if(!thin)for(let j=0;j<3;j++){const a=A[j],b=A[j+1];put(F,[a,b,[b[0],b[1],d0],[a[0],a[1],d0]],[l+w/2-(a[0]+b[0])/2,-.2,0],{col:DARK});}}}
  // A column with a foot and a capital; n sides.
  function column(F,u,d,r,y0,y1,opt={}){
   const n=opt.n??6,st={as:'plain',col:opt.col??PALE},big=opt.big??1.55,cap=opt.cap??r*2.2,ring=q=>[...Array(n)].map((_,k)=>{const a=(k+.5)/n*Math.PI*2;return [Math.cos(a)*q,Math.sin(a)*q];}),R=[...(opt.bare?[]:[[y0,big]]),[opt.bare?y0:y0+r*.7,1],[y1-cap,1],[y1,big]];
   for(let j=1;j<R.length;j++){const a=ring(r*R[j-1][1]),b=ring(r*R[j][1]);for(let k=0;k<n;k++){const q=(k+1)%n,o=[a[k][0]+a[q][0],0,a[k][1]+a[q][1]];if(opt.half&&o[2]<-.01)continue;put(F,[[u+a[k][0],R[j-1][0],d+a[k][1]],[u+a[q][0],R[j-1][0],d+a[q][1]],[u+b[q][0],R[j][0],d+b[q][1]],[u+b[k][0],R[j][0],d+b[k][1]]],o,st);}}}
  const line=(s0,t0,s1,t1)=>{const l=Math.hypot(s1-s0,t1-t0);return {...straight(s0,t0,(s1-s0)/l,(t1-t0)/l),l};};
  const cross=(s,t,y,h,turned,col=IRON)=>{ // on a ball
   const r=.09*h+.03,F=turned?line(s,t,s,t+1):line(s,t,s+1,t),g={as:'plain',col},box=(u0,u1,y0,y1,d)=>{for(const [o,p] of [[FRONT,[[u0,y0,d],[u1,y0,d],[u1,y1,d],[u0,y1,d]]],[[0,0,-1],[[u0,y0,-d],[u1,y0,-d],[u1,y1,-d],[u0,y1,-d]]],[LEFT,[[u0,y0,-d],[u0,y0,d],[u0,y1,d],[u0,y1,-d]]],[RIGHT,[[u1,y0,-d],[u1,y0,d],[u1,y1,d],[u1,y1,-d]]],[UP,[[u0,y1,-d],[u1,y1,-d],[u1,y1,d],[u0,y1,d]]]])put(F,p,o,g);};
   const ring=(q,v)=>[...Array(6)].map((_,k)=>[Math.cos(k*Math.PI/3)*q,y+r*2+v*r*2,Math.sin(k*Math.PI/3)*q]),R=[ring(.02,-1),ring(r*1.9,-.35),ring(r*1.9,.35),ring(.02,1)];for(let j=0;j<3;j++)for(let k=0;k<6;k++){const q=(k+1)%6,a=R[j][k],b=R[j][q];put(F,[a,b,R[j+1][q],R[j+1][k]],[a[0]+b[0]+.001,j-1,a[2]+b[2]],g);}
   const w=.055*h+.03;box(-w,w,y+r*3.6,y+h,w);box(-h*.27,h*.27,y+h*.66,y+h*.66+w*2,w*.5);};
  // Two lights under one arch, with a column between them.
  const pair=(F,st,n=4,back='glass')=>(e,o)=>{const w=o.w*.4,h=o.h-o.w*.02;pierced(F,o.u-o.w/2,o.u+o.w/2,o.y,o.h+o.w/2,e,[-1,1].map(q=>({u:o.u+q*o.w*.25,w,y:o.y,h,deep:.45,n,back})),st);column(F,o.u,e+.14,.13,o.y,h+.05,{half:true,bare:true});};
  const blind=(F,st)=>(e,o)=>put(F,[[o.u-o.w/2,o.y,e],[o.u+o.w/2,o.y,e],[o.u+o.w/2,o.h+o.w/2,e],[o.u-o.w/2,o.h+o.w/2,e]],FRONT,st);
  // A gable's edge of stone, a little higher than the roof behind it: from u0,y0 up to u1,y1.
  const rake=(F,u0,y0,u1,y1,d0,d1,h=.42)=>{const st={as:'plain',col:PALE},a=[u0,y0-.12],b=[u1,y1-.12],n=[y0-y1,Math.abs(u1-u0)],up=[u1>u0?-Math.abs(n[0]):Math.abs(n[0]),n[1],0];
   put(F,[[...a,d1],[...b,d1],[b[0],b[1]+h,d1],[a[0],a[1]+h,d1]],FRONT,st);put(F,[[...a,d0],[...b,d0],[b[0],b[1]+h,d0],[a[0],a[1]+h,d0]],[0,0,-1],st);put(F,[[a[0],a[1]+h,d0],[b[0],b[1]+h,d0],[b[0],b[1]+h,d1],[a[0],a[1]+h,d1]],up,st);put(F,[[...a,0],[...b,0],[...b,d1],[...a,d1]],[-up[0],-up[1],0],{...st,col:DARK});
   put(F,[[...a,d0],[...a,d1],[a[0],a[1]+h,d1],[a[0],a[1]+h,d0]],u1>u0?LEFT:RIGHT,st);};
  const roof=(pts,out,col=LEAD)=>put(space,pts,out,{as:'roof',roof:3,col,size:99});

  // ---- The towers: walls of 41 m with flat strips at the corners, and in the fields between them more and more openings the higher up it goes.
  const W=10.7,SIDE=1.45,IN=.35,FLOORS=[[1.3,10.6],[10.6,18.2],[18.2,25.4],[25.4,32.6],[32.6,40.3]];
  for(const n of [1,-1]){const m=n*11.45,h=W/2,C=[[0,m+h],[0,m-h],[W,m-h],[W,m+h]]; // west, south, east, north
   for(let k=0;k<4;k++){const a=C[k],b=C[(k+1)%4],F=line(...a,...b),inner=k===(n>0?1:3),low=inner?21:k===2?10.6:0;
    let wall;for(const [u0,u1] of [[0,SIDE],[W-SIDE,W]])wall=put(F,[[u0,low,0],[u1,low,0],[u1,40.3,0],[u0,40.3,0]],FRONT,{as:'stone',col:STONE,wall});
    if(!low){ledge(F,-.4,W+.4,0,1.3,0,.4,{as:'stone',col:DARK,drop:.25,under:true,ends:'round'});ledge(F,-.18,W+.18,1.3,1.75,0,.18,{drop:.15,under:true,ends:'round'});}
    if(k===2){const [u0,u1]=n<0?[0,1.8]:[W-1.8,W],e={ends:'round'};wall=put(F,[[u0,0,0],[u1,0,0],[u1,10.6,0],[u0,10.6,0]],FRONT,{as:'stone',col:STONE,wall}); // the corner that stands out past the aisle
     for(const [y0,y1,d,o] of [[0,1.3,.4,{as:'stone',col:DARK,drop:.25,under:true}],[1.3,1.75,.18,{drop:.15,under:true}],[10.1,10.54,.24,{drop:.12}]])ledge(F,u0-(n<0?d:0),u1+(n<0?0:d),y0,y1,0,d,{...o,...e});}
    FLOORS.forEach(([y0,y1],f)=>{if(y1<low+3)return;y0=Math.max(y0,low);const l=SIDE,r=W-SIDE,mid=W/2,top=y1-1.5,st={as:'stone',col:STONE};
     for(const [u,o] of [[l,RIGHT],[r,LEFT]])put(F,[[u,y0,0],[u,y1,0],[u,y1,-IN],[u,y0,-IN]],o,{as:'stone',col:DARK});
     const holes=f===0?[-1,0,1].map(q=>({u:mid+q*2.45,w:1.75,y:2.4,n:6,h:7.2,deep:.3,back:q?blind(F,st):(e,o)=>pierced(F,o.u-o.w/2,o.u+o.w/2,o.y,o.h+o.w/2,e,[{u:o.u,w:.6,y:4.2,h:6.4,deep:.6,n:5,back:'glass'}],st)}))
      :f===1?[{u:mid,w:2.7,n:6,y:y0+1.5,h:top-1.6,deep:.32,back:pair(F,st)}]:f===2?[-1,1].map(q=>({u:mid+q*1.75,w:2.3,n:6,y:y0+1.3,h:top-1.4,deep:.32,back:pair(F,st)}))
      :f===3?[-1,0,1].map(q=>({u:mid+q*2.45,w:1.95,n:6,y:y0+1.2,h:top-1.3,deep:.32,back:pair(F,st)})):[-1,0,1].map(q=>({u:mid+q*2.45,w:2.15,n:6,y:y0+1.05,h:top-1.3,deep:.35,back:pair(F,st,4,'none')}));
     if(f===4){const e=-1.25,B=[0,0,-1],dark={col:'#57534a'},wall=(a,b,c,d)=>put(F,[[a,c,e],[b,c,e],[b,d,e],[a,d,e]],B,dark);wall(1.2,W-1.2,33,33.65);wall(1.2,W-1.2,38.7,40.6);for(const [a,b] of [[1.2,1.8],[mid-1.375,mid-1.075],[mid+1.075,mid+1.375],[W-1.8,W-1.2]])wall(a,b,33.65,38.7);
      if(!k)for(const [y,o] of [[33.02,UP],[40.5,DOWN]])put(space,[[0,y,m-h],[W,y,m-h],[W,y,m+h],[0,y,m+h]],o,dark);} // where the bells hang: open to the wind, with dark walls inside
     pierced(F,l,r,y0,y1-.5,-IN,holes.filter(o=>o.y>=low),st);frieze(F,l,r,y1-1.2,y1-.5,7,-IN,0);
     if(f<4){put(F,[[l,y1-.06,0],[r,y1-.06,0],[r,y1-.06,-IN],[l,y1-.06,-IN]],UP,{col:PALE});ledge(F,-.24,W+.24,y1-.5,y1-.06,0,.24,{drop:.12,ends:'round'});}else ledge(F,-.2,W+.2,y1-.5,y1+.1,0,.2,{over:true,ends:'round'});
    });
    ledge(F,-.34,W+.34,40.4,40.9,0,.34,{over:true,ends:'round'}); // the cornice, and the roof of lead
    const q=h+.38,E=[[h-q,m+q*1],[h-q,m-q],[h+q,m-q],[h+q,m+q]],c=E[k],d=E[(k+1)%4];roof([[c[0],40.9,c[1]],[d[0],40.9,d[1]],[h,53.2,m]],[(c[0]+d[0])/2-h,1,(c[1]+d[1])/2-m]);
   }
   cross(h,m,53,2.6,true,GOLD);}

  // ---- The nave with its aisles, the transept and the choir: all their roofs meet in one point over the crossing.
  const EAVE=20.8,TOP=29.5,NW=7.5,TS=54.4,TE=70.6,MID=62.5,TT=20.8,CW=8.2,END=77,o=.3;
  for(const n of [1,-1]){
   roof([[.9,EAVE,n*(NW+o)],[TS-o,EAVE,n*(NW+o)],[MID,TOP,0],[.9,TOP,0]],[0,1,n]);
   roof([[TS-o,EAVE,n*(NW+o)],[TS-o,EAVE,n*(TT-.1)],[MID,TOP,n*(TT-.1)],[MID,TOP,0]],[-1,1,0]);
   roof([[TE+o,EAVE,n*(CW+o)],[TE+o,EAVE,n*(TT-.1)],[MID,TOP,n*(TT-.1)],[MID,TOP,0]],[1,1,0]);
   roof([[TE+o,EAVE,n*(CW+o)],[END-.1,EAVE,n*(CW+o)],[END-.1,TOP,0],[MID,TOP,0]],[0,1,n]);
   roof([[W,10.3,n*15.4],[TS,10.3,n*15.4],[TS,15,n*NW],[W,15,n*NW]],[0,1,n]); // over the aisle
   // The wall under the aisle's roof, and the one above it: eight bays with a window each.
   const go=(s0,s1,t)=>n<0?line(s0,-t,s1,-t):line(s1,t,s0,t),A=go(W,TS,15.1),B=go(W,TS,NW),bay=A.l/8,st={as:'stone',col:STONE};let wa,wb;
   ledge(A,0,A.l,0,1,0,.25,{as:'stone',col:DARK,drop:.15,under:true,ends:'none'});
   for(let k=0;k<8;k++){const u=bay*(k+.5),door=n<0&&k===6||n>0&&k===2;
    wa=pierced(A,bay*k,bay*(k+1),0,9.8,0,[door?{u,w:2.6,y:.3,h:3,deep:.4,back:(e,q)=>{pierced(A,q.u-1.3,q.u+1.3,.3,4.4,e,[{u:q.u,w:1.7,y:.3,h:2.7,deep:.45,back:'plain'}],st);for(const j of [-1,1])column(A,q.u+j*1.07,e+.12,.12,.3,3,{half:true});}}
     :{u,w:1.9,y:3.4,h:6.4,deep:.3,back:(e,q)=>pierced(A,q.u-.95,q.u+.95,3.4,7.4,e,[{u:q.u,w:1.3,y:3.7,h:6.4,deep:.45,n:6,back:'glass'}],st)}],{...st,wall:wa});
    if(door){for(const j of [-1,1]){put(A,[[u+j*2.2,.02,.35],[u+j*1.42,.02,.35],[u+j*1.42,4.6,.35],[u+j*2.2,4.6,.35]],FRONT,st);put(A,[[u+j*2.2,.02,0],[u+j*2.2,.02,.35],[u+j*2.2,4.6,.35],[u+j*2.2,4.6,0]],[j,0,0],st);put(A,[[u+j*1.42,.02,0],[u+j*1.42,.02,.35],[u+j*1.42,4.6,.35],[u+j*1.42,4.6,0]],[-j,0,0],st);}
     put(A,[[u-2.4,4.6,.4],[u+2.4,4.6,.4],[u,7,.4]],FRONT,st);for(const j of [-1,1])put(A,[[u+j*2.4,4.6,0],[u+j*2.4,4.6,.4],[u,7,.4],[u,7,0]],[j,1,0],{col:PALE});put(A,[[u-2.4,4.6,0],[u+2.4,4.6,0],[u+2.4,4.6,.4],[u-2.4,4.6,.4]],DOWN,{col:DARK});}
    wb=pierced(B,bay*k,bay*(k+1),14.6,20.3,0,[{u,w:1.75,y:16.3,h:18.5,deep:.25,back:(e,q)=>pierced(B,q.u-.875,q.u+.875,16.3,19.4,e,[{u:q.u,w:1.2,y:16.5,h:18.5,deep:.4,n:6,back:'glass'}],st)}],{...st,wall:wb});
    if(k){const b=bay*k;ledge(A,b-.55,b+.55,0,8.6,0,.4,{as:'stone',col:STONE,drop:.5,under:true});ledge(B,b-.4,b+.4,15,19.35,0,.2,{as:'stone',col:STONE,under:true,over:true});}
   }
   frieze(A,0,A.l,9.1,9.85,36,0,.2,true);ledge(A,0,A.l,9.85,10.3,0,.34,{over:true});
   frieze(B,0,B.l,19.5,20.25,36,0,.2,true);ledge(B,0,B.l,20.25,20.8,0,.32,{over:true});
   // The transept: its long walls, and the gable.
   const T=n<0?line(TS,-TT,TE,-TT):line(TE,TT,TS,TT),w=T.l,mid=w/2,peak=u=>TOP+.3-Math.abs(u-mid)*(TOP-EAVE)/(MID-TS+o);let wt;
   ledge(T,-.3,w+.3,0,1.2,0,.3,{as:'stone',col:DARK,drop:.2,under:true});
   for(const [u0,u1] of [[0,1.5],[w-1.5,w]])wt=put(T,[[u0,0,0],[u1,0,0],[u1,EAVE,0],[u0,EAVE,0]],FRONT,{...st,wall:wt});
   for(const [u,q] of [[1.5,RIGHT],[w-1.5,LEFT]])put(T,[[u,0,0],[u,EAVE,0],[u,EAVE,-.3],[u,0,-.3]],q,st);
   const deepWindow=(F,u,wd,y,h,d=.3)=>({u,w:wd,y,h,deep:d,back:(e,q)=>pierced(F,u-wd/2,u+wd/2,y,h+wd/2,e,[{u,w:wd*.68,y:y+.25,h,deep:.45,back:'glass'}],st)});
   pierced(T,1.5,w-1.5,0,9.6,-.3,[{u:mid,w:6.7,y:.3,h:5.1,deep:.2,n:12,back:(e,q)=>{pierced(T,q.u-3.35,q.u+3.35,.3,8.45,e,[{u:q.u,w:6,y:.3,h:5.1,deep:.25,n:12,side:PALE,back:'none'}],{as:'stone',col:PALE});}},...[-1,1].map(q=>deepWindow(T,mid+q*5.05,1.7,3.6,6.8))],st); // the doors stand open (lund/kyrkan.js)
   for(const [a,y0,y1] of [[.35,0,.15],[0,.15,.3]])ledge(T,mid-3.6-a,mid+3.6+a,y0,y1,-.3,.55+a,{under:true});for(const q of [-1,1])column(T,mid+q*3.18,-.38,.15,.3,5.1,{});frieze(T,1.5,w-1.5,9,9.7,12,-.3,0);ledge(T,-.2,w+.2,9.7,10.1,-.3,.2,{drop:.1});
   pierced(T,1.5,w-1.5,10.1,20.3,-.3,[-1,0,1].map(q=>deepWindow(T,mid+q*4.1,2.3,12.2,q?16:16.9)),st);frieze(T,1.5,w-1.5,19.65,20.35,12,-.3,0);ledge(T,-.24,w+.24,20.35,20.8,-.3,.24,{drop:.1});
   pierced(T,0,w,20.8,peak,0,[-2,-1,0,1,2].map(q=>({u:mid+q*1.75,w:1.25,y:21.7,h:peak(mid+q*1.75)-2.1-(q?0:.5),deep:.3,back:q?blind(T,st):(e,z)=>pierced(T,z.u-z.w/2,z.u+z.w/2,z.y,z.h+z.w/2,e,[{u:z.u,w:.7,y:22.6,h:z.h-.4,deep:.4,n:6,back:'glass'}],st)})),st);
   for(const q of [-1,1])rake(T,mid+q*(w/2+.2),peak(mid+w/2+.2),mid,peak(mid),-.55,.2);cross(MID,n*(TT-.2),TOP+.5,1.5);
   for(const [s,out,t0,t1,y0] of [[TS,-1,7.8,TT,9.8],[TE,1,CW+.3,TT,0]]){const V=out<0?line(s,n<0?-t0:t1,s,n<0?-t1:t0):line(s,n<0?-t1:t0,s,n<0?-t0:t1),L=V.l;
    // (the far part of the west side stands free down to the ground)
    if(out<0){const f=TT-15.1,l=n<0?L-f:0;pierced(V,l,l+f,0,10,0,[deepWindow(V,l+f/2,1.5,3.6,6.6)],st);}
    const us=out<0?[L/6,L/2,L*5/6]:[L/4,L*3/4];pierced(V,0,L,out<0?10:0,20.3,0,us.map(u=>deepWindow(V,u,1.7,15.6,18)),st);
    frieze(V,0,L,19.5,20.25,11,0,.2,true);ledge(V,0,L,20.25,20.8,0,.32,{over:true,ends:'none'});}
   // The choir, and the low chapel in the corner with its green roof.
   const K=go(TE,END,CW);pierced(K,0,K.l,0,20.3,0,[deepWindow(K,K.l/2,1.8,13.4,17)],st);frieze(K,0,K.l,19.5,20.25,6,0,.2,true);ledge(K,0,K.l,20.25,20.8,0,.32,{over:true,ends:'none'});ledge(K,0,K.l,14.3-2,12.7,0,.2,{drop:.1});
   const L1=n<0?line(TE,-15.8,TE+3.3,-15.8):line(TE+3.3,15.8,TE,15.8),L2=n<0?line(TE+3.3,-15.8,TE+3.3,-CW):line(TE+3.3,CW,TE+3.3,15.8);
   for(const F of [L1,L2]){pierced(F,0,F.l,0,7.6,0,[deepWindow(F,F.l/2,1.3,2.6,5)],st);frieze(F,0,F.l,6.8,7.45,F===L1?4:8,0,.16,true);ledge(F,-.02,F.l+.26,7.45,7.95,0,.26,{});}
   put(space,[[TE,8.9,n*15.9],[TE+3.4,7.97,n*15.9],[TE+3.4,7.97,n*CW],[TE,8.9,n*CW]],[.3,1,0],{as:'roof',roof:4,col:COPPER});
   put(space,[[TE,7.95,n*15.88],[TE+3.38,7.95,n*15.88],[TE,8.88,n*15.88]],[0,0,n],{col:PALE});
  }

  // ---- The west front between the towers: the portal, a row of small arches, three great windows and the gable.
  {const F=line(.5,6.1,.5,-6.1),w=F.l,m=w/2,st={as:'stone',col:STONE},peak=u=>TOP+.3-Math.abs(u-m)*(TOP-EAVE)/(NW+o);let wall;
   wall=pierced(F,0,w,0,10.2,0,[{u:m,w:6,y:.3,h:4.6,deep:1.2,n:14,back:'none'}],st);
   for(const n of [1,-1])put(space,[[0,0,n*6.1],[.5,0,n*6.1],[.5,21,n*6.1],[0,21,n*6.1]],[0,0,-n],st); // the towers stand half a metre in front of it
   // The portal stands out from the wall, with its arches one inside the other.
   // The doors stand open, wide enough for a bird (lund/kyrkan.js has the inside).
   const D=1.3,l=m-4.2,r=m+4.2,pt=u=>10.1-Math.abs(u-m)*.5,step=(e,q)=>{const v=q.w-.7;
     pierced(F,q.u-q.w/2,q.u+q.w/2,.3,q.h+q.w/2,e,[{u:q.u,w:v,y:.3,h:q.h,deep:e>.8?.4:e,n:14,side:PALE,back:e>.8?step:'none'}],{as:'stone',col:PALE});for(const j of [-1,1])column(F,q.u+j*(v/2+.18),e+.16,.14,.3,q.h,{});};
   pierced(F,l,r,0,pt,D,[{u:m,w:7.4,y:.3,h:4.6,deep:.4,n:14,back:step}],st);for(const [u,q] of [[l,LEFT],[r,RIGHT]])put(F,[[u,0,0],[u,0,D],[u,pt(u),D],[u,pt(u),0]],q,st);
   for(const q of [-1,1]){rake(F,m+q*4.45,pt(m+4.45),m,pt(m),0,D+.18,.4);}ledge(F,l,r,0,.15,D,D+.9,{under:true});ledge(F,l,r,.15,.3,D,D+.45,{under:true});cross(-.7,0,10.3,1.3,true);
   ledge(F,0,w,10.2,10.55,0,.3,{drop:.1,ends:'none'});
   pierced(F,0,w,10.55,13.1,0,[...Array(9)].map((_,k)=>({u:w*(k+.5)/9,w:.98,y:10.75,h:12.2,deep:.4,n:6,back:'stone'})),{...st,wall});for(let k=1;k<9;k++)column(F,w*k/9,.02,.13,10.6,12.25,{half:true});
   ledge(F,0,w,13.1,13.5,0,.3,{drop:.1,ends:'none'});
   pierced(F,0,w,13.5,21.4,0,[-1,0,1].map(q=>({u:m+q*3.35,w:q?2.4:3.1,y:14.4,h:q?18.1:18.9,deep:.35,n:10,back:(e,z)=>{pierced(F,z.u-z.w/2,z.u+z.w/2,z.y,z.h+z.w/2,e,[{u:z.u,w:z.w-.8,y:z.y+.2,h:z.h,deep:.5,n:8,back:'glass'}],st);for(const j of [-1,1])column(F,z.u+j*(z.w/2-.2),e+.15,.15,z.y,z.h,{});}})),{...st,wall});
   frieze(F,0,w,20.6,21.35,12,0,.22);ledge(F,0,w,21.35,21.8,0,.34,{drop:.1,ends:'none'});
   pierced(F,0,w,21.8,peak,0,[-2,-1,0,1,2].map(q=>({u:m+q*1.7,w:1.25,y:22.5,h:peak(m+q*1.7)-2-(q?0:.6),deep:.3,back:q?blind(F,st):(e,z)=>pierced(F,z.u-z.w/2,z.u+z.w/2,z.y,z.h+z.w/2,e,[{u:z.u,w:.75,y:23.4,h:z.h-.5,deep:.4,n:6,back:'glass'}],st)})),{...st,wall});
   for(const q of [-1,1])rake(F,m+q*w/2,peak(0),m,peak(m),-.6,.25);cross(.6,0,TOP+.5,1.7,true);
  }

  // ---- The apse: a round of 9 m in three storeys. Below an arcade on half columns, then windows between columns, and on top a gallery that is open.
  {const R=9,st={as:'stone',col:STONE},F=round(END,0,R,-Math.PI/2),l=Math.PI*R,n=15,b=l/n,G=round(END,0,R-1.35,-Math.PI/2),g=G.r*Math.PI;let wall;
   ledge(F,0,l,0,1.3,0,.45,{as:'stone',col:DARK,drop:.3,under:true,ends:'none'});ledge(F,0,l,1.3,1.6,0,.2,{drop:.1,under:true,ends:'none'});
   for(let k=0;k<n;k++){const u=b*(k+.5),light=k%3===1;
    if(k===7)wall=pierced(F,b*6,b*9,1.6,7.6,0,[{u,w:5.4,y:1.6,h:4.75,deep:.85,n:14,side:PALE,back:'none'}],{...st,wall});else if(k!==6&&k!==8)wall=pierced(F,b*k,b*(k+1),1.6,7.6,0,[{u,w:1.42,y:2,h:6,deep:.3,back:'stone'}],{...st,wall}); // (in the middle one wide arch stands open: the way out, lund/kyrkan.js)
    wall=pierced(F,b*k,b*(k+1),8.05,14.2,0,[light?{u,w:1.5,y:8.6,h:12.4,deep:.3,back:(e,q)=>pierced(F,u-.75,u+.75,8.6,13.2,e,[{u,w:1.05,y:8.9,h:12.4,deep:.45,back:'glass'}],st)}:{u,w:1.42,y:8.6,h:12.4,deep:.2,back:'stone'}],{...st,wall});
    if(k)for(const [y0,y1] of k===7||k===8?[[8.05,12.5]]:[[1.6,6.1],[8.05,12.5]])column(F,b*k,.03,.17,y0,y1,{half:true});}
   ledge(F,0,l,7.6,8.05,0,.28,{drop:.12,ends:'none'});ledge(F,0,l,14.2,14.7,0,.3,{ends:'none'});
   const N=22,c=l/N;for(let k=0;k<N;k++){pierced(F,c*k,c*(k+1),14.7,18.25,0,[{u:c*(k+.5),w:.95,y:15.3,h:17.3,deep:.3,n:6,back:'none'}],{...st,wall});
    put(G,[[g*k/N,15.3,0],[g*(k+1)/N,15.3,0],[g*(k+1)/N,18.2,0],[g*k/N,18.2,0]],FRONT,{as:'stone',col:'#6d695f'});put(F,[[c*k,15.3,-.3],[c*(k+1),15.3,-.3],[c*(k+1),15.3,-1.35],[c*k,15.3,-1.35]],UP,{col:DARK});
    if(k)column(F,c*k,.02,.13,15.25,17.35,{n:6});}
   frieze(F,0,l,18.4,19.05,30,0,.22);for(let k=0;k<n;k++)wall=put(F,[[b*k,18.25,0],[b*(k+1),18.25,0],[b*(k+1),19.05,0],[b*k,19.05,0]],FRONT,{...st,wall});
   ledge(F,0,l,19.05,19.6,0,.42,{over:true,ends:'none'});
   for(let k=0;k<20;k++){const a=-Math.PI/2+Math.PI*k/20,e=a+Math.PI/20,q=R+.45;roof([[END+Math.cos(a)*q,19.6,Math.sin(a)*q],[END+Math.cos(e)*q,19.6,Math.sin(e)*q],[END-.05,27.2,0]],[Math.cos(a+.08),1,Math.sin(a+.08)]);}
   // The end of the choir shows above it.
   const K=line(END,-CW-.3,END,CW+.3),m=K.l/2,peak=u=>TOP+.3-Math.abs(u-m)*(TOP-EAVE)/(CW+o);put(K,[[0,19,0],[K.l,19,0],[K.l,peak(0),0],[m,peak(m),0],[0,peak(0),0]],FRONT,st);for(const q of [-1,1])rake(K,m+q*m,peak(0),m,peak(m),-.55,.22);cross(END-.2,0,TOP+.5,1.5,true);
  }
 }});
}
