'use strict';
/* =====================================================================
   PANTALLAS: inicio, selección de equipo, fichas, flujo del combate, final y desbloqueos.
   ===================================================================== */

let picked=[];
let TAM=3;   // políticos por equipo (la gira empieza con 1 y 2)
// Fondo del plató (las paradas de la gira tienen el suyo; sin nombre, el plató de siempre)
function ponerFondo(n){
  const st=$('#stage');let f=st.querySelector('.fondo');
  if(!f){f=document.createElement('div');f.className='fondo';st.prepend(f);}
  if(n)f.style.backgroundImage=`url(img/fondos/${n}.webp)`;
  st.classList.toggle('confondo',!!n);st.classList.remove('suave');
  $('#field').dataset.fondo=n||''; // algunos fondos (el plató) pintan luces bajo los personajes
}
// Plano de situación: el fondo entero y nítido con un rótulo de tele; luego se suaviza para jugar.
// narrador=true: en vez de rótulo de tele, un cartel de narrador de cómic con el texto escribiéndose (lo que no sale en la tele)
async function planoSituacion(lugar,sub,narrador){
  const fl=$('#field');fl.classList.add('situando');
  const r=document.createElement('div');
  if(narrador){
    r.className='narrador';r.innerHTML=`<b>${esc(lugar)}</b><span></span>`;fl.appendChild(r);
    r.animate([{transform:'translateY(-30px) rotate(-4deg)',opacity:0},{transform:'rotate(-1.5deg)',opacity:1}],{duration:380*FXS(),easing:'cubic-bezier(.2,1.4,.4,1)',fill:'forwards'});
    await sleep(350);
    // Se escribe letra a letra; un toque lo completa de golpe
    let corta=false;skipFn=()=>{corta=true;};const sp=r.querySelector('span');
    for(let i=1;i<=sub.length&&!corta;i++){sp.textContent=sub.slice(0,i);if(i%3===0)SND.sfx('blipbeep');await sleep(30);}
    sp.textContent=sub;skipFn=null;
    await pause(3200);
  }else{
    r.className='rotsitio';r.innerHTML=`<b>📍 EN DIRECTO</b><span>${esc(lugar)}</span>${sub?`<em>${esc(sub)}</em>`:''}`;fl.appendChild(r);
    SND.sfx('news');
    r.animate([{transform:'translateX(-120%)'},{transform:'none'}],{duration:400*FXS(),easing:'ease-out',fill:'forwards'});
    if(sub)await pause(4500);else await sleep(2300); // con subtítulo, da tiempo a leerlo (o se salta tocando)
  }
  await r.animate([{opacity:1},{opacity:0}],{duration:300*FXS(),fill:'forwards'}).finished.catch(()=>{});r.remove();
  fl.classList.remove('situando');$('#stage').classList.add('suave');await sleep(400);
}
let lastTeam=null;
function renderGrid(){
  $('#grid').innerHTML=[...POL.filter(p=>!p.legend),...POL.filter(p=>p.legend)].filter(p=>enSalaOnline()||!isLocked(p)).map(p=>{   // los legendarios, al final
    if(isLocked(p))return `<div class="card locked" role="button" tabindex="0" data-id="${p.id}">
      <div class="hd">${avs(p)}<div class="nm">???</div></div>
      <div><span class="lgtag">⭐ LEGENDARIO</span></div>
      <div class="meta">${LEGENDS.find(L=>L.id===p.id).pista}</div></div>`;
    const i=picked.indexOf(p.id);const tot=p.base.reduce((a,b)=>a+b,0);
    return `<div class="card${i>=0?' sel':''}${p.legend?' legend':''}" role="button" tabindex="0" aria-pressed="${i>=0}" data-id="${p.id}">
      ${i>=0?`<span class="num">${i+1}</span>`:''}
      <div class="hd">${avs(p)}<div class="nm">${esc(p.name)}</div></div>
      ${p.legend?'<div><span class="lgtag">⭐ LEGENDARIO</span></div>':''}
      <div class="chips">${p.types.map(chipHTML).join('')}</div>
      <div class="meta">${ABIL[p.ability].n} · Total ${tot}</div>
      <button class="fx" type="button" data-ficha="${p.id}">Ver ficha</button>
    </div>`;}).join('');
  $('#slots').innerHTML=[...Array(TAM).keys()].map(i=>{const p=POLBY[picked[i]];return p?`<div class="slot full" style="--c1:${c1(p)}"><img src="${IMG(p.id)}" alt="${esc(p.name)}"></div>`:'<div class="slot"></div>';}).join('');
  picked=picked.filter(id=>POLBY[id].legend||!isLocked(POLBY[id])); // fuera de la sala online, quita a los que no tienes
  $('#btnGo').disabled=picked.length!==TAM;
  {const t=$('#scr-select .ol-modo');if(t)t.textContent=`ELIGE A ${TAM}`;}
  pintarVotos();
  if(typeof pintarSala==='function')pintarSala();
}
function togglePick(id){
  const p=POLBY[id];
  if(isLocked(p)&&!p.legend){SND.sfx('lock');hojaBloqueado(id);return;}
  if(isLocked(p)){SND.sfx('lock');openSheet(`<h2>🔒 Personaje legendario</h2><p style="line-height:1.5;margin:10px 0 0">${LEGENDS.find(L=>L.id===id).hoja}</p>${ENTORNO==='pre'?`<button class="btn" type="button" id="preUnl" style="margin-top:14px;width:100%">🔓 Desbloquear a ${esc(p.short)} (PRE)</button>`:''}`);const pu=$('#preUnl');if(pu)pu.onclick=()=>{closeSheet();cambiarLegendario(id,true);};return;}
  if(p.legend&&!picked.includes(id)){const other=picked.find(x=>POLBY[x].legend);if(other)picked.splice(picked.indexOf(other),1);}
  const i=picked.indexOf(id);
  if(i>=0)picked.splice(i,1);else if(picked.length<TAM){picked.push(id);SND.cry(id);}else{picked.shift();picked.push(id);SND.cry(id);}
  renderGrid();
}
function renderTitle(){
  const one=POL.map(p=>`<div class="pc${isLocked(p)?' lock':p.legend?' leg':''}"><img src="${IMG(p.id)}" alt=""></div>`).join('');
  $('#parade').innerHTML=one+one;
  if(!PROG.tuto){$('#ttNew').innerHTML='🆕 Empiezas con <b>Perro Sanxe</b> y un partido recién fundado. El primer debate te enseña a jugar.';return;}
  const sig=LEGENDS.find(L=>!UNL[L.id]),ult=[...LEGENDS].reverse().find(L=>UNL[L.id]);
  const faltan=NORMALES().length-tengoNormales();
  if(faltan>0||PROG.gira<GIRA.length){$('#ttNew').innerHTML=`📖 <b>${enDex()} de ${DEX().length}</b> en la Polidex · 🗺️ Gira: <b>${Math.min(PROG.gira,GV())} de ${GV()}</b> · 🗳️ <b>${fmtVotos(PROG.votos)}</b>${PROG.trofeos?` · 🏆 ${PROG.trofeos}`:''}`;return;}
  $('#ttNew').innerHTML=sig?(ult?`⭐ Ya tienes a <b>${esc(POLBY[ult.id].name)}</b>. 🆕 Queda otro <b>LEGENDARIO</b>: ${sig.pista.charAt(0).toLowerCase()+sig.pista.slice(1)}`:'🆕 Hay un político <b>LEGENDARIO</b> escondido. Gana un combate para desbloquearlo.'):'⭐ Tienes desbloqueados a todos los <b>LEGENDARIOS</b>. Llévalos al debate.';
}
function openSheet(html){alCerrarHoja=null;$('#pane').innerHTML=`<button class="x" type="button" id="sheetX">Cerrar</button>`+html;$('#sheet').classList.add('on');$('#sheetX').onclick=closeSheet;$('#sheetX').focus();}
let alCerrarHoja=null; // qué hacer cuando se cierra la hoja (lo usa el modo online)
function closeSheet(){$('#sheet').classList.remove('on');if(alCerrarHoja){const f=alCerrarHoja;alCerrarHoja=null;f();}}
function moveMeta(m,pp){
  if(m.cat==='X')return `Estado · PP ${pp}${m.prio?' · Prioridad +'+m.prio:''}`;
  const pw=m.eruption?'≤'+m.power:m.multi?`${m.power} ×${m.multi===2?'3-6':'2-5'}`:m.power;
  return `${m.cat==='P'?'Físico':'Especial'} · Potencia ${pw}${m.acc?' · Precisión '+m.acc:''} · PP ${pp}${m.prio?' · Prioridad +'+m.prio:''}`;
}
// Segunda forma de los legendarios (para la ficha)
const FORMA2={
  felipe:{img:'felipe82',alt:'Forma del 82',nota:'Con su momento estrella, «Chaqueta de pana», se transforma en el Felipe del 82. Entre dos legendarios, ningún golpe quita más del 40% de la vida.',titulo:'Argumentos de la forma del 82',moves:F82},
  azores:{img:'azores-playa',alt:'Forma Rompecorazones',nota:'Con su momento estrella, «Afeitar el bigote», pasa a la forma Rompecorazones. Entre dos legendarios, ningún golpe quita más del 40% de la vida.',titulo:'Argumento de la forma Rompecorazones',moves:Object.values(PLAYA)}
};
function openFicha(p,mon){
  const tot=p.base.reduce((a,b)=>a+b,0);
  const labels=['PS','Ataque','Defensa','Ataque Esp.','Defensa Esp.','Velocidad'];
  const stats=p.base.map((v,i)=>`<span>${labels[i]}</span><span class="bar"><i style="width:${Math.min(100,v/150*100)}%"></i></span><span class="v">${v}</span>`).join('');
  const mv=(mon?mon.moves.map(x=>x.id):p.moves).map((id,i)=>{const m=MOVES[id];const pp=mon?`${mon.moves[i].pp}/${m.pp}`:m.pp;
    return `<div class="mvi" style="--tc:${TYPES[m.type].c}"><div class="a"><span>${esc(m.name)}</span><span>${TYPES[m.type].e} ${TYPES[m.type].n}</span></div>
    <div class="b">${moveMeta(m,pp)}</div>
    <div class="c">${esc(m.desc)} <i>${esc(m.quip)}</i></div></div>`;}).join('');
  const F2=FORMA2[p.id],dos=!!F2;
  const lista=ids=>ids.map(id=>{const m=MOVES[id];return `<div class="mvi" style="--tc:${TYPES[m.type].c}"><div class="a"><span>${esc(m.name)}</span><span>${TYPES[m.type].e} ${TYPES[m.type].n}</span></div><div class="b">${moveMeta(m,m.pp)}</div><div class="c">${esc(m.desc)} <i>${esc(m.quip)}</i></div></div>`;}).join('');
  openSheet(`<div class="big" style="${dos?'display:flex;gap:8px;width:auto':''}"><img src="${IMG(p.id)}" alt="" style="${dos?'width:120px':''}">${dos?`<img src="${IMG(F2.img)}" alt="${esc(F2.alt)}" style="width:120px">`:''}</div><h2>${p.legend?'⭐ ':''}${esc(p.name)}</h2>${p.legend?`<p style="margin:4px 0 0;font-size:13px;color:#6c6577">Legendario. Solo puedes llevar uno por equipo. ${F2.nota}</p>`:''}<div class="chips" style="margin-top:8px">${p.types.map(chipHTML).join('')}<button class="tw-link" type="button" id="fichaTipos">📊 Tabla de tipos</button></div>
    <h4>Habilidad</h4><div><b>${ABIL[p.ability].n}.</b> ${ABIL[p.ability].d}</div>
    <h4>Estadísticas base · total ${tot}</h4><div class="stats">${stats}</div>
    <h4>Argumentos</h4><div class="mvl">${mv}</div>${dos?`<h4>${F2.titulo}</h4><div class="mvl">${lista(F2.moves)}</div>`:''}`);
  const ft=$('#fichaTipos');if(ft)ft.onclick=()=>{SND.sfx('blip');openTypeChart(()=>openFicha(p,mon));};
  // Sus estadísticas, si ya ha debatido contigo
  const E=PROG.est&&PROG.est.pj&&PROG.est.pj[p.id];
  if(E&&E.j&&!mon){const h=$('#pane h2');if(h)h.insertAdjacentHTML('afterend',`<div class="ficha-st">📊 ${E.j} ${E.j===1?'debate':'debates'} · ${Math.round(100*E.g/E.j)}% ganados · 🎯 ${E.kos} ${E.kos===1?'eliminado':'eliminados'}</div>`);}
}
// La tabla de tipos (dibujo, leyenda y explicación). Se abre sola (openTypeChart) o dentro de «Cómo se juega»
function tablaTipos(){
  // Dibujo de los tipos. Los tres del ciclo van en una rueda: cada arco de color sale del que gana
  // y llega al que pierde (×2). Resistencia va en el centro, del mismo tamaño que los demás:
  // las flechas grises que le llegan desde los otros tres indican que todo le hace ×0,8.
  const W=340,C=[170,168],R=118,NR=30,rad=a=>a*Math.PI/180,pos=(a,r=R)=>[C[0]+r*Math.cos(rad(a)),C[1]+r*Math.sin(rad(a))];
  const N={epi:-90,asa:30,cas:150},INK='#2a2233',PAPEL='#fffaf0',GRIS='#8f98ad';
  const deg=px=>px/R*180/Math.PI,f=n=>n.toFixed(1);
  const pastilla=(x,y,txt,borde,w=40)=>`<g class="tw-pop"><rect x="${f(x-w/2)}" y="${f(y-13)}" width="${w}" height="26" rx="13" fill="${PAPEL}" stroke="${borde}" stroke-width="2.5"/><text x="${f(x)}" y="${f(y+5)}" text-anchor="middle" font-size="14" font-weight="800" fill="${INK}">${txt}</text></g>`;
  const arco=(k,a,b)=>{const c=TYPES[k].c,[x1,y1]=pos(a+deg(NR+10)),[x2,y2]=pos(b-deg(NR+17)),[mx,my]=pos((a+b)/2);
    return `<path class="tw-arc" d="M${f(x1)} ${f(y1)} A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)}" stroke="${c}" marker-end="url(#tw-${k})"/>${pastilla(mx,my,'×2',c)}`;};
  const flecha=k=>{const a=N[k],[ox,oy]=pos(a),dx=C[0]-ox,dy=C[1]-oy,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
    const x1=ox+ux*(NR+8),y1=oy+uy*(NR+8),x2=C[0]-ux*(NR+13),y2=C[1]-uy*(NR+13);
    return `<line class="tw-in" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${GRIS}" marker-end="url(#tw-gris)"/>`;};
  const ficha=(k,x,y,lab)=>{const t=TYPES[k],ly=lab==='arriba'?y-NR-12:y+NR+21;
    return `<g class="tw-pop"><circle cx="${f(x)}" cy="${f(y+3)}" r="${NR+2}" fill="#00000022"/><circle cx="${f(x)}" cy="${f(y)}" r="${NR}" fill="${t.c}" stroke="${PAPEL}" stroke-width="4"/><circle cx="${f(x)}" cy="${f(y)}" r="${NR+2}" fill="none" stroke="${INK}" stroke-width="2"/>
      <text x="${f(x)}" y="${f(y+9)}" text-anchor="middle" font-size="26">${t.e}</text>
      <text x="${f(x)}" y="${f(ly)}" text-anchor="middle" font-size="15" font-weight="800" fill="${INK}">${t.n}</text></g>`;};
  const punta=(id,c)=>`<marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9z" fill="${c}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/></marker>`;
  const svg=`<svg class="tw" viewBox="0 0 ${W} 310" style="width:100%;max-width:340px;display:block;margin:22px auto 0;overflow:visible">
    <defs>${Object.keys(N).map(k=>punta('tw-'+k,TYPES[k].c)).join('')}${punta('tw-gris',GRIS)}</defs>
    <style>.tw-arc{fill:none;stroke-width:7;stroke-linecap:round;stroke-dasharray:400;stroke-dashoffset:400;animation:twDraw .7s ease-out forwards}
      .tw-in{stroke-width:3;stroke-linecap:round;stroke-dasharray:2 7;opacity:0;animation:twFade .5s .55s forwards}
      .tw-pop{transform-box:fill-box;transform-origin:center;animation:twPop .45s cubic-bezier(.3,1.6,.5,1) both}
      @keyframes twDraw{to{stroke-dashoffset:0}}@keyframes twFade{to{opacity:1}}@keyframes twPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}</style>
    ${arco('epi',N.epi,N.asa)}${arco('asa',N.asa,N.cas)}${arco('cas',N.cas,N.epi+360)}
    ${['epi','asa','cas'].map(flecha).join('')}
    ${ficha('epi',...pos(N.epi),'arriba')}${ficha('asa',...pos(N.asa))}${ficha('cas',...pos(N.cas))}${ficha('res',C[0],C[1])}${pastilla(C[0],C[1]+NR+44,'×0,8 de todos',GRIS,112)}
  </svg>`;
  const leyenda=`<div class="tw-ley"><div><svg viewBox="0 0 44 14" width="44" height="14"><line x1="3" y1="7" x2="33" y2="7" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M32 2L41 7L32 12z" fill="${INK}"/></svg><span><b>×2</b> le gana al que apunta. Al revés, <b>×½</b>.</span></div>
    <div><svg viewBox="0 0 44 14" width="44" height="14"><line x1="3" y1="7" x2="33" y2="7" stroke="${GRIS}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 7"/><path d="M32 2L41 7L32 12z" fill="${GRIS}"/></svg><span>A <b>Resistencia</b> todo le hace <b>×0,8</b>. Ella pega normal a todos.</span></div></div>`;
  const por=[
    ['epi','asa','mientras la asamblea vota si hay que votar, el de la épica ya ha cargado a caballo.'],
    ['asa','cas','la asociación de vecinos le para las obras y le cierra la terraza.'],
    ['cas','epi','con una caña y unas bravas, la épica se desinfla.']];
  const filas=por.map(([a,b,t])=>`<div class="r" style="--tc:${TYPES[a].c}"><b>${TYPES[a].e} ${TYPES[a].n} gana a ${TYPES[b].e} ${TYPES[b].n}</b>${t}</div>`).join('')
    +`<div class="r" style="--tc:${TYPES.res.c}"><b>${TYPES.res.e} Resistencia</b>No gana ni pierde contra nadie, pero aguanta un poco más los golpes (le hacen ×0,8).</div>`;
  return `${svg}${leyenda}<div class="tch" style="margin-top:10px">${filas}</div><p style="font-size:13px;color:#6c6577;margin:10px 0 0">Si el atacante es del mismo tipo que su argumento, +50%. Con lluvia, lo Resistencia no falla y pega ×1,3, y lo Épico ×0,5. Con terrazas, lo Castizo pega ×1,3 y lo Asamblea ×0,5.</p>`;
}
// volver: si se abrió desde otra hoja (la ficha), un botón para volver a ella
function openTypeChart(volver){
  openSheet(`<h2>Tabla de tipos</h2>${tablaTipos()}${typeof volver==='function'?'<button class="btn ghost" type="button" id="twVolver" style="width:100%;margin-top:14px">← Volver a la ficha</button>':''}`);
  if(typeof volver==='function')$('#twVolver').onclick=()=>{SND.sfx('blip');volver();};
}

function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id==='scr-'+id));if(id==='title')renderTitle();if(id==='select')$('#modoBanner').hidden=enSalaOnline()||!PROG.tuto;}
async function startBattle(ids,opt={}){
  ABORT=false;if(skipFn)skipFn();
  if(ONLINE)ONLINE.cerrar();ME=0;ONLINE=null;azar=Math.random;orientar();
  lastTeam=ids.slice();
  evento('partida-empezada');ids.forEach(id=>evento('personaje/'+id));
  const foeIds=opt.foe||shuffle(POL.filter(p=>!p.legend).map(p=>p.id).filter(id=>!ids.includes(id))).slice(0,3);
  marcarVistos([...ids,...foeIds]);
  B={teams:[ids.map(id=>makeMon(id,0)),foeIds.map(id=>makeMon(id,1))],act:[0,0],lastMove:null,over:false,ia:opt.ia||iaDelRival(),st:{sup:0,camb:0},acted:new Set(),resolve:null,rivSeen:new Set(),lastKO:null,
     field:{w:null,turns:0},sides:[{obras:0,caganer:false,publico:0,rescate:false},{obras:0,caganer:false,publico:0,rescate:false}],animating:false};
  ponerFondo(opt.fondo);
  $('#end').classList.remove('on');$('#fx').innerHTML='';$('#field').classList.remove('dizzy');document.querySelectorAll('.bub').forEach(e=>e.remove());
  // Con plano de situación, los políticos ya ocultos antes de enseñar la pantalla (si no, se ven un instante)
  if(opt.lugar)$('#field').classList.add('situando');
  show('battle');SND.init();SND.music('battle');waitControls();setSprite(0);setSprite(1);renderPlates();
  try{
    if(opt.lugar)await planoSituacion(opt.lugar);
    await say('¡Empieza el debate!',`Tu rival trae a ${B.teams[1].map(m=>m.name).join(', ')}.`);
    if(opt.avisoCambio){PROG.avisoCambio=true;guardarProgreso();await say('Ahora llevas a 2 políticos.','Con «🔁 Cambiar» sacas al otro cuando quieras. Úsalo si el rival te tiene en desventaja de tipo.');}
    SND.cry(active(1).p.id);await say(`El rival saca a ${active(1).name}.`,null,{bub:{s:1,m:active(1),line:active(1).p.entry}});
    SND.cry(active(0).p.id);if(active(0).p.legend)await legendIntro(0);updateMusic();await say(`¡Adelante, ${active(0).name}!`,null,{bub:{s:0,m:active(0),line:active(0).p.entry}});
    await onEntry(1);await onEntry(0);await checkRivalry();
    const myB=B;
    while(B===myB&&!B.over){const a=await getPlayerAction();if(B!==myB)return;const ai=aiChoose();await runTurn([a,ai]);}
  }catch(e){if(e!==ABORTERR)console.error(e);}
}
function headline(){
  const ko=B.lastKO;
  const allm=B.teams[0].concat(B.teams[1]);
  const mvp=allm.reduce((a,m)=>((m.dealtTot||0)>(a.dealtTot||0)?m:a),allm[0]);
  const pick=a=>a[rnd(a.length)];
  let h;
  if(ko){const W=ko.by.name,L=ko.victim.name,M=ko.move;
    h=pick([`${W} tumba a ${L} con «${M}»`,`${L} se queda sin argumentos tras «${M}» de ${W}`,`${L} pide cinco días para digerir la derrota ante ${W}`,`${W} gana el debate; ${L} asegura que técnicamente ha ganado`,`«${M}»: la frase de ${W} que ha hundido a ${L}`]);}
  else h=pick(['El debate acaba con todos sin argumentos','Nadie gana el debate, pero todos dicen haberlo ganado']);
  const sub=(mvp&&mvp.dealtTot)?`Mejor del debate: ${mvp.name}, con ${mvp.dealtTot} PS de daño.`:'';
  return{h,sub};
}
// Azores aparece por sorpresa al ganar con Felipe en el equipo: para desbloquearlo hay que ganarle
// con lo que te quede (sin curarse). Si pierdes, el combate anterior sigue contando como ganado.
const tocaJefe=won=>won&&!ONLINE&&!B.jefe&&!B.jefeFelipe&&!(MODO&&MODO.tipo==='gira'&&GIRA[MODO.paso]&&GIRA[MODO.paso].final)&&!UNL.azores&&B.teams[0].some(m=>m.p.id==='felipe')&&B.teams[0].some(m=>m.hp>0);
async function jefeAzores(){
  const prev=B;
  B={...prev,teams:[prev.teams[0],[makeMon('azores',1)]],act:[prev.act[0],0],over:false,acted:new Set(),resolve:null,lastKO:null,jefe:true,
     field:{w:null,turns:0},sides:[{obras:0,caganer:false,publico:0,rescate:false},{obras:0,caganer:false,publico:0,rescate:false}],animating:false};
  for(const m of B.teams[0]){for(const k in m.stages)m.stages[k]=0;if(m.hp>0)m.vol={};}
  const myB=B;
  try{
    SND.music(null);await say('Un momento…','Parece que alguien quiere decir algo.');
    SND.sfx('gull');setSprite(1);renderPlates();
    SND.cry('azores');await legendIntro(1);updateMusic();
    await say('¡José María Azores se cuela en el debate!',null,{bub:{s:1,m:active(1),line:active(1).p.entry}});
    await say('Gánale con lo que te queda para desbloquearlo.','Tus polimones siguen como han acabado el combate.');
    if(active(0).hp<=0)await doSwitch(0,await pedirRelevo(0),true);
    await onEntry(1);await checkRivalry();
    while(B===myB&&!B.over){const a=await getPlayerAction();if(B!==myB)return;const ai=aiChoose();await runTurn([a,ai]);}
  }catch(e){if(e!==ABORTERR)console.error(e);}
}
function finish(won){
  if(B.tuto){finTutorial(won);return;}
  if(won)$('#stage').classList.remove('suave');
  if(tocaFelipe(won)){evento('victoria');setTimeout(jefeFelipe,700*SPEED);return;}
  if(tocaJefe(won)){evento('victoria');evento('jefe-azores');setTimeout(jefeAzores,700*SPEED);return;}
  registrarEstadisticas(won);
  const jefe=B.jefe,huye=jefe&&!won;
  if(jefe)evento(won?'jefe-azores-ganado':'jefe-azores-perdido');else evento(won?'victoria':'derrota');
  const left=B.teams[ME].filter(m=>m.hp>0).length;
  const{h,sub}=headline();
  $('#field').classList.remove('dizzy');
  const paper=`<div class="news"><div class="mast">EL HEMICICLO · Edición 29‑N</div><div class="hl" id="hl">${esc(h)}</div><div class="sb">${esc(sub)}</div></div>`;
  $('#endBox').innerHTML=(huye
    ?`<h2>¡VICTORIA!</h2><p>Ganaste el debate… pero José María Azores se ha ido a escribir sus memorias. Volverá la próxima vez que ganes con Felipe GALzález en tu equipo.</p>`
    :jefe
    ?`<h2>¡HAS VENCIDO A AZORES!</h2><p>Le has ganado con ${left} de ${B.teams[ME].length} en pie. Ni con bigote ni sin él.</p>`
    :won
    ?`<h2>¡VICTORIA!</h2><p>Has ganado el debate con ${left} de ${B.teams[ME].length} en pie. Según el CIS, por 99 puntos.</p>`
    :`<h2>DERROTA</h2><p>Te has quedado sin argumentos. Toca dimitir… o escribir un manual de resistencia.</p>`)+paper;
  $('#endBox').innerHTML+=`<button class="btn ghost" type="button" id="eCopy">📋 Copiar titular</button><button class="btn" type="button" id="eAgain">Revancha</button><button class="btn ghost" type="button" id="eNew">Cambiar de equipo</button>`;
  SND.jingle(won||huye);
  // Votos y retos (solo en 1 jugador)
  const rv=ONLINE?null:cerrarCombate(won||huye);
  let despues=null;
  if(rv){const rm=cerrarModo(won||huye);despues=rm.despues;rv.lineas.push(...rm.extra);rv.total+=rm.extra.reduce((x,l)=>x+l[1],0);
    rv.celebrar=[...rm.nuevos.map(id=>[id,'gira']),...rv.nuevos.filter(id=>!rm.nuevos.includes(id))];
    if(rm.titulo)$('#endBox h2').textContent=rm.titulo;
    $('#endBox .news').insertAdjacentHTML('beforebegin',resumenVotos(rv));botonesFinal(won||huye);}
  const eq=B.teams[ME].map(m=>m.p.id),nuevo=won&&LEGENDS.find(L=>!UNL[L.id]&&L.gana(eq,B));
  if(nuevo){UNL[nuevo.id]=true;try{localStorage.setItem(KEY('legend-'+nuevo.id),'1');}catch(_){}}
  const verFinal=()=>{if(nuevo)showUnlock(nuevo.id);else $('#end').classList.add('on');};
  if(B.jefeFelipe&&won){setTimeout(()=>historia(despues||{k:GIRA.length-1,cuando:'despues'},()=>finalJuego(true)),1000*SPEED);}
  else if(despues)setTimeout(()=>historia(despues,()=>rv.celebrar.length?celebrarNuevos(rv.celebrar,verFinal):verFinal()),1000*SPEED);
  else if(rv&&rv.celebrar.length)setTimeout(()=>celebrarNuevos(rv.celebrar,verFinal),1000*SPEED);
  else if(nuevo)setTimeout(verFinal,1200);
  else setTimeout(verFinal,900*SPEED);
  $('#eCopy').onclick=async()=>{const txt=`${h}. ${sub} #Polimón`;try{await navigator.clipboard.writeText(txt);$('#eCopy').textContent='✔ Copiado';}catch(_){const r=document.createRange();r.selectNodeContents($('#hl'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);$('#eCopy').textContent='Selecciónalo y cópialo';}};
  if(!$('#eAgain').onclick)$('#eAgain').onclick=()=>startBattle(lastTeam);
  if(ONLINE)finOnline(won);
  if(!$('#eNew').onclick)$('#eNew').onclick=()=>{$('#end').classList.remove('on');show('select');SND.music('title');};
}
function showUnlock(id){
  const L=LEGENDS.find(x=>x.id===id),p=POLBY[id];
  evento(id+'-desbloqueado');
  const u=$('#unlock');
  $('#ulBox').innerHTML=`<div class="ttl">¡NUEVO PERSONAJE DESBLOQUEADO!</div><div class="pic" id="ulPic"><img src="${IMG(id)}" alt="${esc(p.name)}"></div><div class="nm">${esc(p.name)}</div><span class="lgtag">⭐ LEGENDARIO</span><p>${L.nuevo}</p><button class="btn" type="button" id="ulPlay">⭐ Jugar con él</button><button class="btn ghost" type="button" id="ulSkip">Ver el resultado</button>`;
  u.classList.add('on');SND.sfx('legend');
  setTimeout(()=>{$('#ulPic').classList.add('rev');SND.sfx('fanfare');SND.cry(id);},900);
  $('#ulPlay').onclick=()=>{u.classList.remove('on');$('#end').classList.remove('on');picked=[id];show('select');renderGrid();SND.music('title');};
  $('#ulSkip').onclick=()=>{u.classList.remove('on');$('#end').classList.add('on');};
}
