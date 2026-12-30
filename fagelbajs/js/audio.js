'use strict';
// Sound. Everything is synthesised with WebAudio except a small sample bank
// (crash tail and eight wing strokes) in audio/samples.mp3.
const sampleCuts=[[0.0, 5.4], [5.45, 0.19], [5.69, 0.19], [5.93, 0.19], [6.17, 0.19], [6.41, 0.19], [6.65, 0.19], [6.89, 0.19], [7.13, 0.19]];
let bank=null,bankLoading=false,lastWing=0,wind=null,master=null,crashVoice=null;
let noiseBuf=null,sprayNodes=null,droneNodes=null,humNodes=null,lastSplat=0,lastYelp=0,nextHorn=6;
const sfx={};let sfxAsked=false,pooping=null,cityNodes=null,lastLand=0;
// A random one of name1..nameN that has loaded, never the same one twice in a row.
const lastPick={};
function pick(name,n){let k;do{k=1+Math.floor(Math.random()*n);}while(n>1&&k===lastPick[name]);lastPick[name]=k;return sfx[name+k]?name+k:name+1;}
// ---- Volume per kind of sound, set with the sliders under Inställningar → Ljudnivåer. 1 = as designed.
const volKinds=[['master','Allt'],['bajs','Bajs'],['traff','Träff (splatt)'],['hitmarker','Träffmarkör'],['nedslag','Nedslag på marken'],['stad','Stadsbrus'],
 ['trafik','Bilar'],['vind','Vind och vissling'],['vingar','Vingslag'],['hok','Hök'],['kanon','Kanon'],['billarm','Billarm'],['ovrigt','Övriga effekter']];
// The tuned mix (Jonas, 18 Nov). A player's own slider settings, if any, are kept on top of it.
const volDefault={master:.95,bajs:.95,traff:.2,hitmarker:1,nedslag:.5,stad:1.05,trafik:1,vind:1.05,vingar:1.1,hok:.8,kanon:.85,billarm:.95,ovrigt:.9};
const vol={...volDefault};
try{Object.assign(vol,JSON.parse(localStorage.getItem('fagelbajs.vol')||'{}'));}catch{}
function saveVol(){try{localStorage.setItem('fagelbajs.vol',JSON.stringify(vol));}catch{}if(master)master.gain.setTargetAtTime(muted?0:.85*vol.master,sound.currentTime,.03);}
const skipTo={poop1:.14,poop2:.03,poop4:.05,hitsplat1:.04,hitsplat3:.014,landsplat1:.11}; // some of the recordings begin with a moment of silence: a hit must be heard when it is seen
const volOf=name=>/^poop/.test(name)?vol.bajs:/^hitsplat/.test(name)?vol.traff:name==='hit1'?vol.hitmarker:/^landsplat/.test(name)?vol.nedslag:/^hawk/.test(name)?vol.hok:/^tank/.test(name)?vol.kanon:name==='city'?vol.stad:vol.ovrigt;
function play(name,volume=1,rate=1,loop=false){
 volume*=volOf(name);
 if(!sfx[name]||!master||muted)return null;
 const src=sound.createBufferSource(),gain=sound.createGain();
 src.buffer=sfx[name];src.playbackRate.value=rate;src.loop=loop;gain.gain.value=volume;src.connect(gain);gain.connect(master);src.start(0,skipTo[name]||0);
 return {src,gain};
}
// Per-frame sound levels only reach the audio engine when they actually change. Scheduling a new
// ramp every frame piles up events in some browsers (above all while the audio is suspended during a pause),
// which made the whole game stutter until the page was reloaded.
function setParam(param,value,tc){
 if(param._v!==undefined&&Math.abs(param._v-value)<=Math.max(1e-4,Math.abs(value)*.004))return;
 param._v=value;param.cancelScheduledValues(sound.currentTime);param.setTargetAtTime(value,sound.currentTime,tc);
}
function tone(from,to,duration,type='sine',gain=.08,delay=0){
 if(!sound||muted)return;
 const t=sound.currentTime+delay, osc=sound.createOscillator(), vg=sound.createGain();
 osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
 const g0=Math.max(.0011,gain*vol.ovrigt*vol.master);vg.gain.setValueAtTime(.001,t);vg.gain.exponentialRampToValueAtTime(g0,t+Math.min(.012,duration*.4));vg.gain.exponentialRampToValueAtTime(.001,t+duration);
 osc.connect(vg);vg.connect(sound.destination);osc.start(t);osc.stop(t+duration);
}
// Sound begins with the first press. A press on a controller is not enough for every browser: there it is only tried, and nothing is played or saved up until it is let through.
function openSound(){
 try{
  if(sound||!padOn){sound ||= new AudioContext();sound.resume().catch(()=>{});setupAudio();return;}
  let c=new AudioContext();const use=()=>{if(!c||c.state!=='running')return;if(sound){c.close();c=null;return;}sound=c;c=null;setupAudio();if(state==='pause')sound.suspend().catch(()=>{});};
  c.resume().then(use,()=>{});setTimeout(()=>{use();if(c){c.close().catch(()=>{});c=null;}},900);
 }catch{}
}
function setupAudio(){
 if(!sound)return;
 if(!master){
  master=sound.createGain();master.gain.value=muted?0:.85*vol.master;ears=sound.createBiquadFilter();ears.type='lowpass';ears.frequency.value=21000;ears.Q.value=.3;master.connect(ears);ears.connect(sound.destination); // (ears: see deafen)
  noiseBuf=sound.createBuffer(1,sound.sampleRate*2,sound.sampleRate);const data=noiseBuf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const source=sound.createBufferSource(),filter=sound.createBiquadFilter(),gain=sound.createGain();
  source.buffer=noiseBuf;source.loop=true;filter.type='bandpass';filter.Q.value=.7;gain.gain.value=0;
  source.connect(filter);filter.connect(gain);gain.connect(master);source.start();wind={gain,filter};
 }
 // Recorded effects: poop, splats, the hawk and the city. Until they have loaded (or if they fail to), the synthesised versions are used.
 if(!sfxAsked){sfxAsked=true;for(const name of ['poop1','poop2','poop3','poop4','poop5','poop6','poop7','hitsplat1','hitsplat2','hitsplat3','hitsplat4','landsplat1','landsplat2','landsplat3','hawk1','hawk2','tank1','tank2','tank3','hit1','city'])
  fetch('./audio/'+name+'.mp3').then(r=>r.arrayBuffer()).then(b=>sound.decodeAudioData(b)).then(b=>{sfx[name]=b;}).catch(()=>{});}
 if(!bank&&!bankLoading){
  bankLoading=true;
  fetch('./audio/samples.mp3').then(r=>r.arrayBuffer()).then(b=>sound.decodeAudioData(b)).then(b=>{bank=b;}).catch(()=>{}).finally(()=>{bankLoading=false;});
 }
}
function voice(index,volume,rate=1){
 if(!bank||muted)return null;
 const source=sound.createBufferSource(),gain=sound.createGain(),[offset,duration]=sampleCuts[index];
 source.buffer=bank;source.playbackRate.value=rate;gain.gain.value=volume;source.connect(gain);gain.connect(master);
 source.start(0,offset,duration);return source;
}
function wingBeat(depth=.8){ // a light, quick rustle in level flight, a full deep stroke when it climbs or brakes
 if(!bank)return;const k=clamp((depth-.45)/.5,0,1);
 const next=lastWing?1+((lastWing-1+1+Math.floor(Math.random()*7))%8):1+Math.floor(Math.random()*8);
 lastWing=next;voice(next,mix(.2,.42,k)*vol.vingar,mix(1.14,.9,k)+.1*Math.random());
}
function windLevel(){
 if(!wind)return;
 const rush=clamp((Math.hypot(bird.vy,forwardSpeed())-8)/45,.12,1);
 const v=state==='play'?Math.max(bird.tuck*rush,bird.steep*(.17+.42*rush),.6*rushNow()):0; // the wind follows the speed, also after the dive
 setParam(wind.gain.gain,v*.145*vol.vind,.1);
 setParam(wind.filter.frequency,280+v*1900,.13);
}
// A short burst of filtered noise whose filter sweeps from one frequency to another:
// the building block for splats, ticks, crunches and whooshes.
function burst({type='lowpass',from=2000,to=from,q=1,gain=.2,attack=.004,dur=.12,delay=0}){
 if(!master||muted)return;
 const t=sound.currentTime+delay,src=sound.createBufferSource(),f=sound.createBiquadFilter(),g=sound.createGain();
 src.buffer=noiseBuf;f.type=type;f.Q.value=q;
 f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.0002,gain*vol.ovrigt),t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 src.connect(f);f.connect(g);g.connect(master);src.start(t,Math.random()*1.5,dur+.05);
}
// The spray itself: a raspberry (an unsteady low pulse) under a wet hiss, running for as long as it flows.
function sprayVoice(on){
 if(!master)return;
 if(sfx.poop1){ // recorded: one long squirt after another for as long as it flows, cut off quickly when it stops
  if(on&&(!pooping||pooping.done)){
   const name=!pooping?'poop'+(1+Math.floor(Math.random()*5)):'poop'+(1+Math.floor(Math.random()*4));
   pooping=play(name,.75,.94+.14*Math.random());if(pooping)pooping.src.onended=()=>{if(pooping)pooping.done=true;};
  }else if(!on&&pooping){
   const t=sound.currentTime;pooping.gain.gain.setTargetAtTime(0,t,.035);pooping.src.stop(t+.2);pooping=null;
  }
  return;
 }
 if(!sprayNodes){
  const osc=sound.createOscillator(),lp=sound.createBiquadFilter(),og=sound.createGain();
  const src=sound.createBufferSource(),bp=sound.createBiquadFilter(),ng=sound.createGain();
  osc.type='sawtooth';osc.frequency.value=72;lp.type='lowpass';lp.frequency.value=480;lp.Q.value=5;og.gain.value=0;
  osc.connect(lp);lp.connect(og);og.connect(master);osc.start();
  src.buffer=noiseBuf;src.loop=true;bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=1.6;ng.gain.value=0;
  src.connect(bp);bp.connect(ng);ng.connect(master);src.start();
  sprayNodes={osc,lp,og,bp,ng,on:false};
 }
 const n=sprayNodes,t=sound.currentTime;
 if(on&&!n.on){tone(360,95,.1,'sine',.17);burst({type:'bandpass',from:950,to:280,q:2.2,gain:.22,dur:.1});} // the opening "plopp"
 n.on=on;
 // The level jumps about from frame to frame, which is what makes it splutter instead of drone.
 setParam(n.og.gain,on?.05+.17*Math.random():0,on?.012:.045);setParam(n.ng.gain,on?.05+.07*Math.random():0,on?.02:.06);
 if(on){
  if(Math.random()<.35)tone(260+520*Math.random(),110,.035+.03*Math.random(),'sine',.05); // bubbles
  if(Math.random()<.1)burst({type:'bandpass',from:500,to:1500,q:4,gain:.12,dur:.06});     // squelches
  setParam(n.osc.frequency,50+42*Math.random()+14*Math.sin(t*31),.018);
  setParam(n.lp.frequency,300+640*Math.random(),.03);
  setParam(n.bp.frequency,900+1900*Math.random(),.035);
 }
}
// A wet slap where it lands, quieter with distance.
function splat(x,y,z,big){
 if(!master||muted)return;
 if(sfx.landsplat1){ // one of the lighter recorded splats, pitched about so a stream of them does not repeat
  const t=sound.currentTime;if(t-lastLand<.11)return;lastLand=t;
  play(pick('landsplat',3),.3*clamp(1.25-Math.hypot(x-bird.x,y-bird.y,z-bird.z)/55,.12,1)*(big?1.5:1),.9+.35*Math.random());return;
 }
 const t=sound.currentTime;if(t-lastSplat<.045)return;lastSplat=t;
 const vol=clamp(1.25-Math.hypot(x-bird.x,y-bird.y,z-bird.z)/55,.12,1)*(big?1.5:1);
 burst({from:2600+900*Math.random(),to:260,gain:.36*vol,dur:.17+.06*Math.random()});
 burst({type:'bandpass',from:700,to:180,q:3,gain:.3*vol,dur:.11,delay:.012});
 tone(150,52,.1,'sine',.14*vol);
}
// A dry double tick in the spirit of a shooter's hit marker; big hits add a low thump.
// A hit sounds like what it is: a fat wet splat, heavier for the big ones.
function hitTick(strong,pitch=1){
 rumble(strong?.45:.12,strong?.8:.5,strong?130:80);
 if(!master||muted)return;
 if(sfx.hit1)play('hit1',.16,.97+.06*Math.random()); // the hit marker, kept low under the splat
 if(sfx.hitsplat1){play(pick('hitsplat',4),strong?.95:.75,pitch*(.95+.1*Math.random()));return;}
 const k=strong?1.35:1;
 burst({from:2100*pitch,to:170,gain:.5*k,attack:.003,dur:.2});
 burst({type:'bandpass',from:950*pitch,to:230,q:2.2,gain:.42*k,dur:.15,delay:.018});
 burst({type:'bandpass',from:320,to:1300*pitch,q:3.5,gain:.2*k,dur:.07,delay:.05}); // the squelch after the slap
 tone(175*pitch,52,.13,'sine',.26*k);
}
// Chili: a crisp bite and a rising yelp when it is eaten, and the gut growling for as long as it burns.
function chiliBite(){burst({type:'bandpass',from:2600,to:900,q:2,gain:.4,dur:.09});burst({type:'highpass',from:3000,to:6000,gain:.16,attack:.05,dur:.7,delay:.08});tone(300,900,.35,'sawtooth',.05,.05);tone(450,1350,.3,'triangle',.05,.12);}
// Every squeeze is heard: a long wet one, deeper the harder it is, with a rocket behind it.
function gushBlast(g){
 if(sfx.poop1&&!muted)play('poop'+(1+Math.floor(Math.random()*4)),.55+.4*g,.78-.24*g+.08*Math.random());
 const f=120-45*g;tone(f,f*.42,.35+.35*g,'sawtooth',.06+.08*g);tone(f*1.5,f*.7,.22+.2*g,'square',.03+.03*g,.03);
 burst({type:'bandpass',from:240,to:1500,q:.8,gain:.3+.3*g,attack:.04,dur:.45+.4*g});burst({from:900+500*g,to:120,gain:.2+.25*g,attack:.01,dur:.4+.3*g});
}
// Food: two pecks and a gulp. A lump: a deep plop on the way out, and a slap that is felt when it lands. Cheese: a rubber band that will not let go.
function munch(){for(const t of [0,.09,.17])burst({type:'bandpass',from:2100-600*t,to:700,q:1.6,gain:.34,dur:.05,delay:t});tone(330,140,.16,'sine',.12,.26);tone(660,990,.1,'triangle',.05,.34);tone(880,1320,.14,'triangle',.05,.42);}
function lumpDrop(){tone(210,52,.3,'sine',.3);burst({type:'bandpass',from:700,to:170,q:2,gain:.4,dur:.2});}
function lumpSplat(x,y,z){const v=clamp(1.3-Math.hypot(x-bird.x,y-bird.y,z-bird.z)/75,.2,1);tone(120,38,.34,'sine',.36*v);burst({from:1900,to:120,gain:.8*v,attack:.004,dur:.34});burst({type:'bandpass',from:900,to:300,q:1.4,gain:.4*v,attack:.02,dur:.45,delay:.05});for(let k=0;k<4;k++)burst({from:1500+900*Math.random(),to:240,gain:.2*v,dur:.09,delay:.12+.09*k+.05*Math.random()});}
// Into rising air: a soft breath under the wings that opens upwards.
function updraft(){burst({type:'bandpass',from:220,to:1150,q:.9,gain:.5,attack:.35,dur:1.15});burst({type:'lowpass',from:140,to:420,q:.7,gain:.45,attack:.25,dur:.9});}
function unstick(){tone(180,520,.16,'triangle',.07);tone(540,160,.12,'triangle',.06,.17);burst({type:'bandpass',from:600,to:1700,q:3,gain:.2,dur:.14});}
// The ring course: a bell for every ring, one step higher each time, a dull knock for one that was missed, and a small fanfare in goal.
function ringTone(k,ok){if(!ok){tone(210,120,.3,'square',.045);return;}const f=440*2**([0,2,4,7,9][k%5]/12+Math.floor(k/5)*.25);tone(f,f,.5,'sine',.11);tone(2*f,2*f,.35,'triangle',.05,.01);tone(3.01*f,3*f,.18,'sine',.03,.01);burst({type:'bandpass',from:900,to:2600,q:.8,gain:.2,attack:.03,dur:.3});}
function fanfare(best){(best?[523,659,784,1047,784,1047]:[523,659,784]).forEach((f,k)=>{tone(f,f,k===(best?5:2)?.7:.14,'triangle',.09,k*.11);tone(f/2,f/2,.14,'square',.02,k*.11);});}
function gutGrowl(){const f=48+30*Math.random();tone(f,f*.6,.28+.2*Math.random(),'sawtooth',.07);burst({type:'bandpass',from:160,to:70,q:5,gain:.16,dur:.3});}
function crunch(){burst({from:2400,to:160,gain:.55,dur:.34});burst({type:'bandpass',from:1800,to:700,q:6,gain:.34,dur:.2,delay:.02});tone(310,63,.26,'sawtooth',.045);}
// ---- The hawk's blow. All of it follows the hawk's volume slider (hawkVol undoes the one that burst() and tone() follow).
let ears=null;const hawkVol=()=>vol.hok/Math.max(.05,vol.ovrigt);
// A weight at full speed: a punch in the chest that drops to where it is felt more than heard, the crack of the strike, cloth being torn, the squawk of the
// pigeon and the cry of the hawk right on top of it. Then the ears go dull for half a second.
function hawkStrike(){
 if(!master||muted)return;const k=hawkVol();
 tone(190,31,.5,'sine',.8*k);tone(118,27,.62,'triangle',.42*k,.012);burst({from:900,to:45,q:1.1,gain:1.6*k,attack:.002,dur:.3});           // the thud, and the bird's body under it
 burst({type:'highpass',from:5200,to:2200,q:.8,gain:.9*k,attack:.001,dur:.035});burst({type:'bandpass',from:2600,to:700,q:2.4,gain:1.1*k,attack:.001,dur:.08}); // the crack
 for(let i=0;i<9;i++)burst({type:'bandpass',from:1500+2600*Math.random(),to:3200+2600*Math.random(),q:2.2,gain:(.5-.035*i)*k,attack:.002,dur:.035+.02*Math.random(),delay:.03+i*.026+.01*Math.random()}); // torn
 squawk(.07,1.15*k);
 if(sfx.hawk1){const c=play('hawk2',1.5,1.12);if(c)c.src.playbackRate.setTargetAtTime(.9,sound.currentTime+.2,.25);}else screech(true);
 burst({from:240,to:60,gain:.8*k,attack:.02,dur:.5,delay:.1});deafen(.17,.5);
}
// The pigeon in fear: two hoarse notes that break.
function squawk(delay,k){
 const t=sound.currentTime+delay,f=sound.createBiquadFilter(),g=sound.createGain(),o=sound.createOscillator(),rough=sound.createOscillator(),depth=sound.createGain();
 o.type='sawtooth';o.frequency.setValueAtTime(620,t);o.frequency.exponentialRampToValueAtTime(1280,t+.05);o.frequency.exponentialRampToValueAtTime(760,t+.17);o.frequency.setValueAtTime(1050,t+.2);o.frequency.exponentialRampToValueAtTime(430,t+.38);
 rough.type='square';rough.frequency.value=74;depth.gain.value=170;rough.connect(depth);depth.connect(o.frequency);
 f.type='bandpass';f.frequency.setValueAtTime(1500,t);f.frequency.linearRampToValueAtTime(2300,t+.09);f.frequency.linearRampToValueAtTime(1000,t+.38);f.Q.value=1.7;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.42*k,t+.012);g.gain.setValueAtTime(.4*k,t+.15);g.gain.linearRampToValueAtTime(.05*k,t+.19);g.gain.linearRampToValueAtTime(.34*k,t+.21);g.gain.exponentialRampToValueAtTime(.0001,t+.4);
 o.connect(f);f.connect(g);g.connect(master);o.start(t);rough.start(t);o.stop(t+.42);rough.stop(t+.42);
}
// Dull ears after `delay` seconds, for so long, with a thin ringing in them.
function deafen(delay,secs){
 if(!ears)return;const t=sound.currentTime+delay,f=ears.frequency;f.cancelScheduledValues(t-delay);f.setValueAtTime(21000,t);f.exponentialRampToValueAtTime(420,t+.05);f.setValueAtTime(420,t+secs*.55);f.exponentialRampToValueAtTime(21000,t+secs+.25);
 tone(3350,3300,secs+.35,'sine',.028*hawkVol(),delay);
}
// The last moment before it hits: air that is torn apart, rising, coming from behind; it ends when the blow comes.
function closeIn(){
 if(!master||muted)return;const k=hawkVol();
 burst({type:'bandpass',from:240,to:2600,q:.9,gain:1.15*k,attack:.55,dur:.72});burst({from:90,to:300,q:1,gain:.7*k,attack:.45,dur:.7});tone(60,41,.5,'triangle',.5*k,.02);tone(60,38,.5,'triangle',.42*k,.32);
}
// It went past: the wind of its wings, close to the ear.
function swish(){
 const k=hawkVol();burst({type:'bandpass',from:380,to:3000,q:.9,gain:1.15*k,attack:.05,dur:.26});burst({from:700,to:70,q:.8,gain:.9*k,attack:.03,dur:.42,delay:.05});if(sfx.hawk1)play('hawk1',.9,1.08);
}
// One heavy wing stroke, v from 0 to 1.
function wingWhuff(v){if(!master||muted)return;const k=v*hawkVol();burst({from:620,to:75,q:.7,gain:1.05*k,attack:.028,dur:.2});burst({type:'bandpass',from:1500,to:500,q:.8,gain:.22*k,attack:.02,dur:.12});}
// Loose again: skin and feathers let go one after another.
function ripLoose(){
 if(!master||muted)return;const k=hawkVol();
 for(let i=0;i<7;i++)burst({type:'bandpass',from:900+500*i,to:2600+500*i,q:2.6,gain:.42*k,attack:.002,dur:.03+.012*i,delay:i*.021});
 burst({type:'highpass',from:2200,to:5200,gain:.3*k,attack:.03,dur:.5,delay:.1});tone(140,60,.16,'sine',.35*k,.13);squawk(.12,.7*k);
}
// The bird against a wall: a soft thud, a squawk and a flutter of wings.
function clang(){bump();for(const [f,g] of [[410,.07],[1093,.05],[1740,.035],[2870,.02]])tone(f,f*.985,.5,'sine',g);} // into something of iron
function limpThud(k){burst({from:240+260*k,to:60,q:1.1,gain:.2+.75*k,dur:.09+.09*k});tone(120,48,.1+.08*k,'sine',.1+.3*k);if(k>.35)burst({type:'bandpass',from:1100,to:2400,q:.8,gain:.12*k,attack:.01,dur:.09,delay:.03});} // a limp body against stone
function churchBell(){for(const [f,g,d] of [[98,.2,3.4],[196,.24,2.8],[233,.13,2.2],[294,.1,1.8],[392,.12,1.5],[587,.06,.9],[831,.04,.5]])tone(f,f*.997,d,'sine',g);burst({type:'bandpass',from:1500,to:700,q:1.5,gain:.2,dur:.05});} // the cross has been hit, and the bell under it feels it
function boing(){tone(150,420,.16,'sine',.22);tone(420,240,.2,'sine',.12,.13);burst({from:700,to:200,gain:.3,dur:.12});} // off a parasol
function bump(){
 burst({from:520,to:70,q:1.2,gain:.9,dur:.18});tone(140,45,.18,'sine',.4);tone(1250,700,.11,'sawtooth',.05,.03);tone(980,560,.14,'square',.03,.09);
 for(let k=0;k<4;k++)burst({type:'bandpass',from:900,to:2200,q:.8,gain:.16,attack:.01,dur:.07,delay:.06+k*.075});
}
function dash(k=1){burst({type:'bandpass',from:260,to:3200,q:.9,gain:.25+.5*k,attack:.05,dur:.5});burst({from:900,to:90,gain:.45*k,attack:.01,dur:.22});} // off it goes (Shift), k: with how much of a kick
function whoosh(){burst({type:'bandpass',from:420,to:2400,q:1.1,gain:.65,attack:.09,dur:.4});}
// The hawk: a falling cry with a fast vibrato, a heartbeat, and a low drone that swells as it locks on.
function screech(attack){
 if(!master||muted)return;
 if(sfx.hawk1){play(attack?'hawk2':'hawk1',.8);return;}
 const t=sound.currentTime;
 for(const [delay,dur,f0] of [[0,.75,2500],[.9,.5,2300]]){
  const osc=sound.createOscillator(),lfo=sound.createOscillator(),lg=sound.createGain(),bp=sound.createBiquadFilter(),g=sound.createGain(),s=t+delay;
  osc.type='sawtooth';osc.frequency.setValueAtTime(f0,s);osc.frequency.exponentialRampToValueAtTime(f0*.55,s+dur);
  lfo.frequency.value=31;lg.gain.value=140;lfo.connect(lg);lg.connect(osc.frequency);
  bp.type='bandpass';bp.frequency.value=2100;bp.Q.value=3;
  g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(.45,s+.04);g.gain.exponentialRampToValueAtTime(.0001,s+dur);
  osc.connect(bp);bp.connect(g);g.connect(master);osc.start(s);lfo.start(s);osc.stop(s+dur+.05);lfo.stop(s+dur+.05);
 }
}
function heartbeat(v){tone(84,40,.14,'triangle',.5*v);tone(76,38,.13,'triangle',.34*v,.17);}
function dread(level){
 if(!master)return;
 if(!droneNodes){
  const g=sound.createGain(),lp=sound.createBiquadFilter();g.gain.value=0;lp.type='lowpass';lp.frequency.value=170;lp.connect(g);g.connect(master);
  for(const f of [49,49.6,73.7]){const o=sound.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(lp);o.start();}
  droneNodes={g,lp};
 }
 setParam(droneNodes.g.gain,.085*level*vol.hok,.25);setParam(droneNodes.lp.frequency,150+280*level,.3);
}
// A startled yelp: a voice-like sweep through a vowel filter, pitched differently every time.
function yelp(){
 if(!master||muted)return;
 const t=sound.currentTime;if(t-lastYelp<.22)return;lastYelp=t;
 const f=330+380*Math.random(),osc=sound.createOscillator(),bp=sound.createBiquadFilter(),g=sound.createGain();
 osc.type='sawtooth';osc.frequency.setValueAtTime(f,t);osc.frequency.linearRampToValueAtTime(f*1.55,t+.07);osc.frequency.linearRampToValueAtTime(f*.8,t+.24);
 bp.type='bandpass';bp.frequency.value=900+500*Math.random();bp.Q.value=2.2;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.2,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.26);
 osc.connect(bp);bp.connect(g);g.connect(master);osc.start(t);osc.stop(t+.3);
}
// A car alarm: the horn going on and off. Its level follows the distance to the car, so it fades as you fly away.
let hornNodes=null;
function alarmHorn(level){
 if(!master)return;
 if(!hornNodes){
  const g=sound.createGain(),lp=sound.createBiquadFilter();g.gain.value=0;lp.type='lowpass';lp.frequency.value=1700;lp.connect(g);g.connect(master);
  for(const f of [415,523]){const o=sound.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(lp);o.start();}
  hornNodes={g,lp};
 }
 setParam(hornNodes.g.gain,level*vol.billarm,.012);
 setParam(hornNodes.lp.frequency,500+1400*Math.min(1,level*12),.05); // far away it is also duller
}
// The dive: a thin whistle that climbs and swells with speed while the wings are tucked.
let whistleNodes=null;
function whistle(level){
 if(!master)return;
 if(!whistleNodes){
  const a=sound.createOscillator(),b=sound.createOscillator(),g=sound.createGain(),bg=sound.createGain();
  a.type='sine';b.type='triangle';g.gain.value=0;bg.gain.value=.25;a.connect(g);b.connect(bg);bg.connect(g);g.connect(master);a.start();b.start();
  whistleNodes={a,b,g};
 }
 const t=sound.currentTime,f=480+1700*level;
 setParam(whistleNodes.a.frequency,f,.07);setParam(whistleNodes.b.frequency,f*1.503,.07);
 setParam(whistleNodes.g.gain,.13*level*level*vol.vind,.06);
}
// The city itself: a low hum that fades with altitude and the odd car horn somewhere below.
function ambience(playing,dt){
 if(!master)return;
 if(sfx.city){ // a recorded street, looping, quieter the higher the bird flies
  if(!cityNodes){cityNodes=play('city',0,1,true);if(humNodes)setParam(humNodes.g.gain,0,.3);}
  if(cityNodes)setParam(cityNodes.gain.gain,playing?.5*clamp(1.1-bird.y/75,.3,1)*vol.stad:0,.5);
  return;
 }
 if(!humNodes){
  const src=sound.createBufferSource(),lp=sound.createBiquadFilter(),g=sound.createGain();
  src.buffer=noiseBuf;src.loop=true;lp.type='lowpass';lp.frequency.value=210;g.gain.value=0;
  src.connect(lp);lp.connect(g);g.connect(master);src.start();humNodes={g};
 }
 const near=clamp(1.1-bird.y/75,.25,1);
 setParam(humNodes.g.gain,playing?.11*near*vol.stad:0,.4);
 if(!playing)return;
 nextHorn-=dt;
 if(nextHorn<=0){
  nextHorn=6+10*Math.random();const f=370+90*Math.random(),len=.18+.3*Math.random(),vol=.022*near;
  tone(f,f*1.001,len,'sawtooth',vol);tone(f*1.26,f*1.261,len,'sawtooth',vol);
 }
}
// A tank firing: a recorded cannon shot, louder and brighter close by. The synthesised thump stays underneath.
function cannon(distance){
 const near=clamp(1.3-distance/110,.25,1);
 if(sfx.tank1)play(pick('tank',3),.9*near,.92+.12*Math.random());
 burst({from:500,to:50,gain:.45*near,dur:.5});tone(95,32,.4,'triangle',.22*near);
}
// Traffic: the four nearest moving vehicles each get an engine and tyre roar, panned to their side,
// louder close by and pitched up as they come towards the bird and down as they pass (exaggerated Doppler).
let engines=null;
function carEngines(playing){
 if(!master)return;
 if(!engines){
  engines=[];
  for(let n=0;n<4;n++){
   const osc=sound.createOscillator(),sub=sound.createOscillator(),lp=sound.createBiquadFilter(),src=sound.createBufferSource(),bp=sound.createBiquadFilter();
   const eg=sound.createGain(),ng=sound.createGain(),g=sound.createGain(),pan=sound.createStereoPanner?sound.createStereoPanner():sound.createGain();
   osc.type='sawtooth';sub.type='triangle';lp.type='lowpass';lp.frequency.value=420;lp.Q.value=2;eg.gain.value=.55;
   src.buffer=noiseBuf;src.loop=true;bp.type='bandpass';bp.frequency.value=650;bp.Q.value=.8;ng.gain.value=.5;g.gain.value=0;
   osc.connect(lp);sub.connect(lp);lp.connect(eg);eg.connect(g);src.connect(bp);bp.connect(ng);ng.connect(g);g.connect(pan);pan.connect(master);
   osc.start();sub.start();src.start(0,n*.37);
   engines.push({osc,sub,lp,bp,g,pan,id:null});
  }
 }
 const range=48,picked=[];
 if(playing){
  const fx=Math.sin(bird.angle)*forwardSpeed(),fz=Math.cos(bird.angle)*forwardSpeed();
  for(const c of cars){
   if(c.parked||wrecks.has(c.id))continue;
   const dx=c.x-bird.x,dz=c.z-bird.z,d=Math.hypot(dx,bird.y-1,dz);if(d>range)continue;
   picked.push({c,d,dx,dz,fx,fz});
  }
  for(const t of tanks)if(t.hp>0){const dx=t.x-bird.x,dz=t.z-bird.z,d=Math.hypot(dx,bird.y-1.5,dz);if(d<range*1.4)picked.push({c:t,d:d*.75,dx,dz,fx,fz,tank:true});}
  picked.sort((a,b)=>a.d-b.d);picked.length=Math.min(4,picked.length);
 }
 // Keep a vehicle on the voice it already has, so nothing jumps in pitch.
 const free=engines.filter(e=>!picked.some(p=>p.c.id===e.id));
 for(const p of picked)if(!engines.some(e=>e.id===p.c.id)){const e=free.shift();if(e)e.id=p.c.id;}
 for(const e of engines){
  const p=picked.find(p=>p.c.id===e.id);
  if(!p){e.id=null;setParam(e.g.gain,0,.15);continue;}
  const {c,d,dx,dz,fx,fz}=p,speed=p.tank?c.speed:c.stopped?0:c.speed,vx=Math.sin(c.yaw)*speed,vz=Math.cos(c.yaw)*speed;
  const closing=-((vx-fx)*dx+(vz-fz)*dz)/Math.max(1,Math.hypot(dx,dz)),doppler=clamp(1+closing/110,.72,1.32);
  const near=(1-d/range)**2,heavy=p.tank||c.bus,base=p.tank?28:c.bus?34:40+14*hash(c.lane||0,5,3),gear=p.tank?0:Math.min(2,Math.floor(speed/4.3)),pull=p.tank?.5*Math.min(1,speed/9):.13*gear+(c.push>.3?.5:.26)*Math.min(1.2,(speed-gear*4.3)/4.3),rev=base*(1+pull)*doppler; // (it is heard how they change up)
  setParam(e.osc.frequency,rev,.08);setParam(e.sub.frequency,rev*.5,.08);
  setParam(e.lp.frequency,(heavy?260:360)+500*near*doppler,.1);setParam(e.bp.frequency,(500+400*Math.min(1,speed/9))*doppler,.1);
  setParam(e.g.gain,vol.trafik*(heavy?.16:.11)*near*(.35+.65*Math.min(1,speed/5)),.08);
  if(e.pan.pan)setParam(e.pan.pan,clamp((dx*Math.cos(bird.angle)-dz*Math.sin(bird.angle))/Math.max(4,d),-.9,.9),.08);
 }
}
// The helicopter: a low thump at the blade rate, made from filtered noise, with a whine on top.
let rotorNodes=null;
function rotorSound(level){
 if(!master)return;
 if(!rotorNodes){
  const src=sound.createBufferSource(),lp=sound.createBiquadFilter(),am=sound.createGain(),lfo=sound.createOscillator(),depth=sound.createGain(),g=sound.createGain(),whine=sound.createOscillator(),wg=sound.createGain();
  src.buffer=noiseBuf;src.loop=true;lp.type='lowpass';lp.frequency.value=320;am.gain.value=.5;lfo.frequency.value=17;depth.gain.value=.5;
  lfo.connect(depth);depth.connect(am.gain);src.connect(lp);lp.connect(am);am.connect(g);
  whine.type='sawtooth';whine.frequency.value=930;wg.gain.value=.012;whine.connect(wg);wg.connect(g);g.gain.value=0;g.connect(master);
  src.start();lfo.start();whine.start();rotorNodes={g};
 }
 setParam(rotorNodes.g.gain,state==='play'?.55*level*level:0,.2);
}
