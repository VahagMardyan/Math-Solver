import { node } from '../UI/dom.js'

const first = ['AMD', 'USD', 'EUR', 'GEL', 'RUB']
export function orderedCodes(codes) {
  return [...first.filter(code => codes.includes(code)), ...codes.filter(code => !first.includes(code)).sort()]
}

const regions = new Set('AM US GB AU EU IR PL CA IN NO JP SE CH CZ CN SG BR AE KG KZ RU UA UZ BY TJ GE HK NZ'.split(' '))
const names = {
  AED: "Արաբական Միացյալ Էմիրությունների դիրհամ · United Arab Emirates Dirham",
  AMD: "հայկական դրամ · Armenian Dram",
  AUD: "ավստրալիական դոլար · Australian Dollar",
  BRL: "բրազիլական ռեալ · Brazilian Real",
  BYN: "բելառուսական ռուբլի · Belarusian Ruble",
  CAD: "կանադական դոլար · Canadian Dollar",
  CHF: "շվեյցարական ֆրանկ · Swiss Franc",
  CNY: "չինական յուան · Chinese Yuan",
  CZK: "չեխական կրոն · Czech Koruna",
  EUR: "եվրո · Euro",
  GBP: "բրիտանական ֆունտ ստերլինգ · British Pound",
  GEL: "վրացական լարի · Georgian Lari",
  HKD: "Հոնկոնգի դոլար · Hong Kong Dollar",
  INR: "հնդկական ռուփի · Indian Rupee",
  IRR: "իրանական ռիալ · Iranian Rial",
  JPY: "ճապոնական իեն · Japanese Yen",
  KGS: "ղրղզական սոմ · Kyrgystani Som",
  KZT: "ղազախական տենգե · Kazakhstani Tenge",
  NOK: "նորվեգական կրոն · Norwegian Krone",
  NZD: "նորզելանդական դոլար · New Zealand Dollar",
  PLN: "լեհական զլոտի · Polish Zloty",
  RUB: "ռուսական ռուբլի · Russian Ruble",
  SEK: "շվեդական կրոն · Swedish Krona",
  SGD: "Սինգապուրի դոլար · Singapore Dollar",
  TJS: "տաջիկական սոմոնի · Tajikistani Somoni",
  UAH: "ուկրաինական գրիվնա · Ukrainian Hryvnia",
  USD: "ԱՄՆ դոլար · US Dollar",
  UZS: "ուզբեկական սոմ · Uzbekistani Som",
  XAG: "արծաթ · Silver",
  XAU: "ոսկի · Gold",
  XDR: "փոխառության հատուկ իրավունքներ · Special Drawing Rights"
}
const aliases = {XDR: 'sdr', USD: 'ամերիկյան', RUB: 'ռուբլի ռուսաստան', GEL: 'վրաստան', AMD: 'հայաստան'}

export class CurrencyPicker {
  constructor(t) { this.t = t }

  decorate(button, code) {
    const region = code.slice(0, 2)
    if (regions.has(region)) {
      const flag = document.createElement('img')
      flag.alt = ''
      flag.src = 'Vendor/Flags/' + region.toLowerCase() + '.svg'
      button.prepend(flag)
    } else {
      const mark = document.createElement('span')
      mark.textContent = ({XAU: '🟡', XAG: '⚪', XDR: '🌐'})[code] || '¤'
      mark.setAttribute('aria-hidden', 'true')
      button.prepend(mark)
    }
    button.classList.add('fxCode')
  }

  list(box, values, selected, choose) {
    const search = node('input', box)
    search.type = 'search'
    search.className = 'fxSearch'
    search.placeholder = this.t('fx.search')
    search.setAttribute('aria-label', search.placeholder)
    const buttons = values.map(code => {
      const button = node('button', box, code)
      button.value = code
      button.className = 'op fxOption'
      button.setAttribute('aria-pressed', String(code === selected))
      this.decorate(button, code)
      button.onclick = () => choose(code)
      button.title = names[code] || code
      if (box.classList.contains('fxMenu') && names[code]) {
        const [hy, en] = names[code].split(' · ')
        node('small', button, document.documentElement.lang === 'hy' ? hy : en)
      }
      return button
    })
    const empty = node('small', box, this.t('fx.empty'))
    empty.className = 'alphabetTip'
    empty.hidden = true
    search.oninput = () => {
      const query = search.value.trim().toLowerCase()
      for (const b of buttons) {
        b.hidden = ![b.value, b.title, aliases[b.value] || ''].join(' ').toLowerCase().includes(query)
      }
      empty.hidden = buttons.some(b => !b.hidden)
    }
    search.onkeydown = e => {
      const match = buttons.find(b => !b.hidden)
      if (e.key === 'Enter') { e.preventDefault(); match?.click() }
      if (e.key === 'ArrowDown') { e.preventDefault(); match?.focus() }
    }
    return search
  }

  mount(config, sides, values, changed) {
    const popup = node('div', config)
    popup.className = 'fxMenu'
    popup.id = 'currencyMenu'
    popup.hidden = true
    let open, listeners
    const close = () => {
      listeners?.abort()
      popup.hidden = true
      open?.setAttribute('aria-expanded', 'false')
      open = null
      popup.replaceChildren()
    }
    const outside = event => {
      if (!popup.contains(event.target) && !open?.contains(event.target)) close()
    }
    const escape = event => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      const trigger = open
      close()
      trigger?.focus()
    }
    this.update = () => {
      close()
      for (const side of sides) {
        side.textContent = side.value
        this.decorate(side, side.value)
        side.setAttribute('aria-label', this.t(side.dataset.aria) + ' ' + side.value)
      }
    }
    for (const side of sides) {
      side.setAttribute('aria-controls', popup.id)
      side.setAttribute('aria-expanded', 'false')
      side.onclick = () => {
        if (open === side) return close()
        close()
        open = side
        side.setAttribute('aria-expanded', 'true')
        popup.hidden = false
        listeners = new AbortController()
        const options = {capture: true, signal: listeners.signal}
        // Touch and clicks on non-focusable areas do not always move focus.
        for (const type of ['pointerdown', 'click', 'focusin']) {
          document.addEventListener(type, outside, options)
        }
        document.addEventListener('keydown', escape, options)
        const search = this.list(popup, values(), side.value, code => {
          side.value = code
          changed()
          side.focus()
        })
        popup.scrollTop = 0
        search.focus()
      }
    }
    popup.onkeydown = e => {
      if (e.target.matches('button') && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault()
        const items = [...popup.querySelectorAll('input,button:not([hidden])')]
        items[items.indexOf(e.target) + (e.key === 'ArrowUp' ? -1 : 1)]?.focus()
      }
    }
  }
}
