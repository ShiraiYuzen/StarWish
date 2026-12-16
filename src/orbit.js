// Install camera controls after the ornaments have been placed.
function startOrbit() {
  let quality=1,t=0,last=0,paused=false,spinning=false,lost=false,disposed=false;
  let below=0,above=0,frameID=0,transition=null,retryTimer;
  let activeUntil=0,gesturing=false,bufferKey='';
  function buffer(){
    const pixelRatio=min(max(1.25,devicePixelRatio),2,sqrt(3720000/(width*height)))*quality;
    const key=[width,height,pixelRatio].join('/');
    if(key===bufferKey)return;
    bufferKey=key;
    renderer.setDrawingBufferSize(width,height,pixelRatio);
    shared.panel.value.set(canvas.width,canvas.height)
  }
  function resize(){
    width=canvas.clientWidth||innerWidth;
    height=canvas.clientHeight||innerHeight;
    const a=width/height;
    const frame=options.framing(width,height);
    camera.aspect=a;
    camera.fov=2*Math.atan(.277*frame.size)/deg;
    camera.updateProjectionMatrix();
    const m=camera.projectionMatrix;
    m.elements[8]=1-frame.cx*2;
    m.elements[9]=frame.cy*2-1;
    camera.projectionMatrixInverse.copy(m).invert();
    shared.screenMid.value.set(frame.cx,1-frame.cy);
    below=0;above=0;
    buffer()
  }
  function adaptive(dt){
    if(!dt)return;
    below=dt>.037?below+(dt>.11?2:1):0;
    above=dt<.022?above+1:0;
    if(below>16&&quality>.64){quality=max(.64,quality-.14);below=0;buffer()}
    if(above>144&&quality<1){quality=min(1,quality+.084);above=0;buffer()}
  }
  const tmp=V();
  function constrain(){
    const target=controls.target;
    tmp.copy(target);
    target.y=clamp(target.y,.73,6.37);
    const dist=hypot(target.x,target.z);
    if(dist>2.25){target.x*=2.25/dist;target.z*=2.25/dist}
    camera.position.sub(tmp.sub(target));
  }
  function render(dt){
    if(lost||disposed)return;
    options.onNear?.(controls.getDistance()<12.55 || controls.target.distanceTo(origin)>1.75);
    camera.updateMatrixWorld();
    shared.clock.value=t;
    const direction=camera.position.clone().sub(controls.target).normalize();
    shared.drift.value.set(direction.x,.14-direction.y);
    const back=V(-direction.x,0,-direction.z).normalize().multiplyScalar(3.04).project(camera);
    shared.horizon.value=.5+.5*back.y;
    projectStars(t,dt);
    renderer.render(scene,camera);
  }
  function tick(now){
    if(paused||lost||disposed||document.hidden)return;
    const idle=options.touch&&!gesturing&&!transition&&!spinning&&now>activeUntil;
    // On a phone, leave a full frame for input at idle. Dragging, zooming
    // and camera moves resume the higher refresh rate immediately.
    if(options.touch&&last&&now-last<(idle?31:15)){
      frameID=requestAnimationFrame(tick);return
    }
    const dt=last?clamp((now-last)/1000,0,.18):0;
    last=now;
    t+=dt;
    if(transition)transition(now);
    controls.update(dt);constrain();adaptive(idle&&dt<.041?0:dt);render(dt);
    frameID=requestAnimationFrame(tick)
  }
  function play(){
    cancelAnimationFrame(frameID);last=0;
    if(!paused&&!lost&&!disposed&&!document.hidden)frameID=requestAnimationFrame(tick);
  }
  function spin(value){
    spinning=!!value;
    controls.autoRotate=spinning;
    options.onSpin(spinning);
  }
  function tween(distance,yaw,incline,center,duration=800){
    const oldAuto=spinning;
    spin(false);
    controls.enableDamping=false;controls.update();controls.enableDamping=true;
    const vector=camera.position.clone().sub(controls.target);
    const startDistance=vector.length(), from=controls.target.clone();
    const a=Math.atan2(vector.x,vector.z),incl=Math.atan2(vector.y,hypot(vector.x,vector.z));
    const turn=Math.atan2(sin(yaw-a),cos(yaw-a));
    const started=performance.now();
    transition=now=>{
      const k=options.reduced?1:smooth(0,duration,now-started);
      const radius=mix(startDistance,distance,k),theta=a+k*turn,phi=mix(incl,incline,k);
      controls.target.copy(from).lerp(center,k);
      camera.position.copy(polar(theta,radius*cos(phi),radius*sin(phi))).add(controls.target);
      if(k===1){transition=null;if(oldAuto&&duration<500)spin(true)}
    }
  }
  function reset(){
    const v=initialEye.clone().sub(origin);
    tween(v.length(),0,Math.atan2(v.y,v.z),origin);
  }
  function zoom(factor){
    const vector=camera.position.clone().sub(controls.target);
    tween(clamp(vector.length()*factor,controls.minDistance,controls.maxDistance),
          Math.atan2(vector.x,vector.z),Math.atan2(vector.y,hypot(vector.x,vector.z)),controls.target.clone(),300)
  }
  function pause(state){
    paused=state;
    controls.enabled=!paused;
    if(paused)hover=-1;
    play()
  }
  controls.addEventListener('start',()=>{
    transition=null;gesturing=true;
    if(spinning)spin(false)
  });
  controls.addEventListener('end',()=>{gesturing=false;activeUntil=performance.now()+930});
  document.addEventListener('visibilitychange',play);
  function suspendWebGL(event){
    event.preventDefault();
    lost=true;play();
    clearTimeout(retryTimer);
    retryTimer=setTimeout(()=>{if(lost&&!disposed)options.onUnavailable?.()},2600)
  }
  function resumeWebGL(){
    lost=false;bufferKey='';clearTimeout(retryTimer);
    resize();render(0);play()
  }
  canvas.addEventListener('webglcontextlost',suspendWebGL);
  canvas.addEventListener('webglcontextrestored',resumeWebGL);
  resize();
  controls.enabled=true;
  render(0);
  if(options.inspect){
    console.log('Draw calls',renderer.info.render.calls,'triangles',renderer.info.render.triangles);
    window.inspector={scene,camera,controls,renderer,stars,three:T,render,resize}
  }
  play();
  return {
    resize(){resize();render(0)},
    reset,zoom,spin,pause,
    snow(value){shared.snow.value=value?1:0;},
    hover(index){hover=index},
    hide(index){hidden=index;render(0)},
    refresh(){render(0)},
    dispose(){
      disposed=true;clearTimeout(retryTimer);
      cancelAnimationFrame(frameID);
      document.removeEventListener('visibilitychange',play);
      canvas.removeEventListener('webglcontextlost',suspendWebGL);
      canvas.removeEventListener('webglcontextrestored',resumeWebGL);
      controls.dispose();renderer.dispose()
    }
  }
}
