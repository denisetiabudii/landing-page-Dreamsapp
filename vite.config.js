import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

import { resolveSiteEnv } from './scripts/siteEnv.mjs'
import { routes } from './src/routes.js'

const GTM_RE = /^GTM-[A-Z0-9]+$/
const GA_RE = /^G-[A-Z0-9]+$/
const CLARITY_RE = /^[a-z0-9]+$/i

function cleanId(value, pattern, name) {
  const v = String(value ?? '').trim()
  if (!v) return ''
  if (!pattern.test(v)) {
    console.warn(`[dreams] ${name} tidak valid, diabaikan.`)
    return ''
  }
  return v
}

// Menyuntik analytics (hanya jika ID terisi) dan mengatur meta SEO sesuai
// lingkungan (lihat scripts/siteEnv.mjs). JSON-LD dibuat saat prerender.
function dreamsHtml(env) {
  const site = resolveSiteEnv(env)
  const { siteUrl, noindex, robotsContent } = site
  for (const warning of site.warnings) console.warn(`[dreams] ${warning}`)
  console.log(
    `[dreams] lingkungan: ${site.mode} | robots: ${robotsContent} | situs: ${siteUrl || '(tanpa canonical)'}`,
  )
  const gtm = cleanId(env.VITE_GTM_ID, GTM_RE, 'VITE_GTM_ID')
  const ga = gtm ? '' : cleanId(env.VITE_GA_ID, GA_RE, 'VITE_GA_ID')
  const clarity = cleanId(env.VITE_CLARITY_ID, CLARITY_RE, 'VITE_CLARITY_ID')

  return {
    name: 'dreams-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        let out = html
        if (siteUrl) {
          out = out.replaceAll('__SITE_URL__', siteUrl)
        } else {
          out = out
            .split('\n')
            .filter((line) => !line.includes('__SITE_URL__'))
            .join('\n')
        }
        out = out.replace(
          /(<meta\s+name="robots"\s+content=")[^"]*(")/,
          (_, before, after) => `${before}${robotsContent}${after}`,
        )

        const tags = []

        // GTM ditaruh di penanda <!--dreams:gtm--> (tepat setelah meta charset
        // dan viewport), bukan di paling atas <head>.
        const gtmScript = gtm
          ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');</script>`
          : ''
        out = out.replace('<!--dreams:gtm-->', gtmScript)

        if (gtm) {
          tags.push({
            tag: 'noscript',
            injectTo: 'body-prepend',
            children: `<iframe src="https://www.googletagmanager.com/ns.html?id=${gtm}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`,
          })
        }

        if (ga) {
          tags.push({
            tag: 'script',
            injectTo: 'head',
            attrs: {
              async: true,
              src: `https://www.googletagmanager.com/gtag/js?id=${ga}`,
            },
          })
          tags.push({
            tag: 'script',
            injectTo: 'head',
            children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`,
          })
        }

        if (clarity) {
          tags.push({
            tag: 'script',
            injectTo: 'head',
            children: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarity}");`,
          })
        }

        return { html: out, tags }
      },
    },
    generateBundle() {
      // Preview/lokal: crawler tetap boleh membaca halaman supaya meta dan
      // header noindex terbaca (Disallow justru mencegahnya). Sitemap hanya
      // untuk Production.
      const robots = ['User-agent: *', 'Allow: /', 'Disallow: /api/']
      if (!noindex && siteUrl) robots.push(`Sitemap: ${siteUrl}/sitemap.xml`)
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: robots.join('\n') + '\n',
      })

      if (!noindex && siteUrl) {
        const urls = routes
          .map((r) => `  <url><loc>${siteUrl}${r.path}</loc></url>`)
          .join('\n')
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const rootDir = fileURLToPath(new URL('./', import.meta.url))
  const env = loadEnv(mode, rootDir, 'VITE_')

  return {
    envDir: rootDir,
    plugins: [react(), dreamsHtml(env)],
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
  }
})
