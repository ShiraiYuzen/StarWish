
// One stable position per ornament, including the four that face the back.
let reordering=false, swapFrom=-1, thumbnailGeneration=0;
const thumbCache=new WeakMap();
async function drawThumb(button,item,token) {
  try {
    if(thumbCache.has(item)){
      button.prepend(thumbCache.get(item));return
    }
    const image=await loadPhoto(item.src);
    if(token!==thumbnailGeneration)return;
    const canvas=document.createElement('canvas');
    paintPhoto(canvas,image,item,350);
    thumbCache.set(item,canvas);
    button.prepend(canvas)
  }catch(_){button.title='照片无法读取，请更换'}
}
function refreshGrid(){
  const token=++thumbnailGeneration,total=photoCount(),queue=[];
  $('total').textContent=total+' / '+count;
  $('multiButton').disabled=total===count||reordering;
  $('clearAlbum').hidden=reordering||!(total||state.wish);
  $('reorderButton').disabled=!total;
  $('reorderButton').setAttribute('aria-pressed',String(reordering));
  $('reorderButton').lastChild.nodeValue=reordering?'完成调整':'调整顺序';
  $('albumHelp').textContent=reordering?(swapFrom<0?'先选一张照片，再点目标位置即可交换。':'已选第 '+(swapFrom+1)+' 颗星，点击目标位置。'):'点击空位添加照片，点击已有照片可编辑。';
  const grid=$('grid');
  grid.classList.toggle('swapping',reordering);
  grid.replaceChildren();
  for(let i=0;i<count;i++){
    const button=document.createElement('button'),item=state.photos[i];
    button.type='button';button.dataset.slot=i;
    button.className='slot'+(item?' filled':'')+(i===swapFrom?' picked':'');
    const label=(i===0?'树顶':i>7?'背面':'');
    const name='第 '+(i+1)+' 颗星'+(label?'，'+label:'');
    const act=item?(reordering?'交换位置':'编辑照片'):(reordering?'移到这里':'添加照片');
    button.title=name+' · '+act;
    button.setAttribute('aria-label',name+'，'+act);
    const tag=document.createElement('strong');tag.textContent=numbered(i+1);
    if(label){const sub=document.createElement('small');sub.textContent=label;tag.append(sub)}
    const mark=$(item?'editPhoto':'plus').querySelector('svg').cloneNode(true);
    button.append(tag,mark);
    if(item)queue.push([button,item]);
    button.onclick=()=>slotAction(i);
    grid.append(button)
  }
  // Decode two at a time on a full album. Unchanged thumbnails are reused.
  async function renderQueue(){
    while(queue.length&&token===thumbnailGeneration)await drawThumb(...queue.shift(),token);
  }
  renderQueue();renderQueue();
}
function openAlbum(focusSlot) {
  if(viewing())return;
  reordering=false;swapFrom=-1;
  refreshGrid();
  $('wishInput').value=state.wish;
  $('wishLength').value=state.wish.length+' / 44';
  draftStatus();
  panel('albumPanel',photoCount()===count?'closeAlbum':'multiButton');
  if(Number.isInteger(focusSlot))$('grid').children[focusSlot].focus({preventScroll:true});
}
async function slotAction(index) {
  if(state.busy)return;
  const photos=state.photos;
  if(reordering){
    if(swapFrom<0) {
      if(!photos[index]){notify('请先选择一张已有照片');return}
      swapFrom=index;
    } else {
      if(swapFrom!==index){
        [photos[index],photos[swapFrom]]=[photos[swapFrom],photos[index]];
        saveDraft();updateMain()
      }
      swapFrom=-1;
    }
    refreshGrid();$('grid').children[index].focus({preventScroll:true});return
  }
  if(!photos[index])choosePhoto(index,'album');
  else {
    try{await openEditor(index,photos[index],'album')}
    catch(_){notify('这张照片无法打开，请换一张。')}
  }
}
async function importMany(files){
  if(!files.length||state.busy||viewing())return;
  if(state.dialog!=='albumPanel')openAlbum();
  reordering=false;swapFrom=-1;
  const empty=state.photos.map((item,i)=>item===null?i:-1).filter(i=>i>=0);
  if(!empty.length){notify('星星已经装满，点击已有照片即可更换');return}
  let saved=0,bad=0,unread=0;
  progress('正在准备照片');
  try{
    for(const file of files){
      if(saved>=empty.length){unread++;continue}
      progress('正在添加照片  '+(saved+1)+' / '+Math.min(empty.length,files.length));
      await nextFrame();
      try{
        const item=await normalizeFile(file);
        state.photos[empty[saved]]=item;
        saved++;
      }catch(_){bad++}
    }
    if(saved){saveDraft();updateMain()}
    refreshGrid();
  }finally{progress('')}
  let summary=saved?'已添加 '+saved+' 张照片':'请选择 JPG、PNG 或 WebP 照片';
  if(bad&&saved)summary+='，'+bad+' 张无法读取';
  if(unread)summary+='，已满，跳过 '+unread+' 张';
  notify(summary,3200)
}
function setupAlbum(){
  $('albumButton').onclick=()=>openAlbum();
  $('closeAlbum').onclick=closeDialog;
  $('clearAlbum').onclick=()=>confirmRemoval(true);
  $('multiButton').onclick=()=>$('chooseMany').click();
  $('chooseMany').onchange=e=>{
    const files=Array.from(e.target.files||[]);
    e.target.value='';
    importMany(files)
  };
  $('reorderButton').onclick=()=>{
    reordering=!reordering;swapFrom=-1;
    refreshGrid()
  };
  $('wishInput').oninput=()=>{
    state.wish=$('wishInput').value;
    $('clearAlbum').hidden=reordering||!(photoCount()||state.wish);
    $('wishLength').value=state.wish.length+' / 44';
    saveDraft(true)
  };
  $('albumExport').onclick=()=>savePanel('album');

  const drop=$('fileDrop');
  const fileDrag=e=>e.dataTransfer?.types.includes('Files');
  function dismissDrop(){drop.hidden=true}
  document.addEventListener('dragover',e=>{
    if(!fileDrag(e))return;
    e.preventDefault();
    if(viewing()||state.busy||state.lock||state.dialog&&!['viewer','albumPanel','editorPanel'].includes(state.dialog))return;
    if(state.dialog===null)drop.hidden=false;
    e.dataTransfer.dropEffect='copy'
  });
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)dismissDrop()});
  document.addEventListener('drop',e=>{
    e.preventDefault();dismissDrop();
    if(viewing()||state.busy||state.lock)return;
    const files=Array.from(e.dataTransfer?.files||[]);
    if(!files.length)return;
    if(state.dialog==='editorPanel')return preparePhoto(files[0],edit.index,'replace');
    if(state.dialog==='viewer')return preparePhoto(files[0],state.activeSlot,'viewer');
    if(state.dialog&&state.dialog!=='albumPanel')return;
    const hit=state.dialog===null?hitTest(e.clientX,e.clientY):Number(e.target.closest('[data-slot]')?.dataset.slot??-1);
    if(files.length===1&&hit!==-1)return preparePhoto(files[0],hit,state.dialog?'album':'tree');
    importMany(files)
  })
}

