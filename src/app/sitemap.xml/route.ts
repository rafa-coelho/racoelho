import { NextResponse } from 'next/server'
import { SITE_URL } from '@/lib/config/constants'
import { contentService } from '@/lib/services/content.service'
import { challengeService } from '@/lib/services/challenge.service'
import { projectService } from '@/lib/services/project.service'
import { salesService } from '@/lib/services/sales.service'
import { vagaService } from '@/lib/services/vaga.service'
import { TOOL_PAGES } from '@/lib/tools'

export const revalidate = 900

export async function GET() {
  const [posts, challenges, projects] = await Promise.all([
    contentService.getAllPosts([], false),
    challengeService.getAllChallenges([], false),
    projectService.getAllProjects([], false).catch(() => []),
  ])
  let sales: string[] = []
  try {
    sales = await salesService.getSalesPageSlugs()
  } catch {}

  const urls: Array<{ loc: string; lastmod?: string; priority?: string; changefreq?: string }> = []

  const add = (path: string, lastmod?: string, priority = '0.8', changefreq = 'weekly') => {
    urls.push({ loc: `${SITE_URL}${path}`, lastmod, priority, changefreq })
  }

  // Static
  add('/', undefined, '1.0', 'daily')
  add('/posts')
  add('/listas/desafios')
  add('/projetos')
  add('/trabalhe-comigo')
  add('/links')
  add('/setup')
  add('/newsletter')
  add('/comunidade')
  add('/ferramentas')
  TOOL_PAGES.filter((t) => t.path.startsWith('/')).forEach((t) => add(t.path))
  add('/vagas', undefined, '0.6')

  // Posts
  posts.forEach((p) => add(`/posts/${p.slug}`, p.date))
  // Challenges
  challenges.forEach((c) => add(`/listas/desafios/${c.slug}`, c.date))
  // Projects
  projects.forEach((p) => add(`/projetos/${p.slug}`, p.date))
  // Sales pages
  sales.forEach((s) => add(`/venda/${s}`))
  // Vagas (arquivos locais)
  try {
    vagaService.getAllSlugs().forEach((s) => add(`/vagas/${s}`, undefined, '0.5'))
  } catch {}

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    ${urls
      .map(
        (u) => `
      <url>
        <loc>${u.loc}</loc>
        ${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ''}
        <changefreq>${u.changefreq}</changefreq>
        <priority>${u.priority}</priority>
      </url>`
      )
      .join('\n')}
  </urlset>`

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=900',
    },
  })
}


