'use strict';
// A game controller flies the bird too: PS4, PS5, Xbox and most others, by Bluetooth or by cable, on a computer or a phone.
//   left stick (or the cross) steers · R2 dives · L2 brakes · ✕ poops · △ camera · Options pauses
//   in the menus: the stick or the cross moves, ✕ chooses, ○ goes back, L1/R1 the next shelf in the wardrobe, the right stick scrolls and turns the pigeon
// padOn (core.js): the controller is what the player is using right now. A key, the mouse or a finger on the screen takes over at once, and the next press on the controller takes it back.
// The buttons are the keys of the game (pressKey and liftKey in main.js), so there is one set of rules for all of it. readPad() is called for every picture.

// ---- What the buttons are called. Browsers number them the same on every controller they know: 0 is the lowest of the four, then right, left, up.
const padNames={ps:{fire:'kryss',view:'triangel',back:'cirkel',dive:'R2',brake:'L2',pause:'Options'},xbox:{fire:'A',view:'Y',back:'B',dive:'RT',brake:'LT',pause:'Meny'},nintendo:{fire:'B',view:'X',back:'A',dive:'ZR',brake:'ZL',pause:'+'}};
let padMake='ps';
const padWord=what=>padNames[padMake][what],padMark=what=>{const w=padWord(what);return w==='kryss'||w==='triangel'?signIcon(w):w;}; // in a sentence, and as a mark on a sign
const makeOf=id=>/xbox|xinput|045e|microsoft/i.test(id)?'xbox':/nintendo|057e|joy-con|switch/i.test(id)?'nintendo':'ps';
// Firefox does not know every Sony controller, and then the buttons come in the order they have inside it: where to find 0-9.
const padInside=/Linux|CrOS/.test(navigator.userAgent)?[0,1,3,2,4,5,6,7,8,9]:[1,2,0,3,4,5,6,7,8,9];
const strange=g=>g.mapping!=='standard'&&/054c|sony|dualsense|dualshock/i.test(g.id);
const padDown=b=>!!b&&(b.pressed||b.value>.3);
const padButtons=g=>strange(g)?padInside.map(i=>padDown(g.buttons[i])):Array.from(g.buttons,padDown);
// The stick moves in a circle, but a turn and a climb together should both be able to be full: the circle is drawn out to a square. Then the same soft curve as for
// the thumb on a phone, for each direction by itself, so that a hard turn with the stick a little askew still keeps its height. The dead zone is for worn sticks that never quite come back.
function padStick(x,y){
 const r=Math.hypot(x,y);if(!(r>.15))return [0,0];
 const k=r/Math.max(Math.abs(x),Math.abs(y)),curve=v=>Math.sign(v)*Math.pow(clamp((Math.abs(v)-.15)/.78,0,1),1.7);
 return [curve(x*k),curve(y*k)];
}
// ---- (end of what test/run.js tries on its own)

let padAny=false,padUsed=null,padSteers=false,padWay='',padAgain=0; // padUsed: the one that was touched last. padWay: where the stick points in a menu, and when it moves on by itself
const pads=new Map(),padHeld=new Set(),padKeys={0:'Space',6:'KeyQ',7:'ShiftLeft',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};
addEventListener('gamepadconnected',()=>{padAny=true;}); // (until then nothing is asked of the browser)
addEventListener('gamepaddisconnected',e=>{ // out of battery, or out of reach: the flight waits
 const gone=pads.get(e.gamepad.index);pads.delete(e.gamepad.index);if(!gone||gone!==padUsed)return;
 padUsed=null;if(padOn){padUse(false);if(state==='play')togglePause();}
});
addEventListener('pointerdown',e=>{if(e.isTrusted)padUse(false);},true);
addEventListener('keydown',e=>{if(e.isTrusted&&(gameKeys.includes(e.code)||flyKeys.includes(e.code)||e.key==='Tab'))padUse(false);},true);
// Every sign that names a key says what it is called on what the player holds.
function padUse(on){
 if(on===padOn)return;padOn=on;document.body.classList.toggle('pad',on);padSigns();
 if(!on){steerByPad(null);padLight(false);}
}
function padSigns(){
 pausedDrawn=false;
 for(const [sign,key,what] of [['k-dive','Shift','dive'],['k-brake','Q','brake'],['camera','C','view'],['pause','P','pause']])$(sign).querySelector('kbd').innerHTML=padOn?padMark(what):key;
 if(state==='play')return;
 if(!$('view').hidden){if(['help','settings'].includes($('view').dataset.name))openView($('view').dataset.name);}else if(state==='menu')$('brief').innerHTML=controlsPicture();
}
function steerByPad(p){
 if(stickFinger!==null)return;
 if(!p){if(padSteers){padSteers=false;stickInput.x=stickInput.y=0;stickInput.on=false;}return;}
 const [x,y]=padStick(p.x,p.y);padSteers=true;stickInput.x=x/.85;stickInput.y=y;stickInput.on=true; // (simulate() takes the edge off the sideways push, for thumbs on glass. A stick can be pushed all the way.)
}

function readPad(now){
 if(!padAny)return;
 let list=[];try{list=navigator.getGamepads()||[];}catch{}
 for(const g of list){
  if(!g||!g.connected)continue;
  let p=pads.get(g.index);const down=padButtons(g);
  if(!p)pads.set(g.index,p={was:down}); // the press that made the browser notice it does nothing else
  p.g=g;p.x=g.axes[0]||0;p.y=g.axes[1]||0;p.fresh=down.map((d,i)=>d&&!p.was[i]);p.up=down.map((d,i)=>!d&&p.was[i]);p.was=down;
  p.loud=down.includes(true)||Math.hypot(p.x,p.y)>.5&&g.mapping==='standard'; // (something odd that calls itself a controller has to press a button first)
 }
 if(!padUsed||!padUsed.loud)for(const p of pads.values())if(p.loud&&p!==padUsed){letPadGo();padUsed=p;const make=makeOf(p.g.id);if(make!==padMake){padMake=make;if(padOn)padSigns();}break;}
 const p=padUsed;if(!p||document.body.classList.contains('measuring'))return;
 if(p.loud)padUse(true);
 padLight(padOn&&(state==='play'||state==='crash'),now);
 if(!padOn)return;
 if(state!=='play'){steerByPad(null);padHeld.clear();padMenu(p,now);return;}
 padWay='wait'; // a stick that is held when the flight ends does not begin to walk about in the menu
 for(const i in padKeys){
  if(p.fresh[i]){padHeld.add(padKeys[i]);pressKey(padKeys[i]);if(i==='0')drop();} // (it sprays at once, not with the next picture)
  else if(p.up[i]&&padHeld.delete(padKeys[i]))liftKey(padKeys[i]);
 }
 steerByPad(p);
 if(p.fresh[3])view();
 if(chiliOn())rumble(.1+.35*bird.gush,.25+.5*bird.gush,140);
 if(p.fresh[9]){steerByPad(null);togglePause();}
}
function letPadGo(){for(const code of padHeld)liftKey(code);padHeld.clear();}

// ---- The menus
// What can be chosen: in the wardrobe, on the page that is open, or else on the signs. (A name is written with a finger or the keys. Without one the score is kept under the last name.)
const padPage=()=>wardrobeOpen()?$('wardrobe'):$('view').hidden?document.querySelector('.panel'):$('view');
const padChoices=()=>[...padPage().querySelectorAll('button,a[href]')].filter(e=>!e.disabled&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
function padFirst(list){const page=padPage();return page.id==='wardrobe'?list.find(e=>e.matches('.tile.on'))||list.find(e=>e.matches('.tile')):page.id==='view'?list.find(e=>e.closest('.blad'))||list[0]:list.find(e=>e===$('go'))||list[0];}
function padFocus(e){if(!e)return;e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'});}
// The nearest one that way. One that stands straight ahead goes before one that is a little nearer but off to the side.
function padNext(from,all,way){
 const flat=way==='left'||way==='right',sign=way==='right'||way==='down'?1:-1,[a,b,c,d]=flat?['left','right','top','bottom']:['top','bottom','left','right'];let best=-1,least=1e9;
 all.forEach((r,i)=>{
  const on=sign*((r[a]+r[b])-(from[a]+from[b]))/2;if(on<4)return;
  const gap=Math.max(0,sign>0?r[a]-from[b]:from[a]-r[b]),aside=Math.max(0,r[c]-from[d],from[c]-r[d]),off=Math.abs(r[c]+r[d]-from[c]-from[d])/2;
  if(!gap&&aside>0)return; // beside it, not that way
  const far=gap+.3*on+2.5*aside+.25*off;if(far<least){least=far;best=i;}
 });
 return best;
}
const padScroller=()=>wardrobeOpen()?$('w-grid'):$('view').hidden?$('board'):$('view').querySelector('.blad>div');
function padMove(way){
 const list=padChoices(),at=document.activeElement;if(!list.includes(at)){padFocus(padFirst(list));return;}
 const box=padScroller(),rest=list.filter(e=>e!==at),i=padNext(at.getBoundingClientRect(),rest.map(e=>e.getBoundingClientRect()),way);
 if(i>=0)padFocus(rest[i]);else if(box&&(way==='up'||way==='down'))box.scrollTop+=(way==='down'?90:-90)*ui.u; // nothing more to choose that way: there may be more to read
}
function padMenu(p,now){
 const [ok,back,,,left,right]=p.fresh,menu=p.fresh[9];
 if(state==='crash'||endPanel){if(ok||menu)skipEnd();return;}
 if((ok||back||menu)&&!settled()){if(state==='end')holdPanel(600);return;} // still hammering
 const open=wardrobeOpen(),page=!$('view').hidden;
 if(ok){
  const list=padChoices(),at=document.activeElement,e=list.includes(at)?at:padFirst(list),was=padPage(),name=was.dataset.name;if(!e)return;
  if(e!==at&&e!==$('go')){padFocus(e);return;} // nothing was chosen yet: this shows where one is
  e.click();
  if(state!=='play'&&(padPage()!==was||was.dataset.name!==name||!document.activeElement?.getClientRects().length))padFocus(padFirst(padChoices()));
 }else if(back||menu&&(open||page)){
  if(open)closeWardrobe();else if(page)closeView();
  else if(document.querySelector('.panel.vand'))turnTicket(false);
  else if(state==='pause'){if(racing&&ringRun.shown)leaveRing();else start();}
 }else if(menu)start();
 else if(open&&(left||right)){const tabs=[...$('w-tabs').children],i=tabs.findIndex(b=>b.classList.contains('on'));tabs[wrap(i+(right?1:-1),tabs.length)].click();padFocus(padFirst(padChoices()));}
 if(state==='play')return;
 // The stick or the cross: one step at once, and after a moment one after another
 const flat=Math.abs(p.x)>Math.abs(p.y),b=p.was,way=b[12]?'up':b[13]?'down':b[14]?'left':b[15]?'right':Math.hypot(p.x,p.y)>.55?flat?p.x>0?'right':'left':p.y>0?'down':'up':'';
 if(!way)padWay='';
 else if(padWay==='wait');
 else if(way!==padWay){padWay=way;padAgain=now+380;padMove(way);}
 else if(now>=padAgain){padAgain=now+120;padMove(way);}
 // The right stick
 const rx=p.g.mapping==='standard'&&Math.abs(p.g.axes[2])>.2?p.g.axes[2]:0,ry=p.g.mapping==='standard'&&Math.abs(p.g.axes[3])>.2?p.g.axes[3]:0;
 if(open&&(rx||ry)){W.yaw-=rx*.055;W.tilt=clamp(W.tilt+ry*.03,-.45,1.1);W.lastDrag=now/1000;$('w-stage').classList.add('used');}
 else if(ry){const box=padScroller();if(box)box.scrollTop+=ry*16*ui.u;}
}

// ---- The rest of what a controller needs
// It shakes when something hits: strong is the heavy motor, weak the light one, 0-1. A lighter shake does not break off a heavier one. (No browser on an iPhone can do it.)
let padShakes=save.text('rumble')!=='no',padShook={till:0,force:0};
const canShake=()=>padOn&&!!padUsed?.g.vibrationActuator?.playEffect;
rumble=(strong,weak,ms)=>{
 if(!padShakes||!canShake())return;const now=performance.now(),force=strong+.5*weak;if(now<padShook.till&&force<padShook.force)return;padShook={till:now+ms,force};
 try{const r=padUsed.g.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:clamp(strong,0,1),weakMagnitude:clamp(weak,0,1)});if(r&&r.catch)r.catch(()=>{});}catch{}
};
// Nobody touches the screen, so a phone would go dark in the middle of a flight.
let padLamp=null,padAsked=-1e9;
function padLight(on,now=0){
 if(!on){if(padLamp){padLamp.release().catch(()=>{});padLamp=null;}return;}
 if(padLamp||!navigator.wakeLock||now-padAsked<8000)return;padAsked=now;
 navigator.wakeLock.request('screen').then(w=>{padLamp=w;w.addEventListener('release',()=>{if(padLamp===w)padLamp=null;});},()=>{});
}
// Safari does not count a press on a controller as somebody being there, and keeps quiet until the screen has been touched once (openSound in audio.js). The tip in the air says so.
const padSilent=()=>padOn&&!sound&&!muted;
for(const type of ['pointerup','touchend','click'])addEventListener(type,e=>{if(padAny&&e.isTrusted&&state!=='pause'&&(!sound||sound.state!=='running'))openSound();},true);
