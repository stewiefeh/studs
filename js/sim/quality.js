import { GENRES, fit } from "../data.js?v=4";
import { clamp } from "../util.js?v=4";

export function genreById(id){ return GENRES.find(g=>g.id===id) || GENRES[0]; }

export function allocScoreOf(alloc, genreId){
  const need=genreById(genreId).need;
  const miss=Math.abs(alloc.d-need.d)+Math.abs(alloc.t-need.t)+Math.abs(alloc.c-need.c);
  return clamp(100-miss*90,0,100);
}
export function fitScoreOf(genreId,theme){
  return clamp((fit(genreId,theme)+0.6)/1.6*100,0,100);
}
export function baseFromPoints(pts){
  const P=(pts.d||0)+(pts.t||0)+(pts.c||0);
  return 100*(1-Math.exp(-P/110));
}
export function computeQuality(pts,allocScore,fitScore,repeatPenalty){
  const base=baseFromPoints(pts);
  const q=base*(0.55+0.30*allocScore/100+0.25*fitScore/100)-repeatPenalty;
  return clamp(Math.round(q),5,99);
}
export function expectationFor(best){ return best>0? best*0.85 : 42; }
export function initialRatio(q,expectation){
  return clamp(1/(1+Math.exp(-(q-expectation)/9)),0.2,0.9);
}
export function repeatsFor(genreId,theme,games){
  return games.filter(g=>g.genreId===genreId&&g.theme===theme).length;
}
export function repeatPenaltyFor(repeats){ return Math.min(24,repeats*6); }
export function pointsPerDayOf(p){
  return { d:10*p.alloc.d, t:10*p.alloc.t, c:10*p.alloc.c };
}
