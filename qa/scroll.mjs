export default async function scroll({go,js,send,delay,size}){
 for(const [width,height,rate] of [[1440,900,1],[390,844,4]]){
  await size(width,height)
  await send('Emulation.setCPUThrottlingRate',{rate})
  await go('?scroll='+width)
  await delay(1200)
  for(let i=0;i<150&&await js('!!document.querySelector(".entry")');i++)await delay(100)
  const result=await js(`new Promise(resolve=>{
   const bottom=document.documentElement.scrollHeight-innerHeight
   const gaps=[]
   const duration=Math.max(4200,bottom/1.35)
   let prev=0,start=0
   function step(now){
    if(!start)start=now
    if(prev)gaps.push(now-prev)
    prev=now
    const fraction=Math.min(1,(now-start)/duration)
    window.scrollTo(0,bottom*fraction)
    if(fraction<1)requestAnimationFrame(step)
    else{
     gaps.sort((a,b)=>a-b)
     resolve({frames:gaps.length,seconds:(now-start)/1000,averageFPS:Math.round(10000*gaps.length/(now-start))/10,p95GapMs:+gaps[Math.ceil(gaps.length*.95)-1].toFixed(1),maxGapMs:+gaps.at(-1).toFixed(1),over50:gaps.filter(t=>t>50).length})
    }
   }
   requestAnimationFrame(step)
  })`)
  console.log(width,JSON.stringify(result))
 }
}
