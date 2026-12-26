import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {relevo,verniz} from './textura.mjs'
export function orla(scene,t,grao){
 const {max,min,sin,cos,PI,exp}=Math
 let seed=7123
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const pieces=[]
 function place(g,color,x,y,z,w,h,b,rz=0,ry=0){
  // Os lotes compartilham os vértices de cada peça nos passes
  // de paisagem, reflexo e sombra. Só as faces soltas pedem índices.
  const mesh=g
  if(!mesh.index)mesh.setIndex(Array.from({length:mesh.attributes.position.count},(_,i)=>i))
  mesh.deleteAttribute('uv')
  mesh.scale(w,h,b);mesh.rotateZ(rz);mesh.rotateY(ry);mesh.translate(x,y,z)
  const rgb=new T.Color(color),v=new Float32Array(3*mesh.attributes.position.count)
  for(let i=0;i<v.length;i+=3)rgb.toArray(v,i)
  mesh.setAttribute('color',new T.BufferAttribute(v,3));pieces.push(mesh)
 }
 const palms=(x,y,z,s)=>{
  const tilt=.29*rnd()-.145
  place(new T.CylinderGeometry(.014,.024,1,6),0x7f513b,x,y+s*.48,z,s,s,s,tilt)
  for(let i=0;i<8;i++){
   let a=i*PI/4+.18*rnd(),l=(.32+rnd()*.26)*s,dy=rnd()*.22*s
   const leaf=new T.BufferGeometry,points=[]
   for(let j=0;j<7;j++){
    let v=j/6;points.push(v*l,dy*v+.145*s*sin(PI*v)-.13*s*v*v,0,v*l,dy*v+.145*s*sin(PI*v)-.13*s*v*v-.052*s*sin(PI*v),s*.085*sin(PI*v))
   }
   leaf.setAttribute('position',new T.Float32BufferAttribute(points,3))
   let idx=[];for(let j=0;j<12;j+=2)idx.push(j,j+1,j+2,j+1,j+3,j+2)
   leaf.setIndex(idx);leaf.computeVertexNormals()
   place(leaf,i%2?0x435726:0x6c8722,x-s*sin(tilt),y+s*.95,z,1,1,1,0,a)
  }
 }
 const box=(...a)=>place(new T.BoxGeometry(),...a)
 const pick=arr=>arr[Math.floor(rnd()*arr.length)]
 const green=()=>pick([0x243f2d,0x425d20,0x798b24,0x32573d,0x436712,0x597a20])
 const house=(x,y,z,s)=>{
  const w=s*(1.02+rnd()*.57),h=s*(.6+rnd()*.46),frente=z+.43*s
  const reboco=pick([0xc27c66,0xe6be91,0xd69a6f,0xbd9d8d,0x928194])
  box(reboco,x,y+h*.5-.13,z,w,h+.26,.85*s)
  const c=pick([0x773d42,0x9c4937,0x673649,0x723941])
  const g=new T.CylinderGeometry(1,1,1,3,1,false)
  g.rotateX(PI/2);g.rotateZ(PI)
  place(g,c,x,y+h+.052*s,z,w*.68,s*.254,s*1.02)
  box(c,x,y+h-.02*s,z,w*1.17,s*.072,s*1.03)
  for(const a of [-1,1]){
   const acesa=rnd()<.17
   box(acesa?0xffda67:0x443646,x+a*w*.232,y+h*.52,frente,w*.184,h*.396,.024)
   if(acesa)box(0x673839,x+a*w*.232,y+h*.52,frente+.014,w*.025,h*.4,.01)
  }
  if(rnd()<.53)for(let k=0;k<3;k++)
   place(new T.IcosahedronGeometry(1,1),green(),x+w*(.48+.14*k),y+h*(.5+.55*rnd()),z+.05,.52*s,.69*s,.44*s)
 }
 // A encosta urbanizada acompanha a curva da praia até sair do campo da câmera.
 const altura=(x,d)=>max(.01,(d-10.8+.35*(x-8))*.232+.23*sin(x*1.4+d*.23))
 for(let i=0;i<47;i++){
  let x=4.4+i*.453
  for(let n=0;n<10;n++){
   const d=12.4+n*.91+.43*rnd()-min(12,(x-7)*.46),h=altura(x,d)
   let rock=new T.IcosahedronGeometry(1,0)
   place(rock,green(),x,h*.36-.27,-d,1.23,h*.72+.31,1.65)
   if(rnd()<.47&&n<9)house(x,h*.97,-d,.33+rnd()*.31)
  }
 }
 for(let i=0;i<95;i++){
  let x=5.25+i*.22,d=10.84-.45*(x-6)+.65*rnd()
  if(i%3===0)house(x,.02,-d,.32+.31*rnd())
  if(rnd()<.53)palms(x,0,-d+1.35*rnd(),.46+.63*rnd())
 }
 // Falesia e mata da ponta, à esquerda da faixa principal de areia.
 for(let i=0;i<105;i++){
   let x=-4.8-i*.051,d=18.12+.55*sin(x*.9)+.36*rnd(),h=(1.65+.14*sin(.81*x)+.09*rnd())*(1-Math.pow(i/107,5))
   place(new T.IcosahedronGeometry(1,1),x< -6.8&&x> -9.5?pick([0xc69466,0xe0b886,0xf6d7a1]):green(),x,0,-d,.7,h,1.68)
   place(new T.IcosahedronGeometry(1,1),green(),x,h*.81,-d,.66,.53*h,1.39)
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,fog:false})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 ponto;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ponto=position;')
  s.uniforms.grao={value:grao}
  s.fragmentShader='uniform sampler2D grao;varying vec3 ponto;\n'+s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);').replace('#include <opaque_fragment>',`
    vec2 uvv=ponto.xy+vec2(.33,-.57)*ponto.z;
    vec4 mata=texture2D(grao,uvv*.175);
    float k=.61*mata.r+.29*mata.g+.1*mata.b;
    if(vColor.g>vColor.r*1.02&&vColor.g>vColor.b*1.2){
      float scale=clamp(.28*k+.29*smoothstep(.34,.67,k)+.32*normal.y,0.,1.);
      outgoingLight=mix(vec3(.005,.042,.055),vec3(.068,.155,.035),scale);
      outgoingLight+=vec3(.10,.086,.003)*smoothstep(.68,.83,k);
    }else{
      // Nas fachadas em contraluz, manter o ocre dos telhados e a
      // separação das janelas mesmo sob a névoa quente.
      outgoingLight=vColor.rgb*vec3(.46,.37,.475)*(.86+.24*k+.16*normal.y);
      if(vColor.r>.96&&vColor.g>.61&&vColor.b<.18)outgoingLight=vec3(1.55,.752,.215);
      if(ponto.x<0.)outgoingLight=mix(vec3(.16,.076,.065),vec3(.77,.45,.23),smoothstep(.16,.96,k));
    }
    float nevoa=.095+.185*smoothstep(9.,23.,length(cameraPosition-ponto));
    outgoingLight=mix(outgoingLight,vec3(.68,.402,.42),nevoa);
    #include <opaque_fragment>`)
 }
 const mesh=new T.Mesh(mergeGeometries(pieces),mat);scene.add(mesh)
 pieces.length=0
 const V=(...a)=>new T.Vector3(...a),tau=2*PI
 const vinho=0x602e3c,madeira=0x99523a,mel=0xe79c5f,marfim=0xffe2ac,vermelho=0xd64c3d,verde=0x1d706b,noite=0x273344
 function tubo(c,r,a,b,r2=r){
  const p=V(...a),q=V(...b),g=new T.CylinderGeometry(r2,r,p.distanceTo(q),10)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),q.clone().sub(p).normalize()))
  p.lerp(q,.5);place(g,c,p.x,p.y,p.z,1,1,1)
 }
 function tecido(c,...pts){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3))
  if(pts.length===4)g.setIndex([0,1,2,0,2,3])
  g.computeVertexNormals();place(g,c,0,0,0,1,1,1)
 }
 function bola(c,x,y,z,w,h=w,b=w){
  place(new T.SphereGeometry(1,10,7),c,x,y,z,w,h,b)
 }
 function juntar(vento=0,perto=false,movel=false,distante=0){
  const geo=mergeGeometries(pieces);pieces.length=0
  const m=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{t,relevo,vento:{value:vento},perto:{value:+perto},distante:{value:distante},grao:{value:grao}},
   vertexShader:`
    varying vec3 tinta,N,local;varying float d,borda;uniform float t,vento;
    void main(){
     vec3 p=position;local=p;
     float f=clamp((p.y-.6)*.41,0.,1.);
     p.x+=vento*f*f*(.063*sin(2.*t+p.x*.85)+.024*sin(3.9*t+p.z*3.));
     p.y+=vento*f*f*.056*sin(t*3.+p.x*3.7+p.z);
     tinta=color;N=mat3(modelMatrix)*normal;vec4 view=modelViewMatrix*vec4(p,1.);d=-view.z;
     borda=abs(dot(normalize(normalMatrix*normal),normalize(view.xyz)));
     gl_Position=projectionMatrix*view;
    }`,
   fragmentShader:`
    ${verniz}
    varying vec3 tinta,N,local;varying float d,borda;
    uniform float perto,vento,distante;
    uniform sampler2D grao,relevo;
    void main(){
     vec3 n=normalize(N);
     vec3 rgb=sRGBTransferOETF(vec4(tinta,1.)).rgb;
     bool jangada=vento>.21&&vento<.23;
     bool pano=jangada&&local.y>.23;
     if(!pano&&rgb.r>rgb.g+.07&&rgb.g>rgb.b+.035){
      vec2 veios=texture2D(relevo,local.xy*vec2(.45,2.)+local.z*.14).xy*2.-1.;
      n=normalize(n+.19*vec3(veios.x,veios.y,0.));
     }
     float sol=dot(n,normalize(vec3(-.56,.82,-1.)));
     float luz=dot(n,normalize(vec3(-.52,.76,.41)));
     float recorte=luz+.164*sin(19.*local.y+local.x*3.)+.13*n.y*n.x;
     float aceso=distante>0.?smoothstep(-.37,.61,recorte):smoothstep(.12,.155,luz);
     vec3 sombra=mix(vec3(.44,.41,.62),vec3(.74,.43,.5),step(rgb.b+.14,rgb.r));
     vec3 c=rgb*mix(sombra,vec3(1.06,.98,.84),aceso);
     float fibra=texture2D(grao,local.xy*vec2(.86,2.95)+local.z*.85).r;
     if(vento>.9 && rgb.r>rgb.g+.07){
      // Anéis em viés e descascados quebram o ritmo sem alterar a silhueta.
      float faixa=fract(8.6*local.y+.51*local.x+.14*sin(local.x*17.)+.37*fibra);
      c*=.889+.15*step(.34,faixa)+.19*step(.89,faixa)-.25*step(faixa,.13);
      c+=.15*vec3(1.,.61,.35)*step(.62,fibra);
     }else if(vento<.1&&rgb.r>rgb.g+.095)c*=.954+.073*step(.55,fibra);
     c+=vec3(.30,.173,.066)*smoothstep(.38,.55,sol)*(1.-smoothstep(.29,.7,borda));
     if(jangada&&!pano&&rgb.r>rgb.b+.12)c=cobrir(c,mat3(viewMatrix)*n,vec3(0.,0.,1.),.56);
     float contorno=1.-smoothstep(.04,.17,borda);
     c=mix(c,vec3(.105,.052,.158),contorno*(distante>0.?.29:1.));
     if(perto>.5){
      gl_FragColor=vec4(rgb*(.94+.11*fibra),1.);
      return;
     }
     float nevoa=.14+.18*smoothstep(5.,17.,d)+distante;
     c=mix(c,vec3(.72,.485,.506),nevoa);
     gl_FragColor=vec4(c,.44+.44*smoothstep(8.,15.,d));
    }`})
  const obj=new T.Mesh(geo,m)
  if(!perto){obj.layers.set(2);obj.layers.enable(movel?1:3)}
  scene.add(obj);return obj
 }
 function coqueiro(x,z,h,inclina){
  const tronco=f=>[x+inclina*f*f,h*f,z+.26*f]
  const g=new T.CylinderGeometry(1,1,1,20,36,true)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){
   const f=a.getY(i)+.5,[px,py,pz]=tronco(f),r=h*(.027-.013*f+.009*(1-f)**10)
   a.setXYZ(i,px+a.getX(i)*r,py,pz+a.getZ(i)*r)
  }
  g.computeVertexNormals();place(g,0x85503c,0,0,0,1,1,1)
  const [X,Y,Z]=tronco(1)
  for(let i=0;i<13;i++){
   const a=i*tau/13+.18*rnd(),tam=(.31+rnd()*.19)*h,queda=(.44+rnd()*.45)*tam
   const c=pick([0x215743,0x345e38,0x487040,0x849441,0x19514a])
   function folha(f,u=0){
    let s=u*.105*tam*sin(f*PI)
    return [X+cos(a)*f*tam-s*sin(a),Y+f*.51*tam-queda*f*f-Math.abs(s)*.92,Z+sin(a)*f*tam+s*cos(a)]
   }
   for(let k=0;k<11;k++){
    let f=k/11,b=f+1/11
    for(let lado of [-1,1]){
     const l=lado*(.86+.27*rnd())
     tecido(lado>0?c:0x234e3d,folha(f),folha(b),folha(b+.071,l*.98),folha(f+.086,l))
    }
   }
  }
  for(let i=0;i<7;i++)bola(i%2?0x765023:0x9d7e39,X+.093*cos(i*6.9),Y-.074-.075*rnd(),Z+.095*sin(i*6.9),.091,.123,.085)
 }
 function jangada(x,z,s,c,recolhida=false){
  const pt=(a,b,d=0)=>[x+a*s,b*s,z+d*s]
  for(let i=-2;i<=2;i++){
   tubo(i%2?vinho:madeira,.065*s,pt(-.8,.066,i*.108),pt(.775,.082,i*.108))
   tubo(mel,.062*s,pt(.775,.082,i*.108),pt(1.05-.034*Math.abs(i),.21,i*.108),.027*s)
  }
  for(let i of [-1,1]){
   box(c,...pt(0,.126,i*.23),1.67*s,.079*s,.047*s)
   box(marfim,...pt(0,.171,i*.23),1.69*s,.022*s,.045*s)
   tubo(vinho,.022*s,pt(i*.6,.2,.29),pt(i*.6,.2,-.28))
  }
  tubo(vinho,.027*s,pt(.18,.11),pt(-.29,2.48),.014*s)
  tubo(mel,.013*s,pt(.193,.13,.018),pt(-.277,2.48,.018))
  tubo(vinho,.019*s,pt(-.93,.39),pt(.62,.56))
  tubo(vinho,.006*s,pt(-.29,2.47),pt(-.78,.18))
  tubo(vinho,.006*s,pt(-.29,2.47),pt(.85,.19))
  tecido(c,pt(-.29,2.48),pt(-.8,2.34),pt(-.31,2.28))
  if(recolhida){
   for(let i=0;i<4;i++)tubo(i===0?c:marfim,.046*s,pt(-.907,.413+i*.053),pt(.568,.546+i*.057),.032*s)
   for(let a of [-.63,-.19,.29])tubo(vinho,.015*s,pt(a,.4+.08*a),pt(a,.721+.08*a))
  }else{
   const vela=(f,u)=>pt(-.274+(.44-u*1.10)*f-.094*sin(PI*f),2.32-f*(1.81+u*.13),.058+.21*f*sin(PI*u)+.12*sin(PI*f))
   for(let i=0;i<12;i++)for(let j=0;j<5;j++){
    let a=i/12,b=(i+1)/12,u=j/5,v=(j+1)/5
    tecido(i===0||i===3||i===10?c:j===0?0xedb673:marfim,vela(a,u),vela(a,v),vela(b,v),vela(b,u))
   }
   for(let i=0;i<3;i++)bola(i%2?c:marfim,...pt(-.46+i*.15,.147,.28),.067*s)
   for(let i=0;i<12;i++)tubo(vinho,.007*s,vela(i/12,1),vela((i+1)/12,1))
   for(let i of [0,1,4,10,11,12])tubo(vinho,.0038*s,vela(i/12,0),vela(i/12,1))
  }
  const barco=juntar(.22,false,true)
  barco.layers.enable(4)
  barco.geometry.translate(-x,0,-z);barco.position.set(x,0,z);barco.rotation.y=recolhida?-.75:.19
  barcos.push({barco,x,s})
 }
 function guardaSol(x,z,h,c){
  tubo(madeira,.021,[x,-.034,z],[x,h+.036,z])
  const pt=(a,r,b)=>[x+cos(a)*r*h,b*h,z+sin(a)*r*h]
  for(let i=0;i<48;i++){
   let a=tau*i/48,b=a+tau/48,k=(i>>2)%2?c:marfim
   tecido(k,pt(a,0,1),pt(a,.337,.94),pt(b,.337,.94))
   tecido(k,pt(a,.337,.94),pt(a,.59,.80),pt(b,.59,.8),pt(b,.337,.94))
   tecido(k,pt(a,.59,.8),pt(a,.59,.795-.065*sin(PI*(i%4)/4)),pt(b,.59,.795-.065*sin(PI*(i%4+1)/4)),pt(b,.59,.8))
   if(i%4===0)tubo(vinho,.004,pt(a,.59,.8),pt(a,.337,.94))
  }
  bola(mel,x,h,z,.043)
 }
 function caixa(x,y,z,w){
  box(vinho,x,y+.29*w,z,w,.57*w,.74*w)
  for(let k=0;k<3;k++)box(k===1?madeira:mel,x,y+(.1+k*.186)*w,z+.38*w,w,.154*w,.034)
  for(let a of [-1,1])box(madeira,x+a*w*.44,y+.3*w,z+.395*w,.085*w,.6*w,.046)
  box(marfim,x,y+.297*w,z+.404*w,.32*w,.095*w,.017)
 }
 function barraca(x,z){
  for(let a of [-1,1])for(let b of [-1,1])tubo(madeira,.048,[x+a*1.06,0,z+b*.55],[x+a*1.06,1.76,z+b*.55])
  box(verde,x,.39,z,2.17,.77,1.19)
  box(mel,x,.81,z,2.33,.109,1.34)
  box(vinho,x,.753,z+.661,2.29,.021,.049)
  box(marfim,x,.851,z+.674,2.34,.013,.022)
  box(vinho,x,1.61,z+.561,2.27,.081,.103)
  for(const i of [-1,1]){
   tubo(madeira,.032,[x+i*1.06,1.27,z+.535],[x+i*.7,1.62,z+.54])
   tubo(mel,.011,[x+i*1.046,.89,z+.597],[x+i*1.046,1.58,z+.597])
   for(let j=0;j<5;j++)tubo(j%2?vinho:mel,.057,[x+i*1.06,1.31+j*.013,z+.55],[x+i*1.06,1.324+j*.013,z+.55])
  }
  for(let i=0;i<20;i++){
   box(i%2?0x256469:0x338980,x-1.03+i*.109,.39,z+.6,.10,.71,.032)
   const X=x-1.35+i*.135
   const cor=i%2?vermelho:marfim
   const lona=(u,h,j)=>[X+.135*u,2.19-.51*h-.081*sin(PI*h)+.017*sin(u*PI)*h,z+j*(.93*h+.009*sin(u*PI))]
   const beira=(u,b)=>[X+.135*u,1.68+.017*sin(u*PI)-b*(.115+.069*sin(PI*u)),z+.93+.034*b+.016*sin(PI*u)]
   for(let q=0;q<4;q++){
    const u=q/4,v=(q+1)/4
    for(let j of [-1,1])for(let f=0;f<4;f++){
     const h=f/4,k=h+.25
     tecido(cor,lona(u,h,j),lona(v,h,j),lona(v,k,j),lona(u,k,j))
    }
    tecido(cor,beira(u,0),beira(u,1),beira(v,1),beira(v,0))
    tubo(mel,.005,beira(u,1),beira(v,1))
   }
  }
  for(let i=0;i<11;i++)bola(i%2?0x819340:0xc19f48,x-.83+rnd()*.58,.922+.11*rnd(),z+.43,.108,.13,.107)
  for(let i=0;i<7;i++){
   let X=x+.16+i*.106,h=.13+rnd()*.16
   tubo(i%2?0x27847c:0xb44c31,.044,[X,.858,z+.51],[X,.858+h,z+.51],.027)
   tubo(marfim,.014,[X,.858+h,z+.51],[X,.92+h,z+.51])
  }
  caixa(x-.88,0,z+1.08,.62);caixa(x-.93,.357,z+1.12,.53)
  caixa(x-1.52,0,z+1.14,.57)
 }
 const barcos=[],plateia=[]
 function espectador(x,z,s,c,pose){
  const id=plateia.length,pele=[0xba613d,0x8c4329,0xe4945b,0xc37043][id%4]
  const cabelo=[0x302237,0x492937,0x38222c][id%3],bermuda=[noite,verde,0x763353][id%3]
  const pt=(a,b,d=0)=>[x+a*s,b*s,z+d*s]
  const oval=(c,a,b,d,w,h,r)=>bola(c,...pt(a,b,d),s*w,s*h,s*r)
  const haste=(c,a,b,r,r2=r)=>tubo(c,r*s,pt(...a),pt(...b),r2*s)
  const magro=id%3===0,sentado=pose===2,aponta=pose===3,cruzado=pose===4,celular=pose===5
  const nevoa=x>6?.22:.067
  if(sentado){
   box(madeira,...pt(0,.288,-.02),s*.354,s*.051,s*.277)
   for(const i of [-1,1])haste(vinho,[i*.14,-.115,-.04],[i*.14,.297,-.04],.021)
  }
  for(let i of [-1,1]){
   const k=.109*i+.013,tornozelo=.128*i-.009
   // Calcanhar e peito do pé sustentam a canela. O antepé abre para fora.
   const a=sentado?.116*i:tornozelo,h=sentado?.097:0,f=sentado?.247:0
   oval(pele,a,h+.038,f,.028,.035,.034)
   haste(pele,[a,h+.041,f],[a+.033*i,h+.019,f+.079],.026,.031)
   oval(pele,a+.038*i,h+.02,f+.086,.044,.021,.046)
   oval(0x633740,a+.025*i,h+.006,f+.052,.041,.008,.077)
   if(sentado){
    haste(bermuda,[i*.06,.433,0],[i*.112,.396,.225],.079,.064)
    haste(marfim,[i*.112,.396,.208],[i*.112,.396,.225],.065)
    oval(pele,i*.112,.392,.253,.045,.047,.048)
    haste(pele,[i*.112,.396,.251],[i*.116,.144,.247],.04,.022)
    continue
   }
   haste(pele,[tornozelo,.045],[k,.227,.008],.019,.036)
   oval(pele,.6*k+.4*tornozelo,.171,.001,.035,.073,.035)
   oval(pele,k,.244,.013,.037,.044,.037)
   haste(pele,[k,.246,.013],[i*.064,.439],.037,.061)
   haste(bermuda,[.09*i,.314],[i*.056,.487],.064,.078)
   haste(marfim,[.09*i,.323],[.089*i,.337],.065)
  }
  oval(bermuda,0,.434,0,.131,.084,.079)
  haste(c,[0,.45],[0,.568],.116,.10)
  haste(c,[0,.555],[0,.702],.10,magro?.122:.14)
  oval(c,0,.695,0,magro?.127:.141,.073,.131)
  if(id%2===0)for(let y of [.598,.645])haste(marfim,[0,y],[0,y+.017],.124+(y-.62)*.14)
  haste(pele,[0,.743],[0,.817],.042)
  oval(pele,0,.856,.008,.078,.102,.085)
  oval(pele,0,.824,.022,.068,.063,.074)
  for(let i of [-1,1]){
   oval(pele,.077*i,.845,.004,.016,.024,.022)
   oval(cabelo,.029*i,.865,.085,.008,.012,.007)
   oval(cabelo,.031*i,.885,.081,.022,.005,.006)
  }
  oval(pele,0,.844,.092,.012,.014,.013)
  oval(vinho,0,.812,.084,.026,.013,.009)
  oval(marfim,0,.817,.09,.021,.006,.008)
  oval(cabelo,0,.913,-.006,.089,.066,.094)
  for(let i=0;i<7;i++)oval(cabelo,.07*cos(tau*i/7),.916+.013*cos(i*7),.061*sin(tau*i/7),.031,.034,.037)
  if(pose===1||sentado||aponta){
   oval(0x492831,0,.911,.006,.149,.018,.136)
   oval(mel,0,.922,.004,.143,.015,.132);oval(mel,0,.962,0,.092,.061,.099)
   haste(vinho,[0,.922],[0,.939],.089)
  }
  const corpo=juntar(0,false,true,nevoa)
  corpo.geometry.translate(-x,0,-z);corpo.position.set(x,0,z)
  corpo.rotation.y=x<0?.46:-.44
  const bracos=[]
  for(let i of [-1,1]){
   const a=[.112*i,.703,0],frente=i===(x<0?1:-1)
   let b=[.191*i,.582,.038],d=[.154*i,.496,.147]
   if(aponta&&frente){
    b=[i*.229,.727,.097];d=[i*.32,.779,.239]
    haste(pele,d,[i*.361,.801,.31],.014,.01)
   }else if(cruzado){
    b=[i*.14,.554,.092];d=[-i*.077,.609+i*.021,.146]
   }else if(celular){
    b=[i*.133,.582,.112];d=[i*.052,.757,.216]
    if(frente){
     box(noite,...pt(0,.806,.236),s*.085,s*.145,s*.017,0,-.25)
     oval(marfim,-.019,.85,.246,.01,.012,.008)
    }
   }else if(sentado){
    b=[i*.172,.568,.097];d=[i*.111,.466,.219]
   }
   haste(pele,a,b,.043,.033)
   oval(pele,...b,.034,.034,.034)
   haste(pele,b,d,.035,.024)
   haste(c,a,a.map((v,q)=>v+.52*(b[q]-v)),.051,.047)
   oval(c,...a,.052,.049,.05)
   oval(pele,...d,.036,.043,.033)
   oval(pele,d[0]-i*.024,d[1]+.019,d[2],.017,.024,.015)
   const braco=juntar(0,false,true,nevoa)
   braco.geometry.translate(-x-s*a[0],-s*a[1],-z)
   braco.position.set(s*a[0],s*a[1],0);corpo.add(braco)
   bracos.push({braco,i,frente})
  }
  plateia.push({corpo,bracos,id,x,pose})
 }
 function rede(x,z,w){
  for(let i of [-1,1])tubo(madeira,.034,[x+.5*w*i,-.02,z],[x+.55*w*i,1.11,z])
  const pt=(f,h)=>[x+(f-.5)*w*1.08,.96-.31*sin(f*PI)-.52*h,z+.126*sin(PI*h)]
  for(let i=0;i<21;i++){
   const u=i/20
   for(let j of [-1,1]){
    let v=max(0,min(1,u+j*.21))
    for(let n=0;n<4;n++)tubo(0xdbc088,.005,pt(u+(v-u)*n/4,n/4),pt(u+(v-u)*(n+1)/4,(n+1)/4))
   }
   if(i<20)tubo(vinho,.017,pt(u,0),pt(u+.05,0))
   if(i%3===0)bola(i%2?marfim:vermelho,...pt(u,0),.042)
  }
 }
 // Uma vela aberta ao largo, outra amarrada junto à orla.
 jangada(-4.12,-4.97,.93,vermelho)
 jangada(-7.23,-5.07,.75,verde,true)
 barraca(5.25,-5.69);barraca(10.38,-4.98)
 guardaSol(3.19,-5.27,1.34,verde);guardaSol(7.14,-4.14,1.55,vermelho)
 guardaSol(2.07,-5.62,1.087,vermelho);guardaSol(8.57,-6.29,1.33,verde)
 rede(4.21,-3.43,1.62);rede(-5.24,-1.74,1.85)
 caixa(-4.63,0,-1.25,.63);caixa(-5.21,0,-1.2,.46);caixa(6.4,0,-2.71,.62)
 juntar(.05)
 for(let [x,z,s,c,p] of [[2.62,-5.07,.91,vermelho,1],[3.01,-4.85,.74,marfim,3],[3.44,-4.94,.95,verde,4],[-4.37,-2.13,.83,0xf08645,5],[-3.85,-2.27,.94,verde,3],[6.94,-4.37,.93,0xd2bb94,2],[7.79,-4.6,.99,0xad493f,5],[1.92,-5.12,.73,verde,2]])espectador(x,z,s,c,p)
 for(let i=0;i<175;i++){
  let x=rnd()*19-9.5,z=rnd()*4.3-2.75
  if(Math.abs(z)<.59||z<-.3&&x< -3.9&&z< -1.62)continue
  const r=.011+rnd()**3*.033
  bola(pick([0xd2815a,0xffd296,0xeab272,0xf1bc98]),x,-.003,z,r,r*.41,r*.72)
  if(i%4===1)for(let j=-2;j<=2;j++)tubo(marfim,.0027,[x,.001,z-r*.32],[x+j*r*.37,r*.34,z+r*.52-Math.abs(j)*.007])
 }
 juntar()
 coqueiro(6.91,-5.15,4.32,-1.26);coqueiro(6.92,-5.81,3.52,.78)
 coqueiro(-5.87,-1.84,3.67,.93);coqueiro(9.17,-4.11,3.64,.67)
 coqueiro(3.44,-7.11,2.45,.21);coqueiro(12.9,-5.41,3.8,-.36)
 juntar(1)
 // Recorte de primeiro plano. O deslocamento de paralaxe é limitado aos cantos.
 for(let i=0;i<2;i++){
  const pt=u=>[-1.33+u*(i?.588:.641),-.313-.093*i-.146*u-.105*u*u-.055*i*u*u,-.02]
  for(let j=0;j<15;j++){
   const f=j/15,seed=5.31*j+1.45*i
   const comp=(.026+.157*(1-f))*(1+.24*sin(seed))
   const largura=(.016+.025*(1-f))*(1+.27*cos(seed*3))
   const [x,y,z]=pt(f)
   function nervura(h,lado){
    const w=largura*(.68+.44*sin(h*PI))*(1-h*h)
    return [x+.103*h+.013*sin(PI*h+seed)*h+lado*w,
            y-comp*h-.075*h*h+lado*w*.24,z+.006*h-.002*Math.abs(lado)]
   }
   for(let k=0;k<6;k++){
    const a=k/6,b=(k+1)/6
    for(const lado of [-1,1]){
     const c=lado<0?0x121b2c:j%3===0?0x32413d:0x243536
     tecido(c,nervura(a,0),nervura(b,0),nervura(b,lado),nervura(a,lado))
    }
    if(k<5&&j%3!==1)tubo(0xc58547,.0012*(1-a),nervura(a,1),nervura(b,1),.0012*(1-b))
   }
   tubo(0x613b32,.009-.006*f,pt(f),pt(f+1/15),.009-.006*(f+1/15))
  }
 }
 const folhas=juntar(.3,true)
 // Proa na areia junto das caixas. Nenhuma peça cruza as barras inferiores.
 for(let j=0;j<4;j++){
  const a=[-6.7,.032+j*.055,-1.24],b=[-5.41,.32+j*.019,-1.35]
  tubo([vinho,madeira,verde,mel][j],.034,a,b)
 }
 tubo(vinho,.045,[-5.68,.11,-1.34],[-5.49,.52,-1.34])
 for(let i=0;i<6;i++)tubo(i%2?mel:marfim,.008,[-5.61+i*.006,.36+i*.013,-1.29],[-5.50+i*.006,.33+i*.013,-1.29])
 juntar()
 const mover=(cam,game)=>{
  let reacao=0
  for(const f of game.fx||[]){
   if(f.tipo==='super'||f.tipo==='queda'||f.tipo==='contra'||(f.tipo==='impacto'&&f.forca>=1.2)){
    const u=min(1,max(0,(game.tick-f.n)/36))
    reacao=max(reacao,sin(PI*u**.65))
   }
  }
  if(game.fase==='ko'||game.fase==='fim')reacao=max(reacao,min(1,(100-game.acabar)/12))
  const tempo=t.value
  for(const {barco,x,s} of barcos){
   barco.rotation.z=.018*sin(tempo*2.16+x)
   barco.position.y=s*(.019*sin(tempo*2.35-x)-.022)
  }
  for(const {corpo,bracos,id,x,pose} of plateia){
   const v=tempo*(3.18+id*.103)+id*3.412
   corpo.rotation.z=.024*sin(v)+.033*reacao*sin(2*v)
   corpo.scale.y=1+.009*cos(v)+.042*reacao*sin(2*v)
   corpo.rotation.y=(x<0?.42:-.42)+.088*sin(v*.47)
   for(const {braco,i,frente} of bracos){
    const levantar=pose===1||pose===3&&frente
    const repouso=pose===1&&frente?1.74+.26*sin(1.67*v):.039*sin(v+i)
    const gesto=pose===1?2.4+.37*sin(v*1.8+i):levantar?.49+.29*sin(v):pose===5?.154:.088
    const intensidade=reacao*(.8+.2*sin(v*1.53))
    braco.rotation.z=i*(repouso+(gesto-repouso)*intensidade)
    braco.rotation.x=(levantar?.21:.046)*cos(v*.87+i)
   }
  }
  let parallax=.044*sin(cam.position.x*1.03)+.072*sin(cam.rotation.y*2)
  // Atrás do plano da luta. A mesma razão na distância e no tamanho
  // preserva a silhueta e a paralaxe, mesmo na órbita dos especiais.
  const recuo=8
  folhas.position.set(parallax*.42-.176,.981,-1.95).multiplyScalar(recuo).applyQuaternion(cam.quaternion).add(cam.position)
  folhas.quaternion.copy(cam.quaternion)
  folhas.scale.setScalar(recuo*Math.tan(cam.fov*PI/360)/Math.tan(33*PI/360))
  folhas.scale.y*=1.18
 }
 mover.fundo=mesh;return mover
}
