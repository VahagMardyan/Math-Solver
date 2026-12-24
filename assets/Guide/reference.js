import { node } from '../UI/dom.js'
import { FormulaView } from '../UI/formula-view.js'
import { operationRows } from './operations.js'
import { criterionRow } from '../Series/criteria.js'
import { digitalRows } from './digital.js'

export class FunctionReference {
  constructor(definitions) {
    this.definitions = new Map(Object.entries(definitions))
    this.names = {}
  }

  static async load() {
    const response = await fetch(new URL('./functions.json', import.meta.url))
    if (!response.ok) throw new Error('Missing function reference')
    return new FunctionReference(await response.json())
  }

  *entries(query) {
    for (const [name, {example, lines}] of this.definitions) {
      const names = [name, ...(this.names[name] || [])]
      const alias = names.includes(query) ? query : names.find(key => key.toLowerCase() === query)
      const code = alias ? example.replace(/^\w+/, alias) : example
      yield [code, 'fn.' + name, null, null, lines, names]
    }
  }

  rows(calls, t) {
    const rows = []
    for (const {name, integer, value} of calls) {
      const definition = this.definitions.get(name)
      if (!definition) continue
      const row = [t('fn.' + name), ...definition.lines]
      if (name === 'gamma' && Number.isInteger(integer) && integer > 0 && integer <= 100 && /^\d+$/.test(value)) {
        const n = integer - 1
        const factors = n > 1 && n <= 7 ? Array.from({length: n}, (_, i) => n - i).join('\\cdot ') + '=' : ''
        row.push('\\Gamma(' + integer + ')=' + n + '!=' + factors + value)
      }
      rows.push(row)
    }
    return rows
  }
}

export class CalculationFormulas {
  constructor(reference, clipboard, t) {
    this.t = t
    this.reference = reference
    this.view = new FormulaView(t, clipboard.button.bind(clipboard))
  }

  render(parent, calls, request, data) {
    parent.replaceChildren()
    const rows = [...operationRows(request, this.t), ...digitalRows(request, this.t),
      ...this.reference.rows(calls || [], this.t)]
    const test = criterionRow(data?.criterion, this.t)
    if (test) rows.unshift(test)
    parent.hidden = !rows.length
    if (!rows.length) return
    this.view.equation(parent, rows[0], true)
    if (rows.length > 1) {
      const details = node('details', parent)
      details.className = 'equations'
      node('summary', details, this.t('lab.formulas') + ' (' + (rows.length - 1) + ')')
      details.ontoggle = () => {
        if (details.open && details.children.length === 1) {
          for (const row of rows.slice(1)) this.view.equation(details, row)
        }
      }
    }
  }
}
