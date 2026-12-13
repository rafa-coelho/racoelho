import type { Metadata } from 'next';
import { BLOG_NAME, DESCRIPTION } from '@/lib/config/constants';

const HOME_TITLE = 'Rafael Coelho (Racoelho): arquitetura de software e dev';

export const metadata: Metadata = {
  // absolute: o nome já está no título, sem o "| Racoelho" do template
  title: { absolute: HOME_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    title: HOME_TITLE,
    description: DESCRIPTION,
    url: '/',
    siteName: BLOG_NAME,
    locale: 'pt_BR',
    type: 'website',
  },
};
import HomeContent from '@/components/HomeContent';
import { getLatestYoutubeVideos } from '@/lib/services/youtube.service';
import { contentService } from '@/lib/services/content.service';
import { projectService } from '@/lib/services/project.service';
import { socialService } from '@/lib/services/social.service';
import { linkService } from '@/lib/services/link.service';
import { featureFlagService } from '@/lib/services/feature-flag.service';
import { siteStatusService } from '@/lib/services/site-status.service';

export default async function Home() {
  // Busca todos para ter a contagem real
  const allPosts = await contentService.getAllPosts(['title', 'slug', 'date', 'excerpt', 'tags', 'coverImage']);
  const allChallenges = await contentService.getAllChallenges(['title', 'slug', 'date', 'excerpt', 'tags', 'coverImage']);
  
  // Mas passa apenas os primeiros 3 para exibir
  const posts = allPosts.slice(0, 3);
  const challenges = allChallenges.slice(0, 3);
  const products = await projectService.getFeaturedProjects(3);
  const showProducts = await featureFlagService.isEnabled('projects').catch(() => false);
  const videos = await getLatestYoutubeVideos(3);
  const socialLinks = await socialService.getSocialLinks();
  const linkItems = await linkService.getLinkItems();
  // Card "Agora" (flag now_status): sem flag, nem consulta o site_status
  const nowStatus = (await featureFlagService.isEnabled('now_status').catch(() => false))
    ? await siteStatusService.get()
    : null;

  return <HomeContent
    posts={posts}
    challenges={challenges}
    products={products}
    showProducts={showProducts}
    videos={videos}
    socialLinks={socialLinks}
    linkItems={linkItems}
    totalPosts={allPosts.length}
    totalChallenges={allChallenges.length}
    nowStatus={nowStatus}
  />;
}


