export default async function intro({go,js,send,size,click,key,delay,shot}) {
 const assert=async(expr,label)=>{
  if(!await js(expr))throw Error(label)
  console.log('PASS',label)
 }
 const clear=()=>js("sessionStorage.removeItem('sable-entry-v2')")
 const unlocked='!document.querySelector(".entry, [inert]") && document.documentElement.style.overflow!== "hidden"'
 const playing='document.querySelector(".entry video")?.currentTime > 0'
 for(const [width,height] of [[1440,900],[390,844]]){
  await size(width,height)
  await go('?opening='+width)
  for(let i=0;i<45&&!await js(playing);i++)await delay(100)
  await assert(playing+' && document.querySelector(".entry video").muted && !!document.querySelector("[inert]")',width+' muted playback')
  await assert('[...document.querySelectorAll(".entry button")].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44})','controls fit')
  await assert('document.querySelector(".entry video").videoWidth==='+ (width===390?1280:1920)+' && Math.abs(document.querySelector(".entry video").duration-10)<.1','intro dimensions and duration')
  await shot('opening'+width)
  if(width===1440){
   await click('.entrySound')
   await assert('!document.querySelector(".entry video").muted','enable sound')
   await key('Escape')
  }else{
   await js('document.querySelector(".entry video").addEventListener("ended",()=>window.filmComplete=true)')
   await delay(2300)
   await shot('reveal'+width)
   for(let i=0;i<150&&!await js(unlocked);i++)await delay(100)
   await assert('window.filmComplete','natural film end')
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
 const film='document.querySelector(".cinema video")'
 for(const width of [1920,1280]){
  if(width===1280)await click('.cinema [aria-label="Full HD"]')
  for(let i=0;i<60&&!await js(film+'?.videoWidth==='+width);i++)await delay(100)
  await assert(film+'?.videoWidth==='+width+' && Math.abs('+film+'.duration-10)<.1','campaign '+width)
 }
 await key('Escape')
 await clear()
 await go('?direct#boot')
 await assert(unlocked,'deep link')
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await go('?reduced')
 await assert(unlocked+' && !performance.getEntriesByType("resource").some(e=>e.name.includes("instinct"))','reduced motion without download')
 await send('Emulation.setEmulatedMedia',{features:[]})
 await send('Page.addScriptToEvaluateOnNewDocument',{source:'HTMLMediaElement.prototype.play=()=>Promise.reject(new Error("Autoplay blocked"))'})
 await clear()
 await go('?blocked')
 await assert(unlocked,'blocked autoplay exits')
}
