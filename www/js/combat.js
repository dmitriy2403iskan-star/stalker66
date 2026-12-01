'use strict';
// ===================== БОЙ v2: прокачка, прицеливание, гранаты, кровотечение, звуки Зоны =====================
// ---- оружие игрока с учётом прокачки
const PWC={};
function PW(id){ const b=ITEMS[id]; if(!b) return null; const u=(S.upg&&S.upg[id])||{}; const k=id+':'+(u.d||0)+(u.a||0)+(u.m||0); if(PWC[k]) return PWC[k];
  const w=Object.assign({},b); w.dmg=b.dmg*(1+0.12*(u.d||0)); w.spread=b.spread*(1-0.15*(u.a||0)); w.reload=b.reload*(1-0.1*(u.m||0)); if(b.mag>2) w.mag=Math.round(b.mag*(1+0.2*(u.m||0)));
  return PWC[k]=w; }
const UPG=[['d','Урон','+12% урона за уровень'],['a','Точность','−15% разброса за уровень'],['m','Магазин','+20% патронов, быстрее перезарядка']];
function upgCost(id,lvl){ return Math.round(ITEMS[id].price*0.3*(lvl+1)+150); }

// ---- прицеливание
function toggleAds(){ if(!curW()) return; G.ads=!G.ads; SND.click(); }
function isScope(){ const id=S.slots[S.act]; return id==='svd'||id==='vss'; }

// ---- гранаты

function throwGren(from,ang,speed,vh){ G.grens.push({x:from.x+Math.cos(ang)*14,y:from.y+Math.sin(ang)*14,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed,h:1.4,vh:vh,t:2.4,own:from}); }
function playerGren(){ if(G.state!=='play') return; if(!has('f1')){ msg('Гранат нет','#d66'); return; } take('f1'); const pitch=R3.on?R3.pitch:0; throwGren(G.p,G.p.ang,Math.max(120,260+pitch*220),4+Math.max(0,pitch)*6); SND.bolt(); msg('Граната пошла!','#e8c860'); }
function explode(g){
  const R=170; SND.boom(); const pd=dist(g,G.p); G.shake=Math.max(G.shake,Math.max(2,16-pd/40)); G.booms.push({x:g.x,y:g.y,t:0.35});
  for(let i=0;i<46;i++){ const a=Math.random()*6.28, s=rnd(80,380); G.parts.push({x:g.x,y:g.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:0.7,max:0.7,col:i%3?'#ffb050':'#5a5048',sz:2.5}); }
  decal({k:'scorch',x:g.x,y:g.y,r:22});
  for(const a of [G.p,...G.ents]){ if(a.dead||a.nofight) continue; const d=dist(a,g); if(d>R||!los(g,a)) continue; const dmg=150*Math.pow(1-d/R,0.7); hurt(a,dmg,g.own&&g.own!==a?g.own:null);
    const k=Math.atan2(a.y-g.y,a.x-g.x); a.kx=(a.kx||0)+Math.cos(k)*300*(1-d/R); a.ky=(a.ky||0)+Math.sin(k)*300*(1-d/R); if(a===G.p&&d<R*0.7) G.hurtDir=Math.atan2(g.y-G.p.y,g.x-G.p.x); }
  alertNoise(g.x,g.y,800);
}
function updateGrens(dt){
  if(!G.grens) G.grens=[]; if(!G.booms) G.booms=[];
  for(const g of G.grens){ g.t-=dt; g.vh-=9.8*dt; g.h+=g.vh*dt; if(g.h<=0.08){ g.h=0.08; if(Math.abs(g.vh)>1.5) SND.click(); g.vh=-g.vh*0.3; g.vx*=0.55; g.vy*=0.55; }
    const nx=g.x+g.vx*dt; if(G.map.solidAt(nx,g.y)) g.vx*=-0.45; else g.x=nx; const ny=g.y+g.vy*dt; if(G.map.solidAt(g.x,ny)) g.vy*=-0.45; else g.y=ny;
    if(g.t<=0){ g.done=1; explode(g); } }
  G.grens=(G.grens||[]).filter(g=>!g.done); for(const b of G.booms) b.t-=dt; G.booms=G.booms.filter(b=>b.t>0);
}
function enemyGrenade(e,T,dt){
  e.grenT=(e.grenT==null?rnd(4,10):e.grenT)-dt; if(e.grenT>0||e.stat) return;
  if(!(T.fac==='army'||T.fac==='order'||T.fac==='bandit')) return; const tg=e.target; if(tg!==G.p||!e.lastSeen) return;
  const d=dist(e,e.lastSeen); if(d<110||d>360) return; if(e.vis&&Math.random()<0.7){ e.grenT=rnd(3,6); return; }
  e.grenT=rnd(9,16); const ang=Math.atan2(e.lastSeen.y-e.y,e.lastSeen.x-e.x); throwGren(e,ang,d/1.15,5.3);
  if(dist(e,G.p)<600) msg((ET[e.type].n||'Враг')+' бросил гранату!','#f96');
}

// ---- кровотечение
function bleedOnHit(dmg,src){ if(!src||!src.type) return; const st=stats(); if(dmg>9&&Math.random()<0.32*(1-st.arm)){ const was=S.bleed||0; S.bleed=Math.min(3,was+1); if(!was) msg('Кровотечение! Перевяжись бинтом или аптечкой.','#f55'); } }
function updateBleed(dt){ if(!S.bleed) return; S.hp-=S.bleed*0.45*dt; const st=stats(); if(st.regen>0.3&&Math.random()<dt*0.05) S.bleed=Math.max(0,S.bleed-1);
  if(Math.random()<dt*S.bleed*1.5) G.parts.push({x:G.p.x+rnd(-6,6),y:G.p.y+rnd(-6,6),vx:0,vy:0,life:0.6,max:0.6,col:'#8a1010',sz:2});
  if(Math.random()<dt*0.6*S.bleed) decal({k:'blood',x:G.p.x+rnd(-8,8),y:G.p.y+rnd(-8,8),r:rnd(1.5,3),col:'#7a0808',a:Math.random()*3}); }

// ---- далёкие звуки Зоны
const AMB={t:12};
function updateAmbience(dt){ AMB.t-=dt; if(AMB.t>0||G.state!=='play') return; AMB.t=rnd(14,38); const lab=S.loc==='lab';
  const pool=lab?['drip','hum','creak','growl']:['shots','howl','creak','crow','shots','gust']; const k=pool[Math.floor(Math.random()*pool.length)];
  if(k==='shots'){ const n=3+Math.floor(Math.random()*6); for(let i=0;i<n;i++) setTimeout(()=>SND.shot(Math.random()<0.5?'rifle':'pistol',rnd(700,1000)),i*rnd(90,160)); }
  else if(SND[k]) SND[k](); }
