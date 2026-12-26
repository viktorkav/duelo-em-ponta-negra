// Pesos de pele do antebraço e da canela. As faixas giram como seções
// rígidas, em vez de misturar matrizes opostas na mesma seção da pele.
import * as T from 'three'
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion()
export function repartir(mesh,rei){
 const sk=mesh.skeleton,{position,skinIndex,skinWeight}=mesh.geometry.attributes
 const animar=[]
 for(const lado of ['Left','Right']){
  const id=n=>sk.bones.findIndex(b=>b.name.endsWith(lado+n))
  const i=id(rei?'ForeArm':'Leg'),j=id(rei?'Hand':'Foot')
  const origem=k=>V().setFromMatrixPosition(sk.boneInverses[k].clone().invert())
  const a=origem(i),b=origem(j),eixo=b.clone().sub(a)
  const passo=8,inicio=sk.bones.length,faixas=[]
  for(let k=0;k<=passo;k++){
   const osso=new T.Bone()
   osso.name=lado+(rei?'ForeArm':'Leg')+'Faixa'+k
   sk.bones.push(osso);sk.boneInverses.push(new T.Matrix4())
   faixas.push(osso)
  }
  const p=V()
  for(let n=0;n<position.count;n++){
   let u=0,v=0
   for(let k=0;k<4;k++){
    const idx=skinIndex.getComponent(n,k)
    if(idx===i)u+=skinWeight.getComponent(n,k)
    if(idx===j)v+=skinWeight.getComponent(n,k)
   }
   if(rei?u+v<.001:u<.001||u+v<.999)continue
   const t=p.fromBufferAttribute(position,n).applyMatrix4(mesh.bindMatrix).sub(a).dot(eixo)/eixo.lengthSq()
   // Peso residual do polegar, junto à manga, não deve torcer o punho.
   if(rei&&(t>1.12||t<.18&&u+v<.999))continue
   const f=passo*T.MathUtils.clamp(rei?t:v,0,1),k=Math.min(passo-1,Math.floor(f))
   skinIndex.setXYZW(n,inicio+k,inicio+k+1,0,0)
   skinWeight.setXYZW(n,1-f+k,f-k,0,0)
  }
  const q=Q(),r=Q(),s=Q(),g=Q(),atual=V(),escala=V(),centro=V(),m=new T.Matrix4()
  animar.push(()=>{
   m.multiplyMatrices(sk.bones[i].matrixWorld,sk.boneInverses[i]).decompose(p,q,escala)
   m.multiplyMatrices(sk.bones[j].matrixWorld,sk.boneInverses[j]).decompose(p,r,escala)
   centro.setFromMatrixPosition(sk.bones[j].matrixWorld)
   if(rei){
    atual.copy(eixo).normalize().applyQuaternion(q)
    g.copy(r).multiply(s.copy(q).invert())
    let ang=2*Math.atan2(g.x*atual.x+g.y*atual.y+g.z*atual.z,g.w)
    if(ang>Math.PI)ang-=Math.PI*2
    if(ang< -Math.PI)ang+=Math.PI*2
    g.setFromAxisAngle(atual,ang).multiply(q)
   }
   for(let k=0;k<=passo;k++){
    const t=k/passo
    if(rei)s.copy(q).slerp(g,t).slerp(r,T.MathUtils.smoothstep(t,.75,1))
    else s.copy(q).slerp(r,t)
    p.copy(b).multiply(escala).applyQuaternion(s).negate().add(centro)
    faixas[k].matrixWorld.compose(p,s,escala)
   }
  })
 }
 sk.init()
 return ()=>{for(const f of animar)f()}
}
