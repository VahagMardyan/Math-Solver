import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Translator } from '../assets/Languages/translator.js'
import { SolverClient } from '../assets/Engine/client.js'
import { defaultModes } from '../assets/UI/modes.js'

const locales = {}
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

const modes = defaultModes()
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
