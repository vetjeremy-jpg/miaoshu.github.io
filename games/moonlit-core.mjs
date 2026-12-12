
export const catalog = [
 {id:"courier",title:"霧港夜郵",type:"01 · 潛行策略",ink:"#99dac8",wash:"#244946",desc:"替收不到白天信件的人送信。踩進燈光前，先算好巡夜鐘聲。",guide:"方向鍵或下方箭頭移動，也可點相鄰格。每走一步、等待或送信，巡燈就換一格。拾取雙封信，站上兩扇門各按一次送信，再去出口。紫紅色星芒標示下一回合巡燈的位置。"},
 {id:"theatre",title:"子夜放映室",type:"02 · 牌組構築",ink:"#f6c287",wash:"#523548",desc:"用回憶當牌，在三幕奇談裡拆穿幻影，並決定要把哪段回憶帶到下一幕。",guide:"每回合有三點火光。打牌前先讀幻影的意圖，用護盾擋傷害，或搶先令對手失去行動機會。回合結束會補滿手牌；過一幕選一張牌加進牌組。"},
 {id:"wires",title:"銀河修復局",type:"03 · 星路連線",ink:"#a7c9ff",wash:"#293d64",desc:"旋轉星路，讓觀測站重新收到訊號。到了深空，接通不難，難在一條線都不能漏接。",guide:"點格子旋轉九十度，讓中央發光的星核接通所有星路。每條線兩端都要接合，不可伸出邊界。可以撤回上一步。"},
 {id:"atlas",title:"失落星圖",type:"04 · 邏輯解謎",ink:"#c7b2fa",wash:"#453a69",desc:"依照星圖旁的數字定位星光，拼出燈塔、新月或一封沒寄出的信。",guide:"每個數字是一段連續亮格的長度，相鄰兩段至少隔一格。可切換塗亮或標空。右鍵也能標空。圖案符合所有提示即過關。"},
 {id:"meteor",title:"流星採集夜",type:"05 · 即時動作",ink:"#f1acb7",wash:"#573054",desc:"在碎石抵達前搶回星種。連續收集能補披風的能量，留到最危險的時候衝刺。",guide:"用方向鍵（或 WASD）移動，空白鍵衝刺。手機在場地按住並拖曳引導，或點方向鍵。連續採星可提早補滿衝刺；被撞會斷連擊。採滿星種並撐過倒數。"}
];
export const rot = n => ((n << 1) | (n >>> 3)) & 15;
export const point = (i,n) => [i%n,Math.floor(i/n)];
export const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
export const step=(i,k,n)=>{const [x,y]=point(i,n),[dx,dy]=dirs[k],a=x+dx,b=y+dy;return a>=0&&a<n&&b>=0&&b<n?a+n*b:-1;};
export function random(seed){let s=(seed|0)||1;return ()=>((s=(Math.imul(s,1664525)+1013904223)|0)>>>0)/4294967296;}
export function shuffle(list,r){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function hash(s){return [...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)>>>0;}
export function network(seed,n){
 const r=random(seed), source=Math.floor(n/2)*(n+1), exact=Array(n*n).fill(0), stack=[source], seen=new Set(stack);
 while(stack.length){const i=stack.at(-1);const k=shuffle([0,1,2,3],r).find(d=>{const j=step(i,d,n);return j>=0&&!seen.has(j);});
  if(k===undefined){stack.pop();continue;}const j=step(i,k,n);exact[i]|=1<<k;exact[j]|=1<<((k+2)%4);seen.add(j);stack.push(j);
 }
 const pieces=exact.map((p,i)=>{if(i!==source)for(let t=Math.floor(r()*4);t>0;t--)p=rot(p);return p;});
 if(inspect(pieces,n,source).win)pieces[0]=rot(pieces[0]);
 return {pieces,source,exact};
}
export function inspect(a,n,source){
 const seen=new Set([source]), queue=[source];let leaks=0;
 for(let h=0;h<queue.length;h++){const i=queue[h];for(let d=0;d<4;d++)if(a[i]&(1<<d)){
  const j=step(i,d,n);if(j<0||!(a[j]&(1<<((d+2)%4))))leaks++;else if(!seen.has(j)){seen.add(j);queue.push(j);}
 }}
 return {seen,leaks,win:!leaks&&seen.size===a.length};
}
const charts=[
 ["燈塔","00100 01110 00100 00100 01110"],
 ["信封","11111 11011 10101 10001 11111"],
 ["新月","00111 01110 11100 11000 11000 11100 01110 00111"],
 ["星門","00111100 01100110 11000011 11011011 11011011 11000011 01100110 00111100"],
 ["夜貓","11000011 11100111 11111111 10111101 11111111 01111110 00111100 00011000"],
 ["窗外","11111111 10011001 10111001 10011011 11111111 11011001 10011001 11111111"],
 ["山城","00010000 00111000 01111100 11000110 11010111 11111111 10100101 11111111"]
];
export function clues(row){const a=[];let n=0;for(const bit of [...row,0]){if(bit===1)n++;else if(n){a.push(n);n=0;}}return a.length?a:[0];}
export function chart(level,seed){
 const [name,encoded]=charts[level?1+(level-1+(seed%6))%6:0];
 const grid=encoded.split(" ").map(row=>[...row.padEnd(encoded.split(" ").length,"0")].map(Number));
 const n=grid.length;return {name,n,grid,rows:grid.map(clues),cols:grid[0].map((_,x)=>clues(grid.map(row=>row[x])))};
}
export function chartWin(flat,c){
 const rows=Array.from({length:c.n},(_,i)=>flat.slice(i*c.n,(i+1)*c.n));const sig=xs=>xs.join(",");
 return rows.every((r,y)=>sig(clues(r))===sig(c.rows[y]))&&rows[0].every((_,x)=>sig(clues(rows.map(r=>r[x])))===sig(c.cols[x]));
}
const maps=[
 ["S..#...","##...#A","....#..",".##....","..P..#B",".#..Q..",".....#E"],
 ["S....#A",".#.#...","..P#.##","#..#...","...Q#..","..#..B.",".....#E"],
 ["S...#A.","..#....",".P#.#..","....#..",".#..Q..","..#..#B",".....#E"]
];
export function route(level,seed){
 const n=7,r=random(seed+level),m=maps[level%maps.length].join("").split("");
 if(r()<.5)for(let y=0;y<n;y++){const a=m.splice(y*n,n);m.splice(y*n,0,...a.reverse());}
 const from=m.indexOf("S"),goal=m.indexOf("E"),doors=[m.indexOf("A"),m.indexOf("B")],packs=[m.indexOf("P"),m.indexOf("Q")];
 const p=m.map((c,i)=>c==="."?i:-1).filter(i=>i>=0);const path=shuffle(p,r).slice(0,5+level%3);
 const extra=shuffle(p.filter(i=>!path.includes(i)),r).slice(0,path.length);
 return {m,n,from,goal,doors,packs,path,extra,level};
}
export function lamps(c,t){const [a,b]=[c.path[t%c.path.length],c.extra[(t+2)%c.extra.length]];return c.level>=2?[a,b]:[a];}
export function mailTurn(s,c,action){
 let {pos,t,bags,done,lives}=s;
 if(action==="send"){const k=c.doors.indexOf(pos);if(k<0||done&(1<<k)||!bags)return null;bags--;done|=1<<k;}
 else if(action!=="wait"){const j=step(pos,action,c.n);if(j<0||c.m[j]==="#")return null;pos=j;}
 t++;let pick=s.pick;let hit=lamps(c,t).includes(pos);
 if(hit){lives--;pos=c.from;}
 const z=c.packs.indexOf(pos);if(z>=0&&!(pick&(1<<z))){pick|=1<<z;bags++;}
 return {pos,t,bags,done,lives,pick,hit,win:pos===c.goal&&done===3&&lives>0};
}
export const cards={
 match:["擦亮火柴",1,"造成 6 點傷害",6,0,0,0],
 coat:["借一件大衣",1,"獲得 6 點護盾",0,6,0,0],
 ticket:["揉皺的戲票",0,"造成 3 點傷害",3,0,0,0],
 scissors:["剪斷膠卷",2,"造成 13 點傷害",13,0,0,0],
 sign:["改寫字幕",1,"造成 3 點傷害，削弱對手 4 點攻擊",3,0,4,0],
 tea:["一杯熱茶",1,"回復 4 點生命，獲得 3 點護盾",0,3,0,4],
 finale:["落幕之前",2,"造成 18 點傷害",18,0,0,0],
 veil:["放下布幕",1,"獲得 10 點護盾",0,10,0,0],
 bell:["下一場鐘聲",0,"造成 5 點傷害，削弱 2 點攻擊",5,0,2,0],
 note:["未讀的手札",1,"穿過格擋造成 10 點傷害",10,0,0,0]
};
export const starting=["match","match","coat","coat","ticket","ticket","scissors","sign","tea"];
export const enemies=[
 ["空椅上的人",29,[[7,0],[10,0],[4,5]]],
 ["反光裡的替身",42,[[11,0],[4,8],[13,0],[8,4]]],
 ["不肯落幕的放映師",58,[[13,0],[7,7],[16,0],[10,4]]]
];
export function intent(s){return enemies[s.act][2][s.turn%enemies[s.act][2].length];}
export function cardPlay(s,i){
 const id=s.hand[i], c=cards[id];if(!c||s.energy<c[1]||s.foe<=0||s.hp<=0)return false;
 s.hand.splice(i,1);s.discard.push(id);s.energy-=c[1];s.guard+=c[4];s.weak+=c[5];s.hp=Math.min(42,s.hp+c[6]);
 let damage=c[3];if(id!=="note"){const absorbed=Math.min(damage,s.foeShield);damage-=absorbed;s.foeShield-=absorbed;}s.foe=Math.max(0,s.foe-damage);
 return true;
}
export function draw(s){while(s.hand.length<5){if(!s.pile.length){s.pile=shuffle(s.discard,s.r);s.discard=[];}if(!s.pile.length)break;s.hand.push(s.pile.pop());}}
export function enemyTurn(s){
 if(s.hp<=0||s.foe<=0)return;const [hit,armor]=intent(s);
 s.hp=Math.max(0,s.hp-Math.max(0,hit-s.weak-s.guard));s.foeShield=armor;s.weak=0;s.guard=0;s.turn++;s.energy=3;
 s.discard.push(...s.hand);s.hand=[];draw(s);
}
export function deal(s){
 s.hand=[];s.pile=shuffle(s.deck,s.r);s.discard=[];s.turn=0;s.energy=3;s.guard=0;s.weak=0;s.foeShield=0;s.foe=enemies[s.act][1];draw(s);
}
export function theatre(seed){const s={r:random(seed),hp:42,act:0,deck:[...starting]};deal(s);return s;}
