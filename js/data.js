export const GENRES=[
  {id:"obby",name:"Obby",pop:0.9,need:{d:0.25,t:0.35,c:0.40}},
  {id:"tycoon",name:"Tycoon",pop:1.0,need:{d:0.30,t:0.35,c:0.35}},
  {id:"horror",name:"Horror",pop:0.85,need:{d:0.35,t:0.25,c:0.40}},
  {id:"rpg",name:"RPG",pop:0.95,need:{d:0.35,t:0.30,c:0.35}},
  {id:"sim",name:"Simulator",pop:0.9,need:{d:0.25,t:0.40,c:0.35}},
  {id:"party",name:"Party",pop:1.05,need:{d:0.40,t:0.25,c:0.35}}
];
export const THEMES=["City","Space","Pirates","Haunted","Anime","Farm","Racing","School"];
const FIT_TABLE={
  "horror|Haunted":1.0,"horror|School":0.35,"horror|City":0.25,
  "obby|Racing":0.55,"obby|City":0.4,"obby|Space":0.3,
  "tycoon|Farm":0.9,"tycoon|City":0.7,"tycoon|Space":0.35,
  "rpg|Anime":0.85,"rpg|Pirates":0.7,"rpg|Haunted":0.35,
  "sim|City":0.8,"sim|Farm":0.75,"sim|Racing":0.5,
  "party|School":0.8,"party|Anime":0.5,"party|Space":0.4,
  "party|Haunted":-0.35,"sim|Pirates":-0.2,"obby|Farm":-0.15
};
export function fit(genre,theme){
  const k=genre+"|"+theme;
  return (k in FIT_TABLE)?FIT_TABLE[k]:0.15;
}
export const LENGTHS=[
  {id:"short",name:"Short",days:5,blurb:"5 days"},
  {id:"medium",name:"Medium",days:10,blurb:"10 days"},
  {id:"long",name:"Long",days:20,blurb:"20 days"}
];
export function daysFor(lenId){ const l=LENGTHS.find(x=>x.id===lenId); return l?l.days:10; }
export const SEASON=[0.95,0.80,0.80,0.85,0.90,1.25,1.10]; // Sun..Sat
export const DAY_NAMES=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export const DEV_DAY_COST=60;      // studs per dev day
export const LOAN_FLOOR=-600;      // how far in the red dev time can push you
export const PLATFORM_CUT=0.7;     // you keep 70%, the platform takes 30%
export const UPDATE_TYPES=[
  {id:"content",name:"Content drop",pts:{d:0,t:0,c:12},wave:1.3,cost:200,cls:"btn-blue",desc:"New maps, items, quests. The big explore wave."},
  {id:"quality",name:"Quality patch",pts:{d:8,t:8,c:0},wave:0.5,cost:150,cls:"btn-yellow",desc:"Polish, fixes, a smoother first minute."},
  {id:"big",name:"Big update",pts:{d:6,t:6,c:10},wave:1.7,risky:true,cost:500,cls:"btn-red",desc:"Everything at once. Biggest wave, higher variance."}
];
export const ADS=[
  {id:"starter",name:"Starter blitz",cost:150,days:3,strength:25},
  {id:"push",name:"Discovery push",cost:500,days:3,strength:60},
  {id:"front",name:"Front page",cost:1500,days:5,strength:120}
];
export const NAME_A=["Super","Mega","Tiny","Galaxy","Ninja","Pixel","Robo","Silly","Epic","Cursed","Neon","Turbo"];
export const NAME_B=["Tycoon","Rush","Party","World","Quest","Sim","Blast","City","Farm","Frenzy","Islands","Tower"];
