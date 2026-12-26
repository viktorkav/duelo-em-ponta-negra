import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({headless:true})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 await p.goto(pathToFileURL(process.argv[2]+'/Duelo-em-Ponta-Negra.html').href)
 await p.waitForFunction('window.ready')
 if(await p.evaluate('cinema'))await p.click('#skip')
 let res=await p.evaluate(async()=>{
  game.random=()=>.6;start()
  let a=[],last=performance.now(),cpu=[]
  const real=window.pintar;window.pintar=(...args)=>{let t=performance.now();real(...args);cpu.push(performance.now()-t)}
  for(let n=0;n<220;n++){
   if(n%41===1){game.comando('heavy');game.comando('heavy',false)}
   if(n%57===2){game.comando('light');game.comando('light',false)}
   let t=await new Promise(resolve=>requestAnimationFrame(resolve))
   if(n>=10)a.push(t-last)
   last=t
  }
  cpu.sort((x,y)=>x-y)
  return {quadros:a.length,mediaHz:Math.round(1000*a.length/a.reduce((x,y)=>x+y,0)),acima25ms:a.filter(x=>x>25).length,desenhoP95ms:Math.round(cpu[Math.floor(.95*cpu.length)]*10)/10}
 })
 console.log(JSON.stringify(res))
}finally{await browser.close()}
