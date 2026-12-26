// Tornozelo. Uso: node tornozelo.mjs <pasta> [html]
// Ângulo entre canela e pé (tornozelo ao joelho, tornozelo à base dos dedos). O mínimo é o menor valor das capturas do próprio lutador, com 2° de folga: abaixo dele a canela deita sobre o pé. Demo e lutas extras (SEMENTES=1,2 troca as extras).
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2)
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number),semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente),cap=JSON.parse(fs.readFileSync('jogo/movimentos.json','utf8')).capturas
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const lutar=async sem=>{
 const p=await nav.newPage({viewport:{width:960,height:540}});await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href);await p.waitForFunction('window.arenaPronta',null,{timeout:90000});await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(({cap,sem})=>{const A=renderArena.atores,V=A.j.all.Hips.position.clone().constructor,Q=A.j.all.Hips.quaternion.clone().constructor,o={lim:{},jogo:[]}
  const ang=(k,f,t)=>k.clone().sub(f).angleTo(t.clone().sub(f))*180/Math.PI
  for(const id of ['j','d']){let m=null;A[id].actor.traverse(x=>{if(x.isSkinnedMesh&&(!m||x.skeleton.bones.length>m.skeleton.bones.length))m=x})
   const pos={},rot={};m.skeleton.bones.forEach((b,i)=>{const n=b.name.replace('mixamorig','').replace(':',''),M=m.skeleton.boneInverses[i].clone().invert();pos[n]=new V;rot[n]=new Q;M.decompose(pos[n],rot[n],new V)})
   const st=cap.ossos.length*4+3;let min=180
   for(const txt of Object.values(cap[id])){const by=Uint8Array.from(atob(txt),x=>x.charCodeAt(0)),b=new Int16Array(by.buffer)
    for(let f=0;f+st<=b.length;f+=st)for(const L of ['Left','Right']){const q=new Q().fromArray(b,f+3+cap.ossos.indexOf(L+'Foot')*4).normalize()
     const dedo=pos[L+'ToeBase'].clone().sub(pos[L+'Foot']).applyQuaternion(rot[L+'Foot'].clone().invert()).applyQuaternion(q),joelho=pos[L+'Leg'].clone().sub(pos[L+'Foot']).applyQuaternion(rot[L+'Leg'].clone().invert())
     min=Math.min(min,dedo.angleTo(joelho)*180/Math.PI)}}
   o.lim[id]=min-2}
  const L=partida(sem,()=>{});for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();pintar(g,im,L.game);for(const id of ['j','d'])for(const l of ['Left','Right']){const a=A[id].all,w=k=>a[k].getWorldPosition(new V),x=ang(w(l+'Leg'),w(l+'Foot'),w(l+'ToeBase'));if(x<o.lim[id])o.jogo.push([n,id,l,x,L.game[id].estado])}}
  return o},{cap,sem});await p.close();return {...r,sem}}
try{
 const R=await Promise.all([semente,...extras].map(lutar)),tr=[],ab={}
 for(const {sem,jogo} of R)for(const [n,id,l,x,e] of jogo){const c=[sem,id,l].join(),u=ab[c];if(u&&n-u.ate<=2){u.ate=n;if(x<u.m){u.m=x;u.pior=n}if(!u.e.includes(e))u.e.push(e)}else tr.push(ab[c]={sem,id,l,de:n,ate:n,m:x,pior:n,e:[e]})}
 tr.sort((a,b)=>(b.sem===semente)-(a.sem===semente)||a.m-b.m);fs.writeFileSync(dir+'/tornozelo.json',JSON.stringify({limite:R[0].lim,trechos:tr},null,1))
 console.log('mínimo: Pescador',R[0].lim.j.toFixed(0)+'°, Melchior',R[0].lim.d.toFixed(0)+'°')
 for(const t of tr)console.log(`DOBRADO ${t.id==='j'?'Pescador':'Melchior'} pé ${t.l==='Right'?'D':'E'} ${t.m.toFixed(0)}° q${t.de}-${t.ate} (pior ${t.pior}) ${t.e.join('/')}${t.sem===semente?'':' · luta '+t.sem}`)
 console.log(tr.length,'trechos com o tornozelo além do que uma pessoa dobra,',tr.filter(t=>t.sem===semente).length,'na demo');if(tr.length)process.exitCode=1
}finally{await nav.close()}
