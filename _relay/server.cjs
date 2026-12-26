'use strict';
const net = require('node:net');
const http = require('node:http');
const {readFileSync} = require('node:fs');
const {spawn} = require('node:child_process');
const {randomBytes} = require('node:crypto');
const {WebSocketServer} = require('ws');

const host='play.simpfun.cn', port=16284;
const loopback='127.0.0.1', site='https://laowudsj.github.io';
const viaPort=25568;
const capacity=5, MiB=1024*1024;
const starts=[], tickets=new Map();
let ready=false, stopping=false, budget=320*MiB;
const full=()=>wss.clients.size>=capacity || budget<=0;
const page=readFileSync('game.html','utf8')
  .replace('<head>', '<head><base href="'+site+'/lwdsj/">')
  .replace('<body>', '<body data-relay="self">');
const server=http.createServer({requestTimeout:10000,headersTimeout:8000},(req,res)=>{
  const reply=(s,data='')=>{res.writeHead(s);res.end(data)};
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Referrer-Policy','same-origin');
  if(req.method==='GET'){
    if(req.url==='/healthz')return reply(ready?200:503,ready?'ready':'starting');
    if(req.url==='/' || req.url==='/game.html?join=1&v=26.3'){
      if(req.url==='/'){res.setHeader('Location','/game.html?join=1&v=26.3');return reply(302)}
      res.setHeader('Content-Type','text/html; charset=utf-8');
      return reply(200,page);
    }
  }
  if(req.method!=='POST'||req.url!=='/session')return reply(404);
  const origin=req.headers.origin;
  const own=(process.env.RENDER_EXTERNAL_URL||process.env.TEST_ORIGIN||'').replace(/\/$/,'');
  if(!origin || (origin!==site && origin!==own))return reply(403);
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');
  if(!ready)return reply(503);
  if(full()||tickets.size>=60)return reply(429);
  const id='/play/'+randomBytes(16).toString('hex');
  tickets.set(id,Date.now()+300000);
  return reply(200,id);
});
const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:MiB});
setInterval(()=>{
  for(const [k,v] of tickets)if(v<=Date.now())tickets.delete(k);
  for(const client of wss.clients){
    if(!client.alive){client.terminate();continue}
    client.alive=false;client.ping();
  }
},20000).unref();
server.on('upgrade',(req,socket,head)=>{
  socket.on('error',()=>socket.destroy());
  const now=Date.now();
  while(starts.length && starts[0]<now-60000)starts.shift();
  const path=req.url.split('?')[0];
  if(!ready||full()||req.headers.origin!=='https://mcraft.fun'||!(tickets.get(path)>now)||starts.length>=10)
    return socket.destroy();
  tickets.delete(path);
  starts.push(now);
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
});

function readInt(b,i){
  let x=0;
  for(let j=0;j<3;j++){
    if(i+j>=b.length)return;
    x|=(b[i+j]&127)<<(7*j);
    if(b[i+j]<128)return [x,i+j+1];
  }
  throw Error('Invalid prefix');
}
// Accept only Java 769 login. Discard the requested host and port.
function handshake(buf){
  const prefix=readInt(buf,0);
  if(!prefix)return;
  const [len,pos]=prefix,limit=pos+len;
  if(len<7||len>768)throw Error('Invalid length');
  if(buf.length<limit)return;
  const [ver,p]=readInt(buf,pos+1),[nameSize,n]=readInt(buf,p);
  if(buf[pos]!==0||ver!==769||n+nameSize+3!==limit||buf[limit-1]!==2)throw Error('Invalid handshake');
  const name=Buffer.from(host);
  const hello=Buffer.concat([Buffer.from([0,129,6,name.length]),name,Buffer.from([port>>8,port&255,2])]);
  return Buffer.concat([Buffer.from([hello.length]),hello,buf.subarray(limit)]);
}
wss.on('connection',ws=>{
  let out=0,started=Date.now(),tcp,buf=Buffer.alloc(0),closed=false,left=64*MiB;
  ws.alive=true;
  const meter=process.env.TEST_ORIGIN && setInterval(()=>console.log(JSON.stringify({elapsed:Date.now()-started,toBrowser:out,combined:64*MiB-left})),5000);
  ws.once('close',()=>clearInterval(meter));
  ws.on('pong',()=>ws.alive=true);
  const timer=setTimeout(end,25000);
  function end(){
    if(closed)return;
    closed=true;clearTimeout(timer);tcp?.destroy();ws.terminate();
    console.log(JSON.stringify({elapsed:Date.now()-started,toBrowser:out,combined:64*MiB-left}));
  }
  function consume(n){
    budget-=n;left-=n;
    return budget>=0 && left>=0;
  }
  ws.on('close',end);ws.on('error',end);
  ws.on('message',(chunk,binary)=>{
    if(!binary||closed||!consume(chunk.length))return end();
    if(tcp){
      if(tcp.writableLength>2*MiB)return end();
      tcp.write(chunk);return;
    }
    if(buf.length+chunk.length>4096)return end();
    buf=Buffer.concat([buf,chunk]);
    try{
      const hello=handshake(buf);
      if(!hello)return;
      tcp=net.connect(viaPort,loopback);
      tcp.setNoDelay(true);tcp.setTimeout(45000,end);
      tcp.on('error',end);tcp.on('close',end);
      tcp.on('data',b=>{
        clearTimeout(timer);
        if(!consume(b.length)||ws.bufferedAmount>8*MiB)return end();
        if(ws.readyState===1){out+=b.length;ws.send(b)}
      });
      tcp.write(hello);
      buf=null;
    }catch{end()}
  });
});

function run(){
  const jvm=spawn(process.env.TEST_JAVA||'java',[
    '-Xmx272m','-XX:TieredStopAtLevel=1','-XX:ReservedCodeCacheSize=40m','-XX:+UseSerialGC','-XX:ActiveProcessorCount=2','-XX:MaxDirectMemorySize=64m',
    '-Dio.netty.eventLoopThreads=2','-Djava.awt.headless=true','-Dfile.encoding=UTF-8',
    '-jar',process.env.TEST_JAR||'../via.jar','cli',
    '--bind-address',loopback+':'+viaPort,'--backend-address',host+':'+port,
    '--backend-version','"26.3"','--log-ips','false','--auth-method','NONE',
    '--rewrite-transfer-packets','false'
  ],{cwd:'work',stdio:['ignore','pipe','pipe'],windowsHide:true});
  for(const stream of [jvm.stdout,jvm.stderr])stream.on('data',data=>{
    const msg=String(data);
    if(msg.includes('Switching to PLAY state'))console.log('PLAY');
    if(msg.includes('OutOfMemoryError'))console.error('JVM out of memory');
    if(msg.includes('Binding proxy server to')&&!ready){
      const probe=()=>{const s=net.connect(viaPort,loopback);
        s.on('error',()=>{if(!stopping)setTimeout(probe,400)});
        s.once('connect',()=>{s.destroy();ready=true;console.log('Ready')});
      };
      probe();
    }
  });
  function stop(code){
    if(stopping)return;
    stopping=true;ready=false;
    for(const ws of wss.clients)ws.terminate();
    server.close();jvm.kill();process.exit(code);
  }
  process.on('exit',()=>jvm.kill()); if(process.send)process.on('disconnect',()=>stop(0));
  for(const sig of ['SIGTERM','SIGINT'])process.on(sig,()=>stop(0));
  jvm.on('error',()=>stop(1));
  jvm.on('exit',()=>stop(1));
  setTimeout(()=>{if(!ready)stop(1)},150000).unref();
  server.listen(Number(process.env.PORT||10000),process.env.TEST_ORIGIN?loopback:'0.0.0.0');
}
if(require.main===module)run();
module.exports={handshake,server,wss};
