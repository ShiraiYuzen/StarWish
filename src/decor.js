  // A light field wrapped around the tree lets the fairy lights illuminate the branches.
  const lightCanvas=surface(1024,1024);
  lightCanvas.fillStyle='#000';lightCanvas.fillRect(0,0,1024,1024);
  lightCanvas.globalCompositeOperation='lighter';
  function irradiance(p,size,strength,channel=0){
    const angle=Math.atan2(p.x,p.z), x=1024*(.5+angle/TAU);
    const y=1024*(1-p.y/6.5), rx=1024*size/(TAU*max(.32,radiusAt(p.y))),ry=1024*size/6.5;
    const c=['#ff0000','#00ff00','#0000ff'][channel];
    for(let X of [x,x-1024,x+1024]){
      if(X+rx<0||X-rx>1024) continue;
      lightCanvas.save();
      lightCanvas.translate(X,y);lightCanvas.scale(rx,ry);
      lightCanvas.globalAlpha=strength;
      const g=lightCanvas.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,c);g.addColorStop(.27,c+'83');g.addColorStop(.67,c+'24');g.addColorStop(1,c+'00');
      lightCanvas.fillStyle=g;lightCanvas.fillRect(-1,-1,2,2);
      lightCanvas.restore()
    }
  }
  const lightCloud=[];
  const lampWhite=color(0xffce67),lampAmber=color(0xffaa41);
  function luminous(p,diameter,tint,strength=1,glint=0,phase=R(0,TAU)){
    lightCloud.push({p:p.clone(),diameter,tint,strength,glint,phase})
  }
  const spriteMaterial=shader(`
    void main() {
      vec2 d=gl_PointCoord*2.-1.;
      float r2=dot(d,d);
      if(r2>1.)discard;
      float t=.84+.16*sin(F.x+clock*(1.6+fract(F.x)*1.03));
      float core=exp(-r2*516.)*1.65+exp(-r2*112.)*.59;
      float halo=.31*exp(-r2*22.)+.167*exp(-r2*5.5);
      vec2 f=abs(d);
      float ray=(exp(-f.x*81.-f.y*6.)+exp(-f.y*94.-f.x*7.))*1.46;
      float diagonal=exp(-abs(f.x-f.y)*82.-sqrt(r2)*7.)*.77;
      float flare=F.z*(ray+diagonal);
      vec3 glimmer=vec3(1.,.79,.34)*t*flare;
      vec3 c=(core*mix(C,vec3(1.,.96,.79),.73)+halo*C+glimmer)*F.y*t;
      gl_FragColor=vec4(c,1.);
    }
  `,{transparent:true,blending:T.AdditiveBlending,depthWrite:false},globals+varying+`
    attribute vec3 tone,params;
    attribute float diameter;
    void main(){
      C=tone; F=params;
      vec4 v=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=max(1.,diameter*panel.y*projectionMatrix[1][1]/max(.04,-2.*v.z));
    }
  `);
  function addGlow(){
    const points=new T.BufferGeometry(), xyz=[],tone=[],params=[],diameter=[];
    for(let light of lightCloud) {
      xyz.push(...light.p.toArray());
      tone.push(...light.tint.toArray());
      params.push(light.phase,light.strength,light.glint);
      diameter.push(light.diameter);
    }
    const att=(name,array,count)=>points.setAttribute(name,new T.Float32BufferAttribute(array,count));
    att('position',xyz,3);att('tone',tone,3);att('params',params,3);att('diameter',diameter,1);
    const all=new T.Points(points,spriteMaterial);
    all.renderOrder=10;scene.add(all)
  }
  function fairy(p,r=.025,strong=1,star=.24) {
    const shade=random()<.69?lampAmber:lampWhite;
    orb(p,r,color(0xffe07e,1.51),candle);
    luminous(p.clone().add(polar(Math.atan2(p.x,p.z),r*1.45,.004)),r*18,shade,strong*.77,star);
    irradiance(p,r*11,.63*strong);
  }
  const lightCable=[];
  // Loops around the spruce, with alternating scallops and pearl drops.
  function garland(t){
    const a=.536+TAU*t;
    const height=5.84-.691*t-.135*cos(4*a-t*.804)-.071*sin(3*a-.84);
    return at(height,a,.056+.062*sin(3*a+.71))
  }
  for(let i=0;i<=710;i++)lightCable.push(garland(i*.01));
  line(lightCable,.011,color(0x9b642a),metal,760,5);
  let previous=garland(0),next=.11,dist=0,index=0;
  for(let i=1;i<=2736;i++) {
    const point=garland(i*7.1/2736);
    dist+=point.distanceTo(previous);
    if(dist>=next){
      const angle=Math.atan2(point.x,point.z);
      let p=point.clone().add(polar(angle,.036,R(-.03,.019)));
      fairy(p,R(.017,.028),R(.905,1.337),index%4===0?.99:.29);
      index++;next+=R(.172,.237)
    }
    previous=point;
  }
  for(let i=0;i<347;i++){
    const a=R(0,TAU),y=5.78-4.97*sqrt(random());
    const p=at(y,a,R(-.135,.148));
    let s=R(.008,.022);
    fairy(p,s,R(.6,1.39),R(.11,.56));
  }
  for(const hanger of hangers) {
    if(hanger.index) {
      irradiance(hanger.pos,.63,.86);
      irradiance(hanger.pos,.39,.66,1);
    }else {
      for(let i=0;i<11;i++) irradiance(polar(i*TAU/11,.15,5.98),.43,.45)
    }
  }
  const occupied=hangers.map(s=>[s.pos,s.r]);
  const free=(p,s)=>occupied.every(([q,k])=>q.distanceTo(p)>s+k+.054);
  function hanger(p,r,a){
    cylinder(p.clone().add(V(0,r+.014,0)),r*.231,r*.273,r*.21,metalGold,metal,null,10);
    torus(p.clone().add(V(0,r+.039,0)),.021,.005,metalGold,rotation(0,a));
    const end=p.clone().add(polar(a,-.36,r+.294));
    line([p.clone().add(V(0,r+.043,0)),p.clone().add(polar(a,-.018,r+.17)),end],.0043,metalGold,metal,5,4)
  }
  function ornament(p,a,r,tone,kind,pattern=0){
    orb(p,r,tone,kind,pattern,R(.1,6));
    if(r>.089)hanger(p,r,a);
    irradiance(p.clone().add(V(0,-.048,0)),r*2.18,.89,2);
    occupied.push([p,r])
  }
  const reds=[0xbb020c,0xd20a0d,0x951127,0xc80310];
  function ball(y,degrees,r,kind=0,pattern=0) {
    const a=deg*degrees;
    const p=at(y,a,R(.049,.119));
    if(!free(p,r))return false;
    if(kind===0)ornament(p,a,r,color(pick(reds)),gloss,pattern);
    if(kind===1)ornament(p,a,r,color(0xf8a038),metal,pattern);
    if(kind===2)ornament(p,a,r,color(0xcee5f6),metal,pattern);
    return true
  }
  // Signature ornaments are spaced deliberately; smaller ones fill the gaps all around.
  const signatureBalls=[
    [5.56,20,.128,0],[5.133,-65,.117,1],[4.96,54,.134,0],[4.56,-27,.181,0,1],
    [4.32,1,.115,1],[4.04,73,.144,0],[3.92,11,.149,0],[3.61,-13,.147,1],
    [3.41,48,.207,0,1],[3.24,-59,.152,0],[3.105,-25,.159,0,1],
    [2.81,65,.141,1],[2.559,2,.181,0],[2.12,-24,.178,1],[2.12,21,.121,2],
    [1.894,-58,.197,0,1],[1.52,48,.17,0],[1.294,-27,.173,0],[1.314,15,.149,1],
    [1.238,68,.179,0,1],[1.48,-76,.167,1],[1.08,34,.154,0]
  ];
  for(let args of signatureBalls)ball(...args);

  // A satin strip with transported edges, used for the loops and tails of each bow.
  function strip(nodes,width,col,normal,turn,trim=0,steps=22,taper=0) {
    const path=new T.CatmullRomCurve3(nodes);
    let last=null;
    for(let j=0;j<=steps;j++){
      const t=j/steps,p=path.getPoint(t),dir=path.getTangent(t);
      let side=normal.clone().cross(dir);
      if(side.lengthSq()<.00001)side=last?.clone()||V(1,0,0);
      side.normalize();
      if(last&&side.dot(last)<0)side.negate();
      last=side.clone();
      side.applyAxisAngle(dir,turn(t));
      const n=dir.clone().cross(side).normalize();
      for(let i=0;i<=6;i++){
        const u=i/6;
        const w=width*.5*(1-.22*cos(PI*t));
        const v=p.clone().addScaledVector(side,(u*2-1)*w).addScaledVector(n,(.5-abs(u-.5))*width*.28);
        if(j===steps&&taper)v.addScaledVector(dir,-width*taper*(1-abs(u*2-1)));
        const k=ribbons.point(v,col,u,t,cloth,trim);
        if(j&&i)ribbons.quad(k-8,k-7,k,k-1);
      }
    }
  }
  function bow(p,size,a,tilt,col) {
    const q=rotation(0,a,tilt),n=Z.clone().applyQuaternion(q);
    function pos(coords){return V(...coords).multiplyScalar(size).applyQuaternion(q).add(p)}
    for(let s of [-1,1]){
      const loop=[[0,0,0],[.67*s,.29,.13],[.9*s,.21,.18],[.88*s,-.076,.159],[.46*s,-.094,.155],[0,0,.087]];
      strip(loop.map(pos),size*.31,col,n,t=>s*(.04+1.25*sin(PI*t)),.68,19);
      const length=s>0?.86:1.17;
      const tail=[[.04*s,0,.012],[.25*s,-.24,.065],[.34*s,-.57*length,.153],[.542*s,-.974*length,.24]];
      strip(tail.map(pos),size*.314,col,n,t=>s*.57*sin(t*5.59),.92,17,.47);
    }
    bar(pos([0,.011,.176]),size*.354,size*.35,size*.32,col,cloth,size*.113,q)
  }
  const velvet=color(0xb30a21);
  for(let [y,d,s] of [[4.67,3,.287],[3.79,-65,.28],[2.802,33,.356],[2.49,-21,.295],[1.69,68,.26],[4.502,149,.23],[3.38,-163,.289],[2.57,106,.33],[1.85,-127,.29]]) {
    const p=at(y,d*deg,.167);
    if(!free(p,s*.48))continue;
    bow(p,s,d*deg,R(-.31,.28),velvet);
    irradiance(p,s,.46,2);occupied.push([p,s*.89]);
  }
  for(let [y,d] of [[4.357,-54],[3.931,31],[3.255,-5],[2.52,59],[1.817,-35],[1.582,24],[3.817,128],[3.02,191],[2.135,235],[2.101,113]]) {
    const a=d*deg,p=at(y,a,.139);
    if(!free(p,.177))continue;
    const q=rotation(-.219,a,R(-.46,.49));
    const pts=[[-.089,-.242,0],[-.089,.116,0],[-.07,.218,0],[.016,.25,0],[.093,.209,0],[.111,.124,0]];
    line(pts.map(arr=>V(...arr).applyQuaternion(q).add(p)),.036,color(0xffffff),striped,44,10,R(.1,.6));
    occupied.push([p,.238])
  }
  for(let i=0;i<220;i++){
    const a=R(0,360),y=5.786-sqrt(random())*4.79,r=R(.077,.191)*min(1,.65+radiusAt(y));
    if(sin((a+90)*deg)>.16&&i>65)continue;
    ball(y,a,r,pick([0,0,0,1,1,2]),random()<.19?1:0)
  }
  for(let i=0;i<215;i++){
    const angle=R(0,TAU),y=5.76-sqrt(random())*4.93, p=at(y,angle,R(-.066,.127));
    const r=R(.027,.069);
    if(!free(p,r))continue;
    if(random()<.32){
      for(let j=0;j<4;j++){
        const offset=V(R(-.043,.043),R(-.056,.053),R(-.027,.024));
        orb(p.clone().add(offset),r*.56,enamelRed,gloss);
      }
    }else orb(p,r,random()<.58?metalGold:color(0xffdf97),metal);
    occupied.push([p,r])
  }
  shared.glowMap.value=texture(lightCanvas.canvas);
  shared.glowMap.value.wrapS=T.RepeatWrapping;

