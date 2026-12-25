'use strict';
// The shaders: what the graphics card works out for every corner and every pixel. Each graphics level gets a build of its own
// (program() in gl.js puts LEVEL first: 0 Snygg, 1 Snabb, 2 Snabbast), so a level never pays for what only another one shows.
// ---- What all of them share: the sun and its shadows, the light from the sky, the haze and how the picture is developed.
const LIGHT=`
uniform vec3 uSun,uSunCol,uSkyCol,uGroundCol,uFogCol,uFogSun,uZenith,uEye;uniform vec2 uHaze;uniform float uTime,uTexel,uWet;
uniform highp sampler2DShadow uShadow;uniform mat4 uLight;uniform sampler2D uOpen,uNoise;
#if LEVEL<2
uniform highp sampler2DShadow uShadowFar;uniform mat4 uLightFar;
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
float shadow(vec3 wp,vec3 n){
 vec4 lp=uLight*vec4(wp+n*.12,1.);vec3 c=lp.xyz*.5+.5;float edge=max(abs(lp.x),abs(lp.y));
#if LEVEL==2
 return max(texture(uShadow,vec3(c.xy,c.z-.0009)),clamp(edge*12.5-11.25,0.,1.));
#else
 float s=1.;
#if LEVEL==0
 // Four taps, each already filtered over 2 x 2 texels by the sampler: as soft as nine plain ones for less than half the work.
 float o=.75*uTexel,z=c.z-.0006;
 if(edge<.99)s=.25*(texture(uShadow,vec3(c.xy+vec2(-o,-o),z))+texture(uShadow,vec3(c.xy+vec2(o,-o),z))+texture(uShadow,vec3(c.xy+vec2(-o,o),z))+texture(uShadow,vec3(c.xy+vec2(o,o),z)));
#else
 if(edge<.99)s=texture(uShadow,vec3(c.xy,c.z-.0009));
#endif
 if(edge>.88){vec3 q=(uLightFar*vec4(wp+n*.35,1.)).xyz*.5+.5;s=mix(s,texture(uShadowFar,vec3(q.xy,q.z-.0007)),smoothstep(.88,.98,edge));} // further off, the coarser map
 return s;
#endif
}
// How much of the sky a place sees, from the table that openSky() in city.js fills in: four heights above the street in four channels.
float skyShare(vec3 wp,vec3 n){
 vec4 t=texture(uOpen,(wp.xz+n.xz*2.65)*(1./672.)); // the table starts over after sixteen blocks
 vec4 k=clamp((wp.y+n.y*.5)*vec4(1./6.,1./8.,1./14.,1./20.)-vec4(0.,.75,1.,1.4),0.,1.);return t.x+dot(k,vec4(t.yzw,1.)-t); // from one height to the next, and all of it above the roofs
}
// The sky without its clouds. Haze fades to it, so that what is far away melts into the sky right behind it.
vec3 air(vec3 d){
#if LEVEL==2
 return uFogCol;
#else
 return mix(uFogCol,uFogSun,smoothstep(-.3,1.,dot(d,uSun))); // golden towards the sun, cool on the other side
#endif
}
vec3 skyBase(vec3 d){return mix(air(d),uZenith,sqrt(max(d.y,0.)));}
// Haze thickens with ground distance, not altitude, slowly at first and then like a wall just before the last houses that are drawn.
// uHaze: one over the square of where that is, and how much of the haze lies on the way there.
vec3 fogged(vec3 c,vec3 wp){
 vec3 v=wp-uEye;float k=min((dot(v.xz,v.xz)+.12*v.y*v.y)*uHaze.x,1.);
 return mix(c,skyBase(normalize(v)),k*(uHaze.y+(1.-uHaze.y)*k*k*k));}
// Light that does not come straight from the sun. From above it is the colour of the sky, from below what the ground throws back, and the half of the
// sky where the sun stands is brighter than the other: that is what gives a wall in the shade its shape.
vec3 skyLight(vec3 n,float open){return mix(uGroundCol,uSkyCol,n.y*.5+.5)*(.22+.78*open)*(1.+.38*dot(n.xz,uSun.xz));}
// spec: how bright the reflection of the sun is, shine: how small and sharp. open: how much of the sky is seen.
vec3 litBy(vec3 alb,vec3 n,vec3 wp,float spec,float shine,float open){
 float sh=shadow(wp,n);
#if LEVEL==0
 sh*=mix(1.,.55,smoothstep(.56,.78,vnoise(wp.xz*.011+uTime*.012))); // drifting cloud shadows
#endif
 vec3 c=alb*(skyLight(n,open)+uSunCol*(max(dot(n,uSun),0.)*sh));
 if(spec>0.){vec3 h=normalize(normalize(uEye-wp)+uSun);c+=uSunCol*spec*pow(max(dot(n,h),1e-4),shine)*sh;}
#ifdef SPOT
 // A searchlight: a real light with a soft-edged cone and inverse-square falloff, so it is a bright pool close by
 // and fades with distance. In daylight it hardly shows next to the sun, at night it lights up the street.
 if(uSpot>0.){vec3 L=uSpotPos-wp;float d=length(L);L/=d;float cone=smoothstep(.972,.993,dot(-L,uSpotDir));
  c+=alb*vec3(1.,.95,.82)*uSpot*cone*max(dot(n,L),0.)*900./(400.+d*d);}
#endif
 return c;
}
vec3 lit(vec3 alb,vec3 n,vec3 wp,float spec){return litBy(alb,n,wp,spec,60.,skyShare(wp,n));}
#if LEVEL==0
// What a window or a car door reflects: the sky, and under it a made-up row of roofs.
vec3 mirror(vec3 r){
 float az=atan(r.x,r.z)*6.,c=floor(az),top=.04+.34*h21(vec2(c,3.));
 vec3 s=skyBase(r);s=mix(s,uSunCol*.4,.6*smoothstep(.5,.72,vnoise(r.xz/(abs(r.y)+.25)*2.)));
 return mix(mix(uFogCol,uSkyCol,.5)*(.16+.2*h21(vec2(c,9.))),s,smoothstep(top-.02,top+.02,r.y))+uSunCol*5.*pow(max(dot(r,uSun),1e-4),900.);
}
#endif
// A surface with a finish, by the same rules for everything that is not plain matt: rough 0 (a mirror) to 1 (chalk), metal 0 or 1, v towards the eye.
// The sun's highlight is as wide as the surface is rough, and the flatter a surface is seen the more it mirrors what is around it.
// alb is what the thing is really painted with, in linear light: asphalt .05, grass .06, brick .15, concrete .3, white paint .75.
vec3 surf(vec3 alb,vec3 n,vec3 wp,vec3 v,float rough,float metal,float open){
#if LEVEL==0
 float sh=shadow(wp,n)*mix(1.,.55,smoothstep(.56,.78,vnoise(wp.xz*.011+uTime*.012)));
 float a=max(rough*rough,.02),a2=a*a,nv=max(dot(n,v),.02),nl=max(dot(n,uSun),0.);vec3 h=normalize(v+uSun);float nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.,e=1.-max(dot(v,h),0.),e2=e*e;
 vec3 f0=mix(vec3(.04),alb,metal),F=f0+(1.-f0)*(e2*e2*e);
 vec3 c=alb*(1.-metal)*(skyLight(n,open)+uSunCol*(nl*sh)); // what goes in and comes out again in all directions
 c+=uSunCol*F*min(a2/(d*d)*.5/mix(2.*nl*nv,nl+nv,a),40.)*nl*sh;                           // the sun's highlight
 vec3 r=reflect(-v,n),far=mix(uGroundCol,uSkyCol,r.y*.5+.5),env=rough<.6?mix(mirror(r),far,smoothstep(.0,.6,rough)):far;
 float g=1.-nv,g2=g*g;return c+env*(f0+(max(vec3(1.-rough),f0)-f0)*(g2*g2*g))*(.22+.78*open); // and what it mirrors
#else
 float shine=2./max(rough*rough*rough*rough,.0008),edge=1.-max(dot(n,v),0.);edge*=edge;
 vec3 f0=mix(vec3(.04),alb,metal);return litBy(alb*(1.-metal*.6),n,wp,min(.12*shine*mix(.04,.7,metal),2.),min(shine,400.),open)+uSkyCol*(f0*.8*metal+(1.-rough)*.5*edge*edge)*open;
#endif
}
// The picture is developed like film: real blacks, clean colours in the middle and highlights that roll off to white.
// (The usual film curve and the screen's own in one, as a fraction in the square root of the light: never more than half a step in 255 from the real thing.)
vec3 tone(vec3 c){vec3 s=sqrt(max(c,0.));return min(s*((6.977*s+1.2696)*s+.5768)/(s*((6.7615*s+1.8384)*s+.3331)+1.),1.);}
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
vec3 plumage(vec3 c,vec3 n,vec3 v,float open){ // satin; the pigeon itself has a program of its own, BIRD_FS below
 return surf(c,n,vW,v,.55,0.,open);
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
// ---- The sky
const SKY_VS=`#version 300 es
layout(location=0) in vec2 aPos;out vec2 vP;void main(){vP=aPos;gl_Position=vec4(aPos,1.,1.);}`;
const SKY_FS=`#version 300 es
precision highp float;
in vec2 vP;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uK;
${LIGHT}
#if LEVEL==0
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+17.;a*=.5;}return s;}
#else
float fbm(vec2 p){return .5*vnoise(p)+.25*vnoise(p*2.03+17.)+.12;}
#endif
void main(){
 vec3 d=normalize(uF+uR*vP.x*uK.x+uU*(vP.y-.14)*uK.y);float s=max(dot(d,uSun),1e-4);
 vec3 c=skyBase(d)+uSunCol*(.05*pow(s,8.)+.22*pow(s,64.)+6.*smoothstep(.9992,.9997,s));
 if(d.y>.012){
  vec2 p=d.xz/(d.y+.14)*1.15+uTime*.006;float n=fbm(p),rise=smoothstep(.012,.16,d.y);
#if LEVEL==0
  // Clouds with a sunny and a shady side: where they get thinner towards the sun the light gets in.
  float k=smoothstep(.52,.66,n)*rise,m=fbm(p+normalize(uSun.xz)*.13),lightIn=clamp(.66+(n-m)*3.6-.4*smoothstep(.6,.82,n),0.,1.);
  float thin=.3*smoothstep(.52,.8,fbm(p*vec2(.5,1.7)+31.-uTime*.004))*rise; // and a high, thin veil
  c=mix(c,uSunCol*.3+uFogCol*.25,thin);
  c=mix(c,mix(mix(uFogCol,uSkyCol,.55)*.95,uSunCol*.36+uFogCol*.12,lightIn)+uSunCol*.25*pow(s,10.)*(1.-k),k*.94);
#else
  float k=smoothstep(.5,.7,n)*rise;c=mix(c,mix(uFogCol*.95,uSunCol*.36+uFogCol*.12,.75-.6*smoothstep(.56,.76,n)),k*.9);
#endif
 }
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
// ---- The pigeon. The mesh lies still on the card (birdMesh() in render.js); this puts every corner in its place in the pose that renderBird() has worked out.
// uB, row by row: 0-2 where the bird is and how it is turned · 3 the head: turn, nod, tilt, and 1 if it is dead · 4 the rump in a cramp, and how far the legs hang · 5 the tail: how wide, how low,
// how tilted · 6 time, wind, feathers lost · 7 the head's size and how far up and from where it is made so (pigeonHead), and where along the body the shoulders are.
// Then thirteen rows for each wing: 8 elbow and wrist · 9 knuckle, the feathers' own bend, the step between the points · 10 which way the feathers point at the shoulder, the wrist and the knuckle
// · 11-20 ten points along the wing: how far out, how high, how it slopes and how it is twisted there. Last 34-43, set once in birdMesh(): the body cut across every .1 m, for girth().
// The fourth number of 34-37 is new for every picture, left and right: how far the primaries are opened like a blind (34, 35) and how close the folded wing lies to the body (36, 37).
const BIRD_VS=`#version 300 es
layout(location=0) in vec4 aAt;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aTag;layout(location=3) in vec4 aLook;
uniform mat4 uVP;uniform vec4 uB[44];out vec3 vW,vN;out vec4 vL,vF;flat out vec4 vT;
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
void main(){
 vec3 p=aAt.xyz,n=aNor;float part=aTag.x,side=aTag.y;
 if(part<3.5){ // body, eyes, beak and feet
  if(part>2.5){float a=uB[4].w;vec2 hip=vec2(-.07,-.15),heel=vec2(-.082,-.31);if(aLook.x>.299&&aLook.y>.5){p.yz=heel+turn(p.yz-heel,a*.65);n.yz=turn(n.yz,a*.65);}
   p.yz=hip+turn(p.yz-hip,a);n.yz=turn(n.yz,a);}
  float w=clamp((p.z-.2)/.07,0.,1.),r=max(-.37-p.z,0.);
  if(w>0.){vec3 a=uB[3].xyz*w,c=vec3(0.,.235,.2); // the head is made smaller and turns on the neck: the same steps as into() in renderBird()
   p=c+(p-c)*(1.-(1.-uB[7].x)*w)+vec3(0.,uB[7].yz)*w;
   p-=vec3(0.,.25,.2);p.xy=turn(p.xy,-a.z);n.xy=turn(n.xy,-a.z);p.y+=.05;p.xz=turn(p.xz,a.x);n.xz=turn(n.xz,a.x);p.yz=turn(p.yz,a.y);n.yz=turn(n.yz,a.y);p+=vec3(0.,.2,.2);}
  if(r>0.&&part<.5){p.x*=1.+r*uB[5].x*2.;p.y-=r*sin(uB[5].y);vec2 c=vec2(0.,.03);p.xy=c+turn(p.xy-c,-uB[5].z*min(r*7.,1.));} // the feathers over the root of the tail go with it
 }else if(part<4.5){ // the tail, a fan: how far back, across and up on the feather, and side is which feather, from -1 to 1
  float a=side*uB[5].x,s=sin(a),c=cos(a),r=aTag.z<uB[6].z?0.:p.x;vec2 q=r*vec2(s,-c)+p.y*vec2(c,s);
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
   float t=aAt.w,u=1.-t,l=.38*distance(H,W);p=u*u*u*H+3.*u*t*(u*(H+l*normalize(vec3(N.y,-N.x,0.)))+t*(W-l*T))+t*t*t*W;n=normalize(mix(N,m,t*t*(3.-2.*t)));
   vec3 c=girth(p.z);vec2 q=vec2(p.x,p.y-c.x)/(c.yz+.008);float e=dot(q,q);if(e<1.)p.xy=vec2(0.,c.x)+(p.xy-vec2(0.,c.x))/sqrt(max(e,.04));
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
in vec3 vW,vN;in vec4 vL,vF;flat in vec4 vT;out vec4 o;uniform vec4 uB[44];
${LIGHT}
#if LEVEL==0
// A coat of small feathers laid like roof tiles, their round ends towards the tail. p: across and along, one step for every feather and every row.
// Gives how the coat leans across and along, and how light it is: a pale hem on each, a soft shade where the next one comes out from under it.
vec3 coat(vec2 p){
 float j=floor(p.y),k=p.x+.5*j,x=fract(k)-.5,y=p.y-j,r=h21(vec2(floor(k),j)),d=.62+.34*sqrt(max(1.-3.6*x*x,0.))-.22*r-y,dark=1.; // no two reach equally far
 if(d<0.){dark-=.1*exp(d*8.);j+=1.;k=p.x+.5*j;x=fract(k)-.5;r=h21(vec2(floor(k),j));d=1.62+.34*sqrt(max(1.-3.6*x*x,0.))-.22*r-y;}
 return vec3(x*.5,.36*smoothstep(.35,0.,d)-.06,dark*(.95+.1*r)*(1.+.07*smoothstep(.25,.0,d)-.05*smoothstep(.07,.0,abs(x))));
}
#endif
float second(float q){return .365+.012*q-.2*q*(1.-q);} // how long a secondary is, as in birdMesh()
void main(){
 vec3 v=normalize(uEye-vW),n=normalize(vN);float part=vT.x,face=dot(n,v);bool below=false;
 if(part>3.5){vec3 g=cross(dFdx(vW),dFdy(vW));below=dot(n,g)*dot(g,v)<0.;if(below){n=-n;face=-face;}if(part>5.5&&part<6.5)below=true;} // (which side of a feather this is, by its true shape: its light is rounder than it is)
 n=normalize(n+max(.02-face,0.)*v);
 vec4 fl=fwidth(vL)+1e-5,ff=fwidth(vF)+1e-5;vec3 c,em=vec3(0.),f0=vec3(.032);float rough=.55,thin=0.,ao=1.,t=vF.x,e=vF.y;
 // True colours: how much of the light each part throws back.
 const vec3 grey=vec3(.162,.198,.25),deep=vec3(.088,.108,.14),slate=vec3(.026,.040,.064),black=vec3(.008,.009,.012),silver=vec3(.44,.47,.50);
 vec2 lay=vec2(0.);float fine=0.; // the relief of the coat, along the axes of lay
 bool sheet=part>9.5&&part<10.5;
 if(part<.5||sheet&&!below){ // the skin, from the belly to the back, and the shoulder feathers, which begin as the skin they come out of and end as the wing
  float z=vL.z,a=sheet?vF.w*vT.y:atan(e,t),k=sheet?smoothstep(.05,.7,vL.w):0.;if(sheet)t=cos(vF.w);
  c=mix(vec3(.18,.2,.225),grey*.92,smoothstep(-.5,.45,t));
  c=mix(c,vec3(.68,.70,.72),smoothstep(-.1,.5,t)*smoothstep(-.415,-.375,z)*(1.-smoothstep(-.27,-.21,z)));  // the white lower back
  c=mix(c,slate,smoothstep(.09-.05*t,.23,z));ao=mix(1.,.5,(1.-k)*smoothstep(-.32,-.2,z)*smoothstep(.2,.08,z)*smoothstep(-.35,.45,t)*smoothstep(.95,.7,t));
  // The neck is dark, but its feathers throw back green or violet light, by where on it one looks and from where.
  float neck=smoothstep(.09,.17,z)*(1.-smoothstep(.27,.325,z)),hue=smoothstep(-.42,.42,(z-.222)*9.+1.5*(max(face,0.)-.62)+.22*t);
  vec3 iri=mix(vec3(.21,.075,.20),vec3(.045,.19,.125),hue)*neck*(1.-k)*(.55+.45*smoothstep(-.8,.2,t));f0=f0*(1.-.7*neck)+iri*.5;c+=iri*.16;rough=mix(rough,.5,neck);c=mix(c,grey,k);
#if LEVEL==0
  float y=-(z+2.6*max(z-.05,0.)*max(z-.05,0.))/.03;lay=vec2(a*(40./6.2831853)+(sheet?vL.w*vT.y*7.:0.),y);fine=(1.-smoothstep(.22,.55,max(fwidth(y),fl.z/.024)))*mix(.35,1.,smoothstep(.01,.06,fwidth(y)))*(1.-.7*smoothstep(.25,.32,z)); // (softer again right by the cheek, where each feather is large)
#endif
 }else if(part<1.5){ // an eye: pupil, orange iris, a thin pale rim, and a glint
  float r=length(vF.xy),w=max(ff.x,ff.y);rough=.12;
  c=mix(vec3(.55,.10,.012),vec3(.78,.27,.03),smoothstep(.78,.5,r));c=mix(c,vec3(.006),1.-smoothstep(.45-w,.45+w,r));c=mix(c,vec3(.24,.26,.29),smoothstep(.84-w,.84+w,r));
  em=vec3(1.2)*(1.-smoothstep(.12-w,.12+w,length(vF.xy-vec2(.2,.3))));
  if(uB[3].w>.5){vec2 q=abs(vF.xy);em=vec3(0.);c=mix(vec3(.62,.59,.54),black,(1.-smoothstep(.19-w,.19+w,abs(q.x-q.y)))*(1.-smoothstep(.84,.92,r)));}
 }else if(part<2.5){if(e>.5){c=vec3(.62,.60,.57);rough=.7;}else{c=vec3(.045,.043,.046);rough=.35;} // the beak, and the white swelling at its root
 }else if(part<3.5){c=mix(vec3(.46,.075,.07),vec3(.03),smoothstep(.88,.94,t));rough=.45; // pink feet
 }else if(part<4.5){ // the tail, with a broad black band near its end and white along its outer edges
  float r=vF.z,side=vT.y;c=below?vec3(.15,.175,.215):vec3(.095,.122,.165);c=mix(c,black,cover(t,.70+.03*side*side,.93,ff.x));thin=.35;
  c=mix(c,vec3(.6),smoothstep(.9,.95,abs(side))*cover(e*sign(side),.3,2.,ff.y)*(1.-cover(t,.70,2.,ff.x)));ao=smoothstep(.12,.30,r)*.5+.5;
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
  }else if(hand>.5){c=mix(vec3(.078,.095,.125),vec3(.02,.024,.032),smoothstep(.3,.92,t));c=mix(c,c*1.35,fade*smoothstep(.1,-.6,e)*(1.-t));thin=.5;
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
#if LEVEL==0
 {vec3 a=dFdx(vW),b=dFdy(vW),k,r1=cross(b,n),r2=cross(n,a);vec2 g=dFdx(lay),h=dFdy(lay);
 if(fine>0.){ // lean the light the way the feathers lean
  k=coat(lay);vec3 X=r1*g.x+r2*h.x,Y=r1*g.y+r2*h.y;
  float d=sign(dot(a,r1));n=normalize(n+fine*d*(k.x*.55*X/max(length(X),1e-9)+k.y*.6*Y/max(length(Y),1e-9)));c*=mix(1.,k.z,fine);if(dot(n,v)<.02)n=normalize(n+v*(.02-dot(n,v)));
 }}
#endif
 // The light is that of surf(), softer where it turns away, and besides the sun shines through what is thin.
 if(part<.5||part>3.5){float k=smoothstep(.01,.09,c.g+f0.g*.3);f0*=.3+.7*k;rough=mix(.75,rough,k);} // (black feathers are duller than grey ones)
 float nl=dot(n,uSun),nv=max(dot(n,v),.03),open=skyShare(vW,n)*ao,sh=shadow(vW,nl<0.&&thin>0.?-n:n);
#if LEVEL==0
 sh*=mix(1.,.55,smoothstep(.56,.78,vnoise(vW.xz*.011+uTime*.012)));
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
