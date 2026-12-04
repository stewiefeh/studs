import { S, newProject, save } from "../state.js?v=5";
import { GENRES, THEMES, LENGTHS, NAME_A, NAME_B, DEV_DAY_COST, FEATURES, CREWS, ART_STYLES, CAMERAS, AUDIENCES, ICON_COLORS, ICON_MOTIFS } from "../data.js?v=5";
import { escapeHtml, pick } from "../util.js?v=5";
import { toast } from "./fx.js?v=5";
import { sfx } from "../audio.js?v=5";

let w=null;
function freshWizard(){
  return {step:0,genreId:null,theme:null,alloc:{d:0.34,t:0.33,c:0.33},lenId:"medium",name:"",
    artStyle:"cartoon",camera:"third",audience:"teens",features:[],
    passPrice:60,boostsOn:true,adsIn:false,crew:"solo",icon:{color:"#4d8dff",motif:"orb"}};
}
function crewOf(id){ return CREWS.find(c=>c.id===id)||CREWS[0]; }
function upkeepOf(list){ return list.reduce((a,id)=>{ const f=FEATURES.find(x=>x.id===id); return a+(f?f.upkeep:0); },0); }
function iconSVG(icon){
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="width:96px;height:96px;border-radius:22px;display:block">
    <rect width="100" height="100" rx="22" fill="${icon.color}"/>
    ${motifSVG(icon.motif)}
  </svg>`;
}
function motifSVG(m){
  const white='fill="#ffffff" opacity=".92"';
  if(m==="tower") return `<rect x="42" y="18" width="16" height="64" rx="3" ${white}/><rect x="36" y="14" width="28" height="8" rx="3" ${white}/>`;
  if(m==="sword") return `<rect x="47" y="14" width="7" height="52" rx="3" ${white} transform="rotate(45 50 50)"/><rect x="34" y="52" width="33" height="7" rx="3" ${white} transform="rotate(45 50 50)"/>`;
  if(m==="flag") return `<rect x="30" y="16" width="6" height="68" rx="3" ${white}/><path d="M36 20 h30 l-8 12 8 12 h-30 z" ${white}/>`;
  return `<circle cx="50" cy="50" r="22" ${white}/><circle cx="42" cy="42" r="7" fill="#000" opacity=".18"/>`;
}
export function renderMake(root,ctx){
  if(!w) w=freshWizard();
  const el=document.createElement("div");
  let html=`<button class="backlink" id="mk-back">&larr; Back to studio</button>
  <h2 class="view-title">New game</h2>
  <div class="mk-progress"><i style="width:${Math.round((w.step/7)*100)}%"></i></div>`;
  const nav=(nextLabel,valid,goId,nextCls="btn-blue")=>{
    return `<div class="wizard-nav"><button class="btn btn-ghost" id="mk-prev" ${w.step===0?"disabled":""}>Back</button>
    <button class="btn ${nextCls}" id="${goId||"mk-next"}" ${valid?"":"disabled"}>${nextLabel}</button></div>`;
  };
  if(w.step===0){
    html+=`<div class="wizard-step panel"><h3>Pick a genre</h3><div class="grid-opts">${GENRES.map(g=>`<button class="opt" data-genre="${g.id}" aria-pressed="${w.genreId===g.id}">${g.name}</button>`).join("")}</div></div>`;
    html+=nav("Next",!!w.genreId);
  } else if(w.step===1){
    html+=`<div class="wizard-step panel"><h3>Pick a theme</h3><div class="grid-opts">${THEMES.map(t=>`<button class="opt" data-theme="${t}" aria-pressed="${w.theme===t}">${t}</button>`).join("")}</div></div>`;
    html+=nav("Next",!!w.theme);
  } else if(w.step===2){
    html+=`<div class="wizard-step panel"><h3>Look and feel</h3>`;
    html+=`<div class="grp-label">Art style</div><div class="grid-opts">${ART_STYLES.map(a=>`<button class="opt" data-art="${a.id}" aria-pressed="${w.artStyle===a.id}">${a.name}<br><small style="font-family:var(--font-body);font-weight:700">${a.blurb}</small></button>`).join("")}</div>`;
    html+=`<div class="grp-label">Camera</div><div class="grid-opts" style="grid-template-columns:repeat(2,1fr)">${CAMERAS.map(c=>`<button class="opt" data-cam="${c.id}" aria-pressed="${w.camera===c.id}">${c.name}<br><small style="font-family:var(--font-body);font-weight:700">${c.blurb}</small></button>`).join("")}</div>`;
    html+=`<div class="grp-label">Audience</div><div class="grid-opts" style="grid-template-columns:repeat(3,1fr)">${AUDIENCES.map(a=>`<button class="opt" data-aud="${a.id}" aria-pressed="${w.audience===a.id}">${a.name}<br><small style="font-family:var(--font-body);font-weight:700">${a.blurb}</small></button>`).join("")}</div>`;
    html+=`</div>`;
    html+=nav("Next",true);
  } else if(w.step===3){
    const fitTag=id=>{ const f=FEATURES.find(x=>x.id===id); return f&&w.genreId&&f.genres.indexOf(w.genreId)>=0?`<small class="fit-tag">fits ${GENRES.find(g=>g.id===w.genreId).name}</small>`:""; };
    html+=`<div class="wizard-step panel"><h3>Features</h3>
      <p style="font-size:14px;margin-bottom:10px">Pick up to 4. Each has a daily upkeep bill, and the ones that fit your genre pull harder.</p>
      <div class="feature-grid">${FEATURES.map(f=>`<button class="feat${w.features.indexOf(f.id)>=0?" on":""}" data-feat="${f.id}" aria-pressed="${w.features.indexOf(f.id)>=0}">
        <b>${f.name}</b><span>${f.blurb}</span><small>+${f.upkeep} studs/day ${fitTag(f.id)}</small></button>`).join("")}</div>
      <div class="alloc-vals"><span>${w.features.length}/4 chosen</span><span>upkeep ${upkeepOf(w.features)}/day</span></div>
    </div>`;
    html+=nav("Next",true);
  } else if(w.step===4){
    html+=`<div class="wizard-step panel"><h3>Money</h3>
      <p style="font-size:14px;margin-bottom:10px">Four income streams run while you sleep. Premium payouts are automatic; you set the rest.</p>
      <label style="display:block;margin-bottom:6px;font-weight:800;font-size:14px">Game pass price <span id="pass-val">${w.passPrice===0?"off":w.passPrice+" studs"}</span>
      <input class="slider" id="sl-pass" type="range" min="0" max="300" step="5" value="${w.passPrice}"></label>
      <p style="font-size:12px;color:var(--muted);margin:0 0 12px">Cheap passes sell more. Around 40 to 90 is the sweet spot for a new game.</p>
      <button class="toggle${w.boostsOn?" on":""}" id="tg-boost" aria-pressed="${w.boostsOn}"><b>Boost products</b><span>Small repeat buys from engaged players</span></button>
      <button class="toggle${w.adsIn?" on":""}" id="tg-ads" aria-pressed="${w.adsIn}"><b>In-game ads</b><span>Steady money, but sessions shorten and bounces rise</span></button>
      <div class="alloc-vals"><span>Premium payouts: automatic</span><span>Platform keeps 30%</span></div>
    </div>`;
    html+=nav("Next",true);
  } else if(w.step===5){
    html+=`<div class="wizard-step panel"><h3>Crew</h3>
      <p style="font-size:14px;margin-bottom:10px">More hands move faster. Each dev day bills the whole crew.</p>
      <div class="grid-opts" style="grid-template-columns:repeat(3,1fr)">${CREWS.map(c=>`<button class="opt" data-crew="${c.id}" aria-pressed="${w.crew===c.id}">${c.name}<br><small style="font-family:var(--font-body);font-weight:700">${c.blurb}</small><br><small style="font-family:var(--font-body);font-weight:700">${c.cost?"+"+c.cost+"/day":"no extra"}</small></button>`).join("")}</div>
    </div>`;
    html+=nav("Next",true);
  } else if(w.step===6){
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
    html+=nav("Next",sum===100);
  } else {
    const daily=DEV_DAY_COST+crewOf(w.crew).cost+upkeepOf(w.features);
    const days=LENGTHS.find(l=>l.id===w.lenId).days;
    html+=`<div class="wizard-step panel"><h3>Name it and make the icon</h3>
      <div style="display:flex;gap:14px;align-items:flex-start">
        <div id="icon-prev">${iconSVG(w.icon)}</div>
        <div style="flex:1;min-width:0">
          <input id="mk-name" type="text" maxlength="28" placeholder="Game name" value="${escapeHtml(w.name)}" class="mk-name-input">
          <button class="btn btn-yellow btn-small" id="mk-dice" style="margin-top:8px">Random name</button>
          <div class="grp-label">Icon color</div>
          <div class="swatches">${ICON_COLORS.map(c=>`<button class="swatch${w.icon.color===c?" on":""}" data-swatch="${c}" style="background:${c}" aria-label="color ${c}"></button>`).join("")}</div>
          <div class="grp-label">Icon shape</div>
          <div class="grid-opts" style="grid-template-columns:repeat(4,1fr)">${ICON_MOTIFS.map(m=>`<button class="opt" data-motif="${m.id}" aria-pressed="${w.icon.motif===m.id}">${m.name}</button>`).join("")}</div>
        </div>
      </div>
      <div class="budget">
        <div class="devlog-line"><b>${daily}</b><span>studs per dev day (dev + crew + upkeep)</span></div>
        <div class="devlog-line"><b>${days}</b><span>dev days at the speed you picked</span></div>
        <div class="devlog-line"><b>${w.passPrice>0?w.passPrice:"off"}</b><span>game pass · boosts ${w.boostsOn?"on":"off"} · ads ${w.adsIn?"on":"off"}</span></div>
      </div>
    </div>`;
    html+=`<div class="wizard-nav"><button class="btn btn-ghost" id="mk-prev">Back</button>
      <button class="btn btn-red" id="mk-go" ${w.name.trim()?"":"disabled"}>Start building</button></div>`;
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
  const wire=(sel,fn)=>el.querySelectorAll(sel).forEach(b=>b.addEventListener("click",()=>{ fn(b); sfx.click(); renderMake(root,ctx); }));
  wire("[data-genre]",b=>w.genreId=b.dataset.genre);
  wire("[data-theme]",b=>w.theme=b.dataset.theme);
  wire("[data-art]",b=>w.artStyle=b.dataset.art);
  wire("[data-cam]",b=>w.camera=b.dataset.cam);
  wire("[data-aud]",b=>w.audience=b.dataset.aud);
  wire("[data-crew]",b=>w.crew=b.dataset.crew);
  wire("[data-len]",b=>w.lenId=b.dataset.len);
  wire("[data-swatch]",b=>w.icon.color=b.dataset.swatch);
  wire("[data-motif]",b=>w.icon.motif=b.dataset.motif);
  el.querySelectorAll("[data-feat]").forEach(b=>b.addEventListener("click",()=>{
    const id=b.dataset.feat, i=w.features.indexOf(id);
    if(i>=0) w.features.splice(i,1);
    else if(w.features.length<4) w.features.push(id);
    else { toast("Four features max. Drop one first.","bad"); return; }
    sfx.click(); renderMake(root,ctx);
  }));
  const slPass=el.querySelector("#sl-pass");
  if(slPass) slPass.addEventListener("input",()=>{
    w.passPrice=Number(slPass.value);
    const pv=el.querySelector("#pass-val"); if(pv) pv.textContent=w.passPrice===0?"off":w.passPrice+" studs";
  });
  const tgB=el.querySelector("#tg-boost"); if(tgB) tgB.addEventListener("click",()=>{ w.boostsOn=!w.boostsOn; sfx.click(); renderMake(root,ctx); });
  const tgA=el.querySelector("#tg-ads"); if(tgA) tgA.addEventListener("click",()=>{ w.adsIn=!w.adsIn; sfx.click(); renderMake(root,ctx); });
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
    S.project=newProject({name:w.name.trim(),genreId:w.genreId,theme:w.theme,alloc:{...w.alloc},lenId:w.lenId,
      artStyle:w.artStyle,camera:w.camera,audience:w.audience,features:w.features.slice(),crew:w.crew,
      passPrice:w.passPrice,boostsOn:w.boostsOn,adsIn:w.adsIn,icon:{...w.icon}});
    save(); w=null; sfx.snap(); toast("Dev started. The clock is running.");
    ctx.go("desk");
  });
}
