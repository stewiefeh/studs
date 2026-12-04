export function toast(msg,kind=""){
  const box=document.getElementById("toasts");
  const t=document.createElement("div");
  t.className="toast"+(kind?" toast-"+kind:"");
  t.textContent=msg;
  box.appendChild(t);
  setTimeout(()=>{ t.style.opacity="0"; t.style.transition="opacity .3s"; setTimeout(()=>t.remove(),320); },2800);
}
export function confetti(){
  const box=document.getElementById("confetti");
  const colors=["#D62B1F","#1E5BD6","#F5C518","#ffffff"];
  for(let i=0;i<24;i++){
    const s=document.createElement("span");
    s.style.left=(Math.random()*100)+"%";
    s.style.background=colors[i%colors.length];
    s.style.animationDelay=(Math.random()*0.25)+"s";
    box.appendChild(s);
    setTimeout(()=>s.remove(),1900);
  }
}
export function shake(){
  document.body.classList.remove("shake");
  void document.body.offsetWidth;
  document.body.classList.add("shake");
}
