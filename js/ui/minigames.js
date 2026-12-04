// Work sessions: two minigames that turn real effort into craft points.
import { sfx } from "../audio.js?v=5";
import { setFrozen } from "../sim/live.js?v=5";
import { escapeHtml } from "../util.js?v=5";

let open=null;

function overlay(title,subtitle,cls){
  closeAll();
  const ov=document.createElement("div");
  ov.className="mg-overlay";
  ov.innerHTML=`<div class="mg-panel ${cls||""}">
    <div class="mg-head"><h3>${escapeHtml(title)}</h3><div class="mg-timer" id="mg-timer">--</div><button class="mg-quit" id="mg-quit" title="Quit without banking">&times;</button></div>
    <p class="mg-sub">${escapeHtml(subtitle)}</p>
    <div class="mg-body" id="mg-body"></div>
  </div>`;
  document.body.appendChild(ov);
  ov.querySelector("#mg-quit").addEventListener("click",()=>{ sfx.click(); closeAll(); });
  open=ov;
  setFrozen(true);
  return ov;
}
export function isMinigameOpen(){ return !!open; }
export function closeAll(){
  if(open){ open.remove(); open=null; }
  finished=false;
  setFrozen(false);
}
let finished=false;
function finish(score,blurb,onDone){
  if(finished) return;             // never paint two results
  finished=true;
  const body=open.querySelector("#mg-body");
  const tm=open.querySelector("#mg-timer"); if(tm) tm.textContent="done";
  const q=open.querySelector("#mg-quit"); if(q) q.remove();
  const grade=score>=85?"Masterclass":score>=65?"Solid shift":score>=40?"Rough day":"Barely shipped anything";
  body.innerHTML=`<div class="mg-result">
    <div class="mg-score">${Math.round(score)}</div>
    <div class="mg-grade">${grade}</div>
    <p class="mg-sub">${escapeHtml(blurb)}</p>
    <button class="btn btn-blue" id="mg-done">Back to work</button>
  </div>`;
  sfx.fanfare();
  body.querySelector("#mg-done").addEventListener("click",()=>{ sfx.click(); closeAll(); onDone(Math.round(score)); });
}

// ---------- Code sprint: pick the right fix, 8 rounds on the clock ----------
const CODE_ROUNDS=[
  {line:'if health ?? 0 then respawn()',opts:["<=","=>","=<"],good:"<="},
  {line:'part.Touched:??(onTouch)',opts:["Connect","connect","Hook"],good:"Connect"},
  {line:'task.??(3)  -- wait 3 seconds',opts:["wait","sleep","pause"],good:"wait"},
  {line:'player.Character.??.WalkSpeed = 16',opts:["Humanoid","humanoid","Walker"],good:"Humanoid"},
  {line:'for i = 1, 10 ?? print(i) end',opts:["do","then","loop"],good:"do"},
  {line:'game.Players.??.Character',opts:["LocalPlayer","localPlayer","Me"],good:"LocalPlayer"},
  {line:'??("Part")  -- spawn a part',opts:["Instance.new","instance.new","New.Instance"],good:"Instance.new"},
  {line:'humanoid:??(25)',opts:["TakeDamage","Damage","Hurt"],good:"TakeDamage"},
  {line:'sound:?()',opts:["Play","Start","Run"],good:"Play"},
  {line:'brick.Color = Color3.??(255,0,0)',opts:["fromRGB","RGB.from","rgbColor"],good:"fromRGB"},
  {line:'local rng = Random.??()',opts:["new","create","spawn"],good:"new"},
  {line:'table.??(inventory, item)',opts:["insert","add","push"],good:"insert"},
  {line:'player:??.bye()',opts:["Kick","kick","Boot"],good:"Kick"},
  {line:'script.Parent.??.Transparency = 0.5',opts:["Transparency","Opacity","Fade"],good:"Transparency"},
  {line:'?? health <= 0 then respawn()',opts:["if","when","check"],good:"if"}
];
export function openCode(onDone){
  const ov=overlay("Code sprint","Eight bugs, one timer. Pick the fix that compiles.","mg-code");
  const body=ov.querySelector("#mg-body");
  const timerEl=ov.querySelector("#mg-timer");
  const total=30; let t=total, round=0, correct=0;
  const order=CODE_ROUNDS.slice().sort(()=>Math.random()-0.5).slice(0,8);
  function render(){
    if(round>=order.length||t<=0){
      clearInterval(iv);
      const score=Math.min(100,correct*11+t*0.6);
      finish(score,correct+"/"+order.length+" fixed. Craft points banked.",onDone);
      return;
    }
    const r=order[round];
    const shown=r.line.replace("??",'<span class="mg-blank" id="mg-blank">??</span>');
    const opts=r.opts.slice().sort(()=>Math.random()-0.5);
    body.innerHTML=`<div class="mg-round">bug ${round+1} / ${order.length}</div>
      <pre class="mg-code-line"><span class="mg-ln">${round+1}</span>${shown}</pre>
      <div class="mg-opts">${opts.map(o=>`<button class="mg-opt" data-v="${escapeHtml(o)}">${escapeHtml(o)}</button>`).join("")}</div>`;
    body.querySelectorAll(".mg-opt").forEach(b=>b.addEventListener("click",()=>{
      const blank=body.querySelector("#mg-blank");
      if(b.dataset.v===r.good){
        correct++; sfx.snap();
        blank.textContent=r.good; blank.classList.add("mg-good");
        setTimeout(()=>{ round++; render(); },260);
      }else{
        t=Math.max(0,t-3); sfx.bad();
        b.classList.add("mg-bad"); b.disabled=true;
      }
    }));
  }
  let iv=null;
  render();
  iv=setInterval(()=>{
    t-=0.1;
    timerEl.textContent=Math.ceil(t)+"s";
    if(t<=0){ clearInterval(iv); render(); }
  },100);
}

// ---------- Build set: match the blueprint on a 6x5 grid ----------
export function openBuild(onDone){
  const ov=overlay("Build the set","Match the blueprint. Tap blocks in, wrong ones cost you the clock.","mg-build");
  const body=ov.querySelector("#mg-body");
  const timerEl=ov.querySelector("#mg-timer");
  const W=6,H=5,total=30; let t=total;
  // blueprint: two mirrored blobs
  const cells=[];
  for(let i=0;i<W*H;i++) cells.push(false);
  const idx=(x,y)=>y*W+x;
  const blobs=2+Math.floor(Math.random()*2);
  for(let b=0;b<blobs;b++){
    const cx=1+Math.floor(Math.random()*(W-2)), cy=1+Math.floor(Math.random()*(H-2));
    const size=3+Math.floor(Math.random()*4);
    let placed=0,guard=0;
    while(placed<size&&guard++<60){
      const x=clamp(cx+Math.floor(Math.random()*3)-1,0,W-1);
      const y=clamp(cy+Math.floor(Math.random()*3)-1,0,H-1);
      if(!cells[idx(x,y)]){ cells[idx(x,y)]=true; placed++; }
    }
  }
  const needed=cells.filter(Boolean).length;
  let wrong=0, perfect=false;
  function gridHTML(){
    let g="";
    for(let i=0;i<W*H;i++){
      const ghost=cells[i];
      g+=`<button class="mg-cell${ghost?" ghost":""}${state[i]?" on":""}" data-i="${i}" aria-label="cell ${i}"></button>`;
    }
    return g;
  }
  const state=new Array(W*H).fill(false);
  function check(){
    let match=0;
    for(let i=0;i<W*H;i++) if(state[i]&&cells[i]) match++;
    const extras=state.filter((v,i)=>v&&!cells[i]).length;
    wrong=extras;
    return match;
  }
  function updateMeter(match){
    const pctv=Math.max(0,Math.round(100*match/Math.max(1,needed))-wrong*4);
    const meter=body.querySelector("#mg-meter");
    if(meter) meter.style.width=pctv+"%";
    if(match===needed&&wrong===0&&!perfect){ perfect=true; sfx.cash(); }
    return pctv;
  }
  body.innerHTML=`<div class="mg-meter-wrap"><div class="mg-meter" id="mg-meter" style="width:0%"></div></div>
    <div class="mg-grid">${gridHTML()}</div>`;
  const grid=body.querySelector(".mg-grid");
  function matched(){ let m=0; for(let i=0;i<W*H;i++) if(state[i]&&cells[i]) m++; return m===needed&&state.every((v,i)=>v||!cells[i]); }
  grid.querySelectorAll(".mg-cell").forEach(c=>c.addEventListener("click",()=>{
    if(finished) return;
    const i=Number(c.dataset.i);
    state[i]=!state[i];
    c.classList.toggle("on",state[i]);
    sfx.click();
    const m=check();
    updateMeter(m);
    if(matched()&&t>0){          // blueprint matched: ship it now, seconds left become the bonus
      clearInterval(iv);
      finish(100,"Flawless set with "+Math.ceil(t)+"s to spare. Respect.",onDone);
    }
  }));
  let iv=setInterval(()=>{
    t-=0.1;
    timerEl.textContent=Math.ceil(t)+"s";
    if(t<=0){
      clearInterval(iv);
      const m=check();
      const score=Math.min(100,Math.max(0,Math.round(100*m/Math.max(1,needed))-wrong*4+(perfect?15:0)));
      finish(score,perfect?"Flawless set, early. Respect.":"The set is what it is. Craft points banked.",onDone);
    }
  },100);
}
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
