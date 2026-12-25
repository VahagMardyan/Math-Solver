import { CurrencyForm } from '../Conversion/currency.js'
import { ConstantForm, UnitForm } from '../Conversion/quantities.js'
import { ComplexForm } from '../Algebra/complex-form.js'
import { EquationForm } from '../Relations/form.js'
import { LimitForm, DerivativeForm, IntegralForm, ImplicitForm, InitialConditionsForm } from '../Calculus/forms.js'
import { PolynomialForm } from '../Algebra/polynomial-form.js'
import { SequenceForm, ExpansionForm, ConvergenceForm } from '../Series/forms.js'
import { InterpolationForm } from '../Interpolation/forms.js'
import { BooleanForm, BooleanResult } from '../Logic/view.js'
import { ConversionForm, ConversionResult } from '../Conversion/view.js'
import { GraphForm } from '../Graph/form.js'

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
    calc: {sample: '\\frac{\\sqrt{18}}{3}+2^2', textSample: 'sqrt(18)/3+2^2'},
    unitConversion: {sample: '1', form: new UnitForm()},
    currency: {sample: '100', form: new CurrencyForm()},
    constants: {sample: '2\\pi', textSample: '2*pi', form: new ConstantForm()},
    boolean: {sample: '!((a and b) or (c and d))', plain: true, form: new BooleanForm(), view: new BooleanResult()},
    baseConverter: {sample: '23', plain: true, form: new ConversionForm(), view: new ConversionResult(),
      exampleOption: 'conversionFormat'},
    solve: {sample: 'x^2-5x+6=0', form: equations},
    system: {sample: 'x+y+z=6;xy=2;z=3', form: equations, className: 'sysField'},
    complex: {sample: '(3+4i)(1-2i)', form: new ComplexForm()},
    factor: {sample: 'x^2-9'},
    expand: {sample: '(x+2)^3'},
    primeFactors: {sample: '360'},
    completeSquare: {sample: 'x^2+6x+5', form: new PolynomialForm()},
    partialFractions: {sample: '1/(x^2-1)', form: new PolynomialForm()},
    polyDivide: {sample: 'x^3+2x+1', form: new PolynomialForm(true)},
    trig: {sample: '\\sin(x)^2+\\cos(x)^2'},
    diff: {sample: 'x^6+\\sin(x)', form: new DerivativeForm()},
    implicit: {sample: 'x^2+y^2=1', form: new ImplicitForm()},
    integral: {sample: 'x+y', form: new IntegralForm()},
    limit: {sample: '\\frac{\\sin(x)}{x}', textSample: 'sin(x)/x', form: new LimitForm()},
    taylor: {sample: '\\exp(x)', form: new ExpansionForm('taylor')},
    maclaurin: {sample: '\\sin(x)', form: new ExpansionForm('maclaurin')},
    laurent: {sample: '\\exp(x)/x', form: new ExpansionForm('laurent')},
    fourier: {sample: 'x', form: new ExpansionForm('fourier')},
    powerSeries: {sample: '1/n', form: new SequenceForm('powerSeries')},
    convergence: {sample: '1/n^2', form: new ConvergenceForm(), exampleOption: 'criterion'},
    summation: {sample: '1/n^2', form: new SequenceForm('summation')},
    product: {sample: 'n', form: new SequenceForm('product')},
    interpolation: {noExpression: true, form: new InterpolationForm(), exampleOption: 'interpMethod'},
    counting: lab, statistics: lab, distributions: lab, regression: lab,
    matrix, det: matrix, inv: matrix, rref: matrix,
    ode: {sample: "y''+y=0"},
    cauchy: {sample: "y''+y=0", form: new InitialConditionsForm()},
    odeSystem: {sample: "y'=z;z'=-y", form: new InitialConditionsForm(true), className: 'sysField'},
    graph: {sample: '\\sin(x);\\cos(x);x/2', form: new GraphForm(), search: ['study.title']}
  })
}
