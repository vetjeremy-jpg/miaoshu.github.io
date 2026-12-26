(()=>{'use strict';
let started=false;const load=()=>{if(started)return;started=true;for(const path of ['motion-v21-lily-cutouts.js','motion-v25-sun-only.js','coast-local-v17.js','coast-tree-v27.js']){const s=document.createElement('script');s.src=path+'?v=32';s.async=false;document.body.append(s)}};
document.addEventListener('coast-v32-stable',load,{once:true});
// If the visitor never scrolls far enough to start the muted video, or uses
// reduced motion/unsupported media, do not block other initialization forever.
setTimeout(load,4200);
})();