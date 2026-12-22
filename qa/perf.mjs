// Browser-level observables for short lab visits. The worst Event Timing
// interaction is an INP proxy. No field data is collected.
export default async function measure({go,js,send,delay,click,size,key}) {
 function observe(){
  sessionStorage.removeItem('sable-entry-v3')
  const record=window.metrics={lcp:0,cls:0,interactions:{},longTasks:0}
  const watch=(type,cb)=>new PerformanceObserver(list=>list.getEntries().forEach(cb)).observe({type,buffered:true,...(type==='event'?{durationThreshold:16}:{})})
  watch('largest-contentful-paint',e=>{record.lcp=e.startTime;record.element=e.element?.tagName})
  let start=-Infinity,last=-Infinity,sum=0
  watch('layout-shift',e=>{
   if(e.hadRecentInput)return
   if(e.startTime-last>=1000||e.startTime-start>=5000){sum=0;start=e.startTime}
   sum+=e.value;last=e.startTime;record.cls=Math.max(sum,record.cls)
  })
  watch('event',e=>{if(e.interactionId)record.interactions[e.interactionId]=Math.max(record.interactions[e.interactionId]||0,e.duration)})
  watch('longtask',()=>record.longTasks++)
 }
 await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe.toString()+')()'})
 await send('Network.setCacheDisabled',{cacheDisabled:true})
 for(const [width,height,rate] of [[1440,900,1],[390,844,4]]){
  await size(width,height)
  await send('Emulation.setCPUThrottlingRate',{rate})
  const samples=[]
  for(let run=1;run<=5;run++){
   await send('Network.clearBrowserCache')
   await go('?lab='+width+'-'+run)
   await delay(1550)
   for(let i=0;i<150&&await js('!!document.querySelector(".entry")');i++)await delay(100)
   if(await js('!!document.querySelector(".entry")'))throw Error('Opening did not finish')
   await click('.hero .dial button:last-child')
   await delay(350)
   await click('.lead a')
   await delay(900)
   await click('.sizes button:nth-child(7)')
   await click('.actions .solid')
   await delay(590)
   if(!await js('document.querySelector(".bag-summary-total")?.textContent.includes("940")'))throw Error('Journey failed')
   await key('Escape')
   await js('localStorage.removeItem("sable-bag");document.querySelector("#atelier").scrollIntoView()')
   await delay(900)
   await click('.tools button:nth-child(2)')
   await delay(350)
   const m=await js('window.metrics')
   const events=Object.values(m.interactions)
   const sample={lcp:m.lcp,element:m.element,cls:m.cls,interaction:events.length?Math.max(...events):null,eventGroups:events.length,longTasks:m.longTasks}
   console.log(width,run,JSON.stringify(sample))
   if(!m.lcp)throw Error('Missing LCP')
   samples.push(sample)
  }
  for(const field of ['lcp','interaction','cls']){
   const sorted=samples.map(s=>s[field]).sort((a,b)=>a-b)
   console.log(width,field,'p75',sorted[3],'worst',sorted[4])
  }
 }
}
