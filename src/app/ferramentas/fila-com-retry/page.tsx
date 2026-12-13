import type { Metadata } from 'next';
import ToolShell from '@/components/ferramentas/ToolShell';
import RetryQueueSimulator from '@/components/ferramentas/RetryQueueSimulator';

export const metadata: Metadata = {
  title: 'Retry queue simulator: exponential backoff, jitter e DLQ',
  description:
    'Simulador de fila com retry no navegador: ajuste a taxa de falha do worker e veja exponential backoff, jitter e dead letter queue funcionando.',
  alternates: { canonical: '/ferramentas/fila-com-retry' },
};

export default function Page() {
  return (
    <ToolShell
      title="Simulador de fila com retry"
      lead="Imagina só que o teu sistema precisa mandar um email depois da compra e o provedor de email resolve falhar. O que acontece com esse email?"
      source="ferramenta_fila_com_retry"
      post={{ slug: 'da-pra-fazer-fila-sem-rabbitmq-protokol', label: 'Dá pra fazer fila sem RabbitMQ?' }}
      explanation={
        <>
          <h2>O que tá acontecendo aqui</h2>
          <p>
            Em vez de fazer o usuário esperar, cê anota a tarefa numa <strong>fila</strong> e um <strong>worker</strong> vai pegando uma por uma. Se der erro, a tarefa volta
            pra tentar mais tarde.
          </p>
          <p>
            O problema é o "mais tarde". Se tentar de novo na hora, e o serviço do outro lado tá caindo, tu só bate mais nele. Então a espera vai dobrando a cada falha, 1s,
            2s, 4s... e isso é o <strong>exponential backoff</strong>.
          </p>
          <p>
            Só que se um monte de tarefa falhou junto, todas voltam junto também. Desliga o jitter, põe a falha em 100% e joga 10 jobs pra ver eles andando em bloco. Com o{' '}
            <strong>jitter</strong> ligado cada um sorteia o seu atraso e a pancada se espalha.
          </p>
          <p>
            E tem tarefa que não vai dar certo nunca, tipo um email escrito errado. Depois do limite de tentativas ela vai pra <strong>dead letter queue</strong>, que é um
            canto separado onde ela fica parada até alguém olhar, sem travar o resto. Aqui dá pra baixar a chance de falha e mandar reprocessar.
          </p>
        </>
      }
    >
      <RetryQueueSimulator />
    </ToolShell>
  );
}
