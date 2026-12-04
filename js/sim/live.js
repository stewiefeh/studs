// The studio clock runs live. Days advance on their own; you choose the speed.
import { S, save } from "../state.js?v=5";
import { fmt } from "../util.js?v=5";
import { advanceDay } from "./tick.js?v=5";

export const DAY_SEC=30;                 // real seconds per game day at 1x
export const SPEEDS=[1,2,5,8];
let last=0, frozen=false, onDayCb=null, onTickCb=null;

function fmtClock(min){
  const h24=Math.floor(min/60)%24, m=Math.floor(min%60);
  const ampm=h24<12?"AM":"PM";
  let h=h24%12; if(h===0) h=12;
  return h+":"+String(m).padStart(2,"0")+" "+ampm;
}
export function clockString(){ return fmtClock(S.clock); }
export function liveActive(g){ // display-only drift so "playing now" breathes between days
  const t=S.clock*0.13+String(g.id||"").length;
  return Math.max(0,Math.round((g.active||0)*(1+0.05*Math.sin(t))));
}
export function dayProgress(){ return S.clock/1440; }
export function setFrozen(v){ frozen=!!v; }
export function isFrozen(){ return frozen||document.hidden; }
export function setSpeed(n){
  if(SPEEDS.indexOf(n)<0) return;
  S.speed=n; save();
  if(onTickCb) onTickCb();
}
export function speed(){ return S.speed; }
function step(t){
  const dt=Math.min(0.25,(t-last)/1000);
  last=t;
  if(!frozen&&!document.hidden){
    S.clock+=dt*(1440/DAY_SEC)*S.speed;
    let rolled=0;
    while(S.clock>=1440&&rolled<3){
      S.clock-=1440;
      const evs=advanceDay();
      if(onDayCb) onDayCb(evs);
      rolled++;
    }
    if(rolled>0&&onTickCb) onTickCb();
    else if(onTickCb) onTickCb(false);
  }
  requestAnimationFrame(step);
}
export function start(cb){
  onDayCb=cb.onDay||null;
  onTickCb=cb.onTick||null;
  last=performance.now();
  requestAnimationFrame(step);
}
