import { S } from "../state.js?v=4";
import { fmt, pct, escapeHtml } from "../util.js?v=4";
import { genreById } from "../sim/quality.js?v=4";
import { cohortRet, playthrough, bounceProb, avgPlaytime } from "../sim/players.js?v=4";
import { doUpdate, runAd } from "../sim/tick.js?v=4";
import { rankOf } from "../sim/discover.js?v=4";
import { UPDATE_TYPES, ADS, LOAN_FLOOR, PLATFORM_CUT } from "../data.js?v=4";
import { mosaicHTML } from "./mosaic.js?v=4";
import { toast, shake } from "./fx.js?v=4";
import { sfx } from "../audio.js?v=4";

function drawSpark(cv,hist){
  if(!cv) return;
  const dpr=window.devicePixelRatio||1;
  const w=cv.clientWidth||300, h=64;
  cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr);
  const c=cv.getContext("2d");
  c.scale(dpr,dpr);
  c.clearRect(0,0,w,h);
  const data=hist.length?hist:[0];
  const max=Math.max(1,...data);
  c.beginPath();
  data.forEach((v,i)=>{
    const x=data.length>1 ? 4+(i/(data.length-1))*(w-8) : w/2;
    const y=h-6-(v/max)*(h-14);
    if(i===0) c.moveTo(x,y); else c.lineTo(x,y);
  });
  c.strokeStyle="#1E5BD6"; c.lineWidth=3; c.lineJoin="round"; c.stroke();
  c.lineTo(4+(w-8),h-4); c.lineTo(4,h-4); c.closePath();
  c.fillStyle="rgba(30,91,214,0.12)"; c.fill();
}

export function renderGame(root,ctx,id){
  const g=S.games.find(x=>x.id===id);
  if(!g){ ctx.go("desk"); return; }
  const el=document.createElement("div");
  const total=g.up+g.down;
  const upPct=total>0?g.up/total:g.ratio;
  const age=Math.max(0,S.day-g.releaseDay);
  const dsu=Math.max(0,S.day-g.lastUpdateDay);
  const rank=rankOf(g,S,S.day);
  let html=`<button class="backlink" id="g-back">&larr; Back to studio</button>
  <section class="panel">
    <div class="game-head">${mosaicHTML(g.id)}
      <div style="min-width:0"><h2>${escapeHtml(g.name)}</h2>
      <div class="sub">${genreById(g.genreId).name}, ${escapeHtml(g.theme)}, day ${age}</div></div>
    </div>
    <div class="ratio-wrap">
      <div class="ratiobar" role="img" aria-label="${Math.round(upPct*100)} percent thumbs up">
        <div class="up" style="width:${(upPct*100).toFixed(1)}%"></div>
        <div class="down" style="width:${(100-upPct*100).toFixed(1)}%"></div>
      </div>
      <div class="ratio-line">
        <span class="ratio-big">${Math.round(upPct*100)}%</span>
        <span style="font-weight:800;font-size:14px">${fmt(g.up)} up, ${fmt(g.down)} down</span>
      </div>
    </div>
  </section>
  <section class="panel panel-tint-blue">
    <h3 class="h-display" style="font-size:18px;margin-bottom:6px">Devlog: why the numbers look like this</h3>
    <div class="devlog-line"><b>${pct(playthrough(g))}</b><span>of players who see the page tap it</span></div>
    <div class="devlog-line"><b>${pct(bounceProb(g))}</b><span>quit inside the first minute, and that hurts your reach</span></div>
    <div class="devlog-line"><b>${fmt(avgPlaytime(g))} min</b><span>average session</span></div>
    <div class="devlog-line"><b>${pct(cohortRet(g,1))} / ${pct(cohortRet(g,2))} / ${pct(cohortRet(g,3))}</b><span>day 1, days 2-7, days 8-28 retention</span></div>
    <div class="devlog-line why">Graded against your best at ship: ${Math.round(g.expectation)}. Same genre and theme ${g.repeats} time${g.repeats===1?"":"s"} before, so a -${g.repeatPenalty} variety penalty applies.</div>
    <div class="devlog-line why">You keep ${Math.round(PLATFORM_CUT*100)}% of what players spend; the platform keeps the rest.</div>
  </section>
  <section class="panel">
    <h3 class="h-display" style="font-size:18px;margin-bottom:8px">Last day</h3>
    <dl class="stats-grid">
      <div class="stat-box"><dt>Playing now</dt><dd>${fmt(g.active)}</dd></div>
      <div class="stat-box"><dt>All-time peak</dt><dd>${fmt(g.peak)}</dd></div>
      <div class="stat-box"><dt>Impressions</dt><dd>${fmt(g.lastImpressions||0)}</dd></div>
      <div class="stat-box"><dt>New players</dt><dd>${fmt(g.lastPlayers||0)}</dd></div>
      <div class="stat-box"><dt>Discover rank</dt><dd>#${rank}</dd></div>
      <div class="stat-box"><dt>Gross before cut</dt><dd>${fmt(g.lastGross||0)}</dd></div>
      <div class="stat-box"><dt>Studs earned</dt><dd>${fmt(g.earned)}</dd></div>
      <div class="stat-box"><dt>Days since update</dt><dd>${dsu}</dd></div>
    </dl>
    <div class="section-h" style="margin:12px 0 6px">Players, last ${g.dauHist.length||0} days</div>
    <canvas id="spark" class="spark" aria-label="Daily active players, last three weeks"></canvas>
  </section>
  <section class="panel panel-tint-mint">
    <h3 class="h-display" style="font-size:18px;margin-bottom:4px">Run ads</h3>
    <p style="font-size:13px;font-weight:700;color:#555;margin-bottom:8px">Campaigns buy extra reach on Discover for a few days. They stack with explore waves.</p>
    ${g.adDaysLeft>0?`<div class="chip adlive">Ad running: ${g.adDaysLeft} day${g.adDaysLeft===1?"":"s"} left, +${g.adStrength}% reach</div>`:""}
    <div class="update-row">${ADS.map(a=>`<button class="btn btn-ghost update-btn" data-ad="${a.id}" ${S.studs-a.cost<LOAN_FLOOR?"disabled":""}><span>${a.name} · ${a.cost} studs</span><small>${a.days} days, +${a.strength}% reach</small></button>`).join("")}</div>
  </section>
  <section class="panel panel-tint-yellow">
    <h3 class="h-display" style="font-size:18px;margin-bottom:4px">Ship an update</h3>
    <p style="font-size:13px;font-weight:700;color:#555;margin-bottom:8px">An update fires an explore wave of new players. If they stick, the algorithm expands your reach.</p>
    <div class="update-row">${UPDATE_TYPES.map(t=>`<button class="btn ${t.cls} update-btn" data-upd="${t.id}" ${S.studs-t.cost<LOAN_FLOOR?"disabled":""}><span>${t.name} · ${t.cost} studs</span><small>${t.desc}</small></button>`).join("")}</div>
  </section>
  <section class="panel">
    <h3 class="h-display" style="font-size:18px;margin-bottom:8px">Reviews</h3>
    <div id="reviews">${g.reviews.length===0?"<div class='empty'>No reviews yet. Players are still finding the game.</div>":""}</div>
  </section>`;
  el.innerHTML=html;
  const rv=el.querySelector("#reviews");
  if(rv){
    rv.innerHTML=g.reviews.slice(0,20).map(r=>
      `<div class="review"><div class="review-head"><span class="thumb ${r.up?"up":"down"}">${r.up?"&#128077;":"&#128078;"}</span><span>day ${r.day}</span><span style="margin-left:auto;opacity:.6">${r.cause}</span></div><div class="review-text">${escapeHtml(r.text)}</div></div>`
    ).join("");
  }
  root.replaceChildren(el);
  el.querySelector("#g-back").addEventListener("click",()=>{ sfx.click(); ctx.go("desk"); });
  el.querySelectorAll("[data-upd]").forEach(b=>b.addEventListener("click",()=>{
    const t=UPDATE_TYPES.find(x=>x.id===b.dataset.upd);
    const wave=doUpdate(g,t.id);
    if(wave!=null){
      sfx.fanfare();
      toast(`${t.name} shipped: explore wave incoming (x${(1+2.2*wave).toFixed(1)} impressions tomorrow)`);
      ctx.refresh();
    } else {
      toast("Not enough studs for that right now.","bad"); sfx.sad();
    }
  }));
  el.querySelectorAll("[data-ad]").forEach(b=>b.addEventListener("click",()=>{
    const ad=runAd(g,b.dataset.ad);
    if(ad){ sfx.whoosh(); toast(ad.name+" is live. Reach boosted for "+ad.days+" days."); ctx.refresh(); }
  }));
  drawSpark(el.querySelector("#spark"),g.dauHist);
}
