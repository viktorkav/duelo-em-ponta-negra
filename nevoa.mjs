import * as T from 'three'
import {projecao} from './sol.mjs'
import {relevo} from './textura.mjs'

// Integração ao longo do raio de visão, até a superfície opaca.
// O azul da sombra e o dourado dos fachos são acumulados à parte.
export function nevoa(renderer,paisagem,shadow){
 const alvo=new T.WebGLRenderTarget(320,180,{depthBuffer:false})
 const inversa=new T.Matrix4(),sol=new T.Vector3()
 paisagem.depthTexture=new T.DepthTexture(paisagem.width,paisagem.height)
 const cena=new T.Scene()
 const mat=new T.ShaderMaterial({
  uniforms:{solTela:{value:sol},inversa:{value:inversa},distancia:{value:paisagem.depthTexture},
   fixo:{value:shadow.fixas},movel:{value:shadow.map},relevo},
  depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`${projecao}
   varying vec2 st;
   uniform vec3 solTela;uniform mat4 inversa;uniform sampler2D distancia,fixo,movel,relevo;
   void main(){
    float z=texture2D(distancia,st).r;
    vec4 mundo=inversa*vec4(st*2.-1.,z*2.-1.,1.);
    vec3 raio=mundo.xyz/mundo.w-cameraPosition;
    float fim=min(24.,length(raio));
    vec3 dir=normalize(raio);
    // As aberturas entre nuvens espalham a luz em leques de
    // larguras desiguais, sempre centrados no disco do céu.
    vec2 delta=st-solTela.xy;
    vec2 tela=delta*vec2(1.77778,1.);
    float ang=atan(tela.y,tela.x);
    float faixa=cos(8.*ang+.52*sin(3.*ang));
    float facho=.51*smoothstep(.56,1.,faixa);
    float fase=pow(max(0.,dot(dir,normalize(vec3(-.407,.102,-1.)))),7.);
    float abertura=0.;
    float ds=max(0.,fim-3.)/9.;
    vec3 luz=vec3(0.);
    float vis=1.;
    for(int i=0;i<9;i++){
     // A profundidade dos coqueiros, do tecido e do relevo
     // recorta o caminho entre cada amostra e o sol.
     vec2 uvRaio=st-delta*((float(i)+.5)/9.);
     abertura+=step(.99997,texture2D(distancia,uvRaio).r)/9.;
     vec3 p=cameraPosition+dir*(3.+(float(i)+.5)*ds);
     vec2 uv=projSol(p);
     float sombra=8.*max(texture2D(fixo,uv).b,texture2D(movel,uv).b);
     float sol=smoothstep(-.05,.12,p.y-sombra)*(1.-smoothstep(.475,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
     vec2 poeira=texture2D(relevo,p.xz*.023+p.y*vec2(.012,.036),2.).rg;
     float densidade=.019*exp(-max(p.y-.22,0.)*.88)*(.3+.86*poeira.x+.5*poeira.y);
     float opacidade=densidade*ds;
     luz+=vis*opacidade*(mix(vec3(.51,.39,.53),vec3(1.,.73,.44),sol)+fase*sol*vec3(1.16,.65,.16));
     vis*=1.-opacidade;
    }
    float ar=smoothstep(.035,.62,mundo.y/mundo.w)+step(.99997,z);
    float bruma=mix(.035,1.,min(1.,ar));
    float energia=facho*fase*abertura*smoothstep(5.,18.,fim)*smoothstep(.026,.1,length(tela));
    float fundoLuta=1.-smoothstep(.21,.49,length((st-.5)*vec2(.82,1.)));
    luz+=vec3(1.,.73,.34)*energia*(.245-.13*fundoLuta);
    gl_FragColor=vec4(luz*bruma,(1.-vis)*bruma);
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;cena.add(quad)
 return {map:{value:alvo.texture},desenhar(cam){
  inversa.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
  sol.set(-Math.tan(.388),Math.tan(.094)/Math.cos(.388),-1)
  sol.add(cam.position).project(cam).multiplyScalar(.5).addScalar(.5)
  renderer.setRenderTarget(alvo);renderer.render(cena,cam)
 }}
}
