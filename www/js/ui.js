'use strict';
const $=id=>document.getElementById(id);
// ===================== УПРАВЛЕНИЕ =====================
const IN={mx:0,my:0,ax:0,ay:0,aiming:false,firing:false,lstick:null,rstick:null,keys:{},mouseAim:false,mwx:0,mwy:0,mdown:false};
const STICK_R=52;
function stickUpd(s,x,y){ let dx=x-s.ox, dy=y-s.oy; const d=Math.hypot(dx,dy); if(d>STICK_R){ dx*=STICK_R/d; dy*=STICK_R/d; } s.dx=dx; s.dy=dy; }
function applySticks(){
  if(IN.lstick){ IN.mx=IN.lstick.dx/STICK_R; IN.my=IN.lstick.dy/STICK_R; } else if(!kbMove()){ IN.mx=0; IN.my=0; }
  if(R3.on){ IN.aiming=false; if(!IN.fireHeld&&!IN.mdownFire) IN.firing=false; return; }
  if(IN.rstick){ const m=Math.hypot(IN.rstick.dx,IN.rstick.dy)/STICK_R; IN.ax=IN.rstick.dx; IN.ay=IN.rstick.dy; IN.aiming=m>0.18; IN.firing=m>0.62; IN.mouseAim=false; }
  else if(!IN.mouseAim){ IN.aiming=false; IN.firing=false; }
}
function kbMove(){ const k=IN.keys; let x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0), y=(k.KeyS||k.ArrowDown?1:0)-(k.KeyW||k.ArrowUp?1:0); if(x||y){ const n=Math.hypot(x,y); IN.mx=x/n*(k.ShiftLeft?1:0.85); IN.my=y/n*(k.ShiftLeft?1:0.85); return true; } return false; }
function setupInput(){
  const tl=$('touch');
  tl.addEventListener('touchstart',e=>{ e.preventDefault(); SND.init(); if(G.state!=='play') return;
    for(const t of e.changedTouches){ const x=t.clientX, y=t.clientY;
      if(x<VW*0.45&&!IN.lstick) IN.lstick={id:t.identifier,ox:x,oy:y,dx:0,dy:0};
      else if(R3.on){ if(!IN.look) IN.look={id:t.identifier,lx:x,ly:y}; }
      else if(x>=VW*0.45&&!IN.rstick) IN.rstick={id:t.identifier,ox:x,oy:y,dx:0,dy:0,t0:performance.now()}; }
    applySticks(); },{passive:false});
  tl.addEventListener('touchmove',e=>{ e.preventDefault(); for(const t of e.changedTouches){ lookMove(t); if(IN.lstick&&t.identifier===IN.lstick.id) stickUpd(IN.lstick,t.clientX,t.clientY); if(IN.rstick&&t.identifier===IN.rstick.id) stickUpd(IN.rstick,t.clientX,t.clientY); } applySticks(); },{passive:false});
  const end=e=>{ e.preventDefault(); for(const t of e.changedTouches){
      if(IN.lstick&&t.identifier===IN.lstick.id) IN.lstick=null;
      if(IN.look&&t.identifier===IN.look.id) IN.look=null;
      if(IN.rstick&&t.identifier===IN.rstick.id){ const r=IN.rstick; IN.rstick=null; if(performance.now()-r.t0<220&&Math.hypot(r.dx,r.dy)<10&&G.state==='play'){ // тап — выстрел по ближайшему врагу
          const tg=nearestEnemy(); if(tg){ G.p.ang=Math.atan2(tg.y-G.p.y,tg.x-G.p.x); } G.p.fireT=Math.min(G.p.fireT,0); playerFire(); } } }
    applySticks(); };
  tl.addEventListener('touchend',end,{passive:false}); tl.addEventListener('touchcancel',end,{passive:false});
  // мышь
  tl.addEventListener('mousemove',e=>{ if(!S||!G.map) return; if(R3.on){ if(document.pointerLockElement){ R3.yaw+=e.movementX*0.0025*CFG.sens; R3.pitch=Math.max(-1.25,Math.min(1.25,R3.pitch-e.movementY*0.0025*CFG.sens)); } return; } IN.mouseAim=true; IN.aiming=false; IN.mwx=(e.clientX*DPR-cv.width/2)/ZOOM+G.cam.x; IN.mwy=(e.clientY*DPR-cv.height/2)/ZOOM+G.cam.y; });
  tl.addEventListener('contextmenu',e=>{ e.preventDefault(); if(G.state==='play'&&R3.on) toggleAds(); });
  tl.addEventListener('mousedown',e=>{ SND.init(); if(e.button===2) return; if(G.state==='play'){ if(R3.on){ if(!document.pointerLockElement){ try{ tl.requestPointerLock(); }catch(err){} return; } IN.firing=true; return; } IN.mouseAim=true; IN.firing=true; } });
  document.addEventListener('mousemove',e=>{ if(R3.on&&document.pointerLockElement&&e.target!==tl&&G.state==='play'){ R3.yaw+=e.movementX*0.0025*CFG.sens; R3.pitch=Math.max(-1.25,Math.min(1.25,R3.pitch-e.movementY*0.0025*CFG.sens)); } });
  window.addEventListener('mouseup',()=>{ if(!IN.rstick&&!IN.fireHeld) IN.firing=false; });
  window.addEventListener('keydown',e=>{ IN.keys[e.code]=true; SND.init(); if(G.state==='play'){
      if(e.code==='KeyR') startReload(); if(e.code==='KeyE'||e.code==='KeyF') doInteract(); if(e.code==='KeyQ') swapWeapon(); if(e.code==='KeyB'||e.code==='KeyG') throwBolt(); if(e.code==='KeyH') quickHeal(); if(e.code==='KeyZ') toggleAds(); if(e.code==='KeyT') playerGren();
      if(e.code==='KeyI'||e.code==='Tab'){ e.preventDefault(); UI.panel('inv'); } if(e.code==='KeyP'||e.code==='KeyM') UI.panel('pda'); }
    if(e.code==='Escape') window.onBack(); applySticks(); });
  window.addEventListener('keyup',e=>{ IN.keys[e.code]=false; applySticks(); });
  const bind=(id,fn)=>{ const b=$(id); const h=e=>{ e.preventDefault(); e.stopPropagation(); SND.init(); fn(); }; b.addEventListener('touchstart',h,{passive:false}); b.addEventListener('mousedown',h); };
  const bf=$('bFire');
  bf.addEventListener('touchstart',e=>{ e.preventDefault(); e.stopPropagation(); SND.init(); if(G.state!=='play') return; const t=e.changedTouches[0]; IN.fireHeld=true; IN.firing=true; IN.fireTouch={id:t.identifier,lx:t.clientX,ly:t.clientY}; },{passive:false});
  const fend=e=>{ for(const t of e.changedTouches) if(IN.fireTouch&&t.identifier===IN.fireTouch.id){ IN.fireTouch=null; IN.fireHeld=false; IN.firing=false; } };
  bf.addEventListener('touchend',fend); bf.addEventListener('touchcancel',fend);
  bf.addEventListener('touchmove',e=>{ e.preventDefault(); for(const t of e.changedTouches) if(IN.fireTouch&&t.identifier===IN.fireTouch.id){ const f=IN.fireTouch; R3.yaw+=(t.clientX-f.lx)*0.0055*CFG.sens; R3.pitch=Math.max(-1.2,Math.min(1.2,R3.pitch-(t.clientY-f.ly)*0.0045*CFG.sens)); f.lx=t.clientX; f.ly=t.clientY; } },{passive:false});
  bf.addEventListener('mousedown',e=>{ e.preventDefault(); e.stopPropagation(); IN.fireHeld=true; IN.firing=true; });
  window.addEventListener('mouseup',()=>{ if(IN.fireHeld&&!IN.fireTouch){ IN.fireHeld=false; IN.firing=false; } });
  bind('bAim',()=>{ if(G.state==='play') toggleAds(); });
  bind('bGren',()=>{ playerGren(); });
  bind('bUse',()=>{ if(G.state==='play') doInteract(); });
  bind('bReload',()=>{ if(G.state==='play') startReload(); });
  bind('bSwap',()=>{ if(G.state==='play') swapWeapon(); });
  bind('bBolt',()=>{ if(G.state==='play') throwBolt(); });
  bind('bHeal',()=>{ if(G.state==='play') quickHeal(); });
  bind('bInv',()=>{ if(G.state==='play') UI.panel('inv'); });
  bind('bPda',()=>{ if(G.state==='play') UI.panel('pda'); });
  bind('bMenu',()=>{ if(G.state==='play') UI.pause(); });
}
function lookMove(t){ if(!R3.on||!IN.look||t.identifier!==IN.look.id||G.state!=='play') return; const dx=t.clientX-IN.look.lx, dy=t.clientY-IN.look.ly; IN.look.lx=t.clientX; IN.look.ly=t.clientY; const zf=R3.cam?R3.cam.fov/72:1; R3.yaw+=dx*0.0055*CFG.sens*zf; R3.pitch=Math.max(-1.2,Math.min(1.2,R3.pitch-dy*0.0045*CFG.sens*zf)); }
function nearestEnemy(){ let b=null,bd=1e9; const w=curW(); for(const e of G.ents){ if(!hostile('player',e.fac)||e.nofight) continue; const d=dist(e,G.p); if(w&&d>w.range) continue; if(ET[e.type].invis&&e.reveal<=0&&d>80) continue; if(d<bd&&los(G.p,e)){ bd=d; b=e; } } return b; }

// ===================== ТОРГОВЦЫ =====================
const STOCK={
  taras:['pm','toz','aksu','a9','a12','a545','bandage','medkit','antirad','vodka','food','salo','bread','energy','jacket','strider'],
  boroda:['toz','aksu','ak','a12','a545','a939','medkit','antirad','vodka','energy','strider','volny'],
  kuzya:['ak','vss','svd','pkm','a545','a939','a762','a12','medkit','armymed','antirad','food','energy','volny','orderarm','heavy'],
};
function sellPrice(id){ const it=ITEMS[id]; if(it.t==='quest') return 0; const k=it.t==='art'?0.7:it.t==='junk'?1:0.45; return Math.round((it.t==='ammo'?it.price/it.pack:it.price)*k); }

// ===================== ДИАЛОГИ =====================
const BYE=['Бывай.',()=>null];
const TRADE=(k)=>['Покажи товар.',()=>{ UI.panel('trade',k); return 'keep'; }];
const DIALOGS={
  taras(){
    if(S.stage===0) return {t:'А, ещё один турист. Дверь закрывай, сквозит. Меня Тарас зовут, я тут всем торгую: патронами, хабаром, слухами. Слухи дороже всего. Чего надо?',
      o:[['Я ищу брата. Сталкер по кличке Лис, полгода назад ушёл в Зону.',()=>({t:'Лис... Шустрый парень был. Помню. Но память у меня, сам понимаешь, коммерческая. Денег у тебя нет, вижу по ботинкам. Давай так: на старой ферме к востоку завелась стая слепых псов, мои ходоки туда носа не кажут. Перебьёшь — расскажу про Лиса всё, что знаю. И патронов отсыплю.',
        o:[['Договорились.',()=>{ give('a9',24); advance(1); if((S.flags.farmdogs||0)>=6) advance(2); return {t:'Держи пару пачек к ПМ. Ферма за дорогой на восток, ищи забор. Псы ходят стаей, не дай себя окружить. И болты кидай, если видишь, что воздух дрожит.',o:[TRADE('taras'),BYE]}; }]]})],
        TRADE('taras')]};
    if(S.stage===1) return {t:'Псы ещё живы, я слышу, как они воют по ночам. Ферма на востоке, за дорогой.',o:[TRADE('taras'),BYE]};
    if(S.stage===2) return {t:'Слышал, ферма притихла. Уважаю. Держи обрез, с ним против собак веселее. Теперь про Лиса.',
      o:[['Говори.',()=>{ give('money',600); give('toz'); give('a12',20); addNote('taras'); advance(3);
        return {t:'Лис продал мне карту подвалов НИИ «Полюс». Хорошая карта, дорогая. А потом связался с Хромым, это бандит из Ржавого поля. Ушёл с ними на север, и всё. Ключ от подвала, говорят, у Хромого. Поспрашивай Бороду на базе Вольных в Ржавом поле, он за бандитами присматривает. Дорога на север, мимо поля аномалий.',o:[TRADE('taras'),BYE]}; }]]};
    const o=[];
    if(S.stage>=3&&S.side.courier===undefined) o.push(['Есть ещё работа?',()=>({t:'Есть. Мой курьер шёл с посылкой через поле аномалий на северо-востоке и не дошёл. Там электричество и воронки, сам понимаешь. Что в посылке, не твоё дело. Принесёшь нераспечатанной — заплачу полторы тысячи.',
      o:[['Принесу.',()=>{ S.side.courier=0; SND.quest(); UI.toast('Новое задание','Посылка курьера'); return null; }],BYE]})]);
    if(S.side.courier===1&&has('parcel')) o.push(['Вот твоя посылка.',()=>{ take('parcel'); give('money',1500); give('medkit',2); S.side.courier=9; SND.quest(); UI.toast('Задание выполнено','Посылка курьера: +1500 грн, 2 аптечки'); save(); return {t:'Целая. Ну ты молодец. Курьера жалко, хороший был парень. Держи деньги и аптечки, тебе нужнее.',o:[BYE]}; }]);
    const lines=['Артефакты не держи в рюкзаке, вешай на пояс. Только смотри, многие фонят.','Если ПДА пищит, значит, рядом артефакт. Ищи у аномалий.','На юге блокпост вояк. Туда не ходи: стреляют без разговоров.','Антирад не забывай. Радиация убивает медленно, но верно.','Ночью без фонаря в Зоне делать нечего. Хорошо, что у тебя он есть.'];
    o.push(TRADE('taras')); o.push(BYE);
    return {t:lines[Math.floor(Math.random()*lines.length)],o};
  },
  sema(){ const l=['Садись, послушай. Песню сам сочинил, называется «Ветер над Ветрянкой».','Говорят, в центре Зоны есть штука, которая исполняет желания. Брехня, по-моему.','Ночью в лесу не ходи. Псы ночью смелые.','Аномалию видно, если приглядеться: воздух дрожит, пыль крутится. Брось болт, проверь.','В дождь бандиты по домам сидят. В туман лучше и тебе посидеть.']; return {t:l[Math.floor(Math.random()*l.length)],o:[BYE]}; },
  dedy(){
    const o=[['Что за выброс?',()=>({t:'Зона дышит. Раз в несколько дней выдыхает так, что всё живое наверху сгорает. Зато после выброса в аномалиях свежие артефакты. Красота и смерть, всё вместе.',o:[BYE]})]];
    if(S.side.garage===undefined) o.unshift(['Нужна помощь?',()=>{ const n=S.flags.k_garage||0;
      return {t:'Нужна, сынок. Толика, новичка нашего, бандиты утащили в старый гараж на западе, за лесом. Хотят выкуп. А какой с Толика выкуп? Сапоги разве что. Вытащи его, а? Их там четверо.',
        o:[['Вытащу.',()=>{ S.side.garage=n>=JOBNEED.garage?1:0; SND.quest(); UI.toast('Новое задание',SIDE.garage.stages[S.side.garage]); return {t:'Дорога на запад от развилки, потом по колее. Гараж кирпичный, не промахнёшься.',o:[BYE]}; }],BYE]}; }]);
    if(S.side.garage===9&&!S.flags.dedyPaid) o.unshift(['Толик на свободе.',()=>{ S.flags.dedyPaid=1; give('money',500); give('antirad',2); SND.money(); return {t:'Видел, видел, прибежал весь белый. Держи, от всей Ветрянки. Мало, но от души.',o:[BYE]}; }]);
    o.push(BYE);
    return {t:'Я тут с самого зарева, сынок. Запомни три правила: болт вперёд себя, на пояс только то, что понимаешь, и не стой столбом, когда в тебя стреляют.',o};
  },
  tolik(){
    if(S.side.garage===1||((S.flags.k_garage||0)>=JOBNEED.garage)) return {t:'Ты... ты их всех? Спасибо, мужик! Я думал, всё, конец. Они хотели меня на блокпост продать, на опыты.',
      o:[['Беги в деревню, к Деду.',()=>{ S.side.garage=9; give('energy',2); give('a9',30); SND.quest(); UI.toast('Задание выполнено','Пленник гаража. Загляни к Деду Пыхтуну.'); save();
        return {t:'Бегу! Держи, у меня в сапоге было припрятано. И слушай: в гараже под ящиками бандиты нычку держат. Я видел. Забери себе.',o:[BYE]}; }]]};
    return {t:'Тише! Их тут четверо, с обрезами. Развяжешь, когда разберёшься с ними.',o:[BYE]};
  },
  shnurok(){
    const s=S.side.s2;
    if(s===undefined) return {t:'Эх... Слушай, ты вроде не трус. Я вчера сдуру полез на юг, к блокпосту. Вояки шуганули, я рюкзак бросил и дал дёру. А там всё моё: деньги, документы. Достанешь — заплачу, честно.',
      o:[['Ладно, достану.',()=>{ S.side.s2=0; SND.quest(); UI.toast('Новое задание','Рюкзак Шнурка'); return {t:'Спасибо, брат! Рюкзак где-то в будке у шлагбаума. Вояк там человека четыре, осторожней.',o:[BYE]}; }],['Сам разбирайся.',()=>null]]};
    if(s===1&&has('backpack')) return {t:'Мой рюкзак! Ну ты даёшь! Держи, как обещал.',o:[['Бывай, Шнурок.',()=>{ take('backpack'); give('money',700); give('medkit',2); S.side.s2=2; SND.money(); UI.toast('Задание выполнено','Рюкзак Шнурка: +700 грн, 2 аптечки'); save(); return null; }]]};
    if(s===2) return {t:'Я теперь только с напарником хожу. Учёный.',o:[BYE]};
    return {t:'Рюкзак в будке у шлагбаума на юге. Удачи.',o:[BYE]};
  },
  boroda(){
    const o=[];
    if(S.stage===3) return {t:'Стой. Ты кто такой? А, от Тараса. Ну, проходи. Я Борода, держу тут базу Вольных. Чего ищешь?',
      o:[['Лиса. Брата. Говорят, он ушёл с Хромым.',()=>{ addNote('boroda'); advance(4); if(has('keycard')) advance(5);
        return {t:'Хромой... Его люди хвастались, что «сдали умника в подвал вместо себя». Если твой брат с ними связался, ищи ответы у Хромого. Банда сидит в старом ангаре на северо-востоке. Их там человек восемь. Если пойдёшь, не лезь в лоб. И ключ-карту от «Полюса» поищи, она у Хромого.',o:[TRADE('boroda'),BYE]}; }]]};
    if(S.stage===4) o.push(['Насчёт Хромого...',()=>({t:'Ангар на северо-востоке. Бандиты сидят внутри и у ворот. Хромой в глубине, у ящиков.',o:[BYE]})]);
    if(S.side.s1===undefined&&S.stage>=4) o.push(['Есть работа?',()=>({t:'Есть. Мне нужна «Янтарная слеза», раненых лечить. Ищи у гравитационных аномалий, детектор подскажет. Принесёшь — отдам комбинезон «Странник» и деньгами доплачу.',o:[['Поищу.',()=>{ S.side.s1=0; SND.quest(); UI.toast('Новое задание','Слеза для Бороды'); return null; }],BYE]})]);
    if(S.side.s1===0&&has('tear')&&reserved('tear')<S.inv.tear) o.push(['Вот твоя «Янтарная слеза».',()=>{ take('tear'); give('strider'); give('money',1000); S.side.s1=1; SND.quest(); UI.toast('Задание выполнено','Слеза для Бороды: комбинезон «Странник», +1000 грн'); save(); return {t:'Ну спасибо. Держи, как договаривались. Комбез надень в рюкзаке, от радиации спасает.',o:[BYE]}; }]);
    if(S.stage>=5&&S.side.raid===undefined) o.push(['Что-то ты хмурый, Борода.',()=>({t:'Хромого ты положил, а его ребята остались. Мои разведчики видели: собираются у дороги на юге, хотят отомстить и базу взять. Поможешь отбиться — не забуду.',
      o:[['Встану с вами.',()=>{ S.side.raid=0; S.flags.k_raid=0; spawnRaid(JOBNEED.raid); SND.siren(true); setTimeout(()=>SND.siren(false),3000); UI.toast('Набег на базу','Бандиты идут с юго-востока! Отбейте базу.'); return null; }],['Не сейчас.',()=>null]]})]);
    if(S.side.raid===0) o.push(['Где бандиты?',()=>({t:'С юго-востока лезут! Стреляй, чего встал!',o:[BYE]})]);
    if(S.side.raid===1) o.push(['Отбились.',()=>{ S.side.raid=9; give('money',2000); give('a545',90); give('volny'); SND.quest(); UI.toast('Задание выполнено','Набег на базу: комбинезон Вольных, +2000 грн'); save(); return {t:'Отбились. Ты теперь для Вольных свой. Держи наш комбез, в нём и пуля не так страшна, и фон меньше.',o:[BYE]}; }]);
    o.push(TRADE('boroda')); o.push(BYE);
    const t=S.stage>=5?'Если ты в «Полюс», бери антирад и фонарь. Внизу темно, как в могиле, и там что-то ходит.':'Ну, чего встал? Дело есть или так, поболтать?';
    return {t,o};
  },
  iva(){
    const s=S.side.medic;
    if(s===undefined) return {t:'Я Ива, лечу тут всех, кто дотягивает до базы. Бинтов нет, лекарств нет. Зато есть рецепт: из хвостов слепых псов варю мазь от ожогов. Принеси три хвоста, отблагодарю армейскими аптечками.',
      o:[['Принесу.',()=>{ S.side.medic=0; SND.quest(); UI.toast('Новое задание','Лекарство для Ивы'); return null; }],BYE]};
    if(s===0&&(S.inv.dogtail||0)>=3) return {t:'Три хвоста! Отлично, на неделю мази хватит.',o:[['Держи.',()=>{ take('dogtail',3); give('armymed',2); give('money',500); S.side.medic=9; SND.quest(); UI.toast('Задание выполнено','Лекарство для Ивы: 2 армейские аптечки'); save(); return null; }]]};
    if(s===0) return {t:'Хвосты у тебя есть? Нужно три. Псы водятся на западе и востоке поля.',o:[BYE]};
    return {t:'Береги себя. Мазь кончится — приходи.',o:[BYE]};
  },
  gaev(){
    const o=[];
    if(S.stage===5&&!S.flags.power) o.push(['Как попасть в подвал?',()=>({t:'Подвал? Замок там электрический, а сеть мертва двадцать лет. Резервный генератор работает, но рубильники разнесены по крыльям: один в западном, другой в восточном. Включите оба, и замок оживёт. И не трогайте зелёные лужи.',o:[BYE]})]);
    if(S.side.archive===undefined) o.push(['Вы учёный?',()=>({t:'Профессор Гаев, бывший сотрудник «Полюса». Двадцать лет не мог вернуться, теперь сижу в трейлере у ворот. Мне нужны документы: три папки с отчётами сектора 4. Две где-то в корпусе, третья внизу, в подвале. Взамен отдам свой детектор «Сова», он чует артефакты вдвое дальше обычного.',
      o:[['Достану.',()=>{ S.side.archive=0; S.flags.c_archive=S.flags.c_archive||0; SND.quest(); UI.toast('Новое задание','Архив «Полюса»'); return null; }],BYE]})]);
    if(S.side.archive===1&&(S.inv.doc||0)>=3) o.push(['Вот ваши документы.',()=>{ take('doc',3); give('det2'); give('money',2000); S.side.archive=9; SND.quest(); UI.toast('Задание выполнено','Архив «Полюса»: детектор «Сова», +2000 грн'); save(); return {t:'Сектор 4... Значит, мы всё-таки не ошиблись. Сердце на станции бьётся пятьдесят два раза в минуту, как человек в покое. Держите «Сову». Она поможет вам больше, чем мне.',o:[BYE]}; }]);
    o.push(BYE);
    return {t:'Осторожнее с местными зомби. Это мои бывшие коллеги. Не все, но многие.',o};
  },
  freeg(){ const l=['Вольные никому не служат. Ни Ордену, ни воякам.','Ходи тихо, Зона громких не любит.','Видел, как Тень проходит сквозь кусты? Я тоже не видел. Вот и страшно.','Если что, укрытие у нас в бункере.','Ночью на болоте огоньки. Не ходи за ними.']; return {t:l[Math.floor(Math.random()*l.length)],o:[BYE]}; },
  mara(){
    if(S.stage===7) return {t:'Ты Сыч? Лис о тебе рассказывал. Говорил, что ты придёшь, упрямый. Я Мара, тут за главную.',
      o:[['Где он? Что с ним?',()=>({t:'Лис ушёл с Орденом к Северной станции. Орден — фанатики. Верят, что Сердце Зоны исполняет желания, и что они его стража. Их держит на поводке пси-излучатель на телевышке в Мёртвом городе. Без защиты там через полчаса начнёшь слышать голоса, а через час станешь одним из них.',
        o:[['Как пройти город?',()=>{ addNote('mara'); advance(8); return {t:'Пси-шлем. Я соберу, но нужен резонатор. Он на старой насосной станции на северо-востоке топей. Там гнездо мутантов, будь осторожен. И ещё: давно не было выброса, Зона копит силы. Услышишь сирену — сразу в укрытие.',o:[BYE]}; }]]})]]};
    const o=[];
    if((S.stage===9||S.stage===10)&&has('part')) return {t:'Ты его достал! И выброс пережил, значит, Зона тебя бережёт. Дай мне пару минут...',
      o:[['Жду.',()=>{ take('part'); give('helm'); if(S.stage<11) advance(11); return {t:'Готово. Пси-шлем, носи не снимая, он работает сам. Город на севере. Наш разведчик Гриня ушёл туда неделю назад и пропал, говорят, Орден держит его в доме на западе. Он знает код к щитку излучателя. Найди его, потом уничтожь вышку. И, Сыч... Лис говорил, что слышит, как Сердце зовёт его по имени. Поторопись.',o:[BYE]}; }]]};
    if(S.stage>=8&&S.side.patrol===undefined) o.push(['Могу ещё чем-то помочь?',()=>({t:'Можешь. Три наших патрульных ушли в обход топей и не вернулись. Тел мы не нашли, сигнал ПДА пропал. Найди их ПДА, хоть узнаем, что случилось. Одного видели у насосной, другого на северо-западе, третьего на юго-востоке.',
      o:[['Найду.',()=>{ S.side.patrol=0; S.flags.c_patrol=S.flags.c_patrol||0; SND.quest(); UI.toast('Новое задание','Пропавший патруль'); return null; }],BYE]})]);
    if(S.side.patrol===1) o.push(['Я нашёл ПДА патрульных.',()=>{ take('ppda',3); give('money',2500); give('armymed',1); give('fang'); S.side.patrol=9; SND.quest(); UI.toast('Задание выполнено','Пропавший патруль: «Ржавый клык», +2500 грн'); save(); return {t:'Прыгуны... Значит, гнездо снова разрослось. Спасибо, Сыч. Это клык одного из них, он носил его на счастье. Теперь твой.',o:[BYE]}; }]);
    o.push(BYE);
    if(S.stage===8) return {t:'Насосная на северо-востоке. Резонатор там, внутри здания.',o};
    if(S.stage>=11) return {t:'Гриня в плену на западе города. Вышка на северо-востоке. Береги шлем.',o};
    return {t:'Ну?',o};
  },
  kuzya(){
    const o=[];
    if(S.side.nest===undefined) o.push(['Слышал, у тебя проблемы с прыгунами?',()=>({t:'Не проблемы, а убытки! Гнездо на северо-западе, в развалинах. Пять тварей. Мои люди туда за ягодой-аномалкой ходили, теперь не ходят. Выжги гнездо, дам «Пульсар» и денег.',
      o:[['Выжгу.',()=>{ S.side.nest=0; S.flags.k_nest=0; for(let i=0;i<5;i++) if(!S.killed['jn'+i]) { const sp=G.map.ents.find(e=>e.id==='jn'+i); if(sp&&!G.ents.find(e=>e.id==='jn'+i)) spawn(sp); } SND.quest(); UI.toast('Новое задание','Гнездо прыгунов'); return null; }],BYE]})]);
    if(S.side.nest===1) o.push(['Гнездо уничтожено.',()=>{ give('pulsar'); give('money',1500); S.side.nest=9; SND.quest(); UI.toast('Задание выполнено','Гнездо прыгунов: «Пульсар», +1500 грн'); save(); return {t:'Вот это я понимаю, сервис! Держи.',o:[BYE]}; }]);
    o.push(TRADE('kuzya')); o.push(BYE);
    return {t:'Кузя, торговля в любую погоду. Даже в выброс, только из укрытия. Смотри, чего есть.',o};
  },
  yorsh(){
    const s=S.side.s3;
    if(s===undefined) return {t:'На востоке топей живёт Старый секач. Кабан размером с «Ниву». Троих наших положил. Убьёшь — отдам свой «Винторез». Мне без ребят он без надобности.',
      o:[['Убью.',()=>{ S.side.s3=0; SND.quest(); UI.toast('Новое задание','Старый секач'); return {t:'Он пасётся на поляне на юго-востоке. Не стой у него на пути, когда он разгоняется.',o:[BYE]}; }],BYE]};
    if(s===1) return {t:'Ты его завалил?! Покажи клык... Точно он. Держи, заслужил.',o:[['Спасибо.',()=>{ take('secach'); give('vss'); give('a939',40); give('money',1500); S.side.s3=2; SND.quest(); UI.toast('Задание выполнено','Старый секач: ВСС «Винторез», +1500 грн'); save(); return null; }]]};
    if(s===2) return {t:'За ребят спасибо.',o:[BYE]};
    return {t:'Секач на юго-востоке топей. Осторожно.',o:[BYE]};
  },
  grinya(){
    const guards=['gp0','gp1','gp2','gp3'].filter(k=>!S.killed[k]).length;
    if(!S.flags.scout&&guards>0) return {t:'Тихо ты! Охрана рядом. Сначала разберись с ними, потом поговорим.',o:[BYE]};
    if(!S.flags.scout) return {t:'Сыч? От Мары? Живой, значит, повезло мне. Неделю тут сижу, они мне в голову чего-то вливали, слушать заставляли.',
      o:[['Мне нужен код к щитку излучателя.',()=>{ S.flags.scout=1; SND.quest(); UI.toast('Гриня освобождён','Код к щитку излучателя получен'); save();
        return {t:'Код я подсмотрел: два-семь-ноль-девять. Вышка на северо-востоке, охрана там серьёзная, и снайпер у них есть, Ястребом зовут. Сидит в доме на северо-западе, весь город держит на мушке. Его бы тоже убрать, Вольные хорошо заплатят.',
          o:[['Уберу Ястреба.',()=>{ S.side.hawk=0; if(!S.killed.hawk&&!G.ents.find(e=>e.id==='hawk')){ const sp=G.map.ents.find(e=>e.id==='hawk'); if(sp) spawn(sp); } UI.toast('Новое задание','Ястреб'); return null; }],['Сначала вышка.',()=>null]]}; }]]};
    const o=[];
    if(S.side.hawk===undefined) o.push(['Насчёт Ястреба...',()=>{ S.side.hawk=0; if(!S.killed.hawk&&!G.ents.find(e=>e.id==='hawk')){ const sp=G.map.ents.find(e=>e.id==='hawk'); if(sp) spawn(sp); } UI.toast('Новое задание','Ястреб'); return {t:'Дом на северо-западе. Обходи с юга, он смотрит на проспект.',o:[BYE]}; }]);
    o.push(BYE);
    return {t:'Я тут пережду, пока ты с вышкой разберёшься. Потом к своим.',o};
  },
  roamer(){ const e=G.interact&&G.interact.o; const l=['Здорово, сталкер. Тихо сегодня, даже подозрительно.','Идём к костру, отдохнуть. Компанию составишь?','Видел аномалию у дороги? Мы туда болт кинули — до сих пор трещит.','Береги патроны, их тут на деревьях не растёт.','Говорят, Сердце на станции бьётся, как живое. Я туда ни ногой.','Мы с ребятами на юг, хабар сдавать.'];
    const o=[]; if(e&&!e.tipGiven) o.push(['Есть наводка на тайник? (300 ₴)',()=>{ if(S.money<300) return {t:'Без денег наводки не даю, не обессудь.',o:[BYE]}; S.money-=300; e.tipGiven=true; if(!giveTip('Сталкер '+e.name+' поделился координатами')) { S.money+=300; return {t:'Да вроде всё уже вычистили. Оставь деньги себе.',o:[BYE]}; } return {t:'Держи. Только никому, договорились?',o:[BYE]}; }]);
    o.push(BYE); return {t:l[Math.floor(Math.random()*l.length)],o}; },
  tech(){ const e=G.interact&&G.interact.o; return {t:(e&&e.name==='Гайка'?'Гайка я. Любой ствол доведу до ума: урон, точность, магазин. Были бы гривны.':'Сверчок, механик Вольных. Принёс железо? Посмотрим, что можно сделать.'),
    o:[['Прокачать оружие',()=>{ UI.panel('upgrade'); return 'keep'; }],['Как прокачка работает?',()=>({t:'Три направления: урон, точность и магазин. У каждого три уровня. Чем дороже ствол, тем дороже работа. Прокачка остаётся с оружием навсегда.',o:[['Понял.',()=>{ UI.panel('upgrade'); return 'keep'; }],BYE]})],BYE]}; },
  lis(){
    if(S.stage===14) return {t:'Сыч?.. Ты... ты настоящий? Сердце показывало мне тебя сто раз. Каждый раз ты умирал.',
      o:[['Я настоящий. Пошли домой, Лис.',()=>({t:'Подожди. Оно говорит со мной. Сердце не исполняет желания, Сыч. Оно их ест. Орден, Страж, Тени — это всё те, кто чего-то просил. Его можно разбить, тогда Зона начнёт умирать. А можно... попросить. Оно даст всё. Но заберёт тебя.',
        o:[['Значит, разобьём.',()=>{ advance(15); return {t:'Решать тебе. Ты дошёл, не я. Подойди к Сердцу.',o:[BYE]}; }],['Я подумаю.',()=>{ advance(15); return null; }]]})]]};
    return {t:'Подойди к Сердцу, Сыч. Оно ждёт.',o:[BYE]};
  },
};

// ===================== UI =====================
const UI={
  safeR:0, msgs:[], hudT:0,
  init(){
    setupInput();
    $('btnNew').onclick=()=>{ SND.init(); if(hasSave()){ UI.confirm('Начать новую игру? Сохранение будет перезаписано.',()=>UI.intro()); } else UI.intro(); };
    $('btnCont').onclick=()=>{ SND.init(); $('menu').hidden=true; continueGame(); };
    $('btnCfg').onclick=()=>{ SND.init(); UI.settings(true); };
    $('btnAbout').onclick=()=>{ UI.about(true); };
    $('btnSnd').onclick=()=>{ SND.init(); const on=SND.toggle(); $('btnSnd').textContent='Звук: '+(on?'вкл':'выкл'); };
    UI.showMenu();
    window.onBack=()=>{ if(!$('panel').hidden){ UI.closePanel(); return 'ok'; } if(!$('dlg').hidden){ UI.closeDialog(); return 'ok'; } if(G.state==='play'){ UI.pause(); return 'ok'; } if(G.state==='pause'){ UI.closePanel(); return 'ok'; } return 'exit'; };
    window.onAppPause=()=>{ if(G.state==='play'){ save(); UI.pause(); } };
    window.addEventListener('beforeunload',()=>save());
    document.addEventListener('visibilitychange',()=>{ if(document.hidden&&G.state==='play'){ save(); UI.pause(); } });
  },
  showMenu(){ G.state='menu'; $('menu').hidden=false; $('hud').hidden=true; $('btnCont').hidden=!hasSave(); },
  confirm(text,yes){ UI.screen('<h2>Подтверждение</h2><p>'+text+'</p>',[['Да',yes],['Нет',()=>{ $('screen').hidden=true; }]]); },
  intro(){ $('menu').hidden=true; G.state='intro';
    UI.screen('<div class="eyebrow">Часть 1</div><h1>Проводник</h1><p class="story">'+NOTES.intro.x.replace(/\n/g,'<br>')+'</p><p class="hint">'+(R3.on?'Левая половина экрана — ходьба (до упора — бег). Правая — обзор: веди пальцем. Красная кнопка — огонь. Жёлтый ромб вверху показывает цель задания.':'Левая половина экрана — ходьба (толкни до упора — бег). Правая — прицел: лёгкое касание целится, сильное — стреляет. Жёлтая стрелка показывает цель задания.')+'</p>',
      [['Войти в Зону',()=>{ $('screen').hidden=true; newGame(); $('hud').hidden=false; UI.cine([{t:'Ветрянка. Последняя деревня перед Зоной. Дальше только лес и колючка.'},{who:'ПДА, Тарас',t:'Новенький? Заходи в бункер, не стой на дороге. Тут бесплатно только пули.'},{t:'Где-то там Лис. Начну с торговца.'}],()=>UI.toast('Задание',MAIN[0].d)); }]]); },
  screen(html,btns){ const s=$('screen'); $('scrText').innerHTML=html; const b=$('scrBtns'); b.innerHTML='';
    for(const [t,f] of btns){ const el=document.createElement('button'); el.textContent=t; el.onclick=()=>{ SND.init(); f(); }; b.appendChild(el); } s.hidden=false; s.scrollTop=0; },
  chapter(n){ G.state='cutscene'; save();
    UI.screen('<div class="eyebrow">Часть 1 завершена</div><h1>Проводник</h1><p class="story">Лис жив. По крайней мере, был жив, когда писал это. Орден, Сердце, Северная станция... Я сижу в темноте подвала и перечитываю его сообщение снова и снова.</p><div class="eyebrow" style="margin-top:28px">Часть 2</div><h1>Сердце Зоны</h1><p class="story">Три дня пути на север. Болота начинаются сразу за оградой НИИ: туман, гнилая вода и огни, которые лучше не трогать. Где-то здесь лагерь Вольных и Мара, которая знает, как пройти Мёртвый город.</p>',
      [['Продолжить',()=>{ $('screen').hidden=true; G.state='play'; startChapter2(); }]]); },
  death(reason){ $('panel').hidden=true; $('dlg').hidden=true; IN.lstick=IN.rstick=null; applySticks();
    setTimeout(()=>UI.screen('<h1 class="red">Вы погибли</h1><p>'+reason+'</p><p class="hint">Зона не прощает ошибок. Но даёт ещё одну попытку.</p>',
      [['Загрузить сохранение',()=>{ $('screen').hidden=true; continueGame(); }],['В главное меню',()=>{ $('screen').hidden=true; UI.showMenu(); }]]),900); },
  ending(){
    UI.openDialog('Сердце Зоны','Кристалл бьётся в такт твоему пульсу. Пятьдесят два удара в минуту. В голове звучит голос, не мужской и не женский: «Проси».',
      [['Разбить Сердце',()=>{ UI.finale('a'); return null; }],...(Object.keys(SIDE).filter(k=>sideDone(k)).length>=6?[['Позвать Вольных: пусть Сердце стерегут люди, а не фанатики',()=>{ UI.finale('c'); return null; }]]:[]),['Попросить: «Хочу, чтобы Зона стала моей»',()=>{ UI.finale('b'); return null; }],['Отойти',()=>null]]);
  },
  finale(k){ G.state='cutscene'; $('dlg').hidden=true; SND.boom(); try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
    const st='<p class="hint">Убито: '+S.stats.kills+' · Найдено артефактов: '+S.stats.arts+' · Время в Зоне: '+Math.round(S.stats.time/60)+' мин.</p>';
    const A='<div class="eyebrow">Финал</div><h1>Тишина</h1><p class="story">Я бил прикладом, пока кристалл не треснул. Свет погас, и впервые за двадцать лет над станцией стало тихо. Страж, Тени, голоса — всё ушло вместе с ним.<br><br>Мы с Лисом шли на юг четыре дня. Аномалии гасли у нас на глазах, артефакты в рюкзаке превращались в обычные камни. Зона умирала, медленно, как старый зверь.<br><br>На Ветрянке Сёма всё так же играл у костра. Тарас ворчал, что торговле конец. А я сидел и слушал тишину.</p>';
    const B='<div class="eyebrow">Финал</div><h1>Голос Сердца</h1><p class="story">«Хорошо», — ответило Сердце.<br><br>Я почувствовал каждую аномалию от станции до Ветрянки, каждого пса в лесу, каждого сталкера у костра. Я видел, как Лис уходит на юг, оглядываясь. Он звал меня, но я уже не помнил своего имени.<br><br>Говорят, теперь у Северной станции стоит новый Страж. Он не нападает первым. Он просто ждёт того, кто придёт и попросит.</p>';
    const C='<div class="eyebrow">Финал</div><h1>Проводники</h1><p class="story">Я не стал ни бить, ни просить. Я вызвал по рации Мару.<br><br>Вольные пришли на станцию через два дня, со всеми, кому мы помогли по дороге: Борода, Ива, Ёрш, Гриня, даже Толик с Ветрянки. Сердце окружили кольцом из людей, которым от него ничего не нужно. Оно билось всё тише и наконец замолчало.<br><br>Зона осталась жить, но больше не звала. Мы с Лисом водим новичков от Ветрянки до топей. Говорят, лучших проводников в Зоне нет.</p>';
    UI.screen((k==='a'?A:k==='c'?C:B)+st,[['В главное меню',()=>{ $('screen').hidden=true; UI.showMenu(); }]]); },
  about(fromMenu){ UI.screen('<div class="eyebrow">Об игре</div><h1>Зона: Тень Отчуждения</h1><p class="story">Неофициальная некоммерческая фанатская игра, вдохновлённая жанром и атмосферой игр о Зоне отчуждения, в том числе серией S.T.A.L.K.E.R.</p><p class="story">Игра не связана с GSC Game World и не одобрена ею. S.T.A.L.K.E.R. является товарным знаком GSC Game World. Все персонажи, сюжет, диалоги, локации, модели и код этой игры созданы с нуля и не взяты из оригинальных игр.</p><p class="hint">3D-движок: Three.js (лицензия MIT).</p>',[['Назад',()=>{ $('screen').hidden=true; if(!fromMenu) UI.panel('menu'); }]]); },
  settings(fromMenu){ const q={high:'Высокая',medium:'Средняя',low:'Низкая'}[CFG.quality]||'Средняя', md=CFG.mode==='3d'?'3D, от первого лица':'2D, вид сверху';
    UI.screen('<div class="eyebrow">Настройки</div><h1>Настройки</h1><p class="hint">Графика и режим применяются после перезапуска. Прогресс сохранится.</p>',
      [['Графика: '+q,()=>{ CFG.quality={high:'low',medium:'high',low:'medium'}[CFG.quality]||'medium'; saveCfg(); save(); location.reload(); }],
       ['Режим: '+md,()=>{ CFG.mode=CFG.mode==='3d'?'2d':'3d'; saveCfg(); save(); location.reload(); }],
       ['Сложность: '+DF().n,()=>{ CFG.diff={easy:'normal',normal:'hard',hard:'easy'}[CFG.diff]||'easy'; saveCfg(); UI.settings(fromMenu); }],
       ['Озвучка: '+(CFG.voice===false?'выкл':'вкл'),()=>{ CFG.voice=CFG.voice===false; saveCfg(); if(CFG.voice!==false) VOICE.say('Озвучка включена.','narr'); UI.settings(fromMenu); }],
       ['Чувствительность обзора: '+CFG.sens.toFixed(1),()=>{ CFG.sens=CFG.sens>=2?0.5:Math.round((CFG.sens+0.25)*100)/100; saveCfg(); UI.settings(fromMenu); }],
       ['Об игре',()=>UI.about(fromMenu)],
       ['Назад',()=>{ $('screen').hidden=true; if(!fromMenu) UI.panel('menu'); }]]); },
  cine(lines,cb){ G.state='cutscene'; IN.lstick=IN.look=null; IN.firing=false; const el=$('cine'); el.hidden=false; document.body.classList.add('incine'); const tx=$('cineText'); let i=0, timer=null;
    const next=()=>{ clearTimeout(timer); if(i>=lines.length){ VOICE.stop(); el.hidden=true; document.body.classList.remove('incine'); G.state='play'; if(cb) cb(); return; } const ln=lines[i++]; VOICE.say(ln.t,ln.who||'narr'); tx.classList.remove('in'); void tx.offsetWidth; tx.innerHTML=(ln.who?'<b>'+ln.who+'</b>':'')+ln.t; tx.classList.add('in'); timer=setTimeout(next,Math.max(2600,ln.t.length*55)); };
    el.onclick=next; next(); },
  pause(){ G.state='pause'; IN.lstick=IN.rstick=null; applySticks(); UI.panel('menu'); },
  toast(title,text){ const t=$('toast'); t.innerHTML='<b>'+title+'</b><span>'+text+'</span>'; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); clearTimeout(UI._tt); UI._tt=setTimeout(()=>t.classList.remove('show'),4200); },
  msg(text,col){ const box=$('msgs'); const d=document.createElement('div'); if(text.startsWith('ПДА · ')){ d.className='pda'; const i=text.indexOf(':'); d.innerHTML='<b>'+text.slice(6,i).replace(/</g,'')+'</b>'+text.slice(i+1).replace(/</g,''); col=null; } else d.textContent=text; if(col) d.style.color=col; box.appendChild(d); while(box.children.length>4) box.removeChild(box.firstChild); setTimeout(()=>{ d.classList.add('fade'); setTimeout(()=>d.remove(),800); },5000); },
  locName(n){ const e=$('locname'); e.textContent=n; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); },
  setUse(label){ const b=$('bUse'); if(label){ if(b.hidden||b.textContent!==label){ b.textContent=label; b.hidden=false; } } else if(!b.hidden) b.hidden=true; },
  hud(){
    if(!S||G.state==='menu') return; const now=performance.now(); if(now-UI.hudT<100) return; UI.hudT=now;
    $('hpBar').style.width=Math.max(0,S.hp)+'%'; $('radBar').style.width=S.rad+'%'; $('stBar').style.width=S.stam+'%';
    $('radRow').classList.toggle('on',S.rad>1||G.radRate>0); $('psiRow').hidden=!(G.psiRate>0);
    $('psiBar').style.width=Math.min(100,G.psiRate*10*(1-stats().psip))+'%';
    const id=S.slots[S.act]; const w=id?ITEMS[id]:null;
    $('wName').textContent=w?w.n:'Без оружия'; $('wType').textContent=w?(ITEMS[w.ammo].n+(w.auto?' · авто':'')):''; $('wAmmo').textContent=w?((G.p.reloadT>0?'…':(S.mag[id]||0))+' / '+(S.inv[w.ammo]||0)):'';
    $('money').textContent=S.money+' ₴'; const hh=Math.floor(S.tod||0), mm=Math.floor(((S.tod||0)%1)*60); $('clock').textContent=(hh<10?'0':'')+hh+':'+(mm<10?'0':'')+mm+({rain:' ☂',fog:' ≋'}[S.weather]||'');
    const q=mainQuest(); let qt=q?q.d:''; if(q&&q.cnt) qt+=' ('+(S.flags[q.cnt]||0)+'/'+q.need+')';
    if(G.emission) qt=(G.emission.phase==='warn'?'ВЫБРОС через '+Math.ceil(G.emission.t)+' с! Беги в укрытие!':'ВЫБРОС!');
    let hint=q&&q.h?q.h:''; const tq=questTarget(); if(tq&&tq.exit&&q){ const hop=nextHop(S.loc,q.loc); if(hop) hint='Сначала дойди до перехода «'+LOCS[hop].name.split('.')[0]+'» (жёлтая метка), цель там.'; }
    if(G.emission) hint='';
    const qh=qt+'|'+hint; if(UI._qh!==qh){ UI._qh=qh; $('quest').innerHTML='<span>'+qt+'</span>'+(hint?'<small>'+hint+'</small>':''); } $('quest').classList.toggle('alarm',!!G.emission);
    $('bHeal').classList.toggle('dim',!['medkit','armymed','bandage','food','bread'].some(has));
    $('bSwap').classList.toggle('dim',!S.slots[1-S.act]);
    const gn=S.inv.f1||0; $('bGren').hidden=!gn; $('grenN').textContent=gn; $('bAim').classList.toggle('on',!!G.ads); $('bleed').hidden=!S.bleed; $('bleed').textContent='Кровотечение'+(S.bleed>1?' ×'+S.bleed:'');
  },
  // ---- диалоги
  dialog(e){ const f=DIALOGS[e.dlg]; if(!f) return; const n=f(); UI.openDialog(e.name,n.t,n.o); },
  openDialog(who,text,opts){ VOICE.say(text,who); G.state='dialog'; IN.lstick=IN.rstick=null; applySticks(); $('dlg').hidden=false; $('dlgWho').textContent=who; $('dlgText').textContent=text;
    const box=$('dlgOpts'); box.innerHTML='';
    opts.forEach(([t,f],i)=>{ const b=document.createElement('button'); b.textContent=(i+1)+'. '+t; b.onclick=()=>{ SND.click(); const r=f(); if(r==='keep') { $('dlg').hidden=true; return; } if(r&&r.t) UI.openDialog(who,r.t,r.o); else UI.closeDialog(); }; box.appendChild(b); }); },
  closeDialog(){ VOICE.stop(); $('dlg').hidden=true; if(G.state==='dialog') G.state='play'; },
  showNote(k,cb){ const n=NOTES[k]; G.state='dialog'; UI.openDialog(n.t,n.x,[['Закрыть',()=>{ if(cb){ setTimeout(cb,50); } return null; }]]); },
  // ---- панели
  panel(kind,arg){ if(G.state==='play'||G.state==='dialog') G.state='pause'; if(kind!=='menu'&&G.state!=='pause') G.state='pause'; IN.lstick=IN.rstick=null; applySticks();
    UI.cur={kind,arg,tab:UI.cur&&UI.cur.kind===kind?UI.cur.tab:0}; $('panel').hidden=false; $('dlg').hidden=true; UI.renderPanel(); },
  closePanel(){ $('panel').hidden=true; if(G.state==='pause') G.state='play'; },
  renderPanel(){
    const c=UI.cur, body=$('pBody'), title=$('pTitle'); body.innerHTML=''; $('pTabs').innerHTML='';
    if(c.kind==='inv') UI.renderInv(body,title);
    else if(c.kind==='trade') UI.renderTrade(body,title,c.arg);
    else if(c.kind==='pda') UI.renderPda(body,title);
    else if(c.kind==='menu') UI.renderMenu(body,title);
    else if(c.kind==='upgrade') UI.renderUpgrade(body,title);
  },
  row(parent,name,sub,btns,cls){ const r=document.createElement('div'); r.className='row '+(cls||''); r.innerHTML='<div class="rn"><b>'+name+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>'; const bb=document.createElement('div'); bb.className='rb';
    for(const [t,f,dis] of btns){ const b=document.createElement('button'); b.textContent=t; if(dis) b.disabled=true; b.onclick=()=>{ f(); UI.renderPanel(); }; bb.appendChild(b); } r.appendChild(bb); parent.appendChild(r); return r; },
  itemSub(id){ const it=ITEMS[id]; if(it.t==='weapon') return 'Урон '+it.dmg+(it.pellets?'×'+it.pellets:'')+' · Магазин '+it.mag+' · '+ITEMS[it.ammo].n;
    if(it.t==='armor') return 'Защита '+Math.round(it.arm*100)+'% · Радиация '+Math.round(it.radp*100)+'%'+(it.psip?' · Пси '+Math.round(it.psip*100)+'%':'');
    if(it.t==='art'){ const p=[]; if(it.regen) p.push((it.regen>0?'+':'')+it.regen+' здор./с'); if(it.arm) p.push('+'+Math.round(it.arm*100)+'% защиты'); if(it.rad) p.push((it.rad>0?'+':'')+it.rad+' рад/с'); if(it.stam) p.push('+'+Math.round(it.stam*100)+'% выносл.'); if(it.psip) p.push('+'+Math.round(it.psip*100)+'% пси'); return p.join(' · '); }
    return it.d||''; },
  renderInv(body,title){
    title.textContent='Рюкзак'; const st=stats();
    const top=document.createElement('div'); top.className='stats';
    top.innerHTML='<span>Здоровье <b>'+Math.round(S.hp)+'</b></span><span>Радиация <b>'+Math.round(S.rad)+'</b></span><span>Защита <b>'+Math.round(st.arm*100)+'%</b></span><span>Антирад <b>'+Math.round(st.radp*100)+'%</b></span><span>Пси <b>'+Math.round(st.psip*100)+'%</b></span><span>Деньги <b>'+S.money+' ₴</b></span>';
    body.appendChild(top);
    const h=(t)=>{ const e=document.createElement('h3'); e.textContent=t; body.appendChild(e); };
    h('Снаряжение');
    S.slots.forEach((id,i)=>UI.row(body,(i===S.act?'▶ ':'')+'Слот '+(i+1)+': '+(id?ITEMS[id].n:'пусто'),id?(S.mag[id]||0)+' в магазине · '+UI.itemSub(id):'',id?[['В руки',()=>{ S.act=i; },i===S.act],['Убрать',()=>{ S.slots[i]=null; if(S.act===i&&S.slots[1-i]) S.act=1-i; }]]:[],'eq'));
    UI.row(body,'Броня: '+(ITEMS[S.armor]?ITEMS[S.armor].n:'нет'),S.armor?UI.itemSub(S.armor):'',S.armor?[['Снять',()=>{ S.armor=null; }]]:[],'eq');
    for(let i=0;i<3;i++){ const id=S.belt[i]; UI.row(body,'Пояс '+(i+1)+': '+(id?ITEMS[id].n:'пусто'),id?UI.itemSub(id):'',id?[['Снять',()=>{ S.belt.splice(i,1); }]]:[],'eq'); }
    const groups=[['weapon','Оружие'],['armor','Броня'],['art','Артефакты'],['med','Медицина и еда'],['ammo','Патроны'],['junk','Части мутантов'],['quest','Особые предметы']];
    for(const [t,name] of groups){ const ids=Object.keys(S.inv).filter(id=>ITEMS[id]&&ITEMS[id].t===t&&S.inv[id]>0); if(!ids.length) continue; h(name);
      for(const id of ids){ const it=ITEMS[id], n=S.inv[id]; const btns=[];
        if(t==='med') btns.push(['Использовать',()=>useItem(id)]);
        if(t==='weapon') btns.push(['В руки',()=>useItem(id),S.slots.includes(id)]);
        if(t==='armor') btns.push(['Надеть',()=>useItem(id),S.armor===id]);
        if(t==='art') btns.push(['На пояс',()=>useItem(id),S.belt.filter(b=>b===id).length>=n||S.belt.length>=3]);
        UI.row(body,it.n+(n>1?' ×'+n:''),UI.itemSub(id),btns); } }
  },
  renderTrade(body,title,k){
    title.textContent='Торговля · '+S.money+' ₴';
    const wrap=document.createElement('div'); wrap.className='cols'; const L=document.createElement('div'), R=document.createElement('div'); wrap.appendChild(L); wrap.appendChild(R); body.appendChild(wrap);
    L.innerHTML='<h3>Купить</h3>'; R.innerHTML='<h3>Продать</h3>';
    for(const id of STOCK[k]){ const it=ITEMS[id]; const pr=it.price; const nm=it.t==='ammo'?it.n+' ('+it.pack+' шт.)':it.n;
      UI.row(L,nm,UI.itemSub(id)+(it.t==='weapon'||it.t==='armor'?(has(id)?' · есть':''):(S.inv[id]?' · у тебя '+S.inv[id]:'')),[[pr+' ₴',()=>{ if(S.money<pr){ msg('Не хватает денег','#d66'); return; } S.money-=pr; give(id,it.t==='ammo'?it.pack:1); SND.money(); UI.cur.kind='trade'; $('pTitle').textContent='Торговля · '+S.money+' ₴'; },S.money<pr]]); }
    const ids=Object.keys(S.inv).filter(id=>ITEMS[id]&&ITEMS[id].t!=='quest'&&S.inv[id]-reserved(id)>0);
    if(!ids.length) R.innerHTML+='<p class="hint">Нечего продать. Надетое и пояс не продаются.</p>';
    for(const id of ids){ const it=ITEMS[id]; const free=S.inv[id]-reserved(id); const pr=sellPrice(id); const lot=it.t==='ammo'?Math.min(free,it.pack):1;
      UI.row(R,it.n+' ×'+free,it.t==='ammo'?'Продать '+lot+' шт.':UI.itemSub(id),[['+'+pr*lot+' ₴',()=>{ take(id,lot); S.money+=pr*lot; if(it.t==='weapon'&&!has(id)) delete S.mag[id]; SND.money(); }]]); }
  },
  renderPda(body,title){
    title.textContent='ПДА'; const tabs=['Задания','Карта','Записи','Итоги']; const tb=$('pTabs');
    tabs.forEach((t,i)=>{ const b=document.createElement('button'); b.textContent=t; if(i===UI.cur.tab) b.className='on'; b.onclick=()=>{ UI.cur.tab=i; UI.renderPanel(); }; tb.appendChild(b); });
    const tab=UI.cur.tab;
    if(tab===0){ const q=mainQuest(); body.innerHTML='<h3>Основное · Часть '+S.chapter+'</h3><p class="qmain">'+(q?q.d:'Всё кончено.')+'</p><p class="hint">Локация цели: '+(q?LOCS[q.loc].name:'')+'. Жёлтая стрелка у героя и точка на радаре ведут к цели.</p>';
      const done=MAIN.slice(0,S.stage).map(m=>'<li>'+m.d+'</li>').reverse().slice(0,6).join(''); if(done) body.innerHTML+='<h3>Выполнено</h3><ul class="done">'+done+'</ul>';
      let sh=''; for(const k in SIDE){ const s=S.side[k]; if(s===undefined) continue; const q2=SIDE[k]; const doneS=sideDone(k); sh+='<li class="'+(doneS?'ok':'')+'"><b>'+q2.t+'</b>: '+(doneS?'выполнено':q2.stages[Math.min(s,q2.stages.length-1)]+(JOBNEED[k]>1&&s===0?' ('+(S.flags['c_'+k]||S.flags['k_'+k]||0)+'/'+JOBNEED[k]+')':'')+' · '+LOCS[q2.loc].name.split('.')[0])+'</li>'; }
      if(sh) body.innerHTML+='<h3>Побочные</h3><ul class="side">'+sh+'</ul>'; }
    if(tab===1){ const m=G.map; const cvm=document.createElement('canvas'); const W=Math.min(body.clientWidth||600,640); const sc=Math.min(W/m.w, ((VH*0.62)||300)/m.h); cvm.width=m.w*sc*DPR; cvm.height=m.h*sc*DPR; cvm.style.width=(m.w*sc)+'px'; cvm.style.height=(m.h*sc)+'px'; cvm.className='pdamap';
      const g=cvm.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(G.mini,0,0,cvm.width,cvm.height); const k=sc*DPR/TS, k2=k;
      for(const ex of m.exits){ g.fillStyle='rgba(201,162,39,0.8)'; g.fillRect(ex.x*k,ex.y*k,Math.max(4,ex.w*k),Math.max(4,ex.h*k)); g.fillStyle='#fff'; g.font=(10*DPR)+'px sans-serif'; g.textAlign='center'; g.fillText('→ '+LOCS[ex.to].name.split('.')[0],Math.min(cvm.width-60*DPR,Math.max(60*DPR,(ex.x+ex.w/2)*k)),Math.min(cvm.height-4,Math.max(12*DPR,ex.y*k+(ex.y<100?18*DPR:-6*DPR)))); }
      for(const e of G.ents) if(e.dlg){ g.fillStyle=e.trader?'#e8c860':'#6c6'; g.beginPath(); g.arc(e.x*k,e.y*k,3.5*DPR,0,7); g.fill(); }
      for(const s of m.shelters){ g.strokeStyle='#5af'; g.lineWidth=2*DPR; g.strokeRect(s.x*k,s.y*k,s.w*k,s.h*k); }
      if(S.tips) for(const tk in S.tips){ const tt=S.tips[tk]; if(tt.loc!==m.id||S.taken['s:'+tk]) continue; g.fillStyle='#ff8a3a'; g.fillRect((tt.x*TS+16)*k2-4*DPR,(tt.y*TS+16)*k2-4*DPR,8*DPR,8*DPR); }
      for(const sk in SIDE){ const q2=SIDE[sk]; if(S.side[sk]===undefined||sideDone(sk)||q2.loc!==m.id) continue; g.fillStyle='#ff8a3a'; g.beginPath(); g.arc((q2.x*TS+16)*k2,(q2.y*TS+16)*k2,4*DPR,0,7); g.fill(); }
      const t=questTarget(); if(t){ g.fillStyle='#ffcc33'; g.beginPath(); g.arc(t.x*k,t.y*k,5*DPR,0,7); g.fill(); }
      g.fillStyle='#fff'; g.beginPath(); g.arc(G.p.x*k,G.p.y*k,4*DPR,0,7); g.fill(); g.strokeStyle='#000'; g.stroke();
      body.innerHTML='<h3>'+m.name+'</h3>'; body.appendChild(cvm); body.innerHTML+=''; const lg=document.createElement('p'); lg.className='hint'; lg.innerHTML='<span style="color:#fff">●</span> ты · <span style="color:#fc3">●</span> цель · <span style="color:#ff8a3a">●</span> доп. задание · <span style="color:#ff8a3a">■</span> тайник · <span style="color:#e8c860">●</span> торговец · <span style="color:#6c6">●</span> сталкеры · <span style="color:#5af">□</span> укрытия'; body.appendChild(lg); }
    if(tab===2){ for(const k of [...S.notes].reverse()){ const n=NOTES[k]; const d=document.createElement('div'); d.className='note'; d.innerHTML='<b>'+n.t+'</b><p>'+n.x.replace(/\n/g,'<br>')+'</p>'; body.appendChild(d); } }
    if(tab===3){ body.innerHTML='<div class="stats big"><span>Убито врагов <b>'+S.stats.kills+'</b></span><span>Артефактов найдено <b>'+S.stats.arts+'</b></span><span>Время в Зоне <b>'+Math.round(S.stats.time/60)+' мин</b></span><span>Деньги <b>'+S.money+' ₴</b></span></div><p class="hint">Сохранение автоматическое: при переходе между локациями, у костра и каждые 20 секунд.</p>'; }
  },
  renderUpgrade(body,title){
    title.textContent='Мастерская · '+S.money+' ₴'; S.upg=S.upg||{};
    const ws=Object.keys(S.inv).filter(id=>ITEMS[id]&&ITEMS[id].t==='weapon'&&S.inv[id]>0);
    if(!ws.length){ body.innerHTML='<p class="hint">Нет оружия для прокачки.</p>'; return; }
    for(const id of ws){ const b=ITEMS[id], w=PW(id), u=S.upg[id]||{}; const h=document.createElement('h3'); h.textContent=b.n; body.appendChild(h);
      const st=document.createElement('div'); st.className='stats'; st.innerHTML='<span>Урон <b>'+Math.round(w.dmg)+(w.pellets?'×'+w.pellets:'')+'</b></span><span>Разброс <b>'+(w.spread*100).toFixed(1)+'</b></span><span>Магазин <b>'+w.mag+'</b></span><span>Перезарядка <b>'+w.reload.toFixed(1)+' с</b></span>'; body.appendChild(st);
      for(const [k,nm,ds] of UPG){ const lv=u[k]||0; const cost=upgCost(id,lv); const pips='<span class="pips">'+[0,1,2].map(i=>'<i class="'+(i<lv?'on':'')+'"></i>').join('')+'</span>';
        UI.row(body,nm+' '+pips,ds,[[lv>=3?'Максимум':cost+' ₴',()=>{ if(S.money<cost){ msg('Не хватает денег','#d66'); return; } S.money-=cost; S.upg[id]=Object.assign({},u,{[k]:lv+1}); SND.reload(); msg(b.n+': '+nm+' → уровень '+(lv+1),'#8c8'); save(); },lv>=3||S.money<cost]]); } }
  },
  renderMenu(body,title){
    title.textContent='Пауза';
    const mk=(t,f)=>{ const b=document.createElement('button'); b.className='big'; b.textContent=t; b.onclick=f; body.appendChild(b); };
    mk('Продолжить',()=>UI.closePanel());
    mk('Сохранить',()=>{ save(); msg('Игра сохранена','#8c8'); UI.closePanel(); });
    mk('Звук: вкл/выкл',()=>{ SND.toggle(); });
    mk('Настройки',()=>{ $('panel').hidden=true; UI.settings(false); });
    mk('Об игре',()=>{ $('panel').hidden=true; UI.about(false); });
    mk('Выйти в главное меню',()=>{ save(); $('panel').hidden=true; UI.showMenu(); });
    const h=document.createElement('div'); h.className='hint'; h.innerHTML='<h3>Управление</h3>Левая половина экрана — движение, до упора — бег.<br>'+(R3.on?'Правая половина — обзор (веди пальцем). Красная кнопка — огонь, её тоже можно вести пальцем. При стрельбе прицел слегка доводится на врага.':'Правая половина — прицел. Сильнее толкнёшь — стреляешь. Короткий тап — выстрел по ближайшему врагу.')+'<br>Болт — проверить аномалию. Сердце — быстрое лечение. ⟳ — перезарядка, ⇄ — смена оружия.<br>На клавиатуре: WASD, мышь, R, E, Q, B, H, I, P.'; body.appendChild(h);
  },
};
$('pClose').onclick=()=>UI.closePanel();
UI.init();
