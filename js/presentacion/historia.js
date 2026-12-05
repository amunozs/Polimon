'use strict';
/* =====================================================================
   HISTORIA DE LA GIRA: el prólogo (la primera vez que abres la gira) y, para cada parada,
   un «antes» (adónde vas, a quién quieres convencer y por qué) y un «después»
   (cuando ganas la parada por primera vez y el jefe se une al partido).
   ===================================================================== */

const PROLOGO={
  e:'🚐',titulo:'Diario de campaña',
  texto:['Acabas de fundar un partido. Tienes un logo hecho con Paint y una furgoneta de segunda mano. Para llegar a La Moncloa vas a necesitar más gente.',
    'Plan: una gira por España. En cada parada, un debate. Si lo ganas, su protagonista se une al partido.'],
  boton:'¡Arranca la furgoneta! 🚐'
};

const HIST=[
  {antes:['Primera parada: la facultad donde empezó todo. Allí sigue Pablo Ex-Coletas, dando una charla sobre la casta a doce alumnos y un bedel.',
      'Lo necesitas en el partido porque es el único capaz de explicar la lucha de clases en una servilleta. Por detrás viene apuntado su número de teléfono, por si acaso.'],
   // rotulo: el subtítulo de tele del primer debate (el tutorial), que se juega sin carta previa
   rotulo:'Pablo Ex-Coletas da una charla sobre la casta a doce alumnos y un bedel.',
   // Al ganar el primer debate, Pablo te lía para fundar el partido (hace también de prólogo de la gira)
   despues:['«Tienes madera», dice Pablo Ex-Coletas. Y empieza a darte la chapa: que si hay que fundar un partido, que si esto es un momento histórico, que si hay que asaltar los cielos…',
      'A la hora y media le dices que sí, que fundáis un partido, a ver si así se calla.\nNo se calla.',
      'Así que fundas un partido.\nPara llegar a La Moncloa vas a necesitar a los mejores, y no van a venir solos: tocará ir a buscarlos por toda España y convencerlos debate a debate.']},
  {antes:['Terraza en Chamberí, siete de la tarde. Carapolla lleva tres cañas y dos chistes del Atleti.',
      'Lo quieres en tu equipo porque sabe repetir lo mismo que sus jefes, pero en gracioso.'],
   despues:['Carapolla se apunta… cuando acabe la caña.','«Con Filomena esto no pasaba», dice. Nadie sabe qué significa, pero suena a experiencia de gestión.']},
  {antes:['Toca pisar moqueta. En el Hemiciclo, Rufi Impresoras ensaya su próxima intervención delante del espejo del baño, con el móvil grabando.',
      'Tu partido necesita a alguien capaz de convertir cualquier pleno en un vídeo viral de 30 segundos.'],
   despues:['Rufi Impresoras se une al partido, pero avisa: dentro de 18 meses se va.','Lo lleva diciendo desde 2016.']},
  {antes:['Subes a Covadonga entre niebla y vacas. Lugar clave donde Don Pelayo se enfrentó al dominio musulmán de la península. Santi Reconquista ha llegado antes, a caballo, porque el aparcamiento estaba lleno.',
      'Lo quieres porque es el mejor culpando a los moros, y eso funciona sorprendentemente bien en los debates.'],
   despues:['Santi Reconquista se une a la causa.','Se pone a gritar «¡Arriba España!» mientras se golpea el pecho. Os miráis desconcertados sin decir nada. Es un buen fichaje.']},
  {antes:['De activista a alcaldesa, y de alcaldesa a activista. Ada Okupau ha cerrado el círculo y ahora protesta en Gràcia contra todo lo que dejó igual.',
      'La quieres porque la indignación es su estado natural, y en un debate eso vale más que cualquier argumento.'],
   despues:['Ada Okupau se une al partido, pero solo si la sede es una asamblea abierta.','Primera decisión del partido: votar si se vota. Llevamos tres horas.']},
  {antes:['Llueve en Galicia (noticia de última hora). Núñez Fariña te espera en el puerto, muy tranquilo, contando escaños con los dedos.',
      'Quieres a alguien que sepa ganar elecciones. A ver si esta vez, además, gobierna.'],
   despues:['Núñez Fariña se une al partido.','Sale al balcón a celebrarlo con los brazos en alto. Debajo no hay nadie, pero él saluda igual.']},
  {antes:['Para encontrar a Puchi Esteladas hay que salir de España, cosa que él ya hizo hace tiempo.',
      'Te espera en su chalet de Waterloo con el maletero abierto, por si acaso. Lo necesitas: nadie desaparece y reaparece en campaña como él.'],
   despues:['Puchi Esteladas se une al partido… por videollamada desde Waterloo.','Promete venir en persona al próximo mitin. Nadie se lo cree, pero queda bien en el cartel.']},
  {antes:['En el Ministerio de Trabajo, Yoli Sonrisas está en una reunión para preparar la reunión de mañana.',
      'Quieres a alguien capaz de sumar a quien sea. Incluso a ti.'],
   despues:['Yoli Sonrisas se une al partido con una sonrisa de oreja a oreja.','«No es fichar, es sumar», te corrige. Exige que su jornada sea de 20 h. Aceptas.']},
  {antes:['Puerta del Sol, kilómetro cero. Isabel Libertad lleva toda la tarde en una terraza defendiendo su derecho a tomarse otra.',
      'Dicen que si convences a Madrid convences a España. Lo dicen sobre todo en Madrid.'],
   despues:['Isabel Libertad se une al partido.','Primera medida: cañas gratis en todos los mítines. Segunda medida: no hay segunda medida, son las cañas.']},
  {antes:['Última parada: La Moncloa. Mariano Viva el Vino sigue allí, porque nadie le dijo que tenía que irse.',
      'Él sabe cómo funciona esto. O al menos es el que más tiempo lleva sin explicarlo.'],
   despues:['Mariano Viva el Vino se une al partido con un discurso que nadie entiende, pero que suena a victoria.',
      'Tu partido tiene ya más políticos que ideas, que es justo como funcionan todos. Solo queda una cosa: el debate final en la tele.']},
  {antes:['Debate final en Prime Time. Lo ven millones de personas. Y tu madre.',
      'Tus rivales llevan toda la gira estudiándote. Por una vez están de acuerdo en algo: en que tú no ganes.'],
   despues:['Felipe GALzález se quita la chaqueta de pana, te da la mano y se une al partido.','«Lo que hace falta es un cambio», dice. Y el cambio, esta vez, eres tú. Las urnas te esperan.']}
];

// Muestra la tarjeta de historia. q={cuando:'prologo'|'antes'|'despues', k, yaEstaba}
// alSeguir: al pulsar el botón principal; alVolver: «Atrás» (solo en «antes»)
// Un párrafo de la carta; con «\n» se parte en líneas que salen una detrás de otra (para rematar un chiste)
const parrafo=(t,d)=>t.split('\n').map((l,j)=>`<p style="animation-delay:${d+j*.9}s">${esc(l)}</p>`).join('');
// Precarga de imágenes: la primera vez, que el fondo de la carta no llegue después que el político
const PRECARGA={};
function precargar(url){if(!url)return Promise.resolve();
  return PRECARGA[url]=PRECARGA[url]||new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src=url;});}
// Lo que enseña la carta de una parada (fondo y protagonista)
const imgsParada=k=>{const p=GIRA[k];return p?[p.fondo&&`img/fondos/${p.fondo}.webp`,IMG(p.jefe)].filter(Boolean):[];};
async function historia(q,alSeguir,alVolver){
  // Espera a que estén las imágenes (como mucho un momento, para no dejar al jugador esperando si va lenta la red)
  if(q.cuando!=='prologo')await Promise.race([Promise.all(imgsParada(q.k).map(precargar)),sleep(900)]);
  let e,cab,cara='',texto,boton;
  if(q.cuando==='prologo'){e=PROLOGO.e;cab=PROLOGO.titulo;texto=PROLOGO.texto;boton=PROLOGO.boton;}
  else{
    const p=GIRA[q.k],h=HIST[q.k],jefe=POLBY[p.jefe];
    e=p.e;cab=p.final?`Último paso · ${esc(p.lugar)}`:`Parada ${q.k+1} de ${GV()} · ${esc(p.lugar)}`;
    cara=p.final&&q.cuando==='antes'
      ?`<div class="hcara trio incog"><span>?</span><span>?</span><span>?</span><b>Te están estudiando</b></div>`
      :`<div class="hcara" style="${p.fondo?`background-image:url(img/fondos/${p.fondo}.webp)`:''}"><img src="${IMG(p.jefe)}" alt=""><b>${esc(jefe.name)}</b></div>`;
    if(q.cuando==='antes'){
      texto=[...h.antes];
      if(PROG.tengo.includes(p.jefe)&&PROG.gira<=q.k)texto[1]=`${jefe.name} ya está en tu partido, pero aquí juega en casa y su gente quiere ver de qué pasta estás hecho.`;
      boton=hayQueElegir(q.k)?'Elegir equipo ▶':'¡Al debate! ▶';marcarVistos(p.final?p.equipo:[p.jefe]);
    }else{
      texto=q.yaEstaba?[`Parada ganada. ${jefe.name}, que ya estaba en el partido, va diciendo por ahí que te convenció él.`,...h.despues.slice(-1).filter(()=>q.k===GIRA.length-1)]:[...h.despues];
      boton=p.final?'¡A las urnas! 🗳️':q.k===0&&!q.yaEstaba?'¡Arranca la furgoneta! 🚐':'¡Bienvenido al partido!';
    }
  }
  // Con 3 párrafos o más, uno por página con «Siguiente» (un bloque gordo de texto no se lee)
  const paginas=texto.length>=3;let pag=0;
  let el=$('#hist');
  if(!el){el=document.createElement('div');el.id='hist';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el);}
  el.className='hist '+q.cuando;
  el.innerHTML=`<div class="hcard">
    <div class="hcab"><span class="he">${e}</span><small>${cab}</small></div>
    ${cara}
    <div class="htxt">${(paginas?texto.slice(0,1):texto).map((t,i)=>parrafo(t,.25+i*.55)).join('')}</div>
    <div class="hbtns">${q.cuando==='antes'?'<button class="btn ghost" type="button" id="hAtras">← Atrás</button>':''}<button class="btn" type="button" id="hSeguir">${paginas?'Siguiente ▶':boton}</button></div>
  </div>`;
  // Que la carta no cambie de tamaño al pasar página: se reserva el alto del párrafo más largo
  if(paginas){const tx=$('#hist .htxt'),pr=tx.innerHTML;let mx=0;
    for(const t of texto){tx.innerHTML=parrafo(t,0).replace(/style="[^"]*"/g,'style="opacity:1;animation:none"');mx=Math.max(mx,tx.offsetHeight);}
    tx.innerHTML=pr;tx.style.minHeight=mx+'px';}
  void el.offsetWidth;el.classList.add('on');SND.sfx(q.cuando==='despues'?'fanfare':'flip');
  const cerrar=f=>{el.classList.remove('on');setTimeout(()=>{if(!el.classList.contains('on'))el.innerHTML='';},250);if(f)f();};
  $('#hSeguir').onclick=()=>{SND.sfx('blip');
    if(paginas&&pag<texto.length-1){pag++;$('#hist .htxt').innerHTML=parrafo(texto[pag],.05);
      if(pag===texto.length-1)$('#hSeguir').textContent=boton;return;}
    cerrar(alSeguir);};
  if($('#hAtras'))$('#hAtras').onclick=()=>{SND.sfx('blip');cerrar(alVolver);};
  $('#hSeguir').focus();
}
