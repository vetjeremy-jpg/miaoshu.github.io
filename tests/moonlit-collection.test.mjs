import assert from "node:assert/strict";
import {network,inspect,route,mailTurn,chart,chartWin,theatre,cardPlay,cards,enemyTurn,deal,intent} from "../games/moonlit-core.mjs";
for(let k=0;k<100;k++){
 for(let n=5;n<=9;n++){
  const r=network(k*23,n);
  assert.equal(inspect(r.exact,n,r.source).win,true);
  assert.equal(inspect(r.pieces,n,r.source).win,false);
  assert.deepEqual(network(k*23,n).pieces,r.pieces);
 }
 for(let l=0;l<7;l++){
  const c=chart(l,k);assert.equal(c.grid.length,c.n);
  assert(c.grid.every(x=>x.length===c.n));
  assert(chartWin(c.grid.flat(),c));
  assert(!chartWin(Array(c.n*c.n).fill(0),c));
 }
 for(let l=0;l<3;l++){
  const c=route(l,k), q=[{pos:c.from,t:0,bags:0,pick:0,done:0,lives:3}], seen=new Set();let win=false;
  for(let i=0;i<q.length&&!win;i++){const s=q[i];if(s.win){win=true;break;}
   for(const a of [0,1,2,3,"wait","send"]){const t=mailTurn(s,c,a);if(!t||t.hit)continue;
    const key=[t.pos,t.t%c.path.length,t.bags,t.pick,t.done].join(",");if(!seen.has(key)){seen.add(key);q.push(t);}
   }
  }
  assert(win,"unwinnable map "+l+" "+k);
 }
}
let wins=0;
for(let k=0;k<100;k++){
 const s=theatre(k);
 for(let t=0;t<70&&s.hp>0;t++){
  if(s.foe===0){if(s.act===2){wins++;break;}s.deck.push(s.act===0?"finale":"bell");s.act++;s.hp=Math.min(42,s.hp+12);deal(s);}
  while(true){
   const [hit]=intent(s);const options=s.hand.map((id,i)=>({i,c:cards[id],id})).filter(o=>o.c[1]<=s.energy);
   const value=({c,id})=>c[3]>=s.foe+(id==="note"?0:s.foeShield)?100:c[3]*1.2+(Math.min(Math.max(0,hit-s.weak-s.guard),c[4]+c[5]))*1.23+Math.min(42-s.hp,c[6])*1.3-c[1]*4;
   options.sort((a,b)=>value(b)-value(a));if(!options.length||!cardPlay(s,options[0].i)||!s.foe)break;
  }
  if(s.foe>0)enemyTurn(s);
 }
}
assert(wins>70);console.log("Passed: 500 solvable networks, 700 clue layouts, 300 courier routes without damage; deck heuristic wins "+wins+"/100");
