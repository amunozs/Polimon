'use strict';
/* =====================================================================
   TUTORIAL: el primer debate. Perro Sanxe contra Pablo Ex-Coletas, guiado paso a paso:
   qué es cada cosa en pantalla, qué botón tocar, y por qué un ataque pega más que otro (tipos).
   El rival va flojito para que nadie pierda. Al ganar se eligen 2 de los 3 iniciales
   y empieza el juego de verdad (siempre 3 contra 3).
   ===================================================================== */

const TUTO_RIVAL='iglesias';

function quitarFoco(){document.querySelectorAll('.tuto-foco').forEach(e=>e.classList.remove('tuto-foco'));quitarCirculos();}
// Círculo rojo, como hecho a mano, alrededor de lo que se está explicando (el icono del tipo, el ×2…)
function quitarCirculos(){document.querySelectorAll('.tuto-circ').forEach(e=>e.remove());}
function circulos(sels){
  quitarCirculos();if(!sels)return;
  (Array.isArray(sels)?sels:[sels]).forEach((sel,i)=>{
    const els=typeof sel==='string'?[...document.querySelectorAll(sel)]:[sel];
    els.forEach(el=>{
      // Se mete dentro del elemento que lo contiene (la ficha o el botón): así va pegado a él aunque se mueva
      const host=el&&el.offsetParent;if(!host)return;
      const w=el.offsetWidth,h=el.offsetHeight,ancho=w>h*2.5,px=ancho?7:Math.max(9,w*.2),py=ancho?7:Math.max(8,h*.3);
      const c=document.createElement('div');c.className='tuto-circ'+(ancho?' ancho':'');
      c.style.cssText=`left:${el.offsetLeft-px}px;top:${el.offsetTop-py}px;width:${w+px*2}px;height:${h+py*2}px;animation-delay:${i*.25}s,${.5+i*.25}s`;
      host.appendChild(c);});
  });
}
function focoEn(sel){quitarFoco();const el=typeof sel==='string'?$(sel):sel;if(el)el.classList.add('tuto-foco');}

// Abajo, mientras el tutor habla: aviso de tocar el texto y botón para saltarse el tutorial
function controlesTutor(){
  $('#controls').className='controls';
  $('#controls').innerHTML='<p class="wait">Toca el cuadro de texto para seguir.</p><button class="btn ghost tuto-skip" type="button" id="tutoSkip">Saltar tutorial</button>';
  // Saltar el tutorial: la parada 1 queda pendiente como un debate normal (1 contra 1)
  $('#tutoSkip').onclick=()=>{ABORT=true;if(skipFn)skipFn();quitarFoco();if(B)B.over=true;PROG.tuto=true;guardarProgreso();evento('tutorial-saltado');setTimeout(()=>{ABORT=false;abrirGira();},60);};
}
// Mensaje del tutor: usa el cuadro de texto y espera siempre a que lo toques (aunque el ritmo esté en automático)
// circ: lo que se rodea con un círculo rojo; conBotones: deja ver los ataques (sin poder tocarlos) para señalarlos
async function tutor(txt,sub,sel,circ,conBotones){
  if(conBotones){showMoves();$('#controls').querySelectorAll('button').forEach(b=>b.disabled=true);}else controlesTutor();
  focoEn(sel);requestAnimationFrame(()=>circulos(circ));
  const prev=MODE;MODE='tap';
  try{await say(txt,sub);}finally{MODE=prev;quitarFoco();}
}
// Turno guiado: pinta los ataques, deja tocar solo los permitidos y resalta el recomendado
function accionTutor(permitidos,recomendado,txt,sub,circ){
  return new Promise(res=>{
    B.resolve=a=>{quitarFoco();res(a);};showMoves();
    $('#msgText').textContent=txt;if(sub){$('#msgSub').textContent=sub;$('#msgSub').hidden=false;}
    const m=active(0);
    $('#controls').querySelectorAll('.move').forEach(b=>{const id=m.moves[+b.dataset.i].id;
      if(permitidos&&!permitidos.includes(id))b.disabled=true;
      if(id===recomendado)b.classList.add('tuto-foco');});
    const sw=$('#cSw');if(sw)sw.disabled=true;
    if(circ)requestAnimationFrame(()=>circulos(circ));
  });
}
// El rival del tutorial siempre contesta con «La casta»
function iaTutor(){const m=active(1),i=m.moves.findIndex(x=>x.id==='casta');return{type:'move',idx:i>=0?i:0};}
// Espera a que se cierre la hoja (para enseñar la tabla de tipos)
function esperarHoja(){return new Promise(r=>{const v=alCerrarHoja;alCerrarHoja=()=>{if(v)v();r();};});}

async function startTutorial(){
  ABORT=false;if(skipFn)skipFn();
  if(ONLINE)ONLINE.cerrar();ME=0;ONLINE=null;azar=Math.random;orientar();
  lastTeam=null;evento('tutorial-empezado');
  const yo=makeMon('sanchez',0),el=makeMon(TUTO_RIVAL,1);
  // Rival flojito: menos vida y pega poco, para que el tutorial no se pueda perder
  el.max=el.hp=Math.round(el.max*.8);el.st.atk=Math.round(el.st.atk*.4);el.st.spa=Math.round(el.st.spa*.4);
  ponerFondo('facultad');$('#stage').classList.add('suave');MODO={tipo:'gira',paso:0};
  B={teams:[[yo],[el]],act:[0,0],lastMove:null,over:false,acted:new Set(),resolve:null,rivSeen:new Set(),lastKO:null,tuto:true,ia:'facil',st:{sup:0,camb:0},
     field:{w:null,turns:0},sides:[{obras:0,caganer:false,publico:0,rescate:false},{obras:0,caganer:false,publico:0,rescate:false}],animating:false};
  const myB=B;marcarVistos(['sanchez',TUTO_RIVAL]);
  $('#end').classList.remove('on');$('#fx').innerHTML='';$('#field').classList.remove('dizzy');document.querySelectorAll('.bub').forEach(e=>e.remove());
  show('battle');SND.init();SND.music('battle');controlesTutor();setSprite(0);setSprite(1);renderPlates();
  try{
    await tutor('¡Bienvenido a Polimón! 👋','Esto es un debate entre políticos, por turnos. Toca este cuadro de texto para seguir.','#msg');
    await tutor('Este es tu político: Perro Sanxe.','Abajo tienes su ficha: nombre, tipo (el icono 🛡️) y su vida, la barra verde.',null,['#plate0 .chips .chip','#plate0 .hp']);
    SND.cry(el.p.id);await say(`Enfrente tienes a ${el.name}.`,null,{bub:{s:1,m:el,line:el.p.entry}});
    await tutor('Gana quien deje al rival sin vida.','Aquí lo llamamos dejarle «sin argumentos».',null,'#plate1 .hp');

    // Turno 1: un ataque normal
    let a=await accionTutor(['tezanazo'],'tezanazo','👉 Toca «Tezanazo».','Cada botón es un argumento (un ataque). «Tezanazo» es 🛡️ Resistencia, el mismo tipo que Sanxe, y eso le da un 50% más de fuerza.','#plate0 .chips .chip');
    await runTurn([a,iaTutor()]);if(B!==myB)return;
    if(!B.over)await tutor('¡Bien! Le has quitado vida.','Él también te ha contestado. Así va cada turno: el más rápido ataca primero y luego el otro.','#plate1');

    // Los tipos
    if(!B.over){
      await tutor('Ahora, el truco del juego: los TIPOS.','Cada político y cada ataque tienen uno. Mira el icono de su ficha: es ✊ Asamblea.',null,'#plate1 .chips .chip');
      await tutor('Los tipos se ganan unos a otros.','Como piedra, papel o tijera. Te enseño la tabla: mírala y ciérrala cuando quieras.');
      openTypeChart();await esperarHoja();
      a=await accionTutor(['falcon'],'falcon','👉 Toca «Vuelo en Falcon».','Es 🐎 Épico, y Épico gana a ✊ Asamblea: le hace el doble. Mira el «×2» del botón.','.move.tuto-foco .ef');
      await runTurn([a,iaTutor()]);if(B!==myB)return;
      if(!B.over)await tutor('¡Súper eficaz! Eso es un ×2.','Los botones te avisan con ×2 si un ataque le hace el doble, y con ×½ si le hace la mitad. El Falcon también te quita un poco de vida a ti: es su precio.',null,'#controls .move .ef',true);
    }
    // Y ahora, libre hasta ganar (con un consejo)
    while(B===myB&&!B.over){
      a=await accionTutor(null,'falcon','Ahora decides tú. ¿Qué argumento usas?','Te recomiendo «Vuelo en Falcon» (×2), pero puedes probar cualquiera.');
      await runTurn([a,iaTutor()]);
    }
    if(B!==myB)return;
    if(!B.ganadoTuto){await tutor('Vaya, esta vez no ha salido.','Vamos a intentarlo otra vez.');startTutorial();return;}
    SND.jingle(true);
    await tutor('¡Has ganado tu primer debate! 🎉','Cada debate te da 🗳️ votos, y cada parada de la gira que ganes, alguien nuevo se une a tu partido.');
    await tutor('El próximo debate ya será de 2 contra 2.','Y a partir de la tercera parada, 3 contra 3, como en los debates de verdad.');
    completarParada1();
  }catch(e){if(e!==ABORTERR)console.error(e);}
}
// Primera vez que juegas: el prólogo de la gira, la tarjeta de la parada 1 y el tutorial
function empezarDesdeCero(){
  const sigue=()=>historia({k:0,cuando:'antes'},()=>startTutorial(),()=>show('title'));
  if(!PROG.prologo){PROG.prologo=true;guardarProgreso();historia({cuando:'prologo'},sigue);}else sigue();
}
// Ganar el tutorial es ganar la parada 1: Pablo se une al partido y sigue la gira
function completarParada1(){
  quitarFoco();ABORT=true;if(skipFn)skipFn();if(B)B.over=true;
  const nuevo=!PROG.tengo.includes(TUTO_RIVAL);
  PROG.tuto=true;PROG.ganadas=(PROG.ganadas||0)+1;
  if(PROG.gira===0){PROG.gira=1;PROG.votos+=premioGira(0);}
  if(nuevo)PROG.tengo.push(TUTO_RIVAL);
  guardarProgreso();evento('tutorial-completado');
  setTimeout(()=>{ABORT=false;historia({k:0,cuando:'despues',yaEstaba:!nuevo},()=>nuevo?showUnlockNormal(TUTO_RIVAL,'gira',()=>abrirGira()):abrirGira());},80);
}
// Lo llama finish() al acabar el combate del tutorial
function finTutorial(won){B.ganadoTuto=won;evento(won?'tutorial-ganado':'tutorial-perdido');}

// Elegir 2 de los 3 iniciales. No se puede salir sin elegir.
function elegirIniciales(){
  quitarFoco();let sel=[];
  const u=$('#unlock');
  const pinta=()=>{
    $('#ulBox').innerHTML=`<div class="ttl">¡ELIGE A 2!</div><p style="margin:0">Se unen a Perro Sanxe y ya tienes equipo de 3.</p>
      <div class="inis">${INICIALES.map(id=>{const p=POLBY[id];const i=sel.indexOf(id);
        return `<button class="ini${i>=0?' sel':''}" type="button" data-id="${id}">${i>=0?'<span class="num">✔</span>':''}<img src="${IMG(id)}" alt=""><b>${esc(p.name)}</b><span class="chips">${p.types.map(chipHTML).join('')}</span><small>${esc(ABIL[p.ability].n)}</small></button>`;}).join('')}</div>
      <button class="btn" type="button" id="iniOk" ${sel.length===2?'':'disabled'}>${sel.length===2?'¡Fichar a estos dos!':`Elige ${2-sel.length} más`}</button>`;
    $('#ulBox').querySelectorAll('.ini').forEach(b=>b.onclick=()=>{const id=b.dataset.id,i=sel.indexOf(id);
      if(i>=0)sel.splice(i,1);else{if(sel.length===2)sel.shift();sel.push(id);SND.cry(id);}SND.sfx('blip');pinta();});
    const ok=$('#iniOk');if(ok)ok.onclick=()=>{if(sel.length!==2)return;
      for(const id of sel)if(!PROG.tengo.includes(id))PROG.tengo.push(id);
      if(!PROG.tuto){PROG.tuto=true;PROG.votos+=100;}
      guardarProgreso();evento('tutorial-completado');sel.forEach(id=>evento('inicial/'+id));
      u.classList.remove('on');u.classList.remove('inisel');ABORT=true;if(skipFn)skipFn();if(B)B.over=true;
      picked=['sanchez',...sel];marcarVistos(INICIALES);abrirHub();SND.sfx('fanfare');
      setTimeout(()=>{focoEn('#mGira');const q=()=>{quitarFoco();$('#mGira').removeEventListener('click',q);};$('#mGira').addEventListener('click',q);},400);
      openSheet(`<h2>¡Ya tienes equipo! 🎉</h2><p style="line-height:1.5;margin:10px 0 0">Te he regalado <b>100 votos</b> para empezar.</p><p style="line-height:1.5;margin:8px 0 0">Empieza la <b>🗺️ Gira electoral</b>: debate a debate por España. Cada parada que ganes, su protagonista se une a tu equipo.</p><p style="line-height:1.5;margin:8px 0 0">En la <b>📖 Polidex</b> verás a todos los que vas descubriendo y en qué parada se unen.</p>`);};
  };
  u.classList.add('on','inisel');pinta();SND.sfx('legend');
}
