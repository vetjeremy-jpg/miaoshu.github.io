import {field,normalizeStory,challenge,canRevisit,readyForClosing} from "./field.mjs?v=guide7";

import {cases,newState,dial} from "./harbor-data.mjs?v=guide7";
const $=id=>document.getElementById(id), content=$("content"), dialog=$("dialog");
const key="moonlit-harbor-v2";
let db={},c,s,spotReturn=null,hints=0,opening=false;
try{const parsed=JSON.parse(localStorage.getItem(key)||"{}");if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))db=parsed;}catch{}
function save(){db[c.id]=s;try{localStorage.setItem(key,JSON.stringify(db));}catch{}}
function text(tag,str,cls){const e=document.createElement(tag);e.textContent=str;if(cls)e.className=cls;return e;}
function button(label,fn,place,cls){const b=text("button",label,cls);b.type="button";b.onclick=fn;place.append(b);return b;}
function block(place,cls="paper"){const e=text("div","",cls);place.append(e);return e;}
function loud(str){$("notifier").textContent=str;}
function openDialog(tag,title,render){
 $("dialog-tag").textContent=tag;$("dialog-title").textContent=title;const target=$("dialog-body");target.replaceChildren();render(target);
 if(!dialog.open)dialog.showModal();
}
dialog.setAttribute("aria-labelledby","dialog-title");
function writeClue(id){
 const first=!s.finds.includes(id);if(first){s.finds.push(id);save();pulse(392);}
 return first;
}
function inspectSpot(id){
 if(id==="safe"&&!s.solved){lock();return;}
 const clueId=id==="safe"?"sealed":id;
 const [title,desc]=c.clues[clueId];const fresh=writeClue(clueId);
 openDialog(fresh?"新線索已收入卷宗":"現場紀錄",title,p=>p.append(text("p",desc)));
}
function lock(){
 openDialog("機關",c.lock,root=>{
  root.append(text("p","轉動輪盤前，先找出證物上的四位時間。輸錯不會清除進度。"));
  const row=block(root,"dial-row"),input=document.createElement("input");
  input.inputMode="numeric";input.type="text";input.autocomplete="off";input.maxLength=4;input.placeholder="0000";input.setAttribute("aria-label","輸入四位時間");
  row.append(input);const msg=text("p","","notifier");msg.setAttribute("role","status");
  const attempt=()=>{
   if(!/^\d{4}$/.test(input.value.trim())){msg.textContent="請輸入四位數字。";return;}
   if(!dial(c,input.value)){msg.textContent="輪盤沒有動。這個時間不對。";pulse(152);return;}
   s.solved=true;save();pulse(440);inspectSpot("safe");
  };
  input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();attempt();}};
  button("試著開鎖",attempt,row,"primary");
  button("給我提示",()=>{msg.textContent=c.hint[Math.min(hints++,2)];},root,"bare");
  root.append(msg);
 });
}
dialog.addEventListener("close",()=>{
 if(!c||s.view!=="room"||!spotReturn)return;render();
 const source=spotReturn?.source;const b=spotReturn&&[...content.querySelectorAll("[data-"+source+"]")].find(e=>e.dataset[source]===spotReturn.id);if(b)b.focus({preventScroll:true});spotReturn=null;
});
function renderHome(){
 const grid=$("case-grid");grid.replaceChildren();
 cases.forEach((item,i)=>{
  const card=text("article","","case-file");
  const previous=db[item.id];
  const thumb=block(card,"case-photo");thumb.dataset.room=i===0?"0":"3";thumb.setAttribute("aria-hidden","true");
  const body=block(card,"file-content");
  body.append(text("p",item.index+"　／　"+item.tag,"kicker"),text("h3",item.title),text("p",item.summary));
  button(previous?.ending!=null?"回看結局":previous?.finds?.length?"繼續調查":"開始調查",()=>start(i),body,"file-action");
  grid.append(card);
 });
}
function start(i){
 c=cases[i];
 s=db[c.id]||newState();const diary=normalizeStory(s);opening=diary.choice===null&&!s.finds.length&&s.ending===null;hints=0;spotReturn=null;
 $("home").hidden=true;$("game").hidden=false;$("case-tag").textContent=c.index+" · "+c.tag;
 $("case-title").textContent=c.title;$("premise").textContent=c.intro;
 loud("");render();$("case-title").focus({preventScroll:true});window.scrollTo({top:0,left:0,behavior:"instant"});void startAmbience();
}
function back(toGames=false){
 enabled=false;audioRequest++;stopAmbience();
 c=null;s=null;
 $("game").hidden=true;$("home").hidden=false;renderHome();
 if(toGames===true){
  const target=$("more-games");target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});
 }else{$("case-link").focus({preventScroll:true});$("cases").scrollIntoView({block:"start"});}
}
$("back").onclick=()=>back(false);
$("case-link").onclick=e=>{e.preventDefault();start(0);};
function exitToGames(e){if($("game").hidden)return;e.preventDefault();back(true);}
$("games-link").onclick=exitToGames;
$("back-to-games").onclick=exitToGames;
$("reset").onclick=()=>{
 spotReturn=null;
 openDialog("確認","重開這宗案件？",p=>{
  p.append(text("p","只會清除這一案的線索、推理與結局。"));
  button("清空這一案並重開",()=>{dialog.close();s=newState();normalizeStory(s);opening=true;hints=0;save();loud("案件重新開始。");render();},p);
 });
};
$("tabs").onclick=e=>{
 const b=e.target.closest("[data-view]");if(!b||!s)return;s.view=b.dataset.view;save();loud("");render();
};
function render(){
 if(!c)return;
 content.replaceChildren();
 syncAmbience();
 $("tabs").hidden=opening;
 $("progress").hidden=opening;
 $("premise").parentElement.hidden=opening;
 if(opening){prologue();return;}
 $("cluecount").textContent=s.finds.length?String(s.finds.length):"";
 const total=new Set(c.spots.flat().map(([id])=>id==="safe"?"sealed":id)).size;
 const meter=document.createElement("progress");meter.value=s.finds.length;meter.max=total;meter.setAttribute("aria-label","已收錄線索");
 $("progress").replaceChildren(text("span","線索 "+s.finds.length+" ／ "+total),meter);
 for(const b of $("tabs").querySelectorAll("[data-view]")){b.setAttribute("aria-current",String(b.dataset.view===s.view));}
 if(s.view==="journal")journal();else if(s.view==="deduce")deduce();else room();
}
function storyCard(parent,eyebrow,title,body,cls="story-card"){
 const box=block(parent,cls);
 box.append(text("p",eyebrow,"kicker"),text("h3",title),text("p",body));
 return box;
}
function prologue(){
 const item=field[c.id];
 const frame=block(content,"prologue");
 const plate=block(frame,"scene opening-art");plate.dataset.room=c.id==="letter"?0:3;plate.setAttribute("aria-hidden","true");decorate(plate,Number(plate.dataset.room));
 const scene=storyCard(frame,item.place,c.id==="letter"?"門外有人":"燈還沒亮",item.opening);
 const row=block(scene,"decision");
 item.options.forEach(([label,response,lead],i)=>button(label,()=>{
  normalizeStory(s).choice=i;save();opening=false;s.view="room";s.room=c.id==="letter"?0:3;save();render();
  const box=storyCard(content,"你的第一步",label,response,"story-card arrival");box.append(text("p",lead,"story-lead"));content.prepend(box);
  box.tabIndex=-1;box.focus({preventScroll:true});
 },row,"file-action"));
}
function interview(i){
 const item=field[c.id].confront[i];
 openDialog("出示證物",item.title,root=>{
  root.append(text("p","你把哪一件證物放到他面前？"));
  if(!s.finds.some(id=>id!==item.need)){root.append(text("p","手上還沒有其他證物。先回現場找一件，再來追問。"));return;}
  let selected="", reply=text("p","","interview-response");reply.setAttribute("role","status");
  selectControl(root,"從卷宗挑一件",s.finds.filter(id=>id!==item.need).map(id=>[id,c.clues[id][0]]),id=>{selected=id;confirm.disabled=!id;reply.textContent="";},null,"question-proof");
  const confirm=button("出示這件證物",()=>{
    const result=challenge(c,s,i,selected);
    if(!result){reply.textContent=item.wrong;return;}
    save();pulse(440);
    openDialog("證詞有了變化",item.result[0],p=>p.append(text("p",item.ok)));
  },root,"file-action");confirm.disabled=true;root.append(reply);
 });
}
function followThrough(parent){
 const entry=field[c.id], diary=normalizeStory(s);
 entry.confront.forEach((item,i)=>{
  if(s.room!==item.room||!s.finds.includes(item.need))return;
  const box=storyCard(parent,"追問",item.title,diary.follow.includes(i)?"補充證詞已收入卷宗。":"如果證詞和物件對不上，就拿出能反駁的一件。");
  button(diary.follow.includes(i)?"重看補充證詞":"拿證物追問",()=>{spotReturn={id:"follow-"+i,source:"follow"};if(diary.follow.includes(i))openDialog("補充證詞",item.result[0],p=>p.append(text("p",item.ok)));else interview(i);},box,"file-action").dataset.follow="follow-"+i;
 });
 if(s.room===entry.revisit.room&&canRevisit(c,s)){
  const box=storyCard(parent,"再回現場",entry.revisit.title,diary.revisit?"新發現已收入卷宗。":"同一個房間，現在有了不同的看法。");
  button(diary.revisit?"重看新發現":"重新查看",()=>{
   spotReturn={id:"revisit",source:"follow"};
   diary.revisit=true;save();openDialog("新的發現",entry.revisit.result[0],p=>p.append(text("p",entry.revisit.result[1])));
  },box,"file-action").dataset.follow="revisit";
 }
}
function room(){
 if(s.finds.length<2){
  const first=c.spots[s.room].find(([id])=>id!=="safe"&&!s.finds.includes(id));
  if(first){
   const [id,label]=first;
   const desk=storyCard(content,"調查員手記",s.finds.length?"線索已收進卷宗":"先從眼前查起",
    s.finds.length?"你可以用「卷宗」重看剛才找到的線索，或繼續查眼前的物件。":"在照片上點標記，或按下面這個動作。讀完會自動記下，不用抄。","story-card first-lead");
   const open=button(label,()=>{spotReturn={id,source:"spot"};inspectSpot(id);},desk,"file-action");
   open.setAttribute("aria-label","跟著查："+label);
  }
 }
 const map=block(content,"location-list");map.setAttribute("aria-label","四個調查地點");
 c.room.forEach((name,i)=>{
  const b=button(name,()=>{s.room=i;save();loud("");render();content.querySelector('[data-room-button="'+i+'"]').focus({preventScroll:true});},map);
  b.dataset.roomButton=i;b.setAttribute("aria-current",String(s.room===i));
 });
 const board=block(content,"investigation");
 const stage=block(board,"stage");
 const head=block(stage,"scene-head");head.append(text("h3",c.room[s.room]),text("p",c.moment[s.room]));
 const scene=block(stage,"scene");scene.dataset.room=s.room;scene.setAttribute("aria-label",c.room[s.room]+"場景");decorate(scene,s.room);
 const spots=c.spots[s.room], markers=[];let scanFrame=0,latestScan=null;
 const workbench=block(stage,"pavilion-clue");stage.insertBefore(workbench,scene);
 const control=button("開啟手電筒",()=>toggle(!scene.classList.contains("field-on")),workbench);
 control.setAttribute("aria-pressed","false");
 const help=text("p","用手電筒慢慢掃過現場，也可以直接點線索。");workbench.append(help);
 function beam(x,y){
   scene.style.setProperty("--field-x",x+"%");scene.style.setProperty("--field-y",y+"%");
   for(const {b,x:mx,y:my} of markers){
     const dx=(mx-x)*1.25,dy=my-y;
     const hit=dx*dx+dy*dy<18*18,was=b.classList.contains("field-lit");
     b.classList.toggle("field-lit",hit);if(hit&&!was)found=true;
   }
   if(found&&help.textContent!=="照到線索了。可以直接點亮起的記號查閱。")help.textContent="照到線索了。可以直接點亮起的記號查閱。";
 }
 let found=false;
 function toggle(on){
   scene.classList.toggle("field-on",on);control.setAttribute("aria-pressed",String(on));control.textContent=on?"收起手電筒":"開啟手電筒";
   help.textContent=on?"用手指或滑鼠掃過畫面；鍵盤仍可直接查閱。":"用手電筒慢慢掃過現場，也可以直接點線索。";
   if(on){found=false;beam(50,50);}else{if(scanFrame)cancelAnimationFrame(scanFrame);scanFrame=0;latestScan=null;}
 }
 function scan(e){
   if(!scene.isConnected||!scene.classList.contains("field-on"))return;
   const b=scene.getBoundingClientRect();if(!b.width||!b.height)return;beam(Math.max(0,Math.min(100,(e.clientX-b.left)/b.width*100)),Math.max(0,Math.min(100,(e.clientY-b.top)/b.height*100)));
 }
 scene.addEventListener("pointerdown",scan);scene.addEventListener("pointermove",e=>{if(!scene.classList.contains("field-on"))return;latestScan={clientX:e.clientX,clientY:e.clientY};if(!scanFrame)scanFrame=requestAnimationFrame(()=>{scanFrame=0;if(latestScan)scan(latestScan);});});

 spots.forEach(([id,label,x,y],i)=>{
  const checked=s.finds.includes(id==="safe"?"sealed":id);
  const b=button(checked?"✓":String(i+1),()=>{spotReturn={id,source:"spot"};inspectSpot(id);},scene,"hotspot"+(checked?" done":""));
  b.style.left=x+"%";b.style.top=y+"%";markers.push({b,x,y});b.dataset.spot=id;b.setAttribute("aria-label",label+(checked?"（已調查）":""));
 });
 const list=block(board,"scene-key");
 list.append(text("h4","現場筆錄"),text("p","點選畫面上的標記，或從這裡查看。","scene-tip"));
 spots.forEach(([id,label],i)=>{
  const seen=s.finds.includes(id==="safe"?"sealed":id);
  const b=button("",()=>{spotReturn={id,source:"evidence"};inspectSpot(id);},list,"evidence-row");
  b.dataset.evidence=id;
  b.append(text("span",String(i+1).padStart(2,"0"),"evidence-num"),text("span",label,"evidence-label"),text("span",seen?"已收錄":id==="safe"?"上鎖":"待查看","evidence-status"+(seen?" recorded":"")));
 });
 followThrough(content);
}
function journal(){
 const diary=normalizeStory(s), entry=field[c.id];
 if(diary.choice!==null)storyCard(content,"現場速記","你到的那一刻",entry.options[diary.choice][1]);
 if(diary.follow.length||diary.revisit){
  const arr=block(content,"notes story-notes");
  diary.follow.forEach(i=>{const [title,body]=entry.confront[i].result;storyCard(arr,"補充證詞",title,body);});
  if(diary.revisit){const [title,body]=entry.revisit.result;storyCard(arr,"再訪發現",title,body);}
 }
 const n=block(content,"paper");n.append(text("h3","調查卷宗"),text("p",s.finds.length?"只收錄你親自看過的線索。需要核對時可以隨時回來。":"卷宗還空著。先到現場點亮標記，尋找證詞或物件。"));
 if(s.finds.length){
  const arr=block(content,"notes");
  for(const id of s.finds){const p=block(arr);p.append(text("h3",c.clues[id][0]),text("p",c.clues[id][1]));}
 }
}
function selectControl(parent,label,options,choose,current,id){
 const l=text("label",label);l.htmlFor=id;parent.append(l);
 const el=document.createElement("select");el.id=id;l.append(el);
 const prompt=text("option","請選擇");prompt.value="";el.append(prompt);
 for(const [v,display] of options){const o=text("option",display);o.value=v;el.append(o);}
 el.value=current??"";el.onchange=()=>choose(el.value);return el;
}
function deduce(){
 const head=block(content);
 head.append(text("h3","最後一份筆錄"));
 if(s.ending!==null){ending(head);return;}
 if(!readyForClosing(c,s)||!s.solved){
  const diary=normalizeStory(s);
  const step=diary.follow.length<2?"先去舊碼頭、放映室重聽證詞，再拿一件證物追問。":!diary.revisit?"回燈塔機房，找沈梨說的那個地方。":"筆錄還缺鐵櫃裡那份證物。先去燈塔機房。";
  head.append(text("p",field[c.id].focus,"open-question"),text("p",step));
  button("回現場再查",()=>{s.view="room";if(diary.follow.length===2)s.room=2;save();render();content.querySelector("[data-room-button][aria-current=true]")?.focus();},head,"file-action");
  return;
 }
 chooseEnding(head);
}
function chooseEnding(head){
 head.append(text("p",c.why),text("p","案子說得通了。接下來，要怎麼處理？"));
 const row=block(head,"ending-buttons");
 c.choices.forEach(([label],i)=>button(label,()=>{s.ending=i;save();pulse(524);loud("結局已存入卷宗。");render();content.querySelector("h3")?.setAttribute("tabindex","-1");content.querySelector("h3")?.focus();},row));
}
function ending(head){
 const [label,prose]=c.choices[s.ending];head.append(text("p",c.why),text("h3",label),text("p",prose));
 const i=cases.indexOf(c);button(i===0?"調查第二宗案件":"回案件清單",()=>i===0?start(1):back(),head,"primary");
}
function paintPierRain(rain){
 const canvas=document.createElement("canvas");canvas.className="pier-rain-canvas";rain.append(canvas);
 let pen;try{pen=canvas.getContext("2d");}catch{}
 if(!pen){canvas.remove();return false;}
 const density=216, drops=Array.from({length:density},(_,i)=>({band:i%3}));
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let width=0,height=0,scale=1,last=0,frame=0;
 const random=(low,high)=>low+Math.random()*(high-low);
 function respawn(d,initial){
  // Nearby streaks fall faster, but stay fine; far rain fills the space in between.
  const depth=d.band+random(0,.85);
  d.x=initial?((drops.indexOf(d)+Math.random())/density)*width:Math.random()*width;
  d.length=random(13,27)+depth*random(5,10);
  d.speed=random(.43,.66)+depth*random(.12,.23);
  d.drift=random(-.006,.007);
  d.alpha=random(.10,.26)+depth*.06;
  d.phase=random(0,7);
  d.y=initial?random(0,height):-random(0,height*.22)-d.length;
 }
 function step(now){
  if(!canvas.isConnected)return;
  if(!width||frame++%25===0){
   const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
   if(w!==width||h!==height||dpr!==scale){
    width=w;height=h;scale=dpr;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    pen.setTransform(dpr,0,0,dpr,0,0);
    for(const drop of drops)respawn(drop,true);
   }
  }
  const elapsed=Math.min((now-(last||now))/1000,.04);last=now;
  const calm=reduced.matches&&!document.documentElement.classList.contains("hall-full-motion");
  pen.clearRect(0,0,width,height);pen.strokeStyle="#bbd1e1";
  for(const d of drops){
   if(calm&&d.band===2)continue;
   const dy=elapsed*height*d.speed*(calm?.56:1);
   d.y+=dy;d.x+=dy*d.drift;
   if(d.y-d.length>height){respawn(d,false);continue;}
   const lean=d.length*d.drift, a=d.alpha*(.86+.14*Math.sin(now*.0017+d.phase));
   // A dim trailing stroke and a clearer fine tip blend with the drawn rain.
   pen.lineWidth=.54+d.band*.16;
   pen.globalAlpha=a*.43;pen.beginPath();pen.moveTo(d.x-lean,d.y-d.length);pen.lineTo(d.x-lean*.38,d.y-d.length*.38);pen.stroke();
   pen.globalAlpha=a;pen.beginPath();pen.moveTo(d.x-lean*.38,d.y-d.length*.38);pen.lineTo(d.x,d.y);pen.stroke();
  }
  pen.globalAlpha=1;requestAnimationFrame(step);
 }
 requestAnimationFrame(step);
 return true;
}
function decorate(scene,room){
 const fx=block(scene,"scene-ambience");fx.setAttribute("aria-hidden","true");
 if(room!==3){
  const rain=block(fx,"harbor-rain"),left=[36,0,62][room],right=[69,100,95][room];
  if(room!==1||!paintPierRain(rain))for(let i=0;i<[24,132,30][room];i++){
   const drop=block(rain,"harbor-drop");
   const rnd=n=>((Math.imul(i+17,n)^Math.imul(i+61,15485863))>>>0)%1009/1009;
   const weather=room===1?{x:(i+rnd(7152251)) / 132 * 100+"%",w:(.55+rnd(685181)*.65)+"px",h:(20+rnd(1987271)*34)+"px",speed:(1.32+rnd(3305813)*1.12)+"s",delay:-rnd(7830113)*8.7+"s",alpha:.21+rnd(1611011)*.43}:{x:(left+(right-left)*rnd(7152251))+"%",w:(1+rnd(685181)*.65)+"px",h:(7+rnd(1987271)*10)+"px",speed:(1.45+rnd(3305813)*1.15)+"s",delay:-rnd(7830113)*7.3+"s",alpha:.35+rnd(1611011)*.34};
   for(const [key,value] of Object.entries(weather))drop.style.setProperty("--"+key,value);
  }
 }
 if(room===1){block(fx,"harbor-lamp boat");block(fx,"harbor-lamp pier");}
 if(room===3){for(const part of ["upper","lower"]){const reel=block(fx,"harbor-reel "+part);block(reel,"harbor-reel-face");}}
}
const pauseManaged=()=>{document.documentElement.classList.toggle("harbor-inactive",document.hidden);syncAmbience();};
document.addEventListener("visibilitychange",pauseManaged);
window.addEventListener("pagehide",()=>{stopAmbience();document.documentElement.classList.add("harbor-inactive");});
window.addEventListener("pageshow",pauseManaged);
let audio=null,ambience=null,enabled=false,rainBuffer=null;const machineBuffers=new Map();
function pulse(hz){
 if(!enabled||!audio||audio.state!=="running")return;
 const t=audio.currentTime,g=audio.createGain(),o=audio.createOscillator();o.type="sine";o.frequency.value=hz;g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.24);
}
let audioRequest=0;
async function startAmbience(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio||!c)return;
 const request=++audioRequest;enabled=true;
 try{
  if(!audio){
   audio=new Audio();
   audio.addEventListener?.("statechange",syncAmbience);
  }
  if(audio.state!=="running")await audio.resume();
  if(request===audioRequest&&c)syncAmbience();
 }
 catch{if(request===audioRequest)enabled=false;}
}
document.addEventListener("click",()=>{if(c&&!document.hidden&&(!enabled||audio?.state!=="running"))void startAmbience();},{capture:true});
function stopAmbience(){
 if(!ambience)return;
 const layers=ambience.layers;ambience=null;
 for(const [src,...nodes] of layers){try{src.stop();}catch{}src.disconnect();for(const n of nodes)n.disconnect();}
}
function syncAmbience(){
 const room=opening?(c?.id==="letter"?0:3):s?.view==="room"?s.room:-1;
 if(!enabled||!audio||audio.state!=="running"||document.hidden||!c||(room<0||room>3)){stopAmbience();return;}
 if(ambience?.room===room)return;stopAmbience();
 if(room!==3&&!rainBuffer){
  const size=audio.sampleRate*2;rainBuffer=audio.createBuffer(1,size,audio.sampleRate);const f=rainBuffer.getChannelData(0);
  let smooth=0;
  for(let i=0;i<f.length;i++){const w=Math.random()*2-1;smooth=smooth*.78+w*.22;f[i]=smooth*.58+w*.42;}
 }
 if(room>=2&&!machineBuffers.has(room)){
  const rate=audio.sampleRate,size=rate*2,m=audio.createBuffer(1,size,rate),f=m.getChannelData(0);
  let smooth=0;
  for(let i=0;i<size;i++){
   const t=i/rate,w=Math.random()*2-1;smooth=.82*smooth+.18*w;
   if(room===2){
    const motor=Math.sin(2*Math.PI*55*t)*.25+Math.sin(2*Math.PI*110*t)*.19+Math.sin(2*Math.PI*220*t)*.14+Math.sin(2*Math.PI*330*t)*.075+Math.sin(2*Math.PI*660*t)*.032;
    const relay=Math.pow(Math.max(0,Math.sin(Math.PI*t*6)),12);
    f[i]=motor*(.78+.18*Math.cos(Math.PI*2*t))+smooth*(.07+.18*relay);
   }else{
    const gate=Math.pow(Math.max(0,Math.sin(Math.PI*2*18*t)),9);
    const motor=Math.sin(2*Math.PI*83*t)*.12+Math.sin(2*Math.PI*166*t)*.07+Math.sin(2*Math.PI*332*t)*.055;
    f[i]=motor+gate*(smooth*.62+w*.12+Math.sin(2*Math.PI*530*t)*.21);
   }
  }
  machineBuffers.set(room,m);
 }
 const mixes=[
  [[rainBuffer,185,1820,.117]],
  [[rainBuffer,225,1980,.10]],
  [[machineBuffers.get(2),42,1320,.14],[rainBuffer,175,1450,.068]],
  [[machineBuffers.get(3),57,2120,.137]]
 ][room];
 const layers=mixes.map(([buffer,hp,lp,gain])=>{
  const src=audio.createBufferSource(),high=audio.createBiquadFilter(),lo=audio.createBiquadFilter(),vol=audio.createGain();
  high.type="highpass";high.frequency.value=hp;lo.type="lowpass";lo.frequency.value=lp;vol.gain.value=gain;
  src.buffer=buffer;src.loop=true;src.connect(high);high.connect(lo);lo.connect(vol);vol.connect(audio.destination);src.start();return [src,high,lo,vol];
 });ambience={room,layers};
}
renderHome();

