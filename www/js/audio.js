'use strict';
const SND = (()=>{
  let ac=null, rainN=null, master=null, noiseBuf=null, amb=null, ambGain=null, siren=null, on=true;
  function init(){
    if(ac) { if(ac.state==='suspended') ac.resume(); return; }
    try { ac=new (window.AudioContext||window.webkitAudioContext)(); } catch(e){ return; }
    master=ac.createGain(); master.gain.value=0.7; master.connect(ac.destination);
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
    const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  }
  function noise(dur,freq,q,vol,type,when){
    if(!ac||!on) return; const t=(when||ac.currentTime);
    const s=ac.createBufferSource(); s.buffer=noiseBuf; s.playbackRate.value=0.8+Math.random()*0.4;
    const f=ac.createBiquadFilter(); f.type=type||'lowpass'; f.frequency.value=freq; f.Q.value=q||1;
    const g=ac.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t,Math.random()*1.5); s.stop(t+dur+0.05);
  }
  function tone(freq,dur,vol,type,slide,when){
    if(!ac||!on) return; const t=(when||ac.currentTime);
    const o=ac.createOscillator(); o.type=type||'sine'; o.frequency.setValueAtTime(freq,t);
    if(slide) o.frequency.exponentialRampToValueAtTime(slide,t+dur);
    const g=ac.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05);
  }
  const shots={
    pistol:()=>{ noise(0.18,2500,0.7,0.5); tone(160,0.08,0.3,'square',60); },
    shotgun:()=>{ noise(0.35,1600,0.6,0.8); tone(90,0.15,0.5,'square',40); },
    rifle:()=>{ noise(0.15,3000,0.7,0.45); tone(130,0.06,0.3,'square',50); },
    silenced:()=>{ noise(0.08,1200,2,0.35,'bandpass'); },
    sniper:()=>{ noise(0.5,2000,0.5,0.9); tone(70,0.25,0.5,'sawtooth',35); },
    heavy:()=>{ noise(0.18,2200,0.7,0.55); tone(100,0.08,0.4,'square',45); },
  };
  return {
    init, get ac(){return ac;},
    toggle(){ on=!on; if(master) master.gain.value=on?0.7:0; return on; },
    shot(type,dist){ if(!ac) return; const v=dist?Math.max(0.08,1-dist/900):1; const m=master.gain.value; master.gain.value=m*v; (shots[type]||shots.pistol)(); master.gain.value=m; },
    hit(){ noise(0.08,800,1,0.35); },
    hurt(){ tone(220,0.15,0.25,'sawtooth',110); noise(0.1,600,1,0.3); },
    spark(){ noise(0.05,5000,2,0.15,'highpass'); },
    click(){ tone(900,0.03,0.1,'square'); },
    empty(){ tone(1400,0.03,0.12,'square'); },
    reload(){ tone(500,0.05,0.15,'square'); setTimeout(()=>tone(700,0.05,0.15,'square'),250); },
    geiger(){ noise(0.012,4000,1,0.35,'highpass'); },
    beep(f){ tone(f||1200,0.06,0.12,'sine'); },
    growl(){ tone(90+Math.random()*30,0.4,0.25,'sawtooth',60); noise(0.3,400,2,0.2,'bandpass'); },
    bark(){ tone(380,0.09,0.25,'sawtooth',250); setTimeout(()=>tone(360,0.08,0.22,'sawtooth',240),130); },
    squeal(){ tone(600,0.25,0.2,'sawtooth',300); },
    shadeHiss(){ noise(0.6,3000,4,0.18,'bandpass'); tone(1800,0.5,0.04,'sine',600); },
    boom(){ noise(1.2,300,0.7,1.0); tone(50,1.0,0.6,'sine',25); },
    zap(){ noise(0.3,6000,3,0.4,'bandpass'); tone(80,0.3,0.3,'sawtooth',40); },
    fire(){ noise(1.0,900,0.5,0.5); },
    grav(){ tone(60,0.8,0.5,'sine',30); noise(0.5,200,1,0.4); },
    acid(){ noise(0.2,2500,6,0.08,'bandpass'); },
    pickup(){ tone(660,0.07,0.15,'triangle'); setTimeout(()=>tone(990,0.08,0.15,'triangle'),70); },
    money(){ tone(1300,0.05,0.12,'triangle'); setTimeout(()=>tone(1700,0.07,0.12,'triangle'),60); },
    quest(){ [523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,0.25,0.15,'triangle'),i*120)); },
    psi(){ tone(40+Math.random()*20,1.5,0.35,'sine',30); tone(3000,0.8,0.03,'sine',2500); },
    step(){ noise(0.05,500,1,0.04); },
    bolt(){ tone(1500,0.04,0.1,'triangle'); },
    // гитара у костра — простая собственная мелодия (щипок)
    pluck(f,when,vol){ if(!ac||!on) return; const t=when; const o=ac.createOscillator(), o2=ac.createOscillator(); o.type='triangle'; o2.type='sine'; o.frequency.value=f; o2.frequency.value=f*2;
      const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(vol,t+0.01); g.gain.exponentialRampToValueAtTime(0.0005,t+1.6);
      const g2=ac.createGain(); g2.gain.value=0.25; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master); o.start(t); o2.start(t); o.stop(t+1.7); o2.stop(t+1.7); },
    guitarBar(bar,vol){ if(!ac) return; // аккорды: Em C G D (перебор)
      const ch=[[82.4,123.5,164.8,196,246.9],[130.8,164.8,196,261.6,329.6],[98,146.8,196,246.9,293.7],[146.8,185,220,293.7,370]][bar%4];
      const pat=[0,2,3,4,3,2,1,3]; const t0=ac.currentTime+0.05;
      pat.forEach((k,i)=>this.pluck(ch[k],t0+i*0.27,vol*(i===0?1.3:0.8))); },
    ambient(kind){ if(!ac) return; if(amb){ try{amb.stop();}catch(e){} amb=null; }
      const s=ac.createBufferSource(); s.buffer=noiseBuf; s.loop=true;
      const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value= kind==='lab'?180: kind==='swamp'?500: kind==='station'?220: 350;
      const lfo=ac.createOscillator(); lfo.frequency.value=0.07; const lg=ac.createGain(); lg.gain.value=kind==='lab'?40:200; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      ambGain=ac.createGain(); ambGain.gain.value= kind==='lab'?0.25:0.16;
      s.connect(f); f.connect(ambGain); ambGain.connect(master); s.start(); amb=s; },
    howl(){ const t=ac&&ac.currentTime; if(!t) return; const o=ac.createOscillator(); o.type='sine'; o.frequency.setValueAtTime(380,t); o.frequency.linearRampToValueAtTime(620,t+0.8); o.frequency.linearRampToValueAtTime(300,t+2.2);
      const g=ac.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(0.05,t+0.4); g.gain.exponentialRampToValueAtTime(0.001,t+2.4); const f=ac.createBiquadFilter(); f.frequency.value=900; o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t+2.5); },
    creak(){ tone(120+Math.random()*60,1.2,0.06,'sawtooth',80); noise(0.8,300,8,0.05,'bandpass'); },
    crow(){ for(let i=0;i<2+Math.floor(Math.random()*2);i++) setTimeout(()=>{ tone(700,0.18,0.05,'sawtooth',500); noise(0.15,1500,3,0.04,'bandpass'); },i*350); },
    gust(){ noise(2.5,600,0.6,0.12); },
    drip(){ tone(1800+Math.random()*600,0.08,0.05,'sine',900); },
    hum(){ tone(55,2.5,0.06,'sine',50); },
    rain(onoff){ if(!ac) return; if(onoff&&!rainN){ const s=ac.createBufferSource(); s.buffer=noiseBuf; s.loop=true; const f=ac.createBiquadFilter(); f.type='highpass'; f.frequency.value=1800; const g=ac.createGain(); g.gain.value=0.07; s.connect(f); f.connect(g); g.connect(master); s.start(); rainN=s; }
      else if(!onoff&&rainN){ try{rainN.stop();}catch(e){} rainN=null; } },
    siren(onoff){ if(!ac) return; if(onoff&&!siren){ const o=ac.createOscillator(); o.type='sawtooth'; const l=ac.createOscillator(); l.frequency.value=0.25; const lg=ac.createGain(); lg.gain.value=180; l.connect(lg); lg.connect(o.frequency); o.frequency.value=520;
        const g=ac.createGain(); g.gain.value=0.06; const f=ac.createBiquadFilter(); f.frequency.value=1500; o.connect(f); f.connect(g); g.connect(master); o.start(); l.start(); siren={o,l}; }
      else if(!onoff&&siren){ siren.o.stop(); siren.l.stop(); siren=null; } },
  };
})();
