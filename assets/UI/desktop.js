import { $, node } from './dom.js'
const examples = [
  ['sec(x)', 'guide.secant'],
  ['cosec(x)', 'guide.cosecant'],
  ['arcsec(2)', 'guide.inverseSecant'],
  ['arccsc(2)', 'guide.inverseCosecant'],
  ['arcsinh(x)', 'guide.inverseSinh'],
  ['arccosh(x)', 'guide.inverseCosh'],
  ['arctanh(x)', 'guide.inverseTanh'],
  ['sin²(x)', 'guide.sineSquared'],
  ['gamma(5)', 'guide.gammaFunction'],
  ['beta(2,3)', 'guide.betaFunction'],
  ['zeta(2)', 'guide.zetaFunction'],
  ["6!","guide.factorial"],
  ["!6","guide.subfactorial"],
  ["9!!","guide.doubleFactorial"],
  ["multifact(10,3)","guide.multifactorial"],
  ["perm(8,3)","guide.arrangements"],
  ["comb(8,3)","guide.combinations"],
  ["mean(2,4,6)","guide.arithmeticMean"],
  ["median(2,4,6)","guide.median"],
  ["variance(2,4,6)","guide.populationVariance"],
  ["stdev(2,4,6)","guide.populationSD"],
  ["samplevar(2,4,6)","guide.sampleVariance"],
  ["samplesd(2,4,6)","guide.sampleSD"],
  ["x^2+5<=9;x<=1","guide.systemOfInequalities","system"],
  ["-2<x<=1","guide.chainedInequality","solve"],
  ["sin(pi/2)","guide.sineInRadians"],
  ["cos(60)","guide.cosineInDegrees"],
  ["tan(x)","guide.tangent"],
  ["cot(x)","guide.cotangent"],
  ["asin(1/2)","guide.arcsine"],
  ["acos(0)","guide.arccosine"],
  ["atan(1)","guide.arctangent"],
  ["sqrt(x^2+1)","guide.squareRoot"],
  ["(x+1)^(1/3)","guide.fractionalPower"],
  ["(a+b)/(c-d)","guide.fraction"],
  ["ln(x)","guide.naturalLogarithm"],
  ["log(8,2)","guide.logarithmOf8ToBase2"],
  ["exp(x)","guide.exponential"],
  ["abs(-3)","guide.absoluteValueOrModulus"],
  ["sinh(x)","guide.hyperbolicSine"],
  ["cosh(x)","guide.hyperbolicCosine"],
  ["tanh(x)","guide.hyperbolicTangent"],
  ["re(3+4i)","guide.realPart"],
  ["im(3+4i)","guide.imaginaryPart"],
  ["conj(3+4i)","guide.complexConjugate"],
  ["arg(1+i)","guide.argumentInRADOrDEG"],
  ["letterE","guide.variableENotEulerSConstant"],
  ["letterI","guide.variableI"],
  ["letterPi","guide.variable"],
  ["pi","guide.constant"],
  ["e","guide.eulerSNumber"],
  ["i","guide.imaginaryUnit"],
  ["inf","guide.infinityForLimits"],
  ["alpha+beta","guide.greekLetters"],
  ["x^2-5x+6=0","guide.equation","solve"],
  ["x^2<=9","guide.inequality","solve"],
  ["x+y+z=6;x*y=2;z=3","guide.systemSeparateEquationsWith","system"],
  ["cos(x)=x","guide.numericalFallback","solve"],
  ["(3+4i)/(1-i)","guide.complexArithmetic","complex"],
  ["x^3-1","guide.factor","factor"],
  ["(x+y)^3","guide.expand","expand"],
  ["sin(x)^2+cos(x)^2","guide.trigSimplification","trig"],
  ["x^6+sin(x)","guide.derivativeChooseOrderAbove","diff"],
  ["x+y","guide.integralChooseBoundsBelow","integral"],
  ["sin(x)/x","guide.limitX0","limit"],
  ["y''+y=0","guide.differentialEquation","ode"],
  ["x*sin(x)","guide.interactiveGraph","graph"]
]
export class FunctionGuide {
  constructor(locale, entries, choose, editor) {
    this.locale = locale
    this.entries = entries
    this.choose = choose
    this.editor = editor
  }
  show(open) {
    $('helper').hidden = !open
    document.body.classList.toggle('hasGuide', open)
  }
  render() {
    $('searchHelp').placeholder = this.locale.t('lookup')
    const q = $('searchHelp').value.trim().toLowerCase()
    const box = $('guide')
    box.replaceChildren()
    for (const [code, key, mode, op] of [...examples, ...this.entries()]) {
      const terms = [code, this.locale.searchTerms(key), mode, op]
      if (!terms.join(' ').toLowerCase().includes(q)) continue
      const button = node('button', box)
      node('code', button, code)
      node('small', button, (mode ? '↗ ' : '') + this.locale.t(key))
      button.onclick = () => {
        this.choose(code, mode, op)
        if (innerWidth < 960) this.show(false)
      }
    }
    if (!box.children.length) node('small', box, this.locale.t('emptyGuide'))
  }
  mount() {
      document.body.classList.add('desktop')
      $('deskTools').hidden = false
      $('helpToggle').onclick = () => this.show($('helper').hidden)
      $('closeHelp').onclick = () => this.show(false)
      $('padToggle').onclick = () => document.body.classList.toggle('showPad')
      $('searchHelp').oninput = () => this.render()
      document.addEventListener('keydown', e => {
          if (e.key === 'F1') { e.preventDefault(); this.show(true); $('searchHelp').focus() }
          if (e.key === 'Escape' && !$('helper').hidden) { this.show(false); this.editor.field.focus() }
      })
      this.show(innerWidth >= 960)
      this.editor.field.focus(); this.editor.field.select()
  }
}
