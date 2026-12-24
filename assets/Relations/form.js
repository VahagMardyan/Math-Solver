import { node } from '../UI/dom.js'

export class EquationForm {
  mount({controls, config, extra, saved}) {
    const domain = controls.options(config, 'domain', [['real', 'realDomain'], ['complex', 'complexDomain']])
    const method = controls.options(config, 'method', ['auto', 'exact', 'numeric'])
    controls.label(extra, 'ineqTip')
    const details = node('details', extra)
    controls.label(details, 'advanced', 'summary')
    controls.label(details, 'whichVars')
    const variables = controls.editor.math(details, saved?.variables)
    variables.id = 'variables'
    controls.label(details, 'guess')
    const seed = controls.editor.math(details, saved?.seed)
    seed.id = 'seed'
    if (saved) {
      domain.value = saved.domain
      method.value = saved.method
      details.open = !!(saved.variables || saved.seed || saved.method === 'numeric')
    }
    method.onchange = () => {
      controls.invalidate()
      if (method.value === 'numeric') details.open = true
    }
    return () => ({
      domain: domain.value, method: method.value,
      variables: variables.value, seed: seed.value
    })
  }
}
