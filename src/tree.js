  // The diameters of the boughs and hangers share one profile.
  const radiusAt=y=>max(.045,.166+(5.86-y)*.441);
  const at=(y,a,offset=0)=>polar(a,radiusAt(y)+offset,y);
  const hangers=STAR_LAYOUT.map(([y,azimuth,r,tilt],index)=>{
    const angle=azimuth*deg;
    const pos=index===0?V(0,y,0):at(y,angle,.128);
    return {index,angle,pos,r,tilt:tilt*deg};
  });

  // A small atlas of individual sprays. Sharply tapered needles survive the close-up views.
  function pineAtlas(){
    const w=320,h=640;
    const ctx=surface(2*w,2*h);
    for(let k=0;k<4;k++){
      ctx.save();
      ctx.translate((k%2)*w,floor(k/2)*h);
      const bend=R(-18,18);
      function base(t){return [w*.5+bend*sin(PI*t),h-12-(h-104)*t]}
      function fill(path,c){
        ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(...path[0]);
        for(let n=1;n<path.length;n++)ctx.lineTo(...path[n]);
        ctx.fill()
      }
      ctx.beginPath();ctx.lineWidth=10;ctx.strokeStyle='#71573e';ctx.moveTo(...base(0));
      for(let i=1;i<=16;i++)ctx.lineTo(...base(i/16));
      ctx.stroke();
      for(let i=0;i<146;i++){
        const t=(i+random())/146, [x,y]=base(t);
        const sign=i%2?1:-1, side=R(.13,1.1)*sign;
        const span=R(75,134)*(1-.46*pow(t,4));
        const dx=span*side*(1-.65*pow(t,8)),dy=-R(.31,.76)*span-23*t;
        const width=R(3.1,8.4);
        const l=hypot(dx,dy),fx=-dy/l*width,fy=dx/l*width;
        const mid=[x+dx*.52+R(-6,6),y+dy*.47+R(-6,5)];
        const tip=[x+dx,y+dy];
        const g=ctx.createLinearGradient(x,y,...tip);
        g.addColorStop(0,'#0a231b');
        g.addColorStop(.51,chooseNeedle());
        const white=k===3&&random()<.73 || k===2&&random()<.29;
        g.addColorStop(1,white?pick(['#bccddc','#f3fff6','#79a5a8']):pick(['#479975','#3a825a','#69a570','#418c78','#68a18f','#96aa69']));
        fill([[x,y],[mid[0]-fx,mid[1]-fy],tip,[mid[0]+fx,mid[1]+fy]],g);
        fill([[x,y],[mid[0]+fx,mid[1]+fy],tip],white?'#cdedff45':'#89d9ac28');
        if(k===3&&random()<.33){
          ctx.fillStyle='#bfd8e3cc';ctx.beginPath();ctx.arc(tip[0],tip[1],R(2,7),0,TAU);ctx.fill();
        }
      }
      ctx.restore()
    }
    return texture(ctx.canvas)
  }
  function chooseNeedle(){return pick(['#154734','#236349','#1b4837','#0c403a','#235849','#134334'])}
  const firMaterial=shader(`
    uniform sampler2D needles;
    void main() {
      vec4 fir=texture2D(needles,Q);
      if(fir.a<.26) discard;
      vec3 n=safeUnit(N),v=safeUnit(cameraPosition-P);
      if(dot(n,v)<0.)n=-n;
      vec3 blaze=filament(P);
      float x=F.x;
      float light=mix(.43,1.,x)*C.r;
      float shade=.82+.25*sat(dot(n,key))+.13*sat(dot(n,fill));
      float side=pow(sat(dot(normalize(P.xz),vec2(.8,-.6))),3.);
      float rim=pow(1.-sat(dot(n,v)),3.);
      float ambient=.65+.35*sat((P.y-.68)*.6);
      vec3 cool=vec3(.631,.92,.958)*shade*ambient;
      vec3 needle=fir.rgb*(cool+.15*rim+vec3(.06,.24,.38)*side)*light;
      needle+=vec3(.003,.026,.036)*ambient;
      needle+=vec3(.79,.55,.162)*blaze.r*(.23+1.38*fir.g)*light;
      needle+=vec3(.26,.085,.024)*blaze.g;
      needle*=1.-.63*blaze.b;
      needle*=.81+.19*smoothstep(.44,.99,P.y);
      gl_FragColor=vec4(tonemap(needle),1.);
    }
  `,{side:T.DoubleSide},vertex,{needles:uni(pineAtlas())});

  function spray(start,end,side,size,level,tile,curve){
    const w=(tile%2)*.5, h=floor(tile/2)*.5;
    const col=V(level,0,0);
    for(let j=0;j<=3;j++){
      let t=j/3;
      const center=start.clone().lerp(end,t);
      center.y+=curve*sin(t*PI);
      for(let s of [-1,1]){
        const p=center.clone().addScaledVector(side,s*size);
        let id=branches.point(p,col,w+(s===1?.496:.004),h+.004+.492*t,t);
        if(j&&s===1)branches.quad(id-3,id-2,id,id-1);
      }
    }
  }
  function twig(base,tip,size,level,frost){
    const dir=tip.clone().sub(base).normalize();
    const sideways=V().crossVectors(dir,Y).normalize();
    const up=V().crossVectors(dir,sideways).normalize();
    const tile=frost>0?frost+1:floor(random()*2);
    const bow=R(-.23,.15)*size;
    const twist=R(-.45,.45);
    spray(base,tip,sideways.clone().addScaledVector(up,twist).normalize(),size,level,tile,bow);
    spray(base,tip,up.addScaledVector(sideways,-twist).normalize(),size*.9,level*.91,random()<.37?tile:0,bow);
  }
  const trunkMaterial=shader(`
    void main(){
      vec3 g=filament(P);
      float seedNoise=vnoise(P.xy*39.+P.z*13.);
      vec3 col=vec3(.007,.068,.067)*(.47+.45*seedNoise)+vec3(.13,.074,.008)*g.r;
      gl_FragColor=vec4(col,1.);
    }
  `);
  const coreProfile=[];
  for(let i=0;i<=47;i++) {
    let y=.95+i*4.86/47;
    coreProfile.push(new T.Vector2(radiusAt(y)*(.78+.061*sin(i*2.34)),y));
  }
  coreProfile.unshift(new T.Vector2(.02,.963));
  add(new T.LatheGeometry(coreProfile,48),trunkMaterial);
  cylinder(V(0,2.91,0),.051,.145,5.81,color(0x482d23));
  cylinder(V(0,.334,0),.42,.33,.65,color(0x6b1b18),paper);
  torus(V(0,.657,0),.41,.023,metalGold,rotation(PI/2));

  // Layers of real curved branches. Their outer sprays turn upwards towards the light.
  function growTree(){
    for(let row=0;row<18;row++){
      const y=.864+row*.295,rad=radiusAt(y),n=round(6.8+rad*8.3);
      const offset=row*2.397;
      for(let i=0;i<n;i++){
        const a=offset+TAU*(i+R(-.17,.17))/n;
        const up=R(-.082,.08);
        const length=R(.91,1.083)*rad;
        const droop=R(.51,.79)*min(1,rad+.18);
        const side=polar(a+PI/2,1);
        const twist=R(-.14,.14),brightness=R(.79,1.21);
        const width=R(.42,.68)*min(1,.56+rad);
        const level=smooth(.08,1.1,rad);
        function along(t){
          const p=polar(a,length*t,y+up+droop*max(0,1-t)**1.7-.074*sin(PI*t));
          p.addScaledVector(side,twist*sin(t*PI)*rad);
          return p;
        }
        const mid=along(.46),tip=along(1);
        const vertical=R(.019,.2);
        for(let j=0;j<7;j++){
          const t=.27+j*.108;
          const start=along(t);
          const reach=width*(1.02-.34*t);
          const f=R(.16,.46);
          for(const s of [-1,1]){
            let end=along(t+(.13+.056*(1-level))*R(.82,1.27));
            end.addScaledVector(side,s*reach*R(.45,.81)*(1-.37*j/6));
            end.y+=vertical*(t-.28)*1.42+R(-.099,.142);
            const depth=.51+.59*smooth(.22,.91,t);
            const snowy=t>.56 && random()<.24;
            twig(start,end,.105+reach*R(.08,.19),brightness*depth,snowy?2:0);
          }
          if(j>1){
            const e=along(t+.088);
            e.y+=f+.06*t;
            e.addScaledVector(side,R(-.13,.13));
            twig(start,e,R(.089,.132),brightness*(.54+.39*t),random()<.099?1:0);
          }
        }
        tip.y+=vertical;
        const last=tip.clone().add(polar(a,.077,vertical*.47));
        twig(along(.69),last,width*.29,brightness*1.17,random()<.35?2:1);
        twig(mid,tip,width*.334,brightness*.91,0);
        if(random()<.64) {
          const p=along(R(.73,.936));
          p.y+=vertical*.7+R(-.026,.049);
          const s=width*R(.149,.379);
          for(let k=0;k<4;k++){
            let q=p.clone().addScaledVector(side,s*(k-1.5)*.46);
            q.y+=s*R(-.1,.084);
            let sizeV=s*R(.39,.86);
            snowLayers.include(smallSphere,q,color(0xffffff,R(.71,.96)),icing,0,0,rotation(R(-.17,.28),a,R(-.29,.29)),V(sizeV,sizeV*R(.21,.37),sizeV*.84));
          }
        }
      }
    }
    for(let j=0;j<72;j++){
      const t=random(),a=j*2.4;
      const p=V(0,5.45+.412*t,0), q=p.clone().add(polar(a,.27*(1-t)+.043,R(.108,.203)));
      twig(p,q,.066,.93,random()<.38?1:0);
    }
  }
  growTree();

  // Underside sprays make the canopy opaque even through the spaces between tiers.
  const previousSeed=seed;
  for (let j=0;j<17;j++){
    const y=.794+j*.299, r=radiusAt(y);
    const n=round(8+r*14);
    for (let k=0;k<n;k++){
      const az=(k+R(-.32,.32))*TAU/n+j*1.618;
      const ext=R(.89,1.035)*r;
      const dir=polar(az+PI/2,1);
      const lift=R(-.09,.122);
      for (let l=-1;l<=1;l++){
        const p=polar(az,ext*.624,y+R(.071,.273));
        const q=polar(az,ext*(l===0?1:.92),y+lift+R(-.084,.135));
        q.addScaledVector(dir,l*R(.139,.278));
        twig(p,q,R(.13,.207),R(.56,.957),random()<.18?1:0);
      }
      const p=polar(az,ext*.603,y+.182);
      const q=polar(az,ext*.927,y+.38);
      twig(p,q,.192,.68,0);
    }
  }
  seed=previousSeed;
  for (let i=1;i<branches.positions.length;i+=3){
    if (branches.positions[i]>5.66)branches.positions[i]=5.66+.371*(branches.positions[i]-5.66);
  }
  cylinder(V(0,5.991,0),.029,.069,.328,metalGold,metal);
  cylinder(V(0,5.951,0),.066,.088,.036,metalGold,metal);
  for(let i=0;i<14;i++){
    const a=i*TAU/14;
    twig(V(0,5.689,0),polar(a,.137,5.899+sin(a*11)*.075),.08,.91,1);
  }
  branches.mesh(firMaterial);
  snowLayers.mesh(solidMaterial);

