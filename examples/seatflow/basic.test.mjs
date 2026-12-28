import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from './seats.mjs'
import { report } from './report.mjs'
test('名额充足',()=>assert.deepEqual(register(3,['A','B']).confirmed,['A','B']))
test('未满员时保留原有显示',()=>assert.equal(report(3,['A','B']),'已报名：A、B'))
