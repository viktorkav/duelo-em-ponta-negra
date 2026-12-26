import * as T from 'three'

// Câmera virtual refletida em y = 0. A UV projetiva vem da mesma
// matriz que desenhou o espelho, mesmo quando a câmera orbita.
export function espelho(renderer,scene){
 const alvo=new T.WebGLRenderTarget(384,216)
 const cam=new T.PerspectiveCamera(),olhar=new T.Vector3(),matriz=new T.Matrix4()
 cam.layers.set(4)
 return {mapa:{value:alvo.texture},projecao:{value:matriz},desenhar(origem){
  cam.position.copy(origem.position);cam.position.y*=-1
  origem.getWorldDirection(olhar);olhar.y*=-1
  cam.up.setFromMatrixColumn(origem.matrixWorld,1);cam.up.y*=-1
  cam.lookAt(olhar.add(cam.position))
  cam.projectionMatrix.copy(origem.projectionMatrix)
  cam.updateMatrixWorld()
  matriz.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  this.ceu.position.copy(cam.position);this.ceu.updateMatrixWorld()
  renderer.setRenderTarget(alvo);renderer.render(scene,cam)
  this.ceu.position.copy(origem.position);this.ceu.updateMatrixWorld()
 }}
}
