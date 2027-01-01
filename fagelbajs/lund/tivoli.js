'use strict';
// ---- Lundakarnevalen: a fairground in Stadsparken, on the big oval of gravel and the lawn north of it. A big wheel that can be flown through, a merry-go-round, swing chairs, a circus tent, a clown to
// fly into the mouth of, kiosks, visitors in silly hats and cannons that fire confetti. The star is the high striker: what is dropped on its plate sends a rubber duck up the tower, the higher the bird
// was the higher it goes, and from forty metres it rings the bell. All of it is built here out of the ordinary models (lund/verkstad.js); what moves is worked out from the time and from the few numbers in S.
Object.assign(thingKinds,{clown:[1.3,'Clownen vann.'],kiosk:[1.3,'Kiosken vann.'],kraft:[1.25,'Kraftmätaren vann.'],vimpel:[1.4,'Vimpelstolpen vann.'],pilbod:[1.3,'Pilkastningen vann.']});
const lundTivoli=(()=>{
 const C=[-449,-538],REACH=62; // the middle of the fair, and how far it reaches
 const wheel={x:-446,z:-569,yaw:-.76,R:13.5,Y:16.3,n:12,turn:52,s:Math.sin(-.76),c:Math.cos(-.76)};
 const ride={x:-438.5,z:-549,r:6.2,eave:4.5,top:7.6},swing={x:-441,z:-518,r:3.9,L:4.5,n:14},tent={x:-473,z:-540,yaw:.8,r:8,wall:3.3,top:11.2};
 const kraft={x:-462.5,z:-513.5,yaw:.75,H:17,low:1.9,bell:15.4,pad:3.1};kraft.px=kraft.x+Math.sin(kraft.yaw)*5.6;kraft.pz=kraft.z+Math.cos(kraft.yaw)*5.6;
 const clown={x:-429.5,z:-502,yaw:.78},floss={x:-428,z:-524.5},korv={x:-454.5,z:-530,yaw:.6},pil={x:-473.5,z:-522.5,yaw:.95};
 const FULL=40; // from how high a drop has to fall to ring the bell
 const posts=[[-436,-499],[-452,-500.5],[-467.5,-506],[-469,-528.5],[-461.5,-545.5],[-457.5,-561],[-431,-562],[-427.5,-539.5],[-427.5,-516]],lines=[[0,1],[1,2],[2,3],[3,4],[4,5],[6,7],[7,8],[8,0],[4,7],[5,6]],POST=6.4;
 const cannons=[[-436.5,-503.5],[-460,-523.7],[-454,-565],[-434.5,-566]];
 const paint=['#c8322c','#e3a51c','#1f7f9c','#3f8f3c','#b83a78','#5b4aa0'].map(rgb),bunting=['#cf3b2e','#e8b02a','#2b86a5','#46964a','#c44584','#ece6d6'].map(rgb),white=rgb('#e9e3d4'),red=rgb('#b8281f'),gold=rgb('#c8921c'),wood=rgb('#8a6440'),dark=rgb('#23262b'),steel=rgb('#8d9296'),blue=rgb('#1d5f8c'),pink=rgb('#e58fb4'),yellow=rgb('#efb91c'),warm=[1,.66,.24];
 const skins=['#e2a883','#f0c3a2','#a9714a','#6b432b','#d6966c'].map(rgb),hush=v=>{v=clamp(v,0,1);return v*v*(3-2*v);},turned=(o,u,v)=>{const s=Math.sin(o.yaw),c=Math.cos(o.yaw);return [o.x+u*c+v*s,o.z-u*s+v*c];};

 // ---- Making models. A thing is built round 0,0,0 and then put where it stands.
 function put(m,x,y,z,yaw,build){const from=m.d.length;build(m);const s=Math.sin(yaw),c=Math.cos(yaw),d=m.d;for(let k=from;k<d.length;k+=STRIDE){const a=d[k],b=d[k+2],e=d[k+3],f=d[k+5];d[k]=x+a*c+b*s;d[k+1]+=y;d[k+2]=z-a*s+b*c;d[k+3]=e*c+f*s;d[k+5]=-e*s+f*c;}m.made=0;m.round=0;return m;}
 // Something round, turned on a lathe: prof is [radius, height] from below, look(stretch, side) gives its colour (and the tint, when it returns [colour, 1]).
 function lathe(m,cx,cz,prof,n,look,turn=0){
  for(let k=1;k<prof.length;k++){const [r0,y0]=prof[k-1],[r1,y1]=prof[k],l=Math.hypot(r1-r0,y1-y0)||1,ny=(r0-r1)/l,nr=(y1-y0)/l;
   for(let i=0;i<n;i++){const q=look(k-1,i),[col,t]=Array.isArray(q[0])?q:[q,0],P=(e,r,y)=>{const a=turn+e*tau/n,s=Math.sin(a),c=Math.cos(a);return [[cx+s*r,y,cz+c*r],[s*nr,ny,c*nr]];},A=P(i,r0,y0),B=P(i+1,r0,y0),D=P(i+1,r1,y1),E=P(i,r1,y1);
    for(const p of r1<.01?[A,B,D]:r0<.01?[A,D,E]:[A,B,D,A,D,E])m.v(p[0],p[1],col,t);}}
  return m;}
 const bulb=(m,x,y,z,r,col=warm)=>{const p=[[x,y+r,z],[x+r,y-r*.6,z],[x-r*.6,y-r*.6,z+r],[x-r*.6,y-r*.6,z-r]];return m.tri(p[0],p[1],p[2],col).tri(p[0],p[2],p[3],col).tri(p[0],p[3],p[1],col);};
 // Letters of broad strokes, four wide and six high.
 const GLYPH={A:'0 0 2 6 4 0;.8 2 3.2 2',E:'4 0 0 0 0 6 4 6;0 3.1 3.2 3.1',K:'0 0 0 6;4 6 0 2.6;1.4 3.7 4 0',L:'0 6 0 0 3.8 0',M:'0 0 0 6 2 2.6 4 6 4 0',N:'0 0 0 6 4 0 4 6',R:'0 0 0 6 2.8 6 4 5.1 4 3.7 2.8 2.9 0 2.9;2.2 2.9 4 0',S:'4 5 2.9 6 1.1 6 0 5 0 4 1 3.2 3 2.8 4 2 4 1 2.9 0 1.1 0 0 1',T:'0 6 4 6;2 6 2 0',U:'0 6 0 1.2 1.2 0 2.8 0 4 1.2 4 6',V:'0 6 2 0 4 6',I:'2 0 2 6',C:'4 4.8 2.8 6 1.2 6 0 4.8 0 1.2 1.2 0 2.8 0 4 1.2',
  0:'1.2 0 0 1.2 0 4.8 1.2 6 2.8 6 4 4.8 4 1.2 2.8 0 1.2 0',1:'.8 4.8 2 6 2 0',2:'0 4.8 1.2 6 2.8 6 4 4.8 4 3.8 0 0 4 0',3:'0 5 1.2 6 2.8 6 4 5 4 4 2.6 3.1 4 2.2 4 1 2.8 0 1.2 0 0 1',4:'3 0 3 6 0 2 4 2','?':'0 4.8 1.2 6 2.8 6 4 4.8 4 3.8 2 2.6 2 1.7;2 .3 2 -.4'};
 function letters(m,text,x,y,z,size,col,fat=.62,back=1){ // x: the middle, y: the foot, z: in front of what they are painted on; they are read from +z (back -1: from -z)
  const k=size/6*-back,step=5.4*k,x0=x-(text.length*step-1.4*k)/2,k1=size/6;
  [...text].forEach((ch,i)=>{for(const l of (GLYPH[ch]||'').split(';')){const q=l.split(' ').map(Number);for(let j=2;j+1<q.length;j+=2){let [a,b,c,d]=[q[j-2],q[j-1],q[j],q[j+1]];const e=Math.hypot(c-a,d-b)||1,ux=(c-a)/e*fat*.5,uy=(d-b)/e*fat*.5;a-=ux*.7;b-=uy*.7;c+=ux*.7;d+=uy*.7;const P=(u,v)=>[x0+i*step+u*k,y+v*k1,z];m.quad(P(a+uy,b-ux),P(c+uy,d-ux),P(c-uy,d+ux),P(a-uy,b+ux),col);}}});return m;}
 // Somebody who sits, seen from a little way off: turned towards +z, hips at 0. hat: which kind. up: the arms in the air.
 function rider(m,x,y,z,yaw,q,{skin=0,hat=0,up=0,hold=0,shirt=WHITE,t=1,legs=1}={}){
  return put(m,x,y,z,yaw,m=>{const n=q?3:6,w=[8,5,4][q],s=skins[skin],jeans=[.05,.08,.16];
   m.as(CLOTH);rod(m,[0,-.05,0],[0,.5,-.02],.17,.15,w,shirt,t);if(q<2)rod(m,[0,.5,-.02],[0,.56,-.02],.15,.05,w,shirt,t);if(legs)for(const e of [-1,1]){if(q>1){rod(m,[e*.1,0,0],[e*.12,-.4,.5],.09,.05,3,jeans);continue;}rod(m,[e*.09,0,0],[e*.11,-.02,.42],.085,.065,n,jeans);rod(m,[e*.11,-.02,.42],[e*.11,-.44,.46],.065,.05,n,jeans);if(!q)m.box(e*.11-.05,-.52,.4,e*.11+.05,-.43,.62,dark);}
   for(const e of [-1,1]){const a=[e*.19,.47,-.02],b=up?[e*.3,.74,.06]:hold?[e*.27,.6,.05]:[e*.23,.2,.1],c=up?[e*.34,1.02,.02]:hold?[e*.25,.86,.02]:[e*.12,.16,.36];if(q>1){rod(m,a,c,.06,.045,3,shirt,t);continue;}rod(m,a,b,.055,.05,n,shirt,t);rod(m,b,c,.045,.035,n,s);}
   m.as(PLASTER).ball(0,.74,0,.105,.13,.115,s,0,0,0,[8,5,4][q],[6,3,2][q]).as(CLOTH);
   if(hat===0)rod(m,[0,.82,-.01],[0,1.17,-.04],.115,.012,w,yellow);else if(hat===1){m.ball(0,.79,-.03,.17,.13,.16,rgb('#d9571c'),0,0,0,w,[5,3,2][q]);}else if(hat===2){if(q<2)for(const e of [-1,1])m.ball(e*.11,.88,-.01,.07,.075,.03,dark,0,0,0,q?4:6,q?2:4);m.ball(0,.78,-.025,.112,.12,.115,dark,0,0,0,w,[4,3,2][q]);}
   else{rod(m,[0,.8,0],[0,1.06,0],.11,.12,w,blue,0,0,0,true);rod(m,[0,.8,0],[0,.825,0],.19,.19,w,blue,0,0,0,q<2);}});}
 // ---- The models of what moves, in three qualities, made when they are first needed.
 const kits=[];
 function kit(q){
  if(kits[q])return kits[q];const N=(a,b,c)=>[a,b,c][q],K=kits[q]={},own=(m,shadow=true)=>workshop.moving(m,{shadow}); // (what hangs in the wheel throws a shadow on the highest level only, and what is under a roof none)
  { // the wheel itself, its axle along x
   const m=new Mesh().as(PAINT),{R,n}=wheel,seg=N(48,30,24),r=R-1.7,at=(a,q,x)=>[x,-Math.cos(a)*q,Math.sin(a)*q],e=N(4,3,3);
   for(const s of [-.85,.85]){for(let k=0;k<seg;k++){const a=k*tau/seg,b=(k+1)*tau/seg;rod(m,at(a,R,s),at(b,R,s),.13,.13,e,white);if(q<2)rod(m,at(a,r,s),at(b,r,s),.07,.07,3,white);if(!q)rod(m,at(a,k%2?R:r,s),at(b,k%2?r:R,s),.045,.045,3,white);}
    for(let k=0;k<n;k++){const a=k*tau/n;rod(m,at(a,1,s*1.7),at(a,R,s),.09,.065,e,paint[k%6]);}
    // a sun of coloured blades round the hub
    for(let k=0;k<n;k++){const a=k*tau/n,b=a+tau/n/2,x=s*1.72;m.tri([x*1.06,0,0],at(b,1.6,x),at(a,5,s*1.42),k%2?red:yellow);m.tri([x*1.06,0,0],at(a,5,s*1.42),at(a-tau/n/2,1.6,x),k%2?[red[0]*.7,red[1]*.7,red[2]*.7]:[yellow[0]*.75,yellow[1]*.75,yellow[2]*.75]);}}
   for(let k=0;k<n;k++){const a=k*tau/n;rod(m,at(a,R,-.9),at(a,R,.9),.09,.09,e,red);if(!q)rod(m,at(a,r,-.85),at(a,r,.85),.05,.05,3,white);}
   rod(m,[-1.75,0,0],[1.75,0,0],1,1,N(12,8,6),red,0,0,0,true);
   m.as(LAMP);const L=N(72,36,24);for(let k=0;k<L;k++)for(const s of [-1,1]){const p=at((k+.5)*tau/L,R+.02,s);bulb(m,...p,.13,k%4===0?[1,.3,.2]:warm);}if(!q)for(let k=0;k<n;k++)for(let i=1;i<6;i++)for(const s of [-1,1])bulb(m,...at(k*tau/n,3.4+i*1.6,s*(1.5-i*.1)),.09,warm);
   K.rim=own(m,'high');}
  { // a gondola, hung up at 0: a round tub with three people under a striped roof
   const n=N(12,8,6),m=new Mesh().as(SHINY);lathe(m,0,0,[[.4,-2.5],[1,-2.2],[1.2,-1.7],[1.22,-1.4]],n,k=>k===1?[[1,1,1],1]:[[.86,.86,.86],1]);m.as(PAINT);if(!q)lathe(m,0,0,[[1.25,-1.42],[1.25,-1.32],[1.1,-1.32]],n,()=>white);lathe(m,0,0,[[0,-1.95],[1.1,-1.95]],N(8,6,5),()=>wood);
   m.as(CLOTH);lathe(m,0,0,[[1.42,-.62],[1.36,-.42],[.1,.12]],n,(k,i)=>i%2?[[1,1,1],1]:white);m.as(PAINT);for(let k=0;k<3;k++){const a=k*tau/3+.5;rod(m,[Math.sin(a)*1.14,-1.4,Math.cos(a)*1.14],[Math.sin(a)*1.2,-.45,Math.cos(a)*1.2],.035,.035,3,white);}if(!q)m.ball(0,.1,0,.15,.15,.15,gold,0,0,0,q?4:6,q?2:4);
   for(let k=0;k<N(3,2,1);k++){const a=k*tau/N(3,2,1)+.9;rider(m,Math.sin(a)*.62,-1.72,Math.cos(a)*.62,a,q?2:1,{skin:k,hat:k,up:k===1,shirt:[[.9,.9,.85],[.3,.5,.8],[.9,.6,.2]][k],t:0,legs:0});}
   K.gondola=own(m,!q);}
  { // a horse with its rider and its pole, galloping towards +z; the instance paints saddle and rider
   const m=new Mesh().as(SHINY),cream=rgb('#e6dcc6'),mane=rgb('#7a4a22'),n=N(8,6,5),e=N(4,3,3),hoof=rgb('#3a2a1c');
   rod(m,[0,1.02,-.62],[0,1.08,.5],.24,.25,n,cream,0,0,0);if(q>1){rod(m,[0,1.02,-.62],[0,1,-.84],.24,.06,n,cream);rod(m,[0,1.08,.5],[0,1.06,.7],.25,.08,n,cream);}else m.ball(0,1.02,-.62,.24,.25,.2,cream,0,0,0,n,q?3:4).ball(0,1.08,.5,.25,.26,.2,cream,0,0,0,n,q?3:4);
   rod(m,[0,1.16,.5],[0,1.72,.86],.19,.12,n,cream);rod(m,[0,1.74,.8],[0,1.52,1.24],.135,.075,n,cream,0,0,0,true);for(const s of [-1,1])m.tri([s*.03,1.82,.8],[s*.1,1.8,.78],[s*.07,1.98,.8],cream);
   for(const [s,z,k,f] of [[-1,.5,.42,.18],[1,.5,.2,.34],[-1,-.62,-.3,-.2],[1,-.62,-.1,-.42]]){const a=[s*.13,.95,z],b=[s*.13,.6,z+k],c=[s*.13,.26,z+f];if(q>1){rod(m,a,[c[0],c[1]-.08,c[2]],.09,.05,3,cream);continue;}rod(m,a,b,.09,.06,e,cream);rod(m,b,c,.055,.045,e,cream);if(!q)rod(m,c,[c[0],c[1]-.08,c[2]+.02],.06,.065,e,hoof,0,0,0,true);}
   m.as(CLOTH);for(let k=0;k<(q?2:5);k++){const w=q?2:5,a=k/w,b=(k+1)/w,p=t=>[0,mix(1.3,1.88,t),mix(.36,.7,t)];m.quad(p(a),p(b),[0,p(b)[1]+.08,p(b)[2]-.16],[0,p(a)[1]+.02,p(a)[2]-.2],mane);}if(q<2)rod(m,[0,1.15,-.8],[0,1.1,-1.08],.05,.08,e,mane);rod(m,[0,1.1,-1.08],[0,.62,-1.2],.08,.015,e,mane);
   m.box(-.255,.98,-.32,.255,1.3,.2,[1,1,1],1,0,0,.72);m.as(SHINY);rod(m,[0,-1,.34],[0,3.4,.34],.03,.03,q?3:5,gold);rider(m,0,1.36,-.08,0,q?2:0,{skin:1,hat:3,up:0,shirt:[.95,.95,.95],t:1});
   K.horse=own(m,false);}
  { // a chair on its chains, hung up at 0. Its owner looks towards +x, and out is +z
   const L=swing.L,chains=m=>{m.as(PAINT);for(const x of [-.22,.24]){rod(m,[x*.6,0,0],[x,-L+(q?0:.75),0],.018,.018,3,steel);if(!q)for(const s of [-1,1])rod(m,[x,-L+.75,0],[x,-L,s*.26],.02,.02,3,steel);}return m;},m=chains(new Mesh());
   m.as(SHINY).box(-.28,-L-.06,-.27,.24,-L,.27,[1,1,1],1).quad([-.28,-L,-.27],[-.28,-L,.27],[-.34,-L+.45,.25],[-.34,-L+.45,-.25],[1,1,1],1);rider(m,-.06,-L+.08,0,Math.PI/2,q||1,{skin:0,hat:1,hold:1,shirt:[.9,.9,.9],t:1});K.chair=own(m,'high');
   const u=chains(new Mesh());u.as(SHINY).box(-.28,-L-.06,-.27,.24,-L,.27,[1,1,1],1);rider(u,-.06,-L+.08,0,Math.PI/2,q||1,{skin:3,hat:2,up:1,shirt:[.9,.9,.9],t:1});K.chair2=own(u,!q);}
  { // what turns of the merry-go-round: the floor, the middle with its mirrors, and the roof
   const {r,eave,top}=ride,n=N(24,16,12),m=new Mesh().as(PLANKS);lathe(m,0,0,[[r,.12],[r,.5],[0,.5]],n,k=>k?wood:red);m.as(PAINT);if(!q)lathe(m,0,0,[[r+.04,.42],[r+.04,.54],[r-.3,.54]],n,()=>gold);
   lathe(m,0,0,[[1.35,.5],[1.35,1],[1.15,1.05],[1.15,3.3],[1.6,3.9],[1.6,eave]],N(12,12,6),(k,i)=>k===2?i%2?rgb('#9fb6bd'):gold:k===0?blue:i%2?red:white);
   m.as(CLOTH);const R=r+.55;lathe(m,0,0,[[R,eave+.05],[R*.62,eave+1.35],[R*.26,eave+2.35],[.12,top]],n,(k,i)=>i%2?white:red);lathe(m,0,0,[[R*.97,eave+.02],[.2,eave+1.1]],q?8:12,()=>rgb('#c9a86a')); // the lining
   for(let i=0;i<n;i++){const P=(e,y,f=1)=>{const a=e*tau/n;return [Math.sin(a)*R*f,y,Math.cos(a)*R*f];},c=paint[i%6];m.as(PAINT).quad(P(i,eave-.05,1.005),P(i+1,eave-.05,1.005),P(i+1,eave+.5,1.03),P(i,eave+.5,1.03),i%2?blue:white).as(CLOTH).tri(P(i,eave-.02,1.005),P(i+1,eave-.02,1.005),P(i+.5,eave-.5,1.005),i%2?yellow:red);
    m.as(LAMP);bulb(m,...P(i,eave+.52,1.04),.09,warm);if(!q)bulb(m,...P(i+.5,eave+.2,1.03),.06,[1,.4,.2]);}
   m.as(SHINY);rod(m,[0,top-.1,0],[0,top+1.6,0],.05,.03,4,gold);m.ball(0,top+.1,0,.24,.24,.24,gold,0,0,0,q?6:10,q?4:6);K.roof=own(m,'high');}
  { // the hat of the swing chairs: it goes up and turns
   const n=N(28,14,14),m=new Mesh().as(PAINT),R=swing.r+.75;lathe(m,0,0,[[.9,-.9],[1.1,-.2],[R*.96,0],[R,.12],[R,.95],[R*.9,1.05],[1.4,1.75],[.7,2.5],[.12,3]],n,(k,i)=>k<2?gold:k===2?rgb('#d8c08a'):k<5?(i>>(q?0:1))%2?blue:white:k===5?i%2?yellow:red:k===8?gold:i%2?white:blue);
   m.as(LAMP);for(let i=0;i<n;i++){const a=i*tau/n;bulb(m,Math.sin(a)*(R+.05),.16,Math.cos(a)*(R+.05),.09);if(q<2)bulb(m,Math.sin(a+.1)*(R+.05),.92,Math.cos(a+.1)*(R+.05),.09,[1,.35,.25]);}m.as(SHINY).ball(0,3.1,0,.28,.28,.28,gold,0,0,0,q?6:9,q?4:6);K.hat=own(m,'high');}
  { // a cone of paper with a pompom, for whoever has come in fancy dress
   const m=new Mesh().as(CLOTH);rod(m,[0,0,0],[0,.42,-.03],.125,.012,q?5:9,[1,1,1],1);if(q<2)for(let k=0;k<3;k++)m.ball(Math.sin(k*2.1+.4)*.085,.12+k*.09,.02+Math.cos(k*2.1+.4)*(.09-k*.02),.028,.028,.028,white,0,0,0,4,3);m.ball(0,.44,-.03,.05,.05,.05,white,0,0,0,q?4:6,q?3:4);K.cone=workshop.moving(m,{shadow:false});}
  return K;}

 // ---- Room is made: two trees, and the hedge where one now goes in from the lawn.
 workshop.clear([-434,-496.1,2],['trees']);workshop.clear([-459.3,-532.7,2],['trees']);
 workshop.clear((x,z)=>x>-452&&x<-438&&z>-539&&z<-530||posts.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.2)||Math.hypot(x+429,z+517)<4||Math.hypot(x-korv.x,z-korv.z)<3||Math.hypot(x-clown.x,z-clown.z)<5.5,['lamps','benches','things','walls']);
 // ---- What stands still.
 const lamps=[];
 const stood=[],legs=m=>{ // the legs of the wheel, which are seen from as far off as the wheel is: alone from there, and nearer by as a part of all the rest
  put(m,wheel.x,0,wheel.z,wheel.yaw,m=>{const Y=wheel.Y;m.as(PAINT);for(const s of [-1,1]){for(const w of [-1,1]){rod(m,[s*3.4,.3,w*6.8],[s*1.95,Y+.1,w*.25],.34,.24,6,white);m.as(CONCRETE).box(s*3.4-.8,0,w*6.8-.8,s*3.4+.8,.5,w*6.8+.8,rgb('#8f8c84')).as(PAINT);}
    for(const [y,w] of [[4.2,5.15],[9,3.15]])rod(m,[s*mix(3.4,1.95,y/Y),y,-w],[s*mix(3.4,1.95,y/Y),y,w],.12,.12,4,red);rod(m,[s*2.98,4.2,-5.15],[s*2.55,9,3.15],.06,.06,3,white);rod(m,[s*2.98,4.2,5.15],[s*2.55,9,-3.15],.06,.06,3,white);rod(m,[s*1.7,Y,0],[s*2.35,Y,0],.62,.62,10,gold,0,0,0,true);}});
 };stood[0]=workshop.still(legs,{far:[430,330,260]});
 // What the wheel and the two roofs throw on the ground looks much the same however far they have turned: below the highest level it lies with the shadows of all that stands still, which costs nothing (far: never seen itself).
 const shadows=workshop.still(m=>{put(m,wheel.x,wheel.Y,wheel.z,wheel.yaw,m=>{const at=(a,q,x)=>[x,-Math.cos(a)*q,Math.sin(a)*q];for(const s of [-.85,.85])for(let k=0;k<24;k++)rod(m,at(k*tau/24,wheel.R,s),at((k+1)*tau/24,wheel.R,s),.13,.13,3,white);for(let k=0;k<wheel.n;k++)rod(m,[0,0,0],at(k*tau/wheel.n,wheel.R,0),.12,.09,3,white);});
  lathe(m,ride.x,ride.z,[[ride.r+.55,ride.eave],[.12,ride.top]],14,()=>white);lathe(m,swing.x,swing.z,[[1,8.1],[swing.r+.75,9.1],[swing.r+.75,9.9],[.12,12]],14,()=>white);},{far:-1e4});
 function tentAt(q){const {r,wall,top}=tent;if(q>r+.5)return -1;for(const [a,y0,b,y1] of tentRoof)if(q<=a&&q>=b)return mix(y0,y1,(a-q)/(a-b));return top;}
 const tentRoof=[[tent.r+.5,tent.wall-.1,4.7,5.6],[4.7,5.6,2,8.3],[2,8.3,.18,tent.top]];
 stood[1]=workshop.still(m=>{legs(m);
  const q=fastest?2:fast?1:0,N=(a,b,c)=>[a,b,c][q];
  // The high striker: a plate like a target, and a tower painted from green to red with the metres on it.
  put(m,kraft.x,0,kraft.z,kraft.yaw,m=>{
   const {H,low,bell}=kraft,tone=['#3f8f3c','#7da32c','#e0b11e','#dc7a1c','#c8322c'].map(rgb),n=N(28,20,14);
   put(m,0,0,5.6,0,m=>{m.as(PAINT);lathe(m,0,0,[[kraft.pad+.55,0],[kraft.pad+.4,.35],[kraft.pad+.1,.42]],n,(k,i)=>i%2?red:white);lathe(m,0,0,[[kraft.pad+.1,.42],[kraft.pad+.1,.62],[2.3,.66],[1.5,.68],[.75,.7],[0,.72]],n,k=>[dark,red,white,red,white][k]);});
   m.as(PAINT).box(-1.7,0,-1.1,1.7,.5,1.1,red).box(-1.45,.5,-.9,1.45,1,.9,white).box(-.55,.25,.9,.55,.42,3,dark); // the lever goes under the plate
   for(let k=0;k<5;k++){const y0=mix(1,H-1.9,k/5),y1=mix(1,H-1.9,(k+1)/5);m.box(-1.05,y0,-.35,1.05,y1,.12,tone[k]);}
   m.as(PLANKS);for(const s of [-1,1])m.box(s*1.05-.12,1,-.42,s*1.05+.12,H-1.4,.22,white);m.as(SHINY).box(-.12,1,.12,-.04,bell-.4,.2,steel).box(.04,1,.12,.12,bell-.4,.2,steel).as(PAINT);
   for(let k=1;k<=4;k++){const y=mix(low,bell-.7,k/4);m.box(-.95,y-.05,.13,-.35,y+.05,.17,white).box(.35,y-.05,.13,.95,y+.05,.17,white);const Y=y-(k>3?1.65:1.4),z=k>3?1.25:1.05;if(q<2)letters(m,String(k*10),.03,Y-.04,.21,z,dark,1.75);letters(m,String(k*10),0,Y,.225,z,k>3?yellow:white,1.05);}
   m.box(-1.9,H-1.75,-.45,1.9,H-1.45,.3,gold);for(const s of [-1,1])m.box(s*1.75-.13,H-1.45,-.2,s*1.75+.13,H+.75,.1,gold);m.box(-1.9,H+.7,-.3,1.9,H+1.05,.25,red);
   put(m,0,H+1.05,-.03,0,m=>{m.as(PAINT).box(-2.5,0,-.12,2.5,1.75,.12,blue);letters(m,'STARK?',0,.32,.15,1.12,yellow,1);letters(m,'STARK?',0,.32,-.15,1.12,yellow,1,-1);m.as(LAMP);if(q<2)for(let k=0;k<11;k++)for(const y of [.1,1.65])bulb(m,-2.35+k*.47,y,.17,.08);
    m.as(SHINY);for(let k=0;k<5;k++){const a=k*tau/5,P=(b,r)=>[Math.sin(b)*r,2.65+Math.cos(b)*r,0];for(const z of [-.22,.22])m.tri([0,2.65,z],P(a,1),P(a+tau/10,.42),yellow).tri([0,2.65,z],P(a-tau/10,.42),P(a,1),yellow);}});});
  // The tent.
  put(m,tent.x,0,tent.z,tent.yaw,m=>{const n=N(24,18,12),{r,wall,top}=tent,look=(k,i)=>i%2?white:red;m.as(CLOTH);lathe(m,0,0,[[r,0],[r,wall]],n,look,tau/n/2);lathe(m,0,0,[[r+.5,wall-.1],[4.7,5.6],[2,8.3],[.18,top]],n,look,tau/n/2);
   for(let i=0;i<n;i++){const P=(e,y)=>{const a=(e+.5)*tau/n;return [Math.sin(a)*(r+.52),y,Math.cos(a)*(r+.52)];};m.tri(P(i,wall-.08),P(i+1,wall-.08),P(i+.5,wall-.75),i%2?blue:yellow);}
   m.as(PAINT);const f=r+.06;m.quad([-1.5,0,f*.985],[1.5,0,f*.985],[1.5,2.6,f*.985],[-1.5,2.6,f*.985],[.02,.014,.018]).tri([-1.5,2.6,f*.985],[1.5,2.6,f*.985],[0,3.3,f*.985],[.02,.014,.018]);m.as(CLOTH);for(const s of [-1,1])m.tri([s*1.7,0,f+.1],[s*1.7,3.1,f+.05],[s*.2,3.15,f+.12],yellow).tri([s*1.7,0,f+.1],[s*1.25,1.4,f+.25],[s*1.7,3.1,f+.05],yellow);
   m.as(PAINT).box(-2.6,3.5,f+.55,2.6,4.8,f+.72,blue);letters(m,'CIRKUS',0,3.75,f+.74,.82,yellow,1);for(const s of [-1,1])m.box(s*2.5-.06,0,f+.55,s*2.5+.06,3.5,f+.7,gold);m.as(SHINY).ball(0,top+.1,0,.3,.3,.3,gold,0,0,0,8,5);rod(m,[0,top,0],[0,top+2.6,0],.05,.03,4,gold);for(let k=0;k<4;k++){const a=k*tau/4+tau/8;rod(m,[Math.sin(a)*(r+.5),0,Math.cos(a)*(r+.5)],[Math.sin(a)*(r+.5),wall+1.9,Math.cos(a)*(r+.5)],.06,.04,4,gold);}});
  // The clown one walks in through. Its eyes, its nose and its pupils are put there anew for every picture.
  put(m,clown.x,0,clown.z,clown.yaw,m=>{const n=N(24,16,12),skin=rgb('#f0b98f'),lip=rgb('#c02a22'),pale=rgb('#efe9dc'),A=(u,a,b,p=1)=>{const s=Math.sin(u*Math.PI),c=Math.cos(u*Math.PI);return [a*Math.sign(c)*Math.abs(c)**.75,b*s**p];};
   const band=(a,b,z,col)=>{for(let i=0;i<n;i++){const p=A(i/n,...a),q=A((i+1)/n,...a),r=A((i+1)/n,...b),s=A(i/n,...b);m.quad([p[0],p[1],z],[q[0],q[1],z],[r[0],r[1],z],[s[0],s[1],z],col);}},edge=(a,z0,z1,col)=>{for(let i=0;i<n;i++){const p=A(i/n,...a),q=A((i+1)/n,...a);m.quad([p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1],[p[0],p[1],z1],col);}};
   const mouth=[2.55,3.9,.8],lips=[3.05,4.5,.8],muzzle=[3.75,5.35,.85],face=[4.5,9.3,.8];m.as(SHINY);for(const z of [-.4,.4])band(mouth,face,z,z<0?blue:skin);edge(mouth,-.4,.4,lip);edge(face,-.4,.4,skin);band(lips,muzzle,.44,pale);edge(muzzle,.4,.44,pale);m.as(SHINY);band(mouth,lips,.62,lip);edge(lips,.4,.62,lip);edge(mouth,.4,.62,lip);
   m.as(PAINT);for(const s of [-1,1]){m.ball(s*3.35,3.9,.4,.62,.62,.14,rgb('#dd7a6a'),0,0,0,N(12,9,7),4).ball(s*1.5,6.7,.4,.92,1.25,.16,pale,0,0,0,N(14,10,8),5);m.tri([s*1.5-.42,7.8,.5],[s*1.5+.42,7.8,.5],[s*1.5,8.8,.42],blue).tri([s*1.5-.34,5.6,.5],[s*1.5+.34,5.6,.5],[s*1.5,4.9,.5],blue);
    m.as(CLOTH);for(const [x,y,r] of [[4.6,6.2,1.15],[5,7.6,1.3],[4,8.7,1.1],[4.9,4.9,.85]])m.ball(s*x,y,0,r,r,.85,rgb('#d9571c'),0,0,0,N(9,7,5),N(6,4,3));m.as(PAINT);}
   put(m,.5,8.9,0,0,m=>{m.as(PAINT);rod(m,[0,0,0],[0,.18,0],2.1,2.1,N(16,12,8),rgb('#2f7a3c'),0,0,0,true);rod(m,[0,.1,0],[.1,1.7,0],1.35,1.2,N(16,12,8),rgb('#2f7a3c'),0,0,0,true);rod(m,[0,.2,0],[.03,.6,0],1.38,1.34,N(16,12,8),yellow);m.as(CLOTH);if(q<2)for(let k=0;k<5;k++){const a=k*tau/5;m.ball(-.9+Math.sin(a)*.3,1.2+Math.cos(a)*.3,1.25,.22,.22,.08,pale,0,0,0,6,3);}m.ball(-.9,1.2,1.32,.2,.2,.1,yellow,0,0,0,6,4);});
   m.as(PAINT);for(const s of [-1,1])rod(m,[s*5.2,0,-.3],[s*5.2,11.6,-.3],.13,.1,5,gold);m.box(-5.2,11.3,-.42,5.2,13,-.2,red);for(const e of [1,-1]){if(!q)letters(m,'KARNEVAL',.05*e,11.55,-.31+e*.125,1.1,dark,1.3,e);letters(m,'KARNEVAL',0,11.6,-.31+e*.14,1.1,yellow,1,e);};m.as(LAMP);if(q<2)for(let k=0;k<18;k++)for(const y of [11.42,12.88])bulb(m,-5+k*.588,y,-.14,.09);});
  // Candyfloss: a round kiosk (the floss on its roof is alive and is drawn below), hot dogs, and darts with a teddy to win.
  const round=(x,z,yaw,a,b,more)=>put(m,x,0,z,yaw,m=>{const n=N(16,12,8);m.as(PLANKS);lathe(m,0,0,[[1.55,0],[1.55,1.05],[1.75,1.05],[1.75,1.15],[0,1.15]],n,(k,i)=>k>0?white:i%2?a:b);m.as(PAINT);for(let k=0;k<4;k++){const t=k*tau/4+tau/8;rod(m,[Math.sin(t)*1.5,1.1,Math.cos(t)*1.5],[Math.sin(t)*1.5,2.7,Math.cos(t)*1.5],.05,.05,4,white);}m.as(CLOTH);lathe(m,0,0,[[2.15,2.55],[1.1,3.3],[.2,3.6]],n,(k,i)=>i%2?a:b);
   for(let i=0;i<n;i++){const P=(e,y)=>[Math.sin(e*tau/n)*2.17,y,Math.cos(e*tau/n)*2.17];m.tri(P(i,2.57),P(i+1,2.57),P(i+.5,2.2),i%2?b:a);}more&&more(m);});
  round(floss.x,floss.z,0,pink,white,m=>{m.as(PLANKS);rod(m,[0,3.4,0],[0,4.7,0],.1,.28,N(8,6,5),white);});
  round(korv.x,korv.z,korv.yaw,yellow,red,m=>{ // a hot dog as long as a car
   m.as(PLASTER);const n=N(9,7,5),bun=rgb('#c98b45'),dog=rgb('#a83a24'),S=N(8,6,4),P=(t,y,r)=>[(t-.5)*3.6,y+1.1*(t-.5)**2,r];for(const s of [-1,1])for(let k=0;k<S;k++){const a=k/S,b=(k+1)/S,w=t=>.3*Math.sin(Math.PI*(.12+.76*t))**.5;rod(m,P(a*.86+.07,3.75,s*.24),P(b*.86+.07,3.75,s*.24),w(a),w(b),n,bun,0,0,0,k===S-1);}
   m.as(SHINY);for(let k=0;k<S;k++){const w=t=>.25*Math.min(1,.45+4*Math.min(t,1-t));rod(m,P(k/S,4.02,0),P((k+1)/S,4.02,0),w(k/S),w((k+1)/S),n,dog,0,0,0,k===S-1);}for(let k=0;k<14;k++){const a=k/14*.8+.1,b=(k+1)/14*.8+.1;rod(m,P(a,4.27,k%2?.12:-.12),P(b,4.27,k%2?-.12:.12),.055,.055,q?3:5,yellow);}});
  put(m,pil.x,0,pil.z,pil.yaw,m=>{m.as(PLANKS).box(-2.6,0,-1.4,2.6,3.1,-1.2,blue).box(-2.6,0,-1.3,-2.45,2.7,1,blue).box(2.45,0,-1.3,2.6,2.7,1,blue).box(-2.6,0,.8,2.6,1,1.05,yellow).box(-2.7,1,.6,2.7,1.1,1.2,white).as(CLOTH);const n=N(12,10,8);
   for(let i=0;i<n;i++){const a=-2.8+5.6*i/n,b=-2.8+5.6*(i+1)/n,c=i%2?white:blue;m.quad([a,3.35,-1.5],[b,3.35,-1.5],[b,2.65,1.5],[a,2.65,1.5],c).tri([a,2.65,1.5],[b,2.65,1.5],[(a+b)/2,2.25,1.52],i%2?red:yellow);}});
  // The post in the middle of the swing chairs, and the floor under both rides.
  put(m,swing.x,0,swing.z,0,m=>{m.as(PLANKS);lathe(m,0,0,[[3.4,0],[3.4,.25],[0,.25]],N(20,14,10),k=>k?wood:blue);m.as(PAINT);lathe(m,0,0,[[1.5,.25],[1.5,1.6],[.75,2.2],[.55,10.4]],N(12,8,6),(k,i)=>k<1?i%2?red:yellow:k<2?gold:i%2?white:red);});
  // Posts for the pennants, with a ball on top, and the ropes between them.
  m.as(PAINT);for(const [x,z] of posts){rod(m,[x,0,z],[x,POST+.2,z],.09,.07,N(6,5,4),white);for(let k=0;k<3;k++)m.box(x-.11,.8+k*1.7,z-.11,x+.11,1.3+k*1.7,z+.11,red);m.as(SHINY).ball(x,POST+.35,z,.2,.2,.2,gold,0,0,0,q?5:8,q?3:5).as(PAINT);}
  for(const [a,b] of lines){const n=Math.round(Math.hypot(posts[a][0]-posts[b][0],posts[a][1]-posts[b][1])/(q?4:2.6));let was=null;for(let k=0;k<=n;k++){const p=rope_(a,b,k/n);if(was)rod(m,was,p,.018,.018,3,dark);was=p;if(k&&k<n)m.as(LAMP),bulb(m,p[0],p[1]-.09,p[2],.1,[warm,[1,.35,.25],[.45,.9,.4],[.4,.65,1]][k%4]),m.as(PAINT);}}
  // The cannons, short and fat, with stars.
  for(const [k,[x,z]] of cannons.entries())put(m,x,0,z,cannonYaw(k),m=>{const at=t=>[0,.4+1.3*t,-.45+1.35*t],n=N(12,8,6),c=[blue,red][k%2];m.as(PAINT);rod(m,at(0),at(.45),.44,.38,n,c);rod(m,at(.45),at(.55),.4,.4,n,white);rod(m,at(.55),at(.9),.37,.34,n,c);rod(m,at(.9),at(1),.36,.5,n,yellow);rod(m,at(1),at(.97),.5,.36,n,yellow);rod(m,at(.97),at(.96),.36,0,n,dark);m.ball(0,.4,-.45,.44,.44,.44,c,0,0,0,n,N(6,4,4));if(!q)m.ball(0,.1,-.8,.14,.14,.14,yellow,0,0,0,6,3);for(const s of [-1,1])m.wheel(s*.45,.38,-.05,.38,.12,s,dark,yellow,N(12,7,5));});
 },{far:[250,200,150]});
 function rope_(a,b,t){const [x,z]=posts[a],[u,w]=posts[b],l=Math.hypot(x-u,z-w);return [mix(x,u,t),POST-(.35+l*.045)*4*t*(1-t),mix(z,w,t)];}
 function cannonYaw(k){const [x,z]=cannons[k];return Math.atan2(C[0]-x,C[1]-z)+(k%2?.5:-.5);}

 // ---- What can be flown into and does not move.
 for(const [x,z] of posts)workshop.block('vimpel',x,z,0,.1,0,0,POST+.5);
 for(const s of [-1,1]){const [x,z]=turned(clown,s*3.6,0);workshop.block('clown',x,z,clown.yaw,1.05,.45,0,6);const [u,w]=turned(clown,s*4.9,0);workshop.block('clown',u,w,clown.yaw,.8,.7,4.2,9.2);}workshop.block('clown',clown.x,clown.z,clown.yaw,2.9,.45,4,10.6);workshop.block('clown',clown.x,clown.z,clown.yaw,5.3,.2,11.2,13);
 workshop.block('kraft',kraft.x,kraft.z,kraft.yaw,1.7,1.1,0,1);workshop.block('kraft',kraft.x,kraft.z,kraft.yaw,1.2,.4,1,kraft.H-1.7);workshop.block('kraft',kraft.x,kraft.z,kraft.yaw,2.5,.3,kraft.H-1.8,kraft.H+3.4);workshop.block('kraft',kraft.px,kraft.pz,0,kraft.pad+.3,0,0,.7);
 for(const o of [floss,korv]){workshop.block('kiosk',o.x,o.z,0,1.7,0,0,1.15);workshop.block('kiosk',o.x,o.z,0,1.7,0,2.5,3.5);}workshop.block('kiosk',korv.x,korv.z,korv.yaw,1.9,.5,3.5,4.6);workshop.block('kiosk',floss.x,floss.z,0,1.1,0,4.4,7);
 {const [x,z]=turned(pil,0,-1.3);workshop.block('pilbod',x,z,pil.yaw,2.6,.15,0,3.2);const [u,w]=turned(pil,0,.9);workshop.block('pilbod',u,w,pil.yaw,2.6,.25,0,1.1);workshop.block('pilbod',pil.x,pil.z,pil.yaw,2.8,1.5,2.7,3.35);}
 // ---- What is going on. The rides are turned a little further in every step; where they have been the last seconds is kept for the replay, which shows moments that have passed.
 let S;const KEEP=700,was={t:new Float64Array(KEEP),v:Array.from({length:KEEP},()=>new Float32Array(4)),n:0},fresh=()=>{S={car:0,carV:.5,mood:0,until:0,sw:0,swV:0,boost:0,puck:null,rung:-99,shots:[],next:4,serial:0,mess:[],last:new Map(),side:null,gate:null,honk:-99,floss:-99,teddy:-99,pop:new Map(),sway:new Map(),free:-99,through:-99,said:3,cheer:-99,best:save.num('kraft'),tried:false,hint:0,scares:[],known:new Set(),clock:0};was.n=0;};fresh();
 const now=[0,0,0,0];
 function lookBack(){ // how far the rides had turned at the moment that is shown
  now[0]=S.car;now[1]=S.sw;now[2]=S.swV;now[3]=S.carV;const n=was.n;if(!n||elapsed>=was.t[(n-1)%KEEP]-.001)return;
  let k=n-1;const low=Math.max(0,n-KEEP);while(k>low&&was.t[k%KEEP]>elapsed)k--;const v=was.v[k%KEEP];for(let i=0;i<4;i++)now[i]=v[i];}
 const turn=()=>elapsed*tau/wheel.turn;
 function gondola(k,o=[0,0,0]){const a=turn()+k*tau/wheel.n,z=wheel.R*Math.sin(a);o[0]=wheel.x+z*wheel.s;o[1]=wheel.Y-wheel.R*Math.cos(a);o[2]=wheel.z+z*wheel.c;return o;}
 // The swing chairs: how high the hat has gone, and how far out the chairs swing at that speed.
 const lift=v=>5.75+4*hush(Math.abs(v)/1.05),flung=v=>{let f=.3;for(let k=0;k<9;k++)f+=(Math.atan(v*v*(swing.r+swing.L*Math.sin(f))/9.81)-f)*.6;return f;};
 function chair(k,o){const f=o.f,a=now[1]+k*tau/swing.n,r=swing.r+swing.L*Math.sin(f);o.x=swing.x+Math.sin(a)*r;o.z=swing.z+Math.cos(a)*r;o.y=lift(now[2])-.1-swing.L*Math.cos(f);return o;}
 const horses=(()=>{const l=[];for(let k=0;k<8;k++)l.push([k*tau/8,5.05,k,k<7?2:1]);for(let k=0;k<5;k++)l.push([k*tau/5+.3,3.1,k+8,k<3?1:0]);return l;})(); // [where on the floor, how far out, number, the lowest level of graphics that has it]
 const horseUp=k=>.52+.34*Math.sin(now[0]*4.2+k*2.1);
 const roofY=r=>{const R=ride.r+.55,e=ride.eave;return r>R?-1:r>R*.62?mix(e+1.35,e+.05,(r-R*.62)/(R*.38)):r>R*.26?mix(e+2.35,e+1.35,(r-R*.26)/(R*.36)):mix(ride.top,e+2.35,r/(R*.26));};
 // The duck: up as high as the bird was above the plate, and down again. Whoever rings the bell gets a parachute.
 const G=15,topOf=p=>(kraft.bell-1.2-kraft.low)*Math.min(1,p.fall/FULL),upFor=p=>p.ring?(p.v-Math.sqrt(p.v*p.v-2*G*topOf(p)))/G:p.v/G;
 function duck(o){
  o.y=kraft.low;o.chute=0;o.lit=0;const p=S.puck;if(!p)return o;const t=elapsed-p.t;if(t<0)return o;const h=topOf(p),up=p.up;
  if(t<up){o.y=kraft.low+p.v*t-G*t*t/2;o.lit=o.y;return o;}
  if(p.ring){const q=t-up;o.lit=q<6?99:0;if(q<.9){o.y=kraft.low+h-.5*Math.abs(Math.sin(q*11))*Math.exp(-q*4);return o;}o.y=Math.max(kraft.low,kraft.low+h-(q-.9)*2.3);o.chute=o.y>kraft.low?hush((q-.9)*2.5):0;return o;}
  const q=t-up,fall=Math.sqrt(2*h/10);o.lit=q<2.2?kraft.low+h:0;if(q<fall)o.y=kraft.low+h-5*q*q;else{const b=q-fall,v=Math.min(3.2,h*.4),T=2*v/10;if(b<T)o.y=kraft.low+v*b-5*b*b;}return o;}
 const puckNow={},noisy=(r=140)=>clamp(1-Math.hypot(bird.x-C[0],bird.z-C[1],bird.y*.6)/r,0,1);
 const once=(id,gap)=>{if(elapsed-(S.last.get(id)??-99)<gap)return false;S.last.set(id,elapsed);return true;};
 function fire(k){S.shots.push({k,t:elapsed,n:++S.serial});if(S.shots.length>24)S.shots.shift();const g=noisy();if(g>0){burst({from:900,to:70,gain:.55*g,dur:.3});tone(150,46,.22,'triangle',.12*g);}}
 function party(x,y,z,n,up,wide){S.shots.push({x,y,z,t:elapsed,n:++S.serial,many:n,up,wide});}

 // The plate has been hit, from so many metres up.
 function strike(fall,p){
  const q=S.puck,busy=q&&elapsed-q.t<q.up+(q.ring?1:.5);if(busy)return;S.tried=true;
  const ring=fall>=FULL,r=S.puck={t:elapsed,fall:Math.max(2.5,fall),ring};r.v=Math.sqrt(2*G*topOf(r))*(ring?1.16:1);r.up=upFor(r);
  award(ring?100:20,'KRAFTMÄTAREN',p,.7,[kraft.px,2.5,kraft.pz]);shake=Math.max(shake,.12);burst({from:500,to:60,gain:.7,dur:.2});tone(95,48,.2,'triangle',.2);tone(240,240+1150*Math.min(1,fall/FULL),r.up,'triangle',.07);if(!ring)tone(240+1100*fall/FULL,200,Math.sqrt(topOf(r)/5),'triangle',.045,r.up);r.told=false;}
 function topped(r){
  const m=Math.round(r.fall),[bx,bz]=turned(kraft,0,.6);r.told=true;
  if(!r.ring){bubble(bx,kraft.low+topOf(r)+1.8,bz,m+' M: '+(m<8?'MES!':m<17?'KYCKLING!':m<26?'LITEN MÅS!':m<34?'STOR MÅS!':'ÅH, NÄSTAN!'));tone(620,430,.09,'square',.04);tone(560,380,.11,'square',.04,.11);return;}
  const best=m>S.best;if(best){S.best=m;save.put('kraft',m);}S.rung=S.cheer=elapsed;slowmo=Math.max(slowmo,.3);shake=Math.max(shake,.3);run.kraft=(run.kraft||0)+1;
  for(const [f,g,l] of [[523,.13,2.6],[1046,.07,2.2],[1244,.06,1.7],[1568,.05,1.3],[2637,.03,.8]])for(const t of [0,.42,.84])tone(f,f*.997,l-t,'sine',g*(1-t*.6),t);burst({type:'bandpass',from:2600,to:900,q:1.1,gain:.4,attack:.002,dur:.08});
  banner('KLONG!',best?m+' meter. Nytt rekord!':m+' meter. Starkast i hela Lund!','fest',3.2);party(bx,kraft.bell,bz,120,6,6);for(let k=0;k<4;k++)fire(k);fanfare(true);}
 // Something that has been hit says so, but not for every drop of a long spray.
 function told(id,label,base,p,at,text,gap=1.6){if(!once(id,gap))return false;award(base,label,p,at[1],at);bubble(at[0],at[1]+1,at[2],text);return true;}
 const stick=m=>{S.mess.push(m);if(S.mess.length>(fastest?18:40))S.mess.shift();};
 const pickOne=l=>l[(S.serial+=1)%l.length];
 // Every step, before the drops move on: has one of them come upon something here?
 function catchDrops(){
  if(Math.hypot(bird.x-C[0],bird.z-C[1])>190||!drops.length)return;let any=false;lookBack();const mine=[],g=[0,0,0];
  for(const p of drops){if(p.lump||p.age<.04)continue;const [x,y,z]=at(p,p.age);if(y>34||Math.abs(x-C[0])>REACH||Math.abs(z-C[1])>REACH)continue;const low=at(p,p.age+1/60)[1],big=p.big?.75:.42,wide=hitRadius(p.alt)*.4;
   const gone=(m,Y=y)=>{p.gone=any=true;if(m)stick({r:big,n:p.seed,t:elapsed,...m});splashAt(x,Y,z,p.big?7:3,p);splat(x,Y,z,p.big);};
   // the plate
   let dx=x-kraft.px,dz=z-kraft.pz,d=Math.hypot(dx,dz);if(low<.8&&d<kraft.pad+.3+wide){gone(d<kraft.pad?{x,y:.74,z,a:0,s:0}:null,.8);strike(p.alt-.7,p);continue;}
   if(y<13){dx=x-tent.x;dz=z-tent.z;d=Math.hypot(dx,dz);const top=tentAt(d);if(y<top){const s=d>4.7?.61:d>2?.78:1.02;gone({x,y:top+.05,z,a:Math.atan2(dx,dz),s},top);told('tent','CIRKUSTÄLTET',25,p,[x,top,z],pickOne(['DET REGNAR IN!','INGÅR DET I NUMRET?','BRAVO!']),2.6);continue;}
    dx=x-ride.x;dz=z-ride.z;d=Math.hypot(dx,dz);const Y=roofY(d);if(y<Y&&y>ride.eave-1){const a=Math.atan2(dx,dz);gone({on:'car',y:Y+.05,d,a:a-now[0],s:d>4.2?.47:d>1.75?.39:.7},Y);spinUp(p);continue;}
    dx=x-swing.x;dz=z-swing.z;d=Math.hypot(dx,dz);const H=lift(now[2]);if(d<swing.r+1&&y<H+1.1&&y>H-1){gone({on:'swing',y:.98+Math.max(0,1.6-d)*.7,d,a:Math.atan2(dx,dz)-now[1],s:.1},H+1);swingUp(p);continue;}
    if(d<10&&y>.6){const o={f:flung(now[2])};let hit=false;for(let k=0;k<swing.n&&!hit;k++){chair(k,o);if(Math.hypot(x-o.x,y-o.y-.4,z-o.z)<1)hit=true;}if(hit){gone(null);swingUp(p);continue;}}
    dx=x-floss.x;dz=z-floss.z;d=Math.hypot(dx,dz);if(d<1.5+wide*.5&&y<7||d<2.2&&y<3.5){gone(d<2.2&&y<3.5?{x,y:mix(3.6,2.65,d/2.2),z,a:Math.atan2(dx,dz),s:.5}:null);if(told('floss','SOCKERVADDEN',30,p,[floss.x,6.2,floss.z],pickOne(['NY SMAK: DUVA!','DET VAR VANILJ!','EXTRA KLIBBIG!']))){S.floss=elapsed;party(floss.x,5.6,floss.z,14,3,2);}continue;}
    dx=x-korv.x;dz=z-korv.z;d=Math.hypot(dx,dz);if(d<2.2+wide*.4&&y<(d<1.9?4.5:3.4)){gone({x,y:d<1.6?4.3:3,z,a:korv.yaw,s:0});told('korv','VARMKORVEN',30,p,[korv.x,5,korv.z],pickOne(['VEM BESTÄLLDE MAJO?','INGEN DRESSING, TACK!','DEN VAR VEGANSK!']));continue;}
    {const s=Math.sin(pil.yaw),c=Math.cos(pil.yaw);dx=x-pil.x;dz=z-pil.z;const u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<2.8+wide*.3&&Math.abs(v)<1.6+wide*.3&&y<3.4){gone({x,y:3.02-v*.23,z,a:pil.yaw,s:.23});if(told('pil','PILKASTNINGEN',30,p,[pil.x,4.6,pil.z],pickOne(['FULLTRÄFF! NALLEN ÄR DIN!','PANG PANG PANG!','DU SKA KASTA PILAR!']),2.2)){S.teddy=elapsed;for(let k=0;k<5;k++){const n=(S.serial*3+k*4)%15;if(elapsed-(S.pop.get(n)??-99)>16){S.pop.set(n,elapsed+k*.11);burst({type:'bandpass',from:2600,to:900,q:.8,gain:.4,dur:.06,delay:k*.11});}}}continue;}}
    {const s=Math.sin(clown.yaw),c=Math.cos(clown.yaw);dx=x-clown.x;dz=z-clown.z;const u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(v)<1.3&&Math.abs(u)<5.6&&y<13.2&&!(Math.abs(u)<2.5&&y<3.9)){gone({x:clown.x+u*c+.5*s,y,z:clown.z-u*s+.5*c,a:clown.yaw,s:1.45});if(told('clown','CLOWNEN',40,p,[clown.x,8,clown.z],pickOne(['TUUUT!','DET KITTLAS!','MIN FINA NÄSA!']),1.4)){S.honk=elapsed;honk();}continue;}}}
   for(let k=0;k<wheel.n;k++){gondola(k,g);const ex=x-g[0],ey=y-g[1]+1,ez=z-g[2];if(ex*ex+ez*ez<2.2&&ey>-1.6&&ey<1.3){gone({on:'gond',k,x:ex,y:.05-Math.hypot(ex,ez)*.35,z:ez,a:Math.atan2(ex,ez),s:.35});S.sway.set(k,elapsed);told('gond','PARISERHJULET',35,p,[g[0],g[1]+.5,g[2]],pickOne(['VI HAR UTSIKT ÖVER DIG!','JAG VILL NER!','TAKET LÄCKER!','ÄR DET SNÖ?']),1.2);break;}}
  }
  if(any)drops=drops.filter(p=>!p.gone);
 }
 function spinUp(p){if(!once('ride',1.5))return;S.mood=(S.mood+1)%4||1;S.until=elapsed+15;award(35,'KARUSELLEN',p,ride.top,[ride.x,ride.top+1,ride.z]);bubble(ride.x,ride.top+2.6,ride.z,[,'FORTARE!','ÄNNU FORTARE!','VARFÖR BAKLÄNGES?'][S.mood]);const g=noisy();for(let k=0;k<3;k++)tone(700+140*k,1250+90*k,.5,'sawtooth',.018*g,.1+.09*k);}
 function swingUp(p){if(!once('swing',1.5))return;S.boost=elapsed+11;award(35,'SLÄNGGUNGAN',p,9,[swing.x,11,swing.z]);bubble(swing.x,12.5,swing.z,pickOne(['HÅLL I MÖSSAN!','MIN SKO!','JAG FLYGER!']));const g=noisy();for(let k=0;k<4;k++)tone(820+130*k,1500,.6,'sawtooth',.016*g,.07*k);}
 function honk(){for(const [t,l] of [[0,.13],[.19,.3]]){tone(247,233,l,'sawtooth',.09,t);tone(311,294,l,'square',.05,t);}}
 {const old=giants;giants=()=>{if(state==='play'&&!racing)catchDrops();return old();};}

 // ---- What the bird can fly into here that moves: the wheel, the roofs (cloth, which throws it up again), the horses and the chairs.
 const cloth={cloth:true,soft:3};
 function fairHit(x,y,z,r){
  if(y>33||Math.abs(x-C[0])>REACH||Math.abs(z-C[1])>REACH)return null;
  {const w=wheel,dx=x-w.x,dz=z-w.z,u=dx*w.c-dz*w.s,v=dx*w.s+dz*w.c;if(Math.abs(u)<4.2+r&&Math.abs(v)<w.R+2.4){
   const h=y-w.Y,far=Math.hypot(h,v),hit=(a,b,c,depth,soft)=>({n:[a*w.c+c*w.s,b,-a*w.s+c*w.c],depth,cause:'Pariserhjulet vann.',soft}),q=Math.sign(far-w.R)||1;
   if(Math.abs(u)<1.05+r&&Math.abs(far-w.R)<.2+r)return hit(0,h/far*q,v/far*q,.2,1.3);
   if(Math.abs(u)<1.9+r&&far<1.1+r)return hit(Math.sign(u)||1,0,0,.2,1);
   if(far<w.R&&Math.abs(Math.abs(u)-mix(1.7,.85,far/w.R))<.12+r){const a=wrap(Math.atan2(v,-h)-turn(),tau/w.n),off=Math.min(a,tau/w.n-a)*far;if(off<.1+r)return hit(Math.sign(u)||1,0,0,.25,1.3);}
   const g=[0,0,0];for(let k=0;k<w.n;k++){gondola(k,g);const a=x-g[0],b=y-g[1]+1.1,c=z-g[2],l=Math.hypot(a,b*.9,c);if(l<1.35+r)return {n:[a/l,b/l,c/l],depth:1.35+r-l,cause:'Gondolen vann.',soft:1.4};}
   if(y<w.Y)for(const s of [-1,1])for(const e of [-1,1]){const t=y/w.Y,a=u-s*mix(3.4,1.95,t),b=v-e*mix(6.8,.25,t);if(Math.hypot(a,b)<.32+r)return hit(Math.sign(a)||1,0,0,.2,1.3);}}}
  if(y>13)return null;
  {const dx=x-ride.x,dz=z-ride.z,d=Math.hypot(dx,dz);if(d<ride.r+.6+r){const top=roofY(d),o=(n,depth,c)=>({n,depth,cause:'Karusellen vann.',...(c?{thing:cloth,soft:3}:{soft:1.3})}),dn=d||1;
    if(top>0&&y<top+r&&y>top-1.4)return o([dx/dn*.35,.94,dz/dn*.35],Math.min(.6,top+r-y),true);if(top>0&&y>ride.eave-.35-r&&y<=top-1.4)return o([0,-1,0],.25);
    if(y<ride.eave){if(d<1.4+r)return o([dx/dn,0,dz/dn],1.4+r-d);if(y<.5+r&&d<ride.r)return o([0,1,0],.5+r-y);lookBack();for(const [a,R,k,lv] of horses){if(gfx>lv)continue;const A=a+now[0],ex=x-ride.x-Math.sin(A)*R,ey=y-horseUp(k)-1.2,ez=z-ride.z-Math.cos(A)*R,l=Math.hypot(ex,ey*.8,ez);if(l<.8+r)return {n:[ex/l,ey/l,ez/l],depth:.8+r-l,cause:'Trähästen vann.',soft:1.5};}}}}
  {const dx=x-swing.x,dz=z-swing.z,d=Math.hypot(dx,dz)||1;if(d<10){lookBack();const H=lift(now[2]),o=(n,depth,soft=1.4)=>({n,depth,cause:'Slänggungan vann.',soft});if(d<swing.r+.75+r&&y>H-.3-r&&y<H+1+r)return y>H+.5?o([0,1,0],H+1+r-y):y<H?o([0,-1,0],.2):o([dx/d,0,dz/d],.2);if(d<.7+r&&y<H+2.8)return o([dx/d,0,dz/d],.7+r-d);
    const c={f:flung(now[2])};for(let k=0;k<swing.n;k++){chair(k,c);const a=x-c.x,b=y-c.y-.35,e=z-c.z,l=Math.hypot(a,b*.8,e);if(l<.6+r)return o([a/l,b/l,e/l],.6+r-l,1.5);}}}
  {const dx=x-tent.x,dz=z-tent.z,d=Math.hypot(dx,dz)||1,top=tentAt(d);if(top>0&&y<top+r){if(y>top-1.6)return {n:[dx/d*.5,.86,dz/d*.5],depth:Math.min(.7,top+r-y),cause:'Cirkustältet vann.',thing:cloth,soft:3};if(d<tent.r+r)return {n:[dx/d,0,dz/d],depth:tent.r+r-d,cause:'Cirkustältet vann.',thing:cloth,soft:2.2};}}
  return null;}
 {const old=frameHit;frameHit=(x,y,z,r)=>old(x,y,z,r)||(racing?null:fairHit(x,y,z,r));}

 // ---- Every step.
 function step(dt){
  const b=bird,far=Math.hypot(b.x-C[0],b.z-C[1]);if(far>520)return;
  if(S.mood&&elapsed>S.until)S.mood=0;S.carV+=([.5,1.35,2.3,-1.5][S.mood]-S.carV)*(1-Math.exp(-dt*.9));S.car+=S.carV*dt;
  const c=elapsed%46,want=elapsed<S.boost?1.75:c<5?0:c<37?1.12:0;S.swV+=(want-S.swV)*(1-Math.exp(-dt*(want?.42:.6)));S.sw+=S.swV*dt;
  {const k=was.n++%KEEP;was.t[k]=elapsed;const v=was.v[k];v[0]=S.car;v[1]=S.sw;v[2]=S.swV;v[3]=S.carV;}
  if(S.puck&&!S.puck.told&&elapsed-S.puck.t>=S.puck.up)topped(S.puck);
  music(far);if(far>170)return;
  {const w=wheel,dx=b.x-w.x,dz=b.z-w.z,u=dx*w.c-dz*w.s,v=dx*w.s+dz*w.c,s=Math.sign(u);if(S.side&&s!==S.side&&Math.abs(u)<3&&Math.hypot(v,b.y-w.Y)<w.R&&elapsed-S.through>3){ // through the wheel
    S.through=elapsed;S.cheer=elapsed-3;run.wheel=(run.wheel||0)+1;award(40,'GENOM PARISERHJULET');for(let k=0;k<4;k++)fire(k);party(b.x,b.y,b.z,70,5,7);bubble(b.x+w.c*s*2,b.y+2.5,b.z-w.s*s*2,pickOne(['HON FLÖG IGENOM!','GÖR OM DET!','HAR DU BILJETT?']));[659,784,988,1319].forEach((f,k)=>tone(f,f,.16,'triangle',.07,k*.08));}S.side=s;}
  {const q=clown,s=Math.sin(q.yaw),k=Math.cos(q.yaw),dx=b.x-q.x,dz=b.z-q.z,u=dx*k-dz*s,v=dx*s+dz*k,e=Math.sign(v);if(S.gate&&e!==S.gate&&Math.abs(v)<2&&Math.abs(u)<2.6&&b.y<4&&once('eaten',3)){award(40,'SVALD AV CLOWNEN');bubble(q.x+s,6.4,q.z+k,pickOne(['MUMS!','SMAKAR KYCKLING!','RAP!']));tone(95,58,.55,'sawtooth',.12);tone(62,80,.4,'square',.05,.08);burst({type:'bandpass',from:320,to:140,q:3,gain:.3,dur:.5});S.honk=elapsed-2;}S.gate=e;}
  if(elapsed>S.next){S.next=elapsed+8+7*hash(S.serial,3,9);fire(S.serial%4);}
  if(elapsed>S.said&&far<75){S.said=elapsed+(S.tried?17:8);const strong=folk.find(h=>h.strong);if(strong&&!scored.has(strong.id)&&!(S.puck&&elapsed-S.puck.t<9))bubble(strong.x,3.1,strong.z,S.tried?pickOne(['HÖGRE UPP! 40 METER!','DUBBELT SÅ HÖGT!','KOM IGEN, FJÄDERVIKT!']):['TRÄFFA PLATTAN HÖGT UPPIFRÅN!','HUR STARK ÄR DU?'][S.hint++%2]);}
 }
 {const old=updateWarmth;updateWarmth=dt=>{old(dt);if(!racing)step(dt);};}
 // (The slalom among the missions of the park, lund/uppdrag.js, had a ring where the tent is now: it goes round between the rides instead.)
 {const old=reset;let moved=false;reset=()=>{if(!moved&&typeof missions!=='undefined'){moved=true;const m=missions.park?.find(m=>m.id==='slalom');if(m)m.rings.splice(2,2,[-461,10,-553],[-452,10,-493]);}old();fresh();};}

 // ---- The visitors. Some walk round the rides, some stand and look or wait for their turn, some sell. The same every time, and nobody walks into anything.
 const says=['MIN PERUK!','DET VAR INTE KONFETTI!','JAG VAR UTKLÄDD NOG!','MIN DRÄKT ÄR HYRD!','ÄR DET HÄR ETT NUMMER?','MITT SMINK!','JAG SKULLE JU PÅ HJULET!','MAMMA, FÅGELN!'];
 const loops=[(()=>{const l=[];for(let k=0;k<24;k++)l.push([ride.x+Math.sin(k*tau/24)*8.6,ride.z+Math.cos(k*tau/24)*8.3]);return l;})(),(()=>{const l=[];for(let k=0;k<24;k++)l.push([swing.x-1+Math.sin(-k*tau/24)*11,swing.z+Math.cos(-k*tau/24)*10.4]);return l;})(),
  [[-430.8,-498.5],[-428.6,-505],[-431.5,-512],[-434,-520],[-433.5,-527],[-439,-532],[-446,-536.5],[-450.5,-544],[-451.5,-553],[-446,-559],[-444.4,-557.4],[-448.8,-552],[-448,-545],[-443.5,-537.8],[-436,-530.5],[-431.2,-527.5],[-431.4,-520],[-429.4,-512.5],[-426.8,-505],[-428.4,-498.5]],
  [[-450.5,-505.5],[-450.8,-511],[-453,-516.8],[-457,-519.6],[-465.5,-519.6],[-467,-523.5],[-463.5,-527],[-459.6,-531],[-457.8,-541],[-455.8,-548],[-454,-547.5],[-455.8,-540],[-457.4,-531],[-456.8,-524.5],[-452,-518.2],[-448.9,-511],[-448.7,-505.5]]].map(way);
 function way(P){ // a closed line through these points, soft in the bends, with a point every half metre
  const n=P.length,at=(i,t)=>{const [a,b,c,d]=[-1,0,1,2].map(k=>P[(i+k+n)%n]);return [0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3));},raw=[];for(let i=0;i<n;i++)for(let k=0;k<12;k++)raw.push(at(i,k/12));raw.push(raw[0]);
  const out=[raw[0]];let left=.5;for(let i=1;i<raw.length;i++){let [x,z]=raw[i-1];const [u,w]=raw[i];let l=Math.hypot(u-x,w-z);while(l>left){const k=left/l;x+=(u-x)*k;z+=(w-z)*k;out.push([x,z]);l-=left;left=.5;}left-=l;}return out;}
 workshop.clear((x,z)=>loops.some(w=>w.some(p=>(p[0]-x)**2+(p[1]-z)**2<1.7)),['lamps','benches','things','walls']); // nothing is left standing where they walk
 const folk=[],spotOf={x:0,z:0,yaw:0};
 function along(w,s,off){const n=w.length,q=wrap(s*2,n),i=Math.floor(q),f=q-i,a=w[i%n],b=w[(i+1)%n],c=w[(i+3)%n],d=w[(i-2+n)%n],dx=c[0]-d[0],dz=c[1]-d[1],l=Math.hypot(dx,dz)||1;spotOf.x=mix(a[0],b[0],f)+dz/l*off;spotOf.z=mix(a[1],b[1],f)-dx/l*off;spotOf.yaw=Math.atan2(dx,dz);}
 const cloths=['#c8322c','#e0a51f','#2479a8','#3f8f3c','#b83a78','#6a4aa6','#e07a2a','#e6dfcf','#22a08c'],add=(q,x,z,yaw,more={})=>{const n=folk.length,R=k=>hash(n,k,517),hat=more.hat??Math.floor(R(1)*5),low=R(2)<.3?2:R(2)<.5?1:0,c=more.c||cloths[Math.floor(R(3)*cloths.length)];
  const code=Math.floor(R(4)*5)|Math.floor(R(5)*6)<<3|[0,3,4,11,12,13,14,15][Math.floor(R(6)*8)]<<6|(hat===1?6:hat===4?7:R(7)<.4?1:0)<<10|low<<13|(R(8)<.4?1:0)<<15|Math.floor(R(9)*8)<<18|(R(10)<.5?1:0)<<22;
  const h={x,y:0,z,id:'tiv:'+n,i:n,j:7,route:0,walk:0,yaw,home:yaw,running:false,c,phase:n*1.7+.3,fixed:true,event:true,base:15,label:'KARNEVALSBESÖKARE',shout:says[n%says.length],star:false,umb:false,fit:{code:8+(code&~(1<<21)),c:rgb(c),prop:0},hat,tint:paint[(n*5+2)%6],q,tall:.93+.14*hash(n*1.7+.3,3,7),lost:0,at:0,...more};folk.push(h);return h;};
 loops.forEach((w,l)=>{const len=w.length/2,n=[7,8,11,8][l],v=[.95,.85,1.05,.9][l];for(let k=0;k<n;k++){const s=(k+.22*(k%3))*len/n,pair=k%3===1;add(k%2?0:k%4?1:2,0,0,0,{loop:l,s0:s,v,off:pair?-.42:0,fixed:false});if(pair)add(k%2?0:1,0,0,0,{loop:l,s0:s+.15,v,off:.42,fixed:false});}});
 for(let k=0;k<9;k++){const a=kraft.yaw+(k-4)*.46,x=kraft.px+Math.sin(a)*5.7,z=kraft.pz+Math.cos(a)*5.7;add(k%2?0:k%4?1:2,x,z,Math.atan2(kraft.x-x,kraft.z-z),{looks:true,label:'HEJARKLACKEN',shout:pickFrom(['SIKTA PÅ PLATTAN!','JAG ÄR INTE PLATTAN!','LÄNGRE BORT!'],k)});}
 {const [x,z]=turned(kraft,-4.2,1.6);add(2,x,z,kraft.yaw,{strong:true,hat:-1,c:'#c89a2e',label:'STARKE MAN',shout:'INTE I MUSTASCHEN!',base:40,armsUp:1,fit:{code:8+(1|0<<3|3<<6|6<<10|1<<13|1<<15|0<<18),c:rgb('#c8922a'),prop:0}});}
 for(const [o,label,shout,c] of [[floss,'SOCKERVADDSTANTEN','INTE I GRYTAN!','#d9618f'],[korv,'KORVGUBBEN','DET ÄR KETCHUPEN SOM ÄR RÖD!','#e9e3d4'],[pil,'PILKASTAREN','DU SKULLE TRÄFFA BALLONGERNA!','#2479a8']])add(1,o===pil?turned(pil,-1.2,-.3)[0]:o.x,o===pil?turned(pil,-1.2,-.3)[1]:o.z,(o.yaw??.4)+.2,{label,shout,c,hat:4,base:25,sells:true});
 for(const [o,yaw,k,q] of [[floss,1.75,0,1],[floss,2,1,0],[floss,-.2,0,0],[korv,.5,0,1],[korv,.35,1,0],[korv,1.7,0,0]]){const r=2.75+k*1.05;add(q,o.x+Math.sin(yaw)*r,o.z+Math.cos(yaw)*r,yaw+Math.PI);}
 for(let k=0;k<3;k++){const [x,z]=turned(pil,-1.4+k*1.3,2.3+.3*(k%2));add(k===1?1:0,x,z,pil.yaw+Math.PI,{throws:k===1});}
 for(let k=0;k<4;k++){const [x,z]=turned(wheel,3.2+k*.95,-2.2+.2*(k%2));add(k%2?0:1,x,z,wheel.yaw-Math.PI/2);}
 for(let k=0;k<7;k++){const a=k*tau/7,[x,z]=turned(tent,Math.sin(a)*2.3,12.2+Math.cos(a)*1.7);add(k%2?0:k%4?1:2,x,z,a+tent.yaw+Math.PI,{dance:5.5+(k%3)*.5,label:'KARNEVALSDANSÖR',shout:pickFrom(['MITT I PIRUETTEN!','JAG TAPPADE TAKTEN!','FÅGELDANSEN VAR DET INTE!'],k)});}
 {const [x,z]=turned(clown,6.6,3.2);add(1,x,z,clown.yaw,{seller:true,c:'#3f8f3c',hat:4,label:'BALLONGFÖRSÄLJAREN',shout:'MINA BALLONGER!',base:40,armsUp:.35});}
 // Who is there on which level of graphics: those who have something to do come first.
 const crowd=[46,27,13];[...folk].sort((a,b)=>(a.strong||a.sells||a.seller?0:3-a.q+(a.i*7%5)*.19)-(b.strong||b.sells||b.seller?0:3-b.q+(b.i*7%5)*.19)).forEach((h,k)=>{h.rank=k;});
 {const old=eventPeople;eventPeople=()=>{old();if(racing||Math.hypot(bird.x-C[0],bird.z-C[1])>165)return;const t=elapsed,puck=S.puck&&t-S.puck.t<S.puck.up+.4,joy=t-S.cheer<6;
  S.scares=S.scares.filter(q=>t-q.t<1.6&&t>=q.t);
  for(const h of folk){if(h.rank>=crowd[gfx])continue;const hit=scored.has(h.id),since=hit?t-(fallen.get(h.id)??t):0;h.y=0;
   if(hit&&!S.known.has(h.id)){S.known.add(h.id);S.scares.push({x:h.x,z:h.z,t});}
   if(h.loop!==undefined){if(h.run!==S){h.run=S;h.s=h.s0;h.at=t;}const dt=clamp(t-h.at,0,.2);h.at=t;h.leaves=hit&&since>6.2;h.s+=h.v*dt*(hit?hush((since-6.2)/1.2):1);along(loops[h.loop],h.s,h.off);h.x=spotOf.x;h.z=spotOf.z;h.yaw=spotOf.yaw;people.push(h);continue;}
   h.lies=false;if(!hit){h.yaw=h.home+(h.looks||h.strong||h.throws?.12*Math.sin(t*.5+h.phase):glance(h)*.6);h.armsUp=h.strong?1:h.seller?.35:h.throws?(t*.45%1<.18?.9:.12):undefined;if(!h.strong&&!h.seller&&!h.throws)delete h.armsUp;
    if(h.dance||joy&&!h.strong&&!h.sells){h.dancing=true;const w=h.dance||6.4;h.armsUp=.45+.5*Math.sin(t*w*.5+h.phase);if(joy||h.looks)h.y=.22*Math.abs(Math.sin(t*5.2+h.phase));if(h.label==='KARNEVALSDANSÖR')h.yaw=h.home+.9*Math.sin(t*.8+h.phase*.3);}
    else if(h.looks&&puck)h.armsUp=.85;
    if(h.strong&&S.rung>0&&t-S.rung>1.2&&t-S.rung<8){h.lies=true;h.armsUp=.2;} // it is too much for him
    for(const q of S.scares)if((q.x-h.x)**2+(q.z-h.z)**2<30&&t-q.t>.1*(h.i%4)){h.armsUp=1;h.y=.2*Math.abs(Math.sin((t-q.t)*7));}}
   people.push(h);}};}
 {const old=soilPerson;soilPerson=(h,p)=>{old(h,p);if(h.seller&&scored.has(h.id))S.free=elapsed;};}

 // ---- How it is all put out, for every picture.
 const FAR=[430,330,260],NEAR=[235,185,135],pennants=lines.map(([a,b])=>{const l=Math.hypot(posts[a][0]-posts[b][0],posts[a][1]-posts[b][1]),n=Math.floor(l/.95),dx=(posts[b][0]-posts[a][0])/l,dz=(posts[b][1]-posts[a][1])/l;return {dx,dz,at:Array.from({length:n},(_,k)=>rope_(a,b,(k+.5)/n))};});
 const goldBell=rgb('#d79a1e'),duckY=rgb('#efb414'),beak=rgb('#d9641a'),ink=rgb('#101114'),flossC=rgb('#ee9cc0'),noseC=rgb('#d0201a'),bear=rgb('#9a6236'),bearPale=rgb('#d8b184'),lampOn=['#5fe05a','#c8e34a','#ffd23a','#ff9a2e','#ff4a34'].map(rgb),lampOff=['#2c5a2a','#5a6424','#6a5520','#6a4218','#5c1f18'].map(rgb);
 function flag(x,y,z,l,h,col,seed){const t=elapsed*5+seed,a=.7+.25*Math.sin(elapsed*.4+seed),s=Math.sin(a),c=Math.cos(a);for(let k=0;k<3;k++){const p=k/3,q=(k+1)/3,w=.14*l*p*Math.sin(t-p*5),v=.14*l*q*Math.sin(t-q*5),P=(e,o,u)=>[x+s*l*e+c*o,y+h/2*u*(1-e),z+c*l*e-s*o];dyn.tri(P(p,w,1),P(p,w,-1),P(q,v,-1),col);if(k<2)dyn.tri(P(p,w,1),P(q,v,-1),P(q,v,1),col);}}
 function paper(q){ // confetti that has been shot into the air: up in a bow, then fluttering down and gone
  const t=elapsed-q.t;if(t<0||t>7.5)return;let {x,y,z,many:n=46,up=11,wide=3.4}=q,dx=0,dz=0;if(q.k!==undefined){const [a,b]=cannons[q.k],yaw=cannonYaw(q.k);dx=Math.sin(yaw);dz=Math.cos(yaw);x=a+dx*.6;y=1.8;z=b+dz*.6;if(t<1.1&&!fastest)for(let k=0;k<5;k++)puff(x+dx*(1+k*.5)*t*2.4,y+t*(1.4+k*.5),z+dz*(1+k*.5)*t*2.4,.35+t*(.7+.15*k),.5*(1-t/1.1),[.75,.75,.78]);}
  n=Math.round(n*[1,.6,.35][gfx]);for(let k=0;k<n;k++){const a=hash(q.n,k,1)*tau,r=wide*hash(q.n,k,2),v=up*(.5+.6*hash(q.n,k,3)),T=v/9,h=t<T?v*t-4.5*t*t:v*v/18-1.25*(t-T),Y=y+h,g=1-Math.exp(-t*2),go=v*.42,f=Math.sin(t*5+k*2.1),s=clamp((7.5-t)*.8,0,1);if(Y<.05)continue;M.box.add(x+dx*go*g+Math.cos(a)*r*g+.25*f,Y,z+dz*go*g+Math.sin(a)*r*g+.25*Math.cos(t*4+k),t*3+k,.17*s,.015+.07*Math.abs(f)*s,.12*s,bunting[k%6]);}}
 const BALL=()=>fastest?M.blob:M.ball; // (on the fastest level every round thing is of the same model, in one call)
 function fill(){
  const c=camera,d=Math.hypot(c.x-C[0],c.z-C[1]);if(d>FAR[gfx]+20||racing)return;lookBack();shadows.on=gfx>0;{const o=stood[1];stood[0].on=!workshop.seen(o.x,o.z,o.r,o.far[gfx],o.top);}
  if(workshop.seen(wheel.x,wheel.z,wheel.R+1.5,FAR[gfx],31)){const away=Math.hypot(c.x-wheel.x,c.z-wheel.z),q=away>[110,150,0][gfx]?Math.min(2,gfx+1):gfx,K=kit(q),t=turn(),g=[0,0,0];K.rim.add(wheel.x,wheel.Y,wheel.z,wheel.yaw,1,1,1,WHITE,MADE,0,0,-t,0);
   for(let k=0;k<wheel.n;k++){gondola(k,g);const s=elapsed-(S.sway.get(k)??-99),w=.045*Math.sin(elapsed*1.1+k*1.9)+(s>=0&&s<6?.38*Math.exp(-s*.7)*Math.sin(s*4.2):0);K.gondola.add(g[0],g[1],g[2],wheel.yaw,1,1,1,paint[k%6],MADE,0,0,w,0);}}
  if(d>NEAR[gfx]+20)return;const K=kit(d>75?Math.min(2,gfx+1):gfx),near=d<[120,85,60][gfx];
  if(workshop.seen(ride.x,ride.z,8,NEAR[gfx],9)){K.roof.add(ride.x,0,ride.z,now[0],1,1,1,WHITE,MADE);for(const [a,r,k,lv] of horses){if(gfx>lv)continue;const A=a+now[0];K.horse.add(ride.x+Math.sin(A)*r,horseUp(k),ride.z+Math.cos(A)*r,A+Math.PI/2,1,1,1,paint[k%6],MADE,0,0,-.13*Math.cos(now[0]*4.2+k*2.1),0);}flag(ride.x,ride.top+1.35,ride.z,1.1,.6,bunting[1],1);}
  if(workshop.seen(swing.x,swing.z,10,NEAR[gfx],13)){const H=lift(now[2]),f=flung(now[2]);K.hat.add(swing.x,H,swing.z,now[1],1,1,1,WHITE,MADE);for(let k=0;k<swing.n;k++){if(fastest&&k%7===3)continue;const a=now[1]+k*tau/swing.n,w=Math.min(1,f*3)*.05*Math.sin(elapsed*2.3+k*2.4);(k%3===1&&!gfx?K.chair2:K.chair).add(swing.x+Math.sin(a)*swing.r,H-.1,swing.z+Math.cos(a)*swing.r,a,1,1,1,paint[(k*5+1)%6],MADE,0,0,-f+w,0);}}
  if(workshop.seen(tent.x,tent.z,10,NEAR[gfx],14)){flag(tent.x,tent.top+2.25,tent.z,1.9,1,bunting[1],2);for(let k=0;k<4;k++){const a=tent.yaw+k*tau/4+tau/8;flag(tent.x+Math.sin(a)*(tent.r+.5),tent.wall+1.65,tent.z+Math.cos(a)*(tent.r+.5),.9,.5,bunting[(k*2+2)%5],k*2+3);}}
  // The striker: the lamps up its sides, the ring of lamps round the plate, the bell, and the duck.
  if(workshop.seen(kraft.x,kraft.z,7,NEAR[gfx],21)){const s=Math.sin(kraft.yaw),k0=Math.cos(kraft.yaw),P=(u,y,v)=>[kraft.x+u*k0+v*s,y,kraft.z-u*s+v*k0],o=duck(puckNow),rung=elapsed-S.rung,party=rung>=0&&rung<6,n=[12,9,6][gfx];
   for(let k=0;k<n;k++)for(const e of [-1,1]){const y=mix(1.5,kraft.bell-.2,k/(n-1)),band=Math.min(4,Math.floor(k/n*5)),on=party?(k+Math.floor(elapsed*9))%3>0:o.lit>=y;const p=P(e*1.05,y,.27);M.dot.add(p[0],p[1],p[2],0,.15,.15,.15,on?lampOn[band]:lampOff[band],on?2:-1);}
   const N=[16,12,8][gfx];for(let k=0;k<N;k++){const a=k*tau/N,on=party?(k+Math.floor(elapsed*8))%2:(k-Math.floor(elapsed*7)%N+N)%(N/2)<2;M.dot.add(kraft.px+Math.sin(a)*(kraft.pad+.22),.52,kraft.pz+Math.cos(a)*(kraft.pad+.22),0,.13,.13,.13,on?lampOn[2]:lampOff[2],on?2:-1);}
   {const top=kraft.H+.72,w=rung>=0&&rung<7?.75*Math.exp(-rung*.5)*Math.sin(rung*7.5):.02*Math.sin(elapsed*.9),h=1.75,p=P(0,top-h*Math.cos(w),.05-h*Math.sin(w));M.dome.add(p[0],p[1],p[2],kraft.yaw,1.15,1.6,1.15,goldBell,-1,0,0,w);BALL().add(p[0],p[1]+.03,p[2],kraft.yaw,1.32,.15,1.32,goldBell,-1,0,0,w);const q=P(0,top-(h+.2)*Math.cos(w*1.5),.05-(h+.2)*Math.sin(w*1.5));M.blob.add(q[0],q[1],q[2],0,.3,.3,.3,dark,-1);}
   const sq=S.puck&&elapsed>=S.puck.t&&elapsed-S.puck.t<.25?1.25:1,D=(u,y,v,a,b,e,col,mat=-1,m=M.blob)=>{const p=P(u,o.y+y*sq,.62+v);m.add(p[0],p[1],p[2],kraft.yaw,a/Math.sqrt(sq),b*sq,e,col,mat);};
   D(0,.05,.05,.62,.5,.72,duckY,-1,BALL());D(0,.72,.2,.42,.42,.42,duckY,-1,BALL());D(0,.66,.62,.24,.1,.24,beak);for(const e of [-1,1]){D(e*.17,.86,.5,.075,.1,.06,ink,-1,M.dot);D(e*.6,.12,0,.14,.3,.45,duckY);}
   if(o.chute>0){const e=o.chute,w=.25*Math.sin(elapsed*2.2),p=P(w,o.y+2.3,.7);M.dome.add(p[0],p[1],p[2],0,1.7*e,1.05*e,1.7*e,bunting[4]);for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const q=P(0,o.y+.9,.8);ribbon(q,[p[0]+a*1.15*e,p[1]+.1,p[2]+b*1.15*e],.015,white);}}}
  // The clown keeps an eye on the bird. When its nose has been hit it looks at that instead.
  if(workshop.seen(clown.x,clown.z,7,NEAR[gfx],13)){const s=Math.sin(clown.yaw),k0=Math.cos(clown.yaw),P=(u,y,v)=>[clown.x+u*k0+v*s,y,clown.z-u*s+v*k0],t=elapsed-S.honk,cross=t>=0&&t<3.4,dx=bird.x-clown.x,dz=bird.z-clown.z,u=dx*k0-dz*s,v=Math.max(3,Math.abs(dx*s+dz*k0)),far=Math.hypot(u,v,bird.y-6.7);
   for(const e of [-1,1]){const a=cross?-e*.42:.44*clamp(u/far*1.3,-1,1),b=cross?-.6:.62*clamp((bird.y-6.7)/far*1.4,-1,1),l=P(e*1.5+a,6.7+b,.52),m=P(e*1.5+a*1.12,6.7+b*1.1,.6),w=P(e*1.5+a*1.1+.13,6.9+b*1.1,.68);M.blob.add(l[0],l[1],l[2],clown.yaw,.5,.6,.12,blue,-1);M.blob.add(m[0],m[1],m[2],clown.yaw,.3,.38,.1,ink,-1);M.dot.add(w[0],w[1],w[2],clown.yaw,.1,.12,.05,WHITE,2);}
   const q=cross?1+.3*Math.exp(-t*2)*Math.sin(t*22):1+.02*Math.sin(elapsed*2),p=P(0,5.55,.75);BALL().add(p[0],p[1],p[2],clown.yaw,.95*q,.9/q,.9*q,cross&&t%.3<.15?[1.4,.25,.2]:noseC,-1);
   if(near){const m=folk.find(h=>h.seller);if(m){const up=elapsed-S.free,off=up>=0&&S.free>0?up:0;if(off<14){const x=m.x+.2*Math.cos(m.yaw),z=m.z-.2*Math.sin(m.yaw);for(let k=0;k<(fastest?6:11);k++){const a=k*2.4,r=.32*Math.sqrt(k)+off*.25,w=.12*Math.sin(elapsed*1.3+k),X=x+Math.sin(a)*r+w+off*.7,Y=3.4+.42*(k%4)+off*(1.9+.25*(k%3))+off*off*.05,Z=z+Math.cos(a)*r;(gfx?M.dot:M.blob).add(X,Y,Z,0,.27,.33,.27,bunting[k%6],-1);ribbon([X,Y-.33,Z],off?[X-w*2,Y-1.3,Z]:[x,1.7,z],.009,white);}}}}}
  // The candyfloss on its stick, the balloons to throw at and the teddy to win.
  if(workshop.seen(floss.x,floss.z,3,NEAR[gfx],8)){const t=elapsed-S.floss,k=t>=0&&t<14?clamp(t*5,0,1)*clamp((14-t)/3,0,1):0,col=k?[mix(flossC[0],splatCol[0],k*.75),mix(flossC[1],splatCol[1],k*.75),mix(flossC[2],splatCol[2],k*.6)]:flossC,w=t>=0&&t<2?.12*Math.exp(-t*2)*Math.sin(t*20):.012*Math.sin(elapsed*1.7);
   for(const [x,y,z,r] of [[0,5.3,0,1.15],[.62,4.95,.3,.75],[-.6,4.9,.35,.75],[.1,4.9,-.65,.75],[.35,6.05,.1,.75],[-.4,6,-.1,.7],[0,6.7,0,.5]])(fastest&&r<1?M.dot:M.blob).add(floss.x+x,y*(1+w*.2),floss.z+z,y,r*(1-w),r*(1+w),r*(1-w),col);}
  if(workshop.seen(pil.x,pil.z,4,NEAR[gfx],6)){const s=Math.sin(pil.yaw),k0=Math.cos(pil.yaw),t=elapsed-S.teddy,up=t>=0&&t<1.8?1.1*Math.abs(Math.sin(t*5.2))*Math.exp(-t*1.4):0,B=(u,y,v,a,b,e,col)=>(gfx&&(a<.25||fastest)?M.dot:M.blob).add(pil.x+u*k0+v*s,3.05+up+y*1.15,pil.z-u*s+v*k0,pil.yaw,a*1.15,b*1.15,e*1.15,col);
   if(near)for(let k=0;k<15;k++){const gone=elapsed-(S.pop.get(k)??-99);if(gone>=0&&gone<14)continue;const g=.19*(gone>=14&&gone<16?(gone-14)/2:1),u=-1.8+(k%5)*.9,y=1.45+Math.floor(k/5)*.5;M.dot.add(pil.x+u*k0-1.08*s,y,pil.z-u*s-1.08*k0,pil.yaw,g,g*1.2,g,bunting[(k*7)%5],-1);}
   B(0,.6,0,.62,.66,.52,bear);B(0,1.5,.05,.5,.46,.44,bear);B(0,.58,.32,.38,.42,.28,bearPale);B(0,1.4,.42,.2,.16,.16,bearPale);for(const e of [-1,1]){B(e*.38,1.88,0,.18,.18,.1,bear);B(e*.4,.12,.5,.2,.2,.42,bear);B(e*.62,.85,.2+.1*(up>0),.17,.38,.17,bear);B(e*.17,1.6,.44,.05,.06,.05,ink);}B(0,1.46,.58,.07,.05,.05,ink);}
  // Pennants in the wind.
  if(d<[190,140,95][gfx]){const jump=gfx?2:1,t=elapsed*4.2;pennants.forEach((l,i)=>{const m=l.at[l.at.length>>1];if(!inView(m[0],m[1],m[2],l.at.length*.5+1))return;for(let k=0;k<l.at.length;k+=jump){const p=l.at[k],q=bunting[(k/jump+i*2)%6],w=.1*Math.sin(t+k*.9+i)+.07*Math.sin(t*1.7+k),h=.3*(gfx?1.25:1),e=.62*(gfx?1.2:1),X=p[0]-l.dz*w,Z=p[2]+l.dx*w;
    dyn.vert(p[0]-l.dx*h,p[1],p[2]-l.dz*h,-l.dz,0,l.dx,q[0],q[1],q[2]);dyn.vert(p[0]+l.dx*h,p[1],p[2]+l.dz*h,-l.dz,0,l.dx,q[0],q[1],q[2]);dyn.vert(X,p[1]-e,Z,-l.dz,0,l.dx,q[0],q[1],q[2]);}});}
  for(const q of S.shots)paper(q);
  for(const m of S.mess){if(elapsed<m.t||m.on==='gond'&&d>120)continue;let x=m.x,y=m.y,z=m.z,a=m.a;if(m.on==='car'||m.on==='swing'){const o=m.on==='car'?ride:swing;a+=now[m.on==='car'?0:1];x=o.x+Math.sin(a)*m.d;z=o.z+Math.cos(a)*m.d;if(m.on==='swing')y+=lift(now[2]);}else if(m.on==='gond'){const g=gondola(m.k);x+=g[0];y+=g[1];z+=g[2];}M.blob.add(x,y,z,a,m.r,.07,m.r*(.8+.4*hash(m.n,2,3)),splatCol,gooMat,0,0,m.s);}
  if(sky.night&&!fastest&&near)for(const k of [0,2,4,7])pool(posts[k][0],.06,posts[k][1],0,9,9,[.09,.06,.025]);
  if(near)hats(K);}
 // The hats and wigs. Whoever is hit loses theirs: it flies up, lands beside them and is put on again.
 function hats(K){
  const far=[75,48,30][gfx];for(const h of folk){if(h.rank>=crowd[gfx]||h.hat<0&&!h.strong||Math.abs(h.x-camera.x)>far||Math.abs(h.z-camera.z)>far||!inView(h.x,h.y+1.5,h.z,2))continue;const g=strides.get(h.id),yaw=g?.yaw??h.yaw,s=Math.sin(yaw),c=Math.cos(yaw),t=scored.has(h.id)?elapsed-(fallen.get(h.id)??elapsed):-1,k=h.tall;
   let x=h.x,y=h.y,z=h.z,off=0;if(t>=0&&t<5.6){off=clamp(Math.min(t*2,(5.6-t)*2.5),0,1);x+=1.2*off*c;z-=1.2*off*s;y+=t<1.3?Math.max(-1.7*k,4.6*t-4.5*t*t):t>5.2?-1.7*k*(5.6-t)/.4:-1.7*k;}
   const P=(u,v,w)=>[x+u*c+w*s,y+v,z-u*s+w*c],A=(m,u,v,w,a,b,e,col,mat=0)=>{const p=P(u*k,v*k,w*k);m.add(p[0],p[1],p[2],yaw,a,b,e,col,mat);};
   if(h.strong){if(h.lies){const p=P(0,.25,1.2);for(const e of [-1,1])BALL().add(p[0]+e*.95*c,.42,p[2]-e*.95*s,0,.42,.42,.42,ink,-1);ribbon([p[0]-.95*c,.42,p[2]+.95*s],[p[0]+.95*c,.42,p[2]-.95*s],.04,steel);}else if(t<0){const j=.05*Math.sin(elapsed*3);for(const e of [-1,1])A(BALL(),e*.95,2.32+j*e,.1,.42,.42,.42,ink,-1);const a=P(-.95*k,(2.32-j)*k,.1*k),b=P(.95*k,(2.32+j)*k,.1*k);ribbon(a,b,.04,steel);}A(M.dot,0,1.63,.125,.12,.035,.04,ink);continue;}
   if(h.hat===0){const p=P(0,1.76*k,-.02);K.cone.add(p[0],p[1],p[2],yaw,1.05,1.1,1.05,h.tint,MADE);}
   else if(h.hat===1){A(M.blob,0,1.76,-.05,.17,.15,.16,h.tint);for(const e of [-1,1])A(M.blob,e*.17,1.7,-.03,.12,.13,.13,h.tint);if(!off)A(M.dot,0,1.655,.135,.045,.045,.045,noseC,-1);}
   else if(h.hat===2){A(M.blob,0,1.77,-.03,.125,.09,.13,h.i%2?ink:bear);for(const e of [-1,1]){A(M.dot,e*.13,1.89,-.02,.085,.09,.03,h.i%2?ink:bear);if(!gfx)A(M.dot,e*.13,1.885,.005,.05,.055,.025,flossC);}}
   else if(h.hat===3){A(M.blob,0,1.69,-.05,.25,.26,.1,rgbLion);A(M.dot,0,1.65,.13,.05,.035,.04,ink);}}}
 const rgbLion=rgb('#c9731e');
 workshop.fill(fill);kit(gfx);if(!gfx)kit(1);else if(gfx===1)kit(2);

 // ---- The fair organ of the merry-go-round: a waltz of its own, heard close by. It follows the ride: faster when that goes faster, and backwards when it does.
 const tune=[79,0,78,0,79,0, 83,0,0,0,79,0, 81,0,80,0,81,0, 84,0,0,0,81,0, 86,0,84,0,81,0, 78,0,81,0,84,0, 83,84,83,82,83,0, 79,0,0,0,74,0, 79,0,78,0,79,0, 83,0,0,0,86,0, 88,0,84,0,79,0, 76,0,79,0,84,0, 85,0,83,0,81,0, 84,0,81,0,78,0, 79,81,79,78,79,83, 79,0,0,0,0,0],chords=[[43,59,62],[43,59,62],[50,60,66],[50,60,66],[50,60,66],[50,60,66],[43,59,62],[43,59,62],[43,59,62],[43,59,62],[48,60,64],[48,60,64],[45,61,67],[50,60,66],[43,59,62],[43,59,62]];
 let organ=null;
 function pipe(t,note,len,type,gain){const o=sound.createOscillator(),g=sound.createGain();o.type=type;o.frequency.value=440*2**((note-69)/12);o.detune.value=6*Math.sin(t*9);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.018);g.gain.setValueAtTime(gain,t+len*.6);g.gain.linearRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(organ.into);o.start(t);o.stop(t+len+.02);}
 function music(){
  if(!master)return;const d=Math.hypot(bird.x-ride.x,bird.z-ride.z,bird.y*.9),loud=muted||state!=='play'?0:clamp(1-d/105,0,1)**1.6;
  if(!organ){if(!loud)return;const into=sound.createBiquadFilter(),g=sound.createGain();into.type='lowpass';into.frequency.value=1500;g.gain.value=0;into.connect(g);g.connect(master);organ={into,g,at:0,n:0};}
  setParam(organ.g.gain,.5*vol.stad*loud,.15);if(!loud){organ.at=0;return;}setParam(organ.into.frequency,900+5200*loud,.2);
  const t=sound.currentTime,back=S.carV<0;let len=.182/clamp(.55+.9*Math.abs(S.carV),.6,2.2);if(organ.at<t-.2)organ.at=t+.04;
  for(let k=0;k<4&&organ.at<t+.12;k++){organ.n=wrap(organ.n+(back?-1:1),96*2);const n=organ.n%96,i=n%6,c=chords[Math.floor(n/6)],m=tune[n],high=organ.n>95,q=organ.at;
   if(i===0)pipe(q,c[0],len*1.8,'triangle',.17);else if(i%2===0)for(const v of [c[1],c[2]])pipe(q,v,len*1.1,'square',.022);
   if(m){const l=len*(tune[(n+1)%96]?.95:1.9);pipe(q,m,l,'square',.04);pipe(q,m-12,l,'triangle',.07);if(high)pipe(q,m+12,l,'sine',.05);}organ.at+=len;}}
 return {at:C,wheel,kraft,ride,swing,clown,strike,get state(){return S;},folk,fairHit,kits,still:stood};
})();
if(typeof probe!=='undefined'&&probe)probe.tivoli=lundTivoli;
