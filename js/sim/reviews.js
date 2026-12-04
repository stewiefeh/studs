import { pick } from "../util.js?v=5";

const TPL={
  updated:["the update actually fixed my issues, came back","new content is genuinely good, keep it up","this is what i wanted from day one","update brought me back, worth it"],
  bounce:["boring after a minute, left","nothing to do right when you spawn, fix the first minute","clicked off so fast lol","lost me in the first 60 seconds"],
  short:["ran out of stuff to do way too fast","feels like a demo, where is the rest?","fun for five minutes then nothing","needs way more content"],
  stale:["same game every week, where is the update?","dev abandoned this lol","was great, now it feels dead","waiting on an update"],
  repeat:["isn't this just [prev] again?","same idea as the last one, pass","recycling much?"],
  great:["addicted, send help","i play this every day with my friends","underrated gem, tell your friends","best thing i played this week"],
  bad:["half of what the title promises is missing","glitches in the first five minutes","who playtested this?","not fun, sorry"],
  mehUp:["solid little game","no complaints, no hype","does what it says","pretty decent honestly"],
  mehDown:["it's fine, kills time","good with friends, mid alone","kinda mid but it works","okay i guess, nothing special"]
};


export function genReviews(g,tickRes,day,prevName,rnd){
  const players=tickRes.players;
  if(players<5) return [];
  const count=Math.max(1,Math.min(3,Math.round(players*0.015)));
  const dsu=day-g.lastUpdateDay;
  const causes=[];
  if(g.updateCount>0&&dsu<=2) causes.push("updated");
  if(g.lastBounce>0.35) causes.push("bounce");
  if(g.lastPlay<8) causes.push("short");
  if(dsu>10) causes.push("stale");
  if(g.repeatPenalty>0) causes.push("repeat");
  if(g.quality-g.expectation>10) causes.push("great");
  if(g.quality-g.expectation<-8) causes.push("bad");
  if(causes.length===0) causes.push("neutral");
  const out=[];
  // The thumb always matches what the comment says: causes with a clear
  // feeling get that feeling, and the lukewarm pool splits by side.
  const POS={updated:1,great:1};
  for(let i=0;i<count;i++){
    const cause=causes[Math.floor(rnd()*causes.length)%causes.length];
    let up,text;
    if(POS[cause]){ up=true; text=pick(rnd,TPL[cause]); }
    else if(cause==="neutral"){ up=rnd()<0.5; text=pick(rnd,up?TPL.mehUp:TPL.mehDown); }
    else { up=false; text=pick(rnd,TPL[cause]); }
    text=text.replace("[prev]",prevName||"your last game");
    out.push({day,up,text,cause});
  }
  return out;
}
