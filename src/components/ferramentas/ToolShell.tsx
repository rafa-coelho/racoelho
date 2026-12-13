'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import Layout from '@/components/Layout';
import { NewsletterForm, PageHeader, cardClasses } from '@/components/rc';

interface ToolShellProps {
  title: string;
  lead: string;
  // Simulador
  children: ReactNode;
  // Texto explicando o problema
  explanation: ReactNode;
  post: { slug: string; label: string };
  source: string;
}

export default function ToolShell({ title, lead, children, explanation, post, source }: ToolShellProps) {
  return (
    <Layout>
      <PageHeader eyebrow={<Link href="/ferramentas" className="inline-block py-1 hover:text-rc-ink">← Ferramentas</Link>} title={title} lead={lead} />

      <div className="rc-container pb-4 pt-5 md:pt-8">
        {children}

        <div className="mt-9 max-w-[68ch] space-y-4 text-[15.5px] leading-[1.7] text-rc-ink-3 md:mt-12 md:text-[16.5px] [&_h2]:pt-2 [&_h2]:text-rc-h2-m [&_h2]:font-semibold [&_h2]:text-rc-ink [&_strong]:text-rc-ink">
          {explanation}
          <p>
            <Link href={`/posts/${post.slug}`} className="inline-block py-1 font-medium text-rc-blue-link hover:underline">
              {post.label} →
            </Link>
          </p>
        </div>

        <div className={cardClasses({ tone: 'blue', size: 'lg', className: 'mt-9 max-w-[68ch] p-4 md:p-6' })}>
          <h2 className="text-rc-h2-m font-semibold text-rc-ink">Newsletter</h2>
          <p className="mb-4 mt-2 text-[14.5px] leading-[1.6] text-rc-ink-3">Se curtiu mexer nisso, deixa teu email que eu te mando o que for saindo sobre arquitetura e dev.</p>
          <NewsletterForm source={source} />
        </div>
      </div>
    </Layout>
  );
}
