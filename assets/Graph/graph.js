import { $ } from '../UI/dom.js'
const fmt = v => String(Number(v.toPrecision(5)))
export class GraphView {
  constructor(canvas, sample) {
    this.canvas = canvas
    this.ctx = canvas.getContext("2d")
    this.sample = sample
    this.pointers = new Map()
    this.seq = 0
    $('plus').onclick = () => this.zoom(1.5)
    $('minus').onclick = () => this.zoom(1 / 1.5)
    $('reset').onclick = () => this.start(this.expr)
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
      if (this.down) { this.trace = this.cx + (e.offsetX - this.width / 2) * this.fx / this.scale; this.draw() }
      this.pointers.delete(e.pointerId); this.down = null
    }
    canvas.onpointercancel = e => { this.pointers.delete(e.pointerId); this.down = null }
    window.addEventListener('resize', () => this.refresh())
  }
  start(text, axes = [this.fx, this.fy]) {
    ;[this.fx, this.fy] = axes
    $('chart').hidden = false
    this.expr = text
    this.cx = this.cy = 0
    this.trace = this.curve = null
    this.scale = Math.min(this.canvas.clientWidth, this.canvas.clientHeight) / 12
    this.refresh()
  }
  refresh() {
    if ($('chart').hidden) return
    const { canvas, ctx, cx, fx, scale, expr } = this
    const width = this.width = canvas.clientWidth
    this.height = canvas.clientHeight
    const ratio = window.devicePixelRatio || 1
    canvas.width = width * ratio
    canvas.height = this.height * ratio
    ctx.scale(ratio, ratio)
    this.draw()
    clearTimeout(this.timer)
    const view = ++this.seq
    this.timer = setTimeout(() => {
      if (!$('chart').hidden) this.sample({ view, text: expr, lo: cx - width * fx / scale, hi: cx + width * fx / scale, count: width * 4 })
    }, 45)
  }
  plot(data) {
    if (data.view !== this.seq) return
    const { cx, width, fx, scale } = this
    this.curve = { lo: cx - width * fx / scale, step: fx / (2 * scale), values: data.points }
    this.draw()
  }
  zoom(factor, x = this.width / 2, y = this.height / 2) {
    const next = Math.max(.015, Math.min(1e6, this.scale * factor))
    this.cx += (x - this.width / 2) * this.fx * (1 / this.scale - 1 / next)
    this.cy -= (y - this.height / 2) * this.fy * (1 / this.scale - 1 / next)
    this.scale = next
    this.refresh()
  }
  draw() {
    const { ctx, width, height, cx, cy, scale, fx, fy, curve, trace } = this
    const g = ctx, w = width, h = height, X = x => w / 2 + (x - cx) * scale / fx, Y = y => h / 2 - (y - cy) * scale / fy
    g.clearRect(0, 0, w, h)
    function spacing(f) {
      let k = 52 * f / scale, base = 10 ** Math.floor(Math.log10(k))
      if (f > 1 && k > 10 && k <= 180) return [15, 30, 45, 60, 90, 180].find(n => n >= k)
      return [1, 2, 5, 10].find(n => n * base >= k) * base
    }
    const sx = spacing(fx), sy = spacing(fy)
    function line(x, y, u, v, c) { g.beginPath(); g.strokeStyle = c; g.moveTo(x, y); g.lineTo(u, v); g.stroke() }
    g.lineWidth = 1; g.font = '11px system-ui'; g.fillStyle = '#547185'
    for (let j = -16; j <= 16; j++) {
      const ix = Math.round(cx / sx) + j, iy = Math.round(cy / sy) + j
      const x = X(ix * sx), y = Y(iy * sy)
      if (x >= 0 && x <= w) { line(x, 0, x, h, ix ? '#e4ecef' : '#6c8896'); g.fillText(fmt(ix * sx), x + 3, Math.min(h - 5, Math.max(13, Y(0) + 14))) }
      if (y >= 0 && y <= h) { line(0, y, w, y, iy ? '#e4ecef' : '#6c8896'); if (iy) g.fillText(fmt(iy * sy), Math.max(3, Math.min(w - 40, X(0) + 4)), y - 4) }
    }
    $('coords').textContent = 'x ∈ [' + fmt(cx - w * fx / (2 * scale)) + ', ' + fmt(cx + w * fx / (2 * scale)) + ']'
    if (!curve) return
    const { lo, step: dx, values } = curve
    g.beginPath(); g.lineWidth = 2.6; g.strokeStyle = '#00836e'
    let prev = null
    values.forEach((v, i) => {
      if (v === null || Math.abs(Y(v)) > h * 10) { prev = null; return }
      let a = X(lo + i * dx), b = Y(v)
      if (prev === null || Math.abs(prev - b) > h) g.moveTo(a, b); else g.lineTo(a, b)
      prev = b
    }); g.stroke()
    if (trace !== null) {
      const i = Math.round((trace - lo) / dx), v = values[i], x = lo + i * dx
      if (v == null) return
      line(X(x), 0, X(x), h, '#ec993c'); g.beginPath(); g.arc(X(x), Y(v), 5, 0, 2 * Math.PI); g.fillStyle = '#eb8f2f'; g.fill()
      $('coords').textContent = '(' + fmt(x) + ', ' + fmt(v) + ')'
    }
  }
}
