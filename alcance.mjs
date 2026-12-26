// Alcance em repouso de cada esqueleto. As amostras vêm das próprias
// capturas do lutador, espelhadas entre esquerda e direita.
import * as T from 'three'
const Q=()=>new T.Quaternion(),rad=Math.PI/180
const biblioteca=new WeakMap()
export function prepararAlcance(id,all,pos,repouso,cap){
 const vetor=(a,b)=>pos[b].clone().sub(pos[a]).normalize()
 const alto=vetor('Hips','Head')
 const lado=vetor('RightArm','LeftArm').projectOnPlane(alto).normalize()
 const frente=alto.clone().cross(lado).normalize()
 if(frente.dot(vetor('LeftFoot','LeftToeBase'))<0)frente.negate()
 // Acervo compartilhado pelos dois esqueletos. Guardar o par da MESMA
 // amostra, já no referencial comum fora/cima/frente, antes da redução.
 if(!biblioteca.has(cap))biblioteca.set(cap,{braco:[],coxa:[]})
 const pares=biblioteca.get(cap),coletar=!pares[id]
 const projetar=v=>new T.Vector3(v.dot(lado),v.dot(alto),v.dot(frente))
 const grupo={}
 const criar=(nome,s,pai,osso,fim,ponta)=>{
  const eixo=vetor(osso,fim),amostras=grupo[nome]??=[]
  const indices=[]
  for(let b=all[osso];b!==all[pai];b=b.parent)indices.push(3+4*cap.ossos.indexOf(b.name.replace('mixamorig','').replace(':','')))
  const refletir=v=>s===1?v:v.addScaledVector(lado,-2*v.dot(lado))
  const a=repouso[pai],b=repouso[osso].clone().invert(),q=Q(),local=Q()
  const elo=ponta&&vetor(fim,ponta),inverso=ponta&&repouso[fim].clone().invert()
  const filho=3+4*cap.ossos.indexOf(fim)
  function amostrar(buffer,i){
   q.copy(a)
   for(let j=indices.length-1;j>=0;j--)q.multiply(local.fromArray(buffer,i+indices[j]).normalize())
   const v=refletir(eixo.clone().applyQuaternion(local.copy(q).multiply(b)))
   if(elo&&coletar){
    q.multiply(local.fromArray(buffer,i+filho).normalize()).multiply(inverso)
    pares[nome].push([projetar(v),projetar(refletir(elo.clone().applyQuaternion(q)))])
   }
   for(const u of amostras)if(u.dot(v)>.9976)return
   amostras.push(v)
  }
  const vetores=[]
  // Busca exata no entorno da direção. Se a célula estiver longe de
  // toda a captura, procurar o vizinho mais próximo na lista completa.
  const vizinhos=new Map()
  function distancia(v){
   const {x,y,z}=v,i=Math.round(x*5),j=Math.round(y*5),k=Math.round(z*5)
   const chave=i*121+j*11+k
   let lista=vizinhos.get(chave)
   if(!lista){
    lista=[]
    for(const u of vetores)if((u.x-i*.2)**2+(u.y-j*.2)**2+(u.z-k*.2)**2<.36)lista.push(u)
    vizinhos.set(chave,lista)
   }
   let melhor=-1
   for(let n=0;n<lista.length;n++){
    const u=lista[n],d=x*u.x+y*u.y+z*u.z
    if(d>.939692621)return 0
    if(d>melhor)melhor=d
   }
   if(melhor<.91)for(let n=0;n<vetores.length;n++){
    const u=vetores[n],d=x*u.x+y*u.y+z*u.z
    if(d>melhor)melhor=d
   }
   return Math.max(0,Math.acos(Math.min(1,melhor))/rad-20)
  }
  return {amostrar,preparar:()=>amostras.forEach(v=>vetores.push(refletir(v.clone()))),distancia,eixo,vetores}
 }
 const ret={}
 for(const [s,l] of [[-1,'Right'],[1,'Left']]){
  ret[l+'Arm']=criar('braco',s,'Spine2',l+'Arm',l+'ForeArm',l+'Hand')
  ret[l+'UpLeg']=criar('coxa',s,'Hips',l+'UpLeg',l+'Leg',l+'Foot')
  ret[l+'Foot']=criar('pe',s,l+'Leg',l+'Foot',l+'ToeBase')
  ret[l+'Shoulder']=criar('clavicula',s,'Spine2',l+'Shoulder',l+'Arm')
 }
 ret.Head=criar('cabeca',1,'Spine2','Head','HeadTop_End')
 ret.Spine=criar('lombar',1,'Hips','Spine','Spine1')
 ret.Spine2=criar('torax',1,'Spine','Spine2','Neck')
 const passo=3+4*cap.ossos.length,juntas=Object.values(ret)
 for(const txt of Object.values(cap[id])){
  const dados=new Int16Array(Uint8Array.from(atob(txt),x=>x.charCodeAt(0)).buffer)
  for(let i=0;i+passo<=dados.length;i+=2*passo)for(const m of juntas)m.amostrar(dados,i)
 }
 for(const m of juntas)m.preparar()
 pares[id]=true
 ret.pares=pares
 return ret
}
