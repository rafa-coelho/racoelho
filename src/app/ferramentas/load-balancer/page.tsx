import type { Metadata } from 'next';
import ToolShell from '@/components/ferramentas/ToolShell';
import LoadBalancerSimulator from '@/components/ferramentas/LoadBalancerSimulator';

export const metadata: Metadata = {
  title: 'Load balancer simulator: simulador de balanceamento de carga',
  description:
    'Load balancer simulator no navegador: compare round robin, least connections, random e hash por IP, derrube servidores e veja pra onde cada requisição vai.',
  alternates: { canonical: '/ferramentas/load-balancer' },
};

export default function Page() {
  return (
    <ToolShell
      title="Simulador de load balancer"
      lead="Imagina só uma loja com três servidores, um deles bem mais lento que os outros. Chegou um pedido, pra qual deles tu manda?"
      source="ferramenta_load_balancer"
      post={{ slug: 'como-funciona-um-load-balancer', label: 'Como funciona um load balancer' }}
      explanation={
        <>
          <h2>O que tá acontecendo aqui</h2>
          <p>
            Quando um servidor só não dá conta, cê sobe mais de um, e aí alguém precisa ficar na porta decidindo quem atende cada pedido. Esse carinha é o{' '}
            <strong>load balancer</strong>.
          </p>
          <p>
            Liga o tráfego em round robin e olha o servidor 3, que demora bem mais. Ele recebe a mesma quantidade de pedido que os outros e vai acumulando conexão aberta.
            Aí troca pra least connections e a pilha dele diminui, porque agora o balancer olha quem tá ocupado antes de mandar.
          </p>
          <p>
            No hash por IP o teste legal é derrubar um servidor e olhar a tabela. Como a conta é o resto da divisão pelo número de servidores de pé, um monte de cliente pode
            mudar de lugar, inclusive quem não tava no servidor que caiu. Se a sessão do usuário mora na memória do servidor, ela fica pra trás, e é por isso que o pessoal usa{' '}
            <strong>consistent hashing</strong> ou tira a sessão de dentro da aplicação.
          </p>
          <p>
            Uma coisa que eu simplifiquei: aqui o balancer descobre na hora que o servidor caiu. Na vida real ele só percebe no <strong>health check</strong>, e até lá ainda
            manda pedido pro morto.
          </p>
        </>
      }
    >
      <LoadBalancerSimulator />
    </ToolShell>
  );
}
