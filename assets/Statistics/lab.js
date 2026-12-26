import { countRows, distSpecs } from './lab-data.js'
import { CountingView } from './counting-view.js'
import { DistributionView } from './distribution-view.js'
import { DataView } from './data-view.js'
import { FormulaBook } from './formulas.js'
import { createWidgets } from './widgets.js'

export class StatisticsLab {
  constructor({root, editor, locale, clipboard, probability, regression, navigate}) {
    Object.assign(this, {root, editor, locale, probability, regression, navigate})
    this.t = locale.t
    this.copyButton = clipboard.button.bind(clipboard)
    this.formulas = new FormulaBook(this.t)
    this.cache = new Map()
    this.change = this.change.bind(this)
    this.views = new Map([
      ['counting', {view: new CountingView(), options: countRows.map(([id]) => id)}],
      ['distributions', {view: new DistributionView(), options: Object.keys(distSpecs)}],
      ['statistics', {view: new DataView(false), options: ['raw', 'freq', 'weights', 'pair']}],
      ['regression', {view: new DataView(true), options: regression.kinds}]
    ])
  }

  guides() {
    const entries = []
    for (const [mode, {options}] of this.views) {
      for (const key of options) {
        const name = mode === 'counting' ? 'op_' + key : key
        const lines = mode === 'counting'
          ? [countRows.find(row => row[0] === key)[3]]
          : this.formulas[mode === 'distributions' ? 'distribution' : mode](key).lead.slice(1)
        entries.push([this.t(name), mode, mode, key, lines])
      }
    }
    return entries
  }

  reset() {
    this.cache.clear()
    this.state = null
  }

  fresh(sel, values = {}) {
    return {sel, values, tab: '', side: 'between'}
  }

  transfer(mode, option, values) {
    this.cache.set(mode, this.fresh(option, values))
    this.navigate(mode)
  }

  change(sel, keep = false) {
    this.state.sel = sel
    this.state.tab = ''
    this.state.side = 'between'
    if (!keep) this.state.values = {}
    this.build()
  }

  closeChart() {
    this.plot?.close()
    this.plot = null
  }

  answer() {
    if (this.root.querySelector('.labWarning:not([hidden])')) return ''
    return this.root.querySelector('.bigValue, .chance b, .labHero b, .metric b')?.textContent || ''
  }

  build() {
    this.stopFit?.()
    this.stopFit = null
    this.closeChart()
    this.root.replaceChildren()
    if (this.view) this.view.render(this, createWidgets(this))
  }

  open(mode, option) {
    const entry = this.views.get(mode)
    this.view = entry?.view
    document.body.classList.toggle('labOpen', !!entry)
    if (entry) {
      if (!this.cache.has(mode)) this.cache.set(mode, this.fresh(entry.options[0]))
      this.state = this.cache.get(mode)
    }
    if (entry && option) this.change(option)
    else this.build()
    return !!entry
  }

  example() {
    this.view.example(this.state)
    this.build()
  }
}
