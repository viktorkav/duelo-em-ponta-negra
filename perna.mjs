// Perna: para onde aponta o pé em relação à bacia e ao joelho, em graus no plano do chão. Uso: node perna.mjs <raiz>. Sai com 1 se um pé apoiado passar do limite das pessoas em pé mais 5°.
// rotação externa = positivo. "pé×joelho" é o giro do pé fora do plano em que o joelho dobra.
import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import fs from 'node:fs'
const raiz=process.argv[2]+'/',{chromium}=createRequire(raiz)('playwright-core'),{partida}=await import(raiz+'sim.mjs')
const cap=JSON.parse(fs.readFileSync(raiz+'jogo/movimentos.json','utf8')).capturas
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const p=await nav.newPage({viewport:{width:1920,height:1080}});await p.addInitScript(()=>window.captura=true)
await p.goto(pathToFileURL(raiz+'Duelo-em-Ponta-Negra.html').href);await p.waitForFunction('window.arenaPronta',null,{timeout:60000});await p.evaluate('film.pause();cinema=true')
await p.addScriptTag({content:'window.partida='+partida.toString()})
const r=await p.evaluate(async cap=>{
 const G=180/Math.PI,out=[],hum={}
 const calc=(V,P,l)=>{ // P: posições
  const s=l==='Right'?-1:1,up=P.Spine2.clone().sub(P.Hips).normalize()
  const lat=P.LeftUpLeg.clone().sub(P.RightUpLeg).projectOnPlane(up).normalize(),fr=lat.clone().cross(up).normalize()
  const pe=P[l+'ToeBase'].clone().sub(P[l+'Foot']),cx=P[l+'Leg'].clone().sub(P[l+'UpLeg']).normalize(),ca=P[l+'Foot'].clone().sub(P[l+'Leg']).normalize()
  const flex=cx.angleTo(ca)*G
  // frente do joelho: a coxa menos a canela, perpendicular à canela
  const jo=cx.clone().sub(ca).projectOnPlane(ca).normalize(),pp=pe.clone().projectOnPlane(ca).normalize()
  const tor=flex>20?Math.atan2(jo.clone().cross(pp).dot(ca),jo.dot(pp))*G*s*-1:null
  const h=pe.clone().projectOnPlane(up).normalize(),yaw=Math.atan2(h.dot(lat)*s,h.dot(fr))*G
  return [yaw,tor,flex]}
 const N=['Hips','Spine2','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase']
 for(const id of ['j','d']){const A=renderArena.atores[id],V=A.all.Hips.position.clone().constructor,Q=A.all.Hips.quaternion.clone().constructor
  let m=null;A.actor.traverse(o=>{if(o.isSkinnedMesh&&(!m||o.skeleton.bones.length>m.skeleton.bones.length))m=o})
  const B={},pai={};m.skeleton.bones.forEach((b,i)=>{const n=b.name.replace('mixamorig','').replace(':',''),M=m.skeleton.boneInverses[i].clone().invert(),e=new V;B[n]={p:new V,q:new Q};M.decompose(B[n].p,B[n].q,e);pai[n]=b.parent?.isBone?b.parent.name.replace('mixamorig','').replace(':',''):null})
  const oss=cap.ossos,st=oss.length*4+3
  for(const [nome,t] of Object.entries(cap[id])){const by=Uint8Array.from(atob(t),x=>x.charCodeAt(0)),b=new Int16Array(by.buffer)
   for(let f=0;f+st<=b.length;f+=st*2){const pos={},rot={};const go=n=>{if(pos[n])return;const q=new Q().fromArray(b,f+3+oss.indexOf(n)*4).normalize(),k=pai[n];if(!k){pos[n]=new V;rot[n]=q;return}go(k);pos[n]=B[n].p.clone().sub(B[k].p).applyQuaternion(B[k].q.clone().invert()).applyQuaternion(rot[k]).add(pos[k]);rot[n]=rot[k].clone().multiply(q)}
    N.forEach(go);for(const l of ['Right','Left']){const c=calc(V,pos,l);(hum[id+l]??=[]).push([nome,...c])}}}}
 const L=partida(32992,()=>{});for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();pintar(g,im,L.game);for(const id of ['j','d']){const A=renderArena.atores[id].all,V=A.Hips.position.clone().constructor,P={};for(const k of N)P[k]=A[k].getWorldPosition(new V);for(const l of ['Right','Left'])out.push([n,id+l,L.game[id].estado,L.game[id].t,...calc(V,P,l),P[l+'Foot'].y,P[l+'ToeBase'].y])}}
 return {out,hum}},cap)
await nav.close()
const pc=(a,q)=>{const o=a.filter(x=>x!==null).sort((x,y)=>x-y);return Math.round(o[Math.round(q*(o.length-1))])}
const lim={};for(const [k,v] of Object.entries(r.hum)){lim[k]={pe:[pc(v.map(x=>x[1]),.005),pc(v.map(x=>x[1]),.995)],tor:[pc(v.map(x=>x[2]),.005),pc(v.map(x=>x[2]),.995)]};console.log('pessoas',k,'pé×bacia',lim[k].pe,'mediana',pc(v.map(x=>x[1]),.5),'| pé×joelho',lim[k].tor,'mediana',pc(v.map(x=>x[2]),.5))}
const g={};for(const [n,k,e,t,y,tr,fl] of r.out){const o=g[k+' '+e]??=[];o.push([n,y,tr,fl])}
console.log('jogo: ação | quadros | pé×bacia min..max | pé×joelho min..max (pior quadro)')
for(const [k,o] of Object.entries(g).sort()){const T=o.filter(x=>x[2]!==null),w=T.reduce((m,x)=>!m||Math.abs(x[2])>Math.abs(m[2])?x:m,null);console.log(k,o.length,Math.round(Math.min(...o.map(x=>x[1])))+'..'+Math.round(Math.max(...o.map(x=>x[1]))),T.length?Math.round(Math.min(...T.map(x=>x[2])))+'..'+Math.round(Math.max(...T.map(x=>x[2])))+' (q'+w[0]+')':'-')}
// Limite do pé apoiado: só clipes de gente em pé.
const PE='guarda rei passo volta golpe gancho rosto peito direita esquerda estrelas estoca astro varrida alto rede lança chute agachar baixo bloqueio aparar protege defende punho provoca saudacao'.split(' ')
const v=Object.values(r.hum).flat().filter(x=>PE.includes(x[0])&&x[2]!==null).map(x=>x[2]),A=pc(v,.005)-5,B=pc(v,.995)+5
console.log('limite do pé apoiado em relação ao joelho',A,B)
// Em guarda, defesa e vitória a pessoa está parada ou andando: o limite sai só desses clipes, também para a abertura do pé em relação à bacia.
const CALMO='guarda passo volta rei reiPasso reiVolta bloqueio aparar protege defende'.split(' '),q=Object.values(r.hum).flat().filter(x=>CALMO.includes(x[0]))
const J=[pc(q.map(x=>x[2]),.05)-10,pc(q.map(x=>x[2]),.95)+10],Y=[pc(q.map(x=>x[1]),.05)-10,pc(q.map(x=>x[1]),.95)+10]
console.log('limite em guarda: pé×joelho',J,'pé×bacia',Y)
const chao={};for(const x of r.out)for(const [i,k] of [[7,'t'],[8,'p']])chao[x[1]+k]=Math.min(chao[x[1]+k]??9,x[i])
const tr=[];for(const x of r.out.sort((a,b)=>a[1]<b[1]?-1:a[1]>b[1]?1:a[0]-b[0])){const [n,k,e,t,y,to,fl,ft,fp]=x
 if(to===null||/caido|dano|quique|nocaute|agarrado/.test(e)||!/^(base|defesa|vitoria)$/.test(e)&&(ft>chao[k+'t']+.05||fp>chao[k+'p']+.04))continue
 const calmo=/^(base|defesa|vitoria)$/.test(e),ex=calmo?Math.max(J[0]-to,to-J[1],Y[0]-y,y-Y[1]):Math.max(A-to,to-B);if(ex<=0)continue
 const u=tr.at(-1);if(u&&u.k===k&&n-u.ate<=2){u.ate=n;if(ex>u.ex){u.ex=ex;u.pior=n;u.to=to;u.y=y}}else tr.push({k,e,de:n,ate:n,ex,pior:n,to,y})}
for(const u of tr)console.log((u.k[0]==='j'?'Pescador':'Melchior')+' pé '+(u.k.endsWith('Right')?'D':'E')+' '+Math.round(u.to)+'° do joelho, '+Math.round(u.y)+'° da bacia q'+u.de+'-'+u.ate+' (pior '+u.pior+') '+u.e)
console.log(tr.length,'trechos com o pé apoiado torcido');if(tr.length)process.exitCode=1
