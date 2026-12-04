import { SEASON, PLATFORM_CUT } from "../data.js?v=4";
import { impressionsFor, adStrengthOf } from "./discover.js?v=4";
import { S } from "../state.js?v=4";
import { clamp } from "../util.js?v=4";
import { genreById, expectationFor, computeQuality } from "./quality.js?v=4";

export function appeal(g){
  const gen=genreById(g.genreId);
  return gen.pop*(0.75+0.35*(g.fitScore/100));
}
export function playthrough(g){
  return clamp(0.22+0.38*Math.min(1,appeal(g))+0.30*g.ratio,0.05,0.92);
}
export function bounceProb(g){
  return clamp(0.55-0.45*(g.quality/100)-0.10*(g.updBoost||0),0.04,0.6);
}
export function avgPlaytime(g){
  return clamp(3+0.45*g.quality+Math.sqrt(Math.max(0,g.pts.c))*0.5,2,60);
}
export function cohortRet(g,seg){
  const q=g.quality/100;
  const d1=clamp(0.18+0.50*q+0.15*Math.min(1,g.updBoost||0),0.10,0.85);
  const d27=clamp(d1*(0.55+0.35*q),0.05,0.80);
  const d828=clamp(d27*(0.60+0.30*q),0.03,0.70);
  return seg===1?d1:(seg===2?d27:d828);
}
function thumbUpProb(g){
  return clamp(1/(1+Math.exp(-(g.quality-g.expectation)/9)),0.05,0.95);
}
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
  g.lastPlay=avgPlaytime(g);
  const gross=players*g.lastPlay*0.05;
  const studs=Math.round(gross*PLATFORM_CUT);
  g.lastGross=Math.round(gross);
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
