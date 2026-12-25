import { node } from '../UI/dom.js'

// Multipliers to the group base. Temperatures add the offset before scaling.
export const groups = {
  length: { m: 1, cm: '.01', km: 1000, mm: '.001', 'µm': '.000001', in: '.0254', ft: '.3048', yd: '.9144', mi: '1609.344', nmi: 1852, pc: '30856775814913673' },
  mass: { kg: 1, g: '.001', mg: '.000001', t: 1000, lb: '.45359237', oz: '.028349523125' },
  temp: { '°C': [1, '273.15'], '°F': ['5/9', '459.67'], K: 1 },
  time: { h: 3600, min: 60, s: 1, ms: '.001', d: 86400, wk: 604800 },
  speed: { 'km/h': '5/18', 'm/s': 1, mph: '.44704', kn: '463/900' },
  area: { 'm²': 1, 'cm²': '.0001', 'km²': 1000000, ha: 10000, 'ft²': '.09290304', acre: '4046.8564224' },
  volume: { L: 1, mL: '.001', 'm³': 1000, 'cm³': '.001', 'US gal': '3.785411784', 'UK gal': '4.54609' },
  energy: { J: 1, kJ: 1000, cal: '4.184', kcal: 4184, Wh: 3600, kWh: 3600000, 'kgf·m': '9.80665' },
  pressure: { Pa: 1, kPa: 1000, bar: 100000, atm: 101325, Torr: '101325/760',
    mmHg: '133.322387415', 'kgf/cm²': '98066.5', 'lbf/in²': '6894.757293168361' },
  power: { hp: '745.69987158227022', kW: 1000, W: 1 },
  data: { B: 1, bit: '1/8', kB: 1000, MB: 1e6, GB: 1e9, KiB: 1024, MiB: 1048576, GiB: 1073741824 }
}

export const shortcuts = [
  ['in', 'cm'], ['ft', 'm'], ['yd', 'm'], ['mi', 'km'], ['nmi', 'm'],
  ['acre', 'm²'], ['US gal', 'L'], ['UK gal', 'L'], ['pc', 'km'], ['km/h', 'm/s'],
  ['oz', 'g'], ['lb', 'kg'], ['atm', 'Pa'], ['mmHg', 'Pa'], ['hp', 'kW'],
  ['kgf/cm²', 'Pa'], ['kgf·m', 'J'], ['lbf/in²', 'kPa'], ['°F', '°C'], ['J', 'cal']
].flatMap(([a, b]) => [[a, b], [b, a]])

function key(box, label, action) {
  const button = node('button', box, label)
  button.className = 'op fn'
  button.onpointerdown = e => e.preventDefault()
  button.onclick = action
  return button
}

export function pairPicker(config, keyboard, controls, title, more, picker) {
  const tag = picker ? 'button' : 'select'
  const from = node(tag, config)
  const swap = node('button', config, '⇄')
  const to = node(tag, config)
  const sides = [from, to]
  let values, active = from
  const draw = box => {
    for (const side of sides) {
      const caption = controls.t(side.dataset.aria) + ' · ' + side.value
      const button = key(box, caption, () => { active = side; keyboard.render() })
      picker?.decorate(button, side.value)
      button.classList.add('unitSide')
      button.setAttribute('aria-pressed', String(active === side))
    }
    const choose = value => {
      active.value = value
      active = active === from ? to : from
      changed()
    }
    if (picker) return picker.list(box, values, active.value, choose)
    for (const value of values) {
      key(box, value, () => choose(value)).setAttribute('aria-pressed', String(active.value === value))
    }
    more?.(box)
  }
  function changed() {
    picker?.update()
    controls.invalidate()
    keyboard.render(1)
  }
  for (const [element, name] of [[from, 'from'], [to, 'to'], [swap, 'swap']]) {
    element.dataset.aria = 'qty.' + name
    element.setAttribute('aria-label', controls.t(element.dataset.aria))
    element.id = 'qty-' + name
  }
  picker?.mount(config, sides, () => values, changed)
  from.onchange = to.onchange = changed
  swap.onclick = () => {
    const old = from.value
    from.value = to.value
    to.value = old
    changed()
  }
  return {
    set(choices, source, target) {
      values = choices
      if (!picker) for (const side of sides) side.replaceChildren(...values.map(v => new Option(v, v)))
      from.value = values.includes(source) ? source : values[0]
      to.value = values.includes(target) ? target : values[1]
      active = from
      picker?.update()
      keyboard.setPanel({ title, draw })
    },
    read: () => ({ source: from.value, target: to.value })
  }
}

export class UnitForm {
  mount({ config, keyboard, controls, saved }) {
    const group = controls.options(config, 'quantity', Object.keys(groups).map(k => [k, 'qty.' + k]))
    if (saved?.quantity) group.value = saved.quantity
    const pair = pairPicker(config, keyboard, controls, 'qty.units', box => {
      controls.label(box, 'qty.quick').className = 'alphabetTip'
      shortcuts.forEach(([source, target], i) => {
        const button = key(box, indexLabel(i) + ' · ' + source + ' → ' + target, () => {
          group.value = Object.keys(groups).find(k => Object.hasOwn(groups[k], source))
          populate({source, target})
          controls.invalidate()
        })
        button.classList.add('shortcut')
        const current = pair.read()
        button.setAttribute('aria-pressed', String(current.source === source && current.target === target))
      })
    })
    const populate = state => pair.set(Object.keys(groups[group.value]), state?.source, state?.target)
    populate(saved)
    group.onchange = () => { controls.invalidate(); populate() }
    return () => {
      const { source, target } = pair.read()
      const units = groups[group.value]
      return { quantity: group.value, source, target, scales: [units[source], units[target]] }
    }
  }
}

const mathConstants = [
  ['π', 'π', 'pi'], ['e', 'qty.euler', 'e'], ['φ', 'qty.golden', '(1+√5)/2', '(1+sqrt(5))/2'],
  ['τ', 'qty.tau', '2π', '2*pi'],
]

// CODATA 2022, numerical values in SI. Keep decimal strings exact during insertion.
export const scientific = [
  ['mₚ', '1.67262192595e-27', 'kg'],
  ['mₙ', '1.67492750056e-27', 'kg'],
  ['mₑ', '9.1093837139e-31', 'kg'],
  ['mμ', '1.883531627e-28', 'kg'],
  ['a₀', '5.29177210544e-11', 'm'],
  ['h', '6.62607015e-34', 'J·s'],
  ['μN', '5.0507837393e-27', 'J/T'],
  ['μB', '9.2740100657e-24', 'J/T'],
  ['ℏ', '1.054571817646e-34', 'J·s'],
  ['α', '7.2973525643e-3', ''],
  ['rₑ', '2.8179403205e-15', 'm'],
  ['λc', '2.42631023538e-12', 'm'],
  ['γₚ', '2.6752218708e8', 'rad/(s·T)'],
  ['λc,p', '1.32140985360e-15', 'm'],
  ['λc,n', '1.31959090382e-15', 'm'],
  ['R∞', '10973731.568157', 'm⁻¹'],
  ['u', '1.66053906892e-27', 'kg'],
  ['μₚ', '1.41060679545e-26', 'J/T'],
  ['μₑ', '-9.2847646917e-24', 'J/T'],
  ['μₙ', '-9.6623653e-27', 'J/T'],
  ['μμ', '-4.49044830e-26', 'J/T'],
  ['F', '96485.3321233100184', 'C/mol'],
  ['e', '1.602176634e-19', 'C'],
  ['NA', '6.02214076e23', 'mol⁻¹'],
  ['k', '1.380649e-23', 'J/K'],
  ['Vₘ', '0.02271095464149', 'm³/mol'],
  ['R', '8.31446261815324', 'J/(mol·K)'],
  ['C₀', '299792458', 'm/s'],
  ['C₁', '3.74177185219e-16', 'W·m²'],
  ['C₂', '1.43877687750e-2', 'm·K'],
  ['σ', '5.67037441918e-8', 'W/(m²·K⁴)'],
  ['ε₀', '8.8541878188e-12', 'F/m'],
  ['μ₀', '1.25663706127e-6', 'N/A²'],
  ['Φ₀', '2.06783384846e-15', 'Wb'],
  ['g', '9.80665', 'm/s²'],
  ['G₀', '7.74809172986e-5', 'S'],
  ['Z₀', '376.730313412', 'Ω'],
  ['t', '273.15', 'K'],
  ['G', '6.67430e-11', 'N·m²/kg²'],
  ['atm', '101325', 'Pa'],
]
const indexLabel = i => String(i + 1).padStart(2, '0')
const constants = scientific.map(([symbol, value, unit], i) => {
  const [mantissa, power] = value.split('e')
  const code = power ? mantissa + '*10^(' + power + ')' : mantissa
  const exponent = power?.replace(/[-0-9]/g, c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)])
  const label = mantissa + (power ? ' × 10' + exponent : '') + ' ' + unit
  return [indexLabel(i) + ' · ' + symbol, 'const.' + (i + 1), label, code]
}).concat(mathConstants)

export class ConstantForm {
  mount({ keyboard, controls: { editor, t } }) {
    keyboard.setPanel({
      title: 'constants', draw(box) {
        for (const [symbol, name, label, code = label] of constants) {
          const button = key(box, symbol, () => {
            editor.field.focus()
            if (symbol === 'π' || symbol === 'e') editor.key(symbol)
            else if (editor.input === editor.output) {
              const latex = code.replace('sqrt(5)', '\\sqrt{5}').replace('pi', '\\pi')
                .replace('*', '\\times ').replace(/\^\((-?\d+)\)/, '^{$1}')
              editor.field.insert('(' + latex + ')', { format: 'latex' })
              editor.field.dispatchEvent(new Event('input'))
            } else editor.field.insert('(' + code + ')')
          })
          button.classList.add('constantKey')
          node('small', button, t(name))
          button.title = label
          if (code !== label) node('small', button, label)
        }
      }
    })
  }
}
