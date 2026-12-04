import { S, save } from "../state.js?v=4";
import { pointsPerDayOf, computeQuality, expectationFor, initialRatio, repeatsFor, repeatPenaltyFor, allocScoreOf, fitScoreOf } from "./quality.js?v=4";
import { dayTick, applyUpdate } from "./players.js?v=4";
import { genReviews } from "./reviews.js?v=4";
import { UPDATE_TYPES, DEV_DAY_COST, LOAN_FLOOR, ADS } from "../data.js?v=4";

export function pointsPerDayOfWrapper(p){ return pointsPerDayOf(p); }

export function shipProject(){
  const p=S.project;
  if(!p||p.daysLeft>0) return null;
  const repeats=repeatsFor(p.genreId,p.theme,S.games);
  const penalty=repeatPenaltyFor(repeats);
  const allocScore=allocScoreOf(p.alloc,p.genreId);
  const fitScore=fitScoreOf(p.genreId,p.theme);
  const quality=computeQuality(p.pts,allocScore,fitScore,penalty);
  const expectation=expectationFor(S.best);
  const prevSame=S.games.filter(g=>g.genreId===p.genreId&&g.theme===p.theme).pop();
  const g={
    id:"g"+S.released+"-"+Math.floor(Math.random()*1e6).toString(36),
    name:p.name,genreId:p.genreId,theme:p.theme,
    pts:{...p.pts},allocScore,fitScore,quality,expectation,repeatPenalty:penalty,repeats,
    ratio:initialRatio(quality,expectation),up:0,down:0,reviews:[],
    dauHist:[],active:0,wave:1.2,releaseDay:S.day,lastUpdateDay:S.day,
    updBoost:0,updateCount:0,earned:0,peak:0,
    lastBounce:0.4,lastPlay:8,prevName:prevSame?prevSame.name:null
  };
  S.games.unshift(g);
  S.released++;
  if(quality>S.best) S.best=quality;
  S.project=null;
  save();
  return g;
}
export function doUpdate(g,typeId){
  const type=UPDATE_TYPES.find(t=>t.id===typeId);
  if(!type) return null;
  if(S.studs-type.cost<LOAN_FLOOR) return null;
  S.studs-=type.cost;
  const wave=applyUpdate(g,type,Math.random,S.day);
  save();
  return wave;
}
export function runAd(g,adId){
  const tier=ADS.find(a=>a.id===adId)||null;
  if(!tier) return null;
  if(S.studs-tier.cost<LOAN_FLOOR) return null;
  S.studs-=tier.cost;
  g.adTier=tier.id; g.adStrength=tier.strength; g.adDaysLeft=tier.days;
  save();
  return tier;
}
export function advanceDay(){
  const events=[];
  const p=S.project;
  if(p){
    if(S.studs-DEV_DAY_COST>=LOAN_FLOOR){
      S.studs-=DEV_DAY_COST;
      const add=pointsPerDayOf(p);
      p.pts.d+=add.d; p.pts.t+=add.t; p.pts.c+=add.c;
      p.daysLeft--;
      if(p.daysLeft<=0) events.push({type:"devdone",name:p.name});
    } else {
      events.push({type:"broke",name:p.name});
    }
  }
  for(const g of S.games){
    if(g.adDaysLeft>0){ g.adDaysLeft--; if(g.adDaysLeft<=0){ g.adDaysLeft=0; g.adStrength=0; } }
    const res=dayTick(g,Math.random,S.day%7,S.day);
    const revs=genReviews(g,res,S.day,g.prevName,Math.random);
    if(revs.length){ g.reviews=revs.concat(g.reviews); if(g.reviews.length>60) g.reviews.length=60; }
    S.studs+=res.studs;
    if(res.up+res.down>0) events.push({type:"ratings",id:g.id,up:res.up,down:res.down,players:Math.round(res.players)});
  }
  S.day++;
  save();
  return events;
}
