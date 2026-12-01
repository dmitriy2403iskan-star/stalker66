'use strict';
function hashStr(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
function mkRng(seed){ let s=(seed>>>0)||1; return ()=>{ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; }; }

class GMap {
  constructor(id, w, h){
    this.id=id; this.w=w; this.h=h; this.t=new Uint8Array(w*h);
    this.r=mkRng(hashStr(id)+7);
    this.anoms=[]; this.ents=[]; this.exits=[]; this.shelters=[]; this.stashes=[]; this.arts=[]; this.objs=[]; this.rads=[]; this.psis=[];
    this.dark=0; this.tint=null; this.name=''; this.amb='wind';
  }
  get(x,y){ if(x<0||y<0||x>=this.w||y>=this.h) return T.WALL; return this.t[y*this.w+x]; }
  set(x,y,v){ if(x<0||y<0||x>=this.w||y>=this.h) return; this.t[y*this.w+x]=v; }
  fill(x,y,w,h,v){ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) this.set(i,j,v); }
  noise(base,alt,p){ for(let i=0;i<this.t.length;i++) this.t[i]=this.r()<p?alt:base; }
  noiseIn(x,y,w,h,alt,p,on){ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(this.r()<p && (!on||on.includes(this.get(i,j)))) this.set(i,j,alt); }
  blob(cx,cy,rad,v,on){ for(let j=Math.floor(cy-rad);j<=cy+rad;j++) for(let i=Math.floor(cx-rad);i<=cx+rad;i++){ const d=Math.hypot(i-cx,j-cy); if(d<=rad-this.r()*1.2 && (!on||on.includes(this.get(i,j)))) this.set(i,j,v);} }
  line(x0,y0,x1,y1,wid,v){
    const n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)))*2+1;
    for(let k=0;k<=n;k++){ const x=x0+(x1-x0)*k/n, y=y0+(y1-y0)*k/n;
      const h=Math.floor(wid/2); for(let j=-h;j<wid-h;j++) for(let i=-h;i<wid-h;i++) this.set(Math.round(x)+i,Math.round(y)+j,v); }
  }
  road(pts,wid,v){ for(let i=0;i<pts.length-1;i++) this.line(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],wid,v); }
  scatter(v,n,x,y,w,h,on){ on=on||[T.GRASS,T.GRASS2,T.RUST]; for(let k=0;k<n;k++){ const i=x+Math.floor(this.r()*w), j=y+Math.floor(this.r()*h); if(on.includes(this.get(i,j))) this.set(i,j,v);} }
  border(v,th){ for(let j=0;j<this.h;j++) for(let i=0;i<this.w;i++) if(i<th||j<th||i>=this.w-th||j>=this.h-th) this.set(i,j,v); }
  // doors: [['s',off,len], ...]
  house(x,y,w,h,doors,floor,wall){
    floor=floor??T.FLOOR; wall=wall??T.WALL;
    this.fill(x,y,w,h,wall); this.fill(x+1,y+1,w-2,h-2,floor);
    for(const d of (doors||[])){
      const [s,off,len]=[d[0],d[1],d[2]||2];
      for(let k=0;k<len;k++){
        if(s==='n') this.set(x+off+k,y,floor);
        if(s==='s') this.set(x+off+k,y+h-1,floor);
        if(s==='w') this.set(x,y+off+k,floor);
        if(s==='e') this.set(x+w-1,y+off+k,floor);
      }
    }
  }
  fenceRect(x,y,w,h,gaps){
    for(let i=x;i<x+w;i++){ this.set(i,y,T.FENCE); this.set(i,y+h-1,T.FENCE); }
    for(let j=y;j<y+h;j++){ this.set(x,j,T.FENCE); this.set(x+w-1,j,T.FENCE); }
    for(const g of gaps||[]) this.fill(g[0],g[1],g[2]||1,g[3]||1,T.DIRT);
  }
  anom(type,x,y,r){ this.anoms.push({type,x:x*TS+16,y:y*TS+16,r:r||(type==='gravity'?40:type==='acid'?40:30),cd:0,act:0}); }
  art(id,x,y,key){ this.arts.push({id,x:x*TS,y:y*TS,key}); }
  rad(x,y,r,pow){ this.rads.push({x:x*TS+16,y:y*TS+16,r,pow}); }
  psi(x,y,r,pow){ this.psis.push({x:x*TS+16,y:y*TS+16,r,pow}); }
  ent(type,x,y,o){ this.ents.push(Object.assign({type,x:x*TS+16,y:y*TS+16},o||{})); }
  group(type,n,x,y,spread,o){ for(let k=0;k<n;k++){ let tx,ty,tries=0; do{ tx=x+(this.r()*2-1)*spread; ty=y+(this.r()*2-1)*spread; tries++; } while(SOLID.has(this.get(Math.round(tx),Math.round(ty))) && tries<20); const oo=Object.assign({},o||{}); if(oo.idp){ oo.id=oo.idp+k; delete oo.idp; } this.ent(type,tx,ty,oo);} }
  exit(x,y,w,h,to,tx,ty,o){ this.exits.push(Object.assign({x:x*TS,y:y*TS,w:w*TS,h:h*TS,to,tx,ty},o||{})); }
  shelter(x,y,w,h){ this.shelters.push({x:x*TS,y:y*TS,w:w*TS,h:h*TS}); }
  stash(key,x,y,items){ this.stashes.push({key,x:x*TS+16,y:y*TS+16,items}); }
  obj(kind,x,y,o){ this.objs.push(Object.assign({kind,x:x*TS+16,y:y*TS+16},o||{})); }
  solidAt(px,py){ return SOLID.has(this.get(Math.floor(px/TS),Math.floor(py/TS))); }
  shotAt(px,py){ return BLOCKSHOT.has(this.get(Math.floor(px/TS),Math.floor(py/TS))); }
}

// ===================== ЛОКАЦИИ =====================
const LOCS = {};

LOCS.cordon = { name:'Окраина. Деревня Ветрянка', w:70, h:70, build(m){
  m.noise(T.GRASS,T.GRASS2,0.35);
  m.scatter(T.TREE,420,0,0,70,70); m.scatter(T.BUSH,300,0,0,70,70);
  m.border(T.TREE,2);
  // деревня
  m.fill(7,32,25,22,T.GRASS); m.noiseIn(7,32,25,22,T.GRASS2,0.3);
  m.road([[35,69],[35,52],[33,40],[35,22],[35,0]],3,T.DIRT);
  m.road([[34,44],[8,44]],2,T.DIRT);
  m.road([[34,30],[52,29]],2,T.DIRT);
  m.house(9,34,6,5,[['s',2]]); m.house(17,34,5,5,[['s',1]]); m.house(25,35,5,5,[['s',2]]);
  m.house(9,47,6,5,[['n',2]]); m.house(24,47,6,5,[['n',2]]);
  m.house(16,47,7,5,[['n',3]],T.FLOOR,T.WALL); // бункер Тараса
  m.obj('sign',19,46,{text:'Бункер Тараса'});
  m.obj('campfire',20,41);
  m.ent('loner',18,41,{name:'Сёма',dlg:'sema',stat:1,guitar:1});
  m.ent('loner',22,40,{name:'Шнурок',dlg:'shnurok',stat:1});
  m.ent('loner',21,42.6,{name:'Дед Пыхтун',dlg:'dedy',stat:1});
  m.ent('loner',19.5,49.5,{name:'Тарас',dlg:'taras',stat:1,trader:'taras',nofight:1});
  m.stash('c_st1',10,35,{bandage:2,a9:16,bread:1});
  m.stash('c_st2',26,48,{vodka:1,food:1});
  // ферма
  m.fill(52,22,15,15,T.DIRT); m.noiseIn(52,22,15,15,T.GRASS2,0.4);
  m.fenceRect(52,22,15,15,[[52,28,1,3]]);
  m.house(55,24,6,4,[['s',2]]); m.house(59,30,6,5,[['w',2]]);
  m.scatter(T.CRATE,6,54,29,4,5,[T.DIRT,T.GRASS2]);
  m.group('dog',6,59,29,4,{idp:'fd',tag:'farmdog'});
  m.stash('c_farm',62,32,{a9:24,medkit:1});
  // блокпост
  m.fill(22,57,28,8,T.ASPH);
  m.fenceRect(20,60,32,1,[[34,60,3,1]]);
  m.house(26,56,7,5,[['s',3]]);
  m.house(39,56,6,5,[['s',2]]);
  m.fill(33,58,1,2,T.CRATE); m.fill(37,58,1,2,T.CRATE);
  m.ent('army',29,58,{id:'bp0'}); m.ent('army',41,58,{id:'bp1'}); m.ent('army',35,62,{id:'bp2'}); m.ent('army',31,63,{id:'bp3'});
  m.stash('c_backpack',28,57,{backpack:1,a545:30}, );
  m.obj('sign',35,55,{text:'СТОЙ! Стреляем без предупреждения'});
  // поле аномалий
  m.fill(40,9,13,13,T.GRASS2); m.noiseIn(40,9,13,13,T.DIRT,0.25);
  m.anom('gravity',44,14); m.anom('gravity',49,18,36); m.anom('fire',41,18); m.anom('fire',46,11); m.anom('electro',50,12,32);
  m.art('tear',45.2,15.5,'c_tear'); m.art('shell',48.4,19.3,'c_shell');
  // ржавая техника и фон
  m.fill(42,47,10,9,T.DIRT); m.fill(44,49,2,1,T.CAR); m.fill(47,51,1,2,T.CAR); m.fill(49,48,2,1,T.CAR); m.fill(44,53,2,1,T.CAR);
  m.rad(47,51,140,7); m.art('fang',47.6,49.8,'c_fang');
  // мутанты и бандиты
  m.group('dog',3,52,45,3); m.group('boar',1,14,14,2); m.group('dog',3,18,22,3);
  m.group('bandit',2,37,9,2);
  m.exit(33,0,5,1,'junk',35,66);
  m.start=[21,44];
}};

LOCS.junk = { name:'Ржавое поле', w:70, h:70, amb:'wind', tint:'rgba(120,70,20,0.06)', build(m){
  m.noise(T.RUST,T.GRASS2,0.3);
  m.scatter(T.HEAP,220,0,0,70,70,[T.RUST,T.GRASS2]); m.scatter(T.CAR,70,0,0,70,70,[T.RUST,T.GRASS2]);
  m.scatter(T.TREE,60,0,0,70,70,[T.GRASS2]); m.scatter(T.RUBBLE,200,0,0,70,70,[T.RUST]);
  m.border(T.HEAP,2);
  m.road([[35,69],[35,45],[31,30],[34,10],[34,0]],3,T.ASPH);
  m.road([[35,58],[23,58]],2,T.DIRT); m.road([[32,27],[54,27],[54,24]],2,T.DIRT);
  // база Вольных
  m.fill(7,51,18,14,T.DIRT); m.fenceRect(7,51,18,14,[[24,57,1,3]]);
  m.house(9,53,9,7,[['e',3]]); m.obj('campfire',20,59);
  m.ent('free',13,56.5,{name:'Борода',dlg:'boroda',stat:1,trader:'boroda',nofight:1});
  m.ent('free',20,56,{name:'Вольный',dlg:'freeg',stat:1}); m.ent('free',21,61,{name:'Вольный',dlg:'freeg',stat:1}); m.ent('free',23,53,{name:'Часовой',dlg:'freeg',stat:1});
  m.shelter(9,53,9,7);
  // ангар Хромого
  m.fill(44,8,20,20,T.ASPH);
  m.house(46,9,17,14,[['s',6,3]]);
  m.scatter(T.CRATE,14,48,11,13,10,[T.FLOOR]);
  m.ent('hromoy',54,12,{id:'hromoy'});
  m.ent('bandit',50,12,{id:'hb0'}); m.ent('bandit',58,13,{id:'hb1'}); m.ent('bandit',51,18,{id:'hb2'}); m.ent('bandit',59,19,{id:'hb3'});
  m.ent('bandit',53,25,{id:'hb4'}); m.ent('bandit',57,25,{id:'hb5'}); m.ent('bandit',47,25,{id:'hb6'});
  m.stash('j_hangar',61,11,{a545:60,medkit:1,antirad:1,vodka:2});
  // поле аномалий
  m.fill(22,31,14,13,T.RUST); m.noiseIn(22,31,14,13,T.RUBBLE,0.2);
  m.anom('gravity',28,36,44); m.anom('electro',31,40); m.anom('electro',25,33); m.anom('acid',33,34); m.anom('fire',25,40);
  m.rad(29,37,180,6);
  m.art('bubble',29.9,36.4,'j_bubble'); m.art('fang',25.5,40.8,'j_fang'); m.art('tear',33.6,33.2,'j_tear');
  m.group('dog',4,15,25,3); m.group('dog',3,55,45,3); m.group('boar',2,60,56,3); m.group('boar',1,12,14,2);
  m.group('bandit',2,40,48,2);
  m.stash('j_car',40,61,{medkit:1,a12:10});
  m.exit(33,69,5,1,'cordon',35,3);
  m.exit(32,0,5,1,'nii',30,56);
  m.start=[35,65];
}};

LOCS.nii = { name:'НИИ «Полюс»', w:60, h:60, tint:'rgba(40,60,80,0.07)', build(m){
  m.noise(T.ASPH,T.GRASS2,0.18);
  m.scatter(T.TREE,90,0,0,60,60,[T.GRASS2]); m.scatter(T.RUBBLE,140,0,0,60,60,[T.ASPH]); m.scatter(T.CAR,22,0,0,60,60,[T.ASPH]);
  m.border(T.WALL,2); m.fill(28,56,5,4,T.ASPH); m.fill(28,0,5,4,T.ASPH);
  m.house(14,12,32,22,[['s',14,3]]);
  m.fill(24,13,1,20,T.WALL); m.fill(24,24,1,2,T.FLOOR);
  m.fill(36,13,1,20,T.WALL); m.fill(36,26,1,2,T.FLOOR);
  m.fill(25,22,11,1,T.WALL); m.fill(29,22,3,1,T.FLOOR);
  m.noiseIn(15,13,30,20,T.RUBBLE,0.12,[T.FLOOR]); m.scatter(T.CRATE,12,15,13,30,20,[T.FLOOR]);
  m.fill(28,14,5,4,T.FLOOR);
  m.obj('stairs',30,15,{text:'Подвал'});
  m.exit(29,14,3,2,'lab',8,32,{need:'keycard',needMsg:'Дверь в подвал заперта. Нужна ключ-карта «Полюс».'});
  m.group('zombie',4,30,44,4); m.ent('zombie',18,20); m.ent('zombie',41,28); m.ent('zombie',30,28); m.ent('zombie',19,29);
  m.group('jumper',2,46,46,3); m.group('jumper',1,10,40,2);
  m.rad(42,16,120,5); m.anom('electro',40,18); m.anom('electro',20,16); m.art('pulsar',41.5,16.2,'n_pulsar');
  m.stash('n_st',44,31,{antirad:2,a545:30,food:1});
  m.exit(28,59,5,1,'junk',34,3);
  m.exit(28,0,5,2,'swamp',40,76,{needFlag:'ch2',needMsg:'Дорога на север перекрыта. Сначала найди следы Лиса в подвале.'});
  m.start=[30,55];
}};

LOCS.lab = { name:'Подвал «Полюса». Сектор 4', w:50, h:40, dark:0.94, amb:'lab', build(m){
  m.t.fill(T.LWALL);
  const rooms=[[3,3,12,9],[19,3,12,9],[35,3,12,9],[3,16,12,9],[19,16,12,9],[35,16,12,9],[3,29,12,8],[19,29,12,8],[35,29,12,8]];
  for(const r of rooms) m.fill(r[0],r[1],r[2],r[3],T.LAB);
  m.fill(15,32,4,2,T.LAB); m.fill(31,32,4,2,T.LAB); // низ
  m.fill(40,25,2,4,T.LAB); m.fill(24,25,2,4,T.LAB);   // вверх из низа
  m.fill(15,19,4,2,T.LAB); m.fill(8,12,2,4,T.LAB);    // середина
  m.fill(31,7,4,2,T.LAB); m.fill(24,12,2,4,T.LAB);    // верх
  m.fill(15,7,4,2,T.LAB);
  m.scatter(T.CRATE,40,3,3,44,34,[T.LAB]);
  m.fill(42,4,4,1,T.CRATE);
  m.obj('stairs',5,34,{text:'Наверх'});
  m.exit(4,35,3,1,'nii',30,19);
  m.ent('zombie',9,20); m.ent('zombie',25,20); m.ent('zombie',41,33); m.ent('zombie',26,6); m.ent('zombie',10,7);
  m.ent('shade',24,33,{id:'sh1'}); m.ent('shade',41,20,{id:'sh2'});
  m.group('jumper',2,9,8,2);
  m.ent('shadeboss',40,7,{id:'shadeboss'});
  m.obj('pda',44,5,{text:'ПДА'});
  m.obj('note',24,19,{note:'scient',text:'Записка'});
  m.stash('l_st1',23,31,{medkit:2,antirad:2,a545:60});
  m.stash('l_st2',5,18,{ak:1,a545:30});
  m.rad(41,20,130,8); m.anom('electro',27,17); m.anom('fire',8,22);
  m.art('thorn',43.5,21.5,'l_thorn');
  m.start=[8,32];
}};

LOCS.swamp = { name:'Гнилые топи', w:80, h:80, amb:'swamp', tint:'rgba(40,80,40,0.08)', build(m){
  m.noise(T.SWAMP,T.GRASS2,0.45);
  for(let k=0;k<30;k++) m.blob(4+m.r()*72,4+m.r()*72,2+m.r()*3,T.DEEP);
  for(let k=0;k<26;k++) m.blob(4+m.r()*72,4+m.r()*72,2+m.r()*3,T.GRASS2);
  m.scatter(T.BUSH,500,0,0,80,80,[T.SWAMP,T.GRASS2]); m.scatter(T.TREE,170,0,0,80,80,[T.GRASS2]);
  m.border(T.TREE,2);
  m.road([[40,79],[38,62],[26,64]],2,T.DIRT); m.road([[38,62],[45,40],[62,24]],2,T.DIRT); m.road([[45,40],[40,20],[40,0]],2,T.DIRT);
  // лагерь
  m.fill(11,57,20,17,T.GRASS); m.fenceRect(11,57,20,17,[[30,63,1,3]]);
  m.house(13,59,8,6,[['s',3]]); m.house(22,65,7,7,[['n',3]]);
  m.shelter(22,65,7,7); m.obj('sign',25,64,{text:'Укрытие'});
  m.obj('campfire',18,69);
  m.ent('free',16.5,61,{name:'Мара',dlg:'mara',stat:1,nofight:1});
  m.ent('free',25.5,69,{name:'Кузя',dlg:'kuzya',stat:1,trader:'kuzya',nofight:1});
  m.ent('free',15,70,{name:'Ёрш',dlg:'yorsh',stat:1});
  m.ent('free',20,67,{name:'Вольный',dlg:'freeg',stat:1,guitar:1}); m.ent('free',29,60,{name:'Часовой',dlg:'freeg',stat:1}); m.ent('free',29,67,{name:'Часовой',dlg:'freeg',stat:1});
  // насосная
  m.fill(55,11,17,15,T.ASPH);
  m.house(57,13,11,8,[['s',4,3]]); m.shelter(57,13,11,8);
  m.scatter(T.CRATE,6,58,14,9,6,[T.FLOOR]);
  m.obj('part',63,16,{text:'Резонатор'});
  m.group('boar',2,63,30,3); m.group('dog',4,52,20,3); m.group('jumper',2,62,17,2);
  // церковь
  m.house(35,34,8,9,[['s',3]]); m.shelter(35,34,8,9); m.obj('sign',39,44,{text:'Укрытие'});
  m.group('zombie',2,39,38,2);
  // секач
  m.fill(57,57,10,10,T.GRASS2);
  m.ent('secach',62,62,{id:'secach',cond:'secach'});
  // аномалии
  m.anom('acid',30,30); m.anom('acid',50,52); m.anom('acid',66,44); m.anom('acid',20,40);
  m.anom('electro',48,30); m.anom('electro',33,50); m.anom('gravity',52,50,40); m.anom('gravity',68,46,38);
  m.art('pulsar',51.3,50.6,'s_pulsar'); m.art('fang',29.5,30.7,'s_fang'); m.art('tear',67.4,45.6,'s_tear'); m.art('bubble',33.5,49.4,'s_bubble');
  m.rad(50,51,150,6); m.rad(70,70,160,9);
  m.group('dog',4,30,20,3); m.group('boar',1,15,30,3); m.group('jumper',2,70,70,3); m.group('dog',3,50,68,3);
  m.exit(38,79,5,1,'nii',30,3);
  m.exit(38,0,5,1,'city',40,76,{needItem:'helm',needMsg:'Без пси-шлема в город соваться — верная смерть. Поговори с Марой.'});
  m.start=[40,76];
}};

LOCS.city = { name:'Мёртвый город Северск', w:80, h:80, dark:0.7, amb:'city', tint:'rgba(60,40,90,0.08)', build(m){
  m.t.fill(T.ASPH);
  m.noiseIn(0,0,80,80,T.RUBBLE,0.08);
  const cols=[3,17,47,61], rows=[4,19,34,49,63];
  for(const cx of cols) for(const cy of rows){
    const kind=m.r();
    if(cx===61&&cy===4) continue;
    if(kind<0.15){ m.fill(cx,cy,12,11,T.GRASS2); m.scatter(T.TREE,30,cx,cy,12,11,[T.GRASS2]); }
    else if(kind<0.28){ m.fill(cx,cy,12,11,T.RUBBLE); m.scatter(T.HEAP,35,cx,cy,12,11,[T.RUBBLE]); }
    else {
      const sides=['n','s','e','w'];
      const d1=sides[Math.floor(m.r()*4)], d2=sides[Math.floor(m.r()*4)];
      m.house(cx,cy,12,11,[[d1,4,2],[d2,6,2]]);
      if(m.r()<0.6){ m.fill(cx+6,cy+1,1,9,T.WALL); m.set(cx+6,cy+4,T.FLOOR); m.set(cx+6,cy+5,T.FLOOR); }
      m.scatter(T.CRATE,4,cx+1,cy+1,10,9,[T.FLOOR]); m.noiseIn(cx+1,cy+1,10,9,T.RUBBLE,0.1,[T.FLOOR]);
    }
  }
  m.scatter(T.CAR,40,31,0,16,80,[T.ASPH]); m.scatter(T.CAR,30,0,15,80,4,[T.ASPH]);
  m.border(T.WALL,2); m.fill(38,0,5,3,T.ASPH); m.fill(38,77,5,3,T.ASPH);
  // телевышка
  m.fill(56,3,22,15,T.ASPH); m.fill(62,8,5,4,T.WALL); m.fill(63,9,3,2,T.FLOOR);
  m.obj('tower',64,9,{text:'Излучатель'});
  m.psi(64,10,520,9);
  m.psi(25,25,180,7); m.psi(55,55,200,7); m.psi(20,60,170,6);
  m.ent('order',60,14,{id:'tg0'}); m.ent('order',68,14,{id:'tg1'}); m.ent('order',59,6,{id:'tg2'}); m.ent('order',70,6,{id:'tg3'}); m.ent('osniper',64,16,{id:'tg4'});
  m.group('order',3,40,50,3); m.group('order',3,58,32,3); m.group('order',2,22,16,2);
  m.ent('osniper',8,38); m.ent('osniper',52,24);
  m.group('zombie',3,38,64,3); m.group('zombie',3,10,70,3); m.group('zombie',2,70,40,2);
  m.group('jumper',2,30,30,3); m.group('dog',4,60,70,3);
  m.anom('electro',38,40); m.anom('electro',42,28); m.anom('gravity',39,56,40); m.anom('fire',36,20); m.anom('fire',44,70);
  m.art('bubble',39.8,56.7,'ci_bubble'); m.art('shell',42.5,28.7,'ci_shell'); m.art('thorn',36.6,20.8,'ci_thorn');
  m.rad(39,56,160,7);
  m.shelter(cols[0],rows[3],12,11); m.shelter(cols[2],rows[2],12,11);
  m.house(cols[0],rows[3],12,11,[['e',4,2]]); m.house(cols[2],rows[2],12,11,[['w',4,2]]);
  m.obj('sign',cols[0]+12,rows[3]+3,{text:'Укрытие'}); m.obj('sign',cols[2]-1,rows[2]+3,{text:'Укрытие'});
  m.stash('ci_st1',cols[0]+2,rows[3]+2,{medkit:2,a545:60,antirad:1});
  m.stash('ci_st2',cols[2]+9,rows[2]+2,{a762:20,armymed:1});
  m.exit(38,79,5,1,'swamp',40,3);
  m.exit(38,0,5,1,'station',30,66,{needFlag:'emitter',needMsg:'Пока вышка работает, к станции не пройти. Уничтожь излучатель.'});
  m.start=[40,76];
}};

LOCS.station = { name:'Северная станция', w:60, h:70, dark:0.6, amb:'station', tint:'rgba(100,20,60,0.08)', build(m){
  m.t.fill(T.ASPH); m.noiseIn(0,0,60,70,T.RUBBLE,0.1); m.noiseIn(0,0,60,70,T.DIRT,0.08);
  m.border(T.WALL,2); m.fill(28,67,5,3,T.ASPH);
  m.scatter(T.CAR,20,3,40,54,26,[T.ASPH,T.RUBBLE,T.DIRT]); m.scatter(T.HEAP,40,3,40,54,26,[T.ASPH,T.RUBBLE,T.DIRT]);
  m.house(12,6,36,30,[['s',16,4]]);
  for(let y=12;y<32;y+=6) for(let x=16;x<46;x+=7) if(!(x>20&&x<40&&y<22)) m.fill(x,y,2,2,T.WALL);
  m.fill(20,8,20,1,T.WALL); m.fill(20,8,1,14,T.WALL); m.fill(39,8,1,14,T.WALL); m.fill(20,21,20,1,T.WALL); m.fill(28,21,4,1,T.FLOOR);
  m.fill(21,9,18,12,T.LAB);
  m.obj('heart',30,13,{text:'Сердце'});
  m.ent('guardian',30,17,{id:'guardian'});
  m.ent('lis',27,15,{name:'Лис',dlg:'lis',stat:1,nofight:1,cond:'lis'});
  m.group('order',4,30,46,5); m.group('order',3,12,52,3); m.group('order',3,48,52,3); m.group('osniper',2,30,40,6);
  m.group('order',3,18,28,3); m.group('order',3,42,28,3); m.group('shade',2,30,30,4);
  m.anom('electro',22,45); m.anom('electro',38,52); m.anom('fire',26,60); m.anom('fire',35,44); m.anom('gravity',50,48,40); m.anom('gravity',9,50,40); m.anom('electro',30,38);
  m.rad(30,15,260,5); m.rad(50,48,140,8);
  m.art('core',50.6,48.8,'st_core');
  m.stash('st_st',27,64,{medkit:3,a545:90,a762:20,antirad:2});
  m.exit(28,69,5,1,'city',40,3);
  m.start=[30,66];
}};

function buildMap(id){
  const L=LOCS[id]; const m=new GMap(id,L.w,L.h);
  m.name=L.name; m.dark=L.dark||0; m.tint=L.tint||null; m.amb=L.amb||'wind';
  L.build(m); return m;
}

// ===================== ОТРИСОВКА КАРТЫ =====================
const TCOL = {0:'#3c4a2b',1:'#333f24',2:'#5a4a36',3:'#3b3b39',4:'#4a463f',5:'#2c3a2f',6:'#5e5a50',7:'#2f3d22',8:'#33421f',9:'#3c4a2b',10:'#5c3b22',11:'#57432f',12:'#1b2729',13:'#45413a',14:'#5d4a30',15:'#2a2e32',16:'#4b5157',17:'#4d3a2a'};
function bakeMap(m){
  const c=document.createElement('canvas'); c.width=m.w*TS; c.height=m.h*TS;
  const g=c.getContext('2d'); const r=mkRng(hashStr(m.id)+99);
  const under = (v)=> (v===T.TREE||v===T.BUSH||v===T.FENCE)? (m.id==='swamp'?T.GRASS2:T.GRASS) : (v===T.CAR||v===T.HEAP)? (m.id==='junk'?T.RUST:T.ASPH) : (v===T.CRATE? (m.id==='lab'?T.LAB:T.FLOOR) : v);
  for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){
    const v=m.get(x,y), b=under(v), px=x*TS, py=y*TS;
    g.fillStyle=TCOL[b]; g.fillRect(px,py,TS,TS);
    // фактура
    if(b===T.GRASS||b===T.GRASS2){ for(let k=0;k<6;k++){ g.fillStyle=r()<0.5?'rgba(80,100,50,0.35)':'rgba(20,30,10,0.3)'; g.fillRect(px+r()*30,py+r()*30,2,3+r()*3);} }
    else if(b===T.DIRT||b===T.RUST){ for(let k=0;k<5;k++){ g.fillStyle=r()<0.5?'rgba(0,0,0,0.18)':'rgba(140,110,70,0.2)'; g.fillRect(px+r()*30,py+r()*30,2+r()*3,2);} }
    else if(b===T.ASPH){ g.fillStyle='rgba(0,0,0,0.15)'; if(r()<0.25){ g.fillRect(px+r()*20,py+r()*28,10+r()*10,1);} for(let k=0;k<3;k++){ g.fillStyle='rgba(255,255,255,0.04)'; g.fillRect(px+r()*30,py+r()*30,2,2);} }
    else if(b===T.FLOOR){ g.strokeStyle='rgba(0,0,0,0.25)'; g.strokeRect(px+0.5,py+0.5,TS-1,TS-1); }
    else if(b===T.LAB){ g.strokeStyle='rgba(120,140,150,0.12)'; g.strokeRect(px+0.5,py+0.5,15,15); g.strokeRect(px+16.5,py+16.5,15,15); }
    else if(b===T.SWAMP){ g.fillStyle='rgba(90,130,90,0.18)'; for(let k=0;k<3;k++) g.fillRect(px+r()*28,py+r()*30,6+r()*6,1); }
    else if(b===T.DEEP){ g.fillStyle='rgba(60,90,90,0.25)'; g.fillRect(px+r()*20,py+r()*28,12,1); }
    else if(b===T.RUBBLE){ for(let k=0;k<5;k++){ g.fillStyle=r()<0.5?'#5a554c':'#2f2c27'; g.fillRect(px+r()*28,py+r()*28,3+r()*4,2+r()*4);} }
    if(v===T.WALL||v===T.LWALL){
      g.fillStyle=v===T.WALL?'#6a655a':'#565d64'; g.fillRect(px,py,TS,TS);
      g.fillStyle='rgba(255,255,255,0.07)'; g.fillRect(px,py,TS,3);
      g.fillStyle='rgba(0,0,0,0.12)'; if((x+y)%2===0) g.fillRect(px+4,py+8,10,6);
      if(!SOLID.has(m.get(x,y+1))){ g.fillStyle='rgba(0,0,0,0.45)'; g.fillRect(px,py+TS-7,TS,7); }
    }
    if(v===T.FENCE){ g.strokeStyle='#8a8a7a'; g.lineWidth=2; g.beginPath(); const hz=(m.get(x-1,y)===T.FENCE||m.get(x+1,y)===T.FENCE);
      if(hz){ g.moveTo(px,py+16); g.lineTo(px+TS,py+16); } else { g.moveTo(px+16,py); g.lineTo(px+16,py+TS); }
      g.stroke(); g.fillStyle='#55554a'; g.fillRect(px+14,py+14,4,4); g.lineWidth=1; }
    if(v===T.CRATE){ g.fillStyle='#6e5634'; g.fillRect(px+3,py+3,26,26); g.strokeStyle='#3b2c18'; g.lineWidth=2; g.strokeRect(px+4,py+4,24,24); g.beginPath(); g.moveTo(px+4,py+4); g.lineTo(px+28,py+28); g.stroke(); g.lineWidth=1; }
    if(v===T.CAR){ g.fillStyle='rgba(0,0,0,0.35)'; g.fillRect(px+2,py+5,30,26); g.fillStyle=['#6a3f22','#4d5240','#5e5a4c','#3f4a52'][Math.floor(r()*4)]; g.fillRect(px+1,py+2,30,26); g.fillStyle='rgba(20,30,30,0.7)'; g.fillRect(px+6,py+6,20,7); g.fillStyle='rgba(120,60,20,0.5)'; for(let k=0;k<4;k++) g.fillRect(px+2+r()*24,py+4+r()*20,4,3); }
    if(v===T.HEAP){ for(let k=0;k<9;k++){ g.fillStyle=['#6b4a2c','#4e3a28','#7a6a5a','#3a3530'][Math.floor(r()*4)]; const s=6+r()*12; g.fillRect(px+r()*(32-s),py+r()*(32-s),s,s*0.7);} }
    if(v===T.BUSH){ for(let k=0;k<3;k++){ g.fillStyle=k%2?'#3d5226':'#2d3e1b'; g.beginPath(); g.arc(px+8+r()*16,py+8+r()*16,5+r()*4,0,7); g.fill(); } }
  }
  // деревья вторым проходом (кроны перекрывают соседей)
  for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++) if(m.get(x,y)===T.TREE){
    const px=x*TS+16, py=y*TS+16, rr=15+r()*6;
    g.fillStyle='rgba(0,0,0,0.3)'; g.beginPath(); g.arc(px+5,py+6,rr,0,7); g.fill();
    const dead = m.id==='junk'||m.id==='city'||m.id==='station';
    g.fillStyle=dead?'#3a3426':(r()<0.5?'#25331a':'#2c3b1e'); g.beginPath(); g.arc(px,py,rr,0,7); g.fill();
    g.fillStyle=dead?'#4a4230':'#364a24'; g.beginPath(); g.arc(px-4,py-4,rr*0.6,0,7); g.fill();
    if(dead){ g.strokeStyle='#2a241a'; g.lineWidth=2; for(let k=0;k<5;k++){ const a=r()*7; g.beginPath(); g.moveTo(px,py); g.lineTo(px+Math.cos(a)*rr*1.2,py+Math.sin(a)*rr*1.2); g.stroke(); } g.lineWidth=1; }
  }
  return c;
}
function bakeMini(m){
  const s=3, c=document.createElement('canvas'); c.width=m.w*s; c.height=m.h*s; const g=c.getContext('2d');
  const mc={0:'#3c4a2b',1:'#36432a',2:'#6a5a40',3:'#3e3e3c',4:'#55504a',5:'#2f4a3a',6:'#8a8476',7:'#24331a',8:'#33421f',9:'#7a7a6a',10:'#6a4a32',11:'#5e4a35',12:'#1d3a40',13:'#4a463f',14:'#6e5634',15:'#2e3438',16:'#6a727a',17:'#5a4532'};
  for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){ g.fillStyle=mc[m.get(x,y)]; g.fillRect(x*s,y*s,s,s); }
  return c;
}
