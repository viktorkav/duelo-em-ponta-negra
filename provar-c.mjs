// Após a montagem, node provar-c.mjs gera a trilha e confere contatos reais.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {partida} from './sim.mjs'
import assert from 'node:assert/strict'
const dir='provas/c',cena=dir+'/r03/sem-defesa'
fs.mkdirSync(cena,{recursive:true})
fs.mkdirSync(dir,{recursive:true})
const html='Duelo-em-Ponta-Negra.html'
const semente=Number(process.env.SEMENTE||JSON.parse(fs.readFileSync('demo.json','utf8')).semente)
const nav=await chromium.launch({headless:true,args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist']})
try{
 const page=await nav.newPage({viewport:{width:1920,height:1080}})
 const erros=[]
 page.on('pageerror',e=>erros.push(e.message))
 await page.addInitScript(()=>window.captura=true)
 await page.goto(pathToFileURL(process.cwd()+'/'+html).href)
 await page.waitForFunction('window.arenaPronta')
 await page.addScriptTag({content:'window.partida='+partida.toString()})
 const {evt,prova}=await page.evaluate(s=>{
  const evt=[],prova={}
  const L=partida(s,(nome,r=1,volume=1)=>evt.push([(L.game.tick-1)*1000/60,nome,r,volume]))
  for(let n=0;n<2400&&L.game.fase!=='fim';n++)passoComSom(L.game,L.jogar)
  const golpesDaDemo=L.game.registro.filter(r=>['acerto','quebra','defesa','ataque'].includes(r.tipo)&&golpes[r.acao]?.batidas)
  prova.demo=golpesDaDemo.map(({t,acao,tipo})=>({t,acao,tipo,sons:evt.filter(([ms])=>Math.round(ms*.06)+1===t).map(e=>e[1])}))
  for(const k of ['agarrao','especial','cometa']){
   const eventos=[],batidas=[],tremores=[]
   const G=new Luta((nome,r=1,v=1)=>eventos.push({t:G.tick,nome,r,v}),()=>.5,false)
   G.iniciar()
   G.j.x=785;G.d.x=1015
   const jogador=G[autorGolpe(k)]
   G.atacar(jogador,k,jogador===G.j?G.d:G.j)
   sonorizar(G,{fase:'luta'})
   for(let i=0;i<150;i++){
    const pegou=G.d.estado==='agarrado'
    passoComSom(G)
    if(k==='agarrao'&&efeitosDaCena(G).some(f=>f.n===G.tick&&f.tipo==='impacto'))tremores.push(G.tick)
    const f=G.fx.find(f=>f.n===G.tick&&f.tipo==='impacto')
    if(f||(!pegou&&G.d.estado==='agarrado')){
     batidas.push({t:G.tick,tempo:jogador.t-1,ordem:f?.ordem,sons:eventos.filter(e=>e.t===G.tick).map(e=>e.nome)})
    }
   }
   prova[k]={batidas,eventos,tremores}
  }
  return {evt,prova}
 },semente)
 for(const {tipo,sons,acao,t} of prova.demo){
  if(tipo==='ataque')assert(sons.includes('especial')&&!sons.includes('forte'),acao+' '+t)
  else if(tipo==='defesa')assert(sons.includes('guarda')&&sons.includes(acao==='cometa'?'estrela':'guarda'))
  else assert(sons.some(n=>['leve','medio','forte'].includes(n)))
 }
 for(const [k,tempos] of Object.entries({agarrao:[6,24],especial:[16,27,38,54],cometa:[23,32,40,49]})){
  const {batidas,eventos}=prova[k]
  assert.deepEqual(batidas.map(b=>b.tempo),tempos,k)
  assert(eventos.every(e=>e.r>0&&e.v>0))
  if(k==='agarrao'){
   const queda=eventos.find(e=>e.nome==='queda'&&e.t>batidas[1].t)
   assert(queda&&batidas[0].sons.includes('rede'),'Pega e queda do agarrão')
   assert.deepEqual(eventos.filter(e=>['metal','agua','contra','forte','medio','leve'].includes(e.nome)).map(e=>[e.t,e.nome]),[[queda.t,'forte']])
   assert.deepEqual(prova[k].tremores,[queda.t],'Impacto visual do agarrão só na areia')
   console.log(k,batidas,queda)
   continue
  }
  const nomes=['leve','medio','medio','forte']
  for(const [i,b] of batidas.entries()){
   assert.equal(b.ordem,i+1)
   const nome=nomes[i]
   assert(b.sons.includes(nome),k+' '+b.t+' '+nome)
   if(k==='cometa')assert(b.sons.includes('estrela'))
  }
  assert.equal(eventos.filter(e=>['rede','leve','medio','forte'].includes(e.nome)&&e.t>0&&e.t<=batidas.at(-1).t).length,tempos.length,k)
  console.log(k,batidas)
 }
 // Lê a origem real do texto no canvas, sem confundir a escala com deslocamento.
 const hud=await page.evaluate(s=>{
  const {game:G,jogar}=partida(s,()=>{}),leituras=[],texto=g.fillText
  let vistos=[]
  g.fillText=function(msg,x,y,...args){
   if(msg==='K.O.'||msg==='Acertos'){
    const {e,f}=this.getTransform()
    vistos.push({msg,origem:[e,f],alfa:this.globalAlpha})
   }
   return texto.call(this,msg,x,y,...args)
  }
  try{
   while(G.fase!=='fim'&&G.tick<2400){
    jogar()
    const donos=[G.j,G.d].filter(p=>G.fase==='luta'&&p.combo>=2&&G.tempo-p.ultima<46)
    const fatal=G.registro.findLast(r=>r.vida===0)
    const ko=fatal&&G.tick-fatal.t>=14&&G.tick-fatal.t<44
    if(!donos.length&&G.fase!=='ko')continue
    vistos=[]
    pintar(g,im,G)
    const esperados=ko?['ko','ko']:donos.map(p=>p.id)
    if(vistos.length!==esperados.length)throw Error('Letreiro ou contador ausente/duplicado no quadro '+G.tick)
    for(const [i,v] of vistos.entries())leituras.push({...v,id:esperados[i],t:G.tick})
   }
  }finally{g.fillText=texto}
  return leituras
 },semente)
 for(const id of ['ko','j','d']){
  const serie=hud.filter(h=>h.id===id)
  if(id==='ko')assert.equal(serie.length,60,'30 quadros de K.O., duas camadas')
  if(!serie.length)continue
  const origem=serie[0].origem
  for(const h of serie){
   assert.deepEqual(h.origem,origem,h.msg+' deslocado no quadro '+h.t)
   assert(h.alfa>0,h.msg+' invisível no quadro '+h.t)
  }
  if(id!=='ko')assert.equal(origem[0]>960,id==='d','Contador sob o retrato do dono')
  console.log(id,new Set(serie.map(h=>h.t)).size,'quadros na posição',origem)
 }
 assert(hud.some(h=>h.msg==='Acertos'),'Contador ausente na partida')
 prova.hud=hud
 // Confere os dois lados do corpo em poses anteriores e posteriores ao contato.
 const ossos=await page.evaluate(()=>{
  const render=window.renderArena,leituras=[]
  window.renderArena=game=>{
   const cena=render(game),osso=cena.osso
   cena.osso=(id,nome)=>{
    const xy=osso(id,nome)
    if(['LeftHand','LeftToeBase','RightHand','RightToeBase'].includes(nome))leituras.push([id,nome,xy])
    return xy
   }
   return cena
  }
  for(const [acao,osso] of [['direto','LeftHand'],['salto','LeftToeBase'],['gancho','RightHand'],['rasteira','RightToeBase']]){
   const G=new Luta(()=>{},()=>.5,false);G.iniciar()
   const p=G[autorGolpe(acao)]
   G.atacar(p,acao,p===G.j?G.d:G.j)
   p.t=golpes[acao].inicio+1
   G.fx=[{acao,osso,tipo:'impacto',n:G.tick,dir:p.dir,x:900,y:310,forca:1}]
   pintar(g,im,G)
  }
  window.renderArena=render
  return leituras
 })
 for(const [id,nome] of [['j','LeftHand'],['j','LeftToeBase'],['d','RightHand'],['j','RightToeBase']]){
  assert(ossos.filter(([d,n,pos])=>d===id&&n===nome&&pos?.every(Number.isFinite)).length>=2,nome)
 }
 // Cena controlada em alcance médio, com IA desligada e sem comandos de guarda.
 const livre=await page.evaluate(()=>{
  const fotos=[],impactos=[],evt=[]
  const G=new Luta((nome,r=1,v=1)=>evt.push([Math.max(0,G.tick-1)*1000/60,nome,r,v]),()=>.5,false)
  G.iniciar();G.j.x=650;G.d.x=1150;G.d.energia=100
  G.atacar(G.d,'cometa',G.j);sonorizar(G,{fase:'luta'})
  for(let i=0;i<144;i++){
   passoComSom(G);pintar(g,im,G)
   fotos.push(g.canvas.toDataURL('image/jpeg',.94).split(',')[1])
   const hit=G.fx.find(f=>f.n===G.tick&&f.tipo==='impacto'&&f.acao==='cometa')
   if(hit)impactos.push({quadro:G.tick,ordem:hit.ordem,t:G.d.t-1})
  }
  return {fotos,impactos,evt}
 })
 assert.deepEqual(livre.impactos.map(i=>i.t),[23,32,40,49])
 assert.deepEqual(livre.impactos.map(i=>i.ordem),[1,2,3,4])
 for(const [i,jpg] of livre.fotos.entries())fs.writeFileSync(cena+'/'+String(i+1).padStart(4,'0')+'.jpg',Buffer.from(jpg,'base64'))
 fs.writeFileSync(cena+'/partida.json',JSON.stringify({i:livre.fotos.length,evt:livre.evt,impactos:livre.impactos},null,1))
 execFileSync('ffmpeg',['-v','error','-y','-framerate','60','-i',cena+'/%04d.jpg','-c:v','h264_videotoolbox','-b:v','28M','-pix_fmt','yuv420p',cena+'/luta.mp4'])
 execFileSync(process.execPath,['mixar.mjs',cena])
 console.log('Estrela-Guia sem defesa',livre.impactos)
 assert.deepEqual(erros,[])
 fs.writeFileSync(dir+'/sons.json',JSON.stringify({semente,evt},null,1))
 fs.writeFileSync(dir+'/sincronia.json',JSON.stringify({...prova,ossos},null,1))
}finally{await nav.close()}
