// Independent oracle: DFS longest-path depth, not the scheduler's Kahn traversal.
import assert from 'node:assert/strict';
import { batches } from './schedule.mjs';

const ids = ['deploy', 'test', 'build', 'lint'];
const edges = ids.flatMap(a => ids.filter(b => b !== a).map(b => [a, b]));
let dag = 0, cyclic = 0;
for (let mask = 0; mask < 2 ** edges.length; mask++) {
  const tasks = ids.map(id => ({
    id,
    deps: edges.filter(([a], i) => a === id && (mask & (1 << i))).map(([, b]) => b)
  }));
  const map = new Map(tasks.map(t => [t.id, t.deps]));
  function depth(id, path = []) {
    if (path.includes(id)) return Infinity;
    return 1 + Math.max(-1, ...map.get(id).map(dep => depth(dep, [...path, id])));
  }
  const levels = ids.map(id => depth(id));
  if (levels.includes(Infinity)) {
    assert.throws(() => batches(tasks), 'missed cycle: ' + mask);
    cyclic++;
  } else {
    const expected = Array.from({ length: Math.max(...levels) + 1 },
      (_, k) => ids.filter((_, i) => levels[i] === k));
    assert.deepEqual(batches(tasks), expected, 'wrong layers: ' + mask);
    dag++;
  }
}
assert.deepEqual([dag, cyclic], [543, 3553]);
console.log('PASS 4096 directed graphs without self-loops | 543 DAGs | 3553 cyclic');
