import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {partida} from './sim.mjs'
const semente=fs.existsSync('demo.json')?JSON.parse(fs.readFileSync('demo.json','utf8')).semente:6438
const path=process.env.PROVA||'provas/interface'
fs.mkdirSync(path,{recursive:true})
const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const erros=[],testes=[]
try{
 for(const touch of [false,true]){
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch})
 p.on('pageerror',e=>erros.push(e.message))
 const ev=q=>p.evaluate(q),key=k=>p.keyboard.press(k)
 const foto=async n=>{
  await p.evaluate(async()=>{await new Promise(requestAnimationFrame);await Promise.all(document.getAnimations().filter(a=>a.effect.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))})
  const fora=await ev(`[...document.querySelectorAll('button')].filter(b=>b.offsetWidth).filter(b=>{
    let {x,y,width,height}=b.getBoundingClientRect()
    return x<-.5||y<-.5||y+height>innerHeight+.5||x+width>innerWidth+.5||!b.contains(document.elementFromPoint(x+width/2,y+height/2))
  }).map(b=>[b.id||b.dataset.k,b.getBoundingClientRect().toJSON()])`)
  await p.screenshot({path:path+'/'+n+'.jpg',quality:95})
  assert.deepEqual(fora,[],n+' '+fora);testes.push(n)
 }
 await p.goto(pathToFileURL(process.cwd()+'/Duelo-em-Ponta-Negra.html').href)
 await p.waitForFunction('window.ready&&window.arenaPronta&&window.renderArena')
 await p.click('#skip')
 if(!touch){
  await foto('menu')
  await key('ArrowDown');assert.equal(await ev('selecionado.id'),'help');await foto('selecionar')
  await key('Enter');await foto('guia')
  await key('Escape');assert.equal(await ev('selecionado.id'),'help')
  await key('ArrowUp');await key('Enter')
  await p.waitForFunction('game.tick>=5')
  await p.waitForFunction('!game.entrada')
  for(const [k,comando] of [['ArrowDown','down'],['KeyD','especial']]){
   await p.keyboard.down(k);assert(await ev('game.teclas.has("'+comando+'")'))
   await p.keyboard.up(k);assert(!await ev('game.teclas.has("'+comando+'")'))
  }
  await key('Escape');const paused=await ev('game.tick')
  await foto('pausa');await key('ArrowDown');await key('Enter')
  await foto('consulta');await key('Escape')
  assert.deepEqual(await ev('[game.tick,tela]'),[paused,'pausa'])
  await key('Escape');await p.waitForFunction('tela==="luta"&&game.tick>'+paused)
  await key('Escape');await p.click('#reset')
  await p.waitForFunction('game.tick>0&&tela==="luta"')
  await p.evaluate('window.captura=true')
  const {game,jogar}=partida(semente,()=>{})
  for(let n=0;n<2100;n++){
    jogar()
    // Desenha os 60 quadros antes de cada foto: o corpo guarda a pose anterior, e pular direto mistura duas poses que o jogo nunca mostra.
    if([45,209,390,564,581,609].some(f=>n<f&&f-n<=60))await p.evaluate(obj=>{Object.assign(game,obj);pintar(g,im,game)},JSON.parse(JSON.stringify({...game,teclas:undefined,fila:[]})))
    if(game.fase==='ko'&&game.acabar<=50){
     await p.evaluate(obj=>{Object.assign(game,obj);pintar(g,im,game)},JSON.parse(JSON.stringify({...game,teclas:undefined,fila:[]})))
    }
    if([0,45,209,390,564,581,609].includes(n)||game.fase==='fim'){
     await p.evaluate(obj=>{Object.assign(game,obj);if(ultimo!==game.fase)exibir(game.fase==='fim'?'fim':'luta');pintar(g,im,game)},JSON.parse(JSON.stringify({...game,teclas:undefined,fila:[]})))
     await foto(game.fase==='fim'?'resultado':'luta-'+n)
    }
    if(game.fase==='fim')break
  }
  assert.equal(await ev('tela'),'fim')
  // Dois nocautes reais, com o Pescador partindo de lados opostos.
  await p.setViewportSize({width:1920,height:1080})
  for(const dir of [1,-1]){
   const x=await p.evaluate(dir=>{
    game.iniciar();game.ia=false
    game.j.x=900-dir*133;game.d.x=900+dir*133
    game.j.dir=dir;game.d.dir=-dir;game.d.vida=game.d.resto=1
    game.atacar(game.j,'direto',game.d)
    for(let i=0;i<180&&game.fase!=='fim';i++){
     game.avancar()
     if(game.fase==='ko'&&game.acabar<=50)pintar(g,im,game)
    }
    if(game.fase!=='fim'||game.vencedor!=='j')throw Error('Nocaute de teste incompleto')
    exibir('fim');pintar(g,im,game)
    return renderArena(game).osso('j','Head')[0]
   },dir)
   await foto('vitoria-'+(dir===1?'frente':'reversa'))
   const lados=await ev("['#resumo','#placar','nav'].map(q=>{const r=$(q).getBoundingClientRect();return r.left+r.width/2<innerWidth/2})")
   assert(lados.every(esquerda=>esquerda===(x>=640)),'Placar sobre o vencedor em '+x)
  }
  await p.setViewportSize({width:1280,height:720})
  await key('Enter')
  assert.deepEqual(await ev('[game.tick,game.j.vida,game.d.vida,tela]'),[0,100,100,'luta'])
  await ev('window.captura=false;game.iniciar();game.tempo=3599;game.ia=false')
  await p.waitForFunction('tela==="fim"')
  assert.equal(await ev("$('#resumo h2').textContent"),'Empate')
  await foto('empate')
  await key('Escape');assert.equal(await ev('tela'),'menu')
 }else{
  // Cenário controlado. A primeira estocada quebra a defesa. A segunda encerra a luta.
  await ev('window.captura=true')
  await p.tap('#go')
  await ev('game.iniciar();game.ia=false; game.j.vida=game.j.resto=24; game.j.guarda=12;game.d.x=game.j.x+264;game.atacar(game.d,"estoca",game.j)')
  const box=await p.locator('[data-k=guard]').boundingBox()
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]})
  await ev('for(let x=0;x<17;x++)game.avancar();pintar(g,im,game)')
  assert.equal(await ev('game.j.estado'),'defesa');await foto('guarda-baixa')
  await ev('for(let x=0;x<10;x++)game.avancar();pintar(g,im,game)')
  assert.equal(await ev('game.j.estado'),'quebra')
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await foto('quebra')
  await ev('for(let n=0;n<70;n++)game.avancar();game.d.x=game.j.x+265;game.atacar(game.d,"estoca",game.j);window.captura=false')
  await p.waitForFunction('tela==="fim"')
  assert.deepEqual(await ev("[game.vencedor,$('#resumo h2').textContent]"),['d','Derrota'])
  await foto('derrota');await p.tap('#home')
  await p.addScriptTag({content:'window.partida='+partida.toString()})
  await p.evaluate(s=>{
   const L=partida(s,()=>{})
   window.finais=[]
   for(let i=0;i<2400&&L.game.fase!=='fim';i++){
    L.jogar()
    if(L.game.fase==='ko'&&L.game.acabar<=50)finais.push(JSON.parse(JSON.stringify({...L.game,teclas:undefined,fila:[]})))
   }
   if(L.game.vencedor!=='j')throw Error('A demonstração precisa terminar com vitória do pescador.')
   window.finalDaDemo=L.game
  },semente)
  for(const [width,height] of [[390,844],[667,375],[568,320],[375,667],[820,1024],[844,390]]){
   await p.setViewportSize({width,height})
   await foto('menu-'+width);await p.tap('#help');await foto('guia-'+width);await p.tap('#leave')
   await ev('window.captura=true');await p.tap('#go');await ev('game.iniciar();game.j.energia=100;especialBotao.classList.toggle("pronto",true);pintar(g,im,game)');await foto('toque-'+width)
   if(width>height)assert(await ev(`[...botoes,$('#pause')].every(b=>b.getBoundingClientRect().top>=$('#palco').getBoundingClientRect().bottom-.5)`),'Comandos sobre a arena em '+width)
   for(const k of ['down','especial']){
    const r=await p.locator('[data-k='+k+']').boundingBox()
    const touchPoints=[{x:r.x+r.width/2,y:r.y+r.height/2}]
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
    assert(await ev('game.teclas.has("'+k+'")'))
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert(!await ev('game.teclas.has("'+k+'")'))
   }
   await p.tap('#pause')
   await foto('pausa-'+width);await p.tap('#home')
   await ev("for(const q of finais){Object.assign(game,q);pintar(g,im,game)}Object.assign(game,finalDaDemo);exibir('fim');pintar(g,im,game)")
   await foto('vitoria-'+width)
   await p.tap('#home')
  }
 }
 await p.close()
 }
 assert.deepEqual(erros,[])
 fs.writeFileSync(path+'/testes.json',JSON.stringify({erros,testes},null,2))
 console.log('OK',testes.length)
}finally{await browser.close()}





