'use strict';
/* =====================================================================
   MODO ONLINE: retar a un amigo con un enlace y combatir en directo.

   Cómo funciona:
   - Quien reta crea una sala con un código y comparte el enlace (?reto=CÓDIGO) o enseña el QR.
   - El retado acepta el reto, a quien reta le sale «¡Reto aceptado!» y los dos eligen equipo.
   - Los dos móviles se encuentran a través del servicio público gratuito de PeerJS
     y luego hablan directamente entre ellos (WebRTC). Si uno va con datos (4G/5G) y no
     pueden hablar directamente, los mensajes pasan por el TURN de Cloudflare (servidoresIce).
   - Los dos móviles ejecutan exactamente el mismo combate: misma semilla de azar
     y las mismas decisiones. Solo se envían las decisiones de cada jugador
     (ataque o cambio, relevo tras un KO, carpeta de Gestión).
   - El que reta es el lado 0 y el retado el lado 1; cada uno se ve abajo a sí mismo.

   Para pruebas en un mismo navegador: añadir &local=1 al enlace (usa un canal local).
   Para quitar el modo online basta con borrar este archivo, su <script> y el botón «Retar».
   ===================================================================== */

const ONLINE_V=5;
const MSG_MAX=5000; // en cada mensaje se espera al rival como mucho esto (los textos de cada lado pueden durar distinto)
const ENC_MAX=6000; // si el rival no llega a un punto de encuentro en este tiempo, se sigue sin él
const PEERJS_URL='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const SALA='polimon-reto-';
const URLP=new URLSearchParams(location.search);
const PRUEBA_LOCAL=URLP.has('local');
const RETO=(URLP.get('reto')||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12)||null;
// Versión publicada de este código (la pone la publicación en el ?v= de los scripts); en local, vacía
const VERSION_WEB=(()=>{try{return new URL(document.querySelector('script[src*="combate.js"]').src).searchParams.get('v')||'';}catch(_){return '';}})();

function codigoReto(){const a='abcdefghjkmnpqrstuvwxyz23456789';let s='';for(let i=0;i<6;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function enlaceReto(code){return location.origin+location.pathname+'?reto='+code+(PRUEBA_LOCAL?'&local=1':'');}
// Servidores de reenvío (TURN) para cuando un móvil va con datos (4G/5G): los da nuestro Worker de Cloudflare
// (servidor/turn/worker.js). Si falla o no hay URL en config.js, se usan los de PeerJS de siempre.
let ICE_CACHE=null;
async function servidoresIce(){
  const url=(typeof CONFIG!=='undefined'&&CONFIG.online&&CONFIG.online.turn)||'';
  if(!url)return null;
  // En el ordenador (pruebas) no hace falta y el Worker no atiende a estas direcciones
  if(location.protocol==='file:'||/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))return null;
  if(ICE_CACHE&&Date.now()-ICE_CACHE.t<6*3600e3)return ICE_CACHE.ice;
  try{
    const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),5000);
    const r=await fetch(url,{signal:ctl.signal,cache:'no-store'});clearTimeout(t);
    if(!r.ok)return null;
    const ice=(await r.json()).iceServers;
    if(!Array.isArray(ice)||!ice.length)return null;
    ICE_CACHE={t:Date.now(),ice};return ice;
  }catch(_){return null;}
}
async function opcionesPeer(){const ice=await servidoresIce();return ice?{debug:0,config:{iceServers:ice}}:{debug:0};}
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
  const OPC=await opcionesPeer();
  let peer=null,conn=null,cerrado=false,abierta=false;
  const nuevaSala=()=>new Promise((res,rej)=>{
    const p=new Peer(SALA+code,OPC);peer=p;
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
  const OPC=await opcionesPeer();
  const LIMITE=Date.now()+150000;
  let peer=null,cerrado=false,ok=false;
  const abrirPeer=()=>new Promise((res,rej)=>{
    const p=new Peer(OPC);peer=p;let listo=false;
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
  let nEnc=0,suyoEnc=0,esperaEnc=null;
  // Mensajes: cada uno se identifica por [punto de encuentro, nº de mensaje desde ese punto],
  // así los dos móviles hablan del mismo mensaje aunque uno haya jugado antes otras partidas.
  const NADA=[-1,0],ge=(a,b)=>a[0]>b[0]||(a[0]===b[0]&&a[1]>=b[1]),mayor=(a,b)=>ge(a,b)?a:b;
  let seg=0,kMsg=0,msgAct=NADA,suMsg=NADA,esperaMsg=null;
  let miSalto=NADA,suSalto=NADA,saltoHecho=NADA;
  const hay=()=>msgAct[0]>=0;
  const pintaSalto=()=>{const e=$('#olSk');if(!e)return;const yo=hay()&&ge(miSalto,msgAct),el=hay()&&ge(suSalto,msgAct),hecho=hay()&&ge(saltoHecho,msgAct);e.className='olsk'+((yo||el)&&!hecho?' on':'');e.textContent=hecho?'':yo?'⏩ Esperando a que tu rival toque…':el?'⏩ Tu rival quiere pasar: toca tú también':'';};
  const miraSalto=()=>{if(hay()&&ge(miSalto,msgAct)&&ge(suSalto,msgAct)&&!ge(saltoHecho,msgAct)){saltoHecho=msgAct;pintaSalto();if(skipFn)skipFn();}else pintaSalto();};
  const desincro=info=>{console.error('Polimón online: los móviles no coinciden',info);if(avisado)return;avisado=true;evento('online/desincronizado');
    const d=document.createElement('div');d.className='olwarn';d.textContent='⚠️ Los dos móviles no coinciden: el combate puede verse distinto en cada uno.';document.body.appendChild(d);setTimeout(()=>d.remove(),6000);};
  const S={
    canal,terminado:false,
    recibir(d){
      if(d.t==='d'){if(espera){const w=espera;espera=null;w(d);}else cola.push(d);}
      else if(d.t==='m'&&Array.isArray(d.p)){suMsg=mayor(suMsg,d.p);if(esperaMsg&&ge(suMsg,esperaMsg.p)){const w=esperaMsg;esperaMsg=null;w.res();}}
      else if(d.t==='salto'&&Array.isArray(d.p)){suSalto=mayor(suSalto,d.p);miraSalto();}
      else if(d.t==='e'){suyoEnc=Math.max(suyoEnc,d.i|0);if(esperaEnc&&suyoEnc>=esperaEnc.i){const w=esperaEnc;esperaEnc=null;w.res();}}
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
    // Punto de encuentro: aviso al rival de que he llegado y espero a que llegue él (máximo ENC_MAX ms)
    async encuentro(){
      const i=++nEnc;canal.send({t:'e',i});seg=i;kMsg=0;
      if(suyoEnc<i)await new Promise((res,rej)=>{const t=setTimeout(()=>{esperaEnc=null;res();},ENC_MAX);esperaEnc={i,res:()=>{clearTimeout(t);res();}};S.cancelar=()=>{clearTimeout(t);esperaEnc=null;rej(ABORTERR);};});
      S.cancelar=null;
      if(window.__enc)window.__enc.push([i,performance.timeOrigin+performance.now()]);
    },
    // Cada mensaje empieza a la vez en los dos móviles: aviso de que llego y espero al rival (como mucho MSG_MAX ms)
    async alMensaje(){
      const p=[seg,++kMsg];msgAct=p;pintaSalto();canal.send({t:'m',p});
      if(!ge(suMsg,p))await new Promise((res,rej)=>{const t=setTimeout(()=>{esperaMsg=null;res();},MSG_MAX);esperaMsg={p,res:()=>{clearTimeout(t);res();}};S.cancelar=()=>{clearTimeout(t);esperaMsg=null;rej(ABORTERR);};});
      S.cancelar=null;
      if(window.__msg)window.__msg.push([p[0],p[1],performance.timeOrigin+performance.now()]);
    },
    // Saltar texto: solo cuando los dos han tocado el mismo mensaje; si no, va a su ritmo normal
    pedirSalto(){if(!hay()||ge(miSalto,msgAct))return;miSalto=msgAct;canal.send({t:'salto',p:msgAct});SND.sfx('blip');miraSalto();},
    saltado(){return hay()&&ge(saltoHecho,msgAct);},
    cancelar:null,
    cerrar(){S.terminado=true;try{canal.cerrar();}catch(_){}},
    abandonar(){try{canal.send({t:'adios'});}catch(_){}setTimeout(()=>S.cerrar(),300);}
  };
  return S;
}
// En el combate online los dos van al mismo ritmo: velocidad «Normal» y sin saltar textos tocando
let RITMO_PREV=null;
function ritmoOnline(on){
  if(on){if(RITMO_PREV===null)RITMO_PREV=MODE;MODE='normal';}
  else if(RITMO_PREV!==null){MODE=RITMO_PREV;RITMO_PREV=null;}
  setModeLabel();const b=$('#btnSpeed');if(b){b.disabled=on;if(on)b.textContent='👥 Online';}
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
  ritmoOnline(false);
  if(ONLINE)ONLINE.cerrar();ONLINE=null;ME=0;azar=Math.random;
  if(SALAOL&&SALAOL.canal&&!SALAOL.empezado)try{SALAOL.canal.cerrar();}catch(_){}SALAOL=null;
  if(RETO)history.replaceState(null,'',location.pathname+(PRUEBA_LOCAL?'?local=1':''));
  $('#end').classList.remove('on');$('#fx').innerHTML='';$('#field').classList.remove('dizzy');document.querySelectorAll('.bub').forEach(e=>e.remove());
  modoReto(false);picked=[];renderGrid();show('title');SND.music('title');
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
  ritmoOnline(true);
  lastTeam=teams[me].slice();
  evento('online/partida');
  ponerFondo(null);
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
      let mia,suya;
      if(mandado(ME)){ // las bases del rival deciden por mí: llegan su acción y la mía
        $('#msgText').textContent='🗳️ Las bases de tu rival deciden por ti…';$('#msgSub').hidden=true;
        suya=await ONLINE.espera('act');if(B!==myB)return;mia=await ONLINE.espera('act');if(B!==myB)return;
      }else if(mandado(R)){ // decido yo por los dos
        mia=await ONLINE.decide('act',()=>getPlayerAction());if(B!==myB)return;
        suya=await ONLINE.decide('act',()=>eligeMandado(R));if(B!==myB)return;
      }else{
        mia=await ONLINE.decide('act',()=>getPlayerAction());if(B!==myB)return;
        $('#msgText').textContent='Esperando a tu rival…';$('#msgSub').hidden=true;
        suya=await ONLINE.espera('act');if(B!==myB)return;
      }
      const acts=[];acts[ME]=mia;acts[R]=suya;
      await runTurn(acts);
    }
  }catch(e){if(e!==ABORTERR)console.error(e);}
}

/* ---------- Dos jugadores: invitar, aceptar el reto y elegir equipo ----------
   1) En la portada, «2 JUGADORES»: pantalla con el QR y el enlace (no hace falta elegir equipo antes).
   2) El amigo escanea o abre el enlace y ve «¡Te han retado!» con el botón «Aceptar reto».
   3) Al aceptarlo, a los dos les sale «¡Reto aceptado!» y pasan a elegir equipo.
   4) Cada uno pulsa «¡Listo!»; cuando están los dos, quien reta manda la semilla y empieza el debate.
   ------------------------------------------------------------------------------------- */
let SALAOL=null; // {rol:'reta'|'retado',canal,ses,mio,suyo,empezado,aceptado}

const pasos=n=>`<div class="ol-pasos">${['1 · Invita','2 · Equipos','3 · ¡Debate!'].map((t,i)=>`<span class="${i+1===n?'on':i+1<n?'ok':''}">${i+1<n?'✓ ':''}${t}</span>`).join('')}</div>`;
const olSt=(t,vivo)=>{const e=$('#olSt');if(e){e.textContent=t;e.classList.toggle('vivo',!!vivo);}};

// Elegir equipo en modo 2 jugadores: la misma pantalla, con el estado del rival y «¡Listo!»
function modoReto(on){
  document.body.classList.toggle('retado',on);
  if(!on)document.body.classList.remove('listo');
  $('#btnGo').onclick=on?pulsarListo:irAlDebate;
  $('#retoBanner').hidden=!on;
  const tag=$('.sel-head .tag');if(tag){if(!tag.dataset.orig)tag.dataset.orig=tag.textContent;tag.textContent=on?'Reto entre amigos. Elige a 3 políticos y pulsa «¡Listo!».':tag.dataset.orig;}
  $('#btnMenu').textContent=on?'← Salir del reto':'← Atrás';
  if(on){TAM=3;picked=picked.slice(0,3);}
  pintarSala();
}
// La llama renderGrid: pone el botón y el aviso según el estado de la sala
function pintarSala(){
  const S=SALAOL,on=document.body.classList.contains('retado');
  const go=$('#btnGo');
  if(!on||!S){go.textContent='¡Al debate!';return;}
  document.body.classList.toggle('listo',!!S.mio);
  go.textContent=S.mio?'Cambiar':'¡Listo!';
  if(S.mio)go.disabled=false;
  $('#retoBanner').innerHTML=`👥 Tu rival: <b>${S.suyo?'✅ listo':'⏳ eligiendo…'}</b>${S.mio?' · Tú: <b>✅ listo</b>':''}`;
}
function pulsarListo(){
  const S=SALAOL;if(!S)return;
  if(S.mio){S.mio=null;try{S.canal.send({t:'nolisto'});}catch(_){}SND.sfx('blip');renderGrid();return;}
  if(picked.length!==3)return;
  S.mio=picked.slice();SND.sfx('ding');
  if(S.rol==='reta'){S.canal.send({t:'listo'});quizaEmpezar();}
  else S.canal.send({t:'equipo',equipo:S.mio});
  renderGrid();
}
function salirSala(){
  if(SALAOL&&!SALAOL.empezado){try{SALAOL.canal.send({t:'adios'});}catch(_){}const c=SALAOL.canal;setTimeout(()=>{try{c&&c.cerrar();}catch(_){}},300);}
  SALAOL=null;volverMenuOnline();
}
function salaRota(txt){
  if(!SALAOL||SALAOL.empezado)return;
  try{SALAOL.canal.cerrar();}catch(_){}SALAOL=null;
  modoReto(false);
  show('online');$('#olVolver').onclick=volverMenuOnline;
  $('#olBody').innerHTML=`<div class="ol-ico">🚪</div><h2 class="ol-tit">Reto cancelado</h2><p class="ol-txt">${esc(txt)}</p><button class="start" type="button" id="olBack"><b>Volver al menú</b></button>`;
  $('#olBack').onclick=volverMenuOnline;
}
// Mensajes de la sala (antes de empezar el combate)
function msgSala(d){
  const S=SALAOL;if(!S)return;
  if(S.empezado){if(S.ses)S.ses.recibir(d);return;}
  if(d.t==='adios'){salaRota('Tu rival ha salido del reto.');return;}
  if(S.rol==='reta'){
    if(d.t==='veo'||d.t==='hola'||((d.t==='acepto')&&d.v!==ONLINE_V)){
      if(d.v!==ONLINE_V||(d.w&&VERSION_WEB&&d.w!==VERSION_WEB)){S.canal.send({t:'version'});olSt('⚠️ Tu amigo tiene otra versión del juego. Que recargue la página y vuelva a escanear el código.');return;}
      if(d.t==='veo'){olSt('📲 Tu amigo ha abierto el reto. Esperando a que lo acepte…',true);return;}
    }
    if(d.t==='rechazo'){olSt('Tu amigo ha dicho que ahora no. Puede volver a escanear el código cuando quiera.',true);return;}
    if(d.t==='acepto'){
      if(d.v!==ONLINE_V||(d.w&&VERSION_WEB&&d.w!==VERSION_WEB)){S.canal.send({t:'version'});olSt('Tu amigo tiene otra versión del juego. Que recargue la página y vuelva a abrir el enlace.');return;}
      S.canal.send({t:'aceptado'});retoAceptado();
    }else if(d.t==='equipo'){
      if(!Array.isArray(d.equipo)||d.equipo.length!==3||!d.equipo.every(id=>POLBY[id]))return;
      S.suyo=d.equipo.slice();pintarSala();quizaEmpezar();
    }else if(d.t==='nolisto'){S.suyo=null;pintarSala();}
  }else{
    if(d.t==='aceptado')retoAceptado();
    else if(d.t==='version'){S.version=true;olSt('⚠️ Tenéis versiones distintas del juego. Recargad la página los dos y volved a probar.');const b=$('#olAcepta');if(b){b.disabled=true;b.innerHTML='<b>RECARGA LA PÁGINA</b>';}}
    else if(d.t==='listo'){S.suyo=true;pintarSala();}
    else if(d.t==='nolisto'){S.suyo=null;pintarSala();}
    else if(d.t==='empieza'){S.empezado=true;empezarOnline(d.teams,1,d.seed>>>0,S.canal,S.ses);}
  }
}
function cerradoSala(){if(!SALAOL)return;if(SALAOL.empezado)rivalFuera('Se ha perdido la conexión con tu rival.');else salaRota('Se ha perdido la conexión con tu rival.');}
// «¡Reto aceptado!» y a elegir equipo
function retoAceptado(){
  const S=SALAOL;if(!S||S.aceptado)return;S.aceptado=true;
  evento('online/reto-aceptado');
  SND.init();SND.sfx('fanfare');setTimeout(()=>SND.sfx('applause'),250);
  show('online');$('#olVolver').onclick=salirSala;
  $('#olBody').innerHTML=`${pasos(2)}<div class="ol-sello">¡RETO<br>ACEPTADO!</div><p class="ol-txt">${S.rol==='reta'?'Tu amigo ha aceptado.':'Ya estás dentro.'} Ahora, a elegir equipo.</p>`;
  setTimeout(()=>{if(SALAOL!==S)return;picked=[];modoReto(true);show('select');renderGrid();SND.music('title');},1900);
}
function quizaEmpezar(){
  const S=SALAOL;if(!S||S.rol!=='reta'||S.empezado||!S.mio||!S.suyo)return;
  S.empezado=true;
  const seed=(Math.random()*4294967296)>>>0,teams=[S.mio,S.suyo];
  S.canal.send({t:'empieza',seed,teams});
  empezarOnline(teams,0,seed,S.canal,S.ses);
}

/* ---------- Quien reta ---------- */
async function crearReto(){
  if(SALAOL)return;
  let code=codigoReto();let canal=null;
  const S={rol:'reta',canal:null,ses:null,mio:null,suyo:null,empezado:false};SALAOL=S;
  const link=()=>enlaceReto(code);
  show('online');
  $('#olVolver').onclick=()=>{if(SALAOL===S){if(canal)canal.cerrar();SALAOL=null;}show('title');};
  $('#olBody').innerHTML=`${pasos(1)}
    <h2 class="ol-tit">Reta a un amigo</h2>
    <p class="ol-txt">¿Está a tu lado? Que escanee el código con la cámara. Si no, mándale el enlace.</p>
    <div class="olqr" id="olQr"><span>Preparando la sala…</span></div>
    <div class="olink" id="olLink">Preparando la sala…</div>
    <div class="olbtns"><button class="btn" type="button" id="olShare" disabled>📤 Compartir enlace</button><button class="btn ghost" type="button" id="olCopy" disabled>📋 Copiar</button></div>
    <p class="olst" id="olSt">Preparando la sala…</p>
    <p class="olnote">Deja esta pantalla abierta hasta que tu amigo entre: si el móvil la manda a segundo plano, no te encuentra.</p>`;
  const ev={
    msg:d=>{if(SALAOL===S)msgSala(d);},
    cerrado(){if(SALAOL!==S)return;if(S.aceptado)cerradoSala();else olSt('Esperando a que tu amigo acepte el reto…',true);},
    sala(activa){if(SALAOL===S&&!S.aceptado&&canal)olSt(activa?'Esperando a que tu amigo acepte el reto…':'🔄 Reactivando la sala…',activa);}
  };
  for(let intento=0;intento<3&&!canal;intento++){
    try{canal=await canalAnfitrion(code,ev);}catch(e){if(e&&e.type==='unavailable-id'){code=codigoReto();continue;}break;}
  }
  if(SALAOL!==S){if(canal)canal.cerrar();return;}
  if(!canal){olSt('No se ha podido crear la sala. Comprueba tu conexión e inténtalo de nuevo.');$('#olLink').textContent='—';$('#olQr').innerHTML='<span>—</span>';SALAOL=null;return;}
  S.canal=canal;S.ses=sesionOnline(canal);
  evento('online/reto-creado');
  $('#olLink').textContent=link();
  try{$('#olQr').innerHTML=QR.svg(link());$('#olQr').classList.add('ok');}catch(e){console.error(e);$('#olQr').remove();}
  $('#olShare').disabled=false;$('#olCopy').disabled=false;
  olSt('Esperando a que tu amigo acepte el reto…',true);
  const txt=`¡Te reto a un debate en Polimón! Acepta el reto y elige a tus 3 políticos:`;
  $('#olShare').onclick=async()=>{try{if(navigator.share){await navigator.share({title:'Polimón',text:txt,url:link()});return;}}catch(_){return;}copiar();};
  const copiar=async()=>{try{await navigator.clipboard.writeText(link());$('#olCopy').textContent='✔ Copiado';}catch(_){const r=document.createRange();r.selectNodeContents($('#olLink'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('#olCopy').textContent='Cópialo';}};
  $('#olCopy').onclick=copiar;
}

/* ---------- Quien recibe el reto ---------- */
// Al abrir el enlace ya se conecta (así quien reta ve que su amigo ha entrado y aceptar es instantáneo)
function pantallaReto(){
  show('online');
  const S={rol:'retado',canal:null,ses:null,mio:null,suyo:null,empezado:false,quiere:false};SALAOL=S;
  $('#olVolver').onclick=()=>{if(SALAOL===S&&S.canal){try{S.canal.send({t:'rechazo'});}catch(_){}const c=S.canal;setTimeout(()=>{try{c.cerrar();}catch(_){}},300);}SALAOL=null;volverMenuOnline();};
  $('#olBody').innerHTML=`${pasos(1).replace('1 · Invita','1 · Acepta')}
    <div class="ol-ico">🥊</div>
    <h2 class="ol-tit">¡Te han retado!</h2>
    <p class="ol-txt">Un amigo te reta a un debate en Polimón. Si aceptas, elegiréis equipo los dos y empieza el combate.</p>
    <button class="start" type="button" id="olAcepta"><b>¡ACEPTAR RETO!</b></button>
    <button class="btn ghost ancho" type="button" id="olNo">Ahora no</button>
    <p class="olst" id="olSt"></p>`;
  $('#olNo').onclick=()=>$('#olVolver').onclick();
  $('#olAcepta').onclick=()=>{SND.init();SND.sfx('start');aceptarReto();};
  conectarRetado(S);
}
async function conectarRetado(S){
  olSt('Conectando con tu amigo…',true);
  const b=()=>$('#olAcepta');
  const ev={
    msg:d=>{if(SALAOL===S)msgSala(d);},
    cerrado(){if(SALAOL!==S)return;if(S.aceptado)cerradoSala();else{S.canal=null;olSt('Se ha cortado la conexión antes de empezar. Pide a tu amigo que cree otro reto.');}},
    reintento(n){if(SALAOL===S)olSt(`Buscando a tu amigo… Que no cierre la pantalla del reto. (intento ${n+1})`,true);}
  };
  let canal;
  try{canal=await canalInvitado(RETO,ev);}
  catch(e){
    if(SALAOL!==S)return;
    const m=e&&e.message;
    olSt((m==='noexiste'?'No encuentro a tu amigo: puede que haya cerrado la pantalla del reto o la tenga en segundo plano. Pídele que la abra o que cree otro reto.':m==='carga'?'No se ha podido cargar la conexión. Comprueba tu internet.':'No se ha podido conectar con tu amigo. Probad otra vez o con otra red (por ejemplo, datos móviles).')+` (código: ${m||'desconocido'})`);
    S.fallo=true;if(b()){b().disabled=false;b().innerHTML='<b>REINTENTAR</b>';}
    return;
  }
  if(SALAOL!==S){canal.cerrar();return;}
  S.canal=canal;S.ses=sesionOnline(canal);S.fallo=false;
  canal.send({t:'veo',v:ONLINE_V,w:VERSION_WEB}); // aviso a quien reta de que he abierto el reto
  if(S.version)return;
  if(S.quiere)enviarAcepto(S);else olSt('✅ Conectado con tu amigo. Acepta cuando quieras.');
}
function enviarAcepto(S){
  olSt('¡Aceptado! Avisando a tu amigo…',true);
  S.canal.send({t:'acepto',v:ONLINE_V,w:VERSION_WEB});
}
function aceptarReto(){
  const S=SALAOL;if(!RETO||!S||S.rol!=='retado'||S.aceptado||S.version)return;
  if(S.fallo){const b=$('#olAcepta');if(b){b.innerHTML='<b>¡ACEPTAR RETO!</b>';}S.quiere=true;conectarRetado(S);return;}
  S.quiere=true;const b=$('#olAcepta');if(b){b.disabled=true;b.innerHTML='<b>Aceptando…</b>';}
  if(S.canal)enviarAcepto(S);
}

/* ---------- Arranque ---------- */
const irAlDebate=$('#btnGo').onclick;
$('#btnRetoTitle').onclick=()=>{SND.init();SND.sfx('start');crearReto();};
if(RETO){
  pantallaReto();
  evento('online/enlace-abierto');
}
