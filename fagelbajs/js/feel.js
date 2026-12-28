'use strict';
// Flygkänslor: only the test site loads this file. It swaps numbers in FLIGHT (flight.js) in the middle of a flight, so that ways of flying can be compared at once.
// What stands in flight.js is "mellan". When one of the others has won, its numbers go in there, and this file can go.
const feels={
 flow:{name:'Flowig',say:'Vida bågar. Farten du får behåller du',set:{ // one force: its own weight. No pushes from nowhere, and what is won on the way down is what there is on the way up
  turnFade:.8,turnShare:.5,turnWhip:1,turnCost:4,turnEase:.8,roll:7,rollFast:4.9,twist:.85,lift:12,shutTurn:1,
  foldPush:16,heavier:.85,upHeavy:.95,upFrom:18,upBend:.42,slingPush:0,slingDrag:.95,slingTime:1.5,drag:.35,d1:.035,d2:.0017,
  pullRate:172,pullSoft:[60,200],climbRate:170,pullHard:[78,215],pushRate:105,settle:4.4,snap:10.5,snapOpen:17,zoomAngle:62,gushTop:12,gushPush:22}},
 mellan:{name:'Mellan',say:'Lite av varje',set:{}},
 arkad:{name:'Arkad',say:'Tvära svängar och hårda knuffar',set:{ // the wings do what the thumb says, now
  turnRate:112,turnFade:.42,turnShare:.15,turnWhip:1.3,turnCost:2,turnEase:1.6,roll:10.5,rollFast:9,twist:1.3,lift:20,shutTurn:2,diveTurn:.35,
  foldPush:52,foldFrom:30,foldTo:46,heavier:1.15,upHeavy:.75,upBend:.75,slingPush:18,settle:6,snap:17,zoomAngle:72,gushTop:18,gushPush:42}}
};
// ---- (test/run.js reads the lines above)
const plainFlight={...FLIGHT};let feelNow='flow';
function setFeel(k,tell){
 if(!feels[k])return;feelNow=k;Object.assign(FLIGHT,plainFlight,feels[k].set);save.put('kansla',k);$('feel').lastChild.textContent=feels[k].name;
 if(tell&&state==='play')banner(feels[k].name.toUpperCase(),feels[k].say,'',1.6);
}
const nextFeel=()=>{const all=Object.keys(feels);setFeel(all[(all.indexOf(feelNow)+1)%all.length],true);};
{
 const css=document.createElement('style');css.textContent='#feel{left:var(--sl);bottom:var(--sb);z-index:6;pointer-events:auto;cursor:pointer;height:calc(40*var(--u));padding:0 calc(14*var(--u));display:flex;align-items:center;gap:calc(8*var(--u));font-size:calc(18*var(--u))}'+
  '#feel small{font-size:.78em;opacity:.8}body.touch #feel,.wide #feel,.tall #feel{bottom:auto;top:40%;height:calc(38*var(--u));font-size:calc(16*var(--u))}';document.head.append(css);
 const b=document.createElement('button');b.id='feel';b.className='hud skylt orange luft';b.innerHTML='<small>Känsla</small><span></span>';b.tabIndex=-1;document.body.append(b);
 b.onclick=()=>{nextFeel();b.blur();};b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();nextFeel();},{passive:false});
 addEventListener('keydown',e=>{if(e.repeat||e.target instanceof HTMLInputElement||e.ctrlKey||e.metaKey||e.altKey)return;const k=Object.keys(feels)[['Digit1','Digit2','Digit3'].indexOf(e.code)];if(k)setFeel(k,true);});
 setFeel(feels[save.text('kansla')]?save.text('kansla'):'flow');
}
