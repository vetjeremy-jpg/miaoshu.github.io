export const levels=[
 {name:'試接燈號',time:900,seq:[[0,0],[1,1],[2,0,1],[3.5,1],[4.5,0]]},
 {name:'雨夜慢車',time:690,seq:[[0,0],[1,1],[2,0,1.2],[3,1],[4.25,1],[5.25,0],[6.25,1,1.4],[7.2,0],[8.4,0],[9.3,1],[10.5,0,1.25],[12.3,1],[13.3,1],[14.3,0]]},
 {name:'北岸快車',time:550,seq:[[0,0],[.5,1],[1,0],[2,1,1.5],[2.75,0],[3.5,0],[4.5,1],[5,1],[6,0,1.25],[6.5,1],[7.5,1],[8.5,0],[9,1,1.5],[9.5,0],[10.5,0],[11.5,1],[12,0],[13,0,1],[13,1],[14.3,1],[15,0]]}
];
export const LEAD=1600;
export function create(level,assist=false){const lv=levels[level];return {level,assist,score:0,combo:0,bestCombo:0,hits:0,perfect:0,handled:0,drifts:[],done:false,states:[null,null],notes:lv.seq.map(([beat,lane,hold=0])=>({at:LEAD+lv.time*beat,end:LEAD+lv.time*(beat+hold),lane,hold:hold>0,status:'wait'}))};}
export function margin(g){return g.assist?285:g.level===0?235:g.level===1?175:150}
function settle(g,n,ok,msg){if(n.status==='hit'||n.status==='miss')return null;n.status=ok?'hit':'miss';g.handled++;g.states[n.lane]=null;if(ok){const d=Math.abs(n.drift);g.drifts.push(d);g.hits++;g.combo++;g.bestCombo=Math.max(g.bestCombo,g.combo);if(d<=72)g.perfect++;g.score+=(d<=72?100:70)+(n.hold?40:0)+Math.min(24,(g.combo-1)*2);}else{g.combo=0;}g.done=g.handled===g.notes.length;return {lane:n.lane,ok,msg,drift:n.drift??0}}
export function press(g,lane,t){
 if(g.done||g.states[lane])return null;
 const n=g.notes.filter(n=>n.lane===lane&&n.status==='wait').sort((a,b)=>Math.abs(a.at-t)-Math.abs(b.at-t))[0],w=margin(g);
 if(!n)return {lane,msg:'這一軌沒有待接燈號。'};
 if(Math.abs(t-n.at)>w)return {lane,msg:t<n.at?'太早，等車頭進金線。':'慢了一點，留意下一盞。'};
 n.drift=t-n.at;
 if(n.hold){g.states[lane]=n;n.status='holding';return {lane,hold:true,msg:'長號已接，按住直到車尾通過。'};}
 return settle(g,n,true,Math.abs(n.drift)<=72?'準點交接':n.drift<0?'交接成功・略早':'交接成功・略晚');
}
export function release(g,lane,t){const n=g.states[lane];if(!n)return null;return t>=n.end?settle(g,n,true,'長號交接完成'):settle(g,n,false,'太早放開，車尾還沒過金線。');}
export function tick(g,t){
 if(g.done)return [];
 const out=[];
 for(const n of g.notes){
  if(n.status==='wait'&&t>n.at+margin(g))out.push(settle(g,n,false,'錯過燈號，等下一盞。'));
  else if(n.status==='holding'&&t>=n.end)out.push(settle(g,n,true,'長號交接完成'));
 }
 return out.filter(Boolean);
}
