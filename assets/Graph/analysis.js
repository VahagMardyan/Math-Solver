import { $, node } from '../UI/dom.js'
import { FormulaView } from '../UI/formula-view.js'
import { studyRules } from './rules.js'

const marks = {zeros: '○', maxima: '▲', minima: '▼', inflections: '◆'}
const fmt = v => String(Number(v.toPrecision(7)))

export class AnalysisView {
  constructor(t) {
    this.t = t
    this.panels = $('graphAnalysis')
    this.key = $('graphMarks')
    this.readout = $('graphPoint')
  }

  set(studies, curves, colors) {
    this.studies = studies
    this.panels.replaceChildren()
    this.key.replaceChildren()
    const shown = new Set(studies.flatMap(d => d.markers.map(m => m.kind)))
    for (const [key, symbol] of Object.entries(marks)) {
      if (shown.has(key)) node('span', this.key, symbol + ' ' + this.t('study.' + key))
    }
    this.key.hidden = !shown.size
    studies.forEach((study, i) => {
      const panel = node('details', this.panels)
      panel.style.setProperty('--curve', colors[i])
      const summary = node('summary', panel, this.t('study.title') + (curves.length > 1 ? ' · ' + (i + 1) : ''))
      FormulaView.line(summary, 'f(x)=' + curves[i])
      const fill = () => {
        if (panel.childElementCount > 1) return
        node('small', panel, this.t('study.scope'))
        for (const [key, rules] of Object.entries(studyRules)) {
          const row = node('div', panel)
          row.className = 'studyRow'
          row.dataset.property = key
          node('strong', row, this.t('study.' + key))
          const text = key === 'parity' ? study.parity : key === 'period' ? study.periodicity : null
          if (text) node('span', row, this.t('study.' + text))
          else if (study[key]) {
            const prefix = {derivative: "f'(x)=", secondDerivative: "f''(x)=", period: 'T='}[key] || ''
            FormulaView.line(row, prefix + study[key] + (key === 'period' ? ',\\quad k\\in\\mathbb{Z}' : ''))
          } else node('span', row, this.t('study.unknown'))
          const criterion = node('div', row)
          criterion.className = 'studyRule'
          for (const rule of rules) FormulaView.line(criterion, rule)
        }
      }
      panel.ontoggle = () => { if (panel.open) fill() }
      if (curves.length === 1) {
        panel.open = true
        fill()
      }
    })
  }

  // Return only visible repetitions. Avoid a solid band of markers at low zoom.
  visible(left, right, width, hidden) {
    const points = []
    this.studies.forEach(({markers, repeat}, i) => {
      if (hidden.has(i)) return
      for (const {x, y, kind} of markers) {
        const start = repeat ? Math.ceil((left - x) / repeat) : 0
        const end = repeat ? Math.floor((right - x) / repeat) : 0
        const stride = Math.max(1, Math.ceil((end - start + 1) * 15 / width))
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) continue
        for (let k = start; k <= end; k += stride) {
          const at = x + k * (repeat || 0)
          if (left <= at && at <= right) points.push({x: at, y, kind, i})
        }
      }
    })
    return points
  }

  draw(ctx, points, X, Y, colors, height) {
    this.locations = []
    ctx.save()
    for (const point of points) {
      const a = X(point.x), b = Y(point.y)
      if (b < 0 || b > height) continue
      this.locations.push({...point, a, b})
      ctx.beginPath()
      const ring = point.kind === 'zeros'
      if (ring) ctx.arc(a, b, 6, 0, Math.PI * 2)
      else if (point.kind === 'inflections') {
        ctx.moveTo(a, b-6); ctx.lineTo(a+6, b); ctx.lineTo(a, b+6); ctx.lineTo(a-6, b)
      } else {
        const direction = point.kind === 'maxima' ? 1 : -1
        ctx.moveTo(a, b-6*direction); ctx.lineTo(a+6, b+4*direction); ctx.lineTo(a-6, b+4*direction)
      }
      ctx.closePath()
      ctx.fillStyle = ring ? '#fff' : colors[point.i]
      ctx.strokeStyle = ring ? colors[point.i] : '#fff'
      ctx.lineWidth = ring ? 2.5 : 1.5
      ctx.fill()
      ctx.stroke()
    }
    ctx.restore()
  }

  inspect(tap) {
    this.readout.hidden = true
    if (!tap) return
    const distance = p => Math.hypot(tap[0] - p.a, tap[1] - p.b)
    const hit = this.locations.filter(p => distance(p) <= 14).sort((a, b) => distance(a) - distance(b))[0]
    if (!hit) return
    const labels = this.locations.filter(p => p.x === hit.x && p.y === hit.y)
      .map(p => (this.studies.length > 1 ? (p.i + 1) + ' · ' : '') + this.t('study.' + p.kind))
    this.readout.textContent = labels.join(' / ') + '  (' + fmt(hit.x) + ', ' + fmt(hit.y) + ')'
    this.readout.hidden = false
    return hit
  }
}
