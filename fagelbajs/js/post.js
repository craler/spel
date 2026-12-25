'use strict';
// Ultra, the step above Snygg, for good computers. The scene is drawn by the same code and the same shaders as Snygg, but in linear light (see tone() in
// shaders.js) into a picture of its own, with sixteen bits a colour and smoothed edges. Then a row of small passes develops it like a photograph:
// shade in corners and where things touch, beams of sun in the air, a soft glow round what is really bright, and last the film curve.
// Nothing here is made or run unless Ultra is on: see drawFrame() in gl.js, which calls post.open() before the scene and post.develop() after it.
const darkroom={ // all the numbers that decide how it looks; the lengths are metres
 corner:1.5,cornerDark:1.15,   // how far a corner reaches, and how dark it gets (1 is by the book)
 touch:.75,touchDark:.85,      // short shadows towards the sun, where the shadow map is too coarse: how far, and how dark
 beamFar:150,beamThick:.0052,beamTop:34, // light in the air: how far off it is worked out, how thick the air is at street level, and how high up it is a third of that
 beamGlow:.8,
 glow:.055,glowWide:.68,       // how much of the light is spread by the lens, and how much of that goes far
 key:.17,help:.35,least:.8,most:1.28,adapt:1.6, // exposure: the brightness it aims for, how much of the way it goes, how far it may go at most, and in how many seconds
 rim:.2,                       // darker corners of the picture
 soft:.011,sharp:.75,          // the lens in the menu, the wardrobe, the replay and after a crash: the widest blur as a share of the height, and how far in front of and behind the bird it is sharp
 rush:.03,                     // how much the edges are drawn out in the fastest dive
};
// How each sky is printed: the colour of the shadows and of the highlights (1 is as it is), contrast and saturation.
const prints={
 'kvällssol':{low:[.95,1,1.08],high:[1.04,1,.95],bite:1.06,rich:1.06},
 'middag':{low:[.97,1,1.05],high:[1.015,1,.985],bite:1.07,rich:1.06},
 'morgon':{low:[.96,1,1.06],high:[1.03,1,.97],bite:1.06,rich:1.05},
 'skymning':{low:[.97,.98,1.09],high:[1.05,.99,.95],bite:1.06,rich:1.05}};
const stillEyes=matchMedia('(prefers-reduced-motion: reduce)');
const post=(()=>{
 const QUAD=`#version 300 es
layout(location=0) in vec2 aPos;out vec2 uv;void main(){uv=aPos*.5+.5;gl_Position=vec4(aPos,0.,1.);}`;
 const HEAD=`#version 300 es
precision highp float;precision highp sampler2D;
in vec2 uv;out vec4 o;
`;
 // From a place in the picture and its depth to metres to the right, up and ahead of the eye, and back again (the same view as viewMatrix() in gl.js).
 const VIEW=`uniform sampler2D uDepth;uniform vec2 uK,uLens;
float metres(float d){return uLens.y/(2.*d-1.-uLens.x);}
vec3 place(vec2 at,float z){return vec3((at*2.-vec2(1.,1.14))*uK*z,z);}
`;
 // What is stored in the big picture is squeezed between 0 and 1 (see tone() in shaders.js). This is the way back to light.
 const LOOSEN=`vec3 loosen(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.016);}
`;
 // ---- One picture at half size with three numbers a pixel: how open the corner is, how much sun gets past what stands close, and how much lit air there is on
 // the way. The fourth is the distance, so that the passes after this one never mix what lies near with what lies far off.
 // Every pixel looks in directions of its own, sixteen different ones in a square of four by four, and SMOOTH below mixes them.
 const AIR=HEAD+LIGHT+VIEW+`uniform vec3 uR,uU,uF,uSunV;uniform vec4 uCorner;uniform vec3 uBeam;
float raw(ivec2 p,ivec2 most){return texelFetch(uDepth,clamp(p,ivec2(0),most),0).r;}
void main(){
 ivec2 size=textureSize(uDepth,0),most=size-1,p=min(ivec2(gl_FragCoord.xy)*2,most),q=ivec2(gl_FragCoord.xy)&3;
 vec2 px=1./vec2(size),at=(vec2(p)+.5)*px;float d=raw(p,most),z=metres(d),open=1.,sun=1.;
 float turn=(float(((q.x+q.y&3)<<2)+q.x)+.5)/16.,first=(float((q.y-q.x)&3)+.5)*.25;
 if(d<1.&&z<420.){
  // The way the surface faces. Along a flat surface the raw depth is a straight line, so of the two sides the one whose line hits this pixel belongs to it.
  vec3 P=place(at,z);
  float l=raw(p-ivec2(1,0),most),r=raw(p+ivec2(1,0),most),b=raw(p-ivec2(0,1),most),t=raw(p+ivec2(0,1),most);
  vec4 off=abs(vec4(2.*l-raw(p-ivec2(2,0),most),2.*r-raw(p+ivec2(2,0),most),2.*b-raw(p-ivec2(0,2),most),2.*t-raw(p+ivec2(0,2),most))-d);
  vec3 dx=off.x<off.y?P-place(at-vec2(px.x,0.),metres(l)):place(at+vec2(px.x,0.),metres(r))-P;
  vec3 dy=off.z<off.w?P-place(at-vec2(0.,px.y),metres(b)):place(at+vec2(0.,px.y),metres(t))-P;
  vec3 n=normalize(cross(dy,dx)),V=-normalize(P);
  // Corners: in a few directions, how high the surroundings rise on both sides, and how much of the sky that leaves (horizon based, weighted by the angle).
  float R=min(uCorner.x,.27*z*uK.y),sum=0.;
  if(R/(z*uK.y)*float(size.y)>3.)for(int i=0;i<SLICES;i++){
   float a=(float(i)+turn)*3.14159265/float(SLICES);vec3 D=vec3(cos(a),sin(a),0.);vec2 w=D.xy/uK*.5*R/z;
   vec3 axis=normalize(cross(D,V)),pn=n-axis*dot(n,axis);float ln=length(pn),cn=clamp(dot(pn,V)/ln,0.,1.),g=sign(dot(D-V*dot(D,V),pn))*acos(cn),sg=sin(g);
   float low1=cos(g+1.5707963),low0=cos(g-1.5707963),h1=low1,h0=low0;
   for(int j=0;j<STEPS;j++){
    float s=(float(j)+first)/float(STEPS);vec2 o1=w*s*s+D.xy*px*1.6;
    ivec2 a1=ivec2((at+o1)*vec2(size)),a0=ivec2((at-o1)*vec2(size));
    vec3 e1=place((vec2(a1)+.5)*px,metres(raw(a1,most)))-P,e0=place((vec2(a0)+.5)*px,metres(raw(a0,most)))-P;float l1=length(e1),l0=length(e0);
    h1=max(h1,mix(low1,dot(e1,V)/l1,clamp(2.5-2.5*l1/R,0.,1.)));h0=max(h0,mix(low0,dot(e0,V)/l0,clamp(2.5-2.5*l0/R,0.,1.)));
   }
   float t1=2.*acos(clamp(h1,-1.,1.)),t0=-2.*acos(clamp(h0,-1.,1.));
   sum+=ln*.25*(2.*cn+(t1+t0)*sg-cos(t1-g)-cos(t0-g));
  }else sum=float(SLICES);
  open=clamp(sum/float(SLICES),0.,1.);
  // Where things touch: a short walk towards the sun, for what is too small or too close for the shadow map.
  if(dot(n,uSunV)>0.&&z<uCorner.w*60.){
   float len=min(uCorner.w,.2*z);vec3 s=P+n*(.012+.0016*z),e=uSunV*len/float(TOUCH);
   for(int i=0;i<TOUCH;i++){
    vec3 c=s+e*(float(i)+first);vec2 u=(c.xy/(c.z*uK)+vec2(0.,.14))*.5+.5;float gap=c.z-metres(raw(ivec2(u*vec2(size)),most));
    if(gap>.01+.0012*z&&gap<.45+.004*z){sun=smoothstep(.55,1.,float(i)/float(TOUCH));break;}
   }
   sun=mix(sun,1.,smoothstep(uCorner.w*35.,uCorner.w*60.,z));
  }
 }
 // The air: from the eye to what is seen there, how much of it lies in the sun. It is thickest at street level.
 vec3 way=(uF+uR*(at.x*2.-1.)*uK.x+uU*(at.y*2.-1.14)*uK.y)*min(z,uBeam.x);vec3 la=(uLight*vec4(uEye,1.)).xyz*.5+.5,lw=(uLight*vec4(way,0.)).xyz*.5;float lit=0.;
 for(int i=0;i<BEAM;i++){
  float k=(float(i)+turn)/float(BEAM);vec3 c=la+lw*k;vec2 e=abs(c.xy-.5);
  lit+=exp(-max(uEye.y+way.y*k,0.)*uBeam.z)*(max(e.x,e.y)<.495?texture(uShadow,vec3(c.xy,c.z-.0009)):1.);
 }
 o=vec4(open,sun,lit*length(way)*uBeam.y/float(BEAM),min(z,3000.));
}`;
 const SMOOTH=HEAD+`uniform sampler2D uFrom;uniform vec2 uStep;
void main(){
 vec4 c=texture(uFrom,uv);vec3 s=c.rgb;float all=1.,near=1./(.035*c.a+.06);
 for(int i=1;i<3;i++){float w=i==2?.5:1.;for(float side=-1.;side<2.;side+=2.){vec4 t=texture(uFrom,uv+uStep*float(i)*side);float k=w*max(1.-abs(t.a-c.a)*near,0.);s+=t.rgb*k;all+=k;}}
 o=vec4(s/all,c.a);
}`;
 // ---- The glow: the light is halved in size again and again, and on the way back every size is mixed into the next.
 const HALVE=HEAD+LOOSEN+`uniform sampler2D uFrom;uniform float uFirst;
vec3 look(vec2 at){return texture(uFrom,at).rgb;}
void main(){
 vec2 p=1./vec2(textureSize(uFrom,0));
 vec3 a=look(uv+p*vec2(-1.,-1.))+look(uv+p*vec2(1.,-1.))+look(uv+p*vec2(-1.,1.))+look(uv+p*vec2(1.,1.)),b=look(uv+p*vec2(-2.,0.))+look(uv+p*vec2(2.,0.))+look(uv+p*vec2(0.,-2.))+look(uv+p*vec2(0.,2.)),
  c=look(uv+p*vec2(-2.,-2.))+look(uv+p*vec2(2.,-2.))+look(uv+p*vec2(-2.,2.))+look(uv+p*vec2(2.,2.));
 vec3 s=a*.125+look(uv)*.125+b*.0625+c*.03125;
 o=vec4(uFirst>0.?loosen(max(s,0.)):s,1.); // (the first time the squeezed light is what is mixed, so a single glaring pixel does not flicker in the glow)
}`;
 const WIDEN=HEAD+`uniform sampler2D uFrom,uAdd;uniform float uMix;
void main(){
 vec2 p=1./vec2(textureSize(uAdd,0));vec3 s=texture(uAdd,uv).rgb*4.;
 for(float x=-1.;x<2.;x+=1.)for(float y=-1.;y<2.;y+=1.)if(x!=0.||y!=0.)s+=texture(uAdd,uv+p*vec2(x,y)).rgb*(x==0.||y==0.?2.:1.);
 o=vec4(mix(texture(uFrom,uv).rgb,s/16.,uMix),1.);
}`;
 // ---- Exposure: one single pixel that follows the brightness of the picture, slowly. It stays on the card: reading it back would stop everything.
 const METER=HEAD+`uniform sampler2D uFrom,uLast;uniform vec4 uAim;uniform float uStep;
void main(){
 float s=0.,all=0.;for(float x=.125;x<1.;x+=.25)for(float y=.125;y<1.;y+=.25){float w=1.-.6*length(vec2(x,y)-.5);s+=w*log2(dot(texture(uFrom,vec2(x,y)).rgb,vec3(.2126,.7152,.0722))+.004);all+=w;}
 float to=clamp(-(s/all-log2(uAim.x))*uAim.y,log2(uAim.z),log2(uAim.w)),was=texelFetch(uLast,ivec2(0),0).r;
 o=vec4(uStep>=1.?to:mix(was,to,uStep),0.,0.,1.);
}`;
 const LAST_VS=`#version 300 es
layout(location=0) in vec2 aPos;uniform sampler2D uExposure;out vec2 uv;flat out float gain;
void main(){uv=aPos*.5+.5;gain=exp2(texelFetch(uExposure,ivec2(0),0).r);gl_Position=vec4(aPos,0.,1.);}`;
 // ---- What the half pictures say, laid over the big one: darker corners, contact, and sun in the air. Gives back light, not colours for the screen.
 const LAY=HEAD+LIGHT+VIEW+LOOSEN+`uniform sampler2D uPic,uAir;uniform vec3 uR,uU,uF,uBeam;uniform vec4 uMixes;uniform vec3 uRush;
vec3 laid(out float z){
 ivec2 p=ivec2(gl_FragCoord.xy);vec4 t=texelFetch(uPic,p,0);float d=texelFetch(uDepth,p,0).r;z=min(metres(d),3000.);vec3 c=loosen(t.rgb);
 if(uRush.z>0.){ // a fast dive: the edges of the picture are drawn out a little, away from where the bird is heading. The middle is always sharp.
  vec2 e=uv-uRush.xy;float r=length(e*vec2(uK.x/uK.y,1.)),k=uRush.z*smoothstep(.3,.8,r);
  if(k>0.)for(int i=1;i<6;i++)c+=(loosen(texture(uPic,uv-e*k*float(i)*.2).rgb)-c)/float(i+1);
 }
 // The four pixels of half size round this one, and of them mostly those at the same distance.
 vec2 h=vec2(p)*.5;ivec2 b=ivec2(h),most=textureSize(uAir,0)-1;vec2 f=h-vec2(b);vec4 sum=vec4(0.);
 for(int i=0;i<4;i++){ivec2 e=ivec2(i&1,i>>1);vec4 s=texelFetch(uAir,min(b+e,most),0);
  float w=((e.x==1?f.x:1.-f.x)*(e.y==1?f.y:1.-f.y)+.02)/(.004+abs(s.a-z)/z);sum+=vec4(s.rgb,1.)*w;}
 vec3 half1=sum.rgb/sum.a,ray=uF+uR*(uv.x*2.-1.)*uK.x+uU*(uv.y*2.-1.14)*uK.y;
 if(d<1.){
  vec3 w=ray*z;float k=min((dot(w.xz,w.xz)+.12*w.y*w.y)*uHaze.x,1.);k=1.-k*(uHaze.y+(1.-uHaze.y)*k*k*k); // what the haze has left of the thing itself
  float direct=min(t.a,1.),a=pow(half1.r,uMixes.x);
  vec3 alb=clamp(c*1.8,0.,.8),ao=max(vec3(a),((a*(2.0404*alb-.3324)-4.7951*alb+.6417)*a+2.7552*alb+.6903)*a); // light that has bounced in a corner has taken colour from it
  c*=mix(vec3(1.),mix(ao,vec3(1.-uMixes.y*(1.-half1.g)),direct),k);
 }
 // Sun in the air. All the air there is on the way is worked out here, and what is more than a third of it lit shows: the shade between the beams stays clear.
 vec3 way=ray*min(z,uBeam.x);float y0=exp(-max(uEye.y,0.)*uBeam.z),y1=exp(-max(uEye.y+way.y,0.)*uBeam.z),all=length(way)*uBeam.y*(abs(way.y)<.5?y0:(y0-y1)/(way.y*uBeam.z));
 float s=dot(normalize(ray),uSun);return c+uSunCol*(max(half1.b-.35*all,0.)*uMixes.z*(.02+.36*pow(max(.5+.5*s,0.),6.)));
}
`;
 // ---- The lens, for the menu, the wardrobe, the replay and the still after a crash: what is nearer or further off than the bird turns into soft round discs.
 // First the whole picture with how wide the disc is at every pixel (in half pixels, below 0 in front of the bird), then a spiral of looks around each pixel.
 const WHOLE=LAY+`uniform vec4 uLens2;
void main(){float z;vec3 c=min(laid(z),60.);float far=z-uLens2.x;o=vec4(c/(1.+max(c.r,max(c.g,c.b))),clamp(sign(far)*max(abs(far)-uLens2.z,0.)/z*uLens2.y,-uLens2.w,uLens2.w));}`;
 const BLUR=HEAD+LOOSEN+`uniform sampler2D uFrom;uniform float uMost;
void main(){
 vec2 px=1./vec2(textureSize(uFrom,0));vec4 c=vec4(0.);float all=0.;
 for(int i=0;i<4;i++){vec4 t=texture(uFrom,uv+px*(vec2(i&1,i>>1)-.5));float w=abs(t.a)+.001;c+=vec4(loosen(t.rgb),t.a)*w;all+=w;} // (the sharp bird does not leak into the soft street behind it)
 c/=all;float own=c.a,n=1.,near=0.;vec3 s=c.rgb;
 float r=.7,a=0.;for(int i=0;i<72;i++){
  if(r>uMost)break;a+=2.3999632;vec4 t=texture(uFrom,uv+vec2(cos(a),sin(a))*r*px*2.);
  float w=t.a>own?min(abs(t.a),abs(own)*2.):abs(t.a),m=smoothstep(r-.6,r+.6,w);s+=mix(s/n,loosen(t.rgb),m);if(t.a<0.)near+=m;n+=1.;r+=.75/r;}
 o=vec4(s/n,min(near/n*2.5,1.));
}`;
 // ---- The print: glow, exposure, the colours of the hour, and tone(), the same film curve as in Snygg.
 const PRINT=`uniform sampler2D uGlowed;flat in float gain;uniform vec3 uLow,uHigh;uniform vec4 uPrint;
vec3 printed(vec3 c){
 c=mix(c,texture(uGlowed,uv).rgb,uPrint.w)*gain;
 vec2 e=(uv-.5)*vec2(1.,.9);c*=1.-uPrint.z*smoothstep(.12,.62,dot(e,e)*1.6);
 c=tone(c);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uPrint.y);c*=mix(uLow,uHigh,smoothstep(.12,.75,l));
 c=mix(c,c*c*(3.-2.*c),uPrint.x);
 return c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+vec3(0.,.33,.67)))-.5)/255.; // a grain of noise, so that an even sky has no steps
}
`;
 const LAST=LAY+PRINT+`void main(){float z;o=vec4(printed(laid(z)),1.);}`;
 const SHOW=HEAD+LIGHT+LOOSEN+PRINT+`uniform sampler2D uPic,uSoft;
void main(){vec4 c=texelFetch(uPic,ivec2(gl_FragCoord.xy),0),s=texture(uSoft,uv);o=vec4(printed(mix(loosen(c.rgb),s.rgb,max(smoothstep(.25,1.,abs(c.a)),s.a))),1.);}`;
 let P=null,T=null,flip=0,last=0,fresh=true,warmed=0;
 const make=(fs,defines='',vs=QUAD)=>compile(vs,fs,'#define LEVEL 0'+defines);
 function warm(){ // the programs, compiled ahead of the time they are needed
  for(;warmed<twins.length;warmed++)twins[warmed](true);
  return P||(P={air:make(AIR,'\n#define SLICES 2\n#define STEPS 4\n#define TOUCH 8\n#define BEAM 16'),smooth:make(SMOOTH),halve:make(HALVE),widen:make(WIDEN),meter:make(METER),last:make(LAST,'',LAST_VS),whole:make(WHOLE),blur:make(BLUR),show:make(SHOW,'',LAST_VS)});
 }
 function sheet(w,h,format=gl.RGBA16F,filter=gl.LINEAR){ // a picture to draw into and read from
  const t={w,h,tex:gl.createTexture(),fbo:gl.createFramebuffer()};gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  if(format!==gl.DEPTH_COMPONENT24){gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0);}
  return t;
 }
 function close(){ // gives the memory back
  if(!T)return;for(const t of [...T.lens,T.pic,T.depth,T.air,T.air2,...T.down,...T.up,...T.meter]){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fbo);}
  for(const r of T.rough)gl.deleteRenderbuffer(r);gl.deleteFramebuffer(T.fbo);T=null;
 }
 function open(){ // the picture the scene is drawn into
  const w=glCanvas.width,h=glCanvas.height;if(T&&T.w===w&&T.h===h)return T.fbo;
  close();gl.activeTexture(gl.TEXTURE0);
  const hw=(w+1)>>1,hh=(h+1)>>1,down=[],up=[];
  for(let a=hw,b=hh;down.length<7&&Math.min(a,b)>=3;a=Math.max(1,a>>1),b=Math.max(1,b>>1))down.push(sheet(a,b));
  for(const d of down.slice(0,-1))up.push(sheet(d.w,d.h));
  T={w,h,down,up,pic:sheet(w,h,gl.RGBA16F,gl.LINEAR),depth:sheet(w,h,gl.DEPTH_COMPONENT24,gl.NEAREST),air:sheet(hw,hh,gl.RGBA16F,gl.NEAREST),air2:sheet(hw,hh,gl.RGBA16F,gl.NEAREST),meter:[sheet(1,1,gl.RGBA16F,gl.NEAREST),sheet(1,1,gl.RGBA16F,gl.NEAREST)],fbo:gl.createFramebuffer(),rough:[],lens:[]};
  gl.bindFramebuffer(gl.FRAMEBUFFER,T.pic.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,T.depth.tex,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,T.fbo);
  for(const [at,format] of [[gl.COLOR_ATTACHMENT0,gl.RGBA16F],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]]){
   const r=gl.createRenderbuffer();T.rough.push(r);gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,format,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,at,gl.RENDERBUFFER,r);}
  fresh=true;return T.fbo;
 }
 const look=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t.tex);};
 function pass(prog,to){gl.useProgram(prog.p);gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.fbo:null);gl.viewport(0,0,to?to.w:glCanvas.width,to?to.h:glCanvas.height);return prog.u;}
 const run=()=>gl.drawArrays(gl.TRIANGLES,0,6);
 function viewUniforms(u){
  const {s,c,cp,sp}=camera,cr=camera.cr??1,sr=camera.sr??0,L=sky.dir,near=camera.near||.4,far=2600;
  gl.uniform2f(u.uK,width/(2*scale),height/(2*scale));gl.uniform2f(u.uLens,(far+near)/(far-near),-2*far*near/(far-near));
  const r0=c*cr+sp*s*sr,r1=cp*sr,r2=-s*cr+sp*c*sr,u0=sp*s*cr-c*sr,u1=cp*cr,u2=sp*c*cr+s*sr,f0=cp*s,f1=-sp,f2=cp*c;
  gl.uniform3f(u.uR,r0,r1,r2);gl.uniform3f(u.uU,u0,u1,u2);gl.uniform3f(u.uF,f0,f1,f2);
  if(u.uSunV)gl.uniform3f(u.uSunV,r0*L[0]+r1*L[1]+r2*L[2],u0*L[0]+u1*L[1]+u2*L[2],f0*L[0]+f1*L[1]+f2*L[2]);
 }
 // How soft the picture is (the widest disc, as a share of the height) and how far off it is sharp. Only where nobody is steering: never in flight.
 function focus(){
  if(state==='play')return [0,0];
  let to=[bird.x,bird.y,bird.z],k=darkroom.soft;
  if(state==='end'&&killClip&&!previewLooks()){const q=killClip,f=clamp((elapsed-q.at+.75)/.75,0,1)**2;to=[mix(bird.x,q.pos[0],f),mix(bird.y,q.pos[1]+1,f),mix(bird.z,q.pos[2],f)];} // the replay looks from the bird to the one it hits (replayShot)
  else if(state==='crash')k*=clamp(crash.age-.25,0,1);
  else if(previewLooks())k*=1.5;
  return [k,Math.max(.3,cameraPoint(to)[2])];
 }
 function develop(){
  const N=darkroom,p=warm(),now=performance.now(),dt=(now-last)/1000;last=now;let u;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.fbo);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.pic.fbo);
  gl.blitFramebuffer(0,0,T.w,T.h,0,0,T.w,T.h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
  gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindVertexArray(quadVao);
  // Corners, contact and air at half size, smoothed across and down
  lightUniforms(p.air);u=pass(p.air,T.air);viewUniforms(u);look(5,T.depth);gl.uniform1i(u.uDepth,5);
  gl.uniform4f(u.uCorner,N.corner,0,0,N.touch);gl.uniform3f(u.uBeam,N.beamFar,N.beamThick,1/N.beamTop);run();
  u=pass(p.smooth,T.air2);gl.uniform1i(u.uFrom,5);look(5,T.air);gl.uniform2f(u.uStep,1/T.air.w,0);run();
  pass(p.smooth,T.air);look(5,T.air2);gl.uniform2f(u.uStep,0,1/T.air.h);run();
  // The glow
  u=pass(p.halve,T.down[0]);gl.uniform1i(u.uFrom,5);gl.uniform1f(u.uFirst,1);look(5,T.pic);run();gl.uniform1f(u.uFirst,0);
  for(let i=1;i<T.down.length;i++){pass(p.halve,T.down[i]);look(5,T.down[i-1]);run();}
  u=pass(p.widen,T.up.at(-1));gl.uniform1i(u.uFrom,5);gl.uniform1i(u.uAdd,6);gl.uniform1f(u.uMix,N.glowWide);
  for(let i=T.up.length-1;i>=0;i--){pass(p.widen,T.up[i]);look(5,T.down[i]);look(6,T.up[i+1]||T.down[i+1]);run();}
  // Exposure
  flip^=1;u=pass(p.meter,T.meter[flip]);look(5,T.down[Math.min(4,T.down.length-1)]);look(6,T.meter[flip^1]);gl.uniform1i(u.uFrom,5);gl.uniform1i(u.uLast,6);
  gl.uniform4f(u.uAim,N.key,N.help,N.least,N.most);gl.uniform1f(u.uStep,fresh?1:1-Math.exp(-Math.min(dt,.25)/N.adapt));fresh=false;run();
  // The print, straight away in flight and by way of the lens in a show
  const g=prints[sky.name]||prints.middag,lay=()=>{gl.uniform1i(u.uDepth,5);gl.uniform1i(u.uPic,6);gl.uniform1i(u.uAir,7);gl.uniform3f(u.uBeam,N.beamFar,N.beamThick,1/N.beamTop);gl.uniform4f(u.uMixes,N.cornerDark,N.touchDark,N.beamGlow,0);viewUniforms(u);},
   print=()=>{gl.uniform1i(u.uGlowed,8);gl.uniform1i(u.uExposure,9);look(8,T.up[0]);look(9,T.meter[flip]);gl.uniform4f(u.uPrint,(g.bite-1)*4,g.rich,N.rim,N.glow);gl.uniform3fv(u.uLow,g.low);gl.uniform3fv(u.uHigh,g.high);run();};
  look(5,T.depth);look(6,T.pic);look(7,T.air);
  const [soft,at]=focus();
  if(soft>0){
   if(!T.lens.length){gl.activeTexture(gl.TEXTURE10);T.lens=[sheet(T.w,T.h),sheet(T.air.w,T.air.h)];}
   const most=T.h*soft*.5;lightUniforms(p.whole);u=pass(p.whole,T.lens[0]);lay();gl.uniform3f(u.uRush,0,0,0);gl.uniform4f(u.uLens2,at,most,N.sharp,most);run();
   look(6,T.lens[0]);u=pass(p.blur,T.lens[1]);gl.uniform1i(u.uFrom,6);gl.uniform1f(u.uMost,most);run();
   look(7,T.lens[1]);u=pass(p.show,null);gl.uniform1i(u.uPic,6);gl.uniform1i(u.uSoft,7);print();
  }else{
   if(T.lens.length&&state==='play'){for(const t of T.lens){gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fbo);}T.lens=[];}
   lightUniforms(p.last);u=pass(p.last,null);lay();const w=windFrom();gl.uniform3f(u.uRush,w[0]/width,1-w[1]/height,state==='play'&&!stillEyes.matches?N.rush*bird.tuck*rushNow():0);print();
  }
  gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.bindVertexArray(null);
 }
 return {open,develop,close,warm,again(){fresh=true;}};
})();
