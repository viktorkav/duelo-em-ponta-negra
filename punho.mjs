// Punho. Uso: node punho.mjs <pasta> [html]
// O punho dobra bem para a frente e para trás e quase nada para os lados. Um limite único para o ângulo total aceita a mão quebrada para o lado do mínimo.
// Mede, no referencial da própria mão, o desvio lateral (positivo para o mínimo) e a flexão (positiva para a palma), na demo, em mais lutas e na vitória dos dois lados.
// Limite: 99% das capturas, com 5° de folga, e nunca além do que a anatomia permite (20° para o polegar, 30° para o mínimo, 75° de flexão, 70° de extensão). SEMENTES=1,2 troca as lutas extras.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2),FOLGA=5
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
    lados[L]={v:e('ForeArm','Hand'),w:e('Hand','HandMiddle1'),palma,polegar:e('HandPinky1','HandIndex1')}}
   preparo[id]={V,Q,rot,lados}
  }
  // q(n): rotação do osso no mesmo referencial para os três segmentos.
  const medir=(id,L,q)=>{const P=preparo[id],x=P.lados[L],g=(n,v)=>v.clone().applyQuaternion(P.rot[n].clone().invert()).applyQuaternion(q(n))
   const v=g(L+'ForeArm',x.v),w=g(L+'Hand',x.w),n=g(L+'Hand',x.palma),p=g(L+'Hand',x.polegar).projectOnPlane(w).normalize(),q1=w.clone().cross(p).normalize();if(q1.dot(n)<0)q1.negate()
   const c=v.dot(w);return [Math.atan2(v.dot(p),c)*deg,Math.atan2(-v.dot(q1),c)*deg]}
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
 const pct=(a,q)=>{const o=[...a].sort((x,y)=>x-y);return o[Math.round(q*(o.length-1))]}
 const d=r.hum.map(x=>x[3]),f=r.hum.map(x=>x[4]),Q=[0,.001,.01,.05,.5,.95,.99,.999,1]
 const ld=[Math.max(-20,pct(d,.01)-FOLGA),Math.min(30,pct(d,.99)+FOLGA)],lf=[Math.max(-70,pct(f,.01)-FOLGA),Math.min(75,pct(f,.99)+FOLGA)]
 console.log('desvio lateral nas capturas (+ mínimo)',Q.map(q=>pct(d,q).toFixed(0)).join(' '),'limite',ld.map(x=>x.toFixed(0)).join('..'))
 console.log('flexão nas capturas (+ palma)',Q.map(q=>pct(f,q).toFixed(0)).join(' '),'limite',lf.map(x=>x.toFixed(0)).join('..'))
 const tr=[],ab={}
 for(const [luta,n,id,L,a,b,e,t] of r.jogo)for(const [tipo,v,l] of [['desvio',a,ld],['flexão',b,lf]]){const x=Math.max(l[0]-v,v-l[1]);if(x<=0)continue
  const k=luta+id+L+tipo,o=ab[k];if(o&&n-o.ate<=2){o.ate=n;if(x>o.x){o.x=x;o.v=v;o.pior=n;o.t=t}if(!o.e.includes(e))o.e.push(e)}else tr.push(ab[k]={luta,id,L,tipo,de:n,ate:n,x,v,pior:n,t,e:[e]})}
 tr.sort((a,b)=>b.x-a.x);fs.writeFileSync(dir+'/punho.json',JSON.stringify({limite:{desvio:ld,flexao:lf},trechos:tr},null,1))
 for(const t of tr)console.log(`PUNHO ${t.id==='j'?'Pescador':'Melchior'} ${t.L==='Right'?'D':'E'} ${t.tipo} ${t.v.toFixed(0)}°, ${t.x.toFixed(0)}° além q${t.de}-${t.ate} (pior ${t.pior}, t${t.t}) ${t.e.join('/')} · ${t.luta}`)
 console.log(tr.length,'trechos com o punho dobrado além do que alguém consegue');if(tr.length)process.exitCode=1
}finally{await nav.close()}
