'use strict';
// How the ordinary houses of Lund are dressed: how old each one looks, what it is painted with, and the fronts themselves. lund/hus.js builds them.
// Four kinds of house: 1 the low ones in the lanes (small panes, coloured doors, some half-timbered), 2 those from around 1900 (tall windows with mouldings, stone below),
// 3 those from the thirties to the sixties (wide windows, balconies, hardly any ornament), 4 newer ones (bands of glass). 0: sheds, landmarks and the like, which keep facade() of the ordinary game.
const lundLook=(()=>{
 const lanes=(()=>{ // where the oldest streets run
  const seen=new Set(),names=/Adelg|Hjortg|Tomegap|Annegatan|Magle|Grönegatan|Gråbröder|Winstrup|Råbyg|Östra Mårtens|Västra Mårtens|Tvärgatan|Vårfru|Kilian|Algatan|Kyrkogata|Norrgatan|Fiskareg|Kattesund|Bytare|Krafts|Stäket|Paradis|Skolgatan|Landsdom|Bankgatan/;
  for(const s of LUND.streets)if(names.test(s.name)&&s.name!=='Kyrkogatan')for(let k=2,l=s.line;k<l.length;k+=2){const n=Math.ceil(Math.hypot(l[k]-l[k-2],l[k+1]-l[k-1])/4);for(let q=0;q<=n;q++)seen.add(Math.round(mix(l[k-2],l[k],q/n)/6)+','+Math.round(mix(l[k-1],l[k+1],q/n)/6));}
  return (x,z,far=2)=>{const a=Math.round(x/6),b=Math.round(z/6);for(let i=-far;i<=far;i++)for(let j=-far;j<=far;j++)if(seen.has((a+i)+','+(b+j)))return true;return false;};})();
 // The colours. The map gives each house one of 24 rough ones and the photo from the air the colour of its roof; here they become what brick, limewash and clay really look like
 // when the sun of the game is on them.
 const list=s=>s.split(' ').map(c=>rgb('#'+c)),red=list('895c4c 805546 926656 7a5144 976c5a 8a5b4d'),dark=list('784f41 805546 6f4a3d 885c4c'),warm=list('976f5c 9d7762 8f6a58'),pale=list('b8a274 b09a6c c0ae85 aa956c c3b38c');
 const dyes={'#a8483a':red,'#9c4a38':dark,'#8a4636':dark,'#b35a40':warm,'#c9a35e':pale,'#f2efe6':list('dcd8cc d6d1c3 dfdacb'),'#efe9dc':list('d9d3c4 d3ccba'),'#ebe3d2':list('d8cfba d2c6ae'),'#e2d2b0':list('d6c6a2 d0bd97'),'#d9c08e':list('ccb485 c6ab78 d1bd90'),'#d8b57a':list('c6a873 bfa06c'),
  '#e6d9a8':list('d3c598 d6cba6'),'#dfc6b2':list('d3b09c cda593 d8bdab'),'#d09a74':list('b98f74 be987e'),'#c98a6a':list('b1866f b88f7a'),'#7a3b30':list('6b4138 633b33 72473c'),'#cfd0c4':list('bcbdb1 b3b6ac'),'#b9bfae':list('a9ae9f b0b2a2 a3aaa3'),'#c6b4a0':list('b8a792'),'#a9a49a':list('9d988e'),'#b7b2a6':list('aca79b a5a196')};
 const clay=list('a56f58 ad775d 9c6652 94634f b28066 8a5c4b a87052'),infill=list('d9d2c0 d3bd8a dcd6c8 cfae78'),tint=(c,d)=>c.map(v=>v*d),grey=c=>c[0]*.3+c[1]*.55+c[2]*.15;
 const tame=c=>{const g=grey(c),over=c[0]/Math.max(g,.01);return over<2?c:c.map((v,k)=>mix(v,g*[1.5,.86,.62][k],.75));}; // (brick is never as red as one remembers it)
 function look(h){
  const R=k=>hash(h.id,k,53),old=h.x0>-330&&h.x1<475&&h.z0>-610&&h.z1<150,x=(h.x0+h.x1)/2,z=(h.z0+h.z1)/2,lane=old&&lanes(x,z,3),size=(h.x1-h.x0)*(h.z1-h.z0),real=!!h.faces,share=Math.floor(h.share*1024)/1024;
  let age=h.wall>2?0:real?h.eave<8.4&&size<900?(old||R(1)<.45&&h.wall!==1?1:3):old||h.wall===0?(R(1)<.72?2:3):(R(1)<.35?2:3):h.wall===2?4:h.eave<4.4?3:old&&h.wall===0&&R(1)<.5?2:R(1)<.55?3:4;
  let wall=h.wall,paint=dyes[h.paint]?dyes[h.paint][Math.floor(R(2)*dyes[h.paint].length)]:rgb(h.paint);paint=tint(paint,.92+.16*R(3));
  const timber=age===1&&lane&&h.eave<7.6&&size<420&&R(4)<.36;if(timber){wall=R(5)<.42?1:0;paint=wall?red[Math.floor(R(6)*red.length)]:infill[Math.floor(R(6)*infill.length)];}
  // The roof. What the photo knows is how light it is; what clay, sheet metal and felt look like, we know.
  const seen=h.lid.map(v=>v**2.2),l=grey(seen);let lid=seen,roof=h.roof;
  if(real&&age&&(roof===ROOF.black&&h.id!==0&&R(15)<(old?.68:.3)||roof===ROOF.grey&&R(15)<(old?.5:.2)||roof===ROOF.copper&&size<420&&R(15)<.7))roof=ROOF.tiles;else if(real&&age&&roof===ROOF.copper&&size<420)roof=ROOF.black; // (what is dark in the photo is mostly old tiles, and small houses have no roofs of copper)
  if(roof===ROOF.tiles){const c=clay[Math.floor(R(7)*clay.length)],k=clamp(l/.17,.6,1.1)*.78;lid=c.map((v,q)=>v*k/[.7,.56,.5][q]);if(l<.09&&R(8)<.45)lid=lid.map((v,q)=>mix(v,[.17,.165,.16][q],.6));}
  else if(roof!==ROOF.copper||!real){const w=roof===ROOF.grey?.4:.25,k=roof===ROOF.grey?.74:1;lid=seen.map((v,q)=>k*mix(l*[1.05,1,.94][q],v,w*(q===2?.5:1)));}
  const steep=real&&h.rise>2.5,ends=wall===1&&steep&&!timber&&(age===1&&old&&R(9)<.3||age===2&&R(9)<.34);
  return {age,wall,paint,lid,roof,timber,share,steps:ends,lane,old,
   dormers:!age||!steep||roof<2?0:age===1?(R(10)<.62?R(11)<.36?1:2:0):age===2?(R(10)<(size>380?.95:.72)?R(11)<.3?1:2:0):R(10)<(size>380?.5:.2)?1:0,front:age===1&&!timber&&steep&&h.eave<7.8&&R(12)<.2,lights:age&&real&&R(13)<(size>380?.85:.5),
   vines:age&&age<4&&!timber&&R(14)<(old?.16:.1)};
 }
 return Object.assign(look,{lanes,tame});
})();
// How the windows of a wall are laid out: how many side by side, how far apart, and where the first one begins. front() below counts in the same way.
const lundBays=(w,age,s)=>{let bay=age<2?2.05+s*7%1*.6:age<3?1.95+s*7%1*.55:age<4?3+s*7%1*.8:3.3+s*7%1*.5;const cnt=Math.max(1,Math.floor((w-.8)/bay));bay=Math.min((w-(age>3?0:.7))/cnt,bay*1.22);return {cnt,bay,m:(w-cnt*bay)/2,every:age<2||age>2?4:5,first:Math.floor(s*16)};};
// The fronts, for walls that may stand in any direction: u runs along the wall, y up, and the light and the eye are given as the wall sees them (gSun, v).
// vWho: which wall, what sort of surface, the age and 8 times what else there is (1 half-timbered, 2 shops, 4 no windows, 8 a dormer, 16 vines), and how high the gable over it is, in eighths of a metre.
const LUND_FRONT=`uniform float uReach; // how far off the things that stick out are drawn: beyond that they are painted on
vec3 front(vec3 base,inout vec3 n,vec3 v,float far,vec3 dl,out float spec,out vec3 em){
 spec=0.;em=vec3(0.);
 float code=floor(vSeed),s=vSeed-code,bits=floor(vWho.z*.125),age=vWho.z-bits*8.,rise=vWho.w*.125,house=floor(s*997.),side=house+vWho.x*17.;
 bool brick=mod(code,16.)>.5&&mod(code,16.)<1.5,timber=mod(bits,2.)>.5,shops=mod(bits,4.)>1.5,blind=mod(bits,8.)>3.5,dormer=mod(bits,16.)>7.5,vines=bits>15.5,gable=rise>.05&&!dormer,flatTop=code<32.&&!gable;
 float u=vL.x,w=vS.x,y=vL.y,H=vS.y,top=H-y,dn=max(v.z,.12),r1=fract(s*7.),r2=fract(s*13.),r3=fract(s*29.),r4=fract(s*41.),r5=fract(s*53.);vec2 px=dl.xy;
 vec3 white=vec3(.55,.53,.48),stone=mix(base,vec3(.46,.445,.41),.6),trim=brick?(r4<.4?stone:base*.72):r4<.6?white:base*1.25+.02,wall=base;
 // Where in which cell we are, and where the opening in it is: from lo to hi.
 float bay,cnt,m,hw,loft=y-H+.8;bool attic=gable&&loft>0.,has=!blind;vec2 cs,q,f,id,p,lo,hi,panes=vec2(2.,1.);
 if(dormer){cnt=max(1.,floor(w/1.45));bay=w/cnt;m=0.;cs=vec2(bay,H);q=vec2(u,y)/cs;f=px/cs;id=floor(q);p=(q-id)*cs;id.y=7.;hw=cnt>1.5?.46:bay*.5-.17;lo=vec2(bay*.5-hw,cnt>1.5?.62:.2);hi=vec2(bay*.5+hw,min(H-.16,lo.y+1.35));panes.y=2.;has=top>0.;}
 else{
  bay=age<1.5?2.05+r1*.6:age<2.5?1.95+r1*.55:age<3.5?3.+r1*.8:3.3+r1*.5;cnt=max(1.,floor((w-.8)/bay));bay=min((w-(age>3.5?0.:.7))/cnt,bay*1.22);m=(w-cnt*bay)*.5;
  cs=vec2(bay,3.1);q=vec2(u-m,y)/cs;f=px/cs;id=floor(q);p=(q-id)*cs;
  bool band4=age>3.5&&r2<.55;hw=age<1.5?.47+.08*r2:age<2.5?.55:age<3.5?.95:band4?bay*.5-.04:.66;lo.y=age<1.5?.98:age<2.5?.78:age<3.5?1.02:band4?1.08:.3;hi.y=age<1.5?2.3:age<2.5?2.66:2.4;
  if(age>1.5&&age<2.5&&top<3.9)hi.y=2.38;if(age>2.5&&age<3.5){float small=step(mod(id.x+floor(s*8.),3.),.5)*(1.-smoothstep(.4,1.,f.x));hw=mix(.95,.4,small);lo.y+=.32*small;}
  panes=age<1.5?vec2(2.,3.):age<2.5?vec2(2.,1.):age<3.5?vec2(hw>.6?3.:1.,1.):vec2(band4?3.:2.,1.);
  if(attic){ // up in the gable the windows stand round the middle, as many as there is room for
   float row=loft<3.3?0.:1.,a=row<.5?min(hw,.5):.33;hi.y=row<.5?2.42:4.5;lo.y=row<.5?1.2:3.72;bay=clamp(bay,1.5,1.9);float room=(1.-(hi.y-.8)/rise)*w-.75,k=room<2.*a?0.:min(floor((room-2.*a)/bay)+1.,row<.5?4.:1.),x=u-w*.5+k*.5*bay;
   if(k<.5&&row<.5){a=.27;lo.y=.8+rise*.34-.3;hi.y=lo.y+.62;k=rise>1.7&&w>3.4?1.:0.;x=u-w*.5+.5*bay;panes=vec2(2.);} // a low one: a small square under the ridge
   hw=a;cs.x=bay;q.x=x/bay;f.x=px.x/bay;id=vec2(floor(q.x)+40.,8.+row);p=vec2(x-floor(q.x)*bay,loft);has=has&&x>0.&&x<k*bay;if(age>1.5)panes.y=1.;
  }else has=has&&u>m&&u<w-m&&(top>.8||flatTop&&top>.5);
  lo.x=bay*.5-hw;hi.x=bay*.5+hw;
 }
 bool low=!dormer&&!attic&&y<3.1,door=low&&has&&mod(id.x+floor(s*16.),age>1.5&&age<2.5?5.:4.)<.5,shop=low&&has&&shops,floors3=H>9.,
  french=has&&!low&&!attic&&!dormer&&floors3&&top>.8&&(age>2.5?r5<.62&&mod(id.x+floor(s*8.)+1.,3.)<.5:age>1.5&&r5<.4&&abs(id.x-floor(cnt*.5))<.5&&id.y<1.5);
 float deep=timber||age>2.5?.1:.17;
 if(french){lo.y=.1;if(age>2.5)hw=.8,lo.x=bay*.5-hw,hi.x=bay*.5+hw,panes.x=2.;}
 if(shop){lo=vec2(.16,.42);hi=vec2(bay-.16,2.42);panes=vec2(door?1.:2.,1.);deep=.2;if(door){lo=vec2(bay*.5-.5,.04);}}
 else if(door){lo=vec2(bay*.5-(age<1.5?.5:age<2.5?.68:.55),.12);hi=vec2(bay*.5-lo.x+bay*.5,age<1.5?2.4:age<2.5?2.72:2.4);deep=age<1.5?.12:.3;}
 float sn=gSun.z,drop=sn>.02?min(gSun.y/sn,3.5):.8,dark=sn>.02?.55:.22; // how far down a ledge throws its shade, and how deep it is
#define ROW(e) band(q.x-(lo.x-(e))/bay,(hi.x-lo.x+2.*(e))/bay,f.x)
 // ---- What the wall is made of.
#if LEVEL==0
 float near=1.-smoothstep(45.,130.,far),n1=vnoise(vec2(u,y)*.47+house),n2=vnoise(vec2(u*2.6,y*.15)+house*1.3),dirt=smoothstep(.42,.85,n2);
 if(brick)wall=bricks(base,vec2(u,y),px)*(.86+.28*n1);
 else{ // plaster: it fades in metres, has a grain, and here and there a piece that has been mended
  wall*=.87+.26*n1;if(near>0.){float e=.012+.25*max(px.x,px.y);wall*=1.+.15*near*(noiseAt(vec2(u,y)*6.5)-.5);wall*=1.+.12*near*(smoothstep(.71-e,.71+e,n1)-smoothstep(.8-e,.8+e,n1));}}
#else
 if(brick)wall=base*.82+vec3(.02,.019,.017);
#endif
 if(dormer)wall=r3<.55?white*.95:mix(white,base,.7);
 else if(timber){ // a frame of timber: posts at every cell and beside every window, beams under and over them, and struts at the corners
  float t=.16,up;vec3 tar=r3<.45?vec3(.075,.05,.034):r3<.6?vec3(.024,.022,.021):r3<.78?vec3(.12,.043,.03):vec3(.085,.095,.082);
  if(gable&&top<.08){float k=max(2.,floor(w/1.2+.5));up=band(u/w*k+t*.5/w*k,t/w*k,px.x/w*k);up=max(up,band((loft-.62)/1.18,t/1.18,px.y/1.18));}
  else{
   up=max(band(q.x+t*.5/bay,t/bay,f.x),max(band(q.x-(lo.x-t)/bay,t/bay,f.x),band(q.x-hi.x/bay,t/bay,f.x)))*step(m-t,u)*step(u,w-m+t);
   up=max(up,max(cover(p.y,y<3.1?.36:-.02,y<3.1?.56:.2,px.y),max(cover(p.y,(door?.98:lo.y)-t,door?.98:lo.y,px.y),cover(p.y,door?2.3:hi.y,(door?2.3:hi.y)+t,px.y))));
   up=max(up,max(cover(min(u,w-u),-1.,t+.05,px.x),cover(top,-1.,.24,px.y)));
   if(!attic){float x=min(u,w-u),k=clamp((p.y-.4)/2.4,0.,1.);up=max(up,cover(abs(x-mix(m+lo.x-.05,.15,k)),-1.,t*.55,px.x)*step(.4,p.y)*step(m+lo.x,m+bay*.45)*step(x,m+lo.x));}
  }
  wall=mix(wall,tar,up);
 }
 // ---- What is laid on it.
 if(!dormer){
  if(age<1.5&&!timber){ // the lanes: a moulding under the eaves, and sometimes flat pillars at the corners
   if(r3<.35)wall=mix(wall,trim,cover(min(u,w-u),-1.,.42,px.x)*step(y,H));
   if(H>5.)wall=mix(wall,trim*.92,cover(y,3.02,3.16,px.y)*step(r2,.5));
   if(!gable)wall=mix(wall,trim,under(top,.34,px.y));
#if LEVEL==0
   if(!gable){wall*=1.-dark*cover(top,.34,.34+.22*drop,px.y);if(brick)wall*=1.-.5*cover(top,.34,.46,px.y)*band(u/.26,.5,px.x/.26)*near;}
#endif
  }else if(age>1.5&&age<2.5){ // around 1900: stone below, a moulding at every floor or two, corner stones and a heavy cornice
   vec3 foot=brick?mix(stone,base,.25):r2<.4?vec3(.24,.225,.2):r2<.7?base*.72:stone;
#if LEVEL==0
   foot*=(.87+.26*n1)*(1.-.34*(1.-(1.-band(y/.42,.09,px.y/.42))*(1.-band(u/.9+.5*mod(floor(y/.42),2.),.03,px.x/.9)))*(1.-smoothstep(.06,.22,px.y)));
#endif
   wall=mix(wall,foot,under(y,3.1,px.y));
   float b=gable?-9.:top-(H>9.?3.7:-9.),c=y-3.1,line=max(cover(c,0.,.24,px.y),cover(abs(b),-1.,.09,px.y));if(r3<.4&&y>4.&&top>1.)line=max(line,.7*cover(p.y,0.,.12,px.y));wall=mix(wall,stone*1.04,line);
#if LEVEL==0
   wall*=1.-dark*max(cover(c,-.2*drop,0.,px.y),cover(b,-.09-.14*drop,-.09,px.y));
   if(r4<.45)wall=mix(wall,stone,cover(min(u,w-u),-1.,.42+.16*step(.5,fract(y/.84)),px.x)*step(3.3,y)*step(y,H));
#endif
   if(!gable){wall=mix(wall,stone*1.02,under(top,.5,px.y));
#if LEVEL==0
    wall*=1.-dark*cover(top,.5,.5+.35*drop,px.y);wall=mix(wall,stone*1.06,cover(top,.5,.68,px.y)*band(u/.42,.5,px.x/.42)*near);
#endif
   }
  }else if(age>3.5){ // newer: panels with thin joints
   wall*=1.-.5*(1.-(1.-band(q.x+.006,.012,f.x))*(1.-band(q.y+.006,.012,f.y)));
   if(r2<.55&&has&&!low)wall=mix(wall,r4<.5?vec3(.05,.052,.056):base*.5,cover(p.y,lo.y,hi.y,px.y));
   if(low&&!shop)wall*=.72;
  }else if(age>2.5&&!gable&&!flatTop)wall=mix(wall,trim*.8,under(top,.2,px.y));
  if(flatTop)wall=mix(wall,r3<.5?vec3(.075,.078,.083):vec3(.2,.2,.19),under(top,-.12,px.y));
  if(blind&&!attic&&!timber){ // where a neighbour stood, or stands: patches, and iron ends of the beams
   wall*=1.-.1*step(.5,fract(floor(y/3.1)*.5+side*.37));
#if LEVEL==0
   vec2 k=vec2(u/4.3+.3,y/3.1),g=(fract(k)-vec2(.5,.93))*vec2(4.3,3.1);if(near>0.&&w>5.)wall=mix(wall,vec3(.02),near*max(cover(abs(g.x),-1.,.035,px.x)*cover(abs(g.y),-1.,.32,px.y),cover(abs(g.x),-1.,.13,px.x)*cover(abs(g.y),-1.,.03,px.y)));
#endif
  }
  // By the street: a plinth, tarred or of stone, and damp.
  float foot=age<1.5?.36:age<2.5?.62:.4;vec3 plinth=age<1.5?(r5<.55?vec3(.035,.035,.037):stone*.5):age<2.5?vec3(.15,.145,.14):vec3(.16,.155,.15);
#if LEVEL==0
  wall*=1.-dirt*(.05+.17*(1.-smoothstep(.3,3.,abs(top))));{float wet=1.-smoothstep(.2,1.,y/(.5+2.2*n1));wall=mix(wall,wall*vec3(.56,.54,.48),wet*.6);}
#else
  wall*=min(.76+.1*y,.97); // what dirt and damp come to on average
#endif
  wall=mix(wall,plinth,under(y,foot,px.y));
  if(vines){ // Virginia creeper, green with some red in it
   float g=vnoise(vec2(u*.33+side*3.1,2.))*1.35-y/(H+.2*rise)-.12+.5*(vnoise(vec2(u,y)*.9+side)-.5)+.34*(vnoise(vec2(u,y)*5.+side)-.5),e=.02+.3*px.y,k,l=vnoise(vec2(u,y)*7.3+side);
#if LEVEL==0
   g+=.42*near*(noiseAt(vec2(u,y)*15.)-.5);
   l=mix(l,noiseAt(vec2(u,y)*17.),.55*near);
#endif
   k=smoothstep(-e,e,g);wall=mix(wall,mix(vec3(.05,.088,.022),vec3(.17,.045,.022),smoothstep(.45,.75,vnoise(vec2(u,y)*.31+side*7.))*step(.5,r1))*(.3+1.5*l)*(.75+.5*vnoise(vec2(u,y)*1.3)),k*.97);
  }
 }
 if(!has)return wall;
 // ---- The ground floor of a shop: a painted front with the name over the window.
 if(shop){
  float unit=floor(id.x/2.),c=h21(vec2(unit*3.+1.,side));vec3 dye=c<.2?vec3(.018,.044,.033):c<.34?vec3(.085,.018,.02):c<.48?vec3(.02,.032,.065):c<.62?vec3(.4,.37,.31):c<.74?vec3(.022):c<.88?vec3(.13,.075,.04):vec3(.12,.16,.165);
  float all1=step(.3,fract(c*7.)),front1=under(y,3.02,px.y)*step(.1,y);wall=mix(wall,dye*1.15,front1*all1);wall*=1.-.35*all1*cover(p.y,.1,.42,px.y)*band(q.x-.12,.76,f.x);
  float board=cover(p.y,2.52,2.96,px.y);wall=mix(wall,dye,board);
#if LEVEL==0
  float ux=u-m-unit*2.*bay,word=step(.5,ux)*step(ux,1.+2.2*fract(c*13.))*cover(p.y,2.63,2.86,px.y)*step(.3,h21(vec2(floor(u*5.),side)))*(1.-band(u*5.,.25,px.x*5.));
  wall=mix(wall,c>.48&&c<.62?vec3(.03):vec3(.7,.62,.4),board*word*(1.-smoothstep(.04,.14,px.x)));
  wall*=1.-dark*.8*cover(p.y,2.52-.12*drop,2.52,px.y);
#endif
 }
 float over=cover(p.y,lo.y,hi.y,px.y),pane=ROW(0.)*over;
 // ---- Round the opening.
 if(!shop){
  if(dormer)wall*=1.-.25*cover(top,-1.,.1,px.y);
  else if(door){
   float e=age<1.5?.13:age<2.5?.3:.1;wall=mix(wall,age>2.5?vec3(.3,.29,.27):age>1.5?stone*1.05:trim,ROW(e)*under(p.y,hi.y+e*.9,px.y)*step(.05,p.y));
   if(age>1.5&&age<2.5)wall=mix(wall,stone*1.12,ROW(.42)*cover(p.y,hi.y+.27,hi.y+.42,px.y));
  }else if(!timber){
   if(age<1.5){if(brick)wall=mix(wall,base*(r4<.4?1.5:.62),ROW(.06)*cover(p.y,hi.y,hi.y+.22,px.y));else if(r3>.25)wall=mix(wall,trim,ROW(.12)*cover(p.y,lo.y-.1,hi.y+.13,px.y));
    if(r2>.86&&!attic)wall=mix(wall,r5<.4?vec3(.05,.1,.07):r5<.7?vec3(.13,.17,.2):vec3(.17,.045,.03),(ROW(.5)-ROW(.06))*over);} // shutters
   else if(age<2.5){
    if(brick)wall=mix(wall,r4<.5?stone*1.04:base*.6,ROW(.08)*cover(p.y,hi.y,hi.y+.3,px.y));
    else wall=mix(wall,stone*1.04,ROW(.15)*cover(p.y,lo.y,hi.y+.16,px.y)*.9);
    if(id.y<2.5&&!attic){float hood=ROW(.24);wall=mix(wall,stone*1.1,hood*cover(p.y,hi.y+.16,hi.y+.28,px.y));
#if LEVEL==0
     wall*=1.-dark*hood*cover(p.y,hi.y+.16-.12*drop,hi.y+.16,px.y);
     if(r5>.45&&id.y>.5&&id.y<1.5){float t=(p.y-hi.y-.28)/.26;wall=mix(wall,stone*1.1,cover(abs(p.x-bay*.5),-1.,(hw+.24)*(1.-t),px.x)*step(0.,t)*step(t,1.)*step(r1,.5));} // a pediment
#endif
    }
#if LEVEL==0
    if(!low&&!french)wall=mix(wall,stone*.96,ROW(.02)*cover(p.y,.2,lo.y-.12,px.y)*step(.5,r1)*.8);
#endif
   }else if(age<3.5&&brick)wall=mix(wall,base*.7,ROW(.05)*cover(p.y,hi.y,hi.y+.22,px.y));
  }
#if LEVEL==0
  if(!door&&!french){float below=lo.y-.06-p.y,across=ROW(.07);wall*=1.-across*step(0.,below)*(.1+.45*dirt)*(1.-smoothstep(0.,.9,below))*(dormer?0.:1.);wall=mix(wall,age>2.5?vec3(.16):timber?vec3(.05):stone*1.08,across*cover(p.y,lo.y-.06,lo.y,px.y));wall*=1.-dark*across*cover(p.y,lo.y-.06-.1*drop,lo.y-.06,px.y);} // a sill, its shade and the streaks under it
#endif
 }
 if(french&&far>uReach-6.){float k=smoothstep(uReach-6.,uReach,far);wall=mix(wall,age<2.5?vec3(.03):h21(vec2(house,3.))<.5?vec3(.3,.31,.3):base*.8,k*band(q.x-.12,.76,f.x)*cover(p.y,.0,1.02,px.y)*.85);pane*=1.-k*cover(p.y,0.,1.02,px.y)*.85;}
 if(pane<.004)return wall;
 // ---- The opening itself.
 float fres=(1.-dn)*(1.-dn),r=h21(id+side),blur=smoothstep(.3,.9,max(f.x,f.y)),h=fract(s*11.);fres*=fres;vec3 ref=reflect(-v,n),alb;vec2 sz=hi-lo;
 vec3 frame=age>3.5?(h<.5?vec3(.07,.072,.076):h<.8?vec3(.5):vec3(.16,.1,.055)):age>2.5?(h<.45?vec3(.52,.51,.48):h<.8?vec3(.15,.085,.045):vec3(.2,.21,.21)):h<.5?vec3(.56,.54,.49):h<.66?vec3(.05,.095,.07):h<.76?vec3(.17,.045,.032):h<.86?vec3(.15,.2,.23):h<.93?vec3(.34,.24,.1):vec3(.1,.055,.035);
 float k5=fract(s*61.);vec3 leaf=k5<.24?vec3(.035,.085,.06):k5<.42?vec3(.16,.035,.028):k5<.58?vec3(.05,.1,.15):k5<.74?vec3(.12,.062,.03):k5<.86?vec3(.3,.2,.07):vec3(.045); // what the door is painted with
 bool wood=door&&!shop&&age<2.5;float bar=age<1.5||dormer?.03:.04;
#if LEVEL==0
 // The glass sits inside the wall. Follow the eye's ray in to it: it may run into the side of the opening first, and from there towards the sun.
 deep*=near;vec2 slope=-v.xy/dn,a=p+slope*deep,sg=a+gSun.xy/max(sn,.15)*deep;float sunny=sn>0.&&sg.x>lo.x&&sg.x<hi.x&&sg.y<hi.y?1.:.4;
 if(a.y<lo.y)alb=stone*.9;else if(a.y>hi.y)alb=wall*.3;else if(a.x<lo.x||a.x>hi.x)alb=wall*.6;
 else{
  vec2 b=(a-lo)/sz,fw=mix(px,vec2(.3),1.-near);
  if(wood){ // two leaves with panels in them, and glass over
   float x=abs(a.x-bay*.5),glassy=cover(a.y,hi.y-.42,hi.y-.07,fw.y)*cover(x,.03,hw>9.?0.:sz.x*.5-.07,fw.x),panel=cover(x,.09,sz.x*.5-.09,fw.x)*(1.-(1.-cover(a.y,lo.y+.16,lo.y+.8,fw.y))*(1.-cover(a.y,lo.y+.95,hi.y-.66,fw.y)));
   alb=leaf*(1.-.42*cover(x,-1.,.012,fw.x))*(1.-.22*panel)*(1.-.5*cover(a.y,hi.y-.54,hi.y-.49,fw.y))*sunny*1.1;alb=mix(alb,vec3(.01),glassy);em=(vec3(1.,.66,.34)*.35*uGlow+skyIn(ref)*(.05+.5*fres))*glassy*pane;alb=mix(alb,vec3(.45,.33,.1),cover(abs(x-.09),-1.,.025,fw.x)*cover(abs(a.y-1.12),-1.,.05,fw.y));
   return mix(wall,mix(alb,leaf,1.-near),pane);
  }
  vec2 e=min(a-lo,hi-a);float in1=cover(e.x,.055,9.,fw.x)*cover(e.y,.055,9.,fw.y),k=age>1.5&&age<2.5&&!shop&&!dormer&&!door?hi.y-sz.y*.3:0.;
  in1*=1.-band(b.x*panes.x-.5+.5*step(1.5,panes.x)+(age<1.5||age>2.5?bar:.05)/sz.x*panes.x,(age<1.5?.075:.06)/sz.x*panes.x,fw.x/sz.x*panes.x)*step(1.5,panes.x)*step(.08,e.x);
  if(panes.y>1.5)in1*=1.-band(b.y*panes.y+bar*.5/sz.y*panes.y,bar/sz.y*panes.y,fw.y/sz.y*panes.y)*step(.08,e.y);if(k>0.)in1*=1.-cover(a.y,k,k+.075,fw.y);
  if(door&&!shop)in1*=step(age>2.5?.35:1.05,a.y);
  vec2 who=id*vec2(3.,2.)+floor(b*panes)+side;vec3 off=reflect(-v,normalize(n+(vec3(h21(who),h21(who+5.),h21(who+9.))-.5)*(age<1.5?.09:.05)));  // no two panes hang quite alike
  // A room behind it: a box three metres deep whose walls, floor and ceiling the ray runs into.
  vec2 t2=vec2(slope.x>0.?bay-a.x:a.x,slope.y>0.?max(3.05-a.y,.2):a.y)/max(abs(slope),1e-3);float dz=min(min(t2.x,t2.y),3.);
  vec3 dye=mix(vec3(.6,.53,.43),mix(vec3(.72,.67,.6),vec3(.33,.4,.44),fract(r*5.)),fract(r*11.));
  if(shop&&dz>1.){vec2 g=vec2(a.x+slope.x*dz+bay*id.x,a.y+slope.y*dz)/vec2(.16,.52);float gx=h21(floor(vec2(g.x*(.6+.8*h21(vec2(floor(g.y),side))),g.y))+side);  // goods on shelves, taller and shorter
   dye=mix(vec3(.5,.45,.38),mix(vec3(.5,.36,.24),mix(vec3(.24,.3,.27),vec3(.42,.17,.12),step(.75,gx)),step(.45,gx)),step(fract(g.y),.35+.5*gx)*step(g.y,4.2))*(1.-.7*step(.9,fract(g.y)));}
  vec3 room=dz>2.99?dye*.7:t2.x<t2.y?dye*.5:slope.y>0.?vec3(.78):vec3(.3,.2,.13);room*=1.-.2*dz;
  float lamp=shop?.5+r*uGlow*1.4:r>.72?(r-.42)*2.1*uGlow:0.,cur=h21(id+side+11.);
  if(!shop&&!door&&cur<.7){float x=abs(a.x-bay*.5)/sz.x*2.; // curtains to the sides, a short lace one at the top, or a blind that is partly down
   if(cur<.3?x>.45+.4*fract(cur*9.):cur<.46?a.y>hi.y-sz.y*.24:a.y>hi.y-sz.y*fract(cur*13.)*.8){room=mix(vec3(.66,.63,.58),vec3(.42,.3,.24),step(.85,fract(cur*31.)))*(.82+.18*sin(a.x*26.));lamp*=.8;}}
  if(!shop&&!door&&fract(r*41.)<.4&&length((a-vec2(lo.x+sz.x*fract(r*17.),lo.y+.16))*vec2(1.,.8))<.2)room=vec3(.05,.11,.025); // a plant in the window
  room=mix(room,vec3(.26,.24,.21),1.-near);
  em=(room*(uSkyCol*.24*(.3+.7*near)+vec3(1.,.66,.34)*lamp)*(1.-fres)+opposite(off,n,vec2(u,y),side)*(.07+.9*fres))*in1*pane;spec=.35*sunny*in1*pane;
  alb=mix((door||shop?leaf*.8+.02:frame)*sunny,vec3(.01),in1);
 }
 return mix(wall,mix(alb,mix(frame,vec3(.01),age<1.5?.62:.72),blur*(1.-near)),pane);
#else
 vec2 b=(p-lo)/sz,g=px/sz;float in1=cover(b.x,.06,.94,g.x)*cover(b.y,.05,.95,g.y)/max(cover(b.x,0.,1.,g.x)*cover(b.y,0.,1.,g.y),.05);
 if(wood){alb=leaf*(1.-.3*cover(abs(b.x-.5),-1.,.02,g.x));return mix(wall,mix(alb,vec3(.02),cover(b.y,.83,.97,g.y)*.8),pane);}
#if LEVEL==1
 if(panes.x>1.5)in1*=1.-band(b.x*panes.x-.5+.5*step(1.5,panes.x)+.05,.1,g.x*panes.x)*step(.1,b.x)*step(b.x,.9);if(panes.y>1.5)in1*=1.-band(b.y*panes.y+.04,.08,g.y*panes.y)*step(.1,b.y)*step(b.y,.9);
 if(age>1.5&&age<2.5&&!shop)in1*=1.-cover(b.y,.68,.72,g.y);
#else
 if(panes.x>1.5)in1*=1.-cover(abs(b.x-.5),-1.,.04,g.x);
#endif
 r=mix(r,.6,blur);
#if LEVEL==1
 if(shop&&!door)in1*=mix(1.,(.62+.5*b.y)*(1.-.6*step(b.y*2.05,.25+.75*vnoise(vec2(u*2.3+side,3.5)))*(.6+.6*h21(vec2(floor(u*3.1),side)))),1.-smoothstep(.1,.4,px.x)); // what stands in the window of a shop
#endif
 em=(mix(uFogCol,uZenith,max(ref.y,0.))*(.07+.6*fres)+(r>.72||shop?vec3(1.,.64,.3)*(shop?.12+.3*r*uGlow:(r-.5)*1.8*uGlow):vec3(0.)))*in1*pane;spec=.5*in1*pane;
 alb=mix(shop||door?leaf*.8+.02:frame,mix(vec3(.012,.018,.03),uSkyCol*.12,r),in1)*(1.-.6*cover(p.y,hi.y-.14,hi.y,px.y)); // the top of the opening lies in shade
 return mix(wall,alb,pane);
#endif
}
`;
