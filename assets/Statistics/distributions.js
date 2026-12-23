import { check, nat, sum } from './numbers.js'
const { abs, exp, log, log1p, expm1, sqrt, floor, ceil, min, max, PI } = Math
const clip = p => max(0, min(1, p))
const norm = z => exp(-z * z / 2) / sqrt(2 * PI)
export class DistributionFactory {
  constructor(j) {
    this.laws = new Map()
    const lg = j.gammaln
    // Regularized incomplete gamma. Compute the small tail directly.
    function gamma(a, x, upper = false) {
      if (x <= 0) return upper ? 1 : 0
      if (x === Infinity) return upper ? 0 : 1
      const f = exp(a * log(x) - x - lg(a))
      if (x < a + 1) {
        let t = 1 / a, s = t
        for (let i = 1; i <= 4096; i++) { t *= x / (a + i); s += t; if (abs(t) < 1e-15 * s) break }
        return clip(upper ? 1 - s * f : s * f)
      }
      let b = x + 1 - a, c = 1e290, d = 1 / b, h = d
      for (let i = 1; i <= 4096; i++) {
        const z = i * (a - i); b += 2
        d = 1 / ((b + z * d) || 1e-290); c = b + z / c || 1e-290
        h *= c * d; if (abs(c * d - 1) < 1e-14) break
      }
      return clip(upper ? h * f : 1 - h * f)
    }
    const Phi = z => abs(z) < 5 ? .5 * (1 + j.erf(z / Math.SQRT2)) : z < 0 ? gamma(.5, z * z / 2, true) / 2 : 1 - gamma(.5, z * z / 2, true) / 2
    const lchoose = (n, k) => lg(n + 1) - lg(k + 1) - lg(n - k + 1)
    Object.assign(this, {j, lg, Phi, gamma, lchoose})

    this.register('normal', params => this.normalLaw(params))
    this.register('lognormal', params => this.lognormalLaw(params))
    this.register('uniform', params => this.uniformLaw(params))
    this.register('exponential', params => this.exponentialLaw(params))
    this.register('student', params => this.studentLaw(params))
    this.register('chi2', params => this.gammaLaw(params, 'chi2'))
    this.register('gamma', params => this.gammaLaw(params, 'gamma'))
    this.register('beta', params => this.betaLaw(params))
    this.register('fisher', params => this.fisherLaw(params))
    this.register('bernoulli', params => this.binomialLaw(params, 'bernoulli'))
    this.register('binomial', params => this.binomialLaw(params, 'binomial'))
    this.register('poisson', params => this.poissonLaw(params))
    this.register('geometric', params => this.geometricLaw(params))
    this.register('hyper', params => this.hyperLaw(params))
  }

  register(name, factory) {
    if (this.laws.has(name)) throw new Error("Duplicate distribution: " + name)
    this.laws.set(name, factory)
  }

  model(kind, p) {
    const factory = this.laws.get(kind)
    check(factory, "checkFields")
    check(p.every(Number.isFinite), "badNumber")
    return new Distribution(factory(p))
  }

  normalLaw([a, b]) {
    check(b > 0, 'positiveParam')
    return {
      mean: a, median: a, variance: b*b, domain: [a - 4*b, a + 4*b],
      pdf: x => norm((x - a) / b) / b,
      cdf: x => this.Phi((x - a) / b),
      sf: x => this.Phi((a - x) / b)
    }
  }

  lognormalLaw([a, b]) {
    check(b > 0, 'positiveParam')
    const mean = exp(a + b*b/2)
    return {
      mean, median: exp(a), variance: expm1(b*b) * mean * mean,
      low: 0, domain: [0, exp(a + 2.6*b)],
      pdf: x => x <= 0 ? 0 : norm((log(x) - a) / b) / (x * b),
      cdf: x => x <= 0 ? 0 : this.Phi((log(x) - a) / b),
      sf: x => x <= 0 ? 1 : this.Phi((a - log(x)) / b)
    }
  }

  uniformLaw([a, b]) {
    check(a < b, 'uniformOrder')
    const low = a
    const high = b
    const mean = (a + b) / 2
    const variance = (b - a) ** 2 / 12
    const domain = [a - (b - a) * .15, b + (b - a) * .15]
    const pdf = x => x < a || x > b ? 0 : 1 / (b - a)
    const cdf = x => clip((x - a) / (b - a))
    const sf = x => clip((b - x) / (b - a))
    return { mean, variance, low, high, domain, pdf, cdf, sf, median: mean }
  }

  exponentialLaw([a]) {
    check(a > 0, 'positiveParam')
    const low = 0
    const mean = 1 / a
    const variance = mean * mean
    const domain = [0, 6 / a]
    const pdf = x => x < 0 ? 0 : a * exp(-a * x)
    const cdf = x => x <= 0 ? 0 : -expm1(-a * x)
    const sf = x => x <= 0 ? 1 : exp(-a * x)
    return { mean, variance, low, domain, pdf, cdf, sf }
  }

  studentLaw([a]) {
    const { j, lg } = this
    check(a > 0, 'positiveParam')
    const mean = a > 1 ? 0 : null
    const variance = a > 2 ? a / (a - 2) : a > 1 ? Infinity : null
    const domain = [-6, 6]
    const base = exp(lg((a + 1) / 2) - lg(a / 2)) / sqrt(a * PI)
    const pdf = x => base * (1 + x * x / a) ** (-(a + 1) / 2)
    const cdf = x => { const t = .5 * j.ibeta(a / (a + x * x), a / 2, .5); return x < 0 ? t : 1 - t }
    const sf = x => cdf(-x)
    return { mean, variance, domain, pdf, cdf, sf, median: 0 }
  }

  gammaLaw([a, b], kind) {
    const { lg, gamma } = this
    const k = kind === 'gamma' ? a : a / 2, theta = kind === 'gamma' ? b : 2
    check(k > 0 && theta > 0, 'positiveParam')
    const low = 0
    const mean = k * theta
    const variance = k * theta * theta
    const domain = [max(0, mean - 5 * sqrt(variance)), mean + 5 * sqrt(variance)]
    const pdf = x => x < 0 ? 0 : x === 0 ? (k === 1 ? 1 / theta : k > 1 ? 0 : Infinity) : exp((k - 1) * log(x / theta) - x / theta - lg(k)) / theta
    const cdf = x => gamma(k, x / theta)
    const sf = x => gamma(k, x / theta, true)
    return { mean, variance, low, domain, pdf, cdf, sf }
  }

  betaLaw([a, b]) {
    const { j, lg } = this
    check(a > 0 && b > 0, 'positiveParam')
    const low = 0
    const high = 1
    const mean = a / (a + b)
    const variance = mean * (1 - mean) / (a + b + 1)
    const domain = [0, 1]
    const lb = lg(a + b) - lg(a) - lg(b)
    const pdf = x => x < 0 || x > 1 ? 0 : x === 0 ? (a === 1 ? b : a > 1 ? 0 : Infinity) : x === 1 ? (b === 1 ? a : b > 1 ? 0 : Infinity) : exp(lb + (a - 1) * log(x) + (b - 1) * log1p(-x))
    const cdf = x => x <= 0 ? 0 : x >= 1 ? 1 : j.ibeta(x, a, b)
    const sf = x => x <= 0 ? 1 : x >= 1 ? 0 : j.ibeta(1 - x, b, a)
    return { mean, variance, low, high, domain, pdf, cdf, sf, median: a === b ? .5 : undefined }
  }

  fisherLaw([a, b]) {
    const { j, lg } = this
    check(a > 0 && b > 0, 'positiveParam')
    const low = 0
    const mean = b > 2 ? b / (b - 2) : null
    const variance = b > 4 ? 2 * b * b * (a + b - 2) / (a * (b - 2) ** 2 * (b - 4)) : b > 2 ? Infinity : null
    const domain = [0, 6]
    const lb = lg((a + b) / 2) - lg(a / 2) - lg(b / 2)
    const pdf = x => x < 0 ? 0 : x === 0 ? (a === 2 ? 1 : a > 2 ? 0 : Infinity) : exp(lb + a / 2 * log(a / b) + (a / 2 - 1) * log(x) - (a + b) / 2 * log1p(a * x / b))
    const cdf = x => x <= 0 ? 0 : j.ibeta(a * x / (a * x + b), a / 2, b / 2)
    const sf = x => x <= 0 ? 1 : j.ibeta(b / (a * x + b), b / 2, a / 2)
    return { mean, variance, low, domain, pdf, cdf, sf }
  }

  binomialLaw([a, b], kind) {
    const { lchoose } = this
    const n = kind === 'bernoulli' ? 1 : nat(a, 0, 1000), q = kind === 'bernoulli' ? a : b
    check(q >= 0 && q <= 1, 'probRange')
    const mean = n * q
    const variance = mean * (1 - q)
    const mass = Distribution.finite(0, n, k => q === 0 || q === 1 ? (k === mean ? 0 : -Infinity) : lchoose(n, k) + k * log(q) + (n - k) * log1p(-q))
    return { mean, variance, ...mass }
  }

  poissonLaw([a]) {
    const { lg, gamma } = this
    check(a >= 0 && a <= 1000, 'checkFields')
    const low = 0
    const mean = a
    const variance = a
    const discrete = true
    const pdf = x => x < 0 || !Number.isInteger(x) ? 0 : a === 0 ? +(x === 0) : exp(x * log(a) - a - lg(x + 1))
    const cdf = x => x < 0 ? 0 : x > 10000 ? 1 : gamma(floor(x) + 1, a, true)
    const sf = x => x < 0 ? 1 : x > 10000 ? 0 : gamma(floor(x) + 1, a)
    return { mean, variance, low, discrete, pdf, cdf, sf }
  }

  geometricLaw([a]) {
    check(a > 0 && a <= 1, 'geoRange')
    const low = 1
    const discrete = true
    const mean = 1 / a
    const variance = (1 - a) / a ** 2
    const pdf = x => x >= 1 && Number.isInteger(x) ? a * (1 - a) ** (x - 1) : 0
    const cdf = x => x < 1 ? 0 : -expm1(floor(x) * log1p(-a))
    const sf = x => x < 1 ? 1 : exp(floor(x) * log1p(-a))
    return { mean, variance, low, discrete, pdf, cdf, sf, inverse: q => a === 1 ? 1 : max(1, ceil(log1p(-q) / log1p(-a) - 1e-13)) }
  }

  hyperLaw([a, b, c]) {
    const { lchoose } = this
    const N = nat(a, 1, 10000), K = nat(b, 0, 10000), n = nat(c, 0, 10000)
    check(K <= N && n <= N, 'hyperRange')
    const mean = n * K / N
    const variance = N === 1 ? 0 : mean * (1 - K / N) * (N - n) / (N - 1)
    const mass = Distribution.finite(max(0, n - N + K), min(K, n), k => lchoose(K, k) + lchoose(N - K, n - k) - lchoose(N, n))
    return { mean, variance, ...mass }
  }
}

export class Distribution {
  constructor(law) {
    Object.assign(this, {low: -Infinity, high: Infinity, discrete: false}, law)
    if (this.discrete) {
      const {mean, variance, low, high} = this
      const span = max(4, 4.5 * sqrt(variance))
      this.domain = [max(low, floor(mean - span)) - .7, min(high, ceil(mean + span)) + .7]
    }
    check(this.domain.every(Number.isFinite) && this.domain[1] > this.domain[0], 'checkFields')
  }

  static finite(start, end, logp) {
    const mass = Array.from({ length: end - start + 1 }, (_, i) => exp(logp(i + start)))
    const total = sum(mass); check(total > 0, 'checkFields')
    const left = [], right = []
    let s = 0
    for (let i = 0; i < mass.length; i++) { mass[i] /= total; left.push(clip(s += mass[i])) }
    s = 0
    for (let i = mass.length - 1; i >= 0; i--) { right[i] = clip(s); s += mass[i] }
    const pdf = x => mass[x - start] ?? 0
    const cdf = x => x < start ? 0 : x >= end ? 1 : left[floor(x) - start]
    const sf = x => x < start ? 1 : x >= end ? 0 : right[floor(x) - start]
    return {discrete: true, low: start, high: end, pdf, cdf, sf}
  }

  interval(l, r) {
    const { discrete, cdf, sf } = this
    if (discrete) { l = ceil(l); r = floor(r); if (r < l) return 0; l-- }
    if (r <= l) return 0
    return clip(cdf(l) > .5 ? sf(l) - sf(r) : cdf(r) - cdf(l))
  }

  quantile(q) {
    check(q > 0 && q < 1, 'quantRange')
    if (q === .5 && this.median !== undefined) return this.median
    if (this.inverse) return this.inverse(q)
    const {domain, cdf, discrete, low, high} = this
    let [l, r] = domain, step = r - l
    for (let i = 0; i < 90 && cdf(l) >= q; i++)l -= step *= 2
    step = domain[1] - domain[0]
    for (let i = 0; i < 90 && cdf(r) < q; i++)r += step *= 2
    if (discrete) {
      l = floor(l); r = ceil(r)
      while (r - l > 1) { let mid = floor((l + r) / 2); if (cdf(mid) >= q * (1 - 2e-14)) r = mid; else l = mid }
      return max(low, min(high, r))
    }
    if (low !== -Infinity) l = max(l, low)
    if (high !== Infinity) r = min(r, high)
    for (let i = 0; i < 110; i++) { let mid = (l + r) / 2; if (mid === r || mid === l) break; if (cdf(mid) >= q) r = mid; else l = mid }
    return (l + r) / 2
  }
}
