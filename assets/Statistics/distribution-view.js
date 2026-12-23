import { distSpecs } from './lab-data.js'
const limits = {
  normal: [[-1e6, 1e6], [.0001, 1e5]], uniform: [[-1e6, 1e6], [-1e6, 1e6]], exponential: [[.0001, 1e5]],
  student: [[1, 10000]], chi2: [[1, 10000]], fisher: [[1, 10000], [1, 10000]], gamma: [[.1, 1000], [.0001, 1e4]], beta: [[.1, 1000], [.1, 1000]],
  lognormal: [[-10, 10], [.01, 3]], bernoulli: [[0, 1]], binomial: [[0, 1000], [0, 1]], poisson: [[0, 1000]], geometric: [[.01, 1]], hyper: [[1, 10000], [0, 10000], [0, 10000]]
}
export class DistributionView {
  example(state) {
    const [specs, [a, b]] = distSpecs[state.sel]
    state.values = {a: String(a), b: String(b), q: '.95'}
    specs.forEach(([, v], i) => state.values['p' + i] = String(v))
  }
  render(lab, widgets) {
    const {root, state, t, copyButton, change, probability: P} = lab
    const {box, select, el, formulaBook, formulas, input, info, btn, warning, fmt, buttons, chart} = widgets
    const card = box(root, 'labCard')
    const menu = select(card, 'distKind', Object.keys(distSpecs), state.sel, change)
    const id = state.sel, [specs, example] = distSpecs[id]
    const reference = lab.formulas.distribution(id)
    formulaBook(card, reference)
    info(card, t('hint.' + id))
    const fields = [], sliders = []
    specs.forEach(([label, val, lo, hi, step], i) => {
      const row = box(card, 'paramRow')
      const f = input(row, 'p' + i, label, () => refresh(true), { hint: val })
      fields.push(f)
      const slider = el(row, 'input', 'labSlider')
      slider.type = 'range'; slider.min = lo; slider.max = hi; slider.step = step
      slider.value = f.value || val; slider.setAttribute('aria-label', label)
      slider.oninput = () => { state.values['p' + i] = f.value = slider.value; refresh(true) }
      sliders.push(slider)
    })
    const disc = reference.discrete
    const primary = disc ? 'pmass' : 'density'
    state.tab = state.tab || primary
    const controls = box(card, 'probControls')
    const sides = select(controls, 'side', disc ? ['between', 'leftTail', 'rightTail', 'point'] : ['between', 'leftTail', 'rightTail'], state.side, v => { state.side = v; refresh() })
    const A = input(controls, 'a', 'a', () => refresh()), B = input(controls, 'b', 'b', () => refresh())
    const warn = box(card, 'labWarning')
    const hero = box(card, 'chance')
    const prob = el(hero, 'b', ''), percent = el(hero, 'span', '')
    let answer
    copyButton(hero, () => String(answer))
    buttons(card, [primary, 'cdf'], state.tab, k => { state.tab = k; refresh(false, true) })
    const graphParent = box(card, 'labPlot'), g = chart(graphParent, true)
    const summary = box(root, 'labCard')
    const readout = box(summary, 'labTiles')
    const quantBox = box(summary, 'metric')
    const q = input(quantBox, 'q', t('lab.quantileQ'), quant, { hint: '0 < q < 1' })
    const quantAnswer = el(quantBox, 'b')
    let model, quantValue
    const qCopy = copyButton(quantBox, () => String(quantValue), '⧉')
    function quant() {
      qCopy.hidden = true; quantAnswer.textContent = '—'
      if (!q.value.trim() || !model) return
      try { quantValue = model.quantile(P.number(q.value)); quantAnswer.textContent = fmt(quantValue); qCopy.hidden = false }
      catch (e) { quantAnswer.textContent = t('quantRange') }
    }
    const [title, main] = reference.groups.main
    formulas(summary, [title, [reference.lead, ...main]])
    const sim = box(summary, 'labHead')
    const amount = input(sim, 'size', t('lab.sampleSize'), () => { }, { hint: '100', dec: true })
    btn(sim, t('lab.drawStatistics'), () => {
      try {
        const n = P.nat(P.number(amount.value || 100), 1, 1000)
        const data = Array.from({ length: n }, () => fmt(model.quantile(Math.max(1e-12, Math.random())), 9))
        lab.transfer('statistics', 'raw', {x: data.join(', ')})
      } catch (e) { warning(warn, e) }
    }, 'subtle')
    function refresh(newModel = false, keep = false) {
      const s = state.side
      A.parentNode.hidden = s === 'leftTail'; B.parentNode.hidden = s === 'rightTail' || s === 'point'
      warning(warn); hero.hidden = true
      if (newModel || !model) {
        try {
          const parameters = fields.map((f, i) => {
            const v = f.value.trim() === '' ? specs[i][1] : P.number(f.value), [min, max] = limits[id][i]
            if (v < min || v > max || specs[i][4] === 1 && !Number.isInteger(v)) {
              throw new RangeError(specs[i][0] + ' ∈ [' + min + ', ' + max + ']' + (specs[i][4] === 1 ? ' ∩ ℤ' : ''))
            }
            const slider = sliders[i]
            slider.min = Math.min(specs[i][2], v)
            slider.max = Math.max(specs[i][3], v)
            slider.value = v; return v
          })
          model = P.model(id, parameters)
          graphParent.hidden = summary.hidden = false
          readout.replaceChildren()
          for (const [name, v] of [['E(X)', model.mean], ['Var(X)', model.variance], ['σ', model.variance == null ? null : Math.sqrt(model.variance)]]) {
            const tile = box(readout, 'tile'); el(tile, 'small', '', name); el(tile, 'strong', '', fmt(v, 7))
            if (v != null) copyButton(tile, fmt(v, 15), '⧉')
          }
          quant()
        } catch (e) {
          model = null; graphParent.hidden = summary.hidden = true
          warning(warn, e); if (e instanceof RangeError) warn.textContent = e.message
          return
        }
      }
      const m = model
      let handles = [], rangeOK = true
      try {
        const bound = (f, d) => f.value.trim() === '' ? d : P.number(f.value)
        const a = bound(A, example[0]), b = bound(B, example[1])
        handles = [s === 'leftTail' ? null : a, s === 'rightTail' || s === 'point' ? null : b]
        if (s === 'between') P.check(a <= b, 'badLimits')
        if (disc) P.check(handles.every(v => v === null || Number.isSafeInteger(v)), 'integerBounds')
        answer = s === 'point' ? m.pdf(a) : s === 'leftTail' ? m.cdf(b) : s === 'rightTail' ? m.sf(disc ? a - 1 : a) : m.interval(a, b)
        prob.textContent = fmt(answer, 10); percent.textContent = fmt(100 * answer, 7) + '%'
        A.placeholder = String(example[0]); B.placeholder = String(example[1]); hero.hidden = false
      } catch (e) { warning(warn, e); handles = []; rangeOK = false }
      const cumulative = state.tab === 'cdf'
      let peak = 1
      if (!cumulative) {
        peak = 0
        const [lo, hi] = m.domain
        if (disc) { for (let i = Math.ceil(lo); i <= Math.floor(hi); i++)peak = Math.max(peak, m.pdf(i)) }
        else {
          for (let i = 0; i <= 400; i++) {
            const v = m.pdf(lo + (hi - lo) * i / 400)
            if (Number.isFinite(v)) peak = Math.max(peak, v)
          }
        }
      }
      g.set({
        domain: m.domain, min: 0, max: cumulative ? 1.04 : (peak || 1) * 1.13, integer: disc, fn: cumulative ? m.cdf : m.pdf, cumulative,
        type: disc ? (cumulative ? 'step' : 'mass') : 'line', yname: cumulative ? 'F(x)' : disc ? 'P(X = x)' : 'f(x)', title: t(id), handles, point: s === 'point',
        caption: rangeOK ? t(s).replace('a', fmt(handles[0])).replace('b', fmt(handles[1])) + ' = ' + fmt(answer, 8) : '',
        move(i, v) {
          if (s === 'between') v = i ? Math.max(handles[0], v) : Math.min(handles[1], v)
          const key = i ? 'b' : 'a'; state.values[key] = (i ? B : A).value = String(v); refresh(false, true)
        }
      }, keep || !newModel)
    }
    refresh(true)
  }
}
