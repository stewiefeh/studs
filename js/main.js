import { S, load, save } from "./state.js?v=5";
import { renderDesk } from "./ui/desk.js?v=5";
import { renderMake } from "./ui/make.js?v=5";
import { renderGame, tickLive } from "./ui/game.js?v=5";
import { renderDiscover } from "./ui/discover.js?v=5";
import { toast, shake } from "./ui/fx.js?v=5";
import { sfx, music, isMuted, setMuted } from "./audio.js?v=5";
import { DAY_NAMES } from "./data.js?v=5";
import { fmt } from "./util.js?v=5";
import { start as startClock, setSpeed, setFrozen, SPEEDS, clockString } from "./sim/live.js?v=5";
import { isMinigameOpen } from "./ui/minigames.js?v=5";

load();
const view=document.getElementById("view");
const studsEl=document.getElementById("studs-count");
const datePill=document.getElementById("date-pill");
const timePill=document.getElementById("time-pill");
let current={name:"desk",param:null};

function hud(){
  studsEl.textContent=fmt(S.studs);
  datePill.textContent="Week "+(Math.floor(S.day/7)+1)+", "+DAY_NAMES[S.day%7];
  if(timePill) timePill.textContent=clockString();
}
function ctx(){
  return {
    go:(name,param)=>{ current={name,param};
      setFrozen(name==="make");      // studio time is yours while you plan
      refresh(); window.scrollTo(0,0); },
    refresh
  };
}
function refresh(){
  hud();
  if(current.name==="desk") renderDesk(view,ctx());
  else if(current.name==="make") renderMake(view,ctx());
  else if(current.name==="game") renderGame(view,ctx(),current.param);
  else if(current.name==="discover") renderDiscover(view,ctx());
}
function onDay(evs){
  let players=0,ups=0,downs=0;
  for(const e of evs){
    if(e.type==="ratings"){ players+=e.players; ups+=e.up; downs+=e.down; }
    if(e.type==="devdone"){ toast(e.name+" is ready to ship!","good"); sfx.fanfare(); }
    if(e.type==="broke"){ toast("Out of studs: dev is paused on "+e.name+". Ship or earn first.","bad"); sfx.sad(); }
    if(e.type==="trend"){ toast("Theme wave: "+e.theme+" games are pulling big numbers this week.","good"); sfx.whoosh(); }
    if(e.type==="trendend"){ toast("The "+e.theme+" wave cooled off."); }
    if(e.type==="algo"){ toast("Platform update: fresh games get extra chart weight for 3 days.","good"); sfx.whoosh(); }
    if(e.type==="algoend"){ toast("The platform update rolled back."); }
  }
  const tot=ups+downs;
  if(tot>0){
    toast("Day done: "+fmt(players)+" players, "+tot+" new ratings ("+Math.round(100*ups/tot)+"% up)");
    sfx.ping(ups/tot>=0.5);
    if(players>0) sfx.cash();
    if(ups/tot<0.4) shake();
  }
  refresh();
}
document.getElementById("btn-new").addEventListener("click",()=>{
  sfx.click();
  if(S.project){ toast("One project at a time. Ship this one first.","bad"); return; }
  ctx().go("make");
});
document.getElementById("btn-discover").addEventListener("click",()=>{
  sfx.click();
  ctx().go("discover");
});
document.getElementById("btn-desk").addEventListener("click",()=>{
  sfx.click();
  ctx().go("desk");
});
const segEl=document.getElementById("speed-seg");
if(segEl){
  function paintSpeed(){
    segEl.querySelectorAll("button").forEach(b=>{
      const v=Number(b.dataset.speed);
      b.classList.toggle("on",v===S.speed);
      b.setAttribute("aria-pressed",String(v===S.speed));
    });
  }
  segEl.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
    setSpeed(Number(b.dataset.speed));
    sfx.click();
    paintSpeed();
  }));
  paintSpeed();
}
const sndBtn=document.getElementById("snd-toggle");
function paintSnd(){ sndBtn.textContent=isMuted()?"\u{1F507}":"\u{1F50A}"; sndBtn.classList.toggle("snd-off",isMuted()); }
sndBtn.addEventListener("click",()=>{
  setMuted(!isMuted());
  paintSnd();
  if(!isMuted()){ music(true); sfx.click(); }
});
paintSnd();
refresh();
startClock({onDay,onTick:(rolled)=>{ if(isMinigameOpen()) return; hud(); if(rolled) refresh(); else tickLive(); }});
