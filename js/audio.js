// Studs audio: real sampled instruments (marimba, glass bells, pads) instead of chip beeps.
let ctx=null, muted=false;
try{ muted=localStorage.getItem("studs.muted")==="1"; }catch(e){}
function ensure(){
  if(!ctx){ try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  if(ctx&&ctx.state==="suspended") ctx.resume();
  return ctx;
}
const cache={};
async function sample(name){
  if(cache[name]) return cache[name];
  const c=ensure(); if(!c) return null;
  try{
    const res=await fetch("audio/"+name+".wav");
    if(!res.ok) throw new Error("no sample");
    const buf=await c.decodeAudioData(await res.arrayBuffer());
    cache[name]=buf; return buf;
  }catch(e){ return null; }
}
function tone(freq,dur,type="sine",vol=0.06,when=0){ // fallback only
  const c=ensure(); if(!c) return;
  const o=c.createOscillator(), g=c.createGain();
  o.type=type; o.frequency.value=freq;
  o.connect(g); g.connect(c.destination);
  const t=c.currentTime+when;
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.start(t); o.stop(t+dur+0.02);
}
function play(name,vol=0.9){
  const c=ensure(); if(!c||muted) return;
  sample(name).then(b=>{
    if(!b){ fallback(name,vol); return; }
    const s=c.createBufferSource(); s.buffer=b;
    const g=c.createGain(); g.gain.value=vol;
    s.connect(g); g.connect(c.destination); s.start();
  });
}
function fallback(name,vol){
  if(name==="click") tone(520,0.07);
  else if(name==="snap") tone(240,0.09,"triangle",0.09*vol);
  else if(name==="good") tone(880,0.12,"sine",0.07*vol);
  else if(name==="bad") tone(220,0.16,"sawtooth",0.05*vol);
  else if(name==="fanfare") [523,659,784,1046].forEach((f,i)=>tone(f,0.18,"triangle",0.08,i*0.09));
  else if(name==="sad"){ tone(196,0.3,"sawtooth",0.05); tone(147,0.35,"sawtooth",0.05,0.18); }
  else if(name==="cash"){ tone(1319,0.15,"sine",0.06); tone(1760,0.2,"sine",0.05,0.09); }
  else if(name==="whoosh") tone(300,0.25,"sine",0.04);
}
export const sfx={
  click(){ play("click",0.5); },
  snap(){ play("snap",0.85); },
  ping(up){ up? play("good",0.8) : play("bad",0.85); },
  fanfare(){ play("fanfare",0.95); },
  sad(){ play("sad",0.85); },
  cash(){ play("cash",0.7); },
  whoosh(){ play("whoosh",0.65); }
};
let musicSrc=null, musicGain=null;
export function music(on){
  const c=ensure(); if(!c) return;
  if(on&&!musicSrc&&!muted){
    sample("music").then(b=>{
      if(!b||!ctx||musicSrc) return;
      musicSrc=ctx.createBufferSource();
      musicSrc.buffer=b; musicSrc.loop=true;
      musicGain=ctx.createGain(); musicGain.gain.value=0.0;
      musicSrc.connect(musicGain); musicGain.connect(ctx.destination);
      musicSrc.start();
      musicGain.gain.linearRampToValueAtTime(0.16,ctx.currentTime+2);
    });
  }
  if(!on&&musicSrc){
    try{
      musicGain.gain.linearRampToValueAtTime(0.0001,ctx.currentTime+0.4);
      const s=musicSrc; setTimeout(()=>{ try{s.stop();}catch(e){} },450);
    }catch(e){}
    musicSrc=null; musicGain=null;
  }
}
export function isMuted(){ return muted; }
export function setMuted(m){
  muted=m;
  try{ localStorage.setItem("studs.muted",m?"1":"0"); }catch(e){}
  if(m) music(false);
}
document.addEventListener("pointerdown",function once(){
  ensure();
  if(!muted) music(true);
  document.removeEventListener("pointerdown",once);
});
