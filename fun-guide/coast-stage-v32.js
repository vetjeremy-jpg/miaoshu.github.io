(()=>{'use strict';
const photo=document.querySelector('.cover-photo'),img=document.querySelector('#heroPhoto'),stage=document.querySelector('.coast-v32-stage');if(!photo||!img||!stage)return;
const fit=()=>{const p=photo.getBoundingClientRect(),r=img.getBoundingClientRect(),cs=getComputedStyle(img);if(!r.width||!r.height||img.hidden){stage.hidden=true;return}stage.hidden=false;
const scale=cs.objectFit==='contain'?Math.min(r.width/1672,r.height/941):Math.max(r.width/1672,r.height/941);const w=1672*scale,h=941*scale;
Object.assign(stage.style,{width:w+'px',height:h+'px',left:r.left-p.left+(r.width-w)/2+'px',top:r.top-p.top+(r.height-h)/2+'px'});};
fit();img.addEventListener('load',fit);window.addEventListener('resize',fit,{passive:true});if('ResizeObserver'in window){const ro=new ResizeObserver(fit);ro.observe(photo);ro.observe(img)}
})();