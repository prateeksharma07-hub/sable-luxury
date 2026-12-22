export default async function intro({go,js,send,size,click,key,delay,shot}) {
 const assert=async(expr,label)=>{
  if(!await js(expr))throw Error(label)
  console.log('PASS',label)
 }
 const clear=()=>js("sessionStorage.removeItem('sable-entry-v1')")
 const unlocked='!document.querySelector(".entry, [inert]") && document.documentElement.style.overflow!== "hidden"'
 const playing='document.querySelector(".entry video")?.currentTime > 0'
 for(const [width,height] of [[1440,900],[390,844]]){
  await size(width,height)
  await go('?opening='+width)
  for(let i=0;i<24&&!await js(playing);i++)await delay(100)
  await assert(playing+' && document.querySelector(".entry video").muted && !!document.querySelector("[inert]")',width+' muted playback')
  await assert('[...document.querySelectorAll(".entry button")].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44})','controls fit')
  await shot('opening'+width)
  if(width===1440){
   await click('.entrySound')
   await assert('!document.querySelector(".entry video").muted','enable sound')
   await key('Escape')
  }else{
   await delay(2300)
   await shot('reveal'+width)
   for(let i=0;i<46&&!await js(unlocked);i++)await delay(100)
  }
  await assert(unlocked,'return to shopping')
  await go('?return='+width)
  await assert(unlocked,'one intro per tab session')
  await clear()
 }
 await go('?skip')
 await click('.entrySkip')
 await assert(unlocked,'skip button')
 await click('.hero .play')
 await click('.cinema [aria-label="4K upscale"]')
 for(let i=0;i<60&&!await js('document.querySelector(".cinema video")?.videoWidth===3840');i++)await delay(100)
 await assert('document.querySelector(".cinema video")?.videoWidth===3840','UHD replay')
 await key('Escape')
 await clear()
 await go('?direct#boot')
 await assert(unlocked,'deep link')
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await go('?reduced')
 await assert(unlocked+' && !performance.getEntriesByType("resource").some(e=>e.name.includes("nocturne-"))','reduced motion without download')
 await send('Emulation.setEmulatedMedia',{features:[]})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:'HTMLMediaElement.prototype.play=()=>Promise.reject(new Error("Autoplay blocked"))'})
 await clear()
 await go('?blocked')
 await assert(unlocked,'blocked autoplay exits')
}
