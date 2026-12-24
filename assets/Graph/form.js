import { node } from '../UI/dom.js'
import { GraphBounds } from './bounds.js'

export class GraphForm {
  mount({controls, extra, saved, applyRange}) {
    const {editor, t} = controls
    const row = node('div', extra)
    row.className = 'graphRange'
    const error = controls.label(extra, 'graphRangeError')
    error.id = 'graphRangeError'
    error.setAttribute('role', 'alert')
    error.hidden = true
    const events = {
      input: () => { error.hidden = true },
      submit: applyRange
    }
    const field = (name, label) => {
      const el = editor.math(row, saved?.[name] ?? '', false, editor.input, events)
      el.id = name
      el.dataset.aria = label
      el.setAttribute('aria-label', t(label))
      el.setAttribute('aria-describedby', error.id)
      return el
    }
    const start = node('span', row)
    const xMin = field('xMin', 'graphMin')
    node('span', row, ',')
    const xMax = field('xMax', 'graphMax')
    const end = node('span', row)
    GraphBounds.brackets(start, xMin, xMax, end)
    controls.label(extra, 'rangeHint')
    const apply = controls.label(row, 'graphApply', 'button')
    apply.id = 'applyRange'
    apply.type = 'button'
    apply.onclick = applyRange
    return () => controls.values({xMin, xMax})
  }
}
