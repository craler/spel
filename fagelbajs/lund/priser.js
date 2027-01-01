'use strict';
// ---- Three more prizes for a full page in the book (the others are in lund/bokvy.js and lund/vykort.js): a bishop's mitre for the cathedral, a wreath of flowers for the parks and a clown's ruff for the moments.
const lundPrize={stunder:'krage',park:'krans',kyrkan:'mitra',original:'sydvast',flock:'kapten'};
(()=>{
 const all=id=>()=>[lundBook.count(id),lundBook.total(id)||9],put=(before,l)=>lookList.splice(lookList.findIndex(q=>q.id===before),0,l);
 put('krona',{id:'krans',name:'Blomsterkrans',slot:'head',rarity:3,about:'Sju sorters blommor. Du gödslade dem själv.',need:'Hitta allt parkliv i Lundaboken',have:all('park')});
 put('krona',{id:'mitra',name:'Biskopsmössa',slot:'head',rarity:4,about:'Lite för stor. Precis som självförtroendet.',need:'Hitta allt i domkyrkan',have:all('kyrkan')});
 put('runsten',{id:'krage',name:'Karnevalskrage',slot:'neck',rarity:4,about:'Kom med karnevalen. Vägrade åka hem.',need:'Hitta alla lundastunder',have:all('stunder')});
 // The mitre: two stiff shields of white silk, one in front and one behind, that lean together and come to a point each. Red inside, gold along every edge, a cross in front and two bands that hang down behind.
 const c=[0,.376,.318],sz=1.08,silk=rgb('#e9e4d6'),gold=rgb('#d9a532'),red=rgb('#8f1420'),foot=.0865,side=.062,peak=.176;
 const edge=a=>side+(peak-side)*(1-Math.abs(Math.sin(a))**1.25),skin=(a,y,d=0)=>{const t=y/peak,r=foot+.016*Math.sin(Math.min(1,t*1.25)*Math.PI/1.25)+d;return [c[0]+r*Math.sin(a)*(1-.1*t),c[1]+y,c[2]+(r*(1-.56*t**1.5))*Math.cos(a)*sz];},lean=tip(c,-.1,-.03);
 function buildMitre(S){
  const near=S.q===1,n=near?64:24,J=near?9:4,ring=(f,d)=>Array.from({length:n},(_,i)=>{const a=i/n*tau;return skin(a,edge(a)*f,d);});S.map=lean;
  S.surface(Array.from({length:J+1},(_,j)=>ring(j/J,0)),true,silk,finer(made.twill,.9));S.surface(Array.from({length:J+1},(_,j)=>ring(1-j/J*.75,-.0035)),true,red,made.satin);
  const top=Array.from({length:n+1},(_,i)=>{const a=(i%n)/n*tau;return skin(a,edge(a),-.0015);});S.tube(top,.0034,gold,made.gold,near?6:4);
  const belt=(y0,y1,d)=>S.surface([[y0,0],[y0,d],[y1,d],[y1,0]].map(([y,o])=>Array.from({length:n},(_,i)=>skin(i/n*tau,y,o))),true,gold,made.gold);belt(-.004,.022,.003);
  // The bands up the middle, before and behind, and over each a cross.
  for(const A of [0,Math.PI]){const w=.0095,up=near?10:4,at=(x,y,d)=>skin(A+x/foot*(A?-1:1),y,d);
   S.surface(Array.from({length:up+1},(_,k)=>{const y=mix(.02,peak-.012,k/up);return [-w,-w,w,w].map((x,i)=>at(x*(1-.35*k/up),y,i%3?.0028:0));}),false,gold,made.gold);
   if(!A||near){const y=.078,arm=(p,q)=>S.tube([at(...p),at(...q)],.0042,red,made.lacquer,near?8:4);arm([0,y-.026,.005],[0,y+.02,.005]);arm([-.018,y+.003,.005],[.018,y+.003,.005]);}}
  if(near)for(let k=0;k<12;k++){const a=(k+.5)/12*tau,p=skin(a,.009,.0045);S.ball(p,.0052,k%2?rgb('#0f5f8a'):red,made.lacquer,10,.9);}
  S.map=null;
 }
 const lappet=s=>lean(skin(Math.PI+s*.34,.004,.003));
 // The wreath: birch leaves wound round the head, and daisies, cornflowers, buttercups and poppies in them.
 const petals=[['#efece2','#e0a90e',11,.0165,.0052],['#2f55c4','#1a2b66',9,.0135,.006],['#efb90f','#b9860a',5,.0115,.0092],['#c5261b','#160b0b',5,.0165,.0125],['#d66a9c','#e7c94a',7,.0135,.0072]].map(([a,b,...r])=>[rgb(a),rgb(b),...r]);
 function buildWreath(S){
  const near=S.q===1,y0=.352,cz=.322,on=(phi,off,dy=0)=>{const p=rimPt(y0-.016*(1-Math.cos(phi))*.5,phi,off,cz);return [p[0],p[1]+dy,p[2]];},leafs=['#2f6b22','#3d7d2a','#23551c'].map(rgb),R=(k,s)=>hash(k,s,907);
  S.tube(Array.from({length:33},(_,i)=>{const a=(i%32)/32*tau;return on(a,.012,.003*Math.sin(a*6));}),near?.0095:.011,leafs[2],near?made.felt:dyn,near?8:5);
  for(let k=0,m=near?64:18;k<m;k++){const a=k/m*tau+.1*R(k,1),up=(R(k,2)-.42)*2.2,l=near?.026+.01*R(k,3):.034,w=near?.0078:.013,turn=(R(k,4)-.5)*1.4,o=on(a,.014,up*.004),f=hatSpot(o,a),q=(t,s)=>f(Math.sin(turn)*l*t+s*w*Math.cos(turn)*Math.sin(Math.PI*Math.min(1,t*.94+.06)),l*t*up*.62-s*w*.3*Math.sin(turn),l*t*(.62-.3*t)+.002);
   S.surface((near?[0,.3,.65,1]:[0,.5,1]).map(t=>[q(t,-1),q(t,0).map((v,i)=>v-(i===1?.0016:0)),q(t,1)]),false,leafs[k%3],near?made.felt:dyn);}
  for(let k=0,m=14;k<m;k++){const [col,eye,np,len,wide]=petals[[0,1,3,0,2,4,1,0,3,2,0,1,4,0,2][k]],a=(k+.25*(R(k,5)-.5))/m*tau,o=on(a,.0215,.003+.006*R(k,6)),f=hatSpot(o,a),tilt=.5+.35*R(k,7),ct=Math.cos(tilt),st=Math.sin(tilt),g=(u,v,w)=>f(u,v*ct+w*st,w*ct-v*st),z=1.38;
   if(near)for(let j=0;j<np;j++){const b=j/np*tau+R(k,8)*3,s=Math.sin(b),e=Math.cos(b),cup=np<6?.5:.16,pt=(t,x)=>{const r=len*z*t,h=wide*z*x*Math.sin(Math.PI*clamp(.14+t*.72,0,1));return g(s*r+e*h,e*r-s*h,r*cup*t+.0012*(j%2)+.0015*x*x);};
    S.surface([0,.35,.72,1].map(t=>[pt(t,-1),pt(t,0),pt(t,1)]),false,i=>tint(col,.72+.28*i/3),made.satin);}
   else{const N=7;S.surface([1,.02].map((r,j)=>Array.from({length:N},(_,i)=>{const b=-i/N*tau;return g(Math.sin(b)*len*z*r,Math.cos(b)*len*z*r,j?.003:.005);})).reverse(),true,j=>j?col:eye);}
   S.surface([[1,0],[.86,.5],[.5,.86],[.02,1]].map(([r,h])=>Array.from({length:near?10:5},(_,i)=>{const b=-i/(near?10:5)*tau,e=np>8?.0047:.0036;return g(Math.sin(b)*e*r*z,Math.cos(b)*e*r*z,.0024+h*e*.8);})).reverse(),true,eye,near?made.felt:dyn);}
 }
 // The ruff: cloth laid in deep folds round the neck in the four colours of the carnival, with a gold edge.
 const ruffCol=['#b81f2a','#e3a912','#1f62a8','#e9e4d6'].map(rgb);
 function buildRuff(S){
  const near=S.q===1,folds=16,per=near?10:4,n=folds*per;
  for(const [z,len,ph] of near?[[.196,.066,0],[.214,.05,Math.PI]]:[[.2,.066,0]]){
   const wave=(a,t)=>Math.sin(a*folds+ph)*(.0035+.0165*t**.8),pt=(i,t)=>{const a=i/n*tau,low=Math.max(0,-Math.sin(a));return headPt(z-.016*Math.sin(a)*(1-t)-.012*t+wave(a,t)-.02*t*t*low,a,.006+len*t*(1-.12*low)+.002*Math.cos(a*folds*2));},T=near?[0,.2,.45,.72,1]:[0,.5,1],rows=T.map(t=>Array.from({length:n},(_,i)=>pt(i,t)));
   const col=(j,i)=>tint(ruffCol[Math.floor((i%n)/per+(ph?.5:0))%4],.62+.38*(j/(T.length-1)));S.surface(rows,true,col,made.satin);S.surface([...rows].reverse(),true,(j,i)=>col(T.length-1-j,i),made.satin);
   S.tube(Array.from({length:n+1},(_,i)=>pt(i%n,1)),near?.0019:.0032,gold,made.gold,near?4:3);}
 }
 {const old=drawLook;drawLook=(into,onSkin,...a)=>{old(into,onSkin,...a);const h=wearing('head');if(h==='krans')rigid('krans',into,undefined,buildWreath);else if(h==='mitra'){rigid('mitra',into,1,buildMitre);
   for(const s of [-1,1]){const o=[0,0,0],p=lappet(s);into(p[0],p[1],p[2],o,0,1);ribbonEnd('mitra'+s,o,8,.021,()=>.0125,(i,j,t)=>t>.8?gold:silk,red,1,made.twill);}}
  if(wearing('neck')==='krage')rigid('krage',into,undefined,buildRuff);};}
 Object.assign(thumbView,{mitra:{yaw:.7,tilt:.1,dist:1.25,span:.6,aim:[0,.415,.315]},krans:{yaw:.9,tilt:.26,dist:1.1,span:.46,aim:[0,.345,.32]},krage:{yaw:.75,tilt:.05,dist:1.3,span:.68,aim:[0,.22,.22]}});
 // In the book every page says what it pays.
 {const old=views.bok;views.bok=()=>{const v=old();let k=0;v[2]=v[2].replace(/(<p class="rubrik">.*?<\/p><p>)(.*?)(?=<\/p>)/g,(all,a,b)=>{const id=lundPrize[lundBook.groups[k++]?.id],l=lookList.find(q=>q.id===id);return l?a+b+(/[.!?]$/.test(b)?' ':'. ')+(unlocked(l)?'Priset är ditt: ':'Pris: ')+l.name.toLowerCase()+'.':all;});return v;};}
})();
