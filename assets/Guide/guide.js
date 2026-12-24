import { $, node } from '../UI/dom.js'
import { FormulaView } from '../UI/formula-view.js'
import { examples } from './examples.js'

export class FunctionGuide {
  constructor(locale, reference, desktop, entries, choose, editor) {
    Object.assign(this, {locale, reference, desktop, entries, choose, editor})
    this.observer = new IntersectionObserver(items => {
      for (const {target, isIntersecting} of items) {
        if (isIntersecting && target.isConnected) {
          this.observer.unobserve(target)
          const lines = this.pending.get(target)
          if (lines) for (const tex of lines) FormulaView.line(target, tex)
        }
      }
    }, {root: $('helper'), rootMargin: '200px'})
  }

  show(open) {
    $('helper').hidden = !open
    $('helpToggle').setAttribute('aria-expanded', String(open))
    document.body.classList.toggle('hasGuide', open)
    if (open && !this.rendered) this.render()
  }

  render() {
    const {locale} = this
    const search = $('searchHelp')
    if (!this.desktop) {
      $('helpToggle').textContent = $('helper').querySelector('strong').textContent = locale.t('helperMobile')
      $('guideHint').textContent = locale.t('mobileHelp')
    }
    search.placeholder = locale.t('lookup')
    this.rendered = !$('helper').hidden
    if (!this.rendered) return
    const query = search.value.trim().toLowerCase()
    for (const note of document.querySelectorAll('#helper > small:not(#guideHint)')) note.hidden = !!query
    const box = $('guide')
    this.observer.disconnect()
    this.pending = new WeakMap()
    box.replaceChildren()
    const entries = [...this.reference.entries(query), ...examples, ...this.entries()]
    for (const [code, key, mode, op, lines, names = []] of entries) {
      const terms = [code, locale.searchTerms(key), mode, op, ...names]
      if (mode) terms.push(locale.searchTerms(mode))
      if (!terms.join(' ').toLowerCase().includes(query)) continue
      const item = node('div', box)
      const button = node('button', item)
      node('code', button, code)
      node('small', button, (mode ? '↗ ' : '') + locale.t(key))
      if (names.length > 1) node('small', button, names.join(' · ')).className = 'aliases'
      const hint = key + 'Hint'
      if (locale.has(hint)) node('small', item, locale.t(hint))
      button.onclick = () => {
        if (!this.desktop || innerWidth < 960) this.show(false)
        this.choose(code, mode, op)
      }
      if (lines?.length) {
        const formulas = node('div', item)
        formulas.className = 'guideFormulas'
        this.pending.set(formulas, lines)
        this.observer.observe(formulas)
      }
    }
    if (!box.children.length) node('small', box, locale.t('emptyGuide'))
    $('helper').scrollTop = 0
  }

  reset() {
    if ($('searchHelp').value) {
      $('searchHelp').value = ''
      this.rendered = false
    }
    this.show(this.desktop && innerWidth >= 960)
    $('helper').scrollTop = 0
  }

  mount() {
    document.body.classList.toggle('desktop', this.desktop)
    $('deskTools').hidden = false
    $('padToggle').hidden = !this.desktop
    $('helpToggle').onclick = () => this.show($('helper').hidden)
    $('closeHelp').onclick = () => {
      this.show(false)
      $('helpToggle').focus({preventScroll: true})
    }
    $('padToggle').onclick = () => document.body.classList.toggle('showPad')
    $('searchHelp').oninput = () => this.render()
    document.addEventListener('keydown', event => {
      if (event.key === 'F1') {
        event.preventDefault()
        this.show(true)
        $('searchHelp').focus()
      }
      if (event.key === 'Escape' && !$('helper').hidden) {
        this.show(false)
        this.editor.field?.focus()
      }
    })
    this.reset()
    if (this.desktop) {
      this.editor.field.focus()
      this.editor.field.select()
    }
  }
}
