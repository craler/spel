'use strict';

// Korta händelseljud. Allt startar efter ett tryck och ljudknappen bryter
// även ljud som redan har schemalagts, t.ex. den sista delen av en effekt.
const SoundFX=(()=>{
  let ctx,bus,noise,ticks,lastTile=-1;
  function enable() {
    if(!ctx) {
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return false;
      ctx=new Context();
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    if(!bus) {
      bus=ctx.createGain();
      bus.gain.value=.65;
      bus.connect(ctx.destination);
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
    return true;
  }
  function mute(off) {
    if(off && bus) {stopClock();bus.disconnect();bus=null;}
  }
  function stopClock() {
    if (ticks) {ticks.disconnect();ticks=null;}
  }
  function sound(event) {
    if(!data.sound)return;
    try {
      if(!enable())return;
      const t=ctx.currentTime+.008;
      const clock=['softTick','softTock','hurry','last','pulse'].includes(event);
      if(clock && !ticks) { ticks=ctx.createGain();ticks.connect(bus); }
      function shape(source,out,start,dur,volume,rise=.004) {
        const amp=ctx.createGain(),at=t+start;
        amp.gain.setValueAtTime(0,at);
        amp.gain.linearRampToValueAtTime(volume,at+rise);
        amp.gain.exponentialRampToValueAtTime(.0001,at+dur);
        out.connect(amp);amp.connect(clock?ticks:bus);
        source.start(at);
        source.stop(at+dur+.008);
      }
      function sweep(start,from,to,dur,volume,rise) {
        const osc=ctx.createOscillator();
        osc.frequency.setValueAtTime(from,t+start);
        osc.frequency.exponentialRampToValueAtTime(to,t+start+dur*.62);
        shape(osc,osc,start,dur,volume,rise);
      }
      function air(start,from,to,dur,volume,rise=.003,resonance=1.5) {
        const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
        source.buffer=noise;
        filter.type='bandpass';filter.Q.value=resonance;
        filter.frequency.setValueAtTime(from,t+start);
        filter.frequency.exponentialRampToValueAtTime(to,t+start+dur);
        source.connect(filter);shape(source,filter,start,dur,volume,rise);
      }
      // Efterklangen i ett litet träblock respektive metallklocka.
      function block(at,f,v) {
        air(at,2600,1250,.048,v*1.25);
        sweep(at,f,f*.88,.118,v);
        sweep(at,f*2.7,f*2.6,.062,v*.38);
      }
      // Två korta anslag i urverket. Låt det mesta av varje sekund vara tyst.
      function hand(at,f,v) {
        air(at,2600,1020,.033,v*1.6,.001,1.8);
        sweep(at,f*1.25,f,.052,v,.0015);
        sweep(at+.012,f*.66,f*.56,.034,v*.62,.001);
      }
      function bell(at,f,v) {
        air(at,4200,2000,.04,v*.4);
        for(const [ratio,len,level] of [[1,.62,1],[2.013,.44,.28],[2.76,.18,.16],[4.12,.1,.07]])
          sweep(at,f*ratio*1.005,f*ratio,len,v*level,.006);
      }
      switch(event) {
        case 'sofa-wave':
          air(0,480,1800,.13,.09,.04);air(.16,1900,375,.15,.085,.025);break;
        case 'sofa-jump':
          sweep(0,185,720,.26,.115,.025);sweep(.12,480,310,.14,.05);
          air(.54,750,95,.12,.08);break;
        case 'sofa-paper':
          air(0,530,3200,.34,.09,.06);air(.26,2400,725,.32,.077,.03);
          block(.81,327,.075);air(.8,3200,1200,.08,.105);break;
        case 'sofa-five':
          air(.38,3000,550,.14,.24,.001,.55);block(.38,478,.09);break;
        case 'sofa-fart':
          for(let i=0;i<14;i++){
            const f=170-6*i+Math.random()*44,at=i*.027;
            sweep(at,f*1.25,f*.71,.052,.095,.0015);
            air(at,530,260,.038,.12,.002,.82);
          }
          break;
        case 'sofa-sleep':
          air(0,195,790,.48,.15,.25,3);air(.53,1730,320,.47,.105,.06,3);break;
        case 'join':
          sweep(0,228,730,.21,.18);sweep(.082,412,1050,.19,.105);break;
        case 'question':
          air(0,440,4400,.32,.19,.12,2.1);
          sweep(.092,172,510,.31,.16,.03);block(.18,734,.1);break;
        case 'hint':
          bell(0,1290,.08);sweep(.04,505,1420,.19,.07);break;
        case 'tile':
          if(t-lastTile<.045)return;
          lastTile=t;block(0,540+Math.random()*110,.094);break;
        case 'send':
          block(0,447,.08);block(.041,880,.084);break;
        case 'tick':
          block(0,768,.105);break;
        case 'softTick': hand(0,830,.027);break;
        case 'softTock': hand(0,650,.026);break;
        case 'hurry':
          hand(0,1020,.059);hand(.32,782,.049);break;
        case 'last':
          hand(0,1090,.075);hand(.21,1090,.063);hand(.42,1090,.054);break;
        case 'pulse':
          sweep(0,122,56,.21,.062,.015);break;
        case 'finale':
          air(0,200,4200,.48,.17,.22,1.15);
          sweep(.32,198,49,.62,.22,.025);block(.36,531,.083);break;
        case 'drum':
          air(0,1380,270,.14,.21,.004,.8);
          sweep(0,205,64,.44,.27,.005);sweep(0,285,122,.35,.095,.005);break;
        case 'unveil':
          air(0,820,5700,.42,.18,.18,.8);bell(.12,944,.12);
          sweep(0,125,62,.42,.18,.01);break;
        case 'reveal':
          air(0,950,3200,.24,.14,.08);bell(.1,673,.11);break;
        case 'point':
          bell(0,935,.065);break;
        case 'yes':
          air(0,1350,5000,.24,.12,.08);
          bell(.02,793,.123);bell(.127,1192,.13);break;
        case 'no':
          sweep(0,340,185,.24,.078);block(.13,279,.043);break;
        case 'win':
          air(0,250,4600,.46,.17,.18,2);
          bell(.11,707,.14);bell(.22,1060,.125);
          for(let i=0;i<12;i++){
            const start=.23+i*.058+Math.random()*.06;
            sweep(start,1270+Math.random()*1020,2200+Math.random()*780,.27,.034,.01);
          }
          break;
        default:sweep(0,359,755,.115,.1);
      }
    } catch { /* Spelet fungerar även om webbläsaren blockerar ljud. */ }
  }
  return {sound,mute,stopClock};
})();
function fx(type='pop'){SoundFX.sound(type);}
