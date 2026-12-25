import { node } from '../UI/dom.js'
import { CurrencyPicker, orderedCodes } from './currency-picker.js'
import { pairPicker } from './quantities.js'

const cacheKey = 'math.cba.latest'
function parseRates(text) {
  const xml = new DOMParser().parseFromString(text, 'application/xml')
  const field = (row, name) => row.getElementsByTagNameNS('*', name)[0]?.textContent.trim() || ''
  const date = field(xml, 'CurrentDate').slice(0, 10)
  const rates = {AMD: '1'}
  for (const row of xml.getElementsByTagNameNS('*', 'ExchangeRate')) {
    const code = field(row, 'ISO')
    const rate = field(row, 'Rate').replace(',', '.')
    const amount = field(row, 'Amount')
    if (/^[A-Z]{3}$/.test(code) && code !== 'AMD' && /^\d+(\.\d+)?$/.test(rate)
        && Number(rate) > 0 && /^\d+$/.test(amount) && Number(amount) > 0) {
      rates[code] = [rate, amount]
    }
  }
  if (xml.querySelector('parsererror') || !rates.USD || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Invalid CBA response')
  }
  return {date, rates}
}

const minute = 60_000
const hour = 60 * minute
let pending, cached, lastAttempt = 0, lastSuccess = 0

function restore() {
  try {
    const attempt = Number(localStorage.getItem(cacheKey + '.attempt'))
    if (attempt > lastAttempt) lastAttempt = attempt
    const success = Number(localStorage.getItem(cacheKey + '.success'))
    if (!cached || success > lastSuccess) {
      const xml = localStorage.getItem(cacheKey)
      if (xml) {
        cached = parseRates(xml)
        lastSuccess = success
      }
    }
  } catch { /* Keep the in-memory copy if storage is unavailable. */ }
}

function remaining(interval) {
  const elapsed = Date.now() - lastAttempt
  return lastAttempt && elapsed >= 0 ? Math.max(0, interval - elapsed) : 0
}

async function download() {
  lastAttempt = Date.now()
  try { localStorage.setItem(cacheKey + '.attempt', lastAttempt) } catch {}
  try {
    const response = await fetch('/cba/latest', {cache: 'no-store', signal: AbortSignal.timeout(16000)})
    if (!response.ok) return
    const xml = await response.text()
    cached = parseRates(xml)
    lastSuccess = lastAttempt
    localStorage.setItem(cacheKey, xml)
    localStorage.setItem(cacheKey + '.success', lastSuccess)
  } catch { /* A failed update leaves the previous rates available. */ }
}

export class CurrencyForm {
  mount({keyboard, config, controls, extra, saved}) {
    const pair = pairPicker(config, keyboard, controls, 'fx.codes', null, new CurrencyPicker(controls.t))
    const row = node('div', extra)
    row.className = 'row rateStatus'
    const status = node('small', row)
    status.setAttribute('role', 'status')
    const date = node('small', row)
    const refresh = controls.label(row, 'fx.refresh', 'button')
    let table
    function message(key) {
      status.dataset.i = key
      status.textContent = controls.t(key)
    }
    const countdown = node('small', row)
    let timer
    function updateButton() {
      clearTimeout(timer)
      if (!refresh.isConnected) return
      const wait = remaining(minute)
      refresh.disabled = wait > 0
      countdown.textContent = wait ? Math.ceil(wait / 1000) + ' s' : ''
      if (wait) timer = setTimeout(updateButton, Math.min(wait, 1000))
    }
    async function load(manual = false) {
      restore()
      // Count failed attempts too. Reopening the form shares any running request.
      if (!pending && !remaining(manual ? minute : hour)) {
        pending = download().finally(() => { pending = null })
      }
      if (pending) {
        refresh.disabled = true
        message('fx.loading')
        await pending
      }
      if (!refresh.isConnected) return
      updateButton()
      message(!cached ? 'fx.error' : lastSuccess === lastAttempt ? 'fx.cba' : 'fx.cached')
      controls.invalidate()
      if (!cached) return
      const {source, target} = pair.read()
      table = cached
      date.textContent = table.date
      pair.set(orderedCodes(Object.keys(table.rates)), source, target)
    }
    refresh.onclick = () => load(true)
    const initial = new Set(['USD', 'AMD'])
    if (saved?.source && saved.target) {
      initial.add(saved.source)
      initial.add(saved.target)
    }
    pair.set(orderedCodes([...initial]), saved?.source || 'USD', saved?.target || 'AMD')
    load()
    return () => {
      if (!table) return {rateError: status.dataset.i}
      const {source, target} = pair.read()
      return {source, target, rateDate: table.date, scales: [table.rates[source], table.rates[target]]}
    }
  }
}
