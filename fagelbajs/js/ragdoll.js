'use strict';
// The dead pigeon. Nobody steers it and nothing here says how it is to end up: it is a body with weight that goes on with the speed, the turn and the wingbeat it had when it crashed.
// The body is one solid thing with three balls in it to knock against the world with. On it hang small weights: the head on its neck, the tail, the feet, and on each side a wrist, a hand and
// a wingtip. All of them fall, are held back by the air, strike the street, walls, roofs, cars and branches, bounce, rub and pull at each other. Whatever one part gives another gets back.
// moveDoll() is called by advanceCrash() in game.js. dollPose() turns the result into the joints of the picture (pigeon.js), bodyFrame() says how the body is turned (render.js).
// Metres and seconds. The body weighs 1.
const DOLL={
 mid:[0,.068,-.03],          // where its weight sits, in the bird's own metres: right, up, forwards
 turn:[1/.036,1/.038,1/.009],// how easily it is turned over: nose up and down, round to a side, rolled along its own length
 rub:.8,bounce:.4,          // feathers against stone: how hard it is held back as it slides, and how much of a blow it bounces back with
 air:.006,plate:.022,        // how hard the air holds the body, and each part of an open wing that meets it flat
 loose:2.2,tight:1.35,       // how quickly the joints stop swinging (per second), and how far the neck lets the head go (radians)
 calm:.13                    // slower than this, and still for a moment, it is at rest (m/s)
};
const dollBalls=[[0,.085,.13,.135],[0,.05,-.12,.122],[0,.035,-.38,.066]]; // breast, belly, rump, and how thick each is
const neckAt0=[0,.2,.19],tailAt0=[0,.03,-.33],hipAt0=[0,-.05,-.15],backAt0=[0,.2,-.02],headUp=.44; // headUp: how steeply the neck rises, held straight (radians)
const reachOf=[.1655,.47,.17]; // from there to the middle of the head, towards the end of the tail and to the feet

// ---- How a wing is held, as places: wrist, hand and tip out from the shoulder, in the bird's own metres on its right side, the way holdWing() in pigeon.js draws it.
// e, w: how folded the elbow and the wrist are; f: swung forwards; a, s, t: how steeply arm, hand and tip slope upwards.
function wingPlaces(e,w,f,a,s,t){
 const h=mix(-.49,-1.26,e)+f,r=mix(.62,1.2,e)+f,m=mix(-.14,-1.65,w)+f,l=mix(-.37,-1.66,w)+f;
 const u=.21*Math.cos(h)+.3*Math.cos(r),x=.07+u*Math.cos(a),y=.165+u*Math.sin(a),z=.095+.21*Math.sin(h)+.3*Math.sin(r);
 const v=.17*Math.cos(m)+.25*Math.cos(l),X=x+v*Math.cos(s),Y=y+v*Math.sin(s),Z=z+.17*Math.sin(m)+.25*Math.sin(l),q=.33*Math.cos(l);
 return [[x,y,z],[X,Y,Z],[X+q*Math.cos(t),Y+q*Math.sin(t),Z+.33*Math.sin(l)]];
}
// The bird as it is this very moment, with all that is moving in it, let go of.
function limpDoll(b){
 const J=birdMoves(b),F=Array.from(bodyFrame()),v=forwardSpeed(),was=J.wings.map(W=>wingPlaces(W[0],W[1],W[5],W[2],W[3],W[4])),dir=J.spin.slice(),legs=J.legs,T=J.tail.slice();
 const d=.004,at=wingPhase;wingPhase+=beatRate(b)*b.flap*d;const next=birdMoves(b).wings.map(W=>wingPlaces(W[0],W[1],W[5],W[2],W[3],W[4]));wingPhase=at;birdMoves(b); // where the beat is taking the wings
 const D={R:F.slice(0,9),X:[0,0,0],V:[Math.sin(b.angle)*v,b.vy,Math.cos(b.angle)*v],W:[0,0,0],parts:[],wings:[],still:0,rest:false,touch:0,blow:0,thud:0,wet:0,leaf:null,head:[0,0,0],tail:[0,0],legs,o:[0,0,0]};
 for(let i=0;i<3;i++)D.X[i]=F[9+i]+F[i]*DOLL.mid[0]+F[3+i]*DOLL.mid[1]+F[6+i]*DOLL.mid[2];
 const roll=clamp(b.rollRate||0,-9,9),nose=clamp(b.pathRate||0,-6,6);for(let i=0;i<3;i++)D.W[i]=-roll*F[6+i]-nose*F[i]+(i===1?clamp(b.turn||0,-4,4):0);
 const add=(m,r,l,move)=>{const q={m,r,p:[0,0,0],v:[0,0,0],l};dollPlace(D,l,q.p);const c=q.p.map((x,i)=>x-D.X[i]),w=D.W;
  for(let i=0;i<3;i++)q.v[i]=D.V[i]+w[(i+1)%3]*c[(i+2)%3]-w[(i+2)%3]*c[(i+1)%3]+(move?D.R[i]*move[0]+D.R[3+i]*move[1]+D.R[6+i]*move[2]:0);D.parts.push(q);return q;};
 const a=Math.hypot(...dir),n=dir.map(x=>x/(a||1)),h0=[0,Math.sin(headUp),Math.cos(headUp)],k=n[1]*h0[1]+n[2]*h0[2],ca=Math.cos(a),sa=Math.sin(a);
 const hd=[(n[1]*h0[2]-n[2]*h0[1])*sa+n[0]*k*(1-ca),h0[1]*ca-n[0]*h0[2]*sa+n[1]*k*(1-ca),h0[2]*ca+n[0]*h0[1]*sa+n[2]*k*(1-ca)];
 add(.13,.075,neckAt0.map((x,i)=>x+hd[i]*reachOf[0]));
 add(.03,.03,[-Math.sin(T[3])*reachOf[1],tailAt0[1]-Math.sin(T[1])*reachOf[1],tailAt0[2]-Math.cos(T[1])*reachOf[1]]);
 add(.03,.025,[0,hipAt0[1]-Math.sin(legs)*reachOf[2],hipAt0[2]-Math.cos(legs)*reachOf[2]]);
 for(let k=0;k<2;k++){const s=k?1:-1,q=[.055,.03,.014].map((m,i)=>{const l=was[k][i],g=next[k][i];return add(m,.028,[s*l[0],l[1],l[2]],[s*(g[0]-l[0])/d,(g[1]-l[1])/d,(g[2]-l[2])/d]);});D.wings.push({s,q,e:0,w:0,f:0,a:0,h:0,t:0});}
 dollAngles(D);dollOrigin(D);return D;
}
// ---- Between the bird's own metres and the world's.
function dollPlace(D,l,out){const {R,X}=D,a=l[0]-DOLL.mid[0],b=l[1]-DOLL.mid[1],c=l[2]-DOLL.mid[2];for(let i=0;i<3;i++)out[i]=X[i]+R[i]*a+R[3+i]*b+R[6+i]*c;return out;}
function dollLocal(D,p,out){const {R,X}=D,a=p[0]-X[0],b=p[1]-X[1],c=p[2]-X[2];for(let i=0;i<3;i++)out[i]=R[i*3]*a+R[i*3+1]*b+R[i*3+2]*c+DOLL.mid[i];return out;}
function dollOrigin(D){dollPlace(D,noTurn,D.o);}
const noTurn=[0,0,0],dollTurn=[0,0,0];
// ---- Pushes. How a twist (x,y,z) turns the body: more easily round its own length than head over tail.
function twist(D,x,y,z){const R=D.R,I=DOLL.turn;let a=0,b=0,c=0;for(let k=0;k<3;k++){const t=(R[k*3]*x+R[k*3+1]*y+R[k*3+2]*z)*I[k];a+=R[k*3]*t;b+=R[k*3+1]*t;c+=R[k*3+2]*t;}dollTurn[0]=a;dollTurn[1]=b;dollTurn[2]=c;return dollTurn;}
function dollRoll(D,x,y,z){const R=D.R,far=x*x+y*y+z*z;if(far>.06){const k=Math.sqrt(.06/far);x*=k;y*=k;z*=k;} // (a small turn at a time: a large one in one go would stretch it)
 for(let k=0;k<9;k+=3){const a=R[k],b=R[k+1],c=R[k+2];R[k]+=y*c-z*b;R[k+1]+=z*a-x*c;R[k+2]+=x*b-y*a;}}
// A push at a place on the body, seen from its middle. h: for how long it has worked already (0: it only changes the speed).
function shove(D,rx,ry,rz,x,y,z,h){
 const t=twist(D,ry*z-rz*y,rz*x-rx*z,rx*y-ry*x),{X,V,W}=D;V[0]+=x;V[1]+=y;V[2]+=z;W[0]+=t[0];W[1]+=t[1];W[2]+=t[2];
 if(h){X[0]+=x*h;X[1]+=y*h;X[2]+=z*h;dollRoll(D,t[0]*h,t[1]*h,t[2]*h);}
}
// How easily the body gives way there, in that direction.
function gives(D,rx,ry,rz,x,y,z){const a=ry*z-rz*y,b=rz*x-rx*z,c=rx*y-ry*x,t=twist(D,a,b,c);return 1+a*t[0]+b*t[1]+c*t[2];}
const JERK=.03; // m: how much of a joint's error may turn into speed in one step
// Draws one of the weights towards a place t on the body, and the body as much the other way. s: how much of the way at once.
function tie(D,q,t,s,h){
 const x=t[0]-q.p[0],y=t[1]-q.p[1],z=t[2]-q.p[2],L=Math.hypot(x,y,z);if(L<1e-5)return;
 const X=D.X,rx=t[0]-X[0],ry=t[1]-X[1],rz=t[2]-X[2],P=s/(h*(1/q.m+gives(D,rx,ry,rz,x/L,y/L,z/L))),k=P/q.m,c=Math.min(1,JERK/L); // (a joint far out of place is put right at once, but does not get all of that as speed: it flew to pieces)
 q.v[0]+=x*k*c;q.v[1]+=y*k*c;q.v[2]+=z*k*c;q.p[0]+=x*k*h;q.p[1]+=y*k*h;q.p[2]+=z*k*h;shove(D,rx,ry,rz,-x*P*c,-y*P*c,-z*P*c,h/c);
}
// A bone between two weights: never longer than most, never shorter than least.
function bone(p,q,least,most,h){
 const x=q.p[0]-p.p[0],y=q.p[1]-p.p[1],z=q.p[2]-p.p[2],L=Math.hypot(x,y,z)||1e-6,off=L>most?L-most:L<least?L-least:0;if(!off)return;
 const k=off/(L*h*(1/p.m+1/q.m));const c=Math.min(1,JERK/Math.abs(off));for(const [o,w] of [[p,k/p.m],[q,-k/q.m]]){o.v[0]+=x*w*c;o.v[1]+=y*w*c;o.v[2]+=z*w*c;o.p[0]+=x*w*h;o.p[1]+=y*w*h;o.p[2]+=z*w*h;}
}
// ---- The joints. Each says where the weight may be, as near as possible to where it is, and draws it there.
const place0=[0,0,0],place1=[0,0,0],place2=[0,0,0];
function hold0(D,q,l,far,stiff,h){ // l: where it is in the bird's own metres; far: where it may be
 const off=Math.hypot(l[0]-far[0],l[1]-far[1],l[2]-far[2]);if(off>1e-4)tie(D,q,dollPlace(D,far,place2),stiff,h);
}
function wingJoints(D,W,h){
 const {s,q}=W,[A,H,T]=q,l=dollLocal(D,A.p,place0);l[0]*=s;
 const x=l[0]-.07,y=l[1]-.165,z=l[2]-.095,a=W.a=x>0||Math.abs(y)>.02?clamp(Math.atan2(y,x),-1.3,1.4):W.a,u=Math.max(.02,x*Math.cos(a)+y*Math.sin(a)),R=clamp(Math.hypot(u,z),.192,.434);
 const e=W.e=clamp((Math.acos(clamp((R*R-.1341)/.126,-1,1))-1.11)/1.35,0,1),b0=mix(-.49,-1.26,e),b1=mix(.62,1.2,e),f=W.f=clamp(Math.atan2(z,u)-Math.atan2(.21*Math.sin(b0)+.3*Math.sin(b1),.21*Math.cos(b0)+.3*Math.cos(b1)),-.75,.75);
 // The hand: how far it is folded back, and how it slopes.
 const g=dollLocal(D,H.p,place1);g[0]*=s;const X=g[0]-l[0],Y=g[1]-l[1],Z=g[2]-l[2],c=W.h=clamp(Math.atan2(Y,Math.max(X,.06)),Math.max(-1.45,a-1.15),Math.min(1.5,a+1.05)),v=Math.max(0,X*Math.cos(c)+Y*Math.sin(c));
 const w=W.w=clamp((f-.277-Math.atan2(Z,v))/1.379,0,1);
 const k=dollLocal(D,T.p,place2);k[0]*=s;W.t=clamp(Math.atan2(k[1]-g[1],Math.max(k[0]-g[0],.05)),c-.9,c+.9);
 const P=wingPlaces(e,w,f,a,W.h,W.t);for(const p of P)p[0]*=s;l[0]*=s;g[0]*=s;
 hold0(D,A,l,P[0],1,h);bone(A,H,.36,.417,h);hold0(D,H,g,P[1],.6,h);bone(H,T,.3,.33,h);bone(A,T,.52,.75,h);
 // What the tendons and the feathers want is not much: half folded, and all of it in one line.
 const N=wingPlaces(mix(e,.5,.5),mix(w,.35,.5),f*.5,a*.8,mix(W.h,a,.6),mix(W.t,W.h,.7));for(const p of N)p[0]*=s;
 tie(D,A,dollPlace(D,N[0],place2),22*h*h,h);tie(D,H,dollPlace(D,N[1],place2),30*h*h,h);tie(D,T,dollPlace(D,N[2],place2),150*h*h,h);
}
// The head, the tail and the feet: each on its stalk, which bends this far from where it points when it is held straight, and wants back there with that force.
function stalk(D,q,root,ux,uy,uz,long,most,back,h){
 const l=dollLocal(D,q.p,place0);let x=l[0]-root[0],y=l[1]-root[1],z=l[2]-root[2];const L=Math.hypot(x,y,z)||1;x/=L;y/=L;z/=L;
 const k=clamp(x*ux+y*uy+z*uz,-1,1),a=Math.acos(k);
 if(a>most){let sx=x-ux*k,sy=y-uy*k,sz=z-uz*k;const m=Math.hypot(sx,sy,sz)||1,c=Math.cos(most),s=Math.sin(most)/m;x=ux*c+sx*s;y=uy*c+sy*s;z=uz*c+sz*s;}
 place1[0]=root[0]+x*long;place1[1]=root[1]+y*long;place1[2]=root[2]+z*long;hold0(D,q,l,place1,1,h);
 place1[0]=root[0]+ux*long;place1[1]=root[1]+uy*long;place1[2]=root[2]+uz*long;tie(D,q,dollPlace(D,place1,place2),back*h*h,h);
}
function legJoint(D,q,h){
 const l=dollLocal(D,q.p,place0),y=l[1]-hipAt0[1],z=l[2]-hipAt0[2];let a=Math.atan2(-y,-z);if(a<-2)a+=tau;a=D.legs=clamp(a,-.4,2.2);
 place1[0]=0;place1[1]=hipAt0[1]-Math.sin(a)*reachOf[2];place1[2]=hipAt0[2]-Math.cos(a)*reachOf[2];hold0(D,q,l,place1,1,h);
 a=mix(a,.9,.5);place1[1]=hipAt0[1]-Math.sin(a)*reachOf[2];place1[2]=hipAt0[2]-Math.cos(a)*reachOf[2];tie(D,q,dollPlace(D,place1,place2),20*h*h,h);
}
// How it is held now, as the picture wants it.
function dollAngles(D){
 const h=dollLocal(D,D.parts[0].p,place0),x=h[0],y=h[1]-neckAt0[1],z=h[2]-neckAt0[2],L=Math.hypot(x,y,z)||1,uy=Math.sin(headUp),uz=Math.cos(headUp);
 const cx=(uy*z-uz*y)/L,cy=uz*x/L,cz=-uy*x/L,s=Math.hypot(cx,cy,cz),a=Math.atan2(s,(uy*y+uz*z)/L),k=s>1e-5?a/s:0;D.head[0]=cx*k;D.head[1]=cy*k;D.head[2]=cz*k;
 const t=dollLocal(D,D.parts[1].p,place0),b=Math.hypot(t[1]-tailAt0[1],t[2]-tailAt0[2])||1;D.tail[0]=Math.asin(clamp((tailAt0[1]-t[1])/b,-1,1));D.tail[1]=-Math.asin(clamp(t[0]/reachOf[1],-1,1));
}
// ---- What it knocks against. near: what there is within reach, looked up once a picture, so that a fall through empty air costs next to nothing.
const feeler={x:0,y:0,z:0},standing=[0,0,0],dollNear={solid:false,thing:false,frame:false,cars:[],tanks:[],boats:[],balls:[],trees:[]};
function lookRound(D,far){
 const [x,y,z]=D.X,N=dollNear,r=1+far,close=(o,m)=>Math.abs(o.x-x)<m+r&&Math.abs(o.z-z)<m+r;feeler.x=x;feeler.y=y;feeler.z=z;
 N.solid=!!(groundContact(feeler,r)||wallContact(feeler,r));N.thing=!!thingAt(x,y,z,Math.min(r,1.6));N.frame=!!(frameHit(x,y,z,r)||wheelHit(x,y,z,r));
 N.cars=y<13?cars.filter(c=>close(c,5.4)):[];N.tanks=y<5?tanks.filter(t=>close(t,4)):[];N.boats=y<3?boats.filter(q=>close(q,boatKinds[q.kind].long/2+1)):[];N.balls=y>3?balloons().filter(q=>close(q,6)&&Math.abs(q.y+7-y)<8+r):[];N.trees.length=0;
 if(y<14)for(let i=Math.floor((x-4)/tile);i<=Math.floor((x+4)/tile);i++)for(let j=Math.floor((z-4)/tile);j<=Math.floor((z+4)/tile);j++)for(const t of treesOf(block(i,j)))if(Math.abs(t[0]-x)<4+r&&Math.abs(t[1]-z)<4+r)N.trees.push(t);
}
// Everything that a ball of this size at p lies against: hit() is told which way is out, how deep in it is, how fast that thing moves, and how bouncy it is.
function touching(p,r,small,hit){
 const N=dollNear;feeler.x=p[0];feeler.y=p[1];feeler.z=p[2];
 if(N.solid){
  const g=groundContact(feeler,r);if(g&&!g.water)hit(g.n,g.depth,standing,1,g.n[1]>.6);
  if(g)feeler.y=p[1]+Math.max(0,g.depth)+.01;const w=g&&g.water?null:wallContact(feeler,r);if(w)hit(w.n,w.depth,standing,1,w.n[1]>.6);
 }
 for(const c of N.cars){const q=carContact(c,p[0],p[1],p[2],r);if(!q)continue;const v=c.parked||c.stopped||wrecks.has(c.id)?0:c.speed||0;hit(q.n,q.depth,v?[Math.sin(c.yaw)*v,0,Math.cos(c.yaw)*v]:standing,1.3,q.n[1]>.6);}
 for(const t of N.tanks){const s=Math.sin(t.yaw),c=Math.cos(t.yaw),dx=p[0]-t.x,dz=p[2]-t.z,u=dx*c-dz*s,v=dx*s+dz*c,d=[1.9+r-Math.abs(u),3.5+r-Math.abs(v),2.6+r-p[1]],m=Math.min(...d);if(m<0)continue;
  const a=Math.sign(u)||1,b=Math.sign(v)||1;hit(m===d[2]?[0,1,0]:m===d[0]?[a*c,0,-a*s]:[b*s,0,b*c],m,standing,1,m===d[2]);}
 for(const b of N.boats){const q=boatHit(b,p[0],p[1],p[2],r);if(q)hit(q.n,q.depth,standing,1,q.n[1]>.6);}
 for(const q of N.balls){const x=p[0]-q.x,y=p[1]-q.y-7,z=p[2]-q.z,d=Math.hypot(x,y,z)||1;if(d<5.5+r)hit([x/d,y/d,z/d],5.5+r-d,standing,2,false);}
 for(const [x,z,s] of N.trees){const dx=p[0]-x,dz=p[2]-z,d=Math.hypot(dx,dz)||1e-3;if(p[1]<2.6*s&&d<.2*s+r)hit([dx/d,0,dz/d],.2*s+r-d,standing,.8,false);} // (the trunk; the crown: see leaves)
 if(small)return;
 if(N.thing){const q=thingAt(p[0],p[1],p[2],r);if(q)hit(q.n,q.depth,standing,q.thing?.cloth?2.2:1,q.n[1]>.6);}
 if(N.frame){const q=frameHit(p[0],p[1],p[2],r)||wheelHit(p[0],p[1],p[2],r);if(q)hit(q.n,Math.min(q.depth,.2),standing,1,false);}
}
// One ball of the body against one thing: out of it, back with a share of the speed it came with, and held back along it by as much as it is pressed.
function strikeBody(D,ball,h){
 const at=dollPlace(D,ball,place0),R=ball[3];
 touching(at,R,false,(n,depth,v,bouncy,flat)=>{
  const {X,V,W}=D;X[0]+=n[0]*depth;X[1]+=n[1]*depth;X[2]+=n[2]*depth;at[0]+=n[0]*depth;at[1]+=n[1]*depth;at[2]+=n[2]*depth;
  const rx=at[0]-n[0]*R-X[0],ry=at[1]-n[1]*R-X[1],rz=at[2]-n[2]*R-X[2];let x=V[0]+W[1]*rz-W[2]*ry-v[0],y=V[1]+W[2]*rx-W[0]*rz-v[1],z=V[2]+W[0]*ry-W[1]*rx-v[2];
  const into=-(x*n[0]+y*n[1]+z*n[2]);D.touch=1;if(flat)D.flat=true;if(v!==standing)D.carried=true;if(into<=0)return;
  if(into>D.blow){D.blow=into;D.from=n;}
  const j=into*(1+(into>1.2?Math.min(.8,DOLL.bounce*bouncy):0))/gives(D,rx,ry,rz,n[0],n[1],n[2]);x+=into*n[0];y+=into*n[1];z+=into*n[2];
  const s=Math.hypot(x,y,z),k=s>1e-4?Math.min(DOLL.rub*j,s/gives(D,rx,ry,rz,x/s,y/s,z/s))/s:0;shove(D,rx,ry,rz,n[0]*j-x*k,n[1]*j-y*k,n[2]*j-z*k,0);
 });
}
function strikePart(D,q,small,h){
 touching(q.p,q.r,small,(n,depth,v,bouncy)=>{
  const p=q.p,u=q.v;p[0]+=n[0]*depth;p[1]+=n[1]*depth;p[2]+=n[2]*depth;let x=u[0]-v[0],y=u[1]-v[1],z=u[2]-v[2];const into=-(x*n[0]+y*n[1]+z*n[2]);if(into<=0)return;
  const j=into*(1+(into>1.5?.25*bouncy:0));x+=into*n[0];y+=into*n[1];z+=into*n[2];const s=Math.hypot(x,y,z),k=s>1e-4?Math.min(DOLL.rub*j,s)/s:0;
  u[0]+=n[0]*j-x*k;u[1]+=n[1]*j-y*k;u[2]+=n[2]*j-z*k;
 });
}
// ---- Air, leaves and water.
function dollAir(D,h){
 const {V,W,R,parts,wings}=D,v=Math.hypot(...V),k=Math.exp(-(DOLL.air*v+(D.touch?.25:0))*h),r=Math.exp(-(D.touch?2.6:.45)*h);for(let i=0;i<3;i++){V[i]*=k;W[i]*=r;}
 const flat=(q,nx,ny,nz,area)=>{const a=q.v[0]*nx+q.v[1]*ny+q.v[2]*nz,f=-a*Math.min(.4,area*Math.abs(a)*h/q.m);q.v[0]+=nx*f;q.v[1]+=ny*f;q.v[2]+=nz*f;};
 for(const w of wings){const open=1-.75*Math.max(w.e*.6,w.w),slopes=[w.a,w.h,w.t];
  for(let i=0;i<3;i++){const s=-w.s*Math.sin(slopes[i]),c=Math.cos(slopes[i]);flat(w.q[i],R[0]*s+R[3]*c,R[1]*s+R[4]*c,R[2]*s+R[5]*c,DOLL.plate*[1,1,.5][i]*open);}}
 flat(parts[1],R[3],R[4],R[5],.010);flat(parts[1],R[0],R[1],R[2],.003);
 // The joints are sluggish: what swings against the body soon goes with it.
 const c=1-Math.exp(-DOLL.loose*h),X=D.X;for(const q of parts){const rx=q.p[0]-X[0],ry=q.p[1]-X[1],rz=q.p[2]-X[2],x=(V[0]+W[1]*rz-W[2]*ry-q.v[0])*c,y=(V[1]+W[2]*rx-W[0]*rz-q.v[1])*c,z=(V[2]+W[0]*ry-W[1]*rx-q.v[2])*c;
  q.v[0]+=x;q.v[1]+=y;q.v[2]+=z;shove(D,rx,ry,rz,-x*q.m,-y*q.m,-z*q.m,0);}
}
// A crown of leaves is no wall: it takes the speed, and every branch on the way gives it a knock to a side. Where the branches are is always the same.
function leaves(D,h){
 const {X,V,W}=D;for(const [tx,tz,s,seed] of dollNear.trees){
  const cy=4.3*s*(.9+.25*seed),d=Math.hypot(X[0]-tx,X[1]-cy,X[2]-tz);if(d>2.05*s+.15)continue;
  const v=Math.hypot(...V),k=Math.exp(-(1.7+.6*v)*h);for(let i=0;i<3;i++){V[i]*=k;W[i]*=Math.exp(-1.2*h);}for(const q of D.parts)for(let i=0;i<3;i++)q.v[i]*=k;
  if(!D.leaf||Math.hypot(X[0]-D.leaf[0],X[1]-D.leaf[1],X[2]-D.leaf[2])>.62){const g=n=>hash(Math.floor(X[0]*7),n+Math.floor(X[1]*7)*8,Math.floor(X[2]*7))*2-1,f=.38*v+.5;if(D.leaf&&v>2)D.blow=Math.max(D.blow,Math.min(4.5,.3*v));D.leaf=X.slice();shove(D,.2*g(4),.15*g(5),.2*g(6),g(1)*f,(.45*g(2)+.25)*f,g(3)*f,0);}
 }
}
function afloat(D,h){ // it is lighter than water, and the water holds everything back
 let in_=0;const {X,V,W}=D;if(X[1]>WATER+1.6||!overWater(X[0],X[2]))return;
 for(const b of dollBalls){const p=dollPlace(D,b,place0),s=clamp((WATER+.03-p[1]+b[3])/(2*b[3]),0,1);if(!s)continue;in_+=s/3;const rx=p[0]-X[0],ry=p[1]-X[1],rz=p[2]-X[2],k=Math.min(.4,(3.2+1.5*Math.hypot(...V))*h)*s/3;
  shove(D,rx,ry,rz,-(V[0]+W[1]*rz-W[2]*ry)*k,s*gravity*h*.62-(V[1]+W[2]*rx-W[0]*rz)*k*1.6,-(V[2]+W[0]*ry-W[1]*rx)*k,0);}
 for(const q of D.parts)if(q.p[1]<WATER+.02){const k=Math.exp(-(7+Math.hypot(...q.v))*h);q.v[0]*=k;q.v[1]=q.v[1]*k+gravity*h*1.25*clamp((WATER+.02-q.p[1])*12,0,1);q.v[2]*=k;}
 if(in_){const r=Math.exp(-2.2*in_*h);W[0]*=r;W[1]*=r;W[2]*=r;D.touch=1;D.flat=true;if(!D.wet){D.wet=1;if(Math.hypot(...V)>3)D.splash=true;}}
}
// ---- Time goes by. dt: seconds of the fall; pin: the place in the world where a hawk holds it by the back, or null.
function moveDoll(D,dt,pin){
 if(D.rest||dt<=0)return;
 const v=Math.hypot(...D.V),n=Math.max(1,Math.ceil(dt*Math.max(240,v*9))),h=dt/n,{X,V,W,R,parts}=D;D.blow=0;D.carried=D.splash=D.flat=false;let near=false;
 if(!pin){lookRound(D,v*dt+gravity*dt*dt);const N=dollNear;near=N.solid||N.thing||N.frame||N.cars.length+N.tanks.length+N.boats.length+N.balls.length+N.trees.length>0;}
 for(let k=0;k<n;k++){
  V[1]-=gravity*h;for(const q of parts)q.v[1]-=gravity*h;
  dollAir(D,h);if(near&&dollNear.trees.length)leaves(D,h);if(!pin)afloat(D,h);
  const spin=Math.hypot(...W);if(spin>70)for(let i=0;i<3;i++)W[i]*=70/spin;
  for(let i=0;i<3;i++)X[i]+=V[i]*h;dollRoll(D,W[0]*h,W[1]*h,W[2]*h);for(const q of parts)for(let i=0;i<3;i++)q.p[i]+=q.v[i]*h;
  stalk(D,parts[0],neckAt0,0,Math.sin(headUp),Math.cos(headUp),reachOf[0],DOLL.tight,26,h);stalk(D,parts[1],tailAt0,0,0,-1,reachOf[1],.55,110,h);legJoint(D,parts[2],h);
  for(const w of D.wings)wingJoints(D,w,h);
  if(pin){const t=dollPlace(D,backAt0,place0),x=pin[0]-t[0],y=pin[1]-t[1],z=pin[2]-t[2],L=Math.hypot(x,y,z);if(L>1e-5){const rx=t[0]-X[0],ry=t[1]-X[1],rz=t[2]-X[2],P=1/(h*gives(D,rx,ry,rz,x/L,y/L,z/L));shove(D,rx,ry,rz,x*P,y*P,z*P,h);}for(let i=0;i<3;i++)W[i]*=Math.exp(-2.4*h);}
  // Square again: turned a little at a time, its axes would slowly go out of true.
  let l=Math.hypot(R[6],R[7],R[8]);R[6]/=l;R[7]/=l;R[8]/=l;l=R[3]*R[6]+R[4]*R[7]+R[5]*R[8];for(let i=0;i<3;i++)R[3+i]-=l*R[6+i];l=Math.hypot(R[3],R[4],R[5]);R[3]/=l;R[4]/=l;R[5]/=l;R[0]=R[4]*R[8]-R[5]*R[7];R[1]=R[5]*R[6]-R[3]*R[8];R[2]=R[3]*R[7]-R[4]*R[6];
  D.touch=0;if(near){for(const b of dollBalls)strikeBody(D,b,h);parts.forEach((q,i)=>strikePart(D,q,i>0,h));}
 }
 // At rest once nothing has moved for a while, and only then.
 const slow=Math.hypot(...V)+.12*Math.hypot(...W);D.still=D.flat&&!D.wet&&!D.carried&&slow<DOLL.calm*(1+D.still)?D.still+dt:0;if(D.still>.5){D.rest=true;V.fill(0);W.fill(0);for(const q of parts)q.v.fill(0);}
 dollAngles(D);dollOrigin(D);
}
// Into the joints of the picture. live: how much is left of how the living bird held itself, 1 at the crash and nothing a moment later.
function dollPose(D,J,live){
 for(let i=0;i<3;i++)J.spin[i]=mix(D.head[i],J.spin[i],live);
 J.tail[1]=mix(D.tail[0],J.tail[1],live);J.tail[3]=mix(D.tail[1],J.tail[3],live);J.legs=mix(D.legs,J.legs,live);J.toes=clamp(J.legs/1.1,0,1);
}
function dollWing(D,k,W,live){
 const w=D.wings[k],P=[w.e,w.w,w.a,w.h,w.t,w.f,0,0,clamp((w.t-w.h)*.25,-.12,.12),0,0,0,ease01((Math.min(w.e,w.w)-.6)/.4)];for(let i=0;i<13;i++)W[i]=mix(P[i],W[i],live);
}
