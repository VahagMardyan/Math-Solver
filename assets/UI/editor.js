import { node } from './dom.js'
function insertText(f, str) {
    const start = f.selectionStart, end = f.selectionEnd
    f.setRangeText(str, start, end, 'end')
    f.dispatchEvent(new Event('input'))
}
export class NativeInput {
  create(parent, value) {
    const field = node('input', parent)
    field.className = 'typed'
    field.spellcheck = false
    field.autocomplete = 'off'
    field.autocapitalize = 'off'
    field.setAttribute('autocorrect', 'off')
    field.inputMode = 'text'
    field.enterKeyHint = 'go'
    field.value = value.replace(/\\(sin|cos|tan|sqrt|ln|exp)(?=\s*\()/g, '$1')
    field.insert = v => insertText(field, v)
    return field
  }
  letter(field, c) {
    insertText(field, ({e: 'letterE', i: 'letterI', π: 'letterPi'})[c] || c)
  }
  press(field, k) {
      field.focus()
      let a = field.selectionStart, b = field.selectionEnd
      if (k === 'AC') { field.select(); insertText(field, ''); return }
      if (k === '⌫') { field.setSelectionRange(a === b ? Math.max(0, a - 1) : a, b); insertText(field, ''); return }
      if ('←→↑↓'.includes(k)) {
          const p = Math.max(0, k === '←' ? a - 1 : k === '→' ? b + 1 : k === '↑' ? 0 : field.value.length)
          field.setSelectionRange(p, p); return
      }
      const keys = { '!n': '!', 'nPk': 'perm()', 'nCk': 'comb()', 'n!ₖ': 'multifact()', 'a/b': '/', '√': 'sqrt()', '∛': '^(1/3)', 'ⁿ√': '^(1/)', 'xⁿ': '^', 'x²': '^2', 'π': 'pi', '∞': 'inf', '−': '-', '×': '*', '÷': '/', '≤': '<=', '≥': '>=', 'ⅈ': 'i', 'y′': "y'", 'y″': "y''" }
      const text = keys[k] ?? (/^[a-z]{2,}$/.test(k) ? k + '()' : k)
      insertText(field, text)
      if (text.endsWith('()') || k === 'ⁿ√') field.setSelectionRange(a + text.length - 1, a + text.length - 1)
  }
}
export class MathLiveInput {
  create(parent, value, readonly = false) {
    const f = new MathfieldElement()
    f.mathVirtualKeyboardPolicy = 'manual'
    f.smartFence = false
    f.readOnly = readonly
    if (readonly) f.setAttribute('max-matrix-cols', '144')
    f.value = value
    parent.append(f)
    f.menuItems = []
    return f
  }
  letter(field, c) {
    field.insert('eiπ'.includes(c) ? '\\mathit{' + c + '}' : c)
    field.dispatchEvent(new Event('input'))
  }
  press(field, k) {
    field.focus()
    const commands = { '←': 'moveToPreviousChar', '→': 'moveToNextChar', '↑': 'moveUp', '↓': 'moveDown', '⌫': 'deleteBackward', 'xⁿ': 'moveToSuperscript' }
    const latex = { '!n': '!', 'nPk': '\\operatorname{perm}(#?,#?)', 'nCk': '\\operatorname{comb}(#?,#?)', 'n!ₖ': '\\operatorname{multifact}(#?,#?)', 'ⅈ': 'i', 'a/b': '\\frac{#@}{#?}', '√': '\\sqrt{#0}', '∛': '\\sqrt[3]{#0}', 'ⁿ√': '\\sqrt[#?]{#0}', 'x²': '^{2}', 'π': '\\pi', '∞': '\\infty', '×': '\\times', '÷': '\\div', '−': '-', '≤': '\\le', '≥': '\\ge', 'y′': "y'", 'y″': "y''" }
    if (k === 'AC') { field.value = ''; field.dispatchEvent(new Event('input')); return }
    if (commands[k]) field.executeCommand(commands[k])
    else if (/^[a-z]{2,}$/.test(k)) field.insert('\\operatorname{' + k + '}(#?)')
    else field.insert(latex[k] ?? k)
    if (!'←→↑↓'.includes(k)) field.dispatchEvent(new Event('input'))
  }
}
export class Editor {
  constructor(input, output, invalidate, submit) {
    this.input = input
    this.output = output
    this.invalidate = invalidate
    this.submit = submit
  }
  math(parent, value = '', readonly = false, input = this.input, events = {}) {
    if (readonly) return this.output.create(parent, value, true)
    const field = input.create(parent, value)
    field.onfocus = () => { this.field = field }
    field.addEventListener('input', events.input ?? this.invalidate)
    field.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault()
        const submit = events.submit ?? this.submit
        submit()
      }
    })
    return field
  }
  key(k) { this.input.press(this.field, k.replace('′', "'").replace('″', "''")) }
  insertExample(code) {
    if (this.input === this.output) {
      const latex = code.replace(/([A-Za-z][A-Za-z0-9]+)\(/g, '\\operatorname{$1}(')
        .replace(/\bpi\b/g, '\\pi ').replace(/\*/g, '\\times ')
      this.field.insert(latex, {format: 'latex'})
      this.field.dispatchEvent(new Event('input'))
    } else this.field.insert(code)
  }
  letter(c) { this.field.focus(); this.input.letter(this.field, c) }
}
