import { $, node } from '../UI/dom.js'
import { GraphBounds } from '../Graph/bounds.js'

const storageKey = 'math.history.v1'
const clone = value => JSON.parse(JSON.stringify(value))

export class CalculationHistory {
  constructor(storage, limit = 50) {
    this.storage = storage
    this.limit = limit
    this.records = []
    try {
      const saved = JSON.parse(storage.getItem(storageKey))
      if (Array.isArray(saved)) this.records = saved.filter(item =>
        item && typeof item.request?.mode === 'string' && typeof item.answer === 'string'
      ).slice(0, limit)
    } catch { /* Storage can be unavailable in private browsing. */ }
  }

  save() {
    try {
      if (this.records.length) this.storage.setItem(storageKey, JSON.stringify(this.records))
      else this.storage.removeItem(storageKey)
    } catch { /* Keep the current session usable even when storage is full. */ }
  }

  add(request, answer, message = '') {
    const previous = this.records[0]
    const preview = String(answer ?? '').slice(0, 300)
    if (previous?.answer === preview && previous.message === message &&
        JSON.stringify(previous.request) === JSON.stringify(request)) return
    this.records.unshift({request: clone(request), answer: preview,
      message, time: Date.now()})
    this.records.length = Math.min(this.limit, this.records.length)
    this.save()
  }

  remove(index) { this.records.splice(index, 1); this.save() }
  clear() { this.records = []; this.save() }
}

export class HistoryPanel {
  constructor(history, locale, restore) {
    Object.assign(this, {history, locale, restore})
  }

  mount() {
    const dialog = $('historyPanel')
    $('historyToggle').onclick = () => this.open()
    $('closeHistory').onclick = () => dialog.close()
    // A modal backdrop targets the dialog itself, as does its inner padding.
    const outside = event => {
      const {left, right, top, bottom} = dialog.getBoundingClientRect()
      return event.target === dialog && (event.clientX < left || event.clientX >= right ||
        event.clientY < top || event.clientY >= bottom)
    }
    let startedOutside = false
    dialog.onpointerdown = event => { startedOutside = outside(event) }
    dialog.onclick = event => {
      if (startedOutside && outside(event)) dialog.close()
      startedOutside = false
    }
    $('clearHistory').onclick = () => {
      if (this.confirming) {
        this.history.clear()
        this.render()
      } else {
        this.confirming = true
        $('clearHistory').textContent = this.locale.t('confirmClear')
      }
    }
  }

  open() {
    this.render()
    $('historyPanel').showModal()
    $('historyList').scrollTop = 0
  }

  preview(request) {
    const t = this.locale.t
    if (request.mode === 'graph' && request.xMin && request.xMax) {
      return request.text + ' · ' + GraphBounds.notation(request.xMin, request.xMax)
    }
    if (request.mode === 'convergence') return [
      t(request.criterion === 'auto' ? 'auto' : 'test.' + request.criterion), request.text, request.reference
    ].filter(Boolean).join(' · ')
    if (request.mode === 'unitConversion' || request.mode === 'currency') {
      return [request.text + ' ' + request.source + ' → ' + request.target, request.rateDate].filter(Boolean).join(' · ')
    }
    if (request.mode === 'baseConverter') return request.text + ' · ' +
      (request.format === 'integer' ? request.fromBase + ' → ' + request.toBase : t('base.' + request.format))
    if (request.lab) return t((request.mode === 'counting' ? 'op_' : '') + request.lab.sel)
    if (request.mode === 'matrix') return t('matrix.' + request.op) + ' · ' + request.A.length + '×' + request.A[0].length
    if (request.mode === 'interpolation') return [
      t('interp.' + request.method), request.at && 'x=' + request.at,
      request.compare && t('interp.' + request.compare),
      request.points.map(row => '(' + row.slice(0, 2).join(', ') + ')').join(' ')
    ].filter(Boolean).join(' · ')
    return [request.text, request.conditions, request.divisor, request.order && 'N=' + request.order,
      request.center && 'c=' + request.center, request.lower && '[' + request.lower + ', ' + (request.upper || '∞') + ']'
    ].filter(Boolean).join(' · ')
  }

  render() {
    const {t, language} = this.locale
    const list = $('historyList')
    this.confirming = false
    $('clearHistory').textContent = t('clearHistory')
    list.replaceChildren()
    $('clearHistory').disabled = !this.history.records.length
    if (!this.history.records.length) node('p', list, t('historyEmpty'))
    this.history.records.forEach(({request, answer, message, time}, index) => {
      const row = node('div', list)
      const open = node('button', row)
      node('strong', open, t(request.mode))
      node('small', open, new Date(time).toLocaleString(language) +
        (request.unit ? ' · ' + request.unit.toUpperCase() : ''))
      node('code', open, this.preview(request))
      if (message || answer) node('b', open, message ? t(message) : answer)
      open.onclick = () => { $('historyPanel').close(); this.restore(clone(request)) }
      const remove = node('button', row, '×')
      remove.setAttribute('aria-label', t('deleteRecord'))
      remove.onclick = () => { this.history.remove(index); this.render() }
    })
  }
}
