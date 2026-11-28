import { test } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { readFileSync, readdirSync } from 'node:fs'
import { websiteRouter } from './website.js'

const dist = new URL('../frontend/dist/', import.meta.url)
const metadata = JSON.parse(
  readFileSync(new URL('.site-meta.json', dist), 'utf8'),
)

async function withWebsite(run) {
  const app = express()
  app.set('trust proxy', 1)
  app.use(websiteRouter())
  const server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    await run((url, options = {}) =>
      fetch(base + url, { redirect: 'manual', ...options }),
    )
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

test('every indexable route serves real HTML, canonical URL and revalidation headers', async () => {
  await withWebsite(async (get) => {
    for (const route of metadata.pages) {
      const response = await get(route)
      assert.equal(response.status, 200, route)
      assert.match(response.headers.get('cache-control'), /must-revalidate/)
      assert.match(
        await response.text(),
        new RegExp(`rel="canonical" href="${metadata.origin}${route}"`),
      )
    }
    for (const route of Object.keys(metadata.sectionRoutes)) {
      assert.equal((await get(route.slice(0, -1))).status, 200)
    }
  })
})

test('duplicate paths consolidate in one permanent redirect without losing query strings', async () => {
  await withWebsite(async (get) => {
    for (const [from, to] of [
      ['/index.html', '/'],
      ['/ro-repair-jaipur', '/ro-repair-jaipur/'],
      ['/ro-repair-jaipur/index.html', '/ro-repair-jaipur/'],
      ['/purifiers/', '/purifiers'],
      ['/purifiers/index.html', '/purifiers'],
    ]) {
      const response = await get(from + '?source=test')
      assert.equal(response.status, 308, from)
      assert.equal(response.headers.get('location'), to + '?source=test')
    }
  })
})

test('every page supports direct loads and refreshed URL aliases', async () => {
  await withWebsite(async get => {
    for (const route of metadata.pages.filter(route => route !== '/')) {
      for (const alias of [route.slice(0, -1), route + 'index.html']) {
        const redirect = await get(alias + '?source=refresh')
        assert.equal(redirect.status, 308, alias)
        assert.equal(redirect.headers.get('location'), route + '?source=refresh')
        const page = await get(redirect.headers.get('location'))
        assert.equal(page.status, 200, alias)
        assert.match(await page.text(), /<h1[\s>]/)
      }
    }
  })
})

test('public HTTP and www hosts redirect to HTTPS canonical host; local development does not', async () => {
  await withWebsite(async (get) => {
    const host = new URL(metadata.origin).hostname
    const response = await get('/ro-service-jaipur/index.html?q=1', {
      headers: {
        'X-Forwarded-Host': `www.${host}`,
        'X-Forwarded-Proto': 'http',
      },
    })
    assert.equal(response.status, 308)
    assert.equal(
      response.headers.get('location'),
      metadata.origin + '/ro-service-jaipur/?q=1',
    )
    assert.equal(
      (
        await get('/', {
          headers: { 'X-Forwarded-Host': host, 'X-Forwarded-Proto': 'https' },
        })
      ).status,
      200,
    )
    assert.equal((await get('/')).status, 200)
  })
})

test('404, private files, compression and static caching work in production', async () => {
  await withWebsite(async (get) => {
    for (const route of [
      '/unknown-route/',
      '/missing.js',
      '/.site-meta.json',
      '/.env',
    ]) {
      const response = await get(route)
      assert.equal(response.status, 404, route)
      assert.match(response.headers.get('x-robots-tag'), /noindex/)
    }
    const compressed = await get('/', {
      headers: { 'Accept-Encoding': 'gzip' },
    })
    assert.equal(compressed.headers.get('content-encoding'), 'gzip')
    const asset = readdirSync(new URL('assets/', dist)).find((file) =>
      file.endsWith('.js'),
    )
    assert.match(
      (await get('/assets/' + asset)).headers.get('cache-control'),
      /31536000, immutable/,
    )
    assert.equal((await get('/sitemap.xml')).status, 200)
    assert.match(
      await (await get('/robots.txt')).text(),
      /Sitemap: https:\/\/dhanlaxmiro.services\/sitemap.xml/,
    )
  })
})
