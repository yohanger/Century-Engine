import { Bvh, type BvhNode } from './Bvh.js';
import { dot, sub, invalid, pointBounds, union, validBounds, type Bounds, type Vec3 } from './Math.js';
export interface GeometryDescriptor {
  readonly positions: ArrayLike<number>;
  readonly indices?: ArrayLike<number>;
  readonly uvs?:readonly (ArrayLike<number>|null)[];
  readonly colors?:ArrayLike<number>;
  readonly normals?:ArrayLike<number>;
  readonly tangents?:ArrayLike<number>;
}
export interface GeometryData {
  readonly positions: Float64Array;
  readonly indices: Uint32Array;
  readonly uvs?:readonly (Float32Array|null)[];
  readonly colors?:Float32Array;
  readonly normals?:Float32Array;
  readonly tangents?:Float32Array;
}
export function copyGeometry(input: GeometryDescriptor): GeometryData {
  if (!Number.isSafeInteger(input.positions.length) || input.positions.length < 9 || input.positions.length % 3 || input.positions.length > 3000000)
    invalid('Invalid vertex buffer');
  const positions = Float64Array.from(input.positions);
  for (const value of positions)
    if (!Number.isFinite(value))
      invalid('Non-finite vertex');
  const count = input.indices?.length ?? positions.length / 3;
  if (!Number.isSafeInteger(count) || count < 3 || count % 3 || count > 3000000)
    invalid('Invalid triangle index count');
  const indices = new Uint32Array(count);
  for (let i = 0; i < count; i++) {
    const v = input.indices ? input.indices[i]! : i;
    if (!Number.isSafeInteger(v) || v < 0 || v >= positions.length / 3)
      invalid('Invalid vertex index');
    indices[i] = v;
  }
  const attributes=copyGeometryAttributes(input,positions.length/3);
  return { positions, indices, ...attributes };
}
export function copyGeometryAttributes(input:Pick<GeometryDescriptor,'uvs'|'colors'|'normals'|'tangents'>,vertices:number):Pick<GeometryData,'uvs'|'colors'|'normals'|'tangents'> {
  const copy=(values:ArrayLike<number>,length:number,color=false)=>{if(values.length!==length)invalid('Invalid optical vertex attribute length');const out=Float32Array.from(values);if(out.some(v=>!Number.isFinite(v)||(color&&(v<0||v>1))))invalid('Invalid optical vertex attribute');return out;};
  if(input.uvs&&input.uvs.length>4)invalid('Invalid optical UV channel count');
  return {...(input.uvs?{uvs:input.uvs.map(uv=>uv?copy(uv,vertices*2):null)}:{}),...(input.colors?{colors:copy(input.colors,vertices*4,true)}:{}),...(input.normals?{normals:copy(input.normals,vertices*3)}:{}),...(input.tangents?{tangents:copy(input.tangents,vertices*4)}:{})};
}
export function opticalGeometryBytes(g:Pick<GeometryData,'uvs'|'colors'|'normals'|'tangents'>):number{return (g.colors?.byteLength??0)+(g.normals?.byteLength??0)+(g.tangents?.byteLength??0)+(g.uvs??[]).reduce((n,uv)=>n+(uv?.byteLength??0),0);}
export function triangleBarycentric(g:GeometryData,t:number,p:Vec3):Vec3 {
  const a=vertex(g,t,0),ab=sub(vertex(g,t,1),a),ac=sub(vertex(g,t,2),a),ap=sub(p,a);
  const d00=dot(ab,ab),d01=dot(ab,ac),d11=dot(ac,ac),d20=dot(ap,ab),d21=dot(ap,ac),den=d00*d11-d01*d01;
  if(!(den>0))invalid('Degenerate optical triangle');
  const v=Math.max(0,Math.min(1,(d11*d20-d01*d21)/den)),w=Math.max(0,Math.min(1,(d00*d21-d01*d20)/den)),u=Math.max(0,1-v-w),sum=u+v+w;return [u/sum,v/sum,w/sum];
}
export function vertex(g: GeometryData, triangle: number, corner: number): Vec3 {
  const k = g.indices[triangle * 3 + corner]! * 3;
  return [g.positions[k]!, g.positions[k + 1]!, g.positions[k + 2]!];
}
function triangleBounds(g: GeometryData, t: number): Bounds {
  return union(union(pointBounds(vertex(g, t, 0)), pointBounds(vertex(g, t, 1))), pointBounds(vertex(g, t, 2)));
}
export function geometryTree(g: GeometryData): Bvh {
  const bounds: Bounds[] = [];
  for (let t = 0; t < g.indices.length / 3; t++)
    bounds.push(triangleBounds(g, t));
  return Bvh.build(bounds);
}
export async function geometryTreeAsync(g: GeometryData, checkpoint: (progress: number) => Promise<void>): Promise<Bvh> {
  const bounds: Bounds[] = [];
  const total = g.indices.length / 3;
  for (let t = 0; t < total; t++) {
    bounds.push(triangleBounds(g, t));
    if ((t + 1) % 2048 === 0)
      await checkpoint(0.4 * (t + 1) / total);
  }
  await checkpoint(0.4);
  const builder = Bvh.buildSteps(bounds);
  let step = builder.next(), nodes = 0;
  while (!step.done) {
    if (++nodes % 128 === 0)
      await checkpoint(0.4 + 0.55 * step.value);
    step = builder.next();
  }
  await checkpoint(0.95);
  return step.value;
}
export function packGeometry(g: GeometryData): ArrayBuffer {
  const buffer = new ArrayBuffer(8 + g.positions.byteLength + g.indices.byteLength);
  new Uint32Array(buffer, 0, 2).set([g.positions.length, g.indices.length]);
  new Float64Array(buffer, 8, g.positions.length).set(g.positions);
  new Uint32Array(buffer, 8 + g.positions.byteLength, g.indices.length).set(g.indices);
  return buffer;
}
export function unpackGeometry(buffer: ArrayBuffer): GeometryData {
  if (buffer.byteLength < 8)
    invalid('Invalid geometry packet');
  const header = new Uint32Array(buffer, 0, 2), n = header[0]!, m = header[1]!;
  if (n < 9 || n % 3 || n > 3000000 || m < 3 || m % 3 || m > 3000000 || 8 + n * 8 + m * 4 !== buffer.byteLength)
    invalid('Invalid geometry packet');
  const positions = new Float64Array(buffer, 8, n), indices = new Uint32Array(buffer, 8 + n * 8, m);
  for (const v of positions)
    if (!Number.isFinite(v))
      invalid('Invalid vertex');
  for (const i of indices)
    if (i >= n / 3)
      invalid('Invalid index');
  return { positions, indices };
}
const nodeWidth = 11;
export function encodeTree(tree: Bvh): ArrayBuffer {
  const items = tree.nodes.reduce((n, node) => n + node.items.length, 0), data = new Float64Array(2 + tree.nodes.length * nodeWidth + items);
  data[0] = tree.nodes.length;
  data[1] = items;
  let offset = 0;
  tree.nodes.forEach((node, i) => {
    const start = 2 + i * nodeWidth;
    data.set(node.bounds, start);
    data.set([node.parent, node.left, node.right, offset, node.items.length], start + 6);
    data.set(node.items, 2 + tree.nodes.length * nodeWidth + offset);
    offset += node.items.length;
  });
  return data.buffer;
}
export function decodeTree(buffer: ArrayBuffer, triangles: number): Bvh {
  if (buffer.byteLength < 16 || buffer.byteLength % 8)
    invalid('Invalid BVH packet');
  const data = new Float64Array(buffer), count = data[0]!, items = data[1]!;
  if (!Number.isSafeInteger(count) || count < 1 || count > 2 * triangles - 1 || items !== triangles || data.length !== 2 + count * nodeWidth + items)
    invalid('Invalid BVH packet length');
  const nodes: BvhNode[] = [], seen = new Uint8Array(triangles), referenced = new Uint8Array(count);
  let nextItem = 0;
  for (let i = 0; i < count; i++) {
    const start = 2 + i * nodeWidth, bounds = Array.from(data.subarray(start, start + 6)) as unknown as Bounds;
    validBounds(bounds);
    const parent = data[start + 6]!, left = data[start + 7]!, right = data[start + 8]!, offset = data[start + 9]!, length = data[start + 10]!;
    if (![parent, left, right, offset, length].every(Number.isSafeInteger) || offset !== nextItem || length < 0 || offset + length > items || (i === 0 ? parent !== -1 : parent < 0 || parent >= i))
      invalid('Invalid BVH topology');
    if (length) {
      if (left !== -1 || right !== -1 || length > 4)
        invalid('Invalid BVH leaf');
    }
    else {
      if (left <= i || right <= i || left >= count || right >= count || left === right || referenced[left] || referenced[right])
        invalid('Invalid BVH branch');
      referenced[left] = 1;
      referenced[right] = 1;
    }
    const ids: number[] = [];
    for (let j = 0; j < length; j++) {
      const id = data[2 + count * nodeWidth + offset + j]!;
      if (!Number.isSafeInteger(id) || id < 0 || id >= items || seen[id])
        invalid('Invalid BVH item');
      seen[id] = 1;
      ids.push(id);
    }
    nextItem += length;
    nodes.push({ bounds, parent, left, right, items: ids });
  }
  if (nextItem !== items || referenced.subarray(1).some(v => !v))
    invalid('Incomplete BVH');
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i]!, p = nodes[n.parent]!;
    if (p.left !== i && p.right !== i)
      invalid('Invalid BVH parent');
    if (n.bounds.some((v, k) => k < 3 ? v < p.bounds[k]! : v > p.bounds[k]!))
      invalid('Invalid BVH containment');
  }
  return new Bvh({ nodes });
}
