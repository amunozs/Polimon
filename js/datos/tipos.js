'use strict';
/* =====================================================================
   TIPOS: nombre, emoji y color de cada tipo, y la tabla de eficacias.
   CHART[atacante][defensor] = multiplicador (2 súper eficaz, .5 poco eficaz, 0 no afecta).
   Lo que no aparece en la tabla vale ×1.
   ===================================================================== */

// Cuatro tipos: tres que se ganan en triángulo (como piedra, papel o tijera) y uno neutro.
//   🐎 Épico gana a ✊ Asamblea: mientras la asamblea vota si hay que votar, el de la épica ya ha cargado a caballo.
//   ✊ Asamblea gana a 🍺 Castizo: la asociación de vecinos le para las obras y le cierra la terraza.
//   🍺 Castizo gana a 🐎 Épico: con una caña y unas bravas, la épica se desinfla.
//   🛡️ Resistencia no gana ni pierde contra nadie, pero aguanta un poco más los golpes (×0,8).
const TYPES = {
  epi: {n:'Épico',e:'🐎',c:'#c99766'},
  asa: {n:'Asamblea',e:'✊',c:'#7dbb62'},
  cas: {n:'Castizo',e:'🍺',c:'#f08457'},
  res: {n:'Resistencia',e:'🛡️',c:'#a7b1c4'}
};

const CHART = {
  epi: {asa:2,cas:.5,res:.8},
  asa: {cas:2,epi:.5,res:.8},
  cas: {epi:2,asa:.5,res:.8},
  res: {res:.8}
};

const SN={atk:'Ataque',def:'Defensa',spa:'Ataque Esp.',spd:'Defensa Esp.',spe:'Velocidad'};

const ART={atk:'el',def:'la',spa:'el',spd:'la',spe:'la'};

const STLBL={par:['EN BLANCO','#c99a1a'],brn:['QUEMADO','#d2492f'],slp:['SIESTA','#6c6577'],frz:['DE PIEDRA','#3e9fb3']};
