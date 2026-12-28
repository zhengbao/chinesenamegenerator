import { listSurnameSlugs } from '../../app/shared/surnames/slugs'
import { SITE_URL } from '../../app/shared/seo/site'

const LASTMOD = '2026-12-28'

function urlEntry(path: string, changefreq: string, priority: string): string {
  const loc = path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`
  return [
    '  <url>',
    `    <loc>${loc}</loc>`,
    `    <lastmod>${LASTMOD}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].join('\n')
}

export default defineEventHandler((event) => {
  const surnameUrls = listSurnameSlugs().map(({ slug }) =>
    urlEntry(`/surnames/${slug}`, 'monthly', '0.7'),
  )
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlEntry('/', 'weekly', '1.0'),
    urlEntry('/surnames', 'weekly', '0.9'),
    ...surnameUrls,
    '</urlset>',
    '',
  ].join('\n')

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return body
})
