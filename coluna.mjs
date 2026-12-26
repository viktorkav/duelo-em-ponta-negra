// Coluna. Uso: node coluna.mjs <pasta> [html]
// Cada vértebra pode estar dentro do limite e a soma dobrar o tronco ao meio. Mede o tórax (Spine2) em relação à bacia, com o repouso como zero: positivo é para trás, negativo é para a frente; lado e giro à parte.
// O limite para trás é LIMITE= (padrão 45°, o que uma pessoa sem treino de ginasta faz com folga). As capturas do jogo aparecem só como comparação. Demo e lutas extras (SEMENTES=1,2 troca as extras).
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2),LIM=Number(process.env.LIMITE??45)
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number),semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente),cap=JSON.parse(fs.readFileSync('jogo/movimentos.json','utf8')).capturas
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const lutar=async sem=>{
 const p=await nav.newPage({viewport:{width:960,height:540}});await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href);await p.waitForFunction('window.arenaPronta',null,{timeout:90000});await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(({cap,sem})=>{const A=renderArena.atores,V=A.j.all.Hips.position.clone().constructor,Q=A.j.all.Hips.quaternion.clone().constructor,o={cap:{},jogo:[]},G=180/Math.PI,P={}
  for(const id of ['j','d']){let m=null;A[id].actor.traverse(x=>{if(x.isSkinnedMesh&&(!m||x.skeleton.bones.length>m.skeleton.bones.length))m=x})
   const pos={},rot={};m.skeleton.bones.forEach((b,i)=>{const n=b.name.replace('mixamorig','').replace(':',''),M=m.skeleton.boneInverses[i].clone().invert();pos[n]=new V;rot[n]=new Q;M.decompose(pos[n],rot[n],new V)})
   const up=pos.Neck.clone().sub(pos.Hips).normalize(),lat=pos.LeftArm.clone().sub(pos.RightArm).projectOnPlane(up).normalize(),fr=lat.clone().cross(up).normalize()
   if(fr.dot(pos.LeftToeBase.clone().sub(pos.LeftFoot))<0)fr.negate();P[id]={rot,up,lat,fr}}
  // rotação do tórax no referencial da bacia de repouso
  const ang=(id,rel)=>{const {rot,up,lat,fr}=P[id],u=up.clone().applyQuaternion(rel);return [Math.atan2(-u.dot(fr),u.dot(up))*G,Math.asin(Math.max(-1,Math.min(1,u.dot(lat))))*G]}
  const relativo=(id,qb,qt)=>{const {rot}=P[id];const db=qb.clone().multiply(rot.Hips.clone().invert()),dt=qt.clone().multiply(rot.Spine2.clone().invert());return db.invert().multiply(dt)}
  const cad=['Spine','Spine1','Spine2']
  const st=cap.ossos.length*4+3
  for(const id of ['j','d']){o.cap[id]={};for(const [clipe,txt] of Object.entries(cap[id])){const by=Uint8Array.from(atob(txt),x=>x.charCodeAt(0)),b=new Int16Array(by.buffer);let max=-999
    for(let f=0;f+st<=b.length;f+=st){const q=P[id].rot.Hips.clone();for(const n of cad)q.multiply(new Q().fromArray(b,f+3+cap.ossos.indexOf(n)*4).normalize());max=Math.max(max,ang(id,relativo(id,P[id].rot.Hips,q))[0])}
    o.cap[id][clipe]=max}}
  const L=partida(sem,()=>{});for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();pintar(g,im,L.game);for(const id of ['j','d']){const a=A[id].all,w=k=>a[k].getWorldQuaternion(new Q);const [t,l]=ang(id,relativo(id,w('Hips'),w('Spine2')));o.jogo.push([n,id,t,l,L.game[id].estado])}}
  return o},{cap,sem});await p.close();return {...r,sem}}
try{
 const R=await Promise.all([semente,...extras].map(lutar)),tr=[],ab={}
 for(const id of ['j','d'])console.log(id==='j'?'Pescador':'Melchior','capturas, mais para trás:',Object.entries(R[0].cap[id]).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>`${k} ${v.toFixed(0)}°`).join(', '))
 for(const {sem,jogo} of R)for(const [n,id,x,l,e] of jogo){if(x<=LIM)continue;const c=sem+id,u=ab[c];if(u&&n-u.ate<=2){u.ate=n;if(x>u.m){u.m=x;u.pior=n}if(!u.e.includes(e))u.e.push(e)}else tr.push(ab[c]={sem,id,de:n,ate:n,m:x,pior:n,e:[e]})}
 tr.sort((a,b)=>(b.sem===semente)-(a.sem===semente)||b.m-a.m);fs.writeFileSync(dir+'/coluna.json',JSON.stringify({limite:LIM,capturas:R[0].cap,trechos:tr},null,1))
 for(const t of tr)console.log(`DOBRADA ${t.id==='j'?'Pescador':'Melchior'} ${t.m.toFixed(0)}° para trás q${t.de}-${t.ate} (pior ${t.pior}) ${t.e.join('/')}${t.sem===semente?'':' · luta '+t.sem}`)
 const d=R[0].jogo;for(const id of ['j','d']){const v=d.filter(x=>x[1]===id).map(x=>x[2]).sort((a,b)=>a-b);console.log(id==='j'?'Pescador':'Melchior','demo: mín',v[0].toFixed(0),'mediana',v[v.length>>1].toFixed(0),'p99',v[Math.floor(v.length*.99)].toFixed(0),'máx',v.at(-1).toFixed(0))}
 console.log(tr.length,'trechos com a coluna dobrada além do limite,',tr.filter(t=>t.sem===semente).length,'na demo');if(tr.length)process.exitCode=1
}finally{await nav.close()}
