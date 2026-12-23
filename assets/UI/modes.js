import { ComplexForm } from '../Algebra/complex-form.js'
import { EquationForm } from '../Relations/form.js'
import { LimitForm, DerivativeForm, IntegralForm } from '../Calculus/forms.js'

export class ModeRegistry {
  constructor(entries = {}) {
    this.forms = new Map(Object.entries(entries))
  }

  get(key) {
    if (!this.forms.has(key)) throw new Error('Unknown mode: ' + key)
    return this.forms.get(key)
  }

  register(key, form) {
    if (this.forms.has(key)) throw new Error('Duplicate mode: ' + key)
    this.forms.set(key, form)
  }

  keys() { return this.forms.keys() }
}

export function defaultModes() {
  const matrix = {matrix: true}
  const lab = {lab: true}
  const equations = new EquationForm()
  return new ModeRegistry({
    calc: {sample: '\\frac{\\sqrt{18}}{3}+2^2', desktopSample: 'sqrt(18)/3+2^2'},
    solve: {sample: 'x^2-5x+6=0', form: equations},
    system: {sample: 'x+y+z=6;xy=2;z=3', form: equations, className: 'sysField'},
    complex: {sample: '(3+4i)(1-2i)', form: new ComplexForm()},
    factor: {sample: 'x^2-9'},
    expand: {sample: '(x+2)^3'},
    trig: {sample: '\\sin(x)^2+\\cos(x)^2'},
    diff: {sample: 'x^6+\\sin(x)', form: new DerivativeForm()},
    integral: {sample: 'x+y', form: new IntegralForm()},
    limit: {sample: '\\frac{\\sin(x)}{x}', desktopSample: 'sin(x)/x', form: new LimitForm()},
    counting: lab, statistics: lab, distributions: lab, regression: lab,
    matrix, det: matrix, inv: matrix, rref: matrix,
    ode: {sample: "y''+y=0"},
    graph: {sample: '2\\sin(x)'}
  })
}
