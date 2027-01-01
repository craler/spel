'use strict';
// ---- What a shower does to the light (lund/vader.js decides when it comes and how much there is of it). All shaders go through here on their way to the graphics card, and those that have to
// know of rain get a few lines more, all of them behind numbers that are 0 on a dry day: then the picture is the same as it always was.
//  uStorm  how much of the sky is full of rain clouds (below 0 on their way out), how hard the wind blows, how much rain is falling, and how far the clouds have drifted
//  uWet    how wet everything is, which the streets knew of already (shaders.js)
//  uRinse  when the rain began and ended, this shower and the one before it: how much of a stain is left follows from that
//  uHue    where in the rainbow the droppings of the rainbow are right now
const BOWGOO=.35; // what `hot` is for a drop under the rainbow: neither every day (0), cheese (.25) nor chili (true), see pal() in goo.js
{
 const P=WebGL2RenderingContext.prototype,next=P.shaderSource;
 const swaps=[
  // Wet things are darker, most of all what lies open to the sky.
  ['vec3 litBy(vec3 alb,vec3 n,vec3 wp,float spec,float shine,float open){\n','vec3 litBy(vec3 alb,vec3 n,vec3 wp,float spec,float shine,float open){\n alb*=1.-uWet*(.08+.1*max(n.y,0.));\n'],
  // The rain clouds. They come in over the side where the sun stands and leave towards the other, which is where the rainbow is: it has the dark behind it.
  [' if(d.y>.004)c=cloudy(c,d,s,0.);',` if(d.y>.004)c=cloudy(c,d,s,0.);
 if(uStorm.x!=0.&&d.y>.0){
  vec2 q=d.xz/(d.y+.13);float C=abs(uStorm.x),low=uStorm.w,from=dot(d.xz,normalize(uSun.xz))*sign(uStorm.x),a=noiseAt(q*1.3-uSun.xz*low),b=noiseAt(q*3.1-uSun.xz*low*2.3+a*1.6);
#if LEVEL<2
  float k=noiseAt(q*7.3-uSun.xz*low*4.+b*2.2);
#else
  float k=b;
#endif
  float n=.5*a+.3*b+.2*k,hide=smoothstep(0.,.42,C*2.25-(1.-n)*.85-.27*(1.-from))*smoothstep(.0,.1,d.y+.05*C),dark=smoothstep(.3,.72,.35*a+.4*b+.25*k);
  c=mix(c,mix(skyBase(d),(uSkyCol*.5+uFogCol*.34)*mix(1.16,.56,dark),.35+.65*smoothstep(.02,.3,d.y)),hide*.97);
 }`],
  // Trees bend with the wind, and sway around that.
  ['vec2 lean=sin(uTime*vec2(1.1,.83)+iPos.xz*.3)*.026;','vec2 lean=sin(uTime*vec2(1.1,.83)+iPos.xz*.3)*.026;if(uStorm.y>0.)lean-=uStorm.y*normalize(uSun.xz)*(.1+.05*sin(uTime*2.7+iPos.x*.21)+.03*sin(uTime*4.9+iPos.z*.37));'],
  ['float a=.06*sin(uTime*1.9+aAux.x*60.);','float a=.06*sin(uTime*1.9+aAux.x*60.)+uStorm.y*.13*sin(uTime*6.1+aAux.x*60.);'],
  // Roofs shine.
  ['litBy(vC.rgb,n,vW,0.,60.,n.y<0.?open*.4:open);}\n','litBy(vC.rgb,n,vW,0.,60.,n.y<0.?open*.4:open);if(uWet>0.&&n.y>.3){float e=1.-max(dot(n,v),0.);c+=uWet*(.05+.55*e*e*e)*skyBase(reflect(-v,n));}}\n'],
  // ---- The ground: rings in the puddles, and on everything that is wet.
  [' vec3 up=vec3(0.,1.,0.),v=normalize(uEye-vW);float open=skyShare(vW,up);\n',` vec3 up=vec3(0.,1.,0.),v=normalize(uEye-vW);float open=skyShare(vW,up);vec3 rings=vec3(0.);
#if LEVEL==0
 if(uStorm.z>.01&&px<.07){for(float i=0.;i<2.;i++){vec2 q=p*(i<1.?1.7:2.9)+i*7.3,f=floor(q);float h=h21(f+i*31.),t=uTime*(1.1+.5*h)+h*9.,go=fract(t),on=step(h21(f+floor(t)*vec2(3.,7.)),uStorm.z*.75);
  q-=f+.5+.5*(vec2(h21(f+floor(t)+3.),h21(f-floor(t)+5.))-.5);float r=length(q),e=(r-.5*go)*16.,w=exp(-e*e)*(1.-go)*on*smoothstep(.5,.42,r);rings+=vec3(q/max(r,.02)*w*sin(e*2.2+1.2),w);}rings*=1.-smoothstep(.03,.07,px);}
#endif
`],
  ['vec3 n=normalize(vec3(tilt.x,1.,tilt.y));\n c=litBy(c,n,vW,gloss','vec3 n=normalize(vec3(tilt.x,1.,tilt.y)+vec3(rings.x,0.,rings.y)*.25*hard);\n c=litBy(c,n,vW,gloss'],
  ['+gloss*low*.4*open*skyBase(reflect(-v,n));','+gloss*low*.4*open*skyBase(reflect(-v,n));if(uWet>0.)c+=uWet*damp*(.05+.1*flat1+.5*flat1*flat1*flat1+.12*rings.z)*(1.-pool)*(.35+.65*open)*skyBase(reflect(-v,normalize(n+vec3(d.r-.5,0.,d.b-.5)*.12)));'],
  ['normalize(vec3(.02*(d.b-.5),1.,.02*(g.r-.5)))','normalize(vec3(.02*(d.b-.5)+.5*rings.x,1.,.02*(g.r-.5)+.5*rings.y))'],
  // ---- Stains: the rain eats them from the rim, and on a wall they run further first.
  ['uniform mat4 uVP;uniform float uNow;out vec3 vW;out vec2 vP,vU;','uniform mat4 uVP;uniform float uNow;uniform vec4 uRinse;flat out float vRinse;out vec3 vW;out vec2 vP,vU;'],
  ['bool wall=iHow.z<90.;float age=max(uNow-iSize.z,0.),','vRinse=clamp((max(min(uNow,uRinse.y)-max(iSize.z,uRinse.x),0.)+max(uRinse.w-max(iSize.z,uRinse.z),0.))/34.,0.,1.);bool wall=iHow.z<90.;float age=max(uNow-iSize.z,0.),'],
  ['run=iHow.w*(1.-exp(-age*.55));','run=iHow.w*(1.-exp(-age*.55))*(1.+.8*vRinse);'],
  ['flat in vec3 vX,vY,vN,vCol;flat in vec4 vTile;out vec4 o;uniform sampler2D uSplat;','flat in vec3 vX,vY,vN,vCol;flat in vec4 vTile;flat in float vRinse;out vec4 o;uniform sampler2D uSplat;'],
  [' vec2 p=vP/vTile.z;float dry=vTile.w,seed=vHow.x*61.;',' if(vRinse>.99){o=vec4(0.);return;}vec2 p=vP/vTile.z;float dry=vTile.w*(1.-vRinse),seed=vHow.x*61.;'],
  ['float edge=clamp(min(min(in4.x,in4.y),min(in4.z,in4.w)),0.,1.),a=clamp(e/fw+.5,0.,1.);','float left=1.-vRinse;if(vRinse>0.)e-=vRinse*(.015+.12*seep*vRinse);float edge=clamp(min(min(in4.x,in4.y),min(in4.z,in4.w)),0.,1.)*min(1.,left*2.2),a=clamp(e/fw+.5,0.,1.)*mix(1.,left,vRinse);'],
  // ---- The colours of the rainbow in what comes out of the pigeon.
  ['vec3 pal(float k,float hot){',`uniform float uHue;
vec3 iris(float h){vec3 q=clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);return q*q*(3.-2.*q)*vec3(.95,.8,1.)+vec3(.03,.02,.05);}
vec3 pal(float k,float hot){if(hot>.3&&hot<.5)return iris(k*.071+uHue);`],
  ['vec3 ringed(vec3 c,float k,float e,float hot){','vec3 ringed(vec3 c,float k,float e,float hot){if(hot>.3&&hot<.5)return iris(k*.071+uHue-max(e,0.)*9.);'],
  ['vec3 goo(vec3 c,float dark,vec3 n,vec3 wp,vec3 v,float dry,float thin,float hot,float open){\n','vec3 goo(vec3 c,float dark,vec3 n,vec3 wp,vec3 v,float dry,float thin,float hot,float open){\n bool bow=hot>.3&&hot<.5;vec3 own=c;if(bow){dark*=.3;dry=0.;}\n'],
  [' return o+c*uGoo.w*(1.-.8*dark);',' if(bow)o+=own*(.3+.5*pow(1.-abs(dot(n,v)),2.));\n return o+c*uGoo.w*(1.-.8*dark);'],
  ['hot=vHit.w>=8192.?.25:step(4096.,vHit.w);','hot=vHit.w>=16384.?.35:vHit.w>=8192.?.25:step(4096.,vHit.w);'],
 ];
 const told=new Set();
 P.shaderSource=function(s,src){
  if(src.includes('uniform float uTime,uTexel,uWet;')){src=src.replace('uniform float uTime,uTexel,uWet;','uniform float uTime,uTexel,uWet;uniform vec4 uStorm;');}
  swaps.forEach(([a,b],i)=>{if(src.includes(a)){told.add(i);src=src.replace(a,()=>b);}});
  next.call(this,s,src);};
 // (for the tests: which of the lines above never found their place)
 P.shaderSource.missed=()=>swaps.filter((_,i)=>!told.has(i)).map(([a])=>a.slice(0,70));
}
