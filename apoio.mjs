// Apoio. Uso: node apoio.mjs <pasta> [html]
// Com o motor no chão, o corpo se sustenta em algum pé. Acusa dois casos: SALTO, em que os dois pés mudam de lugar no mesmo quadro (mais de LIMITE= m cada um, no mundo), e SUSPENSO, em que as duas solas ficam mais de ALTURA= cm acima da areia por 3 quadros ou mais.
// Fora: ar e chute aéreo, quedas, agarrão, o primeiro quadro de cada impacto, o salto de preparação do astro e o voo do chute saltando, que são do golpe. Quem apanha pode subir até 12 cm com a pancada. Demo e lutas extras (SEMENTES=1,2 troca as extras).
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2),LIM=Number(process.env.LIMITE??.22),ALT=Number(process.env.ALTURA??6)
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number),semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente)
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const lutar=async sem=>{
 const p=await nav.newPage({viewport:{width:960,height:540}});await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href);await p.waitForFunction('window.arenaPronta',null,{timeout:90000});await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(sem=>{const V=renderArena.atores.j.all.Hips.position.clone().constructor,M={},w=new V
  for(const id of ['j','d']){let m=null;renderArena.atores[id].actor.traverse(o=>{if(o.isSkinnedMesh&&(!m||o.skeleton.bones.length>m.skeleton.bones.length||o.geometry.attributes.position.count>m.geometry.attributes.position.count&&o.skeleton.bones.length===m.skeleton.bones.length))m=o})
   const bi=m.geometry.attributes.skinIndex,bw=m.geometry.attributes.skinWeight,ps=m.geometry.attributes.position,pes={}
   for(const l of ['Left','Right']){const ix=m.skeleton.bones.flatMap((b,i)=>new RegExp(l+'(Foot|Toe)').test(b.name)?[i]:[]),v=[];for(let i=0;i<ps.count;i++){let s=0;for(let k=0;k<4;k++)if(ix.includes(bi.getComponent(i,k)))s+=bw.getComponent(i,k);if(s>.8)v.push([i,new V().fromBufferAttribute(ps,i).applyMatrix4(m.bindMatrix).y])}
    v.sort((a,b)=>a[1]-b[1]);const baixo=v.slice(0,Math.ceil(v.length*.35));pes[l]=baixo.filter((_,i)=>i%Math.ceil(baixo.length/60)===0).map(x=>x[0])}
   M[id]={m,pes}}
  const L=partida(sem,()=>{}),o=[]
  for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();const G=L.game;pintar(g,im,G);const q=[G.fx.some(f=>f.n===G.tick&&(f.tipo==='impacto'||f.tipo==='guarda'||f.tipo==='contra'))]
   for(const id of ['j','d']){const A=renderArena.atores[id].all,{m,pes}=M[id];m.updateWorldMatrix(true,false);const y=[],x=[]
    for(const l of ['Left','Right']){let b=9;for(const i of pes[l]){w.fromBufferAttribute(m.geometry.attributes.position,i);m.applyBoneTransform(i,w);w.applyMatrix4(m.matrixWorld);b=Math.min(b,w.y)}y.push(b*100);x.push(A[l+'Foot'].getWorldPosition(new V).toArray())}
    q.push({e:G[id].estado,t:G[id].t,ar:G[id].y,noAr:G[id].contato?.noAr,y,x})}
   o.push(q)}
  return o},sem);await p.close();return {r,sem}}
const FORA=/aereo|agarra|queda|caid|cai|derrub|nocaute|levant|lanc|arremess|puxad|capt/i,md=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
try{
 const R=await Promise.all([semente,...extras].map(lutar)),tr=[]
 if(process.env.BRUTO)fs.writeFileSync(process.env.BRUTO,JSON.stringify(R))
 for(const {r,sem} of R)for(const [k,id] of [[1,'j'],[2,'d']]){
  const chao=md(r.filter(q=>q[k].e==='base').map(q=>Math.min(...q[k].y)));let s=null
  for(let n=0;n<r.length;n++){const b=r[n][k],a=r[n-1]?.[k],fora=b.ar>0||a?.ar>0||FORA.test(b.e)||a&&FORA.test(a.e)
   if(a&&!fora&&!r[n][0]){const d=[0,1].map(i=>Math.hypot(...b.x[i].map((v,j)=>v-a.x[i][j]))),m=Math.min(...d);if(m>LIM)tr.push({tipo:'SALTO',sem,id,de:n,ate:n,v:m,max:Math.max(...d),e:a.e+'→'+b.e})}
   // A ascensão tem salto próprio. Conferir a altura dos dois
   // lados da parábola, inclusive se a impulsão não acontecer.
   const voo=id==='d'&&b.e==='ascensao'&&b.noAr!==false ? .84*Math.max(0,(b.t-9)*(25-b.t)) : 0
   const h=Math.min(...b.y)-chao-voo
   if(voo>0&&Math.abs(h)>ALT)tr.push({tipo:'ARCO',sem,id,de:n,ate:n,v:h,e:b.e})
   if(!fora&&!(b.e==='astro'&&b.t<32)&&!(b.e==='salto'&&b.t>6&&b.t<27)&&h>(b.e==='dano'?12:ALT)){if(s)s.ate=n,s.v=Math.max(s.v,h);else s={tipo:'SUSPENSO',sem,id,de:n,ate:n,v:h,e:b.e}}else if(s){if(s.ate-s.de>1)tr.push(s);s=null}}}
 tr.sort((a,b)=>(b.sem===semente)-(a.sem===semente)||a.tipo.localeCompare(b.tipo)||a.de-b.de);fs.writeFileSync(dir+'/apoio.json',JSON.stringify({limite:LIM,altura:ALT,trechos:tr},null,1))
 for(const t of tr)console.log(`${t.tipo} ${t.id==='j'?'Pescador':'Melchior'} q${t.de}${t.ate>t.de?'-'+t.ate:''} ${t.tipo==='SALTO'?`${t.v.toFixed(2)} e ${t.max.toFixed(2)} m`:t.v.toFixed(1)+' cm'} ${t.e}${t.sem===semente?'':' · luta '+t.sem}`)
 console.log(tr.length,'falhas de apoio,',tr.filter(t=>t.sem===semente).length,'na demo');if(tr.length)process.exitCode=1
}finally{await nav.close()}
