import { $, node } from './dom.js'
export const abc = 'abcdefghijklmnopqrstuvwxyz', hellenic = 'αβγδεζηθικλμνξοπρστυφχψω'
const layouts = [
  'a/b √ xⁿ ( ) ⌫ 7 8 9 ÷ x AC 4 5 6 × y π 1 2 3 − ← → 0 . = + ↑ ↓',
  'sin cos tan cot ln ⌫ asin acos atan abs log AC √ ∛ ⁿ√ x² xⁿ x π e ∞ exp ← → ( ) , × ↑ ↓',
  "x y z = < ⌫ π e ∞ ≤ > AC y′ y″ ; , ≥ × ( ) + − ← → a/b √ xⁿ ⅈ ↑ ↓ ! !! !n nPk nCk n!ₖ z′ z″ w′ w″ u′ u″"]
export class Keyboard {
  constructor(editor, t) {
    this.t = t
    this.editor = editor
    this.tab = 0
    this.isGreek = false
    this.caps = false
  }
  reset() {
    this.isGreek = this.caps = false
    document.body.classList.remove('showPad')
    this.render(0)
  }
  setPanel(panel) {
    if (!this.panel && !panel) return
    if (panel && !this.panel) {
      this.previousTab = this.tab
      this.padVisible = document.body.classList.contains('showPad')
    }
    this.panel = panel
    document.body.classList.toggle('showPad', !!panel || this.padVisible)
    this.render(panel ? 1 : this.previousTab)
  }
  render(i = this.tab) {
    this.tab = i; $('keys').replaceChildren(); $('tabs').replaceChildren()
      ;['numbers', this.panel?.title || 'functions', 'symbols', 'letters'].forEach((name, j) => {
        const b = node('button', $('tabs'), this.t(name)); b.className = i === j ? 'on' : ''; b.onclick = () => this.render(j)
      })
    if (i === 1 && this.panel) {
      this.panel.draw($('keys'))
      return
    }
    if (i === 3) { this.alphabet(); return }
    for (const k of layouts[i].split(' ')) {
      const b = node('button', $('keys'), k)
      if (!/^[0-9.]$/.test(k)) b.className = 'op'
      if (k.length > 2) b.classList.add('fn')
      if ('←→↑↓'.includes(k)) b.classList.add('arrow')
      if (k === 'AC') b.classList.add('clear')
      b.onpointerdown = e => e.preventDefault(); b.onclick = () => this.editor.key(k)
    }
  }
  alphabet() {
      const box = $('keys')
      const bar = node('div', box); bar.className = 'alphaBar'
      function pick(parent, text, fn, on = false) {
          const b = node('button', parent, text)
          b.onpointerdown = e => e.preventDefault()
          b.onclick = fn
          if (on) b.className = 'active'
          return b
      }
      pick(bar, 'ABC', () => { this.isGreek = false; this.render(3) }, !this.isGreek)
      pick(bar, 'ΑΒΓ', () => { this.isGreek = true; this.render(3) }, this.isGreek)
      pick(bar, '⇪ Aa', () => { this.caps = !this.caps; this.render(3) }, this.caps).id = 'caps'
      pick(bar, '⌫', () => this.editor.key('⌫'))
      const alphabet = this.isGreek ? hellenic : abc
      for (const c of (this.caps ? alphabet.toUpperCase() : alphabet)) {
          pick(box, c, () => {
              this.editor.letter(c)
          })
      }
      for (const k of (this.isGreek ? ['=', ',', ';', 'ⅈ', '←', '→'] : ['=', ',', '←', '→'])) pick(box, k, () => this.editor.key(k)).className = 'op'
      node('small', box, this.t('letterHint')).className = 'alphabetTip'
  }
}
