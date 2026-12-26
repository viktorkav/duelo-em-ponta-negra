// Câmera. Uso: node lente.mjs <pasta> [html]
// Mede quanto a câmera se mexe na luta comum e nos momentos de cinema (entrada, devolução, especiais, agarrão, contra-golpe e fim), na demo e em lutas extras.
// Luta comum: giro lateral até 2°, zoom até 0,6% por quadro (p95) e no máximo 2,5 trocas de sentido por segundo. Cinema dentro da luta: giro total até 65°, para a devolução continuar girando sem virar o palco.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2)
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number),semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente)
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const lutar=async sem=>{
 const p=await nav.newPage({viewport:{width:960,height:540}});await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href);await p.waitForFunction('window.arenaPronta',null,{timeout:90000});await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(sem=>{const c=renderArena.camera,V=c.position.clone().constructor,o=[],L=partida(sem,()=>{})
  for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();const G=L.game;pintar(g,im,G);const d=c.getWorldDirection(new V)
   // ponto da câmera no plano da luta
   const k=-c.position.z/d.z,x=c.position.x+d.x*k,y=c.position.y+d.y*k
   const cine=G.entrada?'entrada':G.fase!=='luta'||G.vencedor?'fim':G.j.estado==='devolucao'?'devolucao':G.j.estado==='especial'?'especial':G.d.estado==='cometa'?'cometa':G.j.estado==='agarrao'?'agarrao':G.fx.some(f=>f.tipo==='contra'&&G.tick-f.n<46)?'contra':''
   o.push([n,Math.atan2(-d.x,-d.z)*180/Math.PI,x,y,c.position.distanceTo(new V(x,y,0)),cine])}
  return o},sem);await p.close();return r}
try{
 const todas=await Promise.all([semente,...extras].map(lutar)),pct=(a,q)=>{const o=[...a].sort((x,y)=>x-y);return o[Math.round(q*(o.length-1))]??0}
 let ruim=0
 todas.forEach((r,i)=>{
  // 40 quadros de saída depois do cinema ainda são cinema: a câmera está voltando.
  let ult=-99;const com=[];const cin={}
  r.forEach((x,n)=>{if(x[5]){ult=n;const c=cin[x[5]]??={min:99,max:-99};c.min=Math.min(c.min,x[1]);c.max=Math.max(c.max,x[1])}else if(n-ult>40)com.push(n)})
  const giro=com.map(n=>Math.abs(r[n][1])),seg=com.filter(n=>n>=60&&com.includes(n-60)).map(n=>Math.abs(r[n][4]/r[n-60][4]-1)*100),dz=com.filter(n=>n&&com.includes(n-1)).map(n=>Math.abs(r[n][4]/r[n-1][4]-1)*100),dx=com.filter(n=>n&&com.includes(n-1)).map(n=>Math.abs(r[n][2]-r[n-1][2])*100),dy=com.filter(n=>n&&com.includes(n-1)).map(n=>Math.abs(r[n][3]-r[n-1][3])*100)
  const inv=(k,min)=>{let s=0,v=0;for(const n of com){if(!n||!com.includes(n-1))continue;const d=r[n][k]-r[n-1][k];if(Math.abs(d)<min)continue;if(s&&Math.sign(d)!==s)v++;s=Math.sign(d)}return v/(com.length/60)}
  const G=pct(giro,1),Z=pct(seg,.95),falha=G>2||pct(dz,.95)>.6||inv(4,.004)>2.5||Object.entries(cin).some(([k,c])=>k!=='entrada'&&k!=='fim'&&c.max-c.min>65);if(falha)ruim++
  console.log(`${falha?'MEXE DEMAIS ':''}luta ${i?extras[i-1]:'demo'}: comum ${com.length} de ${r.length} quadros · giro até ${G.toFixed(1)}° · zoom p95 ${Z.toFixed(1)}%/s, ${pct(dz,.95).toFixed(2)}%/quadro, inverte ${inv(4,.004).toFixed(1)}/s · lateral p95 ${pct(dx,.95).toFixed(1)} cm/quadro, inverte ${inv(2,.004).toFixed(1)}/s · vertical p95 ${pct(dy,.95).toFixed(1)} · cinema `+Object.entries(cin).map(([k,c])=>`${k} ${c.min.toFixed(0)}..${c.max.toFixed(0)}°`).join(', '))})
 console.log(ruim,'lutas com a câmera mexendo demais');if(ruim)process.exitCode=1
}finally{await nav.close()}
