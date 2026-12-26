// Palma contra o cotovelo. Uso: node palma.mjs <pasta> [html]
// Antebraço e punho podem passar cada um no seu limite e a soma torcer a mão além do que alguém consegue. Mede, em volta do antebraço, o ângulo entre a palma e o
// lado para onde o cotovelo dobra: 0° é a palma virada para o próprio ombro, 90° o polegar para o ombro, 180° o dorso para o ombro. Limite: 98% das capturas, com 12° de folga; o resto são quadros de arma e de mão no chão.
// Mede a demo, mais lutas e a vitória dos dois lados, até bem depois do letreiro. SEMENTES=1,2 troca as lutas extras.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2),FOLGA=12,MIN=10
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number)
fs.mkdirSync(dir,{recursive:true})
const semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente),cap=JSON.parse(fs.readFileSync('jogo/movimentos.json','utf8')).capturas
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await nav.newPage({viewport:{width:960,height:540}})
 await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href)
 await p.waitForFunction('window.arenaPronta',null,{timeout:60000})
 await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(({s,cap,extras})=>{
  const A=renderArena.atores,deg=180/Math.PI,preparo={},hum=[],jogo=[]
  for(const id of ['j','d']){
   let M=null;A[id].actor.traverse(o=>{if(o.isSkinnedMesh&&(!M||o.skeleton.bones.length>M.skeleton.bones.length))M=o})
   const V=M.position.clone().constructor,Q=M.quaternion.clone().constructor,pos={},rot={}
   M.skeleton.bones.forEach((b,i)=>{const n=b.name.replace('mixamorig','').replace(':','');pos[n]=new V;rot[n]=new Q;M.skeleton.boneInverses[i].clone().invert().decompose(pos[n],rot[n],new V)})
   const up=pos.Head.clone().sub(pos.Hips).normalize(),lados={}
   for(const L of ['Right','Left']){const e=(a,b)=>pos[L+b].clone().sub(pos[L+a]).normalize()
    const palma=e('HandPinky1','HandIndex1').cross(e('Hand','HandMiddle1')).normalize();if(palma.dot(up)>0)palma.negate()
    lados[L]={u:e('Arm','ForeArm'),v:e('ForeArm','Hand'),palma}}
   preparo[id]={V,Q,rot,lados}
  }
  // q(n): rotação do osso no mesmo referencial para os três segmentos.
  const medir=(id,L,q)=>{const P=preparo[id],x=P.lados[L],g=(n,v)=>v.clone().applyQuaternion(P.rot[n].clone().invert()).applyQuaternion(q(n))
   const u=g(L+'Arm',x.u),v=g(L+'ForeArm',x.v),n=g(L+'Hand',x.palma),flex=u.angleTo(v)*deg
   const o=u.negate().projectOnPlane(v).normalize(),m=n.projectOnPlane(v).normalize(),s=L==='Right'?1:-1
   return [flex,-s*Math.atan2(v.dot(o.clone().cross(m)),o.dot(m))*deg]}
  for(const id of ['j','d']){
   const {Q}=preparo[id],oss=cap.ossos,st=oss.length*4+3,pai={}
   A[id].actor.traverse(o=>{if(o.isBone)pai[o.name.replace('mixamorig','').replace(':','')]=o.parent.name.replace('mixamorig','').replace(':','')})
   for(const [nome,txt] of Object.entries(cap[id])){
    const b=new Int16Array(Uint8Array.from(atob(txt),x=>x.charCodeAt(0)).buffer)
    for(let f=0;f+st<=b.length;f+=st*2){const lq=n=>new Q().fromArray(b,f+3+oss.indexOf(n)*4).normalize()
     for(const L of ['Right','Left']){const q=n=>{let r=lq(n);for(let k=pai[n];oss.includes(k);k=pai[k])r=lq(k).multiply(r);return r};hum.push([id,nome,L,...medir(id,L,q)])}}
   }}
  const olhar=(luta,n)=>{for(const id of ['j','d']){const {Q}=preparo[id],q=n=>A[id].all[n].getWorldQuaternion(new Q);for(const L of ['Right','Left'])jogo.push([luta,n,id,L,...medir(id,L,q),G.game[id].estado,G.game[id].t])}}
  let G
  for(const sem of [s,...extras]){G=partida(sem,()=>{});for(let n=0,ex=0;n<2400&&ex<60;n++){G.jogar();if(G.game.fase==='fim')ex++;pintar(g,im,G.game);olhar(sem,n)}}
  G={game}
  for(const dir of [1,-1]){game.iniciar();game.ia=false;game.j.x=900-dir*133;game.d.x=900+dir*133;game.j.dir=dir;game.d.dir=-dir;game.d.vida=game.d.resto=1;game.atacar(game.j,'direto',game.d)
   for(let n=0,ex=0;n<600&&ex<200;n++){game.avancar();if(game.fase==='fim')ex++;pintar(g,im,game);olhar('vitória '+(dir>0?'à direita':'à esquerda'),n)}}
  return {hum,jogo}
 },{s:semente,cap,extras})
 const pct=(a,q)=>a[Math.round(q*(a.length-1))],volta=a=>a-360*Math.floor((a+90)/360) // de -90 a 270: o corte cai onde ninguém chega
 // Abaixo de 10° o lado da dobra perde sentido. Entre 10° e 30° o cotovelo já se lê: foi onde um braço quebrado passou.
 const h=r.hum.filter(x=>x[3]>MIN).map(x=>volta(x[4])).sort((a,b)=>a-b),lim=[pct(h,.01)-FOLGA,pct(h,.99)+FOLGA]
 console.log('palma nas capturas',h.length,[0,.001,.01,.05,.5,.95,.99,.999,1].map(q=>pct(h,q).toFixed(0)).join(' '),'limite',lim.map(x=>x.toFixed(0)).join('..'))
 if(process.env.VER){const b={};for(const x of r.hum)if(x[3]>30){const k=Math.floor(volta(x[4])/10)*10;b[k]??={n:0,c:{}};b[k].n++;b[k].c[x[1]+x[2][0]]=(b[k].c[x[1]+x[2][0]]||0)+1}
  for(const k of Object.keys(b).map(Number).sort((a,b)=>a-b))console.log(k,b[k].n,Object.entries(b[k].c).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>x.join(':')).join(' '))}
 const tr=[],ab={}
 for(const [luta,n,id,L,flex,a,e,t] of r.jogo){if(flex<MIN)continue;const v=volta(a),x=Math.max(lim[0]-v,v-lim[1]);if(x<=0)continue
  const k=luta+id+L,o=ab[k];if(o&&n-o.ate<=2){o.ate=n;if(x>o.x){o.x=x;o.f=flex;o.v=v;o.pior=n;o.t=t}if(!o.e.includes(e))o.e.push(e)}else tr.push(ab[k]={luta,id,L,de:n,ate:n,x,v,f:flex,pior:n,t,e:[e]})}
 tr.sort((a,b)=>b.x-a.x);fs.writeFileSync(dir+'/palma.json',JSON.stringify({limite:lim,trechos:tr},null,1))
 for(const t of tr)console.log(`TORCIDA ${t.id==='j'?'Pescador':'Melchior'} mão ${t.L==='Right'?'D':'E'} ${t.v.toFixed(0)}°, ${t.x.toFixed(0)}° além do limite q${t.de}-${t.ate} (pior ${t.pior}, t${t.t}, dobra ${t.f.toFixed(0)}°) ${t.e.join('/')} · ${t.luta}`)
 if(process.env.VER)for(const x of r.jogo)if(x[0]==='vitória à direita'&&x[2]==='j'&&x[6]==='vitoria'&&x[3]==='Right'&&x[7]<45&&(x[7]%3===0))console.log(x[7],'flex',x[4].toFixed(0),'palma',volta(x[5]).toFixed(0))
 console.log(tr.length,'trechos com a mão torcida contra o cotovelo');if(tr.length)process.exitCode=1
}finally{await nav.close()}
