'use strict';
// The houses in Lund that everybody knows, built by hand instead of from the map. Each one: the houses of the map that it stands instead of, what the bird meets (solids), and how it is drawn.
// solidOf(ring,eave,rise,shape) makes a body with an upright wall round it: ring is [x,z, x,z…] against the clock seen from above. shape 'flat', 'tent' (all sides lean in to one point) or
// 'ridge' (four corners; the ridge runs from the middle of the second side to the middle of the last one).
const lundSolids=[];
function solidOf(ring,eave,rise=0,shape='flat',at=null){
 const n=ring.length/2,p=Float32Array.from(ring),xs=[],zs=[],tops=[],tris=[];for(let k=0;k<n;k++){xs.push(p[k*2]);zs.push(p[k*2+1]);tops.push(p[k*2],p[k*2+1],0);}
 const mid=(a,b)=>[(p[a*2]+p[b*2])/2,(p[a*2+1]+p[b*2+1])/2];let gable=0;
 if(shape==='tent'){const c=at||[xs.reduce((a,b)=>a+b)/n,zs.reduce((a,b)=>a+b)/n];tops.push(c[0],c[1],rise);for(let k=0;k<n;k++)tris.push(k,(k+1)%n,n);}
 else if(shape==='ridge'){tops.push(...mid(1,2),rise,...mid(3,0),rise);tris.push(0,1,4,0,4,5,2,3,5,2,5,4);gable=tris.length;tris.push(1,2,4,3,0,5);}
 else for(let k=2;k<n;k++)tris.push(0,k-1,k); // (a flat one has to bulge outwards everywhere)
 const h={id:90000+lundSolids.length,made:true,eave,rise,roof:3,wall:14,paint:'#8f8b80',lid:[.3,.3,.3],ends:[n],ring:p,shared:new Uint8Array(n),tops:Float32Array.from(tops),faces:shape==='flat'?null:[],tris:Uint16Array.from(tris),gable:gable||tris.length,share:.5,
  x0:Math.min(...xs),z0:Math.min(...zs),x1:Math.max(...xs),z1:Math.max(...zs)};
 lundSolids.push(h);return h;
}
const lundMarks=[]; // {name, instead: [numbers of houses], build(kit)} (see kit in lund/hus.js)
lundMarks.push({name:'perrongtak',instead:[1972,1973,1974,1938,1939,1940,1945,1946,1947,1948,1949,1950,1953,1954,1955,1956,1957,1958,173,176,177,1951,1970,1971,1993,1994,1995,1996,1997,1998,1999,2000,2001,2002,2003,2005],build(){}}); // (the roofs, stairs and bridges of the station are built in lund/tag.js)
