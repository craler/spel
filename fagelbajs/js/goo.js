'use strict';
// The poop: the jet in the air, the splash where it lands, the stains, and what sticks to cars and people.
// Small programs of their own draw all of it. The shapes of the splatters are worked out once, on the graphics card, into one picture (gooTex) of
// sixteen squares: eight for a drop that falls steeply and eight for one that comes in at a slant, all of them flying towards +x. Every point says
// how far it is to the rim (a half is the rim itself, more is inside), which way the surface leans, and how dark it is.
const GOO_SHAPE=`#version 300 es
precision highp float;
uniform vec4 uAt;out vec4 o; // the corner of the square in pixels, its size, and which of the shapes
float r1(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float R(float n){return r1(vec2(n,uAt.w*7.+3.));}
float hill(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(r1(i),r1(i+vec2(1.,0.)),f.x),mix(r1(i+vec2(0.,1.)),r1(i+1.),f.x),f.y);}
float fuse(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;} // two shapes that run together like drops do
void main(){
 vec2 p=(gl_FragCoord.xy-uAt.xy)/uAt.z*2.-1.,s=p+uAt.w*13.7;float slant=step(7.5,uAt.w);
 vec2 q=p+(vec2(hill(s*3.),hill(s*3.+50.))-.5)*.12+(vec2(hill(s*8.+9.),hill(s*8.+70.))-.5)*.04,mid=vec2(mix(-.05,-.32,slant),0.),b=q-mid;
 float d=length(b*vec2(mix(1.,.7,slant),1.))-mix(.24,.19,slant);
 for(float i=0.;i<6.;i++){ // lobes round the middle
  float a=(i+R(i)*.9)*1.0472,l=.17+.12*R(i+9.);d=fuse(d,length(b-vec2(cos(a)*mix(1.,1.7,slant),sin(a)*mix(1.,.75,slant))*l)-(.06+.1*R(i+20.)),.12);}
 for(float i=0.;i<13.;i++){ // fingers, longer the way it flew, with a bead at the tip
  float a=(i+R(i+30.))*.4833,k=R(i+45.);vec2 u=normalize(vec2(cos(a),sin(a))+vec2(mix(.18,.95,slant),0.));
  float l=(.3+.34*k*k)*(1.+mix(.12,.75,slant)*u.x),t=clamp(dot(b,u)/l,0.,1.),e=.012+.03*R(i+75.);
  d=fuse(d,length(b-u*l*t)-mix(.055,.009,sqrt(t))*(.6+.7*R(i+60.)),.06);d=fuse(d,length(b-u*(l+e))-e,.035);}
 for(float i=0.;i<22.;i++){ // what flew off, drawn out along its way
  float a=(i+R(i+90.))*.2856,k=R(i+115.);vec2 u=normalize(vec2(cos(a),sin(a))+vec2(mix(.1,1.1,slant),0.)),f=b-u*(.44+.42*R(i+140.))*(1.+mix(.05,.5,slant)*u.x);
  d=min(d,length(vec2(dot(f,u)/(1.3+k),f.y*u.x-f.x*u.y))-(.006+.03*k*k*k));}
 float in1=max(-d,0.),x=1.-min(in1/.06,1.),h=.46*sqrt(1.-x*x)+.3*smoothstep(.02,.26,in1); // a rounded rim and a heap in the middle
 // Folds and swirls, stirred round the middle: the same stirring bends the surface and mixes the colours.
 float len=length(b),turn=2.6*exp(-len*5.)*(R(200.)<.5?-1.:1.)+1.2*(hill(s*2.3)-.5);vec2 w=vec2(b.x*cos(turn)-b.y*sin(turn),b.x*sin(turn)+b.y*cos(turn))+uAt.w*3.1;
 float stir=hill(w*4.6+vec2(hill(w*3.1+20.),hill(w*3.1+60.))*2.4),fine=hill(w*13.+stir*3.),deep=smoothstep(.05,.2,in1);
 h+=deep*(.26*(stir-.5)+.09*(fine-.5));
 float far=length(b*vec2(mix(1.,.6,slant),1.)-vec2(R(210.)-.5,R(211.)-.5)*.16),core=1.-smoothstep(.02,.34,far+(hill(s*5.)-.5)*.2);
 float dark=clamp(core*1.15+(stir-.5)*mix(1.5,2.6,smoothstep(.1,.4,far))-.3,0.,1.);dark*=smoothstep(.01,.07,in1); // a dark middle that is drawn out into the white in tongues
 dark=max(dark,.5*(1.-smoothstep(.0,.07,abs(fine-.5)))*smoothstep(.04,.1,in1)*smoothstep(.45,.75,hill(s*2.4+5.)));
 vec2 g=p*46.,c=floor(g);float grit=r1(c+uAt.w),spot=(1.-smoothstep(.2,.34,length(g-c-.5-(vec2(r1(c+9.),r1(c+31.))-.5)*.4)))*step(.8,grit)*smoothstep(.1,.5,core); // seeds and grains
 h+=.07*spot;dark=max(dark,spot*.95);
 float n=floor(clamp(h,0.,1.)*65535.+.5),hi=floor(n/256.);
 o=vec4(hi/255.,(n-hi*256.)/255.,dark,clamp(.5-d*4.,0.,1.));
}`;
// The second step: the lean of the surface out of the heights round about.
const GOO_LEAN=`#version 300 es
precision highp float;uniform highp sampler2D uFrom;uniform vec4 uAt;out vec4 o;
float f(ivec2 p){ivec2 a=ivec2(uAt.xy);vec2 t=texelFetch(uFrom,clamp(p,a,a+int(uAt.z)-1),0).rg;return (t.r*65280.+t.g*255.)/65535.;}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);const ivec2 X=ivec2(1,0),Y=ivec2(0,1);float t=uAt.z*.5; // points to a unit of the square
 vec2 g=vec2(2.*(f(p+X)-f(p-X))+f(p+X+Y)-f(p-X+Y)+f(p+X-Y)-f(p-X-Y),2.*(f(p+Y)-f(p-Y))+f(p+X+Y)-f(p+X-Y)+f(p-X+Y)-f(p-X-Y))*.125*t;vec4 r=texelFetch(uFrom,p,0);
 o=vec4(r.a,-g/sqrt(dot(g,g)+36.)*.5+.5,r.b);
}`;
// ---- How poop answers the light, wherever it lies.
const GOO_PAL=`
uniform vec3 uPal[12];uniform vec4 uGoo; // the colours, six for every day and six for after a chili; how many of each, 1 for metal, how much it shines by itself
vec3 pal(float k,float hot){return uPal[int(mod(k,hot>.5?uGoo.y:uGoo.x)+(hot>.5?6.:0.)+.5)];}
`;
const GOO_LIGHT=GOO_PAL+`
// c: its own colour. dark: 0 chalk, 1 the nearly black middle. dry: 0 wet, 1 old. thin: 1 where it is only a film. hot: 1 after a chili.
vec3 goo(vec3 c,float dark,vec3 n,vec3 wp,vec3 v,float dry,float thin,float hot,float open){
 float top=max(c.r,max(c.g,c.b)),pale=1.-smoothstep(.3,.75,(top-min(c.r,min(c.g,c.b)))/top); // the everyday colours have an olive middle, the bright ones a deeper shade of their own
 vec3 mid=mix(c*c*.42,vec3(.115,.09,.03),pale),low=mix(c*c*.07,vec3(.017,.014,.009),pale);
 c*=.84;vec3 a=mix(mix(c,mid,smoothstep(.1,.5,dark)),low,smoothstep(.45,.95,dark));
 if(uGoo.z>.5)return surf(mix(c,c*c*.6,dark),n,wp,v,mix(.2,.34,dry),1.,open);
 a*=mix(1.,1.12,dry*(1.-dark));
 vec3 o=surf(a,n,wp,v,mix(.17,.62,dry),0.,open);
 o+=a*uSunCol*(.1*open*(1.-dry*.6)*(.4+thin)); // light that has wandered about inside it
 if(hot>.5)o+=vec3(2.6,.62,.06)*smoothstep(.3,.95,dark)*(1.-dry)*(.75+.25*sin(uTime*6.+wp.x*3.+wp.z*2.)); // embers
 return o+c*uGoo.w*(1.-.8*dark);
}`;
// ---- The stains: one square each, lying on the ground or hanging on a wall.
const STAIN_VS=`#version 300 es
layout(location=0) in vec2 aPos;
layout(location=4) in vec4 iAt;layout(location=5) in vec4 iSize;layout(location=6) in vec4 iHow;layout(location=7) in vec4 iClip;
uniform mat4 uVP;uniform float uNow;out vec3 vW;out vec2 vP,vU;flat out vec4 vHow,vClip;flat out vec3 vX,vY,vN,vCol;flat out vec4 vTile;
${GOO_PAL}
void main(){ // iAt: where, and which way it flew. iSize: half its width along and across, when it landed, which shape. iHow: its number, hot, the way the wall faces (99 on the ground), how far it runs
 bool wall=iHow.z<90.;float age=max(uNow-iSize.z,0.),s=sin(iAt.w),c=cos(iAt.w),run=0.;vec3 at=iAt.xyz;vec2 q=aPos*iSize.xy;
 if(wall){
  vN=vec3(sin(iHow.z),0.,cos(iHow.z));vec3 t=vec3(vN.z,0.,-vN.x);run=iHow.w*(1.-exp(-age*.55));
  vX=t*s-vec3(0.,c,0.);vY=t*c+vec3(0.,s,0.);float w=max(iSize.x,iSize.y);
  vU=vec2(aPos.x*w,aPos.y>0.?w:-w-run);vP=vec2(vU.x*s-vU.y*c,vU.x*c+vU.y*s)/iSize.xy;vW=at+t*vU.x+vec3(0.,vU.y,0.)+vN*.02;
 }else{vN=vec3(0.,1.,0.);vX=vec3(s,0.,c);vY=vec3(c,0.,-s);vW=at+vX*q.x+vY*q.y+vec3(0.,.035,0.);vP=aPos;vU=vW.xz;}
 float k=mod(iSize.w,16.),flip=iSize.w>15.5?-1.:1.;vP.y*=flip;vY*=flip;
 vTile=vec4(mod(k,4.),floor(k*.25),1.-.72*exp(-age*15.),smoothstep(6.,38.,age));
 vHow=vec4(iHow.xy,run,wall?1.:0.);vClip=iClip;vCol=pal(floor(iHow.x*97.),iHow.y);gl_Position=uVP*vec4(vW,1.);
}`;
const STAIN_FS=`#version 300 es
precision highp float;
in vec3 vW;in vec2 vP,vU;flat in vec4 vHow,vClip;flat in vec3 vX,vY,vN,vCol;flat in vec4 vTile;out vec4 o;uniform sampler2D uSplat;
${LIGHT}${GOO_LIGHT}
void main(){
 vec2 p=vP/vTile.z;float dry=vTile.w,seed=vHow.x*61.;
#if LEVEL<2
 p+=(vec2(vnoise(vP*2.1+seed),vnoise(vP*2.1+seed+23.))-.5)*.2*(1.-dot(vP,vP)*.4); // no two alike
#endif
 vec4 t=texture(uSplat,(vTile.xy+.5+.485*clamp(p,-1.,1.))*.25);vec2 g=t.gb*2.-1.;float e=(t.r-.5)*.25,dark=t.a; // e: how far inside the rim, in halves of the square
 if(vHow.w>.5){ // on a wall it runs, in a few heavy drips, thickest at the lower end
  for(float i=0.;i<4.;i++){
   vec2 r=vec2(h21(vec2(i,seed)),h21(vec2(i+9.,seed)));float w=.02+.026*r.x,l=vHow.z*(.3+.7*r.y),x=vU.x-(r.x+i-2.)*.17-.03*sin(vU.y*3.+i*9.),y=-vU.y,k=clamp(y/max(l,.01),0.,1.);
   vec2 a=vec2(x,y-clamp(y,0.,l));w*=mix(.7,1.,k)+.7*smoothstep(.16,.0,abs(y-l+.03));float u=(w-length(a))*.7;
   if(l>.05&&u>e){e=u;if(u>0.){g=vec2(a.x,-a.y)/w*.9;g=vec2(dot(vX,vec3(vN.z*g.x,g.y,-vN.x*g.x)),dot(vY,vec3(vN.z*g.x,g.y,-vN.x*g.x)));dark*=.4;}}
  }}
 float fw=max(fwidth(e),1e-4);vec2 px=fwidth(vU);vec4 in4=vec4(vU.x-vClip.x,vClip.y-vU.x,vU.y-vClip.z,vClip.w-vU.y)/px.xxyy+.5;
 float edge=clamp(min(min(in4.x,in4.y),min(in4.z,in4.w)),0.,1.),a=clamp(e/fw+.5,0.,1.); // it ends where the roof or the wall does
 vec3 lean=vX*g.x+vY*g.y;float film=smoothstep(-.05*vnoise(vP*6.+seed),.012,e)*mix(.34,.12,dry); // the thin wet part that seeps out round it: it only darkens what is under it
 if((a+film)*edge<.004){o=vec4(0.);return;}
 vec3 v=normalize(uEye-vW),n=normalize(vN*sqrt(max(1.-dot(g,g),.03))+lean*mix(1.,.7,dry));
 float thin=1.-smoothstep(.0,.05,e);a*=mix(1.,.8,thin*thin);
 o=vec4(tone(fogged(goo(vCol,dark,n,vW,v,dry,thin,vHow.y,skyShare(vW,vN)),vW))*a,min(a+film*(1.-a),1.))*edge;
}`;
// ---- In the air: one ribbon for each drop, turned to the camera, from half-way to the older neighbour to half-way to the newer. Its middle line bends as
// the jet does, and the fragment shader makes a round body of it: the drop itself, and the necks towards its neighbours for as long as they hang together.
const JET_VS=`#version 300 es
layout(location=0) in vec2 aPos; // which of the seven cuts across, and which side
layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iP;layout(location=7) in vec4 iHow; // the two ends, and half the width of the neck there (below 0: a tail that ends there); the drop and its radius; its number, how long it is for its width, hot (2: steam), how solid
uniform mat4 uVP;uniform vec3 uEye;uniform float uPx;out vec3 vW;out vec2 vS;flat out vec4 vR,vF;flat out vec3 vEye;out vec3 vSide,vAxis;out float vK;
void main(){
 vec3 e=normalize(uEye-iP.xyz),mid=(iA.xyz+2.*iP.xyz+iB.xyz)*.25,ax=normalize(iB.xyz-iA.xyz+vec3(0.,1e-5,0.));
 float cs=dot(ax,e),l=sqrt(max(1.-cs*cs,0.));vec3 flatAx=l<.05?normalize(cross(e,vec3(.3,.1,1.))):(ax-e*cs)/l; // the way it points as the camera sees it
 float R=iP.w,px=length(uEye-iP.xyz)*uPx,len=R*sqrt(iHow.y*iHow.y*l*l+cs*cs),la=abs(dot(mid-iA.xyz,flatAx)),lb=abs(dot(iB.xyz-mid,flatAx));
 float t=clamp((aPos.x-1.)*.25,0.,1.),s=t<.5?la*(2.*t-1.):lb*(2.*t-1.);
 vec3 at=mix(mix(iA.xyz,iP.xyz,t),mix(iP.xyz,iB.xyz,t),t),way=mix(iP.xyz-iA.xyz,iB.xyz-iP.xyz,t);way-=e*dot(way,e);way=dot(way,flatAx)>.2*length(way)&&l>.05?normalize(way):flatAx;
 float over=px*1.5+.01,q=0.;if(aPos.x<.5)q=-max(len*1.1-la,0.)-over;else if(aPos.x>5.5)q=max(len*1.1-lb,0.)+over;at+=way*q;s+=q;
 vec3 side=normalize(cross(way,e));float wide=max(R,max(abs(iA.w),abs(iB.w)))*1.35+px*1.5;
 vW=at+side*(aPos.y*wide);vS=vec2(s,aPos.y*wide);vR=vec4(R,len,iA.w,iB.w);vF=vec4(la,lb,iHow.zw);vSide=side;vAxis=way;vEye=e;vK=iHow.x+(s<0.?s/max(la,1e-3):s/max(lb,1e-3))*.5;gl_Position=uVP*vec4(vW,1.);
}`;
const JET_FS=`#version 300 es
precision highp float;
in vec3 vW;in vec2 vS;flat in vec4 vR,vF;flat in vec3 vEye;in vec3 vSide,vAxis;in float vK;out vec4 o;
${LIGHT}${GOO_LIGHT}
// Half as wide as this the jet is at s along it: the drop, the neck on either side, and the two run together.
float girth(float s){
 float x=s/vR.y,d=vR.x*sqrt(max(1.-x*x,0.)),end=s<0.?vF.x:vF.y,neck=s<0.?vR.z:vR.w,k=abs(s)/max(end,1e-3);
 if(neck==0.)return d;k=min(k,1.);
 float f=neck>0.?mix(max(neck,vR.x*.55),neck,k*k*(3.-2.*k)):-neck*sqrt(1.-k),b=vR.x*.6,h=max(b-abs(d-f),0.)/b;return max(d,f)+h*h*b*.25;
}
void main(){
 float s=vS.x,px=fwidth(vS.y),R=girth(s),x=vS.y,rough=.0;
 if(vF.z>1.5){ // steam
  float r=length(vec2(s/vR.y,x/vR.x)),puff=max(1.-r*r,0.);puff*=puff*(.35+1.1*vnoise(vW.xz*3.+vW.y*4.+vK));
  o=vec4(tone(fogged(vec3(.55)*(uSkyCol+uGroundCol*.5+uSunCol*.3),vW)),1.)*min(puff*vF.w,1.);return;}
#if LEVEL<2
 float lump=noiseAt(vec2(vK*2.7,3.));R*=.82+.42*lump;x-=R*.5*(noiseAt(vec2(vK*1.9,21.))-.5); // uneven, and a little crooked
#endif
 float a=clamp((R-abs(x))/px+.5,0.,1.)*min(R/px*1.6,1.)*vF.w;if(a<.004){o=vec4(0.);return;}
 float q=clamp(x/max(R,1e-4),-.995,.995),up=sqrt(1.-q*q),d=max(.004,px*.6),slope=clamp((girth(s+d)-girth(s-d))/(2.*d),-3.,3.);
 vec3 n=normalize(vSide*q+vEye*up-vAxis*slope),v=normalize(uEye-vW);float phi=asin(q);
 // Marbled: soft streaks, drawn out along the way and wound a little round it.
 float w=noiseAt(vec2(vK*.8+4.,phi*.6+vK*.5)),stir=noiseAt(vec2(vK*1.4+w*1.8,phi*2.1+w*3.4+vK*1.3)),dark=smoothstep(.5,.95,stir+.7*(noiseAt(vec2(vK*.6+9.,phi*.5+40.))-.5))*smoothstep(.02,.05,vR.x);
#if LEVEL==0
 if(px<.02){ // close up: folds in the surface
  float k0=noiseAt(vec2(vK*7.,phi*1.6+9.)),k1=noiseAt(vec2(vK*7.+.35,phi*1.6+9.)),k2=noiseAt(vec2(vK*7.,phi*1.6+9.35));n=normalize(n+(vAxis*(k0-k1)+vSide*(k0-k2))*1.1*(1.-smoothstep(.008,.02,px)));}
#endif
 float thin=clamp(1.-R/.05,0.,1.)+pow(1.-up,3.);vec3 c=mix(pal(floor(vK),vF.z),pal(floor(vK)+1.,vF.z),smoothstep(.25,.75,fract(vK)));
 o=vec4(tone(fogged(goo(c,dark,n,vW,v,0.,min(thin,1.),vF.z,.95),vW)),1.)*a;
}`;
// ---- What the graphics card is given: one row of numbers for each stain and each drop.
function gooBatch(corners,size,most){
 const b={data:new Float32Array(size*most),n:0,sent:0,vao:null,buf:null,cap:0,size,
  room(){if((this.n+1)*size>this.data.length){const g=new Float32Array(this.data.length*2);g.set(this.data);this.data=g;}return this.n++*size;},
  make(){
   this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(corners),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);
   this.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);attribs([[4,4,0],[5,4,4],[6,4,8],[7,4,12]],size,1);gl.bindVertexArray(null);},
  // Sends rows from..n. What was sent before stays where it is.
  send(from=0){
   if(!this.vao)this.make();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);
   if(this.data.length>this.cap){this.cap=this.data.length;gl.bufferData(gl.ARRAY_BUFFER,this.cap*4,gl.DYNAMIC_DRAW);from=0;}
   if(this.n>from)gl.bufferSubData(gl.ARRAY_BUFFER,from*size*4,this.data,from*size,(this.n-from)*size);},
  draw(){gl.bindVertexArray(this.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,corners.length/2,this.n);}};
 return b;
}
const stainRows=gooBatch([-1,-1,1,-1,-1,1,1,1],16,256),jetRows=gooBatch([0,-1,0,1,1,-1,1,1,2,-1,2,1,3,-1,3,1,4,-1,4,1,5,-1,5,1,6,-1,6,1],16,128);
const gooPrograms=[],splatSize=256;let gooTex=null,splatRaw=null,splatFbo=null,splatDone=0,shapeProgs=null;
function warmGoo(n){return gooPrograms[n]||(gooPrograms[n]=[[STAIN_VS,STAIN_FS],[JET_VS,JET_FS]].map(([v,f])=>program(v,f,n)));}
// Makes the shapes, a few squares for each picture while the menu is up, or all that are left when they are needed.
function bakeSplats(count){
 if(splatDone>=16)return;const N=splatSize*4;
 if(!gooTex){
  const full='#version 300 es\nlayout(location=0) in vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}';shapeProgs=[GOO_SHAPE,GOO_LEAN].map(f=>program(full,f,0));
  [gooTex,splatRaw]=[0,0].map((_,k)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,k?1:5,gl.RGBA8,N,N);
   for(const [q,v] of [[gl.TEXTURE_MIN_FILTER,k?gl.NEAREST:gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,k?gl.NEAREST:gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,q,v);return t;});
  splatFbo=[splatRaw,gooTex].map(t=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f;});
 }
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(quadVao);
 for(;count>0&&splatDone<16;count--,splatDone++){const x=splatDone%4*splatSize,y=(splatDone>>2)*splatSize;gl.viewport(x,y,splatSize,splatSize);
  for(const k of [0,1]){const p=shapeProgs[k];gl.bindFramebuffer(gl.FRAMEBUFFER,splatFbo[k]);gl.bindTexture(gl.TEXTURE_2D,k?splatRaw:null);gl.useProgram(p.p);if(k)gl.uniform1i(p.u.uFrom,0);gl.uniform4f(p.u.uAt,x,y,splatSize,splatDone);gl.drawArrays(gl.TRIANGLES,0,6);}}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null);
 if(splatDone>=16){gl.bindTexture(gl.TEXTURE_2D,gooTex);gl.generateMipmap(gl.TEXTURE_2D);gl.deleteTexture(splatRaw);for(const f of splatFbo)gl.deleteFramebuffer(f);splatRaw=splatFbo=null;}
}
const gooPal=new Float32Array(36);let gooGlow=0; // how much it shines by itself (the poison one)
function gooUniforms(prog){
 lightUniforms(prog);const u=prog.u;
 for(let k=0;k<6;k++)for(let c=0;c<3;c++){gooPal[k*3+c]=gooShade[k%gooShade.length][c];gooPal[18+k*3+c]=hotShade[k%hotShade.length][c];}
 gl.uniform3fv(u['uPal[0]'],gooPal);gl.uniform4f(u.uGoo,gooShade.length,hotShade.length,gooMat===-2?1:0,gooGlow);if(u.uNow)gl.uniform1f(u.uNow,elapsed);if(u.uPx)gl.uniform1f(u.uPx,1/(scale*density));
 if(u.uSplat){gl.uniform1i(u.uSplat,7);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,gooTex);gl.activeTexture(gl.TEXTURE0);}
}
// ---- Stains. Each is written down once, when it lands, and stays on the graphics card: nothing is done with the old ones from picture to picture.
let stainList=null,stainFirst=null;
function layStain(s){ // the shape for how it came in, how large it is, and where the roof or the wall it lies on ends
 const r=new Float32Array(16),wall=s.wall!==undefined,run=s.run??.5,k=Math.floor(s.seed*7919)%8+(run>.62?8:0),q=s.r*(1.42+.3*hash(s.seed,2,8));
 r.set([s.x,s.y,s.z,(s.dir??s.seed*tau)+(hash(s.seed,3,3)-.5)*(run>.62?.3:.9),q*(1+.18*Math.min(run,1.2)),q*(1-.12*Math.min(run,1.2)),s.t,k+(hash(s.seed,4,1)<.5?16:0),
  ((s.n??Math.floor(s.seed*97))%30+.5)/97,+!!s.hot,wall?s.wall:99,wall?Math.min(s.drip,s.y-.1):0,-1e6,1e6,-1e6,1e6]);
 if(s.y>.3){
  const sn=wall?Math.sin(s.wall):0,cs=wall?Math.cos(s.wall):0;
  for(const [x,z,w,l,h] of buildings(Math.floor((s.x-sn*.3)/tile),Math.floor((s.z-cs*.3)/tile))){
   if(s.x<x-.5||s.x>x+w+.5||s.z<z-.5||s.z>z+l+.5||(wall?s.y>h:Math.abs(s.y-h)>.3))continue;
   if(!wall)r.set([x,x+w,z,z+l],12);
   else{const a=(x-s.x)*cs-(z-s.z)*sn,b=(x+w-s.x)*cs-(z+l-s.z)*sn;r.set([Math.min(a,b),Math.max(a,b),-s.y,h-s.y],12);}
   break;}
 }
 return r;
}
const gooStains={clear(){},upload(){
  bakeSplats(state==='play'||stains.length?16:1);let from=stainRows.n;
  if(stains!==stainList||stains[0]!==stainFirst||stains.length<from){stainRows.n=from=0;stainList=stains;stainFirst=stains[0];} // another list (the replay has its own), or the oldest are gone
  if(stains.length===from)return;
  while(stainRows.n<stains.length){const s=stains[stainRows.n],o=stainRows.room();stainRows.data.set(s.row??=layStain(s),o);}
  stainRows.send(from);
 },draw(){
  if(!stainRows.n)return;const p=warmGoo(gfx)[0];gooUniforms(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);stainRows.draw();gl.disable(gl.BLEND);gl.useProgram(progMesh.p);}};
// ---- The jet and everything else that is in the air.
function jet(ax,ay,az,an,bx,by,bz,bn,x,y,z,r,k,long,hot,solid){const o=jetRows.room(),d=jetRows.data;d[o]=ax;d[o+1]=ay;d[o+2]=az;d[o+3]=an;d[o+4]=bx;d[o+5]=by;d[o+6]=bz;d[o+7]=bn;d[o+8]=x;d[o+9]=y;d[o+10]=z;d[o+11]=r;d[o+12]=k;d[o+13]=long;d[o+14]=hot;d[o+15]=solid;}
// A drop on its own, drawn out along u,v,w.
function droplet(x,y,z,u,v,w,r,long,k,hot=0,solid=1){const l=r*long/(Math.hypot(u,v,w)||1);jet(x-u*l,y-v*l,z-w*l,0,x+u*l,y+v*l,z+w*l,0,x,y,z,r,k,long,hot,solid);}
const snapAge=n=>.45+.55*hash(n,6,2); // how old the jet is when it breaks between drop n and the one before it
const ends=[0,0,0,0]; // one end of a drop's ribbon: where, and how thick
function jetEnd(d,q,joint,x,y,z,qx,qy,qz,r,qr){ // towards the neighbour q, whose place is qx,qy,qz; joint is the newer of the two
 const age=(d.age+q.age)/2,snap=snapAge(joint.seed),k=age/snap;
 if(k<1){ends[0]=(x+qx)/2;ends[1]=(y+qy)/2;ends[2]=(z+qz)/2;ends[3]=Math.max(.005,Math.min(r,qr)*.92*(1-k*k*(1.5-.5*k)));return;}
 const f=.5*Math.exp(-(age-snap)*9),gap=Math.hypot(qx-x,qy-y,qz-z),n=Math.max(f*gap,r*1.05)/gap;ends[0]=x+(qx-x)*n;ends[1]=y+(qy-y)*n;ends[2]=z+(qz-z)*n;ends[3]=-r*.5*Math.exp(-(age-snap)*5); // it has snapped: a tail that shrinks back
}
function buildJets(){
 jetRows.n=0;const n=drops.length,vent=n&&drops[n-1].age<.09?ventPoint():null;
 for(const m of mist){const a=1-m.age/m.life;droplet(m.x,m.y,m.z,m.vx*.3,m.vy,m.vz*.3,.01+.02*a,1.5,m.life*40,0,.4+.6*a);}
 let ax=0,ay=0,az=0,ar=0,bx=0,by=0,bz=0,br=0,cx=0,cy=0,cz=0,cr=0; // the drop before, this one and the next
 const place=d=>{const t=d.age;cx=d.x+d.vx*t;cy=d.y+d.vy*t-gravity*t*t/2;cz=d.z+d.vz*t;cr=d.r*(d.big?1:1.25);};
 if(n){place(drops[0]);bx=cx;by=cy;bz=cz;br=cr;}
 for(let i=0;i<n;i++){
  const d=drops[i],p=drops[i-1],q=drops[i+1],vy=d.vy-gravity*d.age;if(q)place(q);
  const old=clamp((d.age-.35)/.8,0,1),loose=Math.min(1,d.age/.6),far=Math.hypot(d.vx*old,vy,d.vz*old)||1,ux=d.vx*old/far,uy=vy/far,uz=d.vz*old/far; // it points the way it falls
  const wob=1+(d.big?.16:.1)*Math.sin(d.age*(d.big?17:26)+d.seed)*Math.min(1,d.age*3),r=br*wob,long=(d.big?1+.7*(1-loose):1.25+clamp(far*.02,0,.6)+2.1*(1-loose))/wob/wob,l=r*long;
  let A0=bx+ux*l,A1=by+uy*l,A2=bz+uz*l,A3=0,B0=bx-ux*l,B1=by-uy*l,B2=bz-uz*l,B3=0;
  if(p&&p.age-d.age<.1){jetEnd(d,p,d,bx,by,bz,ax,ay,az,br,ar);[A0,A1,A2,A3]=ends;}
  if(q&&d.age-q.age<.1){jetEnd(d,q,q,bx,by,bz,cx,cy,cz,br,cr);[B0,B1,B2,B3]=ends;
   const a=(d.age+q.age)/2-snapAge(q.seed);if(a>0&&hash(q.seed,8,1)<.75)droplet((bx+cx)/2,(by+cy)/2,(bz+cz)/2,ux,uy,uz,Math.min(br,cr)*(.25+.25*hash(q.seed,8,2)),1.2+2*Math.exp(-a*9),d.seed+.5,+!!d.hot);} // the little one that is left over between two
  else if(!q&&vent){B0=vent[0];B1=vent[1];B2=vent[2];B3=.05;}
  jet(A0,A1,A2,A3,B0,B1,B2,B3,bx,by,bz,r,d.seed,long,+!!d.hot,1);
  ax=bx;ay=by;az=bz;ar=br;bx=cx;by=cy;bz=cz;br=cr;
 }
 for(const s of splash){const a=1-s.age/s.life;droplet(s.x,s.y,s.z,s.vx,s.vy,s.vz,(s.r||.05)*(.45+.55*a),1+Math.min(1.2,.12*Math.hypot(s.vx,s.vy,s.vz)),s.n??s.life*20,+!!s.hot);}
}
const gooJets={clear(){},upload(){buildJets();if(jetRows.n)jetRows.send();},draw(){
  if(!jetRows.n)return;const p=warmGoo(gfx)[1];gooUniforms(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);jetRows.draw();gl.disable(gl.BLEND);gl.useProgram(progMesh.p);}};
