import { $ } from './dom.js'

// Only the Android layout switches the editor. Output always uses MathLive.
export class InputSwitch {
  constructor(editor, native, visual, storage) {
    Object.assign(this, {editor, native, visual, storage})
  }

  mount(rebuild) {
    this.rebuild = rebuild
    $('inputMode').hidden = false
    $('phoneInput').onclick = () => this.select(true)
    $('mathInput').onclick = () => this.select(false)
    this.apply(this.storage.getItem('keyboard') === 'phone')
  }

  apply(phone) {
    this.editor.input = phone ? this.native : this.visual
    $('phoneInput').setAttribute('aria-pressed', String(phone))
    $('mathInput').setAttribute('aria-pressed', String(!phone))
    $('tabs').hidden = $('keys').hidden = phone
  }

  select(phone) {
    if (phone !== (this.editor.input === this.native)) {
      const fields = () => Array.from($('panel').querySelectorAll('math-field, input.typed'))
      const active = fields().indexOf(this.editor.field)
      this.apply(phone)
      this.storage.setItem('keyboard', phone ? 'phone' : 'math')
      this.rebuild()
      const target = fields()[active]
      if (target?.getClientRects().length) this.editor.field = target
    }
    // Keep focus in this tap handler so Android can open its input method.
    this.editor.field?.focus()
  }
}
