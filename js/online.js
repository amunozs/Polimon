'use strict';
/* =====================================================================
   MODO ONLINE: retar a un amigo con un enlace y combatir en directo.

   Cómo funciona:
   - Quien reta crea una sala con un código y comparte el enlace (?reto=CÓDIGO) o enseña el QR.
   - El retado acepta el reto, a quien reta le sale «¡Reto aceptado!» y los dos eligen equipo.
   - Los dos móviles se encuentran a través del servicio público gratuito de PeerJS
     y luego hablan directamente entre ellos (WebRTC). No hay servidor propio.
   - Los dos móviles ejecutan exactamente el mismo combate: misma semilla de azar
     y las mismas decisiones. Solo se envían las decisiones de cada jugador
     (ataque o cambio, relevo tras un KO, carpeta de Gestión).
   - El que reta es el lado 0 y el retado el lado 1; cada uno se ve abajo a sí mismo.

   Para pruebas en un mismo navegador: añadir &local=1 al enlace (usa un canal local).
   Para quitar el modo online basta con borrar este archivo, su <script> y el botón «Retar».
   ===================================================================== */

const ONLINE_V=1;
const PEERJS_URL='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const SALA='polimon-reto-';
const URLP=new URLSearchParams(location.search);
const PRUEBA_LOCAL=URLP.has('local');
const RETO=(URLP.get('reto')||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12)||null;
// Versión publicada de este código (la pone la publicación en el ?v= de los scripts); en local, vacía
const VERSION_WEB=(()=>{try{return new URL(document.querySelector('script[src*="combate.js"]').src).searchParams.get('v')||'';}catch(_){return '';}})();

function codigoReto(){const a='abcdefghjkmnpqrstuvwxyz23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function enlaceReto(code){return location.origin+location.pathname+'?reto='+code+(PRUEBA_LOCAL?'&local=1':'');}
function cargarPeerJS(){
  if(window.Peer)return Promise.resolve();
  return new Promise((res,rej)=>{const s=document.createElement('script');s.src=PEERJS_URL;s.onload=()=>res();s.onerror=()=>rej(new Error('carga'));document.head.appendChild(s);});
}

/* ---------- Canal entre los dos móviles ---------- */
// ev: {msg(d), cerrado()}. Devuelve {send(d), cerrar()}.
async function canalAnfitrion(code,ev){
  if(PRUEBA_LOCAL){
    const bc=new BroadcastChannel(SALA+code);bc.onmessage=e=>{if(e.data.para==='host')ev.msg(e.data.d);};
    return {send:d=>bc.postMessage({para:'guest',d}),cerrar:()=>bc.close(),reactivar:()=>{}};
  }
  await cargarPeerJS();
  let peer=null,conn=null,cerrado=false,abierta=false;
  const nuevaSala=()=>new Promise((res,rej)=>{
    const p=new Peer(SALA+code,{debug:0});peer=p;
    p.on('open',()=>{abierta=true;ev.sala&&ev.sala(true);res();});
    p.on('connection',k=>{
      if(conn&&conn.open){k.on('open',()=>k.close());return;}
      conn=k;k.on('data',d=>ev.msg(d));k.on('close',()=>{if(!cerrado)ev.cerrado();});k.on('error',()=>{if(!cerrado)ev.cerrado();});
    });
    p.on('disconnected',()=>{ev.sala&&ev.sala(false);if(!cerrado)setTimeout(c.reactivar,1500);});
    p.on('error',e=>{if(e&&e.type==='peer-unavailable')return;rej(e);if(abierta&&!cerrado&&!conn)setTimeout(c.reactivar,3000);});
  });
  const c={
    send:d=>{if(conn&&conn.open)conn.send(d);},
    cerrar:()=>{cerrado=true;document.removeEventListener('visibilitychange',alVolver);try{peer.destroy();}catch(_){}},
    // Si el móvil se fue a WhatsApp y la página se durmió, la sala se vuelve a abrir con el mismo código
    reactivar:()=>{
      if(cerrado||(conn&&conn.open))return;
      if(peer&&!peer.destroyed&&!peer.disconnected)return;
      ev.sala&&ev.sala(false);
      if(peer&&!peer.destroyed&&peer.disconnected){try{peer.reconnect();return;}catch(_){}}
      try{if(peer)peer.destroy();}catch(_){}
      nuevaSala().catch(()=>{});
    }
  };
  const alVolver=()=>{if(document.visibilityState==='visible')c.reactivar();};
  document.addEventListener('visibilitychange',alVolver);
  addEventListener('online',()=>c.reactivar());
  await nuevaSala();
  return c;
}
// El retado reintenta durante un rato: el que reta puede tener la página dormida (por ejemplo, en WhatsApp)
async function canalInvitado(code,ev){
  if(PRUEBA_LOCAL){
    const bc=new BroadcastChannel(SALA+code);bc.onmessage=e=>{if(e.data.para==='guest')ev.msg(e.data.d);};
    return {send:d=>bc.postMessage({para:'host',d}),cerrar:()=>bc.close()};
  }
  await cargarPeerJS();
  const LIMITE=Date.now()+150000;
  let peer=null,cerrado=false,ok=false;
  const abrirPeer=()=>new Promise((res,rej)=>{
    const p=new Peer({debug:0});peer=p;let listo=false;
    p.on('open',()=>{listo=true;res(p);});
    p.on('error',e=>{if(!listo){try{p.destroy();}catch(_){}rej(new Error('red'));}else if(e&&e.type==='peer-unavailable'&&p.__fallo)p.__fallo('noexiste');});
    setTimeout(()=>{if(!listo){try{p.destroy();}catch(_){}rej(new Error('red'));}},15000);
  });
  const intentar=()=>new Promise(res=>{
    const k=peer.connect(SALA+code,{reliable:true});let fin=false;
    const acaba=v=>{if(fin)return;fin=true;peer.__fallo=null;clearTimeout(t);if(!v){try{k.close();}catch(_){}}res(v);};
    peer.__fallo=()=>acaba(null);
    const t=setTimeout(()=>acaba(null),12000);
    k.on('open',()=>acaba(k));
  });
  let intento=0;
  while(Date.now()<LIMITE&&!cerrado){
    if(!peer||peer.destroyed||peer.disconnected){try{if(peer)peer.destroy();}catch(_){}try{await abrirPeer();}catch(e){if(Date.now()+3000>LIMITE)throw e;await sleepReal(3000);continue;}}
    const k=await intentar();
    if(k){
      ok=true;
      k.on('data',d=>ev.msg(d));
      k.on('close',()=>{if(!cerrado)ev.cerrado();});k.on('error',()=>{if(!cerrado)ev.cerrado();});
      return {send:d=>{if(k.open)k.send(d);},cerrar:()=>{cerrado=true;try{peer.destroy();}catch(_){}}};
    }
    intento++;ev.reintento&&ev.reintento(intento);
    await sleepReal(3000);
  }
  try{peer.destroy();}catch(_){}
  throw new Error('noexiste');
}
const sleepReal=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- Sesión de combate: decisiones de cada lado ---------- */
// Huella del estado del combate, para detectar si los dos móviles dejan de coincidir
function huella(){
  if(!B)return 0;
  const t=JSON.stringify([B.act,B.field.w,B.teams.map(x=>x.map(m=>[m.hp,m.status,m.stages,m.moves.map(v=>v.pp)]))]);
  let h=5381;for(let i=0;i<t.length;i++)h=(h*33^t.charCodeAt(i))>>>0;return h;
}
function sesionOnline(canal){
  const cola=[];let espera=null;const cnt=[0,0];let avisado=false;
  const desincro=info=>{console.error('Polimón online: los móviles no coinciden',info);if(avisado)return;avisado=true;evento('online/desincronizado');
    const d=document.createElement('div');d.className='olwarn';d.textContent='⚠️ Los dos móviles no coinciden: el combate puede verse distinto en cada uno.';document.body.appendChild(d);setTimeout(()=>d.remove(),6000);};
  const S={
    canal,terminado:false,
    recibir(d){
      if(d.t==='d'){if(espera){const w=espera;espera=null;w(d);}else cola.push(d);}
      else if(d.t==='adios')rivalFuera('Tu rival ha abandonado el debate.');
    },
    // decisión de este móvil: se toma aquí y se envía al rival
    async decide(k,fn){
      const i=++cnt[ME],h=huella();const v=await fn();
      canal.send({t:'d',k,i,v,h});return v;
    },
    // decisión del rival: se espera a que llegue
    async espera(k){
      const i=++cnt[1-ME],h=huella();
      let d=cola.shift();
      if(!d){
        $('#controls').className='controls';$('#controls').innerHTML='<p class="wait">⏳ Esperando a que tu rival elija…</p>';
        d=await new Promise((res,rej)=>{espera=res;S.cancelar=()=>{espera=null;rej(ABORTERR);};});
        S.cancelar=null;waitControls();
      }
      if(d.k!==k||d.i!==i)desincro({esperaba:[k,i],llega:[d.k,d.i]});
      else if(d.h!==h)desincro({paso:[k,i],aqui:h,alli:d.h});
      return d.v;
    },
    cancelar:null,
    cerrar(){S.terminado=true;try{canal.cerrar();}catch(_){}},
    abandonar(){try{canal.send({t:'adios'});}catch(_){}setTimeout(()=>S.cerrar(),300);}
  };
  return S;
}
function pararCombate(){ABORT=true;if(skipFn)skipFn();if(B)B.over=true;if(ONLINE&&ONLINE.cancelar)ONLINE.cancelar();}
function rivalFuera(txt){
  if(!ONLINE||ONLINE.terminado)return;
  if(B&&B.over&&$('#end').classList.contains('on'))return;
  pararCombate();ONLINE.cerrar();
  evento('online/rival-fuera');
  openSheet(`<h2>Fin del debate</h2><p style="margin:10px 0 14px">${esc(txt)}</p><button class="btn" type="button" id="olBack">Volver al menú</button>`);
  alCerrarHoja=volverMenuOnline;
  $('#olBack').onclick=()=>closeSheet();
}
function volverMenuOnline(){
  if(ONLINE)ONLINE.cerrar();ONLINE=null;ME=0;azar=Math.random;
  if(SALAOL&&SALAOL.canal&&!SALAOL.empezado)try{SALAOL.canal.cerrar();}catch(_){}SALAOL=null;
  if(RETO)history.replaceState(null,'',location.pathname+(PRUEBA_LOCAL?'?local=1':''));
  $('#end').classList.remove('on');$('#fx').innerHTML='';$('#field').classList.remove('dizzy');document.querySelectorAll('.bub').forEach(e=>e.remove());
  modoReto(false);show('select');renderGrid();SND.music('title');
}
// Al terminar: el botón de revancha pasa a ser «Volver al menú»
function finOnline(won){
  evento(won?'online/victoria':'online/derrota');
  ONLINE.terminado=true;
  const a=$('#eAgain');a.textContent='Volver al menú';a.onclick=volverMenuOnline;
  const n=$('#eNew');if(n)n.hidden=true;
}

/* ---------- Combate online ---------- */
async function empezarOnline(teams,me,seed,canal,ses){
  ABORT=false;if(skipFn)skipFn();
  ME=me;azar=semilla(seed);ONLINE=ses;orientar();
  lastTeam=teams[me].slice();
  evento('online/partida');
  B={teams:[teams[0].map(id=>makeMon(id,0)),teams[1].map(id=>makeMon(id,1))],act:[0,0],lastMove:null,over:false,acted:new Set(),resolve:null,rivSeen:new Set(),lastKO:null,
     field:{w:null,turns:0},sides:[{obras:0,caganer:false,publico:0,rescate:false},{obras:0,caganer:false,publico:0,rescate:false}],animating:false};
  closeSheet();$('#end').classList.remove('on');$('#fx').innerHTML='';$('#field').classList.remove('dizzy');document.querySelectorAll('.bub').forEach(e=>e.remove());
  show('battle');SND.init();SND.music('battle');waitControls();setSprite(0);setSprite(1);renderPlates();
  const R=1-ME;
  try{
    await say('¡Empieza el debate online!',`Tu rival trae a ${B.teams[R].map(m=>m.name).join(', ')}.`);
    SND.cry(active(R).p.id);if(active(R).p.legend)await legendIntro(R);await say(`El rival saca a ${active(R).name}.`,null,{bub:{s:R,m:active(R),line:active(R).p.entry}});
    SND.cry(active(ME).p.id);if(active(ME).p.legend)await legendIntro(ME);updateMusic();await say(`¡Adelante, ${active(ME).name}!`,null,{bub:{s:ME,m:active(ME),line:active(ME).p.entry}});
    await onEntry(1);await onEntry(0);await checkRivalry();
    const myB=B;
    while(B===myB&&!B.over){
      const mia=await ONLINE.decide('act',()=>getPlayerAction());if(B!==myB)return;
      $('#msgText').textContent='Esperando a tu rival…';$('#msgSub').hidden=true;
      const suya=await ONLINE.espera('act');if(B!==myB)return;
      const acts=[];acts[ME]=mia;acts[R]=suya;
      await runTurn(acts);
    }
  }catch(e){if(e!==ABORTERR)console.error(e);}
}

/* ---------- Sala de espera: aceptar el reto y elegir equipo ----------
   1) Quien reta pulsa «Retar» (sin elegir equipo) y enseña el QR o manda el enlace.
   2) El amigo abre el enlace y ve la pantalla «¡Te han retado!» con el botón «Aceptar reto».
   3) Al aceptarlo, a quien reta le sale «¡Reto aceptado!» y los dos pasan a elegir equipo.
   4) Cada uno pulsa «¡Listo!»; cuando están los dos, quien reta manda la semilla y empieza el debate.
   ------------------------------------------------------------------------------------- */
let SALAOL=null; // {rol:'reta'|'retado',canal,ses,mio,suyo,empezado}

function modoReto(on){
  document.body.classList.toggle('retado',on);
  $('#btnGo').textContent=on?'¡Listo!':'¡Al debate!';
  $('#btnGo').onclick=on?enviarEquipo:irAlDebate;
  const t=$('#retoBanner');if(t)t.hidden=!on;
}
function bannerSala(){
  const t=$('#retoBanner');if(!t||!SALAOL)return;
  t.innerHTML=`🥊 ¡Reto aceptado! Elige a tus 3 políticos y pulsa «¡Listo!».${SALAOL.suyo?'<br>✅ Tu rival ya está listo.':''} <button class="btn" type="button" id="olSalir" style="margin-left:6px;padding:4px 10px;font-size:12px;background:var(--ink);color:#fff;box-shadow:none">Salir</button>`;
  $('#olSalir').onclick=salirSala;
}
function salirSala(){
  if(SALAOL&&!SALAOL.empezado){try{SALAOL.canal.send({t:'adios'});}catch(_){}const c=SALAOL.canal;setTimeout(()=>{try{c.cerrar();}catch(_){}},300);}
  SALAOL=null;volverMenuOnline();
}
function salaRota(txt){
  if(!SALAOL||SALAOL.empezado)return;
  try{SALAOL.canal.cerrar();}catch(_){}SALAOL=null;
  openSheet(`<h2>Reto cancelado</h2><p style="margin:10px 0 14px">${esc(txt)}</p><button class="btn" type="button" id="olBack">Volver al menú</button>`);
  alCerrarHoja=volverMenuOnline;$('#olBack').onclick=()=>closeSheet();
}
// Mensajes de la sala (antes de empezar el combate)
function msgSala(d){
  const S=SALAOL;if(!S)return;
  if(S.empezado){if(S.ses)S.ses.recibir(d);return;}
  if(d.t==='adios'){salaRota('Tu rival ha salido del reto.');return;}
  if(S.rol==='reta'){
    if(d.t==='acepto'){
      if(d.v!==ONLINE_V||(d.w&&VERSION_WEB&&d.w!==VERSION_WEB)){S.canal.send({t:'version'});const e=$('#olSt');if(e)e.textContent='Tu amigo tiene otra versión del juego. Que recargue la página y vuelva a abrir el enlace.';return;}
      S.canal.send({t:'aceptado'});retoAceptado();
    }else if(d.t==='equipo'){
      if(!Array.isArray(d.equipo)||d.equipo.length!==3||!d.equipo.every(id=>POLBY[id]))return;
      S.suyo=d.equipo.slice();bannerSala();esperaRival();quizaEmpezar();
    }else if(d.t==='nolisto'){S.suyo=null;bannerSala();esperaRival();}
  }else{
    if(d.t==='aceptado')retoAceptado();
    else if(d.t==='version'){const e=$('#olSt');if(e)e.textContent='Tenéis versiones distintas del juego. Recargad la página los dos y volved a probar.';}
    else if(d.t==='listo'){S.suyo=true;bannerSala();esperaRival();}
    else if(d.t==='nolisto'){S.suyo=null;bannerSala();esperaRival();}
    else if(d.t==='empieza'){S.empezado=true;alCerrarHoja=null;empezarOnline(d.teams,1,d.seed>>>0,S.canal,S.ses);}
  }
}
function cerradoSala(){if(!SALAOL)return;if(SALAOL.empezado)rivalFuera('Se ha perdido la conexión con tu rival.');else salaRota('Se ha perdido la conexión con tu rival.');}
// «¡Reto aceptado!» y a elegir equipo
function retoAceptado(){
  const S=SALAOL;if(!S||S.aceptado)return;S.aceptado=true;
  evento('online/reto-aceptado');
  SND.init();SND.sfx('fanfare');setTimeout(()=>SND.sfx('applause'),250);
  alCerrarHoja=null;
  openSheet(`<div class="olok"><div class="olokico">🤝</div><h2>¡Reto aceptado!</h2><p>${S.rol==='reta'?'Tu amigo ha aceptado el reto.':'Ya estás dentro.'} Ahora, a elegir equipo.</p></div>`);
  $('#sheetX').hidden=true;
  setTimeout(()=>{if(SALAOL!==S)return;closeSheet();picked=[];modoReto(true);bannerSala();show('select');renderGrid();SND.music('title');},1800);
}
// Pulsar «¡Listo!» con 3 políticos
function enviarEquipo(){
  const S=SALAOL;if(!S||picked.length!==3)return;
  S.mio=picked.slice();
  if(S.rol==='reta'){quizaEmpezar();if(!S.empezado)esperaRival();}
  else{S.canal.send({t:'equipo',equipo:S.mio});esperaRival();}
  if(S.rol==='reta'&&!S.empezado)S.canal.send({t:'listo'});
}
function esperaRival(){
  const S=SALAOL;if(!S||S.empezado||!S.mio)return;
  openSheet(`<h2>⏳ Esperando a tu rival</h2><p style="margin:10px 0 6px">${S.suyo?'Tu rival ya está listo. Empezando…':'Tu rival todavía está eligiendo a sus 3 políticos.'}</p>
    <div style="display:flex;gap:8px;margin:10px 0 4px">${S.mio.map(id=>avs(POLBY[id])).join('')}</div>
    <p class="olnote">Si cierras esta ventana, puedes cambiar tu equipo.</p>`);
  alCerrarHoja=()=>{if(SALAOL===S&&!S.empezado&&S.mio){S.mio=null;try{S.canal.send({t:'nolisto'});}catch(_){}}};
}
function quizaEmpezar(){
  const S=SALAOL;if(!S||S.rol!=='reta'||S.empezado||!S.mio||!S.suyo)return;
  S.empezado=true;alCerrarHoja=null;
  const seed=(Math.random()*4294967296)>>>0,teams=[S.mio,S.suyo];
  S.canal.send({t:'empieza',seed,teams});
  empezarOnline(teams,0,seed,S.canal,S.ses);
}

/* ---------- Quien reta ---------- */
async function crearReto(){
  let code=codigoReto();let canal=null;
  const S={rol:'reta',canal:null,ses:null,mio:null,suyo:null,empezado:false};SALAOL=S;
  const link=()=>enlaceReto(code);
  openSheet(`<h2>👥 Retar a un amigo</h2>
    <p style="margin:8px 0 10px">¿Está a tu lado? Que escanee este código con la cámara del móvil. Si no, mándale el enlace. Cuando acepte el reto, elegís equipo los dos.</p>
    <div class="olqr" id="olQr"><span>Preparando la sala…</span></div>
    <div class="olink" id="olLink">Preparando la sala…</div>
    <div class="olbtns"><button class="btn" type="button" id="olShare" disabled>📤 Compartir enlace</button><button class="btn ghost" type="button" id="olCopy" disabled>📋 Copiar</button></div>
    <p class="olst" id="olSt">Preparando la sala…</p>
    <p class="olnote"><b>Importante:</b> después de mandar el enlace, vuelve a esta pantalla y déjala abierta hasta que tu amigo entre. Si el móvil la tiene en segundo plano, tu amigo no te encuentra.</p>`);
  alCerrarHoja=()=>{if(SALAOL===S&&!S.aceptado){if(canal)canal.cerrar();SALAOL=null;}};
  const st=t=>{const e=$('#olSt');if(e)e.textContent=t;};
  const ev={
    msg:d=>{if(SALAOL===S)msgSala(d);},
    cerrado(){if(SALAOL!==S)return;if(S.aceptado)cerradoSala();else st('⏳ Esperando a que tu amigo abra el enlace…');},
    sala(activa){if(SALAOL===S&&!S.aceptado&&canal)st(activa?'⏳ Esperando a que tu amigo abra el enlace…':'🔄 Reactivando la sala…');}
  };
  for(let intento=0;intento<3&&!canal;intento++){
    try{canal=await canalAnfitrion(code,ev);}catch(e){if(e&&e.type==='unavailable-id'){code=codigoReto();continue;}break;}
  }
  if(SALAOL!==S||!$('#sheet').classList.contains('on')){if(canal)canal.cerrar();if(SALAOL===S)SALAOL=null;return;}
  if(!canal){st('No se ha podido crear la sala. Comprueba tu conexión e inténtalo de nuevo.');$('#olLink').textContent='—';$('#olQr').innerHTML='<span>—</span>';SALAOL=null;return;}
  S.canal=canal;S.ses=sesionOnline(canal);
  evento('online/reto-creado');
  $('#olLink').textContent=link();
  try{$('#olQr').innerHTML=QR.svg(link());$('#olQr').classList.add('ok');}catch(e){console.error(e);$('#olQr').remove();}
  $('#olShare').disabled=false;$('#olCopy').disabled=false;
  st('⏳ Esperando a que tu amigo abra el enlace…');
  const txt=`¡Te reto a un debate en Polimón! Acepta el reto y elige a tus 3 políticos:`;
  $('#olShare').onclick=async()=>{try{if(navigator.share){await navigator.share({title:'Polimón',text:txt,url:link()});return;}}catch(_){return;}copiar();};
  const copiar=async()=>{try{await navigator.clipboard.writeText(link());$('#olCopy').textContent='✔ Copiado';}catch(_){const r=document.createRange();r.selectNodeContents($('#olLink'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('#olCopy').textContent='Cópialo';}};
  $('#olCopy').onclick=copiar;
}

/* ---------- Quien recibe el reto ---------- */
function pantallaReto(){
  openSheet(`<div class="olok"><div class="olokico">🥊</div><h2>¡Te han retado!</h2><p>Un amigo te reta a un debate en Polimón. Si aceptas, elegiréis equipo los dos y empieza el combate.</p>
    <button class="btn big" type="button" id="olAcepta">¡Aceptar reto!</button>
    <button class="btn ghost" type="button" id="olNo" style="margin-top:8px">Ahora no</button>
    <p class="olst" id="olSt"></p></div>`);
  alCerrarHoja=()=>{if(!SALAOL||!SALAOL.aceptado){if(SALAOL&&SALAOL.canal)try{SALAOL.canal.cerrar();}catch(_){}SALAOL=null;volverMenuOnline();}};
  $('#olNo').onclick=()=>closeSheet();
  $('#olAcepta').onclick=()=>{SND.init();SND.sfx('blip');aceptarReto();};
}
async function aceptarReto(){
  if(!RETO||SALAOL)return;
  const S={rol:'retado',canal:null,ses:null,mio:null,suyo:null,empezado:false};SALAOL=S;
  const b=$('#olAcepta');if(b){b.disabled=true;b.textContent='Conectando…';}
  const st=t=>{const e=$('#olSt');if(e)e.textContent=t;};
  st('Conectando con tu amigo…');
  const ev={
    msg:d=>{if(SALAOL===S)msgSala(d);},
    cerrado(){if(SALAOL!==S)return;if(S.aceptado)cerradoSala();else st('Se ha cortado la conexión antes de empezar. Pide a tu amigo que cree otro reto.');},
    reintento(n){if(SALAOL===S)st(`⏳ Buscando a tu amigo… Si se ha ido a WhatsApp, dile que vuelva a la pantalla del juego. (intento ${n+1})`);}
  };
  let canal;
  try{canal=await canalInvitado(RETO,ev);}
  catch(e){
    if(SALAOL!==S)return;SALAOL=null;
    const m=e&&e.message;
    st((m==='noexiste'?'No encuentro a tu amigo: puede que haya cerrado la página o la tenga en segundo plano. Pídele que vuelva al juego o que cree otro reto.':m==='carga'?'No se ha podido cargar la conexión. Comprueba tu internet.':'No se ha podido conectar con tu amigo. Probad otra vez o con otra red (por ejemplo, datos móviles).')+` (código: ${m||'desconocido'})`);
    if(b){b.disabled=false;b.textContent='Reintentar';}
    return;
  }
  if(SALAOL!==S){canal.cerrar();return;}
  S.canal=canal;S.ses=sesionOnline(canal);
  st('¡Conectado! Avisando a tu amigo…');
  canal.send({t:'acepto',v:ONLINE_V,w:VERSION_WEB});
}

/* ---------- Arranque ---------- */
const irAlDebate=$('#btnGo').onclick;
$('#btnReto').onclick=()=>{SND.init();crearReto();};
$('#btnRetoTitle').onclick=()=>{SND.init();SND.sfx('start');crearReto();};
if(RETO){
  show('title');pantallaReto();
  evento('online/enlace-abierto');
}
