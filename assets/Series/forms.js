import { node } from '../UI/dom.js'
import { criteria } from './criteria.js'

export class ExpansionForm {
  constructor(kind) { this.kind = kind }

  mount({ controls, config, expr, extra, example, saved }) {
    const fourier = this.kind === 'fourier'
    controls.label(config, fourier ? 'harmonics' : 'seriesDegree')
    const order = node('input', config)
    Object.assign(order, {
      id: 'order', type: 'number', min: fourier ? 1 : 0, max: fourier ? 20 : 30,
      value: saved?.order ?? (fourier ? 3 : 5), oninput: controls.invalidate
    })
    order.onkeydown = e => { if (e.key === 'Enter') controls.editor.submit() }
    for (const delta of [-1, 1]) {
      const button = node('button', config, delta < 0 ? '−' : '+')
      button.className = 'adjustOrder'
      button.onclick = () => {
        const next = Number(order.value) + delta
        if (next < Number(order.min) || next > Number(order.max)) return
        order.value = next
        controls.invalidate()
        if (expr.firstChild.value) controls.editor.submit()
      }
    }
    const fields = {}
    if (fourier) {
      fields.lower = controls.field(extra, 'lower', saved?.lower ?? '-π')
      fields.upper = controls.field(extra, 'upper', saved?.upper ?? 'π')
    } else if (this.kind !== 'maclaurin') {
      fields.center = controls.field(extra, 'center', saved?.center ?? (this.kind === 'taylor' && example ? '1' : '0'))
    }
    return () => ({ order: order.value, ...controls.values(fields) })
  }
}

export class SequenceForm {
  constructor(kind) { this.kind = kind }

  mount({ controls, config, extra, example, saved }) {
    controls.label(config, 'indexVariable')
    const variable = controls.variable(config, saved?.variable || 'n')
    const power = this.kind === 'powerSeries'
    controls.label(extra, power ? 'coefficientHint' : 'termHint')
    const fields = { variable, lower: controls.field(extra, 'lower', saved?.lower ?? '1') }
    if (power) fields.center = controls.field(extra, 'center', saved?.center ?? '0')
    if (['summation', 'product'].includes(this.kind)) {
      fields.upper = controls.field(extra, 'upper', saved?.upper ?? (this.kind === 'product' && example ? '5' : '∞'))
    }
    return () => controls.values(fields)
  }
}

export class ConvergenceForm extends SequenceForm {
  constructor() { super('convergence') }

  mount(context) {
    const { controls, config, expr, extra, example, option, saved } = context
    const read = super.mount(context)
    const select = controls.options(config, 'criterion', ['auto',
      ...Object.keys(criteria).map(key => [key, 'test.' + key])])
    select.value = saved?.criterion || (option && option !== 'example' ? option : 'auto')
    const reference = controls.field(extra, 'reference', saved?.reference ?? '1/n^2')
    const hint = controls.label(extra, 'test.autoHint')
    const update = () => {
      reference.parentElement.hidden = select.value !== 'comparison'
      hint.dataset.i = 'test.' + select.value + 'Hint'
      hint.textContent = controls.t(hint.dataset.i)
    }
    select.onchange = () => { controls.invalidate(); update() }
    if (example && criteria[select.value]) expr.firstChild.value = criteria[select.value][0]
    update()
    return () => ({
      ...read(), criterion: select.value,
      ...(select.value === 'comparison' && { reference: reference.value })
    })
  }
}
