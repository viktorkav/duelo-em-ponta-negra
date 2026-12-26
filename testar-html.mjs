import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const semente=fs.existsSync('demo.json')?JSON.parse(fs.readFileSync('demo.json','utf8')).semente:6438
let browser=await chromium.launch({headless:true,args:['--disable-webgl']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
 let erros=[]
 p.on('pageerror',e=>erros.push(e.message))
 p.setDefaultTimeout(5100)
 await p.goto(pathToFileURL(process.cwd()+'/Duelo-em-Ponta-Negra.html').href)
 await p.waitForFunction('window.ready && window.arenaPronta && !window.renderArena')
 const ev=q=>p.evaluate(q),foto=n=>p.screenshot({path:'provas/alternativa-'+n+'.jpg',quality:86})
 await p.evaluate(s=>game.rand=()=>((s=s*16807%2147483647)/2147483647),semente)
 await p.waitForTimeout(360)
 const abertura=await ev('[cinema,film.currentTime,film.duration,film.error?.code]')
 console.log('Filme',abertura)
 if(abertura[0])await p.click('#skip')
 await foto('desktop')
 await p.click('#sound')
 await p.click('#go');await p.waitForFunction('!game.entrada')
 assert.deepEqual(await ev('[g.canvas.width,g.canvas.height]'),[1920,1080])
 await p.keyboard.down('ArrowRight');await p.waitForTimeout(270);await p.keyboard.up('ArrowRight')
 await p.keyboard.press('KeyS')
 await p.waitForTimeout(338)
 await foto('teclado')
 let tecla=await ev('({x:game.j.x,rec:game.registro,buffers:Object.keys(sons)})')
 console.log(tecla);assert(tecla.x>563&&tecla.buffers.length===16&&tecla.rec.some(r=>r.quem==='j'))
 await p.keyboard.press('Escape');await p.tap('#home')
 await p.setViewportSize({width:390,height:844})
 await p.click('#go');await p.waitForFunction('!game.entrada');await foto('toque')
 await ev('window.captura=true;window.recebidos=[];const cmd=game.comando.bind(game);game.comando=(k,b)=>{recebidos.push([k,b]);cmd(k,b)}')
 await p.tap('[data-k=down]');await p.tap('[data-k=especial]')
 assert.deepEqual(await ev('recebidos.filter(r=>r[1]).map(r=>r[0])'),['down','especial'])
 await ev('game.iniciar();window.captura=false')
 await p.tap('[data-k=heavy]');await p.waitForTimeout(440)
 assert(await ev("game.registro.some(x=>x.acao==='tarrafa')"))
 await p.tap('#pause');await p.tap('#reset');await p.waitForFunction('!game.entrada')
 await p.tap('[data-k=jump]')
 await p.waitForTimeout(120)
 assert(await ev("game.j.y>0"))
 await p.setViewportSize({width:844,height:390})
 await foto('paisagem')
 for(const [width,height] of [[844,390],[667,375],[568,320],[390,844],[1024,768],[1280,720]]){
   await p.setViewportSize({width,height})
   const inacessiveis=await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetWidth).filter(b=>{
    let {x,y,width,height}=b.getBoundingClientRect()
    return x<0||x+width>innerWidth||!b.contains(document.elementFromPoint(x+width/2,y+height/2))
   }).map(b=>b.textContent))
   assert.deepEqual(inacessiveis,[],width+'x'+height+' '+inacessiveis)
 }
 await p.keyboard.press('Escape');await p.tap('#home')
 await p.click('#back');await p.waitForTimeout(430)
 if(await ev('cinema'))await p.click('#skip')
 assert.deepEqual(erros,[])
 fs.writeFileSync('provas/alternativa.json',JSON.stringify({abertura,tecla,erros},null,2))
 console.log('Teclado, toque e reinício OK')
}finally{await browser.close()}



