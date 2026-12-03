'use strict';
/* =====================================================================
   MOMENTOS ESTRELLA: una vez por combate y por equipo, el político que esté en el plató
   suelta su momento: una escena cómica con un efecto potente. Va antes que los ataques normales.
   - Los legendarios ya tenían el suyo: Felipe (chaqueta de pana) y Azores (afeitar el bigote).
   - B.estrella[s] = true cuando el equipo s ya lo ha gastado.
   ===================================================================== */

const ESTRELLAS={
  sanchez:   {n:'Cinco días de reflexión', e:'✉️', d:'Escribe una carta a la ciudadanía y desaparece del plató: este turno no le pueden tocar, y al acabar vuelve recuperando la mitad de su vida.', frase:'«He decidido seguir. Con más fuerza si cabe.»'},
  feijoo:    {n:'Ganar las elecciones', e:'🎉', d:'Balcón, confeti y «¡Hemos ganado!»: le suben todas sus estadísticas.', frase:'«¡Hemos ganado!»… pero no gobierna.'},
  ayuso:     {n:'Barra libre', e:'🍻', d:'Abre todas las terrazas de Madrid: su equipo se cura un cuarto de la vida y el rival acaba con una borrachera.', frase:'«Libertad es tomarte una caña con quien quieras.»'},
  almeida:   {n:'Filomena', e:'❄️', d:'Nieva en el plató y sale con la pala: el rival se queda de piedra (si es Épico, solo se queda helado y muy lento).', frase:'«Que nadie coja el coche.»'},
  abascal:   {n:'Reconquista', e:'🐎', d:'Cruza el plató a caballo: arrolla al rival (Épico, potencia 110) y también a su banquillo.', frase:'«¡Santiago y cierra España!»'},
  iglesias:  {n:'Asamblea permanente', e:'✊', d:'Durante 3 turnos, los ataques ✊ Asamblea de todo su equipo pegan el doble.', frase:'«Esto se decide en los círculos.»'},
  yolanda:   {n:'Sumar', e:'➕', d:'Cada compañero que le queda en pie se suma al golpe: 50 de potencia por cada uno (Asamblea).', frase:'«Sumamos, no restamos.»'},
  puigdemont:{n:'Ahora me ves, ahora no', e:'🚗', d:'Aparece por sorpresa, ataca (Épico, potencia 90) y vuelve a desaparecer: entra otro de su equipo sin perder el turno.', frase:'«Visca… ¿y ahora dónde estoy?»'},
  rufian:    {n:'Hilo viral', e:'🧵', d:'Un tuit que se hace viral: golpe Asamblea de potencia 90 que siempre es súper eficaz y crítico.', frase:'Hilo 🧵 1/47'},
  rajoy:     {n:'El bolso en el escaño', e:'👜', d:'Deja el bolso en su sitio y se va a comer: el bolso aguanta por él los golpes hasta romperse (la mitad de su vida).', frase:'«Es el bolso el que elige al escaño.»'},
  colau:     {n:'Acampada', e:'⛺', d:'Tiendas de campaña en el plató: todo su equipo se cura un tercio de la vida.', frase:'«¡Sí se puede!»'},
  felipe:    {n:'Chaqueta de pana', e:'🧥', d:'Se pone la pana y vuelve a 1982.', frase:'«Por el cambio.»', mov:'pana'},
  azores:    {n:'Afeitar el bigote', e:'🪒', d:'Se afeita el bigote y se convierte en Rompecorazones.', frase:'«España va bien.»', mov:'afeitar'}
};

// Ataques de algunos momentos (se usan con attack(), como cualquier otro)
Object.assign(MOVES,{
  est_reconquista:{name:'Reconquista',type:'epi',cat:'P',power:110,acc:100,pp:1,splash:true,desc:'',quip:''},
  est_sumar:{name:'Sumar',type:'asa',cat:'S',power:50,acc:100,pp:1,sumar:true,desc:'',quip:''},
  est_waterloo:{name:'Ahora me ves',type:'epi',cat:'S',power:90,acc:100,pp:1,desc:'',quip:''},
  est_viral:{name:'Hilo viral',type:'asa',cat:'S',power:90,acc:100,pp:1,siempreSuper:true,siempreCrit:true,desc:'',quip:''}
});
['est_reconquista','est_sumar','est_waterloo','est_viral'].forEach(id=>NOCOPY.add(id));

// ¿Puede el equipo s usar ahora su momento estrella?
function estrellaDisponible(s){
  if(!B||(B.estrella&&B.estrella[s])||B.tuto)return false;
  const u=active(s);if(!u||u.hp<=0||!ESTRELLAS[u.p.id]||isAway(u)||u.vol.vase>0)return false;
  const E=ESTRELLAS[u.p.id];
  if(E.mov==='pana'&&u.pana)return false;
  if(E.mov==='afeitar'&&u.playa)return false;
  return true;
}

// Cartel de presentación: se oscurece el plató, brilla la estrella y entra el político con el nombre del momento
async function cartelEstrella(s){
  const u=active(s),E=ESTRELLAS[u.p.id];
  SND.sfx('rise');
  await fxRun(async c=>{
    const bk=capaNegra();bk.animate([{opacity:0},{opacity:.82,offset:.15},{opacity:.82,offset:.85},{opacity:0}],{duration:2300*FXS(),fill:'forwards'});
    const caja=$('#fx').getBoundingClientRect(),centro=P(caja.width/2,caja.height*.42);
    const tarjeta=mk(`<div class="estcard"><div class="estrayo"></div><img src="${IMG(u.p.id)}" alt=""><div class="esttxt"><small>⭐ MOMENTO ESTRELLA</small><b>${E.e} ${esc(E.n)}</b><i>${esc(E.frase)}</i></div></div>`,16);
    setTimeout(()=>SND.sfx('bigfanfare'),250*FXS());
    await all(run(tarjeta,[{transform:T(P(centro.x-260,centro.y),.9,-8),opacity:0},{transform:T(centro,1.05,0),opacity:1,offset:.14},{transform:T(centro,1,0),opacity:1,offset:.82},{transform:T(P(centro.x+260,centro.y),.9,8),opacity:0}],2300,{ease:'ease-out'}),
      burst(['⭐','✨','⭐'],centro,{n:12,r:150,size:26,d:1100,delay:200}));
  },s);
}

// El momento estrella del equipo s (va como su acción del turno)
async function momentoEstrella(s){
  const u=active(s),t=active(1-s),E=ESTRELLAS[u.p.id];
  B.estrella=B.estrella||[false,false];B.estrella[s]=true;evento('estrella/'+u.p.id);
  if(E.mov){await execMove(s,E.mov,false);return;}           // legendarios: su transformación de siempre
  await cartelEstrella(s);
  await say(`⭐ ${label(u)}: ${E.n}`,E.frase);
  const equipo=B.teams[s].filter(m=>m.hp>0);
  switch(u.p.id){
    case 'sanchez':
      u.vol.reflexion=true;SND.sfx('whoosh');
      await fxRun(c=>all(fly('✉️',c.a,P(c.a.x,c.a.y-260),{size:40,d:900,spin:20}),sprA(c.s,[{opacity:1},{opacity:.15}],700)),s);
      $('#sp'+s).style.opacity='.25';
      await say(`${label(u)} se retira cinco días a reflexionar.`,'No hay nadie a quien atacar.');
      break;
    case 'feijoo':
      await fxRun(c=>all(rain(['🎉','🎊','🎉','🎈'],c.a,{n:16,spread:260,h:240,size:26,stagger:45,d:1000}),word('¡HEMOS GANADO!',up(c.a,95),{color:'#4aa3ff',size:26,d:1300})),s);
      await boost(u,{atk:1,def:1,spa:1,spd:1,spe:1},u);
      await say('…pero no gobierna.','Eso sí, le suben todas las estadísticas.');
      break;
    case 'ayuso':
      await fxRun(c=>all(rain(['🍺','🍻','🍺','🍷'],c.a,{n:14,spread:240,h:220,size:28,stagger:50,d:900}),word('¡BARRA LIBRE!',up(c.a,90),{color:'#ffd36b',size:26,d:1200})),s);
      for(const m of equipo)heal(m,Math.floor(m.max/4));renderPlates();numFlot(s,'+'+Math.floor(u.max/4),'cura');
      await say('Su equipo se cura en las terrazas.');
      if(t.hp>0&&!t.vol.drunk)await getDrunk(t,1-s);
      break;
    case 'almeida':
      SND.sfx('ice');
      await fxRun(c=>all(rain(['❄️','❄️','🌨️','❄️'],P((c.a.x+c.b.x)/2,c.b.y),{n:22,spread:360,h:260,size:24,stagger:40,d:1200}),pop('⛏️',P(c.a.x+40,c.a.y-40),{size:44,d:1100}),word('FILOMENA',up(c.b,90),{color:'#bfe6ff',size:28,d:1300})),s);
      if(t.hp>0){if(!t.status&&!immuneTo(t,'frz'))await inflict(t,'frz',`${label(t)} se queda de piedra bajo la nieve.`);
        else{await boost(t,{spe:-2},u);}}
      break;
    case 'abascal':
      await attack(s,MOVES.est_reconquista,'est_reconquista');
      break;
    case 'iglesias':
      B.asamblea=B.asamblea||[0,0];B.asamblea[s]=3;
      await fxRun(c=>all(rise(['✊','✊','🟣','✊'],c.a,{n:10,spread:220,size:26,d:1100}),word('¡ASAMBLEA!',up(c.a,90),{color:'#b388ff',size:26,d:1200})),s);
      await say('3 turnos: los ataques ✊ Asamblea de su equipo pegan el doble.');
      break;
    case 'yolanda':
      await fxRun(c=>all(...equipo.map((m,i)=>pop(`<img class="estmini" src="${IMG(m.p.id)}" alt="">`,P(c.a.x-60+i*60,c.a.y-90),{size:16,d:1100,delay:i*150})),word(`¡SUMAN ${equipo.length}!`,up(c.a,130),{color:'#ff7ab6',size:24,d:1200,delay:300})),s);
      await attack(s,MOVES.est_sumar,'est_sumar');
      break;
    case 'puigdemont':
      await attack(s,MOVES.est_waterloo,'est_waterloo');
      if(B.over||u.hp<=0)break;
      if(B.teams[s].some((m,i)=>i!==B.act[s]&&m.hp>0)){
        await fxRun(c=>fxTrunk(c,true),s);spriteOut(s);$('#sp'+s).style.opacity='';
        await say(`¡${label(u)} vuelve a desaparecer!`,'🚗 Rumbo a Waterloo.');
        const idx=await pedirRelevo(s);await doSwitch(s,idx,false);active(s).vol.recienProx=true;
      }
      break;
    case 'rufian':
      await attack(s,MOVES.est_viral,'est_viral');
      break;
    case 'rajoy':
      u.vol.sub=Math.floor(u.max/2);u.vol.subN='bolso';renderPlates();
      await fxRun(c=>all(pop('👜',P(c.a.x+36,c.a.y+10),{size:54,d:1300}),word('A COMER',up(c.a,90),{color:'#ffd36b',size:24,d:1100})),s);
      await say(`${label(u)} deja el bolso en el escaño y se va a comer.`,'El bolso aguanta los golpes por él.');
      break;
    case 'colau':
      await fxRun(c=>all(rain(['⛺','⛺','🪧','⛺'],c.a,{n:10,spread:260,h:180,size:30,stagger:70,d:900}),word('¡SÍ SE PUEDE!',up(c.a,90),{color:'#7be08a',size:26,d:1200})),s);
      for(const m of equipo)heal(m,Math.floor(m.max/3));renderPlates();numFlot(s,'+'+Math.floor(u.max/3),'cura');
      await say('Todo su equipo se cura un tercio de la vida.');
      break;
  }
}

// Al acabar el turno: vuelve Sánchez de reflexionar y se gasta un turno de asamblea
async function finTurnoEstrellas(){
  for(const s of [0,1]){const u=active(s);
    if(u&&u.vol.reflexion){delete u.vol.reflexion;$('#sp'+s).style.opacity='';heal(u,Math.floor(u.max/2));renderPlates();SND.sfx('fanfare');numFlot(s,'+'+Math.floor(u.max/2),'cura');
      await fxRun(c=>word('¡SIGUE!',up(c.a,80),{color:'#ff5a3d',size:30,d:1100}),s);
      await say(`${label(u)} vuelve tras cinco días de reflexión.`,'«He decidido seguir.» Recupera la mitad de su vida.');}
    if(B.asamblea&&B.asamblea[s]>0){B.asamblea[s]--;if(B.asamblea[s]===0)await say('Se acaba la asamblea permanente.');}
  }
}
