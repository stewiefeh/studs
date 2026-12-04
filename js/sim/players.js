import { SEASON, PLATFORM_CUT } from "../data.js?v=5";
import { impressionsFor, adStrengthOf } from "./discover.js?v=5";
import { S } from "../state.js?v=5";
import { clamp } from "../util.js?v=5";
import { genreById, expectationFor, computeQuality } from "./quality.js?v=5";

// v5: every customization choice feeds the machine here.
function featureMods(g){
  const list=g.features||[];
  let session=0, ret=0, appeal=0;
  for(const id of list){
    // FEATURES lookup avoided circular import: carried on g.featureData
  }
  return {session,ret,appeal};
}
// featureData is set at ship from data.js FEATURES; keep this tolerant of old saves
export function modsOf(g){
  const list=g.features||[];
  let session=0,ret=0,appeal=0;
  for(const f of (g.featureData||[])){
    session+=f.session||0; ret+=f.ret||0;
    if(f.genres&&f.genres.indexOf(g.genreId)>=0) appeal+=0.06;
  }
  return {session,ret,appeal};
}
export function appeal(g){
  const gen=genreById(g.genreId);
  const m=modsOf(g);
  const art=(g.artSpeedMul||1);
  return gen.pop*(0.75+0.35*(g.fitScore/100))*(1+m.appeal)*art*(g.audienceMarket||1);
}
export function playthrough(g){
  return clamp(0.22+0.38*Math.min(1,appeal(g))+0.30*g.ratio,0.05,0.92);
}
export function bounceProb(g){
  let b=clamp(0.55-0.45*(g.quality/100)-0.10*(g.updBoost||0),0.04,0.6);
  if(g.adsIn) b=clamp(b+0.05,0.04,0.7);
  return b;
}
export function avgPlaytime(g){
  const m=modsOf(g);
  let t=clamp(3+0.45*g.quality+Math.sqrt(Math.max(0,g.pts.c))*0.5+m.session,2,75);
  if(g.adsIn) t*=0.85;
  return t;
}
export function cohortRet(g,seg){
  const q=g.quality/100;
  const m=modsOf(g);
  const d1=clamp(0.18+0.50*q+0.15*Math.min(1,g.updBoost||0)+m.ret,0.10,0.88);
  const d27=clamp(d1*(0.55+0.35*q),0.05,0.80);
  const d828=clamp(d27*(0.60+0.30*q),0.03,0.70);
  return seg===1?d1:(seg===2?d27:d828);
}
function thumbUpProb(g){
  return clamp(1/(1+Math.exp(-(g.quality-g.expectation)/9)),0.05,0.95);
}
// One day of live operation. Returns the full money breakdown so analytics can show it.
export function dayTick(g,rnd,dow,today){
  g.wave=Math.max(0,(g.wave||0)*0.78);
  const sinceUpdate=Math.max(0,today-g.lastUpdateDay);
  const decay=clamp(0.52+0.28*(g.quality/100)+0.18*Math.max(0,1-sinceUpdate/14),0.35,0.9);
  const impressions=impressionsFor(g,S,dow,today);
  const players=impressions*playthrough(g);
  g.active=g.active*decay+players;
  g.dauHist.push(Math.round(g.active));
  if(g.dauHist.length>21) g.dauHist.shift();
  if(g.active>g.peak) g.peak=g.active;
  const nRatings=Math.round(players*0.06*rnd());
  let up=0,down=0;
  const pUp=thumbUpProb(g);
  for(let i=0;i<nRatings;i++){ if(rnd()<pUp) up++; else down++; }
  g.up+=up; g.down+=down;
  const total=g.up+g.down;
  g.ratio=total>0? g.up/total : g.ratio;
  g.lastImpressions=impressions;
  g.lastPlayers=players;
  g.lastBounce=bounceProb(g);
  const play=avgPlaytime(g);
  g.lastPlay=play;
  // ---- revenue streams (all read live-off the same day's numbers) ----
  const base=players*play*0.05;                                  // in-game spending
  const prem=players*0.12*Math.min(play,40)*0.028;               // Premium payouts: engagement-based
  let pass=0;
  if(g.passPrice>0){
    const sensitivity=clamp(0.030-g.passPrice/12000,0.002,0.05);
    const sales=players*sensitivity*(0.8+0.4*rnd());
    pass=sales*g.passPrice;
    g.lastPassSales=Math.round(sales);
  } else g.lastPassSales=0;
  const boost=g.boostsOn?players*0.05*7:0;                       // dev products: steady small spend
  const ads=g.adsIn?players*1.2:0;                               // in-game ad impressions
  const gross=base+prem+pass+boost+ads;
  const studs=Math.round(gross*PLATFORM_CUT);
  g.lastGross=Math.round(gross);
  g.lastRev={base:Math.round(base*PLATFORM_CUT),prem:Math.round(prem*PLATFORM_CUT),
    pass:Math.round(pass*PLATFORM_CUT),boost:Math.round(boost*PLATFORM_CUT),ads:Math.round(ads*PLATFORM_CUT)};
  g.earned+=studs;
  return {players,impressions,up,down,studs};
}
export function applyUpdate(g,type,rnd,today){
  g.pts.d+=type.pts.d||0;
  g.pts.t+=type.pts.t||0;
  g.pts.c+=type.pts.c||0;
  g.quality=computeQuality(g.pts,g.allocScore,g.fitScore,g.repeatPenalty);
  let wave=type.wave;
  if(type.risky) wave*=0.7+rnd()*0.8;
  g.wave=(g.wave||0)+wave;
  g.lastUpdateDay=today;
  g.updBoost=(g.updBoost||0)+1;
  g.updateCount=(g.updateCount||0)+1;
  return wave;
}
