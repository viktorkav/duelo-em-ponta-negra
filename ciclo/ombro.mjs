// desvio do ombro em cm em relacao ao torax: jogo x capturas
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import fs from 'node:fs'
const raiz=process.argv[2]+'/',{chromium}=createRequire(raiz)('playwright-core'),{partida}=await import(raiz+'sim.mjs')
const cap=JSON.parse(fs.readFileSync(raiz+'jogo/movimentos.json','utf8')).capturas
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const p=await nav.newPage({viewport:{width:1920,height:1080}});await p.addInitScript(()=>window.captura=true)
await p.goto(pathToFileURL(raiz+'Duelo-em-Ponta-Negra.html').href);await p.waitForFunction('window.arenaPronta',null,{timeout:60000});await p.evaluate('film.pause();cinema=true')
await p.addScriptTag({content:'window.partida='+partida.toString()})
const r=await p.evaluate(async cap=>{const L=partida(32992,()=>{}),A=renderArena.atores.j,al=A.all,V=al.Hips.position.clone().constructor,Q=al.Hips.quaternion.clone().constructor
 let m=null;A.actor.traverse(o=>{if(o.isSkinnedMesh&&(!m||o.skeleton.bones.length>m.skeleton.bones.length))m=o})
 const B={};m.skeleton.bones.forEach((b,i)=>{const n=b.name.replace('mixamorig','').replace(':',''),M=m.skeleton.boneInverses[i].clone().invert(),e=new V;B[n]={p:new V,q:new Q};M.decompose(B[n].p,B[n].q,e)})
 const alt=B.Head.p.distanceTo(B.LeftFoot.p)
 const off=l=>B[l+'Arm'].p.clone().sub(B[l+'Shoulder'].p).applyQuaternion(B[l+'Shoulder'].q.clone().invert())
 const des=(l,rel)=>off(l).applyQuaternion(rel).sub(off(l).applyQuaternion(B.Spine2.q.clone().invert().multiply(B[l+'Shoulder'].q))).applyQuaternion(B.Spine2.q)
 // escala: comprimento em mundo da clavicula
 const w=k=>al[k].getWorldPosition(new V),out=[],hum={Right:[],Left:[]}
 const oss=cap.ossos,st=oss.length*4+3
 for(const t of Object.values(cap.j)){const by=Uint8Array.from(atob(t),x=>x.charCodeAt(0)),b=new Int16Array(by.buffer)
  for(let f=0;f+st<=b.length;f+=st*2)for(const l of ['Right','Left'])hum[l].push(des(l,new Q().fromArray(b,f+3+oss.indexOf(l+'Shoulder')*4).normalize()).length())}
 for(let n=0;n<=760;n++){L.jogar();pintar(g,im,L.game);if(n<700)continue
  const k=w('RightShoulder').distanceTo(w('RightArm'))/off('Right').length(),rel=l=>al.Spine2.getWorldQuaternion(new Q).invert().multiply(al[l+'Shoulder'].getWorldQuaternion(new Q))
  const d=des('Right',rel('Right')),e=des('Left',rel('Left'))
  out.push([n,L.game.j.estado,L.game.j.t,d.length()*k,d.y*k,e.length()*k,k])}
 const k=out[0][6];return {out,h:Object.fromEntries(Object.entries(hum).map(([l,v])=>{v.sort((a,b)=>a-b);return [l,[.5,.95,.999,1].map(q=>v[Math.round(q*(v.length-1))]*k)]}))}},cap)
console.log('humano p50 p95 p99.9 max',JSON.stringify(r.h));for(const o of r.out)if(o[0]%3===0)console.log(o.slice(0,6).map(x=>typeof x==='number'?+x.toFixed(3):x).join(' '))
await nav.close()
