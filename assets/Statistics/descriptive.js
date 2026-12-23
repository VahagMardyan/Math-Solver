import { check, list, nat, number, sum } from './numbers.js'
const { abs, exp, log, log1p, expm1, sqrt, floor, ceil, min, max, PI } = Math
const average = a => sum(a) / a.length
function quant(a, q) {
  const i = (a.length - 1) * q, k = floor(i)
  return a[k] + (i - k) * (a[min(k + 1, a.length - 1)] - a[k])
}
function ranks(a) {
  let ix = a.map((_, i) => i).sort((i, j) => a[i] - a[j]), result = []
  for (let i = 0; i < a.length;) {
    let k = i + 1
    while (k < a.length && a[ix[k]] === a[ix[i]]) k++
    for (let h = i; h < k; h++)result[ix[h]] = (i + k + 1) / 2
    i = k
  }
  return result
}
function paired(x, y) {
  const xm = average(x), ym = average(y)
  const xx = sum(x.map(v => (v - xm) ** 2)), yy = sum(y.map(v => (v - ym) ** 2))
  const xy = sum(x.map((v, i) => (v - xm) * (y[i] - ym)))
  const slope = xx ? xy / xx : null, intercept = xx ? ym - slope * xm : null
  const r = xx && yy ? max(-1, min(1, xy / sqrt(xx * yy))) : null
  return { slope, intercept, pearson: r, r2: r == null ? null : r * r, cov: xy / x.length, sampleCov: x.length > 1 ? xy / (x.length - 1) : null }
}
export class DescriptiveStatistics {
  constructor(distributions) { this.distributions = distributions }
  calculate(data, kind, aux, order = 3, pct = 90, bins = 0, level = 95) {
    let x = list(data), y = null, w = null
    if (kind !== 'raw') {
      let z = list(aux); check(z.length === x.length, 'pairSize')
      if (kind === 'pair') y = z
      if (kind === 'freq') {
        z.forEach(v => nat(v, 0, 10000)); check(sum(z) > 0 && sum(z) <= 10000, 'dataLimit')
        x = x.flatMap((v, i) => Array(z[i]).fill(v))
      }
      if (kind === 'weights') {
        check(z.every(v => v >= 0) && abs(sum(z) - 1) < 1e-9, 'weightsError')
        w = z.map(v => v / sum(z))
      }
    }
    nat(order, 0, 20); nat(bins, 0, 100); check(pct >= 0 && pct <= 100, 'percentRange')
    check([...x, ...(y || [])].every(v => abs(v) <= 1e12), 'dataRange')
    const n = x.length
    const pairs = new Map()
    x.forEach((v, i) => { if (!w || w[i] > 0) pairs.set(v, (pairs.get(v) || 0) + (w ? w[i] : 1)) })
    const counts = [...pairs.entries()].sort((a, b) => a[0] - b[0])
    const a = x.slice().sort((a, b) => a - b)
    const lo = counts[0][0], hi = counts[counts.length - 1][0]
    const ev = fn => sum(x.map((v, i) => fn(v) * (w ? w[i] : 1))) / (w ? 1 : n)
    const mean = lo === hi ? lo : ev(v => v)
    const centered = k => ev(v => (v - mean) ** k)
    const variance = centered(2), sd = sqrt(variance)
    const sampleVar = n > 1 && !w ? variance * n / (n - 1) : null
    const quantile = q => {
      if (!w) return quant(a, q)
      let s = 0
      for (const [v, p] of counts) if ((s += p) >= q - 1e-14) return v
      return hi
    }
    const median = quantile(.5), q1 = quantile(.25), q3 = quantile(.75), iqr = q3 - q1
    const peak = max(...counts.map(v => v[1]))
    const modes = counts.filter(([v, f]) => f === peak).map(z => z[0])
    const desc = {
      n: w ? counts.length : n, mean, median, modes: !w && peak === 1 && n > 1 ? [] : modes, variance, sd,
      lo, hi, range: hi - lo, q1, q3, iqr, percentile: quantile(pct / 100), meanDev: ev(v => abs(v - mean)),
      rms: sqrt(ev(v => v * v)), skew: sd ? centered(3) / sd ** 3 : null,
      kurt: sd ? centered(4) / variance ** 2 : null, excess: sd ? centered(4) / variance ** 2 - 3 : null,
      cv: mean !== 0 ? 100 * sd / abs(mean) : null, rawMoment: ev(v => v ** order),
      centralMoment: order === 1 ? 0 : centered(order), standardMoment: sd ? ev(v => ((v - mean) / sd) ** order) : null
    }
    if (!w) {
      const se = n > 1 ? sqrt(sampleVar / n) : null
      Object.assign(desc, {
        sum: sum(x), sumSq: sum(x.map(v => v * v)), sampleVar, sampleSD: n > 1 ? sqrt(sampleVar) : null, se,
        geomMean: lo > 0 ? exp(average(x.map(log))) : lo === 0 ? 0 : null, harmMean: lo > 0 ? 1 / average(x.map(v => 1 / v)) : null,
        mad: quant(x.map(v => abs(v - median)).sort((a, b) => a - b), .5),
        outliers: x.filter(v => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr).length
      })
      if (n > 1) {
        const margin = se * this.distributions.model('student', [n - 1]).quantile(.5 + level / 200)
        desc.ci = [mean - margin, mean + margin]
      }
    }
    if (y) {
      const fit = paired(x, y), ym = average(y)
      Object.assign(desc, fit, { spearman: paired(ranks(x), ranks(y)).pearson, meanY: ym, varY: average(y.map(v => (v - ym) ** 2)) })
    }
    let total = 0
    const cdf = counts.map(([v, f]) => [v, total += w ? f : f / n])
    cdf[cdf.length - 1][1] = 1
    const nb = hi === lo ? 1 : bins || min(50, ceil(Math.log2(n) + 1)), dx = hi === lo ? 1 : (hi - lo) / nb, origin = hi === lo ? lo - .5 : lo
    const hist = Array.from({ length: nb }, (_, i) => [origin + (i + .5) * dx, 0])
    for (let [v, f] of counts) hist[min(nb - 1, max(0, floor((v - origin) / dx)))][1] += f
    return { x, y, w, a, desc, counts, cdf, hist, dx }
  }
}
