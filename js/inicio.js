'use strict';
/* =====================================================================
   ARRANQUE: conecta los botones y pinta la primera pantalla. Se carga el último.
   ===================================================================== */

$('#grid').addEventListener('click',e=>{
  const f=e.target.closest('[data-ficha]');if(f){e.stopPropagation();openFicha(POLBY[f.dataset.ficha]);return;}
  const c=e.target.closest('.card');if(c)togglePick(c.dataset.id);
});
$('#grid').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('card')){e.preventDefault();togglePick(e.target.dataset.id);}});
$('#btnRandom').onclick=()=>{const pool=shuffle(POL.filter(p=>!isLocked(p)).map(p=>p.id));const out=[];for(const id of pool){if(out.length===TAM)break;if(POLBY[id].legend&&out.some(x=>POLBY[x].legend))continue;out.push(id);}picked=out;renderGrid();};
$('#btnGo').onclick=()=>{if(picked.length===TAM)empezarModo(picked.slice());};
$('#btnTypes').onclick=openTypeChart;
$('#btnMenu').onclick=()=>{SND.sfx('blip');
  if(document.body.classList.contains('retado')&&typeof salirSala==='function'){salirSala();return;}
  if(!PROG.tuto){show('title');return;}
  if(MODO&&MODO.tipo==='gira')abrirGira();else abrirHub();};
$('#hubVolver').onclick=()=>{SND.sfx('blip');show('title');};
$('#giraVolver').onclick=$('#dexVolver').onclick=()=>{SND.sfx('blip');abrirHub();};

$('#btnStart').onclick=async()=>{SND.init();SND.sfx('start');const b=$('#btnStart');b.style.animation='none';b.style.background='#fff';b.style.color='var(--accent)';
  await new Promise(r=>setTimeout(r,350));b.style.cssText='';
  // Primera vez: el prólogo de la gira y la parada 1, que es el tutorial (Perro Sanxe contra Pablo, 1 contra 1)
  if(!PROG.tuto){empezarDesdeCero();return;}
  abrirHub();};
$('#btnHow').onclick=()=>openSheet(`<h2>Cómo se juega</h2><ol style="line-height:1.55;padding-left:20px;margin:10px 0 0">
  <li>Es un debate por turnos: cada turno eliges un argumento (un ataque). Gana quien deje al rival sin argumentos.</li>
  <li>Cada político y cada argumento tienen un <b>tipo</b>. Los botones marcan <b>×2</b> si le hace el doble al rival y <b>×½</b> si le hace la mitad. Abajo tienes la tabla.</li>
  <li>Cada político tiene un <b>⭐ momento estrella</b>: uno por combate.</li>
  <li>Puedes cambiar de político cuando quieras, pero cambiar gasta el turno.</li>
  <li>En la <b>🗺️ gira electoral</b> recorres España: cada parada que ganas, su protagonista se une a tu partido.</li>
  <li>Hay dos personajes legendarios escondidos.</li>
  <li>Con <b>2 jugadores</b> retas a un amigo: escanea tu QR o abre tu enlace, acepta el reto y elegís equipo los dos.</li></ol>
  <h3 style="margin:18px 0 0">📊 Tabla de tipos</h3>${tablaTipos()}
  <p style="font-size:12px;opacity:.75;margin-top:12px">Este juego cuenta visitas y partidas de forma anónima, sin cookies ni datos personales, solo para saber cuánta gente juega.</p>`);

$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();});
document.addEventListener('pointerdown',()=>{SND.init();if($('#scr-select').classList.contains('on')||$('#scr-title').classList.contains('on'))SND.music('title');},{passive:true});
document.addEventListener('click',e=>{const b=e.target.closest('.sndbtn');if(b){SND.toggle();syncSoundBtns();}});

// En el online el mensaje solo se salta cuando tocan los dos (cada uno ve si el otro ya ha tocado)
// Tocar en cualquier sitio del combate hace avanzar el texto (menos en botones y enlaces, que hacen lo suyo)
$('#scr-battle').addEventListener('click',e=>{
  if(e.target.closest('.plate .chips')){SND.sfx('blip');openTypeChart();return;} // tocar el tipo de una ficha: la tabla de tipos
  if(e.target.closest('button,a,input,select,textarea,label,.move,.swi'))return;if(ONLINE){if(ONLINE.pedirSalto)ONLINE.pedirSalto();return;}if(skipFn)skipFn();});
$('#btnSpeed').onclick=()=>{if(ONLINE)return;MODE=MODE==='normal'?'fast':MODE==='fast'?'tap':'normal';setModeLabel();try{localStorage.setItem(KEY('ritmo'),MODE);}catch(_){}};
setModeLabel();

$('#btnQuit').onclick=()=>{const eraOnline=!!(ONLINE||SALAOL);if(ONLINE){const o=ONLINE;if(o.cancelar)o.cancelar();o.abandonar();ONLINE=null;ME=0;azar=Math.random;}ABORT=true;if(skipFn)skipFn();if(B)B.over=true;closeSheet();$('#end').classList.remove('on');$('#fx').innerHTML='';$('#field').classList.remove('dizzy');document.querySelectorAll('.bub').forEach(e=>e.remove());if(eraOnline){volverMenuOnline();return;}show('select');SND.music('title');};

document.addEventListener('visibilitychange',()=>{if(document.hidden)SND.music(null);else if($('#scr-battle').classList.contains('on')&&B&&!B.over)SND.music('battle');else if($('#scr-select').classList.contains('on'))SND.music('title');});
renderGrid();renderTitle();syncSoundBtns();

// Versión nueva publicada: GitHub guarda index.html en caché unos minutos, así que el móvil
// pregunta por la página sin caché y, si los scripts traen otro ?v=, recarga con una dirección nueva.
// Solo en inicio o elección de equipo, nunca a mitad de un combate ni de un reto.
const VERSION_PAG=(()=>{try{return new URL(document.querySelector('script[src*="combate.js"]').src).searchParams.get('v')||'';}catch(_){return '';}})();
async function comprobarVersion(){
  if(!VERSION_PAG||location.protocol==='file:')return;
  const retadoEsperando=typeof SALAOL!=='undefined'&&SALAOL&&SALAOL.rol==='retado'&&!SALAOL.aceptado;
  if(!retadoEsperando&&!$('#scr-title').classList.contains('on')&&!$('#scr-select').classList.contains('on'))return;
  // el retado que aún no ha aceptado sí recarga (así no se queda con una versión vieja)
  if((typeof ONLINE!=='undefined'&&ONLINE)||(typeof SALAOL!=='undefined'&&SALAOL&&(SALAOL.rol!=='retado'||SALAOL.aceptado)))return;
  try{
    const r=await fetch(location.pathname+'?nv='+Date.now(),{cache:'no-store'});if(!r.ok)return;
    const m=(await r.text()).match(/js\/motor\/combate\.js\?v=([a-z0-9]+)/);if(!m||m[1]===VERSION_PAG)return;
    if(sessionStorage.getItem('polimon-recarga')===m[1])return; // ya lo intentamos con esta versión
    sessionStorage.setItem('polimon-recarga',m[1]);
    const u=new URL(location.href);u.searchParams.set('nv',m[1]);location.replace(u.toString());
  }catch(_){}
}
comprobarVersion();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')comprobarVersion();});
// Si la página se queda abierta mucho rato, mira cada minuto si hay versión nueva (solo en el menú, nunca en mitad de un combate)
setInterval(()=>{if(document.visibilityState==='visible')comprobarVersion();},60000);

// Distintivo de preproducción
if(ENTORNO==='pre'){const b=document.createElement('div');b.className='prebadge';b.textContent=(RAMA_PRUEBA?'ÁGIL':'PRE')+(VERSION_PAG?' · '+VERSION_PAG.slice(0,7):'');document.body.appendChild(b);}

// Solo en preproducción: un botón por legendario para desbloquearlo o bloquearlo por separado
// (así se puede probar el desbloqueo de uno sin tener que conseguir antes el otro)
function cambiarLegendario(id,abrir){
  UNL[id]=abrir;try{if(abrir)localStorage.setItem(KEY('legend-'+id),'1');else localStorage.removeItem(KEY('legend-'+id));}catch(_){}
  if(!abrir)picked=picked.filter(x=>x!==id);
  SND.sfx(abrir?'fanfare':'lock');pintarPre();renderGrid();renderTitle();
}
function pintarPre(){for(const L of LEGENDS){const b=$('#btnPre-'+L.id);if(b)b.textContent=(UNL[L.id]?'🔒 Bloquear ':'🔓 Desbloquear ')+({felipe:'Felipe',azores:'Azores'}[L.id]||POLBY[L.id].short);}}
// PRE: deja el progreso exactamente como si acabaras de llegar a la parada g de la gira (0 = tutorial, GIRA.length = gira completa)
function preIrA(g){
  const n=progresoNuevo(),hechas=GIRA.slice(0,g);
  n.prologo=g>0;n.tuto=g>0;n.gira=g;n.ganadas=g;n.avisoCambio=g>1;n.finalVisto=false;
  for(const q of hechas){if(!POLBY[q.jefe].legend&&!n.tengo.includes(q.jefe))n.tengo.push(q.jefe);
    for(const id of q.equipo)if(!n.vistos.includes(id))n.vistos.push(id);}
  for(const id of n.tengo)if(!n.vistos.includes(id))n.vistos.push(id);
  n.votos=hechas.filter(q=>!q.final).reduce((t,q,k)=>t+premioGira(k),0);
  PROG=n;guardarProgreso();picked=[];
  for(const L of LEGENDS){const ab=L.id==='felipe'&&g>=GIRA.length;UNL[L.id]=ab;try{if(ab)localStorage.setItem(KEY('legend-'+L.id),'1');else localStorage.removeItem(KEY('legend-'+L.id));}catch(_){}}
  SND.sfx('fanfare');closeSheet();
  if(g===0)empezarDesdeCero();else abrirGira();
}
if(ENTORNO==='pre'){
  // Opciones de prueba: un botón debajo de «2 jugadores» que abre una hoja con todo
  const op=document.createElement('button');op.className='btn ghost';op.type='button';op.id='btnPreOpc';op.textContent='🧪 Opciones de PRE';
  $('.tt-links').appendChild(op);
  op.onclick=()=>{
    openSheet(`<h2>🧪 Opciones de PRE</h2><p style="margin:6px 0 12px;line-height:1.4">Solo existen en pruebas.</p>
      <div class="preops">
        <b style="margin-top:2px">📍 Ir a un punto de la gira</b>
        <small style="opacity:.8;margin:-4px 0 2px;line-height:1.3">Te deja con los políticos, votos y paradas que tendrías al llegar ahí. Los legendarios se bloquean (salvo Felipe en «Gira completa»).</small>
        <div class="pregira">${GIRA.map((q,k)=>`<button class="btn ghost${PROG.tuto&&PROG.gira===k?' sel':''}" type="button" data-g="${k}"><b>${k+1}</b> ${q.e} ${esc(q.lugar)}${k===0?' <i>(tutorial)</i>':''}</button>`).join('')}
          <button class="btn ghost${PROG.gira>=GIRA.length?' sel':''}" type="button" data-g="${GIRA.length}">✅ Gira completa (con Felipe)</button></div>
        ${LEGENDS.map(L=>`<button class="btn ghost" type="button" id="btnPre-${L.id}"></button>`).join('')}
        <button class="btn ghost" type="button" id="preVotos">🗳️ +1.000 votos</button>
        <button class="btn ghost" type="button" id="preFinal">🏁 Ver el final del juego</button>
        <button class="btn ghost" type="button" id="preCero">🔄 Empezar de cero</button>
      </div>`);
    pintarPre();
    for(const L of LEGENDS)$('#btnPre-'+L.id).onclick=()=>cambiarLegendario(L.id,!UNL[L.id]);
    document.querySelectorAll('.pregira [data-g]').forEach(b=>b.onclick=()=>preIrA(+b.dataset.g));
    $('#preVotos').onclick=()=>{PROG.votos+=1000;guardarProgreso();SND.sfx('fanfare');$('#preVotos').textContent='🗳️ +1.000 votos ✔';};
    $('#preFinal').onclick=()=>{closeSheet();finalJuego();};
    $('#preCero').onclick=()=>{PROG=progresoNuevo();guardarProgreso();picked=[];SND.sfx('lock');closeSheet();show('title');renderTitle();};
  };
  // Ganar el combate al momento (para recorrer el juego deprisa y ver qué pasa después de cada combate)
  const gw=document.createElement('button');gw.className='btn ghost';gw.type='button';gw.id='btnGanar';gw.textContent='🏆';gw.title='Ganar este combate (PRE)';
  gw.onclick=()=>{
    if(!B||B.over||ONLINE||SALAOL)return;
    SND.sfx('fanfare');ABORT=true;if(skipFn)skipFn();closeSheet();$('#fx').innerHTML='';document.querySelectorAll('.bub,.tuto-circ').forEach(e=>e.remove());
    if(B.tuto){B.ganadoTuto=true;B.over=true;evento('tutorial-ganado');setTimeout(()=>{ABORT=false;completarParada1();},60);return;}
    B.teams[1].forEach(m=>{m.hp=0;m.fainted=true;});renderPlates();B.over=true;
    setTimeout(()=>{ABORT=false;finish(true);},60);
  };
  $('#btnQuit').before(gw);
}

// Estadísticas anónimas (solo en producción, ver config.js)
if(ANALITICA_ON){const g=document.createElement('script');g.async=true;g.src='https://gc.zgo.at/count.js';g.dataset.goatcounter=`https://${CONFIG.analitica.codigo}.goatcounter.com/count`;document.head.appendChild(g);}

// Que la pantalla no se apague mientras juegas (Wake Lock). Se pide al primer toque y cada vez que vuelves a la pestaña,
// porque el navegador lo suelta al cambiar de app. Si el navegador no lo admite, no pasa nada.
(()=>{
  if(!('wakeLock' in navigator))return;
  let lock=null,activo=false;
  const pedir=async()=>{if(!activo||document.visibilityState!=='visible'||lock)return;
    try{lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;});}catch(_){lock=null;}};
  const primero=()=>{activo=true;pedir();};
  document.addEventListener('pointerdown',primero,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pedir();});
})();

// ---------- App instalable (PWA) ----------
// El service worker guarda el juego para abrirlo sin conexión y permite instalarlo como app.
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
// Botón «📲 Instalar» en la portada: en Android/Chrome lanza la instalación; en iPhone explica cómo se hace.
(()=>{
  const instalada=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(instalada)return;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let aviso=null;
  const b=document.createElement('button');b.className='btn ghost';b.type='button';b.id='btnInstalar';b.textContent='📲 Instalar app';b.hidden=true;
  $('.tt-links').appendChild(b);
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();aviso=e;b.hidden=false;});
  addEventListener('appinstalled',()=>{b.hidden=true;aviso=null;evento('app-instalada');});
  if(ios)b.hidden=false;
  b.onclick=async()=>{SND.sfx('blip');
    if(aviso){aviso.prompt();const r=await aviso.userChoice.catch(()=>null);if(r&&r.outcome==='accepted')b.hidden=true;aviso=null;return;}
    openSheet(`<h2>📲 Instalar Polimón</h2><p style="line-height:1.5;margin:10px 0 0">Así lo tendrás en la pantalla de inicio, a pantalla completa y sin conexión:</p>
      <ol style="line-height:1.6;padding-left:20px;margin:8px 0 0">${ios
        ?'<li>Abre el juego en <b>Safari</b>.</li><li>Toca el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li><li>Elige <b>«Añadir a pantalla de inicio»</b>.</li>'
        :'<li>Abre el menú del navegador (los tres puntos).</li><li>Elige <b>«Instalar aplicación»</b> o <b>«Añadir a pantalla de inicio»</b>.</li>'}</ol>`);};
})();
