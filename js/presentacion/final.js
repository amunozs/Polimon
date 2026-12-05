'use strict';
/* =====================================================================
   EL FINAL DEL JUEGO
   1. Debate final de la gira: al ganarlo aparece Felipe GALzález por sorpresa (jefeFelipe).
      Hay que ganarle con lo que te quede; si pierdes, se repite el debate final.
   2. Al ganarle: noche electoral, investidura, salón de la fama, créditos y FIN (finalJuego).
   Las imágenes de img/final/ son opcionales: si no están, se usa lo que ya hay.
   ===================================================================== */

const tocaFelipe=won=>won&&!ONLINE&&!B.jefeFelipe&&MODO&&MODO.tipo==='gira'&&GIRA[MODO.paso]&&GIRA[MODO.paso].final;

async function jefeFelipe(){
  const prev=B;
  B={...prev,teams:[prev.teams[0],[makeMon('felipe',1)]],act:[prev.act[0],0],over:false,acted:new Set(),resolve:null,lastKO:null,jefeFelipe:true,estrella:[prev.estrella?prev.estrella[0]:false,false],efe:null,
     field:{w:null,turns:0},sides:[{obras:0,caganer:false,publico:0,rescate:false},{obras:0,caganer:false,publico:0,rescate:false}],animating:false};
  for(const m of B.teams[0]){for(const k in m.stages)m.stages[k]=0;if(m.hp>0)m.vol={};}
  const myB=B;
  try{
    $('#plate1').style.visibility='hidden';$('#sp1').style.opacity='0';
    SND.music(null);await say('Un momento…','Se apagan las luces del plató.');
    $('#field').classList.add('apagon');await sleep(500);
    ponerFondo('prime-felipe'); // el plató con las luces apagadas y un solo foco
    await sleep(400);
    SND.sfx('rise');$('#sp1').style.opacity='';setSprite(1);renderPlates();$('#plate1').style.visibility='';$('#field').classList.remove('apagon');
    SND.cry('felipe');await legendIntro(1);updateMusic();
    await say('¡Felipe GALzález entra en el plató!',null,{bub:{s:1,m:active(1),line:'«Esto lo arreglo yo.»'}});
    await say('Es el último debate antes de las urnas.','Gánale con lo que te queda: tus políticos siguen como han acabado.');
    if(active(0).hp<=0)await doSwitch(0,await pedirRelevo(0),true);
    await onEntry(1);await checkRivalry();
    while(B===myB&&!B.over){const a=await getPlayerAction();if(B!==myB)return;const ai=aiChoose();await runTurn([a,ai]);}
  }catch(e){if(e!==ABORTERR)console.error(e);}
}

// ---------- La secuencia final ----------
let FIN_SALTAR=false;
const finEspera=ms=>FIN_SALTAR?Promise.resolve():sleep(ms);
// Fotos que van pasando durante los créditos, como en las películas (img/final/creditos/)
const FOTOS_CRED=['sanchez-falcon','ayuso-micros','rufian-impresora','almeida-atleti','yolanda-iglesias','rajoy-marca','colau-mitin','puigdemont',
  'feijoo-barco','abascal-entrevista','iglesias-mitin','ayuso-feijoo','sanchez-iglesias','almeida-feijoo-futbol','rajoy-feijoo-palco'];
const FOTO_MS=2800;
function finImg(n){return new Promise(r=>{const i=new Image();i.onload=()=>r(i.src);i.onerror=()=>r(null);i.src=`img/final/${n}.webp`;});}

// Coloca un elemento encima de una zona de la imagen de fondo («cover» pegada arriba)
// En pantallas verticales (móvil) se usan las versiones -v de los fondos (1024×1536)
let FIN_V=false;
const vh=(h,v)=>FIN_V?v:h;
function finEscala(host){const W=vh(1536,1024),H=vh(1024,1536),w=host.clientWidth,h=host.clientHeight,s=Math.max(w/W,h/H);return{w,h,s,ox:(w-W*s)/2};}
function finEncaja(host,el,[x1,y1,x2,y2]){const{s,ox}=finEscala(host);Object.assign(el.style,{left:ox+x1*s+'px',top:y1*s+'px',width:(x2-x1)*s+'px',height:(y2-y1)*s+'px'});el.style.setProperty('--k',Math.min(1.2,(x2-x1)*s/330).toFixed(3));}
// Pinta a tu equipo de pie en el suelo de la imagen (pies a la altura «pies» de la imagen, sin pasar de «tope» px desde abajo)
function finEquipo(host,eq,pies,tope,cls=''){
  const{w,h,s}=finEscala(host),d=document.createElement('div');d.className='finequipo '+cls;
  const orden=eq.length===3?[eq[1],eq[0],eq[2]]:eq; // el primero, en el centro
  // Más grandes cuantos menos sean (con uno o dos, no tiene sentido que queden enanos)
  const tam=Math.round(Math.min(w*(orden.length===1?.62:orden.length===2?.5:.45),h*(orden.length===1?.36:.3),orden.length===1?340:280));
  d.innerHTML=orden.map((id,i)=>`<div class="fe${orden.length===3&&i===1?' centro':''}" style="--d:${i*.13}s"><img src="${IMG(id)}" alt="${esc(POLBY[id].name)}" style="width:${tam}px;height:${tam}px"><b></b></div>`).join('');
  d.style.bottom=Math.max(tope,h-pies*s)+'px';host.appendChild(d);return d;
}
// El equipo con el que has ganado: el del combate contra Felipe; si no, el último del salón de la fama
function finEquipoGanador(){
  if(B&&B.jefeFelipe&&B.teams)return B.teams[0].map(m=>m.p.id).filter(id=>id!=='felipe').slice(0,3);
  const ult=(PROG.salon||[]).slice(-1)[0];if(ult)return ult.eq;
  if(lastTeam&&lastTeam.length)return lastTeam.slice(0,3);
  return ['sanchez',...PROG.tengo.filter(id=>id!=='sanchez')].slice(0,3);
}

// nuevo=true: se acaba de ganar de verdad (se apunta en el salón de la fama)
async function finalJuego(nuevo=false,equipo=null){
  FIN_SALTAR=false;
  const eq=equipo||finEquipoGanador();
  if(nuevo){PROG.salon=PROG.salon||[];PROG.salon.push({f:Date.now(),eq});guardarProgreso();}
  $('#end').classList.remove('on');$('#unlock').classList.remove('on');
  let el=$('#finjuego');
  if(!el){el=document.createElement('div');el.id='finjuego';el.className='finjuego';document.body.appendChild(el);}
  el.innerHTML='<button class="btn ghost finsaltar" type="button" id="finSaltar">Saltar ⏭</button><div class="finesc" id="finEsc"></div>';
  el.classList.add('on');
  $('#finSaltar').onclick=()=>{FIN_SALTAR=true;if(skipFn)skipFn();};
  FIN_V=innerWidth/innerHeight<1;const sv=FIN_V?'-v':'';
  const [nervios,fiesta,investidura,salon,familia]=await Promise.all(['noche-nervios'+sv,'noche-fiesta'+sv,'investidura'+sv,'salon'+sv,'familia'].map(finImg));
  // Las fotos de los créditos se van cargando mientras pasan la noche electoral y la investidura
  const fotos=FOTOS_CRED.map(n=>finImg('creditos/'+n));
  const esc_=$('#finEsc');
  const escena=(html,bg,cls='')=>{esc_.className='finesc '+cls;esc_.style.backgroundImage=bg?`url(${bg})`:'';esc_.innerHTML=html;};
  SND.music(null);
  try{
    // 1. Noche electoral: tu equipo, de los nervios, delante de la tele con el recuento
    if(!FIN_SALTAR){
      escena(`<div class="finbg" style="background-image:url(${nervios})"></div><div class="finbg dos" id="finFiesta" style="background-image:url(${fiesta})"></div>
        <div class="fintv" id="finTv"><div class="cab">🗳️ ESCRUTINIO <span id="finPct">0</span>%</div>
        <div class="num"><b id="finEsc_n">0</b><small>escaños para<br>TU PARTIDO</small></div>
        <div class="barra"><i id="finBar"></i><u></u><em>MAYORÍA 176</em></div></div><div class="finrot" id="finRot"></div>`,null,'noche');
      finEncaja(esc_,$('#finTv'),vh([560,140,968,356],[302,298,722,518]));
      const fe=finEquipo(esc_,eq,vh(830,1250),24,'tiembla');
      SND.sfx('news');await finEspera(900);
      for(let i=1;i<=30&&!FIN_SALTAR;i++){const n=Math.round(191*i/30);$('#finEsc_n').textContent=n;$('#finPct').textContent=Math.round(100*i/30);
        $('#finBar').style.width=(n/200*100)+'%';if(i%2)SND.sfx('blip');if(n>=176&&!$('#finTv').dataset.may){$('#finTv').dataset.may=1;SND.sfx('crit');}await finEspera(110);}
      if(!FIN_SALTAR){SND.sfx('bigfanfare');setTimeout(()=>SND.sfx('applause'),300);
        $('#finFiesta').classList.add('on');fe.classList.remove('tiembla');fe.classList.add('salta');
        $('#finRot').innerHTML='<span class="sello">¡MAYORÍA ABSOLUTA!</span>';confeti(esc_,40);await finEspera(3600);}
    }
    // 2. Investidura: el hemiciclo en pie y tu equipo en primera fila
    if(!FIN_SALTAR){
      escena(`<div class="fininv"><div class="finlin" id="finL1"></div><div class="finlin grande" id="finL2"></div></div>`,investidura,'investidura');
      finEquipo(esc_,eq,vh(800,1180),150,'aplaude');
      SND.sfx('door');setTimeout(()=>SND.sfx('applause'),400);await finEspera(700);
      await escribe($('#finL1'),'Votos a favor: 191. En contra: los de siempre.');await finEspera(700);
      await escribe($('#finL2'),'Queda investida la nueva Presidencia del Gobierno: TÚ.');
      SND.sfx('fanfare');confeti(esc_,24);await finEspera(2600);
    }
    // 3. Salón de la fama, como al ganar la Liga en Pokémon: salen de uno en uno con los flashes
    if(!FIN_SALTAR){
      escena(`<div class="finsalon"><div class="placa"><h2 id="finSalT">🏛️ SALÓN DE LA FAMA</h2></div></div><div class="finflash" id="finFlash"></div>`,salon,'salon'+(FIN_V?' v':''));
      // De pie al pie de la escalinata, bajo el emblema del sobre (en vertical, la placa del título va abajo, en la alfombra)
      const fe=finEquipo(esc_,eq,vh(760,1040),120,'espera');
      const flash=()=>{const f=$('#finFlash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');SND.sfx('pop');};
      SND.sfx('chime');await finEspera(900);
      const huecos=[...fe.querySelectorAll('.fe')],orden=eq.length===3?[1,0,2]:eq.map((_,i)=>i);
      for(let k=0;k<huecos.length&&!FIN_SALTAR;k++){
        const h=huecos[orden[k]],id=eq[k],E=(typeof ESTRELLAS!=='undefined'&&ESTRELLAS[id])||null;
        flash();h.classList.add('sale');h.querySelector('b').innerHTML=`${esc(POLBY[id].short||POLBY[id].name)}${E?`<small>${E.e} ${esc(E.n)}</small>`:''}`;
        SND.cry(id);await finEspera(1700);
      }
      if(!FIN_SALTAR){flash();setTimeout(flash,260);setTimeout(flash,520);SND.sfx('fanfare');setTimeout(()=>SND.sfx('applause'),200);
        const f=new Date();
        $('#finSalT').insertAdjacentHTML('afterend',`<p class="fecha">${f.toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}</p>`);
        fe.classList.replace('espera','salta');confeti(esc_,30);await finEspera(3600);}
    }
    // 3. Créditos
    if(!FIN_SALTAR){
      const tengo=[...NORMALES().map(x=>x.id||x).filter(id=>PROG.tengo.includes(id)),...LEGENDS.map(L=>L.id).filter(id=>UNL[id])];
      const fs=(await Promise.all(fotos)).filter(Boolean);if(familia)fs.push(familia);
      escena(`<div class="fincred"><div class="finfotos" id="finFotos">${fs.map((s,i)=>`<img src="${s}" alt="" class="kb${i%4}">`).join('')}</div>
        <div class="rollocaja" id="finCaja"><div class="rollo" id="finRollo"><h2>REPARTO</h2>
        ${tengo.map(id=>{const p=POLBY[id];return `<div class="cred"><img src="${IMG(id)}" alt=""><div><b>${esc(p.name)}</b><small>${esc((p.entry||'').replace(/[«»]/g,''))}</small></div></div>`;}).join('')}
        <div class="cred fin1"><div><b>Y tú</b><small>como Presidencia del Gobierno</small></div></div>
        <p class="pie">Parodia sin afiliación. Ningún político ha sido herido en la realización de este juego… salvo en su orgullo.</p></div></div></div>`,null,'creditos');
      SND.music('creditos'); // su propia canción mientras pasan los nombres (sigue en el FIN)
      // Las fotos van pasando una a una (la última, la foto de familia, se queda) mientras suben los nombres
      const imgs=[...document.querySelectorAll('#finFotos img')];let fi=0;if(imgs[0])imgs[0].classList.add('on');
      const paso=setInterval(()=>{if(fi>=imgs.length-1){clearInterval(paso);return;}imgs[fi].classList.remove('on');fi++;imgs[fi].classList.add('on');},FOTO_MS);
      const rollo=$('#finRollo'),caja=$('#finCaja'),dur=Math.max(14000,tengo.length*1600,imgs.length*FOTO_MS+1500);
      const an=rollo.animate([{transform:`translateY(${Math.round(caja.clientHeight*.5)}px)`},{transform:`translateY(${-rollo.scrollHeight}px)`}],{duration:dur,easing:'linear',fill:'forwards'});
      await Promise.race([an.finished.catch(()=>{}),new Promise(r=>{const t=setInterval(()=>{if(FIN_SALTAR){clearInterval(t);an.cancel();r();}},150);})]);
      clearInterval(paso);
    }
  }catch(e){console.error(e);}
  // 4. FIN (sigue sonando la de los créditos)
  SND.music('creditos');
  escena(`<div class="fintxt"><h1>FIN</h1>
    <p class="sub">Has llegado a La Moncloa.</p>
    <div class="finstats"><span>🏆 <b>${PROG.ganadas||0}</b> debates ganados</span><span>🗳️ <b>${fmtVotos(PROG.votos||0)}</b> votos</span><span>👥 <b>${tengoNormales()+LEGENDS.filter(L=>UNL[L.id]).length}</b> políticos en tu partido</span></div>
    ${UNL.azores?'':'<p class="pista">Dicen que hay alguien con bigote que todavía no ha dicho su última palabra… Prueba a ganar un combate con Felipe GALzález en tu equipo.</p>'}
    <button class="btn" type="button" id="finMenu">Volver al menú</button></div>`,null,'fin');
  SND.sfx('fanfare');$('#finSaltar').hidden=true;evento('juego-terminado');
  $('#finMenu').onclick=()=>{SND.sfx('blip');el.classList.remove('on');el.innerHTML='';abrirHub();};
}

async function escribe(el,txt){if(FIN_SALTAR){el.textContent=txt;return;}for(let i=1;i<=txt.length;i++){el.textContent=txt.slice(0,i);if(i%3===0)SND.sfx('blipbeep');await finEspera(38);}}
function confeti(host,n){const e=['🎉','🎊','✨','🎈','🗳️'];for(let i=0;i<n;i++){const c=document.createElement('span');c.className='confeti';c.textContent=e[i%e.length];
  c.style.left=Math.random()*100+'%';c.style.animationDelay=(Math.random()*1.2)+'s';c.style.animationDuration=(2+Math.random()*1.5)+'s';c.style.fontSize=(16+Math.random()*16)+'px';host.appendChild(c);setTimeout(()=>c.remove(),5000);}}
