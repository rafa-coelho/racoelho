import type { Metadata } from 'next';
import ToolShell from '@/components/ferramentas/ToolShell';
import WebSocketSimulator from '@/components/ferramentas/WebSocketSimulator';

export const metadata: Metadata = {
  title: 'WebSocket reconnection simulator: heartbeat, backoff e resume',
  description:
    'Simulador de reconexão WebSocket: derrube a conexão e veja mensagens perdidas, heartbeat, reconnect com backoff e resume pelo id da última mensagem.',
  alternates: { canonical: '/ferramentas/websocket-reconexao' },
};

export default function Page() {
  return (
    <ToolShell
      title="Simulador de reconexão WebSocket"
      lead="Imagina só um chat aberto no celular, e a pessoa entra no elevador. O que acontece com as mensagens que mandaram pra ela nesse meio tempo?"
      source="ferramenta_websocket_reconexao"
      post={{ slug: 'o-dificil-de-websocket-nao-e-mandar-mensagem', label: 'O difícil de WebSocket não é mandar mensagem' }}
      explanation={
        <>
          <h2>O que tá acontecendo aqui</h2>
          <p>
            Com a conexão de pé, o servidor empurra mensagem e ela chega. Quando a conexão cai, o servidor continua produzindo e não tem ninguém do outro lado pra receber.
          </p>
          <p>
            E o cliente nem sempre fica sabendo. Aperta em "Wifi → 4G" com o heartbeat desligado: a tela continua dizendo "conectado" e não chega mais nada. O{' '}
            <strong>heartbeat</strong> é um ping de tempos em tempos, e se a resposta não vem o cliente assume que morreu e abre outra.
          </p>
          <p>
            Na hora de voltar, a espera vai crescendo a cada tentativa (<strong>backoff</strong>) e leva um pouco de sorteio, senão depois de um deploy todo mundo reconecta no
            mesmo segundo.
          </p>
          <p>
            Reconectar ainda não traz o que passou. Pra isso o cliente manda o id da última mensagem que recebeu e o servidor reenvia dali pra frente, o tal do{' '}
            <strong>resume</strong>. Deixa a internet derrubada um tempo com o buffer pequeno e cê vê o limite disso, porque o que já saiu do buffer só volta se tiver salvo
            em algum outro lugar, tipo um banco.
          </p>
        </>
      }
    >
      <WebSocketSimulator />
    </ToolShell>
  );
}
