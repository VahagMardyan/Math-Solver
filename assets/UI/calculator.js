import { $ } from './dom.js'
import { ModeSearch } from './mode-search.js'
import { NativeInput, MathLiveInput, Editor } from './editor.js'
import { Keyboard } from './keyboard.js'
import { InputSwitch } from './input-switch.js'
import { FormControls } from './controls.js'
import { ResultView } from './results.js'
import { Clipboard } from './clipboard.js'
import { FunctionGuide } from '../Guide/guide.js'
import { CalculationFormulas } from '../Guide/reference.js'
import { GraphView } from '../Graph/graph.js'
import { MatrixEditor } from '../Matrices/matrices.js'
import { StatisticsLab } from '../Statistics/lab.js'
import { CalculationHistory, HistoryPanel } from '../History/history.js'

export class Calculator {
  constructor({locale, client, desktop, storage, probability, regression, modes, reference}) {
    Object.assign(this, {locale, client, desktop, storage})
    const {t} = locale
    this.history = new CalculationHistory(storage)
    this.historyPanel = new HistoryPanel(this.history, locale, request => this.restore(request))
    this.unit = storage.getItem('unit') === 'deg' ? 'deg' : 'rad'
    const mathLive = new MathLiveInput()
    this.plainInput = new NativeInput()
    const input = desktop ? this.plainInput : mathLive
    const submit = () => { if (client.state === 'ready') this.calculate() }
    this.editor = new Editor(input, mathLive, () => this.invalidate(), submit)
    if (!desktop) this.inputSwitch = new InputSwitch(this.editor, this.plainInput, mathLive, storage)
    this.modes = modes
    this.modeSearch = new ModeSearch($('mode'), $('modeSearch'), $('modeMatches'), locale)
    this.controls = new FormControls(this.editor, t)
    this.keyboard = new Keyboard(this.editor, t)
    this.matrices = new MatrixEditor(this.editor, t)
    const clipboard = new Clipboard(t)
    this.results = new ResultView(this.editor, clipboard, t, new CalculationFormulas(reference, clipboard, t))
    this.graph = new GraphView($('plot'), data => client.sample({...data, unit: this.unit}), t)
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
    $('resetCalculator').onclick = () => this.reset()
    this.inputSwitch?.mount(() => this.rebuildInputs())
    this.historyPanel.mount()
    $('saveLab').onclick = () => {
      const answer = this.lab.answer()
      if (!answer) return
      this.history.add({mode: this.mode, lab: this.lab.state}, answer)
      this.historyPanel.open()
    }
    this.modeSearch.mount(this.modes, () => this.setup())
    $('example').onclick = () => {
      if (this.lab.view) return this.lab.example()
      const field = this.modes.get(this.mode).exampleOption
      this.setup(true, field && $(field).value)
    }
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

  reset() {
    this.navigate('calc')
    this.request = null
    this.matrices.reset()
    this.lab.reset()
    this.keyboard.reset()
    this.guide.reset()
    $('copied').hidden = true
    window.scrollTo(0, 0)
  }

  navigate(mode, example = false, option) {
    this.modeSearch.reset()
    $('mode').value = mode
    this.setup(example, option)
  }

  restore(request) {
    const {mode, unit, text, ...fields} = request
    if (!Array.from(this.modes.keys()).includes(mode)) return
    if (unit) {
      this.unit = unit
      this.storage.setItem('unit', unit)
      this.showUnit()
    }
    if (fields.lab) this.lab.cache.set(mode, fields.lab)
    if (mode === 'matrix') this.matrices.state = fields
    this.modeSearch.reset()
    $('mode').value = mode
    this.setup(false, null, {...fields, text})
    $(fields.lab ? 'lab' : 'panel').scrollIntoView({block: 'nearest'})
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
      if (this.lab.view || this.modes.get(this.mode).plain) this.navigate('calc')
      this.editor.insertExample(code)
    }
    this.editor.field.focus()
  }

  invalidate() {
    if (this.client.state === 'busy') this.client.start()
    this.results.clear()
  }

  setup(example = false, option, saved) {
    this.invalidate()
    this.mountForm(example, option, saved)
  }

  rebuildInputs() {
    if (this.modes.get(this.mode).matrix) return this.matrices.draw()
    const saved = this.formValues()
    const detailsOpen = $('extra').querySelector('details')?.open
    this.mountForm(false, null, saved)
    if (detailsOpen !== undefined) $('extra').querySelector('details').open = detailsOpen
  }

  mountForm(example, option, saved) {
    const config = $('config'), expr = $('expr'), extra = $('extra')
    for (const box of [config, expr, extra]) box.replaceChildren()
    const mode = this.modes.get(this.mode)
    this.keyboard.setPanel(null)
    $('graphHint').hidden = this.mode !== 'graph'
    document.body.classList.toggle('plainMode', !!mode.plain)
    expr.hidden = !!mode.noExpression
    $('saveLab').hidden = !mode.lab
    extra.className = ''
    expr.className = mode.className || ''
    if (this.lab.open(this.mode, option)) return
    if (mode.matrix) {
      this.matrices.setup(this.mode, example)
      return
    }
    if (!mode.noExpression) {
      const input = mode.plain ? this.plainInput : this.editor.input
      const sample = input === this.plainInput ? mode.textSample ?? mode.sample : mode.sample
      const field = this.editor.field = this.editor.math(expr, saved?.text ?? (example ? sample : ''), false, input)
      if (this.desktop) { field.focus(); field.select() }
    }
    const applyRange = () => {
      if (this.client.state === 'ready') this.calculate(true)
    }
    this.readOptions = mode.form?.mount({keyboard: this.keyboard, controls: this.controls, config, expr, extra, example, option, saved, applyRange})
  }

  formValues() {
    return {text: $('expr').firstChild?.value || '', ...this.readOptions?.()}
  }

  calculate(applyRange = false) {
    if (this.client.state === 'loading' || this.lab.view) return
    if (this.client.state !== 'ready') return this.client.start()
    if (!this.desktop) $('panel').querySelector('input:focus')?.blur()
    const keepCurves = applyRange && this.mode === 'graph' && this.results.last?.graph
    if (!keepCurves) this.results.clear()
    if (this.mode === 'graph') $('graphRangeError').hidden = true
    const unit = this.unit
    this.request = this.modes.get(this.mode).matrix
      ? {mode: 'matrix', text: '', unit, ...this.matrices.state}
      : {mode: this.mode, unit, ...this.formValues()}
    this.client.solve(keepCurves ? {...this.request, keepCurves: true} : this.request)
  }

  render(data, refresh = false) {
    if (data.error === 'graphRangeError') {
      $('graphRangeError').hidden = false
      return
    }
    this.results.render(data, this.request, this.modes.get(this.request.mode).view)
    if (this.request.mode === 'matrix') this.matrices.result(data)
    if (refresh) {
      if (data.graph) this.graph.translate(data)
      return
    }
    if (!data.error) this.history.add(this.request, data.plain || data.result, data.message)
    if (data.graph) this.graph.start(this.request.text, data)
    $(data.graph ? 'plot' : 'result').scrollIntoView({block: 'nearest'})
  }

  status() {
    const labels = {busy: 'stop', ready: 'go', loading: 'loading', failed: 'failed'}
    $('go').disabled = this.client.state === 'loading'
    for (const button of document.querySelectorAll('#config .adjustOrder')) {
      button.disabled = this.client.state === 'busy'
    }
    $('go').textContent = this.locale.t(labels[this.client.state])
  }

  translate() {
    this.locale.translate(document)
    $('resetCalculator').title = this.locale.t('resetCalculator')
    this.modeSearch.render()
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
