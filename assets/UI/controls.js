import { node } from './dom.js'
import { abc, hellenic } from './keyboard.js'

const symbols = new Set('xyz' + abc + abc.toUpperCase() + hellenic + hellenic.toUpperCase())

export class FormControls {
  constructor(editor, t) {
    this.editor = editor
    this.t = t
    this.invalidate = editor.invalidate
  }

  label(parent, key, tag = 'small') {
    const el = node(tag, parent, this.t(key))
    el.dataset.i = key
    return el
  }

  field(parent, key, value) {
    const row = node('div', parent)
    row.className = 'row optionField'
    const caption = this.label(row, key, 'label')
    caption.htmlFor = key
    const field = this.editor.math(row, value)
    field.id = key
    field.setAttribute('aria-labelledby', caption.id = key + 'Label')
    return field
  }

  values(fields) {
    return Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value]))
  }

  operators(parent, field, keys) {
    const row = node('div', parent)
    row.className = 'operatorKeys'
    for (const key of keys) {
      const button = node('button', row, key)
      button.onpointerdown = e => e.preventDefault()
      button.onclick = () => {
        field.focus()
        field.insert(/^[a-z]+$/.test(key) ? ' ' + key + ' ' : key)
      }
    }
    return row
  }

  variable(parent, value = 'x') {
    const select = node('select', parent)
    for (const letter of symbols) select.add(new Option(letter, letter))
    select.value = value
    select.onchange = this.invalidate
    return select
  }

  options(parent, id, choices) {
    const select = node('select', parent)
    select.id = id
    for (const choice of choices) {
      const [value, key] = Array.isArray(choice) ? choice : [choice, choice]
      const option = new Option(this.t(key), value)
      option.dataset.i = key
      select.add(option)
    }
    select.onchange = this.invalidate
    return select
  }
}
