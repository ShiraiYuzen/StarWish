// The first genuine interaction unlocks audio on iPhone. A deliberate mute
// takes priority over future gestures, page restores and route changes.
const music=(()=>{
  const buttons=[$('musicButton'),$('viewerMusic')];
  let ctx,output,ensemble,score,origin=null,cycle=0,cursor=0;
  let timer,stopTimer,watchdog,version=0;
  let muted=false,wanted=false,playing=false,away=false;
  let currentPiece='';
  function nowPlaying(seconds){
    const pos=Math.max(0,seconds-origin)%score.duration;
    let index=0;
    for(const [i,m] of score.markers.entries())if(pos>=m.time)index=i;
    const title=['祝你圣诞快乐','平安夜','祝你圣诞快乐 · 再现','尾声'][index]||'雪落星愿';
    if(currentPiece===title)return;
    currentPiece=title;
    for(const b of buttons)b.title='暂停音乐 · '+title
  }
  const visible=()=>!away&&!document.hidden;
  function display(on){
    for(const b of buttons){
      icon(b,on?'music':'mute');
      b.setAttribute('aria-pressed',String(on));
      b.title=on?'暂停音乐 · '+(currentPiece||'雪落星愿'):'播放圣诞纯音乐';
      b.setAttribute('aria-label',on?'暂停圣诞纯音乐':'播放圣诞纯音乐')
    }
  }
  function schedule(){
    if(!playing||!visible()||ctx.state!=='running')return;
    const now=ctx.currentTime,notes=score.notes;
    nowPlaying(now);
    // AudioContext time keeps the pulse steady during camera or photo work.
    // Skip stale notes after a long main-thread stall, never play them in a burst.
    if(now-cycle>score.duration){
      cycle+=Math.floor((now-cycle)/score.duration)*score.duration;
      cursor=0
    }
    while(cycle+notes[cursor].time<now+3.2){
      const note=notes[cursor++];
      const when=cycle+note.time;
      if(when>=now-.044)ensemble.play(note,Math.max(now+.003,when));
      if(cursor===notes.length){cursor=0;cycle+=score.duration}
    }
  }
  function fade(level){
    const now=ctx.currentTime,g=output.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(level,now,level ? .047 : .025)
  }
  function stop(immediate=false){
    version++;playing=false;
    clearInterval(timer);clearTimeout(stopTimer);clearTimeout(watchdog);
    if(!ctx||ctx.state==='closed')return;
    if(output)fade(0);
    const pause=()=>{if(!playing&&ctx.state!=='closed')ctx.suspend().catch(()=>{})};
    if(immediate)pause();else stopTimer=setTimeout(pause,170)
  }
  function unavailable(show){
    stop(true);wanted=false;display(false);
    // Discard a broken output device, so another tap can open a fresh one.
    const broken=ctx;
    ctx=null;output=null;ensemble=null;origin=null;
    if(broken&&broken.state!=='closed')broken.close().catch(()=>{});
    if(show)notify('音乐暂时无法播放，请再点一次音符或检查声音设置。')
  }
  function prepare(){
    if(ctx&&ctx.state!=='closed'&&ensemble)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
    ensemble=null;
    ctx=new Audio();
    output=ctx.createGain();output.gain.value=0;output.connect(ctx.destination);
    score=christmasScore();
    ensemble=createChristmasEnsemble(ctx,output);
    origin=null;cursor=0;
    const thisContext=ctx;
    ctx.addEventListener('statechange',()=>{
      if(ctx!==thisContext||!wanted||!visible())return;
      if(ctx.state==='running')run();
      else if(ctx.state==='closed')unavailable(false);
      else if(playing){playing=false;clearInterval(timer);display(false)}
    });
    ctx.addEventListener('rendererror',()=>{
      if(ctx!==thisContext)return;
      muted=true;
      unavailable(true)
    })
  }
  function run(){
    if(playing||!wanted||!visible()||ctx.state!=='running')return;
    clearTimeout(stopTimer);clearTimeout(watchdog);
    playing=true;
    if(origin===null)origin=cycle=ctx.currentTime+.055;
    fade(1);display(true);
    schedule();clearInterval(timer);timer=setInterval(schedule,440)
  }
  function start(manual=false){
    if(!visible()||muted||playing)return;
    clearTimeout(stopTimer);clearTimeout(watchdog);
    wanted=true;
    const current=++version;
    try{
      prepare();
      const initial=ctx.currentTime;
      // Resume inside the gesture itself, before yielding to any promise.
      const resuming=ctx.resume();
      if(ctx.state==='running')run();
      resuming.then(()=>{if(current===version)run()}).catch(()=>{
        if(current===version)unavailable(manual)
      });
      watchdog=setTimeout(()=>{
        if(current===version&&visible()&&(ctx.state!=='running'||ctx.currentTime<=initial))unavailable(manual)
      },2500)
    }catch(_){unavailable(manual)}
  }
  function toggle(){
    if(playing){
      muted=true;wanted=false;display(false);stop()
    }else{muted=false;start(true)}
  }
  function gesture(e){
    if(!e.isTrusted||muted||playing||e.target.closest?.('#musicButton,#viewerMusic'))return;
    if(e.type==='keydown'&&(e.metaKey||e.ctrlKey||e.altKey||e.repeat||!['Enter',' '].includes(e.key)))return;
    if(e.button!=null&&e.button!==0)return;
    start()
  }
  for(const type of ['pointerup','touchend','click','keydown']){
    document.addEventListener(type,gesture,{capture:true,passive:true})
  }
  function sync(){
    if(!wanted)return;
    if(!visible())stop(true);
    else if(!playing)start()
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{away=true;sync()});
  window.addEventListener('pageshow',()=>{away=false;sync()});
  // Safari can return from a system interruption without a visibility change.
  window.addEventListener('focus',sync);
  function chime(index){
    if(!playing||ctx.state!=='running'||ctx.currentTime-origin<.6)return;
    const when=ctx.currentTime+.078,t=(when-origin)%score.duration;
    let chord=score.harmony[0];
    for(const next of score.harmony){if(next.time>t)break;chord=next}
    try{ensemble.chime(chord.tones[index%chord.tones.length]+24,when,(index%5-2)*.14)}
    catch(_){unavailable(false)}
  }
  return {toggle,chime}
})();

