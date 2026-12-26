import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {partida} from './sim.mjs'
import {once} from 'node:events'
// A trilha de entradas é a mesma de captar.mjs. O relógio das transições CSS
// é amostrado a 30 Hz para não depender da velocidade de captura de tela.
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.error(e.message))
 await p.goto(pathToFileURL(process.cwd()+'/Duelo-em-Ponta-Negra.html').href)
 await p.waitForFunction('window.ready&&window.arenaPronta&&window.renderArena')
 await p.evaluate(()=>{window.captura=true;film.pause()})
 await p.click('#sound')
 const key=k=>p.keyboard.press(k)
 const trecho=async n=>{
  await p.evaluate(()=>{document.getAnimations().forEach(a=>{a.pause();if(a.ref==null)a.ref=0})})
  for(let i=0;i<n;i++){
   await p.evaluate(i=>{for(const a of document.getAnimations()){a.pause();a.currentTime=(a.ref||0)+i*1000/30}},i)
   const jpg=await p.screenshot({type:'jpeg',quality:96})
   if(!process.stdout.write(jpg))await once(process.stdout,'drain')
  }
  await p.evaluate(n=>{for(const a of document.getAnimations()){
   if(a.effect.getComputedTiming().iterations===Infinity)a.ref=(a.ref||0)+n*1000/30
   else {a.finish();a.play()}
  }},n)
 }
 await key('Escape');await trecho(46)
 await key('ArrowDown');await trecho(16);await key('Enter');await trecho(68)
 await key('Escape');await key('ArrowUp');await trecho(20)
 await key('Enter')
 const {game,jogar}=partida(6438,()=>{})
 const aplicar=()=>p.evaluate(obj=>{Object.assign(game,obj);pintar(g,im,game)},JSON.parse(JSON.stringify({...game,teclas:undefined,fila:[]})))
 for(let n=0;n<210;n++)jogar()
 await aplicar();await key('Escape');await trecho(39)
 await key('Enter')
 while(game.fase!=='fim'&&game.tick<700)jogar()
 await aplicar();await p.evaluate('exibir("fim")');await trecho(57)
}finally{await browser.close()}
