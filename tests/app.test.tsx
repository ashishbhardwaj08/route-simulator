import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from '../src/components/App'

test('starts idle with a sample layout and no simulation results', () => {
  const html = renderToStaticMarkup(<App />)
  expect(html).toContain('Idle')
  expect(html).toContain('No results yet')
  expect(html.match(/role="tab"/g)).toHaveLength(3)
  expect(html.match(/<article/g)).toHaveLength(4)
  expect(html).toContain('disabled="" class="run"')
})
