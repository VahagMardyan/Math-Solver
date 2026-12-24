import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Translator } from '../assets/Languages/translator.js'
import { SolverClient } from '../assets/Engine/client.js'
import { defaultModes } from '../assets/UI/modes.js'
import { FunctionReference } from '../assets/Guide/reference.js'
import { examples } from '../assets/Guide/examples.js'
import { MatrixEditor } from '../assets/Matrices/matrices.js'
import { CalculationHistory } from '../assets/History/history.js'
import { GraphBounds } from '../assets/Graph/bounds.js'
import { operationExamples, operationRows } from '../assets/Guide/operations.js'
import { methods } from '../assets/Interpolation/forms.js'

const locales = {}
const automatic = [-6, 6]
assert.deepEqual(new GraphBounds(null).initial(automatic), automatic)
assert.deepEqual(new GraphBounds([null, null]).initial(automatic), automatic)
assert.deepEqual(new GraphBounds([-2, null]).initial(automatic), [-2, 10])
assert.deepEqual(new GraphBounds([null, 3]).initial(automatic), [-9, 3])
assert.deepEqual(new GraphBounds([-2, null]).constrain(-9, 3), [-2, 10])
assert.deepEqual(new GraphBounds([-2, null]).constrain(10, 20), [10, 20])
assert.deepEqual(new GraphBounds([null, 3]).constrain(0, 10), [-7, 3])
assert.equal(GraphBounds.notation('-\\infty', '+oo'), 'x ∈ (−∞, +∞)')
assert.equal(GraphBounds.notation('−∞', '1/2'), 'x ∈ (−∞, 1/2]')
assert.equal(GraphBounds.notation(0, null), 'x ∈ [0, +∞)')
for (const code of ['en', 'hy']) {
  const url = new URL('../assets/Languages/' + code + '.json', import.meta.url)
  locales[code] = JSON.parse(await readFile(url, 'utf8'))
  assert.ok(Object.values(locales[code]).every(v => typeof v === 'string' && v.trim()))
}
assert.deepEqual(Object.keys(locales.en).sort(), Object.keys(locales.hy).sort())
const language = new Translator(locales, 'unknown')
const t = language.t
assert.equal(t('go'), 'Calculate')
language.select('hy')
assert.equal(t('go'), 'Հաշվել')
assert.equal(t('unknownKey'), 'unknownKey')

const entries = JSON.parse(await readFile(new URL('../assets/Guide/functions.json', import.meta.url), 'utf8'))
const reference = new FunctionReference(entries)
for (const [, key, , , lines] of [...reference.entries(''), ...examples, ...new MatrixEditor(null, t).guides()]) {
  assert.ok(language.has(key), key)
  if (lines) assert.ok(lines.every(line => typeof line === 'string' && line.trim()), key)
}
reference.names = {asec: ['arcsec']}
assert.ok([...reference.entries('arcsec')].some(([code]) => code === 'arcsec(2)'))
assert.equal(reference.rows([{name: 'gamma', integer: 5, value: '24'}], t)[0].at(-1),
             '\\Gamma(5)=4!=4\\cdot 3\\cdot 2\\cdot 1=24')

const modes = defaultModes()
for (const [, key, mode, option, lines] of operationExamples) {
  assert.ok(modes.get(mode))
  assert.deepEqual(operationRows({mode, method: option}, t), [[t(key), ...lines]])
}
for (const method of methods) {
  assert.ok(operationExamples.some(row => row[2] === 'interpolation' && row[3] === method))
}
const db = new Map()
const storage = {getItem: k => db.get(k), setItem: (k,v) => db.set(k,v), removeItem: k => db.delete(k)}
const history = new CalculationHistory(storage, 2)
const request = {mode: 'matrix', A: [['2']]}
history.add(request, '2')
history.add(request, '2')
assert.equal(history.records.length, 1)
request.A[0][0] = '3'
assert.equal(history.records[0].request.A[0][0], '2')
history.add(request, '3')
history.add({mode: 'calc', text: '2^3'}, '8')
assert.deepEqual(new CalculationHistory(storage).records.map(r => r.answer), ['8', '3'])
history.remove(1)
assert.equal(new CalculationHistory(storage).records.length, 1)
history.clear()
assert.equal(db.size, 0)
const draw = {mode: 'calc', text: 'random()'}
history.add(draw, '0.25')
history.add(draw, '0.75')
history.add(draw, '0.75')
assert.deepEqual(new CalculationHistory(storage).records.map(r => r.answer), ['0.75', '0.25'])
history.clear()
assert.doesNotThrow(() => new CalculationHistory({getItem() { throw Error() }}).add(request, '3'))
for (const key of modes.keys()) assert.ok(language.has(key), key)
modes.register('custom', {sample: 'x'})
assert.equal(modes.get('custom').sample, 'x')
assert.throws(() => modes.register('custom', {}))
assert.throws(() => defaultModes().get('custom'))

const workers = []
const client = new SolverClient(() => {
  const worker = {terminate() { this.stopped = true }, postMessage(data) { this.sent = data }}
  workers.push(worker)
  return worker
})
const results = []
client.onResult = data => results.push(data)
client.start()
workers[0].onmessage({data: {ready: true}})
client.solve({text: 'x'})
assert.equal(client.state, 'busy')
client.start()
assert.equal(workers[0].stopped, true)
workers[0].onmessage({data: {result: 'obsolete'}})
assert.equal(client.state, 'loading')
workers[1].onmessage({data: {ready: true}})
client.solve({text: '2'})
workers[1].onmessage({data: {result: '2'}})
assert.deepEqual(results, [{result: '2'}])
console.log(Object.keys(locales.en).length, 'translation keys, modes and worker lifecycle passed.')
