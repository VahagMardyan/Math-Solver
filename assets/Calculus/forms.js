import { node } from '../UI/dom.js'

export class ImplicitForm {
  mount({controls, config, saved}) {
    node('span', config, 'd')
    const dependent = controls.variable(config, saved?.dependent || 'y')
    node('span', config, '/ d')
    const variable = controls.variable(config, saved?.variable)
    return () => controls.values({variable, dependent})
  }
}

export class InitialConditionsForm {
  constructor(system = false) { this.system = system }

  mount({controls, extra, example, saved}) {
    controls.label(extra, this.system ? 'systemHint' : 'cauchyHint')
    const sample = this.system ? "y(0)=0;z(0)=1" : "y(0)=0;y'(0)=1"
    const conditions = controls.field(extra, 'conditions', saved?.conditions ?? (example ? sample : ''))
    return () => ({conditions: conditions.value})
  }
}

export class LimitForm {
  mount({controls, extra, example, saved}) {
    const row = node('div', extra)
    row.className = 'row'
    node('span', row, 'x →')
    const point = controls.editor.math(row, saved?.param ?? (example ? '0' : ''))
    return () => ({param: point.value})
  }
}

export class DerivativeForm {
  mount({controls, config, saved}) {
    controls.label(config, 'order')
    const order = node('input', config)
    Object.assign(order, {
      id: 'order', type: 'number', min: 1, max: 1000, value: saved?.order ?? 1, oninput: controls.invalidate
    })
    const variable = controls.variable(config, saved?.variable)
    return () => ({order: order.value, variable: variable.value})
  }
}

export class IntegralForm {
  mount({controls, config, extra, example, saved}) {
    controls.label(config, 'order')
    const order = node('select', config)
    order.id = 'order'
    for (let i = 1; i <= 12; i++) order.add(new Option(i, i))
    let rows
    if (saved) order.value = saved.limits.length
    const rebuild = (fill, limits) => {
      extra.replaceChildren()
      controls.label(extra, 'limits')
      rows = Array.from({length: Number(order.value)}, (_, i) => {
        const row = node('div', extra)
        row.className = 'row'
        node('span', row, (i + 1) + '.')
        const values = limits?.[i] || [fill && i ? 'y' : 'x', fill ? '0' : '', fill ? '1' : '']
        const variable = controls.variable(row, values[0])
        const lower = controls.editor.math(row, values[1])
        node('span', row, '→')
        const upper = controls.editor.math(row, values[2])
        return () => [variable.value, lower.value, upper.value]
      })
    }
    order.onchange = () => { controls.invalidate(); rebuild(false) }
    rebuild(example, saved?.limits)
    return () => ({limits: rows.map(read => read())})
  }
}
