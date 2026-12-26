import { sum } from './numbers.js'

// Sort once per variable. Equal observations share a midrank and a tree index.
export function rankData(values) {
  const n = values.length
  const order = Uint32Array.from(values.keys()).sort((i, j) => values[i] - values[j])
  const rank = new Float64Array(n), index = new Uint32Array(n)
  let untied = n * (n - 1) / 2
  for (let i = 0; i < n;) {
    let end = i + 1
    while (end < n && values[order[end]] === values[order[i]]) end++
    untied -= (end - i) * (end - i - 1) / 2
    for (let k = i; k < end; k++) {
      rank[order[k]] = (i + end + 1) / 2
      index[order[k]] = i + 1
    }
    i = end
  }
  return { rank, index, order, untied }
}

// Count concordant minus discordant pairs in O(n log n). Delay inserts
// until the entire equal-X group has been queried, so X ties contribute zero.
export function kendall(x, y) {
  if (!x.untied || !y.untied) return null
  const n = x.order.length, tree = new Int32Array(n + 1)
  let delta = 0
  for (let start = 0; start < n;) {
    let end = start
    while (end < n && x.index[x.order[end]] === start + 1) {
      const r = y.index[x.order[end++]]
      delta -= start
      for (let k = r - 1; k; k -= k & -k) delta += tree[k]
      for (let k = r; k; k -= k & -k) delta += tree[k]
    }
    for (let i = start; i < end; i++) {
      for (let k = y.index[x.order[i]]; k <= n; k += k & -k) tree[k]++
    }
    start = end
  }
  return delta / Math.sqrt(x.untied * y.untied)
}

function normalize(col) {
  const mean = sum(col) / col.length
  const centered = col.map(v => v - mean)
  const norm = Math.sqrt(sum(centered.map(v => v * v)))
  return norm && col.some(v => v !== col[0]) ? centered.map(v => v / norm) : null
}

function dot(a, b) {
  if (!a || !b) return null
  let r = 0
  for (let k = 0; k < a.length; k++) r += a[k] * b[k]
  return Math.max(-1, Math.min(1, r))
}

export function correlations(columns, method) {
  const data = columns.map(col => {
    if (method === 'pearson') return normalize(col)
    const ranks = rankData(col)
    return method === 'kendall' ? ranks : normalize(ranks.rank)
  })
  const compare = method === 'kendall' ? kendall : dot
  const pairs = []
  data.forEach((a, i) => {
    for (let j = i + 1; j < data.length; j++) pairs.push({ i, j, r: compare(a, data[j]) })
  })
  return pairs.sort((a, b) => Math.abs(b.r) - Math.abs(a.r))
}
