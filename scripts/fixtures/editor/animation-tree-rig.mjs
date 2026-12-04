// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Genera el GLB esquelético reproducible de las pruebas de animación.
import * as THREE from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFile} from 'node:fs/promises'
globalThis.FileReader=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.()})}}
function rigFile(){const root=new THREE.Group(),bone=new THREE.Bone();bone.name='Hips';const geo=new THREE.BoxGeometry(.5,1,.5);const count=geo.attributes.position.count;const indices=new Uint16Array(count*4),weights=new Float32Array(count*4);for(let i=0;i<count;i++)weights[i*4]=1;geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));const mesh=new THREE.SkinnedMesh(geo,new THREE.MeshStandardMaterial({color:0x7799aa}));mesh.add(bone);mesh.bind(new THREE.Skeleton([bone]));root.add(mesh);const clips=[0,4].map((v,i)=>new THREE.AnimationClip(i?'Walk':'Idle',1,[new THREE.VectorKeyframeTrack('Hips.position',[0,1],[v,0,0,v,0,0])]));return new GLTFExporter().parseAsync(root,{binary:true,animations:clips})}
await writeFile(new URL('animation-tree-rig.glb',import.meta.url),Buffer.from(await rigFile()))
