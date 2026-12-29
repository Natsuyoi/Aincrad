// Task -> unique prerequisites, preserving input order.
export function buildGraph(tasks) {
  const graph = new Map();
  for (const { id, deps } of tasks) {
    if (graph.has(id)) throw new Error(`Duplicate ID: ${id}`);
    graph.set(id, [...new Set(deps)]);
  }
  for (const [id, deps] of graph) {
    for (const dep of deps) {
      if (!graph.has(dep)) {
        throw new Error(`Missing dependency: ${dep} for ${id}`);
      }
    }
  }
  return graph;
}
