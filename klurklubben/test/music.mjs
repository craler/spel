// Kör med Node 22+. Simulera ljudhändelser utan ljudkort eller nätverk.
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const src=read('tv/music.js');
const html=read('tv.html');
assert.ok(html.indexOf('tv/music.js?')>0&&html.indexOf('tv/music.js?')<html.indexOf('tv/game.js?'));
assert.ok(!read('index.html').includes('tv/music.js'));
const mem=new Map();
const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
const playlist=[];
let now=0,timer;
class Node {
  events={};
  style={setProperty(){}};
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,f){this.events[k]=f;}
  click(){if(!this.disabled)this.events.click();}
}
function setup(muted=false){
  const nodes=new Map();
  const el=k=>{if(!nodes.has(k))nodes.set(k,new Node());return nodes.get(k);};
  el('#tv-music').querySelector=el;
  const data={sound:!muted}, audio=[];
  class Player {
    constructor(){audio.push(this);this.paused=true;}
    set src(v){this.url=v;playlist.push(v);}
    getAttribute(){return this.url;}
    removeAttribute(){delete this.url;}
    load(){}
    play(){
      if(this.blocked)return Promise.reject({name:'NotAllowedError'});
      this.paused=false;
      this.onplaying?.();
      return Promise.resolve();
    }
    pause(){this.paused=true;}
  }
  const state={data,window:{Audio:Player},ico:n=>n,key:'test',localStorage:storage,$:el,
    mix:xs=>xs.sort(()=>Math.random()-.5),Date:{now:()=>now},setInterval:f=>(timer=f),clearInterval:()=>{timer=null;}};
  const m=vm.runInNewContext(src+'\nLobbyMusic',state);
  const mute=()=>{data.sound=!data.sound;m.sync();};
  el('#sound').events.click=mute;
  return {m,el,mute,audio,volume:v=>{el('input').value=v;el('input').events.input();}};
}
let p=setup();
assert.equal(p.audio.length,0);
p.m.enter();
const a=p.audio[0];
assert.ok(!a.paused);
assert.equal(a.volume,.35);
for(let i=1;i<30;i++){
  if(i%2)a.onended();else p.el('.music-next').click();
}
for(let i=0;i<30;i+=5){
  assert.equal(new Set(playlist.slice(i,i+5)).size,5);
  if(i)assert.notEqual(playlist[i],playlist[i-1]);
}
for(const path of new Set(playlist)) {
  assert.match(path,/^tv\/music\/[a-z-]+\.mp3$/);
  assert.ok(statSync(new URL('../'+path,import.meta.url)).size>1000000);
}
const current=a.url;
p.volume(17);assert.equal(a.volume,.17);
p.m.enter();assert.equal(a.url,current);
p.mute();assert.ok(a.paused);
p.mute();assert.ok(!a.paused);
p.volume(0);assert.ok(a.paused);
p.volume(42);assert.equal(a.volume,.42);
p.el('.music-toggle').click();assert.ok(a.paused);
p.el('.music-toggle').click();assert.ok(!a.paused);
assert.equal(a.url,current);
const stale=a.onended;
p.m.leave(true);now+=220;timer();assert.ok(a.volume>0 && a.volume<.3);
now+=300;timer();stale();assert.ok(a.paused && !a.url);
p=setup(true);
p.m.enter();assert.equal(p.audio.length,0);
p.mute();assert.equal(p.audio[0].volume,.42);
assert.notEqual(p.audio[0].url,current);
const b=p.audio[0];
b.blocked=true;p.mute();p.mute();
await Promise.resolve();
assert.equal(p.el('.music-toggle').title,'Spela musik');
b.blocked=false;p.el('.music-toggle').click();assert.ok(!b.paused);
const bad=b.url;
b.onerror({name:'NetworkError'});assert.notEqual(b.url,bad);
p.m.leave();assert.ok(b.paused && !b.url);
console.log('OK • fem låtar, automatisk växling, nästa, paus, sparad volym, ljud av och på, övertoning och återstart.');
