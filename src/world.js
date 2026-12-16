// World space is Y up. All scene colours are specified directly in display space.
function createWinterScene(canvas, winter, options) {
  const T = THREE;
  const {PI, sin, cos, abs, floor, round, min, max, sqrt, pow, exp, hypot} = Math;
  const TAU=2*PI, deg=PI/180;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const Y=V(0,1,0), Z=V(0,0,1);
  const polar=(angle,r,y=0)=>V(r*sin(angle),y,r*cos(angle));
  const color=(hex,k=1)=>V((hex>>16)/255,(hex>>8&255)/255,(hex&255)/255).multiplyScalar(k);
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
  let seed=41708;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const R=(lo,hi)=>mix(lo,hi,random()), pick=list=>list[floor(random()*list.length)];
  function surface(w,h) {
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    return el.getContext('2d');
  }
  function texture(image){
    const map=new T.Texture(image);
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;
    map.needsUpdate=true;
    return map;
  }
  const params={antialias:true,alpha:false,powerPreference:'high-performance'};
  const context=canvas.getContext('webgl2',params);
  if(!context)throw new Error('WebGL2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,...params});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.03,75);
  const controls=new T.OrbitControls(camera,$('viewport'));
  controls.enableDamping=true;
  controls.dampingFactor=.104;
  controls.minDistance=4.25;
  controls.maxDistance=24.5;
  controls.minPolarAngle=.23;
  controls.maxPolarAngle=PI*.499;
  controls.zoomSpeed=.91;
  controls.panSpeed=.78;
  controls.rotateSpeed=.62;
  controls.autoRotateSpeed=.72;
  controls.enabled=false;
  const origin=V(0,3.31,0);
  const initialEye=V(0,4.85,15.4);
  camera.position.copy(initialEye);
  controls.target.copy(origin);
  controls.update();
  const uni=value=>({value});
  const shared={
    clock:uni(0), panel:uni(new T.Vector2(1,1)), drift:uni(new T.Vector2(0,0)),
    snow:uni(1), forest:uni(texture(winter)), horizon:uni(.20), screenMid:uni(new T.Vector2(.5,.5)),
    glowMap:uni(null)
  };
  const globals=`
   uniform float clock, snow, horizon;
   uniform vec2 panel, drift, screenMid;
   uniform sampler2D forest,glowMap;
   const float PI=3.14159265359;
   float sat(float x){return clamp(x,0.,1.);}
   float sq(float x){return x*x;}
   float rand(vec2 p) {
     vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
     q+=dot(q,q.yzx+19.19);
     return fract((q.x+q.y)*q.z);
   }
   float vnoise(vec2 p){
     vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
     return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+vec2(1,1)),f.x),f.y);
   }
   vec3 safeUnit(vec3 v){return v*inversesqrt(max(dot(v,v),.000000001));}
   vec3 key=normalize(vec3(-.58,.84,.51));
   vec3 fill=normalize(vec3(.74,.53,-.32));
   vec3 filament(vec3 p){
     vec2 st=vec2(atan(p.x,p.z)*.1591549431+.5, p.y/6.5);
     return texture2D(glowMap,st).rgb;
   }
   vec3 tonemap(vec3 c){
     vec3 t=max(c-.81,0.);
     return min(c,vec3(.81))+.198*(1.-exp(-t*5.05));
   }
  `;
  const varying=`varying vec3 P,N,C,F; varying vec2 Q;`;
  const vertex=`
   attribute vec3 paint,finish;
   `+varying+`
   void main(){
     Q=uv; C=paint;F=finish;
     P=(modelMatrix*vec4(position,1.)).xyz;
     N=mat3(modelMatrix)*normal;
     gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }
  `;
  function shader(fragment,extra={},vert=vertex,uniforms={}){
    return new T.ShaderMaterial({
      uniforms:{...shared,...uniforms},vertexShader:vert,
      fragmentShader:globals+varying+fragment,...extra
    })
  }
  function add(geometry,material,parent=scene,order=0){
    const mesh=new T.Mesh(geometry,material);
    mesh.renderOrder=order;parent.add(mesh);return mesh;
  }
  function rotation(x=0,y=0,z=0){return new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))}
  // Independent meshes sharing a material are submitted in one batch.
  class Batch {
    positions=[]; colors=[]; normals=[]; uv=[]; params=[]; indices=[];
    get size(){return this.positions.length/3}
    point(p,col,u=0,v=0,a=0,b=0,c=0,n=null) {
      this.positions.push(p.x,p.y,p.z);
      this.colors.push(col.x,col.y,col.z);
      this.uv.push(u,v);
      this.params.push(a,b,c);
      if(n)this.normals.push(n.x,n.y,n.z);
      return this.size-1;
    }
    quad(a,b,c,d){this.indices.push(a,b,d,b,c,d)}
    include(geo,pos,col,kind=0,variant=0,extra=0,rot=null,scale=null) {
      const start=this.size,attr=geo.attributes;
      const p=V(),normal=V();
      for(let i=0;i<attr.position.count;i++){
        p.fromBufferAttribute(attr.position,i);normal.fromBufferAttribute(attr.normal,i);
        if(scale){p.multiply(scale);normal.divide(scale).normalize()}
        if(rot){p.applyQuaternion(rot);normal.applyQuaternion(rot)}
        p.add(pos);
        this.point(p,col,attr.uv.getX(i),attr.uv.getY(i),kind,variant,extra,normal);
      }
      if(geo.index)for(let i of geo.index.array)this.indices.push(i+start);
      else for(let i=0;i<attr.position.count;i++)this.indices.push(start+i);
    }
    mesh(material,parent=scene,order=0) {
      if(!this.indices.length)return null;
      const geo=new T.BufferGeometry();
      function attrib(name,array,n=3){geo.setAttribute(name,new T.Float32BufferAttribute(array,n))}
      attrib('position',this.positions);
      attrib('paint',this.colors);
      attrib('uv',this.uv,2);
      attrib('finish',this.params);
      geo.setIndex(this.indices);
      if(this.normals.length===this.positions.length)attrib('normal',this.normals);
      else geo.computeVertexNormals();
      this.positions=this.colors=this.uv=this.params=this.indices=this.normals=null;
      return add(geo,material,parent,order)
    }
  }
  const room=add(new T.PlaneGeometry(2,2),shader(`
    void main(){
      float ratio=panel.x/panel.y;
      float width=clamp(ratio*.615,.42,1.);
      width=mix(width,1.,smoothstep(1.0,1.42,ratio));
      vec2 uv=Q;
      float lift=clamp(horizon-.231,-.63,.78);
      uv.y=Q.y-lift*(lift>0. ? 1. : 1.-Q.y*.84);
      if(lift<0.)uv.y=min(uv.y,.998);
      uv.x=.5+width*(uv.x-.5);
      if(ratio<1.1) uv.x+=.15*(1.-width);
      uv=clamp(uv+drift*vec2(.016,.027),.0002,.9998);
      vec3 col=texture2D(forest,uv).rgb;
      if(uv.y<.069) col=mix(vec3(.193,.258,.432),col,smoothstep(.0,.069,uv.y));
      float edges=1.-smoothstep(.64,1.04,length((Q-vec2(.53,.51))*vec2(1.33,1.22)));
      col*=.73+.27*edges;
      col*=1.-.28*(1.-smoothstep(0.,.14,Q.y));
      col+=(rand(gl_FragCoord.xy)-.5)*.014;
      gl_FragColor=vec4(col,1.);
    }
  `,{depthTest:false,depthWrite:false},varying+`
    void main(){Q=uv;gl_Position=vec4(position.xy,.9999,1.);}
  `),scene,-100);
  room.frustumCulled=false;
  const parts=new Batch(), ribbons=new Batch(), branches=new Batch(), snowLayers=new Batch();
  const smallSphere=new T.SphereGeometry(1,10,7), largeSphere=new T.SphereGeometry(1,22,16);
  const metalGold=color(0xffb94d), enamelRed=color(0xe31628);
  const plain=0,gloss=1,metal=2,striped=3,cloth=4,paper=5,icing=6,candle=7,wire=8;
  function orb(pos,r,col,kind=gloss,pattern=0,seed=0) {
    const size=typeof r==='number'?V(r,r,r):r;
    parts.include(size.x>.067?largeSphere:smallSphere,pos,col,kind,pattern,seed,null,size)
  }
  function bar(pos,w,h,d,col,kind=plain,rounding=.01,rot=null,pattern=0,phase=0) {
    const geo=rounding>0?new T.RoundedBoxGeometry(w,h,d,1,min(rounding,w*.25,d*.25,h*.25)):new T.BoxGeometry(w,h,d);
    parts.include(geo,pos,col,kind,pattern,phase,rot)
  }
  function cylinder(pos,r1,r2,h,col,kind=plain,rot=null,segments=20) {
    parts.include(new T.CylinderGeometry(r1,r2,h,segments),pos,col,kind,0,0,rot)
  }
  function line(points,radius,col,kind=plain,segments=12,sides=6,phase=0){
    const curve=new T.CatmullRomCurve3(points);
    parts.include(new T.TubeGeometry(curve,segments,radius,sides,false),V(),col,kind,0,phase);
  }
  function torus(pos,r,t,col,rot=null,kind=metal) {
    parts.include(new T.TorusGeometry(r,t,7,24),pos,col,kind,0,0,rot)
  }
  const solidMaterial=shader(`
    float snowflake(vec2 p){
      float d=length(p);
      float a=abs(mod(atan(p.y,p.x)+PI/6.,PI/3.)-PI/6.);
      vec2 q=vec2(cos(a),sin(a))*d;
      float stem=1.-smoothstep(.018,.042,q.y);
      float branches=(1.-smoothstep(.014,.043,abs(q.x-q.y*.85-.204)))*(1.-smoothstep(.1,.15,q.y));
      return max(stem,branches)*(1.-smoothstep(.375,.42,d));
    }
    vec3 shine(vec3 n,vec3 r,vec3 v) {
      float sky=smoothstep(.15,.77,r.y);
      float fresnel=pow(1.-sat(dot(n,v)),3.);
      float window=pow(sat(dot(r,normalize(vec3(-.57,.76,.66)))),32.);
      float stripe=smoothstep(.73,.99,sin(atan(r.x,r.z)*3.+1.));
      float bulb=pow(sat(dot(r,normalize(vec3(.57,.25,.7)))),66.);
      return vec3(.118,.157,.246)*sky + vec3(1.,.89,.72)*(window*1.49+bulb*.92+stripe*sky*.26)
           +vec3(.86,.57,.3)*fresnel*.66+vec3(.73,.83,1.)*pow(sat(dot(r,normalize(vec3(-.31,-.82,.36)))),9.)*.19;
    }
    void main() {
      vec3 v=safeUnit(cameraPosition-P),n=safeUnit(N);
      if(dot(n,v)<0.) n=-n;
      vec3 r=reflect(-v,n);
      float facing=sat(dot(v,n)),ndk=sat(dot(n,key)),ndl=sat(dot(n,fill));
      float grain=rand(floor(P.xy*665.+P.z*84.));
      float facingUp=n.y*.5+.5;
      vec3 light=vec3(.227,.271,.365)+vec3(.176,.139,.11)*facingUp+vec3(.65,.58,.51)*ndk+vec3(.31,.43,.57)*ndl;
      vec3 albedo=C; float kind=F.x;
      float heightAO=smoothstep(.01,.54,P.y);
      float bottom=smoothstep(.67,1.24,P.y);
      vec3 nearby=filament(P);
      light+=nearby.r*vec3(.54,.28,.078)+vec3(.16,.07,.02)*exp(-sq((P.y-.46)*2.));
      light*=mix(.61+.25*heightAO,1.,bottom);
      light+=vec3(.8,.36,.09)*exp(-sq(length(P-vec3(-2.716,.52,.87))*.93));
      vec3 outputColor=albedo*light;
      if(kind>.5&&kind<2.5){
        vec3 spec=shine(n,r,v);float env=sin(3.*atan(r.z,r.x)+1.1*r.y);
        if(kind<1.5){
          float pattern=0.;
          if(F.y>.5&&F.y<1.5){
            float band=smoothstep(.918,.977,cos((Q.y-.5)*52.))*(1.-smoothstep(.12,.18,abs(Q.y-.5)));
            float rosette=snowflake(vec2(fract(Q.x*7.+F.z)-.5,(Q.y-.5)*4.));
            pattern=max(band,rosette);
          }
          if(F.y>1.5)pattern=smoothstep(.39,.5,cos(Q.y*18.85+2.74*sin(Q.x*25.13)));
          vec3 c=mix(C,vec3(1.,.81,.4),pattern);
          float bounce=1.-smoothstep(-.72,-.26,r.y);
          outputColor=c*(light*.78+.068+.079*env+.17*bounce)+spec*.59+vec3(.08,.073,.068)*bounce;
          outputColor+=vec3(1.,.61,.27)*.58*pow(sat(sin(atan(r.z,r.x)*15.+P.y)),11.)*exp(-sq((r.y+.18)*14.));
        }else{
          float val=.28+.48*sat(.55+.5*n.y)+.293*sin(r.y*5.+env*.47)+.123*env;
          outputColor=C*(val+ndk*.19+grain*.16)+spec*vec3(1.,.89,.68)+.093*nearby.r;
        }
      }else if(kind>2.5&&kind<3.5){
        float t=smoothstep(-.02,.07,sin((Q.x*10.+Q.y+F.z)*6.2832));
        outputColor=mix(vec3(.96,.806,.62),vec3(.9,.017,.046),t)*light+shine(n,r,v)*.33;
      }else if(kind>3.5&&kind<4.5){
        float hem=smoothstep(.39,.414,abs(Q.x-.5))-smoothstep(.44,.468,abs(Q.x-.5));
        float silk=.51*pow(sat(dot(n,normalize(v+key))),14.)+.12*sin(P.y*336.)*.18;
        vec3 fabric=mix(C,vec3(1.,.735,.26),hem*F.y);
        outputColor=fabric*(light+silk+.04)*(.762+.29*facing)+vec3(.26,.11,.061)*silk+vec3(.21,.118,.05)*pow(1.-facing,3.);
      }else if(kind>4.5&&kind<5.5){
        float mark=0.;
        vec2 grid=Q*vec2(7.,6.);
        grid.x+=.5*mod(floor(grid.y),2.);
        if(F.y>.5&&F.y<1.5)mark=snowflake((fract(grid)-.5)*1.35);
        if(F.y>1.5&&F.y<2.5)mark=smoothstep(.93,.98,cos((Q.x+Q.y)*36.))*.71;
        if(F.y>2.5)mark=1.-smoothstep(.052,.094,length(fract(grid)-.5));
        outputColor=mix(C,vec3(1.,.82,.51),mark*.84)*light*(.96+grain*.1);
        outputColor*=.7+.3*smoothstep(.02,.41,P.y);
        outputColor*=.76+.24*sat(abs(dot(n,key)));
        outputColor+=.052*pow(1.-facing,2.);
      }else if(kind>5.5&&kind<6.5){
        outputColor=mix(vec3(.222,.33,.524),vec3(.908,.946,.988),sat(n.y*.58+.43+ndk*.12))*C;
        outputColor+=vec3(1.,.56,.17)*(.14*nearby.r+.24*nearby.g)+.051*(grain-.5);
        outputColor*=.65+.35*smoothstep(.0,.52,P.y);
      }else if(kind>6.5&&kind<7.5){
        outputColor=C;
      }
      gl_FragColor=vec4(tonemap(outputColor),1.);
    }
  `,{side:T.DoubleSide});

  // The builder places tree, decor, meadow, starlight and orbit here in that order.
  // @scene-parts
  return startOrbit();
}
