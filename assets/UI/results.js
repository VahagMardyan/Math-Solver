import { $, node } from './dom.js'
import { ComparisonChart } from '../Graph/comparison.js'

export class ResultView {
  constructor(editor, clipboard, t, formulas) {
    this.formulas = formulas
    this.editor = editor
    this.clipboard = clipboard
    this.t = t
    this.comparison = new ComparisonChart($('comparison'), t)
  }

  clear() {
    this.comparison.clear()
    $('chart').hidden = $('result').hidden = true
    for (const id of ['answer', 'notes', 'detailOutput', 'calculationFormulas', 'copyActions']) {
      $(id).replaceChildren()
    }
    this.last = null
  }

  render(data, request, view) {
    this.last = data
    this.clipboard.show(data)
    $('result').hidden = !!data.graph
    $('answer').replaceChildren()
    $('answer').scrollTo(0, 0)
    $('notes').replaceChildren()
    $('detailOutput').replaceChildren()
    if (!data.error) view?.render($('detailOutput'), data, this.t, this.clipboard)
    if (data.error || data.message) $('answer').textContent = this.t(data.error || data.message)
    else if (!data.graph) this.editor.math($('answer'), data.result, true)
    this.showNotes(data.notes || [])
    this.comparison.render(data.plot)
    this.formulas.render($('calculationFormulas'), data.functions, data.error ? null : request, data)
  }

  showNotes(notes, start = 0) {
    const end = notes[0]?.[0] === 'step' ? Math.min(start + 20, notes.length) : notes.length
    for (const [key, value, suffix] of notes.slice(start, end)) {
      if (key) node('div', $('notes'), this.t(key) + (suffix ? ' ' + suffix : ''))
      if (value) {
        const box = node('div', $('notes'))
        box.className = 'noteFormula'
        this.editor.math(box, value, true)
      }
    }
    if (end < notes.length) {
      const more = node('button', $('notes'), this.t('moreSteps'))
      more.onclick = () => {
        more.remove()
        this.showNotes(notes, end)
      }
    }
  }
}
