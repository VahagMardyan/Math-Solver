import { countRows } from './lab-data.js'
export class CountingView {
  example(state) {
    const values = countRows.find(row => row[0] === state.sel)[2]
    state.values = Object.fromEntries(values.map((v, i) => ['arg' + i, String(v)]))
  }
  render(lab, widgets) {
    const {root, state, t, copyButton, change, probability: P} = lab
    const {box, select, el, formula, input, info, btn, warning, fmt} = widgets
    const card = box(root, 'labCard')
    const menu = select(card, 'countOp', countRows.map(([id]) => [id, t('op_' + id)]), state.sel, change)
    const index = countRows.findIndex(a => a[0] === state.sel)
    for (const [title, i, j] of [[t('lab.counting'), 0, 13], [t('lab.probability'), 13, countRows.length]]) {
      let group = el(menu, 'optgroup'); group.label = title
      for (const id of countRows.slice(i, j).map(a => a[0])) group.append(menu.querySelector('option[value="' + id + '"]'))
    }
    menu.value = state.sel
    const [id, fields, example, tex] = countRows[index]
    formula(card, tex)
    const grid = box(card, 'labFields')
    const inputs = fields.map((title, i) => input(grid, 'arg' + i, title, compute, { dec: index < 13 && id !== 'multinomial' }))
    const tip = id === 'multi' ? t('lab.multiplyNNKN2kAnd') :
      id === 'subfact' ? t('lab.permutationsInWhichNoItemKeepsIts') :
        id === 'multinomial' ? t('lab.enterTheSizesOfGroupsOfIdentical') :
          id === 'classic' ? t('lab.mFavorableOutcomesOutOfNEqually') :
            (id === 'binProb' || id === 'atleast') ? t('lab.independentTrialsWithTheSameSuccessProbability') :
              index < 13 ? t('lab.nonnegativeIntegersUpTo2000') : t('lab.useProbabilitiesFrom0To1Fractions')
    info(card, tip)
    const actions = box(card, 'labHead')
    btn(actions, t('clear'), () => { state.values = {}; lab.build() }, 'subtle')
    btn(actions, t('go'), () => compute(true), 'action')
    const warn = box(card, 'labWarning'), out = box(root, 'labHero')
    function compute(force = false) {
      out.replaceChildren(); out.hidden = true; warning(warn)
      if (!force && inputs.some(f => !f.value.trim())) return
      try {
        const ans = P.counting(id, inputs.map(f => f.value)), v = fmt(ans, 13)
        out.hidden = false
        const row = box(out, 'labHead'); el(row, 'small', '', t('answer')); copyButton(row, String(ans))
        el(out, 'div', 'bigValue' + (v.length > 22 ? ' longNumber' : ''), v)
        if (typeof ans === 'number') el(out, 'small', '', fmt(100 * ans) + '%')
        if (v.length > 22) el(out, 'small', '', v.length + t('lab.digits'))
        if (id === 'multi' || id === 'double') {
          const n = P.number(inputs[0].value), k = id === 'double' ? 2 : P.number(inputs[1].value)
          if (n > 0 && Math.ceil(n / k) <= 20) el(out, 'p', '', Array.from({ length: Math.ceil(n / k) }, (_, i) => n - i * k).join(' × '))
        }
      } catch (e) { warning(warn, e) }
    }
    compute()
  }
}
