exec(open('/tmp/claude-0/s/990365090746/scratchpad/lab/visual/patch1.py').read().split('# ----------------------------------------------------------------')[0])
s=open(P+'gl.js').read()
a=s.index("vec3 facade(vec3 base"); b=s.index("void main(){\n vec3 g=normalize(vN)")
FAC='''vec3 mirrorCity(vec3 r){ // what a pane or a car door reflects: sky above, a made-up row of roofs below
 float az=atan(r.x,r.z)*6.,c=floor(az),top=.05+.4*h21(vec2(c,3.));
 vec3 sk=mix(uFogCol,uSkyCol*1.9,clamp(r.y*1.5,0.,1.));
 sk=mix(sk,uSunCol*.45,.7*smoothstep(.45,.7,vnoise(r.xz/(abs(r.y)+.25)*2.)));
 return mix(mix(uFogCol*.3,uSkyCol*.35,.5)*(.5+.6*h21(vec2(c,9.))),sk,smoothstep(top-.02,top+.02,r.y))+uSunCol*6.*pow(max(dot(r,uSun),0.),900.);}
vec3 facade(vec3 base,vec3 lp,vec3 n,vec3 size,float seed,out float spec,out vec3 em){
 spec=0.;em=vec3(0);vec3 vd=vW-uEye;float far=length(vd);vd/=far;float near=uFast<.5?1.-smoothstep(35.,110.,far):0.;
 if(n.y>.5){vec2 e=min(lp.xz,size.xz-lp.xz);float ed=min(e.x,e.y);
  if(ed<.32)return base*(uFast<.5?.8:.5);
  vec3 c=vec3(.17,.17,.18)*(uFast>.5?1.:.8+.4*vnoise(lp.xz*1.7+seed*40.));
  if(uFast<.5){ // roofing felt in lengths, gravel, damp patches, and the shade of the parapet
   float lane=fract(lp.x/1.05+seed*7.);c*=1.-.22*near*step(lane,.045);
   c*=1.+near*.35*(vnoise(lp.xz*9.)-.5);c*=.72+.5*smoothstep(.3,.62,vnoise(lp.xz*.33+seed*20.));
   vec2 q=lp.xz+uSun.xz/max(uSun.y,.2)*.75;vec2 e3=min(q,size.xz-q);if(min(e3.x,e3.y)<.32)c*=.42;}
  return c;}
 bool sideX=abs(n.x)>.5;float u=sideX?lp.z:lp.x,w=sideX?size.z:size.x,y=lp.y;
 float dn=max(abs(dot(vd,n)),.12);vec2 slope=vec2(sideX?vd.z:vd.x,vd.y)/dn; // how far the eye's ray moves sideways per metre into the wall
 vec3 ref=reflect(vd,n);float fr=.05+.85*pow(1.-dn,4.);
 if(fract(seed*17.)<.2){ // glass curtain wall
  vec2 g=vec2(fract(u/1.7),fract(y/3.1));spec=1.;
  if(g.x<.05||g.y<.07){spec=0.;return vec3(.2,.21,.22);}
  float r=h21(vec2(floor(u/1.7)+floor(n.x*3.+n.z*7.+.25)*17.,floor(y/3.1))+seed*53.);
  if(uFast>.5){if(r>.8)em=vec3(1.,.72,.4)*(r-.6)*1.5*uGlow;return mix(vec3(.02,.05,.07),uSkyCol*.35,.35+.5*r);}
  vec3 tilt=normalize(ref+vec3(h21(vec2(r,1.))-.5,h21(vec2(r,2.))-.5,h21(vec2(r,3.))-.5)*.05); // every pane hangs a hair out of true
  em=mirrorCity(tilt)*(.3+.7*fr)*vec3(.72,.86,1.)*.8;if(r>.86)em+=vec3(1.,.72,.4)*.35*uGlow;
  return vec3(.015,.03,.04);
 }
 float bay=2.3+fract(seed*7.)*.9,cnt=max(1.,floor((w-.9)/bay)),m=(w-cnt*bay)*.5;
 float fu=(u-m)/bay,fy=y/3.1;vec2 f=vec2(fract(fu),fract(fy));
 vec2 cell=vec2(floor(fu)+floor(n.x*3.+n.z*7.+.25)*17.,floor(fy));
 vec3 wall=base*(uFast>.5?1.:.86+.28*vnoise(vec2(u,y)*.8+seed*91.));
 if(uFast<.5){
  if(fract(seed*29.)<.5){vec2 b=vec2(u/.5,y/.16);b.x+=.5*floor(b.y);vec2 t=fract(b); // brick
   wall*=mix(1.,(.82+.36*h21(floor(b)))*mix(1.25,1.,step(.06,t.x)*step(.14,t.y)),near);}
  else wall*=1.+near*.16*(vnoise(vec2(u,y)*7.)-.5);
  wall*=1.-.2*smoothstep(.45,.8,vnoise(vec2(u*2.2,y*.16)+seed*31.)); // rain streaks
 }
 wall*=1.-.3*step(1.,fy)*smoothstep(.05,.0,f.y);
 if(uFast<.5)wall*=1.+.22*step(1.,fy)*smoothstep(.09,.075,f.y)*step(.05,f.y);
 if(y>size.y-.75)return base*(uFast<.5?mix(.58,.95,step(size.y-.18,y)):.58);
 bool shop=fy<1.;
 if(uFast<.5&&y<.5)return wall*.5; // plinth
 if(u<m||u>w-m)return wall;
 if(shop&&f.y>.88&&fract(seed*13.)<.6){ // a striped awning over the shop windows
  vec3 dye=.5+.5*cos(6.283*(seed*5.+vec3(0.,.33,.67)));
  return mix(vec3(.72,.7,.64),dye*.55+.06,step(.5,fract(u*1.3)));
 }
 vec2 lo=shop?vec2(.07,.13):vec2(.25,.27),hi=shop?vec2(.93,.86):vec2(.75,.81),cs=vec2(bay,3.1);
 if(uFast<.5&&!shop){ // a stone sill under each window and the shade under it
  if(f.x>lo.x-.03&&f.x<hi.x+.03&&f.y<lo.y&&f.y>lo.y-.035)return mix(base,vec3(.6),.6);
  if(f.x>lo.x-.03&&f.x<hi.x+.03&&f.y<lo.y-.035&&f.y>lo.y-.075)return wall*.6;}
 if(f.x>lo.x&&f.x<hi.x&&f.y>lo.y&&f.y<hi.y){
  float r=h21(cell+seed*53.),deep=.2;
  if(uFast>.5){vec2 d=min(f-lo,hi-f)*cs;
   if(min(d.x,d.y)<.08||(!shop&&abs(f.x-.5)*bay<.035))return vec3(.62,.6,.56);
   spec=1.;if(r>.72)em=vec3(1.,.66,.3)*(r-.5)*(shop?3.:2.)*uGlow;
   return mix(vec3(.012,.018,.03),uSkyCol*.22,.5+.5*h21(cell.yx+seed));}
  // The glass sits a hand's breadth inside the wall. Follow the eye's ray in to it: it may hit the reveal first.
  vec2 g=f+slope*deep/cs;
  if(g.y<lo.y)return mix(base,vec3(.6),.6)*.9;
  if(g.y>hi.y)return wall*.35;
  if(g.x<lo.x||g.x>hi.x)return wall*.62;
  float sn=dot(uSun,n);vec2 sg=g+vec2(sideX?uSun.z:uSun.x,uSun.y)/max(sn,.15)*deep/cs;
  float sunny=sn>0.&&sg.x>lo.x&&sg.x<hi.x&&sg.y<hi.y?1.:.35;
  vec2 d=min(g-lo,hi-g)*cs;
  if(min(d.x,d.y)<.08||(!shop&&abs(g.x-.5)*bay<.035))return vec3(.62,.6,.56)*sunny;
  // A room behind it: a box three metres deep whose walls, floor and ceiling the ray runs into.
  vec2 p=g*cs,t2=vec2(slope.x>0.?bay-p.x:p.x,slope.y>0.?3.1-p.y:p.y)/max(abs(slope),1e-3);float dz=min(min(t2.x,t2.y),3.);
  vec3 dye=.55+.45*cos(6.283*(r*7.+vec3(0.,.2,.45)));
  vec3 room=dz>2.99?dye*.7:t2.x<t2.y?dye*.5:slope.y>0.?vec3(.8):vec3(.3,.2,.13);room*=1.-.2*dz;
  float lamp=r>.72?(r-.4)*(shop?3.4:2.4)*uGlow:0.;
  float cur=h21(cell+seed*11.);if(!shop&&cur<.4&&abs(g.x-.5)>.13+.1*fract(cur*9.)){room=vec3(.75,.72,.66)*(.8+.2*sin(g.x*bay*26.));dz=0.;lamp*=.8;} // curtains
  em=room*(uSkyCol*.2+vec3(1.,.66,.32)*lamp)*(1.-fr)+mirrorCity(ref)*(.1+fr);spec=.35*sunny;
  return vec3(.01);
 }
 return shop?wall*.72:wall;
}
'''
s=s[:a]+FAC+s[b:]
def rep(x,y):
    global s
    assert s.count(x)==1,(s.count(x),x[:80]); s=s.replace(x,y)
rep(" else if(vC.a>2.5){alb*=1.+.85*",'''#define V normalize(uEye-vW)
 else if(vC.a>4.5){ // poop: a wet, rounded puddle drawn from distances, not from triangles
  bool up=vS.z<.02;vec2 p=up?vL.xy/vS.xy:vL.xz/vS.xz;float sd=vSeed*40.,r=length(p),h=.62-r;
  for(int i=0;i<7;i++){float k=float(i),a=k*.8976+h21(vec2(k,sd))*.7,len=.42+.62*h21(vec2(sd,k+3.)),w=.1+.09*h21(vec2(k+7.,sd));vec2 dir=vec2(cos(a),sin(a));
   float t=clamp(dot(p,dir),0.,len),q=w*(.75+.7*smoothstep(len*.6,len,t))-length(p-dir*t);float m=clamp(.5+.5*(q-h)/.22,0.,1.);h=mix(h,q,m)+.22*m*(1.-m);} // fingers that end in a drop, melted together
  float e=fwidth(h)*1.2;if(h<-.1)discard;
  float body=smoothstep(-e,e,h),lift=smoothstep(0.,.3,h);
  float hh=lift*.3+.05*vnoise(p*5.+sd);vec2 d1=dFdx(p),d2=dFdy(p);float h1=dFdx(hh),h2=dFdy(hh),det=d1.x*d2.y-d1.y*d2.x;
  vec2 gr=vec2(h1*d2.y-h2*d1.y,h2*d1.x-h1*d2.x)/(abs(det)<1e-9?1e-9:det);
  vec3 U=normalize(vU),W=up?vec3(0.,1.,0.):normalize(cross(U,n));
  n=normalize(n-(U*gr.x+W*gr.y)*1.1);
  float swirl=smoothstep(.35,.75,vnoise(p*3.2+sd+2.*vnoise(p*2.+sd)))*smoothstep(.12,.5,h);
  alb=mix(vC.rgb,vC.rgb*vec3(.34,.36,.12),swirl*.85)*(.72+.28*lift);
  vec3 v=V;float f=pow(1.-max(dot(n,v),0.),4.);
  em=mirrorCity(reflect(-v,n))*(.05+.5*f)+uSunCol*2.2*pow(max(dot(n,normalize(v+uSun)),0.),220.);spec=0.;
  vec3 c=fogged(lit(alb,n,vW,0.)+em,vW);
  o=vec4(tone(c),body);if(h<0.)o=vec4(0.,0.,0.,.45*smoothstep(-.1,0.,h));else o.a=max(body,.45);return;}
 else if(vC.a>3.5){ if(alb.g>alb.r*.98){ // leaves: broken up into clumps, ragged at the edge, lit through from behind
  vec3 q=vW*2.3,v=V;float a=vnoise(q.xz*1.1+q.y*1.7),b=vnoise(q.yx*1.3+q.z*1.9+31.),k=.6*a+.4*b,fine=vnoise(q.xy*3.1+q.z*4.3);
  float nv=max(dot(n,v),0.),far=length(uEye-vW),nr=1.-smoothstep(40.,120.,far);
  if(nr>.02&&nv<.42&&.6*k+.4*fine<(.62-nv)*nr)discard;
  n=normalize(n+(vec3(a,b,vnoise(q.zy*1.2+7.))-.5)*1.25*(.3+.7*nr));
  alb*=mix(1.,(.5+.8*k)*(.72+.56*fine),.35+.65*nr);em=alb*uSunCol*.5*pow(max(dot(-v,uSun),0.),3.)*nr;}}
 else if(vC.a>2.5){alb*=1.+.85*''')
rep("em=uSkyCol*.3*pow(1.-max(dot(n,normalize(uEye-vW)),0.),3.);}","float f=pow(1.-max(dot(n,V),0.),4.);em=uFast<.5?mirrorCity(reflect(-V,n))*(.045+.55*f):uSkyCol*.3*f;}")
rep("in float vA;out vec4 o;uniform float uGlow;","in float vA;in vec3 vU;out vec4 o;uniform float uGlow;")
rep("flat out float vSeed;out float vA;","flat out float vSeed;out float vA;out vec3 vU;uniform float uTime;")
rep(" vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);"," vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vU=vec3(c,0.,-s);\n if(iCol.a>3.5&&iCol.a<4.5)vW.xz+=(sin(uTime*vec2(1.7,1.3)+iPos.xz*.7+aPos.y*.6)*.05+sin(uTime*4.1+aPos.xz*3.+iPos.x)*.018)*max(0.,aPos.y-1.5); // leaves sway\n")
# ground
rep("  c=vec3(.038,.04,.045)*(.75+.3*n1+.3*n2);",'''  c=vec3(.038,.04,.045)*(.75+.3*n1+.3*n2);
  if(uFast<.5){ // worn lanes, mended patches, cracks, oil and grit
   float nr=1.-smoothstep(25.,90.,length(uEye-vW));vec2 pc=floor(p/vec2(5.3,3.7)),pq=fract(p/vec2(5.3,3.7));float ph=h21(pc);
   if(ph>.8&&pq.x>.1&&pq.x<.1+.8*fract(ph*7.)&&pq.y>.15&&pq.y<.75)c*=.62+.7*fract(ph*13.);
   c*=1.+nr*.5*(vnoise(p*17.)-.5);
   float cr=abs(vnoise(p*.75+3.)-.5)+.6*abs(vnoise(p*2.7)-.5)*.2;c*=1.-.5*nr*smoothstep(.014,.004,cr)*step(.45,vnoise(p*.17+40.));
   c*=1.-.4*smoothstep(.72,.86,vnoise(p*.6+90.));
   vec2 mh=p-(floor(p/21.)*21.+vec2(12.7,2.4+floor(h21(floor(p/21.))*3.)));}
''')
rep("fract(along/6.)<.5&&into>4.)c=vec3(.5,.48,.4);","fract(along/6.)<.5&&into>4.)c=vec3(.5,.48,.4)*(uFast<.5?.55+.6*smoothstep(.2,.6,vnoise(p*4.1)):1.);")
rep("fract((rx?p.x:p.y)/1.1)<.52)c=vec3(.55);","fract((rx?p.x:p.y)/1.1)<.52)c=vec3(.55)*(uFast<.5?.4+.75*smoothstep(.18,.55,.6*vnoise(p*3.3)+.4*vnoise(p*9.)):1.);\n   if(uFast<.5)c*=1.-.18*(smoothstep(.45,.0,abs(across-1.55))+smoothstep(.45,.0,abs(across-3.1)));")
rep("if(abs(across-4.75)<.07)c=vec3(.3,.29,.27);","if(abs(across-4.75)<.07)c=vec3(.3,.29,.27);if(uFast<.5&&across>4.82)c*=.55;")
rep("vec3 grass=vec3(.05,.12,.022)*(.65+.5*n1)*(.75+.5*n2);","vec3 grass=vec3(.05,.12,.022)*(.65+.5*n1)*(.75+.5*n2);\n  if(uFast<.5){grass=mix(vec3(.05,.1,.02),vec3(.1,.115,.03),vnoise(p*.13))*(.5+.45*vnoise(p*vec2(7.,5.))+.45*vnoise(p.yx*vec2(19.,13.)))*(.8+.5*n2);}")
rep("   if(e<.2)c=vec3(.4,.4,.38);","   if(uFast<.5)c*=(.86+.28*vnoise(p*11.))*(.84+.3*vnoise(p*.4+60.));\n   if(e<.2)c=vec3(.4,.4,.38);")
rep("c=c*(2.51" if False else "c=max(c,0.)*.80;","c=max(c,0.)*.74;")
rep("c=mix(vec3(l),c,1.16);","c=mix(vec3(l),c,1.0);")
# decals are blended now: soft edges and a dark rim
rep(" for(const m of decals)m.draw();"," gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);for(const m of decals)m.draw();gl.disable(gl.BLEND);")
open(P+'gl.js','w').write(s)
# render.js
sub('render.js',[
("Math.floor(seed*leaf.length)]));top=Math.max(top,7.5*s);","Math.floor(seed*leaf.length)]),ultra?4:0);top=Math.max(top,7.5*s);"),
("M.cube.cull=true;",'''if(ultra){ // crowns built from many lobes
 const m=new Mesh().tube(0,0,3.4,0,.26,.12,rgb('#463222'),0,0,0,7);
 m.ball(0,4.35,0,1.75,1.7,1.75,WHITE,1,0,0,11,8,.3);
 for(let i=0;i<11;i++){const a=i*2.39996,y=3.1+2.5*((i+.5)/11),q=1.5*Math.sqrt(1-((y-4.2)/2)**2*.7),r=.95+.3*hash(i,3,9);m.ball(Math.cos(a)*q,y,Math.sin(a)*q,r,r*.88,r,[.86+.2*hash(i,1,2),.88+.2*hash(i,2,2),.88],1,0,0,9,6,.3);}
 M.tree=m.build();
}
// one flat square per stain; its shape is worked out in the shader
const gooQuad=[false,true].map(up=>{const m=new Mesh(),P=(x,y)=>up?[x,y,0]:[x,0,y],n=up?[0,0,1]:[0,1,0];for(const [x,y] of [[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,-1.5],[1.5,1.5],[-1.5,1.5]])m.v(P(x,y),n,WHITE,1);return m.build();});
M.gooFlat=gooQuad[0];M.gooWall=gooQuad[1];
M.cube.cull=true;'''),
("const decals=[M.splat,","const decals=[M.gooFlat,M.gooWall,M.splat,"),
(" let prior=null;\n","""let prior=null;
 // The jet: one smooth, round, unbroken strand through the drops, thick where they are, thinning and snapping as they part.
 if(gooNew){let run=[];const flush=()=>{if(run.length>1)gooRope(run);run=[];};
  let last=null;for(const d of drops){if(last&&(last.age-d.age>.13||d.age>1.3))flush();if(d.age<1.3)run.push([at(d,d.age),d.r*(1-.45*d.age),gooColour(d.hot,0)]);last=d;}
  if(state!=='menu'&&elapsed-lastDrop<.09&&run.length)run.push([ventPoint(),.055,run.at(-1)[2]]);flush();}
"""),
("  if(prior&&prior.age-d.age<.1&&d.age<1.1)strand(","  if(!gooNew&&prior&&prior.age-d.age<.1&&d.age<1.1)strand("),
("   (near?M.splatWall:M.splatWallFar).add(s.x,s.y,s.z,s.wall,r,r,1,col,gooMat);","   if(gooNew)M.gooWall.add(s.x+Math.sin(s.wall)*.02,s.y,s.z+Math.cos(s.wall)*.02,s.wall,r,r,.01,col,5,s.seed);else (near?M.splatWall:M.splatWallFar).add(s.x,s.y,s.z,s.wall,r,r,1,col,gooMat);"),
("   (near?M.splat:M.splatFar).add(s.x,s.y+.04,s.z,turn,r,1,r*(.8+.4*s.seed),col,gooMat);\n","   if(gooNew){M.gooFlat.add(s.x,s.y+.04,s.z,turn,r,1,r*(.8+.4*s.seed),col,5,s.seed);continue;}\n   (near?M.splat:M.splatFar).add(s.x,s.y+.04,s.z,turn,r,1,r*(.8+.4*s.seed),col,gooMat);\n"),
("// A thick, tapering strand of goo between two points,","""const gooNew=/ultra|goo/.test(location.search);
// A round, wet rope through a run of points [place, radius, colour]: a smooth curve, five across so that it shades as a tube.
function gooRope(run){
 const n=run.length,K=5,P=i=>run[clamp(i,0,n-1)][0],cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
 let old=null;
 for(let i=0;i<n-1;i++)for(let k=0;k<K+(i===n-2?1:0);k++){
  const t=k/K,a=P(i-1),b=P(i),c=P(i+1),d=P(i+2),p=[0,1,2].map(q=>cr(a[q],b[q],c[q],d[q],t)),e=[0,1,2].map(q=>cr(a[q],b[q],c[q],d[q],t+.05)-p[q]);
  const gap=Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2]),thin=clamp(1.25-gap*.75,0,1),r=mix(run[i][1],run[i+1][1],t)*(1-(1-thin*.62)*Math.sin(t*Math.PI)**.8);
  const v=[camera.x-p[0],camera.y-p[1],camera.z-p[2]],vl=Math.hypot(...v)||1;let s=[e[1]*v[2]-e[2]*v[1],e[2]*v[0]-e[0]*v[2],e[0]*v[1]-e[1]*v[0]];const sl=Math.hypot(...s)||1;s=s.map(q=>q/sl);const f=v.map(q=>q/vl);
  const row=[-1,-.5,0,.5,1].map(x=>{const z=Math.sqrt(1-x*x);return [[p[0]+(s[0]*x+f[0]*z*.5)*r,p[1]+(s[1]*x+f[1]*z*.5)*r,p[2]+(s[2]*x+f[2]*z*.5)*r],[s[0]*x+f[0]*z,s[1]*x+f[1]*z,s[2]*x+f[2]*z]];});
  if(old&&r>.003){const C=run[i][2],cc=[C,C,C];for(let j=0;j<4;j++){goo.smooth([old[j][0],row[j][0],row[j+1][0]],[old[j][1],row[j][1],row[j+1][1]],cc);goo.smooth([old[j][0],row[j+1][0],old[j+1][0]],[old[j][1],row[j+1][1],old[j+1][1]],cc);}}
  old=row;}
}
// A thick, tapering strand of goo between two points,"""),
])
