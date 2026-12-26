import * as T from 'three'
// O ângulo sólido de cada esfera, ponderado pela normal da superfície,
// aproxima a fração do hemisfério bloqueada pelos volumes do corpo.
const volumes=[['Head',.14],['Neck',.107],['Spine2',.209],['Hips',.175]]
for(const lado of ['Left','Right'])for(const [a,b,r] of [
 ['Arm','ForeArm',.102],['ForeArm','Hand',.086],['UpLeg','Leg',.121],['Leg','Foot',.086]
])volumes.push([lado+a,r,lado+b])
export function oclusao(){
 const esferas=volumes.map(()=>new T.Vector4()),p=new T.Vector3(),q=p.clone()
 return {value:esferas,atualizar(all){
  volumes.forEach(([a,r,b],i)=>{
   p.setFromMatrixPosition(all[a].matrixWorld)
   if(b)p.lerp(q.setFromMatrixPosition(all[b].matrixWorld),.5)
   esferas[i].set(p.x,p.y,p.z,r)
  })
 }}
}
export const ambiente=`
uniform vec4 volumes[${volumes.length}];
float oclusao(vec3 p,vec3 n){
 float total=.42*(1.-smoothstep(.0,.18,p.y))*(1.-.62*n.y);
 for(int i=0;i<${volumes.length};i++){
  vec3 delta=volumes[i].xyz-p;
  float r=volumes[i].w,d2=dot(delta,delta)+.0001;
  float angulo=max(0.,dot(delta,n)+.44*r)*inversesqrt(d2);
  total+=min(.65,r*r/d2)*angulo*(1.-smoothstep(.035,.45,d2));
 }
 return min(1.,total);
}`
