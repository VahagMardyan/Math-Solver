import { node } from '../UI/dom.js'

export class BooleanForm {
  mount({ controls, expr, extra }) {
    controls.operators(extra, expr.firstChild, ['(', ')', '!', 'and', 'or', '^', '~', '&', '|', "'"])
    controls.label(extra, 'logic.hint')
    return () => ({})
  }
}

export class BooleanResult {
  render(parent, data, t, clipboard) {
    if (!data.truth) return
    const { variables, outputs } = data.truth
    if (data.kmap) this.drawMap(parent, data.kmap, outputs, t)
    const header = node('div', parent)
    header.className = 'digitalTitle'
    node('strong', header, t('logic.truth') + ' · ' + outputs.length)
    const rows = [[...variables, 'F']]
    outputs.forEach((bit, index) => {
      const input = variables.length ? [...index.toString(2).padStart(variables.length, '0')] : []
      rows.push([...input, bit])
    })
    clipboard.button(header, () => rows.map(row => row.join('\t')).join('\n'), t('copy'))
    const scroll = node('div', parent)
    scroll.className = 'truthScroll'
    const table = node('table', scroll)
    table.className = 'digitalTable'
    const titles = table.createTHead().insertRow()
    for (const label of rows[0]) node('th', titles, label)
    const body = table.createTBody()
    for (const values of rows.slice(1)) {
      const row = body.insertRow()
      for (const value of values) node('td', row, value)
      if (values.at(-1)) row.className = 'trueRow'
    }
  }

  drawMap(parent, map, outputs, t) {
    node('strong', parent, t('logic.map'))
    if (map.groups.length) node('small', parent, t('logic.selectGroup'))
    const controls = node('div', parent)
    controls.className = 'groupPicker'
    const container = node('div', parent)
    container.className = 'mapGrid'
    const [layer, vertical, horizontal] = map.axes
    const cells = []
    for (const plane of map.planes) {
      const table = node('table', container)
      table.className = 'digitalTable kmap'
      if (layer) node('caption', table, layer + ' = ' + plane)
      const titles = table.createTHead().insertRow()
      node('th', titles, [vertical, horizontal].filter(Boolean).join(' ╲ '))
      for (const column of map.columns) node('th', titles, column)
      const body = table.createTBody()
      for (const r of map.rows) {
        const row = body.insertRow()
        node('th', row, r)
        for (const c of map.columns) {
          const id = parseInt(plane + r + c || '0', 2)
          const cell = cells[id] = node('td', row, outputs[id])
          const members = map.groups.flatMap((group, i) => group.cells.includes(id) ? [i + 1] : [])
          if (members.length) {
            cell.className = 'covered'
            node('sup', cell, members.join(','))
          }
        }
      }
    }
    let selected = -1
    map.groups.forEach(({ term, cells: group }, i) => {
      const button = node('button', controls, (i + 1) + ' · ' + term)
      button.setAttribute('aria-pressed', 'false')
      button.onclick = () => {
        selected = selected === i ? -1 : i
        for (const [k, b] of Array.from(controls.children).entries()) {
          b.setAttribute('aria-pressed', String(k === selected))
        }
        cells.forEach((cell, id) => cell.classList.toggle('selectedGroup', selected === i && group.includes(id)))
      }
    })
  }
}
