import { $, node } from './dom.js'

export class Clipboard {
  constructor(t) {
    this.t = t
  }

  async copy(value) {
    const text = String(value)
    let ok = false
    try {
      if (window.MathClipboard?.copy) ok = window.MathClipboard.copy(text)
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      }
    } catch { /* Use the local text selection fallback. */ }
    if (!ok) {
      const previous = document.activeElement
      const field = document.createElement('textarea')
      field.value = text
      field.style.cssText = 'position:fixed;left:0;top:0;opacity:.01'
      document.body.append(field)
      field.focus()
      field.select()
      try { ok = document.execCommand('copy') } catch { /* Show the prompt below. */ }
      field.remove()
      previous?.focus({preventScroll: true})
    }
    if (!ok) return window.prompt(this.t('copyFail'), text)
    const toast = $('copied')
    toast.textContent = this.t('copied')
    toast.hidden = false
    clearTimeout(this.timer)
    this.timer = setTimeout(() => { toast.hidden = true }, 1300)
  }

  button(parent, value, caption = this.t('copy')) {
    const button = node('button', parent, caption)
    button.className = 'copyBtn'
    button.type = 'button'
    button.title = this.t('copy')
    button.setAttribute('aria-label', caption === '⧉' ? button.title : caption)
    button.onclick = () => this.copy(typeof value === 'function' ? value() : value)
    return button
  }

  show(result) {
    const box = $('copyActions')
    box.replaceChildren()
    if (result.error || result.message || !result.result) return
    $(result.graph ? 'chart' : 'result').prepend(box)
    this.button(box, () => result.plain || $('answer').querySelector('math-field')?.getValue('ascii-math') || result.result)
    this.button(box, result.result, 'LaTeX')
  }
}
