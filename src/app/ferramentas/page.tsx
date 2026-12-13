import type { Metadata } from 'next';
import Layout from '@/components/Layout';
import { Card, NewsletterForm, PageHeader, Tag, cardClasses } from '@/components/rc';

export const metadata: Metadata = {
  title: 'Ferramentas de arquitetura de software (simuladores online)',
  description:
    'Simuladores interativos de load balancer, fila com retry, reconexão WebSocket, JWT decoder e RabbitMQ simulator, direto no navegador.',
  alternates: { canonical: '/ferramentas' },
};

const TOOLS = [
  {
    href: '/ferramentas/load-balancer',
    title: 'Load balancer',
    text: 'Derruba servidor, muda a latência e compara os algoritmos pra ver quem recebe cada pedido.',
    tag: 'load balancer simulator',
  },
  {
    href: '/ferramentas/fila-com-retry',
    title: 'Fila com retry',
    text: 'O worker falha, a tarefa espera e tenta de novo, até desistir e ir pra dead letter queue.',
    tag: 'retry + backoff + DLQ',
  },
  {
    href: '/ferramentas/websocket-reconexao',
    title: 'Reconexão WebSocket',
    text: 'Corta a internet no meio das mensagens e vê o que se perde e o que dá pra recuperar.',
    tag: 'heartbeat + resume',
  },
  {
    href: '/ferramentas/jwt',
    title: 'JWT decoder',
    text: 'Abre o token, confere o exp, assina e verifica HS256 sem o token sair do navegador.',
    tag: 'JWT decoder',
  },
  {
    href: 'https://rmq.racoelho.com.br',
    title: 'RabbitMQ Simulator',
    text: 'Pra ver a mensagem andando entre exchange e fila. Abre em outro site.',
    tag: 'rmq.racoelho.com.br ↗',
    external: true,
  },
];

export default function Page() {
  return (
    <Layout>
      <PageHeader
        eyebrow="Ferramentas"
        title="Ferramentas de arquitetura"
        lead="Tem coisa que só entra na cabeça quando tu quebra e vê o que acontece. Então aqui dá pra derrubar servidor, cortar conexão e mexer em token à vontade."
      />

      <div className="rc-container pb-4 pt-5 md:pt-9">
        <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.href} className="grid">
              <Card href={tool.href} external={tool.external} size="lg" className="flex flex-col items-start p-4 md:p-5">
                <h2 className="text-rc-card-title font-semibold text-rc-ink">{tool.title}</h2>
                <p className="mb-4 mt-2 text-[14.5px] leading-[1.6] text-rc-ink-3">{tool.text}</p>
                <Tag className="mt-auto">{tool.tag}</Tag>
              </Card>
            </li>
          ))}
        </ul>

        <div className={cardClasses({ tone: 'blue', size: 'lg', className: 'mt-9 max-w-[68ch] p-4 md:p-6' })}>
          <h2 className="text-rc-h2-m font-semibold text-rc-ink">Newsletter</h2>
          <p className="mb-4 mt-2 text-[14.5px] leading-[1.6] text-rc-ink-3">Deixa teu email que eu te mando o que for saindo sobre arquitetura e dev.</p>
          <NewsletterForm source="ferramenta_indice" />
        </div>
      </div>
    </Layout>
  );
}
