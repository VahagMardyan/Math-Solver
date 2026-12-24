import { node } from '../UI/dom.js'
import { LabChart } from '../Statistics/labchart.js'

export class ComparisonChart {
  constructor(root, t) {
    this.root = root
    this.t = t
  }

  clear() {
    this.chart?.close()
    this.chart = null
    this.root.hidden = true
    this.root.replaceChildren()
  }

  render(plot) {
    this.clear()
    if (!plot) return
    const {root, t} = this
    const {points, domain} = plot
    const curves = plot.curves.map(({label, values}, i) => ({
      label: t(label), values, color: i ? '#c05a16' : '#007c70'
    }))
    const values = [...curves.flatMap(c => c.values), ...points.map(p => p[1])].filter(Number.isFinite)
    const lo = Math.min(...values), hi = Math.max(...values)
    const padding = (hi - lo || Math.abs(lo) || 1) * .08
    root.hidden = false
    this.chart = new LabChart(root, {
      t,
      in: t('lab.zoomIn'), out: t('lab.zoomOut'), home: t('lab.resetView'),
      tip: t('lab.tapToInspectDragToPanPinch')
    })
    this.chart.set({type: 'comparison', title: t('curveComparison'), domain, curves, points,
      min: lo - padding, max: hi + padding})
    const legend = node('div', root)
    legend.className = 'curveLegend'
    curves.forEach(({label, color}, i) => {
      const item = node('span', legend, (i ? '┄ ' : '━ ') + label)
      item.style.color = color
    })
    if (points.length) node('span', legend, '● ' + t('knots'))
    this.chart.canvas.before(legend)
  }
}
