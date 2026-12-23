/** Own the worker lifetime. An obsolete worker cannot deliver a stale result. */
export class SolverClient {
  constructor(createWorker) {
    this.createWorker = createWorker
    this.state = 'loading'
  }

  start() {
    this.worker?.terminate()
    this.setState('loading')
    const worker = this.worker = this.createWorker()
    worker.onerror = () => {
      if (this.worker === worker) this.setState('failed')
    }
    worker.onmessage = ({data}) => {
      if (this.worker !== worker) return
      if (data.view) return this.onPlot(data)
      if (data.error === 'failed') return this.setState('failed')
      if (data.ready && data.functions) this.onFunctions?.(data.functions)
      this.setState('ready')
      if (!data.ready) this.onResult(data)
    }
  }

  setState(state) {
    this.state = state
    this.onState?.(state)
  }

  solve(request) {
    if (this.state !== 'ready') return
    this.setState('busy')
    this.worker.postMessage(request)
  }

  sample(request) {
    if (this.state === 'ready') this.worker.postMessage(request)
  }
}
