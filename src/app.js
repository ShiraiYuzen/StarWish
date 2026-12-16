
// Projected hit areas move with the tree. Small finger movement is treated as a
// tap; a drag, a pinch or a right click always belongs to the camera instead.
// Some mobile browsers dispatch a delayed mouse click to the element
// which appears under a finger after a touch has already been handled.
let ignoreClick=false;
function consumeCompatibilityClick(){ignoreClick=true}
function installGestures() {
  document.addEventListener('pointerdown',()=>{ignoreClick=false},true);
  document.addEventListener('click',e=>{
    if(!ignoreClick || !e.detail)return;
    ignoreClick=false;
    e.preventDefault();e.stopImmediatePropagation()
  },true);
  const viewport=$('viewport');
  let press=null, pointers=new Set();
  viewport.addEventListener('pointerdown',event=>{
    const {pointerId,button,clientX:x,clientY:y,pointerType}=event;
    pointers.add(pointerId);
    const finger=pointerType==='touch';
    const index=hitTest(x,y,finger?8:0);
    press=button===0&&pointers.size===1&&index>=0?{index,x,y,id:pointerId,slop:finger?13:6}:null;
  },true);
  viewport.addEventListener('pointermove',event=>{
    const {clientX:x,clientY:y}=event;
    if(press&&Math.hypot(x-press.x,y-press.y)>press.slop)press=null;
    if(event.pointerType==='touch'||pointers.size||state.dialog)return;
    const index=hitTest(x,y);
    state.scene?.hover(index);
    viewport.classList.toggle('onStar',index>=0);
  });
  viewport.addEventListener('pointerleave',()=>{
    state.scene?.hover(-1);
    viewport.classList.remove('onStar')
  });
  viewport.addEventListener('pointerup',event=>{
    pointers.delete(event.pointerId);
    const tap=press;
    press=null;
    if(tap&&event.pointerId===tap.id&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<tap.slop){
      if(event.pointerType==='touch')consumeCompatibilityClick();
      queueMicrotask(()=>activateStar(tap.index))
    }
  });
  const cancel=e=>{pointers.delete(e.pointerId);press=null};
  viewport.addEventListener('pointercancel',cancel);
  viewport.addEventListener('lostpointercapture',e=>{if(e.target===viewport)cancel(e)});
  viewport.addEventListener('dblclick',e=>{if(hitTest(e.clientX,e.clientY)<0&&!state.dialog)state.scene.reset()});
  function release(){pointers.clear();press=null}
  window.addEventListener('blur',release);
  window.addEventListener('orientationchange',release);
  document.addEventListener('visibilitychange',release)
}
function updateMain(){
  const display=viewing(), total=photoCount();
  document.documentElement.classList.toggle('guest',display);
  $('albumButton').hidden=display;
  $('viewButton').hidden=!display;
  $('exportButton').hidden=display;
  $('exitPreview').hidden=!state.preview;
  $('badge').textContent=total+' / '+count;
  $('albumLabel').textContent=total?'管理照片':'添加照片';
  $('wishText').textContent=display?state.wish.trim():'';
  $('wishText').hidden=!display||!state.wish.trim();
  $('starHint').hidden=!$('wishText').hidden;
  $('hintText').textContent=display?'点击金色星星，翻开回忆':'点击树上的星星，翻开照片';
  const targets=$('hitTargets').children;
  for(let i=0;i<count;i++){
    const name=i===0?'树顶星':'第 '+(i+1)+' 颗星';
    const action=display||state.photos[i]?'翻开照片':'添加照片';
    targets[i].setAttribute('aria-label',name+'，'+action);
    targets[i].dataset.tip=numbered(i+1)+' · '+action;
  }
  state.scene?.refresh()
}
function spinChanged(on){
  state.spin=on;
  $('autoButton').setAttribute('aria-pressed',String(on));
  const label=on?'停止旋转':'自动旋转';
  $('autoButton').title=label;
  $('autoButton').setAttribute('aria-label',label);
  $('autoButton').querySelector('span').textContent=label
}
function setSnow(value){
  state.snow=value;
  state.scene?.snow(value);
  $('snowButton').setAttribute('aria-pressed',String(value));
  $('snowButton').title=value?'关闭飘雪':'开启飘雪';
}
function requestClose() {
  if(state.busy||state.lock&&state.dialog!=='viewer')return;
  switch(state.dialog){
    case 'viewer':return foldPrint();
    case 'confirmPanel':return $('noRemove').click();
    case 'editorPanel':return finishEdit(false);
    case 'savePanel':return cancelSave();
    default:return closeDialog()
  }
}
function setupButtons(){
  $('layer').addEventListener('cancel',e=>{e.preventDefault();requestClose()});
  $('shade').onclick=()=>{
    // A touch that just opened a star may also deliver a delayed click
    // to the new backdrop. Ignore it while the print is still arriving.
    if(!state.lock&&!['editorPanel','confirmPanel'].includes(state.dialog))requestClose()
  };
  $('musicButton').onclick=music.toggle;
  $('snowButton').onclick=()=>setSnow(!state.snow);
  $('autoButton').onclick=()=>state.scene.spin(!state.spin);
  $('homeButton').onclick=()=>state.scene.reset();
  $('viewButton').onclick=()=>{sourceIndex=-1;openPrint(filledSlots()[0],true)};
  if(!document.fullscreenEnabled)$('fullscreenButton').hidden=true;
  $('fullscreenButton').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen()
    }catch(_){notify('当前浏览器不支持全屏。')}
  };
  document.addEventListener('fullscreenchange',()=>{
    const button=$('fullscreenButton'),full=Boolean(document.fullscreenElement);
    button.title=full?'退出全屏':'全屏';
    button.setAttribute('aria-label',button.title);
    icon(button,full?'min':'full')
  });
  window.addEventListener('keydown',event=>{
    if(event.metaKey||event.ctrlKey||event.altKey||state.lock||state.busy)return;
    const k=event.key;
    if(state.dialog==='viewer'){
      if(k==='ArrowLeft')changePrint(-1);
      if(k==='ArrowRight')changePrint(1);
      return
    }
    if(state.dialog)return;
    if(k==='Escape'&&state.preview)previewGift(false);
    if(k.toLowerCase()==='r')state.scene?.reset();
    if(k==='+'||k==='=')state.scene?.zoom(.84);
    if(k==='-')state.scene?.zoom(1/.84);
  });
  watchViewport();
}
async function start() {
  const panorama=$('panorama');
  await Promise.all([restoreDraft(),panorama.decode(),$('lettering').decode()]);
  loadTargets();setupButtons();setupPrint();
  if(!guest){setupAlbum();setupCrop();setupShare()}
  updateMain();
  const settings={
    reduced,touch:touchScreen,framing,isActive,onSpin:spinChanged,onProjection:updateTargets,
    onNear:value=>$('interface').classList.toggle('near',value),
    onUnavailable:async()=>{
      const previous=state.scene;
      if(!previous)return;
      try{
        const alternate=await createPostcardScene(settings);
        previous.dispose();
        state.spin=false;
        state.scene=alternate;
        settings.onNear(false);
        alternate.snow(state.snow);
        alternate.pause(Boolean(state.dialog));
        if(state.dialog==='viewer')alternate.hide(sourceIndex);
        notify('已切换到轻量视图，左右滑动可查看背面。',3600)
      }catch(_){
        notify('暂时无法显示圣诞树，仍可打开相册。')
      }
    }
  };
  try{
    if(!window.WebGL2RenderingContext)throw new Error('WebGL2 unavailable');
    state.scene=createWinterScene($('winter'),panorama,settings);
  }catch(error){
    console.warn('切换至轻量视图',error.message);
    state.scene=await createPostcardScene(settings);
  }
  installGestures();
  setSnow(state.snow);
  document.documentElement.dataset.ready='yes';
  setTimeout(()=>$('loading').hidden=true,810)
}
start().catch(error=>{
  console.error(error);
  $('loadingMessage').textContent='场景加载失败，请用系统浏览器打开完整文件。';
});

