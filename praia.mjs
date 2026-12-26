import * as T from 'three'
import {detalhar} from './subdividir.mjs'
import {ruidoGLSL,relevo,verniz} from './textura.mjs'
import {orla} from './orla.mjs'
const V=(...a)=>new T.Vector3(...a),{sin,cos,min,max,PI,abs}=Math

function horizonte(scene,ceu,morro,t){
 // A cúpula acompanha a posição da câmera. O azimute do sol permanece fixo.
 ceu.wrapS=T.MirroredRepeatWrapping
 const sky=new T.Mesh(new T.SphereGeometry(120,60,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{ceu:{value:ceu},t},
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  ${ruidoGLSL}
  varying vec3 ray;uniform sampler2D ceu;uniform float t;
  void main(){
   vec3 r=normalize(ray);
   float x=atan(r.x,-r.z),y=asin(r.y);
   vec2 d=vec2(x+.388,y-.094);
   float a=atan(d.y,d.x);
   float l=length(d);
   float u=.103+d.x*.62;
   float u2=u<.5?.24-u*.57:.82-(u-.93)*.58;
   float v=.209+d.y*1.29;
   u+=.007*sin(.13*t+v*4.)*smoothstep(.05,.23,l);
   vec3 c=texture2D(ceu,vec2(u,v),.75).rgb;
   float lado=1.-smoothstep(-.087,.063,u)+smoothstep(.87,.994,u);
   if(lado>.0){
    vec3 lateral=texture2D(ceu,vec2(u2,min(.98,v+.025+.026*sin(u*8.))),.75).rgb;
    c=mix(c,lateral,lado);
   }
   float algodao=camadas(vec2(x*11.-.032*t,y*24.));
   c+=vec3(.19,.102,.058)*algodao*smoothstep(.027,.14,l);
   float bruma=1.-smoothstep(.0,.16,y);
   c=mix(c,vec3(1.,.67,.52),bruma*.29);

   float feixe=pow(max(0.,cos(8.*a+.2*sin(t*.21))),3.);
   c+=vec3(1.,.61,.21)*(.37*exp(-7.*l)+.061*feixe*exp(-5.*l));
   c=mix(c,vec3(1.,1.,.94),1.-smoothstep(.019,.021,l));
   gl_FragColor=vec4(min(c,vec3(1.)),1.+3.5*(1.-smoothstep(.019,.021,l)));
  }`}))
 sky.renderOrder=10;scene.add(sky)
 const coast=new T.Group();coast.add(morro);morro.rotation.y=-PI/2
 const bb=new T.Box3().setFromObject(morro),v=bb.getSize(V()),c=bb.getCenter(V())
 morro.position.sub(c);morro.position.y+=v.y/2
 coast.scale.set(15.6/v.x,4.07/v.y,7/v.z);coast.position.set(.24,-.08,-18.35)
 morro.traverse(o=>{
  if(!o.isMesh)return
  o.geometry=detalhar(o.geometry)
  const tex=o.material.map;tex.colorSpace=T.NoColorSpace
  o.material=new T.ShaderMaterial({uniforms:{tex:{value:tex}},side:T.DoubleSide,
   vertexShader:`varying vec2 st;varying vec3 n;void main(){st=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`${ruidoGLSL}
   uniform sampler2D tex;varying vec2 st;varying vec3 n;
    void main(){
     vec3 c=texture2D(tex,st,1.42).rgb;
     c*=1.+.33*camadas(st*63.);
     vec3 N=inverseTransformDirection(normalize(n),viewMatrix);
     float l=smoothstep(-.1,.54,dot(N,vec3(-.7,.6,-.35)));
     c=mix(c*vec3(.62,.71,.89)+vec3(.035,.045,.135),c*vec3(1.,.88,.79),l);
     gl_FragColor=vec4(mix(c,vec3(.84,.67,.73),.305),1.);
    }`.replace('uniform sampler2D','#include <common>\nuniform sampler2D')})
 })
 scene.add(coast)
 return sky
}

function textura(){
 // Ruído periódico, pré-calculado. Os canais têm escalas distintas para as
 // ondulações, os grãos próximos e os filetes de espuma.
 let seed=223
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const N=512,pix=new Uint8Array(N*N*4)
 for(let [k,m] of [32,128,512,64].entries()){
  const s=Float32Array.from({length:m*m},rand)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const x=i*m/N,y=j*m/N,a=x|0,b=y|0,u=x-a,v=y-b
   const c=(a+1)%m,d=(b+1)%m
   pix[(j*N+i)*4+k]=255*((1-v)*((1-u)*s[b*m+a]+u*s[b*m+c])+v*((1-u)*s[d*m+a]+u*s[d*m+c]))
  }
 }
 const tex=new T.DataTexture(pix,N,N)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
function solo(scene,t,shadow,ruido){
 const mat=new T.ShaderMaterial({uniforms:{t,relevo,reflexoPlano:shadow.espelho.mapa,projetar:shadow.espelho.projecao,sombra:{value:shadow.map},fixas:{value:shadow.fixas},grao:{value:ruido}},vertexShader:`
 varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`
 ${ruidoGLSL}${verniz}
 uniform sampler2D reflexoPlano;uniform mat4 projetar;
 uniform float t;uniform sampler2D relevo,sombra,fixas,grao;varying vec3 p;
 void main(){
 vec2 q=p.xz;float D=-q.y;
 float dunas=camadas(vec2(.87*q.x+.34*D,1.32*D-.24*q.x));
 vec4 g=texture2D(grao,q*vec2(.064,.134)+.031*dunas);
 vec4 fino=texture2D(grao,q*vec2(.3,.42));
 float luz=q.x-cameraPosition.x+.409*(cameraPosition.z+D);
 float sol=exp(-abs(luz)*1.33);
 float xb=2.56-.126*(D-9.)*(D-9.);
 float edge=mix(D-4.25-q.x*.38,(xb-q.x)*.7,smoothstep(1.,6.,D));
 edge=min(edge,12.32-D+max(0.,-q.x-2.)*.69);
 edge=max(edge,(-q.x-9.94)*.82+(D-19.)*.36);
 edge=min(edge,D-1.88);
 float faixa=edge+.072*sin(q.x*4.5+t)+.21*sin(t*1.42+q.x*.67)+.14*g.r+.045*g.g;
 // A crista larga acompanha o vento. O grão se dissolve antes da espuma.
 float perto=1.-smoothstep(.2,3.85,D);
 float onda=sin(2.5*dunas+10.2*D+q.x*2.8+sin(q.x*2.8+D*2.)+.71*g.r);
 float alturaOndas=onda*.5+.63*g.r+.43*g.g;
 vec3 sand=mix(vec3(.70,.396,.323),vec3(1.,.785,.505),.35+.172*alturaOndas+.27*fino.r);
 sand+=vec3(.08,.067,.037)*(smoothstep(.76,.86,g.a)-smoothstep(.61,.85,1.-g.a));
 sand+=perto*(.07*(fino.b-.5)+.052*(fino.g-.5));
 sand-=perto*vec3(.17,.135,.103)*step(.875,fino.g);
 sand+=perto*vec3(.17,.14,.095)*step(.825,fino.b);
 sand=mix(sand,vec3(.60,.408,.44)+g.r*.069,.81*smoothstep(-1.1,-.74,edge+.34*g.r));
 sand=mix(sand,vec3(.97,.674,.49),.43*smoothstep(-.62,.0,faixa));
 sand+=vec3(.12,.088,.063)*(dunas+.07*smoothstep(.62,.89,onda));
 vec2 areiaN=texture2D(relevo,q*vec2(.24,.22)+dunas*.027).xy*2.-1.;
 sand+=perto*vec3(.058,.05,.032)*dot(areiaN,vec2(-.43,-.85));
 vec3 viz=normalize(cameraPosition-p);
 // A faixa de maré é o único trecho de areia com lâmina de água.
 float molhada=smoothstep(-.47,-.32,faixa+.085*g.g);
 vec3 superficie=normalize(vec3(.14*areiaN.x,1.,.16*areiaN.y));
 sand=cobrir(sand,mat3(viewMatrix)*superficie,mat3(viewMatrix)*viz,.53*molhada);
 vec3 color=sand;
 float emissao=0.,faceAgua=1.;
 if(faixa>-.63){
  vec4 agua=texture2D(grao,vec2(q.x*.061,(D-t*.113)*.251));
  vec2 marN=texture2D(relevo,vec2(q.x*.088,(D-t*.12)*.43)).xy*2.-1.;
  float nervura=camadas(vec2(q.x*2.7+sin(t*.6),D*11.+t*1.2));
  float k=agua.r*.74+.46*agua.a+.39*nervura;
  float onda2=sin(faixa*3.64+t*2.24+g.r*1.4+agua.r*.75);
  vec3 sea=mix(vec3(.036,.27,.46),vec3(.116,.75,.79),clamp(.79-max(faixa,D*.29)*.074+k*.34,0.,1.));
  sea+=vec3(.084,.1,.08)*(onda2+.36*g.r);
  sea+=vec3(.41,.28,.15)*smoothstep(.77,1.,k);
  sea+=vec3(.05,.116,.132)*marN.y+vec3(.31,.34,.24)*smoothstep(.61,.73,marN.y-.2*marN.x);
  vec4 plano=projetar*vec4(p.x,0.,p.z,1.);
  vec2 reflexoUV=.5+.5*plano.xy/plano.w;
  vec2 desvio=marN*vec2(.002,.005)+vec2(.001*nervura,.002*onda2);
  vec4 imagem=texture2D(reflexoPlano,reflexoUV+desvio);
  // O casco e a vela escrevem opacidade menor que o céu no espelho.
  // Conservar a silhueta refletida, filtrando o vermelho pela água.
  float objeto=1.-smoothstep(.88,.996,imagem.a);
  float valor=dot(imagem.rgb,vec3(.24,.64,.12));
  vec3 tingida=mix(sea*(.13+1.21*valor),imagem.rgb*vec3(.62,.94,1.),.14+.77*objeto);
  vec3 normalMar=normalize(vec3(.041*marN.x,1.,.053*marN.y));
  float fresnel=.02+.98*pow(1.-clamp(dot(normalMar,viz),0.,1.),5.);
  float distante=smoothstep(4.2,12.,D);
  float frente=faixa+.159*nervura+.14*dunas+.08*sin(21.*faixa+q.x+t)+.084*k+.068*fino.r;
  // As três faces da onda interrompem o casco refletido. A espuma
  // é o limite da imagem, mesmo onde o sol ainda lustra a areia.
  float ciclo=fract((D+.053*sin(q.x*3.4+t)+.041*g.r)*1.26-t*.19);
  float faixaLuz=smoothstep(.04,.1,ciclo)*(1.-smoothstep(.63,.7,ciclo));
  float aguaViva=smoothstep(.08,.17,frente);
  // A sombra da vela também se parte sobre as ondas.
  faceAgua=mix(1.,.18+.73*faixaLuz,smoothstep(-.19,.04,frente));
  faceAgua*=1.-.85*(1.-smoothstep(.045,.18,abs(frente)));
  vec3 bloco=floor(tingida*6.+.5)/6.;
  tingida=mix(tingida,bloco,objeto*.86);
  float peso=.09+.62*distante+1.13*objeto*faixaLuz*(1.-.72*distante);
  sea=mix(sea,tingida,aguaViva*fresnel*peso);
  color=mix(sand,sea,smoothstep(-.14,1.04,faixa));
  float espuma=1.-smoothstep(.041,.125,abs(frente));
  float crista=sin(frente*5.6+t*2.9+agua.a*.45+g.r*.64);
  espuma+=.72*smoothstep(.91,1.,crista)*smoothstep(.20,.76,agua.r+agua.g*.45)*smoothstep(.02,.4,frente);
  espuma+=smoothstep(.03,.2,frente)*smoothstep(.73,.97,.42*onda2+.46*k+.21*agua.g);
  espuma+=.72*step(.81,agua.g)*smoothstep(.01,.57,frente);
  espuma+=.23*smoothstep(.32,.44,nervura+.13*agua.a)*smoothstep(.12,.5,frente);
  color=mix(color,vec3(.995,.936,.839),clamp(espuma,0.,1.));
  float reflexo=exp(-abs(luz)*(.44+.87*k));
  emissao=.98*reflexo*smoothstep(.56,.77,agua.a+.27*agua.g)*smoothstep(0.,.3,faixa);
  color+=vec3(1.,.67,.305)*reflexo*(.23+.71*smoothstep(.53,.78,agua.a+.27*agua.g));
  color=mix(color,vec3(.94,.62,.58),smoothstep(12.,59.,D)*.78);
 }
 color+=vec3(.125,.081,.021)*sol;
 vec2 uv=vec2(.5+q.x/24.,.5-(q.y+1.5)/12.);
 float mask=0.,contato=0.;
 if(max(abs(uv.x-.5),abs(uv.y-.5))<.5){
  vec2 movel=texture2D(sombra,uv).gb;
  vec2 alturas=vec2(texture2D(fixas,uv).b,movel.y);
  vec2 raio=.00055+min(alturas,vec2(.5))*.015;
  vec2 passo=vec2(.0013,.0026);
  // Mesma variância do filtro 3 × 3, com quatro leituras e o centro já lido.
  contato=movel.x/9.;
  for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)
   contato+=texture2D(sombra,uv+.866*passo*vec2(i,j)).g*(2./9.);
  float oclusao=0.;
  for(int i=0;i<6;i++){
   float a=1.0472*float(i);
   vec2 ponto=uv+vec2(cos(a),sin(a))*passo*3.1;
   vec2 offset=vec2(cos(a),sin(a)*2.)*(.44+.1*float(i));
   mask+=max(texture2D(fixas,uv+offset*raio.x).r,texture2D(sombra,uv+offset*raio.y).r)/6.;
   oclusao+=max(texture2D(sombra,ponto).g,texture2D(fixas,ponto).g)/6.;
  }
  mask*=faceAgua;
  contato*=faceAgua;
  color*=mix(vec3(1.),vec3(.68,.52,.64),oclusao*faceAgua);
  mask*=1.-smoothstep(.46,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
 }
 color=mix(color,color*vec3(.48,.47,.65)+vec3(.044,.052,.14),mask*.91);
 color=mix(color,color*vec3(.44,.32,.54)+vec3(.025,.012,.04),.9*contato);
 color*=1.-.23*smoothstep(.7,2.34,q.y);
 gl_FragColor=vec4(min(color,vec3(1.)),smoothstep(1.,7.,D)+emissao);
 }`})
 const geo=new T.PlaneGeometry(320,320,114,100)
 geo.rotateX(-PI/2)
 const v=geo.attributes.position
 for(let i=0;i<v.count;i++){
  // Concentra os vértices na faixa jogável.
  const a=v.getX(i)/160,b=v.getZ(i)/160,x=a*(10+150*a*a),z=b*(8+152*b*b)
  v.setXYZ(i,x,.009*sin(x*3+z*9)*cos(x*2-z*4)*max(0,1-abs(z)/4),z)
 }
 const floor=new T.Mesh(geo,mat);floor.layers.set(2);floor.position.y=-.013;scene.add(floor)
}

function rastros(scene,a,b){
 const MAX=64
 const geo=new T.PlaneGeometry(1,1);geo.rotateX(-PI/2)
 const info=new T.InstancedBufferAttribute(new Float32Array(MAX*2),2);geo.setAttribute('dados',info)
 const marcas=new T.InstancedMesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`attribute vec2 dados;varying vec2 st,m;void main(){m=dados;st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st,m;
  void main(){
   vec2 q=st-.5;
   float r=length(q*vec2(2.4,2.95));
   if(m.y>1.5){
    // O fundo cede, a crista se desfaz em pequenos montes. O eixo de luz
    // é o mesmo para a depressão e para os grumos sobre a areia.
    vec2 p=q*vec2(2.33,2.5);
    vec2 sol=normalize(vec2(-.56,1.));
    float ang=atan(p.y,p.x);
    float d=length(p)+.052*sin(3.*ang)+.025*sin(7.*ang+cos(4.*ang));
    float sulco=1.-smoothstep(.03,1.03,d);
    float crista=smoothstep(.56,.8,d)*(1.-smoothstep(.8,1.01,d));
    float luz=dot(p,sol);
    vec3 terra=mix(vec3(.49,.234,.204),vec3(.67,.392,.27),smoothstep(.07,.73,d));
    terra+=.026*sin(q.y*70.+sin(q.x*34.));
    terra=mix(terra,vec3(1.,.835,.566),smoothstep(.06,.76,luz)*crista);
    terra-=vec3(.2,.16,.062)*crista*smoothstep(.06,.76,-luz);
    float alpha=.56*sulco+.29*crista*abs(luz);
    for(int i=0;i<9;i++){
     float a=float(i)*2.4;
     vec2 v=p-(.89+.087*cos(a*4.))*vec2(cos(a),sin(a));
     vec2 b=v*vec2(5.3+1.5*sin(a*7.),7.8+2.*cos(a*9.));
     float monte=1.-smoothstep(.31,1.,length(b));
     terra=mix(terra,mix(vec3(.52,.279,.225),vec3(1.,.819,.56),smoothstep(-.32,.42,dot(b,sol))),monte);
     alpha=max(alpha,.55*monte);
    }
    gl_FragColor=vec4(terra,m.x*alpha);
    return;
   }
   float luz=clamp(.5+.78*q.y-.32*q.x,0.,1.);
   if(m.y<.5){
    // Calcanhar, arco, planta e dedos, com o hálux na borda interna.
    q.y*=m.y<-.5?-1.:1.;
    r=min(length((q-vec2(.136,.005))*vec2(5.5,2.68)),length((q+vec2(.243,0.))*vec2(6.7,3.6)));
    r=min(r,length((q+vec2(.062,.133))*vec2(5.1,5.)));
    for(int i=0;i<5;i++){
     float f=float(i),y=.263-.136*f;
     r=min(r,length((q-vec2(.364-.006*f*f,y))*vec2(16.+f,12.+1.31*f)));
    }
   }else if(m.y<1.25){
    r+=.09*sin(15.*q.x+q.y*17.);
   }else{
    // Bota com biqueira larga, cintura côncava e salto quadrado.
    vec2 p=abs(q+vec2(.26,0.))-vec2(.086,.21);
    r=min(length(max(p,0.))/.077,length((q-vec2(.135,0.))*vec2(3.52,2.85)));
    r=min(r,length((q+vec2(.052,-.038))*vec2(4.,4.65)));
   }
   vec3 c=mix(vec3(.312,.136,.183),vec3(.984,.741,.436),smoothstep(.38,.72,luz));
   gl_FragColor=vec4(c,m.x*(1.-smoothstep(.52,1.16,r)));
  }`}),MAX)
 marcas.frustumCulled=false;marcas.count=1;scene.add(marcas)
 const poeira=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),420)
 poeira.frustumCulled=false;poeira.count=1;scene.add(poeira)
 // Pequenas rajadas de pó com borda quebrada. O tempo e a abertura seguem
 // o mesmo evento dos grãos, mas a nuvem perde opacidade antes de assentar.
 const poGeo=new T.PlaneGeometry(1,1)
 const estado=new T.InstancedBufferAttribute(new Float32Array(72*2),2)
 poGeo.setAttribute('estado',estado)
 const po=new T.InstancedMesh(poGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 st,v;attribute vec2 estado;
    void main(){st=uv;v=estado;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st,v;
   void main(){
    vec2 p=st-.5;
    float d=length(p)+.045*sin(26.*p.y+v.x+cos(16.*p.x))+.035*sin(33.*p.x+4.*p.y+v.x);
    float a=(1.-smoothstep(.24,.46,d))*v.y;
    vec3 c=mix(vec3(.74,.381,.22),vec3(1.,.834,.536),smoothstep(-.25,.16,p.y-p.x*.33));
    if(d>.35&&p.y>.06)c=vec3(1.,.926,.713);
    gl_FragColor=vec4(c,a);
   }`}),72)
 po.frustumCulled=false;po.count=1;scene.add(po)
 const carimbo=new T.Object3D(),cor=[0xffda86,0xbc6948,0xffedb6,0xa25643].map(v=>new T.Color(v))
 for(let i=0;i<420;i++)poeira.setColorAt(i,cor[i%4])
 let anterior=-1,lista=[],passos=[],partida
 function marca(t,x,z,ang,forca,tipo,dir){
  lista.push({t,x,z,ang,forca,tipo,dir})
  if(lista.length>MAX)lista.shift()
 }
 return game=>{
  const t=game.tick
  if(game!==partida||t<anterior){partida=game;lista=[];passos=[];anterior=-1}
  if(t===anterior)return
  let i=0
  for(const [ator,p] of [[a,game.j],[b,game.d]])for(const lado of ['Right','Left']){
   const pe=ator.all[lado+'Foot'].getWorldPosition(V()),ponta=ator.all[lado+'ToeBase'].getWorldPosition(V())
   const x=(pe.x+ponta.x)*.5,z=(pe.z+ponta.z)*.5
   const noChao=min(pe.y-.125,ponta.y-.06)<.038
   const prev=passos[i]
   if(noChao&&(!prev||(!prev.noChao&&t-prev.t>7)||abs(x-prev.x)>.41)){
    const forca=prev?min(.62,abs(p.v)*.045+(!prev.noChao?.21:0)):0
    marca(t,x,z,Math.atan2(pe.z-ponta.z,ponta.x-pe.x)+.093*sin(t*7+i),forca,ator===b?1.4:lado==='Left'?-1:0,-Math.sign(p.v||p.dir))
    passos[i]={noChao,x,t}
   }else if(!noChao&&prev)prev.noChao=false
   i++
  }
  for(const f of game.fx||[]){
   if(f.n<=anterior||!['areia','queda','impacto','quique','contra','super'].includes(f.tipo))continue
   const k=(f.forca||1)*(f.tipo==='impacto'?.6:1)
   if(f.tipo==='queda'){
    const alvo=abs(game.j.x-f.x)<abs(game.d.x-f.x)?a:b
    const quadril=alvo.all.Hips.getWorldPosition(V())
    marca(f.n,quadril.x,quadril.z,0,k,2,f.dir||1)
   }else marca(f.n,(f.x-900)/170,.08,0,k,1,f.dir||1)
  }
  anterior=t;lista=lista.filter(q=>t-q.t<(q.tipo===2?263:142))
  let num=0,j=0,m=0
  for(let q of lista){
   const h=t-q.t
   carimbo.position.set(q.x,-.002,q.z);carimbo.rotation.y=q.ang
   carimbo.scale.set(q.tipo===2?1.93:q.tipo===1?.78*q.forca:q.tipo>1?.435:.375,1,q.tipo===2?1.21:q.tipo===1?.49*q.forca:.208)
   carimbo.updateMatrix();marcas.setMatrixAt(j,carimbo.matrix)
   info.setXY(j++,q.tipo===2?.79*min(1,(263-h)/113):(.205+.118*q.forca+.037*cos(q.t))*min(1,(142-h)/89),q.tipo)
   if(h>34||q.forca<.1)continue
   const k=q.forca
   if(k>.22)for(let i=0;i<6&&m<72;i++){
    const a=h/(20+i*2.5)
    if(a>=1)continue
    const l=(i%2?1:-1),w=(.12+.28*a)*k
    carimbo.rotation.set(0,.21*sin(i*3),l*(.23+.15*i))
    carimbo.position.set(q.x+(.055+.59*a)*k*(l*(.41+.12*i)+.25*q.dir),.015+.12*a*k*(1+.13*i),q.z+.19+.048*cos(i*9))
    carimbo.scale.set(w*1.72,w,1)
    carimbo.updateMatrix();po.setMatrixAt(m,carimbo.matrix)
    estado.setXY(m++,i+q.t,.69*min(1,1.4*k)*(1-a)**1.65)
   }
   for(let n=0;n<k*41&&num<420;n++){
    const seed=q.t*1.82+n*13.6,dt=h/60,y=(.46+.8*k+.52*sin(seed*7))*dt-4.6*dt*dt
    if(y<0)continue
    const s=(.0043+.014*(.5+.5*cos(seed*21)))*min(1,(34-h)/14)*(.65+.5*k)
    carimbo.position.set(q.x+(.043+.9*dt)*k*(sin(seed)*1.87+q.dir*.48),.015+y,q.z+(.065+.36*dt)*cos(seed*2))
    carimbo.rotation.set(seed,h*.3,seed+h*.17);carimbo.scale.set(s*1.58,s,s)
    carimbo.updateMatrix();poeira.setMatrixAt(num++,carimbo.matrix)
   }
   carimbo.rotation.set(0,0,0)
  }
  po.count=m;estado.needsUpdate=true;po.instanceMatrix.needsUpdate=true
  marcas.count=j;poeira.count=num;info.needsUpdate=true;marcas.instanceMatrix.needsUpdate=true;poeira.instanceMatrix.needsUpdate=true
 }
}
export function praia(scene,ceu,morro,shadow,a,b){
 const t={value:0},sky=horizonte(scene,ceu,morro,t)
 const ruido=textura()
 solo(scene,t,shadow,ruido)
 const praia=orla(scene,t,ruido)
 for(const obj of [sky,morro.parent,praia.fundo]){
  obj.traverse(o=>{if(o.isMesh)o.layers.set(2)})
 }
 shadow.espelho.ceu=sky
 for(const obj of [sky,morro.parent,praia.fundo])obj.traverse(o=>{if(o.isMesh)o.layers.enable(4)})
 const passos=rastros(scene,a,b)
 return (game,cam)=>{
  t.value=game.tick/60
  sky.position.copy(cam.position)
  praia?.(cam,game);passos(game)
 }
}
