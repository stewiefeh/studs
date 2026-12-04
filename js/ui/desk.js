import { S } from "../state.js?v=5";
import { fmt, pct, escapeHtml } from "../util.js?v=5";
import { genreById } from "../sim/quality.js?v=5";
import { shipProject, applyShift, runSprint, artOf } from "../sim/tick.js?v=5";
import { clockString, dayProgress } from "../sim/live.js?v=5";
import { openCode, openBuild } from "./minigames.js?v=5";
import { iconHTML } from "./mosaic.js?v=5";
import { toast, confetti } from "./fx.js?v=5";
import { sfx } from "../audio.js?v=5";

function liveActive(g){ // display-only drift so "playing now" breathes between days
  const t=S.clock*0.13+g.id.length;
  return Math.max(0,Math.round(g.active*(1+0.05*Math.sin(t))));
}
export function renderDesk(root,ctx){
  const el=document.createElement("div");
  let html=`<h2 class="view-title">Your studio</h2>`;
  if(S.project){
    const p=S.project;
    const done=p.daysLeft<=0;
    const crewTxt=p.crew==="solo"?"solo":(p.crew==="junior"?"you + junior":"you + senior");
    const elapsed=S.day===0&&S.clock<9*60?0:(S.day-0); // days already billed
    const prog=Math.min(100,Math.max(0,Math.round(100*((p.daysTotal-p.daysLeft)+dayProgress())/p.daysTotal)));
    const shiftReady=p.shift&&!p.shift.used&&!done;
    const shiftDone=p.shift&&p.shift.used&&p.lastShift&&p.lastShift.day===S.day;
    html+=`<section class="panel panel-tint-yellow project-card">
      <div class="row">${iconHTML(p,true)}<div class="meta" style="min-width:0">
        <h3 class="h-display">${escapeHtml(p.name)}</h3>
        <div class="sub">${genreById(p.genreId).name}, ${escapeHtml(p.theme)}, ${done?"ready to ship":p.daysLeft+(p.daysLeft===1?" dev day left":" dev days left")}</div>
      </div></div>
      <div class="progress" style="margin-top:12px"><div class="fill" style="width:${prog}%"></div></div>
      <div class="live-line"><span>${done?"build complete":"dev day ends "+clockCountdown()}</span><span>${crewTxt}</span></div>
      <div class="alloc-bars">
        <div class="ab">Design ${Math.round(p.alloc.d*100)}%<i style="width:${Math.round(p.alloc.d*100)}%"></i></div>
        <div class="ab">Tech ${Math.round(p.alloc.t*100)}%<i style="width:${Math.round(p.alloc.t*100)}%"></i></div>
        <div class="ab">Content ${Math.round(p.alloc.c*100)}%<i style="width:${Math.round(p.alloc.c*100)}%"></i></div>
      </div>`;
    if(shiftReady){
      html+=`<div class="shift-box">
        <div class="section-h" style="margin:0 0 8px">Today's work session</div>
        <p style="font-size:13px;color:var(--muted);margin:0 0 10px">One shift a day. Do it well and the game comes out better.</p>
        <div class="update-row">
          <button class="btn btn-blue update-btn" id="shift-code"><span>Code sprint</span><small>fix bugs against the clock</small></button>
          <button class="btn btn-yellow update-btn" id="shift-build"><span>Build the set</span><small>match the blueprint</small></button>
        </div>
      </div>`;
    } else if(shiftDone){
      html+=`<div class="live-line"><span>shift done: +${Math.round((p.lastShift.score/100)*21)} craft</span><span>${clockString()}</span></div>`;
    }
    if(done){
      html+=`<div class="update-row" style="margin-top:12px">
        ${!p.sprint.done?`<button class="btn btn-yellow update-btn" id="sprint-btn"><span>Final sprint</span><small>a strong last day buys a bigger launch</small></button>`:`<div class="chip">final sprint: ${p.sprint.score}/100</div>`}
        <button class="btn btn-red" id="ship-btn" style="flex:1">Ship it</button>
      </div>`;
    }
    html+=`</section>`;
  } else {
    html+=`<div class="empty" style="margin-bottom:14px">Nothing in development. Hit + New game below and make something.</div>`;
  }
  html+=`<div class="section-h">Your games</div>`;
  if(S.games.length===0){
    html+=`<div class="empty">Nothing shipped yet. Your first game is a couple of taps away.</div>`;
  } else {
    for(const g of S.games){
      html+=`<article class="game-card" data-id="${g.id}" role="button" tabindex="0">
        ${iconHTML(g,true)}
        <div class="meta" style="min-width:0"><h3>${escapeHtml(g.name)}</h3><div class="sub">${genreById(g.genreId).name}, ${escapeHtml(g.theme)}, day ${Math.max(0,S.day-g.releaseDay)}</div></div>
        <div class="nums"><span>${pct(g.ratio)} up</span><span>${fmt(liveActive(g))} playing</span><span>${fmt(g.earned)} studs</span></div>
      </article>`;
    }
  }
  el.innerHTML=html;
  root.replaceChildren(el);
  const sc=el.querySelector("#shift-code"), sb=el.querySelector("#shift-build");
  if(sc) sc.addEventListener("click",()=>{ sfx.click(); openCode(score=>{ const r=applyShift("code",score); if(r) toast("Code sprint: +"+r.bonus+" craft, +"+r.studs+" studs","good"); ctx.refresh(); }); });
  if(sb) sb.addEventListener("click",()=>{ sfx.click(); openBuild(score=>{ const r=applyShift("build",score); if(r) toast("Set built: +"+r.bonus+" craft, +"+r.studs+" studs","good"); ctx.refresh(); }); });
  const sp=el.querySelector("#sprint-btn");
  if(sp) sp.addEventListener("click",()=>{ sfx.click(); const mg=Math.random()<0.5?openCode:openBuild; mg(score=>{ runSprint(score); toast("Final sprint: "+score+"/100. The launch wave will feel it.","good"); ctx.refresh(); }); });
  const ship=el.querySelector("#ship-btn");
  if(ship) ship.addEventListener("click",()=>{
    const g=shipProject();
    if(g){ sfx.fanfare(); confetti(); toast(g.name+" is live!","good"); ctx.go("game",g.id); }
  });
  el.querySelectorAll(".game-card").forEach(c=>{
    const open=()=>{ sfx.click(); ctx.go("game",c.dataset.id); };
    c.addEventListener("click",open);
    c.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); open(); } });
  });
}
function clockCountdown(){
  const left=(1440-S.clock)/1440*30/S.speed; // real seconds until the dev day rolls
  const s=Math.max(1,Math.round(left));
  return s>=60?Math.ceil(s/60)+"m":"0:"+String(s).padStart(2,"0");
}
