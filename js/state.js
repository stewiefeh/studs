import { daysFor } from "./data.js?v=5";
export const VERSION=3;
export const START_STUDS=5000;      // a studio opens with real funding
const KEY="studs.save.v2";
export function freshState(){
  return {v:VERSION,day:0,clock:9*60,speed:1,studs:START_STUDS,games:[],project:null,best:0,released:0,
    world:{trendTheme:null,trendLeft:0,algoLeft:0}};
}
export let S=freshState();
export function setState(s){ S=s; }
export function save(){
  try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){}
}
function normAlloc(a){
  if(a&&typeof a==="object"){
    if(!(a.d>0&&a.d<=1.5)) a.d=0.34;
    if(!(a.t>0&&a.t<=1.5)) a.t=0.33;
    if(!(a.c>0&&a.c<=1.5)) a.c=0.33;
  }
  return a;
}
function load(){ // local, not exported below until assigned
  try{
    const raw=localStorage.getItem(KEY);
    if(!raw) return false;
    const s=JSON.parse(raw);
    if(!s||!Array.isArray(s.games)) return false;
    if(s.v===1){ s.v=2; if(!(s.studs>=START_STUDS)) s.studs=START_STUDS; }
    if(s.v===2){ // v2 -> v3: live clock, world events, defaults for new fields
      s.v=3;
      s.clock=9*60; s.speed=1;
      s.world=s.world||{trendTheme:null,trendLeft:0,algoLeft:0};
      if(!s.best) s.best=0;
      if(!s.released&&s.released!==0) s.released=s.games.length;
      for(const g of s.games){
        g.features=Array.isArray(g.features)?g.features:[];
        if(typeof g.passPrice!=="number") g.passPrice=0;
        g.boostsOn=!!g.boostsOn; g.adsIn=!!g.adsIn;
        g.lastRev=g.lastRev||null;
      }
      if(s.project){
        s.project.alloc=normAlloc(s.project.alloc);
        s.project.features=Array.isArray(s.project.features)?s.project.features:[];
        if(typeof s.project.passPrice!=="number") s.project.passPrice=0;
        s.project.boostsOn=!!s.project.boostsOn; s.project.adsIn=!!s.project.adsIn;
        if(!s.project.crew) s.project.crew="solo";
        if(!s.project.artStyle) s.project.artStyle="cartoon";
        if(!s.project.camera) s.project.camera="third";
        if(!s.project.audience) s.project.audience="teens";
        s.project.shift=s.project.shift||null;
        s.project.sprint=s.project.sprint||{done:false,score:0};
      }
    }
    if(s.v!==VERSION) return false;
    if(s.project) s.project.alloc=normAlloc(s.project.alloc);
    if(typeof s.clock!=="number"||s.clock<0) s.clock=9*60;
    if([1,2,5,8].indexOf(s.speed)<0) s.speed=1;
    s.world=s.world||{trendTheme:null,trendLeft:0,algoLeft:0};
    setState(s);
    return true;
  }catch(e){ return false; }
}
const loaded=load();
export { loaded as didLoad };
export function resetState(){ setState(freshState()); save(); }
export const dayOfWeek=()=>S.day%7;
export function newProject(o){
  return {
    name:o.name,genreId:o.genreId,theme:o.theme,alloc:normAlloc({...o.alloc}),lenId:o.lenId,
    daysLeft:daysFor(o.lenId),daysTotal:daysFor(o.lenId),pts:{d:0,t:0,c:0},
    // v5 depth
    artStyle:o.artStyle||"cartoon",camera:o.camera||"third",audience:o.audience||"teens",
    features:o.features||[],crew:o.crew||"solo",
    passPrice:o.passPrice||0,boostsOn:!!o.boostsOn,adsIn:!!o.adsIn,
    icon:o.icon||null,
    shift:null,              // today's work session (a minigame), null when used
    sprint:{done:false,score:0}
  };
}
