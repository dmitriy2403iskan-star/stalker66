'use strict';
// ===================== ДЕТАЛЬНЫЕ МОДЕЛИ =====================
// Персонажи, мутанты и оружие собираются из сглаженных примитивов (капсулы, токарные профили, выдавленные контуры).
// Статичные части каждой модели склеиваются по материалам — так моделей на экране много, а вызовов отрисовки мало.

const V2=(x,y)=>new THREE.Vector2(x,y);
const MT={}; // материалы
function smat(key,o){ if(!MT[key]) MT[key]=new THREE.MeshStandardMaterial(Object.assign({roughness:0.85,metalness:0},o)); return MT[key]; }
function cloth(base,draw){ return mkTex(128,128,(g,w,h)=>{ g.fillStyle=base; g.fillRect(0,0,w,h); if(draw) draw(g,w,h);
  for(let i=0;i<1800;i++){ g.fillStyle=Math.random()<0.5?'rgba(0,0,0,0.07)':'rgba(255,255,255,0.05)'; g.fillRect(Math.random()*w,Math.random()*h,1,1+Math.random()*2); }
  g.strokeStyle='rgba(0,0,0,0.12)'; for(let y=0;y<h;y+=3){ g.beginPath(); g.moveTo(0,y); g.lineTo(w,y); g.stroke(); } }); }
function blotch(cols,n,rmin,rmax){ return (g,w,h)=>{ for(let i=0;i<n;i++){ g.fillStyle=cols[i%cols.length]; g.beginPath(); const x=Math.random()*w,y=Math.random()*h; for(let k=0;k<7;k++){ const a=k/7*6.28, r=rmin+Math.random()*(rmax-rmin); g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*0.7); } g.fill(); } }; }
const SKIN={};
function buildSkins(){
  SKIN.khaki=cloth('#6a6448',blotch(['rgba(60,50,30,0.35)','rgba(120,110,80,0.25)'],14,6,16));
  SKIN.camo=cloth('#555c3a',blotch(['#3a3f26','#6e6c48','#2a2a1e','#4a5a32'],40,6,14));
  SKIN.leather=cloth('#2b2724',(g,w,h)=>{ for(let i=0;i<40;i++){ g.strokeStyle='rgba(255,255,255,0.06)'; g.beginPath(); const x=Math.random()*w,y=Math.random()*h; g.moveTo(x,y); g.lineTo(x+Math.random()*20,y+Math.random()*6); g.stroke(); } });
  SKIN.jeans=cloth('#2f3442');
  SKIN.order=cloth('#d4d0c2',(g,w,h)=>{ g.strokeStyle='rgba(80,70,60,0.3)'; for(let i=0;i<w;i+=32){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,h); g.stroke(); } blotch(['rgba(120,110,90,0.25)'],10,4,12)(g,w,h); });
  SKIN.free=cloth('#3f5a3a',blotch(['#2e4429','#55703f','rgba(200,180,60,0.25)'],24,5,12));
  SKIN.zomb=cloth('#4a4d3c',blotch(['rgba(90,20,10,0.5)','rgba(30,30,20,0.5)','#5e5a44'],22,4,12));
  SKIN.skin=mkTex(64,64,(g,w,h)=>{ g.fillStyle='#b8987a'; g.fillRect(0,0,w,h); for(let i=0;i<300;i++){ g.fillStyle='rgba(120,70,50,0.08)'; g.fillRect(Math.random()*w,Math.random()*h,2,2); } });
  SKIN.pale=mkTex(64,64,(g,w,h)=>{ g.fillStyle='#8f8a78'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(70,40,60,0.35)'; for(let i=0;i<14;i++){ g.beginPath(); let x=Math.random()*w,y=Math.random()*h; g.moveTo(x,y); for(let k=0;k<4;k++){ x+=(Math.random()-0.5)*14; y+=Math.random()*10; g.lineTo(x,y);} g.stroke(); } });
  SKIN.dog=mkTex(128,64,(g,w,h)=>{ g.fillStyle='#8a6e5c'; g.fillRect(0,0,w,h); blotch(['#4a3a30','#a07a68','#5a4436','#b08878'],26,4,14)(g,w,h); for(let i=0;i<600;i++){ g.fillStyle='rgba(30,20,10,0.15)'; g.fillRect(Math.random()*w,Math.random()*h,1,3); } });
  SKIN.boar=mkTex(128,64,(g,w,h)=>{ g.fillStyle='#4a3a2c'; g.fillRect(0,0,w,h); for(let i=0;i<1600;i++){ g.strokeStyle=Math.random()<0.5?'rgba(20,12,6,0.5)':'rgba(110,90,70,0.35)'; g.beginPath(); const x=Math.random()*w,y=Math.random()*h; g.moveTo(x,y); g.lineTo(x+1,y+3+Math.random()*3); g.stroke(); } });
  SKIN.flesh=mkTex(128,128,(g,w,h)=>{ g.fillStyle='#6a2a46'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(255,120,190,0.6)'; g.lineWidth=2; for(let i=0;i<20;i++){ g.beginPath(); let x=Math.random()*w,y=Math.random()*h; g.moveTo(x,y); for(let k=0;k<6;k++){ x+=(Math.random()-0.5)*24; y+=(Math.random()-0.5)*24; g.lineTo(x,y);} g.stroke(); } });
  SKIN.wood=mkTex(64,64,(g,w,h)=>{ g.fillStyle='#6b3f22'; g.fillRect(0,0,w,h); for(let i=0;i<40;i++){ g.strokeStyle=Math.random()<0.5?'rgba(40,20,8,0.4)':'rgba(150,90,50,0.25)'; g.beginPath(); const y=Math.random()*h; g.moveTo(0,y); g.bezierCurveTo(w*0.3,y+4,w*0.6,y-4,w,y+2); g.stroke(); } });
}
const OUTFIT={
  bandit:{body:'leather',legs:'jeans',head:'balaclava',pack:false,vest:false},
  hromoy:{body:'leather',legs:'jeans',head:'hood',pack:false,vest:true,hoodCol:'#5a1d1d'},
  army:{body:'camo',legs:'camo',head:'helmet',pack:true,vest:true},
  zombie:{body:'zomb',legs:'zomb',head:'rag',pack:false,vest:false},
  order:{body:'order',legs:'order',head:'visor',pack:false,vest:true},
  osniper:{body:'order',legs:'order',head:'visor',pack:false,vest:false},
  hawk:{body:'order',legs:'order',head:'visor',pack:false,vest:true,hoodCol:'#8a3020'},
  loner:{body:'khaki',legs:'khaki',head:'hood',pack:true,vest:false},
  free:{body:'free',legs:'free',head:'mask',pack:true,vest:true},
  lis:{body:'khaki',legs:'khaki',head:'hood',pack:true,vest:false,hoodCol:'#8a6a20'},
  corpse:{body:'khaki',legs:'khaki',head:'mask',pack:true,vest:false},
  jumper:{body:'pale',legs:'pale',head:'bare',pack:false,vest:false,skinOnly:true},
  shade:{ghost:true},
};

// ---------- сборка и склейка ----------
const _m4=new THREE.Matrix4(), _q=new THREE.Quaternion(), _e=new THREE.Euler(), _p=new THREE.Vector3(), _s=new THREE.Vector3();
class Parts{ constructor(){ this.list=[]; }
  add(geo,m,x,y,z,rx,ry,rz,sx,sy,sz){ const g=geo.clone(); _e.set(rx||0,ry||0,rz||0); _q.setFromEuler(_e); _p.set(x||0,y||0,z||0); _s.set(sx||1,sy==null?(sx||1):sy,sz==null?(sx||1):sz); _m4.compose(_p,_q,_s); g.applyMatrix4(_m4); this.list.push({g,m}); return this; }
  build(shadow){ const byM=new Map(); for(const it of this.list){ if(!byM.has(it.m)) byM.set(it.m,[]); byM.get(it.m).push(it.g); }
    const out=new THREE.Group();
    for(const [m,gs] of byM){ let total=0; const ng=gs.map(g=>{ const n=g.index?g.toNonIndexed():g; if(!n.attributes.uv) n.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n.attributes.position.count*2),2)); total+=n.attributes.position.count; return n; });
      const pos=new Float32Array(total*3), nor=new Float32Array(total*3), uv=new Float32Array(total*2); let o=0;
      for(const g of ng){ pos.set(g.attributes.position.array,o*3); nor.set(g.attributes.normal.array,o*3); uv.set(g.attributes.uv.array,o*2); o+=g.attributes.position.count; g.dispose(); }
      const bg=new THREE.BufferGeometry(); bg.setAttribute('position',new THREE.BufferAttribute(pos,3)); bg.setAttribute('normal',new THREE.BufferAttribute(nor,3)); bg.setAttribute('uv',new THREE.BufferAttribute(uv,2)); bg.computeBoundingSphere();
      const ms=new THREE.Mesh(bg,m); ms.castShadow=!!shadow&&R3.shadows; out.add(ms); }
    return out; } }
const G3={};
function cap(r,l,s){ const k='c'+r+'_'+l+'_'+(s||8); if(!G3[k]) G3[k]=new THREE.CapsuleGeometry(r,l,4,s||8); return G3[k]; }
function sph(r,w,h,ps,pl,ts,tl){ const k='s'+[r,w,h,ps,pl,ts,tl].join('_'); if(!G3[k]) G3[k]=new THREE.SphereGeometry(r,w||12,h||10,ps||0,pl==null?Math.PI*2:pl,ts||0,tl==null?Math.PI:tl); return G3[k]; }
function cyl(rt,rb,h,s){ const k='y'+[rt,rb,h,s].join('_'); if(!G3[k]) G3[k]=new THREE.CylinderGeometry(rt,rb,h,s||10); return G3[k]; }
function lathe(pts,seg){ return new THREE.LatheGeometry(pts.map(p=>V2(p[0],p[1])),seg||14); }
function ext(pts,depth,bev,holes){ const sh=new THREE.Shape(pts.map(p=>V2(p[0],p[1]))); if(holes) for(const h of holes) sh.holes.push(new THREE.Path(h.map(p=>V2(p[0],p[1]))));
  const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:bev!==0,bevelThickness:bev||0.004,bevelSize:bev||0.004,bevelSegments:2,curveSegments:6}); g.translate(0,0,-depth/2); return g; }

// ---------- оружие (ствол вдоль +X) ----------
const GUNCACHE={};
function gunMats(){ return {met:smat('gunmetal',{color:0x2e3032,metalness:0.55,roughness:0.42}),dark:smat('polymer',{color:0x1b1b1b,roughness:0.7}),wood:smat('gunwood',{map:SKIN.wood,roughness:0.55}),plum:smat('plum',{color:0x6a3218,roughness:0.6}),glass:smat('lens',{color:0x0a1420,metalness:0.6,roughness:0.08})}; }
function mkGun(id){
  if(GUNCACHE[id]) return GUNCACHE[id].clone();
  const M=gunMats(), P=new Parts(); const w=ITEMS[id]; let muzzle=0.6;
  const barrel=(x0,x1,r,y)=>P.add(cyl(r,r,x1-x0,10),M.met,(x0+x1)/2,y,0,0,0,Math.PI/2);
  if(id==='pm'){
    P.add(ext([[0,0.03],[0.165,0.03],[0.165,0.06],[0.005,0.062],[-0.005,0.05]],0.028,0.003),M.met,0,0,0);
    P.add(ext([[0.01,0.03],[0.13,0.03],[0.12,0.015],[0.02,0.012]],0.026,0.002),M.met,0,0,0);
    P.add(ext([[0.0,0.03],[0.045,0.03],[0.03,-0.075],[-0.025,-0.07]],0.03,0.004),M.dark,0,0,0);
    P.add(new THREE.TorusGeometry(0.018,0.003,5,10,Math.PI),M.met,0.065,0.012,0,0,0,Math.PI);
    muzzle=0.17;
  } else if(id==='toz'){
    for(const z of [-0.013,0.013]) P.add(cyl(0.012,0.012,0.45,10),M.met,0.275,0.04,z,0,0,Math.PI/2);
    P.add(ext([[0.0,0.02],[0.09,0.02],[0.09,0.065],[0.0,0.065]],0.05,0.006),M.met,0,0,0);
    P.add(ext([[0.0,0.06],[-0.06,0.055],[-0.14,0.0],[-0.12,-0.06],[-0.05,-0.03],[0.0,0.015]],0.04,0.008),M.wood,0,0,0);
    P.add(ext([[0.1,0.015],[0.32,0.022],[0.32,0.05],[0.1,0.05]],0.045,0.008),M.wood,0,0,0);
    muzzle=0.5;
  } else if(id==='ak'||id==='aksu'){
    const L=id==='ak'?0.92:0.56;
    P.add(ext([[-0.04,0.0],[0.3,0.0],[0.3,0.065],[0.02,0.07],[-0.04,0.06]],0.046,0.004),M.met,0,0,0);
    P.add(new THREE.CylinderGeometry(0.024,0.024,0.3,10,1,false,0,Math.PI),M.met,0.15,0.066,0,0,0,Math.PI/2);
    P.add(ext([[0.02,0.0],[0.065,0.0],[0.045,-0.1],[0.005,-0.095]],0.034,0.005),id==='ak'?M.wood:M.plum,0,0,0);
    const mag=[]; for(let i=0;i<=8;i++){ const a=i/8; mag.push([0.1+a*0.07+Math.sin(a*1.2)*0.02,-a*0.2]); } const mag2=[]; for(let i=8;i>=0;i--){ const a=i/8; mag2.push([0.165+a*0.11+Math.sin(a*1.2)*0.02,-a*0.19]); }
    P.add(ext([...mag,...mag2],0.03,0.004),id==='ak'?M.plum:M.met,0,0,0);
    P.add(ext([[0.3,0.005],[0.52,0.012],[0.52,0.05],[0.3,0.055]],0.05,0.008),M.wood,0,0,0);
    P.add(cyl(0.012,0.012,0.22,8),M.met,0.42,0.08,0,0,0,Math.PI/2);
    barrel(0.3,L,0.011,0.035); P.add(cyl(0.017,0.017,0.06,10),M.met,L-0.02,0.035,0,0,0,Math.PI/2);
    P.add(ext([[0,0],[0.012,0],[0.012,0.05],[0,0.05]],0.008,0.001),M.met,L-0.1,0.04,0);
    if(id==='ak') P.add(ext([[-0.04,0.055],[-0.43,0.035],[-0.43,-0.075],[-0.38,-0.075],[-0.07,0.0]],0.04,0.008),M.wood,0,0,0);
    else { P.add(cyl(0.006,0.006,0.38,6),M.met,-0.22,0.045,0.015,0,0,Math.PI/2); P.add(cyl(0.006,0.006,0.38,6),M.met,-0.22,0.0,-0.015,0,0,Math.PI/2.1); P.add(ext([[0,0],[0.02,0],[0.02,0.07],[0,0.07]],0.04,0.004),M.met,-0.42,-0.015,0); }
    muzzle=L+0.02;
  } else if(id==='vss'){
    P.add(ext([[-0.04,0.0],[0.25,0.0],[0.25,0.06],[-0.04,0.06]],0.044,0.004),M.met,0,0,0);
    P.add(cyl(0.024,0.024,0.42,12),M.met,0.42,0.035,0,0,0,Math.PI/2);
    P.add(ext([[0.08,0.0],[0.16,0.0],[0.16,-0.13],[0.09,-0.12]],0.03,0.004),M.met,0,0,0);
    P.add(ext([[-0.04,0.06],[-0.4,0.03],[-0.4,-0.08],[-0.06,-0.08],[0.0,0.0]],0.036,0.008,[[[-0.08,0.02],[-0.3,0.005],[-0.3,-0.05],[-0.1,-0.05]]]),M.wood,0,0,0);
    P.add(cyl(0.017,0.017,0.16,10),M.dark,0.12,0.1,0,0,0,Math.PI/2); muzzle=0.64;
  } else if(id==='svd'){
    P.add(ext([[-0.04,0.0],[0.3,0.0],[0.3,0.06],[-0.04,0.06]],0.044,0.004),M.met,0,0,0);
    P.add(ext([[0.3,0.005],[0.6,0.015],[0.6,0.05],[0.3,0.055]],0.05,0.008),M.wood,0,0,0);
    barrel(0.3,1.05,0.011,0.035); P.add(cyl(0.015,0.015,0.07,10),M.met,1.04,0.035,0,0,0,Math.PI/2);
    P.add(ext([[0.08,0.0],[0.14,0.0],[0.14,-0.1],[0.09,-0.1]],0.028,0.003),M.met,0,0,0);
    P.add(ext([[-0.04,0.06],[-0.44,0.06],[-0.44,-0.09],[-0.06,-0.06],[0.02,0.0]],0.036,0.008,[[[-0.1,0.04],[-0.36,0.04],[-0.33,-0.04],[-0.12,-0.02]]]),M.wood,0,0,0);
    P.add(cyl(0.02,0.02,0.28,12),M.dark,0.1,0.11,0,0,0,Math.PI/2); P.add(cyl(0.026,0.022,0.05,12),M.dark,0.25,0.11,0,0,0,Math.PI/2); P.add(cyl(0.017,0.017,0.006,12),M.glass,0.27,0.11,0,0,0,Math.PI/2);
    P.add(ext([[0,0],[0.02,0],[0.02,0.04],[0,0.04]],0.015,0.002),M.met,0.04,0.06,0); P.add(ext([[0,0],[0.02,0],[0.02,0.04],[0,0.04]],0.015,0.002),M.met,0.17,0.06,0); muzzle=1.08;
  } else if(id==='pkm'){
    P.add(ext([[-0.05,-0.01],[0.35,-0.01],[0.35,0.08],[-0.05,0.08]],0.06,0.006),M.met,0,0,0);
    barrel(0.35,1.0,0.014,0.04); P.add(cyl(0.02,0.022,0.12,10),M.met,0.98,0.04,0,0,0,Math.PI/2); P.add(cyl(0.01,0.01,0.4,8),M.met,0.55,0.08,0,0,0,Math.PI/2);
    P.add(ext([[0.08,-0.01],[0.25,-0.01],[0.25,-0.14],[0.08,-0.14]],0.1,0.01),M.dark,0,0,0.02);
    P.add(ext([[-0.05,0.07],[-0.45,0.05],[-0.45,-0.07],[-0.05,0.0]],0.04,0.008,[[[-0.12,0.04],[-0.38,0.03],[-0.38,-0.03],[-0.12,0.0]]]),M.wood,0,0,0);
    P.add(ext([[0.0,0.0],[0.045,0.0],[0.03,-0.1],[-0.01,-0.095]],0.034,0.005),M.wood,0,0,0);
    P.add(ext([[0,0],[0.03,0],[0.03,0.05],[0,0.05]],0.05,0.004),M.met,0.3,0.08,0); muzzle=1.05;
  }
  const g=P.build(true); g.userData.muzzle=muzzle; GUNCACHE[id]=g; return g.clone();
}

// ---------- человек (лицом вдоль +X) ----------
const HCACHE={};
function outfitMats(o,T){ const k=o.body+'_'+o.legs; const ghost=o.ghost;
  return { body:smat('b_'+o.body,{map:SKIN[o.body]||null}), legs:smat('l_'+o.legs,{map:SKIN[o.legs]||null}), boot:smat('boot',{color:0x1e1a16,roughness:0.6}), glove:smat('glove',{color:0x242420,roughness:0.75}),
    vest:smat('vest_'+o.body,{color:o.body==='order'?0x8a8578:o.body==='camo'?0x3e4430:0x2f3a2a,roughness:0.8}), pouch:smat('pouch',{color:0x3a3a2a,roughness:0.85}), pack:smat('pack',{color:0x4a3c28,roughness:0.9}), roll:smat('roll',{color:0x3a4a32,roughness:0.9}),
    skin:smat('skin',{map:SKIN.skin,roughness:0.7}), hood:smat('hood_'+(o.hoodCol||o.body),o.hoodCol?{color:o.hoodCol,roughness:0.9}:{map:SKIN[o.body]||null}), rubber:smat('rubber',{color:0x262a22,roughness:0.5}),
    lens:smat('lensb',{color:0x081010,metalness:0.7,roughness:0.1}), helm:smat('helm',{color:0x3d4628,roughness:0.6}), visor:new THREE.MeshStandardMaterial({color:0x5ab8ff,emissive:0x2a88dd,emissiveIntensity:1.2,roughness:0.2}),
    ohelm:smat('ohelm',{color:0xcfcabb,roughness:0.45}), hair:smat('hair',{color:0x1a1612,roughness:0.95}), pale:smat('paleS',{map:SKIN.pale,roughness:0.7}) }; }
function legChain(P_th,P_sh,M,side){ // бедро и голень с ботинком
  P_th.add(cap(0.072,0.3,8),M.legs,0,-0.2,0); P_th.add(sph(0.06,8,6),M.legs,0,-0.4,0,0,0,0,1,0.9,1);
  P_sh.add(cap(0.058,0.3,8),M.legs,0,-0.19,0); P_sh.add(cap(0.06,0.12,8),M.boot,0.05,-0.39,0,0,0,Math.PI/2,1,1,1.05); P_sh.add(cyl(0.064,0.064,0.1,10),M.boot,0,-0.33,0);
}
function armChain(P_up,P_lo,M,bare){ P_up.add(cap(0.058,0.2,8),bare?M.pale:M.body,0,-0.14,0); P_up.add(sph(0.065,8,6),bare?M.pale:M.body,0,0,0);
  P_lo.add(cap(0.05,0.2,8),bare?M.pale:M.body,0,-0.13,0); P_lo.add(sph(0.045,8,6),bare?M.pale:M.glove,0,-0.29,0,0,0,0,1,1.3,0.8); }
function mkHuman2(type,wpn){
  const T=ET[type]||{}; const o=OUTFIT[type]||OUTFIT.loner; const M=outfitMats(o,T);
  const root=new THREE.Group(); const rig={g:root};
  const Pb=new Parts();
  // таз и торс
  Pb.add(sph(0.16,12,10),M.legs,0,0.95,0,0,0,0,0.78,0.62,1.08);
  Pb.add(lathe([[0.0,0],[0.14,0.0],[0.155,0.08],[0.17,0.25],[0.195,0.42],[0.19,0.52],[0.15,0.6],[0.06,0.66],[0,0.67]],16),M.body,0,0.98,0,0,0,0,0.72,1,1.12);
  Pb.add(cyl(0.165,0.175,0.07,16),M.boot,0,1.0,0,0,0,0,0.75,1,1.1);
  Pb.add(cyl(0.05,0.055,0.1,10),o.ghost?M.body:(o.skinOnly?M.pale:M.skin),0,1.66,0);
  if(o.vest){ Pb.add(lathe([[0.0,0],[0.165,0.0],[0.2,0.15],[0.205,0.3],[0.17,0.38],[0,0.4]],14),M.vest,0.01,1.16,0,0,0,0,0.78,1,1.16);
    for(const z of [-0.11,0,0.11]) Pb.add(cap(0.035,0.05,6),M.pouch,0.15,1.22,z,0,0,0,0.8,1,1.2);
    Pb.add(cap(0.03,0.08,6),M.pouch,0.13,1.38,0.1,0,0,0,0.8,1,1); }
  if(o.pack){ Pb.add(cap(0.13,0.22,10),M.pack,-0.25,1.3,0,0,0,0,0.75,1,1.35); Pb.add(cyl(0.07,0.07,0.42,12),M.roll,-0.25,1.56,0,Math.PI/2,0,0); Pb.add(cap(0.05,0.12,6),M.pack,-0.33,1.22,0.16,0,0,0,1,1,0.8); Pb.add(cap(0.05,0.12,6),M.pack,-0.33,1.22,-0.16,0,0,0,1,1,0.8); }
  // голова
  const hy=1.78;
  if(o.head==='hood'){ Pb.add(sph(0.108,14,12),M.skin,0.0,hy,0,0,0,0,1,1.1,0.92); Pb.add(sph(0.135,16,12,-Math.PI*0.62,Math.PI*1.24,0,Math.PI*0.72),M.hood,-0.012,hy+0.012,0,0,0,0,1,1.08,1.06);
    Pb.add(sph(0.03,6,4),M.skin,0.1,hy-0.02,0,0,0,0,0.8,1,1.2); Pb.add(cap(0.05,0.1,6),M.hood,-0.04,hy-0.12,0,0,0,Math.PI/2,1,1,1.6); }
  else if(o.head==='balaclava'){ Pb.add(sph(0.11,14,12),M.boot,0,hy,0,0,0,0,1,1.12,0.92); Pb.add(cap(0.012,0.06,4),M.skin,0.098,hy+0.02,0,Math.PI/2,0,0); }
  else if(o.head==='mask'){ Pb.add(sph(0.115,14,12),M.rubber,0,hy,0,0,0,0,1,1.1,0.95); Pb.add(sph(0.08,12,10),M.rubber,0.06,hy-0.03,0,0,0,0,0.9,1.0,1.05);
    for(const z of [-0.042,0.042]){ Pb.add(cyl(0.028,0.028,0.02,12),M.lens,0.105,hy+0.015,z,0,0,Math.PI/2); }
    Pb.add(cyl(0.035,0.035,0.06,12),M.boot,0.14,hy-0.07,0.0,0,0,Math.PI/2.3); Pb.add(sph(0.14,14,10,0,Math.PI*2,0,Math.PI*0.5),M.hood,-0.02,hy+0.01,0,0,0,0,1,1.05,1.05); }
  else if(o.head==='helmet'){ Pb.add(sph(0.108,14,12),M.skin,0,hy,0,0,0,0,1,1.1,0.92); Pb.add(sph(0.13,16,10,0,Math.PI*2,0,Math.PI*0.52),M.helm,0,hy+0.01,0); Pb.add(new THREE.TorusGeometry(0.128,0.01,6,20),M.helm,0,hy+0.012,0,Math.PI/2,0,0);
    Pb.add(cap(0.015,0.08,4),M.boot,0.1,hy-0.0,0,Math.PI/2,0,0); }
  else if(o.head==='visor'){ Pb.add(sph(0.128,16,12),M.ohelm,0,hy,0,0,0,0,1.02,1.08,0.98); Pb.add(new THREE.CylinderGeometry(0.13,0.13,0.05,16,1,true,-Math.PI*0.45,Math.PI*0.9),M.visor,0.002,hy+0.005,0,0,Math.PI/2,0);
    Pb.add(cyl(0.03,0.03,0.07,10),M.boot,0.1,hy-0.09,0,0,0,Math.PI/2); }
  else if(o.head==='rag'){ Pb.add(sph(0.105,14,12),M.pale,0,hy,0,0,0,0,1,1.1,0.92); Pb.add(sph(0.11,12,8,0,Math.PI*2,0,Math.PI*0.45),M.hair,-0.01,hy+0.01,0,0,0,0.3); }
  else if(o.head==='bare'){ Pb.add(sph(0.1,12,10),M.pale,0.03,hy-0.04,0,0,0,0,1.2,1,0.9); Pb.add(cap(0.02,0.04,4),M.boot,0.12,hy-0.05,0.03,0,0,Math.PI/2); Pb.add(cap(0.02,0.04,4),M.boot,0.12,hy-0.05,-0.03,0,0,Math.PI/2); }
  if(o.ghost){ Pb.list.length=0; const gm=M.body; Pb.add(lathe([[0,0],[0.16,0.05],[0.2,0.4],[0.17,0.6],[0.06,0.68],[0,0.7]],12),gm,0,0.98,0,0,0,0,0.7,1,1.05); Pb.add(sph(0.12,12,10),gm,0.02,1.78,0,0,0,0,1,1.3,0.9); }
  const body=Pb.build(true); root.add(body); rig.body=body;
  // ноги
  rig.hips=[]; rig.knees=[];
  for(const z of [0.1,-0.1]){ const hip=new THREE.Group(); hip.position.set(0,0.92,z); root.add(hip); const Pt=new Parts(), Ps=new Parts(); legChain(Pt,Ps,M); const th=Pt.build(true); hip.add(th);
    const knee=new THREE.Group(); knee.position.y=-0.42; hip.add(knee); knee.add(Ps.build(true)); rig.hips.push(hip); rig.knees.push(knee); }
  // руки
  rig.sh=[]; rig.el=[];
  const bare=!!o.skinOnly;
  for(const [z,side] of [[0.215,1],[-0.215,-1]]){ const sh=new THREE.Group(); sh.position.set(0.0,1.52,z); root.add(sh); const Pu=new Parts(), Pl=new Parts(); armChain(Pu,Pl,M,bare); sh.add(Pu.build(true));
    const el=new THREE.Group(); el.position.y=-0.27; sh.add(el); el.add(Pl.build(true));
    if(bare){ for(let k=-1;k<=1;k++) el.add(mesh(new THREE.ConeGeometry(0.012,0.1,5),smat('claw',{color:0xd8d0b8}),0.02,-0.38,k*0.02,false)); }
    rig.sh.push(sh); rig.el.push(el); }
  // поза с оружием
  if(wpn||!bare){ rig.sh[0].rotation.set(0.25,0,0.55); rig.el[0].rotation.z=1.15; rig.sh[1].rotation.set(-0.5,0,0.95); rig.el[1].rotation.z=0.55; }
  if(bare){ rig.sh.forEach((s,i)=>s.rotation.set(i?-0.2:0.2,0,1.1)); rig.el.forEach(e=>e.rotation.z=0.3); }
  rig.gunHold=new THREE.Group(); rig.gunHold.position.set(0.34,1.29,0.02); root.add(rig.gunHold);
  if(wpn) setGun2(rig,wpn);
  if(o.ghost){ rig.ghost=true; }
  return rig;
}
function setGun2(rig,wpn){ if(rig.wpnId===wpn) return; rig.wpnId=wpn; while(rig.gunHold.children.length) rig.gunHold.remove(rig.gunHold.children[0]); if(!wpn) return;
  const g=mkGun(wpn); rig.gunHold.add(g); const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xffd080,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); fl.scale.set(0.5,0.5,1); fl.position.set(g.userData.muzzle||0.6,0.035,0); fl.visible=false; rig.gunHold.add(fl); rig.flash=fl;
  if(wpn==='pm'){ rig.sh[1].rotation.set(-0.35,0,0.95); rig.el[1].rotation.z=0.75; rig.gunHold.position.set(0.48,1.33,-0.03); } }

// ---------- мутанты ----------
function mkDog2(T){
  const M=smat('dogskin',{map:SKIN.dog,roughness:0.8}), D=smat('dogdark',{color:0x3a2a22,roughness:0.8}), tooth=smat('tooth',{color:0xd8d0b0,roughness:0.5});
  const root=new THREE.Group(); const P=new Parts();
  P.add(lathe([[0,0],[0.1,0.05],[0.16,0.22],[0.19,0.45],[0.17,0.68],[0.12,0.85],[0,0.9]],14),M,-0.42,0.52,0,0,0,-Math.PI/2,1,1,0.82);
  P.add(cap(0.08,0.14,8),M,0.42,0.62,0,0,0,-0.9);
  const hx=0.55, hy=0.72; P.add(sph(0.11,12,10),M,hx,hy,0,0,0,0,1.25,0.92,0.9); P.add(cap(0.055,0.12,8),M,hx+0.16,hy-0.03,0,0,0,Math.PI/2); P.add(sph(0.025,6,4),D,hx+0.27,hy-0.02,0);
  P.add(cap(0.04,0.1,6),M,hx+0.14,hy-0.08,0,0,0,Math.PI/2+0.25,1,1,0.9);
  for(const z of [-0.02,0.02]) P.add(new THREE.ConeGeometry(0.008,0.03,4),tooth,hx+0.2,hy-0.07,z,Math.PI,0,0);
  for(const z of [-0.06,0.06]) P.add(new THREE.ConeGeometry(0.035,0.1,5),M,hx-0.03,hy+0.1,z,z*3,0,0.3);
  for(const z of [-0.055,0.055]) P.add(sph(0.022,6,4),D,hx+0.09,hy+0.03,z,0,0,0,1,0.5,1);
  const body=P.build(true); root.add(body);
  const legs=[], knees=[];
  for(const [x,z] of [[0.3,0.1],[0.3,-0.1],[-0.32,0.1],[-0.32,-0.1]]){ const hip=new THREE.Group(); hip.position.set(x,0.52,z); root.add(hip); const Pt=new Parts(); Pt.add(cap(0.05,0.16,6),M,0,-0.1,0); hip.add(Pt.build(true));
    const kn=new THREE.Group(); kn.position.y=-0.22; hip.add(kn); const Ps=new Parts(); Ps.add(cap(0.032,0.18,6),M,0,-0.12,0); Ps.add(sph(0.04,6,4),D,0.02,-0.25,0,0,0,0,1.3,0.6,1); kn.add(Ps.build(true)); legs.push(hip); knees.push(kn); }
  const tail=new THREE.Group(); tail.position.set(-0.47,0.62,0); root.add(tail); const Pq=new Parts(); Pq.add(cyl(0.012,0.03,0.32,6),M,-0.15,0.05,0,0,0,1.2); tail.add(Pq.build(true));
  return {g:root,legs,knees,tail,quad:true};
}
function mkBoar2(T){
  const s=T.boss?1.35:1; const M=smat('boarskin',{map:SKIN.boar,roughness:0.95}), D=smat('boardark',{color:0x2a1f17,roughness:0.9}), tusk=smat('tusk',{color:0xe8e0c8,roughness:0.4}), nose=smat('boarnose',{color:0x6a4a44,roughness:0.6});
  const root=new THREE.Group(); const P=new Parts();
  P.add(lathe([[0,0],[0.2,0.06],[0.32,0.3],[0.37,0.6],[0.34,0.9],[0.26,1.12],[0,1.2]],16),M,-0.6,0.68,0,0,0,-Math.PI/2,1,1,0.85);
  P.add(sph(0.3,12,10),M,0.25,0.95,0,0,0,0,1.2,0.8,0.9);
  P.add(lathe([[0,0],[0.2,0.0],[0.19,0.15],[0.14,0.32],[0.1,0.42],[0,0.43]],14),M,0.5,0.72,0,0,0,-Math.PI/2-0.25,1,1,0.95);
  P.add(cyl(0.085,0.085,0.04,12),nose,0.93,0.6,0,0,0,Math.PI/2-0.25);
  for(const z of [-0.09,0.09]) P.add(new THREE.TorusGeometry(0.08,0.016,6,10,Math.PI*0.8),tusk,0.82,0.6,z,Math.PI/2*0+0,0,Math.PI*0.7);
  for(const z of [-0.12,0.12]) P.add(new THREE.ConeGeometry(0.05,0.14,5),M,0.48,0.98,z,z*2.5,0,0.4);
  for(let i=0;i<8;i++) P.add(new THREE.ConeGeometry(0.03,0.12,4),D,0.2-i*0.1,1.18-Math.abs(i-2)*0.02,0,0,0,0.3);
  const body=P.build(true); body.scale.set(s,s,s); root.add(body);
  const legs=[], knees=[];
  for(const [x,z] of [[0.35,0.18],[0.35,-0.18],[-0.4,0.18],[-0.4,-0.18]]){ const hip=new THREE.Group(); hip.position.set(x*s,0.62*s,z*s); root.add(hip); const Pt=new Parts(); Pt.add(cap(0.08,0.18,8),M,0,-0.12,0); const th=Pt.build(true); th.scale.set(s,s,s); hip.add(th);
    const kn=new THREE.Group(); kn.position.y=-0.27*s; hip.add(kn); const Ps=new Parts(); Ps.add(cap(0.05,0.16,6),M,0,-0.1,0); Ps.add(cyl(0.05,0.055,0.06,8),D,0,-0.24,0); const sh=Ps.build(true); sh.scale.set(s,s,s); kn.add(sh); legs.push(hip); knees.push(kn); }
  return {g:root,legs,knees,quad:true};
}
function mkGhost(T){ const rig=mkHuman2('shade'); const m=new THREE.MeshStandardMaterial({color:0xb8ccd8,emissive:0x304050,transparent:true,opacity:0.12,roughness:0.2,depthWrite:false});
  rig.g.traverse(o=>{ if(o.isMesh){ o.material=m; o.castShadow=false; } });
  const em=new THREE.MeshBasicMaterial({color:0xff2020,transparent:true}); const e1=mesh(sph(0.018,6,4),em,0.11,1.8,0.04,false), e2=mesh(sph(0.018,6,4),em,0.11,1.8,-0.04,false); rig.g.add(e1); rig.g.add(e2);
  rig.sh.forEach((s,i)=>s.rotation.set(i?-0.3:0.3,0,1.3)); rig.el.forEach(e=>e.rotation.z=0.2);
  rig.g.scale.set(1,1.12,1); if(T.boss) rig.g.scale.set(1.3,1.45,1.3); rig.m=m; rig.eyes=[e1,e2]; return rig; }
function mkJumper2(){ const rig=mkHuman2('jumper'); rig.g.scale.set(0.9,0.9,0.9); rig.crouch=true; return rig; }
function mkGuardian2(){
  const root=new THREE.Group(); const geo=new THREE.IcosahedronGeometry(1.5,4); const pa=geo.attributes.position; const v=new THREE.Vector3();
  for(let i=0;i<pa.count;i++){ v.fromBufferAttribute(pa,i); const n=1+0.12*Math.sin(v.x*3.1)*Math.cos(v.y*2.7)+0.08*Math.sin(v.z*5.3+v.y*2); v.multiplyScalar(n); pa.setXYZ(i,v.x,v.y,v.z); } geo.computeVertexNormals();
  const flesh=new THREE.MeshStandardMaterial({map:SKIN.flesh,emissive:0x601040,emissiveMap:SKIN.flesh,emissiveIntensity:0.6,roughness:0.55});
  const core=new THREE.Mesh(geo,flesh); core.position.y=1.9; core.castShadow=R3.shadows; root.add(core);
  const eye=new THREE.Mesh(sph(0.32,16,12),new THREE.MeshStandardMaterial({color:0xfff0f8,emissive:0xff80c0,emissiveIntensity:0.8,roughness:0.1})); eye.position.set(1.35,2.1,0); root.add(eye);
  const pupil=new THREE.Mesh(sph(0.12,10,8),new THREE.MeshBasicMaterial({color:0x200010})); pupil.position.set(1.62,2.1,0); root.add(pupil);
  const tent=[]; const tm=new THREE.MeshStandardMaterial({map:SKIN.flesh,roughness:0.6,color:0x9a6080});
  for(let i=0;i<9;i++){ const t=new THREE.Group(); t.position.y=1.5; t.rotation.y=i/9*Math.PI*2; const pts=[]; for(let k=0;k<6;k++) pts.push(new THREE.Vector3(1.0+k*0.55,-0.25*k+Math.sin(k)*0.25,Math.sin(k*1.3)*0.3));
    const tg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.16,8,false); const pa2=tg.attributes.position; for(let j=0;j<pa2.count;j++){ v.fromBufferAttribute(pa2,j); const k=Math.max(0.25,1-(v.x-1)/3.2); const cy=-0.25*((v.x-1)/0.55); v.y=cy+(v.y-cy)*k; v.z=v.z*k; pa2.setXYZ(j,v.x,v.y,v.z); } tg.computeVertexNormals();
    const tm2=new THREE.Mesh(tg,tm); tm2.castShadow=R3.shadows; t.add(tm2); root.add(t); tent.push(t); }
  const pl=new THREE.PointLight(0xff50b0,2,10,1.5); pl.position.y=2; root.add(pl);
  return {g:root,core,tent}; }

// ---------- оружие в руках игрока ----------
function buildVM2(id){
  const vm=R3.vm; while(vm.children.length) vm.remove(vm.children[0]); R3.vmId=id; R3.vmG=null; if(!id) return;
  const g=new THREE.Group(); vm.add(g); R3.vmG=g;
  const gun=mkGun(id); gun.rotation.y=Math.PI/2; g.add(gun); const L=gun.userData.muzzle||0.6;
  const sleeve=smat('vm_sleeve',{map:SKIN.khaki}), glove=smat('vm_glove',{color:0x2a2a24,roughness:0.7});
  const hR=new THREE.Group(); hR.position.set(0,-0.045,-0.03); g.add(hR); hR.add(mesh(sph(0.04,10,8),glove,0,0,0,false)); hR.children[0].scale.set(1.1,1.4,1.2);
  const fa=mesh(cap(0.042,0.26,10),sleeve,0.03,-0.08,0.17,false); fa.rotation.set(1.25,0.1,0); hR.add(fa);
  for(let k=0;k<3;k++){ const f=mesh(cap(0.011,0.03,4),glove,-0.03,0.01-k*0.018,-0.01,false); f.rotation.z=Math.PI/2; hR.add(f); }
  if(L>0.3){ const hL=new THREE.Group(); hL.position.set(-0.005,0.0,-Math.min(0.42,L*0.48)); g.add(hL); hL.add(mesh(sph(0.042,10,8),glove,0,-0.02,0,false)); hL.children[0].scale.set(1.3,1.0,1.3);
    const fl=mesh(cap(0.042,0.3,10),sleeve,-0.09,-0.1,0.13,false); fl.rotation.set(1.1,-0.6,0); hL.add(fl); }
  else { const hL=new THREE.Group(); hL.position.set(-0.035,-0.05,0.0); g.add(hL); hL.add(mesh(sph(0.04,10,8),glove,0,0,0,false)); const fl=mesh(cap(0.042,0.26,10),sleeve,-0.06,-0.08,0.16,false); fl.rotation.set(1.2,-0.35,0); hL.add(fl); }
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xffd080,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); fl.scale.set(0.13,0.13,1); fl.position.set(0,0.035,-L-0.03); fl.visible=false; g.add(fl); R3.vmFlash=fl;
  g.traverse(o=>{ if(o.isMesh) o.castShadow=false; });
  R3.vmScale=L>0.9?0.62:L>0.5?0.7:0.85; g.scale.setScalar(R3.vmScale);
}
