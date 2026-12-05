import { describe, expect, it } from 'vitest'
import landingHtml from '../index.html?raw'
import appHtml from '../app.html?raw'

// Guards the landing page's search-engine and AI-crawler markup (index.html) and the app shell (app.html).
const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html')

describe('landing page (index.html)', () => {
  const doc = parse(landingHtml)
  const meta = (selector: string) => doc.querySelector(selector)?.getAttribute('content') ?? ''

  it('has a FlowBoard title and a search-friendly description', () => {
    expect(doc.title).toMatch(/^FlowBoard/)
    const description = meta('meta[name="description"]')
    expect(description.length).toBeGreaterThanOrEqual(50)
    expect(description.length).toBeLessThanOrEqual(160)
  })

  it('has Open Graph and Twitter tags', () => {
    expect(meta('meta[property="og:title"]')).not.toBe('')
    expect(meta('meta[property="og:description"]')).not.toBe('')
    expect(meta('meta[name="twitter:card"]')).not.toBe('')
  })

  it('has exactly one h1 and headings that never skip a level', () => {
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    let previous = 1
    for (const h of doc.querySelectorAll('main h1, main h2, main h3')) {
      const level = Number(h.tagName[1])
      expect(level - previous, `"${h.textContent}" skips a heading level`).toBeLessThanOrEqual(1)
      previous = level
    }
  })

  it('uses landmarks: header, nav, main and footer', () => {
    for (const tag of ['header', 'nav', 'main', 'footer']) expect(doc.querySelector(tag), tag).not.toBeNull()
  })

  it('gives every image alt text (empty only for decorative icons)', () => {
    for (const img of doc.querySelectorAll('img')) expect(img.hasAttribute('alt')).toBe(true)
  })

  it('needs no JavaScript to show its content', () => {
    expect(doc.querySelector('script[type="module"], script[src]')).toBeNull()
    expect(doc.querySelector('main')?.textContent?.length ?? 0).toBeGreaterThan(1000)
  })

  it('has valid structured data whose FAQ matches the visible FAQ', () => {
    const data = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)
    const types = data['@graph'].map((n: { '@type': string }) => n['@type'])
    expect(types).toEqual(expect.arrayContaining(['SoftwareApplication', 'FAQPage']))

    const faq = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage')
    const structured = faq.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [q.name, q.acceptedAnswer.text])
    const visible = [...doc.querySelectorAll('#faq details')].map((d) => [
      d.querySelector('summary')?.textContent?.trim(),
      d.querySelector('p')?.textContent?.trim(),
    ])
    expect(structured).toEqual(visible)
  })

  it('links to sign in and sign up', () => {
    const hrefs = [...doc.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toContain('/login')
    expect(hrefs).toContain('/login?mode=signup')
  })
})

describe('app shell (app.html)', () => {
  const doc = parse(appHtml)

  it('keeps app pages out of search results', () => {
    expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex')
  })

  it('loads the React app', () => {
    expect(doc.querySelector('script[type="module"]')?.getAttribute('src')).toBe('/src/main.tsx')
  })
})
