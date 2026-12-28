export function register(capacity, names) {
  const confirmed = []
  const waitlist = []
  const seen = new Set()
  for (const name of names) {
    if (seen.has(name)) continue
    seen.add(name)
    if (confirmed.length < capacity) confirmed.push(name)
    else waitlist.push(name)
  }
  return { confirmed, waitlist }
}
