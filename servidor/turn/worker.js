/* =====================================================================
   SERVICIO TURN DE POLIMÓN (Cloudflare Worker)

   Para qué sirve: cuando un móvil va con datos (4G/5G), la operadora no deja
   que el otro móvil le conecte directamente. Entonces los mensajes del combate
   pasan por un servidor de reenvío (TURN) de Cloudflare.

   Este Worker entrega al juego credenciales temporales (24 h) para ese servidor.
   La clave secreta se queda aquí, en Cloudflare, y nunca llega al navegador.
   Solo responde a las webs de ORIGENES, así que otras páginas no pueden gastar la cuota.

   Variables que hay que poner en Cloudflare (Worker → Settings → Variables and Secrets):
     TURN_KEY_ID         (texto)   el «Turn Token ID» de la app TURN
     TURN_KEY_API_TOKEN  (secreto) el «API Token» de la app TURN
     ORIGENES_EXTRA      (opcional) más webs permitidas, separadas por comas
   ===================================================================== */

const ORIGENES = [
  'https://amunozs.github.io',
  'https://polimon.es',
  'https://www.polimon.es'
];

export default {
  async fetch(req, env) {
    const origen = req.headers.get('Origin') || '';
    const permitidos = ORIGENES.concat((env.ORIGENES_EXTRA || '').split(',').map(s => s.trim()).filter(Boolean));
    const ok = permitidos.includes(origen);
    const cabeceras = {
      'Access-Control-Allow-Origin': ok ? origen : 'null',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabeceras });
    if (!ok) return new Response('{"error":"origen no permitido"}', { status: 403, headers: cabeceras });

    const r = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`,
      {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${env.TURN_KEY_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ttl: 86400 })
      }
    );
    if (!r.ok) return new Response('{"error":"cloudflare"}', { status: 502, headers: cabeceras });
    const datos = await r.json();
    // Los navegadores bloquean el puerto 53: se quitan esas direcciones
    const iceServers = (datos.iceServers || []).map(s => {
      const urls = [].concat(s.urls).filter(u => !/:53(\?|$)/.test(u));
      return { ...s, urls };
    }).filter(s => s.urls.length);
    return new Response(JSON.stringify({ iceServers }), { headers: cabeceras });
  }
};
