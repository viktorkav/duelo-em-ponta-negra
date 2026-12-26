// Sola e reação. Uso: node sola.mjs <raiz>. Rode na raiz do jogo. Sai com 1 se a sola afundar mais de 4 cm na areia ou se a vítima mudar pouco de pose: mínimo de 33° de giro médio em golpe de 10 ou mais de dano e no nocaute, 25° nos leves (patamar da r04). O arremesso do agarrão fica fora: a vítima já está no ar.
// Sola: vértice mais baixo de cada pé, em cm, em relação ao chão. Reação: giro médio dos segmentos do corpo entre o quadro anterior ao contato e os 6 seguintes.
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import path from 'node:path'
const raiz=path.resolve(process.argv[2]??'.')+'/',{chromium}=createRequire(raiz)('playwright-core'),{partida}=await import(raiz+'sim.mjs')
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const p=await nav.newPage({viewport:{width:1920,height:1080}});await p.addInitScript(()=>window.captura=true)
await p.goto(pathToFileURL(raiz+'Duelo-em-Ponta-Negra.html').href);await p.waitForFunction('window.arenaPronta',null,{timeout:60000});await p.evaluate('film.pause();cinema=true')
await p.addScriptTag({content:'window.partida='+partida.toString()})
const r=await p.evaluate(()=>{
 const SEG=[['Hips','Spine2'],['Spine2','Head'],['LeftArm','LeftForeArm'],['LeftForeArm','LeftHand'],['RightArm','RightForeArm'],['RightForeArm','RightHand'],['LeftUpLeg','LeftLeg'],['LeftLeg','LeftFoot'],['RightUpLeg','RightLeg'],['RightLeg','RightFoot']]
 const V=renderArena.atores.j.all.Hips.position.clone().constructor,M={}
 for(const id of ['j','d']){let m=null;renderArena.atores[id].actor.traverse(o=>{if(o.isSkinnedMesh&&(!m||o.skeleton.bones.length>m.skeleton.bones.length||o.geometry.attributes.position.count>m.geometry.attributes.position.count&&o.skeleton.bones.length===m.skeleton.bones.length))m=o})
  const bi=m.geometry.attributes.skinIndex,bw=m.geometry.attributes.skinWeight,ps=m.geometry.attributes.position,pes={}
  for(const l of ['Left','Right']){const ix=m.skeleton.bones.flatMap((b,i)=>new RegExp(l+'(Foot|Toe)').test(b.name)?[i]:[]),v=[];for(let i=0;i<ps.count;i++){let s=0;for(let k=0;k<4;k++)if(ix.includes(bi.getComponent(i,k)))s+=bw.getComponent(i,k);if(s>.8)v.push([i,new V().fromBufferAttribute(ps,i).applyMatrix4(m.bindMatrix).y])}
   v.sort((a,b)=>a[1]-b[1]);const baixo=v.slice(0,Math.ceil(v.length*.35));pes[l]=baixo.filter((_,i)=>i%Math.ceil(baixo.length/90)===0).map(x=>x[0])}
  M[id]={m,pes}}
 const L=partida(32992,()=>{}),out=[],w=new V
 for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();pintar(g,im,L.game);const o={n}
  for(const id of ['j','d']){const A=renderArena.atores[id].all,{m,pes}=M[id];m.updateWorldMatrix(true,false);const y={}
   for(const l of ['Left','Right']){let b=9;for(const i of pes[l]){w.fromBufferAttribute(m.geometry.attributes.position,i);m.applyBoneTransform(i,w);w.applyMatrix4(m.matrixWorld);b=Math.min(b,w.y)}y[l]=b*100}
   const P={};for(const k of new Set(SEG.flat()))P[k]=A[k].getWorldPosition(new V)
   o[id]={e:L.game[id].estado,vida:L.game[id].vida,y,s:SEG.map(([a,b])=>P[b].clone().sub(P[a]).normalize().toArray())}}
  out.push(o)}
 return {out,ch:Object.keys(L.game.j)}})
await nav.close()
const {out}=r,md=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
if(out[0].j.vida===undefined)console.log('campos',r.ch.join(' '))
let ruim=0,fracas=0
for(const id of ['j','d']){const nome=id==='j'?'Pescador':'Melchior',chao=md(out.filter(o=>o[id].e==='base').flatMap(o=>[Math.min(o[id].y.Left,o[id].y.Right)]))
 console.log(nome,'chão da guarda',chao.toFixed(1),'cm')
 const tr=[];for(const o of out)for(const l of ['Left','Right']){const f=chao-o[id].y[l];if(f<4)continue;const u=tr.findLast(t=>t.l===l);if(u&&o.n-u.ate<=1){u.ate=o.n;u.f=Math.max(u.f,f)}else tr.push({l,de:o.n,ate:o.n,f,e:o[id].e})}
 for(const t of tr){ruim++;console.log(`${nome} pé ${t.l==='Left'?'E':'D'} ${t.f.toFixed(1)} cm abaixo da areia q${t.de}-${t.ate} ${t.e}`)}
 for(let n=1;n<out.length;n++){if(!(out[n][id].vida<out[n-1][id].vida))continue
  const a=out[n-1][id].s,g=k=>out[Math.min(k,out.length-1)][id].s.map((s,i)=>Math.acos(Math.max(-1,Math.min(1,s[0]*a[i][0]+s[1]*a[i][1]+s[2]*a[i][2])))*180/Math.PI)
  const q=[2,4,6].map(k=>g(n+k)),m=q.map(x=>x.reduce((s,y)=>s+y)/x.length)
  const dano=out[n-1][id].vida-out[n][id].vida,min=out[n-1][id].e==='agarrado'?0:dano>=10||out[n][id].e==='nocaute'?33:25,fraca=m[1]<min;if(fraca)fracas++
  console.log(`${fraca?'FRACA ':''}reação ${nome} q${n} dano ${(out[n-1][id].vida-out[n][id].vida).toFixed(1)} ${out[n][id].e} giro médio +2:${m[0].toFixed(0)}° +4:${m[1].toFixed(0)}° +6:${m[2].toFixed(0)}° | tronco +4:${q[1][0].toFixed(0)}°`)}}
console.log(ruim,'trechos com a sola abaixo da areia,',fracas,'reações fracas');if(ruim||fracas)process.exitCode=1
