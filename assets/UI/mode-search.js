import { node } from './dom.js'

const normalize = text => text.normalize('NFKC').trim().toLowerCase()

export class ModeSearch {
  constructor(select, input, list, locale) {
    Object.assign(this, {select, input, list, locale})
  }

  mount(modes, change) {
    for (const key of modes.keys()) {
      const option = node('option', this.select)
      option.value = option.dataset.i = key
      option.dataset.search = [key, ...(modes.get(key).search || [])]
        .map(term => normalize(this.locale.searchTerms(term))).join(' ')
    }
    this.select.onchange = change
    this.input.oninput = this.input.onfocus = () => this.render()
    this.input.onblur = () => this.close()
    this.input.onkeydown = event => this.keydown(event)
    // Keep focus on the search box until a pointer selection is committed.
    this.list.onmousedown = event => event.preventDefault()
  }

  render() {
    const {input, list, select, locale} = this
    input.placeholder = locale.t('searchOperation')
    const query = normalize(input.value)
    const matches = []
    for (const option of select.options) {
      option.hidden = !!query && !option.dataset.search.includes(query)
      if (!option.hidden) matches.push(option)
    }
    // Keep the current operation and its work intact until the user picks a result.
    select.disabled = !matches.length
    this.close()
    if (document.activeElement !== input) return
    if (!matches.length) node('div', list, locale.t('noOperations')).setAttribute('role', 'status')
    for (const option of matches) {
      const item = node('div', list, option.textContent)
      item.setAttribute('role', 'option')
      item.setAttribute('aria-selected', 'false')
      item.id = 'modeOption-' + option.value
      item.onclick = () => this.choose(option.value)
    }
    list.hidden = false
    list.scrollTop = 0
    input.setAttribute('aria-expanded', 'true')
  }

  choose(key) {
    this.input.blur()
    if (this.select.value !== key) {
      this.select.value = key
      this.select.dispatchEvent(new Event('change'))
    }
  }

  reset() {
    this.input.value = ''
    this.input.blur()
    this.render()
  }

  close() {
    this.active = -1
    this.list.hidden = true
    this.list.replaceChildren()
    this.input.setAttribute('aria-expanded', 'false')
    this.input.removeAttribute('aria-activedescendant')
  }

  keydown(event) {
    if (event.isComposing) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      this.input.value = ''
      this.render()
      this.input.blur()
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) return
    event.preventDefault()
    const items = this.list.querySelectorAll('[role=option]')
    if (!items.length) return
    if (event.key === 'Enter') return items[Math.max(0, this.active)].click()
    items[this.active]?.setAttribute('aria-selected', 'false')
    const next = event.key === 'ArrowDown' ? this.active + 1 : this.active - 1
    this.active = next < 0 ? items.length - 1 : next % items.length
    const item = items[this.active]
    item.setAttribute('aria-selected', 'true')
    this.input.setAttribute('aria-activedescendant', item.id)
    item.scrollIntoView({block: 'nearest'})
  }
}
