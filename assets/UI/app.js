import { Translator } from '../Languages/translator.js'
import { SolverClient } from '../Engine/client.js'
import { ProbabilityEngine } from '../Statistics/probability.js'
import { Regression } from '../Statistics/regression.js'
import { defaultModes } from './modes.js'
import { Calculator } from './calculator.js'

async function start() {
  MathfieldElement.fontsDirectory = new URL('../Vendor/MathLive/fonts', import.meta.url).href
  MathfieldElement.soundsDirectory = null
  const app = new Calculator({
    modes: defaultModes(),
    locale: await Translator.load(localStorage.getItem('language'),
      Array.from(document.querySelectorAll('#language option'), option => option.value)),
    client: new SolverClient(() => new Worker(new URL('../Engine/worker.js', import.meta.url))),
    desktop: ['127.0.0.1', 'localhost'].includes(location.hostname),
    storage: localStorage,
    probability: new ProbabilityEngine(window.jStat),
    regression: new Regression()
  })
  app.mount()
}

start().catch(error => {
  console.error(error)
  $('go').textContent = '↻'
  $('go').disabled = false
  $('go').onclick = () => location.reload()
})
