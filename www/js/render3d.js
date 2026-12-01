'use strict';
// ===================== 3D-РЕНДЕР (Three.js) =====================
// Логика игры живёт на плоскости (x,y в пикселях карты). Здесь она превращается в 3D-мир: 1 тайл = 1.6 м.
const S3=1/20, EYE=1.65, WALLH=3.0;
const R3={on:false};
const CFG={quality:'high',sens:1,mode:'3d'};
try{ Object.assign(CFG,JSON.parse(localStorage.getItem('zona_cfg')||'{}')); }catch(e){}
if(!CFG.diff) CFG.diff='easy';
const DIFF={easy:{dmg:0.3,acc:1.8,react:0.7,pdmg:1.4,regen:100,mel:2,n:'Лёгкая'},normal:{dmg:0.55,acc:1.35,react:0.3,pdmg:1.15,regen:60,mel:3,n:'Нормальная'},hard:{dmg:1,acc:1,react:0,pdmg:1,regen:0,mel:99,n:'Сложная'}};
function DF(){ return DIFF[CFG.diff]||DIFF.easy; }
if(!CFG.v2){ CFG.v2=1; CFG.quality='medium'; try{ localStorage.setItem('zona_cfg',JSON.stringify(CFG)); }catch(e){} }
const QBASE={high:1.25,medium:1.0,low:0.75};
function saveCfg(){ try{ localStorage.setItem('zona_cfg',JSON.stringify(CFG)); }catch(e){} }

// ---------- процедурные текстуры ----------
function mkTex(w,h,draw,rx,ry){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.repeat.set(rx||1,ry||1); t.anisotropy=4; return t; }
function speckle(g,w,h,n,cols,smin,smax){ for(let i=0;i<n;i++){ g.fillStyle=cols[Math.floor(Math.random()*cols.length)]; const s=smin+Math.random()*(smax-smin); g.fillRect(Math.random()*w,Math.random()*h,s,s); } }
const TEX={};
function buildTextures(){
  TEX.concrete=mkTex(256,256,(g,w,h)=>{ g.fillStyle='#8a857b'; g.fillRect(0,0,w,h); speckle(g,w,h,2500,['rgba(0,0,0,0.08)','rgba(255,255,255,0.06)','rgba(60,50,40,0.1)'],1,3);
    g.fillStyle='rgba(0,0,0,0.25)'; g.fillRect(0,126,w,3); g.fillRect(126,0,2,h);
    const gr=g.createLinearGradient(0,h*0.6,0,h); gr.addColorStop(0,'rgba(40,35,25,0)'); gr.addColorStop(1,'rgba(40,35,25,0.45)'); g.fillStyle=gr; g.fillRect(0,0,w,h);
    for(let i=0;i<6;i++){ g.fillStyle='rgba(50,40,30,0.12)'; g.fillRect(Math.random()*w,0,3+Math.random()*8,h*Math.random()); }
    g.strokeStyle='rgba(0,0,0,0.35)'; for(let i=0;i<4;i++){ g.beginPath(); let x=Math.random()*w,y=Math.random()*h; g.moveTo(x,y); for(let k=0;k<5;k++){ x+=(Math.random()-0.5)*30; y+=Math.random()*20; g.lineTo(x,y);} g.stroke(); } });
  TEX.plaster=mkTex(256,256,(g,w,h)=>{ g.fillStyle='#9a8a72'; g.fillRect(0,0,w,h); speckle(g,w,h,2000,['rgba(0,0,0,0.07)','rgba(255,255,255,0.06)'],1,3);
    for(let y=0;y<h;y+=16) for(let x=(y/16%2)*16;x<w;x+=32){ if(Math.random()<0.25){ g.fillStyle='#7a4a34'; g.fillRect(x,y,30,14); g.fillStyle='rgba(0,0,0,0.2)'; g.fillRect(x,y+13,30,1); } }
    const gr=g.createLinearGradient(0,h*0.5,0,h); gr.addColorStop(0,'rgba(40,35,25,0)'); gr.addColorStop(1,'rgba(40,35,25,0.5)'); g.fillStyle=gr; g.fillRect(0,0,w,h); });
  TEX.lab=mkTex(128,128,(g,w,h)=>{ g.fillStyle='#5d656b'; g.fillRect(0,0,w,h); g.strokeStyle='rgba(0,0,0,0.3)'; for(let i=0;i<=w;i+=32){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,h); g.moveTo(0,i); g.lineTo(w,i); g.stroke(); }
    speckle(g,w,h,600,['rgba(0,0,0,0.1)','rgba(255,255,255,0.05)','rgba(60,90,40,0.12)'],1,3); g.fillStyle='rgba(30,40,20,0.35)'; g.fillRect(0,h-20,w,20); });
  TEX.wood=mkTex(64,64,(g,w,h)=>{ g.fillStyle='#7a5c36'; g.fillRect(0,0,w,h); for(let y=0;y<h;y+=8){ g.fillStyle=y%16?'#6d5130':'#87673d'; g.fillRect(0,y,w,7); g.fillStyle='rgba(0,0,0,0.3)'; g.fillRect(0,y+7,w,1); }
    g.strokeStyle='#3b2c18'; g.lineWidth=4; g.strokeRect(2,2,w-4,h-4); g.beginPath(); g.moveTo(2,2); g.lineTo(w-2,h-2); g.stroke(); });
  TEX.metal=mkTex(128,128,(g,w,h)=>{ g.fillStyle='#6b5a4a'; g.fillRect(0,0,w,h); speckle(g,w,h,900,['#7a3a1a','#5a4a3a','#8a5a2a','rgba(0,0,0,0.2)'],1,5); });
  TEX.bark=mkTex(64,128,(g,w,h)=>{ g.fillStyle='#3d3022'; g.fillRect(0,0,w,h); for(let i=0;i<30;i++){ g.fillStyle=Math.random()<0.5?'#2a2016':'#4d3d2a'; g.fillRect(Math.random()*w,0,2+Math.random()*3,h); } });
  TEX.chain=mkTex(64,64,(g,w,h)=>{ g.clearRect(0,0,w,h); g.strokeStyle='rgba(95,98,92,0.95)'; g.lineWidth=1.2; for(let i=-64;i<128;i+=12){ g.beginPath(); g.moveTo(i,0); g.lineTo(i+64,64); g.moveTo(i+64,0); g.lineTo(i,64); g.stroke(); } g.fillStyle='#777'; g.fillRect(0,0,w,4); });
  TEX.glow=mkTex(64,64,(g,w,h)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.3,'rgba(255,255,255,0.5)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,w,h); });
  TEX.blob=mkTex(64,64,(g,w,h)=>{ const gr=g.createRadialGradient(32,32,0,32,32,30); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.7,'rgba(255,255,255,0.8)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,w,h); });
  TEX.flame=mkTex(64,128,(g,w,h)=>{ const gr=g.createRadialGradient(32,96,2,32,80,60); gr.addColorStop(0,'rgba(255,240,180,1)'); gr.addColorStop(0.3,'rgba(255,150,40,0.9)'); gr.addColorStop(0.7,'rgba(200,50,10,0.4)'); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr; g.beginPath(); g.moveTo(32,0); g.quadraticCurveTo(64,90,32,128); g.quadraticCurveTo(0,90,32,0); g.fill(); });
}
function textSprite(text,col){ const c=document.createElement('canvas'); c.width=256; c.height=48; const g=c.getContext('2d'); g.font='bold 24px sans-serif'; g.textAlign='center'; g.fillStyle='rgba(0,0,0,0.55)'; const w=g.measureText(text).width+20; g.fillRect(128-w/2,6,w,36); g.fillStyle=col||'#e6c860'; g.fillText(text,128,32);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false})); s.scale.set(3.2,0.6,1); return s; }

// ---------- кэш материалов и геометрии ----------
const MC={}, GC={};
function mat(col,opt){ const k=col+(opt?JSON.stringify(opt):''); if(!MC[k]) MC[k]=new THREE.MeshLambertMaterial(Object.assign({color:col},opt||{})); return MC[k]; }
function emis(col,int){ const k='e'+col+int; if(!MC[k]) MC[k]=new THREE.MeshBasicMaterial({color:col}); return MC[k]; }
function boxG(w,h,d){ const k='b'+w+'_'+h+'_'+d; if(!GC[k]) GC[k]=new THREE.BoxGeometry(w,h,d); return GC[k]; }
function sphG(r,d){ const k='s'+r+'_'+(d||8); if(!GC[k]) GC[k]=new THREE.SphereGeometry(r,d||8,Math.max(4,(d||8)-2)); return GC[k]; }
function mesh(g,m,x,y,z,shadow){ const o=new THREE.Mesh(g,m); o.position.set(x||0,y||0,z||0); if(shadow!==false&&R3.shadows){ o.castShadow=true; } return o; }

// ---------- инициализация ----------
function init3D(){
  if(CFG.mode!=='3d'||!window.THREE) return false;
  try{
    const r=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
    R3.r=r; R3.shadows=CFG.quality!=='low'; R3.ds=1; R3.pr=Math.min(window.devicePixelRatio||1,QBASE[CFG.quality]||1);
    r.setPixelRatio(R3.pr);
    r.setSize(innerWidth,innerHeight); r.shadowMap.enabled=R3.shadows; r.shadowMap.type=THREE.PCFShadowMap;
    r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=1.05;
    r.domElement.id='gl'; document.body.insertBefore(r.domElement,document.getElementById('cv'));
  }catch(e){ console.warn('WebGL недоступен',e); return false; }
  buildTextures(); buildSkins(); R3.sunTexPending=true;
  const sc=new THREE.Scene(); R3.scene=sc;
  R3.fog=new THREE.FogExp2(0x9aa090,0.03); sc.fog=R3.fog;
  const cam=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,0.05,140); cam.rotation.order='YXZ'; R3.cam=cam; sc.add(cam);
  R3.hemi=new THREE.HemisphereLight(0xc8ccc0,0x3a3428,0.9); sc.add(R3.hemi);
  const sun=new THREE.DirectionalLight(0xfff0d8,1.6); sun.position.set(30,50,20); R3.sun=sun; sc.add(sun); sc.add(sun.target);
  if(R3.shadows){ sun.castShadow=true; const ms=CFG.quality==='high'?1024:512; sun.shadow.mapSize.set(ms,ms); const sz2=CFG.quality==='high'?26:18; const s=sun.shadow.camera; s.left=-sz2; s.right=sz2; s.top=sz2; s.bottom=-sz2; s.near=1; s.far=120; sun.shadow.bias=-0.0008; sun.shadow.normalBias=0.04; }
  const fl=new THREE.SpotLight(0xfff4dc,0,40,0.5,0.45,1.2); fl.position.set(0.2,-0.15,0); const flt=new THREE.Object3D(); flt.position.set(0.1,-0.2,-5); cam.add(fl); cam.add(flt); fl.target=flt; R3.flash=fl;
  if(CFG.quality==='high'){ R3.muzzle=new THREE.PointLight(0xffc870,0,9,2); cam.add(R3.muzzle); R3.muzzle.position.set(0.2,-0.1,-0.8); } else R3.muzzle={intensity:0,position:new THREE.Vector3()};
  // небо
  const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color(0x7d8c95)},bot:{value:new THREE.Color(0xb9b9a2)}},
    vertexShader:'varying vec3 vp; void main(){ vp=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader:'uniform vec3 top; uniform vec3 bot; varying vec3 vp; void main(){ float h=clamp(vp.y*1.6+0.1,0.0,1.0); gl_FragColor=vec4(mix(bot,top,h),1.0); }'});
  R3.sky=new THREE.Mesh(new THREE.SphereGeometry(400,16,8),skyM); R3.sky.renderOrder=-10; sc.add(R3.sky);
  const cloudT=mkTex(1024,512,(g,w,h)=>{ g.clearRect(0,0,w,h); for(let i=0;i<260;i++){ const x=Math.random()*w, y=h*0.15+Math.random()*h*0.4, r=20+Math.random()*90; for(const ox of [-w,0,w]){ const gr=g.createRadialGradient(x+ox,y,0,x+ox,y,r); gr.addColorStop(0,'rgba(255,255,255,0.22)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(x+ox-r,y-r*0.6,r*2,r*1.2); } } });
  cloudT.wrapS=THREE.RepeatWrapping; R3.clouds=new THREE.Mesh(new THREE.SphereGeometry(380,24,10,0,Math.PI*2,0,Math.PI*0.5),new THREE.MeshBasicMaterial({map:cloudT,transparent:true,side:THREE.BackSide,depthWrite:false,fog:false,color:0xdddddd})); R3.clouds.renderOrder=-9; sc.add(R3.clouds);
  R3.sunS=new THREE.Sprite(new THREE.SpriteMaterial({map:null,color:0xfff2d0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); R3.sunS.scale.set(40,40,1); R3.sunS.renderOrder=-8; sc.add(R3.sunS);
  if(CFG.quality==='high'){ R3.boomL=new THREE.PointLight(0xffa040,0,30,1.5); sc.add(R3.boomL); } else R3.boomL={intensity:0,position:new THREE.Vector3()};
  R3.grM=[]; for(let i=0;i<6;i++){ const g=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,6),new THREE.MeshStandardMaterial({color:0x3a4a2a,roughness:0.6})); g.scale.set(1,1.25,1); g.visible=false; sc.add(g); R3.grM.push(g); }
  // оружие в руках
  R3.vm=new THREE.Group(); cam.add(R3.vm); R3.vmId=null;
  // частицы
  const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(500*3),3)); pg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(500*3),3));
  R3.pts=new THREE.Points(pg,new THREE.PointsMaterial({size:0.07,vertexColors:true,transparent:true,depthWrite:false})); R3.pts.frustumCulled=false; sc.add(R3.pts);
  // дождь
  const N=700, rg=new THREE.BufferGeometry(); R3.rainP=new Float32Array(N*6); for(let i=0;i<N;i++){ const x=(Math.random()-0.5)*40, y=Math.random()*14, z=(Math.random()-0.5)*40; R3.rainP.set([x,y,z,x-0.05,y-0.5,z],i*6); }
  rg.setAttribute('position',new THREE.BufferAttribute(R3.rainP,3)); R3.rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xaabbcc,transparent:true,opacity:0.35})); R3.rain.frustumCulled=false; R3.rain.visible=false; sc.add(R3.rain);
  // трассеры
  R3.tr=[]; for(let i=0;i<24;i++){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3)); const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffe0a0,transparent:true,opacity:0.9,fog:false})); l.visible=false; l.frustumCulled=false; sc.add(l); R3.tr.push(l); }
  // декали
  R3.dec=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:TEX.blob,transparent:true,depthWrite:false,color:0xffffff,polygonOffset:true,polygonOffsetFactor:-2}),300);
  R3.dec.count=0; R3.dec.frustumCulled=false; sc.add(R3.dec); R3.decN=-1;
  // кольца стража
  R3.ringM=new THREE.Mesh(new THREE.RingGeometry(0.92,1,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd060b0,transparent:true,side:THREE.DoubleSide,depthWrite:false})); R3.ringM.visible=false; sc.add(R3.ringM);
  R3.bolts=[]; for(let i=0;i<4;i++){ const b=mesh(boxG(0.05,0.05,0.12),mat('#999'),0,0,0,false); b.visible=false; sc.add(b); R3.bolts.push(b); }
  R3.on=true; R3.yaw=0; R3.pitch=0; R3.bob=0;
  window.addEventListener('resize',()=>{ if(!R3.on) return; R3.r.setSize(innerWidth,innerHeight); R3.cam.aspect=innerWidth/innerHeight; R3.cam.updateProjectionMatrix(); });
  document.body.classList.add('fps');
  return true;
}

// ---------- построение уровня ----------
function disposeLevel(){ if(!R3.level) return; R3.scene.remove(R3.level); R3.level.traverse(o=>{ if(o.isInstancedMesh) o.dispose(); if(o.userData.own){ o.geometry&&o.geometry.dispose(); if(o.material&&o.material.map&&o.userData.ownTex) o.material.map.dispose(); } }); if(R3.groundTex) R3.groundTex.dispose(); }
function buildLevel(m){
  disposeLevel(); const L=new THREE.Group(); R3.level=L; R3.scene.add(L);
  R3.ents=new Map(); R3.bodies=new Map(); R3.objs=[]; R3.anoms=[]; R3.artM=new Map(); R3.stashM=[];
  const W=m.w*TS*S3, H=m.h*TS*S3, T16=TS*S3;
  const gt=new THREE.CanvasTexture(bakeMap(m,true)); gt.colorSpace=THREE.SRGBColorSpace; gt.anisotropy=Math.min(8,R3.r.capabilities.getMaxAnisotropy()); R3.groundTex=gt;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshLambertMaterial({map:gt})); ground.rotation.x=-Math.PI/2; ground.position.set(W/2,0,H/2); ground.receiveShadow=true; ground.userData.own=1; L.add(ground);
  const outer=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),mat(m.id==='junk'?'#4e3c2a':m.id==='swamp'?'#2c3826':m.id==='lab'?'#111':'#343a28')); outer.rotation.x=-Math.PI/2; outer.position.set(W/2,-0.03,H/2); outer.userData.own=1; L.add(outer);
  const r=mkRng(hashStr(m.id)+5);
  const lists={}; const add=(k,x,y)=>{ (lists[k]=lists[k]||[]).push([x*T16+T16/2,y*T16+T16/2,r(),r(),r()]); };
  const isS=(x,y)=>SOLID.has(m.get(x,y))&&m.get(x,y)!==T.TREE&&m.get(x,y)!==T.DEEP;
  for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){ const v=m.get(x,y);
    if(v===T.WALL||v===T.LWALL){ if(isS(x+1,y)&&isS(x-1,y)&&isS(x,y+1)&&isS(x,y-1)&&m.id!=='lab'&&x>0&&y>0&&x<m.w-1&&y<m.h-1) { if(isS(x+1,y+1)&&isS(x-1,y-1)) continue; }
      if(m.id==='lab'&&isS(x+1,y)&&isS(x-1,y)&&isS(x,y+1)&&isS(x,y-1)) continue; add(v===T.WALL?'wall':'lwall',x,y); }
    else if(v===T.FENCE) add((m.get(x-1,y)===T.FENCE||m.get(x+1,y)===T.FENCE)?'fenceH':'fenceV',x,y);
    else if(v===T.CAR) add('car',x,y); else if(v===T.CRATE) add('crate',x,y); else if(v===T.HEAP) add('heap',x,y);
    else if(v===T.TREE) add('tree',x,y); else if(v===T.BUSH) add('bush',x,y); else if(v===T.DEEP) add('deep',x,y); else if(v===T.SWAMP) add('swamp',x,y); else if(v===T.RUBBLE) add('rubble',x,y);
  }
  R3.chunks=[];
  const inst=(geo,mt,list,fn,shadow)=>{ if(!list||!list.length) return null; const CH=40, groups=new Map(); for(const p of list){ const k=Math.floor(p[0]/CH)+','+Math.floor(p[1]/CH); if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(p); }
    const res=[]; for(const [k,sub] of groups){ const im=inst1(geo,mt,sub,fn,shadow); const [cx,cz]=k.split(',').map(Number); R3.chunks.push({m:im,x:(cx+0.5)*CH,z:(cz+0.5)*CH}); res.push(im); } return res; };
  const inst1=(geo,mt,list,fn,shadow)=>{ const im=new THREE.InstancedMesh(geo,mt,list.length); const d=new THREE.Object3D(), col=new THREE.Color();
    list.forEach((p,i)=>{ d.position.set(p[0],0,p[1]); d.rotation.set(0,0,0); d.scale.set(1,1,1); const c=fn?fn(d,p,col):false; d.updateMatrix(); im.setMatrixAt(i,d.matrix); if(c) im.setColorAt(i,col); });
    im.castShadow=!!shadow&&R3.shadows; im.receiveShadow=true; im.computeBoundingSphere(); L.add(im); return im; };
  const village=(m.id==='cordon'||m.id==='swamp');
  inst(new THREE.BoxGeometry(T16,WALLH,T16).translate(0,WALLH/2,0),new THREE.MeshLambertMaterial({map:village?TEX.plaster:TEX.concrete}),lists.wall,(d,p,c)=>{ const k=0.85+p[2]*0.2; c.setRGB(k,k,k*0.97); return true; },true);
  inst(new THREE.BoxGeometry(T16,WALLH,T16).translate(0,WALLH/2,0),new THREE.MeshLambertMaterial({map:TEX.lab}),lists.lwall,null,true);
  TEX.chain.repeat.set(2.5,2.5); const fm=new THREE.MeshLambertMaterial({map:TEX.chain,transparent:true,alphaTest:0.3,side:THREE.DoubleSide});
  const posts=[...(lists.fenceH||[]),...(lists.fenceV||[])]; inst(new THREE.CylinderGeometry(0.04,0.04,2.0,6).translate(0,1.0,0),mat('#555a55'),posts,(d,p)=>{ d.position.x-=T16/2; d.position.z-=T16/2; },false);
  inst(new THREE.BoxGeometry(T16,1.9,0.04).translate(0,0.95,0),fm,lists.fenceH,null,false);
  inst(new THREE.BoxGeometry(0.04,1.9,T16).translate(0,0.95,0),fm,lists.fenceV,null,false);
  const carRot=(d,p)=>{ d.rotation.y=Math.floor(p[2]*4)*Math.PI/2+(p[3]-0.5)*0.3; };
  const carCols=['#6a3f22','#4d5240','#5e5a4c','#3f4a52','#5a2a20'];
  inst(new THREE.BoxGeometry(1.55,0.75,1.4).translate(0,0.5,0),new THREE.MeshLambertMaterial({map:TEX.metal}),lists.car,(d,p,c)=>{ carRot(d,p); c.set(carCols[Math.floor(p[4]*5)]).multiplyScalar(1.6); return true; },true);
  inst(new THREE.BoxGeometry(0.85,0.5,1.25).translate(-0.15,1.12,0),new THREE.MeshLambertMaterial({map:TEX.metal,color:0x777777}),lists.car,(d,p,c)=>{ carRot(d,p); c.set(carCols[Math.floor(p[4]*5)]).multiplyScalar(1.3); return true; },true);
  inst(new THREE.BoxGeometry(1.2,1.2,1.2).translate(0,0.6,0),new THREE.MeshLambertMaterial({map:TEX.wood}),lists.crate,(d,p)=>{ d.rotation.y=(p[2]-0.5)*0.6; const s=0.8+p[3]*0.3; d.scale.set(s,s,s); },true);
  inst(new THREE.DodecahedronGeometry(1,0).translate(0,0.25,0),new THREE.MeshLambertMaterial({map:TEX.metal,flatShading:true}),lists.heap,(d,p,c)=>{ d.rotation.set(p[2]*3,p[3]*3,0); d.scale.set(0.9+p[4]*0.5,0.5+p[2]*0.7,0.9+p[3]*0.5); c.set(['#8a6a4a','#6a5a4a','#9a7a5a','#5a4a3a'][Math.floor(p[4]*4)]).multiplyScalar(1.5); return true; },true);
  inst(new THREE.BoxGeometry(0.3,0.15,0.25).translate(0,0.07,0),mat('#5a554c'),lists.rubble,(d,p)=>{ d.position.x+=(p[2]-0.5)*1.2; d.position.z+=(p[3]-0.5)*1.2; d.rotation.y=p[4]*3; const s=0.6+p[4]*1.5; d.scale.set(s,s,s); },false);
  buildForest(L,m,lists,inst);
  if(m.id==='swamp'){ inst(new THREE.ConeGeometry(0.03,1.2,3).translate(0,0.6,0),mat('#6a7a40'),lists.bush,(d,p)=>{ d.position.x+=(p[3]-0.5)*1.2; d.position.z+=(p[4]-0.5)*1.2; d.rotation.z=(p[2]-0.5)*0.4; },false); }
  inst(new THREE.PlaneGeometry(T16,T16).rotateX(-Math.PI/2).translate(0,0.04,0),new THREE.MeshStandardMaterial({color:0x14262a,roughness:0.08,metalness:0.4}),lists.deep,null,false);
  inst(new THREE.PlaneGeometry(T16,T16).rotateX(-Math.PI/2).translate(0,0.03,0),new THREE.MeshStandardMaterial({color:0x2c3e30,roughness:0.15,metalness:0.2,transparent:true,opacity:0.6}),lists.swamp,null,false);
  if(m.id==='lab'){ const ce=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat('#2a2e30')); ce.rotation.x=Math.PI/2; ce.position.set(W/2,WALLH,H/2); ce.userData.own=1; L.add(ce);
    for(let y=4;y<m.h;y+=6) for(let x=4;x<m.w;x+=6) if(m.get(x,y)===T.LAB){ const lamp=mesh(boxG(0.8,0.05,0.2),emis(r()<0.3?'#2a3030':'#c8d8d0'),x*T16,WALLH-0.03,y*T16,false); L.add(lamp); } }
  addDetails(L,m,T16,r,inst,lists);
  // объекты
  for(const o of m.objs) buildObj(L,o);
  for(const s of m.stashes){ const g=new THREE.Group(); g.position.set(s.x*S3,0,s.y*S3); g.add(mesh(boxG(0.7,0.4,0.45),mat('#3d4a2e'),0,0.2,0)); g.add(mesh(boxG(0.72,0.06,0.47),mat('#2a3320'),0,0.42,0)); L.add(g); R3.stashM.push({s,g}); }
  for(const a of m.anoms) buildAnom(L,a);
  for(const ex of m.exits){ const w=ex.w*S3, h=ex.h*S3; const pl=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:0xc9a227,transparent:true,opacity:0.18,depthWrite:false})); pl.rotation.x=-Math.PI/2; pl.position.set(ex.x*S3+w/2,0.05,ex.y*S3+h/2); pl.userData.own=1; L.add(pl);
    const sp=textSprite('→ '+LOCS[ex.to].name.split('.')[0]); sp.position.set(ex.x*S3+w/2,2.4,ex.y*S3+h/2); sp.userData.own=1; sp.userData.ownTex=1; L.add(sp); }
  R3.decN=-1;
}
function buildObj(L,o){
  const g=new THREE.Group(); g.position.set(o.x*S3,0,o.y*S3); L.add(g); const rec={o,g}; R3.objs.push(rec);
  if(o.kind==='campfire'){ for(let i=0;i<3;i++){ const l=mesh(new THREE.CylinderGeometry(0.06,0.07,0.9,5),mat('#3a2a1a'),0,0.08,0); l.rotation.set(Math.PI/2,i*1.05,0); g.add(l); }
    const f=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.flame,color:0xffaa55,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); f.scale.set(0.8,1.3,1); f.position.y=0.6; g.add(f); rec.flame=f;
    const pl=new THREE.PointLight(0xff9040,4,14,1.6); pl.position.y=0.8; g.add(pl); rec.light=pl;
    for(let i=0;i<5;i++){ const st=mesh(sphG(0.12,5),mat('#555'),Math.cos(i*1.25)*0.55,0.05,Math.sin(i*1.25)*0.55); g.add(st); } }
  else if(o.kind==='sign'){ g.add(mesh(boxG(0.08,1.6,0.08),mat('#4a3a26'),0,0.8,0)); const b=mesh(boxG(1.0,0.5,0.05),mat('#8a7a5a'),0,1.5,0); g.add(b); const sp=textSprite(o.text,'#ddd'); sp.scale.set(2.6,0.5,1); sp.position.y=2.0; sp.userData.ownTex=1; g.add(sp); }
  else if(o.kind==='stairs'){ const p=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.6),emis('#050505')); p.rotation.x=-Math.PI/2; p.position.y=0.03; g.add(p); for(let i=0;i<4;i++) g.add(mesh(boxG(2.6,0.06,0.08),mat('#555'),0,0.04,-0.7+i*0.45,false)); const sp=textSprite(o.text); sp.position.y=1.8; sp.userData.ownTex=1; g.add(sp); }
  else if(o.kind==='pda'){ g.add(mesh(boxG(0.8,0.7,0.6),new THREE.MeshLambertMaterial({map:TEX.wood}),0,0.35,0)); const d=mesh(boxG(0.18,0.03,0.26),emis('#40ff80'),0,0.72,0,false); g.add(d); rec.glow=d; }
  else if(o.kind==='part'){ g.add(mesh(boxG(0.5,0.4,0.4),mat('#333'),0,0.2,0)); const d=mesh(sphG(0.1,8),emis('#50e0ff'),0,0.48,0,false); g.add(d); rec.glow=d; }
  else if(o.kind==='note'){ const p=mesh(boxG(0.22,0.01,0.3),mat('#e0d8c0'),0,0.02,0,false); p.rotation.y=0.4; g.add(p); }
  else if(o.kind==='tower'){ const H=26; const legs=[[-2,-2],[2,-2],[2,2],[-2,2]]; const mt=mat('#7a7a7a');
    for(const [x,z] of legs){ const len=Math.hypot(H,1.6); const c=mesh(new THREE.CylinderGeometry(0.08,0.12,len,5),mt,x*0.62,H/2,z*0.62); c.rotation.set(-z*0.03,0,x*0.03); g.add(c); }
    for(let y=3;y<H;y+=3){ const s=2.4*(1-y/H*0.6); for(const [a,b] of [[0,1],[1,2],[2,3],[3,0]]){ const p1=legs[a], p2=legs[b]; const bar=mesh(boxG(s*2,0.06,0.06),mt,(p1[0]+p2[0])/4*s,y,(p1[1]+p2[1])/4*s,false); bar.rotation.y=(a%2)?Math.PI/2:0; g.add(bar); } }
    const lamp=mesh(sphG(0.25,8),emis('#ff2020'),0,H+0.3,0,false); g.add(lamp); rec.lamp=lamp;
    const box=mesh(boxG(1.6,1.4,1.0),mat('#4a4a50'),0,0.7,1.3); g.add(box); const em=mesh(boxG(1.0,0.5,0.05),emis('#b050ff'),0,0.9,1.82,false); g.add(em); rec.emit=em;
    const pl=new THREE.PointLight(0xb050ff,2,12,1.5); pl.position.set(0,1.5,2); g.add(pl); rec.light=pl; }
  else if(o.kind==='heart'){ const c=new THREE.Mesh(new THREE.IcosahedronGeometry(1.1,0),new THREE.MeshStandardMaterial({color:0xff70c0,emissive:0xd02080,emissiveIntensity:1.5,roughness:0.2,flatShading:true})); c.position.y=1.8; g.add(c); rec.core=c;
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xff4aa0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); glow.scale.set(7,7,1); glow.position.y=1.8; g.add(glow); rec.glowS=glow;
    const pl=new THREE.PointLight(0xff4aa0,6,30,1.4); pl.position.y=2; g.add(pl); rec.light=pl;
    g.add(mesh(new THREE.CylinderGeometry(1.4,1.8,0.6,8),mat('#3a3038'),0,0.3,0)); }
  else if(o.kind==='corpse'){ const h=mkHuman3('corpse'); h.g.rotation.z=Math.PI/2; h.g.position.y=0.15; h.g.rotation.y=0.8; g.add(h.g); }
  else if(o.kind==='pick'){ const b=mesh(boxG(0.3,0.2,0.22),mat('#d8c890'),0,0.12,0); g.add(b); const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xffd060,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); s.scale.set(1,1,1); s.position.y=0.3; g.add(s); rec.glowS=s; }
  else if(o.kind==='switch'){ g.add(mesh(boxG(0.6,1.0,0.3),mat('#55605a'),0,1.0,0)); g.add(mesh(boxG(0.08,1.0,0.08),mat('#333'),0,0.5,0)); const lamp=mesh(sphG(0.07,6),emis('#ff2020'),0,1.35,0.16,false); g.add(lamp); rec.lamp=lamp; const lev=mesh(boxG(0.06,0.3,0.06),mat('#b33'),0.15,1.0,0.18); g.add(lev); rec.lev=lev; }
  else if(o.kind==='barrier'){ const p=new THREE.Mesh(new THREE.PlaneGeometry(6.4,3),new THREE.MeshBasicMaterial({color:0xc060ff,transparent:true,opacity:0.35,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false})); p.position.y=1.5; g.add(p); rec.bar=p; }
}
function buildAnom(L,a){
  const g=new THREE.Group(); g.position.set(a.x*S3,0,a.y*S3); L.add(g); const rec={a,g}; R3.anoms.push(rec); const R=a.r*S3;
  if(a.type==='gravity'){ const n=40, pos=new Float32Array(n*3); const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.BufferAttribute(pos,3)); rec.p=new THREE.Points(pg,new THREE.PointsMaterial({color:0xc8b898,size:0.06,transparent:true,opacity:0.7,depthWrite:false})); rec.p.frustumCulled=false; g.add(rec.p); rec.seed=[...Array(n)].map(()=>[Math.random(),Math.random()*6.28,Math.random()]);
    const dk=new THREE.Mesh(new THREE.CircleGeometry(R*0.9,24),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.18,depthWrite:false})); dk.rotation.x=-Math.PI/2; dk.position.y=0.02; g.add(dk);
    rec.burst=new THREE.Mesh(sphG(1,12),new THREE.MeshBasicMaterial({color:0xd8ccb0,transparent:true,opacity:0,depthWrite:false})); rec.burst.position.y=0.8; g.add(rec.burst); }
  else if(a.type==='fire'){ const sc=new THREE.Mesh(new THREE.CircleGeometry(R*0.8,16),new THREE.MeshBasicMaterial({color:0x201008,transparent:true,opacity:0.5,depthWrite:false})); sc.rotation.x=-Math.PI/2; sc.position.y=0.02; g.add(sc);
    rec.fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.flame,color:0xffa040,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); rec.fl.scale.set(R*2,R*4,1); rec.fl.position.y=R*1.8; rec.fl.visible=false; g.add(rec.fl);
    rec.em=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xff5010,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0.35})); rec.em.scale.set(R*1.4,R*1.4,1); rec.em.position.y=0.15; g.add(rec.em); }
  else if(a.type==='electro'){ rec.gl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0x80c8ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0.4})); rec.gl.scale.set(1.2,1.2,1); rec.gl.position.y=0.7; g.add(rec.gl);
    const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(60*3),3)); rec.l=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xc0e8ff,transparent:true,depthWrite:false})); rec.l.frustumCulled=false; rec.l.visible=false; g.add(rec.l); }
  else if(a.type==='acid'){ const d=new THREE.Mesh(new THREE.CircleGeometry(R,24),new THREE.MeshBasicMaterial({color:0x90c830,transparent:true,opacity:0.35,depthWrite:false,blending:THREE.AdditiveBlending})); d.rotation.x=-Math.PI/2; d.position.y=0.05; g.add(d); rec.d=d; }
}

// ---------- модели существ ----------
function mkHuman(T,gearOverride){
  const g=new THREE.Group(), col=mat(T.col||'#555'), hood=mat(T.hood||'#333'), dark=mat('#1b1b18'), gear=gearOverride||T.gear;
  const legs=[]; for(const z of [0.11,-0.11]){ const lg=new THREE.Group(); lg.position.set(0,0.88,z); lg.add(mesh(boxG(0.17,0.86,0.17),dark,0,-0.43,0)); g.add(lg); legs.push(lg); }
  g.add(mesh(boxG(0.3,0.25,0.44),dark,0,0.95,0));
  g.add(mesh(boxG(0.3,0.6,0.46),col,0,1.32,0));
  g.add(mesh(boxG(0.32,0.12,0.48),mat('#2a2a22'),0.01,1.12,0));
  if(gear!=='visor'&&gear!=='rag'){ g.add(mesh(boxG(0.22,0.46,0.38),mat('#3e3222'),-0.25,1.32,0)); g.add(mesh(boxG(0.1,0.12,0.3),mat('#55462e'),-0.38,1.5,0)); }
  const head=new THREE.Group(); head.position.y=1.76; g.add(head);
  head.add(mesh(sphG(0.14,10),hood,0,0,0));
  if(gear==='helmet'){ head.add(mesh(new THREE.SphereGeometry(0.165,10,6,0,Math.PI*2,0,Math.PI/2),mat('#3d4628'),0,0.02,0)); head.add(mesh(sphG(0.08,6),mat('#c9a98a'),0.08,-0.03,0)); }
  else if(gear==='visor'){ head.add(mesh(boxG(0.06,0.09,0.2),emis('#78c8ff'),0.12,0.01,0,false)); }
  else if(gear==='mask'){ const f=mesh(new THREE.CylinderGeometry(0.05,0.05,0.08,8),dark,0.15,-0.04,0); f.rotation.z=Math.PI/2; head.add(f); head.add(mesh(boxG(0.03,0.04,0.05),emis('#b0d8c8'),0.12,0.03,0.05,false)); head.add(mesh(boxG(0.03,0.04,0.05),emis('#b0d8c8'),0.12,0.03,-0.05,false)); }
  else if(gear==='rag'){ head.add(mesh(sphG(0.1,6),mat('#6a5a4a'),0.06,-0.02,0)); }
  else { head.add(mesh(sphG(0.09,8),mat('#b8987a'),0.07,-0.02,0)); }
  const arms=new THREE.Group(); arms.position.set(0,1.46,0); g.add(arms);
  arms.add(mesh(boxG(0.42,0.11,0.11),col,0.16,-0.06,0.17)); arms.add(mesh(boxG(0.5,0.11,0.11),col,0.2,-0.08,-0.12));
  const gun=new THREE.Group(); gun.position.set(0.3,-0.06,0); arms.add(gun);
  return {g,legs,arms,gun,head};
}
function setGun(h,wpn){ if(h.wpnId===wpn) return; h.wpnId=wpn; while(h.gun.children.length) h.gun.remove(h.gun.children[0]); if(!wpn) return; const w=ITEMS[wpn]; const len=w.mag>=100?0.95:w.dmg>60?1.05:w.pellets?0.65:w.auto?0.8:0.25;
  h.gun.add(mesh(boxG(len,0.07,0.05),mat('#141414'),len/2,0,0)); if(w.auto||w.dmg>60) h.gun.add(mesh(boxG(0.25,0.08,0.05),mat('#4a3420'),-0.08,-0.02,0)); if(w.auto) h.gun.add(mesh(boxG(0.06,0.16,0.04),mat('#1a1a1a'),0.18,-0.1,0));
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xffd080,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); fl.scale.set(0.5,0.5,1); fl.position.x=len+0.1; fl.visible=false; h.gun.add(fl); h.flash=fl; }
function mkQuad(T,kind){
  const g=new THREE.Group(), s=kind==='boar'?(T.boss?1.35:1):1, c=mat(T.col);
  const L=kind==='boar'?[1.2,0.7,0.7,0.65]:[0.85,0.32,0.3,0.5];
  g.add(mesh(boxG(L[0]*s,L[1]*s,L[2]*s),c,0,L[3]*s,0));
  g.add(mesh(boxG(0.35*s,(kind==='boar'?0.45:0.24)*s,(kind==='boar'?0.45:0.24)*s),mat(kind==='boar'?'#5d4838':T.col),(L[0]/2+0.12)*s,(L[3]+0.05)*s,0));
  if(kind==='boar'){ g.add(mesh(boxG(0.22*s,0.05*s,0.05*s),mat('#e8e0c8'),(L[0]/2+0.35)*s,L[3]*s-0.08,0.15*s)); g.add(mesh(boxG(0.22*s,0.05*s,0.05*s),mat('#e8e0c8'),(L[0]/2+0.35)*s,L[3]*s-0.08,-0.15*s)); }
  else { g.add(mesh(boxG(0.04,0.04,0.04),emis('#ff3030'),(L[0]/2+0.3),L[3]+0.08,0.07,false)); g.add(mesh(boxG(0.3,0.05,0.05),c,-L[0]/2-0.12,L[3]+0.08,0)); }
  const legs=[]; for(const [x,z] of [[0.3,0.12],[0.3,-0.12],[-0.3,0.12],[-0.3,-0.12]]){ const lg=new THREE.Group(); lg.position.set(x*L[0]/0.85*s,L[3]*s-L[1]*s/2,z*L[2]/0.3*s); lg.add(mesh(boxG(0.09*s,(L[3]-L[1]/2)*s,0.09*s),mat('#2a1f17'),0,-(L[3]-L[1]/2)*s/2,0)); g.add(lg); legs.push(lg); }
  return {g,legs};
}
function mkShade(T){ const g=new THREE.Group(); const m=new THREE.MeshLambertMaterial({color:0xa8bcc8,transparent:true,opacity:0.1,emissive:0x203040,depthWrite:false});
  const b=new THREE.Mesh(sphG(0.4,10),m); b.scale.set(0.8,2.2,0.7); b.position.y=1.1; g.add(b); const hd=new THREE.Mesh(sphG(0.18,8),m); hd.position.set(0.12,2.0,0); g.add(hd);
  const e1=mesh(boxG(0.03,0.03,0.03),new THREE.MeshBasicMaterial({color:0xff2020,transparent:true}),0.28,2.02,0.06,false), e2=e1.clone(); e2.position.z=-0.06; g.add(e1); g.add(e2);
  for(const z of [0.25,-0.25]){ const a=new THREE.Mesh(boxG(0.7,0.05,0.05),m); a.position.set(0.3,1.4,z); a.rotation.z=-0.5; g.add(a); }
  if(T.boss) g.scale.set(1.3,1.3,1.3); return {g,m,eyes:[e1,e2]}; }
function mkGuardian(){ const g=new THREE.Group(); const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.5,1),new THREE.MeshStandardMaterial({color:0x6a2a4a,emissive:0x501030,roughness:0.6,flatShading:true})); core.position.y=1.8; g.add(core);
  const eye=mesh(sphG(0.35,10),emis('#ffd0f0'),1.3,2.1,0,false); g.add(eye); const tent=[];
  for(let i=0;i<8;i++){ const t=new THREE.Group(); t.position.y=1.5; t.rotation.y=i/8*Math.PI*2; const seg=mesh(new THREE.CylinderGeometry(0.06,0.18,2.6,5),mat('#4a1a34'),1.3,-0.6,0); seg.rotation.z=1.0; t.add(seg); g.add(t); tent.push(t); }
  const pl=new THREE.PointLight(0xff50b0,2,10,1.5); pl.position.y=2; g.add(pl); return {g,core,tent}; }
function mkEnt(e){ const T=ET[e.type]; let h;
  if(T.body==='dog') h=mkDog2(T); else if(T.body==='boar') h=mkBoar2(T); else if(T.body==='shade') h=mkGhost3(T); else if(T.body==='guardian') h=mkGuardian2(); else if(T.body==='jumper') h=mkJumper3(); else h=mkHuman3(e.type,e.wpn);
  R3.level.add(h.g); return h;
  /* старые модели ниже не используются */
  if(T.body==='dog') h=mkQuad(T,'dog'); else if(T.body==='boar') h=mkQuad(T,'boar'); else if(T.body==='shade') h=mkShade(T); else if(T.body==='guardian') h=mkGuardian();
  else if(T.body==='jumper'){ h=mkHuman({col:'#7a7462',hood:'#3a362c'},'rag'); h.g.rotation.z=-0.5; h.g.scale.set(0.85,0.85,0.85); }
  else { h=mkHuman(T); setGun(h,e.wpn); }
  h.g.traverse(o=>{ if(o.isMesh&&R3.shadows) o.castShadow=true; });
  R3.level.add(h.g); return h; }

// ---------- оружие в руках ----------
function buildVM(id){
  const vm=R3.vm; while(vm.children.length) vm.remove(vm.children[0]); R3.vmId=id; if(!id) return;
  const w=ITEMS[id]; const len=w.mag>=100?0.75:w.dmg>60?0.85:w.pellets?0.55:w.auto?0.62:0.2;
  const g=new THREE.Group(); g.position.set(0.2,-0.2,-0.38); g.scale.set(0.68,0.68,0.68); vm.add(g); R3.vmG=g;
  const blk=new THREE.MeshLambertMaterial({color:0x1a1a1a}), wood=new THREE.MeshLambertMaterial({color:0x5a3a20}), glove=new THREE.MeshLambertMaterial({color:0x2c2c26}), sleeve=new THREE.MeshLambertMaterial({color:0x4a4a36});
  g.add(new THREE.Mesh(boxG(0.05,0.07,len),blk).translateZ(-len/2));
  if(w.auto||w.dmg>60||w.pellets){ g.add(new THREE.Mesh(boxG(0.055,0.08,0.26),wood).translateZ(0.12)); g.add(new THREE.Mesh(boxG(0.045,0.05,0.22),wood).translateZ(-len*0.45).translateY(-0.03)); }
  if(w.auto){ const mg=new THREE.Mesh(boxG(0.04,0.15,0.07),blk); mg.position.set(0,-0.1,-0.12); mg.rotation.x=0.25; g.add(mg); }
  if(w.dmg>60){ const sc=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.25,8),blk); sc.rotation.x=Math.PI/2; sc.position.set(0,0.07,-0.1); g.add(sc); }
  if(w.mag>=100){ g.add(new THREE.Mesh(boxG(0.12,0.1,0.12),mat('#3a3a2a')).translateY(-0.08).translateZ(-0.1)); }
  if(id==='vss'){ const sl=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.3,8),blk); sl.rotation.x=Math.PI/2; sl.position.z=-len-0.1; g.add(sl); }
  const hR=new THREE.Mesh(boxG(0.06,0.08,0.1),glove); hR.position.set(0,-0.07,0.02); g.add(hR); const aR=new THREE.Mesh(boxG(0.07,0.07,0.22),sleeve); aR.position.set(0.05,-0.14,0.13); aR.rotation.set(0.5,0.25,0); g.add(aR);
  if(len>0.3){ const hL=new THREE.Mesh(boxG(0.07,0.08,0.1),glove); hL.position.set(-0.01,-0.05,-len*0.5); g.add(hL); const aL=new THREE.Mesh(boxG(0.08,0.08,0.45),sleeve); aL.position.set(-0.12,-0.1,-len*0.5+0.2); aL.rotation.y=-0.5; g.add(aL); }
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xffd080,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); fl.scale.set(0.35,0.35,1); fl.position.z=-len-(id==='vss'?0.3:0.06); fl.visible=false; g.add(fl); R3.vmFlash=fl;
  g.traverse(o=>{ if(o.material){ o.material.depthTest=true; } }); R3.vmLen=len;
}

// ---------- кадр ----------
function lerpC(a,b,k){ return new THREE.Color(a).lerp(new THREE.Color(b),k); }
const SKY={cordon:['#7f8f99','#bfbda6'],junk:['#8a8078','#c0a888'],nii:['#7a8690','#a8aca4'],swamp:['#6a7e70','#9aa890'],city:['#5e5868','#8a8494'],station:['#6a4a58','#9a7a80'],lab:['#000','#000']};
function render3D(dt){
  const m=G.map, p=G.p; if(!m||!R3.level) return; const t=G.time;
  // камера
  const moving=p.moving&&G.state==='play'; R3.bob+=moving?dt*(Math.hypot(IN.mx,IN.my)>0.9?13:9):0;
  let eye=EYE+(moving?Math.sin(R3.bob)*0.035:0); if(G.state==='dead') eye=0.35;
  const sh=G.shake*0.012; R3.cam.position.set(p.x*S3+(Math.random()-0.5)*sh,eye+(Math.random()-0.5)*sh,p.y*S3+(Math.random()-0.5)*sh);
  let pitch=R3.pitch+(G.state==='dead'?0.6:0), roll=0; if(G.drunk>0){ roll=Math.sin(t*1.3)*0.08; pitch+=Math.sin(t*0.9)*0.05; } if(G.psiFx>0) roll+=Math.sin(t*7)*0.04*G.psiFx;
  R3.cam.rotation.set(pitch,-R3.yaw-Math.PI/2,roll);
  const fovT=G.ads?(isScope()?22:50):72; if(Math.abs(R3.cam.fov-fovT)>0.1){ R3.cam.fov+=(fovT-R3.cam.fov)*Math.min(1,dt*12); R3.cam.updateProjectionMatrix(); }
  // свет/небо/туман
  const night=nightK(), out=isOutdoor(); const sk=SKY[m.id]||SKY.cordon;
  const dayTop=new THREE.Color(sk[0]), dayBot=new THREE.Color(sk[1]); const nTop=new THREE.Color('#04060a'), nBot=new THREE.Color('#0b0e12');
  const gloom=out?Math.max(night,m.dark*0.55):1;
  const top=dayTop.clone().lerp(nTop,gloom), bot=dayBot.clone().lerp(nBot,gloom);
  if(G.emission){ const k=G.emission.phase==='blast'?0.8:0.35+Math.sin(t*3)*0.15; top.lerp(new THREE.Color('#a02010'),k); bot.lerp(new THREE.Color('#c04020'),k); }
  if(out){ const dusk=Math.max(0,1-Math.abs(S.tod-19.5)/1.6)+Math.max(0,1-Math.abs(S.tod-6)/1.4); bot.lerp(new THREE.Color('#c07040'),Math.min(0.5,dusk*0.5)); }
  R3.sky.material.uniforms.top.value.copy(top); R3.sky.material.uniforms.bot.value.copy(bot); R3.sky.position.copy(R3.cam.position); R3.sky.visible=out;
  R3.fog.color.copy(bot); R3.scene.background=bot;
  let dens={swamp:0.045,city:0.03,station:0.032,lab:0.06}[m.id]||0.022; if(S.weather==='fog') dens+=0.035; if(S.weather==='rain') dens+=0.01; if(CFG.quality==='low') dens+=0.012; R3.fog.density=dens;
  const far=Math.min(110,1.6/dens+8); if(Math.abs(R3.cam.far-far-12)>2){ R3.cam.far=far+12; R3.cam.updateProjectionMatrix(); }
  R3.sky.scale.setScalar(far/400); R3.clouds.scale.setScalar(far*0.95/380);
  const cxm=R3.cam.position.x, czm=R3.cam.position.z; for(const ch of R3.chunks){ ch.m.visible=Math.hypot(ch.x-cxm,ch.z-czm)<far+18; }
  perfTune(dt);
  if(R3.sunTexPending){ R3.sunTexPending=false; R3.sunS.material.map=TEX.glow; R3.sunS.material.needsUpdate=true; }
  R3.clouds.position.copy(R3.cam.position); R3.clouds.rotation.y+=dt*0.004; R3.clouds.visible=out; R3.clouds.material.color.copy(bot).lerp(new THREE.Color(0xffffff),0.35*(1-gloom)); R3.clouds.material.opacity=S.weather==='rain'?0.8:S.weather==='fog'?0.35:0.55;
  R3.sun.intensity=out?1.7*(1-gloom):0; R3.hemi.intensity=out?0.95*(1-gloom)+0.07:0.06; R3.hemi.color.copy(top).lerp(new THREE.Color('#ffffff'),0.4);
  const ang=(S.tod/24)*Math.PI*2; R3.sun.position.set(p.x*S3+Math.cos(ang)*30,40,p.y*S3+Math.sin(ang)*20+10); R3.sun.target.position.set(p.x*S3,0,p.y*S3); R3.sunS.visible=out&&gloom<0.6&&S.weather!=='rain'; const sf=R3.cam.far*0.7/300; R3.sunS.position.set(R3.cam.position.x+Math.cos(ang)*300*sf,200*sf,R3.cam.position.z+(Math.sin(ang)*200+60)*sf); R3.sunS.scale.setScalar(40*sf); R3.sunS.material.opacity=(1-gloom)*(S.weather==='fog'?0.3:0.9);
  const needLight=!out||gloom>0.35; R3.flash.intensity=needLight?(m.id==='lab'?28:20):0;
  R3.muzzle.intensity=G.flash>0?4:0;
  // оружие в руках
  const wid=S.slots[S.act]; if(wid!==R3.vmId) buildVM2(wid);
  if(R3.vmG){ const g=R3.vmG; const rec=Math.max(0,p.fireT)*(curW()?1/curW().rate:0); const rl=p.reloadT>0?Math.sin(Math.min(1,p.reloadT/(curW()?curW().reload:1))*Math.PI):0;
    const sw=R3.sway||(R3.sway={x:0,y:0,ly:R3.yaw,lp:R3.pitch}); sw.x+=(angDiff(R3.yaw,sw.ly)*-0.6-sw.x)*Math.min(1,dt*10); sw.y+=((R3.pitch-sw.lp)*0.6-sw.y)*Math.min(1,dt*10); sw.ly=R3.yaw; sw.lp=R3.pitch;
    const ads=G.ads?1:0; R3.adsK=(R3.adsK||0)+(ads-(R3.adsK||0))*Math.min(1,dt*12); const ak=R3.adsK;
    g.position.set((0.15+(moving?Math.cos(R3.bob*0.5)*0.008:0)+Math.max(-0.03,Math.min(0.03,sw.x)))*(1-ak),-0.15+(moving?Math.abs(Math.sin(R3.bob*0.5))*0.008:0)-rl*0.12+Math.max(-0.03,Math.min(0.03,sw.y))+Math.sin(t*1.5)*0.002+ak*0.065,-0.26+rec*0.035+ak*0.05); g.rotation.set(rec*0.07-rl*0.55,0,rl*0.3);
    if(R3.vmFlash){ R3.vmFlash.visible=G.flash>0; R3.vmFlash.material.rotation=Math.random()*6; } R3.vm.visible=G.state!=='dead'&&!(G.ads&&isScope()&&R3.adsK>0.8); }
  // существа
  const seen=new Set();
  for(const e of G.ents){ let h=R3.ents.get(e); if(!h){ h=mkEnt(e); h.lx=e.x; h.ly=e.y; R3.ents.set(e,h); } seen.add(e);
    const T=ET[e.type]; h.g.position.set(e.x*S3,0,e.y*S3); h.g.rotation.y=-e.ang;
    const sp=Math.hypot(e.x-h.lx,e.y-h.ly)/Math.max(dt,0.001); h.lx=e.x; h.ly=e.y; h.ph=(h.ph||0)+dt*Math.min(12,sp*0.09);
    const mv=sp>5?1:0; h.mv=(h.mv||0)+(mv-(h.mv||0))*Math.min(1,dt*8);
    if(h.quad){ h.legs.forEach((l,i)=>{ const ph=h.ph*1.3+((i===0||i===3)?0:Math.PI); l.rotation.z=Math.sin(ph)*0.55*h.mv; h.knees[i].rotation.z=-Math.max(0,Math.sin(ph+1.3))*0.7*h.mv+(i>1?0.25:-0.1); }); if(h.tail) h.tail.rotation.y=Math.sin(t*6+e.anim)*0.4; }
    if(h.hips&&e.sitting){ h.hips.forEach((l,i)=>{ l.rotation.z=1.45; h.knees[i].rotation.z=-1.5; }); h.g.children.forEach(ch=>{ if(ch.userData.y0==null) ch.userData.y0=ch.position.y; ch.position.y=ch.userData.y0-0.47; }); }
    else if(h.hips&&h.wasSit){ h.g.children.forEach(ch=>{ if(ch.userData.y0!=null) ch.position.y=ch.userData.y0; }); }
    h.wasSit=!!e.sitting; if(e.sitting){}
    else if(h.hips&&!e.sitting){ h.hips.forEach((l,i)=>{ const ph=h.ph+(i?Math.PI:0); l.rotation.z=Math.sin(ph)*0.55*h.mv+(h.crouch?0.5:0); h.knees[i].rotation.z=-(Math.max(0,Math.sin(ph-0.6))*0.9*h.mv+(h.crouch?0.9:0)); }); h.body.position.y=Math.abs(Math.cos(h.ph))*0.03*h.mv+(h.crouch?-0.18:0); if(h.crouch){ h.body.rotation.z=-0.35; if(h.head) h.head.position.set(0.22,1.6,0); } else { h.body.scale.y=1+Math.sin(t*1.8+e.anim)*0.008; if(h.head){ const look=e.stat&&!e.vis?Math.sin(t*0.4+e.anim)*0.5:0; h.head.rotation.y=look; } }
      if(h.gunHold){ setGun3(h,e.wpn); if(h.flash) h.flash.visible=e.muzzle>0; h.gunHold.rotation.z=e.muzzle>0?0.06:0; } }
    if(h.m){ const d=dist(e,p); h.m.opacity=Math.min(0.85,0.07+Math.max(0,e.reveal)*0.5+(d<80?0.35:0)); h.eyes.forEach(o=>o.material.opacity=0.3+h.m.opacity); h.g.position.y=Math.sin(t*2+e.anim)*0.05; }
    if(h.tent){ h.tent.forEach((tn,i)=>{ tn.rotation.z=Math.sin(t*2+i)*0.3; tn.rotation.x=Math.sin(t*1.3+i*2)*0.25; tn.rotation.y=i/9*Math.PI*2+Math.sin(t*0.7)*0.2; }); const s=1+Math.pow(Math.max(0,Math.sin(t*5.45)),6)*0.08; h.core.scale.set(s,s,s); }
    h.g.visible=dist(e,p)<1400;
    if(e.charge>0&&h.legs) h.ph+=dt*14;
  }
  for(const [e,h] of R3.ents) if(!seen.has(e)){ R3.level.remove(h.g); R3.ents.delete(e); }
  // тела
  for(const b of G.bodies){ if(R3.bodies.has(b)) continue; const T=ET[b.type]; const h=mkEnt({type:b.type,wpn:null});
    h.g.position.set(b.x*S3,0,b.y*S3); h.g.rotation.y=-b.ang;
    if(T.body==='shade'){ h.m.opacity=0.15; } else if(T.body==='guardian'){ h.g.scale.set(1,0.4,1); }
    else if(T.body==='dog'||T.body==='boar'){ h.g.rotation.x=Math.PI/2; h.g.position.y=T.body==='boar'?0.35:0.2; } else { h.g.rotation.z=Math.PI/2; h.g.position.y=0.2; if(h.sh){ h.sh[0].rotation.set(0.6,0,2.2); h.sh[1].rotation.set(-0.6,0,0.6); } }
    const mk=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:0xffcc40,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); mk.scale.set(0.4,0.4,1); mk.position.set(b.x*S3,0.9,b.y*S3); R3.level.add(mk);
    r0Final(b,h,T); R3.bodies.set(b,{h,mk,f:0}); }
  for(const [b,r] of R3.bodies){ if(r.f<1){ r.f=Math.min(1,r.f+dt*2.2); const k=r.f*r.f; const h=r.h; h.g.rotation.x=h.fin.rx*k; h.g.rotation.z=h.fin.rz*k; h.g.position.y=h.fin.y*k; }
    r.mk.visible=!b.searched&&r.f>=1; r.mk.material.opacity=0.5+Math.sin(t*4)*0.4; if(!G.bodies.includes(b)){ R3.level.remove(r.h.g); R3.level.remove(r.mk); R3.bodies.delete(b); } }
  // объекты
  for(const rec of R3.objs){ const o=rec.o;
    if(rec.flame){ rec.flame.scale.set(0.8+Math.sin(t*13)*0.08,1.3+Math.sin(t*9)*0.15,1); rec.light.intensity=3.5+Math.sin(t*17)*0.6+Math.sin(t*7)*0.4; }
    if(o.kind==='pda') rec.g.visible=!S.flags.ch2; if(o.kind==='part') rec.g.visible=S.stage<=8;
    if(rec.glow) rec.glow.material.color.setScalar(0.6+Math.sin(t*5)*0.4).multiply(new THREE.Color(o.kind==='pda'?0x40ff80:0x50e0ff));
    if(o.kind==='tower'){ rec.lamp.visible=!o.broken&&Math.sin(t*4)>0; rec.emit.visible=!o.broken; rec.light.intensity=o.broken?0:2+Math.sin(t*3); if(o.broken&&!rec.tilted){ rec.tilted=1; rec.g.children.forEach((c,i)=>{ if(i<4) c.rotation.z+=0.2; }); } }
    if(rec.core){ const beat=Math.pow(Math.max(0,Math.sin(t*5.45)),8); const s=1+beat*0.25; rec.core.scale.set(s,s,s); rec.core.rotation.y+=dt*0.3; rec.light.intensity=5+beat*6; rec.glowS.scale.set(6+beat*3,6+beat*3,1); }
    if(o.kind==='pick') rec.g.visible=!(S.taken['o:'+o.key]||(o.job&&S.side[o.job]!==0)); if(rec.glowS&&o.kind==='pick') rec.glowS.material.opacity=0.4+Math.sin(t*5)*0.3;
    if(o.kind==='switch'){ const on=!!S.flags['sw_'+o.key]; rec.lamp.material=emis(o.group==='power'?(on?'#40ff40':'#ff2020'):(on?'#401040':'#d050ff')); rec.lev.position.y=on?0.85:1.1; }
    if(rec.bar){ rec.g.visible=!S.flags.contours; rec.bar.material.opacity=0.25+Math.sin(t*6)*0.12; }
  }
  for(const r of R3.stashM) r.g.visible=!S.taken['s:'+r.s.key];
  // аномалии
  for(const rec of R3.anoms){ const a=rec.a, R=a.r*S3;
    if(rec.p){ const pos=rec.p.geometry.attributes.position.array; rec.seed.forEach((s,i)=>{ const ph=(s[0]+t*0.25)%1; const rr=R*1.4*(1-ph); const an=s[1]+t*(1.5+s[2]); pos[i*3]=Math.cos(an)*rr; pos[i*3+1]=0.2+ph*1.6; pos[i*3+2]=Math.sin(an)*rr; }); rec.p.geometry.attributes.position.needsUpdate=true;
      rec.burst.material.opacity=Math.max(0,a.act)*0.5; const s=R*(1.6-Math.max(0,a.act)); rec.burst.scale.set(s,s,s); }
    if(rec.fl){ rec.fl.visible=a.act>0; rec.fl.material.rotation=Math.sin(t*20)*0.1; rec.em.material.opacity=0.25+Math.sin(t*3+a.x)*0.1; }
    if(rec.l){ const on=a.act>0||Math.random()<0.03; rec.l.visible=on; if(on){ const arr=rec.l.geometry.attributes.position.array; let k=0; for(let b=0;b<(a.act>0?6:1);b++){ let x=0,y=0.6,z=0; const an=Math.random()*6.28; for(let s2=0;s2<5&&k<60;s2++){ const nx=x+Math.cos(an)*R*0.25+(Math.random()-0.5)*0.3, ny=Math.max(0.05,y+(Math.random()-0.6)*0.4), nz=z+Math.sin(an)*R*0.25+(Math.random()-0.5)*0.3; arr.set([x,y,z,nx,ny,nz],k*3); k+=2; x=nx;y=ny;z=nz; } } for(;k<60;k++) arr.set([0,0,0],k*3); rec.l.geometry.attributes.position.needsUpdate=true; }
      rec.gl.material.opacity=a.act>0?1:0.3+Math.random()*0.1; }
    if(rec.d) rec.d.material.opacity=0.28+Math.sin(t*2+a.x)*0.06;
  }
  // артефакты
  const VR=has('det2')?150:95;
  for(const a of m.arts){ let s=R3.artM.get(a); if(!s){ const col={tear:0xf0a030,fang:0xa05030,pulsar:0x60e0ff,bubble:0xa0ff90,shell:0xd8d0b0,thorn:0xc04060,core:0xff60c0}[a.id]||0xffffff;
      s=new THREE.Group(); const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glow,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); gl.scale.set(0.8,0.8,1); s.add(gl); s.add(mesh(new THREE.IcosahedronGeometry(0.08,0),new THREE.MeshBasicMaterial({color:col,transparent:true}),0,0,0,false)); s.position.set(a.x*S3,0.35,a.y*S3); R3.level.add(s); R3.artM.set(a,s); }
    const d=Math.hypot(a.x-p.x,a.y-p.y); const al=d<VR?1-d/VR:0; s.visible=al>0; s.children.forEach(c=>c.material.opacity=al*(0.7+Math.sin(t*4)*0.3)); s.position.y=0.35+Math.sin(t*2)*0.06; }
  for(const [a,s] of R3.artM) if(!m.arts.includes(a)){ R3.level.remove(s); R3.artM.delete(a); }
  // трассеры
  let ti=0; for(const tr of G.tracers){ if(ti>=R3.tr.length) break; const l=R3.tr[ti++]; const arr=l.geometry.attributes.position.array; const y1=tr.p?1.4:1.38;
    arr.set([tr.x1*S3,tr.p?EYE-0.2:y1,tr.y1*S3,tr.x2*S3,y1,tr.y2*S3]); l.geometry.attributes.position.needsUpdate=true; l.material.opacity=Math.min(1,tr.life*14); l.visible=true; }
  for(;ti<R3.tr.length;ti++) R3.tr[ti].visible=false;
  // частицы
  const pa=R3.pts.geometry.attributes.position.array, ca=R3.pts.geometry.attributes.color.array; const col=new THREE.Color(); let n=0;
  for(const q of G.parts){ if(n>=500) break; if(q.h==null) q.h=q.col==='#ffaa44'||q.col==='#ff8a30'?0.3:1.1; q.h+=q.col==='#ffaa44'||q.col==='#ff8a30'?dt*0.8:-dt*1.5; pa.set([q.x*S3,Math.max(0.02,q.h),q.y*S3],n*3); col.set(q.col.startsWith('rgba')?'#cde':q.col); ca.set([col.r,col.g,col.b],n*3); n++; }
  R3.pts.geometry.setDrawRange(0,n); R3.pts.geometry.attributes.position.needsUpdate=true; R3.pts.geometry.attributes.color.needsUpdate=true;
  // декали
  if(R3.decN!==G.decals.length||G.decals.length>=260){ const d=new THREE.Object3D(); let k=0; const c2=new THREE.Color();
    for(const dc of G.decals){ if(k>=300) break; const r=dc.k==='pool'?dc.r*S3*2.2:dc.k==='blood'?dc.r*S3*3:dc.k==='scorch'?dc.r*S3*2.5:dc.k==='shell'?0.08:0.06;
      d.position.set(dc.x*S3,0.015+k*0.00002,dc.y*S3); d.rotation.set(0,dc.a||0,0); d.scale.set(r,1,dc.k==='shell'?r*0.4:r); d.updateMatrix(); R3.dec.setMatrixAt(k,d.matrix);
      c2.set(dc.k==='shell'?(dc.big?'#a02a20':'#c9a24a'):dc.k==='hole'||dc.k==='scorch'?'#100c08':(dc.col&&dc.col.startsWith('#')?dc.col:'#5a0808')); R3.dec.setColorAt(k,c2); k++; }
    R3.dec.count=k; R3.dec.instanceMatrix.needsUpdate=true; if(R3.dec.instanceColor) R3.dec.instanceColor.needsUpdate=true; R3.decN=G.decals.length; }
  // кольца и болты
  const rg=G.rings[0]; R3.ringM.visible=!!rg; if(rg){ R3.ringM.position.set(rg.x*S3,0.3,rg.y*S3); const s=rg.r*S3; R3.ringM.scale.set(s,s,s); R3.ringM.material.opacity=1-rg.r/rg.max; }
  R3.bolts.forEach((b,i)=>{ const o=G.bolts[i]; b.visible=!!o; if(o){ b.position.set(o.x*S3,0.3+Math.sin(o.life*4)*0.6,o.y*S3); b.rotation.y+=0.3; } });
  R3.grM.forEach((m2,i)=>{ const g=G.grens[i]; m2.visible=!!g; if(g){ m2.position.set(g.x*S3,g.h,g.y*S3); m2.rotation.x+=dt*8; } });
  const bm=G.booms[0]; R3.boomL.intensity=bm?bm.t*40:0; if(bm) R3.boomL.position.set(bm.x*S3,1.5,bm.y*S3);
  // дождь
  R3.rain.visible=out&&S.weather==='rain'; if(R3.rain.visible){ const a=R3.rainP; for(let i=0;i<a.length;i+=6){ a[i+1]-=dt*16; a[i+4]-=dt*16; if(a[i+4]<0){ const x=(Math.random()-0.5)*40, z=(Math.random()-0.5)*40, y=12+Math.random()*3; a.set([x,y,z,x-0.05,y-0.5,z],i); } } R3.rain.position.set(R3.cam.position.x,0,R3.cam.position.z); R3.rain.geometry.attributes.position.needsUpdate=true; }
  R3.r.render(R3.scene,R3.cam);
}

// ---------- 2D-оверлей поверх 3D ----------
function project(x,y,h){ const v=new THREE.Vector3(x*S3,h,y*S3).project(R3.cam); if(v.z>1) return null; return [(v.x*0.5+0.5)*cv.width,(-v.y*0.5+0.5)*cv.height]; }
function renderOverlay3D(){
  const c=ctx; c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height);
  if(!S||!G.map) return;
  c.drawImage(vg,0,0); if(CFG.quality==='high') drawGrain(c);
  if(G.emission&&G.emission.phase==='blast'){ c.fillStyle='rgba(255,200,180,'+(0.3+Math.sin(G.time*30)*0.2)+')'; c.fillRect(0,0,cv.width,cv.height); }
  if(G.psiRate>0||G.psiFx>0){ const k=Math.min(0.35,G.psiRate*0.04*(1-stats().psip)+G.psiFx*0.25); c.fillStyle='rgba(110,40,140,'+k+')'; c.fillRect(0,0,cv.width,cv.height); }
  if(S.rad>30){ c.fillStyle='rgba(120,140,20,'+Math.min(0.2,(S.rad-30)/300)+')'; c.fillRect(0,0,cv.width,cv.height); }
  if(G.hurtFlash>0){ const g=c.createRadialGradient(cv.width/2,cv.height/2,cv.height*0.3,cv.width/2,cv.height/2,cv.width*0.6); g.addColorStop(0,'rgba(160,0,0,0)'); g.addColorStop(1,'rgba(160,0,0,'+G.hurtFlash+')'); c.fillStyle=g; c.fillRect(0,0,cv.width,cv.height);
    if(G.hurtDir!=null){ const rel=angDiff(G.hurtDir,R3.yaw)-Math.PI/2; const cx=cv.width/2, cy=cv.height/2, R=Math.min(cx,cy)*0.55; c.fillStyle='rgba(255,40,40,'+G.hurtFlash+')'; c.save(); c.translate(cx+Math.cos(rel)*R,cy+Math.sin(rel)*R); c.rotate(rel); c.beginPath(); c.moveTo(16*DPR,0); c.lineTo(-6*DPR,-14*DPR); c.lineTo(-6*DPR,14*DPR); c.fill(); c.restore(); } }
  if(G.state!=='play'&&G.state!=='dialog') return;
  // подписи
  c.textAlign='center'; c.font=(11*DPR)+'px sans-serif';
  for(const e of G.ents){ const T=ET[e.type]; const d=dist(e,G.p); if(d>330) continue;
    if(e.name&&!hostile('player',e.fac)&&d<220){ const s=project(e.x,e.y,2.15); if(!s) continue; const tw=c.measureText(e.name).width; c.fillStyle='rgba(0,0,0,0.5)'; c.fillRect(s[0]-tw/2-4,s[1]-13*DPR,tw+8,16*DPR); c.fillStyle=e.trader?'#e8c860':'#bfe0a0'; c.fillText(e.name,s[0],s[1]); }
    else if(hostile('player',e.fac)&&e.hp<e.maxhp&&!T.boss&&(!T.invis||e.reveal>0)&&e.vis){ const s=project(e.x,e.y,T.body==='dog'?1.0:T.body==='boar'?1.6:2.1); if(!s) continue; const w=40*DPR; c.fillStyle='rgba(0,0,0,0.6)'; c.fillRect(s[0]-w/2,s[1],w,5*DPR); c.fillStyle='#c33'; c.fillRect(s[0]-w/2,s[1],w*Math.max(0,e.hp/e.maxhp),5*DPR); } }
  if(G.ads&&isScope()&&R3.adsK>0.8){ const r=Math.min(cv.width,cv.height)*0.46; c.save(); c.fillStyle='#000'; c.beginPath(); c.rect(0,0,cv.width,cv.height); c.moveTo(cv.width/2+r,cv.height/2); c.arc(cv.width/2,cv.height/2,r,0,Math.PI*2,true); c.closePath(); c.fill('evenodd');
    c.strokeStyle='rgba(0,0,0,0.9)'; c.lineWidth=2*DPR; c.beginPath(); c.moveTo(cv.width/2-r,cv.height/2); c.lineTo(cv.width/2+r,cv.height/2); c.moveTo(cv.width/2,cv.height/2-r*0.2); c.lineTo(cv.width/2,cv.height/2+r); c.stroke();
    c.strokeStyle='rgba(200,40,30,0.9)'; c.beginPath(); c.moveTo(cv.width/2,cv.height/2); c.lineTo(cv.width/2-6*DPR,cv.height/2+12*DPR); c.moveTo(cv.width/2,cv.height/2); c.lineTo(cv.width/2+6*DPR,cv.height/2+12*DPR); c.stroke();
    for(let i=1;i<5;i++){ c.fillStyle='#000'; c.fillRect(cv.width/2-(8-i)*DPR,cv.height/2+i*r*0.12,(16-2*i)*DPR,1.5*DPR); } c.restore(); }
  if(G.headshot>0){ c.fillStyle='rgba(255,90,60,'+Math.min(1,G.headshot*2)+')'; c.font='bold '+(13*DPR)+'px sans-serif'; c.textAlign='center'; c.fillText('В ГОЛОВУ',cv.width/2,cv.height/2-26*DPR); }
  if(S.bleed){ c.fillStyle='rgba(140,0,0,'+(0.12+Math.sin(G.time*4)*0.06)*S.bleed+')'; c.fillRect(0,cv.height-20*DPR,cv.width,20*DPR); }
  // прицел
  const w=curW(); const cx=cv.width/2, cy=cv.height/2; const spr=(w?w.spread:0.05)*(G.p.moving?1.35:1)*(G.ads?0.4:1)*(72/R3.cam.fov)*420*DPR+4*DPR; if(G.ads&&isScope()) {} else {
  c.strokeStyle='rgba(230,230,210,0.85)'; c.lineWidth=1.5*DPR; c.beginPath(); c.moveTo(cx-spr-8*DPR,cy); c.lineTo(cx-spr,cy); c.moveTo(cx+spr,cy); c.lineTo(cx+spr+8*DPR,cy); c.moveTo(cx,cy+spr); c.lineTo(cx,cy+spr+8*DPR); c.stroke();
  c.fillStyle='rgba(230,230,210,0.9)'; c.fillRect(cx-1*DPR,cy-1*DPR,2*DPR,2*DPR); }
  if(G.hitMark>0){ const k=8*DPR; c.strokeStyle='rgba(255,255,255,'+Math.min(1,G.hitMark*7)+')'; c.lineWidth=2*DPR; c.beginPath(); c.moveTo(cx-k,cy-k); c.lineTo(cx-k/2.5,cy-k/2.5); c.moveTo(cx+k,cy-k); c.lineTo(cx+k/2.5,cy-k/2.5); c.moveTo(cx-k,cy+k); c.lineTo(cx-k/2.5,cy+k/2.5); c.moveTo(cx+k,cy+k); c.lineTo(cx+k/2.5,cy+k/2.5); c.stroke(); }
  // компас-лента
  { const W2=Math.min(cv.width*0.42,380*DPR), x0=cx-W2/2, y0=8*DPR, H2=24*DPR, half=Math.PI*0.55;
    const gr=c.createLinearGradient(x0,0,x0+W2,0); gr.addColorStop(0,'rgba(10,12,8,0)'); gr.addColorStop(0.15,'rgba(10,12,8,0.62)'); gr.addColorStop(0.85,'rgba(10,12,8,0.62)'); gr.addColorStop(1,'rgba(10,12,8,0)'); c.fillStyle=gr; c.fillRect(x0,y0,W2,H2);
    c.save(); c.beginPath(); c.rect(x0,y0,W2,H2+20*DPR); c.clip();
    const toX=a=>{ const rel=angDiff(a,R3.yaw); return Math.abs(rel)<half?cx+rel/half*W2/2:null; };
    for(let k=0;k<72;k++){ const a=-Math.PI/2+k*Math.PI/36; const x=toX(a); if(x==null) continue; const major=k%18===0, mid=k%9===0; c.fillStyle=major?'#e6d8a0':'rgba(220,215,190,0.55)'; c.fillRect(x-0.5*DPR,y0+(major?2:mid?8:13)*DPR,1*DPR,(major?8:mid?6:3)*DPR);
      c.textAlign='center'; if(major){ c.font='bold '+(11*DPR)+'px sans-serif'; c.fillText(['С','В','Ю','З'][k/18],x,y0+21*DPR); } else if(mid){ c.font=(8*DPR)+'px sans-serif'; c.fillStyle='rgba(220,215,190,0.6)'; c.fillText(['СВ','ЮВ','ЮЗ','СЗ'][Math.floor(k/18)],x,y0+21*DPR); } }
    const mark=(tx,ty,col,label)=>{ const a=Math.atan2(ty-G.p.y,tx-G.p.x); const rel=angDiff(a,R3.yaw); const x=Math.abs(rel)<half?cx+rel/half*W2/2:(rel<0?x0+8*DPR:x0+W2-8*DPR); c.fillStyle=col; c.beginPath(); c.moveTo(x,y0+H2-2*DPR); c.lineTo(x-5*DPR,y0+H2-9*DPR); c.lineTo(x,y0+H2-16*DPR); c.lineTo(x+5*DPR,y0+H2-9*DPR); c.closePath(); c.fill(); if(label){ c.font='bold '+(10*DPR)+'px sans-serif'; c.textAlign='center'; c.fillText(label,x,y0+H2+12*DPR); } };
    if(S.tips) for(const k in S.tips){ const t=S.tips[k]; if(t.loc===S.loc&&!S.taken['s:'+k]) mark(t.x*TS+16,t.y*TS+16,'#ff8a3a'); }
    const tq=questTarget(); if(tq){ const d=Math.hypot(tq.x-G.p.x,tq.y-G.p.y); mark(tq.x,tq.y,'#ffcc33',Math.round(d*S3)+' м'+(tq.exit?' ›':'')); }
    c.restore(); c.fillStyle='#e6d8a0'; c.beginPath(); c.moveTo(cx,y0+H2+1*DPR); c.lineTo(cx-4*DPR,y0+H2+6*DPR); c.lineTo(cx+4*DPR,y0+H2+6*DPR); c.fill(); }
  { const tq=questTarget(); if(tq&&!(G.ads&&isScope())){ const sp=project(tq.x,tq.y,tq.exit?2.6:2.3); if(sp&&sp[0]>0&&sp[0]<cv.width&&sp[1]>40*DPR&&sp[1]<cv.height){ const d=Math.hypot(tq.x-G.p.x,tq.y-G.p.y)*S3; const k=0.6+0.4*Math.sin(G.time*3);
      c.fillStyle='rgba(255,204,51,'+(0.55+k*0.3)+')'; c.beginPath(); c.moveTo(sp[0],sp[1]+9*DPR); c.lineTo(sp[0]-7*DPR,sp[1]); c.lineTo(sp[0],sp[1]-9*DPR); c.lineTo(sp[0]+7*DPR,sp[1]); c.closePath(); c.fill();
      c.font='bold '+(11*DPR)+'px sans-serif'; c.textAlign='center'; c.fillStyle='rgba(0,0,0,0.6)'; c.fillText(Math.round(d)+' м',sp[0]+1,sp[1]+23*DPR); c.fillStyle='#ffe28a'; c.fillText(Math.round(d)+' м',sp[0],sp[1]+22*DPR); } } }
  drawRadar3D(c);
  if(IN.lstick){ const s=IN.lstick; c.strokeStyle='rgba(220,220,200,0.35)'; c.lineWidth=2*DPR; c.beginPath(); c.arc(s.ox*DPR,s.oy*DPR,52*DPR,0,7); c.stroke(); c.fillStyle='rgba(220,220,200,0.35)'; c.beginPath(); c.arc((s.ox+s.dx)*DPR,(s.oy+s.dy)*DPR,22*DPR,0,7); c.fill(); }
  drawBossBar(c);
}
function drawRadar3D(c){
  const R=Math.round(58*DPR), cx=cv.width-R-Math.round(12*DPR), cy=R+Math.round(46*DPR); const sc=0.11*DPR;
  c.save(); c.beginPath(); c.arc(cx,cy,R,0,7); c.clip(); c.fillStyle='#0d120c'; c.fillRect(cx-R,cy-R,R*2,R*2);
  c.translate(cx,cy); c.rotate(-R3.yaw-Math.PI/2);
  const k=sc*TS/3; c.globalAlpha=0.85; c.drawImage(G.mini,-(G.p.x/TS*3)*k,-(G.p.y/TS*3)*k,G.mini.width*k,G.mini.height*k); c.globalAlpha=1;
  const dot=(x,y,col,s)=>{ c.fillStyle=col; c.beginPath(); c.arc((x-G.p.x)*sc,(y-G.p.y)*sc,(s||2.4)*DPR,0,7); c.fill(); };
  for(const e of G.ents){ const T=ET[e.type]; if(T.invis&&e.reveal<=0) continue; if(dist(e,G.p)>R/sc) continue; const h=hostile('player',e.fac); if(h&&!e.vis&&e.target!==G.p) continue; dot(e.x,e.y,h?'#e33':e.trader?'#e8c860':'#6c6',e.dlg?3:2.2); }
  if(G.emission) for(const s of G.map.shelters){ c.strokeStyle='#5af'; c.lineWidth=2*DPR; c.strokeRect((s.x-G.p.x)*sc,(s.y-G.p.y)*sc,s.w*sc,s.h*sc); }
  if(S.tips) for(const k in S.tips){ const tt=S.tips[k]; if(tt.loc===S.loc&&!S.taken['s:'+k]){ let qx=(tt.x*TS+16-G.p.x)*sc, qy=(tt.y*TS+16-G.p.y)*sc; const d=Math.hypot(qx,qy), lim=R-6*DPR; if(d>lim){ qx*=lim/d; qy*=lim/d; } c.fillStyle='#ff8a3a'; c.fillRect(qx-3*DPR,qy-3*DPR,6*DPR,6*DPR); } }
  const t=questTarget(); if(t){ let qx=(t.x-G.p.x)*sc, qy=(t.y-G.p.y)*sc; const d=Math.hypot(qx,qy), lim=R-6*DPR; if(d>lim){ qx*=lim/d; qy*=lim/d; } c.fillStyle='#ffcc33'; c.beginPath(); c.arc(qx,qy,3.5*DPR,0,7); c.fill(); }
  c.restore();
  c.fillStyle='#fff'; c.beginPath(); c.moveTo(cx,cy-6*DPR); c.lineTo(cx-4*DPR,cy+4*DPR); c.lineTo(cx+4*DPR,cy+4*DPR); c.fill();
  c.strokeStyle='rgba(201,162,39,0.6)'; c.lineWidth=2*DPR; c.beginPath(); c.arc(cx,cy,R,0,7); c.stroke();
  const nx=-R3.yaw-Math.PI/2-Math.PI/2; c.fillStyle='#c9a227'; c.font='bold '+(10*DPR)+'px sans-serif'; c.textAlign='center'; c.fillText('С',cx+Math.cos(nx)*(R-8*DPR),cy+Math.sin(nx)*(R-8*DPR)+4*DPR);
  const DR=has('det2')?450:280; if(G.detDist<DR){ const k2=1-G.detDist/DR; c.fillStyle='rgba(0,0,0,0.6)'; c.fillRect(cx-R,cy+R+6*DPR,R*2,8*DPR); c.fillStyle=k2>0.7?'#6f6':k2>0.4?'#cc4':'#c84'; c.fillRect(cx-R,cy+R+6*DPR,R*2*k2,8*DPR); c.fillStyle='#ddd'; c.font=(9*DPR)+'px sans-serif'; c.fillText('ДЕТЕКТОР',cx,cy+R+26*DPR); }
}

// ---------- детали окружения ----------
function lumpy(geo,amt){ const pa=geo.attributes.position, v=new THREE.Vector3(); const seen=new Map();
  for(let i=0;i<pa.count;i++){ v.fromBufferAttribute(pa,i); const k=v.x.toFixed(3)+','+v.y.toFixed(3)+','+v.z.toFixed(3); let n=seen.get(k); if(n==null){ n=1+(Math.sin(v.x*4.1+v.y*2.3)*Math.cos(v.z*3.7-v.y)+Math.sin(v.x*9+v.z*7)*0.4)*amt; seen.set(k,n); } pa.setXYZ(i,v.x*n,v.y*(1+(n-1)*0.5),v.z*n); }
  geo.computeVertexNormals(); return geo; }
function gableGeo(x0,x1,z0,z1,y0,yr,alongX){ const P=[]; const q=(a,b,c,d)=>{ P.push(...a,...b,...c,...a,...c,...d); }; const t=(a,b,c)=>P.push(...a,...b,...c);
  if(alongX){ const zc=(z0+z1)/2; q([x0,y0,z0],[x1,y0,z0],[x1,yr,zc],[x0,yr,zc]); q([x1,y0,z1],[x0,y0,z1],[x0,yr,zc],[x1,yr,zc]); t([x0,y0,z1],[x0,y0,z0],[x0,yr,zc]); t([x1,y0,z0],[x1,y0,z1],[x1,yr,zc]); }
  else { const xc=(x0+x1)/2; q([x0,y0,z1],[x0,y0,z0],[xc,yr,z0],[xc,yr,z1]); q([x1,y0,z0],[x1,y0,z1],[xc,yr,z1],[xc,yr,z0]); t([x0,y0,z0],[x1,y0,z0],[xc,yr,z0]); t([x1,y0,z1],[x0,y0,z1],[xc,yr,z1]); }
  const g=new THREE.BufferGeometry(); const pos=new Float32Array(P); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); for(let i=0;i<pos.length/3;i++){ uv[i*2]=(alongX?pos[i*3]:pos[i*3+2])*0.5; uv[i*2+1]=(pos[i*3+1]*2+(alongX?pos[i*3+2]:pos[i*3]))*0.5; } g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return g; }
function addDetails(L,m,T16,r,inst,lists){
  if(!TEX.roof){ TEX.roof=mkTex(128,128,(g,w,h)=>{ g.fillStyle='#5a4a3e'; g.fillRect(0,0,w,h); for(let x=0;x<w;x+=8){ g.fillStyle='rgba(255,255,255,0.08)'; g.fillRect(x,0,3,h); g.fillStyle='rgba(0,0,0,0.25)'; g.fillRect(x+5,0,2,h); } for(let i=0;i<30;i++){ g.fillStyle='rgba(140,60,20,'+(0.2+Math.random()*0.3)+')'; g.beginPath(); g.arc(Math.random()*w,Math.random()*h,3+Math.random()*10,0,7); g.fill(); } });
    TEX.grass=mkTex(64,64,(g,w,h)=>{ g.clearRect(0,0,w,h); for(let i=0;i<26;i++){ const x=4+Math.random()*56; g.strokeStyle='rgba(255,255,255,'+(0.75+Math.random()*0.25)+')'; g.lineWidth=1.5+Math.random()*1.5; g.beginPath(); g.moveTo(x,64); g.quadraticCurveTo(x+(Math.random()-0.5)*10,40,x+(Math.random()-0.5)*16,8+Math.random()*24); g.stroke(); } }); }
  const village=(m.id==='cordon'||m.id==='swamp');
  // крыши и окна
  if(m.id!=='lab'){ const seen=new Set(); const roofM=new THREE.MeshLambertMaterial({map:TEX.roof,side:THREE.DoubleSide}); const flatM=new THREE.MeshLambertMaterial({map:TEX.concrete,color:0x8a8478});
    const win=[]; 
    for(const h of m.houses){ const key=h.x+','+h.y+','+h.w+','+h.h; if(seen.has(key)) continue; seen.add(key);
      let wall=0,tot=0; for(let i=h.x;i<h.x+h.w;i++){ tot+=2; if(SOLID.has(m.get(i,h.y))) wall++; if(SOLID.has(m.get(i,h.y+h.h-1))) wall++; } for(let j=h.y;j<h.y+h.h;j++){ tot+=2; if(SOLID.has(m.get(h.x,j))) wall++; if(SOLID.has(m.get(h.x+h.w-1,j))) wall++; }
      if(wall/tot<0.6) continue;
      const x0=h.x*T16, x1=(h.x+h.w)*T16, z0=h.y*T16, z1=(h.y+h.h)*T16;
      if(village&&h.w*h.h<=60){ const along=h.w>=h.h; const span=along?(z1-z0):(x1-x0); const gm=new THREE.Mesh(gableGeo(x0-0.3,x1+0.3,z0-0.3,z1+0.3,WALLH-0.05,WALLH+span*0.42,along),roofM); gm.castShadow=R3.shadows; gm.receiveShadow=true; gm.userData.own=1; L.add(gm); }
      else { const sl=new THREE.Mesh(new THREE.BoxGeometry(x1-x0+0.2,0.22,z1-z0+0.2),flatM); sl.position.set((x0+x1)/2,WALLH+0.11,(z0+z1)/2); sl.castShadow=R3.shadows; sl.receiveShadow=true; sl.userData.own=1; L.add(sl);
        const par=new THREE.Mesh(new THREE.BoxGeometry(x1-x0+0.25,0.35,0.15),flatM); for(const zz of [z0-0.05,z1+0.05]){ const pp=par.clone(); pp.position.set((x0+x1)/2,WALLH+0.35,zz); pp.userData.own=1; L.add(pp); } }
      const sides=[['n',h.y,0,Math.PI],['s',h.y+h.h-1,0,0]];
      for(let i=h.x+1;i<h.x+h.w-1;i++){ if((i-h.x)%2) continue; for(const [sd,j,_,ry] of sides){ if(m.get(i,j)!==T.WALL) continue; const nz=sd==='n'?-1:1; win.push([i*T16+T16/2,j*T16+T16/2,ry,0,nz]); } }
      for(let j=h.y+1;j<h.y+h.h-1;j++){ if((j-h.y)%2) continue; for(const [i,ry,nx] of [[h.x,-Math.PI/2,-1],[h.x+h.w-1,Math.PI/2,1]]){ if(m.get(i,j)!==T.WALL) continue; win.push([i*T16+T16/2,j*T16+T16/2,ry,nx,0]); } }
    }
    if(win.length){ const both=[]; for(const w of win){ both.push([w[0]+w[3]*0.81,w[1]+w[4]*0.81,w[2],w[3],w[4]]); both.push([w[0]-w[3]*0.81,w[1]-w[4]*0.81,w[2]+Math.PI,w[3],w[4]]); }
      inst(new THREE.BoxGeometry(0.95,1.05,0.06).translate(0,1.65,0),new THREE.MeshLambertMaterial({color:village?0x6a5a48:0x77736a}),both,(d,p)=>{ d.rotation.y=p[2]; },false);
      inst(new THREE.PlaneGeometry(0.8,0.9).translate(0,1.65,0.035),new THREE.MeshStandardMaterial({color:0x0c1214,roughness:0.15,metalness:0.6}),both,(d,p)=>{ d.rotation.y=p[2]; },false);
      inst(new THREE.BoxGeometry(0.05,0.9,0.03).translate(0,1.65,0.05),new THREE.MeshLambertMaterial({color:village?0x5a4a38:0x55524a}),both,(d,p)=>{ d.rotation.y=p[2]; },false); } }
  // трава
  if(CFG.quality!=='low'&&m.id!=='lab'&&m.id!=='station'){ const dens2=CFG.quality==='high'?1:0.45;
    const gl=[]; const dry=m.id==='junk'||m.id==='city';
    for(let y=1;y<m.h-1;y++) for(let x=1;x<m.w-1;x++){ const v=m.get(x,y); if(!(v===T.GRASS||v===T.GRASS2||(v===T.RUST&&r()<0.3)||(v===T.SWAMP&&r()<0.25))) continue; const n=v===T.GRASS?2:1; for(let k=0;k<n;k++) if(r()<dens2) gl.push([x*T16+r()*T16,y*T16+r()*T16,r(),r(),r()]); }
    const gg=new THREE.PlaneGeometry(0.9,0.42).translate(0,0.21,0); const gg2=gg.clone().rotateY(Math.PI/2); const P=new Parts(); const gm=new THREE.MeshLambertMaterial({map:TEX.grass,alphaTest:0.45,side:THREE.DoubleSide}); P.add(gg,gm); P.add(gg2,gm); const geo=P.build(false).children[0].geometry; { const na=geo.attributes.normal; for(let i=0;i<na.count;i++) na.setXYZ(i,0,1,0); }
    inst(geo,gm,gl,(d,p,c)=>{ d.rotation.y=p[2]*3; const s=0.5+p[3]*0.5; d.scale.set(s,s*(0.55+p[4]*0.45),s); if(dry) c.setHSL(0.11+p[3]*0.04,0.3,0.2+p[4]*0.08); else c.setHSL(0.2+p[3]*0.07,0.36,0.19+p[4]*0.08); return true; },false); }
  // ЛЭП вдоль дорог
  if(m.id==='cordon'||m.id==='junk'||m.id==='swamp'){ const poles=[]; for(let y=4;y<m.h-3;y+=8){ let rx=-1; for(let x=24;x<48;x++){ const v=m.get(x,y); if(v===T.DIRT||v===T.ASPH){ rx=x; break; } } if(rx<0) continue; const px=rx-2; if(SOLID.has(m.get(px,y))) continue; poles.push([px*T16+T16/2,y*T16+T16/2]); }
    const pm=new THREE.MeshLambertMaterial({map:TEX.bark,color:0x8a7a68}), bar=new THREE.MeshLambertMaterial({color:0x4a3a2a}), ins=new THREE.MeshLambertMaterial({color:0xb8c8c0});
    for(const [x,z] of poles){ const g=new THREE.Group(); g.position.set(x,0,z); const pl=mesh(new THREE.CylinderGeometry(0.09,0.13,8,8),pm,0,4,0); pl.rotation.z=(r()-0.5)*0.06; g.add(pl); g.add(mesh(boxG(0.12,0.12,1.8),bar,0,7.6,0)); for(const zz of [-0.8,0,0.8]) g.add(mesh(cyl(0.04,0.05,0.14,6),ins,0,7.75,zz,false)); g.userData.own=1; L.add(g); }
    const wp=[]; for(let i=0;i<poles.length-1;i++){ const a=poles[i], b=poles[i+1]; for(const zz of [-0.8,0,0.8]){ for(let k=0;k<8;k++){ const t0=k/8, t1=(k+1)/8; const sag=(t)=>7.8-Math.sin(t*Math.PI)*0.9; wp.push(a[0]+(b[0]-a[0])*t0,sag(t0),a[1]+(b[1]-a[1])*t0+zz,a[0]+(b[0]-a[0])*t1,sag(t1),a[1]+(b[1]-a[1])*t1+zz); } } }
    if(wp.length){ const wg=new THREE.BufferGeometry(); wg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(wp),3)); const wl=new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x1a1a1a})); wl.userData.own=1; L.add(wl); } }
  // бочки и шины у стен
  const br=[], ty=[]; for(let y=2;y<m.h-2;y++) for(let x=2;x<m.w-2;x++){ const v=m.get(x,y); if(SOLID.has(v)||v===T.SWAMP) continue; const nearW=SOLID.has(m.get(x+1,y))||SOLID.has(m.get(x-1,y))||SOLID.has(m.get(x,y+1))||SOLID.has(m.get(x,y-1)); if(!nearW) continue; const q=r(); if(q<0.025) br.push([x*T16+T16/2+(r()-0.5)*0.6,y*T16+T16/2+(r()-0.5)*0.6,r(),r(),r()]); else if(q<0.035&&m.id!=='lab') ty.push([x*T16+T16/2,y*T16+T16/2,r(),r(),r()]); }
  inst(new THREE.CylinderGeometry(0.29,0.29,0.88,14).translate(0,0.44,0),new THREE.MeshLambertMaterial({map:TEX.metal}),br,(d,p,c)=>{ if(p[2]<0.15){ d.rotation.z=Math.PI/2; d.position.y=0.29-0.44; } c.set(['#c8502a','#4a6a8a','#5a7a4a','#b8b0a0','#d0a030'][Math.floor(p[3]*5)]).multiplyScalar(1.3); return true; },true);
  inst(new THREE.TorusGeometry(0.3,0.11,8,16).rotateX(Math.PI/2).translate(0,0.11,0),new THREE.MeshLambertMaterial({color:0x1a1a1a}),ty,(d,p)=>{ d.rotation.y=p[2]*3; },false);
}

function r0Final(b,h,T){ h.fin={rx:h.g.rotation.x,rz:h.g.rotation.z,y:h.g.position.y}; h.g.rotation.x=0; h.g.rotation.z=0; h.g.position.y=0; if(h.knees) h.knees.forEach(k=>k.rotation.z=-0.4); }

// ---------- автоподстройка разрешения под FPS ----------
function perfTune(dt){ R3.pf=R3.pf||{t:0,n:0,acc:0,boot:0}; const P=R3.pf; P.t+=dt; P.n++; P.boot+=dt; if(P.t<2) return; const fps=P.n/P.t; P.t=0; P.n=0;
  let ds=R3.ds; if(fps<28) ds-=0.15; else if(fps<40) ds-=0.07; else if(fps>56) ds+=0.05; ds=Math.max(0.55,Math.min(1,ds));
  if(Math.abs(ds-R3.ds)>0.02){ R3.ds=ds; R3.r.setPixelRatio(R3.pr*ds); }
  if(P.boot>12&&!P.warned&&fps<22&&R3.ds<=0.56&&CFG.quality!=='low'){ P.warned=1; CFG.quality=CFG.quality==='high'?'medium':'low'; saveCfg(); UI.toast('Графика снижена','Чтобы игра шла плавнее, при следующем запуске включится пресет «'+(CFG.quality==='medium'?'Средняя':'Низкая')+'».'); }
  R3.fps=fps; }
