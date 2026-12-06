import { checkProduction } from './production-check.mjs';
import { mkdir,writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const directory=resolve('perf-results');
await mkdir(directory,{recursive:true});
await checkProduction(async (browser,url)=>{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},isMobile:width===390});
  const page=await context.newPage();
  const session=await context.newCDPSession(page);
  const bytes={},types=new Map(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await session.send('Network.enable');
  await session.send('Network.setCacheDisabled',{cacheDisabled:true});
  session.on('Network.responseReceived',e=>types.set(e.requestId,e.type));
  session.on('Network.loadingFinished',e=>{
   const type=types.get(e.requestId)||'Other';
   bytes[type]=(bytes[type]||0)+e.encodedDataLength;
  });
  await session.send('Emulation.setCPUThrottlingRate',{rate:4});
  await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
  await page.addInitScript(()=>{
   window.sableMetrics={lcp:null,longTasks:[],interactionMs:[]};
   for(const type of ['largest-contentful-paint','longtask','event']){
    new PerformanceObserver(list=>{
     for(const entry of list.getEntries()){
      if(type==='largest-contentful-paint')window.sableMetrics.lcp=entry.startTime;
      if(type==='longtask')window.sableMetrics.longTasks.push(entry.duration);
      if(type==='event'&&entry.interactionId)window.sableMetrics.interactionMs.push(entry.duration);
     }
    }).observe({type,buffered:true,durationThreshold:16});
   }
  });
  await page.goto(url,{timeout:90000});
  await page.waitForTimeout(2200);
  await page.locator('[data-wake]').click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(4700);
  const loops=[];
  for(let i=0;i<5;i++){
   const frames=await page.evaluate(()=>new Promise(resolve=>{
    const intervals=[];
    const start=performance.now();
    let previous=start;
    function advance(now){
     const progress=Math.min(1,(now-start)/5000);
     intervals.push(now-previous);
     previous=now;
     window.scrollTo(0,(1-Math.abs(2*progress-1))*(document.documentElement.scrollHeight-innerHeight));
     if(progress<1)requestAnimationFrame(advance);
     else resolve(intervals.slice(1));
    }
    requestAnimationFrame(advance);
   }));
   await session.send('HeapProfiler.collectGarbage');
   const heap=await session.send('Runtime.getHeapUsage');
   const triggers=await page.evaluate(async()=>{
    const chunk=performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname.match(/\/gsap-[^/]+\.js$/));
    if(!chunk)return null;
    const plugin=Object.values(await import(chunk.name)).find(value=>typeof value?.getAll==='function');
    return plugin?.getAll().length??null;
   });
   loops.push({fps:1000*frames.length/frames.reduce((a,b)=>a+b,0),gapsOver100:frames.filter(value=>value>100).length,heapBytes:heap.usedSize,triggers});
  }
  const metrics=await page.evaluate(()=>({...window.sableMetrics,overflow:document.documentElement.scrollWidth>innerWidth}));
  await writeFile(resolve(directory,'scroll-'+width+'.json'),JSON.stringify({width,loops,metrics,errors,bytes},null,2));
  await context.close();
 }
 // The preview server must keep serving while the Lighthouse subprocess runs.
 for(const device of ['mobile','desktop']){
  const args=['node_modules/lighthouse/cli/index.js',url,'--output=json','--output-path='+resolve(directory,'lighthouse-'+device+'.json'),'--only-categories=performance,accessibility,best-practices,seo','--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage','--quiet'];
  if(device==='desktop')args.push('--preset=desktop');
  await new Promise((done,fail)=>{
   const child=spawn(process.execPath,args,{stdio:'inherit',env:process.env});
   child.once('error',fail);
   child.once('exit',code=>code===0?done():fail(new Error('Lighthouse exited '+code)));
  });
 }
 console.log('Wrote production measurements to '+directory);
});
