'use strict';
// ---- The Flock: twelve pigeons that have lost each other and sit about in Lund, each on a roof of its own, with a name and a temper. Fly close to one and it comes along: from then on it is in the
// book (lund/bok.js), flies beside the bird in every flight, and drops what it has when the bird does. They are only company: they bump into nothing and are never in the way of the sight.
// They are bent and put together here, on the processor, into one batch of triangles: a handful of birds of 100 to 500 triangles each, and one call for all of them. How each is held is a row of
// numbers (POSE), and those rows are what the replay remembers.
const lundFlock=(()=>{
 const MOST=[12,7,5],REACH=6.5,POSE=14,none=new Float32Array(0),batch=triBatch(),R=Math.random; // how many fly along at each level of graphics, and how near is near enough (m)
 // ---- Who they are. at: where they sit [x, y or 0 for the roof there, z, which way they look]. fly: how eagerly they keep their place, how much they stray, how far they fall behind, beats a second.
 // back, belly, head, neck (two that shimmer), wing, bar, hand (the outer half of the wing), tail, band, rump, bill, leg: what they are painted with. dots: [colour, how many].
 const who=[
  {id:'gosta',name:'Gösta Bajsing',at:[-3,0,-259.5,2.6],text:'Flockens ordförande. Självutnämnd.',hint:'Han leder mötet från rådhusets tak vid Stortorget.',say:'ÄNTLIGEN! MÖTET ÄR ÖPPNAT!',fly:[3.3,1,.03,5],load:1.25,
   back:'#7f8794',belly:'#8b929e',head:'#4b5766',neck:['#1f6a50','#6a4480'],wing:'#959da9',bar:'#23262d',hand:'#474c57',tail:'#6c7480',band:'#1d2026',rump:'#d5d7da'},
  {id:'kutter',name:'Professor Kutter',at:[-21.5,0,97.5,2],text:'Professor i kurvor. Mest sina egna.',hint:'Han föreläser för ingen alls, högst upp på universitetet.',say:'INTRESSANT KURVA NI FLYGER!',fly:[4.2,.15,.01,4.6],wear:['hat','specs'],
   back:'#5d6573',belly:'#737b88',head:'#39424f',neck:['#2a5d78','#3f7a5c'],wing:'#6f7785',bar:'#1b1d23',hand:'#33373f',tail:'#4d5460',band:'#17191e',rump:'#8f96a1'},
  {id:'sotnos',name:'Biskop Sotnos',at:[-26.7,55.6,-106.5,3.6],text:'Sover i kyrkan. Även på söndagar.',hint:'Så högt upp man kan sitta på domkyrkan.',say:'VÄLSIGNAD VARE DIN MAGE!',fly:[2.8,.8,.04,4.4],
   back:'#17181d',belly:'#1c1d23',head:'#14161a',neck:['#128a4c','#1c6f7c'],wing:'#1f2027',bar:'#0e0f12',hand:'#121317',tail:'#17181d',band:'#0c0d10',rump:'#1d1e25'},
  {id:'agda',name:'Lill-Agda',at:[120.29,4.78,-32.92,2.2],text:'Liten duva. Stor mage.',hint:'Hon sitter i handen på en skald, på hans eget torg.',say:'JAG ÄR INTE LITEN! JAG ÄR LÅNGT BORT!',fly:[4.4,1.7,.02,8.4],size:.6,load:1.1,wear:['bow'],
   back:'#cdb6a2',belly:'#dcc9ba',head:'#c5a596',neck:['#a8717c','#c08f84'],wing:'#c7ad96',bar:'#5f4a40',hand:'#7a6455',tail:'#b79e8b',band:'#5f4a40',rump:'#e6dccf'},
  {id:'tore',name:'Tenta-Tore',at:[134.95,25.06,46.33,5.2],text:'Inskriven sedan 1987. Noll poäng.',hint:'Han väntar på släppet uppe på AF-borgens torn.',say:'ÄR DET FEST? JAG HAR EGEN MÖSSA!',fly:[2.7,1.5,.05,4.9],wear:['cap'],
   back:'#787e88',belly:'#868c96',head:'#3f4a55',neck:['#3a7a3f','#7a4a6c'],wing:'#7a818c',bar:'#23252b',hand:'#3d4149',tail:'#626973',band:'#202227',rump:'#b8bbc0',dots:['#2f333b',.38,'wing']},
  {id:'frasse',name:'Falafel-Frasse',at:[76.1,10,-351.9,.2],text:'Äter bara rulle. Är en rulle.',hint:'Det luktar vitlök från saluhallens gavel.',say:'VÄNTA! JAG ÄR MÄTT!',fly:[2.5,.7,.06,5.6],fat:1.62,size:1.02,load:1.9,
   back:'#8b7458',belly:'#a48e72',head:'#6b553f',neck:['#4a7a3c','#8a6a34'],wing:'#97805f',bar:'#4a3726',hand:'#54412f',tail:'#7c674d',band:'#3c2d20',rump:'#bda988'},
  {id:'mans',name:'Helt Vanlig Duva',at:[-392.5,14.1,23,4.4],text:'Är en duva. Inga följdfrågor.',hint:'En duva, absolut en duva, på stationens skorsten vid Lund C.',say:'KUTTER... KUTTER... KIAAA!',fly:[2.5,1.2,.03,3.1],gull:true,size:1.08,span:1.26,slim:.76,load:1.3,
   back:'#9aa3ae',belly:'#efeee9',head:'#f3f2ee',neck:['#f1f0eb','#f3f2ee'],wing:'#98a1ac',bar:'#dfe2e4',hand:'#a3abb5',tip:'#16171a',tail:'#f0efea',band:'#f0efea',rump:'#f0efea',bill:'#e3a916',leg:'#dca03a'},
  {id:'fraken',name:'Fröken Fräken',at:[486,0,55.5,2.2],text:'Fräknar är bara stänk från andra.',hint:'Hon solar på växthusens tak i Botaniska.',say:'JAG FÅR FLER FRÄKNAR AV DIG!',fly:[3.4,1.2,.03,5.3],
   back:'#e4e1d8',belly:'#ebe8e0',head:'#e8e4db',neck:['#e2dccf','#ded6c9'],wing:'#e3dfd5',bar:'#d9d2c4',hand:'#cfc5b4',tail:'#e2ded4',band:'#a9835f',rump:'#ece9e2',dots:['#74421f',.3]},
  {id:'rost',name:'Rost-Ragnar',at:[30.5,71.86,508.4,1.7],text:'Har suttit ute i regnet sedan 1891.',hint:'Lika röd som tegelkyrkan han sitter på, i norr.',say:'DET KNAKAR BARA LITE I VINGARNA!',fly:[2.9,.9,.05,4.3],
   back:'#8a3a1d',belly:'#a25434',head:'#6d2b16',neck:['#8a4a2a','#6a2a3a'],wing:'#a44d29',bar:'#5b2412',hand:'#7e3a20',tail:'#c4a684',band:'#a0805f',rump:'#c7ad8f'},
  {id:'olle',name:'Snigel-Olle',at:[242,0,420,2.4],text:'Har lånat en bok. Är på sidan två.',hint:'Han läser fortfarande, på universitetsbibliotekets tak.',say:'VA? NU? JAHA. STRAX.',fly:[1.75,.8,.12,6.6],slow:1.7,
   back:'#6f6448',belly:'#857a5d',head:'#554c36',neck:['#5f7a34','#7a6a3a'],wing:'#7d7152',bar:'#322c1e',hand:'#473f2c',tail:'#655b41',band:'#2c261a',rump:'#978b6c',dots:['#453d29',.3,'wing']},
  {id:'sigge',name:'Siesta-Sigge',tree:[-430,-560],at:[-441.7,9,-585,.6],text:'Sover med ett öga. Det andra också.',hint:'Han snarkar i en trädtopp i Stadsparken.',say:'FEM MINUTER TILL...',fly:[2.3,.5,.05,3.9],sleepy:true,wear:['nightcap'],
   back:'#5f7089',belly:'#7486a0',head:'#465670',neck:['#4a7a8a','#5a5a94'],wing:'#71829b',bar:'#28303f',hand:'#3b4558',tail:'#56657c',band:'#242b38',rump:'#a3b0c2'},
  {id:'baron',name:'Baron von Smul',at:[-285.8,0,-124.2,4.4],text:'Äter enbart smulor från vita dukar.',hint:'Han väntar på bord, högst upp på Grand Hotel.',say:'ÄR NI INTE KLÄDD? NÅJA.',fly:[3.6,.7,.02,4.8],rolls:true,wear:['tie'],
   back:'#26252c',belly:'#e3e0d9',head:'#1f1e25',neck:['#4d2f63','#2c4a6a'],wing:'#2b2a32',bar:'#dcd9d1',hand:'#1a1a1f',tail:'#e3e0d9',band:'#26252c',rump:'#e3e0d9'}];
 // ---- The model. A corner has two places, one in the air (nose along +z, middle at 0) and one sitting, and is somewhere in between when it lands or takes off. The wings are the exception: in the
 // air they are worked out anew for every picture, from eleven places along the bones. kind: 0 body, 1 head (turns), 2 tail (spreads), 3 and 4 right and left wing.
 const air=[[-.27,.018,.032,.02],[-.17,.012,.078,.06],[-.04,-.004,.109,.1],[.09,0,.113,.109],[.19,.028,.087,.09],[.26,.062,.058,.061],[.325,.098,.043,.046]], // [z, y, half the width, half the height], from the tail to the head
  sat=[[-.25,.165,.032,.022],[-.165,.195,.08,.062],[-.05,.25,.112,.1],[.055,.325,.112,.106],[.1,.42,.082,.085],[.112,.5,.056,.058],[.13,.565,.044,.046]],HEAD=[[0,.108,.352],[0,.6,.152]],FEET=.31;
 const smooth=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
 // A place on the body: r along it (0 the tail to 6 the head), a round it, out: so far outside the skin. [place, normal]
 function skin(K,r,a,fat,out=0,back=0){
  const at=q=>{const i=Math.min(5,Math.floor(q)),t=q-i,k=n=>K[clamp(n,0,6)];return [0,1,2,3].map(c=>smooth(k(i-1)[c],k(i)[c],k(i+1)[c],k(i+2)[c],t));},p=at(r),u=at(Math.min(6,r+.05)),v=at(Math.max(0,r-.05)),dz=u[0]-v[0],dy=u[1]-v[1],l=Math.hypot(dz,dy)||1,uy=dz/l,uz=-dy/l;
  const round=1+(fat-1)*clamp(1-Math.abs(r-2.5)/2.6,0,1),w=p[2]*round+out,h=p[3]*(1+(round-1)*.85)+out,s=Math.sin(a),c=Math.cos(a),drop=(round-1)*.03,nx=c/w,nu=s/h,nl=Math.hypot(nx,nu);
  return [[c*w,p[1]+uy*s*h-drop-dy/l*back,p[0]+uz*s*h-dz/l*back],[nx/nl,uy*nu/nl,uz*nu/nl]];}
 const lead=[.1,.115,.128,.138,.142,.132,.108,.072,.022,-.04,-.115],trail=[-.135,-.13,-.125,-.12,-.115,-.122,-.132,-.143,-.15,-.156,-.16]; // the front and back edge of the spread wing, at the eleven places
 function model(q,lod){
  const kind=[],pf=[],ps=[],st=[],off=[],side=[],index=[],paint=[],C=k=>rgb(q[k]||{bill:'#3b3835',leg:'#b23a34',tip:q.hand}[k]),fat=q.fat||1,slim=q.slim||1,seed=who.indexOf(q);
  const put=(k,a,na,b,nb,s=0,o=0,d=0)=>{kind.push(k);pf.push(...a,...na);ps.push(b[0],b[1]-FEET,b[2],...nb);st.push(s);off.push(o);side.push(d);return kind.length-1;},tri=(a,b,c,x,y=x,z=x)=>{index.push(a,b,c);paint.push(...x,...y,...z);},quad=(a,b,c,d,x,y=x,z=x,w=x)=>{tri(a,b,c,x,y,z);tri(a,c,d,x,z,w);};
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],onHead=(p,n)=>put(1,add(HEAD[0],p),n,add(HEAD[1],p),n),spotted=n=>hash(n,seed,7)<q.dots[1],dot=q.dots&&rgb(q.dots[0]),blend=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
  // The body
  const rings=[[0,.5,1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6],[0,1,2,3,4,5,6],[0,1.6,3,4.4,6]][lod],n=[10,8,5][lod];let was=null;
  const hue=(r,a)=>{const s=Math.sin(a),low=clamp(.5-s*1.2,0,1),body=blend(C('back'),C('belly'),low),neck=blend(rgb(q.neck[0]),rgb(q.neck[1]),.5+.5*Math.sin(a*3+r*2));return r<1.6?blend(C('rump'),body,clamp((r-.7)/.9,0,1)):r<3.7?body:r<4.3?blend(body,neck,(r-3.7)/.6):r<5.2?neck:blend(neck,C('head'),clamp((r-5.2)/.5,0,1));};
  for(const [j,r] of rings.entries()){const row=[];for(let i=0;i<n;i++){const a=(i+.5*(j%2)*(lod<2))/n*tau,[p,m]=skin(air,r,a,fat),[p2,m2]=skin(sat,r,a,fat);row.push([put(0,p,m,p2,m2),hue(r,a)]);}
   if(was)for(let i=0;i<n;i++){const k=(i+1)%n,[a,b,c,d]=[was[i],row[i],row[k],was[k]];quad(a[0],b[0],c[0],d[0],a[1],b[1],c[1],d[1]);}was=row;}
  if(dot&&!q.dots[2])for(let k=0,all=[64,26,8][lod];k<all;k++){const H=n=>hash(k,n,821),r=.9+4.6*H(1),a=-.5+4.1*H(2),e=(.1+.13*H(3))*(lod?1.3:1),z=e*(r>3.6?1.7:.9),o=lod>1?.012:.0035,pin=(r,a)=>put(0,...skin(air,r,a,fat,o),...skin(sat,r,a,fat,o));quad(pin(r+e,a),pin(r,a+z),pin(r-e*.9,a+.1),pin(r-.02,a-z*.9),dot);}
  // The head: a ball, a bill with a white patch over it, and eyes. (A gull has more of a bill.)
  {const [m,h]=[[9,6],[7,4],[5,3]][lod],big=q.gull?1.12:1,rows=[];for(let j=0;j<=h;j++){const b=j/h*Math.PI,row=[];for(let i=0;i<m;i++){const a=i/m*tau,v=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];row.push(onHead([v[0]*.05*big,v[1]*.054*big,v[2]*.062*big],v));}rows.push(row);}
   const c=C('head');for(let j=0;j<h;j++)for(let i=0;i<m;i++){const k=(i+1)%m,x=c;quad(rows[j][i],rows[j+1][i],rows[j+1][k],rows[j][k],x);}
   const L=q.gull?.155:.112,z=.05*big,w=.019,t=onHead([0,-.02,L],[0,0,1]),b=[[w,-.002,z],[0,.017,z],[-w,-.002,z],[0,-.026,z]].map(p=>onHead(p,[p[0]*40,p[1]*30,.3])),bill=C('bill');for(let k=0;k<4;k++)tri(b[k],b[(k+1)%4],t,bill);
   if(!lod&&!q.gull){const y=rgb('#d9d4c8');quad(onHead([.014,.004,z-.002],[.5,.8,.2]),onHead([-.014,.004,z-.002],[-.5,.8,.2]),onHead([-.009,.003,z+.024],[-.5,.8,.2]),onHead([.009,.003,z+.024],[.5,.8,.2]),y);}
   if(q.gull){const y=rgb('#c22618');for(const s of [-1,1])tri(onHead([s*.008,-.02,z+.06],[s,0,0]),onHead([s*.007,-.026,z+.085],[s,0,0]),onHead([s*.011,-.034,z+.06],[s,0,0]),y);}
   if(lod<2)for(const s of [-1,1])for(const [r,x,c] of [[.0165,.0475,rgb(q.gull?'#e8d9a0':'#e0641c')],[.0095,.0505,rgb('#08080a')]]){const e=[0,1,2,3,4,5].map(k=>onHead([s*x*big,.012+r*Math.sin(k*tau/6),.026+r*Math.cos(k*tau/6)],[s,.25,.2]));for(let k=2;k<6;k++)tri(e[0],e[k-1],e[k],c);}}
  // The tail: four feathers side by side with a dark band across, and jagged at the end
  {const F=lod>1?1:lod?2:4,rows=[0,.72,1],at=(u,t)=>{const x=(u*2-1),reach=1-.1*x*x;return [[x*mix(.028,.115,t),.02-.012*t,-.25-.215*t*reach],[x*mix(.026,.052,t),.17-.085*t,-.235-.2*t*reach]];},pin=(u,t)=>{const [a,b]=at(u,t);return put(2,a,[0,1,.05],b,[0,.9,-.42]);};
   for(let k=0;k<F;k++){const e=rows.map(t=>[pin(k/F,t),pin((k+1)/F,t)]);quad(e[0][0],e[1][0],e[1][1],e[0][1],k%2?C('tail'):blend(C('tail'),C('back'),.35));quad(e[1][0],e[2][0],e[2][1],e[1][1],C('band'));if(lod<2){const p=pin((k+.5)/F,1.1);tri(e[2][0],p,e[2][1],C('band'));}}}
  // The legs: straight down when it sits, and along the belly in the air
  if(lod<2)for(const s of [-1,1]){const c=C('leg'),leg=(x,y,z)=>put(0,[x*.75,-.082-.02*(.2-y)-(fat-1)*.05,-.07-(.2-y)*.75-z*.4],[0,-1,0],[x,y,z],[0,.3,.9]),r=.0085;
   const top=[[-r,0],[r,0],[0,-r*1.6]].map(([a,b])=>leg(s*.05+a,.2,b-.01)),low=[[-r,0],[r,0],[0,-r*1.6]].map(([a,b])=>leg(s*.055+a,.012,b+.01));for(let k=0;k<3;k++)quad(top[k],low[k],low[(k+1)%3],top[(k+1)%3],c);
   for(const a of [-.6,0,.6,3.14]){const l=a>3?.035:.062,x=s*.055,z=.01,p=leg(x+Math.sin(a)*l,.004,z+Math.cos(a)*l);tri(leg(x-r*Math.cos(a),.014,z+r*Math.sin(a)),p,leg(x+r*Math.cos(a),.014,z-r*Math.sin(a)),c);}}
  // The wings. Upper side: rows from the front edge to the back, so that the two dark bars of a pigeon come out sharp. Under side: pale. Then the tips of the quills.
  const along=[[0,2,4,5,6,7,8,9,10],[0,2,4,7,10],[0,4,10]][lod],across=[[0,.26,.46,.56,.7,.8,1],[0,.45,.62,1],[0,.55,1]][lod];
  for(const s of [1,-1]){
   const pin=(k,f,d,past=0)=>{const o=(mix(lead[k],trail[k],f)-past)*slim,u=k/10,a=mix(mix(-.45,.55,clamp(u*1.4,0,1)),mix(1.15,.95,u),f),r=Math.max(0,3.85-u*5.3),[p,m]=skin(sat,r,a,fat,d>1?.019:d>0?.015:.005,Math.max(0,u-.72)*.62+past);p[0]*=s;m[0]*=s;return put(s>0?3:4,[0,0,0],[0,1,0],p,m,k,o,d);};
   const cover=(k,f)=>{const out=k>=5;return f<.4?blend(C('wing'),C('back'),.25):f>.46&&f<.56&&!out||f>.7&&f<.8&&!out?C('bar'):k>=9?C('tip'):out?f<.3?blend(C('wing'),C('hand'),.35):C('hand'):f>.8?blend(C('wing'),C('hand'),.55):C('wing');};
   for(const d of lod>1?[1]:[1,-1]){const A=d>0?across:lod?[0,1]:[0,.4,1],V=along.map(k=>A.map(f=>pin(k,f,d)));
    for(let i=1;i<along.length;i++)for(let j=1;j<A.length;j++){const k=(along[i]+along[i-1])/2,f=(A[j]+A[j-1])/2;let c=d>0?cover(k,f):j<2&&A.length>2?blend(C('belly'),C('wing'),.5):blend(C('hand'),rgb('#c9ccd0'),k>8.6&&q.gull?0:.45);if(d>0&&q.dots?.[2]&&spotted(i*13+j+(s>0?50:0))&&k<8.6)c=dot;quad(V[i-1][j-1],V[i][j-1],V[i][j],V[i-1][j],c);}}
   if(dot&&!q.dots[2]&&lod<2)for(let k=0;k<(lod?9:22);k++){const i=k%9,f=.08+.8*hash(k,s,822),w=.05+.05*hash(k,s,823);tri(pin(i,f,2),pin(i,f+w,2),pin(i+1,f+w*.5-.03,2),dot);}
   if(!lod)for(let i=2;i<along.length;i++){const c=along[i]>=5?blend(C(along[i]>8?'tip':'hand'),[0,0,0],.12):C('hand');tri(pin(along[i-1],1,1),pin(along[i],1,1,.038),pin(along[i],.93,1),c);} }
  // What they wear
  const hoop=(y,r,z,m,k=1)=>Array.from({length:m},(_,i)=>{const a=i/m*tau;return onHead([Math.cos(a)*r,y,z+Math.sin(a)*r*k],[Math.cos(a),.25,Math.sin(a)]);}),wall=(a,b,c)=>{for(let i=0;i<a.length;i++){const k=(i+1)%a.length;quad(a[i],b[i],b[k],a[k],typeof c==='function'?c(i):c);}},lid=(y,r,z,m,c,k=1)=>{const e=Array.from({length:m},(_,i)=>onHead([Math.cos(i/m*tau)*r,y,z+Math.sin(i/m*tau)*r*k],[0,1,0]));for(let i=2;i<m;i++)tri(e[0],e[i-1],e[i],c);},m=[14,9,6][lod];
  for(const w of q.wear||[]){
   if(w==='cap'){const k=rgb('#101114'),y=rgb('#e9e6dc');wall(hoop(.03,.054,0,m),hoop(.052,.056,-.002,m),k);wall(hoop(.052,.058,-.002,m),hoop(.075,.088,-.004,m),y);wall(hoop(.075,.088,-.004,m),hoop(.088,.08,-.004,m),y);lid(.088,.08,-.004,m,y);quad(onHead([.044,.036,.036],[0,1,.2]),onHead([-.044,.036,.036],[0,1,.2]),onHead([-.03,.022,.1],[0,1,.2]),onHead([.03,.022,.1],[0,1,.2]),k);}
   if(w==='hat'){const k=rgb('#131318'),p=rgb('#24242c'),t=i=>i%2?k:p,o=-.008;wall(hoop(.034,.052,o,m),hoop(.032,.092,o,m),k);lid(.036,.09,o,m,k);wall(hoop(.036,.053,o,m),hoop(.09,.05,o,m),t);wall(hoop(.09,.05,o,m),hoop(.142,.06,o,m),t);lid(.142,.06,o,m,p);wall(hoop(.037,.055,o,m),hoop(.05,.0545,o,m),rgb('#c79a35'));}
   if(w==='specs'&&lod<2)for(const s of [-1,1]){const e=(r,x)=>Array.from({length:7},(_,k)=>onHead([s*x,.012+r*Math.sin(k*tau/7),.026+r*Math.cos(k*tau/7)],[s,.4,.3])),a=e(.027,.056),b=e(.021,.058);wall(a,b,rgb('#c79a35'));quad(onHead([s*.05,.026,.05],[0,1,.4]),onHead([s*.05,.018,.052],[0,1,.4]),onHead([0,.018,.066],[0,1,.4]),onHead([0,.026,.064],[0,1,.4]),rgb('#c79a35'));}
   if(w==='bow'){const c=rgb('#d8327a'),d=rgb('#a81f5c');for(const s of [-1,1]){const a=onHead([0,.052,-.012],[0,.6,-.6]),b=onHead([s*.085,.1,-.02],[s*.3,.5,-.8]),e=onHead([s*.095,.036,-.024],[s*.3,.5,-.8]),f=onHead([s*.05,.07,-.052],[0,.6,-.9]);tri(a,b,f,c);tri(a,f,e,d);tri(b,e,f,c);const g=onHead([s*.05,.068,.015],[0,.7,.7]);tri(a,b,g,c);tri(a,g,e,d);tri(b,e,g,c);}lid(.07,.018,-.012,6,d);wall(hoop(.045,.02,-.012,6),hoop(.07,.018,-.012,6),d);}
   if(w==='nightcap'){const c=rgb('#2456a8'),y=rgb('#e6e3da'),t=i=>i%2?c:y;wall(hoop(.026,.06,-.004,m),hoop(.046,.06,-.006,m),y);wall(hoop(.046,.056,-.006,m),hoop(.09,.036,-.03,m),t);const a=hoop(.09,.036,-.03,m),b=Array.from({length:m},(_,i)=>onHead([.02+Math.cos(i/m*tau)*.014,.088+Math.sin(i/m*tau)*.014,-.105],[Math.cos(i/m*tau),Math.sin(i/m*tau),-.3]));wall(a,b,t);
    for(const [y0,r0,y1,r1] of [[-.024,0,-.01,.021],[-.01,.021,.012,.021],[.012,.021,.026,0]]){const g=(y,r)=>Array.from({length:6},(_,i)=>onHead([.026+Math.cos(i*tau/6)*r,.072+y,-.122+Math.sin(i*tau/6)*r],[Math.cos(i*tau/6),y*30,Math.sin(i*tau/6)]));wall(g(y0,r0),g(y1,r1),y);}}
   if(w==='tie'){const c=rgb('#c01f2e'),d=rgb('#8a1420'),on=(p,n)=>put(0,add([0,.028,.3],p),n,add([0,.525,.176],p),n);for(const s of [-1,1])for(const z of [1,-1]){const N=[0,.2*z,z];quad(on([0,.012,.006*z],N),on([s*.11,.044,.004*z],N),on([s*.11,-.044,.004*z],N),on([0,-.012,.006*z],N),c,s>0?c:d,s>0?d:c,d);}const e=[[.02,.02],[-.02,.02],[-.02,-.02],[.02,-.02]].map(([x,y])=>on([x,y,.014],[x*20,y*20,1])),f=[[.02,.02],[-.02,.02],[-.02,-.02],[.02,-.02]].map(([x,y])=>on([x,y,-.014],[x*20,y*20,-1]));quad(...e,d);quad(...f,d);for(let k=0;k<4;k++)quad(e[k],e[(k+1)%4],f[(k+1)%4],f[k],d);}
  }
  return {n:kind.length,kind:Uint8Array.from(kind),F:Float32Array.from(pf),S:Float32Array.from(ps),st:Uint8Array.from(st),off:Float32Array.from(off),side:Int8Array.from(side),index:Uint16Array.from(index),paint:Float32Array.from(paint)};}
 const models=who.map(()=>[]),modelOf=(i,lod)=>models[i][lod]??=model(who[i],lod); // (made the first time they are seen, or while the flight begins: see warm)
 // ---- One bird put into the batch: P holds its row of numbers from o on: who, x, y, z, yaw, pitch, bank, where in the beat, how deep it beats, folded, sitting, tail spread, head turned and nodding.
 const X=new Float32Array(11*9),W={d:new Float32Array(6*900)};
 function wing(ph,amp,fold,rest,long){ // where the bones are: for each of the eleven places a point, which way is forwards along the feathers, and which way is up
  const c=Math.cos(ph),s=Math.sin(ph),up=Math.max(0,-s)*amp,A=rest+amp*(.12+.9*c),B=A+amp*.62*s-.1*(1-amp)-.12*fold,sa=-.16+.34*fold+.16*up,sb=.06+1.2*fold+.7*up,la=.265*long*(1-.42*fold-.2*up),lb=.43*long*(1-.1*up),tw=-.34*s*amp;let x=.06,y=.052,z=.13-.04*fold;
  for(let k=0;k<11;k++){const out=k>4,h=k<4?0:k>4?1:.5,a=out?B:A,q=out?sb:sa,l=k?out?lb/6:la/4:0,ex=Math.cos(q)*Math.cos(a),ey=Math.sin(a),ez=-Math.sin(q)*Math.cos(a);x+=ex*l;y+=ey*l;z+=ez*l;
   const g=mix(sa*.4,sb*.62,h),t=tw*(.4+h),fx=Math.sin(g)*.9,fy=-Math.sin(t),fz=Math.cos(g),o=k*9;X[o]=x;X[o+1]=y;X[o+2]=z;X[o+3]=fx;X[o+4]=fy;X[o+5]=fz;const nx=fy*ez-fz*ey,ny=fz*ex-fx*ez,nz=fx*ey-fy*ex,n=Math.hypot(nx,ny,nz)||1;X[o+6]=nx/n;X[o+7]=ny/n;X[o+8]=nz/n;}}
 function bird1(P,o,lod){
  const q=who[P[o]],m=modelOf(P[o],lod),size=(q.size||1)*.9,sit=P[o+10],yaw=P[o+4],pit=P[o+5],ban=P[o+6],amp=P[o+8],cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),cb=Math.cos(ban),sb=Math.sin(ban),hc=Math.cos(P[o+12]),hs=Math.sin(P[o+12]),kc=Math.cos(P[o+13]),ks=Math.sin(P[o+13]),fan=.55+.75*P[o+11],n=m.n;
  const k=size,far=grow,s=k*far,Xx=(cb*cy+sb*sp*sy)*s,Xy=-sb*cp*s,Xz=(-cb*sy+sb*sp*cy)*s,Yx=(sb*cy-cb*sp*sy)*s,Yy=cb*cp*s,Yz=(-sb*sy-cb*sp*cy)*s,Zx=cp*sy*s,Zy=sp*s,Zz=cp*cy*s,ox=P[o+1],oy=P[o+2]-(1-sit)*.03*amp*Math.cos(P[o+7])*s+sit*(far-1)*FEET*k,oz=P[o+3],is=1/s;
  if(sit<1)wing(P[o+7],amp,P[o+9],.1,q.span||1);if(W.d.length<n*6)W.d=new Float32Array(n*6);const D=W.d,F=m.F,S=m.S,wide=((q.fat||1)-1)*.05;
  const cx=mix(HEAD[0][0],HEAD[1][0],sit),hy=mix(HEAD[0][1],HEAD[1][1]-FEET,sit),hz=mix(HEAD[0][2],HEAD[1][2],sit);
  for(let i=0,j=0;i<n;i++,j+=6){
   const K=m.kind[i];let x,y,z,a,b,c;
   if(K>2&&sit<1){const e=m.st[i]*9,f=m.off[i],d=m.side[i],g=K>3?-1:1;x=(X[e]+X[e+3]*f+wide)*g;y=X[e+1]+X[e+4]*f+d*.004;z=X[e+2]+X[e+5]*f;{const v=d<0?-1:1;a=X[e+6]*v*g;b=X[e+7]*v;c=X[e+8]*v;}}
   else{x=F[j];y=F[j+1];z=F[j+2];a=F[j+3];b=F[j+4];c=F[j+5];if(K===2)x*=mix(fan,1,sit);}
   if(sit>0){const t=sit;x+=(S[j]-x)*t;y+=(S[j+1]-y)*t;z+=(S[j+2]-z)*t;a+=(S[j+3]-a)*t;b+=(S[j+4]-b)*t;c+=(S[j+5]-c)*t;}
   if(K===1){x-=cx;y-=hy;z-=hz;let u=y*kc-z*ks,v=y*ks+z*kc;y=u+hy;z=v*hc-x*hs+hz;x=x*hc+v*hs+cx;u=b*kc-c*ks;v=b*ks+c*kc;b=u;c=v*hc-a*hs;a=a*hc+v*hs;}
   D[j]=ox+x*Xx+y*Yx+z*Zx;D[j+1]=oy+x*Xy+y*Yy+z*Zy;D[j+2]=oz+x*Xz+y*Yz+z*Zz;const l=is/(Math.hypot(a,b,c)||1);D[j+3]=(a*Xx+b*Yx+c*Zx)*l;D[j+4]=(a*Xy+b*Yy+c*Zy)*l;D[j+5]=(a*Xz+b*Yz+c*Zz)*l;}
  const I=m.index,C=m.paint,N=I.length;batch.reserve(N);const T=batch.data;let t=batch.n*STRIDE;batch.n+=N;
  for(let i=0,c=0;i<N;i++,c+=3,t+=STRIDE){const j=I[i]*6;T[t]=D[j];T[t+1]=D[j+1];T[t+2]=D[j+2];T[t+3]=D[j+3];T[t+4]=D[j+4];T[t+5]=D[j+5];T[t+6]=C[c];T[t+7]=C[c+1];T[t+8]=C[c+2];T[t+9]=T[t+10]=T[t+11]=0;}
 }
 let grow=1; // those who sit far off are drawn a little larger than they are, so that they can be made out
 // ---- The book
 lundBook.group({id:'flock',name:'Flocken',note:'Tolv duvor har tappat bort varandra. Flyg nära, så hänger de med.',unit:'duvor',color:'#4f6f8f',all:'Hela Flocken är samlad. Lund kan börja oroa sig.',
  icon:'M6 58C18 60 26 54 33 45 40 34 50 26 63 26 65 16 75 11 83 16 88 19 89 24 88 28L97 33 87 37C87 52 78 66 62 70L60 80H67V86H46V80H53L54 72C42 73 30 70 22 64Z',items:who.map(q=>({id:q.id,name:q.name,text:q.text,hint:q.hint,color:q.id==='sotnos'?'#1d2026':q.wing}))});
 // ---- Where they are and what they do. mode: 'home' sits where it lives; 'due' has not come yet; 'fly' is along; 'leave' makes room for another.
 const birds=who.map((q,i)=>({q,i,mode:'home',x:0,y:0,z:0,vx:0,vy:0,vz:0,ax:0,az:0,yaw:0,pitch:0,bank:0,ph:i*1.3,amp:0,fold:0,sit:1,fan:.3,hy:0,hp:0,home:null,due:0,since:0,slot:0,ly:0,tx:0,ty:0,tz:0,floor:0,under:0,squeeze:1,drop:0,next:0,roll:0,rollAt:0,fear:0,fearAt:0,quiet:0,gap:i*7%12}));
 let shown=null,line=[],lastDrip=-9,coo=0,feather=0,alarmed=-9,scared=-9,path=0,heel=0,turn=0,circle=null;
 const has=b=>lundBook.has('flock',b.q.id),swing=(a,b)=>wrap(b-a+Math.PI,tau)-Math.PI,roofAt=(x,z)=>{let y=0;for(const h of housesAt(x,z)){const v=roofHigh(h,x,z);if(v>y)y=v;}return y;};
 function homeOf(b){ // found out the first time it is asked for, when everything stands where it is going to
  if(b.home)return b.home;let [x,y,z,yaw]=b.q.at;
  if(b.q.tree){let best=1e9;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)for(const [a,c,s,seed] of treesOf(block(Math.floor(b.q.tree[0]/tile)+i,Math.floor(b.q.tree[1]/tile)+j))){const k=seed*61%1,d=Math.hypot(a-b.q.tree[0],c-b.q.tree[1])-14*Math.min(1.5,s);if(d<best&&!(k>=.38&&k<.7)){best=d;x=a;z=c;y=CROWN[0]*s+treeRise(s,seed)+CROWN[1]*s*.93;}}}
  else if(!y)y=roofAt(x,z);
  return b.home={x,y:y+FEET*.9*(b.q.size||1),z,yaw};}
 function sitDown(b){const h=homeOf(b);b.mode='home';b.x=h.x;b.y=h.y;b.z=h.z;b.yaw=h.yaw;b.vx=b.vy=b.vz=b.pitch=b.bank=b.amp=b.fold=b.roll=b.fear=0;b.sit=1;}
 const cap=()=>MOST[gfx];
 function lineUp(){line=birds.filter(b=>b.mode==='fly').sort((a,b)=>a.since-b.since);line.forEach((b,n)=>b.slot=n);}
 // A new flight: those who are found come flying one after the other. Where there are more of them than may fly along, they take turns.
 function begin(){
  line=[];circle=null;alarmed=scared=-9;for(const b of birds){b.down=null;b.try=b.drop=0;}coo=3;feather=2;path=heel=turn=0;lastDrip=-9;for(const b of birds)sitDown(b);
  const own=birds.filter(has),from=own.length>cap()?flights%own.length:0;for(let k=0;k<Math.min(cap(),own.length);k++){const b=own[(from+k)%own.length];b.mode='due';b.due=1.2+k*.85;}}
 function comeIn(b,n){
  const s=n%2?1:-1,S=Math.sin(bird.angle),C=Math.cos(bird.angle),far=24+6*R();b.mode='fly';b.since=elapsed;b.x=bird.x+C*s*far+S*16;b.z=bird.z-S*s*far+C*16;b.y=Math.max(bird.y+3+5*R(),roofAt(b.x,b.z)+3);b.vx=bird.speed*S-C*s*6;b.vz=bird.speed*C+S*s*6;b.vy=0;b.ly=b.yaw=bird.angle-s*.5;b.sit=0;b.amp=.8;b.floor=0;b.fear=0;b.next=elapsed+1.5;b.squeeze=1;b.rollAt=elapsed+6+9*R();lineUp();}
 function join(b){
  const fresh=lundBook.find('flock',b.q.id),k=(b.q.size||1);b.mode='fly';b.since=elapsed;b.ly=b.yaw;b.vx=bird.speed*.35*Math.sin(bird.angle);b.vz=bird.speed*.35*Math.cos(bird.angle);b.vy=4.5;b.fear=0;b.squeeze=1;b.floor=0;b.next=elapsed+1;b.rollAt=elapsed+5+8*R();
  bubble(b.x,b.y+.9,b.z,b.q.say);flurry(4);cooing(b,.075);for(let n=0;n<(fresh?9:4);n++)loose(n%3?1:0,b.x,b.y,b.z,(R()-.5)*7,2+3*R(),(R()-.5)*7);
  lineUp();if(line.length>cap()){const out=line[0];out.mode='leave';out.since=elapsed;lineUp();}}
 // What a pigeon sounds like: ruh, kuu-kuu. A small one is higher, a fat one lower, and one of them gets it wrong.
 function cooing(b,g){const k=(b.q.fat>1?.72:1)/Math.sqrt(b.q.size||1);tone(300*k,270*k,.16,'sine',g*.6);tone(292*k,400*k,.12,'sine',g,.2);tone(400*k,318*k,.3,'triangle',g*.7,.31);if(b.q.gull){tone(1250,1550,.08,'triangle',g*.45,.7);tone(1550,980,.26,'triangle',g*.55,.78);}else tone(330*k,290*k,.26,'sine',g*.7,.68);}
 // ---- Every step
 const ease3=t=>t*t*(3-2*t);
 const nearHawk=()=>hawk&&(hawk.mode!=='circle')&&Math.hypot(hawk.x-bird.x,hawk.y-bird.y,hawk.z-bird.z)<26;
 function step(dt){
  if(racing)return;const flying=state==='play';
  // Those who sit: it is enough to look at them now and then, until the bird is close.
  let near=null,least=60;for(const b of birds){
   if(b.mode==='due'){if(flying&&elapsed>b.due)comeIn(b,birds.filter(o=>o.mode==='fly').length);continue;}
   if(b.mode!=='home')continue;const h=b.home;if(!h||Math.abs(bird.x-h.x)>120||Math.abs(bird.z-h.z)>120)continue;const d=Math.hypot(bird.x-h.x,bird.y-h.y,bird.z-h.z);
   if(d<REACH&&flying&&!(bird.snare>0||bird.daze>0)){join(b);continue;}
   if(d<least&&!has(b)){least=d;near=b;}}
  if(near&&flying){const h=near.home;if(elapsed>coo){coo=elapsed+2.6+1.8*R();cooing(near,.06*(1-least/64)**1.4);}
   if(elapsed>feather){feather=elapsed+(least<30?1.5:2.4)+R();const f=loose(1,h.x+(R()-.5)*.6,h.y+.5,h.z+(R()-.5)*.6,(R()-.5)*3,1.8,(R()-.5)*3);f.len*=1.5;f.fall=.6;}}
  if(line.length||birds.some(b=>b.mode==='leave'))follow(dt);
 }
 // Round the one that fell: to the right of it and beyond it, as the camera sees it. Where a house is in the way another place is tried.
 const spots=[[-1.15,.05],[1.15,.3],[-.5,.95],[.55,1.1],[1.7,-.4],[-1.8,.7],[1.5,1.2],[-1.2,1.6],[.2,1.9],[-1.7,-.5]],comments=['LEVER HAN?','INTE IGEN.','VEM TAR HANS BRÖD?','DET DÄR SÅG DUMT UT.','HAN VILADE BARA.','SJU AV TIO.'];
 function spotFor(b){
  for(let k=b.try||0;k<2;k++){const [u,v]=spots[(b.slot+5*k)%10],x=bird.x+camera.c*u+camera.s*v,z=bird.z-camera.s*u+camera.c*v,y=roofAt(x,z)+FEET*.9*(b.q.size||1);if(circle.v>3||Math.abs(y-Math.max(.1,bird.y))<1.3)return [x,y,z];b.try=k+1;}
  return null;}
 function stand(b,dt){
  const [x,y,z]=b.down,k=ease(9,dt),t=elapsed*1.3+b.i*2.1,i=Math.floor(t),f=ease3(clamp((t-i)*5,0,1)),tilt=j=>(hash(j,b.i,813)-.5)*1.1,to=Math.atan2(bird.x-b.x,bird.z-b.z);b.x+=(x-b.x)*k;b.y+=(y-b.y)*k;b.z+=(z-b.z)*k;b.vx=b.vy=b.vz=0;b.sit=Math.min(1,b.sit+dt*4.5);b.amp+=(.1-b.amp)*k;b.fold+=(0-b.fold)*k;b.ph+=dt*30*(1-b.sit);
  b.yaw+=swing(b.yaw,to+(b.i%2?.35:-.35))*ease(5,dt);b.pitch-=b.pitch*k;b.bank-=b.bank*k;b.roll=0;b.hy+=(clamp(swing(b.yaw,to)+mix(tilt(i-1),tilt(i),f)*.8,-1.5,1.5)-b.hy)*ease(12,dt);b.hp+=(.35-b.hp)*ease(6,dt);}
 function follow(dt){
  const P=bird,crashed=state!=='play',v=forwardSpeed(),rush=crashed?0:clamp(Math.max(rushNow(),P.tuck||0),0,1),S=Math.sin(P.angle),C=Math.cos(P.angle),half=clamp((width/2)/(scale||400),.5,1.25),K=half/1.17;
  path+=(clamp(Math.atan2(P.vy,Math.max(6,v)),-1.1,.9)*.85-path)*ease(3.2,dt);heel+=(clamp(P.bank||0,-1.2,1.2)*.38-heel)*ease(3,dt);
  if(!crashed&&(P.snare>0||P.daze>0||nearHawk())){if(elapsed-alarmed>3){scared=elapsed;flurry(5);for(const b of line)if(R()<.6)loose(R()<.5?0:1,b.x,b.y,b.z,b.vx*.6+(R()-.5)*8,(R())*4,b.vz*.6+(R()-.5)*8);}alarmed=elapsed;}
  if(crashed&&!circle)circle={x:P.x,z:P.z,t:0,v:20,px:P.x,py:P.y,pz:P.z};if(circle){circle.t+=dt;circle.v+=(Math.hypot(P.x-circle.px,P.y-circle.py,P.z-circle.pz)/dt-circle.v)*ease(10,dt);circle.px=P.x;circle.py=P.y;circle.pz=P.z;circle.x+=(P.x+camera.s*2-circle.x)*ease(2.5,dt);circle.z+=(P.z+camera.c*2-circle.z)*ease(2.5,dt);}
  for(const b of birds){
   if(b.mode!=='fly'&&b.mode!=='leave')continue;const q=b.q,n=b.slot,row=n>>1,s=n%2?1:-1,[w,stray,lag,beat]=q.fly,t=elapsed+b.i*37,since=elapsed-b.since,shy=clamp((elapsed-scared)*5-b.i%4*.3,0,1)*(1-clamp((elapsed-alarmed-1.1-b.i%5*.35)/1.2,0,1));b.fear+=((alarmed<0?0:shy)-b.fear)*ease(shy>b.fear?7:1.6,dt);
   let X,Y,Z,cT=Math.cos(path),sT=Math.sin(path);
   if(circle){ // it is over for now: the first of them land round the one that fell and have a look at it, and the others go round and round above
    if(b.down){stand(b,dt);continue;}
    const spot=n<5&&circle.t>.1&&!crash?.doll?.wet&&spotFor(b),d=spot?Math.hypot(spot[0]-b.x,spot[2]-b.z):9;
    if(d<.8&&b.y-spot[1]<.9&&circle.v<3){b.down=spot;b.sit=.02;cooing(b,.05);if(!circle.said){circle.said=true;bubble(spot[0],spot[1]+.75,spot[2],comments[Math.floor(R()*comments.length)]);}continue;}
    if(spot){X=spot[0];Z=spot[2];Y=spot[1]+Math.min(2.2,d*.45);}
    else{const r=5+1.1*row,a=(1.2-.05*row)*circle.t+n*2.4;X=circle.x+Math.cos(a)*r;Z=circle.z-Math.sin(a)*r;Y=Math.max(P.y,0)+2.6+.8*row+.35*Math.sin(t*1.3);}
   }else if(b.mode==='leave'){X=b.x+Math.sin(b.ly)*16;Z=b.z+Math.cos(b.ly)*16;Y=b.y+3;if(since<.1)b.ly=P.angle+s*1.5;if(since>6&&Math.hypot(homeOf(b).x-P.x,b.home.z-P.z)>95){sitDown(b);continue;}}
   else{
    // The place in the line: out to the side, and further ahead the further out, so that all of them are in the picture and none in the way of the sight. Loose in a glide, a clean V at speed.
    const loosely=[[1.7,-.12,-.3],[2.75,.5,1],[3.15,-.55,2.5],[4.5,.95,3.3],[4.6,-.35,5.1],[6.1,.6,6]][Math.min(5,row)],m=(stray*(1-.65*rush)),one=n===line.length-1&&line.length>2&&!(n%2)?.2:0;
    let u=mix(loosely[0]*(s>0?1:1.06),1.55+.85*row,rush)*Math.max(.52,K)+m*(.34*Math.sin(t*.41)+.2*Math.sin(t*.97+b.i)),h=mix(loosely[1]*(s>0?1:-.6)+(s>0?0:.15),.12*row,rush)+m*(.3*Math.sin(t*.57+1)+.16*Math.sin(t*1.31)),f=mix(loosely[2]+(s>0?.5:0),-.2+1.15*row,rush)+(1-Math.min(1,K))*2.2+m*(.55*Math.sin(t*.33+2)+.2*Math.sin(t*.83))-(q.slow||0);
    if(q.sleepy)h-=1.7*ramp(Math.sin(t*.52),.86,1)*(1-rush);
    if(b.squeeze<1){u=mix(1.35+.16*row,u,b.squeeze);h+=(1-b.squeeze)*(.25+.35*row);} // down between the houses they draw together
    u=Math.max(u,1.3);u+=b.fear*(9+b.i%4*2);h+=b.fear*(3+b.i%5);f+=b.fear*(b.i%3-1)*5;
    b.ly+=swing(b.ly,P.angle)*ease(5.2-.45*row,dt);const sy=Math.sin(b.ly),cy=Math.cos(b.ly),ch=Math.cos(heel),sh=Math.sin(heel),side=(u*ch*s+h*sh),up=h*ch-u*sh*s;
    X=P.x+cy*side+sy*(f*cT-up*sT);Z=P.z-sy*side+cy*(f*cT-up*sT);Y=P.y+up*cT+f*sT;}
   // Over the roofs, never through them. (Each of them looks down every fourth step.)
   if(--b.gap<=0){b.gap=4;const ax=X-b.x,az=Z-b.z;b.under=roofAt(b.x,b.z);const on=roofAt(X,Z);let wide=1;
    if(!circle&&b.mode==='fly'){const sy=Math.sin(b.ly),cy=Math.cos(b.ly),u=2.4+.5*row;if(roofAt(P.x+cy*s*u+sy*2,P.z-sy*s*u+cy*2)>P.y-.6||on>Y-.3&&b.squeeze>.9)wide=0;}
    b.wide=wide;b.low=Math.max(b.under,on,roofAt(b.x+b.vx*.3,b.z+b.vz*.3),roofAt(b.x+b.vx*.62,b.z+b.vz*.62));}
   b.squeeze+=((b.wide??1)-b.squeeze)*ease(b.wide?.9:3.2,dt);const floor=b.low?b.low+.85:0;b.floor+=(floor-b.floor)*ease(floor>b.floor?7:2.2,dt);
   if(!circle||b.slot>4)Y=Math.max(Y,b.floor,.7);
   // After it like something on a soft spring, with the speed of its place as a start: they swing out in turns, fall behind when the bird dives, and catch up.
   const mx=(X-b.tx)/dt,my=(Y-b.ty)/dt,mz=(Z-b.tz)/dt,fresh=since<.1||Math.abs(mx)+Math.abs(my)+Math.abs(mz)>190;b.tx=X;b.ty=Y;b.tz=Z;let dx=X-b.x,dy=Y-b.y,dz=Z-b.z;const far=Math.hypot(dx,dy,dz),near=far>9?9/far:1,k=w*(1+1.6*b.fear)*(circle?1.9:1),kv=2*k*.92,keep=1-lag;
   let ax=k*k*dx*near+kv*((fresh?P.speed*S:mx)*keep-b.vx),ay=k*k*dy*near*1.3+kv*((fresh?0:my)*keep-b.vy),az=k*k*dz*near+kv*((fresh?P.speed*C:mz)*keep-b.vz);
   const go=Math.hypot(ax,ay,az),most=(since<1.2?26:34)+34*b.fear+(circle?40:0)+Math.min(40,far*2);if(go>most){const c=most/go;ax*=c;ay*=c;az*=c;}
   if(!circle&&b.mode==='fly'){ // out of the way of the picture: nobody between the camera and what lies ahead of the bird
    const ux=b.x-P.x,uz=b.z-P.z,L=ux*C-uz*S,A=ux*S+uz*C,H=b.y-P.y;if(Math.abs(L)<1.35&&A>-5.5&&A<16&&Math.abs(H)<3.4){const c=46*(1.35-Math.abs(L))*(L*s<0?.55:1);ax+=C*s*c;az-=S*s*c;}}
   for(const o of line)if(o!==b){const ux=b.x-o.x,uy=b.y-o.y,uz=b.z-o.z,d=ux*ux+uy*uy+uz*uz;if(d<1.9&&d>1e-4){const l=Math.sqrt(d),c=13*(1.38-l)/l;ax+=ux*c;ay+=uy*c;az+=uz*c;}}
   b.vx+=ax*dt;b.vy+=ay*dt;b.vz+=az*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const over=b.under+(circle?.2:.4);if(b.y<over){b.y+=(over-b.y)*ease(14,dt);if(b.vy<0)b.vy*=.8;}
   // How it is held: nose along its way, leaning into the turn, and wings as hard at work as it takes.
   const V=Math.hypot(b.vx,b.vz),go2=V>2?Math.atan2(b.vx,b.vz):b.yaw;b.yaw+=swing(b.yaw,go2)*ease(7.5,dt);b.ax+=(ax-b.ax)*ease(5,dt);b.az+=(az-b.az)*ease(5,dt);
   const across=b.ax*Math.cos(b.yaw)-b.az*Math.sin(b.yaw),onward=b.ax*Math.sin(b.yaw)+b.az*Math.cos(b.yaw);b.bank+=(clamp(Math.atan(across/9.8)*.95,-1.2,1.2)-b.bank)*ease(6,dt);b.pitch+=(clamp(Math.atan2(b.vy,Math.max(5,V))*.8+.05,-1.15,.8)-b.pitch)*ease(6,dt);
   const fold=clamp((-b.vy-9)/14,0,1)*.8+.35*rush*(b.vy<2?1:0),work=clamp(.62+b.vy*.09+onward*.035+(since<1?.8:0)+b.fear*.5+(circle?.35:0),0,1.25),glide=ramp(Math.sin(t*(q.gull?.7:.93)+Math.sin(t*.31)*2),q.gull?-.35:.45,q.gull?.1:.75)*(1-clamp(work-.65,0,.35)/.35);
   b.fold+=(fold-b.fold)*ease(6,dt);b.amp+=(clamp(work*(1-.96*glide)*(1-.9*fold),.02,1.15)*.86-b.amp)*ease(7,dt);b.ph=(b.ph+dt*tau*beat*(.72+.32*work)*(.5+.5*Math.min(1,b.amp*3)))%tau;
   b.fan+=(clamp(.25+Math.abs(b.bank)*.5+(b.vy>0?b.vy*.06:0)+(onward<-4?.5:0),0,1.2)-b.fan)*ease(5,dt);b.sit=Math.max(0,b.sit-dt*4);
   b.hy+=(clamp(q.sleepy?0:.5*Math.sin(t*.8)*ramp(Math.sin(t*.37),.3,.6)-s*.25*ramp(Math.sin(t*.23+2),.5,.8),-1,1)-b.hy)*ease(5,dt);b.hp+=((q.sleepy?.35:0)-b.pitch*.45-b.hp)*ease(5,dt);
   if(q.rolls&&!crashed&&elapsed>b.rollAt&&since>4&&b.fear<.1&&Math.abs(b.bank)<.5){b.rollAt=elapsed+12+9*R();b.roll=1e-3;swish();}
   if(b.roll>0){b.roll+=dt/.95;if(b.roll>=1)b.roll=0;}
   if(b.drop&&elapsed>b.drop){b.drop=0;if(!crashed&&b.mode==='fly')let1go(b);}
  }}
 // ---- They do as the bird does: when it lets go of something so do some of them, a moment later. Ordinary drops, only smaller, that land and hit like all others.
 function let1go(b){
  if(elapsed-lastDrip<[.05,.08,.13][gfx]){b.drop=elapsed+.06;return;}lastDrip=elapsed;const k=(b.q.load||1),S=Math.sin(b.yaw),C=Math.cos(b.yaw),seed=70001+Math.floor(elapsed*50)*13+b.i;
  const p={x:b.x-S*.36,y:b.y-.06,z:b.z-C*.36,vx:b.vx,vy:Math.min(2,b.vy)-7.5,vz:b.vz,big:k>1.6,r:.062*k,dark:seed%4===0,hot:false,gush:0,age:0,seed,alt:b.y,spread:.62*Math.sqrt(k),dive:false,fast:false,bent:0,lock:null,cross:null,flock:true};p.end=landingTime(p);drops.push(p);}
 {const old=drop;drop=()=>{const n=sprayCount;old();if(sprayCount===n||!line.length||racing)return;const first=!!drops.at(-1)?.big;
   for(const b of line)if(!b.drop&&elapsed>b.next&&b.fear<.2&&R()<(first?.7:.07)&&Math.hypot(b.x-bird.x,b.z-bird.z)<13){b.drop=elapsed+.06+.42*R();b.next=b.drop+[.55,.75,1][gfx]+.7*R();}};}
 // (The jet of the bird hangs together from drop to drop, in the order of the list. Theirs are drawn one by one.)
 {const old=buildJets;buildJets=()=>{let mine=false;for(const d of drops)if(d.flock){mine=true;break;}if(!mine)return old();const all=drops;drops=all.filter(d=>!d.flock);try{old();}finally{drops=all;}
   for(const d of all)if(d.flock){const t=d.age,vy=d.vy-gravity*t;droplet(d.x+d.vx*t,d.y+d.vy*t-gravity*t*t/2,d.z+d.vz*t,d.vx*.5,vy,d.vz*.5,d.r*(.8+.2*Math.min(1,t*3)),1.35+Math.min(.8,-vy*.03),d.seed);}};}
 // A good hit is worth a somersault.
 {const old=award;award=(base,label,p,y,pos)=>{old(base,label,p,y,pos);if(base>=80&&line.length&&!racing){const b=line[Math.floor(R()*line.length)];if(!b.roll&&b.fear<.1)b.roll=1e-3;}};}
 {const old=reset;reset=()=>{old();begin();};}
 {const old=updateWarmth;updateWarmth=dt=>{old(dt);step(dt);};}
 {const old=advanceCrash;advanceCrash=dt=>{old(dt);if(dt>0&&line.length&&!racing)follow(Math.min(dt,.04));};}
 // (What the first of them to land says. After a crash the game itself writes nothing in the picture.)
 {const old=render;render=dt=>{old(dt);if(state==='crash'&&circle?.said&&bubbles.length)drawWorldText();};}
 // ---- In the picture. A row of numbers for each that can be seen; the replay puts its own in their place.
 const now=new Float32Array(POSE*12);
 function rows(to,see){let n=0;for(const b of birds){
   if(b.mode==='due'||see&&!see(b))continue;const o=n++*POSE;to[o]=b.i;to[o+1]=b.x;to[o+2]=b.y;to[o+3]=b.z;to[o+4]=b.yaw;to[o+5]=b.pitch;to[o+6]=b.bank+(b.roll>0?ease3(b.roll)*tau*(b.slot%2?1:-1):0);to[o+7]=b.ph;to[o+8]=b.amp;to[o+9]=b.fold;to[o+10]=b.sit;to[o+11]=b.fan;
   if(b.mode==='home'){ // it looks about in jerks as they do, and at the bird when it comes near; one of them sleeps
    const t=elapsed*.8+b.i*5.3,i=Math.floor(t),f=ease3(clamp((t-i)*5,0,1)),d=Math.hypot(bird.x-b.x,bird.z-b.z),look=k=>1.9*(hash(k,b.i,811)-.5),at=clamp(swing(b.yaw,Math.atan2(bird.x-b.x,bird.z-b.z)),-1.5,1.5),k=b.q.sleepy?0:1-ramp(d,18,34);
    to[o+12]=b.q.sleepy?.5:mix(mix(look(i-1),look(i),f),at,k);to[o+13]=b.q.sleepy?.75+.08*Math.sin(elapsed*1.4):.25*ramp(hash(i,b.i,812),.75,.8)*f-.3*k*clamp((bird.y-b.y)/14,-.6,1);to[o+2]+=b.q.sleepy?0:.012*Math.sin(elapsed*2+b.i);}
   else{to[o+12]=b.hy;to[o+13]=b.hp;}}
  return n;}
 function fill(){
  batch.n=0;if(racing||state==='menu')return;const far=[260,190,130][gfx],near=[[7.5,24],[0,9],[0,4.8]][gfx];let P=now,n;
  if(shown){P=shown;n=P.length/POSE;}else n=rows(now,b=>Math.abs(b.x-camera.x)<far&&Math.abs(b.z-camera.z)<far&&(b.mode==='home'?!!homeOf(b):true));
  for(let k=0;k<n;k++){const o=k*POSE,x=P[o+1],y=P[o+2],z=P[o+3];if(!inView(x,y,z,1.5))continue;const d=Math.hypot(x-camera.x,y-camera.y,z-camera.z);if(d>far)continue;
   const sits=P[o+10]>.9;grow=sits?1+.9*ramp(d,12,75):1;bird1(P,o,d<near[0]?0:d<near[1]*grow?1:2);
   if(fastest&&!sits){const b=birds[P[o]],on=b.under+.07,high=y-on;if(high<45)blob(x,on,z,.42+high*.01,.42+high*.01,0,.6*clamp(1-high/50,.3,1));}
   if(sits&&!shown&&!has(birds[P[o]])&&d>9&&state==='play')glint(x,y+.5*grow,z,d,birds[P[o]].i);}
  grow=1;}
 // The glint that gives them away: a star of light that comes and goes.
 const spark=[[1.5,1.4,1.05],[.5,.46,.32],[0,0,0]],up3=[[0,1,0],[0,1,0],[0,1,0]];
 function glint(x,y,z,d,i){
  const t=(elapsed*.55+i*.37)%1,g=t<.42?Math.sin(t/.42*Math.PI)**1.5:0;if(g<.02)return;const c=camera,rx=c.c,rz=-c.s,ux=c.sp*c.s,uy=c.cp,uz=c.sp*c.c,r=(.35+d*.024)*g*(1-ramp(d,150,240)),a0=t*1.6,k=.6/Math.max(.6,d);x+=(c.x-x)*k;y+=(c.y-y)*k;z+=(c.z-z)*k;
  const p=(a,q)=>{const s=Math.sin(a+a0)*q*r,h=Math.cos(a+a0)*q*r;return [x+rx*s+ux*h,y+uy*h,z+rz*s+uz*h];},m=[x,y,z];for(let j=0;j<4;j++){const a=j*tau/4,A=p(a-tau/8,.16),B=p(a,1),C=p(a+tau/8,.16);glow.smooth([m,A,B],up3,[spark[0],spark[1],spark[2]]);glow.smooth([m,B,C],up3,[spark[0],spark[2],spark[1]]);}}
 solidScene.push(batch);shadowCasters.push(batch);workshop.fill(()=>{fill();batch.upload();});
 // ---- What the replay remembers
 {const old=record;record=()=>{old();const f=replay.at(-1);if(!f||racing)return;f.flock=none;if(!line.length&&!birds.some(b=>b.mode==='home'&&Math.abs(b.x-bird.x)<70&&Math.abs(b.z-bird.z)<70))return;const to=new Float32Array(POSE*12),n=rows(to,b=>(b.mode!=='home'||b.home)&&Math.abs(b.x-bird.x)<70&&Math.abs(b.z-bird.z)<70);f.flock=to.subarray(0,n*POSE);};}
 {const old=withSnapshot;withSnapshot=(f,draw)=>{const was=shown;shown=f.flock||none;try{old(f,draw);}finally{shown=was;}};}
 for(const b of birds)b.slot=b.i;
 return {birds,who,homeOf,join,begin,get flying(){return line;},fill,triangles:()=>batch.n/3};
})();
