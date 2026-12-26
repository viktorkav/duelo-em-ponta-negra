// Grossura de pulsos e tornozelos. Uso: node grossura.mjs <pasta> [html]
// Compara cada fatia da pele, do meio do osso até a junta, com a mesma fatia no repouso, na demo e na pose de vitória. Abaixo de 84% a junta afina como papel de bala torcido.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2),MIN=.84
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const p=await nav.newPage({viewport:{width:960,height:540}});await p.addInitScript(()=>window.captura=true)
await p.goto(pathToFileURL(path.resolve(html)).href);await p.waitForFunction('window.arenaPronta',null,{timeout:60000});await p.evaluate('film.pause();cinema=true')
await p.addScriptTag({content:'window.partida='+partida.toString()})
const r=await p.evaluate(()=>{const A=renderArena.atores,V=A.j.all.Hips.position.clone().constructor,Q=A.j.all.Hips.quaternion.clone().constructor,G=[],info={}
 for(const id of ['j','d'])for(const [no,pai,f] of [['pulso','ForeArm','Hand'],['tornozelo','Leg','Foot']])for(const L of ['Right','Left']){
  let M=null;A[id].actor.traverse(o=>{if(o.isSkinnedMesh&&(!M||o.geometry.attributes.position.count>M.geometry.attributes.position.count))M=o})
  const bn=M.skeleton.bones.map(b=>b.name.replace('mixamorig','').replace(':','')),ip=bn.indexOf(L+pai),jf=bn.indexOf(L+f)
  const g=M.geometry.attributes,P=i=>new V().setFromMatrixPosition(M.skeleton.boneInverses[i].clone().invert()),a=P(ip),b=P(jf),ax=b.clone().sub(a),len=ax.length();ax.normalize()
  // fatias do antebraço até a mão, no repouso
  const fat=[.55,.7,.8,.88,.95,1.02].map(u=>({u,v:[]}))
  for(let v=0;v<g.position.count;v++){const q=new V().fromBufferAttribute(g.position,v).applyMatrix4(M.bindMatrix),t=q.clone().sub(a).dot(ax)/len;if(q.distanceTo(a.clone().addScaledVector(ax,t*len))>len*.45)continue;for(const F of fat)if(Math.abs(t-F.u)<.035)F.v.push(v)}
  const area=(pts)=>{const c=new V;pts.forEach(q=>c.add(q));c.multiplyScalar(1/pts.length);let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;for(const q of pts){const d=q.clone().sub(c);xx+=d.x*d.x;xy+=d.x*d.y;xz+=d.x*d.z;yy+=d.y*d.y;yz+=d.y*d.z;zz+=d.z*d.z}const n=pts.length;[xx,xy,xz,yy,yz,zz]=[xx,xy,xz,yy,yz,zz].map(q=>q/n);return Math.sqrt(xx+yy+zz)}
  for(const F of fat){F.r=area(F.v.map(v=>new V().fromBufferAttribute(g.position,v).applyMatrix4(M.bindMatrix)));F.n=F.v.length;F.v=F.v.filter((_,i)=>i%Math.ceil(F.v.length/60)===0);F.r=area(F.v.map(v=>new V().fromBufferAttribute(g.position,v).applyMatrix4(M.bindMatrix)))}
  info[id+no+L]=fat.map(F=>F.u+':'+F.n);G.push({id,no,L,M,fat,area,pai,f})}
 const out=[],cam=[],L=partida(32992,()=>{}),w=new V
 const C=renderArena.cam||renderArena.camera
 for(let n=0,ex=0;n<2400&&ex<40;n++){L.jogar();if(L.game.fase==='fim')ex++;pintar(g,im,L.game)
  for(const x of G){x.M.updateWorldMatrix(true,false);const s=x.M.getWorldScale(new V).x;let m=9,mu=0;for(const F of x.fat){if(F.v.length<8)continue;const a=x.area(F.v.map(v=>{const q=new V().fromBufferAttribute(x.M.geometry.attributes.position,v);x.M.applyBoneTransform(v,q);return q.applyMatrix4(x.M.matrixWorld)}))/s/F.r;if(a<m){m=a;mu=F.u}}out.push([n,x.id,x.no,x.L,m,mu,L.game[x.id].estado])}}
 return {out,info,chaves:Object.keys(renderArena)}})
await nav.close()
for(const id of ['j','d'])for(const no of ['pulso','tornozelo']){const v=r.out.filter(x=>x[1]===id&&x[2]===no).map(x=>x[4]).sort((a,b)=>a-b);console.log(id,no,[0,.01,.05,.25,.5].map(q=>v[Math.floor(q*(v.length-1))].toFixed(2)).join(' '))}
const tr=[],ab={};for(const [n,id,no,L,m,u,e] of r.out){if(m>MIN)continue;const c=id+no+L,o=ab[c];if(o&&n-o.ate<=2){o.ate=n;if(m<o.m){o.m=m;o.p=n;o.u=u}if(!o.e.includes(e))o.e.push(e)}else tr.push(ab[c]={id,no,L,de:n,ate:n,m,p:n,u,e:[e]})}
tr.sort((a,b)=>a.m-b.m);fs.writeFileSync(dir+'/grossura.json',JSON.stringify(tr,null,1))
for(const t of tr)console.log(`FINO ${t.id==='j'?'Pescador':'Melchior'} ${t.no} ${t.L==='Right'?'D':'E'} ${(t.m*100).toFixed(0)}% da grossura q${t.de}-${t.ate} (pior ${t.p}) ${t.e.join('/')}`)
console.log(tr.length,'trechos com pulso ou tornozelo espremido');if(tr.length)process.exitCode=1
