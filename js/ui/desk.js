import { S } from "../state.js?v=4";
import { fmt, pct, escapeHtml } from "../util.js?v=4";
import { genreById } from "../sim/quality.js?v=4";
import { shipProject } from "../sim/tick.js?v=4";
import { mosaicHTML } from "./mosaic.js?v=4";
import { toast, confetti } from "./fx.js?v=4";
import { sfx } from "../audio.js?v=4";

export function renderDesk(root,ctx){
  const el=document.createElement("div");
  let html=`<h2 class="view-title">Your studio</h2>`;
  if(S.project){
    const p=S.project;
    const done=p.daysLeft<=0;
    const prog=p.daysTotal>0?Math.min(100,Math.round(100*(1-Math.max(0,p.daysLeft)/p.daysTotal))):100;
    html+=`<section class="panel panel-tint-yellow project-card">
      <div class="row">${mosaicHTML(p.name+p.genreId,true)}<div class="meta" style="min-width:0">
        <h3 class="h-display">${escapeHtml(p.name)}</h3>
        <div class="sub">${genreById(p.genreId).name}, ${escapeHtml(p.theme)}, ${done?"ready to ship":p.daysLeft+(p.daysLeft===1?" dev day left":" dev days left")}</div>
      </div></div>
      <div class="progress" style="margin-top:12px"><div class="fill" style="width:${prog}%"></div></div>
      <div class="alloc-bars">
        <div class="ab">Design ${Math.round(p.alloc.d*100)}%<i style="width:${Math.round(p.alloc.d*100)}%"></i></div>
        <div class="ab">Tech ${Math.round(p.alloc.t*100)}%<i style="width:${Math.round(p.alloc.t*100)}%"></i></div>
        <div class="ab">Content ${Math.round(p.alloc.c*100)}%<i style="width:${Math.round(p.alloc.c*100)}%"></i></div>
      </div>
      <button class="btn btn-red" id="ship-btn" style="width:100%;margin-top:12px" ${done?"":"disabled"}>${done?"Ship it":"In development"}</button>
    </section>`;
  } else {
    html+=`<div class="empty" style="margin-bottom:14px">Nothing in development. Hit + New game below and make something.</div>`;
  }
  html+=`<div class="section-h">Your games</div>`;
  if(S.games.length===0){
    html+=`<div class="empty">Nothing shipped yet. Your first game is a couple of taps away.</div>`;
  } else {
    for(const g of S.games){
      html+=`<article class="game-card" data-id="${g.id}" role="button" tabindex="0">
        ${mosaicHTML(g.id,true)}
        <div class="meta" style="min-width:0"><h3>${escapeHtml(g.name)}</h3><div class="sub">${genreById(g.genreId).name}, ${escapeHtml(g.theme)}, day ${Math.max(0,S.day-g.releaseDay)}</div></div>
        <div class="nums"><span>${pct(g.ratio)} up</span><span>${fmt(g.active)} playing</span><span>${fmt(g.earned)} studs</span></div>
      </article>`;
    }
  }
  el.innerHTML=html;
  root.replaceChildren(el);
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
