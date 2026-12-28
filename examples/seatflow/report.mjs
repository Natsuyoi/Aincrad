import { register } from './seats.mjs'
export function report(capacity, names) {
  const { confirmed, waitlist } = register(capacity, names)
  const result = '已报名：' + confirmed.join('、')
  return waitlist.length ? result + '；候补：' + waitlist.join('、') : result
}
