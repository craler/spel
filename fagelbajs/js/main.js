'use strict';
// Input, menus and the frame loop.
// ---- Start menu: the controls as a picture, and sub-pages for the high scores, feats, settings and rules.
// Switch fast graphics on or off while running: smaller and simpler shadows, fewer blocks drawn, cheaper shaders,
// lower resolution and fewer old stains. Edge smoothing follows on the next page load.
// Ultra is as sharp as the screen itself, up to two of its pixels each way and six million in all.
function topDensity(){const d=devicePixelRatio||1;return ultra?Math.min(d,2,Math.sqrt(6e6/Math.max(1,innerWidth*innerHeight))):fastest?Math.min(d,1)*.7:fast?Math.min(d,1)*.85:Math.min(d,1.5);}
const levelInUse=()=>ultra?-1:gfx;
// n: -1 Ultra, 0 Snygg, 1 Snabb, 2 Snabbast. Ultra is only a way to develop the picture of Snygg: what is drawn, and how far, is the same.
function setLevel(n){
 const up=n<0&&canUltra();n=Math.max(0,n);
 if(n===gfx&&up===ultra)return;const other=n!==gfx;gfx=n;fast=n>=1;fastest=n>=2;ultra=up;sight=sights[n];useLevel();if(other)shadowSizes();if(!ultra)post.close();density=topDensity();fit();
 lastTune=paceNow||performance.now();quickFor=0; // let the frame times settle at the new level before the resolution is judged
}
const qualityNames={auto:'Auto',ultra:'Ultra',high:'Snygg',fast:'Snabb',fastest:'Snabbast'};
// The controls as the signs they are: round and blue says do this.
const controlSign=(id,size,name,key='')=>'<li><span class="rund">'+roundSign(id,{size})+'</span><p class="skylt lyse">'+name+(key?'<small>'+key+'</small>':'')+'</p></li>';
function controlsPicture(){
 if(padOn)return '<ul class="styr kontroll">'+controlSign('kors',62,'Styr','Vänster spak')+controlSign('fart',58,'Dyk',padMark('dive'))+controlSign('broms',54,'Broms',padMark('brake'))+controlSign('duva',62,'Bajsa',padMark('fire'))+'</ul>'+
  '<ul class="styr kontroll">'+[['view','Kamera'],['pause','Paus']].map(([what,name])=>'<li><p class="skylt vit lyse"><span class="tang">'+padMark(what)+'</span>'+name+'</p></li>').join('')+'</ul>';
 if(touchMode)return '<ul class="styr">'+controlSign('kors',62,'Styr')+controlSign('fart',58,'Dyk')+controlSign('broms',54,'Broms')+controlSign('duva',62,'Bajsa')+'</ul>';
 return '<ul class="styr">'+controlSign('kors',62,'Styr','Piltangenter')+controlSign('fart',58,'Dyk','Shift')+controlSign('broms',54,'Broms','Q')+controlSign('duva',62,'Bajsa','Space')+'</ul>'+
  '<ul class="styr">'+[['C','Kamera'],['Esc','Paus']].map(([key,name])=>'<li><p class="skylt vit lyse"><span class="tang">'+key+'</span>'+name+'</p></li>').join('')+'</ul>';
}
// X swaps which of W and S climbs, in the air or in the menus, and remembers the choice.
function flipPitch(){
 reversePitch=!reversePitch;try{localStorage.setItem('fagelbajs.upClimbs',reversePitch?'yes':'no');}catch{}
 if(state==='play')banner(reversePitch?'W STIGER':'S STIGER',reversePitch?'S sjunker · X ändrar tillbaka':'W sjunker · X ändrar tillbaka','',1.6);
 else if(!$('view').hidden)openView($('view').dataset.name);
 else if(state==='menu')homeMenu();
}
function homeMenu(){panel('Duv-Diarré',controlsPicture(),'Nytt spel');}
// The picture behind the start page: the bird seen from its side, close by, with the city under it. It goes about its business.
function drawMenu(){
 const t=performance.now()/1000,yaw=.55+.05*Math.sin(t*.13),far=1.5/Math.sin(.723),a=yaw+.173;
 camera={x:bird.x-far*Math.sin(a),y:bird.y+.35+.05*Math.sin(t*.4),z:bird.z-far*Math.cos(a),s:Math.sin(yaw),c:Math.cos(yaw),cp:Math.cos(.1),sp:Math.sin(.1),cr:1,sr:0,near:.05};scale=Math.min(width*.88,height*.97);
 const was=drops;drops=looksLive?demoDrops().map(q=>({...q,r:q.r*.45,vx:q.vx*.5})):drops;draw3D();drops=was;
}
const byName=(key,touch,pad)=>{const w=padOn?padWord(pad):touchMode?touch:key;return w[0].toUpperCase()+w.slice(1);}; // the first word of a sentence: what the player presses
const setting=(label,value,id)=>'<div class="setting"><span>'+label+'</span><button class="skylt val" data-set="'+id+'">'+value+'</button></div>';
const rule=(sign,text)=>'<li>'+sign+'<p>'+text+'</p></li>',ruleSign=(id,size=62)=>'<span class="rund">'+roundSign(id,{size})+'</span>',rulePlate=(icon,kind)=>'<span class="skylt '+kind+'">'+icon+'</span>';
// The pages behind the white table: the words on the blue sign, what is said after them, and what stands on the white one.
const views={
 volumes:()=>['Ljudnivåer','','<div class="vols">'+volKinds.map(([k,name])=>'<label><span>'+name+'</span><input type="range" min="0" max="2" step="0.05" value="'+vol[k]+'" data-vol="'+k+'"><b class="tn">'+Math.round(vol[k]*100)+' %</b></label>').join('')+
  '</div><p class="cause">Dra i reglaget så hörs ett exempel. Skicka raden nedan när det låter bra:</p><code id="volcode">'+volLine()+'</code><button class="back" data-volreset="1">Återställ till standard</button>'],
 scores:()=>{if(Date.now()-sharedAt>10000)fetchScores().then(()=>{if($('view').dataset.name==='scores'&&!$('view').hidden)openView('scores');});
  return ['Topplista','Stadens mest efterlysta',board().length?scoreList()+sendNote():'<p>Ingen har bajsat här än. Det är misstänkt rent.</p>'];},
 ring:()=>ringPage(),
 feats:()=>['Bedrifter','Utdrag ur belastningsregistret',goalPanel()+'<p class="rubrik"><span>Tidigare gärningar</span><span class="tn">'+done.size+' / '+feats.length+'</span></p>'+featList()],
 settings:()=>['Inställningar','Duvan själv går ej att ställa in',rawRow()+setting(touchMode||padOn?'Spaken uppåt':'Pil upp',reversePitch?'Duvan stiger':'Duvan sjunker','pitch')+setting('Ljud',muted?'Av':'På','sound')+setting('Kamera',viewNames[camView][0].toUpperCase()+viewNames[camView].slice(1),'camera')+setting('Grafik',qualityNames[quality]+(quality==='auto'?', nu '+['ultra','snygg','snabb','snabbast'][levelInUse()+1]:''),'graphics')+
  (testSite?setting('Ljudnivåer','Ställ in','volumes'):'')+(views.meter?setting('Prestanda','Mät','meter'):'')+(canShake()?setting('Vibration',padShakes?'På':'Av','rumble'):'')+(!ultra&&smoothEdges===fast?'<p class="cause">Kantutjämningen ändras när sidan laddas om.</p>':'')],
 help:()=>['Så spelar du','Gäller alla duvor','<ul class="regler">'+
  rule(ruleSign('duva'),'<b>Släpp när ringen blir grön.</b> Den tunna ringen visar vem som drabbas. Mätaren under duvan visar hur mycket bajs som är kvar.')+
  rule(ruleSign('fart',58),'<b>'+byName('Shift','DYK','dive')+' fäller in vingarna.</b> Snabbaste vägen till full fart. Släpp, och farten är din en bra stund. Hög fart ger dubbelt. Lågflyg också. Högt upp ger hälften.'+(touchMode&&!padOn?' Tummen mitt emellan DYK och BAJSA håller in båda.':''))+
  rule(ruleSign('broms',54),'<b>'+byName('Q','BROMS','brake')+' bromsar.</b> Bra när du siktar, och när hörnet kommer fortare än du tänkt.')+
  rule(rulePlate(signIcon('upp'),'gul'),'<b>Gul ring med röd kant: dra upp.</b> Marken väjer inte.')+
  rule(rulePlate(starSign(1),'gul'),'<b>Vid '+thresholds[0]+' poäng blir du efterlyst.</b> Fler stjärnor, fler som är arga.')+
  rule(rulePlate('<svg viewBox="0 0 40 90"><use href="#i-fj"/></svg>',''),'<b>Tre fjädrar, tre liv.</b> Frukt, hökar och en snuddad vägg tar en. Lyktstolpar och balkonger räknas också. I full fart rakt in i något eller ner i marken är det slut.')+
  rule('<span class="rund">'+numberSign(50)+'</span>','<b>Rund skylt med siffror</b> sitter över det som är värt mer.')+
  rule(rulePlate(signIcon('nat'),'gul'),'<b>I nät faller du fort.</b> Håll upp nosen direkt.')+
  rule(rulePlate(signIcon('chili','style="color:#c9202b"'),'vit'),'<b>Röd chili</b> dyker upp lite var som helst, en i taget och inte länge. Ät den: tio sekunders raketbajs. Är den svår att nå räcker den längre.')+
  rule(rulePlate(signIcon('korv'),'vit'),'<b>Ät det folk tappar.</b> Svep lågt över det. Smulor sprider, korv ger tre stora klumpar och pizza gör att folk fastnar.')+
  rule(rulePlate(signIcon('luft'),''),'<b>Cirkla i uppvindarna.</b> Över en del skorstenar stiger varm luft, ofta med svalor i. Den lyfter dig gratis.')+
  rule(rulePlate(signIcon('ring'),''),'<b>Ringbanan är ett eget spel.</b> Ett varv på tid, mot din egen spökduva eller en kompis.'+(touchMode||padOn?'':' R börjar om varvet.'))+
  rule(rulePlate(signIcon('kontroll'),''),padOn?'<b>Kontrollen styr menyerna också.</b> '+byName('','','fire')+' väljer och '+padWord('back')+' backar.':'<b>Handkontroll går lika bra.</b> PS4, PS5 eller Xbox: koppla in den och tryck på en knapp.'+(rawCan()?' Händer inget? Anslut den i Inställningar.':''))+'</ul>'],
};
function openView(name){
 if(name==='looks'){openWardrobe();return;} // the wardrobe is a screen of its own
 const [title,note,body]=views[name](),v=$('view'),same=!v.hidden&&v.dataset.name===name,far=same?v.querySelector('.blad>div').scrollTop:0,held=same&&v.contains(document.activeElement)?document.activeElement.dataset.set:'';
 v.hidden=false;v.dataset.name=name;document.querySelector('.panel').classList.add('sida');
 v.innerHTML='<h2 class="skylt lyse tavelhuvud">'+title+(note?'<small>'+note+'</small>':'')+'<button class="bak" data-view="back" aria-label="Tillbaka">'+signIcon('bak')+'</button></h2><div class="skylt vit lyse blad"><div>'+body+'</div></div>';
 if(same){for(const q of v.children)q.style.animation='none';v.querySelector('.blad>div').scrollTop=far;if(held)v.querySelector('[data-set="'+held+'"]')?.focus({preventScroll:true});}
 markPage(name);
}
function closeView(){
 const from=$('view').dataset.name;$('view').hidden=true;document.querySelector('.panel').classList.remove('sida');if(state==='menu')$('brief').innerHTML=controlsPicture();markPage('');
 (document.querySelector('.panel.vand .lankar [data-view="'+from+'"],.panel:not([data-kind=end]) #nav [data-view="'+from+'"]')||$('go')).focus({preventScroll:true});
}
function markPage(name){for(const b of document.querySelectorAll('#nav button')){const on=b.dataset.view===name;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
let turnedAt=0; // a second tap in the same place must not turn the ticket back again
function setAudio(){save.put('muted',muted?'yes':'no');if(master)master.gain.setTargetAtTime(muted?0:.85*vol.master,sound.currentTime,.035);}
document.querySelector('.panel').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.view==='back')closeView();
 else if(b.dataset.view)openView(b.dataset.view);
 else if(b.dataset.ring)ringPress(b.dataset.ring,b);
 else if(b.dataset.turn)turnTicket(b.dataset.turn==='1');
 else if(b.dataset.set){
  const what=b.dataset.set;
  if(what==='volumes'||what==='meter'){openView(what);return;}
  if(what==='pad'){rawAsk();return;}
  if(what==='pitch'){reversePitch=!reversePitch;try{localStorage.setItem('fagelbajs.upClimbs',reversePitch?'yes':'no');}catch{}}
  if(what==='sound'){muted=!muted;setAudio();}
  if(what==='camera')view();
  if(what==='rumble'){padShakes=!padShakes;save.put('rumble',padShakes?'yes':'no');rumble(.6,.6,200);}
  if(what==='graphics'){quality={auto:canUltra()?'ultra':'high',ultra:'high',high:'fast',fast:'fastest',fastest:'auto'}[quality];try{localStorage.setItem('fagelbajs.quality',quality);}catch{}setLevel(levelOf(quality));Object.assign(pace,{clock:0,calm:0,rough:0,trial:null,capped:false,resTrial:null,resLocked:false});pace.triedUp.clear();}
  openView('settings');
 }
});
function turnTicket(over){
 if(performance.now()-turnedAt<350)return;turnedAt=performance.now();
 const box=document.querySelector('.panel'),front=$('ticket');if(!box.classList.contains('vand'))$('more').firstElementChild.style.height=front.offsetHeight+'px'; // (the two sides of a paper are the same size)
 box.classList.toggle('vand',over);tone(900,1500,.05,'triangle',.03);
}
// The name of the game is a sign, and pigeons cannot leave signs alone: press it, and there it lands, right where you pressed. The sign swings, and after a while it hangs by one bolt.
let onSign=0;
document.querySelector('.gata').addEventListener('pointerdown',e=>{
 const sign=e.currentTarget,layer=sign.querySelector('.kladd'),r=layer.getBoundingClientRect(),old=layer.querySelectorAll('.ny');if(old.length>11)old[0].remove();
 layer.insertAdjacentHTML('beforeend',splatSign(20+onSign,24+50*hash(onSign,2,9),'class="ny" style="left:'+(100*(e.clientX-r.left)/r.width).toFixed(1)+'%;top:'+(100*(e.clientY-r.top)/r.height).toFixed(1)+'%;--d:calc('+Math.round(44+26*hash(onSign,1,9))+'*var(--u))"'));
 if(++onSign===7)sign.classList.add('los');
 sign.classList.remove('gung');void sign.offsetWidth;if(onSign!==7)sign.classList.add('gung');
 try{sound ||= new AudioContext();setupAudio();if(state!=='pause')sound.resume().catch(()=>{});}catch{}
 play('hitsplat'+(1+onSign%4),.5);
});
// The ring round the big sign is shown to who uses the keys.
addEventListener('keydown',e=>{if(e.key==='Tab')document.body.classList.add('tangent');},true);addEventListener('pointerdown',()=>document.body.classList.remove('tangent'),true);
$('go').onclick=start;$('pause').onclick=togglePause;$('camera').onclick=view;
onblur=()=>{keys.clear();for(const q of [tapped,liftLater,overruled])q.clear();letGo();if(state==='play')togglePause();};
// A phone that is locked, called or switched to another app hides the page, and not every browser sends blur then.
document.addEventListener('visibilitychange',()=>{if(document.hidden){onblur();noteFlight();}});
// What a flight has earned is noted when the page goes away, and counted next time: leaving in the air must not cost anything.
function noteFlight(){if(state==='play'||state==='pause'||state==='crash')save.put('unfinished',{points,wanted,hits,cars:carsHit,clean:run.cleanPts??points});if(state==='play'||state==='pause'||state==='crash')save.put('goals',goalsSoFar());}
addEventListener('pagehide',noteFlight);
{const u=save.json('unfinished',{});if(Number.isFinite(u.points)){save.put('unfinished',{});stats.total+=u.points;stats.maxStars=Math.max(stats.maxStars,u.wanted||0);stats.hits=(stats.hits||0)+(u.hits||0);stats.cars=(stats.cars||0)+(u.cars||0);stats.clean=Math.max(stats.clean||0,u.clean||0);best=Math.max(best,u.points);saveStats();save.put('best',String(best));}}
// The graphics card can be taken away from the page (a phone that needs its memory): start over with everything saved.
glCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='play')togglePause();if(ultra){noUltra();if(quality==='ultra')save.put('quality','high');}}); // (and with something lighter, if it was Ultra)
glCanvas.addEventListener('webglcontextrestored',()=>location.reload());
// ---- What is held down. A press counts until one picture has used it, however short it was: on a slow computer a quick tap can begin and
// end between two pictures. And of two opposite directions the one pressed last wins; let go of it, and the first one is back.
const tapped=new Set(),liftLater=new Set(),overruled=new Set(),opposite={};
for(const [a,b] of [[['ArrowLeft','KeyA'],['ArrowRight','KeyD']],[['ArrowUp','KeyW'],['ArrowDown','KeyS']]]){for(const k of a)opposite[k]=b;for(const k of b)opposite[k]=a;}
function pressKey(code){
 liftLater.delete(code);overruled.delete(code);tapped.add(code);
 for(const k of opposite[code]||[])if(keys.delete(k)&&!liftLater.delete(k))overruled.add(k);
 keys.add(code);
}
function liftKey(code){
 overruled.delete(code);
 if(tapped.has(code)&&keys.has(code)){liftLater.add(code);return;}
 keys.delete(code);
 for(const k of opposite[code]||[])if(overruled.has(k)&&!opposite[k].some(q=>keys.has(q))){overruled.delete(k);keys.add(k);}
}
function keysUsed(){tapped.clear();const lift=[...liftLater];liftLater.clear();lift.forEach(liftKey);} // after every picture
// ---- (end of what is held down; test/run.js runs these lines on their own)
const gameKeys=['ShiftLeft','ShiftRight','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyS','KeyW','KeyC','KeyX','Escape','KeyQ','KeyP','KeyR'];
// The crash and the replay are left with a fresh press of the keys that start a flight, or a tap. A key that was already down does not count.
addEventListener('pointerdown',e=>{if(!e.button)skipEnd();},true);
const flyKeys=['Space','Enter','NumpadEnter'];
onkeydown=e=>{
 if(state!=='play'){
  if(state==='crash'||endPanel){if(flyKeys.includes(e.code)){e.preventDefault();if(!e.repeat)skipEnd();}return;}
  if(!e.repeat&&state==='end'&&!settled())holdPanel(600); // still hammering
  if((e.repeat||!settled())&&flyKeys.includes(e.code)){e.preventDefault();return;}
  if(previewLooks()){if(e.code==='Escape')closeWardrobe();return;}
  // Made the list, with no name yet: just start typing, the letters go into the box.
  if($('save')&&!$('name').value&&$('view').hidden&&!document.querySelector('.panel.vand')&&settled()&&!e.repeat&&e.key.length===1&&e.key!==' '&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!(e.target instanceof HTMLInputElement)){$('name').focus({preventScroll:true});return;}
  if(e.code==='Escape'&&!$('view').hidden)closeView();
  else if((e.code==='Escape'||e.code==='KeyP')&&state==='pause'&&!(e.target instanceof HTMLInputElement))togglePause();
  else if(e.code==='KeyX'&&!e.repeat&&!(e.target instanceof HTMLInputElement))flipPitch();
  // Enter or Space flies again from the wasted screen, the menu and the pause, unless a name is being typed.
  else if(flyKeys.includes(e.code)&&!(e.target instanceof HTMLInputElement)&&!(e.target.closest&&e.target.closest('button:not(#go),a,summary'))){e.preventDefault();start();}
  return;
 }
 if(!gameKeys.includes(e.code))return;
 e.preventDefault();if(!e.repeat||!keys.has(e.code)&&!overruled.has(e.code))pressKey(e.code);if(e.repeat)return;
 if(e.code==='Space')drop();if(e.code==='KeyC')view();if(e.code==='KeyX')flipPitch();if(e.code==='KeyR'&&racing)againRing();if(e.code==='Escape'||e.code==='KeyP')togglePause();
};
onkeyup=e=>{liftKey(e.code);if(e.code==='Space'&&(state==='play'||e.target===$('go')))e.preventDefault();}; // (the browser itself would press the button on the way up)
// ---- Touch: the left thumb steers from wherever it lands, the right thumb has one zone with two buttons in it.
const touchUI=$('touch'), stick=$('stick'), knob=$('knob');
let touchMode=matchMedia('(pointer:coarse)').matches;
let safeEdge={t:8,r:14,b:20,l:16}; // how far from the edges of the screen the numbers have to keep, see #touch in style.css
function readEdges(){const c=getComputedStyle(touchUI),n=side=>parseFloat(c['padding'+side])||0;safeEdge={t:n('Top'),r:n('Right'),b:n('Bottom'),l:n('Left')};}
function showTouch(){
 touchMode=true;touchUI.hidden=false;document.body.classList.add('touch');readEdges();
}
// What stands on the buttons. The white edge of BAJSA is the gauge, see poopGauge in render.js.
knob.innerHTML=roundSign('kors',{size:62});$('t-dive').innerHTML=roundSign('fart',{size:46,y:-11.5,text:'DYK'});$('t-brake').innerHTML=roundSign('broms',{size:44,y:-11.5,text:'BROMS'});
for(const [id,code,sign,text] of [['k-dive','ShiftLeft','fart','DYK'],['k-brake','KeyQ','broms','BROMS']]){ // the same signs on a computer, with their keys; the mouse can hold them as well
 const el=$(id);el.lastChild.innerHTML=roundSign(sign,{size:46,y:-11.5,text});el.onmousedown=e=>e.preventDefault();el.onpointerdown=e=>{e.preventDefault();if(state!=='play')return;el.setPointerCapture(e.pointerId);pressKey(code);};el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>liftKey(code);
}
if(touchMode)showTouch();
addEventListener('touchstart',showTouch,{once:true,passive:true});
touchUI.addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); // no magnifier, double-tap zoom, long-press menu or swipe back from the edge
// The stick: the centre is where the thumb came down, as near as the whole ring fits on the screen. When the thumb slides out past the ring
// the centre comes along, stickTrail pixels behind: turning back answers within that distance however far it has slid,
// while a thumb pressed hard to one side can still tremble that much without the turn letting up. (With 12 a thumb that had slid far and came
// back to where it landed turned hard the other way.)
const stickR=72,stickTrail=40;
let stickFinger=null,stickX=0,stickY=0;
function placeStick(x,y){
 stickX=clamp(x,stickR+4,Math.max(stickR+4,width*.45));stickY=clamp(y,Math.min(height*.35,height-stickR-4),height-stickR-4);
 stick.style.left=stickX-stickR+'px';stick.style.top=stickY-stickR+'px';stick.style.bottom='auto';
}
function steer(e){
 const past=d=>Math.sign(d)*Math.max(0,Math.abs(d)-stickR-stickTrail),px=past(e.clientX-stickX),py=past(e.clientY-stickY);
 if(px||py)placeStick(stickX+px,stickY+py);
 const dx=clamp((e.clientX-stickX)/stickR,-1,1),dy=clamp((e.clientY-stickY)/stickR,-1,1);
 knob.style.transform='translate('+dx*40+'px,'+dy*40+'px)';
 // Analog, with a dead zone and a soft curve: small thumb movements make small corrections,
 // and only a push all the way out gives the full turn.
 const curve=v=>Math.sign(v)*Math.pow(clamp((Math.abs(v)-.12)/.88,0,1),1.7);
 stickInput.x=curve(dx);stickInput.y=curve(dy);stickInput.on=true;
}
function releaseStick(){stickFinger=null;stick.style.left=stick.style.top=stick.style.bottom=knob.style.transform='';stick.classList.remove('on');stickInput.x=stickInput.y=0;stickInput.on=false;}
const steerZone=$('steer-zone'), thumbZone=$('thumb-zone');
steerZone.onpointerdown=e=>{e.preventDefault();if(state!=='play'||stickFinger!==null)return;stickFinger=e.pointerId;steerZone.setPointerCapture(e.pointerId);stick.classList.add('on');placeStick(e.clientX,e.clientY);steer(e);};
steerZone.onpointermove=e=>{if(e.pointerId!==stickFinger)return;if(state==='play')steer(e);else letGo();};
steerZone.onpointerup=steerZone.onpointercancel=steerZone.onlostpointercapture=e=>{if(e.pointerId===stickFinger)releaseStick();};
// The buttons: BAJSA with FART and BROMS side by side over it. Every finger holds the buttons it is within reach of, so a thumb on the seam holds both. Tested again on every move, so that
// the thumb can roll from one to the other. One that has slid off both keeps what it held (never a dive nobody asked for); one that comes down
// beside them gets the nearest.
const thumbReach=64,thumbs=new Map(), // finger -> [x,y,what it holds]
 thumbButtons=[['Space',$('t-fire')],['ShiftLeft',$('t-dive')],['KeyQ',$('t-brake')]];
function thumbHolds(x,y,before,centres){
 const d=centres.map(c=>Math.hypot(x-c[0],y-c[1])),near=Math.min(...d);if(near>thumbReach)return before||d.map(q=>q===near);
 const far=Math.max(d[1],d[2]);return d.map((q,n)=>q<=thumbReach&&(n===0||q<far)); // (never full speed and the brake at once: the nearer of the two)
}
function thumbTest(){
 const centres=thumbs.size?thumbButtons.map(([,el])=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}):[],held=thumbButtons.map(()=>false);
 for(const f of thumbs.values())(f[2]=thumbHolds(...f,centres)).forEach((h,i)=>{if(h)held[i]=true;});
 for(const [i,[code,el]] of thumbButtons.entries()){
  if(held[i]===el.classList.contains('held'))continue;
  el.classList.toggle('held',held[i]);
  if(!held[i])liftKey(code);else{pressKey(code);if(code==='Space')drop();} // it sprays at once, not with the next picture
 }
}
thumbZone.onpointerdown=e=>{e.preventDefault();if(state!=='play')return;thumbZone.setPointerCapture(e.pointerId);thumbs.set(e.pointerId,[e.clientX,e.clientY,null]);thumbTest();};
thumbZone.onpointermove=e=>{const f=thumbs.get(e.pointerId);if(!f)return;if(state!=='play'){letGo();return;}f[0]=e.clientX;f[1]=e.clientY;thumbTest();};
thumbZone.onpointerup=thumbZone.onpointercancel=thumbZone.onlostpointercapture=e=>{if(thumbs.delete(e.pointerId))thumbTest();};
// Paus and Vy answer when they are touched: a browser makes no click of a second finger, and in the air a thumb is always on the stick.
for(const box of document.querySelectorAll('.tools'))box.addEventListener('touchstart',e=>{const b=e.target.closest('button');if(b){e.preventDefault();b.click();}},{passive:false});
// Pause, crash, the end of a flight and a hidden page: every finger is forgotten until it comes down again. Called for every picture that is not flying.
function letGo(){if(stickFinger!==null)releaseStick();if(thumbs.size){thumbs.clear();thumbTest();}}
// ---- First flights: one short tip at a time, picked by what the player has done so far and not by the clock.
let flights=save.num('flights');
const goalTip=()=>ui.form==='tall'?'Till höger under pausen står ditt uppdrag':'Uppe till höger står ditt uppdrag';
const tipTexts={ring:['Genom ringarna. Shift går fortast utför','Genom ringarna. DYK går fortast utför',()=>'Genom ringarna. '+padWord('dive')+' går fortast utför'],
 fire:['Håll mellanslag när ringen är grön','Håll BAJSA när ringen är grön',()=>'Håll '+padWord('fire')+' när ringen är grön'],
 goal:['Uppe till höger står ditt uppdrag',goalTip,goalTip],
 steer:['Pilarna svänger och ändrar höjden','Dra vänster tumme för att styra','Vänster spak svänger och ändrar höjden'],
 dive:['Shift fäller in vingarna. Fart ger dubbelt','DYK fäller in vingarna. Fart ger dubbelt',()=>padWord('dive')+' fäller in vingarna. Fart ger dubbelt'],
 ground:['Röd ring: dra upp, annars tar marken dig','Röd ring: dra upp, annars tar marken dig','Röd ring: dra upp, annars tar marken dig'],
 sound:['','',()=>touchMode?'Tryck en gång på skärmen så hörs ljudet':'Klicka en gång med musen så hörs ljudet']
};
let tipLog={},tipSwap=0; // tipLog: what has been done in this flight, and when each thing was told
function pickTip(){
 if(state==='play'&&padSilent()&&elapsed>1.2&&elapsed<16)return 'sound';
 if(racing)return state==='play'&&!ringBook.own&&elapsed>.4&&elapsed<8?'ring':'';
 if(state!=='play'||flights>3)return '';
 if(!(elapsed>=tipLog.now))tipLog={told:{}}; // a new flight
 const L=tipLog;L.now=elapsed;
 if(stickInput.x||stickInput.y||Object.keys(opposite).some(k=>keys.has(k)))L.steer=true;
 if(bird.wasDiving)L.dive=true;
 if(hits&&L.hit===undefined)L.hit=elapsed;
 if(elapsed<=bannerUntil+.4||hawk||Math.abs(elapsed-warnedAt)<.5)return ''; // big news first, and the warnings are written in the same place
 // Steering and diving are only mentioned to someone who has flown eight seconds without trying them, once a flight, for seven seconds at most.
 const unknown=what=>!L[what]&&elapsed>=8&&elapsed-(L.told[what]??=elapsed)<7;
 if(L.hit!==undefined&&elapsed-L.hit<5)return flights<2&&elapsed>goalIntro?'goal':'';
 if(bird.path<-.3)L.falls??=elapsed;
 if(elapsed-L.falls<4)return 'ground'; // the first way down of a flight
 if(unknown('steer'))return 'steer';
 if(L.hit===undefined)return elapsed>=.5?'fire':'';
 return unknown('dive')?'dive':'';
}
function showTips(){
 const pick=pickTip(),said=pick&&tipTexts[pick][padOn?2:+touchMode],text=typeof said==='function'?said():said,el=$('tip');keySigns();if(el.textContent===text)return;
 if(el.classList.contains('on')){el.classList.remove('on');tipSwap=performance.now()+400;return;} // the old one fades out before the next comes
 if(performance.now()<tipSwap)return;
 el.textContent=text;el.classList.toggle('on',!!text);
}
// The signs of the two keys that fly are lit while they are held. The keys nobody guesses (C, P) have small signs in the corner for the first seconds of the first flights, and whenever somebody reaches for the mouse.
let mouseAt=-1e9;addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mouseAt=performance.now();},{passive:true});
function keySigns(){
 $('k-dive').classList.toggle('held',keys.has('ShiftLeft')||keys.has('ShiftRight'));$('k-brake').classList.toggle('held',keys.has('KeyQ'));
 document.querySelector('.tools').classList.toggle('on',state==='play'&&(flights<=3&&elapsed<14||performance.now()-mouseAt<2500));
}
// The picture is rendered at up to 1.5 device pixels. If the machine cannot keep up, the resolution steps down.
let density=topDensity(),frameTime=1/60,lastTune=0;
let ink=1; // the same for the signs that are drawn on top of it: letters and thin rings stay sharp also where the city is drawn coarser
let pausedDrawn=false,quickFor=0;
// The menus and the signs are drawn for three pictures: a computer (768 high), a phone on its side (390 high) and a phone held upright (390 wide).
// ui: which of them suits this window, and how many pixels one of theirs is here. style.css has the first as the class of <html> and the second as --u.
let ui={form:'pc',u:1};
function uiFor(w,h){const form=h>w?'tall':h<500?'wide':'pc';return {form,u:form==='tall'?Math.min(w/390,h/740):form==='wide'?Math.min(h/390,w/760):Math.min(h/768,w/1200,1.7)};}
function fit(){
 pausedDrawn=false;textCache.clear();width=innerWidth;height=innerHeight;ui=uiFor(width,height);document.documentElement.className=ui.form;document.documentElement.style.setProperty('--u',ui.u.toFixed(4)+'px');
 if(touchMode){readEdges();if(stickFinger!==null)placeStick(stickX,stickY);} // (this also runs in the air: the address bar slides away, the resolution steps down)
 ink=Math.min(devicePixelRatio||1,fastest?1.25:fast?1.5:2);
 for(const [c,k] of [[glCanvas,density],[overlay,ink]]){c.width=Math.round(width*k);c.height=Math.round(height*k);}
 ctx.setTransform(ink,0,0,ink,0,0);if(state==='end')fitTicket();
}
onresize=fit;fit();
// The letters come with the page like everything else. What the 2D layer wrote before they were there is written again.
if(document.fonts?.load)Promise.all(['700 20px Skylt','600 20px Blankett'].map(f=>document.fonts.load(f))).then(()=>{setTimeout(warmPosters,1200);textCache.clear();pausedDrawn=false;},()=>{});
reset();gather();traffic();let prev=0;
applyLook();
muted=save.text('muted')==='yes';camView=save.num('view',0,2)===2?2:0;setAudio();
readRings();homeMenu();if(lapFromLink())openView('ring'); // (a friend's lap comes with the address)
addEventListener('hashchange',()=>{if(state!=='play'&&lapFromLink()){if(racing)leaveRing();openView('ring');}});
// ---- Keeping the pace. Two things can be traded for speed: the graphics level (when Grafik is on Auto) and the resolution.
// A change is only kept if it really made the frames come faster. On a screen that is held at 30 pictures a second
// (a phone in power-saving mode, say) nothing helps, and then the game should at least stay sharp and good-looking.
// Only flying counts: a menu or a hidden tab says nothing about how the game itself runs.
let paceNow=0; // the time of the frame being judged
const pace={clock:0,calm:0,rough:0,trial:null,capped:null,resTrial:null,resLocked:false,triedUp:new Set()};
function setAuto(n){autoLevel=Math.max(0,n);autoUltra=n<0;try{localStorage.setItem('fagelbajs.autoLevel',String(autoLevel));localStorage.setItem('fagelbajs.autoUltra',autoUltra?'yes':'no');}catch{}setLevel(n);}
// Auto may go as far as Ultra, but only on a computer with some strength in it: a phone or a tablet that can do it would soon be hot and out of battery.
const strong=!/Android|iPhone|iPad|iPod|Mobi|Tablet/.test(navigator.userAgent)&&!(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)&&!matchMedia('(pointer:coarse)').matches&&navigator.hardwareConcurrency>=6;
function noUltra(){try{localStorage.setItem('fagelbajs.autoUltra','no');localStorage.setItem('fagelbajs.autoCeil',JSON.stringify({level:-1,at:Date.now()}));}catch{}}
// A step up that proved too much is remembered for a week, so it is not tried again on every visit. Ultra gets one chance only (and can always be chosen by hand).
function cappedLately(){try{return Date.now()-(+localStorage.getItem('fagelbajs.paceCap')||0)<864e5;}catch{return false;}}
function ceilingAllows(n){try{const c=JSON.parse(localStorage.getItem('fagelbajs.autoCeil')||'null');return !(c&&n<=c.level&&(c.level<0||Date.now()-c.at<6048e5));}catch{return true;}}
function keepPace(real,now){
 paceNow=now;frameTime=mix(frameTime,real,.04);quickFor=frameTime<1/52?quickFor+real:0;
 if(navigator.webdriver)return;
 if(pace.capped===null)pace.capped=quality==='auto'&&cappedLately();
 const slow=frameTime>1/40;pace.clock+=real;pace.calm=frameTime<1/55?pace.calm+real:0;pace.rough=frameTime>1/50?pace.rough+real:0;
 if(quality==='auto'&&!pace.capped){
  if(pace.trial){ // four seconds after a change: keep it, or take it back
   if(pace.clock<4)return;
   const t=pace.trial;pace.trial=null;pace.clock=0;
   if(t.down&&frameTime>t.before*.87){pace.capped=true;setAuto(t.from);try{localStorage.setItem('fagelbajs.paceCap',String(Date.now()));}catch{}}        // no faster even on the lightest graphics: the screen sets the pace
   else if(!t.down&&slow){setAuto(t.from);try{localStorage.setItem('fagelbajs.autoCeil',JSON.stringify({level:t.to,at:Date.now()}));}catch{}} // the step up was too much
   return;
  }
  // Ultra is a luxury: two seconds that are not smooth, and it is Snygg again for good.
  if(ultra){if(pace.clock>3&&pace.rough>2){noUltra();setAuto(0);pace.clock=pace.calm=0;}return;}
  // Too slow: go straight to the lightest graphics. If that helps, the levels above are tried one at a time once things are calm.
  if(pace.clock>4&&slow&&gfx<2){pace.trial={down:true,before:frameTime,from:gfx};pace.clock=0;setAuto(2);return;}
  if(pace.calm>11&&gfx>0&&!pace.triedUp.has(gfx-1)){warmLevel(gfx-1);posterProgram(gfx-1);} // (its shaders are ready by the time they are needed)
  if(pace.calm>15&&gfx>0&&!pace.triedUp.has(gfx-1)&&ceilingAllows(gfx-1)){pace.triedUp.add(gfx-1);pace.trial={down:false,from:gfx,to:gfx-1};pace.clock=0;pace.calm=0;setAuto(gfx-1);return;}
  if(!gfx&&pace.calm>18&&strong&&!pace.triedUp.has(-1)&&ceilingAllows(-1)&&canUltra()){if(pace.calm<26)post.warm();else{pace.triedUp.add(-1);pace.clock=pace.rough=0;setAuto(-1);}return;}
  if(gfx<2)return; // the resolution is only touched once the graphics level cannot go any lower
 }
 if(pace.capped||pace.resLocked)return;
 const top=topDensity(),floor=fastest?.5:.75;
 if(pace.resTrial){ // the same test for a step down in resolution
  if(now-lastTune<2500)return;
  const t=pace.resTrial;pace.resTrial=null;lastTune=now;
  if(frameTime>t.before*.9){density=t.from;pace.resLocked=true;fit();}
  return;
 }
 if(now-lastTune>2500&&frameTime>1/38&&density>floor){pace.resTrial={before:frameTime,from:density};density=Math.max(floor,density-.25);lastTune=now;quickFor=0;fit();}
 else if(quickFor>8&&density<top){density=Math.min(top,density+.25);lastTune=now;quickFor=0;fit();}
}
// How much time a picture stands for. A phone that saves power shows some twenty pictures a second and drops one now and then: the flight has to keep
// real time through that, or it stutters. Only after a real stop (the tab was away) does it go on from where it was.
const stepTime=since=>since>.25?.05:Math.min(.1,Math.max(0,since));
function frame(now){
 requestAnimationFrame(frame);readPad(now);
 if(state!=='play')letGo();
 const since=(now-prev)/1000,real=stepTime(since),dt=gameTime(real);prev=now; // (stops and slow motion: blow.js)
 if(building){if(!programsReady())return;document.body.classList.remove('bygger');}
 // While paused the picture stands still, so it is drawn once and then left alone.
 if(state==='pause'&&pausedDrawn&&!previewLooks())return;
 if(state==='pause')pausedDrawn=true;
 if(state==='play')keepPace(Math.min(.25,since),now); // the true time between frames
 if(state==='play'&&dt>0){ // two steps a picture, more when it stands for a long time. People and traffic move once, on the last one
  const n=Math.max(2,Math.ceil(dt/.026));for(let k=1;k<=n&&state==='play';k++){halfStep=k<n;simulate(dt/n);}
  halfStep=false;if(state==='play')record();
 }
 else if(state==='crash'||state==='end'&&crash&&!killClip&&!previewLooks())advanceCrash(dt);
 else if(state==='menu'||previewLooks())idlePigeon(dt);
 clothDt=state==='play'||state==='crash'?dt:real;
 if(looksLive&&state!=='pause'&&!previewLooks())updateCape(clothDt); // (in the wardrobe the bird on show has its own cloth, see drawWardrobe)
 if(state==='end'&&killClip&&!previewLooks())renderReplay(real);else render(dt);showTips();keysUsed();
}
requestAnimationFrame(frame);
if(quality==='auto'&&gfx<2)setTimeout(()=>{warmLevel(2);posterProgram(2);},1500); // should it turn out too heavy, the lightest graphics are there at once, without a hitch

// ---- Ljudnivåer: one slider per kind of sound. Moving one plays an example of it.
function volLine(){return volKinds.map(([k])=>k+' '+Math.round(vol[k]*100)).join(' · ');}
const volSample={bajs:()=>play('poop1',.75),traff:()=>play('hitsplat1',.85),hitmarker:()=>play('hit1',.16),nedslag:()=>play('landsplat1',.35),hok:()=>play('hawk1',.8),
 kanon:()=>cannon(30),vingar:()=>wingBeat(),billarm:()=>tone(415,416,.4,'sawtooth',.05*vol.billarm),ovrigt:()=>crunch(),master:()=>play('hitsplat2',.8)};
let volPlayed=0,volQuiet=null;
function audition(k){
 try{sound ||= new AudioContext();sound.resume().catch(()=>{});setupAudio();}catch{}
 if(performance.now()-volPlayed<250)return;volPlayed=performance.now();
 if(volSample[k])volSample[k]();
 if(k==='stad'||k==='trafik'||k==='vind'){ // continuous sounds: a two second taste at this level
  const n=k==='stad'?(cityNodes||(sfx.city&&(cityNodes=play('city',0,1,true)))):null;
  if(n){setParam(n.gain.gain,.5*vol.stad,.1);clearTimeout(volQuiet);volQuiet=setTimeout(()=>setParam(n.gain.gain,0,.4),2000);}
  if(k==='vind'&&wind){setParam(wind.gain.gain,.1*vol.vind,.1);clearTimeout(volQuiet);volQuiet=setTimeout(()=>setParam(wind.gain.gain,0,.3),1500);}
  if(k==='trafik')tone(55,60,.8,'sawtooth',.06*vol.trafik);
 }
}
document.querySelector('.panel').addEventListener('input',e=>{
 const r=e.target.closest('input[data-vol]');if(!r)return;const k=r.dataset.vol;vol[k]=+r.value;saveVol();
 r.nextElementSibling.textContent=Math.round(vol[k]*100)+'%';$('volcode').textContent=volLine();
});
document.querySelector('.panel').addEventListener('change',e=>{const r=e.target.closest('input[data-vol]');if(r)audition(r.dataset.vol);});
document.querySelector('.panel').addEventListener('click',e=>{if(!e.target.closest('button[data-volreset]'))return;Object.assign(vol,volDefault);saveVol();openView('volumes');});
// The performance meter (Inställningar → Prestanda) is a file of its own that only the test site loads.
if(testSite){const s=document.createElement('script');s.src=document.currentScript.src.replace('main.js','meter.js');document.body.append(s);}
