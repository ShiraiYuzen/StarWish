
// The recipient gets flattened JPEGs, not the editor's uncropped images or settings.
async function makeEdition(asGift){
  const items=[];
  for(const item of state.photos){
    if(!item || !asGift){items.push(item);continue}
    const img=await loadPhoto(item.src);
    const output=document.createElement('canvas');
    paintPhoto(output,img,item,1920);
    const src=output.toDataURL('image/jpeg',.909);
    output.width=output.height=1;
    if(!src.startsWith('data:image/'))throw new Error('Image conversion failed');
    items.push({src,note:item.note,...newCrop()});
    progress('正在制作分享版  '+items.filter(Boolean).length+' / '+photoCount());
    await nextFrame();
  }
  return {
    version:1,mode:asGift?'gift':'editable',
    id:Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join('-'),
    wish:state.wish.trim(),items
  }
}
function standalone(data){
  const encoded=JSON.stringify(data)
    .replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
    .replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  const where=pageSource.indexOf(config.outerHTML);
  if(where<0)throw new Error('Missing template');
  const head=where+config.outerHTML.indexOf('>')+1;
  return new Blob([pageSource.slice(0,head),encoded,pageSource.slice(head)],{type:'text/html;charset=utf-8'})
}
function download(blob,name){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download=name;link.hidden=true;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),90000)
}
// iOS needs a fresh tap to save after asynchronous canvas encoding. Keep
// the actual download link in the active dialog, with a native share option
// only on browsers which report support for an HTML attachment.
let prepared=null;
const iosHint='下载后可在 Safari 的下载列表中找到。下次可用下方的“打开文件”载入保存的相册。';
function clearPrepared(){
  if(prepared){
    const oldURL=prepared.url;
    setTimeout(()=>URL.revokeObjectURL(oldURL),12000);
    prepared=null
  }
  $('savePanel').classList.remove('prepared');
  $('downloadArea').hidden=true;
  $('directLink').removeAttribute('href');
  if(appleTouch)$('saveHelp').textContent=iosHint
}
function prepareDownload(blob,name,gift){
  clearPrepared();
  const file=new File([blob],name,{type:'text/html'});
  const url=URL.createObjectURL(file);
  prepared={url,file,gift};
  const link=$('directLink');
  link.href=url;link.download=name;
  $('downloadName').textContent=(gift?'分享版':'可编辑版')+'已准备好';
  $('downloadInfo').textContent='HTML 文件 · '+(file.size/1048576).toFixed(1)+' MB';
  let can=false;
  try{can=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch(_){}
  $('shareNative').hidden=!can;
  $('savePanel').classList.add('prepared');
  $('downloadArea').hidden=false;
  $('saveHelp').textContent=gift?'请把下载的文件发给朋友。iPhone 的文件预览可能无法互动，建议在 Safari 里通过网页链接打开。':
    '请将可编辑版存到“文件”，保留照片和裁剪设置。这个版本包含裁剪前的画面，适合自己备份。';
}
function setupOpenAlbum(){
  $('openSaved').hidden=false;
  $('openSaved').onclick=()=>$('savedFile').click();
  $('savedFile').onchange=event=>{
    const file=event.target.files?.[0];event.target.value='';
    if(file)readSavedAlbum(file)
  };
}
function setupAppleSaving(){
  $('makeGift').querySelector('strong').textContent='生成分享版';
  $('makeProject').querySelector('strong').textContent='生成可编辑版';
  $('saveHelp').textContent=iosHint;
  $('newEdition').onclick=clearPrepared;
  $('directLink').onclick=()=>{
    if(!prepared?.gift){needsBackup=false;draftStatus()}
  };
  $('shareNative').onclick=async()=>{
    if(!prepared)return;
    try{await navigator.share({files:[prepared.file]})}
    catch(error){if(error.name!=='AbortError')notify('当前无法直接分享，请先下载文件。')}
  };
  $('layer').addEventListener('close',clearPrepared)
}
async function saveEdition(gift) {
  if(guest || state.busy || (gift&&!photoCount()))return;
  progress(gift?'正在制作分享版':'正在保存可编辑版');
  try {
    const data=await makeEdition(gift);
    const file=standalone(data);
    const prefix=gift?'圣诞快乐·星愿相册':'星愿圣诞树·可编辑版';
    if(appleTouch){prepareDownload(file,prefix+'.html',gift);return}
    download(file,prefix+'.html');
    if(!gift){needsBackup=false;draftStatus()}
    notify((gift?'分享版':'可编辑版')+'已生成 · '+(file.size/1048576).toFixed(1)+' MB',3800)
  }catch(_){notify('未能生成文件，请稍后重试。',3800)}
  finally{progress('')}
}
function savePanel(from) {
  if(viewing())return;
  if(appleTouch)clearPrepared();
  state.fromPanel=from;
  const n=photoCount();
  $('makeGift').disabled=!n;
  $('previewGift').disabled=!n;
  $('summaryCount').textContent=n?'已装入 '+n+' 张照片':'添加照片后即可制作分享版';
  $('returnAlbum').querySelector('span').textContent=n?'管理照片':'添加照片';
  panel('savePanel','cancelSave')
}
function cancelSave(){
  if(state.fromPanel==='album')openAlbum();
  else closeDialog()
}
function previewGift(on){
  if(!on && previewReturn){
    state.photos=previewReturn.photos;
    state.wish=previewReturn.wish;
    previewReturn=null;
  }
  state.preview=on;
  closeDialog();
  updateMain();
  state.scene.reset();
  state.scene.resize()
}
function setupShare() {
  setupOpenAlbum();
  if(appleTouch)setupAppleSaving();
  $('exportButton').onclick=()=>savePanel('scene');
  $('previewGift').onclick=()=>previewGift(true);
  $('exitPreview').onclick=()=>previewGift(false);
  $('returnAlbum').onclick=()=>openAlbum();
  $('makeGift').onclick=()=>saveEdition(true);
  $('makeProject').onclick=()=>saveEdition(false);
  $('cancelSave').onclick=cancelSave;
  $('doneSave').onclick=closeDialog
}


// Quick Look cannot reliably run a downloaded HTML file. Safari can, however,
// select it using Files. Only read the JSON record, never run imported markup.
let previewReturn=null;
async function readSavedAlbum(file){
  if(state.busy||viewing()||state.dialog!=='savePanel')return;
  progress('正在打开相册');
  let data;
  try{
    const source=await file.text();
    const record=source.match(/<script\b[^>]*\bid=["']tree-data["'][^>]*>([\s\S]*?)<\/script\s*>/i);
    if(!record)throw Error();
    const raw=JSON.parse(record[1]);
    if(!['editable','gift'].includes(raw.mode)||!Array.isArray(raw.items)||raw.version!==1||raw.items.length!==count)throw Error();
    data={mode:raw.mode,wish:String(raw.wish||'').slice(0,44),photos:[]};
    for(const item of raw.items){
      if(item===null){data.photos.push(null);continue}
      if(typeof item?.src!=='string'||!item.src.startsWith('data:image/jpeg;base64,'))throw Error();
      const image=await loadPhoto(item.src);
      if(!image.naturalHeight||Math.max(image.naturalWidth,image.naturalHeight)>2048)throw Error();
      image.removeAttribute('src');
      const preset={...newCrop()};
      if(raw.mode==='editable'){
        if(['full','square','landscape','portrait'].includes(item.ratio))preset.ratio=item.ratio;
        if(Number.isInteger(item.turns))preset.turns=clamp(item.turns,0,3);
        if(Number.isFinite(item.zoom))preset.zoom=clamp(item.zoom,1,5);
        for(const axis of ['x','y'])if(Number.isFinite(item[axis]))preset[axis]=clamp(item[axis],0,1)
      }
      data.photos.push({src:item.src,note:String(item.note||'').slice(0,52),...preset});
    }
    if(data.mode==='gift'&&!data.photos.some(Boolean))throw Error();
  }catch(_){
    notify('请选择用星愿圣诞树保存的分享版或可编辑版 HTML 文件。',4200);return
  }finally{progress('')}
  clearPrepared();
  const apply=()=>{state.photos=data.photos;state.wish=data.wish};
  if(data.mode==='gift'){
    previewReturn={photos:state.photos,wish:state.wish};
    apply();previewGift(true);return
  }
  const load=()=>{
    apply();saveDraft();updateMain();openAlbum();
    notify('已载入可编辑版，可以继续修改。');
  };
  if(!photoCount()&&!state.wish)return load();
  $('confirmTitle').textContent='载入可编辑版？';
  $('confirmDetail').textContent='文件里的照片和祝福将替换当前草稿。要保留原来的内容，请先取消并下载可编辑版。';
  $('yesRemove').textContent='替换草稿';
  $('noRemove').onclick=()=>savePanel('scene');
  $('yesRemove').onclick=load;
  panel('confirmPanel','noRemove')
}

