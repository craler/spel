exec(open('/tmp/claude-0/s/990365090746/scratchpad/lab/visual/patch1.py').read().split('# ----------------------------------------------------------------')[0])
sub('gl.js',[
("c=max(c,0.)*.74;","c=max(c,0.)*.86;"),
("*(.16+.84*vis)","*(.26+.74*vis)"),
("sky.fogD*(fastest?1.9:fast?1.35:1.12)","sky.fogD*(fastest?1.9:fast?1.35:ultra?.86:1.12)"),
("  if(nr>.02&&nv<.42","  if(dot(vN,uEye-vW)<0.)discard;\n  if(nr>.02&&nv<.42"),
("  vec3 dye=.55+.45*cos(6.283*(r*7.+vec3(0.,.2,.45)));","  vec3 dye=mix(vec3(.62,.55,.45),mix(vec3(.75,.7,.62),vec3(.35,.42,.45),fract(r*5.)),fract(r*11.));if(shop&&p.y<2.1&&dz>1.2)dye*=.35+.9*h21(floor(vec2(p.x+slope.x*dz,p.y+slope.y*dz)*vec2(3.1,2.3))+r);"),
])
sub('ultra.js',[]) if False else None
s=open(P+'render.js').read()
a=s.index("  // Rounded secondary feathers broaden the trailing edge near the body.")
b=s.index(" }\n}\n// Outlined text is among the most expensive things")
s=s[:a]+'''  // The wing of a rock dove: a smooth, pale arm with two black bars across it, and dark-tipped flight feathers behind.
  const at=[],SU=9,SV=6,lead=u=>.115+.03*Math.sin(Math.min(1,u/.45)*Math.PI*.5)-.17*Math.max(0,u-.4)**1.3,trail=u=>-.15-.03*Math.sin(u*4)+.2*Math.max(0,u-.42);
  for(let i=0;i<=SU;i++)for(let j=0;j<=SV;j++){const u=.9*i/SU,v=j/SV,l=lead(u),q=trail(u);at.push(world(wing(u,l+(q-l)*v,(.034*(1-u*.75))*Math.sin(Math.PI*Math.min(1,v*1.25+.08))**.7)));}
  const I=(i,j)=>at[clamp(i,0,SU)*(SV+1)+clamp(j,0,SV)],nrm=(i,j)=>{const a=I(i+1,j),b=I(i-1,j),c=I(i,j+1),d=I(i,j-1),x=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],y=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];
   const n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=(Math.hypot(...n)||1)*side;return n.map(q=>q/l);};
  const N=[];for(let i=0;i<=SU;i++)for(let j=0;j<=SV;j++)N.push(nrm(i,j));
  const tone=(i,j)=>{const u=i/SU;if(u<.6&&j===3||u<.45&&j===5)return wingCol.bar;return mixColor(j<2?wingCol.edge:wingCol.arm,wingCol.hand,clamp((u-.5)*1.9,0,1));};
  const feather=(u0,c0,u1,c1,w0,w1,lift,f,n,col,tipCol)=>{ // a vane with a rounded end: root to tip, light then dark
   const P=(t,s)=>world(wing(mix(u0,u1,t)+s*mix(w0,w1,t),mix(c0,c1,t),lift*(1-t)-.004+f*t*t));
   const a=P(0,-1),b=P(0,1),c=P(.68,1),d=P(.68,-1),e=P(.93,.62),g=P(.93,-.62),h=P(1,0),nn=[n,n,n];
   dyn.smooth([a,b,c],nn,[col,col,col]);dyn.smooth([a,c,d],nn,[col,col,col]);dyn.smooth([d,c,e],nn,[col,col,tipCol]);dyn.smooth([d,e,g],nn,[col,tipCol,tipCol]);dyn.smooth([g,e,h],nn,[tipCol,tipCol,tipCol]);};
  for(let i=0;i<8;i++){if(hash(i,side+2,31)<(3-feathers)*.3)continue; // secondaries
   const u=.02+i*.062,k=Math.min(SU,Math.round(u/.9*SU)),n=N[k*(SV+1)+SV],s=.97+.06*hash(i,1,4);
   feather(u,-.06,u-.004,-.315+.012*Math.abs(i-3),.04,.036,-.002*i%2,.028*flutter(i+side,17+2.7*i),n,wingCol.sec.map(q=>q*s),wingCol.secTip);}
  for(let i=7;i>=0;i--){if(hash(i,side+5,37)<(3-feathers)*.3)continue; // primaries, the outermost on top
   const u=.42+i*.055,tip=.52+i*.079,n=N[Math.min(SU,Math.round(u/.9*SU))*(SV+1)+4],s=.96+.08*hash(i,2,4);
   feather(u,.02-.02*i*.3,tip,-.315+i*.034,.036,.026,0,.04*flutter(i-side,21+3.3*i)+.03*beat*(i-3.5)/3.5,n,wingCol.prim.map(q=>q*s),wingCol.primTip);}
  for(let i=0;i<SU;i++)for(let j=0;j<SV;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],p=q.map(([a,b])=>I(a,b)),n=q.map(([a,b])=>N[a*(SV+1)+b]),c0=tone(i,j),c=[c0,c0,c0];
   dyn.smooth([p[0],p[1],p[2]],[n[0],n[1],n[2]],c);dyn.smooth([p[0],p[2],p[3]],[n[0],n[2],n[3]],c);}
'''+s[b:]
def rep(x,y):
    global s
    assert s.count(x)==1,(s.count(x),x[:70]); s=s.replace(x,y)
rep("const plumeCol={back:rgb('#7c8aab'),belly:rgb('#a9b3c9'),green:rgb('#3f8a74'),purple:rgb('#7b5a98'),head:rgb('#6a7697'),rump:rgb('#9aa6c0')};",
"const plumeCol={back:rgb('#768298'),belly:rgb('#8f98aa'),green:rgb('#1f8f6a'),purple:rgb('#8a3f9e'),head:rgb('#55637f'),rump:rgb('#ccd2dc')};\nconst wingCol={edge:rgb('#8995a8'),arm:rgb('#828ea2'),hand:rgb('#5f6b82'),bar:rgb('#23273a'),sec:rgb('#7c889d'),secTip:rgb('#3a4157'),prim:rgb('#56617a'),primTip:rgb('#2a2f42')};")
rep(" if(z<-.3)c=lerp(c,plumeCol.rump,clamp((-.3-z)/.15,0,1)*.6);"," if(z<-.2)c=lerp(c,plumeCol.rump,clamp((-.2-z)/.1,0,1)*clamp(up*2+.6,0,1)*.9);")
rep("'#687695');\n  tailPlain(","'#8592aa');\n  tailPlain(")
rep("'#424a67');\n }\n // The hand lags","'#262b3d');\n }\n // The hand lags")
open(P+'render.js','w').write(s)
