
// Turn a three-dimensional ornament into a paper photograph at its projected position.
const projected=Array.from({length:count},()=>({x:0,y:0,r:0,visible:false}));
let sourceIndex=-1,printGeneration=0,printAspect=1;
let starSerial=0;
function starIllustration() {
  const point=(angle,r)=>[100+Math.sin(angle)*r,100-Math.cos(angle)*r].map(x=>x.toFixed(2)).join(',');
  const polygon=(points,fill)=>'<polygon points="'+points.join(' ')+'" fill="'+fill+'"/>';
  const outline=Array.from({length:10},(_,i)=>point(Math.PI*i/5,i%2?48:98));
  const inside=Array.from({length:10},(_,i)=>point(Math.PI*i/5,i%2?43:90));
  const colors=['#ffc438','#fff193','#ffb814','#ffe68e','#ef9118','#ffdf60','#ffa813','#fff5a1','#ffbb25','#fff799'];
  const id='facets'+(++starSerial);
  let body='<defs><radialGradient id="'+id+'" cx=".39" cy=".32" r=".7"><stop stop-color="#ffffdc" stop-opacity=".65"/><stop offset=".47" stop-color="#fff59c" stop-opacity=".055"/><stop offset=".76" stop-color="#ff981c" stop-opacity=".17"/><stop offset=".99" stop-color="#fff39e" stop-opacity=".66"/></radialGradient>'+
    '<linearGradient id="'+id+'s" x2=".73" y2="1"><stop stop-color="#ffe880"/><stop offset=".39" stop-color="#fff3a9"/><stop offset=".52" stop-color="#b86603"/><stop offset=".58" stop-color="#ffffd3"/><stop offset=".82" stop-color="#ffc956"/><stop offset="1" stop-color="#ffec83"/></linearGradient></defs>';
  body+=polygon(outline,'url(#'+id+'s)')+polygon(inside,'#ffc546');
  for(let j=0;j<10;j++)body+=polygon(['100,96',inside[j],inside[(j+1)%10]],colors[j]);
  body+=polygon(inside,'url(#'+id+')');
  body+='<polyline points="'+[...inside,inside[0]].join(' ')+'" stroke-width="1.4" stroke="#fff5ae" fill="none"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 200 200">'+body+
    '<polygon points="'+outline.join(' ')+'" stroke="#ffed8a" stroke-width="2.8" fill="none"/>'+
    '<path d="M88 28l3.4 15 14 3.3-14 3L88 65l-3.2-15.7L70 46.3l14.8-3.3z" fill="#fffdf0"/></svg>';
}
function loadTargets() {
  $('flyingStar').innerHTML=starIllustration();
  for(let i=0;i<count;i++){
    const b=document.createElement('button');
    b.className='target';
    b.type='button';
    b.id='photo-star-'+(i+1);
    b.setAttribute('aria-haspopup','dialog');
    b.addEventListener('focus',()=>state.scene?.hover(i));
    b.addEventListener('blur',()=>state.scene?.hover(-1));
    // Pointer gestures are disambiguated by the canvas controller. Keyboard
    // activation and assistive clicks come in as click events with detail 0.
    b.addEventListener('click',e=>{if(!e.detail)activateStar(i)});
    $('hitTargets').append(b)
  }
}
function updateTargets(list) {
  const mobile=touchScreen||innerWidth<=740;
  const buttons=$('hitTargets').children;
  for(let i=0;i<count;i++){
    const s=list[i], b=buttons[i], prev=projected[i];
    if(s.visible!==prev.visible || !b.dataset.placed) b.hidden=!s.visible;
    if(s.visible){
      const d=Math.max(mobile?44:32,Math.round(s.r*2.04));
      const changedSize=!b.dataset.placed||Math.abs(d-Number(b.dataset.placed))>.15;
      if(changedSize){
        b.style.width=d+'px';b.style.height=d+'px';b.dataset.placed=d
      }
      if(changedSize||!prev.visible||Math.round(s.x)!==Math.round(prev.x)||Math.round(s.y)!==Math.round(prev.y)){
        b.style.transform='translate3d('+(Math.round(s.x)-d/2)+'px,'+(Math.round(s.y)-d/2)+'px,0)';
      }
    }
    Object.assign(prev,s);
  }
}
function hitTest(x,y,slop=0){
  let closest=-1,score=1.01;
  for(const [i,s] of projected.entries()) {
    if(!s.visible)continue;
    const distance=Math.hypot(x-s.x,y-s.y);
    const k=distance/Math.max(touchScreen?23:17,17+slop,1.13*s.r+slop*.6);
    if(k<score){score=k;closest=i}
  }
  return closest
}
function activateStar(index) {
  if(index<0||state.dialog||state.lock||state.busy)return;
  const slot=viewing()&&!state.photos[index]?filledSlots()[0]:index;
  if(slot===undefined)return;
  state.scene?.spin(false);
  sourceIndex=index;
  openPrint(slot,true)
}
function resizePrint(){
  if(state.dialog!=='viewer')return;
  const compact=matchMedia('(max-height:540px) and (orientation:landscape)').matches;
  const padding=getComputedStyle($('viewer'));
  const w=$('layer').clientWidth-parseFloat(padding.paddingLeft)-parseFloat(padding.paddingRight);
  const h=$('layer').clientHeight-parseFloat(padding.paddingTop)-parseFloat(padding.paddingBottom);
  const empty=!state.photos[state.activeSlot];
  const paper=$('photoPaper');
  const gap=parseFloat(getComputedStyle(paper).paddingLeft);
  const sideMargin=compact?124:Math.max(34,.092*w);
  const maxW=Math.min(930,w-sideMargin-2*gap);
  const controls=document.querySelector('.viewControls');
  const memory=getComputedStyle(controls.parentElement);
  const navHeight=controls.hidden||compact?0:controls.offsetHeight+parseFloat(memory.rowGap);
  const reserve=compact?34:parseFloat(memory.paddingTop)+navHeight+Math.min(50,h*.066);
  const maxH=Math.min(930,h-reserve-gap-2);
  if(empty) {
    $('print').style.width=Math.min(453,maxW+2*gap)+'px';
    $('postcard').style.height=Math.max(118,Math.min(388,maxH-$('photoCaption').offsetHeight,w*.77))+'px';
  } else {
    // Measure the actual caption after wrapping. Keep the paper near the crop's
    // aspect ratio, with a minimum margin for legibility on very narrow prints.
    const minW=Math.min(maxW,compact?192:Math.min(253,w*.62));
    let targetWidth=clamp(maxH*printAspect,minW,maxW), available;
    for(let pass=0;pass<4;pass++){
      $('print').style.width=targetWidth+gap*2+2+'px';
      available=Math.max(72,maxH-$('photoCaption').offsetHeight);
      const sized=clamp(available*printAspect,minW,maxW);
      if(Math.abs(sized-targetWidth)<.5||pass===3)break;
      targetWidth=sized;
    }
    $('printImage').style.height=Math.max(24,Math.min(available,targetWidth/printAspect))+'px';
  }
  $('printImage').style.objectFit='contain';
}
async function drawMemory(index){
  const serial=++printGeneration, sequence=albumSequence(), item=state.photos[index];
  let image=null;
  if(item)image=await loadPhoto(item.src);
  if(serial!==printGeneration||state.dialog!=='viewer')return;
  state.activeSlot=index;
  $('viewerIndex').textContent=numbered(sequence.indexOf(index)+1)+' / '+numbered(sequence.length);
  const single=viewing()&&sequence.length<=1;
  $('previous').hidden=$('next').hidden=single;
  $('viewerIndex').hidden=single;
  $('editPhoto').hidden=viewing()||!item;
  document.querySelector('.viewControls').hidden=single;
  $('postcard').hidden=!!item;
  $('printImage').hidden=!item;
  if(item){
    printAspect=paintPhoto($('printImage'),image,item,1920).ratio;
    $('printImage').setAttribute('aria-label',item.note||'第 '+(sequence.indexOf(index)+1)+' 张照片')
  }else{
    $('nightCard').style.backgroundImage='url("'+$('panorama').src+'")';
    $('nightCard').style.backgroundPosition=index%3===2?'98% center':'5% center';
  }
  const caption=$('photoCaption');
  caption.textContent=item?.note||'Merry Christmas';
  caption.classList.toggle('ornate',!item?.note);
  resizePrint()
}
function originForTurn() {
  const spot=projected[sourceIndex];
  if(spot?.visible)return {...spot};
  const rect=(viewing()?$('viewButton'):$('albumButton')).getBoundingClientRect();
  return {x:rect.x+rect.width/2,y:rect.y+rect.height/2,r:21}
}
async function playTimelines(steps,ms,reverse=false) {
  if(!Element.prototype.animate||reduced)return;
  const animations=steps.map(([node,frames])=>node.animate(frames,{
    duration:ms,fill:'both',easing:'linear',direction:reverse?'reverse':'normal'
  }));
  await Promise.all(animations.map(a=>a.finished.catch(()=>{})));
  animations.forEach(a=>a.cancel())
}
async function turnPrint(closing){
  const star=$('flyingStar'), card=$('print');
  const offset=originForTurn();
  const rect=card.getBoundingClientRect();
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  const size=Math.min(rect.width,rect.height)*.88;
  const tilt=STAR_LAYOUT[sourceIndex]?.[3]||0;
  const fly=(u,s,angle,twist)=>'translate3d('+(offset.x+(x-offset.x)*u-110)+'px,'+
      (offset.y+(y-offset.y)*u-110)+'px,0) perspective(1050px) rotateY('+angle+'deg) rotateZ('+twist+'deg) scale('+s+')';
  const hidden='perspective(1200px) rotateY(90deg) scale(.72)';
  const full='perspective(1200px) rotateY(0deg) scale(1)';
  const controls=[{opacity:0},{offset:.69,opacity:0},{opacity:1}];
  star.hidden=false;
  const animations=[
    [star,[
      {transform:fly(0,offset.r/110,0,-tilt),opacity:1,easing:'cubic-bezier(.36,.05,.24,1)'},
      {offset:.335,transform:fly(.91,size/247,17,8),opacity:1,easing:'cubic-bezier(.6,.06,.88,.66)'},
      {offset:.492,transform:fly(1,size/220,-90,0),opacity:1},
      {offset:.496,transform:fly(1,1,-90,0),opacity:0},
      {transform:fly(1,1,-90,0),opacity:0}
    ]],
    [card,[
      {opacity:0,transform:hidden},
      {offset:.49,opacity:0,transform:hidden},
      {offset:.494,opacity:1,transform:hidden,easing:'cubic-bezier(.18,.65,.3,1)'},
      {offset:.896,opacity:1,transform:'perspective(1200px) rotateY(-3deg) scale(1.018)'},
      {opacity:1,transform:full}
    ]],
    [$('viewerMusic'),controls],
    [$('viewerClose'),controls],
    [document.querySelector('.viewControls'),controls],
    [$('shade'),[{opacity:0},{opacity:1,offset:.48},{opacity:1}]]
  ];
  const dust=document.createElement('div');
  dust.className='dust';
  dust.setAttribute('aria-hidden','true');
  if(!reduced && Element.prototype.animate){
    // The particles emerge from the moving star and slow as they drift beyond the card.
    for(let j=0;j<25;j++){
      const grain=document.createElement('i'),spark=j%4===0;
      if(spark)grain.className='spark';
      const f=j/25,angle=j*2.39996323;
      const range=size*(.36+.31*(.5+.5*Math.sin(1.79*j)));
      const dx=range*Math.cos(angle),dy=range*Math.sin(angle);
      const w=(spark?12:3)+Math.cos(j*3.32)*(spark?3.45:1.2);
      const at=(x,y,scale)=>'translate3d('+(x-w/2)+'px,'+(y-w/2)+'px,0) scale('+scale+')';
      const emit=.18+.81*f;
      const x0=offset.x+(x-offset.x)*emit,y0=offset.y+(y-offset.y)*emit;
      const a=.02+f*.28,b=.61+f*.382;
      grain.style.width=grain.style.height=w+'px';
      dust.append(grain);
      animations.push([grain,[
        {offset:0,opacity:0,transform:at(offset.x,offset.y,0)},
        {offset:a,opacity:0,transform:at(x0+dx*.1,y0+dy*.1,.05)},
        {offset:a+.125,opacity:spark?.98:.86,transform:at(x0+dx*.58,y0+dy*.46,1),easing:'ease-out'},
        {offset:b,opacity:0,transform:at(x0+dx*1.3,y0+dy*1.3+size*.17,.15)},
        {offset:1,opacity:0,transform:at(x,y,0)}
      ]])
    }
    $('viewer').append(dust);
  }
  try{await playTimelines(animations,closing?516:809,closing)}
  finally{star.hidden=true;dust.remove()}
}
// A tap on Close near the end of a swipe should still close the photo,
// even when the new image is being decoded on a slower phone.
let closingPrint=false,closeRequested=false;
function endTurn(){
  state.lock=false;
  const close=closeRequested;
  closeRequested=false;
  if(close&&state.dialog==='viewer')foldPrint()
}
async function openPrint(index,animate){
  if(state.lock||state.busy)return;
  state.lock=true;
  try{
    $('viewer').style.visibility='hidden';
    panel('viewer','viewerClose');
    if(animate){
      state.scene.hide(sourceIndex);
      music.chime(index);
    }
    await drawMemory(index);
    $('viewer').style.visibility='';
    if(animate)await turnPrint(false);
    $('viewerClose').focus({preventScroll:true});
  }catch(_){
    $('viewer').style.visibility='';
    state.scene.hide(-1);closeDialog();notify('暂时无法显示这张照片')
  }finally{endTurn()}
}
async function foldPrint(){
  if(state.busy||state.dialog!=='viewer'||closingPrint)return;
  if(state.lock){closeRequested=true;return}
  state.lock=closingPrint=true;
  try{await turnPrint(true)}
  finally{
    closingPrint=false;closeRequested=false;
    state.scene.hide(-1);sourceIndex=-1;closeDialog();
    $('printImage').width=$('printImage').height=1;
  }
}
async function changePrint(step){
  if(state.lock||state.dialog!=='viewer')return;
  const sequence=albumSequence();
  if(sequence.length<2)return;
  const next=(sequence.indexOf(state.activeSlot)+step+sequence.length)%sequence.length;
  state.lock=true;
  const card=$('print');
  try {
    const turned='perspective(1080px) rotateY('+(step*-90)+'deg)';
    await playTimelines([[card,[{transform:'perspective(1080px) rotateY(0deg)'},{transform:turned}]]],182);
    card.style.visibility='hidden';
    music.chime(sequence[next]);
    await drawMemory(sequence[next]);
    card.style.visibility='';
    await playTimelines([[card,[{transform:'perspective(1080px) rotateY('+(step*90)+'deg)'},{transform:'perspective(1080px) rotateY(0deg)'}]]],241);
  }catch(_){notify('无法打开这张照片')}
  finally{card.style.visibility='';endTurn()}
}
function bindPrintButton(id,handler){
  const button=$(id);
  button.onclick=handler;
  let touch;
  button.addEventListener('pointerdown',event=>{
    touch=event.pointerType==='touch'&&event.isPrimary?[event.pointerId,event.clientX,event.clientY]:null
  });
  button.addEventListener('pointercancel',()=>touch=null);
  button.addEventListener('pointerup',event=>{
    const start=touch;touch=null;
    if(!start||start[0]!==event.pointerId)return;
    consumeCompatibilityClick();
    if(Math.hypot(event.clientX-start[1],event.clientY-start[2])<=12)handler()
  })
}
function setupPrint(){
  $('viewerMusic').onclick=music.toggle;
  bindPrintButton('viewerClose',foldPrint);
  bindPrintButton('previous',()=>changePrint(-1));
  bindPrintButton('next',()=>changePrint(1));
  $('pickPhoto').onclick=()=>choosePhoto(state.activeSlot,'viewer');
  $('editPhoto').onclick=()=>{
    if(!state.lock)openEditor(state.activeSlot,state.photos[state.activeSlot],'viewer').catch(()=>notify('无法读取照片'))
  };
  let swipe=null;
  $('print').onpointerdown=e=>{
    if(e.target.closest('button')||state.lock)return;
    swipe={x:e.clientX,y:e.clientY};
    $('print').setPointerCapture(e.pointerId)
  };
  $('print').onpointerup=e=>{
    if(!swipe)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    if(e.pointerType==='touch')consumeCompatibilityClick();
    swipe=null;
    if(Math.abs(dx)>43&&Math.abs(dx)>Math.abs(dy))changePrint(dx>0?-1:1);
    else if(Math.abs(dx)+Math.abs(dy)<10&&state.photos[state.activeSlot])foldPrint()
  };
  $('print').onpointercancel=()=>swipe=null
}

