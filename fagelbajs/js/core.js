'use strict';
// Shared helpers and game state. The scripts are plain (non-module) files that share one global scope.
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, tau=2*Math.PI;
function hash(i,j,k){const n=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return n-Math.floor(n);}
function wrap(n,length){return ((n%length)+length)%length;}
const stickInput={x:0,y:0,on:false};
let padOn=false,rumble=()=>{}; // a game controller is what the player uses right now, and how it shakes: pad.js
const keys=new Set(), gravity=16, tile=42;
const colors=['#c8443a','#2f6f9f','#e0b23a','#3d8f6f','#8a5ca8','#e8e4da','#30343c','#d97b3a'];
const save={
 text(key,fallback=''){try{return localStorage.getItem('fagelbajs.'+key)??fallback;}catch{return fallback;}},
 num(key,min=0,max=1e9){const n=+save.text(key,'0');return Number.isFinite(n)?clamp(Math.floor(n),min,max):min;},
 json(key,fallback){try{const v=JSON.parse(save.text(key,'null'));return v!==null&&typeof v==='object'&&Array.isArray(v)===Array.isArray(fallback)?v:fallback;}catch{return fallback;}},
 put(key,value){try{localStorage.setItem('fagelbajs.'+key,typeof value==='string'?value:JSON.stringify(value));}catch{}},
};
let state='menu', bird, elapsed=0, hits=0, drops=[], stains=[], scored=new Set(), cooldown=0, messageTime=0;
let camView=0, muted=false, sound, people=[], camera={}, wingPhase=0, width,height,scale;
let reversePitch=false, rig=null, crash=null, slowmo=0, shake=0;
// Graphics: 'auto' decides by itself; 'ultra' (Ultra) is Snygg with its picture developed afterwards, for good computers (see post.js);
// 'high' (Snygg) always looks its best; 'fast' (Snabb) and 'fastest' (Snabbast) are for weak computers, phones and Chromebooks.
// gfx is the level in use right now: 0 Snygg, 1 Snabb, 2 Snabbast, and fast/fastest are shorthands for it. ultra is on top of level 0.
// Edge smoothing can only be chosen when the page loads (Ultra has its own, and does without the one of the page).
let quality='auto',autoLevel=0,autoUltra=false;
try{quality=localStorage.getItem('fagelbajs.quality')||(localStorage.getItem('fagelbajs.low')==='yes'?'fast':'auto');
 autoLevel=clamp(Math.round(+localStorage.getItem('fagelbajs.autoLevel'))||(localStorage.getItem('fagelbajs.autoFast')==='yes'?1:0),0,2);autoUltra=localStorage.getItem('fagelbajs.autoUltra')==='yes';}catch{}
// The level a setting stands for: -1 is Ultra.
const levelOf=q=>q==='ultra'?-1:q==='high'?0:q==='fast'?1:q==='fastest'?2:autoUltra&&!autoLevel?-1:autoLevel;
let gfx=Math.max(0,levelOf(quality)),ultra=levelOf(quality)<0,fast=gfx>=1,fastest=gfx>=2;
const smoothEdges=gfx===0&&quality!=='ultra';
// The test copy of the game (raw.githack.com, or run locally) shows things that are not live yet, keeps its high scores
// to itself and has a few testing tools. The live game is the same code on any other address.
const testSite=/githack|localhost|127\.0\.0\.1/.test(location.host);
try { reversePitch=localStorage.getItem('fagelbajs.upClimbs')==='yes'; } catch {}
