'use strict';
/* =====================================================================
   SERVICE WORKER: hace Polimón instalable y que funcione sin conexión (menos el multijugador).
   - Código y páginas (HTML, JS, CSS): primero la red, para tener siempre lo último; si no hay
     conexión, la copia guardada. Se guardan sin el ?v= para no acumular versiones viejas.
   - Imágenes, sonidos y fuentes: la copia guardada al momento y se refresca por detrás.
   Cada versión publicada (producción, /pre/, /agil/) tiene el suyo y no se pisan: el de
   producción no toca nada de /pre/ ni de /agil/.
   ===================================================================== */
const CACHE='polimon-1';
const BASE=new URL('./',self.location).pathname;

self.addEventListener('install',e=>{self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./'])).catch(()=>{}));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
  await self.clients.claim();})());});

self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),fuentes=/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!fuentes)return;           // multijugador, estadísticas…: directo a la red
  if(u.origin===location.origin){
    if(!u.pathname.startsWith(BASE))return;
    if(/^(pre|agil)\//.test(u.pathname.slice(BASE.length)))return;   // otra versión: no es cosa mía
  }
  const recurso=fuentes||/\.(webp|png|jpe?g|svg|gif|mp3|ogg|wav|woff2?)$/i.test(u.pathname);
  if(recurso){
    e.respondWith(caches.open(CACHE).then(async c=>{
      const hit=await c.match(r);
      const red=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res;}).catch(()=>hit);
      return hit||red;}));
    return;
  }
  const clave=u.origin+u.pathname;   // sin ?v=… ni ?reto=…
  e.respondWith(fetch(r).then(res=>{
      if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(clave,cp));}
      return res;})
    .catch(async()=>(await caches.match(clave))||(r.mode==='navigate'?caches.match(new URL('./',self.location).href):undefined)||Response.error()));
});
