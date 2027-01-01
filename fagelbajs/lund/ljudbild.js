'use strict';
// ---- What Lund sounds like, besides the traffic: water in the fountains, the murmur wherever people are gathered, bicycle bells, a guitar far away, and the loudspeaker at Lund C, which nobody has ever understood.
const lundSound=(()=>{
 const springs=[];for(const c of lundCells.all())for(const t of c.things)if(t.kind===5)springs.push([t.x,t.z]);springs.push([53.3,67.3],[-475,-477]);
 const SPEAK=[-368,5,40];let set=null,bell=3,call=7,count=0,crowd=0,next=0;
 const make=()=>{const filt=(type,f,q)=>{const b=sound.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b;},gain=v=>{const g=sound.createGain();g.gain.value=v;return g;},src=sound.createBufferSource();src.buffer=noiseBuf;src.loop=true;src.playbackRate.value=.83;
  // Water: two bands of the noise, the upper one unsteady. Voices: three that come and go, each at the pitch of somebody's vowels.
  const wa=filt('bandpass',1150,.7),wb=filt('bandpass',3600,1.1),wet=gain(.5),spray=gain(.4),water=gain(0);src.connect(wa);src.connect(wb);wa.connect(wet);wb.connect(spray);wet.connect(water);spray.connect(water);water.connect(master);
  const talk=gain(0),voices=[[310,5],[520,6],[760,7]].map(([f,q])=>{const b=filt('bandpass',f,q),g=gain(.3);src.connect(b);b.connect(g);g.connect(talk);return {b,g,f,t:0};});talk.connect(master);src.start(0,.7);set={spray,water,talk,voices};};
 // A bell on a handlebar: two strokes of the same little cup.
 const pling=v=>{for(const k of [0,.11])for(const [f,g,l] of [[2640,.022,.34],[5420,.008,.16]])tone(f,f*.997,l,'sine',g*v*(k?.8:1),k);};
 // The loudspeaker: three notes, and then a voice through a tin funnel. What it says has the tune of a sentence, and no words.
 const speak=v=>{const at=sound.currentTime;[784,988,659].forEach((f,k)=>{tone(f,f,.7,'triangle',.035*v,k*.34);tone(f*2,f*2,.4,'sine',.010*v,k*.34);});
  const o=sound.createOscillator(),f1=sound.createBiquadFilter(),f2=sound.createBiquadFilter(),g=sound.createGain(),out=sound.createGain();o.type='sawtooth';f1.type=f2.type='bandpass';f1.Q.value=6;f2.Q.value=8;g.gain.value=0;out.gain.value=.34*v*vol.ovrigt;o.connect(f1);o.connect(f2);f1.connect(g);f2.connect(g);g.connect(out);out.connect(master);
  let t=at+1.5;const n=15+Math.floor(8*Math.random());for(let k=0;k<n;k++){const long=Math.random()<.22,d=long?.24:.1+.07*Math.random(),pitch=(178-44*k/n+26*Math.sin(k*1.9)+(long?14:0)),V=[[300,2200],[640,1100],[420,1900],[560,900],[350,750],[700,1500]][Math.floor(6*Math.random())];
   o.frequency.setTargetAtTime(pitch,t,.03);f1.frequency.setTargetAtTime(V[0],t,.02);f2.frequency.setTargetAtTime(V[1],t,.025);g.gain.setTargetAtTime(.9,t,.014);g.gain.setTargetAtTime(.05,t+d*.8,.018);if(Math.random()<.4)burst({type:'bandpass',from:3900,to:3200,q:3,gain:.025*v,dur:.06,delay:t-at-.03});t+=d+(Math.random()<.13?.22:.03);}
  g.gain.setTargetAtTime(0,t,.03);o.start(at+1.4);o.stop(t+.3);o.onended=()=>out.disconnect();};
 {const old=ambience;ambience=(playing,dt)=>{old(playing,dt);if(out)setParam(out.gain,muted?0:1,.03);if(!master||typeof probe!=='undefined'&&probe)return;if(!set){if(!playing)return;make();}
   if(!playing){setParam(set.water.gain,0,.3);setParam(set.talk.gain,0,.3);return;}
   let d=1e9;for(const [x,z] of springs)d=Math.min(d,Math.hypot(x-bird.x,bird.y-1,z-bird.z));const w=clamp(1-d/46,0,1)**2;setParam(set.water.gain,.20*w*vol.stad,.15);if(w&&Math.random()<dt*9)setParam(set.spray.gain,.25+.4*Math.random(),.06);
   if(elapsed>next||next-elapsed>1){next=elapsed+.3;count=0;let rider=null;for(const h of people){const r=Math.hypot(h.x-bird.x,(h.y||0)+1-bird.y,h.z-bird.z);if(r<44){if(h.bike){if(r<34)rider=h;}else count+=(1-r/44)**1.4;}}
    bell-=.3;if(rider&&bell<0){bell=5+11*Math.random();const r=Math.hypot(rider.x-bird.x,bird.y-1,rider.z-bird.z);pling(clamp(1.1-r/36,.1,1));}
    const s=Math.hypot(SPEAK[0]-bird.x,SPEAK[1]-bird.y,SPEAK[2]-bird.z);call-=.3;if(s<150&&call<0){call=34+22*Math.random();speak(clamp(1.1-s/150,.08,1));}}
   crowd+=(Math.min(1,count/9)-crowd)*Math.min(1,dt*2);setParam(set.talk.gain,.34*crowd*vol.stad,.2);
   if(crowd>.03)for(const v of set.voices)if((v.t-=dt)<0){v.t=.09+.22*Math.random();setParam(v.g.gain,Math.random()<.3?.05:.25+.6*Math.random(),.05);setParam(v.b.frequency,v.f*(.82+.4*Math.random()),.06);}};}
 // tone() of the ordinary game goes straight to the loudspeaker. Here whole tunes are written down seconds ahead, so they get a way out that can be shut: when the sound is turned off, and when a new flight
 // begins. And there are never more of them at once than an old phone can bear: the faint ones are left out first.
 let out=null;const ends=[];
 tone=(from,to,duration,type='sine',gain=.08,delay=0)=>{
  if(!sound||muted)return;if(!out||out.context!==sound){out=sound.createGain();out.connect(sound.destination);}
  const now=sound.currentTime,t=now+delay;let n=0;for(let k=ends.length;k-->0;)if(ends[k]<now)ends.splice(k,1);else if(ends[k]>t)n++;if(n>40||n>24&&gain<.03)return;ends.push(t+duration);
  const osc=sound.createOscillator(),v=sound.createGain(),p=v.gain;osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
  p.setValueAtTime(.001,t);p.exponentialRampToValueAtTime(Math.max(.0011,gain*vol.ovrigt*vol.master),t+Math.min(.012,duration*.4));p.exponentialRampToValueAtTime(.001,t+duration);osc.connect(v);v.connect(out);osc.start(t);osc.stop(t+duration);};
 {const old=reset;reset=(...a)=>{if(out){out.gain.cancelScheduledValues(0);out.gain.setTargetAtTime(0,sound.currentTime,.05);out=null;ends.length=0;}old(...a);};}
 return {springs,speak,pling,get crowd(){return crowd;}};
})();
