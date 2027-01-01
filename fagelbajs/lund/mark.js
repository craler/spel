'use strict';
// The ground of Lund. The streets, lawns and squares of the real map are drawn once, flat, into three pictures, and the shader below lays asphalt, setts and grass where they say.
// This file comes after shaders.js and before gl.js, which compiles what stands in GROUND_FS.
//  map:  how much of each spot is street (red), green (green) or gravel (blue); black is paved. The edge between two of them is where the share is a half.
//  kind: the share of setts, or where there is a street, whether it is cobbled (red), the share of asphalt (green); ballast a half and water 1 (blue); what is left is slabs.
//  turn: which way the paving lies there (a half turn is 255).
const groundArea=[LUND.area[0],LUND.area[1],LUND.area[2]-LUND.area[0],LUND.area[3]-LUND.area[1]];
const groundPaint=(()=>{
 const [X,Z,W,H]=groundArea,sheet=k=>{const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d',{alpha:false});g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.setTransform(c.width/W,0,0,c.height/H,-X*c.width/W,-Z*c.height/H);g.lineJoin='round';g.lineCap='round';return g;};
 const trace=(g,p,shut)=>{g.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);if(shut)g.closePath();};
 const area=(g,o,c)=>{g.beginPath();for(const p of o.rings)trace(g,p,true);g.fillStyle=c;g.fill('evenodd');},line=(g,p,w,c,cap='round')=>{g.beginPath();trace(g,p);g.lineCap=cap;g.lineWidth=w;g.strokeStyle=c;g.stroke();};
 const longest=p=>{let l=0,a=0;for(let k=2;k<p.length;k+=2){const x=p[k]-p[k-2],z=p[k+1]-p[k-1],q=Math.hypot(x,z);if(q>l){l=q;a=Math.atan2(z,x);}}return a;},turned=a=>'rgb('+Math.round(wrap(a,Math.PI)/Math.PI*255)+',0,0)';
 const lay=(g,p,w)=>{for(let k=2;k<p.length;k+=2)line(g,p.subarray(k-2,k+2),w,turned(Math.atan2(p[k+1]-p[k-1],p[k]-p[k-2])),'round');};
 // Where a kerb is full of parked cars the street is wider by a row of them. side: 1 to the right of the way it is drawn, -1 to the left.
 const aside=(p,d)=>{const q=new Float32Array(p.length);for(let k=0;k<p.length;k+=2){const a=Math.max(0,k-2),b=Math.min(p.length-2,k+2),x=p[b]-p[a],z=p[b+1]-p[a+1],l=Math.hypot(x,z)||1;q[k]=p[k]+z/l*d;q[k+1]=p[k+1]-x/l*d;}return q;};
 const bays=s=>[s.park&1&&aside(s.line,s.w/2),s.park&2&&aside(s.line,-s.w/2)].filter(Boolean);
 // Each spot is blended with those next to it: then the edges that the shader finds in between run straight, without steps.
 function soften(g){
  const c=g.canvas,t=document.createElement('canvas'),q=t.getContext('2d',{alpha:false});t.width=c.width;t.height=c.height;g.setTransform(1,0,0,1,0,0);
  for(const [x,y] of [[1,0],[0,1]]){q.drawImage(c,0,0);g.globalAlpha=1/3;g.drawImage(t,x,y);g.globalAlpha=1/4;g.drawImage(t,-x,-y);g.globalAlpha=1;}t.width=t.height=1;
 }
 // A spot on the border between two directions gets one of its own, and then the bands of stones break there. It takes the direction that most of those round it have.
 function settle(g){
  const c=g.canvas,w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data;let a=new Uint8Array(w*h);for(let k=0;k<a.length;k++)a[k]=d[k*4];
  const near=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
  for(let n=0;n<3;n++){const b=a.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const k=y*w+x,v=a[k];let same=0;for(const q of near)if(a[k+q]===v)same++;if(same>3)continue;
   let best=v,most=same;for(const q of near){const u=a[k+q];if(u===best)continue;let m=0;for(const o of near)if(a[k+o]===u)m++;if(m>most){most=m;best=u;}}b[k]=best;}a=b;}
  for(let k=0;k<a.length;k++)d[k*4]=a[k];g.putImageData(im,0,0);
 }
 function draw(k){
  const A=sheet(k),B=sheet(k/2),C=sheet(k/3),L=LUND,asphalt='#0f0',setts='#f00',slabs='#000';B.fillStyle=asphalt;B.fillRect(X,Z,W,H);
  C.fillStyle=turned(.2);C.fillRect(X,Z,W,H);
  for(const o of L.yards)area(C,o,turned(longest(o.rings[0])));
  for(const o of L.green)area(A,o,'#0f0');
  for(const o of L.yards)area(A,o,'#000');
  for(const o of L.squares)for(const p of o.rings){const q=[...p,p[0],p[1]];line(A,q,7,'#000');line(B,q,9,setts);line(C,q,9,turned(longest(o.rings[0])));} // (a square reaches as far as the pavement round it)
  for(const r of L.rails)if(!r.tram){line(A,r.line,8,'#000','butt');line(B,r.line,15,'#008','butt');} // (the whole yard between the tracks is crushed stone)
  for(const s of L.streets){const w=s.w+(s.kind===4?1:4.4);line(A,s.line,w,'#000','butt');line(B,s.line,w+1,slabs,'butt');lay(C,s.line,w+4);for(const p of bays(s)){line(A,p,8,'#000','butt');line(B,p,9,slabs,'butt');lay(C,p,11);}} // the pavements
  for(const s of L.lanes){line(A,s.line,s.w,'#000');line(B,s.line,s.w+.6,s.kind===3?setts:asphalt);lay(C,s.line,s.w+2);}
  // The ways where one walks are paved like the squares, and where many of them meet they are paved in one go: a short one lies the way the longest one near it does.
  const walks=L.paths.filter(p=>p.kind===2).map(p=>{let l=0;for(let k=2;k<p.line.length;k+=2)l+=Math.hypot(p.line[k]-p.line[k-2],p.line[k+1]-p.line[k-1]);const m=(p.line.length>>2)*2;return {p,l,x:p.line[m],z:p.line[m+1]};}).sort((a,b)=>b.l-a.l),lies=new Map();
  for(const w of walks){const lead=walks.find(q=>q.way!==undefined&&Math.hypot(q.x-w.x,q.z-w.z)<75);w.way=lead?lead.way:longest(w.p.line);lies.set(w.p,w.way);}
  for(const p of L.paths){if(p.kind===3)continue;const w=p.kind===2?Math.max(p.w,6):p.w;line(A,p.line,w,p.kind===1?'#00f':'#000');if(p.kind!==1)line(B,p.line,w+.6,p.kind===2?setts:p.kind===5?asphalt:slabs);if(lies.has(p))line(C,p.line,w+1.5,turned(lies.get(p)));else lay(C,p.line,w+1.5);}
  for(const o of L.squares){area(A,o,'#000');area(B,o,setts);area(C,o,turned(longest(o.rings[0])));} // (after the paths, so that a square is laid in one piece)
  for(const r of L.rails)if(!r.tram){line(A,r.line,3.6,'#000','butt');line(B,r.line,4.6,'#008','butt');}
  for(const o of L.ponds){area(A,o,'#000');area(B,o,'#00f');}
  for(const s of L.streets){line(A,s.line,s.w,'#f00');line(B,s.line,s.w+1.5,s.stone?'#f00':'#000');for(const p of bays(s)){line(A,p,4.2,'#f00','butt');if(s.stone)line(B,p,5,'#f00','butt');}}
  soften(A);soften(B);settle(C);return [A.canvas,B.canvas,C.canvas];
 }
 // On the graphics card: the first two are blended from spot to spot, the third is not (halfway between two directions lies nothing).
 const made=[];let tint=null;
 function bind(prog){
  const n=gfx?1:0,u=prog.u;let q=made[n];
  if(!q){q=made[n]=draw(gfx?1.1:1.6).map((c,i)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+10+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c);if(i<2)gl.generateMipmap(gl.TEXTURE_2D);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,i<2?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST],[gl.TEXTURE_MAG_FILTER,i<2?gl.LINEAR:gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);c.width=c.height=1;return t;});}
  if(!tint){ // how the lawns and the asphalt differ from place to place, from the air photo: half grey until it has come
   tint=gl.createTexture();gl.activeTexture(gl.TEXTURE0+13);gl.bindTexture(gl.TEXTURE_2D,tint);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
   const im=new Image();im.onload=()=>{gl.activeTexture(gl.TEXTURE0+13);gl.bindTexture(gl.TEXTURE_2D,tint);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);};im.src='lund/ton.jpg';}
  [...q,tint].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+10+i);gl.bindTexture(gl.TEXTURE_2D,t);});gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(u.uMap,10);gl.uniform1i(u.uKind,11);gl.uniform1i(u.uTurn,12);gl.uniform1i(u.uTon,13);
 }
 return {bind,draw,aside};
})();
GROUND_FS=GROUND_FS.slice(0,GROUND_FS.indexOf('void main(){'))+`uniform sampler2D uMap,uKind,uTurn,uTon;
void main(){
 vec2 p=vW.xz,fw=max(fwidth(p),1e-4),tilt=vec2(0.);float px=max(fw.x,fw.y),gloss=0.,joint=0.,hard=1.,hollow=0.;
 vec2 uv=(p-vec2(${groundArea[0].toFixed(1)},${groundArea[1].toFixed(1)}))/vec2(${groundArea[2].toFixed(1)},${groundArea[3].toFixed(1)});
 vec3 map=texture(uMap,uv).rgb,kind=texture(uKind,uv).rgb,ton=texture(uTon,vec2((p.x+700.)/1418.24,(1100.-p.y)/1848.32)).rgb*2.;
 bool here=all(lessThan(abs(uv-.5),vec2(.5)));if(!here){map=vec3(0.,1.,0.);kind=vec3(0.);ton=vec3(1.);}
 float way=texture(uTurn,uv).r*3.1416,cs=cos(way),sn=sin(way);vec2 r=vec2(p.x*cs+p.y*sn,p.y*cs-p.x*sn); // the place, counted along the street and across it
 vec4 g=texture(uGround,p*(1./11.7));
#if LEVEL==0
 const float SPOT=1.42;vec4 d=texture(uGround,p.yx*(1./2.9)),w=texture(uGround,p*(1./67.)+.31);
#else
 const float SPOT=2.07;vec4 d=g,w=vec4(.25+.5*g.b);
#endif
 // How far in over an edge this is, in metres, and from that how much of the pixel lies inside. Seen from afar the share itself is the better answer.
 float blur=smoothstep(.35,1.2,px),st=(map.r-.5)*SPOT,rest=max(1.-map.r,.02),lawn=(map.g/rest-.5)*SPOT+.35*(d.b-.5)*step(.03,map.g),grit=(map.b/rest-.5)*SPOT+.3*(d.b-.5)*step(.03,map.b);
 float road=mix(clamp(st/px+.5,0.,1.),map.r,blur),green=mix(clamp(lawn/px+.5,0.,1.),map.g/rest,blur),path=mix(clamp(grit/px+.5,0.,1.),map.b/rest,blur);
 vec3 c=vec3(0.);
 if(road<.996){ // ---- beside the street
  vec3 a=vec3(0.);float pave=clamp(1.-green-path,0.,1.),slab1=1.-kind.r-kind.g-kind.b,most=max(max(kind.r,kind.g),slab1),next=max(min(max(kind.r,kind.g),slab1),min(kind.r,kind.g));
  float edging=cover((most-next)*SPOT,-1.,.075,px)*(1.-smoothstep(.1,.5,px))*step(kind.b,.02)*step(.08,next); // a row of stones where one kind of paving meets another
  if(pave>.004){
   if(kind.b>.75){a=vec3(.016,.034,.026)*(.8+.4*g.b);hollow=9.;} // a pond (it mirrors like the puddles do)
   else if(kind.b>.25&&kind.b>max(kind.g,kind.r)*.5){a=mix(vec3(.05,.04,.033),vec3(.15,.13,.112),d.r)*(.62+.76*g.b);a=mix(a,vec3(.05,.058,.026)*(.6+.8*d.r),.4*smoothstep(.62,.78,g.b+.25*(d.b-.5)));hard=0.;} // the bed under the rails
   else if(kind.g>=most){ // asphalt: yards, car parks and cycle ways
    float worn=w.b;a=vec3(.062,.064,.069)*(.68+.68*worn)*(.72+.56*d.r);gloss=.25;
#if LEVEL==0
    vec2 ps=vec2(8.3,6.1),pc=floor(r/ps),pq=r-pc*ps;float ph=h21(pc);
    if(ph>.7){vec2 b0=vec2(.6,.5),b1=vec2(1.8+4.8*fract(ph*37.),1.+2.6*fract(ph*71.));float in1=cover(pq.x,b0.x,b1.x,px)*cover(pq.y,b0.y,b1.y,px),in2=cover(pq.x,b0.x+.05,b1.x-.05,px)*cover(pq.y,b0.y+.05,b1.y-.05,px);a=mix(a,ph>.93?vec3(.085,.084,.082)*(.7+.6*d.r):vec3(.034,.036,.04)*(.8+.4*d.r),in2);a*=1.-.7*(in1-in2);}
    a*=1.-.55*(1.-smoothstep(.05,.42,g.g))*smoothstep(.4,.52,worn);
#endif
    a=mix(a,vec3(.082,.08,.072)*(.6+.8*d.r),.3*smoothstep(.55,.8,g.b+.2*(d.b-.5)));
   }else if(kind.r>=most){ // setts: the squares and the streets where one walks, in arcs between bands of long light stones
    float u=r.x/1.3,m=fract(u)-.5;vec2 t=vec2(m*1.3,r.y+1.25*m*m)/.13;float k=setts(t+vec2(floor(u)*7.,0.),vec2(px/.13),joint,tilt);tilt=vec2(tilt.x*cs-tilt.y*sn,tilt.x*sn+tilt.y*cs);
    a=mix(vec3(.105,.1,.098),vec3(.235,.215,.195),k)*(.7+.6*g.b)*(.74+.52*d.r);float line=max(band(r.x/7.8+.02,.045,px/7.8),band(r.y/7.8+.02,.045,px/7.8));
    a=mix(a,vec3(.29,.275,.25)*(.75+.5*d.r),line*.75);a=mix(a,mix(vec3(.05,.045,.038),vec3(.04,.055,.018),smoothstep(.5,.68,g.b)),joint*.72*(1.-.6*line));gloss=.35;hollow=-.4;
   }else{ // slabs of concrete with a strip of small setts by the kerb
    float house=h21(floor(p/57.));vec2 size=house<.5?vec2(.35):house<.8?vec2(.7,.35):vec2(1.05,.7),t=r/size,f=vec2(px)/size;t.x+=.5*floor(t.y);vec2 i=floor(t);float fade=1.-smoothstep(.3,.9,max(f.x,f.y)),k=mix(.5,h21(i),fade);
    joint=1.-(1.-band(t.x,.02/size.x,f.x))*(1.-band(t.y,.02/size.y,f.y));a=(house<.8?vec3(.205,.2,.188):vec3(.225,.205,.188))*(.78+.44*k)*(.8+.4*d.r)*(.74+.52*g.b);a*=1.-.5*step(.94,k)*fade;tilt=(vec2(h21(i+7.),h21(i+13.))-.5)*.05*fade;
    a=mix(a,mix(vec3(.06,.055,.045),vec3(.045,.06,.02),smoothstep(.45,.62,g.b)),joint*.8);gloss=.25;hollow=-.06;
   }
   a=mix(a,vec3(.27,.262,.25)*(.72+.56*d.r),edging*.85);
   a*=mix(vec3(1.),mix(vec3(dot(ton,vec3(.3,.6,.1))),ton,.3),.45);
  }
  if(green>.004){
   float big=.5+.25*sin(p.x*.083+1.7*sin(p.y*.047))+.25*sin(p.y*.071+1.9*sin(p.x*.039)); // (how it differs from one part of a lawn to another; it does not repeat with the picture)
   vec3 q=mix(vec3(.03,.076,.016),vec3(.056,.108,.024),d.a*.75+.4*(g.b-.2)+.3*(big-.5))*(.56+.95*d.a)*(.86+.3*w.b);
   q=mix(q,vec3(.022,.066,.026)*(.65+.75*d.a),.6*smoothstep(.56,.68,g.b)*smoothstep(.35,.7,big));                                     // clover
   q=mix(q,vec3(.085,.082,.034)*(.6+.8*d.a),.35*smoothstep(.4,.25,g.b)*smoothstep(.45,.75,1.-big));                                     // drier grass
   q=mix(q,vec3(.082,.068,.043)*(.6+.8*d.r),.75*smoothstep(.27,.16,g.b)*smoothstep(.58,.4,d.b)*smoothstep(.55,.8,big)+.45*smoothstep(.45,.0,lawn)*smoothstep(.55,.3,g.b)*(1.-blur)); // worn down to the soil in a few places, and along the edge
#if LEVEL<2
   if(px<.09){vec2 fc=floor(p/.21),fo=(p/.21-fc-.5)*.21;float fh=h21(fc);if(fh>.965&&big>.42){fo-=.055*(vec2(h21(fc+3.),h21(fc+5.))-.5);q=mix(q,fh>.988?vec3(.75,.5,.03):vec3(.72,.72,.68),cover(length(fo),-1.,.026,px)*(1.-smoothstep(.04,.09,px)));}} // daisies and dandelions
#endif
   q*=mix(vec3(1.),ton*ton,.55);a=mix(a,q,green);hard*=1.-green;gloss*=1.-green;joint*=1.-green;tilt*=1.-green;hollow=mix(hollow,0.,green);
   a*=1.-.35*(1.-smoothstep(0.,.35,abs(lawn)))*step(.02,pave)*(1.-blur);
  }
  if(path>.004){vec3 q=mix(vec3(.115,.095,.068),vec3(.235,.205,.158),smoothstep(.2,.6,g.b*.6+w.b*.4))*(.5+.98*d.r)*(.8+.4*g.b);a=mix(a,q*mix(vec3(1.),ton,.4),path);hard=max(hard,path);gloss*=1.-path;}
  c=a;
 }
 if(road>.004){ // ---- the street
  float worn=w.b;vec3 a;float k0=0.,j0=0.;vec2 t0=vec2(0.);
  if(kind.r>.5){ // cobbles, as in the old lanes
   vec2 t=r/vec2(.19,.15);k0=setts(t,vec2(px/.15),j0,t0);t0=vec2(t0.x*cs-t0.y*sn,t0.x*sn+t0.y*cs);a=mix(vec3(.105,.098,.092),vec3(.225,.207,.184),k0)*(.68+.64*g.b)*(.75+.5*d.r);a=mix(a,mix(vec3(.04,.036,.03),vec3(.04,.055,.018),smoothstep(.5,.66,g.b)),j0*.75);
  }else{
   float old=smoothstep(.45,.6,worn);a=vec3(.045,.048,.055)*(.62+.8*worn)*(.7+.6*d.r);
#if LEVEL==0
   vec2 ps=vec2(9.3,3.1),pc=floor(r/ps),pq=r-pc*ps;float ph=h21(pc); // where it has been dug up and mended: newer asphalt with a seam of tar round it
   if(ph>.8){vec2 b0=vec2(.6,.3),b1=vec2(1.8+6.4*fract(ph*37.),1.1+1.6*fract(ph*71.));float in1=cover(pq.x,b0.x,b1.x,px)*cover(pq.y,b0.y,b1.y,px),in2=cover(pq.x,b0.x+.05,b1.x-.05,px)*cover(pq.y,b0.y+.05,b1.y-.05,px);a=mix(a,ph>.95?vec3(.075,.074,.073)*(.7+.6*d.r):vec3(.03,.032,.037)*(.8+.4*d.r),in2);a*=1.-.7*(in1-in2);old*=1.-in1;}
   a*=1.-.62*(1.-smoothstep(.05,.42,g.g))*smoothstep(.4,.52,worn)-.4*old*(1.-smoothstep(.1,.6,d.g));                       // cracks, wide ones and fine ones
   float snake=abs(mod(r.x,15.7)-7.8+2.4*(w.b-.5)+1.5*(g.b-.5)+.5*(d.b-.5));if(snake<.3)a=mix(a,vec3(.014),.8*cover(snake,-1.,.032,px)*step(.45,h21(vec2(floor(r.x/15.7),floor(r.y/9.)))));
#else
   a*=1.-.5*(1.-smoothstep(.02,.24,g.g))*smoothstep(.4,.52,worn);
#endif
   a=mix(a,vec3(.088,.077,.06)*(.5+d.r),smoothstep(.6,.0,st)*(.05+.98*g.b*g.b)*.8);                                         // grit and dirt gather by the kerb
  }
  a*=mix(vec3(1.),ton,.4);a*=1.-.5*smoothstep(.36,.12,st)*(1.-blur);
  c=mix(c,a,road);gloss=mix(gloss,.32,road);joint=mix(joint,j0,road);tilt=mix(tilt,t0,road);hard=max(hard,road);hollow=mix(hollow,.1*smoothstep(.6,.1,st),road);
 }
 float kerb=cover(st,-.34,-.02,px)*(1.-blur)*step(.02,map.r)*step(kind.b,.25);c=mix(c,mix(vec3(.3,.29,.275)*(.72+.56*d.r),vec3(.42,.41,.39),cover(st,-.1,-.02,px))*(1.-.5*band(r.x,.025,px)),kerb);gloss=mix(gloss,.25,kerb);hollow-=.6*kerb;
 if(hollow<1.)hollow-=.1+.11*sin(p.x*.091+2.1*sin(p.y*.053)+.7*sin(p.y*.21)); // puddles are few, and not in rows
`
 +GROUND_FS.slice(GROUND_FS.indexOf('\n vec3 up=vec3(0.,1.,0.),v=normalize(uEye-vW)'));
