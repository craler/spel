'use strict';
// ---- How the events look (events.js has what happens): the models, and one picture with everything that has words on it, from the banners of a demonstration to
// the price of a car. The picture is painted once, in the menu.
const festMeshes={};
function forgeFest(){ // made once, with the other models
 const dark=rgb('#1b1d20'),grey=rgb('#7c8287'),black=rgb('#0d0e10'),white=rgb('#e9e6dc'),red=rgb('#b3262a'),yellow=rgb('#e0a526');let m;
 // The stage, its middle at 0,0 and its front towards +z: a floor on scaffolding, four towers of lattice, a roof with lamps, loudspeakers and what the band plays on.
 m=new Mesh();m.box(-6.4,1.15,-3.1,6.4,stageUp,3.1,rgb('#5b544f')).box(-6.4,0,2.98,6.4,1.15,3.04,black).box(-6.4,0,-3.1,-6.34,1.15,3.1,black).box(6.34,0,-3.1,6.4,1.15,3.1,black).box(-1.1,0,3.04,1.1,.45,4,dark).box(-1.1,.45,3.04,1.1,.85,3.55,dark);
 for(const x of [-6.3,6.3])for(const z of [-2.9,2.9]){for(const [a,b] of [[-.18,-.18],[.18,-.18],[.18,.18],[-.18,.18]])m.beam([x+a,0,z+b],[x+a,7.4,z+b],.035,grey);
  for(let k=0;k<10;k++){const y=k*.74,s=k%2?1:-1;m.beam([x-.18*s,y,z+.18],[x+.18*s,y+.74,z+.18],.02,grey).beam([x+.18,y,z-.18*s],[x+.18,y+.74,z+.18*s],.02,grey);}m.box(x-.5,0,z-.5,x+.5,.12,z+.5,dark);}
 for(const z of [-2.9,2.9,3.2])for(const y of [7.3,7.75])m.beam([-6.8,y,z],[6.8,y,z],.045,grey);for(let k=0;k<18;k++){const x=-6.8+k*.76;m.beam([x,k%2?7.3:7.75,3.2],[x+.76,k%2?7.75:7.3,3.2],.025,grey);}
 m.quad([-7,7.8,-3.4],[7,7.8,-3.4],[7,8.5,0],[-7,8.5,0],dark).quad([-7,8.5,0],[7,8.5,0],[7,7.8,3.5],[-7,7.8,3.5],dark).quad([-7,7.45,3.5],[7,7.45,3.5],[7,7.8,3.5],[-7,7.8,3.5],red).tri([-7,7.8,3.5],[-7,8.5,0],[-7,7.8,-3.4],dark).tri([7,7.8,-3.4],[7,8.5,0],[7,7.8,3.5],dark);
 m.box(-6.2,stageUp,-3.05,6.2,7.4,-2.98,black);                                                                    // the cloth at the back
 for(const s of [-1,1]){m.beam([s*7.6,0,2.2],[s*7.6,6.2,2.2],.07,grey).box(s*7.6-.62,0,1.7,s*7.6+.62,1.5,2.7,black);for(let k=0;k<7;k++){const y=5.5-k*.5,z=2.55-.012*k*k;m.box(s*7.6-.56,y-.44,z-.5,s*7.6+.56,y,z+.1,k%2?dark:black).box(s*7.6-.5,y-.4,z+.1,s*7.6+.5,y-.05,z+.12,rgb('#34383c'));}} // the loudspeakers hang in a bend
 for(let k=0;k<7;k++)m.box(-5.2+k*1.73-.16,6.85,2.95,-5.2+k*1.73+.16,7.25,3.25,black);                             // the lamps
 for(const x of [-3.6,0,3.6])m.box(x-.4,stageUp,2.2,x+.4,stageUp+.3,2.75,black);                                    // what they hear themselves in
 m.box(-3,stageUp,-2.7,0,stageUp+.35,-.9+.0,dark);                                                                // the drums, on a step of their own
 {const y=stageUp+.35;for(const [x,z,r,h,b] of [[-1.5,-1.6,.42,.0,.45],[-2.05,-1.75,.2,.62,.22],[-1.1,-1.75,.18,.72,.18],[-.75,-2.3,.24,.42,.34]])m.tube(x,y+h,y+h+b,z,r,r,red,0,0,0,12).tube(x,y+h+b,y+h+b+.02,z,r*1.03,r*1.03,white,0,0,0,12);for(const [x,z,h] of [[-2.35,-2.2,1.15],[-.6,-1.6,1.25]])m.beam([x,y,z],[x,y+h,z],.015,grey).tube(x,y+h,y+h+.03,z,.32,.06,yellow,0,0,0,12);}
 for(const [x,w] of [[-4.9,.7],[4.3,.9]])m.box(x-w/2,stageUp,-2.5,x+w/2,stageUp+1.2,-2,black).box(x-w/2+.06,stageUp+.1,-2,x+w/2-.06,stageUp+1.05,-1.98,rgb('#3a3d3f'));
 festMeshes.stage=m.build();
 // The desk of the sound engineer, under a roof of its own.
 m=new Mesh();m.box(-1.3,.8,-.45,1.3,1.1,.45,dark).box(-1.25,1.1,-.4,1.25,1.13,.4,rgb('#2a4a5a')).box(-1.2,0,-.35,-1.1,.8,.35,grey).box(1.1,0,-.35,1.2,.8,.35,grey);for(let k=0;k<20;k++)m.box(-1.15+k*.118,1.13,-.3+.07*(k*7%5),-1.1+k*.118,1.17,-.24+.07*(k*7%5),k%3?white:red);
 for(const x of [-1.8,1.8])for(const z of [-1.1,1.5])m.beam([x,0,z],[x,2.68,z],.035,grey);m.quad([-1.9,2.65,-1.2],[1.9,2.65,-1.2],[1.9,2.95,.2],[-1.9,2.95,.2],rgb('#35506e')).quad([-1.9,2.95,.2],[1.9,2.95,.2],[1.9,2.65,1.6],[-1.9,2.65,1.6],rgb('#35506e'));festMeshes.desk=m.build();
 // The balloon: a pigeon of glossy cloth, nose towards +z, a good eight metres from beak to tail.
 {const b=rgb('#7f8ea2'),light=rgb('#a9b5c4'),wing=rgb('#66758a'),bar=rgb('#2b323c'),neck=rgb('#2f7a68'),throat=rgb('#7b4a86'),beak=rgb('#33353a'),orange=rgb('#e0552a');m=new Mesh();
  m.ball(0,0,-.2,2,1.95,3.1,b,0,0,0,22,14).ball(0,-.3,1.2,1.75,1.75,2,light,0,0,0,20,12).ball(0,1.25,2.3,1.12,1.5,1.15,neck,0,0,0,18,11).ball(0,.75,2.55,1.2,.95,1.05,throat,0,0,0,18,9).ball(0,2.65,2.85,1,.95,1.05,b,0,0,0,18,11);
  m.ball(0,2.55,4.05,.26,.2,.75,beak,0,0,0,10,6).ball(0,2.82,3.78,.34,.2,.28,white,0,0,0,10,6);
  for(const s of [-1,1]){m.ball(s*.82,2.85,3.2,.24,.3,.3,orange,0,0,0,12,8).ball(s*.93,2.87,3.27,.17,.2,.2,black,0,0,0,10,7).ball(s*.99,2.95,3.36,.07,.08,.08,white,0,0,0,6,4);
   m.ball(s*1.72,.25,-.7,.55,1.25,2.6,wing,0,0,0,18,10);for(const z of [-.9,-1.8])m.ball(s*1.86,.05,z,.52,1.02,.24,bar,0,0,0,12,8);m.ball(s*.8,-1.95,.3,.24,.55,.24,orange,0,0,0,10,6).ball(s*.8,-2.35,.55,.42,.16,.62,orange,0,0,0,10,5);}
  m.ball(0,.35,-3.75,1.05,.32,1.7,wing,0,0,0,14,7).ball(0,.33,-4.9,1.02,.29,.6,bar,0,0,0,14,6);festMeshes.duva=m.build();}
 // The blown-up arch, eleven metres wide: two fat legs and a beam, in the colour of the instance with pale rings.
 m=new Mesh();for(const s of [-1,1])for(let k=0;k<6;k++){const y=k*.95;m.tube(s*5.5,y,y+.95,0,.56,.56,k%2?[.86,.86,.86]:[1,1,1],k%2?0:1,0,0,14,false);}
 for(const s of [-1,1])m.ball(s*5.5,5.7,0,.58,.58,.58,[1,1,1],1,0,0,14,8);
 {const n=14,ring=x=>Array.from({length:n+1},(_,i)=>{const a=i*tau/n;return [x,5.7+Math.sin(a)*.62,Math.cos(a)*.62];}),nor=i=>{const a=i*tau/n;return [0,Math.sin(a),Math.cos(a)];};for(let k=0;k<11;k++){const A=ring(-5.5+k),B=ring(-4.5+k),c=k%2?[.86,.86,.86]:[1,1,1],t=k%2?0:1;for(let i=0;i<n;i++)for(const [p,q] of [[A[i],i],[B[i],i],[B[i+1],i+1],[A[i],i],[B[i+1],i+1],[A[i+1],i+1]])m.v(p,nor(q),c,t);}}
 m.box(-4.4,5.15,-.68,4.4,6.3,.68,[1,1,1],1);festMeshes.portal=m.build();
 m=new Mesh();for(const x of [-1.05,1.05])m.beam([x,.05,0],[x,1.1,0],.022,grey).beam([x,.03,-.3],[x,.03,.3],.022,grey);for(const y of [.18,1.1])m.beam([-1.05,y,0],[1.05,y,0],.022,grey);for(let k=1;k<11;k++)m.beam([-1.05+k*.19,.18,0],[-1.05+k*.19,1.1,0],.01,grey);festMeshes.fence=m.build(); // a crowd barrier
 m=new Mesh();m.tube(0,0,1,0,2.7,2.7,rgb('#23262a'),0,0,0,28,false).tube(0,.98,1,0,2.7,2.7,rgb('#c9c5ba'),0,0,0,28).tube(0,1,1.02,0,2.45,2.45,rgb('#5d1a22'),0,0,0,28);festMeshes.plate=m.build(); // what a show car turns on
 m=new Mesh();m.tube(0,-.16,.16,0,.27,.27,[1,1,1],1,0,0,12,false).tube(0,.16,.18,0,.28,.28,white,0,0,0,12).tube(0,-.18,-.16,0,.28,.28,white,0,0,0,12);festMeshes.drum=m.build();
 m=new Mesh();m.ball(-.12,1.02,.24,.2,.16,.055,[1,1,1],1,0,0,10,6).ball(.06,1.05,.24,.15,.12,.05,[1,1,1],1,0,0,10,6).beam([.05,1.05,.27],[.72,1.42,.3],.026,rgb('#6b4526')).box(.68,1.36,.27,.86,1.5,.33,dark);festMeshes.guitar=m.build();
 // A horn held to the mouth: brass for the band, and a megaphone for the one who speaks.
 m=new Mesh();m.beam([0,1.55,.14],[.02,1.5,.62],.022,[1,1,1],1);{const n=10;for(let i=0;i<n;i++){const P=(q,r,z)=>[.02+Math.cos(q*tau/n)*r,1.49+Math.sin(q*tau/n)*r,z];m.quad(P(i,.03,.6),P(i+1,.03,.6),P(i+1,.15,.88),P(i,.15,.88),[1,1,1],1);}}festMeshes.horn=m.build();
 moving.push(...Object.values(festMeshes));
}
// ---- Everything with words on it. Each cell: where it is in the picture (of 1024 points), how big it is in the world (which gives its true shape), and how it is painted.
const signCells=(()=>{
 const c=[{}];const S=[['RENA TAK','NU!'],['DUVOR','UT!'],['SLUTA','MATA DEM'],['MIN HATT','MIN RÄTT'],['NEJ TILL','NEDFALL'],['GRATIS','PARAPLY'],['JAG KOM','FÖR KORVEN'],['FEL TÅG?'],['MAMMA','TVINGADE MIG'],['VITT ÄR','INTE RENT'],['TITTA INTE','UPP!'],['KATT ÅT','ALLA'],['ARG','LAPP'],['TÄNK PÅ','LACKEN'],['']];
 S.forEach((lines,n)=>c.push({at:[n%5*204,Math.floor(n/5)*140,204,140],size:[1.02,.7],kind:'card',lines,n}));                               // 1–15: hand-painted signs
 ['STADEN ÄR INGEN TOALETT','NU ÄR DET SKITIGT NOG!','DUVANS DAG'].forEach((s,n)=>c.push({at:[0,420+n*70,1024,70],size:[n===2?4.6:4.4,.8],kind:'cloth',lines:[s],n})); // 16–18: banners
 ['MÅL','BILSALONG','STADSLOPPET','START'].forEach((s,n)=>c.push({at:[n%2*512,630+Math.floor(n/2)*64,512,64],size:[8,1],kind:'arch',lines:[s],n}));                // 19–22: on the arches
 for(let n=0;n<2;n++)c.push({at:[n*384,758,384,180],size:[9,4.2],kind:'screen',n});                                                       // 23, 24: the big screen, two pictures
 [1,7,13,42,99,303,747,112].forEach((s,n)=>c.push({at:[768+n%4*64,758+Math.floor(n/4)*46,64,46],size:[.3,.23],kind:'bib',lines:[String(s)],n})); // 25–32: runners
 [['EN ÄGARE','(EN DUVA)'],['DRAR 0,3','LIKNAR 3,0'],['RÖR EJ','LACKEN'],['999 000 KR','EXKL. TVÄTT']].forEach((lines,n)=>c.push({at:[768+n%2*128,850+Math.floor(n/2)*44,128,44],size:[1.5,.62],kind:'price',lines,n})); // 33–36
 return c;
})();
function signPicture(N){
 const cv=document.createElement('canvas');cv.width=cv.height=N;const g=cv.getContext('2d',{willReadFrequently:true}),hue=['#f4f1e6','#f5d94c','#b98d5a','#f4f1e6','#e98aa6','#a9d3e8'];
 // A pigeon in a few strokes, s wide, looking to the right.
 const bird=(x,y,s,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,s*.34,s*.2,.25,0,tau);g.fill();g.beginPath();g.ellipse(x+s*.27,y-s*.2,s*.12,s*.12,0,0,tau);g.fill();g.beginPath();g.moveTo(x+s*.12,y+s*.05);g.lineTo(x+s*.2,y-s*.26);g.lineTo(x+s*.38,y-s*.1);g.fill();g.beginPath();g.moveTo(x-s*.22,y-s*.12);g.lineTo(x-s*.62,y-s*.12);g.lineTo(x-s*.25,y+s*.14);g.fill();g.beginPath();g.moveTo(x+s*.37,y-s*.24);g.lineTo(x+s*.5,y-s*.17);g.lineTo(x+s*.36,y-s*.14);g.fill();};
 const words=(lines,w,h,px,c,room=.88)=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';let p=px;for(const s of lines){g.font=signFont(100,820);p=Math.min(p,room*w/g.measureText(s).width*100);}g.font=signFont(p,820);lines.forEach((s,k)=>g.fillText(s,w/2,h/2+(k-(lines.length-1)/2)*p*1.06+p*.05));};
 for(const c of signCells){if(!c.at)continue;const [x,y,cw,ch]=c.at,h=100,w=h*c.size[0]/c.size[1];
  g.save();g.scale(N/1024,N/1024);g.beginPath();g.rect(x,y,cw,ch);g.clip();g.translate(x,y);g.scale(cw/w,ch/h);
  if(c.kind==='card'){const paper=hue[c.n%6];g.fillStyle=paper;g.fillRect(0,0,w,h);g.fillStyle='rgba(60,40,20,.08)';for(let k=0;k<7;k++)g.fillRect(0,k*15+3*(k%3),w,3);
   if(c.n===14){bird(w/2-4,h/2+6,84,'#23262c');g.strokeStyle='#c1121f';g.lineWidth=9;g.beginPath();g.arc(w/2,h/2,42,0,tau);g.moveTo(w/2-30,h/2-30);g.lineTo(w/2+30,h/2+30);g.stroke();}
   else{g.translate(w/2,h/2);g.rotate((c.n%3-1)*.05);g.translate(-w/2,-h/2);words(c.lines,w,h,c.lines.length>1?39:52,['#1b1d22','#1b1d22','#1b1d22','#b3121d','#1b1d22','#17408f'][c.n%6]);}
  }else if(c.kind==='cloth'){g.fillStyle=['#efece2','#c8202c','#2450a0'][c.n];g.fillRect(0,0,w,h);if(c.n===2){for(const s of [-1,1])bird(w/2+s*w*.38,h*.56,74,'#f4f1e6');words(c.lines,w,h,72,'#f7d23c',.62);}else words(c.lines,w,h,66,c.n?'#fff':'#a5131f',.93);}
  else if(c.kind==='arch'){g.fillStyle=['#f4f1e6','#14171b','#17408f','#17408f'][c.n];g.fillRect(0,0,w,h);if(!c.n)for(let i=0;i<16;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#15171a':'#f4f1e6';for(const X of [0,w-200])if(i<8)g.fillRect(X+i*25,j*25,25,25);}words(c.lines,w,h,82,['#c1121f','#f2c230','#fff','#fff'][c.n],.6);}
  else if(c.kind==='screen'){const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,c.n?'#ff2d78':'#20106a');q.addColorStop(1,c.n?'#ff9a2a':'#0aa0c8');g.fillStyle=q;g.fillRect(0,0,w,h);g.globalAlpha=.25;for(let k=0;k<12;k++){g.fillStyle='#fff';g.beginPath();g.moveTo(w/2,h*.62);const a=k*tau/12+c.n*.26;g.lineTo(w/2+Math.cos(a)*200,h*.62+Math.sin(a)*200);g.lineTo(w/2+Math.cos(a+.24)*200,h*.62+Math.sin(a+.24)*200);g.fill();}g.globalAlpha=1;
   if(c.n)words(['ASFALT','OCH FJÄDER'],w,h,44,'#fff');else{bird(w/2-6,h*.56,104,'#fff');}}
  else if(c.kind==='bib'){g.fillStyle='#f7f6f0';g.fillRect(0,0,w,h);g.fillStyle='#17408f';g.fillRect(0,0,w,20);g.translate(0,10);words(c.lines,w,h,82,'#15171a');}
  else{g.fillStyle='#f4f1e6';g.fillRect(0,0,w,h);g.fillStyle='#c8102e';g.fillRect(0,0,w,9);g.translate(0,4);words(c.lines,w,h,40,'#15171a');}
  g.restore();}
 return new Uint8Array(g.getImageData(0,0,N,N).data.buffer);
}
const posters={data:new Float32Array(9*6*64),n:0,sent:0,vao:null,buf:null,progs:[],
 corner(p,n,u,v,glow){if((this.n+1)*9>this.data.length){const d=new Float32Array(this.data.length*2);d.set(this.data);this.data=d;}this.data.set([p[0],p[1],p[2],n[0],n[1],n[2],u,v,glow],this.n++*9);},
 // Cell number c on the four corners p (top left, top right, bottom right, bottom left, as it is read).
 sheet(c,p,glow=0,from=0,to=1){
  const [x,y,w,h]=signCells[c].at,e=.75,U=t=>(x+e+(w-2*e)*t)/1024,v0=(y+e)/1024,v1=(y+h-e)/1024,a=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]],b=[p[0][0]-p[3][0],p[0][1]-p[3][1],p[0][2]-p[3][2]];
  let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);
  const q=[[p[0],U(from),v0],[p[1],U(to),v0],[p[2],U(to),v1],[p[3],U(from),v1]];for(const k of [0,1,2,0,2,3])this.corner(q[k][0],n,q[k][1],q[k][2],glow);
 },
 // Upright, its middle at x,y,z and its face towards yaw. lean: how much it is tipped to the side.
 up(c,x,y,z,yaw,w,h,glow=0,lean=0){const s=Math.sin(yaw),k=Math.cos(yaw),q=Math.sin(lean),r=Math.cos(lean),P=(u,v)=>{const a=u*r-v*q,b=u*q+v*r;return [x-a*k,y+b,z+a*s];};this.sheet(c,[P(-w/2,h/2),P(w/2,h/2),P(w/2,-h/2),P(-w/2,-h/2)],glow);},
};
const POSTER_VS=`#version 300 es
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNor;layout(location=2) in vec3 aUV;uniform mat4 uVP;out vec3 vW,vN,vUV;
void main(){vW=aPos;vN=aNor;vUV=aUV;gl_Position=uVP*vec4(aPos,1.);}`;
const POSTER_FS=`#version 300 es
precision highp float;in vec3 vW,vN,vUV;out vec4 o;uniform sampler2D uSigns;
${LIGHT}
void main(){
 vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;
 vec3 c=texture(uSigns,vUV.xy).rgb;c*=c;
 if(vUV.z>0.)c*=vUV.z; // a screen shines by itself
 else{float nl=dot(n,uSun),sh=sunAt(vW+n*.06,nl>0.?n:-n);c*=skyLight(n,skyShare(vW,n))+uSunCol*(sh*(max(nl,0.)+.3*max(-nl,0.)));} // (some light comes through from behind)
 o=vec4(tone(fogged(c,vW)),1.);
}`;
const posterProgram=n=>posters.progs[n]||(posters.progs[n]=program(POSTER_VS,POSTER_FS,n)),paintSigns=()=>bindPicture(17,1024,1024,signPicture,gl.CLAMP_TO_EDGE);
let signsPainted=false;
function warmPosters(){posterProgram(gfx);paintSigns();signsPainted=true;} // done in the menu (main.js), so that it does not hitch in the middle of a flight
// For the rehearsal (gl.js): a scrap of a sign.
function posterTrial([x,y,z]){if(posters.n)return;for(const [a,b] of [[0,0],[1,0],[0,1]])posters.corner([x+a,y+b,z],[0,0,1],a,b,1);drawPosters(!signsPainted);posters.n=0;}
function drawPosters(trial){
 const q=posters;if(!q.n)return;const prog=posterProgram(gfx);
 if(!q.vao){q.vao=gl.createVertexArray();gl.bindVertexArray(q.vao);q.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q.buf);attribs([[0,3,0],[1,3,3],[2,3,6]],9,0);}
 gl.bindVertexArray(q.vao);gl.bindBuffer(gl.ARRAY_BUFFER,q.buf);gl.bufferData(gl.ARRAY_BUFFER,q.data.subarray(0,q.n*9),gl.DYNAMIC_DRAW);
 lightUniforms(prog);if(!trial)paintSigns();gl.uniform1i(prog.u.uSigns,17);gl.drawArrays(gl.TRIANGLES,0,q.n);gl.bindVertexArray(null);
}
// ---- What belongs to each event, every frame.
function drawEvent(){posters.n=0;for(const e of events)if(Math.abs(e.x-camera.x)<330&&Math.abs(e.z-camera.z)<330)propsOf(e);}
const near2=(x,z,r)=>(x-camera.x)**2+(z-camera.z)**2<r*r;
// A thin pole, and a sign on it that can be read from both sides.
function placard(c,x,y,z,yaw,w,h,lean,back='#8a6a45'){
 const s=Math.sin(yaw),k=Math.cos(yaw),q=Math.sin(lean),r=Math.cos(lean);ribbon([x,y-1.15,z],[x+q*1.2*k,y+.25,z-q*1.2*s],.022,rgb(back));
 posters.up(c,x+q*.9*k+s*.02,y+.35,z-q*.9*s+k*.02,yaw,w,h,0,lean);posters.up(c,x+q*.9*k-s*.02,y+.35,z-q*.9*s-k*.02,yaw+Math.PI,w,h,0,-lean);
}
// A banner between two poles, wavy, p to q, read from the side that yaw faces and from behind.
function streamer(c,p,q,y,h,yaw,wave=1){
 if((q[0]-p[0])*Math.cos(yaw)-(q[1]-p[1])*Math.sin(yaw)>0)[p,q]=[q,p]; // p is to the left as it is read
 const N=fast?6:12,s=Math.sin(yaw),k=Math.cos(yaw),at=(t,v,o)=>{const b=.13*wave*Math.sin(t*9-elapsed*4)*Math.sin(t*Math.PI),d=.1*Math.sin(t*Math.PI);return [mix(p[0],q[0],t)+s*(b+o),y+v-d,mix(p[1],q[1],t)+k*(b+o)];};
 for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N;posters.sheet(c,[at(a,h/2,.012),at(b,h/2,.012),at(b,-h/2,.012),at(a,-h/2,.012)],0,a,b);posters.sheet(c,[at(b,h/2,-.012),at(a,h/2,-.012),at(a,-h/2,-.012),at(b,-h/2,-.012)],0,1-b,1-a);}
}
const confettiPaint=['#e0452e','#f0c22e','#2f8fa0','#3c9a4c','#d0366f','#f4f1e6'].map(rgb);
// Bits of paper thrown up from x,y,z, t seconds ago: up in a bow, then fluttering down.
function confetti(x,y,z,t,n,seed,up=7,wide=3){
 if(t<0||t>5)return;if(fast)n>>=1;
 for(let k=0;k<n;k++){const a=hash(seed,k,1)*tau,r=wide*hash(seed,k,2),v=up*(.55+.6*hash(seed,k,3)),h=t<v/9?v*t-4.5*t*t:v*v/18-1.5*(t-v/9),Y=y+h;if(Y<.05)continue;
  const g=1-Math.exp(-t*2.2),f=Math.sin(t*5+k*2.1);M.box.add(x+Math.cos(a)*r*g+.25*f,Y,z+Math.sin(a)*r*g+.25*Math.cos(t*4+k),t*3+k,.11,.012+.05*Math.abs(f),.08,confettiPaint[k%6]);}
}
const own=e=>{const id='ev'+e.serial+':';return people.filter(h=>h.id.startsWith(id));};
function propsOf(e){
 const F=festMeshes,t=elapsed;
 if(e.kind==='konsert'){
  const z=e.z-13.6,hush=t<(e.hush||0)||e.fled;F.stage.add(e.x,0,z);F.desk.add(e.x-5.1,0,e.z+8.2);for(let k=-3;k<4;k++)F.fence.add(e.x+k*2.15,0,z+5.3);
  posters.up(hush?23:23+Math.floor(t*2.1)%2,e.x,4.35,z-2.9,0,9.2,4.2,1.7);
  if(!hush&&!fastest)pool(e.x,stageUp+.04,z-.2,0,6,2.9,[.5+.2*Math.sin(t*2.6),.34,.5-.2*Math.sin(t*2.6)]);
  const lamp=['#ff3a4a','#3a8bff','#ffd23a','#c04aff','#4affb0'].map(rgb);
  for(let k=0;k<7;k++){const x=e.x-5.2+k*1.73,on=!hush&&(k+Math.floor(t*4.2))%3<2,c=lamp[(k+Math.floor(t*1.05))%5];M.ball.add(x,6.8,z+3.1,0,.17,.13,.17,on?c:[.03,.03,.03],on?2:0);
   if(on&&!fastest){ // a beam that sweeps over the crowd
    const a=.6*Math.sin(t*1.4+k*1.1),tx=x+a*9,tz=z+9+4*Math.sin(t*.9+k*2),r=1.3,p=[x,6.8,z+3.1],n=[0,1,0],c0=c.map(v=>v*.2),c1=[0,0,0],ux=(camera.z-z)>0?1:-1;glow.smooth([p,[tx-r*ux,.1,tz],[tx+r*ux,.1,tz]],[n,n,n],[c0,c1,c1]);glow.smooth([p,[tx,.1,tz-r],[tx,.1,tz+r]],[n,n,n],[c0,c1,c1]);}}
  if(!hush&&!fastest)for(let k=0;k<5;k++){const a=(t*.13+k/5)%1;cloud(e.x-5+k*2.5+.8*Math.sin(t*.3+k),stageUp+.2+a*.9,z+1.6+a*2.4,.5+a*1.1,.17*(1-a)*Math.min(1,a*6),[.75,.78,.84]);}
  for(const s of [-1,1])confetti(e.x+s*5,stageUp,z+3,(t+e.serial)%11,34,Math.floor((t+e.serial)/11)*7+s,10,5);
 }else if(e.kind==='lopp'){
  const [x,z,yaw]=portal(e);F.portal.add(x,0,z,yaw,1,1,1,rgb('#1f4fa8'));const s=Math.sin(yaw),c=Math.cos(yaw);for(const [k,cell] of [[1,22],[-1,19]])posters.up(k>0?21:cell,x+s*.7*k,5.72,z+c*.7*k,yaw+(k>0?0:Math.PI),8.6,1.08);
  for(let k=0;k<7;k++)for(const side of [-1,1]){const [fx,fz]=onRoad(e,e.track-1-k*2.25,side*5.35);F.fence.add(fx,0,fz,yaw+Math.PI/2);}
  if(e.age*3.25>e.track-e.speed*6)confetti(x,6.2,z,(e.age*3.25-e.track+20)/3.25,60,e.serial,5,5);
 }else if(e.kind==='bilsalong'){
  const [x,z,yaw,k]=portal(e);F.portal.add(x,0,z,yaw,k,k,k,rgb('#14171b'));for(const s of [1,-1])posters.up(20,x,5.72*k,z+s*.7*k,s>0?0:Math.PI,8.6*k,1.08*k);
  for(let n=0;n<6;n++){const [X,Z,a]=showSpot(e,n);F.plate.add(X,0,Z,0,n?1:1.08,n?.4:.18,n?1:1.08);const u=a+.42,px=e.x+Math.cos(u)*10.4,pz=e.z+Math.sin(u)*10.4,face=Math.atan2(px-e.x,pz-e.z);ribbon([px,0,pz],[px,1.1,pz],.03,rgb('#7c8287'));for(const s of [0,1])posters.up(33+n%4,px+(s?-1:1)*.02*Math.sin(face),1.35,pz+(s?-1:1)*.02*Math.cos(face),face+s*Math.PI,1.5,.62);}
  for(let n=0;n<8;n++){const a=n*tau/8+tau/16,p=[e.x,6,e.z],q=[e.x+Math.cos(a)*15,3.2,e.z+Math.sin(a)*15],line=u=>[mix(p[0],q[0],u),mix(p[1],q[1],u)-1.2*Math.sin(u*Math.PI),mix(p[2],q[2],u)]; // pennants from the statue out to eight poles
   ribbon([q[0],0,q[2]],[q[0],3.3,q[2]],.045,rgb('#d9d6cf'));for(let i=0;i<9;i++){const A=line(.1+i/10),B=line(.1+(i+.8)/10),w=.12*Math.sin(t*3+i+n);dyn.tri(A,B,[(A[0]+B[0])/2+w,(A[1]+B[1])/2-.62,(A[2]+B[2])/2-w],confettiPaint[(i+n)%6]);}for(let i=0;i<6;i++)ribbon(line(i/6),line((i+1)/6),.012,rgb('#d9d6cf'));}
 }
 if(e.kind!=='demo'&&e.kind!=='parad'&&e.kind!=='konsert'&&e.kind!=='lopp')return;
 const crew=own(e),duva=e.kind==='parad'?giantAt(e):null;let left=null,right=null;
 for(const h of crew){
  if(!near2(h.x,h.z,fastest?90:170))continue;const down=scored.has(h.id),s=Math.sin(h.yaw),c=Math.cos(h.yaw);
  if(h.card){
   if(down||e.fled){const a=h.phase*3,p=(u,v)=>[h.x+.9+u*Math.cos(a)+v*Math.sin(a),.05+h.y,h.z+.4-u*Math.sin(a)+v*Math.cos(a)],cell=signCells[h.card].size;const [w,d]=[cell[0]/2,cell[1]/2];posters.sheet(h.card,[p(-w,-d),p(w,-d),p(w,d),p(-w,d)]);} // dropped
   else{const [x,z]=rightHand(h),bob=.09*Math.max(0,Math.sin(t*3.3+h.phase*.2));placard(h.card,x,2.42+bob,z,h.yaw,1.02,.7,.1*Math.sin(h.phase*5)+.05*Math.sin(t*2+h.phase));}
  }else if(h.horn&&!down)F.horn.add(h.x,h.y,h.z,h.yaw,1.25,1,1.2,rgb('#e9e6dc'));
  else if(h.brass&&!down&&!e.fled)F.horn.add(h.x,h.y,h.z,h.yaw,1,1,1,rgb('#d9a520'),-1);
  else if(h.guitar&&!down)F.guitar.add(h.x,h.y,h.z,h.yaw,1,1,1,rgb(h.phase>2?'#c8202c':'#2450a0'),-1);
  else if(h.staff&&!down){const up=1.6+.5*Math.abs(Math.sin(t*3)),[x,z]=rightHand(h);ribbon([x,1.1,z],[x+.15,1.1+up,z],.025,rgb('#c9a56a'));M.ball.add(x+.15,1.15+up,z,0,.08,.08,.08,rgb('#f2c230'),-1);}
  else if(h.flag&&!down){const [x,z]=rightHand(h);ribbon([x,.9,z],[x,3.9,z],.03,rgb('#5a3a22')); // a flag that waves: blue with a yellow cross
   const N=6,L=1.7,back=h.yaw+Math.PI+.35,S=Math.sin(back),C=Math.cos(back),at=(q,v)=>{const w=.16*q*Math.sin(t*6-q*5+h.phase);return [x+S*q*L+C*w,3.85-v-.1*q,z+C*q*L-S*w];},blue=rgb('#1f4fa8'),gold=rgb('#f2c230');
   for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N;for(const [v0,v1,col] of [[0,.42,i===2?gold:blue],[.42,.62,gold],[.62,1.05,i===2?gold:blue]])dyn.fan([at(a,v0),at(b,v0),at(b,v1),at(a,v1)],col);}}
  else if(h.drum&&!down)F.drum.add(h.x+s*.33,1.0,h.z+c*.33,h.yaw,1,1,1,rgb('#c8202c'));
  else if(h.bib&&!down&&near2(h.x,h.z,40)){const y=h.y+1.22+.03*Math.abs(Math.sin(t*11+h.phase));posters.up(24+h.bib,h.x+s*.2,y,h.z+c*.2,h.yaw,.3,.23);posters.up(24+h.bib,h.x-s*.19,y,h.z-c*.19,h.yaw+Math.PI,.3,.23);}
  if(h.string&&!down&&!e.fled){const [x,z]=rightHand(h),f=(h.string-1)%3-1,q=h.string<4?-1:1,Y=roadYaw(e),S=Math.sin(Y),C=Math.cos(Y);ribbon([x,1.7,z],[duva[0]+C*q*1.2+S*f*2,duva[1]-1.5,duva[2]-S*q*1.2+C*f*2],.012,rgb('#e9e6dc'));}
  if(h.confetti&&!down&&!e.fled)confetti(h.x,1.9,h.z,(t*.8+h.phase)%4,9,Math.floor((t*.8+h.phase)/4)*31+h.phase,5,1.6);
  if(e.kind==='demo'&&/:[23]$/.test(h.id))/:2$/.test(h.id)?left=h:right=h;
 }
 if(e.kind==='demo'){ // the big banner in front, between its two bearers, and another one at the back
  const yaw=roadYaw(e),ends=(s,a,b)=>[onRoad(e,e.s+s,a),onRoad(e,e.s+s,b)];
  if(!e.fled){const [p,q]=ends(e.len-.7,3.1,-1.2);if(left&&right&&!scored.has(left.id)&&!scored.has(right.id))streamer(16,p,q,1.18,.82,yaw);
   const [a,b]=ends(.2,-.95,2.85);streamer(17,a,b,3.1,.8,yaw+Math.PI);for(const v of [a,b])ribbon([v[0],.9,v[1]],[v[0],3.6,v[1]],.028,rgb('#8a6a45'));}
 }else if(e.kind==='parad'){const [x,y,z]=duva,yaw=roadYaw(e),up=e.fled?(t-e.fled)**1.6*1.8:0;if(up<60)F.duva.add(x,y+up,z,yaw+.06*Math.sin(t*.4),1,1,1,WHITE,-1); // let go, it takes off
  for(const q of e.mess||[])M.ball.add(x+q.u*Math.cos(yaw)+q.v*Math.sin(yaw),y+up+1.95*Math.sqrt(Math.max(0,1-(q.u/2.05)**2-(q.v/3.2)**2)),z-q.u*Math.sin(yaw)+q.v*Math.cos(yaw),yaw,q.r,.1,q.r*1.15,splatCol,gooMat);
  if(!e.fled){const [p,q]=[onRoad(e,e.s+3.4,2.95),onRoad(e,e.s+3.4,-1.05)];streamer(18,q,p,3.2,.85,yaw+Math.PI);for(const v of [p,q])ribbon([v[0],.9,v[1]],[v[0],3.7,v[1]],.028,rgb('#d9d6cf'));}}
}
