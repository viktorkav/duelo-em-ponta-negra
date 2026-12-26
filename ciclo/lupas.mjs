import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import fs from 'node:fs'
const raiz=process.cwd()+'/'
const {chromium}=createRequire(raiz)('playwright-core');const {partida}=await import(raiz+'sim.mjs')
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const p=await nav.newPage({viewport:{width:1920,height:1080}});await p.addInitScript(()=>window.captura=true)
await p.goto(pathToFileURL(raiz+'Duelo-em-Ponta-Negra.html').href);await p.waitForFunction('window.arenaPronta',null,{timeout:60000});await p.evaluate('film.pause();cinema=true')
await p.addScriptTag({content:'window.partida='+partida.toString()})
const alvos=[[336,'j','RightLeg'],[729,'j','RightLeg'],[723,'j','RightForeArm'],[1403,'j','RightForeArm'],[1354,'d','RightLeg'],[879,'d','LeftForeArm']]
const b=await p.evaluate(async a=>{const L=partida(32992,()=>{}),c=document.createElement('canvas');c.width=1200;c.height=a.length*0+1260;const x=c.getContext('2d');let i=0
 for(let n=0;n<=1403;n++){L.jogar();pintar(g,im,L.game);const e=a.filter(q=>q[0]===n);for(const [q,id,o] of e){const A=renderArena.atores[id],pt=A.all[o].getWorldPosition(A.all.Hips.position.clone());const k=a.findIndex(z=>z[0]===q);
  for(const [m,d] of [[0,[0,.08,1]],[1,[.8,.3,.6]]]){const t=renderArena.lupa(pt,d,id),mn=Math.min(t.width,t.height);x.drawImage(t,(t.width-mn)/2,(t.height-mn)/2,mn,mn,((k%2)*2+m)*300,((k/2|0))*330+30,300,300)}
  x.fillStyle='#f00';x.font='bold 20px Arial';x.fillText('q'+q+' '+id+' '+o,(k%2)*600+6,(k/2|0)*330+22)}}
 return c.toDataURL('image/jpeg',.9).split(',')[1]},alvos)
fs.writeFileSync(process.argv[2],Buffer.from(b,'base64'));await nav.close()
