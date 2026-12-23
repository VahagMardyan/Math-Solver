import { node } from '../UI/dom.js'

export class LimitForm {
  mount({controls, extra, example}) {
    const row = node('div', extra)
    row.className = 'row'
    node('span', row, 'x →')
    const point = controls.editor.math(row, example ? '0' : '')
    return () => ({param: point.value})
  }
}

export class DerivativeForm {
  mount({controls, config}) {
    controls.label(config, 'order')
    const order = node('input', config)
    Object.assign(order, {
      id: 'order', type: 'number', min: 1, max: 1000, value: 1, oninput: controls.invalidate
    })
    const variable = controls.variable(config)
    return () => ({order: order.value, variable: variable.value})
  }
}

export class IntegralForm {
  mount({controls, config, extra, example}) {
    controls.label(config, 'order')
    const order = node('select', config)
    order.id = 'order'
    for (let i = 1; i <= 12; i++) order.add(new Option(i, i))
    let rows
    const rebuild = fill => {
      controls.invalidate()
      extra.replaceChildren()
      controls.label(extra, 'limits')
      rows = Array.from({length: Number(order.value)}, (_, i) => {
        const row = node('div', extra)
        row.className = 'row'
        node('span', row, (i + 1) + '.')
        const variable = controls.variable(row, fill && i ? 'y' : 'x')
        const lower = controls.editor.math(row, fill ? '0' : '')
        node('span', row, '→')
        const upper = controls.editor.math(row, fill ? '1' : '')
        return () => [variable.value, lower.value, upper.value]
      })
    }
    order.onchange = () => rebuild(false)
    rebuild(example)
    return () => ({limits: rows.map(read => read())})
  }
}
