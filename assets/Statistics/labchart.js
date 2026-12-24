import { ChartRange } from '../Graph/chart-range.js'
import { GraphBounds } from '../Graph/bounds.js'

// A chart owns its viewport. Distribution handles and traces are in data coordinates.
export class LabChart {
    constructor(container, labels) {
        const el = (type, parent, caption = '') => { let e = document.createElement(type); e.textContent = caption; parent.append(e); return e }
        this.root = container
        this.t = labels.t
        const top = el('div', container); top.className = 'plotControls'
        this.title = el('strong', top)
        for (const [txt, alt, f] of [['−', labels.out, .72], ['+', labels.in, 1.4], ['⌂', labels.home, 0]]) {
            const b = el('button', top, txt); b.type = 'button'; b.title = alt; b.setAttribute('aria-label', alt)
            b.onclick = () => f ? this.zoom(f, .5) : this.reset()
        }
        this.canvas = el('canvas', container); this.canvas.tabIndex = 0
        this.readout = el('output', container)
        this.range = new ChartRange(container, labels.t, bounds => {
            this.bounds = new GraphBounds(bounds)
            this.reset()
        })
        this.hint = el('small', container, labels.tip)
        this.ptr = new Map()
        this.events()
        this.resize = new ResizeObserver(() => this.schedule()); this.resize.observe(this.canvas)
    }
    close() { this.resize.disconnect(); cancelAnimationFrame(this.timer) }
    set(opts, keep = false) {
        this.opts = opts
        this.title.textContent = opts.title
        this.canvas.setAttribute('aria-label', opts.title)
        if (!keep || !this.view) {
            this.bounds = new GraphBounds(null)
            this.range.clear()
            this.reset()
        }
        else this.schedule()
    }
    reset() {
        this.bounds.caption(this.range.selection, this.t)
        this.home = this.bounds.initial(this.opts.domain)
        this.view = [...this.home]
        this.trace = null
        this.schedule()
    }
    schedule() { cancelAnimationFrame(this.timer); this.timer = requestAnimationFrame(() => this.paint()) }
    zoom(f, r) {
        if (!this.opts) return
        const [l, h] = this.view, w = h - l, base = this.home[1] - this.home[0]
        const nw = Math.max(this.opts.integer ? Math.min(2, base) : base / 1500, Math.min(base * 6, w / f))
        const start = l + (w - nw) * r
        this.view = this.bounds.constrain(start, start + nw); this.schedule()
    }
    events() {
        const c = this.canvas, P = this.ptr
        const pos = e => e.clientX - c.getBoundingClientRect().left
        const ratio = x => Math.max(0, Math.min(1, (x - this.L) / this.W))
        const coord = x => this.view[0] + (this.view[1] - this.view[0]) * ratio(x)
        const distance = () => { const [a, b] = P.values(); return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) }
        c.onwheel = e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0018), ratio(pos(e))) }
        c.onkeydown = e => {
            if (['+', '=', '-', 'Home', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault()
                if (e.key === 'Home') this.reset()
                else if (e.key.startsWith('Arrow')) {
                    const step = this.opts.integer ? 1 : (this.view[1] - this.view[0]) / 100
                    this.trace = (this.trace ?? coord(this.L + this.W / 2)) + (e.key === 'ArrowLeft' ? -step : step); this.schedule()
                } else this.zoom(e.key === '-' ? .75 : 1.35, .5)
            }
        }
        c.onpointerdown = e => {
            if (!this.opts || !this.W) return
            c.setPointerCapture(e.pointerId)
            const x = pos(e)
            P.set(e.pointerId, [x, e.clientY])
            this.drag = null; this.down = P.size === 1 ? x : null
            if (P.size === 1 && this.opts.handles) {
                let best = 19
                this.opts.handles.forEach((v, i) => {
                    if (!Number.isFinite(v)) return
                    const gap = Math.abs(this.X(v) - x)
                    if (gap < best || gap === best && x >= this.X(v)) { best = gap; this.drag = i }
                })
            }
        }
        c.onpointermove = e => {
            if (!this.opts || !this.W) return
            const x = pos(e), old = P.get(e.pointerId)
            if (!old) {
                if (e.pointerType === 'mouse' && !P.size) { this.trace = coord(x); this.schedule() }
                return
            }
            if (P.size === 2) {
                const d = distance(); P.set(e.pointerId, [x, e.clientY]); const [a, b] = P.values()
                this.zoom(distance() / d, ratio((a[0] + b[0]) / 2)); return
            }
            if (this.down != null && Math.abs(x - this.down) < 3) return
            this.down = null
            if (this.drag != null) {
                const v = coord(x)
                this.opts.move(this.drag, this.opts.integer ? Math.round(v) : +v.toPrecision(6))
            } else {
                const dx = (x - old[0]) * (this.view[1] - this.view[0]) / this.W
                this.view = this.bounds.constrain(this.view[0] - dx, this.view[1] - dx)
            }
            this.trace = null; P.set(e.pointerId, [x, e.clientY]); this.schedule()
        }
        c.onpointerup = c.onpointercancel = e => {
            if (this.down != null && e.type === 'pointerup') this.trace = coord(pos(e))
            this.down = this.drag = null; P.delete(e.pointerId); this.schedule()
        }
    }
    paint() {
        const o = this.opts, c = this.canvas, w = c.clientWidth, h = c.clientHeight
        if (!o || !w || !h) return
        const dpi = Math.min(devicePixelRatio || 1, 3)
        c.width = Math.round(w * dpi); c.height = Math.round(h * dpi)
        const g = c.getContext('2d'); g.scale(dpi, dpi)
        const [lo, hi] = this.view, span = hi - lo
        const L = this.L = 46, T = 20, R = w - 12, B = h - 30, W = this.W = R - L, H = B - T
        const X = this.X = x => L + W * (x - lo) / span, Y = y => B - H * (y - o.min) / (o.max - o.min)
        const f = (v, n = 4) => !Number.isFinite(v) ? (v === Infinity ? '∞' : '—') : String(+v.toPrecision(n))
        const teal = '#007c70', mint = '#56d5b1', bright = '#c05a16', ink = '#11394a'
        const range = o.handles || []
        const selected = x => o.point ? range[0] === x : (range[0] == null || x >= range[0]) && (range[1] == null || x <= range[1])
        function line(x1, y1, x2, y2, color, width = 1, dash = []) {
            g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash)
            g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([])
        }
        function dot(x, y, color, r = 4) {
            if (!Number.isFinite(y)) return
            g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
        }
        function label(v, x, y, align = 'center', color = '#466777') {
            g.textAlign = align; g.fillStyle = color; g.fillText(v, x, y)
        }
        function step(d) { const a = 10 ** Math.floor(Math.log10(d)); return ([1, 2, 2.5, 5, 10].find(n => a * n >= d) || 10) * a }
        g.font = '11px system-ui'
        const sx = Math.max(o.integer ? 1 : 0, step(span * 56 / W)), sy = step((o.max - o.min) / 4)
        for (let k = 0; k < 28; k++) {
            let v = (Math.ceil(lo / sx) + k) * sx
            if (v > hi + span * 1e-10) break
            line(X(v), T, X(v), B, '#e1e9ed')
            label(f(v), Math.min(w - 20, X(v)), B + 19)
        }
        if (o.type !== 'box') for (let k = 0; k < 12; k++) {
            let v = (Math.ceil(o.min / sy) + k) * sy
            if (v > o.max) break
            line(L, Y(v), R, Y(v), '#dce7e9')
            label(f(v, 3), L - 5, Y(v) + 4, 'right')
        }
        line(L, T, L, B, '#aec2c8'); line(L, B, R, B, '#aec2c8')
        g.save(); g.beginPath(); g.rect(L, T, W, H); g.clip()
        if (range.length && !o.point) {
            const left = range[0] == null ? L : X(range[0]), right = range[1] == null ? R : X(range[1])
            g.fillStyle = '#e2f7f084'; g.fillRect(left, T, right - left, H)
        }
        let near = null
        function closest(x, y, txt) {
            if (this.trace == null) return
            if (!near || Math.abs(x - this.trace) < Math.abs(near.x - this.trace)) near = { x, y, txt }
        }
        const point = closest.bind(this)
        function bar(x, y, dx, active) {
            const size = W * dx / span
            g.fillStyle = active ? teal : '#9cbfc8'
            g.fillRect(X(x) - size / 2, Y(y), Math.max(.8, size), B - Y(y))
        }
        if (o.type === 'comparison') {
            const [a, b] = o.domain, count = o.curves[0].values.length - 1
            const xAt = i => a + (b - a) * i / count
            o.curves.forEach(({values, color}, index) => {
                g.beginPath(); g.lineWidth = 2.5; g.strokeStyle = color
                g.setLineDash(index ? [7, 4] : [])
                let pen = false
                values.forEach((y, i) => {
                    if (!Number.isFinite(y)) { pen = false; return }
                    if (pen) g.lineTo(X(xAt(i)), Y(y))
                    else g.moveTo(X(xAt(i)), Y(y))
                    pen = true
                })
                g.stroke(); g.setLineDash([])
            })
            for (const [x, y] of o.points) dot(X(x), Y(y), ink, 4)
            if (this.trace != null && this.trace >= a && this.trace <= b) {
                const i = Math.round((this.trace - a) * count / (b - a))
                const x = xAt(i), rows = o.curves.map(c => c.label + ' = ' + f(c.values[i], 7))
                const y = o.curves.map(c => c.values[i]).find(Number.isFinite)
                if (y != null) point(x, y, ['x = ' + f(x, 6), ...rows].join(' · '))
            }
        } else if (o.type === 'line') {
            const N = Math.ceil(W * 1.6)
            g.beginPath()
            for (let i = 0; i <= N; i++) {
                const x = lo + i * span / N, v = o.fn(x), y = v === Infinity ? T : Math.max(T - 5, Y(v))
                if (!Number.isFinite(y)) continue
                g.lineTo(X(x), y)
            }
            g.lineWidth = 2.5; g.strokeStyle = teal; g.stroke()
            if (range.length && !o.cumulative) {
                const l = Math.max(lo, range[0] ?? lo), r = Math.min(hi, range[1] ?? hi)
                if (l < r) {
                    g.beginPath(); g.moveTo(X(l), B)
                    for (let i = 0; i <= N; i++) { let x = l + (r - l) * i / N; g.lineTo(X(x), Math.max(T, Y(o.fn(x)))) }
                    g.lineTo(X(r), B); g.fillStyle = '#18ab8560'; g.fill()
                }
            }
            if (this.trace != null) point(this.trace, o.fn(this.trace))
        } else if (o.type === 'mass' || o.type === 'step') {
            const start = Math.floor(lo) - 1, end = Math.ceil(hi)
            const stride = Math.max(1, Math.ceil((end - start) / 5000))
            for (let i = 0; i * stride <= end - start && i <= 5000; i++) {
                const k = start + i * stride
                const v = o.fn(k)
                if (o.type === 'mass') bar(k, v, .76 * stride, selected(k))
                else {
                    line(X(k), Y(v), X(k + stride), Y(v), teal, 2)
                    line(X(k), Y(v), X(k), Y(o.fn(k - stride)), teal, 1)
                    if (span < 45) dot(X(k), Y(v), teal, 2.7)
                }
            }
            if (this.trace != null) { let x = o.type === 'step' ? Math.floor(this.trace) : Math.round(this.trace); point(x, o.fn(x)) }
        } else if (o.type === 'hist' || o.type === 'weighted') {
            for (const [x, y] of o.points) {
                bar(x, y, o.dx * .93, true)
                point(x, y, o.type === 'hist' ? f(x - o.dx / 2) + ' … ' + f(x + o.dx / 2) + '   ·   ' + f(y, 7) : null)
            }
        } else if (o.type === 'ecdf') {
            let prev = 0, start = L
            for (const [x, y] of o.points) {
                line(start, Y(prev), X(x), Y(prev), teal, 2); line(X(x), Y(prev), X(x), Y(y), teal)
                start = X(x); prev = y; point(x, y)
            }
            line(start, Y(prev), R, Y(prev), teal, 2)
        } else if (o.type === 'scatter') {
            for (const [x, y] of o.points) { dot(X(x), Y(y), '#087866aa', 3.7); point(x, y) }
            if (o.fit) {
                g.strokeStyle = bright; g.lineWidth = 2.5; g.beginPath()
                let pen = false
                for (let i = 0; i <= W; i++) {
                    const x = lo + span * i / W, y = Y(o.fit(x))
                    if (!Number.isFinite(y) || Math.abs(y) > 1e6) { pen = false; continue }
                    if (!pen) g.moveTo(L + i, y); else g.lineTo(L + i, y)
                    pen = true
                }
                g.stroke()
                if (this.trace != null && Number.isFinite(o.fit(this.trace))) {
                    const x = this.trace, y = o.fit(x)
                    near = { x, y, txt: 'x = ' + f(x, 6) + '   ·   ŷ = ' + f(y, 7) + (near && Math.abs(X(near.x) - X(x)) < 8 ? '   ·   y = ' + f(near.y, 6) : '') }
                }
            } else if (o.slope != null) line(L, Y(lo * o.slope + o.intercept), R, Y(hi * o.slope + o.intercept), bright, 2)
        } else if (o.type === 'box') {
            const d = o.desc, y = T + H / 2
            const l = o.data.find(v => v >= d.q1 - 1.5 * d.iqr), r = [...o.data].reverse().find(v => v <= d.q3 + 1.5 * d.iqr)
            line(X(l), y, X(r), y, ink, 2)
            for (const v of [l, r]) line(X(v), y - 19, X(v), y + 19, ink, 2)
            g.fillStyle = mint; g.fillRect(X(d.q1), y - 33, X(d.q3) - X(d.q1), 66)
            line(X(d.median), y - 33, X(d.median), y + 33, bright, 3)
            for (const v of [l, d.q1, d.median, d.q3, r]) point(v, .5, 'x = ' + f(v, 8))
            for (const v of o.data) if (v < l || v > r) { dot(X(v), y, bright); point(v, .5, 'x = ' + f(v, 8)) }
        }
        for (const v of range) if (v != null) line(X(v), T, X(v), B, bright, 1.6, [4, 3])
        if (near && near.x >= lo && near.x <= hi) {
            line(X(near.x), T, X(near.x), B, ink, 1, [3, 4]); dot(X(near.x), Y(near.y), bright, 5)
            this.readout.textContent = near.txt || 'x = ' + f(near.x, 7) + '   ·   ' + o.yname + ' = ' + f(near.y, 8)
        } else {
            const visible = GraphBounds.notation(f(lo), f(hi))
            this.readout.textContent = this.bounds.unbounded
                ? [o.caption, this.t('rangeVisible'), visible].filter(Boolean).join(' · ')
                : o.caption || visible
        }
        g.restore()
        range.forEach((v, i) => {
            if (v != null && X(v) >= L && X(v) <= R) {
                dot(X(v), T, bright, 9); label(i ? 'b' : 'a', X(v), T + 4, 'center', 'white')
            }
        })
    }
}
