import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_URL } from '@/lib/config/constants';

export const metadata: Metadata = {
  title: 'Newsletter',
  description: 'Arquitetura de software contada por problema real: fila, WebSocket, busca e o que mais aparecer nos apps que eu crio.',
  alternates: { canonical: `${SITE_URL}/newsletter` },
};

export default function NewsletterLayout({ children }: { children: ReactNode }) {
  return children;
}
