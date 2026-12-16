
// Safari can resize and pan the visual viewport independently of the page
// when the toolbar appears, an input gains focus or the phone turns.
const touchScreen=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const appleTouch=/iPhone|iPod|iPad/.test(navigator.userAgent)||
  navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
let requestLayout=()=>{};
function watchViewport(){
  const stage=$('scene'),layer=$('layer'),visual=window.visualViewport;
  document.documentElement.classList.toggle('touch',touchScreen);
  document.documentElement.classList.toggle('appleTouch',appleTouch);
  let pending=0,settled=0,previous='',stageBox='',keyboard=false;
  function sync(){
    pending=0;
    const w=stage.clientWidth,h=stage.clientHeight;
    const normalScale=!visual||Math.abs(visual.scale-1)<.05;
    const height=visual&&normalScale?Math.min(h,visual.height):h;
    const offset=visual&&normalScale?Math.max(0,visual.offsetTop):0;
    const field=document.activeElement;
    const typing=layer.open&&(field===$('caption')||field===$('wishInput'));
    const isKeyboard=touchScreen&&layer.open&&(typing||keyboard)&&(h-height>65||height<225);
    const changed=keyboard!==isKeyboard;
    keyboard=isKeyboard;
    const layout=[w,h,height,offset,keyboard].join(',');
    if(layout!==previous){
      previous=layout;
      layer.style.setProperty('--visible-h',height.toFixed(2)+'px');
      layer.style.setProperty('--visible-y',offset.toFixed(2)+'px');
      layer.classList.toggle('keyboard',keyboard);
      layer.classList.toggle('tiny',keyboard&&height<225)
    }
    if(!keyboard){
      const safe=getComputedStyle(stage);
      const bounds=[w,h,...['t','b','l','r'].map(s=>safe.getPropertyValue('--cut-'+s))].join('/');
      if(bounds!==stageBox && state.scene){
        stageBox=bounds;state.scene.resize()
      }
    }
    if(state.dialog==='editorPanel'&&(changed||!keyboard))updateCrop();
    if(state.dialog==='viewer')resizePrint();
    if(typing&&keyboard){
      const box=field.closest('.panel');
      const view=box.getBoundingClientRect(),input=field.getBoundingClientRect();
      const pad=12;
      if(input.bottom>view.bottom-pad)box.scrollTop+=input.bottom-view.bottom+pad;
      else if(input.top<view.top+pad)box.scrollTop+=input.top-view.top-pad
    }
  }
  requestLayout=()=>{
    if(!pending)pending=requestAnimationFrame(sync)
  };
  const recheck=()=>{
    requestLayout();
    clearTimeout(settled);
    settled=setTimeout(requestLayout,360)
  };
  window.addEventListener('resize',recheck);
  window.addEventListener('orientationchange',recheck);
  window.addEventListener('pageshow',recheck);
  window.addEventListener('focus',recheck);
  visual?.addEventListener('resize',recheck);
  visual?.addEventListener('scroll',requestLayout);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)recheck()});
  layer.addEventListener('focusin',recheck);layer.addEventListener('focusout',recheck);
  layer.addEventListener('close',recheck);
  layer.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&e.target.matches('.field input')){
      e.preventDefault();e.target.blur()
    }
  });
  if(window.ResizeObserver)new ResizeObserver(requestLayout).observe(stage);
  if(appleTouch){
    // iOS's proprietary pinch event can zoom the whole document. Only
    // suppress it where the scene or the crop tool handles that gesture.
    for(const target of [$('viewport'),$('cropArea'),$('print')]){
      for(const name of ['gesturestart','gesturechange']){
        target.addEventListener(name,e=>e.preventDefault(),{passive:false})
      }
    }
  }
  sync();
}
