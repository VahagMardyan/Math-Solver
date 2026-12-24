import { node } from '../UI/dom.js'

export class ComplexForm {
  mount({ controls, config, extra, saved }) {
    const op = controls.options(config, 'zop',
      ['rect', 'mod', 'conj', 'phase', 're', 'im', 'recip', 'polar', 'roots'])
    node('button', config, '+ ⅈ').onclick = () => controls.editor.key('ⅈ')
    const row = node('div', extra)
    row.className = 'row'
    row.hidden = true
    node('b', row, 'n')
    const degree = node('select', row)
    degree.id = 'degree'
    for (let i = 1; i <= 24; i++) degree.add(new Option(i, i))
    degree.value = saved?.degree || 2
    if (saved) {
      op.value = saved.operation
      row.hidden = op.value !== 'roots'
    }
    degree.onchange = controls.invalidate
    op.onchange = () => {
      controls.invalidate()
      row.hidden = op.value !== 'roots'
    }
    return () => ({ operation: op.value, degree: degree.value })
  }
}
