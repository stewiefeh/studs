// The studio clock runs live. Days advance on their own; you choose the speed.
import { S, save } from "../state.js?v=5";
import { fmt } from "../util.js?v=5";
import { advanceDay } from "./tick.js?v=5";

export const DAY_SEC=45;                 // real seconds per game day at 1x
export const SPEEDS=[1,2,5,8];
let last=0, frozen=false, onDayCb=null, onTickCb=null;

function fmtClock(min){
  const h24=Math.floor(min/60)%24, m=Math.floor(min%60);
  const ampm=h24<12?"AM":"PM";
  let h=h24%12; if(h===0) h=12;
  return h+":"+String(m).padStart(2,"0")+" "+ampm;
}
export function clockString(){ return fmtClock(S.clock); }
// The platform's daily rhythm: quiet overnight, a morning bump, a lunch bump,
// and a big evening peak after school. Weekends run busier (Saturday most).
export function hourFactor(min){
  const h=(min/60)%24;
  const bump=(c,w,a)=>a*Math.exp(-((h-c)*(h-c))/w);
  return Math.max(0.18,
    0.28 + bump(8.5,4,0.22) + bump(12.5,3,0.30) + bump(19.5,7,0.95));
}
export function weekendMul(dow){ return dow===6?1.25 : dow===0?1.15 : 1; }
function phase(seed){ // stable 0..2pi per game, so each title wobbles on its own beat
  let n=0; const s=String(seed||"x");
  for(let i=0;i<s.length;i++) n=(n*31+s.charCodeAt(i))>>>0;
  return (n%1000)/1000*6.283;
}
// 48-step cumulative table of the day curve, for "earned so far today".
const CDFW=[];
(()=>{ const w=[]; for(let i=0;i<48;i++) w.push(hourFactor((i+0.5)/48*1440));
  let acc=0; for(const v of w){ acc+=v; CDFW.push(acc); } for(let i=0;i<48;i++) CDFW[i]/=acc; })();
export function dayCDF(min){
  const x=Math.max(0,Math.min(1440,min))/1440*48-0.5;
  const i=Math.max(0,Math.min(46,Math.floor(x))), f=Math.max(0,Math.min(1,x-i));
  return CDFW[i]+(CDFW[i+1]-CDFW[i])*f;
}
export function liveNow(base,seed){ // "playing now": the day average reshaped by the hour
  const b=base||0;
  const wobble=1+0.05*Math.sin(S.clock*0.35+phase(seed));
  return Math.max(1,Math.round(b*hourFactor(S.clock)*weekendMul(S.day)*wobble));
}
export function liveActive(g){ return liveNow(g.active||0,g.id); }
export function earnedNow(g){ // lifetime studs plus today's revenue accrued so far
  const rev=g.lastRev?Object.values(g.lastRev).reduce((a,b)=>a+(b||0),0):0;
  return Math.round((g.earned||0)+rev*dayCDF(S.clock));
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
