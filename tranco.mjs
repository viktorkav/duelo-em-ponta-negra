// Tranco. Uso: node tranco.mjs <pasta> [html]
// O corpo não muda de lugar sem impulso: compara o deslocamento do lutador desenhado com o do motor, quadro a quadro. A correção de contato (separacao.mjs) pode empurrar no impacto, mas a devolução dela tem de ser gradual.
// Limite: a diferença entre desenho e motor muda no máximo 0,10 m por quadro (LIMITE=), fora do primeiro quadro de cada impacto e do agarrão, em que os dois corpos andam presos um ao outro. Demo e lutas extras (SEMENTES=1,2 troca as extras).
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2),LIM=Number(process.env.LIMITE??.10)
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number),semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente)
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const lutar=async sem=>{
 const p=await nav.newPage({viewport:{width:960,height:540}});await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href);await p.waitForFunction('window.arenaPronta',null,{timeout:90000});await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(sem=>{const A=renderArena.atores,V=A.j.all.Hips.position.clone().constructor,o=[],L=partida(sem,()=>{})
  for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();const G=L.game;pintar(g,im,G);const q=[n]
   for(const id of ['j','d']){const P=G[id];q.push([(P.x-900)/170,A[id].actor.position.x,A[id].all.Hips.getWorldPosition(new V).x,P.y,P.estado])}
   q.push(G.fx.some(f=>f.n===G.tick&&(f.tipo==='impacto'||f.tipo==='guarda'||f.tipo==='contra')));o.push(q)}
  return o},sem);await p.close();return {r,sem}}
try{
 const R=await Promise.all([semente,...extras].map(lutar)),tr=[]
 for(const {r,sem} of R)for(const [k,id] of [[1,'j'],[2,'d']]){let u
  for(let n=1;n<r.length;n++){const a=r[n-1][k],b=r[n][k],outro=r[n][3-k],d=(b[1]-b[0])-(a[1]-a[0]);if(Math.abs(d)<=LIM||r[n][3]||[a,b,outro].some(x=>/^agarra(do|o)$/.test(x[4])))continue
   const volta=Math.sign(d)===Math.sign(outro[0]-b[0])
   if(u&&n-u.ate<=2&&u.volta===volta){u.ate=n;u.soma+=d;if(Math.abs(d)>Math.abs(u.pior)){u.pior=d;u.q=n}}else tr.push(u={sem,id,de:n,ate:n,soma:d,pior:d,q:n,volta,e:b[4],ar:b[3]>0,outro:outro[4]})}}
 tr.sort((a,b)=>(b.sem===semente)-(a.sem===semente)||Math.abs(b.soma)-Math.abs(a.soma));fs.writeFileSync(dir+'/tranco.json',JSON.stringify({limite:LIM,trechos:tr},null,1))
 for(const t of tr)console.log(`TRANCO ${t.id==='j'?'Pescador':'Melchior'} ${t.volta?'puxado para o outro':'afastado'} ${Math.abs(t.soma).toFixed(2)} m em q${t.de}-${t.ate} (pior ${Math.abs(t.pior).toFixed(2)} no q${t.q}) ${t.ar?'no ar ':''}${t.e} · outro ${t.outro}${t.sem===semente?'':' · luta '+t.sem}`)
 console.log(tr.length,'trancos sem impulso,',tr.filter(t=>t.sem===semente).length,'na demo');if(tr.length)process.exitCode=1
}finally{await nav.close()}
