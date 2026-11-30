// =========================================
// STRUCTURED DATA (JSON-LD)
// Satu @graph per halaman, saling terhubung lewat @id. Dibuat saat
// prerender (scripts/prerender.mjs memanggilnya lewat entry-server) dan
// ditaruh di <head>. Komponen React tidak menulis JSON-LD sendiri, sehingga
// tidak ada entitas ganda.
//
// Hanya memuat data yang sudah tampil di situs. Tidak ada email, telepon,
// atau alamat yang diisi tanpa sumber.
// =========================================

import { blogPosts, getBlogCover } from '../data/blogPosts'
import { faqItems } from '../data/faq'

export function buildStructuredData(route, origin) {
  const abs = (path) => `${origin}${path}`
  const pageUrl = abs(route.path === '/' ? '/' : route.path)

  const organization = {
    '@type': 'Organization',
    '@id': abs('/#organization'),
    name: 'DREAMS',
    url: abs('/'),
    logo: abs('/logo.png'),
    description: 'Sistem pengelolaan donasi dan operasional lembaga sosial.',
    sameAs: [
      'https://www.instagram.com/dreamsapp.id/',
      'https://web.facebook.com/61596033659958/',
    ],
  }

  const website = {
    '@type': 'WebSite',
    '@id': abs('/#website'),
    url: abs('/'),
    name: 'DREAMS',
    inLanguage: 'id',
    publisher: { '@id': organization['@id'] },
  }

  const graph = [organization, website]

  if (route.path === '/') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': abs('/#software'),
      name: 'DREAMS',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: abs('/'),
      inLanguage: 'id',
      image: abs('/og-image.jpg'),
      description:
        'Sistem pengelolaan donasi untuk lembaga sosial: donatur, transaksi, prospek, analitik RFM, dan distribusi bantuan.',
      publisher: { '@id': organization['@id'] },
    })

    graph.push({
      '@type': 'FAQPage',
      '@id': abs('/#faq'),
      url: abs('/'),
      isPartOf: { '@id': website['@id'] },
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    })
  }

  if (route.page === 'BlogPostPage') {
    const post = blogPosts.find((item) => item.slug === route.props?.slug)
    if (post) {
      const cover = getBlogCover(post.slug)
      graph.push({
        '@type': 'BlogPosting',
        '@id': `${pageUrl}#article`,
        mainEntityOfPage: pageUrl,
        url: pageUrl,
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.date,
        inLanguage: 'id',
        image: cover ? abs(cover) : undefined,
        author: { '@id': organization['@id'] },
        publisher: { '@id': organization['@id'] },
        isPartOf: { '@id': website['@id'] },
      })
    }
  }

  // undefined hilang otomatis; "<" di-escape agar aman di dalam <script>.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
    .replaceAll('<', '\\u003c')
}
