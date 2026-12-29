import { buildGraph } from './graph.mjs';

export function batches(tasks) {
  const graph = buildGraph(tasks);
  const order = new Map();
  const degree = new Map();
  const dependents = new Map();
  let ready = [];

  for (const [id, deps] of graph) {
    order.set(id, order.size);
    degree.set(id, deps.length);
    dependents.set(id, []);
    if (deps.length === 0) ready.push(id);
  }
  for (const [id, deps] of graph) {
    for (const dep of deps) dependents.get(dep).push(id);
  }

  const result = [];
  let processed = 0;
  while (ready.length) {
    result.push(ready);
    processed += ready.length;
    const next = [];
    for (const id of ready) {
      for (const child of dependents.get(id)) {
        const remaining = degree.get(child) - 1;
        degree.set(child, remaining);
        if (remaining === 0) next.push(child);
      }
    }
    ready = next.sort((a, b) => order.get(a) - order.get(b));
  }
  if (processed !== graph.size) throw new Error('Dependency cycle detected');
  return result;
}
