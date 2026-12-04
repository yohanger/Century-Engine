import { emptyBounds, union, overlaps, rayBox } from './Math.js';
export class Bvh {
    leaves = new Map();
    nodes;
    constructor(data) {
        this.nodes = data.nodes;
        this.nodes.forEach((n, i) => n.items.forEach(id => this.leaves.set(id, i)));
    }
    static build(bounds, leafSize = 4) {
        const builder = Bvh.buildSteps(bounds, leafSize);
        let step = builder.next();
        while (!step.done)
            step = builder.next();
        return step.value;
    }
    static *buildSteps(bounds, leafSize = 4) {
        const nodes = [];
        if (!bounds.length)
            return new Bvh({ nodes });
        const stack = [{ ids: bounds.map((_, i) => i), parent: -1, right: false }];
        let completed = 0;
        while (stack.length) {
            const { ids, parent, right } = stack.pop();
            let b = emptyBounds();
            for (const id of ids)
                b = union(b, bounds[id]);
            const index = nodes.length;
            const node = { bounds: b, parent, left: -1, right: -1, items: [] };
            nodes.push(node);
            if (parent >= 0) {
                if (right)
                    nodes[parent].right = index;
                else
                    nodes[parent].left = index;
            }
            if (ids.length <= leafSize) {
                node.items = ids;
                completed += ids.length;
            }
            else {
                let axis = 0;
                for (let k = 1; k < 3; k++)
                    if (b[k + 3] - b[k] > b[axis + 3] - b[axis])
                        axis = k;
                ids.sort((a, c) => (bounds[a][axis] + bounds[a][axis + 3]) - (bounds[c][axis] + bounds[c][axis + 3]) || a - c);
                const mid = ids.length >> 1;
                stack.push({ ids: ids.slice(mid), parent: index, right: true }, { ids: ids.slice(0, mid), parent: index, right: false });
            }
            yield completed / bounds.length;
        }
        return new Bvh({ nodes });
    }
    refit(item, getBounds) {
        let index = this.leaves.get(item);
        let count = 0;
        while (index !== undefined && index >= 0) {
            const n = this.nodes[index];
            let b = emptyBounds();
            if (n.items.length) {
                for (const id of n.items)
                    b = union(b, getBounds(id));
            }
            else
                b = union(this.nodes[n.left].bounds, this.nodes[n.right].bounds);
            n.bounds = b;
            count++;
            index = n.parent;
        }
        return count;
    }
    query(bounds, visit) {
        const stack = this.nodes.length ? [0] : [];
        while (stack.length) {
            const n = this.nodes[stack.pop()];
            if (!overlaps(n.bounds, bounds))
                continue;
            if (n.items.length)
                n.items.forEach(visit);
            else
                stack.push(n.left, n.right);
        }
    }
    ray(o, d, limit, visit) {
        const stack = this.nodes.length ? [0] : [];
        while (stack.length) {
            const n = this.nodes[stack.pop()];
            if (rayBox(n.bounds, o, d, limit()) === Infinity)
                continue;
            if (n.items.length)
                n.items.forEach(visit);
            else {
                const a = rayBox(this.nodes[n.left].bounds, o, d, limit()), b = rayBox(this.nodes[n.right].bounds, o, d, limit());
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
//# sourceMappingURL=Bvh.js.map