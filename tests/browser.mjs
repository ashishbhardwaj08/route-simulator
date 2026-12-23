import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({preview:{host:'127.0.0.1'}})
let browser
try {
  browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge'})
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  await page.goto(server.resolvedUrls.local[0])
  await page.getByText('No results yet').waitFor()
  for (const width of [320,390,720,768,1024,1366,1920]) {
    await page.setViewportSize({width,height:850})
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll('.panel:not(dialog), header')].every(el => el.scrollWidth <= el.clientWidth)), 'Overflow at '+width)
    console.log(width, 'OK')
  }
  await page.getByText('Charts',{exact:true}).click()
  await page.getByText('No charts yet').waitFor()
  await page.getByText('Quantum',{exact:true}).click()
  await page.getByText('Classical simulation').waitFor()
  await page.getByLabel('Toggle theme').click()
  await page.getByText('Learn',{exact:true}).click()
  await page.getByLabel('Close').click()
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.httpServer.close()
}
