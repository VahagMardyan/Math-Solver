import { node } from '../UI/dom.js'
import { LabChart } from './labchart.js'

// A render captures its own form state. Old inputs never write to the new view.
export function createWidgets(lab) {
  const {state, t, locale, editor, copyButton} = lab
  const fmt = (n, digits = 10) => n == null || Number.isNaN(n) ? '—' : typeof n !== 'number' ? String(n) : !isFinite(n) ? (n > 0 ? '∞' : '−∞') : String(+n.toPrecision(digits))
  function el(parent, tag, cls, txt) {
    const e = node(tag, parent, txt ?? ''); if (cls) e.className = cls
    return e
  }
  const box = (parent, cls, txt) => el(parent, 'div', cls, txt)
  const btn = (parent, name, fn, cls = '') => { const b = el(parent, 'button', cls, name); b.type = 'button'; b.onclick = fn; return b }
  function select(parent, id, ids, value, fn) {
    const e = el(parent, 'select', 'labSel'); e.id = id
    for (let item of ids) { let [v, title] = Array.isArray(item) ? item : [item, t(item)]; e.add(new Option(title, v)) }
    e.value = value; e.onchange = () => fn(e.value); return e
  }
  function input(parent, key, title, fn, opt = {}) {
    const l = el(parent, 'label', 'labInput')
    el(l, 'span', '', title)
    const f = el(l, opt.area ? 'textarea' : 'input', ''); f.id = 'q_' + key
    if (!opt.area) { f.type = 'text'; f.inputMode = opt.dec ? 'decimal' : 'text' }
    f.spellcheck = false; f.autocomplete = 'off'
    f.value = state.values[key] ?? ''
    if (opt.hint != null) f.placeholder = opt.hint
    f.oninput = () => { state.values[key] = f.value; fn() }
    f.onkeydown = e => { if (e.key === 'Enter' && (!opt.area || e.ctrlKey)) { e.preventDefault(); fn(true); f.blur() } }
    f.onfocus = () => { if (!opt.area) f.select() }
    return f
  }
  function formula(parent, tex) {
    const place = box(parent, 'labFormula')
    if (typeof MathfieldElement === 'function') editor.math(place, tex, true)
    else place.textContent = tex
  }
  function warning(parent, e) {
    parent.hidden = !e
    parent.textContent = e ? (locale.has(e.message) ? t(e.message) : t('checkFields')) : ''
  }
  function panel(parent, group, rows) {
    const [title] = group
    const card = box(parent, 'metricPanel'), header = box(card, 'labHead')
    el(header, 'strong', '', title)
    const lines = []
    for (const [name, value, raw] of rows) {
      const row = box(card, 'metric')
      el(row, 'span', '', name); el(row, 'b', '', value)
      if (value !== '—') copyButton(row, raw ?? value, '⧉')
      lines.push(name + '\t' + (raw ?? value))
    }
    copyButton(header, lines.join('\n'), t('copyAll'))
    formulas(card, group)
  }
  function equation(parent, row, primary = false) {
    const [caption, ...tex] = row
    const wrap = box(parent, primary ? 'formulaLead' : 'formulaRow')
    const head = box(wrap, 'formulaHeader')
    el(head, 'span', '', caption)
    const latex = tex.length === 1 ? tex[0] : '\\begin{gathered}' + tex.join('\\\\') + '\\end{gathered}'
    const copy = copyButton(head, latex, 'LaTeX')
    copy.title = t('lab.copyLaTeX')
    copy.setAttribute('aria-label', copy.title + ' · ' + caption)
    for (const line of tex) {
      const block = box(wrap, 'texLine')
      // Render only our bundled formulas. Static math also includes accessible MathML.
      if (window.MathLive?.renderMathInElement) {
        block.textContent = '$$' + line + '$$'
        MathLive.renderMathInElement(block)
      } else block.textContent = line
    }
  }
  function showGroup(parent, [, rows, note], lead) {
    parent.replaceChildren()
    if (note) info(parent, note)
    for (const row of rows) if (row !== lead) equation(parent, row)
  }
  function formulas(parent, group) {
    const details = el(parent, 'details', 'equations')
    el(details, 'summary', '', t('lab.formulas'))
    details.ontoggle = () => {
      if (details.open && details.children.length === 1) showGroup(box(details, 'formulaList'), group)
    }
  }
  function formulaBook(parent, { lead, groups }) {
    const sheet = box(parent, 'formulaBook')
    equation(sheet, lead, true)
    const details = el(sheet, 'details', 'equations')
    el(details, 'summary', '', t('lab.formulas'))
    const entries = Object.entries(groups)
    const saved = state.reference
    function remember() {
      state.reference = details.open ? (details.querySelector('[aria-pressed=true]')?.dataset.topic || entries[0][0]) : null
    }
    details.ontoggle = () => {
      if (!sheet.isConnected) return
      remember()
      if (!details.open || details.children.length > 1) return
      const tabs = box(details, 'formulaTabs')
      tabs.setAttribute('role', 'group')
      tabs.setAttribute('aria-label', t('lab.formulaTopics'))
      const list = box(details, 'formulaList')
      function display(key) {
        state.reference = key
        for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.dataset.topic === key))
        showGroup(list, groups[key], lead)
      }
      for (const [key, [title]] of entries) {
        const tab = btn(tabs, title, () => display(key))
        tab.dataset.topic = key
      }
      display(groups[saved] ? saved : entries[0][0])
    }
    if (saved) details.open = true
  }
  function info(parent, text) { return el(parent, 'small', 'labInfo', text) }
  function chart(parent, handles = false) {
    if (lab.plot) lab.plot.close()
    lab.plot = new LabChart(parent, {
      in: t('lab.zoomIn'), out: t('lab.zoomOut'), home: t('lab.resetView'),
      tip: (handles ? t('lab.dragAOrBToChangeThe') : '') +
        t('lab.tapToInspectDragToPanPinch')
    })
    return lab.plot
  }
  function buttons(parent, items, current, fn) {
    const wrap = box(parent, 'segmented')
    for (const item of items) {
      const b = btn(wrap, t(item), () => { for (const z of wrap.children) z.classList.toggle('selected', z === b); fn(item) })
      if (item === current) b.className = 'selected'
    }
    return wrap
  }
  return {fmt, el, box, btn, select, input, formula, warning, panel, formulas, formulaBook, info, chart, buttons}
}
