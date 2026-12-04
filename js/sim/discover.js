import { GENRES, SEASON, NAME_A, NAME_B, PLATFORM_CUT } from "../data.js?v=4";
import { clamp, hashStr, mulberry, pick } from "../util.js?v=4";
import { genreById } from "./quality.js?v=4";

const STUDIOS=["BrickForge","LavaLamp Labs","PixelPals","MoonLite","RedBlock","Waffle Games","Summit","Static Void","Cobalt","Tumble"];

// Rival games on the platform. Stable identity per slot, stats derived from
// the day, so nothing extra needs saving and the chart stays consistent.
export function npcsFor(day){
  const out=[];
  for(let i=0;i<8;i++){
    const r=mulberry(hashStr("npc-slot-"+i));
    const genre=GENRES[Math.floor(r()*GENRES.length)%GENRES.length];
    const hit=r()<0.2;
    const quality=clamp(Math.round(30+r()*58)+(hit?12:0),20,97);
    const age=Math.floor(r()*45);
    const ratio=clamp(0.34+(quality/100)*0.55+(r()-0.5)*0.08,0.2,0.97);
    const name=pick(r,NAME_A)+" "+pick(r,NAME_B);
    const studio=pick(r,STUDIOS);
    out.push({npc:true,id:"npc"+i,name,studio,genreId:genre.id,quality,ratio,age,ageBase:age,hit});
  }
  return out;
}
export function npcActive(n,day,season){
  const base=(25+2.1*n.quality)*Math.exp(-n.age/26)+8;
  const wob=0.75+0.25*Math.sin((day+Number(n.id.slice(3))*7)*0.7);
  return Math.max(3,Math.round(base*wob*season*(n.hit?1.6:1)));
}
export function adStrengthOf(g){
  return (g.adDaysLeft>0)?(g.adStrength||0):0;
}
// The platform's engagement score: what Discover ranks by.
export function engagementScore(g,today){
  const recency=clamp(1-(g.age||0)/28,0,1)*100;
  return 0.45*g.quality+0.25*(g.ratio*100)+0.15*recency+Math.min(35,g.adStrength||0);
}
// Impressions your game earns today out of the discover pool for its genre.
export function impressionsFor(g,S,dow,today){
  const season=SEASON[((dow%7)+7)%7];
  const rivals=[];
  for(const n of npcsFor(today)){
    if(n.genreId!==g.genreId) continue;
    rivals.push(engagementScore({quality:n.quality,ratio:n.ratio,age:n.age},today));
  }
  for(const x of S.games){
    if(x.id===g.id||x.genreId!==g.genreId) continue;
    rivals.push(engagementScore({quality:x.quality,ratio:x.ratio,age:Math.max(0,today-x.releaseDay)},today));
  }
  const me=engagementScore({quality:g.quality,ratio:g.ratio,age:Math.max(0,today-g.releaseDay),adStrength:adStrengthOf(g)},today);
  const pool=1400*season*genreById(g.genreId).pop*(1+0.1*Math.min(6,S.released));
  const rivalSum=rivals.reduce((a,b)=>a+b,0);
  const share=(rivalSum+me)>0? me/(rivalSum+me):1;
  let base=pool*share;
  base*=1+2.2*(g.wave||0);            // explore wave from updates
  base*=1+adStrengthOf(g)/140;        // paid ads buy extra reach
  return Math.max(12,Math.round(base));
}
export { PLATFORM_CUT };

// Where your game sits on today's chart.
export function rankOf(g,S,today){
  const mine=engagementScore({quality:g.quality,ratio:g.ratio,age:Math.max(0,today-g.releaseDay),adStrength:adStrengthOf(g)},today);
  let better=0;
  for(const n of npcsFor(today)){
    if(engagementScore({quality:n.quality,ratio:n.ratio,age:n.age},today)>mine) better++;
  }
  for(const x of S.games){
    if(x.id===g.id) continue;
    if(engagementScore({quality:x.quality,ratio:x.ratio,age:Math.max(0,today-x.releaseDay)},today)>mine) better++;
  }
  return better+1;
}
