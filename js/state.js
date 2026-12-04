import { daysFor } from "./data.js";
export const VERSION=1;
const KEY="studs.save.v1";
export function freshState(){
  return {v:VERSION,day:0,studs:0,games:[],project:null,best:0,released:0};
}
export let S=freshState();
export function setState(s){ S=s; }
export function save(){
  try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
}
export function load(){
  try{
    const raw=localStorage.getItem(KEY);
    if(!raw) return false;
    const s=JSON.parse(raw);
    if(!s||s.v!==VERSION||!Array.isArray(s.games)) return false;
    setState(s);
    return true;
  }catch(e){ return false; }
}
export function resetState(){ setState(freshState()); save(); }
export const dayOfWeek=()=>S.day%7;
export function newProject(o){
  return {
    name:o.name,genreId:o.genreId,theme:o.theme,alloc:o.alloc,lenId:o.lenId,
    daysLeft:daysFor(o.lenId),daysTotal:daysFor(o.lenId),pts:{d:0,t:0,c:0}
  };
}
