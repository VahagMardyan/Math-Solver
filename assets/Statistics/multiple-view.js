import { predictRows } from './multiple.js'
import { number } from './numbers.js'

export function importTable(state, text) {
  state.multiple = true
  state.values.table = text
  state.values.future = ''
  const first = text.split(/\r?\n/, 1)[0].split('\t')
  state.header = first.every(v => v.trim() && !Number.isFinite(Number(v)) && !v.includes('/'))
}

export function multipleExample(state) {
  const rows = Array.from({ length: 30 }, (_, i) => {
    const x = i + 1, z = (17 * i % 31) + 1
    return [x, z, 5 + 2 * x + 3 * z + (i % 3 - 1) * 0.4].join('\t')
  })
  importTable(state, 'X1\tX2\tY\n' + rows.join('\n'))
  state.values.future = '2\t3'
  state.values.lambda = '1'
}

function equation(kind) {
  if (kind === 'powerFit') return '\\hat y=a_0\\prod_{j=1}^p x_j^{a_j}'
  if (kind === 'expFit') return '\\hat y=a_0\\exp\\left(\\sum_{j=1}^p a_j x_j\\right)'
  if (kind === 'logFit') return '\\hat y=a_0+\\sum_{j=1}^p a_j\\ln x_j'
  if (kind === 'ridge' || kind === 'poly1') return '\\hat y=a_0+\\sum_{j=1}^p a_j x_j'
  return '\\hat y=a_0+\\sum_{j=1}^p\\sum_{k=1}^' + kind.slice(4) + 'a_{jk} x_j^k'
}

function correlationView(lab, w, parent, { names, count }) {
  const { t, copyButton, formulas } = lab
  const { box, el, info, buttons, btn, fmt } = w
  const card = box(parent, 'labCard')
  const head = box(card, 'labHead')
  el(head, 'strong', '', t('multi.corr'))
  el(head, 'small', '', t('multi.rows') + ' ' + count + ' · X × ' + (names.length - 1))
  const methods = ['pearson', 'spearman', 'kendall']
  const cache = {}
  let current = 'pearson', showAll = false
  buttons(card, methods, current, key => { current = key; showAll = false; draw() })
  const filter = w.select(card, 'corrColumn', [['all', t('multi.columns')],
    ...names.map((name, i) => [String(i), name])], 'all', () => { showAll = false; draw() })
  filter.setAttribute('aria-label', t('multi.columns'))
  const body = box(card, '')
  const book = formulas.statistics('pair').groups.paired
  w.formulaBook(card, {
    lead: [t('multi.corr'), 'r,\\quad\\rho_s,\\quad\\tau_b'],
    groups: {
      pairs: [t('multi.corr'), book[1].filter(row => [t('lab.centeredSums'), t('lab.averageRankForTies'),
      ...methods.map(t)].includes(row[0])), t('multi.constant')]
    }
  })
  function draw() {
    body.replaceChildren()
    if (!cache[current]) return info(body, t('multi.busy'))
    const pairs = filter.value === 'all' ? cache[current] :
      cache[current].filter(({i, j}) => i === +filter.value || j === +filter.value)
    const strong = ({ j, r }) => j < names.length - 1 && Math.abs(r) >= .8
    const bar = box(body, 'labHead')
    if (+filter.value !== names.length - 1) el(bar, 'small', '', t('multi.strong') + ' · ' + pairs.filter(strong).length)
    copyButton(bar, () => ['X\tX/Y\t' + t(current), ...pairs.map(({ i, j, r }) =>
      [names[i], names[j], r ?? '—'].join('\t'))].join('\n'), t('copyAll'))
    const table = box(body, 'corrList')
    for (const pair of showAll ? pairs : pairs.slice(0, 8)) {
      const { i, j, r } = pair
      const row = box(table, 'labHead' + (strong(pair) ? ' highCorr' : ''))
      el(row, 'span', '', names[i] + ' ↔ ' + names[j])
      el(row, 'b', '', fmt(r, 6))
    }
    if (!showAll && pairs.length > 8) btn(body, t('multi.all') + ' (' + pairs.length + ')', () => {
      showAll = true
      draw()
    }, 'subtle')
  }
  return ({ method, pairs }) => {
    cache[method] = pairs
    if (method === current) draw()
  }
}

export function multipleView(lab, w, card) {
  const { state, root, t, copyButton } = lab
  const { input, el, info, box, btn, warning, formula, fmt, panel, chart } = w
  const kind = state.sel, ridge = kind === 'ridge'
  formula(card, equation(kind))
  if (ridge) {
    info(card, t('multi.ridge'))
    formula(card, '\\min_{b}\\sum_i(y_i-b_0-\\sum_j b_j z_{ij})^2+\\lambda\\sum_{j=1}^p b_j^2')
  } else if (kind.startsWith('poly') && kind !== 'poly1') info(card, t('multi.additive'))
  info(card, t('multi.hint'))
  const data = input(card, 'table', t('multi.table'), force => { clear(); if (force) calculate() },
    { area: true, hint: 'X1\tX2\t…\tY' })
  data.wrap = 'off'
  data.onpaste = e => {
    const text = e.clipboardData?.getData('text/plain')
    if (!text?.includes('\t') || (data.value && data.selectionEnd - data.selectionStart !== data.value.length)) return
    e.preventDefault()
    importTable(state, text)
    lab.build()
  }
  const header = el(card, 'label', 'multiHeader')
  const check = el(header, 'input')
  check.type = 'checkbox'
  check.checked = !!state.header
  el(header, 'span', '', t('multi.header'))
  check.onchange = () => { state.header = check.checked; clear() }
  if (ridge) state.values.lambda ??= '1'
  const penalty = ridge && input(card, 'lambda', 'λ', clear, { dec: true })
  const actions = box(card, 'labHead')
  btn(actions, t('clear'), () => { state.values = {}; state.header = false; lab.build() }, 'subtle')
  const go = btn(actions, t('go'), () => worker ? clear() : calculate(), 'action')
  const warn = box(card, 'labWarning')
  const results = box(root, ''), pairs = box(root, '')
  let worker, report
  function stop() {
    if (worker) {
      worker.onmessage = worker.onerror = null
      worker.terminate()
    }
    worker = null
    go.textContent = t('go')
  }
  lab.stopFit = stop
  function clear() {
    stop()
    lab.closeChart()
    warning(warn)
    results.replaceChildren()
    pairs.replaceChildren()
    report = null
  }
  function calculate() {
    clear()
    try {
      const lambda = ridge ? number(penalty.value) : 1
      worker = new Worker(new URL('./fit-worker.js', import.meta.url), { type: 'module' })
      go.textContent = t('stop') + ' · ' + t('multi.busy')
      worker.onerror = () => { stop(); warning(warn, new Error('checkFields')) }
      worker.onmessage = ({ data }) => {
        if (data.error) warning(warn, new Error(data.error))
        if (data.method) {
          report ??= correlationView(lab, w, pairs, data)
          report(data)
        }
        if (data.model) display(data)
        if (data.done) stop()
      }
      worker.postMessage({ text: data.value, header: state.header, kind, lambda })
    } catch (error) { stop(); warning(warn, error) }
  }
  function display(fit) {
    const { model, fitted, residual, names, y } = fit
    const hero = box(results, 'labHero')
    el(hero, 'small', '', t(kind) + ' · ' + y.length + ' × ' + model.scales.length + ' → ' + names.at(-1))
    el(hero, 'b', '', 'R² = ' + fmt(fit.r2, 7))
    if (model.logY) info(hero, t('lab.fitMinimizesErrorsInLnYScores'))
    if (!ridge && y.length === fit.coef.length) info(hero, t('lab.justEnoughPointsToInterpolateCheckPredictions'))
    const details = el(hero, 'details', 'fitCoefficients')
    el(details, 'summary', '', t('lab.coefficients') + ' (' + fit.coef.length + ')')
    const lines = fit.coef.map((v, i) => {
      const index = Math.floor((i - 1) / model.degree), power = (i - 1) % model.degree + 1
      const name = i === 0 ? 'a₀' : names[index] + (power > 1 ? '^' + power : '')
      const row = box(details, 'labHead')
      el(row, 'span', '', name + ' = ' + fmt(v, 12))
      copyButton(row, v, '⧉')
      return [name, v].join('\t')
    })
    copyButton(details, lines.join('\n'), t('copyAll'))
    const forecast = box(results, 'labCard')
    const future = input(forecast, 'future', t('multi.predict'), forecastRows, {
      area: true,
      hint: names.slice(0, -1).join('\t')
    })
    const output = box(forecast, 'labHead'), invalid = box(forecast, 'labWarning')
    function forecastRows() {
      output.replaceChildren()
      warning(invalid)
      if (!future.value.trim()) return
      try {
        const values = predictRows(model, future.value)
        el(output, 'b', '', 'ŷ = ' + values.slice(0, 10).map(v => fmt(v)).join(', ') + (values.length > 10 ? ' …' : ''))
        copyButton(output, values.join('\n'), t('copyAll'))
      } catch (error) { warning(invalid, error) }
    }
    forecastRows()
    const metrics = ['r2', 'adjusted', 'rmse', 'mae', 'mape', 'sse']
    const group = lab.formulas.regression('poly1').groups.scores
    group[1] = group[1].map(row => row[0] === t('adjusted') ? [row[0], row[1], 'd=' + fmt(fit.df)] : row)
    panel(results, group, metrics.map(k => [t(k), fmt(fit[k]) + (k === 'mape' && fit[k] != null ? '%' : ''), fit[k]]))
    if (fit.omitted) info(results, t('multi.omitted') + ' ' + fit.omitted)
    const frame = box(results, 'labCard')
    const lo = Math.min(...y, ...fitted), hi = Math.max(...y, ...fitted), pad = (hi - lo) * .05 || .5
    chart(box(frame, 'labPlot')).set({
      type: 'scatter', title: t('multi.fit'), domain: [lo - pad, hi + pad],
      min: lo - pad, max: hi + pad, points: Array.from(y, (v, i) => [v, fitted[i]]), slope: 1, intercept: 0, yname: 'ŷ'
    })
    copyButton(frame, () => ['Y\tŷ\tY-ŷ', ...Array.from(y, (v, i) => [v, fitted[i], residual[i]].join('\t'))].join('\n'),
      t('lab.copyResiduals'))
  }
  clear()
  if (data.value.trim()) calculate()
}
