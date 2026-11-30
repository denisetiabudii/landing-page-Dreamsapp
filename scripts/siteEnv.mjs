// =========================================
// SITE ENVIRONMENT
// Satu-satunya tempat yang menentukan apakah build ini Production, Preview,
// atau lokal. Dipakai oleh vite.config.js (meta, robots.txt, sitemap) dan
// scripts/prerender.mjs (canonical, og:url, JSON-LD).
//
//   production  VERCEL_ENV=production
//               -> canonical https://dreamsapp.id, boleh diindeks, ada sitemap.
//   preview     VERCEL_ENV=preview (atau build Vercel tanpa VERCEL_ENV)
//               -> noindex, TANPA canonical/og:url/sitemap. Tidak dapat diubah
//                  lewat variabel env.
//   local       build di komputer sendiri (tanpa VERCEL)
//               -> noindex. Untuk mencoba output production secara lokal:
//                  VERCEL_ENV=production npm run build
//
// VITE_NOINDEX=true dapat dipakai untuk memaksa noindex di semua mode.
// Tidak ada variabel yang dapat membuat Preview/lokal menjadi indexable.
// =========================================

export const PRODUCTION_ORIGIN = 'https://dreamsapp.id'

function normalizeOrigin(value) {
  return String(value ?? '')
    .trim()
    .replace(/\/+$/, '')
}

function isVercelHost(origin) {
  try {
    return new URL(origin).hostname.endsWith('.vercel.app')
  } catch {
    return false
  }
}

export function resolveSiteEnv(viteEnv = {}, procEnv = process.env) {
  const warnings = []
  const vercelEnv = String(procEnv.VERCEL_ENV ?? '').trim()
  const onVercel = procEnv.VERCEL === '1' || Boolean(vercelEnv)

  let mode
  if (vercelEnv === 'production') mode = 'production'
  else if (onVercel) mode = 'preview'
  else mode = 'local'

  if (onVercel && !vercelEnv) {
    warnings.push(
      'VERCEL_ENV tidak tersedia; build diperlakukan sebagai Preview (noindex). Aktifkan "Automatically expose System Environment Variables" di Vercel.',
    )
  }

  const override = normalizeOrigin(viteEnv.VITE_SITE_URL)
  let siteUrl = ''

  if (mode === 'production') {
    siteUrl = PRODUCTION_ORIGIN
    if (override && override !== PRODUCTION_ORIGIN) {
      warnings.push(
        `VITE_SITE_URL (${override}) diabaikan di Production; memakai ${PRODUCTION_ORIGIN}.`,
      )
    }
  } else if (mode === 'local' && override) {
    if (isVercelHost(override)) {
      warnings.push(
        'VITE_SITE_URL berisi domain vercel.app dan diabaikan; canonical tidak dibuat.',
      )
    } else {
      siteUrl = override
    }
  } else if (mode === 'preview' && override) {
    warnings.push('VITE_SITE_URL diabaikan di Preview (tanpa canonical).')
  }

  const forceNoindex =
    String(viteEnv.VITE_NOINDEX ?? '').toLowerCase() === 'true'
  const noindex = mode !== 'production' || forceNoindex

  return {
    mode,
    siteUrl,
    noindex,
    robotsContent: noindex ? 'noindex, nofollow' : 'index, follow',
    // Identitas entitas untuk JSON-LD: selalu dreamsapp.id (bukan alamat
    // halaman). Canonical tetap hanya dibuat bila siteUrl terisi.
    entityOrigin: siteUrl || PRODUCTION_ORIGIN,
    warnings,
  }
}
