import { node } from '../UI/dom.js'

export const methods = ['linear', 'lagrange', 'newton', 'forward', 'backward', 'hermite', 'spline']

class PointTable {
  constructor(parent, controls, values) {
    this.controls = controls
    this.table = node('table', parent)
    this.table.className = 'pointTable'
    const header = this.table.createTHead().insertRow()
    for (const heading of ['x', 'y', 'y′', '']) node('th', header, heading)
    this.body = this.table.createTBody()
    this.addButton = controls.label(parent, 'addPoint', 'button')
    this.addButton.onclick = () => {
      controls.invalidate()
      const fields = this.append()
      this.update()
      fields[0].focus()
    }
    for (const row of values) this.append(row)
    controls.editor.field = this.fields(this.body.rows[0])[0]
  }

  fields(row) { return Array.from(row.querySelectorAll('input, math-field')) }

  append(values = []) {
    const row = this.body.insertRow()
    const fields = [0, 1, 2].map(i => this.controls.editor.math(row.insertCell(), values[i] || ''))
    const remove = node('button', row.insertCell(), '×')
    remove.dataset.aria = 'removePoint'
    remove.setAttribute('aria-label', this.controls.t('removePoint'))
    remove.onclick = () => {
      this.controls.invalidate()
      row.remove()
      this.update()
      if (!this.controls.editor.field.isConnected) this.fields(this.body.rows[0])[0].focus()
    }
    return fields
  }

  update(slopes = this.slopes) {
    this.slopes = slopes
    if (!slopes && this.controls.editor.field.closest('td')?.cellIndex === 2) {
      this.controls.editor.field = this.fields(this.body.rows[0])[0]
    }
    this.table.tHead.rows[0].cells[2].hidden = !slopes
    this.addButton.disabled = this.body.rows.length >= 12
    for (const [index, row] of Array.from(this.body.rows).entries()) {
      row.cells[2].hidden = !slopes
      row.querySelector('button').disabled = this.body.rows.length <= 2
      this.fields(row).forEach((field, i) => field.setAttribute('aria-label', ['x', 'y', 'y′'][i] + (index + 1)))
    }
  }

  values() {
    return Array.from(this.body.rows, row => this.fields(row).map(field => field.value))
  }
}

export class InterpolationForm {
  mount({controls, config, extra, example, option, saved}) {
    extra.className = 'interpolation'
    const options = methods.map(name => [name, 'interp.' + name])
    const method = controls.options(config, 'interpMethod', options)
    const compare = controls.options(config, 'compare', [['', 'noComparison'], ...options])
    method.value = saved?.method || option || 'lagrange'
    compare.value = saved?.compare ?? (example ? (method.value === 'linear' ? 'lagrange' : 'linear') : '')
    const sample = [['0','0','0'], ['1','1','2'], ['2','4','4']]
    const table = new PointTable(extra, controls, saved?.points || (example ? sample : [[], [], []]))
    const at = controls.field(extra, 'at', saved?.at ?? (example ? '3/2' : ''))
    const label = node('label', extra)
    const extrapolate = node('input', label)
    extrapolate.type = 'checkbox'
    extrapolate.checked = !!saved?.extrapolate
    extrapolate.onchange = controls.invalidate
    controls.label(label, 'extrapolate', 'span')
    const update = () => {
      if (compare.value === method.value) compare.value = ''
      for (const item of compare.options) item.disabled = item.value === method.value
      table.update([method.value, compare.value].includes('hermite'))
    }
    method.onchange = compare.onchange = () => { controls.invalidate(); update() }
    update()
    return () => ({method: method.value, compare: compare.value, points: table.values(),
      at: at.value, extrapolate: extrapolate.checked})
  }
}
