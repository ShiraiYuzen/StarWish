'use strict';
// Optional local preview. Only one HTML file is served. Run with --check for a loopback test.
const fs=require('fs'),os=require('os'),path=require('path'),http=require('http'),crypto=require('crypto');
const {spawn}=require('child_process');
function field(a,b) {
  let r=0;
  for(let i=0;i<8;i++){if(b&1)r^=a;b>>=1;a=(a<<1)^((a&128)?285:0)}
  return r;
}
function qr(link){
  const raw=Buffer.from(link,'ascii');
  if(raw.length>53)throw Error('Link too long');
  const words=[...Buffer.from('4'+raw.length.toString(16).padStart(2,'0')+raw.toString('hex')+'0','hex')];
  for(let j=0;words.length<55;j++)words.push(j%2?17:236);
  let p=[1],root=1;
  for(let i=0;i<15;i++){
    const b=Array(p.length+1).fill(0);
    p.forEach((v,k)=>{b[k]^=v;b[k+1]^=field(v,root)});
    p=b;root=field(root,2);
  }
  const ecc=words.concat(Array(15).fill(0));
  for(let i=0;i<55;i++){const f=ecc[i];p.forEach((v,j)=>ecc[i+j]^=field(f,v))}
  const bits=words.concat(ecc.slice(-15)).map(v=>v.toString(2).padStart(8,'0')).join('')+'0000000';
  const grid=Array.from({length:29},()=>Array(29).fill(null));
  for(let i=0;i<29;i++)grid[i][6]=grid[6][i]=i%2===0;
  for(const [x,y,l] of [[3,3,4],[3,25,4],[25,3,4],[22,22,2]]){
    for(let j=-l;j<=l;j++)for(let i=-l;i<=l;i++){
      if(y+j<0||x+i<0||y+j>=29||x+i>=29)continue;
      const d=Math.max(Math.abs(j),Math.abs(i));
      grid[y+j][x+i]=l===2?d!==1:d!==2&&d!==4
    }
  }
  grid[21][8]=true;
  let best=Infinity,output;
  for(let mask=0;mask<8;mask++){
    const g=grid.map(row=>row.slice()),cat=8|mask;
    let data=cat<<10;
    for(let k=14;k>=10;k--)if((data>>k)&1)data^=0x537<<(k-10);
    const f=((cat<<10)|data)^0x5412;
    for(let i=0;i<15;i++){
      const v=!!((f>>i)&1);
      if(i<=7)g[i<6?i:i+1][8]=v;
      else g[8][i===8?7:14-i]=v;
      if(i<8)g[8][28-i]=v;
      else g[14+i][8]=v;
    }
    let idx=0,up=true;
    for(let x=28;x>=1;x-=2){
      if(x===6)x--;
      for(let row=0;row<29;row++)for(const u of [x,x-1]){
        const y=up?28-row:row;if(g[y][u]!==null)continue;
        const a=u*y,flag=[(u+y)%2,y%2,u%3,(u+y)%3,((y>>1)+Math.floor(u/3))%2,a%2+a%3,(a%2+a%3)%2,((u+y)%2+a%3)%2][mask];
        g[y][u]=(bits[idx++]==='1')!==(flag===0);
      }
      up=!up;
    }
    let score=0;
    for(let i=0;i<29;i++){
      for(const row of [g[i],g.map(r=>r[i])]){
        let run=1;
        for(let j=1;j<29;j++){run=row[j]===row[j-1]?run+1:1;if(run>4)score+=run===5?3:1}
        score+=40*(row.map(Number).join('').match(/00001011101|10111010000/g)||[]).length
      }
      if(i<28)for(let j=0;j<28;j++)if(g[i][j]===g[i+1][j]&&g[i][j]===g[i][j+1]&&g[i][j]===g[i+1][j+1])score+=3
    }
    if(score<best){best=score;output=g}
  }
  return output
}
function picture(url){
  const gen=qr(url).map((row,y)=>row.map((on,x)=>on?'M'+x+' '+y+'h1v1h-1Z':'').join('')).join('');
  return '<svg viewBox="-4 -4 37 37" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect x="-4" y="-4" width="37" height="37" fill="white"/><path fill="#051329" d="'+gen+'"/></svg>'
}
function guide(links,name,tagged){
  const cards=links.map(u=>'<article>'+picture(u)+'<span>'+u+'</span></article>').join('');
  const title=name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const extra=links.length>1?'检测到多个本机网络地址，可依次尝试上面的二维码。<br>':'';
  const hint=tagged?'这个文件包含相册内容，仅向信任的人展示二维码。':'现在展示的是空白模板。也可在手机中通过「保存与分享」打开已备份的 HTML 相册。';
  return fs.readFileSync(path.join(__dirname,'phone.html'),'utf8').replace('$cards$',()=>cards)
    .replace('$name$',()=>title).replace('$hint$',()=>hint).replace('$extra$',()=>extra);
}
function serve(ip,port,route,content){
  const bytes=Buffer.isBuffer(content)?content:Buffer.from(content);
  const s=http.createServer((req,res)=>{
    if(!['GET','HEAD'].includes(req.method)||req.url!==route){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':bytes.length,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});
    res.end(req.method==='GET'?bytes:undefined);
  });
  return new Promise((resolve,reject)=>{
    s.once('error',reject);
    s.listen(port,ip,()=>resolve(s))
  })
}
async function preview(){
  const args=process.argv.slice(2), test=args.includes('--check');
  const selected=args.find(item=>item!=='--check');
  const file=selected?path.resolve(selected):path.join(__dirname,'..','星愿圣诞树.html');
  if(!fs.existsSync(file)||!file.toLowerCase().endsWith('.html'))throw Error('找不到预览文件，请先构建项目，或在命令后提供 HTML 文件路径。');
  const html=fs.readFileSync(file);
  const head=html.subarray(0,180000).toString();
  if(!head.includes('id="tree-data"'))throw Error('请选择星愿圣诞树的 HTML 文件。');
  const tagged=!head.includes('"mode":"template"');
  if(tagged&&!selected)throw Error('当前文件可能含有照片。请在命令后明确指定要预览的文件。');
  const ips=test?['127.0.0.1']:Object.values(os.networkInterfaces()).flat().filter(i=>!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(i.address)).map(i=>i.address);
  const route='/?t='+crypto.randomBytes(15).toString('base64url');
  const links=[],servers=[];
  for(const ip of new Set(ips)){
    for(const port of [15251,0]){
      try{
        const srv=await serve(ip,port,route,html);
        servers.push(srv);links.push('http://'+ip+':'+srv.address().port+route);break
      }catch{}
    }
  }
  if(!links.length)throw Error('没有可用的家庭网络地址，请先将电脑和 iPhone 连上同一个 Wi-Fi。');
  const home=await serve('127.0.0.1',0,'/phone',guide(links,path.basename(file),tagged));
  servers.push(home);
  const url='http://127.0.0.1:'+home.address().port+'/phone';
  if(test){
    try{
      const page=await (await fetch(url)).text();
      const payload=Buffer.from(await(await fetch(links[0])).arrayBuffer());
      const fallback=await fetch(links[0].split('?')[0]);
      if(!page.includes(links[0])||!page.includes('<svg')||!html.equals(payload)||fallback.status!==404)throw Error('Test failed');
      console.log('Local preview check OK',payload.length);
    }finally{for(const server of servers)server.close()}
    return;
  }
  console.log('\n  星愿圣诞树 · iPhone 预览\n\n  请用 iPhone 相机扫描电脑浏览器中的二维码，在 Safari 打开。\n  若浏览器未自动打开，请在电脑上访问下方地址。\n  '+url+'\n\n  仅在可信的 Wi-Fi 中预览。按 Control + C 停止。\n');
  const close=()=>{
    for(const server of servers){server.close();server.closeAllConnections?.()}
    console.log('已结束预览。');
  };
  process.once('SIGINT',close);process.once('SIGTERM',close);
  if(process.platform==='darwin'){
    const app=spawn('/usr/bin/open',[url],{stdio:'ignore'});
    app.on('error',()=>console.log('请手动在 Mac 浏览器打开上面的地址。'))
  }
}
if(require.main===module)preview().catch(e=>{console.error(e.message);process.exit(1)});
module.exports={qr,guide};
