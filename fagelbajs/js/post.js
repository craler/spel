'use strict';
// Ultra, the step above Snygg, for good computers. The scene is drawn by the same code and the same shaders as Snygg, but in linear light (see tone() in
// shaders.js) into a picture of its own, with sixteen bits a colour and smoothed edges. Then a row of small passes develops it like a photograph:
// shade in corners and where things touch, beams of sun in the air, a soft glow round what is really bright, and last the film curve.
// Nothing here is made or run unless Ultra is on: see drawFrame() in gl.js, which calls post.open() before the scene and post.develop() after it.
const darkroom={ // all the numbers that decide how it looks; the lengths are metres
 corner:2.6,cornerDark:1.7,    // how far a corner reaches, and how dark it gets (1 is by the book)
 fill:1.2,                     // the light of the sky, made up for what the corners take from it on the whole
 bounce:14,bounceGlow:2.4,     // the sun that lit surfaces throw into the shade near them: how far, and how much (1 is by the book)
 touch:.75,touchDark:.85,      // short shadows towards the sun, where the shadow map is too coarse: how far, and how dark
 beamFar:150,beamThick:.0078,beamTop:22, // light in the air: how far off it is worked out, how thick the air is at street level, and how high up it is a third of that
 beamGlow:1.05,beamMean:.74,   // how bright the beams are, and the share of lit air that leaves the picture as it is
 glow:.065,glowWide:.66,       // how much of the light is spread by the lens (more at dusk, less at noon), and how much of that goes far
 key:.17,help:.35,least:.8,most:1.28,adapt:1.6, // exposure: the brightness it aims for, how much of the way it goes, how far it may go at most, and in how many seconds
 deep:.15,crisp:.45,           // contrast between things and what surrounds them, and sharpness
 rim:.2,                       // darker corners of the picture
 soft:.011,sharp:.75,stage:12, // the lens in the menu, the wardrobe, the replay and after a crash: the widest blur as a share of the height, and how far in front of and behind the bird it is sharp
 rush:.02,                     // how much the edges are drawn out in the fastest dive
};
// How each sky is printed: the colour of the shadows and of the highlights (1 is as it is), contrast and saturation.
const prints={
 'kvällssol':{low:[.985,1,1.03],high:[1.03,1,.96],bite:.6,rich:1.07},
 'middag':{low:[.99,1,1.02],high:[1.01,1,.99],bite:.6,rich:1.07},
 'morgon':{low:[.985,1,1.03],high:[1.02,1,.975],bite:.6,rich:1.07},
 'skymning':{low:[.985,.995,1.04],high:[1.04,1,.96],bite:.6,rich:1.07}};
const stillEyes=matchMedia('(prefers-reduced-motion: reduce)');
const post=(()=>{
 // (All uniforms of the passes start with uP: the LIGHT block comes along in some of them, and brings its own.)
 const QUAD=`#version 300 es
layout(location=0) in vec2 aPos;out vec2 uv;void main(){uv=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}`;
 const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;
in vec2 uv;out vec4 o;
`;
 const HEAD2=HEAD.replace('out vec4 o;','layout(location=0) out vec4 o;layout(location=1) out vec4 o1;'); // for passes that fill two pictures at once
 // From a place in the picture and its depth to metres to the right, up and ahead of the eye, and back again (the same view as viewMatrix() in gl.js).
 const VIEW=`uniform sampler2D uPDistance;uniform vec2 uPK,uPLens;
float metres(float d){return uPLens.y/(2.*d-1.-uPLens.x);}
vec3 place(vec2 at,float z){return vec3((at*2.-vec2(1.,1.14))*uPK*z,z);}
`;
 // What is stored in the big picture is squeezed between 0 and 1 (see tone() in shaders.js). This is the way back to light.
 // In alpha lies the share of the light that comes straight from the sun. Even at noon the sky gives a part of it, so what says 1 has not told us (leaves, where alpha is
 // for the edges, splats, lamps): that is left as it was drawn, or the shade meant for the sun alone would take all of its light and make black holes in every tree.
 const LOOSEN=`vec3 loosen(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.016);}
float told(float a){return 1.-smoothstep(.96,.99,a);}
`;
 // ---- First, at half size, the way every surface faces and how far off it is, and next to that how much sunlight it throws back.
 const SURFACE=HEAD2+VIEW+LOOSEN+`uniform sampler2D uPPic;
float raw(ivec2 p,ivec2 most){return texelFetch(uPDistance,clamp(p,ivec2(0),most),0).r;}
void main(){
 ivec2 size=textureSize(uPDistance,0),most=size-1,p=min(ivec2(gl_FragCoord.xy)*2,most);vec2 px=1./vec2(size),at=(vec2(p)+.5)*px;float d=raw(p,most),z=metres(d);
 if(d>=1.){o=vec4(0.,0.,-1.,3000.);o1=vec4(0.);return;}
 // Along a flat surface the raw depth is a straight line, so of the two sides the one whose line hits this pixel belongs to it.
 vec3 P=place(at,z);
 float l=raw(p-ivec2(1,0),most),r=raw(p+ivec2(1,0),most),b=raw(p-ivec2(0,1),most),t=raw(p+ivec2(0,1),most);
 vec4 off=abs(vec4(2.*l-raw(p-ivec2(2,0),most),2.*r-raw(p+ivec2(2,0),most),2.*b-raw(p-ivec2(0,2),most),2.*t-raw(p+ivec2(0,2),most))-d);
 vec3 dx=off.x<off.y?P-place(at-vec2(px.x,0.),metres(l)):place(at+vec2(px.x,0.),metres(r))-P;
 vec3 dy=off.z<off.w?P-place(at-vec2(0.,px.y),metres(b)):place(at+vec2(0.,px.y),metres(t))-P;
 vec4 c=texture(uPPic,uv);o=vec4(normalize(cross(dy,dx)),z);o1=vec4(min(loosen(c.rgb),3.)*mix(.5,c.a,told(c.a)),1.);
}`;
 // ---- Then, also at half size: how open the corner is, how much sun gets past what stands close, and how much lit air there is on the way. The fourth
 // number is the distance, so that the passes after this one never mix what lies near with what lies far off. And next to that the light that sunny surfaces
 // close by throw into the shade, as a share of what the sky gives there.
 // Every pixel looks in directions of its own, sixteen different ones in a square of four by four, and SMOOTH below mixes them.
 const AIR=HEAD2+LIGHT+VIEW+`uniform sampler2D uPSurface,uPSunny;uniform vec3 uPR,uPU,uPF,uPSunV;uniform vec4 uPCorner;uniform vec3 uPBeam;
void main(){
 ivec2 size=textureSize(uPDistance,0),half2=textureSize(uPSurface,0),most=half2-1,p=ivec2(gl_FragCoord.xy),q=p&3;
 vec2 px=1./vec2(size),hp=1./vec2(half2),at=(vec2(p)*2.+.5)*px;vec4 here=texelFetch(uPSurface,p,0);float z=here.w,open=1.,sun=1.;vec3 thrown=vec3(0.);
 float turn=(float(((q.x+q.y&3)<<2)+q.x)+.5)/16.,first=(float((q.y-q.x)&3)+.5)*.25;
 if(z<420.){
  vec3 P=place(at,z),n=here.xyz,V=-normalize(P);
  // Corners: in a few directions, how high the surroundings rise on both sides, and how much of the sky that leaves (horizon based, weighted by the angle).
  float R=min(uPCorner.x,.27*z*uPK.y),sum=0.;vec2 far=.5/(uPK*z);
  if(R*far.y*float(half2.y)>1.5)for(int i=0;i<SLICES;i++){
   float a=(float(i)+turn)*3.14159265/float(SLICES);vec3 D=vec3(cos(a),sin(a),0.);
   vec3 axis=normalize(cross(D,V)),pn=n-axis*dot(n,axis);float ln=length(pn),cn=clamp(dot(pn,V)/ln,0.,1.),g=sign(dot(D-V*dot(D,V),pn))*acos(cn),sg=sin(g);
   float low1=cos(g+1.5707963),low0=cos(g-1.5707963),h1=low1,h0=low0;
   for(int j=0;j<STEPS;j++){
    float s=(float(j)+first)/float(STEPS);vec2 w=D.xy*(R*far*s*s+hp*1.2);
    ivec2 a1=clamp(ivec2((at+w)*vec2(half2)),ivec2(0),most),a0=clamp(ivec2((at-w)*vec2(half2)),ivec2(0),most);
    vec3 e1=place((vec2(a1)*2.+.5)*px,texelFetch(uPSurface,a1,0).w)-P,e0=place((vec2(a0)*2.+.5)*px,texelFetch(uPSurface,a0,0).w)-P;float l1=length(e1)+1e-4,l0=length(e0)+1e-4;
    // What stands closer to the eye than this surface may well be thin, a person or a pole, so it counts for less with every step in between: no dark cloud round it.
    float f1=length(vec3(e1.xy,e1.z<0.?e1.z*2.6:e1.z)),f0=length(vec3(e0.xy,e0.z<0.?e0.z*2.6:e0.z));
    h1=max(h1,mix(low1,dot(e1,V)/l1,clamp(1.6-1.6*f1/R,0.,1.)));h0=max(h0,mix(low0,dot(e0,V)/l0,clamp(1.6-1.6*f0/R,0.,1.)));
   }
   float t1=2.*acos(clamp(h1,-1.,1.)),t0=-2.*acos(clamp(h0,-1.,1.));
   sum+=ln*.25*(2.*cn+(t1+t0)*sg-cos(t1-g)-cos(t0-g));
  }else sum=float(SLICES);
  open=clamp(sum/float(SLICES),0.,1.);
  // The sunny surfaces round about: how much of what this one sees they fill, and what light they throw back. The further out, the rougher the picture that is read.
  R=min(uPCorner.y,.5*z*uPK.y);
  for(int j=0;j<THROWN;j++){
   float s=(float(j)+first)/float(THROWN),a=(float(j)+turn)*2.3999632;vec2 to=at+vec2(cos(a),sin(a))*R*far*s*s;if(to!=clamp(to,0.,1.))continue;
   ivec2 e=min(ivec2(to*vec2(half2)),most);vec4 g=texelFetch(uPSurface,e,0);vec3 Q=place((vec2(e)*2.+.5)*px,g.w),v=Q-P;float l2=dot(v,v)+1e-4;v*=inversesqrt(l2);
   float f=max(dot(n,v),0.)*max(-dot(g.xyz,v),0.);
   if(f>0.)thrown+=textureLod(uPSunny,to,log2(max(s/float(THROWN)*R*far.y*float(half2.y),1.))).rgb*min(f*4.*R*R*s*s*s/float(THROWN)*g.w*g.w/(z*z*max(dot(g.xyz,-normalize(Q)),.2)*(l2+.15)),.4);
  }
  thrown=min(thrown*uPCorner.z/skyLight(uPR*n.x+uPU*n.y+uPF*n.z,.6),4.);
  // Where things touch: a short walk towards the sun, for what is too small or too close for the shadow map.
  if(dot(n,uPSunV)>0.&&z<uPCorner.w*60.){
   float len=min(uPCorner.w,.2*z);vec3 s=P+n*(.012+.0016*z),e=uPSunV*len/float(TOUCH);
   for(int i=0;i<TOUCH;i++){
    vec3 c=s+e*(float(i)+first);vec2 u=(c.xy/(c.z*uPK)+vec2(0.,.14))*.5+.5;float gap=c.z-metres(texelFetch(uPDistance,clamp(ivec2(u*vec2(size)),ivec2(0),size-1),0).r);
    if(gap>.01+.0012*z&&gap<.45+.004*z){sun=smoothstep(.55,1.,float(i)/float(TOUCH));break;}
   }
   sun=mix(sun,1.,smoothstep(uPCorner.w*35.,uPCorner.w*60.,z));
  }
 }
 // The air: from the eye to what is seen there, how much of it lies in the sun. It is thickest at street level.
 vec3 way=(uPF+uPR*(at.x*2.-1.)*uPK.x+uPU*(at.y*2.-1.14)*uPK.y)*min(z,uPBeam.x);vec3 la=(uLight*vec4(uEye,1.)).xyz*.5+.5,lw=(uLight*vec4(way,0.)).xyz*.5,fa=(uLightFar*vec4(uEye,1.)).xyz*.5+.5,fw=(uLightFar*vec4(way,0.)).xyz*.5;float lit=0.;
 for(int i=0;i<BEAM;i++){
  float k=(float(i)+turn)/float(BEAM);vec3 c=la+lw*k,q=fa+fw*k;vec2 e=abs(c.xy-.5);
  lit+=exp(-max(uEye.y+way.y*k,0.)*uPBeam.z)*(max(e.x,e.y)<.49?textureLod(uShadow,vec3(c.xy,c.z-.0009),0.):textureLod(uShadowFar,vec3(q.xy,q.z-.0009),0.));
 }
 o=vec4(open,sun,lit*length(way)*uPBeam.y/float(BEAM),z);o1=vec4(thrown,1.);
}`;
 const SMOOTH=HEAD2+`uniform sampler2D uPFrom,uPFrom1;uniform vec2 uPStep;
void main(){
 vec4 c=texture(uPFrom,uv);vec3 s=c.rgb,s1=texture(uPFrom1,uv).rgb;float all=1.,near=1./(.035*c.a+.06);
 for(int i=1;i<3;i++){float w=i==2?.5:1.;for(float side=-1.;side<2.;side+=2.){vec2 at=uv+uPStep*float(i)*side;vec4 t=texture(uPFrom,at);float k=w*max(1.-abs(t.a-c.a)*near,0.);s+=t.rgb*k;s1+=texture(uPFrom1,at).rgb*k;all+=k;}}
 o=vec4(s/all,c.a);o1=vec4(s1/all,1.);
}`;
 // ---- The glow: the light is halved in size again and again, and on the way back every size is mixed into the next.
 const HALVE=HEAD+LOOSEN+`uniform sampler2D uPFrom;uniform float uPFirst;
vec3 look(vec2 at){return texture(uPFrom,at).rgb;}
void main(){
 vec2 p=1./vec2(textureSize(uPFrom,0));
 vec3 a=look(uv+p*vec2(-1.,-1.))+look(uv+p*vec2(1.,-1.))+look(uv+p*vec2(-1.,1.))+look(uv+p*vec2(1.,1.)),b=look(uv+p*vec2(-2.,0.))+look(uv+p*vec2(2.,0.))+look(uv+p*vec2(0.,-2.))+look(uv+p*vec2(0.,2.)),
  c=look(uv+p*vec2(-2.,-2.))+look(uv+p*vec2(2.,-2.))+look(uv+p*vec2(-2.,2.))+look(uv+p*vec2(2.,2.));
 vec3 s=a*.125+look(uv)*.125+b*.0625+c*.03125;
 o=vec4(uPFirst>0.?loosen(max(s,0.)):s,1.); // (the first time the squeezed light is what is mixed, so a single glaring pixel does not flicker in the glow)
}`;
 const WIDEN=HEAD+`uniform sampler2D uPFrom,uPAdd;uniform float uPMix;
void main(){
 vec2 p=1./vec2(textureSize(uPAdd,0));vec3 s=texture(uPAdd,uv).rgb*4.;
 for(float x=-1.;x<2.;x+=1.)for(float y=-1.;y<2.;y+=1.)if(x!=0.||y!=0.)s+=texture(uPAdd,uv+p*vec2(x,y)).rgb*(x==0.||y==0.?2.:1.);
 o=vec4(mix(texture(uPFrom,uv).rgb,s/16.,uPMix),1.);
}`;
 // ---- Exposure: one single pixel that follows the brightness of the picture, slowly. It stays on the card: reading it back would stop everything.
 const METER=HEAD+`uniform sampler2D uPFrom,uPLast;uniform vec4 uPAim;uniform float uPStep;
void main(){
 float s=0.,all=0.;for(float x=.125;x<1.;x+=.25)for(float y=.125;y<1.;y+=.25){float w=1.-.6*length(vec2(x,y)-.5);s+=w*log2(dot(texture(uPFrom,vec2(x,y)).rgb,vec3(.2126,.7152,.0722))+.004);all+=w;}
 float to=clamp(-(s/all-log2(uPAim.x))*uPAim.y,log2(uPAim.z),log2(uPAim.w)),was=texelFetch(uPLast,ivec2(0),0).r;
 o=vec4(uPStep>=1.?to:mix(was,to,uPStep),0.,0.,1.);
}`;
 const LAST_VS=`#version 300 es
layout(location=0) in vec2 aPos;uniform sampler2D uPExposure;out vec2 uv;flat out float gain;
void main(){uv=aPos*.5+.5;gain=exp2(texelFetch(uPExposure,ivec2(0),0).r);gl_Position=vec4(aPos,0.,1.);}`;
 // ---- What the half pictures say, laid over the big one: darker corners, contact, and sun in the air. Gives back light, not colours for the screen.
 const LAY=HEAD+LIGHT+VIEW+LOOSEN+`uniform sampler2D uPPic,uPAir,uPThrown;uniform vec3 uPR,uPU,uPF,uPBeam;uniform vec4 uPMixes;uniform vec3 uPRush;uniform vec2 uPSharp;
vec3 laid(out float z){
 ivec2 p=ivec2(gl_FragCoord.xy);vec4 t=texelFetch(uPPic,p,0);float d=texelFetch(uPDistance,p,0).r;z=min(metres(d),3000.);
 // A little sharper than it was drawn, but never brighter or darker than the pixels next to it, so that edges get no rims.
 ivec2 last=textureSize(uPPic,0)-1;vec3 n1=texelFetch(uPPic,max(p-ivec2(1,0),ivec2(0)),0).rgb,n2=texelFetch(uPPic,min(p+ivec2(1,0),last),0).rgb,n3=texelFetch(uPPic,max(p-ivec2(0,1),ivec2(0)),0).rgb,n4=texelFetch(uPPic,min(p+ivec2(0,1),last),0).rgb;
 vec3 c=loosen(clamp(t.rgb+(t.rgb-(n1+n2+n3+n4)*.25)*uPSharp.x,min(t.rgb,min(min(n1,n2),min(n3,n4))),max(t.rgb,max(max(n1,n2),max(n3,n4)))));
 if(uPRush.z>0.){ // a fast dive: the edges of the picture are drawn out a little, away from where the bird is heading. The middle is always sharp.
  vec2 e=uv-uPRush.xy;float r=length(e*vec2(uPK.x/uPK.y,1.)),k=uPRush.z*smoothstep(.3,.8,r);
  if(k>0.)for(int i=1;i<6;i++)c+=(loosen(texture(uPPic,uv-e*k*float(i)*.2).rgb)-c)/float(i+1);
 }
 // The four pixels of half size round this one, and of them mostly those at the same distance.
 vec2 h=vec2(p)*.5;ivec2 b=ivec2(h),most=textureSize(uPAir,0)-1;vec2 f=h-vec2(b);vec4 sum=vec4(0.);vec3 thrown=vec3(0.);
 for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1);vec4 s=texelFetch(uPAir,min(b+e,most),0);
  float w=((e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y)+.02)/(.004+abs(s.a-z)/z);sum+=vec4(s.rgb,1.)*w;thrown+=texelFetch(uPThrown,min(b+e,most),0).rgb*w;}
 thrown/=sum.a;vec3 half1=sum.rgb/sum.a,ray=uPF+uPR*(uv.x*2.-1.)*uPK.x+uPU*(uv.y*2.-1.14)*uPK.y;
 float murk=0.;
 if(d<1.){
  vec3 w=ray*z;float k=min((dot(w.xz,w.xz)+.12*w.y*w.y)*uHaze.x,1.);k=1.-k*(uHaze.y+(1.-uHaze.y)*k*k*k); // what the haze has left of the thing itself
  float direct=min(t.a,1.),a=pow(half1.r,uPMixes.x);murk=1.-k;
  vec3 alb=clamp(c*1.8,0.,.8),ao=max(vec3(a),((a*(2.0404*alb-.3324)-4.7951*alb+.6417)*a+2.7552*alb+.6903)*a); // light that has bounced in a corner has taken colour from it
  c*=mix(vec3(1.),mix(ao*(1.+thrown)*uPSharp.y,vec3(1.-uPMixes.y*(1.-half1.g)),direct),k*told(t.a));
 }
 // Sun in the air. The haze in the scene knows nothing of shade, so here the lit air on the way is held against all the air there is: where more of it than usual
 // lies in the sun it glows, where less does the haze is thinner and darker. That gives beams, and no veil over everything.
 vec3 way=ray*min(z,uPBeam.x);float y0=exp(-max(uEye.y,0.)*uPBeam.z),y1=exp(-max(uEye.y+way.y,0.)*uPBeam.z),all=length(way)*uPBeam.y*(abs(way.y)<.5?y0:(y0-y1)/(way.y*uPBeam.z));
 float s=dot(normalize(ray),uSun);return max(c+uSunCol*((half1.b-uPMixes.w*all)*uPMixes.z*(.02+.4*pow(max(.5+.5*s,0.),7.))),c*(1.-.7*murk));
}
`;
 // ---- The lens, for the menu, the wardrobe, the replay and the still after a crash: what is nearer or further off than the bird turns into soft round discs.
 // First the whole picture with how wide the disc is at every pixel (in half pixels, below 0 in front of the bird), then a spiral of looks around each pixel.
 const WHOLE=LAY+`uniform vec4 uPLens2;
void main(){float z;vec3 c=min(laid(z),60.);float far=z-uPLens2.x;o=vec4(c/(1.+max(c.r,max(c.g,c.b))),clamp(sign(far)*max(abs(far)-uPLens2.z,0.)/z*uPLens2.y,-uPLens2.w,uPLens2.w));}`;
 const BLUR=HEAD+LOOSEN+`uniform sampler2D uPFrom;uniform float uPMost;
void main(){
 vec2 px=1./vec2(textureSize(uPFrom,0));vec4 c=vec4(0.);float all=0.;
 for(int i=0;i<4;i++){vec4 t=texture(uPFrom,uv+px*(vec2(i&1,i>>1)-.5));float w=abs(t.a)+.001;c+=vec4(loosen(t.rgb),t.a)*w;all+=w;} // (the sharp bird does not leak into the soft street behind it)
 c/=all;float own=c.a,n=1.,near=0.;vec3 s=c.rgb;
 float r=.7,a=0.;for(int i=0;i<72;i++){
  if(r>uPMost)break;a+=2.3999632;vec4 t=texture(uPFrom,uv+vec2(cos(a),sin(a))*r*px*2.);
  float w=t.a>own?min(abs(t.a),abs(own)*2.):abs(t.a),m=smoothstep(r-.6,r+.6,w);s+=mix(s/n,loosen(t.rgb),m);if(t.a<0.)near+=m;n+=1.;r+=.75/r;}
 o=vec4(s/n,min(near/n*2.5,1.));
}`;
 // ---- The print: glow, exposure, the colours of the hour, and tone(), the same film curve as in Snygg.
 const PRINT=`uniform sampler2D uPGlowed,uPBroad;flat in float gain;uniform vec3 uPLow,uPHigh;uniform vec4 uPPrint;uniform float uPDeep;
vec3 printed(vec3 c){
 vec3 g=texture(uPGlowed,uv).rgb;const vec3 Y=vec3(.2126,.7152,.0722);
 c=mix(c,g,uPPrint.w)*gain*clamp(pow((dot(c,Y)+.03)/(dot(texture(uPBroad,uv).rgb,Y)+.03),uPDeep),.86,1.3); // what is darker than its surroundings a little darker still, and the other way round (within limits: a pigeon against the sky must keep its colours)
 vec2 e=(uv-.5)*vec2(1.,.9);c*=1.-uPPrint.z*smoothstep(.12,.62,dot(e,e)*1.6);
 c=tone(c);
 float l=dot(c,Y),k=l<.5?pow(l*2.+1e-4,uPPrint.x*.28):mix(1.,l*(3.-2.*l),uPPrint.x);c=mix(vec3(l),c,uPPrint.y)*k*mix(uPLow,uPHigh,smoothstep(.1,.75,l)); // (contrast on the brightness only: done colour by colour it makes everything gaudy; and with a soft foot, so that the shade keeps what is in it)
 return c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+vec3(0.,.33,.67)))-.5)/255.; // a grain of noise, so that an even sky has no steps
}
`;
 const LAST=LAY+PRINT+`void main(){float z;o=vec4(printed(laid(z)),1.);}`;
 const SHOW=HEAD+LIGHT+LOOSEN+PRINT+`uniform sampler2D uPPic,uPSoft;
void main(){vec4 c=texelFetch(uPPic,ivec2(gl_FragCoord.xy),0),s=texture(uPSoft,uv);o=vec4(printed(mix(loosen(c.rgb),s.rgb,max(smoothstep(.25,1.,abs(c.a)),s.a))),1.);}`;
 let P=null,T=null,flip=0,last=0,fresh=true,scene=null,warmed=0;
 const make=(fs,defines='',vs=QUAD)=>compile(vs,fs,'#define LEVEL 0'+defines);
 function warm(){ // the programs, compiled ahead of the time they are needed
  for(;warmed<twins.length;warmed++)twins[warmed](true);
  return P||(P={surface:make(SURFACE),air:make(AIR,'\n#define SLICES 2\n#define STEPS 4\n#define THROWN 8\n#define TOUCH 8\n#define BEAM 16'),smooth:make(SMOOTH),halve:make(HALVE),widen:make(WIDEN),meter:make(METER),last:make(LAST,'',LAST_VS),whole:make(WHOLE),blur:make(BLUR),show:make(SHOW,'',LAST_VS)});
 }
 function sheet(w,h,format=gl.RGBA16F,filter=gl.LINEAR,levels=1){ // a picture to draw into and read from
  const t={w,h,tex:gl.createTexture(),fbo:gl.createFramebuffer()};gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.texStorage2D(gl.TEXTURE_2D,levels,format,w,h);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,levels>1?gl.LINEAR_MIPMAP_NEAREST:filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  if(format!==gl.DEPTH_COMPONENT24){gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0);}
  return t;
 }
 function close(){ // gives the memory back
  if(!T)return;for(const t of [...T.lens,T.pic,T.depth,T.surface,T.sunny,T.air,T.air2,T.thrown,T.thrown2,...T.down,...T.up,...T.meter]){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fbo);}
  for(const r of T.rough)gl.deleteRenderbuffer(r);gl.deleteFramebuffer(T.fbo);T=null;
 }
 function open(){ // the picture the scene is drawn into
  const w=Math.max(1,glCanvas.width),h=Math.max(1,glCanvas.height);if(T&&T.w===w&&T.h===h)return T.fbo;
  close();gl.activeTexture(gl.TEXTURE0);
  const hw=(w+1)>>1,hh=(h+1)>>1,down=[],up=[]; // (at least two steps down, also in a window squeezed to nothing)
  for(let a=hw,b=hh;down.length<2||down.length<7&&Math.min(a,b)>=3;a=Math.max(1,a>>1),b=Math.max(1,b>>1))down.push(sheet(a,b));
  for(const d of down.slice(0,-1))up.push(sheet(d.w,d.h));
  T={w,h,down,up,pic:sheet(w,h,gl.RGBA16F,gl.LINEAR),depth:sheet(w,h,gl.DEPTH_COMPONENT24,gl.NEAREST),surface:sheet(hw,hh,gl.RGBA16F,gl.NEAREST),sunny:sheet(hw,hh,gl.RGBA16F,gl.LINEAR,1+Math.floor(Math.log2(Math.max(hw,hh)))),
   air:sheet(hw,hh,gl.RGBA16F,gl.NEAREST),air2:sheet(hw,hh,gl.RGBA16F,gl.NEAREST),thrown:sheet(hw,hh,gl.RGBA16F,gl.NEAREST),thrown2:sheet(hw,hh,gl.RGBA16F,gl.NEAREST),meter:[sheet(1,1,gl.RGBA16F,gl.NEAREST),sheet(1,1,gl.RGBA16F,gl.NEAREST)],fbo:gl.createFramebuffer(),rough:[],lens:[]};
  for(const [a,b] of [[T.surface,T.sunny],[T.air,T.thrown],[T.air2,T.thrown2]]){ // filled two at a time
   gl.bindFramebuffer(gl.FRAMEBUFFER,a.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,b.tex,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,T.pic.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,T.depth.tex,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,T.fbo);
  for(const [at,format] of [[gl.COLOR_ATTACHMENT0,gl.RGBA16F],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]]){
   const r=gl.createRenderbuffer();T.rough.push(r);gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,format,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,r);}
  fresh=true;return T.fbo;
 }
 // Units 8 and up are for the pictures here: those below belong to the scene (see drawFrame in gl.js), and lightUniforms() points at them.
 const look=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t.tex);};
 function pass(prog,to){gl.useProgram(prog.p);gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.fbo:null);gl.viewport(0,0,to?to.w:glCanvas.width,to?to.h:glCanvas.height);return prog.u;}
 const run=()=>gl.drawArrays(gl.TRIANGLES,0,6);
 function viewUniforms(u){
  const {s,c,cp,sp}=camera,cr=camera.cr??1,sr=camera.sr??0,L=sky.dir,near=camera.near||.4,far=2600;
  gl.uniform2f(u.uPK,width/(2*scale),height/(2*scale));gl.uniform2f(u.uPLens,(far+near)/(far-near),-2*far*near/(far-near));
  const r0=c*cr+sp*s*sr,r1=cp*sr,r2=-s*cr+sp*c*sr,u0=sp*s*cr-c*sr,u1=cp*cr,u2=sp*c*cr+s*sr,f0=cp*s,f1=-sp,f2=cp*c;
  gl.uniform3f(u.uPR,r0,r1,r2);gl.uniform3f(u.uPU,u0,u1,u2);gl.uniform3f(u.uPF,f0,f1,f2);
  if(u.uPSunV)gl.uniform3f(u.uPSunV,r0*L[0]+r1*L[1]+r2*L[2],u0*L[0]+u1*L[1]+u2*L[2],f0*L[0]+f1*L[1]+f2*L[2]);
 }
 // How soft the picture is (the widest disc, as a share of the height), and in sharpAt how far off it is sharp. Only where the picture is a show: never in flight, and not in a pause.
 let sharpAt=0,sharp=0;
 function focus(){
  if(state==='play')return 0;
  let to=[bird.x,bird.y,bird.z],k=darkroom.soft;
  sharp=darkroom.sharp;if(previewLooks()){k*=1.5;sharp=darkroom.stage;} // (all of what is on show is sharp, also what falls out of it: only the city behind it is soft)
  else if(state==='end'&&killClip){const q=killClip,f=clamp((elapsed-q.at+.75)/.75,0,1)**2;to=[mix(bird.x,q.pos[0],f),mix(bird.y,q.pos[1]+1,f),mix(bird.z,q.pos[2],f)];} // the replay looks from the bird to the one it hits (replayShot)
  else if(crash&&(state==='crash'||state==='end'))k*=clamp(crash.age-.25,0,1);
  else if(state!=='menu')return 0;
  sharpAt=Math.max(.3,cameraPoint(to)[2]);return k;
 }
 function lay(u,rush){
  const N=darkroom;gl.uniform1i(u.uPDistance,8);gl.uniform1i(u.uPPic,9);gl.uniform1i(u.uPAir,10);gl.uniform1i(u.uPThrown,13);viewUniforms(u);
  gl.uniform3f(u.uPBeam,N.beamFar,N.beamThick,1/N.beamTop);gl.uniform2f(u.uPSharp,N.crisp,N.fill);gl.uniform4f(u.uPMixes,N.cornerDark,N.touchDark,N.beamGlow,N.beamMean);
  if(rush>0){const w=windFrom();gl.uniform3f(u.uPRush,w[0]/width,1-w[1]/height,rush);}else gl.uniform3f(u.uPRush,0,0,0);
 }
 function print(u,deep=darkroom.deep){
  const N=darkroom,g=prints[sky.name]||prints.middag;gl.uniform1i(u.uPGlowed,11);gl.uniform1i(u.uPExposure,12);look(11,T.up[0]);look(12,T.meter[flip]);gl.uniform1i(u.uPBroad,14);look(14,T.up[Math.min(3,T.up.length-1)]);
  gl.uniform1f(u.uPDeep,deep);gl.uniform4f(u.uPPrint,g.bite,g.rich,N.rim,N.glow*(.8+.6*(sky.glow||0)));gl.uniform3fv(u.uPLow,g.low);gl.uniform3fv(u.uPHigh,g.high);run();
 }
 function develop(){
  if(gl.isContextLost())return; // (the page starts afresh when the card comes back, see main.js)
  const N=darkroom,p=warm(),now=performance.now(),dt=(now-last)/1000;last=now;let u;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.fbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.pic.fbo);
  gl.blitFramebuffer(0,0,T.w,T.h,0,0,T.w,T.h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
  gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(quadVao);
  // Corners, bounced sun, contact and air at half size, smoothed across and down
  u=pass(p.surface,T.surface);viewUniforms(u);look(8,T.depth);look(9,T.pic);gl.uniform1i(u.uPDistance,8);gl.uniform1i(u.uPPic,9);run();
  look(10,T.sunny);gl.generateMipmap(gl.TEXTURE_2D);
  lightUniforms(p.air);u=pass(p.air,T.air);viewUniforms(u);look(9,T.surface);gl.uniform1i(u.uPDistance,8);gl.uniform1i(u.uPSurface,9);gl.uniform1i(u.uPSunny,10);
  gl.uniform4f(u.uPCorner,N.corner,N.bounce,N.bounceGlow,N.touch);gl.uniform3f(u.uPBeam,N.beamFar,N.beamThick,1/N.beamTop);run();
  u=pass(p.smooth,T.air2);gl.uniform1i(u.uPFrom,8);gl.uniform1i(u.uPFrom1,9);look(8,T.air);look(9,T.thrown);gl.uniform2f(u.uPStep,1/T.air.w,0);run();
  pass(p.smooth,T.air);look(8,T.air2);look(9,T.thrown2);gl.uniform2f(u.uPStep,0,1/T.air.h);run();
  // The glow
  u=pass(p.halve,T.down[0]);gl.uniform1i(u.uPFrom,8);gl.uniform1f(u.uPFirst,1);look(8,T.pic);run();gl.uniform1f(u.uPFirst,0);
  for(let i=1;i<T.down.length;i++){pass(p.halve,T.down[i]);look(8,T.down[i-1]);run();}
  u=pass(p.widen,T.up.at(-1));gl.uniform1i(u.uPFrom,8);gl.uniform1i(u.uPAdd,9);gl.uniform1f(u.uPMix,N.glowWide);
  for(let i=T.up.length-1;i>=0;i--){pass(p.widen,T.up[i]);look(8,T.down[i]);look(9,T.up[i+1]||T.down[i+1]);run();}
  // Exposure. A new scene gets the right one at once: a new sky, the replay, the wardrobe.
  const shown=previewLooks()?'looks':state==='end'&&killClip?'replay':sky;if(shown!==scene){scene=shown;fresh=true;}
  flip^=1;u=pass(p.meter,T.meter[flip]);look(8,T.down[Math.min(4,T.down.length-1)]);look(9,T.meter[flip^1]);gl.uniform1i(u.uPFrom,8);gl.uniform1i(u.uPLast,9);
  gl.uniform4f(u.uPAim,N.key,N.help,N.least,N.most);gl.uniform1f(u.uPStep,fresh?1:1-Math.exp(-Math.min(dt,.25)/N.adapt));fresh=false;run();
  // The print, straight away in flight and by way of the lens in a show
  look(8,T.depth);look(9,T.pic);look(10,T.air);look(13,T.thrown);
  const soft=focus();
  if(soft>0){
   if(!T.lens.length){gl.activeTexture(gl.TEXTURE15);T.lens=[sheet(T.w,T.h),sheet(T.air.w,T.air.h)];}
   const most=T.h*soft*.5;lightUniforms(p.whole);u=pass(p.whole,T.lens[0]);lay(u,0);gl.uniform4f(u.uPLens2,sharpAt,most,sharp,most);run();
   look(9,T.lens[0]);u=pass(p.blur,T.lens[1]);gl.uniform1i(u.uPFrom,9);gl.uniform1f(u.uPMost,most);run();
   look(10,T.lens[1]);u=pass(p.show,null);gl.uniform1i(u.uPPic,9);gl.uniform1i(u.uPSoft,10);print(u,N.deep*.4);
  }else{
   if(T.lens.length&&state==='play'){for(const t of T.lens){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fbo);}T.lens=[];}
   lightUniforms(p.last);u=pass(p.last,null);lay(u,state==='play'&&!stillEyes.matches?N.rush*bird.tuck*rushNow():0);print(u);
  }
  gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.bindVertexArray(null);
 }
 return {open,develop,close,warm,again(){fresh=true;}};
})();
