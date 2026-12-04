import { S, load, save } from "./state.js?v=4";
import { advanceDay } from "./sim/tick.js?v=4";
import { renderDesk } from "./ui/desk.js?v=4";
import { renderMake } from "./ui/make.js?v=4";
import { renderGame } from "./ui/game.js?v=4";
import { renderDiscover } from "./ui/discover.js?v=4";
import { toast, shake } from "./ui/fx.js?v=4";
import { sfx, music, isMuted, setMuted } from "./audio.js?v=4";
import { DAY_NAMES } from "./data.js?v=4";
import { fmt, rollUp } from "./util.js?v=4";

load();
const view=document.getElementById("view");
const studsEl=document.getElementById("studs-count");
const datePill=document.getElementById("date-pill");
let current={name:"desk",param:null};

function updateTopbar(){
  rollUp(studsEl,S.studs);
  datePill.textContent="Week "+(Math.floor(S.day/7)+1)+", "+DAY_NAMES[S.day%7];
}
function ctx(){
  return {
    go:(name,param)=>{ current={name,param}; const sndBtn=document.getElementById("snd-toggle");
function paintSnd(){ sndBtn.textContent=isMuted()?"\u{1F507}":"\u{1F50A}"; sndBtn.classList.toggle("snd-off",isMuted()); }
sndBtn.addEventListener("click",()=>{
  setMuted(!isMuted());
  paintSnd();
  if(!isMuted()){ music(true); sfx.click(); }
});
paintSnd();
refresh(); window.scrollTo(0,0); },
    refresh
  };
}
function refresh(){
  updateTopbar();
  if(current.name==="desk") renderDesk(view,ctx());
  else if(current.name==="make") renderMake(view,ctx());
  else if(current.name==="game") renderGame(view,ctx(),current.param);
  else if(current.name==="discover") renderDiscover(view,ctx());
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
document.getElementById("btn-day").addEventListener("click",()=>{
  const evs=advanceDay();
  let players=0,ups=0,downs=0;
  for(const e of evs){
    if(e.type==="ratings"){ players+=e.players; ups+=e.up; downs+=e.down; }
    if(e.type==="devdone"){ toast(e.name+" is ready to ship!","good"); sfx.fanfare(); }
    if(e.type==="broke"){ toast("Out of studs: dev is paused on "+e.name+". Ship or earn first.","bad"); sfx.sad(); }
  }
  const tot=ups+downs;
  if(tot>0){
    toast("Day done: "+fmt(players)+" players, "+tot+" new ratings ("+Math.round(100*ups/tot)+"% up)");
    sfx.ping(ups/tot>=0.5);
    if(players>0) sfx.cash();
    if(ups/tot<0.4) shake();
  } else {
    toast("A quiet day.");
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
});
const sndBtn=document.getElementById("snd-toggle");
function paintSnd(){ sndBtn.textContent=isMuted()?"\u{1F507}":"\u{1F50A}"; sndBtn.classList.toggle("snd-off",isMuted()); }
sndBtn.addEventListener("click",()=>{
  setMuted(!isMuted());
  paintSnd();
  if(!isMuted()){ music(true); sfx.click(); }
});
paintSnd();
refresh();
