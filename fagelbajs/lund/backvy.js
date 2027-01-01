'use strict';
// ---- The hills as they are seen and flown over (lund/backar.js has their shape). What is worked out on the flat map and then shown on the screen has to be lifted too: what is in view, and
// where the signs and the ring are put.
{const old=inView;inView=(x,y,z,r)=>old(x,y+hills.rise(x,z)-hills.here(),z,r*1.04+.1);} // (a wide thing is a little higher at one end)
{const old=cameraPoint;cameraPoint=p=>old([p[0],p[1]+hills.rise(p[0],p[2])-hills.here(),p[2]]);}
// The bird knows nothing of the ground: flying level it keeps its true height, so a slope comes up to meet it or falls away below.
{const old=flyBird;flyBird=(b,dt,input)=>{const was=hills.rise(b.x,b.z);old(b,dt,input);const d=hills.rise(b.x,b.z)-was;b.y-=d;if(b.level)b.level-=d;};}
{const old=groundUnder;groundUnder=(b,ahead)=>old(b,ahead)+hills.rise(b.x+Math.sin(b.angle)*ahead,b.z+Math.cos(b.angle)*ahead)-hills.rise(b.x,b.z);} // (for the warning in a dive: uphill there is less room)
// ---- The ground as a net: the triangles that the heights are made of, and a rim that goes on far out past the map. Only the squares that are in view are drawn.
{
 const {x0,z0,step,w,h}=hills,far=2200,X=i=>i<0?x0-far:i>=w?x0+(w-1)*step+far:x0+i*step,Z=j=>j<0?z0-far:j>=h?z0+(h-1)*step+far:z0+j*step,V=[],I=[],parts=[],N=8,row=w+2,GAP=6*N*N*6; // (GAP: up to six squares out of view are drawn along with the rest, since 770 triangles without a pixel cost less than one more call)
 for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++)V.push(X(i),0,Z(j));
 for(let a=-1;a<w;a+=N)for(let b=-1;b<h;b+=N){const c={from:I.length,n:0},i1=Math.min(a+N,w),j1=Math.min(b+N,h);
  for(let i=a;i<i1;i++)for(let j=b;j<j1;j++){const k=(j+1)*row+i+1;I.push(k,k+1,k+row+1,k,k+row+1,k+row);}
  c.n=I.length-c.from;c.x=(X(a)+X(i1))/2;c.z=(Z(b)+Z(j1))/2;c.r=Math.hypot(X(i1)-X(a),Z(j1)-Z(b))/2+4;parts.push(c);}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);gl.bindVertexArray(null);
 const old=bindGround;bindGround=()=>{
  old();gl.uniform4f(progGround.u.uCentre,camera.x,1,camera.z,0);gl.bindVertexArray(vao);let from=-1,to=0;const lay=()=>{if(from>=0)gl.drawElements(gl.TRIANGLES,to-from,gl.UNSIGNED_SHORT,from*2);};
  for(const c of parts){if(!inView(c.x,0,c.z,c.r))continue;if(from>=0&&c.from-to<=GAP){to=c.from+c.n;continue;}lay();from=c.from;to=from+c.n;}lay();gl.bindVertexArray(quadVao);};
}
