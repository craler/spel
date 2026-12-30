'use strict';

// TV:n ritar vardagsrummet en gång per laguppställning. Gester är tillfälliga,
// lokala effekter som varken styr spelets faser eller kräver någon knapp för att bli klar.
const Sofa = (() => {
  const gestures = {
    wave: ['Vinka','#ffe484',`<path fill="white" d="M17 37Q8 23 10 20C12 18 15 21 17 24L12 12Q12 7 16 10L21 19 18 7Q20 3 23 7L27 18 26 8Q28 4 31 8L34 20V14Q37 10 39 15L40 28Q40 38 29 40Z"/><path d="M23 23Q31 22 32 30M10 34Q4 28 5 23M37 5L43 10"/>`],
    jump: ['Hoppa','#9cead5',`<path fill="#fffdf3" d="M25 4L43 22H32V33H17V22H6Z"/><path d="M17 39H32M20 44H29M7 29V36M42 25V31"/>`],
    dance:['Dansa','#feabc6',`<path fill="#ae8dff" d="M16 14L39 6V31H34V16L21 20V36H16Z"/><ellipse fill="#fff" cx="13" cy="36" rx="8" ry="6"/><ellipse fill="#fff" cx="31" cy="31" rx="8" ry="6"/><path d="M7 13V6M4 10H11M40 43V38M37 40H43"/>`],
    sleep:['Somna','#c5b7ff',`<path fill="#ffdb4f" d="M18 7A18 18 0 1 0 39 31Q15 34 18 7Z"/><path d="M27 8H40L28 21H40M11 27Q16 31 17 26"/>`],
    fart: ['Fisa','#cded8b',`<path fill="#fbffe8" d="M5 31Q-1 16 14 16C14 3 33 4 34 18Q47 15 44 31C40 39 30 39 27 35Q13 42 13 32L4 39Z"/><path d="M17 23Q18 19 23 21M30 29Q37 31 37 25"/>`],
    paper:['Pappersboll','#ace4ff',`<path d="M4 26L12 24M5 36L12 33M14 43L20 39"/><path fill="#fff" d="M11 16L22 7 34 8 43 19 39 32 28 38 15 31Z"/><path d="M11 16L24 20 33 8M23 20L26 30M39 32L31 26M20 10L23 14M15 31L20 26" stroke-width="2"/>`],
    five: ['High five','#ffbc82',`<path fill="#fffbec" d="M6 38Q0 24 6 22L10 26 8 14Q10 10 13 14L18 27 20 22Q27 21 21 34L14 42ZM42 38Q48 24 42 22L38 26 40 14Q38 10 35 14L30 27 28 22Q21 21 27 34L34 42Z"/><path d="M24 13V4M18 15L14 8M30 15L34 8"/>`]
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#241b46" stroke-linejoin="round" stroke-linecap="round" stroke-width="3" fill="none">${gestures[key][2]}</svg>`;
  function menu(looks) {
    return `<div class="sf-switch" role="group" aria-label="I lobbyn">
      <button type="button" aria-controls="sf-play" aria-pressed="true" data-sofa="sf-play">Bus på TV:n</button>
      <button type="button" aria-controls="sf-dress" aria-pressed="false" data-sofa="sf-dress">Piffa mig</button>
    </div>
    <div id="sf-play" class="sf-play">
      ${Object.entries(gestures).map(([key,[label,color]])=>`<button type="button" data-tv-act="gesture" data-value="${key}" style="--key:${color}">${icon(key)}${label}</button>`).join('')}
    </div><div id="sf-dress" hidden>${looks}</div>`;
  }

  document.addEventListener('click',e=>{
    const button=e.target.closest?.('[data-sofa]');
    if(!button) return;
    for(const option of button.parentElement.querySelectorAll('[data-sofa]')){
      const active=option===button;
      option.setAttribute('aria-pressed',String(active));
      document.getElementById(option.dataset.sofa).hidden=!active;
    }
  });

  // Lager från tapet till matta. Allt i samma koordinatsystem som de
  // små rekvisitasakerna som figurerna använder.
  const wallpaper = `<svg class="sf-decor" aria-hidden="true" viewBox="0 0 900 304" preserveAspectRatio="none"
    stroke="#493154" stroke-width="3.7" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <rect width="900" height="304" fill="#ffdda5" stroke="none"/>
    <path d="${Array.from({length:24},(_,i)=>'M'+(1+39*i)+' 0v180').join('')}" stroke="#ffb88a" opacity=".5" stroke-width="13"/>
    <path d="M0 166H900V303H0Z" fill="#f3a965" stroke="none"/>
    <path d="M0 165H900M0 180H900M0 213H900M0 256H900M-20 305L142 166M190 305L258 166M717 305L645 166M913 305L774 166" stroke="#cc7857" stroke-width="2"/>
    <path d="M0 156H900V172H0" fill="#fff2d6" stroke-width="3"/>
    <path d="M60 252Q56 213 356 201Q750 185 838 249Q898 304 437 302C197 306 61 288 60 252Z" fill="#b87773" opacity=".66" stroke="none"/>
    <ellipse cx="451" cy="247" rx="388" ry="52" fill="#b29aff"/>
    <ellipse cx="451" cy="244" rx="361" ry="42" stroke="#fff1d2" stroke-width="6"/>
    <ellipse cx="451" cy="244" rx="304" ry="32" fill="#9571d9" stroke="none"/>
    <path d="M120 239l9-4 8 4-8 4zm638-2 9-4 8 4-8 4z" fill="#fff2d3" stroke="none"/>
    <g transform="translate(103 18)">
      <path d="M1 108V10Q1 2 11 2H150Q160 2 160 12V110Z" fill="#fff7d5"/>
      <path d="M10 14H151V105H10Z" fill="#9be3f8"/>
      <path d="M11 64Q21 52 38 57Q45 33 68 49L79 71H11ZM116 39Q122 28 137 30L150 26V43H110Z" fill="white" stroke="none"/>
      <circle cx="108" cy="45" r="13" fill="#ffdc50" stroke="none"/>
      <path d="M10 95Q30 72 57 77Q93 53 131 88L151 76V105H10Z" fill="#6ace9b" stroke-width="2.5"/>
      <path d="M10 75H151M80 10V102" stroke-width="10"/>
      <path d="M10 75H151M80 10V102" stroke="#fff9ed" stroke-width="5"/>
      <rect x="-7" y="104" width="172" height="9" rx="4" fill="#ed9761"/>
      <path d="M-19-9Q-19 18 13 60L1 117 28 115 24 62Q45 26 43-9ZM118-8Q122 32 135 61L134 116H161L145 63Q176 26 175-9Z" fill="#ff868e"/>
      <path d="M3-6Q3 18 17 32M31 0Q31 28 23 47M160-4Q158 17 146 33M19 78L15 103M144 78L152 100" stroke="#c94471" stroke-width="5"/>
      <path d="M8 57H28V67H8ZM133 57H151V67H133Z" fill="#ffda3d"/>
    </g>
    <path d="M91 7H279" stroke-width="8"/><path d="M91 7H279" stroke="#af6880" stroke-width="3"/>
    <circle cx="90" cy="7" r="7" fill="#ffda3d"/><circle cx="278" cy="7" r="7" fill="#ffda3d"/>
    <g transform="translate(45 172)">
      <ellipse cx="6" cy="34" rx="46" ry="7" fill="#965a67" stroke="none" opacity=".43"/>
      <path d="M0-10Q-1-52-30-63M-2-26Q7-94 15-89M-4-10Q15-41 37-41" stroke-width="5"/>
      <path d="M-3-46C-26-94-48-76-39-58Q-31-40-3-46ZM2-64C-19-106 19-128 24-118Q40-96 2-64ZM3-22Q25-72 49-55Q59-22 3-22Z" fill="#67df9a"/>
      <path d="M4-69L13-101M-8-49L-28-63M10-27L34-43" stroke="#39705a" stroke-width="3"/>
      <path d="M-25-10L-17 31Q2 36 21 31L26-10Z" fill="#f87d61"/>
      <rect x="-30" y="-19" width="60" height="14" rx="4" fill="#ffb265"/>
      <path d="M-12 5Q-10 1-9 5M8 5Q9 1 10 5M-6 10Q1 18 5 10" stroke-width="3"/>
    </g>
    <g transform="translate(314 30) rotate(-7)">
      <rect x="-29" y="-20" width="59" height="58" rx="5" fill="#9e684e"/>
      <rect x="-23" y="-14" width="47" height="46" rx="2" fill="#faabd4" stroke-width="2"/>
      <path d="M-12-5Q-9-13 3-9Q17-10 17 2Q17 8 10 11L7 15H-2Q-4 9 2 6Q10 1 3-1Q-1-3-4 2H-13Z" stroke-width="2" fill="#fff3bb"/>
      <circle cx="2" cy="23" r="5" fill="#fff3bb" stroke-width="2"/>
    </g>
    <path d="M372-5Q458 77 592-4" stroke-width="3"/>
    <g stroke-width="2.5"><path d="M381 3L387 29 405 17Z" fill="#eb6998"/><path d="M425 24L435 51 452 31Z" fill="#82e8ce"/>
      <path d="M479 32L493 56 506 30Z" fill="#ffcc34"/><path d="M532 23L550 42 560 12Z" fill="#879cff"/></g>
    <g transform="translate(430 97)">
      <ellipse cy="114" rx="222" ry="9" stroke="none" fill="#965a67" opacity=".45"/>
      <path d="M-192 79V112H-168L-159 79M192 79V112H168L159 79" fill="#805363"/>
      <rect x="-180" y="-18" width="360" height="105" rx="25" fill="#55beb6"/>
      <rect x="-170" y="-26" width="167" height="85" rx="26" fill="#7ae7cd"/>
      <rect x="3" y="-26" width="167" height="85" rx="26" fill="#7ae7cd"/>
      <path d="M-153-6Q-150-16-132-16H-48M22-6Q26-16 42-16H120" stroke="#c5fff3" stroke-width="6"/>
      <rect x="-200" y="47" width="400" height="48" rx="15" fill="#2caaa9"/>
      <rect x="-200" y="35" width="400" height="39" rx="17" fill="#a2f1d8"/>
      <path d="M0 37Q-8 50 0 72"/>
      <g transform="translate(-121 20) rotate(-16)"><rect x="-31" y="-31" width="62" height="59" rx="12" fill="#f790b5"/>
        <path d="M0-20L6-6 20-5 10 5 12 18 0 11-13 18-11 5-21-5-7-6Z" fill="#ffde47" stroke-width="2"/></g>
      <g transform="translate(119 21) rotate(19)"><rect x="-32" y="-29" width="64" height="54" rx="13" fill="#ffda3d"/>
        <path d="M-25-12H22M-23 0H25M-24 13H23" stroke="#ef9d4a" stroke-width="6"/></g>
      <path d="M-195 91Q-213 91-215 69L-222 12Q-225-7-203-8H-185Q-164-8-166 17L-161 90ZM195 91Q213 91 215 69L222 12Q225-7 203-8H185Q164-8 166 17L161 90Z" fill="#61d6c3"/>
      <path d="M-208 7L-203 50M178 8L176 48" stroke="#ccfff0" stroke-width="6"/>
    </g>
    <g transform="translate(678 50)">
      <path d="M-15 141H17L8 131H-8ZM0 130V-25" stroke-width="6" fill="#a07499"/>
      <path d="M16 18V46"/><circle cx="16" cy="47" r="4" fill="#fff089"/>
      <path d="M-22-21H22L36 24H-36Z" fill="#ffda3e"/>
      <path d="M-7-18L-12 19M7-18L12 19" stroke="#fff0a3" stroke-width="5"/>
      <ellipse cy="24" rx="35" ry="6" fill="#fff1b7"/>
    </g>
    <g transform="translate(799 67)">
      <ellipse cx="4" cy="130" rx="99" ry="8" fill="#a86164" stroke="none" opacity=".4"/>
      <path d="M-64 92L-65 129H-54L-45 95M62 92L64 129H53L45 95" fill="#98596a"/>
      <rect x="-75" y="62" width="151" height="48" rx="6" fill="#d87944"/>
      <rect x="-66" y="71" width="133" height="30" rx="4" fill="#7f5051" stroke-width="2"/>
      <g stroke-width="2">
        <path d="M-50 74H-36V100H-50Z" fill="#a5a0f8"/><path d="M-36 71H-22V100H-36Z" fill="#fc7c80"/>
        <path d="M-22 79L-8 72 2 95-12 100Z" fill="#66ddb6"/>
        <path d="M13 90H56V101H13Z" fill="#ffda3d"/><path d="M17 79H52V90H17Z" fill="#d896ff"/>
      </g>
      <rect x="-82" y="53" width="163" height="14" rx="6" fill="#ffbb74"/>
      <path d="M-28-10V-27Q-28-32-24-32H25Q30-32 30-27V-10" stroke-width="7"/>
      <path d="M32-13L59-52"/><circle cx="59" cy="-52" r="4" fill="#ffec88"/>
      <rect x="-66" y="-13" width="132" height="66" rx="10" fill="#ed738d"/>
      <path d="M-57-1V-4H-13" stroke="white" stroke-width="4"/>
      <circle cx="-37" cy="21" r="22" fill="#8061c0"/><circle cx="38" cy="21" r="22" fill="#8061c0"/>
      <g class="sf-speakers" fill="#fff7d0"><circle cx="-37" cy="21" r="10"/><circle cx="38" cy="21" r="10"/></g>
      <rect x="-12" y="1" width="24" height="20" rx="4" fill="#ffdf4f"/>
      <path d="M-7 11H7M-9 34V30M0 38V28M9 34V32"/>
    </g>
    <g transform="translate(145 208) rotate(-8)">
      <ellipse cy="6" rx="39" ry="7" fill="#a86164" stroke="none" opacity=".4"/>
      <path d="M-22 0L-28-51H26L20 0Z" fill="#fff9e8"/>
      <path d="M-17-47L-13-3M-1-47V-4M14-47L12-3" stroke="#ef6177" stroke-width="7"/>
      <path d="M-28-51Q-35-65-22-65Q-21-74-11-71Q-7-82 6-74Q17-77 18-68Q33-68 26-51Z" fill="#fff1b0" stroke-width="3"/>
      <path d="M-17-58Q-13-63-9-59M1-65Q7-71 10-63" stroke="#f1af45" stroke-width="4"/>
    </g>
  </svg>`;

  function room(players) {
    const n=players.length;
    const cols=n>6?Math.ceil(n/2):n;
    const now=Date.now();
    const button=p=>{
      const offline=!Party.online(p,now);
      return `<button type="button" class="tv-chip sf-star" data-tv-act="remove" data-value="${esc(p.id)}" data-look="${p.avatar}"
        title="Ta bort ${esc(p.name)}" aria-label="${esc(p.name)}${offline?', offline':''}" ${offline?'data-offline':''}>
        ${Kluris.face(p.avatar)}
        <span class="sf-name"><span>${esc(p.name)}</span>${offline?' · offline':ico('cross')}</span>
      </button>`;
    };
    return `<div class="sf-room ${n>6?'sf-full':''}" style="--places:${Math.max(cols,4)}">
      ${wallpaper}
      ${n?`<div class="sf-row">${players.slice(0,cols).map(button).join('')}</div>`:'<p class="sf-empty">Här dyker era figurer upp!</p>'}
      ${n>6?`<div class="sf-row">${players.slice(cols).map(button).join('')}</div>`:''}
    </div>`;
  }

  const reduced=()=>typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate=(node,frames,duration,delay=0,easing='ease-out')=>{
    if(node?.animate)node.animate(frames,{duration,delay,easing});
  };
  // De här lagren flyttas utan att påverka verktyg, namn eller rummets höjd.
  function prop(where,html,left,top,width,frames,ms,delay=0) {
    const el=document.createElement('span');
    el.className='sf-prop';
    el.setAttribute('aria-hidden','true');
    el.style.cssText=`left:${left}%;top:${top}%;width:${width}%`;
    el.innerHTML=html;
    where.appendChild(el);
    if(frames && !reduced() && el.animate) {
      const fx=el.animate(frames,{duration:ms,delay,fill:'backwards',easing:'linear'});
      fx.onfinish=fx.oncancel=()=>el.remove();
    } else {
      // Även den som stängt av rörelser får en stillbild av gesten.
      setTimeout(()=>el.remove(),ms);
    }
    return el;
  }
  const glyph=(content,fill='#ffdc39')=>`<svg viewBox="0 0 64 64" fill="${fill}" stroke="#241b46" stroke-linejoin="round" stroke-width="3">${content}</svg>`;
  const sparkle=glyph('<path d="M32 2Q35 27 61 32Q35 35 32 61Q26 36 2 32Q28 27 32 2Z"/>');
  const ball=glyph('<path d="M5 30L15 10 39 5 55 18 59 39 46 55 24 59 8 45Z"/><path d="M7 29L22 22 33 32 55 18M33 32L43 48 30 55M22 22L17 10M13 44L25 37" fill="none" stroke="#958bb3"/>','#fff');
  const cloud=glyph('<path d="M17 53Q-1 48 8 34C-2 17 12 14 18 16 24 3 37 4 41 13Q57 9 55 26C67 38 55 53 46 50Q31 65 17 53Z"/><path fill="none" d="M13 32Q16 24 24 29M32 18Q41 16 43 23M37 45Q45 50 49 39" stroke="#69ad3f"/>','#c2ee70');
  const zap=glyph('<path d="M30 0L42 18 59 10 52 33 63 42 46 45 45 62 29 50 13 61 13 46 0 39 12 28 3 9 23 19Z"/>');
  const zed=glyph('<path d="M8 11L51 7 54 19 29 44 55 40 56 52 10 56 8 44 33 19 10 22Z"/>','#b9efff');
  const frames=(...poses)=>poses.map(transform=>({transform}));
  function floatUp(star,html,x,y,size,dx,dy,delay=0) {
    prop(star,html,x,y,size,[
      {opacity:0,transform:'scale(.42) rotate(-17deg)'},
      {opacity:1,transform:`translate(${dx*.5}%,${dy*.45}%) scale(1.08) rotate(9deg)`,offset:.34},
      {opacity:1,offset:.75},
      {opacity:0,transform:`translate(${dx}%,${dy}%) scale(.8) rotate(-10deg)`}
    ],950,delay);
  }
  function burst(star,x,y,delay=0){
    for(let i=0;i<5;i++){
      const a=i/5*Math.PI*2;
      floatUp(star,sparkle,x-7,y-7,14,Math.cos(a)*220,Math.sin(a)*160,delay+20*i);
    }
  }
  const drawing=star=>star?.querySelector('.kk-figure');
  function gesture(star,move,other,delay=0) {
    const svg=drawing(star);
    if(!svg||!Object.hasOwn(gestures,move))return;
    if(reduced()||!svg.animate){
      prop(star,icon(move),62,12,34,null,1200);
      return;
    }
    const hand=svg.querySelector('.kk-hand'),body=svg.querySelector('.kk-bob'),foot=svg.querySelector('.kk-feet');
    const target=drawing(other);
    const rest='translate(0,0) rotate(0deg) scale(1,1)';
    const flail=()=>animate(hand,frames('rotate(0deg)','rotate(38deg)','rotate(-24deg)','rotate(38deg)','rotate(-20deg)','rotate(28deg)','rotate(0deg)'),1040,delay);
    const jump=()=>{
      const height=star.id==='kk-model'?60:145;
      animate(body,frames(rest,'translateY(38px) scale(1.14,.79)',
        `translateY(${-.76*height}px) scale(.93,1.05)`,`translateY(${-height}px) rotate(8deg)`,
        `translateY(${-.65*height}px)`,'translateY(22px) scale(1.1,.88)',rest),840,delay,'ease-in-out');
    };
    switch(move) {
      case 'wave':
        flail();
        animate(body,frames(rest,'rotate(-11deg)','rotate(-5deg)','rotate(-10deg)',rest),1200,delay);
        floatUp(star,icon('wave'),76,16,24,16,-75,delay);
        if(target)animate(target.querySelector('.kk-hand'),frames('rotate(0deg)','rotate(28deg)','rotate(-15deg)','rotate(30deg)','rotate(0deg)'),760,delay+570);
        break;
      case 'jump':
        jump();
        animate(foot,frames('rotate(0deg)','rotate(-31deg)','rotate(0deg)'),500,delay+160);
        floatUp(star,sparkle,10,57,20,-72,-104,delay+240);
        floatUp(star,sparkle,76,45,19,66,-92,delay+290);
        break;
      case 'dance':
        animate(body,frames(rest,'rotate(17deg) translateY(-36px)','rotate(-16deg)','rotate(16deg) translateY(-32px)','rotate(-17deg)','rotate(13deg) translateY(-36px)','rotate(-14deg)',rest),2100,delay,'linear');
        animate(foot,frames('rotate(0deg)','rotate(-23deg)','rotate(22deg)','rotate(-24deg)','rotate(22deg)','rotate(-23deg)','rotate(22deg)','rotate(0deg)'),2100,delay,'linear');
        flail();
        for(let i=0;i<3;i++)floatUp(star,icon('dance'),i%2?70:5,21,24,i%2?60:-60,-100,delay+i*440);
        break;
      case 'sleep':
        animate(body,frames(rest,'translateY(32px) rotate(-12deg)','translateY(41px) rotate(-12deg)','translateY(34px) rotate(-12deg)','translateY(39px) rotate(-12deg)',rest),3400,delay,'ease-in-out');
        animate(svg.querySelector('.kk-eyes'),frames('scaleY(1)','scaleY(.08)','scaleY(.08)','scaleY(.08)','scaleY(.08)','scaleY(.08)','scaleY(1)'),3400,delay);
        for(let i=0;i<4;i++)floatUp(star,zed,62,20,19,79,-118,delay+290+i*565);
        break;
      case 'fart':
        animate(body,frames(rest,'rotate(18deg) translateY(-10px)','rotate(26deg) translateY(-37px)','rotate(9deg)',rest),780,delay);
        for(let i=0;i<3;i++)floatUp(star,cloud,3,44,28+i*4,-83-i*41,-69-i*4,delay+125+i*120);
        if(target) {
          animate(target,frames(rest,'translateY(-17%) rotate(-12deg)','translateY(4%) rotate(9deg)',rest),680,delay+450);
          floatUp(other,glyph('<path d="M24 7H41L37 39H28ZM26 46H39V59H26Z"/>','#ff9573'),67,6,26,32,-85,delay+440);
        }
        break;
      case 'five':
      case 'paper': {
        const a=star.getBoundingClientRect(), b=other?.getBoundingClientRect();
        // Andelar av figurens bredd gör att banan stämmer även när TV-vyn skalats.
        const side=b && b.x<a.x?-1:1;
        const gap=b && a.width>0 ? (b.left+b.width/2-a.left-a.width/2)/a.width*100 : 0;
        if(move==='paper'){
          flail();
          const dx=target?gap:0;
          const distance=Math.abs(dx);
          const arc=target?Math.min(54,22+distance*.09):30;
          const ballSize=28;
          const trail=Array.from({length:18},(_,i)=>{
            const t=i/17, x=dx*t+(target?0:Math.sin(Math.PI*2*t)*18);
            return {transform:`translate(${x*100/ballSize}%,${-4*t*(1-t)*arc*100/ballSize}%) rotate(${t*540}deg)`,opacity:t===0?0:1};
          });
          prop(star,ball,36,23,ballSize,trail,685,delay+155);
          const hit=target||svg;
          animate(hit,frames(rest,`translateY(9%) rotate(${side*16}deg)`,'translateY(-5%) rotate(2deg)',rest),510,delay+810);
          burst(target?other:star,48,35,delay+815);
        } else if(target) {
          const reach=Math.max(0,Math.abs(gap)/2-44);
          for(const [who,dir] of [[svg,side],[target,-side]]){
            const flip=dir===1?'':' scaleX(-1)';
            const pose=`translate(${dir*reach}%,-8%)${flip} rotate(-5deg)`;
            animate(who,frames('translate(0,0)'+flip,pose,pose,'translate(0,0)'+flip),910,delay,'ease-in-out');
          }
          prop(star,zap,30+gap/2,4,40,[{opacity:0,transform:'scale(.05)'},{opacity:1,transform:'scale(1.3)'},{opacity:0,transform:'scale(.65)'}],430,delay+305);
          burst(star,50+gap/2,24,delay+330);
        } else {
          flail();
          animate(body,frames(rest,'translateX(-22px) rotate(-9deg)','rotate(5deg)',rest),750,delay);
          floatUp(star,icon('five'),65,15,32,8,-52,delay+130);
          burst(star,83,29,delay+200);
        }
        break;
      }
    }
  }
  function act(id,move) {
    const players=Array.from(document.querySelectorAll('#tv-players .tv-chip:not([data-offline])'));
    const star=players.find(p=>p.dataset.value===id);
    if(!star)return;
    const row=players.filter(p=>p.parentElement===star.parentElement);
    const i=row.indexOf(star);
    const other=move==='paper'&&row.length>2 ? row[(i+Math.ceil(row.length/2))%row.length] :
      move==='fart' ? row[i-1]||row[i+1] : row[i+1]||row[i-1];
    gesture(star,move,other);
  }
  function preview(move) {
    if(!Object.hasOwn(gestures,move))return;
    const key=document.querySelector(`#sf-play [data-value="${move}"]`);
    if(key){
      key.classList.add('sf-sent');
      setTimeout(()=>key.classList.remove('sf-sent'),810);
    }
    gesture(document.getElementById('kk-model'),move);
  }
  function music() {
    document.querySelectorAll('#tv-players .tv-chip:not([data-offline])').forEach((star,i)=>{
      gesture(star,'dance',null,(i%4)*140);
    });
  }
  return {room,menu,act,preview,music};
})();
