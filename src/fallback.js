
// Offline alternate display for devices where the browser cannot create WebGL 2.
// Both transparent views and their projections were captured from this scene.
async function createPostcardScene(options) {
  const points=__COORDS__;
  const backdrop=$('backdrop2D'),sky=$('panorama'),viewport=$('viewport');
  let side=0,hidden=-1,hover=-1,gesture=null;
  const figures=await Promise.all(['__FRONT__','__BACK__'].map(loadPhoto));
  $('winter').hidden=true;
  backdrop.hidden=false;
  backdrop.setAttribute('aria-hidden','true');
  backdrop.classList.add('postcardView');
  backdrop.style.backgroundImage='linear-gradient(0deg,#142846 var(--edge),transparent calc(var(--edge) + 12%),transparent 82%,#030f202b), url("'+sky.src+'")';
  const snow=document.createElement('div');
  snow.className='snowCurtain';
  for(let i=0;i<86;i++){
    const dot=document.createElement('i');
    const s=.85+Math.random()**2*4;
    dot.style.cssText='width:'+s+'px;height:'+s+'px;left:'+Math.random()*100+'%;opacity:'+(.14+Math.random()*.69)+';animation-delay:-'+Math.random()*30+'s;animation-duration:'+(7+Math.random()*22)+'s';
    snow.append(dot);
  }
  for(const img of figures) {
    img.className='cutout';
    img.alt='';img.draggable=false;
    backdrop.append(img)
  }
  const gems=STAR_LAYOUT.map((layout,i)=>{
    const gem=document.createElement('div');
    gem.className='brightStar';
    gem.innerHTML=starIllustration();
    gem.style.setProperty('--angle',(-layout[3])+'deg');
    gem.style.setProperty('--delay',(-i*1.67)+'s');
    backdrop.append(gem);
    return gem
  });
  backdrop.append(snow);
  const change=$('autoButton');
  change.removeAttribute('aria-pressed');
  change.onclick=()=>show(1-side);
  $('homeButton').hidden=true;
  $('tips').textContent='轻量视图 · 左右滑动切换正反面';
  function show(which){
    if(which===side)return;
    side=which;
    refresh();
    if(!options.reduced&&figures[side].animate)figures[side].animate([
      {opacity:.28},{opacity:1}
    ],{duration:350})
  }
  function refresh(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    const {cx,cy,size}=options.framing(w,h);
    const height=h/size;
    const crop=clamp(.615*w/h,.42,1);
    const factor=clamp((w/h-1)/.42,0,1);
    const width=crop+(1-crop)*factor*factor*(3-2*factor);
    const horizon=cy+.31/size;
    const scale=Math.min(1.12,horizon/.766);
    backdrop.style.setProperty('--edge',Math.max(0,100-scale*100)+'%');
    backdrop.style.backgroundColor='#142846';
    backdrop.style.backgroundRepeat='no-repeat';
    backdrop.style.backgroundSize='100% 100%, '+100/width+'% '+100*scale+'%';
    backdrop.style.backgroundPosition='center, '+(w/h<1.1?65:50)+'% 0%';
    for(let i=0;i<figures.length;i++){
      const el=figures[i];el.hidden=side!==i;
      el.style.height=height+'px';
      el.style.left=(cx*w-height*.55)+'px';
      el.style.top=(cy*h-height*.48)+'px'
    }
    change.title=side?'查看正面':'查看背面';
    change.setAttribute('aria-label',change.title);
    change.querySelector('span').textContent=change.title;
    options.onProjection(points[side].map((at,index)=>{
      const active=!!at&&options.isActive(index);
      const gem=gems[index];
      gem.hidden=!active||hidden===index;
      if(!active)return {x:0,y:0,r:0,visible:false};
      const x=cx*w+at[0]*height,y=cy*h+at[1]*height,r=at[2]*height;
      gem.style.left=x+'px';gem.style.top=y+'px';
      gem.style.width=gem.style.height=(2*r)+'px';
      return {x,y,r,visible:true}
    }))
  }
  viewport.addEventListener('pointerdown',e=>{
    gesture=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null;
    if(gesture)viewport.setPointerCapture(e.pointerId)
  });
  viewport.addEventListener('pointerup',e=>{
    if(gesture&&Math.abs(e.clientX-gesture[0])>Math.max(48,Math.abs(e.clientY-gesture[1])*1.4))show(1-side);
    gesture=null
  });
  viewport.addEventListener('pointercancel',()=>gesture=null);
  refresh();
  return {
    resize:refresh,refresh,reset(){show(0)},
    spin(){},zoom(){},pause(value){backdrop.classList.toggle('still',value)},
    hover(index){
      if(hover===index)return;
      if(gems[hover])gems[hover].classList.remove('hot');
      if(gems[index])gems[index].classList.add('hot');
      hover=index
    },
    snow(value){snow.hidden=!value},
    hide(index){hidden=index;refresh()},
    dispose(){backdrop.replaceChildren()}
  }
}
