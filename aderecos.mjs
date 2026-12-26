import {ruidoGLSL,relevo,trama,verniz} from './textura.mjs'
import {armar,protegerRede,vestirRede,volumesRede} from './rede.mjs'
import {pegada,segurar} from './maos.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=(...a)=>new T.Vector3(...a),{sin,cos,PI,max,min,abs}=Math
const sat=x=>max(0,min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x)),world=b=>b.getWorldPosition(V())
// Em voo e no chão o peso atua para baixo, mesmo se o esqueleto já girou.
function queda(d){
 const r=world(d.all.RightArm),l=world(d.all.LeftArm),quadril=world(d.all.Hips)
 const centro=r.clone().lerp(l,.5)
 const eixo=centro.clone().sub(quadril).normalize()
 const deitado=ease((.77-Math.abs(eixo.y))/.57)
 const areia=deitado*ease(1.48-centro.y/max(.001,quadril.distanceTo(centro)))
 const coxa=world(d.all.RightLeg).lerp(world(d.all.LeftLeg),.5).sub(quadril).normalize()
 const lateral=world(d.all.RightUpLeg).sub(world(d.all.LeftUpLeg)).normalize()
 return {deitado,areia,centro,r,l,quadril,coxa,lateral}
}
// Ao tocar a areia, o antebraço prona em torno do próprio eixo. A mão e
// as falanges giram juntas com o cabo. Repomos a entrada antes da próxima
// amostra para não acumular a correção sobre a captura.
function giroDeApoio(d,areia,eixo,pulso){
 const a=d.all
 const emp=segurar(a)
 const apoio=areia*ease((.58-pulso.y)/.31)*ease((1-abs(eixo.y))/.4)
 if(!apoio)return 0
 const alto=V(0,1,0),frente=eixo.clone().cross(alto).normalize()
 const atual=emp.axis.clone().projectOnPlane(eixo).normalize()
 // Um punho que já rola para o lado oposto conserva a pronação do
 // clipe. A influência se anula antes de chegar à oposição de 180°.
 const peso=apoio*ease((1+atual.dot(frente))/.52)
 const giro=Math.atan2(eixo.dot(atual.clone().cross(frente)),atual.dot(frente))
 const erro=(.155-emp.center.y)/.572-eixo.y*emp.axis.dot(eixo)
 const correcao=Math.asin(max(-.65,min(.65,erro)))
 return (giro-correcao)*peso
}
export function apoiarCetro(d,tick,memoria){
 const {areia}=queda(d)
 const dt=tick-memoria.tick
 const novo=memoria.tick<0||dt<0||dt>6
 memoria.tick=tick
 if(novo)memoria.giro=0
 if(!areia&&!memoria.giro)return
 const braco=d.all.RightForeArm,pulso=world(d.all.RightHand)
 const eixo=pulso.clone().sub(world(braco)).normalize()
 const alvo=giroDeApoio(d,areia,eixo,pulso)
 // Amortece somente a correção de contato. O giro original da captura
 // continua integral, inclusive no primeiro quadro do levantar.
 const passo=.38*dt
 memoria.giro=novo?alvo:max(memoria.giro-passo,min(memoria.giro+passo,alvo))
 if(!memoria.giro)return
 const entrada=braco.quaternion.clone(),q=new T.Quaternion()
 const local=eixo.applyQuaternion(braco.parent.getWorldQuaternion(q).invert())
 braco.quaternion.premultiply(q.setFromAxisAngle(local,memoria.giro))
 braco.updateMatrixWorld(true)
 return ()=>{braco.quaternion.copy(entrada);braco.updateMatrixWorld(true)}
}
function montarCetro(scene,d){
 const partes=[]
 function peca(g,y,c,z=0){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv');g.translate(0,y,z)
  const rgb=new T.Color(c).convertLinearToSRGB(),v=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<v.length;i+=3)rgb.toArray(v,i)
  g.setAttribute('color',new T.BufferAttribute(v,3));partes.push(g)
 }
 const ouro=0xffbe35,claro=0xffe783,escuro=0x6b321e,azul=0x2744bc,noite=0x271636
 const anel=(y,r,h,c,r2=r)=>peca(new T.CylinderGeometry(r2,r,h,12),y,c)
 anel(.165,.025,.66,ouro,.022)
 anel(.005,.029,.222,noite)
 for(let i=-4;i<=4;i++){
  const g=new T.TorusGeometry(.029,.0036,4,14);g.rotateX(PI/2+.23);peca(g,i*.023,0xba7847)
 }
 for(let y of [-.157,-.105,.113,.158,.376,.413]){
  anel(y,.036,.035,escuro);anel(y,.037,.026,ouro,.034);anel(y+.006,.038,.006,claro)
 }
 anel(-.18,.018,.039,ouro,.039)
 peca(new T.OctahedronGeometry(.035),-.207,azul)
 anel(.342,.023,.061,ouro,.045);anel(.397,.026,.019,azul)
 // Frente e verso da estrela são pirâmides facetadas. A gema tem uma caixa escura e aro.
 const estrela=[]
 for(let side of [-1,1])for(let i=0;i<16;i++){
  const pt=j=>{let r=j%2?.076:j%4?.133:.191;return [r*cos(j*PI/8),r*sin(j*PI/8),.012*side]}
  const a=pt(i),b=pt(i+1)
  estrela.push(0,0,.085*side,...(side>0?a:b),...(side>0?b:a))
  if(side>0)estrela.push(...a,a[0],a[1],-.012,...b,...b,a[0],a[1],-.012,b[0],b[1],-.012)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(estrela,3));g.computeVertexNormals()
 peca(g,.572,ouro)
 for(let s of [-1,1]){
  peca(new T.TorusGeometry(.108,.008,5,36),.572,ouro,s*.009)
  peca(new T.TorusGeometry(.052,.012,5,16),.572,noite,s*.057)
  peca(new T.TorusGeometry(.047,.006,5,16),.572,claro,s*.065)
  peca(new T.IcosahedronGeometry(.047,0),.572,azul,s*.066)
 }
 const geom=mergeGeometries(partes)
 const mat=new T.ShaderMaterial({uniforms:{relevo},vertexColors:true,vertexShader:`
 varying vec3 n,c,pos; void main(){pos=position;n=normalMatrix*normal;c=color;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`${trama}${verniz}
 varying vec3 n,c,pos;
 void main(){
 vec3 N=fibraNormal(normalize(n),mat3(viewMatrix)*pos,pos.xy*vec2(3.,1.)+pos.z,.086);
 float d=dot(N,normalize(vec3(-.63,.73,.37)));
 float h=dot(N,normalize(vec3(-.3,.66,.74)));
 vec3 a=c*mix(vec3(.59,.38,.5),vec3(1.09,1.02,.88),step(-.09,d));
 if(d<-.6)a*=.64;
 if(c.r>.4)a+=vec3(.58,.6,.45)*(step(.81,h)+.54*step(abs(h-.1),.075));
 if(c.b>c.r)a+=vec3(.28,.61,.77)*step(.21,d);
 a=cobrir(a,N,vec3(0.,0.,1.),c.b>c.r?.21:.76);
 if(pos.y>.43&&c.r>.9)a=min(a,vec3(1.12,.87,.39));
 if(c.b>c.r&&pos.y>.511&&pos.y<.633)a+=vec3(.014,.025,.101);
 if(N.z<.21)a*=.46;
 gl_FragColor=vec4(a,1.);}`})
 const cetro=new T.Mesh(geom,mat)
 cetro.name='Cetro';cetro.layers.enable(1);scene.add(cetro)
 const linha=new T.Mesh(geom,new T.MeshBasicMaterial({color:0x27152c,side:T.BackSide}))
 linha.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*.005;')}
 cetro.add(linha)
 // Resposta de dois raios da lente a uma fonte quase pontual.
 // O plano da gema testa profundidade para não acender através da mão.
 const halo=new T.Mesh(new T.PlaneGeometry(.48,.48),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{carga:{value:0}},
  vertexShader:`varying vec2 ponto;
   void main(){
    ponto=uv-.5;
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    // Levar o centro óptico à gema da face visível, inclusive de viés.
    vec3 eixo=modelViewMatrix[2].xyz;
    p.xy+=position.xy+eixo.xy*(eixo.z<0.?-.066:.066);
    p.z+=.12;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying vec2 ponto;uniform float carga;
   void main(){
    float d=dot(ponto,ponto);
    float repouso=.16*exp(-d*87.)*smoothstep(.002,.012,d)+.044*exp(-d*32.);
    // A coroa de ouro começa a cerca de 0,05 m do centro.
    float energia=repouso+carga*(.82*exp(-d*170.)+.033*exp(-d*34.));
    gl_FragColor=vec4(.27,.78,1.,energia);
   }`
 }))
 halo.position.y=.572;cetro.add(halo)
 const tmp=V(),rot=new T.Quaternion()
 let solto=null
 return (emp,p,pose)=>{
  halo.material.uniforms.carga.value=['astro','cometa','chuva'].includes(p.estado)?1.78:0
  cetro.position.copy(emp.center)
  // A estrela acompanha a mão. Quando o eixo aponta para a câmera,
  // a normal da palma ainda define uma base ortogonal sem singularidade.
  const x=emp.dir.clone().negate()
  cetro.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,emp.axis,V().crossVectors(x,emp.axis)))
  if(p.estado!=='nocaute'||p.t<3)solto=null
  else{
   // O centro de massa viaja em parábola. O piso limita o vértice mais
   // baixo durante a cambalhota e a gema dá dois pequenos saltos na areia.
   if(!solto||p.t<solto.t){
    const y=V(-.99*p.dir,.14,-.08).normalize(),x=V().crossVectors(y,V(0,.77,.64)).normalize()
    const fim=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y)))
    solto={fim,q:cetro.quaternion.clone(),origem:cetro.localToWorld(V(0,.32,0)),
     destino:V(pose.quadril.x-.91*p.dir,.098,1.14),t:p.t}
   }
   solto.t=p.t
   const idade=p.t-3,u=sat(idade/43),v=sat((idade-43)/8),w=sat((idade-51)/5)
   const rebote=sin(PI*v)*.115+sin(PI*w)*.034
   cetro.quaternion.copy(solto.q).slerp(solto.fim,u)
   cetro.quaternion.premultiply(rot.setFromAxisAngle(V(0,0,1),p.dir*(2*PI*ease((idade-2)/40)+rebote*2)))
   cetro.position.copy(solto.origem).lerp(solto.destino,u*(1.18-.18*u))
   // O primeiro impulso leva a estrela para fora da silhueta, antes de girar.
   // Se a mão começou atrás do corpo, contornar por trás do ombro
   // e cruzar o plano da luta só depois de passar pela cabeça.
   const costas=solto.origem.z<0
   const z=costas?-.72:.36
   cetro.position.z+=z*ease(idade/7)*(1-ease((idade-12)/31))
   cetro.position.x-=p.dir*1.51*sin(PI*u)
   cetro.position.y+=5.46*u*(1-u)+rebote
   cetro.position.x+=p.dir*.042*(v+w*.43)
   cetro.position.sub(tmp.set(0,.32,0).applyQuaternion(cetro.quaternion))
   // Ao soltar o cetro a mão recua. O cabo sai por fora do
   // antebraço mesmo se a queda começou durante outra batida.
   if(idade>0&&idade<12){
    const a=world(d.all.RightForeArm),b=world(d.all.RightHand),linha=new T.Line3(a,b)
    const eixo=V(0,1,0).applyQuaternion(cetro.quaternion)
    const raio=.14*ease((12-idade)/4),base=cetro.position
    let dist=raio
    const livre=V(),origem=V(),proximo=V()
    for(let i=-4;i<=15;i++){
     origem.copy(base).addScaledVector(eixo,i*.05)
     linha.closestPointToPoint(origem,true,proximo)
     origem.sub(proximo)
     const l=origem.length()
     if(l<dist){dist=l;livre.copy(origem)}
    }
    if(dist<raio)base.addScaledVector(livre.normalize(),raio-dist)
   }
   let piso=solto.piso
   if(piso===undefined){
    const a=geom.attributes.position
    piso=Infinity
    for(let i=0;i<a.count;i++)piso=min(piso,tmp.fromBufferAttribute(a,i).applyQuaternion(cetro.quaternion).y)
    if(idade>=56)solto.piso=piso
   }
   cetro.position.y=max(cetro.position.y,-.007-piso)
  }
  return cetro.localToWorld(V(0,.572,0))
 }
}

// Tubos em lote. A base local acompanha a curva para evitar torção dos fios.
function cabos(scene,num,passos,lados,c,d,contorno=false,linha=false){
 const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(num*(passos+1)*lados*3),3)
 const cor=new T.BufferAttribute(new Float32Array(p.array.length),3),idx=[]
 const tons=[new T.Color(c),new T.Color(d)]
 for(let i=0;i<num;i++)for(let k=0;k<=passos;k++)for(let j=0;j<lados;j++){
  let a=(i*(passos+1)+k)*lados+j,b=j===lados-1?a-j:a+1
  const v=tons[+(j>=lados*.5)]
  cor.setXYZ(a,v.r,v.g,v.b)
  if(k<passos)idx.push(a,b,a+lados,b,b+lados,a+lados)
 }
 geo.setIndex(idx);geo.setAttribute('position',p);geo.setAttribute('color',cor)
 const norm=new T.BufferAttribute(new Float32Array(p.array.length),3)
 const eixo=contorno?new T.BufferAttribute(new Float32Array(p.array.length),3):null
 if(eixo)geo.setAttribute('eixo',eixo)
 if(contorno)geo.setAttribute('normal',norm)
 const mesh=new T.Mesh(geo,contorno?new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{claro:{value:tons[0].clone().convertLinearToSRGB()},escuro:{value:tons[1].clone().convertLinearToSRGB()}},
  // A largura da tinta depende da seção aparente do tubo, mesmo
  // quando a direção do fio é quase paralela à câmera.
  vertexShader:`attribute vec3 eixo;
    varying vec3 N;varying float vista;
    void main(){N=normalMatrix*normal;vista=max(.08,length((normalMatrix*eixo).xy));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 claro,escuro;varying vec3 N;varying float vista;void main(){
    vec3 n=normalize(N);
    float l=dot(n,vec3(-.58,.69,.39));
    vec3 c=mix(escuro,claro,smoothstep(-.14,.06,l));
    c=mix(vec3(.137,.063,.118),c,${linha?'smoothstep(.49,.69,abs(n.z)/vista)':'smoothstep(.46,.68,abs(n.z)/vista)'});
    gl_FragColor=vec4(c,1.);
  }`}):new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.frustumCulled=false;scene.add(mesh)
 const u=V(),v=V(),e=V(),reta=V(),A=[],B=[]
 for(let j=0;j<lados;j++){A.push(cos(2*PI*j/lados));B.push(sin(2*PI*j/lados))}
 function curva(i,pts,r){
  u.set(0,0,1);reta.set(0,1,0)
  for(let k=0;k<=passos;k++){
   e.subVectors(pts[min(k+1,passos)],pts[max(k-1,0)]).normalize()
   // Pontos coincidentes não têm direção. Seguir a última evita que o
   // tubo perca o raio dali até a ponta.
   if(e.lengthSq()<.5)e.copy(reta);else reta.copy(e)
   if(abs(e.dot(u))>.98)u.set(1,0,0)
   v.crossVectors(e,u).normalize();u.crossVectors(v,e).normalize()
   // Escrever uma seção por vez diretamente nos buffers dos tubos.
   const centro=pts[k],xyz=p.array,n=norm.array
   let ix=3*(i*(passos+1)+k)*lados
   for(let j=0;j<lados;j++,ix+=3){
    const x=u.x*A[j]+v.x*B[j],y=u.y*A[j]+v.y*B[j],z=u.z*A[j]+v.z*B[j]
    xyz[ix]=centro.x+x*r;xyz[ix+1]=centro.y+y*r;xyz[ix+2]=centro.z+z*r
    if(contorno){n[ix]=x;n[ix+1]=y;n[ix+2]=z}
    if(eixo){eixo.array[ix]=e.x;eixo.array[ix+1]=e.y;eixo.array[ix+2]=e.z}
   }
  }
  p.needsUpdate=true;if(contorno)norm.needsUpdate=true;if(eixo)eixo.needsUpdate=true
 }
 return {mesh,curva}
}
function manto(scene,d){
 const W=80,H=48
 const geo=new T.PlaneGeometry(1,1,W,H),arr=geo.attributes.position
 // A grade regular permite obter cada normal com duas tangentes,
 // sem percorrer os seis triângulos adjacentes nem zerar o buffer.
 const norma=geo.attributes.normal
 function normais(){
  const p=arr.array,n=norma.array,passo=3*(W+1)
  for(let i=0,k=0;i<=H;i++)for(let j=0;j<=W;j++,k+=3){
   const a=i?k-passo:k,b=i<H?k+passo:k,c=j?k-3:k,d=j<W?k+3:k
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
   const u=p[d]-p[c],v=p[d+1]-p[c+1],w=p[d+2]-p[c+2]
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
   const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-20)
   n[k]=nx*inv;n[k+1]=ny*inv;n[k+2]=nz*inv
  }
  norma.needsUpdate=true
 }
 const lado={value:-1},aberto={value:0},sombra={value:0}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{lado,aberto,sombra,relevo},vertexShader:`
 varying vec3 N,olho;varying vec2 st;
 void main(){olho=(modelViewMatrix*vec4(position,1.)).xyz;N=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 ${ruidoGLSL}
 ${trama}
 varying vec3 N,olho;varying vec2 st;uniform float lado,aberto,sombra;
 void main(){
 vec3 n=fibraNormal(normalize(N),olho,st*vec2(2.,1.),.087)*(gl_FrontFacing?1.:-1.);
 float l=dot(n,normalize(vec3(-.77,.42,.26)));
 float vinco=cos(23.*st.x+2.4*st.y+.7*sin(st.x*12.));
 l=.67*l+.089*camadas(st*vec2(94.,31.))+.53*vinco+.15*sin(38.*st.x-3.3*st.y);
 float x=min(st.x,1.-st.x),y=st.y;
 float borda=min(x*.82,y);
 bool verso=(gl_FrontFacing?1.:-1.)*lado>0.&&aberto<.45;
 vec3 c=verso?vec3(.38,.085,.32):vec3(.13,.19,.59);
 c*=mix(vec3(.57,.52,.74),vec3(1.36,1.35,1.32),step(.32,l));
 if(l<-.25||vinco<-.91)c*=vec3(.72,.65,.81);
 if(vinco>.93&&l>.16)c+=vec3(.08,.093,.17);
 // Distâncias analíticas filtradas na largura do pixel projetado.
 float losango=abs(fract(st.x*12.)-.5)+abs(y-.067)*12.;
 float aa=max(.0001,.59*fwidth(borda));
 float dl=clamp(.58*fwidth(losango),.004,.42);
 float detalhe=min(abs(losango-.309)-.079,losango-.093);
 float filete=min(borda-.021-.009*aberto,abs(borda-.034)-.0031);
 float ouro=max(1.-smoothstep(-aa,aa,filete),1.-smoothstep(-dl,dl,detalhe));
 vec3 metal=mix(vec3(.69,.35,.087),vec3(1.,.82,.31),smoothstep(-.14,-.09,l));
 if(l>.58)metal=vec3(1.,.95,.7);
 c=mix(c,metal,ouro);
 float cavidade=.39*smoothstep(.72,.97,y)+.25*smoothstep(.68,.95,-vinco);
 c*=mix(vec3(1.),vec3(.51,.34,.72),cavidade);
 float tinta=1.-smoothstep(.003+.9*aa,.003+2.6*aa,borda);
 tinta=max(tinta,1.-smoothstep(.06,.15,abs(n.z)+aberto));
 c=mix(c,vec3(.085,.044,.151),tinta);
 c*=mix(vec3(1.),vec3(.74,.79,.92),sombra);
 gl_FragColor=vec4(c,1.);}`})
 const cape=new T.Mesh(geo,mat);cape.name='Capa';cape.frustumCulled=false;cape.layers.enable(1);scene.add(cape)
 const barra=cabos(scene,1,W,7,0x201333,0x150d27)
 const linha=Array.from({length:W+1},()=>V())
 const folga=new Float32Array(H+1),pernas=Array.from({length:27},()=>V())
 const mao=['LeftHand','LeftHandMiddle1','LeftHandMiddle3'].map(nome=>({osso:d.all[nome],p:V()}))
 const lateral=Float32Array.from({length:W+1},(_,j)=>ease((2*j/W-.58)/1.42))
 const pontos=Array.from({length:H+1},()=>V()),ant=pontos.map(()=>V())
 let antes=-1,dir=0,inercia=0,velocidade=0,toque=-1
 const dif=V(),old=V(),aux=V()
 return (o,tick,pose,fim)=>{
  const t=tick/60,{r,l,deitado}=pose
  // A ponta alcança o chão primeiro. A abertura se propaga até a gola.
  if(tick<antes||deitado<.48||pose.centro.y>1.56)toque=-1
  if(toque<0&&deitado>=.48&&pose.centro.y<=1.39)toque=tick
  const abrir=toque<0?0:sat((tick-toque)/11)
  const areia=ease(abrir)
  aberto.value=deitado;sombra.value=fim
  // A ordem das ombreiras é anatômica, mesmo quando o tronco gira de costas.
  // Não trocar os extremos do tecido quando eles se cruzam na projeção.
  const costas=V().crossVectors(r.clone().sub(l),pose.centro.clone().sub(pose.quadril)).normalize()
  if(o.dir===1)[r.x,r.y,r.z,l.x,l.y,l.z]=[l.x,l.y,l.z,r.x,r.y,r.z]
  const centro=pose.centro.clone()
  centro.addScaledVector(costas,.084*(1-deitado));centro.x-=o.dir*.018
  const cair=areia
  const novo=antes<0||tick<antes||tick-antes>5||dir!==o.dir||centro.distanceToSquared(pontos[0])>1
  if(!novo&&antes===tick)return
  inercia=novo?0:max(deitado,inercia-.14)
  dir=o.dir;lado.value=dir
  velocidade=novo?0:.74*velocidade+.26*centro.distanceTo(pontos[0])/(tick-antes)
  const vento=.024+.46*ease(velocidade/.074)+.45*cair
  const livre=max(.0,1.43-centro.y)
  const chao=.075+.027*sin(2*t)**2
  const limite=1.58/H
  if(novo||antes!==tick){
   pontos[0].copy(centro)
   for(let i=1;i<=H;i++){
    const h=i/H,p=pontos[i]
    const x=centro.x-dir*(.026*sin(PI*h)+.07*h+vento*h*h+.045*h*sin(6*h-4*t)+livre*.51*h*h)
    const y=chao+(centro.y-chao)*(1-h)+h*max(0,centro.y-chao-1.34)+.053*sin(PI*h)*livre
    aux.set(x,y,centro.z+h*.084*sin(5*h-t*2.5))
    if(novo){p.copy(aux);ant[i].copy(aux);continue}
    old.copy(p);p.addScaledVector(dif.subVectors(p,ant[i]),.84)
    ant[i].copy(old);p.y-=.0037;p.x-=.0008*dir
    p.lerp(aux,.18-.127*h)
   }
   // Restrições de distância da coluna central, com raiz fixa no peitoral.
   for(let k=0;k<5;k++)for(let i=1;i<=H;i++){
    let p=pontos[i],a=pontos[i-1]
    dif.subVectors(p,a)
    const dist=dif.length()
    if(dist>limite){
     dif.multiplyScalar(1-limite/dist)
     if(i>1)a.addScaledVector(dif,.43)
     p.addScaledVector(dif,i===1?-1:-.57)
    }
    p.y=max(.037,p.y)
   }
  }
  antes=tick
  // Envelope contínuo de duas cápsulas por perna e uma por bota. Uma
  // seção inteira do tecido acompanha a saliência, sem pontas por vértice.
  pernas[0].setFromMatrixPosition(d.all.Hips.matrixWorld)
  let k=1
  for(const side of ['Left','Right']){
   const junta=['UpLeg','Leg','Foot','ToeBase'].map(n=>world(d.all[side+n]))
   for(let j=0;j<3;j++)for(let n=0;n<4;n++)pernas[k++].copy(junta[j]).lerp(junta[j+1],n/4)
   pernas[k++].copy(junta[3])
  }
  for(let i=0;i<=H;i++){
   const h=i/H,p=pontos[i]
   let minimo=-dir*p.x
   for(let j=0;j<pernas.length;j++){
    const q=pernas[j],dy=p.y-q.y,raio=j===0?.225:(j-1)%13<5?.212:.165
    // Continuação tangente da esfera evita o salto ao cruzar o joelho.
    const distancia=abs(dy)
    if(distancia>raio+.14)continue
    const afastar=distancia<raio*.8?Math.sqrt(raio*raio-dy*dy):.6*raio-1.333*(distancia-.8*raio)
    minimo=max(minimo,-dir*q.x+afastar)
   }
   folga[i]=minimo*ease(h/.23)+(-dir*p.x)*(1-ease(h/.23))
  }
  for(const {osso,p} of mao)p.setFromMatrixPosition(osso.matrixWorld)
  // Limite de inclinação entre faixas, com duas passagens de suavização
  // apenas para fora. Nenhuma média empurra a barra de volta para a bota.
  for(let i=H-1;i>0;i--)folga[i]=max(folga[i],folga[i+1]-.051)
  for(let i=1;i<=H;i++)folga[i]=max(folga[i],folga[i-1]-.044)
  for(let n=0;n<3;n++)for(let i=1;i<H;i++)folga[i]=max(folga[i],.5*(folga[i-1]+folga[i+1]))
  // A mecha sobre a nuca acompanha tanto o pescoço quanto a cabeça.
  // Só conter a subida por inércia se o pano atingir a base da mecha.
  const nuca=d.all.Neck.matrixWorld.elements[13],cabeca=d.all.Head.matrixWorld.elements[13]
  const cabelo=max(centro.y,min(nuca-.045,cabeca-.155))
  let topo=centro.y
  for(let i=1;i<=12;i++)topo=max(topo,pontos[i].y)
  const pressao=ease((topo-cabelo)/.055)*(1-deitado)
  for(let i=0;i<=H;i++){
   const p=pontos[i],h=i/H,solto=ease(h/.36)
   // Desviar a faixa inteira sob as pontas, mantendo a costura fixa.
   const cede=pressao>0?pressao*max(0,p.y-centro.y+.42*h)*(1-ease((h-.28)/.22)):0
   const y0=max(chao,p.y-cede),fator=ease((y0-.015)/.22)
   const senH=sin(PI*h),dobra=vento*sin(2*PI*h)*senH*.16,balanco=2*h+sin(t*3-h*5)*h
   const atraso=novo?0:max(inercia*.56,.51*sat(velocidade/.075))*ease(h/.7)
   // A gola se prende às ombreiras. O pano se estreita atrás
   // dos braços e abre sobre o quadril.
   const ombro=ease(h/.19)*(1-ease((h-.3)/.35))*(1-deitado)
   const largura=.22+.246*h+.062*senH-.146*ombro
   // Punho, palma e dedos recolhem a lateral da capa como uma única
   // dobra larga. A pressão decai até a costura central e a gola.
   let recolher=0
   for(const {p:q} of mao){
    const dx=folga[i]+.14+dir*q.x,dy=y0+.03-q.y,dz=largura+dir*(q.z-p.z)
    recolher=max(recolher,1-ease((dx*dx+dy*dy+dz*dz-.036)/.168))
   }
   recolher*=solto*(1-deitado)
   const raiz=1-ease(h/.29),assenta=ease((abrir-.19*(1-h))/(.81+.19*h))
   for(let j=0;j<=W;j++){
    const u=j/W,a=2*u-1
    const onda=cos(10.7*a+balanco)*.066+.019*sin(18*a-h*4)
    let x=-dir*(folga[i]-dobra+(.076+onda)*(.31+.79*h)-.04*a*a*senH+.029*h*sin(t*3.5-6*h+a*3)+.052*senH)
    let y=y0+(.035*h*sin(a*5-2*t+4*h)+.037*a*a*h)*fator
    let z=p.z+a*largura+.065*h*sin(t*2-a*2)
    // Preservar a largura aparente quando as ombreiras se sobrepõem.
    x-=dir*(.088+.052*h)*a*ease(h/.28)
    x+=((r.x-centro.x)*(1-u)+(l.x-centro.x)*u+costas.x*.072)*(1-solto)
    y+=((r.y-centro.y)*(1-u)+(l.y-centro.y)*u+.034)*(1-solto)
    z+=(r.z*(1-u)+l.z*u-p.z-a*.22+costas.z*.072)*(1-solto)
    if(recolher>0){
     const dobraMao=recolher*lateral[dir<0?j:W-j]
     z+=dir*.234*dobraMao
     x-=dir*.061*dobraMao
    }
    // O leque nasce entre as ombreiras. No ar cai pelo próprio peso.
    // Ao pousar, o comprimento que sobra se distribui ao redor do ombro.
    if(deitado>0){
     const vinco=cos(12*a+3*h+.32*sin(t*3)*(1-areia))
     const ang=a*1.52+.42
     const raio=h*(1.21+.051*vinco+.04*sin(7*a))
     const dx=(r.x-centro.x)*(1-u)+(l.x-centro.x)*u
     const dy=(r.y-centro.y)*(1-u)+(l.y-centro.y)*u
     const dz=(r.z-centro.z)*(1-u)+(l.z-centro.z)*u
     const arX=centro.x-dir*(.23*h+.27*h*h+.27*a*h+.109*vinco*h+.14*sin(PI*h+t*4)*h)+dx*raiz
     const arY=max(.019,centro.y+dy*raiz-.095-h*(1.28-.12*a*a)+.042*sin(h*7+a*3+t*4)*h)
     const arZ=centro.z+dz*raiz+a*(.23*(1-raiz)+.37*h)
     const soloX=centro.x+dx*raiz-dir*raio*cos(ang)
     const soloZ=centro.z+dz*raiz+raio*sin(ang)+a*h*.13
     const soloY=max(.016,(centro.y+dy-.105)*(1-ease(h/.28)))+(.009+.048*(.5+.5*vinco)**2+.021*sin(a*6+h*8)**2)*ease(h/.22)
     x+=deitado*(arX+assenta*(soloX-arX)-x)
     y+=deitado*(arY+assenta*(soloY-arY)-y)
     z+=deitado*(arZ+assenta*(soloZ-arZ)-z)
    }
    const piso=.016+.023*(1-areia)+.011*(1+sin(a*8+h*3+2*t))*(1-areia)
    y=max(piso,y)
    const idx=i*(W+1)+j
    // A barra demora mais para recolher que a parte presa nos ombros.
    if(atraso>0){
     x+=(arr.getX(idx)-x)*atraso
     y+=(arr.getY(idx)-y)*atraso*(1-areia)
     z+=(arr.getZ(idx)-z)*atraso
    }
    // A costura acompanha cada ombreira. Mesmo num pivô rápido, o
    // comprimento disponível da faixa cresce só com a distância à gola.
    if(i){
     const dx=x-arr.getX(j),dy=y-arr.getY(j),dz=z-arr.getZ(j)
     const dist=Math.sqrt(dx*dx+dy*dy+dz*dz),comprimento=1.64*h+.13*senH
     if(dist>comprimento){
      const excesso=1-comprimento/dist
      x-=dx*excesso;y-=dy*excesso;z-=dz*excesso
     }
    }
    arr.setXYZ(idx,x,y,z)
    if(i===H)linha[j].set(x,y,z)
   }
  }
  arr.needsUpdate=true;normais();barra.curva(0,linha,.004)
 }
}
// Centro do pano dobrado. Cada seção repousa por fora das cápsulas do
// tronco e do braço. A primeira se ancora na escápula, sob o nó da rede.
function apoiarFeixe(all,eixo,ombro,fora,costas,balanco){
 const nuca=world(all.Neck),quadril=world(all.Hips)
 const cotovelo=world(all.RightForeArm),pulso=world(all.RightHand)
 const segmentos=[[quadril,nuca,.209],[ombro,cotovelo,.121],[cotovelo,pulso,.105],[pulso,world(all.RightHandMiddle2),.084]]
 const delta=V(),normal=V(),fim=V(),inicio=eixo[0]
 inicio.copy(ombro).addScaledVector(costas,.142).addScaledVector(fora,-.051)
 inicio.y+=.092
 fim.copy(inicio).addScaledVector(costas,.179).addScaledVector(fora,.19).add(balanco)
 fim.y=max(.14,fim.y-.65)
 for(let i=1;i<eixo.length;i++){
  const h=i/(eixo.length-1),p=eixo[i]
  p.copy(inicio).lerp(fim,h).addScaledVector(costas,.045*sin(h*PI))
  for(let passe=0;passe<2;passe++)for(const [a,b,r] of segmentos){
   delta.subVectors(b,a)
   normal.subVectors(p,a)
   normal.addScaledVector(delta,-sat(normal.dot(delta)/max(.00001,delta.lengthSq())))
   const dist=normal.length(),penetracao=r+.028+.105*ease(h/.5)-dist
   if(penetracao<=0)continue
   if(normal.dot(costas)<0)normal.addScaledVector(costas,.082-normal.dot(costas))
   p.addScaledVector(normal.normalize(),penetracao*ease(h/.17))
  }
 }
}
// A mão esquerda recolhe a sobra do cabo. O trecho que transmite o
// puxão continua reto da direita ao nó, inclusive no efeito de impacto.
function remada(pts,H,e,d,no,p,puxao,anterior){
 const esq=e.center,dir=d.center
 const devolve=p.estado==='devolucao'
 const peso=devolve?ease(p.t/5)*ease((55-p.t)/5):ease((p.t-10)/6)*ease((68-p.t)/7)
 const colhe=ease((p.t-19)/9)+ease((p.t-32)/7)+ease((p.t-46)/9)
 const sobra=devolve?.14:.28+.113*colhe
 const balanco=devolve?0:.11*sin((p.t-15)*.49)
 const uma=Math.round(H*.23),outra=Math.round(H*.65)
 // O cabo atravessa o túnel entre o indicador e o mínimo antes de
 // curvar para a outra mão. A ponta solta sai por baixo do punho.
 const saiE=esq.clone().addScaledVector(e.axis,.105),entraE=esq.clone().addScaledVector(e.axis,-.105)
 // A sobra contorna o mínimo antes de descer para a outra mão.
 const curva=devolve?0:ease((p.t-46)/5)*ease((65-p.t)/5)
 const saiD=dir.clone().addScaledVector(d.axis,.105)
 const entraD=dir.clone().addScaledVector(d.axis,-.105-.055*curva).addScaledVector(d.normal,.046*curva)
 for(let i=0;i<=H;i++){
  const v=pts[i]
  // Ao recolher, a ponta se encurta sobre a mão, sem um trecho
  // solto entre o último ponto de pega e a linha esticada.
  if(p.t>60)anterior.copy(dir).lerp(no,max(0,(i-outra)/(H-outra)))
  else anterior.copy(v)
  if(i<=uma-2){
   const u=1-i/(uma-2)
   v.copy(entraE)
   v.x+=p.dir*u*(.095+.088*sin(PI*u)+balanco*u)
   v.y-=sobra*u*(1-.19*sin(u*PI))
   v.z+=u*(.079+.088*sin(PI*u))
  }else if(i<=uma+2){
   v.copy(esq).addScaledVector(e.axis,.0525*(i-uma))
  }else if(i<=outra-2){
   const u=(i-uma-2)/(outra-uma-4)
   // Curva cúbica tangente ao canal de cada punho. A sobra cede no
   // centro, sem dobrar em quina na saída do dedo mínimo.
   const raio=.10+.065*(1-puxao)
   v.copy(saiE).lerp(entraD,u*u*(3-2*u))
    .addScaledVector(e.axis,3*u*(1-u)**2*raio)
    .addScaledVector(d.axis,-3*(1-u)*u*u*raio)
   v.y-=(.021+.042*(1-puxao))*sin(PI*u)**2
  }else if(i<=outra+2){
   v.copy(dir).addScaledVector(d.axis,.0525*(i-outra))
   if(i===outra-1)v.lerp(entraD,.35*curva)
  }else{
   const u=(i-outra-2)/(H-outra-2)
   v.copy(saiD).lerp(no,u)
   v.y-=.039*(1-puxao)*sin(PI*u)*(1-ease((p.t-40)/4))
  }
  v.lerp(anterior,1-peso)
  v.y=max(.042,v.y)
 }
 // Arredondar a volta que sai dos nós dos dedos sem alterar o ponto
 // de pega. A tensão encurta a curva na saída para a malha.
 const troca=V()
 for(let n=0;n<4;n++){
  anterior.copy(pts[0])
  for(let i=1;i<=outra+2;i++){
   const atual=pts[i]
   anterior.lerp(pts[i+1],.5)
   troca.copy(anterior)
   anterior.copy(atual)
   if(i!==uma&&i!==outra)atual.lerp(troca,.67*peso)
  }
 }
}

export function equip(scene,j,d){
 const cetro=montarCetro(scene,d),capa=manto(scene,d)
 const guarda=protegerRede(j,d,scene.getObjectByName('Capa'),scene.getObjectByName('Cetro'))
 const vestir=vestirRede(j,d),volumes=volumesRede(j,d)
 const rede=armar(j,d,guarda),N=14,H=24
 const malha=cabos(scene,2*N,H,7,0xffedb5,0xc27a42,true)
 const aro=cabos(scene,1,56,9,0xffdc84,0xbd6c36,true)
 const corda=cabos(scene,1,H*3,10,0xffe9ad,0xe7a75f,true,true)
 const dobras=cabos(scene,7,H,6,0xffdf9b,0x92603d)
 const laco=cabos(scene,3,H,5,0xc7552e,0x5d2831)
 const metal=new T.ShaderMaterial({
  vertexShader:`varying vec3 n;
    void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 n;void main(){
    float l=dot(normalize(n),vec3(-.48,.79,.34));
    vec3 c=mix(vec3(.105,.074,.164),vec3(.35,.325,.42),step(.16,l));
    if(l>.706)c=vec3(.98,.79,.54);
    gl_FragColor=vec4(c,1.);}`})
 const sink=new T.InstancedMesh(new T.IcosahedronGeometry(.033,1),metal,28)
 sink.name='Chumbadas';sink.frustumCulled=false;scene.add(sink)
 dobras.mesh.name='Feixe';malha.mesh.name='Malha';corda.mesh.name='Linha';aro.mesh.name='Boca'
 for(let m of [malha.mesh,aro.mesh,corda.mesh,dobras.mesh,laco.mesh,sink])m.layers.enable(1)
 const presilha=cabos(scene,1,16,8,0xffce79,0xa03e28,true)
 presilha.mesh.layers.enable(1)
 const eixo=Array.from({length:H+1},()=>V())
 const ultimoOmbro=V(),atraso=V()
 const feixeTarrafa={mao:V(),chumbo:V(),leque:0}
 let ultimaVez=-1,abertura=0,fase=0,anterior='',recupera=0,amarra=0
 // Ao cancelar um lançamento, recolhe a própria malha pelo cabo.
 // Guarda só as linhas centrais, antes da extrusão dos tubos.
 const curvas=Array.from({length:2*N+1},(_,i)=>Array.from({length:i===2*N?57:H+1},()=>V()))
 const velocidades=curvas.map(serie=>serie.map(()=>V()))
 const punhoE=V(),punhoD=V(),origem=V(),deslocamento=V(),avanco=V(),transporte=V(),inicio=V()
 const cabo=Array.from({length:H+1},()=>V()),arco=new T.CatmullRomCurve3(cabo,false,'centripetal')
 const fio=Array.from({length:3*H+1},()=>V())
 let entrega=1,devolvendo=false
 const no=V(),prev=V(),meio=V()
 const mat=new T.Matrix4(),pts=Array.from({length:57},()=>V())
 return (game,cam,fim)=>{
  const p=game.j,k=p.estado,t=game.tick/60
  const pose=queda(d),top=cetro(segurar(d.all),game.d,pose);capa(game.d,game.tick,pose,fim)
  const pegaE=pegada(j.all,'Left'),pegaD=pegada(j.all,'Right')
  const left=pegaE.center,right=pegaD.center
  if(k!=='especial'&&k!=='tarrafa')right.lerp(world(j.all.RightHandRing2),.67)
  const ombro=world(j.all.RightArm),b2=world(j.all.Hips)
  const fora=ombro.clone().sub(world(j.all.LeftArm)).normalize()
  const costas=V().crossVectors(fora,ombro.clone().sub(b2)).normalize()
  const b1=ombro.clone().addScaledVector(fora,.112).addScaledVector(costas,.032)
  b1.y=max(.08,b1.y+.058)
  const apoio=b1.clone()
  const star=k==='devolucao',cast=k==='tarrafa',supergolpe=k==='especial'
  const dt=game.tick-ultimaVez,novo=ultimaVez<0||dt<0||dt>6
  if(novo){entrega=1;devolvendo=false;atraso.set(0,0,0);abertura=recupera=0;anterior=''}
  else if(dt>0)atraso.multiplyScalar(.81**dt).addScaledVector(ultimoOmbro.sub(b1),.5).clampLength(0,.16)
  ultimaVez=game.tick;ultimoOmbro.copy(b1)
  const gather=b1.clone().addScaledVector(fora,.109).addScaledVector(costas,.225).add(atraso)
  gather.y=max(.14,gather.y-.65)
  // A mão tira o feixe do ombro. O chumbo fica para trás ao inverter
  // a direção e alcança a mão na abertura. Na volta, a linha vem antes.
  let leque=0
  if(cast||supergolpe&&p.t<=17){
   const u=p.t,pega=ease(u/3)*(supergolpe?1:ease((45-u)/7))
   const balanco=ease((u-2)/6)*(1-ease((u-12)/3))
   const arrasto=ease((u-9)/3)*(1-ease((u-12)/3))
   b1.lerp(right,pega)
   const saco=right.clone()
   saco.x+=p.dir*(-.11-.19*balanco-.27*arrasto+.31*ease((u-13)/3))
   saco.y=max(.105,right.y-.48+.13*balanco+.13*arrasto)
   saco.z+=p.dir*(.14+.26*arrasto)
   gather.lerp(saco,pega)
   leque=ease((u-1)/5)*ease((16-u)/4)
   feixeTarrafa.mao.copy(b1);feixeTarrafa.chumbo.copy(gather);feixeTarrafa.leque=leque
  }else if(!novo&&star&&p.anterior==='tarrafa'&&p.antT<16&&p.t<7){
   // Se a magia chegou antes da soltura, a dobra da tarrafa ainda
   // está na mão. Deixar a abertura consumir o feixe a partir dali.
   const peso=1-ease((p.t-1)/6)
   b1.lerp(feixeTarrafa.mao,peso);gather.lerp(feixeTarrafa.chumbo,peso)
   leque=feixeTarrafa.leque*peso
  }
  // A entrega começa no encontro da mão com o ombro. Se o gesto
  // for interrompido, conservar o feixe na mão até a primeira guarda.
  const recolhendo=star&&p.t>=54||cast&&p.t>=26||supergolpe&&p.t>=54
  const interrompido=!star&&!cast&&!supergolpe&&['tarrafa','devolucao','especial'].includes(anterior)
  if((recolhendo||interrompido)&&!devolvendo){devolvendo=true;entrega=0}
  if(devolvendo){
   if((star||cast||supergolpe)&&!recolhendo){entrega=1;devolvendo=false}
   else if(entrega>0||right.distanceToSquared(apoio)<.147**2){
    entrega=min(1,entrega+max(0,dt)/4)
    if(entrega===1&&!recolhendo)devolvendo=false
   }
  }
  const naMao=entrega<1
  if(devolvendo){
   apoiarFeixe(j.all,eixo,ombro,fora,costas,atraso)
   for(let i=0;i<=H;i++){
    const h=i/H
    meio.copy(right).addScaledVector(fora,.18*h).addScaledVector(atraso,h)
    meio.y=max(.1,meio.y-.565*h)
    meio.z+=.124*h
    const u=ease((entrega-.18*h)/(1-.18*h))
    eixo[i].lerp(meio,1-u).addScaledVector(fora,(.085+.26*h)*sin(PI*u))
    eixo[i].y+=.105*sin(PI*u)
   }
   b1.copy(eixo[0]);gather.copy(eixo[H])
  }
  const livre=supergolpe||cast&&game.d.estado!=='chuva'
  const lance=livre?vestir(p,game.d,game.tick):(cast||star)?rede.ajustar(p,right,cam,top,game.tick,game.d.estado==='chuva'):null
  const cancelou=anterior!==k&&abertura>0&&!star&&!livre
  if(cancelou)recupera=abertura
  anterior=k
  if(dt>0)recupera=max(0,recupera-dt*(cancelou?.018:.073))
  const f=max(recupera,lance?.abre??0)
  const corrigir=!!(lance||recupera||naMao||k==='rasteira')
  if(corrigir)volumes.atualizar(true)
  presilha.mesh.visible=!lance&&!recupera&&!naMao
  if(!lance){
   if(!devolvendo)apoiarFeixe(j.all,eixo,ombro,fora,costas,atraso)
   if(k==='rasteira'){
    // O punho de apoio fica livre. O feixe escorrega para trás dos
    // dedos e os chumbos assentam na areia ao lado da mão.
    const peso=ease((p.t-7)/5)*ease((29-p.t)/6)
    const lado=V().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(p.dir)
    const ponta=world(j.all.RightHandMiddle4)
    const alvo=ponta.clone().addScaledVector(lado,-.254)
    alvo.y=.099;alvo.z-=.13
    for(let i=1;i<=H;i++){
     const h=i/H
     meio.copy(eixo[0]).lerp(alvo,h)
     // O peso dobra o pano junto ao chão. A barra se espalha para
     // longe da mão e deixa uma porção deitada na areia.
     meio.addScaledVector(lado,-.118*sin(PI*h)-.22*h*h)
     meio.y=max(.079,meio.y-.15*sin(PI*h))
     eixo[i].lerp(meio,peso)
    }
   }
   b1.copy(eixo[0]);gather.copy(eixo[H])
   // Presilha sobre a costura do ombro. As duas pontas chegam ao feixe.
   if(presilha.mesh.visible){
    const cima=V().crossVectors(costas,fora).normalize()
    const barba=k==='agarrao'?ease((p.t-8)/6)*ease((31-p.t)/6):0
    for(let i=0;i<=16;i++){
     const a=i*PI/16
     pts[i].copy(b1).addScaledVector(cima,(.076-.034*barba)*sin(a))
      .addScaledVector(costas,(-.096+.13*barba)*sin(a)).addScaledVector(fora,.034*sin(2*a))
    }
    presilha.curva(0,pts,.013)
   }
  }
  const erguida=lance?.erguida??0
  const transito=4*f*(1-f)*(1-erguida)
  const center=gather.clone().lerp(lance?.centro??gather,f)
  const peak=b1.clone().lerp(lance?.apice??b1,f)
  deslocamento.copy(right).sub(origem)
  const r=.077+(supergolpe?1.11:.86)*f
  // O anelar segura a alça, mas o primeiro pano aberto já passou
  // pelas pontas dos dedos. No lance curto ele abre para cima.
  const soltar=cast?ease((p.t-12)/2)*ease((21-p.t)/5):
   supergolpe?ease((p.t-11)/4)*(1-lance.fecha):0
  const saida=V().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(p.dir)
  const angulo=V().setFromMatrixColumn(cam.matrixWorld,2)
  let limite=-Infinity
  // A parte de trás da boca fica além da silhueta mesmo no lance
  // curto. Medir na perspectiva da câmera que acompanha a mão.
  const lancando=livre&&f>0&&!p.toque&&p.t<=(supergolpe?16:23)
  if(lancando){
   meio.setFromMatrixPosition(j.all.Head.matrixWorld).sub(cam.position)
   limite=(meio.dot(saida)+.238)/-meio.dot(angulo)
  }else if(!livre&&soltar)for(const lado of ['Right','Left'])for(const dedo of ['Index','Middle','Ring','Pinky','Thumb']){
   meio.setFromMatrixPosition(j.all[lado+'Hand'+dedo+'4'].matrixWorld)
   meio.sub(cam.position)
   limite=max(limite,meio.dot(saida)/-meio.dot(angulo))
  }
  // Na devolução, medir o espaço disponível na própria perspectiva
  // da luta. Com os braços próximos o bojo se dobra para o pescador.
  let limiteRei=Infinity,joelho=-Infinity
  const freio=star?ease((p.t-43)/6)*ease(f/.65):0
  if(freio){
   for(const lado of ['LeftLeg','RightLeg']){
    meio.setFromMatrixPosition(d.all[lado].matrixWorld)
    joelho=max(joelho,meio.y)
   }
   for(const osso of ['Neck','Hips','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand']){
    meio.setFromMatrixPosition(d.all[osso].matrixWorld).sub(cam.position)
    const raio=osso==='Hips'||osso==='Neck'?.31:.176
    limiteRei=min(limiteRei,(meio.dot(saida)-raio)/-meio.dot(angulo))
   }
  }
  function ponto(v,angle,h){
   const s=sin(angle),c=cos(angle),dobra=sin(h*PI)
   if(!lance||devolvendo){
    const i=min(H-1,Math.floor(h*H))
    v.copy(eixo[i]).lerp(eixo[i+1],h*H-i)
    v.x+=.065*c*h-dobra*p.dir*.02*cos(angle*3)
    v.y=max(.045,v.y+.029*h*c+.037*sin(t*4+angle*3)*h)
    v.z+=.077*s*h
    if(!lance)return
   }else{
    v.copy(b1).lerp(gather,h)
    v.x+=.065*c*h-dobra*p.dir*(.046+.02*cos(angle*3))
    v.y=max(.045,v.y+.029*h*c+.037*sin(t*4+angle*3)*h)
    v.z+=.077*s*h+dobra*.09
    if(leque){
     v.x+=p.dir*leque*(.16*c*h-.1*dobra)
     v.y+=leque*.118*s*h
    }
   }
   if(lance&&f>0){
    if(livre){
     v.lerp(lance.ponto(aux,angle,h),f)
     v.z+=(devolvendo?.65:.27)*lance.arco
     v.y+=(devolvendo?-.29:.05)*lance.arco
     if(lancando){
      meio.subVectors(v,cam.position)
      const d=meio.dot(saida)+limite*meio.dot(angulo)
      if(d<.12)v.addScaledVector(saida,.12*Math.exp((d-.12)/.12)-d)
     }
     return
    }
    v.lerp(rede.ponto(aux,angle,h),lance.abre)
    if(!devolvendo)v.addScaledVector(caminho,transito)
    if(soltar){
     const sobe=erguida*4*f*(1-f)
     v.y+=.34*sobe
     if(cast)v.addScaledVector(saida,soltar*(1-erguida)*(.21+.069*h))
     // Distância à tangente de visão que passa pela ponta mais
     // avançada, inclusive quando a câmera gira no especial.
     meio.subVectors(v,cam.position)
     const d=meio.dot(saida)+limite*meio.dot(angulo)-.056
     const margem=supergolpe?.58:.18
     if(d<margem)v.addScaledVector(saida,soltar*(1-erguida)*(margem*Math.exp((d-margem)/margem)-d))
    }
    if(freio){
     meio.subVectors(v,cam.position)
     const espaco=-meio.dot(angulo)*limiteRei-meio.dot(saida)
     if(espaco<.32){
      const recuo=freio*(.32*Math.exp((espaco-.32)/.32)-espaco)
      v.addScaledVector(saida,-recuo)
      v.addScaledVector(angulo,.48*recuo)
      // Ao erguer o joelho, o rival encurta também a queda do chumbo.
      const baixo=joelho+.27-v.y
      if(baixo>0)v.y+=baixo*ease(recuo/.22)*.91
     }
    }
    v.y=max(v.y,.045)
   }
  }
  // O feixe passa pela mão, tanto ao armar quanto ao recolher a rede.
  const caminho=right.clone().sub(b1).multiplyScalar(.43)
  caminho.z+=.22
  caminho.x+=p.dir*.17
  center.addScaledVector(caminho,transito)
  const aux=V()
  if(!recupera){fase=lance?.fase??0;amarra=supergolpe?0:(lance?.fecha??0)*H*.5}
  // Separar a translação do arremesso da deformação do pano.
  // Um anel intermediário dá a direção comum às duas famílias de fios.
  const voando=(livre||cast&&p.t<17||star&&p.t>=54)&&abertura>0&&f>0
  if(f>0&&!livre&&!recupera)guarda.atualizar(p,lance?.fecha,recupera,erguida)
  avanco.set(0,0,0)
  if(recupera){
   // Mesmo solta por um golpe, a rede tem de chegar inteira à mão.
   // Transportar o conjunto antes de limitar a contração de cada fio.
   for(let i=0;i<2*N;i++)avanco.sub(curvas[i][H/2])
   avanco.divideScalar(2*N).add(eixo[H/2]).multiplyScalar(1-recupera/abertura)
   avanco.clampLength(0,.64*max(0,dt))
  }else if(voando){
   for(let i=0;i<2*N;i++){
    ponto(prev,Math.floor(i/2)*2*PI/N-(i%2?1:-1)*PI*(.36-.16*erguida)+fase,.5)
    if(cast&&!livre)guarda.projetar(prev,.012,p)
    avanco.add(prev).sub(curvas[i][H/2])
   }
   avanco.divideScalar(2*N).clampLength(0,(livre||star?.72:.62-.46*ease((p.t-14)/3))*max(0,dt))
  }
  const curso=(voando?.208:recupera?.231:.272)*max(0,min(dt,3))
  function seguir(v,antigo,passo,delta,raio){
   if(abertura>0){
    antigo.add(delta)
    const d=v.distanceToSquared(antigo)
    if(d>passo*passo){
     v.lerp(antigo,1-passo/Math.sqrt(d))
     if(raio&&dt>0&&!livre&&!recupera){
      meio.copy(v)
      guarda.projetar(v,raio,p)
      v.sub(meio).clampLength(0,.115).add(meio)
      v.sub(antigo).clampLength(0,voando?.232:supergolpe?.272:.294).add(antigo)
     }
    }
    v.y=max(.036,v.y)
   }
   antigo.copy(v)
  }
  function manter(i,k,v){
   const antigo=curvas[i][k]
   if(recupera>0){
    const peso=recupera/abertura
    v.lerp(antigo,peso).addScaledVector(deslocamento,peso*(cancelou?0:.09))
    v.y=max(v.y,.045)
   }
   const vel=velocidades[i][k]
   inicio.copy(antigo)
   seguir(v,antigo,curso,avanco,f>0?(i===2*N||k===H?.052:.012):0)
   if(abertura>0&&dt===1){
    // A chumbada perde velocidade antes de inverter o sentido.
    const passo=meio.subVectors(v,inicio)
    if(vel.lengthSq()>.25**2&&passo.lengthSq()>.255**2&&passo.dot(vel)<-.25*vel.length()){
     v.copy(inicio).add(passo.setLength(.255))
     antigo.copy(v)
    }
   }
   if(!abertura)vel.set(0,0,0)
   else if(dt!==0)vel.subVectors(v,inicio)
  }
  // A barra é a autoridade para o último nó das duas famílias de fios.
  for(let i=0;i<=56;i++){
   const v=pts[i]
   ponto(v,2*PI*i/56+fase,1)
   if(f>0){
    if(!livre&&!recupera)guarda.projetar(v,.052,p)
    manter(2*N,i,v)
   }
  }
  if(corrigir)volumes.ajustar(pts,56)
  pts[56].copy(pts[0])
  for(let i=0;i<=56;i++){
   const v=pts[i]
   curvas[2*N][i].copy(v)
   if(!(i%2)&&i<56){
    const peso=.55+(supergolpe?.9:.64)*f*(1-.3*(lance?.fecha??0))
    mat.makeScale(peso,peso*1.21,peso);mat.setPosition(v);sink.setMatrixAt(i/2,mat)
   }
  }
  aro.curva(0,pts,.012+(supergolpe?.010:.007)*f);sink.count=28;sink.instanceMatrix.needsUpdate=true
  malha.mesh.visible=corda.mesh.visible=f>0;dobras.mesh.visible=f<(recupera?.12:.19)
  if(malha.mesh.visible){
   for(let i=0;i<N*2;i++){
    for(let k=0;k<=H;k++){
     const h=k/H
     ponto(pts[k],Math.floor(i/2)*2*PI/N+(i%2?1:-1)*(h-1)*PI*(.72-.32*erguida)+fase,h)
    }
    if(lance?.fecha){
     // Alisa as mudanças de apoio sem deslocar a boca nem a coroa.
     for(let rodada=0;rodada<3;rodada++){
      prev.copy(pts[0])
      for(let k=1;k<H;k++){
       meio.copy(pts[k])
       pts[k].lerp(prev.lerp(pts[k+1],.5),.53*lance.fecha)
       prev.copy(meio)
      }
     }
    }
    for(let k=0;k<=H;k++){
     if(!livre&&!recupera)guarda.projetar(pts[k],k===H?.052:.012,p)
    }
    // A projeção pode separar vizinhos sobre dois apoios opostos.
    // Redistribuir o fio sem mover o nó comum nem os nós da boca.
    for(let passo=0;passo<8&&!recupera&&!livre;passo++){
     let mudou=false
     for(let k=1;k<H;k++){
      if(pts[k].distanceToSquared(pts[k-1])<.0081&&pts[k].distanceToSquared(pts[k+1])<.0081)continue
      pts[k].lerpVectors(pts[k-1],pts[k+1],.5)
      guarda.projetar(pts[k],.012,p)
      mudou=true
     }
     if(!mudou)break
    }
    for(let k=0;k<H;k++)manter(i,k,pts[k])
    pts[H].copy(curvas[2*N][4*Math.floor(i/2)])
    if(i)pts[0].copy(curvas[0][0])
    volumes.ajustar(pts,H,true)
    for(let k=0;k<=H;k++)curvas[i][k].copy(pts[k])
    if(i===4){
     const pos=amarra,k=Math.floor(pos)
     no.copy(pts[k]).lerp(pts[k+1],pos-k)
    }
    malha.curva(i,pts,(supergolpe?.0069:.00645)*(.72+.28*ease(f/.34)))
   }
   // O cabo acompanha o giro com um pequeno atraso. A barriga
   // passa por fora da têmpora antes da extensão dos braços.
   const giro=star?.172*ease((p.t-45)/4)*ease((51-p.t)/1.3):0
   // Distribuir mais amostras junto ao punho antes da primeira
   // remada. A linha fica reta, com o nó de pega já perto dos dedos.
   const pega=lancando&&supergolpe?.94*ease((p.t-7)/6):0
   for(let k=0;k<=H;k++){
    const h=k/H
    pts[k].copy(right).lerp(no,h+pega*(max(0,(h-.65)/.35)-h))
    if(giro)pts[k].addScaledVector(saida,-giro*sin(PI*k/H))
    if(!lancando)pts[k].y=max(.036,pts[k].y-sin(PI*k/H)*(lance?.folga??.105))
   }
   if(star&&p.t<55)remada(pts,H,pegaE,pegaD,no,p,.8,prev)
   if(supergolpe&&p.t>16&&p.t<65)remada(pts,H,pegaE,pegaD,no,p,1,prev)
   const uma=Math.round(H*.23),outra=Math.round(H*.65)
   punhoE.copy(pts[uma]);punhoD.copy(pts[outra])
   // O último nó pertence à malha. Interpolar a ponta livre e as
   // voltas entre os dedos sem deslocar os pontos de pega.
   for(let i=0;i<H;i++){
    transporte.copy(avanco).multiplyScalar(i/H)
    if(voando||recupera)transporte.addScaledVector(deslocamento,1-i/H)
    else if(supergolpe&&p.t>18&&p.t<60)transporte.addScaledVector(deslocamento,.68*(1-i/H))
    if(lancando)cabo[i].copy(pts[i])
    else if(recupera&&i===0)cabo[i].copy(right)
    else if(supergolpe&&p.t>=55&&i===Math.round(H*.65))cabo[i].copy(pts[i])
    else{
     // O meio do cabo conserva a inércia no primeiro instante da interrupção.
     if(cancelou){
      const peso=.28*sin(PI*i/H)
      transporte.multiplyScalar(1-peso)
      pts[i].lerp(meio.copy(cabo[i]).add(transporte),peso)
     }
     seguir(pts[i],cabo[i],voando&&dt>0?.22:max(curso,dt>0?.3:0),transporte)
    }
   }
   cabo[H].copy(no)
   // O tronco recua mais rápido que o atraso da corda. Levar os dois
   // trechos presos até as palmas e repartir a diferença entre eles.
   if(supergolpe&&p.t>16){
    meio.subVectors(punhoE,cabo[uma]);transporte.subVectors(punhoD,cabo[outra])
    for(let i=0;i<H;i++){
     const u=min(1,max(0,(i-uma)/(outra-uma))),w=min(1,(H-i)/(H-outra))
     cabo[i].addScaledVector(meio,1-u).addScaledVector(transporte,u*w)
    }
    // Na volta a rede corre mais que o atraso da linha. O trecho da
    // frente fica reto e a ponta solta entra pela mão direita.
    const volta=ease((p.t-54)/3),junta=.97*ease((p.t-56)/5)
    if(volta)for(let i=0;i<H;i++){
     if(i>outra)cabo[i].lerp(meio.lerpVectors(punhoD,no,(i-outra)/(H-outra)),volta)
     else cabo[i].lerp(punhoD,junta)
    }
   }
   // A linha ganha a tangente dos dedos antes do trecho esticado.
   if(dt>0&&supergolpe&&p.t>=16&&p.t<61){
    for(let i=18;i<21;i++)cabo[i].lerp(meio.lerpVectors(cabo[i-1],cabo[i+1],.5),.7)
   }
   for(let i=0;i<=3*H;i++){
    if(i%3===0)fio[i].copy(cabo[i/3])
    else arco.getPoint(i/(3*H),fio[i])
   }
   corda.curva(0,fio,(supergolpe?.016:.012)*(.6+.4*ease(f/.19)))
  }
  laco.mesh.visible=f<.27
  // As voltas do feixe continuam presas aos mesmos fios ao cancelar
  // para outro golpe. A amarra só aparece à medida que a malha se junta.
  function dobra(v,angle,h){
   ponto(v,angle,h)
   if(recupera>0){
    const q=((angle-fase)/(2*PI)%1+1)%1*N
    const linha=Math.floor(q),alt=Math.round(h*H)
    v.copy(curvas[2*linha][alt]).lerp(curvas[2*((linha+1)%N)][alt],q-linha)
   }
  }
  if(laco.mesh.visible)for(let i=0;i<3;i++){
   let h=.275+i*.029
   for(let k=0;k<=H;k++){
    const ang=k*2*PI/H
    dobra(pts[k],ang,h)
    pts[k].x+=cos(ang)*.036*(1-f)
    pts[k].y-=cos(ang)*.018*p.dir
    pts[k].z+=(sin(ang)*.049+.028)*(1-f)
   }
   laco.curva(i,pts,.009*(1-ease(f/.27)))
  }
  if(dobras.mesh.visible)for(let i=0;i<7;i++){
   for(let k=0;k<=H;k++){
    let h=k/H,subir=h>.5
    dobra(pts[k],i*PI/3.5+sin(h*PI)*.53,1-abs(h*2-1))
    pts[k].x+=p.dir*(subir?.04:-.038)*sin(h*PI*2)**2*(1-f)
    pts[k].z+=(subir?.03:.07)*sin(h*PI*2)**2*(1-f)
    pts[k].y-=.009*i*sin(h*PI)
   }
   if(corrigir)volumes.ajustar(pts,H)
   dobras.curva(i,pts,.012*(1-ease(f/.19)))
  }
  abertura=f;origem.copy(right)
  return {noRede:f?no:peak,centro:center,raio:r,top,left,right,pose,erguida,franzir:lance?.franzir??0}
 }
}
