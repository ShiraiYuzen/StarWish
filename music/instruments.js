// 雪落星愿 · Web Audio instruments shared by the tree and the WAV renderer.
// The score uses MIDI pitches, normalized velocity v and a stereo pan in [-1,1].
function createChristmasEnsemble(ctx,output){
  // 总音量。默认 1.5，调低到 1.0 可以让背景更轻。
  const masterLevel=1.5;
  const mix=ctx.createGain(),hall=ctx.createConvolver(),wet=ctx.createGain();
  const highpass=ctx.createBiquadFilter(),ceiling=ctx.createDynamicsCompressor();
  mix.gain.value=masterLevel;
  highpass.type='highpass';highpass.frequency.value=42;highpass.Q.value=.52;
  ceiling.threshold.value=-11;ceiling.knee.value=10;ceiling.ratio.value=3.2;
  ceiling.attack.value=.003;ceiling.release.value=.24;
  mix.connect(highpass).connect(ceiling).connect(output);
  mix.connect(hall).connect(wet).connect(highpass);
  wet.gain.value=.265;

  // A small wood-lined hall, with independent early reflections on each side.
  let seed=966825;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  const rate=ctx.sampleRate;
  const impulse=ctx.createBuffer(2,Math.floor(rate*1.88),rate);
  for(let side=0;side<2;side++){
    const data=impulse.getChannelData(side);
    const early=side?[.024,.038,.045,.068,.095,.122]:[.018,.032,.051,.063,.086,.117];
    let smooth=0,low=0,energy=0;
    for(let i=Math.floor(.036*rate);i<data.length;i++){
      const t=i/rate-.036;
      smooth+=.43*(noise()-smooth);low+=.066*(smooth-low);
      const sample=(smooth-.7*low)*Math.min(1,t*34)*Math.exp(-3.92*t);
      data[i]=sample;energy+=sample*sample
    }
    const scale=.90/Math.sqrt(energy);
    for(let i=0;i<data.length;i++)data[i]*=scale;
    early.forEach((t,j)=>{data[Math.floor(rate*t)]+=[.41,.26,-.23,.21,-.15,.11][j]})
  }
  hall.normalize=false;hall.buffer=impulse;

  // The hammer and the keys share a very short, filtered felt noise.
  const felt=ctx.createBuffer(1,Math.ceil(rate*.045),rate);
  const feltData=felt.getChannelData(0);
  let smooth=0;
  for(let j=0;j<feltData.length;j++){
    smooth+=.31*(noise()-smooth);
    feltData[j]=smooth*Math.exp(-150*j/rate)*Math.min(1,j*720/rate);
  }
  function wave(harmonics){
    const im=new Float32Array([0,...harmonics]);
    return ctx.createPeriodicWave(new Float32Array(im.length),im,{disableNormalization:true})
  }
  const wood=wave([1,.29,.104,.044,.025,.008]);
  const feltStrike=wave([0,.4,.52,.235,.202,.126,.104,.091,.031,.046,.02]);
  const pluck=wave([1,.39,.17,.072,.055,.032,.015,.008]);
  const arco=wave([.87,.46,.205,.22,.127,.104,.086,.042,.027,.025,.011,.006]);
  const bass=wave([.93,.52,.27,.17,.074,.047,.024,.012]);
  // 从左至右为钢琴、钢片琴、竖琴、弦乐、低音。
  const volumes=[.12,.105,.087,.036,.092];
  function voice(bus,when,wave,hz,volume,attack,points,detune=0){
    const osc=ctx.createOscillator(),amp=ctx.createGain();
    if(wave)osc.setPeriodicWave(wave);
    osc.frequency.value=hz;osc.detune.value=detune;
    const envelope=amp.gain;
    envelope.setValueAtTime(0,when);
    envelope.linearRampToValueAtTime(volume,when+attack);
    for(const [time,level] of points){
      envelope.exponentialRampToValueAtTime(Math.max(.000001,volume*level),when+time)
    }
    const end=when+points[points.length-1][0];
    envelope.linearRampToValueAtTime(0,end+.02);
    osc.connect(amp).connect(bus);
    osc.start(when);osc.stop(end+.028);
    return osc
  }
  function tap(bus,when,gain,speed){
    const hit=ctx.createBufferSource(),level=ctx.createGain();
    hit.buffer=felt;hit.playbackRate.value=speed;level.gain.value=gain;
    hit.connect(level).connect(bus);hit.start(when)
  }
  function play(note,when){
    const {part,pitch,v}=note;
    const f=440*Math.pow(2,(pitch-69)/12),d=Math.max(.115,note.duration);
    const pan=ctx.createStereoPanner?.()||ctx.createGain();
    if(pan.pan)pan.pan.value=note.pan||0;
    pan.connect(mix);
    const a=volumes[part]*v;
    switch(part){
      case 0:{
        // Two gently stretched piano strings. Upper partials die away first.
        const halfLife=1.05*Math.pow(2,(64-pitch)/37);
        const level=.61*Math.pow(.5,(d-.1)/halfLife);
        const decay=[[.082,.61],[d,level],[d+.21,level*.31],[d+.95,.00048]];
        voice(pan,when,wood,f,a*.73,.005,decay,-.82);
        voice(pan,when+.0011,wood,f,a*.32,.007,decay,1.82);
        voice(pan,when,feltStrike,f*1.002,a*(.23+v*.36),.003,[[.048,.44],[.27,.066],[.67,.00024]]);
        tap(pan,when,a*.117,.94+(pitch-60)*.012);
        break
      }
      case 1:{
        // Struck metal bars. A soft lower mode keeps the sparkle round.
        const ring=Math.min(4.35,1.93+.61*d);
        voice(pan,when,null,f,a,.006,[[.10,.64],[ring*.45,.111],[ring,.00072]]);
        voice(pan,when,null,f*2.003,a*.195,.004,[[.14,.33],[1.26,.0004]]);
        voice(pan,when,null,f*3.985,a*.115,.002,[[.082,.28],[.69,.0004]]);
        voice(pan,when,null,f*5.437,a*.048,.002,[[.06,.18],[.46,.0006]]);
        break
      }
      case 2:{
        const tail=Math.min(2.54,1.19+.6*d);
        voice(pan,when,pluck,f,a,.006,[[.071,.61],[tail*.39,.12],[tail,.00045]]);
        voice(pan,when,null,f*2.008,a*.24,.004,[[.12,.21],[.67,.00035]]);
        tap(pan,when,a*.153,1.32);
        break
      }
      case 3:{
        // Slow bows, slightly different intonation and vibrato on each desk.
        const rise=Math.min(.48,d*.29);
        const bow=[[d*.73,.84],[d,.59],[d+.41,.14],[d+.98,.0003]];
        for(const side of [-1,1]){
          const string=voice(pan,when,arco,f,a*.57,rise,bow,side*4);
          const period=1/(4.35+(pitch%7)*.08+side*.21);
          for(let i=0;i*period*.5<d+.42;i++){
            const t=i*period*.5;
            string.detune.linearRampToValueAtTime(side*(3.8+(i%2?1:-1)*Math.min(3.8,t*6.5)),when+t)
          }
        }
        break
      }
      case 4:{
        voice(pan,when,bass,f,a,.046,[[.095,.92],[d,.59],[d+.36,.096],[d+.84,.00045]]);
        voice(pan,when,pluck,f*2,a*.215,.014,[[.24,.34],[.82,.00045]]);
        break
      }
    }
  }
  function chime(pitch,when,pan){
    play({part:1,pitch,duration:.48,v:.22,pan},when);
    play({part:2,pitch:pitch-12,duration:.38,v:.18,pan:-pan},when+.135)
  }
  return {play,chime}
}

