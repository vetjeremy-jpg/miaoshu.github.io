(function(root,factory){const W=factory();if(typeof module==='object'&&module.exports)module.exports=W;else root.Adventure=W})(typeof globalThis!=='undefined'?globalThis:this,function(){
const levels=[
 {name:'九份山城',subtitle:'紅燈籠・追羽毛',image:'jiufen.webp',goal:10,length:3420,friend:'orange',friendName:'橘寶',quest:'追羽毛',toy:{type:'feather',x:870,targets:[870,1890,2810]},obs:[{x:360,w:62,h:35,type:'crate'},{x:650,w:94,h:0,type:'puddle'},{x:1070,w:65,h:46,type:'crate'},{x:1350,w:96,h:0,type:'puddle'},{x:1620,w:78,h:44,type:'crate'},{x:2060,w:105,h:0,type:'puddle'},{x:2430,w:79,h:48,type:'crate'},{x:2980,w:92,h:0,type:'puddle'}],coins:[170,300,510,770,960,1250,1530,1820,2140,2320,2650,2900,3250]},
 {name:'阿里山森林',subtitle:'森林鐵道・毛線球機關',image:'alishan.webp',goal:10,length:3820,friend:'calico',friendName:'花花',quest:'毛線球機關',toy:{type:'yarn',x:1300,plate:1790},obs:[{x:300,w:75,h:48,type:'log'},{x:560,w:88,h:0,type:'puddle'},{x:1170,w:70,h:45,type:'log'},{x:1860,w:110,h:0,type:'puddle'},{x:1900,w:72,h:43,type:'log'},{x:2310,w:100,h:0,type:'puddle'},{x:2690,w:76,h:45,type:'log'},{x:3090,w:100,h:0,type:'puddle'},{x:3430,w:70,h:44,type:'log'}],coins:[170,290,480,740,1030,1325,1550,1820,2030,2220,2550,2910,3250,3650]},
 {name:'花蓮海岸',subtitle:'海風・追蝴蝶',image:'hualien.webp',goal:11,length:4160,friend:'gray',friendName:'小雪丸',quest:'捕捉蝴蝶',toy:{type:'butterfly',x:780,targets:[780,1580,2480,3450]},obs:[{x:380,w:105,h:0,type:'puddle'},{x:600,w:63,h:45,type:'rock'},{x:1110,w:110,h:0,type:'puddle'},{x:1360,w:67,h:42,type:'rock'},{x:1640,w:110,h:0,type:'puddle'},{x:1980,w:72,h:46,type:'rock'},{x:2320,w:100,h:0,type:'puddle'},{x:2740,w:75,h:38,type:'rock'},{x:3150,w:105,h:0,type:'puddle'},{x:3710,w:75,h:42,type:'rock'}],coins:[170,300,560,735,980,1250,1510,1810,2210,2430,2680,2960,3370,3660,3960]}
];
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const challenges=[{kind:'lantern',xs:[580,1450,2550],name:'燈籠尋寶',alt:0},{kind:'train',xs:[740,2210,3180],name:'森林小火車',alt:1},{kind:'shell',xs:[960,2270,3310],name:'海岸踏浪',alt:2}];
function challengePos(s,i){const c=challenges[s.level],base=c.xs[i],t=s.time+i*.73;if(c.kind==='train')return {x:base+Math.sin(t*1.8)*85,y:0};return {x:base+Math.sin(t*(c.kind==='shell'?2.8:1.9))*45,y:58+(Math.sin(t*2.7)+1)*22}}
const trials=[
 [{x:450,name:'紅燈籠暗號',kind:'lantern',period:3.7},{x:1710,name:'茶館秘藏',kind:'lantern',period:4.2},{x:3070,name:'山城寶箱',kind:'lantern',period:3.4}],
 [{x:920,name:'森林號誌',kind:'train',period:4.2},{x:2040,name:'轉轍器',kind:'train',period:3.8},{x:3550,name:'月台通行證',kind:'train',period:4.6}],
 [{x:1000,name:'潮間帶尋寶',kind:'shell',period:4.8},{x:2100,name:'退潮拾貝',kind:'shell',period:4.4},{x:3880,name:'海岸寶盒',kind:'shell',period:5.0}]
];
const surprises=[
 [{x:1190,kind:'crate',name:'老街木箱滑下來！',duration:1.35},{x:2380,kind:'lantern',name:'風把燈籠吹落了！',duration:1.45},{x:2940,kind:'squirrel',name:'調皮松鼠帶著金松果！',duration:5.4}],
 [{x:1060,kind:'log',name:'小心落枝！',duration:1.4},{x:2470,kind:'bear',name:'台灣黑熊來啦！跳開後拍爪！',duration:6.7},{x:3330,kind:'log',name:'木頭沿山坡滾下！',duration:1.5}],
 [{x:1190,kind:'crab',name:'螃蟹衝過來了！',duration:4.5},{x:2550,kind:'gull',name:'海鳥俯衝！停一下或跑開！',duration:4.3},{x:3590,kind:'surge',name:'浪花快湧上步道了！',duration:1.6}]
];
function surpriseState(s,i){const d=surprises[s.level][i],q=s.surprises[i],warm=.92,active=q.age>=warm&&q.age<warm+d.duration,u=clamp((q.age-warm)/d.duration,0,1),dir=q.dir||1;let x=d.x,y=0,w=38,h=44;
 if(d.kind==='bear'){const step=u<.36?u*2.05:u<.72?.738:.738+(u-.72)*.94;x=d.x+dir*(-130+step*365);w=56;h=90}
 else if(d.kind==='squirrel'){x=d.x+dir*(-70+220*u);y=20*Math.abs(Math.sin(u*4*Math.PI));w=42;h=52}
 else if(d.kind==='crab'){x=d.x+dir*(85-u*170);w=30;h=25}
 else if(d.kind==='gull'){x=d.x+dir*(105-210*u);y=144-110*Math.sin(Math.PI*u);w=30;h=23}
 else if(d.kind==='surge'){w=65;h=23}
 else if(d.kind==='lantern'){y=130*(1-u);w=27;h=37}
 else{x=d.x+dir*(80-160*u);w=34;h=d.kind==='log'?34:42}
 return {...d,...q,warm,active,u,x,y,w,h,opening:d.kind==='bear'&&active&&(u>=.36&&u<.72)}}
function surpriseTick(s,dt,ev){surprises[s.level].forEach((d,i)=>{const q=s.surprises[i];if(q.done)return;if(q.age<0){if(Math.abs(s.x-d.x)<158){q.age=0;q.dir=s.x<d.x?1:-1;ev.push('surpriseWarn:'+i)}return}q.age+=dt;const p=surpriseState(s,i);
 if(d.kind==='squirrel'){if(p.active&&!q.hit&&Math.abs(s.x-p.x)<52&&s.y>12){q.hit=true;s.score+=35;s.joy=.8;ev.push('squirrelCatch')}if(q.age>p.warm+d.duration+.28)q.done=true;return}
 if(p.active&&!p.opening&&!q.countered&&!q.hit&&Math.abs(s.x-p.x)<p.w&&Math.abs(s.y+18-p.y-p.h*.35)<p.h*.66&&s.inv===0){q.hit=true;s.inv=1.25;s.hurt=.55;s.vx*=.35;s.score=Math.max(0,s.score-(d.kind==='bear'?22:12));if(d.kind==='bear'){s.x=clamp(s.x-q.dir*85,45,levels[s.level].length-44);s.vx=0}ev.push('surpriseHit:'+i)}
 if(q.age>p.warm+d.duration+.28){q.done=true;if(!q.hit&&!q.countered){s.score+=15;ev.push('surpriseDodge:'+i)}}})}
function trialState(s,i){const q=trials[s.level][i],phase=((s.time+i*.81)%q.period)/q.period;return{...q,phase,ready:phase>.38&&phase<.72,armed:s.trialArmed===i,done:s.trialDone.includes(i)}}
function trialAct(s){let i=trials[s.level].findIndex((q,i)=>!s.trialDone.includes(i)&&Math.abs(s.x-q.x)<52);if(i<0)return null;let q=trialState(s,i);if(!q.armed){s.trialArmed=i;return 'trialArm'}if(!q.ready)return 'trialWait';s.trialDone.push(i);s.trialArmed=-1;s.score+=45+(s.trialDone.length===3?60:0);s.joy=.8;return 'trialWin'}
function ready(s){const l=levels[s.level];return s.collected.length>=l.goal&&taskDone(s)&&s.dogHits===3&&s.trialDone.length>=2}
function create(i){const l=levels[i];return{dogX:Math.round(l.length*(.44+Math.random()*.15)),dogTrigger:.34+Math.random()*.15,dogHits:0,dogActive:false,dogCooldown:0,dogStun:0,dogBark:0,dogY:0,dogVY:0,dogHopDelay:1.1,dogMoving:false,dogDir:-1,dogPhase:0,dogPhaseAge:0,surprises:surprises[i].map(()=>({age:-1,dir:1,done:false,hit:false})),trialDone:[],trialArmed:-1,challengeDone:[],challengeFlash:0,combo:0,comboTime:0,level:i,x:86,y:0,vx:0,vy:0,dir:1,time:0,collected:[],score:0,task:0,toyX:l.toy.x,toyHit:0,roll:0,reach:0,joy:0,hurt:0,notice:'',win:false,checkpoint:86,inv:0}}
function jump(s){if(s.y<=0.1&&Math.abs(s.vy)<.1&&!s.win){s.vy=590;s.y=.1;return true}return false}
function act(s){const l=levels[s.level];if(s.win)return 'done';s.reach=.45;for(let i=0;i<surprises[s.level].length;i++){const q=surpriseState(s,i);if(q.kind==='bear'&&q.active&&!q.countered&&Math.abs(s.x-q.x)<95){if(q.opening||s.y>28){s.surprises[i].countered=true;s.surprises[i].hit=true;s.score+=60;s.joy=.95;return 'bearCounter'}return 'bearWait'}if(q.kind==='squirrel'&&q.active&&!q.hit&&Math.abs(s.x-q.x)<75){s.surprises[i].hit=true;s.score+=35;s.joy=.8;return 'squirrelCatch'}}if(s.dogActive&&s.dogHits<3&&Math.abs(s.x-s.dogX)<112&&s.dogCooldown<=0){s.dogHits++;s.dogCooldown=.55;s.dogStun=.9;s.dogPhase=1;s.dogPhaseAge=0;s.dogX+=s.dogX>=s.x?95:-95;s.score+=s.dogHits===3?35:10;s.joy=.65;return s.dogHits===3?'dogWin':'dogTap'}
 if(l.toy.type==='feather'){if(s.task<l.toy.targets.length&&Math.abs(s.x-s.toyX)<94){s.task++;s.score+=30;s.joy=.8;s.toyX=l.toy.targets[s.task]??l.length;return s.task===l.toy.targets.length?'featherDone':'feather'}}
 if(l.toy.type==='yarn'){if(!s.task&&Math.abs(s.x-s.toyX)<94){s.toyX=Math.min(l.toy.plate,s.toyX+120);s.roll=.7;s.toyHit++;if(s.toyX>=l.toy.plate){s.task=1;s.score+=50;s.joy=.8;return 'plate'}return 'roll'}}
 if(l.toy.type==='butterfly'&&s.task<l.toy.targets.length&&Math.abs(s.x-s.toyX)<94){s.task++;s.score+=25;s.joy=.5;s.toyX=l.toy.targets[s.task]??l.length;return s.task===l.toy.targets.length?'butterflyDone':'butterfly'}
 const special=trialAct(s);if(special)return special;return'pet'}
function taskDone(s){return s.task>=(levels[s.level].toy.targets?.length??1)}
function tick(s,dt,input){dt=clamp(dt,0,.04);if(s.win)return [];const l=levels[s.level];let ev=[];s.time+=dt;s.challengeFlash=Math.max(0,s.challengeFlash-dt);s.comboTime=Math.max(0,s.comboTime-dt);if(!s.comboTime)s.combo=0;s.dogCooldown=Math.max(0,s.dogCooldown-dt);s.dogStun=Math.max(0,s.dogStun-dt);s.dogBark=Math.max(0,s.dogBark-dt);if(!s.dogActive&&s.x>l.length*s.dogTrigger&&s.dogHits<3){s.dogActive=true;s.dogPhase=0;s.dogPhaseAge=0;ev.push('dogStart')}if(s.dogActive&&s.dogHits<3){s.dogPhaseAge+=dt;if(s.dogPhase===0&&s.dogPhaseAge>2.1){s.dogPhase=1;s.dogPhaseAge=0}else if(s.dogPhase===1&&s.dogPhaseAge>2){s.dogPhase=0;s.dogPhaseAge=0}if(s.dogPhase===1)s.dogMoving=false}if(s.dogActive&&s.dogHits<3&&s.dogStun===0&&s.dogPhase===0){const diff=s.x-s.dogX;s.dogMoving=Math.abs(diff)>25;if(s.dogMoving){s.dogDir=Math.sign(diff);s.dogX+=s.dogDir*Math.min(Math.abs(diff),dt*(Math.abs(diff)>230?192:115+s.dogHits*18))}s.dogHopDelay-=dt;if(s.dogY<=0&&s.dogHopDelay<=0&&s.dogMoving){s.dogVY=320;s.dogY=.1;s.dogHopDelay=1.3+Math.random()*1.3+(s.dogHits*.17)}if(Math.abs(diff)<54&&s.y<30&&s.dogY<25&&s.inv===0){s.inv=1.6;s.dogBark=.5;s.hurt=.5;s.dogPhase=1;s.dogPhaseAge=0;s.score=Math.max(0,s.score-8);ev.push('dogBark')}}if(s.dogStun>0)s.dogMoving=false;if(s.dogY>0||s.dogVY>0){s.dogVY-=950*dt;s.dogY+=s.dogVY*dt;if(s.dogY<0){s.dogY=0;s.dogVY=0}}s.inv=Math.max(0,s.inv-dt);for(const k of ['roll','reach','joy','hurt'])s[k]=Math.max(0,s[k]-dt);const d=clamp(input||(s.y>0&&s.vy!==0?s.dir*.85:0),-1,1),target=d*175;s.vx+=(target-s.vx)*Math.min(1,dt*12);if(Math.abs(d)>.08)s.dir=d>0?1:-1;let nx=clamp(s.x+s.vx*dt,45,l.length-44);
 if(l.toy.type==='yarn'&&!s.task&&nx>l.toy.plate+45){nx=l.toy.plate+45;s.vx=0}
 for(const o of l.obs){if(o.h>0&&s.y<o.h-4){if(s.x<=o.x-20&&nx>o.x-20){nx=o.x-20;s.vx=0}else if(s.x>=o.x+o.w+19&&nx<o.x+o.w+19){nx=o.x+o.w+19;s.vx=0}}}
 s.x=nx;
 // Rolling the yarn ball by walking into it is a discoverable alternate to pressing the paw.
 if(l.toy.type==='yarn'&&!s.task&&d>0&&s.x>=s.toyX-50&&s.x<=s.toyX+35){s.toyX=Math.min(l.toy.plate,s.toyX+Math.max(0,s.vx)*dt);if(s.toyX>=l.toy.plate-1){s.toyX=l.toy.plate;s.task=1;s.score+=50;s.joy=.8;ev.push('plate')}}
 // A leap through the visible target also counts; the paw action remains available.
 if(l.toy.targets&&s.task<l.toy.targets.length&&Math.abs(s.x-s.toyX)<50&&s.y>25){const q=act(s);if(['feather','featherDone','butterfly','butterflyDone'].includes(q))ev.push('toyCatch')}
 s.vy-=1160*dt;s.y+=s.vy*dt;if(s.y<0){s.y=0;s.vy=0}
 for(const o of l.obs){if(o.h===0&&s.x>o.x+10&&s.x<o.x+o.w-8&&s.y<22&&s.inv===0){s.inv=1.1;s.hurt=.55;s.score=Math.max(0,s.score-5);s.vx*=.23;ev.push('splash')}}
 surpriseTick(s,dt,ev);const ch=challenges[s.level];for(let i=0;i<ch.xs.length;i++){if(s.challengeDone.includes(i))continue;const p=challengePos(s,i);if(ch.kind==='train'){if(Math.abs(s.x-p.x)<55&&s.y>=40){s.challengeDone.push(i);s.score+=25;s.challengeFlash=.65;ev.push('challenge')}else if(Math.abs(s.x-p.x)<37&&s.y<30&&s.inv===0){s.inv=1.1;s.hurt=.5;s.score=Math.max(0,s.score-8);ev.push('train')}}else if(Math.abs(s.x-p.x)<40&&Math.abs((s.y+24)-p.y)<48&&s.y>15){s.challengeDone.push(i);s.score+=25+(ch.kind==='lantern'&&s.challengeDone.length===3?50:0);s.challengeFlash=.65;ev.push('challenge')}}
 for(let j=0;j<l.coins.length;j++){const x=l.coins[j];if(!s.collected.includes(j)&&Math.abs(s.x-x)<27&&(s.y<100)){s.collected.push(j);s.combo++;s.comboTime=2.5;s.score+=15+(s.combo%3===0?10:0);s.joy=.25;if(s.combo%3===0)ev.push('combo');ev.push('coin')}}
 if(s.x>l.length-110&&ready(s)){s.win=true;s.score+=100;ev.push('win')}
 return ev}
return{levels,challenges,trials,trialState,surprises,surpriseState,ready,challengePos,create,jump,act,tick,taskDone,clamp}
});
