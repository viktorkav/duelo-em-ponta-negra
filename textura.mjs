// Ruído de valor em coordenadas do material. A rotação de cada oitava
// evita que os grãos do atlas alinhem em fileiras na perspectiva baixa.
export const ruidoGLSL=`
float semente(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float ruido(vec2 p){
 vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(semente(i),semente(i+vec2(1,0)),f.x),
            mix(semente(i+vec2(0,1)),semente(i+1.),f.x),f.y);
}
float camadas(vec2 p){
 mat2 giro=mat2(1.82,-1.17,1.17,1.82);
 return .55*ruido(p)+.3*ruido(giro*p)+.15*ruido(giro*giro*p)-.5;
}
`

import * as T from 'three'
// Diferenças centrais sobre alturas periódicas. O mip reduz a trama
// distante e conserva o sulco maior que ainda ocupa vários pixels.
function normal(){
 const n=256,h=new Float32Array(n*n),rgba=new Uint8Array(4*n*n)
 let s=109
 const rand=()=>((s=s*16807%2147483647)/2147483647)
 for(const passo of [32,16,8,4,2]){
  const k=n/passo,d=Float32Array.from({length:k*k},rand)
  const ponto=(x,y)=>d[(y%k)*k+(x%k)]
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const a=i/passo|0,b=j/passo|0,u=i/passo-a,v=j/passo-b
   h[j*n+i]+=Math.sqrt(passo)*((1-v)*((1-u)*ponto(a,b)+u*ponto(a+1,b))+v*((1-u)*ponto(a,b+1)+u*ponto(a+1,b+1)))
  }
 }
 const at=(i,j)=>h[(j&255)*n+(i&255)]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=at(i-1,j)-at(i+1,j),y=at(i,j-1)-at(i,j+1),l=127/Math.hypot(x,y,1)
  rgba.set([128+x*l,128+y*l,128+l,255],4*(j*n+i))
 }
 const m=new T.DataTexture(rgba,n,n)
 m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true
 m.wrapS=m.wrapT=T.RepeatWrapping;m.needsUpdate=true
 return m
}
export const relevo={value:normal()}
export const trama=`
uniform sampler2D relevo;
vec3 fibraNormal(vec3 n,vec3 p,vec2 uv,float amplitude){
 vec3 a=cross(dFdy(p),n),b=cross(n,dFdx(p));
 vec2 x=dFdx(uv),y=dFdy(uv);
 vec3 t=a*x.x+b*y.x,v=a*x.y+b*y.y;
 vec2 detalhe=texture2D(relevo,uv).xy*2.-1.;
 float k=inversesqrt(max(1.e-18,max(dot(t,t),dot(v,v))));
 return normalize(n+(t*detalhe.x+v*detalhe.y)*k*amplitude);
}`

// Segunda camada dielétrica. A faixa longa reflete o céu sobre o
// verniz e o ponto quente ocupa só o núcleo do lóbulo especular.
export const verniz=`
vec3 cobrir(vec3 base,vec3 n,vec3 v,float peso){
 float nv=clamp(dot(n,v),0.,1.);
 float fresnel=.045+.955*pow(1.-nv,5.);
 vec3 h=normalize(v+vec3(-.55,.73,.39));
 float brilho=dot(n,h);
 float ponto=smoothstep(.957,.97,brilho);
 float linha=1.-smoothstep(.016,.035,abs(reflect(-v,n).y-.49));
 float reflexo=.85*ponto+.33*linha+.12*smoothstep(.86,.9,brilho);
 return base*(1.-peso*fresnel*.18)+peso*(vec3(1.,.93,.73)*reflexo+vec3(.39,.41,.52)*fresnel)*smoothstep(.11,.26,nv);
}
`
