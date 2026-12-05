'use strict';
/* =====================================================================
   PERSONAJES Y HABILIDADES.
   Cada personaje (POL) tiene:
     id       identificador interno (también el nombre de su imagen: img/<id>.webp)
     name     nombre que se ve en el juego (short: versión corta, normalmente igual)
     types    uno o dos tipos (ver tipos.js)
     base     estadísticas base [Vida, Ataque, Defensa, Ataque Esp., Defensa Esp., Velocidad]
     ability  id de su habilidad (ver ABIL justo debajo)
     moves    ids de sus cuatro ataques (ver ataques.js)
     entry    frase al entrar en combate · ko: frase al caer
     legend   1 si es legendario (se desbloquea)
   ===================================================================== */

const ABIL = {
  robustez: {
    n: 'Manual de Resistencia',
    d: 'La primera vez que va a caer, se queda con 1 PS. Venga de donde venga el golpe.'
  },
  estatica: {n:'Niebla gallega',d:'30% de dejar en blanco (paralizar) a quien le ataque cuerpo a cuerpo.'},
  marllamas: {n:'Sin complejos',d:'Con 1/3 de PS o menos, sus ataques Castizo hacen +50%.'},
  competitivo: {
    n: 'Abucheo de Vicálvaro',
    d: 'Si le bajan una estadística o le abuchean, se crece: sube su Ataque Esp.'
  },
  aguante: {n:'Aguante',d:'Cada golpe que recibe le sube la Defensa.'},
  espesura: {n:'Asalto final',d:'Con 1/3 de PS o menos, sus ataques Asamblea hacen +50%.'},
  regeneracion: {
    n: 'Paso al lado',
    d: 'La primera vez que baja de la mitad de PS, se aparta un momento y recupera 1/3.'
  },
  intimidacion: {n:'Llegada triunfal',d:'Al entrar en combate, baja el Ataque del rival.'},
  maletero: {
    n: 'Maletero',
    d: 'La primera vez que un ataque le iba a dejar KO, se mete en un maletero y huye: no recibe el golpe, entra un compañero y él puede volver a salir más tarde (con la mitad de la vida que tenía: el viaje cansa). Si es el último que queda, no tiene escapatoria.'
  },
  torrente: {n:'18 meses',d:'Cuando parece que se va, se crece: con 1/3 de PS o menos, Asamblea +50%.'},
  presion: {n:'Presión',d:'El rival gasta 2 PP por ataque intentando entenderle.'},
  jarron: {
    n: 'Jarrón chino',
    d: 'La primera vez que iba a caer, se convierte en jarrón chino: 2 turnos sin atacar aguantando los golpes, y vuelve con un 30% de vida.'
  },
  chapa: {
    n: 'Dar la chapa',
    d: 'Al final de cada turno le da la chapa al rival: le quita 1/8 de la vida y tiene un 25% de dormirle un turno (nunca dos turnos seguidos).'
  },

  sindicalismo: {
    n: 'Sindicalismo',
    d: 'Quien la ataque cuerpo a cuerpo se topa con un piquete y pierde 1/8 de sus PS.'
  }
};

const PINCH={marllamas:'cas',espesura:'asa',torrente:'asa'};

const PP_IDS=new Set(['feijoo','ayuso','almeida','rajoy','azores']);

const POL = [
  {
    id: 'sanchez',
    name: 'Perro Sanxe',
    short: 'Perro Sanxe',
    types: ['res'],
    base: [94,87,98,53,85,67],
    ability: 'robustez',
    moves: ['peugeot','dondedije','tezanazo','falcon'],
    entry: '«Aquí sigo.»',
    ko: '«Me tomo cinco días para pensarlo.»'
  },

  {
    id: 'feijoo',
    name: 'Núñez Fariña',
    short: 'Núñez Fariña',
    types: ['cas'],
    base: [95,75,90,118,95,65],
    ability: 'estatica',
    moves: ['nisino','derogar','gestion','barco'],
    entry: '«Depende de cómo se mire.»',
    ko: '«Técnicamente, he ganado.»'
  },

  {
    id: 'ayuso',
    name: 'Isabel Libertad',
    short: 'Isabel Libertad',
    types: ['cas'],
    base: [84,76,78,105,100,100],
    ability: 'marllamas',
    moves: ['comunismo','fruta','cana','bocata'],
    entry: '«¡Libertad!»',
    ko: '«Me voy de cañas. Libremente.»'
  },

  {
    id: 'almeida',
    name: 'Carapolla',
    short: 'Carapolla',
    types: ['cas'],
    base: [84,68,70,102,66,92],
    ability: 'competitivo',
    moves: ['obras','m360','calderon','verbena'],
    entry: '«Partido a partido.»',
    ko: '«Partido a partido… y este lo hemos perdido.»'
  },

  {
    id: 'abascal',
    name: 'Santi Reconquista',
    short: 'Santi Reconquista',
    types: ['epi'],
    base: [100,125,100,55,85,35],
    ability: 'aguante',
    moves: ['caballo','publico','derechita','menas'],
    entry: '«¡Por España!»',
    ko: '«¡Culpa de los moros!»'
  },

  {
    id: 'iglesias',
    name: 'Pablo Ex-Coletas',
    short: 'Pablo Ex-Coletas',
    types: ['asa'],
    base: [90,85,80,112,85,120],
    ability: 'espesura',
    moves: ['asaltar','casta','chalet','purga'],
    entry: 'Viene a asaltar los cielos.',
    ko: '«Me corto la coleta. Otra vez.»'
  },

  {
    id: 'yolanda',
    name: 'Yoli Sonrisas',
    short: 'Yoli Sonrisas',
    types: ['asa'],
    base: [112,85,108,118,108,95],
    ability: 'regeneracion',
    moves: ['escucha','sonrisa','jornada','huelga'],
    entry: 'Viene a escuchar.',
    ko: '«Doy un paso al lado.» Sonriendo, eso sí.'
  },

  {
    id: 'puigdemont',
    name: 'Puchi Esteladas',
    short: 'Puchi Esteladas',
    types: ['epi'],
    base: [78,100,66,50,60,90],
    ability: 'maletero',
    moves: ['proces','referendum','segadors','independencia'],
    entry: 'Ha vuelto… de momento.',
    ko: '«Me voy… otra vez.»'
  },

  {
    id: 'rufian',
    name: 'Rufi Impresoras',
    short: 'Rufi Impresoras',
    types: ['asa'],
    base: [85,105,100,79,83,78],
    ability: 'torrente',
    moves: ['zasca','tuit3am','impresora','captura'],
    entry: '«Los derechos no obligan, son las derechas las que obligan.»',
    ko: '«¡Pero si yo solo venía para dieciocho meses!»'
  },

  {
    id: 'rajoy',
    name: 'Mariano Viva el Vino',
    short: 'Mariano Viva el Vino',
    types: ['res'],
    base: [50,65,107,105,107,86],
    ability: 'presion',
    moves: ['alcalde','vecino','plasma','rescate'],
    entry: '«Somos sentimientos y tenemos seres humanos.»',
    ko: '«Me voy al bar.»'
  },

  {
    id: 'azores',
    name: 'José María Azores',
    short: 'José María Azores',
    legend: 1,
    types: ['epi'],
    base: [100,105,100,105,100,105],
    ability: 'chapa',
    moves: ['mesa','catalan','adm','vayase'],
    entry: '«España va bien.»',
    ko: '«Me voy a escribir mis memorias. En tres tomos.»'
  },

  {
    id: 'felipe',
    name: 'Felipe GALzález',
    short: 'Felipe GALzález',
    legend: 1,
    types: ['epi'],
    base: [100,100,100,100,100,100],
    ability: 'jarron',
    moves: ['cambio','otan','giratoria','gato'],
    entry: '«Por el cambio.»',
    ko: '«Me voy a Gas Natural.»'
  },

  {
    id: 'colau',
    name: 'Ada Okupau',
    short: 'Ada Okupau',
    types: ['asa'],
    base: [106,108,131,54,116,20],
    ability: 'sindicalismo',
    moves: ['desahucios','lucha','alquiler','flotilla'],
    entry: '«Esta casa ahora es mía.»',
    ko: '«¡Esto es un desahucio!»'
  }
];

const POLBY=Object.fromEntries(POL.map(p=>[p.id,p]));

const LV=50;

const F82=['rosa','ave','votos','hijo'];

// Forma Rompecorazones de Azores: «Afeitar el bigote» pasa a ser «500 abdominales»
const PLAYA={mesa:'abdominales',catalan:'espana',adm:'euro'}; // ataques que cambian en la forma Rompecorazones (Váyase se queda)

// Legendarios: cómo se desbloquea cada uno (en este orden)
//   pista: lo que se ve en la carta bloqueada · gana(equipo): ¿esta victoria lo desbloquea?
const LEGENDS=[
  {id:'felipe',pista:'Llega al debate final de la gira… y prepárate para una sorpresa.',gana:(eq,B)=>!!(B&&B.jefeFelipe),
    hoja:'Hay un expresidente esperando su momento. <b>Llega al debate final de la gira</b> y gánale cuando aparezca… porque va a aparecer.',
    nuevo:'Jarrón chino, OTAN, Isidoro… y una chaqueta de pana que lo cambia todo.'},
  {id:'azores',pista:'Gana un combate con Felipe GALzález en tu equipo… y prepárate para lo que venga después.',gana:(eq,B)=>!!(B&&B.jefe),
    hoja:'Otro expresidente espera su turno, y solo sale si le provocan. <b>Gana un combate con Felipe GALzález en tu equipo</b>… y prepárate para lo que venga después. Para desbloquearlo tendrás que ganarle con lo que te quede.',
    nuevo:'Una chapa interminable, el catalán en la intimidad… y un bigote que no va a durar mucho.'}
];
let UNL={};for(const L of LEGENDS){UNL[L.id]=false;try{UNL[L.id]=localStorage.getItem(KEY('legend-'+L.id))==='1';}catch(_){}}

// isLocked está en progreso.js (también bloquea a los normales que aún no tienes)

