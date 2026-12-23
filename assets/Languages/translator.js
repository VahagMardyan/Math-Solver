export class Translator {
  constructor(messages, language, fallback = 'en') {
    this.messages = messages
    this.fallback = fallback
    this.select(language)
    this.t = this.t.bind(this)
  }

  static async load(language, codes) {
    const entries = await Promise.all(codes.map(async code => {
      const response = await fetch(new URL(code + '.json', import.meta.url))
      if (!response.ok) throw new Error('Cannot load language ' + code)
      return [code, await response.json()]
    }))
    return new Translator(Object.fromEntries(entries), language)
  }

  select(code) {
    this.language = Object.hasOwn(this.messages, code) ? code : this.fallback
  }

  has(key) {
    return Object.hasOwn(this.messages[this.fallback], key)
  }

  t(key) {
    const active = this.messages[this.language]
    if (Object.hasOwn(active, key)) return active[key]
    return this.has(key) ? this.messages[this.fallback][key] : key
  }

  searchTerms(key) {
    return Object.values(this.messages).map(table => table[key]).join(' ')
  }

  translate(root) {
    root.documentElement.lang = this.language
    for (const item of root.querySelectorAll('[data-aria]')) {
      item.setAttribute('aria-label', this.t(item.dataset.aria))
    }
    for (const item of root.querySelectorAll('[data-i]')) {
      item.textContent = this.t(item.dataset.i)
    }
  }
}
