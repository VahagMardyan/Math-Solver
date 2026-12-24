import { node } from '../UI/dom.js'
import { GraphBounds } from './bounds.js'

// The statistics and comparison charts display a numeric viewport over existing data.
export class ChartRange {
  constructor(container, t, update) {
    this.selection = node('div', container)
    this.selection.className = 'rangeSelection'
    this.selection.hidden = true
    const details = node('details', container)
    details.className = 'chartRange'
    node('summary', details, t('chartRange'))
    const row = node('div', details)
    row.className = 'graphRange'
    const error = this.error = node('small', details, t('chartRangeError'))
    error.className = 'rangeError'
    error.setAttribute('role', 'alert')
    error.hidden = true
    const input = label => {
      const field = node('input', row)
      field.className = 'typed'
      field.setAttribute('aria-label', t(label))
      field.autocomplete = 'off'
      field.oninput = () => { error.hidden = true }
      field.onkeydown = e => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault()
          button.click()
        }
      }
      return field
    }
    const start = node('span', row)
    this.lo = input('graphMin')
    node('span', row, ',')
    this.hi = input('graphMax')
    const end = node('span', row)
    this.refresh = GraphBounds.brackets(start, this.lo, this.hi, end)
    node('small', details, t('rangeHint'))
    const button = node('button', row, t('graphApply'))
    button.type = 'button'
    button.onclick = () => {
      const values = [this.lo, this.hi].map(el => el.value.trim().replace('−', '-').replace(',', '.'))
      if (!values.some(Boolean)) return update(null)
      const [lo, hi] = values.map((value, i) => {
        if (GraphBounds.infinite(value, i === 0)) return null
        return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ? Number(value) : NaN
      })
      const span = hi - lo
      error.hidden = [lo, hi].every(n => n === null || Number.isFinite(n * 1e5))
        && (lo === null || hi === null || (Number.isFinite(span * 1e5) && Number.isFinite(1 / span)
          && span > 4096 * Number.EPSILON * Math.max(Math.abs(lo), Math.abs(hi))))
      if (error.hidden) update([lo, hi])
    }
  }

  clear() {
    this.lo.value = this.hi.value = ''
    this.refresh()
    this.error.hidden = true
  }
}
