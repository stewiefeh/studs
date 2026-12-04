import { hashStr } from "../util.js?v=5";
const COLORS=["#ff5a47","#4d8dff","#ffcf4d","#8b5cf6","#38d990","#f2f5ff"];
export function mosaicHTML(seed,small=false){
  const h=hashStr(String(seed));
  let cells="";
  for(let i=0;i<16;i++){
    const c=COLORS[(h>>>(i%24))%COLORS.length];
    cells+=`<i style="background:${c}"></i>`;
  }
  return `<div class="mosaic${small?" mosaic-sm":""}" aria-hidden="true">${cells}</div>`;
}
// v5: games designed in the wizard get a real icon (player's colors + motif).
const MOTIF_PATHS={
  tower:`<rect x="42" y="18" width="16" height="64" rx="3" fill="#fff" opacity=".92"/><rect x="36" y="14" width="28" height="8" rx="3" fill="#fff" opacity=".92"/>`,
  orb:`<circle cx="50" cy="50" r="22" fill="#fff" opacity=".92"/><circle cx="42" cy="42" r="7" fill="#000" opacity=".18"/>`,
  sword:`<rect x="47" y="14" width="7" height="52" rx="3" fill="#fff" opacity=".92" transform="rotate(45 50 50)"/><rect x="34" y="52" width="33" height="7" rx="3" fill="#fff" opacity=".92" transform="rotate(45 50 50)"/>`,
  flag:`<rect x="30" y="16" width="6" height="68" rx="3" fill="#fff" opacity=".92"/><path d="M36 20 h30 l-8 12 8 12 h-30 z" fill="#fff" opacity=".92"/>`
};
export function iconHTML(g,small=false){
  const ic=g&&g.icon;
  if(!ic) return mosaicHTML(g?g.id:"x",small);
  const motif=(MOTIF_PATHS[ic.motif]||MOTIF_PATHS.orb);
  const initials=(g.name||"?").split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase();
  return `<span class="gicon${small?" gicon-sm":""}" aria-hidden="true">
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" rx="22" fill="${ic.color}"/>
      ${motif}
      <text x="50" y="88" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="15" fill="rgba(0,0,0,.55)">${escapeT(initials)}</text>
    </svg></span>`;
}
function escapeT(s){ return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
