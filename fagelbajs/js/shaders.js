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
 float slim=float(w>>22&1),bend=aCol.g,run=smoothstep(.6,.85,iAnim.y),A=iAnim.y*mix(.58,.85,run),side=part==3?-1.:1.;
 if(part==0)p.x*=1.-slim*(.13*smoothstep(1.25,1.42,p.y)+.09*(1.-smoothstep(0.,.1,abs(p.y-1.14)))-.04*(1.-smoothstep(0.,.12,abs(p.y-.9))));
 else if(part==3||part==4)p.x-=side*slim*.024;
 // The legs. h: how far back the thigh is, k: how much the knee is bent, first of the left leg and then of the right.
 float fall=smoothstep(.15,1.3,iAnim.z),up=max(abs(iAnim.w),.92*fall);
 vec2 f=vec2(iAnim.x,iAnim.x+3.1416),h=A*sin(f)-.02,k=.05+mix(2.6*A,1.75,run)*pow(max(-cos(f+.6),0.),vec2(1.4))*step(.01,A);h-=run*.16;h+=fall*vec2(.05,-.2);k+=fall*vec2(.1,.5);
 vec2 reach=.42*cos(h)+.48*cos(h+k);float sink=max(reach.x,reach.y)-.9;
 if(part==1||part==2){float hip=part==1?h.x:h.y,knee=(part==1?k.x:k.y)*bend;
  if(aCol.b>.5){float a=mix(-.72*(hip+knee),1.2,fall);p.y-=.08;p=rotX(p,a);n=rotX(n,a);p.y+=.08;}
  p.y-=.48;p=rotX(p,knee);n=rotX(n,knee);p.y-=.42;p=rotX(p,hip);n=rotX(n,hip);p.y+=.9;
 }else if(part==6){p.z*=1.+bend*A*.75;p.z+=bend*.12*(h.x+h.y);}
 else{
  if(part>2&&part<5){ // the arms swing against the legs; running they are bent, and both go up to throw or to catch a fall
   float a=-mix(1.05,.8,run)*(part==3?h.x:h.y),e=-mix(.2+.7*A,1.55,run),u=part==3&&iAnim.w<0.?.92*fall:up;
   if(part==4&&shut==1&&u<.05&&run<.5){a=-.42;e=-1.85;}
   a-=2.7*u;e*=1.-.75*u;if(u>.05&&u<.3)e-=.55; // (a little up: both hands on the pram)
   p.y-=1.14;p=rotX(p,e*bend);n=rotX(n,e*bend);p.y-=.28;p.x-=side*.2;p=rotX(p,a);n=rotX(n,a);
   float z=side*mix(.05,-.3,u*step(.3,u)),cz=cos(z),sz=sin(z);p.xy=vec2(p.x*cz-p.y*sz,p.x*sz+p.y*cz);n.xy=vec2(n.x*cz-n.y*sz,n.x*sz+n.y*cz);p.x+=side*.2;p.y+=1.42;
  }
  if(part==5){ // the head looks where it goes, up when the arms are up, and about a little when its owner stands still
   float a=-.5*up,y=(1.-step(.01,A))*.6*sin(iAnim.x*.06+float(w&63)),cy=cos(y),sy=sin(y);
   p.y-=1.56;p=rotX(p,a);n=rotX(n,a);p.y+=1.56;p.xz=vec2(p.x*cy+p.z*sy,p.z*cy-p.x*sy);n.xz=vec2(n.x*cy+n.z*sy,n.z*cy-n.x*sy);}
  float high=clamp((p.y-.9)*2.6,0.,1.),t=(.025+.09*A+.13*run-.1*up*step(.3,up))*high,y=.42*h.x*high,cy=cos(y),sy=sin(y); // the trunk leans into the walk and twists
  if(part==5){t*=.55;y*=.2;cy=cos(y);sy=sin(y);p.z+=.62*t*.8;}
  p.y-=.9;p=rotX(p,t);n=rotX(n,t);p.y+=.9;p.xz=vec2(p.x*cy+p.z*sy,p.z*cy-p.x*sy);n.xz=vec2(n.x*cy+n.z*sy,n.z*cy-n.x*sy);
 }
 p.y+=sink+run*.05*abs(cos(iAnim.x));p.x-=.02*cos(iAnim.x)*min(A*2.4,1.);
}
void main(){
 vec3 p=aPos*iScale,n=aNor,c0,what;float part=aAux.x;bool one=iCol.a>7.5,car=iCol.a>5.5&&iCol.a<6.5;
 if(one){p=aPos;folk(p,n,c0,what);p*=iScale;}
 else if(car){if(aAux.y==7.&&iAnim.w<.5)p=vec3(0.,.5,0.);} // only taxis have a sign on the roof
 else if(part>4.5)p.z+=(part>5.5?-1.:1.)*sin(iAnim.x)*iAnim.y*(aAux.y-p.y); // the legs of a dog
 else if(part>.5){ // limbs swing around their own pivot height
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
 if(one){vL=aPos;vS=what;vC=vec4(c0,8.);vSeed=iCol.a-8.;vA=1.;} // for person(): the garment, what it is made of and its shade
 if(car){vS=vec3(aAux.y,aCol.xy);vA=1.;if(aCol.a>.5)vC.rgb=iCol.rgb*aCol.b;if(aAux.y==4.){float t=sin(iAnim.y),q=cos(iAnim.y);vS.yz=vec2(aCol.x*q-aCol.y*t,aCol.x*t+aCol.y*q);}} // for bodywork(): the finish and two measures, or how far a wheel has turned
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
// ---- 6: vehicles: paint, glass, rubber and lamps. vS.x is the finish (the list is in folk.js) and vS.yz two measures that go with it. vSeed holds what is switched
// on: 1 the engine, 2 the brakes, 4 the indicators; 8 a glass roof, 16 a black one. The part of m after the point is how much metal there is in the paint.
float slab(float x,float a,float b,float fw){return clamp((x-a)/fw+.5,0.,1.)*clamp((b-x)/fw+.5,0.,1.);} // 1 between a and b, with a soft edge one pixel wide
vec3 bodywork(vec3 c,vec3 n,vec3 v,float open){
 vec3 q=vec3(abs(vL.x),vL.yz),fw=fwidth(vL)+1e-4,g=normalize(vN),em=vec3(0.);vec2 st=vS.yz,fs=fwidth(vS.yz)+1e-4;float far=dot(g,v);
 int is=int(vSeed+.5);float slot=vS.x,on=float(is&1),metal=0.,rough=.12,glass1=0.,flake=max(vC.a-6.,0.)*2.,dusk=smoothstep(.4,1.,uGlow),black=0.;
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
   if((is&4)>0)em=mix(em,vec3(2.4,.8,.05),lamp*step(.74,q.x));
  }else if(q.z<-1.5){
   float lamp=slab(q.x,.58,.93,fw.x)*slab(h,.735,.875,fw.y),plate=slab(q.x,-1.,.26,fw.x)*slab(h,.6,.71,fw.y)*step(q.z,-1.9);
   black=slab(h,0.,.37,fw.y)*step(q.z,-1.7);c=mix(c,vec3(.012),black);c=mix(c,vec3(.62),plate);
#if LEVEL==0
   c=mix(c,vec3(.02,.05,.3),plate*slab(vL.x,-.3,-.225,fw.x));c*=1.-plate*.85*slab(h,.625,.685,fw.y)*band(vL.x*13.,.55,fw.x*13.)*step(-.2,vL.x);
   seam=max(slab(q.x,.665,.672+line,line)*slab(h,.44,2.,fw.y),slab(h,.43,.437+line,line)*step(q.x,.67))*step(q.z,-1.86);
#endif
   float tube=slab(h,.835,.86,fw.y)+slab(q.x,.86,.885,fw.x)*slab(h,.75,.86,fw.y);
   c=mix(c,vec3(.17,.006,.005),lamp);em=vec3(1.,.022,.012)*lamp*(.03+on*(.06*dusk+min(tube,1.)*(.12+.9*dusk)+((is&2)>0?1.1:0.)));rough=mix(rough,.08,lamp);
   if((is&4)>0)em=mix(em,vec3(2.4,.8,.05),lamp*step(.8,q.x));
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
   c=mix(c,vec3(.2),lamp);em=vec3(1.,.95,.84)*lamp*on*(.5+2.4*dusk)+vec3(1.,.42,.03)*sign1*(.25+.5*dusk)*band(vL.x*9.,.62,fw.x*9.)*step(.3,h21(vec2(floor(vL.x*9.),3.)));
  }else{
   frame=max(slab(z,-1.,1.02,fz)*slab(y,1.5,2.5,fs.y),slab(y,0.,.5,fs.y));glass=slab(z,-1.,.95,fz)*slab(y,1.57,2.42,fs.y);
   float lamp=slab(z,.98,1.13,fz)*slab(y,.72,1.42,fs.y);c*=1.-.75*slab(z,-1.,.72,fz)*slab(y,.62,1.12,fs.y)*band(y*16.,.5,fs.y*16.);
   c=mix(c,vec3(.13,.006,.005),lamp);em=vec3(1.,.022,.012)*lamp*(.04+on*(.1+.8*dusk+((is&2)>0?1.9:0.)));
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
 vP=aPos;vC=vec4(iSize.z<0.?vec3(0.):tone(fogged(vec3(.012,.014,.02)*(uSkyCol+uSunCol*uSun.y),p)),iSize.z);gl_Position=uVP*vec4(p,1.);
}`;
const PATCH_FS=`#version 300 es
precision mediump float;
in vec2 vP;in vec4 vC;out vec4 o;
void main(){vec2 q=vP*vP;float r=length(vP);
 o=vec4(vC.rgb,vC.a<-.7?-vC.a*smoothstep(1.,.72,sqrt(length(q))):vC.a<0.?-vC.a*smoothstep(1.,.1,r):vC.a*clamp((1.-r)*3.57,0.,1.));}`; // solid out to 72 % of the way, then fading to nothing
// (less than nothing of it is the dark right under things: black, so that it darkens what lies there already, in sun or shade. Under a car it has square corners.)
