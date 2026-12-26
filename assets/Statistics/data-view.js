import {multipleView, multipleExample, importTable} from './multiple-view.js'
function domain(data, margin = .08) {
  const lo = Math.min(...data), hi = Math.max(...data), pad = lo === hi ? Math.max(.5, Math.abs(lo) * .1) : margin * (hi - lo)
  return [lo - pad, hi + pad]
}
function fitFormula(f, fmt) {
  const coeff = v => fmt(v, 9)
  let plain
  if (f.kind.startsWith('poly')) {
    let terms = []
    for (let j = f.degree; j >= 0; j--) {
      const a = f.coef[j]
      if (a === 0 || Math.abs(a) * Math.max(1, Math.abs(f.model.center) + f.model.scale) ** j < 1e-13 * Math.max(...f.model.b.map(Math.abs))) continue
      terms.push((a < 0 ? ' - ' : terms.length ? ' + ' : '') + coeff(Math.abs(a)) + (j ? '*x' + (j === 1 ? '' : '^' + j) : ''))
    }
    plain = terms.join('').trim() || '0'
  } else {
    const [a, b] = f.coef
    plain = f.kind === 'logFit' ? coeff(a) + (b < 0 ? ' - ' : ' + ') + coeff(Math.abs(b)) + '*ln(x)' : f.kind === 'powerFit' ? coeff(a) + '*x^(' + coeff(b) + ')' : coeff(a) + '*exp(' + coeff(b) + '*x)'
  }
  const tex = '\\hat y=' + plain.replace(/([\d.]+)e([+\-]?\d+)/g, '$1\\cdot10^{$2}').replace(/\*exp/g, '\\,\\exp').replace(/\*ln/g, '\\,\\ln').replace(/\^\(([^)]+)\)/g, '^{$1}').replaceAll('*', '\\,')
  return { tex, plain }
}
export class DataView {
  constructor(isFit) { this.isFit = isFit }
  example(state) {
      if (this.isFit && state.multiple) return multipleExample(state)
      state.values = this.isFit || state.sel === 'pair' ? { x: '1, 2, 3, 4, 5, 6, 7, 8', y: '2, 4, 8, 13, 21, 28, 39, 50' } :
        state.sel === 'raw' ? { x: '2, 3, 3, 4, 6, 7, 8, 8, 8, 10, 14' } :
          { x: '0, 1, 2, 3', y: state.sel === 'weights' ? '0.1, 0.4, 0.3, 0.2' : '1, 4, 3, 2' }
  }
  render(lab, widgets) {
    const {root, state, t, copyButton, change, probability: P} = lab
    const {box, select, el, formula, formulaBook, input, info, btn, warning, fmt, buttons, chart, panel} = widgets
    const isFit = this.isFit
    const {regression, formulas} = lab
    const card = box(root, 'labCard'), kind = isFit ? 'pair' : state.sel
    const multi = isFit && state.multiple
    const kinds = multi ? [...regression.kinds, 'ridge'] : regression.kinds
    select(card, isFit ? 'fitKind' : 'statKind', isFit ? kinds : ['raw', 'freq', 'weights', 'pair'], state.sel, v => change(v, true))
    if (isFit) {
      buttons(card, ['multi.single', 'multi.many'], state.multiple ? 'multi.many' : 'multi.single', key => {
        state.multiple = key === 'multi.many'
        if (!state.multiple && state.sel === 'ridge') state.sel = 'poly1'
        lab.build()
      })
      if (state.multiple) return multipleView(lab, widgets, card)
    }
    const reference = isFit ? formulas.regression(state.sel) : formulas.statistics(kind)
    formulaBook(card, reference)
    const groups = reference.groups
    info(card, t('lab.separateValuesWithSpacesCommasOrNew'))
    let delay
    function update() { clearTimeout(delay); delay = setTimeout(() => { if (card.isConnected) compute() }, 170) }
    const dataGrid = box(card, kind === 'raw' ? '' : 'dataGrid')
    const X = input(dataGrid, 'x', kind === 'raw' ? t('lab.valuesX') : 'X', update, { area: true })
    const Y = kind === 'raw' ? null : input(dataGrid, 'y', kind === 'freq' ? t('lab.counts') : kind === 'weights' ? 'P(X)' : 'Y', update, { area: true })
    if (Y) {
      info(card, t('lab.youCanPasteTwoColumnsFromA'))
      X.onpaste = event => {
        const data = event.clipboardData?.getData('text/plain')?.trim()
        if (!data?.includes('\t')) return
        if (isFit && data.split(/\r?\n/, 1)[0].split('\t').length > 2) {
          event.preventDefault()
          importTable(state, event.clipboardData.getData('text/plain'))
          lab.build()
          return
        }
        const rows = data.split(/\r?\n/).map(row => row.split('\t').map(s => s.trim()))
        if (!rows.every(r => r.length === 2 && r.every(Boolean))) return
        event.preventDefault()
        state.values.x = X.value = rows.map(row => row[0]).join(', ')
        state.values.y = Y.value = rows.map(row => row[1]).join(', ')
        update()
      }
    }
    const options = box(card, 'labFields')
    let order, pct, bins, ci, predict
    if (!isFit) {
      order = input(options, 'order', t('lab.momentK'), update, { hint: 3, dec: true })
      pct = input(options, 'pct', t('lab.percentile'), update, { hint: 90, dec: true })
      if (kind !== 'weights') {
        bins = input(options, 'bins', t('lab.bins'), update, { hint: t('auto'), dec: true })
        ci = select(options, 'confidence', [[90, 'CI 90%'], [95, 'CI 95%'], [99, 'CI 99%']], state.level || 95, v => { state.level = +v; compute() })
      }
    } else {
      predict = input(options, 'predict', t('lab.predictAtX'), update)
    }
    const actions = box(card, 'labHead')
    btn(actions, t('clear'), () => { state.values = {}; lab.build() }, 'subtle')
    if (kind === 'pair') btn(actions, isFit ? t('statistics') : t('regression'), () => {
      const dest = isFit ? 'statistics' : 'regression'
      lab.transfer(dest, isFit ? 'pair' : 'poly1', {x: X.value, y: Y.value})
    }, 'subtle')
    btn(actions, t('go'), () => compute(true), 'action')
    const warn = box(card, 'labWarning')
    const result = box(root, '')
    function compute(force = false) {
      lab.closeChart()
      result.replaceChildren(); warning(warn)
      if (!force && (!X.value.trim() || Y && !Y.value.trim())) return
      try {
        const k = P.number(order?.value || 3), p = P.number(pct?.value || 90), bin = P.number(bins?.value || 0)
        P.check(Number.isInteger(k) && k >= 0 && k <= 20, 'momentRange')
        P.check(Number.isInteger(bin) && bin >= 0 && bin <= 100, 'binsRange')
        const d = P.stats(X.value, kind, Y?.value, k, p, bin, state.level || 95)
        const { x, y, desc } = d
        let fit
        if (isFit) {
          fit = regression.fit(x, y, state.sel)
          const hero = box(result, 'labHero')
          const eq = fitFormula(fit, fmt)
          const head = box(hero, 'labHead'); el(head, 'small', '', t(state.sel)); copyButton(head, eq.plain)
          formula(hero, eq.tex)
          const eqfield = hero.querySelector('math-field')
          if (eqfield) {
            eqfield.style.width = 'max-content'
            eqfield.style.minWidth = '100%'
          }
          const coefficients = el(hero, 'details', 'fitCoefficients')
          el(coefficients, 'summary', '', t('lab.coefficients'))
          fit.coef.forEach((v, i) => {
            const row = box(coefficients, 'labHead')
            el(row, 'span', '', 'a' + i + ' = ' + fmt(v, 14))
            copyButton(row, v, '⧉')
          })
          const score = box(hero, 'labHead')
          el(score, 'b', '', 'R² = ' + fmt(fit.r2, 7)); el(score, 'span', '', 'RMSE = ' + fmt(fit.rmse, 7))
          if (predict.value.trim()) {
            try {
              const v = P.number(predict.value), a = fit.predict(v)
              P.check(!fit.logarithmic || v > 0, 'positiveX'); P.check(Number.isFinite(a))
              const row = box(hero, 'labHead'); el(row, 'b', '', 'ŷ(' + fmt(v) + ') = ' + fmt(a)); copyButton(row, a)
              if (v < desc.lo || v > desc.hi) info(hero, t('lab.outsideTheObservedXRange'))
            } catch (e) { warning(warn, e) }
          }
          if (fit.transform) info(hero, t('lab.fitMinimizesErrorsInLnYScores'))
          if (x.length === fit.degree + 1) info(hero, t('lab.justEnoughPointsToInterpolateCheckPredictions'))
        }
        const views = isFit ? ['fit', 'residuals'] : kind === 'weights' ? ['weighted', 'ecdf'] : kind === 'pair' ? ['scatter', 'hist', 'ecdf', 'box'] : ['hist', 'ecdf', 'box']
        const frame = box(result, 'labCard')
        if (!views.includes(state.tab)) state.tab = views[0]
        if (views.length > 3) select(frame, 'chartType', views, state.tab, draw)
        else buttons(frame, views, state.tab, draw)
        const g = chart(box(frame, 'labPlot'))
        function draw(v) {
          state.tab = v
          let opts = { title: t(v), type: v, domain: domain(x), min: 0, max: 1.06, yname: 'y' }
          if (v === 'hist' || v === 'weighted') {
            const pts = v === 'hist' ? d.hist : d.counts
            let dx = d.dx
            if (v === 'weighted' && pts.length > 1) dx = .8 * Math.min(...pts.slice(1).map(([a], i) => a - pts[i][0]))
            opts = { ...opts, points: pts, dx, max: Math.max(...pts.map(a => a[1])) * 1.15, domain: [pts[0][0] - .65 * dx, pts[pts.length - 1][0] + .65 * dx], yname: v === 'hist' ? 'n' : 'p' }
          } else if (v === 'ecdf') { opts.points = d.cdf; opts.yname = 'F(x)' }
          else if (v === 'box') { opts.desc = desc; opts.data = d.a }
          else {
            const yy = v === 'residuals' ? fit.residual : y
            const [min, max] = domain(v === 'residuals' ? [...yy, 0] : yy, .14)
            opts = { ...opts, type: 'scatter', min, max, points: x.map((u, i) => [u, yy[i]]), slope: v === 'residuals' ? 0 : desc.slope, intercept: v === 'residuals' ? 0 : desc.intercept, fit: v === 'fit' ? fit.predict : null, yname: v === 'residuals' ? 'ε' : 'y' }
          }
          g.set(opts)
        }
        draw(state.tab)
        const rows = (obj, keys) => keys.filter(key => Object.hasOwn(obj, key)).map(key => {
          let v = obj[key], extra = key.endsWith('Moment') ? ' · k = ' + k : key === 'percentile' ? ' · ' + p + '%' : key === 'ci' ? ' · ' + (state.level || 95) + '%' : ''
          let str = Array.isArray(v) ? v.length ? v.map(a => fmt(a)).join(', ') : t('noMode') : fmt(v)
          if (key === 'mape' && v != null) str += '%'
          return [t(key) + extra, str, Array.isArray(v) && v.length ? v.join(', ') : typeof v === 'number' && isFinite(v) ? String(v) : str]
        })
        if (isFit) {
          panel(result, groups.scores, rows(fit, ['r2', 'adjusted', 'rmse', 'mae', 'mape', 'sse']))
          if (fit.omitted) info(result, t('multi.omitted') + ' ' + fit.omitted)
          panel(result, formulas.statistics('pair').groups.paired, rows(desc, ['pearson', 'spearman', 'kendall']))
          const cmp = box(result, 'labCard')
          el(cmp, 'strong', '', t('lab.compareModels'))
          info(cmp, t('lab.trainingDataOnlyTapARowTo'))
          const lines = [t('lab.model') + '\tR²\tRMSE']
          const head = box(cmp, 'compare'); for (let a of [t('lab.model'), 'R²', 'RMSE']) el(head, 'small', '', a)
          for (const opt of regression.kinds) {
            try {
              const r = opt === state.sel ? fit : regression.fit(x, y, opt)
              const b = btn(cmp, '', () => change(opt, true), 'compare' + (opt === state.sel ? ' picked' : ''))
              for (const v of [t(opt), fmt(r.r2, 5), fmt(r.rmse, 5)]) el(b, 'span', '', v)
              lines.push([t(opt), fmt(r.r2), fmt(r.rmse)].join('\t'))
            } catch (e) { }
          }
          copyButton(cmp, lines.join('\n'), t('copyAll'))
          const table = ['x\ty\tŷ\ty-ŷ', ...x.map((v, i) => [v, y[i], fmt(fit.predict(v), 14), fmt(fit.residual[i], 14)].join('\t'))]
          copyButton(cmp, table.join('\n'), t('lab.copyResiduals'))
          return
        }
        if (kind === 'pair') panel(result, groups.paired, rows(desc, ['meanY', 'varY', 'cov', 'sampleCov', 'pearson', 'spearman', 'kendall', 'slope', 'intercept', 'r2']))
        panel(result, groups.summary, rows(desc, ['n', 'mean', 'median', 'modes', 'variance', 'sd', 'sampleVar', 'sampleSD', 'se', 'ci', 'sum', 'sumSq', 'geomMean', 'harmMean', 'rms']))
        if (desc.ci) info(result, t('lab.theTIntervalAssumesIndependentObservationsAnd'))
        panel(result, groups.moments, rows(desc, ['rawMoment', 'centralMoment', 'standardMoment', 'skew', 'kurt', 'excess']))
        panel(result, groups.spread, rows(desc, ['lo', 'hi', 'range', 'q1', 'q3', 'iqr', 'percentile', 'outliers', 'meanDev', 'mad', 'cv']))
        info(result, t('lab.meansUndefinedEmpiricalMomentsUseDivisorN'))
      } catch (e) { warning(warn, e) }
    }
    compute()
  }
}
