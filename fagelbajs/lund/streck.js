'use strict';
// ---- What is painted on the streets of Lund, and the rails: one flat mesh that never changes, laid on the ground before the stains (so that these cover it).
const lundLines=(()=>{
 const D=[],I=[];let n=0;
 // A strip through the points P=[x,z,…], half wide to each side. kind: 0 a line, 1 rails on sleepers, 2 a zebra crossing, 3 a row of teeth (give way), 4 the marks of a parking bay, 5 rails in the street.
 const strip=(P,half,kind,y=.025)=>{let s=0;const m=P.length/2;for(let k=0;k<m;k++){const a=Math.max(0,k-1),b=Math.min(m-1,k+1),dx=P[b*2]-P[a*2],dz=P[b*2+1]-P[a*2+1],l=Math.hypot(dx,dz)||1;if(k)s+=Math.hypot(P[k*2]-P[k*2-2],P[k*2+1]-P[k*2-1]);
   for(const v of [-half,half])D.push(P[k*2]+dz/l*v,y,P[k*2+1]-dx/l*v,s,v,kind);if(k)I.push(n-2,n-1,n,n-1,n+1,n);n+=2;}};
 const bit=(x,z,yaw,long,half,kind)=>{const a=Math.sin(yaw)*long/2,b=Math.cos(yaw)*long/2;strip([x-a,z-b,x+a,z+b],half,kind);};
 const crossed=(s,d,r)=>LUND.zebras.some(z=>z.street===s.id&&Math.abs(z.s-d)<r);
 for(const w of lundRoads.lanes){const s=w.street;
  if(!w.back&&!s.one&&!s.stone&&s.w>=6.3&&s.kind<3)for(let d=w.cut+1.5;d<w.whole-w.cut-3;d+=6){const p=streetSpot(s,d+1.5);if(!crossed(s,d+1.5,3.6))bit(p[0],p[1],p[2],3,.075,0);}
  if(s.stone||w.len<9)continue;const least=Math.min(...[lundRoads.from,lundRoads.into].flatMap(m=>m.get(w.to)||[]).map(o=>o.street.kind)); // whoever comes out into a bigger street gives way
  if(lundRoads.nodes.get(w.to).ways>2&&s.kind>least&&!w.over.some(o=>o.zebra&&w.len-o.s<4)){pieceSpot(w,w.len-.4);const half=s.one?s.w/2-.4:Math.min(s.w/2-.3,3.2)/2;bit(spotX,spotZ,spotYaw,.62,half,3);}
 }
 for(const z of LUND.zebras){const s=LUND.streets[z.street],p=streetSpot(s,z.s),L=s.line;bit(p[0],p[1],p[2],2.9,s.w/2-.25,2);}
 for(const r of LUND.rails)if(r.tram)strip(r.line,.85,5); // (the railway has its own file, lund/ral.js)
 for(const q of LUND.parked)if(LUND.yards.some(o=>q.x>o.box[0]&&q.x<o.box[2]&&q.z>o.box[1]&&q.z<o.box[3])||LUND.squares.some(o=>q.x>o.box[0]&&q.x<o.box[2]&&q.z>o.box[1]&&q.z<o.box[3]))bit(q.x,q.z,q.yaw,4.9,1.3,4);
 {const own=hills.fit(I.splice(0),(k,to)=>{to[0]=D[k*6];to[1]=D[k*6+2];},(a,b,t)=>{for(let k=0;k<6;k++)D.push(mix(D[a*6+k],D[b*6+k],t));return n++;},()=>.022);for(const k of own)I.push(k);} // (so that they lie on the ground where it bends)
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(D),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);const count=I.length;
 const VS_=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aAt;uniform mat4 uVP;out vec3 vW,vN,vL,vS;out vec4 vC;flat out float vSeed;out float vA;
void main(){vW=aPos;vN=vec3(0.,1.,0.);vL=vec3(aAt.xy,0.);vS=vec3(0.);vC=vec4(1.);vSeed=aAt.z;vA=1.;gl_Position=uVP*vec4(aPos,1.);}`;
 const FS_=()=>FS.slice(0,FS.indexOf('// ---- Houses, material 1.'))+`
void main(){
 float s=vL.x,v=vL.y,ps=fwidth(s)+1e-4,pv=fwidth(v)+1e-4,a=0.,far=length(uEye-vW),spec=0.;vec3 c=vec3(.42,.42,.4),up=vec3(0.,1.,0.);
 if(vSeed<.5)a=1.;
 else if(vSeed<1.5||vSeed>4.5){float r=abs(abs(v)-.7525),rail=cover(r,-1.,.036,pv);a=rail;c=mix(vec3(.05,.045,.042),vec3(.3,.3,.31),cover(r,-1.,.02,pv));spec=.5;
  if(vSeed<1.5){float q=s/.65,tie=band(q,.2,ps/.65)*cover(abs(v),-1.,1.25,pv);c=mix(mix(vec3(.15,.145,.135),vec3(.1,.07,.05),step(.5,h21(vec2(floor(vW.x/160.),3.))))*(.7+.6*h21(vec2(floor(q),1.))),c,rail);a=max(rail,tie*.92);}
  else{a=max(a,.75*band(abs(v)-.7,.03,pv));}}
 else if(vSeed<2.5){float q=v;a=1.-band(q,.5,pv);a*=cover(abs(s-1.45),-1.,1.42,ps);}
 else if(vSeed<3.5){float t=fract(v/.62)-.5;a=cover(abs(t)*.62,-1.,.27*(1.-s/.62),pv);}
 else{a=max(cover(abs(v),1.19,1.29,pv),0.)*cover(abs(s-2.45),-1.,2.4,ps);a*=.85;}
 if(vSeed<.5||vSeed>1.5&&vSeed<4.5){float w=vnoise(vW.xz*1.7),f=vnoise(vW.xz*11.);a*=.88-.62*smoothstep(.52,.86,w*.7+f*.45);c*=.8+.3*f;} // worn by the wheels
 if(a<.01)discard;c=litBy(c,up,vW,spec,60.,texture(uOpen,vW.xz*(1./672.)).w);o=vec4(tone(fogged(c,vW))*a,a);
}`;
 const programs=[],warm=k=>programs[k]||(programs[k]=program(VS_,FS_(),k));
 return {warm,count,clear(){},upload(){},draw(at){
  lightUniforms(warm(gfx));gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,at?3:count,gl.UNSIGNED_INT,0);gl.disable(gl.BLEND);gl.useProgram(progMesh.p);}};
})();
decals.unshift(lundLines);rehearsals.push([()=>lundLines.warm(gfx),at=>lundLines.draw(at)]);
{const old=warmLevel;warmLevel=n=>{lundLines.warm(n);return old(n);};}
