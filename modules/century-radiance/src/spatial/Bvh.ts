import { emptyBounds, union, overlaps, rayBox, type Bounds, type Vec3 } from './Math.js';
export interface BvhNode {
  bounds: Bounds;
  parent: number;
  left: number;
  right: number;
  items: number[];
}
export interface BvhData {
  nodes: BvhNode[];
}
export class Bvh {
  private readonly leaves = new Map<number, number>();
  readonly nodes: BvhNode[];
  constructor(data: BvhData) {
    this.nodes = data.nodes;
    this.nodes.forEach((n, i) => n.items.forEach(id => this.leaves.set(id, i)));
  }
  static build(bounds: readonly Bounds[], leafSize = 4): Bvh {
    const builder = Bvh.buildSteps(bounds, leafSize);
    let step = builder.next();
    while (!step.done)
      step = builder.next();
    return step.value;
  }
  static *buildSteps(bounds: readonly Bounds[], leafSize = 4): Generator<number, Bvh, void> {
    const nodes: BvhNode[] = [];
    if (!bounds.length)
      return new Bvh({ nodes });
    const stack: {
      ids: number[];
      parent: number;
      right: boolean;
    }[] = [{ ids: bounds.map((_, i) => i), parent: -1, right: false }];
    let completed = 0;
    while (stack.length) {
      const { ids, parent, right } = stack.pop()!;
      let b = emptyBounds();
      for (const id of ids)
        b = union(b, bounds[id]!);
      const index = nodes.length;
      const node: BvhNode = { bounds: b, parent, left: -1, right: -1, items: [] };
      nodes.push(node);
      if (parent >= 0) {
        if (right)
          nodes[parent]!.right = index;
        else
          nodes[parent]!.left = index;
      }
      if (ids.length <= leafSize) {
        node.items = ids;
        completed += ids.length;
      }
      else {
        let axis = 0;
        for (let k = 1; k < 3; k++)
          if (b[k + 3]! - b[k]! > b[axis + 3]! - b[axis]!)
            axis = k;
        ids.sort((a, c) => (bounds[a]![axis]! + bounds[a]![axis + 3]!) - (bounds[c]![axis]! + bounds[c]![axis + 3]!) || a - c);
        const mid = ids.length >> 1;
        stack.push({ ids: ids.slice(mid), parent: index, right: true }, { ids: ids.slice(0, mid), parent: index, right: false });
      }
      yield completed / bounds.length;
    }
    return new Bvh({ nodes });
  }
  refit(item: number, getBounds: (id: number) => Bounds): number {
    let index = this.leaves.get(item);
    let count = 0;
    while (index !== undefined && index >= 0) {
      const n = this.nodes[index]!;
      let b = emptyBounds();
      if (n.items.length) {
        for (const id of n.items)
          b = union(b, getBounds(id));
      }
      else
        b = union(this.nodes[n.left]!.bounds, this.nodes[n.right]!.bounds);
      n.bounds = b;
      count++;
      index = n.parent;
    }
    return count;
  }
  query(bounds: Bounds, visit: (id: number) => void): void {
    const stack = this.nodes.length ? [0] : [];
    while (stack.length) {
      const n = this.nodes[stack.pop()!]!;
      if (!overlaps(n.bounds, bounds))
        continue;
      if (n.items.length)
        n.items.forEach(visit);
      else
        stack.push(n.left, n.right);
    }
  }
  ray(o: Vec3, d: Vec3, limit: () => number, visit: (id: number) => void): void {
    const stack = this.nodes.length ? [0] : [];
    while (stack.length) {
      const n = this.nodes[stack.pop()!]!;
      if (rayBox(n.bounds, o, d, limit()) === Infinity)
        continue;
      if (n.items.length)
        n.items.forEach(visit);
      else {
        const a = rayBox(this.nodes[n.left]!.bounds, o, d, limit()), b = rayBox(this.nodes[n.right]!.bounds, o, d, limit());
        if (a <= b) {
          if (b !== Infinity)
            stack.push(n.right);
          if (a !== Infinity)
            stack.push(n.left);
        }
        else {
          if (a !== Infinity)
            stack.push(n.left);
          if (b !== Infinity)
            stack.push(n.right);
        }
      }
    }
  }
}
