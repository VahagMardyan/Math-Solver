import { $, node } from '../UI/dom.js'
import { FormulaView } from '../UI/formula-view.js'
import { AnalysisView } from './analysis.js'
import { GraphBounds } from './bounds.js'
const fmt = v => String(Number(v.toPrecision(5)))
const colors = ['#00836e', '#c45412', '#3759c6', '#9928a3', '#b42352', '#52751a', '#39445a']

class GraphLegend {
  constructor(root, redraw) {
    this.root = root
    this.redraw = redraw
  }

  set(labels) {
    this.root.replaceChildren()
    this.hidden = new Set()
    this.outputs = []
    this.root.hidden = labels.length === 1
    if (this.root.hidden) return
    labels.forEach((label, i) => {
      const row = node('div', this.root)
      row.style.setProperty('--curve', colors[i])
      const toggle = node('button', row, String(i + 1))
      toggle.type = 'button'
      toggle.setAttribute('aria-pressed', 'true')
      toggle.setAttribute('aria-describedby', 'graphToggle')
      toggle.onclick = () => {
        if (!this.hidden.delete(i)) this.hidden.add(i)
        toggle.setAttribute('aria-pressed', String(!this.hidden.has(i)))
        this.redraw()
      }
      FormulaView.line(row, 'y_{' + (i + 1) + '}=' + label)
      this.outputs.push(node('output', row))
    })
  }

  inspect(rows, index) {
    this.outputs.forEach((output, i) => {
      const value = rows?.[i][index]
      output.textContent = index == null || this.hidden.has(i) ? '' : value == null ? '—' : fmt(value)
    })
  }
}

export class GraphView {
  constructor(canvas, sample, t) {
    this.canvas = canvas
    this.ctx = canvas.getContext("2d")
    this.sample = sample
    this.t = t
    this.analysis = new AnalysisView(t)
    this.legend = new GraphLegend($('graphLegend'), () => this.draw())
    this.pointers = new Map()
    this.seq = 0
    $('plus').onclick = () => this.zoom(1.5)
    $('minus').onclick = () => this.zoom(1 / 1.5)
    $('reset').onclick = () => this.home()
    canvas.onwheel = e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY) }
    canvas.onpointerdown = e => {
      canvas.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, [e.offsetX, e.offsetY])
      this.down = this.pointers.size === 1 ? [e.offsetX, e.offsetY] : null
    }
    const distance = () => { let [a, b] = this.pointers.values(); return Math.hypot(b[0] - a[0], b[1] - a[1]) || 1 }
    canvas.onpointermove = e => {
      let prev = this.pointers.get(e.pointerId); if (!prev) return
      const x = e.offsetX, y = e.offsetY
      if (this.pointers.size === 2) {
        let old = distance(); this.pointers.set(e.pointerId, [x, y])
        const [a, b] = this.pointers.values()
        this.zoom(distance() / old, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
      } else {
        if (this.down && Math.hypot(x - this.down[0], y - this.down[1]) < 4) return
        this.down = null; this.trace = null; this.cx -= (x - prev[0]) * this.fx / this.scale; this.cy += (y - prev[1]) * this.fy / this.scale
        this.pointers.set(e.pointerId, [x, y]); this.refresh()
      }
    }
    canvas.onpointerup = e => {
      if (this.down) {
        this.trace = this.cx + (e.offsetX - this.width / 2) * this.fx / this.scale
        this.draw([e.offsetX, e.offsetY])
      }
      this.pointers.delete(e.pointerId); this.down = null
    }
    canvas.onpointercancel = e => { this.pointers.delete(e.pointerId); this.down = null }
    window.addEventListener('resize', () => this.refresh())
  }
  translate({analysis, curves}) {
    this.range.caption($('graphSelection'), this.t)
    this.analysis.set(analysis, curves, colors)
    this.draw()
  }
  start(text, {axes, curves, bounds, reused, analysis}) {
    if (!reused) {
      this.legend.set(curves)
      this.analysis.set(analysis, curves, colors)
      $('graphToggle').hidden = curves.length === 1
    }
    $('chart').hidden = false
    this.expr = text
    this.axes = axes
    this.range = new GraphBounds(bounds)
    this.range.caption($('graphSelection'), this.t)
    this.home()
  }
  home() {
    this.cy = 0
    this.trace = this.curve = null
    this.scale = this.initialScale = Math.min(this.canvas.clientWidth, this.canvas.clientHeight) / 12
    const half = this.canvas.clientWidth * this.axes[0] / (2 * this.scale)
    this.bounds = this.range.initial([-half, half])
    const [lo, hi] = this.bounds
    this.cx = this.center = lo + (hi - lo) / 2
    const marks = this.analysis.visible(lo, hi, this.canvas.clientWidth, this.legend.hidden)
    const maxY = Math.max(0, ...marks.map(p => Math.abs(p.y)))
    this.fy = Math.max(this.axes[1], maxY * (this.scale / (this.canvas.clientHeight * .42)))
    this.refresh()
  }
  refresh() {
    if ($('chart').hidden) return
    const { canvas, ctx, scale, expr } = this
    const width = this.width = canvas.clientWidth
    this.height = canvas.clientHeight
    if (!width || !this.height) return
    // Fit the requested x interval even after rotation, without rescaling y.
    this.fx = (this.bounds[1] - this.bounds[0]) * (this.initialScale / width)
    const span = this.fx * (width / scale)
    const half = span / 2
    const [left, right] = this.range.constrain(this.cx - half, this.cx + half)
    if (left !== this.cx - half || right !== this.cx + half) this.cx = left + half
    const cx = this.cx
    const ratio = window.devicePixelRatio || 1
    canvas.width = width * ratio
    canvas.height = this.height * ratio
    ctx.scale(ratio, ratio)
    this.draw()
    clearTimeout(this.timer)
    const view = ++this.seq
    this.timer = setTimeout(() => {
      if (!$('chart').hidden) this.sample({ view, text: expr, lo: cx - span, hi: cx + span, count: width * 4 })
    }, 45)
  }
  plot(data) {
    if (data.view !== this.seq) return
    const { cx, width, fx, scale } = this
    const rows = Array.isArray(data.points[0]) ? data.points : [data.points]
    this.curve = { lo: cx - fx * (width / scale), step: fx / (2 * scale), rows }
    this.draw()
  }
  zoom(factor, x = this.width / 2, y = this.height / 2) {
    const next = Math.max(.015, Math.min(1e6, this.scale * factor))
    this.cx += (x - this.width / 2) * this.fx * (1 / this.scale - 1 / next)
    this.cy -= (y - this.height / 2) * this.fy * (1 / this.scale - 1 / next)
    this.scale = next
    this.refresh()
  }
  draw(tap) {
    const { ctx, width, height, cx, cy, scale, fx, fy, curve, trace } = this
    const g = ctx, w = width, h = height, X = x => w / 2 + (x - cx) / fx * scale, Y = y => h / 2 - (y - cy) * scale / fy
    g.clearRect(0, 0, w, h)
    function spacing(f, axis) {
      let k = (52 / scale) * f, base = 10 ** Math.floor(Math.log10(k))
      if (axis > 1 && k > 10 && k <= 180) return [15, 30, 45, 60, 90, 180].find(n => n >= k)
      return [1, 2, 5, 10].find(n => n * base >= k) * base
    }
    const sx = spacing(fx, this.axes[0]), sy = spacing(fy, this.axes[1])
    function line(x, y, u, v, c) { g.beginPath(); g.strokeStyle = c; g.moveTo(x, y); g.lineTo(u, v); g.stroke() }
    g.lineWidth = 1; g.font = '11px system-ui'; g.fillStyle = '#547185'
    for (let j = -16; j <= 16; j++) {
      const ix = Math.round(cx / sx) + j, iy = Math.round(cy / sy) + j
      const x = X(ix * sx), y = Y(iy * sy)
      if (x >= 0 && x <= w) { line(x, 0, x, h, ix ? '#e4ecef' : '#6c8896'); g.fillText(fmt(ix * sx), x + 3, Math.min(h - 5, Math.max(13, Y(0) + 14))) }
      if (y >= 0 && y <= h) { line(0, y, w, y, iy ? '#e4ecef' : '#6c8896'); if (iy) g.fillText(fmt(iy * sy), Math.max(3, Math.min(w - 40, X(0) + 4)), y - 4) }
    }
    const half = fx * (w / (2 * scale))
    const [left, right] = scale === this.initialScale && cx === this.center
      ? this.bounds : [cx - half, cx + half]
    const label = fmt(left) === fmt(right) ? String : fmt
    const prefix = this.range.unbounded ? this.t('rangeVisible') + ' · ' : ''
    $('coords').textContent = prefix + GraphBounds.notation(label(left), label(right))
    $('graphPoint').hidden = true
    if (!curve) return this.legend.inspect(null, null)
    const { lo, step: dx, rows } = curve
    const index = trace === null ? null : Math.round((trace - lo) / dx)
    this.legend.inspect(rows, index)
    if (index !== null) {
      const x = lo + index * dx
      line(X(x), 0, X(x), h, '#ec993c')
      $('coords').textContent = rows.length === 1 && rows[0][index] != null
        ? '(' + fmt(x) + ', ' + fmt(rows[0][index]) + ')' : 'x = ' + fmt(x)
    }
    rows.forEach((values, j) => {
      if (this.legend.hidden.has(j)) return
      g.beginPath(); g.lineWidth = 2.6; g.strokeStyle = colors[j]
      let prev = null
      values.forEach((v, i) => {
        if (v === null || Math.abs(Y(v)) > h * 10) { prev = null; return }
        const a = X(lo + i * dx), b = Y(v)
        if (prev === null || Math.abs(prev - b) > h) g.moveTo(a, b); else g.lineTo(a, b)
        prev = b
      })
      g.stroke()
      if (index == null || values[index] == null) return
      g.beginPath()
      g.arc(X(lo + index * dx), Y(values[index]), 5, 0, 2 * Math.PI)
      g.fillStyle = colors[j]
      g.fill()
    })
    const points = this.analysis.visible(left, right, w, this.legend.hidden)
    this.analysis.draw(g, points, X, Y, colors, h)
    const hit = this.analysis.inspect(tap)
    if (hit) $('coords').textContent = '(' + fmt(hit.x) + ', ' + fmt(hit.y) + ')'
  }
}
