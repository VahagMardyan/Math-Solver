import { node } from '../UI/dom.js'

export class ConversionForm {
  select(parent, controls, name, values, initial) {
    const label = controls.label(parent, 'base.' + name, 'label')
    label.htmlFor = name
    const menu = node('select', parent)
    menu.id = name
    for (const value of values) menu.add(new Option(value, value))
    menu.value = initial
    menu.onchange = controls.invalidate
    return menu
  }

  flag(parent, controls, name, checked) {
    const label = node('label', parent)
    const input = node('input', label)
    input.type = 'checkbox'
    input.id = name
    input.checked = checked
    input.onchange = controls.invalidate
    controls.label(label, 'base.' + name, 'span')
    return input
  }

  mount({controls, config, expr, extra, saved, example, option}) {
    extra.className = 'conversionOptions'
    const formats = ['integer', 'encode', 'decode']
    const format = controls.options(config, 'conversionFormat', formats.map(k => [k, 'base.' + k]))
    const words = {shifts: '128 >>> 1', bitwise: '5 & 3', logical: '4 and 2'}
    format.value = saved?.format || (formats.includes(option) ? option : 'integer')
    const numbers = node('div', config)
    numbers.className = 'numberControls'
    const bases = Array.from({length: 35}, (_, i) => i + 2)
    const fromBase = this.select(numbers, controls, 'fromBase', bases, saved?.fromBase || 10)
    const toBase = this.select(numbers, controls, 'toBase', bases, saved?.toBase || 2)
    const bits = this.select(numbers, controls, 'bits', [8, 16, 32, 64, 128], saved?.bits || 8)
    const settings = node('div', extra)
    const flags = node('div', settings)
    flags.className = 'integerFlags'
    const signed = this.flag(flags, controls, 'signed', saved?.signed ?? false)
    const twos = this.flag(flags, controls, 'twos', saved?.twos ?? true)
    const field = expr.firstChild
    controls.operators(settings, field, ['&', '|', '~', '^', '>>', '<<', '>>>', '<<<', 'and', 'or', '!', '(', ')'])
    const hint = controls.label(extra, 'base.integerHint')
    const update = () => {
      numbers.hidden = settings.hidden = format.value !== 'integer'
      hint.dataset.i = 'base.' + format.value + 'Hint'
      hint.textContent = controls.t(hint.dataset.i)
      controls.invalidate()
    }
    format.onchange = update
    if (example) {
      field.value = words[option] || {integer: '23', encode: '-13.25', decode: '0 01111111 1'}[format.value]
    }
    update()
    return () => format.value === 'integer'
      ? {format: format.value, ...controls.values({fromBase, toBase, bits}), signed: signed.checked, twos: twos.checked}
      : {format: format.value}
  }
}

export class ConversionResult {
  line(root, label, value, clipboard) {
    const row = node('div', root)
    row.className = 'conversionRow'
    node('span', row, label)
    node('code', row, value)
    clipboard.button(row, value, '⧉')
    return row
  }

  render(parent, data, t, clipboard) {
    if (data.bases) {
      for (const [base, value] of Object.entries(data.bases)) {
        const row = this.line(parent, t('base.radix') + ' ' + base, value, clipboard)
        if (+base === data.target) row.classList.add('chosenBase')
      }
      return
    }
    for (const word of data.ieee) {
      const block = node('div', parent)
      block.className = 'floatWord'
      const header = node('div', block)
      header.className = 'digitalTitle'
      node('strong', header, 'binary' + word.width + ' · ' + t('base.' + word.category))
      clipboard.button(header, word.bits, t('copy'))
      const bar = node('div', block)
      bar.className = 'bitLayout'
      for (const key of ['sign', 'exponent', 'fraction']) {
        const part = node('code', bar, word[key])
        part.className = key
        part.title = t('base.' + key)
      }
      this.line(block, t('base.decimal'), word.decimal, clipboard)
      this.line(block, 'HEX', '0x' + word.hex, clipboard)
      this.line(block, t('base.sign'), word.sign, clipboard)
      this.line(block, t('base.exponent') + ' (' + word.code + ')', word.exponent, clipboard)
      this.line(block, t('base.fraction'), word.fraction, clipboard)
    }
  }
}
