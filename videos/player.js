/* Load only the selected external player; never download videos into the site. */
(()=>{'use strict';
const screen=document.getElementById('screen'),buttons=[...document.querySelectorAll('.video-pick')];
const videos=buttons.map(button=>({id:button.dataset.video,title:button.textContent.trim()}));if(!videos.length)return;
const pageParams=new URLSearchParams(location.search);
const linkedVideoIndex=videos.findIndex(video=>video.id===pageParams.get('video'));
const linkedTime=Number(pageParams.get('t'));
const initialPosition=linkedVideoIndex>=0&&Number.isSafeInteger(linkedTime)&&linkedTime>0?linkedTime:0;
let selected=Math.max(0,linkedVideoIndex),timer,serial=0;
let showQuality=false, startMuted=false, resumePosition=0;
const controls=document.createElement('div');
controls.className='video-controls';
controls.hidden=true;
function controlButton(label=''){
  const button=document.createElement('button');
  button.type='button';
  button.className='video-action';
  button.textContent=label;
  return button;
}
const pause=controlButton(),audio=controlButton(),fullscreenAudio=controlButton();
pause.setAttribute('aria-label','影片播放／暫停');
audio.setAttribute('aria-label','影片聲音');
fullscreenAudio.setAttribute('aria-label','影片聲音');
const volumeDown=controlButton('音量 −10%'),volumeUp=controlButton('音量 ＋10%');
volumeDown.setAttribute('aria-label','降低音量 10%');
volumeUp.setAttribute('aria-label','增加音量 10%');
volumeDown.setAttribute('aria-keyshortcuts','ArrowDown');
volumeUp.setAttribute('aria-keyshortcuts','ArrowUp');
volumeDown.title='快捷鍵 ↓';
volumeUp.title='快捷鍵 ↑';
const volumeSlider=document.createElement('input');
volumeSlider.type='range';
volumeSlider.min='0';
volumeSlider.max='100';
volumeSlider.step='1';
volumeSlider.value='100';
volumeSlider.disabled=true;
volumeSlider.setAttribute('aria-label','播放器音量');
const volumePercent=document.createElement('output');
volumePercent.textContent='100%';
const volumeSliderLabel=document.createElement('label');
volumeSliderLabel.className='video-volume-control';
volumeSliderLabel.append('音量',volumeSlider,volumePercent);
const rewind=controlButton('倒轉 5 秒'),forward=controlButton('快轉 5 秒');
rewind.setAttribute('aria-keyshortcuts','ArrowLeft');
rewind.title='快捷鍵 ←';
forward.setAttribute('aria-keyshortcuts','ArrowRight');
forward.title='快捷鍵 →';
const previous=controlButton('上一部'),next=controlButton('下一部');
previous.setAttribute('aria-keyshortcuts','PageUp');
previous.title='快捷鍵 Page Up';
next.setAttribute('aria-keyshortcuts','PageDown');
next.title='快捷鍵 Page Down';
const fullscreen=controlButton('全螢幕播放'),quality=controlButton('開啟畫質選擇');
fullscreen.setAttribute('aria-label','全螢幕模式');
quality.setAttribute('aria-keyshortcuts','Q');
quality.title='快捷鍵 Q';
const stop=controlButton('■ 停止播放'),retry=controlButton('重新載入影片');
const exitFullscreen=controlButton('退出全螢幕');
exitFullscreen.classList.add('video-fullscreen-exit');
fullscreen.setAttribute('aria-pressed','false');
for(const button of [fullscreen,exitFullscreen]) {
  button.setAttribute('aria-keyshortcuts','F');
  button.title='快捷鍵 F';
}
for(const button of [audio,fullscreenAudio]) {
  button.setAttribute('aria-keyshortcuts','M');
  button.title='快捷鍵 M';
}
fullscreenAudio.classList.add('video-fullscreen-audio');
pause.classList.add('video-action-primary');
const videoMore=document.createElement('details');
videoMore.className='video-more-controls';
const videoMoreToggle=document.createElement('summary');
videoMoreToggle.textContent='更多播放選項';
videoMore.append(videoMoreToggle);
for(const [label,...actions] of [
  ['播放與聲音',pause,audio,fullscreen],
  ['常用音量',volumeSliderLabel],
  ['音量調整',volumeDown,volumeUp],
  ['播放進度',rewind,forward],
  ['影片切換',previous,next],
  ['觀看設定',quality],
  ['停止與重新載入',stop,retry]
]){
  const group=document.createElement('div');
  group.className='video-control-group';
  group.setAttribute('role','group');
  group.setAttribute('aria-label',label);
  group.append(...actions);
  if(label==='播放與聲音'||label==='常用音量')controls.append(group);else videoMore.append(group);
}
controls.append(videoMore);
const speed=document.createElement('select');
speed.className='video-action';
const speedLabel=document.createElement('label');
speedLabel.className='video-speed';
speedLabel.append('播放速度',speed);
controls.querySelector('[aria-label="觀看設定"]').append(speedLabel);
const playbackRateKey='miaoshu-video-playback-rate';
const playbackVolumeKey='miaoshu-video-volume';
let preferredVolume=100;
try {
  const savedVolume=localStorage.getItem(playbackVolumeKey);
  const parsedVolume=Number(savedVolume);
  if(savedVolume!==null&&Number.isFinite(parsedVolume)&&parsedVolume>=0&&parsedVolume<=100) preferredVolume=parsedVolume;
} catch {}
function updateVolumeDisplay(value){
  const volume=Math.max(0,Math.min(100,Math.round(value)));
  volumeSlider.value=String(volume);
  volumePercent.textContent=volume+'%';
  volumeSlider.setAttribute('aria-valuetext',volume+'%');
}
updateVolumeDisplay(preferredVolume);
volumeSlider.addEventListener('input',()=>{
  if(pause.disabled) return;
  const muted=player.isMuted();
  preferredVolume=Number(volumeSlider.value);
  player.setVolume(preferredVolume);
  if(muted) player.mute();
  updateVolumeDisplay(preferredVolume);
});
volumeSlider.addEventListener('change',()=>{
  try { localStorage.setItem(playbackVolumeKey,String(preferredVolume)); } catch {}
  status.textContent=player?.isMuted()?'音量已調為 '+preferredVolume+'%，目前維持靜音。':'音量已調為 '+preferredVolume+'%。';
});
let preferredRate=1;
try {
  const savedRate=Number(localStorage.getItem(playbackRateKey));
  if(Number.isFinite(savedRate)&&savedRate>0) preferredRate=savedRate;
} catch {}
function resetSpeed(){
  speed.replaceChildren(new Option('1×', '1'));
  speed.disabled=true;
}
function refreshSpeed(target){
  const rates=target.getAvailablePlaybackRates();
  if(!rates.length) return;
  const changed=rates.join(',')!==[...speed.options].map(option=>option.value).join(',');
  if(changed) speed.replaceChildren(...rates.map(rate=>new Option(rate+'×',String(rate))));
  speed.value=String(target.getPlaybackRate());
  speed.disabled=rates.length<2;
  if(changed && rates.includes(preferredRate) && target.getPlaybackRate()!==preferredRate){
    target.setPlaybackRate(preferredRate);
  }
}
speed.addEventListener('change',()=>{
  preferredRate=Number(speed.value);
  player.setPlaybackRate(preferredRate);
  try { localStorage.setItem(playbackRateKey,String(preferredRate)); } catch {}
  speed.value=String(player.getPlaybackRate());
});
resetSpeed();
const progress=document.createElement('input');
progress.type='range';
progress.min='0';
progress.max='0';
progress.disabled=true;
progress.setAttribute('aria-label','影片播放進度');
const progressTime=document.createElement('span');
progressTime.setAttribute('aria-hidden','true');
const progressRow=document.createElement('div');
progressRow.className='video-progress';
progressRow.append(progress,progressTime);
controls.prepend(progressRow);
let progressTimer;
function formatTime(seconds){
  const whole=Math.floor(seconds);
  const minutes=Math.floor(whole/60);
  return minutes+':'+String(whole%60).padStart(2,'0');
}
function showProgressTime(){
  const time=formatTime(Number(progress.value));
  const duration=formatTime(Number(progress.max));
  progressTime.textContent=time+' / '+duration;
  progress.setAttribute('aria-valuetext',time+'，全長 '+duration);
}
function resetProgress(){
  clearInterval(progressTimer);
  progress.disabled=true;
  progress.max='0';
  progress.value='0';
  showProgressTime();
}
function syncProgress(){
  if(document.hidden||screen.classList.contains('video-paused')||progress.matches(':active')) return;
  const duration=player.getDuration();
  const position=player.getCurrentTime();
  if(!Number.isFinite(duration)||duration<1||!Number.isFinite(position)) return;
  resumePosition=position;
  startMuted=player.isMuted();
  const max=String(Math.floor(duration));
  const value=String(Math.max(0,Math.min(Number(max),Math.floor(position))));
  if(!progress.disabled && progress.max===max && progress.value===value) return;
  progress.max=max;
  progress.value=value;
  progress.disabled=false;
  showProgressTime();
}
function updateProgressPolling(){
  clearInterval(progressTimer);
  if(document.hidden||pause.disabled) return;
  syncProgress();
  progressTimer=setInterval(syncProgress,500);
}
document.addEventListener('visibilitychange',updateProgressPolling);
progress.addEventListener('input',showProgressTime);
progress.addEventListener('change',()=>{
  if(!pause.disabled&&pendingPaused===null) player.seekTo(Number(progress.value),true);
});
resetProgress();
let exitButtonTimer;
screen.tabIndex=-1;
function hideExitButton(){
  clearTimeout(exitButtonTimer);
  screen.classList.remove('video-fullscreen-active');
}
function showExitButton(){
  if(screen.classList.contains('video-paused')) return;
  if(document.fullscreenElement!==screen && !screen.classList.contains('video-fullscreen-fallback')) return;
  screen.classList.add('video-fullscreen-active');
  clearTimeout(exitButtonTimer);
  exitButtonTimer=setTimeout(hideExitButton,2500);
}
screen.addEventListener('pointermove',showExitButton);
screen.addEventListener('pointerdown',showExitButton);
function syncFullscreenState(){
  const active=document.fullscreenElement===screen||screen.classList.contains('video-fullscreen-fallback');
  fullscreen.setAttribute('aria-pressed',String(active));
  fullscreen.title=(active?'已進入全螢幕':'全螢幕播放')+'（快捷鍵 F）';
}
function syncFullscreenProgress(){
  const fullscreenActive=document.fullscreenElement===screen||screen.classList.contains('video-fullscreen-fallback');
  const parent=fullscreenActive?screen:controls;
  if(progressRow.parentElement!==parent){
    if(fullscreenActive) screen.append(progressRow);
    else controls.prepend(progressRow);
  }
}
document.addEventListener('fullscreenchange',()=>{
  hideExitButton();
  syncFullscreenState();
  syncFullscreenProgress();
});
fullscreen.onclick=async()=>{
  if(document.fullscreenEnabled && screen.requestFullscreen){
    try {
      await screen.requestFullscreen();
      screen.focus({preventScroll:true});
      return;
    } catch {}
  }
  screen.classList.add('video-fullscreen-fallback');
  syncFullscreenState();
  syncFullscreenProgress();
  screen.focus({preventScroll:true});
};
exitFullscreen.onclick=async()=>{
  if(document.fullscreenElement===screen) await document.exitFullscreen();
  screen.classList.remove('video-fullscreen-fallback');
  syncFullscreenState();
  syncFullscreenProgress();
  hideExitButton();
  fullscreen.focus();
};
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && screen.classList.contains('video-fullscreen-fallback')) exitFullscreen.click();
});
const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');screen.after(controls,status);
let player, apiReady, pendingPaused=null, playbackTimer;
function loadPlayerAPI(){
  if(typeof window.YT?.Player==='function') return Promise.resolve(window.YT);
  if(!apiReady){
    apiReady=new Promise((resolve,reject)=>{
      window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
      const script=document.createElement('script');
      script.src='https://www.youtube.com/iframe_api';
      script.onerror=()=>{
        apiReady=undefined;
        script.remove();
        reject(new Error('YouTube IFrame API unavailable'));
      };
      document.head.append(script);
    });
  }
  return apiReady;
}
function isMuted(){
  return pause.disabled?startMuted:player.isMuted();
}
function currentPosition(){
  if(pause.disabled) return resumePosition;
  const position=player.getCurrentTime();
  return Number.isFinite(position)&&position>=0?position:resumePosition;
}
function adjustVolume(delta){
  if(pause.disabled) return;
  const muted=player.isMuted();
  const current=Number(player.getVolume());
  preferredVolume=Math.max(0,Math.min(100,(Number.isFinite(current)?current:preferredVolume)+delta));
  player.setVolume(preferredVolume);
  if(muted) player.mute();
  updateVolumeDisplay(preferredVolume);
  try { localStorage.setItem(playbackVolumeKey,String(preferredVolume)); } catch {}
  status.textContent=muted?'音量已調為 '+preferredVolume+'%，目前維持靜音。':'音量已調為 '+preferredVolume+'%。';
}
volumeDown.onclick=()=>adjustVolume(-10);
volumeUp.onclick=()=>adjustVolume(10);
function updateAudio(muted){
  audio.textContent=muted?'開啟聲音':'靜音';
  fullscreenAudio.textContent=audio.textContent;
  audio.setAttribute('aria-pressed',String(muted));
  fullscreenAudio.setAttribute('aria-pressed',String(muted));
}
audio.onclick=fullscreenAudio.onclick=()=>{
  if(audio.disabled) return;
  const muted=isMuted();
  if(muted) player.unMute();
  else player.mute();
  startMuted=!muted;
  updateAudio(startMuted);
};
function clearPlaybackRequest(){
  clearTimeout(playbackTimer);
  pendingPaused=null;
}
function resetPause(){
  resetSpeed();
  resetProgress();
  clearPlaybackRequest();
  setPaused(false);
  player?.destroy();
  player=undefined;
  rewind.disabled=forward.disabled=pause.disabled=true;
  volumeDown.disabled=volumeUp.disabled=true;
  volumeSlider.disabled=true;
  audio.disabled=true;
  fullscreenAudio.disabled=true;
  updateAudio(startMuted);
  pause.textContent='暫停影片';
  pause.setAttribute('aria-pressed','false');
}
function setPaused(paused,label){
  const focusControls=controls.contains(document.activeElement);
  screen.classList.toggle('video-paused',paused);
  const keyboardControl=Boolean(label)&&!showQuality;
  screen.tabIndex=keyboardControl?0:-1;
  if(keyboardControl){
    screen.setAttribute('role',paused?'button':'group');
    screen.setAttribute('aria-label',label);
    screen.setAttribute('aria-keyshortcuts','Enter Space ArrowLeft ArrowRight ArrowUp ArrowDown F M Q PageUp PageDown');
    if(paused&&focusControls) screen.focus({preventScroll:true});
  } else {
    screen.removeAttribute('role');
    screen.removeAttribute('aria-label');
    screen.removeAttribute('aria-keyshortcuts');
  }
}
function updatePause(state){
  const label=state===1||state===3?'暫停影片':state===2?'繼續播放影片':'播放影片';
  pause.textContent=state===2?'繼續播放':label;
  pause.setAttribute('aria-pressed',String(state===2));
  setPaused(state===2,pause.disabled?undefined:state===2?label:label+'（影片畫面）');
  if(state===2) hideExitButton();
}
function togglePlayback(){
  if(pause.disabled) return;
  const state=player.getPlayerState();
  const shouldPause=pendingPaused===null?state===1||state===3:!pendingPaused;
  clearPlaybackRequest();
  pendingPaused=shouldPause;
  updatePause(shouldPause?2:1);
  playbackTimer=setTimeout(()=>{
    clearPlaybackRequest();
    updatePause(player.getPlayerState());
  },2000);
  if(shouldPause) player.pauseVideo();
  else player.playVideo();
}
pause.onclick=togglePlayback;
screen.addEventListener('click',event=>{
  if(showQuality||event.target!==screen) return;
  const isFullscreen=document.fullscreenElement===screen||screen.classList.contains('video-fullscreen-fallback');
  if(isFullscreen && event.pointerType==='touch' && !screen.classList.contains('video-paused') &&
     event.clientY-screen.getBoundingClientRect().top<72){
    showExitButton();
    return;
  }
  togglePlayback();
});
function handlePlayerShortcut(event){
  const target=event.target;
  const fromScreen=target===screen&&screen.tabIndex===0;
  const activeButton=target instanceof Element?target.closest('button'):null;
  const fromControlButton=Boolean(activeButton&&controls.contains(activeButton));
  if((!fromScreen&&!fromControlButton)||
     event.altKey||event.ctrlKey||event.metaKey||event.shiftKey) return;
  const key=event.key.toLowerCase();
  if(key==='m'||key==='f'){
    event.preventDefault();
    if(event.repeat) return;
    if(key==='m') audio.click();
    else if(document.fullscreenElement===screen||screen.classList.contains('video-fullscreen-fallback')) exitFullscreen.click();
    else fullscreen.click();
    return;
  }
  if(key==='arrowup'||key==='arrowdown'){
    event.preventDefault();
    adjustVolume(key==='arrowup'?10:-10);
    return;
  }
  if(key==='q'){
    event.preventDefault();
    if(!event.repeat){videoMore.open=true;quality.focus({preventScroll:true});quality.click();}
    return;
  }
  if(event.key==='PageUp'||event.key==='PageDown'){
    event.preventDefault();
    if(event.repeat) return;
    if(event.key==='PageUp') previous.click();
    else next.click();
    return;
  }
  if((event.key==='Enter'||event.key===' ')&&fromScreen){
    event.preventDefault();
    if(!event.repeat) togglePlayback();
    return;
  }
  if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight') return;
  event.preventDefault();
  seekBy(event.key==='ArrowLeft'?-5:5);
}
screen.addEventListener('keydown',handlePlayerShortcut);
controls.addEventListener('keydown',event=>{
  if(event.target instanceof Element&&event.target.closest('input,select,textarea,[contenteditable="true"]')) return;
  handlePlayerShortcut(event);
});
function seekBy(offset){
  if(pause.disabled||pendingPaused!==null) return;
  const duration=player.getDuration();
  if(!Number.isFinite(duration)||duration<=0) return;
  const position=player.getCurrentTime();
  if(Number.isFinite(position)) player.seekTo(Math.max(0,Math.min(duration,position+offset)),true);
}
rewind.onclick=()=>seekBy(-5);
forward.onclick=()=>seekBy(5);
function finishLoading(){
  clearTimeout(timer);
  screen.removeAttribute('aria-busy');
}
function showReadyStatus(){
  status.textContent=showQuality?'請在影片右下角點選「設定」⚙，再選擇畫質。':'';
}
async function connectPause(frame,request,position){
  let autoplayBlocked=false, playbackFailed=false;
  try {
    const yt=await loadPlayerAPI();
    if(request!==serial) return;
    player=new yt.Player(frame,{
      events:{
        onReady({target}){
          if(request!==serial||playbackFailed) return;
          finishLoading();
          if(!autoplayBlocked) showReadyStatus();
          if(position>0){
            const duration=target.getDuration();
            target.seekTo(duration>0?Math.min(position,Math.max(0,duration-1)):position,true);
          }
          rewind.disabled=forward.disabled=pause.disabled=false;
          volumeDown.disabled=volumeUp.disabled=false;
          volumeSlider.disabled=false;
          target.setVolume(preferredVolume);
          updateVolumeDisplay(preferredVolume);
          audio.disabled=false;
          fullscreenAudio.disabled=false;
          updateAudio(isMuted());
          updatePause(target.getPlayerState());
          refreshSpeed(target);
          updateProgressPolling();
        },
        onPlaybackRateChange({data}){
          if(request===serial&&!playbackFailed) speed.value=String(data);
        },
        onStateChange({data,target}){
          if(request!==serial||playbackFailed) return;
          if(data===1 && target) refreshSpeed(target);
          if(data===1 && autoplayBlocked){
            autoplayBlocked=false;
            showReadyStatus();
          }
          if(pendingPaused!==null){
            if(data!==(pendingPaused?2:1)) return;
            clearPlaybackRequest();
          }
          updatePause(data);
        },
        onAutoplayBlocked(){
          if(request!==serial||playbackFailed) return;
          autoplayBlocked=true;
          clearPlaybackRequest();
          finishLoading();
          updatePause(-1);
          status.textContent='瀏覽器已阻擋自動播放。請點選「播放影片」手動開始。';
        },
        onError(){
          if(request!==serial) return;
          playbackFailed=true;
          resetSpeed();
          resetProgress();
          clearPlaybackRequest();
          finishLoading();
          rewind.disabled=forward.disabled=pause.disabled=true;
          volumeDown.disabled=volumeUp.disabled=true;
          volumeSlider.disabled=true;
          audio.disabled=true;
          fullscreenAudio.disabled=true;
          setPaused(false);
          status.textContent='這部影片暫時無法播放，可重新載入或選擇其他影片。';
        }
      }
    });
  } catch {
    if(request===serial){
      finishLoading();
      status.textContent='播放控制暫時無法載入。可重新載入，或開啟畫質選擇使用 YouTube 控制列。';
    }
  }
}
function update(sync=false){
previous.disabled=selected===0;
next.disabled=selected===videos.length-1;
buttons.forEach((b,i)=>i===selected?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));if(sync){const u=new URL(location.href);u.searchParams.set('video',videos[selected].id);u.searchParams.delete('t');try{history.replaceState(null,'',u)}catch{}}}
function setIdlePoster(button){
  const base='https://i.ytimg.com/vi/'+videos[selected].id+'/';
  screen.classList.add('video-cover');
  screen.style.backgroundImage='url("'+base+'hqdefault.jpg")';
  const poster=new Image();
  poster.onload=()=>{
    if(poster.naturalWidth>=640&&button.parentElement===screen){
      screen.style.backgroundImage='url("'+poster.src+'")';
    }
  };
  poster.src=base+'maxresdefault.jpg';
  const label=document.createElement('span');
  label.textContent='▶ 播放影片';
  button.replaceChildren(label);
}
function idle(message='',position=0){controls.prepend(progressRow);hideExitButton();screen.classList.remove('video-fullscreen-fallback');serial++;resetPause();clearTimeout(timer);screen.removeAttribute('aria-busy');const play=document.createElement('button');play.type='button';play.className='play-primary';play.id='play-video';play.textContent='▶ 播放影片';play.onclick=()=>embed({position,muted:startMuted});play.setAttribute('aria-label','播放短片 '+videos[selected].title);setIdlePoster(play);screen.replaceChildren(play);controls.hidden=true;status.textContent=message}
function embed({muted=isMuted(),position=0}={}){screen.classList.remove('video-cover');screen.style.removeProperty('background-image');startMuted=muted;resumePosition=position;const request=++serial;resetPause();clearTimeout(timer);status.textContent='正在載入影片…';screen.setAttribute('aria-busy','true');controls.hidden=false;const frame=document.createElement('iframe');
if(!showQuality){
  frame.style.pointerEvents='none';
  frame.tabIndex=-1;
}
frame.src='https://www.youtube-nocookie.com/embed/'+videos[selected].id+'?autoplay=1&playsinline=1&controls='+(showQuality?'1':'0')+'&loop=1&playlist='+videos[selected].id+(muted?'&mute=1':'')+'&enablejsapi=1&origin='+encodeURIComponent(location.origin);
frame.title='短片 '+videos[selected].title;frame.allow='accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;web-share;fullscreen';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allowFullscreen=true;frame.onerror=()=>{if(request!==serial)return;clearTimeout(timer);screen.removeAttribute('aria-busy');status.textContent='播放器暫時無法開啟，可點選「重新載入」再試一次。'};screen.replaceChildren(frame,fullscreenAudio,exitFullscreen);syncFullscreenProgress();connectPause(frame,request,position);timer=setTimeout(()=>{if(request!==serial)return;screen.removeAttribute('aria-busy');status.textContent='播放器載入較慢，可點選「重新載入」再試一次。'},8000)}
quality.onclick=()=>{
  const position=currentPosition();
  const muted=isMuted();
  showQuality=!showQuality;
  fullscreen.hidden=showQuality;
  audio.hidden=showQuality;
  quality.textContent=showQuality?'隱藏畫質選擇':'開啟畫質選擇';
  embed({muted,position});
};
stop.onclick=()=>{startMuted=isMuted();idle();screen.querySelector('button').focus({preventScroll:true});};retry.onclick=()=>embed({position:currentPosition()});document.getElementById('play-video').onclick=embed;
function selectVideo(index){
  selected=index;
  update(true);
  embed();
}
function selectFromDirectory(index){
  selectVideo(index);
  screen.closest('#player').scrollIntoView({behavior:'instant',block:'start'});
  screen.focus({preventScroll:true});
}
previous.onclick=()=>selectVideo(selected-1);
next.onclick=()=>selectVideo(selected+1);
buttons.forEach((button,index)=>button.addEventListener('click',()=>selectFromDirectory(index)));
const jumpForm=document.createElement('form');
jumpForm.className='video-jump';
jumpForm.noValidate=true;
const jumpLabel=document.createElement('label');
jumpLabel.textContent='影片編號';
const jumpInput=document.createElement('input');
jumpInput.type='number';
jumpInput.inputMode='numeric';
jumpInput.min='1';
jumpInput.max=String(videos.length);
jumpInput.placeholder='1–'+videos.length;
jumpInput.setAttribute('aria-describedby','video-jump-status');
jumpLabel.append(jumpInput);
const jumpButton=controlButton('跳到影片');
jumpButton.type='submit';
const jumpStatus=document.createElement('p');
jumpStatus.id='video-jump-status';
jumpStatus.setAttribute('role','status');
const copyLink=controlButton('複製目前影片連結');
const copyTimedLink=controlButton('複製含時間的連結');
jumpForm.append(jumpLabel,jumpButton,copyLink,copyTimedLink,jumpStatus);
async function copyVideoLink(withTime){
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('video',videos[selected].id);
  if(withTime) url.searchParams.set('t',String(Math.floor(currentPosition())));
  try {
    await navigator.clipboard.writeText(url.href);
    jumpStatus.textContent='已複製影片連結。';
  } catch {
    const link=document.createElement('a');
    link.href=url.href;
    link.textContent=url.href;
    jumpStatus.replaceChildren('請手動複製這個連結。',link);
  }
}
copyLink.addEventListener('click',()=>copyVideoLink(false));
copyTimedLink.addEventListener('click',()=>copyVideoLink(true));
document.getElementById('playlist-title').after(jumpForm);
jumpInput.addEventListener('input',()=>{
  jumpInput.removeAttribute('aria-invalid');
  jumpStatus.textContent='';
});
jumpForm.addEventListener('submit',event=>{
  event.preventDefault();
  const number=jumpInput.valueAsNumber;
  if(!Number.isInteger(number)||number<1||number>videos.length){
    jumpInput.setAttribute('aria-invalid','true');
    jumpStatus.textContent='請輸入 1 到 '+videos.length+' 的影片編號。';
    jumpInput.focus();
    return;
  }
  jumpStatus.textContent='';
  selectFromDirectory(number-1);
});
addEventListener('pagehide',()=>idle());
update();
startMuted=true;
idle('',initialPosition);
})();