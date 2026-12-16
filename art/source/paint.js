'use strict';
// Winter panorama painted once at build time, two pixels per drawing unit.
let seed=8473;
const {PI,sin,cos,floor,exp,pow,max,min,sqrt}=Math, tau=PI*2;
function random() { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
const R=(a,b)=>a+random()*(b-a), choose=list=>list[floor(list.length*random())];
const mix=(a,b,t)=>a+(b-a)*t;
const dim=(a,lo=0,hi=1)=>min(hi,max(lo,a));
const noiseMap=Float32Array.from({length:65536},random);
function noise(x,y) {
  const i=floor(x),j=floor(y);
  let a=x-i,b=y-j;
  a=a*a*(3-2*a); b=b*b*(3-2*b);
  const sample=(x,y)=>noiseMap[(x&255)+((y&255)<<8)];
  return mix(mix(sample(i,j),sample(i+1,j),a),mix(sample(i,j+1),sample(i+1,j+1),a),b)
}
function fb(x,y){return .52*noise(x,y)+.25*noise(x*2.03,y*2.03)+.126*noise(x*4.01,y*4.01)+.07*noise(x*8.07,y*8.07)+.034*noise(x*16.9,y*16.9)}
function canvas(w,h){ const el=document.createElement('canvas');el.width=w;el.height=h;return el }
const W=1920,H=1080,S=2,world=canvas(W*S,H*S);
let ctx=world.getContext('2d',{willReadFrequently:true});
ctx.scale(S,S);
function gradient(x1,y1,x2,y2,stops) {
  let g=ctx.createLinearGradient(x1,y1,x2,y2);
  for(let [p,color] of stops)g.addColorStop(p,color);
  return g;
}
const vertical=(a,b,top,bottom)=>gradient(0,a,0,b,[[0,top],[1,bottom]]);
function glow(x,y,rx,ry,color,opacity=1,falloff=.36){
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
  ctx.globalAlpha*=opacity;
  let g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(falloff,color+'60');g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function dot(x,y,r,color,h=r,tilt=0){
  ctx.beginPath();ctx.ellipse(x,y,r,h,tilt,0,tau);ctx.fillStyle=color;ctx.fill()
}
function box(x,y,w,h,col) { ctx.fillStyle=col;ctx.fillRect(x,y,w,h) }
function poly(points,col,line=false,width=1){
  ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  if(line){ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()}else{ctx.fillStyle=col;ctx.fill()}
}
function stroke(x,y,u,v,col,w=1){poly([[x,y],[u,v]],col,true,w)}
function star(x,y,r,color){
  let pts=[];
  for(let i=0;i<8;i++){let s=i%2===0?1:.16,a=i*PI/4;pts.push([x+cos(a)*s*r*.77,y+sin(a)*s*r])}
  poly(pts,color)
}
function sky(){
  const shade=gradient(0,0,0,916,[[0,'#040e28'],[.3,'#092148'],[.58,'#193a67'],[.81,'#376697'],[.98,'#7890b9']]);
  box(0,0,W,H,shade);
  glow(1100,492,960,870,'#10588e',.74);
  glow(1690,597,620,526,'#6174ac',.55);
  glow(253,385,665,690,'#010b21',.83,.61);
  glow(1655,220,591,493,'#188aaa',.17);
  // Veils of high cloud, faint in the dark part of the sky.
  const mist=canvas(720,405), c=mist.getContext('2d');
  let img=c.createImageData(mist.width,mist.height),p=img.data;
  for(let y=0,i=0;y<mist.height;y++)for(let x=0;x<mist.width;x++,i+=4){
    let wx=x/110, wy=y/48;
    const f=fb(wx,wy+fb(wx,wy)*1.34);
    const g=fb(wx*1.7,wy*5.6+2.2*f+sin(wx)*2.5);
    const a=dim(f*1.76-.62)*dim(g*1.7-.37);
    p[i]=113;p[i+1]=159;p[i+2]=208;p[i+3]=floor((31+69*dim((y-161)/101))*a)
  }
  c.putImageData(img,0,0);ctx.drawImage(mist,0,0,W,H);
  for(let i=0;i<2500;i++){
    let x=R(0,W),y=R(0,772),r=pow(random(),5)*1.17+.118;
    ctx.globalAlpha=R(.26,.93)*dim(1.2-y/802);
    dot(x,y,r,choose(['#c4defe','#edfaff','#ffeace','#a3dfff']));
    if(r>.99)glow(x,y,r*7,r*7,'#96c3ff',R(.18,.49))
  }
  ctx.globalAlpha=1;
  for(let i=0;i<33;i++){
    const x=R(5,1910),y=R(27,584),r=R(1.7,6.5);
    ctx.globalAlpha=R(.46,.97);
    glow(x,y,3*r,3*r,'#aadfff',.46);star(x,y,r,'#fffce7');
  }
  ctx.globalAlpha=1;
  for(let [x,y,size] of [[745,208,116],[1503,352,79],[264,121,60]]){
    let g=gradient(x,y,x+size,y-size*.48,[[0,'#bacffcb2'],[.3,'#82c6ff40'],[1,'#a5d2ff00']]);
    poly([[x,y],[x+size,y-size*.48],[x,y+1.65]],g);
    glow(x,y,9,9,'#bbeaff',.51)
  }
}
function moon() {
  let x=1612,y=237,r=48;
  glow(x,y,500,439,'#598bf1',.18);
  glow(x,y,273,263,'#80beff',.34);
  glow(x,y,129,126,'#b8e4ff',.36);
  const moon=canvas(240,240),c=moon.getContext('2d'),pic=c.createImageData(240,240);
  for(let i=0,y0=0;y0<240;y0++)for(let x0=0;x0<240;x0++,i+=4){
    const fx=x0*.01-1.2,fy=y0*.01-1.2;
    let d=Math.hypot(fx,fy),d2=Math.hypot(fx-.353,fy+.286);
    let a=dim((1-d)*98), crater=fb(fx*5,fy*5),lit=dim((d2-.868)*8);
    let c=lit*(1-(1-crater)*.137);
    pic.data[i]=mix(98,277,c);pic.data[i+1]=mix(153,262,c);pic.data[i+2]=mix(208,228,c);pic.data[i+3]=255*a*(.059+dim(2*lit)*.94);
  }
  c.putImageData(pic,0,0);
  ctx.drawImage(moon,x-r*1.2,y-r*1.2,r*2.4,r*2.4);
  glow(x-r*.5,y+r*.6,r*1.35,r*1.35,'#fffbd2',.22)
}
function mountains(seed,h,scale,shadow,lit,snow){
  const ridge=x=>h+scale*(fb((x+933)/270,seed)*1.34+.06*noise(x*.063,seed)-.68);
  const points=[[0,1000]];
  for(let x=0;x<=W;x+=2)points.push([x,ridge(x)]);
  points.push([W,1000]);
  poly(points,vertical(h-.23*scale,h+.38*scale,shadow,lit));
  ctx.save();ctx.clip();
  for(let i=0;i<740;i++){
    let x=R(0,W),y=ridge(x),angle=R(-1.4,1.5),span=R(12,.37*scale);
    ctx.globalAlpha=R(.018,.168);
    let pts=[[x,y-8]];
    for(let j=1;j<8;j++)pts.push([x+span*j/7*angle+R(-6,6),y+span*j/7+R(-7,8)]);
    pts.push([x+R(-21,21),y-11]);poly(pts,vertical(y,y+span,snow,lit))
  }
  ctx.restore()
}
function lineOfTrees(h,amplitude,treeHeight,baseColor,tipColor,offset){
  const hill=x=>h+amplitude*(sin(x/183+offset)*.47+noise(x/153,offset)-.49);
  let pts=[[0,H]];
  for(let x=0;x<W+11;x+=4)pts.push([x,hill(x)]);pts.push([W,H]);
  poly(pts,baseColor);
  for(let x=-22;x<W+20;x+=R(1.5,4.8)){
    let height=R(.23,1.34)*treeHeight, y=hill(x)+6, w=height*R(.056,.157);
    let color=choose([baseColor,baseColor,tipColor]);
    let crown=[];
    for(let sign of [-1,1]){
      let side=[];
      for(let j=0;j<18;j++){
        const f=j/17;
        side.push([x+sign*w*f*R(.78,1.19),y-height*(1-f)]);
        side.push([x+sign*w*f*R(.27,.61),y-height*(1-f)])
      }
      crown.push(...(sign===1?side.reverse():side))
    }
    poly(crown,color)
  }
}
function slope(base,wave,c1,c2,near=false){
  const y=x=>base+wave*(.88*sin(x/211+base)+.22*sin(x/61+1));
  let p=[[0,H]];
  for(let i=0;i<W+8;i+=4)p.push([i,y(i)]);
  p.push([W,H]);
  poly(p,vertical(base-wave,base+95,c1,c2));
  if (near) {
    for(let i=0;i<200;i++){
      let x=R(0,W),h=y(x)+R(4,72);
      dot(x,h,R(1,16),choose(['#ceddfa25','#14274a16','#e5ffff20']),R(.32,1.8),R(-.117,.117))
    }
  }
  return y
}
// Needles and snow-laden boughs in the distant valley.
function pine(x,base,h,w,level) {
  const palette=[
    ['#243f61','#254567','#405d87','#6181ad','#7999c8'],
    ['#132d50','#20395a','#35537d','#5c7ba8','#8da8d4'],
    ['#081b34','#0b2443','#1a375a','#375780','#7293ba'],
    ['#061226','#071830','#132845','#263c60','#55769f']
  ][level];
  const top=base-h;
  const count=h>233?27:17;
  const light=x<820?1:-1;
  const trunk=t=> x+sin(4.4*t+x)*w*.034;
  stroke(x,base,x,top,palette[0],h*.026);
  for(let i=0;i<count;i++){
    const t=1-i/count,ty=top+h*t;
    let cx=trunk(t);
    const extent=w*pow(t,.76)*(.95+.081*sin(i*.63));
    for(let s of [-1,1,0]){
      const side=s===0?R(-.59,.59):s;
      let dest=cx+side*extent*R(.73,1.16),ny=ty-R(.017,.051)*h;
      const dir=R(.5,1);
      const pts=[];
      for(let j=0;j<11;j++){
        let u=j/10;
        const px=mix(cx,dest,u),py=ny+h*(.045+t*.044)*sin(u*PI*.64)*dir;
        pts.push([px,py])
      }
      const r=h*(.014+t*.021);
      poly([...pts,[dest,pts[10][1]+r*.37],[cx,ny+r*2]],palette[0]);
      for(let j=1;j<=10;j++) {
        let [px,py]=pts[j],y=py+R(-.13,.14)*r;
        const nr=r*R(.47,1.25)*(1-.29*j/10);
        for(let k=0;k<3;k++){
          let endx=px+side*R(.27,1.87)*nr+R(-.39,.39)*nr;
          const endy=y+nr*R(.53,1.63);
          poly([[px-nr*.39,y],[px+nr*.47,y],[endx,endy]],choose([palette[0],palette[1]]))
        }
        let dust=j>2? .87:.59;
        if(random()<dust){
          const rad=nr*R(.5,1.25);
          dot(px,y+.17*r,rad,palette[2],rad*.63,side*.17);
          dot(px+light*.09*rad,y,rad*.91,palette[3],rad*.54,side*.18);
          if(s===0||s===light||random()<.5)dot(px+light*.15*rad,y-.19*rad,rad*.67,palette[4],rad*.32,side*.23);
        }
      }
    }
  }
  for(let s of [-1,1])poly([[x,top-h*.023],[x+h*.02*s,top+h*.09],[x,top+h*.133]],palette[2]);
}
function pines(list){ for(const [x,y,h,w,l] of list)pine(x,y,h,w,l) }
function sprinkleLights(x,y,s,concentration=21) {
  for(let i=0;i<concentration;i++){
    let X=x+R(-1,1)*s,Y=y+R(-.084,.084)*s,r=R(.44,1.83);
    glow(X,Y,r*6,r*5,'#ffac42',.39);
    dot(X,Y,r,choose(['#ffe19f','#ffd29c','#fd9e50']))
  }
}
function hillscape(){
  sky();moon();
  mountains(36,682,383,'#315184','#6c91b2','#9ec9fd');
  mountains(88,706,264,'#264577','#577ba0','#aacaff');
  glow(520,722,720,100,'#97b2d8',.47);
  glow(1618,700,526,103,'#c0d8fd',.28);
  lineOfTrees(734,84,64,'#304d77','#34537c',42);
  slope(751,16,'#839bc0','#375175');
  lineOfTrees(757,55,72,'#213e64','#1a395b',48);
  sprinkleLights(653,722,123,17);sprinkleLights(1690,716,220,24);
  slope(774,27,'#758fb5','#354e76');
  lineOfTrees(795,22,65,'#183353','#193758',1);
  slope(832,14,'#a3b5d3','#4b6995');
  pines([[10,812,398,95,1],[93,848,282,59,1],[179,832,200,41,1],[240,812,132,28,1],
    [410,810,130,27,1],[475,819,186,42,1],[510,827,207,51,1],[576,822,163,46,1],[579,838,136,30,1],
    [736,846,195,44,2],[827,824,226,54,1],[1530,834,161,34,1],[1576,822,116,28,1],[1640,830,179,43,1],
    [1916,768,366,84,1],[1761,813,262,70,1]]);
  slope(840,17,'#8faacd','#486691');
}
function smallWindow(x,y,w,h,frame=true) {
  const inset=frame?2:0;
  if(frame)box(x-3,y-3,w+6,h+7,'#2a1a1f');
  box(x,y,w,h,vertical(y,y+h,'#ffbd53','#fff2ae'));
  if(frame){
    stroke(x+w/2,y,x+w/2,y+h,'#6b3825',inset);
    stroke(x,y+h*.41,x+w,y+h*.41,'#6b3825',1.8);
    box(x-3,y+h,w+6,2.4,'#ffb272');box(x-4,y+h+1,w+8,3,'#98aad2');
  }
  glow(x+w*.5,y+h*.5,2*w,2*h,'#ff9c27',.53);
}
function wall(x,y,w,h,front=false) {
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  box(x,y,w,h,front?'#482229':'#331f2b');
  for(let i=0;i<h;i+=6) {
    stroke(x,y+i,x+w,y+i,front?'#854232':'#522327',3.9);
    stroke(x,y+i-2,x+w,y+i-2,front?'#ac5837':'#6e3f3d',1);
  }
  glow(x+w/2,y+h,w*1.35,h,'#ff751c',.43);
  ctx.restore()
}
function roof(a,b,c,base){
  const [x,y]=a,[x2,y2]=b,[x3,y3]=c;
  const start=[x-base,y],end=[x2-base,y2];
  poly([start,end,b,a],vertical(y2,y,'#62769c','#d4dfef'));
  stroke(...a,...b,'#472329',12);stroke(...b,...c,'#472329',12);
  stroke(...start,...a,'#6b3941',7);
  stroke(x-base,y-2,x2-base,y2-2,'#afc5e4',6);
  for(let [u,v] of [[start,a],[a,b],[b,c],[end,b]]){
    const [px,py]=u,[qx,qy]=v;
    const length=Math.hypot(qx-px,qy-py);
    stroke(px,py-6,qx,qy-6,'#a4b8db',11);
    stroke(px,py-9,qx,qy-9,'#c2d7f4',6);
    for(let i=0;i<length;i+=R(2,6)){
      let f=i/length,X=mix(px,qx,f),Y=mix(py,qy,f);
      dot(X,Y-R(4,9),R(3,8),'#b8c9e3',R(2,6));
      if(i%4<1)poly([[X,Y],[X+.82,Y+R(4,11)],[X+2.26,Y]],'#b0cae3');
    }
    if(u!==end)for(let i=5;i<length;i+=9){
      let f=i/length,X=mix(px,qx,f),Y=mix(py,qy,f)+4;
      glow(X,Y,12,12,'#ff9f24',.79);dot(X,Y,1.58,'#fff9c5')
    }
  }
}
function chimney(x,y,w,h){
  box(x,y,w,h,'#392434');
  for(let i=0;i<7;i++)stroke(x,y+i*6,x+w,y+i*6,'#744843',3);
  box(x-3,y-1,w+6,6,'#56343c');
  dot(x+w*.5,y-2,w*.81,'#c9d6e6',4);
  for(let i=0;i<64;i++){
    let f=i/64;
    glow(x+w/2+33*f+sin(i*.14)*4,y-i*1.95,5+f*34,14+f*15,'#9fc5da',.056*(1-f))
  }
}
function cottage(x,y,s) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  glow(0,-4,280,60,'#ffd08a',.46);
  glow(8,9,154,22,'#fcc079',.68);
  // rear wing of the house
  wall(-159,-63,115,65);wall(-68,-67,80,68,true);
  poly([[-68,-62],[-28,-111],[13,-62]],'#7f3a2b');
  smallWindow(-147,-48,19,25);smallWindow(-113,-48,19,25);
  chimney(-130,-143,18,40);
  roof([-74,-64],[-28,-115],[17,-64],92);
  wall(-69,-96,75,99);wall(0,-96,119,98,true);
  poly([[0,-96],[54,-182],[119,-96]],'#633029');
  for(let i=0;i<13;i++)stroke(3+4*i,-98-i*6,113-4*i,-98-i*6,'#934d31',2);
  smallWindow(-55,-74,21,29);smallWindow(-24,-74,17,29);
  smallWindow(43,-136,22,25);
  roof([-13,-92],[54,-180],[132,-92],67);
  smallWindow(16,-81,24,36);smallWindow(83,-81,24,36);
  box(47,-71,30,72,'#331e27');
  box(50,-68,24,67,'#6c3020');smallWindow(54,-61,15,25,false);
  stroke(61,-61,61,-36,'#7c351c',2);stroke(54,-52,69,-52,'#713017',2);
  dot(70,-28,2,'#ffa84d');
  stroke(7,-94,7,0,'#371c29',5);stroke(114,-94,114,0,'#392230',6);
  box(-13,-10,145,10,'#362332');box(-13,-14,145,5,'#a4a6be');
  for(let x of [3,118,43,81])stroke(x,-91,x,-12,'#512721',4);
  for(let x of [3,81]){
    for(let i=0;i<7;i++)stroke(x+6*i,-34,x+6*i,-13,'#663324',2);
    box(x,-36,36,4,'#583331');box(x,-38,36,2,'#e4d4ce')
  }
  for(let i=0;i<3;i++) {
    box(43-i*2,-10+i*5,39+i*4,5,'#381e28');
    box(43-i*2,-10+i*5,39+i*4,2,'#ffdaa0');
  }
  for(let i=0;i<=35;i++){
    let xx=4+3.25*i, yy=-93+8*sin(i/35*PI*3)**2;
    dot(xx,yy,3,choose(['#1f4034','#1f3726','#294836']));
    if(i%3===0){glow(xx,yy,14,14,'#f19423',.82);dot(xx,yy,1.5,'#ffe8a9')}
  }
  for(let i=0;i<8;i++){
    dot(-158+i*27,1,R(17,32),'#b4c5dd',R(4,10));
  }
  glow(25,-47,177,100,'#ff9828',.23);
  glow(63,-47,68,100,'#ffa329',.43);
  for(let x of [11,113]){glow(x,-57,27,32,'#ff9929',.8);dot(x,-57,2.6,'#fffbb3')}
  ctx.restore()
}
function fence(x,y,length,slope) {
  for(let j=0;j<2;j++) {
    stroke(x,y-13-j*11,x+length,y+slope*length-13-j*11,'#243750',4);
    stroke(x,y-16-j*11,x+length,y+slope*length-16-j*11,'#9ebde1',3);
  }
  for(let i=0;i<length+1;i+=42) {
    const X=x+i,Y=y+slope*i;
    stroke(X,Y,X,Y-29,'#1c273b',7);stroke(X+1.8,Y,X+1.8,Y-30,'#474858',1.8);
    dot(X,Y-31,6,'#b7c8e8',3);
    dot(X,Y,16,'#89a1c3',4);
  }
}
function village(){
  pines([[1706,781,119,32,2],[1610,807,111,23,1]]);
  cottage(1652,816,.292);cottage(1559,824,.193);
  pines([[1710,815,141,28,2],[1754,829,247,52,2],[1859,859,352,87,2]]);
  cottage(314,866,.94);
  pines([[36,883,466,102,2],[131,886,210,45,2],[498,857,159,36,2],[561,862,196,49,2],[634,860,110,27,2]]);
  slope(869,14,'#95b1d3','#41537c',true);
  glow(358,868,216,46,'#ffd493',.53);glow(349,861,73,26,'#ffa84d',.53);
  fence(87,890,168,-.058);fence(427,878,210,-.076);fence(1615,867,252,.03);
  pines([[-6,933,546,104,3],[1896,929,544,107,2],[1803,891,282,58,2],[1945,916,372,59,3]]);
  slope(916,33,'#829fc9','#273d64',true);
  glow(388,930,197,55,'#ffd59e',.34);
  glow(1248,845,336,212,'#ffac52',.19);
  for(let i=0;i<560;i++){
    const x=R(0,W),y=R(834,H),r=R(.3,1.6);
    dot(x,y,r,'#e8fcff84',r*.65)
  }
  glow(10,389,807,551,'#02102b',.325);
  glow(1920,1071,340,563,'#08132e',.71);glow(4,1073,395,455,'#071026',.72);
}
function saveScaled(canvas0,w,h) {
  const preview=canvas(w,h);
  preview.getContext('2d').drawImage(canvas0,0,0,w,h);
  return preview.toDataURL('image/png')
}
function paintWinter(){
  hillscape();village();
  return {'winter.webp':world.toDataURL('image/webp',.925),'landscape.png':saveScaled(world,1440,810)};
};
