import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const semente=fs.existsSync('demo.json')?JSON.parse(fs.readFileSync('demo.json','utf8')).semente:6438
const path='Duelo-em-Ponta-Negra.html'
const src=fs.readFileSync(path,'utf8')
const bundle=JSON.parse(src.match(/window.bundle=(.*?)<\/script>/)[1])
for(const file of Object.keys(bundle))assert(fs.readFileSync('jogo/'+file).equals(Buffer.from(bundle[file].split(',')[1],'base64')))
assert.deepEqual(Object.keys(bundle).sort(),fs.readdirSync('jogo').filter(f=>/\.(ttf|glb|json|png|jpg|webp|mp4|wav)$/.test(f)).sort())
assert.equal(Object.keys(bundle).filter(f=>f.endsWith('.wav')).length,16)
assert(Object.keys(bundle).length>=33)
const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
 const erros=[]
 p.on('pageerror',e=>erros.push(e.message))
 await p.goto(pathToFileURL(process.cwd()+'/'+path).href)
 await p.waitForFunction('window.ready&&cinema&&film.currentTime>0')
 const info=await p.evaluate('({largura:film.videoWidth,altura:film.videoHeight,duracao:film.duration})')
 assert.equal(info.largura,1920);assert.equal(info.altura,1080);assert(Math.abs(info.duracao-30)<.5)
 await p.waitForFunction('window.arenaPronta && typeof renderArena==="function"');await p.click('#sound')
 await p.evaluate(s=>game.rand=()=>((s=s*16807%2147483647)/2147483647),semente)
 await p.waitForFunction('film.currentTime>2&&!film.muted&&Object.keys(sons).length===16')
 assert.deepEqual(await p.evaluate('[g.canvas.width,g.canvas.height]'),[1920,1080])
 await p.screenshot({path:'provas/abertura.jpg'})
 await p.waitForFunction('!cinema&&film.ended&&game.fase==="menu"',null,{timeout:41000})
 assert.equal(await p.locator('#palco canvas.fundo').count(),1)
 await p.waitForTimeout(380);await p.screenshot({path:'provas/menu.jpg'});await p.click('#go');await p.waitForFunction('!game.entrada&&!!ambiente')
 await p.keyboard.press('KeyS')
 await p.waitForFunction('game.registro.some(r=>r.acao==="tarrafa")')
 await p.screenshot({path:'provas/partida.jpg'});await p.keyboard.press('Escape')
 await p.setViewportSize({width:390,height:844})
 await p.tap('#home');await p.tap('#back')
 await p.waitForFunction('cinema&&film.currentTime>0.25')
 await p.screenshot({path:'provas/repeticao.jpg'});await p.tap('#skip')
 await p.tap('#go')
 await p.waitForFunction('!game.entrada')
 await p.keyboard.down('ArrowDown')
 assert(await p.evaluate("game.teclas.has('down')"))
 await p.keyboard.up('ArrowDown')
 await p.keyboard.down('KeyD')
 assert(await p.evaluate("game.teclas.has('especial')"))
 await p.keyboard.up('KeyD')
 await p.tap('[data-k=jump]')
 await p.waitForFunction('game.j.y>0')
 assert.deepEqual(erros,[])
 fs.writeFileSync('provas/validacao.json',JSON.stringify({info,erros,arquivos:Object.keys(bundle),testes:['filme completo','som','menu automático','tarrafa por teclado','repetir','pular cena','salto por toque','agachar','especial','16 sons']},null,2))
 console.log(info,erros)
}finally{await browser.close()}



