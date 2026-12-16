// Desktop audio bounce. This file is not loaded by the phone or the tree.
async function renderChristmas(score){
  const Render=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!Render)throw Error('请使用较新版本的 Safari 或 Chrome。');
  const rate=44100,ctx=new Render(2,Math.ceil((score.duration+1.25)*rate),rate);
  const ensemble=createChristmasEnsemble(ctx,ctx.destination);
  for(const note of score.notes)ensemble.play(note,note.time+.045);
  return ctx.startRendering()
}
function wavFile(audio){
  const samples=audio.length,bytes=samples*4;
  const block=new ArrayBuffer(44+bytes),view=new DataView(block);
  const tag=(p,name)=>{for(const c of name)view.setUint8(p++,c.charCodeAt(0))};
  const long=(p,v)=>view.setUint32(p,v,true),short=(p,v)=>view.setUint16(p,v,true);
  tag(0,'RIFF');long(4,36+bytes);tag(8,'WAVE');tag(12,'fmt ');long(16,16);short(20,1);
  short(22,2);long(24,audio.sampleRate);long(28,audio.sampleRate*4);
  short(32,4);short(34,16);tag(36,'data');long(40,bytes);
  for(let ch=0;ch<2;ch++){
    const data=audio.getChannelData(ch);
    for(let j=0;j<samples;j++){
      const v=Math.min(1,Math.max(-1,data[j]));
      view.setInt16(44+ch*2+j*4,Math.round(v*(v<0?32768:32767)),true)
    }
  }
  return new Blob([block],{type:'audio/wav'})
}
function waveform(buffer,canvas){
  const w=canvas.width,h=canvas.height,g=canvas.getContext('2d');
  g.clearRect(0,0,w,h);
  const data=buffer.getChannelData(0),step=data.length*6/w;
  g.fillStyle='#e9cc95';
  for(let x=0;x<w;x+=6){
    const start=Math.floor(x/6*step);
    let peak=0;
    for(let i=start;i<start+step&&i<data.length;i+=4)peak=Math.max(peak,Math.abs(data[i]));
    const size=Math.min(1,peak*2.4);
    g.fillRect(x,(h-h*size)/2,3.5,Math.max(h*size,2))
  }
}

