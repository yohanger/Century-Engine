import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { equirectangularCube, type HDRCube } from '../../src/index.js';
function dimensions(width:number,height:number):void {
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width!==2*height||height<1||width>4096||height>2048)throw new Error('Expected bounded 2:1 HDR panorama (up to 4096 x 2048)');
}
function validateHeader(buffer:ArrayBuffer,exr:boolean):void {
  if(buffer.byteLength<16||buffer.byteLength>32*1024*1024)throw new Error('HDR file size outside budget');
  if(!exr){const header=new TextDecoder().decode(buffer.slice(0,65536)),match=header.match(/^\s*-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/m);if(!match)throw new Error('Unsupported RGBE orientation');dimensions(Number(match[2]),Number(match[1]));return;}
  const v=new DataView(buffer);if(v.getUint32(0,true)!==20000630||(v.getUint32(4,true)&0x1a00)!==0)throw new Error('Expected single-part scanline EXR');
  let p=8,found=false;const read=()=>{const start=p;while(p<Math.min(v.byteLength,65536)&&v.getUint8(p)!==0)p++;if(p>=Math.min(v.byteLength,65536))throw new Error('Invalid EXR header');return new TextDecoder().decode(buffer.slice(start,p++));};
  while(p<65536){const name=read();if(!name)break;const type=read();if(p+4>v.byteLength)throw new Error('Truncated EXR attribute');const n=v.getUint32(p,true);p+=4;if(n>65536||p+n>v.byteLength)throw new Error('Invalid EXR attribute size');if(name==='dataWindow'){if(found||type!=='box2i'||n!==16)throw new Error('Invalid EXR data window');dimensions(v.getInt32(p+8,true)-v.getInt32(p,true)+1,v.getInt32(p+12,true)-v.getInt32(p+4,true)+1);found=true;}p+=n;}
  if(!found)throw new Error('Missing EXR data window');
}
export function importHDRPanorama(buffer:ArrayBuffer,extension:string):HDRCube{
  const exr=extension.toLowerCase()==='exr';if(!exr&&extension.toLowerCase()!=='hdr')throw new Error('Unsupported HDR file extension');validateHeader(buffer,exr);
  const loader=exr?new EXRLoader().setDataType(THREE.FloatType).setOutputFormat(THREE.RGBAFormat):new HDRLoader().setDataType(THREE.FloatType);
  const texture=loader.createDataTexture(buffer);
  try{const {width,height,data}=texture.image;dimensions(width,height);if(!(data instanceof Float32Array)||data.length!==width*height*4||texture.colorSpace!==THREE.LinearSRGBColorSpace)throw new Error('Expected decoded linear-sRGB RGBA float data');return equirectangularCube(width,height,data,texture.flipY,64);}finally{texture.dispose();}
}
