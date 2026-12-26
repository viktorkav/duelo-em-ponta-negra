// No mapa ortográfico cisalhado, a altura máxima em B é a primeira
// superfície vista do sol. A diferença de alturas abre a penumbra.
export const projecao=`
vec2 projSol(vec3 p){
 vec2 q=p.xz+max(0.,p.y-.04)*vec2(.5,1.22);
 return vec2(.5+q.x/24.,.5-(q.y+1.5)/12.);
}
`
export const penumbra=`
uniform sampler2D solFixo,solMovel;
${projecao}
float sombraSolar(vec3 p){
 vec2 st=projSol(p);
 float limite=max(abs(st.x-.5),abs(st.y-.5));
 if(limite>.5)return 0.;
 float topo=8.*max(texture2D(solFixo,st).b,texture2D(solMovel,st).b);
 vec2 raio=vec2(1.,2.)*(.0006+clamp(topo-p.y,0.,3.)*.00135);
 float valor=0.;
 for(int i=0;i<6;i++){
  float ang=float(i)*2.4;
  vec2 q=st+raio*vec2(cos(ang),sin(ang))*sqrt((float(i)+.5)/6.);
  float h=8.*max(texture2D(solFixo,q).b,texture2D(solMovel,q).b);
  valor+=smoothstep(.066,.135,h-p.y);
 }
 return valor*(1.-smoothstep(.46,.5,limite))/6.;
}
`
export function receberSol(scene,shadow){
 const vistos=new Set()
 scene.traverse(obj=>{
  if(!obj.isMesh||!(obj.isSkinnedMesh?obj.layers.isEnabled(5):obj.layers.isEnabled(1)||obj.layers.isEnabled(3)))return
  const mat=obj.material
  if(vistos.has(mat)||obj.isInstancedMesh&&!obj.name)return
  vistos.add(mat)
  const preparar=mat.onBeforeCompile,chave=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>chave+'-sol'
  mat.onBeforeCompile=(s,r)=>{
   preparar.call(mat,s,r)
   s.uniforms.solFixo={value:shadow.fixas};s.uniforms.solMovel={value:shadow.map}
   const nome='varying vec3 posSolar;\n'
   const coord=obj.isSkinnedMesh?'transformed':obj.isInstancedMesh?'(instanceMatrix*vec4(position,1.)).xyz':'position'
   s.vertexShader=nome+s.vertexShader.replace(/}\s*$/,'posSolar=(modelMatrix*vec4('+coord+',1.)).xyz;}')
   s.fragmentShader=nome+penumbra+s.fragmentShader.replace(/}\s*$/,`
    gl_FragColor.rgb*=mix(vec3(1.),vec3(.76,.717,.85),sombraSolar(posSolar)*${obj.isSkinnedMesh?'(1.-.972*proteger)':'1.'});
   }`)
  }
 })
}
