import { challengeService } from '@/lib/services/challenge.service';
import ChallengesContent from '@/components/ChallengesContent';
import type { Metadata } from 'next';

const DESAFIOS_DESCRIPTION = 'Desafios de programação com requisitos de sistema de verdade (encurtador de links, autenticador, fila de espera, reservas) para treinar e montar portfólio.';

export const metadata: Metadata = {
  title: 'Desafios de programação para o portfólio',
  description: DESAFIOS_DESCRIPTION,
  alternates: { canonical: '/listas/desafios' },
  openGraph: {
    title: 'Desafios de programação para o portfólio',
    description: DESAFIOS_DESCRIPTION,
    url: '/listas/desafios',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Racoelho',
  },
};

export default async function Challenges() {
  // Trilha inclui os "em breve" (comingSoon), que aparecem sem link.
  const challenges = await challengeService.getChallengeTrail(false);
  const tags = Array.from(new Set(challenges.flatMap(challenge => challenge.tags || [])));

  return <ChallengesContent challenges={challenges} tags={tags} />;
}
