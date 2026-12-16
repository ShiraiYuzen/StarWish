// Height, azimuth, star radius and the tilt of each keepsake.
const STAR_LAYOUT=[
  [6.405,  0,.496, 0],
  [5.064,-14,.256,-9],
  [4.384, 45,.274, 9],
  [3.907,-36,.281,-7],
  [3.169, 12,.295, 4],
  [2.492,-48,.292,-5],
  [2.074, 43,.304, 9],
  [1.538, -6,.315,-6],
  [4.58, 169,.289, 5],
  [3.33,-127,.304,-6],
  [2.68, 137,.292, 5],
  [1.666,-168,.311, 3]
];
function framing(w,h) {
  const a=w/h;
  if(a<=1.05){
    const edge=$('lettering').getBoundingClientRect().bottom+8;
    const base=($('wishText').hidden?$('starHint'):$('wishText')).getBoundingClientRect().top-11;
    const room=Math.max(.24,(base-edge)/h);
    const size=Math.max(.781/a,.923/room);
    return {cx:.5,cy:(edge+base)/(2*h)-.022/size,size}
  }
  const size=Math.max(1,1.275/a);
  if(w<=1000&&h<=510){
    const inset=getComputedStyle($('scene'));
    const pad=name=>parseFloat(inset.getPropertyValue('--cut-'+name))||0;
    const left=pad('l'),right=pad('r'),top=pad('t'),bottom=pad('b');
    const space=Math.max(.75,1-(top+bottom)/h);
    const center=left+(w-left-right)*.608;
    return {cx:center/w,cy:top/h+.48*space,size:size/space}
  }
  return {cx:Math.min(.636,.552+.108/a),cy:.48,size}
}
