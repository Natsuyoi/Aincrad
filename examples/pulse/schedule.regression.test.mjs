import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph } from './graph.mjs';
import { batches } from './schedule.mjs';

test('reversed input cannot deploy before prerequisites', () => {
  assert.deepEqual(batches([
    { id: 'deploy', deps: ['build'] },
    { id: 'build', deps: [] }
  ]), [['build'], ['deploy']]);
});

test('duplicate dependencies count once', () => {
  const tasks = [
    { id: 'deploy', deps: ['test', 'test', 'lint'] },
    { id: 'test', deps: ['build', 'build'] },
    { id: 'build', deps: [] },
    { id: 'lint', deps: ['build'] }
  ];
  assert.deepEqual(buildGraph(tasks).get('deploy'), ['test', 'lint']);
  assert.deepEqual(batches(tasks), [['build'], ['test', 'lint'], ['deploy']]);
});

test('parallel batches preserve input order across different parents', () => {
  assert.deepEqual(batches([
    { id: 'finish', deps: ['x', 'y', 'a'] },
    { id: 'y', deps: ['b'] },
    { id: 'x', deps: ['a'] },
    { id: 'a', deps: [] },
    { id: 'b', deps: [] }
  ]), [['a', 'b'], ['y', 'x'], ['finish']]);
});

test('duplicate IDs reject the entire plan', () => {
  const tasks = [{ id: 'a', deps: [] }, { id: 'a', deps: [] }];
  assert.throws(() => buildGraph(tasks), /duplicate ID: a/i);
  assert.throws(() => batches(tasks), /duplicate ID: a/i);
});

test('missing dependencies reject the entire plan', () => {
  const tasks = [{ id: 'a', deps: [] }, { id: 'b', deps: ['missing'] }];
  assert.throws(() => buildGraph(tasks), /missing dependency: missing/i);
  assert.throws(() => batches(tasks), /missing dependency: missing/i);
});

test('cycles reject even a partially schedulable graph', () => {
  assert.throws(() => batches([
    { id: 'ready', deps: [] },
    { id: 'a', deps: ['b'] },
    { id: 'b', deps: ['a'] }
  ]), /cycle/i);
  assert.throws(() => batches([{ id: 'a', deps: ['a'] }]), /cycle/i);
});

test('two independent tasks share one batch in input order', () => {
  const tasks = [{ id: 'a', deps: [] }, { id: 'b', deps: [] }];
  assert.deepEqual(batches(tasks), [['a', 'b']]);
  assert.deepEqual(batches([...tasks].reverse()), [['b', 'a']]);
});

test('empty, single and ordered chain retain baseline behavior', () => {
  assert.deepEqual(batches([]), []);
  const tasks = [{ id: 'a', deps: [] }];
  assert.deepEqual(batches(tasks), [['a']]);
  tasks.push({ id: 'b', deps: ['a'] });
  assert.deepEqual(batches(tasks), [['a'], ['b']]);
});
