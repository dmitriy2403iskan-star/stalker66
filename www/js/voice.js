'use strict';
// ===================== ОЗВУЧКА =====================
// На Android — встроенный синтез речи телефона (без интернета и без ключей). В браузере — Web Speech API, если он есть.
const VOICE={
  // высота и темп голоса для каждого персонажа
  prof:{ 'Тарас':[0.72,0.95],'Сёма':[1.05,1.0],'Шнурок':[1.25,1.12],'Дед Пыхтун':[0.6,0.85],'Толик':[1.3,1.15],'Борода':[0.7,0.9],'Ива':[1.3,1.0],
    'Сверчок':[1.15,1.1],'Гайка':[0.85,1.05],'Профессор Гаев':[0.95,0.92],'Мара':[1.18,0.95],'Кузя':[1.1,1.15],'Ёрш':[0.85,1.0],'Гриня':[1.0,1.08],'Лис':[1.02,0.95],
    'Голос в голове':[0.45,0.78],'Сердце Зоны':[0.45,0.78],'narr':[0.78,0.92] },
  on(){ return CFG.voice!==false; },
  say(text,who){ if(!this.on()||!text) return; const t=String(text).replace(/[«»"]/g,'').replace(/\s+/g,' ').trim(); if(!t) return;
    const pr=this.prof[who]||[who&&who.startsWith('ПДА')?1.0:0.95,1.0];
    try{ if(window.AndroidVoice&&AndroidVoice.ready()){ AndroidVoice.speak(t,pr[0],pr[1]); return; } }catch(e){}
    try{ if(window.speechSynthesis){ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(t); u.lang='ru-RU'; u.pitch=Math.min(2,pr[0]); u.rate=pr[1]; const v=speechSynthesis.getVoices().find(v=>/^ru|^uk/i.test(v.lang)); if(v) u.voice=v; speechSynthesis.speak(u); } }catch(e){} },
  stop(){ try{ if(window.AndroidVoice) AndroidVoice.stop(); }catch(e){} try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){} },
};
