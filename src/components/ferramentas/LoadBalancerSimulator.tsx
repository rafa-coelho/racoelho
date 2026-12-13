'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button, Chip } from '@/components/rc';
import { EventLog, Panel, Slider, Stat, TICK_MS, seconds, useTicker } from './ui';

type Algorithm = 'round-robin' | 'least-connections' | 'random' | 'ip-hash';

const ALGORITHMS: { id: Algorithm; label: string; help: string }[] = [
  { id: 'round-robin', label: 'round robin', help: 'Um de cada vez, em fila. Não olha se o servidor tá lotado ou lento.' },
  { id: 'least-connections', label: 'least connections', help: 'Manda pra quem tá com menos requisição aberta agora, então o servidor lento acaba recebendo menos.' },
  { id: 'random', label: 'random', help: 'Sorteia. No começo parece torto e com volume vai equilibrando.' },
  { id: 'ip-hash', label: 'hash por IP', help: 'O IP do cliente decide o servidor, então o mesmo cliente cai sempre no mesmo lugar (até a lista de servidores mudar).' },
];

const CLIENTS = ['189.40.12.7', '177.92.3.41', '200.155.80.9', '201.17.66.120', '45.231.8.14', '138.204.51.200', '170.82.19.33', '191.6.210.78'];
const MAX_SERVERS = 6;

interface Server {
  id: number;
  up: boolean;
  latency: number;
  active: number[]; // tempo que falta de cada requisição aberta, em ms
  done: number;
  failed: number;
}

interface State {
  servers: Server[];
  cursor: number;
  carry: number;
  total: number;
  rejected: number;
  removed: { done: number; failed: number };
  log: { id: number; text: string }[];
}

const newServer = (id: number, latency: number): Server => ({ id, up: true, latency, active: [], done: 0, failed: 0 });

const initialState = (): State => ({
  servers: [newServer(1, 600), newServer(2, 600), newServer(3, 2500)],
  cursor: 0,
  carry: 0,
  total: 0,
  rejected: 0,
  removed: { done: 0, failed: 0 },
  log: [],
});

// FNV-1a, só pra espalhar os IPs de um jeito estável
function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Próximo servidor de pé a partir do cursor, considerando só os ids candidatos.
function nextFrom(servers: Server[], cursor: number, candidates: Server[]) {
  const ids = candidates.map((s) => s.id);
  return candidates.find((s) => s.id === ids.find((id) => id > cursor)) ?? candidates[0];
}

function pick(state: State, algorithm: Algorithm, ip: string): Server | undefined {
  const up = state.servers.filter((s) => s.up);
  if (up.length === 0) return undefined;
  if (algorithm === 'random') return up[Math.floor(Math.random() * up.length)];
  if (algorithm === 'ip-hash') return up[hash(ip) % up.length];
  if (algorithm === 'least-connections') {
    const min = Math.min(...up.map((s) => s.active.length));
    return nextFrom(state.servers, state.cursor, up.filter((s) => s.active.length === min));
  }
  return nextFrom(state.servers, state.cursor, up);
}

function dispatch(state: State, algorithm: Algorithm): State {
  const ip = CLIENTS[Math.floor(Math.random() * CLIENTS.length)];
  const target = pick(state, algorithm, ip);
  const total = state.total + 1;
  const entry = { id: total, text: target ? `#${total} ${ip} → S${target.id}` : `#${total} ${ip} → erro 503, ninguém de pé` };
  const log = [entry, ...state.log].slice(0, 30);

  if (!target) return { ...state, total, rejected: state.rejected + 1, log };

  const duration = target.latency * (0.75 + Math.random() * 0.5);
  return {
    ...state,
    total,
    log,
    cursor: target.id,
    servers: state.servers.map((s) => (s.id === target.id ? { ...s, active: [...s.active, duration] } : s)),
  };
}

function step(state: State, algorithm: Algorithm, rate: number): State {
  let next: State = {
    ...state,
    servers: state.servers.map((s) => {
      if (s.active.length === 0) return s;
      const remaining = s.active.map((ms) => ms - TICK_MS);
      const active = remaining.filter((ms) => ms > 0);
      return { ...s, active, done: s.done + remaining.length - active.length };
    }),
    carry: state.carry + (rate * TICK_MS) / 1000,
  };
  while (next.carry >= 1) {
    next = dispatch({ ...next, carry: next.carry - 1 }, algorithm);
  }
  return next;
}

export default function LoadBalancerSimulator() {
  const [algorithm, setAlgorithm] = useState<Algorithm>('round-robin');
  const [rate, setRate] = useState(5);
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<State>(initialState);

  useTicker(running, () => setState((s) => step(s, algorithm, rate)));

  // Com o relógio parado ninguém conclui requisição, então o envio manual só empilha
  // e dá pra ver a escolha de cada algoritmo com calma.
  const sendOne = () => setState((s) => dispatch(s, algorithm));

  const toggleServer = (id: number) =>
    setState((s) => ({
      ...s,
      servers: s.servers.map((server) =>
        server.id !== id
          ? server
          : server.up
            ? { ...server, up: false, failed: server.failed + server.active.length, active: [] }
            : { ...server, up: true },
      ),
    }));

  const setLatency = (id: number, latency: number) =>
    setState((s) => ({ ...s, servers: s.servers.map((server) => (server.id === id ? { ...server, latency } : server)) }));

  const addServer = () =>
    setState((s) =>
      s.servers.length >= MAX_SERVERS ? s : { ...s, servers: [...s.servers, newServer(Math.max(...s.servers.map((x) => x.id)) + 1, 600)] },
    );

  const removeServer = () =>
    setState((s) => {
      if (s.servers.length <= 1) return s;
      const last = s.servers[s.servers.length - 1];
      return {
        ...s,
        servers: s.servers.slice(0, -1),
        removed: { done: s.removed.done + last.done, failed: s.removed.failed + last.failed + last.active.length },
      };
    });

  const up = state.servers.filter((s) => s.up);
  const done = state.servers.reduce((sum, s) => sum + s.done, state.removed.done);
  const failed = state.servers.reduce((sum, s) => sum + s.failed, state.removed.failed);
  const maxDone = Math.max(1, ...state.servers.map((s) => s.done + s.active.length));

  return (
    <div className="flex flex-col gap-3">
      <Panel title="Algoritmo">
        <div className="flex flex-wrap gap-2">
          {ALGORITHMS.map((a) => (
            <Chip key={a.id} active={algorithm === a.id} onClick={() => setAlgorithm(a.id)} className="h-11 md:h-9">
              {a.label}
            </Chip>
          ))}
        </div>
        <p className="mt-3 text-[14px] leading-[1.6] text-rc-ink-3">{ALGORITHMS.find((a) => a.id === algorithm)?.help}</p>

        <div className="mt-3 max-w-md">
          <Slider label="Tráfego" value={rate} min={1} max={30} display={`${rate} req/s`} onChange={setRate} />
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="lg" onClick={() => setRunning((r) => !r)}>
            {running ? 'Pausar' : 'Ligar tráfego'}
          </Button>
          <Button size="lg" variant="secondary" onClick={sendOne}>
            Mandar 1
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => {
              setRunning(false);
              setState(initialState());
            }}
          >
            Zerar
          </Button>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="requisições" value={state.total} />
        <Stat label="respondidas" value={done} tone="green" />
        <Stat label="morreram no meio" value={failed} tone="amber" />
        <Stat label="recusadas (503)" value={state.rejected} tone="red" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {state.servers.map((server) => (
          <Panel key={server.id} className={cn(!server.up && 'border-rc-red')}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold text-rc-ink">
                <span className={cn('h-2.5 w-2.5 rounded-full', server.up ? 'bg-rc-green' : 'bg-rc-red')} aria-hidden="true" />
                Servidor {server.id}
                <span className="sr-only">{server.up ? 'de pé' : 'caído'}</span>
              </span>
              <Button size="lg" variant="secondary" className="h-11 px-3.5 text-[13.5px]" onClick={() => toggleServer(server.id)}>
                {server.up ? 'Derrubar' : 'Subir'}
              </Button>
            </div>

            <div className="mt-3 flex min-h-[28px] flex-wrap content-start gap-1" aria-hidden="true">
              {server.active.slice(0, 40).map((_, i) => (
                <span key={i} className="h-3 w-3 rounded-[3px] bg-rc-blue" />
              ))}
              {server.active.length > 40 && <span className="font-mono text-[11px] text-rc-ink-4">+{server.active.length - 40}</span>}
            </div>

            <div className="mt-2 font-mono text-[12px] text-rc-ink-4">
              abertas {server.active.length} · respondidas {server.done} · perdidas {server.failed}
            </div>
            <div className="my-2.5 h-1.5 overflow-hidden rounded-full bg-rc-sunken" aria-hidden="true">
              <div className="h-full bg-rc-green" style={{ width: `${((server.done + server.active.length) / maxDone) * 100}%` }} />
            </div>

            <Slider label="Latência" value={server.latency} min={100} max={5000} step={100} display={seconds(server.latency)} onChange={(v) => setLatency(server.id, v)} />
          </Panel>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="lg" variant="secondary" onClick={addServer} disabled={state.servers.length >= MAX_SERVERS}>
          + servidor
        </Button>
        <Button size="lg" variant="secondary" onClick={removeServer} disabled={state.servers.length <= 1}>
          − servidor
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Panel title="Últimas requisições">
          <EventLog entries={state.log} />
        </Panel>
        <Panel title="Pra onde cada IP vai no hash">
          <ul className="font-mono text-[11.5px] leading-[1.9] text-rc-ink-4">
            {CLIENTS.map((ip) => (
              <li key={ip} className="flex justify-between gap-3">
                <span>{ip}</span>
                <span className="text-rc-ink">{up.length ? `S${up[hash(ip) % up.length].id}` : 'ninguém'}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
