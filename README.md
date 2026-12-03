# Polimón

Juego de combates por turnos, al estilo de los RPG de criaturas, con políticos españoles en clave de humor. Edición generales 29-N.

- **Jugar (producción):** https://amunozs.github.io/Polimon/
- **Preproducción (pruebas):** https://amunozs.github.io/Polimon/pre/

Parodia sin afiliación política. Todo es humor.

---

## Abrirlo en tu ordenador

No hace falta instalar nada: haz **doble clic en `index.html`** y se abre en el navegador.

## Estructura

```
index.html              estructura de la página (pantallas y botones)
config.js               ajustes generales: versión, rival fácil o listo, botón de café, plataforma
css/
  base.css              colores, tipografía, pantalla de selección
  combate.css           plató, personajes, barras, mensajes, bocadillos, efectos
  pantallas.css         inicio, legendarios, desbloqueo, fichas y final
js/
  datos/                ← lo que más se toca
    tipos.js            tipos y tabla de eficacias
    personajes.js       personajes, habilidades, frases de entrada y KO
    ataques.js          ataques (nombre, tipo, potencia, descripción, frase…)
    piques.js           diálogos entre rivales
    textos.js           titulares, onomatopeyas, folios, tuits…
  utilidades.js         funciones pequeñas comunes
  motor/
    combate.js          daño, turnos, estados, cambios, KO
    especiales.js       borrachera de Isabel, Resistencia de Sanxe, Chaqueta de pana, Culpar a los menas,
                        y lo de José María Azores (Dar la chapa, Afeitar el bigote con el plató
                        del PP, Catalán en la intimidad, Váyase y armas de destrucción masiva)
    ia.js               cómo juega la máquina (rival fácil y rival listo)
  presentacion/
    sonido.js           música y efectos (sintetizados, sin ficheros de audio)
    animaciones.js      piezas de animación y FX de cada ataque
    interfaz.js         mensajes, bocadillos, barras y botones del combate
    pantallas.js        inicio, selección, fichas, flujo del combate y final
    progreso.js         votos, retos y fichajes para conseguir personajes (1 jugador)
    tutorial.js         el primer combate guiado con Perro Sanxe
    menus.js            menú de 1 jugador: gira, torneo, debate rápido y Polidex
  inicio.js             conecta los botones y arranca (en pre, botón para desbloquear legendarios)
  qr.js                 dibuja el QR del enlace de reto
img/                    personajes (<id>.webp, 320×320 con fondo transparente)
img/retro/              fotos del montaje de 1982 y logos de los platós del PSOE y del PP
pruebas/                simulaciones automáticas (ver abajo)
```

Los ficheros se cargan en ese orden desde `index.html`. Todos comparten las mismas variables globales (es JavaScript «de toda la vida», sin módulos ni compilación), así que una función de un fichero se puede usar desde otro.

## Cambios habituales

**Cambiar una frase de entrada o de KO:** `js/datos/personajes.js`, busca el personaje y cambia `entry` o `ko`.

**Cambiar el nombre, la potencia o la frase de un ataque:** `js/datos/ataques.js`, busca su clave (por ejemplo `zasca:`).

**Añadir o cambiar un pique:** `js/datos/piques.js`. La clave son los dos ids en orden alfabético separados por `|`, por ejemplo `'iglesias|sanchez'`.

**Cambiar la imagen de un personaje:** sustituye `img/<id>.webp` y cambia `version` en `config.js` para que los móviles no se queden con la antigua.

**Versiones nuevas en el móvil:** al publicar, cada `.js` y `.css` lleva `?v=<commit>`. Como GitHub guarda `index.html` unos minutos en caché, el juego pregunta al abrirse (y al volver a la pestaña) por la página sin caché; si hay otra versión, recarga solo. Nunca lo hace a mitad de un combate o de un reto (`comprobarVersion` en `js/inicio.js`).

### Añadir un personaje nuevo

1. Imagen en `img/<id>.webp` (cuadrada, fondo transparente).
2. Su ficha en `POL` dentro de `js/datos/personajes.js` (copia otra y cambia los datos). Si tiene una habilidad nueva, añádela a `ABIL` en el mismo fichero.
3. Sus ataques en `js/datos/ataques.js`. Las mecánicas que ya existen (`drain`, `multi`, `recoil`, `eff`…) se reutilizan copiando un ataque parecido.
4. Opcional:
   - animación propia en `FX` dentro de `js/presentacion/animaciones.js` (misma clave que el ataque; si no tiene, el ataque funciona igual sin animación);
   - grito en `CRY` y sonido del ataque en `MOVE` dentro de `js/presentacion/sonido.js`;
   - piques en `js/datos/piques.js`.
5. Prueba con `pruebas/equilibrio.py` que no queda ni muy fuerte ni muy flojo (lo normal: entre el 43% y el 60%).

**Cambiar la dificultad:** `config.js` → `rival`. Con `'facil'` la máquina ataca al azar (descarta los ataques que no afectan y curarse con la vida llena), nunca cambia de polímon por gusto y, si le eliminan uno, saca otro al azar. Con `'listo'` vuelve el rival que calcula daños y cambia cuando le conviene.

## Progreso: conseguir personajes (1 jugador)

- En 1 jugador hay un menú propio (`js/presentacion/menus.js`): **🗺️ Gira electoral** (10 paradas en orden con el rival a la vista; al ganar una por primera vez, su protagonista se une a tu equipo), **🏆 Torneo** (3 rondas seguidas, se abre con 6 políticos; copa y 300 votos), **⚡ Debate rápido** y **📖 Polidex** (los que no has visto salen como «???», como en la Pokédex). En la selección de equipo solo salen los tuyos.
- Se empieza solo con Perro Sanxe. El primer combate es un **tutorial** guiado contra Pablo Ex-Coletas (flojito, no se puede perder) que explica la pantalla, los ataques y los tipos. Al ganarlo se eligen 2 de 3 iniciales (Isabel Libertad, Yoli Sonrisas y Puchi Esteladas) y desde ahí los combates son siempre 3 contra 3.
- Cada combate da **votos** (100 por ganar, +50 sin perder a nadie, +20 por súper eficaz hasta 3, +50 con racha de 3 o más; 30 si pierdes).
- Cada político se consigue **con su reto** o **pagando votos** (300 a 1.000). Los retos van sumando de combate en combate («7 de 12 súper eficaces»). Todo está en `js/presentacion/progreso.js` → `RETOS`.
- Dificultad: el rival empieza atacando al azar y, cuantos más políticos tienes, más combates son contra el rival que calcula (hasta 6 de cada 10).
- Felipe aparece al tener 8 políticos y ganar un combate; Azores sigue igual (sale por sorpresa al ganar con Felipe).
- En 2 jugadores están todos los políticos normales, para que cualquiera pueda jugar con un amigo.
- Quien ya jugaba antes (tenía un legendario o había tocado el ritmo o el sonido) empieza con todo abierto.
- Se guarda en el navegador (`polimon-progreso`). En pre hay botones para empezar de cero y darse votos.

## Modo online (retar a un amigo)

Botón **👥 Retar** en la elección de equipo (no hace falta elegir equipo antes): crea una sala y enseña un QR y un enlace (`?reto=CÓDIGO`). Quien lo abre ve «¡Te han retado!» y pulsa «¡Aceptar reto!»; a quien reta le sale «¡Reto aceptado!». Entonces los dos eligen equipo, pulsan «¡Listo!» y empieza el combate.

- Sin servidor propio: los móviles se encuentran con el servicio público gratuito de PeerJS y luego hablan directamente (WebRTC).
- Los dos móviles ejecutan el mismo combate con la misma semilla; solo viajan las decisiones (ataque o cambio, relevo tras un KO y carpeta de Gestión). Antes del combate viajan también la aceptación del reto y los equipos. El motor usa `azar()`/`rndE()` para su azar; las animaciones usan `Math.random()`/`rnd()` y no cuentan.
- Al pulsar «Retar» sale un QR grande (`js/qr.js`) para que un amigo que está al lado lo escanee con la cámara, además del enlace para compartir.
- Saltar texto en el online: un mensaje solo se salta cuando tocan los dos (cada uno ve si el otro ya ha tocado); si no, va a su ritmo normal.
- Cada mensaje empieza a la vez en los dos móviles: el que va más rápido espera al otro (como mucho 5 s). Los mensajes se cuentan desde el último punto de encuentro, así que no importa lo que haya jugado antes cada uno.
- Los dos ven el combate a la vez: durante el combate online la velocidad es siempre «Normal», no se saltan textos tocando y, antes de cada ataque, cambio y final de turno, cada móvil espera a que el otro llegue al mismo punto (puntos de encuentro; si el otro no llega en 6 s, sigue).
- Con datos (4G/5G) la operadora impide la conexión directa entre móviles. Para eso hay un servidor de reenvío (TURN) de Cloudflare: el juego pide credenciales temporales a un Worker (`servidor/turn/worker.js`) cuya dirección va en `config.js` → `online.turn`. Si está vacío o falla, se usa lo de PeerJS (que con datos suele fallar). Gratis hasta 1.000 GB al mes.
  - Está montado en la cuenta de Cloudflare de Álvaro: Worker `polimon-turn` (`https://polimon-turn.alvaromunoz93.workers.dev`, `/estado` muestra el consumo del mes) y app TURN `polimon`. Frenos: deja de dar credenciales al pasar de `LIMITE_GB` (100) en el mes, credenciales de 2 h, 20 por IP y hora. Lo gratis son 1.000 GB al mes.
  - Para volver a montarlo: en Cloudflare, **Realtime → TURN Server → Create** (apunta el *Turn Token ID* y el *API Token*). Luego **Workers & Pages → Create → Hello World**, nombre `polimon-turn`, pega `servidor/turn/worker.js` y despliega. En **Settings → Variables and Secrets** añade `TURN_KEY_ID` y `CF_ACCOUNT_ID` (texto) y los secretos `TURN_KEY_API_TOKEN` y `CF_API_TOKEN` (token con «Account Analytics: Read»). La dirección del Worker (`https://polimon-turn.<tu-cuenta>.workers.dev`) va en `config.js`.
  - Solo atiende a las webs de la lista `ORIGENES` del Worker (amunozs.github.io y polimon.es); para otra, añádela ahí o en la variable `ORIGENES_EXTRA`.
- Código: `js/online.js`. Para probarlo en un solo navegador: `?local=1`.
- Pruebas: `python3 pruebas/online.py [combates]` (canal local) o con `--real` (PeerJS por internet). En GitHub se lanzan solas con cada cambio en `pre` (pestaña Actions, «Prueba online»).
- Para quitarlo: borrar `js/online.js` y `js/qr.js`, sus `<script>` y el botón `btnReto` de `index.html`.

## Entornos

| Rama   | Dirección                                   | Uso |
|--------|---------------------------------------------|-----|
| `pre`  | https://amunozs.github.io/Polimon/pre/       | probar cambios (sale una etiqueta **PRE** naranja) |
| `main` | https://amunozs.github.io/Polimon/           | la que se comparte |

- Cada push a una de las dos ramas publica la web automáticamente (`.github/workflows/publicar.yml`).
- Requisito (una vez): *Settings → Pages → Source → GitHub Actions*.
- En preproducción las partidas guardadas (desbloqueos, sonido, ritmo) van aparte de las de producción.
- Para pasar a producción: fusionar `pre` en `main`.

## Pruebas automáticas

Necesitan Python y Playwright (`pip install playwright && playwright install chromium`).

- `python3 pruebas/equilibrio.py` — miles de combates IA contra IA; muestra el % de victorias de cada personaje.
- `python3 pruebas/partida_real.py` — 4 combates completos a velocidad real, con animaciones; avisa de errores.
- `python3 pruebas/dificultad.py` — cuánto gana un jugador humano típico contra la máquina.

## Estadísticas

El juego puede contar visitas y partidas de forma anónima con [GoatCounter](https://www.goatcounter.com/) (sin cookies ni datos personales). Se configura en `config.js` → `analitica` y solo cuenta en producción (`amunozs.github.io`). Eventos que se registran:

- `evento/partida-empezada`, `evento/victoria`, `evento/derrota`
- `evento/personaje/<id>` por cada personaje elegido
- `evento/felipe-desbloqueado`, `evento/azores-desbloqueado`
- `evento/jefe-azores` (aparece Azores al ganar con Felipe), `evento/jefe-azores-ganado`, `evento/jefe-azores-perdido`

## Pendiente para Android

- Las fuentes se cargan de Google Fonts; para que la app funcione sin conexión habrá que incluirlas en el proyecto.
- El botón de «Invítame a un café» está preparado en `config.js` (`cafe`), apagado por ahora. Revisar las normas de pagos de Google Play antes de activarlo en la app (`plataforma: 'android'`).

## Material de terceros

Las fotos de `img/retro/azores-conbigote.webp`, `img/retro/azores-sinbigote.webp` y `img/retro/azores-playa1..5.webp` (transición de «Afeitar el bigote»; algunas conservan la marca de agua de su origen) se usan en tono de parodia; si algún titular de derechos lo pide, se retiran.

El generador de QR (`js/qr.js`) es «QRCode for JavaScript» de Kazuhiko Arase, con licencia MIT.

Las fotos de `img/retro/` y los logos del PSOE y del PP se usan en tono de parodia. Si algún titular de derechos lo pide, se retiran sin más.
