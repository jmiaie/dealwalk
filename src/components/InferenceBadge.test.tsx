import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { InferenceBadge } from './InferenceBadge'

const render = (source: 'on_device' | 'in_cloud') =>
  renderToStaticMarkup(createElement(InferenceBadge, { source }))

describe('InferenceBadge', () => {
  it('labels on_device as "On device"', () => {
    const html = render('on_device')
    expect(html).toContain('>On device<')
    expect(html).not.toContain('>Cloud<')
  })

  it('labels in_cloud as "Cloud"', () => {
    const html = render('in_cloud')
    expect(html).toContain('>Cloud<')
    expect(html).not.toContain('>On device<')
  })
})
