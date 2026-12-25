'use strict';
// The signs the whole interface is made of, as SVG in text. They keep to what road signs mean: round and blue says do this, yellow with a red edge says look out, white holds facts and lists,
// and the arrow shaped sign (.pil in style.css) is always the way forward. The pictures on them (#i-...) are in index.html.
const signIcon=(id,x='')=>'<svg viewBox="0 0 100 100" '+x+'><use href="#i-'+id+'"/></svg>';
// A round sign. rim: how much of the white edge is left (the edge is the poop gauge). text: a word at the bottom. over: a red stroke across it, "no more of this".
function roundSign(id,{rim=1,text='',over=false,size=66,y=0,w=5.2}={}){
 const r=47-w/2,c=tau*r,ink='#f7f7f2';
 return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#15458c"/>'+(rim<1?'<circle cx="50" cy="50" r="'+r+'" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="'+w+'"/>':'')+
  '<circle class="rim" cx="50" cy="50" r="'+r+'" fill="none" stroke="'+ink+'" stroke-width="'+w+'" stroke-dasharray="'+c*rim+' '+c+'" transform="rotate(-90 50 50)"/>'+
  '<svg x="'+(50-size/2)+'" y="'+(50-size/2+y)+'" width="'+size+'" height="'+size+'" viewBox="0 0 100 100" color="'+ink+'"><use href="#i-'+id+'"/></svg>'+
  (text?'<text x="50" y="77" text-anchor="middle" font-family="Skylt" font-weight="720" font-size="15.5" fill="'+ink+'">'+text+'</text>':'')+
  (over?'<path d="M20.5 79.5 79.5 20.5" stroke="'+ink+'" stroke-width="13"/><path d="M18 82 82 18" stroke="#c9202b" stroke-width="8.5"/>':'')+'</svg>';
}
// A mission is a bus line: n stretches, filled up to p (0..1). white: on a white sign. bus: how large the pigeon is that shows where it has come to (0: none).
function stopLine(w,n,p,{white=false,r=6,h=2*r+4,bus=0}={}){
 const ink=white?'#15458c':'#f7f7f2',back=white?'#f7f7f2':'#15458c',a=r+1,L=w-2*a,y=h/2;
 let s='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><path d="M'+a+' '+y+'H'+(a+L)+'" stroke="'+ink+'" stroke-width="2.5" stroke-opacity=".5"/><path d="M'+a+' '+y+'H'+(a+L*p)+'" stroke="'+ink+'" stroke-width="'+r*.95+'"/>';
 for(let i=0;i<=n;i++){
  const x=a+L*i/n;if(bus&&Math.abs(x-a-L*p)<bus*.62+r)continue;
  s+=i/n<=p+1e-6?'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+ink+'"/>'+(i===n&&p>=1?'<path d="M'+(x-r*.42)+' '+y+'l'+r*.32+' '+r*.34+' '+r*.58+'-'+r*.66+'" fill="none" stroke="'+back+'" stroke-width="'+r*.26+'"/>':''):
   '<circle cx="'+x+'" cy="'+y+'" r="'+(r-1.25)+'" fill="'+back+'" stroke="'+ink+'" stroke-width="2.5"/>';
 }
 if(bus){const x=a+L*p;s+='<svg x="'+(x-bus/2)+'" y="'+(y-bus/2)+'" width="'+bus+'" height="'+bus+'" viewBox="0 0 100 100"><circle cx="50" cy="50" r="56" fill="'+back+'"/><circle cx="50" cy="50" r="50" fill="#15458c"/><svg x="12" y="12" width="76" height="76" viewBox="0 0 100 100" color="#f7f7f2"><use href="#i-duvan"/></svg></svg>';}
 return s+'</svg>';
}
// A star, filled from the left as far as k (0..1).
let starCount=0;
function starSign(k,ink='#14171b'){
 const id='star'+starCount++;
 return '<svg viewBox="0 0 100 96">'+(k>=1?'<use href="#i-stj" width="100" height="96" color="'+ink+'"/>':
  '<path d="M50 6.5 61.5 34.6 91.5 37.3 68.8 57 75.7 86.5 50 71 24.3 86.5 31.2 57 8.5 37.3 38.5 34.6Z" fill="none" stroke="'+ink+'" stroke-opacity=".62" stroke-width="7"/>'+
  (k>0?'<clipPath id="'+id+'"><rect width="'+100*k+'" height="96"/></clipPath><use href="#i-stj" width="100" height="96" color="'+ink+'" clip-path="url(#'+id+')"/>':''))+'</svg>';
}
// A clock that runs out: p (1..0) of the time is left.
function clockSign(p){const c=tau*44;return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="#f7f7f2" stroke-opacity=".32" stroke-width="11"/><circle cx="50" cy="50" r="44" fill="none" stroke="#f7f7f2" stroke-width="11" stroke-dasharray="'+c*p+' '+c+'" transform="rotate(-90 50 50)"/><path d="M50 50V25" stroke="#f7f7f2" stroke-width="11" stroke-linecap="round" transform="rotate('+360*p+' 50 50)"/></svg>';}
// The warning triangle: yellow with a red edge, and in black what to look out for.
const triSign=(id,size=46)=>'<svg viewBox="0 0 100 92"><path d="M50 7 95 85H5Z" fill="#ffce1f" stroke="#c9202b" stroke-width="10" stroke-linejoin="round"/><svg x="'+(50-size/2)+'" y="'+(58-size/2)+'" width="'+size+'" height="'+size+'" viewBox="0 0 100 100" color="#14171b"><use href="#i-'+id+'"/></svg></svg>';
// A box on a form, crossed or not.
const tickBox=on=>'<svg viewBox="0 0 18 18"><path d="M1 1H17V17H1Z" fill="none" stroke="#14171b" stroke-width="1.8"/>'+(on?'<path d="M4.2 4.2 13.8 13.8M13.8 4.2 4.2 13.8" stroke="#14171b" stroke-width="2.6"/>':'')+'</svg>';
// stopLine made of boxes (.linje in style.css): as wide as the place it stands in, whatever that is. White signs only.
const busLine=(n,p,bus)=>'<div class="linje"><u style="width:'+100*p+'%"></u>'+Array.from({length:n+1},(_,i)=>bus&&Math.abs(i/n-p)<.055?'':'<i class="'+(i/n<=p+1e-6?'on':'')+'" style="left:'+100*i/n+'%"></i>').join('')+
 (bus?'<span style="left:'+100*p+'%">'+roundSign('duvan',{size:76,w:0})+'</span>':'')+'</div>';
// ---- The pigeon has been there. A splat: a blob with arms, drops thrown out, a dark middle, and a drip that runs down from it (drip: how far, in hundredths of its size). n: which one of all there are.
function splatSign(n,drip=50,x=''){
 const r=k=>hash(n,k,3),f=v=>v.toFixed(1),dirt=['#8f8a5e','#6f7352','#a39a6a'][n%3];let arms='',drops='';
 for(let i=0;i<9;i++){const a=(i+.75*r(i))*tau/9,q=19+17*r(i+10),w=8+9*r(i+20);arms+='M0 0L'+f(q*Math.cos(a))+' '+f(q*Math.sin(a)*.94);
  if(r(i+30)>.35){const d=q+w*.5+4+13*r(i+40);drops+='<circle cx="'+f(d*Math.cos(a))+'" cy="'+f(d*Math.sin(a))+'" r="'+f(1.3+2.6*r(i+50))+'"/>';}
  arms+='~'+f(w)+'~';}
 const lines=arms.split('~').reduce((s,q,i,all)=>i%2?s:q?s+'<path d="'+q+'" stroke-width="'+all[i+1]+'"/>':s,''),px=f(-7+14*r(60)),run='<path class="rinn" pathLength="100" fill="none" stroke-width="'+f(6+3*r(61))+'" d="M'+px+' 6V'+f(18+drip)+'"/>',
  body=c=>'<g fill="'+c+'" stroke="'+c+'" stroke-linecap="round"><circle r="19" stroke="none"/>'+lines+run+'<g stroke="none">'+drops+'</g></g>';
 return '<svg viewBox="-50 -50 100 100" '+x+'><g transform="translate(1.6 2.6)" opacity=".34">'+body('#0b1530')+'</g>'+body('#fbfaf3')+
  '<path d="M-13 12C-4 19 9 18 15 8 13 19-4 25-13 12Z" fill="#c9c8b6" opacity=".8"/><g fill="'+dirt+'"><path d="M-9-4C-7-11 4-12 8-6 12 0 5 7-1 6-7 6-11 2-9-4Z" opacity=".72"/><circle cx="'+f(-13+5*r(70))+'" cy="'+f(5+4*r(71))+'" r="2"/><circle cx="'+f(9+5*r(72))+'" cy="'+f(4*r(73))+'" r="1.6"/></g></svg>';
}
// The signs get dirtier for every level: none at first, then one place more each time. Where: the sign, how far across and down it, how large in the units of the drawing, how far it drips. Beside the letters, never on them.
const soiled=[['.gata',.915,.3,52,60],['.nr',.16,.93,40,0],['#nav',.955,.2,40,70],['.gata',.6,.02,40,14],['.info',.5,.2,30,10],['.gata',.99,.86,46,0],['#nav',.49,.97,44,0],['.nr',.93,.06,38,30],['.gata',.02,.98,44,0]];
function soil(level){
 document.querySelectorAll('.kladd').forEach(k=>k.querySelectorAll('.gammal').forEach(q=>q.remove()));
 for(const [i,[sign,x,y,d,drip]] of soiled.slice(0,level).entries())document.querySelector(sign+' .kladd')?.insertAdjacentHTML?.('beforeend',splatSign(i+3,drip,'class="gammal" style="left:'+100*x+'%;top:'+100*y+'%;--d:calc('+d+'*var(--u))"'));
 document.querySelector('.nr').classList.toggle('los',level>1);
}
