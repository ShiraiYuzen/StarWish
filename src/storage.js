
// Photograph data is independent of the rendering code. Capture the pristine template
// before any user text or transient canvas contents are placed in the page.
const $=id=>document.getElementById(id);
const count=STAR_LAYOUT.length;
const numbered=i=>String(i).padStart(2,'0');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const config=$('tree-data');
const embedded=JSON.parse(config.textContent);
config.textContent='';
const pageSource=embedded.mode==='gift'?'':'<!doctype html>\n'+document.documentElement.outerHTML;
const albumId=embedded.id+'@'+location.pathname;
const guest=embedded.mode==='gift';
const state={
  photos:Array.from({length:count},(_,i)=>embedded.items[i]||null),
  wish:embedded.wish||'',
  preview:false,
  dialog:null,
  lock:false,
  busy:false,
  scene:null,
  snow:!reduced,
  spin:false,
  activeSlot:0,
  fromPanel:null
};
const viewing=()=>guest || state.preview;
const photoCount=()=>state.photos.filter(Boolean).length;
const filledSlots=()=>state.photos.map((photo,i)=>photo?i:-1).filter(i=>i>=0);
const albumSequence=()=>viewing()?filledSlots():Array.from({length:count},(_,i)=>i);
const isActive=i=>!viewing() || i===0 || !!state.photos[i];
function icon(button,name){
  button.querySelector('use').setAttribute('href','#ic-'+name)
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));

let noteTimeout;
function notify(text,duration=2600) {
  const target=$('layer').open?$('layer'):document.body;
  const el=$('notice');
  if(el.parentElement!==target)target.append(el);
  clearTimeout(noteTimeout);
  el.textContent=text;
  el.classList.add('show');
  noteTimeout=setTimeout(()=>el.classList.remove('show'),duration);
}
function progress(text) {
  const busy=Boolean(text);
  state.busy=busy;
  $('busy').hidden=!busy;
  $('progress').textContent=text||'';
  if(state.dialog)$(state.dialog).inert=busy;
  if(busy&&!$('layer').open) {
    $('layer').showModal();
    state.scene?.pause(true)
  }
  if(!busy&&!state.dialog)closeDialog()
}

const panels=['albumPanel','savePanel','editorPanel','confirmPanel','viewer'];
function panel(id,focus) {
  const layer=$('layer');
  $('notice').classList.remove('show');
  if(!state.dialog)state.scene?.pause(true);
  state.dialog=id;
  for(const name of panels){
    $(name).hidden=id!==name;
    $(name).inert=false;
  }
  if(!layer.open)layer.showModal();
  $(id).scrollTop=0;
  if(focus)$(focus).focus({preventScroll:true});
  requestLayout()
}
function closeDialog(){
  if(state.busy)return;
  state.dialog=null;
  state.lock=false;
  $('layer').close();
  for(const name of panels)$(name).hidden=true;
  $('notice').classList.remove('show');
  state.scene?.pause(false)
}

// Drafts live in this browser profile, segregated by the file and by the edition.
// The download/export path remains available in private sessions without IndexedDB.
let database=null;
let changed=false,writing=false,needsBackup=false,localSaved=false;
let draftSequence=0;
function draftStatus(){
  $('draftStatus').textContent=needsBackup?'请下载可编辑版以保留修改':writing?'正保存到本机…':
    localSaved?'草稿已保存在本机':changed?'请保留下载的可编辑版':'照片仅在本机处理';
}
function requestDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('HolidayKeepsake',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('drafts');
    req.onblocked=()=>reject(new Error('Storage blocked'));
    req.onerror=()=>reject(req.error||new Error('Storage unavailable'));
    req.onsuccess=()=>resolve(req.result)
  })
}
function readDraft(db){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('drafts','readonly');
    const store=tx.objectStore('drafts');
    const photos=store.get(albumId);
    const greeting=store.get(['wish',albumId]);
    tx.oncomplete=()=>resolve({record:photos.result,wish:greeting.result});
    tx.onabort=tx.onerror=()=>reject(tx.error)
  })
}
async function restoreDraft(){
  if(guest)return;
  let active=true;
  const open=async()=>{
    try{
      const db=await requestDB();
      const {record,wish}=await readDraft(db);
      if(!active){db.close();return}
      database=db;
      if(record && Array.isArray(record.photos)&&record.photos.length===count){
        state.photos=record.photos;
        state.wish=record.wish||'';
        changed=localSaved=true
      }
      if(typeof wish==='string'){
        state.wish=wish;
        changed=localSaved=true
      }
    }catch(_){}
  };
  await Promise.race([open(),delay(2100)]);
  active=false;
  draftStatus()
}
function saveDraft(onlyWish=false) {
  if(guest)return;
  const token=++draftSequence;
  const savePhotos=!onlyWish||needsBackup||writing&&!localSaved;
  changed=true;
  writing=true;
  draftStatus();
  function end(ok) {
    if(token!==draftSequence)return;
    writing=false;
    const first=!needsBackup;
    localSaved=ok;
    needsBackup=!ok;
    draftStatus();
    if(!ok&&first)notify('本机无法自动保存，请下载可编辑版备份。',4400)
  }
  try{
    const tx=database.transaction('drafts','readwrite');
    tx.oncomplete=()=>end(true);
    tx.onabort=tx.onerror=()=>end(false);
    const store=tx.objectStore('drafts');
    // Typing a wish must not rewrite up to twelve embedded photographs per keystroke.
    if(savePhotos){localSaved=false;store.put({photos:state.photos},albumId)}
    store.put(state.wish,['wish',albumId]);
  }catch(_){end(false)}
}
window.addEventListener('beforeunload',event=>{
  if(needsBackup||writing){
    event.preventDefault();
    event.returnValue=''
  }
});

