let ctx=null;
function ensure(){
  if(!ctx){ try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
  if(ctx&&ctx.state==="suspended") ctx.resume();
  return ctx;
}
function tone(freq,dur,type="square",vol=0.06,when=0){
  const c=ensure(); if(!c) return;
  const o=c.createOscillator(), g=c.createGain();
  o.type=type;
  o.frequency.value=freq*(1+(Math.random()*0.06-0.03));
  o.connect(g); g.connect(c.destination);
  const t=c.currentTime+when;
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.start(t); o.stop(t+dur+0.02);
}
export const sfx={
  click(){ tone(520,0.07); },
  snap(){ tone(240,0.09,"triangle",0.09); tone(480,0.06,"square",0.05,0.04); },
  ping(up){ if(up) tone(880,0.12,"sine",0.07); else tone(220,0.16,"sawtooth",0.05); },
  fanfare(){ [523,659,784,1046].forEach((f,i)=>tone(f,0.18,"triangle",0.08,i*0.09)); },
  sad(){ tone(196,0.3,"sawtooth",0.05); tone(147,0.35,"sawtooth",0.05,0.18); }
};
document.addEventListener("pointerdown",ensure,{once:true});
