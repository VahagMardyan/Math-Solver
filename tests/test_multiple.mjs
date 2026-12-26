import assert from 'node:assert/strict'
import {readTable, fitTable, predictRows} from '../assets/Statistics/multiple.js'
import {Regression, scores} from '../assets/Statistics/regression.js'

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, actual + ' != ' + expected)
const regression = new Regression()
for (const kind of regression.kinds) {
  const d = kind.startsWith('poly') ? +kind.slice(4) : 1
  const f = (x, z) => kind === 'logFit' ? 2 + Math.log(x) - 3 * Math.log(z)
    : kind === 'powerFit' ? 3 * x ** 2 / z : kind === 'expFit' ? 2 * Math.exp(x - z)
    : 4 + 2 * x ** d - 0.7 * z ** d
  const rows = Array.from({length: 40}, (_, i) => {
    const x = 1 + i / 20, z = 1 + (i * 17 % 41) / 20
    return [x, z, f(x, z)].join('\t')
  })
  const fit = fitTable(readTable('one\ttwo\tout\n' + rows.join('\n'), true), kind)
  close(fit.r2, 1)
  close(fit.coef[0], kind === 'powerFit' ? 3 : kind.startsWith('poly') ? 4 : 2)
  close(fit.coef[d], kind.startsWith('poly') || kind === 'powerFit' ? 2 : 1)
  close(predictRows(fit.model, '2 1\n1.2 1.5')[1], f(1.2, 1.5))
  assert.throws(() => predictRows(fit.model, '1'))
}
close(scores([0, -2, 4], [2, 1, -1], 1).mape, 37.5)
assert.equal(scores([0, 0], [0, 0], 1).mape, null)
assert.throws(() => readTable('1\t\t2'))
assert.throws(() => readTable('1,2,3\n2,3'))
assert.throws(() => readTable('1 2\n'.repeat(10001)))
assert.throws(() => readTable('1 '.repeat(102)))
assert.throws(() => fitTable(readTable('1 2 1\n2 4 1\n3 6 1'), 'poly1'), /multi.rank/)
assert.throws(() => fitTable(readTable('1 2 3\n2 3 4'), 'poly1'), /multi.count/)
assert.throws(() => fitTable(readTable('1 2\n0 3'), 'logFit'), /positiveX/)
assert.throws(() => fitTable(readTable('1 2\n2 0'), 'expFit'), /positiveY/)

let seed = 4101
const random = () => (seed = seed * 16807 % 2147483647) % 1000 + 1
for (const p of [48, 100]) {
  const n = 10000
  const data = Array.from({length: n}, () => {
    const row = Array.from({length: p}, random)
    return [...row, 3 + 2 * row[0] + 4 * row[p-1]].join('\t')
  }).join('\n')
  const table = readTable(data)
  for (const kind of process.argv.includes('--full') ? regression.kinds : ['poly1']) {
    console.time(p + ' predictors ' + kind)
    const fit = fitTable(table, kind)
    assert.equal(fit.residual.length, n)
    if (kind.startsWith('poly')) {
      close(fit.r2, 1)
      close(predictRows(fit.model, '1 '.repeat(p))[0], 9)
    }
    console.timeEnd(p + ' predictors ' + kind)
  }
}

import {correlations} from '../assets/Statistics/correlation.js'
const tied = [[1,1,2,3,3,3,4], [3,3,1,2,1,2,4]]
close(correlations(tied, 'pearson')[0].r, 0.01887128390240994)
close(correlations(tied, 'spearman')[0].r, 0.01923432620282051)
close(correlations(tied, 'kendall')[0].r, 0)
close(correlations([[1,1,2,3], [1,2,2,3]], 'kendall')[0].r, .8)
for (const method of ['pearson','spearman','kendall']) {
  assert.equal(correlations([[1,1,1],[1,2,3]],method)[0].r, null)
  close(correlations([[1,2,3],[3,2,1]],method)[0].r, -1)
}
const duplicate = readTable('1 2 4\n2 4 7\n3 6 10\n4 8 13')
const ridge = fitTable(duplicate,'ridge',1)
close(ridge.df, 8/9)
close(ridge.coef[1], 4/3)
close(ridge.coef[2], 2/3)
close(predictRows(ridge.model,'2 4')[0], 8.5 - 4/3)
assert.throws(() => fitTable(duplicate,'ridge',0))
if (process.argv.includes('--full')) {
  const columns = Array.from({length:101}, () => Float64Array.from({length:10000}, random))
  for (const method of ['pearson','spearman','kendall']) {
    console.time(method)
    assert.equal(correlations(columns,method).length,5050)
    console.timeEnd(method)
  }
  const y = columns.pop()
  assert.equal(fitTable({columns,y},'ridge',1).coef.length,101)
}
