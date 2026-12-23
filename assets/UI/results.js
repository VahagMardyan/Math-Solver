import { $, node } from './dom.js'

export class ResultView {
  constructor(editor, clipboard, t, formulas) {
    this.formulas = formulas
    this.editor = editor
    this.clipboard = clipboard
    this.t = t
  }

  clear() {
    $('chart').hidden = $('result').hidden = true
    $('calculationFormulas').replaceChildren()
    this.last = null
  }

  render(data) {
    this.last = data
    this.clipboard.show(data)
    $('result').hidden = !!data.graph
    $('answer').replaceChildren()
    $('notes').replaceChildren()
    if (data.error || data.message) $('answer').textContent = this.t(data.error || data.message)
    else if (!data.graph) this.editor.math($('answer'), data.result, true)
    this.showNotes(data.notes || [])
    this.formulas.render($('calculationFormulas'), data.functions)
  }

  showNotes(notes, start = 0) {
    const end = notes[0]?.[0] === 'step' ? Math.min(start + 20, notes.length) : notes.length
    for (const [key, value, suffix] of notes.slice(start, end)) {
      node('div', $('notes'), this.t(key) + (suffix ? ' ' + suffix : ''))
      if (value) this.editor.math($('notes'), value, true)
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
