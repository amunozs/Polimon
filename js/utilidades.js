'use strict';
/* =====================================================================
   UTILIDADES: funciones pequeñas que usa todo el juego.
   ===================================================================== */

const IMG=id=>`img/${id}.webp?v=${CONFIG.version}`;
const monImg=m=>IMG(m.pana?'felipe82':m.playa?'azores-playa':m.p.id);
const $=s=>document.querySelector(s);
const rnd=n=>Math.floor(Math.random()*n);           // azar de la presentación (animaciones, textos)
// Azar del MOTOR: en el modo online los dos móviles usan la misma semilla y sacan los mismos números.
let azar=Math.random;
const rndE=n=>Math.floor(azar()*n);
function semilla(a){a=a>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
function eff(atk,defTypes){if(!atk)return 1;return defTypes.reduce((m,d)=>m*((CHART[atk]||{})[d]??1),1);}
function calcStats(b){const f=x=>Math.floor((2*x+31)*LV/100);return{hp:f(b[0])+LV+10,atk:f(b[1])+5,def:f(b[2])+5,spa:f(b[3])+5,spd:f(b[4])+5,spe:f(b[5])+5};}
function c1(p){return TYPES[p.types[0]].c;}
function chipHTML(t){return `<span class="chip" style="--tc:${TYPES[t].c}">${TYPES[t].e} ${TYPES[t].n}</span>`;}
function effTxt(e){return e===0?'×0':e===.25?'×¼':e===.5?'×½':e===.8?'×0,8':e===2?'×2':e===4?'×4':'';}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
const avs=p=>`<div class="avs" style="--c1:${c1(p)}66"><img src="${IMG(p.id)}" alt=""></div>`;


/* ---------- Estadísticas anónimas (GoatCounter) ---------- */
// evento('victoria') → aparece en tu panel como «evento/victoria».
function evento(nombre){
  if(!ANALITICA_ON)return;
  try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:'evento/'+nombre,title:nombre,event:true});}catch(_){}
}
