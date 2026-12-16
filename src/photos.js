
// Normalize the input image once, with EXIF orientation applied by the browser.
// Only normalized pixels, never the file name or the original metadata, are saved.
function loadPhoto(src) {
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>image.naturalWidth&&image.naturalHeight?resolve(image):reject(new Error('Empty image'));
    image.onerror=()=>reject(new Error('Unsupported image'));
    image.src=src;
  })
}
function newCrop(){
  return {turns:0,ratio:'full',zoom:1,x:.5,y:.5};
}
function imageFile(file) {
  return file && (file.type.startsWith('image/')||/\.(jpg|jpeg|png|webp|heic|heif|bmp|gif|avif|jfif)$/i.test(file.name))
    && file.type!=='image/svg+xml' && !/\.svgz?$/i.test(file.name)
}
async function normalizeFile(file) {
  if(!imageFile(file))throw new Error('Unsupported format');
  const link=URL.createObjectURL(file);
  let image,scratch;
  try{
    image=await loadPhoto(link);
    const scale=Math.min(1,2048/Math.max(image.naturalWidth,image.naturalHeight));
    scratch=document.createElement('canvas');
    scratch.width=Math.max(1,Math.round(image.naturalWidth*scale));
    scratch.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=scratch.getContext('2d');
    ctx.fillStyle='#fffaf0';
    ctx.fillRect(0,0,scratch.width,scratch.height);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,scratch.width,scratch.height);
    const src=scratch.toDataURL('image/jpeg',.91);
    if(!src.startsWith('data:image/'))throw new Error('Conversion failed');
    return {src,note:'',...newCrop()}
  }finally{
    if(scratch)scratch.width=scratch.height=1;
    if(image)image.removeAttribute('src');
    URL.revokeObjectURL(link)
  }
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ratios={portrait:3/4,landscape:4/3,square:1};
// Crop position is stored in normalized, upright image coordinates. The editor,
// thumbnail, print and exported postcard all use exactly this same transform.
function cropRegion(image,item) {
  const flipped=item.turns%2;
  const w=flipped?image.naturalHeight:image.naturalWidth;
  const h=flipped?image.naturalWidth:image.naturalHeight;
  const ratio=ratios[item.ratio]||w/h;
  const cw=Math.min(w,h*ratio)/item.zoom;
  const ch=cw/ratio;
  const x=clamp(item.x*w,cw/2,w-cw/2),y=clamp(item.y*h,ch/2,h-ch/2);
  return {w,h,x,y,cw,ch,ratio}
}
function paintPhoto(canvas,image,item,longEdge) {
  const area=cropRegion(image,item);
  const {cw,ch,w,h,x,y}=area;
  const factor=Math.min(1,longEdge/Math.max(cw,ch));
  const W=Math.max(1,Math.round(cw*factor)),H=Math.max(1,Math.round(ch*factor));
  if(canvas.width!==W)canvas.width=W;
  if(canvas.height!==H)canvas.height=H;
  const ctx=canvas.getContext('2d');
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#fff7e3';
  ctx.fillRect(0,0,W,H);
  ctx.scale(W/cw,H/ch);
  ctx.translate((w+cw)/2-x,(h+ch)/2-y);
  ctx.rotate(item.turns*Math.PI/2);
  ctx.drawImage(image,-image.naturalWidth*.5,-image.naturalHeight*.5);
  ctx.restore();
  return area
}

let edit=null,chooseAction=null;
async function openEditor(index,item,back) {
  if(guest||!item)return;
  const picture=await loadPhoto(item.src);
  edit={index,item:{...item},picture,back,pointers:new Map()};
  $('editName').textContent='第 '+numbered(index+1)+' 颗星';
  $('caption').value=item.note;
  $('captionLength').value=item.note.length+' / 52';
  $('deletePhoto').hidden=!state.photos[index];
  panel('editorPanel','cancelEdit');
  updateCrop()
}
function updateCrop() {
  if(!edit||state.dialog!=='editorPanel')return;
  const {item,picture}=edit;
  const target=$('crop');
  const {x,y,w,h,ratio}=paintPhoto(target,picture,item,1100);
  item.x=x/w;item.y=y/h;
  const area=$('cropArea');
  const cw=Math.min(area.clientWidth,area.clientHeight*ratio);
  target.style.width=cw+'px';target.style.height=cw/ratio+'px';
  $('photoScale').value=item.zoom;
  $('minus').disabled=item.zoom<=1;
  $('plus').disabled=item.zoom>=5;
  for (const button of $('ratios').children)button.setAttribute('aria-pressed',String(button.dataset.ratio===item.ratio));
}
function zoomCrop(value,anchorX=.5,anchorY=.5) {
  const {item,picture}=edit;
  const old=cropRegion(picture,item);
  item.zoom=clamp(value,1,5);
  const next=cropRegion(picture,item);
  item.x+=(old.cw-next.cw)*(anchorX-.5)/old.w;
  item.y+=(old.ch-next.ch)*(anchorY-.5)/old.h;
  updateCrop()
}
function translatePhoto(dx,dy) {
  const {item,picture}=edit;
  const region=cropRegion(picture,item), rect=$('crop').getBoundingClientRect();
  item.x-=dx/rect.width*region.cw/region.w;
  item.y-=dy/rect.height*region.ch/region.h;
  updateCrop()
}
function pointerInfo() {
  const [a,b]=[...edit.pointers.values()];
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,d:0}
}
function confirmRemoval(all=false){
  $('confirmTitle').textContent=all?'清空相册？':'移除这张照片？';
  $('confirmDetail').textContent=all?
    '将清除当前草稿中的所有照片和祝福。要保留它们，请先下载可编辑版。已下载的文件和原始照片不受影响。':
    '这颗星星会空出来，原始文件仍保留在你的设备上。';
  $('yesRemove').textContent=all?'确认清空':'移除';
  $('noRemove').onclick=()=>{
    if(all)return openAlbum();
    panel('editorPanel','deletePhoto');updateCrop()
  };
  $('yesRemove').onclick=()=>{
    if(all){
      state.photos.fill(null);
      state.wish='';
      saveDraft();updateMain();openAlbum();
      notify('相册已清空')
    } else {
      state.photos[edit.index]=null;finishEdit(true)
    }
  };
  panel('confirmPanel','noRemove')
}
function setupCrop() {
  const target=$('crop');
  target.onpointerdown=event=>{
    if(!edit || edit.pointers.size>=2)return;
    target.setPointerCapture(event.pointerId);
    edit.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    $('cropArea').classList.add('busyDrag')
  };
  target.onpointermove=event=>{
    if(!edit?.pointers.has(event.pointerId))return;
    const start=pointerInfo();
    edit.pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    const end=pointerInfo();
    if(start.d>3&&end.d>3) {
      const b=target.getBoundingClientRect();
      zoomCrop(edit.item.zoom*end.d/start.d,(start.x-b.x)/b.width,(start.y-b.y)/b.height)
    }
    translatePhoto(end.x-start.x,end.y-start.y)
  };
  target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
    edit?.pointers.delete(e.pointerId);
    if(!edit?.pointers.size)$('cropArea').classList.remove('busyDrag')
  };
  target.addEventListener('wheel',event=>{
    event.preventDefault();
    const rect=target.getBoundingClientRect();
    zoomCrop(edit.item.zoom*Math.exp(-event.deltaY*.0014),(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height);
  },{passive:false});
  $('photoScale').oninput=()=>zoomCrop(Number($('photoScale').value));
  $('minus').onclick=()=>zoomCrop(edit.item.zoom/1.17);
  $('plus').onclick=()=>zoomCrop(edit.item.zoom*1.17);
  $('turn').onclick=()=>{
    const item=edit.item;
    item.turns=(item.turns+1)%4;
    [item.x,item.y]=[1-item.y,item.x];
    updateCrop()
  };
  $('restore').onclick=()=>{Object.assign(edit.item,newCrop());updateCrop()};
  $('ratios').onclick=e=>{
    const button=e.target.closest('[data-ratio]');
    if(!button)return;
    edit.item.ratio=button.dataset.ratio;
    edit.item.zoom=1;edit.item.x=.5;edit.item.y=.5;
    updateCrop()
  };
  $('caption').oninput=()=>{
    edit.item.note=$('caption').value;
    $('captionLength').value=edit.item.note.length+' / 52';
  };
  $('savePhoto').onclick=()=>{
    edit.item.note=$('caption').value.trim();
    state.photos[edit.index]=edit.item;
    finishEdit(true)
  };
  $('cancelEdit').onclick=()=>finishEdit(false);
  $('changePhoto').onclick=()=>choosePhoto(edit.index,'replace');
  $('deletePhoto').onclick=()=>confirmRemoval(false);
  $('chooseOne').onchange=e=>{
    const file=e.target.files?.[0];
    if(file&&chooseAction)preparePhoto(file,chooseAction.index,chooseAction.source);
    e.target.value=''
  }
}
function choosePhoto(index,source){
  if(viewing()||state.lock||state.busy)return;
  chooseAction={index,source};
  $('chooseOne').click()
}
async function preparePhoto(file,index,source){
  if(state.busy||viewing())return;
  progress('正在读取照片');
  try {
    const item=await normalizeFile(file);
    if(source==='replace'&&edit){
      const picture=await loadPhoto(item.src);
      item.note=edit.item.note;
      edit.item=item;edit.picture=picture;updateCrop()
    }else{
      await openEditor(index,item,source)
    }
  }catch(_){notify('无法读取这张照片，请换用 JPG、PNG 或 WebP。',4200)}
  finally{progress('')}
}
async function finishEdit(changedPhoto) {
  if(!edit||state.busy)return;
  const {back,index}=edit;
  edit.picture.removeAttribute('src');
  $('crop').width=$('crop').height=1;
  edit=null;
  if(changedPhoto){saveDraft();updateMain()}
  if(back==='album'){
    openAlbum(index)
  }else if(back==='viewer'){
    await openPrint(index,false)
  }else if(changedPhoto){
    closeDialog();
    if(state.photos[index])notify('照片已放入第 '+(index+1)+' 颗星')
  }else closeDialog()
}

