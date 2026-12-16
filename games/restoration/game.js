import {cue as playCue} from '../action-audio.mjs?v=1';
const $=id=>document.getElementById(id);
const svg=$('inspection');
const svgNS='http://www.w3.org/2000/svg';
const make=(type,attrs={})=>{const el=document.createElementNS(svgNS,type);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
const dirt=[[126,149],[534,107],[284,328],[612,302]];
const crack=[[425,191],[438,205],[450,219],[465,228],[471,245],[482,260]];
const defects=[...dirt.map((point,i)=>({point,kind:'dust',i})),...crack.map((point,i)=>({point,kind:'crack',i}))];
let lamp=false, tool='blower', cleared, dragging=null, previous=null, phase='inspection', tiles, selected=null, history, cue=null;
const say=s=>{$('notice').textContent=s};
const key=(kind,i)=>kind+i;
const left=kind=>kind==='dust'?dirt.length-[...cleared].filter(x=>x.startsWith(kind)).length:crack.length-[...cleared].filter(x=>x.startsWith(kind)).length;
const drawing=$('defects'), sparkle=$('spark');
function markSteps(){
 const active=phase==='done'?3:phase==='puzzle'||(!left('dust')&&!left('crack'))?2:tool==='blower'&&left('dust')?0:1;
 ['step-dust','step-crack','step-piece'].forEach((id,i)=>{
  const el=$(id),done=i===0?!left('dust'):i===1?!left('crack'):phase==='done';
  el.classList.toggle('done',done);
  if(i===active)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
 });
}
function spotlight(g,kind,i){
 const group=kind==='dust'?dirt:crack;
 if(i!==group.findIndex((_,j)=>!cleared.has(key(kind,j))))return;
 const n=kind==='dust'?1:2;
 const label=make('text',{x:24,y:-21,class:'cue-num'});label.textContent=String(n);
 g.append(make('circle',{r:20,class:'live-cue'}),make('circle',{cx:24,cy:-27,r:14,class:'cue-disc'}),label);
}
const handle=(g,kind,i)=>{
  g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',kind==='dust'?`灰點 ${i+1}`:`折痕補點 ${i+1}`);
  g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!apply(kind,i))return;drawing.querySelector('.target')?.focus();}});
  g.addEventListener('click',e=>{if(e.detail===0)apply(kind,i)});
};
function draw(){
  drawing.replaceChildren();
  if(!lamp)return;
  crack.slice(1).forEach(([x,y],j)=>{
    const [ax,ay]=crack[j];if(cleared.has(key('crack',j))&&cleared.has(key('crack',j+1)))return;
    drawing.append(make('line',{x1:ax,y1:ay,x2:x,y2:y,stroke:'#1f1710','stroke-width':4,'stroke-linecap':'round',class:'creaseInk','pointer-events':'none'}));
    drawing.append(make('line',{x1:ax,y1:ay-1,x2:x,y2:y-1,stroke:'#f7d6a0','stroke-width':1.5,'stroke-linecap':'round',class:'creaseInk','pointer-events':'none'}));
  });
  [['dust',dirt],['crack',crack]].forEach(([kind,pts])=>pts.forEach(([x,y],i)=>{
    if(cleared.has(key(kind,i)))return;
    const g=make('g',{class:'target fault',transform:`translate(${x} ${y})`});
    handle(g,kind,i);g.classList.toggle('inactive',kind==='dust'?tool!=='blower':tool!=='pencil');
    g.append(make('circle',{r:24,fill:'transparent',stroke:'none'}),make('circle',{r:21,fill:'none',stroke:'#fff2a0','stroke-width':3,class:'focusRing'}));
    if(kind==='dust'){
      g.append(make('path',{d:'M -5 -3 Q -1 -7 3 -4 L 6 1 3 6 -1 4 -5 5 -6 1 Z',fill:'#efddc1',stroke:'#261d11','stroke-width':1.5,class:'dustbody'}));
      g.append(make('circle',{r:15,fill:'none',stroke:'#e7bf7b','stroke-width':1.3,'stroke-dasharray':'3 3'}));
    }else g.append(make('circle',{r:5,fill:'#382820',stroke:'#e7bf7b','stroke-width':1.35}));
    if((kind==='dust'&&tool==='blower')||(kind==='crack'&&tool==='pencil'))spotlight(g,kind,i);
    drawing.append(g);
  }));
}
function flash(x,y){
 const a=make('circle',{cx:x,cy:y,r:12,fill:'none',stroke:'#d4fbdf','stroke-width':2,class:'hit'});
 a.style.transformOrigin=`${x}px ${y}px`;const star=make('path',{d:`M ${x-9} ${y} Q ${x} ${y-2} ${x} ${y-12} Q ${x+2} ${y} ${x+9} ${y} Q ${x} ${y+2} ${x} ${y+12} Q ${x-2} ${y} ${x-9} ${y}`,fill:'#fce6b0',class:'glint'});
 sparkle.append(a,star);setTimeout(()=>{a.remove();star.remove()},500);
}
function badges(){
 $('counts').textContent=`灰點 ${dirt.length-left('dust')}／${dirt.length}　折痕 ${crack.length-left('crack')}／${crack.length}`;
 markSteps();$('first-clean').hidden=!lamp||tool!=='blower'||left('dust')!==dirt.length;$('assemble').hidden=left('dust')!==0||left('crack')!==0;
 $('blower').disabled=!lamp;$('pencil').disabled=!lamp;
 $('blower').setAttribute('aria-pressed',String(tool==='blower'));$('pencil').setAttribute('aria-pressed',String(tool==='pencil'));
}
function apply(kind,i,paint=true){
 if(!lamp||phase!=='inspection'||cleared.has(key(kind,i)))return false;
 if((kind==='dust'&&tool!=='blower')||(kind==='crack'&&tool!=='pencil')){say(kind==='dust'?'這是灰點，請換吹球。':'這是摺痕，請換補痕筆。');return false}
 cleared.add(key(kind,i));playCue(kind==='dust'?'clean':'mend');const pt=kind==='dust'?dirt[i]:crack[i];flash(...pt);
 const d=left('dust'),c=left('crack');
 if(!d&&!c){$('heading').textContent='底片清好了';say('灰點和裂痕都處理好了。按「開始拼照片」，把碎片拼回去。');}
 else if(kind==='dust'&&!d){tool='pencil';$('heading').textContent='第二步：補裂痕';say('灰點都清掉了！已換成補裂痕工具。沿著亮起來的裂痕拖過去，也可一點一點按。');}
 else if(kind==='crack'&&!c){tool='blower';say('裂痕補好了。再點亮圈，清掉剩下的灰點。');}
 else say(kind==='dust'?`灰點消失了！還有 ${d} 個，接著點下一個亮圈。`:`這一段裂痕補好了。還有 ${c} 個補點。`);
 if(paint){draw();badges();}

 return true;
}
function coords(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
function hit(e){
 if(!lamp||phase!=='inspection')return;
 const p=coords(e), q=previous||p, dx=p.x-q.x,dy=p.y-q.y, d=dx*dx+dy*dy;
 const near=([x,y])=>{const t=d?Math.min(1,Math.max(0,((x-q.x)*dx+(y-q.y)*dy)/d)):0;return Math.hypot(x-q.x-t*dx,y-q.y-t*dy)};
 const list=[];for(const o of defects){if(cleared.has(key(o.kind,o.i)))continue;const dist=near(o.point);if(dist<(o.kind==='dust'?32:25))list.push({kind:o.kind,i:o.i,dist});}list.sort((a,b)=>a.dist-b.dist);
 if(tool==='blower'){if(list[0])apply(list[0].kind,list[0].i)}
 else {const scratches=list.filter(o=>o.kind==='crack'&&o.dist<22);if(scratches.length){let changed=false;for(const o of scratches)changed=apply(o.kind,o.i,false)||changed;if(changed){draw();badges();}}else if(list[0]?.kind==='dust')apply('dust',list[0].i)}
 previous=p;
}
svg.addEventListener('pointerdown',e=>{if(dragging!==null||!lamp||phase!=='inspection'||e.button!==0)return;dragging=e.pointerId;previous=null;svg.setPointerCapture(e.pointerId);hit(e)});
svg.addEventListener('pointermove',e=>{if(dragging===e.pointerId&&tool==='pencil')hit(e)});
['pointerup','pointercancel','lostpointercapture'].forEach(name=>svg.addEventListener(name,e=>{if(dragging===e.pointerId){dragging=null;previous=null}}));
$('first-clean').onclick=()=>{if(apply('dust',0))drawing.querySelector('.live-cue')?.parentElement.focus({preventScroll:true});};
$('lamp').onclick=()=>{lamp=!lamp;$('lamp').setAttribute('aria-pressed',String(lamp));$('plate').classList.toggle('drop',lamp);draw();badges();say(lamp?'燈亮了。跟著照片上的亮圈修復。':'燈關掉了。按「切換斜光」可繼續。')};
$('blower').onclick=()=>{tool='blower';draw();badges();say('點照片上的亮圈去灰。')};
$('pencil').onclick=()=>{tool='pencil';draw();badges();say('沿著亮起的裂痕拖過去，也可以逐點按。')};
const solved=()=>tiles.every((x,i)=>x===i);
function firstMismatch(){const j=tiles.findIndex((v,i)=>i!==v);return j<0?null:[j,tiles.indexOf(j)]}
function tileView(){
 markSteps();
 $('board').querySelectorAll('button').forEach((b,i)=>{
  const n=tiles[i]; b.style.setProperty('--xy',`${(n%3)*50}% ${Math.floor(n/3)*50}%`);
  b.setAttribute('aria-pressed',String(i===selected)); b.disabled=phase==='done';
  if(cue?.includes(i))b.dataset.cue=i===cue[0]?'first':'second';else delete b.dataset.cue;
 });
 $('undo').disabled=!history.length||phase==='done';$('hint').disabled=phase==='done';
 $('counts').textContent=`${tiles.filter((x,i)=>x===i).length}／9 片復位　${history.length} 次交換`;
}
function choose(i){
 if(phase!=='puzzle')return;
 if(selected===i){selected=null;say('取消選取。從一片碎片開始。')}
 else if(selected===null){selected=i;say('已選一片。再點另一片交換。')}
 else {history.push(tiles.slice());[tiles[i],tiles[selected]]=[tiles[selected],tiles[i]];selected=null;cue=null;
  if(solved()){playCue('done');phase='done';$('board').classList.add('complete');$('board').setAttribute('aria-label','修復完成的渡口照片');$('finish').hidden=false;$('heading').textContent='再次見光';say('修復完成：灰點、折痕和破損接縫都處理好了。');$('again').focus()}
  else {playCue('tile');cue=firstMismatch();say('又接好一段。可以接著點金框和虛線框，或自己找對得上的岸燈和海平線。');}
 }
 tileView();
}
$('assemble').onclick=()=>{
 if(left('dust')||left('crack')||phase!=='inspection')return;
 phase='puzzle';tiles=[1,0,2,4,7,5,6,3,8];history=[];selected=null;cue=firstMismatch();
 $('board').replaceChildren();
 for(let i=0;i<9;i++){const b=document.createElement('button');b.type='button';b.className='tile';b.setAttribute('aria-label',`第 ${Math.floor(i/3)+1} 排第 ${i%3+1} 片`);b.onclick=()=>choose(i);$('board').append(b)}
 $('heading').textContent='第三步：拼回照片';svg.setAttribute("hidden","");$('board').hidden=false;$('tools').hidden=true;$('puzzleTools').hidden=false;$('reference').hidden=false;
 $('plate').classList.remove('drop');say('先點金框，再點虛線框，兩片會交換。');tileView();$('heading').focus();
};
$('hint').onclick=()=>{cue=firstMismatch();selected=null;tileView();say('先點金框，再點虛線框。');$('board').children[cue[0]].focus()};
$('undo').onclick=()=>{if(phase!=='puzzle'||!history.length)return;tiles=history.pop();selected=null;cue=null;tileView();say('已回到上一步。')};
function reset(){
 phase='inspection';$('board').classList.remove('complete');$('board').setAttribute('aria-label','照片拼圖');lamp=true;tool='blower';cleared=new Set;dragging=null;previous=null;
 $('lamp').setAttribute('aria-pressed','true');$('plate').classList.add('drop');
 $('heading').textContent='第一步：點亮圈去灰';svg.removeAttribute("hidden");$('board').hidden=true;$('tools').hidden=false;$('puzzleTools').hidden=true;$('reference').hidden=true;$('finish').hidden=true;$('compare').setAttribute('aria-pressed','false');$('compare').textContent='看修復前';
 draw();badges();say('幫渡口救回一張老照片。先點亮圈，或按「示範」清第一個灰點。');
}
$('compare').onclick=()=>{
 if(phase!=='done')return;
 const b=$('compare'),before=b.getAttribute('aria-pressed')!=='true';
 b.setAttribute('aria-pressed',String(before));b.textContent=before?'看修復後':'看修復前';
 $('board').hidden=before;$('heading').textContent=before?'修復前：有灰點和裂痕':'修復後：老照片完整了';
 if(before){
  const old=cleared, oldLamp=lamp;lamp=true;cleared=new Set;draw();cleared=old;lamp=oldLamp;
  drawing.querySelectorAll('[tabindex]').forEach(e=>{e.removeAttribute('tabindex');e.removeAttribute('role');});
  svg.removeAttribute('hidden');
 }else svg.setAttribute('hidden','');
};
$('again').onclick=()=>{reset();$('lamp').focus()};reset();
