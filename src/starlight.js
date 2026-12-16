  // Ten planar facets, a polished bevel and a solid edge on each clickable star.
  function cutStar(){
    const geo=new T.BufferGeometry(),coords=[],colors=[],uv=[];
    function vertex(p,c){coords.push(p.x,p.y,p.z);colors.push(c.x,c.y,c.z);uv.push((p.x+1)*.5,(p.y+1)*.5)}
    function facet(a,b,c,hue,k=1){
      const col=color(hue,k);
      vertex(a,col.clone().multiplyScalar(1.21));
      vertex(b,col);
      vertex(c,col.clone().multiplyScalar(.9));
    }
    function slice(i,scale,z) {
      const a=i*PI/5, r=i%2===0?1:.492;
      return V(sin(a)*r*scale,cos(a)*r*scale,z);
    }
    for(let i=0;i<10;i++){
      const inner=i%2===0;
      const a=slice(i,.893,inner?.119:.174),b=slice(i+1,.893,inner?.174:.119);
      const e=slice(i,.952,.079),f=slice(i+1,.952,.079);
      const u=slice(i,1,.015),v=slice(i+1,1,.015),c=slice(i,.976,-.097),d=slice(i+1,.976,-.097);
      facet(V(0,.035,.382),b,a,inner?0xff9816:0xffda50);
      facet(a,b,e,0xffef93);facet(e,b,f,0xffee91);
      facet(e,f,u,0xffcb45);facet(u,f,v,0xffdb53);
      facet(u,v,c,0xda7612);facet(v,d,c,0xee9324);
      facet(c,d,V(0,0,-.227),0xd98821);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('paint',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    return geo;
  }
  const starGeo=cutStar();
  const cutMaterial=shader(`
    void main(){
      vec3 n=safeUnit(N),v=safeUnit(cameraPosition-P);
      if(dot(n,v)<0.)n=-n;
      vec3 r=reflect(-v,n);
      float flare=pow(sat(dot(r,normalize(vec3(-.42,.78,.415)))),4.);
      float gleam=pow(sat(dot(r,normalize(vec3(.44,.41,.497)))),7.);
      float shine=.93+.25*sat(n.y*.56-n.x*.58);
      float band=sin(Q.x*4.1+Q.y*2.13+.9*clock+P.y*.85);
      vec3 radiance=C*shine+vec3(.56,.39,.152)*flare+vec3(.53,.4,.17)*gleam;
      radiance+=vec3(.24,.22,.09)*pow(sat(band),12.);
      radiance+=vec3(.19,.137,.043)*pow(sat(1.-distance(Q,vec2(.5))/.43),3.);
      radiance+=(rand(floor(Q*123.))-.5)*.043;
      gl_FragColor=vec4(tonemap(radiance),1.);
    }
  `,{side:T.DoubleSide});
  const haloGeometry=new T.PlaneGeometry(6.4,6.4);
  const halo=shader(`
    uniform float mainStar;
    void main() {
      vec2 u=(Q-.5)*2.;
      float d=length(u),angle=atan(u.y,u.x);
      float ray=pow(abs(cos(angle*7.+.31*sin(clock*.8))),26.)*exp(-d*6.1);
      float beams=pow(abs(cos(angle*2.)),74.)*exp(-d*4.4);
      float shine=exp(-d*d*8.)*(.53+.066*sin(clock*2.+P.y))+.186*exp(-d*d*23.);
      float alpha=shine+(ray*.85+beams*1.1)*(.5+mainStar);
      vec3 tint=vec3(1.,.488,.073)+vec3(0.,.19,.123)*exp(-d*3.);
      gl_FragColor=vec4(tint*alpha,1.);
    }
  `,{transparent:true,depthWrite:false,blending:T.AdditiveBlending},vertex,{mainStar:uni(0)});
  const topHalo=halo.clone();
  topHalo.uniforms={...shared,mainStar:uni(1)};
  const starTip=shader(`
    void main(){
      vec2 u=(Q-.5)*2.;
      float d=length(u);
      float crossBeam=exp(-min(abs(u.x),abs(u.y))*54.-d*4.6);
      float pulse=sq(sat(sin(clock*1.92+P.x*2.7+P.y*4.41)));
      gl_FragColor=vec4(vec3(1.,.953,.81)*(.94*exp(-d*d*138.)+crossBeam*1.73)*(.14+1.36*pulse),1.);
    }
  `,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const stars=hangers.map(({index,pos,r,angle,tilt})=>{
    const holder=new T.Group();
    const gem=add(starGeo,cutMaterial,holder);
    const glow=add(haloGeometry,index===0?topHalo:halo,holder,9);
    const glint=add(new T.PlaneGeometry(2.05,2.05),starTip,holder,12);
    glow.position.z=-.078;glint.position.set(-.16,.56,.242);
    holder.scale.setScalar(r);
    holder.position.copy(pos);
    holder.rotation.z=tilt;
    scene.add(holder);
    return {index,pos,r,angle,tilt,holder,gem,glow,glint,level:0,screen:{x:0,y:0,r:0,visible:false}};
  });
  let hover=-1,hidden=-1;
  let width=1,height=1;
  const scratch=V();
  function projectStars(time,dt){
    const cameraAngle=Math.atan2(camera.position.x,camera.position.z);
    for(let s of stars){
      const {index,holder,gem,angle,r,tilt,screen}=s;
      const emphasis=hover===index?1:0;
      s.level+=(emphasis-s.level)*(1-exp(-dt*12));
      const eye=camera.position;
      const top=index===0;
      const floating=sin(time*1.46+index*1.96);
      holder.position.y=s.pos.y+(top?.009:.018)*floating;
      if(!top){
        const extra=.046*s.level;
        holder.position.x=s.pos.x+extra*sin(angle);
        holder.position.z=s.pos.z+extra*cos(angle);
      }
      holder.quaternion.copy(camera.quaternion);
      holder.rotateZ(tilt+sin(time*.87+index)*.032);
      // Approximate the canopy by a cone for smooth occlusion near its silhouette.
      const facing=(eye.x*sin(angle)+eye.z*cos(angle)-hypot(s.pos.x,s.pos.z)+.441*(eye.y-s.pos.y))
          /max(.01,eye.distanceTo(s.pos));
      const exposed=top?1:smooth(-.38,-.117,facing);
      holder.scale.setScalar(r*exposed*(1+s.level*.19));
      gem.rotation.y=.17*sin(time*.86+index*2.55)+.116+(top?0:.23*sin(angle-cameraAngle));
      gem.rotation.x=.095*cos(time*.8+index);
      const active=options.isActive(index)&&exposed>.12;
      holder.visible=active&&hidden!==index;
      // Anchor the tap target to the branch, independent of the gem's small bob.
      scratch.copy(s.pos).applyMatrix4(camera.matrixWorldInverse);
      const depth=-scratch.z;
      scratch.applyMatrix4(camera.projectionMatrix);
      screen.x=(1+scratch.x)*width*.5;
      screen.y=(1-scratch.y)*height*.5;
      screen.r=height*.5*camera.projectionMatrix.elements[5]*r*exposed/max(.01,depth);
      screen.visible=active&&depth>0
                      &&abs(scratch.x)<1.08&&abs(scratch.y)<1.08;
    }
    options.onProjection(stars.map(s=>s.screen));
  }
  function particles(){
    const dustCount=1144;
    const geom=new T.BufferGeometry();
    const locations=[],seeds=[];
    for(let i=0;i<dustCount;i++){
      locations.push(R(-1,1),R(-.19,1.18),random());
      seeds.push(random(),R(0,6.283),i<150?1:0);
    }
    geom.setAttribute('position',new T.Float32BufferAttribute(locations,3));
    geom.setAttribute('seeds',new T.Float32BufferAttribute(seeds,3));
    const snowMaterial=new T.ShaderMaterial({
      uniforms:shared,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        attribute vec3 seeds;
        uniform float clock,snow;
        uniform vec2 panel,drift,screenMid;
        varying vec4 variation;
        void main(){
          float speed=position.z;
          float fw=panel.y/panel.x;
          float t=clock*.019*(.26+speed*1.36);
          float h=fract(position.y-t)-.5;
          float x=position.x+sin(seeds.y+clock*.392)*.018+t*.137+drift.x*.114*speed;
          x=fract((x+1.)*.5)*2.-1.;
          float near=smoothstep(.87,1.,speed);
          float rad=.00093+speed*.0022+near*.0073;
          float intensity=(.28+.62*seeds.x)*(.61+.33*sin(clock*1.9+seeds.y))*(1.-.34*near);
          float gold=seeds.z;
          if(gold>.5){
            x=(screenMid.x-.5)*2.+position.x*fw*(.29+.54*seeds.x);
            h=fract(position.y*.71+sin(clock*.43+seeds.y)*.013+clock*.009)-.5;
            rad=.0022+.009*seeds.x;
            intensity*=.78;
          }
          variation=vec4(intensity,near,gold,seeds.x);
          gl_Position=vec4(x,h*2.,.29+.706*(1.-speed),1.);
          gl_PointSize=max(1.,rad*panel.y);
        }
      `,
      fragmentShader:`
        uniform float snow;
        varying vec4 variation;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float blur=variation.y;
          float alpha=mix(1.-smoothstep(.26,1.,r),exp(-r*r*1.94)*(1.-smoothstep(.69,1.,r)),blur);
          vec3 col=vec3(.81,.921,1.);
          if(variation.z>.5){
            alpha=.87*exp(-r*r*13.)+.36*exp(-r*r*3.4);
            col=vec3(1.,.61,.21);
          }
          float factor=variation.z>.5?1.:snow;
          gl_FragColor=vec4(col*variation.x*alpha*factor,1.);
        }
      `
    });
    let particles=new T.Points(geom,snowMaterial);
    particles.renderOrder=21;particles.frustumCulled=false;scene.add(particles)
  }
  particles();

