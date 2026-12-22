import {spawn} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {preview} from 'vite'
const scenario=process.argv[2] || 'flow'
if(!['intro','flow','interact','perf','scroll'].includes(scenario))throw Error('Choose intro, flow, interact, perf or scroll')
const browser=process.env.BROWSER_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
if(!fs.existsSync(browser))throw Error('Set BROWSER_BIN to an installed Chromium browser')
const server=await preview({preview:{host:'127.0.0.1',port:4179,strictPort:true}})
const delay=n=>new Promise(r=>setTimeout(r,n))
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sable-qa-'))
const c=spawn(browser,['--headless=new','--disable-crashpad-for-testing','--disable-breakpad','--disable-crash-reporter','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-extensions','--window-size=1440,900','--user-data-dir='+profile,'--remote-debugging-port=0',process.argv.includes('fallback')?'--disable-webgl':'--enable-unsafe-swiftshader','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']})
let err=''; c.stderr.on('data',v=>err+=v);
try{
 for(let i=0;i<150&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(100)
 const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0];
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 const socket=new WebSocket(pages.find(x=>x.type==='page').webSocketDebuggerUrl)
 await new Promise(r=>socket.onopen=r);
 let id=0;const pending=new Map()
 socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}else if(m.method==='Runtime.exceptionThrown'||(m.method==='Log.entryAdded'&&m.params.entry.level==='error')){console.error(JSON.stringify(m.params).slice(0,550));process.exitCode=1}}
 const send=(method,params={})=>new Promise((resolve,reject)=>{
  const seq=++id;
  const timer=setTimeout(()=>{
   pending.delete(seq);
   reject(Error('Browser timed out at '+method));
  },20000);
  pending.set(seq,m=>{
   clearTimeout(timer);
   if(m.error)reject(Error(m.error.message));
   else resolve(m.result)
  });
  socket.send(JSON.stringify({method,params,id:seq}))
 })
 const js=async expression=>{let r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
 const shot=async name=>{if(!process.env.SABLE_SHOTS)return;const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:88});fs.writeFileSync(path.join(process.env.SABLE_SHOTS,name+'.jpg'),Buffer.from(data,'base64'))}
 const size=async (width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<=700})
 const click=async selector=>{let [x,y]=await js('(()=>{let e=document.querySelector('+JSON.stringify(selector)+'); e.scrollIntoView({block:"center",behavior:"instant"});let b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()');await delay(65);for(let type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});await delay(130)}
 const key=async key=>{for(let type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:{Escape:27,Tab:9,ArrowRight:39,Enter:13}[key]});await delay(95)}
 const go=async url=>{await send('Page.navigate',{url:'http://127.0.0.1:4179/'+url});await delay(400);for(let n=0;n<50&&!await js('!!document.querySelector(".hero")');n++)await delay(100)}
 await send('Page.enable');await send('Runtime.enable');await send('Log.enable');await send('Network.enable')
 console.log('Browser',await js('navigator.userAgent'))
 await import('./'+scenario+'.mjs').then(m=>m.default({js,send,delay,go,size,shot,key,click}))
 await Promise.race([send('Browser.close').catch(()=>{}),delay(1200)])
 socket.close()
}catch(e){console.error(e,err.slice(-800));process.exitCode=1}finally{
 c.kill();server.httpServer.close();
 await delay(500)
 if(path.dirname(profile)===path.resolve(os.tmpdir()) && path.basename(profile).startsWith('sable-qa-')){
  try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{console.warn('Temporary profile still in use',profile)}
 }
 process.exit()
}
