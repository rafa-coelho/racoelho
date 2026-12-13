import { setupService } from '@/lib/services/setup.service';
import SetupContent from '@/components/SetupContent';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Meu setup de dev',
  description: 'Os equipamentos e apps que eu uso no dia a dia pra programar e criar conteúdo.',
  alternates: { canonical: '/setup' },
};

export default async function Setup() {
  const items = await setupService.getSetupItems();
  const categories = Array.from(new Set(items.map(item => item.category)));

  return <SetupContent items={items} categories={categories} />;
}
