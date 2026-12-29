import test from 'node:test';
import assert from 'node:assert/strict';
import { batches } from './schedule.mjs';
test('empty',()=>assert.deepEqual(batches([]),[]));
test('single',()=>assert.deepEqual(batches([{id:'a',deps:[]}]),[['a']]));
test('chain',()=>assert.deepEqual(batches([{id:'a',deps:[]},{id:'b',deps:['a']}]),[['a'],['b']]));
