import { hashStr } from "../util.js";
const COLORS=["#D62B1F","#1E5BD6","#F5C518","#101010","#ffffff"];
export function mosaicHTML(seed,small=false){
  const h=hashStr(String(seed));
  let cells="";
  for(let i=0;i<16;i++){
    const c=COLORS[(h>>>(i%24))%COLORS.length];
    cells+=`<i style="background:${c}"></i>`;
  }
  return `<div class="mosaic${small?" mosaic-sm":""}" aria-hidden="true">${cells}</div>`;
}
