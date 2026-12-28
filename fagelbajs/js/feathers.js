'use strict';
// Loose feathers as the card draws them: all of them in one call, each a narrow strip that is bent and turned by the vertex shader and cut out by the
// pixel shader. Where they are and how they fall: plume in blow.js. Costs nothing while there are none.
const FEATHER_VS=`#version 300 es
layout(location=0) in vec2 aPos;layout(location=4) in vec4 iAt;layout(location=5) in vec4 iTurn;layout(location=6) in vec4 iLook;
uniform mat4 uVP;out vec2 vP;out vec4 vC;flat out vec4 vK;
${LIGHT}
void main(){ // iAt: where, how long · iTurn: roll, pitch, heading, kind · iLook: how dark, how see-through, curl, seed
 vec3 e=uEye-iAt.xyz,p,n;float far=length(e),L=iAt.w,kind=iTurn.w;e/=max(far,.01);
 if(kind<.5){ // down has no front and no back: it is always seen from the front
  vec3 r=normalize(cross(vec3(0.,1.,.001),e)),u=cross(e,r);float s=sin(iTurn.x),c=cos(iTurn.x);vec2 q=vec2(aPos.x,aPos.y*2.-1.)*L*.62;
  p=r*(q.x*c-q.y*s)+u*(q.x*s+q.y*c);n=normalize(e+uSun);
 }else{
  float y=aPos.y,b=iLook.z*.5-.12,sr=sin(iTurn.x),cr=cos(iTurn.x),sp=sin(iTurn.y),cp=cos(iTurn.y),sy=sin(iTurn.z),cy=cos(iTurn.z);
  vec3 q=vec3(aPos.x*(kind<1.5?.3:.17),b*y*y,y-.5)*L;n=normalize(vec3(aPos.x*.35,1.,-2.*b*y));
  #define TURN(v) v=vec3(v.x*cr-v.y*sr,v.x*sr+v.y*cr,v.z);v=vec3(v.x,v.y*cp-v.z*sp,v.y*sp+v.z*cp);v=vec3(v.x*cy+v.z*sy,v.y,v.z*cy-v.x*sy)
  TURN(q);TURN(n);p=q;
 }
 p+=iAt.xyz;float sh=shadow(iAt.xyz,vec3(0.)),nl=dot(n,uSun);
 vC=vec4(skyLight(vec3(n.x*.3,.45,n.z*.3),.9)+uSunCol*sh*(kind<.5?.62:max(nl,0.)*.8+max(-nl,0.)*.45+.12),iLook.y*smoothstep(.42,.72,far)); // the sun shines through what is thin
 vP=aPos;vK=vec4(kind,iLook.x,iLook.w,clamp((1.75-far)*.42,0.,.5)); // close to the lens it is out of focus
 gl_Position=uVP*vec4(p,1.);
}`;
const FEATHER_FS=`#version 300 es
precision highp float;
in vec2 vP;in vec4 vC;flat in vec4 vK;out vec4 o;
${LIGHT}
void main(){
 float x=vP.x,y=vP.y,seed=vK.z,blur=vK.w,a;vec3 c=mix(vec3(.93,.94,.97),vec3(.085,.10,.14),vK.y);
 if(vK.x<.5){ // a tuft: a soft heart, crooked and uneven, that frays towards the edge
  vec2 q=vec2(x*1.2,y*2.-1.);q.x+=(seed-.5)*1.1*q.y*q.y;float r=length(q);vec2 d=q/max(r,.001);
  float n=noiseAt(d*1.4+q*1.6+seed*57.),m=noiseAt(q*8.+seed*31.),edge=.38+.62*n+.15*m,barb=.5+.5*sin(atan(q.y,q.x)*12.+11.*n+7.*m+r*9.*(seed-.5));
  a=smoothstep(edge+blur*.3,edge*.05,r)*mix(1.,.62+.45*barb,smoothstep(.2,.7,r)*(1.-blur))*(.92-.45*blur);c*=.86+.2*m;
 }else{
  float big=step(1.5,vK.x),side=x<0.?mix(.86,.5,big):1.,q=abs(x)/side; // a wing feather is narrow in front of its shaft
  float w=mix(pow(max(sin(3.1416*pow(y,.72)),0.),.7)*.94,smoothstep(.1,.3,y)*sqrt(max(1.-pow(max(y-.72,0.)/.28,2.),0.))*(.78+.2*y),big);
  float fw=max(fwidth(q)+fwidth(y)*1.5,.02)+blur,barb=y*mix(15.,26.,big)-q*mix(5.,7.,big),n=noiseAt(vec2(barb*1.7,seed*60.+sign(x)*9.));
  w-=.22*smoothstep(.66,.8,n)*smoothstep(.2,.7,q);                                    // the vane has split here and there
  a=clamp((w-q)/fw+.5,0.,1.)*(1.-.45*blur);
  float soft=(1.-smoothstep(.16,.44,y))*(1.-big);a*=mix(1.,.35+.65*n,soft);c=mix(c,vec3(.84,.85,.88),soft*.85); // the lower part is down
  c*=.86+.2*n;c*=mix(1.,mix(.42,1.,smoothstep(.0,.12,abs(y-.7)-.07)),big*.8);c=mix(c,c*1.35,smoothstep(w-.24,w,q)*.6*(1.-big)); // a dark band on the big ones, a pale rim on the small
  float shaft=1.-smoothstep(.02,.05+fw,abs(x)/(1.3-y));c=mix(c,vec3(.6,.57,.5),shaft*.75);a=max(a,shaft*step(y,.95)*(1.-blur));
 }
 o=vec4(tone(c*vC.rgb),a*vC.a);
}`;
// The program follows progMesh, so that every graphics level has its own and it is made ahead of the first blow.
const quills={data:new Float32Array(12*plumeMost),n:0,sent:0,made:new WeakMap(),vao:null,buf:null,
 get prog(){let p=this.made.get(progMesh);if(!p)this.made.set(progMesh,p=program(FEATHER_VS,FEATHER_FS));return p;},
 fill(){ // once for every picture
  const p=this.prog;this.n=0;if(!plume.length)return p;
  const d=this.data;let o=0;
  for(const f of plume){
   if(o>=d.length)break;
   const calm=1-Math.exp(-f.age*1.6),down=f.y<=.04,k=f.tumble;
   d[o++]=f.x;d[o++]=f.y;d[o++]=f.z;d[o++]=f.len;
   d[o++]=f.held?k[0]:down?0:mix(k[0],.75*Math.sin(f.sway),f.kind===2?calm*.5:calm);d[o++]=f.held?k[1]:down?0:mix(k[1],.25*Math.cos(f.sway),calm);d[o++]=f.heading;d[o++]=f.kind;
   d[o++]=f.shade;d[o++]=Math.min(1,(f.life-f.age)*1.6);d[o++]=f.curl;d[o++]=f.seed;this.n++;
  }
  return p;
 },
 trial([x,y,z]){if(this.n)return;this.data.set([x,y,z,.2,0,0,0,0,1,1,0,.5]);this.n=1;this.draw(true);this.n=0;}, // for the rehearsal (gl.js)
 draw(trial){
  if(!this.n||!plume.length&&!trial)return; // (the wardrobe draws with no feathers of its own)
  gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,this.data.subarray(0,this.n*12),gl.DYNAMIC_DRAW);
  lightUniforms(this.prog);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,14,this.n);gl.disable(gl.BLEND);gl.useProgram(progMesh.p);
 }
};
quills.vao=gl.createVertexArray();gl.bindVertexArray(quills.vao);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(Array.from({length:14},(_,i)=>[i%2?1:-1,(i>>1)/6]).flat()),gl.STATIC_DRAW);attribs([[0,2,0]],2,0);
quills.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quills.buf);attribs([[4,4,0],[5,4,4],[6,4,8]],12,1);gl.bindVertexArray(null);
quills.prog; // the card starts on it now
