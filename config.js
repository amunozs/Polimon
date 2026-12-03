'use strict';
/* =====================================================================
   CONFIGURACIÓN GENERAL DE POLIMÓN
   Ajustes que cambian el comportamiento sin tocar el resto del código.
   ===================================================================== */
const CONFIG = {
  // Cámbiala al publicar imágenes nuevas: obliga a los móviles a descargarlas otra vez.
  version: '2026-12-02',

  // Botón de «Invítame a un café» (preparado, todavía no se muestra)
  cafe: {
    activo: false,
    texto: '☕ Invítame a un café',
    url: ''
  },

  // Modo online. turn: dirección del Worker de Cloudflare que da los servidores de reenvío
  // (servidor/turn/worker.js). Hace falta para jugar cuando un móvil va con datos (4G/5G). Vacío = sin TURN propio.
  online: {
    turn: 'https://polimon-turn.alvaromunoz93.workers.dev'
  },

  // Rival: 'facil' (ataca al azar, para jugadores casuales) o 'listo' (calcula y cambia de polímon).
  rival: 'facil',

  // Estadísticas anónimas con GoatCounter (sin cookies ni datos personales).
  // codigo: el nombre de tu cuenta (https://<codigo>.goatcounter.com). Solo cuenta en el dominio indicado,
  // así que preproducción y las pruebas en tu ordenador no ensucian los datos.
  analitica: {
    activo: true,
    codigo: 'amunozs',
    dominio: 'amunozs.github.io'
  },

  // 'web' o 'android'. Sirve para ocultar cosas según dónde se publique
  // (por ejemplo, enlaces de pago, que Google Play regula de forma estricta).
  plataforma: 'web'
};

// Entorno: se detecta solo. 'pre' si la dirección contiene /pre/ o /agil/ (rama de prueba); 'prod' en el resto.
const RAMA_PRUEBA = /\/agil(\/|$)/.test(location.pathname) ? 'agil' : null;
const ENTORNO = RAMA_PRUEBA || /\/pre(\/|$)/.test(location.pathname) ? 'pre' : 'prod';

// Clave de guardado: en preproducción (y en la rama de prueba) las partidas van aparte.
const KEY = k => (RAMA_PRUEBA ? 'polimon-' + RAMA_PRUEBA + '-' : ENTORNO === 'pre' ? 'polimon-pre-' : 'polimon-') + k;

// ¿Se mandan estadísticas desde aquí? Solo en producción y en el dominio público.
const ANALITICA_ON = CONFIG.analitica.activo && !!CONFIG.analitica.codigo && ENTORNO === 'prod' && location.hostname === CONFIG.analitica.dominio;
