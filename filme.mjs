import * as T from 'three'

// Os atlas e os cortes de cor do desenho foram pintados em sRGB.
// Convertemos para luz linear antes do ajuste de exposição e da curva.
export function filme(renderer,scene){
 // O alvo float não executa a conversão de saída que o canvas fazia
 // nos materiais básicos. Eles entram na mesma codificação dos atlas.
 const vistos=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!m?.isMeshBasicMaterial||!o.layers.isEnabled(0)||vistos.has(m))return
  vistos.add(m)
  const compilar=m.onBeforeCompile,chave=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>chave+'-pintura'
  m.onBeforeCompile=(s,r)=>{
   compilar.call(m,s,r)
   s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor=sRGBTransferOETF(gl_FragColor);')
  }
 })
 const alvo=new T.WebGLRenderTarget(1920,1080,{type:T.HalfFloatType,samples:4})
 // O passe de cor só lê a textura de cor. Evita copiar a profundidade do MSAA.
 alvo.resolveDepthBuffer=false;alvo.resolveStencilBuffer=false
 const cena=new T.Scene(),tam=new T.Vector2()
 renderer.toneMappingExposure=.89
 const material=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{quadro:{value:alvo.texture},toneMappingExposure:{value:renderer.toneMappingExposure}},
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   #include <tonemapping_pars_fragment>
   varying vec2 st;uniform sampler2D quadro;
   void main(){
    vec4 cena=texture2D(quadro,st);
    vec3 pintura=max(vec3(0.),cena.rgb);
    vec3 hdr=sRGBTransferEOTF(vec4(pintura,1.)).rgb;
    vec3 aces=sRGBTransferOETF(vec4(ACESFilmicToneMapping(hdr),1.)).rgb;
    // Compensar o contraste já embutido na pintura. Só os meios-tons
    // recuperam a saturação da paleta. As altas luzes usam a curva inteira.
    float pico=max(pintura.r,max(pintura.g,pintura.b));
    float tinta=1.-smoothstep(mix(1.17,1.,cena.a),1.49,pico);
    // A máscara alfa dos lutadores protege a paleta do atlas.
    float reserva=mix(.986,.64,cena.a);
    vec3 cor=mix(aces,min(pintura,vec3(1.)),reserva*tinta);
    gl_FragColor=vec4(cor,1.);
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false;cena.add(quad)
 return (scene,cam)=>{
  renderer.getDrawingBufferSize(tam)
  alvo.setSize(tam.x,tam.y)
  renderer.setRenderTarget(alvo);renderer.render(scene,cam)
  renderer.setRenderTarget(null);renderer.render(cena,cam)
 }
}
