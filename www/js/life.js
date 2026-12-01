'use strict';
// ===================== ЖИВАЯ ЗОНА: наводки на тайники, ПДА-лента, бродячие отряды =====================
const NAMES=['Остап','Грыць','Сирко','Панас','Левко','Орест','Захар','Назар','Мыкола','Богдан','Чумак','Кобзарь','Ворон','Бурый','Гвоздь','Хмара'];
const CHAT_LINES=[
  'Кто у Ржавого поля шатается, осторожно: кабаны пошли стадом.',
  'Нашёл «Пузырь» у воронки, продал Тарасу за полцены. Жаба душит.',
  'Слышал, после выброса у НИИ электричество по земле гуляет. Болты кидайте!',
  'Кто брал мой спальник у костра на Ветрянке — верни, будь человеком.',
  'Военные на южном блокпосту сменились. Новые злые.',
  'Тени в подвалах днём спят. Ночью лучше туда не соваться.',
  'Ищу напарника до топей, плачу горилкой.',
  'На болотах огоньки опять. Не ходите за ними.',
  'Сало у Тараса сегодня свежее, налетай.',
  'Говорят, в городе есть дом, где радио само играет. Брехня, наверное.',
  'Кто-то вскрыл мой тайник у старой фермы. Узнаю кто — найду.',
  'Детектор пищит возле каждой лужи, батарейки сели, что ли.',
  'Бандиты опять шмонают новичков на дороге. Ходите группами.',
  'В Мёртвом городе снайпер. Не высовывайтесь на проспекте.',
  'Погода портится, к выбросу, наверное.',
];
const CHAT_EVENTS={
  hromoy:'Хромого кто-то завалил! Ржавое поле теперь дышит свободнее.',
  shadeboss:'Говорят, в подвале «Полюса» стало тихо. Кто-то там постарался.',
  emitter:'Вышка в городе замолчала! Голова у всех прояснилась.',
  secach:'Старого секача больше нет. Ёрш на радостях всех угощает.',
  hawk:'Ястреба сняли. По проспекту теперь можно ходить, но осторожно.',
};
function pdaMsg(from,text){ UI.msg('ПДА · '+from+': '+text,'#b9d38a'); SND.beep(1600); }
// ---- наводки на тайники
const TIPCACHE={};
function tipSpots(loc){ if(TIPCACHE[loc]) return TIPCACHE[loc]; if(loc==='lab'){ TIPCACHE[loc]=[]; return []; }
  const m=buildMap(loc); const r=mkRng(hashStr(loc)+303); const out=[]; let tries=0;
  while(out.length<6&&tries<4000){ tries++; const x=2+Math.floor(r()*(m.w-4)), y=2+Math.floor(r()*(m.h-4)); const v=m.get(x,y); if(SOLID.has(v)||v===T.SWAMP) continue;
    const nearT=[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{ const w=m.get(x+a,y+b); return w===T.TREE||w===T.WALL||w===T.HEAP||w===T.CAR; }); if(!nearT) continue;
    if(out.some(o=>Math.abs(o.x-x)+Math.abs(o.y-y)<10)) continue; out.push({key:loc+'_tip'+out.length,loc,x,y}); }
  TIPCACHE[loc]=out; return out; }
function tipLoot(){ const ch=S.chapter||1; const L={}; L.money=Math.round(rnd(250,900)*ch);
  const w=S.slots[S.act]?ITEMS[S.slots[S.act]]:null; if(w) L[w.ammo]=Math.round(rnd(20,50));
  const meds=['medkit','bandage','antirad','food','salo','energy']; for(let i=0;i<2;i++){ const m=meds[Math.floor(Math.random()*meds.length)]; L[m]=(L[m]||0)+1; }
  if(Math.random()<0.3){ const a=['tear','fang','pulsar','shell','bubble','thorn'][Math.floor(Math.random()*6)]; L[a]=1; }
  if(Math.random()<0.15){ const ws=ch===1?['toz','aksu','ak']:['ak','vss','svd','pkm']; L[ws[Math.floor(Math.random()*ws.length)]]=1; }
  if(Math.random()<0.08){ const ar=ch===1?['strider']:['volny','orderarm']; L[ar[Math.floor(Math.random()*ar.length)]]=1; }
  if(Math.random()<0.25) L.armymed=1; return L; }
function giveTip(source){
  S.tips=S.tips||{}; const locs=S.chapter===2?['swamp','city','station','nii']:['cordon','junk','nii'];
  const all=[]; for(const l of locs) for(const sp of tipSpots(l)) if(!S.tips[sp.key]) all.push(sp);
  if(!all.length) return false; const sp=all[Math.floor(Math.random()*all.length)];
  S.tips[sp.key]={loc:sp.loc,x:sp.x,y:sp.y,items:tipLoot()};
  SND.quest(); UI.toast('Наводка на тайник',(source||'В ПДА нашлась запись')+'. Тайник: '+LOCS[sp.loc].name.split('.')[0]+'. Метка на карте ПДА.');
  if(sp.loc===S.loc) addTipStashes(G.map); return true; }
function addTipStashes(m){ if(!S.tips) return; for(const k in S.tips){ const t=S.tips[k]; if(t.loc!==m.id||S.taken['s:'+k]) continue; if(m.stashes.some(s=>s.key===k)) continue; m.stashes.push({key:k,x:t.x*TS+16,y:t.y*TS+16,items:t.items,tip:1}); }
  if(R3.on&&R3.level&&m===G.map){ for(const s of m.stashes){ if(R3.stashM.some(r=>r.s===s)) continue; const g=new THREE.Group(); g.position.set(s.x*S3,0,s.y*S3); g.add(mesh(boxG(0.7,0.4,0.45),mat('#3d4a2e'),0,0.2,0)); g.add(mesh(boxG(0.72,0.06,0.47),mat('#2a3320'),0,0.42,0)); R3.level.add(g); R3.stashM.push({s,g}); } } }
// ---- бродячие отряды
function spawnLife(id){
  if(id==='lab'||id==='station') return; const m=G.map; const r=Math.random;
  const free=()=>{ for(let k=0;k<200;k++){ const x=3+Math.floor(r()*(m.w-6)), y=3+Math.floor(r()*(m.h-6)); if(SOLID.has(m.get(x,y))||m.get(x,y)===T.SWAMP) continue; const dd=Math.hypot(x*TS-G.p.x,y*TS-G.p.y); if(dd<950) continue; if(R3.on&&Math.abs(angDiff(Math.atan2(y*TS-G.p.y,x*TS-G.p.x),R3.yaw))<1.2&&dd<1600) continue; return [x,y]; } return null; };
  if(r()<0.55){ const pt=free(); if(pt){ const n=2+Math.floor(r()*2); const type=S.chapter===2?'free':'loner'; for(let i=0;i<n;i++){ const nm=NAMES[Math.floor(r()*NAMES.length)];
        const e=spawn({type,x:(pt[0]+r()*2)*TS,y:(pt[1]+r()*2)*TS}); e.name=nm; e.dlg='roamer'; e.roam=1; e.tipGiven=false; } } }
  if(r()<0.4&&!(id==='cordon'&&S.stage<3)){ const pt=free(); if(pt){ const pool=id==='cordon'||id==='junk'?['bandit','bandit','dog']:id==='nii'?['zombie','jumper']:id==='swamp'?['dog','boar','zombie']:['order','zombie'];
      const t=pool[Math.floor(r()*pool.length)]; const n=t==='dog'?3:t==='boar'?1:2+Math.floor(r()*2); for(let i=0;i<n;i++){ const e=spawn({type:t,x:(pt[0]+r()*3)*TS,y:(pt[1]+r()*3)*TS}); e.roam=1; } } }
}
function roamTick(e,dt){ if(!e.roam) return; e.roamT=(e.roamT||0)-dt; if(e.roamT<=0){ e.roamT=rnd(15,30); const m=G.map; for(let k=0;k<30;k++){ const x=3+Math.floor(Math.random()*(m.w-6)), y=3+Math.floor(Math.random()*(m.h-6)); if(!SOLID.has(m.get(x,y))){ e.home={x:x*TS+16,y:y*TS+16}; break; } } } }
// ---- обновление
const LIFE={t:40};
function lifeUpdate(dt){
  LIFE.t-=dt; if(LIFE.t<=0){ LIFE.t=rnd(70,140); if(G.state==='play'&&S.loc!=='lab') pdaMsg(NAMES[Math.floor(Math.random()*NAMES.length)],CHAT_LINES[Math.floor(Math.random()*CHAT_LINES.length)]); }
  for(const e of G.ents) if(e.roam){ roamTick(e,dt); if(!e.target&&!e.vis&&e.home&&!e.wander){ e.wander={x:e.home.x+rnd(-60,60),y:e.home.y+rnd(-60,60)}; e.wanderT=8; } }
}
function lifeOnKill(e){ if(e.id&&CHAT_EVENTS[e.id]) setTimeout(()=>pdaMsg(NAMES[Math.floor(Math.random()*NAMES.length)],CHAT_EVENTS[e.id]),4000);
  if(ET[e.type].fac!=='mutant'&&Math.random()<0.14) e._tip=1; }
