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
in vec3 vW;out vec4 o;uniform sampler2D uCity,uGround;
${LIGHT}
// Small paving stones, every other row half a stone along. t counts stones each way and f is how much of one a pixel covers. Gives back their shade, 0 to 1,
// and in joint how much of the pixel lies between them; tilt is which way the rounded stone faces there.
float setts(vec2 t,vec2 f,out float joint,inout vec2 tilt){
 t.x+=.5*floor(t.y);vec2 i=floor(t),k=t-i-.5;float fade=1.-smoothstep(.3,.9,max(f.x,f.y));
 joint=1.-(1.-band(t.x-.93,.14,f.x))*(1.-band(t.y-.93,.14,f.y));tilt=k*abs(k)*1.6*fade;return mix(.5,h21(i),fade);}
void main(){
 vec2 p=vW.xz,fw=max(fwidth(p),1e-4),cell=floor(p/42.),q=p-cell*42.,tilt=vec2(0.);
 float px=max(fw.x,fw.y),type=floor(texture(uCity,(cell+.5)/64.).r*255.+.5),gloss=0.,joint=0.; // gloss: 0 matt, 1 wet
 bool rx=q.x<5.||q.x>37.,rz=q.y<5.||q.y>37.;vec3 c;
 // The picture of what the ground is made of (groundPicture in props.js) at three sizes: g as it is, d for what shows close by, w for what varies from street to street.
 vec4 g=texture(uGround,p*(1./11.7));
#if LEVEL==0
 vec4 d=texture(uGround,p.yx*(1./2.9)),w=texture(uGround,p*(1./67.)+.31);
#else
 vec4 d=g,w=vec4(.25+.5*g.b);
#endif
 vec2 e2=min(q-5.,37.-q);float e=min(e2.x,e2.y),hard=1.,hollow=0.; // hard: water stays on it, hollow: and gathers here
 if(rx||rz){ // ---- the street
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
   if(across<2.85){ // a lane
    float lane=abs(across-1.45);track=smoothstep(.5,.06,abs(lane-.8));c*=1.+.34*track*(.4+worn);gloss+=.3*track;       // tyres have polished two tracks in it
    c=mix(c,vec3(.018,.0175,.017),smoothstep(.62,.0,lane)*(.2+.62*smoothstep(12.,2.5,into))*smoothstep(.3,.68,g.b));    // and between them cars have dripped oil, most of all where they wait
    paint=min(cover(across,-.001,.075,fa)*2.,1.)*band(along/6.,.5,fl/6.)*step(4.,into);                                 // the line in the middle
#if LEVEL==0
    vec2 lid=vec2(side-1.5,mod(along,21.)-6.);float r=length(lid);
    if(r<.9){float near=1.-smoothstep(.03,.16,px);c=mix(c,vec3(.034)*(.75+.5*d.r),cover(max(abs(lid.x),abs(lid.y)),-1.,.55,px)*.8); // an iron lid, with a collar of newer asphalt round it
     c=mix(c,vec3(.06,.055,.05)*(.45+.9*band(lid.x/.11,.5,fa/.11)*band(lid.y/.11,.5,fl/.11)+.3*(1.-near)),cover(r,-1.,.34,px));c*=1.-.65*cover(r,.33,.375,px);}
#endif
   }else{ // by the kerb
    float edge=smoothstep(3.6,4.8,across);c=mix(c,vec3(.088,.077,.06)*(.5+d.r),edge*(.05+.98*g.b*g.b));                 // grit and dirt gather there
    if(side>0.)paint=(cover(side,2.9,3.,fa)*band(along/1.4,.5,fl/1.4)+cover(side,3.,4.8,fa)*band((at-9.7)/5.6+.009,.018,fl/5.6))*step(4.4,into); // bays
   }
   if(into<3.2)paint=max(paint,cover(into,.5,3.,fl)*cover(across,-9.,4.3,fa)*band((rx?p.x:p.y)/1.1,.5,fa/1.1));          // the crossing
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
  if(e>=3.&&type<1.5){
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
   c*=1.-.3*smoothstep(.42,.25,g.b);gloss=.25;hollow=-.06;
  }else if(type<.5){ // ---- the yard between the houses: lawn and gravel with an edge of stone between them
   float k=noiseAt(p*.22+7.)-.52;c=mix(grass,gravel*.85,smoothstep(-.008,.008,k));c=mix(c,grass*.9,smoothstep(.6,.78,d.a+.35*(d.b-.5)+.5*smoothstep(.07,.0,k)-.12)*step(0.,k)*.8);hard=smoothstep(-.008,.02,k);c=mix(c,vec3(.24,.235,.22)*(.7+.6*d.r),(1.-smoothstep(.012,.022,abs(k)))*(1.-smoothstep(.1,.4,px)));
  }else if(type>2.5){ // ---- canal street: brick quays, and a hole where the water shows through from below
   if(q.x>16.5&&q.x<25.5&&q.y>8.&&q.y<34.)discard;
   vec2 t=p*vec2(4.5,9.);float k=setts(t,fw*vec2(4.5,9.),joint,tilt);tilt*=.4;
   c=mix(vec3(.115,.055,.042),vec3(.25,.13,.095),k)*(.74+.52*g.b)*(.75+.5*d.r);c=mix(c,mix(vec3(.05,.042,.035),vec3(.04,.055,.018),smoothstep(.45,.62,g.b)),joint*.75);
  }else if(type<1.5){ // ---- a park: a mown lawn with a ring of gravel and paths to its corners
   vec2 r=q-21.;c=grass*(1.02+.22*(band((r.x+r.y)/3.4,.5,(fw.x+fw.y)/3.4)-.5));
   float wob=.5*(d.b-.5)+.35*(g.b-.5),path=min(min(abs(r.x-r.y),abs(r.x+r.y))-1.5,min(abs(length(r)-7.4)-1.,e-4.2))+wob*.6;
   float on=cover(path,-99.,0.,px+.05);hard=on;c*=1.-.35*smoothstep(.5,.0,path);c=mix(c,gravel*(1.-.25*smoothstep(-.5,.0,path)),on);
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
// ---- Trees (treeMesh and drawTrees in props.js). They have a program of their own because it leaves out the pixels between the leaves, which the big mesh
// shader must never do. Nearly everything is worked out in the corners: the clusters are small, and a pixel only has to look up its leaf and turn it to the light.
const TREE_VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec4 aCol;layout(location=3) in vec2 aAux; // (what they mean: see treeMesh)
layout(location=4) in vec4 iPos;layout(location=5) in vec3 iScale;layout(location=6) in vec4 iCol;layout(location=7) in vec4 iAnim; // iAnim: seed, kind of tree, how tall and how wide its crown is
uniform mat4 uVP;uniform vec4 uFace;uniform vec3 uLod; // uFace: where the eye is (w 1), or the way to the sun (w 0). uLod: how far off the lots of clusters give way, and (see drawTrees)
out vec2 vUV;flat out vec3 vWhat;out vec3 vC,vAmb,vAir;out vec4 vSun,vFog;
${LIGHT}
#ifndef DEPTH
float sunAt(vec3 wp){
 vec4 lp=uLight*vec4(wp,1.);vec3 c=lp.xyz*.5+.5;float e=max(abs(lp.x),abs(lp.y)),s=1.;
 if(e<.99)s=texture(uShadow,vec3(c.xy,c.z-.0009));
#if LEVEL<2
 if(e>.9){vec3 q=(uLightFar*vec4(wp,1.)).xyz*.5+.5;s=mix(s,texture(uShadowFar,vec3(q.xy,q.z-.0009)),smoothstep(.9,.98,e));}
#endif
#if LEVEL==0
 s*=mix(1.,.55,smoothstep(.56,.78,textureLod(uNoise,(wp.xz*.011+uTime*.012)*(1./64.),0.).r)); // the same drifting clouds as in litBy()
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
 vec3 q=w-uEye;float k=min((dot(q.xz,q.xz)+.12*q.y*q.y)*uHaze.x,1.);vFog=vec4(.1+.75*back*back,x.y,y.y,k*(uHaze.y+(1.-uHaze.y)*k*k*k));vAir=skyBase(-v); // haze as in fogged()
#endif
}`;
const TREE_DEPTH_FS=`#version 300 es
precision highp float;
in vec2 vUV;flat in vec3 vWhat;uniform sampler2D uLeaf;
void main(){if(vWhat.x>.5&&texture(uLeaf,vUV).g<.5)discard;}`;
const TREE_FS=`#version 300 es
precision highp float;
in vec2 vUV;flat in vec3 vWhat;in vec3 vC,vAmb,vAir;in vec4 vSun,vFog;out vec4 o;uniform sampler2D uLeaf;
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
 o=vec4(tone(mix(c,vAir,vFog.a)),a);
}`;
