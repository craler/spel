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
  d=min(d,length(vec2(dot(f,u)/(1.3+1.6*k*slant+.4*k),f.y*u.x-f.x*u.y))-(.005+.021*k*k*k));}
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
uniform vec3 uPal[12];uniform vec4 uGoo; // the colours, six for every day and six for after a chili; how many of each, 1 for metal, -1 with bits in it and -2 in bands, how much it shines by itself
vec3 pal(float k,float hot){if(hot>.1&&hot<.5)return mix(vec3(.88,.50,.10),vec3(.93,.74,.34),fract(k*.37)); // cheese
 return uPal[int(mod(k,hot>.5?uGoo.y:uGoo.x)+(hot>.5?6.:0.)+.5)];}
// The colour of a stain, e inside its rim: one colour all over, but the rainbow goes through all of its own on the way in.
vec3 ringed(vec3 c,float k,float e,float hot){if(uGoo.z>-1.5||hot>.1)return c;k+=max(e,0.)*24.;return mix(pal(floor(k),0.),pal(floor(k)+1.,0.),smoothstep(.15,.85,fract(k)));}
`;
const GOO_LIGHT=GOO_PAL+`
#define SOLID .998 // all of this is laid over the picture, with its edges blended. Never quite 1: in Ultra a full alpha is taken for something else, see program()
// c: its own colour. dark: 0 chalk, 1 the nearly black middle. dry: 0 wet, 1 old. thin: 1 where it is only a film. hot: 1 after a chili.
vec3 goo(vec3 c,float dark,vec3 n,vec3 wp,vec3 v,float dry,float thin,float hot,float open){
 float top=max(c.r,max(c.g,c.b)),pale=1.-smoothstep(.3,.75,(top-min(c.r,min(c.g,c.b)))/top); // the everyday colours have an olive middle, the bright ones a deeper shade of their own
 vec3 mid=mix(c*c*.5,vec3(.115,.09,.03),pale),low=mix(c*c*.17,vec3(.024,.019,.011),pale);
 c*=.74;vec3 a=mix(mix(c,mid,smoothstep(.1,.5,dark)),low,smoothstep(.45,.95,dark));
 if(uGoo.z>.5){c=mix(c,c*vec3(.6,.42,.2),dark);float up=reflect(-v,n).y,lit=smoothstep(-.45,.1,up)*(1.-.6*smoothstep(.25,.8,up));
  return surf(c*c*mix(.45,1.5,lit)+c*.06,n,wp,v,mix(.16,.34,dry),1.,open)+c*(skyLight(n,open)*.45+uSunCol*.14*open)*mix(.25,1.6,lit);} // gold: it mirrors a bright skyline between a dark street and a deeper sky, and that is what makes it look like metal
 a*=mix(1.,1.12,dry*(1.-dark));
 vec3 o=surf(a,n,wp,v,mix(.17,.62,dry),0.,open);
 if(thin>.01){ // where it is thin the sun shines through it, if it gets there
  vec3 q=(uLight*vec4(wp+uSun*.15,1.)).xyz*.5+.5;float sun=max(abs(q.x-.5),abs(q.y-.5))<.49?textureLod(uShadow,vec3(q.xy,q.z-.0009),0.):1.;
  o+=a*uSunCol*sun*(1.-dry*.6)*thin*(.22+.35*max(-dot(v,uSun),0.));}
 if(hot>.5)o+=vec3(2.6,.62,.06)*smoothstep(.3,.95,dark)*(1.-dry)*(.75+.25*sin(uTime*6.+wp.x*3.+wp.z*2.)); // embers
 return o+c*uGoo.w*(1.-.8*dark);
}`;
// ---- The stains: a flat piece with eight corners each (there is nothing in the corners of the square to pay for), lying on the ground or hanging on a wall.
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
  vU=vec2(aPos.x*w,aPos.y*w-(aPos.y<0.?run:0.));vP=vec2(vU.x*s-vU.y*c,vU.x*c+vU.y*s)/iSize.xy;vW=at+t*vU.x+vec3(0.,vU.y,0.)+vN*.02;
 }else{vec2 up=iHow.w<1.?vec2(0.):vec2(floor(iHow.w*.001),mod(iHow.w,1000.))*.005-2.; // how it slopes: on a gabled roof or a bridge
  vN=normalize(vec3(-up.x,1.,-up.y));vX=vec3(s,up.x*s+up.y*c,c);vY=vec3(c,up.x*c-up.y*s,-s);vW=at+vX*q.x+vY*q.y+vec3(0.,.035,0.);vP=aPos;vU=vW.xz;}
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
#if LEVEL==0
 p+=(vec2(vnoise(vP*2.1+seed),vnoise(vP*2.1+seed+23.))-.5)*.2*(1.-dot(vP,vP)*.4); // no two alike
 float seep=vnoise(vP*6.+seed);
#else
 const float seep=.5;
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
 vec3 lean=vX*g.x+vY*g.y;float film=smoothstep(-.05*seep,.012,e)*mix(.34,.12,dry); // the thin wet part that seeps out round it: it only darkens what is under it
 if((a+film)*edge<.004){o=vec4(0.);return;}
 vec3 v=normalize(uEye-vW),n=normalize(vN*sqrt(max(1.-dot(g,g),.03))+lean*mix(1.,.7,dry));
 float thin=1.-smoothstep(.0,.05,e);a*=mix(1.,.8,thin*thin);
 o=vec4(tone(fogged(goo(ringed(vCol,floor(vHow.x*97.),e,vHow.y),dark,n,vW,v,dry,thin,vHow.y,skyShare(vW,vN)),vW))*a,min(a+film*(1.-a),SOLID))*edge;
}`;
// ---- What sits on cars, people and all else that was hit. The thing itself is drawn once more, by the same vertex shader as always, and here only the goo
// on it is kept: the shape seen from above, that runs down where it is steep. So it fits whatever it lands on, and goes with it.
const COAT_FS=`#version 300 es
precision highp float;
in vec3 vW,vN,vL;flat in vec4 vHit,vHow;out vec4 o;uniform sampler2D uSplat;uniform float uNow; // vHit: where on the thing, which way it flew, and which shape. vHow: when, half its width, how high the thing is, and which way it is turned
${LIGHT}${GOO_LIGHT}
void main(){
 float age=max(uNow-vHow.x,0.),dry=smoothstep(8.,40.,age),s=sin(vHit.z),c=cos(vHit.z),k=mod(vHit.w,16.),seed=floor(vHit.w/32.),hot=vHit.w>=8192.?.25:step(4096.,vHit.w);
 vec2 q=(vL.xz-vHit.xy)/vHow.y,p=vec2(q.x*s+q.y*c,q.x*c-q.y*s)/(1.-.72*exp(-age*15.));if(mod(vHit.w,32.)>15.5)p.y=-p.y;
 vec4 t=texture(uSplat,(vec2(mod(k,4.),floor(k*.25))+.5+.485*clamp(p,-1.,1.))*.25);vec2 g=t.gb*2.-1.;if(mod(vHit.w,32.)>15.5)g.y=-g.y;
 vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float down=max(vHow.z-vL.y,0.)/vHow.y,steep=1.-max(n.y,0.),run=vnoise(q*11.+seed*7.),e=(t.r-.5)*.25;
 e-=steep*(.015+.26*run*run)+(down*.03+down*down*mix(.4,.06,1.-exp(-age*.5)))*(.2+2.6*run*run);            // the steeper and the further down the less of it, in drips that grow longer
 float a=clamp(e/max(fwidth(e),1e-4)+.5,0.,1.)*smoothstep(-.5,-.2,n.y);if(a<.004){o=vec4(0.);return;}
 vec2 l=vec2(s,c)*g.x+vec2(c,-s)*g.y;float ys=sin(vHow.w),yc=cos(vHow.w);                                // the lean of the surface, turned as the thing is turned
 n=normalize(n+vec3(l.x*yc+l.y*ys,0.,l.y*yc-l.x*ys)*(1.-.85*steep)*mix(1.,.7,dry)-vec3(0.,.9,0.)*steep*(1.-smoothstep(.0,.03,e)));
 float dark=t.a*(1.-.6*steep),thin=1.-smoothstep(.0,.05,e);
 o=vec4(tone(fogged(goo(ringed(pal(seed,hot),seed,e,hot),dark,n,vW,v,dry,thin,hot,skyShare(vW,n)),vW)),SOLID)*a;
}`;
// ---- In the air: one ribbon for each drop, turned to the camera, from half-way to the older neighbour to half-way to the newer. Its middle line bends as
// the jet does, and the fragment shader makes a round body of it: the drop itself, and the necks towards its neighbours for as long as they hang together.
const JET_VS=`#version 300 es
#if LEVEL==0
#define ROOM 1.9 // room for the strings that wind round it
#elif LEVEL==1
#define ROOM 1.5 // and for where it is lumpy
#else
#define ROOM 1.15
#endif
layout(location=0) in vec2 aPos; // which of the seven cuts across, and which side
layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iP;layout(location=7) in vec4 iHow; // the two ends, and half the width of the neck there (below 0: a tail that ends there); the drop and its radius; its number, how long it is for its width, hot (2: steam, 3 to 4: fire, cold to white-hot), how solid
uniform mat4 uVP;uniform vec3 uEye;uniform float uPx;out vec3 vW;out vec2 vS;flat out vec4 vR,vF;flat out vec3 vEye;out vec3 vSide,vAxis;out float vK;
void main(){
 vec3 e=normalize(uEye-iP.xyz),mid=(iA.xyz+2.*iP.xyz+iB.xyz)*.25,ax=normalize(iB.xyz-iA.xyz+vec3(0.,1e-5,0.));
 float cs=dot(ax,e),l=sqrt(max(1.-cs*cs,0.));vec3 flatAx=l<.05?normalize(cross(e,vec3(.3,.1,1.))):(ax-e*cs)/l; // the way it points as the camera sees it
 float R=iP.w,px=length(uEye-iP.xyz)*uPx,len=R*sqrt(iHow.y*iHow.y*l*l+cs*cs),la=abs(dot(mid-iA.xyz,flatAx)),lb=abs(dot(iB.xyz-mid,flatAx));
 float t=clamp((aPos.x-1.)*.25,0.,1.),s=t<.5?la*(2.*t-1.):lb*(2.*t-1.);
 vec3 at=mix(mix(iA.xyz,iP.xyz,t),mix(iP.xyz,iB.xyz,t),t),way=mix(iP.xyz-iA.xyz,iB.xyz-iP.xyz,t);way-=e*dot(way,e);way=dot(way,flatAx)>.2*length(way)&&l>.05?normalize(way):flatAx;
 float over=px*1.5+.01,q=0.;if(aPos.x<.5)q=-max(len*1.1-la,0.)-over;else if(aPos.x>5.5)q=max(len*1.1-lb,0.)+over;at+=way*q;s+=q;
 vec3 side=normalize(cross(way,e));float wide=max(R,max(abs(iA.w),abs(iB.w)))*(max(iA.w,iB.w)>0.?ROOM:1.15)+px*1.5;
 vW=at+side*(aPos.y*wide);vS=vec2(s,aPos.y*wide);vR=vec4(R,len,iA.w,iB.w);vF=vec4(la,lb,iHow.zw);vSide=side;vAxis=way;vEye=e;vK=iHow.x+(s<0.?s/max(la,1e-3):s/max(lb,1e-3))*.5;gl_Position=uVP*vec4(vW,1.);
}`;
const JET_FS=`#version 300 es
precision highp float;
in vec3 vW;in vec2 vS;flat in vec4 vR,vF;flat in vec3 vEye;in vec3 vSide,vAxis;in float vK;out vec4 o;
${LIGHT}${GOO_LIGHT}
// Half as wide as this the jet is at s along it: the drop, the neck on either side, and the two run together.
float girth(float s){
 float end=s<0.?vF.x:vF.y,neck=s<0.?vR.z:vR.w,k=abs(s)/max(end,1e-3),x=s/(neck>0.?min(vR.y,max(end,1e-3)):vR.y),d=vR.x*sqrt(max(1.-x*x,0.)); // (held by its neighbour it ends where the neck does, or there is a step between a large drop and a small one)
 if(neck==0.)return d;k=min(k,1.);
 float f=neck>0.?mix(max(neck,vR.x*.55),neck,k*k*(3.-2.*k)):-neck*mix(1.-k,sqrt(1.-k),.45),b=vR.x*.6,h=max(b-abs(d-f),0.)/b;return max(d,f)+h*h*b*.25*(neck>0.?1.-k*k:1.);
}
#ifdef ULTRA
uniform float uCut; // above 0: only how far off it is, for the lens in post.js, and only where there is more of it than this
#endif
void main(){
 float s=vS.x,px=fwidth(vS.y),R=girth(s),x=vS.y;
#ifdef ULTRA
 if(uCut>0.&&vF.z>1.5)discard;
#endif
 if(vF.z>2.5){ // fire: it only adds light, but for the soot where it has gone out
  float r=length(vec2(s/vR.y,x/vR.x)),h=vF.z-3.,puff=max(1.-r*r,0.);puff*=.45+1.1*vnoise(vW.xz*9.+vW.y*7.+vK*3.);h=clamp(h*1.25-r*.45,0.,1.);
  vec3 c=mix(mix(vec3(.05,.025,.01),vec3(2.2,.42,.03),smoothstep(0.,.35,h)),mix(vec3(3.,1.35,.18),vec3(3.4,3.,2.),smoothstep(.65,1.,h)),smoothstep(.3,.75,h));
  puff=min(puff*vF.w,1.);o=vec4(tone(c)*puff,puff*mix(.6,.12,smoothstep(0.,.4,h)));return;}
 if(vF.z>1.5){ // steam
  float r=length(vec2(s/vR.y,x/vR.x)),puff=max(1.-r*r,0.);puff*=puff*(.35+1.1*vnoise(vW.xz*3.+vW.y*4.+vK));
  o=vec4(tone(fogged(vec3(.55)*(uSkyCol+uGroundCol*.5+uSunCol*.3),vW)),1.)*min(puff*vF.w,1.);return;}
#if LEVEL<2
 float lump=noiseAt(vec2(vK*2.7,3.)),end=s<0.?vR.z:vR.w,size=mix(vR.x,max(end,0.),clamp(abs(s)/max(s<0.?vF.x:vF.y,1e-3),0.,1.));R*=.7+.5*lump;x-=R*.6*(noiseAt(vec2(vK*1.9,21.))-.5); // uneven, and a little crooked
#endif
 float a=clamp((R-abs(x))/px+.5,0.,1.)*min(R/px*1.6,1.),q=clamp(x/max(R,1e-4),-.995,.995),up=sqrt(1.-q*q),d=max(.004,px*.6),slope=clamp((girth(s+d)-girth(s-d))/(2.*d),-3.,3.),phi=asin(q);
 vec3 n=vSide*q+vEye*up-vAxis*slope;
#if LEVEL==0
 if(end>0.)for(float i=0.;i<2.;i++){ // two thinner strings wind round it, leave it and come back (but not round the big drops: that looks like a knot)
  float f=vK*(2.1+i*1.3)+i*2.4,wide=size*(.6+.85*noiseAt(vec2(vK*.8+i*7.,51.))),r=size*.4*smoothstep(.3,.75,noiseAt(vec2(vK*.9+i*11.,61.)))*clamp(end/vR.x*1.8-.6,0.,1.)+1e-4,xi=(vS.y-wide*sin(f))/r;
  if(abs(xi)<1.+px/r){float cov=clamp((1.-abs(xi))*r/px+.5,0.,1.)*min(r/px*1.6,1.),ui=sqrt(max(1.-xi*xi,0.)),over=a<.5?1.:smoothstep(-.6,.6,(wide*.8*cos(f)+r*ui-R*up)/r);over*=cov;
   n=mix(n,vSide*clamp(xi,-1.,1.)+vEye*ui,over);phi=mix(phi,xi+i*2.+3.,step(.5,over));a=max(a,cov);}
 }
#endif
 a*=vF.w;
#ifdef ULTRA
 if(a<uCut)discard;
#endif
 if(a<.004){o=vec4(0.);return;}
 n=normalize(n);vec3 v=normalize(uEye-vW);
 // Marbled: clouds of olive, drawn out along the way, with dark threads that wind through them.
 float turn=phi*.55+vK*.7,w=noiseAt(vec2(vK*1.3+4.,turn*1.7)),cloud=smoothstep(.42,.8,noiseAt(vec2(vK*.9+w*1.3+9.,turn*1.5+40.))),small=smoothstep(.1,.34,px/max(R,1e-4)),dark=cloud*mix(.27,.5,small);
 if(small<1.)dark+=(1.-small)*(1.-smoothstep(.02,.09+.13*cloud,abs(noiseAt(vec2(vK*2.1+w*2.6,turn*3.1+w*3.3+70.))-.5)))*(.1+.62*cloud); // (the threads fade where they would only flicker)
 dark=min(dark,.6)*smoothstep(.012,.05,vR.x)*(max(vR.z,vR.w)>0.?1.:.6); // (loose drops are paler: half a black one is hard to follow with the eye)
#if LEVEL<2
 if(uGoo.z<-.5&&uGoo.z>-1.5){ // blueberries: bits of skin, and a seed here and there
  vec2 g=vec2(vK*3.1+phi*.8,phi*1.7-vK),k=floor(g),f=g-k-.5-(vec2(h21(k+3.),h21(k+17.))-.5)*.6;float b=h21(k+31.),r=mix(.05,.3,b*b)*(.75+.5*noiseAt(g*3.));dark=max(dark,(.6+.4*h21(k+5.))*step(.3,b)*(1.-smoothstep(r-.03,r+.05+px*2.,length(f*vec2(1.,.6+.8*h21(k+47.))))));}
#endif
#if LEVEL==0
 if(px<.02){ // close up: folds in the surface
  float k0=noiseAt(vec2(vK*7.,phi*1.6+9.)),k1=noiseAt(vec2(vK*7.+.35,phi*1.6+9.)),k2=noiseAt(vec2(vK*7.,phi*1.6+9.35));n=normalize(n+(vAxis*(k0-k1)+vSide*(k0-k2))*1.1*(1.-smoothstep(.008,.02,px)));}
#endif
 float thin=clamp(1.-R/.11,0.,1.)+pow(1.-up,3.);vec3 c=mix(pal(floor(vK),vF.z),pal(floor(vK)+1.,vF.z),smoothstep(.25,.75,fract(vK)));
 o=vec4(tone(fogged(goo(c,dark,n,vW,v,0.,min(thin,1.),vF.z,.95),vW)),SOLID)*a;
}`;
// ---- What the graphics card is given: one row of numbers for each stain and each drop.
function gooBatch(corners,size,most){
 const b={data:new Float32Array(size*most),n:0,vao:null,buf:null,cap:0,size,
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
const stainRows=gooBatch([-.42,-1,.42,-1,-1,-.42,1,-.42,-1,.42,1,.42,-.42,1,.42,1],16,256),jetRows=gooBatch([0,-1,0,1,1,-1,1,1,2,-1,2,1,3,-1,3,1,4,-1,4,1,5,-1,5,1,6,-1,6,1],16,128);
const gooPrograms=[],splatSize=256;let gooTex=null,splatRaw=null,splatFbo=null,splatDone=0,shapeProgs=null,compiling=null;
function warmGoo(n){
 if(!shapeProgs){compiling=gl.getExtension('KHR_parallel_shader_compile');shapeProgs=[GOO_SHAPE,GOO_LEAN].map(f=>program('#version 300 es\nlayout(location=0) in vec2 aPos;void main(){gl_Position=vec4(aPos,0.,1.);}',f,0));}
 return gooPrograms[n]||(gooPrograms[n]=[[STAIN_VS,STAIN_FS],[JET_VS,JET_FS],[VS,COAT_FS]].map(([v,f])=>program(v,f,n)));}
// Makes the shapes: one square for each picture while the menu is up, as soon as the program is ready, or all that are left when they are needed.
function bakeSplats(count){
 if(splatDone>=16||count<16&&compiling&&!shapeProgs.every(q=>gl.getProgramParameter(q.p,compiling.COMPLETION_STATUS_KHR)))return;const N=splatSize*4;
 if(!gooTex){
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
const gooPal=new Float32Array(36);let gooGlow=0,gooBits=0; // how much it shines by itself (the poison one), 1 if there are skins and seeds in it (blueberries), 2 if a stain has every colour (the rainbow)
function gooUniforms(prog){
 lightUniforms(prog);const u=prog.u;
 for(let k=0;k<6;k++)for(let c=0;c<3;c++){gooPal[k*3+c]=gooShade[k%gooShade.length][c];gooPal[18+k*3+c]=hotShade[k%hotShade.length][c];}
 gl.uniform3fv(u['uPal[0]'],gooPal);gl.uniform4f(u.uGoo,gooShade.length,hotShade.length,gooMat===-2?1:-gooBits,gooGlow);if(u.uNow)gl.uniform1f(u.uNow,elapsed);if(u.uPx)gl.uniform1f(u.uPx,1/(scale*density));
 if(u.uSplat){gl.uniform1i(u.uSplat,16);gl.activeTexture(gl.TEXTURE0+16);gl.bindTexture(gl.TEXTURE_2D,gooTex);gl.activeTexture(gl.TEXTURE0);}
}
// ---- Stains. Each is written down once, when it lands, and stays on the graphics card: nothing is done with the old ones from picture to picture.
let stainList=null,stainFirst=null;
function layStain(s){ // the shape for how it came in, how large it is, and where the roof or the wall it lies on ends
 const r=new Float32Array(16),wall=s.wall!==undefined,run=s.run,k=Math.floor(s.seed*7919)%8+(run>.62?8:0),q=s.r*(1.42+.3*hash(s.seed,2,8));
 r.set([s.x,s.y,s.z,s.dir+(hash(s.seed,3,3)-.5)*(run>.62?.3:.9),q*(1+.18*Math.min(run,1.2)),q*(1-.12*Math.min(run,1.2)),s.t,k+(hash(s.seed,4,1)<.5?16:0),
  (s.n%30+.5)/97,+(s.hot||0),wall?s.wall:99,wall?Math.min(s.drip,s.y-.1):s.lay&&(s.lay[0]||s.lay[1])?Math.round((clamp(s.lay[0],-1.9,1.9)+2)*200)*1000+Math.round((clamp(s.lay[1],-1.9,1.9)+2)*200):0,-1e6,1e6,-1e6,1e6]);
 if(s.lay?.edge)r.set(s.lay.edge,12);
 else if(s.y>.3){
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
// ---- The coats.
const coats=[],statueAt=new Float32Array([0,0,0,.6,1,1,1,1,1,1,0,0,0,0,0]); // (statues are not added anew for each picture)
function newCoat(m){
 const c={inst:new Float32Array(19*8),n:0,vao:gl.createVertexArray(),buf:gl.createBuffer(),count:m.coated||m.count}; // a tank's wheels and tracks come last in its mesh and take no goo
 gl.bindVertexArray(c.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo);attribs([[0,3,0],[1,3,3],[2,4,6],[3,2,10]],STRIDE,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,c.buf);attribs([[4,4,0],[5,3,4],[6,4,7],[7,4,11],[8,4,15]],19,1);gl.bindVertexArray(null);coats.push(c);return c;
}
// Goo on the thing that was last added to the mesh m. size: half its width, top: how high the thing is, x,z: where on it (in its own directions),
// dir: which way it flew, n: which drop it was, t: when it landed.
function coat(m,size,top,x,z,dir,n,t,hot,inst=m.inst,from=(m.n-1)*ISTRIDE){
 if(t>elapsed)return; // the replay is back before the hit
 const c=m.coat??=newCoat(m);if((c.n+1)*19>c.inst.length){const g=new Float32Array(c.inst.length*2);g.set(c.inst);c.inst=g;}
 const d=c.inst,o=c.n++*19,r=Math.floor(hash(n,7,3)*32);for(let k=0;k<ISTRIDE;k++)d[o+k]=inst[from+k];
 d[o+7]=t;d[o+8]=size;d[o+9]=top;d[o+15]=x+(hash(n,8,3)-.5)*.35*size;d[o+16]=z+(hash(n,8,4)-.5)*.35*size;d[o+17]=dir;d[o+18]=r+32*(n%30)+(hot===CHEESE?8192:hot?4096:0);
}
const gooCoats={clear(){for(const c of coats)c.n=0;},upload(){for(const c of coats)if(c.n){gl.bindBuffer(gl.ARRAY_BUFFER,c.buf);gl.bufferData(gl.ARRAY_BUFFER,c.inst.subarray(0,c.n*19),gl.DYNAMIC_DRAW);}},draw(){
  let any=false;for(const c of coats)if(c.n){
   if(!any){any=true;gooUniforms(warmGoo(gfx)[2]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);}
   gl.bindVertexArray(c.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,c.count,c.n);}
  if(any){gl.disable(gl.BLEND);gl.useProgram(progMesh.p);}}};
// ---- The jet and everything else that is in the air.
function jet(ax,ay,az,an,bx,by,bz,bn,x,y,z,r,k,long,hot,solid){const o=jetRows.room(),d=jetRows.data;d[o]=ax;d[o+1]=ay;d[o+2]=az;d[o+3]=an;d[o+4]=bx;d[o+5]=by;d[o+6]=bz;d[o+7]=bn;d[o+8]=x;d[o+9]=y;d[o+10]=z;d[o+11]=r;d[o+12]=k;d[o+13]=long;d[o+14]=hot;d[o+15]=solid;}
// A drop on its own, drawn out along u,v,w.
function droplet(x,y,z,u,v,w,r,long,k,hot=0,solid=1){const l=r*long/(Math.hypot(u,v,w)||1);jet(x-u*l,y-v*l,z-w*l,0,x+u*l,y+v*l,z+w*l,0,x,y,z,r,k,long,hot,solid);}
const snapAge=d=>(.5+.4*hash(d.seed,6,2))*(d.hot===CHEESE?2.6:d.hot?.5:1); // how old the jet is when it breaks between a drop and the one before it
let spine=new Float32Array(7*256); // for every drop: where it is, where it is drawn, and how thick it is
const linked=(i,n)=>i>0&&i<n&&drops[i-1].age-drops[i].age<.1; // it came right after the one before it
// One end of the ribbon of drop i, at `at` in the row: half-way to its neighbour j, or, when the jet has snapped there, a tail that shrinks back.
function jetEnd(at,i,j,r){
 const d=jetRows.data,o=i*7,q=j*7,snap=snapAge(drops[Math.max(i,j)]),age=(drops[i].age+drops[j].age)/2,k=age/snap;let f=.5;
 if(k<1)d[at+3]=Math.max(.005,Math.min(spine[o+6],spine[q+6])*.92*Math.sqrt(1-k)); // it holds for long, and then lets go all at once: that is what a liquid does
 else{const gap=Math.hypot(spine[q+3]-spine[o+3],spine[q+4]-spine[o+4],spine[q+5]-spine[o+5])||1;f=Math.max(.5*Math.exp(-(age-snap)*5.5),r*1.05/gap);d[at+3]=-r*.6*Math.exp(-(age-snap)*3);}
 for(let c=0;c<3;c++)d[at+c]=mix(spine[o+3+c],spine[q+3+c],f);
}
function buildJets(){
 jetRows.n=0;const n=drops.length,vent=n&&drops[n-1].age<.09?ventPoint():null;if(spine.length<n*7)spine=new Float32Array(n*14);
 for(const m of mist){const a=1-m.age/m.life;
  if(m.hot===true&&m.n%2){const r=.07+.3*(1-a);droplet(m.x,m.y+m.age*m.age*3,m.z,0,1,0,r,1,m.n,2,.3*a*Math.min(1,m.age*8));continue;}
  droplet(m.x,m.y,m.z,m.vx*.3,m.vy,m.vz*.3,(.008+.02*hash(m.life,3,1))*(.4+.6*a),1.5,m.n,+(m.hot||0));}
 for(let i=0,o=0;i<n;i++,o+=7){const d=drops[i],t=d.age; // it comes out thin, and gathers into drops on the way down
  spine[o]=spine[o+3]=d.x+d.vx*t;spine[o+1]=spine[o+4]=d.y+d.vy*t-gravity*t*t/2;spine[o+2]=spine[o+5]=d.z+d.vz*t;spine[o+6]=d.r*(d.lump?Math.min(1,.45+.75*t):d.big?1:(.85+.7*hash(d.seed,9,9))*Math.min(1,.62+.55*t));}
 for(let i=0,o=0;i<n;i++,o+=7){ // for as long as it hangs together it runs smoothly through the drops
  const w=.6*Math.max(0,1-drops[i].age/.8);if(!w||!linked(i,n)||(!linked(i+1,n)&&!(i===n-1&&vent)))continue;
  for(let c=0;c<3;c++)spine[o+3+c]+=w*((spine[o-7+c]+(i===n-1?vent[c]:spine[o+7+c]))/2-spine[o+c]);}
 for(let i=0,s=0;i<n;i++,s+=7){
  const d=drops[i],x=spine[s+3],y=spine[s+4],z=spine[s+5],vy=d.vy-gravity*d.age,old=clamp((d.age-.35)/.8,0,1),loose=Math.min(1,d.age/.6),v=Math.hypot(d.vx*old,vy,d.vz*old)||1,ux=d.vx*old/v,uy=vy/v,uz=d.vz*old/v; // it points the way it falls
  const wob=1+(d.big?.16:.1)*Math.sin(d.age*(d.big?17:26)+d.seed)*Math.min(1,d.age*3),r=spine[s+6]*wob,long=(d.big?1+.7*(1-loose):1.25+clamp(v*.02,0,.6)+2.1*(1-loose))/wob/wob,l=r*long,back=linked(i+1,n),hot=+(d.hot||0);
  jet(x+ux*l,y+uy*l,z+uz*l,0,x-ux*l,y-uy*l,z-uz*l,0,x,y,z,r,d.seed,long,hot,1);
  const o=(jetRows.n-1)*16;if(linked(i,n))jetEnd(o,i,i-1,r);
  if(back)jetEnd(o+4,i,i+1,r);else if(i===n-1&&vent){const D=jetRows.data;D[o+4]=vent[0];D[o+5]=vent[1];D[o+6]=vent[2];D[o+7]=Math.min(.045,r*.92);}
  if(back){const q=drops[i+1],a=(d.age+q.age)/2-snapAge(q); // the little one that is left over between two
   if(a>0&&hash(q.seed,8,1)<.75)droplet((x+spine[s+10])/2,(y+spine[s+11])/2,(z+spine[s+12])/2,ux,uy,uz,Math.min(r,spine[s+13])*(.25+.25*hash(q.seed,8,2)),1.2+2*Math.exp(-a*9),d.seed+.5,hot);}
 }
 for(const s of splash){ // a drop that is thrown up drags a thread after it, that lets go and is drawn in
  const a=1-s.age/s.life,r=s.r*(.5+.5*a),lag=Math.min(s.age,.11)*Math.max(0,1-s.age*3),v=Math.hypot(s.vx,s.vy,s.vz)||1,l=r*1.4/v;
  jet(s.x+s.vx*l,s.y+s.vy*l,s.z+s.vz*l,0,s.x-s.vx*(l+lag),s.y-(s.vy+gravity*lag/2)*(l+lag),s.z-s.vz*(l+lag),-r*(.45+.4*hash(s.n,6,6)),s.x,s.y,s.z,r,s.n,1.15+Math.min(.9,v*.08),+(s.hot||0),1);}
 if(bird.gush>.03&&!crash)afterburn(bird);
 for(const f of flames)jetFlame(...f);flames.length=0;
}
// On chili: fire round the jet, from the vent and down along the drops that have just left it, as long and as hot as the squeeze is hard. Puffs that move along it, grow and go out.
function afterburn(b){
 const g=b.gush*b.squirm,v=ventPoint(),n=gfx<2?17:10,run=elapsed*14,first=Math.floor(run),len=.4+1.9*g;
 let i=drops.length-1,ax=v[0],ay=v[1],az=v[2],gone=0,dx=0,dy=0,dz=0,l=0;
 const next=()=>{for(;i>=0&&drops[i].hot===true;){const o=i--*7;dx=spine[o+3]-ax;dy=spine[o+4]-ay;dz=spine[o+5]-az;l=Math.hypot(dx,dy,dz);if(l>.02&&l<3)return true;}return false;};
 if(!next())return;
 const row=[];
 for(let k=0;k<n;k++){const at=(k+run-first)/n,d=len*at*(.55+.45*at);
  while(d>gone+l){gone+=l;ax+=dx;ay+=dy;az+=dz;if(!next())return burn(row,b,g);}
  row.push([(d-gone)/l,ax,ay,az,dx,dy,dz,l,at,first-k]);}
 burn(row,b,g);
}
// The jetpack: the same fire from a nozzle at p towards q.
const flames=[];
function jetFlame(p,q,g){
 const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],l=Math.hypot(dx,dy,dz)||1,n=gfx<2?9:6,run=performance.now()/1000*19,first=Math.floor(run);
 for(let k=n-1;k>=0;k--){const at=(k+run-first)/n,f=at*(.55+.45*at)*(.85+.3*hash(first-k,1,9)),off=.035*at,id=first-k;
  droplet(p[0]+dx*f+off*(hash(id,2,9)-.5),p[1]+dy*f+off*(hash(id,3,9)-.5),p[2]+dz*f+off*(hash(id,4,9)-.5),dx/l,dy/l,dz/l,.044-.016*at,1.9,hash(id,5,9)*9,3+.999*clamp(.8-.62*at,0,1),(1-at**3)*(.55+.25*g));}
}
function burn(row,b,g){
 for(let k=row.length-1;k>=0;k--){const [f,x,y,z,dx,dy,dz,l,at,id]=row[k],wide=.03+.13*g*at+.055*g,off=.12*at*g;
  droplet(x+dx*f+off*(hash(id,1,8)-.5),y+dy*f+off*(hash(id,2,8)-.5),z+dz*f+off*(hash(id,3,8)-.5),dx/l,dy/l,dz/l,wide*(.8+.5*hash(id,4,8)),1.7-.5*at,hash(id,5,8)*9,3+.999*clamp(1.12-1.15*at+.2*(g-.6),0,1),(1-at*at)*(.35+.55*g));}
}
const gooJets={clear(){},upload(){buildJets();if(jetRows.n)jetRows.send();},draw(){
  if(!jetRows.n)return;const p=warmGoo(gfx)[1];gooUniforms(p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);if(p.u.uCut)gl.uniform1f(p.u.uCut,0);jetRows.draw();gl.disable(gl.BLEND);
  if(p.u.uCut&&state!=='play'){ // where the lens of Ultra blurs (focus() in post.js) it must know how far off the jet is, or it takes it for the sky behind it
   gl.uniform1f(p.u.uCut,.4);gl.colorMask(false,false,false,false);gl.depthMask(true);jetRows.draw();gl.depthMask(false);gl.colorMask(true,true,true,true);}
  gl.useProgram(progMesh.p);}};
// For the rehearsal (gl.js): one stain, one drop or one coat, where nobody sees it. What is in the picture already needs no trial.
function gooTrial(k,[x,y,z]){
 if(k===2){if(coats.some(c=>c.n))return;coat(M.statue,1,5,0,0,0,0,elapsed-3,false,[x,y,z,0,1,1,1,1,1,1,0,0,0,0,0],0);gooCoats.upload();gooCoats.draw();gooCoats.clear();return;}
 const rows=k?jetRows:stainRows;if(rows.n)return;
 if(k)jet(x,y,z,0,x,y+1,z,0,x,y,z,.1,1,1,0,1);else rows.data.set([x,y,z,0,1,1,elapsed-5,0,.01,0,99,0,-1e6,1e6,-1e6,1e6],rows.room());
 rows.send();(k?gooJets:gooStains).draw();rows.n=0;
}
