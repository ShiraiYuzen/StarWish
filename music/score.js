// 雪落星愿 · Instrumental Christmas medley. No samples or recorded vocals.
// Meter 3/4. In each melody array, each pair is [MIDI pitch, eighth notes].
// C4 is 60. Silent Night groups two triple bars into a single long phrase.
function christmasScore(){
  const parts=['Piano','Celesta','Harp','Strings','Bass'];
  const notes=[],bars=[],markers=[],harmony=[];
  let beat=0,seconds=0,rand=852743;
  const random=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
  function mark(title){markers.push({beat,time:seconds,title})}
  function bar(bpm){
    bars.push({beat,time:seconds,bpm});
    beat+=3;seconds+=180/bpm
  }
  function timeAt(b){
    const ref=bars[Math.max(0,Math.min(bars.length-1,Math.floor(b/3)))];
    return ref.time+(b-ref.beat)*60/ref.bpm
  }
  // Bass note, broken chord (four tones), sustained string voicing.
  const voicings={
    C:[36,[48,55,64,67],[55,60,64]],  C6:[36,[48,55,64,69],[57,60,64]],
    CE:[40,[52,55,60,67],[55,60,64]], CG:[43,[48,55,60,64],[55,60,64]],
    G:[43,[50,55,59,67],[55,59,62]],  G7:[43,[50,55,59,65],[53,59,62]],
    GB:[35,[50,55,62,67],[55,59,62]], Gs:[43,[50,55,60,65],[55,60,65]],
    D:[38,[50,57,62,66],[54,57,62]],  D7:[38,[50,57,60,66],[54,57,60]],
    Am:[33,[45,52,60,64],[52,57,60]], A7:[33,[45,52,61,67],[55,57,61]],
    F:[41,[53,57,60,65],[53,57,60]],  FM:[41,[53,57,60,64],[53,57,60]],
    Dm:[38,[50,57,62,65],[53,57,62]], Dm7:[38,[50,53,60,65],[53,57,60]],
    Em:[40,[52,55,59,64],[52,55,59]], E7:[40,[52,56,59,62],[52,56,62]],
    C7:[36,[48,55,58,64],[52,55,58]], Fm:[41,[53,56,60,65],[53,56,60]]
  };
  function add(part,pitch,b,duration,v,pan=0,loose=.009){
    const start=Math.max(0,b+(random()-.5)*loose*2);
    notes.push({part,pitch,beat:start,length:duration,v:v*(.94+.09*random()),pan})
  }
  function bed(chord,b,mode,velocity){
    const [low,keys,strings]=voicings[chord];
    const soft=mode==='lullaby',ending=mode==='tail';
    const v=velocity;
    const n=bars.length;
    harmony.push({beat:b,chord,tones:strings});
    add(4,low,b,ending?2.72:2.47,.49*v,-.075);
    if(n>1){
      strings.forEach((key,j)=>add(3,key,b+j*.028,2.87,(soft?.55:.43)*v,[-.54,.13,.51][j],.013))
    }
    if(soft || ending){
      const order=ending?[0,1,2,3]:n%4===1?[0,1,3,2,1,2]:[0,1,2,3,2,1];
      order.forEach((index,k)=>{
        const amp=[.55,.34,.375,.37,.30,.28][k]*v;
        add(k%3===1?2:0,keys[index],b+.5*k,1.34,amp,-.26+.082*index,.016);
      });
    }else{
      add(0,keys[0],b,1.65,.51*v,-.29);
      add(2,keys[1],b+.51,.96,.31*v,-.38);
      for(const offset of [1,2]){
        add(0,keys[1],b+offset,.84,.265*v,-.16,.012);
        add(0,keys[2+(offset===2&&n%3===0?1:0)],b+offset+.017,.91,.34*v,.04,.011)
      }
      if(n%2===0)add(2,keys[2],b+2.5,.75,.235*v,.24)
    }
  }
  function lead(melody,b,style,loudness){
    let u=0;
    for(const [pitch,units] of melody){
      const length=units/2,accent=u%6===0?1:u%2===0?.925:.814;
      if(pitch>0){
        const v=accent*loudness;
        add(0,pitch,b+u/2,length*(style==='lullaby'?.994:.91),v,.075,.006);
        if(style==='reprise'||u%2===0||units>=2){
          const high=style==='lullaby'||style==='reprise';
          add(1,pitch+(high?12:0),b+u/2+.019,length+.24,v*(high?.35:.50),.245,.005)
        }
      }
      u+=units
    }
    if(u!==6&&u!==12)throw Error('Score has an incomplete measure at '+b)
  }
  function cascade(at,pitches,level,delta=.245){
    pitches.forEach((n,j)=>add(2,n,at+delta*j,1.16,level*(1-j*.064),-.39+j*.112,.009))
  }

  const wish=[
    ['C',  [[72,2],[72,1],[74,1],[72,1],[71,1]]],
    ['F',  [[69,2],[69,2],[69,2]]],
    ['D7', [[74,2],[74,1],[76,1],[74,1],[72,1]]],
    ['G',  [[71,2],[67,2],[67,2]]],
    ['Am', [[76,2],[76,1],[77,1],[76,1],[74,1]]],
    ['F',  [[72,2],[69,2],[67,1],[67,1]]],
    ['G7', [[69,2],[74,2],[71,2]]],
    ['C',  [[72,4],[67,2]]],
    ['CE', [[72,2],[72,2],[72,2]]],
    ['Em', [[71,4],[71,2]]],
    ['Am', [[72,2],[71,2],[69,1],[67,1]]],
    ['G',  [[67,4],[67,2]]],
    ['Dm7',[[69,2],[69,1],[71,1],[74,1],[71,1]]],
    ['FM', [[72,2],[69,2],[67,1],[67,1]]],
    ['G7', [[69,2],[74,2],[71,2]]],
    ['C',  [[72,6]]]
  ];
  const night=[
    ['C','CE', [[67,3],[69,1],[67,2],[64,6]]],
    ['C','C6', [[67,3],[69,1],[67,2],[64,6]]],
    ['G','G7', [[74,4],[74,2],[71,6]]],
    ['C','C7', [[72,4],[72,2],[67,6]]],
    ['F','Dm7',[[69,4],[69,2],[72,3],[71,1],[69,2]]],
    ['C','CE', [[67,3],[69,1],[67,2],[64,6]]],
    ['F','Dm7',[[69,4],[69,2],[72,3],[71,1],[69,2]]],
    ['C','Am', [[67,3],[69,1],[67,2],[64,6]]],
    ['G','G7', [[74,4],[74,2],[77,3],[74,1],[71,2]]],
    ['C','Am', [[72,6],[76,6]]],
    ['CG','G7',[[72,3],[67,1],[64,2],[67,3],[65,1],[62,2]]],
    ['C','C6', [[60,10],[0,2]]]
  ];
  mark('We Wish You a Merry Christmas');
  bed('C',beat,'tail',.75);
  cascade(.02,[67,72,76,79,84],.51,.315);
  add(1,84,.047,1.35,.34,.32);
  add(0,67,2,1,.91,.105);add(1,79,2.023,1.03,.34,.21);
  bar(95);
  for(const [i,[chord,melody]] of wish.entries()){
    const intensity=[.93,.86,.94,.84,.985,.94,.905,.835,.78,.8,.865,.855,.935,.88,.915,.76][i];
    bed(chord,beat,'waltz',intensity);
    lead(melody,beat,'waltz',intensity);
    if([1,3,9,11].includes(i))cascade(beat+1.48,[[72,77,81],[71,74,79],[71,76,79],[71,74,79]][[1,3,9,11].indexOf(i)],.28,.38);
    if(i===7||i===15)cascade(beat+.58,[76,79,84,88],.32,.36);
    bar([106,105,106,102,106,104,101,96,102,103,104,99,105,102,97,87][i])
  }

  for(const [ch,tempo] of [['FM',91],['G7',83]]){
    bed(ch,beat,'lullaby',.71);
    cascade(beat+.05,ch==='FM'?[81,76,72,69]:[79,74,71,65],.34,.56);
    bar(tempo)
  }

  mark('Silent Night');
  for(const [i,[a,b,mel]] of night.entries()){
    const v=[.83,.785,.89,.83,.895,.80,.935,.85,.99,.95,.855,.74][i];
    const speed=[85,83,87,84,87,84,88,83,88,84,80,75][i];
    bed(a,beat,'lullaby',v*.88);
    lead(mel,beat,'lullaby',v);
    bar(speed);
    bed(b,beat,'lullaby',v*.86);
    if([0,1,2,3,5,7,9].includes(i)){
      const reply=[ [76,79],[72,69],[74,79],[70,67],[],[72,76],[],[76,72],[],[84,81] ][i];
      add(1,reply[0],beat+1.16,.76,.245,-.33);
      add(1,reply[1],beat+2.10,.72,.201,-.29)
    }
    if(i===11)cascade(beat+.04,[64,67,72,79],.345,.48);
    bar(speed-([1,3,5,7,9,11].includes(i)?5:1))
  }
  bed('Gs',beat,'lullaby',.68);
  add(0,67,beat+2,.97,.83,.08);add(1,79,beat+2.01,.91,.34,.22);
  bar(92);
  mark('Christmas reprise');
  for(const [i,[chord,melody]] of wish.slice(0,8).entries()){
    const v=[.845,.865,.913,.851,.93,.90,.86,.81][i];
    bed(i===7?'CE':chord,beat,i===7?'tail':'waltz',v);
    lead(i===7?[[72,6]]:melody,beat,'reprise',v);
    if(i===1||i===3)cascade(beat+1.2,i===1?[81,77,72]:[79,74,71],.252,.41);
    bar([100,102,104,100,103,100,94,89][i])
  }
  mark('Coda');
  bed('F',beat,'tail',.73);cascade(beat+.09,[69,72,77,81],.39,.5);bar(86);
  bed('G7',beat,'tail',.63);cascade(beat+.08,[79,74,71,67],.35,.5);bar(82);
  bed('C',beat,'tail',.67);
  add(0,72,beat,2.95,.72,.1);add(1,84,beat+.035,2.85,.37,.245);
  bar(78);
  cascade(beat,[60,64,67,72,76],.27,.286);bar(81);

  notes.sort((a,b)=>a.beat-b.beat);
  for(const note of notes){
    note.time=timeAt(note.beat);
    note.duration=timeAt(note.beat+note.length)-note.time
  }
  for(const entry of harmony)entry.time=timeAt(entry.beat);
  return {notes,bars,parts,markers,harmony,duration:seconds,beats:beat}
}
if(typeof module==='object'&&module.exports)module.exports=christmasScore;
