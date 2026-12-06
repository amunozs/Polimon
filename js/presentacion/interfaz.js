'use strict';
/* =====================================================================
   INTERFAZ DEL COMBATE: mensajes, bocadillos, barras de vida y botones del jugador.
   ===================================================================== */

function pause(ms){return new Promise(r=>{let done=false;const fin=()=>{if(done)return;done=true;clearTimeout(t);skipFn=null;r();};const t=setTimeout(fin,ms*SPEED);skipFn=fin;});}
function typeOut(text,sub){
  return new Promise(res=>{
    const tEl=$('#msgText'),qEl=$('#msgSub');qEl.hidden=true;qEl.textContent=sub||'';
    $('#msg').classList.remove('ready');
    const step=MODES[MODE].type;
    if(SPEED===0||RM){tEl.textContent=text;if(sub)qEl.hidden=false;res();return;}
    let i=0;tEl.textContent='';
    const fin=()=>{clearInterval(iv);tEl.textContent=text;if(sub)qEl.hidden=false;skipFn=null;res();};
    const iv=setInterval(()=>{i+=1;tEl.textContent=text.slice(0,i);if(i>=text.length)fin();},step);
    skipFn=fin;
  });
}
function waitTap(){$('#msg').classList.add('ready');return new Promise(r=>{skipFn=()=>{skipFn=null;r();};});}
function bubble(s,m,line){
  if(SPEED===0||!line)return null;
  const f=$('#field'),fr=f.getBoundingClientRect(),r=$('#sp'+s).getBoundingClientRect();
  const b=document.createElement('div');b.className='bub b'+(s===ME?0:1);
  b.innerHTML=`<small style="--nc:${TYPES[m.p.types[0]].c}">${esc(m.name)}</small>${esc(line.replace(/^«|»$/g,''))}`;
  f.appendChild(b);
  const h=b.offsetHeight,fh=f.clientHeight;
  if(s===ME){b.style.left=Math.max(6,r.left-fr.left+r.width*.45-24)+'px';b.style.top=Math.max(4,r.top-fr.top+6-h-18)+'px';}
  else{b.style.right=Math.max(6,fr.right-r.right+r.width*.45-24)+'px';b.style.top=Math.min(fh-h-4,r.bottom-fr.top-6+18)+'px';}
  const R=e=>({l:e.offsetLeft,t:e.offsetTop,r:e.offsetLeft+e.offsetWidth,b:e.offsetTop+e.offsetHeight}),nb=R(b);document.querySelectorAll('.bub:not(.out)').forEach(o=>{if(o===b)return;const q=R(o);if(q.l<nb.r&&nb.l<q.r&&q.t<nb.b&&nb.t<q.b)unbubble(o);});
  if(!RM)$('#sp'+s).animate([{transform:'none'},{transform:'translateY(-10px) scale(1.06)',offset:.4},{transform:'none'}],{duration:380});
  SND.sfx('pop');
  return b;
}
function unbubble(b){if(!b||b.classList.contains('out'))return;b.classList.add('out');setTimeout(()=>b.remove(),240);}
function clearBubbles(){document.querySelectorAll('.bub').forEach(unbubble);}
// Número de mensaje (en el online, para saltarlo solo cuando tocan los dos)
let SAYN=0;
// Los mensajes van en cola: say() espera a que acabe el anterior. sayLuego() lo lanza sin esperar,
// para que la animación del ataque se vea mientras se lee «X usa Y» (sin acortar animaciones).
let SAYQ=Promise.resolve();
function sayLuego(text,sub,opt){const p=say(text,sub,opt);p.catch(()=>{});return p;}
async function say(text,sub,opt){
  const previo=SAYQ;let acabar;SAYQ=new Promise(r=>acabar=r);
  try{await previo;return await sayCuerpo(text,sub,opt);}finally{acabar();}
}
async function sayCuerpo(text,sub,opt){
  if(ABORT)throw ABORTERR;
  ++SAYN;if(ONLINE&&ONLINE.alMensaje)await ONLINE.alMensaje();
  if(ABORT)throw ABORTERR;
  renderPlates();
  let bb=null;
  if(opt&&opt.bub){if(!opt.bub.keep)clearBubbles();if(opt.bub.m&&opt.bub.m.vol&&opt.bub.m.vol.drunk&&opt.bub.line&&!/Hic/.test(opt.bub.line))opt.bub.line=slur(opt.bub.line,true)+' ¡Hic!';bb=bubble(opt.bub.s,opt.bub.m,opt.bub.line);if(!bb&&opt.bub.line)sub=opt.bub.line;}
  const msg=$('#msg');msg.classList.toggle('tweet',!!(opt&&opt.tweet));
  if(opt&&opt.tweet)$('#msgAv').src=IMG('rufian');
  msg.classList.toggle('tilt',!!(opt&&opt.tilt));
  await typeOut(text,sub);
  if(ABORT)throw ABORTERR;
  if(MODE==='tap'&&SPEED!==0)await waitTap();
  else if(ONLINE&&ONLINE.saltado&&ONLINE.saltado()){}
  else{msg.classList.add('ready');await pause(Math.max(1500,(text.length+(sub?sub.length:0)+(bb?opt.bub.line.length+10:0))*55)*MODES[MODE].read);}
  msg.classList.remove('ready','tweet','tilt');
  if(bb&&!opt.bub.keep)unbubble(bb);
  if(ABORT)throw ABORTERR;
}
function setModeLabel(){$('#btnSpeed').textContent=MODES[MODE].lbl;}
function hpCls(m){const f=m.hp/m.max;return f>.5?'':f>.2?' mid':' low';}
function plateHTML(s){
  const m=active(s);const st=m.status?STLBL[m.status]:null;
  const pips=B.teams[s].map(x=>`<span class="pip${x.hp<=0?' dead':''}"></span>`).join('');
  const extra=(m.vol.drunk?`<span class="st" style="background:#f0a530;color:#1c1a24">${DKCHIP[dkPhase(m)]}</span>`:'')+(m.vol.canas?`<span class="st" style="background:#5a3d12">${'🍺'.repeat(m.vol.canas)}</span>`:'')+(m.vol.confuse?'<span class="st" style="background:#8a5bd1">LIADO</span>':'')+(isAway(m)?'<span class="st" style="background:#4a6fd1">DE GIRA</span>':'')+(m.vol.charging?(m.vol.charging==='flotilla'?'<span class="st" style="background:#2a7fc4">⛵ NAVEGANDO</span>':'<span class="st" style="background:#2f8f49">EN TRÁMITE</span>'):'')+(m.vol.cap>0?`<span class="st" style="background:#7dbb62;color:#1c1a24">TOPE ${m.vol.cap}</span>`:'')+(m.vol.parlem?'<span class="st" style="background:#fff;color:#1c1a24">🏳️ PARLEM</span>':'')+(m.vol.pacto>0?`<span class="st" style="background:#c43d3d">🤝 PACTO ${m.vol.pacto}</span>`:'')+(m.vol.isidoro>0?`<span class="st" style="background:#333">🕶️ ISIDORO ${m.vol.isidoro}</span>`:'')+(m.vol.vase>0?'<span class="st" style="background:#3e7fb3">🏺 JARRÓN</span>':'')+(m.vol.otan?'<span class="st" style="background:#e5533d">EN GUARDIA</span>':'')+chipsEstrellas(s);
  return `<div class="top"><span class="nm">${m.marca?'<span class="estnm">⭐</span>':''}${m.p.legend?`<span class="lgt${m.playa?' pl':''}">${m.pana?'FORMA 82':m.playa?'ROMPECORAZONES':'LEGENDARIO'}</span>`:''}${esc(dispName(m))}</span><span class="lv">Nv${LV}</span></div>
  <div class="mid"><span class="chips">${m.types.map(t=>`<span class="chip" style="--tc:${TYPES[t].c}">${TYPES[t].e}</span>`).join('')}${st?`<span class="st" style="background:${st[1]}">${st[0]}</span>`:''}${extra}</span><span class="pips">${pips}</span></div>
  <div class="hp${hpCls(m)}"><i style="width:${(m.hp/m.max*100).toFixed(1)}%"></i></div>
  ${s===ME?`<div class="hpnum">${m.hp}/${m.max}</div>`:`<div class="hpnum">${Math.ceil(m.hp/m.max*100)}%</div>`}`;
}
function renderField(){
  const w=B.field.w;$('#wx').className=w||'';
  const tag=$('#ftag');
  if(w){tag.textContent=w==='rain'?`🌧️ Llueve en Galicia · ${B.field.turns}`:`☀️ Terrazas abiertas · ${B.field.turns}`;tag.classList.add('on');}else tag.classList.remove('on');
  for(const s of [0,1]){
    const sd=B.sides[s],m=active(s);let h='';
    if(sd.obras>0)h+=`<div class="cones">🚧🚧🚧🚧</div>`;
    if(sd.caganer)h+=`<div class="cag" title="Caganer">💩</div>`;
    if(sd.publico>0)h+=[[-14,20],[118,30],[-6,70],[120,80],[50,-6]].map(([x,y],i)=>`<span class="clap" style="left:${x}px;top:${y}px;animation-delay:${-i*.13}s">👏</span>`).join('');
    h+=decoEstrellas(s);
    {const dc=$('#deco'+s);if(dc.dataset.h!==h){dc.innerHTML=h;dc.dataset.h=h;}}
    const el=$('#sp'+s);
    el.classList.toggle('subbed',m.vol.sub>0&&m.hp>0);
    {const ch=el.querySelector('.chalet');if(ch){const q=m.vol.subN==='bolso'?'bolso':'chalet';if(ch.dataset.q!==q){ch.dataset.q=q;ch.innerHTML=q==='bolso'?'👜':'<img class="chimg" src="img/obj/chalet.webp" alt="Chalet">';}}}
    el.classList.toggle('vased',m.vol.vase>0&&m.hp>0);el.classList.toggle('clan',m.vol.isidoro>0&&m.hp>0);el.classList.toggle('legend',!!m.p.legend&&m.hp>0);el.classList.toggle('f82',!!m.pana);el.classList.toggle('playa',!!m.playa&&m.hp>0);
    if(isAway(m)&&!el.classList.contains('gone')&&!B.animating)el.classList.add('gone');
    if(!isAway(m))el.classList.remove('gone');
    pintaMarca(s);
  }
  stageEstrellas();
  const dz=!!(active(ME).vol.confuse&&active(ME).hp>0);
  $('#field').classList.toggle('dizzy',dz&&!RM);
}
function renderPlates(){if(!B)return;for(const s of [0,1]){const m=active(s),pl=$('#plate'+s);pl.innerHTML=plateHTML(s);pl.classList.toggle('legend',!!m.p.legend);pl.classList.toggle('f82',!!m.pana);pl.classList.toggle('playa',!!m.playa);}renderField();drunkVisuals();}
// Pone los identificadores del plató según quién juega en este móvil: el lado ME siempre se dibuja abajo.
function orientar(){
  const abajo=document.querySelector('#field .row:not(.foe-row)'),arriba=document.querySelector('#field .foe-row');
  abajo.querySelector('.sprite').id='sp'+ME;abajo.querySelector('.deco').id='deco'+ME;abajo.querySelector('.plate').id='plate'+ME;
  arriba.querySelector('.sprite').id='sp'+(1-ME);arriba.querySelector('.deco').id='deco'+(1-ME);arriba.querySelector('.plate').id='plate'+(1-ME);
}
function setSprite(s){const m=active(s),el=$('#sp'+s);try{el.closest('.pod').style.setProperty('--pc',c1(m.p));}catch(_){}el.innerHTML=`<img src="${monImg(m)}" alt="${esc(m.p.name)}"><span class="chalet" data-q="chalet"><img class="chimg" src="img/obj/chalet.webp" alt="Chalet"></span><span class="vase">🏺</span><span class="shades">🕶️</span><span class="marca"></span>`;el.className='sprite';void el.offsetWidth;el.className=m.p.legend?'sprite prelegend':'sprite in';
  // Quita la transparencia que deje un escondite (Puigdemont) o una reflexión (Sánchez) si el combate acabó o cambió de político a medias
  if(!(m.vol&&(m.vol.escondido||m.vol.reflexion)))el.style.opacity='';
  pintaMarca(s);}
function flash(s){const el=$('#sp'+s);el.classList.remove('hit','in');void el.offsetWidth;el.classList.add('hit');}
function spriteOut(s){const el=$('#sp'+s);el.classList.remove('gone','subbed','vased','clan','legend','f82','playa','estrellado');el.classList.add('out');}

function waitControls(){$('#controls').className='controls';$('#controls').innerHTML='<p class="wait">Toca la pantalla para avanzar.</p>';}
function getPlayerAction(){
  const m=active(ME);
  if(isAway(m))return Promise.resolve({type:'move',away:true});
  if(m.vol.vase>0)return Promise.resolve({type:'move',vase:true});
  if(m.vol.charging)return Promise.resolve({type:'move',forced:true});
  return new Promise(res=>{B.resolve=res;showMoves();});
}
// Consulta a las bases: eliges tú el argumento del rival (sin cambios ni momento estrella)
function eligeMandado(s){
  const u=active(s);
  if(isAway(u))return Promise.resolve({type:'move',away:true});if(u.vol.vase>0)return Promise.resolve({type:'move',vase:true});if(u.vol.charging)return Promise.resolve({type:'move',forced:true});
  const yo=active(1-s);
  // En el plató: el rival brilla como marioneta y tu político lleva la diana
  const podR=$('#sp'+s).closest('.pod'),podY=$('#sp'+(1-s)).closest('.pod');podR.classList.add('mando-src');podY.classList.add('mando-obj');const scr=$('#scr-battle');scr.classList.add('mandando');
  return new Promise(res0=>{
    const res=a=>{podR.classList.remove('mando-src');podY.classList.remove('mando-obj');scr.classList.remove('mandando');res0(a);};B.resolve=res;
    $('#msgText').innerHTML=`🎮 Manejas a <b>${esc(dispName(u))}</b>. ¿Qué te lanza?`;$('#msgSub').innerHTML=`⚠️ El golpe <b>te lo comes tú</b> (${esc(dispName(yo))}). Elige el que menos duela.`;$('#msgSub').hidden=false;$('#msg').classList.remove('ready','tweet','tilt');
    const l=u.moves.map((x,i)=>({x,i,mv:MOVES[x.id],d:x.pp>0?estDmg(u,yo,x.id):-1}));
    const ok=l.filter(o=>o.x.pp>0),min=ok.length?Math.min(...ok.map(o=>o.d)):0,max=ok.length?Math.max(...ok.map(o=>o.d)):0;
    const btns=ok.length?l.map(({x,i,mv,d})=>{
      const pct=d>0?Math.max(1,Math.round(d/yo.max*100)):0,ko=d>=yo.hp,col=pct===0?'#9b93a6':pct<20?'#3fbf6a':pct<40?'#f2c14e':'#ff5a4e';
      const tag=x.pp<=0?'':d===min&&max>min&&ok.filter(o=>o.d===min).length===1?'<span class="mtag bien">👍 El que menos duele</span>':d===max&&max>min?'<span class="mtag mal">☠️ ¡El que más duele!</span>':'';
      return `<button class="move mmove" type="button" data-i="${i}" ${x.pp<=0?'disabled':''}>${tag}
        <b>${TYPES[mv.type].e} ${esc(mv.name)}</b>
        <span class="mdano">${mv.cat==='X'?'🌀 No hace daño (pero algo hará)':ko?'💀 ¡Te deja K.O.!':`💥 Te quita ~${pct}%`}</span>
        <i class="mbar"><u style="width:${Math.min(100,pct)}%;background:${col}"></u></i></button>`;}).join('')
      :`<button class="move mmove" type="button" data-struggle="1" style="grid-column:1/-1"><b>Pataleta</b><span class="mdano">Sin PP: patalea y se hace daño él</span></button>`;
    $('#controls').className='controls mando';
    $('#controls').innerHTML=`<div class="mandoh"><span class="hilo"></span>🎮 <b>ELIGES EL ATAQUE DEL RIVAL</b><small>${esc(u.name)} te lo lanza a ti · ${B.mando[s]===1?'último turno':'quedan '+B.mando[s]+' turnos'}</small></div><div class="moves">${btns}</div>`;
    $('#controls').querySelectorAll('.move').forEach(b=>b.onclick=()=>{if(b.dataset.struggle)choose({type:'move',struggle:true});else choose({type:'move',idx:+b.dataset.i});});
  });
}
function choose(a){SND.sfx('blip');const r=B.resolve;B.resolve=null;waitControls();if(r)r(a);}
// Botón «⭐ Momento estrella»: una vez por combate y por equipo (ver estrellas.js)
function estBtn(){if(B.tuto&&!B.tutoEst)return '';const m=active(ME),E=ESTRELLAS[m.p.id];if(!E)return '';
  const ok=estrellaDisponible(ME),gastado=B.estrella&&B.estrella[ME];
  return `<button class="btn ghost est${ok?' brilla':''}" type="button" id="cEst" ${ok?'':'disabled'}>⭐ ${gastado?'Gastado':'Estrella'}</button>`;}
function hojaEstrella(){
  const m=active(ME),E=ESTRELLAS[m.p.id];
  openSheet(`<div class="esthoja"><img src="${IMG(m.p.id)}" alt=""><div><small>⭐ MOMENTO ESTRELLA · uno por combate</small><h2>${E.e} ${esc(E.n)}</h2></div></div>
    <p style="line-height:1.5;margin:8px 0 0">${E.d}</p><p style="line-height:1.45;margin:6px 0 0;color:#6c6577;font-size:13px">Va antes que los ataques normales y gasta el turno. Solo se puede usar una vez en todo el combate, con quien tú elijas.</p>
    <button class="btn" type="button" id="estOk" style="width:100%;margin-top:12px">⭐ ¡Usarlo ahora!</button>`);
  $('#estOk').onclick=()=>{closeSheet();if(!(B.resolve&&estrellaDisponible(ME)))return;
    if(m.p.id==='colau')hojaExpropiar();else choose({type:'move',estrella:true});};
}
// Ada Okupau: qué argumento del rival se expropia
function hojaExpropiar(){
  const u=active(ME),t=active(1-ME);
  openSheet(`<h2>🔑 ¿Qué argumento expropias?</h2><p style="margin:4px 0 10px;font-size:13.5px;line-height:1.4;color:#6c6577">${esc(t.name)} no podrá volver a usarlo, y durante 3 turnos atacará solo desde tu lado.</p>
    <div class="exp-l">${t.moves.map(x=>{const mv=MOVES[x.id],ok=expropiable(x),e=ok?eff(mv.type,u.types):1;
      return `<button class="exp-o" type="button" data-id="${x.id}" ${ok?'':'disabled'} style="--tc:${TYPES[mv.type].c}"><b>${esc(mv.name)}</b>
        <small>${ok?`${TYPES[mv.type].e} Pot ${mv.power}${e>1?' · <em>te hace ×2</em>':''}`:x.exp?'🔑 Ya expropiado':'De estado: no se puede expropiar'}</small></button>`;}).join('')}</div>`);
  document.querySelectorAll('.exp-o:not([disabled])').forEach(b=>b.onclick=()=>{SND.sfx('blip');closeSheet();if(B.resolve&&estrellaDisponible(ME))choose({type:'move',estrella:true,exp:b.dataset.id,expDe:B.act[1-ME]});});
}
function showMoves(){
  const m=active(ME),foe=active(1-ME);
  const dk=!!m.vol.drunk,dz=!!m.vol.confuse||dk;
  $('#msgText').textContent=`¿Qué argumento usa ${dispName(m)}?`;$('#msgSub').hidden=true;$('#msg').classList.remove('ready','tweet','tilt');
  const any=m.moves.some(x=>x.pp>0);
  const perm=dz?shuffle([0,1,2,3]):[0,1,2,3];
  const btns=any?m.moves.map((x,i)=>{const shown=m.moves[perm[i]];const mv=MOVES[shown.id];const e=mv.cat==='X'?1:mv.neutro?Math.max(1,eff(mv.type,foe.types)):eff(mv.type,foe.types);const et=mv.cat==='X'?'':effTxt(e);
    const pw=mv.cat==='X'?'Estado':mv.multi?`Pot ${mv.power}×${mv.multi===2?'3-6':'2-5'}`:'Pot '+(mv.eruption?Math.max(1,Math.floor(mv.power*m.hp/m.max)):mv.power);
    return `<button class="move${m.pana?' f82':''}" type="button" data-i="${i}" style="--tc:${TYPES[mv.type].c}" ${x.pp<=0?'disabled':''}>
      ${et?`<span class="ef${e<1?' bad':''}">${et}</span>`:''}<b>${esc(dk?slur(mv.name,true):mv.name)}</b>
      <small>${shown.exp?'🔑 Expropiado':shown.cut?'✂️ Recortado':`${TYPES[mv.type].e} ${pw} · PP ${shown.pp}/${mv.pp}`}</small></button>`;}).join('')
    :`<button class="move" type="button" data-struggle="1" style="--tc:#c3bcb1;grid-column:1/-1"><b>Pataleta</b><small>Sin PP: patalea y se hace daño</small></button>`;
  const trapped=B.sides[ME].obras>0;
  const canSwitch=!trapped&&B.teams[ME].some((x,i)=>i!==B.act[ME]&&x.hp>0);
  $('#controls').className='controls'+(dk&&!RM?' drunkc p'+dkPhase(m):dz&&!RM?' dizzy':'');
  $('#controls').innerHTML=`${dk?`<div class="dzhint drunkh">${DKCHIP[dkPhase(m)]}: los botones bailan y a saber qué hace.</div>`:dz?'<div class="dzhint">💫 Estás liado: los botones no dicen la verdad.</div>':''}<div class="moves">${btns}</div>
    <div class="cbar"><button class="btn ghost" type="button" id="cSw" ${canSwitch?'':'disabled'}>${trapped?'🚧 Calle cortada':'🔁 Cambiar'}</button>${estBtn()}<button class="btn ghost" type="button" id="cInfo">ⓘ Ficha</button></div>`;
  $('#controls').querySelectorAll('.move').forEach(b=>b.onclick=()=>{if(b.dataset.struggle)choose({type:'move',struggle:true});else choose({type:'move',idx:+b.dataset.i});});
  const ce=$('#cEst');if(ce)ce.onclick=()=>{SND.sfx('blip');hojaEstrella();};
  $('#cSw').onclick=async()=>{const idx=await askSwitch(false);if(idx===null)showMoves();else choose({type:'switch',idx});};
  $('#cInfo').onclick=()=>openFicha(m.p,m);
}
function askSwitch(forced){
  return new Promise(res=>{
    const list=B.teams[ME].map((m,i)=>{const dis=m.hp<=0||i===B.act[ME];
      return `<button class="swi" type="button" data-i="${i}" ${dis?'disabled':''}>
        ${avs(m.p)}
        <div class="grow"><b>${esc(m.name)}</b> <span style="font-size:12px;color:#6c6577">${m.hp}/${m.max} PS${i===B.act[ME]&&m.hp>0?' · en combate':''}${m.status?' · '+STLBL[m.status][0].toLowerCase():''}</span>
        <div class="hp${hpCls(m)}"><i style="width:${(m.hp/m.max*100).toFixed(1)}%"></i></div></div></button>`;}).join('');
    $('#controls').className='controls';
    $('#controls').innerHTML=`<div class="swl"><h3>${forced?'¿A quién sacas ahora?':'¿A quién sacas?'}</h3>${B.sides[ME].caganer?'<div class="dzhint">💩 Ojo: hay un caganer. Quien entre perderá algo de vida.</div>':''}${list}${forced?'':'<button class="btn ghost" type="button" id="swBack">Volver</button>'}</div>`;
    if(forced){$('#msgText').textContent='Elige a quién sacas al debate.';$('#msgSub').hidden=true;$('#msg').classList.remove('ready','tweet');}
    $('#controls').querySelectorAll('.swi').forEach(b=>b.onclick=()=>{waitControls();res(+b.dataset.i);});
    if(!forced)$('#swBack').onclick=()=>res(null);
  });
}

