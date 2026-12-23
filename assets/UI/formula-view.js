import { node } from './dom.js'

/** Render bundled definitions consistently in the lab, guide and calculator. */
export class FormulaView {
  constructor(t, copyButton) {
    this.t = t
    this.copyButton = copyButton
  }

  static line(parent, latex) {
    const block = node('div', parent)
    block.className = 'texLine'
    if (window.MathLive?.renderMathInElement) {
      block.textContent = '$$' + latex + '$$'
      MathLive.renderMathInElement(block)
    } else block.textContent = latex
  }

  equation(parent, [caption, ...lines], primary = false) {
    const wrap = node('div', parent)
    wrap.className = primary ? 'formulaLead' : 'formulaRow'
    const head = node('div', wrap)
    head.className = 'formulaHeader'
    node('span', head, caption)
    const latex = lines.length === 1 ? lines[0] : '\\begin{gathered}' + lines.join('\\\\') + '\\end{gathered}'
    const copy = this.copyButton(head, latex, 'LaTeX')
    copy.title = this.t('lab.copyLaTeX')
    copy.setAttribute('aria-label', copy.title + ' · ' + caption)
    for (const line of lines) FormulaView.line(wrap, line)
  }
}
