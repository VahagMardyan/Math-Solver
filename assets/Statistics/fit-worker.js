import { readTable, fitTable } from './multiple.js'
import { correlations } from './correlation.js'

self.onmessage = ({ data }) => {
  try {
    const table = readTable(data.text, data.header)
    const all = [...table.columns, table.y]
    const report = method => self.postMessage({
      method, pairs: correlations(all, method), names: table.names, count: table.y.length
    })
    report('pearson')
    try {
      self.postMessage(fitTable(table, data.kind, data.lambda))
    } catch (error) {
      self.postMessage({ error: error.message })
    }
    report('spearman')
    report('kendall')
    self.postMessage({ done: true })
  } catch (error) {
    self.postMessage({ error: error.message, done: true })
  }
}
