import { daysFor } from "./data.js?v=4";
export const VERSION=2;
export const START_STUDS=5000;      // a studio opens with real funding
const KEY="studs.save.v2";
export function freshState(){
  return {v:VERSION,day:0,studs:START_STUDS,games:[],project:null,best:0,released:0};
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
    if(s&&s.v===1&&Array.isArray(s.games)){ // v1 -> v2: studio gets funded
      s.v=2;
      if(!(s.studs>=START_STUDS)) s.studs=START_STUDS;
    }
    if(!s||s.v!==VERSION||!Array.isArray(s.games)) return false;
    if(s.project) s.project.alloc=normAlloc(s.project.alloc);
    setState(s);
    return true;
  }catch(e){ return false; }
}
export function resetState(){ setState(freshState()); save(); }
export const dayOfWeek=()=>S.day%7;
function normAlloc(a){
  if(a&&typeof a==="object"){
    if(!(a.d>0&&a.d<=1.5)) a.d=0.34;
    if(!(a.t>0&&a.t<=1.5)) a.t=0.33;
    if(!(a.c>0&&a.c<=1.5)) a.c=0.33;
  }
  return a;
}
export function newProject(o){
  return {
    name:o.name,genreId:o.genreId,theme:o.theme,alloc:normAlloc({...o.alloc}),lenId:o.lenId,
    daysLeft:daysFor(o.lenId),daysTotal:daysFor(o.lenId),pts:{d:0,t:0,c:0}
  };
}
