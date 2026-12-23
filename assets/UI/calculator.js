import { $, node } from './dom.js'
import { NativeInput, MathLiveInput, Editor } from './editor.js'
import { Keyboard } from './keyboard.js'
import { FormControls } from './controls.js'
import { ResultView } from './results.js'
import { Clipboard } from './clipboard.js'
import { FunctionGuide } from '../Guide/guide.js'
import { CalculationFormulas } from '../Guide/reference.js'
import { GraphView } from '../Graph/graph.js'
import { MatrixEditor } from '../Matrices/matrices.js'
import { StatisticsLab } from '../Statistics/lab.js'

export class Calculator {
  constructor({locale, client, desktop, storage, probability, regression, modes, reference}) {
    Object.assign(this, {locale, client, desktop, storage})
    const {t} = locale
    this.unit = storage.getItem('unit') === 'deg' ? 'deg' : 'rad'
    const mathLive = new MathLiveInput()
    const input = desktop ? new NativeInput() : mathLive
    const submit = () => { if (client.state === 'ready') this.calculate() }
    this.editor = new Editor(input, mathLive, () => this.invalidate(), submit)
    this.modes = modes
    this.controls = new FormControls(this.editor, t)
    this.keyboard = new Keyboard(this.editor, t)
    this.matrices = new MatrixEditor(this.editor, t)
    const clipboard = new Clipboard(t)
    this.results = new ResultView(this.editor, clipboard, t, new CalculationFormulas(reference, clipboard, t))
    this.graph = new GraphView($('plot'), data => client.sample({...data, unit: this.unit}))
    this.lab = new StatisticsLab({
      root: $('lab'), editor: this.editor, locale, clipboard, probability, regression,
      navigate: mode => this.navigate(mode)
    })
    this.guide = new FunctionGuide(locale, reference, desktop,
      () => [...this.lab.guides(), ...this.matrices.guides()],
      (...args) => this.choose(...args), this.editor)
    client.onFunctions = names => {
      reference.names = names
      this.guide.render()
    }
  }

  get mode() { return $('mode').value }

  mount() {
    for (const key of this.modes.keys()) {
      const option = node('option', $('mode'))
      option.value = option.dataset.i = key
    }
    $('mode').onchange = () => this.setup()
    $('example').onclick = () => this.lab.view ? this.lab.example() : this.setup(true)
    $('language').onchange = () => {
      this.locale.select($('language').value)
      this.storage.setItem('language', this.locale.language)
      this.translate()
    }
    for (const unit of ['rad', 'deg']) $(unit).onclick = () => this.changeUnit(unit)
    $('go').onclick = () => this.calculate()
    this.client.onState = () => this.status()
    this.client.onPlot = data => this.graph.plot(data)
    this.client.onResult = data => this.render(data)
    this.showUnit()
    this.setup()
    this.translate()
    this.guide.mount()
    this.client.start()
  }

  navigate(mode, example = false, option) {
    $('mode').value = mode
    this.setup(example, option)
  }

  choose(code, mode, option) {
    if (mode) {
      if (mode === 'matrix') this.matrices.state.op = option
      this.navigate(mode, true, option)
      if (this.lab.view) return
      if (!option) {
        this.editor.field.value = code
        this.editor.field.dispatchEvent(new Event('input'))
      }
    } else {
      if (this.lab.view) this.navigate('calc')
      this.editor.insertExample(code)
    }
    this.editor.field.focus()
  }

  invalidate() {
    if (this.client.state === 'busy') this.client.start()
    this.results.clear()
  }

  setup(example = false, option) {
    this.invalidate()
    const config = $('config'), expr = $('expr'), extra = $('extra')
    for (const box of [config, expr, extra]) box.replaceChildren()
    const mode = this.modes.get(this.mode)
    expr.className = mode.className || ''
    if (this.lab.open(this.mode, option)) return
    if (mode.matrix) {
      this.matrices.setup(this.mode, example)
      return
    }
    const sample = this.desktop && mode.desktopSample ? mode.desktopSample : mode.sample
    const field = this.editor.field = this.editor.math(expr, example ? sample : '')
    if (this.desktop) { field.focus(); field.select() }
    this.readOptions = mode.form?.mount({controls: this.controls, config, extra, example})
  }

  calculate() {
    if (this.client.state === 'loading' || this.lab.view) return
    if (this.client.state !== 'ready') return this.client.start()
    this.results.clear()
    const unit = this.unit
    this.request = this.modes.get(this.mode).matrix
      ? {mode: 'matrix', text: '', unit, ...this.matrices.state}
      : {mode: this.mode, unit, text: $('expr').firstChild.value, ...this.readOptions?.()}
    this.client.solve(this.request)
  }

  render(data, refresh = false) {
    this.results.render(data)
    if (this.request.mode === 'matrix') this.matrices.result(data)
    if (refresh) return
    if (data.graph) this.graph.start(this.request.text, data.axes)
    $(data.graph ? 'chart' : 'result').scrollIntoView({block: 'nearest'})
  }

  status() {
    const labels = {busy: 'stop', ready: 'go', loading: 'loading', failed: 'failed'}
    $('go').disabled = this.client.state === 'loading'
    $('go').textContent = this.locale.t(labels[this.client.state])
  }

  translate() {
    this.locale.translate(document)
    $('language').value = this.locale.language
    if (this.modes.get(this.mode).matrix) this.matrices.draw()
    if (this.lab.view) this.lab.build()
    this.guide.render()
    this.keyboard.render()
    this.status()
    if (this.results.last) this.render(this.results.last, true)
  }

  showUnit() {
    for (const key of ['rad', 'deg']) $(key).setAttribute('aria-pressed', String(this.unit === key))
  }

  changeUnit(unit) {
    if (unit === this.unit) return
    const refresh = this.client.state === 'ready' && this.results.last && !this.results.last.error
    this.unit = unit
    this.storage.setItem('unit', unit)
    this.showUnit()
    this.invalidate()
    if (refresh) this.calculate()
  }
}
