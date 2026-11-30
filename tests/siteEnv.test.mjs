import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { PRODUCTION_ORIGIN, resolveSiteEnv } from '../scripts/siteEnv.mjs'

describe('resolveSiteEnv', () => {
  it('production: dreamsapp.id, indexable', () => {
    const r = resolveSiteEnv({}, { VERCEL: '1', VERCEL_ENV: 'production' })
    assert.equal(r.mode, 'production')
    assert.equal(r.siteUrl, PRODUCTION_ORIGIN)
    assert.equal(r.noindex, false)
    assert.equal(r.robotsContent, 'index, follow')
  })

  it('production ignores a vercel.app VITE_SITE_URL', () => {
    const r = resolveSiteEnv(
      { VITE_SITE_URL: 'https://landing-page-dreamsapp.vercel.app/' },
      { VERCEL: '1', VERCEL_ENV: 'production' },
    )
    assert.equal(r.siteUrl, PRODUCTION_ORIGIN)
    assert.equal(r.warnings.length, 1)
  })

  it('preview: noindex, no canonical, env vars cannot override', () => {
    const r = resolveSiteEnv(
      { VITE_SITE_URL: PRODUCTION_ORIGIN, VITE_NOINDEX: 'false' },
      { VERCEL: '1', VERCEL_ENV: 'preview' },
    )
    assert.equal(r.mode, 'preview')
    assert.equal(r.siteUrl, '')
    assert.equal(r.noindex, true)
    assert.equal(r.robotsContent, 'noindex, nofollow')
  })

  it('Vercel build without VERCEL_ENV is treated as preview', () => {
    const r = resolveSiteEnv({}, { VERCEL: '1' })
    assert.equal(r.mode, 'preview')
    assert.equal(r.noindex, true)
  })

  it('local: noindex, vercel.app override ignored', () => {
    const a = resolveSiteEnv({ VITE_SITE_URL: 'https://x.vercel.app/' }, {})
    assert.equal(a.mode, 'local')
    assert.equal(a.siteUrl, '')
    assert.equal(a.noindex, true)
    const b = resolveSiteEnv({ VITE_SITE_URL: 'http://localhost:4173/' }, {})
    assert.equal(b.siteUrl, 'http://localhost:4173')
  })

  it('VITE_NOINDEX=true forces noindex in production', () => {
    const r = resolveSiteEnv(
      { VITE_NOINDEX: 'true' },
      { VERCEL: '1', VERCEL_ENV: 'production' },
    )
    assert.equal(r.noindex, true)
  })
})
