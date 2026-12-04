import { S, save } from "../state.js?v=5";
import { pointsPerDayOf, computeQuality, expectationFor, initialRatio, repeatsFor, repeatPenaltyFor, allocScoreOf, fitScoreOf } from "./quality.js?v=5";
import { dayTick, applyUpdate } from "./players.js?v=5";
import { genReviews } from "./reviews.js?v=5";
import { UPDATE_TYPES, DEV_DAY_COST, LOAN_FLOOR, ADS, FEATURES, CREWS, THEMES, ART_STYLES, CAMERAS, AUDIENCES } from "../data.js?v=5";

export function crewOf(id){ return CREWS.find(c=>c.id===id)||CREWS[0]; }
export function artOf(id){ return ART_STYLES.find(a=>a.id===id)||ART_STYLES[0]; }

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
  const art=artOf(p.artStyle);
  const aud=AUDIENCES.find(a=>a.id===p.audience)||AUDIENCES[1];
  const g={
    id:"g"+S.released+"-"+Math.floor(Math.random()*1e6).toString(36),
    name:p.name,genreId:p.genreId,theme:p.theme,
    pts:{...p.pts},allocScore,fitScore,quality,expectation,repeatPenalty:penalty,repeats,
    ratio:initialRatio(quality,expectation),up:0,down:0,reviews:[],
    dauHist:[],active:0,wave:1.2,releaseDay:S.day,lastUpdateDay:S.day,
    updBoost:0,updateCount:0,earned:0,peak:0,
    lastBounce:0.4,lastPlay:8,prevName:prevSame?prevSame.name:null,
    // v5 depth
    artStyle:p.artStyle,camera:p.camera,audience:p.audience,features:p.features.slice(),
    crew:p.crew,passPrice:p.passPrice,boostsOn:p.boostsOn,adsIn:p.adsIn,icon:p.icon,
    featureData:p.features.map(id=>FEATURES.find(f=>f.id===id)).filter(Boolean),
    artSpeedMul:art.speed,audienceMarket:aud.market
  };
  if(p.sprint&&p.sprint.done&&p.sprint.score>0){
    g.wave+=0.9*(p.sprint.score/100);   // a strong final sprint buys a bigger launch
  }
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
// A work session (minigame) banks craft points scaled by how well you did.
export function applyShift(kind,score){
  const p=S.project;
  if(!p||!p.shift||p.shift.used) return null;
  const bonus=(score/100)*7;
  p.pts.d+=bonus*p.alloc.d*3;
  p.pts.t+=bonus*p.alloc.t*3;
  p.pts.c+=bonus*p.alloc.c*3;
  S.studs+=25;                 // session pay
  p.shift.used=true;
  p.lastShift={kind,score,day:S.day};
  save();
  return {bonus:Math.round(bonus*100)/100,studs:25};
}
// The optional launch sprint before shipping.
export function runSprint(score){
  const p=S.project;
  if(!p||p.sprint.done) return null;
  p.sprint={done:true,score:Math.round(score)};
  save();
  return p.sprint;
}
function rollWorld(events,rnd){
  const w=S.world;
  if(w.trendTheme){
    w.trendLeft--;
    if(w.trendLeft<=0){ events.push({type:"trendend",theme:w.trendTheme}); w.trendTheme=null; w.trendLeft=0; }
  } else if(rnd()<0.20){
    w.trendTheme=THEMES[Math.floor(rnd()*THEMES.length)%THEMES.length];
    w.trendLeft=4+Math.floor(rnd()*4);
    events.push({type:"trend",theme:w.trendTheme,days:w.trendLeft});
  }
  if(w.algoLeft>0){
    w.algoLeft--;
    if(w.algoLeft<=0) events.push({type:"algoend"});
  } else if(rnd()<0.07){
    w.algoLeft=3;
    events.push({type:"algo"});
  }
}
export function advanceDay(){
  const events=[];
  const p=S.project;
  if(p){
    const crew=crewOf(p.crew);
    const cost=DEV_DAY_COST+crew.cost;
    if(S.studs-cost>=LOAN_FLOOR){
      S.studs-=cost;
      const add=pointsPerDayOf(p);
      const spd=crew.speed*artOf(p.artStyle).speed;
      p.pts.d+=add.d*spd; p.pts.t+=add.t*spd; p.pts.c+=add.c*spd;
      p.daysLeft--;
      p.shift={used:false,day:S.day};   // a fresh work session every dev day
      if(p.daysLeft<=0) events.push({type:"devdone",name:p.name});
    } else {
      events.push({type:"broke",name:p.name});
    }
  }
  rollWorld(events,Math.random);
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
