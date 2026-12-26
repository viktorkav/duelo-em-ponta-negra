// Repete a luta a partir do HTML que o gravador usa. Verifica os ossos
// depois do desenho, inclusive os dedos, contra o fim da correção da pose.
// O ajuste de altura do ator inteiro no dash não muda a pose local.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {confronto} from '../confronto.mjs'

const dir=process.argv[2]||'ciclo/provas/confronto/final'
const html=process.argv[3]||'Duelo-em-Ponta-Negra.html'
const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const saida=[]
try{
 for(const r of [1,2]){
  const p=await browser.newPage({viewport:{width:1920,height:1080}})
  const erros=[]
  p.on('pageerror',err=>erros.push(err.message.slice(0,150)))
  await p.addInitScript(()=>window.captura=true)
  await p.goto(pathToFileURL(html).href)
  await p.waitForFunction('window.arenaPronta',null,{timeout:60000})
  await p.evaluate('film.pause();cinema=true')
  await p.addScriptTag({content:'window.duelo=('+confronto.toString()+')('+r+',()=>{})'})
  const dados=JSON.parse(readFileSync(dir+'/round-'+r+'.json'))
  const prova=await p.evaluate(linha=>{
   const A=renderArena.atores,cam=renderArena.camera,atual={},G=duelo.game
   const limite={x:0,y:0},pos=cam.position.clone()
   const minimo={x:null,y:null}
   let n=0,total=0,anterior=null,giroVarrida=0
   window.auditarPose=(id,all,tick)=>{
    const grupo=atual[id]??=Object.values(all).filter(b=>b.isBone).map(b=>({
     b,q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()
    }))
    grupo.tick=tick
    for(const item of grupo){
     item.q.copy(item.b.quaternion);item.p.copy(item.b.position);item.s.copy(item.b.scale)
    }
   }
   while(G.fase!=='fim'&&n<linha.length){
    duelo.jogar()
    pintar(g,im,G,true)
    const q=linha[n]
    if(q[0]!==G.tick-1||q[1]!==G.j.estado||q[2]!==G.j.t||q[3]!==G.d.estado||q[4]!==G.d.t||q[5]!==G.fase)throw Error('Estado divergente no quadro '+G.tick)
    for(const id of ['j','d']){
     const grupo=atual[id]
     if(!grupo?.length||grupo.tick!==G.tick)throw Error('Sem solução em '+G.tick+' '+id)
     for(const {b,q,p,s} of grupo){
      if(!b.quaternion.equals(q)||!b.position.equals(p)||!b.scale.equals(s))throw Error('Pose alterada após validação em '+G.tick+' '+b.name)
      pos.setFromMatrixPosition(b.matrixWorld).project(cam)
      if(!Number.isFinite(pos.lengthSq())||Math.abs(pos.z)>1)throw Error('Projeção inválida em '+G.tick+' '+b.name)
      for(const k of ['x','y']){
       const d=Math.abs(pos[k])
       if(d>limite[k]){
        limite[k]=d
        minimo[k]={id,quadro:G.tick,osso:b.name,margemPx:(1-d)*(k==='x'?960:540)}
       }
      }
      total++
     }
    }
    // Um braço pode passar nos limites locais e ainda saltar na
    // projeção. Acompanhar a linha entre o ombro e o punho na tela.
    if(G.d.estado==='varrida'&&G.d.t>=13&&G.d.t<=24){
     const projetar=b=>pos.clone().setFromMatrixPosition(A.d.all[b].matrixWorld).project(cam)
     const v=projetar('LeftHand').sub(projetar('LeftArm'))
     const a=Math.atan2(v.y*540,v.x*960)
     if(anterior!==null){
      const delta=a-anterior
      giroVarrida=Math.max(giroVarrida,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*180/Math.PI)
     }
     anterior=a
    }else anterior=null
    n++
   }
   return {n,total,giroVarrida,ossos:[atual.j.length,atual.d.length],minimo,fim:G.fase}
  },dados)
  await p.close()
  assert.deepEqual(erros,[])
  assert.equal(prova.n,dados.length);assert.equal(prova.fim,'fim')
  assert.deepEqual(prova.ossos,[65,65])
  assert.equal(prova.total,prova.n*(prova.ossos[0]+prova.ossos[1]))
  console.log('Round',r,JSON.stringify(prova))
  saida.push(prova)
 }
 writeFileSync(dir+'/pose-desenhada.json',JSON.stringify(saida,null,2)+'\n')
 assert(saida[0].giroVarrida>0&&saida[0].giroVarrida<45,'Salto do braço de Melchior na varrida')
 for(const p of saida)assert(p.minimo.x.margemPx>=0&&p.minimo.y.margemPx>=0,'Osso fora da câmera')
}finally{await browser.close()}
