(()=>{'use strict';const root=document.documentElement,ownerDefault=root.dataset.travelMotionDefault==='on',key=ownerDefault?'miaoshu.travel.motion.owner.v2':'miaoshu.travel.motion.preference.v1',btn=document.getElementById('travelMotionToggle');if(!btn)return;
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let selected=null;try{const saved=localStorage.getItem(key);if(saved==='on'||saved==='off')selected=saved}catch{}
 function update(){const enabled=selected?selected==='on':ownerDefault||!preference.matches;if(selected||ownerDefault)root.dataset.travelMotion=enabled?'on':'off';else delete root.dataset.travelMotion;
 btn.textContent=enabled?'暫停動態效果':'開啟動態效果';btn.setAttribute('aria-pressed',String(enabled));btn.hidden=false}
 btn.addEventListener('click',()=>{selected=btn.getAttribute('aria-pressed')==='true'?'off':'on';try{localStorage.setItem(key,selected)}catch{}update()});
 if(preference.addEventListener)preference.addEventListener('change',update);else if(preference.addListener)preference.addListener(update);
 update();
})();
