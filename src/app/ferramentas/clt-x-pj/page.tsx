import type { Metadata } from 'next';
import CltPjContent from '@/components/CltPjContent';

export const metadata: Metadata = {
  title: 'Calculadora CLT x PJ 2026 para dev',
  description: 'Compare salário CLT com benefícios e contrato PJ no Simples, com fator R, cliente do exterior e o valor PJ que empata. Regras de 2026.',
  alternates: { canonical: '/ferramentas/clt-x-pj' },
};

export default function CltPjPage() {
  return <CltPjContent />;
}
