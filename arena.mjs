import {expressao,atingido} from './expressao.mjs'
import {repartir} from './volume.mjs'
import {filme} from './filme.mjs'
import {nevoa} from './nevoa.mjs'
import {espelho} from './espelho.mjs'
import {detalhar} from './subdividir.mjs'
import {receberSol} from './sol.mjs'
import {oclusao,ambiente} from './oclusao.mjs'
import {relevo,trama,verniz} from './textura.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {bind} from './rig.mjs'
import {praia} from './praia.mjs'
import {equip,apoiarCetro} from './aderecos.mjs'
import {filmar} from './camera.mjs'
const V=(...args)=>new T.Vector3(...args),{max,min,cos,sin}=Math

// Pele do pescador. Os dois ossos do clipe dão os centros das juntas.
// Faixas auxiliares da própria malha repartem a torção da manga, também
// no contorno e na sombra. A hierarquia de captura continua inalterada.
function mangas(mesh,torax){
 const sk=mesh.skeleton,{position,skinIndex,skinWeight,uv}=mesh.geometry.attributes
 const id=n=>sk.bones.findIndex(b=>b.name.endsWith(n))
 const ponto=i=>V().setFromMatrixPosition(sk.boneInverses[i].clone().invert())
 const espinha=id('Spine2'),anima=[]
 anima.push(()=>torax.value.multiplyMatrices(sk.bones[espinha].matrixWorld,sk.boneInverses[espinha]).multiply(mesh.bindMatrix).invert())
 const img=mesh.material.map.image,cv=document.createElement('canvas')
 cv.width=img.width;cv.height=img.height
 const ctx=cv.getContext('2d');ctx.drawImage(img,0,0)
 const pixels=ctx.getImageData(0,0,cv.width,cv.height).data
 const sat=x=>max(0,min(1,x)),suave=x=>sat(x)**2*(3-2*sat(x))
 for(const lado of ['Right','Left']){
  const om=id(lado+'Shoulder'),br=id(lado+'Arm'),an=id(lado+'ForeArm'),mao=id(lado+'Hand')
  const a=ponto(br),b=ponto(an),c=ponto(mao),sinal=Math.sign(a.z)
  const base=b.clone().sub(a).normalize(),fim=c.clone().sub(b).normalize()
  const faixas=[0,.32,.61,.81,1,1.22,1.5,1.78,2]
  const inicio=sk.bones.length
  const juntas=faixas.map(h=>{
   const osso=new T.Bone()
   sk.bones.push(osso);sk.boneInverses.push(new T.Matrix4())
   return {osso,h,repouso:h<=1?a.clone().lerp(b,h):b.clone().lerp(c,h-1)}
  })
  for(let i=0;i<position.count;i++){
   const z=position.getZ(i)*sinal,y=position.getY(i)
   if(z<.076||y<.5)continue
   const indices=[0,1,2,3].map(k=>skinIndex.getComponent(i,k))
   const pesos=indices.map((_,k)=>skinWeight.getComponent(i,k))
   const arm=indices.reduce((w,j,k)=>w+([br,an].includes(j)?pesos[k]:0),0)
   const lateral=1-suave((z-.148)/.023)
   const tronco=lateral*(1-suave((y-.641-.21*position.getX(i))/.028))
   if(tronco>.999){
    for(let k=0;k<4;k++)if([om,br,an].includes(indices[k]))skinIndex.setComponent(i,k,espinha)
    continue
   }
   if(!arm)continue
   const pixel=4*(Math.floor(uv.getX(i)*cv.width)+cv.width*Math.floor(uv.getY(i)*cv.height))
   const roupa=z<.185&&y<.747&&pixels[pixel]>1.32*pixels[pixel+2]&&pixels[pixel+1]>.87*pixels[pixel+2]
   const t=sat((z-y+.63)/.42)*2
   if(roupa||z<.112||y<.605&&z<.17){
    for(let k=0;k<4;k++)if([br,an].includes(indices[k]))skinIndex.setComponent(i,k,espinha)
    continue
   }
   const manga=suave((z-.112-.12*max(0,.75-y))/.071)
   const pulso=t>1.45?sat(1-arm):0
   let k=0
   while(k<faixas.length-2&&t>faixas[k+1])k++
   const f=(t-faixas[k])/(faixas[k+1]-faixas[k])
   const w=manga*(1-pulso)*(1-tronco),clavicula=suave((y-.644)/.13)*(1-tronco)
   skinIndex.setXYZW(i,inicio+k,inicio+k+1,pulso?mao:om,espinha)
   skinWeight.setXYZW(i,(1-f)*w,f*w,pulso||(1-w)*clavicula,pulso?0:(1-w)*(1-clavicula))
  }
  // Vértices duplicados nas ilhas do atlas devem seguir a mesma dobra
  // da cava. Interpolar os pesos por distância na posição de repouso.
  const vizinhos=[]
  for(let i=0;i<position.count;i++){
   const p=V().fromBufferAttribute(position,i),z=p.z*sinal
   if(p.y<.57||p.y>.742||z<.06||z>.2)continue
   const pesos=[0,1,2,3].map(k=>[skinIndex.getComponent(i,k),skinWeight.getComponent(i,k)])
   vizinhos.push({p,i,pesos})
  }
  for(const {p,i} of vizinhos){
   const z=p.z*sinal
   const peso=suave((p.y-.59)/.037)*(1-suave((p.y-.683)/.035))*suave((z-.083)/.021)*(1-suave((z-.15)/.026))
   if(!peso)continue
   const prega=suave((z-.104)/.043)*(1-suave((z-.152)/.027))*suave((p.y-.612)/.046)*(1-suave((p.y-.68)/.039))
   position.setZ(i,p.z-sinal*.021*prega)
   const mapa=new Map()
   for(const q of vizinhos){
    const l=p.distanceToSquared(q.p)/.00109
    if(l>=1)continue
    const w=(1-l)**2
    for(const [osso,v] of q.pesos){
     const preso=p.y<.646+.31*p.x&&z<.153&&(osso===om||osso===br||osso>=inicio)
     const id=preso?espinha:osso
     mapa.set(id,(mapa.get(id)||0)+w*v)
    }
   }
   const total=[...mapa.values()].reduce((a,b)=>a+b)
   for(let k=0;k<4;k++){
    const id=skinIndex.getComponent(i,k)
    mapa.set(id,(mapa.get(id)||0)+total*(1-peso)/peso*skinWeight.getComponent(i,k))
   }
   const top=[...mapa].sort((a,b)=>b[1]-a[1]).slice(0,4)
   const soma=top.reduce((s,p)=>s+p[1],0)
   for(let k=0;k<4;k++){
    skinIndex.setComponent(i,k,top[k]?.[0]??0)
    skinWeight.setComponent(i,k,(top[k]?.[1]??0)/soma)
   }
  }
  const rot=i=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(
   new T.Matrix4().multiplyMatrices(sk.bones[i].matrixWorld,sk.boneInverses[i])))
  const mundo=i=>V().setFromMatrixPosition(sk.bones[i].matrixWorld)
  anima.push(()=>{
   const A=mundo(br),B=mundo(an),C=mundo(mao),escala=A.distanceTo(B)/a.distanceTo(b)
   const u=B.clone().sub(A).normalize(),v=C.clone().sub(B).normalize()
   const alinhar=(q,origem,destino)=>q.premultiply(new T.Quaternion().setFromUnitVectors(origem.clone().applyQuaternion(q),destino))
   const inicio=alinhar(rot(om),base,u),final=rot(an)
   const distal=alinhar(final.clone(),base,u)
   const escala3=V(escala,escala,escala)
   // O giro da mão nasce no cotovelo, com o rádio em volta da ulna. Sem
   // reparti-lo, toda a torção cai no pulso e a pele afina ali.
   const giroMao=rot(mao).multiply(alinhar(distal.clone(),fim,v).invert())
   let pronar=2*Math.atan2(giroMao.x*v.x+giroMao.y*v.y+giroMao.z*v.z,giroMao.w)
   const centro=-.45*sinal
   while(pronar-centro>Math.PI)pronar-=2*Math.PI
   while(pronar-centro<-Math.PI)pronar+=2*Math.PI
   for(const {osso,h,repouso} of juntas){
    const q=inicio.clone().slerp(distal,suave(h/1.8))
    const e=alinhar(q.clone(),fim,v)
    q.slerp(e,suave((h-.7)/.6))
    if(h>1)q.premultiply(new T.Quaternion().setFromAxisAngle(v,pronar*(h-1)))
    const p=h<=1?A.clone().lerp(B,h):B.clone().lerp(C,h-1)
    p.sub(repouso.clone().applyQuaternion(q).multiplyScalar(escala))
    osso.matrixWorld.compose(p,q,escala3)
   }
  })
 }
 sk.init()
 return ()=>{for(const atualizar of anima)atualizar()}
}

// Abaixo da barra cada perna dobra em torno do próprio joelho. A bainha
// segue a coxa inclusive nos vértices que o rig atribuía à canela oposta.
function bainha(mesh){
 const sk=mesh.skeleton,{position,skinIndex,skinWeight}=mesh.geometry.attributes
 const id=n=>sk.bones.findIndex(b=>b.name.endsWith(n))
 const suave=x=>T.MathUtils.smoothstep(x,0,1)
 for(const lado of ['Right','Left']){
  const ladoZ=lado==='Right'?1:-1,coxa=id(lado+'UpLeg'),perna=id(lado+'Leg'),quadril=id('Hips')
  for(let i=0;i<position.count;i++){
   const y=position.getY(i),z=position.getZ(i)*ladoZ
   if(z<0||y<.203||y>.507||z>.192)continue
   const borda=suave((y-.245)/.087)
   const bacia=suave((y-.388)/.139)*.53
   const centro=1-suave(z/.074)
   const topo=bacia+(1-bacia)*centro*suave((y-.295)/.065)*.41
   const cruza=(1-T.MathUtils.smoothstep(z,-.067,.067))*suave((y-.29)/.037)
   // Reincorporar a cintura aos poucos para não abrir uma fresta na
   // junção da túnica e do cinto quando o quadril dobra.
   const cintura=suave((y-.407)/.053)
   if(cintura>=1)continue
   const outra=id(lado==='Right'?'LeftUpLeg':'RightUpLeg')
   const novos=[coxa,perna,quadril,outra]
   const pesos=[borda*(1-topo)*(1-cruza),(1-borda)*(1-topo),topo,borda*(1-topo)*cruza]
   if(cintura>0){
    const mapa=new Map(novos.map((osso,k)=>[osso,pesos[k]*(1-cintura)]))
    for(let k=0;k<4;k++){
     const osso=skinIndex.getComponent(i,k)
     mapa.set(osso,(mapa.get(osso)||0)+skinWeight.getComponent(i,k)*cintura)
    }
    const maiores=[...mapa].sort((a,b)=>b[1]-a[1]).slice(0,4)
    const total=maiores.reduce((valor,p)=>valor+p[1],0)
    maiores.forEach(([osso,p],k)=>{novos[k]=osso;pesos[k]=p/total})
   }
   skinIndex.setXYZW(i,...novos)
   skinWeight.setXYZW(i,...pesos)
   // Reserva para o tecido sobre o joelho, sem deslocar o bordado.
   const raio=Math.hypot(position.getX(i),z-.079)
   const folga=.012*suave((raio-.064)/.028)*suave((y-.315)/.043)*(1-suave((y-.38)/.073))
   position.setX(i,position.getX(i)*(1+folga/max(.001,raio)))
   position.setZ(i,ladoZ*(z+(z-.079)*folga/max(.001,raio)*suave(z/.049)))
  }
 }
}

// Os dois atlas têm a pintura inteira em uma única textura. Trabalhar em sRGB
// permite separar ouro de pele e preservar os traços de tinta da pintura.
// Normais de retrato só para a luz do tronco e das mãos. A média
// acompanha as arestas da malha, sem misturar dedos ou atravessar o braço.
function normaisRetrato(geo){
 const {normal,position}=geo.attributes,idx=geo.index.array
 const a=normal.clone(),soma=new Float32Array(a.array.length)
 const v=V(),n=V()
 for(let passe=0;passe<6;passe++){
  soma.fill(0)
  for(let k=0;k<idx.length;k+=3)for(let j=0;j<3;j++){
   const i=idx[k+j],p=idx[k+(j+1)%3],q=idx[k+(j+2)%3]
   for(let c=0;c<3;c++)soma[3*i+c]+=a.array[3*p+c]+a.array[3*q+c]
  }
  for(let i=0;i<a.count;i++){
   const y=position.getY(i),z=Math.abs(position.getZ(i))
   if(z<.32&&(y<.47||y>.764))continue
   v.fromArray(soma,3*i).normalize()
   n.fromBufferAttribute(a,i).lerp(v,.72).normalize()
   a.setXYZ(i,n.x,n.y,n.z)
  }
 }
 geo.setAttribute('retrato',a)
}
function cel(tex,rei,linha,key,roupa){
 const mat=new T.MeshBasicMaterial({map:tex,side:linha?T.BackSide:T.FrontSide,fog:false})
 mat.customProgramCacheKey=()=>[rei,linha].join('-')
 mat.onBeforeCompile=s=>{
  const face=roupa.faces[+rei]
  s.uniforms.dor=face.dor
  if(!linha)s.uniforms.tracos=face.mapa
  s.vertexShader='uniform float dor;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   if(dor>0. && position.x>.0 && position.y>.77){
    float mandibula=smoothstep(.008,.045,position.x)*(1.-smoothstep(.022,.049,abs(position.z)));
    float queixo=1.-smoothstep(${rei?'.854,.87':'.894,.91'},position.y);
    transformed.y-=dor*.008*mandibula*queixo*smoothstep(.77,.84,position.y);
   }`)
  if(!linha)s.fragmentShader='uniform float dor;uniform sampler2D tracos;\n'+s.fragmentShader
  s.uniforms.volumes=roupa.volumes[+rei]
  s.uniforms.relevo=relevo
  s.uniforms.luz={value:key}
  s.uniforms.roupa=roupa;s.uniforms.torax=roupa.torax
  s.uniforms.coxa=roupa.coxa;s.uniforms.lateral=roupa.lateral
  const vars='uniform vec3 roupa,coxa,lateral; uniform mat4 torax; varying float bloqueio; varying vec3 localVista; varying vec3 blusa; varying vec3 N; varying float rosto; varying vec3 repouso;\n'
  if(!rei)s.vertexShader='attribute vec3 retrato;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',
   '#include <beginnormal_vertex>\n objectNormal=mix(objectNormal,retrato,.92*roupa.y);')
  s.vertexShader=vars+ambiente+'\n'+s.vertexShader.replace('#include <project_vertex>',`
   ${rei?`
   // A aba livre é a camada externa da túnica entre o cinto e o joelho.
   // Espaço de repouso separa a bainha dos braços mesmo com as mãos no colo.
   if(roupa.x>0. && abs(position.z)<.178 && position.y>.29 && position.y<.53){
    float queda=roupa.x*(1.-smoothstep(.317,.526,position.y))*smoothstep(.29,.322,position.y);
    float lado=smoothstep(.012,.123,abs(position.z));
    float frente=smoothstep(.009,.080,position.x);
    vec3 mundo=(modelMatrix*vec4(transformed,1.)).xyz;
    vec3 delta=.019*coxa*lado+.039*lateral*sin(16.*position.z)*max(lado,frente);
    delta.y-=(.022+.028*lado)*frente+.016*lado;
    delta.y+=.009*sin(43.*position.z+19.*position.y)*frente;
    delta*=queda;
    delta.y=max(delta.y,.023-mundo.y);
    transformed+=(delta*mat3(modelMatrix))/dot(modelMatrix[0].xyz,modelMatrix[0].xyz);
   }` : ''}
   #include <project_vertex>
    ${linha?'':'bloqueio=oclusao((modelMatrix*vec4(transformed,1.)).xyz,inverseTransformDirection(normalize(transformedNormal),viewMatrix));'}
   localVista=mvPosition.xyz;N=normalize(transformedNormal);repouso=position;
   ${rei||linha?'':'blusa=(torax*modelMatrix*vec4(transformed,1.)).xyz;'}
   rosto=smoothstep(${rei?'.745':'.775'},${rei?'.82':'.84'},position.y)*(1.-smoothstep(.085,.16,abs(position.z)));
   ${linha?`
   // O Three inverte a normal na face interna. Deslocamento em pixels de 1080p.
   vec2 n=-N.xy; n/=max(.35,length(n));
   gl_Position.xy+=n*vec2(2./1920.,2./1080.)*mix(2.65,1.53,rosto)*gl_Position.w;
   float interior=smoothstep(.066,.12,abs(position.z))*smoothstep(.49,.57,position.y);
   gl_Position.z+=(.000025+${rei?'0.':'.00053*roupa.y*interior'})*gl_Position.w;`:''}
  `)
  s.fragmentShader=vars+trama+verniz+'uniform vec3 luz;\n'+s.fragmentShader.replace('#include <colorspace_fragment>','').replace('#include <opaque_fragment>',`
   vec3 c=outgoingLight;
   ${linha?'':`
   if(dor>0.){
    vec2 uv=vec2(256.-5000.*repouso.z,5000.*(.97-repouso.y)-${rei?'194.':'0.'})/512.;
    // A mandíbula sobe antes de os olhos reabrirem. Comprimir os lábios
    // na linha da boca evita sobrepor duas expressões no levantar.
    float boca=smoothstep(.40,.53,uv.y);
    float centro=${rei?'.654':'.649'};
    uv.y=mix(uv.y,max(.51,centro+(uv.y-centro)/(.17+.83*dor)),boca);
    // A leitura fica fora de recortes por fragmento para que as
    // derivadas da projeção sejam contínuas até o limite do rosto.
    vec4 risco=texture2D(tracos,uv)*smoothstep(.011,.021,repouso.x);
    risco*=mix(smoothstep(.21,.51,dor),smoothstep(.0,.31,dor),boca);
    // As pontas do bigode e das sobrancelhas de Melchior ficam
    // à frente da boca e dos olhos quando a cabeça gira.
    ${rei?'risco*=1.-smoothstep(.060,.063,repouso.x-.003*(1.-smoothstep(.003,.009,abs(repouso.z))));':''}
    c=c*(1.-risco.a)+risco.rgb;
   }`}
   ${rei||linha?'':`
   float cava=blusa.y-.679-.06*blusa.x-.018*smoothstep(.024,.063,blusa.x);
   float faixa=smoothstep(.075,.092,abs(repouso.z))*(1.-smoothstep(.165,.176,abs(repouso.z)))
     *smoothstep(.575,.603,repouso.y)*(1.-smoothstep(.002,.008,cava))
     *(1.-smoothstep(.064,.073,repouso.x));
   vec3 costura=mix(vec3(.925,.651,.077),vec3(1.,.817,.136),smoothstep(-.021,-.016,cava));
   costura=mix(costura,vec3(.31,.142,.081),1.-smoothstep(.0004,.0011,abs(cava)));
   costura=mix(costura,vec3(.102,.313,.29),smoothstep(.0003,.001,cava));
   c=mix(c,costura,faixa);`}

   ${linha?`c=c*vec3(.16,.085,.14)+vec3(.044,.022,.083);`:`
   vec3 n=fibraNormal(normalize(N),localVista,vMapUv*5.,.052*(1.-rosto)*${rei?'1.':'(1.-.97*roupa.y)'}+${rei?'.085*rosto*step(c.b+.16,c.g)':'0.'}), nw=inverseTransformDirection(n,viewMatrix);
   float pele=step(c.b+.045,c.g)*step(c.g+.13,c.r);
   float amarelo=pele*smoothstep(.57,.74,c.g/max(.03,c.r))*smoothstep(.14,.34,c.g-c.b);
   float ouro=${rei?'amarelo':'0.'};
   float branco=smoothstep(.48,.79,min(c.g,c.b))*(1.-amarelo);
   float azul=smoothstep(.0,.15,c.b-c.r);
   float roxo=smoothstep(.04,.21,c.b-c.g)*(1.-azul);
   vec3 sombra=mix(vec3(.46,.60,.75),vec3(.72,.43,.56),pele);
   sombra=mix(sombra,vec3(.88,.53,.25),amarelo);
   sombra=mix(sombra,vec3(.50,.39,.72),roxo);
   sombra=mix(sombra,vec3(.43,.46,.79),azul);
   sombra=mix(sombra,vec3(.71,.64,.80),branco);
   float l=dot(nw,luz);
   // Desenho do rosto vem do atlas. Atenuar a contribuição de microdobras.
   l=mix(l,.48+.4*nw.y+.12*n.z,rosto*(1.-ouro));
   ${rei?'':`
   // Na vitória, uma sombra larga acompanha a costura da jardineira.
   // A luz na palma não deve seguir cada dobra entre as falanges.
   // A face interna da coxa já tem a dobra pintada no atlas. Evitar
   // que a pequena concavidade recorte uma segunda sombra isolada.
   float dobra=1.-smoothstep(.022,.035,length(repouso-vec3(.011,.313,-.026)));
   l=max(l,mix(-1.,.32,dobra));
   float lateralPeito=smoothstep(.066,.094,abs(repouso.z))*(1.-smoothstep(.147,.19,abs(repouso.z)))
      *smoothstep(.48,.56,repouso.y)*(1.-smoothstep(.69,.74,repouso.y));
   float pano=roupa.y*lateralPeito*smoothstep(.2,.45,c.g-c.b)*smoothstep(.18,.45,c.r-c.b);
   float palma=roupa.y*smoothstep(.32,.391,abs(repouso.z));
   l=mix(l,.45-4.5*(abs(repouso.z)-.084)+1.85*(repouso.y-.61),pano);
   l=mix(l,.1+.52*nw.y+.18*n.z,palma*.66);`}
   float aceso=smoothstep(.19,.19+max(.018,min(.085,fwidth(l))),l);
   float fundo=1.-smoothstep(-.43,-.38,l);
   vec3 tinta=mix(sombra,vec3(1.12,1.064,1.015),aceso);
   tinta*=mix(vec3(1.),vec3(.60,.52,.79),fundo);
   vec3 sol=normalize(vec3(-.56,.82,-1.));
   float recorte=smoothstep(.28,.35,dot(nw,sol))*(1.-smoothstep(.31,.45,n.z));
   ${rei?'':'recorte*=1.-.94*smoothstep(.082,.129,abs(repouso.z))*(1.-smoothstep(.174,.23,abs(repouso.z)))*smoothstep(.55,.62,repouso.y)*(1.-smoothstep(.743,.797,repouso.y));'}
   float reflexo=dot(nw,normalize(vec3(-.33,.86,.53)));
   float brilho=ouro*(smoothstep(.88,.91,reflexo)+.52*(1.-smoothstep(.04,.07,abs(reflexo-.41))));
   c=max(vec3(0.),(c-.24)*1.055+.24)*tinta;
   c+=vec3(.022,.012,.036)+vec3(.47,.39,.23)*brilho;
   ${rei?'c=mix(c,vec3(1.,.77,.43)+.26*c,recorte*.86);':`
   float fio=recorte*(1.-smoothstep(.08,.24,abs(n.z)));
   c+=min(vec3(.215,.163,.09),c*vec3(1.18,.62,.3))*fio;`}
   ${rei?`
   // Faixa interna do saiote no espaço da pose de repouso. Exclui os
   // bordados saturados, a faixa do cinto e a pele mesmo com a coxa erguida.
   vec3 base=outgoingLight;
   if(roupa.x>.18&&repouso.y>.29&&repouso.y<.51&&abs(repouso.z)<.15&&base.b>base.g&&recorte>0.)c=mix(c,base*vec3(.68,.49,.87),roupa.x);
   if(repouso.y>.316 && repouso.y<.486 && abs(repouso.z)<.097){
    if(repouso.y>.344 && repouso.y<.444 && abs(repouso.z)<.06 && repouso.x<.066 && abs(base.r-base.b)<.158 && abs(base.g-base.b)<.172){
     c=mix(vec3(.215,.125,.315),vec3(.425,.307,.516),step(.41,l));
    }else if(base.b>base.g+.064 && base.r>base.g+.046 && base.g<.24 && repouso.x>.058 && (recorte>.0||nw.y<-.12)){
     c=mix(vec3(.148,.051,.227),vec3(.335,.084,.381),step(.13,l));
     float gala=abs(abs(repouso.z)-.064);
     if(gala<.0024)c=mix(vec3(.68,.367,.137),vec3(1.,.752,.32),step(.08,l));
    }
   }`:''}
   `}
   ${rei?'c*=mix(vec3(1.),vec3(.58,.56,.74),roupa.y);':linha?'':'c+=roupa.y*min(vec3(.148,.103,.045),c*vec3(.75,.38,.18))*smoothstep(.10,.31,dot(n,vec3(-.7,.74,.06)))*(1.-smoothstep(.08,.22,abs(n.z)));'}
   ${linha?'':`
   vec3 tintaBase=outgoingLight;
   float dourado=smoothstep(.21,.36,tintaBase.r-tintaBase.b)*smoothstep(.11,.23,tintaBase.g-tintaBase.b);
   float fivela=smoothstep(.674,.7,repouso.y)*(1.-smoothstep(.733,.754,repouso.y))*step(.045,abs(repouso.z));
   float esmalte=${rei?'max(dourado*(1.-smoothstep(.747,.778,repouso.y)+smoothstep(.908,.936,repouso.y)),.61*(1.-smoothstep(.175,.26,repouso.y)))':'fivela*dourado*(1.-rosto)*(1.-roupa.y)'};
   c=cobrir(c,n,normalize(-localVista),.71*esmalte);`}
   ${linha?'':`
   // A arte já inclui sombras de tecido. Reforçar os encontros,
   // preservando as áreas de luz e os brancos dos personagens.
   float pigmento=max(branco,${rei?'0.':'amarelo'});
   float proteger=max(rosto,pigmento*aceso);
   ${rei?'':`
   proteger=max(proteger,max(pano,palma*.74));
   vec3 prega=mix(vec3(.86,.431,.043),vec3(1.,.797,.051),aceso);
   c=mix(c,prega,pano*.91);`}
   ${rei?'':'c.g+=.028*smoothstep(.59,.74,c.g)*smoothstep(.31,.55,c.g-c.b)*smoothstep(.84,.98,c.r);'}
   c*=mix(vec3(1.),vec3(.63,.55,.73),bloqueio*(1.-.975*proteger));`}
   outgoingLight=c;
   #include <opaque_fragment>
   gl_FragColor.a=0.;`)
 }
 return mat
}

// A câmera zenital desenha a silhueta já cisalhada na direção oposta ao sol.
// A máscara reúne corpos, tecido, armas e objetos de praia numa só sombra.
function sombras(renderer,scene){
 const fixas=new T.WebGLRenderTarget(1152,576,{depthBuffer:false})
 const rt=new T.WebGLRenderTarget(1152,576,{depthBuffer:false})
 let pronto=false
 const luz=new T.OrthographicCamera(-12,12,6,-6,.01,24)
 luz.position.set(0,12,-1.5);luz.up.set(0,0,-1);luz.lookAt(0,0,-1.5);luz.layers.set(1)
 const olho={value:V()}
 const sombra=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,depthTest:false})
 sombra.onBeforeCompile=s=>{
  s.uniforms.olho=olho
  s.vertexShader='uniform vec3 olho;varying float altura;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vec4 pt=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     pt=instanceMatrix*pt;
    #endif
    pt=modelMatrix*pt;
    altura=pt.y;
    // As solas projetam a oclusão junto à borda visível. Aos poucos
    // a sombra passa à direção do sol à medida que o calcanhar se eleva.
    float curto=1.-smoothstep(.12,.22,pt.y);
    vec2 apoio=(pt.xz-olho.xz)*clamp((pt.y+.009)/max(.5,olho.y-pt.y),0.,.16);
    pt.xz+=mix(max(0.,pt.y-.04)*vec2(.5,1.22),apoio,curto);
    gl_Position=projectionMatrix*viewMatrix*pt;`)
  s.fragmentShader='varying float altura;\n'+s.fragmentShader.replace('#include <opaque_fragment>','gl_FragColor=vec4(1.,1.-smoothstep(.075,.195,altura),altura*.125,1.);')
 }
 // R contém a projeção solar. G preserva só a parte mais próxima da areia.
 sombra.blending=T.CustomBlending;sombra.blendEquation=T.MaxEquation
 sombra.blendSrc=T.OneFactor;sombra.blendDst=T.OneFactor
 const preto=new T.Color(0)
 return {map:rt.texture,fixas:fixas.texture,desenhar(cam){
   olho.value.copy(cam.position)
  const fundo=scene.background
  scene.background=preto;scene.overrideMaterial=sombra
  if(!pronto){
   luz.layers.set(3);renderer.setRenderTarget(fixas);renderer.render(scene,luz)
   luz.layers.set(1);pronto=true
  }
  renderer.setRenderTarget(rt)
  renderer.render(scene,luz)
  renderer.setRenderTarget(null);scene.overrideMaterial=null;scene.background=fundo
 }}
}
window.iniciarArena=async function(file){
 // O canvas só recebe o quadrilátero final. A profundidade fica
 // nos alvos intermediários que desenham o palco e os personagens.
 const renderer=new T.WebGLRenderer({alpha:true,depth:false,antialias:false,powerPreference:'high-performance'})
 renderer.setSize(1920,1080,false)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 let [p,m,h,sky,motions]=await Promise.all([...[ 'pescador','melchior','morro' ].map(n=>loader.loadAsync(file(n+'.glb')).then(g=>g.scene)),new T.TextureLoader().loadAsync(file('ceu.jpg')),fetch(file('movimentos.json')).then(r=>r.json())])
 sky.colorSpace=T.NoColorSpace
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,16/9,.1,195)
 scene.background=new T.Color(0xffc690);scene.fog=new T.Fog(0xf0c2bf,7,39)
 const hemi=new T.HemisphereLight(0xf5deff,0xe5a396,1.48),sun=new T.DirectionalLight(0xffe3ac,2.1)
 sun.position.set(-.41,.82,-1);scene.add(hemi,sun)
 const roupa={faces:[expressao(false),expressao(true)],value:V(),volumes:[oclusao(),oclusao()],torax:{value:new T.Matrix4()},coxa:{value:V()},lateral:{value:V()}}
 const keys=[V(.4,.7,.5),V(-.4,.7,.5)]
 const ajustes=[]
 for(let model of [p,m]){
  const meshes=[]
  model.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
  for(let o of meshes){
   o.frustumCulled=false;o.layers.enable(1)
   const tex=o.material.map,rei=model===m,key=keys[+rei]
   tex.colorSpace=T.NoColorSpace;tex.anisotropy=2
   if(!rei)ajustes.push(mangas(o,roupa.torax))
   else bainha(o)
   ajustes.push(repartir(o,rei))
   // O primeiro SkinnedMesh segue intacto para contatos por índice.
   // A geometria densa é compartilhada pelo preenchimento e pelo traço.
   const densa=detalhar(o.geometry)
   if(!rei)normaisRetrato(densa)
   // O reflexo reutiliza os triângulos de contato e o atlas original.
   o.material=new T.MeshBasicMaterial({map:tex,fog:false})
   o.layers.set(4);o.layers.enable(1)
   for(const linha of [false,true]){
    const desenho=new T.SkinnedMesh(densa,cel(tex,rei,linha,key,roupa))
    desenho.frustumCulled=false;desenho.bind(o.skeleton,o.bindMatrix)
    if(!linha)desenho.layers.enable(5)
    o.add(desenho)
   }
  }
 }
 const apoio={giro:0,tick:-1}
 const a=bind(p,'j',motions),b=bind(m,'d',motions,(p,tick)=>{
  if(p.estado!=='nocaute'||p.t<5)apoiarCetro(b,tick,apoio)
 })
 scene.add(a.actor,b.actor)
 const shadow=sombras(renderer,scene)
 shadow.espelho=espelho(renderer,scene)
 const areia=praia(scene,sky,h,shadow,a,b),props=equip(scene,a,b)
 scene.traverse(o=>{
  if(o.isMesh&&!o.isSkinnedMesh&&(o.layers.isEnabled(3)||o.name==='Capa'||o.name==='Cetro'))o.layers.enable(4)
 })
 receberSol(scene,shadow)
 // Plano distante com foco suave. O passe nítido mantém lutadores, areia
 // suspensa e contornos na resolução integral, com MSAA no alvo HDR.
 const paisagem=new T.WebGLRenderTarget(1280,720,{type:T.HalfFloatType,samples:0,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const exibir=filme(renderer,scene)
 const ar=nevoa(renderer,paisagem,shadow)
 // A veladura é consumida por uma única renderização do cenário.
 // As malhas da luta são compostas depois deste plano, no mesmo alvo.
 const veu={value:new T.Vector4(0,0,0,0)}
 window.escurecerPalco=(forca,cor)=>{
  const rgb=parseInt(cor.slice(1),16)
  veu.value.set((rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255,min(1,max(0,forca)))
 }
 // A vitória filtra o cenário em dois eixos antes de compor os atores.
 // Gaussiana de 25 pontos (σ = 3,8 texels) no nível original. Cada par
 // de vizinhos usa uma leitura bilinear no centro de massa dos seus pesos.
 const gaussiana=`
  vec3 desfocar(sampler2D mapa,vec2 uv,vec2 passo){
   const float raio[6]=float[6](1.474054,3.439699,5.405913,7.372995,9.341213,11.310796);
   const float peso[6]=float[6](.19300515,.13733649,.07443046,.03071991,.00965458,.00231002);
   vec3 c=.10508679*textureLod(mapa,uv,0.).rgb;
   for(int i=0;i<6;i++){
    vec2 d=raio[i]*passo;
    c+=peso[i]*(textureLod(mapa,uv-d,0.).rgb+textureLod(mapa,uv+d,0.).rgb);
   }
   return c;
  }`
 const plano=`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
 const horizontal=new T.WebGLRenderTarget(1280,720,{type:T.HalfFloatType,depthBuffer:false})
 const vertical=horizontal.clone()
 const passo=new T.Vector2()
 const entrada={value:paisagem.texture}
 const filtro=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms:{fundo:entrada,passo:{value:passo}},
  vertexShader:plano,
  fragmentShader:`varying vec2 st;uniform sampler2D fundo;uniform vec2 passo;
   ${gaussiana}
   void main(){gl_FragColor=vec4(desfocar(fundo,st,passo),1.);}`
 }))
 filtro.frustumCulled=false
 const tela=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms:{fundo:{value:paisagem.texture},bruma:ar.map,roupa,veu,difusa:{value:vertical.texture}},
  vertexShader:plano,
  fragmentShader:`varying vec2 st;uniform sampler2D fundo,bruma,difusa;uniform vec3 roupa;uniform vec4 veu;
   void main(){
    // Em 1080p, estimar a tangente pelos quatro quadrantes da paisagem.
    // Somente as bordas de contraste alto pedem o filtro mais longo.
    vec2 px=1./vec2(textureSize(fundo,0));
    vec2 d=px*.43;
    vec3 a=textureLod(fundo,st-d,0.).rgb,b=textureLod(fundo,st+d,0.).rgb;
    vec3 e=textureLod(fundo,st+vec2(-d.x,d.y),0.).rgb,f=textureLod(fundo,st+vec2(d.x,-d.y),0.).rgb;
    vec3 luma=vec3(.27,.59,.14);
    vec2 grad=vec2(dot(b+f-a-e,luma),dot(b+e-a-f,luma));
    float forca=dot(grad,grad);
    vec3 c=(a+b+e+f)*.25;
    if(forca>.004){
     vec2 eixo=vec2(-grad.y,grad.x)*inversesqrt(forca)*px*1.14;
     vec3 fio=.5*(textureLod(fundo,st+eixo,0.).rgb+textureLod(fundo,st-eixo,0.).rgb);
     c=mix(c,fio,.52*smoothstep(.004,.04,forca));
    }
    if(roupa.y>0.)c=mix(c,texture2D(difusa,st).rgb,roupa.y);
    vec4 vapor=texture2D(bruma,st);
    c=c*(1.-vapor.a)+vapor.rgb;
    // Somente o disco solar e os reflexos da água têm alfa acima
    // de 1 no alvo HDR. Os mips integram a energia ao redor de cada fonte.
    float perto=max(0.,textureLod(fundo,st,3.).a-1.);
    float medio=max(0.,textureLod(fundo,st,5.).a-1.);
    float longe=max(0.,textureLod(fundo,st,6.).a-1.);
    c+=vec3(1.,.65,.27)*(.055*perto+.083*medio+.15*longe);
    float bordas=dot(st-.5,st-.5);
    c=(c-.43)*1.035+.43;
    c*=(1.-.27*bordas)*vec3(1.,.993,1.019);
    gl_FragColor=vec4(mix(c,veu.rgb,veu.a),1.);
   }`}))
 tela.frustumCulled=false;tela.renderOrder=-100;scene.add(tela)
 const chao=new T.Mesh(new T.PlaneGeometry(32,26),new T.MeshBasicMaterial({colorWrite:false}))
 chao.rotation.x=-Math.PI/2;chao.position.y=-.019;chao.renderOrder=-90;scene.add(chao)
 // A pose é única nos quatro passes. Só a cúpula se desloca
 // entre a câmera espelhada e a de jogo.
 scene.matrixWorldAutoUpdate=false
 function desenhar(){
  scene.updateMatrixWorld()
  shadow.desenhar(cam)
  shadow.espelho.desenhar(cam)
  cam.layers.set(2);renderer.setRenderTarget(paisagem);renderer.render(scene,cam)
  cam.layers.set(0)
  if(roupa.value.y>0){
   // Os dois eixos precisam da mesma malha de texels. A ampliação
   // para a resolução de saída vem só depois da segunda convolução.
   horizontal.setSize(paisagem.width,paisagem.height)
   vertical.setSize(paisagem.width,paisagem.height)
   entrada.value=paisagem.texture;passo.set(roupa.value.y/paisagem.width,0)
   renderer.setRenderTarget(horizontal);renderer.render(filtro,cam)
   entrada.value=horizontal.texture;passo.set(0,roupa.value.y/paisagem.height)
   renderer.setRenderTarget(vertical);renderer.render(filtro,cam)
  }
  ar.desenhar(cam);exibir(scene,cam)
  veu.value.w=0
 }
 function project(pt){
  let u=pt.clone().project(cam)
  return [(1+u.x)*640,(1-u.y)*360]
 }
 const osso=(id,nome)=>{
  const bone=(id==='j'?a:id==='d'?b:null)?.all[nome]
  return bone?project(bone.getWorldPosition(V())):null
 }
 let inicio=0,atrasos=0,amostras=0,nivel=0
 function adaptar(){
  if(window.captura){
   if(nivel){nivel=0;renderer.setSize(1920,1080,false);paisagem.setSize(1280,720)}
   amostras=atrasos=inicio=0
   return
  }
  const agora=performance.now(),dt=agora-inicio;inicio=agora
  if(dt>100||dt<4)return
  if(dt>19.5)atrasos++
  if(++amostras<90)return
  const alvo=min(3,max(0,nivel+(atrasos>16?1:atrasos<3?-1:0)))
  if(alvo!==nivel){
   nivel=alvo
   const w=[1920,1600,1280,960][nivel]
   renderer.setSize(w,w*9/16,false)
   paisagem.setSize(w*2/3,w*3/8)
  }
  atrasos=amostras=0
 }
 let path=[],last='',before=-1
 function render(game,poseOnly=false){
  let {j,d,tick}=game
  a.anim(j,tick);b.anim(d,tick)
  const pos=bone=>bone.getWorldPosition(V())
  for(let f of game.fx||[]){
   if(!f.acao||f.n!==tick)continue
   if(f.acao==='gancho')f.ponto=pos(b.all.RightHand).lerp(pos(a.all.LeftHand),.4).toArray()
   if(f.acao==='salto'||f.acao==='aereo')f.ponto=pos(a.all.RightFoot).lerp(pos(a.all.RightToeBase),.82).toArray()
  }
  if(poseOnly)return
  for(const atualizar of ajustes)atualizar()
  adaptar()
  filmar(game,cam,a,b)
  const fim=j.estado==='vitoria'?min(1,j.t/15):0
  const gear=props(game,cam,fim)
  roupa.volumes[0].atualizar(a.all);roupa.volumes[1].atualizar(b.all)
  roupa.faces[0].dor.value=atingido(j)
  roupa.faces[1].dor.value=atingido(d)
  roupa.value.set(gear.pose.deitado,fim,0)
  roupa.coxa.value.copy(gear.pose.coxa);roupa.lateral.value.copy(gear.pose.lateral)
  keys[0].set(.47*j.dir,.74,.55).normalize()
  keys[1].set(.53*d.dir,.71,.48).normalize()
  areia(game,cam)
  const action=['salto','aereo','ganchoAlto','direto'].includes(j.estado)?j.estado:''
  if(last!==action||tick<before)path=[]
  if(action&&tick!==before&&!game.pausa){
   const bone=a.all[['salto','aereo'].includes(action)?'RightToeBase':'RightHand']
   path.push(bone.getWorldPosition(V()))
   if(path.length>7)path.shift()
  }
  before=tick;last=action
  desenhar()
  const anchor=f=>f.ponto?project(V(...f.ponto)):f.acao==='gancho'?project(pos(b.all.RightHand).lerp(pos(a.all.LeftHand),.4)):project(pos(a.all.RightFoot).lerp(pos(a.all.RightToeBase),.82))
  // A órbita das estrelas encolhe com a boca durante o recolhimento.
  const orbita=1-gear.erguida*(.38+.31*gear.franzir)
  return {osso,anchor,rastro:path.map(project),image:renderer.domElement,project:(x,y,z=0)=>project(V((x-900)/170,(609-y)/170,z)),hand:project(gear.top),net:project(gear.centro),noRede:project(gear.noRede),star:(phase)=>project(gear.centro.clone().add(V(.228*cos(phase),.255*sin(phase),.185*cos(phase*3)).multiplyScalar(orbita)))}
 }
 render.atores={j:a,d:b};render.camera=cam
 const lente=new T.OrthographicCamera(-.36,.36,.36,-.36,.015,6)
 render.lupa=(ponto,dir,so)=>{
  const some=so==='j'?b.actor:a.actor;some.visible=false;tela.visible=false
  lente.position.copy(ponto).addScaledVector(V(...dir).normalize(),1.2);lente.lookAt(ponto);lente.updateMatrixWorld()
  scene.updateMatrixWorld();exibir(scene,lente);some.visible=true;tela.visible=true
  return renderer.domElement
 }
 render.fundo=renderer.domElement;render.fundo.className="fundo"
 cam.position.set(0,1.7,6.44);cam.lookAt(0,1.31,0)
 await Promise.all([renderer.compileAsync(scene,cam),renderer.compileAsync(filtro,cam)])
 // A primeira passagem também exercita os materiais substituídos da sombra,
 // o alvo da paisagem e as instâncias de areia antes de liberar a luta.
 desenhar()
 const gl=renderer.getContext()
 gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 return render
}
