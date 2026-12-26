import * as T from 'three'
import fs from 'node:fs'
let b=fs.readFileSync('modelos/'+(process.argv[2]||'pescador')+'.glb'),o=JSON.parse(b.slice(20,20+b.readUInt32LE(12)))
console.log(o.extensionsUsed,o.meshes.length,o.materials?.map(m=>m.name),o.images?.map(m=>m.mimeType),o.animations?.length,o.skins?.length)
let nodes=o.nodes.map(n=>{let x=new T.Object3D();if(n.matrix){x.applyMatrix4(new T.Matrix4().fromArray(n.matrix))}else{if(n.translation)x.position.fromArray(n.translation);if(n.rotation)x.quaternion.fromArray(n.rotation);if(n.scale)x.scale.fromArray(n.scale)};return x})
o.nodes.forEach((n,i)=>n.children?.forEach(c=>nodes[i].add(nodes[c])))
for(let [i,n] of o.nodes.entries())if(!n.name?.match(/Finger|Right|Thumb|Index|Middle|Pinky|Ring|_end/))console.log(n.name,nodes[i].getWorldPosition(new T.Vector3()).toArray().map(x=>x.toFixed(3)).join(' '))
for(let m of o.meshes)for(let p of m.primitives){let a=o.accessors[p.attributes.POSITION];console.log(a.count,a.min,a.max)}
