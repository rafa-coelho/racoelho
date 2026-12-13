import { contentService } from '@/lib/services/content.service';
import BlogContent from '@/components/BlogContent';
import { isAdmin } from '@/lib/pocketbase-server';
import { parsePage } from '@/components/posts/search';
import type { Metadata } from 'next';

const POSTS_DESCRIPTION = 'Artigos sobre arquitetura de software, backend, .NET, React e os bastidores dos apps que eu crio: filas, WebSocket, busca, CQRS e muito mais.';

// ?tag= e ?ref= apontam para /posts; só a paginação tem URL canônica própria.
export async function generateMetadata({ searchParams }: BlogProps): Promise<Metadata> {
  const rawPage = Array.isArray(searchParams?.page) ? searchParams?.page[0] : searchParams?.page;
  const page = parsePage(rawPage);
  const canonical = page > 1 ? `/posts?page=${page}` : '/posts';
  const title = page > 1 ? `Blog: arquitetura de software e dev (página ${page})` : 'Blog: arquitetura de software e dev';
  return {
    title,
    description: POSTS_DESCRIPTION,
    alternates: { canonical },
    openGraph: { title, description: POSTS_DESCRIPTION, url: canonical, type: 'website', locale: 'pt_BR', siteName: 'Racoelho' },
  };
}

export const revalidate = 0; // Sempre buscar dados atualizados (pode ser invalidado via revalidatePath)

interface BlogProps {
  searchParams?: { tag?: string | string[]; page?: string | string[] };
}

export default async function Blog({ searchParams }: BlogProps) {
  const adminStatus = await isAdmin();

  // A página recebe todos os posts; busca, tag e paginação são filtrados no cliente.
  const posts = await contentService.getAllPosts(['title', 'slug', 'date', 'excerpt', 'tags', 'coverImage'], adminStatus);
  const tags = Array.from(new Set(posts.flatMap(post => post.tags || [])));

  // ?tag= e ?page= para o link ser compartilhável (e o "Carregar mais" funcionar sem JS)
  const rawTag = Array.isArray(searchParams?.tag) ? searchParams?.tag[0] : searchParams?.tag;
  const initialTag = rawTag && tags.includes(rawTag) ? rawTag : null;
  const rawPage = Array.isArray(searchParams?.page) ? searchParams?.page[0] : searchParams?.page;
  const initialPage = parsePage(rawPage);

  return <BlogContent posts={posts} tags={tags} initialTag={initialTag} initialPage={initialPage} />;
}
