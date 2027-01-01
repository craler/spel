'use strict';
// ---- A postcard to send home. In a pause the camera lets go of the bird and takes a picture of it with the nearest known place behind, and that becomes a card with a stamp, a postmark and, well, a greeting.
// It can be saved or sent on from the phone. Nothing leaves the device by itself.
const lundCard=(()=>{
 const box=document.createElement('div');box.id='kort';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Vykort');
 box.innerHTML='<figure><img alt="Vykort: Hälsningar från Lund"></figure><p><button type="button" data-kort="send" class="ja"></button><button type="button" data-kort="turn">Ny vinkel</button><button type="button" data-kort="close">Tillbaka</button></p>';document.body.append(box);
 const img=box.querySelector('img'),send=box.querySelector('[data-kort=send]');let file=null,link='',turn=0,busy=false,sent=false;
 const sheet=document.createElement('style');sheet.textContent=`#kort{position:fixed;inset:0;z-index:60;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:calc(16*var(--u));justify-items:center;align-items:center;padding:calc(22*var(--u)) max(calc(22*var(--u)),env(safe-area-inset-right)) max(calc(20*var(--u)),env(safe-area-inset-bottom)) max(calc(22*var(--u)),env(safe-area-inset-left));background:rgba(14,18,24,.72)}#kort[hidden]{display:none}
#kort figure{margin:0}#kort img{display:block;max-width:100%;max-height:calc(100vh - 128*var(--u));max-height:calc(100dvh - 128*var(--u) - env(safe-area-inset-bottom));border-radius:calc(3*var(--u));box-shadow:0 calc(14*var(--u)) calc(44*var(--u)) rgba(0,0,0,.5);transform:rotate(-1.4deg);animation:kort .38s cubic-bezier(.2,.9,.3,1.12)}#kort.om img{animation:none}
@keyframes kort{from{transform:translateY(60%) rotate(9deg);opacity:0}}@media(prefers-reduced-motion:reduce){#kort img{animation:none}}
#kort p{display:flex;flex-wrap:wrap;justify-content:center;gap:calc(10*var(--u));margin:0}#kort button{font:inherit;font-size:calc(18*var(--u));font-weight:var(--ljus);color:var(--vit);background:var(--bla,#15458c);padding:.6em 1.1em;border:0;border-radius:calc(7*var(--u));box-shadow:inset 0 0 0 calc(2*var(--u)) var(--bla,#15458c),inset 0 0 0 calc(3.6*var(--u)) currentColor;cursor:pointer}
#kort button.ja{background:var(--gron);box-shadow:inset 0 0 0 calc(2*var(--u)) var(--gron),inset 0 0 0 calc(3.6*var(--u)) currentColor}#kort button:focus-visible{outline:3px solid var(--vit);outline-offset:3px}
.panel[data-kind=pause] #brief{height:min(calc(480*var(--u)),100%)}.wide .panel[data-kind=pause] #brief{height:min(calc(352*var(--u)),100%)}.tall .panel[data-kind=pause] #brief{height:min(calc(344*var(--u)),100% - calc(24*var(--u)))}
.paus .hallplats{grid-template-rows:calc(56*var(--u)) minmax(0,1fr) auto}:is(.wide,.tall) .paus .hallplats{grid-template-rows:calc(42*var(--u)) minmax(0,1fr) auto}
.hallplats .hem{justify-self:start;display:flex;align-items:center;gap:.5em;border:0;font:inherit;font-size:calc(20*var(--u));font-weight:var(--ljus);padding:.55em 1em;cursor:pointer}.hallplats .hem svg{width:1.3em;height:1.3em}:is(.wide,.tall) .hallplats .hem{font-size:calc(16.5*var(--u))}.hallplats .hem:focus-visible{outline:3px solid var(--vit);outline-offset:2px}
.tall #kort button{font-size:calc(16*var(--u));padding:.62em .8em}.tall #kort p{gap:calc(8*var(--u));flex-wrap:nowrap}`;document.head.append(sheet);
 // Where the camera can stand: not in a house or a crown, and with nothing between it and the bird.
 const roof=(x,z)=>{let y=groundAt(x,z)||0;for(const h of housesAt(x,z))y=Math.max(y,roofHigh(h,x,z));return y;},
  leafy=(x,y,z)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of lundCells.get(Math.floor(x/tile)+i,Math.floor(z/tile)+j)?.trees||[])if(Math.hypot(t.x-x,(y-4.4*t.size)*.9,t.z-z)<2.5*t.size)return true;return false;},
  clear=(x,y,z)=>{for(let k=0;k<4;k++){const f=k/4,px=mix(x,bird.x,f),py=mix(y,bird.y,f),pz=mix(z,bird.z,f);if(py<roof(px,pz)+.3||leafy(px,py,pz))return false;}return true;};
 const places=()=>cardPlaces.map(p=>({p,d:Math.hypot(p.at[0]-bird.x,p.at[1]-bird.z)})).filter(q=>q.d>32&&q.d<420).sort((a,b)=>Math.abs(a.d-110)-Math.abs(b.d-110));
 // A picture of a recorded moment (see record in game.js), with what was hit behind the bird. ratio: width to height.
 function past(f,at,ratio){
  const w=Math.min(width,height*ratio),h=w/ratio,c=document.createElement('canvas'),plain=density;density=Math.max(density,Math.min(1200/w,2.5,Math.sqrt([5e6,3.2e6,2.2e6][gfx]/(width*height))));if(density!==plain)fit();
  try{withSnapshot(f,()=>{
   bird={...bird,lid:1,film:1};hawk=null;popups=[];bubbles=[];
   const reach=at?Math.hypot(at[0]-bird.x,at[2]-bird.z):0,toward=reach>1.5?Math.atan2(at[0]-bird.x,at[2]-bird.z):bird.angle+.5,tip=at?clamp(Math.atan2(bird.y+.6-at[1],Math.max(6,reach))*.55,-.1,.62):.1;let s=null;
   for(const d of [.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.3,-2.3,3.1]){for(const [far,up] of [[2.7,.5],[2.1,.9],[1.7,1.3]]){const yaw=toward+d,x=bird.x-far*Math.sin(yaw),z=bird.z-far*Math.cos(yaw),y=Math.max(.5,bird.y+up+Math.max(0,tip)*1.9);if(clear(x,y,z)){s={x,y,z,yaw};break;}}if(s)break;}
   s||={x:bird.x-2.6*Math.sin(toward),y:bird.y+1.3,z:bird.z-2.6*Math.cos(toward),yaw:toward};
   scale=Math.min(w,h*1.35)*.86;const yaw=s.yaw+.16;camera={x:s.x,y:s.y,z:s.z,s:Math.sin(yaw),c:Math.cos(yaw),cp:Math.cos(tip),sp:Math.sin(tip),cr:1,sr:0,near:.05};
   draw3D();c.width=Math.round(w*density);c.height=Math.round(h*density);c.getContext('2d').drawImage(glCanvas,Math.round((width-w)/2*density),Math.round((height-h)/2*density),c.width,c.height,0,0,c.width,c.height);
  });}finally{if(density!==plain){density=plain;fit();}pausedDrawn=false;}
  return c;
 }
 // The ways to take it, one after the other: with a known place behind; from in front, face to face; the next place; from the side and below; from above.
 function stand(n){
  const near=places(),a=near.length?near[0]:null,b=near[1]||a,to=q=>q?Math.atan2(q.p.at[0]-bird.x,q.p.at[1]-bird.z):bird.angle+2.7,
   ways=[[to(a),2.5,.3,.07,a],[bird.angle+Math.PI-.5,2.1,.16,.05,null],[to(b),2.7,.42,.1,b],[bird.angle+1.9,2.3,-.34,-.13,null],[bird.angle+.5,3.1,1.5,.42,null]],[yaw,far,up,tip,q]=ways[n%ways.length];
  for(const d of [0,.3,-.3,.65,-.65,1.1,-1.1,1.7,-1.7,2.4,3.1])for(const f of [1,.75])for(const h of [up,up+.7]){const y=yaw+d,x=bird.x-far*f*Math.sin(y),z=bird.z-far*f*Math.cos(y),cy=Math.max(.4,bird.y+h*f);if(clear(x,cy,z))return {x,y:cy,z,yaw:y,tip:tip+(h-up)*.3,q:Math.abs(d)<.5?q:null};}
  return {x:bird.x-far*Math.sin(yaw),y:bird.y+1.2,z:bird.z-far*Math.cos(yaw),yaw,tip:.3,q};
 }
 function shoot(){
  const upright=ui.form==='tall',ratio=upright?3/4:3/2,w=Math.min(width,height*ratio),h=w/ratio,keep={camera,scale,density},head={lookYaw:bird.lookYaw,lookPitch:bird.lookPitch,lookRoll:bird.lookRoll,lid:bird.lid,film:bird.film};
  density=Math.max(density,Math.min(1500/Math.max(w,h),2.5,Math.sqrt([5e6,3.2e6,2.2e6][gfx]/(width*height))));if(density!==keep.density)fit();
  const c=document.createElement('canvas');let s;
  try{
   s=stand(turn);scale=Math.min(w,h*1.25)*.92;
   const aside=Math.atan(.15*w/scale)*(upright?.35:1)*(turn%2?-1:1),yaw=s.yaw+aside,dx=s.x-bird.x,dz=s.z-bird.z,to=wrap(Math.atan2(dx,dz)-bird.angle+Math.PI,tau)-Math.PI;
   camera={x:s.x,y:s.y,z:s.z,s:Math.sin(yaw),c:Math.cos(yaw),cp:Math.cos(s.tip),sp:Math.sin(s.tip),cr:1,sr:0,near:.05};
   Object.assign(bird,{lookYaw:Math.abs(to)<.9?to*.8:Math.sign(to)*clamp(Math.abs(to)-.7,.5,1.9),lookPitch:clamp(Math.atan2(s.y-bird.y-.3,Math.hypot(dx,dz))*.6,-.5,.5),lookRoll:.12,lid:1,film:1}); // it knows where the camera is
   draw3D();c.width=Math.round(w*density);c.height=Math.round(h*density);c.getContext('2d').drawImage(glCanvas,Math.round((width-w)/2*density),Math.round((height-h)/2*density),c.width,c.height,0,0,c.width,c.height);
  }finally{Object.assign(bird,head);camera=keep.camera;scale=keep.scale;if(density!==keep.density){density=keep.density;}fit();pausedDrawn=false;}
  return {c,q:s.q?.p||null};
 }
 // What a pigeon leaves on everything.
 function splat(g,x,y,m,turn){
  g.save();g.translate(x,y);g.scale(m,m);const blob=(r,seed,col)=>{g.fillStyle=col;g.beginPath();for(let n=0;n<=64;n++){const a=n/64*tau,lobe=1+.075*Math.sin(a*3+seed)+.05*Math.sin(a*5-seed*1.7)+.045*Math.sin(a*8+seed*2.3),y=Math.sin(a)*r*lobe;g.lineTo(Math.cos(a)*r*lobe,y*(y>0?1.12:.9));}g.fill();};
  g.shadowColor='rgba(20,24,30,.4)';g.shadowBlur=9*m;g.shadowOffsetY=4*m;blob(62,turn+1.4,'#f4f3ea');for(let n=0;n<9;n++){const a=n*2.4+turn,r=72+36*hash(n,turn,931),b=3+10*hash(n,turn,932)**2;g.beginPath();g.ellipse(Math.cos(a)*r,Math.sin(a)*r,b*1.5,b,a,0,tau);g.fill();}
  g.shadowColor='transparent';for(const [dx,l,w] of [[-22,96,13],[16,132,15],[38,78,9]]){g.beginPath();g.roundRect(dx-w/2,0,w,l,w/2);g.fill();g.beginPath();g.arc(dx,l-3,w*.72,0,tau);g.fill();}g.translate(-6,-4);blob(27,turn+3.1,'#a3a585');g.translate(5,-2);blob(16,turn+.4,'#6b7054');g.globalAlpha=.8;g.translate(-26,-20);g.scale(1.6,.7);blob(7,2,'#fff');g.restore();
 }
 // The card itself, with a white edge. The stamp is the one of the place, and the mark over it has the day.
 function print({c,q}){
  const edge=Math.round(Math.min(c.width,c.height)*.035),k=document.createElement('canvas');k.width=c.width+2*edge;k.height=c.height+2*edge;const g=k.getContext('2d'),W=c.width,H=c.height,m=Math.min(W,H*1.3)/1000,p=q||placeNow();
  g.fillStyle='#fbf8ee';g.fillRect(0,0,k.width,k.height);g.drawImage(c,edge,edge);g.translate(edge,edge);
  const shade=g.createLinearGradient(0,H*.58,0,H);shade.addColorStop(0,'rgba(10,16,26,0)');shade.addColorStop(1,'rgba(10,16,26,.66)');g.fillStyle=shade;g.fillRect(0,H*.58,W,H*.42);
  g.fillStyle='#fff';g.textBaseline='alphabetic';g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=10*m;g.font='600 '+33*m+'px Blankett, sans-serif';const line=(t,y,size,font)=>{let px=size*m;g.font=font.replace('#',px);const l=g.measureText(t).width;if(l>W-84*m)g.font=font.replace('#',px*(W-84*m)/l);g.fillText(t,42*m,y);};
  line('Hälsningar från Lund',H-88*m,84,'800 #px Skylt, sans-serif');line(p.name+'. '+(stamped.has(p.id)?p.after:p.before),H-38*m,31,'600 #px Blankett, sans-serif');g.shadowBlur=0;g.shadowColor='transparent';
  // the stamp
  g.save();g.translate(W-186*m,34*m);g.rotate(.045);g.scale(1.78*m,1.78*m);g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=8*m;g.fillStyle='#fbf8ee';const rim=new Path2D(teeth);g.fill(rim);g.shadowColor='transparent';g.fillStyle=p.color;g.fillRect(13,13,58,78);g.fillStyle='#fbf8ee';
  g.save();g.translate(17,16);g.scale(.5,.5);g.fill(new Path2D(p.art),'evenodd');g.restore();g.font='800 11px Skylt, sans-serif';g.textAlign='center';g.fillText('LUND',42,85);g.restore();
  // the postmark: two rings, the day, and waves over the stamp
  const d=new Date(),day=d.getDate()+' '+['JAN','FEB','MARS','APR','MAJ','JUNI','JULI','AUG','SEP','OKT','NOV','DEC'][d.getMonth()]+' '+d.getFullYear();
  g.save();g.translate(W-236*m,166*m);g.rotate(-.2);g.scale(m,m);g.globalAlpha=.82;g.strokeStyle=g.fillStyle='#1b2430';g.lineWidth=4.5;for(const r of [70,46]){g.beginPath();g.arc(0,0,r,0,tau);g.stroke();}
  g.font='800 17px Skylt, sans-serif';g.textAlign='center';g.fillText(day,0,6);g.font='800 16px Skylt, sans-serif';const round='DUVPOSTEN · LUND · ';for(let n=0;n<round.length;n++){g.save();g.rotate(n/round.length*tau-1.3);g.fillText(round[n],0,-52);g.restore();}
  g.lineWidth=5;for(let n=0;n<4;n++){g.beginPath();for(let x=76;x<=218;x+=4)g.lineTo(x,-36+n*22+6*Math.sin(x/11));g.stroke();}g.restore();
  splat(g,W*.085,H*.1,m,turn);
  return k;
 }
 const ownCard={make:()=>print(shoot()),name:'halsningar-fran-lund',title:'Hälsningar från Lund',next:'Ny vinkel',card:true};let now=ownCard;
 function take(){
  if(busy)return;busy=true;const k=now.make(turn);box.classList.toggle('om',!box.hidden);box.hidden=false;
  k.toBlob(b=>{busy=false;if(!b)return;if(link)URL.revokeObjectURL(link);link=URL.createObjectURL(b);img.src=link;file=null;try{file=new File([b],now.name+'.jpg',{type:'image/jpeg'});}catch{}
   send.textContent=canSend()?'Skicka':'Spara bilden';if(!box.contains(document.activeElement))send.focus({preventScroll:true});if(now.card)sent=true;},'image/jpeg',.9);
 }
 const canSend=()=>{try{return !!(touchMode&&file&&navigator.canShare&&navigator.canShare({files:[file]}));}catch{return false;}};
 async function give(){
  if(!link)return;if(canSend())try{await navigator.share({files:[file],title:now.title});return;}catch(e){if(e&&e.name==='AbortError')return;}
  const a=document.createElement('a');a.href=link;a.download=now.name+'.jpg';document.body.append(a);a.click();a.remove();send.textContent='Sparad';
 }
 // what: {make(turn): a canvas, name: of the file, title, next: the word on the button that asks for another one, or nothing}
 function show(what){now=what;turn=0;img.alt=what.title;const b=box.querySelector('[data-kort=turn]');b.hidden=!what.next;b.textContent=what.next||'';take();}
 function close(){if(box.hidden)return;box.hidden=true;img.removeAttribute('src');if(link)URL.revokeObjectURL(link);link='';file=null;if(state==='pause'||state==='end')$('go').focus({preventScroll:true});}
 box.addEventListener('click',e=>{const b=e.target.closest('[data-kort]'),what=b?b.dataset.kort:e.target===box?'close':'';if(what==='close')close();else if(what==='turn'){turn++;take();}else if(what==='send')give();e.stopPropagation();});
 addEventListener('keydown',e=>{if(box.hidden)return;if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();close();}else if(e.code==='KeyC'&&now.next){turn++;take();}else if((e.code==='Enter'||e.code==='Space')&&box.contains(e.target)){e.stopImmediatePropagation();return;}e.stopImmediatePropagation();},true);
 document.querySelector('.panel').addEventListener('click',e=>{if(!e.target.closest('[data-vykorthem]')||state!=='pause')return;show(ownCard);});
 {const old=start;start=(...a)=>{close();return old(...a);};}
 $('go').onclick=()=>start(); // (the button knew only the first start, which leaves the card up)
 // With a controller: A presses the button that is lit, left and right go between them, B puts the card away.
 let leaned=false;const padStep=p=>{const far=Math.abs(p.x)>.55,was=leaned;leaned=far;return p.fresh[14]?-1:p.fresh[15]?1:far&&!was?Math.sign(p.x):0;};
 {const old=padMenu;padMenu=(p,now)=>{if(box.hidden){old(p,now);return;}
  const all=[...box.querySelectorAll('button')].filter(b=>!b.hidden),at=all.indexOf(document.activeElement),step=padStep(p);
  if(p.fresh[1]||p.fresh[9])close();else if(p.fresh[0])all[Math.max(0,at)].click();else if(step)all[clamp(Math.max(0,at)+step,0,all.length-1)].focus({preventScroll:true});};}
 {const old=panel;panel=(title,body,go,more='')=>{old(title,body,go,more);if(state!=='pause'||racing)return;const at=$('brief').querySelector('.hallplats');if(!at)return;
  const b=document.createElement('button');b.type='button';b.className='skylt bla lyse hem';b.dataset.vykorthem='1';b.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M30 24 38 12H62L70 24H92V84H8V24ZM50 34A19 19 0 1 0 50 72 19 19 0 1 0 50 34ZM50 43A10 10 0 1 1 50 63 10 10 0 1 1 50 43Z"/></svg>Ta ett vykort';at.append(b);};}
 {const old=updateEvent;updateEvent=dt=>{old(dt);if(sent&&state==='play'){sent=false;lundBook.find('stunder','vykort');}};} // (said when it flies on)
 lundBook.more('stunder',{id:'vykort',name:'Kära mormor',text:'Hon har satt kortet på kylskåpet. Med handskar.',hint:'Någon där hemma vill ha ett vykort. Pausa.',icon:'M4 20H96V82H4ZM12 28V74H88V28ZM66 34H82V52H66ZM18 40H54V45H18ZM18 51H54V56H18ZM18 62H44V67H18Z'});
 return {take,close,show,box,shoot,print,past,splat,padStep};
})();
// One more moment for the book: to fly through a tree in flower (lund/blom.js).
{let told=false;const old=updateEvent;updateEvent=dt=>{old(dt);if(!told&&state==='play'&&lundBlossom.blown){told=true;lundBook.find('stunder','korsbar');}};
 lundBook.more('stunder',{id:'korsbar',name:'Körsbärsregn',text:'Japan, fast i Skåne.',hint:'Flyg tätt intill ett träd som blommar rosa.',icon:'M50 6C60 14 62 26 54 38 66 28 80 28 90 36 88 50 78 58 62 56 74 62 80 76 74 88 60 90 50 82 50 66 50 82 40 90 26 88 20 76 26 62 38 56 22 58 12 50 10 36 20 28 34 28 46 38 38 26 40 14 50 6ZM50 42A7 7 0 1 0 50 56 7 7 0 1 0 50 42Z'});}
