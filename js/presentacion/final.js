'use strict';
/* =====================================================================
   EL FINAL DEL JUEGO
   1. Debate final de la gira: al ganarlo aparece Felipe GALzález por sorpresa (jefeFelipe).
      Hay que ganarle con lo que te quede; si pierdes, se repite el debate final.
   2. Al ganarle: noche electoral, investidura, créditos y FIN (finalJuego).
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
    $('#field').classList.add('apagon');await sleep(900);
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
const FOTOS_CRED=['sanchez-falcon','ayuso-micros','rufian-impresora','almeida-atleti','yolanda-iglesias','rajoy-marca','puigdemont',
  'feijoo-barco','iglesias-mitin','ayuso-feijoo','sanchez-iglesias','almeida-feijoo-futbol','rajoy-feijoo-palco'];
const FOTO_MS=2800;
function finImg(n){return new Promise(r=>{const i=new Image();i.onload=()=>r(i.src);i.onerror=()=>r(null);i.src=`img/final/${n}.webp`;});}

async function finalJuego(){
  FIN_SALTAR=false;
  $('#end').classList.remove('on');$('#unlock').classList.remove('on');
  let el=$('#finjuego');
  if(!el){el=document.createElement('div');el.id='finjuego';el.className='finjuego';document.body.appendChild(el);}
  el.innerHTML='<button class="btn ghost finsaltar" type="button" id="finSaltar">Saltar ⏭</button><div class="finesc" id="finEsc"></div>';
  el.classList.add('on');
  $('#finSaltar').onclick=()=>{FIN_SALTAR=true;if(skipFn)skipFn();};
  const [noche,despacho,familia]=await Promise.all(['noche','despacho','familia'].map(finImg));
  // Las fotos de los créditos se van cargando mientras pasan la noche electoral y la investidura
  const fotos=FOTOS_CRED.map(n=>finImg('creditos/'+n));
  const esc_=$('#finEsc');
  const escena=(html,bg,cls='')=>{esc_.className='finesc '+cls;esc_.style.backgroundImage=bg?`url(${bg})`:'';esc_.innerHTML=html;};
  SND.music(null);
  try{
    // 1. Noche electoral
    if(!FIN_SALTAR){
      escena(`<div class="fintv"><div class="cab">🗳️ NOCHE ELECTORAL · ESCRUTINIO <span id="finPct">0</span>%</div>
        <div class="num"><b id="finEsc_n">0</b><small>escaños para<br>TU PARTIDO</small></div>
        <div class="barra"><i id="finBar"></i><u></u><em>MAYORÍA 176</em></div></div><div class="finrot" id="finRot"></div>`,noche,'noche');
      SND.sfx('news');await finEspera(600);
      for(let i=1;i<=30&&!FIN_SALTAR;i++){const n=Math.round(191*i/30);$('#finEsc_n').textContent=n;$('#finPct').textContent=Math.round(100*i/30);
        $('#finBar').style.width=(n/200*100)+'%';if(i%2)SND.sfx('blip');if(n>=176&&!$('#finEsc').dataset.may){$('#finEsc').dataset.may=1;SND.sfx('crit');}await finEspera(85);}
      if(!FIN_SALTAR){SND.sfx('bigfanfare');setTimeout(()=>SND.sfx('applause'),300);
        $('#finRot').innerHTML='<span class="sello">¡MAYORÍA ABSOLUTA!</span>';confeti(esc_,40);await finEspera(3200);}
    }
    // 2. Investidura
    if(!FIN_SALTAR){
      escena(`<div class="fininv">${despacho?'':'<div class="sillon">🪑</div>'}<div class="finlin" id="finL1"></div><div class="finlin grande" id="finL2"></div></div>`,despacho,'investidura');
      SND.sfx('door');await finEspera(500);
      await escribe($('#finL1'),'Votos a favor: 191. En contra: los de siempre.');await finEspera(700);
      await escribe($('#finL2'),'Queda investida la nueva Presidencia del Gobierno: TÚ.');
      SND.sfx('fanfare');confeti(esc_,24);await finEspera(2600);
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
      SND.music('title');
      // Las fotos van pasando una a una (la última, la foto de familia, se queda) mientras suben los nombres
      const imgs=[...document.querySelectorAll('#finFotos img')];let fi=0;if(imgs[0])imgs[0].classList.add('on');
      const paso=setInterval(()=>{if(fi>=imgs.length-1){clearInterval(paso);return;}imgs[fi].classList.remove('on');fi++;imgs[fi].classList.add('on');},FOTO_MS);
      const rollo=$('#finRollo'),caja=$('#finCaja'),dur=Math.max(14000,tengo.length*1600,imgs.length*FOTO_MS+1500);
      const an=rollo.animate([{transform:`translateY(${Math.round(caja.clientHeight*.5)}px)`},{transform:`translateY(${-rollo.scrollHeight}px)`}],{duration:dur,easing:'linear',fill:'forwards'});
      await Promise.race([an.finished.catch(()=>{}),new Promise(r=>{const t=setInterval(()=>{if(FIN_SALTAR){clearInterval(t);an.cancel();r();}},150);})]);
      clearInterval(paso);
    }
  }catch(e){console.error(e);}
  // 4. FIN
  SND.music('title');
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
