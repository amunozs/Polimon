'use strict';
/* =====================================================================
   MECÁNICAS ESPECIALES: borrachera de Isabel, Manual de Resistencia de Sanxe,
   Chaqueta de pana de Felipe (montaje de 1982 y plató del PSOE) y Culpar a los menas.
   ===================================================================== */

const LEFTY=['huelga','asaltar','desahucios','casta','lucha'];
const DKPH=['','achispada','borracha','como una cuba'];
const DKCHIP=['','🍺 ACHISPADA','🍺🍺 BORRACHA','🍺🍺🍺 COMO UNA CUBA'];
const DKCHAOS=[0,.4,.6,.8];
const dkPhase=m=>m.vol&&m.vol.drunk?4-m.vol.drunk:0;
function dkLine(m){const n=m.name,p=dkPhase(m);return p===1?`¡${n} está achispada y se le va la mano!`:p===2?`¡${n} está tan borracha que se ha liado!`:`¡${n} va como una cuba y no sabe ni dónde está!`;}
function dkGood(m){const n=m.name,p=dkPhase(m);return p===1?`${n} lo clava… de milagro.`:p===2?`${n} acierta… más o menos.`:`¡Increíble! ${n} acierta a la primera, y sin soltar la caña.`;}
async function dkBanner(s,big,small){SND.sfx('hic');await fxRun(c=>run(mk(`<div class="drunkbn"><small>${small}</small>${big}</div>`,16),[{transform:T(P($('#field').clientWidth/2,$('#field').clientHeight*.42),2.4,-14),opacity:0},{transform:T(P($('#field').clientWidth/2,$('#field').clientHeight*.42),1,-5),opacity:1,offset:.18},{transform:T(P($('#field').clientWidth/2,$('#field').clientHeight*.42),1.05,4),opacity:1,offset:.5},{transform:T(P($('#field').clientWidth/2,$('#field').clientHeight*.42),1,-4),opacity:1,offset:.85},{transform:T(P($('#field').clientWidth/2,$('#field').clientHeight*.42),1,-4),opacity:0}],1300,{ease:'ease-out'}),s);}
function slur(t,rand){const V='aeiouáéíóú';let a=t.split('');let last=-1;for(let i=a.length-1;i>=0;i--)if(V.includes(a[i].toLowerCase())){last=i;break;}
  if(last>=0)a[last]=a[last]+a[last]+a[last];
  if(rand){const idx=a.map((ch,i)=>V.includes(ch.toLowerCase())&&i!==last?i:-1).filter(i=>i>=0);if(idx.length){const k=idx[rnd(idx.length)];a[k]=a[k]+a[k];}}
  return a.join('');}
function dispName(m){return m.vol&&m.vol.drunk?slur(m.name):m.name;}
function drunkVisuals(){
  if(!B||!B.teams)return;let any=false,maxp=0;
  for(const s of [0,1]){const m=active(s),el=$('#sp'+s);if(!el)continue;const dr=!!(m&&m.vol&&m.vol.drunk&&m.hp>0);any=any||dr;
    el.classList.toggle('drunk',dr);const ph=dr?dkPhase(m):0;['p1','p2','p3'].forEach((c,i)=>el.classList.toggle(c,ph===i+1));if(ph>maxp)maxp=ph;
    if(dr&&!el.querySelector('.ghost')){const im=el.querySelector('img');if(im){const g=im.cloneNode();g.className='ghost';g.alt='';el.appendChild(g);}const b1=document.createElement('span');b1.className='bubs';b1.textContent='🫧';const b2=document.createElement('span');b2.className='bubs b2';b2.textContent='🫧';el.append(b1,b2);}
    if(!dr)el.querySelectorAll('.ghost,.bubs').forEach(e=>e.remove());}
  stageTheme();const fe=$('#field');fe.classList.toggle('drunkf',any&&!RM&&SPEED!==0);['dk1','dk2','dk3'].forEach((c,i)=>fe.classList.toggle(c,any&&maxp===i+1));
}
async function hiccup(s){SND.sfx('hic');await fxRun(c=>all(word('¡HIC!',up(c.a,70),{color:'#ffd36b',size:20,d:650,rot:-8}),sprA(c.s,[{transform:'none'},{transform:'translateY(-14px) rotate(-6deg)',offset:.3},{transform:'none'}],400)),s);}
async function addCana(m,s){
  if(m.hp<=0||m.vol.drunk||m.status==='slp')return;
  m.vol.canas=(m.vol.canas||0)+1;SND.sfx('glug');
  await fxRun(c=>all(pop('🍺',up(c.a,64),{size:34,d:700}),word(`${m.vol.canas}ª CAÑA`,up(c.a,100),{color:'#ffd36b',size:16,d:800})),s);
  renderPlates();
  if(m.vol.canas>=3){delete m.vol.canas;await getDrunk(m,s);}
  else await say(`${label(m)} se toma otra caña.`,`🍺 Lleva ${m.vol.canas}. A la tercera, se viene arriba.`);
}
async function getDrunk(m,s){
  m.vol.drunk=3;delete m.vol.confuse;delete m.vol.canas;
  SND.sfx('organillo');setTimeout(()=>{SND.sfx('applause');},500);
  await fxRun(async c=>{
    flashScr('#ffd36b',300);shake(500,6);
    await all(rain(['🍺','🍻','🍺','🎉'],c.a,{n:14,size:28,spread:200,h:220,stagger:50,d:900}),
      word('¡SALUD!',up(c.a,80),{color:'#ffd36b',size:30,d:1200,rot:-6}),
      sprA(c.s,[{transform:'none'},{transform:'rotate(-12deg) translateX(-8px)'},{transform:'rotate(10deg) translateX(8px)'},{transform:'rotate(-8deg)'},{transform:'none'}],1100));
  },s);
  renderPlates();
  await say(`¡${m.name} se ha venido arriba con las cañas!`,'🍺 Fase 1: achispada. A partir de ahora, a saber qué hace.');
}
async function drunkAct(s,a){
  const u=active(s),t=active(1-s);
  await hiccup(s);
  if(azar()>=DKCHAOS[dkPhase(u)]){await say(dkGood(u));return false;}
  const ph=dkPhase(u);
  await dkBanner(s,'¡LA HA LIADO!',DKCHIP[ph]);
  const r=azar();
  if(r<.5){
    const id=LEFTY[rndE(LEFTY.length)];
    await say(dkLine(u),`…y se le escapa ${MOVES[id].name}.`,{tilt:true});
    await execMove(s,id,false);
    if(u.hp>0&&!B.over)await say(`💬 ${label(u)}`,null,{bub:{s,m:u,line:'¿He dicho yo eso? ¡Hic!'}});
    return true;
  }
  if(r<.67){
    await say(dkLine(u),'…y le paga una ronda al rival.',{tilt:true});
    await fxRun(c=>all(...[0,1,2].map(i=>fly('🍺',c.a,c.b,{d:600,size:26,arc:(i-1)*30,delay:i*120}))),s);
    await say(`💬 ${label(u)}`,null,{bub:{s,m:u,line:'¡Esta ronda la pago yo! ¡Hic!'}});
    if(t.hp>0&&!isAway(t)&&t.hp<t.max){heal(t,Math.floor(t.max*.15));SND.sfx('heal');renderPlates();await say(`${label(t)} se toma la caña a su salud y recupera vida.`);}
    else await say(`${label(t)} no quiere la caña, pero gracias.`);
    return true;
  }
  if(r<.84){
    await say(dkLine(u),'…y se arranca con un chotis.',{tilt:true});
    SND.sfx('organillo');
    await fxRun(c=>all(orbit('🎵',up(c.a,50),{r:34,d:1300,turns:2}),orbit('🎶',up(c.a,50),{r:34,d:1300,turns:2,phase:Math.PI}),sprA(c.s,[{transform:'none'},{transform:'rotate(-10deg) translateX(-10px)'},{transform:'rotate(10deg) translateX(10px)'},{transform:'rotate(-10deg) translateX(-10px)'},{transform:'none'}],1300)),s);
    await say(`${label(u)} canta a pleno pulmón y se olvida del debate.`,'Pierde el turno.');
    return true;
  }
  await say(dkLine(u),'…y se cae de la silla de la terraza.',{tilt:true});
  await fxRun(c=>all(pop('🪑',P(c.a.x+30,c.a.y+20),{size:40,d:900}),sprA(c.s,[{transform:'none'},{transform:'rotate(75deg) translateY(20px)',offset:.35},{transform:'rotate(75deg) translateY(20px)',offset:.7},{transform:'none'}],1000),(async()=>{await sleep(330);SND.sfx('thud');shake(300,8);})()),s);
  hurt(u,Math.max(1,Math.floor(u.max/8)));flash(s);renderPlates();
  await say(`¡${label(u)} se hace daño!`,'Pierde vida por la caída.');
  return true;
}
async function resistCheck(){
  if(!B||!B.teams)return;
  for(const s of [0,1])for(const m of B.teams[s]){
    if(!m.resistPending)continue;delete m.resistPending;renderPlates();
    if(m===active(s)){await verHab(m,'Aguanta con 1 PS',true);await resistFX(s);}
    await say(`¡${m.name} todavía resiste!`);
  }
}
async function resistFX(s){
  const el=$('#sp'+s),row=el.closest('.row');row.style.zIndex='7';
  await fxRun(async c=>{
    const f=$('#field'),W=f.clientWidth,H=f.clientHeight;
    // 1) se desploma
    const fall=el.animate([{transform:'none',filter:'none'},{transform:'translateY(18px) rotate(-78deg) scale(.92)',filter:'grayscale(1) brightness(.7)'}],{duration:650*FXS(),easing:'ease-in',fill:'forwards'});
    const bk=document.createElement('div');bk.className='fxflash';bk.style.background='#000';bk.style.opacity='0';$('#fx').appendChild(bk);
    SND.music(null);SND.sfx('flatline');
    await bk.animate([{opacity:0},{opacity:.82}],{duration:500*FXS(),fill:'forwards'}).finished.catch(()=>{});
    // 2) electrocardiograma: plano... y latido
    const y=c.a.y-10,sx=W*.04,ex=W*.96,kx=c.a.x;
    const pts=[[sx,y],[kx-30,y],[kx-20,y-8],[kx-12,y+6],[kx-4,y-62],[kx+6,y+38],[kx+14,y-14],[kx+22,y],[ex,y]].map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ');
    const e=document.createElement('div');e.className='fxi';
    e.innerHTML=`<svg width="${W}" height="${H}" style="width:${W}px;height:${H}px;overflow:visible"><polyline pathLength="100" points="${pts}" fill="none" stroke="#3dff7a" stroke-width="4" stroke-linejoin="round" stroke-dasharray="100" stroke-dashoffset="100" style="filter:drop-shadow(0 0 6px #3dff7a)"/></svg>`;
    $('#fx').appendChild(e);const pl=e.querySelector('polyline');
    await pl.animate([{strokeDashoffset:100},{strokeDashoffset:52}],{duration:1100*FXS(),easing:'linear',fill:'forwards'}).finished.catch(()=>{});
    await sleep(250);
    SND.sfx('beat');
    pl.animate([{strokeDashoffset:52},{strokeDashoffset:0}],{duration:500*FXS(),easing:'ease-out',fill:'forwards'});
    await sleep(180);
    // 3) ¡se levanta!
    fall.cancel();
    SND.sfx('fanfare');SND.sfx('thud');
    const card=document.createElement('div');card.className='rescard';card.textContent=`¡${active(s).name} todavía resiste!`;card.style.opacity='0';$('#fx').appendChild(card);
    await all(
      bk.animate([{opacity:.82},{opacity:0}],{duration:450*FXS(),fill:'forwards'}).finished.catch(()=>{}),
      sprA(s,[{transform:'translateY(18px) rotate(-78deg) scale(.92)'},{transform:'translateY(-34px) rotate(8deg) scale(1.3)',offset:.45},{transform:'translateY(0) rotate(-4deg) scale(.95)',offset:.75},{transform:'none'}],650,{ease:'ease-out'}),
      flashScr('#ff3b3b',380),shake(520,10),ring(c.a,{color:'#ff3b3b',size:50,d:700}),ring(c.a,{color:'#ffffff',size:40,d:700,delay:150}),
      burst(['🌹','✊','💪','🌹'],c.a,{n:10,r:80,size:26,d:900}),
      run(card,[{opacity:0,transform:'translate(-50%,-50%) scale(3) rotate(-8deg)'},{opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(-4deg)',offset:.12},{opacity:1,transform:'translate(-50%,-50%) scale(1.06) rotate(-4deg)',offset:.5},{opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(-4deg)',offset:.88},{opacity:0,transform:'translate(-50%,-50%) scale(1) rotate(-4deg)'}],2100,{ease:'ease-out'}),
      (async()=>{await sleep(300);await glow(s,'#ff3b3b',1500);})()
    );
  },s);
  row.style.zIndex='';updateMusic();
}
const RETRO=[['puno',380/253],['cartel',277/380],['pana',331/520],['libreria',284/520],['congreso2',275/359],['micro',286/380],['porelcambio',480/269],['congreso',380/252],['gafas',520/329],['sonrisa',1],['jura',520/317],['balcon',520/292]];
let RETROPRE=null;
function preloadRetro(){if(RETROPRE)return;RETROPRE=[...RETRO.map(r=>r[0]),'portada','psoe'].map(k=>{const i=new Image();i.src=`img/retro/${k}.webp`;return i;});}
async function retroMontage(){
  const st=$('#stage');if(!st)return;
  const box=document.createElement('div');box.className='retro';st.appendChild(box);
  clearBubbles();const hid=[$('#plate0'),$('#plate1'),$('#sp1').closest('.pod')].filter(Boolean);hid.forEach(e=>{e.style.transition='opacity .4s';e.style.opacity='.06';});box._hid=hid;
  let k=0,prev=null,dur=1150;SND.sfx('roll');
  const SW=st.clientWidth,SH=st.clientHeight;
  for(const [id,ar] of RETRO){
    const d=document.createElement('div');d.className='ph';d.innerHTML=`<img src="img/retro/${id}.webp" alt="">`;
    const aw=SW*.9,ah=SH*.74;let w=aw,h=w/ar;if(h>ah){h=ah;w=h*ar;}
    d.style.cssText=`left:${(SW-w)/2}px;top:${SH*.05+(ah-h)/2}px;width:${w}px;height:${h}px;right:auto`;box.appendChild(d);
    const rot=k%2?1.5:-1.5;k++;
    SND.sfx('camera');flashScr('#ffffff',260);
    if(prev){const pv=prev;pv.style.opacity='0';setTimeout(()=>pv.remove(),50);}
    d.style.opacity='1';
    d.animate([{transform:`rotate(${rot}deg) scale(1.04)`,filter:'brightness(2.2)'},{transform:`rotate(${rot}deg) scale(1)`,filter:'brightness(1)',offset:.18},{transform:`rotate(${rot}deg) scale(1.06)`,filter:'brightness(1)'}],{duration:(dur+80)*FXS(),easing:'ease-out',fill:'forwards'});
    prev=d;await sleep(dur);dur=Math.max(170,dur*.78);
  }
  if(prev){SND.sfx('camera');flashScr('#ffffff',260);prev.style.opacity='0';}
  await sleep(450);
  const np=document.createElement('div');np.className='ph np';np.innerHTML='<img src="img/retro/portada.webp" alt="">';box.appendChild(np);
  await np.animate([{opacity:0,transform:'translateX(-50%) rotate(-540deg) scale(.1)'},{opacity:1,transform:'translateX(-50%) rotate(-3deg) scale(1.06)',offset:.8},{opacity:1,transform:'translateX(-50%) rotate(-3deg) scale(1)'}],{duration:750*FXS(),easing:'ease-out',fill:'forwards'}).finished.catch(()=>{});
  SND.sfx('thud');SND.sfx('crit');shake(450,9);setTimeout(()=>SND.sfx('applause'),150);
  await sleep(1500);
  box.animate([{opacity:1},{opacity:0}],{duration:400*FXS(),fill:'forwards'});
  return box;
}
function stageTheme(){if(!B||!B.teams)return;const st=$('#stage');if(!st)return;const act=[0,1].map(s=>active(s)).filter(m=>m&&m.hp>0);
  st.classList.toggle('psoe',act.some(m=>m.pana));st.classList.toggle('pp',act.some(m=>m.playa));st.classList.toggle('ranch',act.some(m=>m.vol.rancho>0));}
async function transformPana(s){
  const u=active(s);
  SND.music(null);SND.sfx('tvon');
  await fxRun(async c=>{
    const f=$('#field');
    const bk=document.createElement('div');bk.className='fxflash';bk.style.background='#000';bk.style.opacity='0';$('#fx').appendChild(bk);
    await run(bk,[{opacity:0},{opacity:1}],400,{ease:'linear'});bk.style.opacity='1';
    await sleep(500);
    f.style.filter='grayscale(1) contrast(1.35) sepia(.25)';
    const sc=document.createElement('div');sc.className='scan';$('#fx').appendChild(sc);
    const sb=document.createElement('div');sb.className='sidebars';sb.style.cssText='position:absolute;inset:0';$('#fx').appendChild(sb);
    const cap=document.createElement('div');cap.className='cap82';cap.textContent='';$('#fx').appendChild(cap);
    SND.sfx('static');
    await run(bk,[{opacity:1},{opacity:0}],500,{ease:'linear'});bk.style.opacity='0';
    const txt='28 de octubre de 1982';for(let i=1;i<=txt.length;i++){cap.textContent=txt.slice(0,i);await sleep(40);}
    const rbox=await retroMontage();
    await sleep(200);
    SND.sfx('whoosh');
    await all(sprA(c.s,[{transform:'none'},{transform:'rotate(360deg) scale(1.2)'},{transform:'rotate(720deg) scale(1.3)'},{transform:'rotate(1080deg) scale(1)'}],1100,{ease:'ease-in'}),glow(c.s,'#ffffff',1100),burst(['👔','💼','🚬'],c.a,{n:9,size:30,r:90,d:900,delay:500}));
    u.pana=true;const img=$('#sp'+s+' img');if(img)img.src=IMG('felipe82');stageTheme();
    f.style.filter='';sc.remove();sb.remove();cap.remove();if(rbox){(rbox._hid||[]).forEach(e=>{e.style.opacity='';setTimeout(()=>e.style.transition='',450);});rbox.remove();}
    SND.sfx('crit');SND.sfx('applause');SND.sfx('chant');
    await all(flashScr('#ffffff',500),rain('🌹',P(f.clientWidth/2,f.clientHeight/2),{n:22,size:28,spread:f.clientWidth,h:f.clientHeight/2+40,stagger:45,d:1000}),
      ...[0,1,2,3].map(i=>word('¡Felipe!',P(40+Math.random()*(f.clientWidth-80),40+Math.random()*(f.clientHeight-80)),{color:'#e5533d',size:22,d:700,delay:i*260,rot:(Math.random()-.5)*20})));
    SND.sfx('fanfare');
    await all(letterbox(1500),word('¡VUELVE EL FELIPE DEL 82!',P(f.clientWidth/2,f.clientHeight/2),{color:'#ff5a3d',size:24,d:1500,rot:-3}),glow(c.s,'#ff4a3d',1500));
  },s);
  $('#field').style.filter='';
  u.pana=true;u.hp=u.max;u.status=null;delete u.vol.confuse;
  u.moves=F82.map(id=>({id,pp:MOVES[id].pp}));
  const img=$('#sp'+s+' img');if(img)img.src=IMG('felipe82');
  renderPlates();updateMusic();
  await say(`¡${label(u)} vuelve a ser el Felipe del 82!`,'Se cura entero, pega un 50% más y cambia todos sus ataques.');
  SND.sfx('thud');
  await fxRun(async c=>{await all(ring(c.a,{color:'#ff4a3d',size:60,d:800}),ring(c.a,{color:'#ffffff',size:60,d:800,delay:150}),ring(c.a,{color:'#ff4a3d',size:60,d:800,delay:300}),shake(700,12));},s);
}

/* ---------- Maletero de Puchi ---------- */
// Rótulo de habilidad: entra desde el lado del personaje (sirve para cualquier habilidad)
// Cartel de habilidad: la primera vez que salta en el combate (o siempre, si cada=true)
async function verHab(m,sub,cada){
  if(!m||!m.p.ability||!ABIL[m.p.ability])return;
  if(!cada){m.habVista=m.habVista||{};if(m.habVista[m.p.ability])return;m.habVista[m.p.ability]=true;}
  await abilityBanner(m.side,ABIL[m.p.ability].n.toUpperCase(),sub);
}
async function abilityBanner(s,name,sub){
  SND.sfx('chime');
  await fxRun(c=>{const W=$('#field').clientWidth;const at=P(W/2,c.a.y-70<40?60:c.a.y-70);
    return run(mk(`<div class="drunkbn" style="background:linear-gradient(#fff6c8,#ffd36b)"><small>⭐ HABILIDAD</small>${esc(name)}<small style="margin-top:3px;letter-spacing:0;font-size:11px">${esc(sub)}</small></div>`,16),
      [{transform:T(P(c.s===ME?-200:W+200,at.y),1,0),opacity:1},{transform:T(at,1,-3),opacity:1,offset:.18},{transform:T(at,1,-3),opacity:1,offset:.85},{transform:T(at,1,-3),opacity:0}],1700,{ease:'ease-out'});},s);
}
async function fxTrunk(c,escape){
  const f=$('#field'),W=f.clientWidth,dir=c.s===ME?1:-1,y=c.a.y+22;
  const from=P(c.s===ME?-70:W+70,y),at=P(c.a.x+dir*58,y);
  SND.sfx('screech');SND.sfx('engine');
  const car=mk(`<div style="position:relative;display:inline-block"><span style="display:inline-block;font-size:76px;transform:scaleX(${dir>0?-1:1})">🚗</span><div class="trunk" style="position:absolute;${dir>0?'left':'right'}:2px;top:22px;width:30px;height:16px;background:#7a0d12;border:3px solid #1c1a24;border-radius:3px;transform-origin:${dir>0?'left':'right'} bottom;transform:rotate(0deg)"></div></div>`,16);
  car.style.opacity='1';const lid=car.querySelector('.trunk');
  await all(car.animate([{transform:T(from,1,0)},{transform:T(P(at.x+dir*14,y),1,dir*-6),offset:.8},{transform:T(at,1,0)}],{duration:700*FXS(),easing:'ease-out',fill:'forwards'}).finished.catch(()=>{}),
    word('¡ÑIIIIC!',P(at.x,y-56),{color:'#fff',size:20,d:700,delay:350}),rain('💨',P(at.x-dir*40,y+10),{n:4,size:18,spread:40,h:4,stagger:40,d:500,delay:300}));
  lid.animate([{transform:'rotate(0deg)'},{transform:`rotate(${dir>0?-110:110}deg)`}],{duration:220*FXS(),fill:'forwards'});SND.sfx('door');
  await sleep(250);
  if(escape){
    await all(sprA(c.s,[{transform:'none'},{transform:'translateY(-44px) scale(.85) rotate(-10deg)',offset:.45},{transform:`translate(${dir*58}px,12px) scale(.12)`,opacity:0}],600),word('¡HOP!',up(c.a,80),{color:'#ffd36b',size:22,d:700}));
    $('#sp'+c.s).style.opacity='0';
    lid.animate([{transform:`rotate(${dir>0?-110:110}deg)`},{transform:'rotate(0deg)'}],{duration:150*FXS(),fill:'forwards'});SND.sfx('thud');
    word('¡PLAM!',P(at.x,y-50),{color:'#ff7a7a',size:20,d:600});await sleep(350);
    // señal de Waterloo
    const sx=c.s===ME?W-70:70,sign=mk('<div style="background:#1a4fb3;color:#fff;border:3px solid #fff;outline:2px solid #1a4fb3;border-radius:6px;padding:5px 9px;font:800 13px/1 system-ui;white-space:nowrap">WATERLOO '+(dir>0?'→':'←')+'</div>',13);
    const sy=c.s===1?c.a.y+78:c.a.y-120;sign.animate([{transform:T(P(sx,sy),.2,0),opacity:0},{transform:T(P(sx,sy),1,0),opacity:1}],{duration:250*FXS(),fill:'forwards'});
    SND.sfx('engine');
    await all(car.animate([{transform:T(at,1,0)},{transform:T(P(c.s===ME?W+90:-90,y),1,0)}],{duration:800*FXS(),easing:'ease-in',fill:'forwards'}).finished.catch(()=>{}),
      rain('💨',P(at.x,y+8),{n:6,size:22,spread:90,h:6,stagger:50,d:600}),word('BRRRUM',P(W/2,y-30),{size:22,d:800,delay:150}));
    await sleep(500);
  }else{
    // Último del equipo: la policía le corta el paso
    SND.sfx('siren');
    const fl=document.createElement('div');fl.className='fxflash';fl.style.opacity='0';$('#fx').appendChild(fl);
    fl.animate([{opacity:0,background:'#e5333d'},{opacity:.28,background:'#e5333d',offset:.25},{opacity:.28,background:'#2f6bff',offset:.5},{opacity:.28,background:'#e5333d',offset:.75},{opacity:0,background:'#2f6bff'}],{duration:1400*FXS(),iterations:1});
    const pol=mk(`<span style="display:inline-block;font-size:70px;transform:scaleX(${dir>0?1:-1})">🚓</span>`,16);pol.style.opacity='1';
    const pfrom=P(c.s===ME?W+80:-80,y),pat=P(at.x+dir*96,y);
    await all(pol.animate([{transform:T(pfrom,1,0)},{transform:T(pat,1,0)}],{duration:600*FXS(),easing:'ease-out',fill:'forwards'}).finished.catch(()=>{}),
      word('¡ALTO, POLICÍA!',P(W/2,y-70),{color:'#fff',size:24,d:1500,delay:250}));
    lid.animate([{transform:`rotate(${dir>0?-110:110}deg)`},{transform:'rotate(0deg)'}],{duration:150*FXS(),fill:'forwards'});SND.sfx('thud');
    await all(pop('🚫',up(at,44),{size:40,d:900}),sprA(c.s,[{transform:'none'},{transform:'translateY(-8px) rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'none'}],600),word('¡NO TE VAS!',up(c.a,80),{color:'#ff7a7a',size:20,d:900}));
    await all(car.animate([{transform:T(at,1,0)},{transform:T(P(c.s===ME?-90:W+90,y),1,0)}],{duration:600*FXS(),easing:'ease-in',fill:'forwards'}).finished.catch(()=>{}),
      pol.animate([{transform:T(pat,1,0)},{transform:T(pat,1,0)}],{duration:600*FXS(),fill:'forwards'}).finished.catch(()=>{}));
  }
}
async function koWarning(s){
  SND.sfx('beat');
  await fxRun(async c=>{
    const pl=$('#plate'+s);if(pl)pl.animate([{boxShadow:'0 0 0 0 #e5333d00'},{boxShadow:'0 0 0 5px #e5333d'},{boxShadow:'0 0 0 0 #e5333d00'},{boxShadow:'0 0 0 5px #e5333d'},{boxShadow:'0 0 0 0 #e5333d00'}],{duration:1100*FXS()});
    await all(pop('☠️',up(c.a,58),{size:44,d:1200}),word('¡ESTE GOLPE LE DEJA KO!',P($('#field').clientWidth/2,c.s!==ME?c.a.y+70:c.a.y-110),{color:'#ff5a5a',size:19,d:1300}),
      sprA(c.s,[{transform:'none'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(-5px)'},{transform:'none'}],500));
  },s);
}
async function trunkEscape(s){
  const m=active(s);
  await koWarning(s);
  await say(`¡Ese golpe deja KO a ${m.name}!`,'…pero tiene un plan.');
  await abilityBanner(s,'MALETERO',`${m.name} no piensa dar la cara`);
  await fxRun(c=>fxTrunk(c,true),s);
  spriteOut(s);$('#sp'+s).style.opacity='';
  m.hp=0;m.fled=true;m.status=null;renderPlates();
  await say(`¡${m.name} huye en un maletero rumbo a Waterloo!`,'🚗 Se salva del golpe… pero ya no vuelve a este debate. Y deja a otro dando la cara.');
  const idx=await pedirRelevo(s);
  await doSwitch(s,idx,true);
  const n=active(s);
  await fxRun(c=>all(word('¡TE TOCA!',up(c.a,80),{color:'#ff7a7a',size:22,d:900}),sprA(c.s,[{transform:'none'},{transform:'translateY(-8px) rotate(-6deg)'},{transform:'rotate(6deg)'},{transform:'none'}],600)),s);
  await say(`¡${n.name} da la cara por ${m.name}… y se come el golpe!`);
}


/* =====================================================================
   GESTIÓN de Núñez Fariña: se elige una carpeta y, sea cual sea, es un recorte.
   ===================================================================== */
const GESTION=[
  {id:'sanidad',  n:'Sanidad',   ico:'🏥'},
  {id:'educacion',n:'Educación', ico:'🎓'},
  {id:'pensiones',n:'Pensiones', ico:'👵'}
];
// Cómo elige la máquina (y las pruebas automáticas)
function gestionIA(s){
  const me=active(s),foe=active(1-s);
  if(s===1&&CONFIG.rival!=='listo')return rnd(3);
  if(foe.hp<=Math.floor(foe.max/4))return 0;
  if(me.hp<=me.max/2)return 2;
  if(recortables(foe).length&&Math.random()<.4)return 1;
  return 0;
}
// Ataques que se le pueden recortar (nunca el último que le quede)
function recortables(m){const u=m.moves.filter(x=>x.pp>0);return u.length>1?u:[];}
// El jugador elige carpeta en los botones de abajo
function elegirGestion(s){
  if(ONLINE)return s===ME?ONLINE.decide('gestion',()=>elegirCarpeta()):ONLINE.espera('gestion');
  if(s!==0||SPEED===0)return Promise.resolve(gestionIA(s));
  return elegirCarpeta();
}
function elegirCarpeta(){
  return new Promise(res=>{
    $('#msgText').textContent=`¿Qué gestiona ${active(ME).name}?`;$('#msgSub').hidden=true;$('#msg').classList.remove('ready','tweet','tilt');
    $('#controls').className='controls';
    $('#controls').innerHTML=`<div class="gbtns">${GESTION.map((g,i)=>`<button class="gbtn" type="button" data-i="${i}"><span class="gtab"></span><span class="glbl">GESTIÓN</span><span class="gi">${g.ico}</span><small>${g.n}</small></button>`).join('')}</div>`;
    $('#controls').querySelectorAll('.gbtn').forEach(b=>b.onclick=()=>{SND.sfx('blip');waitControls();$('#msgText').textContent=`${active(ME).name} firma el plan de ${GESTION[+b.dataset.i].n}.`;res(+b.dataset.i);});
  });
}
async function gestion(s){
  const u=active(s),t=active(1-s);
  const i=await elegirGestion(s);const g=GESTION[i];
  const d=i===0?Math.min(t.hp,Math.max(1,Math.floor(t.max/4))):0;
  const rc=i===1?recortables(t):[];const slot=rc.length?rc[rndE(rc.length)]:null;
  await fxRun(c=>fxGestion(c,i),s,{frac:d/t.max,mv:slot&&MOVES[slot.id]});
  if(i===0){
    hurt(t,d);if(t.hp<=0)B.lastKO={by:u,victim:t,move:'Gestión'};flash(1-s);renderPlates();
    await say(`Recorte en ${g.n}.`,`${label(t)} pierde ${d} PS.`);
    await resistCheck();
  }else if(i===1){
    if(!slot){await say(`Recorte en ${g.n}.`,`A ${label(t)} ya no le queda nada que recortar.`);return;}
    slot.pp=0;slot.cut=true;
    await say(`Recorte en ${g.n}.`,`${label(t)} se queda sin «${MOVES[slot.id].name}» para todo el combate.`);
  }else{
    if(u.hp>=u.max){await say(`Recorte en ${g.n}.`,`${label(u)} se queda la hucha… aunque ya tenía toda la vida.`);return;}
    const h=Math.max(1,Math.floor(u.max/4));heal(u,h);SND.sfx('heal');renderPlates();
    await say(`Recorte en ${g.n}.`,`${label(u)} se queda la hucha y recupera ${h} PS.`);
  }
}


/* =====================================================================
   JOSÉ MARÍA AZORES: Modo Rancho (con su Amigo Americano), Váyase,
   armas de destrucción masiva y Abdominales de acero (vuelve sin camiseta
   con el plató azul gaviota).
   ===================================================================== */
const SOMBRERO='<svg viewBox="0 0 120 60" width="100%"><path d="M34 42 Q28 12 44 6 Q52 13 60 9 Q68 13 76 6 Q92 12 86 42Z" fill="#a8692c" stroke="#1c1a24" stroke-width="3.5" stroke-linejoin="round"/><path d="M33 34 Q60 41 87 34 L86 41 Q60 47 34 41Z" fill="#4a2c12"/><path d="M2 30 Q12 50 60 48 Q108 50 118 30 Q106 41 60 41 Q14 41 2 30Z" fill="#8a5222" stroke="#1c1a24" stroke-width="3.5" stroke-linejoin="round"/></svg>';
const GAVIOTA='<svg viewBox="0 0 120 40" width="100%"><path d="M2 30 Q30 2 57 22 Q60 30 63 22 Q90 2 118 30 Q90 13 63 31 Q60 38 57 31 Q30 13 2 30Z" fill="#fff" stroke="#1c3f9e" stroke-width="3" stroke-linejoin="round"/></svg>';
const RANCHOHTML=`<span class="hat">${SOMBRERO}</span><span class="mesa"><i>👢👢</i></span><span class="puro">🚬</span>`;

// Silueta del Amigo Americano, al lado de Azores
const amigoAt=c=>P(c.a.x+(c.b.x>c.a.x?44:-44),c.a.y+(c.b.y>c.a.y?92:-92));
function amigo(c,{d=1500,delay=0}={}){
  const at=amigoAt(c),from=P(at.x+(c.b.x>c.a.x?-120:120),at.y);
  return run(mk(`<span class="amigo"><span class="sil">🤠</span><span class="sh">${SOMBRERO}</span><small>AMIGO AMERICANO</small></span>`,56),[{transform:T(from,.6,-20),opacity:0},{transform:T(at,1.1,6),opacity:1,offset:.18},{transform:T(at,1,0),opacity:1,offset:.3},{transform:T(at,1,-4),opacity:1,offset:.85},{transform:T(at,1,0),opacity:0}],d,{delay,ease:'ease-out'});
}
const tumbleweed='<svg viewBox="0 0 40 40" width="46" height="46"><g fill="none" stroke="#7a5426" stroke-width="2.2" stroke-linecap="round"><circle cx="20" cy="20" r="16"/><path d="M6 14 Q20 30 34 12 M8 28 Q22 6 32 30 M14 6 Q30 20 12 34 M26 5 Q8 20 28 36 M4 22 Q20 16 36 24"/></g></svg>';
async function rodarBola(y,{d=1800,delay=0}={}){
  const W=$('#field').clientWidth;
  await run(mk(tumbleweed,16),[{transform:T(P(-40,y),1,0),opacity:1},{transform:T(P(W*.3,y-18),1,240),opacity:1,offset:.25},{transform:T(P(W*.55,y),1,480),opacity:1,offset:.5},{transform:T(P(W*.8,y-14),1,720),opacity:1,offset:.75},{transform:T(P(W+40,y),1,960),opacity:1}],d,{delay,ease:'linear'});
}
Object.assign(FX,{
  trabajando:async c=>{await all(pop('🛠️',up(c.a,52),{size:40,d:900}),word('WE ARE WORKING ON IT',up(c.a,92),{color:'#ffcf7a',size:15,d:1300,rot:-3}),sprA(c.s,[{transform:'none'},{transform:'translateY(4px)'},{transform:'none'},{transform:'translateY(4px)'},{transform:'none'}],900),glow(c.s,'#7fb0ff',1000));},
  vayase:async c=>{const ang=Math.atan2(c.b.y-c.a.y,c.b.x-c.a.x)*180/Math.PI,mid=P(c.a.x+(c.b.x-c.a.x)*.45,c.a.y+(c.b.y-c.a.y)*.45);
    await all(run(mk('👉',34),[{transform:T(c.a,.3,ang),opacity:1},{transform:T(mid,2.4,ang),opacity:1,offset:.3},{transform:T(mid,2.4,ang),opacity:1,offset:.8},{transform:T(mid,2.6,ang),opacity:0}],1100),word('¡VÁYASE!',up(c.a,86),{color:'#7fb0ff',size:30,d:1200}),lunge(c,{dist:24,d:360}));
    await all(pop('🚪',side({a:c.b,b:c.a},-50),{size:56,d:800}),sprA(c.t,[{transform:'none'},{transform:'translateX(-6px) rotate(-4deg)'},{transform:'translateX(6px) rotate(4deg)'},{transform:'none'}],500),shake(300,6));},
  abdominales:async c=>{SND.sfx('blipbeep');for(let i=0;i<3;i++){await all(sprA(c.s,[{transform:'none'},{transform:'scale(1.15,.75) translateY(14px)'},{transform:'none'}],220),word(String((i+1)*166+(i===2?2:0)),up(c.a,72),{color:'#ffd36b',size:18,d:260}));}
    await all(fly('🍫',c.a,c.b,{d:420,size:40,spin:360,arc:30}),lunge(c,{dist:70,d:420}),rise('💪',c.a,{n:4,size:20}));await all(burst(['💥','💪'],c.b,{n:8,size:26}),shake(450,10),flashScr('#ffd36b',260));},
  adm:async c=>{await all(pop('💥',c.b,{size:130,d:1000}),flashScr('#ffe14d',420),shake(900,18),ring(c.b,{color:'#ffe14d',size:60,d:800}),ring(c.b,{color:'#ff5a3d',size:60,d:800,delay:150}),burst(['🔥','💥','💨'],c.b,{n:14,r:110,size:30,d:1000}));},
  amigolazo:async c=>{SND.sfx('yeehaw');const at=amigoAt(c);amigo(c,{d:1700});await sleep(300);await all(orbit('🪢',up(at,40),{r:20,d:600,turns:2,size:30}),word('¡YIIIHAAA!',up(at,76),{color:'#ffcf7a',size:20,d:900}));
    await fly('🪢',up(at,30),c.b,{d:450,size:40,spin:720,arc:40});await all(orbit('〰️',c.b,{r:34,d:700,turns:2,size:26}),orbit('〰️',c.b,{r:34,d:700,turns:2,size:26,phase:Math.PI}),sprA(c.t,[{transform:'none'},{transform:'scale(.85,1.05)'},{transform:'scale(.85,1.05) rotate(-6deg)'},{transform:'none'}],700));},
  amigobbq:async c=>{const at=amigoAt(c);amigo(c,{d:2000});await sleep(300);await all(pop('🍖',up(at,40),{size:34,d:700}),rise('💨',up(at,30),{n:4,size:18}));
    await all(...[0,1,2,3].map(i=>fly(i%2?'🔥':'🍖',up(at,30),c.b,{d:500,size:28,arc:40+i*12,spin:360,delay:i*110})));await all(burst('🔥',c.b,{n:9,size:26,r:60}),tint(c.t,'sepia(1) saturate(4) hue-rotate(-30deg) brightness(.8)',800),word('¡BARBACOA!',up(c.b,70),{color:'#ff8a3d',size:22,d:900}));},
  amigosancion:async c=>{const at=amigoAt(c);amigo(c,{d:2000});await sleep(300);await fly('📄',up(at,30),up(c.b,10),{d:450,size:30,spin:180,arc:30});
    await all(stamp('SANCIÓN',up(c.b,10),{d:1100}),burst(['💵','📉'],c.b,{n:7,size:22,r:55,delay:250}),shake(300,6));}
});

// Pies sobre la mesa: entra en Modo Rancho
async function ranchoStart(s){
  const u=active(s);
  SND.music(null);SND.sfx('banjo');
  await fxRun(async c=>{
    const f=$('#field'),W=f.clientWidth,H=f.clientHeight;
    $('#stage').classList.add('ranch');
    await all(letterbox(1700),word('MODO RANCHO',P(W/2,H*.42),{color:'#ffcf7a',size:34,d:1700,rot:-4}),rain(['🌵','🤠','👢','🌵'],P(W/2,H*.55),{n:8,spread:W*.85,h:H*.45,size:26,stagger:80,d:900}),
      sprA(c.s,[{transform:'none'},{transform:'translateY(-34px) rotate(-14deg) scale(1.08)',offset:.4},{transform:'none'}],900));
    SND.sfx('yeehaw');
    await all(rodarBola(H*.78,{d:1600}),pop(SOMBRERO.replace('width="100%"','width="70"'),up(c.a,50),{size:16,d:900}),word('¡HOWDY!',up(c.a,96),{color:'#ffcf7a',size:20,d:900}));
  },s);
  u.vol.rancho=3;renderPlates();updateMusic();
  await say(`¡${label(u)} pone los pies sobre la mesa!`,'🤠 MODO RANCHO 3 turnos: él no ataca, ataca su Amigo Americano. Y recibe la mitad de daño.');
  await say(`💬 ${label(u)}`,null,{bub:{s,m:u,line:'We are working on it, my friend.'}});
}
// Cada turno del Modo Rancho: el Amigo Americano ataca por él
async function amigoTurn(s){
  const u=active(s),t=active(1-s);
  let ops=[['amigobbq',.4],['amigosancion',.35],['amigolazo',.25]];
  if(t.vol.lazo||u.vol.lastAmigo==='amigolazo')ops=ops.filter(o=>o[0]!=='amigolazo');
  const tot=ops.reduce((a,o)=>a+o[1],0);let r=azar()*tot,id=ops[ops.length-1][0];for(const[k,w]of ops){if(r<w){id=k;break;}r-=w;}
  u.vol.lastAmigo=id;
  await say(`${label(u)} sigue con los pies sobre la mesa.`,`🤠 ¡Llega su Amigo Americano y usa ${MOVES[id].name}!`);
  await attack(s,MOVES[id],id);
  if(u.hp<=0||!(u.vol.rancho>0))return;
  u.vol.rancho--;
  if(u.vol.rancho>0){renderPlates();return;}
  delete u.vol.rancho;delete u.vol.lastAmigo;u.vol.resaca=2;renderPlates();updateMusic();
  SND.sfx('sad');
  await fxRun(c=>all(pop('🤕',up(c.a,60),{size:44,d:1200}),word('RESACA DIPLOMÁTICA',up(c.a,100),{color:'#c9a8ff',size:16,d:1300}),sprA(c.s,[{transform:'none'},{transform:'rotate(8deg) translateY(6px)'},{transform:'rotate(-6deg)'},{transform:'none'}],1000)),s);
  await say(`Se acaba el Modo Rancho de ${label(u)}… y llega la Resaca diplomática.`,'🤕 Hasta el final del próximo turno recibe un 50% más de daño.');
}
// Váyase: el rival se tiene que ir del plató y entra otro de su equipo al azar
async function echarDelPlato(s){
  const t=active(1-s),side=1-s;
  const bench=B.teams[side].map((m,i)=>({m,i})).filter(x=>x.i!==B.act[side]&&x.m.hp>0);
  if(!bench.length){await say(`${label(t)} no tiene a nadie que le sustituya.`,'Se queda… de momento.');return;}
  const idx=bench[rndE(bench.length)].i;
  await say(`¡${label(t)} se tiene que ir del plató!`,null,{bub:{s:side,m:t,line:t.p.id==='felipe'?'Usted habla catalán en la intimidad.':'¡Pero si acabo de llegar!'}});
  await fxRun(c=>all(sprA(c.s,[{transform:'none',opacity:1},{transform:`translateX(${c.s===ME?-260:260}px) rotate(${c.s===ME?-20:20}deg)`,opacity:0}],650,{ease:'ease-in'}),rise('💨',c.a,{n:4,size:22})),side);
  spriteOut(side);
  await doSwitch(side,idx,true);
}

// Armas de destrucción masiva: el informe, la búsqueda… y el resultado
async function fxAdm(c,hay){
  const f=$('#field'),W=f.clientWidth,H=f.clientHeight,at=P(W/2,H*.46);
  SND.sfx('news');
  const card=mk('<div class="admcard"><small>INFORME DE INTELIGENCIA</small><b>ARMAS DE DESTRUCCIÓN MASIVA</b><i>Fiabilidad: «créanme»</i></div>',14);
  card.animate([{transform:T(at,.3,-10),opacity:0},{transform:T(at,1.08,-3),opacity:1,offset:.6},{transform:T(at,1,-3),opacity:1}],{duration:420*FXS(),easing:'ease-out',fill:'forwards'});
  await sleep(1500);
  card.animate([{opacity:1},{opacity:0}],{duration:250*FXS(),fill:'forwards'});
  SND.sfx('search');
  const b=c.b,pts=[[-50,-30],[40,-50],[60,20],[-30,40],[-60,-10],[20,-10]];
  await all(run(mk('🔍',46),pts.map(([x,y],i)=>({transform:T(P(b.x+x,b.y+y),1,i%2?10:-10),opacity:1})),1500,{ease:'ease-in-out'}),
    ...[0,1,2].map(i=>pop('❓',P(b.x+(i-1)*50,b.y-50-(i%2)*20),{size:28,d:500,delay:250+i*380})));
  if(!hay){
    SND.sfx('cricket');
    await all(stamp('NO ENCONTRADAS',P(b.x,b.y-6),{d:1400}),pop('🤷',up(c.a,62),{size:46,d:1300,delay:200}));
    SND.sfx('trombone');await sleep(500);
  }else{
    SND.sfx('legend');
    await all(flashScr('#ffffff',380),word('¡EXISTÍAN!',P(W/2,H*.4),{color:'#ffe14d',size:38,d:1300,rot:-4}),shake(500,8));
  }
}

// Abdominales de acero: la resurrección
async function typeFx(el,txt){for(let i=1;i<=txt.length;i++){el.textContent=txt.slice(0,i);if(i%3===0)SND.sfx('blipbeep');await sleep(38);}}
async function fxResurreccion(c,m){
  const f=$('#field'),W=f.clientWidth,H=f.clientHeight,el=$('#sp'+c.s),row=el.closest('.row'),st=$('#stage');
  row.style.zIndex='7';
  // 1) se desploma y la pantalla se va a negro
  const caido={transform:'translateY(16px) rotate(-80deg) scale(.92)',filter:'grayscale(1) brightness(.6)'};
  const fall=el.animate([{transform:'none',filter:'none'},caido],{duration:700*FXS(),easing:'ease-in',fill:'forwards'});
  SND.sfx('faint');await sleep(650);
  const bk=document.createElement('div');bk.className='fxflash';bk.style.background='#000';bk.style.opacity='0';$('#fx').appendChild(bk);
  SND.sfx('flatline');
  await bk.animate([{opacity:0},{opacity:.95}],{duration:700*FXS(),fill:'forwards'}).finished.catch(()=>{});
  // 2) rótulos
  const t1=document.createElement('div');t1.className='rvtxt';$('#fx').appendChild(t1);
  await typeFx(t1,`${m.name} ha caído…`);await sleep(800);
  const t2=document.createElement('div');t2.className='rvtxt b';$('#fx').appendChild(t2);
  await typeFx(t2,'…pero no piensa dimitir.');await sleep(500);
  // 3) tres latidos, cada vez más fuertes
  for(let i=0;i<3;i++){
    SND.sfx('beat');shake(260+i*140,3+i*5);ring(c.a,{color:'#4d8bff',size:40+i*24,d:750});flashScr('#1f4fbf',280);
    t2.animate([{transform:'translate(-50%,0) scale(1)'},{transform:`translate(-50%,0) scale(${1.12+i*.06})`},{transform:'translate(-50%,0) scale(1)'}],{duration:300});
    await sleep(i<2?650:420);
  }
  t1.remove();t2.remove();
  // 4) rayo: el plató se vuelve azul gaviota
  SND.sfx('thunder');
  await all(zigzag(P(c.a.x-14,0),c.a,{color:'#bfe0ff',d:520,w:7}),zigzag(P(c.a.x+36,0),c.a,{color:'#ffffff',d:520,w:4,delay:120}),flashScr('#ffffff',460,150),shake(500,12));
  st.classList.add('pp');
  bk.animate([{opacity:.95},{opacity:0}],{duration:700*FXS(),fill:'forwards'});
  // 5) se levanta flotando
  const alto={transform:'translateY(-40px) scale(1.12)',filter:'brightness(1.5) drop-shadow(0 0 18px #8fc0ff)'};
  fall.cancel();SND.sfx('rise');
  const lev=el.animate([caido,alto],{duration:950*FXS(),easing:'ease-out',fill:'forwards'});
  await all(lev.finished.catch(()=>{}),rise(['✨','💙','✨'],c.a,{n:10,spread:120,size:20,stagger:70}));
  // 6) se arranca la chaqueta
  SND.sfx('rip');shake(450,10);
  const img=el.querySelector('img');if(img)img.src=IMG('azores-playa');
  await all(burst(['👔','🧥','👞','🎽'],c.a,{n:10,r:130,size:30,d:1100}),word('¡RAAAS!',up(c.a,92),{color:'#ffffff',size:32,d:900}),flashScr('#ffffff',320));
  // 7) adiós al bigote
  SND.sfx('razor');
  await all(fly('🪒',P(c.a.x-80,c.a.y-24),P(c.a.x+80,c.a.y-24),{d:650,size:36,ease:'linear'}),word('¡ADIÓS, BIGOTE!',up(c.a,96),{color:'#ffd36b',size:20,d:1100,delay:300}));
  // 8) contador de abdominales
  const ab=mk('<div class="abscnt"><small>ABDOMINALES</small><b>0</b></div>',16);ab.style.opacity='1';ab.style.transform=T(P(W/2,H*.22));
  const nb=ab.querySelector('b');
  for(const [n,ms] of [[1,260],[2,220],[3,190],[10,150],[25,120],[50,100],[100,90],[200,80],[350,80],[499,300],[500,0]]){
    nb.textContent=n;SND.sfx(n===500?'crit':'thud');
    ab.animate([{transform:T(P(W/2,H*.22),1.25)},{transform:T(P(W/2,H*.22),1)}],{duration:160*FXS(),fill:'forwards'});
    el.animate([alto,{transform:'translateY(-30px) scale(1.2,.95)',filter:alto.filter},alto],{duration:Math.max(70,ms*.8)*FXS()});
    if(ms)await sleep(ms);
  }
  await all(word('¡TABLETA!',P(W/2,H*.36),{color:'#ffd36b',size:26,d:900}),shake(500,12),burst('💪',c.a,{n:8,r:80,size:26}));
  ab.remove();
  // aterriza
  lev.cancel();
  await sprA(c.s,[alto,{transform:'translateY(6px) scale(1.25,.85)',filter:'none',offset:.6},{transform:'none',filter:'none'}],450,{ease:'ease-in'});
  SND.sfx('thud');shake(500,14);
  // 9) el gran cartel
  SND.music('gaviota');SND.sfx('bigfanfare');setTimeout(()=>SND.sfx('applause'),400);setTimeout(()=>SND.sfx('gull'),700);
  const card=document.createElement('div');card.className='rvcard';card.innerHTML=`<small>⭐ ABDOMINALES DE ACERO ⭐</small>¡${esc(m.name.toUpperCase())}<br>SE NIEGA A DIMITIR!`;card.style.opacity='0';$('#fx').appendChild(card);
  const gull=(y,d,delay,sc)=>run(mk(`<span class="fxgull">${GAVIOTA}</span>`,16),[{transform:T(P(-60,y),sc,0),opacity:1},{transform:T(P(W*.33,y-16),sc,-4),opacity:1,offset:.33},{transform:T(P(W*.66,y+8),sc,3),opacity:1,offset:.66},{transform:T(P(W+60,y-10),sc,0),opacity:1}],d,{delay,ease:'linear'});
  await all(letterbox(2900),
    run(card,[{opacity:0,transform:'translate(-50%,-50%) scale(3.2) rotate(-10deg)'},{opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(-4deg)',offset:.1},{opacity:1,transform:'translate(-50%,-50%) scale(1.05) rotate(-4deg)',offset:.5},{opacity:1,transform:'translate(-50%,-50%) scale(1) rotate(-4deg)',offset:.9},{opacity:0,transform:'translate(-50%,-50%) scale(1) rotate(-4deg)'}],2900,{ease:'ease-out'}),
    gull(H*.18,2200,0,1),gull(H*.3,2600,300,.7),gull(H*.12,2400,700,.55),
    rain(['🔵','⚪','🎉','💙'],P(W/2,H/2),{n:22,size:24,spread:W,h:H/2+40,stagger:45,d:1100}),
    ...[0,1,2,3].map(i=>word('¡Azores!',P(40+Math.random()*(W-80),40+Math.random()*(H-80)),{color:'#7fb0ff',size:22,d:700,delay:500+i*320,rot:(Math.random()-.5)*20})),
    ring(c.a,{color:'#4d8bff',size:60,d:900}),ring(c.a,{color:'#ffffff',size:60,d:900,delay:200}),ring(c.a,{color:'#4d8bff',size:60,d:900,delay:400}),
    (async()=>{await sleep(300);await glow(c.s,'#4d8bff',2200);})());
  // 10) ¡España va bien!
  SND.sfx('crit');SND.sfx('chant');
  await all(stamp('¡ESPAÑA VA BIEN!',P(W/2,H*.45),{d:1500}),shake(600,12),burst(['💪','💙','⭐'],c.a,{n:10,r:90,size:26,d:1000}));
  row.style.zIndex='';
}
async function reviveAzores(s){
  const m=active(s);
  m.revived=true;m.justRevived=true;
  clearBubbles();SND.music(null);$('#msgText').textContent='…';$('#msgSub').hidden=true;
  await fxRun(c=>fxResurreccion(c,m),s);
  m.playa=true;m.hp=Math.max(1,Math.floor(m.max/2));m.status=null;m.slp=0;m.vol={};m.stages={atk:0,def:0,spa:0,spd:0,spe:0};m.types=m.p.types.slice();
  m.moves=m.moves.map(x=>PLAYA[x.id]?{id:PLAYA[x.id],pp:MOVES[PLAYA[x.id]].pp}:x);
  const el=$('#sp'+s);if(el){el.getAnimations().forEach(a=>a.cancel());const img=el.querySelector('img');if(img)img.src=monImg(m);}
  renderPlates();updateMusic();
  await verHab(m,'No dimite: vuelve sin camiseta',true);
  await say(`¡${label(m)} se niega a dimitir!`,'Vuelve sin camiseta con la mitad de la vida. Forma Playa: +50% Ataque y Velocidad, −30% Defensa.',{bub:{s,m,line:'¡España va bien!'}});
  await say('«Estamos trabajando en ello» pasa a ser «500 abdominales».');
}
