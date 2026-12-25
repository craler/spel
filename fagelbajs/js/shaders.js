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
 if(part<0.){ // the edges of a house (houseMesh() in houses.js): iAnim.y is how high the wall round the roof is, iAnim.w how far the cornice sticks out
  p.xz+=(1.-2.*aPos.xz)*(part>-2.5?.3:part>-4.5?-iAnim.w:0.);p.y+=part<-3.5?-.35:part<-1.5&&part>-2.5?0.:iAnim.y;
 }
 vL=p;
 if(part>.5){ // limbs swing around their own pivot height
  float a=((part<1.5||part>3.5)?1.:-1.)*sin(iAnim.x)*iAnim.y;
  if(part>2.5)a=a*.8-2.7*iAnim.w;
  p.y-=aAux.y;p=rotX(p,a);n=rotX(n,a);p.y+=aAux.y;
 }
 if(iAnim.z!=0.){p=rotX(p,iAnim.z);n=rotX(n,iAnim.z);}
 float s=sin(iPos.w),c=cos(iPos.w);
 vW=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iPos.xyz;
 vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
 vS=iScale;vSeed=iAnim.x;vA=part<.5&&aAux.y>0.?aAux.y:1.; // see-through amount, only used by the veil batch
 vC=vec4(aCol.a>.5?iCol.rgb*aCol.rgb:aCol.rgb,iCol.a);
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
  vec3 across=sx?vec3(0.,0.,1.):vec3(1.,0.,0.);
  if(tiles){ // pantiles: rows that throw a little shade on the next, with round backs, some newer than others, and lichen
   vec2 t=vec2(a/.23,up/.36),f=vec2(fa/.23,fu/.36);float fine=1.-smoothstep(.15,.6,max(f.x,f.y));
   c*=1.+fine*.5*(h21(floor(t)+house)-.5);c*=1.-(.25+.35*fine)*band(t.y,.17,f.y);c*=.72+.56*run;
   c=mix(c,vec3(.13,.125,.09),.5*smoothstep(.56,.8,vnoise(p*.9+house)));c*=1.-.35*cap*(1.-smoothstep(.0,.1,w));
   n=normalize(n+across*(fract(t.x)-.5)*1.1*fine);
  }else{ // sheets with standing seams, each lying a hair differently, and the rain's tracks down them
   float q=a/.58,fq=fa/.58,r=h21(vec2(floor(q),house+(sx?5.:0.)+step(0.,sx?mid.x:mid.y)*9.)),fine=1.-smoothstep(.2,.7,fq),seam=band(q,.075,fq),low=band(q-.075,.08,fq);
   c*=1.+fine*.14*(r-.5);c*=.8+.4*run;c=mix(c,c*1.5+.006,seam);c*=1.-.45*low;c*=1.-.35*band(up/2.4+r,.016,fu/2.4)*fine;c=mix(c,c*1.35,cap);
   if(kind>3.5)c=mix(c,vec3(.075,.06,.042),.55*smoothstep(.55,.85,vnoise(vec2(a*2.,up*.22)+house+7.)));
   n=normalize(n+across*(r-.5)*.07*fine);rough=kind>3.5?.62:.42;metal=kind<2.5?0.:kind<3.5?.55:.15;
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
// The walls. p is metres in one cell (a window and the wall round it), lo and hi where the opening is; px how much of the wall this pixel covers.
vec3 facade(vec3 base,inout vec3 n,vec3 v,float far,vec3 dl,out float spec,out vec3 em){
 spec=0.;em=vec3(0.);
 float code=floor(vSeed),s=vSeed-code,kind=mod(code,16.),cap=floor(code*.0625);bool sideX=abs(n.x)>.5,hung=cap>14.5;
 float u=sideX?vL.z:vL.x,w=sideX?vS.z:vS.x,y=vL.y,top=vS.y-y;vec2 px=vec2(sideX?dl.z:dl.x,dl.y);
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
 if(m>.5&&m<1.5){o=vec4(tone(fogged(n.y>.4?roof(alb,n,v,far,dl):wall(alb,n,v,far,dl,open),vW)),vA);return;} // a house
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
