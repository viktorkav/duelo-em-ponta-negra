// Corpo que atravessa o próprio corpo. Uso: node cruzar.mjs <pasta> [html]
// Teste exato: o eixo de uma parte (ossos do antebraço, da mão, de cada dedo, da canela, do pé; haste do cetro) fura a malha deformada da outra. Encostar ou afundar a roupa não conta.
// Antebraço, mão e cetro contra pernas, tronco, cabeça e o outro braço do mesmo lutador; canela e pé contra canela e pé do outro lado. Demo e lutas extras (SEMENTES=1,2 troca as extras).
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2)
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number),semente=Number(JSON.parse(fs.readFileSync('demo.json','utf8')).semente)
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
// Uma página por luta, ao mesmo tempo.
const lutar=async sem=>{
 const p=await nav.newPage({viewport:{width:960,height:540}})
 await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href)
 await p.waitForFunction('window.arenaPronta',null,{timeout:90000})
 await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.partida='+partida.toString()})
 const r=await p.evaluate(sem=>{
  const A=renderArena.atores,V=A.j.all.Hips.position.clone().constructor,prep={}
  let cena=A.j.actor;while(cena.parent)cena=cena.parent
  let cetro=null;cena.traverse(o=>{if(o.name==='Cetro')cetro=o})
  if(!cetro)throw Error('cetro não encontrado')
  for(const id of ['j','d']){
   const all=A[id].all,pele=[],eixos=[],nomes=Object.keys(all)
   const tipo=n=>{if(/^(Hips|Spine\d?)$/.test(n))return ['tronco',''];if(/^(Neck|Head)$/.test(n))return ['cabeça',''];const m=/^(Right|Left)(Arm|ForeArm|Hand|UpLeg|Leg|Foot|Toe)/.exec(n);return m&&[{Arm:'braço',ForeArm:'antebraço',Hand:'mão',UpLeg:'coxa',Leg:'canela',Foot:'pé',Toe:'pé'}[m[2]],m[1]]}
   A[id].actor.traverse(m=>{if(!m.isSkinnedMesh||!m.visible||!m.geometry.attributes.skinIndex)return
    const g=m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,N=g.attributes.position.count,de=new Array(N)
    const cl=m.skeleton.bones.map(b=>tipo(b.name.replace('mixamorig','').replace(':','')))
    for(let v=0;v<N;v++){let k=0;for(let q=1;q<4;q++)if(sw.getComponent(v,q)>sw.getComponent(v,k))k=q;const c=cl[si.getComponent(v,k)];de[v]=c&&c.join('|')}
    const ix=g.index,T=(ix?ix.count:N)/3,por={}
    for(let t=0;t<T;t++){const q=[0,1,2].map(k=>ix?ix.getX(t*3+k):t*3+k),c=de[q[0]];if(c&&c===de[q[1]]&&c===de[q[2]])(por[c]??=[]).push(...q)}
    for(const c in por){const [t,l]=c.split('|');pele.push({m,t,l,tri:por[c],vs:[...new Set(por[c])]})}})
   for(const l of ['Right','Left']){
    eixos.push(['antebraço',l,l+'ForeArm',l+'Hand'],['canela',l,l+'Leg',l+'Foot'])
    for(const n of nomes){const pai=all[n].parent?.name.replace('mixamorig','').replace(':','');if(pai&&all[pai]&&tipo(pai)?.[1]===l){if(n.startsWith(l+'Hand')&&pai.startsWith(l+'Hand'))eixos.push(['mão',l,pai,n]);if(n.startsWith(l+'Toe'))eixos.push(['pé',l,pai,n])}}}
   prep[id]={pele,eixos}}
  // comprimento do segmento dentro da malha: pontos de entrada e saída sobre os triângulos
  const e1=new V,e2=new V,h=new V,s=new V,q=new V
  const furos=(a,d,P,tri)=>{const o=[];for(let i=0;i<tri.length;i+=3){const A=P[tri[i]],B=P[tri[i+1]],C=P[tri[i+2]];e1.copy(B).sub(A);e2.copy(C).sub(A);h.crossVectors(d,e2);const k=e1.dot(h);if(Math.abs(k)<1e-12)continue;const f=1/k;s.copy(a).sub(A);const u=f*s.dot(h);if(u<0||u>1)continue;q.crossVectors(s,e1);const v=f*d.dot(q);if(v<0||u+v>1)continue;const t=f*e2.dot(q);if(t>=0&&t<=1)o.push(t)}return o}
  const out=[],L=partida(sem,()=>{}),A0=new V,B0=new V,D=new V,ce=new V
  for(let n=0;L.game.fase!=='fim'&&n<2400;n++){L.jogar();pintar(g,im,L.game)
   for(const id of ['j','d']){const {pele,eixos}=prep[id],all=A[id].all,cache=new Map
    const segs=eixos.map(([t,l,i,f])=>[t,l,all[i].getWorldPosition(new V),all[f].getWorldPosition(new V)])
    if(id==='d'&&cetro.visible){cetro.updateWorldMatrix(true,false);segs.push(['cetro','',cetro.localToWorld(new V(0,-.2,0)),cetro.localToWorld(new V(0,.4,0))],['cetro','',cetro.localToWorld(new V(-.17,.572,0)),cetro.localToWorld(new V(.17,.572,0))],['cetro','',cetro.localToWorld(new V(0,.4,0)),cetro.localToWorld(new V(0,.74,0))])}
    for(const [t,l,a,b] of segs)for(const p of pele){
     const braco=t==='cetro'||t==='mão'||t==='antebraço'
     if(braco?(['braço','antebraço','mão'].includes(p.t)&&(p.l===l||t==='cetro'&&p.t==='mão')):!(['canela','pé'].includes(p.t)&&p.l!==l))continue
     let c=cache.get(p)
     if(!c){const P={},min=new V(1e9,1e9,1e9),max=new V(-1e9,-1e9,-1e9);p.m.updateWorldMatrix(true,false);for(const v of p.vs){const w=new V().fromBufferAttribute(p.m.geometry.attributes.position,v);p.m.applyBoneTransform(v,w);w.applyMatrix4(p.m.matrixWorld);P[v]=w;min.min(w);max.max(w)}cache.set(p,c={P,min,max})}
     if(Math.max(a.x,b.x)<c.min.x||Math.min(a.x,b.x)>c.max.x||Math.max(a.y,b.y)<c.min.y||Math.min(a.y,b.y)>c.max.y||Math.max(a.z,b.z)<c.min.z||Math.min(a.z,b.z)>c.max.z)continue
     D.copy(b).sub(a);const f=furos(a,D,c.P,p.tri);if(!f.length)continue
     out.push([n,id,t+(l==='Right'?' D':l==='Left'?' E':''),p.t+(p.l==='Right'?' D':p.l==='Left'?' E':''),f.length,L.game[id].estado])}}}
  return out},sem)
 await p.close();return r.map(x=>[sem,...x])
}
try{
 const out=(await Promise.all([semente,...extras].map(lutar))).flat(),tr=[],ab={}
 for(const [sem,n,id,x,y,f,e] of out){const c=[sem,id,x,y].join(),o=ab[c];if(o&&n-o.ate<=2){if(n!==o.ate)o.q++;o.ate=n;o.f+=f;if(!o.e.includes(e))o.e.push(e)}else tr.push(ab[c]={sem,id,x,y,de:n,ate:n,q:1,f,e:[e]})}
 tr.sort((a,b)=>(b.sem===semente)-(a.sem===semente)||b.q-a.q);fs.writeFileSync(dir+'/cruzar.json',JSON.stringify(tr,null,1))
 for(const t of tr)console.log(`ATRAVESSA ${t.id==='j'?'Pescador':'Melchior'} ${t.x} em ${t.y} q${t.de}-${t.ate} (${t.q} quadros) ${t.e.join('/')}${t.sem===semente?'':' · luta '+t.sem}`)
 console.log(tr.length,'trechos com o corpo atravessando o próprio corpo,',tr.filter(t=>t.sem===semente).length,'na demo');if(tr.length)process.exitCode=1
}finally{await nav.close()}
