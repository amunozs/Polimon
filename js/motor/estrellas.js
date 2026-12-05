'use strict';
/* =====================================================================
   MOMENTOS ESTRELLA: una vez por combate y por equipo, el político que esté en el plató
   suelta su momento. Cada uno es:
     · una escena propia (ver presentacion/escenas.js), más larga que un ataque;
     · un efecto que se salta las reglas normales del combate (no es «un ataque más»);
     · una marca (m.marca) solo mientras dura su efecto, si lo tiene (Ayuso y sus terrazas).
   Va antes que los ataques normales y gasta el turno.
   - Los legendarios ya tenían el suyo: Felipe (chaqueta de pana) y Azores (afeitar el bigote).
   - B.estrella[s] = true cuando el equipo s ya lo ha gastado.
   - B.efe[s] guarda los efectos que duran varios turnos en el lado s.
   ===================================================================== */

const ESTRELLAS={
  sanchez:   {n:'Cinco días de reflexión',e:'✉️',c:'#ff4a3d',frase:'«He decidido seguir. Con más fuerza si cabe.»',
    d:'Cinco días de reflexión y vuelve con las gafas de sol y <b>con más fuerza si cabe</b>: recupera <b>toda la vida</b> y sus ataques <b>pegan el doble</b> durante 3 turnos.'},
  feijoo:    {n:'Mayoría absoluta',e:'🗳️',c:'#4aa3ff',frase:'«Hemos ganado las elecciones.»',
    d:'Se imagina con mayoría absoluta y aplica el rodillo: los <b>3 turnos siguientes cada ataque suyo se aprueba dos veces</b> (ataca dos veces por turno).'},
  ayuso:     {n:'Libertad',e:'🍻',marca:'🍻',mientras:'libertad',c:'#ffc93d',frase:'«Comunismo o libertad.»',
    d:'Madrid se va de cañas: durante <b>4 turnos</b> su equipo <b>habla siempre primero</b>, <b>no falla</b> y <b>nada le afecta</b> (ni bloqueos, ni quemaduras, ni líos). Además se les quitan los estados que tengan.'},
  almeida:   {n:'Filomena',e:'❄️',c:'#9fd8ff',frase:'«Que nadie coja el coche.»',
    d:'Cae la gran nevada en el lado rival durante <b>3 turnos</b>: el rival se queda <b>de piedra</b> (aunque sea Épico) y <b>todo el que salga</b> llega congelado. Cuando para de nevar, deshielo.'},
  abascal:   {n:'Reconquista',e:'🐎',c:'#3fa34d',frase:'«¡Santiago y cierra España!»',
    d:'Cruza el plató a caballo: arrolla al rival (Épico, potencia 90) y a <b>todo su banquillo</b>, que pierde un 15% de la vida.'},
  iglesias:  {n:'Consulta a las bases',e:'🗳️',c:'#a56bff',frase:'«Las bases han hablado.»',
    d:'Consulta (imparcialísima) a las bases. Gane lo que gane, se hace lo que diga Pablo: durante <b>2 turnos tú eliges qué argumento usa el rival</b>, que mientras tanto no puede retirarse ni usar su momento estrella.'},
  yolanda:   {n:'Sumar',e:'💞',c:'#ff6fae',frase:'«Sumamos, no restamos.»',
    d:'Suma a <b>todo su equipo</b>, también a los que ya han caído: <b>cada uno suelta uno de sus ataques al azar</b> contra el rival, todo en el mismo turno.'},
  puigdemont:{n:'Operación Jaula',e:'🚗',c:'#ffcf3d',frase:'«Visca… ¿y ahora dónde estoy?»',
    d:'Aparece por sorpresa, ataca con un <b>crítico seguro</b> (Épico, potencia 90) y se esfuma: entra un compañero y <b>este turno nadie le encuentra</b> (el rival registra el coche equivocado).'},
  rufian:    {n:'Hilo viral',e:'🧵',c:'#3fc1ff',frase:'Hilo 🧵 1/3',
    d:'Un hilo que se hace viral: primer tuit súper eficaz y crítico (Asamblea, potencia 60), y <b>los 2 turnos siguientes publica solo el 2/3 y el 3/3</b>, que quitan vida al rival sin gastar turno.'},
  rajoy:     {n:'Sobremesa en el Arahy',e:'🥃',c:'#e0a040',frase:'«Y ahora, vamos a lo importante.»',
    d:'En plena moción de censura se va al bar y no hace ni caso: durante <b>3 turnos</b>, al final de cada turno <b>recupera todo lo que le hayan quitado en ese turno</b>. Solo cae si le tumban de golpe.'},
  colau:     {n:'Expropiación',e:'🔑',c:'#57c46b',frase:'«¡Esto ahora es de todos!»',
    d:'Elige un argumento del rival y se lo <b>expropia</b>: el rival <b>ya no puede usarlo en todo el combate</b>, y durante <b>3 turnos</b> ese argumento <b>ataca solo</b> al rival al final de cada turno, con la fuerza de su antiguo dueño. Aunque Ada ya no esté en el plató: ahora es del partido.'},
  felipe:    {n:'Chaqueta de pana',e:'🧥',d:'Se pone la pana y vuelve a 1982.',frase:'«Por el cambio.»',mov:'pana'},
  azores:    {n:'Afeitar el bigote',e:'🪒',d:'Se afeita el bigote y se convierte en Rompecorazones.',frase:'«España va bien.»',mov:'afeitar'}
};

// Ataques de algunos momentos (se usan con attack(), como cualquier otro)
Object.assign(MOVES,{
  est_reconquista:{name:'Reconquista',type:'epi',cat:'P',power:90,acc:100,pp:1,splash:.15,desc:'',quip:''},
  est_waterloo:{name:'Operación Jaula',type:'epi',cat:'S',power:90,acc:100,pp:1,siempreCrit:true,desc:'',quip:''},
  est_viral:{name:'Hilo viral',type:'asa',cat:'S',power:60,acc:100,pp:1,siempreSuper:true,siempreCrit:true,desc:'',quip:''}
});
['est_reconquista','est_waterloo','est_viral'].forEach(id=>NOCOPY.add(id));

// Efectos de varios turnos de cada lado
function efe(s){if(!B)return{};if(!B.efe){B.efe=[{},{}];EFE_HOY.clear();}return B.efe[s];}
const EFE_HOY=new Set();       // efectos activados este turno (no se descuentan hasta el siguiente)
function ponEfe(s,k,n){efe(s)[k]=n;EFE_HOY.add(s+k);renderPlates();}
// Reglas que cambian los momentos (las usa el motor)
const libre=s=>!!(B&&efe(s).libertad>0);
const enCielo=(u,mv)=>!!(B&&u&&mv&&mv.type==='asa'&&efe(u.side).cielo>0);
const noCae=m=>!!(B&&m&&efe(m.side).desahucio>0);

// ¿Puede el equipo s usar ahora su momento estrella?
function estrellaDisponible(s){
  if(!B||(B.estrella&&B.estrella[s])||(B.tuto&&!(B.tutoEst&&s===0)))return false;
  const u=active(s);if(!u||u.hp<=0||!ESTRELLAS[u.p.id]||isAway(u)||u.vol.vase>0||mandado(s))return false;
  const E=ESTRELLAS[u.p.id];
  if(E.mov==='pana'&&u.pana)return false;
  if(E.mov==='afeitar'&&u.playa)return false;
  return true;
}

// La marca: solo la llevan los que tienen un efecto que dura (Ayuso), y se va cuando acaba
function marcar(u){const E=ESTRELLAS[u.p.id];if(!E||!E.marca)return;u.marca={e:E.marca,c:E.c,mientras:E.mientras};pintaMarca(u.side);renderPlates();}

// El momento estrella del equipo s (va como su acción del turno)
async function momentoEstrella(s,accion){
  const u=active(s),t=active(1-s),E=ESTRELLAS[u.p.id];
  B.estrella=B.estrella||[false,false];B.estrella[s]=true;evento('estrella/'+u.p.id);u.estUsada=true;
  if(E.mov){await execMove(s,E.mov,false);return;}           // legendarios: su transformación de siempre
  clearBubbles();
  await cartelEstrella(s);
  const equipo=B.teams[s].filter(m=>m.hp>0);
  switch(u.p.id){
    case 'sanchez':
      await escena(s,'sanchez');
      await say(`${label(u)} se toma cinco días para reflexionar…`);
      await escena(s,'sanchezVuelve');$('#sp'+s).style.opacity='';
      {const h=u.max-u.hp;u.hp=u.max;u.status=null;u.slp=0;delete u.vol.confuse;u.vol.fuerza=3;EFE_HOY.add(s+'fuerza');marcar(u);renderPlates();if(h>0)numFlot(s,'+'+h,'cura');}
      await fxRun(c=>all(word('💪 ×2',up(c.a,90),{color:'#ff4a3d',size:34,d:1400,rot:-6}),glow(c.s,'#ff4a3d',1200)),s);
      await say(`¡${label(u)} sigue, con más fuerza si cabe!`,'Recupera toda la vida y sus ataques pegan el doble durante 3 turnos.');
      break;
    case 'feijoo':
      await escena(s,'feijoo');
      u.vol.rodillo=3;EFE_HOY.add(s+'rodillo');marcar(u);
      await say('…en su cabeza, tiene mayoría absoluta.','Los 3 turnos siguientes, cada ataque suyo se aprueba dos veces.');
      break;
    case 'ayuso':
      await escena(s,'ayuso');
      ponEfe(s,'libertad',4);marcar(u);
      for(const m of B.teams[s])if(m.hp>0){m.status=null;m.slp=0;delete m.vol.confuse;}
      renderPlates();
      await say('¡LIBERTAD! Durante 4 turnos…','…su equipo habla primero, no falla y nada le afecta.');
      break;
    case 'almeida':
      await escena(s,'almeida');
      ponEfe(1-s,'nieve',3);marcar(u);
      if(t.hp>0){
        if(!t.status){t.status='frz';renderPlates();await say(`${label(t)} se queda de piedra bajo la nieve.`,'Ni siendo Épico se libra de Filomena.');}
        else await boost(t,{spe:-2},u);
      }
      await say('3 turnos de nevada en el lado rival.','Todo el que salga llegará congelado.');
      break;
    case 'abascal':
      await escena(s,'abascal');marcar(u);
      await attack(s,MOVES.est_reconquista,'est_reconquista');
      break;
    case 'iglesias':{
      // La pregunta cambia cada vez (con el azar del combate, para que en el multijugador salga la misma en los dos móviles)
      const q=PREGUNTAS_BASES[rndE(PREGUNTAS_BASES.length)];
      await escena(s,'iglesias',{q,rival:t.p.id});
      // Empieza ya: si el rival aún no ha actuado este turno, su argumento lo eligen las bases (runTurn lo cambia)
      B.mando=B.mando||[0,0];B.mando[1-s]=2;B.mandoNuevo=true;B.mandoYa=1-s;renderPlates();
      await say('Las bases han hablado: se hace lo que diga Pablo.',s===ME?`Desde ya y durante 2 turnos, tú eliges qué argumento usa ${t.name}.`:`Desde ya y durante 2 turnos, el rival elige qué argumento usa ${t.name}.`);
      break;}
    case 'yolanda':{
      // cada uno del equipo (también los caídos) elige uno de sus ataques al azar; Yolanda la primera
      const orden=[u,...B.teams[s].filter(m=>m!==u)];
      const golpes=orden.map(m=>{const ok=m.moves.map(x=>x.id).filter(sumable);return{m,id:ok.length?ok[rndE(ok.length)]:'pataleta'};});
      await escena(s,'yolanda',{golpes});marcar(u);
      await sumar(s,golpes);
      break;}
    case 'puigdemont':
      await escena(s,'puigdemont');marcar(u);
      await attack(s,MOVES.est_waterloo,'est_waterloo');
      if(B.over||u.hp<=0||active(s)!==u)break;
      if(B.teams[s].some((m,i)=>i!==B.act[s]&&m.hp>0)){
        await fxRun(c=>fxTrunk(c,true),s);spriteOut(s);$('#sp'+s).style.opacity='';
        await say(`¡${label(u)} se vuelve a esfumar!`,'🚗 Rumbo a Waterloo, en otro coche.');
        const idx=await pedirRelevo(s);await doSwitch(s,idx,false);
        const n=active(s);n.vol.recienProx=true;n.vol.escondido=true;
        await say(`Nadie sabe en qué coche va ${label(n)}.`,'Este turno el rival registrará el coche equivocado.');
      }else{u.vol.escondido=true;$('#sp'+s).style.opacity='.35';await say(`${label(u)} se esconde en un coche.`,'Este turno el rival registrará el equivocado.');}
      break;
    case 'rufian':
      await escena(s,'rufian');marcar(u);
      ponEfe(s,'hilo',2);
      await attack(s,MOVES.est_viral,'est_viral');
      if(!B.over)await say('El hilo sigue…','Los 2 turnos siguientes publica el 2/3 y el 3/3 sin gastar turno.');
      break;
    case 'rajoy':
      await escena(s,'rajoy');
      u.vol.nicaso=3;u.vol.dt=0;marcar(u);renderPlates();
      await say(`${label(u)} se va al bar en plena moción de censura.`,'3 turnos sin hacer ni caso: al final de cada turno recupera lo que le hayan quitado.');
      break;
    case 'colau':{
      // El argumento que ha elegido el jugador (o el mejor, si es la máquina o ya no está)
      // Se expropia a quien se eligió aunque el rival lo haya retirado este turno (el cambio va antes)
      let dueno=accion&&B.teams[1-s][accion.expDe];if(!dueno||dueno.hp<=0)dueno=t;
      let id=accion&&accion.exp,slot=dueno.moves.find(x=>x.id===id&&expropiable(x));
      if(!slot){dueno=t;id=expMejor(s);slot=t.moves.find(x=>x.id===id);}
      if(!slot){await say('No hay nada que expropiar.','El rival no tiene argumentos que se puedan expropiar.');break;}
      await escena(s,'colau',{id,dueno});
      slot.pp=0;slot.exp=true;
      B.okupa=B.okupa||[null,null];B.okupa[s]={id,dueno,n:3};
      renderPlates();
      await say(`¡«${MOVES[id].name}» queda expropiado!`,`${label(dueno)} ya no puede usarlo. Y durante 3 turnos atacará solo, desde este lado del plató.`);
      break;}
  }
  renderPlates();
}

// Consulta a las bases (Pablo): preguntas muy imparciales. Gane lo que gane, manda Pablo
const PREGUNTAS_BASES=[
  {q:'¿Debe Pablo liderar un Gobierno de la piruleta donde todos seamos felices para siempre?',si:'SÍ, FELICIDAD ETERNA',no:'no, prefiero el caos'},
  {q:'¿Es Pablo la persona más guapa, más lista y más humilde de España?',si:'SÍ, LAS TRES COSAS',no:'no (me equivoco)'},
  {q:'¿Debe el partido hacer lo que diga Pablo o lo que diga Pablo?',si:'LO QUE DIGA PABLO',no:'lo que diga Pablo'},
  {q:'¿Es esta la consulta más democrática de la historia de la humanidad?',si:'SÍ, Y DEL UNIVERSO',no:'no'}];
const mandado=s=>!!(B&&B.mando&&B.mando[s]>0);
// Si a un lado lo manejan las bases del otro, sus acciones las elige el rival (o la máquina, el peor argumento posible)
function aiMandada(s){
  const u=active(s),t=active(1-s);
  if(isAway(u))return{type:'move',away:true};if(u.vol.vase>0)return{type:'move',vase:true};if(u.vol.charging)return{type:'move',forced:true};
  const l=u.moves.map((x,i)=>({...x,i})).filter(x=>x.pp>0);if(!l.length)return{type:'move',struggle:true};
  return{type:'move',idx:l.map(x=>({i:x.i,v:estDmg(u,t,x.id)})).sort((a,b)=>a.v-b.v)[0].i};
}
// La acción de un lado manejado elegida a mitad de turno (justo después de la consulta)
function accionMandada(r){
  if(ONLINE)return r===ME?ONLINE.espera('mando'):ONLINE.decide('mando',()=>eligeMandado(r));
  return r===ME?Promise.resolve(aiMandada(r)):eligeMandado(r);
}
// Las acciones de un turno: cada uno elige lo suyo, salvo que las bases manden por el otro
async function accionesTurno(){
  const a=mandado(0)?aiMandada(0):await getPlayerAction();
  const ai=mandado(1)?await eligeMandado(1):aiChoose();
  return[a,ai];
}
// Expropiación (Ada Okupau): qué argumentos se pueden okupar y cuál le conviene a la máquina
const expropiable=x=>{const mv=MOVES[x.id];return !!mv&&!x.exp&&x.pp>0&&mv.cat!=='X'&&mv.power>0;};
function expMejor(s){const u=active(s),t=active(1-s);const l=t.moves.filter(expropiable);if(!l.length)return null;
  // El que más le duele a quien lo expropia (el que el rival usaría contra él)
  return l.map(x=>({id:x.id,v:estDmg(t,u,x.id)})).sort((a,b)=>b.v-a.v)[0].id;}
// Al final del turno, el argumento okupado ataca solo (con la fuerza de su antiguo dueño), esté quien esté en el plató
async function okupaAtaca(s){
  const O=B.okupa&&B.okupa[s];if(!O||!(O.n>0)||B.over)return;
  const t=active(1-s),mv=MOVES[O.id];O.n--;
  if(t&&t.hp>0&&!isAway(t)&&!(t.vol.vase>0)&&!t.vol.reflexion&&!t.vol.escondido){
    // Los argumentos de dos turnos o con mecánicas raras pegan como uno normal y fuerte (tope 100)
    const golpe={...mv,power:Math.min(mv.power,100),charge:false,multi:false};
    const d=Math.max(1,Math.min(t.hp,Math.floor(calcDamage(O.dueno,t,golpe,false,.85+azar()*.15)*OKUPA_FUERZA)));
    await fxRun(c=>fxOkupa(c,O.id),s);
    hurt(t,d);flash(1-s);renderPlates();numFlot(1-s,'-'+d,eff(mv.type,t.types)>1?'super':'dano');
    if(t.hp<=0)B.lastKO={by:active(s),victim:t,move:mv.name};
    await say(`🔑 El argumento expropiado ataca: «${mv.name}».`,`${t===O.dueno?`¡${label(t)} recibe su propio argumento!`:`${label(t)} lo sufre`} · ${d} PS.`);
    await resistCheck();
  }
  if(!(O.n>0)){B.okupa[s]=null;renderPlates();if(!B.over)await say('Se acaba la expropiación.','El argumento deja de atacar (pero su dueño sigue sin poder usarlo).');}
}
const OKUPA_FUERZA=1.3; // un poco más fuerte que el original: es un golpe extra por turno que además no se puede esquivar
// Sumar: ataques que se pueden sumar (golpes normales, sin mecánicas raras)
const sumable=id=>{const mv=MOVES[id];return mv&&mv.cat!=='X'&&!mv.legend&&!mv.multi&&!mv.coin&&!mv.bulo&&!mv.veto&&!mv.adm&&!mv.intercept&&!mv.eruption&&!mv.racha&&!mv.vayase&&!mv.pacto&&mv.power>0;};
const SUMAR_PARTE=.6;   // cada golpe pega un 60% de lo normal
async function sumar(s,golpes){
  const u=active(s);let t=active(1-s),total=0;const hechos=[];
  if(t.hp<=0){await say('¡Pero no hay nadie enfrente!');return;}
  if(t.vol.protect){await say(`¡${label(t)} se ha protegido de todos!`);return;}
  if(isAway(t)){await say(`¡${label(t)} está de gira! No hay nadie a quien sumar golpes.`);return;}
  if(await noLeEncuentra(t))return;
  if(t.vol.vase>0){SND.sfx('lock');await say('El jarrón chino aguanta todos los golpes.');return;}
  for(const {m,id} of golpes){
    if(t.hp<=0||B.over)break;
    const mv=MOVES[id],crit=azar()<1/24,roll=.85+azar()*.15;
    let d=Math.max(1,Math.floor(calcDamage(m,t,mv,crit,roll)*SUMAR_PARTE));
    await fxRun(c=>fxSumarGolpe(c,m,mv,id),s);
    if(t.vol.sub>0&&!mv.sound){const a=Math.min(d,t.vol.sub);t.vol.sub-=a;if(t.vol.sub<=0){delete t.vol.sub;}renderPlates();hechos.push(`${m.name}: ${mv.name}`);continue;}
    if(!t.actuo&&d>=t.hp&&t.hp>1){d=t.hp-1;t.aguanteNuevo=true;}
    d=Math.min(d,t.hp);hurt(t,d);total+=d;if(t.hp<=0)B.lastKO={by:u,victim:t,move:'Sumar'};
    SND.hit(mv.cat==='P',eff(mv.type,t.types),crit);flash(1-s);renderPlates();numFlot(1-s,'-'+d,eff(mv.type,t.types)>1?'super':crit?'crit':'dano');
    hechos.push(`${m.name}: ${mv.name}`);
    await pause(250);
  }
  await say(`¡Sumar! ${golpes.length} ataques en un turno.`,hechos.join(' · ')+(total?` (${total} PS)`:''));
  if(t.stopPending){delete t.stopPending;await say(`¡${label(t)} no se va de su casa!`,'Stop desahucios: aguanta con 1 PS.');}
  if(t.aguanteNuevo&&t.hp===1){delete t.aguanteNuevo;await say(`¡${label(t)} aguanta con 1 PS!`,'Aún no ha abierto la boca: no cae sin decir nada.');}else delete t.aguanteNuevo;
  await resistCheck();
}

// Feijóo con rodillo: tras un ataque (de daño) que sí ha salido, lo vuelve a aprobar
async function rodillo(s,id){
  const u=active(s);if(!id||!u||u.hp<=0||!(u.vol.rodillo>0)||B.over)return;
  const mv=MOVES[id];if(!mv||mv.cat==='X'||mv.charge||id==='pataleta')return;
  if(active(1-s).hp<=0)return;
  await fxRun(c=>all(stamp('¡APROBADO!',up(c.a,70),{d:900}),word('¡OTRA VEZ!',up(c.a,110),{color:'#4aa3ff',size:22,d:900,delay:200})),s);
  await say('¡Por mayoría absoluta!','Lo vuelve a aprobar: segundo ataque.');
  await execMove(s,id,false);
}

// El rival no encuentra a quien busca (Sánchez reflexionando o Puigdemont escondido)
async function noLeEncuentra(t){
  if(t.vol.reflexion){await say(`${label(t)} está reflexionando. No hay nadie a quien atacar.`,'✉️ Cinco días sin agenda.');return true;}
  if(t.vol.escondido){SND.sfx('search');await fxRun(c=>all(pop('🚗',c.b,{size:56,d:900}),stamp('¡VACÍO!',up(c.b,20),{d:1000,delay:300})),1-t.side);
    await say('¡Registran el coche equivocado!',`${label(t)} no estaba ahí.`);return true;}
  return false;
}

// Al acabar el turno: Sánchez vuelve, los hilos se publican solos, Rajoy sigue de sobremesa y se descuentan los efectos
async function finTurnoEstrellas(){
  if(!B)return;delete B.enVilo;
  if(B.over)return;
  for(const s of [0,1]){const u=active(s);if(!u)continue;
    if(u.vol.reflexion){delete u.vol.reflexion;
      await escena(s,'sanchezVuelve');
      $('#sp'+s).style.opacity='';u.hp=Math.max(u.hp,Math.round(u.max*.7));u.status=null;u.slp=0;delete u.vol.confuse;renderPlates();numFlot(s,Math.round(u.hp/u.max*100)+'%','cura');
      await say(`¡${label(u)} vuelve tras cinco días de reflexión!`,'«He decidido seguir.» Con más fuerza si cabe.');}
    if(u.vol.escondido){delete u.vol.escondido;$('#sp'+s).style.opacity='';}
    // Rajoy de sobremesa: lo que le hayan quitado este turno, ni se ha enterado
    if(u.vol.nicaso>0){
      if(u.hp>0&&u.vol.dt>0){const h=Math.min(u.vol.dt,u.max-u.hp);heal(u,h);renderPlates();numFlot(s,'+'+h,'cura');
        await fxRun(c=>all(pop('🥃',up(c.a,60),{size:36,d:1000}),word('¡NI CASO!',up(c.a,96),{color:'#ffd36b',size:22,d:1000}),rise(['🍽️','🥃','💤'],c.a,{n:4,size:20})),s);
        await say(`${label(u)} ni se ha enterado.`,`Sigue de sobremesa y recupera los ${h} PS que le han quitado este turno.`);}
      u.vol.dt=0;
      if(!EFE_HOY.has(s+'nicaso')){u.vol.nicaso--;if(!u.vol.nicaso){delete u.vol.nicaso;renderPlates();await say(`${label(u)} vuelve del bar.`,'Se acaba la sobremesa.');}}
    }
    if(u.vol.fuerza>0&&!EFE_HOY.has(s+'fuerza')){u.vol.fuerza--;if(!u.vol.fuerza){delete u.vol.fuerza;renderPlates();await say(`A ${label(u)} se le acaba el subidón.`,'Sus ataques vuelven a pegar normal.');}}
    if(u.vol.rodillo>0&&!EFE_HOY.has(s+'rodillo')){u.vol.rodillo--;if(!u.vol.rodillo){delete u.vol.rodillo;renderPlates();await say('Se acaba la mayoría absoluta.','Vuelta a la realidad: 137 escaños.');}}
  }
  for(const s of [0,1])await okupaAtaca(s);
  if(B.mando){if(B.mandoNuevo)B.mandoNuevo=false;
    else for(const s of [0,1])if(B.mando[s]>0){B.mando[s]--;if(!B.mando[s]){renderPlates();if(!B.over)await say(`Se acaba la consulta: ${label(active(s))} vuelve a pensar por sí mismo.`,'Más o menos.');}}}
  for(const s of [0,1]){const E=efe(s);
    // Hilo viral: el 2/3 y el 3/3 se publican solos
    if(E.hilo>0&&!EFE_HOY.has(s+'hilo')){const t=active(1-s);const n=4-E.hilo;
      if(t&&t.hp>0&&!isAway(t)&&!(t.vol.vase>0)){E.hilo--;const d=Math.max(1,Math.floor(t.max/6));
        await fxRun(c=>escTuit(c,n),s);hurt(t,d);flash(1-s);renderPlates();numFlot(1-s,'-'+d,'dano');
        await say(`🧵 ${n}/3: el hilo sigue creciendo.`,`${label(t)} pierde ${d} PS en las menciones.`,{tweet:true});
        if(t.stopPending){delete t.stopPending;await say(`¡${label(t)} no se va de su casa!`,'Stop desahucios: aguanta con 1 PS.');}
        await resistCheck();}
    }
    for(const k of ['libertad','cielo','desahucio','nieve']){
      if(E[k]>0&&!EFE_HOY.has(s+k)){E[k]--;
        if(!E[k]){delete E[k];renderPlates();stageEstrellas();
          if(k==='libertad')await say('Se cierran las terrazas de la libertad.');
          if(k==='cielo')await say('El plató baja de los cielos.','Se acaba el asalto.');
          if(k==='desahucio')await say('Se levanta la acampada.');
          if(k==='nieve'){const helados=B.teams[s].filter(m=>m.hp>0&&m.status==='frz');helados.forEach(m=>m.status=null);renderPlates();
            await say('Para de nevar: llega el deshielo.',helados.length?`${helados.map(m=>m.name).join(' y ')} ${helados.length>1?'pueden':'puede'} moverse otra vez.`:null);}
        }}
    }
  }
  EFE_HOY.clear();renderPlates();
}

// Entrar al plató mientras nieva (Filomena)
async function entraConNieve(s){
  const n=active(s);if(!(efe(s).nieve>0)||n.hp<=0||n.status)return;
  n.status='frz';renderPlates();SND.sfx('ice');
  await fxRun(c=>all(rain('❄️',c.a,{n:8,spread:120,h:120,size:22,stagger:40}),word('¡CONGELADO!',up(c.a,80),{color:'#bfe6ff',size:22,d:1000})),s);
  await say(`${label(n)} llega en plena Filomena y se queda de piedra.`);
}
