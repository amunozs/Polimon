'use strict';
/* =====================================================================
   MENÚS DE 1 JUGADOR (al estilo Head Soccer): un centro con los modos y el progreso a la vista.
   - 🗺️ Gira electoral: 10 paradas en orden, cada una con su rival conocido de antemano.
     Al ganar una parada por primera vez, su protagonista se une a tu equipo.
   - ⚡ Debate rápido: contra un equipo al azar, como siempre.
   - 📖 Polidex: todos los políticos. Los que no has visto nunca salen como «???».
   MODO guarda en qué modo estás para saber contra quién se juega y qué pasa al acabar.
   ===================================================================== */

let MODO={tipo:'rapido'};

// Las paradas de la gira. ia: 'facil', 'listo' o la probabilidad de que juegue el rival que calcula.
const GIRA=[
  {fondo:'facultad', lugar:'Asamblea de Facultad', e:'🏫', jefe:'iglesias',  equipo:['iglesias'],                    ia:'facil', n:1},   // es el tutorial
  {fondo:'chamberi', lugar:'Terraza en Chamberí',  e:'🍺', jefe:'almeida',   equipo:['almeida','ayuso'],              ia:'facil', n:2},
  {fondo:'hemiciclo', lugar:'Hemiciclo del Congreso', e:'🎙️', jefe:'rufian',    equipo:['rufian','iglesias','feijoo'],   ia:.15},
  {fondo:'covadonga', lugar:'Covadonga',            e:'🐎', jefe:'abascal',   equipo:['abascal','ayuso','rufian'],     ia:.25},
  {fondo:'gracia', lugar:'Barrio de Gràcia',     e:'🏘️', jefe:'colau',     equipo:['colau','rufian','yolanda'],      ia:.35},
  {fondo:'galicia', lugar:'Galicia',              e:'🌧️', jefe:'feijoo',    equipo:['feijoo','rajoy','almeida'],      ia:.45},
  {fondo:'waterloo', lugar:'Waterloo',             e:'🚗', jefe:'puigdemont',equipo:['puigdemont','colau','feijoo'],   ia:.5},
  {fondo:'trabajo', lugar:'Ministerio de Trabajo',e:'📋', jefe:'yolanda',   equipo:['yolanda','iglesias','abascal'],  ia:.65},
  {fondo:'sol', lugar:'Puerta del Sol',       e:'☀️', jefe:'ayuso',     equipo:['ayuso','almeida','abascal'],     ia:.75},
  {fondo:'moncloa', lugar:'La Moncloa',           e:'🏛️', jefe:'rajoy',     equipo:['rajoy','feijoo','ayuso'],        ia:'listo'},
  // El debate final: en el plató de la tele, y al ganarlo aparece Felipe por sorpresa (ver final.js)
  // El rival no es fijo: cuando eliges a tus tres, te sacan a los que peor te vienen (ver equipoContra)
  {fondo:'prime', lugar:'Debate final en Prime Time', e:'📺', jefe:'felipe', equipo:[], contra:true, ia:'listo', final:true}
];
// Paradas que se ven: el debate final no aparece hasta que ganas las 10 primeras (es sorpresa)
const finalAbierto=()=>PROG.gira>=GIRA.length-1;
const GV=()=>finalAbierto()?GIRA.length:GIRA.length-1;
// ---- Debate final: el rival elige a los que peor le vienen a tu equipo, como el campeón de la Liga en Pokémon ----
const efic=(t,tipos)=>tipos.reduce((m,d)=>m*((CHART[t]||{})[d]??1),1);
// Lo mejor que le puede hacer «a» a «d» con un ataque (potencia × eficacia × mismo tipo)
function mejorGolpe(a,d){let b=0;for(const k of POLBY[a].moves){const m=MOVES[k];if(!m||!m.power)continue;
  b=Math.max(b,m.power*efic(m.type,POLBY[d].types)*(POLBY[a].types.includes(m.type)?1.5:1));}return b;}
function equipoContra(mios){
  const cand=NORMALES().filter(id=>!mios.includes(id));
  // Cuánto le conviene cada candidato: lo que les pega a los tuyos menos lo que le pegan los tuyos, más sus stats
  const val={};for(const c of cand){const tot=POLBY[c].base.reduce((a,b)=>a+b,0);
    val[c]=mios.reduce((s,m)=>s+mejorGolpe(c,m)-mejorGolpe(m,c),0)/mios.length+tot*.15;}
  const trios=[];for(let i=0;i<cand.length;i++)for(let j=i+1;j<cand.length;j++)for(let k=j+1;k<cand.length;k++){
    const t=[cand[i],cand[j],cand[k]];
    // Pequeño premio a que no sean los tres del mismo tipo (que no los barra uno solo)
    const tipos=new Set(t.map(id=>POLBY[id].types[0]));trios.push({t,v:t.reduce((s,id)=>s+val[id],0)+tipos.size*8});}
  trios.sort((a,b)=>b.v-a.v);
  // Uno entre los cuatro mejores, para que no sea siempre el mismo trío (y quede margen para ganar)
  const t=trios[Math.floor(Math.random()*Math.min(4,trios.length))].t.slice(0,mios.length);
  return t.sort((a,b)=>val[b]-val[a]);
}
const rivalesDe=(p,ids)=>p.contra?equipoContra(ids):p.equipo;
const premioGira=k=>150+25*k;           // votos al ganar la parada k (0..9) por primera vez
const iaDe=x=>x==='facil'||x==='listo'?x:(Math.random()<x?'listo':'facil');

const visto=id=>PROG.vistos.includes(id)||PROG.tengo.includes(id)||(POLBY[id].legend&&UNL[id]);
function marcarVistos(ids){let n=false;for(const id of ids)if(!PROG.vistos.includes(id)){PROG.vistos.push(id);n=true;}if(n)guardarProgreso();}
const DEX=()=>[...POL.filter(p=>!p.legend),...POL.filter(p=>p.legend)].map(p=>p.id); // los legendarios, al final
const enDex=()=>DEX().filter(id=>PROG.tengo.includes(id)||(POLBY[id].legend&&UNL[id])).length;

// Avatar pequeño: el político si lo has visto, una silueta si no
const mini=(id,cls='')=>visto(id)?`<span class="mini ${cls}"><img src="${IMG(id)}" alt="${esc(POLBY[id].name)}"></span>`:`<span class="mini oculto ${cls}"><img src="${IMG(id)}" alt="Rival misterioso"><b>?</b></span>`;
const barra=(v,max)=>`<span class="pbar"><i style="width:${Math.round(100*v/Math.max(1,max))}%"></i></span>`;

// ---------- Centro de 1 jugador ----------
function abrirHub(){
  MODO={tipo:'rapido'};
  const g=Math.min(PROG.gira,GIRA.length),sig=GIRA[g];
  $('#hubBody').innerHTML=`
    <div class="hub-stats">
      <span>🗳️ <b>${fmtVotos(PROG.votos)}</b> votos</span>
      <span>📖 <b>${enDex()}</b> de ${DEX().length}</span>
    </div>
    <button class="modo gira" type="button" id="mGira">
      <span class="mi">🗺️</span><span class="mt"><b>GIRA ELECTORAL</b>
      <small>${sig?(sig.final?`¡Último paso! ${sig.e} ${esc(sig.lugar)}`:`Parada ${g+1} de ${GV()}: ${sig.e} ${esc(sig.lugar)}`):'¡Gira completada! Puedes repetir cualquier parada.'}</small>
      ${barra(g,GV())}</span>${sig?`<span class="mr">${sig.final?'<span style="font-size:34px">📺</span>':mini(sig.jefe,'grande')}</span>`:'<span class="mr">✅</span>'}</button>
    <button class="modo rapido" type="button" id="mRapido" ${POL.filter(p=>!isLocked(p)).length<3?'disabled':''}>
      <span class="mi">⚡</span><span class="mt"><b>DEBATE RÁPIDO</b><small>${POL.filter(p=>!isLocked(p)).length<3?'🔒 Se desbloquea al ganar la parada 2 de la gira (necesitas 3 políticos).':'Contra un equipo al azar.'}</small></span></button>
    <button class="modo dex" type="button" id="mDex">
      <span class="mi">📖</span><span class="mt"><b>POLIDEX</b><small>${enDex()} de ${DEX().length} políticos${(PROG.est&&PROG.est.jug)?` · ${PROG.est.jug} debates, ${Math.round(100*PROG.est.gan/PROG.est.jug)}% ganados`:''}</small>${barra(enDex(),DEX().length)}</span>${hayFichable()?'<span class="mr aviso">¡Nuevo fichaje!</span>':''}</button>
    ${(PROG.salon||[]).length?`<button class="modo salon" type="button" id="mSalon">
      <span class="mi">🏛️</span><span class="mt"><b>SALÓN DE LA FAMA</b><small>${PROG.salon.length===1?'1 equipo ganador':PROG.salon.length+' equipos ganadores'}</small></span>
      <span class="mr sf-eq">${PROG.salon[PROG.salon.length-1].eq.map(id=>`<span class="mini"><img src="${IMG(id)}" alt=""></span>`).join('')}</span></button>`:''}`;
  $('#mGira').onclick=()=>{SND.sfx('blip');abrirGira();};
  $('#mRapido').onclick=()=>{SND.sfx('blip');MODO={tipo:'rapido'};elegirEquipo();};
  $('#mDex').onclick=()=>{SND.sfx('blip');abrirDex();};
  if($('#mSalon'))$('#mSalon').onclick=()=>{SND.sfx('blip');hojaSalon();};
  show('hub');SND.music('title');
}
const hayFichable=()=>false;   // ya no se ficha con votos: solo se unen en la gira

// ---------- Gira ----------
function abrirGira(){
  // Se van cargando por detrás las imágenes de las paradas a las que puedes ir (así la carta sale entera a la primera)
  setTimeout(()=>{for(let k=0;k<=Math.min(PROG.gira+1,GIRA.length-1);k++)imgsParada(k).forEach(precargar);},300);
  const g=PROG.gira;
  $('#giraBody').innerHTML=`<p class="gira-intro">Recorre España debate a debate. Gana cada parada y su protagonista <b>se une a tu equipo</b>.</p>
    ${g>=GIRA.length?'<button class="btn" type="button" id="verFinal" style="width:100%;margin:0 0 8px">🏁 ¡Gira completada! Ver el final otra vez</button>':''}
    ${(PROG.salon||[]).length?'<button class="btn ghost" type="button" id="verSalon" style="width:100%;margin:0 0 12px">🏛️ Salón de la fama</button>':''}
    <div class="paradas">${GIRA.map((p,k)=>{if(p.final&&!finalAbierto())return '';const hecha=k<g,actual=k===g,cerrada=k>g,nueva=p.final&&!PROG.finalVisto;
      return `<button class="parada${hecha?' hecha':''}${actual?' actual':''}${cerrada?' cerrada':''}${p.final?' final':''}${nueva?' nueva':''}" type="button" data-k="${k}" ${cerrada?'disabled':''}>
        <span class="pn">${hecha?'✔':k+1}</span>
        <span class="pt"><b>${p.e} ${esc(p.lugar)}</b><small>${cerrada?'🔒 Gana la parada anterior':hecha?'Ganada · se unió '+esc(POLBY[p.jefe].name):(p.contra?'Rival: ???, ???, ???':`Rival: ${p.equipo.map(id=>visto(id)?esc(POLBY[id].name):'???').join(', ')}`)}</small></span>
        <span class="pr">${p.contra?'<span class="mini oculto"><b>?</b></span>'.repeat(3):p.equipo.map(id=>mini(id)).join('')}</span>
        ${actual?`<span class="ppremio">+${premioGira(k)} 🗳️${PROG.tengo.includes(p.jefe)?'':' y '+(visto(p.jefe)?esc(POLBY[p.jefe].name):'un fichaje')}</span>`:''}</button>`;}).join('')}</div>`;
  $('#giraBody').querySelectorAll('.parada:not([disabled])').forEach(b=>b.onclick=()=>{SND.sfx('blip');const k=+b.dataset.k;
    historia({k,cuando:'antes'},()=>{MODO={tipo:'gira',paso:k};elegirEquipo();});});
  if(finalAbierto()&&!PROG.finalVisto){PROG.finalVisto=true;guardarProgreso();SND.sfx('bigfanfare');}
  if($('#verFinal'))$('#verFinal').onclick=()=>{SND.sfx('blip');finalJuego();};
  if($('#verSalon'))$('#verSalon').onclick=()=>{SND.sfx('blip');hojaSalon();};
  show('gira');
  if(!PROG.prologo){PROG.prologo=true;guardarProgreso();historia({cuando:'prologo'});}
  const act=$('#giraBody .parada.actual');if(act)act.scrollIntoView({block:'center'});
}

// Estadísticas (pestaña de la Polidex): resumen, por modo, destacados y político a político
function statsHTML(){
  const E=PROG.est||estNuevas(),pct=(a,b)=>b?Math.round(100*a/b)+'%':'—',n=x=>fmtVotos(Math.round(x||0));
  const pl=(v,s,p)=>`${v} ${v===1?s:p}`; // singular o plural
  const pjs=Object.entries(E.pj).filter(([id])=>POLBY[id]).sort((a,b)=>b[1].j-a[1].j||b[1].g-a[1].g);
  if(!E.jug)return `<p style="line-height:1.5;margin:6px 0 0">Aún no has terminado ningún debate. Juega y aquí irán apareciendo tus números: victorias, eliminados, ataques favoritos…</p>`;
  const tot=k=>pjs.reduce((a,[,p])=>a+(p[k]||0),0);
  const movs={};for(const[,p]of pjs)for(const[k,v]of Object.entries(p.mov))movs[k]=(movs[k]||0)+v;
  const topMov=Object.entries(movs).filter(([k])=>MOVES[k]).sort((a,b)=>b[1]-a[1]);
  const mejor=(f,min=1)=>{const l=pjs.filter(([,p])=>p.j>=min).sort((a,b)=>f(b[1])-f(a[1]));return l.length&&f(l[0][1])>0?l[0]:null;};
  const dest=[['🏅 El más usado',mejor(p=>p.j),p=>pl(p.j,'debate','debates')],['🎯 El más letal',mejor(p=>p.kos),p=>pl(p.kos,'eliminado','eliminados')],
    ['💥 El que más daño hace',mejor(p=>p.dano/p.j),p=>`${n(p.dano/p.j)} PS por debate`],['🏆 El más ganador',mejor(p=>p.g/p.j,3),p=>`${pct(p.g,p.j)} ganados`]].filter(d=>d[1]);
  const modos=[['gira','🗺️ Gira'],['rapido','⚡ Debate rápido'],['online','👥 2 jugadores']].filter(([k])=>E.modos[k]);
  const caja=(v,t)=>`<div class="st-c"><b>${v}</b><small>${t}</small></div>`;
  return `<div class="st-g">${caja(E.jug,E.jug===1?'debate':'debates')}${caja(E.gan,'ganados')}${caja(E.per,'perdidos')}${caja(pct(E.gan,E.jug),'de victorias')}
      ${caja(E.mejorRacha,'mejor racha')}${caja(tot('kos'),'eliminados')}${caja(tot('caidas'),'veces eliminado')}${caja(tot('est'),'momentos ⭐')}</div>
    ${modos.length>1?`<h4 class="st-h">Por modo</h4><div class="st-l">${modos.map(([k,t])=>`<div class="st-r"><span>${t}</span><span>${pl(E.modos[k].j,'debate','debates')} · <b>${pct(E.modos[k].g,E.modos[k].j)}</b> ganados</span></div>`).join('')}</div>`:''}
    ${dest.length?`<h4 class="st-h">Destacados</h4><div class="st-l">${dest.map(([t,[id,p],f])=>`<div class="st-r"><span>${t}</span><span class="st-q"><img src="${IMG(id)}" alt="">${esc(POLBY[id].short||POLBY[id].name)} · ${f(p)}</span></div>`).join('')}</div>`:''}
    ${topMov.length?`<h4 class="st-h">Argumentos más usados</h4><div class="st-l">${topMov.slice(0,5).map(([k,v],i)=>`<div class="st-r"><span>${i+1}. ${TYPES[MOVES[k].type].e} ${esc(MOVES[k].name)}</span><span><b>${v}</b> ${v===1?'vez':'veces'}</span></div>`).join('')}</div>`:''}
    <h4 class="st-h">Político a político</h4>
    <div class="st-pjs">${pjs.map(([id,p])=>{const mv=Object.entries(p.mov).filter(([k])=>MOVES[k]).sort((a,b)=>b[1]-a[1]).slice(0,3);
      return `<button class="st-pj" type="button" data-id="${id}"><img src="${IMG(id)}" alt=""><div class="st-pd"><b>${esc(POLBY[id].name)}</b>
        <div class="st-n"><span>${pl(p.j,'debate','debates')}</span><span>${pct(p.g,p.j)} ganados</span><span>🎯 ${pl(p.kos,'eliminado','eliminados')}</span><span>💀 ${pl(p.caidas,'vez eliminado','veces eliminado')}</span>
          <span>💥 ${n(p.dano/p.j)} PS de daño por debate</span>${p.sup?`<span>×2 ${pl(p.sup,'súper eficaz','súper eficaces')}</span>`:''}${p.est?`<span>⭐ ${pl(p.est,'momento estrella','momentos estrella')}</span>`:''}</div>
        ${mv.length?`<div class="st-mv">${mv.map(([k,v])=>`<span>${TYPES[MOVES[k].type].e} ${esc(MOVES[k].name)} · ${v}</span>`).join('')}</div>`:''}</div></button>`;}).join('')}</div>`;
}
// Salón de la fama: cada vez que ganas el debate final y a Felipe, con qué equipo y cuándo
function hojaSalon(){
  const l=(PROG.salon||[]).map((x,i)=>({...x,n:i+1})).reverse();
  const fecha=f=>new Date(f).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});
  openSheet(`<div class="salon-cab"><h2>🏛️ Salón de la fama</h2><p>Los equipos que te llevaron a La Moncloa.</p></div>
    <div class="salonl">${l.map(x=>`<div class="salonf${x.n===l.length?' ultimo':''}">
      <div class="sf-top"><span class="sf-n">#${x.n}</span><span class="sf-f">${fecha(x.f)}</span></div>
      <div class="sf-pols">${x.eq.map(id=>`<div class="sf-p"><img src="${IMG(id)}" alt=""><b>${esc(POLBY[id].short||POLBY[id].name)}</b></div>`).join('')}</div>
      <button class="btn ghost sf-ver" type="button" data-n="${x.n}">🏁 Ver el final con este equipo</button></div>`).join('')}</div>`);
  document.querySelectorAll('.sf-ver').forEach(b=>b.onclick=()=>{SND.sfx('blip');closeSheet();finalJuego(false,PROG.salon[+b.dataset.n-1].eq);});
}
// ---------- Elegir equipo (pantalla de selección, adaptada al modo) ----------
// ¿Habrá que elegir equipo en la parada k? Solo si tienes más políticos de los que caben
const hayQueElegir=k=>POL.filter(p=>!isLocked(p)).length>(GIRA[k].n||3);
function elegirEquipo(){
  TAM=MODO.tipo==='gira'?(GIRA[MODO.paso].n||3):3;
  picked=picked.filter(id=>!isLocked(POLBY[id])).slice(0,TAM);
  // Si solo tienes los justos (al principio de la gira), no hay nada que elegir
  const mios=POL.filter(p=>!isLocked(p)).map(p=>p.id);
  if(mios.length<=TAM){empezarModo(['sanchez',...mios.filter(id=>id!=='sanchez')].slice(0,TAM));return;}
  const h=$('#modoBanner');
  if(MODO.tipo==='gira'){const p=GIRA[MODO.paso];h.innerHTML=`<b>🗺️ Parada ${MODO.paso+1}: ${p.e} ${esc(p.lugar)}</b><span>Rival: ${p.contra?'<span class="mini oculto"><b>?</b></span>'.repeat(3):p.equipo.map(id=>mini(id)).join('')}</span>`;}
  else h.innerHTML='<b>⚡ Debate rápido</b><span>Rival al azar</span>';
  h.hidden=false;
  show('select');renderGrid();SND.music('title');
}
function empezarModo(ids){
  if(MODO.tipo==='gira'){const p=GIRA[MODO.paso];startBattle(ids,{foe:rivalesDe(p,ids),ia:iaDe(p.ia),fondo:p.fondo,lugar:`${p.e} ${p.lugar}`,avisoCambio:ids.length===2&&!PROG.avisoCambio});return;}
  startBattle(ids);
}

// Al acabar un combate de 1 jugador: lo que toca según el modo. Devuelve líneas extra de votos
// y deja preparados los botones del final.
function cerrarModo(won){
  const extra=[],nuevos=[];let titulo=null;
  let despues=null;
  if(MODO.tipo==='gira'&&won&&MODO.paso===PROG.gira){
    const p=GIRA[MODO.paso];extra.push([`Parada ${MODO.paso+1} ganada`,premioGira(MODO.paso)]);
    despues={k:MODO.paso,cuando:'despues',yaEstaba:PROG.tengo.includes(p.jefe)};
    if(!PROG.tengo.includes(p.jefe)){PROG.tengo.push(p.jefe);nuevos.push(p.jefe);evento('personaje-conseguido/'+p.jefe);}
    PROG.gira++;evento('gira/'+PROG.gira);
  }
  for(const[,v]of extra)PROG.votos+=v;
  guardarProgreso();
  return{extra,nuevos,titulo,despues};
}
// Botones del final según el modo
function botonesFinal(won){
  const a=$('#eAgain'),n=$('#eNew');
  if(MODO.tipo==='gira'){const sig=GIRA[MODO.paso+1];
    if(won&&sig&&MODO.paso+1<=PROG.gira){a.textContent=`Siguiente parada ${sig.e} ▶`;a.onclick=()=>{$('#end').classList.remove('on');const k=MODO.paso+1;historia({k,cuando:'antes'},()=>{MODO={tipo:'gira',paso:k};elegirEquipo();},()=>abrirGira());};}
    else if(won){a.textContent='Volver a la gira';a.onclick=()=>{$('#end').classList.remove('on');abrirGira();};}
    else{a.textContent='Reintentar la parada';a.onclick=()=>startBattle(lastTeam,{foe:rivalesDe(GIRA[MODO.paso],lastTeam),ia:iaDe(GIRA[MODO.paso].ia),fondo:GIRA[MODO.paso].fondo,lugar:`${GIRA[MODO.paso].e} ${GIRA[MODO.paso].lugar}`});}
    n.textContent='Volver a la gira';n.onclick=()=>{$('#end').classList.remove('on');abrirGira();};return;}
  a.textContent='Otro debate';a.onclick=()=>startBattle(lastTeam);
  n.textContent='Volver al menú';n.onclick=()=>{$('#end').classList.remove('on');abrirHub();};
}

// ---------- Polidex ----------
// Polidex: dos pestañas, los políticos y tus estadísticas
let DEX_TAB='pol';
function abrirDex(tab){
  if(tab)DEX_TAB=tab;
  const tabs=`<div class="dex-tabs"><button type="button" data-t="pol" class="${DEX_TAB==='pol'?'on':''}">📖 Políticos</button><button type="button" data-t="est" class="${DEX_TAB==='est'?'on':''}">📊 Estadísticas</button></div>`;
  const conectaTabs=()=>$('#dexBody').querySelectorAll('.dex-tabs button').forEach(b=>b.onclick=()=>{if(b.dataset.t===DEX_TAB)return;SND.sfx('blip');abrirDex(b.dataset.t);$('#dexBody').scrollTop=0;});
  if(DEX_TAB==='est'){
    $('#dexBody').innerHTML=tabs+statsHTML();conectaTabs();
    $('#dexBody').querySelectorAll('.st-pj').forEach(b=>b.onclick=()=>{SND.sfx('blip');openFicha(POLBY[b.dataset.id]);});
    show('dex');return;
  }
  const ids=DEX();
  $('#dexBody').innerHTML=tabs+`<div class="dex-top"><b>${enDex()} de ${ids.length}</b> conseguidos · ${ids.filter(visto).length} vistos ${barra(enDex(),ids.length)}</div>
    <button class="btn ghost" type="button" id="dexTipos" style="width:100%;margin:0 0 12px">📊 Tabla de tipos</button>
    <div class="dex">${ids.map((id,i)=>{const p=POLBY[id],tengo=PROG.tengo.includes(id)||(p.legend&&UNL[id]),v=visto(id),k=GIRA.findIndex(x=>x.jefe===id),fich=false;
      const num='#'+String(i+1).padStart(3,'0');
      if(!v)return `<button class="dx oculto${p.legend?' leg':''}" type="button" data-id="${id}"><span class="dn">${num}</span><span class="di"><img src="${IMG(id)}" alt=""></span><b>???</b><small>${p.legend?'Legendario':'Sin descubrir'}</small></button>`;
      return `<button class="dx${tengo?' tuyo':' visto'}${fich?' fich':''}${p.legend?' leg':''}" type="button" data-id="${id}"><span class="dn">${num}</span><span class="di"><img src="${IMG(id)}" alt=""></span><b>${esc(p.name)}</b><small>${tengo?`🏅 ${((PROG.usos&&PROG.usos[id])||0)===1?'1 victoria':((PROG.usos&&PROG.usos[id])||0)+' victorias'}`:k>=0?`🔒 Gira · parada ${k+1}`:'🔒 Legendario'}</small></button>`;}).join('')}</div>`;
  $('#dexTipos').onclick=()=>{SND.sfx('blip');openTypeChart();};
  conectaTabs();
  $('#dexBody').querySelectorAll('.dx').forEach(b=>b.onclick=()=>{const id=b.dataset.id,p=POLBY[id];SND.sfx('blip');
    if(PROG.tengo.includes(id)||(p.legend&&UNL[id])){openFicha(p);return;}
    if(!visto(id)){const L=LEGENDS.find(x=>x.id===id);
      openSheet(`<h2>??? ${p.legend?'· Legendario':''}</h2><p style="line-height:1.5;margin:10px 0 0">${L?L.hoja:'Aún no te has cruzado con este político. Juega la <b>gira</b> o debates rápidos para descubrirlo.'}</p>`);return;}
    if(p.legend){const L=LEGENDS.find(x=>x.id===id);openSheet(`<h2>🔒 ${esc(p.name)}</h2><p style="line-height:1.5;margin:10px 0 0">${L.hoja}</p>`);return;}
    hojaBloqueado(id,()=>abrirDex());});
  show('dex');
}
