'use strict';
/* =====================================================================
   ESCENAS DE LOS MOMENTOS ESTRELLA (solo lo que se ve; el efecto está en motor/estrellas.js).
   Cada escena ocupa todo el plató durante unos segundos, con su música apagada, sus rótulos
   y un clímax. Al acabar, el político se queda con su marca (pintaMarca) y, si el efecto dura
   varios turnos, el plató lo recuerda (decoEstrellas / stageEstrellas).
   ===================================================================== */

const dims=()=>{const f=$('#field');return{W:f.clientWidth,H:f.clientHeight};};
function escCapa(bg){const e=document.createElement('div');e.className='esc';e.style.background=bg;e.style.opacity='0';$('#fx').appendChild(e);return e;}
function hijo(p,cls,html,css){const e=document.createElement('div');e.className=cls;if(html!==undefined)e.innerHTML=html;if(css)e.style.cssText=css;p.appendChild(e);return e;}
const entra=(e,d=400)=>anim(e,[{opacity:0},{opacity:1}],d);
const sale=(e,d=400)=>anim(e,[{opacity:1},{opacity:0}],d);
const retrato=(id,extra='')=>`<img src="${IMG(id)}" alt="">${extra}`;
async function cuenta(el,de,a,ms,fmt=n=>n,sfx='blip'){const pasos=Math.min(28,Math.abs(a-de)||1);for(let i=1;i<=pasos;i++){el.textContent=fmt(Math.round(de+(a-de)*i/pasos));if(sfx&&i%2)SND.sfx(sfx);await sleep(ms/pasos);}}
const azarV=(a,b)=>a+Math.random()*(b-a);   // solo para lo visual

// Cartel de presentación: se oscurece el plató, brilla la estrella y entra el político con el nombre del momento
async function cartelEstrella(s){
  const u=active(s),E=ESTRELLAS[u.p.id];
  SND.music(null);SND.sfx('rise');
  await fxRun(async c=>{
    const bk=capaNegra();bk.animate([{opacity:0},{opacity:.85,offset:.15},{opacity:.85,offset:.85},{opacity:0}],{duration:2300*FXS(),fill:'forwards'});
    const {W,H}=dims(),centro=P(W/2,H*.45);
    const tarjeta=mk(`<div class="estcard"><div class="estrayo"></div><img src="${IMG(u.p.id)}" alt=""><div class="esttxt"><small>⭐ MOMENTO ESTRELLA</small><b>${E.e} ${esc(E.n)}</b><i>${esc(E.frase)}</i></div></div>`,16);
    setTimeout(()=>SND.sfx('bigfanfare'),250*FXS());
    await all(run(tarjeta,[{transform:T(P(centro.x-260,centro.y),.9,-8),opacity:0},{transform:T(centro,1.05,0),opacity:1,offset:.14},{transform:T(centro,1,0),opacity:1,offset:.82},{transform:T(P(centro.x+260,centro.y),.9,8),opacity:0}],2300,{ease:'ease-out'}),
      burst(['⭐','✨','⭐'],centro,{n:12,r:150,size:26,d:1100,delay:200}));
  },s);
}

// Lanza la escena id del lado s (data: lo que necesite saber, p. ej. las vidas de Sumar)
async function escena(s,id,data){
  const fn=ESC[id];if(!fn)return;
  SND.music(null);
  {const E=ESTRELLAS[active(s).p.id];const mt=$('#msgText');if(E&&mt){mt.textContent=`⭐ ${E.n}`;$('#msgSub').hidden=true;}}
  await fxRun(c=>fn(c,data||{}),s);
  updateMusic();
}

// Un golpe de Sumar: el compañero asoma junto a Yolanda y suelta su ataque
async function fxSumarGolpe(c,m,mv,id){
  const lado=c.b.x>c.a.x?-1:1,at=P(c.a.x+lado*46,c.a.y-50);
  SND.sfx('pop');
  pop(`<div class="sumacara"><img src="${IMG(m.p.id)}" alt=""><b>${esc(mv.name)}</b></div>`,at,{size:13,d:1500});
  await sleep(350);
  SND.move(id);const f=FX[id];
  if(f)await (Array.isArray(f)?f[rnd(f.length)]:f)(c);else await all(lunge(c),burst(['💥','✨'],c.b,{n:7,r:55,size:24}));
}

// Un tuit del hilo de Rufián (2/3 y 3/3), al final del turno
async function escTuit(c,n){
  SND.sfx('tweet');
  const tw=mk(`<div class="esc-tuit"><b>@rufian</b> · ${n}/3<br>${n===2?'Y lo peor no es eso. Lo peor es que…':'Fin del hilo. Gracias por venir a mi charla TED.'}</div>`,13);
  await all(run(tw,[{transform:T(up(c.a,40),.3),opacity:0},{transform:T(up(c.b,60),1),opacity:1,offset:.45},{transform:T(up(c.b,60),1),opacity:1,offset:.85},{transform:T(c.b,.4),opacity:0}],1500,{ease:'ease-out'}),
    rise(['❤️','🔁','🔔'],c.b,{n:8,size:20,spread:110,delay:500}),
    sleep(1250).then(()=>{SND.sfx('pow');return all(pop('💥',c.b,{size:70,d:600}),shake(450,9),burst(['🔁','🔁','❤️','🔔'],c.b,{n:16,r:100,size:22,d:900}),ring(c.b,{color:'#1d9bf0',size:60,d:700}));}));
}

const ESC={
  /* ---------- Sánchez: la carta, cinco días y «¡Pedro, quédate!» ---------- */
  async sanchez(c){
    const {W,H}=dims(),cp=escCapa('radial-gradient(circle at 50% 35%,#4a1622,#12070c 75%)');await entra(cp);
    const carta=hijo(cp,'esc-carta','<b></b><p></p><i></i>');
    await anim(carta,[{transform:'translate(-50%,30%) rotate(-6deg)',opacity:0},{transform:'translate(-50%,-50%) rotate(-2deg)',opacity:1}],500);
    SND.sfx('tvon');
    await typeFx(carta.querySelector('b'),'Querida ciudadanía:');
    await typeFx(carta.querySelector('p'),'Necesito parar y reflexionar. Me tomo unos días.');
    SND.sfx('flip');carta.querySelector('i').textContent='P. S.';await sleep(700);
    SND.sfx('whoosh');
    await anim(carta,[{transform:'translate(-50%,-50%) rotate(-2deg)',opacity:1},{transform:'translate(-50%,-50%) rotate(25deg) scale(.15)',opacity:0}],420);
    await fly('✉️',P(W/2,H/2),P(W+40,-40),{size:54,d:550,spin:40});
    const cal=hijo(cp,'esc-cal','<small>ABRIL</small><b>24</b><i>DÍA 1</i>');
    await anim(cal,[{transform:'translate(-50%,-50%) scale(.4)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],300);
    for(let d=1;d<=5;d++){cal.querySelector('b').textContent=23+d;cal.querySelector('i').textContent='DÍA '+d;SND.sfx('flip');
      cal.animate([{transform:'translate(-50%,-50%) rotateX(80deg)'},{transform:'translate(-50%,-50%) rotateX(0)'}],{duration:260*FXS(),easing:'ease-out'});await sleep(430);}
    await sale(cal,250);
    SND.sfx('chant');setTimeout(()=>SND.sfx('applause'),300);
    const fila=[...Array(9)].map((_,i)=>pop(i%3===1?'✊':'🪧',P(W*(i+.5)/9,H*.86),{size:34,d:2200,delay:i*70}));
    await all(...fila,...[0,1,2].map(i=>word('¡PEDRO, QUÉDATE!',P(W*azarV(.3,.7),H*(.22+i*.2)),{color:'#ff6b5a',size:20,d:900,delay:i*550,rot:azarV(-10,10)})));
    await sale(cp,350);
    await all(sprA(c.s,[{opacity:1,transform:'none'},{opacity:.15,transform:'translateY(-14px) scale(.9)'}],700,{ease:'ease-in'}),rise('💨',c.a,{n:4,size:22}));
  },
  /* ---------- Sánchez vuelve: cámara lenta, gafas de sol y aura roja ---------- */
  async sanchezVuelve(c){
    const {W,H}=dims(),cp=escCapa('radial-gradient(circle at 50% 45%,#5a0d0d,#000 70%)');await entra(cp,300);
    SND.sfx('beat');await sleep(350);SND.sfx('beat');await sleep(450);
    const r=hijo(cp,'esc-retrato',retrato('sanchez','<span class="gafas">🕶️</span>'),`left:50%;top:56%;height:${Math.round(H*.7)}px`);
    SND.sfx('rise');
    await anim(r,[{transform:'translate(-50%,-50%) scale(.55)',opacity:0,filter:'brightness(3)'},{transform:'translate(-50%,-50%) scale(1)',opacity:1,filter:'brightness(1) drop-shadow(0 0 22px #ff3b2f)'}],1500,{ease:'ease-out'});
    SND.sfx('bigfanfare');setTimeout(()=>SND.sfx('applause'),200);
    await all(flashScr('#ffffff',400),shake(500,9),word('¡SIGO!',P(W/2,H*.2),{color:'#ff4a3d',size:40,d:1300,rot:-5}),ring(P(W/2,H*.55),{color:'#ff4a3d',size:90,d:900}),ring(P(W/2,H*.55),{color:'#ffffff',size:90,d:900,delay:200}));
    await sale(cp,300);$('#sp'+c.s).style.opacity='';
    await all(sprA(c.s,[{opacity:.2,transform:'scale(.6)'},{opacity:1,transform:'scale(1.15)',offset:.6},{opacity:1,transform:'none'}],600,{ease:'ease-out'}),glow(c.s,'#ff4a3d',1100));
  },
  /* ---------- Feijóo: noche electoral… y mayoría absoluta en su cabeza ---------- */
  async feijoo(c){
    const {W,H}=dims(),cp=escCapa('linear-gradient(#0d2350,#06112a)');await entra(cp);
    SND.sfx('news');
    const tv=hijo(cp,'esc-tv','<div class="cab">🗳️ NOCHE ELECTORAL · ESCRUTINIO</div><div class="num"><b>0</b><small>ESCAÑOS</small></div><div class="barra"><i></i><u></u><em>MAYORÍA 176</em></div><div class="pie"></div>');
    await anim(tv,[{transform:'translate(-50%,-50%) scale(.8)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],350);
    const nb=tv.querySelector('.num b'),fill=tv.querySelector('.barra i'),pie=tv.querySelector('.pie');
    const llena=(n,ms)=>fill.animate([{width:fill.style.width||'0%'},{width:(n/200*100)+'%'}],{duration:ms*FXS(),fill:'forwards',easing:'ease-out'}).finished.then(()=>fill.style.width=(n/200*100)+'%').catch(()=>{});
    await all(cuenta(nb,0,137,1700),llena(137,1700));
    SND.sfx('applause');pie.textContent='¡Primera fuerza!';await sleep(700);
    SND.sfx('trombone');pie.textContent='…pero faltan 39 para gobernar.';pie.classList.add('mal');await sleep(1300);
    // sueña
    pie.classList.remove('mal');pie.textContent='';
    const yo=hijo(cp,'esc-retrato',retrato('feijoo'),`left:22%;top:84%;height:${Math.round(H*.34)}px`);
    await anim(yo,[{transform:'translate(-50%,10%)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],350);
    const nube=hijo(cp,'esc-sueno','💭');await entra(nube,300);
    cp.animate([{filter:'none'},{filter:'hue-rotate(-30deg) saturate(1.6) blur(.5px)'}],{duration:500*FXS(),fill:'forwards'});
    for(const n of [150,165,176]){SND.sfx('beat');nb.textContent=n;await llena(n,260);await sleep(120);}
    SND.sfx('crit');SND.sfx('bigfanfare');setTimeout(()=>SND.sfx('applause'),300);
    nb.textContent='190';llena(190,300);pie.textContent='(en su cabeza)';
    await all(flashScr('#ffffff',400),shake(500,8),word('¡MAYORÍA ABSOLUTA!',P(W/2,H*.16),{color:'#4aa3ff',size:24,d:1700,rot:-4}),
      rain(['🎉','🎊','🔵','🎈'],P(W/2,H*.9),{n:24,spread:W,h:H,size:24,stagger:35,d:1100}));
    await sale(cp,350);
  },
  /* ---------- Ayuso: Madrid de noche, terrazas y «Comunismo o libertad» ---------- */
  async ayuso(c){
    const {W,H}=dims(),cp=escCapa('linear-gradient(#170b2c,#3b1a1f)');await entra(cp);
    const neon=hijo(cp,'esc-neon','MADRID');
    for(let i=0;i<3;i++){SND.sfx('zap');neon.style.opacity=i%2?'.25':'1';await sleep(160);}neon.style.opacity='1';neon.classList.add('on');
    const tz=[...Array(6)].map((_,i)=>hijo(cp,'esc-terraza','⛱️<span>🍺</span>',`left:${(i+.5)/6*100}%;opacity:0`));
    for(const t of tz){SND.sfx('ding');anim(t,[{transform:'translate(-50%,20px)',opacity:0},{transform:'translate(-50%,0)',opacity:1}],250);await sleep(170);}
    const pap=hijo(cp,'esc-papeleta','<small>PAPELETA</small><div><span class="box"></span>COMUNISMO</div><div class="lib"><span class="box"></span>LIBERTAD</div>');
    await anim(pap,[{transform:'translate(-50%,-50%) rotate(-12deg) scale(.4)',opacity:0},{transform:'translate(-50%,-50%) rotate(-3deg) scale(1)',opacity:1}],400);
    await sleep(500);
    const box=pap.querySelector('.lib .box');SND.sfx('thud');box.textContent='✔';box.classList.add('si');
    pap.animate([{transform:'translate(-50%,-50%) rotate(-3deg) scale(1.15)'},{transform:'translate(-50%,-50%) rotate(-3deg) scale(1)'}],{duration:250*FXS()});
    await sleep(600);
    SND.sfx('fireworks');setTimeout(()=>SND.sfx('applause'),250);
    await all(sale(pap,300),...[0,1,2,3].map(i=>burst(['🎆','✨','🍻'],P(W*azarV(.2,.8),H*azarV(.2,.5)),{n:9,r:70,size:22,d:900,delay:i*260})),
      word('¡LIBERTAD!',P(W/2,H*.42),{color:'#ffd23f',size:40,d:1600,rot:-6,delay:200}),rain(['🍺','🍻','🍺'],P(W/2,H*.85),{n:14,spread:W,h:H*.8,size:24,stagger:60,d:1000}));
    await sale(cp,350);
  },
  /* ---------- Almeida: Filomena ---------- */
  async almeida(c){
    const {W,H}=dims(),cp=escCapa('linear-gradient(#1c2c40,#3d5571)');await entra(cp);
    SND.sfx('news');
    const aviso=hijo(cp,'esc-aviso','⚠️ AEMET · AVISO ROJO POR NEVADAS');
    await anim(aviso,[{transform:'translateX(-100%)'},{transform:'none'}],350);
    const blanco=hijo(cp,'esc-blanco','',`opacity:0`);
    const nieve=[];for(let k=0;k<4;k++){SND.sfx('whoosh');nieve.push(rain(['❄️','❄️','🌨️'],P(W/2,H),{n:14+k*6,spread:W*1.1,h:H+30,size:18+k*5,stagger:28,d:1300-k*120}));
      blanco.animate([{opacity:k*.22},{opacity:(k+1)*.22}],{duration:550*FXS(),fill:'forwards'});await sleep(550);}
    await all(...nieve);
    const rot=hijo(cp,'esc-rotulo oscuro','');await typeFx(rot,'Madrid, enero de 2021.');await sleep(400);
    const r=hijo(cp,'esc-retrato',retrato('almeida'),`left:50%;top:60%;height:${Math.round(H*.55)}px`);
    SND.sfx('ice');
    await anim(r,[{transform:'translate(-50%,40%)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],450);
    const pala=P(W*.68,H*.62);
    for(let i=0;i<5;i++){SND.sfx('snip');fly('❄️',pala,P(pala.x+azarV(30,140),pala.y-azarV(60,160)),{size:26,d:500,arc:60,spin:180});
      r.animate([{transform:'translate(-50%,-50%) rotate(0)'},{transform:'translate(-50%,-50%) rotate(6deg)'},{transform:'translate(-50%,-50%) rotate(0)'}],{duration:280*FXS()});await sleep(240);}
    pop('⛏️',pala,{size:44,d:1400});
    SND.sfx('applause');
    await word('¡QUE NADIE COJA EL COCHE!',P(W/2,H*.27),{color:'#1c4f8a',size:19,d:1500,rot:-4});
    await sale(cp,350);
  },
  /* ---------- Abascal: 722 → 1492 sobre el mapa ---------- */
  async abascal(c){
    const {W,H}=dims(),cp=escCapa('radial-gradient(circle at 50% 50%,#f1e2b4,#b99a5c 90%)');await entra(cp);
    const IB='2.8,8.6 7.7,5.0 11.6,2.2 22.6,3.6 33.0,4.3 38.0,5.0 44.0,5.0 53.9,10.1 62.2,11.5 72.1,13.0 66.0,19.4 60.5,21.6 58.9,24.5 53.9,29.5 52.2,33.1 55.0,38.9 51.2,41.8 50.1,46.8 41.8,53.3 40.2,52.6 29.7,53.3 24.2,57.6 23.1,58.3 19.3,54.7 16.0,49.7 10.5,51.1 4.4,51.1 5.0,44.6 1.7,38.2 2.2,33.8 6.1,25.2 6.1,20.9 5.0,15.8 5.5,13.7';
    const mapa=hijo(cp,'esc-mapa',`<svg viewBox="-2 -2 77 63"><polygon points="${IB}" class="base"/><polygon points="${IB}" class="verde"/><polygon points="${IB}" class="borde"/></svg>`);
    const ano=hijo(cp,'esc-ano','722');
    await entra(mapa,400);
    const verde=mapa.querySelector('.verde');
    verde.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:2600*FXS(),fill:'forwards',easing:'ease-in-out'});
    const carga=(async()=>{for(let i=0;i<3;i++){SND.sfx('hooves');const w=80+i*16;await run(galope(w,true),[{transform:T(P(W+w,H*(.35+i*.2))),opacity:1},{transform:T(P(-w,H*(.42+i*.2))),opacity:1}],850,{ease:'linear'});}})();
    await all(cuenta(ano,722,1492,2600,n=>n,null),carga);
    SND.sfx('thud');SND.sfx('chant');
    await all(shake(500,8),word('¡SANTIAGO Y CIERRA ESPAÑA!',P(W/2,H*.5),{color:'#fff3c4',size:19,d:1500,rot:-5}),ring(P(W/2,H*.5),{color:'#3fa34d',size:90,d:900}));
    await sale(cp,350);
  },
  /* ---------- Iglesias: consulta a las bases. Papeleta, voto (que da igual), recuento amañado y marioneta ---------- */
  async iglesias(c,{q,rival,vota}){
    const {W,H}=dims(),cp=escCapa('radial-gradient(circle at 50% 28%,#7a37a8,#22093a 78%)');await entra(cp);
    // Cabecera de «evento histórico»
    const cab=hijo(cp,'esc-bases-cab','<small>🔴 EN DIRECTO · VOTACIÓN HISTÓRICA</small><b>CONSULTA A LAS BASES</b>');
    SND.sfx('news');await anim(cab,[{transform:'translate(-50%,-140%)'},{transform:'translate(-50%,0)'}],380,{ease:'cubic-bezier(.2,1.4,.4,1)'});
    const pablo=hijo(cp,'esc-retrato',retrato('iglesias'),`left:16%;top:88%;height:${Math.round(H*.3)}px`);
    anim(pablo,[{transform:'translate(-50%,-50%) translateY(80px)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],350,{ease:'ease-out'});
    // La papeleta
    const pap=hijo(cp,'esc-papeleta',`<small>PAPELETA OFICIAL · VOTO LIBRE*</small><p>${esc(q.q)}</p>
      <div class="pb"><button type="button" class="si">${esc(q.si)}</button><button type="button" class="no">${esc(q.no)}</button></div><i>*libre, lo que se dice libre…</i>`);
    SND.sfx('whoosh');await anim(pap,[{transform:'translate(-50%,-50%) scale(.3) rotate(-12deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1) rotate(-1deg)',opacity:1}],420,{ease:'cubic-bezier(.2,1.5,.4,1)'});
    const si=pap.querySelector('.si'),no=pap.querySelector('.no');
    // El «no» se escapa del dedo (y encoge cada vez)
    let huidas=0;const huye=e=>{if(e)e.preventDefault();huidas++;SND.sfx('wobble');
      const w=pap.clientWidth,h=pap.clientHeight;no.style.position='absolute';
      no.style.left=Math.round(8+Math.random()*(w*.55))+'px';no.style.top=Math.round(h*.55+Math.random()*(h*.3))+'px';
      no.style.transform=`scale(${Math.max(.35,1-huidas*.2)}) rotate(${Math.round(Math.random()*30-15)}deg)`;};
    let voto;
    if(vota){
      no.addEventListener('pointerenter',huye);no.addEventListener('pointerdown',e=>{if(huidas<4)huye(e);});
      voto=await new Promise(res=>{si.onclick=()=>res('si');no.onclick=()=>{if(huidas>=4)res('no');};setTimeout(()=>res('si'),12000);});
    }else{
      // Sin votante (la máquina, o el multijugador): una mano va a por el «no»… que se escapa, y acaba en el «sí»
      await sleep(600);const r=pap.getBoundingClientRect(),cr=cp.getBoundingClientRect(),ab=no.getBoundingClientRect(),sb=si.getBoundingClientRect();
      const pn=P(ab.left-cr.left+ab.width/2,ab.top-cr.top+ab.height/2),ps=P(sb.left-cr.left+sb.width/2,sb.top-cr.top+sb.height/2);
      await fly('👆',P(W*.85,H*.95),pn,{size:40,d:500});huye();await sleep(250);
      await fly('👆',pn,ps,{size:40,d:380});voto='si';
    }
    // Votes lo que votes…
    (voto==='si'?si:no).classList.add('marcado');SND.sfx('thud');await sleep(350);
    const urna=hijo(cp,'esc-urna','🗳️');
    await anim(urna,[{transform:'translate(-50%,-50%) scale(0)'},{transform:'translate(-50%,-50%) scale(1)'}],250,{ease:'cubic-bezier(.2,1.6,.4,1)'});
    SND.sfx('whoosh');
    await anim(pap,[{transform:'translate(-50%,-50%) scale(1) rotate(-1deg)'},{transform:`translate(-50%,-50%) translateY(${H*.32}px) scale(.08) rotate(25deg)`,opacity:.6}],520,{ease:'ease-in'});
    pap.remove();SND.sfx('thud');await anim(urna,[{transform:'translate(-50%,-50%) scale(1.3)'},{transform:'translate(-50%,-50%) scale(1)'}],220);
    // Recuento… muy limpio
    const rec=hijo(cp,'esc-recuento',`<div class="fila"><span>SÍ</span><i><u class="bs"></u></i><b class="ns">0%</b></div><div class="fila no"><span>NO</span><i><u class="bn"></u></i><b class="nn">0%</b></div><small></small>`);
    await entra(rec,250);
    const fin=99+Math.floor(Math.random()*9)/10,ns=rec.querySelector('.ns'),nn=rec.querySelector('.nn'),bs=rec.querySelector('.bs'),bn=rec.querySelector('.bn');
    for(let k=1;k<=24;k++){const v=fin*k/24;ns.textContent=v.toFixed(1).replace('.',',')+'%';bs.style.width=v+'%';
      const vn=voto==='no'&&k<8?k*6:Math.max(0,(100-fin)*k/24);nn.textContent=vn.toFixed(1).replace('.',',')+'%';bn.style.width=vn+'%';
      if(k%2)SND.sfx('blip');await sleep(55);}
    rec.querySelector('small').textContent='Participación: '+['3 personas y un perro','el primo de Pablo (votó 4 veces)','12 inscritos y medio','toda la asamblea (Pablo)'][Math.floor(Math.random()*4)];
    await sleep(500);
    // ¡Lo que diga Pablo!
    // (el recuento se aparta para que el sello se vea encima de todo)
    await all(sale(rec,200),sale(urna,200));rec.remove();urna.remove();
    SND.sfx('crit');SND.sfx('chant');
    await all(flashScr('#e9d2ff',400),shake(500,10),stamp('LO QUE DIGA PABLO',P(W/2,H*.45),{d:1500}),burst(['🗳️','✊','📜'],P(W/2,H*.45),{n:12,r:130,size:26,d:1000}));
    // El rival, convertido en marioneta de las bases
    const mar=hijo(cp,'esc-marioneta',`<div class="cruz"></div><div class="hilos"></div><img src="${IMG(rival)}" alt="">`);
    SND.sfx('rip');
    await anim(mar,[{transform:'translate(-50%,-50%) translateY(-60px)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],400,{ease:'cubic-bezier(.2,1.4,.4,1)'});
    mar.querySelector('img').animate([{transform:'rotate(-8deg) translateY(0)'},{transform:'rotate(8deg) translateY(-10px)'},{transform:'rotate(-8deg) translateY(0)'}],{duration:700,iterations:3});
    SND.sfx('applause');
    await word('¡LAS BASES HAN HABLADO!',P(W/2,H*.18),{color:'#ffffff',size:22,d:1800,rot:-4});
    await sale(cp,350);
  },
  /* ---------- Yolanda: suma a todo el equipo y cada uno trae su ataque ---------- */
  async yolanda(c,{golpes}){
    const {W,H}=dims(),cp=escCapa('radial-gradient(circle at 50% 45%,#ffd6ea,#b8286a 85%)');await entra(cp);
    const n=golpes.length;
    const caras=golpes.map(({m,id},i)=>hijo(cp,'esc-cara'+(m.hp<=0?' caida':''),`<img src="${IMG(m.p.id)}" alt=""><b>${esc(MOVES[id].name)}</b>`,`left:${(i+.5)/n*100}%;top:46%`));
    for(const f of caras){SND.sfx('pop');await anim(f,[{transform:'translate(-50%,-50%) scale(0)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],280);}
    const mas=[];for(let i=1;i<n;i++)mas.push(hijo(cp,'esc-mas','+',`left:${i/n*100}%;top:40%`));
    for(const m of mas){SND.sfx('ding');await anim(m,[{transform:'translate(-50%,-50%) scale(0) rotate(-90deg)'},{transform:'translate(-50%,-50%) scale(1) rotate(0)'}],250);}
    if(golpes.some(g=>g.m.hp<=0)){const r=hijo(cp,'esc-rotulo oscuro','');await typeFx(r,'Aquí no se queda nadie atrás');}
    await sleep(500);
    SND.sfx('rise');
    await all(...caras.map(f=>anim(f,[{left:f.style.left,transform:'translate(-50%,-50%) scale(1)'},{left:'50%',transform:'translate(-50%,-50%) scale(.6)'}],600,{ease:'ease-in'})),...mas.map(m=>sale(m,300)));
    const gran=hijo(cp,'esc-gran','+');
    SND.sfx('crit');SND.sfx('chant');
    await all(flashScr('#ffffff',380),anim(gran,[{transform:'translate(-50%,-50%) scale(0) rotate(-180deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1.2) rotate(0)',opacity:1,offset:.6},{transform:'translate(-50%,-50%) scale(1) rotate(0)',opacity:1}],700),
      word('¡SUMAMOS!',P(W/2,H*.15),{color:'#ff3d8b',size:32,d:1500,rot:-5}),burst(['💖','✊','✨'],P(W/2,H*.46),{n:14,r:150,size:24,d:1100}));
    await sleep(300);await sale(cp,350);
  },
  /* ---------- Puigdemont: Operación Jaula y el trile de coches ---------- */
  async puigdemont(c){
    const {W,H}=dims(),cp=escCapa('linear-gradient(#0c1016,#1d2530)');await entra(cp);
    const luces=hijo(cp,'esc-sirena','<i></i><i></i>');
    SND.sfx('siren');
    const rot=hijo(cp,'esc-rotulo','');await typeFx(rot,'Barcelona, 8 de agosto de 2024');
    const rot2=hijo(cp,'esc-rotulo b','');await typeFx(rot2,'Operación Jaula');await sleep(300);
    await all(sale(rot,250),sale(rot2,250));
    const cartel=hijo(cp,'esc-sebusca',`<small>SE BUSCA</small><img src="${IMG('puigdemont')}" alt="">`);
    SND.sfx('thud');
    await anim(cartel,[{transform:'translate(-50%,-50%) scale(2.6) rotate(-14deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1) rotate(-4deg)',opacity:1}],300,{ease:'ease-in'});
    shake(300,6);await sleep(900);await sale(cartel,250);
    // trile de coches
    const xs=[.22,.5,.78],coches=xs.map(x=>hijo(cp,'esc-coche','<div class="cochepu"><img src="img/obj/coche.webp" alt=""><img class="ab" src="img/obj/coche-abierto.webp" alt=""></div>',`left:${x*100}%`));let pos=[0,1,2];
    await all(...coches.map(e=>entra(e,250)));
    for(let k=0;k<6;k++){const a=k%3,b=(k+1+(k%2))%3;[pos[a],pos[b]]=[pos[b],pos[a]];SND.sfx('screech');
      await all(...coches.map((e,i)=>anim(e,[{left:e.style.left},{left:xs[pos[i]]*100+'%'}],260,{ease:'ease-in-out'}).then(()=>e.style.left=xs[pos[i]]*100+'%')));}
    for(let i=0;i<2;i++){const x=W*xs[i];SND.sfx('search');await fly('🔍',P(x-50,H*.5),P(x,H*.55),{size:40,d:350});
      const cv=coches[pos.indexOf(i)];if(cv)cv.querySelector('.cochepu').classList.add('abierto');SND.sfx('door');await stamp('VACÍO',P(x,H*.48),{d:650});}
    sale(luces,300);
    SND.sfx('pow');
    const r=hijo(cp,'esc-retrato',retrato('puigdemont'),`left:78%;top:42%;height:${Math.round(H*.5)}px`);
    await all(anim(r,[{transform:'translate(-50%,-120%)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],380,{ease:'ease-out'}),flashScr('#ffffff',300));
    await all(word('¡SORPRESA!',P(W*.45,H*.2),{color:'#ffcf3d',size:30,d:1100,rot:-6}),pop('🥸',P(W*.5,H*.42),{size:60,d:1100,rot:-10}));
    await sale(cp,300);
  },
  /* ---------- Rufián: el hilo se hace viral ---------- */
  async rufian(c){
    const {W,H}=dims(),cp=escCapa('linear-gradient(#08151f,#0f2a3c)');await entra(cp);
    const mov=hijo(cp,'esc-movil','<div class="cab"><img src="'+IMG('rufian')+'" alt=""><b>Rufi Impresoras</b><small>@rufian · ahora</small></div><p class="tx"></p><div class="cnt"><span>💬 <b>0</b></span><span>🔁 <b>0</b></span><span>❤️ <b>0</b></span></div>');
    await anim(mov,[{transform:'translate(-50%,30%)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],400);
    SND.sfx('tweet');
    await typeFx(mov.querySelector('.tx'),'Hilo 🧵 1/3. Les voy a explicar una cosa muy despacito.');
    const nums=[...mov.querySelectorAll('.cnt b')],fmt=v=>v>=1e6?(v/1e6).toFixed(1).replace('.',',')+' M':v>=1e3?Math.round(v/1e3)+' K':''+v;
    const notis=['❤️','🔁','🔔','💬','❤️'];
    for(let k=1;k<=12;k++){const v=Math.round(Math.pow(10,k/2));nums.forEach((b,i)=>b.textContent=fmt(Math.round(v*[.3,.7,1][i])));
      SND.sfx(k%3?'blip':'tweet');pop(notis[k%notis.length],P(W*azarV(.08,.92),H*azarV(.1,.9)),{size:azarV(20,34),d:700});
      mov.animate([{transform:'translate(-50%,-50%) rotate(0)'},{transform:`translate(-50%,-50%) rotate(${k%2?1:-1}deg) scale(${1+k*.01})`},{transform:'translate(-50%,-50%) rotate(0)'}],{duration:120});
      await sleep(Math.max(90,330-k*22));}
    SND.sfx('crit');SND.sfx('ooh');
    await all(flashScr('#ffffff',400),shake(500,9),word('¡VIRAL!',P(W/2,H*.16),{color:'#3fc1ff',size:40,d:1400,rot:-6}),rain(['🔔','❤️','🔁'],P(W/2,H*.9),{n:18,spread:W,h:H,size:22,stagger:35,d:1000}));
    await sale(cp,300);
  },
  /* ---------- Rajoy: moción de censura, el bolso y la sobremesa ---------- */
  async rajoy(c){
    const {W,H}=dims(),cp=escCapa('radial-gradient(ellipse at 50% 110%,#6b1218 0 30%,#3a0a0d 31% 36%,#6b1218 37% 44%,#3a0a0d 45% 50%,#6b1218 51% 58%,#1c0507 59%)');await entra(cp);
    const rot=hijo(cp,'esc-rotulo','');await typeFx(rot,'31 de mayo de 2018');
    const rot2=hijo(cp,'esc-rotulo b','');await typeFx(rot2,'Moción de censura');await sleep(300);
    await all(sale(rot,250),sale(rot2,250));
    const reloj=hijo(cp,'esc-reloj','<i class="h"></i><i class="m"></i><b>14:00</b>');
    await entra(reloj,250);
    const hh=reloj.querySelector('.h'),mm=reloj.querySelector('.m'),hora=reloj.querySelector('b');
    hh.animate([{transform:'rotate(60deg)'},{transform:'rotate(300deg)'}],{duration:2400*FXS(),fill:'forwards',easing:'linear'});
    mm.animate([{transform:'rotate(0)'},{transform:'rotate(2880deg)'}],{duration:2400*FXS(),fill:'forwards',easing:'linear'});
    const comida=(async()=>{const g=['🍽️','🥃','🍷','🥩','🥃','☕'];for(let i=0;i<6;i++){SND.sfx(i%2?'glug':'ding');pop(g[i],P(W*(.62+(i%2)*.22),H*(.25+i*.11)),{size:30,d:800});await sleep(380);}})();
    await all(cuenta(hora,14,22,2400,n=>(n<10?'0':'')+n+':00','blip'),comida);
    await sale(reloj,250);
    // en el bar: la moción en la tele y él, de espaldas, con su copa
    const bar=hijo(cp,'esc-bar',`<div class="tele"><small>🔴 EN DIRECTO</small><b>MOCIÓN DE CENSURA</b><i>Votación en curso…</i></div><div class="barra"></div>`);SND.sfx('door');
    await entra(bar,300);
    const r=hijo(cp,'esc-retrato',retrato('rajoy'),`left:34%;top:66%;height:${Math.round(H*.48)}px`);
    await anim(r,[{transform:'translate(-50%,-50%) translateX(-60px)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],350);
    SND.sfx('glug');pop('🥃',P(W*.52,H*.68),{size:44,d:2000});
    await sleep(500);SND.sfx('cricket');
    await all(word('¡NI CASO!',P(W/2,H*.2),{color:'#ffd36b',size:32,d:1500,rot:-5}),rise(['💤','🍽️','🥃'],P(W*.34,H*.5),{n:5,size:22,spread:90}));
    await sale(cp,300);
  },
  /* ---------- Colau: Expropiación. El argumento del rival, con candado, se okupa ---------- */
  async colau(c,{id,dueno}){
    const {W,H}=dims(),mv=MOVES[id]||{name:'Argumento',type:'asa',power:0},tp=TYPES[mv.type]||{e:'💬',c:'#888'};
    const cp=escCapa('radial-gradient(circle at 50% 38%,#2c4426,#0c1409 78%)');await entra(cp);
    // 1. La «propiedad»: el argumento del rival, con su dueño y un candado
    const prop=hijo(cp,'esc-prop',`<small>PROPIEDAD PRIVADA</small><div class="pd">${dueno?`<img src="${IMG(dueno.p.id)}" alt="">`:''}<span>${dueno?esc(dueno.name):''}</span></div><b style="--tc:${tp.c}">${esc(mv.name)}</b><i>${tp.e} Pot ${mv.power}</i><span class="cand">🔒</span>`);
    SND.sfx('lock');
    await anim(prop,[{transform:'translate(-50%,-50%) scale(.4) rotate(6deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1) rotate(-2deg)',opacity:1}],420,{ease:'cubic-bezier(.2,1.5,.4,1)'});
    await sleep(500);
    // 2. Llega Ada con el megáfono y la gente
    const ada=hijo(cp,'esc-retrato',retrato('colau'),`left:18%;top:78%;height:${Math.round(H*.42)}px`);
    SND.sfx('megaphone');
    await anim(ada,[{transform:'translate(-50%,-50%) translateX(-120px)',opacity:0},{transform:'translate(-50%,-50%)',opacity:1}],380,{ease:'ease-out'});
    pop('📢',P(W*.32,H*.62),{size:44,d:1500,rot:-12});
    SND.sfx('chant');setTimeout(()=>SND.sfx('whistle'),350);
    const gente=[...Array(10)].map((_,i)=>rise([i%3?'✊':'🪧'],P(W*(i+.5)/10,H*.95),{n:1,spread:0,size:28,d:1600,delay:i*55}));
    await all(...gente,word('¡ES DE TODOS!',P(W*.66,H*.18),{color:'#7be08a',size:24,d:1100,rot:6}),word('¡EXPROPIACIÓN!',P(W*.66,H*.74),{color:'#ffd23f',size:22,d:1000,delay:350,rot:-8}));
    // 3. Palanca al candado… y fuera
    const cand=prop.querySelector('.cand');
    await fly('🔧',P(W*.3,H*.6),P(W*.5+70,H*.4-50),{size:40,d:380,spin:-300,arc:50});
    SND.sfx('rip');shake(350,8);cand.textContent='🔓';
    cand.animate([{transform:'rotate(0) scale(1)'},{transform:'rotate(-25deg) scale(1.4)'},{transform:'rotate(10deg) scale(1)'}],{duration:350*FXS()});
    await sleep(300);
    // 4. ¡EXPROPIADO! Sello rojo, pantallazo y temblor
    SND.sfx('crit');SND.sfx('thud');
    await all(flashScr('#ffffff',320),shake(600,12),stamp('EXPROPIADO',P(W/2,H*.4),{d:1500}),burst(['📄','🔑','✊'],P(W/2,H*.4),{n:12,r:120,size:24,d:900}));
    // 5. El argumento cruza el plató hasta el lado de Ada y se queda con cartel de «OKUPADO»
    SND.sfx('whoosh');
    await anim(prop,[{transform:'translate(-50%,-50%) scale(1) rotate(-2deg)'},{transform:`translate(-50%,-50%) translate(${-W*.28}px,${H*.08}px) scale(.62) rotate(-10deg)`}],520,{ease:'ease-in-out'});
    const cartel=hijo(prop,'okupado','EXPROPIADO');
    SND.sfx('applause');SND.sfx('fanfare');
    await all(anim(cartel,[{transform:'translate(-50%,-50%) scale(2.4) rotate(-14deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1) rotate(-14deg)',opacity:1}],300),
      word('¡ESTO AHORA ES DE TODOS!',P(W/2,H*.14),{color:'#ffffff',size:17,d:1700,rot:-4,delay:150}),
      rain(['🔑','✊','🪧'],P(W/2,H*.9),{n:18,spread:W,h:H*.9,size:22,stagger:45,d:1000}));
    await sleep(500);await sale(cp,350);
  }
};

// El argumento okupado ataca solo (final de cada turno): sale el cartel con su nombre y hace su animación de siempre
async function fxOkupa(c,id){
  const mv=MOVES[id];SND.sfx('megaphone');
  pop(`<div class="okupa-golpe" style="--tc:${TYPES[mv.type].c}"><small>🔑 EXPROPIADO</small><b>${esc(mv.name)}</b></div>`,up(c.a,70),{size:13,d:1400});
  await sleep(450);SND.move(id);const f=FX[id];
  if(f)await (Array.isArray(f)?f[rnd(f.length)]:f)(c);else await all(lunge(c),burst(['💥','✨'],c.b,{n:7,r:55,size:24}));
}
// Ataques de los momentos: el remate después de la escena
Object.assign(FX,{
  est_reconquista:async c=>{SND.sfx('hooves');const dir=c.b.x>c.a.x?1:-1;await all(run(galope(140,dir<0),[{transform:T(side(c,-30),.8),opacity:1},{transform:T(c.b,1.25),opacity:1}],620,{ease:'ease-in'}),lunge(c,{dist:60}));await all(shake(500,10),burst(['💥','🛡️','🐎'],c.b,{n:8,r:70,size:26}),word('¡RECONQUISTA!',up(c.b,90),{color:'#3fa34d',size:24,d:1000}));},
  est_waterloo:async c=>{SND.sfx('pow');await all(fly('🥸',up(c.a,40),c.b,{size:54,d:420,spin:360,arc:80}),lunge(c,{dist:50}));await all(burst(['💥','🚗'],c.b,{n:6,r:60,size:26}),shake(400,8));},
  est_viral:async c=>{
    SND.sfx('tweet');
    // una lluvia de móviles y tuits hacia el rival
    await all(...[...Array(9)].map((_,i)=>fly(i%3?'🔁':'📱',P(c.a.x+(Math.random()-.5)*60,c.a.y-20-Math.random()*30),P(c.b.x+(Math.random()-.5)*50,c.b.y-10+(Math.random()-.5)*30),{size:22+(i%3)*6,d:420,delay:i*55,arc:40+i*6,spin:i%2?200:-200})));
    // ¡impacto! explosiones en cadena
    SND.sfx('pow');SND.sfx('crit');
    const {W,H}=dims();
    await all(flashScr('#ffffff',380),shake(900,16),ring(c.b,{color:'#1d9bf0',size:70,d:800}),ring(c.b,{color:'#ffffff',size:70,d:800,delay:150}),ring(c.b,{color:'#1d9bf0',size:70,d:800,delay:300}),
      ...[0,1,2,3,4].map(i=>pop('💥',P(c.b.x+(i-2)*26+(Math.random()-.5)*16,c.b.y-10+(i%2?-26:14)),{size:56+i*8,d:650,delay:i*110})),
      ...[0,1,2].map(i=>sleep(i*170).then(()=>SND.sfx(i%2?'pop':'tweet'))));
    // y el contador de retuits se vuelve loco
    await all(burst(['🔁','❤️','🔁','🔔','💬'],c.b,{n:20,r:120,size:24,d:1000}),burst(['🔁','🔁','❤️'],c.b,{n:14,r:75,size:20,d:900,delay:200}),
      rain(['🔁','❤️','🔁','🔔'],P(W/2,H*.9),{n:26,spread:W,h:H,size:22,stagger:25,d:900}),
      word('🔁 1,2 M',up(c.b,95),{color:'#1d9bf0',size:26,d:1300}),stamp('VIRAL',P(c.b.x,c.b.y+28),{d:1200,delay:200}));
  },
});

// La marca de cada político que ya ha tenido su momento (ver renderField)
function pintaMarca(s){
  if(!B)return;const m=active(s),el=$('#sp'+s);if(!el)return;
  let mk_=el.querySelector('.marca');if(!mk_){mk_=document.createElement('span');mk_.className='marca';el.appendChild(mk_);}
  const on=!!(m.marca&&m.hp>0&&(!m.marca.mientras||(B.efe&&efe(s)[m.marca.mientras]>0)));el.classList.toggle('estrellado',on);
  if(on){if(mk_.textContent!==m.marca.e)mk_.textContent=m.marca.e;el.style.setProperty('--ac',m.marca.c);}
}
// Decoración del plató mientras duran los efectos (por lado) y el cielo de Iglesias
function decoEstrellas(s){
  if(!B||!B.efe)return '';const E=efe(s);let h='';
  if(E.nieve>0)h+='<div class="nieva">'+[...Array(9)].map((_,i)=>`<i style="left:${(i*11+4)%100}%;animation-delay:${-(i*.37)%2}s;animation-duration:${1.6+(i%3)*.4}s">❄</i>`).join('')+'</div>';
  if(E.desahucio>0)h+='<div class="tiendas">⛺🪧⛺</div>';
  if(B.mando&&B.mando[s]>0)h+='<div class="hilos-mando"><i></i></div>';
  {const O=B.okupa&&B.okupa[s];if(O&&O.n>0)h+=`<div class="okupa-cartel">🪧 ${esc(MOVES[O.id].name)}</div>`;}
  if(E.libertad>0)h+='<div class="farolillos">'+'🍺'.repeat(5)+'</div>';
  return h;
}
function chipsEstrellas(s){
  if(!B)return '';const E=efe(s),m=active(s);let h='';
  if(m.vol.fuerza>0)h+=`<span class="st" style="background:#d62828">💪 ×2 · ${m.vol.fuerza}</span>`;
  if(m.vol.rodillo>0)h+=`<span class="st" style="background:#2f6fd1">🏆 RODILLO ${m.vol.rodillo}</span>`;
  if(m.vol.nicaso>0)h+=`<span class="st" style="background:#8a5a1c">🥃 NI CASO ${m.vol.nicaso}</span>`;
  if(E.libertad>0)h+=`<span class="st" style="background:#ffc93d;color:#1c1a24">🍻 LIBERTAD ${E.libertad}</span>`;
  if(E.cielo>0)h+=`<span class="st" style="background:#8a4fe0">✊ ASALTO ${E.cielo}</span>`;
  if(E.desahucio>0)h+=`<span class="st" style="background:#3f9a4f">🪧 STOP ${E.desahucio}</span>`;
  if(B.mando&&B.mando[s]>0)h+=`<span class="st" style="background:#7d3fb8">🗳️ MANEJADO ${B.mando[s]}</span>`;
  {const O=B.okupa&&B.okupa[s];if(O&&O.n>0)h+=`<span class="st" style="background:#3f9a4f">🔑 EXPROPIADO ${O.n}</span>`;}
  if(E.nieve>0)h+=`<span class="st" style="background:#9fd8ff;color:#1c1a24">❄️ FILOMENA ${E.nieve}</span>`;
  if(E.hilo>0)h+=`<span class="st" style="background:#1d9bf0">🧵 HILO ${3-E.hilo}/3</span>`;
  return h;
}
function stageEstrellas(){
  if(!B)return;const st=$('#stage');if(!st)return;
  st.classList.toggle('cielo',!!(B.efe&&(efe(0).cielo>0||efe(1).cielo>0)));
}
