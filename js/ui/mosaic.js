import { hashStr } from "../util.js?v=4";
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
