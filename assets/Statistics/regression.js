import { check, sum } from './numbers.js'
const average = a => sum(a) / a.length
export function scores(y, residual, predictors) {
  const n = y.length, mean = average(y)
  const sse = sum(residual.map(v => v * v)), sst = sum(y.map(v => (v - mean) ** 2))
  check(Number.isFinite(sse) && Number.isFinite(sst), 'fitRank')
  const r2 = sst > 0 && Math.max(...y) !== Math.min(...y) ? 1 - sse / sst : null
  const omitted = y.reduce((count, v) => count + (v === 0), 0)
  const percentage = sum(residual.map((v, i) => y[i] === 0 ? 0 : Math.abs(v / y[i])))
  return {
    r2, adjusted: r2 !== null && n > predictors + 1 ? 1 - (1 - r2) * (n - 1) / (n - predictors - 1) : null,
    rmse: Math.sqrt(sse / n), mae: average(residual.map(Math.abs)), sse,
    mape: omitted === n ? null : percentage / (n - omitted) * 100, omitted
  }
}

// Householder QR on a centered, scaled Vandermonde matrix. Avoid normal equations.
export class Regression {
  constructor() { this.kinds = ['poly1', 'poly2', 'poly3', 'poly4', 'poly5', 'poly6', 'logFit', 'expFit', 'powerFit'] }
  polynomial(x, y, d) {
    const m = x.length, n = d + 1
    check(m >= n, 'fitCount')
    const center = average(x), scale = Math.max(...x.map(v => Math.abs(v - center)))
    check(scale > 0 && new Set(x).size >= n, 'fitRank')
    const z = x.map(v => (v - center) / scale)
    const A = z.map((v, i) => [...Array.from({ length: n }, (_, k) => v ** k), y[i]])
    for (let k = 0; k < n; k++) {
      let norm = 0
      for (let i = k; i < m; i++)norm = Math.hypot(norm, A[i][k])
      check(norm > 1e-12 * Math.sqrt(m), 'fitRank')
      const sign = A[k][k] < 0 ? -1 : 1
      const u = A.slice(k).map(row => row[k]); u[0] += sign * norm
      const den = sum(u.map(v => v * v))
      for (let j = k; j <= n; j++) {
        let dot = 0
        for (let i = k; i < m; i++)dot += u[i - k] * A[i][j]
        for (let i = k; i < m; i++)A[i][j] -= 2 * u[i - k] * dot / den
      }
    }
    let b = []
    for (let i = d; i >= 0; i--) {
      let v = A[i][n]
      for (let j = i + 1; j <= d; j++)v -= A[i][j] * b[j]
      b[i] = v / A[i][i]
    }
    const predict = v => b.reduceRight((r, c) => r * ((v - center) / scale) + c, 0)
    let coefficients = [b[d]]
    for (let k = d - 1; k >= 0; k--) {
      const shifted = Array(coefficients.length + 1).fill(0); shifted[0] = b[k]
      coefficients.forEach((v, i) => { shifted[i] -= center * v / scale; shifted[i + 1] += v / scale })
      coefficients = shifted
    }
    return { predict, coefficients, b, center, scale }
  }
  fit(x, y, kind) {
    const logarithmic = kind === 'logFit' || kind === 'powerFit'
    const transform = kind === 'expFit' || kind === 'powerFit'
    if (logarithmic) check(x.every(v => v > 0), 'positiveX')
    if (transform) check(y.every(v => v > 0), 'positiveY')
    const degree = kind.startsWith('poly') ? Number(kind.slice(4)) : 1
    const model = this.polynomial(logarithmic ? x.map(Math.log) : x, transform ? y.map(Math.log) : y, degree)
    const predict = v => {
      if (logarithmic && v <= 0) return NaN
      let a = model.predict(logarithmic ? Math.log(v) : v)
      return transform ? Math.exp(a) : a
    }
    const coef = model.coefficients.slice()
    if (transform) coef[0] = Math.exp(coef[0])
    const residual = y.map((v, i) => v - predict(x[i]))
    check(coef.every(Number.isFinite), 'fitRank')
    return { kind, coef, predict, residual, degree, transform, logarithmic, model, ...scores(y, residual, degree) }
  }
}
