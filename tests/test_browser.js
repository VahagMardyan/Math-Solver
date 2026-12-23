// Offline desktop and Android WebView simulation using the bundled files.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')

const assets = path.resolve(__dirname, '../assets')
const java = fs.readFileSync(path.resolve(__dirname, '../android/Main.java'), 'utf8')
const allowed = [...java.matchAll(/path\.matches\("([^"]+)"\)/g)].map(m => new RegExp('^' + m[1] + '$'))

async function check(browser, mobile) {
  const origin = mobile ? 'https://appassets.androidplatform.net' : 'http://localhost'
  const context = await browser.newContext({
    viewport: {width: mobile ? 390 : 1280, height: 850},
    isMobile: mobile, hasTouch: mobile
  })
  const errors = []
  await context.route('**/*', async route => {
    const url = new URL(route.request().url())
    const file = path.resolve(assets, '.' + url.pathname)
    const denied = mobile && url.pathname !== '/index.html' && !allowed.some(r => r.test(url.pathname))
    if (url.origin !== origin || !file.startsWith(assets + path.sep) || denied || !fs.existsSync(file)) {
      errors.push('Missing or disallowed asset ' + url)
      return route.abort()
    }
    return route.fulfill({path: file})
  })
  const page = await context.newPage()
  page.on('pageerror', error => { console.error(error); errors.push(error.message) })
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.error(msg.text().slice(0, 700))
      errors.push(msg.text().slice(0, 300))
    }
  })
  page.setDefaultTimeout(10000)
  await page.goto(origin + '/index.html')
  await page.waitForFunction(() => document.querySelector('#go').textContent === 'Calculate', null, {timeout: 45000})
  console.log(mobile ? 'WebView layout ready' : 'Desktop ready')
  const select = (id, value) => page.selectOption('#' + id, value)
  const click = id => page.locator('#' + id).evaluate(el => el.click())
  const answer = async () => {
    await click('go')
    await page.waitForSelector('#result:not([hidden]) #answer math-field')
    return page.locator('#answer math-field').first().evaluate(el => el.value)
  }
  await click('deg')
  if (mobile) {
    await page.locator('#expr math-field').evaluate(el => { el.value = '\\operatorname{arcsec}(2)' })
  } else {
    await page.fill('#expr input', 'arcsec(2)')
  }
  assert.equal(await answer(), '60')
  await click('rad')
  await page.waitForSelector('#result:not([hidden]) #answer math-field')
  for (const mode of ['calc', 'solve', 'system', 'complex', 'integral', 'limit']) {
    await select('mode', mode)
    await click('example')
    assert.ok(await answer(), mode)
  }
  await select('language', 'hy')
  assert.equal(await page.textContent('#go'), 'Հաշվել')
  await select('mode', 'diff')
  await click('example')
  await page.fill('#order', '3')
  await answer()
  assert.equal(await page.locator('#notes math-field').count(), 2)
  await select('language', 'en')
  assert.equal(await page.textContent('#go'), 'Calculate')
  await select('mode', 'calc')
  if (mobile) await click('helpToggle')
  const invalid = await page.evaluate(async () => {
    const {examples} = await import('/Guide/examples.js')
    const {matrixFormulas} = await import('/Matrices/formulas.js')
    const definitions = await (await fetch('/Guide/functions.json')).json()
    const lines = [...Object.values(definitions).flatMap(entry => entry.lines),
      ...examples.flatMap(example => example[4] || []), ...Object.values(matrixFormulas)]
    return lines.filter(line => MathLive.validateLatex(line).length)
  })
  assert.deepEqual(invalid, [])
  await page.fill('#searchHelp', 'gamma')
  await page.waitForSelector('#guide .texLine [data-latex]')
  await page.locator('#guide button').first().click()
  assert.equal(await answer(), '24')
  const formulas = page.locator('#calculationFormulas')
  assert.ok((await formulas.locator('[data-latex]').first().getAttribute('data-latex')).includes('\\int'))
  assert.ok((await formulas.locator('[data-latex]').last().getAttribute('data-latex')).endsWith('=24'))
  await select('language', 'hy')
  assert.ok((await formulas.textContent()).includes('Գամմա'))
  for (const [query, result] of [['comb(n', '10'], ['avg', '4'], ['count(', '3']]) {
    if (mobile) await click('helpToggle')
    await page.fill('#searchHelp', query)
    await page.locator('#guide button').first().click()
    assert.equal(await answer(), result)
    await select('mode', 'calc')
  }
  await select('language', 'en')
  if (!mobile) {
    await page.fill('#searchHelp', 'arcsec')
    await page.locator('#guide button').first().click()
    assert.equal(await page.inputValue('#expr input'), 'arcsec(2)')
  } else {
    await page.locator('#tabs button').last().click()
    await click('caps')
    await page.locator('#keys button').getByText('X', {exact:true}).click()
    assert.ok(await page.locator('#expr math-field').evaluate(el => el.value.includes('X')))
  }
  await select('mode', 'matrix')
  await select('mxOp', 'det')
  await click('example')
  assert.equal(await answer(), '-2')
  await select('mode', 'graph')
  await click('example')
  await click('go')
  await page.waitForSelector('#chart:not([hidden])')
  await click('plus')
  await page.waitForFunction(() => {
    const canvas = document.getElementById('plot')
    const pixels = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] === 0 && pixels[i+1] === 131 && pixels[i+2] === 110) return true
    }
    return false
  })
  for (const [mode, selector, count] of [
    ['counting','countOp',23], ['distributions','distKind',14],
    ['regression','fitKind',9], ['statistics','statKind',4]
  ]) {
    await select('language', mobile ? 'hy' : 'en')
    await select('mode', mode)
    const options = await page.locator('#' + selector + ' option').evaluateAll(opts => opts.map(o => o.value))
    assert.equal(options.length, count)
    for (const key of options) {
      await select(selector, key)
      await click('example')
      const warning = page.locator('#lab .labWarning:visible')
      assert.equal(await warning.count(), 0, key + ': ' + (await warning.allTextContents()).join())
      if (mode === 'counting') {
        assert.ok(await page.locator('.bigValue').count(), key)
      } else {
        assert.ok(await page.locator('.formulaLead [data-latex]').count(), key)
        const book = page.locator('.formulaBook')
        await book.locator('summary').evaluate(el => { if (!el.parentElement.open) el.click() })
        await book.locator('.formulaRow').first().waitFor()
        for (const tab of await book.locator('.formulaTabs button').all()) {
          await tab.evaluate(el => el.click())
          const bad = await book.locator('[data-latex]').evaluateAll(els =>
            els.filter(el => MathLive.validateLatex(el.dataset.latex).length).map(el => el.dataset.latex))
          assert.deepEqual(bad, [], key)
        }
        if (mode !== 'distributions') assert.ok(await page.locator('.metricPanel').count(), key)
      }
    }
    await select('language', 'hy')
    await select('language', 'en')
    console.log(mode, count)
  }
  assert.deepEqual(errors, [])
  await context.close()
}

async function main() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, headless: true})
  try {
    await check(browser, false)
    await check(browser, true)
  } finally {
    await browser.close()
  }
}

main().catch(error => {console.error(error); process.exitCode = 1})
