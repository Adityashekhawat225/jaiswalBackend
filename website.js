import express from 'express'
import compression from 'compression'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const defaultDist = fileURLToPath(new URL('../frontend/dist/', import.meta.url))

export function websiteRouter({ directory = defaultDist } = {}) {
  const router = express.Router()
  let metadata
  try {
    metadata = JSON.parse(
      readFileSync(path.join(directory, '.site-meta.json'), 'utf8'),
    )
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    // The enquiry API remains available before the first frontend build.
    metadata = {
      origin: '',
      pages: [],
      sectionRoutes: {},
      allowIndexing: false,
    }
  }
  const origin = metadata.origin ? new URL(metadata.origin) : null
  const knownRoutes = new Set([
    ...metadata.pages,
    ...Object.keys(metadata.sectionRoutes),
  ])
  router.use((req, res, next) => {
    if (!metadata.allowIndexing) res.set('X-Robots-Tag', 'noindex, follow')
    if (!['GET', 'HEAD'].includes(req.method)) return next()
    const route = req.path
      .replace(/\/index\.html$/, '/')
      .replace(/\/{2,}/g, '/')
    const normalized = route === '/' ? '/' : route.replace(/\/$/, '') + '/'
    const canonicalPath = knownRoutes.has(normalized)
      ? metadata.sectionRoutes[normalized]
        ? normalized.slice(0, -1)
        : normalized
      : req.path
    const query = req.originalUrl.includes('?')
      ? req.originalUrl.slice(req.originalUrl.indexOf('?'))
      : ''
    // Redirect only our exact public hosts. Local development stays on localhost.
    const publicHost =
      origin &&
      [origin.hostname, `www.${origin.hostname}`].includes(
        req.hostname.toLowerCase(),
      )
    if (publicHost && (req.hostname !== origin.hostname || !req.secure)) {
      return res.redirect(308, origin.origin + canonicalPath + query)
    }
    if (canonicalPath !== req.path)
      return res.redirect(308, canonicalPath + query)
    next()
  })
  router.use(compression())
  router.use(
    express.static(directory, {
      redirect: false,
      setHeaders(res, filename) {
        if (/[/\\]assets[/\\]/.test(filename))
          res.set('Cache-Control', 'public, max-age=31536000, immutable')
        else if (filename.endsWith('.html'))
          res.set('Cache-Control', 'public, max-age=0, must-revalidate')
        else res.set('Cache-Control', 'public, max-age=86400')
      },
    }),
  )
  // Section URLs intentionally omit a trailing slash, while retaining direct loads.
  router.use((req, res, next) => {
    if (
      !['GET', 'HEAD'].includes(req.method) ||
      !metadata.sectionRoutes[`${req.path}/`]
    )
      return next()
    res.set('Cache-Control', 'public, max-age=0, must-revalidate')
    res.sendFile(path.join(directory, req.path, 'index.html'))
  })
  router.use((_req, res) => {
    res.set('X-Robots-Tag', 'noindex, follow')
    res.set('Cache-Control', 'no-store')
    res.status(404).sendFile(path.join(directory, '404.html'))
  })
  return router
}
