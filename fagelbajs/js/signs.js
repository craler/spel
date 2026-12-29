'use strict';
// The signs the whole interface is made of, as SVG in text. They keep to what road signs mean: round and blue says do this, yellow with a red edge says look out, white holds facts and lists,
// green is the way forward (the arrow shaped sign, .pil in style.css, and the missions), orange is here for a while only, and brown is worth a visit. The pictures on them (#i-...) are in index.html.
const signIcon=(id,x='')=>'<svg viewBox="0 0 100 100" '+x+'><use href="#i-'+id+'"/></svg>';
// A round sign. rim: how much of the white edge is left (the edge is the poop gauge). text: a word at the bottom. over: a red stroke across it, "no more of this". field: its colour.
function roundSign(id,{rim=1,text='',over=false,size=66,y=0,w=5.2,field='#15458c'}={}){
 const r=47-w/2,c=tau*r,ink='#f7f7f2';
 return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="'+field+'"/>'+(rim<1?'<circle cx="50" cy="50" r="'+r+'" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="'+w+'"/>':'')+
  '<circle class="rim" cx="50" cy="50" r="'+r+'" fill="none" stroke="'+ink+'" stroke-width="'+w+'" stroke-dasharray="'+c*rim+' '+c+'" transform="rotate(-90 50 50)"/>'+
  '<svg x="'+(50-size/2)+'" y="'+(50-size/2+y)+'" width="'+size+'" height="'+size+'" viewBox="0 0 100 100" color="'+ink+'"><use href="#i-'+id+'"/></svg>'+
  (text?'<text x="50" y="77" text-anchor="middle" font-family="Skylt" font-weight="720" font-size="15.5" fill="'+ink+'">'+text+'</text>':'')+
  (over?'<path d="M20.5 79.5 79.5 20.5" stroke="'+ink+'" stroke-width="13"/><path d="M18 82 82 18" stroke="#c9202b" stroke-width="8.5"/>':'')+'</svg>';
}
// A mission is a bus line: n stretches, filled up to p (0..1). white: on a white sign. bus: how large the pigeon is that shows where it has come to (0: none).
function stopLine(w,n,p,{white=false,r=6,h=2*r+4,bus=0}={}){
 const ink=white?'#006a45':'#f7f7f2',back=white?'#f7f7f2':'#006a45',a=r+1,L=w-2*a,y=h/2;
 let s='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><path d="M'+a+' '+y+'H'+(a+L)+'" stroke="'+ink+'" stroke-width="2.5" stroke-opacity=".5"/><path d="M'+a+' '+y+'H'+(a+L*p)+'" stroke="'+ink+'" stroke-width="'+r*.95+'"/>';
 for(let i=0;i<=n;i++){
  const x=a+L*i/n;if(bus&&Math.abs(x-a-L*p)<bus*.62+r)continue;
  s+=i/n<=p+1e-6?'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+ink+'"/>'+(i===n&&p>=1?'<path d="M'+(x-r*.42)+' '+y+'l'+r*.32+' '+r*.34+' '+r*.58+'-'+r*.66+'" fill="none" stroke="'+back+'" stroke-width="'+r*.26+'"/>':''):
   '<circle cx="'+x+'" cy="'+y+'" r="'+(r-1.25)+'" fill="'+back+'" stroke="'+ink+'" stroke-width="2.5"/>';
 }
 if(bus){const x=a+L*p;s+='<svg x="'+(x-bus/2)+'" y="'+(y-bus/2)+'" width="'+bus+'" height="'+bus+'" viewBox="0 0 100 100"><circle cx="50" cy="50" r="56" fill="'+back+'"/><circle cx="50" cy="50" r="50" fill="#006a45"/><svg x="12" y="12" width="76" height="76" viewBox="0 0 100 100" color="#f7f7f2"><use href="#i-duvan"/></svg></svg>';}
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
function clockSign(p){const c=tau*44;return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-opacity=".32" stroke-width="11"/><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="11" stroke-dasharray="'+c*p+' '+c+'" transform="rotate(-90 50 50)"/><path d="M50 50V25" stroke="currentColor" stroke-width="11" stroke-linecap="round" transform="rotate('+360*p+' 50 50)"/></svg>';}
// The warning triangle: yellow with a red edge, and in black what to look out for.
const triSign=(id,size=46)=>'<svg viewBox="0 0 100 92"><path d="M50 7 95 85H5Z" fill="#ffce1f" stroke="#c9202b" stroke-width="10" stroke-linejoin="round"/><svg x="'+(50-size/2)+'" y="'+(58-size/2)+'" width="'+size+'" height="'+size+'" viewBox="0 0 100 100" color="#14171b"><use href="#i-'+id+'"/></svg></svg>';
// What a target is worth, as the round sign that sits over it in the air.
const numberSign=n=>'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#15458c"/><circle cx="50" cy="50" r="43.5" fill="none" stroke="#f7f7f2" stroke-width="7"/><text x="50" y="67" text-anchor="middle" font-family="Skylt" font-weight="740" font-size="48" letter-spacing="-1" fill="#f7f7f2">'+n+'</text></svg>';
// A box on a form, crossed or not.
const tickBox=on=>'<svg viewBox="0 0 18 18"><path d="M1 1H17V17H1Z" fill="none" stroke="#14171b" stroke-width="1.8"/>'+(on?'<path d="M4.2 4.2 13.8 13.8M13.8 4.2 4.2 13.8" stroke="#14171b" stroke-width="2.6"/>':'')+'</svg>';
// stopLine made of boxes (.linje in style.css): as wide as the place it stands in, whatever that is. White signs only.
const busLine=(n,p,bus)=>'<div class="linje"><u style="width:'+100*p+'%"></u>'+Array.from({length:n+1},(_,i)=>bus&&Math.abs(i/n-p)<.055?'':'<i class="'+(i/n<=p+1e-6?'on':'')+'" style="left:'+100*i/n+'%"></i>').join('')+
 (bus?'<span style="left:'+100*p+'%">'+roundSign('duvan',{size:76,w:0,field:'#006a45'})+'</span>':'')+'</div>';
// ---- The pigeon has been there. A splat: a lumpy white blot that was thrown one way, so that most of its fingers and drops point there, something darker near one edge of it,
// and two or three drips that run down from it, each with a bead at the end (drip: how far the longest goes, in hundredths of its size). n: which one of all there are.
function splatSign(n,drip=50,x=''){
 const r=k=>hash(n,k,3),f=v=>v.toFixed(1),way=r(1)*tau,ball=(x,y,q,s=1)=>'<ellipse cx="'+f(x)+'" cy="'+f(y)+'" rx="'+f(q)+'" ry="'+f(q*s)+'"/>';let shape=ball(0,0,15+3*r(90),.86);
 for(let i=0;i<6;i++){const a=way+i*tau/6+r(i+2),d=8+7*r(i+8)+(i?0:4);shape+=ball(d*Math.cos(a),.85*d*Math.sin(a),6+6*r(i+14),.9);}
 for(let i=0;i<6;i++){
  const a=way+(i<4?1.15:3)*(2*r(i+20)-1),long=(i<4?24:16)+19*r(i+26)**1.5,w=2.6+3.6*r(i+32),q=w*(.8+.5*r(i+38)),neck=w*.38,m=f(long*.66);
  shape+='<g transform="rotate('+f(a*360/tau)+')"><path d="M6-'+f(w*1.6)+'Q'+m+'-'+f(neck)+' '+f(long)+'-'+f(neck*1.2)+'V'+f(neck*1.2)+'Q'+m+' '+f(neck)+' 6 '+f(w*1.6)+'Z"/>'+ball(long,0,q*1.35,.74)+(r(i+44)>.3?ball(long+q+4+11*r(i+50),6*r(i+56)-3,1+2.3*r(i+62)**2,.75):'')+'</g>';
 }
 if(drip)for(let i=0;i<3;i++){
  const px=f((i?i===1?-9:10:1)+7*r(i+68)-3.5),w=(i?2.6:4.2)+2.2*r(i+72),far=drip*(i?.18+.42*r(i+76):1),end=f(9+far);
  shape+='<path class="rinn" pathLength="100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="'+f(w)+'" d="M'+px+' 2V'+end+'"/><circle class="droppe" style="--fall:'+f(-far)+'px" cx="'+px+'" cy="'+end+'" r="'+f(w*.74)+'"/>';
 }
 const coat=(c,dx,dy,o=1)=>'<g fill="currentColor" color="'+c+'" opacity="'+o+'" transform="translate('+dx+' '+dy+')">'+shape+'</g>',e=way+2+2*r(80);
 return '<svg viewBox="-50 -50 100 100" '+x+'>'+coat('#0b1530',1.5,2.8,.38)+coat('#cdccb9',.6,1.2)+coat('#fdfcf7',-.3,-.4)+
  '<g transform="translate('+f(8*Math.cos(e))+' '+f(6*Math.sin(e))+') rotate('+f(40+90*r(84))+')" fill="none" stroke="#63664b" stroke-linecap="round"><path stroke-width="5" opacity=".3" d="M-9 3C-7-3-3-2 0 0 3 2 7 2 9-3"/><path stroke-width="2.6" opacity=".62" d="M-7 2C-5-2-2-1 1 1"/></g></svg>';
}
// The signs get dirtier for every level: none at first, then one place more each time. Where: the sign, how far across and down it, how large in the units of the drawing, how far it drips. Beside the letters, never on them.
const soiled={pc:[['.gata',.925,.3,50,64],['.nr',.15,.94,38,0],['#nav',.95,.2,42,66],['.gata',.6,.02,38,12],['.info',.5,.25,30,12],['.gata',.985,.93,46,0],['#nav',.49,.98,44,0],['.nr',.95,.06,36,24],['.gata',.02,.99,44,0]],
 wide:[['.gata',.965,.1,30,34],['.nr',.12,.95,26,0],['#nav',.95,.16,30,60],['.gata',.55,.01,24,0],['.info',.5,.2,20,0],['.gata',.02,.99,26,0],['#nav',.49,.98,32,0]],tall:[['.gata',.955,.1,36,30],['.nr',.12,.95,32,0],['#nav',.95,.16,32,60],['.gata',.6,.02,30,8],['.info',.5,.2,24,0],['.gata',.02,.99,34,0],['#nav',.49,.98,36,0]]};
function soilSigns(level){
 for(const q of document.querySelectorAll('.kladd .gammal'))q.remove();
 for(const [i,[sign,x,y,d,drip]] of (soiled[document.documentElement.className]||soiled.pc).slice(0,level).entries())document.querySelector(sign+' .kladd')?.insertAdjacentHTML?.('beforeend',splatSign(i+3,drip,'class="gammal" style="left:'+100*x+'%;top:'+100*y+'%;--d:calc('+d+'*var(--u))"'));
 document.querySelector('.nr').classList.toggle('los',level>1);
 if(state!=='menu')for(const q of document.querySelectorAll('.gata .ny'))q.remove(); // what was thrown at the sign before the flight has been washed off: in the pause it is read
}
