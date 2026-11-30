import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Markdown } from './Markdown'

const render = (text: string) => renderToStaticMarkup(createElement(Markdown, { text }))

describe('Markdown', () => {
  it('renders **bold** and a heading with no raw asterisks', () => {
    const html = render('# Offer Memo\n\nEstimated range: **$12,000–$18,000** (rough estimate).')
    expect(html).toContain('<h4')
    expect(html).toContain('<strong>$12,000–$18,000</strong>')
    expect(html).not.toContain('**')
    expect(html).not.toContain('# Offer')
  })

  it('renders bullet lists', () => {
    const html = render('- one\n- two')
    expect(html).toContain('<ul')
    expect(html).toContain('<li>one</li>')
  })

  it('escapes raw HTML from the model', () => {
    const html = render('Hello <script>alert(1)</script>')
    expect(html).not.toContain('<script')
  })
})
