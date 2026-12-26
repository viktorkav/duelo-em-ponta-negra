// Limites do corpo. Uso: node articulacoes.mjs <pasta> [html]
// Mede clavícula, ombro, cotovelo, antebraço, punho, coluna, pescoço, quadril, joelho e tornozelo em todos os quadros da demo e compara com o que as
// pessoas das capturas alcançam (movimentos.json) mais a folga. Grava articulacoes.json; sai com 1 se passar.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2),FOLGA=12
// Alcance: deixando um clipe humano de fora por vez, ele se afasta até 22° dos outros no quadro 99,9%. A clavícula fica em 12° (99% em 5°): é ela que denuncia ombro deslocado.
const folga=(q,tipo)=>q==='alcance'&&tipo!=='clavicula'?22:FOLGA
fs.mkdirSync(dir,{recursive:true})
const semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente),cap=JSON.parse(fs.readFileSync('jogo/movimentos.json','utf8')).capturas
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const p=await nav.newPage({viewport:{width:1920,height:1080}})
 await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href)
 await p.waitForFunction('window.arenaPronta',null,{timeout:60000})
 await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(async({s,cap})=>{
  const g180=180/Math.PI,A=renderArena.atores,preparo={}
  const JUNTAS=[]
  for(const L of ['Right','Left']){
   JUNTAS.push(['cotovelo',L,L+'Arm',L+'ForeArm',L+'Hand'],['joelho',L,L+'UpLeg',L+'Leg',L+'Foot'],['punho',L,L+'ForeArm',L+'Hand',L+'HandMiddle1'],
    ['ombro',L,'Spine2',L+'Arm',L+'ForeArm'],['quadril',L,'Hips',L+'UpLeg',L+'Leg'])
  }
  for(const L of ['Right','Left'])JUNTAS.push(['clavicula',L,'Spine2',L+'Shoulder',L+'Arm'],['tornozelo',L,L+'Leg',L+'Foot',L+'ToeBase'])
  JUNTAS.push(['bacia-lombar','Left','Hips','Spine','Spine1'],['lombar-tórax','Left','Spine','Spine2','Neck'],['pescoço','Left','Spine2','Head','HeadTop_End'])
  for(const id of ['j','d']){
   let malha=null;A[id].actor.traverse(o=>{if(o.isSkinnedMesh&&(!malha||o.skeleton.bones.length>malha.skeleton.bones.length))malha=o})
   const V=malha.position.clone().constructor,Q=malha.quaternion.clone().constructor,pos={},rot={}
   malha.skeleton.bones.forEach((b,i)=>{const n=b.name.replace('mixamorig','').replace(':',''),m=malha.skeleton.boneInverses[i].clone().invert(),e=new V
    pos[n]=new V;rot[n]=new Q;m.decompose(pos[n],rot[n],e)})
   const up=pos.Head.clone().sub(pos.Hips).normalize(),fw=pos.LeftToeBase.clone().sub(pos.LeftFoot).projectOnPlane(up).normalize(),lado=pos.LeftArm.clone().sub(pos.RightArm).normalize()
   // Base ortonormal do rumo: o pé de repouso vira para fora, então fw e lado não formam ângulo reto.
   const lat=lado.clone().projectOnPlane(up).normalize(),fr=up.clone().cross(lat).normalize();if(fr.dot(fw)<0)fr.negate()
   preparo[id]={V,Q,pos,rot,up,fw,lado,lat,fr}
  }
  // rel: rotação atual do filho em relação ao pai. Devolve flexão, desvio lateral e giro no eixo do osso, em graus, com o lado esquerdo espelhado.
  const medir=(id,[tipo,L,pai,osso,fim],rel)=>{
   const P=preparo[id],s=L==='Right'?-1:1,J=P.rot[pai].clone().multiply(rel).multiply(P.rot[osso].clone().invert())
   const eixo=(P.pos[fim]||P.pos[osso].clone().add(P.up)).clone().sub(P.pos[osso]).normalize(),f=eixo.clone().applyQuaternion(J)
   const swing=new P.Q().setFromUnitVectors(eixo,f),tw=swing.invert().multiply(J)
   let giro=2*Math.atan2(tw.x*eixo.x+tw.y*eixo.y+tw.z*eixo.z,tw.w)*g180;if(giro>180)giro-=360;if(giro<-180)giro+=360
   const base=tipo==='cotovelo'?P.pos[osso].clone().sub(P.pos[pai]).normalize():tipo==='joelho'?P.pos[osso].clone().sub(P.pos[pai]).normalize():eixo
   const flex=base.angleTo(f)*g180,perna=tipo==='joelho'||tipo==='quadril'
   const a=perna?-f.dot(P.fw):f.dot(P.fw),b=perna?f.dot(P.lado)*s:f.dot(P.up)
   const rumo=[f.dot(P.lat)*s,f.dot(P.up),f.dot(P.fr)]
   return {flex,dir:Math.atan2(b,a)*g180,giro:giro*s,rumo}
  }
  const rel=(id,pai,osso,loc)=>loc(pai,osso)
  // Calibração nas capturas brutas de pessoas.
  const hum={}
  for(const id of ['j','d']){
   const {Q}=preparo[id],oss=cap.ossos,st=oss.length*4+3
   const paiDe={};A[id].actor.traverse(o=>{if(o.isBone)paiDe[o.name.replace('mixamorig','').replace(':','')]=o.parent.name.replace('mixamorig','').replace(':','')})
   for(const [nome,txt] of Object.entries(cap[id])){
    const by=Uint8Array.from(atob(txt),x=>x.charCodeAt(0)),b=new Int16Array(by.buffer)
    for(let f=0;f+st<=b.length;f+=st*2){
     const lq=n=>new Q().fromArray(b,f+3+oss.indexOf(n)*4).normalize()
     const loc=(pai,osso)=>{let q=lq(osso),n=paiDe[osso];while(n!==pai){q=lq(n).multiply(q);n=paiDe[n]}return q}
     for(const j of JUNTAS){const m=medir(id,j,loc(j[2],j[3]));(hum[id+j[0]]??=[]).push([m.flex,m.dir,m.giro,nome,m.rumo])}
    }
   }
  }
  const jogo=[],L=partida(s,()=>{})
  for(let n=0;L.game.fase!=='fim'&&n<2400;n++){
   L.jogar();pintar(g,im,L.game)
   for(const id of ['j','d']){
    const {Q}=preparo[id],all=A[id].all,w=k=>all[k].getWorldQuaternion(new Q)
    for(const j of JUNTAS){const m=medir(id,j,w(j[2]).invert().multiply(w(j[3])));jogo.push([n,id,j[0],j[1],m.flex,m.dir,m.giro,L.game[id].estado,L.game[id].t,m.rumo])}
   }
  }
  return {hum,jogo}
 },{s:semente,cap})
 const pct=(a,q)=>{const o=[...a].sort((x,y)=>x-y);return o[Math.round(q*(o.length-1))]}
 const lim={}
 for(const [k,v] of Object.entries(r.hum)){
  const dobr=v.filter(x=>x[0]>25),meio=Math.atan2(dobr.reduce((a,x)=>a+Math.sin(x[1]/57.2958),0),dobr.reduce((a,x)=>a+Math.cos(x[1]/57.2958),0))*57.2958
  const lat=x=>Math.asin(Math.sin(x[0]/57.2958)*Math.sin((x[1]-meio)/57.2958))*57.2958
  const L={meio,flex:[pct(v.map(x=>x[0]),.001),pct(v.map(x=>x[0]),.999)],lat:[pct(v.map(lat),.001),pct(v.map(lat),.999)],giro:[pct(v.map(x=>x[2]),.001),pct(v.map(x=>x[2]),.999)]}
  // Alcance: rumos do osso que alguma pessoa das capturas ocupa, afinados a cada 4°.
  L.rumos=[];for(const x of v){const u=x[4];if(!L.rumos.some(w=>w[0]*u[0]+w[1]*u[1]+w[2]*u[2]>.9976))L.rumos.push(u.map(z=>+z.toFixed(3)))}
  lim[k]=L
 }
 // As próprias capturas têm de passar: é o que prova a medida.
 const provas={}
 for(const [k,v] of Object.entries(r.hum)){if(!/cotovelo|joelho/.test(k))continue
  const inv=v.filter(x=>x[0]>FOLGA+10&&Math.cos((x[1]-lim[k].meio)/57.2958)<0);provas[k]=[inv.length,v.length,[...new Set(inv.map(x=>x[3]))].join(',')]}
 console.log('capturas com dobra invertida [quadros, total, clipes]',JSON.stringify(provas))
 const fora=[]
 for(const [n,id,tipo,lado,flex,dirc,giro,estado,t,rumo] of r.jogo){
  const L=lim[id+tipo],lat=Math.asin(Math.sin(flex/57.2958)*Math.sin((dirc-L.meio)/57.2958))*57.2958
  const inv=(tipo==='cotovelo'||tipo==='joelho')&&flex>FOLGA&&Math.cos((dirc-L.meio)/57.2958)<0?flex:0
  const ex=(v,[a,b])=>Math.max(0,a-v,v-b)
  const e={flexao:ex(flex,L.flex),lado:tipo==='cotovelo'||tipo==='joelho'?ex(lat,L.lat):0,alcance:tipo==='cotovelo'||tipo==='joelho'?0:57.2958*Math.acos(Math.min(1,L.rumos.reduce((m,w)=>Math.max(m,w[0]*rumo[0]+w[1]*rumo[1]+w[2]*rumo[2]),-1))),giro:ex(giro,L.giro),invertido:inv}
  for(const [q,v] of Object.entries(e))if(v>folga(q,tipo))fora.push({q:n,id,junta:/lombar|pescoço/.test(tipo)?tipo:tipo+' '+(lado==='Right'?'D':'E'),medida:q,excesso:Math.round(v),estado,t})
 }
 // Junta em trechos contínuos.
 const tr=[],abertos={}
 for(const f of fora){const k=f.id+f.junta+f.medida,u=abertos[k];if(u&&f.q-u.ate<=2){u.ate=f.q;u.quadros++;if(f.excesso>u.excesso){u.excesso=f.excesso;u.pior=f.q}if(!u.estados.includes(f.estado))u.estados.push(f.estado)}
  else tr.push(abertos[k]={id:f.id,junta:f.junta,medida:f.medida,de:f.q,ate:f.q,quadros:1,excesso:f.excesso,pior:f.q,estados:[f.estado]})}
 tr.sort((a,b)=>b.excesso-a.excesso)
 fs.writeFileSync(dir+'/articulacoes.json',JSON.stringify({folga:FOLGA,limites:Object.fromEntries(Object.entries(lim).map(([k,{rumos,...v}])=>[k,{...v,rumos:rumos.length}])),trechos:tr},null,1))
 console.log('articulacoes',JSON.stringify(Object.fromEntries(Object.entries(lim).map(([k,v])=>[k,[v.flex,v.lat,v.giro].map(x=>x.map(Math.round).join('..')).join(' | ')])),null,1))
 for(const t of tr.slice(0,Number(process.env.N||40)))console.log(`${t.id==='j'?'Pescador':'Melchior'} ${t.junta} ${t.medida} +${t.excesso}° q${t.de}-${t.ate} (pior ${t.pior}) ${t.estados.join('/')}`)
 console.log(tr.length,'trechos fora do que uma pessoa faz')
 if(tr.length)process.exitCode=1
}finally{await nav.close()}
