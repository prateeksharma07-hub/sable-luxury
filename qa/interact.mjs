export default async({go,js,size,send,shot,delay,key,click})=>{
 const fallback=process.argv.includes('fallback')
 const check=async(expr,label)=>{if(!await js(expr)) throw Error(label);console.log("PASS",label)}
 if(fallback)await send("Emulation.setEmulatedMedia",{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await size(1440,900);await go('');await delay(850)
 if(await js('!!document.querySelector(".entry")'))await key('Escape')
 await check('document.querySelector(".mast").innerText.includes("3D Studio")&&document.querySelector(".mast").innerText.includes("Bag (0)")','nav text')
 const drag=async(selector)=>{
  const [x,y]=await js("(()=>{const b=document.querySelector('"+selector+"').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()")
  await send("Input.dispatchMouseEvent",{type:'mousePressed',button:'left',buttons:1,x,y,clickCount:1})
  for(let i=1;i<9;i++)await send("Input.dispatchMouseEvent",{type:'mouseMoved',button:'left',buttons:1,x:x+14*i,y:y+4*i})
  await send("Input.dispatchMouseEvent",{type:'mouseReleased',button:'left',buttons:0,x:x+112,y:y+32,clickCount:1})
  await delay(720)
 }
 await drag('.hero .orbital');await shot(fallback?'still':'spun')
 if(fallback){
  await check('!document.getAnimations().length','reduced motion')
  await check('!!document.querySelector(".hero .frame img")','drag to photo')
 }else await check('document.querySelector(".hero .poster").hidden','hero GL frame')
 await js('document.querySelector("#collection").scrollIntoView()');await delay(950)
 await click('#collection .dial button:last-child');await delay(680)
 await check('document.querySelector(".description h2").innerText==="Bone"','carousel to Bone')
 await drag('.centre .orbital')
 await check(fallback?'!document.querySelector(".centre canvas")':'document.querySelector(".centre .poster").hidden','carousel drag')
 await shot(fallback?'still2':'spun2')
 await js("document.querySelector('#atelier').scrollIntoView()");await delay(1100)
 if(!fallback){
  await drag('.gesture')
  await check('!!document.querySelector(".gesture canvas")','studio GL')
  await js('document.querySelector(".gesture canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()')
  await delay(400)
 }
 await check('document.querySelector(".studio").innerText.includes("PHOTO STUDIO")','six-view fallback')
 await js('document.querySelector(".gesture").focus()');await key("ArrowRight")
 await check('document.querySelector(".standin img").src.endsWith("03.webp")','keyboard rotation')
 await click('.tools button:nth-child(4)')
 await check('document.querySelector(".standin").style.transform.includes("1.2")','zoom')
 await click(".buy .under");await delay(350);await key("Escape");await delay(180)
 await check('document.activeElement===document.querySelector(".buy .under")','focus return')
 await click(".sizes button");await click(".actions .solid");await delay(370);await key('Escape');await delay(200)
 await check('document.activeElement===document.querySelector(".actions .solid")','bag focus')
 for(let [w,h] of [[320,568],[390,844],[768,1024],[844,390],[1024,650],[1366,768]]){
 await size(w,h);await js("scrollTo(0,0)");await delay(250)
 await check('document.body.scrollWidth<=innerWidth&&document.querySelector(".lead").getBoundingClientRect().bottom<=innerHeight',w+' hero and width')
 if(w===844)await shot('wide')
 }
}
