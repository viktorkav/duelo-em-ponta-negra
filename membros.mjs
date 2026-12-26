// Membro inteiro. Uso: node membros.mjs <pasta> [html]
// Uma junta pode estar dentro do limite e o membro, impossível: o antebraço que dobra para trás do tronco com o ombro e o cotovelo "certos".
// Compara, em cada quadro da demo, o par braço + antebraço no referencial do tórax (e coxa + canela no da bacia) com os pares das capturas de pessoas.
// A distância é o maior dos dois ângulos até o par humano mais próximo. O limite sai das próprias pessoas, deixando um clipe de fora por vez.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2)
// A demo e mais lutas automáticas: a regra vale para qualquer jogada, não só para o que aparece no vídeo. SEMENTES=1,2 troca as lutas extras.
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number)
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
 const r=await p.evaluate(async({s,cap,extras})=>{
  const g180=180/Math.PI,A=renderArena.atores,preparo={}
  const JUNTAS=[]
  for(const L of ['Right','Left'])JUNTAS.push(['braço',L,'Spine2',L+'Arm',L+'ForeArm'],['antebraço',L,'Spine2',L+'ForeArm',L+'Hand'],['coxa',L,'Hips',L+'UpLeg',L+'Leg'],['canela',L,'Hips',L+'Leg',L+'Foot'])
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
     for(const j of JUNTAS){const m=medir(id,j,loc(j[2],j[3]));(hum[id+j[0]]??=[]).push([nome,m.rumo])}
    }
   }
  }
  const jogo=[]
  for(const sem of [s,...extras]){const L=partida(sem,()=>{})
   for(let n=0;L.game.fase!=='fim'&&n<2400;n++){
    L.jogar();pintar(g,im,L.game)
    for(const id of ['j','d']){
     const {Q}=preparo[id],all=A[id].all,w=k=>all[k].getWorldQuaternion(new Q)
     for(const j of JUNTAS){const m=medir(id,j,w(j[2]).invert().multiply(w(j[3])));jogo.push([n,id,j[0],j[1],L.game[id].estado,L.game[id].t,m.rumo,sem])}
    }
   }}
  return {hum,jogo}
 },{s:semente,cap,extras})
 const pct=(a,q)=>{const o=[...a].sort((x,y)=>x-y);return o[Math.round(q*(o.length-1))]},ang=(a,b)=>57.2958*Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))
 const PAR={'braço':'antebraço','coxa':'canela'},hum={},lim={}
 // O corpo humano é o mesmo: as capturas dos dois lutadores valem para ambos, com o lado esquerdo espelhado.
 for(const p in PAR){const v=[];for(const id of ['j','d'])r.hum[id+p].forEach((x,i)=>v.push([x[0],x[1],r.hum[id+PAR[p]][i][1]]));hum[p]=v
  const d=[];for(let i=0;i<v.length;i+=3){let m=180;for(const w of v)if(w[0]!==v[i][0]){const a=ang(w[1],v[i][1]);if(a<m)m=Math.min(m,Math.max(a,ang(w[2],v[i][2])))}d.push(m)}
  lim[p]=pct(d,.99);console.log(p,v.length,'pares humanos; um clipe fica até',[.5,.9,.99,.999].map(q=>pct(d,q).toFixed(0)+'°').join(' '),'dos outros (50, 90, 99 e 99,9%); limite',lim[p].toFixed(0)+'°')}
 // Torção: para onde o cotovelo (ou o joelho) dobra, em volta do eixo do braço (ou da coxa). Zero é a frente do tórax com o braço caído, levada pelo menor arco até o
 // rumo atual (na perna, a parte de trás da bacia). Positivo é rotação interna. Rumo = [fora, cima, frente]. Só conta com dobra de mais de 25° e o osso longe da vertical para cima.
 const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const torcao=(p,u,f)=>{if(ang(u,f)<25||u[1]>.77)return null
  const z=p==='braço'?[0,0,1]:[0,0,-1],d=[0,-1,0],v=cr(d,u),c=dt(d,u),k=cr(v,z),kk=cr(v,k),n=z.map((x,i)=>x+k[i]+kk[i]/(1+c)),h=dt(f,u),q=f.map((x,i)=>x-h*u[i]),m=Math.hypot(...q)
  return 57.2958*Math.atan2(dt(cr(n,q),u)/m,dt(n,q)/m)}
 const lt={};for(const p in PAR){const t=hum[p].map(x=>torcao(p,x[1],x[2])).filter(x=>x!==null);lt[p]=[pct(t,.001)-10,pct(t,.999)+10];console.log(p,'torção humana',[.001,.01,.5,.99,.999].map(q=>pct(t,q).toFixed(0)).join(' '),'limite',lt[p].map(x=>x.toFixed(0)).join('..'))}
 const tr=[],ab={},J=r.jogo
 for(let i=0;i<J.length;i++){const [n,id,p,L,e,t,u,sem]=J[i];if(!PAR[p])continue;const f=J[i+1][6],to=torcao(p,u,f);let m=180;for(const w of hum[p]){const a=ang(w[1],u);if(a<m)m=Math.min(m,Math.max(a,ang(w[2],f)))}
  const x=to===null?0:Math.max(lt[p][0]-to,to-lt[p][1]);const quebra=x>0,longe=m>45;if(!quebra&&!longe)continue
  const k=sem+id+p+L,o=ab[k];if(o&&n-o.ate<=2){o.ate=n;if(m>o.d){o.d=m;o.pior=n}if(x>o.x){o.x=x;o.to=to}if(!o.e.includes(e))o.e.push(e)}else tr.push(ab[k]={sem,id,p,L,de:n,ate:n,d:m,x:Math.max(0,x),to,pior:n,e:[e]})}
 tr.sort((a,b)=>b.x-a.x||b.d-a.d);fs.writeFileSync(dir+'/membros.json',JSON.stringify({limite:lt,trechos:tr},null,1))
 for(const t of tr)console.log(`${t.x>0?'QUEBRADO':'DISTANTE'} ${t.id==='j'?'Pescador':'Melchior'} ${t.p==='braço'?'braço':'perna'} ${t.L==='Right'?'D':'E'} torção ${t.to===null?'-':t.to.toFixed(0)+'°'}${t.x>0?' ('+t.x.toFixed(0)+'° além do limite)':''}, a ${t.d.toFixed(0)}° da pessoa mais próxima q${t.de}-${t.ate} (pior ${t.pior}) ${t.e.join('/')}${t.sem===semente?'':' · luta '+t.sem}`)
 console.log(tr.length,'trechos com o membro em pose que ninguém faz,',tr.filter(t=>t.sem===semente).length,'na demo');if(tr.length)process.exitCode=1
}finally{await nav.close()}
