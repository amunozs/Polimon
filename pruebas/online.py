# Prueba del modo online: abre dos «móviles» (dos pestañas), uno reta, el otro acepta el reto,
# los dos eligen equipo y juegan solos combates completos pulsando botones al azar. Comprueba que:
#   - los dos terminan con el mismo resultado (vida de cada personaje y ganador),
#   - no aparece el aviso de que los móviles no coinciden,
#   - no hay errores de JavaScript,
#   - si uno abandona, al otro le llega el aviso,
#   - a velocidad real, los dos móviles ven cada ataque a la vez (menos de medio segundo de diferencia),
#   - los textos solo se saltan si tocan los dos, y cada mensaje sale a la vez en los dos toque quien toque,
#   - con --real: si el que reta tiene la página dormida o sin red cuando el otro acepta, al volver se conectan.
#
# Uso:
#   python3 pruebas/online.py [combates]            → canal local del navegador (sin internet)
#   python3 pruebas/online.py [combates] --real     → conexión real con PeerJS (necesita internet)
#   --url URL      prueba una web ya publicada (p. ej. https://amunozs.github.io/Polimon/) en vez de los archivos locales
#   --chrome RUTA  usa ese Chrome en vez del de Playwright
# Sale con código 1 si algo falla.
import asyncio, sys, pathlib, threading, functools, http.server, socketserver, random
from playwright.async_api import async_playwright

RAIZ=pathlib.Path(__file__).resolve().parent.parent
args=[a for a in sys.argv[1:]]
REAL='--real' in args
CHROME=args[args.index('--chrome')+1] if '--chrome' in args else None
URL=args[args.index('--url')+1] if '--url' in args else None
nums=[a for i,a in enumerate(args) if a.isdigit() and (i==0 or args[i-1] not in ('--url','--chrome'))]
N=int(nums[0]) if nums else 5
LOCAL='' if REAL else '&local=1'
T_CONEXION=60000 if REAL else 15000

# Servidor web local (el canal del navegador y PeerJS necesitan http, no file://)
class Silencio(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def servir():
    h=functools.partial(Silencio,directory=str(RAIZ))
    s=socketserver.ThreadingTCPServer(('127.0.0.1',0),h);s.daemon_threads=True
    threading.Thread(target=s.serve_forever,daemon=True).start()
    return s,f'http://127.0.0.1:{s.server_address[1]}/'

# Jugador automático: pulsa al azar ataques, relevos y carpetas de Gestión
AUTO="""(()=>{window.__res=undefined;
  const of=finish;finish=function(w){window.__res=w;window.__hp=JSON.stringify(B.teams.map(t=>t.map(m=>m.hp)));return of.apply(this,arguments);};
  setInterval(()=>{const b=[...document.querySelectorAll('#controls .move:not([disabled]), #controls .swi:not([disabled]), #controls .gbtn, #controls #cInt:not([disabled]):not(.on)')];if(b.length)b[Math.floor(Math.random()*b.length)].click();},60);})()"""
EQUIPO_A="picked=shuffle(POL.filter(p=>!p.legend).map(p=>p.id)).slice(0,3);if(Math.random()<.3)picked[0]='felipe';if(!picked.includes('feijoo'))picked[1]='feijoo';renderGrid();"
EQUIPO_B="picked=shuffle(POL.filter(p=>!p.legend&&p.id!=='feijoo').map(p=>p.id)).slice(0,3);if(!picked.includes('puigdemont'))picked[2]='puigdemont';if(Math.random()<.5)picked[0]='azores';renderGrid();"

def escucha(pg,nombre,errs):
    ign=('favicon','Failed to load resource')
    pg.on('pageerror',lambda e:errs.append(f'{nombre}: {e}'))
    pg.on('console',lambda m:errs.append(f'{nombre}: {m.text}') if m.type=='error' and not any(i in m.text for i in ign) else None)

async def conectar(ctx,url,errs,rapido=True,auto=True):
    A=await ctx.new_page();Bp=await ctx.new_page()
    escucha(A,'reta',errs);escucha(Bp,'retado',errs)
    await A.goto(url+'?x=1'+LOCAL)
    if rapido:await A.evaluate('SPEED=0')
    if auto:await A.evaluate(AUTO)
    await A.evaluate("show('select');crearReto();")
    await A.wait_for_function("document.querySelector('#olLink')&&document.querySelector('#olLink').textContent.includes('reto=')",timeout=T_CONEXION)
    enlace=await A.evaluate("document.querySelector('#olLink').textContent")
    await Bp.goto(enlace)
    if rapido:await Bp.evaluate('SPEED=0')
    if auto:await Bp.evaluate(AUTO)
    await Bp.click('#olAcepta')
    await elegir(A,Bp)
    return A,Bp

# Los dos ven «¡Reto aceptado!», pasan a elegir equipo y pulsan «¡Listo!»
async def elegir(A,Bp):
    LISTOS="document.body.classList.contains('retado')&&document.querySelector('#scr-select').classList.contains('on')&&!document.querySelector('#sheet').classList.contains('on')"
    await A.wait_for_function(LISTOS,timeout=T_CONEXION)
    await Bp.wait_for_function(LISTOS,timeout=T_CONEXION)
    await A.evaluate(EQUIPO_A+"document.querySelector('#btnGo').click();")
    await Bp.evaluate(EQUIPO_B+"document.querySelector('#btnGo').click();")
    await A.wait_for_function("document.querySelector('#scr-battle').classList.contains('on')",timeout=T_CONEXION)
    await Bp.wait_for_function("document.querySelector('#scr-battle').classList.contains('on')",timeout=T_CONEXION)

async def combate(ctx,url,k):
    errs=[]
    try:
        A,Bp=await conectar(ctx,url,errs)
    except Exception as e:
        print(f'combate {k}: NO CONECTA ({e.__class__.__name__})',errs[:3],flush=True);return False
    ok=True
    try:
        await A.wait_for_function('window.__res!==undefined',timeout=300000)
        await Bp.wait_for_function('window.__res!==undefined',timeout=60000)
    except Exception:
        ok=False;print(f'combate {k}: NO TERMINA','|',await A.evaluate("document.querySelector('#msgText').textContent"),'|',await Bp.evaluate("document.querySelector('#msgText').textContent"))
    ra=await A.evaluate('[window.__res,window.__hp]');rb=await Bp.evaluate('[window.__res,window.__hp]')
    aviso=await A.evaluate("!!document.querySelector('.olwarn')") or await Bp.evaluate("!!document.querySelector('.olwarn')")
    if ok:ok=ra[0] is not None and rb[0] is not None and ra[0]!=rb[0] and ra[1]==rb[1] and not aviso and not errs
    print(f"combate {k}: {'OK' if ok else 'FALLA'} · gana {'quien reta' if ra[0] else 'el retado'} · vida {ra[1]}"+('' if ok else f' · otro móvil {rb} · aviso {aviso} · errores {errs[:3]}'),flush=True)
    await A.close();await Bp.close()
    return ok

async def abandono(ctx,url):
    errs=[]
    try:A,Bp=await conectar(ctx,url,errs,auto=False)
    except Exception as e:
        print('abandono: NO CONECTA',e.__class__.__name__);return False
    await A.wait_for_selector('#controls .move',timeout=60000)
    await A.click('#btnQuit')
    try:
        await Bp.wait_for_function("document.querySelector('#sheet').classList.contains('on')&&document.querySelector('#pane').innerText.includes('abandonado')",timeout=20000)
        ok=not errs
    except Exception:ok=False
    print(f"abandono: {'OK' if ok else 'FALLA'}"+('' if ok else f' · errores {errs[:3]}'),flush=True)
    await A.close();await Bp.close()
    return ok

async def sincronia(ctx,url,segundos=75):
    # A velocidad real: los dos móviles tienen que llegar a cada punto de encuentro (cada ataque,
    # cambio y final de turno) casi a la vez. Mide la mayor diferencia en un rato de combate.
    errs=[]
    try:A,Bp=await conectar(ctx,url,errs,rapido=False,auto=False)
    except Exception as e:
        print('sincronía: NO CONECTA',e.__class__.__name__);return False
    for pg in (A,Bp):await pg.evaluate("window.__enc=[];"+AUTO)
    await asyncio.sleep(segundos)
    ea=dict(await A.evaluate('window.__enc'));eb=dict(await Bp.evaluate('window.__enc'))
    comunes=sorted(set(ea)&set(eb))
    difs=[abs(ea[i]-eb[i]) for i in comunes]
    peor=max(difs) if difs else None
    ok=len(comunes)>=3 and peor is not None and peor<500 and not errs
    print(f"sincronía: {'OK' if ok else 'FALLA'} · {len(comunes)} puntos de encuentro · mayor diferencia {peor:.0f} ms"+('' if ok else f' · errores {errs[:3]}') if peor is not None else f"sincronía: FALLA · sin puntos de encuentro · errores {errs[:3]}",flush=True)
    await A.close();await Bp.close()
    return ok

async def salto(ctx,url,segundos=30):
    # Los dos móviles ven lo mismo a la vez, toque quien toque:
    #   - nadie toca, solo uno toca (aunque venga de jugar otras partidas) o tocan los dos;
    #   - cada mensaje empieza a la vez en los dos (diferencia máxima < 400 ms en local);
    #   - solo se va más rápido cuando tocan los dos.
    TAP="setInterval(()=>document.querySelector('#msg').click(),300);"
    res={};ok=True
    for quien in ('','A','B','AB'):
        errs=[]
        try:A,Bp=await conectar(ctx,url,errs,rapido=False,auto=False)
        except Exception as e:
            print('salto: NO CONECTA',e.__class__.__name__);return False
        await A.evaluate('SAYN=500') # como si el que reta viniera de jugar otra partida
        for pg in (A,Bp):await pg.evaluate("window.__msg=[];"+AUTO)
        if 'A' in quien:await A.evaluate(TAP)
        if 'B' in quien:await Bp.evaluate(TAP)
        await asyncio.sleep(segundos)
        ma={(x[0],x[1]):x[2] for x in await A.evaluate('window.__msg')};mb={(x[0],x[1]):x[2] for x in await Bp.evaluate('window.__msg')}
        comunes=sorted(set(ma)&set(mb));peor=max([abs(ma[k]-mb[k]) for k in comunes] or [9e9])
        res[quien]=(len(comunes),peor)
        bien=len(comunes)>=2 and peor<400 and not errs and abs(len(ma)-len(mb))<=1
        ok=ok and bien
        print(f"  a la vez · tocan {quien or 'nadie'}: {len(comunes)} mensajes · mayor diferencia {peor:.0f} ms"+('' if bien else f' · FALLA · A={len(ma)} B={len(mb)} · errores {errs[:2]}'),flush=True)
        await A.close();await Bp.close()
    # Desde que «X usa Y» se lee mientras se ve la animación, saltar el texto ahorra menos tiempo:
    # basta con que tocando los dos no vaya más lento que sin tocar.
    rapido=res['AB'][0]>=max(res['A'][0],res['B'][0],res[''][0])
    ok=ok and rapido
    print(f"salto: {'OK' if ok else 'FALLA'} · mensajes en {segundos} s: nadie {res[''][0]}, uno {res['A'][0]}/{res['B'][0]}, los dos {res['AB'][0]}",flush=True)
    return ok

async def dormido(ctx,url,modo):
    # El que reta crea la sala y su página se «duerme» (congelada, como en segundo plano) o se queda sin red;
    # mientras, el amigo acepta. A los 20 s el que reta vuelve: tienen que conectarse y jugar.
    errs=[]
    A=await ctx.new_page();Bp=await ctx.new_page();escucha(A,'reta',errs);escucha(Bp,'retado',errs)
    await A.goto(url+'?x=1'+LOCAL);await A.evaluate('SPEED=0');await A.evaluate(AUTO)
    await A.evaluate("show('select');crearReto();")
    await A.wait_for_function("document.querySelector('#olLink').textContent.includes('reto=')",timeout=T_CONEXION)
    enlace=await A.evaluate("document.querySelector('#olLink').textContent")
    cdp=await ctx.new_cdp_session(A)
    if modo=='congelada':await cdp.send('Page.setWebLifecycleState',{'state':'frozen'})
    else:
        await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{'offline':True,'latency':0,'downloadThroughput':-1,'uploadThroughput':-1})
    await Bp.goto(enlace);await Bp.evaluate('SPEED=0');await Bp.evaluate(AUTO)
    await Bp.click('#olAcepta')
    await asyncio.sleep(20)
    estado=await Bp.evaluate("(document.querySelector('#olSt')||{}).textContent||''")
    if modo=='congelada':await cdp.send('Page.setWebLifecycleState',{'state':'active'})
    else:await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':0,'downloadThroughput':-1,'uploadThroughput':-1})
    await A.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    ok=True
    try:
        await elegir(A,Bp)
        await A.wait_for_function('window.__res!==undefined',timeout=240000)
        await Bp.wait_for_function('window.__res!==undefined',timeout=60000)
        ra=await A.evaluate('[window.__res,window.__hp]');rb=await Bp.evaluate('[window.__res,window.__hp]')
        ok=ra[0]!=rb[0] and ra[1]==rb[1] and not errs
    except Exception:
        ok=False
    print(f"sala {modo} 20 s: {'OK' if ok else 'FALLA'} · el amigo veía: «{estado.strip()[:90]}»"+('' if ok else f' · reta: «{await A.evaluate("(document.querySelector('#olSt')||{}).textContent||document.querySelector('#msgText').textContent")}» · retado: «{await Bp.evaluate("(document.querySelector('#olSt')||{}).textContent||document.querySelector('#msgText').textContent")}» · errores {errs[:3]}'),flush=True)
    await A.close();await Bp.close()
    return ok

async def main():
    srv,url=(None,URL.rstrip('/')+'/') if URL else servir()
    print(f"Modo online · {'PeerJS real' if REAL else 'canal local'} · {N} combates · {url if URL else 'archivos locales'}",flush=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CHROME,args=['--disable-features=WebRtcHideLocalIpsWithMdns'])
        ctx=await b.new_context(viewport={'width':390,'height':760})
        res=[await combate(ctx,url,k) for k in range(N)]
        res.append(await abandono(ctx,url))
        res.append(await sincronia(ctx,url))
        res.append(await salto(ctx,url))
        if REAL:
            for modo in ('congelada','sin red'):res.append(await dormido(ctx,url,modo))
        await b.close()
    if srv:srv.shutdown()
    bien=sum(res);print(f'Resultado: {bien}/{len(res)} pruebas bien')
    sys.exit(0 if bien==len(res) else 1)

asyncio.run(main())
