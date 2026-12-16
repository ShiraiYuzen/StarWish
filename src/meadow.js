  // Snow field. The soft shadows are fixed in world space as the camera travels.
  const groundLight=surface(768,768);
  groundLight.fillStyle='black';groundLight.fillRect(0,0,768,768);
  groundLight.globalCompositeOperation='lighter';
  function shadow(x,z,w,h,opacity=1,lit=false){
    groundLight.save();
    groundLight.translate(384+x*64,384-z*64);groundLight.scale(w*64,h*64);
    const c=lit?'#00ff00':'#ff0000';
    const g=groundLight.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,c);g.addColorStop(.26,c+'e9');g.addColorStop(.72,c+'20');g.addColorStop(1,c+'00');
    groundLight.globalAlpha=opacity;groundLight.fillStyle=g;
    groundLight.fillRect(-1,-1,2,2);groundLight.restore()
  }
  shadow(0,0,4.9,3.8,.81);shadow(0,0,3.39,3.03,.81);
  shadow(.05,1.846,3.1,1.8,.34,true);

  function present(x,z,w,h,d,a,boxColor,ribbon,pattern) {
    const pivot=V(x,0,z),q=rotation(0,a),satin=color(ribbon),wrap=color(boxColor);
    const atBox=(u,v,s)=>V(u,v,s).applyQuaternion(q).add(pivot);
    const width=min(w,d)*.177;
    const lid=min(.136,h*.226);
    bar(atBox(0,h*.5,0),w,h,d,wrap,paper,.021,q,pattern);
    bar(atBox(0,h-lid*.47,0),w+.038,lid,d+.038,wrap.clone().multiplyScalar(1.16),paper,.013,q);
    // Crossed band and a fine edge line, wrapping over the lid.
    for(let k of [0,1]){
      const sizeX=k?w+.048:width, sizeZ=k?width:d+.048;
      bar(atBox(0,h*.51,0),sizeX,h*1.02,sizeZ,satin,cloth,.006,q);
      bar(atBox(0,h+.015+k*.005,0),sizeX,.014,sizeZ,satin,cloth,.006,q);
      for(let s of [-1,1]){
        bar(atBox(k?0:s*width*.38,h+.025+k*.005,k?s*width*.38:0),k?sizeX:.006,.007,k?.006:sizeZ,metalGold,metal,0,q);
      }
    }
    for(let k=0;k<4;k++) {
      const turn=k*PI/2+.284, scale=min(d,w)*.398;
      const node=(r,y)=>atBox(r*scale*cos(turn),h+.03+y*scale,r*scale*sin(turn));
      const loop=[node(.02,.1),node(.51,.522),node(.932,.498),node(1,.127),node(.58,.04),node(.017,.07)];
      const dir=polar(a-turn,1).normalize();
      strip(loop,width*.88,satin,dir,t=>1.57+.52*cos(t*TAU),.57,14);
    }
    orb(atBox(0,h+.088,0),V(width*.58,width*.47,width*.61),satin,metal);
    shadow(x,z,w*1.13,d*1.2);
    shadow(x,z,w*1.76,d*1.8,.66);
  }
  present(-1.86,1.024,.826,.742,.727,.27,0xa30b21,0xfbbe52,1);
  present(-1.44,1.826,.586,.54,.594,-.21,0xe6cda1,0xbd1227,3);
  present(-2.131,1.745,.655,.389,.529,-.13,0x026254,0xffc347,2);
  present(-.955,1.277,.703,.669,.525,.19,0x152d65,0xe1a23a,3);
  present(-.598,1.87,.69,.386,.55,.071,0xc31123,0xf5c766,2);
  present(.014,-1.585,.751,.753,.641,.07,0x016b55,0xffb75d,1);
  present(-.963,-1.578,.75,.542,.682,.58,0xc71631,0xffd989,2);
  present(-1.774,-.76,.79,.641,.84,-.127,0xeab36d,0x951529,3);
  present(1.659,-.664,.83,.713,.76,.41,0xc60c20,0xffbf45,3);
  present(1.692,1.104,.832,.758,.68,-.39,0x00685d,0xffbc40,1);
  present(1.958,1.834,.633,.424,.557,.363,0xb40516,0xeea83e,3);
  present(.999,1.787,.964,.5,.679,-.216,0x9c0d23,0xfbc670,1);
  present(.427,2.141,.469,.319,.43,.307,0xe7c093,0xc90f20,0);

  // Warm brass lantern on the snow.
  function lantern(x,z,s) {
    const base=V(x,.001,z),q=rotation(0,.34);
    const loc=(u,y,w)=>V(u*s,y*s,w*s).applyQuaternion(q).add(base);
    const iron=color(0x24182a),brass=color(0xb96b30);
    shadow(x,z,.74*s,.59*s);
    shadow(x,z,2.12*s,1.66*s,.94,true);
    function slab(y,w,h,col){bar(loc(0,y,0),s*w,s*h,s*w,col,metal,.016,q)}
    slab(.055,.52,.101,iron);slab(.121,.46,.04,brass);
    slab(.713,.463,.07,iron);slab(.774,.512,.043,brass);
    cylinder(loc(0,.863,0),.116*s,.36*s,.169*s,iron,metal,rotation(0,.34+PI/4),4);
    cylinder(loc(0,.985,0),.084*s,.095*s,.11*s,brass,metal);
    torus(loc(0,1.13,0),.107*s,.013*s,iron,q);
    slab(1.036,.168,.032,iron);
    for(let u of [-.19,.19])for(let w of [-.19,.19]){
      bar(loc(u,.398,w),.035*s,.58*s,.035*s,brass,metal,.004,q);
      line([loc(u,.163,w),loc(-u,.685,w)],.0075*s,iron,metal,3,4);
    }
    cylinder(loc(0,.261,0),.091*s,.103*s,.268*s,color(0xffd786),candle);
    orb(loc(0,.473,0),V(.061,.115,.051).multiplyScalar(s),color(0xfff7b0,1.5),candle);
    for(let i=0;i<4;i++){
      const p=base.clone().add(polar(.34+i*PI/2,.209*s,.436*s));
      luminous(p,1.65*s,color(0xff8b21),.884,.09);
    }
  }
  lantern(-2.716,.867,1.13);
  lantern(2.442,-.749,.871);
  // A little snowman with a knitted hat and striped scarf.
  function snowman(x,z,s){
    const p=V(x,0,z), facing=-.401;
    const q=rotation(0,facing);
    const atLocal=(u,y,w)=>V(u*s,y*s,w*s).applyQuaternion(q).add(p);
    const white=color(0xeaf5ff), berry=color(0xad0c2a), coal=color(0x191627);
    orb(atLocal(0,.37,0),V(.46,.485,.455).multiplyScalar(s),white,icing);
    orb(atLocal(0,.998,0),V(.362,.344,.343).multiplyScalar(s),white,icing);
    for(let a of [-1,1]){
      orb(atLocal(a*.13,1.071,.31),.031*s,coal,gloss);
      orb(atLocal(a*.195,.987,.282),V(.05,.027,.027).multiplyScalar(s),color(0xf38467),plain);
      const stick=[[.31,.506,.024],[.546,.62,.027],[.737,.77,.105]].map(([x,y,z])=>atLocal(x*a,y,z));
      line(stick,.02*s,color(0x39252a),plain,6,6);
      line([stick[1],atLocal(.654*a,.67,.06),atLocal(.737*a,.67,.055)],.013*s,color(0x422124),plain,6,5);
    }
    for(let j=-2;j<=2;j++){
      orb(atLocal(.048*j,.91+.009*j*j,.336-.003*j*j),s*.0135,coal,plain)
    }
    for(let y of [.222,.414,.613]){
      orb(atLocal(0,y,.456-(y-.38)**2),s*.036,coal,gloss)
    }
    cylinder(atLocal(-.021,1.002,.412),.005*s,.048*s,.215*s,color(0xff691c),plain,rotation(PI/2,facing-.205));
    torus(atLocal(0,.764,0),.303*s,.081*s,berry,rotation(PI/2),cloth);
    const tail=[[.132,.761,.29],[.204,.654,.381],[.269,.48,.412],[.33,.36,.372]].map(k=>atLocal(...k));
    strip(tail,.13*s,berry,Z,t=>.17*t,.81,13,.08);
    const hat=rotation(-.08,facing,.19);
    cylinder(atLocal(-.046,1.363,0),.126*s,.331*s,.346*s,berry,cloth,hat);
    for(let i=0;i<32;i++){
      const a=TAU*i/32;
      orb(atLocal(.333*sin(a),1.217+.026*sin(a),.333*cos(a)),V(.086,.061,.064).multiplyScalar(s),white,icing)
    }
    
    orb(atLocal(-.113,1.559,-.02),.108*s,white,icing);
    shadow(x,z,1.22*s,.889*s);
    shadow(x,z,.68*s,.72*s);
  }
  snowman(2.782,.812,1.029);
  const meadowMaterial=shader(`
    uniform sampler2D shadeMap;
    void main(){
      float dist=length(P.xz);
      vec2 s=P.xz/12.+.5;
      vec3 shade=texture2D(shadeMap,s).rgb;
      float noise1=vnoise(P.xz*1.76+.4);
      float frost=vnoise(P.xz*31.);
      float grain=rand(floor(P.xz*168.));
      vec3 c=mix(vec3(.294,.431,.669),vec3(.635,.77,.894),.33+.48*noise1);
      c+=.032*(frost+grain-1.);
      float fade=smoothstep(2.4,5.5,dist);
      float shot=sat(dot(normalize(vec3(-.4,1.,.4)),normalize(cameraPosition-P)));
      float glint=smoothstep(.978,.997,grain)*(.24+.48*shot)*(.7+.3*sin(frost*17.+clock));
      c+=glint;
      c=mix(c,vec3(1.,.655,.216),shade.g*.79);
      c=mix(c,vec3(.061,.104,.192),shade.r*.9);
      c*=1.-.37*smoothstep(.07,.49,dot(normalize(cameraPosition.xz),P.xz)*.16);
      gl_FragColor=vec4(c,1.-fade);
    }
  `,{transparent:true,depthWrite:false,side:T.DoubleSide},vertex,{shadeMap:uni(texture(groundLight.canvas))});
  const ground=add(new T.PlaneGeometry(11.6,11.6),meadowMaterial,scene,1);
  ground.rotation.x=-PI/2;
  parts.mesh(solidMaterial);
  ribbons.mesh(solidMaterial);
  addGlow();

