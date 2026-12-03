'use strict';
/* =====================================================================
   PROGRESO (1 jugador): empiezas solo con Perro Sanxe, el primer combate es
   un tutorial y al ganarlo eliges a 2 más. Los demás se consiguen de dos formas,
   como en Head Soccer: cumpliendo su reto o pagando con los votos que da cada combate.
   - Los legendarios siguen con su desbloqueo especial (LEGENDS en personajes.js).
   - En el modo 2 jugadores están todos los normales (para que cualquiera pueda jugar con un amigo).
   - Quien ya jugaba antes de que existiera esto empieza con todo abierto.
   Se guarda en localStorage → KEY('progreso').
   ===================================================================== */

const INICIALES=['ayuso','yolanda','puigdemont']; // tras el tutorial se eligen 2 de estos 3

// Retos de cada personaje. Casi todos son contadores que se van llenando de combate en combate
// (así siempre ves cuánto te falta). tipo: 'ganadas' (victorias en total), 'racha' (victorias seguidas)
// o 'cuenta' (un contador de PROG.c que suma cada combate según suma(ctx)).
const RETOS={
  ayuso:     {precio:300, txt:'Gana 3 combates.', tipo:'ganadas', meta:3},
  yolanda:   {precio:300, txt:'Gana 3 combates.', tipo:'ganadas', meta:3},
  puigdemont:{precio:300, txt:'Gana 3 combates.', tipo:'ganadas', meta:3},
  almeida:   {precio:400, txt:'Gana 3 combates con Isabel Libertad en tu equipo. Madrid es Madrid.', tipo:'cuenta', clave:'conAyuso', meta:3, suma:c=>c.won&&c.eq.includes('ayuso')?1:0},
  rufian:    {precio:500, txt:'Mete 12 golpes súper eficaces. Zasca a zasca.', tipo:'cuenta', clave:'sup', meta:12, suma:c=>c.sup},
  abascal:   {precio:600, txt:'Gana 4 combates sin cambiar de político ni una vez. Sin complejos.', tipo:'cuenta', clave:'sinCambio', meta:4, suma:c=>c.won&&c.camb===0?1:0},
  iglesias:  {precio:700, txt:'Gana 3 combates seguidos. Asaltar los cielos es cuestión de constancia.', tipo:'racha', meta:3},
  colau:     {precio:800, txt:'Gana 2 combates en los que solo te quede uno en pie y con menos de la mitad de vida. Resistir en la calle.', tipo:'cuenta', clave:'apurado', meta:2, suma:c=>c.won&&c.vivos===1&&c.hpUlt<.5?1:0},
  feijoo:    {precio:900, txt:'Gana 3 combates sin que caiga ninguno de los tuyos. Gestión.', tipo:'cuenta', clave:'sinBajas', meta:3, suma:c=>c.won&&c.perdidos===0?1:0},
  rajoy:     {precio:1000,txt:'Gana 15 combates en total. Es el vecino el que elige al alcalde… y hay que tener paciencia.', tipo:'ganadas', meta:15}
};
const NORMALES=()=>POL.filter(p=>!p.legend).map(p=>p.id);

function progresoNuevo(){return{v:1,tuto:false,tengo:['sanchez'],votos:0,ganadas:0,racha:0,c:{},hechos:[],vistos:['sanchez'],gira:0,trofeos:0,torneo:null,usos:{}};}
// Rellena lo que falte en un guardado de una versión anterior
function completarProgreso(g){const n=progresoNuevo();for(const k in n)if(g[k]===undefined)g[k]=n[k];return g;}
let PROG=(()=>{
  try{const g=JSON.parse(localStorage.getItem(KEY('progreso'))||'null');if(g&&g.v===1)return completarProgreso(g);}catch(_){}
  // Primera vez con esta versión: quien ya había jugado (desbloqueó un legendario o tocó el ritmo o el sonido) empieza con todo
  let veterano=false;
  try{veterano=['legend-felipe','legend-azores','ritmo','sonido'].some(k=>localStorage.getItem(KEY(k))!==null);}catch(_){}
  const p=progresoNuevo();
  if(veterano){p.tuto=true;p.tengo=NORMALES();p.vistos=POL.map(x=>x.id);p.veterano=true;}
  try{localStorage.setItem(KEY('progreso'),JSON.stringify(p));}catch(_){}
  return p;
})();
function guardarProgreso(){try{localStorage.setItem(KEY('progreso'),JSON.stringify(PROG));}catch(_){}}

// En la sala de 2 jugadores no se bloquea ningún normal
const enSalaOnline=()=>typeof SALAOL!=='undefined'&&!!SALAOL;
function isLocked(p){return p.legend?!UNL[p.id]:(!enSalaOnline()&&!PROG.tengo.includes(p.id));}
const tengoNormales=()=>PROG.tengo.filter(id=>POLBY[id]&&!POLBY[id].legend).length;
const fmtVotos=n=>n.toLocaleString('es-ES');

// Progreso de un reto, en texto («2 de 3»)
function progresoReto(id){const r=RETOS[id];if(!r)return null;
  if(r.tipo==='ganadas')return Math.min(PROG.ganadas,r.meta)+' de '+r.meta;
  if(r.tipo==='racha')return 'racha actual, '+Math.min(PROG.racha,r.meta)+' de '+r.meta;
  return Math.min(PROG.c[r.clave]||0,r.meta)+' de '+r.meta;}
function retoCumplido(id){const r=RETOS[id];if(!r)return false;
  if(r.tipo==='ganadas')return PROG.ganadas>=r.meta;
  if(r.tipo==='racha')return PROG.racha>=r.meta;
  return (PROG.c[r.clave]||0)>=r.meta;}

function desbloquear(id){if(!PROG.tengo.includes(id))PROG.tengo.push(id);guardarProgreso();evento('personaje-conseguido/'+id);}

// Dificultad: el rival empieza atacando al azar y, según tienes más políticos,
// cada vez más combates son contra el rival que calcula. Sin pasarse: como mucho 6 de cada 10.
function iaDelRival(){
  if(CONFIG.rival==='listo')return 'listo';
  const n=tengoNormales(),p=n<=4?0:n<=6?.25:n<=8?.4:n<=10?.5:.6;
  return Math.random()<p?'listo':'facil';
}

// Votos de un combate (1 jugador). Devuelve las líneas del resumen.
function votosDeCombate(c){
  const l=[];
  if(c.won){l.push(['Victoria',100]);if(c.perdidos===0)l.push(['Sin perder a nadie',50]);
    if(c.sup>0)l.push([`${Math.min(c.sup,3)} súper ${Math.min(c.sup,3)>1?'eficaces':'eficaz'}`,20*Math.min(c.sup,3)]);
    if(PROG.racha>=3)l.push([`Racha de ${PROG.racha}`,50]);}
  else l.push(['Voto de consolación',30]);
  return l;
}

// Al acabar un combate de 1 jugador: suma votos, cuenta victorias y racha, y mira qué retos se han cumplido.
// Devuelve {lineas,total,nuevos:[ids]}.
function cerrarCombate(won){
  const eq=B.teams[ME].map(m=>m.p.id),vivos=B.teams[ME].filter(m=>m.hp>0);
  const c={won,eq,sup:(B.st&&B.st.sup)||0,camb:(B.st&&B.st.camb)||0,perdidos:B.teams[ME].length-vivos.length,vivos:vivos.length,hpUlt:vivos.length===1?vivos[0].hp/vivos[0].max:1};
  if(won){PROG.ganadas++;PROG.racha++;for(const id of eq)PROG.usos[id]=(PROG.usos[id]||0)+1;}else PROG.racha=0;
  // Contadores de los retos (cada uno cuenta aunque ya tengas al personaje: así sirve para la pista)
  for(const r of Object.values(RETOS))if(r.tipo==='cuenta')PROG.c[r.clave]=(PROG.c[r.clave]||0)+(r.suma(c)||0);
  const lineas=votosDeCombate(c),total=lineas.reduce((a,x)=>a+x[1],0);
  PROG.votos+=total;
  const nuevos=Object.keys(RETOS).filter(id=>!PROG.tengo.includes(id)&&retoCumplido(id));
  for(const id of nuevos){PROG.tengo.push(id);PROG.hechos.push(id);evento('personaje-conseguido/'+id);}
  guardarProgreso();
  return{lineas,total,nuevos};
}

// HTML del resumen de votos para la pantalla final
function resumenVotos(r){
  return `<div class="votres"><div class="vt">🗳️ +${fmtVotos(r.total)} votos</div>${r.lineas.map(([t,v])=>`<div class="vl"><span>${t}</span><b>+${v}</b></div>`).join('')}<div class="vtot">Tienes ${fmtVotos(PROG.votos)} votos</div>${pistaSiguiente()}</div>`;
}
// Lo que tienes más cerca: el personaje que puedes comprar ya o el más barato
function pistaSiguiente(){
  const faltan=Object.keys(RETOS).filter(id=>!PROG.tengo.includes(id));
  if(!faltan.length)return '';
  const compra=faltan.filter(id=>RETOS[id].precio<=PROG.votos).sort((a,b)=>RETOS[b].precio-RETOS[a].precio)[0];
  if(compra)return `<div class="vnext">🔓 ¡Ya puedes fichar a <b>${esc(POLBY[compra].name)}</b>!</div>`;
  const bar=faltan.sort((a,b)=>RETOS[a].precio-RETOS[b].precio)[0];
  return `<div class="vnext">Te faltan <b>${fmtVotos(RETOS[bar].precio-PROG.votos)}</b> votos para fichar a ${esc(POLBY[bar].name)}.</div>`;
}

// Ficha de un personaje que aún no tienes: su reto, su precio y el botón de fichar
function hojaBloqueado(id,alFichar){
  const p=POLBY[id],r=RETOS[id];
  if(!r){openSheet(`<h2>🔒 ${esc(p.name)}</h2><p style="line-height:1.5;margin:10px 0 0">Aún no lo tienes.</p>`);return;}
  const prog=progresoReto(id),puede=PROG.votos>=r.precio;
  openSheet(`<div class="lockhd">${avs(p)}<div><h2 style="margin:0">${esc(p.name)}</h2><div class="chips">${p.types.map(chipHTML).join('')}</div></div></div>
    <div class="lockop"><b>🎯 Reto</b><p>${r.txt}</p>${prog?`<div class="lkprog">Llevas: ${prog}</div>`:''}</div>
    ${(()=>{const k=GIRA.findIndex(x=>x.jefe===id);return k<0?'':`<div class="lockop"><b>🗺️ O gánale en la gira</b><p>Parada ${k+1}: ${GIRA[k].e} ${esc(GIRA[k].lugar)}.${k>PROG.gira?' Aún no has llegado.':''}</p></div>`;})()}
    <div class="lockop"><b>🗳️ O fíchalo con votos</b><p>Cuesta <b>${fmtVotos(r.precio)}</b> votos. Tienes ${fmtVotos(PROG.votos)}.</p>
      <button class="btn" type="button" id="btnFichar" ${puede?'':'disabled'} style="width:100%;margin-top:8px">${puede?`Fichar por ${fmtVotos(r.precio)} votos`:`Te faltan ${fmtVotos(r.precio-PROG.votos)} votos`}</button></div>
    <button class="btn ghost" type="button" id="btnVerFichaB" style="width:100%;margin-top:10px">Ver su ficha</button>`);
  $('#btnVerFichaB').onclick=()=>openFicha(p);
  const b=$('#btnFichar');if(b)b.onclick=()=>{if(PROG.votos<r.precio)return;PROG.votos-=r.precio;desbloquear(id);closeSheet();renderGrid();pintarVotos();showUnlockNormal(id,'fichado',alFichar);};
}

// Celebración al conseguir un político normal (por reto o con votos)
function showUnlockNormal(id,como,alSalir){
  const p=POLBY[id],u=$('#unlock');
  $('#ulBox').innerHTML=`<div class="ttl">${como==='fichado'?'¡FICHAJE!':como==='gira'?'¡SE UNE A TU EQUIPO!':'¡RETO CONSEGUIDO!'}</div><div class="pic" id="ulPic"><img src="${IMG(id)}" alt="${esc(p.name)}"></div><div class="nm">${esc(p.name)}</div><div class="chips" style="justify-content:center">${p.types.map(chipHTML).join('')}</div><p>${como==='fichado'?'Se une a tu equipo.':como==='gira'?'Le has ganado en su parada de la gira.':RETOS[id]?RETOS[id].txt:''}</p><button class="btn" type="button" id="ulPlay">¡Genial!</button>`;
  u.classList.add('on');SND.sfx('legend');
  setTimeout(()=>{$('#ulPic').classList.add('rev');SND.sfx('fanfare');SND.cry(id);},700);
  $('#ulPlay').onclick=()=>{u.classList.remove('on');if(alSalir)alSalir();};
}
// Varios seguidos (cuando un combate cumple más de un reto)
// ids: lista de ids (por reto) o de [id,como]
function celebrarNuevos(ids,alFinal){if(!ids.length){if(alFinal)alFinal();return;}const[x,...resto]=ids;const[id,como]=Array.isArray(x)?x:[x,'reto'];showUnlockNormal(id,como,()=>celebrarNuevos(resto,alFinal));}

// Contador de votos y de políticos en la pantalla de elegir equipo
function pintarVotos(){
  const el=$('#votBar');if(!el)return;
  const enOnline=enSalaOnline();el.hidden=enOnline;if(enOnline)return;
  el.innerHTML=`<span>🗳️ <b>${fmtVotos(PROG.votos)}</b> votos</span><span>👥 <b>${tengoNormales()}</b> de ${NORMALES().length} políticos</span>${PROG.racha>=2?`<span>🔥 Racha de ${PROG.racha}</span>`:''}`;
}

// Tarjeta de un político bloqueado en la cuadrícula
function cartaBloqueada(p){
  const r=RETOS[p.id];const puede=r&&PROG.votos>=r.precio;
  return `<div class="card locked normal${puede?' comprable':''}" role="button" tabindex="0" data-id="${p.id}">
      <div class="hd">${avs(p)}<div class="nm">${esc(p.name)}</div></div>
      <div class="chips">${p.types.map(chipHTML).join('')}</div>
      <div class="meta">${puede?'🔓 ¡Ya puedes ficharlo!':r?`🔒 ${fmtVotos(r.precio)} votos o reto`:'🔒'}</div></div>`;
}
