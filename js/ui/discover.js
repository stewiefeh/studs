import { S } from "../state.js?v=5";
import { fmt, pct, escapeHtml } from "../util.js?v=5";
import { genreById } from "../sim/quality.js?v=5";
import { npcsFor, npcActive, engagementScore } from "../sim/discover.js?v=5";
import { SEASON, PLATFORM_CUT } from "../data.js?v=5";
import { liveNow } from "../sim/live.js?v=5";
import { mosaicHTML, iconHTML } from "./mosaic.js?v=5";
import { sfx } from "../audio.js?v=5";

export function renderDiscover(root,ctx){
  const season=SEASON[((S.day%7)+7)%7];
  const rows=[];
  for(const n of npcsFor(S.day)){
    rows.push({npc:true,id:null,seed:n.id,name:n.name,studio:n.studio,genreId:n.genreId,theme:n.theme,ratio:n.ratio,active:liveNow(npcActive(n,S.day,season),n.id),score:engagementScore({quality:n.quality,ratio:n.ratio,age:n.age},S.day)});
  }
  for(const g of S.games){
    rows.push({npc:false,id:g.id,seed:g.id,g,name:g.name,theme:g.theme,genreId:g.genreId,ratio:g.ratio,active:liveNow(g.active,g.id),score:engagementScore({quality:g.quality,ratio:g.ratio,age:Math.max(0,S.day-g.releaseDay),adStrength:(g.adDaysLeft>0?g.adStrength:0)},S.day)});
  }
  rows.sort((a,b)=>b.score-a.score);
  const mineOutside=rows.map((r,i)=>({r,rank:i+1})).filter(x=>!x.r.npc&&x.rank>12);
  const trend=S.world&&S.world.trendTheme?S.world.trendTheme:null;
  const row=(r,i)=>`
    <div class="disc-row${r.npc?" inert":" mine"}"${r.id?` data-id="${r.id}" role="button" tabindex="0"`:""}>
      <span class="rank">${i+1}</span>
      ${r.g?iconHTML(r.g,true):mosaicHTML(r.seed,true)}
      <div class="meta">
        <h3>${escapeHtml(r.name)}${r.npc?"":' <span class="chip chip-mine">yours</span>'}</h3>
        <div class="sub">${r.npc?escapeHtml(r.studio)+" · ":""}${genreById(r.genreId).name} · ${pct(r.ratio)} up${trend&&r.theme===trend?' <span class="chip chip-trend">hot</span>':""}${r.npc&&r.age<4?' <span class="chip chip-new">new</span>':""}</div>
      </div>
      <div class="nums"><span>${fmt(r.active)} playing</span><span>eng ${Math.round(r.score)}</span></div>
    </div>`;
  let html=`<button class="backlink" id="d-back">&larr; Back to studio</button>
  <h2 class="view-title">Discover</h2>
  ${trend?`<section class="panel panel-tint-red trend-banner"><b>Theme wave: ${escapeHtml(trend)}</b><span>Games on this theme are pulling about 45% more impressions while the wave lasts.</span></section>`:""}
  <section class="panel panel-tint-blue">
    <h3 class="h-display" style="font-size:18px;margin-bottom:6px">The chart today</h3>
    <p style="font-size:13px;font-weight:700;color:var(--muted)">Where players land. The platform ranks games by engagement, and the top of the chart takes most of the impressions.</p>
  </section>
  <div style="margin-top:12px">${rows.slice(0,12).map(row).join("")}</div>`;
  if(mineOutside.length){
    html+=`<div class="section-h">Your games, further down</div>${mineOutside.map(x=>row(x.r,x.rank-1)).join("")}`;
  }
  html+=`<section class="panel" style="margin-top:14px">
    <h3 class="h-display" style="font-size:18px;margin-bottom:6px">How the algorithm picks</h3>
    <div class="devlog-line"><b>45%</b><span>quality of the game</span></div>
    <div class="devlog-line"><b>25%</b><span>thumbs-up ratio</span></div>
    <div class="devlog-line"><b>15%</b><span>recency: new games get a window</span></div>
    <div class="devlog-line"><b>ads</b><span>sponsored campaigns buy up to 35 extra points and more reach</span></div>
    <div class="devlog-line why">Updates fire explore waves. Saturdays spike. Theme waves lift a whole theme at once. The platform keeps ${Math.round((1-PLATFORM_CUT)*100)}% of what players spend.</div>
  </section>`;
  const el=document.createElement("div");
  el.innerHTML=html;
  root.replaceChildren(el);
  el.querySelector("#d-back").addEventListener("click",()=>{ sfx.click(); ctx.go("desk"); });
  el.querySelectorAll(".disc-row[data-id]").forEach(c=>{
    const open=()=>{ sfx.click(); ctx.go("game",c.dataset.id); };
    c.addEventListener("click",open);
    c.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); open(); } });
  });
}
