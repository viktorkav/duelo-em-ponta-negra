import * as T from 'three'

// Subdivisão adaptativa por aresta. Os pontos originais vêm primeiro.
// Cada triângulo se divide em 1, 2, 3 ou 4 sem junções em T.
export function detalhar(base){
 const {position:p,normal:n,skinIndex:osso,skinWeight:peso,uv}=base.attributes
 const original=p.count,ids=base.index,pares=new Map(),faces=[],novos=[]
 const alvo=i=>{
  const y=p.getY(i),z=Math.abs(p.getZ(i))
  if(!osso)return y>.057
  return y>.887||z>.324||y>.595&&y<.79&&z>.087||y>.18&&y<.502
 }
 const marcado=Uint8Array.from({length:original},(_,i)=>+alvo(i))
 function partir(i,j){
  if(!(marcado[i]||marcado[j]))return -1
  if(osso){
   // Nas regiões já densas reservar a divisão para as arestas
   // que ainda atravessam vários pixels na câmera de luta.
   const dx=p.getX(i)-p.getX(j),dy=p.getY(i)-p.getY(j),dz=p.getZ(i)-p.getZ(j)
   const mao=Math.max(Math.abs(p.getZ(i)),Math.abs(p.getZ(j)))>.324
   const coroa=Math.max(p.getY(i),p.getY(j))>.887
   const lim=mao ? .0065 : coroa ? .0075 : .013
   if(dx*dx+dy*dy+dz*dz<lim*lim)return -1
  }
  const chave=Math.min(i,j)*original+Math.max(i,j)
  let k=pares.get(chave)
  if(k===undefined){k=original+novos.length;pares.set(chave,k);novos.push([i,j])}
  return k
 }
 function canto(a,b,c,x,y,z){
  faces.push(a,x,z)
  if(y<0)faces.push(x,b,c,x,c,z)
  else faces.push(x,b,y,y,c,z,x,y,z)
 }
 for(let i=0;i<ids.count;i+=3){
  const a=ids.getX(i),b=ids.getX(i+1),c=ids.getX(i+2)
  const x=partir(a,b),y=partir(b,c),z=partir(c,a)
  if(x>=0&&z>=0)canto(a,b,c,x,y,z)
  else if(y>=0&&x>=0)canto(b,c,a,y,z,x)
  else if(z>=0&&y>=0)canto(c,a,b,z,x,y)
  else if(x>=0)faces.push(a,x,c,x,b,c)
  else if(y>=0)faces.push(b,y,a,y,c,a)
  else if(z>=0)faces.push(c,z,b,z,a,b)
  else faces.push(a,b,c)
 }
 const total=original+novos.length,g=new T.BufferGeometry()
 function copiar(attr,nome,tipo=Float32Array){
  const v=new T.BufferAttribute(new tipo(total*attr.itemSize),attr.itemSize)
  for(let i=0;i<original;i++)for(let k=0;k<v.itemSize;k++)v.setComponent(i,k,attr.getComponent(i,k))
  g.setAttribute(nome,v);return v
 }
 const verts=copiar(p,'position'),norm=copiar(n,'normal'),map=copiar(uv,'uv')
 const bones=osso&&copiar(osso,'skinIndex',Uint16Array),weights=peso&&copiar(peso,'skinWeight')
 const a=new T.Vector3(),b=a.clone(),na=a.clone(),nb=a.clone(),d=a.clone()
 // Relaxar apenas a cópia de desenho. A componente normal da média
 // dos vizinhos suaviza as quinas sem arrastar a pintura ao longo da pele.
 // A coroa conserva as pontas e o rosto mantém os vértices da captura.
 if(osso){
  const desvio=new Float32Array(original),conta=new Uint16Array(original)
  // Um leque fechado percorre cada vizinho nas duas direções.
  // Nas costuras abertas das ilhas de UV, não deslocar a borda.
  const aberta=new Int32Array(original)
  for(let k=0;k<ids.count;k+=3)for(let j=0;j<3;j++){
   const i=ids.getX(k+j),v=ids.getX(k+(j+1)%3)
   if(!marcado[i])continue
   aberta[i]^=v^ids.getX(k+(j+2)%3)
   na.fromBufferAttribute(n,i);nb.fromBufferAttribute(n,v)
   if(na.dot(nb)<.32)continue
   desvio[i]+=b.fromBufferAttribute(p,v).sub(a.fromBufferAttribute(p,i)).dot(na)
   conta[i]++
  }
  for(let i=0;i<original;i++){
   if(conta[i]<4||aberta[i])continue
   a.fromBufferAttribute(p,i);na.fromBufferAttribute(n,i)
   const maximo=a.y>.887 ? .00068 : Math.abs(a.z)>.324 ? .0011 : .0028
   const mover=T.MathUtils.clamp(.58*desvio[i]/conta[i],-maximo,maximo)
   a.addScaledVector(na,mover)
   verts.setXYZ(i,a.x,a.y,a.z)
  }
 }
 for(let i=original;i<total;i++){
  const [u,v]=novos[i-original]
  a.fromBufferAttribute(verts,u);b.fromBufferAttribute(verts,v)
  na.fromBufferAttribute(n,u);nb.fromBufferAttribute(n,v)
  // Média das projeções nos planos tangentes de cada extremidade.
  d.subVectors(b,a)
  const k=(osso ? .137 : .225)*T.MathUtils.smoothstep(na.dot(nb),.35,.88)
  a.lerp(b,.5).addScaledVector(na,-k*na.dot(d)).addScaledVector(nb,k*nb.dot(d))
  na.add(nb).normalize()
  verts.setXYZ(i,a.x,a.y,a.z);norm.setXYZ(i,na.x,na.y,na.z)
  map.setXY(i,(uv.getX(u)+uv.getX(v))/2,(uv.getY(u)+uv.getY(v))/2)
  if(!osso)continue
  const soma=new Map()
  for(let j of [u,v])for(let c=0;c<4;c++){
   const id=osso.getComponent(j,c)
   soma.set(id,(soma.get(id)||0)+peso.getComponent(j,c))
  }
  const top=[...soma].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const totalPeso=top.reduce((s,x)=>s+x[1],0)
  top.forEach(([id,w],c)=>{bones.setComponent(i,c,id);weights.setComponent(i,c,w/totalPeso)})
 }
 g.setIndex(faces)
 g.userData.triangulos=[ids.count/3,faces.length/3]
 return g
}
