'use strict';
// ---- The white cap of those who have just finished school (lund/student.js). The figure that everybody shares has a cap already (folk.js); whoever has both a cap and trousers number 10 is a student (so is one with those trousers and nothing on the head: that cap is in the air), and then
// it is made wider and flat on top, with a black band and a black peak. Those in a dress keep their long hair under it, and the others wear a suit that is all of one colour.
const capCode=10<<6|3<<10,capTest='(w&8128)=='+capCode,suitTest='('+capTest+'||(w&8128)=='+(10<<6)+')';
for(const [a,b] of [
 ['bool bandsman=(w&8128)==4736;','bool bandsman=(w&8128)==4736,student='+suitTest+',capped='+capTest+';'],
 ['fin<4?head==fin:','fin<4?head==fin||student&&low>2&&fin==1+(w>>18&1):'],
 ['(slot==8||slot==12)&&low<3)c=LEGS[w>>6&15];','(slot==8||slot==12)&&low<3)c=student?iCol.rgb*.9:LEGS[w>>6&15];'],
 ['else if(slot==6){int k=(w*7>>4)&7;c=','else if(slot==6){int k=(w*7>>4)&7;c=student?low<1?vec3(.014):vec3(.66,.65,.61):'],
 ['else if(slot==7){if(head==4','else if(slot==7){if(capped){c=HAIR[w>>3&7];kind=3.;}else if(head==4'],
 ['else if(slot==9){c=EXTRA[w>>18&7];','else if(slot==9){c=student?vec3(.012,.012,.014):EXTRA[w>>18&7];'],
 ['  p=m+(p-m)*(head==4?','  float top=capped?p.y:0.;p=m+(p-m)*(head==4?'],
 [':vec3(1.04,1.04,1.05));}',':vec3(1.04,1.04,1.05));if(top>1.74){p.xz=m.xz+(p.xz-m.xz)*(top>1.78?2.35:1.42);p.y=top>1.795?1.824:top>1.78?1.815:1.782;}}'],
])VS=inPlace(VS,a,b);
for(const [a,b] of [
 ['float slot=vS.x,kind=vS.y,ao=vS.z,spec=0.,shine=20.,nv=max(dot(n,v),0.),rim=1.-nv;',`float slot=vS.x,kind=vS.y,ao=vS.z,spec=0.,shine=20.,nv=max(dot(n,v),0.),rim=1.-nv;
 if(slot>6.5&&slot<7.5&&vL.y>1.7&&(int(vSeed+.5)&8128)==${capCode}){c=vL.y>1.737?vec3(.8,.79,.75):vec3(.012,.012,.014);kind=5.;ao=1.;}`],
 ['  else if(r<.13)c=mix(c,min(c.r',`  else if(${suitTest}){if((w>>13&3)<1&&slot<2.5){float gap=.012+.062*smoothstep(1.02,1.45,q.y);vec3 s=mix(vec3(.7,.7,.68),(w>>18&1)==1?vec3(.03,.06,.25):vec3(.3,.02,.03),1.-smoothstep(.014,.014+fw.x,x));c=mix(c,s,front*(1.-smoothstep(gap,gap+fw.x,x)));}} // a white shirt and a tie
  else if(r<.13)c=mix(c,min(c.r`],
])FS=inPlace(FS,a,b);
