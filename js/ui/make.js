import { S, newProject, save } from "../state.js?v=4";
import { GENRES, THEMES, LENGTHS, NAME_A, NAME_B, DEV_DAY_COST } from "../data.js?v=4";
import { escapeHtml, pick } from "../util.js?v=4";
import { toast } from "./fx.js?v=4";
import { sfx } from "../audio.js?v=4";

let w=null;
function freshWizard(){ return {step:0,genreId:null,theme:null,alloc:{d:0.34,t:0.33,c:0.33},lenId:"medium",name:""}; }
export function renderMake(root,ctx){
  if(!w) w=freshWizard();
  const el=document.createElement("div");
  let html=`<button class="backlink" id="mk-back">&larr; Back to studio</button><h2 class="view-title">New game</h2>`;
  if(w.step===0){
    html+=`<div class="wizard-step panel"><h3>Pick a genre</h3><div class="grid-opts">${GENRES.map(g=>`<button class="opt" data-genre="${g.id}" aria-pressed="${w.genreId===g.id}">${g.name}</button>`).join("")}</div></div>`;
    html+=`<div class="wizard-nav"><button class="btn btn-blue" id="mk-next" ${w.genreId?"":"disabled"}>Next</button></div>`;
  } else if(w.step===1){
    html+=`<div class="wizard-step panel"><h3>Pick a theme</h3><div class="grid-opts">${THEMES.map(t=>`<button class="opt" data-theme="${t}" aria-pressed="${w.theme===t}">${t}</button>`).join("")}</div></div>`;
    html+=`<div class="wizard-nav"><button class="btn btn-ghost" id="mk-prev">Back</button><button class="btn btn-blue" id="mk-next" ${w.theme?"":"disabled"}>Next</button></div>`;
  } else if(w.step===2){
    const sum=Math.round((w.alloc.d+w.alloc.t+w.alloc.c)*100);
    html+=`<div class="wizard-step panel"><h3>Split your dev time</h3>
      <p style="font-size:14px;margin-bottom:10px">Where the hours go. Each genre wants a different mix, and matching it pays. Dev time costs ${DEV_DAY_COST} studs a day.</p>
      <label style="display:block;margin-bottom:6px;font-weight:800;font-size:14px">Design <input class="slider" id="sl-d" type="range" min="0" max="100" value="${Math.round(w.alloc.d*100)}"></label>
      <label style="display:block;margin-bottom:6px;font-weight:800;font-size:14px">Tech <input class="slider" id="sl-t" type="range" min="0" max="100" value="${Math.round(w.alloc.t*100)}"></label>
      <label style="display:block;margin-bottom:6px;font-weight:800;font-size:14px">Content <input class="slider" id="sl-c" type="range" min="0" max="100" value="${Math.round(w.alloc.c*100)}"></label>
      <div class="alloc-vals" id="alloc-vals"></div>
      <h3 style="margin-top:14px">Project length</h3>
      <div class="grid-opts" style="grid-template-columns:repeat(3,1fr)">${LENGTHS.map(l=>`<button class="opt" data-len="${l.id}" aria-pressed="${w.lenId===l.id}">${l.name}<br><small style="font-family:var(--font-body);font-weight:700">${l.blurb}</small></button>`).join("")}</div>
    </div>`;
    html+=`<div class="wizard-nav"><button class="btn btn-ghost" id="mk-prev">Back</button><button class="btn btn-blue" id="mk-next" ${sum===100?"":"disabled"}>Next</button></div>`;
  } else {
    html+=`<div class="wizard-step panel"><h3>Name it and start</h3>
      <input id="mk-name" type="text" maxlength="28" placeholder="Game name" value="${escapeHtml(w.name)}" style="width:100%;padding:12px;background:rgba(255,255,255,.06);border:2px solid var(--line-strong);border-radius:12px;color:var(--text);font-family:var(--font-display);font-size:18px">
      <button class="btn btn-yellow btn-small" id="mk-dice" style="margin-top:8px">Random name</button>
    </div>`;
    html+=`<div class="wizard-nav"><button class="btn btn-ghost" id="mk-prev">Back</button><button class="btn btn-red" id="mk-go" ${w.name.trim()?"":"disabled"}>Start building</button></div>`;
  }
  el.innerHTML=html;
  root.replaceChildren(el);
  const allocVals=el.querySelector("#alloc-vals");
  function drawAlloc(){
    if(!allocVals) return;
    const sum=Math.round((w.alloc.d+w.alloc.t+w.alloc.c)*100);
    allocVals.innerHTML=`<span>Design ${Math.round(w.alloc.d*100)}%</span><span>Tech ${Math.round(w.alloc.t*100)}%</span><span>Content ${Math.round(w.alloc.c*100)}%</span><span style="${sum===100?"":"background:var(--tint-red)"}">Total ${sum}%</span>`;
  }
  drawAlloc();
  el.querySelector("#mk-back").addEventListener("click",()=>{ w=null; ctx.go("desk"); });
  el.querySelectorAll("[data-genre]").forEach(b=>b.addEventListener("click",()=>{ w.genreId=b.dataset.genre; sfx.click(); renderMake(root,ctx); }));
  el.querySelectorAll("[data-theme]").forEach(b=>b.addEventListener("click",()=>{ w.theme=b.dataset.theme; sfx.click(); renderMake(root,ctx); }));
  el.querySelectorAll("[data-len]").forEach(b=>b.addEventListener("click",()=>{ w.lenId=b.dataset.len; sfx.click(); renderMake(root,ctx); }));
  ["d","t","c"].forEach(k=>{
    const sl=el.querySelector("#sl-"+k);
    if(sl) sl.addEventListener("input",()=>{
      w.alloc[k]=Number(sl.value)/100;
      drawAlloc();
      const sum=Math.round((w.alloc.d+w.alloc.t+w.alloc.c)*100);
      const nx=el.querySelector("#mk-next"); if(nx) nx.disabled=sum!==100;
    });
  });
  const nameIn=el.querySelector("#mk-name");
  if(nameIn) nameIn.addEventListener("input",()=>{ w.name=nameIn.value; const g=el.querySelector("#mk-go"); if(g) g.disabled=!w.name.trim(); });
  const dice=el.querySelector("#mk-dice");
  if(dice) dice.addEventListener("click",()=>{ w.name=pick(Math.random,NAME_A)+" "+pick(Math.random,NAME_B); nameIn.value=w.name; const g=el.querySelector("#mk-go"); if(g) g.disabled=false; sfx.click(); });
  const next=el.querySelector("#mk-next"); if(next) next.addEventListener("click",()=>{ w.step++; sfx.click(); renderMake(root,ctx); });
  const prev=el.querySelector("#mk-prev"); if(prev) prev.addEventListener("click",()=>{ w.step--; sfx.click(); renderMake(root,ctx); });
  const go=el.querySelector("#mk-go");
  if(go) go.addEventListener("click",()=>{
    S.project=newProject({name:w.name.trim(),genreId:w.genreId,theme:w.theme,alloc:{...w.alloc},lenId:w.lenId});
    save(); w=null; sfx.snap(); toast("Dev started. See you on ship day.");
    ctx.go("desk");
  });
}
