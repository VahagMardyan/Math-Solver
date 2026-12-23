import { check, list, nat, number, sum } from './numbers.js'
const { min, expm1, log1p } = Math
const clip = p => Math.max(0, Math.min(1, p))
function fact(n, k = 1) {
  nat(n); nat(k, 1)
  let a = 1n
  for (let i = n; i > 0; i -= k)a *= BigInt(i)
  return a
}
function choose(n, k) {
  check(k >= 0 && k <= n, 'kRange')
  k = min(k, n - k)
  let a = 1n
  for (let i = 1; i <= k; i++)a = a * BigInt(n - k + i) / BigInt(i)
  return a
}
export class Counting {
  constructor(distributions) { this.distributions = distributions }
  calculate(op, inputs) {
    if (op === 'multinomial') {
      const counts = list(inputs[0]); counts.forEach(k => nat(k))
      return fact(sum(counts)) / counts.reduce((v, k) => v * fact(k), 1n)
    }
    const a = inputs.map(number), [n, k, r] = a
    if (['classic', 'union', 'inter', 'conditional', 'bayes', 'atleast', 'total', 'comp', 'indep', 'binProb'].includes(op)) {
      const prob = p => { check(p >= 0 && p <= 1, 'probRange'); return p }
      if (op === 'classic') { check(nat(k, 1, 1e12) >= nat(n, 0, 1e12), 'kRange'); return n / k }
      if (op === 'atleast') { prob(n); nat(k, 1, 1e9); return -expm1(k * log1p(-n)) }
      if (op === 'binProb') { nat(n, 0, 1000); nat(k); check(k <= n, 'kRange'); prob(r); return this.distributions.model('binomial', [n, r]).pdf(k) }
      a.forEach(prob)
      if (op === 'comp') return 1 - n
      if (op === 'indep') return n * k
      if (op === 'inter') { check(n > 0, 'undefinedProb'); return n * k }
      if (op === 'union') { check(r <= min(n, k) && r >= n + k - 1 - 1e-14, 'badIntersection'); return clip(n + k - r) }
      if (op === 'conditional') { check(k > 0, 'undefinedProb'); check(n <= k, 'badIntersection'); return n / k }
      const total = n * k + (1 - n) * r
      if (op === 'total') return total
      check(total > 0, 'undefinedProb'); return n * k / total
    }
    nat(n); if (k !== undefined) nat(k)
    switch (op) {
      case 'factorial': return fact(n)
      case 'double': return fact(n, 2)
      case 'multi': return fact(n, k)
      case 'subfact': {
        let a = 1n, b = 0n
        for (let i = 2; i <= n; i++) [a, b] = [b, BigInt(i - 1) * (a + b)]
        return n === 0 ? a : b
      }
      case 'perm': check(k <= n, 'kRange'); return fact(n) / fact(n - k)
      case 'permRep': return BigInt(n) ** BigInt(k)
      case 'comb': return choose(n, k)
      case 'combRep': return n === 0 ? (k === 0 ? 1n : 0n) : choose(n + k - 1, k)
      case 'circle': return fact(nat(n, 1) - 1)
      case 'catalan': return choose(2 * n, n) / BigInt(n + 1)
      case 'fall': return k > n ? 0n : fact(n) / fact(n - k)
      case 'rise': { let a = 1n; for (let i = 0; i < k; i++)a *= BigInt(n + i); return a }
    }
    throw Error('checkFields')
  }
}
