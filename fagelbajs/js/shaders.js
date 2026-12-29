'use strict';
// The shaders: what the graphics card works out for every corner and every pixel. Each graphics level gets a build of its own
// (program() in gl.js puts LEVEL first: 0 Snygg, 1 Snabb, 2 Snabbast), so a level never pays for what only another one shows.
// ---- What all of them share: the sun and its shadows, the light from the sky, the haze and how the picture is developed.
const LIGHT=`
uniform vec3 uSun,uSunCol,uSkyCol,uGroundCol,uFogCol,uFogSun,uZenith,uAir,uEye;uniform vec2 uHaze,uClouds;uniform float uTime,uTexel,uWet;
uniform highp sampler2DShadow uShadow;uniform mat4 uLight;uniform sampler2D uOpen,uNoise;
#if LEVEL<2
uniform highp sampler2DShadow uShadowFar;uniform mat4 uLightFar;
#endif
#if LEVEL==0
// The near shadow map once more, read as plain depths. uFit: how much of the map one metre is, across, along and in depth, and how wide the sun is
// (metres of soft edge to each side for every metre up to what throws the shadow). uFitFar: the same for the far map, and the size of one of its pixels.
uniform highp sampler2D uDepth;uniform vec4 uFit,uFitFar;
// Points in a disc whose places along any line are as evenly spread as they can be, so that a soft edge has no steps in it.
#ifdef ULTRA
#define DISC 24
const vec2 disc[24]=vec2[24](vec2(-.17,-.11),vec2(.24,-.08),vec2(-.14,.23),vec2(.25,.27),vec2(.01,-.40),vec2(-.53,-.10),vec2(-.06,.54),vec2(.46,-.32),vec2(.55,.12),vec2(-.34,-.46),vec2(-.51,.30),vec2(.15,-.71),vec2(.38,.63),vec2(-.27,.79),vec2(-.83,-.27),vec2(-.86,.18),vec2(.79,-.38),vec2(-.57,-.66),vec2(.87,.06),vec2(-.65,.59),vec2(.48,-.73),vec2(-.15,-.87),vec2(.73,.50),vec2(.17,.88));
#else
#define DISC 12
const vec2 disc[12]=vec2[12](vec2(.22,-.12),vec2(-.27,-.22),vec2(-.25,.30),vec2(.26,.40),vec2(.49,-.57),vec2(.76,-.16),vec2(.02,-.80),vec2(-.81,-.06),vec2(-.54,-.61),vec2(-.61,.55),vec2(.70,.45),vec2(.04,.85));
#endif
#endif
#ifdef SPOT
uniform vec3 uSpotPos,uSpotDir;uniform float uSpot;
#endif
// A random number for every whole step of p. It stays random far from the middle of the city, where the usual sine and fract tricks run out of digits.
float h21(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// Soft random hills between 0 and 1, one for every whole step of p, from a small picture made once (noiseTex in gl.js): a look in a picture costs a
// quarter of working them out, and far away it settles on the average by itself. noiseAt is for places inside an if, where the card can't tell how far away it is.
float vnoise(vec2 p){return texture(uNoise,p*(1./64.)).r;}
float noiseAt(vec2 p){return textureLod(uNoise,p*(1./64.),0.).r;}
// Edges without jaggies or flicker. fw is how much of x one pixel covers. band: the share of the pixel that lies in the first w of every
// whole step (stripes, windows, slabs); cover: the share that lies between a and b. Far away both settle on the average by themselves.
float band(float x,float w,float fw){float a=x-fw*.5,b=x+fw*.5;return (floor(b)*w+min(fract(b),w)-floor(a)*w-min(fract(a),w))/fw;}
float cover(float x,float a,float b,float fw){return clamp((min(x+fw*.5,b)-max(x-fw*.5,a))/fw,0.,1.);}
#ifdef ULTRA
// How much of the light at this pixel comes straight from the sun, 0 to 1. Whoever adds up sun and sky says it here (litBy, surf); what nobody has said
// anything about counts as all sun. It ends up in alpha, and post.js darkens corners only in the rest: shade in a sunny place looks like dirt.
float direct=1.;
void sunShare(vec3 sky,vec3 all){direct=clamp(1.-dot(sky,vec3(1.))/max(dot(all,vec3(1.)),1e-4),0.,1.);}
#endif
// How much of the sun gets to a place, 0 to 1. n: the way the surface faces, which must be towards the sun (whoever asks checks that first: it saves the taps).
#if LEVEL==0
// Sharp where a shadow starts and softer the further it is from what throws it, as from a sun that is a disc and not a point. Five taps settle most of the
// picture: all in the sun or all in the shade. Only along the edges do we look closer at how far up it is to what is in the way, and filter as wide as that asks for.
float shadow(vec3 wp,vec3 n){
 vec4 lp=uLight*vec4(wp+n*.04,1.);vec3 c=lp.xyz*.5+.5,m=mat3(uLight)*n/uFit.xyz;float edge=max(abs(lp.x),abs(lp.y)),s=1.;
 vec2 k=clamp(m.xy/max(-m.z,.2),-4.,4.); // how fast the surface falls away from the sun: a tap beside the point is held up against the surface there
 if(edge<.985){
  float z=c.z-(.02+dot(abs(k),uTexel/uFit.xy))*uFit.z,R=uFit.w*48.;vec2 a=vec2(.92,.38)*R,b=vec2(-a.y,a.x);
#define SUNNY(o) textureLod(uShadow,vec3(c.xy+(o)*uFit.xy,z+dot(k,o)*uFit.z),0.)
#define ABOVE(o) ((z-textureLod(uDepth,c.xy+(o)*uFit.xy,0.).r)/uFit.z+dot(k,o))
  float mid=SUNNY(vec2(0.));vec4 up=vec4(ABOVE(a),ABOVE(b),ABOVE(-a),ABOVE(-b)); // metres up to what is in the way, less than nothing where the way is clear
  if(mid<.01&&all(greaterThan(up,vec4(0.))))s=0.;
  else if(mid<.99||any(greaterThan(up,vec4(0.)))){
   a=(a+b)*.35;b=vec2(-a.y,a.x);vec4 in4=vec4(ABOVE(a),ABOVE(b),ABOVE(-a),ABOVE(-b)); // four more half way in
   // Something low only counts close by: its own soft edge is narrow.
   vec4 w=step(0.,up)*min((up*uFit.w+.06)/R,1.),v=step(0.,in4)*min((in4*uFit.w+.06)/(.5*R),1.);w*=w;v*=v;float all4=dot(w+v,vec4(1.));s=mid;
   if(all4>.05){float r=min((dot(up,w)+dot(in4,v))/all4*uFit.w,R),t=0.;vec2 o=vec2(.055,.02);
    if(r<.1)s=.25*(SUNNY(o)+SUNNY(-o)+SUNNY(vec2(-o.y,o.x))+SUNNY(vec2(o.y,-o.x)));
    else{for(int i=0;i<DISC;i++)t+=SUNNY(disc[i]*r);s=t/float(DISC);s*=s*(3.-2.*s);}}
  }
 }
 if(edge>.9){ // further off, the coarser map
  vec3 q=(uLightFar*vec4(wp+n*.1,1.)).xyz*.5+.5;float z=q.z-(.05+1.4*dot(abs(k),uFitFar.w/uFitFar.xy))*uFitFar.z;vec2 o=vec2(.75,.3)*uFitFar.w,e=k*uFitFar.z/uFitFar.xy;
#define FAR(o) textureLod(uShadowFar,vec3(q.xy+(o),z+dot(e,o)),0.)
  s=mix(s,.25*(FAR(o)+FAR(-o)+FAR(vec2(-o.y,o.x))+FAR(vec2(o.y,-o.x))),smoothstep(.9,.98,edge));}
 return s;
}
#else
float shadow(vec3 wp,vec3 n){
 vec4 lp=uLight*vec4(wp+n*.12,1.);vec3 c=lp.xyz*.5+.5;float edge=max(abs(lp.x),abs(lp.y));
#if LEVEL==2
 return max(texture(uShadow,vec3(c.xy,c.z-.0006)),clamp(edge*12.5-11.25,0.,1.));
#else
 float s=1.;if(edge<.99)s=texture(uShadow,vec3(c.xy,c.z-.0005));
 if(edge>.88){vec3 q=(uLightFar*vec4(wp+n*.35,1.)).xyz*.5+.5;s=mix(s,texture(uShadowFar,vec3(q.xy,q.z-.0005)),smoothstep(.88,.98,edge));} // further off, the coarser map
 return s;
#endif
}
#endif
// How much of the sky a place sees, from the table that openSky() in city.js fills in: four heights above the street in four channels.
// Snygg also notes what the sunlit walls and streets round about throw back (sunBounce() in city.js), for skyLight() to use: up, two sides, and from below.
#if LEVEL==0
uniform sampler2D uBounce;vec4 bounce=vec4(0.);
#endif
float skyShare(vec3 wp,vec3 n){
 vec2 at=(wp.xz+n.xz*2.65)*(1./672.);vec4 t=texture(uOpen,at); // the table starts over after sixteen blocks
 vec4 k=clamp((wp.y+n.y*.5)*vec4(1./6.,1./8.,1./14.,1./20.)-vec4(0.,.75,1.,1.4),0.,1.);float open=t.x+dot(k,vec4(t.yzw,1.)-t); // from one height to the next, and all of it above the roofs
#if LEVEL==0
 bounce=texture(uBounce,at)*vec4(vec3((1.-open)/(1.04-t.x)),1./(1.+.05*max(wp.y,0.))); // (higher up there is less of the other houses to see)
#endif
 return open;
}
// The sky without its clouds. Haze fades to it, so that what is far away melts into the sky right behind it.
vec3 air(vec3 d){
#if LEVEL==2
 return uFogCol;
#else
 return mix(uFogCol,uFogSun,smoothstep(-.15,1.,dot(d,uSun))); // golden towards the sun, cool on the other side
#endif
}
// (Upwards the red of the horizon goes first and the blue last: gold, pale, turquoise and then blue, as in a real evening, and not grey in between.)
vec3 skyBase(vec3 d){float y=1.-max(d.y,0.),q=y*y;return mix(uZenith,air(d),vec3(q*q,q*y,q));}
// The clouds in front of the sky c in the direction d, from the picture of the dome (CLOUD_FS). s: how close to the sun, blur: 0 sharp, and up for rough surfaces.
#if LEVEL<2||defined SKY
uniform sampler2D uDome;
vec3 cloudy(vec3 c,vec3 d,float s,float blur){
 vec2 u=d.xz/(1.+max(d.y,0.));vec4 k=textureLod(uDome,u*.5+.5,blur);float rise=smoothstep(.0,.16,d.y);
#ifdef SKY
 k.g=smoothstep(.12,.88,k.g+(.6*noiseAt(u*38.+uTime*.03)+.4*noiseAt(u*91.-uTime*.05)-.5)*3.*k.g*(1.-k.g)); // frayed edges that never quite stand still
#endif
 vec3 lit=uSunCol*.32+uSkyCol*.2,shade=mix(uFogCol,uSkyCol,.5)*.5+uSunCol*.04;
 c=mix(c,lit*.8+uFogCol*.2,k.a*.45*rise);
 return mix(c,mix(shade,lit,k.r)+uSunCol*(.5*k.b*pow(s,12.)),k.g*rise);
}
#endif
// Haze thickens with ground distance, not altitude: slowly on the way (uAir: how fast, for each colour, since blue is the first to be lost and to come back from the
// air itself), and then like a wall just before the last houses that are drawn (uHaze.x: one over the square of where that is). uHaze.y: how much the mist keeps to the streets.
vec3 hazeAt(vec3 v,float y){ // how much of it there is on the way v to something y metres up
 float d=dot(v.xz,v.xz)+.12*v.y*v.y,k=min(d*uHaze.x,1.);k*=k;k*=k;
#if LEVEL==2
 float h=d*uAir.y;h/=1.+h; // (all colours alike)
#else
 vec3 h=d*uAir;h/=1.+uHaze.y*max(y,0.)+h;
#endif
 return vec3(k+h*(1.-k));}
vec3 fogged(vec3 c,vec3 wp){vec3 v=wp-uEye;return mix(c,skyBase(normalize(v)),hazeAt(v,wp.y));}
// The sun as it gets to a surface that may be turned away from it, under the shadows of the drifting clouds.
float sunAt(vec3 wp,vec3 n){
#if LEVEL<2
 if(dot(n,uSun)<=0.)return 0.;
#endif
#if LEVEL==0
 return shadow(wp,n)*(1.-uClouds.y*smoothstep(.56,.78,noiseAt(wp.xz*.011+uTime*.012)));
#else
 return shadow(wp,n);
#endif
}
// Light that does not come straight from the sun. From above it is the colour of the sky, from below what the ground throws back, and the half of the
// sky where the sun stands is brighter than the other: that is what gives a wall in the shade its shape. On top of that comes the warm light from what the sun
// does reach nearby: walls across the street, and the street itself.
vec3 skyLight(vec3 n,float open){
 vec3 c=mix(uGroundCol,uSkyCol,n.y*.5+.5)*(.16+.84*open)*(1.+.34*dot(n.xz,uSun.xz));
#if LEVEL==0
 vec2 away=max(-n.xz*sign(uSun.xz),0.);
 c+=uSunCol*vec3(.4,.35,.29)*(bounce.x*.4*max(n.y,0.)+dot(bounce.yz,away)*.31+bounce.w*uSun.y*.17*(1.-n.y));
#endif
 return c;
}
// spec: how bright the reflection of the sun is, shine: how small and sharp. open: how much of the sky is seen.
vec3 litBy(vec3 alb,vec3 n,vec3 wp,float spec,float shine,float open){
 float sh=sunAt(wp,n);
 vec3 c=alb*(skyLight(n,open)+uSunCol*(max(dot(n,uSun),0.)*sh));
 if(spec>0.){vec3 h=normalize(normalize(uEye-wp)+uSun);c+=uSunCol*spec*pow(max(dot(n,h),1e-4),shine)*sh;}
#ifdef SPOT
 // A searchlight: a real light with a soft-edged cone and inverse-square falloff, so it is a bright pool close by
 // and fades with distance. In daylight it hardly shows next to the sun, at night it lights up the street.
 if(uSpot>0.){vec3 L=uSpotPos-wp;float d=length(L);L/=d;float cone=smoothstep(.972,.993,dot(-L,uSpotDir));
  c+=alb*vec3(1.,.95,.82)*uSpot*cone*max(dot(n,L),0.)*900./(400.+d*d);}
#endif
#ifdef ULTRA
 sunShare(alb*skyLight(n,open),c);
#endif
 return c;
}
vec3 lit(vec3 alb,vec3 n,vec3 wp,float spec){return litBy(alb,n,wp,spec,60.,skyShare(wp,n));}
#if LEVEL==0
// What a window or a car door reflects: the sky, and under it a made-up row of roofs.
vec3 mirror(vec3 r){
 float az=atan(r.x,r.z)*6.,c=floor(az),top=.04+.34*h21(vec2(c,3.));
 vec3 s=skyBase(r);if(r.y>.0)s=cloudy(s,r,max(dot(r,uSun),0.),0.);
 return mix(mix(uFogCol,uSkyCol,.5)*(.16+.2*h21(vec2(c,9.))),s,smoothstep(top-.02,top+.02,r.y))+uSunCol*5.*pow(max(dot(r,uSun),1e-4),900.);
}
#endif
// A surface with a finish, by the same rules for everything that is not plain matt: rough 0 (a mirror) to 1 (chalk), metal 0 or 1, v towards the eye.
// The sun's highlight is as wide as the surface is rough, and the flatter a surface is seen the more it mirrors what is around it.
// alb is what the thing is really painted with, in linear light: asphalt .05, grass .06, brick .15, concrete .3, white paint .75.
vec3 surf(vec3 alb,vec3 n,vec3 wp,vec3 v,float rough,float metal,float open){
#if LEVEL==0
 float sh=sunAt(wp,n);
 float a=max(rough*rough,.02),a2=a*a,nv=max(dot(n,v),.02),nl=max(dot(n,uSun),0.);vec3 h=normalize(v+uSun);float nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.,e=1.-max(dot(v,h),0.),e2=e*e;
 vec3 f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*(e2*e2*e);
 vec3 c=alb*(1.-metal)*(skyLight(n,open)+uSunCol*(nl*sh)); // what goes in and comes out again in all directions
 c+=uSunCol*F*min(a2/(d*d)*.5/mix(2.*nl*nv,nl+nv,a),40.)*nl*sh;                           // the sun's highlight
 vec3 r=reflect(-v,n),far=mix(uGroundCol,uSkyCol,r.y*.5+.5),env=rough<.6?mix(mirror(r),far,smoothstep(.0,.6,rough)):far;
 float g=1.-nv,g2=g*g;env*=(f0+(max(vec3(1.-rough),f0)-f0)*(g2*g2*g))*(.22+.78*open); // and what it mirrors
#ifdef ULTRA
 sunShare(alb*(1.-metal)*skyLight(n,open)+env,c+env);
#endif
 return c+env;
#else
 float shine=2./max(rough*rough*rough*rough,.0008),edge=1.-max(dot(n,v),0.);edge*=edge;
 vec3 f0=mix(vec3(.04),alb,metal);return litBy(alb*(1.-metal*.6),n,wp,min(.12*shine*mix(.04,.7,metal),2.),min(shine,400.),open)+uSkyCol*(f0*.8*metal+(1.-rough)*.5*edge*edge)*open;
#endif
}
#ifdef ULTRA
// Ultra develops the finished picture afterwards (post.js), so here the light is only squeezed to fit between 0 and 1, which can be undone. That way the
// edges are smoothed by what the eye sees: one drop of sunlight among four does not make the whole pixel white.
vec3 tone(vec3 c){c=min(max(c,0.),60.);return c/(1.+max(c.r,max(c.g,c.b)));}
#else
// The picture is developed like film. In: the light in the scene, linear. Out: what the screen shows, its own curve included. First a little of every colour spills
// into the others, so that what is very bright bleaches to white and never turns neon (Snabbast skips that). Then the curve: deep but not empty in the shade, steep
// through the middle, and a long roll-off up to white. As in real film each colour has a slightly different one: that is what makes the shade cool and the light warm.
vec3 tone(vec3 c){
 c=max(c,0.);
#if LEVEL<2
 c=c*.95+dot(c,vec3(1./60.));
#endif
 vec3 s=sqrt(c);return min(c*(vec3(227.9,106.1,50.98)*s+vec3(32.28,23.97,21.75))/(s*((vec3(229.4,106.8,51.56)*s+vec3(2.542,8.649,12.06))*s+vec3(65.51,34.11,20.98))+1.),1.);
}
#endif
`;
// ---- Everything solid
const VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;layout(location=3) in vec2 aAux;
layout(location=4) in vec4 iPos;layout(location=5) in vec3 iScale;layout(location=6) in vec4 iCol;layout(location=7) in vec4 iAnim;layout(location=8) in vec4 iHit;
uniform mat4 uVP;
out vec3 vW,vN,vL,vS;out vec4 vC;flat out float vSeed;out float vA;flat out vec4 vHit,vHow; // (the last two only for COAT_FS in goo.js)
vec3 rotX(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
// People (material 8 and up): one figure for everybody. The material is a number that says what somebody wears; outfit() in folk.js makes it and tells what the bits
// mean, and figure() what the corners carry. What isn't worn shrinks to a point. The rest gets its colour and is bent at hips, knees, ankles, shoulders and elbows.
const vec3 SKIN[8]=vec3[8](vec3(.6,.36,.26),vec3(.53,.3,.2),vec3(.45,.24,.15),vec3(.35,.175,.1),vec3(.25,.12,.066),vec3(.165,.078,.044),vec3(.1,.047,.028),vec3(.056,.027,.018));
const vec3 HAIR[8]=vec3[8](vec3(.011,.0095,.009),vec3(.034,.018,.011),vec3(.085,.042,.02),vec3(.29,.18,.08),vec3(.46,.33,.17),vec3(.2,.055,.018),vec3(.33,.32,.31),vec3(.15,.085,.04));
const vec3 LEGS[16]=vec3[16](vec3(.024,.043,.09),vec3(.06,.1,.18),vec3(.17,.24,.34),vec3(.012,.013,.016),vec3(.04,.042,.048),vec3(.15,.155,.16),vec3(.36,.28,.18),vec3(.2,.155,.095),vec3(.012,.018,.045),vec3(.06,.07,.035),vec3(.62,.6,.55),vec3(.09,.05,.03),vec3(.16,.02,.032),vec3(.3,.085,.03),vec3(.42,.16,.2),vec3(.04,.15,.15));
const vec3 EXTRA[8]=vec3[8](vec3(.016,.016,.018),vec3(.02,.03,.075),vec3(.36,.035,.028),vec3(.14,.065,.03),vec3(.56,.5,.38),vec3(.55,.3,.03),vec3(.035,.13,.07),vec3(.06,.2,.38));
void folk(inout vec3 p,inout vec3 n,out vec3 c,out vec3 what){
 int w=int(iCol.a+.5)-8,slot=int(aCol.a+.5),part=int(aAux.x+.5),fin=int(aAux.y+.5),head=w>>10&7,low=w>>13&3,bag=w>>16&3,shut=w>>21&1;
 float kind=2.;bool bandsman=(w&8128)==4736;vec3 skin=SKIN[w&7];c=iCol.rgb; // kind: 1 skin, 2 cloth, 3 hair, 4 leather and the like
 if(fin>0&&!(fin<4?head==fin:fin==4?head==7:fin==5?head==5:fin==6?low>1:bag==fin-6)){p=vec3(0.,1.,0.);what=vec3(0.);return;}
 if(slot==1||slot==3&&(w>>15&1)==1||slot==4&&low>1||slot==5&&low>0){c=skin;kind=1.;}
 else if(slot==4||slot==5||(slot==8||slot==12)&&low<3)c=LEGS[w>>6&15];
 else if(slot==6){int k=(w*7>>4)&7;c=k<3&&!bandsman?vec3(.55,.54,.5):k<5||bandsman?vec3(.016):k<6?vec3(.12,.06,.03):k<7?vec3(.3,.04,.03):vec3(.05,.08,.16);kind=4.;}
 else if(slot==7){if(head==4||(head==3||head==7)&&p.y>1.69)c=EXTRA[w>>18&7];else if(head==6){c=skin;kind=1.;}else if(head!=5){c=HAIR[w>>3&7];kind=3.;}}
 else if(slot==9){c=EXTRA[w>>18&7];kind=fin>6?4.:2.;}
 else if(slot==10){c=HAIR[w>>3&7];kind=3.;}
 what=vec3(float(slot),kind,aCol.r);
 if(slot==7){vec3 m=vec3(0.,1.69,-.012); // the dome on the head, fitted: a cap sits close, a woolly hat is high, a hood is wide, and a bald head has none
  p=m+(p-m)*(head==4?vec3(1.06,p.y>1.7?bandsman?2.4:1.38:.8,1.05):head==5?vec3(1.26,1.17,1.22):head==6?vec3(.93,.93,.93):head==7?vec3(1.04,1.3,1.04):head==3?vec3(1.03,1.03,1.03):head==0?vec3(1.02,1.,1.02):vec3(1.04,1.04,1.05));}
 float slim=float(w>>22&1),bend=aCol.g,run=smoothstep(.6,.85,iAnim.y),fast=clamp((iAnim.y-.85)/.35,0.,1.),A=mix(iAnim.y*.58,.45+.09*fast,run),side=part==3?-1.:1.;
 if(part==0)p.x*=1.-slim*(.13*smoothstep(1.25,1.42,p.y)+.09*(1.-smoothstep(0.,.1,abs(p.y-1.14)))-.04*(1.-smoothstep(0.,.12,abs(p.y-.9))));
 else if(part==3||part==4)p.x-=side*slim*.024;
 // The legs. h: how far back the thigh is, k: how much the knee is bent, first of the left leg and then of the right.
 float fall=smoothstep(.15,1.3,iAnim.z),up=max(abs(iAnim.w),.92*fall);
 // Running is a step of its own, not a longer walk: the knee gives under the weight, the thigh swings through high with the heel up, and both feet are off the ground in between. The numbers are fitted so
 // that the foot that carries stays within a centimetre of the ground and goes back as fast as the runner goes forwards (strideOf() in walkers.js gives the pace).
 vec2 f=vec2(iAnim.x,iAnim.x+3.1416),s=A*sin(f),h=s-.02,k=.05+2.6*A*pow(max(-cos(f+.6),0.),vec2(1.4))*step(.01,A);float glide=0.;
 if(run>0.){vec2 st=max(cos(f+.03),0.),li=max(-cos(f-.8),0.);st*=st*st;li*=sqrt(li);h=mix(h,s-.08-.31*st-mix(.38,.6,fast)*li,run);k=mix(k,.15+.62*st+(1.35+.35*fast)*max(-cos(f+.1),0.),run);glide=-.049-.019*cos(2.*f.x);}
 h+=fall*vec2(.05,-.2);k+=fall*vec2(.1,.5);
 vec2 reach=.42*cos(h)+.48*cos(h+k);float sink=mix(max(reach.x,reach.y)-.9,glide,run);
 if(part==1||part==2){float hip=part==1?h.x:h.y,knee=(part==1?k.x:k.y)*bend;
  if(aCol.b>.5){float a=mix(-.72*(hip+knee),1.2,fall);p.y-=.08;p=rotX(p,a);n=rotX(n,a);p.y+=.08;}
  p.y-=.48;p=rotX(p,knee);n=rotX(n,knee);p.y-=.42;p=rotX(p,hip);n=rotX(n,hip);p.y+=.9;
 }else if(part==6){p.z*=1.+bend*A*.75;p.z+=bend*.12*(h.x+h.y)*(1.-.6*run);}
 else{
  if(part>2&&part<5){ // the arms swing against the legs; running they are bent, and both go up to throw or to catch a fall
   float a=-mix(1.05,1.25,run)*(part==3?s.x:s.y)+.32*run,e=-mix(.2+.7*A,1.9,run),u=part==3&&iAnim.w<0.?.92*fall:up;
   if(part==4&&shut==1&&u<.05&&run<.5){a=-.42;e=-1.85;}
   a-=2.7*u;e*=1.-.75*u;if(u>.05&&u<.3)e-=.55; // (a little up: both hands on the pram)
   p.y-=1.14;p=rotX(p,e*bend);n=rotX(n,e*bend);p.y-=.28;p.x-=side*.2;p=rotX(p,a);n=rotX(n,a);
   float z=side*mix(.05,-.3,u*step(.3,u)),cz=cos(z),sz=sin(z);p.xy=vec2(p.x*cz-p.y*sz,p.x*sz+p.y*cz);n.xy=vec2(n.x*cz-n.y*sz,n.x*sz+n.y*cz);p.x+=side*.2;p.y+=1.42;
  }
  if(part==5){ // the head looks where it goes, up when the arms are up, and about a little when its owner stands still
   float a=-.5*up,y=(1.-step(.01,A))*.6*sin(iAnim.x*.06+float(w&63)),cy=cos(y),sy=sin(y);
   p.y-=1.56;p=rotX(p,a);n=rotX(n,a);p.y+=1.56;p.xz=vec2(p.x*cy+p.z*sy,p.z*cy-p.x*sy);n.xz=vec2(n.x*cy+n.z*sy,n.z*cy-n.x*sy);}
  float high=clamp((p.y-.9)*2.6,0.,1.),t=(.025+.09*A+.13*run-.1*up*step(.3,up))*high,y=.42*s.x*high,cy=cos(y),sy=sin(y); // the trunk leans into the walk and twists
  if(part==5){t*=.55;y*=.2;cy=cos(y);sy=sin(y);p.z+=.62*t*.8;}
  p.y-=.9;p=rotX(p,t);n=rotX(n,t);p.y+=.9;p.xz=vec2(p.x*cy+p.z*sy,p.z*cy-p.x*sy);n.xz=vec2(n.x*cy+n.z*sy,n.z*cy-n.x*sy);
 }
 p.y+=sink;p.x-=.02*cos(iAnim.x)*min(A*2.4,1.);
}
// A tank (material -3): iScale holds how much the hull leans, how burnt it is and how far the aerials bend, iAnim how many links each track has gone or how high the gun points and how far it has
// slid back, then the pitch and how open the hatches are. What the parts are is told in tank.js, and so is what the corners carry. The wheels stay on the ground when the hull rocks. (The axles are GUN and HATCH there.)
void gear(inout vec3 p,inout vec3 n,out vec3 s,out vec3 c){
 int part=int(aAux.x+.5);float d=aPos.x<0.?iAnim.x:iAnim.y,a=0.;vec2 at=vec2(0.);s=vec3(aAux.y,aCol.xy);c=vec3(aCol.b,iScale.y,part>6?aPos.x<0.?iCol.r:iCol.g:0.);
 if(part==1)p.z-=iAnim.y;
 if(part==1||part==2){a=-iAnim.x;at=vec2(2.1,1.15);}
 else if(part>2&&part<6){a=-1.9*iAnim.w;at=part==3?vec2(2.58,-.75):part==4?vec2(2.58,-.63):vec2(1.64,1.5);}
 else if(part==6){float k=p.y-2.6;p.z-=iScale.z*k*k;}
 else if(part==7){s.y-=d;s.z=3.;}
 else if(part==8){p.yz+=aCol.yz*fract(d);s.y=aCol.r-floor(d);s.z=aCol.a;c.r=.8;}
 else if(part==9){a=d/aCol.a;s.yz=vec2(aCol.r*cos(a)+aCol.g*sin(a),aCol.g*cos(a)-aCol.r*sin(a));a=0.;}
 if(a!=0.){p.yz-=at;p=rotX(p,a);n=rotX(n,a);p.yz+=at;}
 if(part<7){float x=sin(iScale.x),y=cos(iScale.x);p.xy=vec2(p.x*y-p.y*x,p.x*x+p.y*y);n.xy=vec2(n.x*y-n.y*x,n.x*x+n.y*y);p=rotX(p,iAnim.z);n=rotX(n,iAnim.z);}
}
void main(){
 vec3 p=aPos*iScale,n=aNor,c0,what;float part=aAux.x;bool one=iCol.a>7.5,car=iCol.a>5.5&&iCol.a<6.5,tank=iCol.a<-2.5,dress=iCol.a>3.1&&iCol.a<3.5,made=iCol.a>2.1&&iCol.a<2.4;
 if(dress||made)part=0.;
 if(one){p=aPos;folk(p,n,c0,what);p*=iScale;}
 else if(tank){p=aPos;gear(p,n,what,c0);part=0.;}
 else if(car){if(aAux.y==7.&&iAnim.w<.5)p=vec3(0.,.5,0.);} // only taxis have a sign on the roof
 else if(part<0.){ // the edges of a house (houseMesh() in houses.js): iAnim.y is how high the wall round the roof is, iAnim.w how far the cornice sticks out
  p.xz+=(1.-2.*aPos.xz)*(part>-2.5?.3:part>-4.5?-iAnim.w:0.);p.y+=part<-3.5?-.35:part<-1.5&&part>-2.5?0.:iAnim.y;
 }
 vL=p;
 if(part>4.5&&!one&&!car)p.z+=(part>5.5?-1.:1.)*sin(iAnim.x)*iAnim.y*(aAux.y-p.y); // the legs of a dog
 else if(part>.5&&!one&&!car){ // limbs swing around their own pivot height
  float a=((part<1.5||part>3.5)?1.:-1.)*sin(iAnim.x)*iAnim.y;
  if(part>2.5)a=a*.8-2.7*iAnim.w;
  p.y-=aAux.y;p=rotX(p,a);n=rotX(n,a);p.y+=aAux.y;
 }
 if(iAnim.z!=0.&&!tank){p=rotX(p,iAnim.z);n=rotX(n,iAnim.z);}
 float s=sin(iPos.w),c=cos(iPos.w);
 vW=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iPos.xyz;
 vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
 vS=iScale;vHit=iHit;vHow=vec4(iCol.rgb,iPos.w);vSeed=iAnim.x;vA=part<.5&&aAux.y>0.?aAux.y:1.; // see-through amount, only used by the veil batch
 vC=vec4(aCol.a>.5?iCol.rgb*aCol.rgb:aCol.rgb,iCol.a);
 if(one){vL=aPos;vS=what;vC=vec4(c0,8.);vSeed=iCol.a-8.;vA=1.;} // for person(): the garment, what it is made of and its shade
 if(tank){vL=aPos;vS=what;vC=vec4(c0,iCol.a);vA=1.;}
 if(car){vS=vec3(aAux.y,aCol.xy);vA=1.;if(aCol.a>.5)vC.rgb=iCol.rgb*aCol.b;if(aAux.y==4.){float t=sin(iAnim.y),q=cos(iAnim.y);vS.yz=vec2(aCol.x*q-aCol.y*t,aCol.x*t+aCol.y*q);}} // for bodywork(): the finish and two measures, or how far a wheel has turned
 if(made){vS=vec3(aCol.a<-.5?1.:aAux.x+iAnim.x,aAux.y,0.);vA=1.;} // for built(): what it is made of, and how far out it is wound round its middle
 if(dress){vS=vec3(aAux,aCol.a);vA=1.;} // for dressed(): the place on the surface, counted in stitches or threads, and what it is made of
 gl_Position=uVP*vec4(vW,1.);
}`;
const FS=`#version 300 es
precision highp float;
in vec3 vW,vN,vL,vS;in vec4 vC;flat in float vSeed;in float vA;out vec4 o;uniform float uGlow;
${LIGHT}
// ---- Houses, material 1. What one is made of comes packed in its seed by dress() in houses.js: kind + 16 * roof + a random share in steps of 1/1024,
// so that both sides count with the very same number.
// Kinds: 0 plaster from 1900, 1 brick, 2 smooth plaster with ribbon windows, 3 concrete panels, 4 glass, 5 the end of a gabled roof,
// and what stands on roofs: 8 a chimney, 9 a machine, 10 bare metal, 11 boards.
// Roofs: 0 felt, 1 gravel, 2 black and 3 grey sheet metal, 4 copper, 5 tiles, 6 plants, and the tops of small things: 8 a chimney, 9 a machine
// with its fan, 10 bare metal, 11 boards, 12 solar panels, 13 a skylight.
// The share of the pixel that lies under b.
float under(float x,float b,float fw){return clamp((b-x)/fw+.5,0.,1.);}
// Bricks of 25 x 6.5 cm in their joints. From afar only their average is left.
vec3 bricks(vec3 c,vec2 p,vec2 px){
 vec2 bs=vec2(.26,.075),b=p/bs,f=px/bs;if(f.y>1.6)return mix(c,vec3(.2,.185,.165),.14);b.x+=.5*mod(floor(b.y),2.);
 float r=mix(.42,h21(floor(b)),1.-smoothstep(.3,.9,max(f.x,f.y))),joint=1.-(1.-band(b.x,.045,f.x))*(1.-band(b.y,.15,f.y));
 return mix(c*(.66+.8*r),vec3(.2,.185,.165),joint*.75);
}
#if LEVEL==0
// What a window mirrors: the other side of the street. r is the way the mirrored ray goes, at where it starts (metres along the wall and above the ground).
// It meets a house with rows of windows, or passes over its roof out into the sky, or goes down to the street.
vec3 opposite(vec3 r,vec3 n,vec2 at,float side){
 float t=17./max(dot(r,n),.12),y=at.y+r.y*t,u=at.x+(abs(n.x)>.5?r.z:r.x)*t,c=floor(u/13.+side*.37),k=h21(vec2(c,side)),high=4.+15.*k*k+3.*h21(vec2(side,c));
 float soft=clamp(t*.004,.02,.4),sky=smoothstep(high-soft,high+soft,y),up=smoothstep(-.3,.3,y);vec3 o=vec3(0.);
 if(sky<1.){if(up>0.)o=mix(vec3(.2,.2,.195),vec3(.125,.11,.105),step(.6,fract(k*7.)))*(skyLight(-n,.7)+uSunCol*max(dot(-n,uSun),0.)*.6)*(1.-.45*band(u/2.7,.42,.16)*band(y/3.1-.25,.5,.16))*up;
  if(up<1.)o+=vec3(.075)*(uSkyCol*.8+uSunCol*uSun.y*(.25+.75*step(.5,noiseAt(vec2(u,t)*.09+side))))*(1.-up);}
 if(sky>0.){vec3 s=skyBase(r);s=mix(s,uSunCol*.4,.6*smoothstep(.5,.72,noiseAt(r.xz/(abs(r.y)+.25)*2.)))+uSunCol*5.*pow(max(dot(r,uSun),1e-4),900.);o=mix(o,s,sky);}
 return o;
}
#endif
// v towards the eye, dl how much of the house one pixel covers. The roofs are flat for whoever lands on them: where one is meant to slope, only the light is told so.
vec3 roof(vec3 base,vec3 n,vec3 v,float far,vec3 dl){
 vec2 p=vL.xz,size=vS.xz,e=min(p,size-p);float code=floor(vSeed),s=vSeed-code,kind=floor(code*.0625),house=floor(s*997.),w=max(dl.x,dl.z),ed=min(e.x,e.y);
 float open=texture(uOpen,vW.xz*(1./672.)).w,rough=1.,metal=0.;vec3 c=base;
#if LEVEL==0
 float near=1.-smoothstep(.03,.14,w);
#endif
 if(kind>7.5){ // the top of something small
#if LEVEL==0
  if(kind<8.5){vec2 h=abs(p-size*.5)-size*vec2(.32,.2);c=mix(vec3(.16,.155,.15),vec3(.008),near*(1.-smoothstep(-w,w,max(h.x,h.y)))*(1.-cover(p.x,size.x*.5-.05,size.x*.5+.05,dl.x)));}
  else if(kind<9.5){ // a fan behind its grille
   float k=max(1.,floor(size.x/size.y+.5)),x=p.x/size.x*k,r=length(vec2((fract(x)-.5)*size.x/k,p.y-size.y*.5))/min(size.x/k,size.y);
   c*=1.-.8*(1.-smoothstep(.36,.36+w,r))*(.75+.25*sin(r*90.)*near);c*=1.-.3*(1.-smoothstep(.03,.03+w,ed));rough=.6;}
  else if(kind<10.5||kind>14.5){if(kind>14.5)c=vec3(.05,.053,.057);c*=1.-.35*band(p.x/1.2,.03,dl.x/1.2);rough=.5;metal=.7;}
  else if(kind<11.5){float q=p.y/.145,h=h21(vec2(floor(q),floor(p.x/3.1+.37*floor(q))+house));c*=(.8+.4*mix(.5,h,near))*(1.-.7*band(q,.09,dl.z/.145))*(.85+.3*vnoise(p*vec2(1.3,9.)));}
  else if(kind>13.5&&kind<14.5)c=mix(base,vec3(.55,.53,.47),step(.5,s)*band(p.x/.36,.5,dl.x/.36))*(.9+.2*vnoise(p*3.+house)); // an awning, plain or striped
  else if(kind<12.5){vec2 q=p/vec2(1.03,size.y/max(1.,floor(size.y/1.65+.5))),f=dl.xz/vec2(1.03,1.65);float frame=max(band(q.x,.04,f.x),band(q.y,.03,f.y)),cell=max(band(q.x*6.,.07,f.x*6.),band(q.y*10.,.06,f.y*10.));
   c=mix(vec3(.008,.012,.028)+.022*cell,vec3(.42),frame);rough=.12;}
  else{c=mix(vec3(.3),vec3(.012,.018,.022),smoothstep(.09,.09+w,ed)*(1.-band(p.x/1.0+.02,.045,dl.x)));rough=ed>.09?.08:.6;}
  return surf(c,n,vW,v,rough,metal,open);
#else
  if(kind>11.5)c=mix(vec3(.02,.028,.05)+uSkyCol*.12,vec3(.4),band(p.x/1.03,.05,dl.x));
  return litBy(c,n,vW,0.,60.,open);
#endif
 }
 if(kind>1.5&&kind<5.5){ // sheet metal or tiles: four slopes that meet in a ridge
  bool gable=n.y<.985;float hip=gable?0.:clamp((e.y-e.x)/(w*1.5)+.5,0.,1.);vec2 mid=size*.5-p;
  if(!gable)n=normalize(vec3(-clamp(mid.x/w,-1.,1.)*hip,3.6,-clamp(mid.y/w,-1.,1.)*(1.-hip)));
  bool tiles=kind>4.5;c=tiles?mix(vec3(.17,.075,.05),vec3(.115,.062,.047),fract(s*37.)):kind<2.5?vec3(.032,.033,.036):kind<3.5?vec3(.17,.175,.18):vec3(.125,.195,.16);
#if LEVEL==0
  bool sx=hip>.5;float a=sx?p.y:p.x,up=sx?e.x:e.y,fa=sx?dl.z:dl.x,fu=sx?dl.x:dl.z,run=vnoise(vec2(a*1.4,up*.3)+house+(sx?31.:0.)),cap=1.-smoothstep(.1,.1+w,min(gable?9.:abs(e.x-e.y)*.7,min(size.x,size.y)*.5-(gable?e.y:ed)));
  vec3 across=(gable?abs(n.x)>abs(n.z):sx)?vec3(0.,0.,1.):vec3(1.,0.,0.);
  if(tiles){ // pantiles: rows that throw a little shade on the next, with round backs, some newer than others, and lichen
   vec2 t=vec2(a/.23,up/.36),f=vec2(fa/.23,fu/.36);float fine=1.-smoothstep(.15,.6,max(f.x,f.y));
   c*=1.+fine*.5*(h21(floor(t)+house)-.5);c*=1.-(.25+.35*fine)*band(t.y,.17,f.y);c*=.72+.56*run;
   c=mix(c,vec3(.13,.125,.09),.5*smoothstep(.56,.8,vnoise(p*.9+house)));c*=1.-.35*cap*(1.-smoothstep(.0,.1,w));
   n=normalize(n+across*(fract(t.x)-.5)*1.1*fine);
  }else{ // sheets with standing seams, each lying a hair differently, and the rain's tracks down them
   float q=a/.58,fq=fa/.58,r=h21(vec2(floor(q),house+(sx?5.:0.)+step(0.,sx?mid.x:mid.y)*9.)),fine=1.-smoothstep(.2,.7,fq),seam=band(q,.075,fq),low=band(q-.075,.08,fq);
   c*=1.+fine*.14*(r-.5);c*=.8+.4*run;c=mix(c,c*1.5+.006,seam);c*=1.-.45*low;c*=1.-.35*band(up/2.4+r,.016,fu/2.4)*fine;c=mix(c,c*1.35,cap);
   if(kind>3.5)c=mix(c,vec3(.075,.06,.042),.55*smoothstep(.55,.85,vnoise(vec2(a*2.,up*.22)+house+7.)));
   n=normalize(n+across*(r-.5)*.07*fine);rough=kind>3.5?.66:.57;metal=kind<2.5?0.:kind<3.5?.4:.12;
  }
  c*=1.-.5*cover(up,.86,.93,fu)*(gable?0.:1.);                    // a rail that holds the snow back
  c=mix(c,vec3(.035),1.-smoothstep(.13-w*.5,.13+w*.5,ed)); // the gutter
  if(!tiles)return surf(c,n,vW,v,rough,metal,open);
#else
  vec2 t=(tiles==(hip>.5)?vec2(p.x,dl.x):vec2(p.y,dl.z))/(tiles?.36:.58);c*=1.-.35*band(t.x,.16,t.y);
#endif
  return litBy(c,n,vW,0.,60.,open);
 }
 // Flat, with a low wall round it that carries a lid of sheet metal or stone.
 float rim=1.-smoothstep(.3-w*.5,.3+w*.5,ed);vec3 lid=fract(s*5.)<.5?vec3(.06,.062,.066):base*.6+.03;
 c=kind<.5?vec3(.062,.064,.068):kind<1.5?vec3(.235,.225,.205):vec3(.07,.083,.03);
 vec2 sh=p+uSun.xz/max(uSun.y,.2)*.45;sh=min(sh,size-sh);float shade=1.-smoothstep(.3,.36+w,min(sh.x,sh.y)); // the shade of the low wall, for where the shadow map does not have it
#if LEVEL==0
 shade*=smoothstep(90.,135.,far);
#else
 if(kind<.5)c*=1.2-.4*band(p.x/1.03,.12,dl.x/1.03);else c*=.8;
#endif
 c*=1.-.55*shade;
#if LEVEL==0
 float wide=vnoise(p*.29+house),grit=vnoise(p*7.);vec3 em=vec3(0.);
 if(kind<.5){ // roofing felt: metre-wide lengths laid with an overlap, patches of newer felt, and pools where the water stays
  float q=p.x/1.03,id=floor(q),r=h21(vec2(id,house)),fq=dl.x/1.03,al=p.y/7.3+r;
  c*=(.92+.16*mix(.5,h21(vec2(id,floor(al)+house)),1.-smoothstep(.4,1.,fq)))*(.62+.76*wide);c*=1.+near*.7*(grit-.5);
  c*=1.-.3*band(q,.06,fq);c*=1.-.35*band(al,.014,dl.z/7.3);
  vec2 ps=vec2(4.9,4.1),pc=floor(p/ps),pq=p-pc*ps;float ph=h21(pc+house);
  if(ph>.6){vec2 a=vec2(.5,.6),b=a+vec2(.9+2.6*fract(ph*37.),.8+2.*fract(ph*71.));float in1=cover(pq.x,a.x,b.x,dl.x)*cover(pq.y,a.y,b.y,dl.z),in2=cover(pq.x,a.x+.09,b.x-.09,dl.x)*cover(pq.y,a.y+.09,b.y-.09,dl.z);c*=1.-.6*in1+.32*in2;}
 }else if(kind<1.5){ // gravel, with moss where it stays damp, and a path of concrete slabs
  c*=(.74+.5*wide)*(1.+near*(1.5*(vnoise(p*13.)-.5)+.5*(grit-.5)));c=mix(c,vec3(.1,.105,.055),.6*smoothstep(.5,.85,vnoise(p*.55+house+9.)+.25*(1.-smoothstep(.3,1.6,ed))));
  vec2 t=(p-vec2(floor(size.x*.5)-.4,0.))/vec2(.5),f=dl.xz/.5;float slab=cover(t.x,0.,2.,f.x);c=mix(c,vec3(.27,.265,.25)*(.85+.3*h21(floor(t)+house))*(1.-.5*(1.-(1.-band(t.x,.05,f.x))*(1.-band(t.y,.05,f.y)))),slab);
 }else{ // stonecrop: a low carpet in green, yellow and red
  float a=vnoise(p*1.1+house),b=vnoise(p*4.3+house);c=mix(mix(vec3(.05,.064,.022),vec3(.088,.086,.034),a),vec3(.085,.052,.033),smoothstep(.55,.8,b)*.55)*(.35+.65*grit+.65*vnoise(p*17.));
  c=mix(vec3(.2,.19,.17)*(.7+.6*grit),c,smoothstep(.75,.75+w,ed));}
 c*=1.-.4*(1.-smoothstep(.28,1.1,ed+.5*wide));                                  // dirt gathers at the foot of the low wall
 if(kind<1.5){float k=vnoise(p*.23+house*1.31+5.)-.08*uWet*4.;float pool=(1.-smoothstep(.285,.30,k))*(1.-rim)*near;
  c*=1.+.35*(smoothstep(.27,.30,k)-smoothstep(.31,.36,k))*near;                    // the ring of dust that a dried pool leaves
  if(pool>.0){float g=1.-max(v.y,0.),g2=g*g;c*=1.-.45*pool;em=mirror(reflect(-v,normalize(n+vec3(grit-.5,0.,wide-.5)*.012)))*(.03+.97*g2*g2*g)*pool*(.3+.7*open);}}
 c=mix(c,lid,rim);return litBy(c,n,vW,0.,60.,open)+em;
#else
 return litBy(mix(c,lid,rim),n,vW,0.,60.,open);
#endif
}
// Houses that stand outside the town: 7 of wood, 13 a shed of sheet metal, 14 a church, and 15 the wooden end of a gabled roof.
vec3 country(float kind,vec3 base,vec3 n,vec3 v,float u,float w,float y,float top,vec2 px,float s,out float spec,out vec3 em){
 spec=0.;em=vec3(0.);vec3 c=base,white=vec3(.58,.57,.53),ref=reflect(-v,n);float side=floor(s*997.)+floor(n.x*3.+n.z*7.+.25)*17.,dn=max(dot(v,n),.12),fres=(1.-dn)*(1.-dn),n1=vnoise(vec2(u,y)*.47+side),glassy=0.;fres*=fres;
 if(kind<7.5||kind>14.5){ // upright boards with a strip over every joint, white corners and white windows
  c*=.82+.34*n1;c*=1.-.42*band(u/.26,.14,px.x/.26);c*=1.+.22*band(u/.26-.14,.2,px.x/.26)*(1.-smoothstep(.1,.4,px.x));
  if(kind>14.5){vec2 q=abs(vec2(u-w*.5,y-.78));c=mix(white,c,clamp((max(q.x-.46,q.y-.5)+.5*px.y)/px.y,0.,1.));glassy=clamp((min(.36-q.x,.4-q.y)+.5*px.y)/px.y,0.,1.)*(1.-cover(q.x,-1.,.03,px.x));
  }else{
   c=mix(c,white,max(cover(min(u,w-u),-1.,.17,px.x),under(top,.2,px.y)));c=mix(c,vec3(.2,.195,.185),under(y,.4,px.y));
   float cnt=max(1.,floor((w-.5)/2.3)),bay=w/cnt,id=floor(u/bay),x=u-id*bay-bay*.5,f=floor(y/3.1),h=y-f*3.1;
   if(w>3.&&top>.85){bool door=f<.5&&mod(id+floor(s*37.),cnt)<.5&&mod(side,3.)<1.;vec2 q=door?vec2(abs(x)-.5,abs(h-1.2)-1.05):vec2(abs(x)-.55,abs(h-1.62)-.68);float m=max(q.x,q.y);
    c=mix(white,c,clamp((m-.13)/px.y+.5,0.,1.));if(door)c=mix(mix(vec3(.06,.12,.1),vec3(.3,.08,.05),step(.5,fract(s*53.))),c,clamp(m/px.y+.5,0.,1.));
    else glassy=clamp(-m/px.y+.5,0.,1.)*(1.-cover(abs(x),-1.,.035,px.x))*(1.-cover(abs(h-1.85),-1.,.03,px.y));}}
 }else if(kind<13.5){ // the shed: ribs, a band under the roof, and gates with numbers on them
  c*=(.84+.3*n1)*(1.-.34*band(u/.42,.42,px.x/.42));c=mix(c,vec3(.42,.42,.4),under(top,.5,px.y));c=mix(c,vec3(.2,.198,.19),under(y,.5,px.y));
  if(vS.y>4.){float cnt=max(1.,floor(w/7.5)),bay=w/cnt,id=floor(u/bay),x=u-id*bay-bay*.5;if(h21(vec2(id,side))<.72){float m=max(abs(x)-2.,y-3.9);c=mix(vec3(.55,.42,.05)*(.4+.6*band((u+y)/.6,.5,px.x/.6)),c,clamp((m-.16)/px.y+.5,0.,1.));c=mix(vec3(.3,.31,.31)*(1.-.35*band(y/.42,.12,px.y/.42)),c,clamp(m/px.y+.5,0.,1.));}
   glassy=cover(top,.8,1.6,px.y)*(1.-band(u/1.5,.08,px.x/1.5));}
  c*=1.-.25*smoothstep(.5,.8,vnoise(vec2(u*2.2,y*.15)+side));
 }else{ // the church: tall windows with round tops, and up in the tower a clock and shutters for the bells
#if LEVEL==0
  if(fract(s*5.)<.5)c=bricks(base,vec2(u,y),px)*(.84+.32*n1);else
#endif
  c*=.84+.3*n1;vec3 trim=fract(s*5.)<.5?vec3(.3,.28,.25):vec3(.5,.48,.43);bool tower=vS.y>12.&&w<9.;
  float edge=min(u,w-u);c=mix(c,trim,max(cover(edge,-1.,.5,px.x)*.6,max(under(top,.5,px.y),cover(abs(y-(tower?8.:3.4)),-1.,.12,px.y)*(tower?1.:0.))));c=mix(c,vec3(.2,.195,.185),under(y,.9,px.y));
  if(tower){vec2 q=vec2(u-w*.5,top-2.4);float r=length(q);c=mix(c,vec3(.02,.022,.028),cover(r,-1.,1.3,px.y));c=mix(c,vec3(.6,.46,.12),max(cover(abs(r-1.24),-1.,.06,px.y),max(cover(abs(q.x-.12*q.y),-1.,.06,px.x)*cover(q.y,-1.05,.1,px.y),cover(abs(q.y+.5*q.x),-1.,.07,px.y)*cover(q.x,-.1,.75,px.x))));
   float x=abs(u-w*.5)-.0,m=max(abs(x-.75)-.42,abs(top-6.6)-1.5);float hole=clamp(-m/px.y+.5,0.,1.);c=mix(c,vec3(.03,.028,.025)+.05*band(y/.3,.5,px.y/.3),hole);
   m=max(abs(u-w*.5)-.3,abs(y-5.6)-1.2);c=mix(c,vec3(.02,.022,.03),clamp(-m/px.y+.5,0.,1.));m=max(abs(u-w*.5)-.95,y-2.9);c=mix(c,vec3(.06,.035,.02),clamp(-m/px.y+.5,0.,1.));
  }else if(top>.7){float cnt=max(1.,floor(w/3.4)),bay=w/cnt,x=abs(u-(floor(u/bay)+.5)*bay),hi=vS.y-1.7,r=.7,m=y>hi-r?length(vec2(x,y-hi+r))-r:x-r;m=max(m,1.7-y);c=mix(trim,c,clamp((m-.18)/px.y+.5,0.,1.));glassy=clamp(-m/px.y+.5,0.,1.);
   c=mix(c,mix(vec3(.1,.04,.03),vec3(.03,.06,.12),step(.5,h21(floor(vec2(u,y)*2.5)+side))),glassy);glassy*=1.-band(u*2.5,.12,px.x*2.5)*.8;glassy*=1.-band(y*2.5,.12,px.y*2.5)*.8;em+=c*glassy*uGlow*.3;}
 }
 if(glassy>0.){float r=h21(vec2(floor(u/2.3),floor(y/3.1))+side);c*=1.-glassy;em+=((skyBase(ref)*.55+uSkyCol*.05)*(.09+.9*fres)+vec3(1.,.66,.34)*(r>.6?(r-.45)*uGlow:0.)+vec3(.02,.025,.03)*uSkyCol)*glassy;spec=.35*glassy;}
 return c*(1.-.35*(1.-smoothstep(0.,1.4,y+.6*n1)));
}
// The walls. p is metres in one cell (a window and the wall round it), lo and hi where the opening is; px how much of the wall this pixel covers.
vec3 facade(vec3 base,inout vec3 n,vec3 v,float far,vec3 dl,out float spec,out vec3 em){
 spec=0.;em=vec3(0.);
 float code=floor(vSeed),s=vSeed-code,kind=mod(code,16.),cap=floor(code*.0625);bool sideX=abs(n.x)>.5,hung=cap>14.5;
 if(kind>4.5&&kind<6.5||kind>14.5)sideX=true; // the ends of a roof, whichever way it is turned
 float u=sideX?vL.z:vL.x,w=sideX?vS.z:vS.x,y=vL.y,top=vS.y-y;vec2 px=vec2(sideX?dl.z:dl.x,dl.y);
 if(kind>6.5&&kind<7.5||kind>12.5)return country(kind,base,n,v,u,w,y,top,px,s,spec,em);
 if(kind>7.5){ // small things on roofs
#if LEVEL==0
  if(kind<8.5){vec3 c=fract(s*3.)<.5?bricks(base,vec2(u,y),px):base*(.8+.4*vnoise(vec2(u,y)*2.+s*99.));c*=1.-.55*smoothstep(.45,1.,y/vS.y);return mix(c,vec3(.17),under(top,.1,px.y));}
  if(kind<9.5){float g=cover(u,.08,w-.08,px.x)*cover(y,.12,vS.y-.1,px.y);return base*(1.-g*(.35+.5*band(y/.075,.5,px.y/.075)));}
  if(kind<10.5){spec=.25;return base*(1.-.35*band(u/1.2,.03,px.x/1.2));}
  if(kind>11.5)return mix(base,vec3(.55,.53,.47),step(.5,s)*band(u/.36,.5,px.x/.36)); // an awning
  return base*(.75+.5*vnoise(vec2(u*9.,y*1.3)))*(1.-.6*band(y/.145,.09,px.y/.145));
#else
  return base*(kind<8.5?1.:.8);
#endif
 }
 float house=floor(s*997.),side=house+floor(n.x*3.+n.z*7.+.25)*17.,dn=max(dot(v,n),.12);
 if(kind>3.5&&kind<4.5){ // glass: panes from floor to floor in thin frames, with a closed strip where the floors are
  if(top<-.06)return vec3(.06,.063,.068);
  float fres=(1.-dn)*(1.-dn);fres*=fres;vec3 ref=reflect(-v,n);
  vec2 cs=vec2(w/max(1.,floor(w/1.5+.5)),3.1),q=vec2(u,y)/cs,f=px/cs,id=floor(q);
  float bar=1.-(1.-band(q.x+.02,.045,f.x))*(1.-band(q.y+.012,.024,f.y))*(1.-band(q.y-.262,.024,f.y)),shut=band(q.y,.27,f.y),r=mix(h21(id+side),.5,smoothstep(.35,1.,max(f.x,f.y)));
  vec3 tint=base*2.2;
#if LEVEL==0
  vec3 tilt=normalize(ref+(vec3(h21(id+7.+side),h21(id+19.+side),h21(id+31.+side))-.5)*.034); // every pane hangs a hair out of true
  em=opposite(tilt,n,vec2(u,y),side)*(.3+.7*fres)*tint;
  float blind=smoothstep(.84,.86,r)*step(fract(r*37.),fract(q.y))*(1.-shut);vec3 room=mix(vec3(.05,.052,.05),vec3(.24,.235,.22),blind)*(uSkyCol*.35);
  room+=vec3(1.,.72,.42)*(r>.66&&r<.8?.09:0.)*uGlow*uGlow*(1.-shut);em+=room*(1.-fres);
#else
  em=mix(uFogCol*.2,skyBase(ref),smoothstep(.0,.35,ref.y))*(.24+.6*fres)*tint+vec3(1.,.72,.42)*(r>.66&&r<.8?.09:0.)*uGlow*uGlow*(1.-shut);
#endif
  em*=(1.-bar)*(1.-.35*shut);spec=1.-bar;return mix(vec3(.012,.018,.02),base*.35+.02,bar);
 }
 if(kind>4.5){ // the end of a gabled roof: a plain wall, of plaster or (6) of brick, with a hatch
#if LEVEL==0
  if(kind>5.5)base=bricks(base,vec2(u,y),px);base*=(.86+.28*vnoise(vec2(u,y)*.47+house))*(1.+.16*(vnoise(vec2(u,y)*6.5)-.5));
#else
  if(kind>5.5)base=base*.8+vec3(.022,.021,.019);
#endif
  vec2 h=abs(vec2(u-w*.5,y-.75));return mix(vec3(.05,.045,.04),base,clamp((max(h.x-.4,h.y-.5))/px.y+.5,0.,1.));
 }
 // What the wall is made of, and how its windows sit.
 if(hung)y+=6.2; // a bay window has no ground floor of its own
 vec3 stone=mix(base,vec3(.46,.445,.41),.6),wall=base;float bay=kind<1.5?2.35+fract(s*7.)*.8:3.4,cnt,m=0.;
 if(kind<1.5){cnt=max(1.,floor((w-1.)/bay));m=(w-cnt*bay)*.5;}else{cnt=max(1.,floor(w/bay+.35));bay=w/cnt;}
 vec2 cs=vec2(bay,3.1),q=vec2(u-m,y)/cs,f=px/cs,id=floor(q),p=(q-id)*cs;
 bool low=q.y<1.,attic=kind<.5&&top<3.9&&vS.y>9.&&!hung,steep=attic&&fract(s*29.)<.45&&vS.x*vS.z>40.,shop=low&&kind<2.5&&fract(s*13.)<.72,door=low&&!shop&&mod(id.x+floor(s*16.),4.)<.5,stair=kind>1.5&&kind<2.5&&!shop&&!door&&abs(id.x-floor(cnt*.5))<.5&&cnt>2.5;
 float half1=kind<.5?.56:kind<1.5?.7:bay*.5-.3;vec2 lo=vec2(bay*.5-half1,.85),hi=vec2(bay*.5+half1,kind<.5?2.5:2.32),panes=vec2(kind>1.5?3.:2.,1.);float deep=kind<1.5?.2:.12;
 bool loggia=kind>2.5&&!low&&mod(id.x+floor(s*8.),3.)<.5;
 if(kind<.5&&!attic&&id.y<2.5)hi.y=2.78;if(attic){lo.y=1.;hi.y=2.05;}
 if(hung&&w<1.3)half1=.17,lo.x=bay*.5-half1,hi.x=bay*.5+half1,panes.x=1.; // the narrow side of a bay window
 if(shop){lo=vec2(.17,.5);hi=vec2(bay-.17,2.5);panes.x=1.;deep=.25;}
 else if(door){lo=vec2(bay*.5-.62,.02);hi=vec2(bay*.5+.62,2.45);deep=.35;}
 else if(stair){lo=vec2(bay*.5-.6,.0);hi=vec2(bay*.5+.6,3.1);}
 else if(kind>2.5){lo.x=bay*.5-.95;hi.x=bay*.5+.95;panes.x=2.;}
 if(loggia){lo=vec2(.14,.12);hi=vec2(bay-.14,2.9);deep=1.25;}
 float sn=dot(uSun,n),drop=sn>.02?min(uSun.y/sn,3.5):.8,dark=sn>.02?.55:.22;                      // how far down a ledge throws its shade, and how deep it is
#if LEVEL==0
 float near=1.-smoothstep(45.,130.,far),n1=vnoise(vec2(u,y)*.47+house),n2=vnoise(vec2(u*2.6,y*.15)+house*1.3),dirt=smoothstep(.42,.85,n2);
 if(kind>.5&&kind<1.5)wall=bricks(base,vec2(u,y),px)*(.84+.32*n1);
 else{ // plaster or concrete: it fades in metres, has a grain, and here and there a piece that has been mended
  wall*=.86+.28*n1;
  if(near>0.){wall*=1.+.17*near*(noiseAt(vec2(u,y)*6.5)-.5);if(kind<2.5){float e=.012+.25*max(px.x,px.y);wall*=1.+.16*near*(smoothstep(.71-e,.71+e,n1)-smoothstep(.8-e,.8+e,n1));}}
 }
#endif
 if(kind>2.5){ // panels: a storey high, each cast on another day, with dark seams that have wept
#if LEVEL==0
  wall*=1.+.17*(mix(h21(id+side),.5,smoothstep(.5,1.,max(f.x,f.y)))-.5);
  float edge=min(min(p.x,bay-p.x),3.1-p.y);wall*=1.-.2*(1.-smoothstep(.0,.45,edge+.3*n2));
#endif
  wall*=1.-.72*(1.-(1.-band(q.x+.008,.016,f.x))*(1.-band(q.y+.008,.016,f.y)));
 }else if(kind<.5){ // ledges over the ground floor and under the attic
  float b=vS.y>9.&&!hung?3.9-top:-99.;
#if LEVEL==0
  float a=y-3.1,c1=cover(a,0.,.2,px.y),c2=cover(b,-.02,.16,px.y),s1=cover(a,-.2*drop,0.,px.y),s2=cover(b,-.02-.16*drop,-.02,px.y);
  wall=mix(wall,stone,max(c1,c2));wall*=1.-dark*max(s1,s2);
#else
  wall=mix(wall,stone*.8,under(min(abs(y-3.15),abs(b-.05)),.12,px.y));
#endif
#if LEVEL==0
  if(low){if(fract(s*41.)<.6)wall*=mix(vec3(1.),vec3(.31,.29,.26)/max(base,.1),.75);wall*=1.-.3*band(y/.42,.09,px.y/.42)*(1.-smoothstep(.05,.2,px.y));} // the ground floor is laid like blocks of stone, often darker than the rest
  float corner=cover(min(u,w-u),-1.,.42+.16*step(.5,fract(y/.84)),px.x);if(fract(s*19.)<.45&&!hung)wall=mix(wall,stone,corner*step(3.3,y));
#endif
 }else if(kind<1.5){wall=mix(wall,stone*.9,cover(y,3.08,3.3,px.y));
#if LEVEL==0
  wall*=1.-dark*.7*cover(y,3.08-.12*drop,3.08,px.y);
#endif
 }
 if(steep){ // the top storey stands inside a steep roof, with its windows in dormers
  wall=cap<2.5?vec3(.034,.035,.038):cap<3.5?vec3(.17,.175,.18):cap<4.5?vec3(.1,.155,.13):vec3(.12,.062,.047);n=normalize(n+vec3(0.,.5,0.));
#if LEVEL==0
  float q1=u/.55,fq=px.x/.55;wall*=(.8+.4*n1)*(1.+.25*(mix(h21(vec2(floor(q1),side)),.5,smoothstep(.3,.8,fq))-.5));
  if(cap<4.5){wall=mix(wall,wall*1.5+.006,band(q1,.08,fq));wall*=1.-.45*band(q1-.08,.09,fq);}else wall*=1.-.5*band(y/.34,.2,px.y/.34);
#endif
  float hood=band(q.x-(lo.x-.2)/bay,(hi.x-lo.x+.4)/bay,f.x)*step(m,u)*step(u,w-m);wall=mix(wall,stone*1.05,hood*cover(p.y,lo.y-.1,hi.y+.18,px.y));wall=mix(wall,vec3(.05),hood*cover(p.y,hi.y+.18,hi.y+.3,px.y));
 }
 // Under the roof, and down by the street: dirt, damp and a plinth of darker stone.
 if(kind<1.5&&!steep){wall=mix(wall,stone,under(top,.36,px.y));
#if LEVEL==0
  wall*=1.-dark*cover(top,.36,.36+.3*drop,px.y)*(kind<.5?1.:.6);
  if(kind<.5)wall=mix(wall,stone*1.05,cover(top,.36,.52,px.y)*band(u/.42,.5,px.x/.42)*near);
#endif
 }else if(!steep)wall=mix(wall,vec3(.07,.072,.076),under(top,-.33,px.y));
#if LEVEL==0
 wall*=1.-dirt*(.06+.2*(1.-smoothstep(.3,3.,top))+.06*step(kind,2.5));                               // the rain's tracks: longest under the roof
 {float wet=1.-smoothstep(.2,1.,y/(.5+2.6*n1));wall=mix(wall,wall*vec3(.5,.48,.42),wet*.7);}
#else
 if(kind>.5&&kind<1.5)wall=wall*.8+vec3(.022,.021,.019);                                    // bricks and joints together
 wall*=min(.7+.1*y,.95);                                                                // what dirt and damp come to on average
#endif
 wall=mix(wall,vec3(.105,.1,.095),under(y,kind<1.5?.55:.3,px.y));
 if(u<m||u>w-m||top<.8)return wall;
 if(shop){ // the shop's own front: a painted board with its name over the window
  float unit=floor(id.x*.5),c=h21(vec2(unit*3.+1.,side));vec3 dye=c<.3?vec3(.016,.042,.032):c<.5?vec3(.085,.017,.019):c<.68?vec3(.018,.028,.062):c<.84?vec3(.42,.39,.33):vec3(.02);
  float board=cover(p.y,2.56,3.,px.y);wall=mix(wall,dye*1.1,under(y,3.04,px.y)*step(.35,fract(c*7.)));
#if LEVEL==0
  float ux=u-m-unit*2.*bay,word=step(.5,ux)*step(ux,1.1+2.6*fract(c*13.))*cover(p.y,2.66,2.9,px.y)*step(.3,h21(vec2(floor(u*5.),side)))*(1.-band(u*5.,.25,px.x*5.));
  wall=mix(wall,mix(dye,c<.68?vec3(.7,.62,.4):vec3(.03),word*(1.-smoothstep(.04,.14,px.x))),board);
#else
  wall=mix(wall,dye,board);
#endif
  wall*=1.-dark*.8*cover(p.y,2.56-.12*drop,2.56,px.y);
 }
 if(kind>1.5&&kind<2.5&&!low&&!stair)wall=mix(wall,fract(s*23.)<.5?vec3(.055,.045,.038):base*.55,cover(p.y,lo.y,hi.y,px.y)*step(.6,u)*step(.6,w-u)); // the ribbon goes on between the windows
 float pane=stair||loggia||shop||kind>1.5?cover(p.x,lo.x,hi.x,px.x)*(stair?1.:cover(p.y,lo.y,hi.y,px.y)):band(q.x-lo.x/bay,(hi.x-lo.x)/bay,f.x)*cover(p.y,lo.y,hi.y,px.y);
#if LEVEL==0
 if(!shop&&!door&&!stair&&!loggia){ // a sill with its shade and the streaks under it, and round an old window a frame of stone
  float across=band(q.x-(lo.x-.07)/bay,(hi.x-lo.x+.14)/bay,f.x);
  if(steep){}
  else if(kind<.5&&!attic){float ring=band(q.x-(lo.x-.15)/bay,(hi.x-lo.x+.3)/bay,f.x);wall=mix(wall,stone,ring*cover(p.y,lo.y,hi.y+.17,px.y)*.8);
   if(id.y<2.5){wall=mix(wall,stone*1.08,ring*cover(p.y,hi.y+.17,hi.y+.27,px.y));wall*=1.-dark*ring*cover(p.y,hi.y+.17-.1*drop,hi.y+.17,px.y);}}
  else if(kind>.5&&kind<1.5)wall=mix(wall,wall*1.3,across*cover(p.y,hi.y,hi.y+.25,px.y)*(1.-.4*band(u/.075,.2,px.x/.075)));
  float below=lo.y-.06-p.y;if(!steep)wall*=1.-across*step(0.,below)*(.12+.5*dirt)*(1.-smoothstep(.0,.95,below));
  wall=mix(wall,kind>1.5?vec3(.16):stone*1.05,across*cover(p.y,lo.y-.06,lo.y,px.y));wall*=1.-dark*across*cover(p.y,lo.y-.06-.1*drop,lo.y-.06,px.y);
 }
#endif
 if(pane<.004)return wall;
 float fres=(1.-dn)*(1.-dn);fres*=fres;vec3 ref=reflect(-v,n);
 float r=h21(id+side),blur=smoothstep(.3,.9,max(f.x,f.y)),h=fract(s*11.);
 vec3 frame=kind>2.5?(h<.4?vec3(.4):h<.7?vec3(.1,.065,.045):vec3(.55)):h<.55?vec3(.55,.53,.48):h<.75?vec3(.05,.07,.055):vec3(.11,.058,.04),alb;vec2 sz=hi-lo;
#if LEVEL==0
 // The glass sits inside the wall. Follow the eye's ray in to it: it may run into the side of the opening first, and from there towards the sun.
 deep*=near;vec2 slope=-vec2(sideX?v.z:v.x,v.y)/dn,a=p+slope*deep,sg=a+vec2(sideX?uSun.z:uSun.x,uSun.y)/max(sn,.15)*deep;
 float sunny=sn>0.&&sg.x>lo.x&&sg.x<hi.x&&sg.y<hi.y?1.:.4;
 if(loggia){ // a balcony inside the wall: a coloured front, and behind it a room without a window wall
  float h2=fract(s*5.);vec3 front=h2<.3?vec3(.3,.31,.3):h2<.5?vec3(.33,.13,.08):h2<.7?vec3(.38,.31,.15):h2<.85?vec3(.13,.19,.17):vec3(.5,.48,.43);
  float rail=cover(p.y,.12,1.12,px.y);if(rail>.5){alb=front*(.9+.2*band(u/.18,.5,px.x/.18))*(1.-.35*cover(p.y,1.06,1.12,px.y));return mix(wall,alb,pane);}
  if(sg.y<1.1)sunny=.4;
  if(a.y>hi.y)alb=base*.3;else if(a.x<lo.x||a.x>hi.x)alb=base*.42;else if(a.y<lo.y)alb=vec3(.12);
  else{float gl=cover(a.x,.5,bay*.62,px.x)*cover(a.y,.2,2.35,px.y)*(1.-cover(a.x,bay*.3,bay*.3+.09,px.x));alb=mix(base*.8*sunny,vec3(.012),gl);em=skyBase(ref)*.1*gl*pane*near;if(r>.7)em+=vec3(1.,.64,.3)*(r-.55)*.7*uGlow*gl*pane;}
  return mix(wall,mix(alb,base*.24,1.-near),pane);
 }
 if(a.y<lo.y)alb=stone*.9;
 else if(a.y>hi.y)alb=wall*.3;
 else if(a.x<lo.x||a.x>hi.x)alb=wall*.6;
 else{
  vec2 b=(a-lo)/sz*panes,k=fract(b),d=min(k,1.-k)*sz/panes,fw=mix(px,vec2(.3),1.-near);vec2 line=smoothstep(vec2(.045)-fw*.5,vec2(.045)+fw*.5,d);float in1=line.x*line.y;
  if(kind<.5&&!shop)in1*=1.-cover(a.y,hi.y-.62,hi.y-.55,px.y);                       // the small panes at the top of an old window
  if(door)in1*=step(1.05,a.y);
  vec2 who=id*vec2(3.,2.)+floor(b)+side;vec3 off=reflect(-v,normalize(n+(vec3(h21(who),h21(who+5.),h21(who+9.))-.5)*.05));  // no two panes hang quite alike
  // A room behind it: a box three metres deep whose walls, floor and ceiling the ray runs into.
  vec2 t2=vec2(slope.x>0.?bay-a.x:a.x,slope.y>0.?3.05-a.y:a.y)/max(abs(slope),1e-3);float dz=min(min(t2.x,t2.y),3.);
  vec3 dye=mix(vec3(.6,.53,.43),mix(vec3(.72,.67,.6),vec3(.33,.4,.44),fract(r*5.)),fract(r*11.));
  if(shop&&dz>1.){vec2 g=vec2(a.x+slope.x*dz+bay*id.x,a.y+slope.y*dz)/vec2(.16,.52);float gx=h21(floor(vec2(g.x*(.6+.8*h21(vec2(floor(g.y),side))),g.y))+side);  // goods on shelves, taller and shorter
   dye=mix(vec3(.5,.45,.38),mix(vec3(.5,.36,.24),mix(vec3(.24,.3,.27),vec3(.42,.17,.12),step(.75,gx)),step(.45,gx)),step(fract(g.y),.35+.5*gx)*step(g.y,4.2))*(1.-.7*step(.9,fract(g.y)));}
  vec3 room=dz>2.99?dye*.7:t2.x<t2.y?dye*.5:slope.y>0.?vec3(.78):vec3(.3,.2,.13);room*=1.-.2*dz;
  float lamp=shop?.5+r*uGlow*1.4:r>.72?(r-.42)*2.1*uGlow:0.,cur=h21(id+side+11.);
  if(!shop&&cur<.62){float x=abs(a.x-bay*.5)/sz.x*2.; // curtains to the sides, or a blind that is partly down
   if(cur<.34?x>.42+.4*fract(cur*9.):a.y>hi.y-sz.y*fract(cur*13.)*.8){room=mix(vec3(.62,.59,.53),vec3(.42,.3,.24),step(.8,fract(cur*31.)))*(.82+.18*sin(a.x*26.));lamp*=.8;}}
  if(!shop&&fract(r*41.)<.3&&length((a-vec2(lo.x+sz.x*fract(r*17.),lo.y+.16))*vec2(1.,.8))<.2)room=vec3(.05,.11,.025); // a plant in the window
  room=mix(room,vec3(.26,.24,.21),1.-near);
  em=(room*(uSkyCol*.24*(.3+.7*near)+vec3(1.,.66,.34)*lamp)*(1.-fres)+opposite(off,n,vec2(u,y),side)*(.07+.9*fres))*in1*pane;spec=.35*sunny*in1*pane;
  alb=mix(door?frame*.8+.02:frame*sunny,vec3(.01),in1);
 }
 return mix(wall,mix(alb,mix(frame,vec3(.01),.72),blur*(1.-near)),pane);
#else
 float in1=band((p.x-lo.x)/sz.x*panes.x-.05,.9,px.x/sz.x*panes.x)*cover(p.y,lo.y+.06,hi.y-.06,px.y)/max(cover(p.y,lo.y,hi.y,px.y),.05);
 if(loggia){alb=mix(base*.22,h<.5?vec3(.3,.3,.28):vec3(.3,.14,.09),cover(p.y,.12,1.12,px.y));return mix(wall,alb,pane);}
 r=mix(r,.6,blur);
 em=(mix(uFogCol,uZenith,max(ref.y,0.))*(.07+.6*fres)+(r>.72||shop?vec3(1.,.64,.3)*(shop?.12+.3*r*uGlow:(r-.5)*1.8*uGlow):vec3(0.)))*in1*pane;spec=.5*in1*pane;
 alb=mix(frame,mix(vec3(.012,.018,.03),uSkyCol*.12,r),in1)*(1.-.6*cover(p.y,hi.y-.14,hi.y,px.y)); // the top of the opening lies in shade
 return mix(wall,alb,pane);
#endif
}
vec3 wall(vec3 base,vec3 n,vec3 v,float far,vec3 dl,float open){
 float spec;vec3 em,c=facade(base,n,v,far,dl,spec,em);
 return litBy(c,n,vW,spec,60.,open*(.62+.38*smoothstep(0.,3.4,vL.y)))+em; // darker towards the street: it sits the house on the ground
}
// ---- Materials with code of their own. Each gives back the light that leaves the surface; main() adds the haze and develops the picture.
// c is the colour of the thing, n points out of it on the side that is seen, v towards the eye, and open is how much of the sky it sees.
// ---- 2.2: what people have built that is not a house: cranes, ships, bridges, towers, boats, quays (places.js). vL is the place on it in metres, and vS.x what it is
// made of there: 0 painted steel, 1 glass, 2 concrete, 3 blocks of stone, 4 planks, 5 folded sheet with its folds upright, 6 a roof of sheet metal, 7 the side of a
// ship, 8 cloth, 9 a lamp, 10 folded sheet with its folds lying down, 11 smooth and glossy, 12 plaster. vS.y: the radius of what is round, for the measure around it.
vec3 built(vec3 c,vec3 n,vec3 v,vec3 dl,float open){
 int is=int(vS.x+.5);
 if(is==9)return c*(.55+1.6*uGlow);
 if(is==8)return litBy(c,n,vW,0.,60.,open)+c*uSunCol*(.35*max(-dot(n,uSun),0.)*sunAt(vW,-n)*step(0.,-dot(n,uSun))); // the sun through a sail
#if LEVEL==2
 float u=vL.x+vL.z,fu=dl.x+dl.z; // (along whichever side this is)
 if(n.y<.5){if(is==5)c*=1.-.32*band(u/.29,.5,fu/.29);else if(is==3){float row=floor(vL.y/.44);c*=1.-.35*max(band(vL.y/.44,.07,dl.y/.44),band(u/.92+.5*mod(row,2.),.035,fu/.92));}}
 return litBy(is==1?c+uSkyCol*.12*max(n.y+.4,0.):c,n,vW,is==1||is==11?.5:0.,60.,open);
#else
 if(is==1){vec3 r=reflect(-v,n);
#if LEVEL==0
  return surf(c,n,vW,v,.05,0.,open)+mirror(r)*(.1*(.3+.7*open));
#else
  return surf(c,n,vW,v,.1,0.,open)+mix(uFogCol,uZenith,max(r.y,0.))*(.1*open);
#endif
 }
 vec3 a=abs(cross(dFdx(vL),dFdy(vL)));bool up=a.y>1.4*max(a.x,a.z),along=a.x>a.z;vec2 q=up?vL.xz:along?vL.zy:vL.xy,px=up?dl.xz:along?dl.zy:dl.xy;
 if(vS.y>.05&&!up){q.x=atan(vL.x,vL.z)*vS.y;px.x=max(dl.x,dl.z);}
 float near=1.-smoothstep(.12,.5,max(px.x,px.y)),big=noiseAt(q*.33+c.rg*40.),run=up?big:noiseAt(vec2(q.x*2.3,q.y*.16)),rough=.45; // run: what the rain has drawn down the side
 vec3 side=normalize(cross(vec3(0.,1.,0.),n)+vec3(0.,0.,1e-4));
 if(is==0){c*=.84+.32*big;c=mix(c,vec3(.13,.055,.028),.55*smoothstep(.66,.86,noiseAt(q*vec2(1.5,.6)+9.))*step(.02,dot(c,vec3(.33))));c*=1.-.3*band(q.y/3.1,.012,px.y/3.1);rough=.4;}
 else if(is==2||is==12){c*=(.8+.34*big)*(1.-.3*smoothstep(.5,.85,run));if(is==2&&!up)c*=1.-.3*max(band(q.y/2.4,.014,px.y/2.4),band(q.x/1.25,.02,px.x/1.25));rough=.95;}
 else if(is==3){vec2 b=q/vec2(.92,.44),f=px/vec2(.92,.44);b.x+=.5*mod(floor(b.y),2.);float r=mix(.5,h21(floor(b)),1.-smoothstep(.35,1.,max(f.x,f.y))),joint=1.-(1.-band(b.x,.03,f.x))*(1.-band(b.y,.07,f.y));
  c*=(.7+.6*r)*(.85+.3*big);c*=1.-.5*joint;c*=1.-.25*smoothstep(.55,.85,run);c=mix(c,vec3(.03,.045,.022),(up?0.:.65)*(1.-smoothstep(-3.1,-2.2,vW.y+.5*big)));rough=.92;} // weed where the water has been
 else if(is==4){float b=q.x/.15,f=px.x/.15;c*=(.72+.56*mix(.5,h21(vec2(floor(b),3.)),1.-smoothstep(.35,1.,f)))*(1.-.55*band(b,.09,f));c*=.8+.4*noiseAt(vec2(q.x*9.,q.y*.7));rough=.8;}
 else if(is==5||is==10){float w=is==5?.29:.42,b=(is==5||up?q.x:q.y)/w,f=(is==5||up?px.x:px.y)/w,k=1.-smoothstep(.2,.6,f),u=fract(b),e=(step(u,.14)-step(.5,u)*step(u,.64))*k; // the slanting sides of the folds
  n=normalize(n+(up?vec3(e*.5,0.,0.):is==5?side*e*.9:vec3(0.,e*.6,0.)));c*=1.-(is==10?.13:.3)*band(b,.5,f)*(up?.4:1.);
  c*=.82+.36*big;c=mix(c,vec3(.12,.05,.026),is==5?.75*smoothstep(.62,.8,noiseAt(q*vec2(1.1,.7)+c.gb*31.)):.3*smoothstep(.6,.9,run));c*=1.-.3*smoothstep(.55,.85,run);rough=.55;}
 else if(is==6){float b=q.x/.62,f=px.x/.62;c*=1.-.35*band(b,.06,f)+.2*band(b+.07,.05,f);c=mix(c,c*vec3(.62,.46,.4),.6*smoothstep(.45,.8,run));c*=.86+.28*big;rough=.5;}
 else if(is==7){float y=vL.y;c*=.9+.2*big;c*=1.-.22*near*max(band(q.x/2.7,.01,px.x/2.7),band(y/1.15,.014,px.y/1.15));
  c=mix(c,vec3(.15,.062,.03),.5*smoothstep(.6,.85,noiseAt(vec2(q.x*4.3,y*.4+4.)))*smoothstep(.3,.7,big));c=mix(c,vec3(.035,.04,.025),.7*(1.-smoothstep(-.1,.45,y+.4*big)));rough=.3;}
 else if(is==11)rough=.22;
 return surf(c,n,vW,v,rough,0.,open);
#endif
}
// ---- 4: leaves
vec3 leaves(vec3 c,vec3 n,vec3 v,float open){ // a hedge: clumps, and leaves in them, with dark between. Seen against the sun some light comes through
 vec2 q=abs(n.y)>.5?vW.xz:vec2(vW.x+vW.z,vW.y);float far=log2(max(distance(uEye,vW)*.016,1.)),a=textureLod(uNoise,q*(9./64.),far).r,back=max(-dot(v,uSun),0.);
#if LEVEL==0
 float b=textureLod(uNoise,q*(23./64.)+.1,far+1.3).r;c*=(.5+.75*a)*(.55+.9*b);n=normalize(n+vec3(a-.5,.4*(b-.5),b-.5)*1.3);
#else
 c*=.4+1.2*a;
#endif
 return litBy(c,n,vW,0.,60.,open)*(n.y>.5?1.:clamp(.45+.8*vW.y,.45,1.))+c*vec3(1.4,1.5,.5)*uSunCol*(.3*back*back*open);
}
// ---- 5: the pigeon's feathers
vec3 plumage(vec3 c,vec3 n,vec3 v,float open){ // satin; the pigeon itself has a program of its own, BIRD_FS below
 return surf(c,n,vW,v,.55,0.,open);
}
// ---- 6: vehicles: paint, glass, rubber and lamps. vS.x is the finish (the list is in folk.js) and vS.yz two measures that go with it. vSeed holds what is switched
// on: 1 the engine, 2 the brakes, 4 all the indicators, 64 those on the right, 128 on the left; 8 a glass roof, 16 a black one. The part of m after the point is how much metal there is in the paint.
float slab(float x,float a,float b,float fw){return clamp((x-a)/fw+.5,0.,1.)*clamp((b-x)/fw+.5,0.,1.);} // 1 between a and b, with a soft edge one pixel wide
vec3 bodywork(vec3 c,vec3 n,vec3 v,float open){
 vec3 q=vec3(abs(vL.x),vL.yz),fw=fwidth(vL)+1e-4,g=normalize(vN),em=vec3(0.);vec2 st=vS.yz,fs=fwidth(vS.yz)+1e-4;float far=dot(g,v);
 int is=int(vSeed+.5);bool wink=(is&(vL.x>0.?68:132))>0;float slot=vS.x,on=float(is&1),metal=0.,rough=.12,glass1=0.,flake=max(vC.a-6.,0.)*2.,dusk=smoothstep(.4,1.,uGlow),black=0.;
 n=far<-.35?-g:normalize(g+v*max(.04-far,0.)); // where the smooth shading turns away from the eye along an edge it is bent back instead of turned over
 if(slot<1.5){ // paint, with seams, handles, lamps, grille and number plates
  float h=st.y,seam=0.,line=max(fw.z,max(fw.x,fw.y));
  if(q.z>1.5){
   float k=clamp((q.x-.44)/.42,0.,1.),lamp=slab(q.x,.44,.87,fw.x)*slab(h,.605+.045*k,.7+.05*k,fw.y);
   black=max(slab(q.x,-1.,.4,fw.x)*slab(h,.55,.665,fw.y),slab(q.x,-1.,.66,fw.x)*slab(h,.29,.405,fw.y))*step(1.8,q.z);
   float plate=slab(q.x,-1.,.26,fw.x)*slab(h,.425,.535,fw.y)*step(1.9,q.z);
   c=mix(c,vec3(.011),black);c=mix(c,vec3(.3),black*band(h*28.,.22,fw.y*28.)*.35);c=mix(c,vec3(.62),plate);
#if LEVEL==0
   c=mix(c,vec3(.02,.05,.3),plate*slab(vL.x,.225,.3,fw.x));c*=1.-plate*.85*slab(h,.45,.51,fw.y)*band(vL.x*13.,.55,fw.x*13.)*step(vL.x,.2);
   seam=slab(q.x,.6+.1*(q.z-1.5),.608+.1*(q.z-1.5)+line,line)*step(q.z,1.94)*step(.72,h);
#endif
   float eye=1.-smoothstep(.028,.034+fw.y,abs(length(vec2(abs(q.x-.655)-.1,(h-.668-.048*k))))),day=slab(h,.6+.045*k,.62+.05*k,fw.y);
   c=mix(c,mix(vec3(.05,.052,.055),vec3(.4),eye),lamp);em=vec3(1.,.95,.86)*lamp*on*(day*(.7+.5*dusk)+eye*2.2*dusk+.22*dusk);rough=mix(rough,.08,lamp);
   if(wink)em=mix(em,vec3(2.4,.8,.05),lamp*step(.74,q.x));
  }else if(q.z<-1.5){
   float lamp=slab(q.x,.58,.93,fw.x)*slab(h,.735,.875,fw.y),plate=slab(q.x,-1.,.26,fw.x)*slab(h,.6,.71,fw.y)*step(q.z,-1.9);
   black=slab(h,0.,.37,fw.y)*step(q.z,-1.7);c=mix(c,vec3(.012),black);c=mix(c,vec3(.62),plate);
#if LEVEL==0
   c=mix(c,vec3(.02,.05,.3),plate*slab(vL.x,-.3,-.225,fw.x));c*=1.-plate*.85*slab(h,.625,.685,fw.y)*band(vL.x*13.,.55,fw.x*13.)*step(-.2,vL.x);
   seam=max(slab(q.x,.665,.672+line,line)*slab(h,.44,2.,fw.y),slab(h,.43,.437+line,line)*step(q.x,.67))*step(q.z,-1.86);
#endif
   float tube=slab(h,.835,.86,fw.y)+slab(q.x,.86,.885,fw.x)*slab(h,.75,.86,fw.y);
   c=mix(c,vec3(.17,.006,.005),lamp);em=vec3(1.,.022,.012)*lamp*(.03+on*(.06*dusk+min(tube,1.)*(.12+.9*dusk)+((is&2)>0?1.1:0.)));rough=mix(rough,.08,lamp);
   if(wink)em=mix(em,vec3(2.4,.8,.05),lamp*step(.8,q.x));
  }
#if LEVEL==0
  float side=step(.7,q.x),d=st.x,w=fs.x;
  seam=max(seam,side*slab(h,.31,1.5,fw.y)*step(-.1,d)*step(d,2.1)*slab(abs(fract(d+.5)-.5),-1.,.006+.5*w,w)*step(w,.2));           // round the doors
  float grip=side*slab(h,.79,.815,fw.y)*step(0.,d)*step(d,2.)*slab(fract(d),.76,.93,fs.x);c=mix(c,c*1.6+.02,grip);c*=1.-.6*side*slab(h,.765,.79,fw.y)*step(0.,d)*step(d,2.)*slab(fract(d),.76,.93,fs.x);
  c*=1.-.88*min(seam*.9,1.);
#endif
  float sill=slab(q.y,-1.,.27,fw.y);c=mix(c,vec3(.013),sill);black=max(black,sill);
  c=mix(c,vec3(.12,.1,.08),.22*(1.-smoothstep(.22,.6,q.y)));open*=.45+.55*smoothstep(.15,.75,q.y); // dust from the street, and less light down there
  rough=mix(rough,.5,black);flake*=1.-black;
 }else if(slot<2.5){ // front and rear window: black round the edge, and something pale of the seats and the dashboard inside
  float edge=max(slab(abs(st.x),.93,9.,fs.x),max(slab(st.y,-9.,.05,fs.y),slab(st.y,.93,9.,fs.y)));
  float seat=(1.-smoothstep(.1,.16,abs(abs(st.x)-.45)))*slab(st.y,.2,.62,.06)+.5*(1.-smoothstep(.06,.1,st.y));
  c=mix(vec3(.012,.015,.016)+vec3(.02,.019,.018)*seat,vec3(.005),edge);rough=.045;glass1=1.;
 }else if(slot<3.5){rough=.6;open*=.6;}
 else if(slot<4.5){ // a wheel: tyre, rim and five spokes with the dark between them
  float r=length(st),w=max(fs.x,fs.y),a=atan(st.x,st.y)*.7958,spoke=1.-smoothstep(.13,.13+max(w,.02)*1.2,abs(fract(a)-.5)*1.256*max(r,.12)),in1=1.-smoothstep(.64-w,.64+w,r);
  spoke=mix(spoke,.42,(is&32)>0?.7:0.);spoke=max(max(spoke,1.-smoothstep(.15,.15+w,r)),smoothstep(.54,.54+w,r));
  c=mix(vec3(.018,.018,.019)*(1.+.8*smoothstep(.86,.98,r)),mix(vec3(.01),vec3(.42,.43,.45),spoke),in1);metal=in1*spoke*.8;rough=mix(.75,.32,in1);open*=.7;
 }else if(slot<5.5){metal=1.;rough=.3;}
 else if(slot<6.5)rough=.6;
 else if(slot<7.5){float text=band(vL.x*11.,.55,fw.x*11.)*slab(q.x,-1.,.15,fw.x)*step(.5,abs(g.z));c=mix(c,vec3(.02),text);em=vec3(.9,.55,.04)*(1.-text)*(.12+1.1*dusk*on);rough=.4;}
 else if(slot<8.5){ // the roof: of glass or black on some, with a black strip along each side
  float in1=slab(abs(st.x),-1.,.76,fs.x)*slab(st.y,.1,.95,fs.y);if((is&16)>0)c=vec3(.012);
  if((is&8)>0){glass1=in1;c=mix(c,vec3(.01,.012,.013),in1);rough=mix(rough,.05,in1);flake*=1.-in1;}
#if LEVEL==0
  c*=1.-.85*slab(abs(st.x),.9,.912+fs.x,fs.x);
#endif
 }else if(slot<9.5){ // the side windows, with a dark pillar behind the front door; behind the last window comes paint again
  float in1=slab(st.x,.02,1.93-.12*st.y,fs.x)*slab(st.y,.02,.95,fs.y),pane=slab(st.x,.1,.955,fs.x)+slab(st.x,1.045,1.6,fs.x)+slab(st.x,1.65,1.87-.12*st.y,fs.x);pane*=slab(st.y,.08,.9,fs.y);
  vec3 room=vec3(.012,.015,.016)+vec3(.018,.017,.016)*(slab(fract(st.x),.3,.62,.08)*slab(st.y,-1.,.55,.1));
  c=mix(c,mix(vec3(.006),room,pane),in1);rough=mix(rough,mix(.3,.045,pane),in1);flake*=1.-in1;glass1=pane*in1;
 }else if(slot<10.5||slot>14.5&&slot<15.5){ // a bus: its long sides (st.x runs along it), and its nose and tail
  float z=slot<11.?st.x:q.x,fz=slot<11.?fs.x:fw.x,y=st.y,glass,frame=0.,pale=0.;
  if(slot<11.){
   float door=vL.x>0.?slab(z,3.66,4.78,fz)+slab(z,-.42,1.02,fz)+slab(z,-4.42,-3.08,fz):0.,leaf1=vL.x>0.?slab(z,3.72,4.19,fz)+slab(z,4.25,4.72,fz)+slab(z,-.36,.27,fz)+slab(z,.33,.96,fz)+slab(z,-4.36,-3.78,fz)+slab(z,-3.72,-3.14,fz):0.;
   frame=max(slab(y,1.22,2.5,fs.y)*slab(z,-4.85,4.9,fz),door*slab(y,.36,2.5,fs.y));
   glass=mix(slab(y,1.3,2.42,fs.y)*(1.-band(z/1.5+.02,.045,fz/1.5)),slab(y,.52,2.4,fs.y)*leaf1,door)*frame;pale=slab(y,2.5,9.,fs.y);
   c=mix(c,vec3(.62,.63,.62),pale);c*=1.-.6*slab(y,.8,.806+fs.y,fs.y)*(1.-frame);
  }else if(vL.z>0.){
   frame=max(slab(z,-1.,1.19,fz)*slab(y,.93,2.7,fs.y),slab(y,0.,.44,fs.y));glass=slab(z,-1.,1.1,fz)*slab(y,1.,2.4,fs.y);
   float lamp=slab(z,.68,1.04,fz)*slab(y,.58,.74,fs.y),sign1=slab(z,-1.,.8,fz)*slab(y,2.46,2.63,fs.y);
   c=mix(c,vec3(.2),lamp);em=(wink?vec3(2.4,.8,.05):vec3(1.,.95,.84)*on*(.5+2.4*dusk))*lamp+vec3(1.,.42,.03)*sign1*(.25+.5*dusk)*band(vL.x*9.,.62,fw.x*9.)*step(.3,h21(vec2(floor(vL.x*9.),3.)));
  }else{
   frame=max(slab(z,-1.,1.02,fz)*slab(y,1.5,2.5,fs.y),slab(y,0.,.5,fs.y));glass=slab(z,-1.,.95,fz)*slab(y,1.57,2.42,fs.y);
   float lamp=slab(z,.98,1.13,fz)*slab(y,.72,1.42,fs.y);c*=1.-.75*slab(z,-1.,.72,fz)*slab(y,.62,1.12,fs.y)*band(y*16.,.5,fs.y*16.);
   c=mix(c,vec3(.13,.006,.005),lamp);em=(wink&&y>1.05?vec3(2.4,.8,.05):vec3(1.,.022,.012)*(.04+on*(.1+.8*dusk+((is&2)>0?1.9:0.))))*lamp;
  }
  c=mix(c,mix(vec3(.007),vec3(.014,.018,.02),glass),frame);rough=mix(.2,mix(.35,.05,glass),frame);flake=0.;glass1=glass;
  float low=1.-smoothstep(.3,.95,y);c=mix(c,vec3(.12,.1,.08),.3*low);open*=1.-.5*low;
 }else if(slot<11.5){}
 else if(slot<12.5){ // the box of a lorry: white panels with a broad stripe in the colour of the cab
  float roof1=step(.8,g.y),stripe=slab(st.y+.35*st.x,.75,1.12,fs.y+fs.x*.35)*(1.-roof1)*step(abs(g.z),.7);vec3 white=vec3(.66,.66,.64)*vC.r/max(vC.r,1e-4);
  c=mix(white*(1.-.12*roof1),c,stripe);rough=.35;flake=0.;
#if LEVEL==0
  c*=1.-.35*band(st.x/.62,.02,fs.x/.62)*(1.-step(.7,abs(g.z)));c*=1.-.8*step(g.z,-.7)*slab(q.x,-1.,.006+fw.x,fw.x);c*=.9+.2*vnoise(vL.xz*3.+vL.y);
#endif
 }else if(slot<13.5){float lamp=slab(q.x,.6,.84,fw.x);c=mix(c,vec3(.13,.006,.005),lamp);em=vec3(1.,.022,.012)*lamp*(.04+on*(.1+.8*dusk+((is&2)>0?1.9:0.)));rough=.4;}
 else if(slot<14.5){ // the roof of a bus, white with seams, dust and a large number
  c=vec3(.6,.61,.6);rough=.4;flake=0.;
#if LEVEL==0
  c*=1.-.4*band(st.x/1.9,.012,fs.x/1.9);c*=.84+.3*vnoise(vL.xz*1.7);
  vec2 d=vec2((vL.x+.81)/.54,(-1.05-vL.z)/1.25);int k=int(floor(d.x));if(k>=0&&k<3&&d.y>0.&&d.y<1.){ // digits like on a clock: seven strokes, some of them drawn
   int z=is>>8,num=k==0?z/100:k==1?z/10%10:z%10,on7=int[10](119,36,93,109,46,107,123,37,127,111)[num];vec2 e=vec2(fract(d.x)*.58,d.y*1.1);float t=.05,pw=max(fw.x,fw.z);
   #define STROKE(b,cx,cy,hx,hy) ((on7>>b&1)>0?slab(e.x,cx-hx,cx+hx,pw)*slab(e.y,cy-hy,cy+hy,pw):0.)
   float ink=max(max(max(STROKE(0,.29,.12,.17,t),STROKE(3,.29,.55,.17,t)),max(STROKE(6,.29,.98,.17,t),STROKE(1,.14,.33,t,.2))),max(max(STROKE(2,.44,.33,t,.2),STROKE(4,.14,.77,t,.2)),STROKE(5,.44,.77,t,.2)));
   c=mix(c,vec3(.02),ink);}
#endif
 }else{rough=.5;c*=.85+.3*vnoise(vL.xz*3.);c*=1.-.5*slab(q.y,-9.,2.84,.03);}
 // Metallic paint: brighter towards the light, darker away from it.
 if(flake>.02){vec3 h=normalize(v+uSun);float k=max(dot(n,h),0.);k*=k;k*=k;c*=mix(1.,.62+1.5*k*k,flake);}
#if LEVEL==0
 if(glass1>.01)em+=mirror(reflect(-v,n))*(.07*glass1*(.3+.7*open)); // tinted glass mirrors more than paint does
#else
 em+=uSkyCol*(.05*glass1*open);
#endif
 return surf(c,n,vW,v,rough,metal,open)+em;
}
// ---- 7: the poop
vec3 wet(vec3 c,vec3 n,vec3 v,float open){
 return surf(c,n,vW,v,.25,0.,open);
}
// ---- 8: people: skin, hair and clothes. vS: the garment, what it is made of (1 skin, 2 cloth, 3 hair, 4 leather) and how deep in the shade it lies; vL is the place
// on a figure that stands still, and vSeed the number that says what is worn, so that patterns, zips and faces stay where they are however somebody moves.
vec3 person(vec3 c,vec3 n,vec3 v,float open){
 float slot=vS.x,kind=vS.y,ao=vS.z,spec=0.,shine=20.,nv=max(dot(n,v),0.),rim=1.-nv;
#if LEVEL==0
 vec3 q=vL,fw=fwidth(vL)+1e-4;float px=max(fw.x,max(fw.y,fw.z)),near=1.-smoothstep(.006,.03,px),x=abs(q.x);int w=int(vSeed+.5);
 float r=h21(vec2(float(w&4095),float(w>>12))),front=smoothstep(.02,.05,q.z+.02);
 if(slot<2.5&&slot>1.5||slot>2.5&&slot<3.5&&kind>1.5){ // the top: some striped, some open over a shirt, all with a collar and a hem
  if((w&8128)==4736)c=mix(c,vec3(.6,.42,.12),front*band(q.y/.075,.35,fw.y/.075)*(1.-smoothstep(.01,.01+fw.x,abs(x-.05)))); // a bandsman: two rows of brass buttons
  else if(r<.13)c=mix(c,min(c.r,min(c.g,c.b))>.3?vec3(.02,.03,.08):vec3(.6,.58,.53),band(q.y/.062,.4,fw.y/.062));
  else if(r<.42&&slot<2.5){float gap=.018+.05*smoothstep(.95,1.45,q.y);c=mix(c,dot(c,vec3(.33))>.3?vec3(.05,.08,.16):vec3(.55,.54,.5),front*(1.-smoothstep(gap,gap+fw.x,x)));c*=1.-.5*front*(1.-smoothstep(.006,.006+fw.x,abs(x-gap)));}
  c*=1.-.35*(1.-smoothstep(.0,.012+px,abs(q.y-1.452)))*near;
 }
 if(kind>1.5&&kind<2.5){ // folds, and light caught by the nap along the edges
  float k=noiseAt(vec2(q.x*9.+q.z*11.+q.y*4.,q.y*(slot>3.5&&slot<5.5?14.:19.)+q.x*5.))-.5;c*=1.+.16*k*near;n=normalize(n+.75*k*near*vec3(n.z*.3,1.,-n.x*.3));c*=1.+.7*rim*rim*rim;
 }else if(kind>2.5&&kind<3.5){float k=noiseAt(vec2(atan(q.x,q.z+.012)*9.,q.y*7.));c*=.6+.8*mix(.5,k,near);spec=.12;shine=14.;}
 else if(kind>3.5){spec=.12;shine=30.;c*=mix(1.,.35,(1.-smoothstep(.012,.02,q.y))*step(slot,6.5));}
 if(slot<1.5&&q.y>1.54){ // a face: brows, eyes, the shade under the nose and a mouth
  float f=smoothstep(.045,.06,q.z)*near,e=length(vec2(x-.031,(q.y-1.669)*2.3));
  c=mix(c,mix(c,vec3(.42,.4,.39),.7),f*(1.-smoothstep(.0105,.013+px,e)));c=mix(c,vec3(.012,.01,.009),f*max(1.-smoothstep(.0062,.0085+px,length(vec2(x-.031,q.y-1.6695)*vec2(1.,1.25))),slab(q.y,1.6725,1.6755,px)*slab(x,.0185,.0435,px)));
  c*=1.-.6*f*slab(q.y,1.688,1.694,px)*slab(x,.016,.047,px);c*=1.-.35*f*slab(q.y,1.622,1.63,px)*slab(x,-1.,.016,px);
  c=mix(c,c*vec3(.95,.42,.4),f*slab(q.y,1.593,1.605,px)*slab(x,-1.,.022-abs(q.y-1.599)*1.2,px));c*=1.+vec3(.12,-.06,-.08)*f*(1.-smoothstep(.01,.03,length(vec2(x-.045,q.y-1.632))));
 }
 if(kind<1.5){ // skin lets a little light through: it turns red, not grey, where the sun just reaches it
  float d=dot(n,uSun);n=normalize(n+uSun*.22);c*=mix(vec3(1.),vec3(1.18,.92,.84),smoothstep(.55,.0,abs(d-.12)));spec=.05;shine=12.;}
#endif
 return litBy(c*ao,n,vW,spec,shine,open*(.45+.55*ao));
}
// ---- -3: a tank. vS: the finish and its two measures (the list is in tank.js); vC: how much light gets there, how burnt it is, and how fast that track goes round.
const vec3 FLAT[10]=vec3[10](vec3(.42,.012,.01),vec3(.95,.2,.015),vec3(.72,.46,.02),vec3(.012),vec3(.2,.01,.008),vec3(.2,.125,.06),vec3(.62),vec3(.02,.06,.32),vec3(.045,.055,.027),vec3(.12,.1,.06));
vec3 shard(float k){return k<.34?vec3(.018,.033,.018):k<.6?vec3(.052,.076,.027):k<.79?vec3(.165,.18,.095):vec3(.009,.011,.012);}
// The splinter pattern: cells round scattered points, whose straight edges are broken by zigzags. px: metres to a pixel.
vec3 splinter(vec2 p,float px){
 p=mat2(.82,.5,-.62,.9)*p*1.38+3.7;p+=.42*abs(fract(p.yx*vec2(.83,.61)+vec2(.2,.6))*2.-1.);
 vec2 c=floor(p),f=p-c,A=vec2(9.),B=A;float a=99.,b=99.,k=0.,l=0.;
#if LEVEL==2
 for(int i=0;i<4;i++){vec2 q=c+floor(f+.5)-vec2(i&1,i>>1),r=q-c+.2+.6*vec2(h21(q),h21(q+17.3))-f;
#else
 for(int i=0;i<9;i++){vec2 q=c+vec2(i%3,i/3)-1.,r=q-c+vec2(h21(q),h21(q+17.3))-f;
#endif
  float d=dot(r,r),h=h21(q+5.1);if(d<a){b=a;B=A;l=k;a=d;A=r;k=h;}else if(d<b){b=d;B=r;l=h;}}
 return mix(shard(l),shard(k),clamp(.5+dot(A+B,normalize(B-A+1e-5))*.5/(px*1.3),0.,1.));
}
vec3 armour(vec3 n,vec3 v,float open){
 vec3 q=vL,fw=fwidth(q)+1e-4,c,em=vec3(0.);vec2 st=vS.yz,fs=fwidth(st)+1e-5;float slot=vS.x,px=max(fw.x,max(fw.y,fw.z)),ao=vC.r,burnt=vC.g,rough=.74,metal=0.,mud=0.,shine=1.,big=vnoise(q.xz*1.3+q.y*2.1),up=max(n.y,0.);
 if(slot<1.5||slot>6.5&&slot<7.5){ // paint
  c=splinter(q.xz*(1.+.4*max(2.6-q.y,0.)),px)*(.82+.36*big);
  float e=slot<.5?min((1.-abs(st.x))/fs.x,(1.-abs(st.y))/fs.y)*px:1.; // metres from the nearest edge of the plate
#if LEVEL==0
  float fine=vnoise(q.xz*21.+q.y*13.),rub=smoothstep(.35,.8,.55*fine+.45*vnoise(q.zx*3.1+q.y*5.));
  c*=.9+.2*fine;c=mix(c,vec3(.2,.2,.18),.75*rub*(1.-smoothstep(.004,.022+px,e))*min(1.,.03/px));                      // worn down to the primer along the edges
  c*=1.-.65*(1.-smoothstep(.0,.004+px,e))*min(1.,.012/px);                                                               // and dark in the gap to the next plate
  c=mix(c,c*1.5+.012,.5*(1.-up)*smoothstep(.55,.9,vnoise(vec2(q.z*7.+q.x*7.,q.y*.9)))*step(q.y,2.4));                    // run marks
#endif
  if(slot>6.5){float k=band(st.y*4.5,.6,fs.y*4.5);c*=mix(1.,.07,k);ao*=.8;}
 }else if(slot<2.5){ // a track: worn steel, rubber pads and dried mud between. When it goes fast there is nothing but a blur of it.
  float id=floor(st.x+.5),pad=st.y;
  if(st.y>2.5){float k=fract(st.x);pad=slab(k,.18,.82,fs.x)*(1.-slab(abs(q.x),1.5,1.56,fw.x));id=floor(st.x);c=mix(vec3(.012),vec3(.05,.045,.04),slab(k,.06,.94,fs.x));}else c=mix(vec3(.075,.065,.055),vec3(.17,.16,.15),step(1.5,pad)*.7);
  c=mix(c,vec3(.028,.027,.026),st.y>2.5?pad:step(.5,pad)*step(pad,1.5));c*=.75+.5*h21(vec2(id,sign(q.x)));mud=.12+.45*h21(vec2(id,7.));
  c=mix(c,vec3(.04,.037,.033),.85*vC.b);mud=mix(mud,.42,vC.b);rough=.7;ao*=.55+.45*smoothstep(1.,.4,abs(q.y-.4)+.35*step(abs(q.z),2.2));
 }else if(slot<3.5){ // a wheel: a rubber tyre, a painted dish with a ring of bolts, and a hub
  float r=length(st),w=max(fs.x,fs.y),a=atan(st.x,st.y);c=mix(vec3(.05,.068,.03),vec3(.02),smoothstep(.76-w,.76+w,r));
#if LEVEL==0
  float bolt=(1.-smoothstep(.045,.045+w,length(vec2((fract(a*1.5915)-.5)*.628*.46,r-.46))))+(1.-smoothstep(.03,.03+w,length(vec2((fract(a*.9549)-.5)*1.047*.19,r-.19))));
  c=mix(c,vec3(.16),.7*min(bolt,1.)*min(1.,.06/w));c*=1.-.6*slab(r,.7,.77,w)-.4*slab(r,.3,.35,w);
#endif
  mud=.12+.4*big;ao*=.75;rough=.7;
 }else if(slot<4.5){c=vec3(.02);rough=.75;mud=.1;}
 else if(slot<5.5){c=vec3(.075,.07,.065);metal=.3;rough=.6;}
 else if(slot<6.5){c=vec3(.012,.018,.02);rough=.06;
#if LEVEL==0
  em=mirror(reflect(-v,n))*vec3(.13,.16,.2)*open*(1.-burnt);
#endif
 }else if(slot<8.5){ // a fan under its grating: rings and spokes, and the blades below turn as long as the engine runs
  float r=length(st),w=max(fs.x,fs.y),a=atan(st.x,st.y),t=a*1.1141+uTime*(burnt>.01?0.:9.),blade=smoothstep(.3,.7,abs(fract(t)-.5)*2.);
  float grate=max(band(r*9.,.2,w*9.),slab(abs(fract(a*1.2732)-.5)*.785*r,-1.,.016,w));c=mix(vec3(.004)+vec3(.016,.016,.014)*blade*smoothstep(.95,.3,r),vec3(.045,.055,.03),max(grate,smoothstep(.95-w,.95+w,r)));ao*=mix(.6,1.,grate);
 }else if(slot<9.5){c=mix(vec3(.05,.052,.026),vec3(.17,.15,.095),st.x)*(.7+.6*vnoise(vec2(q.x*8.+q.z*5.,q.y*17.+q.z*9.)));rough=.95;}
 else if(slot<10.5){c=vec3(.5,.5,.46);c=mix(c,vec3(.06,.08,.035),.8*smoothstep(.5,.7,vnoise(q.xz*31.+q.y*27.)));}
 else if(slot<11.5){c=FLAT[int(st.x+.5)];rough=st.x>5.5&&st.x<6.5?.12:.5;if(st.x<.5||st.x>.5&&st.x<1.5)em=c*.05;}
 else{c=vec3(.006);rough=.9;ao*=.5;}
 // Dust on what lies flat, dried mud further down, and soot round the exhausts.
 float low=1.-smoothstep(.3,1.35,q.y);mud=max(mud,low*(.22+.7*smoothstep(.35,.8,vnoise(q.zy*vec2(2.7,4.)+q.x)))*(slot<3.6?1.:.4));
#if LEVEL==0
 mud=max(mud,up*(.03+.2*smoothstep(.45,.85,vnoise(q.xz*2.3+4.))));
#else
 mud=max(mud,up*.05);
#endif
 c=mix(c,vec3(.135,.112,.08)*(.8+.4*big),mud*.8);vec2 pipe=vec2(abs(q.x)-1.28,q.y-1.5);c*=1.-.8*step(q.z,-3.)*smoothstep(-2.9,-3.45,q.z)*exp(-dot(pipe,pipe)*7.);
 if(burnt>.001){ // burnt out: soot, bare steel that has gone brown, and white ash where it was hottest
  float k=smoothstep(0.,.35,burnt*1.45-.45*vnoise(q.xz*1.9+q.y*1.7)-.12*(1.-smoothstep(.5,1.4,q.y))),f=vnoise(q.xz*5.+q.y*7.),g=vnoise(q.xz*1.1+q.y*2.3+9.);
  vec3 b=mix(vec3(.0085,.008,.0078),vec3(.034,.017,.0095),smoothstep(.45,.8,g)*(.3+.7*f));b=mix(b,vec3(.13,.126,.12),up*smoothstep(.5,.85,big)*(.25+.4*f));c=mix(c,b*(.7+.6*f)+c*.015,k*.985);em*=1.-k;rough=mix(rough,.95,k);metal*=1.-k;shine-=.4*k;}
 return surf(c,n,vW,v,rough,metal,open*ao)*mix(1.,ao,.35)*shine+em;
}
// ---- 3.3: what the pigeon wears. c is its colour and vS the place on the surface, counted in stitches, threads or grains, and then what it is made of: the
// numbers are those of "made" in looks.js. Close up every finish has a relief of its own; further off, and on Snabbast, only the way it takes the light is left.
#if LEVEL<2
float relief(vec2 p,int f){ // 0 deep down to 1 on top
 vec2 q=fract(p),w=sin(3.1416*q);
 if(f<3){float x=abs(q.x-.5)*2.,h=sqrt(max(sin(3.1416*x),0.))*(.62+.38*cos(6.2832*(p.y-.5*x)));return f==1?h:.35*h+.65*(.5+.5*cos(1.5708*(p.x-.5)));} // knitted: every column a row of Vs. Ribbed: two up, two down
 if(f==3)return mod(floor(p.x)+floor(p.y),2.)<.5?w.x*(.4+.6*w.y):w.y*(.4+.6*w.x); // woven: over one thread and under the next
 if(f==4)return .5+.5*sin(6.2832*(p.x+p.y))*(.75+.25*w.y);                          // twill: slanting lines
 if(f==6){float a=abs(noiseAt(p)-.5),b=abs(noiseAt(p*1.7+7.3)-.5);return smoothstep(0.,.13,min(a,b*1.2));} // leather: creases between the grains
 if(f==9)return .5*noiseAt(p)+.5*noiseAt(p*2.3+3.7);                                  // fur
 if(f==17)return .6*noiseAt(vec2(p.x*2.,p.y*.35))+.4*noiseAt(vec2(p.x*5.,p.y*.6)+4.); // horn: streaks along it
 return .6*noiseAt(p)+.4*noiseAt(p*2.7+9.1);                                          // felt, paper, hammered metal
}
#endif
vec3 dressed(vec3 c,vec3 n,vec3 v,float open){
 int f=int(vS.z+.5);float h=.5,fine=0.,nv;vec3 flat1=n;
#if LEVEL<2
 {vec2 p=vS.xy,px=dFdx(p),py=dFdy(p);vec3 a=dFdx(vW),b=dFdy(vW);float lx=length(px),ly=length(py);fine=1.-smoothstep(.25,.75,max(lx,ly));
  // how deep the relief is, in stitches or grains, for each finish
  float deep=f==1?.42:f==2?.7:f==3?.3:f==4?.12:f==5?.28:f==6?.13:f==9?.85:f==10?.05:f==15?.16:f==17?.1:0.;
  if(f==13||f==18)flat1=normalize(cross(a,b));if(dot(flat1,v)<0.)flat1=-flat1;
  if(deep>0.&&fine>0.){h=relief(p,f);float size=(length(a)+length(b))/max(lx+ly,1e-6); // (metres for each stitch)
   vec3 r=cross(b,n),s=cross(n,a);float d=dot(a,r);n=normalize(abs(d)*n-sign(d)*deep*size*fine*(r*(relief(p+px,f)-h)+s*(relief(p+py,f)-h)));h=mix(.5,h,fine);}}
#endif
 nv=max(dot(n,v),0.);float e=1.-nv,e2=e*e;
 if(f<6||f==8||f==9||f==10){ // cloth, felt, velvet, fur and paper: no shine, but loose fibres that catch the light along the edges
  float edge=f==8?2.6*e2*e:f==5?1.1*e2:f==9?.9*e2:f==10?.1*e2:.75*e2*e;
  if(f==8)c*=.55+.45*e;
  c*=(f<3||f==9?.42+1.16*h:f==3||f==4?.72+.56*h:.86+.28*h);
  return litBy(c*(1.+edge),n,vW,f==10?.05:0.,12.,open);}
 if(f==6)return surf(c*(.7+.6*h),n,vW,v,.52-.1*h,0.,open);          // leather
 if(f==7){float sheen=e2*.5;return surf(c*(1.+sheen),n,vW,v,.36,0.,open)+c*uSunCol*.22*pow(max(1.-abs(dot(normalize(v+uSun),n)-.86)*3.,0.),2.)*open;} // silk and satin: a broad, soft gleam
 if(f==17)return surf(c*(.75+.5*h),n,vW,v,.38,0.,open);              // horn
 if(f==11)return surf(c,n,vW,v,.14,0.,open);                         // lacquer, plastic, rubber
 if(f==12){                                                          // dark glass: it mirrors more than it shows
#if LEVEL==0
  return surf(c,n,vW,v,.04,0.,open)+mirror(reflect(-v,n))*(.07+.1*e2);
#else
  return surf(c,n,vW,v,.1,0.,open)+uSkyCol*(.08+.5*e2*e)*smoothstep(-.1,.5,reflect(-v,n).y);
#endif
 }
 if(f==13){                                                          // a cut stone: light that goes in comes out again somewhere else, a new way for every facet
  vec3 r=refract(-v,flat1,.6);float in1=.5+.5*sin(dot(r,vec3(17.,23.,13.))+dot(flat1,vec3(5.,3.,7.)));
  return surf(c*.35,flat1,vW,v,.05,0.,open)+c*(uSkyCol+uSunCol*.35)*(.25+1.7*in1*in1*in1);}
 if(f==18){                                                          // glitter: every flake lies its own way, in the colours of the rainbow
  vec2 k=floor(vS.xy);float a=h21(k),b=h21(k+31.7);vec3 m=normalize(n+.75*fine*vec3(a-.5,b-.5,h21(k+9.2)-.5));float g=max(dot(reflect(-v,m),uSun),0.);
  vec3 hue=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+a+nv*1.6));
  return surf(mix(c,c*(.4+1.2*hue),.6),m,vW,v,.3,.6,open)+hue*uSunCol*(g*g*g*g*1.2+.1*fine*step(.82,b));}
 // Metal: 14 polished, 15 hammered or worn, 16 brushed. It has no colour of its own but in what it mirrors.
 float rough=f==14?.2:f==15?.36:.3;
#if LEVEL==0
 if(f==14)rough+=.1*noiseAt(vS.xy*3.)-.05;else if(f==16)rough+=.16*(noiseAt(vec2(vS.x*.7,vS.y*9.))-.5);
 return surf(c*(f==15?.6+.55*h:1.),n,vW,v,rough,1.,open)+c*(uSkyCol*.3+uSunCol*(.1+.16*max(dot(n,uSun),0.)))*open; // (the last is what comes back from the thing itself and the bird)
#else
 vec3 r=reflect(-v,n),env=mix(uGroundCol*1.3,uSkyCol*1.9,smoothstep(-.35,.55,r.y));
 return litBy(c*.5*(f==15?.6+.8*h:1.),n,vW,f==14?3.:1.4,f==14?60.:18.,open)+c*env*1.05+env*.25*e2*e2;
#endif
}
void main(){
 vec3 v=uEye-vW,dl=fwidth(vL)+1e-4;float far=length(v);v/=far;
 vec3 g=normalize(vN),n=dot(g,v)<0.?-g:g,alb=vC.rgb,em=vec3(0.);float spec=0.,open=skyShare(vW,n),m=vC.a;
 if(m>.5&&m<1.5){o=vec4(tone(fogged(n.y>.4?roof(alb,n,v,far,dl):wall(alb,n,v,far,dl,open),vW)),vA);return;} // a house
 else if(m>3.5){o=vec4(tone(fogged(m<4.5?leaves(alb,n,v,open):m<5.5?plumage(alb,n,v,open):m<6.5?bodywork(alb,n,v,open):m<7.5?wet(alb,n,v,open):person(alb,n,v,open),vW)),vA);return;}
 else if(m<-2.5){o=vec4(tone(fogged(armour(n,v,open),vW)),vA);return;} // a tank
 else if(m>3.1){o=vec4(tone(fogged(dressed(alb,n,v,open),vW)),vA);return;} // what the pigeon wears
 else if(m>2.5){alb*=1.+.85*pow(1.-max(dot(n,v),0.),2.5);} // cloth: felt, knit and velvet catch the light along their edges
 else if(m>2.1){o=vec4(tone(fogged(built(alb,n,v,dl,open),vW)),vA);return;} // a crane, a ship, a bridge, a tower
 else if(m>1.5){em=alb*1.6;alb=vec3(0.);} // shines by itself
 else if(m<-1.5){ // polished metal: it mirrors the sky above and the ground below, with a hard highlight
  vec3 r=reflect(-v,n);float edge=pow(1.-max(dot(n,v),0.),4.);
  vec3 env=mix(uGroundCol*1.3,uSkyCol*1.9,smoothstep(-.35,.55,r.y));
  em=alb*env*1.1+env*.3*edge;spec=3.;alb*=.5;}
 else if(m<-.5){ // glossy: paint, glass and wet things
  float edge=pow(1.-max(dot(n,v),0.),4.);spec=.8;
#if LEVEL==0
  em=mirror(reflect(-v,n))*(.045+.6*edge);
#else
  em=uSkyCol*.5*edge;
#endif
 }
 o=vec4(tone(fogged(litBy(alb,n,vW,spec,60.,open)+em,vW)),vA);
}`;
const DEPTH_FS=`#version 300 es
precision highp float;in vec3 vW,vN,vL,vS;in vec4 vC;flat in float vSeed;in float vA;void main(){}`;
// ---- The ground: one huge square whose streets, pavements, lawns and squares are worked out from the place in the city.
const GROUND_VS=`#version 300 es
layout(location=0) in vec3 aPos;uniform mat4 uVP;uniform vec4 uCentre;out vec3 vW; // uCentre.w: 0 the ground, 1 the road of a bridge that runs north, 2 of one that runs east (drawDecks in places.js)
void main(){vW=uCentre.w>1.5?uCentre.xyz+vec3(aPos.z,aPos.y,-aPos.x):uCentre.w>.5?uCentre.xyz+aPos:vec3(aPos.x*1700.+uCentre.x,0.,aPos.y*1700.+uCentre.z);gl_Position=uVP*vec4(vW,1.);}`;
const GROUND_FS=`#version 300 es
precision highp float;
in vec3 vW;out vec4 o;uniform sampler2D uCity,uGround;uniform highp vec4 uCentre;
${LIGHT}
// Small paving stones, every other row half a stone along. t counts stones each way and f is how much of one a pixel covers. Gives back their shade, 0 to 1,
// and in joint how much of the pixel lies between them; tilt is which way the rounded stone faces there.
float setts(vec2 t,vec2 f,out float joint,inout vec2 tilt){
 t.x+=.5*floor(t.y);vec2 i=floor(t),k=t-i-.5;float fade=1.-smoothstep(.3,.9,max(f.x,f.y));
 joint=1.-(1.-band(t.x-.93,.14,f.x))*(1.-band(t.y-.93,.14,f.y));tilt=k*abs(k)*1.6*fade;return mix(.5,h21(i),fade);}
void main(){
 vec2 p=vW.xz,fw=max(fwidth(p),1e-4),cell=floor(p/42.),q=p-cell*42.,tilt=vec2(0.);
 ivec4 plan=ivec4(texture(uCity,(cell+.5)/64.)*255.+.5);                                                                 // what stands here, where the river goes on, which district, which sort of park
 float px=max(fw.x,fw.y),type=float(plan.r),gloss=0.,joint=0.; // gloss: 0 matt, 1 wet
 if(uCentre.w>.5){if(uCentre.w<1.5)q.y=21.;else q.x=21.;type=0.;} // on a bridge the street goes on as in the middle of a block
 else if(plan.r==4){int a=q.x<8.1?0:q.x>33.9?2:1,b=q.y<8.1?0:q.y>33.9?2:1;if((a==1&&b==1)||(plan.g&(b==1?(a==0?1:2):a==1?(b==0?4:8):b==0?(a==0?16:32):(a==0?64:128)))!=0)discard;} // the river (the ground reaches a hand's width in under the ends of the bridges, or a hair of what is below would show)
 bool rx=q.x<5.||q.x>37.,rz=q.y<5.||q.y>37.;vec3 c;
 int zone=plan.b,street=uCentre.w>.5?0:int(texture(uCity,(vec2(rx?floor(p.x/42.+.5):cell.x,rz?floor(p.y/42.+.5):cell.y)+.5)/64.).b*255.+.5); // (both halves of a street are paved alike)
 // The picture of what the ground is made of (groundPicture in props.js) at three sizes: g as it is, d for what shows close by, w for what varies from street to street.
 vec4 g=texture(uGround,p*(1./11.7));
#if LEVEL==0
 vec4 d=texture(uGround,p.yx*(1./2.9)),w=texture(uGround,p*(1./67.)+.31);
#else
 vec4 d=g,w=vec4(.25+.5*g.b);
#endif
 vec2 e2=min(q-5.,37.-q);float e=min(e2.x,e2.y),hard=1.,hollow=0.; // hard: water stays on it, hollow: and gathers here
 if((rx||rz)&&street==1){ // ---- a lane in the old town: round cobbles, larger flat ones where the wheels go, and a gutter
  vec2 s=q-42.*step(21.,q);bool both=rx&&rz;float side=rx?s.x:s.y,across=both?9.:abs(side),along=rx?p.y:p.x,wheel=both?0.:smoothstep(.55,.4,abs(abs(across-1.45)-.8));
  vec2 t=(wheel>.5?vec2(along/.5,side/.3):vec2(along,side)/.17),f=wheel>.5?vec2(px/.5,px/.3):vec2(px/.17);float k=setts(t,f,joint,tilt);tilt*=wheel>.5?.3:1.;
  c=mix(mix(vec3(.105,.098,.092),vec3(.235,.215,.19),k),vec3(.21,.2,.185)*(.8+.4*k),wheel*.6)*(.68+.64*g.b)*(.75+.5*d.r);
  c=mix(c,mix(vec3(.04,.036,.03),vec3(.04,.055,.018),smoothstep(.45,.62,g.b)),joint*.75);gloss=.4;hollow=-.02;
  if(!both){float gut=cover(across,4.45,4.8,px),kerb=cover(across,4.8,5.2,px);c*=1.-.45*gut;hollow+=.12*gut;c=mix(c,vec3(.27,.26,.24)*(.75+.5*d.r)*(1.-.5*band(along,.03,px)),kerb);}
 }else if(rx||rz){ // ---- the street
  float worn=w.b,old=smoothstep(.45,.6,worn);
  c=vec3(.043,.047,.055)*(.6+.8*worn)*(.7+.6*d.r);gloss=.3;
#if LEVEL==0
  // Where it has been dug up and mended: a square of newer, darker asphalt with a seam of tar round it.
  vec2 ps=vec2(8.3,6.1),pc=floor(p/ps),pq=p-pc*ps;float ph=h21(pc);
  if(ph>.74){vec2 a=vec2(.6,.5),b=vec2(1.8+4.8*fract(ph*37.),1.+2.6*fract(ph*71.));
   float in1=cover(pq.x,a.x,b.x,fw.x)*cover(pq.y,a.y,b.y,fw.y),in2=cover(pq.x,a.x+.05,b.x-.05,fw.x)*cover(pq.y,a.y+.05,b.y-.05,fw.y);
   c=mix(c,ph>.93?vec3(.075,.074,.073)*(.7+.6*d.r):vec3(.03,.032,.037)*(.8+.4*d.r),in2);c*=1.-.7*(in1-in2);old*=1.-in1;}
#endif
#if LEVEL==0
  c*=1.-.62*(1.-smoothstep(.05,.42,g.g))*smoothstep(.4,.52,worn)-.4*old*(1.-smoothstep(.1,.6,d.g));
#else
  c*=1.-.5*(1.-smoothstep(.02,.24,g.g))*smoothstep(.4,.52,worn); // (points twice as big here)
#endif
                                // cracks, wide ones and fine ones
  vec2 s=q-42.*step(21.,q);
  if(rx!=rz){
   float side=rx?s.x:s.y,across=abs(side),along=rx?p.y:p.x,at=rx?q.y:q.x,into=min(at-5.,37.-at),fa=rx?fw.x:fw.y,fl=rx?fw.y:fw.x,paint=0.,track=0.;
#if LEVEL==0
   // Narrow trenches where cables were laid, one along the street and some across it, and cracks across the street that are mended with a line of tar.
   float st=h21(vec2(floor((rx?p.x:p.y)/42.+.5),rx?3.:8.)),t1=abs(side-(st-.5)*6.),t2=abs(at-11.-20.*fract(st*17.+floor(along/42.)*.37)),on=step(.3,st);
   if(min(t1,t2)<.5){float tr=max(cover(t1,-1.,.4,fa)*on,cover(t2,-1.,.35,fl)),se=max(cover(t1,.36,.41,fa)*on,cover(t2,.31,.36,fl));c=mix(c,vec3(.036,.038,.043)*(.75+.5*d.r),tr*.75)*(1.-.6*se);}
   float snake=abs(mod(along,15.7)-7.8+2.4*(w.b-.5)+1.5*(g.b-.5)+.5*(d.b-.5));if(snake<.3)c=mix(c,vec3(.014),.85*cover(snake,-1.,.032,fl)*step(.25,fract(st*7.+floor(along/15.7)*.41)));
   c*=1.-.45*cover(abs(across-2.93+.09*(g.b-.5)),-1.,.022,fa);                                                          // the seam between two strips of asphalt
#endif
   bool plain=street==4||street==5;if(across<2.85){ // a lane
    float lane=abs(across-1.45);track=smoothstep(.5,.06,abs(lane-.8));c*=1.+.34*track*(.4+worn);gloss+=.3*track;       // tyres have polished two tracks in it
    c=mix(c,vec3(.018,.0175,.017),smoothstep(.62,.0,lane)*(.2+.62*smoothstep(12.,2.5,into))*smoothstep(.3,.68,g.b));    // and between them cars have dripped oil, most of all where they wait
    paint=min(cover(across,-.001,.075,fa)*2.,1.)*band(along/6.,.5,fl/6.)*step(4.,into)*(street==4?0.:1.);              // the line in the middle
#if LEVEL==0
    vec2 lid=vec2(side-1.5,mod(along,21.)-6.);float r=length(lid);
    if(r<.9){float near=1.-smoothstep(.03,.16,px);c=mix(c,vec3(.034)*(.75+.5*d.r),cover(max(abs(lid.x),abs(lid.y)),-1.,.55,px)*.8); // an iron lid, with a collar of newer asphalt round it
     c=mix(c,vec3(.06,.055,.05)*(.45+.9*band(lid.x/.11,.5,fa/.11)*band(lid.y/.11,.5,fl/.11)+.3*(1.-near)),cover(r,-1.,.34,px));c*=1.-.65*cover(r,.33,.375,px);}
#endif
   }else{ // by the kerb
    float edge=smoothstep(3.6,4.8,across);c=mix(c,vec3(.088,.077,.06)*(.5+d.r),edge*(.05+.98*g.b*g.b));                 // grit and dirt gather there
    if(side>0.)paint=(cover(side,2.9,3.,fa)*band(along/1.4,.5,fl/1.4)+cover(side,3.,4.8,fa)*band((at-9.7)/5.6+.009,.018,fl/5.6))*step(4.4,into)*(plain?0.:1.); // bays
   }
   if(into<3.2&&!plain)paint=max(paint,cover(into,.5,3.,fl)*cover(across,-9.,4.3,fa)*band((rx?p.x:p.y)/1.1,.5,fa/1.1));          // the crossing
   if(paint>0.){float keep=smoothstep(.2,.42,.5*g.b+.35*d.r+.35*d.b-.14*track-.12*old+.03);c=mix(c,vec3(.6,.59,.55)*(.72+.4*d.r),paint*keep*.94);gloss=mix(gloss,.5,paint*keep);} // worn off in flakes, most where tyres pass
   if(across>4.2){ // the gutter with its drains, and the kerb with its edge rubbed light
#if LEVEL==0
    vec2 hole=vec2(across-4.56,mod(along,21.)-13.);c=mix(c,vec3(.07,.066,.062)*(1.-.85*band(hole.y/.09,.45,fl/.09)),cover(abs(hole.x),-1.,.2,fa)*cover(abs(hole.y),-1.,.27,fl));
#endif
    float kerb=cover(across,4.82,5.2,fa);c*=1.-.62*cover(across,4.62,4.82,fa);
    c=mix(c,mix(vec3(.3,.29,.275)*(.72+.56*d.r),vec3(.42,.41,.39),cover(across,4.8,4.88,fa))*(1.-.5*band(along,.025,fl)),kerb);gloss=mix(gloss,.25,kerb);hollow=-.6*kerb;
   }
   hollow+=.2*smoothstep(3.7,4.5,across);
  }else{ // where two streets meet: turning wheels
   float r=length(abs(s)-vec2(5.));c*=1.+.2*(smoothstep(.5,.06,abs(r-3.4))+smoothstep(.5,.06,abs(r-5.1)));
   c=mix(c,vec3(.02),.5*smoothstep(.45,.75,g.b)*smoothstep(4.,1.,length(s)));
  }
 }else{
  float house=h21(cell+3.);
  vec3 grass,gravel;
  if(e>=3.&&type<1.5||zone==4){
   grass=mix(vec3(.027,.068,.015),vec3(.047,.092,.022),d.a*.8+.45*(g.b-.2))*(.5+1.05*d.a)*(.8+.4*w.b);
   grass=mix(grass,vec3(.02,.058,.022)*(.6+.8*d.a),.7*smoothstep(.56,.64,g.b));                                          // clover
   grass=mix(grass,vec3(.085,.07,.043)*(.6+.8*d.r),smoothstep(.36,.26,g.b)*smoothstep(.62,.42,d.b));                     // worn down to the soil
   gravel=mix(vec3(.115,.095,.068),vec3(.235,.205,.158),smoothstep(.2,.6,g.b*.6+w.b*.4))*(.5+.98*d.r)*(.8+.4*g.b); // darker where it is damp or has been trodden down
  }
  if(e<3.){ // ---- the pavement: a kerb, a strip of setts, slabs, and setts again. What slabs they are differs from block to block.
   float along=e2.x<e2.y?p.y:p.x,fe=px;
   if(e<.22){c=vec3(.3,.29,.275)*(.72+.56*d.r)*(1.-.5*band(along,.025,px));gloss=.25;}
   else if(e<.72||e>2.5){vec2 f=vec2(px/.125);float k=setts(vec2(along,e)/.125,f,joint,tilt);c=mix(vec3(.1,.1,.102),vec3(.22,.205,.19),k)*(.75+.5*d.r);c=mix(c,mix(vec3(.045,.04,.032),vec3(.04,.055,.018),smoothstep(.45,.65,g.b)),joint*.8);}
   else{
    vec2 size=house<.4?vec2(.7,.445):house<.75?vec2(.35,.356):vec2(1.05,.593),t=vec2(along,e-.72)/size,f=vec2(px)/size;t.x+=.5*floor(t.y)*step(house,.4)+.33*floor(t.y)*step(.75,house);
    vec2 i=floor(t);float fade=1.-smoothstep(.3,.9,max(f.x,f.y)),k=mix(.5,h21(i+cell),fade);
    joint=1.-(1.-band(t.x,.02/size.x,f.x))*(1.-band(t.y,.02/size.y,f.y));float lit1=band(t.x-.02/size.x,.02/size.x,f.x)+band(t.y-.02/size.y,.02/size.y,f.y);
    c=(house<.75?vec3(.2,.195,.185):vec3(.225,.205,.19))*(.78+.44*k)*(.8+.4*d.r)*(.74+.52*g.b);c*=1.+.16*min(lit1,1.);tilt=(vec2(h21(i+7.),h21(i+13.))-.5)*.05*fade;
    c*=1.-.55*step(.93,k)*fade*step(.5,house);                                                                         // here and there one that has been changed
    c=mix(c,mix(vec3(.06,.055,.045),vec3(.045,.06,.02),smoothstep(.45,.62,g.b)),joint*.8);
   }
   if(zone==4&&e>1.65&&e<2.95&&type<.5)c=grass*1.05; // a strip of grass between the pavement and the gardens
   else if(zone==5&&e>.25&&type<.5)c=vec3(.15,.148,.142)*(.7+.6*d.r)*(.7+.6*g.b); // in the harbour only concrete
   c*=1.-.3*smoothstep(.42,.25,g.b);gloss=.25;hollow=-.06;
  }else if(type<.5&&zone==1){ // ---- a yard in the old town: cobbles in arcs, with a well-worn way across
   float u=p.x/1.5,m=fract(u)-.5;vec2 t=vec2(m*1.5,p.y+1.1*m*m)/.16;float k=setts(t+vec2(floor(u)*7.,0.),fw/.16,joint,tilt);c=mix(vec3(.12,.105,.09),vec3(.26,.225,.18),k)*(.68+.6*g.b)*(.75+.5*d.r);c=mix(c,mix(vec3(.045,.04,.032),vec3(.04,.055,.018),smoothstep(.4,.6,g.b)),joint*.75);gloss=.3;
  }else if(type<.5&&zone==2){ // ---- the centre: large slabs of granite, light and dark in long bands
   vec2 t=p/vec2(1.4,.7),f=fw/vec2(1.4,.7);t.x+=.5*floor(t.y);vec2 i=floor(t);float k=mix(.5,h21(i),1.-smoothstep(.3,.9,max(f.x,f.y))),bands=band((p.x+p.y)/8.4,.22,(fw.x+fw.y)/8.4);joint=1.-(1.-band(t.x,.014,f.x))*(1.-band(t.y,.02,f.y));
   c=mix(vec3(.27,.262,.25),vec3(.125,.124,.126),bands)*(.85+.3*k)*(.8+.4*d.r)*(.78+.44*g.b);c*=1.-.6*joint;gloss=.4;
  }else if(type<.5&&zone==5){ // ---- the works: cast concrete with joints of tar, oil, and lines that were yellow once
   vec2 t=p/6.;float seam=1.-(1.-band(t.x,.012,fw.x/6.))*(1.-band(t.y,.012,fw.y/6.)),id=h21(floor(t));c=vec3(.17,.168,.16)*(.8+.35*id)*(.7+.6*d.r)*(.65+.7*g.b);c=mix(c,vec3(.03,.029,.028),smoothstep(.6,.72,g.b+.25*(w.b-.5))*.75);c*=1.-.75*seam;
   vec2 r=q-21.;float line=cover(abs(abs(r.x)-10.6),-1.,.07,px)*step(abs(r.y),11.)*step(.3,g.b+d.r*.3);c=mix(c,vec3(.42,.3,.05),line*.75);gloss=.3;
  }else if(type<.5&&zone==4){ // ---- gardens: mown grass, a drive and a path to each door
   vec2 r=q-21.,a=abs(r);float stripe=band((r.x*.8+r.y)/1.6,.5,(fw.x+fw.y)/1.6);c=grass*(1.06+.16*(stripe-.5));
   float path=min(max(abs(a.x-1.4)-.55,a.y-13.),max(abs(a.y-7.)-.5,abs(a.x-3.4)-2.));path=min(path,max(abs(a.x-3.7)-1.4,8.8-a.y))+.18*(g.b-.5);float on=cover(path,-99.,0.,px);hard=on;c=mix(c,house<.5?gravel*.95:vec3(.2,.19,.175)*(.75+.5*d.r)*(1.-.5*joint),on);
  }else if(type<.5&&zone==3){ // ---- lawns between the slabs, with paths of asphalt that nobody follows, and the paths that they walk instead
   vec2 r=q-21.;c=grass*1.02;float path=min(abs(abs(r.x)-1.6)-.9,abs(r.y+.15*r.x)-1.1),worn=abs(r.x-r.y*.9+3.*(w.b-.5))-.35+.5*(d.b-.5);c=mix(c,vec3(.1,.085,.06)*(.7+.6*d.r),smoothstep(.25,-.1,worn)*.7);
   float on=cover(path,-99.,0.,px+.03);hard=on;c=mix(c,vec3(.085,.087,.09)*(.7+.6*d.r)*(.8+.4*g.b),on);c=mix(c,vec3(.24,.235,.22),cover(abs(path-.05),-1.,.05,px)*.6);
  }else if(type<.5){ // ---- the yard between the houses: lawn and gravel with an edge of stone between them
   float k=noiseAt(p*.22+7.)-.52;c=mix(grass,gravel*.85,smoothstep(-.008,.008,k));c=mix(c,grass*.9,smoothstep(.6,.78,d.a+.35*(d.b-.5)+.5*smoothstep(.07,.0,k)-.12)*step(0.,k)*.8);hard=smoothstep(-.008,.02,k);c=mix(c,vec3(.24,.235,.22)*(.7+.6*d.r),(1.-smoothstep(.012,.022,abs(k)))*(1.-smoothstep(.1,.4,px)));
  }else if(type>3.5){ // ---- the quays of the river: setts, and a rim of long stones
   vec2 t=p*vec2(4.5,6.);float k=setts(t,fw*vec2(4.5,6.),joint,tilt);tilt*=.4;c=mix(vec3(.13,.122,.115),vec3(.24,.225,.2),k)*(.74+.52*g.b)*(.75+.5*d.r);c=mix(c,vec3(.045,.042,.036),joint*.7);gloss=.3;
  }else if(type>2.5){ // ---- canal street: brick quays, and a hole where the water shows through from below
   if(q.x>16.5&&q.x<25.5&&q.y>8.&&q.y<34.)discard;
   vec2 t=p*vec2(4.5,9.);float k=setts(t,fw*vec2(4.5,9.),joint,tilt);tilt*=.4;
   c=mix(vec3(.115,.055,.042),vec3(.25,.13,.095),k)*(.74+.52*g.b)*(.75+.5*d.r);c=mix(c,mix(vec3(.05,.042,.035),vec3(.04,.055,.018),smoothstep(.45,.62,g.b)),joint*.75);
  }else if(type<1.5){ // ---- a park: a mown lawn with a ring of gravel and paths to its corners
   vec2 r=q-21.;int sort=plan.a;c=grass*(1.02+.22*(band((r.x+r.y)/3.4,.5,(fw.x+fw.y)/3.4)-.5));
   if(sort==1){ // a football pitch
    vec2 a=abs(r);c=grass*(1.05+.3*(band(r.y/4.4,.5,fw.y/4.4)-.5));float l=max(max(cover(abs(a.x-8.6),-1.,.06,px)*step(a.y,10.46),cover(abs(a.y-10.4),-1.,.06,px)*step(a.x,8.66)),max(cover(a.y,-1.,.06,px)*step(a.x,8.6),cover(abs(length(r)-2.2),-1.,.06,px)));
    l=max(l,max(cover(abs(a.x-4.),-1.,.06,px)*step(7.2,a.y)*step(a.y,10.4),cover(abs(a.y-7.2),-1.,.06,px)*step(a.x,4.)));l=max(l,cover(length(vec2(r.x,a.y-8.4)),-1.,.14,px));c=mix(c,vec3(.55,.56,.52)*(.7+.5*d.a),l*.85);c=mix(c,vec3(.09,.075,.045)*(.6+.8*d.r),.6*smoothstep(2.6,.6,length(vec2(r.x*.8,a.y-10.))+1.5*(d.b-.5)));
   }else if(sort==2){ // a pond with a rim of stones, and gravel round it
    float far=length(r)+.9*sin(atan(r.x,r.y)*3.+house*9.)+.35*sin(atan(r.x,r.y)*7.),shore=cover(far,6.9,7.45,px),path=cover(abs(length(r)-9.6),-1.,1.,px);hard=path;c=mix(c,gravel,path);c=mix(c,vec3(.23,.22,.2)*(.7+.6*d.r)*(.8+.4*h21(floor(vec2(atan(r.x,r.y)*7.,3.)))),shore);
    if(far<6.95){c=vec3(.016,.034,.026)*(.8+.4*g.b);hard=1.;hollow=9.;} // (it mirrors like the puddles do)
   }else if(sort==3){ // a playground: sand with an edge of wood
    float far=max(abs(r.x)-7.4,abs(r.y+.6)-6.6);c=mix(c,vec3(.36,.29,.19)*(.72+.56*d.r)*(.8+.4*g.b),cover(far,-99.,0.,px));c=mix(c,vec3(.13,.09,.055),cover(far,-.02,.18,px));hard=0.;
   }else if(sort==4){ // a grove: last year's leaves under the trees
    c=mix(grass*.8,vec3(.085,.06,.032)*(.55+.9*d.a),smoothstep(.35,.6,g.b*.6+.5*(1.-smoothstep(5.,13.,length(r)))));float path=abs(r.x-3.*sin(r.y*.28))-.8+.4*(d.b-.5);c=mix(c,vec3(.12,.095,.065)*(.6+.8*d.r),cover(path,-99.,0.,px+.2)*.8);
   }else{
   float wob=.5*(d.b-.5)+.35*(g.b-.5),path=min(min(abs(r.x-r.y),abs(r.x+r.y))-1.5,min(abs(length(r)-7.4)-1.,e-4.2))+wob*.6;
   float on=cover(path,-99.,0.,px+.05);hard=on;c*=1.-.35*smoothstep(.5,.0,path);c=mix(c,gravel*(1.-.25*smoothstep(-.5,.0,path)),on);
   }
  }else{ // ---- a square
   vec2 r=q-21.;float far=length(r),k,ring=max(cover(far,3.7,4.3,px),cover(far,8.8,9.2,px));vec3 a=vec3(.105,.102,.102),b=vec3(.23,.215,.2);
   if(house<.55){ // small setts laid in arcs, between bands of long light stones
    float u=p.x/1.3,m=fract(u)-.5;vec2 t=vec2(m*1.3,p.y+1.25*m*m)/.13;k=setts(t+vec2(floor(u)*7.,0.),fw/.13,joint,tilt);
   }else if(house<.8){vec2 t=vec2(atan(r.x,r.y)*floor(far/.16+.5)*.9,far/.16);k=setts(t,vec2(px/.16),joint,tilt);tilt=vec2(0.);} // or in rings round the statue
   else{k=setts(p*vec2(1.4,2.2),fw*vec2(1.4,2.2),joint,tilt);tilt=(vec2(k,fract(k*7.))-.5)*.05;joint*=.6;a*=1.5;}               // or big worn slabs
   c=mix(a,b,k)*(.72+.56*g.b)*(.74+.52*d.r);
   vec2 l=abs(fract(r/7.+.5)-.5)*7.;float line=max(cover(min(l.x,l.y),-1.,.2,px)*step(4.3,far),ring);c=mix(c,vec3(.3,.285,.26)*(.75+.5*d.r),line*.8);
   c=mix(c,mix(vec3(.05,.045,.038),vec3(.04,.055,.018),smoothstep(.5,.68,g.b)),joint*.72*(1.-.6*line));gloss=.35;
  }
 }
 vec3 up=vec3(0.,1.,0.),v=normalize(uEye-vW);float open=skyShare(vW,up);

 // Water: a wet street is darker and shines, and puddles stand in the hollows and along the kerbs, a few of them even on a dry day.
 hollow+=(1.-g.b)*.62+(1.-w.b)*.38-mix(.78,.63,uWet);float pool=0.,damp=0.,flat1=1.-v.y;
 if(hollow>-.07||uWet>0.){pool=hard*smoothstep(.0,.03,hollow);damp=hard*max(smoothstep(-.07,.0,hollow),.75*uWet);c=mix(c*(1.-.65*damp),c*.25+vec3(.004,.005,.006),pool);}
#if LEVEL==0
 // Not surf(): its highlight is as strong for grass as for stone, and over something as dark as the ground that is all one would see of it.
 gloss=mix(gloss*(1.-.5*joint),1.,damp*.8);float low=flat1*flat1*flat1*flat1;vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
 c=litBy(c,n,vW,gloss*(.07+.5*low),8.+60.*gloss*gloss,open)+gloss*low*.4*open*skyBase(reflect(-v,n)); // seen flat, and most of all towards a low sun, streets shine
 if(pool>0.){ // it mirrors the sky, and the houses where they stand: the table of open sky knows where that is. (A little more than water really does, so that it reads as water from above.)
  vec3 r=reflect(-v,normalize(vec3(.02*(d.b-.5),1.,.02*(g.r-.5)))),far=r/max(length(r.xz),.2);float seen=min(skyShare(vW+far*7.,up),skyShare(vW+far*16.,up));
  c=mix(c,mix((uSkyCol+uGroundCol)*.1,skyBase(r)*(.8+.6*smoothstep(.5,.72,noiseAt(r.xz/(abs(r.y)+.25)*2.)))+uSunCol*6.*pow(max(dot(r,uSun),1e-4),700.),smoothstep(.12,.5,seen)),pool*(.1+.9*flat1*flat1*flat1*flat1));}
#else
 c=litBy(c,up,vW,0.,60.,open);if(damp>0.)c+=(pool+.25*damp*uWet)*(.1+.8*flat1*flat1*flat1)*open*skyBase(reflect(-v,up));
#endif
 o=vec4(tone(fogged(c,vW)),1.);
}`;
// ---- The water in the canals and the river: two lots of small waves that cross each other bend the surface. It mirrors more the flatter you look at it: the quay, the row
// of houses over it with the sun on them or not, and the sky over the roofs. Where it mirrors little you look down into it, and it is deep and green.
const WATER_VS=`#version 300 es
layout(location=0) in vec2 aPos;uniform mat4 uVP;uniform vec3 uCentre;out vec3 vW;
void main(){vW=vec3(aPos.x*1700.+uCentre.x,-3.2,aPos.y*1700.+uCentre.z);gl_Position=uVP*vec4(vW,1.);}`;
const WATER_FS=`#version 300 es
precision highp float;
in vec3 vW;out vec4 o;uniform sampler2D uCity;
#if LEVEL==0
#define STEPS 7
#else
#define STEPS 4
#endif
${LIGHT}
float swell(vec2 q){return .64*vnoise(q*vec2(.62,.42)+uTime*vec2(.30,.19))+.27*vnoise(q*vec2(1.7,1.3)-uTime*vec2(.47,.21))+.09*vnoise(q*4.6+uTime*vec2(-.5,.9));}
void main(){
 vec2 p=vW.xz,e=vec2(.24,0.);float h=swell(p),x=mod(p.x,42.),px=max(fwidth(p.x),fwidth(p.y));
 vec4 plan=texture(uCity,(floor(p/42.)+.5)/64.);bool river=plan.r*255.>3.5;
 vec3 v=normalize(uEye-vW),n=normalize(vec3(h-swell(p+e),(river?.95:.62)*(1.+px*2.2),h-swell(p+e.yx))),r=reflect(-v,n);r.y=abs(r.y); // (far off a pixel holds many waves, and they even out)
 float open=skyShare(vW,vec3(0.,1.,0.)),sh=shadow(vW,vec3(0.,1.,0.)),side=r.x>0.?1.:-1.,flat5=1.-max(dot(n,v),0.);flat5*=flat5*flat5;
 // In the mirror: where the ray gets to the quay, and to the front of the houses behind it (their outlines are about right, the water blurs the rest).
 float run=1./max(abs(r.x),.001),quay=(side>0.?25.5-x:x-16.5)*run,wall=quay+2.*run,up=wall*r.y-3.2,along=mod(p.y+r.z*wall,42.)-8.5,seed=h21(vec2(floor(along*.2),side+3.));
 vec3 sky=skyBase(r);
#if LEVEL<2
 sky=cloudy(sky,r,max(dot(r,uSun),0.),1.5);
#endif
 float sunny=max(-side*uSun.x,0.),front=smoothstep(-1.5,1.5,up-10.+13.*uSun.y/max(abs(uSun.x),.05)); // the houses across the water shade the lower part
 vec3 paint=mix(vec3(.22,.075,.045),mix(vec3(.42,.27,.12),vec3(.5,.47,.42),step(.66,seed)),step(.33,seed));
 vec3 house=paint*(mix(uGroundCol,uSkyCol,.55)*.62+uSunCol*sunny*front)*(.7+.3*smoothstep(.1,.4,abs(fract(up/3.1)-.5))); // (darker where the rows of windows are)
 vec3 c=mix(sky,house,smoothstep(.6,-.6,up-11.-6.*seed)*smoothstep(12.8,12.2,abs(along-12.5)));
 if(river){ // here the banks are further off: look along the ray for the first block that is dry, and put a row of houses there, or trees
  vec2 go=r.xz/max(length(r.xz),.001);float rise=r.y/max(length(r.xz),.001),d=0.,dry=0.;vec2 cell=vec2(0.);
  for(int i=0;i<STEPS;i++){d+=11.;cell=floor((p+go*d)/42.);dry=texture(uCity,(cell+.5)/64.).r*255.;if(dry<3.5)break;}
  float shore=max(d-6.,3.),tall=h21(cell+floor((p+go*d)/14.)),lift=shore*rise-3.2;vec2 zone=texture(uCity,(cell+.5)/64.).rb*255.;bool woods=zone.x>.5&&zone.x<2.5||zone.x>3.5;
  float soft=1.2+shore*.09,high=woods?6.+3.*tall:zone.y>1.5&&zone.y<2.5?20.+22.*tall:zone.y>3.5&&zone.y<4.5?7.:9.+9.*tall;vec3 hue=woods?vec3(.035,.055,.02):mix(vec3(.2,.1,.07),vec3(.46,.38,.27),fract(tall*7.));
  vec3 bank=hue*(mix(uGroundCol,uSkyCol,.55)*.62+uSunCol*max(-dot(go,uSun.xz),0.)*.55)*(woods?1.:.7+.3*smoothstep(.1,.4,abs(fract(lift/3.1)-.5)));
  c=mix(sky,bank,smoothstep(soft,-soft,lift+8.*rise-high)*(dry<3.5?1.:0.));c=mix(vec3(.13,.12,.11)*(uSkyCol*.5+uSunCol*.12),c,smoothstep(-.2,.2,(shore-1.)*rise-3.2));
 }else
 c=mix(vec3(.12,.11,.10)*(uSkyCol*.5+uSunCol*sunny*.25),c,smoothstep(-.12,.12,quay*r.y-3.2));
 float deep=river?1.:smoothstep(0.,1.4,min(x-16.5,25.5-x));
 c=mix(vec3(.010,.034,.030)*(uSkyCol*open*1.3+uSunCol*uSun.y*(.12+.5*sh))*(.45+.55*deep)*(.7+.6*h),c,.035+.93*flat5*(1.-flat5*.35));
 // The sun in the waves: a broad sheen, and on top of it single glints that come and go. Far off they are too small to see one by one and only the sheen is left.
 float g=max(dot(n,normalize(v+uSun)),1e-4),near=1.-smoothstep(.05,.3,px);
 float glint=smoothstep(.50,.62,noiseAt(p*vec2(11.,8.)+uTime*vec2(2.1,.9))*noiseAt(p*vec2(15.,19.)-uTime*vec2(1.3,2.3))*1.35);
 c+=uSunCol*sh*(pow(g,140.)*.55+pow(g,60.)*glint*near*3.);
 o=vec4(tone(fogged(c,vW)),1.);
}`;
// ---- The clouds. They are worked out once for each sky, looking at light and shade inside them for real, and kept as a picture of the whole dome of the sky, which
// the sky itself, the windows, the cars and the water then only look up (cloudy() above). That costs less than drawing simple ones anew in every picture.
// First a map of how much cloud there is over each place. Red: at the base, green: at the top, blue: high streaks, alpha: bumps with sharp creases between them.
const CLOUDMAP_FS=`#version 300 es
precision highp float;
in vec2 vP;out vec4 o;uniform sampler2D uNoise;
float vn(vec2 p){return textureLod(uNoise,p*(1./64.),0.).r;}
float heap(vec2 p){return .62*vn(p)+.38*vn(p*2.+9.);} // p counts in steps of the noise, which starts over after 64: whole multiples keep the edges together
float bump(vec2 p){return abs(2.*vn(p)-1.);}
void main(){
 vec2 p=(vP*.5+.5)*64.;float w=vn(p*2.);
 float high=.55*vn(p*vec2(1.,4.)+vec2(0.,w*3.))+.3*vn(p*vec2(3.,11.)+vec2(5.,w*5.))+.15*vn(p*vec2(7.,29.)+w*4.);
 o=vec4(heap(p),heap(p+vec2(3.3,7.1)),high,bump(p*3.)*.55+bump(p*6.+3.)*.3+bump(p*12.+7.)*.15);
}`;
// Then the dome, seen from the ground: a walk up through the layer of cloud along the line of sight, and from every point where there is some, a short one towards
// the sun. Red: how much sun gets there, green: how much of the sky behind is hidden, blue: how thin it is (it glows round the sun), alpha: the high streaks.
const CLOUD_FS=`#version 300 es
precision highp float;
in vec2 vP;out vec4 o;uniform sampler2D uMap;uniform vec3 uTo;uniform float uCover;
const float LOW=1.,DEEP=.75;
// How far inside a cloud a point is: heaps that get smaller upwards, on a flat base, with bumps all over. (The bumps are two lots, looked up further and further to
// different sides the higher up the point is. Where they cross they make round knobs, not pillars.)
float heap(vec3 q,float blur){float h=(q.y-LOW)/DEEP;vec2 m=textureLod(uMap,q.xz*(1.5/64.)+.5,blur).rg;return mix(m.r,m.g,h)-uCover-.33*h*h;}
float bumps(vec3 q,float blur){return .27*(textureLod(uMap,(q.xz*1.7+q.y*vec2(2.1,-1.3))*(1.5/64.)+.2,blur+.5).a+textureLod(uMap,(q.zx*2.1+q.y*vec2(1.7,-2.3))*(1.5/64.)+.7,blur+.7).a-.74);}
float far(float y,float h){return -260.*y+sqrt(67600.*y*y+520.*h+h*h);} // how far off the layer is along a line that rises by y: the world is round, so it dips below the horizon
void main(){
 float r2=dot(vP,vP);if(r2>1.05){o=vec4(0.);return;}
 vec3 d=vec3(vP.x*2.,max(1.-r2,0.),vP.y*2.)/(1.+r2);float left=1.,sun=0.,blur=clamp(log2(16.*(far(d.y,LOW+DEEP)-far(d.y,LOW))/float(STEPS)),0.,4.); // (where the steps are longer than the detail, less detail)
 float start=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); // every point starts its walk a little differently, or the steps would show as terraces
 for(int i=0;i<STEPS;i++){
  float h=(float(i)+start)/float(STEPS),over=0.,f=far(d.y,LOW+DEEP*h);vec3 q=vec3(d.x*f,LOW+DEEP*h,d.z*f);float k=heap(q,blur);if(k<-.16)continue;k+=bumps(q,blur);if(k<=0.)continue;
  for(int j=0;j<4;j++){float s=.05+.075*float(j*j);vec3 e=q+uTo*s;if(e.y<LOW+DEEP)over+=max(heap(e,blur)+(j==0?bumps(e,blur):0.),0.)*(.06+.12*float(j));}
  float hide=1.-exp(-k*(420./float(STEPS)));
  sun+=left*hide*(exp(-over*60.)*.85+.15*exp(-over*12.))*(1.-.55*exp(-k*22.));left*=1.-hide;if(left<.02)break;
 }
 vec3 m=textureLod(uMap,d.xz/(d.y+.12)*vec2(.025,.025)+.3,0.).rgb;
 float a=1.-left;o=vec4(a>.004?sun/a:0.,a,a*(1.-a)*4.,smoothstep(.50,.84,m.b)*smoothstep(.42,.66,m.r+.08));
}`;
// ---- The sky
const SKY_VS=`#version 300 es
layout(location=0) in vec2 aPos;out vec2 vP;void main(){vP=aPos;gl_Position=vec4(aPos,1.,1.);}`;
const SKY_FS=`#version 300 es
#define SKY
precision highp float;
in vec2 vP;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uK;
${LIGHT}
void main(){
 vec3 d=normalize(uF+uR*vP.x*uK.x+uU*(vP.y-.14)*uK.y);float s=max(dot(d,uSun),1e-4),g=1.-s;
 vec3 c=skyBase(d)+uFogSun*(.012/(g+.04)+.0002/(g*g+.0002))+uSunCol*(uClouds.x*smoothstep(.99955,.99978,s)); // the glow round the sun, wide and narrow, and the sun
 if(d.y>.004)c=cloudy(c,d,s,0.);
 o=vec4(tone(c),1.);
}`;
// ---- Soft dark patches on the ground, the shadows of the fastest graphics (see blob() in render.js). The round shape and its soft rim are made in
// the fragment shader, which does nothing else. A patch darkens what lies there already: by as much as the light and haze of the sky in use says that the shade
// is darker than the sun, and a little more, so that it never looks like a pale stain where a house has put the street in the shade.
const PATCH_VS=`#version 300 es
layout(location=0) in vec2 aPos;layout(location=4) in vec4 iPos;layout(location=5) in vec3 iSize;uniform mat4 uVP;out vec2 vP;out vec4 vC;
${LIGHT}
void main(){
 vec2 q=aPos*iSize.xy;float s=sin(iPos.w),c=cos(iPos.w);vec3 p=iPos.xyz+vec3(q.x*c+q.y*s,0.,q.y*c-q.x*s);
 vec3 shade=uSkyCol*.08,sun=shade+uSunCol*uSun.y*.1;
 vP=aPos;vC=vec4(iSize.z<0.?vec3(0.):.8*tone(fogged(shade,p))/tone(fogged(sun,p)),iSize.z);gl_Position=uVP*vec4(p,1.);
}`;
const PATCH_FS=`#version 300 es
precision mediump float;
in vec2 vP;in vec4 vC;out vec4 o;
void main(){vec2 q=vP*vP;float r=length(vP);
 float a=vC.a<-.7?-vC.a*smoothstep(1.,.72,sqrt(length(q))):vC.a<0.?-vC.a*smoothstep(1.,.1,r):min(1.,vC.a*1.25)*smoothstep(1.,.6,r);
 o=vec4(mix(vec3(1.),vC.rgb,a),1.);}`; // (multiplied with what lies there, see drawFrame)
// (less than nothing of it is the dark right under things: black, so that it darkens what lies there already, in sun or shade. Under a car it has square corners.)
// ---- The pigeon. The mesh lies still on the card (birdMesh() in render.js); this puts every corner in its place in the pose that renderBird() has worked out.
// uB, row by row: 0-2 where the bird is and how it is turned · 3 the head: turn, nod, tilt, and 1 if it is dead · 4 the rump in a cramp, and how far the legs hang · 5 the tail: how wide, how low,
// how tilted, and how far the third eyelid is drawn · 6 time, wind, feathers lost · 7 the head's size and how far up and from where it is made so (pigeonHead), and where along the body the shoulders are.
// The head turns round one axis (row 3 is as long as the turn is large); half a 1 in the last number of row 3 is a closed eye.
// Then thirteen rows for each wing: 8 elbow and wrist · 9 knuckle, the feathers' own bend, the step between the points · 10 which way the feathers point at the shoulder, the wrist and the knuckle
// · 11-20 ten points along the wing: how far out, how high, how it slopes and how it is twisted there. 34-43, set once in birdMesh(): the body cut across every .1 m, for girth().
// Last NECK: how far the head is moved, and how open the toes are; and HIND: the tail to the side, and how much wider on the right, how much further forwards the right leg is, and how much the breast swells.
const BIRD_VS=`#version 300 es
layout(location=0) in vec4 aAt;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aTag;layout(location=3) in vec4 aLook;
uniform mat4 uVP;uniform vec4 uB[46];out vec3 vW,vN;out vec4 vL,vF;flat out vec4 vT;
#define NECK uB[44]
#define HIND uB[45]
vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(p.x*c+p.y*s,p.y*c-p.x*s);}
vec3 girth(float z){float q=clamp((z+.6)*10.,0.,8.999);int i=int(q);return mix(uB[34+i].xyz,uB[35+i].xyz,q-float(i));} // the body where it is cut across: the height of its middle, half its width, half its height
// Where on the flat wing something lies, out and forwards from the shoulder: s along the bones (0 the shoulder, 1 the wrist, 2 the knuckle), v back along the feathers, x across them.
vec2 table(int o,float s,float v,float x,inout vec3 n){
 vec4 J=uB[o],K=uB[o+1],A=uB[o+2];float r=max(s-1.,0.),a=s<1.?mix(A.x,A.y,s):mix(A.y,A.z,r*(.8+.2*r));vec2 b=s<1.?2.*s*(1.-s)*J.xy+s*s*J.zw:mix(J.zw,K.xy,r),w=J.zw+vec2(.012,.055);
 // The front edge: straight out to the wrist and on along the hand, rounded where the two meet.
 vec2 l=mix(vec2(0.,.055)+(w-vec2(0.,.055))*s+vec2(0.,.12*s*max(1.-s,0.)*.25),w+(K.xy+.018*vec2(-sin(A.z),cos(A.z))-w)*(s-1.),smoothstep(.65,1.4,s));
 vec2 d=vec2(cos(a),sin(a)),y=vec2(-d.y,d.x);n=vec3(y*n.x+d*n.z,n.y).xzy;return b+(v<0.?(b-l)*v:d*v)+y*x;
}
// From the flat wing to the one that is held in the air: bent along ten points, with a soft curve from each to the next, or folded close round the body. T: which way is out.
void hold(int o,vec2 at,float up,float lift,inout vec3 n,out vec3 p,out vec3 T){
 float h=uB[o+1].w,g=clamp(at.x/h,0.,8.9999);int i=int(g);float t=g-float(i),t2=t*t,t3=t2*t;vec4 e=uB[o+3+i],f=uB[o+4+i];
 vec2 P=(2.*t3-3.*t2+1.)*e.xy+(3.*t2-2.*t3)*f.xy+h*((t3-2.*t2+t)*vec2(cos(e.z),sin(e.z))+(t3-t2)*vec2(cos(f.z),sin(f.z)));
 float z=mix(e.z,f.z,t),w=mix(e.w,f.w,t);T=vec3(cos(z),sin(z),0.);vec3 U=vec3(-T.y,T.x,0.),F=vec3(0.,0.,cos(w))-sin(w)*U,m=n;U=cos(w)*U+vec3(0.,0.,sin(w));
 p=vec3(P,0.)+T*(at.x-g*h)+F*at.y+U*up;n=T*m.x+U*m.y+F*m.z;p.z+=uB[7].w;
 float hug=uB[o<10?36:37].w;
 if(hug>0.){ // folded: over the back and down the side, the wrists a little out from the breast, and the long feathers close over the rump and cross above the tail
  float q=at.y+uB[7].w,f=smoothstep(.2,.6,-q);vec3 c=girth(max(q,-.5));
  float k=mix(mix(.34,.12,smoothstep(0.,.25,-q))+at.x*7.,at.x*2.5-.5,f),e=smoothstep(.03,.12,at.x)*smoothstep(.2,.15,at.x)*smoothstep(-.3,.1,q),r=up+.012+.03*e;vec2 R=vec2(sin(k),cos(k)),S=vec2(R.y,-R.x);
  vec3 b=vec3(R*(c.yz+r),q);b.y+=c.x+(o<10?.0:.012)*f-.12*max(-.5-q,0.);p=mix(p,b,hug);n=normalize(mix(n,vec3(S*m.x+R*m.y,m.z),hug));T=normalize(mix(T,vec3(S,0.),hug));
 }
 // A wing that is far down drapes over the side of the body, lift above it, instead of going through it.
 vec3 c=girth(p.z);vec2 m0=vec2(0.,c.x),r=(p.xy-m0)/(c.yz+lift);float l=dot(r,r);if(l<1.)p.xy=m0+(p.xy-m0)/sqrt(max(l,.05));
}
vec3 spin(vec3 p,vec3 r){float a=length(r);if(a<1e-4)return p;r/=a;float c=cos(a);return p*c+cross(r,p)*sin(a)+r*dot(r,p)*(1.-c);}
// The neck bends over all its length, from nothing at the shoulders to everything at the skull (w), and turns more under the skull than at the shoulders: the same steps as into() in renderBird()
float neckAt(vec3 p){return smoothstep(.17,.36,p.z+.35*p.y);}
void neck(inout vec3 p,inout vec3 n,float w){vec3 a=uB[3].xyz*w,c=vec3(0.,.235,.2);p=c+(p-c)*(1.-(1.-uB[7].x)*w)+vec3(0.,uB[7].yz)*w;c=vec3(0.,.2+.05*w,.19+.07*w);p=c+spin(p-c,a)+NECK.xyz*w;n=spin(n,a);}
void main(){
 vec3 p=aAt.xyz,n=aNor;float part=aTag.x,side=aTag.y;
 if(part<3.5){ // body, eyes, beak and feet
  if(part>2.5){float a=uB[4].w+HIND.z*side,open=NECK.w;if(a<0.)a*=.55;vec2 hip=vec2(-.05,-.15);
   if(aLook.x>.299&&aLook.y>.5){vec3 q=vec3(side*.034,-.05,-.31),d=p-q;d.x*=1.+1.8*open;d.yz=turn(d.yz,a*.65);p=q+d;n.yz=turn(n.yz,a*.65);} // the toes, from the heel on
   p.yz=hip+turn(p.yz-hip,a);n.yz=turn(n.yz,a);}
  float w=neckAt(p),r=max(-.37-p.z,0.);
  if(part<.5){float g=HIND.w*smoothstep(-.3,-.02,p.z)*(1.-smoothstep(.1,.24,p.z));p.x*=1.+g;p.y+=g*(p.y-.1);}
  if(w>0.&&part<2.5)neck(p,n,w);
  if(r>0.&&part<.5){p.x*=1.+r*uB[5].x*2.;p.y-=r*sin(uB[5].y);vec2 c=vec2(0.,.03);p.xy=c+turn(p.xy-c,-uB[5].z*min(r*7.,1.));} // the feathers over the root of the tail go with it
 }else if(part<4.5){ // the tail, a fan: how far back, across and up on the feather, and side is which feather, from -1 to 1
  float a=side*uB[5].x*(1.+side*HIND.y)+HIND.x,s=sin(a),c=cos(a),r=aTag.z<uB[6].z?0.:p.x;vec2 q=r*vec2(s,-c)+p.y*vec2(c,s)+vec2(side*.03,0.); // (they do not all grow from one point)
  p=vec3(q.x,p.z-side*side*r*(.03+.3*r*uB[5].x)+uB[6].y*.05*r*r*sin(uB[6].x*(23.+3.*side)+side*5.),q.y);n=vec3(n.x*c+n.z*s,n.y,n.x*s-n.z*c);
  p.yz=turn(p.yz,uB[5].y);n.yz=turn(n.yz,uB[5].y);p.xy=turn(p.xy,-uB[5].z);n.xy=turn(n.xy,-uB[5].z);p+=vec3(0.,.03,-.33);
 }else{
  int o=side<0.?8:21;vec3 T;
  if(part<9.5){
   float v=aAt.y,up=aAt.w,x=aAt.z;
   if(part>6.5&&part<8.5){ // the long feathers bend, most of all the outermost, and flutter, and some are lost; on the way up the primaries open like a blind, each on its own shaft
    float hand=max(aAt.x-1.,0.);if(aTag.z<uB[6].z)v=0.;else up+=v*v*(uB[o+1].z*(.55+.75*hand)+uB[6].y*.05*sin(uB[6].x*(19.+aTag.w*2.3)+aTag.w*2.1));
    float a=uB[side<0.?34:35].w*smoothstep(-.15,.4,aAt.x-1.)*smoothstep(.05,.3,v);if(a!=0.){up-=x*sin(a);x*=cos(a);n.xy=turn(n.xy,a);}
   }
   vec2 at=table(o,aAt.x,v,x,n);hold(o,at,up,mix(part>6.5?.004+.2*max(up,0.):-.012,.01+up,smoothstep(.05,.45,aAt.x)),n,p,T);
  }else if(part<10.5){ // the shoulder feathers, from their place on the back to their place on the wing, and never inside the body
   vec3 H=aAt.xyz,N=aNor,W,m=vec3(0.,1.,-2.5*smoothstep(-.6,-1.,aLook.y));vec2 at=table(o,aLook.x,aLook.y,0.,m);hold(o,at,aLook.z,.01+aLook.z,m,W,T);
   H.x*=side;N.x*=side;float s=neckAt(H);if(s>0.)neck(H,N,s);H.x*=side;N.x*=side; // (the foremost of them grow on the root of the neck and go along when it turns)
   float t=aAt.w,u=1.-t,l=.38*distance(H,W);p=u*u*u*H+3.*u*t*(u*(H+l*normalize(vec3(N.y,-N.x,0.)))+t*(W-l*T))+t*t*t*W;n=normalize(mix(N,m,t*t*(3.-2.*t)));
   vec3 c=girth(p.z);c.yz*=1.-(1.-uB[7].x)*s*u;vec2 q=vec2(p.x,p.y-c.x)/(c.yz+.008);float e=dot(q,q);if(e<1.)p.xy=vec2(0.,c.x)+(p.xy-vec2(0.,c.x))/sqrt(max(e,.04));
  }else{ // the alula, along the front edge of the hand
   vec4 J=uB[o],A=uB[o+2];vec2 d=normalize(uB[o+1].xy-J.zw),y;float l=A.w,r=aAt.x;d=turn(d,.12+.05*aAt.w-l*(.2+.08*aAt.w));y=vec2(-d.y,d.x);
   n=vec3(y*n.x+d*n.z,n.y).xzy;hold(o,J.zw+vec2(-.012,.046-.01*aAt.w)+d*r+y*aAt.y,aAt.z+.024-.003*aAt.w-.04*r+l*r*.28,.01,n,p,T);
  }
  p.x*=side;n.x*=side;
 }
 float w=clamp((-.06-p.z)/.34,0.,1.);
 if(uB[4].x>0.&&part<4.5&&w>0.){p=vec3(p.x+w*uB[4].y,p.y-.06,p.z+.06);p.yz=turn(p.yz,uB[4].x*w*w)+vec2(.06+w*uB[4].z,-.06);n.yz=turn(n.yz,uB[4].x*w*w);} // rumpBend() in game.js
 vec4 q=vec4(p,1.);vW=vec3(dot(uB[0],q),dot(uB[1],q),dot(uB[2],q));vN=vec3(dot(uB[0].xyz,n),dot(uB[1].xyz,n),dot(uB[2].xyz,n));
 vL=aAt;vF=aLook;vT=aTag;gl_Position=uVP*vec4(vW,1.);
}`;
const BIRD_FS=`#version 300 es
precision highp float;
in vec3 vW,vN;in vec4 vL,vF;flat in vec4 vT;out vec4 o;uniform vec4 uB[46];
${LIGHT}
#if LEVEL==0
// A coat of small feathers laid like roof tiles, their round ends towards the tail. p: across and along, one step for every feather and every row.
// Gives how the coat leans across and along, and how light it is: a soft shade where one comes out from under the next, and the barbs in fine streaks. No hems: a pigeon's coat is nearly seamless.
vec3 coat(vec2 p){
 float j=floor(p.y),k=p.x+.5*j,x=fract(k)-.5,y=p.y-j,r=h21(vec2(floor(k),j)),d=.62+.34*sqrt(max(1.-3.6*x*x,0.))-.56*r-y,s=1.; // no two reach equally far
 if(d<0.){s-=.13*exp(d*6.);j+=1.;k=p.x+.5*j;x=fract(k)-.5;r=h21(vec2(floor(k),j));}
 float q=vnoise(vec2(p.x*5.+r*2.,p.y*.8));
 return vec3(x*.26+(q-.5)*.9,.16*smoothstep(.35,0.,d)-.03,s*(.90+.08*r+.20*q));
}
#endif
// The face: a head in lighter blue-grey than the neck, dark between eye and beak, a pale streak over the cheek, and the line of the mouth. p: how high and how far forwards; t: 1 the crown, -1 the chin.
vec3 face0(vec3 c,vec2 p,float t){
 c=mix(c,vec3(.064,.083,.112),smoothstep(.255,.31,p.y+.022*t));
 vec2 a=(p-vec2(.300,.408))/vec2(.020,.026),b=(p-vec2(.262,.352))/vec2(.016,.042),d=(p-vec2(.243,.345))/vec2(.010,.036);
 return c*(1.-.5*exp(-dot(a,a))+.28*exp(-dot(b,b))-.3*exp(-dot(d,d)));
}
float second(float q){return .365+.012*q-.2*q*(1.-q);} // how long a secondary is, as in birdMesh()
void main(){
 vec3 v=normalize(uEye-vW),n=normalize(vN);float part=vT.x,face=dot(n,v);bool below=false;
 if(part>3.5){vec3 g=cross(dFdx(vW),dFdy(vW));below=dot(n,g)*dot(g,v)<0.;if(below){n=-n;face=-face;}if(part>5.5&&part<6.5)below=true;} // (which side of a feather this is, by its true shape: its light is rounder than it is)
 n=normalize(n+max(.02-face,0.)*v);
 vec4 fl=fwidth(vL)+1e-5,ff=fwidth(vF)+1e-5;vec3 c,em=vec3(0.),f0=vec3(.032);float rough=.55,thin=0.,ao=1.,t=vF.x,e=vF.y;
 // How much of the light each part throws back. (The greys are a third darker than on a real pigeon, as is the street: in the true ones it turned white in the midday sun.)
 const vec3 grey=vec3(.118,.156,.212),deep=vec3(.060,.079,.110),slate=vec3(.026,.040,.064),black=vec3(.008,.009,.012),silver=vec3(.44,.47,.50);
 vec2 lay=vec2(0.);float fine=0.; // the relief of the coat, along the axes of lay
 bool sheet=part>9.5&&part<10.5;
 if(part<.5||sheet&&!below){ // the skin, from the belly to the back, and the shoulder feathers, which begin as the skin they come out of and end as the wing
  float z=vL.z,a=sheet?vF.w*vT.y:atan(e,t),k=sheet?smoothstep(.12,.8,vL.w):0.;if(sheet)t=cos(vF.w);
  c=mix(vec3(.18,.2,.225),grey*.92,smoothstep(-.5,.45,t));
  float torn=0.;
#if LEVEL==0
  torn=.10*(vnoise(vec2(a*14.,z*40.))-.5);
#endif
  c=mix(c,vec3(.56,.58,.61),smoothstep(.40,.78,t+torn)*smoothstep(-.365,-.33,z-.03*t*t+.03)*(1.-smoothstep(-.21,-.14,z)));  // the white lower back: on top only, no wider than the gap between the wings
  c=mix(c,vec3(.095,.122,.165),smoothstep(-.33,-.375,z)*smoothstep(-.1,.4,t)); // behind it the tail's own coverts, in the colour of the tail
  c=mix(c,slate,smoothstep(.09-.05*t,.23,z));ao=mix(1.,.5,(1.-k)*smoothstep(-.32,-.2,z)*smoothstep(.2,.08,z)*smoothstep(-.35,.45,t)*smoothstep(.95,.7,t));
  // The neck is dark, but its feathers throw back green or violet light, by where on it one looks and from where.
  float neck=smoothstep(.09,.17,z)*(1.-smoothstep(.255,.315,z+.022*t))*(sheet?1.-smoothstep(.05,.5,vL.w):1.),side=1.-.6*smoothstep(.35,.95,t),g=smoothstep(.155,.255,z+.03*t); // g: 0 violet below, 1 green above
#if LEVEL==0
  // A thin clear layer over dark barbules, thicker where the neck is green: the colour slides with the angle, and strand by strand.
  float opd=mix(1690.,1970.,g),bend=mix(.14,.25,g);opd*=1.+.08*(vnoise(vec2(a*95.,z*46.))-.5);
  float nq=max(dot(n,normalize(v+uSun)),0.);vec3 i1=sin(3.14159*opd*sqrt(1.-(1.-nq*nq)*bend)/vec3(610.,540.,455.)),i2=sin(3.14159*opd*sqrt(1.-(1.-face*face)*bend)/vec3(610.,540.,455.));
  i1=mix(vec3(.38),i1*i1,.82);i2=mix(vec3(.38),i2*i2,.82);
#else
  vec3 i1=mix(vec3(.75,.12,.80),vec3(.16,.75,.42),g),i2=i1;
#endif
  f0+=mix(i1,i2,.6)*vec3(.13,.14,.10)*neck*(1.-k)*side;c=mix(c,slate*.85+i2*vec3(.020,.026,.020)*side,neck*(1.-k));rough=mix(rough,.42,neck);c=mix(c,grey,k);
  if(!sheet)c=face0(c,vL.yz,t);
#if LEVEL==0
  float y=-(z+1.6*max(z-.05,0.)*max(z-.05,0.))/.022;lay=vec2(a*(56./6.2831853)+(sheet?vL.w*vT.y*9.:0.),y);fine=(1.-smoothstep(.22,.55,max(fwidth(y),fl.z/.018)))*mix(.5,1.,smoothstep(.01,.06,fwidth(y)))*(.55+.45*smoothstep(.05,.16,z))*(1.-.35*smoothstep(.27,.34,z)); // (small and dense on the head, on the body hardly to be seen)
#endif
 }else if(part<1.5){ // an eye: pupil, orange iris, a thin pale rim, and a glint
  float r=length(vF.xy),w=max(ff.x,ff.y);rough=.12;
  c=mix(vec3(.72,.23,.03),vec3(.55,.085,.012),smoothstep(.36,.58,r));c=mix(c,vec3(.004),1.-smoothstep(.26-w,.26+w,r));c*=1.-.5*smoothstep(-.05,.5,vF.y);c=mix(c,vec3(.01),smoothstep(.56-w,.58+w,r)); // (the lid shades the top of it)
  c=mix(c,vec3(.27,.26,.265),smoothstep(.62-w,.66+w,r));c=mix(c,face0(slate,vL.yz,t),smoothstep(.78,.98,r+.05*sin(atan(vF.y,vF.x)*5.)));rough=mix(.1,.6,smoothstep(.6,.68,r)); // bare pale skin round it, then feathers
  em=vec3(1.4)*(1.-smoothstep(.07-w,.07+w,length(vF.xy-vec2(.13,.2))));
  if(uB[5].w>0.){float k=smoothstep(-w,w,vF.x-1.+1.7*uB[5].w+.3*vF.y*vF.y)*(1.-smoothstep(.58,.64,r));c=mix(c,vec3(.30,.33,.35),.82*k);} // the third eyelid, a milky film that is drawn over it from the front corner and back
  if(uB[3].w<.51){float l=uB[3].w*2.,k=smoothstep(-w,w,max(vF.y-1.+.9*l,-vF.y-1.+1.25*l))*step(.01,l);c=mix(c,vec3(.2,.17,.17),k);em*=1.-k;rough=mix(rough,.6,k);} // the lids, the lower one does most of the work
  else{vec2 q=abs(vF.xy);em=vec3(0.);c=mix(vec3(.62,.59,.54),black,(1.-smoothstep(.19-w,.19+w,abs(q.x-q.y)))*(1.-smoothstep(.84,.92,r)));}
 }else if(part<2.5){if(e>.5){c=vec3(.45,.43,.42)*(.62+.38*smoothstep(0.,.009,abs(vL.x)));rough=.85;}else{c=vec3(.050,.046,.046);rough=.38;} // the beak, and the white swelling at its root
 }else if(part<3.5){c=mix(vec3(.46,.075,.07),vec3(.03),smoothstep(.88,.94,t));rough=.45; // pink feet
 }else if(part<4.5){ // the tail, with a broad black band near its end and white along its outer edges
  float r=vF.z,side=vT.y;c=below?vec3(.15,.175,.215):vec3(.095,.122,.165);c=mix(c,black,cover(t,.68+.03*side*side,2.,ff.x));thin=.3;
  c=mix(c,vec3(.6),smoothstep(.9,.95,abs(side))*cover(e*sign(side),.7,2.,ff.y)*(1.-cover(t,.70,2.,ff.x)));ao=smoothstep(.12,.30,r)*.5+.5;
  float k=1.-smoothstep(.25,.8,ff.y);c*=1.-k*.3*smoothstep(.25,1.,e*-sign(side));c*=1.-.3*k*cover(e,-.04,.04,ff.y);
 }else if(part<6.5||sheet){ // the wing's smooth part: skin and small feathers over the bones
  float s=sheet?0.:vL.x;
  if(below){c=sheet?slate:mix(mix(grey,silver,smoothstep(.0,.3,t)),vec3(.33,.345,.36),smoothstep(1.2,2.,s));thin=.1;ao=.85;}
  else{
   c=mix(grey,deep,smoothstep(1.,1.7,s));
   c=mix(c,black,cover(vF.w,.17,.246-.055*s*s,ff.w)*(1.-smoothstep(.84,.94,s))); // the first of the two bars
  }
#if LEVEL==0
  if(!sheet){lay=vec2(vF.y/.026,vF.z/.024);fine=1.-smoothstep(.22,.55,max(ff.z/.024,ff.y/.026));}
#endif
 }else{ // a feather: t from root to tip, e across it, from the edge that hides under its neighbour to the one in the open
  float hand=part<8.5?step(7.5,part):0.,q=vF.w,row=vT.w,fade=1.-smoothstep(.25,.8,ff.y),r=vF.z;
  if(part>8.5){ // a covert or the alula
   c=part>10.5?mix(grey,deep,.6):row>69.?mix(grey,deep,.55+.35*(q-1.)):grey;thin=.05;
   if(row>49.&&row<69.)c=mix(c,black,cover(second(q)-r,.176,.246-.055*q*q,ff.z)*(1.-smoothstep(.84,.9,q))); // the first of the two bars
  }else if(hand>.5){c=mix(vec3(.052,.064,.086),vec3(.014,.017,.024),smoothstep(.3,.92,t));c=mix(c,c*1.35,fade*smoothstep(.1,-.6,e)*(1.-t));thin=.5;
   ao=1.-.45*exp(-max(r-mix(.24,.18,q-1.),0.)*38.);
  }else{c=mix(grey*.93,deep,.5*smoothstep(.75,1.,q));c=mix(c,black,cover(t,.70+.10*q*q,.955,ff.x));thin=.45; // the second bar
   ao=1.-.5*exp(-max(r-second(q)+.166,0.)*42.);}
  if(below&&part>8.5&&part<10.5)c*=.45;else if(below){c=mix(vec3(.34,.355,.37),vec3(.10,.104,.115),hand>.5?.15+.85*smoothstep(.5,1.,t):smoothstep(.55,.92,t));ao=1.;}
  float shaft=hand>.5?.28:.0;
  c*=1.-.38*mix(.35,smoothstep(-.3,-1.,e),fade);c*=1.-.35*fade*cover(e,shaft-.05,shaft+.05,ff.y);c=mix(c,c*1.3,.5*fade*cover(e,.86,2.,ff.y)); // shade from the one above, the quill, and a pale edge
  c*=.94+.12*h21(vec2(row,vT.y+3.));
#if LEVEL==0
  if(part<8.5||part>10.5){float barb=1.-smoothstep(.16,.38,fwidth(r)/.006);if(barb>0.)c*=1.+barb*.10*sin((r-abs(e-shaft)*.02)*1047.);}
#endif
 }
vec3 even=n; // (the shadows are looked up with the even skin: with the lean of every feather the wing's shadow on the belly would crack like old paint)
#if LEVEL==0
 {vec3 a=dFdx(vW),b=dFdy(vW),k,r1=cross(b,n),r2=cross(n,a);vec2 g=dFdx(lay),h=dFdy(lay);
 if(fine>0.){ // lean the light the way the feathers lean
  k=coat(lay);vec3 X=r1*g.x+r2*h.x,Y=r1*g.y+r2*h.y;
  float d=sign(dot(a,r1));n=normalize(n+fine*d*(k.x*.3*X/max(length(X),1e-9)+k.y*.35*Y/max(length(Y),1e-9)));c*=mix(1.,k.z,fine);if(dot(n,v)<.02)n=normalize(n+v*(.02-dot(n,v)));
 }}
#endif
 // The light is that of surf(), softer where it turns away, and besides the sun shines through what is thin.
 if(part<.5||part>3.5){float k=smoothstep(.01,.09,c.g+f0.g*.3);f0*=.3+.7*k;rough=mix(.75,rough,k);} // (black feathers are duller than grey ones)
 float nl=dot(n,uSun),nv=max(dot(n,v),.03),open=skyShare(vW,n)*ao,sh;even*=nl<0.&&thin>0.?-1.:1.;
#if LEVEL==0
 // Four looks at the shadow, a few centimetres apart: a bird this close shows the steps in the map.
 vec3 s1=normalize(cross(uSun,vec3(0.,1.,0.)))*.03,s2=cross(s1,uSun);sh=.25*(shadow(vW+s1+s2*.4,even)+shadow(vW-s1-s2*.4,even)+shadow(vW+s2-s1*.4,even)+shadow(vW-s2+s1*.4,even));
 sh*=1.-uClouds.y*smoothstep(.56,.78,vnoise(vW.xz*.011+uTime*.012));
#else
 sh=shadow(vW,even);
#endif
 vec3 day=uSunCol*sh,h=normalize(v+uSun);float soft=max((nl+.12)/1.12,0.);
 vec3 r=c*(skyLight(n,open)+day*(soft*mix(.55,1.,ao)))+em*uSunCol*.3+day*thin*max(-nl,0.)*(c*.9+vec3(.05,.035,.018));
 float a=rough*rough,a2=a*a,nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.,edge=1.-nv,g2=edge*edge;
 r+=day*f0*min(a2/(d*d)*.5/mix(2.*soft*nv,soft+nv,a),30.)*soft*ao;                    // the sun's broad satin sheen
 vec3 m=reflect(-v,n);r+=mix(uGroundCol,uSkyCol,m.y*.5+.5)*(.22+.78*open)*(f0+(.55-f0)*g2*g2*edge*(1.-rough*.5)); // and the sky's
 o=vec4(tone(fogged(r,vW)),1.);
}`;
const BIRD_SHADE_FS=`#version 300 es
precision mediump float;void main(){}`;
// ---- Trees (treeMesh and drawTrees in props.js). They have a program of their own because it leaves out the pixels between the leaves, which the big mesh
// shader must never do. Nearly everything is worked out in the corners: the clusters are small, and a pixel only has to look up its leaf and turn it to the light.
const TREE_VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;layout(location=3) in vec2 aAux; // (what they mean: see treeMesh)
layout(location=4) in vec4 iPos;layout(location=5) in vec3 iScale;layout(location=6) in vec4 iCol;layout(location=7) in vec4 iAnim; // iAnim: seed, kind of tree, how tall and how wide its crown is
uniform mat4 uVP;uniform vec4 uFace;uniform vec3 uLod; // uFace: where the eye is (w 1), or the way to the sun (w 0). uLod: how far off the lots of clusters give way, and (see drawTrees)
out vec2 vUV;flat out vec3 vWhat;out vec3 vC,vAmb,vAir,vClear;out vec4 vSun;out vec3 vFog;
${LIGHT}
#ifndef DEPTH
float sunAt(vec3 wp){
 vec4 lp=uLight*vec4(wp,1.);vec3 c=lp.xyz*.5+.5;float e=max(abs(lp.x),abs(lp.y)),s=1.;
 if(e<.99)s=texture(uShadow,vec3(c.xy,c.z-.0009));
#if LEVEL<2
 if(e>.9){vec3 q=(uLightFar*vec4(wp,1.)).xyz*.5+.5;s=mix(s,texture(uShadowFar,vec3(q.xy,q.z-.0009)),smoothstep(.9,.98,e));}
#endif
#if LEVEL==0
 s*=1.-uClouds.y*smoothstep(.56,.78,textureLod(uNoise,(wp.xz*.011+uTime*.012)*(1./64.),0.).r); // the same drifting clouds as in litBy()
#endif
 return s;}
#endif
void main(){
 float s=iScale.x,type=aAux.y,kind=iAnim.y,seed=iAnim.x,sn=sin(iPos.w),cs=cos(iPos.w),dim=aCol.a;mat3 R=mat3(cs,0.,-sn,0.,1.,0.,sn,0.,cs);
 vec3 p=aPos,n=R*aNor,mid=iPos.xyz+vec3(0.,4.3*s,0.),w;vec2 lean=sin(uTime*vec2(1.1,.83)+iPos.xz*.3)*.026;
 vUV=vec2(0.);vWhat=vec3(type,kind,0.);
#ifdef DEPTH
 float t1=step(.5,uLod.z),t2=step(1.5,uLod.z);
#else
 float d=distance(uEye,mid),t1=clamp((d-uLod.x*.6)/(uLod.x*.4+.01),0.,1.),t2=clamp((d-uLod.y*.66)/(uLod.y*.34),0.,1.);
#endif
 vec3 x=vec3(1.,0.,0.),y=vec3(0.,0.,1.),f=vec3(0.,1.,0.),out0=f;
 if(type>.5&&type<2.5){ // the crown
  p+=.17*sin(p.yzx*2.2+seed*40.);p*=iAnim.wzw;if(kind<.5)p.xz*=1.-.09*p.y;                         // no two have the same bumps, and a linden is widest low down
  vec3 out1=out0=normalize(R*p);w=mid+R*p*s;w.xz+=lean*s*(1.+.25*p.y);
  if(type<1.5){ // a cluster of leaves: it turns towards the eye, but not quite
   float small=.64,wide=.88,lot=aCol.z,h=lot<.5?mix(mix(small,wide,t1),1.36,t2):lot<1.5?mix(small,wide,t1)*(1.-t2):small*(1.-t1);
   vec3 q=cos(aAux.x*vec3(41.,67.,93.)+seed*9.);f=normalize(uFace.xyz-uFace.w*w);
#ifndef DEPTH
#if LEVEL==0
   if(dot(f,out1)<-.3){gl_Position=vec4(2.,2.,2.,1.);return;} // round the back: the heart hides it
#else
   if(dot(f,out1)<-.12){gl_Position=vec4(2.,2.,2.,1.);return;}
#endif
   vWhat.z=clamp(log2(uLod.z*d/(h*s+.01)),0.,5.);
#endif
   f=normalize(f+.5*q);
   x=normalize(cross(f,kind>.5&&kind<1.5?vec3(.3*q.x,1.,.3*q.z):q.yzx+.01));y=cross(f,x);
   float a=.06*sin(uTime*1.9+aAux.x*60.);vec2 k=aCol.xy;k+=vec2(-k.y,k.x)*a;vec3 b=x*k.x+y*k.y;
   w+=(b-out1*.5)*h*s;n=normalize(n+.6*b);dim*=.82+.3*dot(b,out1);vUV=(aCol.xy*.5+.5)*.5+vec2(mod(kind,2.),floor(kind*.5))*.5;
  }else vUV=vec2(mod(kind,2.),floor(kind*.5))*.5+.25+.16*sin(vec2(p.x*3.1+p.y*2.2,p.z*3.1-p.y*1.9));
 }else{
  w=iPos.xyz+R*(p*s);if(type>2.5){w.y-=iPos.y;w.y=p.y;vUV=aCol.xy*.25+.75;if(type>3.5&&s>.9)w=vec3(0.,-9.,0.);} // (what lies on the ground is not raised with the crown, and in a park there is no bed of soil)
  else{vUV=aCol.xy;w.xz+=lean*s*max(p.y-1.5,0.)*.4;if(kind>.5&&kind<1.5)w.xz+=(iPos.xz-w.xz)*.25*step(p.y,9.);}
 }
 gl_Position=uVP*vec4(w,1.);
#ifdef DEPTH
 if(type>1.5&&type<2.5)gl_Position=vec4(2.,2.,2.,1.); // the heart throws no shadow: the sun finds its way between the leaves
 if(type>2.5)gl_Position=vec4(2.,2.,2.,1.);
#else
 vec3 v=normalize(uEye-w),up=type<2.5?n:vec3(0.,1.,0.);float open=skyShare(vec3(w.x,max(w.y,1.),w.z),up),sh=type>.5&&type<2.5?.55*sunAt(w+uSun*.36*s)+.45*sunAt(w+uSun*1.15*s):sunAt(w+uSun*.1+up*.08); // (some light gets past the first leaves)
 vAmb=skyLight(up,open)*(type>.5&&type<2.5?dim*(1.75+.5*out0.y):dim);vSun=vec4(dot(x,uSun),dot(y,uSun),dot(up,uSun),sh);
 vec3 leaf=iCol.rgb*(1.+.22*sin(aAux.x*40.+seed*30.));float back=max(-dot(v,uSun),0.);
 if(type<.5){vC=kind<.5?vec3(.085,.068,.05):kind<1.5?vec3(.42,.4,.36):vec3(.12,.1,.078);vSun.z=max(vSun.z,0.);}
 else if(type<1.5)vC=leaf*1.25;
 else if(type<2.5)vC=leaf*.6;
 else vC=type<3.5?vec3(.15,.115,.034):vec3(.042,.032,.022);
 vec3 q=hazeAt(w-uEye,w.y);vFog=vec3(.1+.75*back*back,x.y,y.y);vAir=skyBase(-v)*q;vClear=1.-q; // the haze, worked out here and laid on in the pixels: what it adds and what is left of the tree
#endif
}`;
const TREE_DEPTH_FS=`#version 300 es
precision highp float;
in vec2 vUV;flat in vec3 vWhat;uniform sampler2D uLeaf;
void main(){if(vWhat.x>.5&&texture(uLeaf,vUV).g<.5)discard;}`;
const TREE_FS=`#version 300 es
precision highp float;
in vec2 vUV;flat in vec3 vWhat;in vec3 vC,vAmb,vAir,vClear,vFog;in vec4 vSun;out vec4 o;uniform sampler2D uLeaf;
${LIGHT}
void main(){
 vec3 c;float a=1.;
 if(vWhat.x<.5){ // bark: furrows along the trunk, and on a birch dark scars across it
  float r=vWhat.y>.5&&vWhat.y<1.5?mix(.22,1.,smoothstep(.36,.46,vnoise(vUV*vec2(9.,7.))))*(.85+.3*vnoise(vUV*vec2(5.,30.))):.55+.9*vnoise(vUV*vec2(26.,3.2));
  c=vC*r*(vAmb+uSunCol*(vSun.z*vSun.w));
 }else{
  vec4 t=texture(uLeaf,vUV);
  if(vWhat.x<1.5||vWhat.x>2.5){
#if LEVEL>0
   if(vWhat.x<3.5&&t.g*(1.+.16*vWhat.z)<.5)discard;
#else
   if(vWhat.x<3.5){a=clamp((t.g*(1.+.16*vWhat.z)-.5)/max(fwidth(t.g),.04)+.5,0.,1.);if(a<.3)discard;} // (far off a leaf is smaller than a pixel: there the cluster closes up instead of thinning out)
#endif
  }
  vec2 lean=(t.ba-.5)*2.;float sun=clamp(vSun.z*.78+.2+dot(lean,vSun.xy)*.75,0.,1.),shade=t.r;
  if(vWhat.x>2.5&&vWhat.x<3.5){c=mix(vC,vec3(.06,.042,.018),smoothstep(.2,.7,t.b))*(.5+t.r)*(vAmb+uSunCol*(vSun.z*vSun.w));}
  else{
   vec3 alb=vC*shade;
   c=alb*(vAmb*(1.+.7*dot(lean,vFog.yz))+uSunCol*(sun*vSun.w));                                              // what comes back from the side that is lit
   c+=alb*vec3(1.5,1.6,.5)*uSunCol*(vSun.w*vFog.x*(.3+.7*(1.-sun)));               // and what comes through from behind: lighter and warmer
  }
 }
 o=vec4(tone(c*vClear+vAir),a);
}`;
