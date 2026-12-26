import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {once} from 'node:events'
import {partida} from './sim.mjs'
const path=process.env.PROVA||'provas'
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await browser.newPage()
 p.on('pageerror',e=>{console.error(e.message.slice(0,220));process.exitCode=1})
 p.on('console',e=>{if(['warning','error'].includes(e.type()))console.error(e.text().slice(0,240))})
 await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(process.cwd()+'/Duelo-em-Ponta-Negra.html').href)
 await p.waitForFunction('window.arenaPronta',null,{timeout:15000})
 if(!await p.evaluate('film.pause(); cinema=true;typeof window.renderArena==="function"'))throw Error('Sem WebGL')
 const video=process.argv[2]==='video',evt=[]
 let {game,jogar}=partida(6438,(id,r)=>evt.push([game.tick*1000/60,id,r]))
 let i=0,over=0
 const frames=process.argv.slice(2).map(Number)
 const parcial=process.argv[2]==='trecho'
 for(;i<1650;i++){
  jogar()
  if(parcial&&i>frames[2])break
  if(!video&&!(parcial?i>=frames[1]:frames.includes(i)))await p.evaluate(obj=>{renderArena(obj,true);window.marcas??={};for(let f of obj.fx)if(f.ponto)window.marcas[f.n]=f.ponto},JSON.parse(JSON.stringify({j:game.j,d:game.d,tick:game.tick,fx:game.fx})))
  if(video||(parcial?i>=frames[1]:frames.includes(i))){
   const img=Buffer.from(await p.evaluate(obj=>{window.marcas??={};for(let f of obj.fx)if(f.acao&&window.marcas[f.n])f.ponto=window.marcas[f.n];pintar(g,im,obj);for(let f of obj.fx)if(f.ponto)window.marcas[f.n]=f.ponto;return g.canvas.toDataURL('image/jpeg',.96).split(',')[1]},JSON.parse(JSON.stringify({...game,teclas:[],registro:[]}))),'base64')
   if(!video&&!parcial){fs.writeFileSync(path+'/f'+String(i).padStart(4,'0')+'.jpg',img); console.error(i,game.j.estado,game.j.t,game.d.estado,game.d.t)}
   else if(!process.stdout.write(img))await once(process.stdout,'drain')
  }
  if(game.fase==='fim'&&++over>62)break
 }
 if(video||process.env.PROVA)fs.writeFileSync(path+'/partida.json',JSON.stringify({i,evt,registro:game.registro},null,2))
}finally{await browser.close()}






