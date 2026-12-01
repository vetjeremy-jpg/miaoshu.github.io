/* Load only the selected external player; never download videos into the site. */
(()=>{'use strict';
const screen=document.getElementById('screen'),buttons=[...document.querySelectorAll('.video-pick')];
const videos=buttons.map(button=>({id:button.dataset.video,provider:button.dataset.provider,title:button.textContent.trim()}));if(!videos.length)return;
let selected=Math.max(0,videos.findIndex(v=>v.id===new URLSearchParams(location.search).get('video'))),timer,serial=0;
const controls=document.createElement('div');controls.className='video-controls';controls.style.cssText='display:flex;flex-wrap:wrap;gap:10px;margin:16px 0';
const stop=document.createElement('button'),retry=document.createElement('button');for(const b of [stop,retry]){b.type='button';b.style.cssText='min-height:48px;padding:10px 16px;border:1px solid #c8aa70;border-radius:8px;background:#142332;color:#ead8b3;font:inherit;cursor:pointer;touch-action:manipulation'}stop.textContent='■ 停止播放';retry.textContent='重新載入影片';controls.append(stop,retry);controls.hidden=true;controls.style.display='none';
const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');screen.after(controls,status);
function update(sync=false){buttons.forEach((b,i)=>i===selected?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));if(sync){const u=new URL(location.href);u.searchParams.set('video',videos[selected].id);try{history.replaceState(null,'',u)}catch{}}}
function idle(message=''){serial++;clearTimeout(timer);screen.removeAttribute('aria-busy');const play=document.createElement('button');play.type='button';play.className='play-primary';play.id='play-video';play.textContent='▶ 播放影片';play.onclick=embed;screen.replaceChildren(play);controls.hidden=true;controls.style.display='none';status.textContent=message}
function embed(){const request=++serial;clearTimeout(timer);status.textContent='';screen.setAttribute('aria-busy','true');controls.hidden=false;controls.style.display='flex';const frame=document.createElement('iframe');const video=videos[selected];
frame.src=video.provider==='instagram'
  ? 'https://www.instagram.com/reel/'+video.id+'/embed/'
  : 'https://www.youtube-nocookie.com/embed/'+video.id+'?autoplay=1';
frame.title='短片 '+video.title;frame.allow='accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;web-share';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allowFullscreen=true;frame.onload=()=>{if(request!==serial)return;clearTimeout(timer);screen.removeAttribute('aria-busy');};frame.onerror=()=>{if(request!==serial)return;clearTimeout(timer);screen.removeAttribute('aria-busy');status.textContent='播放器暫時無法開啟，可點選「重新載入」再試一次。'};screen.replaceChildren(frame);timer=setTimeout(()=>{if(request!==serial)return;screen.removeAttribute('aria-busy');status.textContent='播放器載入較慢，可點選「重新載入」再試一次。'},8000)}
stop.onclick=()=>idle();retry.onclick=embed;document.getElementById('play-video').onclick=embed;
buttons.forEach((b,i)=>b.addEventListener('click',()=>{selected=i;update(true);embed();document.getElementById('player').scrollIntoView({behavior:'auto',block:'start'})}));
addEventListener('pagehide',()=>idle());update();
})();
