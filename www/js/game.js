'use strict';
const cv=document.getElementById('cv'); const ctx=cv.getContext('2d');
let VW=0,VH=0,DPR=1,ZOOM=1;
const dk=document.createElement('canvas'), dkx=dk.getContext('2d');
const vg=document.createElement('canvas'), vgx=vg.getContext('2d');
function resize(){
  DPR=(typeof R3!=='undefined'&&R3.on)?1:Math.min(window.devicePixelRatio||1,2); VW=innerWidth; VH=innerHeight;
  cv.width=Math.round(VW*DPR); cv.height=Math.round(VH*DPR);
  ZOOM=Math.max(0.7,Math.min(2.2,VH/400))*DPR;
  dk.width=cv.width; dk.height=cv.height; vg.width=cv.width; vg.height=cv.height;
  const g=vgx.createRadialGradient(cv.width/2,cv.height/2,cv.height*0.35,cv.width/2,cv.height/2,cv.width*0.7);
  g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.75)'); vgx.clearRect(0,0,vg.width,vg.height); vgx.fillStyle=g; vgx.fillRect(0,0,vg.width,vg.height);
}
window.addEventListener('resize',resize);

// ===================== СОСТОЯНИЕ =====================
let S=null;
function newState(){ return {loc:'cordon',px:null,py:null,hp:100,rad:0,stam:100,money:400,
  inv:{pm:1,a9:64,bandage:4,medkit:2,bread:2,jacket:1}, mag:{pm:8}, slots:['pm',null], act:0, armor:'jacket', belt:[],
  flags:{farmdogs:0}, tod:8.5, weather:'clear', wT:0, stage:0, side:{}, notes:['intro'], killed:{}, taken:{}, stats:{kills:0,arts:0,time:0}, chapter:1, emiT:0}; }
const G={state:'menu',map:null,img:null,mini:null,ents:[],bodies:[],parts:[],tracers:[],bolts:[],rings:[],p:null,cam:{x:0,y:0},
  flow:null,flowT:0,time:0,shake:0,hurtFlash:0,hurtDir:null,interact:null,emission:null,guitarT:0,guitarBar:0,detT:0,radRate:0,psiRate:0,
  drunk:0,boost:0,exitMsgT:0,decals:[],amb:[],hitMark:0,rain:[],lastSafe:null,psiFx:0,boss:null,flash:0,saveT:0};
const SAVE_KEY='zona_ten_save_v1';
function save(){ if(!S||G.state==='dead') return; S.px=G.p.x; S.py=G.p.y; if(R3.on) S.yaw=R3.yaw; try{ localStorage.setItem(SAVE_KEY,JSON.stringify(S)); }catch(e){} }
function hasSave(){ try{ return !!localStorage.getItem(SAVE_KEY); }catch(e){ return false; } }
function loadSave(){ try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)); if(s&&s.loc) return s; }catch(e){} return null; }

// ===================== ПОМОЩНИКИ =====================
const rnd=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const angDiff=(a,b)=>{ let d=a-b; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; return d; };
const turnTo=(a,b,s)=>{ const d=angDiff(b,a); return a+Math.max(-s,Math.min(s,d)); };
function has(id){ return (S.inv[id]||0)>0; }
function give(id,n){ n=n||1; if(id==='money'){ S.money+=n; return; } S.inv[id]=(S.inv[id]||0)+n;
  if(id==='keycard'&&S.stage===4) advance(5);
  if(id==='backpack'&&S.side.s2===0) { S.side.s2=1; SND.quest(); UI.toast('Рюкзак Шнурка','Верни его хозяину у костра'); }
  if(ITEMS[id]&&ITEMS[id].t==='art') S.stats.arts++;
}
function take(id,n){ n=n||1; S.inv[id]=Math.max(0,(S.inv[id]||0)-n); if(!S.inv[id]) delete S.inv[id]; }
function reserved(id){ let r=0; if(S.armor===id) r++; for(const s of S.slots) if(s===id) r++; for(const b of S.belt) if(b===id) r++; return r; }
function advance(n){ S.stage=n; SND.quest(); const q=mainQuest(); UI.toast('Задание обновлено',q?q.d:''); save(); }
function addNote(k){ if(!S.notes.includes(k)){ S.notes.push(k); UI.msg('Новая запись в ПДА: '+NOTES[k].t,'#c9a227'); } }
function msg(t,c){ UI.msg(t,c); }

function stats(){
  const a=ITEMS[S.armor]||{}; let arm=a.arm||0, radp=a.radp||0, psip=a.psip||0, regen=0, radArt=0, stam=1;
  for(const id of S.belt){ const it=ITEMS[id]; if(!it) continue; arm+=it.arm||0; regen+=it.regen||0; radArt+=it.rad||0; stam+=it.stam||0; psip+=it.psip||0; }
  if(has('helm')) psip+=0.85;
  return {arm:Math.min(0.85,arm),radp:Math.min(0.9,radp),psip:Math.min(0.97,psip),regen,radArt,stam};
}

// ===================== ЗАГРУЗКА ЛОКАЦИИ =====================
const COND={ secach:()=>S.side.s3===0, lis:()=>!!S.killed.guardian };
function spawn(sp){
  const T=ET[sp.type];
  const e={type:sp.type,x:sp.x,y:sp.y,r:T.r,hp:T.hp,maxhp:T.hp,fac:T.fac,ang:Math.random()*6.28,id:sp.id,tag:sp.tag,name:sp.name,dlg:sp.dlg,stat:sp.stat,
    trader:sp.trader,nofight:sp.nofight,guitar:sp.guitar,home:{x:sp.x,y:sp.y},fireT:0,atkT:0,thinkT:Math.random()*0.4,reloadT:0,target:null,lastSeen:null,
    vis:false,seenT:0,wander:null,wanderT:Math.random()*3,strafe:1,strafeT:0,burst:0,hitT:0,anim:Math.random()*10,charge:0,leapT:1+Math.random()*2,leapA:0,
    reveal:0,stuck:0,detour:0,detourT:0,kx:0,ky:0,phaseT:3,psiT:6,spawned:0,awake:false};
  if(T.wpn){ e.wpn=T.wpn[Math.floor(Math.random()*T.wpn.length)]; e.mag=ITEMS[e.wpn].mag; }
  if(sp.guitar) e.act='sit'; else if(sp.name==='Часовой') e.act='patrol'; else if(sp.dlg&&sp.stat&&!sp.trader&&!sp.nofight) e.act='camp';
  G.ents.push(e); return e;
}
function enterLoc(id,tx,ty,fromSave){
  S.loc=id; const m=buildMap(id); G.map=m; G.img=R3.on?null:bakeMap(m); G.mini=bakeMini(m);
  G.ents=[]; G.bodies=[]; G.parts=[]; G.tracers=[]; G.bolts=[]; G.rings=[]; G.grens=[]; G.booms=[]; G.boss=null; G.ads=false;
  if(fromSave&&S.px!=null){ G.p.x=S.px; G.p.y=S.py; }
  else { const st=tx!=null?[tx,ty]:m.start; G.p.x=st[0]*TS+16; G.p.y=st[1]*TS+16; }
  G.lastSafe={x:G.p.x,y:G.p.y};
  for(const sp of m.ents){ if(sp.id&&S.killed[sp.id]) continue; if(sp.cond&&!(typeof sp.cond==='function'?sp.cond():COND[sp.cond]())) continue; spawn(sp); }
  addTipStashes(m); if(!fromSave||true) spawnLife(id);
  G.decals=[]; if(id==='junk'&&S.side.raid===0) spawnRaid(JOBNEED.raid-(S.flags.k_raid||0));
  if(S.tod==null){ S.tod=8.5; S.weather='clear'; S.wT=0; }
  m.arts=m.arts.filter(a=>!S.taken['a:'+a.key]);
  if(id==='city'&&S.flags.emitter) m.psis=[];
  G.cam.x=G.p.x; G.cam.y=G.p.y;
  if(R3.on){ buildLevel(m); if(!fromSave){ const cx=m.w*TS/2, cy=m.h*TS/2; R3.yaw=Math.atan2(cy-G.p.y,cx-G.p.x); R3.pitch=0; } else if(S.yaw!=null) R3.yaw=S.yaw; }
  SND.ambient(m.amb); SND.rain(isOutdoor()&&S.weather==='rain'); UI.locName(m.name);
  computeFlow();
  if(id==='lab'&&S.stage===5) advance(6);
  if(id==='station'&&S.stage===12){ advance(13); setTimeout(()=>UI.cine([{t:'Северная станция. Над ней не летают даже вороны.'},{who:'Голос в голове',t:'Ты пришёл за ним. Все приходят за кем-то.'},{t:'Сердце защищено пси-контурами. Три рубильника во дворе. Сначала они.'}]),300); }
  save();
}

// ===================== КОЛЛИЗИИ / ВИДИМОСТЬ =====================
function collide(x,y,r){ const m=G.map; for(let k=0;k<8;k++){ const a=k*Math.PI/4; if(m.solidAt(x+Math.cos(a)*r*0.9,y+Math.sin(a)*r*0.9)) return true; } return m.solidAt(x,y); }
function moveCircle(e,dx,dy){
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/6)); dx/=steps; dy/=steps; let moved=0;
  for(let s=0;s<steps;s++){
    if(!collide(e.x+dx,e.y,e.r)){ e.x+=dx; moved+=Math.abs(dx); }
    if(!collide(e.x,e.y+dy,e.r)){ e.y+=dy; moved+=Math.abs(dy); }
  }
  return moved;
}
function los(a,b,maxd){ const m=G.map; const dx=b.x-a.x, dy=b.y-a.y, d=Math.hypot(dx,dy); if(maxd&&d>maxd) return false; const n=Math.ceil(d/12);
  for(let i=1;i<n;i++){ if(m.shotAt(a.x+dx*i/n,a.y+dy*i/n)) return false; } return true; }
function computeFlow(){
  const m=G.map, w=m.w, h=m.h; if(!G.flow||G.flow.length!==w*h) G.flow=new Int16Array(w*h);
  const f=G.flow; f.fill(-1); const sx=Math.floor(G.p.x/TS), sy=Math.floor(G.p.y/TS);
  const q=new Int32Array(w*h); let qh=0,qt=0; f[sy*w+sx]=0; q[qt++]=sy*w+sx;
  while(qh<qt){ const c=q[qh++]; const cx=c%w, cy=(c/w)|0, cd=f[c]; if(cd>50) continue;
    const nb=[[1,0],[-1,0],[0,1],[0,-1]];
    for(const [ox,oy] of nb){ const nx=cx+ox, ny=cy+oy; if(nx<0||ny<0||nx>=w||ny>=h) continue; const ni=ny*w+nx; if(f[ni]>=0||SOLID.has(m.t[ni])) continue; f[ni]=cd+1; q[qt++]=ni; } }
}
function flowDir(e){
  const m=G.map, w=m.w, tx=Math.floor(e.x/TS), ty=Math.floor(e.y/TS), f=G.flow; const cur=f[ty*w+tx];
  let best=-1,bv=cur<0?9999:cur,bx=0,by=0;
  for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    const nx=tx+ox, ny=ty+oy; if(nx<0||ny<0||nx>=m.w||ny>=m.h) continue; const v=f[ny*w+nx]; if(v<0) continue;
    if(ox&&oy&&(SOLID.has(m.get(tx+ox,ty))||SOLID.has(m.get(tx,ty+oy)))) continue;
    if(v<bv){ bv=v; best=1; bx=nx; by=ny; } }
  if(best<0) return null; return Math.atan2(by*TS+16-e.y,bx*TS+16-e.x);
}

// ===================== БОЙ =====================
function shoot(sh,ang,w,dmgm){
  const m=G.map, isP=sh===G.p; const T=isP?null:ET[sh.type];
  let sp=w.spread*(isP?(G.p.moving?1.35:1)*(G.drunk>0?1.6:1)*(G.ads?0.4:1):T.acc*(G.p.moving?1.3:0.9)*DF().acc);
  const pel=w.pellets||1;
  for(let k=0;k<pel;k++){
    const a=ang+(Math.random()-0.5)*2*sp; const c=Math.cos(a), s=Math.sin(a);
    const sx=sh.x+c*(sh.r+6), sy=sh.y+s*(sh.r+6);
    let L=w.range; for(let t=0;t<w.range;t+=6){ if(m.shotAt(sx+c*t,sy+s*t)){ L=t; break; } }
    let hit=null, ht=L, hpp=99; const list=isP?G.ents:[G.p,...G.ents];
    for(const e of list){ if(e===sh||e.dead) continue;
      if(isP){ if(!hostile('player',e.fac)||e.nofight) continue; } else if(!hostile(sh.fac,e.fac)) continue;
      const fx=e.x-sx, fy=e.y-sy, pr=fx*c+fy*s; if(pr<0||pr>ht) continue; const pp=Math.abs(fx*s-fy*c); if(pp<e.r){ ht=pr-Math.sqrt(e.r*e.r-pp*pp); hit=e; hpp=pp; } }
    G.tracers.push({x1:sx,y1:sy,x2:sx+c*ht,y2:sy+s*ht,life:0.07,p:isP});
    if(hit){ let mul=1; if(isP){ G.hitMark=0.15; const bd=ET[hit.type]&&ET[hit.type].body; if(hpp<hit.r*0.33&&bd!=='guardian'&&bd!=='boar'){ mul=2; G.headshot=0.7; } } hurt(hit,w.dmg*(dmgm||1)*mul*(isP?DF().pdmg:1),sh); blood(sx+c*ht,sy+s*ht,a,hit); }
    else if(ht<w.range){ if(Math.random()<0.3) decal({k:'hole',x:sx+c*ht,y:sy+s*ht}); for(let i=0;i<3;i++) G.parts.push({x:sx+c*ht,y:sy+s*ht,vx:rnd(-80,80)-c*60,vy:rnd(-80,80)-s*60,life:0.25,max:0.25,col:'#ffd27a',sz:1.5}); }
  }
  G.flash=isP?0.06:G.flash;
  if(isP||dist(sh,G.p)<700) sh.muzzle=0.06;
}
function decal(d){ G.decals.push(d); if(G.decals.length>260) G.decals.shift(); }
function blood(x,y,a,e){ const mut=e!==G.p&&ET[e.type].fac==='mutant'; const col=e.type==='shade'||e.type==='shadeboss'?'#9fd8ff':mut?'#5a2a1a':'#8a1010';
  for(let i=0;i<5;i++) G.parts.push({x,y,vx:Math.cos(a)*rnd(40,140)+rnd(-40,40),vy:Math.sin(a)*rnd(40,140)+rnd(-40,40),life:0.4,max:0.4,col,sz:2});
  if(Math.random()<0.5) decal({k:'blood',x:x+Math.cos(a)*rnd(6,20),y:y+Math.sin(a)*rnd(6,20),r:rnd(2,5),col,a:Math.random()*3}); }
function hurt(t,dmg,src){
  if(!t||t.dead) return;
  if(t===G.p){ if(G.state!=='play') return; const st=stats(); dmg*=DF().dmg; if(S.hp<25&&CFG.diff!=='hard') dmg*=0.6; G.lastHurt=G.time; S.hp-=dmg*(1-st.arm); bleedOnHit(dmg*(1-st.arm),src); G.hurtFlash=Math.min(0.6,G.hurtFlash+0.25+dmg/100);
    if(src&&src.x!=null) G.hurtDir=Math.atan2(src.y-G.p.y,src.x-G.p.x); if(Math.random()<0.5) SND.hurt(); G.shake=Math.max(G.shake,3);
    if(S.hp<=0) playerDie(src&&src.type?('Убит: '+ET[src.type].n):'Вы погибли'); return; }
  if(t.nofight||t.type==='lis') return;
  const T=ET[t.type]; t.hp-=dmg*(1-(T.armor||0)); t.hitT=0.15; t.reveal=1.2;
  if(src&&src!==t&&src.x!=null&&hostile(t.fac,src.fac||'player')){ t.target=src; t.lastSeen={x:src.x,y:src.y}; t.thinkT=Math.min(t.thinkT,0.1); }
  if(T.boss&&src===G.p) G.boss=t;
  if(t.hp<=0) kill(t,src);
}
function kill(e,src){
  lifeOnKill(e); e.dead=true; const i=G.ents.indexOf(e); if(i>=0) G.ents.splice(i,1);
  G.bodies.push({x:e.x,y:e.y,ang:e.ang,type:e.type,loot:genLoot(e),searched:false,wpn:e.wpn,tip:e._tip});
  { const T0=ET[e.type]; decal({k:'pool',x:e.x+rnd(-4,4),y:e.y+rnd(-4,4),r:T0.r*1.3,col:(e.type==='shade'||e.type==='shadeboss')?'rgba(140,200,230,0.25)':T0.fac==='mutant'?'rgba(70,30,15,0.55)':'rgba(90,8,8,0.55)'}); }
  if(e.id) S.killed[e.id]=1;
  if(src===G.p) S.stats.kills++;
  if(G.boss===e) G.boss=null;
  const T=ET[e.type]; if(T.fac==='mutant'&&dist(e,G.p)<500) SND.growl();
  onKill(e);
}
function genLoot(e){
  const T=ET[e.type], L={};
  if(T.money&&T.money[1]>0) L.money=Math.round(rnd(T.money[0],T.money[1]));
  if(e.wpn&&T.fac!=='mutant'&&!T.boss){ const w=ITEMS[e.wpn]; L[w.ammo]=Math.round(rnd(8,24)); if(Math.random()<0.22) L[e.wpn]=1; }
  for(const [id,ch] of (T.loot||[])) if(Math.random()<ch) L[id]=(L[id]||0)+1;
  return L;
}
function spawnRaid(n){ for(let i=0;i<n;i++){ const e=spawn({type:'bandit',x:(36+Math.random()*4)*TS,y:(60+Math.random()*4)*TS}); e.tag='job:raid'; e.lastSeen={x:16*TS,y:57*TS}; e.target=null; e.home={x:18*TS,y:57*TS}; } }
function onKill(e){
  if(e.tag&&e.tag.startsWith('job:')){ const j=e.tag.slice(4); S.flags['k_'+j]=(S.flags['k_'+j]||0)+1; const n=S.flags['k_'+j], need=JOBNEED[j];
    if(S.side[j]===0){ if(n>=need){ S.side[j]=1; SND.quest(); UI.toast(SIDE[j].t,SIDE[j].stages[1]); } else msg(JOBTEXT[j]+': '+n+'/'+need); } }
  if(e.id==='hawk'&&S.side.hawk===0){ S.side.hawk=9; give('money',3000); SND.quest(); UI.toast('Ястреб убит','Вольные перевели 3000 грн по рации'); }
  if(e.tag==='farmdog'){ S.flags.farmdogs=(S.flags.farmdogs||0)+1; if(S.stage===1){ if(S.flags.farmdogs>=6) advance(2); else msg('Псов на ферме: '+S.flags.farmdogs+'/6'); } }
  if(e.id==='hromoy') msg('Хромой мёртв. Обыщи тело.','#c9a227');
  if(e.id==='shadeboss') msg('Тишина... Ищи следы Лиса.','#c9a227');
  if(e.id==='secach'&&S.side.s3===0){ S.side.s3=1; SND.quest(); UI.toast('Старый секач убит','Забери клык и вернись к Ершу'); }
  if(e.id==='guardian'){ advance(14); spawn(LOCS_STATION_LIS()); G.shake=12; SND.boom(); }
}
function LOCS_STATION_LIS(){ return G.map.ents.find(s=>s.type==='lis'); }
function alertNoise(x,y,r){ for(const e of G.ents){ if(e.stat||e.nofight) continue; if(hostile(e.fac,'player')&&Math.hypot(e.x-x,e.y-y)<r&&!e.vis){ e.target=G.p; e.lastSeen={x,y}; } } }

function playerDie(reason){ if(G.state==='dead') return; G.state='dead'; S.hp=0; SND.siren(false); UI.death(reason); }

// ===================== ИГРОК =====================
function curW(){ const id=S.slots[S.act]; return id?PW(id):null; }
function startReload(){
  const id=S.slots[S.act]; if(!id||G.p.reloadT>0) return; const w=PW(id);
  if((S.mag[id]||0)>=w.mag) return; if(!has(w.ammo)){ msg('Нет патронов: '+ITEMS[w.ammo].n,'#d66'); SND.empty(); return; }
  G.p.reloadT=w.reload; G.p.reloadId=id; SND.reload();
}
function finishReload(){ const id=G.p.reloadId; if(!id||S.slots[S.act]!==id) return; const w=PW(id); const need=w.mag-(S.mag[id]||0); const n=Math.min(need,S.inv[w.ammo]||0); S.mag[id]=(S.mag[id]||0)+n; take(w.ammo,n); }
function playerFire(){
  const id=S.slots[S.act]; if(!id) return; const w=PW(id); const p=G.p;
  if(p.reloadT>0||p.fireT>0) return;
  if((S.mag[id]||0)<=0){ p.fireT=0.35; if(has(w.ammo)) startReload(); else { SND.empty(); msg('Нет патронов','#d66'); } return; }
  S.mag[id]--; p.fireT=w.rate; shoot(p,p.ang,w,1); { const ca=p.ang+Math.PI/2+rnd(-0.4,0.4); decal({k:'shell',x:p.x+Math.cos(ca)*rnd(14,26),y:p.y+Math.sin(ca)*rnd(14,26),a:Math.random()*3,big:!!w.pellets}); } SND.shot(w.snd); G.shake=Math.max(G.shake,w.dmg>60?7:w.pellets?5:2);
  alertNoise(p.x,p.y,w.snd==='silenced'?160:650);
  if(S.mag[id]===0&&has(w.ammo)) setTimeout(()=>{ if(G.state==='play') startReload(); },150);
}
function swapWeapon(){ if(G.p.reloadT>0) return; const o=1-S.act; if(S.slots[o]){ S.act=o; SND.click(); msg(ITEMS[S.slots[o]].n); } }
function quickHeal(){ if(S.bleed&&has('bandage')){ useItem('bandage'); return; } for(const id of ['medkit','armymed','bandage','food','salo','bread']){ if(has(id)){ useItem(id); return; } } msg('Нечем лечиться','#d66'); }
function useItem(id){
  const it=ITEMS[id]; if(!it||!has(id)) return;
  if(it.t==='med'){ take(id); if(id==='bandage') S.bleed=Math.max(0,(S.bleed||0)-2); if(id==='medkit'||id==='armymed') S.bleed=0; if(it.hp) S.hp=Math.min(100,S.hp+it.hp); if(it.rad) S.rad=Math.max(0,S.rad+it.rad); if(it.stam) S.stam=Math.min(100,S.stam+it.stam); if(it.drunk) G.drunk=12; if(it.boost) G.boost=it.boost; SND.pickup(); msg('Использовано: '+it.n,'#8c8'); }
  else if(it.t==='weapon'){ if(S.slots.includes(id)){ S.act=S.slots.indexOf(id); return; } const slot=S.slots[0]===null?0:S.slots[1]===null?1:S.act; S.slots[slot]=id; S.act=slot; if(S.mag[id]==null) S.mag[id]=0; SND.click(); }
  else if(it.t==='armor'){ S.armor=id; SND.click(); msg('Надето: '+it.n); }
  else if(it.t==='art'){ const cnt=S.belt.filter(b=>b===id).length; if(cnt<S.inv[id]&&S.belt.length<3){ S.belt.push(id); SND.pickup(); msg('На пояс: '+it.n,'#c9a227'); } else if(S.belt.length>=3) msg('Пояс полон (3 слота)','#d66'); }
}
function throwBolt(){ const p=G.p; G.bolts.push({x:p.x,y:p.y,vx:Math.cos(p.ang)*320,vy:Math.sin(p.ang)*320,life:0.75}); SND.bolt(); }

function aimAssist(ang){
  const w=curW(); if(!w) return ang; let best=null,bd=0.28;
  for(const e of G.ents){ if(!hostile('player',e.fac)||e.nofight) continue; const T=ET[e.type]; if(T.invis&&e.reveal<=0&&dist(e,G.p)>80) continue;
    const d=dist(e,G.p); if(d>w.range) continue; const da=Math.abs(angDiff(Math.atan2(e.y-G.p.y,e.x-G.p.x),ang)); if(da<bd&&los(G.p,e)){ bd=da; best=e; } }
  if(!best) return ang; const ta=Math.atan2(best.y-G.p.y,best.x-G.p.x); return ang+angDiff(ta,ang)*0.75;
}

function inShelter(o){ for(const s of G.map.shelters) if(o.x>s.x&&o.x<s.x+s.w&&o.y>s.y&&o.y<s.y+s.h) return true; return false; }

// ===================== ВЫБРОС =====================
function startEmission(scripted){
  if(G.emission) return; G.emission={t:scripted?55:60,phase:'warn'}; S.emiT=0; SND.siren(true);
  UI.toast('ВЫБРОС!','Срочно найди укрытие. Метки укрытий — на радаре.'); msg('Внимание всем! Надвигается выброс! Всем в укрытия!','#f55');
}
function updateEmission(dt){
  const E=G.emission;
  if(!E){ if(S.chapter===2&&(S.loc==='swamp'||S.loc==='city')&&S.stage>=10){ S.emiT+=dt; if(S.emiT>480) startEmission(false); } return; }
  E.t-=dt;
  if(E.phase==='warn'){ if(Math.random()<dt*0.8) G.shake=Math.max(G.shake,2);
    if(E.t<=0){ E.phase='blast'; E.t=5; SND.boom(); G.shake=14; SND.siren(false);
      if(!inShelter(G.p)) { playerDie('Вас накрыло выбросом'); return; }
      for(const e of [...G.ents]) if(!e.nofight&&!e.stat&&!inShelter(e)&&!ET[e.type].boss) kill(e,null);
    } }
  else if(E.phase==='blast'){ G.shake=Math.max(G.shake,4); if(E.t<=0){ G.emission=null; for(const k in S.taken) if(k.startsWith('a:')) delete S.taken[k];
      msg('Выброс закончился. В аномалиях снова появятся артефакты.','#c9a227'); if(S.stage===9) advance(10); save(); } }
}

// ===================== ИИ =====================
function findTarget(e){
  const T=ET[e.type]; const sight=T.sight||400; const c=[];
  if(G.state==='play'&&hostile(e.fac,'player')) c.push(G.p);
  for(const o of G.ents){ if(o===e||o.dead||o.nofight) continue; if(hostile(e.fac,o.fac)) c.push(o); }
  c.sort((a,b)=>dist(a,e)-dist(b,e));
  let checks=0; for(const o of c){ const d=dist(o,e); if(d>sight) break; if(++checks>4) break;
    if(ET[o.type]?.invis&&o.reveal<=0&&d>90) continue;
    if(los(e,o)) return o; }
  return null;
}
function moveDir(e,dir,spd,dt){
  if(e.detourT>0){ e.detourT-=dt; dir+=e.detour; }
  let vx=Math.cos(dir)*spd, vy=Math.sin(dir)*spd;
  for(const a of G.map.anoms){ const dx=e.x-a.x, dy=e.y-a.y, d=Math.hypot(dx,dy), R=a.r*1.5+e.r; if(d<R&&d>0.1){ const f=(1-d/R)*spd*1.6; vx+=dx/d*f; vy+=dy/d*f; } }
  for(const o of G.ents){ if(o===e) continue; const dx=e.x-o.x, dy=e.y-o.y, d=Math.hypot(dx,dy), R=e.r+o.r; if(d<R&&d>0.1){ vx+=dx/d*60; vy+=dy/d*60; } }
  const want=Math.hypot(vx,vy)*dt; const got=moveCircle(e,vx*dt,vy*dt);
  if(want>0.5&&got<want*0.3){ e.stuck+=dt; if(e.stuck>0.4){ e.stuck=0; e.detour=(Math.random()<0.5?1:-1)*rnd(0.9,1.6); e.detourT=0.7; } } else e.stuck=Math.max(0,e.stuck-dt);
}
function wander(e,T,dt){
  if(e.stat) return; e.wanderT-=dt;
  if(e.wanderT<=0){ e.wanderT=rnd(2,5); e.wander=Math.random()<0.4?null:{x:e.home.x+rnd(-150,150),y:e.home.y+rnd(-150,150)}; }
  if(e.wander){ const d=dist(e,e.wander); if(d<12){ e.wander=null; return; } const a=Math.atan2(e.wander.y-e.y,e.wander.x-e.x); e.ang=turnTo(e.ang,a,dt*4); moveDir(e,a,T.spd*0.35,dt); }
}
function goTo(e,T,dt,spdMul){
  let dir=null; const tg=e.target;
  if(e.vis&&tg) dir=Math.atan2(tg.y-e.y,tg.x-e.x);
  else if(tg===G.p&&G.flow&&dist(e,G.p)<1500) dir=flowDir(e);
  if(dir==null&&e.lastSeen){ if(dist(e,e.lastSeen)<16){ e.lastSeen=null; e.target=null; return; } dir=Math.atan2(e.lastSeen.y-e.y,e.lastSeen.x-e.x); }
  if(dir==null){ e.target=null; return; }
  if(e.type==='dog') dir+=Math.sin(e.anim*5)*0.35;
  moveDir(e,dir,T.spd*(spdMul||1),dt); if(!e.vis||T.melee) e.ang=turnTo(e.ang,dir,dt*8);
}
function aiUpdate(e,dt){
  const T=ET[e.type]; e.anim+=dt; e.fireT-=dt; e.atkT-=dt; e.thinkT-=dt; e.hitT-=dt; e.reveal-=dt; if(e.muzzle) e.muzzle-=dt;
  if(e.kx||e.ky){ moveCircle(e,e.kx*dt,e.ky*dt); e.kx*=0.9; e.ky*=0.9; if(Math.abs(e.kx)+Math.abs(e.ky)<5){e.kx=0;e.ky=0;} }
  if(e.type==='lis'||(e.nofight&&!T.wpn)){ e.ang=turnTo(e.ang,Math.atan2(G.p.y-e.y,G.p.x-e.x),dt*3); return; }
  if(e.thinkT<=0){ e.thinkT=rnd(0.25,0.45); const t=e.nofight?null:findTarget(e);
    if(t){ if(!e.vis&&t===G.p&&T.fac==='mutant'&&dist(e,G.p)<450){ if(e.type==='dog') SND.bark(); else if(T.invis) SND.shadeHiss(); }
      e.target=t; e.vis=true; e.lastSeen={x:t.x,y:t.y}; } else e.vis=false; }
  if(e.target&&(e.target.dead||(e.target===G.p&&G.state!=='play'))){ e.target=null; e.vis=false; }
  const tg=e.target; if(tg&&e.vis) e.lastSeen={x:tg.x,y:tg.y};
  if(e.act&&!(e.target&&e.vis)){ npcActivity(e,T,dt); return; } e.sitting=false;
  if(e.nofight&&e.stat){ e.ang=turnTo(e.ang,Math.atan2(G.p.y-e.y,G.p.x-e.x),dt*2); return; }
  if(e.type==='guardian') return guardianAI(e,T,dt);
  if(T.melee) meleeAI(e,T,dt); else shooterAI(e,T,dt);
}
function npcActivity(e,T,dt){
  e.actT=(e.actT||0)-dt; const m=G.map;
  const near=(ax,ay,r)=>{ for(let k=0;k<20;k++){ const x=ax+rnd(-r,r), y=ay+rnd(-r,r); if(!collide(x,y,e.r)) return {x,y}; } return null; };
  if(e.act==='sit'){ if(!e.sitSpot){ e.sitSpot={x:e.x,y:e.y}; } const fire=m.objs.find(o=>o.kind==='campfire'&&Math.hypot(o.x-e.x,o.y-e.y)<220); e.sitting=true; if(fire) e.ang=turnTo(e.ang,Math.atan2(fire.y-e.y,fire.x-e.x),dt*2); return; }
  if(e.goal){ const d=Math.hypot(e.goal.x-e.x,e.goal.y-e.y); if(d<10||e.actT<-12){ e.goal=null; e.actT=rnd(3,8); if(e.goSit){ e.sitting=true; e.actT=rnd(12,22); } } else { e.sitting=false; const a=Math.atan2(e.goal.y-e.y,e.goal.x-e.x); e.ang=turnTo(e.ang,a,dt*5); moveDir(e,a,42,dt); } return; }
  if(e.actT>0){ if(!e.sitting&&Math.random()<dt*0.3) e.lookA=e.ang+rnd(-1.2,1.2); if(e.lookA!=null) e.ang=turnTo(e.ang,e.lookA,dt*1.5); if(dist(e,G.p)<90&&!e.sitting) e.ang=turnTo(e.ang,Math.atan2(G.p.y-e.y,G.p.x-e.x),dt*3); return; }
  e.sitting=false; e.goSit=false;
  if(e.act==='patrol'){ e.pi=((e.pi||0)+1)%3; const offs=[[0,0],[120,0],[0,120]]; e.goal={x:e.home.x+offs[e.pi][0],y:e.home.y+offs[e.pi][1]}; if(collide(e.goal.x,e.goal.y,e.r)) e.goal=near(e.home.x,e.home.y,60); e.actT=0; return; }
  const fire=m.objs.find(o=>o.kind==='campfire'&&Math.hypot(o.x-e.home.x,o.y-e.home.y)<320);
  if(fire&&Math.random()<0.4){ const a=Math.random()*6.28; const g=near(fire.x+Math.cos(a)*44,fire.y+Math.sin(a)*44,6); if(g){ e.goal=g; e.goSit=true; e.actT=0; return; } }
  e.goal=near(e.home.x,e.home.y,130); e.actT=0;
}
function meleeAI(e,T,dt){
  const tg=e.target; if(!tg){ wander(e,T,dt); return; }
  if(T.boss&&tg===G.p&&dist(e,G.p)<500) G.boss=e;
  const dx=tg.x-e.x, dy=tg.y-e.y, d=Math.hypot(dx,dy);
  if(T.charge){
    if(e.charge>0){ e.charge-=dt; moveCircle(e,e.cdx*310*dt,e.cdy*310*dt); e.ang=Math.atan2(e.cdy,e.cdx); if(d<e.r+tg.r+6&&e.atkT<=0){ hurt(tg,T.melee*1.4,e); e.atkT=T.atk; e.charge=0; if(tg===G.p){ G.p.kx=e.cdx*350; G.p.ky=e.cdy*350; } } return; }
    if(e.vis&&d<240&&d>70&&e.atkT<=-1.2){ e.charge=0.75; e.cdx=dx/d; e.cdy=dy/d; e.atkT=0.3; if(dist(e,G.p)<500) SND.squeal(); return; }
  }
  if(T.leap){ e.leapT-=dt;
    if(e.leapA>0){ e.leapA-=dt; moveCircle(e,e.ldx*360*dt,e.ldy*360*dt); if(d<e.r+tg.r+6&&e.atkT<=0){ hurt(tg,T.melee,e); e.atkT=T.atk; } return; }
    if(e.vis&&d<210&&d>70&&e.leapT<=0){ e.leapA=0.42; e.leapT=rnd(2,3); e.ldx=dx/d; e.ldy=dy/d; return; } }
  if(d<e.r+tg.r+7){ e.ang=Math.atan2(dy,dx); if(e.atkT<=0){ if(tg===G.p&&!T.boss){ const now=G.time; G.melAt=(G.melAt||[]).filter(t=>now-t<0.8); if(G.melAt.length>=DF().mel){ e.atkT=rnd(0.3,0.7); moveDir(e,Math.atan2(dy,dx)+Math.PI/2,T.spd*0.5,dt); return; } G.melAt.push(now); } hurt(tg,T.melee,e); e.atkT=T.atk; if(T.invis) e.reveal=0.8; } return; }
  goTo(e,T,dt, T.invis&&d<160?1.2:1);
}
function shooterAI(e,T,dt){
  enemyGrenade(e,T,dt);
  const tg=e.target, w=ITEMS[e.wpn];
  if(e.reloadT>0){ e.reloadT-=dt; if(e.reloadT<=0) e.mag=w.mag; }
  if(!tg){ e.seenT=0; wander(e,T,dt); return; }
  const dx=tg.x-e.x, dy=tg.y-e.y, d=Math.hypot(dx,dy), a=Math.atan2(dy,dx);
  if(e.vis){
    e.seenT+=dt; e.ang=turnTo(e.ang,a,dt*5);
    if(!e.stat){ const ideal=Math.min(w.range*0.55,e.type==='osniper'?520:300);
      let dir, sm=1; if(d>ideal*1.25) dir=a; else if(d<ideal*0.5) dir=a+Math.PI; else { e.strafeT-=dt; if(e.strafeT<=0){ e.strafeT=rnd(0.8,2.2); e.strafe=Math.random()<0.5?1:-1; if(Math.random()<0.25) e.strafe=0; } dir=a+Math.PI/2*e.strafe; sm=e.strafe?0.7:0; }
      if(sm>0) moveDir(e,dir,T.spd*sm,dt); }
    if(e.reloadT<=0&&e.seenT>T.react+DF().react&&e.fireT<=0&&Math.abs(angDiff(a,e.ang))<0.3&&d<w.range){
      if(e.mag<=0){ e.reloadT=w.reload; }
      else { e.mag--; shoot(e,e.ang,w,T.dmgm); const pd=dist(e,G.p); if(pd<900) SND.shot(w.snd,pd);
        e.fireT=w.rate*(w.auto?2.4:2.0); if(w.auto){ e.burst++; if(e.burst>rnd(2,5)){ e.burst=0; e.fireT=rnd(0.9,1.6); } } } }
  } else { e.seenT=Math.max(0,e.seenT-dt*0.5); if(!e.stat) goTo(e,T,dt,0.85); }
}
function guardianAI(e,T,dt){
  const p=G.p, d=dist(e,p);
  if(!e.awake){ if(d<330&&S.flags.contours) { e.awake=true; G.boss=e; SND.psi(); msg('Страж Сердца пробудился!','#f55'); } else return; }
  G.boss=e; e.phaseT-=dt; e.psiT-=dt;
  const a=Math.atan2(p.y-e.y,p.x-e.x); e.ang=turnTo(e.ang,a,dt*2);
  if(d<e.r+p.r+8){ if(e.atkT<=0){ hurt(p,T.melee,e); e.atkT=T.atk; p.kx=Math.cos(a)*400; p.ky=Math.sin(a)*400; } }
  else moveDir(e,a,T.spd*(e.hp<e.maxhp*0.4?1.5:1),dt);
  if(e.phaseT<=0){ e.phaseT=e.hp<e.maxhp*0.5?2.6:3.6; G.rings.push({x:e.x,y:e.y,r:e.r,max:340,hit:false}); SND.grav(); }
  if(e.psiT<=0){ e.psiT=7; G.psiFx=1.2; SND.psi(); hurt(p,has('helm')?4:14,null); }
  if(e.spawned===0&&e.hp<e.maxhp*0.6){ e.spawned=1; for(let i=0;i<2;i++){ const s=spawn({type:'shade',x:e.x+rnd(-80,80),y:e.y+rnd(40,90)}); s.target=p; } msg('Из темноты выходят Тени!','#f55'); }
  if(e.spawned===1&&e.hp<e.maxhp*0.3){ e.spawned=2; for(let i=0;i<3;i++){ const s=spawn({type:'shade',x:e.x+rnd(-90,90),y:e.y+rnd(40,90)}); s.target=p; } }
}

// ===================== ОСНОВНОЙ ЦИКЛ =====================
function update(dt){
  const p=G.p, m=G.map; G.time+=dt;
  if(G.state!=='play'||!S||!m) return; S.stats.time+=dt;
  const st=stats();
  // движение
  let mx=IN.mx, my=IN.my; const mg=Math.min(1,Math.hypot(mx,my)); if(mg>1){ mx/=mg; my/=mg; }
  let spd=(R3.on?105:125)*((ITEMS[S.armor]||{}).slow||1)*(G.ads?0.55:1);
  const sprint=mg>0.9&&S.stam>3&&!IN.firing;
  if(sprint){ spd*=1.6; S.stam-=20*dt; } else S.stam=Math.min(100,S.stam+(13*st.stam+(G.boost>0?35:0))*dt);
  const tile=m.get(Math.floor(p.x/TS),Math.floor(p.y/TS)); if(tile===T.SWAMP) spd*=0.65;
  for(const a of m.anoms) if(a.type==='acid'&&Math.hypot(p.x-a.x,p.y-a.y)<a.r) spd*=0.55;
  if(G.drunk>0){ mx+=Math.sin(G.time*2)*0.25*mg; my+=Math.cos(G.time*1.7)*0.25*mg; }
  if(R3.on){ const f=-my, st=mx, cy=Math.cos(R3.yaw), sy=Math.sin(R3.yaw); mx=cy*f-sy*st; my=sy*f+cy*st; }
  p.moving=mg>0.1;
  if(p.moving){ moveCircle(p,mx*spd*dt,my*spd*dt); p.walk+=dt*spd/22; if(Math.floor(p.walk)!==p.lastStep){ p.lastStep=Math.floor(p.walk); if(p.lastStep%2===0) SND.step(); } }
  for(const e of G.ents){ const dx=p.x-e.x, dy=p.y-e.y, d=Math.hypot(dx,dy), R=p.r+e.r-2; if(d<R&&d>0.01){ moveCircle(p,dx/d*(R-d),dy/d*(R-d)); } }
  if(p.kx||p.ky){ moveCircle(p,p.kx*dt,p.ky*dt); p.kx*=0.88; p.ky*=0.88; if(Math.abs(p.kx)+Math.abs(p.ky)<5){p.kx=0;p.ky=0;} }
  // прицел
  if(R3.on){ if(IN.firing){ const w=curW(); if(w){ let best=null,bd=0.13; for(const e of G.ents){ if(!hostile('player',e.fac)||e.nofight) continue; if(ET[e.type].invis&&e.reveal<=0&&dist(e,p)>80) continue; const d=dist(e,p); if(d>w.range) continue; const da=Math.abs(angDiff(Math.atan2(e.y-p.y,e.x-p.x),R3.yaw)); if(da<bd&&los(p,e)){ bd=da; best=e; } } if(best) R3.yaw+=angDiff(Math.atan2(best.y-p.y,best.x-p.x),R3.yaw)*Math.min(1,dt*7); } } p.ang=R3.yaw; }
  else if(IN.aiming){ p.ang=aimAssist(Math.atan2(IN.ay,IN.ax)); }
  else if(IN.mouseAim){ p.ang=Math.atan2(IN.mwy-p.y,IN.mwx-p.x); }
  else if(p.moving) p.ang=turnTo(p.ang,Math.atan2(my,mx),dt*10);
  // оружие
  p.fireT-=dt; if(p.reloadT>0){ p.reloadT-=dt; if(p.reloadT<=0) finishReload(); }
  if(IN.firing) playerFire();
  // статы
  G.radRate=0; for(const r of m.rads){ const d=Math.hypot(p.x-r.x,p.y-r.y); if(d<r.r) G.radRate+=r.pow*(1-d/r.r); }
  if(G.emission&&G.emission.phase==='blast'&&inShelter(p)) G.radRate+=0;
  const rin=G.radRate*(1-st.radp)+Math.max(0,st.radArt);
  S.rad+= (rin+Math.min(0,st.radArt))*dt; if(rin<=0.01) S.rad-=0.15*dt; S.rad=Math.max(0,Math.min(100,S.rad));
  if(S.rad>10) S.hp-=(S.rad-10)*0.022*dt;
  if(Math.random()<G.radRate*dt*3+(S.rad>40?dt*0.5:0)) SND.geiger();
  G.psiRate=0; for(const z of m.psis){ const d=Math.hypot(p.x-z.x,p.y-z.y); if(d<z.r) G.psiRate+=z.pow*(1-d/z.r); }
  if(G.psiRate>0){ S.hp-=G.psiRate*(1-st.psip)*0.55*dt; if(Math.random()<dt*0.15*G.psiRate*(1-st.psip)) { G.psiFx=0.8; SND.psi(); } }
  S.hp=Math.min(100,S.hp+st.regen*dt);
  { const D=DF(); if(D.regen&&!S.bleed&&G.time-(G.lastHurt||-99)>6&&S.hp<D.regen) S.hp=Math.min(D.regen,S.hp+4*dt); }
  G.hitMark-=dt; G.headshot=(G.headshot||0)-dt; G.drunk-=dt; G.boost-=dt; G.hurtFlash=Math.max(0,G.hurtFlash-dt); G.shake=Math.max(0,G.shake-dt*20); G.psiFx=Math.max(0,G.psiFx-dt*0.6); G.flash-=dt;
  if(S.hp<=0){ playerDie(S.rad>50?'Лучевая болезнь':G.psiRate>0?'Пси-излучение выжгло разум':'Вы погибли'); return; }
  // аномалии
  const actors=[p,...G.ents];
  for(const a of m.anoms){ a.cd-=dt; a.act-=dt;
    for(const e of actors){ if(e.nofight||e.type==='guardian'||e.type==='lis') continue; const dx=a.x-e.x, dy=a.y-e.y, d=Math.hypot(dx,dy); if(d>a.r*1.8) continue; const near=dist(a,p)<500;
      if(a.type==='gravity'){ if(d<a.r*1.7&&d>2){ const f=110*(1-d/(a.r*1.7)); moveCircle(e,dx/d*f*dt,dy/d*f*dt); }
        if(d<a.r*0.55&&a.cd<=0){ a.cd=2.2; a.act=0.7; hurt(e,45,null); decal({k:'scorch',x:a.x+rnd(-10,10),y:a.y+rnd(-10,10),r:rnd(8,14)}); const k=Math.atan2(-dy,-dx); e.kx=Math.cos(k)*420; e.ky=Math.sin(k)*420; if(near) SND.grav(); burst(a,'#b8a890',20); } }
      else if(a.type==='fire'){ if(d<a.r&&a.cd<=0){ a.cd=3; a.act=1.6; if(near) SND.fire(); } if(a.act>0&&d<a.r*1.25) hurt(e,55*dt,null); }
      else if(a.type==='electro'){ if(d<a.r&&a.cd<=0){ a.cd=3; a.act=0.4; hurt(e,38,null); if(near) SND.zap(); burst(a,'#9ad8ff',14); } }
      else if(a.type==='acid'){ if(d<a.r){ hurt(e,7*dt,null); if(e===p&&Math.random()<dt*3) SND.acid(); } }
    } }
  // болты
  for(const b of G.bolts){ b.life-=dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.vx*=0.985; b.vy*=0.985; if(m.solidAt(b.x,b.y)){ b.vx*=-0.4; b.vy*=-0.4; }
    for(const a of m.anoms){ if(a.type==='acid') continue; if(Math.hypot(b.x-a.x,b.y-a.y)<a.r*(a.type==='gravity'?0.8:1)&&a.cd<=0){ a.cd=1.5; a.act=a.type==='fire'?1.2:0.5; b.life=0;
      if(a.type==='gravity'){ SND.grav(); burst(a,'#b8a890',20); } else if(a.type==='fire') SND.fire(); else { SND.zap(); burst(a,'#9ad8ff',12); } } } }
  G.bolts=G.bolts.filter(b=>b.life>0);
  // существа
  for(const e of [...G.ents]) aiUpdate(e,dt);
  // кольца стража
  for(const r of G.rings){ r.r+=270*dt; const d=dist(r,p); if(!r.hit&&Math.abs(d-r.r)<14){ r.hit=true; hurt(p,16,null); } }
  G.rings=G.rings.filter(r=>r.r<r.max);
  // частицы
  for(const q of G.parts){ q.life-=dt; q.x+=q.vx*dt; q.y+=q.vy*dt; q.vx*=0.92; q.vy*=0.92; }
  G.parts=G.parts.filter(q=>q.life>0); if(G.parts.length>400) G.parts.splice(0,G.parts.length-400);
  for(const t of G.tracers) t.life-=dt; G.tracers=G.tracers.filter(t=>t.life>0);
  // поток для погони
  G.flowT-=dt; if(G.flowT<=0){ G.flowT=0.5; computeFlow(); }
  // артефакты и детектор
  const DR=has('det2')?450:280; let nearest=1e9; for(const a of m.arts){ const d=Math.hypot(a.x-p.x,a.y-p.y); if(d<nearest) nearest=d;
    if(d<22){ give(a.id); S.taken['a:'+a.key]=1; a.got=1; SND.pickup(); UI.toast('Артефакт: '+ITEMS[a.id].n,ITEMS[a.id].d+'. Повесь на пояс в рюкзаке.'); } }
  m.arts=m.arts.filter(a=>!a.got); G.detDist=nearest;
  G.detT-=dt; if(nearest<DR&&G.detT<=0){ G.detT=0.12+nearest/DR*1.1; SND.beep(1000+(DR-nearest)*2); }
  // гитара у костра
  G.guitarT-=dt; if(G.guitarT<=0){ G.guitarT=2.16; let g=null; for(const e of G.ents) if(e.guitar&&dist(e,p)<330){ g=e; break; }
    if(g){ SND.guitarBar(G.guitarBar++,0.12*(1-dist(g,p)/330)); } }
  // взаимодействие
  findInteract();
  // переходы
  for(const ex of m.exits){ if(p.x>ex.x&&p.x<ex.x+ex.w&&p.y>ex.y&&p.y<ex.y+ex.h){
      let block=null; if(ex.need&&!has(ex.need)) block=ex.needMsg; if(!block&&ex.needFlag&&!S.flags[ex.needFlag]) block=ex.needFlagMsg||ex.needMsg; if(ex.needItem&&!has(ex.needItem)) block=ex.needMsg;
      if(G.emission) block='Во время выброса переходить некуда — ищи укрытие!';
      if(block){ p.x=G.lastSafe.x; p.y=G.lastSafe.y; if(G.exitMsgT<=0){ msg(block,'#d66'); G.exitMsgT=2.5; } }
      else { enterLoc(ex.to,ex.tx,ex.ty); return; } } }
  G.exitMsgT-=dt;
  if(!collide(p.x,p.y,p.r)) { let inEx=false; for(const ex of m.exits) if(p.x>ex.x-20&&p.x<ex.x+ex.w+20&&p.y>ex.y-20&&p.y<ex.y+ex.h+20) inEx=true; if(!inEx){ G.lastSafe.x=p.x; G.lastSafe.y=p.y; } }
  updateEmission(dt);
  updateWorldTime(dt);
  updateGrens(dt); updateBleed(dt); updateAmbience(dt);
  lifeUpdate(dt);
  G.saveT-=dt; if(G.saveT<=0){ G.saveT=20; save(); }
  // камера
  const lead=IN.aiming?60:0;
  G.cam.x+=(p.x+Math.cos(p.ang)*lead-G.cam.x)*Math.min(1,dt*6); G.cam.y+=(p.y+Math.sin(p.ang)*lead-G.cam.y)*Math.min(1,dt*6);
}
function burst(a,col,n){ for(let i=0;i<n;i++){ const an=Math.random()*6.28, s=rnd(40,200); G.parts.push({x:a.x,y:a.y,vx:Math.cos(an)*s,vy:Math.sin(an)*s,life:0.6,max:0.6,col,sz:2}); } }

function findInteract(){
  const p=G.p, m=G.map; let best=null, bd=46;
  const consider=(o,label,act)=>{ const d=Math.hypot(o.x-p.x,o.y-p.y); if(d<bd){ bd=d; best={o,label,act}; } };
  for(const e of G.ents) if(e.dlg&&!hostile('player',e.fac)) consider(e,'Говорить',()=>UI.dialog(e));
  for(const b of G.bodies) if(!b.searched) consider(b,'Обыскать',()=>lootBody(b));
  for(const s of m.stashes) if(!S.taken['s:'+s.key]) consider(s,s.tip?'Вскрыть тайник по наводке':'Открыть тайник',()=>openStash(s));
  for(const o of m.objs){
    if(o.kind==='campfire') consider(o,'Отдохнуть',()=>restFire());
    else if(o.kind==='sign') consider(o,'Читать',()=>msg('«'+o.text+'»','#ddd'));
    else if(o.kind==='note') consider(o,'Читать',()=>{ addNote(o.note); UI.showNote(o.note); });
    else if(o.kind==='pda'&&!has('lispda')&&!S.flags.ch2) consider(o,'Взять ПДА',()=>takePda());
    else if(o.kind==='part'&&S.stage===8) consider(o,'Забрать резонатор',()=>takePart());
    else if(o.kind==='tower'&&S.stage===11&&!S.flags.emitter) consider(o,S.flags.scout?'Уничтожить излучатель':'Осмотреть щиток',()=>{ if(S.flags.scout) destroyTower(); else msg('Щиток под кодовым замком. Код знает пленный разведчик Вольных.','#d66'); });
    else if(o.kind==='switch'&&!S.flags['sw_'+o.key]) consider(o,o.group==='power'?'Включить: '+o.text:'Отключить: '+o.text,()=>flipSwitch(o));
    else if(o.kind==='pick'&&!S.taken['o:'+o.key]&&(!o.job||S.side[o.job]===0)) consider(o,'Взять: '+o.text,()=>pickObj(o));
    else if(o.kind==='heart'&&S.stage===15) consider(o,'Коснуться Сердца',()=>UI.ending());
  }
  G.interact=best; UI.setUse(best?best.label:null);
}
function doInteract(){ if(G.interact) G.interact.act(); }
function flipSwitch(o){ S.flags['sw_'+o.key]=1; SND.zap(); burst(o,'#9ad8ff',12); const all=G.map.objs.filter(x=>x.kind==='switch'&&x.group===o.group); const n=all.filter(x=>S.flags['sw_'+x.key]).length;
  if(n>=all.length){ S.flags[o.group]=1;
    if(o.group==='power'){ UI.toast('Генератор запущен','Замок подвала получил питание'); SND.quest(); }
    if(o.group==='contours'){ setTimeout(()=>UI.cine([{t:'Гул стихает. Тишина звенит в ушах.'},{who:'Голос в голове',t:'Иди. Он ждёт тебя. И я жду.'},{t:'Что-то огромное шевелится за дверью.'}]),600); UI.toast('Пси-контуры отключены','Путь к Сердцу открыт'); SND.boom(); G.shake=10; G.map.fill(28,21,4,1,T.FLOOR); G.map.objs=G.map.objs.filter(x=>x.kind!=='barrier'); if(R3.on) buildLevel(G.map); else G.img=bakeMap(G.map); G.mini=bakeMini(G.map); computeFlow(); }
    save(); } else msg(o.text+': готово ('+n+'/'+all.length+')','#8cf'); }
function pickObj(o){ S.taken['o:'+o.key]=1; give(o.item); SND.pickup(); msg('Взято: '+ITEMS[o.item].n,'#8c8');
  if(o.job){ const j=o.job; S.flags['c_'+j]=(S.flags['c_'+j]||0)+1; const n=S.flags['c_'+j], need=JOBNEED[j]; if(n>=need&&S.side[j]===0){ S.side[j]=1; SND.quest(); UI.toast(SIDE[j].t,SIDE[j].stages[1]); } else if(need>1) msg((JOBTEXT[j]||ITEMS[o.item].n)+': '+n+'/'+need); }
  save(); }
function lootBody(b){
  b.searched=true; const got=[];
  for(const k in b.loot){ const n=b.loot[k]; if(k==='money'){ S.money+=n; got.push(n+' грн'); SND.money(); } else { give(k,n); got.push(ITEMS[k].n+(n>1?' ×'+n:'')); } }
  if(got.length){ msg('Найдено: '+got.join(', '),'#8c8'); SND.pickup(); } else msg('Ничего полезного','#999');
  if(b.tip) giveTip('В кармане нашлась записка с координатами');
}
function openStash(s){ S.taken['s:'+s.key]=1; const got=[]; for(const k in s.items){ give(k,s.items[k]); got.push(ITEMS[k].n+(s.items[k]>1?' ×'+s.items[k]:'')); } SND.pickup(); msg('Тайник: '+got.join(', '),'#8c8'); save(); }
function restFire(){
  if(G.ents.some(e=>!e.nofight&&hostile('player',e.fac)&&e.vis&&e.target===G.p)) { msg('Рядом враги — не до отдыха!','#d66'); return; }
  S.hp=Math.min(100,S.hp+25); S.stam=100; S.tod=((S.tod||12)+3)%24; save(); UI.toast('Привал у костра','Прошло 3 часа. Игра сохранена, +25 здоровья.'); }
function takePda(){
  if(!S.killed.shadeboss){ msg('Что-то шевелится в темноте... Сначала разберись с ним.','#d66'); return; }
  give('lispda'); addNote('lispda'); S.flags.ch2=1; SND.quest();
  UI.showNote('lispda',()=>UI.chapter(2));
}
function startChapter2(){
  S.chapter=2; S.stage=7; enterLoc('swamp',40,76); SND.quest();
  UI.cine([{t:'Гнилые топи. Туман такой, что не видно собственных рук.'},{who:'ПДА, неизвестный',t:'...кто слышит, лагерь Вольных на западе, за старой оградой. Орден в городе. Не ходите туда без защиты...'},{t:'Лис прошёл здесь. Значит, пройду и я.'}],()=>UI.toast('Часть 2. Сердце Зоны',MAIN[7].d));
}
function takePart(){ give('part'); advance(9); startEmission(true); }
function destroyTower(){ setTimeout(()=>pdaMsg('Гриня',CHAT_EVENTS.emitter),3000); S.flags.emitter=1; G.map.psis=[]; addNote('emit'); SND.boom(); G.shake=15; const o=G.map.objs.find(o=>o.kind==='tower'); if(o) o.broken=1; burst(o,'#ffb050',50); advance(12); }

// ===================== РЕНДЕР =====================
function W2S(x,y){ return [(x-G.cam.x)*ZOOM+cv.width/2,(y-G.cam.y)*ZOOM+cv.height/2]; }
function render(){
  if(R3.on){ render3D(G.frameDt||0.016); renderOverlay3D(); return; }
  const c=ctx, m=G.map; c.setTransform(1,0,0,1,0,0); c.fillStyle='#000'; c.fillRect(0,0,cv.width,cv.height);
  if(!m||!S) return;
  const sh=G.shake; const ox=cv.width/2-G.cam.x*ZOOM+rnd(-sh,sh)*DPR, oy=cv.height/2-G.cam.y*ZOOM+rnd(-sh,sh)*DPR;
  c.setTransform(ZOOM,0,0,ZOOM,ox,oy);
  if(G.psiFx>0) c.transform(1,Math.sin(G.time*7)*0.02*G.psiFx,Math.cos(G.time*6)*0.02*G.psiFx,1,0,0);
  const vx0=G.cam.x-cv.width/2/ZOOM-40, vy0=G.cam.y-cv.height/2/ZOOM-40, vw=cv.width/ZOOM+80, vh=cv.height/ZOOM+80;
  const sx=Math.max(0,vx0), sy=Math.max(0,vy0), sw=Math.min(G.img.width-sx,vw), shh=Math.min(G.img.height-sy,vh);
  if(sw>0&&shh>0) c.drawImage(G.img,sx,sy,sw,shh,sx,sy,sw,shh);
  const inView=(o,pad)=>o.x>vx0-(pad||0)&&o.x<vx0+vw+(pad||0)&&o.y>vy0-(pad||0)&&o.y<vy0+vh+(pad||0);
  // декали
  for(const d of G.decals){ if(!inView(d)) continue;
    if(d.k==='blood'){ c.fillStyle=d.col; c.globalAlpha=0.55; c.beginPath(); c.ellipse(d.x,d.y,d.r,d.r*0.7,d.a,0,7); c.fill(); c.globalAlpha=1; }
    else if(d.k==='pool'){ c.fillStyle=d.col; c.beginPath(); c.ellipse(d.x,d.y,d.r,d.r*0.75,0,0,7); c.fill(); }
    else if(d.k==='hole'){ c.fillStyle='rgba(0,0,0,0.5)'; c.beginPath(); c.arc(d.x,d.y,1.4,0,7); c.fill(); }
    else if(d.k==='shell'){ c.save(); c.translate(d.x,d.y); c.rotate(d.a); c.fillStyle=d.big?'#a02a20':'#c9a24a'; c.fillRect(-2,-0.8,d.big?5:3.5,1.6); c.restore(); }
    else if(d.k==='scorch'){ c.fillStyle='rgba(20,15,10,0.35)'; c.beginPath(); c.arc(d.x,d.y,d.r,0,7); c.fill(); } }
  if(m.id==='swamp'){ const t=G.time; c.strokeStyle='rgba(170,200,180,0.12)'; c.lineWidth=1;
    const x0=Math.max(0,Math.floor(vx0/TS)), y0=Math.max(0,Math.floor(vy0/TS)), x1=Math.min(m.w,Math.ceil((vx0+vw)/TS)), y1=Math.min(m.h,Math.ceil((vy0+vh)/TS));
    c.beginPath(); for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){ const v=m.t[y*m.w+x]; if(v!==T.SWAMP&&v!==T.DEEP) continue; const ph=(x*7.3+y*3.1); const o=Math.sin(t*1.3+ph)*5;
      c.moveTo(x*TS+6+o,y*TS+12+((ph*3)%10)); c.lineTo(x*TS+16+o,y*TS+12+((ph*3)%10)); } c.stroke(); }
  // выходы
  for(const ex of m.exits){ c.fillStyle='rgba(201,162,39,0.10)'; c.fillRect(ex.x,ex.y,ex.w,ex.h); }
  // аномалии
  for(const a of m.anoms) if(inView(a,80)) drawAnom(c,a);
  // объекты
  for(const o of m.objs) if(inView(o,100)) drawObj(c,o);
  for(const s of m.stashes) if(!S.taken['s:'+s.key]&&inView(s)){ c.fillStyle='#3d4a2e'; c.fillRect(s.x-9,s.y-7,18,14); c.strokeStyle='#c9a227'; c.lineWidth=1; c.strokeRect(s.x-9,s.y-7,18,14); c.fillStyle='#2a3320'; c.fillRect(s.x-9,s.y-2,18,3); }
  // тела
  for(const b of G.bodies) if(inView(b)) drawBody(c,b);
  // артефакты
  for(const a of m.arts){ const VR=has('det2')?150:95; const d=Math.hypot(a.x-G.p.x,a.y-G.p.y); if(d<VR){ const al=1-d/VR; c.globalAlpha=al; drawArt(c,a.x,a.y,a.id); c.globalAlpha=1; } }
  // болты
  c.fillStyle='#bbb'; for(const b of G.bolts){ c.fillRect(b.x-2,b.y-2,4,4); }
  c.fillStyle='#3a4a2a'; for(const g of G.grens){ c.beginPath(); c.arc(g.x,g.y-g.h*6,3.5,0,7); c.fill(); }
  // существа
  for(const e of G.ents) if(inView(e,60)) drawEnt(c,e);
  if(G.state!=='dead') drawHuman(c,G.p.x,G.p.y,G.p.ang,({strider:'#4f5a3a',volny:'#3f5a3a',orderarm:'#bdb8a8',heavy:'#3a3e40'})[S.armor]||'#5c553a','#2f3b24',S.slots[S.act],G.p.walk||0,G.p.muzzle||(G.flash>0?1:0),true);
  if(G.state==='play'&&(IN.aiming||IN.mouseAim)&&curW()){ const w=curW(), a=G.p.ang, cx=Math.cos(a), sy2=Math.sin(a); let L=w.range; for(let t=20;t<w.range;t+=8){ if(m.shotAt(G.p.x+cx*t,G.p.y+sy2*t)){ L=t; break; } }
    const gr=c.createLinearGradient(G.p.x,G.p.y,G.p.x+cx*L,G.p.y+sy2*L); gr.addColorStop(0,'rgba(255,60,40,0.45)'); gr.addColorStop(1,'rgba(255,60,40,0)'); c.strokeStyle=gr; c.lineWidth=1; c.beginPath(); c.moveTo(G.p.x+cx*16,G.p.y+sy2*16); c.lineTo(G.p.x+cx*L,G.p.y+sy2*L); c.stroke(); }
  if(G.hitMark>0){ const a=G.p.ang, hx=G.p.x+Math.cos(a)*70, hy=G.p.y+Math.sin(a)*70; c.strokeStyle='rgba(255,255,255,'+Math.min(1,G.hitMark*7)+')'; c.lineWidth=1.5; c.beginPath(); c.moveTo(hx-6,hy-6); c.lineTo(hx-2,hy-2); c.moveTo(hx+6,hy-6); c.lineTo(hx+2,hy-2); c.moveTo(hx-6,hy+6); c.lineTo(hx-2,hy+2); c.moveTo(hx+6,hy+6); c.lineTo(hx+2,hy+2); c.stroke(); }
  drawAmbient(c,m,vx0,vy0,vw,vh);
  // трассеры
  for(const t of G.tracers){ c.strokeStyle=t.p?'rgba(255,230,150,0.9)':'rgba(255,190,120,0.75)'; c.lineWidth=t.p?1.6:1.2; c.beginPath(); c.moveTo(t.x1,t.y1); c.lineTo(t.x2,t.y2); c.stroke(); }
  for(const q of G.parts){ c.globalAlpha=Math.max(0,q.life/q.max); c.fillStyle=q.col; c.fillRect(q.x-q.sz/2,q.y-q.sz/2,q.sz,q.sz); } c.globalAlpha=1;
  for(const r of G.rings){ c.strokeStyle='rgba(200,80,160,'+(1-r.r/r.max)+')'; c.lineWidth=6; c.beginPath(); c.arc(r.x,r.y,r.r,0,7); c.stroke(); }
  // подписи NPC
  c.font='10px sans-serif'; c.textAlign='center';
  for(const e of G.ents){ if(!inView(e)) continue; const T=ET[e.type];
    if(e.name&&!hostile('player',e.fac)&&dist(e,G.p)<200){ c.fillStyle='rgba(0,0,0,0.5)'; const tw=c.measureText(e.name).width; c.fillRect(e.x-tw/2-3,e.y-30,tw+6,13); c.fillStyle=e.trader?'#e8c860':'#bfe0a0'; c.fillText(e.name,e.x,e.y-20); }
    else if(hostile('player',e.fac)&&e.hp<e.maxhp&&!T.boss&&(!T.invis||e.reveal>0)){ c.fillStyle='rgba(0,0,0,0.6)'; c.fillRect(e.x-12,e.y-e.r-9,24,4); c.fillStyle='#c33'; c.fillRect(e.x-12,e.y-e.r-9,24*Math.max(0,e.hp/e.maxhp),4); } }
  // ---- экранные эффекты
  c.setTransform(1,0,0,1,0,0);
  drawFog(c,m);
  const night=nightK(); const dk2=Math.max(m.dark, isOutdoor()?night*0.8:0);
  if(dk2>0.02) drawDark(c,m,ox,oy,dk2);
  if(isOutdoor()){ const h=S.tod; const dusk=Math.max(0,1-Math.abs(h-19.5)/1.6), dawn=Math.max(0,1-Math.abs(h-6)/1.4); if(dusk+dawn>0){ c.fillStyle='rgba(255,120,40,'+(dusk+dawn)*0.12+')'; c.fillRect(0,0,cv.width,cv.height); } }
  if(isOutdoor()&&S.weather==='rain') drawRain(c);
  if(m.tint){ c.fillStyle=m.tint; c.fillRect(0,0,cv.width,cv.height); }
  c.drawImage(vg,0,0);
  drawGrain(c);
  if(G.emission){ const E=G.emission; const k=E.phase==='blast'?0.55+Math.sin(G.time*30)*0.2:0.12+Math.sin(G.time*3)*0.08; c.fillStyle='rgba(180,40,20,'+k+')'; c.fillRect(0,0,cv.width,cv.height); }
  if(G.psiRate>0||G.psiFx>0){ const k=Math.min(0.35,G.psiRate*0.04*(1-stats().psip)+G.psiFx*0.25); c.fillStyle='rgba(110,40,140,'+k+')'; c.fillRect(0,0,cv.width,cv.height); }
  if(S&&S.rad>30){ c.fillStyle='rgba(120,140,20,'+Math.min(0.2,(S.rad-30)/300)+')'; c.fillRect(0,0,cv.width,cv.height); }
  if(G.hurtFlash>0){ c.fillStyle='rgba(160,0,0,'+G.hurtFlash*0.5+')'; c.fillRect(0,0,cv.width,cv.height);
    if(G.hurtDir!=null){ const cx=cv.width/2, cy=cv.height/2, R=Math.min(cx,cy)*0.6; c.fillStyle='rgba(255,40,40,'+G.hurtFlash+')'; c.save(); c.translate(cx+Math.cos(G.hurtDir)*R,cy+Math.sin(G.hurtDir)*R); c.rotate(G.hurtDir); c.beginPath(); c.moveTo(14*DPR,0); c.lineTo(-6*DPR,-12*DPR); c.lineTo(-6*DPR,12*DPR); c.fill(); c.restore(); } }
  if(G.state==='play'||G.state==='dialog'){ drawCompass(c); drawRadar(c); drawSticks(c); drawBossBar(c); }
}
function drawDark(c,m,ox,oy,dark){
  const g=dkx; g.globalCompositeOperation='source-over'; g.clearRect(0,0,dk.width,dk.height); g.fillStyle='rgba(2,4,8,'+dark+')'; g.fillRect(0,0,dk.width,dk.height);
  g.globalCompositeOperation='destination-out';
  const [px,py]=W2S(G.p.x,G.p.y); const Z=ZOOM;
  let gr=g.createRadialGradient(px,py,0,px,py,95*Z); gr.addColorStop(0,'rgba(0,0,0,0.9)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.beginPath(); g.arc(px,py,95*Z,0,7); g.fill();
  const a=G.p.ang, L=360*Z; gr=g.createRadialGradient(px,py,10*Z,px,py,L); gr.addColorStop(0,'rgba(0,0,0,1)'); gr.addColorStop(0.7,'rgba(0,0,0,0.7)'); gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr; g.beginPath(); g.moveTo(px,py); g.arc(px,py,L,a-0.42,a+0.42); g.closePath(); g.fill();
  const light=(x,y,r,k)=>{ const [sx,sy]=W2S(x,y); const q=g.createRadialGradient(sx,sy,0,sx,sy,r*Z); q.addColorStop(0,'rgba(0,0,0,'+k+')'); q.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=q; g.beginPath(); g.arc(sx,sy,r*Z,0,7); g.fill(); };
  for(const o of m.objs){ if(o.kind==='campfire') light(o.x,o.y,150+Math.sin(G.time*13)*6,1); if(o.kind==='heart') light(o.x,o.y,260+Math.sin(G.time*5.4)*30,0.95); if(o.kind==='tower'&&!o.broken) light(o.x,o.y,120,0.6); if(o.kind==='pda'||o.kind==='part') light(o.x,o.y,50,0.8); }
  for(const a of m.anoms) if(a.act>0) light(a.x,a.y,a.type==='fire'?170:120,1); else if(a.type==='electro'||a.type==='fire') light(a.x,a.y,40,0.5);
  for(const e of G.ents){ if(e.muzzle>0) light(e.x,e.y,90,1); }
  if(G.flash>0) light(G.p.x,G.p.y,160,1);
  g.globalCompositeOperation='source-over'; c.drawImage(dk,0,0);
}
function drawAnom(c,a){
  const t=G.time;
  if(a.type==='gravity'){ c.strokeStyle='rgba(200,190,160,0.12)'; c.lineWidth=1; for(let i=0;i<3;i++){ c.beginPath(); c.arc(a.x,a.y,a.r*(0.3+i*0.3)+Math.sin(t*2+i)*2,t+i,t+i+4); c.stroke(); }
    c.fillStyle='rgba(180,170,140,0.5)'; for(let i=0;i<8;i++){ const an=t*1.5+i*0.8, rr=(a.r*1.2)*((t*0.3+i*0.13)%1); c.fillRect(a.x+Math.cos(an)*rr,a.y+Math.sin(an)*rr,2,2); }
    if(a.act>0){ c.fillStyle='rgba(220,210,180,'+a.act*0.5+')'; c.beginPath(); c.arc(a.x,a.y,a.r*(1.2-a.act),0,7); c.fill(); } }
  else if(a.type==='fire'){ c.fillStyle='rgba(60,30,10,0.35)'; c.beginPath(); c.arc(a.x,a.y,a.r*0.8,0,7); c.fill();
    if(Math.random()<0.15) G.parts.push({x:a.x+rnd(-10,10),y:a.y+rnd(-10,10),vx:rnd(-10,10),vy:rnd(-40,-10),life:0.5,max:0.5,col:'#ff8a30',sz:2});
    if(a.act>0){ for(let i=0;i<6;i++){ c.fillStyle=i%2?'rgba(255,200,80,0.7)':'rgba(255,90,20,0.6)'; c.beginPath(); c.arc(a.x+rnd(-8,8),a.y+rnd(-8,8),a.r*rnd(0.4,1),0,7); c.fill(); } } }
  else if(a.type==='electro'){ c.strokeStyle='rgba(140,200,255,0.25)'; c.beginPath(); c.arc(a.x,a.y,a.r*0.7,0,7); c.stroke();
    const n=a.act>0?8:(Math.random()<0.08?1:0); c.strokeStyle='rgba(180,230,255,0.9)'; c.lineWidth=a.act>0?2:1;
    for(let k=0;k<n;k++){ c.beginPath(); let x=a.x,y=a.y; c.moveTo(x,y); const an=Math.random()*6.28; for(let s=0;s<5;s++){ x+=Math.cos(an)*a.r*0.25+rnd(-6,6); y+=Math.sin(an)*a.r*0.25+rnd(-6,6); c.lineTo(x,y);} c.stroke(); } c.lineWidth=1; }
  else if(a.type==='acid'){ const g=c.createRadialGradient(a.x,a.y,0,a.x,a.y,a.r); g.addColorStop(0,'rgba(140,200,40,0.45)'); g.addColorStop(1,'rgba(100,160,20,0)'); c.fillStyle=g; c.beginPath(); c.arc(a.x,a.y,a.r,0,7); c.fill();
    if(Math.random()<0.1){ c.fillStyle='rgba(200,255,100,0.6)'; c.beginPath(); c.arc(a.x+rnd(-a.r*0.6,a.r*0.6),a.y+rnd(-a.r*0.6,a.r*0.6),2,0,7); c.fill(); } }
}
function drawArt(c,x,y,id){
  const t=G.time; const col={tear:'#f0a030',fang:'#a05030',pulsar:'#60e0ff',bubble:'#a0ff90',shell:'#d8d0b0',thorn:'#c04060',core:'#ff60c0'}[id]||'#fff';
  const g=c.createRadialGradient(x,y,0,x,y,16); g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.globalAlpha*=0.6+Math.sin(t*4)*0.3; c.beginPath(); c.arc(x,y,16,0,7); c.fill();
  c.globalAlpha=Math.min(1,c.globalAlpha*1.6); c.fillStyle=col; c.beginPath(); c.arc(x,y,4,0,7); c.fill();
}
function drawObj(c,o){
  const t=G.time;
  if(o.kind==='campfire'){ c.strokeStyle='#3a2a1a'; c.lineWidth=3; c.beginPath(); c.moveTo(o.x-9,o.y-5); c.lineTo(o.x+9,o.y+5); c.moveTo(o.x-9,o.y+5); c.lineTo(o.x+9,o.y-5); c.stroke(); c.lineWidth=1;
    const g=c.createRadialGradient(o.x,o.y,0,o.x,o.y,70); g.addColorStop(0,'rgba(255,140,40,0.25)'); g.addColorStop(1,'rgba(255,120,30,0)'); c.fillStyle=g; c.beginPath(); c.arc(o.x,o.y,70,0,7); c.fill();
    for(let i=0;i<4;i++){ c.fillStyle=i%2?'#ffcc55':'#ff6a1a'; c.beginPath(); c.arc(o.x+Math.sin(t*9+i)*3,o.y+Math.cos(t*11+i)*2-2,5-i,0,7); c.fill(); }
    if(Math.random()<0.2) G.parts.push({x:o.x,y:o.y,vx:rnd(-8,8),vy:rnd(-30,-15),life:0.8,max:0.8,col:'#ffaa44',sz:1.5}); }
  else if(o.kind==='sign'){ c.fillStyle='#4a3a26'; c.fillRect(o.x-1,o.y-4,2,10); c.fillStyle='#8a7a5a'; c.fillRect(o.x-9,o.y-10,18,8); }
  else if(o.kind==='stairs'){ c.fillStyle='#151515'; c.fillRect(o.x-28,o.y-16,56,32); c.strokeStyle='#555'; for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(o.x-26,o.y-12+i*6); c.lineTo(o.x+26,o.y-12+i*6); c.stroke(); } c.fillStyle='#c9a227'; c.font='9px sans-serif'; c.textAlign='center'; c.fillText(o.text,o.x,o.y+26); }
  else if(o.kind==='pda'&&!S.flags.ch2){ c.fillStyle='#222'; c.fillRect(o.x-6,o.y-8,12,16); c.fillStyle='rgba(80,255,120,'+(0.5+Math.sin(t*5)*0.4)+')'; c.fillRect(o.x-4,o.y-6,8,8); }
  else if(o.kind==='part'&&S.stage<=8){ c.fillStyle='#333'; c.fillRect(o.x-8,o.y-6,16,12); c.fillStyle='rgba(80,220,255,'+(0.5+Math.sin(t*6)*0.4)+')'; c.beginPath(); c.arc(o.x,o.y,4,0,7); c.fill(); }
  else if(o.kind==='corpse'){ c.save(); c.translate(o.x,o.y); c.rotate(0.8); c.fillStyle='rgba(80,10,10,0.45)'; c.beginPath(); c.ellipse(3,2,15,9,0,0,7); c.fill(); c.fillStyle='#4a4a38'; c.beginPath(); c.ellipse(0,0,8,11,0,0,7); c.fill(); c.fillStyle='#2d2d22'; c.beginPath(); c.arc(11,0,5,0,7); c.fill(); c.restore(); }
  else if(o.kind==='pick'){ if(S.taken['o:'+o.key]||(o.job&&S.side[o.job]!==0)) return; const k=0.5+Math.sin(t*5)*0.4; c.fillStyle='rgba(255,210,80,'+k*0.35+')'; c.beginPath(); c.arc(o.x,o.y,12,0,7); c.fill(); c.fillStyle='#d8c890'; c.fillRect(o.x-5,o.y-4,10,8); c.fillStyle='#6a5a30'; c.fillRect(o.x-5,o.y-1,10,1); }
  else if(o.kind==='switch'){ const on=!!S.flags['sw_'+o.key]; c.fillStyle='rgba(0,0,0,0.4)'; c.fillRect(o.x-8,o.y-8,20,22); c.fillStyle='#55605a'; c.fillRect(o.x-10,o.y-12,20,22); c.strokeStyle='#2a302c'; c.strokeRect(o.x-10,o.y-12,20,22);
    const lit=o.group==='power'?on:!on; c.fillStyle=lit?(o.group==='power'?'#5f5':'#c5f'):'#511'; c.beginPath(); c.arc(o.x,o.y-6,3,0,7); c.fill(); c.fillStyle='#222'; c.fillRect(o.x-2,o.y,4,8); c.fillStyle='#b33'; c.fillRect(o.x-4,on?o.y+5:o.y-1,8,3);
    if(!on){ c.strokeStyle='rgba(255,210,80,'+(0.3+Math.sin(t*4)*0.25)+')'; c.beginPath(); c.arc(o.x,o.y,18,0,7); c.stroke(); } }
  else if(o.kind==='barrier'){ for(let i=0;i<5;i++){ c.strokeStyle='rgba(200,90,255,'+(0.25+Math.sin(t*6+i)*0.2)+')'; c.lineWidth=2; c.beginPath(); c.moveTo(o.x-64,o.y-8+i*4+Math.sin(t*9+i)*2); for(let k=0;k<8;k++) c.lineTo(o.x-64+k*18,o.y-8+i*4+Math.sin(t*9+i+k)*3); c.stroke(); } c.lineWidth=1; }
  else if(o.kind==='note'){ c.fillStyle='#d8d0b8'; c.save(); c.translate(o.x,o.y); c.rotate(0.3); c.fillRect(-5,-7,10,14); c.restore(); }
  else if(o.kind==='tower'){ c.strokeStyle=o.broken?'#3a3a3a':'#7a7a7a'; c.lineWidth=2; const s=44; c.strokeRect(o.x-s,o.y-s,s*2,s*2); c.beginPath(); c.moveTo(o.x-s,o.y-s); c.lineTo(o.x+s,o.y+s); c.moveTo(o.x+s,o.y-s); c.lineTo(o.x-s,o.y+s); c.moveTo(o.x,o.y-s); c.lineTo(o.x,o.y+s); c.moveTo(o.x-s,o.y); c.lineTo(o.x+s,o.y); c.stroke(); c.lineWidth=1;
    if(!o.broken){ c.fillStyle=Math.sin(t*4)>0?'#ff3030':'#601010'; c.beginPath(); c.arc(o.x,o.y,5,0,7); c.fill(); c.strokeStyle='rgba(180,80,255,'+(0.3+Math.sin(t*3)*0.2)+')'; c.beginPath(); c.arc(o.x,o.y,60+((t*60)%140),0,7); c.stroke(); } }
  else if(o.kind==='heart'){ const beat=Math.pow(Math.max(0,Math.sin(t*5.45)),8); const R=22+beat*8;
    const g=c.createRadialGradient(o.x,o.y,0,o.x,o.y,R*3); g.addColorStop(0,'rgba(255,90,170,0.8)'); g.addColorStop(0.4,'rgba(160,30,100,0.35)'); g.addColorStop(1,'rgba(80,0,40,0)'); c.fillStyle=g; c.beginPath(); c.arc(o.x,o.y,R*3,0,7); c.fill();
    c.fillStyle='#ffb0e0'; c.beginPath(); for(let i=0;i<7;i++){ const an=i/7*6.283+t*0.3, rr=i%2?R*0.55:R; c.lineTo(o.x+Math.cos(an)*rr,o.y+Math.sin(an)*rr); } c.closePath(); c.fill(); }
}
function drawBody(c,b){
  const T=ET[b.type]; c.save(); c.translate(b.x,b.y); c.rotate(b.ang+1.2); c.globalAlpha=b.searched?0.55:0.9;
  if(T.body==='dog'){ c.fillStyle='#3e3228'; c.beginPath(); c.ellipse(0,0,13,6,0,0,7); c.fill(); }
  else if(T.body==='boar'){ c.fillStyle='#2f241b'; c.beginPath(); c.ellipse(0,0,T.boss?24:18,T.boss?15:11,0,0,7); c.fill(); }
  else if(T.body==='shade'){ c.fillStyle='rgba(150,170,180,0.35)'; c.beginPath(); c.ellipse(0,0,14,8,0,0,7); c.fill(); }
  else if(T.body==='guardian'){ c.fillStyle='#3a1426'; c.beginPath(); c.arc(0,0,32,0,7); c.fill(); }
  else { c.fillStyle='rgba(90,10,10,0.5)'; c.beginPath(); c.ellipse(4,2,16,9,0,0,7); c.fill(); c.fillStyle=T.col||'#444'; c.beginPath(); c.ellipse(0,0,8,11,0,0,7); c.fill(); c.fillStyle=T.hood||'#222'; c.beginPath(); c.arc(11,0,5,0,7); c.fill(); }
  c.restore(); if(!b.searched){ c.fillStyle='rgba(201,162,39,'+(0.4+Math.sin(G.time*4)*0.3)+')'; c.beginPath(); c.arc(b.x,b.y-14,2,0,7); c.fill(); }
}
function drawHuman(c,x,y,ang,col,hood,wpn,walk,muzzle,isP,gear){
  c.save(); c.translate(x,y); c.fillStyle='rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(4,5,12,10,0,0,7); c.fill(); c.rotate(ang);
  const sw=Math.sin(walk*Math.PI)*4;
  c.fillStyle='#1c1c18'; c.beginPath(); c.ellipse(-1+sw,-5,5,2.6,0,0,7); c.ellipse(-1-sw,5,5,2.6,0,0,7); c.fill();
  const w=wpn?ITEMS[wpn]:null; const wl=!w?0:w.mag>=100?24:w.dmg>60?27:w.pellets?17:w.auto?21:10;
  if(gear!=='rag'&&gear!=='visor'){ c.fillStyle='#3e3222'; c.fillRect(-14,-7,7,14); c.fillStyle='#2c2418'; c.fillRect(-14,-7,7,3); c.fillStyle='#55462e'; c.fillRect(-13,-1,4,4); }
  c.strokeStyle='rgba(0,0,0,0.55)'; c.lineWidth=1.4; c.fillStyle=col; c.beginPath(); c.ellipse(0,0,8,11.5,0,0,7); c.fill(); c.stroke();
  c.fillStyle='rgba(255,255,255,0.08)'; c.beginPath(); c.ellipse(1,-3,6,6,0,0,7); c.fill();
  c.fillStyle='rgba(0,0,0,0.2)'; c.fillRect(-3,-11,2,22);
  if(w){ c.fillStyle='#111'; c.fillRect(3,1,wl,3.4); c.fillStyle='#3a2a1a'; if(w.auto||w.dmg>60) c.fillRect(1,1.2,5,3); if(w.auto){ c.fillStyle='#151515'; c.fillRect(9,4,3,4); }
    c.fillStyle=col; c.beginPath(); c.ellipse(5,-3,4,3,0.6,0,7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(9,4.5,3.6,3,0,0,7); c.fill(); c.stroke();
    if(muzzle){ c.fillStyle='rgba(255,230,140,0.95)'; c.beginPath(); c.moveTo(4+wl,2.7); c.lineTo(14+wl,-1); c.lineTo(12+wl,2.7); c.lineTo(14+wl,6.4); c.closePath(); c.fill(); } }
  if(isP){ c.fillStyle='#2a2a24'; c.beginPath(); c.arc(1,0,6.4,0,7); c.fill(); c.stroke(); c.fillStyle='#6a6a5a'; c.beginPath(); c.arc(6.5,0,2.6,0,7); c.fill(); c.fillStyle='#9fd0c0'; c.fillRect(3,-4.5,2.4,2.4); c.fillRect(3,2.1,2.4,2.4); c.fillStyle='#2f3b24'; c.beginPath(); c.arc(-1,0,6,Math.PI*0.6,Math.PI*1.4); c.fill(); }
  else if(gear==='helmet'){ c.fillStyle='#3d4628'; c.beginPath(); c.arc(1,0,6.6,0,7); c.fill(); c.stroke(); c.fillStyle='rgba(255,255,255,0.12)'; c.beginPath(); c.arc(-0.5,-2,3,0,7); c.fill(); }
  else if(gear==='visor'){ c.fillStyle=hood; c.beginPath(); c.arc(1,0,6.4,0,7); c.fill(); c.stroke(); c.fillStyle='rgba(120,200,255,0.75)'; c.fillRect(4,-3.5,3,7); }
  else if(gear==='mask'){ c.fillStyle=hood; c.beginPath(); c.arc(1,0,6.2,0,7); c.fill(); c.stroke(); c.fillStyle='#222'; c.beginPath(); c.arc(6,0,2.5,0,7); c.fill(); c.fillStyle='rgba(180,220,200,0.6)'; c.fillRect(3,-4,2,2); c.fillRect(3,2,2,2); }
  else if(gear==='rag'){ c.fillStyle='#6a5a4a'; c.beginPath(); c.arc(1,0,5.8,0,7); c.fill(); c.stroke(); c.fillStyle='rgba(120,30,20,0.6)'; c.fillRect(-2,-2,3,3); }
  else { c.fillStyle=hood; c.beginPath(); c.arc(0,0,6.6,0,7); c.fill(); c.stroke(); c.fillStyle='#b8987a'; c.beginPath(); c.arc(3.2,0,2.8,0,7); c.fill(); }
  c.restore();
}
function drawEnt(c,e){
  const T=ET[e.type]; let alpha=1;
  if(T.invis){ const d=dist(e,G.p); alpha=Math.min(1,0.06+Math.max(0,e.reveal)*0.6+(d<80?0.45:0)); }
  c.globalAlpha=alpha;
  if(e.hitT>0) c.filter='brightness(2)';
  if(T.body==='dog') drawDog(c,e,T);
  else if(T.body==='boar') drawBoar(c,e,T);
  else if(T.body==='jumper') drawJumper(c,e,T);
  else if(T.body==='shade') drawShade(c,e,T);
  else if(T.body==='guardian') drawGuardian(c,e,T);
  else drawHuman(c,e.x,e.y,e.ang,T.col,T.hood,e.wpn,e.anim*2,e.muzzle>0,false,T.gear);
  c.filter='none'; c.globalAlpha=1;
}
function drawDog(c,e,T){ c.save(); c.translate(e.x,e.y); c.fillStyle='rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(2,4,13,7,e.ang,0,7); c.fill(); c.rotate(e.ang);
  const l=Math.sin(e.anim*14)*4; c.fillStyle='#3a2e24'; c.fillRect(-9+l,-7,3,14); c.fillRect(5-l,-7,3,14);
  c.fillStyle=T.col; c.beginPath(); c.ellipse(0,0,12,5.5,0,0,7); c.fill(); c.beginPath(); c.ellipse(12,0,5,4,0,0,7); c.fill();
  c.strokeStyle=T.col; c.lineWidth=2; c.beginPath(); c.moveTo(-11,0); c.lineTo(-17,Math.sin(e.anim*8)*3); c.stroke(); c.lineWidth=1; c.fillStyle='#8a2a2a'; c.fillRect(15,-1,3,2); c.restore(); }
function drawBoar(c,e,T){ const s=T.boss?1.35:1; c.save(); c.translate(e.x,e.y); c.scale(s,s); c.fillStyle='rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(3,5,18,12,e.ang,0,7); c.fill(); c.rotate(e.ang);
  const l=Math.sin(e.anim*10)*3; c.fillStyle='#2a1f17'; c.fillRect(-10+l,-12,4,24); c.fillRect(6-l,-12,4,24);
  c.fillStyle=T.col; c.beginPath(); c.ellipse(0,0,17,11,0,0,7); c.fill(); c.fillStyle='#5d4838'; c.beginPath(); c.ellipse(15,0,7,7,0,0,7); c.fill();
  c.fillStyle='#e8e0c8'; c.fillRect(19,-6,6,2); c.fillRect(19,4,6,2); if(e.charge>0){ c.fillStyle='rgba(255,60,40,0.8)'; c.fillRect(17,-3,2,2); c.fillRect(17,1,2,2); } c.restore(); }
function drawJumper(c,e,T){ c.save(); c.translate(e.x,e.y); c.rotate(e.ang); c.fillStyle='rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(2,3,11,9,0,0,7); c.fill();
  c.fillStyle='#5a5446'; const a=Math.sin(e.anim*10)*5; c.fillRect(2,-10+a,12,3); c.fillRect(2,7-a,12,3);
  c.fillStyle=T.col; c.beginPath(); c.ellipse(0,0,8,9,0,0,7); c.fill(); c.fillStyle='#3a362c'; c.beginPath(); c.arc(4,0,5,0,7); c.fill(); c.fillStyle='#6a6a5a'; c.fillRect(7,-2,4,4); c.restore(); }
function drawShade(c,e,T){ const s=T.boss?1.3:1; c.save(); c.translate(e.x,e.y); c.scale(s,s); c.rotate(e.ang);
  for(let i=0;i<4;i++){ c.fillStyle='rgba(170,190,200,'+(0.25-i*0.05)+')'; c.beginPath(); c.ellipse(-i*3+Math.sin(e.anim*6+i)*2,Math.cos(e.anim*5+i)*2,10+i*2,8+i,0,0,7); c.fill(); }
  c.fillStyle='rgba(255,60,60,0.9)'; c.fillRect(6,-4,2,2); c.fillRect(6,2,2,2);
  c.strokeStyle='rgba(200,220,230,0.5)'; c.beginPath(); c.moveTo(4,-6); c.lineTo(16,-9+Math.sin(e.anim*9)*3); c.moveTo(4,6); c.lineTo(16,9-Math.sin(e.anim*9)*3); c.stroke(); c.restore(); }
function drawGuardian(c,e,T){ const t=G.time; c.save(); c.translate(e.x,e.y);
  c.strokeStyle='#4a1a34'; c.lineWidth=5; for(let i=0;i<8;i++){ const an=i/8*6.283+Math.sin(t+i)*0.3; c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(Math.cos(an+0.5)*40,Math.sin(an+0.5)*40,Math.cos(an)*(55+Math.sin(t*3+i)*10),Math.sin(an)*(55+Math.sin(t*3+i)*10)); c.stroke(); } c.lineWidth=1;
  const pulse=1+Math.sin(t*5.45)*0.06; c.fillStyle=T.col; c.beginPath(); c.arc(0,0,e.r*pulse,0,7); c.fill();
  const g=c.createRadialGradient(0,0,0,0,0,e.r); g.addColorStop(0,'rgba(255,120,200,0.9)'); g.addColorStop(1,'rgba(255,120,200,0)'); c.fillStyle=g; c.beginPath(); c.arc(0,0,e.r*0.7,0,7); c.fill();
  c.rotate(e.ang); c.fillStyle='#ffe0f0'; for(let i=-1;i<=1;i++){ c.beginPath(); c.arc(e.r*0.6,i*9,3,0,7); c.fill(); } c.restore(); }

// ---- компас к цели задания
const ADJ={cordon:['junk'],junk:['cordon','nii'],nii:['junk','lab','swamp'],lab:['nii'],swamp:['nii','city'],city:['swamp','station'],station:['city']};
function nextHop(from,to){ if(from===to) return null; const prev={[from]:null}; const q=[from]; while(q.length){ const c=q.shift(); for(const n of ADJ[c]){ if(n in prev) continue; prev[n]=c; if(n===to){ let x=n; while(prev[x]!==from) x=prev[x]; return x; } q.push(n); } } return null; }
function questTarget(){
  const q=mainQuest(); if(!q) return null; let loc=q.loc, x=q.x*TS+16, y=q.y*TS+16;
  if(S.stage===9&&G.emission){ let best=null,bd=1e9; for(const s of G.map.shelters){ const cx=s.x+s.w/2, cy=s.y+s.h/2, d=Math.hypot(cx-G.p.x,cy-G.p.y); if(d<bd){bd=d;best={x:cx,y:cy};} } if(best) return best; }
  if(loc===S.loc) return {x,y};
  const hop=nextHop(S.loc,loc); const ex=G.map.exits.find(e=>e.to===hop); if(ex) return {x:ex.x+ex.w/2,y:ex.y+ex.h/2,exit:1}; return null;
}
function drawCompass(c){
  const t=questTarget(); if(!t) return; const p=G.p; const d=Math.hypot(t.x-p.x,t.y-p.y); if(d<40) return;
  const a=Math.atan2(t.y-p.y,t.x-p.x); const [px,py]=W2S(p.x,p.y); const R=34*ZOOM;
  c.save(); c.translate(px+Math.cos(a)*R,py+Math.sin(a)*R); c.rotate(a); c.fillStyle='rgba(230,190,60,0.85)'; c.beginPath(); c.moveTo(8*DPR,0); c.lineTo(-5*DPR,-6*DPR); c.lineTo(-2*DPR,0); c.lineTo(-5*DPR,6*DPR); c.closePath(); c.fill(); c.restore();
}
function drawRadar(c){
  const R=Math.round(58*DPR), cx=cv.width-R-Math.round(12*DPR)-Math.round(UI.safeR*DPR), cy=R+Math.round(46*DPR); const sc=0.11*DPR;
  c.save(); c.beginPath(); c.arc(cx,cy,R,0,7); c.clip(); c.fillStyle='#0d120c'; c.fillRect(cx-R,cy-R,R*2,R*2);
  const k=sc*TS/3; c.globalAlpha=0.85; c.drawImage(G.mini,cx-(G.p.x/TS*3)*k/1,cy-(G.p.y/TS*3)*k/1,G.mini.width*k,G.mini.height*k); c.globalAlpha=1;
  const dot=(x,y,col,s)=>{ c.fillStyle=col; c.beginPath(); c.arc(cx+(x-G.p.x)*sc,cy+(y-G.p.y)*sc,(s||2.4)*DPR,0,7); c.fill(); };
  for(const e of G.ents){ const T=ET[e.type]; if(T.invis&&e.reveal<=0) continue; if(dist(e,G.p)>R/sc) continue; const h=hostile('player',e.fac); if(h&&!e.vis&&!(e.target===G.p)) continue; dot(e.x,e.y,h?'#e33':e.trader?'#e8c860':'#6c6',e.dlg?3:2.2); }
  if(G.emission) for(const s of G.map.shelters){ c.strokeStyle='#5af'; c.lineWidth=2*DPR; c.strokeRect(cx+(s.x-G.p.x)*sc,cy+(s.y-G.p.y)*sc,s.w*sc,s.h*sc); }
  const t=questTarget(); if(t){ const qx=Math.max(-R+6*DPR,Math.min(R-6*DPR,(t.x-G.p.x)*sc)), qy=Math.max(-R+6*DPR,Math.min(R-6*DPR,(t.y-G.p.y)*sc)); c.fillStyle='#ffcc33'; c.beginPath(); c.arc(cx+qx,cy+qy,3.5*DPR,0,7); c.fill(); }
  c.save(); c.translate(cx,cy); c.rotate(G.p.ang); c.fillStyle='#fff'; c.beginPath(); c.moveTo(6*DPR,0); c.lineTo(-4*DPR,-4*DPR); c.lineTo(-4*DPR,4*DPR); c.fill(); c.restore();
  c.restore(); c.strokeStyle='rgba(201,162,39,0.6)'; c.lineWidth=2*DPR; c.beginPath(); c.arc(cx,cy,R,0,7); c.stroke();
  // детектор
  const DR=has('det2')?450:280; if(G.detDist<DR){ const k2=1-G.detDist/DR; c.fillStyle='rgba(0,0,0,0.6)'; c.fillRect(cx-R,cy+R+6*DPR,R*2,8*DPR); c.fillStyle=k2>0.7?'#6f6':k2>0.4?'#cc4':'#c84'; c.fillRect(cx-R,cy+R+6*DPR,R*2*k2,8*DPR);
    c.fillStyle='#ddd'; c.font=(9*DPR)+'px sans-serif'; c.textAlign='center'; c.fillText('ДЕТЕКТОР',cx,cy+R+26*DPR); }
}
function drawSticks(c){
  for(const s of [IN.lstick,IN.rstick]){ if(!s) continue; c.strokeStyle='rgba(220,220,200,0.35)'; c.lineWidth=2*DPR; c.beginPath(); c.arc(s.ox*DPR,s.oy*DPR,52*DPR,0,7); c.stroke();
    c.fillStyle=s===IN.rstick?'rgba(220,120,80,0.45)':'rgba(220,220,200,0.35)'; c.beginPath(); c.arc((s.ox+s.dx)*DPR,(s.oy+s.dy)*DPR,22*DPR,0,7); c.fill(); }
}
function drawBossBar(c){
  const b=G.boss; if(!b||b.dead) return; const T=ET[b.type]; const w=Math.min(cv.width*0.5,420*DPR), x=(cv.width-w)/2, y=cv.height-30*DPR;
  c.fillStyle='rgba(0,0,0,0.7)'; c.fillRect(x-2,y-2,w+4,12*DPR+4); c.fillStyle='#a02040'; c.fillRect(x,y,w*Math.max(0,b.hp/b.maxhp),12*DPR);
  c.fillStyle='#eee'; c.font='bold '+(11*DPR)+'px sans-serif'; c.textAlign='center'; c.fillText(T.n,cv.width/2,y-5*DPR);
}

// ===================== ОКРУЖЕНИЕ =====================
function isOutdoor(){ return G.map&&G.map.id!=='lab'; }
function nightK(){ const h=S.tod; if(h>=7&&h<=18.5) return 0; if(h>=21.5||h<=4) return 1; if(h<7) return (7-h)/3; return (h-18.5)/3; }
function updateWorldTime(dt){
  const prev=S.tod; S.tod=(S.tod+dt/50)%24; S.wT=(S.wT||0)-dt;
  if(S.wT<=0){ S.wT=rnd(150,320); const r=Math.random(); const was=S.weather;
    S.weather= r<(S.loc==='swamp'||S.loc==='city'?0.4:0.25)?'rain': r<0.55?'fog':'clear';
    if(S.weather!==was){ SND.rain(isOutdoor()&&S.weather==='rain'); if(S.weather==='rain') msg('Начинается дождь','#9ab'); } }
  if(prev<21&&S.tod>=21) msg('Стемнело. Фонарь включён.','#9ab');
}
const fogC=document.createElement('canvas'); fogC.width=fogC.height=512; (()=>{ const g=fogC.getContext('2d'); const r=mkRng(77);
  for(let i=0;i<60;i++){ const x=r()*512, y=r()*512, rr=40+r()*110;
    for(const ox of [-512,0,512]) for(const oy of [-512,0,512]){ const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rr); gr.addColorStop(0,'rgba(210,220,210,0.16)'); gr.addColorStop(1,'rgba(210,220,210,0)'); g.fillStyle=gr; g.fillRect(x+ox-rr,y+oy-rr,rr*2,rr*2); } } })();
const grainC=document.createElement('canvas'); grainC.width=grainC.height=128; (()=>{ const g=grainC.getContext('2d'); const id=g.createImageData(128,128); for(let i=0;i<id.data.length;i+=4){ const v=Math.random()*255; id.data[i]=id.data[i+1]=id.data[i+2]=v; id.data[i+3]=Math.random()<0.5?26:0; } g.putImageData(id,0,0); })();
let grainPat=null;
function drawGrain(c){ if(!grainPat) grainPat=c.createPattern(grainC,'repeat'); c.save(); const ox=Math.floor(Math.random()*128), oy=Math.floor(Math.random()*128); c.translate(-ox,-oy); c.globalAlpha=0.5; c.fillStyle=grainPat; c.fillRect(0,0,cv.width+128,cv.height+128); c.restore(); }
function drawFog(c,m){
  let a={swamp:0.75,city:0.35,station:0.45,lab:0.15}[m.id]; if(a==null) a=0.25; if(S.weather==='fog') a+=0.55; if(S.weather==='rain') a+=0.15;
  const sz=512*ZOOM*1.6; c.globalAlpha=Math.min(1,a);
  for(const [sp,k] of [[14,1],[26,0.7]]){ const wx=G.cam.x*k+G.time*sp, wy=G.cam.y*k+G.time*sp*0.3; const offX=-(((wx*ZOOM)%sz)+sz)%sz, offY=-(((wy*ZOOM)%sz)+sz)%sz;
    for(let x=offX;x<cv.width;x+=sz) for(let y=offY;y<cv.height;y+=sz) c.drawImage(fogC,x,y,sz,sz); }
  c.globalAlpha=1;
}
function drawRain(c){
  const R=G.rain; while(R.length<160) R.push({x:Math.random()*cv.width,y:Math.random()*cv.height,s:rnd(0.7,1.2)});
  c.strokeStyle='rgba(180,200,220,0.28)'; c.lineWidth=1*DPR; c.beginPath();
  for(const d of R){ d.y+=22*d.s*DPR; d.x-=5*d.s*DPR; if(d.y>cv.height){ d.y=-20; d.x=Math.random()*cv.width*1.2; }
    c.moveTo(d.x,d.y); c.lineTo(d.x-4*d.s*DPR,d.y+14*d.s*DPR); } c.stroke();
  c.fillStyle='rgba(20,30,40,0.12)'; c.fillRect(0,0,cv.width,cv.height);
}
function drawAmbient(c,m,vx0,vy0,vw,vh){
  const A=G.amb; const ff=(m.id==='swamp'&&nightK()>0.3);
  while(A.length<40) A.push({x:vx0+Math.random()*vw,y:vy0+Math.random()*vh,vx:rnd(-6,6),vy:rnd(-4,4),ph:Math.random()*7});
  for(const p of A){ p.x+=p.vx*0.016+Math.sin(G.time+p.ph)*0.2; p.y+=p.vy*0.016; if(p.x<vx0||p.x>vx0+vw||p.y<vy0||p.y>vy0+vh){ p.x=vx0+Math.random()*vw; p.y=vy0+Math.random()*vh; }
    if(ff){ const k=0.5+Math.sin(G.time*3+p.ph)*0.5; c.fillStyle='rgba(200,255,120,'+k*0.8+')'; c.beginPath(); c.arc(p.x,p.y,1.6,0,7); c.fill(); }
    else { c.fillStyle=m.id==='lab'?'rgba(180,190,200,0.25)':'rgba(230,220,180,0.22)'; c.fillRect(p.x,p.y,1.4,1.4); } }
}

// ===================== СТАРТ =====================
let lastT=0;
function loop(ts){ const dt=Math.min(0.05,(ts-lastT)/1000||0); lastT=ts; try{ G.frameDt=dt; update(dt); render(); if(typeof UI!=='undefined') UI.hud(); }catch(err){ console.error(err); } requestAnimationFrame(loop); }
function newGame(){ S=newState(); G.p={x:0,y:0,r:10,ang:0,fac:'player',fireT:0,reloadT:0,walk:0,kx:0,ky:0}; G.emission=null; enterLoc('cordon'); G.state='play'; }
function continueGame(){ const s=loadSave(); if(!s){ newGame(); return; } S=s; G.p={x:0,y:0,r:10,ang:0,fac:'player',fireT:0,reloadT:0,walk:0,kx:0,ky:0}; G.emission=null; if(S.hp<=0) S.hp=50; enterLoc(S.loc,null,null,true); G.state='play'; }
resize(); try{ init3D(); }catch(e){ console.error(e); R3.on=false; } resize(); requestAnimationFrame(loop);
