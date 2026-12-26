import { check, number, sum } from './numbers.js'
import { scores } from './regression.js'

function fields(line) {
  const delimiter = line.includes('\t') ? '\t' : line.includes(';') ? ';' : line.includes(',') ? ',' : /\s+/
  return (delimiter instanceof RegExp ? line.trim() : line).split(delimiter).map(v => v.trim())
}

export function readTable(text, header = false) {
  const lines = text.replace(/\r\n?/g, '\n').replace(/^\n+|\n+$/g, '').split('\n')
  const titles = fields(lines[0])
  if (header) lines.shift()
  check(lines.length && lines.length <= 10000, 'dataLimit')
  const count = titles.length - 1
  check(count >= 1 && count <= 100, 'multi.width')
  const names = header ? titles : Array.from({ length: count + 1 }, (_, i) => i === count ? 'Y' : 'X' + (i + 1))
  check(names.every(Boolean) && new Set(names).size === names.length, 'multi.headerError')
  const columns = names.map(() => new Float64Array(lines.length))
  lines.forEach((line, i) => {
    const row = fields(line)
    check(row.length === columns.length && row.every(Boolean), 'multi.row')
    for (let j = 0; j < row.length; j++) columns[j][i] = number(row[j])
  })
  const y = columns.pop()
  return { columns, y, names }
}

// In-place Householder QR. Columns stay contiguous even for 600 polynomial terms.
function solve(a, rhs) {
  const n = rhs.length, p = a.length
  const b = new Float64Array(p)
  for (let k = 0; k < p; k++) {
    const v = a[k]
    let norm = 0
    for (let i = k; i < n; i++) norm += v[i] * v[i]
    norm = Math.sqrt(norm)
    check(norm > 1e-12 * Math.sqrt(n), 'multi.rank')
    const diagonal = v[k] >= 0 ? -norm : norm
    v[k] -= diagonal
    const divisor = -diagonal * v[k]
    for (let j = k + 1; j <= p; j++) {
      const col = j === p ? rhs : a[j]
      let dot = 0
      for (let i = k; i < n; i++) dot += v[i] * col[i]
      const factor = dot / divisor
      for (let i = k; i < n; i++) col[i] -= factor * v[i]
    }
    v[k] = diagonal
  }
  for (let k = p - 1; k >= 0; k--) {
    let value = rhs[k]
    for (let j = k + 1; j < p; j++) value -= a[j][k] * b[j]
    b[k] = value / a[k][k]
  }
  return b
}

// For standardized Ridge, the extra diagonal rows penalize slopes only.
// trace(H) - 1 = p - lambda * ||R_slopes^-1||_F^2.
function ridgeDegrees(matrix, lambda) {
  let trace = 0
  for (let j = 1; j < matrix.length; j++) {
    const col = new Float64Array(j + 1)
    for (let i = j; i >= 1; i--) {
      let value = i === j ? 1 : 0
      for (let k = i + 1; k <= j; k++) value -= matrix[k][i] * col[k]
      col[i] = value / matrix[i][i]
      trace += col[i] ** 2
    }
  }
  return Math.max(0, matrix.length - 1 - lambda * trace)
}

export function fitTable({ columns, y, names }, kind, lambda = 1) {
  const degree = kind.startsWith('poly') ? Number(kind.slice(4)) : 1
  const logX = kind === 'logFit' || kind === 'powerFit'
  const logY = kind === 'expFit' || kind === 'powerFit'
  const p = columns.length * degree, n = y.length
  const ridge = kind === 'ridge'
  if (ridge) check(Number.isFinite(lambda) && lambda > 0, 'multi.lambdaError')
  check(ridge ? n >= 2 : n > p, 'multi.count')
  if (logY) check(y.every(v => v > 0), 'positiveY')
  const matrix = [new Float64Array(ridge ? n + p : n).fill(1, 0, n)]
  const scales = columns.map(col => {
    if (logX) check(col.every(v => v > 0), 'positiveX')
    const z = logX ? col.map(Math.log) : col.slice()
    const center = sum(z) / n
    let scale = 0
    for (let i = 0; i < n; i++) scale = Math.max(scale, Math.abs(z[i] -= center))
    if (ridge) scale = Math.sqrt(sum(z.map(v => v * v)) / n)
    check(col.some(v => v !== col[0]) && scale > 0 && isFinite(scale), 'multi.rank')
    for (let i = 0; i < n; i++) z[i] /= scale
    if (ridge) {
      const padded = new Float64Array(n + p)
      padded.set(z)
      padded[n + matrix.length - 1] = Math.sqrt(lambda)
      matrix.push(padded)
    } else matrix.push(z)
    for (let j = 2; j <= degree; j++) matrix.push(z.map(v => v ** j))
    return { center, scale }
  })
  const rhs = new Float64Array(matrix[0].length)
  rhs.set(logY ? y.map(Math.log) : y)
  const b = solve(matrix, rhs)
  const df = ridge ? ridgeDegrees(matrix, lambda) : p
  const model = { degree, logX, logY, b, scales }
  // Expand each centered polynomial for display, keeping the scaled basis for prediction.
  const coef = [b[0]]
  scales.forEach(({ center, scale }, j) => {
    let terms = [b[(j + 1) * degree]]
    for (let k = degree - 1; k >= 0; k--) {
      const next = Array(terms.length + 1).fill(0)
      next[0] = k ? b[j * degree + k] : 0
      terms.forEach((v, i) => { next[i] -= center * v / scale; next[i + 1] += v / scale })
      terms = next
    }
    coef[0] += terms.shift()
    coef.push(...terms)
  })
  if (logY) coef[0] = Math.exp(coef[0])
  check(coef.every(Number.isFinite), 'multi.rank')
  const fitted = y.map((_, i) => predict(model, columns.map(col => col[i])))
  const residual = y.map((v, i) => v - fitted[i])
  return { model, coef, names, fitted, y, residual, df, ...scores(y, residual, df) }
}

export function predict({ degree, logX, logY, b, scales }, row) {
  check(row.length === scales.length, 'multi.predCount')
  let value = b[0]
  for (let j = 0; j < row.length; j++) {
    if (logX) check(row[j] > 0, 'positiveX')
    const z = ((logX ? Math.log(row[j]) : row[j]) - scales[j].center) / scales[j].scale
    let term = 0
    for (let k = degree; k > 0; k--) term = (term + b[j * degree + k]) * z
    value += term
  }
  const result = logY ? Math.exp(value) : value
  check(Number.isFinite(result))
  return result
}

export function predictRows(model, text) {
  const lines = text.trim().split(/\r?\n/)
  check(lines.length <= 10000, 'dataLimit')
  return lines.map(line => predict(model, fields(line).map(number)))
}
