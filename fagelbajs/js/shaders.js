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
vec3 skyBase(vec3 d){float y=1.-max(d.y,0.);return mix(uZenith,air(d),y*y*y);}
// The clouds in front of the sky c in the direction d, from the picture of the dome (CLOUD_FS). s: how close to the sun, blur: 0 sharp, and up for rough surfaces.
#if LEVEL<2||defined SKY
uniform sampler2D uDome;
vec3 cloudy(vec3 c,vec3 d,float s,float blur){
 vec4 k=textureLod(uDome,d.xz/(1.+max(d.y,0.))*.5+.5,blur);float rise=smoothstep(.0,.16,d.y);
 vec3 lit=uSunCol*.31+uSkyCol*.22,shade=mix(uFogCol,uSkyCol,.5)*.5+uSunCol*.04;
 c=mix(c,lit*.8+uFogCol*.2,k.a*.45*rise);
 return mix(c,mix(shade,lit,k.r)+uSunCol*(.5*k.b*pow(s,12.)),k.g*rise);
}
#endif
// Haze thickens with ground distance, not altitude: slowly on the way (uAir: how fast, for each colour, since blue is the first to be lost and to come back from the
// air itself), and then like a wall just before the last houses that are drawn (uHaze.x: one over the square of where that is).
vec3 fogged(vec3 c,vec3 wp){
 vec3 v=wp-uEye;float d=dot(v.xz,v.xz)+.12*v.y*v.y,k=min(d*uHaze.x,1.);vec3 h=d*uAir;h/=1.+h;k*=k;
 return mix(c,skyBase(normalize(v)),h+(1.-h)*k*k);}
// The sun as it gets to a surface that may be turned away from it, under the shadows of the drifting clouds.
float sunAt(vec3 wp,vec3 n){
 if(dot(n,uSun)<=0.)return 0.;
#if LEVEL==0
 return shadow(wp,n)*(1.-uClouds.y*smoothstep(.56,.78,vnoise(wp.xz*.011+uTime*.012)));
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
// into the others, so that what is very bright bleaches to white and never turns neon. Then the curve: straight in the shade and through the middle, so that
// the dark parts keep their detail, and a long roll-off up to white. Last a touch of cool in the shade and of warm in the light.
vec3 tone(vec3 c){
 c=max(c,0.);c+=(dot(c,vec3(.25,.6,.15))-c)*.05;vec3 s=sqrt(c),o=min(c*(40.2685*s+31.7806)/(s*((40.4557*s+19.8755)*s+27.0007)+1.),1.);
 return o+o*(1.-o)*(dot(o,vec3(.3,.6,.1))-.42)*vec3(.2,.03,-.24);
}
#endif
`;
// ---- Everything solid
const VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;layout(location=3) in vec2 aAux;
layout(location=4) in vec4 iPos;layout(location=5) in vec3 iScale;layout(location=6) in vec4 iCol;layout(location=7) in vec4 iAnim;
uniform mat4 uVP;
out vec3 vW,vN,vL,vS;out vec4 vC;flat out float vSeed;out float vA;
vec3 rotX(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
void main(){
 vec3 p=aPos*iScale,n=aNor;float part=aAux.x;
 if(part>.5){ // limbs swing around their own pivot height
  float a=((part<1.5||part>3.5)?1.:-1.)*sin(iAnim.x)*iAnim.y;
  if(part>2.5)a=a*.8-2.7*iAnim.w;
  p.y-=aAux.y;p=rotX(p,a);n=rotX(n,a);p.y+=aAux.y;
 }
 if(iAnim.z!=0.){p=rotX(p,iAnim.z);n=rotX(n,iAnim.z);}
 float s=sin(iPos.w),c=cos(iPos.w);
 vW=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iPos.xyz;
 vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
 vL=aPos*iScale;vS=iScale;vSeed=iAnim.x;vA=part<.5&&aAux.y>0.?aAux.y:1.; // see-through amount, only used by the veil batch
 vC=vec4(aCol.a>.5?iCol.rgb*aCol.rgb:aCol.rgb,iCol.a);
 gl_Position=uVP*vec4(vW,1.);
}`;
const FS=`#version 300 es
precision highp float;
in vec3 vW,vN,vL,vS;in vec4 vC;flat in float vSeed;in float vA;out vec4 o;uniform float uGlow;
${LIGHT}
// A roof. kind picks felt, gravel, brick-red, green copper or grass; round the edge runs a low wall with a stone on top.
vec3 roof(vec3 base,vec3 lp,vec3 size,float seed,vec3 dl){
 vec2 e=min(lp.xz,size.xz-lp.xz);float ed=min(e.x,e.y),kind=fract(seed*23.),w=max(dl.x,dl.z);
 vec3 c=kind<.42?vec3(.135,.14,.15):kind<.64?vec3(.29,.275,.25):kind<.78?vec3(.24,.115,.08):kind<.9?vec3(.16,.23,.2):vec3(.085,.12,.04);
#if LEVEL==0
 float near=1.-smoothstep(.03,.14,w),house=floor(seed*997.);
 float lane=band(lp.x/1.1,.045,dl.x/1.1);c*=1.-.25*lane*step(kind,.42);                      // roofing felt comes in lengths
 c*=1.+near*.5*(vnoise(lp.xz*8.)-.5);c*=.78+.42*smoothstep(.28,.66,vnoise(lp.xz*.31+house)); // grit, and damp that dries in patches
 vec2 s=lp.xz+uSun.xz/max(uSun.y,.2)*.7;s=min(s,size.xz-s);c*=1.-.5*(1.-smoothstep(.3,.36+w,min(s.x,s.y))); // the shade of the low wall
 if(kind>.28&&kind<.52&&size.x>7.&&size.z>7.){ // solar panels in rows
  vec2 q=lp.xz-vec2(2.2),r=size.xz-vec2(4.4);
  float row=band(q.y/2.6,.62,dl.z/2.6)*cover(q.x,0.,r.x,dl.x)*cover(q.y,0.,r.y-1.,dl.z),frame=max(band(q.x/1.05,.05,dl.x/1.05),1.-band(q.y/2.6-.03,.56,dl.z/2.6));
  c=mix(c,mix(vec3(.012,.02,.05),vec3(.3),frame*.7),row);}
#endif
 return mix(c,base*.85+.04,1.-smoothstep(.3-w*.5,.3+w*.5,ed));
}
// A wall with windows, worked out from the place on the house: lp is metres from its lower corner, size the whole house,
// v points to the eye, dl is how much of the wall this pixel covers.
vec3 facade(vec3 base,vec3 lp,vec3 n,vec3 size,float seed,vec3 v,float far,vec3 dl,out float spec,out vec3 em){
 spec=0.;em=vec3(0.);
 bool sideX=abs(n.x)>.5;float u=sideX?lp.z:lp.x,w=sideX?size.z:size.x,y=lp.y,top=size.y-y;
 vec2 px=vec2(sideX?dl.z:dl.x,dl.y);
 float house=floor(seed*997.),side=house+floor(n.x*3.+n.z*7.+.25)*17.,dn=max(dot(v,n),.12),fres=(1.-dn)*(1.-dn);fres*=fres;
 vec3 ref=reflect(-v,n);
 if(fract(seed*17.)<.2){ // a glass house: panes from floor to floor in a thin frame
  vec2 cs=vec2(1.7,3.1),q=vec2(u,y)/cs,f=px/cs;
  float bar=max(band(q.x,.05,f.x),band(q.y,.07,f.y)),r=mix(h21(floor(q)+side),.5,smoothstep(.35,1.,max(f.x,f.y)));
#if LEVEL==0
  vec2 id=floor(q)+side;vec3 tilt=normalize(ref+(vec3(h21(id+7.),h21(id+19.),h21(id+31.))-.5)*.06); // every pane hangs a hair out of true
  em=mirror(tilt)*(.34+.66*fres)*vec3(.74,.88,1.);
#else
  em=mix(uFogCol*.2,skyBase(ref),smoothstep(.0,.35,ref.y))*(.3+.6*fres)*(.75+.4*r)*vec3(.74,.88,1.);
#endif
  if(r>.9)em+=vec3(1.,.7,.4)*(r-.86)*1.6*uGlow;
  em*=1.-bar;spec=1.-bar;return mix(vec3(.015,.03,.04),vec3(.16,.17,.18),bar);
 }
 float bay=2.3+fract(seed*7.)*.9,cnt=max(1.,floor((w-.9)/bay)),m=(w-cnt*bay)*.5;
 vec2 cs=vec2(bay,3.1),q=vec2(u-m,y)/cs,f=px/cs,id=floor(q),g=q-id;
 bool shop=q.y<1.;vec3 stone=mix(base,vec3(.58,.56,.52),.55),wall=base;
#if LEVEL==0
 float near=1.-smoothstep(45.,130.,far),fine=1.-smoothstep(.02,.07,max(px.x,px.y));
 wall*=.9+.2*vnoise(vec2(u,y)*.55+house);
 if(fract(seed*29.)<.45){ // brick
  vec2 bs=vec2(.36,.12),b=vec2(u,y)/bs,bf=px/bs;b.x+=.5*floor(b.y);
  float joint=1.-(1.-band(b.x,.07,bf.x))*(1.-band(b.y,.16,bf.y));wall*=(1.+fine*.34*(h21(floor(b))-.5))*(1.-.3*joint);}
 else wall*=1.+fine*.14*(vnoise(vec2(u,y)*8.)-.5); // plaster
 wall*=1.-.16*smoothstep(.5,.85,vnoise(vec2(u*1.9,y*.14)+house)); // rain has run down it
#endif
 // A ledge under each floor and one under the roof, with the shade it throws, and a darker foot.
 float ledge=step(1.,q.y)*step(.9,top);
 wall=mix(wall,stone,ledge*cover(g.y,0.,.045,f.y));wall*=1.-.45*ledge*(cover(g.y,.955,1.,f.y));
 wall=mix(wall,stone*1.05,cover(top,-9.,.62,px.y));wall*=1.-.5*cover(top,.62,.86,px.y);
 wall*=1.-.42*cover(y,-9.,.45,px.y);
 if(u<m||u>w-m||top<.9)return wall;
 if(shop)wall*=.74;
 if(shop&&g.y>.87){ // over the shop windows: a striped awning, or a sign
  vec3 dye=.5+.5*cos(6.283*(seed*5.+vec3(0.,.33,.67)));dye=dye*dye*.6+.03;
  if(fract(seed*13.)<.6)return mix(vec3(.7,.68,.62),dye,band(u*1.3,.5,px.x*1.3));
#if LEVEL==0
  float word=step(.12,g.x)*step(g.x,.12+.5*h21(id+side+3.)+.2)*cover(g.y,.905,.955,f.y)*step(.22,h21(vec2(floor(u*5.5),side))); // the letters are only strokes
  dye=mix(dye,vec3(.75),word*fine);
#endif
  return mix(dye,vec3(.03),.7*(1.-cover(g.y,.885,.975,f.y)));
 }
 vec2 lo=shop?vec2(.07,.15):vec2(.25,.27),hi=shop?vec2(.93,.84):vec2(.75,.81),sz=hi-lo;
 float pane=band(q.x-lo.x,sz.x,f.x)*band(q.y-lo.y,sz.y,f.y);
#if LEVEL==0
 if(!shop){ // a stone sill under the window, and the shade under that
  float across=band(q.x-lo.x+.03,sz.x+.06,f.x);wall=mix(wall,stone*1.1,across*cover(g.y,lo.y-.035,lo.y,f.y));wall*=1.-.4*across*cover(g.y,lo.y-.08,lo.y-.035,f.y);}
#endif
 if(pane<.004)return wall;
 float r=h21(id+side),blur=smoothstep(.3,.9,max(f.x,f.y)); // so far off that single windows no longer show
 vec3 white=vec3(.6,.58,.54),alb;
#if LEVEL==0
 // The glass sits a hand's breadth inside the wall. Follow the eye's ray in to it: it may run into the side of the opening first.
 float deep=.2*near;vec2 slope=-vec2(sideX?v.z:v.x,v.y)/dn,p=g+slope*deep/cs;
 float sn=dot(uSun,n);vec2 sg=p+vec2(sideX?uSun.z:uSun.x,uSun.y)/max(sn,.15)*deep/cs; // and from there towards the sun
 float sunny=sn>0.&&sg.x>lo.x&&sg.x<hi.x&&sg.y<hi.y?1.:.4;
 if(p.y<lo.y)alb=stone;
 else if(p.y>hi.y)alb=wall*.34;
 else if(p.x<lo.x||p.x>hi.x)alb=wall*.62;
 else{
  vec2 b=.075/cs;float in1=cover(p.x,lo.x+b.x,hi.x-b.x,f.x)*cover(p.y,lo.y+b.y,hi.y-b.y,f.y)*(shop?1.:1.-cover(p.x,.5-.035/bay,.5+.035/bay,f.x));
  // A room behind it: a box three metres deep whose walls, floor and ceiling the ray runs into.
  vec2 at=p*cs,t2=vec2(slope.x>0.?bay-at.x:at.x,slope.y>0.?3.1-at.y:at.y)/max(abs(slope),1e-3);float dz=min(min(t2.x,t2.y),3.);
  vec3 dye=mix(vec3(.6,.53,.43),mix(vec3(.72,.67,.6),vec3(.33,.4,.44),fract(r*5.)),fract(r*11.));
  if(shop&&at.y<2.1&&dz>1.2)dye*=.4+.8*h21(floor(vec2(at.x+slope.x*dz,at.y+slope.y*dz)*vec2(3.1,2.3))+side); // goods on the shelves
  vec3 room=dz>2.99?dye*.7:t2.x<t2.y?dye*.5:slope.y>0.?vec3(.78):vec3(.3,.2,.13);room*=1.-.2*dz;
  float lamp=r>.7?(r-.4)*(shop?3.2:2.2)*uGlow:0.,cur=h21(id+side+11.);
  if(!shop&&cur<.42&&abs(p.x-.5)>.12+.1*fract(cur*9.)){room=vec3(.72,.69,.63)*(.85+.15*sin(p.x*bay*26.));lamp*=.8;} // curtains
  room=mix(room,vec3(.26,.24,.21),1.-near);
  em=(room*(uSkyCol*.22+vec3(1.,.64,.3)*lamp)*(1.-fres)+mirror(ref)*(.09+.9*fres))*in1*pane;spec=.35*sunny*in1*pane;
  alb=mix(white*sunny,vec3(.01),in1);
 }
 return mix(wall,mix(alb,mix(white,vec3(.01),.8),blur*(1.-near)),pane);
#else
 vec2 b=.08/cs;float in1=band(q.x-lo.x-b.x,sz.x-2.*b.x,f.x)*band(q.y-lo.y-b.y,sz.y-2.*b.y,f.y)/pane;if(!shop)in1*=1.-band(q.x-.5+.035/bay,.07/bay,f.x);
 r=mix(r,.6,blur);
 em=(skyBase(ref)*(.07+.6*fres)+(r>.72?vec3(1.,.64,.3)*(r-.5)*(shop?2.6:1.8)*uGlow:vec3(0.)))*in1*pane;spec=.5*in1*pane;
 alb=mix(white,mix(vec3(.012,.018,.03),uSkyCol*.12,r),in1)*(1.-.6*cover(g.y,hi.y-.05,hi.y,f.y)); // the top of the opening lies in shade
 return mix(wall,alb,pane);
#endif
}
// ---- Materials with code of their own. Each gives back the light that leaves the surface; main() adds the haze and develops the picture.
// c is the colour of the thing, n points out of it on the side that is seen, v towards the eye, and open is how much of the sky it sees.
// ---- 4: leaves
vec3 leaves(vec3 c,vec3 n,vec3 v,float open){
 return litBy(c,n,vW,0.,60.,open);
}
// ---- 5: the pigeon's feathers
vec3 plumage(vec3 c,vec3 n,vec3 v,float open){
 return litBy(c,n,vW,0.,60.,open);
}
// ---- 6: cars: paint, glass, rubber and lamps
vec3 bodywork(vec3 c,vec3 n,vec3 v,float open){
 return surf(c,n,vW,v,.35,0.,open);
}
// ---- 7: the poop
vec3 wet(vec3 c,vec3 n,vec3 v,float open){
 return surf(c,n,vW,v,.25,0.,open);
}
// ---- 8: people: skin, hair and clothes
vec3 person(vec3 c,vec3 n,vec3 v,float open){
 return litBy(c,n,vW,0.,60.,open);
}
void main(){
 vec3 v=uEye-vW,dl=fwidth(vL)+1e-4;float far=length(v);v/=far;
 vec3 g=normalize(vN),n=dot(g,v)<0.?-g:g,alb=vC.rgb,em=vec3(0.);float spec=0.,open=skyShare(vW,n),m=vC.a;
 if(m>.5&&m<1.5){ // a house
  if(n.y>.5){alb=roof(alb,vL,vS,vSeed,dl);open=texture(uOpen,vW.xz*(1./672.)).w;}
  else{alb=facade(alb,vL,n,vS,vSeed,v,far,dl,spec,em);open*=.62+.38*smoothstep(0.,3.4,vL.y);} // darker towards the street: it sits the house on the ground
 }
 else if(m>3.5){o=vec4(tone(fogged(m<4.5?leaves(alb,n,v,open):m<5.5?plumage(alb,n,v,open):m<6.5?bodywork(alb,n,v,open):m<7.5?wet(alb,n,v,open):person(alb,n,v,open),vW)),vA);return;}
 else if(m>2.5){alb*=1.+.85*pow(1.-max(dot(n,v),0.),2.5);} // cloth: felt, knit and velvet catch the light along their edges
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
layout(location=0) in vec2 aPos;uniform mat4 uVP;uniform vec3 uCentre;out vec3 vW;
void main(){vW=vec3(aPos.x*1700.+uCentre.x,0.,aPos.y*1700.+uCentre.z);gl_Position=uVP*vec4(vW,1.);}`;
const GROUND_FS=`#version 300 es
precision highp float;
in vec3 vW;out vec4 o;uniform sampler2D uCity;
${LIGHT}
void main(){
 vec2 p=vW.xz,fw=max(fwidth(p),1e-4),cell=floor(p/42.),q=p-cell*42.;
 float px=max(fw.x,fw.y),type=floor(texture(uCity,(cell+.5)/64.).r*255.+.5),wide=vnoise(p*.31);
 bool rx=q.x<5.||q.x>37.,rz=q.y<5.||q.y>37.;vec3 c;float road=0.;
#if LEVEL==0
 float near=1.-smoothstep(.03,.16,px),grit=mix(.5,vnoise(p*11.),near);
#else
 const float grit=.5;
#endif
 if(rx||rz){
  road=1.;c=vec3(.05,.055,.064)*(.86+.28*wide)*(.8+.4*grit);
#if LEVEL==0
  // Where it has been dug up and mended: a square of newer, darker asphalt with a seam of tar round it.
  vec2 ps=vec2(6.3,4.7),pc=floor(p/ps),pq=p-pc*ps;float ph=h21(pc);
  if(ph>.84){vec2 a=vec2(.6,.5),b=vec2(1.8+3.4*fract(ph*37.),1.6+2.2*fract(ph*71.));
   float in1=cover(pq.x,a.x,b.x,fw.x)*cover(pq.y,a.y,b.y,fw.y),in2=cover(pq.x,a.x+.07,b.x-.07,fw.x)*cover(pq.y,a.y+.07,b.y-.07,fw.y);c*=1.-.45*in1+.27*in2;}
#endif
  if(rx!=rz){
   vec2 s=q-42.*step(21.,q);float across=abs(rx?s.x:s.y),along=rx?p.y:p.x,into=rx?min(q.y-5.,37.-q.y):min(q.x-5.,37.-q.x),fa=rx?fw.x:fw.y,fl=rx?fw.y:fw.x,paint;
   vec3 white=vec3(.56,.55,.51);
#if LEVEL==0
   c*=1.-.13*(smoothstep(.55,0.,abs(across-1.45))+smoothstep(.55,0.,abs(across-3.15)));                     // tyres have polished two tracks in each lane
   vec2 lid=vec2((rx?s.x:s.y)-2.3,mod(along,21.)-6.);float r=length(lid);
   c=mix(c,vec3(.075)*(.6+.8*band(lid.y/.12,.5,fl/.12)),near*(1.-smoothstep(.34,.34+px,r)));c*=1.-.5*near*cover(r,.33,.39,px); // an iron lid over a drain
   white*=mix(1.,.45+.65*smoothstep(.18,.5,.6*noiseAt(p*3.7)+.4*noiseAt(p*13.)),near);                                        // worn paint
#endif
   paint=2.*cover(across,-.001,.08,fa)*band(along/6.,.5,fl/6.)*step(4.,into);                               // the line in the middle
   paint=max(min(paint,1.),cover(into,.5,3.,fl)*cover(across,-9.,4.3,fa)*band((rx?p.x:p.y)/1.1,.5,fa/1.1));   // the crossing
   c=mix(c,white,paint);
   c*=1.-.4*cover(across,4.5,4.8,fa);c=mix(c,vec3(.26,.257,.25),cover(across,4.8,5.2,fa));                   // the gutter and the kerb
  }
 }else{
  vec2 e2=min(q-5.,37.-q);float e=min(e2.x,e2.y);
  vec3 grass=mix(vec3(.034,.071,.016),vec3(.058,.088,.022),wide)*(.72+.56*grit);
  vec3 gravel=vec3(.25,.215,.165)*(.82+.36*mix(h21(floor(p*7.)),.5,smoothstep(.05,.14,px)));
  if(e<3.){ // the pavement: slabs, with a kerb towards the street
   vec2 t=p/1.2,f=fw/1.2;float joint=1.-(1.-band(t.x,.035,f.x))*(1.-band(t.y,.035,f.y));
   c=vec3(.19,.188,.182)*(1.+.24*(mix(h21(floor(t)),.5,smoothstep(.3,.9,max(f.x,f.y)))-.5))*(1.-.38*joint)*(.86+.28*grit)*(.9+.2*wide);
   if(e<.2)c=vec3(.26,.257,.25);
  }else if(type<.5){ // the yard between the houses: lawn and gravel with an edge of stone between them
   float k=noiseAt(p*.22+7.)-.52;c=mix(grass,gravel*.85,smoothstep(-.008,.008,k));c=mix(c,vec3(.24,.235,.22),(1.-smoothstep(.012,.022,abs(k)))*(1.-smoothstep(.1,.4,px)));
  }else if(type>2.5){ // canal street: brick quays, and a hole where the water shows through from below
   if(q.x>16.5&&q.x<25.5&&q.y>8.&&q.y<34.)discard;
   vec2 s=p*vec2(4.5,2.2),f=fw*vec2(4.5,2.2);s.x+=.5*floor(s.y);float joint=1.-(1.-band(s.x,.08,f.x))*(1.-band(s.y,.12,f.y));
   c=vec3(.2,.1,.075)*(1.+.5*(mix(h21(floor(s)),.5,smoothstep(.3,.9,max(f.x,f.y)))-.5))*(1.-.4*joint);
  }else if(type<1.5){ // a park: a mown lawn with a ring of gravel and paths to its corners
   vec2 r=q-21.;c=grass*(1.12+.1*band((r.x+r.y)/3.4,.5,(fw.x+fw.y)/3.4));
   float path=max(max(cover(abs(r.x-r.y),-9.,1.5,px),cover(abs(r.x+r.y),-9.,1.5,px)),max(cover(length(r),6.4,8.4,px),cover(e,-9.,4.2,px)));c=mix(c,gravel,path);
  }else{ // a square: setts, with rings of lighter ones round the statue
   vec2 s=p*2.4,f=fw*2.4;s.x+=.5*floor(s.y);float joint=1.-(1.-band(s.x,.07,f.x))*(1.-band(s.y,.1,f.y)),r=length(q-21.);
   c=vec3(.175,.167,.16)*(1.+.42*(mix(h21(floor(s)),.5,smoothstep(.3,.9,max(f.x,f.y)))-.5))*(1.-.4*joint)*(.9+.2*wide);
   c*=1.+.5*max(cover(r,3.7,4.3,px),cover(r,8.8,9.2,px));
  }
 }
 vec3 up=vec3(0.,1.,0.),v=normalize(uEye-vW);float open=skyShare(vW,up);
#if LEVEL==0
 float low=pow(1.-max(v.y,0.),5.);c=litBy(c,up,vW,road*.07,18.,open)+road*low*.3*open*skyBase(reflect(-v,up)); // seen flat, a street shines a little
#else
 c=litBy(c,up,vW,0.,60.,open);
#endif
 o=vec4(tone(fogged(c,vW)),1.);
}`;
// ---- The water in the canals: small moving waves bend the surface, which mirrors the sky more the flatter you look at it, with sun glints.
const WATER_VS=`#version 300 es
layout(location=0) in vec2 aPos;uniform mat4 uVP;uniform vec3 uCentre;out vec3 vW;
void main(){vW=vec3(aPos.x*1700.+uCentre.x,-2.6,aPos.y*1700.+uCentre.z);gl_Position=uVP*vec4(vW,1.);}`;
const WATER_FS=`#version 300 es
precision highp float;
in vec3 vW;out vec4 o;
${LIGHT}
float swell(vec2 q){return .6*vnoise(q*.55+vec2(uTime*.45,uTime*.25))+.3*vnoise(q*1.6-vec2(uTime*.6,uTime*.2))+.1*vnoise(q*4.4+uTime*.9);}
void main(){
 vec2 p=vW.xz;float h=swell(p),e=.3;
 vec3 n=normalize(vec3((h-swell(p+vec2(e,0.)))*1.5,1.,(h-swell(p+vec2(0.,e)))*1.5)),v=normalize(uEye-vW);
 float fres=pow(1.-max(dot(n,v),0.),3.),sh=shadow(vW,n);
 vec3 r=reflect(-v,n),c=mix(mix(vec3(.008,.04,.045),vec3(.03,.1,.085),h),skyBase(vec3(r.x,abs(r.y),r.z)),.12+.8*fres)*(.4+.6*sh);
 c+=uSunCol*pow(max(dot(n,normalize(v+uSun)),1e-4),200.)*sh;
 o=vec4(tone(fogged(c,vW)),1.);
}`;
// ---- The clouds. They are worked out once for each sky, looking at light and shade inside them for real, and kept as a picture of the whole dome of the sky, which
// the sky itself, the windows, the cars and the water then only look up (cloudy() above). That costs less than drawing simple ones anew in every picture.
// First a map of how much cloud there is over each place: heaps with rounded heads and sharp creases between them. Red: at the base, green: at the top. Blue: high streaks.
const CLOUDMAP_FS=`#version 300 es
precision highp float;
in vec2 vP;out vec4 o;uniform sampler2D uNoise;
float vn(vec2 p){return textureLod(uNoise,p*(1./64.),0.).r;}
float heap(vec2 p,vec2 by){ // p counts in steps of the noise, which starts over after 64: whole multiples keep the edges together
 float a=.62*vn(p+by)+.38*vn(p*2.+by.yx+9.),b=abs(2.*vn(p*3.+by*3.)-1.)*.5+abs(2.*vn(p*7.+by*5.)-1.)*.3+abs(2.*vn(p*15.+by*9.)-1.)*.2;
 return a+.34*(b-.42);}
void main(){
 vec2 p=(vP*.5+.5)*64.;float w=vn(p*2.);
 float high=.55*vn(p*vec2(1.,4.)+vec2(0.,w*3.))+.3*vn(p*vec2(3.,11.)+vec2(5.,w*5.))+.15*vn(p*vec2(7.,29.)+w*4.);
 o=vec4(heap(p,vec2(0.)),heap(p,vec2(3.3,7.1)),high,1.);
}`;
// Then the dome, seen from the ground: a walk up through the layer of cloud along the line of sight, and from every point where there is some, a short one towards
// the sun. Red: how much sun gets there, green: how much of the sky behind is hidden, blue: how thin it is (it glows round the sun), alpha: the high streaks.
const CLOUD_FS=`#version 300 es
precision highp float;
in vec2 vP;out vec4 o;uniform sampler2D uMap;uniform vec3 uTo;uniform float uCover;
const float LOW=1.,DEEP=.75;
float at(vec3 q,float blur){float h=(q.y-LOW)/DEEP;vec2 m=textureLod(uMap,q.xz*(1.5/64.)+.5,blur).rg;return mix(m.r,m.g,h)-uCover-.30*h*h-.10*h;} // heads that get smaller upwards, on a flat base
float far(float y,float h){return -260.*y+sqrt(67600.*y*y+520.*h+h*h);} // how far off the layer is along a line that rises by y: the world is round, so it dips below the horizon
void main(){
 float r2=dot(vP,vP);if(r2>1.05){o=vec4(0.);return;}
 vec3 d=vec3(vP.x*2.,max(1.-r2,0.),vP.y*2.)/(1.+r2);float left=1.,sun=0.,blur=clamp(log2(16.*(far(d.y,LOW+DEEP)-far(d.y,LOW))/float(STEPS)),0.,4.); // (where the steps are longer than the detail, less detail)
 for(int i=0;i<STEPS;i++){
  float h=(float(i)+.5)/float(STEPS),over=0.,f=far(d.y,LOW+DEEP*h);vec3 q=vec3(d.x*f,LOW+DEEP*h,d.z*f);float k=at(q,blur);if(k<=0.)continue;
  for(int j=0;j<4;j++){float s=.05+.075*float(j*j);vec3 e=q+uTo*s;if(e.y<LOW+DEEP)over+=max(at(e,blur),0.)*(.06+.12*float(j));}
  float hide=1.-exp(-k*(260./float(STEPS)));
  sun+=left*hide*(exp(-over*60.)*.85+.15*exp(-over*12.))*(1.-.55*exp(-k*22.));left*=1.-hide;if(left<.02)break;
 }
 vec3 m=textureLod(uMap,d.xz/(d.y+.12)*vec2(.025,.025)+.3,0.).rgb;
 float a=1.-left;o=vec4(a>.004?sun/a:0.,a,a*(1.-a)*4.,smoothstep(.47,.80,m.b)*smoothstep(.35,.62,m.r+.12));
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
 vec3 c=skyBase(d)+uSunCol*(.005/(g+.04)+.0006/(g*g+.002)+7.*smoothstep(.99955,.99978,s)); // the glow round the sun, wide and narrow, and the sun
 if(d.y>.004)c=cloudy(c,d,s,0.);
 o=vec4(tone(c),1.);
}`;
// ---- Soft dark patches on the ground, the shadows of the fastest graphics (see blob() in render.js). The round shape and its soft rim are made in
// the fragment shader, which does nothing else; the colour is near black in the light and haze of the sky in use, the same as lit() and fogged() give.
const PATCH_VS=`#version 300 es
layout(location=0) in vec2 aPos;layout(location=4) in vec4 iPos;layout(location=5) in vec3 iSize;uniform mat4 uVP;out vec2 vP;out vec4 vC;
${LIGHT}
void main(){
 vec2 q=aPos*iSize.xy;float s=sin(iPos.w),c=cos(iPos.w);vec3 p=iPos.xyz+vec3(q.x*c+q.y*s,0.,q.y*c-q.x*s);
 vP=aPos;vC=vec4(tone(fogged(vec3(.012,.014,.02)*(uSkyCol+uSunCol*uSun.y),p)),iSize.z);gl_Position=uVP*vec4(p,1.);
}`;
const PATCH_FS=`#version 300 es
precision mediump float;
in vec2 vP;in vec4 vC;out vec4 o;
void main(){o=vec4(vC.rgb,vC.a*clamp((1.-length(vP))*3.57,0.,1.));}`; // solid out to 72 % of the way, then fading to nothing
// ---- The pigeon and the hawk. The mesh lies still on the card (birdMesh() in render.js); this puts every corner in its place in the pose that renderBird() has worked out.
// uB, row by row: 0-2 where the bird is and how it is turned · 3 the head: turn, nod, tilt, and 1 if it is dead · 4 the rump in a cramp, and how far the legs hang · 5 the tail: how wide, how low,
// how tilted; and how far the wings are folded away · 6 time, wind, feathers lost, size · 7 how far it is moved aside in its own eyes' view, and where the shoulders are.
// Then thirteen rows for each wing: 8 elbow and wrist · 9 knuckle, the feathers' own bend, the step between the points · 10 which way the feathers point at the shoulder, the wrist and the knuckle
// · 11-20 ten points along the wing: how far out, how high, how it slopes and how it is twisted there.
const BIRD_VS=`#version 300 es
layout(location=0) in vec4 aAt;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aTag;layout(location=3) in vec4 aLook;
uniform mat4 uVP;uniform vec4 uB[34];out vec3 vW,vN;out vec4 vL,vF;flat out vec4 vT;
vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(p.x*c+p.y*s,p.y*c-p.x*s);}
void main(){
 vec3 p=aAt.xyz,n=aNor;float part=aTag.x,side=aTag.y;
 if(part<3.5){ // body, eyes, beak and feet
  if(part>2.5){float a=uB[4].w;vec2 hip=vec2(-.07,-.15);p.yz=hip+turn(p.yz-hip,a);n.yz=turn(n.yz,a);}
  float w=clamp((p.z-.2)/.07,0.,1.);
  if(w>0.){vec3 a=uB[3].xyz*w; // the head turns on the neck: the same steps as into() in renderBird()
   p-=vec3(0.,.25,.2);p.xy=turn(p.xy,-a.z);n.xy=turn(n.xy,-a.z);p.y+=.05;p.xz=turn(p.xz,a.x);n.xz=turn(n.xz,a.x);p.yz=turn(p.yz,a.y);n.yz=turn(n.yz,a.y);p+=vec3(0.,.2,.2);}
 }else if(part<4.5){ // the tail, a fan: how far back, across and up on the feather, and side is which feather, from -1 to 1
  float a=side*uB[5].x,s=sin(a),c=cos(a),r=aTag.z<uB[6].z?0.:p.x;vec2 q=r*vec2(s,-c)+p.y*vec2(c,s);
  p=vec3(q.x,p.z-side*side*r*(.03+.3*r*uB[5].x)+uB[6].y*.05*r*r*sin(uB[6].x*(23.+3.*side)+side*5.),q.y);n=vec3(n.x*c+n.z*s,n.y,n.x*s-n.z*c);
  p.yz=turn(p.yz,uB[5].y);n.yz=turn(n.yz,uB[5].y);p.xy=turn(p.xy,-uB[5].z);n.xy=turn(n.xy,-uB[5].z);p+=vec3(0.,.045,-.33);
 }else{ // a wing: how far out along the bones (0 the shoulder, 1 the wrist, 2 the knuckle), how far back along the feathers, out across them, and up
  int o=side<0.?8:21;vec4 J=uB[o],K=uB[o+1],A=uB[o+2];vec2 b,l;float s=aAt.x,v=aAt.y,up=aAt.w,a;
  if(s<1.){float q=1.-s;b=2.*q*s*J.xy+s*s*J.zw;a=mix(A.x,A.y,s);l=s*J.zw+vec2(.01*s,.055+.03*s*q);}
  else{float q=s-1.;b=mix(J.zw,K.xy,q);a=mix(A.y,A.z,q*(.8+.2*q));l=mix(J.zw+vec2(.01,.055),K.xy+.018*vec2(-sin(a),cos(a)),q);}
  vec2 d=vec2(cos(a),sin(a)),x=vec2(-d.y,d.x);
  if(part>6.5){if(aTag.z<uB[6].z)v=0.;else up+=v*v*(K.z+uB[6].y*.05*sin(uB[6].x*(19.+aTag.w*2.3)+aTag.w*2.1));}
  vec2 at=b+(v<0.?(b-l)*v:d*v)+x*aAt.z;n=vec3(x*n.x+d*n.z,n.y).xzy; // flat on the table: out, up, forwards
  // Now bent along the ten points: from each to the next runs a soft curve.
  float h=K.w,g=clamp(at.x/h,0.,8.9999);int i=int(g);float t=g-float(i),t2=t*t,t3=t2*t;vec4 e=uB[o+3+i],f=uB[o+4+i];
  vec2 P=(2.*t3-3.*t2+1.)*e.xy+(3.*t2-2.*t3)*f.xy+h*((t3-2.*t2+t)*vec2(cos(e.z),sin(e.z))+(t3-t2)*vec2(cos(f.z),sin(f.z)));
  float z=mix(e.z,f.z,t),w=mix(e.w,f.w,t);vec3 T=vec3(cos(z),sin(z),0.),U=vec3(-T.y,T.x,0.),F=vec3(0.,0.,cos(w))-sin(w)*U;U=cos(w)*U+vec3(0.,0.,sin(w));
  p=vec3(P,0.)+T*(at.x-g*h)+F*at.y+U*up;n=T*n.x+U*n.y+F*n.z;
  p.xy-=uB[5].w*max(-p.z,0.)*vec2(.16,.13);p.z+=uB[7].w;p.x*=side;n.x*=side; // folded away, they close over the rump
 }
 float w=clamp((-.06-p.z)/.34,0.,1.);
 if(uB[4].x>0.&&part<4.5&&w>0.){p=vec3(p.x+w*uB[4].y,p.y-.06,p.z+.06);p.yz=turn(p.yz,uB[4].x*w*w)+vec2(.06+w*uB[4].z,-.06);n.yz=turn(n.yz,uB[4].x*w*w);} // rumpBend() in game.js
 vec4 q=vec4(p*uB[6].w+uB[7].xyz,1.);vW=vec3(dot(uB[0],q),dot(uB[1],q),dot(uB[2],q));vN=vec3(dot(uB[0].xyz,n),dot(uB[1].xyz,n),dot(uB[2].xyz,n));
 vL=aAt;vF=aLook;vT=aTag;gl_Position=uVP*vec4(vW,1.);
}`;
const BIRD_FS=`#version 300 es
precision highp float;
in vec3 vW,vN;in vec4 vL,vF;flat in vec4 vT;out vec4 o;uniform vec4 uB[34];
${LIGHT}
#if LEVEL==0
// Small feathers laid like roof tiles, their round ends towards the tail (falling y). Returns how dark the seams are and how light the ends.
float tiles(vec2 p){
 float j=floor(p.y),d=length(vec2(fract(p.x+.5*j)-.5,p.y-j-1.)*vec2(1.5,1.));
 if(d<1.)return .10*smoothstep(.4,1.,d);
 float e=length(vec2(fract(p.x+.5*j-.5)-.5,p.y-j)*vec2(1.5,1.));return .10*smoothstep(.4,1.,e)-.3*(1.-smoothstep(0.,.45,d-1.));
}
#endif
void main(){
 vec3 v=normalize(uEye-vW),n=normalize(vN);float part=vT.x,face=dot(n,v);bool below=part>5.5&&part<6.5||part>3.5&&face<0.;if(face<0.){n=-n;face=-face;}
 vec4 fl=fwidth(vL)+1e-5,ff=fwidth(vF)+1e-5;vec3 c,em=vec3(0.);float spec=.05,shine=14.,thin=0.,rim=.5,t=vF.x,e=vF.y;
 const vec3 back=vec3(.17,.185,.205),wing=vec3(.29,.305,.325),black=vec3(.012,.013,.016),silver=vec3(.5,.51,.52),slate=vec3(.07,.08,.095);
 if(part<.5){ // the skin, from the belly to the back
  float z=vL.z;c=mix(vec3(.2,.21,.225),back,smoothstep(-.6,.3,t));
  c=mix(c,vec3(.62,.63,.64),smoothstep(-.15,.45,t)*smoothstep(-.43,-.37,z)*(1.-smoothstep(-.25,-.17,z))); // the white rump
  float neck=smoothstep(.05,.15,z)*(1.-smoothstep(.27,.335,z)),hue=.5+.5*sin(8.*face+3.5*t-12.*z+1.);
  c=mix(c,slate,smoothstep(.12,.3,z)*(.75+.25*t));
  c=mix(c,mix(vec3(.17,.035,.16),vec3(.02,.17,.10),hue)*(.55+.9*face),neck*.85);spec+=.25*neck; // green or purple, by the angle it is seen from
#if LEVEL==0
  float row=.036,fine=1.-smoothstep(.2,.55,fl.z/row);if(fine>0.)c*=1.+fine*(.7-.4*neck)*(1.-smoothstep(.2,.3,z))*tiles(vec2(atan(t,e)*5.1,z/row));
#endif
 }else if(part<1.5){ // an eye: pupil, orange iris, a thin pale rim, and a glint
  float r=length(vF.xy),w=max(ff.x,ff.y);rim=0.;
  c=mix(vec3(.62,.17,.02),vec3(.75,.32,.05),smoothstep(.75,.45,r));c=mix(c,vec3(.008),1.-smoothstep(.45-w,.45+w,r));c=mix(c,vec3(.32,.33,.35),smoothstep(.84-w,.84+w,r));
  em=vec3(1.)*(1.-smoothstep(.13-w,.13+w,length(vF.xy-vec2(.22,.3))));spec=.6;shine=60.;
  if(uB[3].w>.5){vec2 q=abs(vF.xy);em=vec3(0.);c=mix(vec3(.6,.57,.52),black,(1.-smoothstep(.1-w,.1+w,abs(q.x-q.y)))*(1.-smoothstep(.85,.9,r)));}
 }else if(part<2.5){c=e>.5?vec3(.62,.58,.53):vec3(.03,.028,.03);spec=.25;shine=30.;rim=.2; // the beak, and the white swelling at its root
 }else if(part<3.5){c=mix(vec3(.5,.1,.085),vec3(.03),smoothstep(.88,.94,t));spec=.12; // pink feet
 }else if(part<4.5){ // the tail, with a broad dark band near its end
  c=below?vec3(.24,.25,.265):vec3(.16,.17,.187);c=mix(c,black*1.6,cover(t,.64,.91,ff.x));thin=.35;rim=.2;
  c=mix(c,vec3(.55),smoothstep(.9,.95,abs(vT.y))*cover(e*sign(vT.y),.35,2.,ff.y)*(1.-cover(t,.64,2.,ff.x)));
 }else if(part<6.5){ // the wing's smooth part: skin and small feathers over the bones
  float s=vL.x,b=vL.y;rim=.25;
  if(below)c=silver;
  else{
   c=mix(wing,vec3(.15,.16,.175),smoothstep(1.,1.75,s));
   float taper=.05*smoothstep(.55,1.05,s);c=mix(c,black,cover(b,.082+taper,.152-.3*taper,fl.y)*(1.-smoothstep(1.,1.08,s))); // the first of the two bars
#if LEVEL==0
   float row=.034,fine=1.-smoothstep(.2,.55,fl.y/row);if(fine>0.)c*=1.+fine*.8*tiles(vec2(s*(s<1.?.44:.17)/.03+(s<1.?0.:8.8),-vF.z/row));
#endif
  }
 }else{ // a flight feather: t from root to tip, e across it, from the edge that hides under its neighbour to the one in the open
  float hand=step(7.5,part);thin=.45;rim=.1;
  c=hand>.5?mix(vec3(.17,.18,.197),vec3(.035,.037,.043),smoothstep(.35,.95,t)):wing*.93;
  if(hand<.5){float k=vF.w;c=mix(c,black,cover(t,.68+.12*k*k,.93,ff.x));} // the second bar
  if(below)c=mix(silver*.82,vec3(.12,.123,.13),hand>.5?.25+.75*smoothstep(.55,1.,t):smoothstep(.55,.9,t));
  float fine=1.-smoothstep(.25,.8,ff.y);
  c*=1.-.45*mix(.3,1.-smoothstep(-1.,-.35,e),fine);c=mix(c,c*.55,fine*cover(e,-.05,.05,ff.y));c=mix(c,vec3(.4),.5*fine*cover(e,.86,2.,ff.y)); // shade, quill and a pale edge
 }
 // The light is that of litBy(), and besides, the sun shines through what is thin.
 float nl=dot(n,uSun),sh=shadow(vW,nl<0.&&thin>0.?-n:n);
#if LEVEL==0
 sh*=mix(1.,.55,smoothstep(.56,.78,vnoise(vW.xz*.011+uTime*.012)));
#endif
 vec3 sky=mix(uGroundCol,uSkyCol,n.y*.5+.5)*(.22+.78*skyShare(vW,n)),h=normalize(v+uSun);
 c=c*(sky+uSunCol*sh*(max(nl,0.)+thin*max(-nl,0.)))+uSunCol*sh*spec*pow(max(dot(n,h),1e-4),shine)+em;
 float edge=1.-face;edge*=edge*edge;c+=rim*edge*(uSkyCol*(.5+.5*n.y)+.35*uSunCol*sh*max(-dot(v,uSun),0.)); // a thin light rim, so that it stands out from the dark street
 o=vec4(tone(fogged(c,vW)),1.);
}`;
const BIRD_SHADE_FS=`#version 300 es
precision mediump float;void main(){}`;
