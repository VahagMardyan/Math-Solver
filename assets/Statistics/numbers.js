export function check(ok, id = 'checkFields') { if (!ok) throw new Error(id) }
export function number(v) {
  const a = String(v).trim().replace(/−/g, '-').split('/')
  check(a.length <= 2 && a.every(z => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(z.trim())), 'badNumber')
  const n = Number(a[0]) / (a.length === 1 ? 1 : Number(a[1]))
  check(Number.isFinite(n), 'badNumber')
  return n
}
export function list(v) {
  const parts = String(v).trim().split(/[,;\s]+/).filter(Boolean)
  check(parts.length > 0, 'dataEmpty'); check(parts.length <= 10000, 'dataLimit')
  return parts.map(number)
}
export function nat(v, lo = 0, hi = 2000) { check(Number.isInteger(v) && v >= lo && v <= hi, 'integerRange'); return v }
export function sum(a) {
  let s = 0, c = 0
  for (const v of a) { let y = v - c, t = s + y; c = (t - s) - y; s = t }
  return s
}
