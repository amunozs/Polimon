'use strict';
/* =====================================================================
   MENÚS DE 1 JUGADOR (al estilo Head Soccer): un centro con los modos y el progreso a la vista.
   - 🗺️ Gira electoral: 10 paradas en orden, cada una con su rival conocido de antemano.
     Al ganar una parada por primera vez, su protagonista se une a tu equipo.
   - 🏆 Torneo: 3 rondas seguidas (cuartos, semifinal y final). Si ganas, copa y votos.
   - ⚡ Debate rápido: contra un equipo al azar, como siempre.
   - 📖 Polidex: todos los políticos. Los que no has visto nunca salen como «???».
   MODO guarda en qué modo estás para saber contra quién se juega y qué pasa al acabar.
   ===================================================================== */

let MODO={tipo:'rapido'};

// Las paradas de la gira. ia: 'facil', 'listo' o la probabilidad de que juegue el rival que calcula.
const GIRA=[
  {fondo:'facultad', lugar:'Asamblea de Facultad', e:'🏫', jefe:'iglesias',  equipo:['iglesias','yolanda','colau'],    ia:'facil'},
  {fondo:'chamberi', lugar:'Terraza en Chamberí',  e:'🍺', jefe:'almeida',   equipo:['almeida','ayuso','feijoo'],      ia:'facil'},
  {fondo:'hemiciclo', lugar:'Hemiciclo del Congreso', e:'🎙️', jefe:'rufian',    equipo:['rufian','puigdemont','iglesias'],ia:.15},
  {fondo:'covadonga', lugar:'Covadonga',            e:'🐎', jefe:'abascal',   equipo:['abascal','puigdemont','ayuso'],  ia:.25},
  {fondo:'gracia', lugar:'Barrio de Gràcia',     e:'🏘️', jefe:'colau',     equipo:['colau','rufian','yolanda'],      ia:.35},
  {fondo:'galicia', lugar:'Galicia',              e:'🌧️', jefe:'feijoo',    equipo:['feijoo','rajoy','almeida'],      ia:.45},
  {fondo:'waterloo', lugar:'Waterloo',             e:'🚗', jefe:'puigdemont',equipo:['puigdemont','rufian','colau'],   ia:.55},
  {fondo:'trabajo', lugar:'Ministerio de Trabajo',e:'📋', jefe:'yolanda',   equipo:['yolanda','iglesias','abascal'],  ia:.65},
  {fondo:'sol', lugar:'Puerta del Sol',       e:'☀️', jefe:'ayuso',     equipo:['ayuso','almeida','abascal'],     ia:.75},
  {fondo:'moncloa', lugar:'La Moncloa',           e:'🏛️', jefe:'rajoy',     equipo:['rajoy','feijoo','ayuso'],        ia:'listo'}
];
const premioGira=k=>150+25*k;           // votos al ganar la parada k (0..9) por primera vez
const RONDAS=[{n:'Cuartos de final',ia:'facil'},{n:'Semifinal',ia:.5},{n:'Final',ia:'listo'}];
const TORNEO_MIN=6,PREMIO_TORNEO=300;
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
  const g=Math.min(PROG.gira,GIRA.length),sig=GIRA[g],tn=tengoNormales();
  $('#hubBody').innerHTML=`
    <div class="hub-stats">
      <span>🗳️ <b>${fmtVotos(PROG.votos)}</b> votos</span>
      <span>📖 <b>${enDex()}</b> de ${DEX().length}</span>
      <span>🏆 <b>${PROG.trofeos||0}</b></span>
    </div>
    <button class="modo gira" type="button" id="mGira">
      <span class="mi">🗺️</span><span class="mt"><b>GIRA ELECTORAL</b>
      <small>${sig?`Parada ${g+1} de ${GIRA.length}: ${sig.e} ${esc(sig.lugar)}`:'¡Gira completada! Puedes repetir cualquier parada.'}</small>
      ${barra(g,GIRA.length)}</span>${sig?`<span class="mr">${mini(sig.jefe,'grande')}</span>`:'<span class="mr">✅</span>'}</button>
    <button class="modo torneo${tn<TORNEO_MIN?' cerrado':''}" type="button" id="mTorneo">
      <span class="mi">🏆</span><span class="mt"><b>TORNEO</b>
      <small>${tn<TORNEO_MIN?`🔒 Consigue ${TORNEO_MIN} políticos (tienes ${tn})`:PROG.torneo?`En juego: ${RONDAS[PROG.torneo.ronda].n}`:'3 debates seguidos. Gana la copa y 300 votos.'}</small>
      ${tn<TORNEO_MIN?barra(tn,TORNEO_MIN):PROG.torneo?barra(PROG.torneo.ronda,3):''}</span><span class="mr">${'🏆'.repeat(Math.min(PROG.trofeos||0,3))||''}</span></button>
    <button class="modo rapido" type="button" id="mRapido">
      <span class="mi">⚡</span><span class="mt"><b>DEBATE RÁPIDO</b><small>Contra un equipo al azar.</small></span></button>
    <button class="modo dex" type="button" id="mDex">
      <span class="mi">📖</span><span class="mt"><b>POLIDEX</b><small>${enDex()} de ${DEX().length} políticos · retos y fichajes</small>${barra(enDex(),DEX().length)}</span>${hayFichable()?'<span class="mr aviso">¡Nuevo fichaje!</span>':''}</button>`;
  $('#mGira').onclick=()=>{SND.sfx('blip');abrirGira();};
  $('#mTorneo').onclick=()=>{SND.sfx(tn<TORNEO_MIN?'lock':'blip');if(tn<TORNEO_MIN){openSheet(`<h2>🏆 Torneo</h2><p style="line-height:1.5;margin:10px 0 0">Se abre cuando tengas <b>${TORNEO_MIN} políticos</b>. Tienes ${tn}. Consíguelos en la gira, con sus retos o fichándolos con votos.</p>`);return;}abrirTorneo();};
  $('#mRapido').onclick=()=>{SND.sfx('blip');MODO={tipo:'rapido'};elegirEquipo();};
  $('#mDex').onclick=()=>{SND.sfx('blip');abrirDex();};
  show('hub');SND.music('title');
}
const hayFichable=()=>Object.keys(RETOS).some(id=>!PROG.tengo.includes(id)&&visto(id)&&PROG.votos>=RETOS[id].precio);

// ---------- Gira ----------
function abrirGira(){
  const g=PROG.gira;
  $('#giraBody').innerHTML=`<p class="gira-intro">Recorre España debate a debate. Gana cada parada y su protagonista <b>se une a tu equipo</b>.</p>
    <div class="paradas">${GIRA.map((p,k)=>{const hecha=k<g,actual=k===g,cerrada=k>g;
      return `<button class="parada${hecha?' hecha':''}${actual?' actual':''}${cerrada?' cerrada':''}" type="button" data-k="${k}" ${cerrada?'disabled':''}>
        <span class="pn">${hecha?'✔':k+1}</span>
        <span class="pt"><b>${p.e} ${esc(p.lugar)}</b><small>${cerrada?'🔒 Gana la parada anterior':hecha?'Ganada · se unió '+esc(POLBY[p.jefe].name):`Rival: ${p.equipo.map(id=>visto(id)?esc(POLBY[id].name):'???').join(', ')}`}</small></span>
        <span class="pr">${p.equipo.map(id=>mini(id)).join('')}</span>
        ${actual?`<span class="ppremio">+${premioGira(k)} 🗳️${PROG.tengo.includes(p.jefe)?'':' y '+(visto(p.jefe)?esc(POLBY[p.jefe].name):'un fichaje')}</span>`:''}</button>`;}).join('')}</div>`;
  $('#giraBody').querySelectorAll('.parada:not([disabled])').forEach(b=>b.onclick=()=>{SND.sfx('blip');const k=+b.dataset.k;
    historia({k,cuando:'antes'},()=>{MODO={tipo:'gira',paso:k};elegirEquipo();});});
  show('gira');
  if(!PROG.prologo){PROG.prologo=true;guardarProgreso();historia({cuando:'prologo'});}
  const act=$('#giraBody .parada.actual');if(act)act.scrollIntoView({block:'center'});
}

// ---------- Torneo ----------
function abrirTorneo(){
  if(!PROG.torneo){PROG.torneo={ronda:0,rivales:RONDAS.map(()=>shuffle(NORMALES()).slice(0,3))};guardarProgreso();}
  MODO={tipo:'torneo'};elegirEquipo();
}

// ---------- Elegir equipo (pantalla de selección, adaptada al modo) ----------
function elegirEquipo(){
  const h=$('#modoBanner');
  if(MODO.tipo==='gira'){const p=GIRA[MODO.paso];h.innerHTML=`<b>🗺️ Parada ${MODO.paso+1}: ${p.e} ${esc(p.lugar)}</b><span>Rival: ${p.equipo.map(id=>mini(id)).join('')}</span>`;}
  else if(MODO.tipo==='torneo'){const t=PROG.torneo,r=RONDAS[t.ronda];h.innerHTML=`<b>🏆 Torneo · ${r.n}</b><span>${RONDAS.map((x,i)=>`<i class="${i<t.ronda?'ok':i===t.ronda?'on':''}">${x.n.split(' ')[0]}</i>`).join('')}</span>`;}
  else h.innerHTML='<b>⚡ Debate rápido</b><span>Rival al azar</span>';
  h.hidden=false;
  show('select');renderGrid();SND.music('title');
}
function empezarModo(ids){
  if(MODO.tipo==='gira'){const p=GIRA[MODO.paso];startBattle(ids,{foe:p.equipo,ia:iaDe(p.ia),fondo:p.fondo,lugar:`${p.e} ${p.lugar}`});return;}
  if(MODO.tipo==='torneo'){const t=PROG.torneo;startBattle(ids,{foe:t.rivales[t.ronda].filter(id=>!ids.includes(id)).concat(shuffle(NORMALES().filter(id=>!ids.includes(id)&&!t.rivales[t.ronda].includes(id)))).slice(0,3),ia:iaDe(RONDAS[t.ronda].ia)});return;}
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
  if(MODO.tipo==='torneo'){const t=PROG.torneo;
    if(won&&t.ronda===2){extra.push(['¡Campeón del torneo!',PREMIO_TORNEO]);PROG.trofeos=(PROG.trofeos||0)+1;PROG.torneo=null;titulo='🏆 ¡CAMPEÓN DEL TORNEO!';evento('torneo-ganado');}
    else if(won){t.ronda++;}
    else{PROG.torneo=null;titulo='Eliminado del torneo';evento('torneo-perdido');}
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
    else{a.textContent='Reintentar la parada';a.onclick=()=>startBattle(lastTeam,{foe:GIRA[MODO.paso].equipo,ia:iaDe(GIRA[MODO.paso].ia),fondo:GIRA[MODO.paso].fondo,lugar:`${GIRA[MODO.paso].e} ${GIRA[MODO.paso].lugar}`});}
    n.textContent='Volver a la gira';n.onclick=()=>{$('#end').classList.remove('on');abrirGira();};return;}
  if(MODO.tipo==='torneo'){
    if(won&&PROG.torneo){a.textContent=`Siguiente: ${RONDAS[PROG.torneo.ronda].n}`;a.onclick=()=>{$('#end').classList.remove('on');empezarModo(lastTeam);};
      n.textContent='Cambiar de equipo';n.onclick=()=>{$('#end').classList.remove('on');elegirEquipo();};}
    else{a.textContent='Volver al menú';a.onclick=()=>{$('#end').classList.remove('on');abrirHub();};n.hidden=true;}
    return;}
  a.textContent='Otro debate';a.onclick=()=>startBattle(lastTeam);
  n.textContent='Volver al menú';n.onclick=()=>{$('#end').classList.remove('on');abrirHub();};
}

// ---------- Polidex ----------
function abrirDex(){
  const ids=DEX();
  $('#dexBody').innerHTML=`<div class="dex-top"><b>${enDex()} de ${ids.length}</b> conseguidos · ${ids.filter(visto).length} vistos ${barra(enDex(),ids.length)}</div>
    <div class="dex">${ids.map((id,i)=>{const p=POLBY[id],tengo=PROG.tengo.includes(id)||(p.legend&&UNL[id]),v=visto(id),r=RETOS[id],fich=!tengo&&v&&r&&PROG.votos>=r.precio;
      const num='#'+String(i+1).padStart(3,'0');
      if(!v)return `<button class="dx oculto${p.legend?' leg':''}" type="button" data-id="${id}"><span class="dn">${num}</span><span class="di"><img src="${IMG(id)}" alt=""></span><b>???</b><small>${p.legend?'Legendario':'Sin descubrir'}</small></button>`;
      return `<button class="dx${tengo?' tuyo':' visto'}${fich?' fich':''}${p.legend?' leg':''}" type="button" data-id="${id}"><span class="dn">${num}</span><span class="di"><img src="${IMG(id)}" alt=""></span><b>${esc(p.name)}</b><small>${tengo?`🏅 ${(PROG.usos&&PROG.usos[id])||0} victorias`:fich?'¡Puedes ficharlo!':r?`🔒 ${fmtVotos(r.precio)} votos o reto`:'🔒 Legendario'}</small></button>`;}).join('')}</div>`;
  $('#dexBody').querySelectorAll('.dx').forEach(b=>b.onclick=()=>{const id=b.dataset.id,p=POLBY[id];SND.sfx('blip');
    if(PROG.tengo.includes(id)||(p.legend&&UNL[id])){openFicha(p);return;}
    if(!visto(id)){const L=LEGENDS.find(x=>x.id===id);
      openSheet(`<h2>??? ${p.legend?'· Legendario':''}</h2><p style="line-height:1.5;margin:10px 0 0">${L?L.hoja:'Aún no te has cruzado con este político. Juega la <b>gira</b> o debates rápidos para descubrirlo.'}</p>`);return;}
    if(p.legend){const L=LEGENDS.find(x=>x.id===id);openSheet(`<h2>🔒 ${esc(p.name)}</h2><p style="line-height:1.5;margin:10px 0 0">${L.hoja}</p>`);return;}
    hojaBloqueado(id,()=>abrirDex());});
  show('dex');
}
