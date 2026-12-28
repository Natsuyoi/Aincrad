import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from './seats.mjs'
import { report } from './report.mjs'

test('超员时正式名单不超额，候补保持报名顺序', () => {
  const names = ['甲', '乙', '丙']
  assert.deepEqual(register(1, names), {
    confirmed: ['甲'],
    waitlist: ['乙', '丙']
  })
  assert.equal(report(1, names), '已报名：甲；候补：乙、丙')
})

test('正式和候补名单均按姓名首次出现去重', () => {
  const names = ['甲', '甲', '乙', '乙']
  assert.deepEqual(register(1, names), {
    confirmed: ['甲'],
    waitlist: ['乙']
  })
  assert.equal(report(1, names), '已报名：甲；候补：乙')
})

test('重复报名不占名额且不改变候补顺序', () => {
  const names = ['甲', '甲', '乙', '丁', '丙', '丁', '乙']
  assert.deepEqual(register(2, names), {
    confirmed: ['甲', '乙'],
    waitlist: ['丁', '丙']
  })
  assert.equal(report(2, names), '已报名：甲、乙；候补：丁、丙')
})

test('零名额时全部去重后候补', () => {
  const names = ['甲', '乙', '甲']
  assert.deepEqual(register(0, names), {
    confirmed: [],
    waitlist: ['甲', '乙']
  })
  assert.equal(report(0, names), '已报名：；候补：甲、乙')
})

test('恰好满员时不追加候补信息', () => {
  const names = ['甲', '乙']
  assert.deepEqual(register(2, names), {
    confirmed: ['甲', '乙'],
    waitlist: []
  })
  assert.equal(report(2, names), '已报名：甲、乙')
})

test('满员后仅有重复报名时候补名单为空且不显示候补', () => {
  const names = ['甲', '乙', '丙', '甲', '丙', '乙']
  assert.deepEqual(register(3, names), {
    confirmed: ['甲', '乙', '丙'],
    waitlist: []
  })
  assert.equal(report(3, names), '已报名：甲、乙、丙')
})

test('未满员时保持原有顺序和显示', () => {
  const names = ['乙', '甲']
  assert.deepEqual(register(3, names), {
    confirmed: ['乙', '甲'],
    waitlist: []
  })
  assert.equal(report(3, names), '已报名：乙、甲')
})

test('空报名名单保持原有显示', () => {
  assert.deepEqual(register(2, []), { confirmed: [], waitlist: [] })
  assert.equal(report(2, []), '已报名：')
})

test('不可迭代的报名名单仍抛出类型错误', () => {
  assert.throws(() => register(2, null), TypeError)
  assert.throws(() => report(2, null), TypeError)
})
