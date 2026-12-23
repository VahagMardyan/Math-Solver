const assetRoot = new URL('../', self.location.href)
const runtimeRoot = new URL('Vendor/Pyodide/', assetRoot)
importScripts(new URL('pyodide.js', runtimeRoot).href)

class PythonRuntime {
  constructor(root) {
    this.root = root
  }

  async fetchAsset(path) {
    const response = await fetch(new URL(path, this.root), { cache: 'no-store' })
    if (!response.ok) throw new Error('Cannot load ' + path)
    return response
  }

  async installModules(py) {
    const packages = await (await this.fetchAsset('Engine/sources.json')).json()
    py.FS.mkdir('assets')
    py.FS.writeFile('assets/__init__.py', '')
    const downloads = []
    for (const [folder, modules] of Object.entries(packages)) {
      py.FS.mkdir('assets/' + folder)
      for (const name of modules) {
        const path = folder + '/' + name + '.py'
        downloads.push(this.fetchAsset(path).then(async response => {
          py.FS.writeFile('assets/' + path, await response.text())
        }))
      }
    }
    await Promise.all(downloads)
  }

  async start() {
    const py = await loadPyodide({ indexURL: runtimeRoot.href })
    await Promise.all([py.loadPackage(['mpmath', 'sympy']), this.installModules(py)])
    py.runPython('from assets.Engine.application import application, solve_input, sample')
    this.functions = JSON.parse(py.runPython('application.function_names()'))
    this.solve = py.globals.get('solve_input')
    this.sample = py.globals.get('sample')
  }

  handle(request) {
    if (request.view) {
      const { text, lo, hi, count, unit, view } = request
      return { view, points: JSON.parse(this.sample(text, lo, hi, count, unit)) }
    }
    return JSON.parse(this.solve(JSON.stringify(request)))
  }
}

const runtime = new PythonRuntime(assetRoot)
runtime.start().then(() => {
  self.onmessage = ({ data }) => {
    try {
      self.postMessage(runtime.handle(data))
    } catch (error) {
      console.error(String(error))
      self.postMessage({ error: 'invalid' })
    }
  }
  self.postMessage({ ready: true, functions: runtime.functions })
}).catch(error => {
  console.error(error)
  self.postMessage({ error: 'failed' })
})
