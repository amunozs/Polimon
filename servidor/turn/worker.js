/* =====================================================================
   SERVICIO TURN DE POLIMÓN (Cloudflare Worker)

   Para qué sirve: cuando un móvil va con datos (4G/5G), la operadora no deja
   que el otro móvil le conecte directamente. Entonces los mensajes del combate
   pasan por un servidor de reenvío (TURN) de Cloudflare.

   Este Worker entrega al juego credenciales temporales para ese servidor.
   La clave secreta se queda aquí, en Cloudflare, y nunca llega al navegador.

   Frenos para que nunca haya cobros (lo gratis son 1.000 GB al mes):
   1. Si el consumo del mes pasa de LIMITE_GB, deja de dar credenciales hasta el mes siguiente.
      Si no puede comprobar el consumo, tampoco las da (mejor sin online con datos que con sorpresas).
   2. Las credenciales duran 2 horas: si salta el freno, en 2 h deja de funcionar lo repartido.
   3. Cada dirección IP puede pedir como mucho POR_IP_HORA credenciales por hora.
   4. Solo responde a las webs de ORIGENES.

   Variables en Cloudflare (Worker → Settings → Variables and Secrets):
     TURN_KEY_ID         (texto)    el «Turn Token ID» de la app TURN
     TURN_KEY_API_TOKEN  (secreto)  el «API Token» de la app TURN
     CF_ACCOUNT_ID       (texto)    el identificador de la cuenta de Cloudflare
     CF_API_TOKEN        (secreto)  token de API con permiso «Account Analytics: Read» (solo lectura)
     LIMITE_GB           (opcional) por defecto 100
     ORIGENES_EXTRA      (opcional) más webs permitidas, separadas por comas
   ===================================================================== */

const ORIGENES = [
  'https://amunozs.github.io',
  'https://polimon.es',
  'https://www.polimon.es'
];
const DURACION = 2 * 3600;   // segundos que valen las credenciales
const POR_IP_HORA = 20;      // credenciales por IP y hora
const CONSUMO_CADA = 600;    // cada cuánto (s) se vuelve a mirar el consumo del mes

const json = (o, status, cab) => new Response(JSON.stringify(o), { status, headers: cab });

// Contadores pequeños guardados en la caché del Worker (aproximados, pero suficientes)
async function leerCache(clave) {
  const r = await caches.default.match('https://polimon-turn.interno/' + clave);
  return r ? r.json() : null;
}
async function guardarCache(clave, valor, segundos) {
  await caches.default.put('https://polimon-turn.interno/' + clave,
    new Response(JSON.stringify(valor), { headers: { 'Cache-Control': 'max-age=' + segundos } }));
}

// GB de TURN gastados este mes (consulta a las estadísticas de Cloudflare, guardada 10 min)
async function consumoMesGB(env) {
  const hoy = new Date();
  const mes = hoy.toISOString().slice(0, 7);
  const guardado = await leerCache('consumo-' + mes);
  if (guardado && Date.now() - guardado.t < CONSUMO_CADA * 1000) return guardado.gb;
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `query($cuenta: string!, $desde: Date!, $hasta: Date!) { viewer { accounts(filter: { accountTag: $cuenta }) {
        callsTurnUsageAdaptiveGroups(filter: { date_geq: $desde, date_leq: $hasta }, limit: 1) { sum { egressBytes ingressBytes } } } } }`,
      variables: { cuenta: env.CF_ACCOUNT_ID, desde: mes + '-01', hasta: hoy.toISOString().slice(0, 10) }
    })
  });
  if (!r.ok) throw new Error('estadisticas ' + r.status);
  const d = await r.json();
  if (d.errors && d.errors.length) throw new Error('estadisticas: ' + d.errors[0].message);
  const filas = d.data.viewer.accounts[0].callsTurnUsageAdaptiveGroups;
  const bytes = filas.length ? (filas[0].sum.egressBytes || 0) + (filas[0].sum.ingressBytes || 0) : 0;
  const gb = bytes / 1e9;
  await guardarCache('consumo-' + mes, { t: Date.now(), gb }, CONSUMO_CADA);
  return gb;
}

export default {
  async fetch(req, env) {
    const origen = req.headers.get('Origin') || '';
    const permitidos = ORIGENES.concat((env.ORIGENES_EXTRA || '').split(',').map(s => s.trim()).filter(Boolean));
    const ok = permitidos.includes(origen);
    const cab = {
      'Access-Control-Allow-Origin': ok ? origen : 'null',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cab });

    const url = new URL(req.url);
    // Para revisar el estado a mano: /estado (no da credenciales)
    if (url.pathname === '/estado') {
      try {
        const gb = await consumoMesGB(env);
        return json({ consumoGB: +gb.toFixed(3), limiteGB: Number(env.LIMITE_GB || 100) }, 200, cab);
      } catch (e) { return json({ error: String(e.message || e) }, 500, cab); }
    }

    if (!ok) return json({ error: 'origen no permitido' }, 403, cab);

    // Límite por IP
    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const hora = Math.floor(Date.now() / 3600e3);
    const claveIp = `ip-${hora}-${ip}`;
    const usadas = (await leerCache(claveIp)) || 0;
    if (usadas >= POR_IP_HORA) return json({ error: 'demasiadas peticiones' }, 429, cab);
    await guardarCache(claveIp, usadas + 1, 3600);

    // Freno por consumo
    try {
      const gb = await consumoMesGB(env);
      if (gb >= Number(env.LIMITE_GB || 100)) return json({ error: 'limite del mes' }, 503, cab);
    } catch (e) {
      return json({ error: 'no se pudo comprobar el consumo' }, 503, cab);
    }

    const r = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`,
      {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: DURACION })
      }
    );
    if (!r.ok) return json({ error: 'cloudflare' }, 502, cab);
    const datos = await r.json();
    // Los navegadores bloquean el puerto 53: se quitan esas direcciones
    const iceServers = (datos.iceServers || []).map(s => {
      const urls = [].concat(s.urls).filter(u => !/:53(\?|$)/.test(u));
      return { ...s, urls };
    }).filter(s => s.urls.length);
    return json({ iceServers }, 200, cab);
  }
};
