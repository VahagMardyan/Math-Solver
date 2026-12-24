export class PolynomialForm {
  constructor(division = false) { this.division = division }

  mount({controls, config, extra, example, saved}) {
    controls.label(config, 'variable')
    const variable = controls.variable(config, saved?.variable)
    const divisor = this.division && controls.field(extra, 'divisor', saved?.divisor ?? (example ? 'x-1' : ''))
    return () => ({variable: variable.value, ...(divisor && {divisor: divisor.value})})
  }
}
