// Lê o bind EXATO do Three, inclusive a rotação do nó acima da bacia.
// Saída consumida diretamente pelo Blender, sem importar uma segunda pele.
import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
const rigs={}
for(const [id,nome,escala] of [['j','pescador',1.99],['d','melchior',2.19]]){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const {scene}=await loader.parseAsync(fs.readFileSync('modelos/'+nome+'.glb').buffer,'')
 scene.rotation.y=-Math.PI/2;scene.updateMatrixWorld(true)
 const nomes=b=>b.name.replace(/^mixamorig:?/,'')
 const bones=rigs[id]={}
 scene.traverse(b=>{
  if(!b.isBone)return
  bones[nomes(b)]={pai:b.parent.isBone?nomes(b.parent):null,
   p:b.getWorldPosition(new T.Vector3()).multiplyScalar(escala).toArray(),
   q:b.getWorldQuaternion(new T.Quaternion()).toArray()}
 })
}
console.log(JSON.stringify(rigs))
