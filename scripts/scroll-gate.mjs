import { mkdir,writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { checkProduction } from './production-check.mjs';

const label=process.argv[2] || 'baseline';
const tracing=process.argv.includes('--trace');
const directory='perf-results/'+label;
await mkdir(directory,{recursive:true});

async function scrollLoop(page,record){
 return page.evaluate(record=>new Promise(done=>{
  const height=document.documentElement.scrollHeight-innerHeight;
  const gaps=[];
  let start,previous,frames=0;
  function scrollFrame(timestamp){
   start??=timestamp;
   if(previous!==undefined){
    const dt=timestamp-previous;
    if(dt>100)gaps.push(dt);
    frames++;
   }
   if(record)performance.mark('sable-frame',{startTime:timestamp});
   previous=timestamp;
   const progress=Math.min(1,(timestamp-start)/3600);
   scrollTo(0,(1-Math.abs(1-2*progress))*height);
   if(progress<1)requestAnimationFrame(scrollFrame);
   else done({frames,elapsed:timestamp-start,gaps,height});
  }
  requestAnimationFrame(scrollFrame);
 }),record);
}
async function finishTrace(session,path){
 const finished=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve));
 await session.send('Tracing.end');
 const {stream}=await finished;
 const chunks=[];
 for(;;){
  const part=await session.send('IO.read',{handle:stream});
  chunks.push(Buffer.from(part.data,part.base64Encoded?'base64':'utf8'));
  if(part.eof)break;
 }
 await session.send('IO.close',{handle:stream});
 await writeFile(path,gzipSync(Buffer.concat(chunks)));
}
await checkProduction(async(browser,url)=>{
 for(let round=0;round<(tracing?1:5);round++){
  for(const width of (round%2?[1440,390]:[390,1440])){
   const context=await browser.newContext({viewport:{width,height:width===390?844:900},isMobile:width===390,serviceWorkers:'block'});
   const page=await context.newPage();
   const session=await context.newCDPSession(page);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await session.send('Network.enable');
   await session.send('Network.setCacheDisabled',{cacheDisabled:true});
   await session.send('Emulation.setCPUThrottlingRate',{rate:4});
   await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
   await page.addInitScript(()=>new PerformanceObserver(entries=>{
    window.lastLCP=entries.getEntries().at(-1).startTime;
   }).observe({type:'largest-contentful-paint',buffered:true}));
   await page.goto(url,{timeout:90000});
   await page.waitForTimeout(2500);
   const lcp=await page.evaluate(()=>window.lastLCP);
   if(!lcp)throw Error('Missing LCP observation');
   if(tracing)await session.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-v8.cpu_profiler,blink.user_timing,v8,cc',transferMode:'ReturnAsStream'});
   const loops=[];
   for(let n=0;n<(tracing?1:5);n++)loops.push(await scrollLoop(page,tracing));
   if(tracing)await finishTrace(session,directory+'/trace-'+width+'.json.gz');
   await session.send('HeapProfiler.collectGarbage');
   const {usedSize:heap}=await session.send('Runtime.getHeapUsage');
   const triggers=await page.evaluate(async()=>{
    const chunk=performance.getEntriesByType('resource').find(e=>/\/gsap-[^/]+\.js$/.test(e.name));
    if(!chunk)return null;
    return Object.values(await import(chunk.name)).find(v=>typeof v?.getAll==='function')?.getAll().length??null;
   });
   const fps=1000*loops.reduce((a,v)=>a+v.frames,0)/loops.reduce((a,v)=>a+v.elapsed,0);
   const gaps=loops.reduce((a,v)=>a+v.gaps.length,0);
   await writeFile(directory+'/'+width+'-'+round+'.json',JSON.stringify({width,round,lcp,loops,fps,gaps,heap,triggers,errors},null,2));
   console.log(label,width,round,{lcp,fps,gaps,heap,triggers});
   await context.close();
  }
 }
});
