
import {catalog,rot,point,dirs,step,random,shuffle,hash,network,inspect,chart,chartWin,route,lamps,mailTurn,cards,enemies,intent,cardPlay,enemyTurn,deal,theatre} from "./moonlit-core.mjs?v=arcade20261212a";
const $=id=>document.getElementById(id);
const play=$("play"),report=$("report"),stats=$("stats"),stage=$("stage");
const key="moonlit-arcade-20261212";
let records={};
try{const raw=JSON.parse(localStorage.getItem(key)||"{}");if(raw&&typeof raw==="object"&&!Array.isArray(raw))records=raw;}catch{}
let dispose=()=>{}, active=null, seed=0, daily=false, day="";
function updateCollection(){const earned=catalog.filter(g=>records[g.id]).length;$("collection").textContent=earned+"／5 枚月印　·　完成初次通關即可收藏";}
updateCollection();
function saveMark(){
 records[active.id]=true;if(daily)records["daily:"+day]=true;
 try{const dates=Object.keys(records).filter(x=>x.startsWith("daily:")).sort();for(const k of dates.slice(0,-40))delete records[k];localStorage.setItem(key,JSON.stringify(records));}catch{}
 updateCollection();
}
function label(...bits){stats.replaceChildren();for(const bit of bits){const s=document.createElement("span");s.textContent=bit;stats.append(s);}}
function button(title,fn,container,opts={}){
 const b=document.createElement("button");b.type="button";b.textContent=title;b.onclick=fn;
 if(opts.key)b.dataset.key=opts.key;if(opts.cls)b.className=opts.cls;if(opts.disabled)b.disabled=true;
 if(opts.pressed!==undefined)b.setAttribute("aria-pressed",String(opts.pressed));
 container.append(b);return b;
}
function panel(cls){const d=document.createElement("div");d.className=cls;play.append(d);return d;}
function grid(n,extra=false){
 const b=panel("board");b.style.gridTemplateColumns=(extra?"minmax(2rem,auto) ":"")+"repeat("+n+",minmax(0,1fr))";return b;
}
function cell(board,num,title,symbol,cls,fn){
 const b=button(symbol,fn,board,{cls:"cell "+cls,key:"cell-"+num});b.setAttribute("aria-label",title);return b;
}
function focusGuard(render){
 const key=document.activeElement?.dataset.key;play.replaceChildren();render();
 if(key)[...play.querySelectorAll("[data-key]")].find(el=>el.dataset.key===key&&!el.disabled)?.focus({preventScroll:true});
}
function showResult(success,msg,next){
 if(success)saveMark();
 report.textContent=msg+(daily&&success?"　今日挑戰完成。":"");
 if(next)button("下一關 →",next,panel("toolbar"));
}
function localDay(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function open(id,{same=false,isDaily=false}={}){
 const g=catalog.find(item=>item.id===id);if(!g)return;
 dispose();dispose=()=>{};active=g;
 if(!same){daily=isDaily;day=localDay();seed=daily?hash(day):Math.floor(Math.random()*4294967296);}
 $("lobby").hidden=true;$("choose").hidden=true;stage.hidden=false;
 $("game-name").textContent=g.title;$("genre").textContent=g.type;$("guide").textContent=g.guide;
 $("seed").textContent=daily?day+" 每日挑戰"+(records["daily:"+day]?" · 已完成":""):"自由遊玩";
 report.textContent="";play.replaceChildren();label();
 ({courier,wires,atlas,theatre:cinema,meteor})[id]();
 if(!same){$("game-name").focus({preventScroll:true});stage.scrollIntoView({block:"start"});}
}
$("games").onclick=e=>{const g=e.target.closest("[data-game]");if(g)open(g.dataset.game);};
$("daily").onclick=()=>open(catalog[hash(localDay())%catalog.length].id,{isDaily:true});
$("restart").onclick=()=>{if(active)open(active.id,{same:true});};
$("back").onclick=e=>{
 e.preventDefault();const id=active?.id;dispose();dispose=()=>{};active=null;play.replaceChildren();
 stage.hidden=true;$("choose").hidden=false;$("lobby").hidden=false;
 $("games").querySelector('[data-game="'+id+'"] button')?.focus({preventScroll:true});$("choose").scrollIntoView({block:"start"});
};
const arrows={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3};
function controls(fn){
 const d=panel("move");
 for(const [i,txt,action] of [[2,"↑",0],[4,"←",3],[5,"↓",2],[6,"→",1]]){
  const b=button(txt,()=>fn(action),d,{key:"dir-"+action});b.style.gridColumn=String((i-1)%3+1);b.style.gridRow=String(Math.ceil(i/3));b.setAttribute("aria-label",["往上","往右","往下","往左"][action]);
 }
 return d;
}
function courier(){
 let level=daily?2:0,c,s;
 const start=()=>{c=route(level,seed);s={pos:c.from,t:0,bags:0,pick:0,done:0,lives:3};report.textContent="第一響前，找好路再走。";render();};
 function move(a){
  if(s.win||!s.lives)return;
  const next=mailTurn(s,c,a);if(!next){report.textContent=a==="send"?"帶信走到尚未收信的門前。":"這邊走不通。";return;}
  s=next;report.textContent=s.hit?"被燈照到了，退回起點。已撿起的信仍在。":a==="send"?"門縫裡伸出一隻手，收下了你的信。":"";
  render();
 }
 function render(){focusGuard(()=>{
  label("街區 "+(level+1),"鐘響 "+s.t,"手中信件 "+s.bags,"已送 "+(Number(Boolean(s.done&1))+Number(Boolean(s.done&2)))+"/2","護符 "+s.lives);
  const b=grid(c.n),future=lamps(c,s.t+1);
  c.m.forEach((type,i)=>{
   const [x,y]=point(i,c.n),d=dirs.findIndex((_,n)=>step(s.pos,n,c.n)===i);
   const p=c.packs.indexOf(i),q=c.doors.indexOf(i);
   const name=i===s.pos?"你的位置":future.includes(i)?"下一步巡燈":q>=0?(s.done&(1<<q)?"已送達":"收信門"):p>=0&&!(s.pick&(1<<p))?"待拾取信件":type==="E"?"出口":type==="#"?"牆":"小徑";
   const symbol=i===s.pos?"◆":future.includes(i)?"✷":q>=0?(s.done&(1<<q)?"✓":"▤"):p>=0&&!(s.pick&(1<<p))?"✉":type==="E"?"▰":type==="#"?"":"·";
   const cls=i===s.pos?"actor":future.includes(i)?"danger":type==="#"?"wall":"";
   cell(b,i,(y+1)+" 列 "+(x+1)+" 欄："+name,symbol,cls,()=>{
    if(d>=0)move(d);else if(i===s.pos)move("send");else report.textContent="先移動到相鄰格。";
   });
  });
  controls(move);
  const bar=panel("toolbar");
  button("等待一拍",()=>move("wait"),bar,{key:"wait",disabled:!!s.win||!s.lives});
  button("送信",()=>move("send"),bar,{key:"send",disabled:!!s.win||!s.lives||!s.bags||!c.doors.includes(s.pos)||!!(s.done&(1<<c.doors.indexOf(s.pos)))});
  if(s.win)showResult(true,"霧裡的兩封信都送到了。",daily?null:()=>{level++;start();});
  if(!s.lives){report.textContent="三枚護符用完了。可以從本街區再試一次。";button("重試本街區",start,bar);}
 });}
 const press=e=>{const d=arrows[e.key];if(Number.isInteger(d)&&document.activeElement?.closest("#stage")){e.preventDefault();move(d);}};
 window.addEventListener("keydown",press);dispose=()=>window.removeEventListener("keydown",press);start();
}
function wires(){
 let level=daily?3:0,n,c,undo,won;
 const start=()=>{n=Math.min(9,5+level);c=network(seed+level*373,n);undo=[];won=false;report.textContent="先找邊角，再逐步接回中央。";render();};
 function render(){focusGuard(()=>{
  const result=inspect(c.pieces,n,c.source);won=result.win;
  label("深度 "+(level+1),"亮起 "+result.seen.size+"/"+(n*n),"亮區斷點 "+result.leaks,"步數 "+undo.length);
  const b=grid(n);
  c.pieces.forEach((mask,i)=>{
   const [x,y]=point(i,n);
   const btn=cell(b,i,(y+1)+" 列 "+(x+1)+" 欄："+(i===c.source?"星核，固定":dirs.map((_,d)=>mask&(1<<d)?["北","東","南","西"][d]:"").filter(Boolean).join("、")),"",result.seen.has(i)?"lit":"",()=>{
    if(i===c.source||won)return;undo.push(i);c.pieces[i]=rot(c.pieces[i]);report.textContent="";render();
   });
   const segments=["M20 20V0","M20 20H40","M20 20V40","M20 20H0"].filter((_,d)=>mask&(1<<d)).join(" ");
   btn.innerHTML='<svg class="wire" aria-hidden="true" viewBox="0 0 40 40"><path d="'+segments+'" stroke="currentColor" stroke-width="4"/><circle cx="20" cy="20" r="'+(i===c.source?8:4)+'" fill="currentColor"/></svg>';
  });
  button("撤回一步",()=>{const i=undo.pop();if(i!==undefined)c.pieces[i]=rot(rot(rot(c.pieces[i])));report.textContent="";render();},panel("toolbar"),{key:"undo",disabled:!undo.length||won});
  if(won)showResult(true,"訊號已抵達每一顆星。",daily?null:()=>{level++;start();});
 });}
 start();
}
function atlas(){
 let level=daily?1:0,c,a,mode,won,last;
 const start=()=>{c=chart(level,seed);a=Array(c.n*c.n).fill(0);mode=1;won=false;last=[];report.textContent="不用猜圖案，先從最長的數字下手。";render();};
 function paint(i,v){if(won)return;last.push([i,a[i]]);a[i]=a[i]===v?0:v;report.textContent="";render();}
 function clue(b,string,row){const d=document.createElement("span");d.className="clue"+(row?" row-clue":"");d.textContent=string;b.append(d);}
 function render(){focusGuard(()=>{
  won=chartWin(a,c);label("圖譜 "+(level+1),c.n+" × "+c.n,"已點亮 "+a.filter(v=>v===1).length);
  const b=grid(c.n,true);clue(b,"",false);c.cols.forEach(col=>clue(b,col.join("\n"),false));
  for(let y=0;y<c.n;y++){
   clue(b,c.rows[y].join(" "),true);
   for(let x=0;x<c.n;x++){
    const i=y*c.n+x,v=a[i];
    const btn=cell(b,i,(y+1)+" 列 "+(x+1)+" 欄，列提示 "+c.rows[y].join("、")+"，欄提示 "+c.cols[x].join("、")+"；"+["未標","亮格","空格"][v],["","✦","×"][v],["","filled","cross"][v],()=>paint(i,mode));
    btn.oncontextmenu=e=>{e.preventDefault();paint(i,2);};
   }
  }
  const bar=panel("toolbar");
  button("✦ 塗亮",()=>{mode=1;render();},bar,{key:"fill",pressed:mode===1,disabled:won});
  button("× 標空",()=>{mode=2;render();},bar,{key:"cross",pressed:mode===2,disabled:won});
  button("撤回一步",()=>{const [i,v]=last.pop();a[i]=v;render();},bar,{key:"undo",disabled:!last.length||won});
  if(won)showResult(true,"星圖現形：「"+c.name+"」。",daily||level>=6?null:()=>{level++;start();});
 });}
 start();
}
function cinema(){
 const s=theatre(seed);let offer=[];
 function render(){focusGuard(()=>{
  label("第 "+(s.act+1)+" 幕／3","生命 "+s.hp+"/42","火光 "+s.energy+"/3","護盾 "+s.guard,"牌庫 "+s.pile.length);
  const [hit,armor]=intent(s);
  const enemy=panel("enemy");
  enemy.innerHTML="<b>"+enemies[s.act][0]+"　"+s.foe+" 生命</b><span>"+(s.foe>0?"意圖：攻擊 "+Math.max(0,hit-s.weak)+(armor?"，然後格擋 "+armor:"")+"　·　現有格擋 "+s.foeShield:"此幕已落幕")+"</span>";
  if(!s.hp){report.textContent="燈熄了。下次試試留一張護盾牌給高傷害回合。";return;}
  if(!s.foe){
   if(s.act===2){showResult(true,"三幕全勝。空座上，還留著一張沒有名字的票。");return;}
   report.textContent="選一份回憶加入牌組。進入下一幕時回復 12 點生命。";
   if(!offer.length)offer=shuffle(["finale","veil","bell","note","tea","sign"],s.r).slice(0,3);
   const row=panel("deck");
   offer.forEach(id=>button(cards[id][0]+" · "+cards[id][2],()=>{s.deck.push(id);s.act++;s.hp=Math.min(42,s.hp+12);offer=[];deal(s);report.textContent="新的一幕開始了。";render();},row,{cls:"card upgrade"}));
   return;
  }
  const row=panel("deck");
  s.hand.forEach((id,i)=>{
   const c=cards[id];
   const b=button("",()=>{if(cardPlay(s,i)){report.textContent="打出「"+c[0]+"」。";render();}},row,{cls:"card",key:"card-"+i,disabled:s.energy<c[1]});
   b.innerHTML="<strong>"+c[0]+"　"+c[1]+"</strong><span>"+c[2]+"</span>";
  });
  button("結束回合",()=>{enemyTurn(s);report.textContent="幻影已行動。新的手牌到了。";render();},panel("toolbar"),{key:"end"});
 });}
 render();
}

function meteor(){
 const W=640,H=400,p={x:320,y:200}, r=random(seed);
 const targetScore=daily?15:12,duration=daily?50:42;
 let time=0,score=0,combo=0,hp=3,dash=0,lock=0,inv=0,dest=null,frame=0,prev=0,acc=0,stopped=false,started=false,paused=false,rocks=[],stars=[],nextRock=.3,nextStar=.1,ui="";
 const held=new Set();
 const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;canvas.className="arena";
 canvas.setAttribute("aria-label","流星場地，拖曳引導，方向鍵也可控制");play.append(canvas);
 const ctx=canvas.getContext("2d");if(!ctx){report.textContent="這個瀏覽器無法顯示採集場地。";return;}
 const dust=Array.from({length:90},()=>[r()*W,r()*H,r()*1.3,.2+r()*.6]);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const speed=(x,y)=>{
  const mag=Math.hypot(x,y);return mag>0?[x/mag,y/mag]:[0,0];
 };
 function activate(){if(!started&&!stopped){started=true;paused=false;pause.textContent="暫停";report.textContent="";}}
 function dashNow(){if(stopped||paused)return;activate();if(lock<=0){dash=.29;lock=3.5;}}
 function setPause(value){
  if(stopped||!started)return;
  paused=value;held.clear();dest=null;pause.textContent=value?"繼續":"暫停";report.textContent=value?"已暫停，點「繼續」回到星空。":"";
 }
 function end(won){
  stopped=true;held.clear();dest=null;pause.disabled=true;
  showResult(won,won?"你把 "+score+" 顆星種帶回了月光。":"披風沒能撐到黎明。共帶回 "+score+" 顆星種；可以重新挑戰。");
  update();
 }
 function update(){
  const values=["倒數 "+Math.max(0,Math.ceil(duration-time))+" 秒","星種 "+score+"／"+targetScore,"披風 "+hp,"連擊 "+combo,"衝刺 "+(lock>0?Math.ceil(lock)+" 秒":"可用")];
  const out=values.join("|");if(out!==ui){ui=out;label(...values);}
 }
 function simulate(dt){
  time+=dt;dash=Math.max(0,dash-dt);lock=Math.max(0,lock-dt);inv=Math.max(0,inv-dt);
  let mx=0,my=0;for(const dir of held){mx+=dirs[dir][0];my+=dirs[dir][1];}
  if(!mx&&!my&&dest&&distance(p,dest)>6){mx=dest.x-p.x;my=dest.y-p.y;}
  const [dx,dy]=speed(mx,my);
  const v=dash>0?435:217;
  p.x=clamp(p.x+dx*v*dt,11,W-11);p.y=clamp(p.y+dy*v*dt,11,H-11);
  if(time>=nextStar){
   nextStar=time+(daily?1.45:1.55);
   if(stars.length<7){
    const star={x:28+r()*(W-56),y:28+r()*(H-56),age:0};
    if(distance(star,p)<58){star.x=star.x<W/2?W-70:70;}stars.push(star);
   }
  }
  if(time>=nextRock){
   nextRock=time+Math.max(daily?.28:.37,1.08-time*.016);
   const edge=Math.floor(r()*4),u=r();
   const [x,y]=[[u*W,-30],[W+30,u*H],[u*W,H+30],[-30,u*H]][edge];
   const [sx,sy]=speed(p.x+(r()-.5)*135-x,p.y+(r()-.5)*135-y);
   const v=77+time*2.45+r()*48;
   rocks.push({x,y,vx:sx*v,vy:sy*v,size:7+r()*10,age:0});
  }
  for(const rock of rocks){rock.age+=dt;rock.x+=rock.vx*dt;rock.y+=rock.vy*dt;}
  rocks=rocks.filter(q=>q.age<11&&q.x>-65&&q.y>-65&&q.x<W+65&&q.y<H+65);
  for(const star of stars)star.age+=dt;
  stars=stars.filter(star=>{
   if(distance(star,p)<24){score++;combo++;if(combo%4===0)lock=0;return false;}return star.age<12;
  });
  if(inv===0&&dash===0&&rocks.some(rock=>distance(rock,p)<rock.size+9)){hp--;combo=0;inv=1.1;}
  if(hp===0)end(false);else if(time>=duration)end(score>=targetScore);else update();
 }
 function diamond(x,y,a,b,fill){ctx.beginPath();ctx.moveTo(x,y-b);ctx.lineTo(x+a,y);ctx.lineTo(x,y+b);ctx.lineTo(x-a,y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
 function render(){
  const sky=ctx.createLinearGradient(0,0,W,H);sky.addColorStop(0,"#10182d");sky.addColorStop(.46,"#2d294b");sky.addColorStop(1,"#0d1227");
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  for(const [x,y,a,o] of dust){ctx.globalAlpha=o;ctx.fillStyle="#e4ddff";ctx.fillRect(x,y,a+1,a+1);}
  ctx.globalAlpha=1;
  for(const star of stars){
   const accent=star.age>9?"#c69780":"#fcedab", size=7+Math.sin(time*4+star.x)*1.4;
   ctx.shadowColor="#ffd486";ctx.shadowBlur=14;diamond(star.x,star.y,size,size*1.5,accent);
  }
  ctx.shadowBlur=0;ctx.lineWidth=2;
  for(const q of rocks){
   ctx.strokeStyle="#a9557c";ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-q.vx*.16,q.y-q.vy*.16);ctx.stroke();
   ctx.fillStyle="#ef97a5";ctx.beginPath();ctx.arc(q.x,q.y,q.size,0,Math.PI*2);ctx.fill();ctx.fillStyle="#6d426d";ctx.beginPath();ctx.arc(q.x-2,q.y+1,q.size*.58,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=inv>0&&Math.floor(inv*12)%2?.5:1;ctx.shadowBlur=dash>0?24:12;ctx.shadowColor="#8ce8f8";
  diamond(p.x,p.y,11,15,"#cbfbff");diamond(p.x,p.y+1,5,7,"#476a91");ctx.globalAlpha=1;ctx.shadowBlur=0;
 }
 function tick(now){
  if(stopped){render();return;}
  const dt=prev?Math.min(.08,(now-prev)/1000):0;prev=now;
  if(started&&!paused){acc+=dt;while(acc>=1/60&&!stopped){simulate(1/60);acc-=1/60;}}
  render();if(!stopped)frame=requestAnimationFrame(tick);
 }
 const bar=panel("toolbar");
 button("開始採集",()=>{activate();},bar,{key:"start"});
 button("衝刺",dashNow,bar,{key:"dash"});
 const pause=button("暫停",()=>setPause(!paused),bar,{key:"pause"});
 const pad=controls(()=>{});
 pad.querySelectorAll("button").forEach((b,i)=>{
  const d=[0,3,2,1][i];
  b.onpointerdown=e=>{if(paused||stopped)return;b.setPointerCapture(e.pointerId);activate();held.add(d);};
  const up=()=>held.delete(d);b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up;
  b.onclick=e=>{if(e.detail||paused||stopped)return;activate();p.x=clamp(p.x+dirs[d][0]*28,11,W-11);p.y=clamp(p.y+dirs[d][1]*28,11,H-11);};
 });
 const drag=e=>{const b=canvas.getBoundingClientRect();dest={x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};};
 canvas.onpointerdown=e=>{if(paused||stopped)return;canvas.setPointerCapture(e.pointerId);activate();drag(e);};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)&&!paused)drag(e);};
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{dest=null;};
 const down=e=>{
  if(!document.activeElement?.closest("#stage")||stopped||paused)return;
  if(e.code==="Space"&&(e.target.id==="game-name"||!e.target.closest("button, a, input")) ){e.preventDefault();dashNow();return;}
  if(Object.hasOwn(arrows,e.key)){e.preventDefault();activate();held.add(arrows[e.key]);}
 };
 const up=e=>{if(Object.hasOwn(arrows,e.key))held.delete(arrows[e.key]);};
 const background=()=>{if(document.hidden)setPause(true);};
 window.addEventListener("keydown",down);window.addEventListener("keyup",up);
 document.addEventListener("visibilitychange",background);
 dispose=()=>{cancelAnimationFrame(frame);window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);document.removeEventListener("visibilitychange",background);};
 report.textContent="按「開始採集」，倒數才會開始。";update();frame=requestAnimationFrame(tick);
}
