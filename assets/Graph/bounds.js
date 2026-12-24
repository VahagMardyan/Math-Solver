// A null endpoint is unbounded. The canvas always uses finite coordinates.
export class GraphBounds {
  constructor(bounds) {
    this.bounds = bounds
    this.unbounded = !!bounds?.includes(null)
  }

  static infinite(text, left) {
    const value = text.trim().replace('−', '-').replace(/\s+/g, '')
    return (left ? /^-(?:∞|\\infty|oo|inf(?:inity)?)$/i : /^\+?(?:∞|\\infty|oo|inf(?:inity)?)$/i).test(value)
  }

  static notation(lo, hi) {
    const left = lo == null || this.infinite(String(lo), true) ? '(−∞' : '[' + lo
    const right = hi == null || this.infinite(String(hi), false) ? '+∞)' : hi + ']'
    return 'x ∈ ' + left + ', ' + right
  }

  static brackets(start, lo, hi, end) {
    const refresh = () => {
      start.textContent = this.infinite(lo.value, true) ? 'x ∈ (' : 'x ∈ ['
      end.textContent = this.infinite(hi.value, false) ? ')' : ']'
    }
    lo.addEventListener('input', refresh)
    hi.addEventListener('input', refresh)
    refresh()
    return refresh
  }

  caption(element, t) {
    element.hidden = !this.unbounded
    element.textContent = this.unbounded ? t('rangeSelected') + ' · ' + GraphBounds.notation(...this.bounds) : ''
  }

  initial(automatic) {
    if (!this.bounds) return automatic
    const [lo, hi] = this.bounds
    if (!this.unbounded) return [lo, hi]
    if (lo === null && hi === null) return automatic
    const width = Math.max(automatic[1] - automatic[0], Math.abs(lo ?? hi) * 1e-6)
    return lo === null ? [hi - width, hi] : [lo, lo + width]
  }

  // For a half-line, keep its finite endpoint at the edge when panning or
  // zooming out past it. A finite pair retains the usual free zoom behavior.
  constrain(left, right) {
    if (this.unbounded) {
      const [lo, hi] = this.bounds
      if (lo !== null && left < lo) return [lo, lo + (right - left)]
      if (hi !== null && right > hi) return [hi - (right - left), hi]
    }
    return [left, right]
  }
}
